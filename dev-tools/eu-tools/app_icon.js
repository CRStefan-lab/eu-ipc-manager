// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// app_icon.js (refacerea vizuala, J9b, 08.12.2026) — iconitele aplicatiei scrise din src/icon.svg, singura sursa: icon-192.png si icon-512.png
// (manifestul) si favicon.ico (16, 32 si 48 px, fiecare PNG, in containerul ICO). Le deseneaza Chromium (Playwright), deci PNG-urile nu sunt
// identice byte cu byte intre versiuni de browser: dupa o schimbare a lui icon.svg se ruleaza unealta si se comit fisierele scrise.
// Verifica si zona sigura a unei iconite „maskable” (cercul de raza 0,4 x latura, din centru): pe imaginea de 512 px, orice pixel care nu are
// culoarea fundalului trebuie sa fie in cerc; iar patratul trebuie sa fie plin (niciun pixel transparent). Iese cu 1 daca nu.
// J10 (observatia lui Fable la J9): --check compara si fisierele comise (icon-192.png, icon-512.png, cele trei intrari din favicon.ico) cu desenul
// proaspat al lui icon.svg, pe doua cai, si pica la oricare:
//   1. pixel cu pixel: un pixel e diferit cand un canal (R, G, B sau A) difera cu mai mult de TOL_CH = 16 din 255; o imagine trece cu cel mult
//      TOL_PX = 1 % pixeli diferiti (intre versiuni de Chromium netezirea marginilor poate diferi). Prinde un desen schimbat, o pata, o imagine de
//      alta marime; NU prinde singura o nuanta uniforma de cel mult 16 pe canal (verificarea lui Fable la J10).
//   2. culorile pline (J10, corectia lui Fable): cele DOUA culori opace cele mai dese ale imaginii comise trebuie sa fie exact cele doua ale desenului
//      proaspat (fundalul si scutul). Suprafetele pline ies la fel in orice Chromium, doar marginile variaza, deci o nuanta schimbata in icon.svg
//      fara rularea uneltei, sau un PNG deschis / inchis cu oricat, pica aici.
// O imagine lipsa, de alta marime, sau o intrare lipsa din favicon.ico pica. --selftest ruleaza probele negative (nuanta +10 in icon.svg, toate
// imaginile deschise cu 10, imaginea de 512 deschisa cu 16, o pata de 60 x 60 pe 512, 2 x 2 pixeli pe ICO 16, 512 salvat in locul lui 192,
// intrarea ICO de 48 lipsa) si cea
// pozitiva (fisierele comise); iese cu 1 daca vreuna nu da rezultatul asteptat.
// Uz: node dev-tools/eu-tools/app_icon.js [--check | --selftest]     (--check: doar verificarile, fara sa scrie nimic; iese cu 1 daca pica ceva)
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const SRC = path.join(__dirname, '..', '..', 'src');
const svg = fs.readFileSync(path.join(SRC, 'icon.svg'), 'utf8');
const selftest = process.argv.includes('--selftest'), check = selftest || process.argv.includes('--check');
const TOL_CH = 16, TOL_PX = 0.01;
function icoEntries(buf) {   // intrarile unui ICO cu imagini PNG: [{size, png}]
  if (buf.length < 6 || buf.readUInt16LE(2) !== 1) return [];
  const n = buf.readUInt16LE(4), out = [];
  for (let i = 0; i < n; i++) { const e = 6 + 16 * i, w = buf.readUInt8(e) || 256, len = buf.readUInt32LE(e + 8), off = buf.readUInt32LE(e + 12);
    out.push({ size: w, png: buf.subarray(off, off + len) }); }
  return out;
}
const bg = (svg.match(/<rect width="512" height="512" fill="(#[0-9A-Fa-f]{6})"\/>/) || [])[1];
function ico(pngs) {   // ICONDIR + ICONDIRENTRY pe fiecare imagine, apoi datele PNG (format permis de la Windows Vista)
  const head = Buffer.alloc(6 + 16 * pngs.length); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let off = head.length;
  pngs.forEach(([size, buf], i) => { const e = 6 + 16 * i; head.writeUInt8(size >= 256 ? 0 : size, e); head.writeUInt8(size >= 256 ? 0 : size, e + 1);
    head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3); head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(buf.length, e + 8); head.writeUInt32LE(off, e + 12); off += buf.length; });
  return Buffer.concat([head].concat(pngs.map(p => p[1])));
}
const b64 = (mime, buf) => 'data:' + mime + ';base64,' + Buffer.from(buf).toString('base64');
async function render(b, svgText) {   // desenul lui icon.svg la 16 / 32 / 48 / 192 / 512 px, PNG
  const out = {};
  for (const s of [16, 32, 48, 192, 512]) {
    const p = await b.newPage({ viewport: { width: s, height: s }, deviceScaleFactor: 1 });
    await p.setContent('<!doctype html><style>html,body{margin:0;background:transparent}img{display:block;width:' + s + 'px;height:' + s + 'px}</style><img src="' + b64('image/svg+xml', svgText) + '">');
    await p.waitForTimeout(100);
    out[s] = await p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: s, height: s } });
    await p.close();
  }
  return out;
}
function committedFiles() {   // [[nume, marime, PNG sau null]] din src/
  const rd = f => fs.existsSync(path.join(SRC, f)) ? fs.readFileSync(path.join(SRC, f)) : null;
  const c = [['icon-192.png', 192, rd('icon-192.png')], ['icon-512.png', 512, rd('icon-512.png')]];
  const icoBuf = rd('favicon.ico'), ents = icoBuf ? icoEntries(icoBuf) : [];
  for (const s of [16, 32, 48]) { const e = ents.find(x => x.size === s); c.push(['favicon.ico ' + s + ' px', s, e ? e.png : null]); }
  return c;
}
// compara o lista de fisiere cu desenul proaspat; intoarce [{name, ok, text}]
async function compare(p, list, fresh) {
  const res = [];
  for (const [name, s, buf] of list) {
    if (!buf) { res.push({ name, ok: false, text: 'lipseste' }); continue; }
    const r = await p.evaluate(([a, f, s, tc]) => Promise.all([a, f].map(src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('imagine necitita')); im.src = src; })))
      .then(([ia, ib]) => { if (ia.naturalWidth !== s || ia.naturalHeight !== s) return { size: ia.naturalWidth + 'x' + ia.naturalHeight };
        const d = im => { const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, s, s).data; };
        const A = d(ia), B = d(ib); let diff = 0, max = 0;
        for (let i = 0; i < A.length; i += 4) { let m = 0; for (let k = 0; k < 4; k++) m = Math.max(m, Math.abs(A[i + k] - B[i + k])); if (m > max) max = m; if (m > tc) diff++; }
        const top2 = D => { const h = {}; for (let i = 0; i < D.length; i += 4) if (D[i + 3] === 255) { const k = '#' + [D[i], D[i + 1], D[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(); h[k] = (h[k] || 0) + 1; }
          return Object.keys(h).sort((x, y) => h[y] - h[x]).slice(0, 2); };
        return { diff, max, n: s * s, domA: top2(A), domB: top2(B) }; }),
      [b64('image/png', buf), b64('image/png', fresh[s]), s, TOL_CH]).catch(e => ({ err: e.message }));
    if (r.err) { res.push({ name, ok: false, text: r.err }); continue; }
    if (r.size) { res.push({ name, ok: false, text: 'marimea ' + r.size + ' in loc de ' + s + 'x' + s }); continue; }
    const pxOk = r.diff <= TOL_PX * r.n, domOk = r.domA.slice().sort().join() === r.domB.slice().sort().join();
    res.push({ name, ok: pxOk && domOk, text: r.diff + ' pixeli diferiti din ' + r.n + ' (prag ' + Math.floor(TOL_PX * r.n) + '), diferenta maxima pe canal ' + r.max +
      '; culorile pline ' + r.domA.join(' / ') + (domOk ? ' = desenul' : ' ≠ desenul ' + r.domB.join(' / ')) });
  }
  return res;
}
// o copie a unui PNG cu toti pixelii opaci deschisi cu d (sau cu o pata rosie de L x L px in coltul din stanga sus)
async function alter(p, buf, how) {
  const data = await p.evaluate(([src, how]) => new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    if (how.lighten) { const g = x.getImageData(0, 0, c.width, c.height), D = g.data; for (let i = 0; i < D.length; i += 4) for (let k = 0; k < 3; k++) D[i + k] = Math.min(255, D[i + k] + how.lighten); x.putImageData(g, 0, 0); }
    if (how.blot) { x.fillStyle = '#FF0000'; x.fillRect(0, 0, how.blot, how.blot); }
    res(c.toDataURL('image/png').split(',')[1]); }; im.src = src; }), [b64('image/png', buf), how]);
  return Buffer.from(data, 'base64');
}
(async () => {
  if (!bg) { console.error('icon.svg: lipseste patratul plin <rect width="512" height="512" fill="#RRGGBB"/>'); process.exit(1); }
  const b = await chromium.launch(); let out;
  try {
    out = await render(b, svg);
    { const p = await b.newPage();
      const r = await p.evaluate(([src, bg]) => new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 512, 512);
        const d = x.getImageData(0, 0, 512, 512).data, B = [1, 3, 5].map(i => parseInt(bg.substr(i, 2), 16)); let transp = 0, out = 0, maxR = 0;
        for (let y = 0; y < 512; y++) for (let X = 0; X < 512; X++) { const k = (y * 512 + X) * 4; if (d[k + 3] < 255) transp++;
          if (Math.abs(d[k] - B[0]) + Math.abs(d[k + 1] - B[1]) + Math.abs(d[k + 2] - B[2]) > 6) { const rr = Math.hypot(X + .5 - 256, y + .5 - 256); if (rr > maxR) maxR = rr; if (rr > 0.4 * 512) out++; } }
        res({ transp, out, maxR }); }; im.src = src; }), [b64('image/png', out[512]), bg]);
      console.log('patratul plin (' + bg + '): ' + (r.transp ? r.transp + ' pixeli transparenti' : 'da') + '; desenul pana la ' + r.maxR.toFixed(1) + ' px de centru (zona sigura: ' + (0.4 * 512).toFixed(1) + '); pixeli in afara: ' + r.out);
      if (r.transp || r.out) process.exitCode = 1;
      await p.close(); }
    if (check && !selftest) {
      const p = await b.newPage();
      for (const r of await compare(p, committedFiles(), out)) { console.log((r.ok ? '  OK  ' : 'PICA  ') + r.name + ': ' + r.text); if (!r.ok) process.exitCode = 1; }
    }
    if (selftest) {
      // fiecare proba: [descrierea, lista de fisiere, desenul cu care se compara, ce se asteapta: 'trece' / 'pica']
      const p = await b.newPage(), C = committedFiles(), m = (name, buf) => C.map(x => x[0] === name ? [x[0], x[1], buf] : x);
      const shade = svg.replace(/#A5C8D1/gi, '#AFD2DB');
      if (shade === svg) throw new Error('selftest: culoarea scutului #A5C8D1 nu e in icon.svg');
      const fresh2 = await render(b, shade);
      const lighten = async d => { const out2 = []; for (const [n, s, buf] of C) out2.push([n, s, buf ? await alter(p, buf, { lighten: d }) : null]); return out2; };
      const P = [
        ['fisierele comise, fata de icon.svg', C, out, 'trece'],
        ['icon.svg cu scutul #A5C8D1 -> #AFD2DB (+10), fisierele comise neregenerate', C, fresh2, 'pica'],
        ['toate cele cinci imagini deschise cu 10', await lighten(10), out, 'pica'],
        ['icon-512.png deschis cu 16', m('icon-512.png', await alter(p, C[1][2], { lighten: 16 })), out, 'pica'],
        ['o pata de 60 x 60 px pe icon-512.png', m('icon-512.png', await alter(p, C[1][2], { blot: 60 })), out, 'pica'],
        ['4 pixeli rosii (2 x 2) pe favicon.ico 16 px', m('favicon.ico 16 px', await alter(p, C[2][2], { blot: 2 })), out, 'pica'],
        ['icon-512.png salvat in locul lui icon-192.png', m('icon-192.png', C[1][2]), out, 'pica'],
        ['intrarea de 48 px lipsa din favicon.ico', m('favicon.ico 48 px', null), out, 'pica'],
      ];
      for (const [desc, list, fr, want] of P) {
        const r = await compare(p, list, fr), got = r.every(x => x.ok) ? 'trece' : 'pica', ok = got === want;
        console.log((ok ? '  OK  ' : 'GRESIT') + ' ' + desc + ': ' + got + ' (asteptat: ' + want + ')' + (got === 'pica' ? ' — ' + r.filter(x => !x.ok).map(x => x.name + ': ' + x.text).join(' | ').slice(0, 300) : ''));
        if (!ok) process.exitCode = 1;
      }
    }
  } finally { await b.close(); }
  if (check) return;
  fs.writeFileSync(path.join(SRC, 'icon-192.png'), out[192]); fs.writeFileSync(path.join(SRC, 'icon-512.png'), out[512]);
  fs.writeFileSync(path.join(SRC, 'favicon.ico'), ico([[16, out[16]], [32, out[32]], [48, out[48]]]));
  console.log('scris: src/icon-192.png, src/icon-512.png, src/favicon.ico (16, 32, 48)');
})().catch(e => { console.error(e); process.exit(1); });
