// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo (English only, 0.31): the 2026 point prevalence survey as an imported HelicsWin study (IR), synthetic.
// Store: pps. Runs AFTER the English translation pass (generate_demo_data.js --en), on the translated config, so the ward
// names are the English section names. The Romanian demo keeps the manual 2026 rows and stays the regression baseline.
//
// What the app writes on a HelicsWin import (pps.js processPpsMdb), reproduced here:
//   - one {year, type:'pps_ir', ir, _importedAt, _sourceFile} record per year (the IR, docs/PPS_IR_SCHEMA.md);
//   - one {year, _fromIR:true, date_pps, section, patients, patients_au, iaam_found, prescriptions, documented, notes} row per
//     ward, computed by the app's own _ppsAggregatesFromIR (read from src/js/pps.js, not rewritten here).
// The import deletes the year's earlier `_fromIR` rows; the manual 2026 rows are replaced here because the IR reproduces them:
// every ward has exactly the patients, AU patients, HAI patients, prescriptions and documented indications of its manual row
// (checked below), so the PPS page shows the same figures in both demos and only the IR parts differ (banner, ECDC details,
// the Word report on the ECDC tables).
//
// Codes follow the ECDC PPS protocol v6.1: six-letter microorganism codes („e.g. STAAUR=Staphylococcus aureus”), ward specialty
// (MED, SUR, ICU, PED, GO), HAI sites (PN2, UTI-A, UTI-B, SSI-D, SSI-O, BSI, GI-CDI), AMU indications (CI, HI, SP1, SP2, MP),
// routes (P, O), resistance markers by microorganism (OXA, GLY, C3G, CAR). Antibiotic names: the HelicsWin reference names
// (helicwin_code_map.js, what the adapter puts in atcName). Nothing here comes from a real export.
//
// Planned resistance (table II.6 / ECDC details): 14 isolates in 9 HAIs.
//   MRSA 1/3 · VRSA 0/3 · VRE 1/2 · 3GC-NS Enterobacterales 3/5 (two R, one I) · CAR-NS Enterobacterales 1/5 ·
//   CAR-NS P. aeruginosa 1/2 (an I) · CAR-NS Acinetobacter 1/1 · plus one C. difficile without markers.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const C = require('./common');

const SRC = path.join(__dirname, '..', '..', 'src', 'js');
const DATE = '2026-05-13';
const SOURCE = 'PPS_2026_synthetic_demo';

const WARD = {   // ECDC ward specialty, ward code, antibiotics of the ward (ATC), surgical ward
  sec_medgen: { spec: 'MED', code: 'MED-INT', atc: ['J01DD04', 'J01CR02', 'J01FA09'] },
  sec_chirg:  { spec: 'SUR', code: 'SUR-GEN', atc: ['J01DB04', 'J01XD01', 'J01DD04'], surg: true },
  sec_atigen: { spec: 'ICU', code: 'ICU-GEN', atc: ['J01DH02', 'J01CR05', 'J01XA01'] },
  sec_neuro:  { spec: 'MED', code: 'MED-NEU', atc: ['J01CR02'] },
  sec_pediat: { spec: 'PED', code: 'PED-GEN', atc: ['J01CA04', 'J01DC02'] },
  sec_obgyn:  { spec: 'GO',  code: 'GO-OBG',  atc: ['J01DB04', 'J01XD01'], surg: true },
  sec_urolog: { spec: 'SUR', code: 'SUR-URO', atc: ['J01MA02', 'J01DD04'], surg: true },
  sec_ortop:  { spec: 'SUR', code: 'SUR-ORT', atc: ['J01DB04'], surg: true }
};

// The HAIs, in ward order (the ward's first HAI patients). mo: [code, marker1, sir1, marker2, sir2]
const M = (mo, a1, s1, a2, s2) => ({ mo, a1, s1, a2, s2 });
const HAI = {
  sec_medgen: [{ site: 'PN2', mo: [M('KLEPNE', 'C3G', 'R', 'CAR', 'R'), M('STAAUR', 'OXA', 'R', 'GLY', 'S')] },
               { site: 'UTI-A', mo: [M('ESCCOL', 'C3G', 'R', 'CAR', 'S')] }],
  sec_chirg:  [{ site: 'SSI-D', mo: [M('STAAUR', 'OXA', 'S', 'GLY', 'S'), M('ENCFAE', 'GLY', 'S')] },
               { site: 'SSI-O', mo: [M('ESCCOL', 'C3G', 'S', 'CAR', 'S'), M('STAAUR', 'OXA', 'S', 'GLY', 'S')] }],
  sec_atigen: [{ site: 'PN2', mo: [M('PSEAER', 'CAR', 'I'), M('ACIBAU', 'CAR', 'R')] },
               { site: 'BSI', bsi: 'C-CVC', mo: [M('ENCFAI', 'GLY', 'R')] },
               { site: 'UTI-B', mo: [M('KLEPNE', 'C3G', 'I', 'CAR', 'S')] }],
  sec_neuro:  [{ site: 'GI-CDI', mo: [M('CLODIF')] }],
  sec_urolog: [{ site: 'UTI-A', mo: [M('PRTMIR', 'C3G', 'S', 'CAR', 'S'), M('PSEAER', 'CAR', 'S')] }]
};
const DIAG = { PN2: 'PNEU', 'UTI-A': 'PYE', 'UTI-B': 'CYS', 'SSI-D': 'SST-SSI', 'SSI-O': 'IA', BSI: 'CSEP', 'GI-CDI': 'GI' };

// the app's own aggregation (pps.js), run on the translated configuration
function appAggregates(ir, sections) {
  const src = fs.readFileSync(path.join(SRC, 'pps.js'), 'utf8');
  const fn = name => { const m = src.match(new RegExp('function ' + name + '\\([\\s\\S]*?\\n\\}\\n')); if (!m) throw new Error('pps.js: ' + name + ' not found'); return m[0]; };
  const ctx = { CFG: { sections: sections } };
  vm.createContext(ctx);
  vm.runInContext(fn('_ppsAggregatesFromIR') + fn('_ppsMapSec'), ctx);
  return JSON.parse(JSON.stringify(ctx._ppsAggregatesFromIR(ir)));
}
function atcNames() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(SRC, 'pps_adapters', 'helicwin_code_map.js'), 'utf8') + ';globalThis.N=HWN_ATC_NAMES', ctx);
  return ctx.N;
}

module.exports = function build(ctx) {
  const rng = C.mkRng(31013);
  const config = ctx.config, pps = ctx.stores.pps;
  const names = atcNames();
  const manual = {};
  pps.filter(r => r.year === 2026 && r.type !== 'study_meta').forEach(r => { manual[r.section] = r; });
  const sections = C.BEDDED.map(s => config.sections.find(x => x.id === s.id));
  const ir = { _schema: 'ECDC-PPS-IR-v1.1', _generatedAt: C.stamp('2026-05-14', 10),
    _source: { tool: 'synthetic (IPC Manager demo)', version: null, adapter: 'dev-tools/demo/pps_ir.js', sourceFile: SOURCE, parseTimeMs: 0, warnings: [] },
    hospital: null, wards: [], patients: [], hais: [], resistance: [], amu: [] };
  let pid = 100;
  sections.forEach(sec => {
    const w = WARD[sec.id], m = manual[sec.id], hais = HAI[sec.id] || [];
    if (!w || !m) throw new Error('pps_ir: no ward or manual row for ' + sec.id);
    if (hais.length !== m.iaam_found) throw new Error('pps_ir: ' + sec.id + ' has ' + hais.length + ' HAIs planned, manual row ' + m.iaam_found);
    ir.wards.push({ code: w.code, name: sec.name, specialty: w.spec, surveyDate: DATE, patientsSurveyed: m.patients, beds: sec.beds,
      patientDaysYear: null, alcoholHandRubLitresYear: null, bedsAhrDispenser: null, rooms: null, singleRooms: null });
    // AU patients: the HAI patients first; prescriptions: one each, the rest to the first ones; documented: the first ones
    const pats = [];
    for (let i = 0; i < m.patients; i++) {
      const p = String(++pid), icu = w.spec === 'ICU';
      const age = w.spec === 'PED' ? rng.int(0, 16) : w.spec === 'GO' ? rng.int(19, 44) : rng.int(28, 91);
      const adm = C.addDays(DATE, -rng.int(i < hais.length ? 6 : 1, i < hais.length ? 20 : 12));
      pats.push({ patientId: p, wardCode: w.code, surveyDate: DATE, admissionDate: adm, ageYears: age, ageMonths: null,
        sex: w.spec === 'GO' ? 'F' : (rng.bool(0.5) ? 'F' : 'M'), consultingSpecialty: null,
        hasSurgery: !!w.surg && rng.bool(0.6), nhsnSurgeryCode: null, mccabeScore: icu ? rng.int(2, 3) : rng.int(1, 2),
        hasCvc: icu ? rng.bool(0.8) : rng.bool(0.05), hasPvc: rng.bool(0.7), hasUrinaryCatheter: icu ? rng.bool(0.9) : rng.bool(0.15),
        hasMechanicalVentilation: icu ? rng.bool(0.5) : false, hasHai: i < hais.length, hasAmu: i < m.patients_au, birthWeightGrams: null });
    }
    const au = pats.filter(p => p.hasAmu);
    const rx = [];
    au.forEach(p => rx.push(p));
    for (let i = 0; rx.length < m.prescriptions; i++) rx.push(au[i % au.length]);
    rx.forEach((p, i) => {
      const hai = pats.indexOf(p) < hais.length ? hais[pats.indexOf(p)] : null;
      const atc = w.atc[i % w.atc.length];
      const prophylaxis = !hai && w.surg && atc === 'J01DB04';
      const ind = hai ? 'HI' : prophylaxis ? (rng.bool(0.5) ? 'SP1' : 'SP2') : 'CI';
      const oral = ['J01CA04', 'J01FA09', 'J01CR02'].indexOf(atc) >= 0 && w.spec !== 'ICU' && rng.bool(0.5);
      ir.amu.push({ patientId: p.patientId, atc: atc, atcName: names[atc] || null, indication: ind,
        diagnosis: hai ? DIAG[hai.site] : (ind === 'CI' ? rng.pick(['PNEU', 'CYS', 'SST-O', 'BRON']) : null),
        route: oral ? 'O' : 'P', reasonInNotes: i < m.documented, brand: null, startDate: C.addDays(DATE, -rng.int(0, 4)),
        indicationStartDate: null, dosage: null, dosageStrength: null, dosageUnit: null, changed: false, changeReason: null });
    });
    hais.forEach((h, i) => {
      const p = pats[i];
      const onset = C.addDays(p.admissionDate, rng.int(3, Math.max(3, C.diffDays(p.admissionDate, DATE) - 1)));
      // 1.0 G5-b (T4): campurile IR 1.3 (docs/PPS_IR_SCHEMA.md), nu cele deprecate `haiId` / `currentWardCode` (pana la 1.0 scrise aici
      // cu sensul vechi, „al catelea HAI” si codul sectiei). Fara rng, deci restul demo-ului iese identic. `relevantDevice` doar la PN, BSI,
      // NEO-LCBI, NEO-CNSB si UTI (protocolul v6.1), altfel NA: sintetic, Y la PN si UTI, la BSI dupa origine (C-CVC / C-PVC = Y);
      // `associatedCurrentWard` = Y (debutul e in ziua 4 sau dupa, origine CURR); vasopresorul nu e simulat (null, ca pana la 1.0).
      const devSite = /^(PN|BSI|NEO-LCBI|NEO-CNSB|UTI)/.test(h.site);
      ir.hais.push({ patientId: p.patientId, site: h.site, onsetDate: onset, presentOnAdmission: false, origin: 'CURR',
        bsiOrigin: h.bsi || null, relevantDevice: !devSite ? 'NA' : /^BSI/.test(h.site) ? (/^C-/.test(h.bsi || '') ? 'Y' : 'N') : 'Y',
        associatedCurrentWard: 'Y', vasopressor: null, onVasopressor: null });
      h.mo.forEach(x => ir.resistance.push({ patientId: p.patientId, site: h.site, microorganism: x.mo,
        marker1: x.a1 ? { antibiotic: x.a1, sir: x.s1 } : null, marker2: x.a2 ? { antibiotic: x.a2, sir: x.s2 } : null, pdr: 'N', panDrugResistant: false }));
    });
    ir.patients.push(...pats);
  });
  const ha25 = (ctx.stores.hospital_activity || []).find(h => h.year === 2025);
  ir.hospital = { code: config.hospital_code, name: null, studyStart: DATE, studyEnd: DATE, studyYear: 2026,
    totalBeds: C.SECTIONS.reduce((a, s) => a + s.beds, 0), ppsBeds: sections.reduce((a, s) => a + s.beds, 0), ppsPatients: ir.patients.length,
    icuBeds: sections.filter(s => WARD[s.id].spec === 'ICU').reduce((a, s) => a + s.beds, 0),
    patientDaysYear: ha25 ? ha25.months.reduce((a, x) => a + (x.omzile || 0), 0) : null,
    dischargesYear: ha25 ? ha25.months.reduce((a, x) => a + (x.externati || 0), 0) : null,
    alcoholHandRubLitresYear: null, fteIpcNurse: null, fteIpcDoctor: null, type: null };
  // the rows the import would write, and the check that they reproduce the manual rows
  const agg = appAggregates(ir, config.sections);
  const rows = agg.map(a => Object.assign({ id: 'pps_demo_2026_ir_' + a.section, year: 2026, _fromIR: true, date_pps: DATE }, a));
  rows.forEach(r => {
    const m = manual[r.section];
    if (!m) throw new Error('pps_ir: ward ' + r.section + ' not mapped to a section');
    ['patients', 'patients_au', 'iaam_found', 'prescriptions', 'documented'].forEach(k => {
      if (r[k] !== m[k]) throw new Error('pps_ir: ' + r.section + '.' + k + ' = ' + r[k] + ', manual row ' + m[k]);
    });
  });
  if (rows.length !== Object.keys(manual).length) throw new Error('pps_ir: ' + rows.length + ' wards, ' + Object.keys(manual).length + ' manual rows');
  const irRec = { id: 'pps_demo_2026_ir', year: 2026, type: 'pps_ir', ir: ir, _importedAt: C.stamp('2026-05-14', 10), _sourceFile: SOURCE };
  const out = pps.filter(r => !(r.year === 2026 && r.type !== 'study_meta')).concat([irRec], rows);
  return { pps: out, report: { patients: ir.patients.length, hais: ir.hais.length, amu: ir.amu.length, resistance: ir.resistance.length, wards: rows.length } };
};
