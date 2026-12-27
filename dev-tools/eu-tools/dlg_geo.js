// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// dlg_geo.js (trecerea prin dialoguri, D0, 07.12.2026) — fiecare dialog al aplicatiei, in fiecare stare din dlg_registry.js, masurat element cu
// element si cu textul lui, intr-un build dat; apoi comparatia a doua rulari (conditiile 2–6 ale lui Fable, nota f77fdfa).
// De ce: capture.js nu vede dialogurile, iar page_geo.js masoara o vedere pe rand. Trecerea prin dialoguri (D1–D5) muta stilurile de pe element pe
// clase; criteriul e 0 diferente la toleranta 0 fata de commitul anterior, in ambele limbi, ambele teme si ambele latimi.
//
// 1. Masurarea:  node dev-tools/eu-tools/dlg_geo.js <dist> <iesire.json> [--only fn1,fn2] [--group D1] [--lang en,ro] [--w 1280,390] [--port N]
//                  [--moved <regex>] [--demo <demo.json>]
//    Pentru fiecare limba si latime (cate o pagina, in paralel) deschide fiecare stare, o masoara in tema luminoasa si in cea intunecata (A.darkMode
//    + applyDark, verificat pe body.dark), apoi o inchide. Pe element: cutia (x, y, latime, inaltime) si proprietatile pe care le poate purta un
//    stil mutat pe clasa (lista FULL); pe stare: innerText-ul radacinii. Tranzitiile si animatiile sunt oprite (getComputedStyle in timpul unei
//    tranzitii intoarce valoarea de start). Fisierul de iesire tine data si ora rularii (ora Bucurestiului), data din pagina (todayISO()) si md5-ul
//    build-ului: dialogurile cu termene si calendarul depind de data, deci doua rulari se compara doar din aceeasi zi.
//    --moved <regex>: raportul de coliziuni (conditia 6) — pentru fiecare element cu o clasa care se potriveste (clasele mutate de grup), fiecare
//    proprietate declarata de regula clasei care e declarata si de o regula de stare (:hover, :focus, :focus-visible, :active, :checked, :disabled,
//    .on, .active, .sel) care s-ar aplica elementului in acea stare, sau de o regula fara stare cu specificitate egala sau mai mare; plus elementele
//    cu onmouseover / onmouseenter / onfocus scrise din cod. Acestea se verifica apoi cu mouse-ul real.
// 2. Comparatia: node dev-tools/eu-tools/dlg_geo.js --diff <A.json> <B.json> [--list N]
//    Pe fiecare stare: textul (identic sau cate randuri difera), numarul de elemente si fiecare element pe toate proprietatile, toleranta 0.
//    Avertizeaza cand cele doua rulari sunt din zile diferite. Iesire 1 la orice diferenta, stare lipsa sau stare care nu s-a deschis.
// 3. Lista:      node dev-tools/eu-tools/dlg_geo.js --list-states   (registrul, fara browser)
'use strict';
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { REG, DECLARED, checkRegistry, key } = require('./dlg_registry.js');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const FULL = ['padding', 'margin', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderRadius', 'outline', 'opacity', 'cursor', 'overflow', 'display',
  'textAlign', 'alignItems', 'justifyContent', 'flexGrow', 'flexShrink', 'flexBasis', 'flexWrap', 'flexDirection', 'gap', 'whiteSpace', 'lineHeight', 'listStyle',
  'userSelect', 'visibility', 'position', 'zIndex', 'textTransform', 'letterSpacing', 'boxShadow', 'transform', 'backgroundImage', 'fontStyle', 'fontFamily',
  'textDecorationLine', 'verticalAlign', 'textOverflow', 'wordBreak',
  // D0b (cererea 4 a lui Fable): proprietatile folosite in stilurile inline care nu se vedeau (accent-color, resize, border-collapse, pointer-events)
  // si limitele, citite ca valoare (prin cutie se vad doar cand leaga); latimea, inaltimea si pozitia ca valoare (pe elementele ascunse nu exista cutie)
  'accentColor', 'resize', 'borderCollapse', 'pointerEvents', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'width', 'height', 'top', 'right', 'bottom', 'left',
  'overflowX', 'overflowY', 'gridTemplateColumns', 'gridColumn', 'boxSizing', 'tableLayout'];
// citite cu foaia care opreste tranzitiile si animatiile scoasa pe moment (altfel ar fi mereu „none”); nimic nu se schimba intre timp, deci nu porneste nimic
const UNLOCKED = ['transitionProperty', 'transitionDuration', 'transitionTimingFunction', 'animationName'];
const ALLP = FULL.concat(UNLOCKED);
// proprietatile CSS scrise in stilurile inline si unde le citeste unealta (testul din suita cere ca fiecare proprietate folosita in src/js sa fie aici)
const COVERS = { 'font-size': 'fs', 'font-weight': 'fw', color: 'c', background: 'bg', 'background-color': 'bg', border: 'borderTop', 'border-color': 'borderTop',
  'border-width': 'borderTop', 'border-style': 'borderTop', flex: 'flexGrow', inset: 'top', 'text-decoration': 'textDecorationLine', transition: 'transitionProperty',
  animation: 'animationName', 'animation-delay': 'animationName', font: 'fontFamily', 'list-style': 'listStyle', outline: 'outline', 'grid-template-columns': 'gridTemplateColumns' };
const covered = prop => { if (COVERS[prop]) return COVERS[prop]; const c = prop.replace(/-([a-z])/g, (m, x) => x.toUpperCase()); if (ALLP.includes(c)) return c;
  const m = prop.match(/^(margin|padding)-/); if (m) return m[1]; const b = prop.match(/^border-(top|right|bottom|left)(-|$)/); if (b) return 'border' + b[1][0].toUpperCase() + b[1].slice(1);
  if (/^border-.*radius$/.test(prop)) return 'borderRadius'; return null; };
const today = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Bucharest' });
const RO_PROFILE = JSON.stringify(JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'profiles', 'RO.json'), 'utf8')).profile);

// ── in pagina ──
const HELPERS = `window.__file=async function(sel,name,text){var i=document.querySelector(sel);if(!i)throw new Error('lipseste '+sel);var dt=new DataTransfer();
  dt.items.add(new File([text],name));i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}));if(typeof i.onchange==='function'&&!i.__ch){}
  await new Promise(r=>setTimeout(r,900))};
window.__iaam=function(st,patch){Object.assign(_iaamDraft,patch||{});_iaamStep=st;renderIaamNav();renderIaamSection(st)};
window.__bioP=function(){if(CFG.biocide_products.some(p=>p.id==='dlg_p2'))return;var t=new Date();t.setDate(t.getDate()+10);
  CFG.biocide_products.push({id:'dlg_p2',name:'Produs sintetic cu avize',avize:[{nr:'A-1',date_issued:'2019-01-01',date_expiry:'2020-01-01'},{nr:'A-2',date_issued:'2025-01-01',date_expiry:dateISO(t)}],
    documents:{[BIO_ATT_TYPES[0].key]:[{name:'aviz_sintetic.pdf',data:'data:application/pdf;base64,AA=='}],[BIO_ATT_TYPES[2].key]:[{name:'sds_sintetic.pdf',data:'data:application/pdf;base64,AA=='}]}})};
window.__dddCsv=function(){var s0=CFG.sections[0].name,L=['Sectie;Luna;ATC;Cantitate;Cale;Medic'];
  L.push(';3;J01DD04;5;P;');L.push('Sectie necunoscuta;3;J01CR02;8;O;');L.push(s0+';3;J01XB01;2;P;');L.push(s0+';3;J01XX01;3;;');L.push(s0+';3;J02AA01;1;P;');
  for(var i=0;i<52;i++)L.push(CFG.sections[i%CFG.sections.length].name+';3;J01DD04;'+(10+i)+';P;Dr. Sintetic');return L.join('\\n')};
// D4-0: sterge pe loc o inregistrare sintetica scrisa de o stare (fara marcaj de stergere), ca o rulare in alta ordine sa gaseasca baza neschimbata
window.__rm=async function(s,id){var d=await odb();await new Promise(function(r){var t=_txClose(d,d.transaction(s,'readwrite'));t.objectStore(s).delete(id);t.oncomplete=r;t.onerror=r;t.onabort=r})};
// D4-0: profilul Romaniei (profiles/RO.json) pus doar in memorie, ca dupa „Salveaza” din card, fara scriere in baza si fara raportarile din Calendar;
// __noRO() pune la loc configurarea de dinainte
window.__RO=${RO_PROFILE};
window.__withRO=function(){if(window.__cpSave===undefined)window.__cpSave=CFG.country_profile===undefined?null:CFG.country_profile;var v=profileValidate(JSON.parse(JSON.stringify(window.__RO)),true);if(!v.ok)throw new Error('RO.json: '+v.errors.join(' / '));var q=v.profile;q._modifiedAt='2026-01-01T00:00:00.000Z';CFG.country_profile=q;_cfgRefresh()};
window.__noRO=function(){if(window.__cpSave===undefined)return;if(window.__cpSave===null)delete CFG.country_profile;else CFG.country_profile=window.__cpSave;delete window.__cpSave;_cfgRefresh()};
// D4-0: cheile CFG atinse de o stare (si cele create lenes de aplicatie la deschidere) se noteaza cu __keep(...) inainte; __restore(), chemat de
// unelte dupa fiecare close, pune la loc valoarea de la inceput (o copie) sau sterge cheia daca nu exista
window.__keep=function(){window.__kept=window.__kept||{};for(var i=0;i<arguments.length;i++){var k=arguments[i];if(!(k in window.__kept))window.__kept[k]=(k in CFG)?{v:JSON.stringify(CFG[k])}:null}};
window.__restore=function(){var K=window.__kept||{};for(var k in K){if(K[k]===null)delete CFG[k];else CFG[k]=JSON.parse(K[k].v)}window.__kept={}};
window.__first=async function(s,f){var a=(await ga(s)).filter(f);if(!a.length)throw new Error('demo-ul nu are '+s+' potrivit');return a[0]};`;
function measure(root, F, moved, U) {
  const el = root === '__last' ? document.body.lastElementChild : document.querySelector(root);
  if (!el || !el.getClientRects().length) return { err: 'radacina ' + root + ' lipseste sau nu se vede' };
  // D0b (cererea 3): si elementele ascunse (fara cutie), cu stilul lor calculat; <option> doar cu style / class (altfel liste lungi fara stil propriu)
  const all = [el, ...el.querySelectorAll('*')].filter(e => !/^(SCRIPT|STYLE|TEMPLATE)$/.test(e.tagName) && (e.tagName !== 'OPTION' || e.hasAttribute('style') || e.hasAttribute('class')));
  const r1 = x => Math.round(x * 10) / 10;
  const els = all.map(e => {
    const s = getComputedStyle(e), vis = e.getClientRects().length > 0, b = vis ? e.getBoundingClientRect() : null;
    const o = { t: e.tagName.toLowerCase() + (e.id ? '#' + e.id : ''), cl: typeof e.className === 'string' ? e.className.trim().split(/\s+/).filter(Boolean).join(' ') : (e.getAttribute('class') || ''),
      fs: s.fontSize, fw: s.fontWeight, c: s.color, bg: s.backgroundColor, ex: F.map(k => s[k]).join('|') };
    if (vis) { o.x = r1(b.x); o.y = r1(b.y); o.w = r1(b.width); o.h = r1(b.height); } else o.hid = 1;
    return o;
  });
  // proprietatile de tranzitie / animatie, cu foaia de oprire scoasa pe moment
  const lock = document.getElementById('dlg-noanim'); if (lock && lock.sheet) lock.sheet.disabled = true;
  try { all.forEach((e, i) => { const s = getComputedStyle(e); els[i].ex += '|' + U.map(k => s[k]).join('|'); }); } finally { if (lock && lock.sheet) lock.sheet.disabled = false; }
  const out = { text: el.innerText, els };
  if (moved) {
    const re = new RegExp(moved), STATE = /:(hover|focus-visible|focus-within|focus|active|checked|disabled|enabled|invalid)\b|\.(on|active|sel)\b/;
    const rules = [];
    const flat = list => { for (const r of list) { if (r.type === 1) rules.push(r); else if (r.type === 4 && matchMedia(r.media.mediaText).matches) flat(r.cssRules); else if (r.cssRules) flat(r.cssRules); } };
    for (const sh of document.styleSheets) { try { flat(sh.cssRules); } catch (e) {} }
    const split = s => { const o = []; let d = 0, c = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { o.push(c.trim()); c = ''; } else c += ch; } if (c.trim()) o.push(c.trim()); return o; };
    const spec = s => { let a = 0, b = 0, c = 0; s = s.replace(/:where\([^()]*(\([^()]*\)[^()]*)*\)/g, '');
      s = s.replace(/:(is|not|has)\(([^()]*(\([^()]*\)[^()]*)*)\)/g, (m, f, inner) => { const best = split(inner).map(spec).sort((x, y) => y[0] - x[0] || y[1] - x[1] || y[2] - x[2])[0] || [0, 0, 0]; a += best[0]; b += best[1]; c += best[2]; return ''; });
      a += (s.match(/#[\w-]+/g) || []).length; b += (s.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) || []).length; c += (s.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|::?[\w-]+/g, ' ').match(/(^|[\s>+~])[a-zA-Z][\w-]*/g) || []).length; return [a, b, c]; };
    const ge = (x, y) => x[0] !== y[0] ? x[0] > y[0] : x[1] !== y[1] ? x[1] > y[1] : x[2] >= y[2];
    const props = r => { const o = []; for (let i = 0; i < r.style.length; i++) o.push(r.style[i]); return o; };
    const col = [], seen = new Set();
    for (const [ei, e] of all.entries()) {
      const cls = [...e.classList].filter(c => re.test(c)); if (!cls.length) continue;
      const tag = e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + '.' + [...e.classList].join('.');
      for (const c of cls) {
        const mine = []; for (const r of rules) for (const p of split(r.selectorText)) if (new RegExp('\\.' + c.replace(/-/g, '\\-') + '(?![\\w-])').test(p)) { try { if (e.matches(p)) mine.push([p, r]); } catch (x) {} }
        for (const [mp, mr] of mine) {
          const mprops = new Set(props(mr)), ms = spec(mp);
          for (const r of rules) { if (r === mr) continue;
            for (const p of split(r.selectorText)) {
              const st = STATE.test(p); let m = false;
              try { m = st ? e.matches(p.replace(/:(hover|focus-visible|focus-within|focus|active|checked|disabled|enabled|invalid)\b/g, '').replace(/\.(on|active|sel)\b/g, '').replace(/\s*$/, '') || '*') : e.matches(p); } catch (x) {}
              if (!m) continue; const sp = spec(p); if (!st && !ge(sp, ms)) continue;
              for (const pr of props(r)) if (mprops.has(pr)) { const k = tag + '|' + pr + '|' + p; if (seen.has(k)) continue; seen.add(k);
                col.push({ i: ei, el: tag, cls: '.' + c, prop: pr, moved: mp + ' (' + ms.join(',') + ')', rival: p + ' (' + sp.join(',') + ')', kind: st ? 'stare' : 'specificitate' }); }
            } }
        }
      }
    }
    for (const [ei, e] of all.entries()) for (const a of ['onmouseover', 'onmouseenter', 'onmouseout', 'onmouseleave', 'onfocus', 'onblur']) { const v = e.getAttribute(a); if (v && /style|classList/.test(v)) col.push({ i: ei, el: e.tagName.toLowerCase() + (e.id ? '#' + e.id : ''), cls: '', prop: a, moved: '', rival: v.slice(0, 160), kind: 'din cod' }); }
    out.collisions = col;
  }
  return out;
}
async function run(dist, outFile) {
  const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
  const only = (opt('--only', '') || '').split(',').filter(Boolean), grp = opt('--group', ''), moved = opt('--moved', '');
  const langs = opt('--lang', 'en,ro').split(','), widths = opt('--w', '1280,390').split(',').map(Number), port0 = +opt('--port', 3800 + Math.floor(Math.random() * 300));
  const demo = opt('--demo', path.join(__dirname, '..', 'demo_data_en.json'));
  const list = REG.filter(e => (!only.length || only.includes(e.fn)) && (!grp || e.group === grp));
  const md5 = crypto.createHash('md5').update(fs.readFileSync(path.join(dist, 'index.html'))).digest('hex');
  const t0 = Date.now();
  const combos = []; langs.forEach(l => widths.forEach(w => combos.push([l, w])));
  const parts = await Promise.all(combos.map(async ([lang, w], ci) => {
    const A = await boot(dist, port0 + ci, demo); const p = A.p, res = {};
    try {
      await p.setViewportSize({ width: w, height: 900 });
      await p.evaluate(() => { const st = document.createElement('style'); st.id = 'dlg-noanim'; st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}'; document.head.appendChild(st); });
      const pageToday = await p.evaluate(async ([l, H]) => { (0, eval)(H); if (CFG.lang !== l) { CFG.lang = l; updateMO(); updateLangUI(); } nav('dashboard'); await new Promise(r => setTimeout(r, 800)); return todayISO(); }, [lang, HELPERS]);
      res.__today = pageToday;
      // D4-0 (nota f5860f4 a lui Fable): ce scrie o stare in baza, in CFG sau in A.year trebuie pus la loc de close-ul ei; amprenta de la inceput
      // si de la sfarsit (id-urile fiecarui store, inclusiv cele sterse; CFG; anul; notificarile) se compara
      const snap = () => p.evaluate(async () => { const o = { year: A.year, notif: (A.notifications || []).length }; for (const k of Object.keys(CFG)) o['CFG.' + k] = JSON.stringify(CFG[k]);
        // D5-0 (sugestia lui Fable): si continutul fiecarei inregistrari (o suma pe store) si localStorage, nu doar id-urile
        const h = t => { let x = 5381; for (let i = 0; i < t.length; i++) x = ((x << 5) + x + t.charCodeAt(i)) | 0; return (x >>> 0).toString(16) + ':' + t.length; };
        for (const st of ST) { const a = await gaAll(st); o[st] = a.map(r => String(r.id) + (r._deleted ? '†' : '')).sort().join(',');
          o['continut ' + st] = h(a.map(r => JSON.stringify(r)).sort().join('\n')); }
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o['localStorage ' + k] = h(String(localStorage.getItem(k))); }
        return o; });
      const snap0 = await snap();
      for (const e of list) for (const [sn, js] of e.states) {
        const k = key(e, sn) + ' | ' + lang + ' | ' + w;
        const errs0 = A.errors.length;
        try {
          if (e.page) { await p.evaluate(async pg => { nav(pg); await new Promise(r => setTimeout(r, 900)); }, e.page); }
          await Promise.race([p.evaluate(js => (0, eval)('(async()=>{' + js + '})()'), js), new Promise((_, rj) => setTimeout(() => rj(new Error('timp depasit (15 s)')), 15000))]);
          await p.waitForTimeout(500);
          for (const dk of [false, true]) {
            const okDark = await p.evaluate(async dk => { A.darkMode = dk; applyDark(); await new Promise(r => setTimeout(r, 120)); return document.body.classList.contains('dark') === dk; }, dk);
            if (!okDark) throw new Error('tema ' + (dk ? 'intunecata' : 'luminoasa') + ' nu s-a aplicat');
            res[k + ' | ' + (dk ? 'dark' : 'light')] = await p.evaluate(([r, F, m, mv, U]) => (0, eval)('(' + m + ')')(r, F, mv, U), [e.root, FULL, measure.toString(), moved, UNLOCKED]).catch(x => ({ err: String(x.message || x) }));
          }
          await p.evaluate(() => { A.darkMode = false; applyDark(); });
        } catch (x) { res[k + ' | light'] = res[k + ' | dark'] = { err: String(x.message || x).slice(0, 300) }; }
        if (A.errors.length > errs0) { const m = A.errors.slice(errs0).join(' / ').slice(0, 300); for (const t of ['light', 'dark']) if (res[k + ' | ' + t] && !res[k + ' | ' + t].err) res[k + ' | ' + t].pageErrors = m; }
        await p.evaluate(async c => { try { await (0, eval)('(async()=>{' + c + '})()'); } catch (x) {} try { if (window.__restore) window.__restore(); } catch (x) {} try { closeM(); } catch (x) {} ['abg-ov', 'bio-att-popup', 'user-menu', 'unsaved-warning'].forEach(i => { const d = document.getElementById(i); if (d) d.remove(); });
          try { document.getElementById('notif-dd').classList.remove('sh'); closeSyncMenu(); hideGen(); closeCalPopup && closeCalPopup(); } catch (x) {} }, e.close || 'closeM()').catch(() => {});
        await p.waitForTimeout(150);
      }
      const snap1 = await snap(), changed = Object.keys(snap0).filter(k => snap0[k] !== snap1[k]);
      const changed2 = [...new Set(changed.concat(Object.keys(snap1).filter(k => !(k in snap0))))];
      res.__restore = changed2.map(k => k + (/^CFG\./.test(k) ? ' (' + String(snap0[k]).slice(0, 80) + ' -> ' + String(snap1[k]).slice(0, 80) + ')' : typeof snap0[k] === 'string' ? ': ' + [...new Set(snap1[k].split(',').filter(x => x && !snap0[k].split(',').includes(x)))].slice(0, 5).join(' ') + (snap0[k].split(',').filter(x => x && !snap1[k].split(',').includes(x)).length ? ' / lipsesc ' + snap0[k].split(',').filter(x => x && !snap1[k].split(',').includes(x)).slice(0, 5).join(' ') : '') : ': ' + snap0[k] + ' -> ' + snap1[k]));
      res.__restore = (res.__restore.length ? res.__restore : ['neschimbata']).map(x => lang + ' ' + w + ': ' + x);
    } finally { await A.close(); }
    return res;
  }));
  const states = {}; let pageToday = '';
  const restore = [];
  parts.forEach(r => { pageToday = pageToday || r.__today; delete r.__today; restore.push(...(r.__restore || [])); delete r.__restore; Object.assign(states, r); });
  // stilurile calculate identice se scriu o singura data (exTable); elementul tine indicele
  const exTable = [], exIdx = new Map();
  for (const k in states) for (const u of (states[k].els || [])) { let i = exIdx.get(u.ex); if (i === undefined) { i = exTable.length; exTable.push(u.ex); exIdx.set(u.ex, i); } u.ex = i; }
  const reg = checkRegistry(require('./dlg_static.js').scanDialogs());
  const o = { tool: 'dlg_geo', format: 2, props: ALLP, exTable, ranAt: today(), date: today().slice(0, 10), pageToday, dist: path.resolve(dist), distMd5: md5, langs, widths, moved: moved || null,
    registry: { opened: reg.opened, declared: reg.declared, declaredList: DECLARED.map(d => d.file + ':' + d.fn + ' — ' + d.reason), states: reg.states, missing: reg.missing, stale: reg.stale },
    seconds: Math.round((Date.now() - t0) / 1000), states };
  const keys = Object.keys(states), bad = keys.filter(k => states[k].err), pe = keys.filter(k => states[k].pageErrors);
  console.log('dlg_geo ' + o.ranAt + ' (pagina: ' + pageToday + '), build ' + md5 + ': ' + list.length + ' dialoguri, ' + list.reduce((n, e) => n + e.states.length, 0) + ' stari x ' + combos.length + ' (limba x latime) x 2 teme = ' + keys.length + ' masuratori, ' + o.seconds + ' s');
  console.log('registrul: ' + reg.opened + ' dialoguri deschise, ' + reg.declared + ' declarate cu motiv; lipsa din registru ' + reg.missing.length + ', in registru dar nu in cod ' + reg.stale.length);
  const dirty = restore.filter(x => !/: neschimbata$/.test(x));
  console.log('baza, CFG si anul dupa toate starile (fata de inceput): ' + (dirty.length ? 'SCHIMBATE — ' + dirty.join(' ; ') : 'neschimbate in toate ' + restore.length + ' paginile'));
  o.restore = restore;
  fs.writeFileSync(outFile, JSON.stringify(o));
  console.log('stari care nu s-au deschis: ' + bad.length); bad.slice(0, 40).forEach(k => console.log('  ' + k + ': ' + states[k].err));
  console.log('stari cu erori de pagina: ' + pe.length); pe.slice(0, 20).forEach(k => console.log('  ' + k + ': ' + states[k].pageErrors));
  if (moved) {
    // pe linie: felul, elementul, regula rivala, regula clasei mutate, cine castiga (specificitatea; la egalitate, ordinea din styles.css: de verificat
    // cu mouse-ul) si proprietatile (longhand-urile unei proprietati scurte adunate: background-* -> background)
    const sp = t => ((t || '').match(/\((\d+),(\d+),(\d+)\)$/) || []).slice(1).map(Number), cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    const by = {}; let n = 0;
    keys.forEach(k => (states[k].collisions || []).forEach(c => { n++;
      const w = c.kind === 'din cod' ? 'handler scris din cod' : (x => x > 0 ? 'castiga regula rivala' : x < 0 ? 'castiga clasa mutata' : 'specificitate egala: castiga ordinea din styles.css')(cmp(sp(c.rival), sp(c.moved)));
      const kk = c.kind + ' | ' + c.el + ' | ' + c.rival + (c.moved ? ' fata de ' + c.moved : '') + ' | ' + w;
      (by[kk] = by[kk] || new Set()).add(c.kind === 'din cod' ? c.prop : c.prop.replace(/^(background|border|margin|padding|font|outline|flex|gap|overflow|text-decoration|list-style)-.*$/, '$1')); }));
    console.log('coliziuni (--moved ' + moved + '): ' + n + ' pe stari, ' + Object.keys(by).length + ' distincte');
    Object.keys(by).sort().slice(0, +opt('--list', 60)).forEach(k => console.log('  ' + k + ' | ' + [...by[k]].join(', ')));
  }
  console.log('scris: ' + outFile);
  return bad.length ? 1 : 0;
}
// o rulare in forma ei comuna: element = {t, cl, hid, x, y, w, h, fs, fw, c, bg, p: {proprietate: valoare}}; citeste si fisierele din D0 (format 1:
// „id” = eticheta#id.clase, ex = sirul FULL de atunci)
const FULL_D0 = ['padding', 'margin', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderRadius', 'outline', 'opacity', 'cursor', 'overflow', 'display',
  'textAlign', 'alignItems', 'justifyContent', 'flexGrow', 'flexShrink', 'flexBasis', 'flexWrap', 'flexDirection', 'gap', 'whiteSpace', 'lineHeight', 'listStyle',
  'userSelect', 'visibility', 'position', 'zIndex', 'textTransform', 'letterSpacing', 'boxShadow', 'transform', 'backgroundImage', 'fontStyle', 'fontFamily',
  'textDecorationLine', 'verticalAlign', 'textOverflow', 'wordBreak'];
function load(f) {
  const R = JSON.parse(fs.readFileSync(f, 'utf8')), props = R.props || FULL_D0, tab = R.exTable;
  for (const k in R.states) { const st = R.states[k]; if (!st.els) continue;
    st.els = st.els.map(u => { const ex = typeof u.ex === 'number' ? tab[u.ex] : u.ex, vals = (ex || '').split('|'), p = {}; props.forEach((n, j) => p[n] = vals[j]);
      let t = u.t, cl = u.cl; if (t === undefined) { const m = String(u.id).match(/^([a-z0-9-]+(?:#[^.]*)?)(?:\.(.*))?$/) || [, u.id, '']; t = m[1]; cl = (m[2] || '').split('.').join(' '); }
      return { t, cl: cl || '', hid: u.hid ? 1 : 0, x: u.x, y: u.y, w: u.w, h: u.h, fs: u.fs, fw: u.fw, c: u.c, bg: u.bg, p }; }); }
  R.props = props; return R;
}
function diff(fa, fb) {
  const A = load(fa), B = load(fb), list = +opt('--list', 20);
  console.log('A: ' + fa + ' — ' + A.ranAt + ' (pagina ' + A.pageToday + '), build ' + A.distMd5);
  console.log('B: ' + fb + ' — ' + B.ranAt + ' (pagina ' + B.pageToday + '), build ' + B.distMd5);
  let warn = 0;
  if (A.date !== B.date || A.pageToday !== B.pageToday) { warn = 1; console.log('ATENTIE: rulari din zile diferite (' + A.date + ' / ' + B.date + '). Dialogurile cu termene si calendarul depind de data: diferentele de mai jos pot veni din data, nu din build. Refa ambele rulari in aceeasi zi.'); }
  const P = A.props.filter(x => B.props.includes(x)), only = A.props.concat(B.props).filter(x => !P.includes(x));
  if (only.length) console.log('proprietati citite doar intr-una din rulari (necomparate): ' + [...new Set(only)].join(', '));
  const keys = [...new Set(Object.keys(A.states).concat(Object.keys(B.states)))].sort();
  let miss = 0, errs = 0, txt = 0, cnt = 0, geo = 0, els = 0, same = 0, clsEl = 0; const shown = [], kinds = {}, clsShown = [], clsAdded = {};
  for (const k of keys) {
    const a = A.states[k], b = B.states[k];
    if (!a || !b) { miss++; shown.push(k + ': lipseste din ' + (a ? 'B' : 'A')); continue; }
    if (a.err || b.err) { errs++; shown.push(k + ': nu s-a deschis — A: ' + (a.err || 'ok') + ' / B: ' + (b.err || 'ok')); continue; }
    let d = false;
    if (a.text !== b.text) { txt++; d = true; const la = a.text.split('\n'), lb = b.text.split('\n'); let n = 0; for (let i = 0; i < Math.max(la.length, lb.length); i++) if (la[i] !== lb[i]) n++; shown.push(k + ': textul difera (' + n + ' randuri)'); }
    if (a.els.length !== b.els.length) { cnt++; d = true; shown.push(k + ': numarul de elemente difera (' + a.els.length + ' / ' + b.els.length + ')'); }
    else { let n = 0; a.els.forEach((u, i) => { const v = b.els[i], q = [];
        // identitatea = eticheta + id; clasele se raporteaza separat si NU sunt diferenta (D0b, cererea 1): la D1-D5 fiecare element mutat primeste o clasa
        if (u.t !== v.t) q.push(['identitate', u.t, v.t]);
        if (u.cl !== v.cl) { clsEl++; const ua = u.cl.split(' '), va = v.cl.split(' '); const plus = va.filter(c => c && !ua.includes(c)), minus = ua.filter(c => c && !va.includes(c));
          plus.forEach(c => clsAdded['+' + c] = (clsAdded['+' + c] || 0) + 1); minus.forEach(c => clsAdded['-' + c] = (clsAdded['-' + c] || 0) + 1);
          if (clsShown.length < list) clsShown.push(k + ': ' + u.t + '  ' + (plus.length ? '+' + plus.join(' +') : '') + (minus.length ? ' -' + minus.join(' -') : '')); }
        if (u.hid !== v.hid) q.push(['vizibil', u.hid ? 'ascuns' : 'vizibil', v.hid ? 'ascuns' : 'vizibil']);
        for (const f of ['x', 'y', 'w', 'h', 'fs', 'fw', 'c', 'bg']) if (u[f] !== v[f]) q.push([f, u[f], v[f]]);
        for (const f of P) if (u.p[f] !== v.p[f]) q.push([f, u.p[f], v.p[f]]);
        if (q.length) { n++; q.forEach(x => kinds[x[0]] = (kinds[x[0]] || 0) + 1);
          if (shown.length < 400) shown.push(k + ': ' + u.t + (u.cl ? '.' + u.cl.split(' ').join('.') : '') + (u.cl !== v.cl ? ' (clase: ' + (v.cl || '—') + ')' : '') + '  ' + q.map(x => x[0] + ' ' + x[1] + ' -> ' + x[2]).join('; ')); } });
      if (n) { geo++; els += n; d = true; } }
    if (!d) same++;
  }
  console.log('stari comparate: ' + keys.length + '; identice (text si asezare, toleranta 0): ' + same + '; textul difera: ' + txt + '; elementele difera: ' + geo + ' stari (' + els + ' elemente); numarul de elemente difera: ' + cnt + '; lipsa: ' + miss + '; nedeschise: ' + errs);
  console.log('clase schimbate (nu e diferenta): ' + clsEl + ' elemente' + (clsEl ? '; ' + Object.entries(clsAdded).sort((x, y) => y[1] - x[1]).slice(0, 30).map(([c, n]) => c + ' ' + n).join(', ') : ''));
  if (Object.keys(kinds).length) console.log('proprietati care difera: ' + Object.entries(kinds).sort((x, y) => y[1] - x[1]).map(([f, n]) => f + ' ' + n).join(', '));
  shown.slice(0, list).forEach(s => console.log('  ' + s)); if (shown.length > list) console.log('  … inca ' + (shown.length - list) + ' (--list N)');
  if (clsShown.length && args.includes('--classes')) { console.log('elemente cu clase schimbate:'); clsShown.forEach(s => console.log('  ' + s)); }
  return (miss || errs || txt || cnt || geo) ? 1 : warn ? 3 : 0;
}
// acoperirea claselor noi (cererea 2, a doua parte): fiecare clasa generata care se potriveste cu <regex> (din styles.css) apare pe un element VIZIBIL
// intr-o stare a rularii; altfel e listata (doar pe elemente ascunse / deloc)
function classCov(f, reS) {
  const R = load(f), re = new RegExp(reS), vis = new Map(), hid = new Map();
  for (const k in R.states) for (const u of (R.states[k].els || [])) for (const c of u.cl.split(' ')) if (c && re.test(c)) (u.hid ? hid : vis).set(c, k);
  const css = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const def = new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]).filter(c => re.test(c)));
  const onlyHid = [...def].filter(c => !vis.has(c) && hid.has(c)).sort(), never = [...def].filter(c => !vis.has(c) && !hid.has(c)).sort();
  console.log('clase /' + reS + '/ in styles.css: ' + def.size + '; vazute vizibil: ' + [...def].filter(c => vis.has(c)).length + '; doar pe elemente ascunse: ' + onlyHid.length + (onlyHid.length ? ' ' + onlyHid.join(' ') : '') + '; nevazute: ' + never.length + (never.length ? ' ' + never.join(' ') : ''));
  return onlyHid.length || never.length ? 1 : 0;
}
if (require.main === module) {
  if (args[0] === '--diff') process.exit(diff(args[1], args[2]));
  else if (args[0] === '--class-cov') process.exit(classCov(args[1], args[2]));
  else if (args[0] === '--list-states') { REG.forEach(e => e.states.forEach(([s]) => console.log(e.group + '  ' + e.file + '  ' + key(e, s) + '  [' + e.root + ']'))); }
  else { const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))); if (pos.length < 2) { console.error('Uz: node dlg_geo.js <dist> <iesire.json> [--only …] [--group D1] [--lang en,ro] [--w 1280,390] [--moved <regex>] | --diff A.json B.json | --list-states'); process.exit(2); }
    run(pos[0], pos[1]).then(c => process.exit(c)).catch(e => { console.error(e); process.exit(1); }); }
}
module.exports = { FULL, ALLP, UNLOCKED, COVERS, covered, measure, diff, classCov, load, HELPERS };
