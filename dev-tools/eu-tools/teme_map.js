// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Maparea temelor din Fitness jurnal (ref/teme/culori-teme.json) pe jetoanele aplicatiei (PLAN_TEME_2026-12-13.md §3, §4b).
// O singura implementare, folosita de generator (teme_css.js -> styles.css + palette.js) si de macheta (teme_macheta.js).
// Ajustarile de contrast (§3.2) se calculeaza aici, o data, si se scriu ca valori: aplicatia nu calculeaza nimic.
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, 'ref', 'teme', 'culori-teme.json');
const T = JSON.parse(fs.readFileSync(SRC, 'utf8')).teme;
const NAMES_EN = { bleumarin: 'Navy', mare: 'Sea', padure: 'Forest', maslin: 'Olive', pamant: 'Earth', visina: 'Cherry', liliac: 'Lilac',
  ardezie: 'Slate', contrast: 'High contrast' };
// numele romanesti fara diacritice, ca restul interfetei
const NAMES_RO = { bleumarin: 'Bleumarin', mare: 'Mare', padure: 'Padure', maslin: 'Maslin', pamant: 'Pamant', visina: 'Visina', liliac: 'Liliac',
  ardezie: 'Ardezie', contrast: 'Contrast' };

const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const toHex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (a, b, w) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v * w + B[i] * (1 - w))); };  // w = partea lui a
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const lum = h => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; const c = hex(h); return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// cea mai mica apropiere de `spre` care trece pragul pe toate fundalurile date (aceeasi nuanta, pas de 1 %)
const lift = (c, spre, fundaluri, prag) => { for (let w = 100; w >= 0; w--) { const x = mix(c, spre, w / 100); if (fundaluri.every(b => cr(x, b) >= prag)) return x; } return spre; };
// fundalul, apropiat cat mai putin de `spre`, pe care trec toate textele date (pas de 1 %)
const sink = (b, spre, texte, prag) => { for (let w = 100; w >= 0; w--) { const x = mix(b, spre, w / 100); if (texte.every(c => cr(c, x) >= prag)) return x; } return spre; };
// textul de pe culoarea plina (butonul .bp, cardul principal .kc.k-main): el insusi si eticheta cardului, color-mix(textul 85 %, culoarea),
// trec pragul; altfel se apropie de alb sau de negru (cel care contrasteaza mai mult cu culoarea)
const onFill = (c, fill, prag) => { const ext = cr('#FFFFFF', fill) >= cr('#000000', fill) ? '#FFFFFF' : '#000000';
  for (let w = 100; w >= 0; w--) { const x = mix(c, ext, w / 100); if (cr(x, fill) >= prag && cr(mix(x, fill, .85), fill) >= prag) return x; } return ext; };

// culorile de stare din :root / .dark (styles.css, PALETA); cernelurile de text care se verifica pe fundalurile temei
const STATE_L = { ok: '#1A7F5A', 'warn-ink': '#92600F', alarm: '#C2410C', info: '#2563B0' };
// fundalurile de stare din PALETA pe care culoarea temei e text (caseta de informatii .ib.inf, ziua de azi din calendar: --c-info-bg; --c-nodata-bg)
const INFO_BG_L = ['#EDF2FA', '#FAFBFB'], INFO_BG_D = ['#172A45', '#222C3A'];
// culorile grupelor din manual (--mg, styles.css, E2: date, identitatea grupei); in modul deschis cuprinsul le scrie pe fundalul paginii
const MG_L = ['#0F766E', '#B91C1C', '#047857', '#6D28D9', '#B45309', '#1D4ED8', '#475569'];
const MENUS_L = ['alb', 'nuantat', 'colorat'], MENUS_D = ['inchis', 'colorat'];
const MENU_DEFAULT = 'colorat', THEME_DEFAULT = T.find(t => t.implicita).id;

// baza (fara meniu)
function base(t, dark) {
  const r = dark ? t.inchis : t.deschis;
  const v = {
    '--bg': r.fundal, '--card': r.suprafata,
    '--bg2': r['suprafata-2'], '--bgAlt': r['suprafata-2'], '--color-background-secondary': r['suprafata-2'],
    '--txt': r.text, '--txtL': r['text-secundar'], '--color-text-secondary': r['text-secundar'],
    '--brd': r.linie, '--brd-soft': mix(r.linie, r.suprafata, .5),
    '--brd-strong': dark ? lift(r['linie-tare'], r.text, [r.suprafata], 3) : r['text-discret'],
    '--c-neutral': r.accent, '--onAccent': r['text-pe-accent'],
    '--c-neutral-bg': dark ? r['suprafata-apasata'] : r['suprafata-2'], '--c-neutral-line': r['linie-tare'],
    '--c-chart-text': r['text-secundar'], '--c-chart-grid': rgba(r.text, dark ? .16 : .08),
  };
  if (dark) {
    v['--txtL'] = v['--color-text-secondary'] = v['--c-chart-text'] = lift(r['text-secundar'], r.text, [r.suprafata, r.fundal, r['suprafata-2']], 6.35);
    v['--c-neutral'] = lift(r.accent, r.text, [r.suprafata, r.fundal].concat(INFO_BG_D), 6.35);
    // fundalul neutru (bara de sus, pastila aleasa, avatarul, discurile) poarta textul, textul secundar si culoarea temei: se coboara spre fundal
    v['--c-neutral-bg'] = sink(r['suprafata-apasata'], r.fundal, [v['--txt'], v['--txtL'], v['--c-neutral']], 6.35);
  } else {
    // in modul deschis bordura campului e textul discret (linia tare din Fitness are ~2,2:1 pe card, pragul e 3:1)
    v['--brd-strong'] = lift(r['text-discret'], r.text, [r.suprafata], 3);
    for (const s in STATE_L) { const c = STATE_L[s], x = lift(c, r.text, [r.suprafata, r.fundal, r['suprafata-2']], 4.5); if (x !== c) v['--c-' + s] = x; }
    v['--c-neutral'] = lift(r.accent, r.text, [r.suprafata, r.fundal, r['suprafata-2']].concat(INFO_BG_L), 4.5);
    // fundalul paginii poarta culorile grupelor din manual: se deschide cat trebuie (spre alb)
    v['--bg'] = sink(r.fundal, '#FFFFFF', MG_L, 4.5);
  }
  v['--onAccent'] = onFill(r['text-pe-accent'], v['--c-neutral'], dark ? 6.35 : 4.5);
  // --brd e si fundal de pastila (obiective, cu textul paginii pe ea): la Contrast inchis linia #7A7A7A da 4,29:1 cu albul; se coboara spre fundal
  v['--brd'] = sink(r.linie, r.fundal, [v['--txt']], dark ? 6.35 : 4.5);
  // capul matricei autocontrolului (pana acum pe --sb, culoarea meniului): culoarea plina a temei
  const head = dark ? mix(t.deschis.accent, r['fundal-exterior'], .8) : t.deschis.accent;
  const on = cr('#FFFFFF', head) >= cr('#111111', head) ? '#FFFFFF' : '#111111';
  Object.assign(v, { '--mx-head': head, '--mx-head-txt': on, '--mx-head-line': mix(on, head, .18) });
  return v;
}

// meniul: Deschis alb / nuantat / colorat; Inchis inchis / colorat. Fiecare bloc scrie TOATE jetoanele meniului (in .dark nu se
// mosteneste nimic din blocul deschis).
function menu(t, dark, m) {
  const r = dark ? t.inchis : t.deschis;
  const fix = (c, sb, prag) => lift(c, cr('#FFFFFF', sb) > cr('#000000', sb) ? '#FFFFFF' : '#000000', [sb], prag);
  if (!dark && (m === 'alb' || m === 'nuantat')) {
    const sb = m === 'alb' ? r.suprafata : mix(r.accent, r.suprafata, .08);
    const sel = mix(r.accent, r.suprafata, m === 'alb' ? .10 : .20);
    const hov = mix(r.accent, r.suprafata, m === 'alb' ? .06 : .14);
    return { '--sb': sb, '--sb-txt': fix(r.text, sb, 4.5), '--sb-label': fix(r['text-secundar'], sb, 4.5), '--sb-sel': sel,
      '--sb-txt-on': fix(r.accent, sel, 4.5), '--sb-line': r.linie, '--sb-hover': hov, '--sb-hover-soft': hov, '--sb-tint': 'transparent',
      '--sb-count': mix(r.accent, r.suprafata, .14), '--sb-count-hover': mix(r.accent, r.suprafata, .22), '--sb-dim': fix(r['text-discret'], sb, 4.5),
      '--sb-mark': r.accent };
  }
  if (dark && m === 'inchis') {
    const sb = r['fundal-exterior'];
    return { '--sb': sb, '--sb-txt': r.text, '--sb-label': fix(r['text-secundar'], sb, 4.5), '--sb-sel': r['suprafata-apasata'], '--sb-txt-on': r.text,
      '--sb-line': 'rgba(255,255,255,.08)', '--sb-hover': 'rgba(255,255,255,.08)', '--sb-hover-soft': 'rgba(255,255,255,.07)', '--sb-tint': 'rgba(255,255,255,.04)',
      '--sb-count': 'rgba(255,255,255,.1)', '--sb-count-hover': 'rgba(255,255,255,.14)', '--sb-dim': fix(mix(r.text, sb, .6), sb, 4.5),
      '--sb-mark': lift(r.accent, r.text, [r.suprafata, r.fundal], 6.35) };
  }
  // colorat: Deschis = accentul temei; Inchis = accentul din Deschis (culoarea plina a temei) adus 80 % spre fundalul exterior
  const sb = dark ? mix(t.deschis.accent, r['fundal-exterior'], .8) : r.accent;
  const on = cr('#FFFFFF', sb) >= cr('#111111', sb) ? '#FFFFFF' : '#111111';
  const ink = on === '#FFFFFF' ? '255,255,255' : '0,0,0';
  return { '--sb': sb, '--sb-txt': on, '--sb-label': fix(mix(on, sb, .75), sb, 4.5), '--sb-sel': mix(on, sb, .18), '--sb-txt-on': on,
    '--sb-line': `rgba(${ink},.14)`, '--sb-hover': `rgba(${ink},.10)`, '--sb-hover-soft': `rgba(${ink},.08)`, '--sb-tint': `rgba(${ink},.05)`,
    '--sb-count': `rgba(${ink},.14)`, '--sb-count-hover': `rgba(${ink},.2)`, '--sb-dim': fix(mix(on, sb, .6), sb, 4.5), '--sb-mark': on };
}

// perechile de baza (WCAG), pentru teste si pentru plan; pragurile aplicatiei: 4,5 deschis, 6,35 intunecat, 3 borduri
function checks(t) {
  const out = [];
  for (const dark of [false, true]) {
    const k = base(t, dark), thr = dark ? 6.35 : 4.5, r = dark ? t.inchis : t.deschis;
    const P = [['text / fundal', k['--txt'], k['--bg'], thr], ['text secundar / card', k['--txtL'], k['--card'], thr],
      ['text secundar / fundal', k['--txtL'], k['--bg'], thr], ['buton plin', k['--onAccent'], k['--c-neutral'], thr],
      ['accent ca text / card', k['--c-neutral'], k['--card'], thr], ['bordura campului / card', k['--brd-strong'], k['--card'], 3],
      ['text / fundal neutru', k['--txt'], k['--c-neutral-bg'], thr], ['text secundar / fundal neutru', k['--txtL'], k['--c-neutral-bg'], thr],
      ['accent / fundal neutru', k['--c-neutral'], k['--c-neutral-bg'], thr], ['eticheta cardului principal', mix(k['--onAccent'], k['--c-neutral'], .85), k['--c-neutral'], thr],
      ['text / suprafata-2', k['--txt'], k['--bg2'], thr], ['text / chenar (pastila pe --brd)', k['--txt'], k['--brd'], thr], ['text secundar / suprafata-2', k['--txtL'], k['--bg2'], thr],
      ['capul matricei', k['--mx-head-txt'], k['--mx-head'], 4.5]];
    for (const b of (dark ? INFO_BG_D : INFO_BG_L)) P.push(['accent / fundal de stare ' + b, k['--c-neutral'], b, thr]);
    if (!dark) for (const c of MG_L) P.push(['grupa manualului ' + c + ' / fundal', c, k['--bg'], 4.5]);
    if (!dark) for (const s in STATE_L) { const c = k['--c-' + s] || STATE_L[s]; P.push([`stare ${s} / card`, c, r.suprafata, 4.5], [`stare ${s} / fundal`, c, r.fundal, 4.5], [`stare ${s} / suprafata-2`, c, r['suprafata-2'], 4.5]); }
    for (const m of (dark ? MENUS_D : MENUS_L)) { const q = menu(t, dark, m);
      P.push([`meniu ${m}: text`, q['--sb-txt'], q['--sb'], 4.5], [`meniu ${m}: grupuri`, q['--sb-label'], q['--sb'], 4.5],
        [`meniu ${m}: elementul ales`, q['--sb-txt-on'], q['--sb-sel'], 4.5], [`meniu ${m}: subsol`, q['--sb-dim'], q['--sb'], 4.5]); }
    for (const [n, a, b, p] of P) { const c = cr(a, b); out.push({ mod: dark ? 'inchis' : 'deschis', n, c: +c.toFixed(2), prag: p, ok: c >= p }); }
  }
  return out;
}

module.exports = { T, SRC, NAMES_EN, NAMES_RO, MENUS_L, MENUS_D, MENU_DEFAULT, THEME_DEFAULT, base, menu, checks, mix, rgba, cr, lift, sink, onFill, hex };
