// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// tabele_click.js (1.4) — tabelele mari, prin click, pe demo-ul romanesc (interfata in romana, apoi in engleza):
//   Antibiograma: pastilele Gram, numarul de pe pastila = randurile; fiecare antibiotic din antet sta exact deasupra coloanei lui; casutele spun
//     aceleasi cifre ca matricea calculata; mouse-ul marcheaza randul si antibioticul si scrie fraza casutei.
//   Lista IAAM: luna pe fiecare rand; meniul „Coloane” ramane deschis si cu focusul pe bifa; alegerea trece peste o reincarcare; cu cinci coloane in
//     plus pagina nu iese din ecran; sortarea dupa o coloana scoasa revine pe luna.
//   Consum: pastilele; numarul de pe pastila = randurile; „Schimbare” = diferenta celor doua coloane de pe rand; TOTAL doar pe „Toate”.
//   Antetul lipit: la jumatatea fiecarui tabel lung antetul e sub bara de sus, pe ecran; pagina nu se deruleaza lateral la 1366 si 390 px.
// Uz: node dev-tools/eu-tools/tabele_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node tabele_click.js <dist> <port>'); process.exit(2); }
const DEMO = path.join(__dirname, '..', 'demo_data.json'), dir = path.resolve(dist);
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(+port);
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); const pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 }, locale: 'ro-RO', timezoneId: 'Europe/Bucharest' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; delete window.showSaveFilePicker } catch (e) {} window.showOpenFilePicker = undefined; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://localhost:' + port + '/'); await p.waitForTimeout(2000);
  const fc = p.waitForEvent('filechooser'); await p.evaluate(() => { wizSkipImport() }); await (await fc).setFiles(DEMO);
  await p.waitForLoadState('load'); await p.waitForTimeout(5000);
  const go = async page => { await p.evaluate(async g => { A.year = 2026; nav(g); await render() }, page); await p.waitForTimeout(600); };
  const pills = sel => p.$$eval(sel + ' .tab', ts => ts.map(t => ({ t: t.textContent.replace(/\d+$/, '').trim(), n: +t.querySelector('.tab-n').textContent })));
  for (const lang of ['ro', 'en']) {
    const E = lang === 'en';
    await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang(); A.year = 2026; _abgGramSel = 'neg' }, lang); await p.waitForTimeout(700);
    console.log('\n── ' + lang.toUpperCase() + ' ──');
    // ── Antibiograma ──
    await go('antibiograma');
    const P = await pills('.abg-bar'), N = [];
    ok('antibiograma: pastilele, si se deschide pe Gram-negativi', [P.map(x => x.t), await p.$eval('.abg-bar .tab.act', t => t.textContent.replace(/\d+$/, ''))],
      E ? [['Gram-negative', 'Gram-positive', 'All'], 'Gram-negative'] : [['Gram-negativi', 'Gram-pozitivi', 'Toti'], 'Gram-negativi']);
    ok('antibiograma: Gram-negativi + Gram-pozitivi = Toti', P[0].n + P[1].n, P[2].n);
    for (let i = 0; i < P.length; i++) {
      await p.click('.abg-bar .tab >> nth=' + i); await p.waitForTimeout(200);
      const r = await p.evaluate(() => { const T = document.querySelector('.abg-matrix'), R = [...T.tBodies[0].rows], K = abgPick(_abgMx, _abgGramSel), bad = [];
        [...T.tHead.querySelectorAll('[data-c]')].forEach(h => { const k = +h.dataset.c, a = h.getBoundingClientRect(), c = R[0].cells[k + 2].getBoundingClientRect();
          if (Math.abs(a.left - c.left) > 1 || Math.abs(a.right - c.right) > 1) bad.push(['pozitie', k]); if (h.title.indexOf(_abgMx.atbCols[K.cols[k]].name + ' (') !== 0) bad.push(['nume', k]);
          const v = h.querySelector('.abg-v'); if (v.scrollHeight > h.clientHeight + 1 || v.scrollWidth > h.clientWidth + 1) bad.push(['iese din antet', h.title]) });
        R.forEach((tr, j) => K.cols.forEach((ci, k) => { const a = K.rows[j].atbs[ci], w = a.tested ? a.pctS + (a.tested < 10 ? '*' : '') : ''; if (tr.cells[k + 2].textContent !== w) bad.push(['cifra', j, k]) }));
        return { rows: R.length, cols: K.cols.length, heads: T.tHead.querySelectorAll('[data-c]').length, bad, fam: [...T.tHead.querySelectorAll('.abg-fam')].map(x => x.textContent) } });
      N.push(r.rows); ok('antibiograma, ' + P[i].t + ': ' + r.cols + ' antibiotice, fiecare deasupra coloanei lui, cifrele matricei, „' + r.fam.join() + '”', [r.rows, r.heads === r.cols, r.bad, r.fam], [P[i].n, true, [], [E ? 'Beta-lactams' : 'Beta-lactamice']]);
    }
    await p.click('.abg-bar .tab >> nth=0'); await p.waitForTimeout(200);
    await p.$eval('.abg-bar', e => scrollTo(0, e.getBoundingClientRect().top + scrollY - 90)); await p.waitForTimeout(150);
    await p.hover('.abg-matrix td.abg-s >> nth=2'); await p.waitForTimeout(100);
    ok('antibiograma: mouse-ul marcheaza un rand, un antibiotic si scrie fraza', await p.evaluate(() => { const c = document.querySelector('.abg-matrix .hvc'); return [document.querySelectorAll('.abg-matrix tr.hv').length, document.querySelectorAll('.abg-matrix thead .hv').length, !!c && document.getElementById('abg-cap').textContent === c.title] }), [1, 1, true]);
    await p.mouse.move(2, 2); await p.waitForTimeout(100);
    ok('antibiograma: fara mouse, nimic marcat', await p.evaluate(() => [document.querySelectorAll('.abg-matrix .hv,.abg-matrix .hvc').length, document.getElementById('abg-cap').textContent]), [0, '']);
    // ── Lista IAAM ──
    await go('iaam');
    const heads = () => p.$$eval('.iaam-dt thead th', t => t.map(x => x.textContent.replace(/\s*[▲▼]$/, '')));
    const usual = E ? ['Month', 'Reg. No.', 'Ward / Category', 'Pathogen', 'Patient', 'Completion', 'Actions'] : ['Luna', 'Nr. Inreg.', 'Sectie / Categorie', 'Germen', 'Pacient', 'Completare', 'Actiuni'];
    ok('IAAM: coloanele obisnuite; luna pe fiecare rand', [await heads(), await p.$$eval('.iaam-dt .iaam-mo', t => t.every(x => x.textContent.trim().length > 1))], [usual, true]);
    await p.$eval('#iaam-cols', e => scrollTo(0, e.getBoundingClientRect().top + scrollY - 100)); await p.waitForTimeout(200);
    await p.click('#iaam-cols>summary');
    for (const k of ['attribution', 'doctor', 'adm', 'conf', 'cls']) { await p.click('#iaam-col-' + k); await p.waitForTimeout(350); }
    ok('IAAM: dupa cinci bife, meniul e deschis, focusul pe ultima bifa, toate coloanele in tabel', await p.evaluate(() => [document.getElementById('iaam-cols').open, document.activeElement.id, document.querySelectorAll('.iaam-dt thead th').length]), [true, 'iaam-col-cls', 12]);
    ok('IAAM: cu toate coloanele pagina nu iese din ecran', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    if (!E) { await p.reload(); await p.waitForTimeout(2500); await go('iaam'); ok('IAAM: alegerea ramane dupa reincarcare', (await heads()).length, 12); }
    await p.evaluate(async () => { await toggleIaamSort('doctor') }); await p.waitForTimeout(300);
    const doc = await p.$$eval('.iaam-dt tbody tr', t => t.map(r => r.cells[6].textContent.toLowerCase())); ok('IAAM: sortata dupa medic', doc.every((x, i) => !i || doc[i - 1] <= x), true);
    await p.evaluate(async () => { await iaamColToggle('doctor', false) }); await p.waitForTimeout(300);
    ok('IAAM: coloana sortata, scoasa: lista revine pe luna', await p.evaluate(() => _iaamSort.col), 'month');
    await p.$eval('#iaam-cols', e => scrollTo(0, e.getBoundingClientRect().top + scrollY - 100)); await p.waitForTimeout(150); await p.$eval('#iaam-cols', e => { e.open = true }); await p.waitForTimeout(100); await p.click('#iaam-cols .mdd-f button'); await p.waitForTimeout(400);
    ok('IAAM: „coloanele obisnuite” le pune la loc', [await heads(), await p.evaluate(() => 'iaam_cols' in CFG)], [usual, false]);
    const st = await p.evaluate(() => ga('iaam').then(a => a.filter(r => r.year === A.year && r.completion < 100).length));
    await p.evaluate(async () => { await _iaamSetF('compl', 'incomplete') }); await p.waitForTimeout(300);
    ok('IAAM: fiecare caz incomplet spune ce lipseste', [await p.$$eval('.iaam-dt tbody tr', t => t.length), await p.$$eval('.iaam-miss,.iaam-opt', t => t.length)], [st, st]);
    await p.evaluate(async () => { await _iaamSetF('compl', '') });
    // ── Consum ──
    await go('consum_atb');
    const D = await pills('.ddd-pills');
    ok('consum: pastilele', D.map(x => x.t), E ? ['All', 'Watch', 'Reserve', 'Watch and Reserve, rising'] : ['Toate', 'Watch', 'Reserve', 'Watch si Reserve in crestere']);
    for (let i = 0; i < D.length; i++) {
      await p.click('.ddd-pills .tab >> nth=' + i); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const num = s => +s.replace(/[▲ \u00a0]/g, '').replace('−', '-').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'), R = [...document.querySelectorAll('.ddd-dt tbody tr')], B = R.filter(x => !x.classList.contains('ddd-total'));
        return { n: B.length, tot: R.length - B.length, warn: B.filter(x => x.classList.contains('row-warn')).length, bad: R.filter(x => { const c = [...x.cells].slice(-3).map(y => y.textContent.trim()); if (c[2] === '—') return false; return Math.abs(num(c[0]) - (c[1] === '—' ? 0 : num(c[1])) - num(c[2])) > 0.0051 }).map(x => x.textContent) } });
      ok('consum, ' + D[i].t + ': randurile, „Schimbare” = diferenta, TOTAL doar pe toate, marcate', [r.n, r.bad, r.tot, i === 3 ? r.warn === r.n : r.warn <= D[3].n], [D[i].n, [], i ? 0 : 1, true]);
    }
    await p.click('.ddd-pills .tab >> nth=0'); await p.waitForTimeout(400);
    // nota cu ce nu se mai foloseste spune perioada aleasa, nu „anul acesta”
    if (!E) { await p.selectOption('#ddd-per', 'T1').catch(() => {}); await p.evaluate(async () => { const s = [...document.querySelectorAll('#app-mn select')].find(x => [...x.options].some(o => o.value === 'T1')); s.value = 'T1'; s.dispatchEvent(new Event('change', { bubbles: true })) }); await p.waitForTimeout(700);
      const n = (await p.$eval('#app-mn', e => e.innerText)).match(/Folosite in [^:]*:/); ok('consum pe T1: nota numeste lunile alese in amandoi anii', n && n[0], 'Folosite in ian–mar 2025, nu si in ian–mar 2026:');
      await p.evaluate(async () => { const s = [...document.querySelectorAll('#app-mn select')].find(x => [...x.options].some(o => o.value === 'T1')); s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })) }); await p.waitForTimeout(500); }
    // ── Meniul „Coloane” incape pe orice ecran: fiecare bifa se vede sau se ajunge la ea deruland lista ──
    { const bad = [];
      for (const [w, h] of [[1366, 768], [1280, 600], [390, 664]]) for (const f of [0.5, 0.9]) {
        await p.setViewportSize({ width: w, height: h }); await go('iaam');
        await p.$eval('#iaam-cols>summary', (e, f) => scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight * f), f); await p.waitForTimeout(300);
        await p.click('#iaam-cols>summary'); await p.waitForTimeout(150);
        const r = await p.evaluate(async () => { const L = document.querySelector('#iaam-cols .mdd-list'), b = L.getBoundingClientRect(), out = [], t = document.querySelector('.tb').offsetHeight; if (b.top < t || b.bottom > innerHeight) out.push('lista iese din ecran ' + b.top + '-' + b.bottom);
          for (const x of L.querySelectorAll('.mdd-ck')) { x.scrollIntoView({ block: 'nearest' }); await new Promise(f => setTimeout(f, 20)); const q = x.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!e || !x.contains(e)) out.push(x.textContent.trim()) }
          if (!document.getElementById('iaam-cols').open) out.push('inchis'); return out });
        // dupa o bifa, din orice pozitie: meniul ramane deschis, cu focusul pe ea, iar pagina nu sare
        const y0 = await p.evaluate(() => scrollY); await p.evaluate(() => document.getElementById('iaam-col-cls').click()); await p.waitForTimeout(500);
        const s = await p.evaluate(() => [document.getElementById('iaam-cols').open, document.activeElement.id, scrollY]); if (!s[0] || s[1] !== 'iaam-col-cls' || Math.abs(s[2] - y0) > 2) r.push('dupa bifa', s, y0);
        await p.evaluate(async () => { await iaamColReset() });
        if (r.length) bad.push([w, h, f, r]); await p.keyboard.press('Escape');
      }
      ok('meniul „Coloane” intreg la indemana si deschis dupa o bifa (1366x768, 1280x600, 390x664)', bad, []); }
    // ── Fereastra latita (tableta rotita): tabelele se masoara din nou dupa animatia meniului ──
    { const bad = [];
      for (const g of ['iaam', 'consum_atb', 'aes']) { await p.setViewportSize({ width: 768, height: 1024 }); await go(g); await p.setViewportSize({ width: 1024, height: 768 }); await p.waitForTimeout(900);
        const r = await p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll('#app-mn .dtx-novf .dt')].filter(t => t.offsetWidth > t.parentElement.clientWidth + 1).length]); if (r[0] > 0 || r[1]) bad.push([g, r]) }
      ok('de la 768 la 1024 px: niciun tabel taiat, nicio derulare laterala', bad, []); }
    // ── Marginea din dreapta: un tabel putin mai lat decat locul lui se deruleaza, nu se taie (1.4) ──
    { const bad = [];
      for (const w of [1002, 1072, 1114, 1184, 1280, 1366]) { await p.setViewportSize({ width: w, height: 800 });
        for (const [g, a] of [['iaam', ''], ['audituri', ''], ['instruire', ''], ['documente', ''], ['autocontrol', "setAutoTab('risc')"]]) { await go(g); if (a) { await p.evaluate(async x => { await eval(x) }, a); await p.waitForTimeout(300); }
          const r = await p.evaluate(() => [...document.querySelectorAll('#app-mn .dtx-novf > .dt')].map(t => { const b = t.parentElement, c = getComputedStyle(b); return Math.round(t.getBoundingClientRect().right - b.getBoundingClientRect().right + parseFloat(c.paddingRight) + parseFloat(c.borderRightWidth)) }).filter(x => x > 1)); if (r.length) bad.push([w, g, r]) } }
      await p.setViewportSize({ width: 1366, height: 800 }); ok('marginea din dreapta: niciun tabel taiat intre 1002 si 1366 px', bad, []); }
    // ── Antetul lipit ──
    for (const w of [1366, 390]) {
      await p.setViewportSize({ width: w, height: 800 }); const out = [];
      for (const [g, a] of [['antibiograma', "abgGramPick('')"], ['iaam', ''], ['consum_atb', ''], ['audituri', ''], ['autocontrol', "setAutoTab('risc')"], ['instruire', '']]) {
        await go(g); if (a) { await p.evaluate(async x => { await eval(x) }, a); await p.waitForTimeout(500); }
        const r = await p.evaluate(async () => { const T = [...document.querySelectorAll('#app-mn .dt,#app-mn .abg-matrix')].filter(t => t.offsetHeight > innerHeight).sort((x, y) => y.offsetHeight - x.offsetHeight)[0], side = document.documentElement.scrollWidth <= innerWidth; if (!T) return ['fara tabel lung', side];
          const top = T.getBoundingClientRect().top + scrollY; scrollTo(0, top + T.offsetHeight / 2 - innerHeight / 2); await new Promise(f => setTimeout(f, 250));
          const box = T.closest('.dt-box'); if (box) box.scrollTop = box.scrollHeight / 2; await new Promise(f => setTimeout(f, 100));
          const h = T.tHead.querySelector('th').getBoundingClientRect(); return [h.bottom > 0 && h.top < innerHeight / 2 && h.bottom < innerHeight, side] });
        out.push([g, r]);
      }
      if (w > 600) ok('antetul ramane pe ecran la jumatatea tabelelor lungi, ' + w + ' px', out.filter(x => x[1][0] !== true || !x[1][1]).map(x => x[0] + ': ' + x[1].join()), []);
      else ok('pagina nu se deruleaza lateral la ' + w + ' px', out.filter(x => !x[1][1]).map(x => x[0]), []);
    }
    await p.setViewportSize({ width: 1366, height: 800 });
  }
  ok('fara erori de pagina', errs, []);
  await b.close(); srv.close(); console.log('\n' + (fail ? fail + ' FAIL' : 'toate OK')); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
