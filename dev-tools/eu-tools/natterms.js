#!/usr/bin/env node
// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// natterms.js (0.39 T0) — termenii nationali romanesti ramasi intr-o captura de text (capture.js + normcap.py).
//
//   node dev-tools/eu-tools/natterms.js <captura.json> [--list] [--json out.json] [--diff inainte.json]
//
// Numara, pe limba (ro / en) si pe termen, randurile capturii care contin termenul: paginile cu taburile lor si documentele
// Word. Un rand repetat pe mai multe taburi ale aceleiasi pagini se numara de fiecare data (asa il vede utilizatorul), iar
// „distincte” numara sirurile o singura data. Pagina „Versiuni” (changelog) nu intra: istoricul pomeneste CPIAAM si DSP
// ca istorie, nu ca interfata.
//
// In editia EU numarul e ce ramane de facut; in editia RO aceiasi termeni sunt corecti (captura RO e controlul: numarul ei
// nu trebuie sa scada). Fiecare punct al etapei 0.39 declara cu cat scade numarul editiei EU, pe termen si limba (--diff).
//
// EXCEPTII: un rand care contine termenul, dar e corect si in editia EU, se trece aici cu motivul (regex pe randul intreg; `page`,
// cand e dat, restrange exceptia la pagina capturii). Nu sunt exceptii: „IAAM” (termenul romanesc pentru HAI) nu e in lista de
// termeni, iar ORD prinde „OMS” doar urmat de un numar de ordin (cel putin trei cifre), deci „OMS 5 momente” (OMS = WHO in
// romana) nu e numarat. Randurile exceptate se numara separat („exceptate”) si se listeaza cu --list.
'use strict';
const fs = require('fs');

const TERMS = {
  DSP:    /\bDSP\b/,
  CPIAAM: /CPIAAM/,                                    // si „CPIAAM Manager”, „CPIAAM_data.json”
  APCI:   /\bAPCI\b/,
  ORD:    /\bOrd\.|\bOMS \d{3,}|\b1101\/2016\b|\b1226\/2012\b|\bOrdinul\b|\b[Tt]he order\b/,   // OMS + numarul ordinului; „OMS 5 momente” (OMS = WHO) nu
  ANMCS:  /\bANMCS\b/,
  INSP:   /\bINSP\b/,
  FIGURA: /\bFigur[ae] [1-3]\b/
};
const EXCEPT = [
  // 0.40 (M2b, decizia lui Fable): etichetele valorilor nationale din editorul de profil (Configurare → Tara, sectiunea Metode). Numesc
  // tara si actul pe care il alege profilul; sunt textul unui editor de date, nu text national in interfata. Doar pe pagina config.
  { term: 'ORD', page: 'config', re: /^Romania — /, why: 'eticheta unei valori nationale in cardul Tara (sectiunea Metode)' },
  { term: 'FIGURA', page: 'config', re: /^Romania — /, why: 'eticheta unei valori nationale in cardul Tara (sectiunea Metode)' },
  // 0.40 (M5b, decizia lui Fable): pagina „Securitate si date”, sectiunea 10, se vede mereu in editia EU; „CPIAAM Management” e numele aplicatiei
  // de la care se pleaca (si bazele / cheile ei: CPIAAM4, cpiaam_, CPIAAM_FH). Pagina nu e azi in captura; exceptia ramane pentru cand intra.
  { term: 'CPIAAM', page: 'securitate', re: /CPIAAM Management|CPIAAM4|cpiaam_|CPIAAM_FH|cpiaam-management/i, why: 'numele aplicatiei de la care se pleaca (Securitate, sectiunea 10)' }
];
const SKIP_PAGES = new Set(['changelog']);

function units(cap, lang) {
  const out = [];   // [eticheta, text]
  const t = (cap.text || {})[lang] || {};
  for (const p of Object.keys(t)) {
    if (SKIP_PAGES.has(p)) continue;
    const v = t[p];
    if (typeof v === 'string') { out.push([p, v]); continue; }
    if (v && typeof v.main === 'string') out.push([p, v.main]);
    if (v && v.tabs) for (const k of Object.keys(v.tabs)) out.push([p + ' › ' + k, v.tabs[k]]);
  }
  const d = (cap.docs || {})[lang] || {};
  for (const g of Object.keys(d)) if (d[g] && typeof d[g].text === 'string') out.push(['Word: ' + g, d[g].text]);
  return out;
}

function count(cap) {
  const res = {};
  for (const lang of ['ro', 'en']) {
    const L = res[lang] = {};
    for (const term of Object.keys(TERMS)) L[term] = { lines: 0, distinct: 0, where: {}, strings: {}, excepted: {} };
    for (const [unit, text] of units(cap, lang)) {
      const page = unit.replace(/ › .*$/, '');
      for (const line of String(text).split('\n')) {
        const s = line.trim();
        if (!s) continue;
        for (const term of Object.keys(TERMS)) {
          if (!TERMS[term].test(s)) continue;
          const c = L[term];
          const ex = EXCEPT.find(e => e.term === term && (!e.page || e.page === page) && e.re.test(s));
          if (ex) { c.excepted[s] = ex.why; continue; }
          c.lines++;
          c.where[page] = (c.where[page] || 0) + 1;
          c.strings[s] = (c.strings[s] || 0) + 1;
        }
      }
    }
    for (const term of Object.keys(TERMS)) L[term].distinct = Object.keys(L[term].strings).length;
  }
  return res;
}

function main() {
  const a = process.argv.slice(2);
  const file = a.find(x => !x.startsWith('--') && a[a.indexOf(x) - 1] !== '--json' && a[a.indexOf(x) - 1] !== '--diff');
  if (!file) { console.error('folosire: natterms.js <captura.json> [--list] [--json out.json] [--diff inainte.json]'); process.exit(2); }
  const opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const cap = JSON.parse(fs.readFileSync(file, 'utf8'));
  const res = count(cap);
  const prev = opt('--diff') ? JSON.parse(fs.readFileSync(opt('--diff'), 'utf8')).counts : null;
  const ed = (cap.meta && cap.meta.title) || file;
  console.log('Termeni nationali — ' + ed + (prev ? '  (fata de ' + opt('--diff') + ')' : ''));
  for (const lang of ['ro', 'en']) {
    let tot = 0, totp = 0;
    const row = Object.keys(TERMS).map(t => {
      const n = res[lang][t].lines; tot += n;
      const p = prev ? prev[lang][t].lines : null; if (prev) totp += p;
      return t + ' ' + n + (prev && p !== n ? ' (' + (n - p > 0 ? '+' : '') + (n - p) + ')' : '') + '/' + res[lang][t].distinct;
    }).join('  ');
    console.log('  ' + lang + ': ' + tot + (prev && totp !== tot ? ' (' + (tot - totp > 0 ? '+' : '') + (tot - totp) + ')' : '') +
      ' randuri   [termen randuri/distincte]  ' + row);
    const exc = Object.keys(TERMS).reduce((n, t) => n + Object.keys(res[lang][t].excepted).length, 0);
    if (exc) console.log('      exceptate (EXCEPT, distincte): ' + exc);
    if (a.includes('--list')) for (const t of Object.keys(TERMS)) {
      const c = res[lang][t]; if (!c.lines) continue;
      console.log('    ' + t + ' — ' + Object.entries(c.where).map(([p, n]) => p + ' ' + n).join(', '));
      for (const [s, n] of Object.entries(c.strings)) console.log('      ' + (n > 1 ? n + '× ' : '') + s.slice(0, 200));
    }
    if (a.includes('--list')) for (const t of Object.keys(TERMS)) for (const [s, why] of Object.entries(res[lang][t].excepted))
      console.log('    exceptat ' + t + ': ' + s.slice(0, 160) + '  — ' + why);
  }
  if (opt('--json')) {
    const slim = {};
    for (const lang of ['ro', 'en']) { slim[lang] = {}; for (const t of Object.keys(TERMS)) slim[lang][t] = { lines: res[lang][t].lines, distinct: res[lang][t].distinct, where: res[lang][t].where }; }
    fs.writeFileSync(opt('--json'), JSON.stringify({ capture: file, title: ed, counts: slim }, null, 1));
  }
}
if (require.main === module) main();
module.exports = { TERMS, EXCEPT, count, units };
