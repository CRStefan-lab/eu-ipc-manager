// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// alarms_click.js (1.4) — alarmele de la clopotel, prin click, pe demo cu ceasul la 05.10.2026, 08:40: treptele si ordinea, „Finalizeaza” cu „Anuleaza”
// (termen si masura de focar), „Deschide” pe fiecare fel, „Amana” (meniul, „Amanate”, nota de pe „Astazi”, „Adu inapoi”, revenirea la data), semnul
// „nou”, numarul de pe clopotel, Escape si click in afara, nimic amanat in configurare sau in inregistrari.
// Uz: node dev-tools/eu-tools/alarms_click.js <dist> <port> [ro|en]     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port, L = 'ro'] = process.argv.slice(2), E = L === 'en';
if (!dist || !port) { console.error('Uz: node alarms_click.js <dist> <port> [ro|en]'); process.exit(2); }
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
  const p = path.join(path.resolve(dist), f); if (!p.startsWith(path.resolve(dist)) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(+port);
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want), pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
const T = E ? { done: 'Mark as done', open: 'Open', snz: 'Snooze', back: 'Bring back', undo: 'Undo', tom: 'Tomorrow', due: 'On the due date' }
  : { done: 'Finalizeaza', open: 'Deschide', snz: 'Amana', back: 'Adu inapoi', undo: 'Anuleaza', tom: 'Maine', due: 'La termen' };
const demo = JSON.parse(fs.readFileSync(path.join(__dirname, '..', E ? 'demo_data_en.json' : 'demo_data.json'), 'utf8'));
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: E ? 'en-GB' : 'ro-RO', timezoneId: 'Europe/Bucharest' }), pg = await c.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.clock.install({ time: new Date('2026-10-05T08:40:00+03:00') });
  await pg.goto('http://127.0.0.1:' + port + '/'); await pg.waitForTimeout(1000);
  await pg.evaluate(async ([d, l]) => {
    for (const s of Object.keys(d)) if (Array.isArray(d[s]) && s !== 'config') for (const r of d[s]) try { await pt(s, r, true) } catch (e) {}
    Object.assign(CFG, Array.isArray(d.config) ? d.config[0] : d.config || {}); CFG.lang = l; CFG.setup_complete = true; await saveCfg(true); localStorage.setItem(LSP + 'setup_complete', 'true');
    // o alerta XDR deschisa, neraportata; restul demo-ului ramane cum e
    const x = (await ga('ipc_registry')).find(r => r.kind === 'amr_alert'); await pt('ipc_registry', Object.assign({}, x, { id: 'xa_test', status: 'initial', date_dsp: '', date_sample: '2026-10-02', year: 2026 }), true);
  }, [demo, L]);
  await pg.reload(); await pg.waitForTimeout(2500);
  await pg.evaluate(async () => { A.year = 2026; await nav('dashboard') }); await pg.waitForTimeout(1200);
  const rows = () => pg.evaluate(() => { const o = []; let g = ''; document.querySelectorAll('#notif-dd .am-g,#notif-dd .am-r,#notif-dd summary').forEach(e => {
    if (e.matches('.am-g')) { g = e.classList.contains('al') ? 'now' : 'wk'; return } if (e.matches('summary')) { g = e.parentNode.getAttribute('ontoggle').match(/_almOpen\.(\w+)/)[1]; return }
    o.push({ g: e.classList.contains('am-app') ? 'app' : g, k: (e.dataset.k || '').split('|')[0], key: e.dataset.k, t: e.querySelector('.am-t').innerText, nou: !!e.querySelector('.am-new'), b: [...e.querySelectorAll('.am-a>.btn')].map(x => x.innerText) }) }); return o });
  const badge = () => pg.evaluate(() => +document.getElementById('notif-badge').textContent), open = async () => { await pg.click('#btn-notif'); await pg.waitForTimeout(500); };
  const btn = (key, txt) => pg.click('.am-r[data-k="' + key.replace(/"/g, '\\"') + '"] .am-a>.btn:text-is("' + txt + '")');
  const st = (s, id) => pg.evaluate(async ([s, id]) => (await ga(s)).find(r => r.id === id), [s, id]);

  await open(); let R = await rows(); const N = R.filter(r => r.g === 'now');
  if (process.env.ALM_DEBUG) R.forEach(r => console.log(r.g, '|', r.t.replace(/\n/g, ' / '), '|', r.b.join(', ')));
  ok('clopotelul numara doar randurile din „Acum”', [await badge(), N.length > 3], [N.length, true]);
  ok('ordinea in „Acum”: masurile de focar depasite, alerta XDR, apoi celelalte depasite, la urma cele de astazi',
    (l => [l[0], l.indexOf('foc') < l.indexOf('xdr'), l.lastIndexOf('foc') < l.indexOf('xdr'), /astazi|today/.test(N[N.length - 1].t)])(N.map(r => r.k)), ['foc', true, true, true]);
  ok('prima deschidere: nimic „nou”', R.some(r => r.nou), false);
  ok('butoanele: termenele si masurile se finalizeaza, documentele / avizele / XDR se deschid; „Amana” pe toate; backup-ul are butonul lui',
    [N.filter(r => /^(foc|dl)$/.test(r.k)).every(r => r.b[1] === T.snz && (r.b[0] === T.done || r.b[0] === T.open)), N.filter(r => /^(doc|bio|xdr)$/.test(r.k)).every(r => r.b.join() === T.open + ',' + T.snz), R.filter(r => r.g === 'app').length],
    [true, true, 1]);

  // „Finalizeaza” + „Anuleaza”
  for (const k of ['foc', 'dl']) {
    const x = (await rows()).find(r => r.g === 'now' && r.k === k && r.b[0] === T.done), id = x.key.split('|')[1], s = k === 'foc' ? 'outbreaks' : 'deadlines', n0 = await badge();
    const val = r => k === 'foc' ? r.actions.find(a => a.action === x.key.split('|')[2]).status : r.status, was = val(await st(s, id));
    await btn(x.key, T.done); await pg.waitForTimeout(700);
    ok(k + ': dupa „Finalizeaza” statusul e finalizat, randul iese, clopotelul scade cu 1, lista ramane deschisa', [val(await st(s, id)), (await rows()).some(r => r.key === x.key), await badge(), await pg.isVisible('#notif-dd')], ['finalizat', false, n0 - 1, true]);
    await pg.click('.hlp-toast .dl-undo:text-is("' + T.undo + '")'); await pg.waitForTimeout(700);
    ok(k + ': „Anuleaza” pune statusul la loc, iar randul revine', [val(await st(s, id)), (await rows()).some(r => r.key === x.key), await badge()], [was || 'neinceput', true, n0]);
  }

  // „Amana”
  const doc = (await rows()).find(r => r.g === 'now' && r.k === 'doc'), n1 = await badge(), cfg0 = await pg.evaluate(() => JSON.stringify(CFG)), d0 = JSON.stringify(await st('documents', doc.key.split('|')[1]));
  await btn(doc.key, T.snz); await pg.waitForTimeout(150);
  ok('meniul „Amana”: trei alegeri cu data lor', await pg.$$eval('.am-m button', l => l.length), 3);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
  ok('Escape inchide intai meniul, lista ramane', [await pg.$$eval('.am-m', l => l.length), await pg.isVisible('#notif-dd')], [0, true]);
  await btn(doc.key, T.snz); await pg.click('.am-m button:nth-child(2)'); await pg.waitForTimeout(700);
  await pg.evaluate(() => [...document.querySelectorAll('#notif-dd details')].forEach(d => { d.open = true })); await pg.waitForTimeout(150); R = await rows();
  ok('amanat 3 zile: randul e in „Amanate” cu data la care revine, clopotelul scade cu 1', [R.find(r => r.key === doc.key).g, /8 oct/i.test(R.find(r => r.key === doc.key).t), R.find(r => r.key === doc.key).b.join(), await badge()], ['snz', true, T.back, n1 - 1]);
  ok('pe „Astazi” documentul ramane, cu data amanarii', await pg.evaluate(() => { document.querySelectorAll('.az-al details').forEach(d => { d.open = true }); return [...document.querySelectorAll('.az-al a small')].map(e => /8 oct/i.test(e.innerText)) }), [true]);
  ok('amanarea sta doar pe calculator: configurarea si inregistrarea neschimbate', [cfg0 === await pg.evaluate(() => JSON.stringify(CFG)), d0 === JSON.stringify(await st('documents', doc.key.split('|')[1]))], [true, true]);
  await pg.click('.am-r[data-k="' + doc.key + '"] .btn'); await pg.waitForTimeout(500);
  ok('„Adu inapoi”: randul revine in „Acum”', [(await rows()).find(r => r.key === doc.key).g, await badge()], ['now', n1]);
  const wk = (await rows()).find(r => r.g === 'wk' && /4 zile|in 4 days/.test(r.t));
  await btn(wk.key, T.snz); ok('termen peste 4 zile: a treia alegere e „La termen”, nu o saptamana', await pg.$$eval('.am-m button', l => l.map(x => x.firstChild.textContent)), E ? ['Tomorrow', 'In 3 days', T.due] : ['Maine', 'Peste 3 zile', T.due]);
  await pg.keyboard.press('Escape');

  await pg.evaluate(async () => { window.__dn = (await ga('deadlines')).filter(d => d.status === 'finalizat').map(d => d.id) });
  // dublu click pe „Finalizeaza” (al doilea la 100–350 ms, in acelasi loc): se inchide un singur termen
  for (const gap of [100, 350]) {
    const x = (await rows()).filter(r => r.g === 'now' && r.b[0] === T.done).pop(), n0 = await badge();
    const bx = await pg.locator('.am-r[data-k="' + x.key + '"] .am-a>.btn').first(); await bx.scrollIntoViewIfNeeded(); const r = await bx.boundingBox();
    await pg.mouse.click(r.x + 20, r.y + 12); await pg.waitForTimeout(gap); await pg.mouse.click(r.x + 20, r.y + 12); await pg.waitForTimeout(900);
    ok('dublu click la ' + gap + ' ms: un singur rand finalizat', await badge(), n0 - 1);
    await pg.click('.hlp-toast .dl-undo:text-is("' + T.undo + '")'); await pg.waitForTimeout(700); ok('  pus la loc', await badge(), n0);
  }
  // tastatura: doi termeni finalizati la rand, repede; apoi trei amanari la rand din mouse
  { const n0 = await badge(), two = (await rows()).filter(r => r.g === 'now' && r.b[0] === T.done).slice(-2);
    for (const x of two) { await pg.focus('.am-r[data-k="' + x.key + '"] .am-a>.btn'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(250); }
    await pg.waitForTimeout(700); ok('Enter pe doua randuri la 250 ms: amandoua finalizate', await badge(), n0 - 2);
    await pg.evaluate(async l => { for (const x of l) await almSetDone(x, 'neinceput'); await buildNotifications() }, await pg.evaluate(async () => (await ga('deadlines')).filter(d => d.status === 'finalizat' && window.__dn && !window.__dn.includes(d.id)).map(d => ({ kind: 'dl', id: d.id, due: d.due_date }))));
    ok('  puse la loc', await badge(), n0);
    for (let i = 0; i < 3; i++) { const k = (await rows()).filter(r => r.g === 'now' && r.b.includes(T.snz)).pop().key; await btn(k, T.snz); await pg.click('.am-m button:nth-child(1)'); }
    await pg.waitForTimeout(500); ok('trei amanari una dupa alta', await badge(), n0 - 3);
    await pg.evaluate(() => { const s = almState(); s.snz = {}; almSave(s); almRefresh() }); await pg.waitForTimeout(500); }
  // ecran lat: textul nu intra sub butoane (bara de sus are nowrap)
  for (const w of [1366, 1920]) { await pg.setViewportSize({ width: w, height: 800 }); await pg.waitForTimeout(300);
    ok('la ' + w + ' px textul incape langa butoane', await pg.$$eval('#notif-dd .am-t', l => l.filter(e => e.scrollWidth > e.clientWidth + 1).length), 0); }
  await pg.setViewportSize({ width: 1280, height: 900 }); await pg.waitForTimeout(300);
  // dashboard-ul si clopotelul deodata: un singur termen urmator pentru un termen recurent
  ok('buildNotifications ceruta de trei ori deodata: termenul recurent depasit primeste un singur termen urmator', await pg.evaluate(async () => {
    await pt('deadlines', { id: 'dl_rec', name: 'Recurent sintetic', due_date: '2026-09-20', status: 'neinceput', frequency: 'lunar' });
    await Promise.all([buildNotifications(), buildNotifications(), buildNotifications()]); const l = (await ga('deadlines')).filter(d => /^Recurent sintetic/.test(d.name)), n = l.length;
    for (const d of l) await dl('deadlines', d.id); await buildNotifications(); return n }), 2);

  // „Deschide”
  const go = async (k, page, sel) => { if (!await pg.isVisible('#notif-dd')) await open(); const x = (await rows()).find(r => r.g === 'now' && r.k === k); await pg.click('.am-r[data-k="' + x.key + '"] .am-t button'); await pg.waitForTimeout(1200);
    ok(k + ': titlul deschide pagina, inregistrarea se vede, lista se inchide', [await pg.evaluate(() => A.page), await pg.evaluate(([s, id]) => { const e = [...document.querySelectorAll('#app-mn ' + s)].filter(e => e.getClientRects().length && (!id || (e.id + e.innerHTML).includes(id))); return e.length > 0 }, sel(x.key.split('|')[1])), await pg.isVisible('#notif-dd')], [page, true, false]); };
  await go('foc', 'focare', id => ['.foc-h', '']); await go('xdr', 'xdr', id => ['tr', id]); await go('doc', 'documente', id => ['tr', id]); await go('dl', 'calendar', id => ['tr', id]); await go('bio', 'biocide', id => ['tr,.bio-pr,div', '']);

  // „nou”, revenirea amanarii, click in afara
  await open(); await btn(doc.key, T.snz); await pg.click('.am-m button:nth-child(1)'); await pg.waitForTimeout(400); await pg.mouse.click(300, 500); await pg.waitForTimeout(200);
  ok('click in afara inchide lista', await pg.isVisible('#notif-dd'), false);
  await pg.evaluate(async () => { await pt('deadlines', { id: 'dl_nou', name: 'Termen nou <b>x</b>', due_date: '2026-10-06', status: 'neinceput', frequency: 'singulara' }) });
  await pg.clock.setFixedTime(new Date('2026-10-06T08:00:00+03:00')); await open(); R = await rows();
  ok('a doua zi: amanarea de o zi a trecut, randul e iar in „Acum”; el si termenul adaugat sunt „nou”, celelalte depasite nu', [R.find(r => r.key === doc.key).g, R.find(r => r.key === doc.key).nou, R.find(r => /dl_nou/.test(r.key)).nou, R.find(r => r.k === 'bio').nou, R.find(r => r.k === 'xdr').nou], ['now', true, true, false, false]);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(150); ok('Escape inchide lista, focusul pe clopotel', [await pg.isVisible('#notif-dd'), await pg.evaluate(() => document.activeElement.id)], [false, 'btn-notif']);
  await open(); ok('la urmatoarea deschidere nimic nu mai e „nou”; numele e text, nu HTML', [(await rows()).some(r => r.nou), await pg.$$eval('#notif-dd .am-t b', l => l.length)], [false, 0]);
  // telefon: nimic iesit din ecran, butoane de 44 px
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(300);
  ok('telefon: lista incape, butoanele au cel putin 44 px', await pg.evaluate(() => { const d = document.getElementById('notif-dd').getBoundingClientRect(); return [d.left >= 0 && d.right <= 390 && d.bottom <= 844, [...document.querySelectorAll('#notif-dd .am-a .btn')].filter(e => e.getClientRects().length).every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.right <= 390 })] }), [true, true]);
  ok('erori de pagina', errs, []);
  await b.close(); srv.close(); console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
