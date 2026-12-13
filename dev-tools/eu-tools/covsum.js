// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.41 (P0) - a rulat ceva din codul mort? Citeste acoperirea scrisa de cov_preload.js si inventarul lui dead_switch.js:
//   node dev-tools/eu-tools/dead_switch.js --json /tmp/ds.json
//   node dev-tools/eu-tools/covsum.js <dir_acoperire> /tmp/ds.json [src/js/fisier.js]
// Un script din pagina se potriveste cu fisierul lui din src/js dupa lungime si inceput (build.js pune fiecare fisier intr-un <script> intre
// doua \n); un fisier care nu e acelasi (alt build, CPIAAM in migrate_click) nu se potriveste si nu conteaza. Pentru fiecare ramura moarta
// (R) si definitie moarta (D): numarul de rulari din cel mai interior interval care contine inceputul si mijlocul ei; > 0 = a rulat (iesire 1).
// Al treilea argument: functiile de nivel de sus ale fisierului care n-au rulat deloc (informativ: cod viu pe care nicio unealta nu-l apasa).
const fs = require('fs'), path = require('path');
const [DIR, DJ, WANT] = process.argv.slice(2);
if (!DIR || !DJ) { console.log('node covsum.js <dir_acoperire> <dead_switch.json> [src/js/fisier.js]'); process.exit(2); }
const REPO = path.join(__dirname, '..', '..'), SRC = path.join(REPO, 'src', 'js'), inv = JSON.parse(fs.readFileSync(DJ, 'utf8'));
const files = []; (function rd(d) { fs.readdirSync(d).forEach(f => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) rd(p); else if (f.endsWith('.js')) files.push(p); }); })(SRC);
const heads = files.map(f => ({ rel: path.relative(REPO, f).split(path.sep).join('/'), s: fs.readFileSync(f, 'utf8') }));
const ex = {}; let nent = 0, nmatch = 0;
fs.readdirSync(DIR).filter(f => /^cov_.*\.json$/.test(f)).forEach(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).forEach(e => {
  nent++; const m = heads.find(x => e.len === x.s.length + 2 && e.head.startsWith('\n' + x.s.slice(0, Math.min(250, x.s.length)))); if (!m) return; nmatch++;
  (ex[m.rel] = ex[m.rel] || []).push(e.functions.map(fn => fn.ranges.map(r => [r.startOffset - 1, r.endOffset - 1, r.count])));
}));
function countAt(rel, pos) {
  let best = 0;
  (ex[rel] || []).forEach(run => { let inner = null; run.forEach(rs => rs.forEach(r => { if (pos >= r[0] && pos < r[1] && (!inner || r[1] - r[0] <= inner[1] - inner[0])) inner = r; })); if (inner && inner[2] > best) best = inner[2]; });
  return best;
}
const src = rel => (heads.find(x => x.rel === rel) || {}).s || '';
console.log('intrari de acoperire ' + nent + ', potrivite pe src/js ' + nmatch + ', fisiere ' + Object.keys(ex).length);
let bad = 0;
inv.dead.forEach(d => { const c = Math.max(countAt(d.file, d.start + 1), countAt(d.file, d.start + Math.floor(d.chars / 2)));
  if (c > 0) { bad++; console.log('RULAT  ' + d.file + ':' + d.line + ' [' + d.kind + '] ' + d.text.replace(/\s+/g, ' ').slice(0, 90)); } });
inv.deadFn.forEach(d => { if (d.kind !== 'function') return; const c = countAt(d.file, d.start + 5); if (c > 0) { bad++; console.log('RULAT  ' + d.file + ':' + d.line + ' ' + d.name + ' (' + c + ')'); } });
console.log(bad ? bad + ' din codul mort au rulat' : 'nimic din codul mort n-a rulat (' + inv.dead.length + ' ramuri, ' + inv.deadFn.length + ' definitii)');
if (WANT) { const s = src(WANT), re = /^(?:async )?function ([A-Za-z_$][\w$]*)\(/gm, never = []; let m;
  while ((m = re.exec(s))) if (countAt(WANT, m.index + 5) === 0) never.push(m[1] + ':' + s.slice(0, m.index).split('\n').length);
  console.log('nerulate in ' + WANT + ': ' + (never.join(' ') || '—')); }
process.exit(bad ? 1 : 0);
