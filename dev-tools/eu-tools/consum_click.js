// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// consum_click.js (1.0 D1, completarea 2a a lui Fable) — dialogul de consum la substantele cu DDD diferit pe cale (dddRoute), prin click:
//   1. o inregistrare noua de amoxicilina, fara sa atingi calea: calea ramane „—”, previzualizarea spune „—” la DDD si dozele OMS ale codului;
//   2. salvarea e permisa; inregistrarea are calea goala; pe pagina randul „(route unknown)” si nota gramelor sub matrice;
//   3. o inregistrare noua de ceftriaxona (un singur DDD): calea propusa ramane „IV”, ca pana la 1.0;
//   4. alegerea caii orale la amoxicilina: DDD-ul unitar 1,5 g.
// 1.0 D3 (colistina in MU):
//   5. colistina noua: eticheta cantitatii spune MU, calea „—”; calea inhalatorie aleasa: DDD unitar 3 MU, 6 MU = 2 DDD; salvata in quantity_mu (fara
//      quantity_g); pe pagina randul „(inhaled)” cu „6.0 MU”;
//   6. o inregistrare veche de colistina in grame: randul „(grams)” si fraza ei sub matrice; deschisa la editare, campul de cantitate e gol, in MU.
// 1.0 D4 (amfotericina B):
//   7. campul „Formulation” apare doar la amfotericina B, fara forma aleasa; fara forma DDD „—” si dozele OMS pe forma; forma lipidica: 0,21 g;
//      salvata fara forma: randul „(formulation not chosen)” si fraza ei; la ceftriaxona campul e ascuns.
// 1.0 D5: 8. tobramicina pe calea inhalatorie: previzualizarea spune forma inhalatorie, cu dozele indexului; pe calea IV 0,24 g.
// 1.0 D6: 9. metronidazol J01XD01 cu calea orala: previzualizarea 2 g; salvat cu J01XD01, pe pagina randul „Metronidazole (oral)” P01AB01 (1.2: lista inregistrarilor pe fila ei);
//      indicatorii-cheie ai dashboard-ului (dashKeyIndicators, vederea „Situatia”) au eticheta „% Access (DDD J01 and AWaRe non-J01)”.
// Uz: node dev-tools/eu-tools/consum_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node consum_click.js <dist> <port>'); process.exit(2); }
const dir = path.resolve(dist);
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(+port);
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); const pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
(async () => {
  const b = await chromium.launch();
  const pg = await (await b.newContext({ viewport: { width: 1366, height: 900 }, locale: 'en-GB' })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.goto('http://127.0.0.1:' + port + '/'); await pg.waitForTimeout(1500);
  await pg.evaluate(async () => { CFG.lang = 'en'; CFG.hospital_name = 'Test'; CFG.sections = [{ id: 's_int', name: 'Interne', type: 'sectie' }]; CFG.setup_complete = true;
    await saveCfg(); localStorage.setItem(LSP + 'setup_complete', 'true'); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(async () => { await nav('consum_atb'); await editConsumATB(null); }); await pg.waitForTimeout(700);
  // 1. amoxicilina noua, calea neatinsa
  await pg.selectOption('#f-sec', 's_int'); await pg.selectOption('#f-atc', 'J01CA04'); await pg.fill('#f-qty', '9'); await pg.dispatchEvent('#f-qty', 'input'); await pg.waitForTimeout(300);
  const p1 = await pg.evaluate(() => [document.getElementById('f-route').value, document.getElementById('ddd-preview').innerText]);
  ok('1. amoxicilina noua, calea neatinsa: „—” si previzualizarea cu DDD „—” si dozele OMS ale codului', [p1[0], /Unit DDD: —/.test(p1[1]), /choose the route: WHO DDD 1\.5 g oral, 3 g parenteral/.test(p1[1])], ['', true, true]);
  await pg.click('button[onclick^="saveConsumATB"]'); await pg.waitForTimeout(900);
  const s2 = await pg.evaluate(async () => { const r = (await ga('atb_consum')).filter(x => x.atc === 'J01CA04'); const mn = document.getElementById('app-mn').innerText;
    return [r.length, r[0] && r[0].route, /Amoxicillin \(route unknown\)/.test(mn), /9\.0 g of amoxicillin without a known route of administration: the DDD cannot be calculated \(WHO: 1\.5 g oral, 3 g parenteral\)/.test(mn)]; });
  ok('2. salvarea fara cale e permisa: o inregistrare, calea goala; pe pagina randul „(route unknown)” si nota gramelor', s2, [1, '', true, true]);
  // 3. ceftriaxona noua: un singur DDD, calea propusa „IV”
  await pg.evaluate(async () => { await editConsumATB(null); }); await pg.waitForTimeout(600);
  await pg.selectOption('#f-atc', 'J01DD04'); await pg.waitForTimeout(200);
  ok('3. ceftriaxona noua (un singur DDD): calea propusa ramane „IV”', await pg.evaluate(() => document.getElementById('f-route').value), 'IV');
  // 4. amoxicilina cu calea orala aleasa
  await pg.selectOption('#f-atc', 'J01CA04'); await pg.waitForTimeout(150);
  ok('4. dupa schimbarea codului la amoxicilina, calea neatinsa revine la „—”', await pg.evaluate(() => document.getElementById('f-route').value), '');
  await pg.selectOption('#f-route', 'PO'); await pg.fill('#f-qty', '3'); await pg.dispatchEvent('#f-qty', 'input'); await pg.waitForTimeout(200);
  ok('4. calea orala aleasa: DDD unitar 1,5 g, 3 g = 2 DDD', await pg.evaluate(() => { const t = document.getElementById('ddd-preview').innerText; return [/Unit DDD: 1\.5g/.test(t), /2\.00/.test(t)]; }), [true, true]);
  // 5. colistina noua, calea inhalatorie
  await pg.evaluate(() => closeM()); await pg.waitForTimeout(300);
  await pg.evaluate(async () => { await editConsumATB(null); }); await pg.waitForTimeout(600);
  await pg.selectOption('#f-sec', 's_int'); await pg.selectOption('#f-atc', 'J01XB01'); await pg.waitForTimeout(200);
  ok('5. colistina noua: eticheta cantitatii in MU, calea „—”', await pg.evaluate(() => [document.getElementById('f-qty-unit').textContent, document.getElementById('f-route').value]), [' (MU, million units)', '']);
  await pg.selectOption('#f-route', 'INH'); await pg.fill('#f-qty', '6'); await pg.dispatchEvent('#f-qty', 'input'); await pg.waitForTimeout(200);
  ok('5. calea inhalatorie: DDD unitar 3 MU, 6 MU = 2 DDD', await pg.evaluate(() => { const t = document.getElementById('ddd-preview').innerText; return [/Unit DDD: 3 MU/.test(t), /2\.00/.test(t)]; }), [true, true]);
  await pg.click('button[onclick^="saveConsumATB"]'); await pg.waitForTimeout(900);
  const s5 = await pg.evaluate(async () => { const r = (await ga('atb_consum')).filter(x => x.atc === 'J01XB01'); const mn = document.getElementById('app-mn').innerText;
    return [r.length, r[0] && r[0].quantity_mu, r[0] && ('quantity_g' in r[0]), /Colistin \(polymyxin E\) \(inhaled\)\tJ01XB01\tR\t6\.0 MU\t2\.0/.test(mn)]; });
  ok('5. salvata in quantity_mu (fara quantity_g); pe pagina randul „(inhaled)” cu 6.0 MU si 2.0 DDD', s5, [1, 6, false, true]);
  // 6. inregistrare veche in grame
  await pg.evaluate(async () => { await pt('atb_consum', { id: 'old_col', year: A.year, month: 1, section: 's_int', atc: 'J01XB01', atb_name: 'Colistina (Polimixina E)', route: 'IV', quantity_g: 3 }); await render(); });
  await pg.waitForTimeout(700);
  ok('6. inregistrarea veche in grame: randul „(grams)” fara DDD si fraza ei sub matrice', await pg.evaluate(() => { const mn = document.getElementById('app-mn').innerText;
    return [/Colistin \(polymyxin E\) \(grams\)\tJ01XB01\tR\t3\.0g\t—/.test(mn), /1 colistin record in grams: the WHO gives the DDD of colistin in million units \(MU\); re-enter the quantity in MU/.test(mn)]; }), [true, true]);
  await pg.evaluate(async () => { await editConsumATB('old_col'); }); await pg.waitForTimeout(600);
  ok('6. deschisa la editare: campul de cantitate gol, in MU', await pg.evaluate(() => [document.getElementById('f-qty').value, document.getElementById('f-qty-unit').textContent]), ['', ' (MU, million units)']);
  // 7. amfotericina B
  await pg.evaluate(() => closeM()); await pg.waitForTimeout(300);
  await pg.evaluate(async () => { await editConsumATB(null); }); await pg.waitForTimeout(600);
  await pg.selectOption('#f-sec', 's_int'); await pg.selectOption('#f-atc', 'J01DD04'); await pg.waitForTimeout(150);
  const h7 = await pg.evaluate(() => getComputedStyle(document.getElementById('f-form-fg')).display);
  await pg.selectOption('#f-atc', 'J02AA01'); await pg.fill('#f-qty', '0.42'); await pg.dispatchEvent('#f-qty', 'input'); await pg.waitForTimeout(200);
  const p7 = await pg.evaluate(() => [getComputedStyle(document.getElementById('f-form-fg')).display, document.getElementById('f-form').value, document.getElementById('ddd-preview').innerText]);
  ok('7. campul formei: ascuns la ceftriaxona, vizibil la amfotericina B, fara forma aleasa; DDD „—” si dozele OMS pe forma',
    [h7, p7[0] !== 'none', p7[1], /Unit DDD: —/.test(p7[2]), /choose the formulation: WHO DDD 0\.035 g conventional, 0\.21 g lipid formulations/.test(p7[2])], ['none', true, '', true, true]);
  await pg.selectOption('#f-form', 'lipid'); await pg.waitForTimeout(150);
  ok('7. forma lipidica: DDD unitar 0,21 g, 0,42 g = 2 DDD', await pg.evaluate(() => { const t = document.getElementById('ddd-preview').innerText; return [/Unit DDD: 0\.21g/.test(t), /2\.00/.test(t)]; }), [true, true]);
  await pg.selectOption('#f-form', ''); await pg.click('button[onclick^="saveConsumATB"]'); await pg.waitForTimeout(900);
  ok('7. salvata fara forma: formulation gol; randul „(formulation not chosen)” fara DDD si fraza formei sub matrice', await pg.evaluate(async () => { const r = (await ga('atb_consum')).filter(x => x.atc === 'J02AA01'); const mn = document.getElementById('app-mn').innerText;
    return [r.length, r[0] && r[0].formulation, /Amphotericin B \(formulation not chosen\)\tJ02AA01\tX?\t?0\.4g\t—/.test(mn), /0\.4 g of amphotericin B without the formulation \(conventional or lipid\): the DDD cannot be calculated/.test(mn)]; }), [1, '', true, true]);
  // 8. tobramicina inhalatorie
  await pg.evaluate(async () => { await editConsumATB(null); }); await pg.waitForTimeout(600);
  await pg.selectOption('#f-sec', 's_int'); await pg.selectOption('#f-atc', 'J01GB01'); await pg.selectOption('#f-route', 'INH'); await pg.fill('#f-qty', '0.6'); await pg.dispatchEvent('#f-qty', 'input'); await pg.waitForTimeout(200);
  const p8 = await pg.evaluate(() => document.getElementById('ddd-preview').innerText);
  await pg.selectOption('#f-route', 'IV'); await pg.waitForTimeout(150);
  const p8b = await pg.evaluate(() => document.getElementById('ddd-preview').innerText);
  ok('8. tobramicina INH: DDD „—” si forma inhalatorie cu dozele OMS; pe IV 0,24 g', [/Unit DDD: —/.test(p8), /inhaled form: the application does not calculate its DDD; WHO 0\.112 g inhalation powder, 0\.3 g inhalation solution/.test(p8), /Unit DDD: 0\.24g/.test(p8b)], [true, true, true]);
  // 9. metronidazol oral
  await pg.evaluate(() => closeM()); await pg.waitForTimeout(300);
  await pg.evaluate(async () => { await editConsumATB(null); }); await pg.waitForTimeout(600);
  await pg.selectOption('#f-sec', 's_int'); await pg.selectOption('#f-atc', 'J01XD01'); await pg.selectOption('#f-route', 'PO'); await pg.fill('#f-qty', '4'); await pg.dispatchEvent('#f-qty', 'input'); await pg.waitForTimeout(200);
  const p9 = await pg.evaluate(() => document.getElementById('ddd-preview').innerText);
  await pg.click('button[onclick^="saveConsumATB"]'); await pg.waitForTimeout(900);
  const s9 = await pg.evaluate(async () => { const r = (await ga('atb_consum')).filter(x => x.atc === 'J01XD01'); const mn = document.getElementById('app-mn').innerText;
    // 1.2 C1: lista inregistrarilor e pe fila „Inregistrari”, cautata dupa cod (pagini de 50).
    const m1 = /Metronidazole \(oral\)\tP01AB01\tA\t4\.0g\t2\.0/.test(mn); await setDddTab('inreg'); dddSearch('P01AB01'); const ml = document.getElementById('app-mn').innerText; await setDddTab('sumar');
    return [r.length, r[0] && r[0].route, m1, /\tP01AB01\t4\.0g\tPO\t2\.0/.test(ml)]; });
  ok('9. metronidazol J01XD01 oral: previzualizarea 2 g / 2 DDD; salvat J01XD01; randul „Metronidazole (oral)” P01AB01 si lista inregistrarilor pe P01AB01', [/Unit DDD: 2g/.test(p9), /2\.00/.test(p9)].concat(s9), [true, true, 1, 'PO', true, true]);
  // baza e goala (panoul „Primii pasi” in locul indicatorilor): indicatorii-cheie se scriu prin functia vederii „Situatia”, in pagina
  const d9 = await pg.evaluate(async () => { const S = await dashSitData(A.year), f = async e => (await dashSitRows(S, e)).find(r => r.k === 'access'); const en = await f(true), ro = await f(false); return [en.l + ', ' + en.x, ro.l + ', ' + ro.x]; });
  ok('9. dashboard, tabelul „Situatiei” (1.3): randul Access spune numitorul (DDD J01 and AWaRe non-J01 / si AWaRe non-J01)', d9, ['Access antibiotics (AWaRe), of the DDD J01 and AWaRe non-J01', 'Antibiotice Access (AWaRe), din DDD J01 si AWaRe non-J01']);
  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
