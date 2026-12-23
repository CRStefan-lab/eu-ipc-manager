// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// esc_static.js (1.3) — perechea rapida a lui esc_probe.js, pentru suita: citeste src/js si cauta un text salvat pus intr-un sir HTML fara esc().
// Text salvat = functiile care intorc un nume, o data sau un termen din date (TEXT_FN), orice CFG.<cheie> si orice camp de inregistrare care in
// datele demo tine text (numele campului, citit din demo_data*.json). Se uita doar la sirurile care contin marcaj HTML, prin concatenari, ternare si ||.
// Un loc care nu are nevoie (cod inchis, text fara marcaj) se trece in OK, cu motivul. esc_probe.js ramane dovada in pagina; acesta doar pazeste.
// Uz: node dev-tools/eu-tools/esc_static.js [--list]   (iesire 1 daca gaseste ceva)
'use strict';
const fs = require('fs'), path = require('path'), acorn = require('acorn');
const ROOT = path.join(__dirname, '..', '..'), JS = path.join(ROOT, 'src', 'js');
const TEXT_FN = /^(fmtDate|rSec|rProbe|rInf|rBioProd|rDocCat|rGerm|sn|_secDisplayName|_secFileName|atbLabel|atbName|_cfgItemName|atpSampleName|_audCatName|_audItemText|_audRef|iaamValLabel|bioUnitLabel|_objLabel|_objUnitLabel|getUserInitials|getCurrentUser|labSampleLabel|rfLabel|cpv|phDir|_team|_teamAl|_teamBy|_teamTag|_roTerm|profileOverride|_esacCC)$/;
// campurile de text ale inregistrarilor, dupa demo (o valoare cu cel putin doua litere)
const FIELDS = new Set();
for (const d of ['demo_data.json', 'demo_data_en.json']) (function w(v, k) {
  if (typeof v === 'string') { if (k && /[A-Za-z]{2}/.test(v)) FIELDS.add(k); }
  else if (Array.isArray(v)) v.forEach(x => w(x, k));
  else if (v && typeof v === 'object') for (const q in v) w(v[q], q);
})(JSON.parse(fs.readFileSync(path.join(ROOT, 'dev-tools', d), 'utf8')), '');
// fisiere fara text din date in marcaj: datele statice, licentele, manualul copiat, generatoarele Word (docx nu e HTML)
const SKIP_FILE = /^(data_|licenses|icons|sources|manual\.js|init\.js$)/;
const HTML = /<\/?(a|b|i|p|br|hr|div|span|strong|em|td|tr|th|h[1-6]|li|ul|ol|small|label|button|input|textarea|select|details|summary|option|optgroup|table|code|img)\b|^["']>|="$/i;

// locurile fara text din date, pe motiv ('fisier: cod'); o intrare care nu mai prinde nimic e raportata si ea
const OK = {};
const ok = (motiv, list) => list.forEach(k => { OK[k] = motiv; });
ok('lista fixa din cod (sabloane, tipuri, etichete, culori)', ['audituri.js: m.id', 'biocide.js: s.status', 'biocide.js: t.label', 'biocide.js: t.id', 'biocide.js: t.name_en', 'biocide.js: t.name', 'biocide.js: t.color', 'biocide.js: t.title_en',
  'biocide.js: t.title', 'config_page.js: t.id', 'config_page.js: g.id', 'config_page.js: info.name', 'config_page.js: g.color', 'dashboard.js: g.title', 'iaam.js: sec.name', 'biocide_ghid.js: l.color']);
ok('functia scapa ea textul cand il da pentru marcaj', ['pps.js: rSec(v)']);
ok('marcaj scris de modul: textul din date e scapat la apelant', ['autocontrol.js: o.title', 'helpers.js: act.label', 'helpers.js: it.label', 'helpers.js: o.title', 'helpers.js: t.label', 'play_charts.js: o.title']);
ok('numar sau stare a paginii, nesalvata', ['autocontrol.js: byLevel.mediu', 'consum_atb.js: _dddF.period', 'consum_atb.js: auto.section', 'consum_atb.js: auto.atc', 'consum_atb.js: auto.route', 'consum_atb.js: auto.doctor', 'icd.js: hp.label', 'xdr.js: b.mdr']);

// src -> [{line, code}]. Trei greseli:
//  1. text din date intr-un sir cu marcaj, fara esc(), si cand a trecut printr-o variabila locala (codul arata atunci „variabila <- textul”);
//  2. esc() in codul unui handler inline (on...="f('+esc(x)+')"): browserul il desface inainte sa ruleze codul; acolo trebuie _jsArg();
//  3. esc() intr-un text care nu e marcaj (alert, confirm, showToast, logActivity, textContent, Word): s-ar vedea „&amp;”.
const TEXT_SINK = /^(alert|confirm|prompt|showToast|logActivity|errAlert|wP|wH1|wH2|wCell)$/;
const CHAIN = /^(join|slice|filter|concat|trim|toUpperCase|toLowerCase|replace|split|sort|reverse|padStart|charAt|toString|substring)$/;
const each = (n, f) => { for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => x && typeof x.type === 'string' && f(x)); else if (v && typeof v.type === 'string') f(v); } };
const isFn = n => /Function/.test(n.type), isCat = n => (n.type === 'BinaryExpression' && n.operator === '+') || n.type === 'TemplateLiteral';
function scan(src) {
  const code = src.replace(/\n<\/script>[\s\S]*$/, '\n'), ast = acorn.parse(code, { ecmaVersion: 'latest', locations: true }), out = new Map();
  const txt = n => code.slice(n.start, n.end).replace(/\s+/g, ' ');
  // partile unei expresii care ajung in sir: concatenari, ramurile unui ternar, ||
  const parts = (n, f) => { if (!n) return; if (n.type === 'BinaryExpression' && n.operator === '+') { parts(n.left, f); parts(n.right, f); } else if (n.type === 'TemplateLiteral') n.expressions.forEach(e => parts(e, f));
    else if (n.type === 'ConditionalExpression') { parts(n.consequent, f); parts(n.alternate, f); } else if (n.type === 'LogicalExpression') { if (n.operator !== '&&') parts(n.left, f); parts(n.right, f); } else f(n); };
  const lits = n => { if (!n) return []; if (n.type === 'Literal') return [String(n.value)]; if (n.type === 'TemplateLiteral') return n.quasis.map(q => q.value.cooked); if (n.type === 'BinaryExpression') return lits(n.left).concat(lits(n.right)); if (n.type === 'ConditionalExpression') return lits(n.consequent).concat(lits(n.alternate)); return []; };
  // variabilele locale ale unei functii -> ce li se atribuie; un parametru = null (nu se stie)
  const locals = fn => { const s = {}; const par = p => { if (!p) return; if (p.type === 'Identifier') s[p.name] = null; else each(p, par); }; (fn.params || []).forEach(par);
    (function v(m) { if (isFn(m) && m !== fn) { if (m.type === 'FunctionDeclaration' && s[m.id.name] !== null) s[m.id.name] = (s[m.id.name] || []).concat(m); return; }
      if (m.type === 'VariableDeclarator' && m.id.type === 'Identifier' && s[m.id.name] !== null) { s[m.id.name] = s[m.id.name] || []; if (m.init) s[m.id.name].push(m.init); }
      else if (m.type === 'AssignmentExpression' && m.left.type === 'Identifier' && s[m.left.name]) s[m.left.name].push(m.right);
      else if (m.type === 'CallExpression' && m.callee.type === 'MemberExpression' && m.callee.property.name === 'push' && m.callee.object.type === 'Identifier' && s[m.callee.object.name]) s[m.callee.object.name].push(...m.arguments);
      each(m, v); })(fn); return s; };
  // primul text din date care ajunge nescapat in expresia n, sau null
  const raw = (n, sc, seen) => { let r = null; parts(n, x => { r = r || raw1(x, sc, seen); }); return r; };
  const raw1 = (n, sc, seen) => {
    if (n.type === 'MemberExpression') { const o = n.object; return !n.computed && ((o.type === 'Identifier' && o.name === 'CFG') || (FIELDS.has(n.property.name) && !(o.type === 'Identifier' && /^[A-Z]/.test(o.name)))) ? txt(n) : null; }
    if (n.type === 'Identifier') { for (let i = sc.length - 1; i >= 0; i--) if (n.name in sc[i]) { const d = sc[i][n.name], k = n.name + '@' + i; if (!d || seen.has(k)) return null; for (const e of d) { const r = raw(e, sc.slice(0, i + 1), new Set(seen).add(k)); if (r) return n.name + ' <- ' + r.replace(/^.* <- /, ''); } return null; } return n.name === 'CUR' ? 'CUR' : null; }   // moneda vine din setari
    if (isFn(n)) { const sc2 = sc.concat(locals(n)); if (n.body.type !== 'BlockStatement') return raw(n.body, sc2, seen); let r = null; (function v(m) { if (r || isFn(m)) return; if (m.type === 'ReturnStatement') r = m.argument && raw(m.argument, sc2, seen); else each(m, v); })(n.body); return r; }
    if (n.type === 'ArrayExpression') { for (const e of n.elements) { const r = e && raw(e, sc, seen); if (r) return r; } return null; }
    if (n.type === 'CallExpression') { const c = n.callee; if (c.type === 'Identifier') return TEXT_FN.test(c.name) ? txt(n) : /^(esc|_jsArg)$/.test(c.name) ? null : raw1(c, sc, seen);   // o functie din acelasi fisier: ce intoarce
      if (c.type === 'MemberExpression' && !c.computed) { if (/^(map|flatMap)$/.test(c.property.name)) return n.arguments[0] && isFn(n.arguments[0]) ? raw(n.arguments[0], sc, seen) : null; if (CHAIN.test(c.property.name)) return raw(c.object, sc, seen); } }
    return null;
  };
  const add = (n, c) => out.set(n.start + c, { line: n.loc.start.line, code: c });
  const isEsc = n => n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'esc';
  const find = (n, f) => { f(n); each(n, x => find(x, f)); };
  // 2: textul scris pana la fiecare bucata; un atribut on...=" inca deschis inseamna cod
  const handler = n => { const go = (m, pre) => { if (m.type === 'BinaryExpression' && m.operator === '+') return go(m.right, go(m.left, pre)); if (m.type === 'Literal') return pre + m.value;
      if (m.type === 'ConditionalExpression') { const a = go(m.consequent, pre); go(m.alternate, pre); return a; } if (isEsc(m) && /\son[a-z]+="[^"]*$/.test(pre)) add(m, 'esc() in handler: ' + txt(m)); return pre + '\u0001'; }; go(n, ''); };
  (function w(n, sc, top) {
    if (isFn(n) || n.type === 'Program') { sc = sc.concat(locals(n)); top = true; }
    if (isCat(n)) { if (lits(n).some(x => HTML.test(x))) parts(n, x => { const r = raw1(x, sc, new Set()); if (r) add(x, r); }); if (top) handler(n); }
    // h += x, cand h aduna marcaj in alt loc al functiei
    if (n.type === 'AssignmentExpression' && n.operator === '+=' && n.left.type === 'Identifier') { let i = sc.length - 1; while (i >= 0 && !(n.left.name in sc[i])) i--;
      if (i >= 0 && sc[i][n.left.name] && sc[i][n.left.name].some(e => lits(e).some(x => HTML.test(x)))) parts(n.right, x => { const r = raw1(x, sc, new Set()); if (r) add(x, r); }); }
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && TEXT_SINK.test(n.callee.name)) n.arguments.forEach(a => find(a, x => { if (isEsc(x)) add(x, 'esc() in text simplu: ' + txt(x)); }));
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && /^(textContent|innerText|title|value)$/.test(n.left.property.name)) parts(n.right, x => { if (isEsc(x)) add(x, 'esc() in text simplu: ' + txt(x)); });
    each(n, x => w(x, sc, !isCat(n)));
  })(ast, [], true);
  return [...out.values()];
}
function run() {
  const found = [], used = new Set();
  for (const f of fs.readdirSync(JS).filter(f => f.endsWith('.js') && !SKIP_FILE.test(f)).sort())
    for (const h of scan(fs.readFileSync(path.join(JS, f), 'utf8'))) { const k = f + ': ' + h.code.replace(/^.* <- /, ''); if (OK[k]) used.add(k); else found.push(f + ':' + h.line + '  ' + h.code); }
  Object.keys(OK).filter(k => !used.has(k)).forEach(k => found.push('OK fara loc in cod: ' + k));
  return found;
}
module.exports = { scan, run, OK };
if (require.main === module) { const r = run(); r.forEach(x => console.log(x)); console.log('esc_static: ' + r.length + ' locuri de scapat (esc, _jsArg)'); process.exit(r.length ? 1 : 0); }
