// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// demo_click.js (1.0 G0-f, F1) — marcajul demo si legarea fisierului prin butoanele aplicatiei, pe toate caile de import:
//   1. wizard-ul cu fisierul demo: banda apare, nimic legat;
//   2. Configurare → Date → „Reconnect to an existing file” cu un fisier REAL (fara `_demo`), cu date locale: dialogul, „schimba fisierul”
//      (copia de siguranta prin showSaveFilePicker simulat), importul replace: banda dispare si ramane disparuta dupa reincarcare; fisierul real
//      e legat;
//   3. acelasi drum inapoi spre fisierul demo: banda apare, iar legatura veche se uita (fisierul demo nu devine fisier de sincronizare);
//   4. baza golita, apoi „Reconnect to an existing file” cu fisierul demo, fara date locale: banda apare, nimic legat;
//   2c (1.0 G5-c, 5). cu datele spitalului si fisierul real legat, „Merge data” cu demo-ul: refuz cu mesaj, nicio inregistrare din demo in
//      baza (demo-ul are una in plus, `demo_only_g5c`), banda nu apare, legatura si numele fisierului raman cele de dinainte.
// Selectorii de fisier ai browserului sunt inlocuiti cu unii care intorc fisierele date (Chromium headless nu ii deschide).
// Uz: node dev-tools/eu-tools/demo_click.js <dist> <demo.json> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, demo, port] = process.argv.slice(2);
if (!dist || !demo || !port) { console.error('Uz: node demo_click.js <dist> <demo.json> <port>'); process.exit(2); }
const DEMO_TXT = fs.readFileSync(demo, 'utf8');
// fisierul „real”: acelasi continut, fara marcajele demo si cu alt nume de spital (date sintetice, doar pentru test)
const realObj = JSON.parse(DEMO_TXT); delete realObj._demo; delete realObj._disclaimer; delete realObj._generated;
if (realObj.config) realObj.config.hospital_name = 'Test Hospital (not demo)';
const REAL_TXT = JSON.stringify(realObj);
// 1.0 G5-c: demo-ul cu o inregistrare IAAM in plus, ca sa se vada daca „Merge data” a citit ceva din el
const demo2Obj = JSON.parse(DEMO_TXT); demo2Obj.iaam = (demo2Obj.iaam || []).concat([Object.assign({}, (demo2Obj.iaam || [])[0] || {}, { id: 'demo_only_g5c' })]);
const DEMO2_TXT = JSON.stringify(demo2Obj);
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
  const p = path.join(path.resolve(dist), f); if (!p.startsWith(path.resolve(dist)) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(+port);
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); const pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 }, locale: 'en-GB' });
  // selectorii simulati: window.__pick = 'demo' | 'real' alege ce intoarce showOpenFilePicker; showSaveFilePicker scrie in memorie
  await ctx.addInitScript(([demoTxt, realTxt, demo2Txt]) => {
    const mk = (txt, nm) => ({ kind: 'file', name: nm, getFile: async () => new File([txt], nm, { type: 'application/json' }),
      queryPermission: async () => 'granted', requestPermission: async () => 'granted', isSameEntry: async o => o && o.name === nm,
      createWritable: async () => ({ write: async () => {}, close: async () => {} }) });
    window.showOpenFilePicker = async () => { const w = sessionStorage.getItem('__pick');
      return [w === 'real' ? mk(realTxt, 'hospital_sync.json') : w === 'demo2' ? mk(demo2Txt, 'demo_data.json') : mk(demoTxt, 'demo_data.json')]; };
    window.showSaveFilePicker = async () => ({ name: 'backup.json', createWritable: async () => ({ write: async () => {}, close: async () => {} }) });
  }, [DEMO_TXT, REAL_TXT, DEMO2_TXT]);
  const pg = await ctx.newPage();
  const errs = [], msgs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => { msgs.push(d.message()); d.accept(); });
  const state = () => pg.evaluate(async () => ({ band: !!(document.getElementById('demo-band') && document.getElementById('demo-band').offsetParent),
    text: ((document.getElementById('demo-band') || {}).innerText || '').slice(0, 40), demo: !!demoMeta(), linked: !!_fileHandle,
    file: CFG.sync_file_name || '', saved: await loadFileHandle().then(h => h ? h.name : null).catch(() => 'err'), hosp: CFG.hospital_name, year: A.year }));
  const pick = w => pg.evaluate(x => sessionStorage.setItem('__pick', x), w);
  const toSync = async () => { await pg.evaluate(() => { nav('config'); }); await pg.waitForTimeout(400); await pg.evaluate(() => { _cfgTab = 'date'; render(); }); await pg.waitForTimeout(600); };

  // 1. wizard-ul cu demo-ul
  await pg.goto('http://127.0.0.1:' + port + '/'); await pg.waitForTimeout(2000);
  await pick('demo');
  let nav = pg.waitForNavigation({ timeout: 30000 }).catch(() => null);
  await pg.getByText('I already have data', { exact: false }).first().click(); await nav; await pg.waitForTimeout(3500);
  let s = await state();
  ok('1. wizard + demo: banda vizibila, marcaj pus, nimic legat, anul 2026', [s.band, s.demo, s.linked, s.file, s.saved, s.year], [true, true, false, '', null, 2026]);

  // 2. Configurare → Date → Reconnect, fisier real, cu date locale → dialogul → schimba fisierul
  await toSync(); await pick('real');
  await pg.click('#cfg-sync button[onclick="syncReadFile()"]'); await pg.waitForTimeout(800);
  await pg.click('#mov [onclick="_fileActionSwitch()"]'); await pg.waitForTimeout(4000);
  s = await state();
  ok('2. schimbarea pe un fisier real: banda disparuta, marcaj scos, fisierul real legat, spitalul din fisier', [s.band, s.demo, s.linked, s.file, s.hosp], [false, false, true, 'hospital_sync.json', 'Test Hospital (not demo)']);
  await pg.reload(); await pg.waitForTimeout(3500);
  s = await state();
  ok('2b. dupa reincarcare: tot fara banda si fara marcaj', [s.band, s.demo], [false, false]);

  // 2c. „Merge data” cu demo-ul peste datele spitalului: refuz (1.0 G5-c, punctul 5)
  // dupa reincarcarea din 2b handle-ul simulat nu mai e legat (nu se poate salva in IndexedDB): se compara legatura inainte / dupa,
  // ca la un calculator deconectat, unde fara refuz „Merge data” ar fi legat demo-ul (_fileHandle=tempHandle) si l-ar fi importat
  await toSync(); await pick('demo2'); msgs.length = 0; const pre2c = await state();
  await pg.click('#cfg-sync button[onclick="syncReadFile()"]'); await pg.waitForTimeout(800);
  await pg.click('#mov [onclick="_fileActionMerge()"]'); await pg.waitForTimeout(3000);
  s = await state();
  const inDb = await pg.evaluate(async () => (await gaAll('iaam')).some(r => r.id === 'demo_only_g5c'));
  ok('2c. Merge data cu demo-ul: mesajul de refuz, nimic din demo in baza, fara banda, legatura si numele fisierului neschimbate (fisierul real)',
    [msgs.some(m => /The chosen file is the demo \(synthetic data\)|Fisierul ales e demo-ul \(date sintetice\)/.test(m)), inDb, s.band, s.demo, s.linked === pre2c.linked, s.file],
    [true, false, false, false, true, 'hospital_sync.json']);

  // 3. inapoi spre demo, pe acelasi drum
  await toSync(); await pick('demo');
  await pg.click('#cfg-sync button[onclick="syncReadFile()"]'); await pg.waitForTimeout(800);
  await pg.click('#mov [onclick="_fileActionSwitch()"]'); await pg.waitForTimeout(4000);
  s = await state();
  ok('3. schimbarea pe fisierul demo: banda vizibila, marcaj pus, legatura veche uitata (nimic legat, nimic salvat)', [s.band, s.demo, s.linked, s.file, s.saved], [true, true, false, '', null]);

  // 4. baza golita, apoi deschiderea demo-ului din Configurare fara date locale
  await pg.evaluate(async () => { for (const st of ST) { if (st === 'config') continue; await cl(st); } localStorage.removeItem(LSP + 'demo'); demoBandRefresh(); });
  await toSync(); await pick('demo');
  await pg.click('#cfg-sync button[onclick="syncReadFile()"]'); await pg.waitForTimeout(4000);
  s = await state();
  ok('4. fara date locale, Reconnect cu demo-ul: banda vizibila, nimic legat, anul 2026', [s.band, s.demo, s.linked, s.file, s.saved, s.year], [true, true, false, '', null, 2026]);

  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
