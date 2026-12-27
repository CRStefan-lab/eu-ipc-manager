// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: IPC team registers in store ipc_registry - risk map, reports from the ward IPC responsibles,
// disciplinary proposals. (kind 'amr_alert', the XDR/PDR/C. auris register, comes from the lab module.)
// Store: ipc_registry.
//
// kind 'risc'           saveRiskPoint (autocontrol.js): {kind, year, section, zone, points, level
//                       'inalt'|'mediu'|'scazut', frequency (free text), measures, reviewed_date, notes}.
//                       The Autocontrol "Harta de risc" tab and genRiskMapWord list ALL risk points,
//                       whatever their year, so the map exists once (reviewed in January 2026). The save
//                       writes year:A.year (the toolbar year), here 2026.
// kind 'raport_sectie'  saveIpcReport (documente.js): {kind, year:yearOfDate(date), date, period, section,
//                       reported_by, subject, findings, followup, followup_done, notes:''}. Documents page,
//                       filtered on year. reported_by = the ward's designated IPC responsible (the form
//                       pre-fills it from CFG.sections[].ipc_responsible).
// kind 'sanctiune'      saveSanct (documente.js): {kind, year, date, section, role, finding, proposal,
//                       submitted_to, status 'inaintata'|'aprobata'|'respinsa'|'clasata', result_date, notes}.
//                       Role only, never a name.
const C = require('./common');

// ── Risk map: 14 zones (7 high, 6 medium, 1 low), every structure covered (12 of 12) ────
// No sterilisation or dialysis section is configured: central sterilisation sits with the operating
// theatre (sec_bo); the hospital has no dialysis.
const RISK = [
  ['sec_bo', 'Sali de operatie (2 sali)', 'masa de operatie, lampa scialitica, aparat de anestezie, grile si filtre HEPA ale ventilatiei, chiuveta de spalare chirurgicala', 'inalt', 'lunar; aeromicroflora dupa fiecare interventie la filtre', 'curatenie terminala dupa fiecare interventie si la sfarsitul programului, rotatie biocide, schimb filtre conform plan, control ATP lunar'],
  ['sec_bo', 'Statia centrala de sterilizare', 'zona de spalare-decontaminare, zona de ambalare, autoclave, depozit material steril', 'inalt', 'test biologic zilnic, la prima sarja a fiecarui autoclav; suprafete si material steril lunar', 'separare zone murdar/curat/steril, indicatori chimici pe fiecare sarja, evidenta sarjelor la serviciul de sterilizare'],
  ['sec_atigen', 'Saloane ATI si zona de preparare a medicatiei', 'paturi, monitoare, ventilatoare, pompe de perfuzie, masa de preparare, frigider medicamente', 'inalt', 'lunar', 'dezinfectie suprafete high-touch de 2 ori pe tura, precautii de contact la pacientii colonizati MDR, flacoane multidoza datate la deschidere, control ATP lunar'],
  ['sec_obgyn', 'Sala de nasteri', 'masa ginecologica, masa de reanimare nou-nascut, incubator de transport', 'inalt', 'lunar', 'curatenie terminala dupa fiecare nastere, lenjerie sterila, igiena mainilor la 5 momente'],
  ['sec_obgyn', 'Salon nou-nascuti', 'incubatoare, patuturi, cantar, lampa de fototerapie', 'inalt', 'lunar', 'dezinfectie incubatoare la externare si saptamanal, circuit separat al lenjeriei'],
  ['sec_pediat', 'Oficiu biberoane si bucatarie dietetica', 'biberoane, tetine, suprafete de preparare, frigider lapte', 'inalt', 'lunar', 'sterilizare biberoane si tetine dupa fiecare utilizare, lapte preparat pe portie'],
  ['sec_urolog', 'Sala de endoscopie urologica', 'cistoscop, masa de examinare, statie de dezinfectie endoscoape', 'inalt', 'lunar; endoscop la fiecare 3 luni', 'dezinfectie de nivel inalt dupa fiecare procedura, evidenta ciclurilor de reprocesare'],
  ['sec_chirg', 'Sala de pansamente', 'masa de pansamente, carucior de tratamente, recipiente instrumentar', 'mediu', 'trimestrial', 'pansamente septice la sfarsitul programului, dezinfectie intre pacienti'],
  ['sec_upu', 'Camera de garda si box de reanimare', 'targa, masa de tratamente, defibrilator, aspirator', 'mediu', 'trimestrial', 'dezinfectie intre pacienti, triaj epidemiologic la prezentare, izolare pacienti suspecti'],
  ['sec_lab', 'Laborator microbiologie', 'hota cu flux laminar, zona de insamantare, termostate', 'mediu', 'trimestrial', 'control hota semestrial, decontaminare zilnica a suprafetelor de lucru'],
  ['sec_medgen', 'Saloane Medicina Interna', 'noptiere, bare pat, dozatoare solutie alcoolica, grupuri sanitare', 'mediu', 'trimestrial', 'curatenie zilnica, audit UV trimestrial, izolare in salon separat pentru Clostridioides difficile'],
  ['sec_neuro', 'Saloane Neurologie (pacienti imobilizati)', 'saltele antidecubit, sonde, carucioare de transport', 'mediu', 'trimestrial', 'dezinfectie saltele la externare, ingrijire sonde conform protocol'],
  ['sec_ortop', 'Sala de gipsare si pansamente Ortopedie', 'masa de gipsare, fierastrau oscilant, carucior de pansamente', 'mediu', 'trimestrial', 'curatenie dupa fiecare pacient, pansamentele plagilor operate inaintea celor septice'],
  ['sec_cabint', 'Cabinet consultatii Medicina Interna', 'canapea de examinare, stetoscop, tensiometru', 'scazut', 'semestrial', 'dezinfectie canapea intre pacienti, igiena mainilor']
];

// ── Ward reports: quarterly, 2025 Q1-Q4 and 2026 Q1-Q3, not every ward every quarter ─────
// Handed in during the last ten days of the quarter (no report dated after DEMO_TODAY; Q3 2026 is
// still coming in, so fewer wards have sent it).
// ICU and surgery report every quarter; the others more or less regularly.
const REPORTING = { sec_atigen: 1, sec_chirg: 1, sec_medgen: 0.9, sec_obgyn: 0.9, sec_bo: 0.85, sec_pediat: 0.65, sec_neuro: 0.55, sec_urolog: 0.5, sec_ortop: 0.5, sec_upu: 0.4 };

// [findings, follow-up, applies to (null = any)]
const FINDINGS = [
  ['Doua neconformitati la autocontrolul suprafetelor din sala de tratamente.', 'Curatenie si dezinfectie refacute, recoltare de control dupa 7 zile.', null],
  ['Dozatoare de solutie alcoolica nefunctionale in 2 saloane.', 'Solicitare catre administrativ pentru inlocuire; verificare la 2 saptamani.', null],
  ['Stoc insuficient de manusi de examinare marimea M in a doua luna a trimestrului.', 'Suplimentarea comenzii lunare de manusi.', null],
  ['Recipiente pentru deseuri intepatoare umplute peste 3/4 in doua controale.', 'Reinstruire personal privind colectarea deseurilor intepatoare.', null],
  ['Cateter urinar mentinut peste 7 zile la 2 pacienti, fara indicatie notata in FO.', 'Reevaluare zilnica a indicatiei de sondaj urinar, notata in FO.', ['sec_medgen', 'sec_neuro', 'sec_urolog', 'sec_atigen']],
  ['Pacient cu Clostridioides difficile, izolat in salon separat; precautii de contact respectate.', 'Dezinfectie cu produs sporicid la externare.', ['sec_medgen', 'sec_atigen', 'sec_neuro']],
  ['Temperatura si umiditatea in sala de operatie 2 in afara limitelor intr-o zi.', 'Verificarea instalatiei de ventilatie de catre firma de service.', ['sec_bo']],
  ['Indicator chimic neviratat pe o sarja; sarja reprocesata.', 'Verificare autoclav si reinstruire operator sterilizare.', ['sec_bo']],
  ['Timp de asteptare prelungit in UPU pentru pacientii cu diaree acuta, fara spatiu de izolare.', 'Amenajarea unui box de izolare temporara.', ['sec_upu']],
  ['Profilaxie antibiotica prelungita peste 24 h la 3 pacienti operati.', 'Discutie in raportul de garda; oprirea profilaxiei la 24 h.', ['sec_chirg', 'sec_ortop', 'sec_obgyn']],
  ['Incubator de transport fara evidenta dezinfectiei intr-o zi.', 'Fisa de evidenta a dezinfectiei afisata pe incubator.', ['sec_obgyn', 'sec_pediat']],
  ['Doi pacienti colonizati cu Klebsiella pneumoniae producatoare de carbapenemaza, cohortati.', 'Screening rectal la contacti, precautii de contact.', ['sec_atigen']]
];

function buildRisk() {
  return RISK.map(([section, zone, points, level, frequency, measures], i) => ({
    id: 'reg_demo_risc_' + C.pad(i + 1),
    kind: 'risc',
    year: 2026,
    section: section,
    zone: zone,
    points: points,
    level: level,
    frequency: frequency,
    measures: measures,
    reviewed_date: i < 7 ? '2026-01-15' : '2026-01-22',
    notes: ''
  }));
}

function buildReports() {
  const rng = C.mkRng(7307);
  const out = [];
  const quarters = [];
  C.YEARS.forEach(y => { for (let q = 1; q <= C.quarterOf(C.LAST_MONTH[y]); q++) quarters.push([y, q]); });
  quarters.forEach(([y, q]) => {
    const lastM = q * 3;
    const inProgress = (y === 2026 && q === C.quarterOf(C.LAST_MONTH[2026]));
    Object.keys(REPORTING).forEach(secId => {
      const p = REPORTING[secId] * (inProgress ? 0.6 : 1);
      if (!rng.bool(p)) return;
      const sec = C.SECTIONS.find(s => s.id === secId);
      const endDay = Math.min(C.daysInMonth(y, lastM), inProgress ? C.parts(C.DEMO_TODAY).d : 31);
      const date = C.iso(y, lastM, rng.int(endDay - 9, endDay));
      let findings, followup, followupDone;
      const pool = FINDINGS.filter(f => !f[2] || f[2].indexOf(secId) >= 0);
      if (rng.bool(0.45)) {
        findings = 'Fara neconformitati semnificative. Consum solutie alcoolica pentru maini: ' + rng.int(12, 45) + ' l in trimestru.';
        followup = '';
        followupDone = false;
      } else {
        const f = rng.pick(pool);
        findings = f[0];
        followup = f[1];
        // older follow-ups are closed; the recent ones are partly still open
        followupDone = date < '2026-06-01' ? rng.bool(0.92) : rng.bool(0.35);
      }
      out.push({
        id: 'reg_demo_rap_' + y + '_t' + q + '_' + secId,
        kind: 'raport_sectie',
        year: y,
        date: date,
        period: 'T' + q + ' ' + y,
        section: secId,
        reported_by: sec.ipc_responsible,
        subject: rng.bool(0.25) ? 'Raport trimestrial IPC si autocontrol' : 'Raport trimestrial IPC',
        findings: findings,
        followup: followup,
        followup_done: followupDone,
        notes: ''
      });
    });
  });
  return out;
}

function buildSanctions() {
  return [
    { id: 'reg_demo_sanct_2025_01', kind: 'sanctiune', year: 2025, date: '2025-03-18', section: 'sec_medgen', role: 'infirmiera',
      finding: 'Nerespectarea repetata a circuitului deseurilor infectioase (deseuri intepatoare in sacul galben), constatata la 3 controale consecutive, dupa reinstruire.',
      proposal: 'Reinstruire individuala si avertisment scris', submitted_to: 'Director medical', status: 'aprobata', result_date: '2025-03-27', notes: '' },
    { id: 'reg_demo_sanct_2025_02', kind: 'sanctiune', year: 2025, date: '2025-10-09', section: 'sec_chirg', role: 'asistent medical',
      finding: 'Igiena mainilor neefectuata intre pacienti la auditul observational (0 din 6 oportunitati), la 30 de zile dupa reinstruire.',
      proposal: 'Avertisment scris si reevaluare la 30 de zile', submitted_to: 'Manager', status: 'respinsa', result_date: '2025-10-20',
      notes: 'Conducerea a dispus doar reinstruire si reevaluare; reevaluarea din noiembrie a fost conforma.' },
    { id: 'reg_demo_sanct_2026_01', kind: 'sanctiune', year: 2026, date: '2026-09-17', section: 'sec_atigen', role: 'brancardier',
      finding: 'Intrare in salonul de izolare fara halat si manusi, in timpul precautiilor de contact, constatata de doua ori in aceeasi saptamana.',
      proposal: 'Reinstruire privind precautiile de contact si avertisment scris', submitted_to: 'Director medical', status: 'inaintata', result_date: '', notes: '' }
  ];
}

module.exports = function build(ctx) {
  return { stores: { ipc_registry: [].concat(buildRisk(), buildReports(), buildSanctions()) }, config: {} };
};
