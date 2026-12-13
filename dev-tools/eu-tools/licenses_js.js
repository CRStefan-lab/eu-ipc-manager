// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Scrie src/js/licenses.js din src/lib/LIBRARIES.md si fisierele de licenta din src/lib/licenses (0.30), plus APP_LICENSES din LICENSE si
// LICENSES/CC-BY-SA-4.0.txt (0.44 P3: licentele aplicatiei). Textele intra verbatim.
// Utilizare: node dev-tools/eu-tools/licenses_js.js          (scrie)
//            node dev-tools/eu-tools/licenses_js.js --check  (iesire 1 daca src/js/licenses.js nu e exact ce ar scrie; ruleaza in suita)
const fs = require('fs'), path = require('path');
const { readTable, LIB } = require('./libs_check.js');
const OUT = path.join(__dirname, '..', '..', 'src', 'js', 'licenses.js');

function build() {
  const rows = readTable().rows.filter(r => /^licenses\//.test(r.file));
  const main = rows.filter(r => !/^licenses\/mdb-reader-bundle\//.test(r.file));
  const bund = rows.filter(r => /^licenses\/mdb-reader-bundle\//.test(r.file));
  const txt = r => fs.readFileSync(path.join(LIB, r.file), 'utf8');
  let s = '// SPDX-License-Identifier: EUPL-1.2\n// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan\n' +
    '// 0.30 - textele de licenta ale bibliotecilor incluse in fisier (src/lib), copiate VERBATIM din src/lib/licenses/ (fiecare e fisierul\n' +
    '// de licenta din pachetul npm, cu suma in LIBRARIES.md). Panoul „Licente” de pe pagina Securitate le arata asa cum sunt.\n' +
    '// NU se editeaza de mana: il scrie dev-tools/eu-tools/licenses_js.js din LIBRARIES.md (suita verifica sa fie la zi, --check).\n' +
    '// SheetJS (Apache-2.0): pachetul nu are fisier NOTICE; atribuirea (antetul fisierului + copyright) e in SEC_BUNDLED_LIBS, campul notice.\n' +
    'const LIB_LICENSES={\n';
  for (const r of main) s += '  ' + JSON.stringify(r.pkg) + ':' + JSON.stringify(txt(r)) + ',\n';
  s += '};\n' +
    '// 0.30 (5) - pachetele din mdb-reader.bundle.js (CPIAAM v12.41), reconstituite si verificate de dev-tools/eu-tools/mdb_bundle_inventory.js:\n' +
    '// pachetul, licenta si textele lui (src = locul din pachet; un extras din README sau din sursa e numit asa).\n' +
    'const MDB_BUNDLE_LICENSES=[\n';
  const by = {};
  for (const r of bund) (by[r.pkg] = by[r.pkg] || { pkg: r.pkg, lic: r.lic, texts: [] }).texts.push({ src: r.inPkg, text: txt(r) });
  for (const p of Object.values(by)) s += '  ' + JSON.stringify(p) + ',\n';
  s += '];\n';
  // 0.44 (P3) - licentele aplicatiei, verbatim: EUPL-1.2 EN si RO din LICENSE (feliile dintre separatoare; ambele versiuni oficiale,
  // art. 13), CC BY-SA 4.0 (EN) din LICENSES/CC-BY-SA-4.0.txt. Pagina Securitate, sectiunea 9, le arata asa cum sunt.
  const a = appLicences();
  s += '// 0.44 (P3) - licentele aplicatiei, verbatim: EUPL-1.2 (engleza si romana, din LICENSE) si CC BY-SA 4.0 (engleza, din LICENSES/).\n' +
    'const APP_LICENSES={\n' + Object.keys(a).map(k => '  ' + k + ':' + JSON.stringify(a[k])).join(',\n') + '\n};\n';
  return s;
}
// Feliile din LICENSE: preambulul, apoi doua blocuri cu titlul intre separatoare (P1). Separatorul e o linie de 80 de „=”; textul englez se
// termina cu newline-ul lui (sursa il are), urmat de linia goala dinaintea separatorului; textul romanesc merge pana la sfarsit (fara newline final).
function appLicences() {
  const ROOT = path.join(__dirname, '..', '..'), SEP = '='.repeat(80);
  const L = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8');
  const hEn = SEP + '\nEUPL-1.2 — English\n' + SEP + '\n\n', hRo = '\n\n' + SEP + '\nEUPL-1.2 — română\n' + SEP + '\n\n';
  const i = L.indexOf(hEn), j = L.indexOf(hRo);
  if (i < 0 || j < 0 || j < i) throw new Error('LICENSE: separatoarele EUPL-1.2 English / română lipsesc');
  return { eupl_en: L.slice(i + hEn.length, j + 1), eupl_ro: L.slice(j + hRo.length),
    cc_by_sa_en: fs.readFileSync(path.join(ROOT, 'LICENSES', 'CC-BY-SA-4.0.txt'), 'utf8') };
}
module.exports = { build, OUT, appLicences };
if (require.main === module) {
  const s = build();
  if (process.argv.includes('--check')) { const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === s; console.log(ok ? 'licenses.js la zi' : 'licenses.js NU e la zi: node dev-tools/eu-tools/licenses_js.js'); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(OUT, s); console.log('scris ' + OUT + ' (' + s.length + ' caractere)');
}
