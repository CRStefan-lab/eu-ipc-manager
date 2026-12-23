// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// dash_click.js (refacerea vizuala, J3) — dashboard-ul pe sistemul J, prin click, pe demo-ul englezesc, cu ceasul la 20.02.2027 (ca bio_click:
// doua avize de biocid expirate si unul care expira in 18 zile, deci toate cele patru grupuri ale casetei):
//   W3. „Necesita atentie”: grupurile in ordinea fixa (termene, documente, avize expirate, avize care expira), al patrulea avertisment;
//       numarul fiecarui grup = elementele lui (un rand de sablon numara aparitiile); titlul = suma alarmelor si a avertismentelor;
//       fiecare „View” duce unde ducea (termenele la Calendar, documentele la Documente, avizele la Biocide);
//       fara avize expirate / termene / documente, doar avertismente: caseta e pe avertisment.
//   J3b. Cardul plin: niciunul pe dashboard (1.3: „Situatia” nu mai are carduri; pe „Astazi” si „Pe sectie” nu au fost).
//   1.3. „Situatia”: povestea, doua grafice, tabelul; „Personalizeaza” ascunde randurile pe cheile vechi, tabelul doar cu toate ascunse; clic pe o
//       sectie = vederea „Pe sectie”, clic pe focar = focarul deschis, clic pe „Tinta” din poveste = Obiective filtrate.
//   15.12.2026: panoul „De lucru” (Astazi): randurile, „open”, „Personalizeaza”; vederea „Pe sectie”: pastila, lista sectiilor, clic pe autocontrol
//       si pe un caz.
// Uz: node dev-tools/eu-tools/dash_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node dash_click.js <dist> <port>'); process.exit(2); }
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
  await ctx.clock.install({ time: new Date('2027-02-20T10:00:00') });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; delete window.showSaveFilePicker } catch (e) {} window.showOpenFilePicker = undefined; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://localhost:' + port + '/'); await p.waitForTimeout(2500);
  const fc = p.waitForEvent('filechooser'); await p.evaluate(() => { wizSkipImport() }); await (await fc).setFiles(DEMO);
  await p.waitForLoadState('load'); await p.waitForTimeout(6000);
  const dash = async () => { await p.evaluate(async () => { nav('dashboard'); await render() }); await p.waitForTimeout(600) };
  await dash();
  const box = () => p.evaluate(() => { const u = document.querySelector('#app-mn .az-al'); if (!u) return null; // 1.3 (dash_azi.js): alertele sunt randuri pliate, cate unul pe grup
    return { cnt: u.getAttribute('aria-label').replace(/^.*?(?= · )/, ''), open: u.querySelectorAll('details[open]').length,
      grps: [...u.querySelectorAll('.az-g')].map(g => ({ cls: g.classList.contains('av') ? 'av' : 'al', h: g.querySelector('.az-gl').textContent.trim(),
        n: +g.querySelector('.az-n').textContent, rows: [...g.querySelectorAll('.az-gr a')].map(r => r.textContent) })) } });
  const b0 = await box();
  ok('W3: grupurile in ordinea fixa, al patrulea avertisment', b0 && b0.grps.map(g => g.h + ':' + g.cls),
    ['Overdue deadlines:al', 'Expired documents:al', 'Expired biocide approvals:al', 'Biocide approvals expiring within 30 days:av']);
  // numarul unui grup = randurile lui, iar un rand de sablon („— 3 overdue”) numara aparitiile
  const sumRows = g => g.rows.reduce((a, r) => { const m = r.match(/— (\d+) overdue/); return a + (m ? +m[1] : 1) }, 0);
  ok('W3: numarul fiecarui grup = elementele lui (randul de sablon numara aparitiile)', b0.grps.map(g => [g.n, sumRows(g)]), b0.grps.map(g => [sumRows(g), sumRows(g)]));
  const nAl = b0.grps.filter(g => g.cls === 'al').reduce((a, g) => a + g.n, 0), nAv = b0.grps.filter(g => g.cls === 'av').reduce((a, g) => a + g.n, 0);
  ok('W3: titlul spune separat alarmele si avertismentele; toate grupurile pliate la deschidere', [b0.cnt, b0.open], [' · ' + nAl + ' alarms · ' + nAv + (nAv === 1 ? ' warning' : ' warnings'), 0]);
  // fiecare „View” duce unde ducea
  const dest = {};
  for (const [gi, want] of [[0, 'calendar'], [1, 'documente'], [2, 'biocide'], [3, 'biocide']]) {
    await dash(); await p.evaluate(() => { _azOpen = {} }); await dash(); await p.click('#app-mn .az-g >> nth=' + gi + ' >> summary'); await p.click('#app-mn .az-g >> nth=' + gi + ' >> a >> nth=0'); await p.waitForTimeout(500);
    dest[gi] = await p.evaluate(() => A.page); ok('W3: clic pe randul grupului, apoi pe primul nume, grupul ' + (gi + 1) + ' duce la ' + want, dest[gi], want);
  }
  // doar avertismente: caseta pe avertisment, titlul fara alarme
  await p.evaluate(async () => { window._t = { d: await ga('documents'), l: await ga('deadlines') };
    for (const x of window._t.d) await pt('documents', Object.assign({}, x, { date_expiry: '' }), true);
    for (const x of window._t.l) await pt('deadlines', Object.assign({}, x, { status: 'finalizat' }), true);
    CFG.biocide_products.forEach(x => (x.avize || []).forEach(a => { a._k = a.date_expiry; if (a.date_expiry < '2027-02-20') a.date_expiry = '2031-01-01' })) });
  await dash();
  const b1 = await box();
  ok('W3: doar avertismente -> un singur grup, pe avertisment, titlul fara alarme', b1 && [b1.grps.map(g => g.cls)[0], b1.grps.map(g => g.h), b1.cnt], ['av', ['Biocide approvals expiring within 30 days'], ' · 1 warning']);
  await p.evaluate(async () => { for (const x of window._t.d) await pt('documents', x, true); for (const x of window._t.l) await pt('deadlines', x, true);
    CFG.biocide_products.forEach(x => (x.avize || []).forEach(a => { a.date_expiry = a._k; delete a._k })) });
  // J3b - cardul plin si F3, in ambele teme si ambele vederi
  for (const dark of [false, true]) {
    await p.evaluate(d => { A.darkMode = d; applyDark() }, dark);
    // J8b: applyDark() nu primeste argument (citeste A.darkMode); pana la J8b proba „intunecat” rula in tema luminoasa
    ok('tema ' + (dark ? 'intunecata' : 'luminoasa') + ' aplicata', await p.evaluate(() => document.body.classList.contains('dark')), dark);
    for (const [v, want] of [['azi', null], ['situatia', null], ['sectie', null]]) {
      await p.evaluate(async v => { nav('dashboard'); dashOrder(v); await render() }, v); await p.waitForTimeout(700);
      const r = await p.evaluate(() => { const css = n => getComputedStyle(document.body).getPropertyValue(n).trim(); // J8b: .dark e pe body, deci jetoanele temei se citesc de acolo
        const rgb = c => { const d = document.createElement('i'); d.style.color = c; document.body.appendChild(d); const v = getComputedStyle(d).color; d.remove(); return v };
        const grids = [...document.querySelectorAll('#app-mn .kg')].filter(g => g.offsetParent);
        const mains = grids.map(g => [...g.querySelectorAll(':scope>.kc.k-main')].map(k => ({ lbl: k.querySelector('.kl').textContent.trim(), st: /\bk-(ok|av|al)\b/.test(k.className) })));
        const tr = [...document.querySelectorAll('#app-mn .kpi-trend')].filter(e => e.offsetParent).map(e => { const s = getComputedStyle(e);
          return { main: !!e.closest('.k-main'), cls: e.className.replace('kpi-trend', '').trim(), bg: s.backgroundColor, pad: s.paddingLeft, fs: s.fontSize, fw: s.fontWeight, c: s.color } });
        return { mains, tr, ok: rgb(css('--c-ok')), al: rgb(css('--c-alarm')), on: rgb(css('--onAccent')), txtL: rgb(css('--txtL')) } });
      const th = (dark ? 'intunecat' : 'luminos') + ', ' + v;
      ok('J3b (' + th + '): ' + 'niciun card plin',
        [r.mains.every(m => m.length <= 1), r.mains.flat().filter(m => m.st).length, r.mains.flat().map(m => m.lbl.toLowerCase())], [true, 0, want ? [want.toLowerCase()] : []]);
      if (v !== 'situatia') continue;
      // 1.3: „Situatia” = povestea (cel mult 5 propozitii, 4 cifre), doua grafice, un tabel; niciun card KPI
      const q = await p.evaluate(() => { const n = s => document.querySelectorAll('#app-mn ' + s).length; return [n('.kc'), n('.ac-st'), n('.ac-st p') <= 5, n('.ac-st-f'), n('.sit-ch>.sit-c'), n('.sit-tb tbody tr') > 10, [...document.querySelectorAll('#app-mn .sit-tb .sit-v')].some(e => /NaN|undefined|null/.test(e.textContent))] });
      ok('Situatia (' + th + '): fara carduri KPI; povestea, doua grafice, tabelul fara valori stricate', q, [0, 1, true, 4, 2, true, false]);
    }
  }
  // 1.3: „Situatia” prin click
  await p.evaluate(async () => { A.darkMode = false; applyDark(); A.year = 2026; nav('dashboard'); dashOrder('situatia'); await render() }); await p.waitForTimeout(900);
  const tg = async k => { await p.evaluate(k => toggleWidget(k), k); await p.waitForTimeout(400); return p.evaluate(() => [document.querySelectorAll('#app-mn .sit-tb tbody tr.hidden').length, document.getElementById('dash-sit-tbl').classList.contains('hidden')]) };
  const h1 = await tg('acMethods'), h2 = await tg('acMethods');
  for (const k of ['kpi', 'acMethods', 'audKpi']) await tg(k);
  const h3 = await tg('docsKpi'); for (const k of ['kpi', 'acMethods', 'audKpi', 'docsKpi']) await tg(k);
  ok('1.3 „Personalizeaza”: acMethods ascunde 3 randuri, apoi le arata; tabelul dispare doar cu toate cheile oprite', [h1, h2, h3[1], await p.evaluate(() => document.getElementById('dash-sit-tbl').classList.contains('hidden'))], [[3, false], [0, false], true, false]);
  await p.click('#app-mn .sit-wr >> nth=1'); await p.waitForTimeout(900);
  ok('1.3 clic pe o sectie din grafic -> vederea „Pe sectie”, pe sectia aceea', await p.evaluate(() => [dashView(), /Neurology/.test(document.querySelector('#app-mn .dash-sec-pick, #app-mn select').selectedOptions[0].textContent)]), ['sectie', true]);
  await p.evaluate(async () => { await dashOrder('situatia') }); await p.waitForTimeout(900);
  await p.click('#app-mn .ac-st a:has-text("Norovirus")'); await p.waitForTimeout(900);
  ok('1.3 clic pe focarul din poveste -> pagina Focare, focarul deschis', await p.evaluate(() => [A.page, Object.keys(_focOpen).filter(k => _focOpen[k]).length]), ['focare', 1]);
  // Dashboard 15.12.2026 (cererea userului): panoul „De lucru” pe „Astazi” si vederea „Pe sectie”, prin click
  await p.evaluate(async () => { A.darkMode = false; applyDark(); nav('dashboard'); dashOrder('azi'); await render() }); await p.waitForTimeout(700);
  const todo = await p.evaluate(() => { const t = document.querySelector('#app-mn .az-todo'); return t ? { y: A.year, rows: [...t.querySelectorAll('button.az-c')].map(r => r.dataset.todo + ':' + r.querySelector('.az-n').textContent),
    order: [...document.querySelectorAll('#app-mn > .dash-section, #app-mn .dash-section')].map(e => e.dataset.dw || '').filter(Boolean).slice(0, 2) } : null });
  ok('De lucru: pe Astazi, sub alerte; randurile anului ' + (todo && todo.y) + ' pe demo (anul trecut: fara randul trimestrului)', todo && [todo.rows.length > 0, todo.rows.some(r => /^auto:/.test(r)), todo.order], [true, false, ['azHero', 'todo']]);
  console.log('      ' + JSON.stringify(todo && todo.rows));
  const go = await p.evaluate(() => { const r = [...document.querySelectorAll('#app-mn button.az-c')].find(x => x.dataset.todo === 'xdr') || document.querySelector('#app-mn button.az-c'); return r.dataset.todo });
  await p.click('#app-mn button.az-c[data-todo="' + go + '"]'); await p.waitForTimeout(700);
  ok('De lucru: clic pe fisa ' + go + ' duce la pagina lui', await p.evaluate(() => A.page), { xdr: 'xdr', iaamInc: 'iaam', iaamVal: 'iaam', focare: 'focare', omzile: 'statistici', atb: 'consum_atb', deseuri: 'deseuri' }[go]);
  await dash(); await p.evaluate(() => toggleWidget('todo')); await p.waitForTimeout(300);
  const hid = await p.evaluate(() => [document.querySelector('#app-mn .az-todo').classList.contains('hidden'), CFG.dash_widgets.todo]);
  await p.evaluate(async () => { toggleWidget('todo'); await render() }); await p.waitForTimeout(300);
  ok('De lucru: „Personalizeaza” il ascunde si il arata (cheia todo)', [hid, await p.evaluate(() => !document.querySelector('#app-mn .az-todo').classList.contains('hidden'))], [[true, false], true]);
  // 1.3: salutul cu lucrurile la zi; ce se termina apare bifat la intoarcere, bara creste, iar dupa plecarea de pe Dashboard fisa pleaca
  const az = () => p.evaluate(() => ({ ok: +document.querySelector('#app-mn .az-bar').dataset.ok, w: document.querySelector('#app-mn .az-bar i').style.width, done: [...document.querySelectorAll('#app-mn .az-ok')].map(e => e.dataset.todo), n: [...document.querySelectorAll('#app-mn .az-new')].length, h2: document.querySelector('#app-mn .az-hero h2').textContent }));
  await p.evaluate(() => { A.page = 'x' }); await dash(); const z0 = await az();
  await p.evaluate(async () => { window._x = (await ga('ipc_registry')).filter(r => r.kind === 'amr_alert' && r.status !== 'inchis'); nav('xdr'); for (const r of window._x) await pt('ipc_registry', Object.assign({}, r, { status: 'inchis' }), true) }); await p.waitForTimeout(500);
  await dash(); const z1 = await az(); await p.evaluate(async () => { nav('focare') }); await p.waitForTimeout(500); await dash(); const z2 = await az();
  ok('1.3 alertele XDR inchise -> un lucru in plus la zi si fisa bifata; la urmatoarea vizita fisa nu mai e', [z0.done, z1.ok - z0.ok, z1.done, z2.done, Math.round(parseFloat(z1.w)) === Math.round(z1.ok / 11 * 100)], [[], 1, ['xdr'], [], true]);
  await p.evaluate(async () => { for (const r of window._x) await pt('ipc_registry', r, true) }); await dash();
  ok('1.3 „Personalizeaza” ascunde salutul (cheia azHero)', await p.evaluate(() => { toggleWidget('azHero'); const h = document.querySelector('.az-hero').classList.contains('hidden'); toggleWidget('azHero'); return [h, document.querySelector('.az-hero').classList.contains('hidden')] }), [true, false]);
  await p.click('#app-mn .dash-view-sw .tab:nth-child(3)'); await p.waitForTimeout(800);
  const s1 = await p.evaluate(() => ({ v: CFG.dash_view, btn: !!document.getElementById('dash-cfg-btn'), sel: document.querySelector('#app-mn .dash-sec-sel').value, cards: [...document.querySelectorAll('#app-mn .dash-sec .kc .kl')].map(k => k.textContent) }));
  ok('Pe sectie: a treia pastila deschide vederea; fara „Personalizeaza”; sase carduri', [s1.v, s1.btn, s1.cards.length], ['sectie', false, 6]);
  const other = await p.evaluate(() => [...document.querySelectorAll('#app-mn .dash-sec-sel option')].map(o => o.value).find(v => v !== CFG.dash_sec && v !== document.querySelector('#app-mn .dash-sec-sel').value));
  await p.selectOption('#app-mn .dash-sec-sel', other); await p.waitForTimeout(900);
  ok('Pe sectie: alegerea din lista ramane (CFG.dash_sec) si redeseneaza pe sectia aleasa', await p.evaluate(() => [CFG.dash_sec, document.querySelector('#app-mn .dash-sec-sel').value]), [other, other]);
  await p.selectOption('#app-mn .dash-sec-sel', s1.sel); await p.waitForTimeout(900);
  const famK = await p.evaluate(() => { const r = document.querySelector('#app-mn .dash-sec .acm-row'); return r && (r.getAttribute('onclick').match(/_acGoFam\("([a-z]+)"\)|_acGoFam\(&quot;([a-z]+)&quot;\)/) || []).slice(1).find(Boolean) });
  // 1.3 (3): fisa sectiei, o fereastra noua cu o pagina A4; aceleasi cazuri ca pe card, nicio initiala
  const ini = await p.evaluate(async () => [...new Set((await ga('iaam')).filter(r => r.section === CFG.dash_sec).map(r => r.patient_initials).filter(Boolean))]);
  const [fw] = await Promise.all([b.contexts()[0].waitForEvent('page'), p.click('#app-mn .dash-sec .ph .btn')]);
  await fw.waitForSelector('.z'); const ft = await fw.evaluate(() => document.body.innerText);
  const fp = ((await fw.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length; await fw.close();
  ok('Fisa sectiei: se deschide in fereastra ei, cu semnaturile, pe o singura pagina A4', [/Head of ward/.test(ft), /Prepared on/.test(ft), fp], [true, true, 1]);
  ok('Fisa sectiei: nicio initiala de pacient (' + ini.length + ' verificate)', ini.filter(x => ft.includes(x)), []);
  await p.click('#app-mn .dash-sec .acm-row'); await p.waitForTimeout(900);
  ok('Pe sectie: clic pe randul de autocontrol deschide metoda', [await p.evaluate(() => A.page), !!famK], ['autocontrol', true]);
  await dash(); const hasCase = await p.evaluate(() => !!document.querySelector('#app-mn .dash-sec-row'));
  if (hasCase) { await p.click('#app-mn .dash-sec-row'); await p.waitForTimeout(900); }
  ok('Pe sectie: clic pe un caz IAAM deschide fisa', [hasCase, await p.evaluate(() => !!document.querySelector('#mov.sh') || A.page === 'iaam')], [true, true]);
  await p.evaluate(async () => { try { closeM() } catch (e) {} CFG.dash_view = 'azi'; await saveCfg() });
  await p.evaluate(async () => { A.darkMode = false; applyDark(); nav('calendar'); await render() }); await p.waitForTimeout(500);
  ok('J3b: pe Calendar niciun card plin', await p.$$eval('#app-mn .kc.k-main', e => e.length), 0);
  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
