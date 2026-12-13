// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// bio_click.js (refacerea vizuala, J2b; W1 aprobata de user la 02.12.2026) — pagina Biocide prin click, pe demo-ul englezesc, cu ceasul la
// 20.02.2027 (doua avize expirate in demo, unul care expira in 18 zile):
//   1. filtrele rapide pe tip: numarul de pe fiecare pastila = produsele afisate dupa click (si „All types” = tot catalogul);
//   2. lista e grupata pe tip: un rand de grup pe tip, cu numarul de produse de sub el;
//   3. „+ Movement” pe randul unui produs deschide dialogul de azi cu produsul ales si producatorul din catalog;
//   4. banda avizelor: apare (alarma, cu cele doua numere), „Show only these” lasa exact produsele ei, „Show all” le readuce, Reset la fel;
//      fara aviz expirat sau care expira, banda lipseste;
//   5. eticheta tipului e plina in ambele teme (fundalul nu e transparent, textul are >= 4,5:1).
//   J2d (corecturile lui Fable la J2b): 6. sumarul stocurilor arata toate produsele demo-ului fara derulare in cutie (F1); 7. un produs fara tip
//   are pastila „No type”, iar numerele pastilelor se aduna cu „All types” (F2); 8. campurile din cardul deschis au 32 px, 44 px sub 768 px (F3).
//   J2e (hotararea userului): 9. pe randul inchis al produsului, pastila de stare a avizului doar la expirat (alarma) si la expira curand
//   (avertisment), exact pe produsele benzii; un aviz valabil nu scrie nimic.
// Uz: node dev-tools/eu-tools/bio_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node bio_click.js <dist> <port>'); process.exit(2); }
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
  await p.evaluate(async () => { nav('biocide'); await render() }); await p.waitForTimeout(600);
  const cards = () => p.$$eval('#app-mn .bio-card', e => e.length);
  const pills = () => p.$$eval('#app-mn .bio-tp-pills .tab', e => e.map(t => ({ t: t.textContent.replace(/\d+$/, '').trim(), n: +(t.querySelector('.tab-n') || {}).textContent, act: t.classList.contains('act') })));
  const catalog = await p.evaluate(() => (CFG.biocide_products || []).length);

  // 1. filtrele rapide pe tip
  const ps = await pills();
  ok('pastila „All types” e activa si numara tot catalogul', [ps[0].act, ps[0].n], [true, catalog]);
  ok('fara filtru: cate un card pe produs din catalog', await cards(), catalog);
  for (let i = 1; i < ps.length; i++) {
    await p.click('#app-mn .bio-tp-pills .tab >> nth=' + i); await p.waitForTimeout(250);
    const now = await pills();
    ok('pastila „' + ps[i].t + '”: numarul de pe ea = produsele afisate, pastila activa', [await cards(), now[i].act], [ps[i].n, true]);
  }
  await p.click('#app-mn .bio-tp-pills .tab >> nth=0'); await p.waitForTimeout(250);

  // 2. randurile de grup
  const grp = await p.evaluate(() => { const out = []; let cur = null;
    document.querySelectorAll('#app-mn .bio-list > .pb > *').forEach(el => { if (el.classList.contains('bio-grp')) { cur = { t: el.querySelector('.bio-tp').textContent, txt: el.textContent, n: 0 }; out.push(cur) } else if (el.classList.contains('bio-card') && cur) cur.n++ });
    return out.map(g => ({ t: g.t, said: +((g.txt.match(/(\d+) products?/) || [])[1]), n: g.n })); });
  ok('un rand de grup pe tip, cu numarul de produse de sub el', grp.every(g => g.said === g.n) && grp.reduce((s, g) => s + g.n, 0) === catalog, true);
  ok('grupurile, in ordinea tipurilor', grp.map(g => g.t), ['PT1', 'PT2', 'PT4']);

  // 3. „+ Movement” pe randul produsului
  const pid = await p.evaluate(() => CFG.biocide_products.find(x => x.manufacturer).id);
  await p.click('#app-mn .bio-card[data-bio-key="' + pid + '"] .bio-ph button.bo'); await p.waitForTimeout(400);
  const dlg = await p.evaluate(pid => ({ open: document.getElementById('mov').classList.contains('sh'), prod: (document.getElementById('f-prod') || {}).value,
    mfr: (document.getElementById('f-bio-mfr') || {}).value, want: CFG.biocide_products.find(x => x.id === pid).manufacturer,
    title: (document.querySelector('#mov .mh h3, #mov h3') || {}).textContent }), pid);
  ok('„+ Movement”: dialogul de inregistrare noua, cu produsul ales si producatorul din catalog', [dlg.open, dlg.prod, dlg.mfr], [true, pid, dlg.want]);
  ok('„+ Movement” nu deschide si nu inchide cardul produsului (click oprit)', await p.evaluate(pid => !!_bioExpanded[pid], pid), false);
  await p.evaluate(() => { closeM() }); await p.waitForTimeout(200);

  // 4. banda avizelor
  const exp = await p.evaluate(() => { const o = { e: [], s: [] }; CFG.biocide_products.forEach(x => { const l = bioAvizLatest(x.avize); const st = l && l.date_expiry ? bioAvizState(l.date_expiry) : null; if (st === 'expired') o.e.push(x.id); else if (st === 'soon') o.s.push(x.id) }); return o });
  const band = () => p.evaluate(() => { const e = document.querySelector('#app-mn .bio-band'); return e ? { al: e.classList.contains('al'), t: e.querySelector('.bio-band-t').textContent, btn: e.querySelector('button').textContent } : null });
  const b0 = await band();
  // 9. J2e - pastila avizului pe randul inchis
  const rowPills = await p.evaluate(() => { const o = {}; document.querySelectorAll('#app-mn .bio-card').forEach(c => { if (c.classList.contains('open')) return;
    const b = c.querySelector('.bio-ph .bio-ph-av'); if (b) o[c.dataset.bioKey] = (b.classList.contains('bdg-r') ? 'r:' : b.classList.contains('bdg-a') ? 'a:' : '?:') + b.textContent.trim() + (b.querySelector('svg.ico') ? '+ico' : '') });
    return o });
  const wantPills = {}; exp.e.forEach(k => { wantPills[k] = 'r:Authorisation expired+ico' }); exp.s.forEach(k => { wantPills[k] = 'a:Authorisation expiring soon+ico' });
  ok('J2e: pe randul inchis, pastila avizului doar la expirat / expira curand, cu simbolul ei', Object.keys(rowPills).sort().map(k => k + '=' + rowPills[k]), Object.keys(wantPills).sort().map(k => k + '=' + wantPills[k]));
  ok('demo la 20.02.2027: avize expirate si care expira (masurat cu bioAvizState)', [exp.e.length, exp.s.length], [2, 1]);
  ok('banda: alarma, cu ambele numere', b0 && [b0.al, b0.t], [true, '2 product authorisations have expired; 1 expires within 30 days.']);
  await p.click('#app-mn .bio-band button'); await p.waitForTimeout(250);
  const shown = await p.$$eval('#app-mn .bio-card', e => e.map(x => x.dataset.bioKey).sort());
  ok('„Show only these”: exact produsele benzii', shown, exp.e.concat(exp.s).sort());
  ok('butonul devine „Show all”', (await band()).btn, 'Show all');
  await p.click('#app-mn .bio-band button'); await p.waitForTimeout(250);
  ok('„Show all” readuce tot catalogul', await cards(), catalog);
  await p.click('#app-mn .bio-band button'); await p.waitForTimeout(250);
  await p.click('#app-mn .bio-filters button'); await p.waitForTimeout(250);
  ok('Reset scoate si filtrul avizelor', [await cards(), (await band()).btn], [catalog, 'Show only these']);
  await p.evaluate(async () => { CFG.biocide_products.forEach(x => (x.avize || []).forEach(a => { a._k = a.date_expiry; a.date_expiry = '2031-01-01' })); await render() }); await p.waitForTimeout(250);
  ok('fara aviz expirat sau care expira, banda lipseste', await band(), null);
  await p.evaluate(async () => { CFG.biocide_products.forEach(x => (x.avize || []).forEach(a => { a.date_expiry = a._k; delete a._k })); await render() }); await p.waitForTimeout(250);

  // 5. eticheta tipului, plina, in ambele teme
  const lum = c => { const m = c.match(/[\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2] };
  for (const dark of [false, true]) {
    await p.evaluate(async d => { A.darkMode = d; applyDark(); await render() }, dark);
    // J8b: applyDark() nu primeste argument (citeste A.darkMode); pana la J8b proba „intunecat” rula in tema luminoasa
    ok('tema ' + (dark ? 'intunecata' : 'luminoasa') + ' aplicata', await p.evaluate(() => document.body.classList.contains('dark')), dark); await p.waitForTimeout(300);
    const tags = await p.$$eval('#app-mn .bio-grp .bio-tp', e => e.map(t => { const s = getComputedStyle(t); return { t: t.textContent, bg: s.backgroundColor, c: s.color } }));
    const bad = tags.filter(t => { if (/rgba\(0, 0, 0, 0\)|transparent/.test(t.bg)) return true; const a = lum(t.bg), c = lum(t.c); return (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05) < 4.5 }).map(t => t.t);
    ok('etichetele tipului pline, >= 4,5:1 (' + (dark ? 'intunecat' : 'luminos') + ')', [tags.length > 0, bad], [true, []]);
  }
  await p.evaluate(async () => { A.darkMode = false; applyDark(); await render() }); await p.waitForTimeout(250);
  // 6. F1 - sumarul stocurilor, deschis: toate randurile se vad fara derulare in cutie
  const sb = await p.evaluate(async () => { _bioSumarOpen = true; await render(); const b = document.querySelector('#app-mn .bio-sum-box');
    return { fits: b.scrollHeight <= b.clientHeight + 1, rows: b.querySelectorAll('tbody tr').length, h: b.scrollHeight } });
  ok('F1: sumarul stocurilor, toate produsele fara derulare (' + sb.h + ' px)', [sb.fits, sb.rows], [true, catalog]);
  // 7. F2 - un produs fara tip: pastila „No type”, numerele se aduna
  await p.evaluate(async () => { const x = CFG.biocide_products[CFG.biocide_products.length - 1]; x._tpk = x.product_type; x.product_type = ''; await render() }); await p.waitForTimeout(250);
  const ps2 = await pills();
  ok('F2: pastila „No type” cu 1 produs; suma pastilelor = All types', [ps2[ps2.length - 1].t, ps2[ps2.length - 1].n, ps2.slice(1).reduce((a, x) => a + x.n, 0)], ['No type', 1, ps2[0].n]);
  await p.click('#app-mn .bio-tp-pills .tab >> nth=' + (ps2.length - 1)); await p.waitForTimeout(250);
  ok('F2: „No type” arata produsul fara tip, sub randul „No product type”', [await cards(), await p.$eval('#app-mn .bio-grp', e => /No product type/.test(e.textContent))], [1, true]);
  await p.evaluate(async () => { const x = CFG.biocide_products[CFG.biocide_products.length - 1]; x.product_type = x._tpk; delete x._tpk; _bioFilters.tp = ''; await render() }); await p.waitForTimeout(250);
  // 8. F3 - inaltimea campurilor din cardul deschis
  const inH = async () => p.evaluate(async () => { bioExpandAll(); await render(); document.querySelectorAll('#app-mn .bio-card details').forEach(d => d.open = true);
    return [...new Set([...document.querySelectorAll('#app-mn .bio-in')].map(e => Math.round(e.getBoundingClientRect().height)))] });
  ok('F3: campurile din cardul deschis, 32 px', await inH(), [32]);
  await p.setViewportSize({ width: 700, height: 900 }); await p.waitForTimeout(300);
  ok('F3: sub 768 px, 44 px', await inH(), [44]);
  await p.setViewportSize({ width: 1400, height: 900 });
  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
