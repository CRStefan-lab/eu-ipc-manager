// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: point prevalence survey (PPS), manual entry per ward, 2025 and 2026.
// Store: pps.
//
// Shape: savePPS() in src/js/pps.js - {year, section, date_pps, patients, patients_au, iaam_found,
// prescriptions, documented, notes}, counts as numbers. Plus one {year, type:'study_meta', study_date,
// coordinator, study_notes} per year (savePPSMeta). Manual rows carry NO `_fromIR` and NO `type`:
// the Word export counts as manual only rows without `_fromIR`, and deleting an .mdb import (or a new
// one) deletes every `_fromIR` row. The .mdb path (type 'pps_ir') is not simulated.
//
// iaam_found = patients with a HAI on the survey day (same meaning as the .mdb aggregates, pps.js
// _ppsAggregatesFromIR). The page computes AU% = patients_au/patients, HAI% = iaam_found/patients and
// documented indication = documented/prescriptions (green at >=80%).
//
// Patients surveyed = the ward's average census in May, from hospital_activity (patient-days / 31),
// so the survey agrees with Statistici Spital. Resulting rounds:
//   2025-05-14: HAI ~6.7 %, AU ~40 %, documented indication ~74 % (below 80 %, red)
//   2026-05-13: HAI ~5.3 %, AU ~34 %, documented indication ~82 % (green)
// so the multi-year PPS table (shown from 2 years on) reads as an improvement.
//
// coordinator stays '': the page builds that dropdown from CFG.people, which the app never defines
// (the staff list is CFG.personnel), so a saved name would not show and the next edit of the date
// or notes would overwrite it with '' (pps.js rPPS / savePPSMeta, present since CPIAAM v14.0).
const C = require('./common');

const ROUNDS = {
  2025: {
    date: '2025-05-14',
    notes: 'Studiu PPS ECDC (protocol v6.1), toate sectiile cu paturi. Echipa: CPIAAM + cate un medic din fiecare sectie.',
    // [patients_au, iaam_found, prescriptions, documented, fallback patients, frequent antibiotics]
    rows: {
      sec_medgen: [13, 2, 18, 13, 35, 'Ceftriaxona, amoxicilina/clavulanat, levofloxacina'],
      sec_chirg:  [13, 2, 19, 14, 26, 'Cefazolina (profilaxie prelungita), metronidazol, ceftriaxona'],
      sec_atigen: [7, 3, 12, 9, 9, 'Meropenem, piperacilina/tazobactam, vancomicina'],
      sec_neuro:  [6, 1, 7, 5, 23, 'Amoxicilina/clavulanat, ceftriaxona'],
      sec_pediat: [7, 1, 8, 6, 18, 'Amoxicilina, cefuroxima, azitromicina'],
      sec_obgyn:  [7, 0, 8, 6, 23, 'Cefazolina, metronidazol'],
      sec_urolog: [6, 1, 8, 6, 13, 'Ciprofloxacina, ceftriaxona'],
      sec_ortop:  [6, 1, 7, 5, 17, 'Cefazolina (profilaxie prelungita peste 24 h)']
    }
  },
  2026: {
    date: '2026-05-13',
    notes: 'Studiu PPS ECDC (protocol v6.1), toate sectiile cu paturi. Profilaxia chirurgicala limitata la 24 h dupa auditul din 2025.',
    rows: {
      sec_medgen: [12, 2, 16, 13, 37, 'Ceftriaxona, amoxicilina/clavulanat, claritromicina'],
      sec_chirg:  [12, 2, 17, 14, 28, 'Cefazolina (profilaxie), metronidazol, ceftriaxona'],
      sec_atigen: [6, 3, 11, 10, 9, 'Meropenem, piperacilina/tazobactam, vancomicina'],
      sec_neuro:  [5, 1, 6, 5, 24, 'Amoxicilina/clavulanat'],
      sec_pediat: [5, 0, 6, 5, 17, 'Amoxicilina, cefuroxima'],
      sec_obgyn:  [6, 0, 7, 5, 22, 'Cefazolina, metronidazol'],
      sec_urolog: [6, 1, 8, 7, 15, 'Ciprofloxacina, ceftriaxona'],
      sec_ortop:  [5, 0, 6, 4, 17, 'Cefazolina']
    }
  }
};

// average census of the ward in the survey month (Statistici Spital), or the fallback
function census(ctx, year, month, secId, fallback) {
  const ha = ((ctx && ctx.stores && ctx.stores.hospital_activity) || []).find(h => h.year === year);
  const mo = ha && ha.months[month - 1];
  const sd = mo && (mo.sections || []).find(x => x.section_id === secId);
  return sd && sd.omzile ? Math.round(sd.omzile / C.daysInMonth(year, month)) : fallback;
}

module.exports = function build(ctx) {
  const pps = [];
  C.YEARS.forEach(year => {
    const R = ROUNDS[year];
    const month = C.parts(R.date).m;
    C.BEDDED.forEach(s => {
      const [au, hai, rx, doc, fb, notes] = R.rows[s.id];
      const patients = census(ctx, year, month, s.id, fb);
      if (au > patients || hai > patients || rx < au || doc > rx) throw new Error('PPS counts inconsistent for ' + s.id + ' ' + year);
      pps.push({
        id: 'pps_demo_' + year + '_' + s.id,
        year: year,
        section: s.id,
        date_pps: R.date,
        patients: patients,
        patients_au: au,
        iaam_found: hai,
        prescriptions: rx,
        documented: doc,
        notes: notes
      });
    });
    pps.push({ id: 'pps_demo_' + year + '_meta', year: year, type: 'study_meta', study_date: R.date, coordinator: '', study_notes: R.notes });
  });
  return { stores: { pps: pps }, config: {} };
};
