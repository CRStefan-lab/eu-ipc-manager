// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.32 (punctul 36) - „niciun zero rosu”: niciun card KPI cu cifra 0 nu e colorat ca alarma sau avertisment.
// Regulile cardurilor: dev-tools/eu-tools/KPI_CARDS_0.32.md (kcState in helpers.js). Din 0.34 (51) si randurile panoului „Perioada aceasta”
// de pe dashboard (.dp-row): un rand cu zero nu are punct de stare si nici cifra colorata.
//
// Utilizare:
//   node dev-tools/eu-tools/redzero.js <dist> [port]
//       face capturile (shots.js) pe baza goala si pe demo, ambele teme, in dev-tools/eu-tools/.shots/{empty,demo}/,
//       apoi verifica; cod de iesire 1 daca gaseste un zero colorat.
//   node dev-tools/eu-tools/redzero.js --check <shots.json> [...]
//       doar verificarea, pe capturi existente.
// Suita (test_xdr_engine.js) verifica singura .shots/*/shots.json cand sunt mai noi decat sursa (src/js, styles.css, index.html).
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const SHOTS = path.join(__dirname, '.shots');

// culorile de alarma si avertisment din blocul PALETA (ambele teme), ca rgb(...) cum le da getComputedStyle
function paletteBad() {
  const css = fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8');
  const blk = css.slice(css.indexOf('/* PALETA'), css.indexOf('/* /PALETA */'));
  const out = new Set();
  blk.replace(/--c-(alarm|warn|warn-ink):(#[0-9A-Fa-f]{6})/g, (m, k, h) => {
    out.add('rgb(' + [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(', ') + ')');
  });
  return out;
}
// cifra cardului e zero: primul numar din text e 0 (0, 0 %, 0,0, 0.0 ‰, 0 kg, 0/12)
function isZero(v) {
  const m = String(v || '').replace(/ /g, ' ').match(/^[^\d-]*(\d+(?:[.,]\d+)?)/);
  return !!m && parseFloat(m[1].replace(',', '.')) === 0;
}
function check(file) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8')), bad = paletteBad(), found = [];
  let cards = 0, zeros = 0;
  for (const [pg, th] of Object.entries(j.pages || {})) for (const [theme, o] of Object.entries(th)) for (const c of (o.cards || [])) {
    cards++;
    if (!isZero(c.value)) continue;
    zeros++;
    const cls = /\bk-(al|av)\b|\bdp-(al|av)\b|\bhas-dot\b/.test(c.cls), col = bad.has(c.color) || bad.has(c.border);
    if (cls || col) found.push(theme + '/' + pg + ': „' + c.label + '” = ' + c.value + ' (' + c.cls + (col ? ', culoare ' + c.color : '') + ')');
  }
  return { file, empty: !!j.empty, cards, zeros, found };
}
function report(r) {
  console.log(path.relative(process.cwd(), r.file) + (r.empty ? ' (baza goala)' : '') + ': ' + r.cards + ' carduri, ' + r.zeros + ' cu zero, ' + r.found.length + ' colorate');
  r.found.forEach(x => console.log('  ' + x));
}
module.exports = { check, isZero, SHOTS };

if (require.main === module) {
  const a = process.argv.slice(2);
  let files;
  if (a[0] === '--check') files = a.slice(1);
  else {
    const dist = a[0], port = +(a[1] || 3495);
    if (!dist) { console.error('usage: redzero.js <dist> [port] | --check <shots.json>...'); process.exit(2); }
    const shots = path.join(__dirname, 'shots.js');
    for (const [name, extra, p] of [['empty', ['--empty'], port], ['demo', [], port + 1]]) {
      const out = path.join(SHOTS, name);
      console.log('capturi: ' + name);
      cp.execFileSync(process.execPath, [shots, dist, out, String(p), ...extra], { stdio: 'inherit' });
    }
    files = ['empty', 'demo'].map(n => path.join(SHOTS, n, 'shots.json'));
  }
  const res = files.map(check);
  res.forEach(report);
  process.exit(res.some(r => r.found.length) ? 1 : 0);
}
