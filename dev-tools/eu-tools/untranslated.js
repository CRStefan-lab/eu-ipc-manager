// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Static inventory of Romanian user-visible strings that have NO English counterpart.
// A literal counts as translated when it sits in a branch of a language conditional (isEN?…:…),
// is a _M/_Mf key present in MSG_EN, is the RO argument of errAlert(e,ro,en), or is the ro value of
// an object that also has an en/_en/En sibling. Everything else with Romanian text is reported.
const acorn = require('acorn'), walk = require('acorn-walk'), fs = require('fs'), path = require('path');
const root = process.argv[2] || require('path').join(__dirname, '..', '..', '..', '..', '..', 'home', 'user', 'IPC_manager', 'src', 'js'), out = process.argv[3];
const RO_WORDS = /\b(si|sau|pentru|care|este|sunt|fara|din|nu|cu|la|pe|al|ale|unei|unui|anul|luna|lunii|sectia|sectie|sectii|sectiei|spital|spitalului|pacient|pacientul|pacienti|numar|numarul|adauga|sterge|salveaza|anuleaza|inchide|genereaza|raportul|raportare|raportari|lunar|anual|trimestrial|cazuri|cazul|germen|germeni|proba|probe|probei|masuri|termen|termenul|observatii|incarca|importa|exporta|alege|selecteaza|completeaza|niciun|nicio|toate|toti|datele|introdu|inregistrari|inregistrare|aplicatia|aplicatiei|valoare|perioada|deseuri|instruire|audit|audituri|personal|responsabil|conformitate|recomandari|rezultat|rezultate|actiuni|inainte|dupa|intre|fiecare|doar|daca|cand|unde|cum|lista|fisier|fisierul|document|documente|sectiunea|tip|tipul|categoria|denumire|denumirea|editare|editeaza|vezi|arata|ascunde|zile|luni|ani|saptamani|incidenta|densitate|consum|izolate|tulpini|rezistenta|sensibil|rezistent)\b/i;
const DIAC = /[ăâîșşțţĂÂÎȘŞȚŢ]/;
const LANG_TEST = /isEN|isEn|\blang\b|_aiEN|\bE\b|\ben\b|_EN\b|EN\?/;
const msgEn = new Set();
{ const src = fs.readFileSync(path.join(root, 'data_lang.js'), 'utf8'); const i = src.indexOf('const MSG_EN={'); const blk = src.slice(i, src.indexOf('\n};', i));
  for (const m of blk.matchAll(/^\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")\s*:/gm)) { try { msgEn.add(eval(m[1])); } catch (e) {} } }
const files = []; (function rec(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (!/country|lib/.test(f)) rec(p); } else if (p.endsWith('.js') && !/data_lang\.js$/.test(p)) files.push(p); } })(root);
const report = [], per = {};
const textOf = s => s.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\$\{[^}]*\}/g, ' ');
function isRomanian(s) { const t = textOf(s); if (!/[a-zA-Z]{3}/.test(t)) return false; if (/^[a-z_0-9.]+$/.test(t.trim())) return false; return DIAC.test(t) || RO_WORDS.test(t); }
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8').replace(/\n<\/script>\s*(<\/body>\s*)?$/, '\n');
  let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', locations: true }); } catch (e) { try { ast = acorn.parse(src, { ecmaVersion: 'latest', locations: true, sourceType: 'script', allowReturnOutsideFunction: true }); } catch (e2) { console.error('PARSE FAIL', f, e2.message); continue; } }
  const rel = path.relative(root, f); let n = 0;
  walk.fullAncestor(ast, (node, anc) => {
    let val;
    if (node.type === 'Literal' && typeof node.value === 'string') val = node.value;
    else if (node.type === 'TemplateElement') val = node.value.cooked || '';
    else return;
    if (!isRomanian(val)) return;
    // skip comments-free contexts: object keys, comparisons, switch cases, property access
    const parent = anc[anc.length - 2];
    if (parent && parent.type === 'Property' && parent.key === node) return;
    if (parent && parent.type === 'BinaryExpression' && /^[!=]==?$/.test(parent.operator)) return;
    if (parent && parent.type === 'SwitchCase') return;
    if (parent && parent.type === 'MemberExpression' && parent.property === node) return;
    for (let i = anc.length - 2; i >= 0; i--) {
      const a = anc[i];
      if (/Function/.test(a.type)) break;
      if (a.type === 'ConditionalExpression' && LANG_TEST.test(src.slice(a.test.start, a.test.end)) && a.test !== anc[i + 1]) return;
      if (a.type === 'CallExpression') {
        const cal = src.slice(a.callee.start, a.callee.end);
        if ((cal === '_M' || cal === '_Mf') && a.arguments[0] === anc[i + 1] && msgEn.has(val)) return;
        if (cal === 'errAlert' && a.arguments.length >= 3) return;
        if (/^(console\.|T$|getElementById|querySelector|setItem|getItem|removeItem|addEventListener|RegExp|test|match|replace|indexOf|includes|split|startsWith|endsWith|ga|pt|dl|gaAll)/.test(cal.split('.').pop()) && a.arguments.includes(anc[i + 1])) return;
      }
      if (a.type === 'NewExpression' && /RegExp/.test(src.slice(a.callee.start, a.callee.end))) return;
      if (a.type === 'Property' && a.value === anc[i + 1]) {
        const k = a.key.name || a.key.value; const obj = anc[i - 1];
        if (obj && obj.type === 'ObjectExpression') {
          const keys = obj.properties.map(p => p.key && (p.key.name || p.key.value));
          if (keys.some(x => x && x !== k && (x === k + '_en' || x === k + 'En' || x === k + 'EN' || x === 'en' || (k === 'text_ro' && x === 'text_en') || (k.endsWith('_ro') && x === k.replace(/_ro$/, '_en'))))) return;
        }
        break;
      }
    }
    n++; report.push(rel + ':' + node.loc.start.line + '  ' + textOf(val).replace(/\s+/g, ' ').trim().slice(0, 110));
  });
  if (n) per[rel] = n;
}
fs.writeFileSync(out, report.join('\n') + '\n');
const tot = Object.values(per).reduce((a, b) => a + b, 0);
Object.entries(per).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(String(v).padStart(5), k));
console.log('TOTAL untranslated Romanian literals:', tot);
