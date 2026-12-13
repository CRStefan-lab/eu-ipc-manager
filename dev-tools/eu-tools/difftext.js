// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Compares two capture.js outputs page by page; prints differing lines.
// 1.0+ J1c (refacerea vizuala, punctul 6 din sectiunea 12 a sistemului J) - --case: capturile citesc innerText, care aplica
// text-transform din CSS; cand o eticheta trece din majuscule (CSS) in litere mici, randul difera doar prin majuscule. Cu --case,
// perechile de randuri egale fara majuscule se TIPARESC TOATE intr-o sectiune proprie si se NUMARA separat; nu se socotesc egale
// (conditia lui Fable). Un unit cu doar astfel de perechi apare ca „case-only”, nu ca identic. Fara --case iesirea e cea de pana acum.
const fs = require('fs');
const argv = process.argv.slice(2), CASE = argv.includes('--case'), pos = argv.filter(x => x !== '--case');
const [a, b, maxLines = 12] = pos;
const A = JSON.parse(fs.readFileSync(a)), B = JSON.parse(fs.readFileSync(b));
const norm = s => (s || '').split('\n').map(x => x.trim()).filter(Boolean);
let diffs = 0, same = 0, caseUnits = 0, caseLines = 0;
const caseOut = [];
// scoate din only_a / only_b perechile egale fara majuscule (multiset: fiecare rand se foloseste o data)
// la, lb = toate randurile unitului: daca perechea nu e printre randurile noi (difftext compara multimi, iar „Ward” poate exista deja in
// pagina, scris de alt element), se cauta in tot unitul celalalt; perechea se tipareste la fel, cu „(exista deja)”.
function splitCase(label, only_a, only_b, la, lb) {
  if (!CASE) return [only_a, only_b];
  const pool = new Map();
  only_b.forEach((l, i) => { const k = l.toLowerCase(); if (!pool.has(k)) pool.set(k, []); pool.get(k).push(i); });
  const lowB = new Map(), lowA = new Map();
  (lb || []).forEach(l => { if (!lowB.has(l.toLowerCase())) lowB.set(l.toLowerCase(), l); });
  (la || []).forEach(l => { if (!lowA.has(l.toLowerCase())) lowA.set(l.toLowerCase(), l); });
  const usedB = new Set(), restA = [], pairs = [];
  only_a.forEach(l => { const q = pool.get(l.toLowerCase()); if (q && q.length) { const i = q.shift(); usedB.add(i); pairs.push([l, only_b[i]]); }
    else if (lowB.has(l.toLowerCase()) && lowB.get(l.toLowerCase()) !== l) pairs.push([l, lowB.get(l.toLowerCase()) + '   (exista deja)']); else restA.push(l); });
  const restB = only_b.filter((l, i) => { if (usedB.has(i)) return false; const k = l.toLowerCase();
    if (lowA.has(k) && lowA.get(k) !== l) { pairs.push([lowA.get(k) + '   (exista deja)', l]); return false; } return true; });
  if (pairs.length) { caseLines += pairs.length; caseOut.push(`\n### CASE ${label}  (${pairs.length})`); pairs.forEach(([x, y]) => caseOut.push('  - ' + x.slice(0, 200) + '\n  + ' + y.slice(0, 200))); }
  return [restA, restB, pairs.length];
}
for (const lang of Object.keys(A.text)) for (const pg of Object.keys(A.text[lang])) {
  const ea = A.text[lang][pg], eb = (B.text[lang] || {})[pg];
  const units = pg === '_sidebar' ? [['', ea, eb]] : [['main', ea.main, eb && eb.main], ...Object.keys(ea.tabs).map(t => ['tab ' + t.slice(0, 50), ea.tabs[t], eb && eb.tabs[t]])];
  for (const [u, x, y] of units) {
    if (y === undefined) { console.log(`\n### ${lang}/${pg} ${u}: MISSING in B`); diffs++; continue; }
    const la = norm(x), lb = norm(y), sb = new Set(lb), sa = new Set(la);
    const [only_a, only_b, nc] = splitCase(`${lang}/${pg} ${u}`, la.filter(l => !sb.has(l)), lb.filter(l => !sa.has(l)), la, lb);
    if (!only_a.length && !only_b.length) { if (nc) caseUnits++; else same++; continue; }
    diffs++; console.log(`\n### ${lang}/${pg} ${u}  (-${only_a.length} +${only_b.length})`);
    only_a.slice(0, maxLines).forEach(l => console.log('  - ' + l.slice(0, 200)));
    only_b.slice(0, maxLines).forEach(l => console.log('  + ' + l.slice(0, 200)));
  }
}
for (const lang of Object.keys(A.docs || {})) for (const g of Object.keys(A.docs[lang])) {
  const x = A.docs[lang][g], y = ((B.docs || {})[lang] || {})[g];
  if (!y) { console.log(`\n### DOC ${lang}/${g}: MISSING in B`); diffs++; continue; }
  const la = norm(x.text), lb = norm(y.text), sb = new Set(lb), sa = new Set(la);
  const [only_a, only_b, nc] = splitCase(`DOC ${lang}/${g}`, la.filter(l => !sb.has(l)), lb.filter(l => !sa.has(l)), la, lb);
  if (!only_a.length && !only_b.length && JSON.stringify(x.files) === JSON.stringify(y.files)) { if (nc) caseUnits++; else same++; continue; }
  diffs++; console.log(`\n### DOC ${lang}/${g}  files ${JSON.stringify(x.files)} vs ${JSON.stringify(y.files)} (-${only_a.length} +${only_b.length})`);
  only_a.slice(0, maxLines).forEach(l => console.log('  - ' + l.slice(0, 200)));
  only_b.slice(0, maxLines).forEach(l => console.log('  + ' + l.slice(0, 200)));
}
if (CASE) { console.log('\n=== randuri care difera doar prin majuscule (--case) ==='); caseOut.forEach(l => console.log(l)); }
console.log(`\nunits identical: ${same}, differing: ${diffs}` + (CASE ? `, case-only: ${caseUnits} (randuri doar cu majuscule: ${caseLines})` : '') + `; errors A=${A.errors.length} B=${B.errors.length}`);
B.errors.slice(0, 20).forEach(e => console.log('  B ERR ' + e));
