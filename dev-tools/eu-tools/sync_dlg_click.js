// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// sync_dlg_click.js (refacerea vizuala, J8e) — dialogurile de sincronizare, meniul utilizatorului si bannerul atasamentelor, prin click real,
// dupa mutarea stilurilor pe clase (corectura 2 a lui Fable: fiecare dialog se inchide pe toate caile):
//   1. fiecare dialog (locatia fisierului, „Deschide fisier”, previzualizarea fisierului, detaliile unei sincronizari, istoricul gol si plin,
//      o intrare din istoric) se deschide in #mov si se inchide pe X, pe Escape si pe click in afara lui (pe fundal);
//   2. „Deschide fisier”: trecerea mouse-ului peste fiecare optiune ii pune chenarul in culoarea ei (info / ok / warn), iesirea il pune inapoi
//      pe --brd (border-color ramane pe element, scris din cod);
//   3. meniul utilizatorului: click pe pastila il deschide, click in alta parte il inchide;
//   4. bannerul de reconectare a atasamentelor: apare cu butonul de reconectare, X il scoate.
// Raportul de sincronizare e sintetic (doua nume inventate). Iese cu 1 daca pica ceva.
// Uz: node dev-tools/eu-tools/sync_dlg_click.js <dist> <port> [demo.json] [ro|en]
'use strict';
const path = require('path');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const [dist, port, demo, lang] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node sync_dlg_click.js <dist> <port> [demo.json] [ro|en]'); process.exit(2); }
let fail = 0, pass = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  OK  ' + name); } else { fail++; console.log('FAIL  ' + name + '  ->  ' + g + '   (asteptat: ' + w + ')'); } };
const SETUP = "var R={added:3,updated:2,deleted:1,kept:1,byUser:{'Ana P.':{added:2,updated:1,deleted:0,stores:{iaam:{added:2,updated:1,deleted:0}}},'Ion M.':{added:1,updated:1,deleted:1,stores:{documents:{added:1,updated:1,deleted:1}}}}};" +
  "A.notifications.unshift({_mergeReport:R,_time:Date.now()-3600000});CFG.sync_log=[{time:'2026-12-05T10:15:00.000Z',report:R},{time:'2026-12-04T08:05:00.000Z',report:{added:1,updated:0,deleted:0,kept:0,byUser:{}}}];";
const DLG = [
  ['locatia fisierului', 'showFileLocationModal()'],
  ['Deschide fisier', "_showFileActionDialog('nou.json','vechi.json')"],
  ['previzualizarea fisierului', "_pendingFileHandle={name:'nou.json',getFile:async()=>({text:async()=>JSON.stringify({exportedBy:'Ana P.',exported:'2026-12-01T10:00:00.000Z',version:'1.0',data:{iaam:[{id:1}]}})})};_fileActionPreview()"],
  ['detaliile sincronizarii', SETUP + 'showSyncDetails(0)'],
  ['istoricul gol', 'CFG.sync_log=[];showSyncLog()'],
  ['istoricul', SETUP + 'showSyncLog()'],
  ['o intrare din istoric', SETUP + 'showSyncLogDetail(0)'],
];
(async () => {
  const A = await boot(dist, +port, demo || path.join(__dirname, '..', 'demo_data_en.json')); const p = A.p;
  try {
    if (lang) await p.evaluate(l => { if (CFG.lang !== l) { CFG.lang = l; updateMO(); updateLangUI(); } }, lang);
    const isOpen = () => p.evaluate(() => document.getElementById('mov').classList.contains('sh'));
    const open = async js => { await p.evaluate(js => (0, eval)(js), js); await p.waitForTimeout(500); return isOpen(); };
    // 1. caile de inchidere
    for (const [nm, js] of DLG) {
      const r = [];
      r.push(await open(js)); await p.click('#mov .cx'); await p.waitForTimeout(250); r.push(await isOpen());
      r.push(await open(js)); await p.keyboard.press('Escape'); await p.waitForTimeout(250); r.push(await isOpen());
      r.push(await open(js)); await p.mouse.click(4, 4); await p.waitForTimeout(250); r.push(await isOpen());
      ok('1. „' + nm + '”: se deschide; se inchide pe X, pe Escape, pe click in afara', r, [true, false, true, false, true, false]);
    }
    // 2. chenarul optiunilor din „Deschide fisier”
    await open("_showFileActionDialog('nou.json','vechi.json')");
    const roles = await p.evaluate(() => { const c = n => { const d = document.createElement('i'); d.style.color = 'var(' + n + ')'; document.body.appendChild(d); const v = getComputedStyle(d).color; d.remove(); return v; };
      return { info: c('--c-info'), ok: c('--c-ok'), warn: c('--c-warn'), brd: c('--brd') }; });
    const got = [];
    for (const [i, k] of [[0, 'info'], [1, 'ok'], [2, 'warn']]) {
      const sel = '#mov .mb [onclick^="_fileAction"] >> nth=' + i;
      const bc = () => p.$eval('#mov .mb', (b, i) => getComputedStyle(b.querySelectorAll('[onclick^="_fileAction"]')[i]).borderTopColor, i);
      const b0 = await bc(); await p.hover(sel); await p.waitForTimeout(300); const b1 = await bc(); await p.mouse.move(2, 600); await p.waitForTimeout(300); const b2 = await bc();
      got.push([b0 === roles.brd, b1 === roles[k], b2 === roles.brd]);
    }
    ok('2. „Deschide fisier”: chenarul --brd, la trecerea mouse-ului culoarea optiunii (info / ok / warn), la iesire --brd', got, [[true, true, true], [true, true, true], [true, true, true]]);
    await p.evaluate(() => closeM());
    // 3. meniul utilizatorului
    await p.evaluate(async () => { nav('dashboard'); await render(); }); await p.waitForTimeout(500);
    await p.click('#user-pill'); await p.waitForTimeout(300); const m1 = await p.evaluate(() => !!document.getElementById('user-menu') && document.querySelectorAll('#user-menu .user-menu-item').length);
    await p.mouse.click(700, 500); await p.waitForTimeout(300); const m2 = await p.evaluate(() => !!document.getElementById('user-menu'));
    ok('3. meniul utilizatorului: click pe pastila il deschide (cu persoane), click in alta parte il inchide', [m1 > 0, m2], [true, false]);
    // 4. bannerul
    await p.evaluate(() => { sessionStorage.removeItem(LSP + 'att_banner_dismissed'); CFG.att_dir_name = 'Atasamente'; showAttReconnectBanner(); }); await p.waitForTimeout(200);
    const b1 = await p.evaluate(() => { const b = document.getElementById('att-reconnect-banner'); return !!b && b.querySelectorAll('button').length === 2 && getComputedStyle(b).display; });
    await p.click('#att-reconnect-banner button:last-child'); await p.waitForTimeout(200);
    ok('4. bannerul atasamentelor: apare (flex), cu butonul de reconectare; X il scoate', [b1, await p.evaluate(() => !!document.getElementById('att-reconnect-banner'))], ['flex', false]);
    ok('erori de pagina', A.errors, []);
  } finally { await A.close(); }
  console.log(pass + ' OK, ' + fail + ' esuate.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
