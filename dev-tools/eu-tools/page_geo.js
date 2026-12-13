// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// page_geo.js (refacerea vizuala, J5) — asezarea unei pagini, element cu element, in doua build-uri: pentru fiecare element vizibil din #app-mn
// cutia (x, y, latime, inaltime), fontul, greutatea, culoarea textului si fundalul, pe demo-ul englezesc, in tema luminoasa.
// De ce: captura de text (capture.js) nu vede nimic din CSS, iar contrast.js vede doar textul sub prag. Cand stilurile de pe element trec pe
// clase, o clasa poate pierde in fata unei reguli comune care vine mai tarziu in styles.css (.ib, .pn, .fg textarea, .dt td: aceeasi
// specificitate sau mai mare) si elementul se muta cu cativa pixeli sau isi schimba fontul, fara nicio diferenta de text. Asa s-au gasit la J5
// trei abateri (caseta de sub tabelul MDR 12 -> 14 px, randul cu motivul alertei, bara importului PPS) si fonturile ridicate fara declaratie.
// Ce spune: cate elemente difera, pe feluri (font, greutate, culoare, fundal, marime, x), si cate cutii s-au mutat (inclusiv pe verticala:
// o lista mai inalta muta tot ce e dedesubt). Un card plin nou apare ca diferenta de culoare pe elementele lui; o asezare neschimbata da
// „cutii mutate: 0”.
// Uz: node dev-tools/eu-tools/page_geo.js <distA> <distB> <pagina> [--tab "<js>"] [--after "<js>"] [--w 1280,390] [--open-panels] [--full] [--list N]
//        [--root <selector>] [--text <dir>] [--dark] [--lang ro|en]
//   <pagina> = cheia din nav() (antibiograma, xdr, consum_atb, pps ...); --tab = cod rulat inainte de randare (ex. "_xdrTab='mdr'");
//   --after = cod rulat dupa randare (ex. deschide toate <details>: "document.querySelectorAll('#app-mn details').forEach(d=>d.open=true)", J6);
//   --full compara si restul proprietatilor pe care le poate purta un stil mutat pe clasa (padding, margin, chenare, colturi, opacitate, cursor,
//   overflow, display, aliniere, flex, gap, white-space, line-height, list-style, user-select, transition, visibility; de la K7 si box-shadow,
//   transform); fara el, doar cutia, fontul,
//   greutatea, culoarea si fundalul (J6).
//   --open-panels deschide panourile pliate cu _dddTogglePanel (Consum); --list N tipareste primele N elemente care difera.
//   J8: --root <selector> masoara sub alt element decat #app-mn (dialogul: "#mov"; wizard-ul: "#wiz-ov", "#postwiz-ov"); <pagina> = "-" nu
//   navigheaza (vederea se deschide din --after, ex. "showWizard();renderWizStep(3)"). --text <dir> scrie textul vazut al vederii (innerText al
//   radacinii) pentru fiecare build si latime, <dir>/A_<w>_<tema>_<limba>.txt si B_…, si spune daca e identic — pentru vederile care nu sunt in
//   capture.js (wizard-ul, pagina Securitate, dialogurile). --dark masoara in tema intunecata; --lang alege limba interfetei (implicit cea a demo-ului).
// Iesire 1 daca numarul de elemente difera intre build-uri (pagina nu mai e aceeasi, comparatia pe pozitie nu mai are sens).
'use strict';
const path = require('path');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const FLAGS = ['--open-panels', '--full', '--dark'];
const [distA, distB, page] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && !FLAGS.includes(args[i - 1])));
if (!distA || !distB || !page) { console.error('Uz: node page_geo.js <distA> <distB> <pagina> [--tab "<js>"] [--after "<js>"] [--w 1280,390] [--open-panels] [--list N]'); process.exit(2); }
const root = opt('--root', '#app-mn'), textDir = opt('--text', ''), dark = args.includes('--dark'), lang = opt('--lang', '');
const tab = opt('--tab', ''), after = opt('--after', ''), widths = opt('--w', '1280,390').split(',').map(Number), openPanels = args.includes('--open-panels'), full = args.includes('--full'), list = +opt('--list', 0);
const DEMO = path.join(__dirname, '..', 'demo_data_en.json');
const FULL = ['padding', 'margin', 'border', 'borderRadius', 'opacity', 'cursor', 'overflow', 'display', 'textAlign', 'alignItems', 'justifyContent',
  'flexGrow', 'flexShrink', 'flexBasis', 'flexWrap', 'gap', 'whiteSpace', 'lineHeight', 'listStyle', 'userSelect', 'transition', 'visibility', 'position', 'textTransform', 'letterSpacing', 'boxShadow', 'transform'];   // K7: si umbra si transformarea (scoaterea umbrelor, ridicarea la hover)
async function grab(dist, port, w) {
  const A = await boot(dist, port, DEMO); const p = A.p;
  try {
    await p.setViewportSize({ width: w, height: 900 });
    // J7g: nav() porneste singura randarea; o a doua randare ceruta imediat se suprapune cu ea (pe Analiza multianuala graficele se ciocneau pe
    // acelasi canvas), deci se asteapta randarea lui nav(), iar a doua se cere doar cand --tab schimba starea paginii
    await p.evaluate(async ([pg, tb, dk, lg]) => { A.darkMode = !!dk; applyDark(); if (lg && CFG.lang !== lg) { CFG.lang = lg; updateMO(); updateLangUI(); }
      if (pg !== '-') { nav(pg); await new Promise(r => setTimeout(r, 1200)); } if (tb) { (0, eval)(tb); await render(); } }, [page, tab, dark, lang]);
    await p.waitForTimeout(1500);
    if (after) { await p.evaluate(a => { (0, eval)(a); }, after); await p.waitForTimeout(800); }
    if (openPanels) { await p.evaluate(() => { document.querySelectorAll('#app-mn [onclick*="_dddTogglePanel"]').forEach(e => { const b = e.nextElementSibling; if (b && getComputedStyle(b).display === 'none') e.click(); }); }); await p.waitForTimeout(1000); }
    // J8b: tema ceruta chiar aplicata (applyDark() nu primeste argument si citeste A.darkMode; pana la J8b --dark masura tema luminoasa)
    if (dark !== await p.evaluate(() => document.body.classList.contains('dark'))) throw new Error('tema intunecata nu s-a aplicat');
    const txt = textDir ? await p.evaluate(r => { const e = document.querySelector(r); return e ? e.innerText : '(fara ' + r + ')'; }, root) : '';
    const els = await p.evaluate(([F, r]) => [...document.querySelectorAll(r + ' *')].filter(e => e.getClientRects().length).map(e => {
      const b = e.getBoundingClientRect(), s = getComputedStyle(e);
      return { t: e.tagName, ex: F ? F.map(k => k + ':' + s[k]).join('|') : '', x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), fs: s.fontSize, fw: s.fontWeight, c: s.color, bg: s.backgroundColor,
        id: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '') };
    }), [full ? FULL : null, root]);
    return { els, txt };
  } finally { await A.close(); }
}
(async () => {
  let bad = 0, port = 3700 + Math.floor(Math.random() * 200);
  for (const w of widths) {
    const [ga, gb] = await Promise.all([grab(distA, port, w), grab(distB, port + 1, w)]); port += 2; const a = ga.els, b = gb.els;
    console.log('== ' + page + (root !== '#app-mn' ? ' ' + root : '') + (tab ? ' [' + tab + ']' : '') + (after ? ' {after}' : '') + ', ' + w + ' px' + (dark ? ', intunecat' : '') + (lang ? ', ' + lang : '') + ': ' + a.length + ' / ' + b.length + ' elemente');
    if (textDir) { const fs = require('fs'); fs.mkdirSync(textDir, { recursive: true }); const tag = w + '_' + (dark ? 'dark' : 'light') + '_' + (lang || 'demo');
      fs.writeFileSync(path.join(textDir, 'A_' + tag + '.txt'), ga.txt); fs.writeFileSync(path.join(textDir, 'B_' + tag + '.txt'), gb.txt);
      const la = ga.txt.split('\n'), lb = gb.txt.split('\n'); let nd = 0; for (let i = 0; i < Math.max(la.length, lb.length); i++) if (la[i] !== lb[i]) nd++;
      console.log('   textul vederii: ' + (nd ? nd + ' randuri difera' : 'identic') + ' (' + la.length + ' randuri; ' + path.join(textDir, '{A,B}_' + tag + '.txt') + ')'); }
    if (a.length !== b.length) { console.log('   numarul de elemente difera: pagina nu mai e aceeasi'); bad++; continue; }
    const kinds = {}, shown = []; let diff = 0, moved = 0;
    a.forEach((u, i) => { const v = b[i], d = [];
      if (u.t !== v.t) d.push('tag ' + u.t + '->' + v.t);
      if (u.fs !== v.fs) d.push('font ' + u.fs + '->' + v.fs);
      if (u.fw !== v.fw) d.push('greutate ' + u.fw + '->' + v.fw);
      if (u.c !== v.c) d.push('culoare');
      if (u.bg !== v.bg) d.push('fundal');
      if (u.w !== v.w || u.h !== v.h) d.push('marime');
      if (u.x !== v.x) d.push('x');
      if (u.ex !== v.ex) { const ua = u.ex.split('|'), va = v.ex.split('|'); ua.forEach((q, j) => { if (q !== va[j]) d.push(q.split(':')[0]); }); }
      if (u.x !== v.x || u.y !== v.y || u.w !== v.w || u.h !== v.h) moved++;
      if (d.length) { diff++; const k = u.t + ': ' + d.join(', '); kinds[k] = (kinds[k] || 0) + 1;
        if (shown.length < list) shown.push(u.id + '  ' + [u.x, u.y, u.w, u.h].join(',') + ' ' + u.fs + ' -> ' + [v.x, v.y, v.w, v.h].join(',') + ' ' + v.fs + '  (' + d.join(', ') + ')'); }
    });
    console.log('   elemente care difera (fara pozitia verticala): ' + diff + '; cutii mutate (orice coordonata): ' + moved);
    Object.entries(kinds).sort((x, y) => y[1] - x[1]).forEach(([k, n]) => console.log('     ' + n + ' x ' + k));
    shown.forEach(s => console.log('     ' + s));
  }
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
