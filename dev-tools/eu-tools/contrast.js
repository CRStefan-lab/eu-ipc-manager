// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.32 - textul sub pragul de contrast, pe toate paginile din meniu, ambele teme, grupat dupa REGULA din styles.css care ii da
// culoarea (si regula care da fundalul). Pragurile aplicatiei: deschis 4,5:1, intunecat 6,35:1.
//
//   node dev-tools/eu-tools/contrast.js <dist> <out.json> [port] [demo.json]
//
// Masurarea compune fundalurile semitransparente pana la o culoare opaca si sare peste elementele cu gradient (capcanele din
// CLAUDE.md). Sursa culorii: stilul inline al elementului („inline”), altfel ultima regula din foile de stil care se potriveste
// elementului si scrie `color` (cu !important inainte), altfel a celui mai apropiat parinte („mostenit de la ...”). Regula
// gasita se cauta in src/styles.css ca sa i se dea linia; culorile inline se grupeaza dupa valoare. Textul format doar din emoji
// nu se masoara (glifele au culorile lor). E o aproximare a cascadei (specificitatea nu se compara), suficienta
// ca sa arate ce reguli merita reparate.
const fs = require('fs'), path = require('path');
const boot = require('./sync2/boot.js');
const ROOT = path.join(__dirname, '..', '..');
// 1.2 (PLAN_TEME): --theme=<id> si --menu=<alb|nuantat|colorat> aleg tema de culori si meniul (setTheme / setMenuStyle, ca din cardul „Aspect”)
const FLAGS = Object.fromEntries(process.argv.slice(2).filter(a => /^--\w+=/.test(a)).map(a => a.slice(2).split('=')));
const [dist, out, port = 3497, demo = path.join(ROOT, 'dev-tools', 'demo_data_en.json')] = process.argv.slice(2).filter(a => !/^--\w+=/.test(a));
if (!dist || !out) { console.error('usage: contrast.js <dist> <out.json> [port] [demo.json] [--theme=<id>] [--menu=<alb|nuantat|colorat>]'); process.exit(2); }

(async () => {
  const A = await boot(dist, +port, demo); const p = A.p; const res = {};
  try {
    await p.setViewportSize({ width: 1366, height: 768 });
    await p.evaluate(() => { try { Chart.defaults.animation = false } catch (e) {} });
    if (FLAGS.theme || FLAGS.menu) await p.evaluate(([t, m]) => { if (t) setTheme(t); if (m) setMenuStyle(m); }, [FLAGS.theme, FLAGS.menu]);
    await p.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' });
    const pages = await p.evaluate(() => [...document.querySelectorAll('[data-p]')].map(e => e.getAttribute('data-p')));
    // 1.0+ J3 (cererea lui Fable): masurarea e o functie, chemata pe fila implicita si pe fiecare fila secundara a paginii
    const MEASURE = th => {
          const thr = th === 'dark' ? 6.35 : 4.5;
          // 0.34 (randul D) - si color(srgb r g b / a), cum intoarce getComputedStyle un color-mix(): altfel fundalul zilei din calendar
          // (.cal-has-evt) era sarit ca transparent si se masura pe grila (--brd)
          const parse = c => { let m = c.match(/rgba?\(([^)]+)\)/); if (m) { const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1] }
            m = c.match(/color\(srgb ([^)]+)\)/); if (!m) return null; const w = m[1].split(/[ \/]+/).filter(Boolean).map(Number); return [w[0] * 255, w[1] * 255, w[2] * 255, w.length > 3 ? w[3] : 1] };
          const L = c => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4) }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]) };
          // regulile de stil, in ordine, cu cele din @media / @supports
          const rules = []; const walk = rs => { for (const r of rs) { if (r.cssRules && !r.selectorText) walk(r.cssRules); else if (r.selectorText) rules.push(r) } };
          for (const sh of document.styleSheets) { try { walk(sh.cssRules) } catch (e) {} }
          const ruleFor = (el, prop) => {
            if (el.style && el.style.getPropertyValue(prop)) return { sel: 'inline', val: el.style.getPropertyValue(prop) };
            let best = null, bestImp = false;
            for (const r of rules) { const v = r.style.getPropertyValue(prop); if (!v) continue; let ok = false; try { ok = el.matches(r.selectorText) } catch (e) {}
              if (!ok) continue; const imp = r.style.getPropertyPriority(prop) === 'important'; if (bestImp && !imp) continue; best = { sel: r.selectorText, val: v }; bestImp = imp }
            return best;
          };
          const colorSrc = el => { let e = el, up = 0; while (e && e.nodeType === 1) { const r = ruleFor(e, 'color'); if (r) return Object.assign(r, up ? { from: (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '')).slice(0, 60) } : {}); e = e.parentElement; up++ } return { sel: '(implicit)', val: '' } };
          const bgOf = el => { const st = []; let e = el, src = null; while (e && e.nodeType === 1) { const cs = getComputedStyle(e); if (cs.backgroundImage && cs.backgroundImage !== 'none') return { g: 1 };
              const c = parse(cs.backgroundColor); if (c && c[3] > 0) { st.push(c); if (!src) src = ruleFor(e, 'background-color') || ruleFor(e, 'background'); if (c[3] >= 1) break } e = e.parentElement }
            let b = [255, 255, 255]; if (!st.length || st[st.length - 1][3] < 1) b = th === 'dark' ? [15, 23, 42] : [248, 250, 252];
            for (let i = st.length - 1; i >= 0; i--) { const c = st[i]; b = [0, 1, 2].map(k => c[k] * c[3] + b[k] * (1 - c[3])) } return { b, src } };
          const bad = [];
          document.querySelectorAll('#app-mn *').forEach(el => {
            if (!el.offsetParent) return;
            // textul propriu, fara emoji (un emoji are culorile lui; `color` nu-l atinge)
            if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.replace(/[\p{Extended_Pictographic}\uFE0F\u200D\s]/gu, ''))) return;
            const cs = getComputedStyle(el); if (+cs.opacity < 1) return; const fg = parse(cs.color); if (!fg) return;
            const bg = bgOf(el); if (bg.g) return;
            const f = [0, 1, 2].map(k => fg[k] * fg[3] + bg.b[k] * (1 - fg[3])); const a = L(f), b = L(bg.b); const r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
            if (r < thr) bad.push({ t: el.textContent.trim().slice(0, 40), r: Math.round(r * 100) / 100, c: cs.color, color: colorSrc(el), bg: bg.src || { sel: '(fundalul paginii)', val: '' } });
          });
          return bad;
    };
    for (const th of ['light', 'dark']) {
      if ((th === 'dark') !== await p.evaluate(() => !!A.darkMode)) await p.evaluate(() => toggleDark());
      for (const pg of pages) {
        await p.evaluate(x => nav(x), pg); await p.waitForTimeout(700);
        res[th + '/' + pg] = await p.evaluate(MEASURE, th);
        // filele secundare, ca in capture.js: onclick-urile cu tab / view, fara actiuni (stergere, export, import, salvare, reset ...);
        // fiecare se deschide din pagina proaspata, iar un dialog ramas deschis se inchide
        const tabs = await p.evaluate(() => [...document.querySelectorAll('#pc [onclick]')].map(e => e.getAttribute('onclick')).filter(o => /tab|Tab|View|view/.test(o) && !/del|Del|sterg|gen[A-Z]|export|Export|import|Import|save|Save|reset|Reset|wipe|Wipe|print|Print|download|mailto|confirm/.test(o)));
        for (const oc of [...new Set(tabs)].slice(0, 25)) {
          await p.evaluate(x => nav(x), pg); await p.waitForTimeout(300);
          const okc = await p.evaluate(o => { const el = [...document.querySelectorAll('#pc [onclick]')].find(e => e.getAttribute('onclick') === o); if (!el) return false; el.click(); return true; }, oc);
          if (!okc) continue; await p.waitForTimeout(500);
          res[th + '/' + pg + ' [' + oc.slice(0, 40) + ']'] = await p.evaluate(MEASURE, th);
          await p.evaluate(() => { const m = document.getElementById('mov'); if (m && m.classList.contains('sh') && typeof closeM === 'function') closeM(); });
        }
      }
    }
  } finally {
    fs.writeFileSync(out, JSON.stringify(res, null, 1));
    // rezumat: pe regula culorii (cu linia din styles.css), pe tema
    const css = fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8').split('\n');
    const lineOf = sel => { if (sel === 'inline' || sel.charAt(0) === '(') return ''; const first = sel.split(',')[0].trim(); const i = css.findIndex(l => l.indexOf(first + '{') >= 0 || l.indexOf(first + ',') >= 0 || l.indexOf(first + ' {') >= 0); return i >= 0 ? 'styles.css:' + (i + 1) : '' };
    const g = {}; let n = 0;
    for (const [k, list] of Object.entries(res)) { const th = k.split('/')[0]; for (const x of list) { n++;
      const key = (x.color.sel === 'inline' ? 'inline ' + x.color.val : x.color.sel) + (x.color.from ? '  [mostenit de la ' + x.color.from + ']' : '');
      const o = g[key] = g[key] || { light: 0, dark: 0, pages: new Set(), val: x.color.val, min: 99, ex: x.t, bgs: {} };
      o[th]++; o.pages.add(k.split('/')[1]); o.min = Math.min(o.min, x.r); o.bgs[x.bg.sel] = (o.bgs[x.bg.sel] || 0) + 1 } }
    const rows = Object.entries(g).sort((a, b) => (b[1].light + b[1].dark) - (a[1].light + a[1].dark));
    console.log('elemente cu text sub prag: ' + n + ' (deschis ' + Object.values(res).filter((x, i) => Object.keys(res)[i].startsWith('light')).reduce((a, x) => a + x.length, 0) + ', intunecat ' + Object.values(res).filter((x, i) => Object.keys(res)[i].startsWith('dark')).reduce((a, x) => a + x.length, 0) + ')');
    rows.forEach(([k, o]) => { const bg = Object.entries(o.bgs).sort((a, b) => b[1] - a[1])[0];
      console.log([String(o.light + o.dark).padStart(4), 'D' + o.light, 'I' + o.dark, 'min ' + o.min, lineOf(k.split('  [')[0]) || '-', k, o.val, '| fundal: ' + bg[0] + ' (' + bg[1] + ')', '| ' + o.pages.size + ' pag.', '| ex. „' + o.ex + '”'].join('  ')) });
    await A.close();
  }
})();
