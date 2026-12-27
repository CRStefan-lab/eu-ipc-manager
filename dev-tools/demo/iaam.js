// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: background HAI cases (store iaam), 2025 in full and 2026 up to DEMO_TODAY.
//
// Records in the format the 10-step wizard saves (iaam.js collectIaamSection + saveIAAM): every step
// filled the way a CPIAAM nurse fills it, `completion` computed with the app's own formula
// (calcIaamCompletion, copied below). Codes and names are read from src/js at generation time, so a
// category, organism, MDR label or antibiotic the app does not know stops the generator.
//
// NOT here (other modules add them, so the scenarios are not duplicated): C. difficile cases (linked to
// the CDI register, outbreaks.js), the outbreak cases (rotavirus in Pediatrie 2025, norovirus in
// Neurologie and Medicina Interna February 2026, CPE Klebsiella pneumoniae in ATI September 2026).
// For the same reason no background case in ATI in September 2026 and no carbapenemase-producing
// Klebsiella in 2026.
//
// Device fields: the device rates (Statistici Spital, objectives CAUTI/CLABSI/VAP) count every case
// that has the device in invasive_devices OR risk_factors, whatever the infection. The devices listed
// here are the ones a patient of that ward realistically has (the infection's own device always, the
// others with the ward's device use), not only the one that caused the infection.
const fs = require('fs');
const path = require('path');
const C = require('./common');
const { ATB_REF } = require('./activity');

const SRC = path.join(__dirname, '..', '..', 'src', 'js');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');

// ── app reference lists ─────────────────────────────────────────────────
const GERM = {};
read('data_germeni.js').replace(/c:'([A-Z_]+)',n:'([^']+)'/g, (m, c, n) => { GERM[c] = n; });
const CATS = new Set();
read('data_iaam_cats.js').replace(/\{c:'([A-Z0-9-]+)'/g, (m, c) => { CATS.add(c); });
const MDR_OPTS = {};
(function () {
  const src = read('iaam.js');
  const i = src.indexOf('const MDR_BY_CODE={');
  const block = src.slice(i, src.indexOf('};', i));
  block.replace(/([A-Z]{6}):\[([^\]]*)\]/g, (m, c, list) => { MDR_OPTS[c] = list.split(',').map(s => s.replace(/'/g, '').trim()); });
})();
// helpers.js needsMDRo: viruses and fungi carry no MDR label ('')
const needsMDRo = c => !/^(VIR|CAN|ASP|YEA|FUN|FIL)/.test(c) && c !== 'PAROTH';

// Romanian default lists (config.js). The orchestrator puts the same lists in the demo config, so the
// names below are the ones the wizard offers.
const RF = {
  cvc: 'Cateter venos central (CVC)', cvp: 'Cateter venos periferic (CVP)', urinar: 'Cateter urinar',
  iot: 'Intubatie orotraheala / ventilatie mecanica', chir: 'Interventie chirurgicala', diabet: 'Diabet zaharat',
  atb: 'Antibioterapie anterioara (>48h)', imuno: 'Imunodepresie / imunosupresie', obez: 'Obezitate',
  neo: 'Neoplasm / chimioterapie', prelung: 'Internare prelungita (>7 zile)', varsta: 'Varsta >65 ani',
  nutr: 'Nutritie parenterala', transf: 'Transfuzie sanguina', dren: 'Drenaj chirurgical'
};
const DEV = {
  suv: 'SUV (Sonda urinara vezicala)', cvc: 'CVC (Cateter venos central)', cvp: 'CVP (Cateter venos periferic)',
  iot: 'IOT (Intubatie orotraheala)', trst: 'TR.ST (Traheostomie)', sng: 'SNG (Sonda nazogastrica)', dren: 'Dren chirurgical'
};
// risk factor that goes with each device (the device-rate matching reads both lists)
const DEV_RF = { suv: RF.urinar, cvc: RF.cvc, cvp: RF.cvp, iot: RF.iot, dren: RF.dren };
// share of a ward's patients with the device (same figures as activity.js DEVICE_USE; CVP added)
const DEVICE_USE = {
  sec_atigen: { suv: 0.85, cvc: 0.65, iot: 0.45, sng: 0.4 },
  sec_urolog: { suv: 0.6, cvp: 0.7 },
  sec_chirg:  { suv: 0.25, cvc: 0.08, cvp: 0.8, dren: 0.4 },
  sec_neuro:  { suv: 0.3, cvp: 0.6, sng: 0.15 },
  sec_medgen: { suv: 0.2, cvp: 0.7 },
  sec_ortop:  { suv: 0.2, cvp: 0.7, dren: 0.3 },
  sec_obgyn:  { suv: 0.3, cvp: 0.8 },
  sec_pediat: { cvp: 0.6 }
};
const COMORB = ['HTA (Hipertensiune arteriala)', 'Diabet zaharat tip 2', 'Cardiopatie ischemica', 'BPOC',
  'Insuficienta renala cronica', 'Neoplasm (activ sau in antecedente)', 'Obezitate', 'Fibrilatie atriala',
  'Insuficienta cardiaca', 'Boala cerebrovasculara (AVC)', 'Dementa'];

// doctors: the first name of each ward in approvals.js, so the same people prescribe and treat
const DOCTOR = {
  sec_atigen: 'Dr. Mihai Proba', sec_chirg: 'Dr. Victor Exemplu', sec_medgen: 'Dr. Ioana Test', sec_urolog: 'Dr. Cosmin Proba',
  sec_neuro: 'Dr. Alina Model', sec_ortop: 'Dr. Florin Sablon', sec_obgyn: 'Dr. Simona Exemplu', sec_pediat: 'Dr. Oana Proba'
};
const VALIDATOR = 'Dr. Elena Demo';

// ── what a ward's patients come in with ─────────────────────────────────
// [diagnosis, ICD-10, procedure or null]
const ADMIT = {
  sec_atigen: [['Insuficienta respiratorie acuta', 'J96.0', null], ['Politraumatism', 'T07', null], ['Soc septic cu punct de plecare abdominal', 'R57.2', 'Laparotomie exploratorie'],
    ['AVC hemoragic', 'I61.9', null], ['Pancreatita acuta severa', 'K85.9', null], ['Postoperator dupa hemicolectomie', 'C18.9', 'Hemicolectomie dreapta']],
  sec_chirg: [['Colecistita acuta litiazica', 'K81.0', 'Colecistectomie laparoscopica'], ['Neoplasm de colon sigmoid', 'C18.7', 'Rezectie de colon sigmoid'],
    ['Hernie inghinala dreapta', 'K40.9', 'Cura chirurgicala a herniei inghinale'], ['Apendicita acuta', 'K35.8', 'Apendicectomie'],
    ['Ocluzie intestinala', 'K56.6', 'Laparotomie, adezioliza'], ['Eventratie postoperatorie', 'K43.9', 'Cura eventratiei cu plasa']],
  sec_medgen: [['Insuficienta cardiaca decompensata', 'I50.0', null], ['Diabet zaharat tip 2 decompensat', 'E11.6', null],
    ['BPOC acutizat', 'J44.1', null], ['Ciroza hepatica decompensata', 'K74.6', null], ['Anemie severa', 'D64.9', null]],
  sec_neuro: [['AVC ischemic', 'I63.9', null], ['Boala Parkinson', 'G20', null], ['Epilepsie, status epileptic', 'G41.9', null], ['Hematom subdural cronic', 'I62.0', null]],
  sec_urolog: [['Adenom de prostata', 'N40', 'Rezectie transuretrala de prostata (TURP)'], ['Litiaza renala dreapta', 'N20.0', 'Nefrolitotomie percutanata'],
    ['Tumora vezicala', 'C67.9', 'Rezectie transuretrala a tumorii vezicale'], ['Stenoza uretrala', 'N35.9', 'Uretrotomie interna']],
  sec_ortop: [['Fractura de col femural', 'S72.0', 'Artroplastie de sold'], ['Coxartroza', 'M16.9', 'Artroplastie totala de sold'],
    ['Gonartroza', 'M17.9', 'Artroplastie totala de genunchi'], ['Fractura de gamba', 'S82.2', 'Osteosinteza cu tija centromedulara']],
  sec_obgyn: [['Sarcina 39 saptamani, prezentatie pelviana', 'O32.1', 'Operatie cezariana'], ['Sarcina 38 saptamani, suferinta fetala', 'O68.9', 'Operatie cezariana'],
    ['Fibrom uterin', 'D25.9', 'Histerectomie totala']],
  sec_pediat: [['Bronsiolita acuta', 'J21.9', null], ['Pneumonie', 'J18.9', null], ['Gastroenterita acuta cu deshidratare', 'A09', null]]
};

// ── infection templates per ward ────────────────────────────────────────
// germs: [[code, weight, {mdrLabel: probability}]]; dev: devices the infection needs (forced)
const T = {
  IAP: { cat: 'IAP', loc: 'Pulmonar (pneumonie asociata ventilatiei)', dev: ['iot', 'suv'], gap: [4, 12],
    sym: 'Febra 38,9 C, secretii traheale purulente, infiltrat nou pe radiografia pulmonara, scaderea raportului PaO2/FiO2',
    germs: [['KLEPNE', 3, { ESBL: 0.55 }], ['PSEAER', 3, { MDR: 0.35 }], ['ACIBAU', 2, { MDR: 0.8, XDR: 0.1 }], ['STAAUR', 2, { MRSA: 0.35 }]], emp: ['J01CR05'] },
  CLABSI: { cat: 'CRI3-CVC', loc: 'Sange (cateter venos central)', dev: ['cvc'], gap: [5, 14],
    sym: 'Febra 39,2 C cu frison, hemoculturi pozitive din sange periferic si din cateter, fara alt focar',
    germs: [['STAEPI', 3, { MRS: 0.7 }], ['KLEPNE', 2, { ESBL: 0.5 }], ['ENCFAI', 1, {}], ['CANALB', 1, {}]], emp: ['J01XA01'] },
  BSI: { cat: 'BSI', loc: 'Sange', dev: [], gap: [4, 12],
    sym: 'Febra 39 C, frison, hemocultura pozitiva, fara focar identificat',
    germs: [['KLEPNE', 2, { ESBL: 0.5 }], ['ESCCOL', 2, { ESBL: 0.3 }], ['STAAUR', 1, { MRSA: 0.3 }]], emp: ['J01CR05'] },
  CAUTI: { cat: 'UTI-A', loc: 'Tract urinar (sonda urinara)', dev: ['suv'], gap: [4, 12],
    sym: 'Febra 38,4 C, sensibilitate suprapubiana, urocultura pozitiva > 10^5 UFC/ml',
    germs: [['ESCCOL', 4, { ESBL: 0.3 }], ['KLEPNE', 2, { ESBL: 0.45 }], ['ENCFAE', 1, {}], ['PSEAER', 1, { MDR: 0.2 }], ['PRTMIR', 1, {}]], emp: ['J01DD04'] },
  UTI: { cat: 'UTI-A', loc: 'Tract urinar', dev: [], gap: [3, 10],
    sym: 'Disurie, polakiurie, febra 38,2 C, urocultura pozitiva > 10^5 UFC/ml',
    germs: [['ESCCOL', 4, { ESBL: 0.25 }], ['KLEPNE', 1, { ESBL: 0.4 }], ['PRTMIR', 1, {}], ['ENCFAE', 1, {}]], emp: ['J01DD04'] },
  PN: { cat: 'PN2', loc: 'Pulmonar', dev: [], gap: [4, 12],
    sym: 'Febra 38,6 C, tuse cu expectoratie purulenta, raluri crepitante, opacitate noua pe radiografia pulmonara',
    germs: [['KLEPNE', 2, { ESBL: 0.4 }], ['PSEAER', 2, { MDR: 0.2 }], ['STAAUR', 2, { MRSA: 0.25 }], ['ESCCOL', 1, { ESBL: 0.2 }]], emp: ['J01CR05'] },
  SSI_S: { cat: 'SSI-S', loc: 'Plaga operatorie (incizie superficiala)', dev: [], gap: [5, 10], surg: true,
    sym: 'Eritem, edem si secretie purulenta la nivelul plagii operatorii, febra 37,9 C',
    germs: [['STAAUR', 4, { MRSA: 0.25 }], ['ESCCOL', 2, { ESBL: 0.2 }], ['ENCFAE', 1, {}], ['STAEPI', 1, { MRS: 0.6 }]], emp: ['J01CR02'] },
  SSI_D: { cat: 'SSI-D', loc: 'Plaga operatorie (fascie si muschi)', dev: ['dren'], gap: [6, 14], surg: true,
    sym: 'Dehiscenta partiala a plagii, colectie purulenta subfasciala, febra 38,5 C',
    germs: [['ESCCOL', 2, { ESBL: 0.3 }], ['STAAUR', 2, { MRSA: 0.3 }], ['KLEPNE', 1, { ESBL: 0.4 }], ['PSEAER', 1, {}]], emp: ['J01CR05'] },
  SSI_O: { cat: 'SSI-O', loc: 'Abces intraabdominal postoperator', dev: ['dren'], gap: [6, 14], surg: true,
    sym: 'Febra 39 C, durere abdominala, colectie intraabdominala la ecografie si CT, lichid purulent pe tubul de dren',
    germs: [['ESCCOL', 3, { ESBL: 0.35 }], ['KLEPNE', 1, { ESBL: 0.5 }], ['ENCFAE', 1, {}]], emp: ['J01CR05'] },
  CVP: { cat: 'CRI1-CVP', loc: 'Tegument la locul de insertie a cateterului venos periferic', dev: ['cvp'], gap: [3, 7],
    sym: 'Eritem, durere si secretie purulenta la locul de insertie a cateterului periferic, fara bacteriemie',
    germs: [['STAAUR', 3, { MRSA: 0.2 }], ['STAEPI', 1, { MRS: 0.6 }]], emp: ['J01CF04'] },
  DECU: { cat: 'SST-DECU', loc: 'Escara sacrata', dev: [], gap: [8, 20],
    sym: 'Escara sacrata grad III cu secretie purulenta si celulita perilezionala',
    germs: [['STAAUR', 2, { MRSA: 0.35 }], ['PSEAER', 1, {}], ['PRTMIR', 1, {}]], emp: ['J01CR02'] },
  EMET: { cat: 'REPR-EMET', loc: 'Uter (endometrita postpartum)', dev: [], gap: [3, 6], surg: true,
    sym: 'Febra 38,7 C, lohii fetide, sensibilitate uterina',
    germs: [['ESCCOL', 2, {}], ['STRAGA', 1, {}], ['ENCFAE', 1, {}]], emp: ['J01CR02'] }
};
const WARDS = {
  sec_atigen: { n: { 2025: 12, 2026: 5 }, age: [38, 86], male: 0.6, tpl: [['IAP', 4], ['CLABSI', 2], ['CAUTI', 2], ['BSI', 1]] },
  sec_chirg:  { n: { 2025: 10, 2026: 5 }, age: [30, 84], male: 0.5, tpl: [['SSI_S', 4], ['SSI_D', 2], ['SSI_O', 2], ['CAUTI', 1], ['PN', 1]] },
  sec_medgen: { n: { 2025: 7, 2026: 4 },  age: [58, 92], male: 0.45, tpl: [['CAUTI', 3], ['UTI', 1], ['PN', 2], ['CVP', 1], ['DECU', 1]] },
  sec_neuro:  { n: { 2025: 5, 2026: 2 },  age: [55, 89], male: 0.5, tpl: [['CAUTI', 3], ['PN', 2], ['DECU', 1]] },
  sec_urolog: { n: { 2025: 5, 2026: 2 },  age: [48, 86], male: 0.8, tpl: [['CAUTI', 4], ['SSI_S', 1]] },
  sec_ortop:  { n: { 2025: 3, 2026: 1 },  age: [58, 90], male: 0.35, tpl: [['SSI_S', 2], ['SSI_D', 1], ['CAUTI', 1]] },
  sec_obgyn:  { n: { 2025: 3, 2026: 1 },  age: [21, 42], male: 0, tpl: [['SSI_S', 3], ['EMET', 1]] },
  sec_pediat: { n: { 2025: 1, 2026: 1 },  age: [0, 12], male: 0.5, tpl: [['CVP', 1]] }
};

// targeted therapy by organism and resistance: [[ATC, route], ...]
const TX = {
  ESCCOL: { Nu: [['J01DD04', 'IV']], ESBL: [['J01DH03', 'IV']] },
  KLEPNE: { Nu: [['J01DD04', 'IV']], ESBL: [['J01DH02', 'IV']], CPE: [['J01DD52', 'IV']] },
  STAAUR: { Nu: [['J01CF04', 'IV']], MRSA: [['J01XA01', 'IV']] },
  STAEPI: { Nu: [['J01CF04', 'IV']], MRS: [['J01XA01', 'IV']] },
  PSEAER: { Nu: [['J01DD02', 'IV']], MDR: [['J01DH02', 'IV'], ['J01GB06', 'IV']] },
  ACIBAU: { MDR: [['J01XB01', 'IV'], ['J01DH02', 'IV']], XDR: [['J01XB01', 'IV'], ['J01AA12', 'IV']] },
  ENCFAE: { Nu: [['J01CA01', 'IV']] },
  ENCFAI: { Nu: [['J01XA01', 'IV']] },
  PRTMIR: { Nu: [['J01DD04', 'IV']] },
  STRAGA: { Nu: [['J01CA01', 'IV']] },
  CANALB: { '': [['J02AC01', 'IV']] },
  VIRINA: { '': [['J05AH02', 'PO']] }
};

const MEASURES = {
  base: ['Aplicarea precautiunilor standard si igiena mainilor in cele 5 momente', 'Supravegherea activa a pacientilor din salon 7 zile'],
  mdr: ['Izolare in rezerva / cohortare', 'Precautiuni de contact, echipament de protectie la fiecare contact', 'Dezinfectie terminala a salonului dupa externare', 'Screening pentru portaj la contactii de salon'],
  device: ['Reinstruirea personalului privind ingrijirea dispozitivului', 'Reevaluarea zilnica a indicatiei de mentinere a dispozitivului'],
  surg: ['Verificarea respectarii protocolului de profilaxie antibiotica perioperatorie', 'Audit al tehnicii de pansament postoperator'],
  resp: ['Precautiuni de transmitere prin picaturi', 'Masca medicala pentru pacient si personal', 'Limitarea vizitelor']
};

// ── the app's completion formula (iaam.js calcIaamCompletion, IAAM_REQ since 1.4) ─────
const arrLen = a => Array.isArray(a) ? a.length : 0;
function completion(d) {
  const checks = [
    [!!(d.patient_initials && d.date_of_birth && d.sex && d.month), !!(d.patient_initials || d.date_of_birth || d.sex)],
    [!!(d.section && d.date_admission), !!(d.section || d.date_admission || d.doctor)],
    [!!(d.iaam_category && d.detection && d.active_type), !!(d.iaam_category || d.detection || d.date_confirmed || d.active_type)],
    [!!((d.germeni && d.germeni.length > 0) || d.organism), !!((d.germeni && d.germeni.length > 0) || d.organism)],
    [!!(d.risk_factors && d.risk_factors.length > 0), !!(d.risk_factors && d.risk_factors.length > 0)],
    [!!(d.no_antibiotic || (d.antibiotics && d.antibiotics.length > 0)), !!(d.no_antibiotic || (d.antibiotics && d.antibiotics.length > 0))],
    [!!d.clinical_history, !!(d.clinical_history || (d.comorbidities && d.comorbidities.length > 0) || d.procedures)],
    [!!((d.no_contacts || arrLen(d.contacts)) && d.outbreak), !!(d.no_contacts || arrLen(d.contacts) || d.outbreak)],
    [!!(d.isolation !== undefined && d.precautions || (d.measures && d.measures.length > 0)), !!(d.isolation !== undefined || d.precautions || d.measures && d.measures.length > 0)],
    [!!(d.status_externare && d.origin && (d.status_externare !== 'Decedat' || d.cauza_deces)), !!(d.status_externare || d.origin || d.classification || d.conclusions)]
  ];
  const s = checks.map(([full, part]) => full ? 2 : part ? 1 : 0);
  return Math.min(100, s.filter(x => x === 2).length * 10 + s.filter(x => x === 1).length * 5);
}

const fmt = s => s ? s.split('-').reverse().join('.') : '';
const SEASON = [0, 1.35, 1.25, 1.1, 1, 0.9, 0.8, 0.8, 0.8, 0.9, 1, 1.1, 1.25];

function pickMdr(rng, code, probs, ward, year) {
  if (!needsMDRo(code)) return '';
  let label = 'Nu', x = rng.r();
  for (const k of Object.keys(probs)) {
    let p = probs[k];
    if (k === 'XDR' && ward !== 'sec_atigen') p = 0;
    if (year === 2026 && k !== 'Nu') p *= 0.85;     // slightly fewer resistant strains in 2026
    if ((x -= p) < 0) { label = k; break; }
  }
  return label;
}

function atb(atc, route, start, stop) {
  const ref = ATB_REF[atc];
  if (!ref) throw new Error('iaam.js: ATC ' + atc + ' is not in data_atb.js');
  return { atc: atc, name: ref.n, route: route, date_start: start, date_stop: stop <= C.DEMO_TODAY ? stop : '' };
}

// One case. spec: { year, month, ward, tpl, germ?, mdr?, extra? } → record without id
function makeCase(rng, spec) {
  const ward = WARDS[spec.ward], tp = spec.tplObj || T[spec.tpl];
  const y = spec.year, m = spec.month;
  if (!CATS.has(tp.cat)) throw new Error('iaam.js: category ' + tp.cat + ' is not in data_iaam_cats.js');
  // dates: confirmation in the reporting month; onset 1-3 days before; admission gap days before onset
  const confirmed = spec.confirmed || C.dayIn(rng, y, m);
  const onset = C.addDays(confirmed, -rng.int(1, 3));
  const gap = spec.gap != null ? spec.gap : rng.int(tp.gap[0], tp.gap[1]);
  const admission = C.addDays(onset, -gap);
  const adm = rng.pick(ADMIT[spec.ward]);
  const surgery = adm[2] && (tp.surg || rng.bool(0.5)) ? adm[2] : null;
  const surgeryDate = surgery ? C.addDays(admission, tp.surg ? rng.int(0, 1) : rng.int(0, 2)) : null;
  // late reporting on purpose on a few cases (objective "raportate in 24h")
  const reported = C.notAfterToday(C.addDays(confirmed, spec.late ? rng.int(2, 4) : rng.int(0, 1)));
  const died = spec.died != null ? spec.died : rng.bool(spec.ward === 'sec_atigen' ? 0.3 : 0.05);
  const stay = rng.int(7, 18);
  let discharge = C.addDays(confirmed, stay);
  const stillIn = discharge > C.DEMO_TODAY;
  if (stillIn) discharge = '';

  // patient
  const age = spec.age != null ? spec.age : rng.int(ward.age[0], ward.age[1]);
  const sex = spec.sex || (rng.bool(ward.male) ? 'M' : 'F');
  const dob = C.dobForAge(rng, age, admission);
  const realAge = C.ageOn(dob, admission);
  const ageMonths = realAge === 0 ? rng.int(2, 11) : null;

  // organism
  let germeni = [];
  if (spec.germ !== null) {
    const g = spec.germ ? [spec.germ, 1, {}] : tp.germs[(() => { const ix = rng.wpick(tp.germs.map((x, i) => [i, x[1]])); return ix; })()];
    const code = g[0];
    if (!GERM[code]) throw new Error('iaam.js: organism ' + code + ' is not in data_germeni.js');
    const mdr = spec.mdr != null ? spec.mdr : pickMdr(rng, code, g[2], spec.ward, y);
    if (needsMDRo(code) && (MDR_OPTS[code] || ['Nu']).indexOf(mdr) < 0) throw new Error('iaam.js: MDR ' + mdr + ' not allowed for ' + code);
    germeni = [{ code: code, name: GERM[code], mdr: mdr }];
  }
  const g0 = germeni[0];
  const isMdr = germeni.some(g => g.mdr && g.mdr !== 'Nu');

  // devices and risk factors
  const devs = new Set(tp.dev);
  const use = DEVICE_USE[spec.ward] || {};
  Object.keys(use).forEach(k => { if (rng.bool(use[k])) devs.add(k); });
  if (devs.has('iot') && gap > 10 && rng.bool(0.4)) { devs.delete('iot'); devs.add('trst'); }
  if (tp.dev.indexOf('iot') >= 0) devs.add('iot');
  const invasive = [...devs].map(k => DEV[k]);
  const rf = new Set([...devs].map(k => DEV_RF[k]).filter(Boolean));
  if (surgery) rf.add(RF.chir);
  if (realAge > 65) rf.add(RF.varsta);
  if (gap >= 7) rf.add(RF.prelung);
  if (rng.bool(spec.ward === 'sec_atigen' ? 0.7 : 0.3)) rf.add(RF.atb);
  const comorb = [];
  if (realAge >= 18) COMORB.forEach(c => { if (rng.bool(realAge > 60 ? 0.22 : 0.08)) comorb.push(c); });
  if (comorb.indexOf('Diabet zaharat tip 2') >= 0) rf.add(RF.diabet);
  if (comorb.indexOf('Obezitate') >= 0) rf.add(RF.obez);
  if (comorb.indexOf('Neoplasm (activ sau in antecedente)') >= 0 && rng.bool(0.5)) rf.add(RF.neo);
  const rfDetails = {};
  [...devs].forEach(k => {
    if (!DEV_RF[k]) return;
    const start = C.addDays(admission, k === 'iot' || k === 'cvc' ? rng.int(0, 1) : rng.int(0, 2));
    let stop = C.addDays(onset, rng.int(2, 8));
    if (discharge && stop > discharge) stop = discharge;
    rfDetails[DEV_RF[k]] = { date_start: start, date_stop: stop <= C.DEMO_TODAY ? stop : '', detail: '' };
  });

  // treatment: empirical from onset to the result, then targeted
  const antibiotics = [];
  let noAtb = false;
  if (spec.noAtb) noAtb = true;
  else {
    const endTx = C.addDays(confirmed, rng.int(7, 10));
    const stopTx = discharge && endTx > discharge ? discharge : endTx;
    if (g0 && TX[g0.code]) {
      const plan = TX[g0.code][g0.mdr] || TX[g0.code].Nu || TX[g0.code][''];
      if (!plan) throw new Error('iaam.js: no therapy for ' + g0.code + ' ' + g0.mdr);
      const empirical = (tp.emp || [])[0];
      const empUsed = empirical && plan.every(p => p[0] !== empirical);
      if (empUsed) antibiotics.push(atb(empirical, 'IV', onset, confirmed));
      plan.forEach(p => antibiotics.push(atb(p[0], p[1], empUsed ? confirmed : onset, stopTx)));
    } else if (tp.emp) antibiotics.push(atb(tp.emp[0], 'IV', onset, stopTx));
  }

  // contacts: room-mates are listed for resistant or transmissible organisms
  const contagious = isMdr || (g0 && /^VIR/.test(g0.code));
  const contacts = [];
  if (contagious) {
    const n = rng.int(1, 3), room = 'Salon ' + rng.int(1, 12);
    for (let i = 0; i < n; i++) {
      const ds = C.addDays(onset, -rng.int(1, 4)), de = C.addDays(confirmed, rng.int(0, 2));
      contacts.push({ initials: C.initials(rng), fo: String(rng.int(1000, 9999)) + '/' + y, date_start: ds, date_stop: de, interval: fmt(ds) + ' — ' + fmt(de), room: room });
    }
  }

  const precautions = spec.precautions || (contagious ? (g0 && /^VIR/.test(g0.code) ? 'Picatura' : 'Contact') : 'Standard');
  const measures = [].concat(MEASURES.base,
    isMdr ? MEASURES.mdr : [],
    g0 && /^VIR/.test(g0.code) ? MEASURES.resp : [],
    tp.dev.length ? MEASURES.device : [],
    tp.surg ? MEASURES.surg : []);

  const catLabel = { IAP: 'pneumonie asociata ventilatiei mecanice', 'CRI3-CVC': 'bacteriemie asociata cateterului venos central', BSI: 'bacteriemie',
    'UTI-A': 'infectie urinara', PN2: 'pneumonie nosocomiala', 'SSI-S': 'infectie superficiala de plaga operatorie', 'SSI-D': 'infectie profunda de plaga operatorie',
    'SSI-O': 'infectie de organ/spatiu postoperatorie', 'CRI1-CVP': 'infectie locala la cateterul venos periferic', 'SST-DECU': 'infectie de escara',
    'REPR-EMET': 'endometrita postpartum', 'SST-SKIN': 'infectie de tegument', 'LRI-LUNG': 'infectie respiratorie joasa', 'LRI-BRON': 'bronsiolita' }[tp.cat] || 'infectie asociata asistentei medicale';

  const classification = spec.classification || 'infectie';
  const status = stillIn ? '' : (died ? 'Decedat' : (spec.status || rng.wpick([['Vindecat', 5], ['Ameliorat', 4], ['Transferat', 1]])));
  const rec = {
    year: y, month: m,
    patient_initials: C.initials(rng), date_of_birth: dob, age: realAge, age_months: ageMonths, sex: sex, mediu: rng.bool(0.65) ? 'Urban' : 'Rural',
    section: spec.ward, section_attribution: '', reg_number: '', fo_number: String(rng.int(10000, 39999)) + '/' + parts(admission).y,
    doctor: DOCTOR[spec.ward], date_admission: admission, date_discharge: discharge,
    days: discharge ? C.diffDays(admission, discharge) : null,
    diag_admission: adm[0], diag_admission_code: adm[1],
    diag_discharge: discharge ? adm[0] + '; ' + catLabel : '', diag_discharge_code: discharge ? adm[1] : '', diag_secondary: [],
    prev_admissions: [],
    iaam_category: tp.cat, infection_type: tp.cat,
    date_confirmed: confirmed, date_reported: reported, localization: tp.loc,
    date_symptom_onset: onset, symptoms: tp.sym,
    // virology (PCR / rapid antigen) bulletins; bacterial cultures get theirs from lab.js with the isolate
    bulletins: g0 && /^VIR/.test(g0.code) ? [{ nr: String(y).slice(2) + '-02' + String(rng.int(100, 999)), date: confirmed }] : [], bulletin_nr: '',
    detection: spec.detection || (rng.bool(0.7) ? 'activa' : 'pasiva'),
    active_type: spec.active_type || 'infectie',
    date_negativare: '',
    germeni: germeni, organism: germeni.map(g => g.name).join(', '), mdr: isMdr,
    risk_factors: [...rf], risk_factor_details: rfDetails, invasive_devices: invasive,
    no_antibiotic: noAtb, antibiotics: antibiotics, prev_antibiotics: antibiotics.map(a => a.name).join(', '),
    clinical_history: spec.history || ('Pacient' + (sex === 'F' ? 'a' : '') + ' in varsta de ' + (realAge === 0 ? ageMonths + ' luni' : realAge + ' ani') + ', internat' + (sex === 'F' ? 'a' : '') +
      ' pentru ' + adm[0].toLowerCase() + (surgery ? ', operat' + (sex === 'F' ? 'a' : '') + ' pe ' + fmt(surgeryDate) + ' (' + surgery.toLowerCase() + ')' : '') +
      '. Debutul semnelor de ' + catLabel + ' in ziua ' + (gap + 1) + ' de spitalizare.'),
    comorbidities: comorb,
    procedures_list: surgery ? [{ proc: surgery, date: surgeryDate }] : [],
    procedures: surgery ? surgery + ' (' + fmt(surgeryDate) + ')' : '',
    no_contacts: contacts.length === 0, contacts: contacts,
    outbreak: 'nu', outbreak_details: '',
    isolation: contagious, precautions: precautions, ppe_used: contagious, terminal_cleaning: contagious || status === 'Decedat',
    retraining: tp.dev.length || tp.surg ? 'Da - efectuata' : 'Nu este necesara',
    biocide_conform_po: true, biocide_po_name: 'PO-CPIAAM-07 Curatenie si dezinfectie', biocides_used: [],
    biocide_used: 'Conform PO intern (PO-CPIAAM-07 Curatenie si dezinfectie)',
    suspected_source: spec.source || (tp.dev.length ? 'Dispozitiv medical invaziv (' + DEV[tp.dev[0]] + ')' : tp.surg ? 'Contaminare intraoperatorie sau postoperatorie a plagii' : 'Flora endogena a pacientului'),
    measures: measures,
    status_externare: status,
    date_deces: status === 'Decedat' ? discharge : '',
    cauza_deces: status === 'Decedat' ? rng.wpick([['Fara legatura', 3], ['Posibil IAAM', 2], ['IAAM', 1]]) : '',
    origin: spec.origin || 'internare_curenta',
    classification: classification,
    conclusions: spec.conclusions || (classification === 'infectie' ? 'Caz de ' + catLabel + ' asociat asistentei medicale, confirmat' + (g0 ? ' cu ' + g0.name + (isMdr ? ' (' + g0.mdr + ')' : '') : '') + '. Masurile de control au fost aplicate si verificate.' : ''),
    classification_note: spec.classification_note || '',
    validated_by: stillIn && rng.bool(0.5) ? '' : VALIDATOR,
    validated_date: ''
  };
  if (rec.validated_by) rec.validated_date = C.notAfterToday(C.addDays(reported, rng.int(0, 5)));
  rec.bulletin_nr = rec.bulletins.map(x => x.nr).join(', ');
  if (spec.override) Object.assign(rec, spec.override);
  rec.completion = completion(rec);
  return rec;
}
function parts(s) { return C.parts(s); }

// cases that tell a specific story (they exercise app paths the background mix would not)
const SPECIAL = [
  // influenza A season January 2025, two patients in the same room of Medicina Interna
  { year: 2025, month: 1, ward: 'sec_medgen', germ: 'VIRINA', confirmed: '2025-01-14', age: 78,
    tplObj: { cat: 'LRI-LUNG', loc: 'Cai respiratorii inferioare', dev: [], gap: [4, 6], sym: 'Febra 39 C, tuse seaca, mialgii, test rapid antigenic pozitiv pentru gripa A, confirmat RT-PCR', emp: null },
    source: 'Transmitere de la un vizitator simptomatic', precautions: 'Picatura' },
  { year: 2025, month: 1, ward: 'sec_medgen', germ: 'VIRINA', confirmed: '2025-01-16', age: 83,
    tplObj: { cat: 'LRI-LUNG', loc: 'Cai respiratorii inferioare', dev: [], gap: [5, 7], sym: 'Febra 38,6 C, tuse, dispnee, RT-PCR pozitiv pentru gripa A', emp: null },
    source: 'Contact de salon cu cazul de gripa A din 14.01.2025', precautions: 'Picatura' },
  // RSV in Pediatrie, December 2025 (antivirals not indicated)
  { year: 2025, month: 12, ward: 'sec_pediat', germ: 'VIRRSV', age: 0, noAtb: true, confirmed: '2025-12-09',
    tplObj: { cat: 'LRI-BRON', loc: 'Cai respiratorii inferioare', dev: [], gap: [4, 6], sym: 'Tuse, wheezing, polipnee, test rapid pozitiv pentru virusul respirator sincitial', emp: null },
    source: 'Transmitere in salon, sezon de circulatie a VSR', precautions: 'Contact+Picatura' },
  // sporadic carbapenemase-producing Klebsiella in ATI, October 2025 (background for the 2026 outbreak)
  { year: 2025, month: 10, ward: 'sec_atigen', tpl: 'IAP', germ: 'KLEPNE', mdr: 'CPE', confirmed: '2025-10-21', died: false, status: 'Transferat' },
  // MRSA colonisation found on admission screening in ATI, August 2025
  { year: 2025, month: 8, ward: 'sec_atigen', germ: 'STAAUR', mdr: 'MRSA', noAtb: true, confirmed: '2025-08-12', died: false,
    tplObj: { cat: 'SST-SKIN', loc: 'Portaj nazal si axilar', dev: [], gap: [3, 4], sym: 'Fara semne clinice de infectie; screening nazal si axilar la 72 de ore de la internare pozitiv pentru MRSA', emp: null },
    detection: 'screening', active_type: 'colonizare', classification: 'colonizare', source: 'Transmitere incrucisata in sectie (screeningul la internare fusese negativ)',
    conclusions: 'Colonizare cu MRSA dobandita in sectie. Nu intruneste criteriile de infectie; urmarit pentru decolonizare.',
    override: { date_negativare: '2025-08-26' } },
  // suspicion ruled out: symptoms present at admission (community-acquired), March 2025
  { year: 2025, month: 3, ward: 'sec_chirg', germ: 'STAAUR', mdr: 'Nu', confirmed: '2025-03-18', died: false, gap: 1,
    tplObj: { cat: 'SST-SKIN', loc: 'Tegument gamba dreapta', dev: [], gap: [1, 1], sym: 'Celulita a gambei drepte, febra 38,5 C', emp: ['J01CR02'] },
    classification: 'infirmat', origin: 'comunitara', source: 'Nu se aplica (infectie prezenta la internare)',
    classification_note: 'Celulita era prezenta la internare (documentata in foaia de observatie la ora internarii); nu este IAAM.',
    conclusions: 'Suspiciune infirmata la ancheta: infectie prezenta la internare.' },
  // SARS-CoV-2 in Neurologie, January 2026
  { year: 2026, month: 1, ward: 'sec_neuro', germ: 'VIRCOV', noAtb: true, confirmed: '2026-01-20', age: 81, died: false,
    tplObj: { cat: 'LRI-LUNG', loc: 'Cai respiratorii inferioare', dev: [], gap: [6, 9], sym: 'Febra 38,3 C, tuse, desaturare la 92 %, RT-PCR SARS-CoV-2 pozitiv', emp: null },
    source: 'Transmitere de la un membru al personalului, simptomatic, confirmat ulterior', precautions: 'Contact+Picatura' },
  // suspicion ruled out: UTI with onset within 48 hours, June 2026
  { year: 2026, month: 6, ward: 'sec_medgen', tpl: 'UTI', germ: 'ESCCOL', mdr: 'Nu', confirmed: '2026-06-09', died: false, gap: 1,
    classification: 'infirmat', origin: 'comunitara', source: 'Nu se aplica (infectie comunitara)',
    classification_note: 'Debut la 30 de ore de la internare, urocultura recoltata la internare pozitiva; infectie comunitara.',
    conclusions: 'Suspiciune infirmata: debut sub 48 de ore de la internare.' },
  // SSI after readmission: surgery in an earlier stay of the same hospital (origin acelasi_spital), May 2026
  { year: 2026, month: 5, ward: 'sec_ortop', tpl: 'SSI_D', germ: 'STAAUR', mdr: 'MRSA', confirmed: '2026-05-19', died: false, origin: 'acelasi_spital',
    history: 'Pacienta reinternata pentru secretie purulenta la nivelul plagii dupa artroplastie totala de sold efectuata in urma cu 3 saptamani, in aceeasi sectie.',
    override: { prev_admissions: [{ hospital: 'Acelasi spital', section: 'Ortopedie', interval: '14.04.2026 - 24.04.2026' }], detection: 'pasiva' } }
];

module.exports = function build(ctx) {
  const out = [];
  C.YEARS.forEach(year => {
    const rng = C.mkRng(year === 2025 ? 7125 : 7126);
    const cases = [];
    Object.keys(WARDS).forEach(ward => {
      const w = WARDS[ward];
      for (let i = 0; i < w.n[year]; i++) {
        const tpl = rng.wpick(w.tpl);
        // month by season; no ATI case in September 2026 (the CPE outbreak is there)
        let month;
        do { month = rng.wpick(C.months(year).map(mm => [mm, SEASON[mm]])); } while (year === 2026 && ward === 'sec_atigen' && month === 9);
        const spec = { year: year, month: month, ward: ward, tpl: tpl };
        // no carbapenemase producer in 2026 outside the outbreak
        const c = makeCase(rng, spec);
        if (year === 2026 && c.germeni.some(g => ['CPE', 'CRE', 'KPC'].indexOf(g.mdr) >= 0)) { i--; continue; }
        cases.push(c);
      }
    });
    SPECIAL.filter(s => s.year === year).forEach(s => cases.push(makeCase(rng, s)));
    cases.sort((a, b) => a.date_confirmed < b.date_confirmed ? -1 : a.date_confirmed > b.date_confirmed ? 1 : 0);
    // reported late on purpose: 4 of 2025 (about 92 % on time), 1 of 2026
    const lateIdx = year === 2025 ? [5, 17, 29, 41] : [12];
    cases.forEach((c, i) => {
      const n = String(i + 1).padStart(3, '0');
      c.id = 'iaam_demo_' + year + '_' + n;
      c.reg_number = String(i + 1) + '/' + year;
      if (lateIdx.indexOf(i) >= 0) {
        c.date_reported = C.notAfterToday(C.addDays(c.date_confirmed, 3));
        if (c.validated_date && c.validated_date < c.date_reported) c.validated_date = c.date_reported;
      }
      // month = reporting month (the wizard's "luna raportarii"), within the case's year
      const rp = C.parts(c.date_reported);
      if (rp.y === year) c.month = rp.m;
    });
    out.push(...cases.map(c => Object.assign({ id: c.id }, c)));
  });
  // guards: nothing after DEMO_TODAY except therapy/device stops already cleared above
  out.forEach(c => {
    ['date_admission', 'date_symptom_onset', 'date_confirmed', 'date_reported', 'date_discharge', 'validated_date'].forEach(k => {
      if (c[k] && c[k] > C.DEMO_TODAY) throw new Error('iaam.js: ' + c.id + ' ' + k + ' ' + c[k] + ' after DEMO_TODAY');
    });
    if (C.diffDays(c.date_admission, c.date_symptom_onset) < 2 && c.classification !== 'infirmat') throw new Error('iaam.js: ' + c.id + ' onset within 48h');
    if (c.year !== C.parts(c.date_confirmed).y) throw new Error('iaam.js: ' + c.id + ' year differs from confirmation date');
  });
  return { stores: { iaam: out }, config: {} };
};
module.exports.completion = completion;
