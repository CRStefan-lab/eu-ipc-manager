// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Merges msg_en/*.json (Romanian key -> English) into MSG_EN in data_lang.js, keeping CRLF.
// Existing keys win; a batch that proposes a different English for an existing key is reported, not applied.
const fs = require('fs'), path = require('path');
// Usage: node merge_msg.js <dir-with-json> [--write]
const DL = path.join(__dirname, '..', '..', 'src', 'js', 'data_lang.js'), DIR = process.argv[2];
let src = fs.readFileSync(DL, 'utf8');
const COUNTRY = new Function(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'js', 'country', 'eu.js'), 'utf8') + ';return COUNTRY')();
const { MSG_EN } = new Function('COUNTRY', src + ';return {MSG_EN}')(COUNTRY);
const add = {}, conflicts = [], dup = [];
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort()) {
  let obj; try { obj = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { console.error('BAD JSON', f, e.message); process.exitCode = 1; continue; }
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v !== 'string' || !v.trim()) { console.error('EMPTY', f, k); continue; }
    if (MSG_EN[k] !== undefined) { if (MSG_EN[k] !== v) conflicts.push(f + ': ' + k.slice(0, 60) + ' | kept: ' + MSG_EN[k].slice(0, 50) + ' | proposed: ' + v.slice(0, 50)); continue; }
    if (add[k] !== undefined && add[k] !== v) { dup.push(f + ': ' + k.slice(0, 60)); continue; }
    add[k] = v;
  }
}
const q = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n') + "'";
const lines = Object.entries(add).map(([k, v]) => '  ' + q(k) + ':' + q(v) + ',');
const anchor = 'const MSG_EN={\r\n';
if (!src.includes(anchor)) throw new Error('MSG_EN anchor not found');
if (lines.length) src = src.replace(anchor, () => anchor + '  // traduceri adaugate cu dev-tools/eu-tools/merge_msg.js\r\n' + lines.join('\r\n') + '\r\n');
if (process.argv[3] === '--write') fs.writeFileSync(DL, src);
const check = new Function('COUNTRY', src + ';return {MSG_EN}')(COUNTRY).MSG_EN;
const miss = Object.keys(add).filter(k => check[k] !== add[k]);
console.log('new entries:', lines.length, '| conflicts (existing kept):', conflicts.length, '| cross-batch duplicates:', dup.length, '| roundtrip mismatches:', miss.length, process.argv[3] === '--write' ? '| WRITTEN' : '| dry run');
conflicts.slice(0, 20).forEach(c => console.log('  conflict', c)); dup.slice(0, 20).forEach(c => console.log('  dup', c));
