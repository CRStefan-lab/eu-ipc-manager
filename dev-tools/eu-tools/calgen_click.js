// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// calgen_click.js (1.0 G5-j) — instantele termenelor pentru anul calendaristic curent se genereaza si la prima pornire dupa un import, cand bara
// e pe anul fisierului (N1). Ceasul pus la 15.02.2027, demo-ul englezesc importat prin wizard:
//   1. bara e pe 2026 (anul cel mai recent cu date din fisier), dar instantele din 2027 exista deja, fara reincarcare;
//   2. clopotelul are acelasi numar de termene depasite ca dupa o reincarcare (o alerta SPC pe anul din bara difera, normal), iar reincarcarea nu mai adauga nimic (nicio dublura);
//   3. instantele generate nu poarta marca de timp (pt(…, true)): o editare facuta pe alt calculator le bate la imbinare;
//   4. o instanta stearsa nu revine la o noua generare (tombstone-ul cu acelasi id, verificat pe gaAll).
// Uz: node dev-tools/eu-tools/calgen_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node calgen_click.js <dist> <port>'); process.exit(2); }
const DEMO = path.join(__dirname, '..', 'demo_data_en.json'), dir = path.resolve(dist);
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(+port);
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); const pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'en-GB', timezoneId: 'Europe/Bucharest' });
  await ctx.clock.install({ time: new Date('2027-02-15T10:00:00') });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; delete window.showSaveFilePicker } catch (e) {} window.showOpenFilePicker = undefined; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://localhost:' + port + '/'); await p.waitForTimeout(2500);
  const fc = p.waitForEvent('filechooser'); await p.evaluate(() => { wizSkipImport() }); await (await fc).setFiles(DEMO);
  await p.waitForLoadState('load'); await p.waitForTimeout(7000);
  const st = () => p.evaluate(async () => { const all = await ga('deadlines'), y27 = all.filter(d => String(d.due_date || '').indexOf('2027-') === 0 && d._parentName);
    return { year: A.year, n: all.length, y27: y27.length, bell: (A.notifications || []).filter(n => n.kind === 'dl' && n.days < 0).length, bt: (A.notifications || []).map(n => n.title || n.text), stamped: y27.filter(d => d._modifiedAt).length,
      dliOnly: y27.every(d => String(d.id).indexOf('dli_') === 0) }; });
  const a = await st();
  ok('dupa import bara e pe 2026 (anul fisierului), iar instantele din 2027 sunt generate fara reincarcare', [a.year, a.y27 > 0, a.dliOnly], [2026, true, true]);
  ok('instantele generate nu poarta marca de timp (_modifiedAt)', a.stamped, 0);
  await p.reload(); await p.waitForTimeout(7000);
  const r = await st(); if (process.env.CALGEN_DEBUG) console.log(JSON.stringify({ onlyImport: a.bt.filter(x => r.bt.indexOf(x) < 0), onlyReload: r.bt.filter(x => a.bt.indexOf(x) < 0) }));
  ok('dupa reincarcare: acelasi numar de termene si de notificari de termene depasite (nimic nou, nicio dublura; restul clopotelului depinde de anul din bara)', [r.n, r.bell, r.y27], [a.n, a.bell, a.y27]);
  const del = await p.evaluate(async () => { const one = (await ga('deadlines')).find(d => String(d.id).indexOf('dli_') === 0 && String(d.due_date || '').indexOf('2027-') === 0);
    await dl('deadlines', one.id); delete _calEnsuredYears[2027]; const tpl = (await ga('deadlines')).find(d => d._isTemplate && d.name === one._parentName);
    await _calEnsureInstancesForYear(2027); await _genInstancesForTemplate(tpl, 2027);
    const back = (await ga('deadlines')).some(d => d.id === one.id), tomb = (await gaAll('deadlines')).find(d => d.id === one.id);
    return [back, !!(tomb && tomb._deleted)]; });
  ok('o instanta stearsa nu revine la o noua generare (tombstone pastrat)', del, [false, true]);
  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
