// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: SMART objectives (Obiective SMART IPC), 2025 and 2026, plus the IPC categories they hang on.
// Stores: objectives. Config: ipc_categories.
//
// ── config.ipc_categories ─────────────────────────────────────────────────
// The 36 categories a fresh install ends with: the 22 seeded by loadCfg() (config.js, "Migrate:
// populate ipc_categories if missing"), the 7 appended by the audit_type migrations and the 7 HII
// ones (which already have fixed ids in the app). Order, names, colours and source_module are the
// app's. Only the ids are fixed here: the app gives them random genId('ipc') ids, and a backup import
// without this key keeps the browser's own random ids, so no demo audit or objective could point at them.
// Nothing is appended by loadCfg() after import (every migration finds its category), and ensureConfigIds()
// keeps these ids (badId only replaces empty / 'undefined' / NaN ids).
//
// Ids OTHER MODULES RELY ON:
//   audits.audit_type (audituri.js saves the category id, and obiective.js compares it literally):
//     ipc_igm (hand hygiene)            ipc_dotare_igiena (hygiene point equipment)
//     ipc_curatenie (cleaning)          ipc_rotatie_biocide (biocide rotation)
//     ipc_sterilizare (sterilization)   ipc_preoperator (preoperative preparation)
//     ipc_agregat (aggregate IPC audit; without one, objective 18 averages ALL audits of the year)
//     plus any other audit grid: ipc_<audit_type> (e.g. ipc_deseuri, ipc_precautiuni_izolare,
//     ipc_stewardship, ipc_atb_fo, ipc_ipcaf) and hii_iap / hii_cvp / hii_cvc / hii_ssi / hii_sst / hii_itu / hii_atb.
//   objectives.ipc_category_id: the ids above plus ipc_supraveghere, ipc_dispozitive, ipc_ssi,
//     ipc_atb_consum, ipc_instruire, ipc_focare (categories without an audit grid).
//
// ── stores.objectives ─────────────────────────────────────────────────────
// The 20 standard objectives for each year, exactly as _initYearFromTemplate() (obiective.js) creates
// them. OBJ_TEMPLATES is read from src/js/obiective.js at generation time, so titles stay byte-exact:
// for iaam and atb_consum the metric is chosen from title_ro ('cauti', 'clabsi', 'vap', 'ssi',
// 'raportate'+'24', 'aware'/'access'). The template's category is resolved with the app's own
// _resolveIpcCatId, also read from the source. Frequency and unit stay the Romanian codes the app
// stores ('Lunar', 'ore'); the English labels are applied on display.
//
// Values: auto objectives are computed live by the app (_calcAutoValue) from the other stores, so
// they carry recorded_values: [] — the app ignores recorded values on auto objectives anyway (only
// manual objectives read the LAST recorded value, obiective.js rObiective / analysis.js collectAllData).
// The two manual templates are code 5 "Timp reactie suspiciune focar" (hours from suspicion to
// measures, target <= 24) and code 19 "Timp control focar epidemic" (hours from confirmation to
// control, target <= 72). Their recorded_values follow the demo outbreaks listed in OUTBREAKS below.
// recorded_values item = {period, value, date, note} (obiective.js _recordManualValue): period is free
// text (the app's placeholder: "T1 2025, Ian 2025"), value a number, date the day the value was
// recorded (todayISO at the time, so never after DEMO_TODAY), note free text.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const C = require('./common');

const IPC_CATEGORIES = [
  {id:'ipc_igm',name_ro:'Igiena mainilor',name_en:'Hand hygiene',color:'#1565C0',source_module:'audit',audit_type:'igm',standard:true,active:true},
  {id:'ipc_dotare_igiena',name_ro:'Dotare puncte igiena',name_en:'Hygiene point equipment',color:'#2E7D32',source_module:'audit',audit_type:'dotare_igiena',standard:true,active:true},
  {id:'ipc_curatenie',name_ro:'Curatenie si dezinfectie',name_en:'Cleaning & disinfection',color:'#E65100',source_module:'audit',audit_type:'curatenie',standard:true,active:true},
  {id:'ipc_rotatie_biocide',name_ro:'Rotatie biocide',name_en:'Biocide rotation',color:'#6A1B9A',source_module:'audit',audit_type:'rotatie_biocide',standard:true,active:true},
  {id:'ipc_sterilizare',name_ro:'Sterilizare si reprocesare',name_en:'Sterilization & reprocessing',color:'#00695C',source_module:'audit',audit_type:'sterilizare',standard:true,active:true},
  {id:'ipc_preoperator',name_ro:'Pregatire preoperatorie',name_en:'Preoperative preparation',color:'#AD1457',source_module:'audit',audit_type:'preoperator',standard:true,active:true},
  {id:'ipc_deseuri',name_ro:'Gestionare deseuri',name_en:'Waste management',color:'#795548',source_module:'audit',audit_type:'deseuri',standard:true,active:true},
  {id:'ipc_governance_ipc',name_ro:'Governance IPC',name_en:'IPC Governance',color:'#5E35B1',source_module:'audit',audit_type:'governance_ipc',standard:true,active:true},
  {id:'ipc_precautiuni_izolare',name_ro:'Precautiuni izolare',name_en:'Isolation precautions',color:'#C62828',source_module:'audit',audit_type:'precautiuni_izolare',standard:true,active:true},
  {id:'ipc_supraveghere',name_ro:'Supraveghere epidemiologica',name_en:'Epidemiological surveillance',color:'#0D47A1',source_module:'iaam',audit_type:null,standard:true,active:true},
  {id:'ipc_dispozitive',name_ro:'Dispozitive invazive',name_en:'Invasive devices',color:'#B71C1C',source_module:'iaam',audit_type:null,standard:true,active:true},
  {id:'ipc_ssi',name_ro:'Infectii chirurgicale',name_en:'Surgical site infections',color:'#4E342E',source_module:'iaam',audit_type:null,standard:true,active:true},
  {id:'ipc_atb_consum',name_ro:'Antibiotic Stewardship',name_en:'Antibiotic Stewardship',color:'#1B5E20',source_module:'atb_consum',audit_type:null,standard:true,active:true},
  {id:'ipc_instruire',name_ro:'Educatie si formare',name_en:'Education & training',color:'#FF6F00',source_module:'trainings',audit_type:null,standard:true,active:true},
  {id:'ipc_agregat',name_ro:'Audit si conformitate',name_en:'Audit & compliance',color:'#0D9488',source_module:'audit',audit_type:'agregat',standard:true,active:true},
  {id:'ipc_stewardship',name_ro:'Audit program stewardship ATB',name_en:'ATB stewardship program audit',color:'#166534',source_module:'audit',audit_type:'stewardship',standard:true,active:true},
  {id:'ipc_atb_fo',name_ro:'Audit clinic FO — antibiotice',name_en:'Clinical chart audit — antibiotics',color:'#15803D',source_module:'audit',audit_type:'atb_fo',standard:true,active:true},
  {id:'ipc_ipcaf',name_ro:'Componente de baza IPC (OMS)',name_en:'IPC Core Components (WHO)',color:'#1E3A8A',source_module:'audit',audit_type:'ipcaf',standard:true,active:true},
  {id:'ipc_preparate_sterile',name_ro:'Preparate sterile',name_en:'Sterile preparations',color:'#0E7490',source_module:'audit',audit_type:'preparate_sterile',standard:true,active:true},
  {id:'ipc_circuite_functionale',name_ro:'Circuite functionale',name_en:'Functional flows',color:'#7C2D12',source_module:'audit',audit_type:'circuite_functionale',standard:true,active:true},
  {id:'ipc_autoeval_supraveghere',name_ro:'Auto-evaluare sistem supraveghere',name_en:'Surveillance system self-assessment',color:'#4C1D95',source_module:'audit',audit_type:'autoeval_supraveghere',standard:true,active:true},
  {id:'ipc_focare',name_ro:'Focare epidemice',name_en:'Outbreak management',color:'#D32F2F',source_module:null,audit_type:null,standard:true,active:true},
  {id:'ipc_infrastructura_ipc',name_ro:'Infrastructura IPC',name_en:'IPC Infrastructure',color:'#37474F',source_module:'audit',audit_type:'infrastructura_ipc',standard:true,active:true},
  {id:'ipc_epp_ipc',name_ro:'EPP (Echipament Individual de Protectie)',name_en:'PPE (Personal Protective Equipment)',color:'#00838F',source_module:'audit',audit_type:'epp_ipc',standard:true,active:true},
  {id:'ipc_injection_safety',name_ro:'Siguranta injectii si sharps',name_en:'Injection Safety & Sharps',color:'#EF6C00',source_module:'audit',audit_type:'injection_safety',standard:true,active:true},
  {id:'ipc_ambulatoriu_ipc',name_ro:'Ambulatoriu IPC',name_en:'Outpatient IPC',color:'#00695C',source_module:'audit',audit_type:'ambulatoriu_ipc',standard:true,active:true},
  {id:'ipc_raspuns_focar',name_ro:'Raspuns la focar',name_en:'Outbreak response',color:'#B71C1C',source_module:'audit',audit_type:'raspuns_focar',standard:true,active:true},
  {id:'ipc_vaccinare_personal',name_ro:'Vaccinare personal (verificare)',name_en:'Personnel vaccination (audit)',color:'#558B2F',source_module:'audit',audit_type:'vaccinare_personal',standard:true,active:true},
  {id:'ipc_circuit_lenjerie',name_ro:'Circuit lenjerie',name_en:'Linen and laundry',color:'#6D4C41',source_module:'audit',audit_type:'circuit_lenjerie',standard:true,active:true},
  {id:'hii_iap',name_ro:'Interventii impact major — IAP/VAP',name_en:'High Impact Interventions — VAP',color:'#7C3AED',source_module:'audit',audit_type:'hii_iap',standard:true,active:true},
  {id:'hii_cvp',name_ro:'Interventii impact major — CVP',name_en:'High Impact Interventions — PVC',color:'#2563EB',source_module:'audit',audit_type:'hii_cvp',standard:true,active:true},
  {id:'hii_cvc',name_ro:'Interventii impact major — CVC',name_en:'High Impact Interventions — CVC',color:'#0891B2',source_module:'audit',audit_type:'hii_cvc',standard:true,active:true},
  {id:'hii_ssi',name_ro:'Interventii impact major — SSI',name_en:'High Impact Interventions — SSI',color:'#059669',source_module:'audit',audit_type:'hii_ssi',standard:true,active:true},
  {id:'hii_sst',name_ro:'Interventii impact major — SST',name_en:'High Impact Interventions — SST',color:'#D97706',source_module:'audit',audit_type:'hii_sst',standard:true,active:true},
  {id:'hii_itu',name_ro:'Interventii impact major — ITU',name_en:'High Impact Interventions — CAUTI',color:'#DC2626',source_module:'audit',audit_type:'hii_itu',standard:true,active:true},
  {id:'hii_atb',name_ro:'Utilizare judicioasa antibiotice',name_en:'Antimicrobial Stewardship',color:'#4F46E5',source_module:'audit',audit_type:'hii_atb',standard:true,active:true}
];

// ── Outbreak values for the two manual objectives ─────────────────────────
// code 5  = hours from the suspicion of an outbreak to the first control measures (target <= 24 h)
// code 19 = hours from laboratory confirmation to control, i.e. no new case (target <= 72 h)
// start = the day the outbreak was suspected; the outbreaks module should use the same events.
const OUTBREAKS = [
  { year: 2025, start: '2025-03-05', label: 'Focar rotavirus Pediatrie',
    reaction: { value: 10, date: '2025-03-06', note: 'Focar gastroenterita cu rotavirus, Pediatrie: suspiciune 05.03 ora 10 (3 copii cu diaree in doua saloane alaturate), izolare pe cohorta si dezinfectie terminala a saloanelor de la ora 20.' },
    control:  { value: 90, date: '2025-03-14', note: 'Focar rotavirus Pediatrie: primul test rapid antigen pozitiv 04.03 ora 06; ultimul caz nou 07.03 ora 24, control dupa 90 h (peste tinta: al doilea salon afectat inainte de cohortare).' } },
  { year: 2026, start: '2026-02-09', label: 'Focar norovirus Neurologie + Medicina Interna',
    reaction: { value: 5, date: '2026-02-10', note: 'Focar norovirus Neurologie si Medicina Interna: suspiciune 09.02 ora 07 (4 pacienti cu varsaturi si diaree in Neurologie), izolare, restrictie vizite si dezinfectie cu clor de la ora 12.' },
    control:  { value: 68, date: '2026-02-20', note: 'Focar norovirus Neurologie si Medicina Interna: confirmat PCR 11.02 ora 10; ultimul caz nou 14.02 ora 06, control dupa 68 h.' } },
  { year: 2026, start: '2026-09-07', label: 'Focar Klebsiella pneumoniae CPE ATI', ongoing: true,
    reaction: { value: 18, date: '2026-09-08', note: 'Focar Klebsiella pneumoniae producatoare de carbapenemaza, ATI: suspiciune 07.09 ora 14 (al doilea izolat CPE in 10 zile), precautii de contact, cohortare si screening rectal al contactilor de la 08.09 ora 08. Focar in desfasurare, fara valoare de control.' },
    control: null }
];
const RO_MONTH = ['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Noi','Dec'];
function periodOf(dateIso) { const p = C.parts(dateIso); return RO_MONTH[p.m - 1] + ' ' + p.y; }

// ── Read the app's templates and category resolver from the source ───────
const SRC_DIR = path.join(__dirname, '..', '..', 'src', 'js');
function readTemplates() {
  const src = fs.readFileSync(path.join(SRC_DIR, 'obiective.js'), 'utf8');
  const m = src.match(/const OBJ_TEMPLATES=(\[[\s\S]*?\n\]);/);
  if (!m) throw new Error('objectives: OBJ_TEMPLATES not found in src/js/obiective.js');
  let list;
  try { list = vm.runInNewContext('(' + m[1] + ')'); } catch (e) { throw new Error('objectives: OBJ_TEMPLATES does not parse: ' + e.message); }
  const need = ['code','ipc_cat_name','title_ro','title_en','indicator_ro','indicator_en','target_default','operator','unit','frequency','source_type'];
  if (!Array.isArray(list) || list.length !== 20) throw new Error('objectives: expected 20 templates, found ' + (Array.isArray(list) ? list.length : typeof list));
  list.forEach((t, i) => {
    need.forEach(k => { if (t[k] === undefined || t[k] === '') throw new Error('objectives: template ' + i + ' has no ' + k); });
    if (typeof t.target_default !== 'number') throw new Error('objectives: template ' + t.code + ' target_default is not a number');
    if (t.operator !== 'gte' && t.operator !== 'lte') throw new Error('objectives: template ' + t.code + ' operator ' + t.operator);
    if (t.source_type !== 'auto' && t.source_type !== 'manual') throw new Error('objectives: template ' + t.code + ' source_type ' + t.source_type);
  });
  const f = src.match(/function _resolveIpcCatId\(name_ro\)\{[\s\S]*?\n\}/);
  if (!f) throw new Error('objectives: _resolveIpcCatId not found in src/js/obiective.js');
  const sandbox = { CFG: { ipc_categories: IPC_CATEGORIES } };
  vm.runInNewContext(f[0], sandbox);
  return { list, resolve: sandbox._resolveIpcCatId };
}
// The embedded categories must still be the app's: every name and audit_type appears in config.js.
function checkCategories() {
  const cfg = fs.readFileSync(path.join(SRC_DIR, 'config.js'), 'utf8');
  const ids = new Set(), names = new Set();
  IPC_CATEGORIES.forEach(c => {
    if (ids.has(c.id) || names.has(c.name_ro)) throw new Error('objectives: duplicate category ' + c.id);
    ids.add(c.id); names.add(c.name_ro);
    if (cfg.indexOf("name_ro:'" + c.name_ro + "'") < 0) throw new Error('objectives: category "' + c.name_ro + '" is no longer in src/js/config.js');
    if (c.audit_type && cfg.indexOf("audit_type:'" + c.audit_type + "'") < 0 && cfg.indexOf("at:'" + c.audit_type + "'") < 0) throw new Error('objectives: audit_type ' + c.audit_type + ' is no longer in src/js/config.js');
  });
}

function buildObjectives(ctx) {
  checkCategories();
  const T = readTemplates();
  const out = [];
  C.YEARS.forEach(year => {
    T.list.forEach(t => {
      const catId = T.resolve(t.ipc_cat_name);
      // The app skips a template whose category is missing; here it is a bug in this module.
      if (!catId) throw new Error('objectives: no IPC category for template ' + t.code + ' (' + t.ipc_cat_name + ')');
      const obj = {
        id: 'obj_demo_' + year + '_' + C.pad(+t.code), year: year, code: t.code,
        ipc_category_id: catId,
        title_ro: t.title_ro, title_en: t.title_en,
        indicator_ro: t.indicator_ro, indicator_en: t.indicator_en,
        target: t.target_default, target_default: t.target_default,
        operator: t.operator, unit: t.unit, frequency: t.frequency,
        active: true, standard: true, source_type: t.source_type,
        recorded_values: []
      };
      if (t.source_type === 'manual') {
        // Only codes 5 and 19 are manual today; a new manual template would get no value (neinregistrat).
        const key = t.code === '5' ? 'reaction' : t.code === '19' ? 'control' : null;
        if (key) {
          OUTBREAKS.filter(o => o.year === year && o[key]).forEach(o => {
            const v = o[key];
            if (v.date > C.DEMO_TODAY) throw new Error('objectives: recorded value after DEMO_TODAY (' + v.date + ')');
            obj.recorded_values.push({ period: periodOf(v.date), value: v.value, date: v.date, note: v.note });
          });
          obj.recorded_values.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);   // the app reads the LAST one
        }
      }
      out.push(obj);
    });
  });
  // Consistency with the outbreaks module, when it has run: each event above should exist there.
  const ob = (ctx && ctx.stores && ctx.stores.outbreaks) || [];
  if (ob.length) {
    OUTBREAKS.forEach(o => {
      const hit = ob.find(r => r.date_start && Math.abs(C.diffDays(r.date_start, o.start)) <= 7);
      if (!hit) console.warn('objectives: no outbreak record near ' + o.start + ' (' + o.label + ') — align OUTBREAKS with the outbreaks module');
      else if (o.ongoing && hit.date_stop) console.warn('objectives: ' + o.label + ' is closed in the outbreaks store but ongoing here');
    });
  }
  return out;
}

module.exports = function build(ctx) {
  return { stores: { objectives: buildObjectives(ctx) }, config: { ipc_categories: IPC_CATEGORIES.map(c => Object.assign({}, c)) } };
};
module.exports.IPC_CATEGORIES = IPC_CATEGORIES;
module.exports.OUTBREAKS = OUTBREAKS;
