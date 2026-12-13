// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Inventarul pachetelor din src/lib/mdb-reader.bundle.js (0.30, punctul 5) si licentele lor.
//
// Bundle-ul a fost construit in CPIAAM v12.41 cu esbuild si nu are lista pachetelor (doar 4 comentarii de licenta, cele cu /*!).
// Reconstituirea: aceeasi intrare (mdb-reader + Buffer pe window, polyfill-urile buffer / stream / process), dependentele
// rezolvate de npm la DATA de mai jos (`npm install --before`), apoi lista pachetelor care chiar ajung in iesire (metafile,
// bytesInOutput > 0). Data vine din cod, nu din memorie: bundle-ul contine fast-xml-parser 5.6.0 (`entityReplacer` x4, fara
// `entityDecoder`; 5.6.0 a aparut pe 15.04.2026 02:53 UTC, 5.7.0 pe 17.04.2026 14:02 UTC), deci a fost construit intre ele.
// Pe fereastra asta, singurele pachete cu versiuni noi au fost @nodable/entities 2.x (exclus de ^1.1.0 din fast-xml-parser 5.6.0)
// si hasown 2.0.3 (17.04 22:12, dupa 5.7.0) — versiunile rezolvate sunt deci cele din bundle. Fiecare pachet e verificat in
// bundle-ul vechi dupa numele de proprietati si sirurile care supravietuiesc minificarii (raportul „prezent”).
//
// Utilizare: node dev-tools/eu-tools/mdb_bundle_inventory.js <dir-de-lucru> [--write]
//   fara --write: doar raportul; cu --write: copiaza licentele in src/lib/licenses/mdb-reader-bundle/ si scrie
//   dev-tools/eu-tools/mdb_bundle_inventory.json (folosit pentru randurile din LIBRARIES.md si pentru licenses.js).
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const DATE = '2026-04-16T12:00:00Z';
const OLD = path.join(ROOT, 'src', 'lib', 'mdb-reader.bundle.js');
const OUTDIR = path.join(ROOT, 'src', 'lib', 'licenses', 'mdb-reader-bundle');
// Doua pachete nu au fisier de licenta in tarball; se citeaza sectiunea „License” din README (verbatim) si se spune asta.
// pako: LICENSE (MIT) + nota zlib din antetul surselor portate din zlib (licenta pachetului e „(MIT AND Zlib)”).
const EXTRA = {
  'pako': [{ src: 'lib/zlib/deflate.js', from: 3, to: 21, label: 'antetul zlib, liniile 3-21' }],
};
const README_ONLY = new Set(['@nodable/entities', 'isarray@1.0.0']);

const [work, flag] = process.argv.slice(2);
if (!work) { console.error('utilizare: node mdb_bundle_inventory.js <dir-de-lucru> [--write]'); process.exit(2); }
const W = path.resolve(work); fs.mkdirSync(W, { recursive: true });
fs.writeFileSync(path.join(W, 'package.json'), '{"name":"mdbb","version":"1.0.0","private":true}\n');
fs.writeFileSync(path.join(W, 'entry.js'), "import MDBReader from 'mdb-reader';\nimport { Buffer } from 'buffer';\nif (typeof window !== 'undefined') { window.MDBReader = MDBReader; window.Buffer = Buffer; }\n");
fs.writeFileSync(path.join(W, 'shim.js'), "import { Buffer } from 'buffer';\nimport process from 'process';\nexport { Buffer, process };\n");
fs.writeFileSync(path.join(W, 'empty.js'), '');
if (!fs.existsSync(path.join(W, 'node_modules', 'mdb-reader')))
  cp.execSync('npm i --no-audit --no-fund --before=' + DATE + ' mdb-reader@3.2.0 buffer stream-browserify process events esbuild', { cwd: W, stdio: 'ignore' });
const common = 'npx esbuild entry.js --bundle --format=iife --global-name=MDBReaderBundle --platform=browser --inject:./shim.js --alias:stream=stream-browserify --alias:crypto=./empty.js';
cp.execSync(common + ' --minify --metafile=meta.json --outfile=out.js', { cwd: W, stdio: 'ignore' });
cp.execSync(common + ' --outfile=plain.js', { cwd: W, stdio: 'ignore' });

// pachetele din iesire (o versiune pe director; acelasi nume poate aparea in doua versiuni)
const meta = JSON.parse(fs.readFileSync(path.join(W, 'meta.json'), 'utf8'));
const pk = {};
for (const [f, v] of Object.entries(Object.values(meta.outputs)[0].inputs)) {
  const i = f.lastIndexOf('node_modules/'); if (i < 0 || !v.bytesInOutput) continue;
  const r = f.slice(i + 13).split('/'); const name = r[0].startsWith('@') ? r[0] + '/' + r[1] : r[0];
  const dir = path.join(W, f.slice(0, i + 13) + name); const p = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const id = name + '@' + p.version; pk[id] = pk[id] || { name, version: p.version, dir, bytes: 0, lic: typeof p.license === 'string' ? p.license : JSON.stringify(p.license || p.licenses) };
  pk[id].bytes += v.bytesInOutput;
}
// prezenta in bundle-ul vechi: nume de proprietati (.xxxxx) si siruri din codul fiecarui pachet (iesirea neminificata)
const B = fs.readFileSync(OLD, 'utf8'), P = fs.readFileSync(path.join(W, 'plain.js'), 'utf8');
const parts = P.split(/\n  \/\/ (node_modules\/[^\n]+)\n/), code = {};
for (let i = 1; i < parts.length; i += 2) {
  const f = parts[i], j = f.lastIndexOf('node_modules/'), r = f.slice(j + 13).split('/'); const name = r[0].startsWith('@') ? r[0] + '/' + r[1] : r[0];
  const dir = path.join(W, f.slice(0, j + 13) + name); const v = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
  code[name + '@' + v] = (code[name + '@' + v] || '') + parts[i + 1];
}
const rows = [];
for (const [id, p] of Object.entries(pk).sort()) {
  const toks = new Set(); const c = code[id] || '';
  (c.match(/\.[A-Za-z_$][A-Za-z0-9_$]{4,}/g) || []).forEach(t => toks.add(t));
  (c.match(/"[^"\n\\]{5,50}"/g) || []).forEach(t => { if (!/node_modules\//.test(t)) toks.add(t.slice(1, -1)); });
  const a = [...toks], hit = a.filter(t => B.includes(t)).length;
  // fisierul de licenta (sau sectiunea din README), copiat verbatim
  const files = fs.readdirSync(p.dir).filter(f => /^(licen[cs]e|copying)/i.test(f));
  const lic = [];
  if (files.length) lic.push({ inPkg: files[0], text: fs.readFileSync(path.join(p.dir, files[0]), 'utf8') });
  else if (README_ONLY.has(id) || README_ONLY.has(p.name)) {
    const rd = fs.readFileSync(path.join(p.dir, 'README.md'), 'utf8'); const k = rd.search(/^#+ *Licen[cs]e/mi);
    lic.push({ inPkg: 'README.md (sectiunea License)', text: rd.slice(k).replace(/\s+$/, '') + '\n', readme: true });
  }
  for (const x of EXTRA[p.name] || []) {
    const src = fs.readFileSync(path.join(p.dir, x.src), 'utf8').split('\n').slice(x.from - 1, x.to).join('\n') + '\n';
    lic.push({ inPkg: x.src + ' (' + x.label + ')', text: src, extra: true });
  }
  rows.push({ id, name: p.name, version: p.version, licence: p.lic, bytes: p.bytes, present: hit + '/' + a.length, pct: a.length ? Math.round(100 * hit / a.length) : 100, lic });
}
let bad = 0;
rows.forEach(r => { const flagP = r.pct < 60 ? '  <-- de verificat' : ''; if (!r.lic.length) bad++; console.log(r.id.padEnd(36), r.licence.padEnd(22), ('prezent ' + r.present).padEnd(16), r.lic.map(l => l.inPkg).join(' + ') || 'FARA LICENTA', flagP); });
console.log(rows.length + ' pachete (versiuni) in iesire; fara text de licenta: ' + bad);
if (flag === '--write') {
  fs.rmSync(OUTDIR, { recursive: true, force: true }); fs.mkdirSync(OUTDIR, { recursive: true });
  const inv = rows.map(r => ({ id: r.id, name: r.name, version: r.version, licence: r.licence, files: r.lic.map((l, i) => {
    const fn = r.id.replace('/', '+') + (l.extra ? '-NOTICE-zlib' : l.readme ? '-README-License' : '-LICENSE') + (i && !l.extra ? '-' + i : '') + '.txt';
    fs.writeFileSync(path.join(OUTDIR, fn), l.text);
    return { file: 'licenses/mdb-reader-bundle/' + fn, inPkg: l.inPkg, sha: crypto.createHash('sha256').update(l.text).digest('hex') };
  }) }));
  fs.writeFileSync(path.join(__dirname, 'mdb_bundle_inventory.json'), JSON.stringify({ date: DATE, packages: inv }, null, 1) + '\n');
  console.log('scris: ' + OUTDIR + ' si mdb_bundle_inventory.json');
}
