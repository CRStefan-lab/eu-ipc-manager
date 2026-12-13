// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.41 (P0) - comutatoarele de structura devenite constante la 0.40 M7 si codul mort de sub ele (CURATARE_0.41.md).
//   node dev-tools/eu-tools/dead_switch.js [--list] [--json out.json] [--check C,R,D]
// Numara, pe src/js (fara CHANGELOG din ajutor.js si fara comentarii):
//   C = aparitiile comutatoarelor: profileOn, acSkel, atpEuEd, migOn, _xdrPfOn (orice identificator, si definitia), MAN_IF.euDates /
//       MAN_IF.currency, copiile locale (_euEd in config_page.js, _skel in autocontrol.js, _pf in consum_atb.js, prof in dashboard.js) si
//       COUNTRY.app.defaultLang==='en' in afara garzilor D1;
//   R = ramurile moarte (maximale): if / ?: / && / || cu test constant, regula de flux (acelasi test dupa un if care a iesit cu return) si
//       starea declarata a paginii Autocontrol (STARE, mai jos);
//   D = definitiile de nivel de sus (functii, variabile) la care toate referintele sunt in cod mort (punct fix; numele din onclick-urile
//       scrise ca text se socotesc referinte; CHANGELOG nu).
// Garzile D1 (decizia din 02.11.2026: raman) se listeaza separat si nu intra in C / R: rezerva `typeof _seedEn==='function'?_seedEn():
// COUNTRY.app.defaultLang==='en'` (fisierul incarcat fara config.js: lis_shape, ro_suite, generatoarele demo) si `_seedEn()` insusi.
// --check C,R,D: iese cu 1 daca numerele difera (criteriul 9 al fiecarui punct din 0.41). La 0.40 (7c369ba): 145,39,15; dupa P8: 0,0,0.
// Masuratoarea la rulare (ca nimic din R / D nu ruleaza): cov_preload.js + covsum.js, README.
const path = require('path'), fs = require('fs');
const acorn = require('acorn'), walk = require('acorn-walk');
const REPO = path.join(__dirname, '..', '..'), SRC = path.join(REPO, 'src', 'js');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const files = []; (function rd(d) { fs.readdirSync(d).sort().forEach(f => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) rd(p); else if (f.endsWith('.js')) files.push(p); }); })(SRC);
const rel = f => path.relative(REPO, f).split(path.sep).join('/');
const SW_FN = new Set(['profileOn', 'acSkel', 'atpEuEd', 'migOn', '_xdrPfOn']);
const SW_VAR = { 'config_page.js': ['_euEd'], 'autocontrol.js': ['_skel'], 'consum_atb.js': ['_pf'], 'dashboard.js': ['prof'] };
const SRCS = {}; const src = f => SRCS[f] || (SRCS[f] = fs.readFileSync(f, 'utf8').replace(/<\/script>[\s\S]*$/, ''));   // init.js se termina cu </script>
const lineOf = (f, i) => src(f).slice(0, i).split('\n').length;
const isDefLang = (f, n) => n && n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator) && n.left.type === 'MemberExpression' &&
  src(f).slice(n.left.start, n.left.end) === 'COUNTRY.app.defaultLang' && n.right.type === 'Literal' && n.right.value === 'en';
const isTypeofFn = (n, names) => n && n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator) && n.left.type === 'UnaryExpression' &&
  n.left.operator === 'typeof' && n.left.argument.type === 'Identifier' && names.has(n.left.argument.name) && n.right.type === 'Literal' && n.right.value === 'function';
// ── evaluarea testelor ──
let TEST = false;   // intr-un test de if: X && fals = fals (X sunt comparatii, fara efecte)
function ev(n, f, sw) {
  if (!n) return;
  switch (n.type) {
    case 'CallExpression':
      if (n.callee.type === 'Identifier' && SW_FN.has(n.callee.name) && !n.arguments.length) { sw.add(n.callee.name + '()'); return true; }
      if (n.callee.type === 'MemberExpression' && n.callee.object.name === 'MAN_IF' && /^(euDates|currency)$/.test(n.callee.property.name)) { sw.add('MAN_IF.' + n.callee.property.name); return true; }
      return;
    case 'Identifier': if ((SW_VAR[path.basename(f)] || []).includes(n.name)) { sw.add(n.name); return true; } return;
    case 'UnaryExpression': if (n.operator === '!') { const v = ev(n.argument, f, sw); return v === undefined ? undefined : !v; } return;
    case 'LogicalExpression': {
      const l = ev(n.left, f, sw);
      if (n.operator === '&&') { if (l === false) return false; if (l === true) return ev(n.right, f, sw); if (TEST && ev(n.right, f, sw) === false) return false; return; }
      if (n.operator === '||') { if (l === true) return true; if (l === false) return ev(n.right, f, sw); if (TEST && ev(n.right, f, sw) === true) return true; return; }
      return;
    }
    case 'BinaryExpression': {
      let hit = false;
      if (isTypeofFn(n, SW_FN)) hit = true;
      else if (isTypeofFn(n, new Set(['_seedEn']))) { hit = true; sw.add('typeof _seedEn'); }
      else if (isDefLang(f, n)) { hit = true; sw.add('COUNTRY.app.defaultLang'); }
      if (hit) { if (n.operator[0] === '=') return true; return false; }
      return;
    }
    case 'ConditionalExpression': { const t = ev(n.test, f, sw); if (t === undefined) return; return ev(t ? n.consequent : n.alternate, f, sw); }
  }
}
function evT(n, f, sw) { TEST = true; try { return ev(n, f, sw); } finally { TEST = false; } }
function fold(n, f) {
  const v = evT(n, f, new Set()); if (v !== undefined) return String(v);
  if (n.type === 'LogicalExpression') {
    const a = fold(n.left, f), b = fold(n.right, f);
    if (n.operator === '&&') { if (a === 'true') return b; if (b === 'true') return a; }
    if (n.operator === '||') { if (a === 'false') return b; if (b === 'false') return a; }
    return '(' + a + n.operator + b + ')';
  }
  return src(f).slice(n.start, n.end).replace(/\s+/g, '');
}
const exits = st => !!st && (st.type === 'ReturnStatement' || st.type === 'ThrowStatement' || (st.type === 'BlockStatement' && st.body.some(exits)));
// Starea paginii (nu se deduce din constante): in rAuto, cat timp `_skel` muta 'probe' pe 'prezentare', ramura `else if(_autoTab==='probe')`
// nu se mai atinge. Recunoscuta dupa forma, nu dupa numarul liniei; dispare odata cu remaparea (P1).
const STARE = [{ file: 'src/js/autocontrol.js', fn: 'rAuto', remap: "if(_skel&&(_autoTab==='probe'||_autoType==='micro'))_autoTab='prezentare'", test: "_autoTab==='probe'" }];
// ── parcurgerea ──
const asts = {}, dead = [], guards = [], lit = [];
files.forEach(f => {
  let ast; try { ast = acorn.parse(src(f), { ecmaVersion: 'latest', sourceType: 'script', allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true }); }
  catch (e) { console.error('EROARE parse ' + rel(f) + ': ' + e.message); process.exit(2); }
  asts[f] = ast;
  const add = (node, kind, sw, test) => {
    if (!node) return; const s = [...sw];
    const rec = { file: rel(f), start: node.start, end: node.end, kind, sw: s.join(','), line: lineOf(f, node.start), endLine: lineOf(f, node.end), testLine: lineOf(f, test.start), chars: node.end - node.start, text: src(f).slice(node.start, node.end) };
    if (s.length === 1 && s[0] === 'typeof _seedEn') guards.push(rec); else dead.push(rec);
  };
  walk.full(ast, n => {
    if (n.type === 'BlockStatement' || n.type === 'Program') {
      const seen = new Set();
      n.body.forEach(st => {
        if (st.type !== 'IfStatement') return; let cur = st; const chain = new Set(seen);
        while (cur && cur.type === 'IfStatement') { const k = fold(cur.test, f); if (chain.has(k)) add(cur.consequent, 'flux', new Set(['flux: ' + k]), cur); chain.add(k); cur = cur.alternate; }
        if (!st.alternate && exits(st.consequent)) { const sw = new Set(); evT(st.test, f, sw); if (sw.size) seen.add(fold(st.test, f)); }
      });
    }
    if (n.type === 'IfStatement') { const sw = new Set(), v = evT(n.test, f, sw); if (v === true) add(n.alternate, 'if-else', sw, n); else if (v === false) add(n.consequent, 'if-then', sw, n); }
    else if (n.type === 'ConditionalExpression') { const sw = new Set(), v = ev(n.test, f, sw); if (v !== undefined) add(v ? n.alternate : n.consequent, '?:', sw, n); }
    else if (n.type === 'LogicalExpression') { const sw = new Set(), v = ev(n.left, f, sw); if (n.operator === '&&' && v === false) add(n.right, '&&', sw, n); else if (n.operator === '||' && v === true) add(n.right, '||', sw, n); }
  });
  STARE.filter(s => s.file === rel(f)).forEach(s => {
    walk.full(ast, n => {
      if (n.type !== 'FunctionDeclaration' || !n.id || n.id.name !== s.fn) return;
      const body = src(f).slice(n.start, n.end); if (body.replace(/\s+/g, '').indexOf(s.remap) < 0) return;
      walk.full(n, m => { if (m.type === 'IfStatement' && src(f).slice(m.test.start, m.test.end).replace(/\s+/g, '') === s.test) add(m.consequent, 'stare', new Set(['stare: ' + s.test]), m); });
    });
  });
});
// intervalele maximale
const maxi = list => { list.sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : a.start - b.start || b.end - a.end); const o = [];
  list.forEach(d => { const p = o[o.length - 1]; if (p && p.file === d.file && d.start >= p.start && d.end <= p.end) return; o.push(d); }); return o; };
// `_seedEn()` insusi (config.js) e garda D1: limba unei samante = interfata, altfel implicitul editiei
Object.entries(asts).forEach(([f, ast]) => ast.body.forEach(st => { if (st.type === 'FunctionDeclaration' && st.id.name === '_seedEn')
  guards.push({ file: rel(f), start: st.start, end: st.end, kind: 'functie', sw: 'typeof _seedEn', line: lineOf(f, st.start), endLine: lineOf(f, st.end), testLine: lineOf(f, st.start), chars: st.end - st.start, text: src(f).slice(st.start, st.end) }); }));
const outer = maxi(dead), outerG = maxi(guards);
const inDead = (file, i) => outer.some(d => d.file === file && i >= d.start && i < d.end);
// CHANGELOG (ajutor.js) e istoric, nu cod
const CL = {}; Object.entries(asts).forEach(([f, ast]) => ast.body.forEach(st => { if (st.type === 'VariableDeclaration') st.declarations.forEach(d => { if (d.id.name === 'CHANGELOG') CL[rel(f)] = [d.start, d.end]; }); }));
const inCL = (file, pos) => CL[file] && pos >= CL[file][0] && pos < CL[file][1];
// ── definitiile si referintele ──
const defs = {};
Object.entries(asts).forEach(([f, ast]) => ast.body.forEach(st => {
  if (st.type === 'FunctionDeclaration') defs[st.id.name] = { file: rel(f), start: st.start, end: st.end, line: lineOf(f, st.start), endLine: lineOf(f, st.end), kind: 'function' };
  else if (st.type === 'VariableDeclaration') st.declarations.forEach(d => { if (d.id.type === 'Identifier') { const one = st.declarations.length === 1; defs[d.id.name] = { file: rel(f), start: one ? st.start : d.start, end: one ? st.end : d.end, line: lineOf(f, d.start), endLine: lineOf(f, d.end), kind: 'var' }; } });
}));
const refs = {}; Object.keys(defs).forEach(k => refs[k] = []);
let C = 0; const cBy = {};
Object.entries(asts).forEach(([f, ast]) => {
  const r = rel(f);
  walk.full(ast, n => {
    if (n.type === 'Identifier' && refs[n.name] && !inCL(r, n.start)) refs[n.name].push({ file: r, pos: n.start });
    if ((n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateElement') {
      if (inCL(r, n.start)) return; const t = n.type === 'Literal' ? n.value : (n.value.cooked || '');
      (t.match(/[A-Za-z_$][A-Za-z0-9_$]*/g) || []).forEach(w => { if (refs[w]) refs[w].push({ file: r, pos: n.start }); });
    }
    // aparitiile comutatoarelor (C)
    let hit = null;
    if (n.type === 'Identifier' && (SW_FN.has(n.name) || (SW_VAR[path.basename(f)] || []).includes(n.name))) hit = n.name;
    else if (n.type === 'MemberExpression' && n.object.name === 'MAN_IF' && n.property && /^(euDates|currency)$/.test(n.property.name)) hit = 'MAN_IF.' + n.property.name;
    else if (isDefLang(f, n) && !outerG.some(g => g.file === r && n.start >= g.start && n.end <= g.end)) hit = 'COUNTRY.app.defaultLang';
    if (hit && !inCL(r, n.start)) { C++; cBy[r] = cBy[r] || {}; cBy[r][hit] = (cBy[r][hit] || 0) + 1; }
  });
});
// MAN_IF.euDates: proprietatea definita in obiectul MAN_IF (manual_eu.js) e si ea o aparitie
Object.entries(asts).forEach(([f, ast]) => walk.full(ast, n => {
  if (n.type === 'VariableDeclarator' && n.id.name === 'MAN_IF' && n.init && n.init.type === 'ObjectExpression') n.init.properties.forEach(p => {
    if (p.key && /^(euDates|currency)$/.test(p.key.name)) { const r = rel(f), k = 'MAN_IF.' + p.key.name; C++; cBy[r] = cBy[r] || {}; cBy[r][k] = (cBy[r][k] || 0) + 1; } });
}));
const html = fs.readFileSync(path.join(REPO, 'src', 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
Object.keys(refs).forEach(k => { if (new RegExp('\\b' + k.replace(/\$/g, '\\$') + '\\b').test(html)) refs[k].push({ file: 'src/index.html', pos: 0 }); });
const deadFn = new Set(); const inDef = (nm, r) => { const d = defs[nm]; return r.file === d.file && r.pos >= d.start && r.pos < d.end; };
const inDeadFn = r => [...deadFn].some(nm => { const d = defs[nm]; return r.file === d.file && r.pos >= d.start && r.pos < d.end; });
for (let ch = true; ch;) { ch = false; Object.keys(defs).forEach(nm => {
  if (deadFn.has(nm) || SW_FN.has(nm)) return; const rs = refs[nm].filter(r => !inDef(nm, r)); if (!rs.length) return;
  if (rs.every(r => r.file !== 'src/index.html' && (inDead(r.file, r.pos) || inDeadFn(r)))) { deadFn.add(nm); ch = true; } }); }
const D = [...deadFn].map(nm => Object.assign({ name: nm, lines: defs[nm].endLine - defs[nm].line + 1, chars: defs[nm].end - defs[nm].start }, defs[nm])).sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line);
const R = outer.map(d => Object.assign({ lines: d.endLine - d.line + 1 }, d));
// ── raport ──
const one = s => s.replace(/\s+/g, ' ');
console.log('Comutatoare de structura (C): ' + C + ' aparitii; ramuri moarte (R): ' + R.length + ' (' + R.reduce((a, d) => a + d.chars, 0) + ' car); definitii moarte (D): ' +
  D.length + ' (' + D.reduce((a, d) => a + d.lines, 0) + ' linii)');
if (args.includes('--list')) {
  console.log('\nC pe fisier:'); Object.keys(cBy).sort().forEach(f => console.log('  ' + f + '  ' + Object.entries(cBy[f]).map(([k, v]) => k + ' ' + v).join(', ')));
  console.log('\nR:'); R.forEach(d => console.log('  ' + d.file + ':' + d.line + (d.endLine > d.line ? '-' + d.endLine : '') + ' [' + d.kind + '] ' + d.sw + ' | ' + one(d.text).slice(0, 110)));
  console.log('\nD:'); D.forEach(d => console.log('  ' + d.file + ':' + d.line + ' ' + d.name + ' (' + d.kind + ', ' + d.lines + ' linii)'));
}
console.log('Garzile D1 (raman, nu se numara): ' + outerG.length + (outerG.length ? ' — ' + outerG.map(g => g.file.replace('src/js/', '') + ':' + g.line).join(', ') : ''));
const jo = opt('--json'); if (jo) fs.writeFileSync(jo, JSON.stringify({ C, cBy, dead: R, deadFn: D, guards: outerG }, null, 1));
const ck = opt('--check'); if (ck) { const [c, r, d] = ck.split(',').map(Number);
  if (c !== C || r !== R.length || d !== D.length) { console.log('ESEC --check: asteptat ' + ck + ', masurat ' + [C, R.length, D.length].join(',')); process.exit(1); }
  console.log('--check ' + ck + ': OK'); }
