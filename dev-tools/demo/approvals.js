// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: restricted antibiotics and the approval register, 2025 and 2026.
// Config key: atb_restricted. Store: atb_approvals.
//
// config.atb_restricted: [{atc, name, approver}] as addRestrictedAtb (config_page.js) writes it,
// name = atbName(atc) (the name in src/js/data_atb.js). The list: the carbapenems used in the demo
// (meropenem, ertapenem) plus the two Reserve antibiotics used in the ICU (colistin, linezolid).
// Every Reserve antibiotic consumed is on the list, so the Consum ATB panel shows no "Reserve
// consumed without approval" warning. Vancomycin is left out: it is Watch, most Romanian hospitals
// do not restrict it, and it would add ~100 approvals a year (~27 a month in all).
//
// atb_approvals: saveAtbApproval (consum_atb.js) - {year:yearOfDate(date), date, fo, atc,
// atb_name:atbName(atc), section, requested_by, approved_by, decision 'avizat'|'respins',
// duration_days (number, or null when left empty), indication, notes}.
// Derived from the consumption records (ctx.stores.atb_consum, one per ward, month and antibiotic):
// approvals = max(1, round(DDD of the record / DDD of a typical course)), so every restricted
// antibiotic consumed in a year has approvals and the panel shows no red warning. About 5% of the
// requests are rejected (decision 'respins', no duration, reason in notes).
// fo = the patient's admission number: the hospital's cumulative admissions (hospital_activity
// internati) up to the admission day, a few days before the approval.
const C = require('./common');
const { ATB_REF } = require('./activity');

const APPROVER = 'Medic infectionist';
const APPROVED_BY = 'Dr. Sorin Exemplu';

// typical course: DDD per course (1 DDD a day at the usual dose) and the durations approved
const COURSE = {
  J01DH02: { ddd: 8, days: [7, 7, 8, 8, 10, 10] },
  J01DH03: { ddd: 6, days: [5, 6, 7] },
  J01XB01: { ddd: 12, days: [10, 14, 14] },
  J01XX08: { ddd: 10, days: [10, 10, 14] }
};
const RESTRICTED = Object.keys(COURSE);

const DOCTORS = {
  sec_atigen: ['Dr. Mihai Proba', 'Dr. Laura Sablon', 'Dr. Petru Test'],
  sec_chirg:  ['Dr. Victor Exemplu', 'Dr. Dan Model'],
  sec_medgen: ['Dr. Ioana Test', 'Dr. Radu Demo'],
  sec_urolog: ['Dr. Cosmin Proba'],
  sec_neuro:  ['Dr. Alina Model'],
  sec_ortop:  ['Dr. Florin Sablon'],
  sec_obgyn:  ['Dr. Simona Exemplu'],
  sec_pediat: ['Dr. Oana Proba']
};

const INDICATIONS = {
  J01DH02: {
    sec_atigen: ['Soc septic cu punct de plecare pulmonar', 'Pneumonie asociata ventilatiei cu Klebsiella pneumoniae ESBL', 'Peritonita postoperatorie, reinterventie', 'Sepsis cu Pseudomonas aeruginosa rezistent la ceftazidima', 'Bacteriemie cu Enterobacter cloacae rezistent la cefalosporine'],
    sec_chirg:  ['Peritonita secundara postoperatorie', 'Infectie profunda de plaga cu Escherichia coli ESBL'],
    sec_medgen: ['Pielonefrita cu Escherichia coli ESBL', 'Pneumonie nosocomiala, esec terapeutic la ceftriaxona']
  },
  J01DH03: { any: ['Infectie urinara complicata cu Escherichia coli ESBL', 'Pielonefrita postprocedurala cu Klebsiella pneumoniae ESBL'] },
  J01XB01: { any: ['Pneumonie asociata ventilatiei cu Acinetobacter baumannii rezistent la carbapeneme', 'Bacteriemie cu Klebsiella pneumoniae rezistenta la carbapeneme'] },
  J01XX08: { any: ['Pneumonie cu MRSA, insuficienta renala (evitare vancomicina)', 'Infectie de plaga cu MRSA dupa esec la vancomicina'] }
};
const REJECTS = [
  'Respins: antibiograma arata sensibilitate la cefalosporine; recomandata de-escaladare.',
  'Respins: fara documentare microbiologica; recomandata recoltarea hemoculturilor si reevaluare la 48 h.',
  'Respins: indicatie de colonizare, nu de infectie; nu se recomanda tratament.'
];

// cumulative admissions of the year up to a day (fo numbers run from 1 each year; a year without
// hospital_activity, e.g. a December 2024 admission, uses ~790 admissions a month)
function foNumber(ctx, rng, dateIso) {
  const p = C.parts(dateIso);
  const ha = ((ctx.stores && ctx.stores.hospital_activity) || []).find(h => h.year === p.y);
  const adm = m => (ha && ha.months[m - 1] && ha.months[m - 1].internati) || 790;
  let before = 0;
  for (let m = 1; m < p.m; m++) before += adm(m);
  const cur = adm(p.m);
  return String(Math.max(1, Math.round(before + cur * (p.d - 1) / C.daysInMonth(p.y, p.m)) + rng.int(-6, 6)));
}

module.exports = function build(ctx) {
  const rng = C.mkRng(5503);
  const consum = ((ctx && ctx.stores && ctx.stores.atb_consum) || [])
    .filter(r => RESTRICTED.indexOf(r.atc) >= 0)
    .slice().sort((a, b) => (a.year - b.year) || (a.month - b.month) || a.section.localeCompare(b.section) || a.atc.localeCompare(b.atc));
  const out = [];
  consum.forEach(r => {
    const ref = ATB_REF[r.atc];
    // 1.0 D3: colistina in MU (quantity_mu, DDD 9 MU). Numarul de avizari se ia pe granulatia de pana la 1.0 (0,1 g la 0,3 g / DDD), ca demo-ul sa-si
    // pastreze avizarile: pe MU exact, aprilie 2026 trece de 2,5 cure (29,9 fata de 30,0 DDD) si sirul aleator comun ar redesena alte 91 de avizari.
    const ddd = r.quantity_mu != null ? Math.round(r.quantity_mu / ref.ddd * 0.3 * 10) / 10 / 0.3 : r.quantity_g / ref.ddd;
    const n = Math.max(1, Math.round(ddd / COURSE[r.atc].ddd));
    const docs = DOCTORS[r.section] || ['Dr. Radu Demo'];
    const ind = INDICATIONS[r.atc][r.section] || INDICATIONS[r.atc].any || INDICATIONS[r.atc].sec_atigen;
    const dates = [];
    for (let k = 0; k < n; k++) dates.push(C.dayIn(rng, r.year, r.month));
    dates.sort();
    dates.forEach((date, k) => {
      const rejected = rng.bool(0.05);
      const admitted = C.addDays(date, -rng.int(r.section === 'sec_atigen' ? 2 : 1, r.section === 'sec_atigen' ? 12 : 6));
      out.push({
        id: 'avz_demo_' + r.year + '_' + C.pad(r.month) + '_' + r.section + '_' + r.atc + '_' + (k + 1),
        year: r.year,
        date: date,
        fo: foNumber(ctx, rng, admitted),
        atc: r.atc,
        atb_name: ref.n,
        section: r.section,
        requested_by: rng.pick(docs),
        approved_by: APPROVED_BY,
        decision: rejected ? 'respins' : 'avizat',
        duration_days: rejected ? null : rng.pick(COURSE[r.atc].days),
        indication: rng.pick(ind),
        notes: rejected ? rng.pick(REJECTS) : ''
      });
    });
  });
  out.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const atb_restricted = RESTRICTED.map(atc => ({ atc: atc, name: ATB_REF[atc].n, approver: APPROVER }));
  return { stores: { atb_approvals: out }, config: { atb_restricted: atb_restricted } };
};
