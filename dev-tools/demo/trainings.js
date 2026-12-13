// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: staff training (Instruire Personal), 2025 and 2026 (sessions held up to DEMO_TODAY).
// Stores: trainings; events (planned trainings after DEMO_TODAY, category 'training').
//
// Shape of saveTraining() in src/js/instruire.js:
//   {id, year, date, topic, section ('' = all staff), trainers:[{name,title}], trainer (names joined),
//    participants:[{name,title,signed,score}], duration_hours, observations, test_max, test_pass}
// - trainers are OBJECTS taken from CFG.personnel: _getTrainers() reads t.name, and the edit dialog
//   preselects trainers by matching those names (an array of strings shows an empty trainer).
// - participants: the form collects name, position (title), score and a signature tick (`signed`).
//   Names are staff names, which the app collects on purpose (the training record lists them);
//   here they are fictional. A participant without a score is "not tested" and stays out of the
//   pass rate (_instrTestStats), so absent participants (signed:false) have score null.
// - test_max / test_pass are null for a session without a test.
// - Only sessions that took place are records here. Planned ones are calendar events
//   (calendar.js saveCalEvent: {title, date, date_end, category, description, notes}); the dashboard
//   counts both in "trainings planned" (dashboard.js _trainsUpFor).
//
// Coverage (v0.5): the app divides the distinct names of participants who SIGNED by the number of staff
// who must be trained that year (hospital_activity staff_to_train, set in activity.js: STAFF_TO_TRAIN).
// The staff pool below is that whole population for 2025 (303 people, care staff of a 183-bed hospital);
// 2026 has 6 new hires who are not in the pool, so they count as not yet trained. The yearly mandatory
// training is held per ward in January-February (ANNUAL below), which is how most of the staff is reached:
// coverage about 87 % in 2025 and 90 % in 2026.
const C = require('./common');

// Trainers = CFG.personnel (see BUILD_SPEC); titles exactly as in the personnel list.
const P = {
  epi:  { name: 'Dr. Elena Demo',    title: 'Medic primar epidemiolog' },
  as:   { name: 'As. Maria Exemplu', title: 'Asistent sef igiena' },
  des:  { name: 'Ing. Paul Sample',  title: 'Responsabil deseuri' }
};

// ── Staff pool ───────────────────────────────────────────────────────────
// Stable fictional staff per ward, so the same people attend several sessions (as in a hospital).
// Positions per ward; counts are the pool size, not the ward's real staff.
const FIRST = ['Ioana', 'Elena', 'Mihaela', 'Andreea', 'Cristina', 'Daniela', 'Gabriela', 'Adriana', 'Florina', 'Ramona',
  'Alina', 'Simona', 'Larisa', 'Monica', 'Oana', 'Raluca', 'Corina', 'Valentina', 'Florin', 'Marius', 'Alexandru',
  'Ionut', 'Bogdan', 'Cosmin', 'Radu', 'Victor', 'Sorin', 'Mircea'];
const LAST = ['Exemplu', 'Demo', 'Test', 'Model', 'Proba', 'Fictiv', 'Mostra', 'Sablon', 'Exercitiu', 'Macheta',
  'Schita', 'Tipar', 'Etalon', 'Replica', 'Copie', 'Simulare', 'Prototip', 'Varianta'];
const WARD_STAFF = {   // [position, how many]; the whole care staff who must be trained (303), without TESA
  sec_medgen: [['Medic primar', 4], ['Medic specialist', 4], ['Medic rezident', 3], ['Asistent medical', 22], ['Infirmiera', 10], ['Ingrijitoare', 7]],
  sec_chirg:  [['Medic primar', 3], ['Medic specialist', 4], ['Asistent medical', 18], ['Infirmiera', 8], ['Ingrijitoare', 6]],
  sec_atigen: [['Medic primar', 2], ['Medic specialist', 5], ['Asistent medical', 20], ['Infirmiera', 8], ['Ingrijitoare', 5]],
  sec_neuro:  [['Medic specialist', 4], ['Asistent medical', 13], ['Infirmiera', 7], ['Ingrijitoare', 5]],
  sec_pediat: [['Medic specialist', 4], ['Asistent medical', 12], ['Infirmiera', 5], ['Ingrijitoare', 3]],
  sec_obgyn:  [['Medic specialist', 5], ['Moasa', 9], ['Asistent medical', 8], ['Infirmiera', 5], ['Ingrijitoare', 3]],
  sec_urolog: [['Medic specialist', 3], ['Asistent medical', 9], ['Infirmiera', 4], ['Ingrijitoare', 2]],
  sec_ortop:  [['Medic specialist', 4], ['Asistent medical', 10], ['Infirmiera', 5], ['Ingrijitoare', 2]],
  sec_upu:    [['Medic specialist', 5], ['Asistent medical', 14], ['Brancardier', 6], ['Ingrijitoare', 3]],
  sec_bo:     [['Asistent medical', 12], ['Infirmiera', 4]],
  sec_lab:    [['Biolog', 2], ['Asistent medical', 6]]
};
function buildPool() {
  const rng = C.mkRng(5101);
  const used = new Set();
  const pool = [];
  Object.keys(WARD_STAFF).forEach(sec => {
    WARD_STAFF[sec].forEach(([title, n]) => {
      for (let i = 0; i < n; i++) {
        let name;
        do { name = rng.pick(FIRST) + ' ' + rng.pick(LAST); } while (used.has(name));
        used.add(name);
        pool.push({ name: name, title: title, section: sec });
      }
    });
  });
  return pool;
}

// ── Sessions ─────────────────────────────────────────────────────────────
// [date, topic, section ('' = general), trainers, hours, attendees, audience wards, positions or null,
//  test [max, pass] or null, observations]
const DOC = ['Medic primar', 'Medic specialist', 'Medic rezident'];
const NURSE = ['Asistent medical', 'Moasa'];
const AUX = ['Infirmiera', 'Ingrijitoare', 'Brancardier'];
const ALL_WARDS = Object.keys(WARD_STAFF);
const SESSIONS = {
  2025: [
    ['2025-02-19', 'Definitii de caz si semnalarea IAAM catre CPIAAM', '', [P.epi], 1.5, 18, ALL_WARDS, DOC, [10, 7], 'Adresata medicilor din sectiile cu paturi.'],
    ['2025-03-18', 'Prevenirea pneumoniei asociate ventilatiei mecanice (pachetul de masuri VAP)', 'sec_atigen', [P.epi, P.as], 1.5, 12, ['sec_atigen'], null, [10, 7], ''],
    ['2025-04-16', 'Gestionarea deseurilor medicale — colectare, ambalare, stocare temporara', '', [P.des, P.as], 1, 30, ALL_WARDS, NURSE.concat(AUX), [10, 6], ''],
    ['2025-05-05', 'Ziua mondiala a igienei mainilor — atelier practic cu lampa UV', '', [P.epi, P.as], 1, 32, ALL_WARDS, null, null, 'Atelier fara test; verificarea tehnicii sub lampa UV.'],
    ['2025-06-11', 'Prevenirea infectiilor urinare asociate cateterului (CAUTI)', 'sec_urolog', [P.as], 1, 7, ['sec_urolog'], null, [10, 7], ''],
    ['2025-09-17', 'Utilizarea prudenta a antibioticelor — clasificarea AWaRe', 'sec_medgen', [P.epi], 1.5, 12, ['sec_medgen'], DOC.concat(['Asistent medical']), [10, 7], ''],
    ['2025-10-15', 'Curatenia si dezinfectia: prepararea solutiilor si timpii de contact', '', [P.as], 1, 24, ALL_WARDS, AUX, [10, 7], 'Instruire pentru infirmiere, ingrijitoare si brancardieri, pe schimburi.'],
    ['2025-11-19', 'Precautiuni de transmitere aeriana si prin picaturi — sezonul infectiilor respiratorii', '', [P.epi, P.as], 1, 26, ALL_WARDS, null, [10, 7], ''],
    ['2025-12-10', 'Prevenirea infectiilor asociate cateterului venos central (CLABSI)', 'sec_atigen', [P.epi], 1, 11, ['sec_atigen'], null, [10, 7], '']
  ],
  2026: [
    ['2026-02-17', 'Echipamentul individual de protectie: imbracare si dezbracare corecta', 'sec_atigen', [P.as], 1.5, 13, ['sec_atigen'], null, [10, 7], ''],
    ['2026-03-12', 'Prevenirea infectiilor de situs chirurgical — pregatirea preoperatorie', 'sec_chirg', [P.epi], 1.5, 16, ['sec_chirg', 'sec_bo'], null, [10, 7], 'Participanti din Chirurgie Generala si Bloc Operator.'],
    ['2026-04-15', 'Gestionarea deseurilor medicale — colectare, ambalare, stocare temporara', '', [P.des, P.as], 1, 30, ALL_WARDS, NURSE.concat(AUX), [10, 6], ''],
    ['2026-05-05', 'Ziua mondiala a igienei mainilor — atelier practic cu lampa UV', '', [P.epi, P.as], 1, 34, ALL_WARDS, null, null, 'Atelier fara test; verificarea tehnicii sub lampa UV.'],
    ['2026-06-10', 'Izolarea pacientului colonizat sau infectat cu germeni MDR (MRSA, CRE)', 'sec_atigen', [P.epi], 1.5, 13, ['sec_atigen'], null, [10, 7], ''],
    ['2026-07-14', 'Curatenia si dezinfectia: prepararea solutiilor si timpii de contact', '', [P.as], 1, 24, ALL_WARDS, AUX, [10, 7], 'Instruire pentru infirmiere, ingrijitoare si brancardieri, pe schimburi.'],
    ['2026-09-08', 'Clostridioides difficile — masuri de prevenire si curatenie terminala', 'sec_medgen', [P.epi, P.as], 1, 16, ['sec_medgen'], null, [10, 7], ''],
    ['2026-09-22', 'Expunerea accidentala la produse biologice — conduita imediata si declarare', 'sec_upu', [P.epi], 1, 11, ['sec_upu'], null, [10, 7], '']
  ]
};

// Yearly mandatory training, one session per ward in January-February: most of each ward's staff attends
// (attendance share per year below), the rest are on leave or on another shift.
const WARD_NAME = {};
C.SECTIONS.forEach(s => { WARD_NAME[s.id] = s.name; });
const ANNUAL = { 2025: { start: '2025-01-13', share: [0.84, 0.93] }, 2026: { start: '2026-01-12', share: [0.88, 0.97] } };
function annualSessions(year, pool, rng) {
  const out = [];
  ALL_WARDS.forEach((w, i) => {
    // two wards a week, Monday and Thursday
    const date = C.addDays(ANNUAL[year].start, Math.floor(i / 2) * 7 + (i % 2 ? 3 : 0));
    const size = pool.filter(p => p.section === w).length;
    const share = ANNUAL[year].share[0] + rng.r() * (ANNUAL[year].share[1] - ANNUAL[year].share[0]);
    out.push([date, 'Instruire anuala obligatorie: precautiuni standard, igiena mainilor, semnalarea IAAM — ' + WARD_NAME[w], w,
      i % 2 ? [P.as] : [P.epi, P.as], 2, Math.round(size * share), [w], null, [10, 7],
      'Instruire anuala obligatorie, pe sectie; demonstratie practica cu solutie fluorescenta.']);
  });
  return out;
}

// Planned sessions after DEMO_TODAY: calendar events (future by meaning).
const PLANNED = [
  ['2026-10-14', 'Instruire: precautiuni de transmitere aeriana si prin picaturi — sezonul rece', 'Toate sectiile cu paturi; formatori Dr. Elena Demo si As. Maria Exemplu. Test de evaluare la final.'],
  ['2026-11-18', 'Instruire: utilizarea prudenta a antibioticelor — Ziua europeana a antibioticelor', 'Medicii din sectiile cu paturi; prezentarea consumului de antibiotice pe 2026 (DDD, AWaRe).']
];

function buildSessions(pool) {
  const out = [];
  C.YEARS.forEach(year => {
    const rng = C.mkRng(year === 2025 ? 5125 : 5126);
    const list = annualSessions(year, pool, rng).concat(SESSIONS[year]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
    list.forEach((s, i) => {
      const [date, topic, section, trainers, hours, n, wards, positions, test, obs] = s;
      if (date > C.DEMO_TODAY) throw new Error('training after DEMO_TODAY: ' + date);
      let cand = pool.filter(p => wards.indexOf(p.section) >= 0 && (!positions || positions.indexOf(p.title) >= 0));
      const picked = [];
      while (picked.length < n && cand.length) {
        const k = Math.floor(rng.r() * cand.length);
        picked.push(cand[k]); cand = cand.slice(0, k).concat(cand.slice(k + 1));
      }
      const participants = picked.map(p => {
        const signed = rng.bool(0.96);
        let score = null;
        if (test && signed) {
          const x = rng.r();
          score = x < 0.1 ? rng.int(4, 6) : (x < 0.35 ? rng.int(7, 8) : rng.int(8, 10));
          if (score < test[0] && rng.bool(0.2)) score += 0.5;
        }
        return { name: p.name, title: p.title, signed: signed, score: score };
      });
      out.push({
        id: 'tr_demo_' + year + '_' + C.pad(i + 1),
        year: year,
        date: date,
        topic: topic,
        section: section,
        trainers: trainers.map(t => ({ name: t.name, title: t.title })),
        trainer: trainers.map(t => t.name).join(', '),
        participants: participants,
        duration_hours: hours,
        observations: obs,
        test_max: test ? test[0] : null,
        test_pass: test ? test[1] : null
      });
    });
  });
  return out;
}

function buildPlanned() {
  return PLANNED.map((p, i) => ({
    id: 'tr_demo_evt_2026_' + C.pad(i + 1),
    title: p[1],
    date: p[0],
    date_end: '',
    category: 'training',
    description: p[2],
    notes: ''
  }));
}

module.exports = function build(ctx) {
  const pool = buildPool();
  // the pool is the 2025 population who must be trained (activity.js STAFF_TO_TRAIN)
  const ha25 = (ctx.stores.hospital_activity || []).find(r => r.year === 2025);
  if (ha25 && ha25.staff_to_train !== pool.length) throw new Error('trainings.js: staff pool ' + pool.length + ' <> staff_to_train 2025 ' + ha25.staff_to_train);
  return { stores: { trainings: buildSessions(pool), events: buildPlanned() }, config: {} };
};
