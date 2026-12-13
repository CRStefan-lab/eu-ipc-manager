// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// dlg_static.js (trecerea prin dialoguri, D0, 07.12.2026) — partea statica a uneltei dialogurilor (conditiile 1, 7 si 8 ale lui Fable, nota f77fdfa):
//   scanDialogs(src)  — dialogurile, din cod: fiecare functie de nivel 0 din src/js (fara manual.js) care
//                         (a) cheama openM(           -> dialog in #mov;
//                         (b) creeaza un <div> si il pune in document.body sau in #app-mn -> suprapunere / banner in afara lui #mov;
//                         (c) face vizibil un element: classList.add/toggle('sh') pe alt element decat #mov, sau .style.display='flex'/'block'
//                             pe un element scris in src/index.html (wizard-ul, meniurile din bara de sus);
//                         (d) insertAdjacentHTML cu un element cu id (meniul utilizatorului).
//                       Lista o compara dlg_registry.js (checkRegistry): o functie gasita care nu e nici deschisa de unealta, nici declarata cu motiv,
//                       si o intrare din registru care nu mai e gasita in cod pica (in suita).
//   styleCounts(src)  — de cate ori apare `style=` (atribut in sirurile HTML) si `.style.cssText` in fiecare fisier din src/js si in src/index.html;
//                       pragurile din dlg_style_limits.json (egale; doar scad), cu motivul a ce ramane (conditia 7).
//   classCheck(src)   — clasele generate (definite in styles.css sub o radacina: #mov, #app-mn, wizard-ul, bannerul atasamentelor si orice radacina
//                       noua din ROOTS) au fiecare un loc in cod, iar orice clasa folosita in cod intr-un atribut class / className / classList,
//                       din familia unei clase generate, exista in styles.css (conditia 8). Clasele folosite doar ca marcaj (cautate cu
//                       querySelector, fara stil) si prefixele dinamice ('st-'+k) sunt in MARKER, cu motivul.
// Uz: node dev-tools/eu-tools/dlg_static.js [--scan | --styles | --classes]   (fara argument: toate trei, iesire 1 daca ceva nu se potriveste)
'use strict';
const fs = require('fs'), path = require('path');
const acorn = require('acorn');
const SRC = path.join(__dirname, '..', '..', 'src');
const jsFiles = src => fs.readdirSync(path.join(src, 'js'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => f.split(path.sep).join('/')).sort();
// functiile de nivel 0 (declaratii), cu corpul lor ca text
function topFns(s) {
  const it = [...s.matchAll(/^(?:async )?function ([A-Za-z_$0-9]+)\(/gm)], out = [];
  it.forEach((m, i) => { const b = i + 1 < it.length ? it[i + 1].index : s.length; out.push({ name: m[1], body: s.slice(m.index, b), line: s.slice(0, m.index).split('\n').length }); });
  return out;
}
function staticIds(src) {
  const h = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  return new Set([...h.matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]));
}
function scanDialogs(src) {
  src = src || SRC; const ids = staticIds(src), out = [];
  for (const f of jsFiles(src)) {
    if (f === 'manual.js') continue;
    const s = fs.readFileSync(path.join(src, 'js', f), 'utf8');
    for (const fn of topFns(s)) {
      const b = fn.body, how = [];
      if (fn.name !== 'openM' && /(?<![\w.$])openM\(/.test(b)) how.push('openM');
      if (/createElement\('div'\)/.test(b) && (/document\.body\.(appendChild|prepend|insertBefore)\(/.test(b) || /getElementById\('app-mn'\)[\s\S]*\.insertBefore\(/.test(b))) how.push('body');
      if (fn.name !== 'openM' && /classList\.(add|toggle)\('sh'\)/.test(b)) { const g = [...b.matchAll(/getElementById\('([\w-]+)'\)/g)].map(m => m[1]).filter(x => x !== 'mov'); if (g.length) how.push('sh:' + [...new Set(g)].join(',')); }
      for (const m of b.matchAll(/getElementById\('([\w-]+)'\)(?:\.style\.display\s*=\s*'(flex|block)'|;?[^;]{0,40}?\.style\.display\s*=\s*'(flex|block)')/g))
        if (ids.has(m[1]) && m[1] !== 'app-sb' && m[1] !== 'app-mn' && !how.includes('display:' + m[1])) how.push('display:' + m[1]);
      if (/insertAdjacentHTML\(/.test(b) && /id="[\w-]+"/.test(b) && /getElementById\('([\w-]+)'\)[^;]*;[\s\S]*insertAdjacentHTML/.test(b)) how.push('adjacent');
      if (how.length) out.push({ fn: fn.name, file: f, line: fn.line, how });
    }
  }
  return out;
}
// ── style= pe fisier ──
function styleCounts(src) {
  src = src || SRC; const o = {};
  const cnt = s => (s.match(/style=/g) || []).length + (s.match(/\.style\.cssText/g) || []).length;
  for (const f of jsFiles(src)) { const n = cnt(fs.readFileSync(path.join(src, 'js', f), 'utf8')); if (n) o['js/' + f] = n; }
  const h = cnt(fs.readFileSync(path.join(src, 'index.html'), 'utf8')); if (h) o['index.html'] = h;
  return o;
}
// D0b (cererea 4 a lui Fable): proprietatile CSS scrise in stilurile inline (style=, cssText, .style.x =), cu numarul aparitiilor
function inlineProps(src) {
  src = src || SRC; const props = {};
  const add = k => { if (/^-?[a-z][a-z-]*$/.test(k)) props[k] = (props[k] || 0) + 1; };
  for (const f of jsFiles(src)) { if (f === 'manual.js') continue; const s = fs.readFileSync(path.join(src, 'js', f), 'utf8');
    for (const m of s.matchAll(/style=\\?["']([^"'\\]*)/g)) m[1].split(';').forEach(d => { if (d.includes(':')) add(d.split(':')[0].trim().toLowerCase()); });
    for (const m of s.matchAll(/cssText\s*=\s*'([^']*)'/g)) m[1].split(';').forEach(d => { if (d.includes(':')) add(d.split(':')[0].trim().toLowerCase()); });
    for (const m of s.matchAll(/\.style\.([a-zA-Z]+)\s*=(?!=)/g)) if (m[1] !== 'cssText') add(m[1].replace(/[A-Z]/g, c => '-' + c.toLowerCase())); }
  return props;
}
// ── clasele ──
// radacinile sub care se scriu clasele generate (trecerea pe clase, J8 si dialogurile); o radacina noua se adauga aici, in commit-ul care o foloseste
const ROOTS = ['#mov', '#app-mn', ':is(#wiz-ov,#postwiz-ov)', '#att-reconnect-banner', '#abg-ov', '#bio-att-popup', '#cal-pop', '#update-banner', '#update-success', '#empty-db-warning', '#upgrade-notice', '#aikey-notice', '#unsaved-warning', '#notif-dd', '#sync-menu', '#app-sb'];   // D5a: bannerele, avertismentul, notificarile, meniul de sincronizare; D5b: bara laterala   // D4: popup-ul zilei din Calendar   // D1b: antibiograma germenului; D2b: documentele unei miscari biocide
// clase din familia unei clase generate folosite doar ca marcaj sau prefixe dinamice: fara stil in styles.css, cu motivul
const MARKER = {
  'ac-type-chart-box': 'marcaj: renderAutoChart cauta cutia graficului (atp.js, uvcheck.js, autocontrol.js)',
  'ac-home-row': 'marcaj: randul de filtre al paginii principale a Autocontrolului (ac_click.js il cauta)',
  'st-': 'prefix dinamic (statistici.js: \'st-\'+cheie, clasele st-* sunt in styles.css)',
  'cfg-pa-hdr': 'marcaj: _toggleProbeAppGroup cauta randul-antet al grupului',
  'cfg-pa-arrow': 'marcaj: sageata randului-antet (_toggleProbeAppGroup)',
  'cfg-pa-row': 'marcaj: randurile grupului (_toggleProbeAppGroup)',
  'cfg-pa-grp-': 'prefix dinamic: cfg-pa-grp-<grup> (_toggleProbeAppGroup)',
  'cfg-grp-hdr': 'marcaj: _setupCfgIntroGroups nu aranjeaza de doua ori',
  'cfg-kit-row': 'marcaj: randurile scarii kitului (saveCfgKitScale)',
  'cfg-kit-lbl': 'marcaj: eticheta treptei (saveCfgKitScale)',
  'cfg-kit-st': 'marcaj: starea treptei (saveCfgKitScale)',
  'atb-days-': 'prefix dinamic (iaam.js: atb-days-<i>, id-ul campului de zile; clasa e marcaj)',
};
function cssClasses(src) {
  const css = fs.readFileSync(path.join(src, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = []; css.replace(/([^{}]+)\{[^{}]*\}/g, (m, s) => { sels.push(s.trim()); return ''; });
  const all = new Set(), gen = new Set();
  const esc = r => r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('(?:' + ROOTS.map(esc).join('|') + ')\\s+\\.([a-zA-Z][\\w-]*)', 'g');
  for (const s of sels) { for (const m of s.matchAll(/\.([a-zA-Z][\w-]*)/g)) all.add(m[1]); for (const m of s.matchAll(re)) gen.add(m[1]); }
  return { all, gen };
}
// sirurile din cod, in ordinea lor (acorn), si clasele scrise in atribute class / className / classList
function codeClasses(src) {
  const used = new Map(), marker = new Set(), text = [];
  const add = (c, where) => { if (!c || !/^[a-zA-Z][\w-]*$/.test(c)) return; if (!used.has(c)) used.set(c, where); };
  const files = jsFiles(src).filter(f => f !== 'manual.js').map(f => ['js/' + f, fs.readFileSync(path.join(src, 'js', f), 'utf8')]);
  for (const [f, s] of files) {
    text.push(s);
    let ast; try { ast = acorn.parse(s.replace(/\n<\/script>\s*(<\/body>\s*)?$/, '\n'), { ecmaVersion: 'latest', locations: true }); } catch (e) { throw new Error(f + ': ' + e.message); }
    const lits = [];
    (function walk(n) { if (!n || typeof n.type !== 'string') return;
      if (n.type === 'Literal' && typeof n.value === 'string') lits.push({ v: n.value, s: n.start, l: n.loc.start.line });
      else if (n.type === 'TemplateLiteral') n.quasis.forEach(q => lits.push({ v: q.value.cooked || '', s: q.start, l: q.loc.start.line }));
      for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); }
    })(ast);
    lits.sort((a, b) => a.s - b.s);
    // class="..." in sirurile HTML, peste concatenari: dupa class=" se iau bucatile de text pana la ghilimelele care inchid atributul
    for (let i = 0; i < lits.length; i++) {
      let v = lits[i].v, k;
      while ((k = v.search(/\bclass=["']/)) >= 0) {
        const q = v[k + 6]; let rest = v.slice(k + 7), acc = '', j = i, end;
        while ((end = rest.indexOf(q)) < 0 && j + 1 < lits.length && j < i + 12) { acc += rest + ' '; j++; rest = lits[j].v; }
        acc += end >= 0 ? rest.slice(0, end) : rest;
        acc.split(/\s+/).forEach(c => add(c, f + ':' + lits[i].l));
        v = end >= 0 ? rest.slice(end + 1) : '';
        if (j > i) { i = j; }
      }
    }
    // className = '...', classList.*('...'), querySelector('.x')
    for (const m of s.matchAll(/\.className\s*=\s*'([^']*)'/g)) m[1].split(/\s+/).forEach(c => add(c, f));
    for (const m of s.matchAll(/classList\.(?:add|remove|toggle|contains|replace)\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'([\w-]+)'/g)) add(q[1], f);
    for (const m of s.matchAll(/querySelector(?:All)?\(\s*'([^']*)'/g)) for (const q of m[1].matchAll(/\.([a-zA-Z][\w-]*)/g)) marker.add(q[1]);
  }
  const h = fs.readFileSync(path.join(src, 'index.html'), 'utf8'); text.push(h);
  for (const m of h.matchAll(/\bclass="([^"]*)"/g)) m[1].split(/\s+/).forEach(c => add(c, 'index.html'));
  return { used, marker, text: text.join('\n') };
}
function classCheck(src) {
  src = src || SRC;
  const { all, gen } = cssClasses(src), { used, text } = codeClasses(src);
  const fam = c => c.split('-')[0] + '-';
  const fams = new Set([...gen].map(fam));
  // (a) o clasa generata fara loc in cod (cuvant intreg in text: prinde si clasele puse prin concatenare)
  const unusedGen = [...gen].filter(c => !new RegExp('(?<![\\w-])' + c.replace(/[-]/g, '\\-') + '(?![\\w-])').test(text)).sort();
  // (b) o clasa scrisa in cod, din familia unei clase generate, fara regula in styles.css
  const missing = [...used.keys()].filter(c => fams.has(fam(c)) && !all.has(c) && !MARKER[c]).sort().map(c => c + '  (' + used.get(c) + ')');
  const staleMarker = Object.keys(MARKER).filter(c => !used.has(c) || all.has(c)).sort();
  return { gen: gen.size, fams: [...fams].sort(), unusedGen, missing, staleMarker };
}
module.exports = { scanDialogs, styleCounts, classCheck, inlineProps, ROOTS, MARKER, SRC };
if (require.main === module) {
  const a = process.argv.slice(2), all = !a.length; let bad = 0;
  if (all || a.includes('--scan')) { const d = scanDialogs(); console.log('dialoguri gasite in cod: ' + d.length); d.forEach(x => console.log('  ' + x.file + ':' + x.line + '  ' + x.fn + '  [' + x.how.join(' ') + ']')); }
  if (all || a.includes('--styles')) { const c = styleCounts(), L = JSON.parse(fs.readFileSync(path.join(__dirname, 'dlg_style_limits.json'), 'utf8')).files;
    const keys = [...new Set(Object.keys(c).concat(Object.keys(L)))].sort(); let tot = 0, diff = [];
    keys.forEach(k => { tot += c[k] || 0; if ((c[k] || 0) !== (L[k] ? L[k].limit : 0)) diff.push(k + ' ' + (c[k] || 0) + ' (prag ' + (L[k] ? L[k].limit : 0) + ')'); });
    console.log('style= pe fisier: ' + tot + ' in ' + Object.keys(c).length + ' fisiere; ' + (diff.length ? 'DIFERA DE PRAG: ' + diff.join('; ') : 'toate egale cu pragul'));
    if (diff.length) bad++; }
  if (all || a.includes('--classes')) { const r = classCheck();
    console.log('clase generate: ' + r.gen + ' (familii ' + r.fams.join(' ') + '); fara loc in cod: ' + r.unusedGen.length + (r.unusedGen.length ? ' ' + r.unusedGen.join(' ') : '') +
      '; folosite in cod fara regula in styles.css: ' + r.missing.length + (r.missing.length ? ' ' + r.missing.join(' ') : '') + '; marcaje vechi: ' + r.staleMarker.length + (r.staleMarker.length ? ' ' + r.staleMarker.join(' ') : ''));
    if (r.unusedGen.length || r.missing.length || r.staleMarker.length) bad++; }
  process.exit(bad ? 1 : 0);
}
