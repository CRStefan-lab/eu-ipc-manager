// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Scara de fonturi a interfetei (auditul vizual, punctul 22): 7 marimi, minimum 11 px.
//   11 · 12 · 13 · 14 · 16 · 20 · 28 px
// Fiecare `font-size:Npx` din styles.css, index.html si stilurile inline din src/js trece pe treapta cea mai
// apropiata (10 → 11, 15 → 16, 17-18 → 16, 19-22 → 20, 24-30 → 28). Cele mai folosite (11/12/13) raman.
// Nu se ating: documentele tiparibile deschise in fereastra noua (au scara lor, pentru A4), marimile in pt/em,
// fonturile graficelor Chart.js si iconita decorativa de 48 px de pe ecranul de eroare.
// Scriptul e idempotent: se poate rula din nou (sau pe sursa aplicatiei RO) si da acelasi rezultat.
//
// Folosire: node dev-tools/eu-tools/font_scale.js [radacina_src] [--dry]
const fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'src');
const dry = process.argv.includes('--dry');

const STEP = { 7: 11, 7.5: 11, 8: 11, 8.5: 11, 9: 11, 9.5: 11, 10: 11, 10.5: 11, 11: 11, 11.5: 12, 12: 12, 12.5: 13, 13: 13,
  13.5: 14, 14: 14, 15: 16, 16: 16, 17: 16, 18: 16, 19: 20, 20: 20, 22: 20, 24: 28, 26: 28, 28: 28, 30: 28 };
// 7-10,5 px si jumatatile exista doar in CPIAAM v14.0 (editia EU le-a scos la 0.11); sunt aici ca scriptul sa mearga
// direct si pe sursa aplicatiei RO.
const KEEP = new Set([48]);
// Regiuni care produc documente tiparibile, nu interfata: de la marcaj pana la sfarsitul fisierului.
const SKIP_FROM = {
  'js/biocide_ghid.js': 'function genGhidBiocideHTML(',
  'js/statistici.js': 'async function exportIndicatoriSite(',
};

function files() {
  const out = [path.join(root, 'styles.css'), path.join(root, 'index.html')];
  (function walk(d) {
    fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else if (p.endsWith('.js')) out.push(p);
    });
  })(path.join(root, 'js'));
  return out.filter(f => fs.existsSync(f));
}

const count = {}, unknown = {};
let changed = 0;
files().forEach(f => {
  const rel = path.relative(root, f).split(path.sep).join('/');
  const src = fs.readFileSync(f, 'utf8');
  let head = src, tail = '';
  if (SKIP_FROM[rel]) {
    const i = src.indexOf(SKIP_FROM[rel]);
    if (i < 0) throw new Error('marcaj negasit in ' + rel + ': ' + SKIP_FROM[rel]);
    head = src.slice(0, i); tail = src.slice(i);
  }
  const res = head.replace(/font-size:(\s*)(\d+(?:\.\d+)?)px/g, (m, sp, n) => {
    const v = +n;
    if (KEEP.has(v)) return m;
    if (!(v in STEP)) { unknown[rel + ' ' + v] = (unknown[rel + ' ' + v] || 0) + 1; return m; }
    const t = STEP[v];
    if (t !== v) count[v + '→' + t] = (count[v + '→' + t] || 0) + 1;
    return 'font-size:' + sp + t + 'px';
  }) + tail;
  if (res !== src) { changed++; if (!dry) fs.writeFileSync(f, res); }
});
console.log((dry ? '[dry] ' : '') + 'fisiere modificate: ' + changed);
Object.keys(count).sort((a, b) => parseFloat(a) - parseFloat(b)).forEach(k => console.log('  ' + k + ': ' + count[k]));
if (Object.keys(unknown).length) { console.log('marimi fara treapta (neschimbate):'); Object.keys(unknown).forEach(k => console.log('  ' + k + ' x' + unknown[k])); process.exitCode = 1; }
