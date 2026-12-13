// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: medical waste (Deseuri), 2025 and 2026 (months up to DEMO_TODAY). Store: deseuri.
//
// Shape of sDes() in src/js/deseuri.js: one record per year and month,
//   {id, year, month, <waste-code id>: kg, ..., om_zile}
// The kg sit under the waste-code ID (rec[w.id]), not under the code. The demo config sets no
// waste_codes, so the edition's own list applies; its ids are the same in both editions
// (config.js): w01 18 01 01, w02 18 01 02, w03 18 01 03*, w04 18 01 04, w05 18 01 06*, w06 18 01 07,
// w07 18 01 08*, w08 18 01 09, w09 18 01 10* (inactive by default, left out), w10 20 01 01,
// w11 20 01 08, w12 20 03 01.
// om_zile is a legacy field (patient-days moved to Statistici Spital in v12.35): sDes writes 0, the
// app reads it only when Statistici Spital is empty and in the AI export, so it carries the same
// hospital total as hospital_activity.
//
// Amounts follow the month's patient-days (~5,000 a month for 183 beds). Targets: 18 01 about
// 0.45 kg per patient-day, of which 18 01 03* about 78 %; all codes together about 1.4 kg per
// patient-day, under the 1.5 threshold of analyzeDeseuri. 2025 has slightly more infectious waste
// (0.38 vs 0.36 kg per patient-day): better segregation after the waste training.
const C = require('./common');

// kg per patient-day [2025, 2026] and spread (+/- share); null = fixed monthly amount below
const PER_PD = {
  w01: [0.032, 0.032, 0.12, 1],   // 18 01 01 sharps
  w02: [0.017, 0.017, 0.20, 1],   // 18 01 02 anatomical (surgery, orthopaedics, placentas)
  w03: [0.38,  0.36,  0.08, 0],   // 18 01 03* infectious
  w04: [0.042, 0.045, 0.15, 0],   // 18 01 04 non-infectious
  w05: [0.0028, 0.0028, 0.30, 1], // 18 01 06* hazardous chemicals (laboratory, formalin)
  w11: [0.14,  0.14,  0.08, 0],   // 20 01 08 kitchen biodegradable
  w12: [0.68,  0.68,  0.06, 0]    // 20 03 01 mixed municipal
};
const QUARTER_END = [3, 6, 9, 12];

module.exports = function build(ctx) {
  const ha = (ctx.stores && ctx.stores.hospital_activity) || [];
  const out = [];
  C.YEARS.forEach(year => {
    const rng = C.mkRng(year === 2025 ? 7125 : 7126);
    const act = ha.find(r => r.year === year);
    if (!act) throw new Error('waste: hospital_activity ' + year + ' missing (build activity first)');
    C.months(year).forEach(m => {
      const pd = act.months[m - 1] && act.months[m - 1].omzile;
      if (!pd) throw new Error('waste: no patient-days for ' + year + '-' + m);
      const rec = { id: 'des_demo_' + year + '_' + C.pad(m), year: year, month: m };
      const yi = year === 2025 ? 0 : 1;
      ['w01', 'w02', 'w03', 'w04', 'w05'].forEach(k => {
        const [a, b, spread, dec] = PER_PD[k];
        const v = pd * [a, b][yi] * (1 + (rng.r() - 0.5) * 2 * spread);
        rec[k] = dec ? Math.round(v * 10) / 10 : Math.round(v);
      });
      rec.w06 = QUARTER_END.indexOf(m) >= 0 ? rng.int(4, 8) : 0;                          // 18 01 07
      rec.w07 = Math.round((0.8 + rng.r() * 2.2) * 10) / 10;                               // 18 01 08* (no oncology ward)
      rec.w08 = QUARTER_END.indexOf(m) >= 0 ? rng.int(18, 32) : rng.int(4, 10);            // 18 01 09 (quarterly pharmacy expiry check)
      rec.w10 = rng.int(380, 500);                                                         // 20 01 01 paper and cardboard
      ['w11', 'w12'].forEach(k => {
        const [a, b, spread] = PER_PD[k];
        rec[k] = Math.round(pd * [a, b][yi] * (1 + (rng.r() - 0.5) * 2 * spread));
      });
      rec.om_zile = pd;
      out.push(rec);
    });
  });
  return { stores: { deseuri: out }, config: {} };
};
