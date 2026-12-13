// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════════════════
// generate_demo_data.js — produces dev-tools/demo_data.json
//
// Synthetic data for testing and demos: "Spital Demo Municipal Exemplu", 2025 in full and 2026 up to
// 30.09.2026, every module of the app filled. Clearly fake: fictional staff names, patients by
// initials only. Zero real patient data.
//
// Usage:  node dev-tools/generate_demo_data.js [--en] [--out <file>]
// Output: dev-tools/demo_data.json (first-run wizard "Import" or Configurare → Import backup)
//         --en: dev-tools/demo_data_en.json, the same records and numbers with the text in English
//         (dev-tools/demo/en.js; the Romanian demo stays the regression baseline); from 0.31 the 2026 point prevalence
//         survey is an imported HelicsWin study (synthetic IR, dev-tools/demo/pps_ir.js) with the same ward figures;
//         from 0.36 the CDI fields of the European edition (dev-tools/demo/icd_en.js) and from 0.37 the rapid protein
//         tests in the atp store (dev-tools/demo/atp_prot_en.js) — English demo only, after the translation pass
//
// The data is built by the modules in dev-tools/demo/ (one per group of stores; rules in
// dev-tools/demo/common.js). This file only runs them in dependency order, merges their stores and
// config, and checks the result. Each module reads the app's own lists from src/js, so a name or code
// the app no longer knows stops the generator instead of producing a demo that silently shows blanks.
// ═════════════════════════════════════════════════════════════════════════

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const C = require('./demo/common');

const SRC = path.join(__dirname, '..', 'src', 'js');
const ARGS = process.argv.slice(2);
const EN = ARGS.indexOf('--en') >= 0;
const PARTIAL = ARGS.indexOf('--partial') >= 0;   // --en --partial: write even with untranslated fields (while writing the dictionaries)
const OUT_ARG = ARGS.indexOf('--out') >= 0 ? ARGS[ARGS.indexOf('--out') + 1] : null;
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');

// Build order: a module may read the stores of the modules before it (ctx.stores).
const MODULES = [
  'activity',    // hospital_activity, atb_consum
  'iaam',        // background HAI cases
  'outbreaks',   // outbreaks, icd_cases, aes_events + outbreak and CDI HAI cases
  'lab',         // lab_isolates, ipc_registry (amr_alert); adds bulletins to the HAI cases in place
  'quality',     // autocontrol, audits, atp, uvcheck, documents, deadlines, events
  'trainings', 'biocide', 'waste',
  'pps', 'registry', 'approvals',
  'objectives'   // objectives + ipc_categories
];

// Every store of the app (core.js ST). All are written, empty ones included, so importing the demo
// replaces whatever the browser had in every module.
const STORES = ['iaam', 'autocontrol', 'deseuri', 'biocide', 'pps', 'documents', 'deadlines', 'events', 'audits',
  'trainings', 'atp', 'uvcheck', 'atb_consum', 'objectives', 'lab_isolates', 'hospital_activity', 'outbreaks',
  'atb_approvals', 'ipc_registry', 'icd_cases', 'aes_events'];

// ── base config ─────────────────────────────────────────────────────────
const APP_VERSION = (read('config.js').match(/APP_VERSION='([^']+)'/) || [])[1];
if (!APP_VERSION) throw new Error('APP_VERSION not found in src/js/config.js');

// The Romanian default lists of config.js (risk factors, comorbidities, devices, device-day types).
// The demo is in Romanian and its HAI cases use these names; the EU edition's defaults are English,
// so without them the wizard would show the demo's names as extra chips and the device rates in
// Statistici Spital (which match the device-day type names) would count 0 cases.
function roList(src, marker) {
  const i = src.indexOf(marker);
  if (i < 0) throw new Error('config.js: ' + marker + ' not found');
  const j = src.indexOf(']:[', i);
  const k = src.indexOf('];', j);
  const ctx = { RF_PREV_ADMISSION: 'Internare anterioara (ultimele 6 luni)' };
  vm.createContext(ctx);
  return JSON.parse(JSON.stringify(vm.runInContext('[' + src.slice(j + 3, k) + ']', ctx)));
}
const CFG_SRC = read('config.js');
// 0.40 M4: RF_PREV_ADMISSION is the Romanian key in every edition (the English name is only a display label)
if (CFG_SRC.indexOf("const RF_PREV_ADMISSION='Internare anterioara (ultimele 6 luni)';") < 0)
  throw new Error('config.js: RF_PREV_ADMISSION changed, update roList()');

const personnel = [
  { id: 'p_dem_1', name: 'Dr. Elena Demo',    title: 'Medic primar epidemiolog', role: 'coordinator',         sign: true },
  { id: 'p_dem_2', name: 'As. Maria Exemplu', title: 'Asistent sef igiena',      role: 'asistent_igiena',     sign: true },
  { id: 'p_dem_3', name: 'Dr. Ion Test',      title: 'Director medical',         role: 'director_medical',    sign: true },
  { id: 'p_dem_4', name: 'Ec. Ana Fictiva',   title: 'Manager spital',           role: 'manager',             sign: true },
  { id: 'p_dem_5', name: 'Ing. Paul Sample',  title: 'Responsabil deseuri',      role: 'responsabil_deseuri', sign: false }
];

// No lang / ai_* keys: importing the demo must not switch the user's language or AI settings.
const config = {
  id: 1,
  setup_complete: true,
  hospital_name: 'Spital Demo Municipal Exemplu',
  hospital_short: 'SDM',
  hospital_code: '999000',
  cpiaam_name: 'C.P.I.A.A.M. Demo',
  author_name: 'Dr. Elena Demo',
  current_user: 'Dr. Elena Demo',
  sections: C.SECTIONS.map(s => Object.assign({}, s)),
  personnel: personnel,
  risk_factors_config: roList(CFG_SRC, 'CFG.risk_factors_config=_seedEn()'),
  comorbidities_config: roList(CFG_SRC, 'CFG.comorbidities_config=_seedEn()'),
  devices_config: roList(CFG_SRC, 'CFG.devices_config=_seedEn()'),
  device_day_types: roList(CFG_SRC, 'function _DEFAULT_DEVICE_DAYS(){return _seedEn()')
};
const BASE_KEYS = Object.keys(config);

// ── run the modules ─────────────────────────────────────────────────────
const stores = {};
STORES.forEach(s => { stores[s] = []; });
const cfgFrom = {};
MODULES.forEach(name => {
  const res = require('./demo/' + name)({ stores: stores });
  Object.keys(res.stores || {}).forEach(s => {
    if (!stores[s]) throw new Error(name + '.js returns unknown store ' + s);
    stores[s].push(...res.stores[s]);
  });
  Object.keys(res.config || {}).forEach(k => {
    if (BASE_KEYS.indexOf(k) >= 0 || cfgFrom[k]) throw new Error('config key ' + k + ' set twice (' + (cfgFrom[k] || 'base') + ', ' + name + ')');
    cfgFrom[k] = name;
    config[k] = res.config[k];
  });
  Object.keys(res.sectionPatch || {}).forEach(id => {
    const sec = config.sections.find(s => s.id === id);
    if (!sec) throw new Error(name + '.js patches unknown section ' + id);
    Object.assign(sec, res.sectionPatch[id]);
  });
});

// HAI register numbers: one sequence per year over all cases (background, outbreak, CDI), in
// reporting order, as the CPIAAM register is kept.
C.YEARS.forEach(y => {
  stores.iaam.filter(r => r.year === y)
    .sort((a, b) => (a.date_reported + a.id) < (b.date_reported + b.id) ? -1 : 1)
    .forEach((r, i) => { r.reg_number = (i + 1) + '/' + y; });
});

// ── checks ──────────────────────────────────────────────────────────────
const problems = [];
STORES.forEach(s => {
  const seen = new Set();
  stores[s].forEach(r => {
    if (r.id == null) problems.push(s + ': record without id');
    else if (seen.has(r.id)) problems.push(s + ': duplicate id ' + r.id);
    seen.add(r.id);
  });
});
// diacritics: the demo text is Romanian without them (like the rest of the demo)
const DIAC = /[ăâîșțşţĂÂÎȘȚŞŢ]/;
function walk(v, where, fn) {
  if (typeof v === 'string') fn(v, where);
  else if (Array.isArray(v)) v.forEach(x => walk(x, where, fn));
  else if (v && typeof v === 'object') Object.keys(v).forEach(k => walk(v[k], where + '.' + k, fn));
}
const diac = {};
STORES.forEach(s => stores[s].forEach(r => walk(r, s, (str, w) => { if (DIAC.test(str)) diac[w] = (diac[w] || 0) + 1; })));
Object.keys(diac).forEach(w => problems.push('diacritics in ' + w + ' (' + diac[w] + ')'));
// dates after DEMO_TODAY: listed per field; only fields that are future by meaning may have them
const future = {};
STORES.forEach(s => stores[s].forEach(r => walk(r, s, (str, w) => {
  if (/^\d{4}-\d{2}-\d{2}/.test(str) && str.slice(0, 10) > C.DEMO_TODAY) future[w] = (future[w] || 0) + 1;
})));
if (problems.length) { console.error('Demo data NOT written:\n  ' + problems.join('\n  ')); process.exit(1); }

// ── English text (--en) ─────────────────────────────────────────────────
let enReport = null;
if (EN) {
  let T;
  try { T = require('./demo/en').translate({ config: config, stores: stores }, { partial: PARTIAL }); }
  catch (e) { console.error(e.message); process.exit(1); }
  Object.keys(config).forEach(k => { delete config[k]; });
  Object.assign(config, T.config);
  STORES.forEach(s => { stores[s] = T.stores[s]; });
  enReport = T.report;
  // 0.31 - the 2026 survey as an imported HelicsWin study (synthetic IR), English demo only (dev-tools/demo/pps_ir.js)
  const P = require('./demo/pps_ir')({ config: config, stores: stores });
  stores.pps = P.pps;
  const seen = new Set();
  stores.pps.forEach(r => { if (seen.has(r.id)) { console.error('pps: duplicate id ' + r.id); process.exit(1); } seen.add(r.id); });
  enReport.ppsIr = P.report;
  // 0.36 (C14) - the CDI fields only the European edition reads (ECDC CDI protocol v2.4), English demo only (dev-tools/demo/icd_en.js)
  try { enReport.icdEn = require('./demo/icd_en')({ config: config, stores: stores }).report; }
  catch (e) { console.error(e.message); process.exit(1); }
  // 0.37 (D5) - rapid protein tests in the atp store (CPIAAM 14.15-14.19), English demo only (dev-tools/demo/atp_prot_en.js)
  try { enReport.atpProt = require('./demo/atp_prot_en')({ config: config, stores: stores }).report; }
  catch (e) { console.error(e.message); process.exit(1); }
}

// ── write ───────────────────────────────────────────────────────────────
const output = {
  version: APP_VERSION,
  _demo: true,
  _generated: C.DEMO_TODAY,
  _disclaimer: 'SYNTHETIC DATA — ' + config.hospital_name + '. Not real patients or staff. For testing and demos only.',
  config: config
};
STORES.forEach(s => { output[s] = stores[s]; });
const outPath = OUT_ARG ? path.resolve(OUT_ARG) : path.join(__dirname, EN ? 'demo_data_en.json' : 'demo_data.json');
fs.writeFileSync(outPath, JSON.stringify(output, null, 2) + '\n');

console.log('=== ' + path.basename(outPath) + ' generated (app version ' + APP_VERSION + (EN ? ', English' : '') + ') ===');
if (enReport) {
  console.log('English: ' + enReport.groups.length + ' dictionary files, ' + enReport.commonPairs + ' pairs from the app lists');
  if (enReport.unused.length) console.log('  unused dictionary entries (' + enReport.unused.length + '): ' + enReport.unused.slice(0, 5).join('; '));
  if (enReport.icdEn) console.log('  CDI fields of the European edition: ' + enReport.icdEn.set.join(', '));
  if (enReport.atpProt) console.log('  Rapid protein tests: ' + enReport.atpProt.tests + ' (2025: ' + enReport.atpProt.perYear[2025] + ', 2026: ' + enReport.atpProt.perYear[2026] + '; clean ' + enReport.atpProt.clean[2025] + ' / ' + enReport.atpProt.clean[2026] + ')');
  if (enReport.ppsIr) console.log('  PPS 2026 as a synthetic HelicsWin import: ' + enReport.ppsIr.patients + ' patients, ' + enReport.ppsIr.hais + ' HAI, ' + enReport.ppsIr.amu + ' AMU, ' + enReport.ppsIr.resistance + ' isolates, ' + enReport.ppsIr.wards + ' wards');
  if (enReport.kept.length) console.log('  Romanian-looking values left in keep fields (must be app keys or names): ' + enReport.kept.length + '\n    ' + enReport.kept.join('\n    '));
  if (enReport.problems.length) console.log('PARTIAL — ' + enReport.problems.length + ' problems:\n  ' + enReport.problems.join('\n  '));
}
console.log('Size: ' + Math.round(fs.statSync(outPath).size / 1024) + ' KB');
console.log('Records per store (total   2025 / 2026 / no year):');
STORES.forEach(s => {
  const a = stores[s], y25 = a.filter(r => r.year === 2025).length, y26 = a.filter(r => r.year === 2026).length;
  console.log('  ' + s.padEnd(18) + String(a.length).padStart(5) + '   ' + y25 + ' / ' + y26 + ' / ' + (a.length - y25 - y26));
});
console.log('Config keys: ' + Object.keys(config).join(', '));
if (Object.keys(future).length) {
  console.log('Dates after ' + C.DEMO_TODAY + ' (must be future by meaning):');
  Object.keys(future).sort().forEach(w => console.log('  ' + w + ': ' + future[w]));
}
