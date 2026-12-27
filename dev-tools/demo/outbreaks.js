// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: outbreaks, C. difficile register, occupational exposures, 2025 and 2026.
// Stores: outbreaks, icd_cases, aes_events, plus the HAI cases (iaam) these depend on:
//   - the cases linked to the three outbreaks (rotavirus 2025, norovirus 2026, CPE Klebsiella 2026);
//   - the HAI records of the healthcare-associated inpatient C. difficile cases (linked from icd_cases.iaam_ref).
// The background HAI cases (module iaam) contain no C. difficile, norovirus, rotavirus or CPE Klebsiella
// in the ICU, so the cluster detection of the Outbreaks page shows no false "undeclared outbreak".
//
// Record shapes, read from the SAVE functions:
//   outbreaks  - saveFocar (focare.js:357-374): actions {action,responsible,deadline,status}, status
//                suspiciune|confirmat|sub_control|inchis, year = year of date_start, date_stop '' = ongoing.
//                case_ids are iaam ids; the page reads patient, fo_number, section, germeni and
//                date_confirmed from them (focare.js:26-31, 189-193). The epidemic curve plots
//                date_confirmed first (focCaseDate), so it is set to the onset or the day after.
//   icd_cases  - saveICD (icd.js:409-417) kind 'case'; saveICDLab (icd.js:453) kind 'lab', id 'icdlab_YYYY'.
//                The classification is not stored: icdClassify computes it from onset place and dates.
//                is_recurrence is stored (computed at save).
//   aes_events - saveAES (aes.js:611-623) kind 'event'; saveAESFig2 / saveAESFig3 (aes.js:687, 875)
//                kinds 'fig2' / 'fig3', ids 'aesfig2_YYYY' / 'aesfig3_YYYY'. The table sits under the key
//                `date` (an object, not a date) and every cell is a string. vechime_* are strings too.
//   iaam       - the wizard (iaam.js:773-866, saveIAAM 1496-1523), including `completion`
//                (calcIaamCompletion, iaam.js:536-554, reproduced below).
// Free text in Romanian without diacritics. No patient identifiers beyond initials, date of birth, sex;
// exposures carry an internal code (MM-xxxx), never a name.
const C = require('./common');
const ATB_REF = require('./activity').ATB_REF;

const rng = C.mkRng(3303);

// People named in actions and validations (config.personnel and the IPC responsible of each ward).
const IPC_LEAD = 'Dr. Elena Demo';
const IPC_NURSE = 'As. Maria Exemplu';
const MED_DIR = 'Dr. Ion Test';
const HEAD_NURSE = {};
C.SECTIONS.forEach(s => { HEAD_NURSE[s.id] = s.ipc_responsible; });
const DOCTOR = {
  sec_medgen: 'Dr. Ioana Model', sec_chirg: 'Dr. Victor Sablon', sec_atigen: 'Dr. Andrei Test',
  sec_neuro: 'Dr. Mihai Proba', sec_pediat: 'Dr. Laura Exemplu'
};
const BIOCIDE_PO = 'PO-CPIAAM-07 Curatenie si dezinfectie';

// ── Germs (data_germeni.js) ──────────────────────────────────────────────
const G = {
  noro: { code: 'VIRNOR', name: 'Norovirus', mdr: '' },          // viruses: needsMDRo() false -> mdr ''
  rota: { code: 'VIRROT', name: 'Rotavirus', mdr: '' },
  kpn:  { code: 'KLEPNE', name: 'Klebsiella pneumoniae complex', mdr: 'CPE' },
  cdi:  { code: 'CLODIF', name: 'Clostridioides difficile', mdr: 'Nu' }
};

// Antibiotic row as addIaamAtb writes it (iaam.js:401): the name is the ATB_LIST option text cut at ' ('.
function atb(atc, route, start, stop) {
  const ref = ATB_REF[atc];
  if (!ref) throw new Error('ATC ' + atc + ' is not in src/js/data_atb.js');
  return { atc: atc, name: ref.n.split(' (')[0], route: route, date_start: start, date_stop: stop || '' };
}

// calcIaamCompletion (iaam.js:536-554), same checks, so the list shows the percentage the app would save.
function completion(d) {
  const arrLen = a => Array.isArray(a) ? a.length : 0;
  const checks = [
    [!!(d.patient_initials && d.date_of_birth && d.sex && d.month), !!(d.patient_initials || d.date_of_birth || d.sex)],
    [!!(d.section && d.date_admission), !!(d.section || d.date_admission || d.doctor)],
    [!!(d.iaam_category && d.detection && d.active_type), !!(d.iaam_category || d.detection || d.date_confirmed || d.active_type)],
    [!!((d.germeni && d.germeni.length > 0) || d.organism), !!((d.germeni && d.germeni.length > 0) || d.organism)],
    [!!(d.risk_factors && d.risk_factors.length > 0), !!(d.risk_factors && d.risk_factors.length > 0)],
    [!!(d.no_antibiotic || (d.antibiotics && d.antibiotics.length > 0)), !!(d.no_antibiotic || (d.antibiotics && d.antibiotics.length > 0))],
    [!!d.clinical_history, !!(d.clinical_history || (d.comorbidities && d.comorbidities.length > 0) || d.procedures)],
    [!!(d.no_contacts || arrLen(d.contacts) || (typeof d.contacts === 'string' && d.contacts && d.contacts !== 'Fara contacti de salon')) && !!d.outbreak,
     !!(d.no_contacts || arrLen(d.contacts) || (typeof d.contacts === 'string' && d.contacts && d.contacts !== 'Fara contacti de salon') || d.outbreak)],
    [!!(d.isolation !== undefined && d.precautions || (d.measures && d.measures.length > 0)),
     !!(d.isolation !== undefined || d.precautions || d.ppe_used || d.terminal_cleaning || d.biocide_used || d.retraining || d.measures && d.measures.length > 0 || d.suspected_source)],
    [!!(d.status_externare && d.origin && (d.status_externare !== 'Decedat' || d.cauza_deces)), !!(d.status_externare || d.origin || d.classification || d.conclusions)]
  ];
  const s = checks.map(([full, part]) => full ? 2 : part ? 1 : 0);
  return Math.min(100, s.filter(x => x === 2).length * 10 + s.filter(x => x === 1).length * 5);
}

// Medical record (FO) number: running admission number of the year (about 24 admissions a day).
function foNumber(admission) {
  const p = C.parts(admission);
  const doy = C.diffDays(C.iso(p.y, 1, 1), admission) + 1;
  return String(Math.round(doy * 23.7) + (p.d % 7));
}
// Contacts in the same room, as the contact rows of step 8 (iaam.js:1215).
function roomContacts(n, from, to, room, admissionFloor) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({ initials: C.initials(rng), fo: String(+foNumber(admissionFloor) - 5 - i * 3), date_start: from, date_stop: to, interval: '', room: room });
  }
  return out;
}

// One HAI case in wizard format. `s` holds the case-specific values; everything else gets the value
// the wizard would store for a complete, validated case.
function haiCase(s) {
  const r = {
    id: s.id,
    year: +s.date_reported.slice(0, 4),
    // "luna raportarii": the month the case was reported (the wizard proposes the admission month,
    // the user sets the reporting month; the monthly tables count by it).
    month: +s.date_reported.slice(5, 7),
    patient_initials: s.initials,
    patient: s.initials,                      // saveIAAM writes both (iaam.js:783); Focare shows `patient`
    date_of_birth: s.dob,
    age: C.ageOn(s.dob, s.date_admission),
    age_months: null,
    sex: s.sex,
    mediu: s.mediu || 'Urban',
    section: s.section,
    section_attribution: s.section,
    reg_number: '',                           // filled in below, after the background cases of the year
    fo_number: foNumber(s.date_admission),
    doctor: DOCTOR[s.section] || '',
    date_admission: s.date_admission,
    date_discharge: s.date_discharge || '',
    days: s.date_discharge ? C.diffDays(s.date_admission, s.date_discharge) : null,
    diag_admission: s.diag_admission[0],
    diag_admission_code: s.diag_admission[1],
    diag_discharge: s.date_discharge ? s.diag_admission[0] : '',
    diag_discharge_code: s.date_discharge ? s.diag_admission[1] : '',
    diag_secondary: s.diag_secondary ? [{ diag: s.diag_secondary[0], code: s.diag_secondary[1] }] : [],
    prev_admissions: s.prev_admissions || [],
    iaam_category: s.cat,
    infection_type: s.cat,
    date_confirmed: s.date_confirmed,
    date_reported: s.date_reported,
    localization: s.localization,
    date_symptom_onset: s.date_onset,
    symptoms: s.symptoms,
    bulletins: s.bulletins || [],
    bulletin_nr: (s.bulletins || []).map(b => b.nr).filter(Boolean).join(', '),
    detection: s.detection || 'pasiva',
    active_type: 'infectie',
    date_negativare: '',
    bulletins_neg: s.bulletins_neg || [],
    germeni: [Object.assign({}, s.germ)],
    organism: s.germ.name,
    mdr: !!(s.germ.mdr && s.germ.mdr !== 'Nu'),
    risk_factors: s.risk_factors,
    risk_factor_details: {},
    no_antibiotic: !(s.antibiotics && s.antibiotics.length),
    antibiotics: s.antibiotics || [],
    prev_antibiotics: (s.antibiotics || []).map(a => a.name).join(', '),
    clinical_history: s.history,
    comorbidities: s.comorbidities || [],
    procedures_list: s.procedures || [],
    procedures: (s.procedures || []).map(p => p.proc + (p.date ? ' (' + p.date.split('-').reverse().join('.') + ')' : '')).join('; '),
    invasive_devices: s.devices || [],
    no_contacts: !(s.contacts && s.contacts.length),
    contacts: s.contacts || [],
    outbreak: s.outbreak_details ? 'da' : 'nu',
    outbreak_details: s.outbreak_details || '',
    isolation: true,
    precautions: 'Contact',
    ppe_used: true,
    terminal_cleaning: !!s.date_discharge,
    retraining: s.retraining || 'Da - efectuata',
    biocide_conform_po: true,
    biocide_po_name: BIOCIDE_PO,
    biocides_used: [],
    biocide_used: 'Conform PO intern (' + BIOCIDE_PO + ')',
    suspected_source: s.source,
    measures: s.measures,
    status_externare: s.status_externare || '',
    date_deces: s.status_externare === 'Decedat' ? s.date_discharge : '',
    cauza_deces: s.status_externare === 'Decedat' ? (s.cauza_deces || 'Fara legatura') : '',
    origin: 'internare_curenta',
    classification: 'infectie',
    conclusions: s.conclusions,
    classification_note: s.classification_note || '',
    validated_by: s.validated === false ? '' : IPC_LEAD,
    validated_date: s.validated === false ? '' : C.notAfterToday(C.addDays(s.date_reported, 3))
  };
  if (r.age === 0) r.age_months = s.age_months;   // the wizard keeps months only for infants (iaam.js:787)
  r.completion = completion(r);
  return r;
}

// ═════════════════════════════════════════════════════════════════════════
// HAI cases
// ═════════════════════════════════════════════════════════════════════════
const RF = {
  cvc: 'Cateter venos central (CVC)', cvp: 'Cateter venos periferic (CVP)', uc: 'Cateter urinar',
  mv: 'Intubatie orotraheala / ventilatie mecanica', surg: 'Interventie chirurgicala', dz: 'Diabet zaharat',
  atb: 'Antibioterapie anterioara (>48h)', immuno: 'Imunodepresie / imunosupresie',
  long: 'Internare prelungita (>7 zile)', age65: 'Varsta >65 ani'
};
const DEV = {
  suv: 'SUV (Sonda urinara vezicala)', cvc: 'CVC (Cateter venos central)', cvp: 'CVP (Cateter venos periferic)',
  iot: 'IOT (Intubatie orotraheala)', sng: 'SNG (Sonda nazogastrica)', dren: 'Dren chirurgical'
};
const CM = {
  hta: 'HTA (Hipertensiune arteriala)', dz2: 'Diabet zaharat tip 2', ci: 'Cardiopatie ischemica', bpoc: 'BPOC',
  irc: 'Insuficienta renala cronica', avc: 'Boala cerebrovasculara (AVC)', ic: 'Insuficienta cardiaca',
  fa: 'Fibrilatie atriala', dem: 'Dementa', neo: 'Neoplasm (activ sau in antecedente)'
};

// ── 2026 norovirus outbreak: Neurology 5, Internal Medicine 2 ────────────
const NORO_DET = 'Focar de gastroenterita cu norovirus GII, Neurologie / Medicina Interna, februarie 2026';
const NORO_SPEC = [
  // id, ward, initials, dob, sex, admission, onset, confirmed, discharge, admission diagnosis, comorbidities, extra risk, PCR
  ['noro1', 'sec_neuro',  'I.V.', '1941-05-12', 'F', '2026-02-02', '2026-02-09', '2026-02-10', '2026-02-17', ['Accident vascular cerebral ischemic', 'I63.9'], [CM.hta, CM.fa], [], '+'],
  ['noro2', 'sec_neuro',  'G.M.', '1948-11-03', 'M', '2026-01-30', '2026-02-10', '2026-02-11', '2026-02-18', ['Accident vascular cerebral ischemic', 'I63.9'], [CM.hta, CM.dz2], [RF.long, RF.dz], '+'],
  ['noro3', 'sec_neuro',  'E.S.', '1936-02-21', 'F', '2026-02-05', '2026-02-10', '2026-02-10', '2026-02-19', ['Boala Parkinson decompensata', 'G20'], [CM.hta, CM.dem], [], '+'],
  ['noro4', 'sec_neuro',  'N.C.', '1952-07-30', 'M', '2026-02-06', '2026-02-11', '2026-02-11', '2026-02-18', ['Polineuropatie diabetica', 'G63.2'], [CM.dz2], [RF.dz], '-'],
  ['noro5', 'sec_medgen', 'A.D.', '1944-09-14', 'F', '2026-02-04', '2026-02-12', '2026-02-12', '2026-02-20', ['Insuficienta cardiaca decompensata', 'I50.0'], [CM.ic, CM.hta], [RF.long], ''],
  ['noro6', 'sec_medgen', 'V.P.', '1939-12-08', 'M', '2026-02-08', '2026-02-13', '2026-02-13', '2026-02-21', ['Pneumonie comunitara', 'J18.9'], [CM.bpoc, CM.ci], [], ''],
  ['noro7', 'sec_neuro',  'M.R.', '1950-03-17', 'F', '2026-02-03', '2026-02-14', '2026-02-15', '2026-02-23', ['Accident vascular cerebral ischemic', 'I63.9'], [CM.hta], [RF.long], '']
];
let noroBul = 1150;
const noroCases = NORO_SPEC.map(a => {
  const [key, sec, ini, dob, sex, adm, onset, conf, disch, dx, cm, extra, pcr] = a;
  const age = C.ageOn(dob, adm);
  const bulletins = pcr === '+' ? [{ nr: '26-0' + (noroBul += 3), date: conf }] : [];
  const bulletinsNeg = pcr === '-' ? [{ nr: '26-0' + (noroBul += 3), date: conf }] : [];
  return haiCase({
    id: 'iaam_demo_spec_2026_' + key, section: sec, initials: ini, dob: dob, sex: sex,
    date_admission: adm, date_onset: onset, date_confirmed: conf, date_reported: conf, date_discharge: disch,
    status_externare: 'Ameliorat', diag_admission: dx, diag_secondary: ['Gastroenterita acuta cu norovirus (IAAM)', 'A08.1'],
    cat: 'GI-GE', germ: G.noro, localization: 'Tract digestiv',
    symptoms: 'Varsaturi, diaree apoasa (4-6 scaune/zi), greata, subfebrilitate',
    bulletins: bulletins, bulletins_neg: bulletinsNeg,
    risk_factors: (age > 65 ? [RF.age65] : []).concat(extra, [RF.cvp]),
    devices: [DEV.cvp], comorbidities: cm,
    antibiotics: [],
    history: 'Debut brusc cu varsaturi si diaree in ziua ' + C.diffDays(adm, onset) + ' de internare, fara simptome digestive la internare. Rehidratare intravenoasa, evolutie favorabila in 48-72 de ore.',
    contacts: roomContacts(2, C.addDays(onset, -2), onset, sec === 'sec_neuro' ? 'Salon 3' : 'Salon 6', adm),
    outbreak_details: NORO_DET,
    source: 'Transmitere interumana in salon si prin mainile personalului; caz index cu debut in spital pe 09.02.',
    measures: ['Izolare in cohorta, grup sanitar dedicat', 'Precautiuni de contact', 'Dezinfectie cu produs pe baza de clor 1000 ppm de doua ori pe zi', 'Spalarea mainilor cu apa si sapun'],
    conclusions: 'IAAM - gastroenterita acuta cu norovirus, caz inclus in focarul din februarie 2026.',
    classification_note: pcr === '+' ? 'Confirmat prin PCR norovirus GII.' : (pcr === '-' ? 'Proba de scaun negativa (recoltata tardiv); caz confirmat epidemiologic.' : 'Caz confirmat epidemiologic (legatura cu cazurile confirmate prin PCR).')
  });
});

// ── 2026 CPE Klebsiella pneumoniae outbreak in the ICU (ongoing) ─────────
// Culture bulletins are left empty: the lab module adds them (with the isolates) in place.
const KPN_DET = 'Focar cu Klebsiella pneumoniae producatoare de carbapenemaza OXA-48, ATI, septembrie 2026';
const kpnCases = [
  haiCase({
    id: 'iaam_demo_spec_2026_kpn1', section: 'sec_atigen', initials: 'P.I.', dob: '1958-04-02', sex: 'M', mediu: 'Rural',
    date_admission: '2026-08-28', date_onset: '2026-09-07', date_confirmed: '2026-09-09', date_reported: '2026-09-09',
    date_discharge: '2026-09-26', status_externare: 'Transferat',
    diag_admission: ['Traumatism cranio-cerebral sever', 'S06.2'], diag_secondary: ['Pneumonie asociata ventilatiei cu Klebsiella pneumoniae (IAAM)', 'J15.0'],
    cat: 'PN1', germ: G.kpn, detection: 'activa', localization: 'Pulmonar',
    symptoms: 'Febra 38.9 C, secretii traheale purulente, infiltrat nou pe radiografia pulmonara, scaderea raportului PaO2/FiO2',
    risk_factors: [RF.mv, RF.cvc, RF.uc, RF.atb],
    devices: [DEV.iot, DEV.cvc, DEV.suv, DEV.sng],
    comorbidities: [CM.hta],
    antibiotics: [atb('J01DD04', 'IV', '2026-08-28', '2026-09-03'), atb('J01DH02', 'IV', '2026-09-07', '2026-09-09'), atb('J01DD52', 'IV', '2026-09-09', '2026-09-22')],
    history: 'Internat din UPU dupa accident rutier, intubat si ventilat mecanic din prima zi. Pneumonie asociata ventilatiei in ziua 10; aspirat traheal cu Klebsiella pneumoniae rezistenta la carbapeneme (OXA-48).',
    contacts: roomContacts(2, '2026-09-01', '2026-09-09', 'ATI salon 1', '2026-08-28'),
    outbreak_details: KPN_DET,
    source: 'Transmitere incrucisata in ATI (maini, suprafete din zona patului); sursa de mediu in investigatie.',
    measures: ['Precautiuni de contact, izolare in cohorta cu personal dedicat', 'Screening rectal CPE pentru toti pacientii din ATI', 'Curatenie si dezinfectie terminala a boxei'],
    conclusions: 'IAAM - pneumonie asociata ventilatiei cu Klebsiella pneumoniae OXA-48, primul caz al focarului din ATI.',
    classification_note: 'Carbapenemaza OXA-48 confirmata de laboratorul de referinta.'
  }),
  haiCase({
    id: 'iaam_demo_spec_2026_kpn2', section: 'sec_atigen', initials: 'D.T.', dob: '1963-10-19', sex: 'F',
    date_admission: '2026-09-05', date_onset: '2026-09-15', date_confirmed: '2026-09-17', date_reported: '2026-09-17',
    diag_admission: ['Peritonita generalizata prin perforatie de colon', 'K65.0'], diag_secondary: ['Infectie urinara asociata cateterului (IAAM)', 'N39.0'],
    cat: 'UTI-A', germ: G.kpn, detection: 'activa', localization: 'Tract urinar',
    symptoms: 'Febra 38.4 C, urina tulbure, leucociturie, urocultura > 100.000 UFC/ml',
    risk_factors: [RF.uc, RF.surg, RF.cvc, RF.atb],
    devices: [DEV.suv, DEV.cvc, DEV.dren],
    comorbidities: [CM.dz2, CM.hta],
    procedures: [{ proc: 'Laparotomie, colectomie segmentara', date: '2026-09-05' }],
    antibiotics: [atb('J01CR05', 'IV', '2026-09-05', '2026-09-15'), atb('J01DD52', 'IV', '2026-09-17', '2026-09-26')],
    history: 'Interventie de urgenta pentru peritonita, sonda urinara din ziua internarii. Infectie urinara asociata cateterului in ziua 10; urocultura cu Klebsiella pneumoniae OXA-48, acelasi profil de rezistenta ca primul caz.',
    contacts: roomContacts(1, '2026-09-10', '2026-09-17', 'ATI salon 1', '2026-09-05'),
    outbreak_details: KPN_DET,
    source: 'Transmitere incrucisata in ATI; pacienta in acelasi salon cu primul caz.',
    measures: ['Precautiuni de contact, izolare in cohorta', 'Schimbarea sondei urinare', 'Screening rectal CPE saptamanal'],
    conclusions: 'IAAM - infectie urinara asociata cateterului cu Klebsiella pneumoniae OXA-48, al doilea caz al focarului din ATI.'
  }),
  haiCase({
    id: 'iaam_demo_spec_2026_kpn3', section: 'sec_atigen', initials: 'S.B.', dob: '1949-06-25', sex: 'M',
    date_admission: '2026-09-12', date_onset: '2026-09-22', date_confirmed: '2026-09-24', date_reported: '2026-09-24',
    diag_admission: ['Insuficienta respiratorie acuta, BPOC acutizat', 'J44.1'], diag_secondary: ['Infectie sanguina asociata cateterului venos central (IAAM)', 'T80.2'],
    cat: 'CRI3-CVC', germ: G.kpn, detection: 'activa', localization: 'Sange (cateter venos central)',
    symptoms: 'Febra 39.2 C cu frisoane, hipotensiune; hemoculturi si varful cateterului pozitive',
    risk_factors: [RF.cvc, RF.mv, RF.atb, RF.age65],
    devices: [DEV.cvc, DEV.iot, DEV.suv],
    comorbidities: [CM.bpoc, CM.ic, CM.hta],
    antibiotics: [atb('J01CR02', 'IV', '2026-09-12', '2026-09-18'), atb('J01DH02', 'IV', '2026-09-22', '2026-09-24'), atb('J01DD52', 'IV', '2026-09-24', '')],
    history: 'Internat pentru insuficienta respiratorie, ventilat mecanic, cateter venos central din ziua a doua. Infectie sanguina asociata cateterului in ziua 10; cateterul a fost scos.',
    contacts: roomContacts(2, '2026-09-18', '2026-09-24', 'ATI salon 2', '2026-09-12'),
    outbreak_details: KPN_DET,
    retraining: 'Da - programata',
    validated: false,
    source: 'Transmitere incrucisata in ATI; in investigatie - probe de mediu din sifoane si chiuvete.',
    measures: ['Precautiuni de contact, izolare in cohorta', 'Indepartarea cateterului venos central', 'Screening rectal CPE saptamanal'],
    conclusions: 'IAAM - infectie sanguina asociata CVC cu Klebsiella pneumoniae OXA-48, al treilea caz al focarului din ATI. Pacient inca internat.'
  })
];

// ── 2025 rotavirus outbreak in Pediatrics (closed) ──────────────────────
const ROTA_DET = 'Focar de gastroenterita cu rotavirus, Pediatrie, martie 2025';
const ROTA_SPEC = [
  // key, initials, dob, sex, mediu, admission, onset, discharge, admission diagnosis, age_months
  ['rota1', 'A.M.', '2023-11-14', 'M', 'Urban', '2025-02-28', '2025-03-03', '2025-03-09', ['Bronhopneumonie', 'J18.0'], null],
  ['rota2', 'C.E.', '2024-04-22', 'F', 'Rural', '2025-03-01', '2025-03-05', '2025-03-10', ['Bronsiolita acuta', 'J21.9'], 10],
  ['rota3', 'D.I.', '2022-09-08', 'M', 'Urban', '2025-03-02', '2025-03-05', '2025-03-11', ['Pneumonie', 'J18.9'], null],
  ['rota4', 'B.S.', '2021-12-30', 'F', 'Rural', '2025-03-04', '2025-03-07', '2025-03-12', ['Laringotraheita acuta', 'J04.2'], null]
];
let rotaBul = 870;
const rotaCases = ROTA_SPEC.map(a => {
  const [key, ini, dob, sex, mediu, adm, onset, disch, dx, ageMonths] = a;
  const conf = C.addDays(onset, 1);
  return haiCase({
    id: 'iaam_demo_spec_2025_' + key, section: 'sec_pediat', initials: ini, dob: dob, sex: sex, mediu: mediu, age_months: ageMonths,
    date_admission: adm, date_onset: onset, date_confirmed: conf, date_reported: conf, date_discharge: disch,
    status_externare: 'Vindecat', diag_admission: dx, diag_secondary: ['Enterita cu rotavirus (IAAM)', 'A08.0'],
    cat: 'GI-GE', germ: G.rota, localization: 'Tract digestiv',
    symptoms: 'Varsaturi, diaree apoasa, febra 38.5 C, semne de deshidratare usoara',
    bulletins: [{ nr: '25-00' + (rotaBul += 4), date: conf }],
    risk_factors: [RF.cvp], devices: [DEV.cvp], comorbidities: [],
    antibiotics: [],
    history: 'Copil internat pentru o afectiune respiratorie, fara simptome digestive la internare. Diaree si varsaturi in ziua ' + C.diffDays(adm, onset) + ' de internare; test rapid antigen rotavirus pozitiv. Rehidratare, evolutie favorabila.',
    contacts: roomContacts(1, C.addDays(onset, -2), onset, 'Salon 2', adm),
    outbreak_details: ROTA_DET,
    source: 'Transmitere interumana in salon (mame insotitoare, jucarii si suprafete comune).',
    measures: ['Izolare in cohorta', 'Precautiuni de contact', 'Dezinfectia jucariilor si a suprafetelor comune', 'Instruirea mamelor insotitoare privind igiena mainilor'],
    conclusions: 'IAAM - enterita cu rotavirus, caz inclus in focarul din martie 2025.',
    classification_note: 'Test rapid antigen rotavirus pozitiv.'
  });
});

// ── C. difficile HAI records ─────────────────────────────────────────────
// One for every icd_cases record that is healthcare-associated with onset in this hospital
// (onset_place 'spital', icdClassify 'nosocomial'). Id 'iaam_cdi_<year>_<nn>', nn = the number of the
// icd case (icd_demo_<year>_<nn>), which points back to it through iaam_ref. Same ward, admission date,
// initials, date of birth and sex; onset = CDI onset; confirmed (toxin/PCR bulletin) the next day.
// Not here: the community case, the indeterminate case, the case from an external laboratory and the
// 2026 recurrence (onset at home, readmitted: a recurrence of the May episode, which already has its HAI).
// germeni mdr is 'Nu', as the wizard writes it for a bacterium (selectGermenFromDD, iaam.js:251:
// needsMDRo('CLODIF') is true); readers treat 'Nu' and '' the same (mdr && mdr !== 'Nu').
// Treatment (step 6, "Tratament ATB"): oral vancomycin (A07AA09), plus IV metronidazole (J01XD01) in the
// severe forms, fidaxomicin (A07AA12) for one patient at high risk of recurrence.
const CDI_HAI = [
  // year, nn, ward, initials, dob, sex, admission, onset, discharge, status, admission diagnosis, comorbidities, treatment, extra
  [2025, '01', 'sec_medgen', 'F.N.', '1943-03-19', 'F', '2025-02-06', '2025-02-17', '2025-02-28', 'Ameliorat', ['Pneumonie comunitara', 'J18.9'], [CM.bpoc, CM.hta], 'vanco', {}],
  [2025, '02', 'sec_chirg',  'L.P.', '1956-12-02', 'M', '2025-03-31', '2025-04-09', '2025-04-22', 'Vindecat', ['Ocluzie intestinala prin neoplasm de colon', 'K56.6'], [CM.neo, CM.dz2], 'vanco', { surg: ['Hemicolectomie dreapta', '2025-04-01'] }],
  [2025, '04', 'sec_atigen', 'G.T.', '1940-07-07', 'M', '2025-08-12', '2025-08-21', '2025-09-02', 'Decedat', ['Soc septic cu punct de plecare pulmonar', 'A41.9'], [CM.ic, CM.irc], 'vanco_metro', { cauza: 'Posibil IAAM' }],
  [2025, '06', 'sec_medgen', 'R.A.', '1949-01-25', 'F', '2025-11-18', '2025-11-26', '2025-12-08', 'Ameliorat', ['Pielonefrita acuta', 'N10'], [CM.dz2, CM.hta], 'vanco', {}],
  [2026, '01', 'sec_medgen', 'M.P.', '1947-08-02', 'F', '2026-01-12', '2026-01-19', '2026-01-30', 'Ameliorat', ['Pneumonie comunitara', 'J18.9'], [CM.hta, CM.ic], 'vanco', {}],
  [2026, '02', 'sec_chirg',  'C.T.', '1954-06-11', 'M', '2026-02-26', '2026-03-06', '2026-03-18', 'Vindecat', ['Neoplasm de colon ascendent', 'C18.2'], [CM.neo, CM.hta], 'vanco', { surg: ['Hemicolectomie dreapta', '2026-02-27'] }],
  [2026, '04', 'sec_medgen', 'S.M.', '1941-10-28', 'M', '2026-04-20', '2026-05-02', '2026-05-20', 'Ameliorat', ['Pneumonie de aspiratie', 'J69.0'], [CM.dem, CM.irc, CM.hta], 'vanco_metro', {}],
  [2026, '07', 'sec_atigen', 'B.O.', '1963-11-15', 'M', '2026-07-27', '2026-08-03', '2026-08-06', 'Transferat', ['Pancreatita acuta severa', 'K85.9'], [CM.dz2], 'vanco_metro', { immuno: true }],
  [2026, '09', 'sec_neuro',  'H.D.', '1946-02-09', 'F', '2026-09-13', '2026-09-14', '', '', ['Accident vascular cerebral ischemic', 'I63.9'], [CM.hta, CM.fa], 'fidaxo', { prev: ['Spital Demo Municipal Exemplu', 'Medicina Interna', '14.08.2026 - 28.08.2026'] }]
];
const cdiBul = { 2025: 300, 2026: 200 };
const cdiCases = CDI_HAI.map(a => {
  const [y, nn, sec, ini, dob, sex, adm, onset, disch, status, dx, cm, tx, x] = a;
  const conf = C.addDays(onset, 1);
  // 10-14 days of treatment, cut at discharge (transfer, death) and never after DEMO_TODAY (then ongoing: '')
  let stop = C.addDays(conf, tx === 'vanco_metro' ? 13 : 10);
  if (disch && disch < stop) stop = disch;
  if (stop > C.DEMO_TODAY) stop = '';
  const treatment = tx === 'vanco_metro' ? [atb('A07AA09', 'PO', conf, stop), atb('J01XD01', 'IV', conf, stop)]
    : tx === 'fidaxo' ? [atb('A07AA12', 'PO', conf, stop)]
    : [atb('A07AA09', 'PO', conf, stop)];
  const age = C.ageOn(dob, adm);
  // RF_PREV_ADMISSION (config.js:22) is ticked by the wizard when step 2 has previous admissions (iaam.js:878-885)
  const risk = [RF.atb].concat(age > 65 ? [RF.age65] : [], x.surg ? [RF.surg] : [], x.immuno ? [RF.immuno] : [], sec === 'sec_atigen' ? [RF.cvc] : [], x.prev ? ['Internare anterioara (ultimele 6 luni)'] : []);
  const devices = sec === 'sec_atigen' ? [DEV.cvc, DEV.suv, DEV.sng] : [DEV.cvp];
  const complicated = tx === 'vanco_metro';
  cdiBul[y] += 7;
  return haiCase({
    id: 'iaam_cdi_' + y + '_' + nn, section: sec, initials: ini, dob: dob, sex: sex,
    date_admission: adm, date_onset: onset, date_confirmed: conf, date_reported: conf, date_discharge: disch,
    status_externare: status, cauza_deces: x.cauza, diag_admission: dx,
    diag_secondary: ['Enterocolita cu Clostridioides difficile (IAAM)', 'A04.7'],
    cat: 'GI-CDI', germ: G.cdi, localization: 'Colon',
    symptoms: complicated ? 'Diaree severa (> 8 scaune/zi), febra, leucocitoza, distensie abdominala' : 'Diaree (3-5 scaune neformate/24h), dureri abdominale, subfebrilitate',
    bulletins: [{ nr: String(y).slice(2) + '-00' + cdiBul[y], date: conf }],
    risk_factors: risk, devices: devices, comorbidities: cm,
    procedures: x.surg ? [{ proc: x.surg[0], date: x.surg[1] }] : [],
    antibiotics: treatment,
    prev_admissions: x.prev ? [{ hospital: x.prev[0], section: x.prev[1], interval: x.prev[2] }] : [],
    history: 'Antibioterapie in ultimele 3 luni si inhibitor de pompa de protoni. Debut al diareei in ziua ' + C.diffDays(adm, onset) + ' de internare; toxine A/B si PCR pozitive pentru Clostridioides difficile. ' +
      (complicated ? 'Forma severa: vancomicina orala si metronidazol intravenos.' : tx === 'fidaxo' ? 'Tratament cu fidaxomicina (risc crescut de recidiva).' : 'Tratament cu vancomicina orala.'),
    contacts: roomContacts(1, C.addDays(onset, -3), onset, 'Salon ' + (2 + (C.parts(onset).d % 6)), adm),
    source: 'Presiune antibiotica; posibila transmitere prin mediul contaminat (spori).',
    measures: ['Izolare in rezerva cu grup sanitar propriu', 'Precautiuni de contact', 'Spalarea mainilor cu apa si sapun', 'Dezinfectie cu produs sporicid'],
    conclusions: 'IAAM - infectie cu Clostridioides difficile, inregistrata si in Registrul ICD.',
    validated: disch !== ''
  });
});

// ═════════════════════════════════════════════════════════════════════════
// Outbreaks
// ═════════════════════════════════════════════════════════════════════════
const act = (action, responsible, deadline, status) => ({ action: action, responsible: responsible, deadline: deadline, status: status });

const outbreaks = [
  {
    id: 'foc_demo_2025_rota', year: 2025,
    name: 'Rotavirus — Pediatrie', pathogen: 'Rotavirus', mdr: '',
    sections: ['sec_pediat'], date_start: '2025-03-03', date_stop: '2025-03-14', status: 'inchis',
    incubation_max_days: null,   // 1.0 G3-e: gol (planul §8; o valoare intra doar cu sursa)
    case_ids: rotaCases.map(r => r.id),
    description: 'Gastroenterita acuta la 4 copii internati in Pediatrie pentru afectiuni respiratorii, in 5 zile, in doua saloane alaturate. Test rapid antigen rotavirus pozitiv la toti. Transmitere probabila prin mamele insotitoare si jucariile comune.',
    actions: [
      act('Izolare in cohorta a copiilor simptomatici, grup sanitar dedicat', HEAD_NURSE.sec_pediat, '2025-03-05', 'finalizat'),
      act('Test rapid antigen rotavirus la toti copiii cu diaree', DOCTOR.sec_pediat, '2025-03-06', 'finalizat'),
      act('Dezinfectia jucariilor si a suprafetelor din salon de doua ori pe zi; scoaterea jucariilor de plus', HEAD_NURSE.sec_pediat, '2025-03-06', 'finalizat'),
      act('Instruirea mamelor insotitoare privind spalarea mainilor si schimbarea scutecelor', IPC_NURSE, '2025-03-07', 'finalizat'),
      act('Notificarea DSP si raportul final de focar', IPC_LEAD, '2025-03-14', 'finalizat')
    ],
    conclusions: '4 cazuri IAAM in Pediatrie, fara forme severe, fara decese. Ultimul caz pe 07.03; fara cazuri noi in 7 zile, focar inchis pe 14.03. Recomandare: izolarea de la internare a copiilor cu diaree si reguli scrise pentru mamele insotitoare.'
  },
  {
    id: 'foc_demo_2026_noro', year: 2026,
    name: 'Norovirus — Neurologie / Medicina Interna', pathogen: 'Norovirus (genogrup II)', mdr: '',
    sections: ['sec_neuro', 'sec_medgen'], date_start: '2026-02-09', date_stop: '2026-02-20', status: 'inchis',
    // 1.0 G3-e (decizia userului, 30.11.2026): 2 zile = incubatia norovirusului, 12–48 de ore, rotunjita in sus. Surse: ECDC, fisa bolii (norovirus);
    // CDC Yellow Book 2026 (norovirus): incubatie 12–48 de ore. Pragul de inchidere = 2 x 2 = 4 zile.
    incubation_max_days: 2,
    case_ids: noroCases.map(r => r.id),
    description: 'Gastroenterita acuta (varsaturi, diaree) la 5 pacienti din Neurologie in 72 de ore; alte 2 cazuri in Medicina Interna dupa transferul unui pacient simptomatic pe 10.02. Norovirus GII detectat prin PCR in 3 din 4 probe de scaun. Doua asistente din Neurologie au avut aceleasi simptome (excluse de la lucru pana la 48 de ore dupa disparitia simptomelor; nu sunt cazuri IAAM, deci nu sunt legate aici).',
    actions: [
      act('Precautiuni de contact si izolare in cohorta a pacientilor simptomatici; grupuri sanitare dedicate', HEAD_NURSE.sec_neuro, '2026-02-10', 'finalizat'),
      act('Suspendarea internarilor si a transferurilor din sectia afectata', MED_DIR, '2026-02-10', 'finalizat'),
      act('Recoltarea probelor de scaun pentru PCR norovirus de la primele cazuri', IPC_NURSE, '2026-02-11', 'finalizat'),
      act('Dezinfectie cu produs pe baza de clor (1000 ppm) a saloanelor, grupurilor sanitare si suprafetelor frecvent atinse, de doua ori pe zi', HEAD_NURSE.sec_neuro, '2026-02-11', 'finalizat'),
      act('Spalarea mainilor cu apa si sapun (solutia alcoolica singura nu este suficienta) - instruirea tuturor turelor', IPC_LEAD, '2026-02-12', 'finalizat'),
      act('Excluderea personalului simptomatic pana la 48 de ore dupa disparitia simptomelor', 'Medicina muncii', '2026-02-12', 'finalizat'),
      act('Notificarea DSP si raportul final de focar', IPC_LEAD, '2026-02-20', 'finalizat'),
      act('Curatenie terminala si reluarea internarilor', IPC_NURSE, '2026-02-20', 'finalizat')
    ],
    conclusions: '7 cazuri IAAM (5 Neurologie, 2 Medicina Interna), fara decese. Ultimul caz pe 14.02; fara cazuri noi dupa 96 de ore, focar inchis pe 20.02. Recomandare: izolare imediata la primul caz de diaree acuta si fara transferuri ale pacientilor simptomatici.'
  },
  {
    id: 'foc_demo_2026_kpn', year: 2026,
    name: 'Klebsiella pneumoniae OXA-48 — ATI', pathogen: 'Klebsiella pneumoniae (OXA-48)', mdr: 'CPE',
    sections: ['sec_atigen'], date_start: '2026-09-07', date_stop: '', status: 'confirmat',
    incubation_max_days: null,   // 1.0 G3-e: colonizare / purtator CPE, fara perioada de incubatie definita
    case_ids: kpnCases.map(r => r.id),
    description: 'Trei infectii asociate asistentei medicale cu Klebsiella pneumoniae producatoare de carbapenemaza OXA-48 in ATI, in 15 zile (pneumonie asociata ventilatiei, infectie urinara asociata cateterului, infectie sanguina asociata CVC). Acelasi profil de rezistenta la toate trei tulpinile; tiparea a fost ceruta laboratorului de referinta.',
    actions: [
      act('Precautiuni de contact si izolare in cohorta a celor 3 pacienti, cu personal dedicat', HEAD_NURSE.sec_atigen, '2026-09-16', 'finalizat'),
      act('Notificarea DSP', IPC_LEAD, '2026-09-16', 'finalizat'),
      act('Screening rectal CPE la internare si saptamanal pentru toti pacientii din ATI', DOCTOR.sec_atigen, '2026-09-18', 'finalizat'),
      act('Reinstruirea personalului ATI privind precautiunile de contact si igiena mainilor', IPC_NURSE, '2026-09-22', 'finalizat'),
      act('Probe de mediu (sifoane, chiuvete, suprafetele ventilatoarelor)', IPC_NURSE, '2026-09-25', 'in_lucru'),
      act('Audit de igiena a mainilor in ATI, cu feedback catre echipa', IPC_NURSE, '2026-10-02', 'in_lucru'),
      act('Revizuirea utilizarii carbapenemelor in ATI (antibiotic stewardship)', IPC_LEAD, '2026-10-09', 'neinceput')
    ],
    conclusions: ''
  }
];

// ═════════════════════════════════════════════════════════════════════════
// C. difficile register (icd_cases)
// ═════════════════════════════════════════════════════════════════════════
// Which case yields which classification (icdClassify, icd.js:90-119):
//   onset 'spital' >= 2 days after admission            -> nosocomial
//   onset 'spital' < 48h + last discharge < 28 days      -> nosocomial (second clause)
//   onset 'domiciliu' < 4 weeks after discharge          -> nosocomial
//   onset 'domiciliu' 4-12 weeks after discharge         -> nedeterminat
//   onset 'domiciliu' without any discharge date         -> comunitar
//   empty onset place                                    -> not classifiable (null)
//   prev_episode_end 2-8 weeks before onset              -> recurrence (separate axis)
const RK = ['atb3m', 'ppi', 'immunosupp', 'cytostatic', 'immunodep', 'contact_icd', 'gi_surgery'];
function risk(...keys) { const o = {}; RK.forEach(k => { o[k] = keys.indexOf(k) >= 0; }); return o; }
const cdiById = {}; cdiCases.forEach(r => { cdiById[r.id] = r; });
function icdCase(o) {
  const hai = o.iaam_ref ? cdiById[o.iaam_ref] : null;
  const r = Object.assign({
    kind: 'case', year: +o.date_onset.slice(0, 4), source: '', section: '', reg_number: '',
    patient_initials: '', age: null, sex: '', date_onset: '', onset_place: '', date_admission: '',
    date_last_discharge: '', prev_episode_end: '', test_type: 'ambele', risk: risk(), colonoscopy: '',
    histopathology: '', complicated: 'nu', classification_manual: '', iaam_ref: '', notes: ''
  }, o);
  if (hai) {   // the linked HAI record and the CDI case describe the same admission
    r.section = hai.section; r.reg_number = hai.fo_number; r.patient_initials = hai.patient_initials;
    r.age = hai.age; r.sex = hai.sex; r.date_admission = hai.date_admission;
  }
  r.is_recurrence = false;     // set below with the app's rule
  const keyOrder = ['id', 'kind', 'year', 'source', 'section', 'reg_number', 'patient_initials', 'age', 'sex', 'date_onset', 'onset_place', 'date_admission', 'date_last_discharge', 'prev_episode_end', 'test_type', 'risk', 'colonoscopy', 'histopathology', 'complicated', 'classification_manual', 'iaam_ref', 'notes', 'is_recurrence'];
  const out = {}; keyOrder.forEach(k => { out[k] = r[k]; });
  return out;
}
// icdIsRecurrence (icd.js:130-135): 2 to 8 weeks between the end of the previous episode and the onset.
function isRecurrence(r) {
  if (!r.prev_episode_end || !r.date_onset) return false;
  const w = C.diffDays(r.prev_episode_end, r.date_onset) / 7;
  return w >= 2 && w <= 8;
}

const icd_cases = [
  // ── 2025: 6 cases (4 nosocomial, 1 community, 1 indeterminate) ──
  icdCase({ id: 'icd_demo_2025_01', source: 'sectie', date_onset: '2025-02-17', onset_place: 'spital', iaam_ref: 'iaam_cdi_2025_01', risk: risk('atb3m', 'ppi'), notes: 'Ceftriaxona pentru pneumonie inainte de debut. Tratament cu vancomicina orala.' }),
  icdCase({ id: 'icd_demo_2025_02', source: 'sectie', date_onset: '2025-04-09', onset_place: 'spital', iaam_ref: 'iaam_cdi_2025_02', risk: risk('atb3m', 'ppi', 'gi_surgery'), notes: 'Debut in ziua a 8-a dupa hemicolectomie. Tratament cu vancomicina orala.' }),
  icdCase({ id: 'icd_demo_2025_03', source: 'upu', reg_number: '4411', patient_initials: 'V.C.', age: 58, sex: 'F', date_onset: '2025-06-02', onset_place: 'domiciliu', test_type: 'toxine', risk: risk('atb3m'), notes: 'Fara spitalizare in ultimul an; amoxicilina de la medicul de familie. Tratata ambulatoriu.' }),
  icdCase({ id: 'icd_demo_2025_04', source: 'sectie', date_onset: '2025-08-21', onset_place: 'spital', iaam_ref: 'iaam_cdi_2025_04', complicated: 'da', colonoscopy: 'nu', risk: risk('atb3m', 'ppi', 'immunodep'), notes: 'Forma severa la un pacient cu soc septic; vancomicina orala si metronidazol intravenos. Deces pe 02.09.' }),
  icdCase({ id: 'icd_demo_2025_05', source: 'upu', reg_number: '8126', patient_initials: 'I.B.', age: 74, sex: 'M', date_onset: '2025-10-15', onset_place: 'domiciliu', date_last_discharge: '2025-08-20', risk: risk('atb3m', 'ppi'), notes: 'Externat din Urologie pe 20.08 dupa tratament cu ciprofloxacina; debut la domiciliu dupa 8 saptamani.' }),
  icdCase({ id: 'icd_demo_2025_06', source: 'sectie', date_onset: '2025-11-26', onset_place: 'spital', iaam_ref: 'iaam_cdi_2025_06', risk: risk('atb3m', 'ppi'), notes: 'Ciprofloxacina pentru pielonefrita inainte de debut. Tratament cu vancomicina orala.' }),
  { id: 'icdlab_2025', kind: 'lab', year: 2025, tested: 148, positive: 7 },

  // ── 2026: 9 cases (6 nosocomial incl. 1 recurrence, 1 community, 1 indeterminate, 1 not classifiable) ──
  icdCase({ id: 'icd_demo_2026_01', source: 'sectie', date_onset: '2026-01-19', onset_place: 'spital', iaam_ref: 'iaam_cdi_2026_01', risk: risk('atb3m', 'ppi'), notes: 'Ceftriaxona pentru pneumonie inainte de debut. Tratament cu vancomicina orala.' }),
  icdCase({ id: 'icd_demo_2026_02', source: 'sectie', date_onset: '2026-03-06', onset_place: 'spital', iaam_ref: 'iaam_cdi_2026_02', risk: risk('atb3m', 'ppi', 'gi_surgery'), notes: 'Debut in ziua a 8-a dupa hemicolectomie dreapta. Tratament cu vancomicina orala.' }),
  icdCase({ id: 'icd_demo_2026_03', source: 'upu', reg_number: '3317', patient_initials: 'L.G.', age: 66, sex: 'F', date_onset: '2026-04-11', onset_place: 'domiciliu', test_type: 'toxine', risk: risk('atb3m', 'ppi'), notes: 'Fara spitalizare in ultimul an; amoxicilina cu acid clavulanic de la medicul de familie. Tratata ambulatoriu.' }),
  icdCase({ id: 'icd_demo_2026_04', source: 'sectie', date_onset: '2026-05-02', onset_place: 'spital', iaam_ref: 'iaam_cdi_2026_04', complicated: 'da', colonoscopy: 'nu', risk: risk('atb3m', 'ppi'), notes: 'Forma severa (leucocitoza, insuficienta renala acuta); vancomicina orala si metronidazol intravenos. Diareea s-a remis pe 16.05, externat pe 20.05.' }),
  icdCase({ id: 'icd_demo_2026_05', source: 'sectie', section: 'sec_medgen', reg_number: foNumber('2026-06-13'), patient_initials: 'S.M.', age: 84, sex: 'M', date_onset: '2026-06-12', onset_place: 'domiciliu', date_admission: '2026-06-13', date_last_discharge: '2026-05-20', prev_episode_end: '2026-05-16', risk: risk('atb3m', 'ppi'), notes: 'Recidiva episodului din mai; reinternat prin UPU, tratament cu fidaxomicina. Fara fisa IAAM noua: recidiva episodului deja inregistrat.' }),
  icdCase({ id: 'icd_demo_2026_06', source: 'upu', reg_number: '6090', patient_initials: 'R.F.', age: 69, sex: 'F', date_onset: '2026-07-08', onset_place: 'domiciliu', date_last_discharge: '2026-05-29', risk: risk('atb3m', 'ppi'), notes: 'Externata din Urologie pe 29.05 dupa ciprofloxacina; debut la domiciliu dupa aproximativ 6 saptamani.' }),
  icdCase({ id: 'icd_demo_2026_07', source: 'sectie', date_onset: '2026-08-03', onset_place: 'spital', iaam_ref: 'iaam_cdi_2026_07', complicated: 'da', risk: risk('atb3m', 'ppi', 'immunodep'), notes: 'Forma severa cu ileus; vancomicina orala si metronidazol intravenos. Transferat pentru evaluare chirurgicala.' }),
  icdCase({ id: 'icd_demo_2026_08', source: 'laborator_extern', reg_number: '58213', patient_initials: 'T.A.', age: 57, sex: 'F', date_onset: '2026-08-25', onset_place: '', test_type: 'toxine', risk: risk('atb3m'), notes: 'Rezultat pozitiv comunicat de un laborator extern; locul debutului nu este documentat - s-a cerut informatia medicului de familie.' }),
  icdCase({ id: 'icd_demo_2026_09', source: 'sectie', date_onset: '2026-09-14', onset_place: 'spital', date_last_discharge: '2026-08-28', iaam_ref: 'iaam_cdi_2026_09', risk: risk('atb3m', 'ppi', 'contact_icd'), notes: 'Debut in a doua zi de internare, dar externata din Medicina Interna cu 17 zile inainte. Tratament cu fidaxomicina (risc crescut de recidiva).' }),
  { id: 'icdlab_2026', kind: 'lab', year: 2026, tested: 176, positive: 10 }
];
icd_cases.forEach(r => { if (r.kind === 'case') r.is_recurrence = isRecurrence(r); });

// ═════════════════════════════════════════════════════════════════════════
// Occupational exposures (aes_events)
// ═════════════════════════════════════════════════════════════════════════
// Codes are internal person codes (Annex 5); the key to the person stays with occupational medicine.
// A file is received the day after, validated within days and transmitted by the 5th of the next
// month; September 2026 files are still open (due on 05.10).
function aesEvent(o) {
  const r = Object.assign({
    kind: 'event', year: +o.date.slice(0, 4), cod: '', date: '', ora: '', categorie: '', section: '', loc: '',
    status_vacc: 'completa', vacc_initiata: '', vacc_finalizata: '', vechime_prof: '', vechime_serviciu: '',
    nat_intepare: 'nu', nat_taiere: 'nu', leziune: '', nat_contact: 'nu', fluid: '', loc_contact: '', nat_aerosoli: 'nu',
    manevra: 'rutina', mecanism: '', precautiuni: 'da', epp: ['manusi'], dispozitiv: 'ac', moment: '',
    sig_exista: 'nu', sig_activat: '', cutie_prezenta: 'da', cutie_supra: 'nu',
    fisa_primita: '', fisa_validata: '', fisa_transmisa: '', masuri: '', notes: ''
  }, o);
  if (!('fisa_primita' in o)) r.fisa_primita = C.addDays(r.date, 1);
  if (!('fisa_validata' in o)) r.fisa_validata = C.addDays(r.date, 3);
  if (!('fisa_transmisa' in o)) { const p = C.parts(r.date); r.fisa_transmisa = p.m === 12 ? C.iso(p.y + 1, 1, 5) : C.iso(p.y, p.m + 1, 4); }
  const keyOrder = ['id', 'kind', 'year', 'cod', 'date', 'ora', 'categorie', 'section', 'loc', 'status_vacc', 'vacc_initiata', 'vacc_finalizata', 'vechime_prof', 'vechime_serviciu', 'nat_intepare', 'nat_taiere', 'leziune', 'nat_contact', 'fluid', 'loc_contact', 'nat_aerosoli', 'manevra', 'mecanism', 'precautiuni', 'epp', 'dispozitiv', 'moment', 'sig_exista', 'sig_activat', 'cutie_prezenta', 'cutie_supra', 'fisa_primita', 'fisa_validata', 'fisa_transmisa', 'masuri', 'notes'];
  const out = {}; keyOrder.forEach(k => { out[k] = r[k]; });
  return out;
}

const aes2025 = [
  aesEvent({ id: 'aes_demo_2025_01', cod: 'MM-0118', date: '2025-01-22', ora: '07:40', categorie: 'asistent', section: 'sec_medgen', loc: 'Sala de tratamente', vechime_prof: '8', vechime_serviciu: '5', nat_intepare: 'da', moment: 'la_eliminare', mecanism: 'auto', masuri: 'Cutia pentru intepatoare mutata langa caruciorul de tratament.' }),
  aesEvent({ id: 'aes_demo_2025_02', cod: 'MM-0077', date: '2025-03-11', ora: '13:15', categorie: 'medic', section: 'sec_bo', loc: 'Sala de operatie 1', vechime_prof: '21', vechime_serviciu: '14', nat_intepare: 'da', dispozitiv: 'ac_sutura', moment: 'in_folosire', mecanism: 'auto', epp: ['manusi', 'masca', 'halat', 'protector'], masuri: 'Recomandata dubla manusa la suturile ortopedice.' }),
  aesEvent({ id: 'aes_demo_2025_03', cod: 'MM-0402', date: '2025-04-16', ora: '08:10', categorie: 'auxiliar', section: 'sec_chirg', loc: 'Depozitul de deseuri', vechime_prof: '4', vechime_serviciu: '4', nat_intepare: 'da', moment: 'curatenie', mecanism: 'colectare', masuri: 'Ac gasit intr-un sac de deseuri infectioase: reinstruire privind colectarea separata a intepatoarelor.' }),
  aesEvent({ id: 'aes_demo_2025_04', cod: 'MM-0356', date: '2025-05-28', ora: '02:30', categorie: 'asistent', section: 'sec_atigen', loc: 'ATI patul 3', vechime_prof: '6', vechime_serviciu: '3', nat_intepare: 'da', manevra: 'urgenta', moment: 'in_folosire', mecanism: 'pacient', masuri: 'Recoltarile la pacientii agitati se fac in doi.' }),
  aesEvent({ id: 'aes_demo_2025_05', cod: 'MM-0263', date: '2025-07-09', ora: '10:05', categorie: 'laborator', section: 'sec_lab', loc: 'Zona de pre-analitica', vechime_prof: '13', vechime_serviciu: '8', nat_contact: 'da', fluid: 'Sange', loc_contact: 'teg_lezat', dispozitiv: 'eprubeta', moment: 'in_folosire', mecanism: 'auto', masuri: 'Eprubeta fisurata in centrifuga; manusi de nitril mai groase pentru pre-analitica.' }),
  aesEvent({ id: 'aes_demo_2025_06', cod: 'MM-0371', date: '2025-08-19', ora: '16:50', categorie: 'asistent', section: 'sec_obgyn', loc: 'Salon 5', status_vacc: 'incompleta', vacc_initiata: '2025-08-20', vacc_finalizata: '2026-02-18', vechime_prof: '2', vechime_serviciu: '2', nat_intepare: 'da', moment: 'la_eliminare', mecanism: 'auto', masuri: 'Verificarea schemei de vaccinare anti-HVB la angajare, impreuna cu medicina muncii.' }),
  aesEvent({ id: 'aes_demo_2025_07', cod: 'MM-0291', date: '2025-09-30', ora: '20:20', categorie: 'ingrijire', section: 'sec_neuro', loc: 'Salon 2, lenjeria patului', vechime_prof: '10', vechime_serviciu: '6', nat_intepare: 'da', moment: 'curatenie', mecanism: 'coleg', masuri: 'Ac uitat in lenjerie: verificarea patului dupa manevre, inainte de schimbarea lenjeriei.' }),
  aesEvent({ id: 'aes_demo_2025_08', cod: 'MM-0144', date: '2025-11-05', ora: '23:40', categorie: 'medic', section: 'sec_upu', loc: 'UPU, box 2', vechime_prof: '5', vechime_serviciu: '3', nat_taiere: 'da', leziune: 'superficiala', dispozitiv: 'bisturiu', manevra: 'urgenta', moment: 'in_folosire', mecanism: 'auto', epp: ['manusi', 'masca'], masuri: 'Bisturie cu lama retractabila introduse in UPU.' }),
  aesEvent({ id: 'aes_demo_2025_09', cod: 'MM-0327', date: '2025-12-10', ora: '09:15', categorie: 'asistent', section: 'sec_pediat', loc: 'Sala de tratamente', vechime_prof: '11', vechime_serviciu: '4', nat_intepare: 'da', moment: 'dupa_folosire', mecanism: 'auto', sig_exista: 'da', sig_activat: 'da', masuri: 'Accidentare inainte de activarea mecanismului de siguranta; activarea imediat dupa scoaterea acului, reluata la instruirea sectiei.' })
];

const aes2026 = [
  aesEvent({ id: 'aes_demo_2026_01', cod: 'MM-0142', date: '2026-01-14', ora: '10:20', categorie: 'asistent', section: 'sec_chirg', loc: 'Sala de tratamente', vechime_prof: '12', vechime_serviciu: '6', nat_intepare: 'da', moment: 'la_eliminare', mecanism: 'auto', masuri: 'Cutiile pentru intepatoare se inlocuiesc la 3/4; verificare zilnica trecuta in lista de control a sectiei.' }),
  aesEvent({ id: 'aes_demo_2026_02', cod: 'MM-0388', date: '2026-02-03', ora: '22:40', categorie: 'asistent', section: 'sec_atigen', loc: 'ATI patul 4', status_vacc: 'incompleta', vacc_initiata: '2026-02-04', vacc_finalizata: '2026-07-30', vechime_prof: '1', vechime_serviciu: '0.5', nat_intepare: 'da', manevra: 'urgenta', moment: 'recapisonare', mecanism: 'auto', precautiuni: 'nu', fisa_validata: '2026-02-06', fisa_transmisa: '2026-03-03', masuri: 'Recapisonare din obisnuinta in urgenta: reamintire la instruirea turei de noapte, cutie fixata pe fiecare carucior de urgenta.' }),
  aesEvent({ id: 'aes_demo_2026_03', cod: 'MM-0051', date: '2026-02-19', ora: '11:05', categorie: 'medic', section: 'sec_bo', loc: 'Sala de operatie 2', vechime_prof: '18', vechime_serviciu: '11', nat_taiere: 'da', leziune: 'superficiala', dispozitiv: 'bisturiu', moment: 'transfer', mecanism: 'coleg', epp: ['manusi', 'masca', 'halat'], fisa_primita: '2026-02-19', fisa_validata: '2026-02-20', fisa_transmisa: '2026-03-03', masuri: 'Zona neutra (tavita renala) pentru transferul instrumentelor taietoare, introdusa in ambele sali.' }),
  aesEvent({ id: 'aes_demo_2026_04', cod: 'MM-0415', date: '2026-03-10', ora: '07:50', categorie: 'auxiliar', section: 'sec_medgen', loc: 'Depozitul de deseuri', status_vacc: 'nevaccinat', vacc_initiata: '2026-03-11', vacc_finalizata: '2026-09-14', vechime_prof: '3', vechime_serviciu: '3', nat_intepare: 'da', moment: 'curatenie', mecanism: 'colectare', fisa_primita: '2026-03-10', fisa_validata: '2026-03-12', fisa_transmisa: '2026-04-03', masuri: 'Ac gasit intr-un sac de deseuri infectioase: reinstruire privind colectarea separata; manusi rezistente pentru transportul deseurilor.' }),
  aesEvent({ id: 'aes_demo_2026_05', cod: 'MM-0207', date: '2026-04-07', ora: '06:30', categorie: 'asistent', section: 'sec_medgen', loc: 'Salon 7', vechime_prof: '9', vechime_serviciu: '4', nat_intepare: 'da', dispozitiv: 'eprubeta', moment: 'dupa_folosire', mecanism: 'auto', sig_exista: 'da', sig_activat: 'nu', fisa_primita: '2026-04-07', fisa_validata: '2026-04-08', fisa_transmisa: '2026-05-05', masuri: 'Demonstratie practica privind activarea holderului de siguranta al sistemului de recoltare.' }),
  aesEvent({ id: 'aes_demo_2026_06', cod: 'MM-0263', date: '2026-05-21', ora: '09:30', categorie: 'laborator', section: 'sec_lab', loc: 'Zona centrifugii', vechime_prof: '14', vechime_serviciu: '9', nat_contact: 'da', fluid: 'Sange (ser)', loc_contact: 'mucoase', dispozitiv: 'eprubeta', moment: 'in_folosire', mecanism: 'auto', epp: ['manusi', 'halat'], fisa_primita: '2026-05-21', fisa_validata: '2026-05-22', fisa_transmisa: '2026-06-04', masuri: 'Eprubetele se deschid doar in spatele ecranului de protectie; ochelari de protectie obligatorii la centrifuga.' }),
  aesEvent({ id: 'aes_demo_2026_07', cod: 'MM-0388', date: '2026-06-16', ora: '03:10', categorie: 'asistent', section: 'sec_atigen', loc: 'ATI patul 2', status_vacc: 'in_curs', vechime_prof: '1.5', vechime_serviciu: '0.9', nat_intepare: 'da', manevra: 'urgenta', moment: 'in_folosire', mecanism: 'pacient', fisa_primita: '2026-06-16', fisa_validata: '2026-06-17', fisa_transmisa: '2026-07-03', masuri: 'A doua expunere a aceluiasi cod in ATI: recoltarea arteriala la pacientii agitati se face in doi.' }),
  aesEvent({ id: 'aes_demo_2026_08', cod: 'ST-0012', date: '2026-07-02', ora: '14:45', categorie: 'student', section: 'sec_obgyn', loc: 'Sala de nasteri', vechime_prof: '0', vechime_serviciu: '0.3', nat_contact: 'da', fluid: 'Lichid amniotic cu sange', loc_contact: 'mucoase', dispozitiv: 'fara', manevra: 'urgenta', moment: 'in_folosire', mecanism: 'pacient', precautiuni: 'nu', fisa_primita: '2026-07-03', fisa_validata: '2026-07-06', fisa_transmisa: '2026-08-04', masuri: 'Protectoare faciale la fiecare pat de nastere; instruirea studentilor privind EPP inainte de prima tura.' }),
  aesEvent({ id: 'aes_demo_2026_09', cod: 'MM-0077', date: '2026-07-24', ora: '12:40', categorie: 'medic', section: 'sec_bo', loc: 'Sala de operatie 1', vechime_prof: '22', vechime_serviciu: '15', nat_intepare: 'da', dispozitiv: 'ac_sutura', moment: 'in_folosire', mecanism: 'auto', epp: ['manusi', 'masca', 'halat', 'protector'], fisa_primita: '2026-07-24', fisa_validata: '2026-07-27', fisa_transmisa: '2026-08-04', masuri: 'Dubla manusa la inchiderea plagilor ortopedice.' }),
  aesEvent({ id: 'aes_demo_2026_10', cod: 'MM-0433', date: '2026-08-19', ora: '23:15', categorie: 'asistent', section: 'sec_upu', loc: 'UPU, box 3', status_vacc: 'necunoscut', vacc_initiata: '2026-08-20', vechime_prof: '2', vechime_serviciu: '1.5', nat_intepare: 'da', manevra: 'urgenta', moment: 'la_eliminare', mecanism: 'auto', fisa_primita: '2026-08-20', fisa_validata: '2026-08-21', fisa_transmisa: '2026-09-04', masuri: 'Cutii pentru intepatoare suplimentare, fixate pe perete, in boxele de resuscitare.' }),
  aesEvent({ id: 'aes_demo_2026_11', cod: 'MM-0296', date: '2026-09-08', ora: '21:45', categorie: 'ingrijire', section: 'sec_neuro', loc: 'Salon 3, lenjeria patului', vechime_prof: '7', vechime_serviciu: '7', nat_intepare: 'da', moment: 'curatenie', mecanism: 'coleg', fisa_primita: '2026-09-09', fisa_validata: '2026-09-10', fisa_transmisa: '', masuri: 'Ac uitat in lenjerie: audit al eliminarii intepatoarelor la patul pacientului in Neurologie.' }),
  aesEvent({ id: 'aes_demo_2026_12', cod: 'MM-0319', date: '2026-09-24', ora: '11:20', categorie: 'asistent', section: 'sec_pediat', loc: 'Sala de tratamente', vechime_prof: '5', vechime_serviciu: '2', nat_intepare: 'da', moment: 'dupa_folosire', mecanism: 'auto', fisa_primita: '2026-09-25', fisa_validata: '', fisa_transmisa: '', masuri: '' })
];

// Figure 2 (received from occupational medicine) and Figure 3 (staff HBV vaccination), four categories,
// every cell a string (saveAESFig2 / saveAESFig3 read input values). Figure 2 is consistent with the
// events: "tested at 6 months" only for exposures at least 6 months before DEMO_TODAY, "vaccinated"
// = exposures with a post-exposure scheme started. Figure 3 2026 "vaccinated before the year" follows
// Figure 3 2025 (vaccinated before + during 2025, minus leavers).
const FIG2_COLS = ['vaccinati', 'testati_imed', 'testati_6l', 'sc_hiv', 'sc_aghbs', 'sc_achbs', 'sc_vhc'];
const FIG3_COLS = ['angajat', 'vacc_inain', 'vacc_anul', 'ac_prezenti'];
function table(cols, rows) {
  const out = {};
  Object.keys(rows).forEach(cat => { out[cat] = {}; cols.forEach((k, i) => { out[cat][k] = String(rows[cat][i]); }); });
  return out;
}
const aesAggregates = [
  { id: 'aesfig2_2025', kind: 'fig2', year: 2025, date: table(FIG2_COLS, {
    medic: [0, 2, 2, 0, 0, 0, 0], asistent: [1, 4, 3, 0, 0, 1, 0], ingrijire: [0, 1, 1, 0, 0, 0, 0], auxiliar: [0, 1, 1, 0, 0, 0, 0] }) },
  { id: 'aesfig3_2025', kind: 'fig3', year: 2025, date: table(FIG3_COLS, {
    medic: [52, 45, 2, 2], asistent: [168, 144, 7, 5], ingrijire: [66, 48, 5, 2], auxiliar: [60, 35, 5, 1] }) },
  { id: 'aesfig2_2026', kind: 'fig2', year: 2026, date: table(FIG2_COLS, {
    medic: [0, 2, 1, 0, 0, 0, 0], asistent: [2, 6, 2, 0, 0, 1, 0], ingrijire: [0, 1, 0, 0, 0, 0, 0], auxiliar: [1, 1, 1, 0, 0, 0, 0] }) },
  { id: 'aesfig3_2026', kind: 'fig3', year: 2026, date: table(FIG3_COLS, {
    medic: [54, 47, 2, 2], asistent: [171, 149, 8, 5], ingrijire: [68, 51, 5, 2], auxiliar: [62, 38, 6, 1] }) }
];

// ═════════════════════════════════════════════════════════════════════════
module.exports = function build(ctx) {
  const special = [].concat(rotaCases, noroCases, kpnCases, cdiCases).map(r => JSON.parse(JSON.stringify(r)));
  // reg_number continues the register of the year after the background cases (calcRegNumber gives
  // count+1 per year), in date order.
  const bg = (ctx && ctx.stores && ctx.stores.iaam) || [];
  C.YEARS.forEach(y => {
    let n = bg.filter(r => r.year === y).reduce((m, r) => Math.max(m, +r.reg_number || 0), 0);
    special.filter(r => r.year === y).sort((a, b) => a.date_reported.localeCompare(b.date_reported) || a.id.localeCompare(b.id))
      .forEach(r => { r.reg_number = String(++n); });
  });
  return {
    stores: {
      iaam: special,
      outbreaks: JSON.parse(JSON.stringify(outbreaks)),
      icd_cases: JSON.parse(JSON.stringify(icd_cases)),
      aes_events: [].concat(aes2025, aes2026, aesAggregates).map(r => JSON.parse(JSON.stringify(r)))
    },
    config: {}
  };
};
