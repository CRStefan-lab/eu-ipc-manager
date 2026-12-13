// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// public_export.js <out-dir> [--json raport.json]  (0.44 P4) — instantaneul sursei pentru repo-ul public (D1 = V3, D2: fara istoric).
//
// 1. Ia DOAR fisierele urmarite de git (`git ls-files`) care sunt pe lista permisa (PUBLIC_ALLOW: nume de fisiere si tipare, nu directoare
//    intregi din dev-tools; D5, D6). Notele interne (CLAUDE.md, INVESTIGATIE / VERIFICARE / PORTARE / AUDIT / DEFECTE …), portare_ro_*,
//    ref/ (ReferencePPS.mdb, exporturile ECDC — D4) si dev-tools/ro_suite/ (copiile RO verbatim contin cai din Drive-ul autorului si nu se
//    editeaza; suita sare corpul RO cand lipseste) raman in afara. Directorul de iesire trebuie sa nu existe sau sa fie gol.
// 2. Poarta (gate) pe instantaneu: un CNP cu cifra de control valida care nu e unul din CNP-urile sintetice declarate pe fisier
//    (PUBLIC_CNP_DECLARED: sumele lor SHA-256, deci valorile, nu numarul);
//    adresa personala a userului (luata la rulare din istoricul git: autorii si committerii care nu sunt adrese noreply; adresa de
//    contact a aplicatiei e publica si nu se cauta); caile din Drive; numele vechi ale folderelor RO; numele spitalului (cautat dupa
//    suma SHA-256 a cuvantului, ca numele sa nu stea scris nici aici); chei (Google AI, OpenAI, GitHub, Slack, chei private); un .js fara
//    antet SPDX; un fisier in afara listei.
// 3. Construieste dist/ dintr-o copie a instantaneului (node build.js) si trece aceeasi poarta peste dist/index.html si dist/sw.js;
//    scrie md5-ul lor (nota de release; workflow-ul Actions din repo-ul public il compara cu build-ul lui, P5).
// Iese cu 1 la orice constatare: instantaneul nu se publica. Exportul NU impinge nimic: userul copiaza directorul in repo-ul public.
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');

// Lista permisa: fiecare tipar se potriveste pe calea relativa intreaga (/ ca separator).
const PUBLIC_ALLOW = [
  /^(\.gitattributes|\.gitignore|CITATION\.cff|CONTRIBUTING\.md|LICENSE|README\.md|build\.js|serve\.js|version\.json)$/,
  /^LICENSES\/[^/]+\.txt$/,
  /^\.github\/workflows\/[^/]+\.yml$/,             // tinta lui PUBLIC_MAP (in repo-ul privat nu exista .github/: nu ruleaza aici)
  /^dev-tools\/public\/workflows\/[^/]+\.yml$/,
  /^src\//,
  /^profiles\/[^/]+\.json$/,
  /^docs\/[^/]+\.md$/,
  /^dev-tools\/(check_changelog_quotes|generate_demo_data|test_pure|test_xdr_engine)\.js$/,
  /^dev-tools\/demo_data(_en)?\.json$/,
  /^dev-tools\/demo\/[^/]+\.js$/,
  /^dev-tools\/demo\/en\/[^/]+\.js(on)?$/,
  /^dev-tools\/eu-tools\/[^/]+\.js$/,
  /^dev-tools\/eu-tools\/sync2\/[^/]+\.js$/,
  /^dev-tools\/eu-tools\/(emoji_ranges|mdb_bundle_inventory|package|package-lock|css_colors_limits|dlg_style_limits)\.json$/,   // D0: si pragurile colors.js (K0) si style= (D0), citite de suita
  /^dev-tools\/eu-tools\/(normcap\.py|README\.md|TRANSLATION_GUIDE\.md)$/,
];
// Fisierele copiate in instantaneu sub alt nume: workflow-ul Actions sta in repo-ul privat in afara lui .github/, ca sa nu ruleze aici (P5).
const PUBLIC_MAP = f => f.replace(/^dev-tools\/public\/workflows\//, '.github/workflows/');
// CNP-urile SINTETICE valide din teste (date 1 ianuarie / 2 februarie, pentru labDinCNP si plasa uneltelor de forma), pe fisier, ca sume
// SHA-256 ale valorii (0.44 P4 b): orice alt CNP valid opreste exportul, chiar daca numarul aparitiilor e acelasi. Un CNP sintetic nou intr-un
// test intra aici cu suma lui.
const PUBLIC_CNP_DECLARED = {
  'dev-tools/test_xdr_engine.js': [
    'e80ad050ac145c38425a8d89cac1924e950924e25f7548928957f93fd194e30e', 'b39d727b53d6d6066dcf72e1a575a074abe02b9a0fd253000694ce1baf24f4aa',
    '60c7101aa2b5487ba0a27b0498021db2aed4974dad2d6cf8cdc860bf0a77386a', 'daff82d739b45f06c37f94e88edbdba05399a9775dfcf8c068823cec9ade9555',
    'fbee5f4f31b461130e1ce1fa0284e9bed8b420e6e67b9af1db48aac1ad0c1a3d', 'f3c65e1423620631f2cb339c3bb8aa58ed1de0a82cc643a8954b854416a6348f',
    '20763c789ac52c7d51ccee06ba48b09ef8c0109f5f85004f732543057cad03b3', 'c9f7b4a7399d8a037779bbdf40a1ed5f67b298c856d071bb0151dfb9b69ac62a',
    'd7da6f93b2b4bbea7c1b031739b67e32f65eaf84aa60ff95a75c87952ff255a5', '02a6184c4fb91ef021c269feab97698dfd86314b3c93dd716301d871774456a2'],
  'dev-tools/eu-tools/methods_click.js': ['e80ad050ac145c38425a8d89cac1924e950924e25f7548928957f93fd194e30e'],
};
// Fara antet SPDX: bibliotecile (byte cu byte) si copiile RO verbatim (md5 in ro_suite/run.js).
const SPDX_EXEMPT = [/^src\/lib\//, /^dev-tools\/ro_suite\/test_[^/]+\.js$/];
// 0.44 (P4 c) - termenii privati ai portii NU stau in unealta (unealta intra in instantaneu): sunt in public_gate.private.json, langa ea,
// fisier urmarit de git in repo-ul privat si absent de pe PUBLIC_ALLOW. Acolo: `terms` (cai din Drive, numele vechi ale folderelor RO; cautate
// ca text) si `tokenHashes` (numele spitalului: SHA-256 al cuvantului cu litere mici + lungimea; o suma fara sare a unui cuvant de 5 litere se
// poate inversa, deci nu se publica). Exportul se opreste fara fisier; in instantaneu unealta ramane fara el, iar gate() fara termeni nu-i cauta.
const PRIVATE_FILE = process.env.PUBLIC_GATE_PRIVATE || path.join(__dirname, 'public_gate.private.json');
function loadPrivate(file) {
  try { const o = JSON.parse(fs.readFileSync(file || PRIVATE_FILE, 'utf8'));
    // P4 (d): listele goale nu sunt un fisier valid (every() pe o lista goala e adevarat, deci poarta ar fi trecut fara sa caute nimic)
    if (!Array.isArray(o.terms) || !Array.isArray(o.tokenHashes) || !o.terms.length || !o.tokenHashes.length || !o.terms.every(t => typeof t === 'string' && t) || !o.tokenHashes.every(h => h && h.len > 0 && /^[0-9a-f]{64}$/.test(h.sha256))) return null;
    return o;
  } catch (e) { return null; }
}
const KEYS = [
  [/AIza[0-9A-Za-z_\-]{35}/g, 'cheie Google AI'],
  [/\bsk-(?:proj-)?[A-Za-z0-9_\-]{20,}/g, 'cheie OpenAI / compatibila'],
  [/\bsk-ant-[A-Za-z0-9_\-]{20,}/g, 'cheie Anthropic'],
  [/\bgh[pousr]_[A-Za-z0-9]{36,}/g, 'token GitHub'],
  [/\bgithub_pat_[A-Za-z0-9_]{40,}/g, 'token GitHub'],
  [/\bxox[abposr]-[A-Za-z0-9-]{10,}/g, 'token Slack'],
  [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g, 'cheie privata'],
];
const BINARY = /\.(png|ico|jpg|jpeg|gif|webp|woff2?|mdb|xlsx|zip|pdf)$/i;
const CNP_W = [2, 7, 9, 1, 4, 6, 3, 5, 8, 2, 7, 9];

function cnpValid(s) {
  if (!/^[1-9]\d{12}$/.test(s)) return false;
  let t = 0; for (let i = 0; i < 12; i++) t += (+s[i]) * CNP_W[i];
  let c = t % 11; if (c === 10) c = 1; return c === +s[12];
}
const allowed = f => PUBLIC_ALLOW.some(re => re.test(f));
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const _winCache = new Map();
const _shaWin = w => { let h = _winCache.get(w); if (h === undefined) { h = sha(w); _winCache.set(w, h); } return h; };

// gate({files:{cale:continut|Buffer}, personal:[adrese], cnpDeclared, tokenHashes, requireSpdx, checkAllow}) -> [{file, kind, detail}]
// Pura: fara disc, fara git. Detaliul nu repeta niciodata valoarea gasita (un CNP sau o adresa nu ajung in iesire).
function gate(o) {
  const out = [], personal = (o.personal || []).map(x => x.toLowerCase()).filter(Boolean);
  const cnpDecl = o.cnpDeclared || PUBLIC_CNP_DECLARED, hashes = o.tokenHashes || [], terms = o.terms || [];
  const lens = new Set(hashes.map(h => h.len));
  for (const f of Object.keys(o.files).sort()) {
    const v = o.files[f];
    if (o.checkAllow !== false && !allowed(f)) out.push({ file: f, kind: 'in afara listei', detail: 'fisierul nu e pe lista permisa (PUBLIC_ALLOW)' });
    if (BINARY.test(f) || Buffer.isBuffer(v)) continue;
    const s = String(v), low = s.toLowerCase();
    const allowCnp = new Set(cnpDecl[f] || []);
    const cnps = (s.match(/(?<!\d)\d{13}(?!\d)/g) || []).filter(x => cnpValid(x) && !allowCnp.has(sha(x))).length;
    if (cnps) out.push({ file: f, kind: 'CNP', detail: cnps + ' numere de 13 cifre cu cifra de control valida, nedeclarate (PUBLIC_CNP_DECLARED)' });
    personal.forEach((a, i) => { if (low.indexOf(a) >= 0) out.push({ file: f, kind: 'adresa personala', detail: 'adresa personala nr. ' + (i + 1) + ' din istoricul git' }); });
    terms.forEach(t => { if (s.indexOf(t) >= 0) out.push({ file: f, kind: 'termen', detail: t.slice(0, 4) + '…' }); });
    if (lens.size) {
      const seen = new Set();
      const hit = new Set();
      (low.match(/\p{L}+/gu) || []).forEach(w => { const cs = Array.from(w); lens.forEach(n => { for (let i = 0; i + n <= cs.length; i++) {
        const win = cs.slice(i, i + n).join(''); if (seen.has(win)) continue; seen.add(win); const h = _shaWin(win);
        hashes.forEach(x => { if (x.len === n && x.sha256 === h && !hit.has(x.what)) { hit.add(x.what); out.push({ file: f, kind: 'nume', detail: x.what }); } }); } }); });
    }
    KEYS.forEach(([re, what]) => { if ((s.match(re) || []).length) out.push({ file: f, kind: 'cheie', detail: what }); });
    if (o.requireSpdx !== false && /\.js$/.test(f) && !SPDX_EXEMPT.some(re => re.test(f))) {
      const b = s.slice(0, 2) === '#!' ? s.slice(s.indexOf('\n') + 1) : s;
      if (!/^\/\/ SPDX-License-Identifier: EUPL-1\.2\n\/\/ SPDX-FileCopyrightText: /.test(b)) out.push({ file: f, kind: 'SPDX', detail: 'fara antetul SPDX' });
    }
    if (o.requireSpdx !== false && /^src\/(index\.html|styles\.css)$/.test(f) && !/SPDX-License-Identifier: EUPL-1\.2/.test(s.slice(0, 400)))
      out.push({ file: f, kind: 'SPDX', detail: 'fara antetul SPDX' });
  }
  return out;
}

// Adresele personale din istoricul git (autor si committer), fara noreply; adresa de contact a aplicatiei (publica) iese.
function personalFromGit(root) {
  let raw = '';
  try { raw = cp.execSync('git log --all --format=%ae%n%ce', { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { return null; }
  const contact = ((fs.readFileSync(path.join(root, 'src', 'js', 'country', 'eu.js'), 'utf8').match(/contactEmail:\s*'([^']+)'/) || [])[1] || '').toLowerCase();
  return [...new Set(raw.split('\n').map(x => x.trim().toLowerCase()).filter(Boolean))]
    .filter(a => !/^noreply@(anthropic\.com|github\.com)$/.test(a) && !/@users\.noreply\.github\.com$/.test(a) && a !== contact);
}

function trackedAllowed(root) {
  return cp.execSync('git ls-files -z', { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean).filter(allowed).sort();
}
const md5 = b => crypto.createHash('md5').update(b).digest('hex');
// Liniile din nota de release pe care workflow-ul le cauta (grep -oE 'dist/index\.html md5: [0-9a-f]{32}', la fel pentru sw.js).
const releaseNote = d => 'dist/index.html md5: ' + d['index.html'] + '\ndist/sw.js md5: ' + d['sw.js'];

function main() {
  const args = process.argv.slice(2), jo = args.indexOf('--json'), jsonOut = jo >= 0 ? args[jo + 1] : null;
  const outDir = args.find((a, i) => !a.startsWith('--') && !(jo >= 0 && i === jo + 1));
  if (!outDir) { console.log('Utilizare: node dev-tools/eu-tools/public_export.js <out-dir> [--json raport.json]'); process.exit(2); }
  const out = path.resolve(outDir);
  if (fs.existsSync(out) && fs.readdirSync(out).length) { console.log('OPRIT: ' + out + ' exista si nu e gol.'); process.exit(2); }
  if (out === ROOT || out.startsWith(ROOT + path.sep)) { console.log('OPRIT: iesirea nu poate fi in repo-ul privat.'); process.exit(2); }
  const priv = loadPrivate();
  if (!priv) { console.log('OPRIT: lipseste fisierul privat al portii sau e invalid / gol (' + path.relative(ROOT, PRIVATE_FILE) + ', termenii si numele spitalului): poarta nu ruleaza fara el.'); process.exit(2); }
  const personal = personalFromGit(ROOT);
  if (!personal) { console.log('OPRIT: istoricul git nu se poate citi (adresele personale nu se pot cauta).'); process.exit(2); }
  const files = trackedAllowed(ROOT), map = {};
  const outFiles = [];
  for (const f of files) {
    const g = PUBLIC_MAP(f), src = path.join(ROOT, f), dst = path.join(out, g), buf = fs.readFileSync(src);
    fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, buf); outFiles.push(g);
    map[g] = BINARY.test(g) ? buf : buf.toString('utf8');
  }
  const rep = { files: files.length, personalChecked: personal.length, findings: gate({ files: map, personal, terms: priv.terms, tokenHashes: priv.tokenHashes }) };
  // build dintr-o copie, ca dist/ si notele tehnice sa nu ramana in instantaneu
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ipcm-public-build-'));
  try {
    for (const f of outFiles) { const d = path.join(tmp, f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(out, f), d); }
    cp.execFileSync(process.execPath, ['build.js'], { cwd: tmp, stdio: 'pipe' });
    const di = fs.readFileSync(path.join(tmp, 'dist', 'index.html')), ds = fs.readFileSync(path.join(tmp, 'dist', 'sw.js'));
    rep.dist = { 'index.html': md5(di), 'sw.js': md5(ds) };
    gate({ files: { 'dist/index.html': di.toString('utf8'), 'dist/sw.js': ds.toString('utf8') }, personal, terms: priv.terms, tokenHashes: priv.tokenHashes, checkAllow: false, requireSpdx: false })
      .forEach(x => rep.findings.push(x));
    if (!/^<!DOCTYPE html>\n<!--[\s\S]*?SPDX-License-Identifier: EUPL-1\.2[\s\S]*?-->/.test(di.toString('utf8').slice(0, 2000)))
      rep.findings.push({ file: 'dist/index.html', kind: 'SPDX', detail: 'antetul fisierului compilat lipseste' });
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(rep, null, 1));
  console.log('Instantaneu: ' + rep.files + ' fisiere in ' + out + '; adrese personale cautate: ' + rep.personalChecked);
  if (rep.dist) console.log('dist construit din instantaneu. Nota de release (liniile pe care le compara workflow-ul build-release):\n' + releaseNote(rep.dist));
  if (rep.findings.length) {
    console.log('OPRIT: ' + rep.findings.length + ' constatari — instantaneul NU se publica:');
    rep.findings.forEach(x => console.log('  ' + x.file + ' — ' + x.kind + ': ' + x.detail));
    process.exit(1);
  }
  console.log('Poarta: 0 constatari.');
}
module.exports = { gate, cnpValid, allowed, releaseNote, loadPrivate, PRIVATE_FILE, PUBLIC_MAP, PUBLIC_ALLOW, PUBLIC_CNP_DECLARED };
if (require.main === module) main();
