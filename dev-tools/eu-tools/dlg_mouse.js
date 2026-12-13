// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// dlg_mouse.js (trecerea prin dialoguri, D1, 07.12.2026; conditia 6 a lui Fable, lectia K6b) — coliziunile din raportul dlg_geo.js --moved, verificate
// cu mouse-ul si focusul reale in doua build-uri: pentru fiecare element din raport (o regula de stare :hover / :focus / :active / .on peste clasa
// mutata, sau un handler onmouseenter / onmouseover / onfocus scris din cod) aceeasi stare se deschide in A si in B, elementul primeste trecerea
// mouse-ului (hover), apoi click-ul (focus, active), iar stilul calculat (toate proprietatile din dlg_geo.js) se compara intre build-uri, dupa fiecare
// gest si dupa iesirea mouse-ului. Elementul e gasit dupa pozitia lui in lista masurata de dlg_geo (aceeasi structura in ambele build-uri).
// Uz: node dev-tools/eu-tools/dlg_mouse.js <distA> <distB> <raport_moved.json> [--port N]    (iesire 1 daca ceva difera)
'use strict';
const path = require('path'), fs = require('fs');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const { REG, key } = require('./dlg_registry.js');
const { ALLP, HELPERS } = require('./dlg_geo.js');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [distA, distB, rep] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
if (require.main === module && (!distA || !distB || !rep)) { console.error('Uz: node dlg_mouse.js <distA> <distB> <raport_moved.json> [--port N]'); process.exit(2); }
// erorile de pagina din cele doua build-uri: 'niciuna', 'identice' (aceleasi mesaje, de acelasi numar de ori: nu e diferenta) sau 'diferite'
function pageErrVerdict(a, b) { if (!a.length && !b.length) return 'niciuna'; const ms = e => e.slice().sort().join('\n'); return ms(a) === ms(b) ? 'identice' : 'diferite'; }
module.exports = { pageErrVerdict };
if (require.main !== module) return;
const R = JSON.parse(fs.readFileSync(rep, 'utf8'));
// pe stare (fara tema): elementele cu coliziuni de stare sau handlere din cod
// fiecare pereche distincta (element, regula / handler) de cel mult --per ori (implicit 2), in prima stare in care apare
const want = {}, seenL = {}, PER = +opt('--per', 2);
for (const k in R.states) { if (!/\| light$/.test(k)) continue; const sk = k.replace(/ \| light$/, '');
  for (const c of (R.states[k].collisions || [])) if (c.kind !== 'specificitate') {
    const lbl = c.el + ' [' + c.kind + ': ' + (c.kind === 'din cod' ? c.prop : c.rival.split(' (')[0]) + ']';
    if (want[sk] && want[sk][c.i]) continue; if ((seenL[lbl] = (seenL[lbl] || 0) + 1) > PER) continue;
    (want[sk] = want[sk] || {})[c.i] = lbl; } }
const ALL = "(function(root){var el=root==='__last'?document.body.lastElementChild:document.querySelector(root);return [el].concat([].slice.call(el.querySelectorAll('*'))).filter(function(e){return !/^(SCRIPT|STYLE|TEMPLATE)$/.test(e.tagName)&&(e.tagName!=='OPTION'||e.hasAttribute('style')||e.hasAttribute('class'))})})";
(async () => {
  const port = +opt('--port', 3950 + Math.floor(Math.random() * 200));
  const lang0 = R.langs && R.langs[0] || 'en', w0 = R.widths && R.widths[0] || 1280;
  const [A, B] = await Promise.all([boot(distA, port, path.join(__dirname, '..', 'demo_data_en.json')), boot(distB, port + 1, path.join(__dirname, '..', 'demo_data_en.json'))]);
  let bad = 0, n = 0;
  try {
    for (const X of [A, B]) { await X.p.setViewportSize({ width: w0, height: 900 }); await X.p.evaluate(async ([l, H]) => { (0, eval)(H); if (CFG.lang !== l) { CFG.lang = l; updateMO(); updateLangUI(); } nav('dashboard'); await new Promise(r => setTimeout(r, 800)); }, [lang0, HELPERS]);
      await X.p.evaluate(() => { const st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.appendChild(st); }); }
    for (const sk of Object.keys(want)) {
      const [fn, sn, lang, w] = sk.split(' | ');
      const e = REG.find(x => x.fn === fn), st = e && e.states.find(s => s[0] === sn); if (!st) { console.log('  ? ' + sk + ': starea nu e in registru'); bad++; continue; }
      for (const dk of [false, true]) {
        for (const [i, lbl] of Object.entries(want[sk])) {
          const res = [];
          for (const X of [A, B]) {
            const p = X.p;
            await p.mouse.move(2, 2);
            await p.evaluate(async ([pg, js, dk]) => { if (pg) { nav(pg); await new Promise(r => setTimeout(r, 900)); } await (0, eval)('(async()=>{' + js + '})()'); await new Promise(r => setTimeout(r, 500)); A.darkMode = dk; applyDark(); }, [e.page || '', st[1], dk]);
            const h = await p.evaluateHandle(([f, r, i]) => (0, eval)(f)(r)[+i], [ALL, e.root, i]);
            const read = () => h.evaluate((el, P) => { const s = getComputedStyle(el); return P.map(k => s[k]).join('|') + '|' + s.color + '|' + s.backgroundColor; }, ALLP);
            const out = { rest: await read() };
            try { await h.hover({ timeout: 3000 }); await p.waitForTimeout(150); out.hover = await read(); } catch (x) { out.hover = 'nu se poate trece mouse-ul: ' + String(x.message).split('\n')[0]; }
            try { await h.click({ timeout: 3000 }); await p.waitForTimeout(150); out.click = await read(); } catch (x) { out.click = 'nu se poate apasa: ' + String(x.message).split('\n')[0]; }
            await p.mouse.move(2, 2); await p.waitForTimeout(150); out.leave = await read();
            await h.dispose();
            await p.evaluate(async c => { try { await (0, eval)('(async()=>{' + c + '})()'); } catch (x) {} try { if (window.__restore) window.__restore(); } catch (x) {} try { closeM(); } catch (x) {} const o = document.getElementById('abg-ov'); if (o) o.remove(); }, e.close || 'closeM()');
            res.push(out);
          }
          n++;
          const diff = ['rest', 'hover', 'click', 'leave'].filter(g => res[0][g] !== res[1][g]);
          const changed = ['hover', 'click'].filter(g => res[0][g] !== res[0].rest);
          if (diff.length) { bad++; console.log('DIFERA  ' + sk + ' | ' + (dk ? 'dark' : 'light') + ' | #' + i + ' ' + lbl + ': ' + diff.join(', '));
            for (const g of diff) { const a = res[0][g].split('|'), b = res[1][g].split('|'), names = ALLP.concat(['color', 'backgroundColor']); a.forEach((v, j) => { if (v !== b[j]) console.log('        ' + g + ' ' + names[j] + ': ' + v + ' -> ' + b[j]); }); } }
          else console.log('  OK  ' + sk + ' | ' + (dk ? 'dark' : 'light') + ' | #' + i + ' ' + lbl + (changed.length ? '  (in A si in B se schimba la: ' + changed.join(', ') + ')' : '  (nu se schimba la hover / click)'));
        }
      }
    }
    // o eroare de pagina e diferenta doar cand nu apare la fel in ambele build-uri (cererea lui Fable, nota 417c713: aceeasi eroare existenta in A
    // si in B — de exemplu un onblur pe o fisa deja golita — nu tine de trecere)
    const v = pageErrVerdict(A.errors, B.errors);
    if (v === 'identice') console.log('erori de pagina identice in A si in B (existente, nu sunt diferenta): ' + [...new Set(A.errors)].join(' / '));
    else if (v === 'diferite') { bad++; console.log('ERORI DE PAGINA DIFERITE: A ' + (A.errors.join(' / ') || '—') + ' | B ' + (B.errors.join(' / ') || '—')); }
  } finally { await A.close(); await B.close(); }
  console.log(n + ' verificari (element x tema), ' + bad + ' diferite.'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
