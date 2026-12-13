// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.42 (H1, C16 punctul 2) - scrie src/js/pps_adapters/helicwin_code_map.js din ReferencePPS.mdb (HelicsWin.Net), pe bundle-ul aplicatiei
// (src/lib/mdb-reader.bundle.js, acelasi incarcator ca mdb_shape.js). Determinist: aceleasi constante HWN_* ca pana la 0.41 (scrise atunci
// cu un script PowerShell care nu e in repo), cheile sortate numeric (HWN_ATC_NAMES dupa cod), randul cu codul gol (ID 1) nu se scrie, id-urile
// se iau din fisier (nu din pozitie: tbl_hosp_data_h_type incepe la 14). Antet: „generated — do not edit”, versiunea schemei (tabelul
// settings, `version`) si md5-ul fisierului sursa. H1 a scris listele de pana la 0.41 (aceleasi valori); H2 adauga, dupa ele, listele
// microorganismelor (cu ASTGroupCode si MinGroupCode), siturilor (cu SiteGroupCode), specialitatilor, tipului de spital si campurilor
// codificate din tbl_hai / tbl_hai_res pe care adaptorul le lasa pana la 0.41 ca id-uri brute (C16 punctul 3).
//
//   node dev-tools/eu-tools/helicwin_code_map_gen.js [ReferencePPS.mdb]           scrie fisierul (implicit dev-tools/eu-tools/ref/ReferencePPS.mdb)
//   node dev-tools/eu-tools/helicwin_code_map_gen.js [ReferencePPS.mdb] --check   iesire 1 daca fisierul din repo nu e exact ce ar scrie (in suita)
//   node dev-tools/eu-tools/helicwin_code_map_gen.js [ReferencePPS.mdb] --etalon out.json
//        etalonul helicwin_reference_v<schema>.json: toate tabelele in afara de tbl_amu_brand (1 890 de randuri, fara cititor) si settings
//        (132 de tabele, 1 529 de randuri la schema 12), cu randurile asa cum sunt in fisier
// ReferencePPS.mdb nu are date de pacient, de spital sau de sectie (doar liste de coduri; ref/README.md). Generatorul se opreste daca
// gaseste in fisier un tabel care nu e lista de coduri (tbl_pats, tbl_hai, tbl_hosp_data ... fara sufix de lista).
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const REPO = path.join(__dirname, '..', '..');
const OUT = path.join(REPO, 'src', 'js', 'pps_adapters', 'helicwin_code_map.js');
const DEF_MDB = path.join(__dirname, 'ref', 'ReferencePPS.mdb');

function readTables(mdbPath) {
  const ctx = { console, TextDecoder, TextEncoder, Uint8Array, ArrayBuffer };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(REPO, 'src', 'lib', 'mdb-reader.bundle.js'), 'utf8'), ctx, { filename: 'mdb-reader.bundle.js' });
  const buf = fs.readFileSync(mdbPath);
  const rd = new ctx.MDBReader(ctx.Buffer.from(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)));
  const T = {};
  for (const n of rd.getTableNames()) T[n] = rd.getTable(n).getData();
  // plasa: un export cu date (tabelele de baza ale unui studiu) nu e fisierul de referinta
  const DATA = ['tbl_pats', 'tbl_hai', 'tbl_hai_res', 'tbl_amu', 'tbl_hosp_data', 'tbl_ward', 'tbl_ward_den1', 'tbl_ward_den2'];
  const bad = DATA.filter(n => T[n] && T[n].length);
  if (bad.length) throw new Error('nu e ReferencePPS.mdb (tabele cu date: ' + bad.join(', ') + ')');
  return { T, md5: crypto.createHash('md5').update(buf).digest('hex') };
}
function schemaVersion(T) { const r = (T.settings || []).find(x => x && x.property === 'version'); return r ? String(r.val) : null; }

// id -> cod, fara randul cu codul gol; ordinea numerica
function idCode(T, name) {
  if (!T[name]) throw new Error('lipseste tabelul ' + name);
  const o = {};
  T[name].filter(r => r.Code !== null && r.Code !== undefined && r.Code !== '').sort((a, b) => a.ID - b.ID).forEach(r => { o[r.ID] = r.Code; });
  return o;
}
// listele da / nu / necunoscut pe care le rezolva adaptorul (resolveYesNo: p_cl, p_pl, p_uc, p_mv, p_has_hai, p_has_amu) au aceleasi id-uri
// (2 = N, 3 = UNK, 4 = Y), deci o singura harta; se verifica. NU toate listele da / nu din fisier: cele patru ale chestionarului de spital
// (tbl_hosp_data_h_v_fte_ast_ipc, _fte_ast_job, _fte_correct, tbl_hosp_data_hc_ward_excl) au 2 = Y, 3 = N, 4 = UNK — fara cititor azi.
const YESNO_TABLES = ['tbl_pats_p_cl', 'tbl_pats_p_pl', 'tbl_pats_p_uc', 'tbl_pats_p_mv', 'tbl_pats_p_has_hai', 'tbl_pats_p_has_amu'];
function yesNo(T) {
  const ref = YESNO_TABLES[0], base = JSON.stringify(idCode(T, ref)), yn = YESNO_TABLES;
  const diff = yn.filter(n => JSON.stringify(idCode(T, n)) !== base);
  if (diff.length) throw new Error('listele da / nu ale adaptorului nu au aceleasi id-uri: ' + diff.join(', '));
  const V = { N: false, UNK: null, Y: true }, m = idCode(T, ref), o = {};
  Object.keys(m).forEach(k => { o[k] = V[m[k]]; });
  return { map: o, n: yn.length };
}
// McCabe: codul protocolului -> scorul pe care il citeste adaptorul (1 / 2 / 3, necunoscut = null)
function mcCabe(T) {
  const V = { NONFATAL: 1, ULTFATAL: 2, RAPFATAL: 3, UNK: null }, m = idCode(T, 'tbl_pats_p_mc'), o = {};
  Object.keys(m).forEach(k => { if (!(m[k] in V)) throw new Error('tbl_pats_p_mc: cod necunoscut ' + m[k]); o[k] = V[m[k]]; });
  return o;
}
// cod -> o coloana a randului (ASTGroupCode, MinGroupCode, SiteGroupCode), pentru TOATE codurile listei (null unde coloana e goala):
// o cheie prezenta = cod cunoscut in lista HelicsWin, deci grupa ei decide; o cheie lipsa = alt cod, cititorul are rezerva lui
function codeCol(T, name, col) {
  const o = {};
  T[name].filter(r => r.Code).sort((a, b) => a.Code < b.Code ? -1 : a.Code > b.Code ? 1 : 0).forEach(r => {
    if (!(col in r)) throw new Error(name + ': lipseste coloana ' + col);
    o[r.Code] = (r[col] === undefined || r[col] === '') ? null : r[col];
  });
  return o;
}
function atcNames(T) {
  const o = {};
  T.tbl_amu_atc.filter(r => r.Code).sort((a, b) => a.Code < b.Code ? -1 : a.Code > b.Code ? 1 : 0).forEach(r => { o[r.Code] = r.Description; });
  return o;
}
const js = o => '{' + Object.keys(o).map(k => (/^\d+$/.test(k) ? k : JSON.stringify(k)) + ':' + JSON.stringify(o[k])).join(',') + '}';

// constanta -> [tabelul din fisier, cum se construieste]; ordinea e cea din fisierul de pana la 0.41
function lists(T) {
  const yn = yesNo(T);
  return {
    yesNoTables: yn.n,
    rows: [
      ['HWN_AMU_IND', 'tbl_amu_ind', idCode(T, 'tbl_amu_ind')],
      ['HWN_AMU_ROU', 'tbl_amu_rou', idCode(T, 'tbl_amu_rou')],
      ['HWN_AMU_DIA', 'tbl_amu_dia', idCode(T, 'tbl_amu_dia')],
      ['HWN_AMU_CHANGE', 'tbl_amu_change', idCode(T, 'tbl_amu_change')],
      ['HWN_AMU_REA', 'tbl_amu_rea', idCode(T, 'tbl_amu_rea')],
      ['HWN_GENDER', 'tbl_gender', idCode(T, 'tbl_gender')],
      ['HWN_P_MC', 'tbl_pats_p_mc (NONFATAL 1, ULTFATAL 2, RAPFATAL 3, UNK null)', mcCabe(T)],
      ['HWN_YESNO', 'tbl_pats_p_cl / _pl / _uc / _mv / _has_hai / _has_amu, aceleasi id-uri (N false, UNK null, Y true)', yn.map],
      ['HWN_P_SURG', 'tbl_pats_p_surg', idCode(T, 'tbl_pats_p_surg')],
      ['HWN_AMU_ATC', 'tbl_amu_atc', idCode(T, 'tbl_amu_atc')],
      ['HWN_ATC_NAMES', 'tbl_amu_atc (Code -> Description)', atcNames(T)],
      ['HWN_HAI_ORI', 'tbl_hai_i_ori', idCode(T, 'tbl_hai_i_ori')],
      ['HWN_HAI_B_ORI', 'tbl_hai_i_b_ori', idCode(T, 'tbl_hai_i_b_ori')],
      ['HWN_HAI_ADM', 'tbl_hai_i_adm', idCode(T, 'tbl_hai_i_adm')],
      ['HWN_IR_SIR', 'tbl_hai_res_ir_sir1', idCode(T, 'tbl_hai_res_ir_sir1')],
      ['HWN_IR_PDR', 'tbl_hai_res_ir_pdr', idCode(T, 'tbl_hai_res_ir_pdr')],
      // 0.42 H2 (C16 punctul 3)
      ['HWN_HAI_MO', 'tbl_hai_res_i_mo (microorganism, six-letter code)', idCode(T, 'tbl_hai_res_i_mo')],
      ['HWN_HAI_MO_AST', 'tbl_hai_res_i_mo (Code -> ASTGroupCode: the marker group, null = none)', codeCol(T, 'tbl_hai_res_i_mo', 'ASTGroupCode')],
      ['HWN_HAI_MO_MIN', 'tbl_hai_res_i_mo (Code -> MinGroupCode)', codeCol(T, 'tbl_hai_res_i_mo', 'MinGroupCode')],
      ['HWN_HAI_SITE', 'tbl_hai_i_site (tbl_hai.i_site and tbl_hai_res.i_site)', idCode(T, 'tbl_hai_i_site')],
      ['HWN_HAI_SITE_GROUP', 'tbl_hai_i_site (Code -> SiteGroupCode)', codeCol(T, 'tbl_hai_i_site', 'SiteGroupCode')],
      ['HWN_W_SPEC', 'tbl_ward_den1_w_spec (ward specialty)', idCode(T, 'tbl_ward_den1_w_spec')],
      ['HWN_W_CONSPEC', 'tbl_pats_w_conspec (consultant / patient specialty; tbl_ward_den2_w_conspec is another list, 59 rows)', idCode(T, 'tbl_pats_w_conspec')],
      ['HWN_H_TYPE', 'tbl_hosp_data_h_type (ids start at 14)', idCode(T, 'tbl_hosp_data_h_type')],
      ['HWN_HAI_I_ID', 'tbl_hai_i_id (relevant device in situ: N / UNK / Y / NA)', idCode(T, 'tbl_hai_i_id')],
      ['HWN_HAI_CURWARD', 'tbl_hai_i_currentward (HAI associated to current ward)', idCode(T, 'tbl_hai_i_currentward')],
      ['HWN_HAI_VASO', 'tbl_hai_i_vasopressor', idCode(T, 'tbl_hai_i_vasopressor')],
      ['HWN_IR_SIR2', 'tbl_hai_res_ir_sir2', idCode(T, 'tbl_hai_res_ir_sir2')]
    ]
  };
}

// partea care nu e date (rezolvitorii si exportul): pana la resolveYesNo / atcName neschimbata fata de 0.41; H2 adauga rezolvitorii
// listelor noi (acelasi _resolveOrFallback: un cod scris deja ca text trece neschimbat, un id necunoscut = HW:<CAMP>-<id>) si cheile lor
const TAIL = `
// -- Helper: resolve integer ID -> ECDC code; fallback to HW:prefix-N if unmapped --
function _resolveOrFallback(id, map, prefix) {
  if (id === null || id === undefined || id === '') return null;
  if (typeof id === 'string' && !/^-?[0-9]+$/.test(id)) return id;  // already a string code
  const n = typeof id === 'number' ? id : parseInt(id, 10);
  if (isNaN(n)) return null;
  return map[n] !== undefined ? map[n] : (prefix + n);
}

function resolveAmuAtc(v)    { return _resolveOrFallback(v, HWN_AMU_ATC, 'HW:ATC-'); }
function resolveAmuInd(v)    { return _resolveOrFallback(v, HWN_AMU_IND, 'HW:IND-'); }
function resolveAmuRou(v)    { return _resolveOrFallback(v, HWN_AMU_ROU, 'HW:ROU-'); }
function resolveAmuDia(v)    { return _resolveOrFallback(v, HWN_AMU_DIA, 'HW:DIA-'); }
function resolveAmuChange(v) { return _resolveOrFallback(v, HWN_AMU_CHANGE, 'HW:CHG-'); }
function resolveAmuRea(v)    { return _resolveOrFallback(v, HWN_AMU_REA, 'HW:REA-'); }
function resolveGender(v)    { return _resolveOrFallback(v, HWN_GENDER, 'HW:SEX-'); }
function resolvePSurg(v)     { return _resolveOrFallback(v, HWN_P_SURG, 'HW:SURG-'); }
function resolvePMcCabe(v) {
  if (typeof v !== 'number') return null;
  return HWN_P_MC[v] !== undefined ? HWN_P_MC[v] : null;
}
function resolveYesNo(v) {
  if (typeof v !== 'number') return null;
  return HWN_YESNO[v] !== undefined ? HWN_YESNO[v] : null;
}
function atcName(code) { return (code && HWN_ATC_NAMES[code]) || null; }

// -- 0.42 H2: tbl_hai, tbl_hai_res, tbl_ward_den1, tbl_pats, tbl_hosp_data --
function resolveHaiMo(v)      { return _resolveOrFallback(v, HWN_HAI_MO, 'HW:MO-'); }
function resolveHaiSite(v)    { return _resolveOrFallback(v, HWN_HAI_SITE, 'HW:SITE-'); }
function resolveWSpec(v)      { return _resolveOrFallback(v, HWN_W_SPEC, 'HW:SPEC-'); }
function resolveWConspec(v)   { return _resolveOrFallback(v, HWN_W_CONSPEC, 'HW:CONSPEC-'); }
function resolveHType(v)      { return _resolveOrFallback(v, HWN_H_TYPE, 'HW:HTYPE-'); }
function resolveHaiAdm(v)     { return _resolveOrFallback(v, HWN_HAI_ADM, 'HW:ADM-'); }
function resolveHaiDevice(v)  { return _resolveOrFallback(v, HWN_HAI_I_ID, 'HW:ID-'); }
function resolveHaiCurWard(v) { return _resolveOrFallback(v, HWN_HAI_CURWARD, 'HW:CURWARD-'); }
function resolveHaiVaso(v)    { return _resolveOrFallback(v, HWN_HAI_VASO, 'HW:VASO-'); }
function resolveIrSir1(v)     { return _resolveOrFallback(v, HWN_IR_SIR, 'HW:SIR1-'); }
function resolveIrSir2(v)     { return _resolveOrFallback(v, HWN_IR_SIR2, 'HW:SIR2-'); }
function resolveIrPdr(v)      { return _resolveOrFallback(v, HWN_IR_PDR, 'HW:PDR-'); }
// marker group of a microorganism code (ASTGroupCode): undefined = not a code of the HelicsWin list, null = a code without a group
function moAstGroup(code) { const c = String(code || '').trim().toUpperCase(); return Object.prototype.hasOwnProperty.call(HWN_HAI_MO_AST, c) ? HWN_HAI_MO_AST[c] : undefined; }
function siteGroup(code) { const c = String(code || '').trim().toUpperCase(); return Object.prototype.hasOwnProperty.call(HWN_HAI_SITE_GROUP, c) ? HWN_HAI_SITE_GROUP[c] : undefined; }

if (typeof window !== 'undefined') {
  window.HelicWinCodeMap = {
    resolveAmuAtc, resolveAmuInd, resolveAmuRou, resolveAmuDia, resolveAmuChange, resolveAmuRea,
    resolveGender, resolvePSurg, resolvePMcCabe, resolveYesNo, atcName,
    HWN_AMU_ATC, HWN_AMU_IND, HWN_AMU_ROU, HWN_AMU_DIA, HWN_ATC_NAMES,
    HWN_HAI_ORI, HWN_HAI_B_ORI, HWN_HAI_ADM, HWN_IR_SIR, HWN_IR_PDR,
    resolveHaiMo, resolveHaiSite, resolveWSpec, resolveWConspec, resolveHType, resolveHaiAdm, resolveHaiDevice, resolveHaiCurWard,
    resolveHaiVaso, resolveIrSir1, resolveIrSir2, resolveIrPdr, moAstGroup, siteGroup,
    HWN_HAI_MO, HWN_HAI_MO_AST, HWN_HAI_MO_MIN, HWN_HAI_SITE, HWN_HAI_SITE_GROUP, HWN_W_SPEC, HWN_W_CONSPEC, HWN_H_TYPE,
    HWN_HAI_I_ID, HWN_HAI_CURWARD, HWN_HAI_VASO, HWN_IR_SIR2
  };
}
`;

function build(mdbPath) {
  const { T, md5 } = readTables(mdbPath || DEF_MDB), v = schemaVersion(T), L = lists(T);
  let s = '// SPDX-License-Identifier: EUPL-1.2\n// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan\n' +
    '// =========================================================================\n' +
    '// HelicsWin.Net integer ID -> ECDC canonical code lookup tables (ECDC PPS protocol v6.1)\n' +
    '// GENERATED — DO NOT EDIT. Written by dev-tools/eu-tools/helicwin_code_map_gen.js from ReferencePPS.mdb\n' +
    '// (HelicsWin.Net schema ' + (v || '?') + ', md5 ' + md5 + '). The suite checks it is up to date (--check).\n' +
    '// =========================================================================\n\n';
  L.rows.forEach(([name, src, obj]) => { s += '// ' + src + ' (' + Object.keys(obj).length + ')\nconst ' + name + ' = ' + js(obj) + ';\n'; });
  return s + TAIL;
}
function etalon(mdbPath) {
  const { T, md5 } = readTables(mdbPath || DEF_MDB), v = schemaVersion(T);
  const names = Object.keys(T).filter(n => n !== 'tbl_amu_brand' && n !== 'settings').sort();
  const tables = {}; let rows = 0;
  names.forEach(n => { tables[n] = T[n]; rows += T[n].length; });
  return { source: { file: path.basename(mdbPath || DEF_MDB), md5: md5, schemaVersion: v, excluded: ['tbl_amu_brand', 'settings'] }, tableCount: names.length, rowCount: rows, tables: tables };
}

module.exports = { build, etalon, readTables, lists, OUT, DEF_MDB };

if (require.main === module) {
  const a = process.argv.slice(2), mdb = a.find(x => !/^--/.test(x) && a[a.indexOf(x) - 1] !== '--etalon') || DEF_MDB;
  if (a.includes('--etalon')) {
    const out = a[a.indexOf('--etalon') + 1]; if (!out) { console.log('--etalon <out.json>'); process.exit(2); }
    const e = etalon(mdb); fs.writeFileSync(out, JSON.stringify(e, null, 1) + '\n');
    console.log('etalon: ' + e.tableCount + ' tabele, ' + e.rowCount + ' randuri (schema ' + e.source.schemaVersion + ') -> ' + out);
    process.exit(0);
  }
  const s = build(mdb);
  if (a.includes('--check')) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === s; console.log(ok ? 'helicwin_code_map.js la zi' : 'helicwin_code_map.js NU e la zi: node dev-tools/eu-tools/helicwin_code_map_gen.js'); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(OUT, s); console.log('scris ' + path.relative(REPO, OUT) + ' (' + s.length + ' B)');
}
