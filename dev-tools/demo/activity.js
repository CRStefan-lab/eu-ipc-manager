// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: hospital activity (Statistici Spital) and antibiotic consumption, 2025 and 2026.
// Stores: hospital_activity, atb_consum.
const fs = require('fs');
const path = require('path');
const C = require('./common');

// ── hospital_activity ────────────────────────────────────────────────────
// Shape: statistici.js (_emptyHAMonths, saveHA). One record per year, id 'ha_'+year, 12 months.
// Totals are the sums of the wards (a real hospital's totals are); months after DEMO_TODAY stay empty.
// internati: hospital-level admissions (MRSA attack rate per 100 admissions). device_days: hospital
// totals per month under the ids of the default CFG.device_day_types (dd_urinar, dd_cvc, dd_ventil;
// obiective.js hard-codes them), derived from ward patient-days x device utilisation.
const DEVICE_USE = {           // share of ward patient-days with the device
  sec_atigen: { dd_urinar: 0.85, dd_cvc: 0.65, dd_ventil: 0.45 },
  sec_urolog: { dd_urinar: 0.35, dd_cvc: 0.01 },
  sec_chirg:  { dd_urinar: 0.15, dd_cvc: 0.04 },
  sec_neuro:  { dd_urinar: 0.15, dd_cvc: 0.01 },
  sec_medgen: { dd_urinar: 0.12, dd_cvc: 0.02 },
  sec_ortop:  { dd_urinar: 0.08 },
  sec_obgyn:  { dd_urinar: 0.04 },
  sec_pediat: { dd_urinar: 0.01, dd_cvc: 0.01 }
};
// Staff who must be trained each year (Instruire page, v0.5): the care staff without TESA. 2025 = the staff
// pool of trainings.js (303); 2026 has 6 new hires who are not in that pool.
const STAFF_TO_TRAIN = { 2025: 303, 2026: 309 };
function emptyMonth() { return { omzile: null, externati: null, internati: null, paturi_medii: null, device_days: {}, sections: [] }; }

function buildActivity() {
  const out = [];
  C.YEARS.forEach(year => {
    const rng = C.mkRng(year === 2025 ? 1125 : 1126);
    const monthsArr = [];
    for (let m = 1; m <= 12; m++) {
      if (m > C.LAST_MONTH[year]) { monthsArr.push(emptyMonth()); continue; }
      const days = C.daysInMonth(year, m);
      const sections = [];
      const dd = { dd_urinar: 0, dd_cvc: 0, dd_ventil: 0 };
      C.BEDDED.forEach(s => {
        // occupancy 82-97%; length of stay 5-9 days depending on the ward
        const omzile = Math.round(s.beds * days * (0.82 + rng.r() * 0.15));
        const alos = { sec_atigen: 9, sec_medgen: 7.5, sec_neuro: 8, sec_chirg: 6, sec_ortop: 7, sec_urolog: 5, sec_obgyn: 4.5, sec_pediat: 5 }[s.id];
        const externati = Math.round(omzile / (alos * (0.9 + rng.r() * 0.2)));
        sections.push({ section_id: s.id, omzile: omzile, externati: externati });
        const use = DEVICE_USE[s.id] || {};
        Object.keys(use).forEach(k => { dd[k] += omzile * use[k] * (0.9 + rng.r() * 0.2); });
      });
      // outpatient consultations for the configured cabinet (statistici.js reads {section_id, consultatii})
      sections.push({ section_id: 'sec_cabint', consultatii: rng.int(380, 520) });
      const bedSecs = sections.filter(x => x.omzile != null);
      const omzile = bedSecs.reduce((t, x) => t + x.omzile, 0);
      const externati = bedSecs.reduce((t, x) => t + x.externati, 0);
      monthsArr.push({
        omzile: omzile,
        externati: externati,
        internati: Math.round(externati * (0.98 + rng.r() * 0.04)),
        paturi_medii: C.BEDDED.reduce((t, s) => t + s.beds, 0),
        ambul_total: rng.int(2600, 4200),
        device_days: { dd_urinar: Math.round(dd.dd_urinar), dd_cvc: Math.round(dd.dd_cvc), dd_ventil: Math.round(dd.dd_ventil) },
        sections: sections
      });
    }
    out.push({ id: 'ha_' + year, year: year, months: monthsArr, staff_to_train: STAFF_TO_TRAIN[year] });
  });
  return out;
}

// ── atb_consum ───────────────────────────────────────────────────────────
// Same fields as saveConsumATB() in src/js/consum_atb.js: DDD and AWaRe are NOT stored, the app
// derives them from ATC + grams (calcDDD, atbAWaRe). Each ward has its own profile:
// [ATC, share of months with use, DDD per month min, max, route]. Grams = DDD x the app's DDD in
// grams, read from src/js/data_atb.js, so names and DDD always match the app. Ward rates in
// DDD/100 patient-days: ICU ~150, surgery and urology ~70, internal medicine ~60, orthopaedics
// ~50, obstetrics and paediatrics ~40, neurology ~25; AWaRe about 56% Access, 44% Watch, under 1%
// Reserve (colistin, linezolid, ICU only). 2025 is about 6% higher, so the trend reads as a fall.
const ATB_REF = {};
fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'js', 'data_atb.js'), 'utf8')
  // 1.0 D3: intrarile pot avea campuri intre ddd si aw (dddRoute {…}, unit 'MU' — 1.0 D1, D3); pana la D1 regex-ul cerea {a,n,ddd,aw} exact, deci
// codurile cu dddRoute nu mai intrau si generatorul se oprea („is not in src/js/data_atb.js”). `unit` = unitatea cantitatii (MU la colistina).
  .replace(/\{a:'([A-Z0-9]+)',n:'([^']+)',ddd:([\d.]+)((?:,[a-zA-Z]+:(?:\{[^}]*\}|'[^']*'|[\d.]+))*),aw:'([AWRX])'[^}]*\}/g, (m, a, n, ddd, extra, aw) => {
    const u = /unit:'(\w+)'/.exec(extra || ''); ATB_REF[a] = { n: n, ddd: +ddd, aw: aw, unit: u ? u[1] : 'g' }; });

const ATB_PROFILES = {
  sec_medgen: [
    ['J01CR02', 0.95, 220, 325, 'IV/PO'],  ['J01DD04', 0.95, 170, 275, 'IV'],
    ['J01MA02', 0.8, 50, 105, 'IV/PO'],    ['J01MA12', 0.6, 40, 80, 'IV/PO'],
    ['J01FA09', 0.6, 40, 80, 'PO'],        ['J01AA02', 0.5, 25, 65, 'PO'],
    ['J01XD01', 0.5, 25, 50, 'IV'],        ['J01EE01', 0.4, 20, 45, 'PO'],
    ['J01DH02', 0.4, 13, 40, 'IV'],        ['J01XA01', 0.3, 10, 25, 'IV']
  ],
  sec_chirg: [
    ['J01DB04', 0.95, 150, 245, 'IV'],     ['J01CR02', 0.9, 125, 195, 'IV/PO'],
    ['J01XD01', 0.9, 75, 135, 'IV'],       ['J01DD04', 0.9, 100, 170, 'IV'],
    ['J01MA02', 0.6, 35, 75, 'IV/PO'],     ['J01CR05', 0.5, 25, 60, 'IV'],
    ['J01GB03', 0.4, 18, 45, 'IV'],        ['J01DH02', 0.3, 12, 30, 'IV']
  ],
  sec_atigen: [
    ['J01DH02', 0.95, 85, 155, 'IV'],      ['J01CR05', 0.9, 70, 125, 'IV'],
    ['J01XA01', 0.85, 40, 85, 'IV'],       ['J01DD04', 0.8, 40, 85, 'IV'],
    ['J01CR02', 0.6, 30, 55, 'IV'],        ['J01GB06', 0.6, 20, 50, 'IV'],
    ['J01XD01', 0.5, 20, 40, 'IV'],        ['J01MA12', 0.4, 14, 35, 'IV'],
    ['J01XB01', 0.4, 11, 30, 'IV'],        ['J01XX08', 0.35, 8, 20, 'IV']
  ],
  sec_neuro: [
    ['J01CR02', 0.9, 75, 135, 'IV/PO'],    ['J01DD04', 0.8, 45, 90, 'IV'],
    ['J01MA02', 0.5, 20, 45, 'PO'],        ['J01EE01', 0.4, 15, 30, 'PO']
  ],
  sec_pediat: [
    ['J01CA04', 0.95, 65, 115, 'PO'],      ['J01CR02', 0.9, 50, 90, 'IV/PO'],
    ['J01DD04', 0.8, 40, 80, 'IV'],        ['J01DC02', 0.6, 20, 45, 'IV/PO'],
    ['J01FA10', 0.6, 13, 30, 'PO'],        ['J01GB03', 0.4, 6, 20, 'IV']
  ],
  sec_obgyn: [
    ['J01DB04', 0.95, 105, 170, 'IV'],     ['J01CR02', 0.8, 50, 105, 'IV/PO'],
    ['J01XD01', 0.7, 30, 65, 'IV/PO'],     ['J01CA01', 0.5, 25, 50, 'IV'],
    ['J01DD04', 0.5, 20, 45, 'IV'],        ['J01GB03', 0.4, 13, 25, 'IV'],
    ['J01FF01', 0.3, 13, 25, 'IV']
  ],
  sec_urolog: [
    ['J01MA02', 0.95, 80, 145, 'IV/PO'],   ['J01DD04', 0.9, 65, 120, 'IV'],
    ['J01CR02', 0.7, 40, 80, 'IV/PO'],     ['J01EE01', 0.5, 20, 40, 'PO'],
    ['J01GB06', 0.4, 13, 35, 'IV'],        ['J01DH03', 0.3, 11, 25, 'IV']
  ],
  sec_ortop: [
    ['J01DB04', 0.95, 170, 265, 'IV'],     ['J01CR02', 0.6, 40, 80, 'IV/PO'],
    ['J01FF01', 0.4, 16, 40, 'IV/PO'],     ['J01MA02', 0.3, 16, 40, 'PO'],
    ['J01XA01', 0.3, 12, 30, 'IV']
  ]
};

function buildConsumption() {
  const out = [];
  C.YEARS.forEach(year => {
    const rng = C.mkRng(year === 2025 ? 2025 : 2026);
    const scale = year === 2025 ? 1.06 : 1;
    C.months(year).forEach(m => {
      Object.keys(ATB_PROFILES).forEach(sec => {
        ATB_PROFILES[sec].forEach(([atc, share, dMin, dMax, route]) => {
          const ref = ATB_REF[atc];
          if (!ref) throw new Error('ATC ' + atc + ' is not in src/js/data_atb.js');
          if (rng.r() >= share) return;
          const g = (dMin + rng.r() * (dMax - dMin)) * ref.ddd * scale;
          out.push({
            id: 'atb_demo_' + year + '_' + m + '_' + sec + '_' + atc, year: year, month: m,
            section: sec,
            atc: atc,
            atb_name: ref.n,
            route: route === 'IV/PO' ? (rng.r() < 0.6 ? 'IV' : 'PO') : route,
            // 1.0 D3: la colistina (unit MU, DDD 9 MU) cantitatea e in milioane de unitati, in quantity_mu; aceeasi formula (zile de tratament x DDD)
            [ref.unit === 'MU' ? 'quantity_mu' : 'quantity_g']: g >= 100 ? Math.round(g) : Math.round(g * 10) / 10,
            doctor: '',
            notes: ''
          });
        });
      });
    });
  });
  return out;
}

module.exports = function build(ctx) {
  return { stores: { hospital_activity: buildActivity(), atb_consum: buildConsumption() }, config: {} };
};
module.exports.ATB_REF = ATB_REF;
