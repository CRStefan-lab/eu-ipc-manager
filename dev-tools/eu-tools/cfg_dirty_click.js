// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// cfg_dirty_click.js (refacerea vizuala, J8a) — marcajul „nesalvat” din Configurare, prin tastare reala, pe fiecare card cu buton de salvare:
//   pe fiecare fila (Spital, Tara, Introducere date, Fisiere si backup, AI, Preferinte), pe fiecare card .pn care are un buton de salvare si un camp pe care
//   _cfgDirtyInit il urmareste (input text / numar / data / select / textarea, fara cele de cautare, filtrare, salvare directa), pagina se
//   redeseneaza curat, apoi se scrie in primul camp (un caracter, sau alta optiune a listei):
//   - cardul primeste .cfg-dirty si eticheta .cfg-dirty-bdg („unsaved” / „nesalvat”), iar _cfgHasDirty() e adevarat;
//   - navigarea spre alta pagina intreaba (confirm); refuzul lasa pagina pe Configurare, cu cardul tot nesalvat;
//   - la ultimul card de pe fila: acceptul duce pe pagina ceruta.
//   Grupele pliate (Introducere date) se deschid inainte de proba (J8a2). Nimic nu se salveaza (nu se apasa niciun buton de salvare). Iese cu 1
//   daca pica ceva.
// Uz: node dev-tools/eu-tools/cfg_dirty_click.js <dist> <port> [demo.json]
'use strict';
const path = require('path');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const [dist, port, demo] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node cfg_dirty_click.js <dist> <port> [demo.json]'); process.exit(2); }
let fail = 0, pass = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('FAIL  ' + name + '  ->  ' + g + '   (asteptat: ' + w + ')'); } };
(async () => {
  const A = await boot(dist, +port, demo || path.join(__dirname, '..', 'demo_data_en.json')); const p = A.p;
  let lastDialog = null;
  p.removeAllListeners('dialog');
  p.on('dialog', d => { lastDialog = d.message(); (p._acceptNext ? d.accept() : d.dismiss()); });
  try {
    for (const tab of ['spital', 'tara', 'dateintro', 'date', 'ai', 'pref']) {
      const fresh = async () => { await p.evaluate(async t => { document.querySelectorAll('#app-mn .pn.cfg-dirty').forEach(x => x.classList.remove('cfg-dirty'));
        if (A.page !== 'config') nav('config'); _cfgTab = t; await render(); }, tab); await p.waitForTimeout(500);
        // J8a2 (Fable): grupele din Introducere date sunt pliate (_setupCfgIntroCollapse, dupa randare); se deschid, ca proba sa le prinda si pe ele
        await p.evaluate(() => { document.querySelectorAll('#app-mn .pn-collapsed').forEach(e => e.classList.remove('pn-collapsed')); document.querySelectorAll('#app-mn details').forEach(d => d.open = true); });
        await p.waitForTimeout(150); };
      await fresh();
      // cardurile cu buton de salvare si cu un camp urmarit; indexul campului in document
      const cards = await p.evaluate(() => {
        const excl = /save|_setSecResp|toggleProbeApplicability|render\(|Filter|search/i;
        return [...document.querySelectorAll('#app-mn .pn')].map((pn, i) => {
          if (!pn.querySelector('button[onclick*="ave"]')) return null;
          const f = [...pn.querySelectorAll('input,select,textarea')].find(t => t.offsetParent && t.type !== 'file' && t.type !== 'checkbox' && t.type !== 'radio' && !t.disabled && !t.readOnly &&
            !excl.test((t.getAttribute('onchange') || '') + (t.getAttribute('oninput') || '')) && (t.tagName !== 'SELECT' || t.options.length > 1));
          if (!f) return null;
          f.setAttribute('data-cdc', String(i));
          return { i, title: ((pn.querySelector('.ph h3') || pn).innerText || '').trim().split('\n')[0].slice(0, 50), tag: f.tagName, type: f.type || '' };
        }).filter(Boolean);
      });
      console.log('== ' + tab + ': ' + cards.length + ' carduri cu salvare si camp urmarit');
      for (let k = 0; k < cards.length; k++) {
        const c = cards[k];
        await fresh();
        // fresh redeseneaza; campul se cauta din nou dupa pozitia cardului
        const sel = await p.evaluate(i => { const pn = document.querySelectorAll('#app-mn .pn')[i]; if (!pn) return null;
          const excl = /save|_setSecResp|toggleProbeApplicability|render\(|Filter|search/i;
          const f = [...pn.querySelectorAll('input,select,textarea')].find(t => t.offsetParent && t.type !== 'file' && t.type !== 'checkbox' && t.type !== 'radio' && !t.disabled && !t.readOnly &&
            !excl.test((t.getAttribute('onchange') || '') + (t.getAttribute('oninput') || '')) && (t.tagName !== 'SELECT' || t.options.length > 1));
          if (!f) return null; f.setAttribute('data-cdc', 'x'); return f.tagName; }, c.i);
        if (!sel) { ok(tab + ' / ' + c.title + ': campul se regaseste dupa redesenare', false, true); continue; }
        const h = p.locator('#app-mn [data-cdc="x"]');
        if (sel === 'SELECT') { const v = await h.evaluate(e => { const o = [...e.options].find(o => o.value !== e.value); return o ? o.value : null; }); await h.selectOption(v); }
        else if (c.type === 'date') { await h.fill('2026-01-15'); await h.dispatchEvent('change'); }
        else if (c.type === 'number') { await h.focus(); await p.keyboard.type('7'); await h.dispatchEvent('change'); }
        else { await h.focus(); await p.keyboard.press('End'); await p.keyboard.type('x'); }
        await p.waitForTimeout(200);
        const st = await p.evaluate(i => { const pn = document.querySelectorAll('#app-mn .pn')[i]; return [!!pn && pn.classList.contains('cfg-dirty'), !!pn && !!pn.querySelector('.ph .cfg-dirty-bdg'), _cfgHasDirty()]; }, c.i);
        ok(tab + ' / ' + c.title + ': cardul e marcat nesalvat (clasa, eticheta, _cfgHasDirty)', st, [true, true, true]);
        lastDialog = null; p._acceptNext = false;
        await p.evaluate(() => { nav('dashboard'); }); await p.waitForTimeout(300);
        ok(tab + ' / ' + c.title + ': navigarea intreaba; refuzul lasa Configurarea si cardul nesalvat',
          [!!lastDialog, await p.evaluate(() => A.page), await p.evaluate(i => { const pn = document.querySelectorAll('#app-mn .pn')[i]; return !!pn && pn.classList.contains('cfg-dirty'); }, c.i)], [true, 'config', true]);
        if (k === cards.length - 1) {
          lastDialog = null; p._acceptNext = true;
          await p.evaluate(() => { nav('dashboard'); }); await p.waitForTimeout(500);
          ok(tab + ': acceptul duce pe pagina ceruta', [!!lastDialog, await p.evaluate(() => A.page)], [true, 'dashboard']);
          p._acceptNext = false;
        }
      }
    }
    ok('erori de pagina', A.errors, []);
  } finally { await A.close(); }
  console.log(pass + ' OK, ' + fail + ' esuate.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
