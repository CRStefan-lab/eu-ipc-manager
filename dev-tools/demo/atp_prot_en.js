// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo (English only, 0.37 / D5): rapid protein tests (colorimetric, e.g. Pro-Check), in the same `atp` store as the ATP samples,
// told apart by test_type (CPIAAM 14.15–14.19, ported in 0.37). Runs AFTER the English translation pass (generate_demo_data.js --en),
// like pps_ir.js and icd_en.js; the Romanian demo (demo_data.json) stays the regression baseline and is not touched.
//
// The fields are exactly those written by the save function (_collectAtpRec, atp.js): year, date, test_type 'protein', section,
// reg_number, location, notes, probe_type (a sample type from the microbiological list, Settings → Sample types), protein_result and
// protein_repeat ('clean' | 'caution' | 'fail' | null), kit_lot, and (0.37 D, European edition) kit_reading, the step read on the kit
// (the demo kit scale below: ✓ = no detectable protein, ! = trace, XX = protein detected), recorded on some tests only. No rlu_value / rlu_repeat and no surface_type: a protein test has
// neither. The sample types must be ones the app offers for a protein test (atpProtProbeTypes): the exclusion expression is read from
// src/js/atp.js, so a type the dialog would not offer stops the generator.
//
// The story: the IPC team started the tests in the operating theatre, ICU and the kitchen-adjacent areas in 2025 and extended them in
// 2026; „caution” results are re-cleaned and retested (a retest is recorded where the team did it), one „protein present” on an
// instrument tray in 2026 was retested as „caution”. Ids from content (q_demo_prot_<year>_<nn>), nothing after DEMO_TODAY.
const fs = require('fs'), path = require('path');
const C = require('./common');
const TESTS = [
  // year, date, section, sample type, result, retest, kit lot, location, notes
  [2025, '2025-03-12', 'sec_bo', 'probe_suprafete', 'clean', null, 'PC-2503', 'Operating room 1, instrument table', ''],
  [2025, '2025-03-12', 'sec_bo', 'probe_ster_instrumentar', 'clean', null, 'PC-2503', 'Instrument tray, set 4', ''],
  [2025, '2025-05-20', 'sec_atigen', 'probe_suprafete', 'caution', 'clean', 'PC-2505', 'Bed 3, bed rail', 'Re-cleaned and retested the same day'],
  [2025, '2025-05-20', 'sec_atigen', 'probe_maini', 'clean', null, 'PC-2505', 'Nurse station', ''],
  [2025, '2025-07-08', 'sec_chirg', 'probe_suprafete', 'clean', null, 'PC-2507', 'Dressing room, trolley', ''],
  [2025, '2025-09-16', 'sec_bo', 'probe_ster_material', 'fail', 'clean', 'PC-2509', 'Operating room 2, drapes trolley', 'Reprocessing checked with the sterilisation unit'],
  [2025, '2025-11-04', 'sec_medgen', 'probe_vesela', 'clean', null, 'PC-2511', 'Ward pantry', ''],
  [2025, '2025-11-04', 'sec_medgen', 'probe_suprafete', 'caution', null, 'PC-2511', 'Treatment room, worktop', ''],
  [2026, '2026-01-21', 'sec_bo', 'probe_suprafete', 'clean', null, 'PC-2601', 'Operating room 1, instrument table', ''],
  [2026, '2026-01-21', 'sec_bo', 'probe_ster_instrumentar', 'fail', 'caution', 'PC-2601', 'Instrument tray, set 2', 'Tray returned to the sterilisation unit'],
  [2026, '2026-03-17', 'sec_atigen', 'probe_suprafete', 'clean', null, 'PC-2603', 'Bed 5, monitor', ''],
  [2026, '2026-03-17', 'sec_atigen', 'probe_maini', 'caution', 'clean', 'PC-2603', 'Nurse station', 'Re-cleaned and retested the same day'],
  [2026, '2026-05-26', 'sec_chirg', 'probe_suprafete', 'clean', null, 'PC-2605', 'Dressing room, trolley', ''],
  [2026, '2026-07-14', 'sec_neuro', 'probe_lenjerie', 'clean', null, 'PC-2607', 'Linen store', ''],
  [2026, '2026-09-08', 'sec_medgen', 'probe_suprafete', 'clean', null, 'PC-2609', 'Treatment room, worktop', '']
];
const KIT = { name: 'Demo kit (synthetic)', steps: [{ label: '✓', state: 'clean' }, { label: '!', state: 'caution' }, { label: 'XX', state: 'fail' }] };
module.exports = function (data) {
  const atpSrc = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'js', 'atp.js'), 'utf8');
  const m = atpSrc.match(/const ATP_PROT_EXCLUDE=(\/.*\/[a-z]*);/);
  if (!m) throw new Error('atp_prot_en: ATP_PROT_EXCLUDE not found in src/js/atp.js');
  const EXCL = eval(m[1]), norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const types = {}, secs = {};
  (data.config.probe_types || []).forEach(p => { types[p.id] = p.name; });
  (data.config.sections || []).forEach(s => { secs[s.id] = s.name; });
  const counters = {}, out = [];
  TESTS.forEach(t => {
    const [y, date, sec, pt, res, rep, lot, loc, notes] = t;
    if (!secs[sec]) throw new Error('atp_prot_en: section ' + sec + ' not in the demo configuration');
    if (!types[pt]) throw new Error('atp_prot_en: sample type ' + pt + ' not in the demo configuration');
    if (EXCL.test(norm(types[pt]))) throw new Error('atp_prot_en: sample type ' + types[pt] + ' is not offered for a protein test');
    if (date > C.DEMO_TODAY) throw new Error('atp_prot_en: ' + date + ' is after DEMO_TODAY');
    counters[y] = (counters[y] || 0) + 1;
    const nn = String(counters[y]).padStart(2, '0');
    out.push({ id: 'q_demo_prot_' + y + '_' + nn, year: y, date: date, test_type: 'protein', section: sec, reg_number: 'PT-' + nn + '/' + y,
      location: loc, notes: notes, probe_type: pt, protein_result: res, protein_repeat: rep, kit_lot: lot });
    // the kit reading on 2026 tests (the team started writing it in 2026), on the steps of the demo kit scale
    if (y === 2026) out[out.length - 1].kit_reading = KIT.steps.find(x => x.state === res).label;
  });
  // 0.42 (K1, D10b) - the hospital's kit scale (CFG.prot_kit_scale, Settings → ATP/UV Surfaces): the three steps the 2026 readings use, the
  // name marked synthetic (no IFU behind it: not a real product's scale). Set here, after the translation pass, so the Romanian demo is untouched.
  data.config.prot_kit_scale = { name: KIT.name, steps: KIT.steps.map(x => ({ label: x.label, state: x.state })) };
  const ids = new Set(data.stores.atp.map(r => r.id));
  out.forEach(r => { if (ids.has(r.id)) throw new Error('atp_prot_en: duplicate id ' + r.id); });
  data.stores.atp = data.stores.atp.concat(out);
  const by = y => out.filter(r => r.year === y);
  return { report: { tests: out.length, perYear: { 2025: by(2025).length, 2026: by(2026).length },
    clean: { 2025: by(2025).filter(r => r.protein_result === 'clean').length, 2026: by(2026).filter(r => r.protein_result === 'clean').length } } };
};
