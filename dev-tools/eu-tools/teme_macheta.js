// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Macheta temelor de culori (13.12.2026, PLAN_TEME; meniul in trei feluri la 14.12.2026, §4b): aplica cele 9 teme din Fitness jurnal (ref/teme/culori-teme.json) peste
// jetoanele aplicatiei, DOAR in captura (o foaie de stil injectata; src/ nu se atinge), si face capturi ale aplicatiei reale pe demo.
// Maparea rolurilor e cea propusa in PLAN_TEME_2026-12-13.md §3; scrie si contrastul perechilor de baza pe fiecare tema.
//
//   node dev-tools/eu-tools/teme_macheta.js <dist> <outDir> [port] [demo.json] [--pages dashboard,autocontrol]
const fs = require('fs'), path = require('path');
const boot = require('./sync2/boot.js');
const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const [dist, outDir, port = '3511', demoArg] = pos;
if (!dist || !outDir) { console.error('usage: teme_macheta.js <dist> <outDir> [port] [demo.json] [--pages a,b] '); process.exit(2); }
const DEMO = demoArg ? path.resolve(demoArg) : path.join(__dirname, '..', 'demo_data.json');
const PAGES = String(flag('--pages') || 'dashboard').split(',');
const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'ref', 'teme', 'culori-teme.json'), 'utf8')).teme;

// --- culori
const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const toHex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (a, b, w) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v * w + B[i] * (1 - w))); };  // w = partea lui a
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const lum = h => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; const c = hex(h); return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

// cea mai mica apropiere de `spre` care trece pragul pe fundalurile date (null = nu trebuie atinsa)
const lift = (c, spre, fundaluri, prag) => { for (let w = 1; w >= 0; w -= .01) { const x = mix(c, spre, w); if (fundaluri.every(b => cr(x, b) >= prag)) return x; } return spre; };
const STATE_L = { ok: '#1A7F5A', warn: '#92600F', alarm: '#C2410C', info: '#2563B0' };
const STATE_D = { ok: '#6EE7B7', warn: '#FCD34D', alarm: '#FDA47A', info: '#93C5FD' };
// --- meniul lateral (PLAN_TEME §4b): Deschis = alb / nuantat / colorat; Inchis = inchis / colorat
const MENUS_L = ['alb', 'nuantat', 'colorat'], MENUS_D = ['inchis', 'colorat'];
function menuTokens(t, dark, m) {
  const r = dark ? t.inchis : t.deschis;
  const fix = (c, sb, prag) => lift(c, cr('#FFFFFF', sb) > cr('#000000', sb) ? '#FFFFFF' : '#000000', [sb], prag);
  if (!dark && (m === 'alb' || m === 'nuantat')) {
    const sb = m === 'alb' ? r.suprafata : mix(r.accent, r.suprafata, .08);
    const sel = mix(r.accent, r.suprafata, m === 'alb' ? .10 : .20);
    return { '--sb': sb, '--sb-txt': fix(r.text, sb, 4.5), '--sb-label': fix(r['text-secundar'], sb, 4.5), '--sb-sel': sel,
      '--sb-txt-on': fix(r.accent, sel, 4.5), '--sb-line': r.linie, '--sb-hover': mix(r.accent, r.suprafata, m === 'alb' ? .06 : .14),
      '--sb-hover-soft': mix(r.accent, r.suprafata, m === 'alb' ? .06 : .14), '--sb-tint': 'transparent',
      '--sb-count': mix(r.accent, r.suprafata, .14), '--sb-count-hover': mix(r.accent, r.suprafata, .22), '--sb-dim': fix(r['text-discret'], sb, 3),
      _mark: r.accent };
  }
  // colorat: Deschis = accentul temei; Inchis = accentul din Deschis (culoarea plina a temei) adus spre fundalul exterior
  const sb = dark ? mix(t.deschis.accent, r['fundal-exterior'], .8) : r.accent;
  if (dark && m === 'inchis') return { '--sb': r['fundal-exterior'], '--sb-txt': r.text, '--sb-label': fix(r['text-secundar'], r['fundal-exterior'], 4.5),
    '--sb-sel': r['suprafata-apasata'], '--sb-txt-on': r.text, _mark: v_accent(t) };
  const on = cr('#FFFFFF', sb) >= cr('#0B0B0B', sb) ? '#FFFFFF' : '#111111';
  const sel = mix(on, sb, .18);
  return { '--sb': sb, '--sb-txt': on, '--sb-label': fix(mix(on, sb, .75), sb, 4.5), '--sb-sel': sel, '--sb-txt-on': on,
    '--sb-line': rgba(on === '#FFFFFF' ? '#FFFFFF' : '#000000', .14), '--sb-hover': rgba(on === '#FFFFFF' ? '#FFFFFF' : '#000000', .10),
    '--sb-dim': fix(mix(on, sb, .6), sb, 3), _mark: on };
}
const v_accent = t => lift(t.inchis.accent, t.inchis.text, [t.inchis.suprafata, t.inchis.fundal], 6.35);
// --- maparea (PLAN_TEME §3)
function tokens(t, dark, menu) {
  const r = dark ? t.inchis : t.deschis;
  const v = {
    '--bg': r.fundal, '--card': r.suprafata,
    '--bg2': r['suprafata-2'], '--bgAlt': r['suprafata-2'], '--color-background-secondary': r['suprafata-2'],
    '--txt': r.text, '--txtL': r['text-secundar'], '--color-text-secondary': r['text-secundar'],
    '--brd': r.linie, '--brd-soft': mix(r.linie, r.suprafata, .5),
    // bordura campurilor trebuie >= 3:1 pe card: linia tare din Fitness are ~2,2:1 in modul deschis, deci deschis = text-discret
    '--brd-strong': dark ? r['linie-tare'] : r['text-discret'],
    '--c-neutral': r.accent, '--onAccent': r['text-pe-accent'],
    '--c-neutral-bg': dark ? r['suprafata-apasata'] : r['suprafata-2'], '--c-neutral-line': r['linie-tare'],
    '--c-chart-text': r['text-secundar'], '--c-chart-grid': rgba(r.text, dark ? .16 : .08), '--c-surface': r.suprafata,
  };
  // ajustarile masurate (PLAN_TEME §3.2): in modul inchis textul secundar si accentul folosit ca text se apropie de text pana la 6,35:1
  // pe card si pe fundal, bordura campului pana la 3:1; in modul deschis o culoare de stare sub 4,5:1 pe fundalul temei se inchide putin
  if (dark) {
    v['--txtL'] = v['--color-text-secondary'] = v['--c-chart-text'] = lift(r['text-secundar'], r.text, [r.suprafata, r.fundal, r['suprafata-2']], 6.35);
    v['--c-neutral'] = lift(r.accent, r.text, [r.suprafata, r.fundal], 6.35);
    v['--brd-strong'] = lift(r['linie-tare'], r.text, [r.suprafata], 3);
  } else {
    for (const s of ['ok', 'warn', 'alarm', 'info']) { const c = STATE_L[s], x = lift(c, r.text, [r.suprafata, r.fundal, r['suprafata-2']], 4.5); if (x !== c) v['--c-' + (s === 'warn' ? 'warn-ink' : s)] = x; }
  }
  Object.assign(v, menuTokens(t, dark, menu));
  return v;
}
const block = v => Object.entries(v).map(([k, x]) => `${k}:${x}`).join(';');
function css(t, mL, mD) {
  const L = tokens(t, false, mL), D = tokens(t, true, mD);
  const mk = `html[data-tm] body:not(.dark) .ni.a{border-left-color:${L._mark}}html[data-tm] body.dark .ni.a{border-left-color:${D._mark}}`;
  delete L._mark; delete D._mark;
  // capul matricei autocontrolului sta azi pe --sb: in macheta pe accent, ca sa nu devina alb cu meniul deschis
  const mat = `html[data-tm] .ac-matrix th,html[data-tm] .ac-matrix th:first-child{background:var(--c-neutral);color:var(--onAccent)}`;
  return `html[data-tm]{${block(L)}}html[data-tm] .dark{${block(D)}}${mk}${mat}`;
}

// --- contrastul perechilor de baza (WCAG); pragurile aplicatiei: 4,5 deschis, 6,35 intunecat, 3 borduri
function checks(t) {
  const out = [];
  for (const dark of [false, true]) {
    const r = dark ? t.inchis : t.deschis, k = tokens(t, dark, dark ? 'inchis' : 'alb'), thr = dark ? 6.35 : 4.5, st = dark ? STATE_D : STATE_L;
    const P = [['text / fundal', k['--txt'], k['--bg'], thr], ['text secundar / card', k['--txtL'], k['--card'], thr],
      ['text secundar / fundal', k['--txtL'], k['--bg'], thr], ['buton plin', k['--onAccent'], k['--c-neutral'], 4.5],
      ['accent ca text / card', k['--c-neutral'], k['--card'], thr], ['bordura campului / card', k['--brd-strong'], k['--card'], 3],
];
    for (const m of (dark ? MENUS_D : MENUS_L)) { const q = menuTokens(t, dark, m);
      P.push([`meniu ${m}: text`, q['--sb-txt'], q['--sb'], 4.5], [`meniu ${m}: grupuri`, q['--sb-label'], q['--sb'], 4.5],
        [`meniu ${m}: elementul ales`, q['--sb-txt-on'], q['--sb-sel'], 4.5]); }
    for (const s in st) { const c = k['--c-' + (s === 'warn' && !dark ? 'warn-ink' : s)] || st[s]; P.push([`stare ${s} / card`, c, k['--card'], thr], [`stare ${s} / fundal`, c, k['--bg'], thr]); }
    for (const [n, a, b, p] of P) { if (!/^#/.test(a) || !/^#/.test(b)) continue; const c = cr(a, b); out.push({ mod: dark ? 'inchis' : 'deschis', n, c: +c.toFixed(2), prag: p, ok: c >= p }); }
  }
  return out;
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const report = {};
  for (const t of T) report[t.id] = checks(t);
  fs.writeFileSync(path.join(outDir, 'contrast.json'), JSON.stringify(report, null, 1));
  const A = await boot(dist, +port, DEMO, { deviceScaleFactor: 1 });
  const p = A.p;
  try {
    await p.setViewportSize({ width: 1366, height: 768 });
    await p.evaluate(() => { try { Chart.defaults.animation = false } catch (e) {} CFG.lang = 'ro'; try { _cfgRefresh(); updateLangUI(); } catch (e) {} });
    await p.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' });
    const shot = async (name, pg) => {
      await p.evaluate(x => nav(x), pg); await p.waitForTimeout(900);
      await p.evaluate(() => { try { palChartDefaults(); applyDark(); } catch (e) {} }); await p.waitForTimeout(300);
      await p.screenshot({ path: path.join(outDir, name + '.png') });
    };
    for (const pg of PAGES) for (const dark of [false, true]) {
      await p.evaluate(d => { if (!!A.darkMode !== d) toggleDark(); }, dark);
      await p.evaluate(() => { document.documentElement.removeAttribute('data-tm'); const s = document.getElementById('tm-css'); if (s) s.remove(); });
      await shot(`${pg}_${dark ? 'inchis' : 'deschis'}_00-actual`, pg);
      for (const t of T) for (const m of (dark ? MENUS_D : MENUS_L)) {
        await p.evaluate(([c]) => { let s = document.getElementById('tm-css'); if (!s) { s = document.createElement('style'); s.id = 'tm-css'; document.head.appendChild(s); } s.textContent = c; document.documentElement.setAttribute('data-tm', '1'); }, [dark ? css(t, 'alb', m) : css(t, m, 'inchis')]);
        await shot(`${pg}_${dark ? 'inchis' : 'deschis'}_${String(T.indexOf(t) + 1).padStart(2, '0')}-${t.id}-meniu-${m}`, pg);
      }
    }
    if (A.errors.length) console.log('erori de pagina:', A.errors);
  } finally { await A.close(); }
  const bad = Object.entries(report).flatMap(([id, r]) => r.filter(x => !x.ok).map(x => `${id} ${x.mod}: ${x.n} ${x.c} < ${x.prag}`));
  console.log(bad.length ? 'Sub prag:\n' + bad.join('\n') : 'Toate perechile peste prag');
})();
