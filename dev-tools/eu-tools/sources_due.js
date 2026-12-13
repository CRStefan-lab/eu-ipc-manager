// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// sources_due.js (1.0 G5-i1) — intrarile registrului surselor (src/js/sources.js) scadente la o data, pentru verificarea programata de dupa 1.0.
// Regula (dupa `cadence` si `lastChecked`; null = niciodata verificat = scadent):
//   annual-jan  din ianuarie, daca ultima verificare e dintr-un an anterior;   annual-nov  din noiembrie, la fel;
//   biennial    la 24 de luni de la ultima verificare;                         irregular   la 6 luni (reamintire);   none  niciodata.
// Pentru fiecare: editia din registru, adresa de verificat si locurile din cod. Unealta citeste, nu scrie: `lastChecked` il muta doar cine a facut
// verificarea, in acelasi commit cu schimbarea editiei (daca e cazul).
// Uz: node dev-tools/eu-tools/sources_due.js [AAAA-LL-ZZ] [--json] [--all]
'use strict';
const { loadSources } = require('./sources_check.js');
const args = process.argv.slice(2), today = args.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a)) || new Date().toISOString().slice(0, 10);
const months = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)) - (+b.slice(8, 10) < +a.slice(8, 10) ? 1 : 0);
function due(s, d) {
  if (s.cadence === 'none') return false;
  if (!s.lastChecked) return true;
  const y = +d.slice(0, 4), m = +d.slice(5, 7), ly = +s.lastChecked.slice(0, 4);
  if (s.cadence === 'annual-jan') return ly < y && m >= 1;
  if (s.cadence === 'annual-nov') return (ly < y && m >= 11) || (ly < y - 1);
  if (s.cadence === 'biennial') return months(s.lastChecked, d) >= 24;
  if (s.cadence === 'irregular') return months(s.lastChecked, d) >= 6;
  return true;
}
module.exports = { due };
if (require.main === module) {
  const S = loadSources(), list = args.includes('--all') ? S : S.filter(s => due(s, today));
  const rows = list.map(s => ({ id: s.id, name: s.name, edition: s.edition, cadence: s.cadence, lastChecked: s.lastChecked, checkUrl: s.checkUrl,
    code: s.code.map(c => c.file + ' (' + c.at + ')'), due: due(s, today) }));
  if (args.includes('--json')) { console.log(JSON.stringify({ date: today, due: rows }, null, 1)); process.exit(0); }
  console.log('Surse scadente la ' + today + ': ' + rows.filter(r => r.due).length + ' din ' + S.length);
  rows.forEach(r => console.log((r.due ? '  * ' : '    ') + r.id + ' — ' + r.edition + ' [' + r.cadence + ', verificat: ' + (r.lastChecked || 'niciodata') + ']\n      ' + r.checkUrl + '\n      ' + r.code.join('; ')));
}
