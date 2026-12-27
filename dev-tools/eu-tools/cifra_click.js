// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// cifra_click.js (1.4) - lista care se deschide din cifra (src/js/cifra.js), prin click, pe toate paginile cu poveste:
//   1. fiecare cifra cu sageata deschide o singura lista, cu titlu; o cifra 0 (sau „—”) nu se deschide;
//   2. barele se aduna la cifra: numaratorile la cifra insasi, procentele (k din d) la calculul de deasupra lor;
//   3. calculul scris (a : b = c) da cifra; primul rand si prima bara cu actiune deschid ceva (dialogul, fisa sau lista filtrata);
//   4. legatura de jos duce la tabel: „Vezi toate cele N” = N randuri (sau o pagina a tabelului), cu lista inchisa;
//   5. a doua apasare, „Inchide” si Escape inchid; focusul se intoarce pe cifra; dupa render() lista ramane deschisa; alta pagina o uita.
// Uz: node dev-tools/eu-tools/cifra_click.js <dist> <port> [en|ro] [pagina[,pagina..]]     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port, lang, only] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node cifra_click.js <dist> <port> [en|ro] [pagini]'); process.exit(2); }
const L = lang === 'ro' ? 'ro' : 'en', DEMO = path.join(__dirname, '..', L === 'ro' ? 'demo_data.json' : 'demo_data_en.json'), dir = path.resolve(dist);
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(+port);
let fail = 0, n = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); n++; if (g !== w) { fail++; console.log('FAIL  ' + name + '  ->  ' + g + '   (asteptat: ' + w + ')'); } };
// pagina -> ce se cheama dupa nav (vederea cu poveste)
const PAGES = [['iaam'], ['aes'], ['antibiograma'], ['audituri'], ['xdr'], ['biocide'], ['consum_atb'], ['dashboard', "dashOrder('situatia')"], ['deseuri'], ['documente'], ['focare'], ['icd'], ['instruire'],
  ['obiective'], ['pps'], ['autocontrol'], ['autocontrol', "_acFamTab('micro')"], ['autocontrol', "_acFamTab('atp')"], ['autocontrol', "_acFamTab('prot')"], ['autocontrol', "_acFamTab('uv')"]];
// barele care nu sunt o impartire a cifrei: zilele si ratele pe luna / pe sectie (o rata nu se aduna), sesiunile dupa scor
const NOSUM = { 'consum_atb 0': 'DDD/100 pe sectie', 'deseuri 0': 'kg/zi pe luna', 'deseuri 3': 'kg/externat pe luna', 'audituri 0': 'media pe categorii', 'audituri 3': 'un audit pe mai multe sectii' };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'en-GB', timezoneId: 'Europe/Bucharest', reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; delete window.showSaveFilePicker } catch (e) {} window.showOpenFilePicker = undefined; });
  const p = await ctx.newPage(); p.setDefaultTimeout(5000); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://localhost:' + port + '/'); await p.waitForTimeout(2500);
  const fc = p.waitForEvent('filechooser'); await p.evaluate(() => { wizSkipImport() }); await (await fc).setFiles(DEMO);
  await p.waitForLoadState('load'); await p.waitForTimeout(5000);
  await p.evaluate(async l => { CFG.lang = l; await saveCfg(true);
    // ce primesc functiile de continut la ultima deschidere
    window.__cf = {}; ['cfCalc', 'cfBars', 'cfRows'].forEach(k => { const f = window[k]; window[k] = function (a, o) { __cf[k] = { a, more: k === 'cfRows' ? o : o && o.more }; return f.apply(this, arguments) } }) }, L);
  const go = async ([pg, js]) => { await p.evaluate(async ([pg, js]) => { closeM(); _auditView = 'list'; _xdrTab = 'alerte'; nav(pg); await render(); if (js) { (0, eval)(js); await render() } }, [pg, js || '']); await p.waitForTimeout(250); };
  const num = s => { s = String(s).replace(/<[^>]+>/g, '').trim(); s = L === 'ro' ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); const m = s.match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
  const near = (a, b) => a != null && b != null && Math.abs(a - b) <= Math.max(0.051, Math.abs(b) * 0.0011);
  const F = '#app-mn .ac-st-f';
  for (const pg of PAGES.filter(x => !only || only.split(',').includes(x[0]))) {
    await go(pg); const cnt = await p.locator(F).count(), nm = pg[0] + (pg[1] ? '=' + pg[1].replace(/\W/g, '') : '');
    ok(nm + ': cel putin trei cifre', cnt >= 3, true);
    for (let i = 0; i < cnt; i++) try {
      if (i) await go(pg);
      const f = p.locator(F).nth(i), id = pg[0] + ' ' + i, w = nm + ' [' + i + ']', v = await f.locator('b').innerText(), canOpen = await f.getAttribute('data-i');
      if (canOpen === null) { ok(w + ': cifra fara lista e 0 sau „—”', num(v) || 0, 0); continue; }
      await p.evaluate(() => { __cf = {} }); await f.click(); await p.waitForTimeout(60);
      const s = await p.evaluate(() => ({ n: document.querySelectorAll('.cf-p').length, t: (document.querySelector('.cf-h b') || {}).textContent || '', x: document.querySelectorAll('.ac-st-f[aria-expanded="true"]').length, c: __cf,
        raw: /undefined|NaN|\[object|\bnull\b/.test((document.querySelector('.cf-p') || {}).innerText || ''), html: !!document.querySelector('.cf-p script') }));
      ok(w + ': o singura lista, cu titlu, fara valori lipsa', [s.n, !!s.t, s.x, s.raw], [1, true, 1, false]);
      const big = num(v), calc = s.c.cfCalc && s.c.cfCalc.a.filter(x => typeof x !== 'string').map(x => num(x.v)), sg = s.c.cfCalc && s.c.cfCalc.a.filter(x => typeof x === 'string');
      if (calc) {
        const sub = num((await f.locator('i').innerText().catch(() => '')));   // ICD: cifra e numarul de cazuri, rata sta sub ea
        ok(w + ': rezultatul calculului = cifra', near(calc[calc.length - 1], big) || Math.round(calc[calc.length - 1]) === big || near(calc[calc.length - 1], sub), true);
        const mul = /10[.,]?000/.test(sg.join()) ? 1e4 : /1000/.test(sg.join()) ? 1000 : /× 100 /.test(sg.join()) || /%/.test(v) ? 100 : 1;
        const r = sg[0] === ':' ? calc[0] / calc[1] * mul : sg.includes('−') ? calc[0] + calc[1] - calc[2] : null;
        ok(w + ': ' + s.c.cfCalc.a.map(x => typeof x === 'string' ? x : x.v).join(' '), r != null && Math.abs(r - calc[calc.length - 1]) <= Math.max(0.51 * Math.pow(10, -((String(s.c.cfCalc.a.slice(-1)[0].v).split(L === 'ro' ? ',' : '.')[1] || '').replace(/\D/g, '').length)), 0.0051), true);
      }
      if (s.c.cfBars && !NOSUM[id]) {
        const it = s.c.cfBars.a, sum = k => it.reduce((t, x) => t + (+x[k] || 0), 0);
        if (it.some(x => x.d != null) && !calc) ok(w + ': barele „k din d” dau procentul', near(Math.round(sum('k') / sum('d') * 1000) / 10, big), true);
        else if (it.some(x => x.d != null)) ok(w + ': barele „k din d” = calculul', [near(sum('k'), calc[0]), near(sum('d'), calc[1])], [true, true]);
        else ok(w + ': barele se aduna (' + sum('n') + ')', near(sum('n'), calc && sg[0] === ':' ? calc[pg[0] === 'obiective' ? 1 : 0] : big) || Math.round(sum('n')) === big, true);
      }
      if (s.c.cfRows && s.c.cfRows.a.length && s.c.cfRows.more && !s.c.cfRows.more.l && num(v) === s.c.cfRows.more.n) ok(w + ': randurile listei = cifra', s.c.cfRows.a.length, big);
      // dupa render() ramane, fara animatie
      await p.evaluate(() => render()); await p.waitForTimeout(60);
      ok(w + ': dupa redesenare lista ramane', await p.locator('.cf-p').count(), 1);
      // primul rand
      if (await p.locator('.cf-p .cf-r[onclick]').count()) {
        const before = await p.evaluate(() => A.page + document.getElementById('app-mn').innerText.length);
        await p.locator('.cf-p .cf-r[onclick]').first().click(); await p.waitForTimeout(350);
        ok(w + ': randul deschide fisa', await p.evaluate(b => document.getElementById('mov').classList.contains('sh') || A.page + document.getElementById('app-mn').innerText.length !== b, before), true);
        await go(pg); await p.locator(F).nth(i).click(); await p.waitForTimeout(60);
      }
      // legatura de jos
      const ft = p.locator('.cf-f a, .cf-f button');
      if (await ft.count()) {
        const tx = await ft.first().innerText(); await ft.first().click(); await p.waitForTimeout(450);
        const a = await p.evaluate(() => { const box = document.querySelector('#app-mn .ac-st'), m = document.getElementById('app-mn'); const l = m.querySelector('[data-cf-list]');
          const tb = [...m.querySelectorAll('table')].filter(x => x.getClientRects().length && (!box || box.compareDocumentPosition(x) & 4))[0];
          return { open: document.querySelectorAll('.cf-p').length, len: m.innerText.length, rows: tb ? [...tb.querySelectorAll('tbody tr')].filter(r => r.getClientRects().length && !r.classList.contains('grp') && r.children.length > 1).length : -1, list: !!l } });
        const N = num((tx.match(/(?:cele|all) ([\d.,]+)/) || [])[1] || ''); ok(w + ': „' + tx + '” inchide lista si lasa pagina intreaga', [a.open, a.len > 200], [0, true]);
        if (N && !a.list) ok(w + ': „' + tx + '” → randurile tabelului', a.rows === N || (a.rows >= 20 && a.rows < N) ? 'da' : a.rows, 'da');
      }
    } catch (e) { ok(nm + ' [' + i + ']: ' + e.message.split('\n')[0], await p.evaluate(() => A.page + ' ' + document.querySelectorAll('.ac-st-f').length), '-') }
  }
  // inchiderea: a doua apasare, „Inchide”, Escape; focusul inapoi; alta pagina
  if (!only) {
    await go(['iaam']); const f = p.locator(F).nth(1), st = () => p.evaluate(() => [document.querySelectorAll('.cf-w.on').length, document.activeElement.classList.contains('ac-st-f')]);
    await f.click(); await f.click(); ok('a doua apasare inchide', (await st())[0], 0);
    await f.click(); await p.click('.cf-h .btn'); ok('„Inchide” inchide si intoarce focusul pe cifra', await st(), [0, true]);
    await f.click(); await p.keyboard.press('Escape'); ok('Escape inchide si intoarce focusul', await st(), [0, true]);
    await f.click(); await p.locator(F).nth(0).click(); await p.waitForTimeout(60); ok('alta cifra: tot o singura lista', await p.locator('.cf-p').count(), 1);
    await go(['documente']); await go(['iaam']); ok('alta pagina uita lista', await p.locator('.cf-p').count(), 0);
  }
  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(n + ' verificari, ' + (fail ? fail + ' esuate.' : 'toate trec.')); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
