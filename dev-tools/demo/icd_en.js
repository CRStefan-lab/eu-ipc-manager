// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo (English only, 0.36 / C14): the fields that the European edition's CDI register (icd.js, ECDC CDI surveillance protocol v2.4)
// reads and the Romanian edition does not. Runs AFTER the English translation pass (generate_demo_data.js --en), like pps_ir.js;
// the Romanian demo (demo_data.json) stays the regression baseline and is not touched.
//
// prev_stay_12w (D4) — „Overnight stay in a healthcare facility in the 12 weeks before onset”, saved as the app's keys nu / da /
// necunoscut. Without a discharge date, the protocol makes a case community-associated only when there was NO such stay; a record
// without the field stays unclassified (null). Set where the case story says it:
//   - no hospital stay in the last year (notes)                         -> nu   (community-associated)
//   - a discharge date is recorded (a stay with an overnight stay)      -> da   (the date decides; no conflict with the answer)
// Cases with onset in hospital on day 3 or later are healthcare-associated whatever the answer, so the field stays empty there,
// as a user would leave it; the external-laboratory case without an onset place stays unclassified.
//
// prev_episode_onset (D5, D6) — the European edition judges a recurrence only from the onset of the previous episode (ECDC Form C:
// more than 2 and less than 8 weeks); the end of the previous episode (the Romanian rule) is kept but not read. icd_demo_2026_05 is
// the recurrence of icd_demo_2026_04 (onset 02.05.2026), 41 days later; without this field it would not count as a recurrence.
const SET = {
  icd_demo_2025_03: { prev_stay_12w: 'nu' },
  icd_demo_2025_05: { prev_stay_12w: 'da' },
  icd_demo_2026_03: { prev_stay_12w: 'nu' },
  icd_demo_2026_05: { prev_stay_12w: 'da', prev_episode_onset: '2026-05-02' },
  icd_demo_2026_06: { prev_stay_12w: 'da' },
  icd_demo_2026_09: { prev_stay_12w: 'da' }
};
module.exports = function (data) {
  const recs = data.stores.icd_cases, byId = {};
  recs.forEach(r => { byId[r.id] = r; });
  const done = [];
  Object.keys(SET).forEach(id => {
    const r = byId[id];
    if (!r || r.kind !== 'case') throw new Error('icd_en: case ' + id + ' not found in icd_cases');
    // the previous episode must be the demo case it refers to (same onset date), so the two records stay consistent
    if (SET[id].prev_episode_onset && !recs.some(x => x.kind === 'case' && x.id !== id && x.date_onset === SET[id].prev_episode_onset))
      throw new Error('icd_en: ' + id + ' previous onset ' + SET[id].prev_episode_onset + ' matches no demo case');
    Object.keys(SET[id]).forEach(k => {
      if (r[k] !== undefined && r[k] !== '') throw new Error('icd_en: ' + id + '.' + k + ' already set by the Romanian module');
      r[k] = SET[id][k]; done.push(id + '.' + k + '=' + SET[id][k]);
    });
  });
  return { report: { set: done } };
};
