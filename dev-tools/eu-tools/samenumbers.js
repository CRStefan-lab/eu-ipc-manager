// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// English demo check: the same records must give the same numbers. Compares two captures (capture.js) of the
// same build, one loaded with demo_data.json and one with demo_data_en.json, in the same UI language: for every
// page, tab and Word document, the multiset of numbers in the text. Text differs (that is the translation);
// a number that differs means a value the app computes from text (a device name, a sample type, a category)
// is no longer recognised in English.
// Usage: node samenumbers.js <capture_ro_demo.json> <capture_en_demo.json> [lang=en]
const fs = require('fs');
const [a, b, lang = 'en'] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(a, 'utf8')), B = JSON.parse(fs.readFileSync(b, 'utf8'));
// dates, times, years and ids are not results; keep decimals and integers of 2+ significant use
const nums = t => (String(t || '').replace(/\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4}/g, ' ').replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ').replace(/\b\d{1,2}:\d{2}\b/g, ' ')
  .match(/\d+(?:[.,]\d+)*/g) || []).map(x => x.replace(/,/g, ''));
const units = cap => {
  const out = {};
  const T = (cap.text || {})[lang] || {};
  Object.keys(T).forEach(pg => {
    const e = T[pg];
    if (typeof e === 'string') { out[pg] = e; return; }
    out[pg + ' main'] = e.main;
    Object.keys(e.tabs || {}).forEach(t => { out[pg + ' tab ' + t.slice(0, 40)] = e.tabs[t]; });
  });
  const D = (cap.docs || {})[lang] || {};
  Object.keys(D).forEach(g => { out['DOC ' + g] = D[g].text; });
  return out;
};
const ua = units(A), ub = units(B);
let same = 0, diff = 0;
Object.keys(ua).forEach(k => {
  if (!(k in ub)) { console.log('### only in A: ' + k); diff++; return; }
  const ca = {}, cb = {};
  nums(ua[k]).forEach(n => { ca[n] = (ca[n] || 0) + 1; });
  nums(ub[k]).forEach(n => { cb[n] = (cb[n] || 0) + 1; });
  const keys = new Set([...Object.keys(ca), ...Object.keys(cb)]);
  const d = [...keys].filter(n => (ca[n] || 0) !== (cb[n] || 0)).map(n => n + ' (' + (ca[n] || 0) + '→' + (cb[n] || 0) + ')');
  if (d.length) { diff++; console.log('### ' + k + ': ' + d.slice(0, 25).join(', ') + (d.length > 25 ? ' … +' + (d.length - 25) : '')); } else same++;
});
Object.keys(ub).filter(k => !(k in ua)).forEach(k => { console.log('### only in B: ' + k); diff++; });
console.log('units with the same numbers: ' + same + ', different: ' + diff);
