// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// foc_click.js (J4g, hotararea userului 03.12.2026) — pagina Focare prin tastare reala: cautarea pastreaza focusul si cursorul la fiecare litera
// (_renderKeepFocus, ca celelalte cautari), iar lista se filtreaza dupa textul scris. Pe 1ab638f pica: dupa prima litera campul pierde focusul.
// Uz: node dev-tools/eu-tools/foc_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node foc_click.js <dist> <port>'); process.exit(2); }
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
  await p.evaluate(async () => { A.year = 2026; nav('focare'); await render() }); await p.waitForTimeout(500);
  const inp = 'input[placeholder="name or organism"]';
  await p.click(inp);
  const word = 'Klebs', steps = [];
  for (const ch of word) {
    await p.keyboard.type(ch, { delay: 30 }); await p.waitForTimeout(250);
    steps.push(await p.evaluate(sel => { const a = document.activeElement, i = document.querySelector(sel);
      return { focus: a === i, val: i ? i.value : null, pos: i ? i.selectionStart : null } }, inp));
  }
  ok('tastare reala „' + word + '”: focusul ramane in camp dupa fiecare litera', steps.map(s => s.focus), word.split('').map(() => true));
  ok('valoarea si cursorul cresc litera cu litera', steps.map(s => s.val + '@' + s.pos), word.split('').map((_, i) => word.slice(0, i + 1) + '@' + (i + 1)));
  const rows = await p.$$eval('#app-mn .foc-h .term-name', e => e.map(x => x.textContent));
  ok('lista e filtrata dupa textul scris (doar focarul cu Klebsiella)', [rows.length, rows.every(r => /Klebs/i.test(r))], [1, true]);
  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
