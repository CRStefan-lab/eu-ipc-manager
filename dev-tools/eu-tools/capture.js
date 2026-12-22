// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Regression harness: loads a built app with demo data and records the visible text of every page and tab, in RO and EN.
// Usage: node capture.js <distDir> <out.json> [port] [demoFile] [--profile <profile.json>]
//   (demoFile: default ../demo_data.json; the English demo is ../demo_data_en.json)
//   --profile (0.40 M5): after the import, the country profile of that file (profiles/RO.json) is saved as Settings → Country → Save does:
//   the profile, the configuration save and the profile reports in the Calendar. Only for the edition with a profile.
const http = require('http'), fs = require('fs'), path = require('path');
// Playwright: local (npm install in this folder) or the global install of the cloud container.
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const _argv = process.argv.slice(2), _pi = _argv.indexOf('--profile');
const PROFILE = _pi >= 0 ? JSON.parse(fs.readFileSync(path.resolve(_argv[_pi + 1]), 'utf8')).profile : null;
if (_pi >= 0) _argv.splice(_pi, 2);
const [dirArg, out, port = 3470, demoArg] = _argv;
const dir = path.resolve(dirArg);
const NM = path.join(__dirname, 'node_modules');
const CDN = {
  'Chart.js/4.4.1/chart.umd.min.js': 'chart.js/dist/chart.umd.js',
  'chartjs-plugin-annotation.min.js': 'chartjs-plugin-annotation/dist/chartjs-plugin-annotation.min.js',
  'FileSaver.min.js': 'file-saver/dist/FileSaver.min.js',
  'docx@8.5.0/build/index.umd.js': 'docx/build/index.umd.js',
  'xlsx.full.min.js': 'xlsx/dist/xlsx.full.min.js',
};
// 1.0 G0-c: anul capturii, intr-un singur loc (bara de sus, documentele, luna listei AES); demo-ul se opreste la 30.09.2026.
const CAP_YEAR = 2026;
const DEMO = demoArg ? path.resolve(demoArg) : path.join(__dirname, '..', 'demo_data.json');
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html';
  const p = path.join(dir, u);
  if (!p.startsWith(path.resolve(dir)) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html;charset=utf-8' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
  let body = fs.readFileSync(p);
  // test-only: npm copies of the CDN libs differ byte-wise, so SRI hashes must not block them
  if (p.endsWith('.html')) body = body.toString('utf8').replace(/ integrity="[^"]+"/g, '');
  r.end(body);
}).listen(+port);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'ro-RO', timezoneId: 'Europe/Bucharest' });
  await ctx.route(/^https:\/\/(cdnjs\.cloudflare\.com|unpkg\.com|cdn\.sheetjs\.com)\//, route => {
    const u = route.request().url(); const k = Object.keys(CDN).find(k => u.endsWith(k));
    if (!k) return route.abort();
    route.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(NM, CDN[k])) });
  });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; delete window.showSaveFilePicker; } catch (e) {} window.showOpenFilePicker = undefined; });
  const p = await ctx.newPage();
  const errors = []; let cur = 'load';
  p.on('pageerror', e => errors.push(cur + ': ' + e.message));
  // prompt(): OK on the proposed value, as a user would (an empty answer made genAESLunarWord stop). Exception (1.0 G0-a): the monthly
  // exposure list proposes the previous month of the real clock, and the demo stops at 30.09, so from October the list came out empty and
  // left the capture; the harness answers with the last month of the capture year that has exposures (aesMonth, read after the import).
  let aesMonth = null;
  p.on('dialog', d => d.type() !== 'prompt' ? d.accept()
    : d.accept(aesMonth && /Month to transmit|Luna de transmis/.test(d.message()) ? String(aesMonth) : d.defaultValue()));
  await p.goto(`http://localhost:${port}/`); await p.waitForTimeout(2500);
  const fc = p.waitForEvent('filechooser');
  await p.evaluate(() => { wizSkipImport(); });
  await (await fc).setFiles(DEMO);
  await p.waitForLoadState('load'); await p.waitForTimeout(1500);
  await p.waitForFunction(() => typeof nav === 'function' && document.getElementById('app-mn') && document.getElementById('app-mn').style.display !== 'none', null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  if (PROFILE) {
    const ok = await p.evaluate(async pr => {
      const v = profileValidate(pr, true); if (!v.ok) return v.errors.join(' / ');
      const q = v.profile; q._modifiedAt = new Date().toISOString(); CFG.country_profile = q;
      await saveCfg(); await calSyncProfileTemplates(); await render(); return 'ok';
    }, PROFILE);
    if (ok !== 'ok') { console.log('--profile: ' + ok); process.exit(2); }
    await p.waitForTimeout(800);
  }
  aesMonth = await p.evaluate(async y => (await ga('aes_events')).filter(r => r.kind === 'event' && String(r.date || '').slice(0, 5) === y + '-')
    .reduce((a, r) => Math.max(a, +r.date.slice(5, 7)), 0) || null, CAP_YEAR);
  const pages = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-p]')].map(e => e.dataset.p))]);
  const res = { meta: await p.evaluate(() => ({ ver: APP_VERSION, title: document.title })), pages, text: {}, errors };
  for (const lang of ['ro', 'en']) {
    await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang(); }, lang); await p.waitForTimeout(800);
    await p.evaluate(y => { A.year = y; const e = document.getElementById('ys'); if (e) e.value = y; }, CAP_YEAR);
    res.text[lang] = { _sidebar: await p.evaluate(() => document.getElementById('app-sb').innerText) };
    for (const pg of pages) {
      cur = lang + '/' + pg;
      await p.evaluate(x => nav(x), pg); await p.waitForTimeout(700);
      const grab = () => p.evaluate(() => (document.getElementById('pt') || {}).innerText + '\n' + document.getElementById('pc').innerText);
      const entry = { main: await grab(), tabs: {} };
      const tabs = await p.evaluate(() => [...document.querySelectorAll('#pc [onclick]')].map(e => e.getAttribute('onclick')).filter(o => /tab|Tab|View|view/.test(o) && !/del|Del|sterg|gen[A-Z]|export|Export|import|Import|save|Save|reset|Reset|wipe|Wipe|print|Print|download|mailto|confirm/.test(o)));
      for (const oc of [...new Set(tabs)].slice(0, 25)) {
        cur = lang + '/' + pg + '/' + oc.slice(0, 40);
        try {
          await p.evaluate(x => nav(x), pg); await p.waitForTimeout(300);
          const ok = await p.evaluate(o => { const el = [...document.querySelectorAll('#pc [onclick]')].find(e => e.getAttribute('onclick') === o); if (!el) return false; el.click(); return true; }, oc);
          if (!ok) continue; await p.waitForTimeout(500);
          entry.tabs[oc] = await grab();
          // al doilea nivel (Probe 2026-12-13, P2): modulele Autocontrolului au vederile Situatia / Lista; Lista (filtrele si tabelul) se apasa
          // si se pastreaza sub cheia filei + ' > ' + vederea. Doar vederile, nu orice onclick de pe pagina noua.
          const v2 = await p.evaluate(() => { const el = document.querySelector('#pc [onclick="_acViewTab(\'lst\')"]'); if (!el || el.getAttribute('aria-selected') === 'true') return null; el.click(); return el.getAttribute('onclick'); });
          if (v2) { await p.waitForTimeout(500); entry.tabs[oc + ' > ' + v2] = await grab(); await p.evaluate(() => { if (typeof _acViewTab === 'function') _acViewTab('sit'); }); await p.waitForTimeout(300); }
          await p.evaluate(() => { const m = document.getElementById('mov'); if (m && m.classList.contains('sh') && typeof closeM === 'function') closeM(); });
        } catch (e) { errors.push(cur + ': HARNESS ' + e.message.slice(0, 100)); }
      }
      res.text[lang][pg] = entry;
    }
  }

  // ── Word/Excel generators: capture what saveAs receives, keep the document text ──
  const JSZip = require('jszip');
  await p.evaluate(() => { window.__cap = []; window.saveAs = (blob, name) => { const fr = new FileReader(); fr.onload = () => window.__cap.push({ name, data: fr.result }); fr.readAsDataURL(blob); }; });
  const ids = await p.evaluate(async y => ({ iaam: ((await ga('iaam')).find(r => r.year === y) || {}).id, audit: ((await ga('audits'))[0] || {}).id, training: ((await ga('trainings'))[0] || {}).id, outbreak: ((await ga('outbreaks'))[0] || {}).id }), CAP_YEAR);
  const GENS = ['genRaportAnualWord()', 'genAnalizaIAAMWord()', 'genAnalizaAutoWord()', 'genAnalizaDesWord()', 'genTrimestrial(3)', 'genPVCPIAAM()', 'genRaportMicroWord(3)', 'genConsumATBWord()', 'genObiectiveWord()', 'genAESLunarWord()', 'genAESUnitSheetWord()', 'genICDUnitSheetWord()', 'genRiskMapWord()', 'genAntibiogramaWord()', 'genAuditBlankForm()', 'genIgmBlankForm()', 'genDotareBlankForm()',
    `genFisaIAAM(${JSON.stringify(ids.iaam)})`, `genAnchetaWord(${JSON.stringify(ids.iaam)})`, `genTrainingWord(${JSON.stringify(ids.training)})`];
  res.docs = {};
  for (const lang of ['ro', 'en']) {
    await p.evaluate(async ([l, y]) => { if (CFG.lang !== l) await toggleLang(); A.year = y; }, [lang, CAP_YEAR]); await p.waitForTimeout(500);
    res.docs[lang] = {};
    for (const g of GENS) {
      cur = lang + '/doc/' + g;
      await p.evaluate(() => { window.__cap = []; });
      try {
        const r = await p.evaluate(async code => {
          // dialogurile de optiuni / „cazuri incomplete": se apasa butonul principal, ca un utilizator
          let clicks = 0; const iv = setInterval(() => { const m = document.getElementById('mov'); if (m && m.classList.contains('sh') && clicks < 3) { const b = m.querySelector('.btn.bp'); if (b) { clicks++; b.click(); } } }, 400);
          const t = new Promise(ok => setTimeout(() => ok('TIMEOUT'), 20000));
          try { return await Promise.race([(async () => { await eval(code); return 'ok'; })(), t]); } finally { clearInterval(iv); }
        }, g);
        if (r === 'TIMEOUT') errors.push(cur + ': TIMEOUT (waits for a dialog?)');
      } catch (e) { errors.push(cur + ': ' + String(e.message).slice(0, 150)); }
      await p.waitForTimeout(1200);
      const caps = await p.evaluate(() => window.__cap);
      await p.evaluate(() => { if (typeof hideGen === 'function') hideGen(); const m = document.getElementById('mov'); if (m && m.classList.contains('sh') && typeof closeM === 'function') closeM(); });
      const texts = [];
      for (const c of caps) {
        const buf = Buffer.from(c.data.split(',')[1], 'base64');
        try { const z = await JSZip.loadAsync(buf); const parts = Object.keys(z.files).filter(n => /^word\/(document|header\d*|footer\d*)\.xml$/.test(n)).sort(); let xml = ''; for (const n of parts) xml += '<w:p/>[' + n + ']</w:p>' + await z.file(n).async('string');
          texts.push(xml.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, '\t').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'"));
        } catch (e) { texts.push('[non-docx ' + c.name + ' ' + buf.length + 'b]'); }
      }
      res.docs[lang][g.replace(/\(.*/, '')] = { files: caps.map(c => c.name.replace(/\d{4}-\d{2}-\d{2}|\d{8,}/g, 'D')), text: texts.join('\n=====\n') };
    }
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  console.log('pages', pages.length, 'errors', errors.length, 'bytes', fs.statSync(out).size);
  errors.slice(0, 15).forEach(e => console.log('  ERR ' + e));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
