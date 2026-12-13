// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Checks for translation batches. Usage: node check_translation.js <file.js> [...]
//  1. the file parses
//  2. every Romanian string literal of the baseline (git ref, default HEAD) is still present: RO text untouched
//     node check_translation.js [--base <git-ref>] [--strip-emoji] <file.js> ...   (paths relative to src/js)
//  3. every use of `isEN` has a declaration in an enclosing function (it is a local, never a global)
//  4. how many Romanian literals are still without an English version (same rules as untranslated.js)
//  5. (0.38 P9) every OTHER text-like literal of the baseline whose count dropped: listed as information („other text removed”), not a failure.
//     A Romanian string without diacritics and without a word from RO_WORDS (' (dezactivat)' at 0.38 P1) is not seen by point 2; this list
//     shows it, together with removed English text, so the commit can declare it.
const acorn = require('acorn'), walk = require('acorn-walk'), fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', '..', 'src', 'js');
const args = process.argv.slice(2); let BASE_REF = 'HEAD', STRIP_EMOJI = false;
// --strip-emoji (0.33): inainte de comparatie, din sirurile romanesti (si din baza, si din fisierul nou) se scot DOAR caracterele
// emoji (Unicode Extended_Pictographic, fara (c) si (R), cu selectorul de varianta U+FE0F) si spatiul de dupa ele; restul se compara
// byte cu byte. Folosita doar in commit-urile 0.33 care inlocuiesc emoji-urile cu iconite, si declarata in fiecare.
let IGNORE_ATTRS = false;
// --ignore-attrs (0.33, punctul 58): inainte de comparatie, din sirurile romanesti se scot atributele class="..." si style="..." si semnul
// de inchidere (&times; / &#10005;, inlocuit de ico('x')); textul ramane comparat byte cu byte. Folosita doar in commit-ul care schimba clasele
// si stilurile butoanelor, si declarata in el.
// 0.36: si atributele de eveniment on…="…" (onchange, oninput, onblur, onclick ...) fara text romanesc in ele: sunt cod, nu text afisat.
// Folosita in commit-ul care schimba handlerele campurilor de data (Instruire, Biocide), unde atributul sta in acelasi sir cu eticheta.
for (let i = 0; i < args.length;) { if (args[i] === '--base') { BASE_REF = args[i + 1]; args.splice(i, 2); } else if (args[i] === '--strip-emoji') { STRIP_EMOJI = true; args.splice(i, 1); } else if (args[i] === '--ignore-attrs') { IGNORE_ATTRS = true; args.splice(i, 1); } else i++; }
// 0.33 (fix-ul 47a): emoji = intervalele din emoji_ranges.json (definitia unica, aceeasi pe orice Node), nu \p{Extended_Pictographic}
const EMODEF = require('./emoji_def.js'), EMO = EMODEF.stripRe();
// emoji-ul scris ca entitate HTML (&#128194; / &#x1F4C2;) e acelasi emoji: se scoate la fel, cu selectorul (&#65039;) si spatiul de dupa
const ENT = /&#(x[0-9a-fA-F]+|\d+);(&#65039;)? ?/g;
const entEmo = (m, n) => { const cp = n[0] === 'x' || n[0] === 'X' ? parseInt(n.slice(1), 16) : +n; return cp <= 0x10FFFF && EMODEF.isEmoji(cp) ? '' : m; };
// jetoanele manualului ({{ico:nume}} / {{dot:stare}}, manual_eu.js, 0.33 D3) tin locul unui emoji si al spatiului de dupa el: se scot la fel
const TOK = /\{\{(ico|dot):[a-z0-9-]+\}\}/g;
const stripEmo = v => STRIP_EMOJI ? v.replace(EMO, '').replace(/\uFE0F/g, '').replace(ENT, entEmo).replace(TOK, '') : v;
// un atribut on…="…" cu text romanesc inauntru (confirm('Stergi …?') scris direct in handler) ramane in comparatie: se scoate doar codul
const onAttr = m => (DIAC.test(m) || RO_WORDS.test(m.slice(m.indexOf('=') + 1))) ? m : '';
const stripAttr = v => IGNORE_ATTRS ? v.replace(/ (class|style)="[^"]*"/g, '').replace(/ on[a-z]+="[^"]*"/g, onAttr).replace(/&times;|&#10005;/g, '') : v;
const baseOf = rel => { try { return require('child_process').execFileSync('git', ['show', BASE_REF + ':src/js/' + rel], { cwd: SRC, encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };
const DIAC = /[ăâîșşțţĂÂÎȘŞȚŢ]/;
// Doar cuvinte care nu exista si in engleza (fara „document", „probe", „total", „audit", „personal"): un sir englezesc
// existent nu trebuie „protejat" ca si cum ar fi romanesc.
// 1.0 G5-h (K14): si „stergi” (pana aici „Stergi …” nu era vazut ca sir romanesc)
const RO_WORDS = /\b(si|sau|pentru|care|este|sunt|fara|din|nu|cu|la|pe|ale|anul|luna|sectia|sectie|sectii|spital|pacient|numar|adauga|sterge|stergi|salveaza|anuleaza|inchide|genereaza|raport|cazuri|germen|proba|masuri|termen|observatii|toate|datele|inregistrari|fisier|documente|deseuri|instruire|audituri|conformitate|recomandari)\b/i;
const strip = s => s.replace(/\n<\/script>\s*(<\/body>\s*)?$/, "\n");
function parse(src) { return acorn.parse(strip(src), { ecmaVersion: 'latest', locations: true }); }
// Cu --strip-emoji, un sir taiat in doua de iconita care a luat locul emoji-ului ('<b>'+ico('save')+'Salveaza</b>', sau `${ico('save')}`
// intr-un sablon) se compara reconstituit: cele doua bucati lipite, adica exact sirul de baza fara emoji si fara spatiul de dupa el.
// 0.33 (47g): si discul unui card KPI, kcIco(...), inserat intre doua bucati de marcaj ale aceluiasi sir
const isIco = n => n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && (n.callee.name === 'ico' || n.callee.name === 'kcIco');
function icoJoined(ast) {
  const used = new Set(), out = []; if (!STRIP_EMOJI) return { used, out };
  const isStr = n => n && n.type === 'Literal' && typeof n.value === 'string';
  const inner = new Set(); walk.full(ast, n => { if (n.type === 'BinaryExpression' && n.operator === '+' && n.left.type === 'BinaryExpression' && n.left.operator === '+') inner.add(n.left); });
  walk.full(ast, n => {
    if (n.type === 'BinaryExpression' && n.operator === '+' && !inner.has(n)) {
      const ops = []; (function fl(x) { if (x.type === 'BinaryExpression' && x.operator === '+') { fl(x.left); ops.push(x.right); } else ops.push(x); })(n);
      for (let i = 0; i < ops.length; i++) {
        if (!isStr(ops[i]) || used.has(ops[i])) continue; let j = i + 1, v = ops[i].value, grp = [ops[i]];
        for (;;) { let k = j; while (isIco(ops[k])) k++; if (k === j || !isStr(ops[k])) break; v += ops[k].value; grp.push(ops[k]); j = k + 1; }
        if (grp.length > 1) { grp.forEach(g => used.add(g)); out.push(v); }
      }
    }
    if (n.type === 'TemplateLiteral' && n.expressions.some(isIco)) {
      let v = n.quasis[0].value.raw, grp = [n.quasis[0]];
      for (let k = 0; k < n.expressions.length; k++) { if (isIco(n.expressions[k])) { v += n.quasis[k + 1].value.raw; grp.push(n.quasis[k + 1]); } else { if (grp.length > 1) { grp.forEach(g => used.add(g)); out.push(v); } v = n.quasis[k + 1].value.raw; grp = [n.quasis[k + 1]]; } }
      if (grp.length > 1) { grp.forEach(g => used.add(g)); out.push(v); }
    }
  });
  return { used, out };
}
const textLike = v => /[A-Za-z\u0100-\u024F]{3,}/.test(v) && (/\s/.test(v) || /^\W*[A-Z][a-z]/.test(v));
function literals(src, all) {
  const m = new Map(), ast = parse(src), J = icoJoined(ast);
  const vals = []; walk.full(ast, n => {
    if (J.used.has(n)) return;
    if (n.type === 'Literal' && typeof n.value === 'string') vals.push(n.value); else if (n.type === 'TemplateElement') vals.push(n.value.raw);
  });
  vals.concat(J.out).forEach(v => {
    v = stripAttr(stripEmo(v));
    if (all && textLike(v)) all.set(v, (all.get(v) || 0) + 1);
    const t = v.replace(/<[^>]*>/g, ' ');
    if (!(DIAC.test(v) || RO_WORDS.test(t))) return;
    // o fraza englezeasca in care apare un nume romanesc („PV Instruire") nu e text romanesc de protejat
    if (!DIAC.test(v) && (t.match(/\b(the|and|with|click|your|this|are|is|for|of|from|when|which|will)\b/gi) || []).length >= 2) return;
    m.set(v, (m.get(v) || 0) + 1);
  }); return m;
}
function undeclaredIsEN(src) {
  const ast = parse(src), bad = [];
  const declaredIn = new Map();
  const collect = fn => {
    if (declaredIn.has(fn)) return declaredIn.get(fn);
    const names = new Set();
    (fn.params || []).forEach(p => walk.full(p, x => { if (x.type === 'Identifier') names.add(x.name); }));
    const body = fn.body || fn;
    (function scan(node) {
      for (const k of Object.keys(node)) {
        const c = node[k]; if (!c || typeof c !== 'object') continue;
        const kids = Array.isArray(c) ? c : [c];
        for (const ch of kids) { if (!ch || typeof ch.type !== 'string') continue;
          if (ch.type === 'VariableDeclarator' && ch.id.type === 'Identifier') names.add(ch.id.name);
          if (ch.type === 'FunctionDeclaration' && ch.id) names.add(ch.id.name);
          if (/Function/.test(ch.type)) continue;
          scan(ch); }
      }
    })(body);
    declaredIn.set(fn, names); return names;
  };
  const programNames = collect(ast);
  walk.fullAncestor(ast, (n, anc) => {
    if (n.type !== 'Identifier' || n.name !== 'isEN') return;
    const p = anc[anc.length - 2];
    if (p && ((p.type === 'VariableDeclarator' && p.id === n) || (p.type === 'MemberExpression' && p.property === n && !p.computed) || (p.type === 'Property' && p.key === n && !p.shorthand))) return;
    for (let i = anc.length - 2; i >= 0; i--) if (/Function/.test(anc[i].type) && collect(anc[i]).has('isEN')) return;
    if (programNames.has('isEN')) return;
    bad.push(n.loc.start.line);
  });
  return bad;
}
let fail = false;
for (const arg of args) {
  const rel = path.relative(SRC, path.resolve(SRC, arg)); const cur = fs.readFileSync(path.join(SRC, rel), 'utf8');
  const out = [rel + ':'];
  try { parse(cur); out.push('parse OK'); } catch (e) { out.push('PARSE ERROR ' + e.message); fail = true; console.log(out.join(' ')); continue; }
  const baseSrc = baseOf(rel);
  if (baseSrc !== null) {
    const aAll = new Map(), bAll = new Map(), a = literals(baseSrc, aAll), b = literals(cur, bAll); const lost = [], other = [];
    for (const [k, v] of a) if ((b.get(k) || 0) < v) lost.push(JSON.stringify(k).slice(0, 120));
    for (const [k, v] of aAll) if (!a.has(k) && (bAll.get(k) || 0) < v) other.push(JSON.stringify(k).slice(0, 120));
    out.push(lost.length ? 'RO TEXT CHANGED/REMOVED x' + lost.length : 'RO text preserved');
    if (lost.length) { fail = true; lost.slice(0, 15).forEach(l => out.push('\n   - ' + l)); }
    if (other.length) { out.push('\n   other text removed x' + other.length + ' (info, de declarat)'); other.slice(0, 15).forEach(l => out.push('\n   ~ ' + l)); }
  }
  const u = undeclaredIsEN(cur); if (u.length) { fail = true; out.push('\n   isEN USED WITHOUT DECLARATION at lines ' + u.join(',')); } else out.push('isEN OK');
  console.log(out.join(' | '));
}
process.exit(fail ? 1 : 0);
