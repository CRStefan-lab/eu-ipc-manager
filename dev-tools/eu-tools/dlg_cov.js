// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// dlg_cov.js (trecerea prin dialoguri, D0b, 07.12.2026; cererea 2 a lui Fable, nota 8a8bc83) — acoperirea stilurilor inline de catre starile din
// dlg_registry.js: fiecare `style=` scris intr-un sir din src/js si fiecare `.style.cssText =` trebuie vazut pe un element VIZIBIL in cel putin o
// stare a unui dialog, altfel primeste o stare noua in registru sau un motiv (COVERAGE_REASONS, in dlg_registry.js).
// Cum: o copie a lui src (in directorul temporar) in care fiecare aparitie primeste langa ea atributul data-sc="<fisier>:<rand>:<coloana>" — in sir,
// chiar inaintea lui style=, cu aceleasi ghilimele (deci sirul ramane valid); la cssText, setAttribute pe acelasi element. Aparitiile din comentarii nu
// sunt stiluri (se numara separat), iar un style= fara ghilimele dupa el (valoarea concatenata direct) nu se poate marca si e listat. Copia se
// construieste cu build.js, apoi se deschid toate starile registrului (en si ro, 1280 px implicit) si, cu --pages, fiecare pagina din meniu cu filele
// ei (onclick cu „tab” / „view”) si <details> deschise. Pe fiecare aparitie: vazuta vizibil intr-un dialog / doar ascunsa intr-un dialog / doar pe
// pagini / nevazuta deloc. Build-ul instrumentat se foloseste doar aici: masuratorile de comparatie (dlg_geo.js) se fac pe build-ul neschimbat.
// Uz: node dev-tools/eu-tools/dlg_cov.js <iesire.json> [--group D1] [--files iaam.js,...] [--lang en,ro] [--w 1280] [--pages] [--list N] [--keep <dir>]
//   --group / --files restrang RAPORTUL (si iesirea 1) la fisierele grupului din dlg_style_limits.json; masurarea deschide oricum toate starile.
//   Iese cu 1 daca ramane o aparitie a grupului nevazuta vizibil intr-un dialog, fara motiv in COVERAGE_REASONS (cele doar pe pagini se listeaza:
//   le verifica page_geo.js, iar grupul le numeste).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const acorn = require('acorn');
const ROOT = path.join(__dirname, '..', '..');
const { REG, COVERAGE_REASONS, COVERAGE_EXCEPT_FN, key } = require('./dlg_registry.js');
const { HELPERS } = require('./dlg_geo.js');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const today = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Bucharest' });
// ── instrumentarea ──
function topFnAt(s) { const it = [...s.matchAll(/^(?:async )?function ([A-Za-z_$0-9]+)\(/gm)]; return pos => { let n = '(nivel 0)'; for (const m of it) { if (m.index <= pos) n = m[1]; else break; } return n; }; }
function instrumentFile(rel, s) {
  const strip = x => x.replace(/\n<\/script>\s*(<\/body>\s*)?$/, '\n');
  const comments = [], strs = [];
  const ast = acorn.parse(strip(s), { ecmaVersion: 'latest', onComment: (b, t, st, en) => comments.push([st, en]) });
  (function walk(n) { if (!n || typeof n.type !== 'string') return;
    if (n.type === 'Literal' && typeof n.value === 'string') strs.push([n.start, n.end]);
    if (n.type === 'TemplateElement') strs.push([n.start, n.end]);
    for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } })(ast);
  const inR = (p, R) => R.some(([a, b]) => p >= a && p < b);
  const fnAt = topFnAt(s), lineAt = p => s.slice(0, p).split('\n').length, colAt = p => p - s.lastIndexOf('\n', p - 1);
  const occ = [], edits = [];
  for (const m of s.matchAll(/style=/g)) {
    const p = m.index;
    const prev = s[p - 1] || '';
    if (prev === '.') { occ.push({ id: rel + ':' + lineAt(p) + ':' + colAt(p), file: rel, line: lineAt(p), fn: fnAt(p), kind: 'cod', snip: s.slice(p, p + 60) }); continue; }   // el.style=…
    if (/[\w-]/.test(prev)) continue;   // alt atribut (data-style=, xstyle=)
    const id = rel + ':' + lineAt(p) + ':' + colAt(p), o = { id, file: rel, line: lineAt(p), fn: fnAt(p), kind: '', snip: '' };
    if (inR(p, comments)) { o.kind = 'comentariu'; occ.push(o); continue; }
    if (!inR(p, strs)) { o.kind = 'cod'; o.snip = s.slice(p, p + 60); occ.push(o); continue; }
    const q = (s.slice(p + 6).match(/^\\*["']/) || [])[0];
    const val = q ? s.slice(p + 6 + q.length, p + 6 + q.length + 200).split(q)[0] : s.slice(p + 6, p + 80);
    o.snip = val.slice(0, 80);
    if (!q) { o.kind = 'fara ghilimele'; occ.push(o); continue; }
    o.kind = 'sir'; occ.push(o); edits.push([p, 'data-sc=' + q + id + q + ' ']);
  }
  for (const m of s.matchAll(/([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\.style\.cssText\s*=/g)) {
    const p = m.index, id = rel + ':' + lineAt(p) + ':' + colAt(p), o = { id, file: rel, line: lineAt(p), fn: fnAt(p), kind: 'cssText', snip: s.slice(p + m[0].length, p + m[0].length + 80).replace(/^\s*'/, '').split("'")[0] };
    if (inR(p, comments)) { o.kind = 'comentariu'; occ.push(o); continue; }
    if (inR(p, strs)) { o.kind = 'cssText in sir'; occ.push(o); continue; }   // onclick="this.style.cssText=…": nu se poate marca fara sa schimbe sirul
    occ.push(o); edits.push([p, '(' + m[1] + '.setAttribute(\'data-sc\',\'' + id + '\'),' + m[1] + ')', m[1].length]);
  }
  edits.sort((a, b) => b[0] - a[0]);
  let out = s; for (const [p, ins, cut] of edits) out = out.slice(0, p) + ins + out.slice(p + (cut || 0));
  if (edits.length) acorn.parse(strip(out), { ecmaVersion: 'latest' });   // copia trebuie sa ramana JS valid
  return { out, occ };
}
// D5-0: atributele style= din src/index.html (HTML static): data-sc inainte de style=, cu aceleasi ghilimele; „functia” e id-ul elementului
function instrumentIndex(h) {
  const occ = [];
  const out = h.replace(/(\s)style="/g, (m, sp, off) => { const line = h.slice(0, off).split('\n').length, col = off - h.lastIndexOf('\n', off - 1), id = 'index.html:' + line + ':' + col;
    const before = h.slice(0, off), tagStart = before.lastIndexOf('<');
    occ.push({ id, file: 'index.html', line, fn: (before.slice(tagStart).match(/id="([^"]+)"/) || [, '(index.html)'])[1], kind: 'sir', snip: (h.slice(off + m.length).split('"')[0] || '').slice(0, 80) });
    return sp + 'data-sc="' + id + '" style="'; });
  return { out, occ };
}
function instrument(dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of ['build.js', 'version.json']) fs.copyFileSync(path.join(ROOT, f), path.join(dst, f));
  fs.cpSync(path.join(ROOT, 'src'), path.join(dst, 'src'), { recursive: true });
  const all = [];
  for (const f of fs.readdirSync(path.join(dst, 'src', 'js'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => f.split(path.sep).join('/'))) {
    const p = path.join(dst, 'src', 'js', f), r = instrumentFile('js/' + f, fs.readFileSync(p, 'utf8'));
    if (r.occ.some(o => o.kind === 'sir' || o.kind === 'cssText')) fs.writeFileSync(p, r.out);
    all.push(...r.occ);
  }
  // D5-0: si src/index.html (cererea lui Fable de la D3: cele 16 style= erau in clichet, dar in afara acoperirii); atributele HTML statice primesc
  // data-sc inainte de style=, aceleasi ghilimele
  { const hp = path.join(dst, 'src', 'index.html'), r = instrumentIndex(fs.readFileSync(hp, 'utf8')); fs.writeFileSync(hp, r.out); all.push(...r.occ); }
  cp.execFileSync(process.execPath, ['build.js'], { cwd: dst, stdio: 'ignore' });
  return all;
}
// ── in pagina: aparitiile vazute sub o radacina ──
function seen(root) {
  const r = root === '__last' ? document.body.lastElementChild : document.querySelector(root); if (!r) return null;
  const o = {}; [r, ...r.querySelectorAll('[data-sc]')].forEach(e => { const v = e.getAttribute && e.getAttribute('data-sc'); if (!v) return;
    const vis = e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; o[v] = (o[v] || 0) | (vis ? 2 : 1); });
  return o;
}
async function measureAll(dist, opts) {
  const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
  const combos = []; opts.langs.forEach(l => opts.widths.forEach(w => combos.push([l, w])));
  const parts = await Promise.all(combos.map(async ([lang, w], ci) => {
    const A = await boot(dist, opts.port + ci, opts.demo); const p = A.p, dlg = {}, pages = {}, errs = [];
    const add = (tgt, o, where) => { if (!o) return; for (const k in o) { const t = tgt[k] = tgt[k] || { v: [], h: [] }; ((o[k] & 2) ? t.v : t.h).push(where); } };
    try {
      await p.setViewportSize({ width: w, height: 900 });
      await p.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' });
      await p.evaluate(async ([l, H]) => { (0, eval)(H); if (CFG.lang !== l) { CFG.lang = l; updateMO(); updateLangUI(); } nav('dashboard'); await new Promise(r => setTimeout(r, 800)); }, [lang, HELPERS]);
      for (const e of REG) for (const [sn, js] of e.states) {
        const where = key(e, sn) + ' | ' + lang + ' | ' + w;
        try {
          if (e.page) await p.evaluate(async pg => { nav(pg); await new Promise(r => setTimeout(r, 900)); }, e.page);
          await Promise.race([p.evaluate(js => (0, eval)('(async()=>{' + js + '})()'), js), new Promise((_, rj) => setTimeout(() => rj(new Error('timp depasit')), 15000))]);
          await p.waitForTimeout(500);
          add(dlg, await p.evaluate(([r, f]) => (0, eval)('(' + f + ')')(r), [e.root, seen.toString()]), where);
        } catch (x) { errs.push(where + ': ' + String(x.message || x).slice(0, 200)); }
        await p.evaluate(async c => { try { await (0, eval)('(async()=>{' + c + '})()'); } catch (x) {} try { if (window.__restore) window.__restore(); } catch (x) {} try { closeM(); } catch (x) {} ['abg-ov', 'bio-att-popup', 'user-menu', 'unsaved-warning'].forEach(i => { const d = document.getElementById(i); if (d) d.remove(); });
          try { document.getElementById('notif-dd').classList.remove('sh'); closeSyncMenu(); hideGen(); closeCalPopup && closeCalPopup(); } catch (x) {} }, e.close || 'closeM()').catch(() => {});
        await p.waitForTimeout(120);
      }
      if (opts.pages) {
        const pgs = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-p]')].map(e => e.dataset.p))].concat(['securitate', 'changelog', 'about', 'terms']));
        for (const pg of pgs) {
          try {
            await p.evaluate(async pg => { nav(pg); await new Promise(r => setTimeout(r, 1200)); document.querySelectorAll('#app-mn details').forEach(d => d.open = true); }, pg);
            add(pages, await p.evaluate(([r, f]) => (0, eval)('(' + f + ')')(r), ['body', seen.toString()]), 'pagina ' + pg + ' | ' + lang);   // D5-0: tot corpul (bara de sus, bara laterala)
            const n = await p.evaluate(() => [...document.querySelectorAll('#app-mn [onclick]')].filter(e => /tab|view/i.test(e.getAttribute('onclick'))).length);
            for (let i = 0; i < Math.min(n, 25); i++) {
              const ok = await p.evaluate(async i => { const b = [...document.querySelectorAll('#app-mn [onclick]')].filter(e => /tab|view/i.test(e.getAttribute('onclick')))[i]; if (!b) return false; b.click(); await new Promise(r => setTimeout(r, 700));
                document.querySelectorAll('#app-mn details').forEach(d => d.open = true); return true; }, i).catch(() => false);
              if (!ok) break;
              add(pages, await p.evaluate(([r, f]) => (0, eval)('(' + f + ')')(r), ['body', seen.toString()]), 'pagina ' + pg + ' (fila ' + i + ') | ' + lang);
            }
            await p.evaluate(() => { try { closeM(); } catch (x) {} });
          } catch (x) { errs.push('pagina ' + pg + ': ' + String(x.message || x).slice(0, 200)); }
        }
      }
    } finally { await A.close(); }
    return { dlg, pages, errs };
  }));
  const dlg = {}, pages = {}, errs = [];
  const merge = (t, s) => { for (const k in s) { const x = t[k] = t[k] || { v: [], h: [] }; x.v.push(...s[k].v); x.h.push(...s[k].h); } };
  parts.forEach(r => { merge(dlg, r.dlg); merge(pages, r.pages); errs.push(...r.errs); });
  return { dlg, pages, errs };
}
const reasonKey = o => o.file + '|' + o.fn + '|' + (o.snip || '').slice(0, 40);
function classify(occ, m) {
  const lim = JSON.parse(fs.readFileSync(path.join(__dirname, 'dlg_style_limits.json'), 'utf8')).files;
  return occ.map(o => {
    const d = m.dlg[o.id], pg = m.pages[o.id];
    let st;
    if (['comentariu', 'cod'].includes(o.kind)) st = o.kind;
    else if (o.kind === 'fara ghilimele' || o.kind === 'cssText in sir') st = 'nemarcabil';
    else if (d && d.v.length) st = 'dialog vizibil';
    else if (pg && pg.v.length) st = 'doar pe pagini';
    else if (d && d.h.length) st = 'dialog, doar ascuns';
    else if (pg && pg.h.length) st = 'pagini, doar ascuns';
    else st = 'nevazut';
    const group = (lim[o.file] || {}).group || '';
    return Object.assign({}, o, { st, group, where: d ? (d.v.length ? d.v : d.h).slice(0, 3) : pg ? (pg.v.length ? pg.v : pg.h).slice(0, 3) : [], reason: COVERAGE_REASONS[reasonKey(o)] || COVERAGE_EXCEPT_FN[o.file + '|' + o.fn] || '' });
  });
}
async function main() {
  const out = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
  if (!out) { console.error('Uz: node dlg_cov.js <iesire.json> [--group D1] [--files a.js,b.js] [--lang en,ro] [--w 1280] [--pages] [--list N] [--keep <dir>]'); process.exit(2); }
  const tmp = opt('--keep', '') || fs.mkdtempSync(path.join(os.tmpdir(), 'dlgcov-')), t0 = Date.now();
  const occ = instrument(tmp);
  const m = await measureAll(path.join(tmp, 'dist'), { langs: opt('--lang', 'en,ro').split(','), widths: opt('--w', '1280').split(',').map(Number), pages: args.includes('--pages'),
    port: +opt('--port', 3900 + Math.floor(Math.random() * 300)), demo: opt('--demo', path.join(__dirname, '..', 'demo_data_en.json')) });
  if (!opt('--keep', '')) fs.rmSync(tmp, { recursive: true, force: true });
  const res = classify(occ, m), grp = opt('--group', ''), files = (opt('--files', '') || '').split(',').filter(Boolean).map(f => f.startsWith('js/') ? f : 'js/' + f);
  const inScope = o => (!grp || o.group.split(' ')[0] === grp || o.group.indexOf(grp) === 0) && (!files.length || files.includes(o.file));
  const scope = res.filter(inScope), cnt = {}; scope.forEach(o => cnt[o.st] = (cnt[o.st] || 0) + 1);
  const left = scope.filter(o => ['nevazut', 'dialog, doar ascuns', 'pagini, doar ascuns', 'nemarcabil'].includes(o.st) && !o.reason && o.group !== 'exceptie');
  const pageOnly = scope.filter(o => o.st === 'doar pe pagini');
  fs.writeFileSync(out, JSON.stringify({ tool: 'dlg_cov', ranAt: today(), group: grp || null, files, seconds: Math.round((Date.now() - t0) / 1000), errors: m.errs, occurrences: res }, null, 0));
  const L = +opt('--list', 200);
  console.log('dlg_cov ' + today() + ': ' + res.length + ' aparitii style= / cssText in src/js' + (grp || files.length ? '; in raport ' + scope.length + ' (' + (grp || files.join(',')) + ')' : '') + ', ' + Math.round((Date.now() - t0) / 1000) + ' s');
  console.log('  ' + Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', '));
  if (m.errs.length) { console.log('stari / pagini care nu s-au deschis: ' + m.errs.length); m.errs.slice(0, 10).forEach(e => console.log('  ' + e)); }
  console.log('doar pe pagini (le verifica page_geo.js): ' + pageOnly.length); pageOnly.slice(0, L).forEach(o => console.log('  ' + o.file + ':' + o.line + ' ' + o.fn + '  ' + o.where[0] + '  ' + o.snip.slice(0, 60)));
  const withReason = scope.filter(o => o.reason && o.st !== 'dialog vizibil');
  console.log('cu motiv (COVERAGE_REASONS): ' + withReason.length); withReason.slice(0, L).forEach(o => console.log('  ' + o.file + ':' + o.line + ' ' + o.fn + ' [' + o.st + ']  ' + o.reason));
  console.log('RAMASE fara stare si fara motiv: ' + left.length); left.slice(0, L).forEach(o => console.log('  ' + o.file + ':' + o.line + ' ' + o.fn + ' [' + o.st + ']  ' + o.snip.slice(0, 70) + '   cheia: ' + JSON.stringify(reasonKey(o))));
  // D5-0 (cererea lui Fable: curatarea motivelor nefolosite): un motiv ale carui aparitii sunt toate vazute (in dialog sau pe pagini) nu mai explica
  // nimic si se scoate; se verifica pe toate aparitiile, nu doar pe grupul raportului
  const byKey = {}; res.forEach(o => { const k = reasonKey(o); (byKey[k] = byKey[k] || []).push(o.st); });
  // J10 (10.12.2026): de prisos = toate aparitiile vazute intr-o stare de dialog din registru. O aparitie vazuta doar la trecerea prin pagini depinde de
  // datele demo-ului si de data rularii (lista „Upcoming” din dashboard are randuri doar cand sunt termene in fereastra: pe 08.12 nu, pe 10.12 da),
  // deci motivul ei ramane: altfel acelasi registru ar pica sau ar trece dupa zi.
  const spare = Object.keys(COVERAGE_REASONS).filter(k => byKey[k] && byKey[k].every(st => st === 'dialog vizibil'));
  console.log('motive de prisos (toate aparitiile lor sunt vazute): ' + spare.length); spare.forEach(k => console.log('  ' + k));
  console.log('scris: ' + out);
  return left.length || spare.length ? 1 : 0;
}
module.exports = { instrumentFile, instrumentIndex, instrument, reasonKey };
if (require.main === module) main().then(c => process.exit(c)).catch(e => { console.error(e); process.exit(1); });
