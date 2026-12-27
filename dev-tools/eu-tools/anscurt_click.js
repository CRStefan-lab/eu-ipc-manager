// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// „Anul pe scurt” (an_scurt.js), prin click, pe demo: butonul e doar in vederea „Situatia”; ecranele in ordine, cu tastele si cu barele de jos; focusul
// ramane in fereastra si se intoarce pe buton; „Deruleaza singur” se opreste la ultimul ecran si la orice tasta; printarea = cate o pagina pe ecran, in
// culorile modului deschis; un an fara date nu deschide nimic; telefonul nu se deruleaza lateral; nimic nu se scrie in baza.
//   node dev-tools/eu-tools/anscurt_click.js <dist> <port> [ro|en]
const path = require('path');
const boot = require('./sync2/boot.js');
const DIST = process.argv[2], PORT = +process.argv[3] || 3598, E = process.argv[4] === 'en';
let fail = 0;
const ok = (name, got, want = true) => { const g = JSON.stringify(got), w = JSON.stringify(want), p = g === w; if (!p) fail++; console.log((p ? '  OK  ' : 'FAIL  ') + name + (p ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')) };
(async () => {
  const A = await boot(DIST, PORT, path.join(__dirname, '..', E ? 'demo_data_en.json' : 'demo_data.json')), p = A.p, errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const st = () => p.evaluate(() => { const r = document.getElementById('ys-ov'); if (!r) return null; return [r.querySelector('.ys-sc.on').dataset.k, r.querySelectorAll('.ys-sc.on').length, r.querySelectorAll('.ys-past').length, r.contains(document.activeElement)] });
  const K = async (...k) => { for (const x of k) await p.keyboard.press(x) };
  const raw = () => p.evaluate(async () => { const o = {}; for (const s of ['iaam', 'autocontrol', 'objectives', 'deseuri', 'hospital_activity', 'outbreaks']) o[s] = JSON.stringify(await gaAll(s)).length; return JSON.stringify(o) });
  await p.setViewportSize({ width: 1366, height: 720 });
  await p.evaluate(async e => { if ((CFG.lang === 'en') !== e) await toggleLang(); A.year = 2026; CFG.dash_view = 'azi'; await saveCfg(); await nav('dashboard') }, E); await p.waitForTimeout(900);
  ok('pe „Astazi” butonul nu apare', await p.$$eval('#ys-open', e => e.length), 0);
  await p.evaluate(() => dashOrder('situatia')); await p.waitForSelector('#ys-open');
  const b0 = await raw(); await p.click('#ys-open'); await p.waitForSelector('#ys-ov .on');
  ok('se deschide la primul ecran, cu focusul in fereastra', await st(), ['spital', 1, 0, true]);
  const KS = await p.$$eval('#ys-ov .ys-sc', e => e.map(x => x.dataset.k)), N = KS.length;
  ok('23 de ecrane pe demo, pe sase capitole', [N, await p.$$eval('#ys-ov .ys-nav>div', e => e.length)], [23, 6]);
  await K('ArrowRight', 'PageDown', ' '); ok('sageata, PageDown; spatiul pe un buton il apasa (tot „Inainte”)', await st(), [KS[3], 1, 3, true]);
  await K('ArrowLeft'); ok('sageata inapoi', (await st())[0], KS[2]);
  await K('End'); ok('End: ultimul ecran, „Inainte” oprit, focusul ramane in fereastra', [await st(), await p.$eval('#ys-n', b => b.disabled)], [[KS[N - 1], 1, N - 1, true], true]);
  await K('ArrowRight', 'ArrowRight'); ok('dupa ultimul nu se trece', (await st())[0], KS[N - 1]);
  await K('Home'); ok('Home: primul, „Inapoi” oprit', [(await st())[0], await p.$eval('#ys-p', b => b.disabled)], [KS[0], true]);
  await p.click('#ys-ov .ys-nav>div:nth-child(2) button:nth-of-type(3)'); ok('bara de jos duce la ecranul ei, iar cititorul de ecran aude titlul', [(await st())[0], await p.evaluate(() => /^5 (din|of) 23\. ./.test(document.getElementById('ys-live').textContent))], [KS[4], true]);
  for (let i = 0; i < 40; i++) await K('Tab'); const f1 = (await st())[3]; for (let i = 0; i < 40; i++) await K('Shift+Tab'); ok('Tab si Shift+Tab raman in fereastra', [f1, (await st())[3]], [true, true]);
  ok('pagina de sub fereastra nu primeste tastele (cautarea rapida)', await p.evaluate(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); await new Promise(r => setTimeout(r, 200)); const c = document.getElementById('cq-ov'); return !!(c && c.getClientRects().length) }), false);
  // derularea singura, cu ceasul scurtat: fiecare pas la 8 s, oprita la ultimul ecran sau la o tasta
  await p.evaluate(n => { const o = window.setTimeout; window.__st = o; window.__w = []; window.setTimeout = (f, ms, ...a) => { if (ms === 8000) { __w.push(ms); ms = 60 } return o(f, ms, ...a) }; anScurtShow(n - 3) }, N);
  await p.click('#ys-pl'); await p.waitForTimeout(500);
  ok('„Deruleaza singur”: cate 8 s pe ecran, se opreste la ultimul', [(await st())[0], await p.evaluate(() => [__w.length, !!_ys.t])], [KS[N - 1], [2, false]]);
  await p.evaluate(() => { window.setTimeout = __st; anScurtShow(0) }); await p.click('#ys-pl'); const on = await p.evaluate(() => !!_ys.t); await K('ArrowRight'); ok('o tasta opreste derularea', [on, await p.evaluate(() => !!_ys.t)], [true, false]);
  // printarea: din modul intunecat, pagini in culorile modului deschis, apoi inapoi
  await p.evaluate(() => { A.darkMode = true; applyDark(); window.print = () => { window.__pr = document.body.classList.contains('dark') }; }); await p.click('#ys-pr');
  const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true }), pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  await p.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  ok('printarea: cate o pagina pe ecran, in culorile modului deschis; dupa ea, modul intunecat revine', [pages, await p.evaluate(() => [__pr, document.body.classList.contains('dark')])], [N, [false, true]]);
  await p.evaluate(() => { A.darkMode = false; applyDark() });
  for (const [w, h] of [[1366, 720], [1920, 1080], [1024, 768], [390, 844]]) {
    await p.setViewportSize({ width: w, height: h }); const bad = [];
    for (let i = 0; i < N; i++) { await p.evaluate(i => anScurtShow(i), i); await p.waitForTimeout(30); const o = await p.evaluate(() => { const m = document.getElementById('ys-m'); return [m.scrollWidth - m.clientWidth, m.scrollHeight - m.clientHeight] }); if (o[0] > 0 || (w > 1100 && o[1] > 0)) bad.push(KS[i] + ':' + o) }
    ok(w + ' x ' + h + ': nimic taiat lateral' + (w > 1100 ? ', totul incape pe ecran' : ''), bad, []);
  }
  await p.setViewportSize({ width: 1366, height: 720 }); await K('Escape');
  ok('Escape inchide, focusul revine pe buton, pagina se deruleaza din nou', await p.evaluate(() => [!!document.getElementById('ys-ov'), document.activeElement.id, document.body.classList.contains('ys-lock')]), [false, 'ys-open', false]);
  await p.click('#ys-open'); await p.waitForSelector('#ys-ov .on'); await p.evaluate(() => render()); await p.waitForTimeout(900); await p.click('#ys-x');
  ok('dupa o redesenare a paginii (sincronizare) focusul merge pe butonul nou', await p.evaluate(() => document.activeElement.id), 'ys-open');
  ok('nimic scris in baza', (await raw()) === b0);
  await p.evaluate(async () => { A.year = 2020; await render() }); await p.waitForTimeout(700); if (await p.$('#ys-open')) await p.click('#ys-open'); await p.waitForSelector('#go-notice, #ys-ov', { state: 'attached', timeout: 15000 }).catch(() => {});
  ok('un an fara date: un mesaj, nu o fereastra goala', await p.evaluate(() => [!!document.getElementById('ys-ov'), !!document.getElementById('go-notice')]), [false, true]);
  await p.evaluate(async () => { closeGoNotice(); A.year = 2026; await render() });
  ok('fara erori de pagina', errs, []);
  await A.close(); console.log(fail ? '\nanscurt_click: ' + fail + ' esuate' : '\nanscurt_click: totul trece'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
