// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.36 - tastarea unei date, cifra cu cifra, in cele 11 campuri reparate (Autocontrol: data recoltarii; Instruire: filtrele De la /
// Pana la; Biocide: data emiterii si data expirarii avizului, in panoul din pagina, in dialogul produsului, in dialogul miscarii si
// in dialogul editBioAvize — ultimele doua de la 0.36 (1b)) si, de la 0.38 R, al 12-lea: data studiului PPS (CPIAAM 14.20).
// La PPS campul salveaza direct in baza (savePPSMeta -> pt), deci spionul noteaza si pt(); retinut = ultima data scrisa in baza.
// Chrome trimite „change” la fiecare cifra a anului, deci „2026” trece prin 0002, 0020, 0202: in tot acest timp campul nu se
// redeseneaza, nu se salveaza (saveCfg), nu trece prin _autoFixYear si nu i se scrie value. Al doilea scenariu: anul scurt („26”) si
// Tab -> 2026 la iesirea din camp. La Autocontrol, luna si trimestrul se completeaza doar cu anul intreg.
//   node dev-tools/eu-tools/date_typing.js <dist> <port> [demo.json]     (iesire 1 daca pica ceva)
const path = require('path');
const boot = require('./sync2/boot.js');
const DIST = process.argv[2], PORT = +process.argv[3] || 3490;
const DEMO = process.argv[4] || path.join(__dirname, '..', 'demo_data.json');
const WANT = '2026-07-13';
let KEYS = '13072026', SHORT = '130726';   // ordinea segmentelor o da browserul (ro-RO: zi.luna.an; Chromium headless: luna/zi/an), vezi segOrder

// spionii: render, saveCfg, _autoFixYear si setter-ul value al campului; fiecare apel se noteaza cu cifra la care a venit
const SPY = () => {
  window.__dt = { key: '', log: [] };
  ['render', 'saveCfg', '_autoFixYear', '_bioKeepAndRerender', 'pt'].forEach(n => {
    const f = window[n]; if (typeof f !== 'function' || f.__spy) return;
    const w = function () { window.__dt.log.push(n + '@' + window.__dt.key); if (n === 'pt' && arguments[0] === 'pps' && arguments[1] && arguments[1].type === 'study_meta') window.__dtPps = arguments[1].study_date;
      return f.apply(this, arguments); }; w.__spy = 1; window[n] = w;
  });
  const D = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  if (!D.set.__spy) {
    const set = function (v) { if (this.type === 'date' && this.__watch) window.__dt.log.push('value=@' + window.__dt.key); return D.set.call(this, v); };
    set.__spy = 1; Object.defineProperty(HTMLInputElement.prototype, 'value', { get: D.get, set, configurable: true });
  }
};

// selectorii prind si handlerul vechi (0.35: CFG.biocide_products[0].avize[0].<camp>=this.value;...), ca acelasi script sa ruleze ca
// control pe build-ul nereparat
const PANEL = fld => 'input[type=date][onchange^="_bioAvizDate(this,0,0,\'' + fld + '\')"], input[type=date][onchange^="CFG.biocide_products[0].avize[0].' + fld + '="]';
const SAVEONLY = fld => '#mdc input[type=date][onchange="_bioAvizDate(this,0,0,\'' + fld + '\',null,\'save\')"], #mdc input[type=date][onchange="CFG.biocide_products[0].avize[0].' + fld + '=this.value;saveCfg()"]';
// open: deschide locul campului; sel: selectorul campului; state: ce a retinut aplicatia (filtru / CFG / campul insusi)
const FIELDS = [
  { name: 'Autocontrol — data recoltarii', open: async p => { await p.evaluate(() => { nav('autocontrol') }); await p.waitForTimeout(600); await p.evaluate(() => editAuto(null)); await p.waitForTimeout(500) },
    sel: '#f-auto-dt', state: () => { const g = id => (document.getElementById(id) || {}).value; return g('f-auto-dt') + ' luna=' + g('f-auto-mo') + ' trim=' + g('f-auto-q') }, mo: true },
  { name: 'Instruire — De la', keepFocus: true, open: async p => { await p.evaluate(() => { _instrFilters = { sec: '', dateFrom: '', dateTo: '', search: '' }; nav('instruire') }); await p.waitForTimeout(700) },
    sel: 'input[type=date][onchange*="dateFrom"]', state: () => _instrFilters.dateFrom },
  { name: 'Instruire — Pana la', keepFocus: true, open: async p => { await p.evaluate(() => { _instrFilters = { sec: '', dateFrom: '', dateTo: '', search: '' }; nav('instruire') }); await p.waitForTimeout(700) },
    sel: 'input[type=date][onchange*="dateTo"]', state: () => _instrFilters.dateTo },
  ...['date_issued', 'date_expiry'].map(fld => ({ name: 'Biocide, panoul de avize — ' + fld,
    open: async p => { await p.evaluate(() => { nav('biocide') }); await p.waitForTimeout(800); await p.evaluate(() => { if (typeof bioExpandAll === 'function') bioExpandAll() }); await p.waitForTimeout(600);
      // panoul e un <details> inchis implicit: se deschide cel al campului (produsul 0, avizul 0)
      await p.evaluate(sel => { const i = document.querySelector(sel); const d = i && i.closest('details'); if (d) d.open = true }, PANEL(fld)); await p.waitForTimeout(300) },
    sel: PANEL(fld), state: new Function('return CFG.biocide_products[0].avize[0].' + fld) })),
  ...['date_issued', 'date_expiry'].map(fld => ({ name: 'Biocide, dialogul produsului — ' + fld,
    open: async p => { await p.evaluate(() => { nav('biocide') }); await p.waitForTimeout(700); await p.evaluate(() => bioEditProduct(CFG.biocide_products[0].id)); await p.waitForTimeout(600) },
    sel: '#mdc input[type=date][onchange*="\'' + fld + '\',"]:not([onchange*="\'save\'"]), #mdc input[type=date][onchange^="CFG.biocide_products[0].avize[0].' + fld + '=this.value;_bioKeep"]', state: new Function('return CFG.biocide_products[0].avize[0].' + fld) })),
  // 0.36 (1b): dialogul miscarii (_renderBioAvizeInDialog, din editBio pe o miscare a produsului 0) si dialogul editBioAvize
  // (_renderBioAvizeRows); acolo campul doar salveaza, fara redesenare. Selectorul prinde si handlerul vechi (=this.value;saveCfg()).
  ...['date_issued', 'date_expiry'].map(fld => ({ name: 'Biocide, dialogul miscarii — ' + fld,
    open: async p => { await p.evaluate(() => { nav('biocide') }); await p.waitForTimeout(700);
      await p.evaluate(async () => { const r = (await ga('biocide')).find(x => x.product_id === CFG.biocide_products[0].id); await editBio(r ? r.id : null) }); await p.waitForTimeout(600) },
    sel: SAVEONLY(fld), state: new Function('return CFG.biocide_products[0].avize[0].' + fld) })),
  ...['date_issued', 'date_expiry'].map(fld => ({ name: 'Biocide, dialogul editBioAvize — ' + fld,
    open: async p => { await p.evaluate(() => { nav('biocide') }); await p.waitForTimeout(700); await p.evaluate(() => editBioAvize(0)); await p.waitForTimeout(500) },
    sel: SAVEONLY(fld), state: new Function('return CFG.biocide_products[0].avize[0].' + fld) })),
  // 0.38 R: data studiului PPS (pagina PPS, „Metadata studiu”); fiecare scenariu porneste de la data goala in baza
  { name: 'PPS — data studiului', open: async p => { await p.evaluate(async () => { nav('pps'); const r = (await ga('pps')).find(x => x.year === A.year && x.type === 'study_meta');
      if (r) { r.study_date = ''; await pt('pps', r, true) } window.__dtPps = undefined; await render() }); await p.waitForTimeout(700) },
    sel: '#pps-meta-date', state: () => String(window.__dtPps) }
];

async function typeField(p, F, keys, tab) {
  await F.open(p);
  const n = await p.$$eval(F.sel, x => x.length);
  if (!n) return { ok: false, why: 'campul nu s-a gasit (' + F.sel + ')' };
  await p.evaluate(SPY);
  const mo0 = F.mo ? await p.evaluate(F.state) : null;
  await p.evaluate(s => { const i = document.querySelector(s); i.__watch = 1; i.focus(); window.__dt.log = [] }, F.sel);
  // segmentul zilei: Home pune cursorul pe primul segment al campului nativ
  await p.keyboard.press('Home');
  const rows = [];
  for (let k = 0; k < keys.length; k++) {
    await p.evaluate(c => { window.__dt.key = c }, String(k + 1));
    await p.keyboard.type(keys[k]); await p.waitForTimeout(120);
    rows.push(await p.evaluate(([s, st]) => { const i = document.querySelector(s); return { v: i ? i.value : '(lipsa)', foc: !!i && document.activeElement === i, st: new Function('return (' + st + ')()')() } }, [F.sel, F.state.toString()]));
  }
  // cu anul scurt, primul Tab ramane in camp (Chrome); se apasa pana iese focusul, cel mult de 3 ori
  if (tab) { await p.evaluate(() => { window.__dt.key = 'blur' });
    for (let t = 0; t < 3 && await p.evaluate(s => document.activeElement === document.querySelector(s), F.sel); t++) { await p.keyboard.press('Tab'); await p.waitForTimeout(400) } }
  const fin = await p.evaluate(([s, st]) => { const i = document.querySelector(s); return { v: i ? i.value : '(lipsa)', st: new Function('return (' + st + ')()')(), log: window.__dt.log.slice() } }, [F.sel, F.state.toString()]);
  // cat timp anul nu e intreg (cifrele 5 .. ultima-1, si ultima cand anul e scurt) nu are voie sa vina nimic
  const lastTyping = tab ? keys.length : keys.length - 1;
  const bad = fin.log.filter(x => { const k = +x.split('@')[1]; return k >= 5 && k <= lastTyping });
  // 1.0 G5-h (K6): la filtrele Instruirii focusul ramane si DUPA ultima cifra (redesenarea il pune inapoi); pana la 1.0 se pierdea atunci
  const lostFocus = rows.slice(0, lastTyping).some(r => !r.foc) || (!!F.keepFocus && !tab && !rows[rows.length - 1].foc);
  const st = String(fin.st), stOk = F.mo ? st === WANT + ' luna=7 trim=3' : st === WANT;
  const moEarly = F.mo && rows.slice(0, lastTyping).some(r => r.st !== mo0.replace(/^[^ ]*/, r.v));
  const ok = !bad.length && !lostFocus && fin.v === WANT && stOk && !moEarly;
  return { ok, rows, fin, bad, lostFocus, moEarly, why: ok ? '' : [bad.length ? 'apeluri in timpul tastarii: ' + bad.join(' ') : '', lostFocus ? 'focus pierdut' : '', fin.v !== WANT ? 'valoare ' + fin.v : '', !stOk ? 'retinut: ' + st : '', moEarly ? 'luna/trimestrul completate inainte de anul intreg' : ''].filter(Boolean).join('; ') };
}

(async () => {
  const A = await boot(DIST, PORT, DEMO); const p = A.p; let fail = 0;
  const lang = await p.evaluate(() => CFG.lang + ' / ' + (((window.COUNTRY || {}).app || {}).name || 'CPIAAM ' + (typeof APP_VERSION !== 'undefined' ? APP_VERSION : '')));
  // segOrder: un camp de proba, in afara aplicatiei; „02 03 2026” tastat da 2026-02-03 (luna intai) sau 2026-03-02 (ziua intai)
  await p.evaluate(() => { const i = document.createElement('input'); i.type = 'date'; i.id = '__dt_probe'; document.body.appendChild(i); i.focus() });
  await p.keyboard.press('Home'); await p.keyboard.type('02032026');
  const probe = await p.evaluate(() => { const i = document.getElementById('__dt_probe'), v = i.value; i.remove(); return v });
  if (probe === '2026-02-03') { KEYS = '07132026'; SHORT = '071326' } else if (probe !== '2026-03-02') throw new Error('ordinea segmentelor necunoscuta: ' + probe);
  console.log('Ordinea segmentelor: ' + (probe === '2026-02-03' ? 'luna / zi / an' : 'zi / luna / an'));
  console.log('Editia: ' + lang + ' (' + DIST + ')');
  for (const F of FIELDS) for (const [label, keys, tab] of [['anul intreg (13.07.2026)', KEYS, false], ['anul scurt (13.07.26) + Tab', SHORT, true]]) {
    // fiecare scenariu porneste de la avizul gol, ca sa nu depinda de cel dinainte
    await p.evaluate(() => { try { closeM() } catch (e) {} const a = CFG.biocide_products[0].avize[0]; a.date_issued = ''; a.date_expiry = '' });
    const r = await typeField(p, F, keys, tab);
    if (!r.ok) fail++;
    console.log((r.ok ? '  OK  ' : 'FAIL  ') + F.name + ' — ' + label + (r.ok ? '' : '  ->  ' + r.why));
    if (!r.ok || process.env.DT_VERBOSE) (r.rows || []).forEach((x, i) => console.log('        ' + keys[i] + '  ' + x.v + '  focus=' + x.foc + '  retinut=' + x.st));
    if (r.fin && process.env.DT_VERBOSE) console.log('        final ' + r.fin.v + ' retinut=' + r.fin.st + ' apeluri=' + r.fin.log.join(' '));
  }
  if (A.errors.length) { console.log('Erori in pagina: ' + A.errors.join(' | ')); fail++ }
  console.log(fail ? fail + ' esuate.' : 'Toate trec.');
  await A.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('OPRIT: ' + e.stack); process.exit(2) });
