// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// iaam_click.js (refacerea vizuala, J4) — lista cazurilor IAAM pe sistemul J, prin click, pe demo-ul englezesc:
//   W2. doua grupuri de pastile, Completare (All / Complete / Incomplete) si MDR (All / MDR only / Non-MDR), cu toate valorile; numarul de pe
//       fiecare pastila = randurile listei dupa click, si in combinatie (o pastila din fiecare grup, plus un filtru de sectie); Reset le scoate;
//       luna e scrisa pe fiecare rand (1.4), ingrosata pe primul caz al seriei si cu linia seriei doar cand lista e sortata dupa luna (J4e, F1); „Edit” cu text deschide fisa cazului; un singur card plin (Total cases), neutru.
//   W4. formularul de caz: cei 10 pasi cu starea de azi (calcIaamCompletion) spusa prin forma (iw-st-green / -yellow / -grey, title cu cuvantul),
//       pasul curent marcat (aria-current), niciun pas „optional” (26.12.2026); bara de jos: un singur buton plin („Urmatorul: <pasul>”), la ultimul
//       pas „Salveaza si inchide” e cel plin; „Inapoi: <pasul>” de la al doilea pas; „Salveaza si inchide” dintr-un pas intermediar salveaza fisa si
//       inchide dialogul (comportamentul de pana acum, numai numele e nou).
// Uz: node dev-tools/eu-tools/iaam_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node iaam_click.js <dist> <port>'); process.exit(2); }
const DEMO = path.join(__dirname, '..', 'demo_data_en.json'), dir = path.resolve(dist);
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(+port);
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); const pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'en-GB', timezoneId: 'Europe/Bucharest' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; delete window.showSaveFilePicker } catch (e) {} window.showOpenFilePicker = undefined; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://localhost:' + port + '/'); await p.waitForTimeout(2500);
  const fc = p.waitForEvent('filechooser'); await p.evaluate(() => { wizSkipImport() }); await (await fc).setFiles(DEMO);
  await p.waitForLoadState('load'); await p.waitForTimeout(6000);
  await p.evaluate(async () => { nav('iaam'); await render() }); await p.waitForTimeout(600);
  const rows = () => p.$$eval('#app-mn .iaam-dt tbody tr', e => e.length);
  const groups = () => p.$$eval('#app-mn .iaam-pg', gs => gs.map(g => ({ l: g.querySelector('.iaam-pg-l').textContent,
    pills: [...g.querySelectorAll('.tab')].map(t => ({ t: t.textContent.replace(/\d+$/, '').trim(), n: +t.querySelector('.tab-n').textContent, act: t.classList.contains('act') })) })));
  const g0 = await groups();
  ok('W2: doua grupuri cu toate valorile de azi', g0.map(g => g.l + ': ' + g.pills.map(x => x.t).join(' / ')), ['Completion: All / Complete (100%) / Incomplete', 'MDR: All / MDR only / Non-MDR']);
  const total = await p.evaluate(() => ga('iaam').then(a => a.filter(r => r.year === A.year).length));
  ok('W2: „All” = toate cazurile anului, si = lista; valorile fiecarui grup se aduna la „All”', [g0[0].pills[0].n, await rows(), g0.map(g => g.pills[1].n + g.pills[2].n)], [total, total, [total, total]]);
  // fiecare pastila, singura: numarul = randurile
  for (let gi = 0; gi < 2; gi++) for (let pi = 1; pi < 3; pi++) {
    const want = (await groups())[gi].pills[pi].n;
    await p.click('#app-mn .iaam-pg >> nth=' + gi + ' >> .tab >> nth=' + pi); await p.waitForTimeout(250);
    ok('W2: „' + g0[gi].pills[pi].t + '” — numarul de pe pastila = randurile listei', await rows(), want);
    await p.click('#app-mn .iaam-pg >> nth=' + gi + ' >> .tab >> nth=0'); await p.waitForTimeout(250);
  }
  // combinatie: Incomplete + Non-MDR + o sectie
  await p.click('#app-mn .iaam-pg >> nth=0 >> .tab >> nth=2'); await p.waitForTimeout(250);
  const gC = await groups();
  await p.click('#app-mn .iaam-pg >> nth=1 >> .tab >> nth=2'); await p.waitForTimeout(250);
  ok('W2: combinatie Incomplete + Non-MDR: numarul din al doilea grup (dupa primul filtru) = randurile', await rows(), gC[1].pills[2].n);
  const sec = await p.evaluate(() => ga('iaam').then(a => a.filter(r => r.year === A.year)[0].section));
  await p.evaluate(async s => { _iaamFilters.sec = s; await render() }, sec); await p.waitForTimeout(250);
  const gS = await groups(), act = gS.map(g => g.pills.find(x => x.act).n);
  ok('W2: si cu o sectie aleasa, pastilele active arata randurile listei', [act[0], act[1]], [await rows(), await rows()]);
  await p.click('#app-mn .iaam-filters button'); await p.waitForTimeout(250);
  ok('W2: Reset scoate si pastilele', [await rows(), (await groups()).map(g => g.pills[0].act)], [total, [true, true]]);
  // luna o data pe serie
  const mo = await p.$$eval('#app-mn .iaam-dt tbody tr', trs => trs.map(t => t.querySelector('.iaam-mo').textContent));
  const months = await p.evaluate(() => ga('iaam').then(a => a.filter(r => r.year === A.year).sort((x, y) => x.month - y.month).map(r => MO[r.month - 1])));
  ok('luna scrisa pe fiecare rand (1.4)', mo, months);
  const mo1 = () => p.$$eval('#app-mn .iaam-dt tbody tr', trs => trs.filter(t => t.querySelector('.iaam-mo-1')).map(t => t.querySelector('.iaam-mo').textContent)), first = months.filter((m, i) => i === 0 || months[i - 1] !== m);
  ok('W2: luna ingrosata doar pe primul caz al fiecarei serii', await mo1(), first);
  // J4e (F1): pe alta sortare decat luna, luna e scrisa pe fiecare rand si nu exista linii de serie; inapoi pe luna, regula seriei
  for (const col of ['germen', 'section', 'completion']) {
    await p.evaluate(async c => { _iaamSort = { col: c, dir: 'asc' }; await render() }, col); await p.waitForTimeout(250);
    const r = await p.$$eval('#app-mn .iaam-dt tbody tr', trs => [trs.filter(t => t.querySelector('.iaam-mo').textContent === '').length, trs.filter(t => t.classList.contains('iaam-mo-first')).length]);
    ok('F1: sortata dupa ' + col + ', luna pe fiecare rand, fara linii de serie', r, [0, 0]);
  }
  await p.evaluate(async () => { _iaamSort = { col: 'month', dir: 'asc' }; await render() }); await p.waitForTimeout(250);
  ok('F1: inapoi pe luna, primul caz al seriei din nou marcat', await mo1(), first);
  // Edit cu text
  await p.click('#app-mn .iaam-dt tbody tr >> nth=0 >> .iaam-edit'); await p.waitForTimeout(600);
  ok('W2: „Edit” cu text deschide fisa cazului', await p.evaluate(() => !!document.getElementById('iw-nav')), true);
  await p.evaluate(async () => { if (typeof closeM === 'function') closeM(); nav('iaam'); await render() }); await p.waitForTimeout(400);
  // 1.2: cardurile au devenit povestea paginii (PR 47); cifra MDR = cazurile MDR din cele cu germeni care pot fi MDR (iaamMdrStats)
  const ms = await p.evaluate(() => ga('iaam').then(a => iaamMdrStats(iaamRateCases(a.filter(r => r.year === A.year)))));
  ok('povestea in locul cardurilor: niciun card KPI, patru cifre, MDR pe numitorul iaamMdrStats', await p.evaluate(() => {
    const f = [...document.querySelectorAll('#app-mn .ac-st-f')];
    return [document.querySelectorAll('#app-mn .kc').length, f.length, f[2] ? f[2].innerText.replace(/\s+/g, ' ').trim() : ''] }),
    [0, 4, ms.mdr + ' with MDR organisms ' + Math.round(ms.mdr / ms.elig * 1000) / 10 + '% of ' + ms.elig + ' that can be MDR']);
  // W4 - formularul
  const cid = await p.evaluate(() => ga('iaam').then(a => (a.filter(r => r.year === A.year && r.completion < 100)[0] || a[0]).id));
  for (const st of [0, 4, 9]) {
    await p.evaluate(async ([id, st]) => { await editIAAM(id, st) }, [cid, st]); await p.waitForTimeout(500);
    const w = await p.evaluate(st => { const items = [...document.querySelectorAll('#iw-nav .iw-nav-item')];
      const comp = calcIaamCompletion(_iaamDraft).sections;
      const bf = [...document.querySelectorAll('#iw-footer .btn')];
      return { n: items.length, st: items.map(i => (i.querySelector('.iw-st').className.match(/iw-st-(\w+)/) || [])[1]), comp,
        titles: items.map(i => i.querySelector('.iw-st').title), cur: items.map((i, k) => i.getAttribute('aria-current') === 'step' ? k : -1).filter(k => k >= 0),
        opt: items.filter(i => /optional/.test(i.textContent)).length + (/optional/.test(document.getElementById('iw-hdr').textContent) ? 1 : 0),
        filled: bf.filter(b => b.classList.contains('bp')).map(b => b.textContent.trim()), all: bf.map(b => b.textContent.trim()) } }, st);
    ok('W4 (pasul ' + (st + 1) + '): 10 pasi, starea = calcIaamCompletion, prin forma, cu title', [w.n, w.st.join(), w.titles.every(t => /^(Complete|Partial|Not filled in)$/.test(t))], [10, w.comp.join(), true]);
    ok('W4 (pasul ' + (st + 1) + '): pasul curent marcat; niciun pas „optional”', [w.cur, w.opt], [[st], 0]);
    const names = await p.evaluate(() => IAAM_SECTIONS.map(x => x.nameEN));
    ok('W4 (pasul ' + (st + 1) + '): un singur buton plin (' + (st < 9 ? '„Next: <pasul>”' : '„Save and close”') + '); „Previous: <pasul>” de la al doilea pas',
      [w.filled, w.all.some(t => t.indexOf('Previous: ' + (names[st - 1] || '')) === 2), w.all.filter(t => /Save and close/.test(t)).length],
      [[st < 9 ? 'Next: ' + names[st + 1] + ' →' : 'Save and close'], st > 0, 1]);
    await p.evaluate(() => closeM()); await p.waitForTimeout(200);
  }
  const before = await p.evaluate(id => ga('iaam').then(a => ({ n: a.length, m: a.find(r => r.id === id)._modifiedAt })), cid);
  await p.evaluate(async id => { await editIAAM(id, 4) }, cid); await p.waitForTimeout(400);
  await p.waitForTimeout(20);
  await p.click('#iw-footer .btn:has-text("Save and close")'); await p.waitForTimeout(800);
  const after = await p.evaluate(id => ga('iaam').then(a => ({ n: a.length, m: a.find(r => r.id === id)._modifiedAt, open: document.getElementById('mov').classList.contains('sh') })), cid);
  ok('W4: „Save and close” din pasul 5 salveaza fisa (marca noua, acelasi numar de cazuri) si inchide dialogul', [after.n, after.m !== before.m, after.open], [before.n, true, false]);
  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
