// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Scrie dev-tools/eu-tools/emoji_ranges.json: DEFINITIA UNICA a ce inseamna „emoji” pentru 0.33 (fix-ul 47a, cerut la verificarea
// lui Fable). Se ruleaza O DATA si fisierul se comite; testul „zero emoji” (test_xdr_engine.js), check_translation.js --strip-emoji
// si normcap.py citesc fisierul, nu \p{Extended_Pictographic}. Motivul: proprietatea depinde de tabelele Unicode ale motorului —
// pe acelasi Node 22.22, la Fable ✎ ⚑ ★ ☰ 🗐 erau Extended_Pictographic, aici nu, iar Chromium il socoteste si pe ✎. Cu fisierul,
// rezultatul e acelasi pe orice Node si in orice browser.
//
// Continut: intervalele Extended_Pictographic ale Node-ului care a scris fisierul (U+0000-U+1FFFF), PLUS caracterele pe care tabelele
// mai noi le socotesc emoji si care exista in surse (EXTRA), MINUS simbolurile tipografice care raman text (KEEP). © si ® nu intra.
// O schimbare (un simbol nou pastrat, un caracter nou socotit emoji) = o modificare de mana a listelor de mai jos + o rulare noua,
// in acelasi commit cu codul care o cere.
//   node dev-tools/eu-tools/emoji_ranges_gen.js            (scrie fisierul)
//   node dev-tools/eu-tools/emoji_ranges_gen.js --check    (iesire 1 daca fisierul nu corespunde listelor de aici)
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'emoji_ranges.json');
// socotite emoji de tabelele mai noi (raportate de Fable la verificarea 47a) si prezente in surse
const EXTRA = [[0x2630, '☰ meniul pe telefon (index.html) — devine iconita menu'], [0x1F5D0, '🗐 Duplica in tabelul IAAM — devine iconita copy'],
  [0x270E, '✎ (ramane text, vezi KEEP)'], [0x2691, '⚑ (ramane text, vezi KEEP)'], [0x2605, '★ (ramane text, vezi KEEP)']];
// simboluri tipografice care raman text (decizia userului la fix-ul 47a). ▶ ◀ nu mai sunt aici: D4 (chevron-right / chevron-left)
// e aplicat in 47b-47f, deci un ▶ nou in cod e un emoji uitat.
const KEEP = [[0x270E, '✎'], [0x2691, '⚑'], [0x2605, '★'], [0x25B2, '▲'], [0x25BC, '▼'], [0x2713, '✓'], [0x2715, '✕']];
function build() {
  const ep = cp => /\p{Extended_Pictographic}/u.test(String.fromCodePoint(cp));
  const set = new Set();
  for (let cp = 0; cp <= 0x1FFFF; cp++) if (cp < 0xD800 || cp > 0xDFFF) if (ep(cp)) set.add(cp);
  EXTRA.forEach(([cp]) => set.add(cp));
  [0xA9, 0xAE].forEach(cp => set.delete(cp));
  KEEP.forEach(([cp]) => set.delete(cp));
  const cps = [...set].sort((a, b) => a - b), ranges = [];
  for (const cp of cps) { const r = ranges[ranges.length - 1]; if (r && r[1] === cp - 1) r[1] = cp; else ranges.push([cp, cp]); }
  return {
    about: 'Definitia unica a caracterelor emoji pentru IPC Manager 0.33 (testul zero emoji, check_translation --strip-emoji, normcap.py). Scris de emoji_ranges_gen.js; nu se editeaza de mana.',
    source: 'Extended_Pictographic din Node ' + process.version + ' (Unicode ' + process.versions.unicode + '), U+0000-U+1FFFF, plus extra, minus keep, fara U+00A9 si U+00AE',
    extra: EXTRA.map(([cp, n]) => ['U+' + cp.toString(16).toUpperCase(), n]),
    keep: KEEP.map(([cp, n]) => ['U+' + cp.toString(16).toUpperCase(), n]),
    ranges: ranges.map(([a, b]) => [a, b])
  };
}
// „source” spune Node-ul care a scris fisierul; la --check se compara doar intervalele si listele (alt Node poate da alte intervale,
// iar atunci fisierul comis ramane referinta: --check raporteaza diferenta, nu rescrie)
const body = o => JSON.stringify({ extra: o.extra, keep: o.keep, ranges: o.ranges });
if (process.argv.includes('--check')) {
  const cur = JSON.parse(fs.readFileSync(OUT, 'utf8')), nou = build();
  const ok = body(cur) === body(nou);
  console.log(ok ? 'emoji_ranges.json corespunde listelor (pe acest Node)' : 'emoji_ranges.json difera de ce ar scrie acest Node (' + nou.source + '); fisierul comis ramane referinta');
  process.exit(ok ? 0 : 1);
}
const o = build();
fs.writeFileSync(OUT, JSON.stringify(o, null, 1).replace(/\[\n\s+(\d+),\n\s+(\d+)\n\s+\]/g, '[$1,$2]') + '\n');
console.log('scris ' + OUT + ': ' + o.ranges.length + ' intervale; ' + o.source);
