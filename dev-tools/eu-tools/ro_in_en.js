// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Counts visible lines that are still Romanian when the UI language is English.
const d = require(process.argv[2]);
const RO = /[ăâîșşțţĂÂÎȘŞȚŢ]|\b(si|sau|pentru|sectie|sectia|sectii|din|care|este|sunt|fara|cu|la|pe|nu|anul|luna|date|datele|raport|raportare|cazuri|numar|total|valoare|adauga|sterge|salveaza|anuleaza|inchide|genereaza|configurare|spital|pacient|fisa|ancheta|germen|proba|probe|conform|neconform|masuri|responsabil|termen|observatii|incarca|importa|exporta|lunar|trimestrial|anual)\b/i;
const EN = /\b(the|and|or|for|with|this|that|from|are|is|to|of|in|on|by|not|no|all|add|delete|save|cancel|report|ward|patient|sample|date|year|month|total|rate|cases|data|file|import|export|generate)\b/i;
const rows = [];
for (const [pg, e] of Object.entries(d.text.en)) {
  const units = pg === '_sidebar' ? [e] : [e.main, ...Object.values(e.tabs)];
  const lines = [...new Set(units.join('\n').split('\n').map(s => s.trim()).filter(s => s.length > 3 && /[a-z]/i.test(s)))];
  const ro = lines.filter(l => RO.test(l) && !(EN.test(l) && !/[ăâîșşțţ]/i.test(l) && (l.match(RO) || [''])[0].length < 3));
  rows.push([pg, lines.length, ro.length, ro.slice(0, 3)]);
}
rows.sort((a, b) => b[2] - a[2]);
let T = 0, R = 0;
for (const [pg, n, r, ex] of rows) { T += n; R += r; console.log(pg.padEnd(14), String(r).padStart(4), '/', String(n).padEnd(5), Math.round(100 * r / Math.max(1, n)) + '%', ' e.g.', ex.map(x => x.slice(0, 60)).join(' | ')); }
console.log('TOTAL', R, '/', T, Math.round(100 * R / T) + '% of distinct EN-mode lines look Romanian');
