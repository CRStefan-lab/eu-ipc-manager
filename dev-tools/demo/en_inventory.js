// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Lists every text field of the given stores of dev-tools/demo_data.json with its distinct values, as the
// paths of dev-tools/demo/en/*.json are written (list[] for arrays). For writing or checking the English demo.
// Usage: node dev-tools/demo/en_inventory.js <store|config> [...] [--all]   (--all: every value, not the first 40)
const d = require('../demo_data.json');
const args = process.argv.slice(2).filter(a => a !== '--all');
const all = process.argv.indexOf('--all') >= 0;
const by = {};
const walk = (store, v, p) => {
  if (typeof v === 'string') { if (/[A-Za-z]/.test(v)) { const k = store + '.' + p; (by[k] = by[k] || new Map()).set(v, ((by[k] && by[k].get(v)) || 0) + 1); } }
  else if (Array.isArray(v)) v.forEach(x => walk(store, x, p + '[]'));
  else if (v && typeof v === 'object') Object.keys(v).forEach(k => walk(store, v[k], p ? p + '.' + k : k));
};
args.forEach(s => { if (s === 'config') walk('config', d.config, ''); else (d[s] || []).forEach(r => walk(s, r, '')); });
Object.keys(by).sort().forEach(k => {
  const vals = [...by[k].keys()];
  console.log('\n## ' + k + '  (' + vals.length + ' distinct)');
  (all ? vals : vals.slice(0, 40)).forEach(v => console.log('  ' + JSON.stringify(v)));
  if (!all && vals.length > 40) console.log('  ... +' + (vals.length - 40));
});
