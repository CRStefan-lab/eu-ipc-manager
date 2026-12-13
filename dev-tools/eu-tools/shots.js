// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.32 (0) - capturi de ecran pe toate paginile din meniu, in ambele teme, pentru etapele vizuale (auditul vizual 2).
// Captura de text (capture.js) nu vede CSS-ul: culorile, graficele si iconitele se verifica pe imagini inainte / dupa,
// comparate cu ochiul si cu imgdiff.js.
//
// Utilizare:
//   node dev-tools/eu-tools/shots.js <dist> <outDir> [port] [demo.json] [--empty] [--themes light,dark] [--pages a,b] [--lang ro|en]
//                                    [--dash both]
//     demo implicit: dev-tools/demo_data_en.json (cum cere auditul); --empty = configurarea ramane, store-urile de date
//     se golesc (ce vede un spital nou dupa wizard). Fisierele: <outDir>/<tema>/<pagina>.png, plus <outDir>/shots.json
//     (paginile, erorile de pagina, cardurile KPI cu culoarea calculata — folosit de testul „niciun zero rosu”).
//     0.34: --lang ro|en = limba interfetei in captura (R5: glifele lipseau doar pe ramura romaneasca, iar capturile 0.33 erau
//     doar in engleza); --dash both = dashboard-ul si in vederea „Situatia” (dashOrder, punctul 50), ca pagina `dashboard@situatia`.
//
// Doua capturi comparate se fac in ACEEASI zi calendaristica (paginile contin data de azi si luna in curs).
const fs = require('fs'), path = require('path');
const boot = require('./sync2/boot.js');
const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf(n); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--themes', '--pages', '--lang', '--dash'].includes(args[i - 1])));
const [dist, outDir, port = '3490', demoArg] = pos;
if (!dist || !outDir) { console.error('usage: shots.js <dist> <outDir> [port] [demo.json] [--empty] [--themes light,dark] [--pages a,b]'); process.exit(2); }
const DEMO = demoArg ? path.resolve(demoArg) : path.join(__dirname, '..', 'demo_data_en.json');
const THEMES = String(flag('--themes') || 'light,dark').split(',');
const ONLY = flag('--pages') ? String(flag('--pages')).split(',') : null;
const EMPTY = !!flag('--empty');
const LANG = flag('--lang') || null, DASH_BOTH = flag('--dash') === 'both';

(async () => {
  const A = await boot(dist, +port, DEMO);
  const p = A.p, out = { dist: path.resolve(dist), demo: DEMO, empty: EMPTY, date: new Date().toISOString(), pages: {}, errors: A.errors };
  try {
    await p.setViewportSize({ width: 1366, height: 768 });
    if (EMPTY) {
      await p.evaluate(async () => {
        const d = await odb(); const names = [...d.objectStoreNames].filter(s => s !== 'config'); d.close();
        for (const s of names) await cl(s);
      });
    }
    // Animatiile Chart.js ar face captura dependenta de momentul in care e luata.
    await p.evaluate(() => { try { Chart.defaults.animation = false; } catch (e) {} });
    if (LANG) await p.evaluate(l => { CFG.lang = l; try { _cfgRefresh(); } catch (e) {} }, LANG);
    // Doua efecte care nu tin de culori si care fac doua treceri pe acelasi build sa difere: marginea estompata a tabelelor
    // late (.x-more, 0.8) apare sau nu la o diferenta de 2-3 px intre latimea tabelului si a casetei, dupa momentul
    // masurarii; tranzitiile. In captura sunt oprite (doar aici, nu in aplicatie).
    await p.addStyleTag({ content: '.x-more{-webkit-mask-image:none!important;mask-image:none!important}*,*::before,*::after{transition:none!important;animation:none!important}' });
    const pages = await p.evaluate(() => [...document.querySelectorAll('[data-p]')].map(e => e.getAttribute('data-p')));
    if (DASH_BOTH) pages.splice(pages.indexOf('dashboard') + 1, 0, 'dashboard@situatia');
    for (const theme of THEMES) {
      const dark = await p.evaluate(() => !!A.darkMode);
      if ((theme === 'dark') !== dark) await p.evaluate(() => toggleDark());
      fs.mkdirSync(path.join(outDir, theme), { recursive: true });
      await p.evaluate(() => nav('dashboard')); await p.waitForTimeout(900);
      await p.locator('.sb').screenshot({ path: path.join(outDir, theme, '_sidebar.png') });
      for (const pg of pages) {
        if (ONLY && !ONLY.includes(pg)) continue;
        const [pgName, view] = pg.split('@');
        if (pgName === 'dashboard') await p.evaluate(v => { if (typeof dashOrder === 'function') { CFG.dash_view = v || 'azi'; } }, view || 'azi');
        await p.evaluate(x => nav(x), pgName);
        await p.waitForTimeout(900);
        await p.evaluate(() => window.scrollTo(0, 0));
        // Doar zona principala: meniul din stanga e fix si starea lui (grupuri deschise, derularea) depinde de paginile
        // vizitate inainte, deci ar face doua treceri diferite fara nicio schimbare de cod. Meniul se captureaza o data pe tema.
        // Captura intregii pagini (fara derulare: antetele fixe ale tabelelor mari ar sta altundeva la fiecare trecere),
        // decupata pe zona principala.
        // +12 px: umbra meniului fix intra cativa pixeli in zona principala si variaza intre treceri.
        const box = await p.evaluate(() => { const r = document.querySelector('.mn').getBoundingClientRect();
          return { x: Math.round(r.left) + 12, w: Math.round(r.width) - 12, h: Math.ceil(document.documentElement.scrollHeight) }; });
        await p.screenshot({ path: path.join(outDir, theme, pg + '.png'), fullPage: true, clip: { x: box.x, y: 0, width: box.w, height: box.h } });
        // cardurile KPI de pe pagina: eticheta, cifra, clasele si culoarea calculata a cifrei
        const cards = await p.evaluate(() => [...document.querySelectorAll('#app-mn .kc')].filter(c => c.offsetParent).map(c => {
          const kv = c.querySelector('.kv'), kl = c.querySelector('.kl');
          return { label: (kl && kl.innerText || '').trim().slice(0, 80), value: (kv && kv.innerText || '').trim().slice(0, 40),
            cls: c.className, color: kv ? getComputedStyle(kv).color : '', border: getComputedStyle(c).borderTopColor, borderLeft: getComputedStyle(c).borderLeftColor };   // 1.0+ J1c: starea cardului sta pe dunga de sus (sistemul J); redzero citeste `border`
        }).concat([...document.querySelectorAll('#app-mn .dp-row')].filter(c => c.offsetParent).map(c => {
          // 0.34 (51) - randurile panoului „Perioada aceasta” se verifica la fel (redzero: un zero fara punct de stare)
          const v = c.querySelector('.dp-v'), l = c.querySelector('.dp-l');
          return { label: (l && l.innerText || '').trim().slice(0, 80), value: (v && v.innerText || '').trim().slice(0, 40),
            cls: c.className + (c.querySelector('.dp-dot svg,.dp-dot span') ? ' has-dot' : ''), color: v ? getComputedStyle(v).color : '', border: '' };
        })));
        (out.pages[pg] = out.pages[pg] || {})[theme] = { cards };
      }
    }
  } finally {
    out.errors = A.errors;
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'shots.json'), JSON.stringify(out, null, 1));
    console.log('pages', Object.keys(out.pages).length, 'themes', THEMES.join('+'), 'errors', A.errors.length, EMPTY ? '(empty db)' : '');
    await A.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
