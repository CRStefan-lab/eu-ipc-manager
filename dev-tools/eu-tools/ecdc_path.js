// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ecdc_path.js (1.0 G0-a) — drumul unui cititor nou: browser curat (en-GB, 1366×800), linkul aplicatiei, „I already have data: load a backup”, fisierul
// demo, apoi ce vede: primul ecran, anul din bara, pagina, bannerele, pastila de sincronizare, clopotelul. Scrie log.txt (dialogurile, erorile
// de pagina, cererile spre alta gazda) si trei capturi in <out_dir>.
// Uz: node ecdc_path.js <dist> <demo.json> <out_dir> <port> [iso_ceas|-] [nofsa|fsamock]
//   iso_ceas: ceasul paginii fixat (de exemplu 2027-02-15T10:00:00), ca sa se vada ce arata aplicatia la o data dupa demo;
//   nofsa: fara showOpenFilePicker (calea Firefox / Safari, cu <input type=file>). Cu el, Chromium headless nu deschide selectorul
//   File System Access, deci drumul Chrome se citeste din cod (INVESTIGATIE_1.0.md §4 b);
//   fsamock (1.0 G0-d): showOpenFilePicker inlocuit cu unul care intoarce fisierul demo ca handle, ca sa se vada calea Chrome / Edge
//   (fisierul ales devenea fisier de sincronizare, N4). log.txt spune la sfarsit fisierul legat, numele lui in configurare si banda demo.
'use strict';
// Playwright: local (npm install in acest folder) sau instalarea globala a containerului, ca la capture.js.
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, demo, out, port, clock, nofsa] = process.argv.slice(2);
if (!dist || !demo || !out || !port) { console.error('Uz: node ecdc_path.js <dist> <demo.json> <out_dir> <port> [iso_ceas|-] [nofsa|fsamock]'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
  const p = path.join(path.resolve(dist), f); if (!p.startsWith(path.resolve(dist)) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(fs.readFileSync(p)); }).listen(+port);
(async () => {
  const log = [];
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 }, locale: 'en-GB' });
  const pg = await ctx.newPage();
  if (clock && clock !== '-') await pg.clock.setFixedTime(new Date(clock));
  if (nofsa === 'nofsa') await pg.addInitScript(() => { delete window.showOpenFilePicker; });
  if (nofsa === 'fsamock') await pg.addInitScript(([txt, nm]) => {
    window.__fsaPicked = 0;
    window.showOpenFilePicker = async () => { window.__fsaPicked++; return [{ kind: 'file', name: nm, getFile: async () => new File([txt], nm, { type: 'application/json' }),
      queryPermission: async () => 'granted', requestPermission: async () => 'granted' }]; };
  }, [fs.readFileSync(demo, 'utf8'), path.basename(demo)]);
  pg.on('dialog', async d => { log.push('DIALOG ' + d.type() + ': ' + d.message().replace(/\s+/g, ' ').slice(0, 400)); await d.accept(); });
  pg.on('pageerror', e => log.push('PAGEERROR ' + e.message));
  pg.on('console', m => { if (m.type() === 'error') log.push('CONSOLE ' + m.text().slice(0, 200)); });
  pg.on('request', q => { const u = q.url(); if (!u.startsWith('http://127.0.0.1')) log.push('NET ' + u.slice(0, 120)); });
  await pg.goto('http://127.0.0.1:' + port + '/');
  await pg.waitForTimeout(2500);
  await pg.screenshot({ path: path.join(out, '1_first.png') });
  log.push('--- PRIMUL ECRAN ---\n' + (await pg.evaluate(() => document.body.innerText)).slice(0, 2500));
  const btn = pg.getByText('I already have data', { exact: false }).first();
  log.push('buton I already have data vizibil: ' + await btn.isVisible().catch(() => false));
  const fc = pg.waitForEvent('filechooser', { timeout: 8000 }).catch(e => null);
  await btn.click();
  const ch = await fc;
  log.push('filechooser: ' + (ch ? 'da' : 'NU'));
  if (ch) { const nav = pg.waitForNavigation({ timeout: 30000 }).catch(() => null); await ch.setFiles(demo); await nav; }
  else if (nofsa === 'fsamock') await pg.waitForNavigation({ timeout: 30000 }).catch(() => null);
  await pg.waitForTimeout(5000);
  await pg.screenshot({ path: path.join(out, '2_after.png') });
  const info = await pg.evaluate(() => {
    const t = s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 300) : null; };
    return { year: typeof A !== 'undefined' ? A.year : null, page: typeof A !== 'undefined' ? A.page : null, lang: CFG.lang, user: CFG.current_user,
      sync_file: CFG.sync_file_name || null, fileHandle: typeof _fileHandle !== 'undefined' && !!_fileHandle,
      demoBand: (document.getElementById('demo-band') || {}).innerText || null, demoBandVisible: !!(document.getElementById('demo-band') && document.getElementById('demo-band').offsetParent),
      hScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      topbar: t('.tb'), syncPill: t('#sync-ind') || t('.sync-pill') || t('[id*=sync]'),
      bell: t('#notif-badge') || t('.notif-badge') || t('[id*=notif]'),
      firstSteps: !!document.querySelector('[id*=dash-start],.dash-start'), banners: [...document.querySelectorAll('.ib,.banner,.wrn')].slice(0, 8).map(e => e.innerText.replace(/\s+/g, ' ').slice(0, 200)),
      body: document.body.innerText.slice(0, 3000) };
  });
  log.push('--- DUPA IMPORT ---\n' + JSON.stringify(info, null, 1));
  // fisierul legat (N4): handle-ul salvat in baza de handle-uri (COUNTRY.app.fileHandleDbName); fara el, nimic legat
  log.push('handle salvat: ' + await pg.evaluate(async () => { try { return !!(await loadFileHandle()); } catch (e) { return 'eroare: ' + e.message; } }));
  // clopotelul
  const bellEl = await pg.$('#notif-bell, .notif-bell, [onclick*="otif"]');
  if (bellEl) { await bellEl.click().catch(() => {}); await pg.waitForTimeout(800); await pg.screenshot({ path: path.join(out, '3_bell.png') });
    log.push('--- CLOPOTEL ---\n' + (await pg.evaluate(() => { const p = document.querySelector('#notif-panel,.notif-panel,.np'); return p ? p.innerText.slice(0, 1500) : '(fara panou)'; }))); }
  fs.writeFileSync(path.join(out, 'log.txt'), log.join('\n'));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
