// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.32 (0) - comparatia capturilor de ecran facute de shots.js: aceeasi pagina, aceeasi tema, inainte / dupa.
// Fara dependente noi: imaginile se decodeaza si se compara in Chromium (canvas), prin Playwright.
//
// Utilizare: node dev-tools/eu-tools/imgdiff.js <dirInainte> <dirDupa> <dirDiferente> [--tol 16]
//   Pentru fiecare <tema>/<pagina>.png din ambele: procentul de pixeli diferiti (o diferenta de culoare mai mica decat
//   --tol pe fiecare canal nu se numara: antialiasing), dimensiunile si o imagine de diferente (pixelii diferiti in
//   magenta peste imaginea „dupa”, estompata). Rezumatul: <dirDiferente>/imgdiff.json si un tabel in consola.
//   Spune doar CE s-a schimbat; daca schimbarea e cea corecta se judeca pe imagini.
const fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require(path.join(__dirname, 'node_modules', 'playwright'))); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const args = process.argv.slice(2);
const ti = args.indexOf('--tol'); const TOL = ti >= 0 ? +args[ti + 1] : 16;
const [A, B, OUT] = args.filter((a, i) => !a.startsWith('--') && !(ti >= 0 && i === ti + 1));
if (!A || !B || !OUT) { console.error('usage: imgdiff.js <before> <after> <out> [--tol 16]'); process.exit(2); }

function list(d) { const r = []; (function w(x, rel) { for (const f of fs.readdirSync(x)) { const p = path.join(x, f), q = rel ? rel + '/' + f : f; if (fs.statSync(p).isDirectory()) w(p, q); else if (f.endsWith('.png')) r.push(q); } })(d, ''); return r.sort(); }

(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<canvas id=c></canvas>');
  const la = new Set(list(A)), lb = new Set(list(B)), all = [...new Set([...la, ...lb])].sort(), res = [];
  for (const f of all) {
    if (!la.has(f) || !lb.has(f)) { res.push({ file: f, only: la.has(f) ? 'before' : 'after' }); continue; }
    const r = await p.evaluate(async ({ a, b, tol }) => {
      const load = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/png;base64,' + s; });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
      const px = img => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
      const da = px(ia), db = px(ib);
      const c = document.getElementById('c'); c.width = w; c.height = h; const x = c.getContext('2d'); x.globalAlpha = 0.25; x.drawImage(ib, 0, 0); x.globalAlpha = 1;
      const od = x.getImageData(0, 0, w, h); let n = 0;
      for (let i = 0; i < da.length; i += 4) {
        if (Math.abs(da[i] - db[i]) > tol || Math.abs(da[i + 1] - db[i + 1]) > tol || Math.abs(da[i + 2] - db[i + 2]) > tol) { n++; od.data[i] = 255; od.data[i + 1] = 0; od.data[i + 2] = 255; od.data[i + 3] = 255; }
      }
      x.putImageData(od, 0, 0);
      return { w, h, sizeA: [ia.width, ia.height], sizeB: [ib.width, ib.height], diff: n, pct: Math.round(n / (w * h) * 10000) / 100, png: n ? c.toDataURL('image/png').split(',')[1] : null };
    }, { a: fs.readFileSync(path.join(A, f)).toString('base64'), b: fs.readFileSync(path.join(B, f)).toString('base64'), tol: TOL });
    if (r.png) { const o = path.join(OUT, f); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, Buffer.from(r.png, 'base64')); }
    delete r.png; res.push(Object.assign({ file: f }, r));
  }
  await b.close();
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'imgdiff.json'), JSON.stringify({ before: A, after: B, tol: TOL, files: res }, null, 1));
  let same = 0;
  for (const r of res) {
    if (r.only) { console.log('  only ' + r.only + ': ' + r.file); continue; }
    if (!r.diff && r.sizeA.join() === r.sizeB.join()) { same++; continue; }
    console.log('  ' + r.file.padEnd(28) + String(r.pct).padStart(7) + ' %  ' + r.sizeA.join('x') + (r.sizeA.join() === r.sizeB.join() ? '' : ' -> ' + r.sizeB.join('x')));
  }
  console.log('identical: ' + same + ', different: ' + res.filter(r => r.only || r.diff || (r.sizeA && r.sizeA.join() !== r.sizeB.join())).length + ' (tol ' + TOL + ')');
})().catch(e => { console.error(e); process.exit(1); });
