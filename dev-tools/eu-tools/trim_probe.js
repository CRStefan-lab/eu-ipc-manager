// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.43 (T0) - verificarea documentelor Word ale rapoartelor pe demo, prin click (ca pps_click.js): genereaza Raportul trimestrial pe
// trimestrele cerute si Raportul Anual, in limba aleasa, si scrie pentru fiecare document:
//   <out>/<nume>.docx          documentul
//   <out>/<nume>.docx.txt      textul (un paragraf / un rand de tabel pe linie; celulele separate prin „ | ”)
//   <out>/summary.json         pe document: numarul de caractere, imaginile (latime x inaltime in px, marimea), titlurile (Heading)
// Comparatia „inainte / dupa” se face linie cu linie: node trim_probe.js --diff <out_inainte> <out_dupa> (doar liniile schimbate, nominal).
//
// Documentele: T<q>.docx, T<q>_PV.docx (varianta proces-verbal, 0.43 T2), Anual.docx, PV_Anual.docx, PV_Anual_integral.docx (1.2).
// Utilizare: node dev-tools/eu-tools/trim_probe.js <dist> <port> <demo.json> <out> [an=2026] [trimestre=2,3] [--lang ro|en]
//            node dev-tools/eu-tools/trim_probe.js --diff <dirA> <dirB>
// Datele sunt cele din demo (sintetice); nimic nu iese in afara directorului <out>.
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');

function docxText(f) {
  const xml = cp.execFileSync('unzip', ['-p', f, 'word/document.xml'], { maxBuffer: 64 << 20 }).toString()
    .replace(/<w:tc>[\s\S]*?<\/w:tc>/g, c => c.replace(/<\/w:p>(?![\s\S]*<\/w:p>)/, '').replace(/<\/w:p>/g, ' '));   // paragrafele unei celule raman pe randul ei
  // un rand de tabel = o linie, celulele cu „ | ”; un paragraf in afara tabelului = o linie
  return xml.replace(/<\/w:tc>/g, ' | ').replace(/<\/w:tr>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, '\t')
    .replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .split('\n').map(l => l.replace(/\s+\|\s*$/, '').replace(/[ \t]+/g, ' ').trim()).filter(Boolean).join('\n') + '\n';
}
function docxImages(f) {
  const list = cp.execFileSync('unzip', ['-l', f]).toString().split('\n').map(l => l.trim().split(/\s+/)).filter(a => a[3] && /^word\/media\//.test(a[3]));
  return list.map(a => {
    const buf = cp.execFileSync('unzip', ['-p', f, a[3]], { maxBuffer: 64 << 20 });
    const png = buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47;
    return { file: path.basename(a[3]), bytes: +a[0], w: png ? buf.readUInt32BE(16) : null, h: png ? buf.readUInt32BE(20) : null };
  });
}
function docxHeadings(f) {
  // titlurile rapoartelor (wH1 / wH2 din rapoarte.js) nu au stil Heading: H1 = paragraf bold 13 pt pe fundal (w:shd), H2 = bold 11 pt cu bordura de jos
  const xml = cp.execFileSync('unzip', ['-p', f, 'word/document.xml'], { maxBuffer: 64 << 20 }).toString().replace(/<w:tbl>[\s\S]*?<\/w:tbl>/g, '');
  const out = [];
  for (const m of xml.matchAll(/<w:p>([\s\S]*?)<\/w:p>/g)) {
    const x = m[1], pPr = (x.match(/<w:pPr>[\s\S]*?<\/w:pPr>/) || [''])[0];
    const t = x.replace(/<[^>]+>/g, '').trim(); if (!t || !/<w:b\/>/.test(x)) continue;
    if (/<w:sz w:val="26"\/>/.test(x) && /<w:shd /.test(pPr)) out.push('H1 ' + t);
    else if (/<w:sz w:val="22"\/>/.test(x) && /<w:pBdr>[\s\S]*<w:bottom /.test(pPr)) out.push('H2 ' + t);
  }
  return out;
}

function diff(a, b) {
  const A = path.resolve(a), B = path.resolve(b);
  const files = [...new Set([...fs.readdirSync(A), ...fs.readdirSync(B)])].filter(f => f.endsWith('.docx.txt')).sort();
  for (const f of files) {
    const la = fs.existsSync(path.join(A, f)) ? fs.readFileSync(path.join(A, f), 'utf8').split('\n') : [];
    const lb = fs.existsSync(path.join(B, f)) ? fs.readFileSync(path.join(B, f), 'utf8').split('\n') : [];
    const ca = {}, cb = {}; la.forEach(l => { ca[l] = (ca[l] || 0) + 1 }); lb.forEach(l => { cb[l] = (cb[l] || 0) + 1 });
    const minus = la.filter(l => l && (cb[l] || 0) < ca[l] && (cb[l] = (cb[l] || 0) + 1, true));
    const cb2 = {}; lb.forEach(l => { cb2[l] = (cb2[l] || 0) + 1 }); const ca2 = {}; la.forEach(l => { ca2[l] = (ca2[l] || 0) + 1 });
    const plus = lb.filter(l => l && (ca2[l] || 0) < cb2[l] && (ca2[l] = (ca2[l] || 0) + 1, true));
    console.log('### ' + f + '  (-' + minus.length + ' +' + plus.length + ')');
    minus.forEach(l => console.log('  - ' + l.slice(0, 220)));
    plus.forEach(l => console.log('  + ' + l.slice(0, 220)));
  }
  const sa = fs.existsSync(path.join(A, 'summary.json')) ? JSON.parse(fs.readFileSync(path.join(A, 'summary.json'))) : {};
  const sb = fs.existsSync(path.join(B, 'summary.json')) ? JSON.parse(fs.readFileSync(path.join(B, 'summary.json'))) : {};
  for (const k of [...new Set([...Object.keys(sa), ...Object.keys(sb)])].sort()) {
    const ia = (sa[k] || {}).images || [], ib = (sb[k] || {}).images || [];
    console.log('### ' + k + ' imagini: ' + ia.length + ' -> ' + ib.length + ' (' + ia.map(i => i.w + 'x' + i.h).join(', ') + ' -> ' + ib.map(i => i.w + 'x' + i.h).join(', ') + ')');
    const ha = (sa[k] || {}).headings || [], hb = (sb[k] || {}).headings || [];
    if (JSON.stringify(ha) !== JSON.stringify(hb)) { console.log('  titluri inainte: ' + ha.join(' / ')); console.log('  titluri dupa:    ' + hb.join(' / ')); }
  }
}

async function run(argv) {
  const boot = require('./sync2/boot.js');
  const lang = argv.includes('--lang') ? argv[argv.indexOf('--lang') + 1] : 'ro';
  const pos = argv.filter((x, i) => !/^--/.test(x) && !(argv[i - 1] === '--lang'));
  const [dist, port, demo, out, yr, qs] = pos;
  fs.mkdirSync(out, { recursive: true });
  const A = await boot(dist, +port, demo); const p = A.p;
  await p.evaluate(async (a) => { CFG.lang = a.l; await saveCfg(true, true); if (typeof updateMO === 'function') updateMO(); A.year = +a.y; }, { l: lang, y: yr || 2026 });   // updateMO: lunile in limba aleasa, ca la schimbarea limbii din aplicatie (pana la T2 raman ale demo-ului)
  const summary = {};
  const grab = async (expr, name) => {
    const ev = p.waitForEvent('download', { timeout: 90000 }); ev.catch(() => {});
    p.evaluate(expr).catch(e => console.log('eroare in pagina', e.message));   // nu se asteapta: generatorul poate cere confirmare intr-un dialog
    for (let i = 0; i < 8; i++) { await p.waitForTimeout(700); const c = await p.evaluate(() => { const m = document.getElementById('mov'); if (m && m.classList.contains('sh')) { const b = m.querySelector('.btn.bp'); if (b) { b.click(); return 1 } } return 0 }); if (!c && i > 2) break }
    const d = await ev; const f = path.join(out, name); await d.saveAs(f);
    const txt = docxText(f); fs.writeFileSync(f + '.txt', txt);
    summary[name] = { file: d.suggestedFilename(), chars: txt.length, images: docxImages(f), headings: docxHeadings(f) };
    console.log(name + ': ' + summary[name].images.length + ' imagini, ' + txt.length + ' caractere, ' + summary[name].headings.length + ' titluri');
  };
  for (const q of (qs || '2,3').split(',')) await grab('genTrimestrial(' + (+q) + ')', 'T' + q + '.docx');
  // 0.43 (T2): varianta „ca proces-verbal de sedinta” (bifa de pe pagina Rapoarte = opts.pv) si PV-ul anual, documente proprii
  for (const q of (qs || '2,3').split(',')) await grab('genTrimestrial(' + (+q) + ',{pv:true})', 'T' + q + '_PV.docx');
  await grab('genRaportAnualWord()', 'Anual.docx');
  await grab('genPVCPIAAM()', 'PV_Anual.docx');
  // 1.2: PV-ul anual e scurt implicit; varianta cu continutul integral (bifa rap-pv-full = opts.full) e documentul de pana la 1.2
  await grab('genPVCPIAAM({full:true})', 'PV_Anual_integral.docx');
  fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 1));
  console.log('erori de pagina: ' + A.errors.length + (A.errors.length ? ' ' + JSON.stringify(A.errors) : ''));
  await A.close();
}

if (process.argv[2] === '--diff') diff(process.argv[3], process.argv[4]);
else run(process.argv.slice(2)).catch(e => { console.log('EROARE', e.message); process.exit(1) });
