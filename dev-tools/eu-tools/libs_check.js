// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Verifica bibliotecile din src/lib fata de src/lib/LIBRARIES.md (0.30): fiecare fisier din tabel exista si are suma
// SHA-256 scrisa acolo, iar in src/lib nu sta niciun fisier netrecut in tabel. Fisierele nu se editeaza niciodata.
// Utilizare: node dev-tools/eu-tools/libs_check.js          (local, ruleaza si in suita)
//            node dev-tools/eu-tools/libs_check.js --npm    (in plus: descarca pachetele din registry.npmjs.org, verifica
//                                                            integritatea si compara fiecare fisier cu cel din pachet)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const LIB = path.join(__dirname, '..', '..', 'src', 'lib');
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

function readTable() {
  const md = fs.readFileSync(path.join(LIB, 'LIBRARIES.md'), 'utf8');
  const rows = [];
  for (const line of md.split('\n')) {
    const m = line.match(/^\| `([^`]+)` \| ([^|]+?) \| ([^|]+?) \| `([0-9a-f]{64})` \| ([^|]+?) \|$/);
    if (m) rows.push({ file: m[1], pkg: m[2].trim(), inPkg: m[3].trim().replace(/`/g, ''), sha: m[4], lic: m[5].trim() });
  }
  const integ = {};
  for (const line of md.split('\n')) {
    const m = line.match(/^\| (@?[a-z0-9._/-]+@[0-9.]+) \| `(sha512-[A-Za-z0-9+/=]+)` \|$/);
    if (m) integ[m[1]] = m[2];
  }
  return { rows, integ };
}

function listFiles(dir, base = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? listFiles(path.join(dir, e.name), base + e.name + '/') : [base + e.name]);
}

function check() {
  const { rows, integ } = readTable();
  const errors = [];
  if (!rows.length) errors.push('LIBRARIES.md: niciun rand de fisier recunoscut');
  for (const r of rows) {
    const p = path.join(LIB, r.file);
    if (!fs.existsSync(p)) { errors.push(r.file + ': lipseste'); continue; }
    const got = sha256(fs.readFileSync(p));
    if (got !== r.sha) errors.push(r.file + ': SHA-256 ' + got + ', in LIBRARIES.md ' + r.sha);
  }
  const listed = new Set(rows.map(r => r.file).concat(['LIBRARIES.md']));
  for (const f of listFiles(LIB)) if (!listed.has(f)) errors.push(f + ': in src/lib, dar nu e in LIBRARIES.md');
  return { ok: !errors.length, errors, rows, integ };
}

async function checkNpm(res) {
  const zlib = require('zlib');
  // tar minimal (ustar): fisierele din pachet, pe nume
  const untar = buf => { const out = {}; let o = 0; while (o + 512 <= buf.length) { const name = buf.slice(o, o + 100).toString().replace(/\0.*$/s, ''); if (!name) break;
    const pre = buf.slice(o + 345, o + 500).toString().replace(/\0.*$/s, ''); const size = parseInt(buf.slice(o + 124, o + 136).toString().replace(/\0.*$/s, '').trim() || '0', 8);
    out[(pre ? pre + '/' : '') + name] = buf.slice(o + 512, o + 512 + size); o += 512 + Math.ceil(size / 512) * 512; } return out; };
  const errors = [];
  const pkgs = [...new Set(res.rows.filter(r => /@\d/.test(r.pkg) && !/bundle/.test(r.pkg)).map(r => r.pkg))];
  for (const pkg of pkgs) {
    const at = pkg.lastIndexOf('@'), name = pkg.slice(0, at), ver = pkg.slice(at + 1);
    const meta = await (await fetch('https://registry.npmjs.org/' + name.replace('/', '%2f') + '/' + ver)).json();
    const tgz = Buffer.from(await (await fetch(meta.dist.tarball)).arrayBuffer());
    const integ = 'sha512-' + crypto.createHash('sha512').update(tgz).digest('base64');
    if (integ !== meta.dist.integrity) errors.push(pkg + ': pachetul descarcat nu are integritatea din registry');
    if (res.integ[pkg] !== meta.dist.integrity) errors.push(pkg + ': integritatea din LIBRARIES.md difera de registry');
    const files = untar(zlib.gunzipSync(tgz));
    for (const r of res.rows.filter(r => r.pkg === pkg)) {
      // 0.33 - subsetul de iconite Lucide: se reface din pachet cu icons_js.js si se compara suma
      if (/^icons\/\*\.svg \(subset/.test(r.inPkg)) {
        const got = sha256(require('./icons_js.js').build(files));
        if (got !== r.sha) errors.push(r.file + ': refacut din ' + pkg + ' are SHA-256 ' + got + ', in LIBRARIES.md ' + r.sha);
        continue;
      }
      // „cale (eticheta)” = extras (sectiunea License din README, antetul zlib din pako): trebuie sa fie continut in fisierul din pachet
      const excerpt = / \(/.test(r.inPkg), inPath = r.inPkg.replace(/ \(.*$/, '');
      const f = files['package/' + inPath];
      if (!f) { errors.push(r.file + ': ' + inPath + ' lipseste din ' + pkg); continue; }
      if (excerpt ? !f.toString('utf8').includes(fs.readFileSync(path.join(LIB, r.file), 'utf8')) : sha256(f) !== r.sha) errors.push(r.file + ': difera de ' + pkg + '/' + r.inPkg);
    }
    console.log('  npm ' + pkg + ': ' + meta.dist.integrity.slice(0, 24) + '…, licenta ' + meta.license);
  }
  return errors;
}

module.exports = { check, readTable, LIB };

if (require.main === module) (async () => {
  const res = check();
  console.log('src/lib: ' + res.rows.length + ' fisiere in LIBRARIES.md' + (res.ok ? ', toate cu suma corecta' : ''));
  res.errors.forEach(e => console.log('  EROARE ' + e));
  let npmErr = [];
  if (process.argv.includes('--npm')) { npmErr = await checkNpm(res); npmErr.forEach(e => console.log('  EROARE ' + e)); if (!npmErr.length) console.log('npm: fiecare fisier e identic cu cel din pachet'); }
  process.exit(res.ok && !npmErr.length ? 0 : 1);
})();
