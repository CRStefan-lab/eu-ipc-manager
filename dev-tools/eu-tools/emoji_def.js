// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Cititorul Node al definitiei unice a emoji-urilor (emoji_ranges.json, scris de emoji_ranges_gen.js). Il folosesc testul „zero emoji”
// din test_xdr_engine.js si check_translation.js --strip-emoji; normcap.py citeste acelasi JSON. Nimic de aici nu foloseste
// \p{Extended_Pictographic}: rezultatul nu depinde de tabelele Unicode ale motorului (fix-ul 47a, 0.33).
const J = require('./emoji_ranges.json');
const R = J.ranges;
function isEmoji(cp) { let lo = 0, hi = R.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (cp < R[m][0]) hi = m - 1; else if (cp > R[m][1]) lo = m + 1; else return true; } return false; }
const BS = String.fromCharCode(92), U = c => BS + 'u{' + c.toString(16) + '}';
// clasa de caractere pentru RegExp cu flag-ul u: [\u{...}-\u{...}...]
const CLASS = '[' + R.map(([a, b]) => a === b ? U(a) : U(a) + '-' + U(b)).join('') + ']';
const FE0F = BS + 'u{fe0f}';
// emoji + selectorul de varianta + un spatiu (regula de scoatere din check_translation si normcap)
const stripRe = () => new RegExp(CLASS + FE0F + '? ?', 'gu');
const count = s => { let n = 0; for (const ch of String(s)) if (isEmoji(ch.codePointAt(0))) n++; return n; };
module.exports = { isEmoji, CLASS, stripRe, count, ranges: R, keep: J.keep, extra: J.extra };
