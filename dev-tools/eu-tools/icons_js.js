// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Scrie src/lib/lucide-1.48.0-icons.js: subsetul de iconite Lucide pe care il foloseste aplicatia (0.33, decizia D1).
// Sursa: pachetul npm lucide-static@1.48.0 (licenta ISC; iconitele derivate din Feather: MIT — textul intreg in
// src/lib/licenses/lucide-static-1.48.0-LICENSE). Din fiecare `icons/<nume>.svg` se pastreaza continutul elementului <svg>
// (path, circle, rect ...), cu spatiile dintre etichete scoase; atributele <svg> (viewBox 24, contur 2, currentColor) le pune ico().
// Lista numelor e ICO_LIST din src/js/icons.js (sursa unica a numelor folosite; suita verifica sa fie exact cele folosite).
// Utilizare: node dev-tools/eu-tools/icons_js.js            (descarca pachetul, verifica integritatea, scrie fisierul)
//            node dev-tools/eu-tools/icons_js.js --check    (la fel, dar doar compara; iesire 1 daca fisierul nu e la zi)
// libs_check.js --npm il foloseste pe build() ca sa compare randul din LIBRARIES.md cu pachetul.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..', '..');
const PKG = 'lucide-static', VER = '1.48.0';
const OUT = path.join(ROOT, 'src', 'lib', 'lucide-' + VER + '-icons.js');

function icoList() {
  const c = {}; vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'src', 'js', 'icons.js'), 'utf8') + ';globalThis.L=ICO_LIST', c);
  return c.L.slice();
}
// continutul <svg>...</svg> dintr-un fisier din pachet, fara comentariul de licenta si fara spatiile dintre etichete
function inner(svg) {
  const m = svg.match(/<svg[^>]*>([\s\S]*)<\/svg>/); if (!m) throw new Error('svg fara element <svg>');
  return m[1].replace(/>\s+</g, '><').replace(/\s+\/>/g, '/>').trim();
}
function build(files) {
  const names = icoList(), miss = names.filter(n => !files['package/icons/' + n + '.svg']);
  if (miss.length) throw new Error('lipsesc din ' + PKG + '@' + VER + ': ' + miss.join(', '));
  let s = '// ' + PKG + '@' + VER + ' — subsetul de iconite folosit de aplicatie (IPC Manager 0.33). Licenta ISC (Lucide) si MIT (iconitele\n' +
    '// derivate din Feather); textul intreg: src/lib/licenses/' + PKG + '-' + VER + '-LICENSE.\n' +
    '// NU se editeaza de mana: il scrie dev-tools/eu-tools/icons_js.js din icons/<nume>.svg (continutul elementului <svg>), pentru\n' +
    '// numele din ICO_LIST (src/js/icons.js). O iconita noua = nume nou in ICO_LIST, apoi `node dev-tools/eu-tools/icons_js.js`.\n' +
    'const LUCIDE={\n';
  for (const n of names) s += '  ' + JSON.stringify(n) + ':' + JSON.stringify(inner(files['package/icons/' + n + '.svg'].toString('utf8'))) + ',\n';
  return s + '};\n';
}
// tar minimal (ustar), ca in libs_check.js
function untar(buf) {
  const out = {}; let o = 0;
  while (o + 512 <= buf.length) { const name = buf.slice(o, o + 100).toString().replace(/\0.*$/s, ''); if (!name) break;
    const pre = buf.slice(o + 345, o + 500).toString().replace(/\0.*$/s, ''); const size = parseInt(buf.slice(o + 124, o + 136).toString().replace(/\0.*$/s, '').trim() || '0', 8);
    out[(pre ? pre + '/' : '') + name] = buf.slice(o + 512, o + 512 + size); o += 512 + Math.ceil(size / 512) * 512; }
  return out;
}
async function fetchPkg() {
  const meta = await (await fetch('https://registry.npmjs.org/' + PKG + '/' + VER)).json();
  const tgz = Buffer.from(await (await fetch(meta.dist.tarball)).arrayBuffer());
  const integ = 'sha512-' + crypto.createHash('sha512').update(tgz).digest('base64');
  if (integ !== meta.dist.integrity) throw new Error('pachetul descarcat nu are integritatea din registry');
  return { files: untar(zlib.gunzipSync(tgz)), integrity: integ };
}
module.exports = { build, untar, icoList, OUT, PKG, VER };
if (require.main === module) (async () => {
  const { files, integrity } = await fetchPkg();
  const s = build(files);
  if (process.argv.includes('--check')) {
    const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === s;
    console.log(ok ? path.basename(OUT) + ' la zi (' + integrity.slice(0, 24) + '…)' : path.basename(OUT) + ' NU e la zi: node dev-tools/eu-tools/icons_js.js');
    process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(OUT, s);
  console.log('scris ' + OUT + ' (' + icoList().length + ' iconite, ' + s.length + ' caractere); integritate ' + integrity + '; SHA-256 ' + crypto.createHash('sha256').update(s).digest('hex'));
})().catch(e => { console.error(e.message); process.exit(1); });
