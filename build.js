// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═══════════════════════════════════════════════════════════════
// CPIAAM — Build Script (Node.js)
// Concatenates modular files into a single HTML for distribution
// Usage: node build.js        → dist/ (IPC Manager; 0.40 M7: o singura editie, editia RO a iesit)
// ═══════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');

// v0.1 EU - din country/eu.js vin numele aplicatiei, limba, baza de date si prefixul cache-urilor.
// 0.40 M7 - editia RO (country/ro.js, dist-ro/) a iesit: Romania e o tara ca oricare alta, prin profiles/RO.json.
if (process.argv[2] && process.argv[2].toLowerCase() !== 'eu') { console.error('EROARE build: editia „' + process.argv[2] + '” nu exista; din 0.40 exista o singura editie (node build.js). Romania: profiles/RO.json.'); process.exit(1); }
const EDITION = 'eu';
const countryFile = path.join(__dirname, 'src', 'js', 'country', EDITION + '.js');
if (!fs.existsSync(countryFile)) { console.error('EROARE build: editie necunoscuta "' + EDITION + '" (lipseste ' + path.relative(__dirname, countryFile) + ')'); process.exit(1); }
const COUNTRY = new Function(fs.readFileSync(countryFile, 'utf8') + '\nreturn COUNTRY;')();
const APPV = (fs.readFileSync(path.join(__dirname, 'src', 'js', 'config.js'), 'utf8').match(/APP_VERSION='([^']+)'/) || [])[1] || '0';
const escAttr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

let html = fs.readFileSync(path.join(__dirname, 'src', 'index.html'), 'utf8');
// Sablonul trimite la country/eu.js; se inlocuieste inainte de inline, deci intra fisierul editiei.
if (!/<script src="js\/country\/[a-z]+\.js"><\/script>/.test(html)) { console.error('EROARE build: index.html nu mai incarca js/country/*.js'); process.exit(1); }
html = html.replace(/<script src="js\/country\/[a-z]+\.js"><\/script>/, () => '<script src="js/country/' + EDITION + '.js"></script>');
html = html.replace(/<title>[^<]*<\/title>/, () => '<title>' + escAttr(COUNTRY.app.name) + ' v' + APPV + '</title>');
html = html.replace(/<html lang="[^"]*">/, () => '<html lang="' + COUNTRY.app.htmlLang + '">');
html = html.replace(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + escAttr(COUNTRY.app.description) + '">');
// 0.44 (P2) - antetul fisierului compilat (EUPL-1.2 art. 5: mentiunile de copyright si de licenta, sursa). Nimic scris de mana:
// titularul din SPDX-FileCopyrightText al lui src/index.html, licenta din SPDX-License-Identifier, sursa din COUNTRY.app.sourceUrl,
// licentele bibliotecilor din SEC_BUNDLED_LIBS (ajutor.js) si MDB_BUNDLE_LICENSES (licenses.js). Testul din suita il compara cu inventarul.
function libLicenceIds() {
  const aj = fs.readFileSync(path.join(__dirname, 'src', 'js', 'ajutor.js'), 'utf8');
  const i = aj.indexOf('const SEC_BUNDLED_LIBS=['), j = aj.indexOf('];', i);
  if (i < 0 || j < 0) { console.error('EROARE build: SEC_BUNDLED_LIBS lipseste din ajutor.js'); process.exit(1); }
  const exprs = (aj.slice(i, j).match(/\blic:'([^']+)'/g) || []).map(m => m.slice(5, -1));
  const lj = fs.readFileSync(path.join(__dirname, 'src', 'js', 'licenses.js'), 'utf8');
  const mdb = new Function(lj + '\nreturn MDB_BUNDLE_LICENSES;')();
  mdb.forEach(p => exprs.push(p.lic));
  const ids = new Set();
  exprs.forEach(e => e.replace(/[()]/g, ' ').split(/\s+(?:AND|OR|WITH)\s+|\s+/).filter(Boolean).forEach(x => ids.add(x)));
  return [...ids].sort();
}
function compiledHeader(src) {
  const lic = (src.match(/SPDX-License-Identifier:\s*(\S+)/) || [])[1], cr = (src.match(/SPDX-FileCopyrightText:\s*([^\n]+)/) || [])[1];
  if (!lic || !cr) { console.error('EROARE build: src/index.html nu are antetul SPDX (SPDX-License-Identifier, SPDX-FileCopyrightText)'); process.exit(1); }
  const L = ['<!--', '  ' + COUNTRY.app.name + ' v' + APPV, '  Copyright (c) ' + cr.trim(),
    '  Licensed under the EUPL (European Union Public Licence) v. 1.2: see the LICENSE file of the source code',
    '  and the page Security and data, Licences, in the application.', '  SPDX-License-Identifier: ' + lic];
  if (COUNTRY.app.sourceUrl) L.push('  Source code: ' + COUNTRY.app.sourceUrl);
  L.push('  Bundled third-party libraries keep their own licences (' + libLicenceIds().join(', ') + '):', '  see Security and data, Licences.');
  if (COUNTRY.app.contactEmail) L.push('  Contact: ' + COUNTRY.app.contactEmail);
  L.push('-->');
  const out = L.join('\n');
  if (/--(?!>$)/.test(out.slice(4))) { console.error('EROARE build: antetul compilat contine „--”'); process.exit(1); }
  return out;
}
{
  const m = html.match(/^<!DOCTYPE html>\n(<!--[\s\S]*?-->)/);
  if (!m) { console.error('EROARE build: src/index.html nu incepe cu <!DOCTYPE html> + comentariul de antet'); process.exit(1); }
  const hdr = compiledHeader(m[1]);
  html = html.replace(m[1], () => hdr);
}
// Textele statice vazute inainte sa porneasca JS-ul (ecranul de incarcare, suprapunerea de generare).
// Restul textelor statice din index.html se traduc la pornire prin data-t / data-t-title.
if (COUNTRY.app.htmlLang === 'en') {
  html = html.replace('<p>Se incarca...</p>', () => '<p>Loading...</p>').replace('<span id="gen-txt">Se genereaza...</span>', () => '<span id="gen-txt">Generating...</span>');
  // 1.0 G5-f (inventarul textului static romanesc din index.html, planul §11): bara de sus, inainte ca updateLangUI / updateSyncIndicator sa le
  // rescrie la pornire — pilula de sincronizare, descrierea reconectarii (numea fisierul CPIAAM, „CPIAAM_data.json”) si trei titluri din bara.
  // Restul textelor statice au data-t / data-t-title (traduse la pornire) sau sunt deja bilingve („Schimba limba / Switch language”).
  const STATIC_EN = [['<span id="sync-text">Nesincronizat</span>', '<span id="sync-text">Not synced</span>'],
    ['id="sync-reconnect-desc">Re-selecteaza CPIAAM_data.json</span>', 'id="sync-reconnect-desc">Select ' + COUNTRY.app.dataFileName + ' again</span>'],
    ['title="Mod zi/noapte" id="btn-dark"', 'title="Day/Night mode" id="btn-dark"'], ['title="Salveaza datele acum" id="btn-save"', 'title="Save data now" id="btn-save"'],
    ['title="Descarca un backup" id="btn-bkp"', 'title="Download a backup" id="btn-bkp"']];
  STATIC_EN.forEach(function (p) { if (html.indexOf(p[0]) < 0) { console.error('build.js: textul static nu mai e in index.html: ' + p[0]); process.exit(1); } html = html.replace(p[0], () => p[1]); });
}

// Inline CSS
const cssMatch = html.match(/<link rel="stylesheet" href="([^"]+)">/);
if (cssMatch) {
  const css = fs.readFileSync(path.join(__dirname, 'src', cssMatch[1]), 'utf8');
  const cssInline = '<style>\n' + css + '\n</style>';
  html = html.replace(cssMatch[0], () => cssInline);
}

// Inline JS — in the order they appear
const scriptRegex = /<script src="([^"]+)"><\/script>/g;
let match;
const replacements = [];
while ((match = scriptRegex.exec(html)) !== null) {
  const jsPath = path.join(__dirname, 'src', match[1]);
  // v13.96 - un fisier lipsa (redenumit) lasa tag-ul <script src> in dist si esueaza cu 404 la utilizare.
  if (!fs.existsSync(jsPath)) { console.error('EROARE build: lipseste ' + match[1]); process.exitCode = 1; }
  if (fs.existsSync(jsPath)) {
    let js = fs.readFileSync(jsPath, 'utf8');
    // v13.38 - pentru ajutor.js (CHANGELOG): exporta detaliile tehnice in dev-tools/ + strip din build-ul de productie
    if (match[1].endsWith('ajutor.js')) {
      js = processChangelogForProduction(js);
    }
    // 0.30 - bibliotecile din src/lib (LIBRARIES.md) intra in pagina neschimbate, cu o singura exceptie: secventele la care
    // parserul HTML inchide sau „escapeaza” un script inline. `</script` inchide blocul; `<!--` porneste starea „escaped”,
    // in care un `<script` urmat mai tarziu de `</script` ar inghiti inchiderea reala (docx 8.5.0 are `<!--` si `<script>` in
    // comentarii si `-->` intr-un sir). Cu backslash, in siruri si comentarii (singurele locuri unde apar) inseamna acelasi
    // lucru; intr-un regex cu /u sau in cod ar da eroare de sintaxa, deci verificarea de mai jos ar opri build-ul, nu tacut.
    if (match[1].startsWith('lib/')) {
      js = js.replace(/<\/script/gi, m => '<\\/' + m.slice(2)).replace(/<!--/g, () => '<\\!--');
      if (/<\/script|<!--/i.test(js)) { console.error('EROARE build: ' + match[1] + ' contine inca </script sau <!-- dupa escapare'); process.exit(1); }
    }
    replacements.push({ from: match[0], to: '<script>\n' + js + '\n</script>' });
  }
}

// v13.38 - exporta CHANGELOG technical notes in dev-tools/CHANGELOG_TECHNICAL_NOTES.md (pentru arhiva)
// si elimina campul `notes:` din CHANGELOG inainte de a fi inclus in dist/index.html (privacy: jargon dev nu apare in productie).
function processChangelogForProduction(ajutorJs) {
  // Match: ,notes:<literal>  imediat inainte de } (sfarsitul entry-ului)
  // v13.55 - accepta SI apostrof, SI ghilimele. Intrarile scrise cu JSON.stringify ies cu
  // ghilimele duble; regexul vechi (doar apostrof) le sarea complet, deci notele tehnice
  // nici nu ajungeau in arhiva, nici nu erau eliminate din dist — exact invers fata de scop.
  const STR = `('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")`;
  const entryRegex = new RegExp(`\\{version:'([^']+)',date:'([^']+)'(?:,summary:${STR})?(?:,notes:${STR})?\\}`, 'g');
  const unq = (lit) => {
    if (!lit) return '';
    if (lit[0] === '"') { try { return JSON.parse(lit); } catch (e) { /* cade pe varianta manuala */ } }
    return lit.slice(1, -1).replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  };
  const entries = [];
  let m;
  while ((m = entryRegex.exec(ajutorJs)) !== null) {
    entries.push({version: m[1], date: m[2], summary: unq(m[3]), notes: unq(m[4])});
  }
  // Genereaza markdown (arhiva pentru noi)
  if (entries.length > 0) {
    const devToolsDir = path.join(__dirname, 'dev-tools');
    if (!fs.existsSync(devToolsDir)) fs.mkdirSync(devToolsDir);
    const mdLines = [
      '# CPIAAM — Changelog (Technical Notes Archive)',
      '',
      '> **NU se include in dist/index.html (productie).** Arhiva interna pentru dezvoltator.',
      '> Generat automat la fiecare `node build.js` din `src/js/ajutor.js`.',
      '',
      `Total entries: **${entries.length}**`,
      ''
    ];
    entries.forEach(e => {
      mdLines.push(`## v${e.version} — ${e.date}`);
      mdLines.push('');
      if (e.summary) {
        mdLines.push(`**Rezumat (user-facing)**: ${e.summary.replace(/\\'/g, "'")}`);
        mdLines.push('');
      }
      if (e.notes) {
        mdLines.push(`**Detalii tehnice**:`);
        mdLines.push('');
        mdLines.push(e.notes.replace(/\\'/g, "'"));
        mdLines.push('');
      }
      mdLines.push('---');
      mdLines.push('');
    });
    fs.writeFileSync(path.join(devToolsDir, 'CHANGELOG_TECHNICAL_NOTES.md'), mdLines.join('\n'));
    console.log(`CHANGELOG archive: dev-tools/CHANGELOG_TECHNICAL_NOTES.md (${entries.length} entries)`);
  }
  // Strip `,notes:'...'` din JS DOAR in blocul CHANGELOG=[...] (productie nu vede detaliile tehnice)
  // Alte aparitii `notes:` (in data initializers din biocide/atp/etc) raman intacte.
  const chStart = ajutorJs.indexOf('const CHANGELOG=[');
  if (chStart < 0) return ajutorJs;
  // Gaseste ]; care inchide array-ul (linia care contine doar `];`)
  const chEnd = ajutorJs.indexOf('];', chStart);
  if (chEnd < 0) return ajutorJs;
  const before = ajutorJs.slice(0, chStart);
  const block = ajutorJs.slice(chStart, chEnd + 2);
  const after = ajutorJs.slice(chEnd + 2);
  const blockStripped = block.replace(new RegExp(`,notes:${STR}(?=\\})`, 'g'), '');
  return before + blockStripped + after;
}

// Apply replacements (reverse order to maintain positions)
replacements.reverse().forEach(r => {
  html = html.replace(r.from, () => r.to);
});

// 0.30 - fiecare <script> din sursa da exact un bloc in pagina si fiecare bloc se parseaza. Un `</script` ramas intr-o
// biblioteca ar taia blocul in doua (numarul creste, prima jumatate nu se parseaza); un `<script src>` nerezolvat ar ramane tag.
{
  const srcTags = (fs.readFileSync(path.join(__dirname, 'src', 'index.html'), 'utf8').match(/<script[\s>]/g) || []).length;
  const blocks = html.match(/<script>([\s\S]*?)<\/script>/g) || [];
  const bad = [];
  blocks.forEach((b, i) => { try { new Function(b.replace(/^<script>|<\/script>$/g, '')); } catch (e) { bad.push(i + ': ' + e.message); } });
  if (/<script src=/.test(html)) bad.push('a ramas un <script src> in pagina');
  if (blocks.length !== srcTags || bad.length) { console.error('EROARE build: ' + blocks.length + ' blocuri <script> in pagina, ' + srcTags + ' in src/index.html' + (bad.length ? '; ' + bad.join('; ') : '')); process.exit(1); }
  console.log('Scripturi: ' + blocks.length + ' blocuri, toate se parseaza');
}

const distDir = path.join(__dirname, 'dist');
if (!fs.existsSync(distDir)) fs.mkdirSync(distDir);
fs.writeFileSync(path.join(distDir, 'index.html'), html);

// PWA: Copy manifest.json and sw.js to dist, inject version into sw.js
const versionMatch = html.match(/APP_VERSION='([^']+)'/);
const appVersion = versionMatch ? versionMatch[1] : '0';
const manifestSrc = path.join(__dirname, 'src', 'manifest.json');
if (fs.existsSync(manifestSrc)) {
  // Numele din manifest e cel afisat la instalare (iconita de pe desktop), deci vine din editie.
  const mf = JSON.parse(fs.readFileSync(manifestSrc, 'utf8'));
  mf.name = COUNTRY.app.name; mf.short_name = COUNTRY.app.shortName; mf.description = COUNTRY.app.manifestDescription;
  fs.writeFileSync(path.join(distDir, 'manifest.json'), JSON.stringify(mf, null, 2) + '\n');
}
const iconSrc = path.join(__dirname, 'src', 'icon.svg');
if (fs.existsSync(iconSrc)) { fs.copyFileSync(iconSrc, path.join(distDir, 'icon.svg')); }
['icon-192.png','icon-512.png','favicon.ico'].forEach(f => {
  const p = path.join(__dirname, 'src', f);
  if (fs.existsSync(p)) fs.copyFileSync(p, path.join(distDir, f));
});
const swSrc = path.join(__dirname, 'src', 'sw.js');
if (fs.existsSync(swSrc)) {
  let sw = fs.readFileSync(swSrc, 'utf8');
  sw = sw.replace(/__VERSION__/g, appVersion).replace(/__CACHE_PREFIX__/g, COUNTRY.app.cachePrefix);
  fs.writeFileSync(path.join(distDir, 'sw.js'), sw);
}

// v12.76: validate version.json syntax (blocher future accidental bugs: unescaped ASCII " inside strings)
const vjPath = path.join(__dirname, 'version.json');
if (fs.existsSync(vjPath)) {
  try {
    const vjContent = fs.readFileSync(vjPath, 'utf8');
    const vjParsed = JSON.parse(vjContent);
    if (!vjParsed.version) throw new Error('missing "version" field');
    if (!Array.isArray(vjParsed.changelog)) throw new Error('changelog must be an array');
    console.log('version.json OK (v' + vjParsed.version + ', ' + vjParsed.changelog.length + ' changelog items)');
  } catch (e) {
    console.error('\x1b[31m' + '━━━ version.json INVALID: ' + e.message + ' ━━━' + '\x1b[0m');
    console.error('Fix recommendations:');
    console.error('  1. Check for unescaped ASCII " (U+0022) inside JSON strings');
    console.error('  2. Romanian curly quotes: „ (left) + " (right) — use BOTH curly or both escaped');
    console.error('  3. Run: node -e "JSON.parse(require(\'fs\').readFileSync(\'version.json\',\'utf8\'))" to locate');
    process.exit(1);
  }
}

console.log('Build complet [' + EDITION + ']: ' + path.basename(distDir) + '/index.html (' + Math.round(html.length / 1024) + ' KB)' + (fs.existsSync(path.join(distDir, 'sw.js')) ? ' + sw.js + manifest.json (PWA)' : ''));
