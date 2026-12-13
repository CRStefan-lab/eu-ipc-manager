// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// dlg_close.js (trecerea prin dialoguri, D1, 07.12.2026) — caile de inchidere ale dialogurilor unui grup, prin mouse si tastatura reale, in doua
// build-uri: fiecare stare din dlg_registry.js (--group / --only) se deschide si se inchide pe rand prin
//   x       butonul de inchidere al dialogului (#mov .mh .cx, sau in afara lui #mov primul buton cu aria-label Close / Inchide sau „×”);
//   esc     tasta Escape;
//   afara   click pe fundal, in coltul ferestrei;
//   nesalvat  o litera scrisa in primul camp de text vizibil, apoi x: apare avertismentul „date nesalvate” (#unsaved-warning)?
// Pe fiecare cale se noteaza daca radacina dialogului a disparut (sau nu se mai vede). Rezultatele se compara intre build-uri: o diferenta e o
// regresie (trecerea D1–D5 nu schimba comportamentul). Fara al doilea build, tipareste doar rezultatele.
// Uz: node dev-tools/eu-tools/dlg_close.js <distA> [<distB>] [--group D1] [--only fn1,fn2] [--lang en] [--port N]   (iesire 1 la o diferenta)
'use strict';
const path = require('path');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const { REG } = require('./dlg_registry.js');
const { HELPERS } = require('./dlg_geo.js');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
if (!pos.length) { console.error('Uz: node dlg_close.js <distA> [<distB>] [--group D1] [--only …] [--lang en]'); process.exit(2); }
const grp = opt('--group', ''), only = (opt('--only', '') || '').split(',').filter(Boolean), lang = opt('--lang', 'en');
const list = REG.filter(e => (!grp || e.group === grp) && (!only.length || only.includes(e.fn)));
async function runOne(dist, port) {
  const A = await boot(dist, port, path.join(__dirname, '..', 'demo_data_en.json')); const p = A.p, out = {};
  try {
    await p.setViewportSize({ width: 1280, height: 900 });
    await p.evaluate(async ([l, H]) => { (0, eval)(H); if (CFG.lang !== l) { CFG.lang = l; updateMO(); updateLangUI(); } nav('dashboard'); await new Promise(r => setTimeout(r, 800)); }, [lang, HELPERS]);
    const shown = root => p.evaluate(r => { const e = r === '__last' ? null : document.querySelector(r); if (r === '#mov') return e.classList.contains('sh'); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'; }, root);
    const cleanup = c => p.evaluate(async c => { try { await (0, eval)('(async()=>{' + c + '})()'); } catch (x) {} try { if (window.__restore) window.__restore(); } catch (x) {} try { closeM(); } catch (x) {} ['abg-ov', 'bio-att-popup', 'user-menu', 'unsaved-warning'].forEach(i => { const d = document.getElementById(i); if (d) d.remove(); });
      try { document.getElementById('notif-dd').classList.remove('sh'); closeSyncMenu(); hideGen(); closeCalPopup && closeCalPopup(); hideWizard && document.getElementById('wiz-ov').style.display !== 'none' && hideWizard(); } catch (x) {} }, c || 'closeM()');
    for (const e of list) for (const [sn, js] of e.states) {
      const r = {};
      for (const way of ['x', 'esc', 'afara', 'nesalvat']) {
        try {
          await p.mouse.move(640, 450);
          if (e.page) await p.evaluate(async pg => { nav(pg); await new Promise(r => setTimeout(r, 900)); }, e.page);
          await p.evaluate(js => (0, eval)('(async()=>{' + js + '})()'), js); await p.waitForTimeout(500);
          if (!(await shown(e.root))) { r[way] = 'nu s-a deschis'; continue; }
          if (way === 'nesalvat') {
            const typed = await p.evaluate(r => { const root = r === '#mov' ? document.getElementById('mdc') : document.querySelector(r); const f = root && [...root.querySelectorAll('input[type=text],input:not([type]),textarea')].find(i => i.offsetParent && !i.disabled && !i.readOnly); if (!f) return false; f.focus(); return true; }, e.root);
            if (!typed) { r[way] = 'fara camp'; await cleanup(e.close); continue; }
            await p.keyboard.type('x'); await p.waitForTimeout(100);
          }
          if (way === 'x' || way === 'nesalvat') {
            const sel = await p.evaluate(r => { if (r === '#mov') return '#mov .mh .cx'; const root = document.querySelector(r); if (!root) return null;
              const b = [...root.querySelectorAll('button')].find(b => /^(close|inchide)$/i.test(b.getAttribute('aria-label') || '') || /^[×✕]$/.test(b.textContent.trim()) || b.querySelector('[data-icon="x"],svg.lucide-x'));
              if (!b) return null; b.setAttribute('data-dlg-close', '1'); return '[data-dlg-close="1"]'; }, e.root);
            if (!sel) { r[way] = 'fara buton x'; await cleanup(e.close); continue; }
            await p.click(sel, { timeout: 3000 });
          } else if (way === 'esc') await p.keyboard.press('Escape');
          else if (e.overlay) {   // D5-0 (observatia lui Fable de la D4): click pe fundalul propriu (#cal-pop-ov), intr-un punct din afara dialogului
            const pt = await p.evaluate(([o, r]) => { const ov = document.querySelector(o), a = ov.getBoundingClientRect();
              // primul punct dintr-o grila peste fundal in care elementul de deasupra e chiar fundalul (nu dialogul, nu bara de sus / laterala)
              for (let fy = 0.05; fy < 1; fy += 0.1) for (let fx = 0.05; fx < 1; fx += 0.1) { const x = a.left + a.width * fx, y = a.top + a.height * fy;
                if (document.elementFromPoint(x, y) === ov) return [x, y]; } return null; }, [e.overlay, e.root]);
            if (!pt) { r[way] = 'fara punct pe fundal'; await cleanup(e.close); continue; }
            await p.mouse.click(pt[0], pt[1]);
          } else await p.mouse.click(3, 3);
          await p.waitForTimeout(300);
          r[way] = (await shown(e.root) ? 'ramane deschis' : 'inchis') + (way === 'nesalvat' ? (await p.evaluate(() => !!document.getElementById('unsaved-warning')) ? ', avertisment' : ', fara avertisment') : '');
        } catch (x) { r[way] = 'eroare: ' + String(x.message).split('\n')[0].slice(0, 80); }
        await cleanup(e.close); await p.waitForTimeout(100);
      }
      out[e.fn + ' | ' + sn] = r;
    }
    out.__errors = A.errors.slice();
  } finally { await A.close(); }
  return out;
}
(async () => {
  const port = +opt('--port', 4000 + Math.floor(Math.random() * 200));
  const res = await Promise.all(pos.slice(0, 2).map((d, i) => runOne(d, port + i)));
  let bad = 0; const keys = Object.keys(res[0]).filter(k => k !== '__errors');
  for (const k of keys) {
    const a = res[0][k], b = res[1] && res[1][k], s = w => a[w] + (b && b[w] !== a[w] ? '  ≠  ' + b[w] : '');
    const d = b && ['x', 'esc', 'afara', 'nesalvat'].some(w => a[w] !== b[w]); if (d) bad++;
    console.log((d ? 'DIFERA ' : '  OK   ') + k + ':  x ' + s('x') + ' | esc ' + s('esc') + ' | afara ' + s('afara') + ' | nesalvat ' + s('nesalvat'));
  }
  res.forEach((r, i) => { if (r.__errors.length) { bad++; console.log('erori de pagina (' + pos[i] + '): ' + r.__errors.join(' / ')); } });
  console.log(keys.length + ' stari' + (res[1] ? ', ' + bad + ' diferite intre build-uri' : '') + '.');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
