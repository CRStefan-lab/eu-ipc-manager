// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════════════════
// HelicsWin.Net PPS adapter
// Convert an uploaded .mdb file (or a .zip holding it) into ECDC-PPS-IR-v1.3 (JSON).
//
// Usage:
//   const ir = await parseHelicWinMDB(file, {study});      // file: File | Blob | ArrayBuffer; study = row of tbl_hosp_data
// or, when the file may hold several studies (0.37, C16):
//   const tb = await readHelicWinTables(file);             // {tables:{name:rows}, archived}
//   const st = helicwinStudies(tb.tables);                  // [{index, start, end, year, patients}]
//   const ir = helicwinIR(tb.tables, st[i].index, {sourceFileName});
//
// Requires globals (provided by src/lib/mdb-reader.bundle.js):
//   window.MDBReader, window.Buffer
//
// Spec: docs/PPS_IR_SCHEMA.md
// ═════════════════════════════════════════════════════════════════════════

const ADAPTER_ID = 'helicwin_mdb@1.4';
// 0.31: resistance[].pdr; 0.37: _source.schemaVersion, _source.study; 0.42: hais[].relevantDevice / associatedCurrentWard / vasopressor
// (minor versions, docs/PPS_IR_SCHEMA.md)
const IR_SCHEMA = 'ECDC-PPS-IR-v1.3';
const SOURCE_TOOL = 'HelicsWin.Net';
// 0.37 (C16, point 5) - the export does not carry the HelicsWin.Net version; up to 0.36 the IR said „4.7” whatever the file was.
// What it carries is the database schema (table `settings`, column `version`: 12 in the 4.8.1 export, Fable 13.10.2026), kept in
// _source.schemaVersion. _source.version stays null (the field is kept for older readers).

// ── Helpers ─────────────────────────────────────────────────────────────

function _iso(d) {
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10);
  return null;
}
function _yearOf(d) {
  if (d instanceof Date) return d.getFullYear();
  if (typeof d === 'string' && /^\d{4}/.test(d)) return parseInt(d.slice(0, 4), 10);
  return null;
}
function _yesFlag(v) { return v === 4; }  // HelicsWin: 4=yes, 2=no, 0/null=unset
function _int(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _num(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _str(v) { return (v === null || v === undefined || v === '') ? null : String(v); }

// Sex / gender resolution — uses HelicWinCodeMap.resolveGender when available; fallback to observed mapping.
function _sex(v) {
  if (typeof window !== 'undefined' && window.HelicWinCodeMap) {
    const code = window.HelicWinCodeMap.resolveGender(v);
    if (code === 'F' || code === 'M') return code;
    return 'U';
  }
  // Fallback (should not happen if code_map is loaded)
  return v === 2 ? 'F' : v === 3 ? 'M' : 'U';
}

// McCabe: HelicsWin ID 2/3/4 → ECDC McCabe 1/2/3
function _mccabe(v) {
  if (typeof window !== 'undefined' && window.HelicWinCodeMap) {
    return window.HelicWinCodeMap.resolvePMcCabe(v);
  }
  return v === 2 ? 1 : v === 3 ? 2 : v === 4 ? 3 : null;
}

// 0.31 (4) - PDR as the protocol codes it. ECDC PPS v6.1, verbatim: „Pandrug-resistant (PDR). Microorganism is pandrug-resistant.
// - N = Not PDR: susceptible to at least one antimicrobial agent tested - P = Possibly PDR: R or I to all antimicrobial agents tested
// in the laboratory/hospital - C = Confirmed PDR: R or I to all agents in all antimicrobial categories, confirmed by a reference or
// other clinical microbiology laboratory testing a supplemental panel of antimicrobial agents beyond those routinely tested, in
// accordance with the definitions by microorganism published in reference [1] - UNK=Unknown”. Up to 0.30 only Y / N were read (into
// panDrugResistant), so P and C were lost. Any other stored value is kept as „HW:<value>” (adapter contract: unresolved code, warning).
function _pdrCode(v) {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().toUpperCase();
  if (s === 'N' || s === 'P' || s === 'C') return s;
  if (s === 'U' || s === 'UNK') return 'UNK';
  return 'HW:' + s;
}
// panDrugResistant (IR 1.0, kept for older readers): true only for a confirmed PDR, false for not PDR, otherwise null.
function _pdrBool(code) { return code === 'C' ? true : code === 'N' ? false : null; }

// 0.42 (H2, C16 point 3) - the 4.8.1 export stores every coded field as the integer ID of a HelicsWin list (Fable, 13.10.2026; i_mo,
// i_site, w_spec, w_conspec, h_type, i_id, i_currentward, i_vasopressor, i_adm, ir_sir1/2, ir_pdr). They are resolved through the
// code map (helicwin_code_map.js, generated from ReferencePPS.mdb). A value already written as a code (the synthetic tables, an older
// file) passes unchanged; an ID that is not in the list becomes „HW:<FIELD>-<id>” and is counted in a warning, as for AMU. Without the
// code map every number becomes „HW:<FIELD>-<id>” (and the AMU warning says the map is not loaded).
function _cmap() { return (typeof window !== 'undefined' && window.HelicWinCodeMap) || null; }
function _code(CM, fn, v, prefix) {
  if (CM && typeof CM[fn] === 'function') return CM[fn](v);
  if (typeof v === 'number') return prefix + v;
  return _str(v);
}
function _isHw(v) { return typeof v === 'string' && v.indexOf('HW:') === 0; }
// Y / N / UNK (and NA where the list has it) as the protocol writes them; anything else is kept („HW:…”) and counted
function _ynu(v, allowNA) {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).trim().toUpperCase();
  if (s === 'Y' || s === 'N' || s === 'UNK' || (allowNA && s === 'NA')) return s;
  if (s === 'U') return 'UNK';
  return _isHw(v) ? v : 'HW:' + s;
}

// ── Reading the file ────────────────────────────────────────────────────

// 0.37 (C16, point 4) - the export is often sent as a .zip; the .mdb inside is read (the largest .mdb / .accdb entry), with the
// ZIP reader of the laboratory import (lab_formats.js: _lfDezarhiveaza / _lfInflate, DecompressionStream, no library).
async function _hwBuffer(input) {
  let ab;
  if (Object.prototype.toString.call(input) === '[object ArrayBuffer]') ab = input;   // also an ArrayBuffer from another realm (node, tests)
  else if (input && typeof input.arrayBuffer === 'function') ab = await input.arrayBuffer();
  else throw new Error('parseHelicWinMDB: expected File/Blob/ArrayBuffer input');
  const u8 = new Uint8Array(ab, 0, Math.min(4, ab.byteLength));
  if (!(u8[0] === 0x50 && u8[1] === 0x4B)) return { ab, archived: null };
  if (typeof _lfDezarhiveaza !== 'function') throw new Error('ZIP reader not loaded (lab_formats.js)');
  const entries = await _lfDezarhiveaza(ab);
  let best = null;
  for (const [name, e] of entries) if (/\.(mdb|accdb)$/i.test(name) && !/(^|\/)__MACOSX\//.test(name) && (!best || e.date.length > best[1].date.length)) best = [name, e];
  if (!best) { const err = new Error('The archive holds no .mdb file'); err.code = 'zipNoMdb'; throw err; }
  const out = await _lfInflate(best[1]);
  return { ab: out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength), archived: best[0].split('/').pop() };
}

// All tables as {name: rows}. Only the tables are read here; nothing is interpreted.
async function readHelicWinTables(input) {
  if (typeof window.MDBReader !== 'function' || typeof window.Buffer !== 'function') {
    throw new Error('mdb-reader bundle not loaded. Include src/lib/mdb-reader.bundle.js before this adapter.');
  }
  const { ab, archived } = await _hwBuffer(input);
  const reader = new window.MDBReader(window.Buffer.from(ab));
  const tables = {};
  for (const n of reader.getTableNames()) tables[n] = reader.getTable(n).getData();
  return { tables, archived };
}

// The schema version from the `settings` table (column `version`, or a name / value row named „version”); null when absent.
function _hwSchemaVersion(tables) {
  const name = Object.keys(tables).find(n => /^(tbl_)?settings$/i.test(n));
  if (!name) return null;
  for (const r of tables[name] || []) {
    const k = Object.keys(r).find(x => x.toLowerCase() === 'version');
    if (k && r[k] !== null && r[k] !== undefined && r[k] !== '') return String(r[k]);
    const kn = Object.keys(r).find(x => /^(name|key|setting)$/i.test(x)), kv = Object.keys(r).find(x => /^(value|val)$/i.test(x));
    if (kn && kv && String(r[kn]).toLowerCase() === 'version' && r[kv] !== null && r[kv] !== '') return String(r[kv]);
  }
  return null;
}

// ── Studies (0.37, C16, point 1) ────────────────────────────────────────
// One export can hold several PPS studies: tbl_hosp_data has one row per study (the 4.8.1 export: 2 rows, 62 + 71 patients, p_id
// unique in the whole file). A study is its interval [s_dt_st, s_dt_end] (no end: until the next study starts). A patient belongs to
// the study whose interval holds its survey date (tbl_pats.s_dt); a ward denominator (tbl_ward_den1) by s_dt_st when the row has it,
// otherwise by its s_dt; HAI, resistance and AMU follow the patient (p_id). With a single study nothing is filtered (as up to 0.36).
function _hwStudyRanges(tables) {
  const hd = tables.tbl_hosp_data || [];
  const st = hd.map((r, i) => ({ index: i, start: _iso(r.s_dt_st), end: _iso(r.s_dt_end), year: _yearOf(r.s_dt_st) }));
  const starts = st.map(x => x.start).filter(Boolean).sort();
  st.forEach(x => { x.next = x.end ? null : (starts.find(d => x.start && d > x.start) || null); });
  return st;
}
function _hwIn(d, s) {
  if (!d || !s.start) return false;
  return d >= s.start && (s.end ? d <= s.end : (s.next ? d < s.next : true));
}
function helicwinStudies(tables) {
  const st = _hwStudyRanges(tables), pats = tables.tbl_pats || [];
  return st.map(s => ({ index: s.index, start: s.start, end: s.end, year: s.year,
    patients: st.length > 1 ? pats.filter(p => _hwIn(_iso(p.s_dt), s)).length : pats.length }));
}

// Pure: tables + chosen study (row index in tbl_hosp_data) -> the IR sections. Throws when the file holds several studies and none
// was chosen (err.code 'needStudy', err.studies), and when the chosen study has no start date (it cannot be told apart).
function _irFromTables(tables, study) {
  const warnings = [];
  const have = n => Object.prototype.hasOwnProperty.call(tables, n);
  const rows = n => have(n) ? (tables[n] || []) : [];
  const required = ['tbl_hosp', 'tbl_hosp_data', 'tbl_ward', 'tbl_pats'];
  const missing = required.filter(t => !have(t));
  if (missing.length) throw new Error('Missing required HelicsWin tables: ' + missing.join(', '));
  for (const t of ['tbl_ward_den1', 'tbl_ward_den2', 'tbl_hai', 'tbl_hai_res', 'tbl_amu']) {
    if (!have(t)) warnings.push(`optional table missing: ${t}`);
  }
  const ranges = _hwStudyRanges(tables), count = ranges.length;
  let idx = (study === undefined || study === null) ? null : +study;
  if (idx === null && count <= 1) idx = 0;
  if (idx === null) { const err = new Error('The file holds ' + count + ' PPS studies: choose one'); err.code = 'needStudy'; err.studies = helicwinStudies(tables); throw err; }
  if (count && !(idx >= 0 && idx < count)) throw new Error('No study ' + idx + ' in tbl_hosp_data (' + count + ' studies)');
  let pats = rows('tbl_pats'), dens = rows('tbl_ward_den1'), wardsRaw = rows('tbl_ward'), hais = rows('tbl_hai'), res = rows('tbl_hai_res'), amu = rows('tbl_amu');
  if (count > 1) {
    const s = ranges[idx];
    if (!s.start) throw new Error('Study ' + (idx + 1) + ' has no start date (tbl_hosp_data.s_dt_st): it cannot be separated from the others');
    const noDate = pats.filter(p => !_iso(p.s_dt)).length;
    if (noDate) warnings.push(`${noDate} patients without a survey date (tbl_pats.s_dt): left out of every study`);
    pats = pats.filter(p => _hwIn(_iso(p.s_dt), s));
    const ids = new Set(pats.map(p => String(p.p_id)));
    dens = dens.filter(d => ('s_dt_st' in d) ? _iso(d.s_dt_st) === s.start : _hwIn(_iso(d.s_dt), s));
    const wc = new Set(dens.map(d => String(d.w_code)).concat(pats.map(p => String(p.w_code))));
    wardsRaw = wardsRaw.filter(w => wc.has(String(w.w_code)));
    hais = hais.filter(h => ids.has(String(h.p_id)));
    res = res.filter(r => ids.has(String(r.p_id)));
    amu = amu.filter(a => ids.has(String(a.p_id)));
  }
  return {
    hospital: _buildHospital(rows('tbl_hosp')[0], rows('tbl_hosp_data')[idx], warnings),
    wards: _buildWards(wardsRaw, dens, warnings),
    patients: _buildPatients(pats, warnings),
    hais: _buildHais(hais, warnings),
    resistance: _buildResistance(res, warnings),
    amu: _buildAmu(amu, warnings),
    study: { index: idx, count: count },
    schemaVersion: _hwSchemaVersion(tables),
    warnings
  };
}

// The IR envelope around _irFromTables.
function helicwinIR(tables, study, opts = {}) {
  const t0 = (typeof performance !== 'undefined') ? performance.now() : 0;
  const x = _irFromTables(tables, study);
  const t1 = (typeof performance !== 'undefined') ? performance.now() : 0;
  return {
    _schema: IR_SCHEMA,
    _generatedAt: new Date().toISOString(),
    _source: {
      tool: SOURCE_TOOL,
      version: null,
      schemaVersion: x.schemaVersion,
      adapter: ADAPTER_ID,
      sourceFile: opts.sourceFileName || null,
      archivedFile: opts.archivedFile || null,
      study: x.study,
      parseTimeMs: Math.round(t1 - t0),
      warnings: x.warnings
    },
    hospital: x.hospital, wards: x.wards, patients: x.patients, hais: x.hais, resistance: x.resistance, amu: x.amu
  };
}

// ── Main entry point ────────────────────────────────────────────────────

async function parseHelicWinMDB(input, opts = {}) {
  const tb = await readHelicWinTables(input);
  return helicwinIR(tb.tables, opts.study, { sourceFileName: opts.sourceFileName || (input && input.name) || null, archivedFile: tb.archived });
}

// ── Section builders ────────────────────────────────────────────────────

function _buildHospital(hospRow, hdata, warnings) {
  hospRow = hospRow || {};
  hdata = hdata || {};
  const type = _code(_cmap(), 'resolveHType', hdata.h_type, 'HW:HTYPE-');
  if (_isHw(type)) warnings.push(`hospital type has an unresolved code (${type})`);
  return {
    code: _str(hospRow.h_code),
    name: _str(hospRow.h_name),
    studyStart: _iso(hdata.s_dt_st),
    studyEnd: _iso(hdata.s_dt_end),
    studyYear: _yearOf(hdata.s_dt_st),
    totalBeds: _int(hdata.h_beds),
    ppsBeds: _int(hdata.h_beds_pps),
    ppsPatients: _int(hdata.h_pats_pps),
    icuBeds: _int(hdata.h_icu_beds),
    patientDaysYear: _int(hdata.h_pat_days),
    dischargesYear: _int(hdata.h_dis),
    alcoholHandRubLitresYear: _num(hdata.h_alc),
    fteIpcNurse: _num(hdata.h_fte_icnu),
    fteIpcDoctor: _num(hdata.h_fte_icmd),
    type   // 0.42: the protocol code (PRIM / SEC / TERT / SPEC / UNK); up to adapter 1.3 the HelicsWin ID (number)
  };
}

function _buildWards(wardsRaw, dens, warnings) {
  const denByCode = {}, CM = _cmap();
  for (const d of dens) denByCode[d.w_code] = d;
  let unresolved = 0;
  const out = wardsRaw.map(w => {
    const d = denByCode[w.w_code] || {};
    const specialty = _code(CM, 'resolveWSpec', d.w_spec, 'HW:SPEC-');
    if (_isHw(specialty)) unresolved++;
    return {
      code: _str(w.w_code),
      name: _str(w.w_name),
      specialty,          // 0.42: the protocol code (PED, NEO, ICU, MED ...); up to adapter 1.3 the HelicsWin ID as text
      surveyDate: _iso(d.s_dt),
      patientsSurveyed: _int(d.w_pats) || 0,
      beds: _int(d.w_beds),
      patientDaysYear: _int(d.w_pat_days),
      alcoholHandRubLitresYear: _num(d.w_alc),
      bedsAhrDispenser: _int(d.w_beds_ahr),
      rooms: _int(d.w_rooms),
      singleRooms: _int(d.w_rooms_single)
    };
  });
  if (unresolved) warnings.push(`${unresolved} wards have an unresolved specialty code (HW:-prefixed)`);
  return out;
}

function _buildPatients(pats, warnings) {
  const CM = (typeof window !== 'undefined') ? window.HelicWinCodeMap : null;
  const yesNo = v => CM ? CM.resolveYesNo(v) : (v === 4 ? true : v === 2 ? false : null);

  let unknownSex = 0, unresolvedSpec = 0;
  const out = pats.map(p => {
    if (p.p_sex !== 2 && p.p_sex !== 3) unknownSex++;
    const consultingSpecialty = _code(CM, 'resolveWConspec', p.w_conspec, 'HW:CONSPEC-');
    if (_isHw(consultingSpecialty)) unresolvedSpec++;
    // p_surg resolution: integer → 'N' | 'NHSN-COLO' | etc.
    const surgCode = CM ? CM.resolvePSurg(p.p_surg) : null;
    // v13.96 (G-60) - „necunoscut" (UNK) si codurile nerezolvate (HW:…) nu inseamna chirurgie.
    const hasSurgery = surgCode !== null && surgCode !== 'N' && surgCode !== 'UNK' && !/^HW:/.test(String(surgCode));
    const nhsnCode = (surgCode && surgCode.startsWith('NHSN-')) ? surgCode : null;

    return {
      patientId: _str(p.p_id),
      wardCode: _str(p.w_code),
      surveyDate: _iso(p.s_dt),
      admissionDate: _iso(p.p_a_dt),
      ageYears: _int(p.p_age_p1),
      ageMonths: _int(p.p_age_m1),
      sex: _sex(p.p_sex),
      consultingSpecialty,   // 0.42: the protocol code (tbl_pats_w_conspec); up to adapter 1.3 the HelicsWin ID as text
      hasSurgery,
      nhsnSurgeryCode: nhsnCode,
      mccabeScore: _mccabe(p.p_mccabe),
      hasCvc: yesNo(p.p_cl) === true,
      hasPvc: yesNo(p.p_pl) === true,
      hasUrinaryCatheter: yesNo(p.p_uc) === true,
      hasMechanicalVentilation: yesNo(p.p_mv) === true,
      hasHai: yesNo(p.p_has_hai) === true,
      hasAmu: yesNo(p.p_has_amu) === true,
      birthWeightGrams: _int(p.p_neo_birth_weight)
    };
  });
  if (unknownSex) warnings.push(`${unknownSex} patients with unknown/atypical sex code (mapped to U)`);
  if (unresolvedSpec) warnings.push(`${unresolvedSpec} patients have an unresolved consultant specialty code (HW:-prefixed)`);
  return out;
}

// 0.42 (H2) - three coded fields of tbl_hai, as the ECDC PPS protocol v6.1 defines them (verbatim; Fable, VERIFICARE_0.42, D12):
// - tbl_hai.i_id -> relevantDevice (Y / N / UNK / NA; NA = the other sites): „Relevant device in situ: yes/no/unknown. To be specified
//   for PN, BSI, NEO-LCBI, NEO-CNSB and UTI only. Answer ‘Yes’ if a relevant invasive device was in situ (even intermittently) for any
//   amount of time within a 48-hour time period (seven days for UTIs) before onset of the infection, i.e. intubation for pneumonia,
//   central/peripheral vascular catheter for bloodstream infections, urinary catheter for UTI; Unk=unknown; used to apply CDC
//   definition of device-associated infection (see Horan TC, et al. … 1997; 25:112-6).”
// - tbl_hai.i_currentward -> associatedCurrentWard (Y / N / UNK): „HAI associated to current ward. An HAI is associated with the
//   current ward if the infection started on day 3 or later after admission to the current ward (where the date of admission to the
//   ward is day 1) or if the infection started on day 1 or 2 after placement of an invasive device in the current ward or if the
//   patient was readmitted with an HAI present on admission associated to a previous stay in the same ward, within 30 days after
//   operation for surgical site infections (or 90 days for deep and organ/space SSI after implant surgery), fewer than 28 days after
//   discharge for C. difficile infections, fewer than 48 hours (two calendar days) after discharge for other HAIs.”
// - tbl_hai.i_vasopressor -> vasopressor (Y / N / UNK): „Vasopressor treatment: Vasopressor treatment (e.g. norepinephrine,
//   epinephrine, vasopressin, phenylephrine, dopamine) was initiated for the treatment of the consequences of the HAI (marker of
//   septic shock).”
// Up to adapter 1.3 i_id was read as „HAI sequence within patient” (haiId) and i_currentward as a ward code (currentWardCode), both as
// the raw ID; both names stay, with the coded value, deprecated (docs/PPS_IR_SCHEMA.md). onVasopressor (boolean) is derived from
// vasopressor (it was always null on a real export: the field holds an ID, not Y / N).
function _buildHais(hais, warnings) {
  const CM = _cmap();
  let unresolved = 0;
  // i_adm / i_ori / i_b_ori may be stored as integer ID (Reference) OR as ECDC string code (export).
  const out = hais.map(h => {
    // present on admission: tbl_hai_i_adm (2 = N, 3 = UNK, 4 = Y); a 'Y' / 'y' string as before
    const adm = _code(CM, 'resolveHaiAdm', h.i_adm, 'HW:ADM-');
    const presentOnAdmission = String(adm || '').trim().toUpperCase() === 'Y';

    // Origin: 'CURR'/'OHOSP'/'LTCF'/'OTHUNK' strings OR integer IDs 2/3/4/5
    let origin = _str(h.i_ori);
    if (CM && typeof h.i_ori === 'number') origin = CM.HWN_HAI_ORI[h.i_ori] || origin;
    if (!origin) origin = 'UNK';

    // BSI origin: similar
    let bsiOrigin = _str(h.i_b_ori);
    if (CM && typeof h.i_b_ori === 'number') bsiOrigin = CM.HWN_HAI_B_ORI[h.i_b_ori] || bsiOrigin;

    const site = _code(CM, 'resolveHaiSite', h.i_site, 'HW:SITE-');
    const relevantDevice = _ynu(_code(CM, 'resolveHaiDevice', h.i_id, 'HW:ID-'), true);
    const associatedCurrentWard = _ynu(_code(CM, 'resolveHaiCurWard', h.i_currentward, 'HW:CURWARD-'), false);
    const vasopressor = _ynu(_code(CM, 'resolveHaiVaso', h.i_vasopressor, 'HW:VASO-'), false);
    if ([adm, site, relevantDevice, associatedCurrentWard, vasopressor].some(_isHw)) unresolved++;

    return {
      patientId: _str(h.p_id),
      haiId: relevantDevice,                  // deprecated (IR 1.3): = relevantDevice
      site,
      onsetDate: _iso(h.i_ons_dt),
      presentOnAdmission,
      origin,
      bsiOrigin,
      relevantDevice,
      associatedCurrentWard,
      vasopressor,
      currentWardCode: associatedCurrentWard, // deprecated (IR 1.3): = associatedCurrentWard
      onVasopressor: vasopressor === 'Y' ? true : vasopressor === 'N' ? false : null
    };
  });
  if (unresolved) warnings.push(`${unresolved} HAI records have unresolved codes (HW:-prefixed)`);
  return out;
}

function _buildResistance(res, warnings) {
  const CM = _cmap();
  let unresolved = 0, unresolvedCodes = 0;
  const out = res.map(r => {
    // ir_pdr: tbl_hai_res_ir_pdr (2 = N, 3 = P, 4 = C, 5 = U), then the protocol codes as before (U -> UNK)
    const pdrRaw = _code(CM, 'resolveIrPdr', r.ir_pdr, 'HW:PDR-'), pdr = _isHw(pdrRaw) ? pdrRaw : _pdrCode(pdrRaw);
    if (pdr && pdr.indexOf('HW:') === 0) unresolved++;
    const site = _code(CM, 'resolveHaiSite', r.i_site, 'HW:SITE-');
    const microorganism = _code(CM, 'resolveHaiMo', r.i_mo, 'HW:MO-');
    // ir_ab1 / ir_ab2: the form is to be confirmed on the first export with HAI (C16 point 7), kept as stored
    const sir1 = _code(CM, 'resolveIrSir1', r.ir_sir1, 'HW:SIR1-'), sir2 = _code(CM, 'resolveIrSir2', r.ir_sir2, 'HW:SIR2-');
    if ([site, microorganism, r.ir_ab1 ? sir1 : null, r.ir_ab2 ? sir2 : null].some(_isHw)) unresolvedCodes++;
    return {
      patientId: _str(r.p_id),
      site,
      microorganism,
      marker1: r.ir_ab1 ? { antibiotic: _str(r.ir_ab1), sir: sir1 } : null,
      marker2: r.ir_ab2 ? { antibiotic: _str(r.ir_ab2), sir: sir2 } : null,
      pdr: pdr,
      panDrugResistant: _pdrBool(pdr)
    };
  });
  if (unresolved) warnings.push(`${unresolved} resistance records have a PDR value outside N/P/C/UNK (HW:-prefixed)`);
  if (unresolvedCodes) warnings.push(`${unresolvedCodes} resistance records have unresolved codes (HW:-prefixed)`);
  return out;
}

// HelicsWin AMU stores coded fields as internal integer IDs, not ECDC canonical strings.
// Resolution via HelicWinCodeMap (helicwin_code_map.js). If not loaded, fallback to HW: prefix.
function _buildAmu(amus, warnings) {
  const CM = (typeof window !== 'undefined') ? window.HelicWinCodeMap : null;
  if (!CM) {
    warnings.push('HelicWinCodeMap not loaded — AMU codes fall back to HW: prefix. Load src/js/pps_adapters/helicwin_code_map.js before the adapter.');
  }
  let unresolved = 0;
  const out = amus.map(a => {
    const atc = CM ? CM.resolveAmuAtc(a.amu_atc) : (a.amu_atc ? 'HW:ATC-' + a.amu_atc : null);
    const indication = CM ? CM.resolveAmuInd(a.amu_ind) : (a.amu_ind ? 'HW:IND-' + a.amu_ind : 'UNK');
    const diagnosis = CM ? CM.resolveAmuDia(a.amu_dia) : (a.amu_dia ? 'HW:DIA-' + a.amu_dia : null);
    const route = CM ? CM.resolveAmuRou(a.amu_rou) : (a.amu_rou ? 'HW:ROU-' + a.amu_rou : 'UNK');
    const changeCode = CM ? CM.resolveAmuChange(a.amu_change) : null;
    const reaCode = CM ? CM.resolveAmuRea(a.amu_rea) : null;

    if ([atc, indication, diagnosis, route].some(x => x && x.startsWith && x.startsWith('HW:'))) unresolved++;

    return {
      patientId: _str(a.p_id),
      atc,
      atcName: CM ? CM.atcName(atc) : null,
      indication: indication || 'UNK',
      diagnosis,
      route: route || 'UNK',
      reasonInNotes: reaCode === 'Y',
      brand: _str(a.amu_brand),
      startDate: _iso(a.amu_startdate),
      indicationStartDate: _iso(a.amu_ind_dt_st),
      dosage: _num(a.amu_dosage),
      dosageStrength: _num(a.amu_dosage_strength),
      dosageUnit: _str(a.amu_dosage_strength_unit),
      changed: changeCode === 'N' ? false : (changeCode && changeCode !== 'UNK') ? true : null,
      changeReason: changeCode && changeCode !== 'N' && changeCode !== 'UNK' ? changeCode : null
    };
  });
  if (unresolved) warnings.push(`${unresolved} AMU records have unresolved codes (HW:-prefixed) — check HelicsWin version vs code_map.js`);
  return out;
}

// ── Expose globally for now (S4 will switch to ES module or CPIAAM build) ──

if (typeof window !== 'undefined') {
  window.parseHelicWinMDB = parseHelicWinMDB;
  window.readHelicWinTables = readHelicWinTables;
  window.helicwinStudies = helicwinStudies;
  window.helicwinIR = helicwinIR;
}
