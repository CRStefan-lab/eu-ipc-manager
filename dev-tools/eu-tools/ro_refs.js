// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Lists RO-specific references that live in STRING literals (user-visible), not comments.
const acorn = require('acorn'), walk = require('acorn-walk'), fs = require('fs'), path = require('path');
const root = process.argv[2];
const PATS = [
  ['DSP', /\bDSP\b/], ['INSP', /\bINSP\b/], ['CNSCBT', /CNSCBT/], ['ANMCS', /ANMCS/],
  ['OMS', /\bOMS\b/], ['Ord', /\bOrd(\.|in)/i], ['1101', /1101\/2016|\b1101\b/], ['1226', /1226\/2012|\b1226\b/],
  ['1761', /1761\/2021|\b1761\b/], ['CNP', /\bCNP\b/], ['Ministerul', /Minister(ul)?\s+S/i], ['MS', /\bM\.?S\.?\b(?=[\s,.)])/],
  ['judet', /jude[tţț]/i], ['HG', /\bH\.?G\.?\s*\d/], ['Lege', /\bLeg(ea|ii)\s+\d/i], ['CNAS', /CNAS|SIUI|\bDRG\b/],
  ['APM', /\bAPM\b/], ['Romania', /Rom[aâ]ni/i], ['Anexa', /\bAnex[ae]\s*\d/i], ['Figura', /\bFigur[ai]\s*\d/i],
  ['HelicsWin', /Helic[s]?Win/i], ['RON', /\bRON\b|\blei\b/],
];
const files = [];
(function rec(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) rec(p); else if (p.endsWith('.js') && !p.includes('/lib/')) files.push(p); } })(root);
const out = {}; const perFile = {};
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', locations: true, allowHashBang: true }); } catch (e) { console.error('PARSE FAIL', f, e.message); continue; }
  const strs = [];
  walk.full(ast, n => {
    if (n.type === 'Literal' && typeof n.value === 'string') strs.push([n.loc.start.line, n.value]);
    if (n.type === 'TemplateElement') strs.push([n.loc.start.line, n.value.cooked || '']);
  });
  for (const [line, s] of strs) for (const [k, re] of PATS) {
    const m = s.match(re); if (!m) continue;
    const i = m.index; const snip = s.slice(Math.max(0, i - 50), i + 60).replace(/\s+/g, ' ');
    (out[k] = out[k] || []).push(path.relative(root, f) + ':' + line + '  ' + snip);
    const rf = path.relative(root, f); perFile[rf] = perFile[rf] || {}; perFile[rf][k] = (perFile[rf][k] || 0) + 1;
  }
}
const summary = Object.entries(out).map(([k, v]) => k + ': ' + v.length).join(', ');
console.log('STRING-LEVEL HITS:', summary);
console.log(JSON.stringify(perFile, null, 0).replace(/\},/g, '},\n'));
fs.writeFileSync(process.argv[3], Object.entries(out).map(([k, v]) => '### ' + k + ' (' + v.length + ')\n' + v.join('\n')).join('\n\n'));
