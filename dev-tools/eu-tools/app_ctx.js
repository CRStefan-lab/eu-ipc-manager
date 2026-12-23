// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.42 (Q0) - toata aplicatia intr-un context `vm`, fara browser: pentru testele pe logica pura (dev-tools/test_pure.js).
//
//   const { appCtx } = require('./app_ctx.js');
//   const c = appCtx({ lang: 'en' });                  // editia, fara profil
//   const r = appCtx({ lang: 'ro', profile: 'RO' });    // cu profiles/RO.json salvat ca in card (CFG.country_profile + _profileRefresh)
//   c.$('parseDate("15.03.2026")');                      // o expresie evaluata in context (const / let din fisiere sunt vizibile)
//   c.at('2026-03-29T00:30:00', () => c.$('todayISO()')); // ceasul fixat (ora locala a procesului: TZ=Europe/Bucharest, D1)
//
// Ordinea fisierelor e cea din src/index.html (un fisier nou intra singur), fara init.js: e singurul care porneste ceva la
// incarcare (odb() -> IndexedDB, apoi showWizard()). Restul fisierelor ating DOM-ul doar din functii, deci ajung stub-urile de mai
// jos (masurate la investigatie, INVESTIGATIE_0.42.md §1.1): window = contextul cu ascultatori goi, un document minimal (docx cere
// createElement la incarcare), localStorage / sessionStorage in memorie (ui.js le citeste la incarcare), HTMLAnchorElement (FileSaver),
// navigator, location, crypto, setTimeout. Incarcarea dureaza ~0,3 s; un context se foloseste pentru toate testele unei variante.
// Nu se testeaza aici nimic care deseneaza (render, Chart, dialoguri): pentru asta sunt uneltele Playwright.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const REPO = path.join(__dirname, '..', '..'), SRC = path.join(REPO, 'src') + path.sep;

function scriptOrder() {
  const html = fs.readFileSync(SRC + 'index.html', 'utf8');
  return [...html.matchAll(/<script src="((?:js|lib)\/[^"]+)"/g)].map(m => m[1]).filter(f => f !== 'js/init.js');
}

function appCtx(opts) {
  opts = opts || {};
  const ls = {};
  const store = { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; },
    clear: () => { Object.keys(ls).forEach(k => delete ls[k]); }, key: i => Object.keys(ls)[i] || null, get length() { return Object.keys(ls).length; } };
  const el = () => ({ style: {}, setAttribute() {}, appendChild() {}, removeChild() {}, addEventListener() {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, getContext() { return null; } });
  const doc = { readyState: 'complete', getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; },
    getElementsByTagName() { return []; }, addEventListener() {}, removeEventListener() {}, createElement: el, head: el(), body: el(), documentElement: el() };
  const c = { console, setTimeout, clearTimeout, setInterval() { return 0; }, clearInterval() {}, document: doc, navigator: {}, location: { host: '', href: '' },
    localStorage: store, sessionStorage: store, crypto: require('crypto').webcrypto, HTMLAnchorElement: function () {},
    addEventListener() {}, removeEventListener() {}, TextDecoder, TextEncoder };
  c.window = c; c.self = c;
  vm.createContext(c);
  scriptOrder().forEach(f => vm.runInContext(fs.readFileSync(SRC + f, 'utf8'), c, { filename: f }));
  c.$ = expr => vm.runInContext(expr, c);
  // ceasul fixat cat ruleaza fn (acelasi tipar ca withDate din test_xdr_engine.js): new Date() fara argumente si Date.now() dau momentul dat
  vm.runInContext(`var __RealDate=Date;
    function __at(iso,fn){var f=new __RealDate(iso).getTime();
      Date=class extends __RealDate{constructor(...a){super(...(a.length?a:[f]))}static now(){return f}};
      var r,w=false;try{r=fn();if(r&&typeof r.then==='function'){w=true;return r.then(function(v){Date=__RealDate;return v},function(e){Date=__RealDate;throw e})}
      return r}finally{if(!w)Date=__RealDate}}`, c);
  c.at = (iso, fn) => c.__at(iso, fn);
  c.$('CFG.lang=' + JSON.stringify(opts.lang || 'en'));
  if (opts.profile) {
    const p = typeof opts.profile === 'string'
      ? JSON.parse(fs.readFileSync(path.join(REPO, 'profiles', opts.profile + '.json'), 'utf8')).profile : opts.profile;
    c.$('CFG').country_profile = JSON.parse(JSON.stringify(p));
  }
  // 1.0 G0-f: ca in aplicatie (loadCfg -> _cfgRefresh), si fara profil: glosarul depinde de limba (GLOSSARY_EN, benchmarks.js)
  c.$('_profileRefresh();_curRefresh()');
  return c;
}

module.exports = { appCtx, scriptOrder };
