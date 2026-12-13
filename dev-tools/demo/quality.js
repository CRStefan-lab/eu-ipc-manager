// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: quality control and the CPIAAM calendar, 2025 and 2026 (to DEMO_TODAY).
// Stores: autocontrol, audits, atp, uvcheck, documents, deadlines, events.
// Config: probe_types, doc_categories, atp_surface_types, uv_surface_types (fixed ids), and
// sectionPatch {<section id>: {applicable_probes}} for the orchestrator to merge into C.SECTIONS.
//
// Every record has the fields the app's own SAVE function writes:
//   autocontrol  _collectAutoRec (autocontrol.js ~800)      audits  _saveIgmAudit / _saveGenericAudit /
//   atp          saveAtp (atp.js ~184)                               _saveDotareAudit (audituri.js)
//   uvcheck      saveUv (uvcheck.js ~111)                    documents  saveDoc (documente.js ~113)
//   deadlines    saveDeadline + _genInstancesForTemplate (calendar.js ~371, ~433)
//   events       saveCalEvent (calendar.js ~767) and the sampling plan (autocontrol.js ~556)
// Lists that must match the app (default probe types, ATP/UV surfaces, document categories, audit
// questions, hand hygiene moments and checklist, autocontrol organisms, month names) are READ from
// src/js at build time, so the demo follows the app when those lists change.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const C = require('./common');

const SRC = path.join(__dirname, '..', '..', 'src', 'js');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');

// ── Lists read from the app (Romanian: the demo config has lang 'ro', COUNTRY = edition + profiles/RO.json) ────────────
const APP = (function () {
  const ctx = { _seedEn: () => false };   // 0.40 M4: the seeds of config.js choose the language at creation; the demo is Romanian
  vm.createContext(ctx);
  // 0.40 M7: country/ro.js left with the RO edition; the Romanian demo reads COUNTRY as the app does for a Romanian hospital:
  // the edition (country/eu.js) with the values of profiles/RO.json on top (names via PROFILE_PATH_ALIAS, as cpv reads them).
  vm.runInContext(read('country/eu.js'), ctx, { filename: 'country/eu.js' });
  ctx.__prof = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'profiles', 'RO.json'), 'utf8')).profile;
  ctx.__alias = JSON.parse(JSON.stringify(vm.runInNewContext('(' + read('profile.js').match(/var PROFILE_PATH_ALIAS=(\{[^}]*\});/)[1] + ')')));
  vm.runInContext("Object.keys(__prof).forEach(function(k){if(/^meta\\./.test(k))return;var p=(__alias[k]||k).split('.'),o=COUNTRY;"+
    "for(var i=0;i<p.length-1;i++){if(!o[p[i]]||typeof o[p[i]]!=='object')o[p[i]]={};o=o[p[i]]}Object.defineProperty(o,p[p.length-1],{value:__prof[k],writable:true,configurable:true,enumerable:true})})", ctx);   // defineProperty: some eu.js values are getters by language
  const cfg = read('config.js'), aud = read('audituri.js'), auto = read('autocontrol.js');
  const grab = (src, re, what) => { const m = src.match(re); if (!m) throw new Error('quality.js: ' + what + ' not found in src/js'); return m[1]; };
  const ev = code => JSON.parse(JSON.stringify(vm.runInContext(code, ctx)));
  const out = {};
  const surf = grab(cfg, /(function _DEFAULT_ATP_SURFACES\(\)[\s\S]*?function _DEFAULT_UV_SURFACES\(\)[\s\S]*?\];\})/, 'default ATP/UV surfaces');
  const s = ev('(function(){' + surf + ';return {atp:_DEFAULT_ATP_SURFACES(),uv:_DEFAULT_UV_SURFACES()}})()');
  out.atpSurfaces = s.atp; out.uvSurfaces = s.uv;
  out.probeNames = ev('(' + grab(cfg, /probe_types:(_seedEn\(\)\?\[[\s\S]*?\]:\[[\s\S]*?\]),\s*infection_types/, 'default probe_types') + ')');
  out.docCatNames = ev('(' + grab(cfg, /const DEF_DOCCAT=([\s\S]*?\]);/, 'DEF_DOCCAT') + ')');
  out.profCats = ev('(' + grab(cfg, /audit_prof_categories:(_seedEn\(\)\?\[[^\]]*\]:\[[^\]]*\])/, 'audit_prof_categories') + ')');
  out.MO = ev('(' + grab(cfg, /var MO=(\[[^\]]*\]);/, 'MO') + ')');
  out.autoGermeni = ev('(' + grab(auto, /const AUTO_GERMENI_RO=([^;]*);/, 'AUTO_GERMENI_RO') + ')');
  const block = (name, close) => ev('(function(){' + grab(aud, new RegExp('(const ' + name + '=[\\s\\S]*?\\n' + close + ';)'), name) + ';return ' + name + '})()');
  out.AUDIT_ITEMS = block('AUDIT_ITEMS', '\\}');
  out.HII_ITEMS = block('HII_ITEMS', '\\}');
  out.IGM_KNOWLEDGE = block('IGM_KNOWLEDGE', '\\]');
  out.WHO_MOM = block('WHO_MOM', '\\]');
  if (out.probeNames.length !== 14) throw new Error('quality.js: expected 14 default probe types, found ' + out.probeNames.length);
  if (out.docCatNames.length !== 8) throw new Error('quality.js: expected 8 default document categories');
  return out;
})();

const SEC = {}; C.SECTIONS.forEach(s => { SEC[s.id] = s; });
const secName = id => SEC[id].name;

// Weekday of an ISO date (0 = Sunday), and the nearest working day on or before it.
const dow = s => { const p = C.parts(s); return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); };
function workday(s) { const w = dow(s); return w === 6 ? C.addDays(s, -1) : w === 0 ? C.addDays(s, -2) : s; }
// working day in month m, days lo..hi, never after DEMO_TODAY
function dayOf(rng, y, m, lo, hi) {
  let last = C.daysInMonth(y, m);
  if (y === 2026 && m === C.LAST_MONTH[2026]) last = Math.min(last, C.parts(C.DEMO_TODAY).d);
  const d = Math.min(last, rng.int(lo || 3, Math.min(hi || 26, last)));
  let s = workday(C.iso(y, m, d));
  if (C.parts(s).m !== m) s = C.iso(y, m, d);   // start of month fell on a weekend: keep it
  return s;
}

// ═══════════════════════════════════════════════════════════════════════
// CONFIG
// ═══════════════════════════════════════════════════════════════════════
// Probe types: the 14 default names of the app (config.js CFG.probe_types, including the three that
// ensureConfigIds adds at load when missing: exsudate, apa de dializa, test biologic), fixed ids.
// Ids start with 'probe_' so migrateDataToIds never touches the records.
const PROBE_IDS = ['probe_suprafete', 'probe_aeromicroflora', 'probe_ster_instrumentar', 'probe_ster_apa',
  'probe_ster_material', 'probe_maini', 'probe_lenjerie', 'probe_filtre', 'probe_vesela', 'probe_biberoane',
  'probe_barbotoare', 'probe_exsudate', 'probe_apa_dializa', 'probe_test_biologic'];
const PROBE_TYPES = APP.probeNames.map((n, i) => ({ id: PROBE_IDS[i], name: n }));
const P = { sup: 'probe_suprafete', aer: 'probe_aeromicroflora', instr: 'probe_ster_instrumentar', apa: 'probe_ster_apa',
  mat: 'probe_ster_material', maini: 'probe_maini', lenj: 'probe_lenjerie', filtre: 'probe_filtre', vesela: 'probe_vesela',
  biber: 'probe_biberoane', barbot: 'probe_barbotoare', exsud: 'probe_exsudate', dializa: 'probe_apa_dializa', test: 'probe_test_biologic' };

// Sample types that apply to each structure (config_page.js "Probe aplicabile"; empty = all).
// No dialysis unit, so 'Apa de dializa' applies nowhere and drops out of the type coverage KPI.
const APPLICABLE = {
  sec_medgen: [P.sup, P.mat, P.maini, P.lenj, P.barbot],
  sec_chirg:  [P.sup, P.instr, P.mat, P.maini, P.lenj, P.barbot, P.exsud],
  sec_atigen: [P.sup, P.aer, P.instr, P.mat, P.maini, P.lenj, P.filtre, P.barbot, P.exsud],
  sec_neuro:  [P.sup, P.maini, P.lenj, P.barbot],
  sec_pediat: [P.sup, P.maini, P.lenj, P.vesela, P.biber, P.barbot, P.exsud],
  sec_obgyn:  [P.sup, P.aer, P.instr, P.mat, P.maini, P.lenj, P.biber, P.exsud],
  sec_urolog: [P.sup, P.instr, P.mat, P.maini, P.lenj],
  sec_ortop:  [P.sup, P.instr, P.mat, P.maini, P.lenj],
  sec_upu:    [P.sup, P.instr, P.mat, P.maini],
  sec_bo:     [P.sup, P.aer, P.instr, P.apa, P.mat, P.maini, P.filtre, P.test, P.exsud],
  sec_lab:    [P.sup, P.maini],
  sec_cabint: [P.sup, P.maini]
};

const DOC_CAT_IDS = ['doccat_asf', 'doccat_aviz_dsp', 'doccat_aviz_isu', 'doccat_mediu', 'doccat_conformare', 'doccat_pv_dsp', 'doccat_acreditare', 'doccat_alte'];
const DOC_CATEGORIES = APP.docCatNames.map((n, i) => ({ id: DOC_CAT_IDS[i], name: n }));

// ═══════════════════════════════════════════════════════════════════════
// AUTOCONTROL — quarterly sampling session per structure, one lab bulletin (reg_number) per session
// ═══════════════════════════════════════════════════════════════════════
// Per session: [type, number of samples, quarters in which it is taken (null = every quarter)]
function sessionPlan(secId, q) {
  const ap = APPLICABLE[secId];
  const big = secId === 'sec_atigen' || secId === 'sec_bo';
  const plan = [
    [P.sup, big ? 4 : 3], [P.maini, 2], [P.instr, 2], [P.mat, 2], [P.aer, 2], [P.apa, 1], [P.barbot, 1], [P.biber, 2],
    [P.lenj, 1, [1, 3]], [P.filtre, 1, [2, 4]], [P.vesela, 1, [2, 4]]
  ];
  return plan.filter(p => ap.includes(p[0]) && (!p[2] || p[2].includes(q)));
}
// probability of a compliant result (2025 slightly worse)
const CONF = { [P.sup]: 0.91, [P.maini]: 0.86, [P.instr]: 0.99, [P.mat]: 0.99, [P.apa]: 0.98, [P.aer]: 0.9, [P.barbot]: 0.88,
  [P.biber]: 0.95, [P.lenj]: 0.96, [P.filtre]: 0.95, [P.vesela]: 0.92, [P.exsud]: 0.88, [P.test]: 1 };
// organisms of non-compliant samples: AUTO_GERMENI (the app's list) by index, except the two
// nasopharyngeal/indicator cases, which the form accepts as free text ("Altul")
const G = APP.autoGermeni;   // Staph, Pseudomonas, Enterobacter, Coliformi, E. coli, Klebsiella, Mucegaiuri, Bacillus
const NC_ORG = { [P.sup]: [G[0], G[2], G[3], G[7], G[1], G[5]], [P.maini]: [G[0], G[3], G[4], G[5], G[2]], [P.aer]: [G[6], G[7], G[0]],
  [P.barbot]: [G[1], G[2]], [P.biber]: [G[2], G[5], G[3]], [P.lenj]: [G[7], G[3], G[0]], [P.vesela]: [G[3], G[4]],
  [P.filtre]: [G[6], G[7]], [P.instr]: [G[7], G[0]], [P.mat]: [G[7], G[0]], [P.apa]: [G[1], G[7]], [P.exsud]: ['Staphylococcus aureus'] };
const UFC = { [P.sup]: [25, 160], [P.maini]: [30, 280], [P.aer]: [380, 1200], [P.barbot]: [15, 90], [P.biber]: [8, 45], [P.lenj]: [12, 70],
  [P.vesela]: [20, 110], [P.filtre]: [6, 35], [P.instr]: [1, 12], [P.mat]: [1, 10], [P.apa]: [2, 20] };
const DETAILS = {
  [P.sup]: ['Masa tratamente', 'Carucior tratamente', 'Noptiera salon {n}', 'Tablie pat salon {n}', 'Clanta usa salon {n}', 'Chiuveta sala tratamente', 'Stetoscop', 'Tensiometru', 'Blat oficiu alimentar', 'Suport perfuzie salon {n}'],
  [P.maini]: ['Maini asistent medical', 'Maini infirmiera', 'Maini medic', 'Maini asistent medical tura de noapte', 'Maini brancardier'],
  [P.instr]: ['Trusa pansament', 'Pensa anatomica', 'Set instrumentar mica chirurgie', 'Foarfeca chirurgicala'],
  [P.mat]: ['Comprese sterile', 'Campuri sterile', 'Tampoane sterile', 'Fese sterile'],
  [P.aer]: ['Sala de operatie 1 - inainte de interventie', 'Sala de operatie 2 - inainte de interventie', 'Box izolare', 'Salon {n}', 'Sala de nasteri'],
  [P.apa]: ['Apa sterila spalare chirurgicala'], [P.barbot]: ['Barbotor oxigen salon {n}'], [P.biber]: ['Biberon oficiu', 'Tetina oficiu'],
  [P.lenj]: ['Lenjerie curata depozit sectie'], [P.vesela]: ['Vesela oficiu alimentar'], [P.filtre]: ['Filtru HEPA', 'Filtru apa robinet sala tratamente'],
  [P.test]: ['Autoclav 1 - ciclu 134 grade C', 'Autoclav 2 - ciclu 121 grade C'],
  [P.exsud]: ['Campanie anuala exsudate nazo-faringiene personal - agregat, fara nume']
};
// structures without wards: their own surfaces and staff
const DETAILS_BY_SEC = {
  sec_bo: { [P.sup]: ['Masa de operatie sala 1', 'Masa de operatie sala 2', 'Lampa scialitica', 'Aparat anestezie', 'Masa instrumentar', 'Carucior transfer pacient'] },
  sec_upu: { [P.sup]: ['Targa box {n}', 'Masa tratamente', 'Monitor functii vitale', 'Carucior urgenta', 'Clanta usa box {n}'] },
  sec_lab: { [P.sup]: ['Hota flux laminar', 'Blat lucru microbiologie', 'Centrifuga', 'Frigider probe', 'Clanta usa laborator'], [P.maini]: ['Maini biolog', 'Maini asistent laborator'] },
  sec_cabint: { [P.sup]: ['Canapea consultatie', 'Masa de lucru', 'Tensiometru', 'Stetoscop', 'Clanta usa cabinet'], [P.maini]: ['Maini medic', 'Maini asistent medical'] }
};
const NC_TEXT = {
  [P.sup]: 'Incarcatura microbiana peste limita admisa; reluata curatenia si dezinfectia, recontrol programat',
  [P.maini]: 'Germeni peste limita admisa; reinstruire igiena mainilor la locul de munca, recontrol',
  [P.aer]: 'Numar total germeni peste limita; verificata ventilatia si dezinfectia aeromicroflorei, recontrol',
  [P.barbot]: 'Apa barbotor contaminata; inlocuire cu apa sterila si schimbare zilnica, recontrol',
  [P.biber]: 'Contaminare dupa reprocesare; verificat circuitul biberoanelor, recontrol',
  [P.lenj]: 'Lenjerie contaminata; verificat circuitul lenjeriei curate si depozitarea',
  [P.vesela]: 'Vesela necorespunzator dezinfectata; reinstruire personal oficiu',
  [P.filtre]: 'Filtru colmatat; inlocuit, recontrol',
  [P.instr]: 'Test de sterilitate pozitiv; lot retras, verificat ciclul de sterilizare',
  [P.mat]: 'Test de sterilitate pozitiv; lot retras, verificat ambalajul si ciclul de sterilizare',
  [P.apa]: 'Apa sterila contaminata; verificat sistemul de filtrare, recontrol',
  [P.exsud]: 'Portaj nazal S. aureus la personal; tratament de decolonizare prin medicina muncii, recontrol'
};

function buildAutocontrol() {
  const rng = C.mkRng(5501);
  const out = [];
  C.YEARS.forEach(year => {
    const sessions = [];
    const quarters = year === 2025 ? [1, 2, 3, 4] : [1, 2, 3];
    quarters.forEach(q => {
      C.SECTIONS.forEach((s, si) => {
        // laboratory and outpatient cabinet: twice a year
        if ((s.id === 'sec_lab' || s.id === 'sec_cabint') && q % 2 === 0) return;
        const m = (q - 1) * 3 + 1 + (si % 3);   // spread the structures over the three months
        sessions.push({ date: dayOf(rng, year, m, 3, 26), sec: s.id, items: sessionPlan(s.id, q) });
      });
      // monthly biological indicator of the operating theatre autoclaves
      for (let k = 0; k < 3; k++) {
        const m = (q - 1) * 3 + 1 + k;
        if (m > C.LAST_MONTH[year]) continue;
        sessions.push({ date: dayOf(rng, year, m, 2, 12), sec: 'sec_bo', items: [[P.test, 1]] });
      }
    });
    // annual campaign of staff nasopharyngeal swabs (May), recorded as an aggregate per structure
    ['sec_bo', 'sec_atigen', 'sec_chirg', 'sec_obgyn', 'sec_pediat'].forEach(sid => {
      sessions.push({ date: dayOf(rng, year, 5, 11, 22), sec: sid, items: [[P.exsud, 3]] });
    });
    sessions.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.sec < b.sec ? -1 : 1);
    let reg = year === 2025 ? 17 : 12;
    const dspIdx = new Set([rng.int(3, sessions.length - 5), rng.int(3, sessions.length - 5)]);
    sessions.forEach((ss, i) => {
      reg += rng.int(1, 4);
      const regNo = reg + '/' + year;
      const m = C.parts(ss.date).m;
      const dsp = dspIdx.has(i);
      let k = 0;
      ss.items.forEach(([pt, n]) => {
        for (let j = 0; j < n; j++) {
          k++;
          const conf = rng.bool(Math.min(1, CONF[pt] - (year === 2025 ? 0.03 : 0)));
          const det = rng.pick((DETAILS_BY_SEC[ss.sec] || {})[pt] || DETAILS[pt]).replace('{n}', rng.int(1, 12));
          const rec = {
            id: 'q_demo_ac_' + year + '_' + C.pad(Math.floor(i / 100)) + C.pad(i % 100) + '_' + C.pad(k),
            year: year, quarter: C.quarterOf(m), month: m, date: ss.date,
            probe_type: pt, section: ss.sec,
            result: conf ? 'conform' : 'neconform',
            organism: conf ? '' : rng.pick(NC_ORG[pt]),
            dsp_parallel: dsp, notes: '', details: det, reg_number: regNo
          };
          if (!conf) {
            rec.nc_details = NC_TEXT[pt];
            rec.ufc_count = UFC[pt] ? rng.int(UFC[pt][0], UFC[pt][1]) : null;
          }
          out.push(rec);
        }
      });
    });
  });
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
// AUDITS — audit_type = fixed ipc_categories id (returned by the objectives module)
// ═══════════════════════════════════════════════════════════════════════
const IPC_ID = { igm: 'ipc_igm', dotare_igiena: 'ipc_dotare_igiena', curatenie: 'ipc_curatenie', rotatie_biocide: 'ipc_rotatie_biocide',
  sterilizare: 'ipc_sterilizare', preoperator: 'ipc_preoperator', deseuri: 'ipc_deseuri', precautiuni_izolare: 'ipc_precautiuni_izolare',
  epp_ipc: 'ipc_epp_ipc', injection_safety: 'ipc_injection_safety', circuit_lenjerie: 'ipc_circuit_lenjerie',
  hii_cvc: 'hii_cvc', hii_itu: 'hii_itu', hii_iap: 'hii_iap', hii_ssi: 'hii_ssi' };

// [month, audit_type, section(s), target compliance %]. Hand hygiene 2025 ~76 %, 2026 ~82 %;
// most others 85-100 %, a few under 80 %; 2025 slightly worse than 2026.
const AUDIT_PLAN = {
  2025: [
    [2, 'igm', ['sec_atigen', 'sec_chirg'], 72], [5, 'igm', ['sec_medgen', 'sec_neuro'], 76], [8, 'igm', ['sec_pediat', 'sec_obgyn'], 79], [11, 'igm', ['sec_urolog', 'sec_ortop', 'sec_atigen'], 77],
    [3, 'dotare_igiena', null, 86], [9, 'dotare_igiena', null, 90],
    [1, 'curatenie', 'sec_atigen', 94], [3, 'curatenie', 'sec_medgen', 90], [5, 'curatenie', 'sec_chirg', 96], [7, 'curatenie', 'sec_neuro', 78], [9, 'curatenie', 'sec_pediat', 92], [11, 'curatenie', 'sec_obgyn', 95],
    [4, 'rotatie_biocide', 'sec_atigen', 100], [10, 'rotatie_biocide', 'sec_bo', 92],
    [2, 'sterilizare', 'sec_bo', 96], [5, 'sterilizare', 'sec_bo', 100], [8, 'sterilizare', 'sec_bo', 94], [11, 'sterilizare', 'sec_bo', 97],
    [3, 'preoperator', 'sec_chirg', 88], [6, 'preoperator', 'sec_ortop', 94], [9, 'preoperator', 'sec_obgyn', 76], [12, 'preoperator', 'sec_urolog', 92],
    [4, 'deseuri', 'sec_medgen', 90], [10, 'deseuri', 'sec_chirg', 93],
    [3, 'precautiuni_izolare', 'sec_atigen', 85], [10, 'precautiuni_izolare', 'sec_medgen', 82],
    [4, 'hii_cvc', 'sec_atigen', 88], [6, 'hii_itu', 'sec_urolog', 90], [9, 'hii_iap', 'sec_atigen', 83], [11, 'hii_ssi', 'sec_chirg', 91],
    [7, 'epp_ipc', 'sec_atigen', 92], [10, 'injection_safety', 'sec_medgen', 94]
  ],
  2026: [
    [2, 'igm', ['sec_atigen', 'sec_chirg'], 80], [5, 'igm', ['sec_medgen', 'sec_neuro'], 84], [7, 'igm', ['sec_atigen'], 78, 'inopinat'], [9, 'igm', ['sec_pediat', 'sec_obgyn'], 86],
    [3, 'dotare_igiena', null, 92], [9, 'dotare_igiena', null, 94],
    [1, 'curatenie', 'sec_upu', 93], [3, 'curatenie', 'sec_atigen', 97], [5, 'curatenie', 'sec_medgen', 94], [7, 'curatenie', 'sec_urolog', 96], [9, 'curatenie', 'sec_ortop', 98],
    [4, 'rotatie_biocide', 'sec_chirg', 100], [9, 'rotatie_biocide', 'sec_atigen', 100],
    [2, 'sterilizare', 'sec_bo', 100], [5, 'sterilizare', 'sec_bo', 97], [8, 'sterilizare', 'sec_bo', 100],
    [3, 'preoperator', 'sec_chirg', 95], [6, 'preoperator', 'sec_ortop', 100], [9, 'preoperator', 'sec_obgyn', 93],
    [6, 'deseuri', 'sec_pediat', 95],
    [4, 'precautiuni_izolare', 'sec_atigen', 90], [8, 'precautiuni_izolare', 'sec_medgen', 88],
    [3, 'hii_cvc', 'sec_atigen', 93], [6, 'hii_itu', 'sec_atigen', 92], [8, 'hii_iap', 'sec_atigen', 88],
    [7, 'circuit_lenjerie', 'sec_neuro', 90]
  ]
};
const NC_NOTES = ['Constatat la momentul auditului', 'Respectat partial', 'Lipsa dovezii documentare', 'Remediat pe loc; se reverifica la urmatorul audit', 'Discutat cu asistentul sef al sectiei'];

// Sample k distinct indices from 0..n-1, with weights (the same weak points recur between audits).
function pickWeighted(rng, weights, k) {
  const idx = weights.map((w, i) => i), chosen = [];
  const w = weights.slice();
  for (let t = 0; t < k && idx.length; t++) {
    const tot = idx.reduce((a, i) => a + w[i], 0);
    let x = rng.r() * tot, pos = 0;
    for (; pos < idx.length; pos++) { if ((x -= w[idx[pos]]) < 0) break; }
    if (pos >= idx.length) pos = idx.length - 1;
    chosen.push(idx[pos]); idx.splice(pos, 1);
  }
  return chosen;
}

function igmAudit(rng, id, year, date, secs, target, subtype) {
  const MOM_ADJ = { m1: -0.06, m2: 0.08, m3: 0.07, m4: 0.03, m5: -0.1 };
  const cats = APP.profCats;   // Medic, Asistent medical, Infirmiera, Brancardier, Altul
  const PROF_ADJ = [-0.06, 0.04, -0.02, -0.08, 0];
  let da = 0, tot = 0;
  const obs = [];
  const sections = secs.map((sid, si) => {
    const calups = [];
    for (let c = 0; c < 10; c++) {   // _igmAddSec creates 10 rows per ward
      const ci = rng.wpick([[0, 25], [1, 45], [2, 25], [3, 5]]);
      const cal = { id: 'cal_' + id + '_' + si + '_' + c, cat: cats[ci] };
      let any = false;
      APP.WHO_MOM.forEach(mo => {
        cal[mo.id] = null;
        if (!rng.bool(0.45)) return;
        any = true; tot++;
        const p = Math.max(0.3, Math.min(0.99, target / 100 + MOM_ADJ[mo.id] + PROF_ADJ[ci]));
        if (rng.bool(p)) { cal[mo.id] = { val: 'DA', met: rng.bool(0.78) ? 'FR' : 'SP' }; da++; }
        else cal[mo.id] = { val: 'NU', man: rng.bool(0.3) };
      });
      if (!any) { cal.m4 = { val: 'DA', met: 'FR' }; da++; tot++; }
      calups.push(cal);
    }
    obs.push.apply(obs, calups);
    const knowledge = {};
    APP.IGM_KNOWLEDGE.forEach(k => { knowledge[k.id] = rng.wpick([['C', 85], ['NC', 12], ['NA', 3]]); });
    return { id: sid, name: secName(sid), calups: calups, knowledge: knowledge };
  });
  // small samples scatter around the target: flip observations until the audit hits it
  const want = Math.round(tot * target / 100);
  const cells = [];
  obs.forEach(cal => APP.WHO_MOM.forEach(mo => { if (cal[mo.id]) cells.push([cal, mo.id]); }));
  let guard = 0;
  while (da !== want && guard++ < 1000) {
    const [cal, mid] = rng.pick(cells);
    if (da < want && cal[mid].val === 'NU') { cal[mid] = { val: 'DA', met: rng.bool(0.78) ? 'FR' : 'SP' }; da++; }
    else if (da > want && cal[mid].val === 'DA') { cal[mid] = { val: 'NU', man: rng.bool(0.3) }; da--; }
  }
  return {
    id: id, year: year, audit_type: IPC_ID.igm, date: date, auditor: 'p_dem_2',
    section: sections.map(s => s.name).join(', '),
    audit_subtype: subtype || 'planif', duration: rng.pick([60, 75, 90, 120]),
    sections: sections,
    compliance_pct: tot > 0 ? Math.round(da / tot * 100) : 0, total_items: tot, conform_items: da,
    observations: '', recommendations: '', created_at: C.stamp(date, 12)
  };
}

function dotareAudit(rng, id, year, date, target) {
  const items = APP.AUDIT_ITEMS.dotare_igiena;
  const npts = C.SECTIONS.length * items.length;
  const nc = Math.round(npts * (1 - target / 100));
  const ncSet = new Set(pickWeighted(rng, Array.from({ length: npts }, (_, i) => (i % items.length) === 1 || (i % items.length) === 2 ? 3 : 1), nc));
  const OBS = { f: 'Nefunctional', c: 'Necesita curatare', a: 'Greu accesibil' };
  const sections_data = {};
  let conform = 0, totalEval = 0;
  C.SECTIONS.forEach((s, si) => {
    sections_data[s.id] = {};
    items.forEach((it, ii) => {
      // An absent item cannot be recorded as non-compliant: with every box unticked the app does
      // not count the point at all (_saveDotareAudit). Non-compliance is "present but not
      // functional / clean / accessible".
      const d = { p: true, f: true, c: true, a: true, obs: '' };
      if (ncSet.has(si * items.length + ii)) { const k = rng.pick(['f', 'c', 'a']); d[k] = false; d.obs = OBS[k]; }
      sections_data[s.id][ii] = d;
      totalEval++; if (d.p && d.f && d.c && d.a) conform++;
    });
  });
  return {
    id: id, year: year, audit_type: IPC_ID.dotare_igiena, section: '', date: date, auditor: 'p_dem_2',
    sections_data: sections_data,
    compliance_pct: Math.round(conform / totalEval * 1000) / 10, total_items: totalEval, conform_items: conform,
    observations: conform === totalEval ? 'Toate punctele de igiena verificate sunt dotate complet.' : 'Deficientele constatate au fost comunicate sectiilor si serviciului administrativ; termen de remediere 7 zile.',
    created_at: C.stamp(date, 12)
  };
}

function genericAudit(rng, id, year, date, at, sid, target) {
  const src = at.indexOf('hii_') === 0 ? APP.HII_ITEMS[at] : APP.AUDIT_ITEMS[at];
  if (!src || !src.length) throw new Error('quality.js: no audit questions for ' + at);
  // audTemplateItems / HII mapping in _startNewAudit (audituri.js)
  const items = src.map((it, i) => ({ id: 'gi_' + id + '_' + C.pad(i), text_ro: it.text_ro, text_en: it.text_en || it.text_ro,
    ref: it.ref || '', section: it.section || '', result: '', note: '' }));
  const naCount = items.length >= 12 ? rng.int(0, 2) : 0;
  const naSet = new Set(pickWeighted(rng, items.map(() => 1), naCount));
  const evalIdx = items.map((x, i) => i).filter(i => !naSet.has(i));
  const nNC = Math.round(evalIdx.length * (1 - target / 100));
  // weak points: every third question of the grid fails more often, so the same items recur
  const ncPick = pickWeighted(rng, evalIdx.map(i => (i % 3 === 1 ? 4 : 1)), nNC).map(k => evalIdx[k]);
  const ncSet = new Set(ncPick);
  items.forEach((it, i) => {
    if (naSet.has(i)) it.result = 'NA';
    else if (ncSet.has(i)) { it.result = 'NC'; it.note = rng.pick(NC_NOTES); }
    else it.result = 'C';
  });
  let totalEval = 0, conform = 0;
  items.forEach(it => { if (it.result === 'C' || it.result === 'NC') { totalEval++; if (it.result === 'C') conform++; } });
  const pct = totalEval > 0 ? Math.round(conform / totalEval * 1000) / 10 : 0;
  const nc = totalEval - conform;
  return {
    id: id, year: year, audit_type: IPC_ID[at], section: sid, date: date, auditor: rng.bool(0.6) ? 'p_dem_2' : 'p_dem_1',
    items: items,
    compliance_pct: pct, total_items: totalEval, conform_items: conform,
    observations: nc === 0 ? 'Toate cerintele evaluate sunt respectate.' : ('Au fost constatate ' + nc + ' neconformitati, discutate cu asistentul sef al sectiei.'),
    recommendations: nc === 0 ? 'Mentinerea practicilor actuale.' : (pct < 80 ? 'Reinstruirea personalului sectiei si reauditare in 30 de zile.' : 'Remedierea neconformitatilor constatate si verificare la urmatorul audit.'),
    measures: nc === 0 ? '' : 'Remedierea punctelor neconforme; instruire la locul de munca',
    measure_deadline: nc === 0 ? '' : C.addDays(date, pct < 80 ? 14 : 30),
    measure_responsible: nc === 0 ? '' : SEC[sid].ipc_responsible,
    created_at: C.stamp(date, 12)
  };
}

function buildAudits() {
  const rng = C.mkRng(5502);
  const out = [];
  C.YEARS.forEach(year => {
    const plan = AUDIT_PLAN[year].slice().sort((a, b) => a[0] - b[0]);
    plan.forEach((p, n) => {
      const [m, at, sec, target, subtype] = p;
      if (m > C.LAST_MONTH[year]) throw new Error('quality.js: audit planned after DEMO_TODAY');
      const date = dayOf(rng, year, m, 4, 25);
      const id = 'q_demo_aud_' + year + '_' + C.pad(n + 1);
      if (at === 'igm') out.push(igmAudit(rng, id, year, date, sec, target, subtype));
      else if (at === 'dotare_igiena') out.push(dotareAudit(rng, id, year, date, target));
      else out.push(genericAudit(rng, id, year, date, at, sec, target));
    });
  });
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
// ATP — RLU drawn relative to the threshold of the surface; repeat reading after re-cleaning
// ═══════════════════════════════════════════════════════════════════════
const ATP_BY_SEC = {
  sec_atigen: ['atp_001', 'atp_004', 'atp_007', 'atp_008', 'atp_009', 'atp_010'],
  sec_bo: ['atp_011', 'atp_012', 'atp_005', 'atp_003', 'atp_009'],
  sec_pediat: ['atp_004', 'atp_008', 'atp_013', 'atp_012', 'atp_010'],
  sec_chirg: ['atp_004', 'atp_006', 'atp_008', 'atp_011', 'atp_005'],
  sec_medgen: ['atp_004', 'atp_008', 'atp_003', 'atp_012', 'atp_001'],
  sec_obgyn: ['atp_004', 'atp_006', 'atp_011', 'atp_010']
};
const ATP_ROT = ['sec_atigen', 'sec_bo', 'sec_chirg', 'sec_pediat', 'sec_medgen', 'sec_obgyn'];
function buildAtp() {
  const rng = C.mkRng(5503);
  const thr = {}; APP.atpSurfaces.forEach(s => { thr[s.id] = s.threshold; });
  const out = [];
  C.YEARS.forEach(year => {
    const rounds = [];
    C.months(year).forEach(m => {
      if (m === 8) return;   // summer holidays: no ATP round in August
      const sid = ATP_ROT[(m + (year === 2025 ? 0 : 3)) % ATP_ROT.length];
      const date = dayOf(rng, year, m, 5, 24);
      pickWeighted(rng, ATP_BY_SEC[sid].map(() => 1), 4).forEach(i => rounds.push([sid, date, ATP_BY_SEC[sid][i]]));
    });
    // exact share of initial non-compliance: 24 % in 2025, 18 % in 2026
    const ncSet = new Set(pickWeighted(rng, rounds.map(() => 1), Math.round(rounds.length * (year === 2025 ? 0.24 : 0.18))));
    let n = 0;
    rounds.forEach(([sid, date, st], ri) => {
      {
        n++;
        const t = thr[st];
        const ok = !ncSet.has(ri);
        const rlu = Math.round(ok ? t * (0.15 + rng.r() * 0.8) : t * (1.1 + rng.r() * 1.9));
        let rep = null;
        if (!ok && rng.bool(0.85)) rep = Math.round(rng.bool(0.9) ? t * (0.2 + rng.r() * 0.7) : t * (1.05 + rng.r() * 0.5));
        out.push({
          id: 'q_demo_atp_' + year + '_' + C.pad(n), year: year, date: date, section: sid, surface_type: st,
          location: (sid === 'sec_bo' ? 'Sala de operatie ' + rng.int(1, 2) : 'Salon ' + rng.int(1, 12) + (st === 'atp_004' || st === 'atp_006' || st === 'atp_008' ? ', pat ' + rng.int(1, 4) : '')),
          rlu_value: rlu, rlu_repeat: rep,
          notes: ok ? '' : (rep == null ? 'Reluata curatenia si dezinfectia; repetitia nu a fost efectuata in aceeasi zi' : 'Reluata curatenia si dezinfectia; repetitie la 30 de minute')
        });
      }
    });
  });
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
// UV CHECK — fluorescent marker, quarterly in three wards, one check per surface type
// ═══════════════════════════════════════════════════════════════════════
const UV_ROT = [['sec_atigen', 'sec_medgen', 'sec_chirg'], ['sec_neuro', 'sec_pediat', 'sec_obgyn'], ['sec_urolog', 'sec_ortop', 'sec_atigen'], ['sec_medgen', 'sec_upu', 'sec_chirg']];
const UV_FAIL = { uv_001: 'Marker vizibil pe tablia patului', uv_002: 'Marker vizibil pe marginea noptierei', uv_003: 'Marker vizibil in coltul salonului', uv_004: 'Marker vizibil pe perete langa chiuveta', uv_005: 'Marker vizibil pe clanta usii' };
function buildUv() {
  const rng = C.mkRng(5504);
  const out = [];
  C.YEARS.forEach(year => {
    const checks = [];
    (year === 2025 ? [1, 2, 3, 4] : [1, 2, 3]).forEach(q => {
      UV_ROT[(q - 1 + (year === 2025 ? 0 : 1)) % 4].forEach((sid, k) => {
        const date = dayOf(rng, year, (q - 1) * 3 + 1 + k, 6, 24);
        APP.uvSurfaces.slice(0, 4).concat(rng.bool(0.5) ? [APP.uvSurfaces[4]] : []).forEach(su => checks.push([sid, date, su.id]));
      });
    });
    // exact pass rate: 66 % in 2025, 74 % in 2026
    const failSet = new Set(pickWeighted(rng, checks.map(() => 1), Math.round(checks.length * (year === 2025 ? 0.34 : 0.26))));
    checks.forEach(([sid, date, su], i) => {
      const pass = !failSet.has(i);
      out.push({ id: 'q_demo_uv_' + year + '_' + C.pad(i + 1), year: year, date: date, section: sid, surface: su,
        result: pass ? 'pass' : 'fail', notes: pass ? '' : UV_FAIL[su] + '; reinstruire personal curatenie' });
    });
  });
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
// DOCUMENTS — at DEMO_TODAY: 1 expired, 2 expiring in October 2026, the rest valid or permanent
// ═══════════════════════════════════════════════════════════════════════
function buildDocuments() {
  const D = (key, cat, name, number, issue, expiry, obs) => ({ id: 'q_demo_doc_' + key, category: cat, name: name, number: number,
    date_issue: issue, date_expiry: expiry, observations: obs });
  return [
    D('asf', 'doccat_asf', 'Autorizatie sanitara de functionare', '1187/2023', '2023-03-14', '', 'Valabila pe durata functionarii in conditiile autorizate.'),
    D('aviz_lab', 'doccat_aviz_dsp', 'Aviz DSP - laborator analize medicale', '312/2021', '2021-10-18', '2026-10-18', 'Dosarul de reinnoire a fost depus la DSP.'),
    D('isu', 'doccat_aviz_isu', 'Autorizatie de securitate la incendiu', '45/2019', '2019-06-12', '', ''),
    D('mediu', 'doccat_mediu', 'Autorizatie de mediu', '77/2022', '2022-02-08', '2027-02-08', ''),
    D('conformare', 'doccat_conformare', 'Plan de conformare - circuite functionale bloc operator', '2104/2024', '2024-09-02', '2027-12-31', 'Raport de progres semestrial catre DSP.'),
    D('pv_dsp', 'doccat_pv_dsp', 'Proces-verbal de control DSP - prevenirea IAAM', '245/2026', '2026-04-22', '', 'Masurile dispuse au fost raportate la termen.'),
    D('acreditare', 'doccat_acreditare', 'Certificat de acreditare ANMCS', '1532/2022', '2022-11-30', '2027-11-30', ''),
    D('deseuri', 'doccat_alte', 'Contract colectare si eliminare deseuri medicale periculoase', '58/2025', '2025-09-16', '2026-09-15', 'Act aditional de prelungire in curs de semnare.'),
    D('autoclave', 'doccat_alte', 'Contract service si validare autoclave', '19/2025', '2025-10-28', '2026-10-27', '')
  ];
}

// ═══════════════════════════════════════════════════════════════════════
// DEADLINES — templates + the instances _genInstancesForTemplate would create for each year
// ═══════════════════════════════════════════════════════════════════════
const DL_TEMPLATES = [
  // day_of_week 0 = Monday (calendar.js: jsDow=(targetDow+1)%7); influenza season weeks
  { key: 'gripa', name: 'Raportare saptamanala gripa / IACRS / SARI', recipient: 'DSP', frequency: 'saptamanal', day_of_week: 0, active_months: [1, 2, 3, 4, 5, 10, 11, 12] },
  { key: 'iaam', name: 'Raportare lunara IAAM', recipient: 'DSP', frequency: 'lunar', day_of_month: 5 },
  { key: 'deseuri', name: 'Raportare lunara deseuri medicale', recipient: 'DSP', frequency: 'lunar', day_of_month: 10 },
  { key: 'comitet', name: 'Analiza trimestriala IAAM si consum antibiotice in Comitet', recipient: 'Comitet CPIAAM / Conducere', frequency: 'trimestrial' },
  { key: 'plan', name: 'Plan anual de supraveghere si limitare IAAM pentru anul urmator', recipient: 'Conducere unitate', frequency: 'anual' }
];
// instance statuses relative to DEMO_TODAY; one monthly report is still open after its due date
const OVERDUE = { 'deseuri|2026-09-10': 'in_lucru' };
function dlStatus(key, due) {
  if (OVERDUE[key + '|' + due]) return OVERDUE[key + '|' + due];
  if (due <= C.addDays(C.DEMO_TODAY, -3)) return 'finalizat';
  if (due <= C.addDays(C.DEMO_TODAY, 7)) return 'in_lucru';
  return 'neinceput';
}
// Same dates and names as _genInstancesForTemplate (calendar.js ~433-520), in UTC arithmetic.
function instanceDates(t, y) {
  const out = [];
  if (t.frequency === 'saptamanal') {
    const am = t.active_months || [];
    const jsDow = ((t.day_of_week || 0) + 1) % 7;
    let d = C.iso(y, 1, 1);
    while (dow(d) !== jsDow) d = C.addDays(d, 1);
    for (; C.parts(d).y === y; d = C.addDays(d, 7)) {
      const mo = C.parts(d).m;
      if (am.length && !am.includes(mo)) continue;
      const wk = Math.ceil((C.diffDays(C.iso(y, 1, 1), d) + 1) / 7);
      out.push({ due: d, name: t.name + ' — S' + wk + ' ' + y });
    }
  } else {
    const months = t.frequency === 'lunar' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : t.frequency === 'trimestrial' ? [3, 6, 9, 12] : t.frequency === 'anual' ? [12] : [];
    const dom = t.day_of_month || 15;
    months.forEach(m => out.push({ due: C.iso(y, m, Math.min(dom, C.daysInMonth(y, m))), name: t.name + ' — ' + (APP.MO[m - 1] || '') + ' ' + y }));
  }
  return out;
}
function buildDeadlines() {
  const out = [];
  DL_TEMPLATES.forEach(t => {
    const rec = { id: 'q_demo_dl_tpl_' + t.key, name: t.name, recipient: t.recipient, frequency: t.frequency, start_date: '', due_date: '',
      status: 'neinceput', url: '', observations: '' };
    if (t.frequency === 'saptamanal') { rec.day_of_week = t.day_of_week; rec.active_months = t.active_months; }
    if (t.frequency === 'lunar') rec.day_of_month = t.day_of_month;
    rec._isTemplate = true;
    out.push(rec);
    C.YEARS.forEach(y => instanceDates(t, y).forEach(x => {
      out.push({ id: 'q_demo_dl_' + t.key + '_' + x.due, name: x.name, recipient: t.recipient, frequency: 'singulara', due_date: x.due,
        status: dlStatus(t.key, x.due), _parentName: t.name });
    }));
  });
  // one-time reports (saveDeadline with frequency 'singulara': _isTemplate false)
  const S = (key, name, recipient, due, status, obs) => ({ id: 'q_demo_dl_s_' + key, name: name, recipient: recipient, frequency: 'singulara',
    start_date: '', due_date: due, status: status, url: '', observations: obs || '', _isTemplate: false });
  out.push(S('anual2024', 'Raport anual activitate CPIAAM 2024', 'DSP / Conducere unitate', '2025-01-31', 'finalizat'));
  out.push(S('anual2025', 'Raport anual activitate CPIAAM 2025', 'DSP / Conducere unitate', '2026-01-30', 'finalizat'));
  out.push(S('pv_dsp', 'Raspuns la procesul-verbal de control DSP nr. 245/2026', 'DSP', '2026-05-22', 'finalizat', 'Transmis cu adresa nr. 3120/2026.'));
  out.push(S('conformare', 'Plan de conformare - raport de progres semestrial', 'DSP', '2026-10-15', 'in_lucru'));
  out.push(S('harta_risc', 'Reevaluarea hartii punctelor si zonelor de risc (autocontrol)', 'Comitet CPIAAM', '2026-11-30', 'neinceput'));
  out.push(S('anual2026', 'Raport anual activitate CPIAAM 2026', 'DSP / Conducere unitate', '2027-01-29', 'neinceput'));
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
// EVENTS — manual calendar events (saveCalEvent) and sampling-plan events (autocontrol planning)
// ═══════════════════════════════════════════════════════════════════════
function buildEvents() {
  const out = [];
  const E = (key, title, date, category, description, dateEnd) => out.push({ id: 'q_demo_evt_' + key, title: title, date: date, date_end: dateEnd || '',
    category: category, description: description || '', notes: '' });
  const comitet = [['2025-03-27', 'I'], ['2025-06-26', 'II'], ['2025-09-25', 'III'], ['2025-12-18', 'IV'], ['2026-03-26', 'I'], ['2026-06-25', 'II'], ['2026-09-24', 'III'], ['2026-12-17', 'IV']];
  comitet.forEach(([d, q]) => E('comitet_' + d, 'Sedinta Comitet CPIAAM - trimestrul ' + q + ' ' + d.slice(0, 4), d, 'meeting',
    'Analiza indicatorilor IAAM, autocontrol, audituri si consum antibiotice; aprobarea planului pentru trimestrul urmator.'));
  E('whhd_2025', 'Ziua mondiala a igienei mainilor', '2025-05-05', 'general', 'Campanie in toate sectiile; demonstratie cu lampa UV si markeri fluorescenti.');
  E('whhd_2026', 'Ziua mondiala a igienei mainilor', '2026-05-05', 'general', 'Campanie in toate sectiile; afise noi la punctele de igiena.');
  E('eaad_2025', 'Ziua europeana de informare despre antibiotice', '2025-11-18', 'general', 'Prezentare consum antibiotice si rezistenta locala in raportul de garda.');
  E('eaad_2026', 'Ziua europeana de informare despre antibiotice', '2026-11-18', 'general', 'Prezentare consum antibiotice 2026 si antibiograma locala.');
  E('dsp_2026', 'Control DSP - inspectie tematica prevenirea IAAM', '2026-04-22', 'inspection', 'Proces-verbal nr. 245/2026; raspuns la masurile dispuse pana la 22.05.2026.');
  E('anmcs_2025', 'Evaluare ANMCS - vizita de monitorizare', '2025-10-07', 'inspection', 'Monitorizarea mentinerii conformitatii cu standardele de acreditare.', '2025-10-08');
  E('audit_igm_t4', 'Audit igiena mainilor - trimestrul IV (planificat)', '2026-10-14', 'audit', 'Sectiile Urologie si Ortopedie.');
  E('audit_cur_t4', 'Audit curatenie si dezinfectie - ATI (planificat)', '2026-10-21', 'audit', '');
  // sampling plan for Q4 2026 (autocontrol.js saveOnePlanItem: title 'Recoltare: <tip> — <sectie>')
  const plan = [['2026-10-06', P.sup, 'sec_atigen'], ['2026-10-06', P.aer, 'sec_bo'], ['2026-10-13', P.maini, 'sec_medgen'], ['2026-10-20', P.biber, 'sec_pediat']];
  plan.forEach(([d, pt, sid], i) => {
    const ptName = PROBE_TYPES.find(p => p.id === pt).name;
    out.push({ id: 'q_demo_evt_plan_' + (i + 1), title: 'Recoltare: ' + ptName + ' — ' + secName(sid), date: d, date_end: '',
      category: 'autocontrol', all_day: true, notes: 'Generat automat din planificarea recoltarii' });
  });
  return out;
}

module.exports = function build(ctx) {
  const sectionPatch = {};
  C.SECTIONS.forEach(s => { sectionPatch[s.id] = { applicable_probes: APPLICABLE[s.id].slice() }; });
  return {
    stores: {
      autocontrol: buildAutocontrol(),
      audits: buildAudits(),
      atp: buildAtp(),
      uvcheck: buildUv(),
      documents: buildDocuments(),
      deadlines: buildDeadlines(),
      events: buildEvents()
    },
    config: {
      probe_types: PROBE_TYPES,
      doc_categories: DOC_CATEGORIES,
      atp_surface_types: APP.atpSurfaces,
      uv_surface_types: APP.uvSurfaces
    },
    sectionPatch: sectionPatch
  };
};
module.exports.APP = APP;
