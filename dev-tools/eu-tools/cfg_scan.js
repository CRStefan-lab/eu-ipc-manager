// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Settings page with every card expanded (the regression capture sees only the collapsed group headers): the lines that
// still look Romanian, per card, with input values, placeholders, select options, titles and table headers included.
// Heuristic: many English words match too (audit, clinic, sterile, probe ...) - read the list, do not count it.
// Usage: node cfg_scan.js <distDir> <port> <demoFile> [lang]   (e.g. node dev-tools/eu-tools/cfg_scan.js dist 3487 dev-tools/demo_data_en.json en)
const http = require('http'), fs = require('fs'), path = require('path');
const EU = __dirname;
let chromium; try { ({ chromium } = require(EU + '/node_modules/playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const [dirArg, port = 3487, demoArg, lang = 'en'] = process.argv.slice(2);
const dir = path.resolve(dirArg);
const NM = path.join(EU, 'node_modules');
const CDN = {
  'Chart.js/4.4.1/chart.umd.min.js': 'chart.js/dist/chart.umd.js',
  'chartjs-plugin-annotation.min.js': 'chartjs-plugin-annotation/dist/chartjs-plugin-annotation.min.js',
  'FileSaver.min.js': 'file-saver/dist/FileSaver.min.js',
  'docx@8.5.0/build/index.umd.js': 'docx/build/index.umd.js',
  'xlsx.full.min.js': 'xlsx/dist/xlsx.full.min.js',
};
const DEMO = path.resolve(demoArg);
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html';
  const p = path.join(dir, u);
  if (!p.startsWith(path.resolve(dir)) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html;charset=utf-8' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
  let body = fs.readFileSync(p);
  if (p.endsWith('.html')) body = body.toString('utf8').replace(/ integrity="[^"]+"/g, '');
  r.end(body);
}).listen(+port);
const RO = /[ăâîșşțţĂÂÎȘŞȚŢ]|\b(si|sau|pentru|sectie|sectia|sectii|din|care|este|sunt|fara|cu|la|pe|nu|anul|luna|datele|raport|raportare|cazuri|numar|total|valoare|adauga|sterge|salveaza|denumire|tip|nume|cod|obligatoriu|activ|personal|medic|asistent|igiena|mainilor|maini|dezinfectie|curatenie|deseuri|probe|proba|instruire|sectiei|pacient|pacienti|zile|luni|ani|conform|neconform|limba|format|fisier|locatie|atasamente|configurare|dispozitiv|dispozitive|suprafete|suprafata|factori|risc|comorbiditati|punct|puncte|dotare|rotatie|biocide|sterilizare|reprocesare|pregatire|preoperatorie|gestionare|precautiuni|izolare|supraveghere|epidemiologica|chirurgicale|educatie|formare|audit|conformitate|program|clinic|componente|baza|preparate|sterile|circuite|functionale|alimentar|spalatorie|bloc|operator|lenjerie|cabinet|ambulatoriu|chirurgie|interne|medicala|pediatrie|neonatologie|obstetrica|ginecologie|ortopedie|urgente|primiri|laborator|radiologie|farmacie|sef|sefa|infirmiera|brancardier|altul|director|manager|coordonator)\b/i;
const EN = /\b(the|and|or|for|with|this|that|from|are|is|to|of|in|on|by|not|no|all|add|delete|save|cancel|report|ward|patient|sample|date|year|month|total|rate|cases|data|file|import|export|generate|name|code|type|active|category|hospital|staff|settings|surgery|surgical|medicine|internal|unit|care|intensive|department|clinic|laboratory|pharmacy|emergency|nurse|doctor|head|other|manager|director)\b/i;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'ro-RO', timezoneId: 'Europe/Bucharest' });
  await ctx.route(/^https:\/\/(cdnjs\.cloudflare\.com|unpkg\.com|cdn\.sheetjs\.com)\//, route => {
    const u = route.request().url(); const k = Object.keys(CDN).find(k => u.endsWith(k));
    if (!k) return route.abort();
    route.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(NM, CDN[k])) });
  });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; delete window.showSaveFilePicker; } catch (e) {} window.showOpenFilePicker = undefined; window.showSaveFilePicker = undefined; });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('dialog', d => d.type() === 'prompt' ? d.accept(d.defaultValue()) : d.accept());
  await p.goto(`http://localhost:${port}/`); await p.waitForTimeout(2500);
  const fc = p.waitForEvent('filechooser');
  await p.evaluate(() => { wizSkipImport(); });
  await (await fc).setFiles(DEMO);
  await p.waitForLoadState('load'); await p.waitForTimeout(1500);
  await p.waitForFunction(() => typeof nav === 'function' && document.getElementById('app-mn') && document.getElementById('app-mn').style.display !== 'none', null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang(); }, lang); await p.waitForTimeout(800);
  await p.evaluate(() => { A.year = 2026; });
  await p.evaluate(() => nav('config')); await p.waitForTimeout(700);
  const out = {};
  // J8a2 (Fable): si fila Tara (cardul profilului de tara), care lipsea din lista
  for (const tab of ['spital', 'tara', 'dateintro', 'date', 'ai', 'pref']) {
    await p.evaluate(t => { _cfgTab = t; render(); }, tab); await p.waitForTimeout(900);
    const cards = await p.evaluate(() => {
      document.querySelectorAll('.pn-collapsed').forEach(e => e.classList.remove('pn-collapsed'));
      document.querySelectorAll('details').forEach(d => d.open = true);
      document.querySelectorAll('[style*="display:none"],[style*="display: none"]').forEach(e => { if (e.id && /^cfg-|-form$|-add/.test(e.id)) e.style.display = ''; });
      const r = {};
      document.querySelectorAll('#pc .pn').forEach((pn, i) => {
        const id = pn.id || ('pn' + i);
        // visible text + the values of inputs/selects (innerText skips them)
        let t = pn.innerText;
        pn.querySelectorAll('input[type=text],input:not([type]),textarea').forEach(e => { if (e.value) t += '\n[val] ' + e.value; if (e.placeholder) t += '\n[ph] ' + e.placeholder; });
        pn.querySelectorAll('select').forEach(s => { [...s.options].forEach(o => { t += '\n[opt] ' + o.text; }); });
        pn.querySelectorAll('[title]').forEach(e => { t += '\n[title] ' + e.getAttribute('title'); });
        pn.querySelectorAll('th').forEach(e => { t += '\n[th] ' + e.innerText; });
        r[id] = t;
      });
      return r;
    });
    out[tab] = cards;
  }
  let total = 0;
  for (const [tab, cards] of Object.entries(out)) {
    console.log('######## TAB ' + tab);
    for (const [id, t] of Object.entries(cards)) {
      const lines = [...new Set(String(t).split('\n').map(s => s.trim()).filter(s => s.length > 2 && /[a-z]/i.test(s)))];
      const ro = lines.filter(l => RO.test(l) && !(EN.test(l) && !/[ăâîșşțţ]/i.test(l) && (l.match(RO) || [''])[0].length < 3));
      total += ro.length;
      if (ro.length) { console.log('== ' + id + ' (' + ro.length + '/' + lines.length + ')'); ro.forEach(l => console.log('   ' + l.slice(0, 160))); }
    }
  }
  console.log('TOTAL', total, 'errors', errors.length, errors.slice(0, 3).join(' | '));
  await b.close(); srv.close();
})();
