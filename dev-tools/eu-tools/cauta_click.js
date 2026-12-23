// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// cauta_click.js (1.3) — cautarea rapida din bara de sus, din tastatura si prin click, pe demo-ul englezesc:
//   Ctrl+K deschide campul, Escape il inchide, peste un dialog deschis nu se deschide; numarul de pe fiecare rand (cazurile unei sectii, ale unui
//   germen, probele unei sectii) = randurile listei pe care o deschide; sectia, setarea, sectiunea paginii Securitate, proba si formularul nou se
//   deschid; cardurile nesalvate din Configurare se intreaba o singura data, iar „Cancel” lasa totul pe loc (anul, filtrele); baza nu se schimba;
//   bara nu creste si pagina nu deruleaza lateral de la 1920 la 390 px.
// Uz: node dev-tools/eu-tools/cauta_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
const path = require('path'), boot = require('./sync2/boot.js');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node cauta_click.js <dist> <port>'); process.exit(2); }
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want), pass = g === w; if (!pass) fail++; console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
(async () => {
  const A = await boot(path.resolve(dist), port, path.join(__dirname, '..', 'demo_data_en.json')), p = A.p;
  let accept = true; const asked = []; p.removeAllListeners('dialog'); p.on('dialog', d => { asked.push(d.type()); accept ? d.accept() : d.dismiss(); });
  await p.setViewportSize({ width: 1500, height: 860 });
  await p.evaluate(() => { CFG.lang = 'en'; A.year = 2026; _cfgRefresh(); updateLangUI(); nav('dashboard') }); await p.waitForTimeout(700);
  const stamp = () => p.evaluate(async () => { const o = {}; for (const s of ['iaam', 'autocontrol', 'outbreaks', 'documents', 'atp', 'trainings', 'aes_events']) { const a = await gaAll(s); o[s] = [a.length, a.map(r => r._modifiedAt || '').sort().pop() || ''] } return o });
  const before = await stamp();
  const isOpen = () => p.evaluate(() => document.getElementById('cq').classList.contains('open'));
  const type = async q => { await p.keyboard.press('Control+k'); await p.waitForTimeout(150); await p.keyboard.type(q); await p.waitForTimeout(120); return p.$$eval('#cq-list .cq-i', L => L.map(e => [e.querySelector('.cq-t').textContent, e.querySelector('.cq-s').textContent])); };
  const pick = async i => { for (let k = 0; k < i; k++) await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(800); };
  const closeDlg = async () => { await p.evaluate(() => closeM()); await p.waitForTimeout(150); };

  await p.keyboard.press('Control+k'); const o1 = await isOpen(); await p.keyboard.press('Escape');
  ok('Ctrl+K deschide, Escape inchide', [o1, await isOpen()], [true, false]);
  // Tab / Shift+Tab trec prin camp fara sa-l deschida si fara sa se intoarca in el
  await p.focus('#cq-in'); const o2 = await isOpen(); await p.keyboard.press('Shift+Tab'); const f1 = await p.evaluate(() => document.activeElement.id);
  await p.keyboard.press('Control+k'); await p.waitForTimeout(150); await p.keyboard.press('Shift+Tab'); const f2 = await p.evaluate(() => document.activeElement.id);
  await p.focus('#cq-in'); await p.keyboard.press('Tab'); const f3 = await p.evaluate(() => document.activeElement.id);
  ok('Tab / Shift+Tab ies din camp, inchis sau deschis', [o2, f1 !== 'cq-in', f2 !== 'cq-in', f3 !== 'cq-in', await isOpen()], [false, true, true, true, false]);
  await p.focus('#cq-in'); await p.keyboard.type('n'); await p.waitForTimeout(150); await p.keyboard.type('e'); const v = await p.evaluate(() => [document.getElementById('cq-in').value, _cqItems.length > 1]); await p.keyboard.press('Escape');
  ok('scrisul deschide lista si pastreaza literele', v, ['ne', true]);
  // numarul de pe rand = lista deschisa: fiecare sectie cu cazuri sau probe, fiecare germen
  const secs = await p.evaluate(() => CFG.sections.map(s => _secDisplayName(s)));
  const bad = []; let nI = 0, nP = 0;
  for (const s of secs.slice(0, 10)) for (const kind of ['HAI cases', 'microbiological samples']) {
    const L = await type(s), i = L.findIndex(x => x[0] === s + ': ' + kind); if (i < 0) { await p.keyboard.press('Escape'); continue; }
    await pick(i); const n = +L[i][1].match(/^\d+/)[0];
    const got = await p.evaluate(k => k === 'HAI cases' ? [document.querySelectorAll('#app-mn .iaam-dt tbody tr').length, +document.querySelector('#app-mn .iaam-pg .tab-n').textContent] : (() => { const m = document.querySelector('#pc').innerText.match(/Sample list\s+(\d+)/); return [m ? +m[1] : null] })(), kind);
    if (kind === 'HAI cases') { nI++; if (got[1] !== n) bad.push([s, kind, n, got]); } else { nP++; if (got[0] !== n) bad.push([s, kind, n, got]); }
  }
  ok('sectiile (' + nI + ' liste de cazuri, ' + nP + ' de probe): numarul de pe rand = lista deschisa', [bad, nI > 3, nP > 3], [[], true, true]);
  const germs = await p.evaluate(async () => [...new Set((await ga('iaam')).flatMap(_cqGerms))].sort()), badG = [];
  for (const g of germs) { const L = await type(g), i = L.findIndex(x => x[0] === g); await pick(i); const m = L[i][1].match(/^(\d+) .*, (\d+)$/);
    const got = await p.evaluate(() => [+document.querySelector('#app-mn .iaam-pg .tab-n').textContent, A.year]); if (got[0] !== +m[1] || got[1] !== +m[2]) badG.push([g, m.slice(1), got]); await p.evaluate(() => { A.year = 2026 }); }
  ok('germenii (' + germs.length + '): numarul si anul de pe rand = lista deschisa', badG, []);

  await p.evaluate(() => nav('dashboard')); await type(secs[0]); await pick(0);
  ok('sectia deschide pagina ei', await p.evaluate(() => [A.page, CFG.dash_view, CFG.dash_sec === CFG.sections[0].id]), ['dashboard', 'sectie', true]);
  await type('restore'); await pick(0); ok('„restore” duce la cardul de backup', await p.evaluate(() => [A.page, !!document.querySelector('#cfg-bkp')]), ['config', true]);
  // carduri nesalvate
  await p.evaluate(() => { document.getElementById('cfg-bkp').classList.add('cfg-dirty') }); accept = false; asked.length = 0;
  const f0 = await p.evaluate(() => JSON.stringify([_iaamFilters, A.year])); await type(germs[0]); await pick(0);
  ok('card nesalvat, „Cancel”: o singura intrebare, pagina, anul si filtrele raman', [asked.length, await p.evaluate(() => A.page), await p.evaluate(() => JSON.stringify([_iaamFilters, A.year]) ) === f0], [1, 'config', true]);
  accept = true; asked.length = 0; await type(germs[0]); await pick(0); ok('card nesalvat, „OK”: o singura intrebare, lista se deschide', [asked.length, await p.evaluate(() => A.page)], [1, 'iaam']);
  await type('deletion'); await pick(0); ok('sectiunea paginii Securitate', await p.evaluate(() => A.page), 'securitate');
  for (const q of ['new hai', 'new micro', 'new atp', 'new outbreak', 'new staff', 'new document', 'new exposure']) {
    await type(q); await pick(0); const op = await p.evaluate(() => document.getElementById('mov').classList.contains('sh'));
    await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('Control+k'); await p.waitForTimeout(100);
    ok('„' + q + '” deschide formularul; peste el cautarea nu se deschide', [op, await isOpen()], [true, false]); await closeDlg();
  }
  const reg = await p.evaluate(async () => (await ga('autocontrol')).find(r => r.year === 2026 && /\d{2}/.test(r.reg_number || '')).reg_number);
  const LR = await type(reg); await pick(0); ok('numarul unei probe deschide proba', [LR[0][0].startsWith('Sample no. ' + reg), await p.evaluate(() => document.getElementById('mov').classList.contains('sh'))], [true, true]); await closeDlg();
  const fo = await p.evaluate(async () => { const f = (await ga('outbreaks')).find(r => r.year === 2025 && r.name); A.year = 2026; return f && f.name });
  if (fo) { const L = await type(fo), i = L.findIndex(x => x[0] === fo); await pick(i); ok('focarul din alt an: anul din bara trece pe al lui', await p.evaluate(() => [A.year, document.getElementById('mov').classList.contains('sh')]), [2025, true]); await closeDlg(); await p.evaluate(() => { _cqYear(2026) }); }
  await type('hand hygiene'); await p.keyboard.press('End'); const last = await p.$$eval('#cq-list .cq-i', L => L.length); await p.evaluate(i => document.querySelectorAll('#cq-list .cq-i')[i].click(), last - 1); await p.waitForTimeout(600);
  ok('ultimul rand cauta in manual (click)', await p.evaluate(() => [A.page, document.getElementById('man-q').value]), ['manual', 'hand hygiene']);
  ok('nimic scris in baza', await stamp(), before);
  const wide = []; for (const w of [1920, 1500, 1280, 1024, 700, 390]) { await p.setViewportSize({ width: w, height: 800 }); await p.evaluate(() => nav('dashboard')); await p.waitForTimeout(350);
    // fara cautare: campul ascuns si liniile dintre butoane la loc (cq-tight le ascunde ca sa incapa lupa)
    const g = await p.evaluate(() => { const tb = document.querySelector('.tb'), h = tb.offsetHeight, c = document.getElementById('cq'), k = tb.className; c.style.display = 'none'; tb.className = 'tb'; const h0 = tb.offsetHeight; c.style.display = ''; tb.className = k; return [h - h0, document.documentElement.scrollWidth - innerWidth] }); if (g[0] > 0 || g[1] > 0) wide.push([w, g]); }
  ok('bara nu creste, pagina nu deruleaza lateral (1920-390 px)', wide, []);
  ok('nicio eroare de pagina', A.errors, []);
  await A.close(); console.log(fail ? fail + ' PICATE' : 'cauta_click: tot OK'); process.exit(fail ? 1 : 0);
})();
