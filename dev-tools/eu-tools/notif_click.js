// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// notif_click.js (1.0 G5, punctul 3a al verificarii Fable din 01.12.2026) — clopotelul scrie numele date de utilizator ca text, nu ca HTML.
// Un termen depasit, un document expirat si un produs biocid cu aviz expirat, toate cu nume care contin etichete HTML, apoi click pe clopotel:
//   1. niciun element injectat (#xss1, #xss2, #xss3) nu exista in pagina;
//   2. numele apar ca text, cu etichetele vizibile („<b id=…”);
//   3. caseta de alarme a dashboard-ului (care le scria deja cu esc) ramane la fel;
//   4. (G5, punctul 2a) titlurile butoanelor din bara de sus sunt in limba interfetei dupa o repornire, in romana si in engleza.
// Uz: node dev-tools/eu-tools/notif_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node notif_click.js <dist> <port>'); process.exit(2); }
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
  const p = path.join(path.resolve(dist), f); if (!p.startsWith(path.resolve(dist)) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(+port);
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); const pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
const N1 = 'Probe <b id="xss1">bold</b> & co', N2 = 'Doc <i id="xss2">x</i>', N3 = 'Bio <img id="xss3" src="x">';
(async () => {
  const b = await chromium.launch();
  const pg = await (await b.newContext({ viewport: { width: 1366, height: 900 }, locale: 'en-GB' })).newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.goto('http://127.0.0.1:' + port + '/'); await pg.waitForTimeout(1500);
  await pg.evaluate(async () => { CFG.lang = 'en'; CFG.hospital_name = 'Test'; CFG.sections = [{ id: 's_int', name: 'Interne', type: 'sectie' }]; CFG.setup_complete = true;
    await saveCfg(); localStorage.setItem(LSP + 'setup_complete', 'true'); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(async ([n1, n2, n3]) => {
    await pt('deadlines', { name: n1, due_date: '2025-01-10', status: 'neinceput', frequency: 'singulara' });
    await pt('documents', { name: n2, date_expiry: '2025-01-10' });
    CFG.biocide_products = (CFG.biocide_products || []).concat([{ id: 'bp_x', name: n3, avize: [{ nr: 'A<1>', date_expiry: '2025-01-10' }] }]); await saveCfg();
    localStorage.removeItem(LSP + 'notif_dismissed'); A._notifDismissedAt = 0; await nav('dashboard'); await buildNotifications();
  }, [N1, N2, N3]); await pg.waitForTimeout(1500);
  await pg.click('#btn-notif, [onclick^="toggleNotif"]'); await pg.waitForTimeout(600);
  const r = await pg.evaluate(() => { const dd = document.getElementById('notif-dd');
    return { open: !!dd && dd.classList.contains('sh'), inj: ['xss1', 'xss2', 'xss3'].map(id => !!document.getElementById(id)),
      text: dd ? dd.innerText : '', items: dd ? dd.querySelectorAll('.notif-item').length : 0, bold: dd ? dd.querySelectorAll('b,i,img').length : -1 }; });
  ok('clopotelul s-a deschis si are notificari', [r.open, r.items > 0], [true, true]);
  ok('niciun element injectat (#xss1, #xss2, #xss3) in pagina', r.inj, [false, false, false]);
  ok('numele apar ca text, cu etichetele vizibile; nicio eticheta b / i / img in lista', [r.text.indexOf('<b id="xss1">bold</b> & co') >= 0, r.text.indexOf('<i id="xss2">x</i>') >= 0, r.text.indexOf('<img id="xss3"') >= 0, r.bold], [true, true, true, 0]);
  const box = await pg.evaluate(() => { const u = document.querySelector('#app-mn .az-al'); if (u) u.querySelectorAll('details').forEach(d => { d.open = true }); const t = u ? u.innerText : ''; // 1.3: alertele pliate se deschid
    return [t.indexOf('<b id="xss1">bold</b> & co') >= 0, t.indexOf('<img id="xss3"') >= 0, /&amp;|&lt;/.test(t)]; });
  // produsul biocid: pana la 1.0 G5 numele era escapat de doua ori in caseta („&lt;img …”), acum o data, la afisare
  ok('alertele dashboard-ului scriu numele ca text, o singura data escapate (termenul, produsul biocid; fara „&amp;” / „&lt;” vizibile)', box, [true, true, false]);
  // 1.0 G5 (punctul 2a Fable): titlurile celor trei butoane din bara de sus urmeaza limba si DUPA o repornire, nu doar dupa toggleLang
  const TT = { en: ['Day/Night mode', 'Save data now', 'Save backup'], ro: ['Mod zi/noapte', 'Salveaza datele acum', 'Salvare back-up'] };
  for (const L of ['ro', 'en']) {
    await pg.evaluate(async l => { CFG.lang = l; await saveCfg(); }, L); await pg.reload(); await pg.waitForTimeout(2000);
    const tt = await pg.evaluate(() => ['btn-dark', 'btn-save', 'btn-bkp'].map(id => (document.getElementById(id) || {}).title));
    ok('bara de sus dupa repornire in ' + L + ': titlurile butoanelor zi/noapte, salvare, back-up', tt, TT[L]);
    await pg.hover('#btn-save'); const hv = await pg.evaluate(() => document.getElementById('btn-save').getAttribute('aria-label') || document.getElementById('btn-save').title);
    ok('bara de sus (' + L + '): butonul de salvare are eticheta limbii (title / aria-label)', hv, TT[L][1]);
  }
  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
