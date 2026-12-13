// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// sources_check.js (1.0 G5-i1) — verificarea registrului surselor (src/js/sources.js, SOURCES), in ambele directii:
//   1. forma fiecarei intrari (campurile, id unic, cadenta, datele ISO, adresa https, md5 de 32 de cifre hexa);
//   2. pentru fiecare `code`: fisierul exista, contine `at` si contine `mark` la cel mult 60 de randuri de PRIMA aparitie a lui `at`
//      (o versiune ramasa in alt loc al fisierului nu trece); `ref.md5` = md5-ul fisierului din repo;
//   3. invers: scanarea citarilor din src/js (actele UE dupa numar, protocoalele cu versiune, articolele, rapoartele anuale) — fiecare cheie gasita
//      e in `cites` al unei intrari sau in IGNORE, cu motivul. O citare noua fara intrare pica. Nu se scaneaza: lista CHANGELOG din ajutor.js
//      (istoria cita editiile vechi prin natura ei), licenses.js (textele licentelor, generate) si sources.js (registrul insusi: notele lui numesc
//      actele de modificare, de ex. Decizia delegata (UE) 2025/934, care nu sunt surse ale codului).
// Uz: node dev-tools/eu-tools/sources_check.js          tipareste rezultatul; iese cu 1 la orice problema
//     require('./sources_check.js').check()            {errors:[…], keys:{cheie:[fisiere]}, sources:[…]} (suita)
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const CADENCES = ['annual-jan', 'annual-nov', 'biennial', 'irregular', 'none'];
// citari gasite de scanare care nu sunt surse ale aplicatiei; fiecare cu motivul
const IGNORE = {
  'act 2017/863': 'Decizia (UE) 2017/863 a Comisiei = textul licentei EUPL-1.2 (LICENSE, verificat pe md5 de licenses_js.js), nu o sursa a metodelor',
  'aware 2023': 'comentariul din benchmarks.js despre tinta de 60 % („WHO AWaRe 2023”), scoasa la 1.0 G3-d (b2) — istorie, nu o citare folosita'
};
// tiparele citarilor: [tip, regex, cheie din potrivire]
const SCAN = [
  ['act', /\b(?:Reg(?:ulation|ulamentul(?:ui)?|\.)?|Directive|Directiva|Directivei|Decision|Decizia|Deciziei|Recommendation|Recomandarea)\s+(?:de punere in aplicare\s+|delegat\s+|\((?:UE|EU|CE|EC)\)\s*|nr\.\s*|no\.?\s*)*(\d{2,4})\/(\d{1,4})\b/gi, m => m[1] + '/' + m[2]],
  ['pps', /\bPPS\b(?!-IR)[^\n]{0,40}?\bv(?:ersion|ersiunea)?\s*(\d+\.\d+)\b/g, m => 'v' + m[1]],
  ['cdi', /(?:difficile|\bCDI\b)[^\n]{0,80}?\b(?:version|versiunea|vers)\s*(\d+\.\d+)/gi, m => 'v' + m[1]],
  ['eucast', /\bEUCAST\b[^\n]{0,60}?\bv(?:ersion|ersiunea)?\s*(\d+(?:\.\d+)+)\b/g, m => 'v' + m[1]],
  ['helicswin', /\bHelicsWin(?:\.Net)?\s+v?(\d+\.\d+(?:\.\d+)?)\b/g, m => m[1]],
  ['clsi', /\bCLSI\s+(M\d+)\b/g, m => m[1]],
  ['amr_report', /\b(EARS-Net|ESAC-Net)\b[^\n]{0,40}?\b(?:AER|annual epidemiological report|raportul anual)\s+(20\d\d)\b/g, m => m[1] + ' ' + m[2]],
  ['aware', /\bAWaRe\b[^\n]{0,20}?\b(20\d\d)\b/g, m => m[1]],
  ['article', /\b(Magiorakos|Kadri)\b/g, m => m[1]]
];
function loadSources() {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/js/sources.js'), 'utf8') + '\n;this.__S=SOURCES;', ctx);
  return ctx.__S;
}
function jsFiles(dir) { const out = []; (function w(d) { for (const f of fs.readdirSync(d)) { const q = path.join(d, f);
  if (fs.statSync(q).isDirectory()) w(q); else if (f.endsWith('.js') && f !== 'licenses.js' && f !== 'sources.js') out.push(q); } })(dir); return out; }
function scanText(file, s) {
  if (/ajutor\.js$/.test(file)) { const a = s.indexOf('const CHANGELOG=['); if (a >= 0) { const b = s.indexOf('\n];', a); if (b > a) s = s.slice(0, a) + s.slice(b); } }
  const keys = [];
  for (const [k, re, fn] of SCAN) { re.lastIndex = 0; let m; while ((m = re.exec(s))) keys.push(k + ' ' + fn(m)); }
  return keys;
}
function scan() {
  const out = {};
  for (const f of jsFiles(path.join(ROOT, 'src/js'))) for (const k of scanText(f, fs.readFileSync(f, 'utf8')))
    (out[k] = out[k] || new Set()).add(path.relative(ROOT, f));
  const o = {}; Object.keys(out).sort().forEach(k => { o[k] = [...out[k]]; }); return o;
}
const md5 = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const ISO = /^\d{4}-\d{2}-\d{2}$/, HEX = /^[0-9a-f]{32}$/;
function check() {
  const S = loadSources(), errors = [], ids = {}, skipped = [];
  const both = (o, k, id) => { if (!o || typeof o.en !== 'string' || typeof o.ro !== 'string' || !o.en || !o.ro) errors.push(id + ': ' + k + ' {en, ro} lipsa sau gol'); };
  S.forEach((s, i) => {
    const id = s && s.id || ('#' + i);
    if (!/^[a-z0-9_]+$/.test(s.id || '')) errors.push(id + ': id invalid');
    if (ids[s.id]) errors.push(id + ': id dublat'); ids[s.id] = 1;
    ['name', 'publisher', 'edition'].forEach(k => { if (typeof s[k] !== 'string' || !s[k]) errors.push(id + ': ' + k + ' lipsa'); });
    if (typeof s.date !== 'string' || (s.date && !(ISO.test(s.date) || /^\d{4}$/.test(s.date)))) errors.push(id + ': date nu e AAAA-LL-ZZ, AAAA sau ""');
    if (!/^https:\/\/\S+$/.test(s.checkUrl || '')) errors.push(id + ': checkUrl nu e https');
    if (CADENCES.indexOf(s.cadence) < 0) errors.push(id + ': cadence necunoscuta: ' + s.cadence);
    if (!(s.lastChecked === null || ISO.test(s.lastChecked || ''))) errors.push(id + ': lastChecked nu e null sau AAAA-LL-ZZ');
    if (!Array.isArray(s.resurse)) errors.push(id + ': resurse nu e lista');
    else s.resurse.forEach(r => { if (!r || !r.file || !HEX.test(r.md5 || '')) errors.push(id + ': resurse ' + JSON.stringify(r) + ' fara fisier sau md5'); });
    if (s.ref !== null) {
      if (!s.ref || !s.ref.file || !HEX.test(s.ref.md5 || '')) errors.push(id + ': ref fara fisier sau md5');
      else { const f = path.join(ROOT, s.ref.file);
        // ref/ nu e in instantaneul public (0.44, D4): acolo verificarea md5 e sarita si spusa, nu o eroare
        if (/^dev-tools\/eu-tools\/ref\//.test(s.ref.file) && !fs.existsSync(path.join(ROOT, 'dev-tools/eu-tools/ref'))) skipped.push(id + ': ' + s.ref.file);
        else if (!fs.existsSync(f)) errors.push(id + ': ref lipsa ' + s.ref.file); else if (md5(f) !== s.ref.md5) errors.push(id + ': ref md5 ' + md5(f) + ' != ' + s.ref.md5); }
    }
    if (!Array.isArray(s.code) || !s.code.length) errors.push(id + ': code gol');
    else s.code.forEach(c => {
      const f = path.join(ROOT, c.file || '');
      if (!c.file || !fs.existsSync(f)) { errors.push(id + ': fisierul ' + c.file + ' nu exista'); return; }
      const L = fs.readFileSync(f, 'utf8').split('\n'), a = L.findIndex(l => l.indexOf(c.at) >= 0);
      if (a < 0) { errors.push(id + ': „' + c.at + '” nu e in ' + c.file); return; }
      const lo = Math.max(0, a - 60), hi = Math.min(L.length, a + 61);
      if (!L.slice(lo, hi).some(l => l.indexOf(c.mark) >= 0)) errors.push(id + ': „' + c.mark + '” nu e la cel mult 60 de randuri de „' + c.at + '” (' + c.file + ':' + (a + 1) + ')');
    });
    if (!Array.isArray(s.cites)) errors.push(id + ': cites nu e lista');
    both(s.usedFor, 'usedFor', id); if (s.note !== undefined) both(s.note, 'note', id);
  });
  const keys = scan(), cited = {};
  S.forEach(s => (s.cites || []).forEach(k => { if (cited[k]) errors.push(s.id + ': cheia „' + k + '” e si la ' + cited[k]); cited[k] = s.id; }));
  Object.keys(keys).forEach(k => { if (!cited[k] && !IGNORE[k]) errors.push('citare fara intrare in registru: „' + k + '” in ' + keys[k].join(', ')); });
  Object.keys(cited).forEach(k => { if (!keys[k]) errors.push(cited[k] + ': cheia „' + k + '” din cites nu mai apare in src/js'); });
  Object.keys(IGNORE).forEach(k => { if (!keys[k]) errors.push('IGNORE: „' + k + '” nu mai apare in src/js (scoate-l din lista)'); });
  return { errors, keys, sources: S, skipped };
}
module.exports = { check, scan, scanText, loadSources, IGNORE, CADENCES };
if (require.main === module) {
  const r = check();
  console.log(r.sources.length + ' de surse; ' + Object.keys(r.keys).length + ' de chei de citare gasite in src/js');
  r.skipped.forEach(e => console.log('  SARIT (ref/ nu e in instantaneul public): ' + e));
  r.errors.forEach(e => console.log('  ' + e));
  console.log(r.errors.length ? r.errors.length + ' probleme.' : 'Registrul e la zi cu codul.');
  process.exit(r.errors.length ? 1 : 0);
}
