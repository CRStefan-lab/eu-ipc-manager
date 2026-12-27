// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// cfg_toggle_click.js (refacerea vizuala, J8a2) — comutarile din Configurare pe care le face codul prin .style.*, prin click real.
// Dupa mutarea stilurilor pe clase (corectura 3 a lui Fable), elementele comutate isi pastreaza proprietatea pe element; unealta arata ca fiecare
// comutare mai merge:
//   1. grupele de aplicabilitate a probelor (Introducere date): click pe antetul grupei ascunde randurile ei (style.display='none') si sageata
//      devine ►; al doilea click le arata din nou (style.display='') si sageata ▼;
//   2. formularul categoriei IPC: butonul „+ ...” il arata (display block), „Cancel / Anuleaza” il ascunde;
//   3. resetul complet (Fisiere si backup): ascuns la deschidere; Ctrl + click pe titlul cardului „Delete Data / Sterge date” il arata;
//   4. grupele si sagetile din Introducere date: antetele de grupa create din cod exista (asezate: flex, margine de sus 22 px, chenarul din stanga de 4 px); titlul unui card pliat are cursor pointer si
//      sageata; click pe titlu deschide cardul (corpul vizibil, sageata rotita 90°), al doilea click il inchide;
//   5. formularul AI: alegerea unui furnizor scrie campurile (cheie, model), alegerea golului le sterge.
// Iese cu 1 daca pica ceva. Uz: node dev-tools/eu-tools/cfg_toggle_click.js <dist> <port> [demo.json] [ro|en]
'use strict';
const path = require('path');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const [dist, port, demo, lang] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node cfg_toggle_click.js <dist> <port> [demo.json] [ro|en]'); process.exit(2); }
let fail = 0, pass = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  OK  ' + name); } else { fail++; console.log('FAIL  ' + name + '  ->  ' + g + '   (asteptat: ' + w + ')'); } };
(async () => {
  const A = await boot(dist, +port, demo || path.join(__dirname, '..', 'demo_data_en.json')); const p = A.p;
  try {
    await p.setViewportSize({ width: 1366, height: 900 });
    if (lang) await p.evaluate(l => { if (CFG.lang !== l) { CFG.lang = l; updateMO(); updateLangUI(); } }, lang);
    // un click care nu se poate face (element ascuns) e o verificare picata, nu o oprire a uneltei
    const clk = async (sel, o) => { try { await p.click(sel, Object.assign({ timeout: 2500 }, o || {})); return true; } catch (e) { ok('click posibil pe ' + sel, false, true); return false; } };
    const tab = async t => { await p.evaluate(async t => { if (A.page !== 'config') nav('config'); await new Promise(r => setTimeout(r, 300)); _cfgTab = t; await render(); }, t); await p.waitForTimeout(700); };
    const vis = sel => p.evaluate(s => [...document.querySelectorAll(s)].map(e => !!e.getClientRects().length && getComputedStyle(e).display !== 'none'), sel);
    // 1. grupele de aplicabilitate
    await tab('dateintro');
    await p.evaluate(() => document.querySelectorAll('#app-mn .pn-collapsed').forEach(e => e.classList.remove('pn-collapsed')));
    const grps = await p.evaluate(() => [...document.querySelectorAll('#app-mn .cfg-pa-hdr')].map(h => h.getAttribute('data-grp')));
    ok('1. exista grupe de aplicabilitate a probelor', grps.length > 0, true);
    for (const g of grps.slice(0, 3)) {
      const rows = '#app-mn .cfg-pa-grp-' + g, hdr = '#app-mn .cfg-pa-hdr[data-grp="' + g + '"]';
      const r0 = await vis(rows);
      await clk(hdr); await p.waitForTimeout(200);
      const r1 = await vis(rows), a1 = await p.$eval(hdr + ' .cfg-pa-arrow', e => e.textContent);
      await clk(hdr); await p.waitForTimeout(200);
      const r2 = await vis(rows), a2 = await p.$eval(hdr + ' .cfg-pa-arrow', e => e.textContent);
      ok('1. grupa ' + g + ' (' + r0.length + ' randuri): deschisa -> click ascunde (►) -> click arata (▼)',
        [r0.length > 0 && r0.every(Boolean), r1.every(x => !x), a1, r2.every(Boolean), a2], [true, true, '►', true, '▼']);
    }
    // 2. formularul categoriei IPC
    const f0 = await vis('#ipc-cat-add-form');
    await clk('#app-mn #cfg-ipc button[onclick*="showAddIpcCat"]'); await p.waitForTimeout(500);
    const f1 = await vis('#ipc-cat-add-form');
    await clk('#ipc-cat-add-form button[onclick*="ipc-cat-add-form"]'); await p.waitForTimeout(200);
    const f2 = await vis('#ipc-cat-add-form');
    ok('2. formularul categoriei IPC: ascuns -> „+” il arata -> Anuleaza il ascunde', [f0, f1, f2], [[false], [true], [false]]);
    // 4. grupele si sagetile din Introducere date (dupa o redesenare curata, cu pliatul aplicat de _setupCfgIntroCollapse)
    await tab('dateintro'); await p.waitForTimeout(300);
    const g4 = await p.evaluate(() => {
      const pn = [...document.querySelectorAll('#app-mn .pn.pn-collapsed[id^="cfg-"]')][0]; if (!pn) return null;
      const h3 = pn.querySelector(':scope > .ph > h3'), chev = h3 && h3.querySelector('.pn-chev');
      const grpHdrs = [...document.querySelectorAll('#app-mn .cfg-grp-hdr')].filter(h => { const c = getComputedStyle(h); return c.display === 'flex' && c.marginTop === '22px' && c.borderLeftWidth === '4px'; }).length;   // D5b: asezarea e pe clasa .cfg-grphdr, nu in cssText
      return { id: pn.id, cursor: h3 ? getComputedStyle(h3).cursor : null, chev: !!chev, grpHdrs };
    });
    ok('4. antetele de grupa create din cod exista; un card pliat are titlul cu cursor pointer si sageata', g4 && [g4.grpHdrs > 0, g4.cursor, g4.chev], [true, 'pointer', true]);
    if (g4) {
      const st = () => p.evaluate(id => { const pn = document.getElementById(id), pb = pn.querySelector(':scope > .pb'), ch = pn.querySelector('.pn-chev');
        return [!!pb && getComputedStyle(pb).display !== 'none', ch ? getComputedStyle(ch).transform : null]; }, g4.id);
      const s0 = await st();
      await clk('#' + g4.id + ' > .ph > h3'); await p.waitForTimeout(250); const s1 = await st();
      await clk('#' + g4.id + ' > .ph > h3'); await p.waitForTimeout(250); const s2 = await st();
      ok('4. card ' + g4.id + ': pliat -> click il deschide (sageata rotita) -> click il inchide',
        [s0[0], s1[0], s1[1] !== 'none' && s1[1] !== s0[1], s2[0]], [false, true, true, false]);
    }
    // 4b (1.4). Peste 40 de sectii: tabelul „sectii x probe”, masurat cat cardul e pliat, ramane de derulat pana la „Salveaza” dupa ce cardul se deschide
    const nSec = await p.evaluate(() => { const n = CFG.sections.length; for (let i = 0; i < 26; i++) CFG.sections.push({ id: 's_t' + i, name: 'Sectie test ' + i, type: 'sectie', beds: 10 }); _cfgIntroOpen = {}; return n; });
    await tab('dateintro'); await p.waitForTimeout(400);
    const big = await p.evaluate(() => { const pn = [...document.querySelectorAll('#app-mn .pn.pn-collapsed')].find(x => [...x.querySelectorAll('table.dt')].some(t => t.tBodies[0] && t.tBodies[0].rows.length >= 40)); if (!pn) return null; pn.setAttribute('data-cbig', '1'); return true; });
    ok('4b. cardul cu tabelul lung porneste pliat', big, true);
    if (big) {
      await clk('#app-mn [data-cbig] > .ph > h3'); await p.waitForTimeout(400);
      ok('4b. dupa deschidere ultimul rand si butonul de salvare se pot aduce pe ecran', await p.evaluate(() => { const pn = document.querySelector('[data-cbig]'), t = [...pn.querySelectorAll('table.dt')].find(x => x.tBodies[0].rows.length >= 40);
        const seen = e => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + Math.min(20, r.width / 2), r.top + r.height / 2); return !!h && (e.contains(h) || h.contains(e) && h.closest('table') === t); };
        return [seen(t.tBodies[0].rows[t.tBodies[0].rows.length - 1].cells[0]), seen([...pn.querySelectorAll('button')].pop())]; }), [true, true]);
    }
    await p.evaluate(n => { CFG.sections.length = n; _cfgIntroOpen = {}; }, nSec);
    // 3. resetul complet
    await tab('date');
    const z0 = await vis('#cfg-reset-full');
    const h3 = await p.evaluate(() => { const r = document.getElementById('cfg-reset-full'); const pn = r && r.closest('.pn'); const h = pn && pn.querySelector('.ph h3'); if (h) h.setAttribute('data-ctc', '1'); return !!h; });
    await clk('#app-mn h3[data-ctc="1"]', { modifiers: ['Control'] }); await p.waitForTimeout(200);
    const z1 = await vis('#cfg-reset-full');
    ok('3. resetul complet: ascuns -> Ctrl + click pe titlul cardului il arata', [h3, z0, z1], [true, [false], [true]]);
    // 5. formularul AI
    await tab('ai');
    const provs = await p.$$eval('#c-aiprov option', o => o.map(x => x.value).filter(Boolean));
    await p.selectOption('#c-aiprov', provs[0]); await p.waitForTimeout(200);
    const ai1 = await p.evaluate(() => [!!document.getElementById('c-aimodel'), document.getElementById('ai-fields').innerHTML.length > 0]);
    await p.selectOption('#c-aiprov', ''); await p.waitForTimeout(200);
    const ai2 = await p.evaluate(() => document.getElementById('ai-fields').innerHTML);
    ok('5. formularul AI: un furnizor scrie campurile (model), golul le sterge', [ai1, ai2], [[true, true], '']);
    ok('erori de pagina', A.errors, []);
  } finally { await A.close(); }
  console.log(pass + ' OK, ' + fail + ' esuate.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
