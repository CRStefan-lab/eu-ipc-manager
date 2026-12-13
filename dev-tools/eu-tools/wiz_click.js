// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// wiz_click.js (refacerea vizuala, J8b) — wizard-ul si fereastra de dupa el, prin click real, dupa mutarea stilurilor pe clase:
//   1. pasul 1: numele spitalului scris, Continua duce la pasul 2;
//   2. pasul 2 (sectiile): „+ Adauga sectie” adauga un rand, butonul cos de pe rand il scoate, Continua duce la pasul 3;
//   3. pasul 3 (personalul): la fel, cu „+ Adauga persoana”;
//   4. pasul 4: alegerea din lista scrie numele in camp, Continua duce la pasul 5;
//   5. pasul 5: click pe fiecare optiune (eticheta) o alege (WZ.file_location) si ii da chenarul si fundalul calculate (raman pe element);
//      „Doar in browser”, apoi Continua duce la pasul 6; „Sari peste” duce la pasul 7;
//   6. fereastra de dupa wizard: butonul Continua e dezactivat si estompat (opacitate 0,5, scrisa din cod); bifa il activeaza (opacitate 1),
//      Continua deschide sfaturile (patru casete).
// Nu apasa butonul final al wizard-ului (ar rescrie configurarea demo-ului). Iese cu 1 daca pica ceva.
// Uz: node dev-tools/eu-tools/wiz_click.js <dist> <port> [demo.json] [ro|en]
'use strict';
const path = require('path');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const [dist, port, demo, lang] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node wiz_click.js <dist> <port> [demo.json] [ro|en]'); process.exit(2); }
let fail = 0, pass = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  OK  ' + name); } else { fail++; console.log('FAIL  ' + name + '  ->  ' + g + '   (asteptat: ' + w + ')'); } };
(async () => {
  const A = await boot(dist, +port, demo || path.join(__dirname, '..', 'demo_data_en.json')); const p = A.p;
  try {
    if (lang) await p.evaluate(l => { if (CFG.lang !== l) { CFG.lang = l; updateMO(); updateLangUI(); } }, lang);
    const clk = async (sel, o) => { try { await p.click(sel, Object.assign({ timeout: 2500 }, o || {})); await p.waitForTimeout(250); return true; } catch (e) { ok('click posibil pe ' + sel, false, true); return false; } };
    const step = () => p.evaluate(() => { const b = [...document.querySelectorAll('#wiz-card .wiz-step')]; return b.findIndex(x => x.classList.contains('active')) + 1; });
    const rows = () => p.$$eval('#wiz-card table.dt tbody tr', r => r.length);
    const next = '#wiz-card .wiz-nav .btn.bp';
    await p.evaluate(() => rerunWizard()); await p.waitForTimeout(300);
    // 1
    await p.fill('#wz-hosp', 'Test'); await clk(next);
    ok('1. pasul 1 -> Continua -> pasul 2', await step(), 2);
    // 2, 3
    for (const [k, add] of [[2, 'WZ.sections.push'], [3, 'WZ.personnel.push']]) {
      const r0 = await rows();
      await clk('#wiz-card button[onclick*="' + add + '"]'); const r1 = await rows();
      await p.fill('#wiz-card table.dt tbody tr:last-child input', 'X');
      await clk('#wiz-card table.dt tbody tr:last-child td:last-child button'); const r2 = await rows();
      await clk(next);
      ok(k + '. pasul ' + k + ': „+” adauga un rand, cosul il scoate, Continua -> pasul ' + (k + 1), [r1 - r0, r2 - r0, await step()], [1, 0, k + 1]);
    }
    // 4
    const opt = await p.$$eval('#wz-author-sel option', o => o.map(x => x.value).filter(Boolean)[0]);
    await p.selectOption('#wz-author-sel', opt);
    const v4 = await p.inputValue('#wz-author'); await clk(next);
    ok('4. pasul 4: alegerea din lista scrie numele, Continua -> pasul 5', [v4 === opt, await step()], [true, 5]);
    // 5
    const lab = v => '#wiz-card label:has(input[value="' + v + '"])';
    const st5 = () => p.evaluate(() => [...document.querySelectorAll('#wiz-card label:has(input[name="wz-floc"])')].map(l => [l.querySelector('input').value, l.querySelector('input').checked, getComputedStyle(l).borderTopColor === getComputedStyle(document.querySelector('#wiz-card .wiz-step.active')).backgroundColor, getComputedStyle(l).display, getComputedStyle(l).cursor]));
    for (const v of ['cloud', 'local', 'browser']) {
      await clk(lab(v) + ' strong'); const s = await st5();
      ok('5. pasul 5: click pe optiunea „' + v + '” o alege si ii da chenarul culorii marcii (celelalte nu); eticheta flex, cursor pointer',
        [await p.evaluate(() => WZ.file_location), s.map(x => x[1] && x[2]), s.every(x => x[3] === 'flex' && x[4] === 'pointer')],
        [v, s.map(x => x[0] === v), true]);
    }
    await clk(next); ok('5. „Doar in browser” -> Continua -> pasul 6', await step(), 6);
    await clk('#wiz-card button[onclick="renderWizStep(7)"]'); ok('6. „Sari peste” -> pasul 7', await step(), 7);
    await p.evaluate(() => hideWizard());
    // fereastra de dupa wizard
    await p.evaluate(() => showPostWizard()); await p.waitForTimeout(300);
    const b0 = await p.$eval('#pw-terms-btn', b => [b.disabled, getComputedStyle(b).opacity]);
    await clk('#pw-terms-cb'); const b1 = await p.$eval('#pw-terms-btn', b => [b.disabled, getComputedStyle(b).opacity]);
    await clk('#pw-terms-btn'); const tips = await p.$$eval('#postwiz-card h4', h => h.length);
    ok('6. dupa wizard: Continua dezactivat si estompat -> bifa il activeaza -> Continua deschide cele patru sfaturi', [b0, b1, tips], [[true, '0.5'], [false, '1'], 4]);
    await p.evaluate(() => hidePW());
    ok('erori de pagina', A.errors, []);
  } finally { await A.close(); }
  console.log(pass + ' OK, ' + fail + ' esuate.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
