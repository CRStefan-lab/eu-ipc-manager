// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.40 (M5, D7) - trecerea unui spital de la CPIAAM Management, prin click, pe date demo.
//   node dev-tools/eu-tools/migrate_click.js <cpiaam_dir> <dist_eu> <port> <backup_out.json> [demo.json]
// <cpiaam_dir> = aplicatia CPIAAM publicata (index.html, ex. un checkout al lui crstefan-lab/cpiaam-management la 29f5050, 14.27).
// Pasii (METODE_0.40.md §3), pe demo-ul romanesc (date sintetice):
//   1. CPIAAM: incarca demo-ul, apoi backup-ul complet (expAll, ca butonul „Descarca Backup JSON”), scris in <backup_out.json>;
//   2. IPC Manager (editia EU), instalare noua: „Sari peste wizard — Incarca datele salvate” cu acel backup; numarul inregistrarilor pe
//      store trebuie sa fie acelasi (ce era sters in CPIAAM ramane marcat sters);
//   3. Configurare → Fisiere si backup → „Incarca Backup din fisier” cu acelasi backup: mesajul spune „din CPIAAM Management”;
//   4. Configurare → Tara → „Importa fisier” (profiles/RO.json) → „Salveaza”;
//   5. pagina „Securitate si date”: sectiunea 10, in ambele limbi;
//   6–7. (1.0 G5-i2) sectiunea 11, un rand pe sursa din registru, in ambele limbi; legatura din Despre o deschide.
// Captura RO a editiei EU cu profil, pe acelasi backup: capture.js <dist_eu> <out> <port> <backup_out.json> --profile profiles/RO.json.
const path = require('path'), fs = require('fs');
const boot = require('./sync2/boot.js');
const [CP, DIST, PORT = 3590, OUT, DEMO_ARG] = process.argv.slice(2);
if (!CP || !DIST || !OUT) { console.log('node migrate_click.js <cpiaam_dir> <dist_eu> <port> <backup_out.json> [demo.json]'); process.exit(2); }
const DEMO = DEMO_ARG || path.join(__dirname, '..', 'demo_data.json');
const RO_JSON = path.join(__dirname, '..', '..', 'profiles', 'RO.json');
let fail = 0;
const ok = (name, got, want) => { const g = typeof got === 'string' ? got : JSON.stringify(got), w = typeof want === 'string' ? want : JSON.stringify(want);
  const pass = g === w; if (!pass) fail++; console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
const counts = p => p.evaluate(async () => { const o = {}; for (const s of ST) { if (s === 'config') continue; const a = await gaAll(s); o[s] = a.length + '/' + a.filter(r => r._deleted).length } return o });

(async () => {
  // 1. CPIAAM: demo + backup
  const C = await boot(CP, +PORT, DEMO);
  const ver = await C.p.evaluate(() => APP_VERSION);
  await C.p.evaluate(() => { window.__cap = []; window.saveAs = (blob, name) => { blob.text().then(t => window.__cap.push({ name, t })) } });
  await C.p.evaluate(() => expAll()); await C.p.waitForFunction(() => window.__cap.length > 0, null, { timeout: 30000 });
  const bk = (await C.p.evaluate(() => window.__cap))[0];
  fs.writeFileSync(OUT, bk.t);
  const before = await counts(C.p);
  console.log('CPIAAM ' + ver + ': backup ' + bk.name + ' (' + bk.t.length + ' octeti) -> ' + OUT);
  ok('1. backup-ul CPIAAM are versiunea ' + ver + ' si nu are cheia AI', [JSON.parse(bk.t).version, /ai_api_key/.test(bk.t)], [ver, false]);
  await C.close();

  // 2. IPC Manager, instalare noua, importul din wizard
  const A = await boot(DIST, +PORT + 1, OUT); const p = A.p;
  // 1.3: dupa importul unui backup CPIAAM aplicatia arata pasii ramasi (showMigGuide); testul lor e in mig_guide_click.js
  await p.evaluate(() => closeM());
  const after = await counts(p);
  ok('2. dupa importul din wizard: aceleasi inregistrari pe store (total/sterse), ca in CPIAAM',
    Object.keys(before).filter(s => before[s] !== after[s]).map(s => s + ' ' + before[s] + ' -> ' + after[s]).join(', ') || 'toate', 'toate');
  ok('… numele spitalului si limba vin din backup', await p.evaluate(() => [!!CFG.hospital_name, CFG.lang]), [true, 'ro']);

  // 0.40 M5b: sectiunea 10 se vede si inainte de profil (pasii se citesc inainte de import)
  await p.evaluate(() => _goSecuritate()); await p.waitForTimeout(900);
  ok('… fara profil inca: pagina Securitate are sectiunea 10', await p.evaluate(() => { const e = document.getElementById('sec-10'); return !!e && /CPIAAM Management/.test(e.innerText) }), true);
  // 3. restaurarea din Configurare: mesajul de versiune
  A.dialogs.length = 0;
  await p.evaluate(() => { _cfgTab = 'date'; nav('config') }); await p.waitForTimeout(1000);
  const fc = p.waitForEvent('filechooser');
  await p.click('#app-mn button[onclick="impAll()"]'); await (await fc).setFiles(OUT);
  await p.waitForTimeout(3000);
  try { await p.waitForFunction(() => typeof nav === 'function' && document.getElementById('app-mn') && document.getElementById('app-mn').style.display !== 'none', null, { timeout: 20000 }) } catch (e) {}
  await p.waitForTimeout(1200);
  await p.evaluate(() => closeM());
  const msg = A.dialogs.find(d => /Backup-ul este din versiunea|Backup is from version/.test(d)) || '(niciun mesaj de versiune)';
  ok('3. restaurarea: „Backup-ul este din versiunea ' + ver + ' din CPIAAM Management (actuala: v…)”', new RegExp('versiunea ' + ver.replace('.', '\\.') + ' din CPIAAM Management \\(actuala: v').test(msg), true);
  const after2 = await counts(p);
  ok('… si dupa restaurare aceleasi inregistrari', Object.keys(before).filter(s => before[s] !== after2[s]).map(s => s + ' ' + before[s] + ' -> ' + after2[s]).join(', ') || 'toate', 'toate');

  // 4. profilul tarii prin card
  await p.evaluate(() => { _cfgTab = 'tara'; nav('config') }); await p.waitForTimeout(1500);
  const fc2 = p.waitForEvent('filechooser');
  await p.click('#cfg-tara button[onclick="cpImportFile()"]'); await (await fc2).setFiles(RO_JSON); await p.waitForTimeout(1500);
  await p.click('#cfg-tara button.bp[onclick="saveCountryProfile()"]'); await p.waitForTimeout(2000);
  ok('4. profilul RO salvat: metodele si echipa romanesti', await p.evaluate(() => [methodOf('cdi'), methodOf('haiCaseForm'), _team('s'), cpv('meta.country')].join(' ')), 'national fig2 CPIAAM RO');

  // 5. pagina Securitate, sectiunea 10, in ambele limbi
  for (const lang of ['ro', 'en']) {
    await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang() }, lang); await p.waitForTimeout(800);
    await p.evaluate(() => _goSecuritate()); await p.waitForTimeout(900);
    const t = await p.evaluate(() => { const e = document.getElementById('sec-10'); return e ? e.innerText : '' });
    const E = lang === 'en';
    ok('5. Securitate (' + lang + '): sectiunea 10, cu cei cinci pasi si ce nu trece',
      [/^10\. /.test(t), (E ? /Moving from CPIAAM Management/ : /Trecerea de la CPIAAM Management/).test(t), /CPIAAM4/.test(t), /IPCM1/.test(t), /IPCM_data\.json|IPC_Manager/.test(t),
       (E ? /never write to the same file/ : /nu scriu niciodata in acelasi fisier/).test(t)], [true, true, true, true, true, true]);
    // 1.0 G5-i2 - sectiunea 11: un rand pe sursa din registru (SOURCES), titlul in limba interfetei
    const s11 = await p.evaluate(() => { const e = document.getElementById('sec-11'); return e ? { t: e.querySelector('h3').innerText, rows: e.querySelectorAll('tr.src-row').length,
      n: SOURCES.length, ears: /EARS-Net/.test(e.innerText), eucast: /v16\.1/.test(e.innerText) } : null });
    ok('6. Securitate (' + lang + '): sectiunea 11, cate un rand pe sursa din registru', s11 && [s11.t, s11.rows === s11.n && s11.n > 0, s11.ears, s11.eucast],
      [E ? '11. External sources and their versions' : '11. Surse externe si versiunile lor', true, true, true]);
  }
  // 1.0 G5-i2 - legatura din Despre duce la sectiunea 11
  await p.evaluate(() => nav('about')); await p.waitForTimeout(800);
  await p.click('a[onclick^="_goSecSources"]'); await p.waitForTimeout(1200);
  ok('7. Despre -> „External sources and their versions” deschide pagina Securitate cu sectiunea 11', await p.evaluate(() => [A.page, !!document.getElementById('sec-11')]), ['securitate', true]);
  if (A.errors.length) { console.log('Erori in pagina: ' + A.errors.join(' | ')); fail++ }
  console.log(fail ? '\n' + fail + ' esuate.' : '\nToate trec.');
  await A.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('OPRIT: ' + e.stack); process.exit(2) });
