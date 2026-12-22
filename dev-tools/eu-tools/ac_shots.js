// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.38 (P0) - capturi pe toate vederile Autocontrolului, in ambele teme si ambele limbi, pentru etapa „Design EU”
// (DESIGN_0.38.md). shots.js prinde doar vederea implicita a fiecarei pagini din meniu; aici se trece prin fiecare tab si
// fiecare vedere, apasand butoanele paginii (onclick-urile reale, nu functiile din consola).
//
// Utilizare:
//   node dev-tools/eu-tools/ac_shots.js <dist> <outDir> [port] [demo.json] [--themes light,dark] [--lang en,ro]
//     demo implicit: dev-tools/demo_data_en.json. Fisierele: <outDir>/<limba>/<tema>/<vedere>.png si <outDir>/ac_shots.json, cu
//     faptele masurate pe fiecare vedere: etichetele graficelor (cate se vad din cate categorii are axa), matricile mai late
//     decat caseta lor, tabelele (randuri, blocuri de paginare), cardurile KPI (cu actiune sau nu, cursorul), erorile de pagina;
//     de la P1b `cells` (fundalul calculat al claselor .ac-cell-gn / yl / rd / gr) si `cellDeltaE` (ΔE CIE76 pe perechi, minimul);
//     de la 0.38 R2 si `cellDeltaECvd` (aceleasi perechi pe simularea de deuteranopie si protanopie, Viénot 1999, deltae.js; fara prag),
//     iar in capul fisierului `cellDeltaEMin` si `cellDeltaECvdMin` (minimul pe tema).
//
// Vederile sunt lista VIEWS de mai jos: o vedere = un nume si clicurile care duc la ea, de la pagina Autocontrol proaspat
// deschisa. Cand un punct din 0.38 schimba vederile (pagina principala, modulele pe schelet), lista se schimba in acelasi
// commit. O vedere al carei buton lipseste in editia data se sare si se noteaza (`missing`), nu opreste captura.
// Doua capturi comparate se fac in ACEEASI zi calendaristica (paginile contin data de azi si luna in curs).
const fs = require('fs'), path = require('path');
const boot = require('./sync2/boot.js');
const DE = require('./deltae.js');   // 0.38 (P1b) - celulele de stare: fundalurile calculate si ΔE intre ele
const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--themes', '--lang'].includes(args[i - 1])));
const [dist, outDir, port = '3495', demoArg] = pos;
if (!dist || !outDir) { console.error('usage: ac_shots.js <dist> <outDir> [port] [demo.json] [--themes light,dark] [--lang en,ro]'); process.exit(2); }
const DEMO = demoArg ? path.resolve(demoArg) : path.join(__dirname, '..', 'demo_data_en.json');
const THEMES = String(flag('--themes') || 'light,dark').split(',');
const LANGS = String(flag('--lang') || 'en,ro').split(',');

// clicurile, ca selectoare din #app-mn; fiecare vedere porneste din nav('autocontrol') cu starea modulului pusa la implicit
const T = t => `[onclick="setAutoType('${t}')"], #app-mn [onclick="_acFamTab('${t}')"]`, V = v => `[onclick="setAutoTab('${v}')"]`;
const L = `[onclick="_acViewTab('lst')"]`;   // Probe P2: vederea Lista a modulului   // 0.38 P6: in editia EU fila are _acFamTab
// Al treilea camp (optional) = editia in care exista vederea: de la 0.38 P2, in editia EU fila Probe si Prezentarea sunt o singura vedere
// (scheletul, setAutoTab('prezentare')), deci micro_samples exista doar in editia RO; acolo nu se numara ca lipsa.
// 0.38 P6: in editia EU nav duce la pagina principala (home, fara click); modulul probelor are o singura vedere, iar Planificarea si Harta de
// risc sunt unelte ale paginii principale — aceleasi nume de imagine in ambele editii, alte clicuri.
const VIEWS = [
  ['home', [], 'en'],
  ['micro_overview', [T('micro'), V('prezentare')], 'ro'],
  ['micro_overview', [T('micro')], 'en'],
  ['micro_planning', [T('micro'), V('planificare')], 'ro'],
  ['micro_planning', [V('planificare')], 'en'],
  ['micro_samples', [T('micro'), V('probe')], 'ro'],
  ['micro_riskmap', [T('micro'), V('risc')], 'ro'],
  ['micro_riskmap', [V('risc')], 'en'],
  ['atp', [T('atp')]],
  ['prot', [T('prot')], 'en'],   // 0.38 (P3): in editia EU testele de proteine au fila lor
  ['uv', [T('uv')]],
  // Probe 2026-12-13 (P2): fiecare modul are vederile Situatia (implicita, numele de mai sus) si Lista (filtrele si tabelul)
  ['micro_list', [T('micro'), L], 'en'],
  ['atp_list', [T('atp'), L], 'en'],
  ['prot_list', [T('prot'), L], 'en'],
  ['uv_list', [T('uv'), L], 'en'],
];

// faptele unei vederi, citite din pagina
function facts() {
  const m = document.getElementById('app-mn'), vis = e => e.offsetParent !== null;
  const charts = [...m.querySelectorAll('canvas')].filter(vis).map(c => {
    const ch = (typeof Chart !== 'undefined' && Chart.getChart) ? Chart.getChart(c) : null;
    if (!ch) return { id: c.id || '', chart: false };
    const out = { id: c.id || '', type: ch.config.type, labels: (ch.data.labels || []).length, axes: {} };
    Object.keys(ch.scales || {}).forEach(k => { const s = ch.scales[k]; if (s.type === 'category') out.axes[k] = { categories: (s.getLabels() || []).length, shown: (s.ticks || []).length }; });
    return out;
  });
  const wide = [...m.querySelectorAll('.ac-matrix, .scroll, [style*="overflow-x"]')].filter(vis)
    .filter(b => b.scrollWidth > b.clientWidth + 2).map(b => ({ cls: b.className, scroll: b.scrollWidth, box: b.clientWidth }));
  const tables = [...m.querySelectorAll('table')].filter(vis).map(t => ({ cls: t.className, rows: t.tBodies[0] ? t.tBodies[0].rows.length : 0,
    head: [...t.querySelectorAll('thead th')].map(th => th.innerText.trim()).slice(0, 14) }));
  const pager = (m.innerText.match(/(Page|Pagina) \d+\/\d+/g) || []).length;
  const cards = [...m.querySelectorAll('.kc')].filter(vis).map(c => ({ label: ((c.querySelector('.kl') || {}).innerText || '').trim().slice(0, 60),
    action: !!(c.onclick || c.getAttribute('onclick') || c.tagName === 'BUTTON' || c.closest('[onclick]')), cursor: getComputedStyle(c).cursor }));
  return { charts, wide, tables, pager, cards, title: ((document.getElementById('page-title') || {}).innerText || '').trim() };
}

(async () => {
  const A = await boot(dist, +port, DEMO);
  const p = A.p, out = { dist: path.resolve(dist), demo: DEMO, date: new Date().toISOString(), edition: null, views: {}, missing: [], errors: [] };
  try {
    await p.setViewportSize({ width: 1366, height: 800 });
    out.edition = await p.evaluate(() => COUNTRY.app.defaultLang);
    await p.evaluate(() => { try { Chart.defaults.animation = false; } catch (e) {} });
    await p.addStyleTag({ content: '.x-more{-webkit-mask-image:none!important;mask-image:none!important}*,*::before,*::after{transition:none!important;animation:none!important}' });
    for (const lang of LANGS) {
      await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang(); }, lang); await p.waitForTimeout(1000);
      for (const theme of THEMES) {
        const dark = await p.evaluate(() => !!A.darkMode);
        if ((theme === 'dark') !== dark) await p.evaluate(() => toggleDark());
        const dir = path.join(outDir, lang, theme); fs.mkdirSync(dir, { recursive: true });
        for (const [name, clicks, only] of VIEWS) {
          if (only && only !== out.edition) continue;
          // starea implicita a modulului (aceeasi de la o vedere la alta)
          await p.evaluate(() => { try { _autoType = 'micro'; _autoTab = 'prezentare'; _autoQ = 'all'; _autoPage = 0; } catch (e) {} nav('autocontrol'); });
          await p.waitForTimeout(700);
          let ok = true;
          for (const sel of clicks) {
            const el = await p.$('#app-mn ' + sel);
            if (!el) { ok = false; break; }
            await el.click(); await p.waitForTimeout(700);
          }
          if (!ok) { out.missing.push(lang + '/' + theme + '/' + name); continue; }
          await p.waitForTimeout(300);
          await p.evaluate(() => window.scrollTo(0, 0));
          const box = await p.evaluate(() => { const r = document.querySelector('.mn').getBoundingClientRect();
            return { x: Math.round(r.left) + 12, w: Math.round(r.width) - 12, h: Math.ceil(document.documentElement.scrollHeight) }; });
          await p.screenshot({ path: path.join(dir, name + '.png'), fullPage: true, clip: { x: box.x, y: 0, width: box.w, height: box.h } });
          const fx = await p.evaluate(facts); fx.cells = await p.evaluate(DE.PROBE); fx.cellDeltaE = fx.cells ? DE.cellReport(fx.cells) : null;
          fx.cellDeltaECvd = fx.cells ? DE.cellReportCvd(fx.cells) : null;
          ((out.views[name] = out.views[name] || {})[lang] = out.views[name][lang] || {})[theme] = fx;
        }
      }
    }
  } finally {
    out.errors = A.errors;
    // minimul pe tema; pana la 0.38 R2 se calcula DUPA scrierea fisierului, deci nu ajungea in ac_shots.json (doar in consola)
    const dmin = {}, cmin = {}; Object.values(out.views).forEach(v => Object.values(v).forEach(l => Object.entries(l).forEach(([t, f]) => {
      if (f.cellDeltaE && f.cellDeltaE.min != null) dmin[t] = Math.min(dmin[t] == null ? 99 : dmin[t], f.cellDeltaE.min);
      if (f.cellDeltaECvd) Object.entries(f.cellDeltaECvd).forEach(([k, r]) => { if (r.min == null) return; const c = cmin[t] = cmin[t] || {};
        if (c[k] == null || r.min < c[k].min) c[k] = { min: r.min, pair: r.minPair }; }); })));
    out.cellDeltaEMin = dmin; out.cellDeltaECvdMin = cmin;
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'ac_shots.json'), JSON.stringify(out, null, 1));
    console.log('celule ΔE minim', JSON.stringify(dmin));
    console.log('celule ΔE minim, daltonism (raportat, fara prag)', JSON.stringify(cmin));
    console.log('edition', out.edition, 'views', Object.keys(out.views).length, 'langs', LANGS.join('+'), 'themes', THEMES.join('+'),
      'missing', out.missing.length, 'errors', out.errors.length);
    await A.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
