// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Temele de culori la alegere (PLAN_TEME_2026-12-13.md): scrie blocul TEME din src/styles.css si blocul TEME din src/js/palette.js
// din ref/teme/culori-teme.json, prin maparea din teme_map.js. Blocurile sunt generate: nu se editeaza de mana.
//
//   node dev-tools/eu-tools/teme_css.js           # scrie
//   node dev-tools/eu-tools/teme_css.js --check   # 0 = la zi, 1 = de regenerat (in suita)
//
// Selectorii (atributele le pune applyDark, ui.js, pe <html>):
//   html[data-theme=X]                          baza, modul deschis (bate :root prin specificitate)
//   html[data-theme=X][data-menu=M]             meniul in modul deschis (alb / nuantat / colorat)
//   html[data-theme=X] .dark                    baza + meniul inchis, modul intunecat (.dark sta pe body)
//   html[data-theme=X][data-menu=colorat] .dark meniul colorat in modul intunecat
// Fara atribut (inainte de pornirea scripturilor) raman valorile din :root / .dark, adica cele din PAL_DOC.
const fs = require('fs'), path = require('path');
const M = require('./teme_map.js');
const ROOT = path.join(__dirname, '..', '..');
const CSS = path.join(ROOT, 'src', 'styles.css'), PJS = path.join(ROOT, 'src', 'js', 'palette.js');
const C0 = '/* TEME (generat de dev-tools/eu-tools/teme_css.js din dev-tools/eu-tools/ref/teme/culori-teme.json; nu se editeaza) */';
const C1 = '/* /TEME */';
const J0 = '// TEME (generat de dev-tools/eu-tools/teme_css.js din dev-tools/eu-tools/ref/teme/culori-teme.json; nu se editeaza)';
const J1 = '// /TEME';

const block = v => Object.entries(v).map(([k, x]) => `${k}:${x}`).join(';');
function cssText() {
  const L = [C0];
  for (const t of M.T) {
    const q = `html[data-theme="${t.id}"]`;
    L.push(`/* ${M.NAMES_RO[t.id]} */`);
    L.push(`${q}{${block(M.base(t, false))}}`);
    for (const m of M.MENUS_L) L.push(`${q}[data-menu="${m}"]{${block(M.menu(t, false, m))}}`);
    L.push(`${q} .dark{${block(Object.assign(M.base(t, true), M.menu(t, true, 'inchis')))}}`);
    L.push(`${q}[data-menu="colorat"] .dark{${block(M.menu(t, true, 'colorat'))}}`);
  }
  // mostrele din cardul „Aspect” (config_page.js, _cfgAspectCard): fundalul deschis, culoarea temei, fundalul inchis; pe clase, nu in style=
  L.push('/* mostrele cardului Aspect */');
  for (const t of M.T) [t.deschis.fundal, t.deschis.accent, t.inchis.fundal].forEach((c, i) =>
    L.push(`.th-dots[data-th="${t.id}"] i:nth-child(${i + 1}){background:${c}}`));
  L.push(C1);
  return L.join('\n');
}
function jsText() {
  const th = M.T.map(t => `{id:'${t.id}',ro:'${M.NAMES_RO[t.id]}',en:'${M.NAMES_EN[t.id]}'}`);
  return [J0,
    '// THEMES: id si numele (ro / en) din cardul „Aspect” (mostrele sunt clase in blocul TEME din styles.css); THEME_MENUS: felurile meniului.',
    'var THEMES=[' + th.join(',\n  ') + '];',
    `var THEME_MENUS=[${M.MENUS_L.map(m => `'${m}'`).join(',')}],THEME_DEFAULT='${M.THEME_DEFAULT}',THEME_MENU_DEFAULT='${M.MENU_DEFAULT}';`,
    J1].join('\n');
}
function put(file, a, b, text, after) {
  const s = fs.readFileSync(file, 'utf8');
  const i = s.indexOf(a), j = s.indexOf(b);
  if (i >= 0 && j > i) return s.slice(0, i) + text + s.slice(j + b.length);
  if (i >= 0 || j >= 0) throw new Error('blocul TEME e rupt in ' + file);
  return after(s, text);
}
const css = put(CSS, C0, C1, cssText(), (s, t) => s.replace(/\n*$/, '\n') + t + '\n');
const pjs = put(PJS, J0, J1, jsText(), (s, t) => {   // dupa PAL_DOC (palette.js), ca sa fie definit inainte de functii
  const k = s.indexOf('// pal(rol)'); if (k < 0) throw new Error('palette.js: nu gasesc „// pal(rol)”');
  return s.slice(0, k) + t + '\n' + s.slice(k);
});
const bad = M.T.flatMap(t => M.checks(t).filter(x => !x.ok).map(x => `${t.id} ${x.mod}: ${x.n} ${x.c} < ${x.prag}`));
if (process.argv.includes('--check')) {
  const ok = css === fs.readFileSync(CSS, 'utf8') && pjs === fs.readFileSync(PJS, 'utf8');
  if (bad.length) console.log('Sub prag:\n' + bad.join('\n'));
  console.log(ok ? 'teme_css: la zi' : 'teme_css: blocurile TEME nu sunt la zi (node dev-tools/eu-tools/teme_css.js)');
  process.exit(ok && !bad.length ? 0 : 1);
}
fs.writeFileSync(CSS, css); fs.writeFileSync(PJS, pjs);
console.log(`teme_css: ${M.T.length} teme x (${M.MENUS_L.length} meniuri deschis + ${M.MENUS_D.length} inchis) scrise; perechi sub prag: ${bad.length}`);
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
