// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// atc_ddd_check.js (1.0 G5-i1, punctul 4f Fable; 1.0 D5, planul §14) — compara DDD-urile din ATB_LIST (data_atb.js: `ddd`, `dddRoute`, `dddForm`,
// `dddInhRef`, `unit`) cu fisierul de referinta din indexul ATC/DDD al OMS (dev-tools/eu-tools/ref/atc_ddd_<an>.json).
// Referinta (de la D5): {indexDate, pages, rows, ddd:{ "<ATC>": {name, text, doses:[{v, unit, route O|P|R|I, form?, q?}], noDdd?} }} — randul indexului
// citit (text) si dozele lui. Regulile:
//   - unitatea: MU in index = `unit:'MU'` in aplicatie; g / mg = grame (mg / 1000);
//   - forma lipidica („lipid formulations”) = dddForm.lipid; doza P simpla la un cod cu dddForm = dddForm.conv (si `ddd`);
//   - calea I (Inhal.powder / Inhal.solution): dddRoute.I (o singura valoare) sau dddInhRef {powder, solution} (doar pentru fraza; DDD necalculabil);
//   - O si P simple: dddRoute.O / dddRoute.P, iar fara dddRoute toate egale cu `ddd`; calificativele „Refers to …” si „course dose” sunt doze simple;
//   - o doza sau un cod pe care aplicatia nu le reproduce stau in LIMITS, fiecare cu motivul (nota registrului le spune): nu pica, se listeaza.
// Raporteaza: verificat (egal; cu limitele lui, daca are), DIFERIT (pica), limita (codul intreg in LIMITS), neverificat (fara rand in referinta).
// Uz: node dev-tools/eu-tools/atc_ddd_check.js [ref.json] [--list]     (implicit ref/atc_ddd_2026.json; iese cu 1 la o diferenta sau un cod neverificat)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
// limitele declarate (planul §14, D5; Fable 4f; D6: J01EE01 verificat pe lista produselor combinate, P01AB01 rectal): `all` = codul intreg, `route` = o cale, `q` = o doza cu calificativul dat
const LIMITS = {
  A07AA02: { all: true, reason: 'nystatin: the index gives 1.5 MU O; the application has no dose for oral nystatin (DDD 0)' },
  J01CA01: { route: 'R', reason: 'ampicillin: 2 g rectal; the application has no rectal route (an R route is not calculated)' },
  J01FA01: { q: 'erythromycin ethylsuccinate tablets', reason: 'erythromycin: 2 g O for ethylsuccinate tablets; the form is not distinguished, oral = 1 g' },
  P01AB01: { route: 'R', reason: 'metronidazole: 2 g rectal; the application has no rectal route' }
};
function atbList() {
  const ctx = { CFG: { lang: 'en' } }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/js/data_atb.js'), 'utf8') + '\n;this.__L=ATB_LIST;', ctx);
  const out = {}; ctx.__L.forEach(g => g.items.forEach(it => { out[it.a] = { n: it.n, ddd: it.ddd, unit: it.unit || 'g', dddRoute: it.dddRoute || null, dddForm: it.dddForm || null, dddInhRef: it.dddInhRef || null }; })); return out;
}
const toApp = (v, unit) => unit === 'mg' ? Math.round(v) / 1000 : v;   // mg -> g; g si MU raman
function check1(a, it, r) {
  const lim = LIMITS[a] || null, why = [];
  if (lim && lim.all) return { limit: true };
  const ds = r.doses.filter(d => !(lim && ((lim.route && d.route === lim.route) || (lim.q && d.q === lim.q))));
  const bad = ds.filter(d => (d.unit === 'MU') !== (it.unit === 'MU'));   // unitatea, doza cu doza
  if (bad.length) why.push('unit ' + it.unit + ' / index ' + bad.map(d => d.unit).join(','));
  const lip = ds.filter(d => d.q === 'lipid formulations'), inh = ds.filter(d => d.route === 'I');
  const plain = ds.filter(d => d.route !== 'I' && d.q !== 'lipid formulations'), by = k => plain.filter(d => d.route === k).map(d => toApp(d.v, d.unit));
  const O = by('O'), P = by('P'), other = plain.filter(d => d.route !== 'O' && d.route !== 'P');
  if (other.length) why.push('route ' + other.map(d => d.route).join(',') + ' not handled');
  if (lip.length || it.dddForm) {
    if (!it.dddForm) why.push('index has a lipid formulation, the application no dddForm');
    else { if (!(lip.length === 1 && toApp(lip[0].v, lip[0].unit) === it.dddForm.lipid)) why.push('dddForm.lipid'); if (!(P.length === 1 && P[0] === it.dddForm.conv)) why.push('dddForm.conv'); }
  }
  if (inh.length) {
    if (it.dddRoute && it.dddRoute.I != null) { if (!inh.every(d => toApp(d.v, d.unit) === it.dddRoute.I)) why.push('dddRoute.I'); }
    else if (it.dddInhRef) { const m = {}; inh.forEach(d => { m[d.form === 'Inhal.powder' ? 'powder' : 'solution'] = toApp(d.v, d.unit); });
      if (JSON.stringify(Object.keys(m).sort().map(k => [k, m[k]])) !== JSON.stringify(Object.keys(it.dddInhRef).sort().map(k => [k, it.dddInhRef[k]]))) why.push('dddInhRef'); }
    else why.push('inhaled dose in the index, none in the application');
  } else if ((it.dddRoute && it.dddRoute.I != null) || it.dddInhRef) why.push('inhaled dose in the application, none in the index');
  if (it.dddRoute) {
    const k = Object.keys(it.dddRoute).filter(x => x !== 'O' && x !== 'P' && x !== 'I'); if (k.length) why.push('dddRoute.' + k.join(','));
    const eq = (app, idx) => idx.length === 0 ? app == null : (idx.length === 1 && app === idx[0]);
    if (!eq(it.dddRoute.O, O)) why.push('dddRoute.O'); if (!eq(it.dddRoute.P, P)) why.push('dddRoute.P');
  } else if (!it.dddForm) {
    const w = O.concat(P); if (!w.length || !w.every(x => x === it.ddd)) why.push('ddd');
  }
  return { why, partial: !!lim };
}
function compare(ref) {
  const L = atbList(), R = ref.ddd || {}, res = { ok: [], diff: [], unref: [], limits: [], notInApp: [] };
  Object.keys(L).sort().forEach(a => {
    const r = R[a], it = L[a]; if (!r) { res.unref.push(a); return; }
    if (r.noDdd && !(LIMITS[a] && LIMITS[a].all)) { res.unref.push(a); return; }
    const c = check1(a, it, r);
    if (c.limit) { res.limits.push({ atc: a, reason: LIMITS[a].reason }); return; }
    if (c.partial) res.limits.push({ atc: a, reason: LIMITS[a].reason });
    (c.why.length ? res.diff : res.ok).push({ atc: a, name: it.n, index: r.text, why: c.why });
  });
  Object.keys(R).forEach(a => { if (!L[a]) res.notInApp.push(a); });
  return res;
}
module.exports = { compare, atbList, LIMITS };
if (require.main === module) {
  const args = process.argv.slice(2), f = args.find(x => !x.startsWith('--')) || path.join(__dirname, 'ref', 'atc_ddd_2026.json');
  // ref/ nu e in instantaneul public (0.44, D4): fara referinta, SARIT si iesire 0, ca sources_check.js (punctul 2c Fable)
  if (!fs.existsSync(f) && args.find(x => !x.startsWith('--'))) { console.error('fisierul de referinta nu exista: ' + f); process.exit(2); }
  if (!fs.existsSync(f)) { console.log('SARIT: ' + path.relative(ROOT, f) + ' nu exista (ref/ nu e in instantaneul public); verificarea ruleaza in repo-ul privat'); process.exit(0); }
  const ref = JSON.parse(fs.readFileSync(f, 'utf8')), r = compare(ref);
  console.log('Referinta: ' + path.relative(ROOT, f) + ' (index ' + ref.indexDate + '; ' + Object.keys(ref.ddd || {}).length + ' coduri)');
  console.log('  verificate (egale): ' + r.ok.length + (args.includes('--list') ? ' — ' + r.ok.map(x => x.atc).join(', ') : ''));
  r.diff.forEach(x => console.log('  DIFERIT ' + x.atc + ' ' + x.name + ' (' + x.why.join('; ') + '): indexul „' + x.index + '”'));
  r.limits.forEach(x => console.log('  limita ' + x.atc + ': ' + x.reason));
  console.log('  neverificate (fara rand in referinta): ' + r.unref.length + (r.unref.length ? ' — ' + r.unref.join(', ') : ''));
  if (r.notInApp.length) console.log('  in referinta, dar nu in ATB_LIST: ' + r.notInApp.join(', '));
  process.exit(r.diff.length || r.unref.length ? 1 : 0);
}
