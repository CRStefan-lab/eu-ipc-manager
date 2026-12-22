// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.32 (0) - culorile scrise direct, ca font_scale.js pentru fonturi (auditul vizual 2, punctele 35 si 39).
// Paleta aplicatiei sta intr-un singur loc: variabilele de rol din styles.css (blocul PALETA) si palette.js. Unealta listeaza:
//   1. culorile hex / rgba() si cele de Word fara „#” (0.43) ramase in src/js, in afara exceptiilor declarate mai jos (tinta 0.32: zero);
//   2. culorile hex din styles.css in afara blocului de paleta (informativ) si, de la K0 (culorile vechi, CULORI_VECHI_2026-12-06.md), declaratiile
//      cu culoare scrisa direct, pe grupuri: exceptiile E1–E6 (selector exact) si grupele G1–G6 de trecut pe roluri; fiecare grup are un prag in
//      css_colors_limits.json care doar scade (--check pica daca un grup trece de prag sau scade fara ca pragul sa fie coborat in acelasi commit);
//   3. folosirile numelor vechi de variabile (aliasuri pastrate o versiune, punctul 39; tinta 0.32: zero).
// Utilizare: node dev-tools/eu-tools/colors.js [radacina_src] [--list] [--check]
//   --list  fiecare aparitie cu fisier:linie (si declaratiile din styles.css pe grupuri);  --check  cod de iesire 1 daca raman culori in src/js, folosiri de
//   aliasuri sau daca un grup din styles.css nu e egal cu pragul lui.
const fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'src');
const LIST = process.argv.includes('--list'), CHECK = process.argv.includes('--check');

// Hex de culoare: #rgb sau #rrggbb care nu e parte dintr-o entitate HTML (&#128203;) sau dintr-un identificator.
const HEX = /(?<![&\w])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g;  // nu un selector (#ddd-imp-preview)
const RGBA = /rgba?\(\s*\d[^)]*\)/g;
// 0.43 (C, G1) - culorile de Word: docx le cere fara „#” ('1E40AF'). Un sir de sase cifre hex dupa `color:` / `fill:`, dupa `?` / `:` (ternar, cheie
// de obiect) sau ca argument (dupa `,` / `(`). Pana la 0.42 unealta nu le vedea (24 de randuri, INVESTIGATIE_0.43 §7).
const DOCX = /(?:[?:,(]\s*)(['"])[0-9A-Fa-f]{6}\1/g;

// Exceptiile aprobate de user la 0.32 (decizia D2). Fiecare are motivul; o exceptie noua e o decizie, nu o scurtatura.
const EXCEPT = [
  { file: 'js/palette.js', why: 'fisierul de paleta (paleta fixa a documentelor si citirea variabilelor)' },
  { file: 'js/manual.js', why: 'copia exacta din CPIAAM, se actualizeaza doar prin copiere (v0.23)' },
  { file: 'js/data_waste_recipients.js', why: 'culoarea reala a recipientului de deseuri (galben, negru, transparent): date, nu interfata' },
  { file: 'js/data_biocide_templates.js', why: 'nivelurile si tipurile de biocid: culori de date salvate in produse' },
  { file: 'js/config.js', re: /\b(?:color)\s*:\s*'#[0-9A-Fa-f]{6}'/, why: 'culoarea implicita a unei categorii de audit IPC, salvata in CFG.ipc_categories' },
  { file: 'js/config_page.js', re: /id="ipc-new-color" value="#[0-9A-Fa-f]{6}"/, why: 'culoarea propusa pentru o categorie de audit noua (input type=color cere hex); se salveaza in categorie: date' },
  { file: 'js/biocide_ghid.js', from: 'function genGhidBiocideHTML(', why: 'documentul tiparibil (ghidul de biocide), paleta lui, pe hartie' },
  { file: 'js/statistici.js', from: 'async function exportIndicatoriSite(', why: 'documentul tiparibil (indicatorii pentru site)' },
  { file: 'js/ajutor.js', line: /^\s*\{version:'/, why: 'istoricul versiunilor (CHANGELOG): o culoare pomenita in text, nu folosita' },
];
// Numele vechi, cu rolul nou la care trimit (punctul 39). Lista se goleste cand aliasurile se scot.
const ALIASES = ['navy', 'teal', 'blue', 'red', 'amber', 'green', 'warnTxt', 'urgTxt'];
// Blocul de paleta din styles.css: intre aceste doua marcaje (se pune la 0.32, punctul 35).
const PAL_START = '/* PALETA', PAL_END = '/* /PALETA */';
// 1.2 (PLAN_TEME_2026-12-13.md) - blocul TEME (la sfarsitul styles.css) e paleta temelor de culori, generata de teme_css.js din ref/teme/culori-teme.json
// si verificata de el pe contrast (--check, in suita): sta in afara numaratorii, ca blocul PALETA.
const TEM_START = '/* TEME (generat', TEM_END = '/* /TEME */';

function jsFiles() { const out = []; (function w(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) w(p); else if (p.endsWith('.js')) out.push(p); } })(path.join(root, 'js')); return out.sort(); }
const rel = f => path.relative(root, f).split(path.sep).join('/');

const hits = [], excepted = {};
for (const f of jsFiles()) {
  const r = rel(f), src = fs.readFileSync(f, 'utf8');
  const ex = EXCEPT.filter(e => e.file === r);
  if (ex.some(e => !e.re && !e.from && !e.line)) { excepted[r] = ((src.match(HEX) || []).length + (src.match(RGBA) || []).length + (src.match(DOCX) || []).length); continue; }
  let cut = src.length; ex.filter(e => e.from).forEach(e => { const i = src.indexOf(e.from); if (i >= 0) { cut = Math.min(cut, i); excepted[r] = (excepted[r] || 0) + ((src.slice(i).match(HEX) || []).length); } });
  const lines = src.slice(0, cut).split('\n');
  lines.forEach((L, i) => {
    const m = [...(L.match(HEX) || []), ...(L.match(RGBA) || []), ...(L.match(DOCX) || [])];
    if (!m.length) return;
    let rest = m.length;
    if (ex.some(e => e.line && e.line.test(L))) { excepted[r] = (excepted[r] || 0) + rest; return; }
    ex.filter(e => e.re).forEach(e => { if (e.re.test(L)) { const n = (L.match(new RegExp(e.re.source, 'g')) || []).length; excepted[r] = (excepted[r] || 0) + n; rest -= n; } });
    if (rest > 0) hits.push({ file: r, line: i + 1, n: rest, text: L.trim().slice(0, 140) });
  });
}
const byFile = {}; hits.forEach(h => byFile[h.file] = (byFile[h.file] || 0) + h.n);
const total = hits.reduce((a, h) => a + h.n, 0);

// styles.css: hex in afara blocului de paleta
const css = fs.existsSync(path.join(root, 'styles.css')) ? fs.readFileSync(path.join(root, 'styles.css'), 'utf8') : '';
const ps = css.indexOf(PAL_START), pe = css.indexOf(PAL_END);
let cssOut = ps >= 0 && pe > ps ? css.slice(0, ps) + css.slice(pe) : css;
{ const ts = cssOut.indexOf(TEM_START), te = cssOut.indexOf(TEM_END); if (ts >= 0 && te > ts) cssOut = cssOut.slice(0, ts) + cssOut.slice(te); }
const cssHex = (cssOut.match(HEX) || []).length;

// K0 (culorile vechi, 06.12.2026; corectura 4 a lui Fable, nota 3bebdb4): declaratiile din styles.css cu o culoare scrisa direct (#rgb, #rrggbb,
// rgb() / rgba(), white / black), in afara blocului de paleta, pe reguli (nu pe linii), cu contextul @media. Exceptiile sunt pe selector exact:
// K7 (cererea lui Fable, nota 9ee4d9a): si culorile cu nume (lista CSS Color 4, fara transparent / currentColor / inherit / initial / unset) si
// celelalte functii de culoare (hsl / hsla, hwb, lab, lch, oklab, oklch, color()); color-mix() nu e o culoare scrisa, ci un amestec de jetoane.
const CSS_NAMED = 'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(' ');
const CSS_COL = new RegExp('#[0-9A-Fa-f]{3,8}\\b|\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\\([^)]*\\)|(?<![\\w-])(?:' + CSS_NAMED.join('|') + ')(?![\\w-])', 'gi');
const CSS_EXCEPT = [
  { g: 'E1', why: 'definitiile jetoanelor sistemului J: :root si .dark, doar proprietati --x', t: d => /^--/.test(d.prop) && (d.sel === ':root' || d.sel === '.dark') },
  { g: 'E2', why: 'culoarea grupei din manual (--mg): date, identitatea grupei', t: d => d.prop === '--mg' && /^(\.dark )?\.man-g-[a-z]+$/.test(d.sel) },
  { g: 'E3', why: '@media print: documentul tiparit, paleta lui', t: d => d.media.some(m => /print/.test(m)) },
  { g: 'E4', why: 'etichetele ghidului de biocide (.ghid-*), ca biocide_ghid.js: document tiparibil', t: d => /^\.ghid-[\w-]+$/.test(d.sel) },
  { g: 'E5', why: 'masca (mask-image): nu e o culoare vazuta', t: d => /^(-webkit-)?mask-image$/.test(d.prop) },
  { g: 'E6', why: 'umbra cu negru transparent (box-shadow, doar rgba(0,0,0,…)): nu e un rol de culoare', t: d => d.prop === 'box-shadow' && d.cols.every(c => /^rgba\(\s*0\s*,\s*0\s*,\s*0\s*,/.test(c)) },
];
// Grupele de trecut pe roluri (CULORI_VECHI §1); o declaratie noua care nu se potriveste cade in G4, deci pragul ei o prinde.
const CSS_GROUPS = [
  { g: 'G2', why: 'umbre colorate si suprapuneri', t: d => d.prop === 'box-shadow' || /^\.(gen|spr|sb-overlay|cal-popup-ov)$/.test(d.sel) },
  { g: 'G1', why: 'bara laterala: alb translucid peste --sb, alb pe elementul activ', t: d => /^\.(sb|ni|ns)\b/.test(d.sel) },
  { g: 'G3', why: 'turcoazul vechi (#0D9488 si rudele lui)', t: d => /0d9488|5eead4|2dd4bf|f0fdfa|0f2d2a|13,\s*148,\s*136|17,\s*94,\s*89/i.test(d.val) || /rf-checks/.test(d.sel) },
  { g: 'G6', why: 'categorii: metoda la igiena mainilor, cele 5 momente', t: d => /aud-(fr|sp|man)\.on|\.m[1-5]c\b/.test(d.sel) },
  { g: 'G5', why: 'stari scrise direct (S / I / R, AWaRe, Da / Nu, planificare, importul antibiogramei, casetele manualului, ziua de azi)',
    t: d => /plan-tag|abg-(s|i|r)\b|abg-(s|i|r)-label|abg-pill|ddd-aw|\.r[sir]:has|aud-(da|nu)\.on|aud-(da|nu):hover|gen-btn\.(c|nc|na)-on|abg-btn|mdr-warn|update-success|man-(tip|warn|why)|cal-day\.today|cal-has-evt\.today|ac-chart-hdr/.test(d.sel) },
  { g: 'G4', why: 'suprafete, chenare si text pe culorile vechi (restul)', t: () => true },
];
function cssDecls(text) {
  const t = text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  const ps = text.indexOf(PAL_START), pe = text.indexOf(PAL_END), ts = text.indexOf(TEM_START), te = text.indexOf(TEM_END), out = [], ctx = [];
  let st = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '{') { ctx.push([t.slice(st, i).trim().replace(/\s+/g, ' '), i]); st = i + 1; }
    else if (c === '}') {
      const top = ctx.pop(); st = i + 1; if (!top) continue;
      const [sel, p0] = top, body = t.slice(p0 + 1, i);
      if (sel.startsWith('@') || body.includes('{') || (ps >= 0 && p0 > ps && p0 < pe) || (ts >= 0 && p0 > ts && p0 < te)) continue;
      const media = ctx.map(x => x[0]).filter(x => x.startsWith('@'));
      for (const decl of body.split(';')) { const k = decl.indexOf(':'); if (k < 0) continue;
        const prop = decl.slice(0, k).trim(), val = decl.slice(k + 1).trim(), cols = val.match(CSS_COL);
        if (cols) out.push({ line: text.slice(0, p0).split('\n').length, sel, prop, val, cols, media }); }
    }
  }
  return out.map(d => { const e = CSS_EXCEPT.find(x => x.t(d)); d.g = e ? e.g : CSS_GROUPS.find(x => x.t(d)).g; return d; });
}

// aliasuri: var(--nume) in src/js, styles.css si index.html (definitiile din paleta nu se numara)
const aliasUse = {};
const scan = [...jsFiles(), path.join(root, 'styles.css'), path.join(root, 'index.html')].filter(f => fs.existsSync(f));
for (const a of ALIASES) {
  const re = new RegExp('var\\(--' + a + '(?![\\w-])', 'g'); let n = 0, per = {};
  for (const f of scan) { let s = fs.readFileSync(f, 'utf8'); if (f.endsWith('styles.css')) s = cssOut; const k = (s.match(re) || []).length; if (k) { n += k; per[rel(f)] = k; } }
  aliasUse[a] = { n, per };
}
// numele construite la rulare: 'var(--'+(cond?'green':'red')+')' — scapau cautarii de mai sus (gasit la verificarea 0.32)
const DYN = new RegExp("var\\(--'\\s*\\+[^;]{0,80}?'(" + ALIASES.join('|') + ")'", 'g');
for (const f of scan) { const s = f.endsWith('styles.css') ? cssOut : fs.readFileSync(f, 'utf8'); const k = (s.match(DYN) || []).length;
  if (k) { aliasUse._dinamic = aliasUse._dinamic || { n: 0, per: {} }; aliasUse._dinamic.n += k; aliasUse._dinamic.per[rel(f)] = k; } }
const aliasTotal = Object.values(aliasUse).reduce((a, x) => a + x.n, 0);

console.log('src/js: ' + total + ' culori scrise direct, in ' + Object.keys(byFile).length + ' fisiere (in afara exceptiilor)');
Object.entries(byFile).sort((a, b) => b[1] - a[1]).forEach(([f, n]) => console.log('  ' + f.padEnd(32) + n));
console.log('exceptii (D2): ' + Object.entries(excepted).map(([f, n]) => f.replace('js/', '') + ' ' + n).join(', '));
console.log('styles.css: ' + cssHex + ' hex in afara blocului de paleta' + (ps < 0 ? ' (blocul de paleta nu exista inca)' : ''));
// 1.0+ J1c (inventarul refacerii, §6) - culorile din src/index.html (meta theme-color, cercul de incarcare, stilurile din pagina), informativ
const htmlF = path.join(root, 'index.html'), htmlHex = fs.existsSync(htmlF) ? (fs.readFileSync(htmlF, 'utf8').replace(/<!--[\s\S]*?-->/g, '').match(HEX) || []).length : 0;
console.log('index.html: ' + htmlHex + ' hex (informativ)');
console.log('aliasuri (nume vechi): ' + aliasTotal + ' folosiri — ' + ALIASES.map(a => '--' + a + ' ' + aliasUse[a].n).join(', ') + (aliasUse._dinamic ? ', construite la rulare ' + aliasUse._dinamic.n + ' (' + Object.keys(aliasUse._dinamic.per).join(', ') + ')' : ''));
// K0: grupele din styles.css fata de prag
const decls = css ? cssDecls(css) : [], cnt = {};
decls.forEach(d => cnt[d.g] = (cnt[d.g] || 0) + 1);
const limF = path.join(__dirname, 'css_colors_limits.json'), lim = fs.existsSync(limF) ? JSON.parse(fs.readFileSync(limF, 'utf8')).limits : {};
const keys = [...CSS_EXCEPT.map(x => x.g), ...['G1', 'G2', 'G3', 'G4', 'G5', 'G6']], cssBad = [];
keys.forEach(k => { const n = cnt[k] || 0, l = lim[k]; if (l === undefined || n !== l) cssBad.push(k + ' ' + n + (l === undefined ? ' (fara prag)' : n > l ? ' > prag ' + l : ' < prag ' + l + ' (coboara pragul in acelasi commit)')); });
console.log('styles.css, declaratii cu culoare scrisa direct: ' + decls.length + ' — ' + keys.map(k => k + ' ' + (cnt[k] || 0) + '/' + (lim[k] === undefined ? '?' : lim[k])).join(', ') +
  ' (grup / prag); exceptii ' + keys.filter(k => k[0] === 'E').reduce((a, k) => a + (cnt[k] || 0), 0) + ', de trecut pe roluri ' + keys.filter(k => k[0] === 'G').reduce((a, k) => a + (cnt[k] || 0), 0) +
  (cssBad.length ? '; DIFERA DE PRAG: ' + cssBad.join('; ') : '; toate egale cu pragul'));
if (LIST) hits.forEach(h => console.log(h.file + ':' + h.line + '  [' + h.n + ']  ' + h.text));
if (LIST) decls.filter(d => d.g[0] === 'G').forEach(d => console.log('styles.css:' + d.line + '  ' + d.g + '  ' + d.sel.slice(0, 70) + ' { ' + d.prop + ': ' + d.val.slice(0, 70) + ' }'));
if (CHECK && (total || aliasTotal || cssBad.length)) process.exit(1);
