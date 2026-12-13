// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// lab_dates_click.js (1.0 G2-a, K1 + K1b) — datele din importul de laborator, prin dialogul aplicatiei (Antibiograma → Import), pe fisiere
// SINTETICE scrise de unealta (nimic dintr-un export real):
//   1. CSV tabelar cu datele in ordinea luna/zi (12/31/2026): importul se opreste cu mesajul, nimic scris;
//   2. CSV tabelar cu o data imposibila (2026-02-30) si una buna: ambele izolate intra, cel cu data imposibila fara data, iar mesajul
//      de la sfarsit il numara;
//   3. .xlsx cu celule de tip data Excel, numFmt 14 („m/d/yy”) si 22 („m/d/yy h:mm”), 8 martie si 25 decembrie: datele salvate sunt
//      2026-03-08 si 2026-12-25 (pana la 1.0: 2026-08-03 si „2026-25-12”);
//   5. registrul LIS (forma „registru”: Cod cerere / Analiza / Valoare, cu coloana Data) cu o data luna/zi (12/31/2026) langa 03/04/2026:
//      importul se opreste, nimic scris (lectura timpurie a lui Fable: 03/04/2026 intra altfel 3 aprilie, tacit);
//   6. CSV tabelar zi/luna cu o singura valoare luna/zi (31/12, 15/01, 05/31, 20/02): oprire, mesajul spune ordini amestecate si numeste ambele;
//   7. (1.0 G2-b, K3) Autocontrol → Import CSV cu o data imposibila (30.02.2026) si una buna: ambele probe intra, prima fara data (pana la
//      1.0 cu textul „30.02.2026” in camp), iar mesajul o numara;
//   4. importul de consum (Consum antibiotice → Import) cu coloana Luna ca data Excel (numFmt 14, 22, „mmm yyyy”): lunile ies 3, 12, 3, fara
//      avertisment (garda de neregresie: pana la 1.0 „3/1/26” dadea luna din intamplare corect; textul e acum AAAA-LL-ZZ).
// Uz: node dev-tools/eu-tools/lab_dates_click.js <dist> <port> [--lang en|ro]     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const argv = process.argv.slice(2), li = argv.indexOf('--lang'), LANG = li >= 0 ? argv[li + 1] : 'en'; if (li >= 0) argv.splice(li, 2);
const [dist, port] = argv;
if (!dist || !port) { console.error('Uz: node lab_dates_click.js <dist> <port> [--lang en|ro]'); process.exit(2); }
const { appCtx } = require('./app_ctx.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'labdates-'));
const H = 'Nr buletin;Data;Sectie;Tip proba;Germen;Antibiotic;Rezultat\n';
const csv1 = H + 'B1;12/31/2026;Interne;urocultura;Escherichia coli;Ciprofloxacina;R\nB2;3/8/2026;Interne;urocultura;Klebsiella pneumoniae;Meropenem;S\n';
const csv2 = H + 'B3;2026-02-30;Interne;urocultura;Escherichia coli;Ciprofloxacina;R\nB4;08.03.2026;Interne;urocultura;Klebsiella pneumoniae;Meropenem;S\n';
fs.writeFileSync(path.join(tmp, 'luna_zi.csv'), csv1);
const csvReg = 'Cod cerere;Data;Sectie;Analiza;Valoare\n1001;03/04/2026;Interne;Urocultura;Escherichia coli\n1001;03/04/2026;Interne;Sensibil la:;Ciprofloxacina\n'
  + '1002;12/31/2026;Interne;Urocultura;Klebsiella pneumoniae\n1002;12/31/2026;Interne;Rezistent la:;Meropenem\n';
fs.writeFileSync(path.join(tmp, 'registru.csv'), csvReg);
const csvMix = H + 'B7;31/12/2026;Interne;urocultura;Escherichia coli;Ciprofloxacina;R\nB8;15/01/2026;Interne;urocultura;Escherichia coli;Ciprofloxacina;R\n'
  + 'B9;05/31/2026;Interne;urocultura;Escherichia coli;Ciprofloxacina;R\nB10;20/02/2026;Interne;urocultura;Escherichia coli;Ciprofloxacina;R\n';
fs.writeFileSync(path.join(tmp, 'amestecat.csv'), csvMix);
fs.writeFileSync(path.join(tmp, 'autocontrol.csv'), 'An,Trimestru,Luna,Data,Tip Proba,Sectie,Rezultat\n2026,1,2,30.02.2026,Aeromicroflora,Interne,conform\n2026,1,3,05.03.2026,Aeromicroflora,Interne,conform\n'); fs.writeFileSync(path.join(tmp, 'imposibila.csv'), csv2);
// .xlsx scris cu SheetJS-ul aplicatiei: aceleasi coloane, data ca celula Excel
const c = appCtx({ lang: 'en' });
const ab = c.$('XLSX.write({SheetNames:["S"],Sheets:{S:{"!ref":"A1:G3",A1:{t:"s",v:"Nr buletin"},B1:{t:"s",v:"Data"},C1:{t:"s",v:"Sectie"},D1:{t:"s",v:"Tip proba"},E1:{t:"s",v:"Germen"},F1:{t:"s",v:"Antibiotic"},G1:{t:"s",v:"Rezultat"},'
  + 'A2:{t:"s",v:"B5"},B2:{t:"n",v:46089,z:"m/d/yy"},C2:{t:"s",v:"Interne"},D2:{t:"s",v:"urocultura"},E2:{t:"s",v:"Escherichia coli"},F2:{t:"s",v:"Ciprofloxacina"},G2:{t:"s",v:"R"},'
  + 'A3:{t:"s",v:"B6"},B3:{t:"n",v:46381.4375,z:"m/d/yy h:mm"},C3:{t:"s",v:"Interne"},D3:{t:"s",v:"urocultura"},E3:{t:"s",v:"Klebsiella pneumoniae"},F3:{t:"s",v:"Meropenem"},G3:{t:"s",v:"S"}}}},{type:"array",bookType:"xlsx"})');
fs.writeFileSync(path.join(tmp, 'date_excel.xlsx'), Buffer.from(new Uint8Array(ab)));
const ab2 = c.$('XLSX.write({SheetNames:["S"],Sheets:{S:{"!ref":"A1:E4",A1:{t:"s",v:"Sectie"},B1:{t:"s",v:"Luna"},C1:{t:"s",v:"ATC"},D1:{t:"s",v:"Cantitate"},E1:{t:"s",v:"Cale"},'
  + 'A2:{t:"s",v:"Interne"},B2:{t:"n",v:46082,z:"m/d/yy"},C2:{t:"s",v:"J01DD04"},D2:{t:"n",v:120},E2:{t:"s",v:"IV"},'
  + 'A3:{t:"s",v:"Interne"},B3:{t:"n",v:46357.4166,z:"m/d/yy h:mm"},C3:{t:"s",v:"J01DD04"},D3:{t:"n",v:80},E3:{t:"s",v:"IV"},'
  + 'A4:{t:"s",v:"Interne"},B4:{t:"n",v:46112,z:"mmm yyyy"},C4:{t:"s",v:"J01CR02"},D4:{t:"n",v:50},E4:{t:"s",v:"IV"}}}},{type:"array",bookType:"xlsx"})');
fs.writeFileSync(path.join(tmp, 'consum.xlsx'), Buffer.from(new Uint8Array(ab2)));
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
  const p = path.join(path.resolve(dist), f); if (!p.startsWith(path.resolve(dist)) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(+port);
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); const pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
(async () => {
  const b = await chromium.launch();
  const pg = await (await b.newContext({ viewport: { width: 1366, height: 900 }, locale: 'en-GB' })).newPage();
  const errs = [], alerts = []; pg.on('pageerror', e => errs.push(e.message));
  pg.on('dialog', d => { alerts.push(d.message()); d.accept(); });
  await pg.goto('http://127.0.0.1:' + port + '/'); await pg.waitForTimeout(1500);
  // fara wizard: configurarea minima, o sectie „Interne”, limba ceruta
  await pg.evaluate(async L => { CFG.lang = L; CFG.hospital_name = 'Test'; CFG.sections = [{ id: 's_int', name: 'Interne', type: 'sectie' }]; CFG.setup_complete = true; await saveCfg(); localStorage.setItem(LSP + 'setup_complete', 'true'); }, LANG);
  await pg.reload(); await pg.waitForTimeout(1500);
  const run = async (file, reg) => {
    alerts.length = 0;
    await pg.evaluate(() => { nav('antibiograma'); }); await pg.waitForTimeout(600);
    await pg.evaluate(() => importLabCSV()); await pg.waitForTimeout(300);
    await pg.setInputFiles('#f-lab', path.join(tmp, file)); await pg.waitForTimeout(1200);
    const fmt = await pg.evaluate(reg => { const f = document.getElementById('lab-fmt'); const want = reg ? 'registru' : 'tabelar';
      if (f && f.value !== want) { f.value = want; f.dispatchEvent(new Event('change')); }
      if (reg) [['cod', 0], ['date', 1], ['section', 2], ['analiza', 3], ['valoare', 4]].forEach(([k, i]) => { const e = document.getElementById('lab-col-' + k); if (e) e.value = String(i); });
      return f ? f.value : null; }, !!reg);
    await pg.waitForTimeout(300);
    await pg.click('#lab-import-btn'); await pg.waitForTimeout(1800);
    const done = await pg.evaluate(() => { const m = document.getElementById('mov'); return m && m.classList.contains('sh') ? m.innerText : ''; });
    const isos = await pg.evaluate(async () => (await ga('lab_isolates')).map(r => [r.nr_buletin, r.date]).sort());
    await pg.evaluate(() => { try { closeM(); } catch (e) {} });
    return { fmt, alerts: alerts.slice(), done, isos };
  };
  let r = await run('luna_zi.csv');
  ok('1. luna/zi: un singur mesaj, cel de oprire, cu exemplul; nimic scris',
    [r.alerts.length, /12\/31\/2026/.test(r.alerts[0] || ''), /(nothing was written|nu s-a scris nimic)/.test(r.alerts[0] || ''), r.isos], [1, true, true, []]);
  r = await run('imposibila.csv');
  ok('2. data imposibila: ambele izolate intra, B3 fara data, B4 cu data; mesajul numara 1 izolat fara data citita',
    [r.alerts, r.isos, /(1 isolate without a readable date|1 izolat fara data citita)/.test(r.done), /2026-02-30/.test(r.done)],
    [[], [['B3', ''], ['B4', '2026-03-08']], true, true]);
  r = await run('date_excel.xlsx');
  ok('3. .xlsx cu date Excel (numFmt 14 si 22): datele salvate sunt 8 martie si 25 decembrie; fara rand de date necitite',
    [r.alerts, r.isos.filter(x => x[0] === 'B5' || x[0] === 'B6'), /(readable date|data citita)/.test(r.done)], [[], [['B5', '2026-03-08'], ['B6', '2026-12-25']], false]);
  const before = (await pg.evaluate(async () => (await ga('lab_isolates')).length));
  r = await run('registru.csv', true);
  ok('5. registrul LIS cu 12/31/2026 langa 03/04/2026: forma registru, un singur mesaj (luna/zi), nimic scris',
    [r.fmt, r.alerts.length, /12\/31\/2026/.test(r.alerts[0] || ''), /(month\/day order|ordinea luna\/zi)/.test(r.alerts[0] || ''), r.isos.length - before], ['registru', 1, true, true, 0]);
  r = await run('amestecat.csv');
  ok('6. coloana zi/luna cu o valoare luna/zi: oprire, mesajul „ordini amestecate” cu 05/31/2026 si 31/12/2026, nimic scris',
    [r.alerts.length, /(mixed orders|ordinile amestecate)/.test(r.alerts[0] || ''), /05\/31\/2026/.test(r.alerts[0] || '') && /31\/12\/2026/.test(r.alerts[0] || ''), r.isos.length - before], [1, true, true, 0]);
  alerts.length = 0;
  await pg.evaluate(() => { nav('autocontrol'); }); await pg.waitForTimeout(600);
  const fc = pg.waitForEvent('filechooser'); await pg.evaluate(() => impAutoCSV()); await (await fc).setFiles(path.join(tmp, 'autocontrol.csv')); await pg.waitForTimeout(1500);
  const ac = await pg.evaluate(async () => (await ga('autocontrol')).map(r => [r.month, r.date]).sort());
  ok('7. autocontrol CSV: ambele probe intra, cea cu 30.02.2026 fara data; mesajul o numara',
    [ac, alerts.some(a => /(One sample without a readable date \(“30\.02\.2026”|O proba fara data citita \(„30\.02\.2026”)/.test(a))], [[[2, ''], [3, '2026-03-05']], true]);
  await pg.evaluate(() => { nav('consum_atb'); }); await pg.waitForTimeout(600);
  await pg.evaluate(() => dddBulkImport()); await pg.waitForTimeout(300);
  await pg.setInputFiles('#mov input[type=file]', path.join(tmp, 'consum.xlsx')); await pg.waitForTimeout(1200);
  const cm = await pg.evaluate(() => _dddImportRows.map(r => [r.month, r.moWarn]));
  await pg.evaluate(() => { try { closeM(); } catch (e) {} });
  ok('4. consum .xlsx, coloana Luna ca data Excel (14, 22, „mmm yyyy”): lunile 3, 12, 3, fara avertisment', cm, [[3, false], [12, false], [3, false]]);
  ok('erori de pagina', errs, []);
  await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
