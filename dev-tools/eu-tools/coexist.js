// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// CPIAAM Management and IPC Manager on ONE origin (like crstefan-lab.github.io/<app>/): data loaded in CPIAAM must not appear in IPC Manager.
// Usage: node coexist.js <shots_dir> <cpiaam_dir>   (<cpiaam_dir> = the published CPIAAM app, e.g. a checkout of crstefan-lab/cpiaam-management;
// 0.40 M7: the RO edition of this repo, dist-ro/, was the stand-in until it left).
const http = require('http'), fs = require('fs'), path = require('path');
// Playwright: local (npm install in this folder) or the global install of the cloud container.
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const NM = path.join(__dirname, 'node_modules');
const CDN = { 'Chart.js/4.4.1/chart.umd.min.js': 'chart.js/dist/chart.umd.js', 'chartjs-plugin-annotation.min.js': 'chartjs-plugin-annotation/dist/chartjs-plugin-annotation.min.js', 'FileSaver.min.js': 'file-saver/dist/FileSaver.min.js', 'docx@8.5.0/build/index.umd.js': 'docx/build/index.umd.js', 'xlsx.full.min.js': 'xlsx/dist/xlsx.full.min.js' };
const REPO = path.join(__dirname, '..', '..');
if (!process.argv[3]) { console.log('node coexist.js <shots_dir> <cpiaam_dir>'); process.exit(2); }
const ROOTS = { '/cpiaam-management/': path.resolve(process.argv[3]), '/eu-ipc-manager/': path.join(REPO, 'dist') };
const shots = process.argv[2];
http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); const base = Object.keys(ROOTS).find(b => u.startsWith(b));
  if (!base) { r.writeHead(404); return r.end(); }
  let rel = u.slice(base.length) || 'index.html'; const p = path.join(ROOTS[base], rel);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  let body = fs.readFileSync(p); if (p.endsWith('.html')) body = body.toString().replace(/ integrity="[^"]+"/g, '');
  r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html;charset=utf-8' : 'text/javascript' }); r.end(body);
}).listen(3480);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.route(/^https:\/\/(cdnjs\.cloudflare\.com|unpkg\.com|cdn\.sheetjs\.com)\//, route => { const k = Object.keys(CDN).find(k => route.request().url().endsWith(k)); k ? route.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(NM, CDN[k])) }) : route.abort(); });
  await ctx.addInitScript(() => { window.showOpenFilePicker = undefined; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  // 1) RO app: import demo data
  await p.goto('http://localhost:3480/cpiaam-management/'); await p.waitForTimeout(2000);
  const fc = p.waitForEvent('filechooser'); await p.evaluate(() => wizSkipImport()); await (await fc).setFiles(path.join(__dirname, '..', 'demo_data.json'));
  await p.waitForTimeout(4000);
  const ro = await p.evaluate(async () => ({ db: DB, hosp: CFG.hospital_name, iaam: (await ga('iaam')).length, ls: Object.keys(localStorage).sort() }));
  // 2) EU app, same origin: must start empty, in English, on the wizard
  await p.goto('http://localhost:3480/eu-ipc-manager/'); await p.waitForTimeout(2500);
  const eu = await p.evaluate(async () => ({ db: DB, lang: CFG.lang, hosp: CFG.hospital_name, iaam: (await ga('iaam')).length, wizard: getComputedStyle(document.getElementById('wiz-ov')).display, title: document.title, h2: (document.querySelector('#wiz-card h2') || {}).innerText }));
  await p.screenshot({ path: shots + '/eu_wizard1.png' });
  // walk the English wizard
  await p.fill('#wz-hosp', 'Demo General Hospital'); await p.evaluate(() => wizNext(1)); await p.waitForTimeout(400);
  await p.evaluate(() => loadWzTpl('general')); await p.waitForTimeout(400); await p.screenshot({ path: shots + '/eu_wizard2.png' });
  await p.evaluate(() => wizNext(2)); await p.waitForTimeout(300);
  await p.evaluate(() => { collectWzPers(); WZ.personnel.push({ name: 'Dr. Jane Smith', title: 'IPC lead', role: 'coordinator', sign: true }); renderWizStep(3); }); await p.waitForTimeout(300);
  await p.screenshot({ path: shots + '/eu_wizard3.png' });
  await p.evaluate(() => wizNext(3)); await p.waitForTimeout(300); await p.fill('#wz-author', 'Dr. Jane Smith'); await p.screenshot({ path: shots + '/eu_wizard4.png' });
  await p.evaluate(() => wizNext(4)); await p.waitForTimeout(300); await p.screenshot({ path: shots + '/eu_wizard5.png' });
  await p.evaluate(() => wizNext(5)); await p.waitForTimeout(300); await p.evaluate(() => wizNext(6)); await p.waitForTimeout(300);
  await p.evaluate(() => finishWizard()); await p.waitForTimeout(1200); await p.screenshot({ path: shots + '/eu_terms.png' });
  await p.evaluate(() => { document.getElementById('pw-terms-cb').click(); renderPWStep('tutorial'); }); await p.waitForTimeout(300); await p.evaluate(() => finishPostWizard()); await p.waitForTimeout(1500);
  await p.screenshot({ path: shots + '/eu_dashboard.png' });
  await p.evaluate(() => nav('about')); await p.waitForTimeout(500); await p.screenshot({ path: shots + '/eu_about.png' });
  const eu2 = await p.evaluate(async () => ({ hosp: CFG.hospital_name, unit: CFG.cpiaam_name, secs: CFG.sections.map(s => s.name).slice(0, 3), ls: Object.keys(localStorage).sort(), dbs: (await indexedDB.databases()).map(d => d.name).sort() }));
  // 3) back to RO app: its data must still be there
  await p.goto('http://localhost:3480/cpiaam-management/'); await p.waitForTimeout(2500);
  const ro2 = await p.evaluate(async () => ({ hosp: CFG.hospital_name, iaam: (await ga('iaam')).length, lang: CFG.lang }));
  const cs = await p.evaluate(async () => await caches.keys());
  console.log(JSON.stringify({ ro, eu, eu2, ro2, caches: cs, errors: errs }, null, 1));
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
