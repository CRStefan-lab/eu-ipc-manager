// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.37 - fila ATP / Proteine prin click, in ambele limbi: eticheta filei, cardurile, dialogul unui test de proteine (tipurile de proba
// fara apa / aer / testul biologic, previzualizarea „atentie”, validarea fara culoare), salvarea, „Salveaza si adauga alta”, filtrul pe tip,
// editarea, randul din tabel si raportul Word „Analiza Autocontrol” (ATP-ul numara doar ATP). Totul prin butoanele paginii; datele se
// citesc la final din IndexedDB (ga). Iesire 1 daca pica ceva.
//   node dev-tools/eu-tools/atp_click.js <dist> <port> [demo.json]
// 0.38 (P3): in editia EU ATP si proteinele sunt doua file (setAutoType('atp') = modulul ATP pe schelet, setAutoType('prot') = testele de
// proteine), deci testele de proteine se fac din fila lor, filtrul pe tip nu mai exista, iar click pe o celula a matricei filtreaza tabelul
// (D8, de la P2) in loc sa deschida fereastra. Editia RO: ca la 0.37.
const path = require('path');
const boot = require('./sync2/boot.js');
const JSZip = require('jszip');
const DIST = process.argv[2], PORT = +process.argv[3] || 3570;
const DEMO = process.argv[4] || path.join(__dirname, '..', 'demo_data.json');
let fail = 0;
const ok = (name, got, want) => { const g = typeof got === 'string' ? got : JSON.stringify(got), w = typeof want === 'string' ? want : JSON.stringify(want);
  const pass = g === w; if (!pass) fail++; console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
const has = (name, text, re, want = true) => ok(name, re.test(text), want);

// Word: saveAs prins in pagina; dialogul de semnatari (daca apare) se confirma cu butonul lui de generare
async function docText(p, click) {
  await p.evaluate(() => { window.__cap = []; window.saveAs = (blob, name) => { const fr = new FileReader(); fr.onload = () => window.__cap.push({ name, data: fr.result }); fr.readAsDataURL(blob); }; });
  await p.click(click);
  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => window.__cap.length > 0)) break;
    const b = await p.$('#mov.sh .md-f button.btn.bp, #mov.sh button.btn.bp');
    if (b && /Descarca|Download|Continu/i.test(await b.innerText())) await b.click();
    await p.waitForTimeout(500);
  }
  const c = (await p.evaluate(() => window.__cap))[0];
  if (!c) return { name: '', text: '' };
  const z = await JSZip.loadAsync(Buffer.from(c.data.split(',')[1], 'base64'));
  const xml = await z.file('word/document.xml').async('string');
  return { name: c.name, text: xml.replace(/<\/w:tc>/g, ' | ').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'") };
}
const main = p => p.evaluate(() => document.getElementById('app-mn').innerText);
const preview = p => p.evaluate(() => (document.getElementById('f-atp-result-preview') || {}).innerText || '');
async function goAtp(p, t = 'atp', v = 'lst') { await p.evaluate(() => nav('autocontrol')); await p.waitForTimeout(700); await p.click('#app-mn [onclick="setAutoType(\'' + t + '\')"], #app-mn [onclick="_acFamTab(\'' + t + '\')"]'); await p.waitForTimeout(700); await viewL(p, v) }
// Probe 2026-12-13 (P2-P3): fiecare modul are vederile Situatia ('sit': povestea, matricea) si Lista ('lst': filtrele, tabelul); goAtp duce implicit in Lista
async function viewL(p, v) { if (await p.evaluate(v => _acView !== v, v)) { await p.click(`#app-mn [onclick="_acViewTab('${v}')"]`); await p.waitForTimeout(600) } }
// cifra n a povestii (0 procentul, 1 cate, 2 neconforme, 3 se repeta)
const figB = (p, n) => p.evaluate(n => { const f = [...document.querySelectorAll('#app-mn .ac-st-big .ac-st-f')][n]; return f ? f.querySelector('b').innerText.trim() : null }, n);   // 0.38 P6: in editia EU fila are _acFamTab
async function openNew(p) { await p.click('#app-mn .btn.bp[onclick^="editAtp("]'); await p.waitForSelector('#f-atp-type', { timeout: 5000 }); await p.waitForTimeout(200) }
const recs = (p, reg) => p.evaluate(async g => (await ga('atp')).filter(r => r.reg_number === g), reg);

(async () => {
  const A = await boot(DIST, PORT, DEMO); const p = A.p;
  const ed = await p.evaluate(() => COUNTRY.app.defaultLang);
  console.log('Editia: ' + ed + ' — ' + DIST);
  for (const lang of ['en', 'ro']) {
    const E = lang === 'en';
    await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang(); A.year = 2026 }, lang); await p.waitForTimeout(1200);
    console.log('\n── ' + lang.toUpperCase() + ' ──');
    const PT = 'prot';   // 0.38 (P3): fila testelor de proteine (0.41 P2: fila comuna ATP / Proteine a iesit)
    await goAtp(p, 'atp', 'sit');
    const tab = await p.evaluate(() => (document.querySelector('#app-mn [onclick="setAutoType(\'atp\')"], #app-mn [onclick="_acFamTab(\'atp\')"]') || {}).innerText || '');
    const before = await p.evaluate(async () => { const l = (await ga('atp')).filter(r => r.year === 2026); return { atp: l.filter(r => atpTestType(r) === 'atp').length, prot: l.filter(r => atpTestType(r) === 'protein').length } });
    let pg = await main(p);
    {
      const tab2 = await p.evaluate(() => (document.querySelector('#app-mn [onclick="setAutoType(\'prot\')"], #app-mn [onclick="_acFamTab(\'prot\')"]') || {}).innerText || '');
      ok('EU (P3): doua file, „ATP” si „Protein residue” / „Proteine”', [tab.trim(), tab2.trim()], ['ATP', E ? 'Protein residue' : 'Proteine']);
      ok('EU (P3): modulul ATP numara doar ATP (' + before.atp + ') — cifra „teste facute” a povestii (Probe P3)', await figB(p, 1), String(before.atp));
      await goAtp(p, PT, 'sit'); pg = await main(p);
      ok('EU (P3-P4): fila proteinelor numara doar proteinele (' + before.prot + ') — cifra „teste facute”', await figB(p, 1), String(before.prot));
    }
    has('povestea proteinelor: titlul spune conformitatea la citirea initiala (Probe P3, in locul cardului)', pg, E ? /Protein residue compliance \(initial reading\) in / : /Conformitatea la proteine \(citirea initiala\) in /);

    // ── test nou de proteine ──
    const REG = 'P-' + lang + '/2026';
    await openNew(p);
    await p.selectOption('#f-atp-type', 'protein'); await p.waitForTimeout(200);
    ok('tipul „proteine”: campurile RLU si suprafata ATP ascunse, tipul probei si culoarea vizibile', await p.evaluate(() => ['f-atp-rlu-box', 'f-atp-surf-box', 'f-atp-ptype-box', 'f-atp-prot-box'].map(i => getComputedStyle(document.getElementById(i)).display !== 'none')), [false, false, true, true]);
    const pts = await p.$$eval('#f-atp-ptype option', o => o.map(x => x.textContent).filter(t => t !== '—'));
    ok('tipurile de proba = atpProtProbeTypes (fara apa, aer, testul biologic), alfabetic', pts, await p.evaluate(() => atpProtProbeTypes().map(x => x.name)));
    has('tipurile de proba: fara apa / aer / indicator biologic', pts.join('|'), /(^|\|)(Aeromicroflora|Airborne microflora|Sterile — apa|Sterile — water|Test biologic sterilizare|Sterilisation biological indicator)(\||$)/, false);
    // validarea: fara culoare nu se salveaza
    const d0 = A.dialogs.length;
    await p.selectOption('#f-atp-sec', { index: 1 }); await p.selectOption('#f-atp-ptype', { index: 1 }); await p.fill('#f-atp-reg', REG);
    await p.click('#mov .btn.bp[onclick^="saveAtp("]'); await p.waitForTimeout(400);
    ok('fara culoare: mesaj, nimic salvat', [A.dialogs.length > d0 && /proteine|protein/i.test(A.dialogs[A.dialogs.length - 1]), (await recs(p, REG)).length], [true, 0]);
    await p.selectOption('#f-atp-pres', 'caution'); await p.waitForTimeout(150);
    has('previzualizarea: „atentie” = neconform, cu recuratare', await preview(p), E ? /NON-COMPLIANT \(trace\)[\s\S]*Trace \(borderline\)[\s\S]*re-clean and retest/ : /NECONFORM \(atenție\)[\s\S]*se recurăță și se retestează/);
    await p.fill('#f-atp-lot', 'PC-2610');
    // 0.37 (D) - „Citirea kitului”: doar in editia EU
    const kitField = !!(await p.$('#f-atp-kitr'));
    ok('campul „Citirea kitului” exista doar in editia EU', kitField, ed === 'en');
    if (kitField) await p.fill('#f-atp-kitr', '!');
    await p.click('#mov .btn.bp[onclick^="saveAtp("]'); await p.waitForTimeout(800);
    let r = (await recs(p, REG))[0];
    ok('salvat: test_type protein, probe_type, culoarea, lotul, citirea kitului (EU); fara RLU si fara suprafata ATP', r && [r.test_type, !!r.probe_type, r.protein_result, r.protein_repeat, r.kit_lot, r.kit_reading, 'rlu_value' in r, 'surface_type' in r], ['protein', true, 'caution', null, 'PC-2610', ed === 'en' ? '!' : undefined, false, false]);
    pg = await main(p);   // Situatia: povestea
    await viewL(p, 'lst');
    const row = await p.evaluate(g => { const tr = [...document.querySelectorAll('#app-mn table.dt tbody tr')].find(t => t.innerText.indexOf(g) >= 0); return tr ? tr.innerText : '' }, REG);
    has('EU (P4): randul din tabel: coloana „Kit” (lotul, citirea kitului), eticheta treptei, insigna „NC !”', row, E ? /lot PC-2610[\s\S]*reading ![\s\S]*Trace \(borderline\)[\s\S]*NC !/ : /lot PC-2610[\s\S]*citire ![\s\S]*atentie[\s\S]*NC !/);
    has('povestea proteinelor: „din care N cu atentie”', pg, E ? /of which \d+ trace/ : /din care \d+ cu atentie/);
    // editarea: curat la retest; campurile interne raman, culoarea retestului se salveaza
    await p.click('#app-mn table.dt button[onclick="editAtp(&quot;' + r.id + '&quot;)"], #app-mn table.dt button[onclick=\'editAtp(' + JSON.stringify(r.id) + ')\']').catch(async () => { await p.evaluate(id => editAtp(id), r.id) });
    await p.waitForSelector('#f-atp-prep', { timeout: 5000 }); await p.waitForTimeout(200);
    ok('editarea: dialogul se deschide pe tipul „proteine”', await p.$eval('#f-atp-type', s => s.value), 'protein');
    await p.selectOption('#f-atp-prep', 'clean'); await p.waitForTimeout(150);
    has('previzualizarea retestului: conform', await preview(p), E ? /Retest: COMPLIANT/ : /Retest: CONFORM/);
    await p.click('#mov .btn.bp[onclick^="saveAtp("]'); await p.waitForTimeout(800);
    r = (await recs(p, REG))[0];
    ok('dupa editare: retest curat, verdictul retestului conform, un singur test', [r.protein_repeat, await p.evaluate(x => atpVerdict(x, true), r), (await recs(p, REG)).length], ['clean', 'conform', 1]);

    // ── „Salveaza si adauga alta” pe un test ATP: tipul, sectia, suprafata, nr. de inregistrare raman; citirea se goleste ──
    const REG2 = 'A-' + lang + '/2026';
    await goAtp(p);
    await openNew(p);
    await p.selectOption('#f-atp-sec', { index: 1 }); await p.selectOption('#f-atp-surf', { index: 1 }); await p.fill('#f-atp-reg', REG2); await p.fill('#f-atp-rlu', '90');
    await p.click('#mov .btn.bo[onclick="saveAtpAndNew()"]'); await p.waitForTimeout(900);
    ok('„Salveaza si adauga alta”: testul ATP salvat, dialogul nou cu tipul, nr. de inregistrare si suprafata pastrate, RLU gol',
      [(await recs(p, REG2)).length, await p.evaluate(() => [document.getElementById('f-atp-type').value, document.getElementById('f-atp-reg').value, !!document.getElementById('f-atp-surf').value, document.getElementById('f-atp-rlu').value])],
      [1, ['atp', REG2, true, '']]);
    await p.evaluate(() => closeM()); await p.waitForTimeout(300);

    // ── filtrul pe tip (editia RO); editia EU: fila proteinelor arata doar proteine, modulul ATP doar ATP ──
    {
      await goAtp(p, PT);
      const pr = await p.evaluate(async () => [document.querySelectorAll('#ac-tbl table.dt tbody tr').length, (await ga('atp')).filter(r => r.year === 2026 && atpTestType(r) === 'protein').length, /RLU/.test(document.querySelector('#ac-tbl thead').innerText)]);
      ok('EU (P4): fila proteinelor — tabelul are toate testele de proteine ale anului si nicio coloana RLU', [pr[0], pr[2]], [Math.min(pr[1], 50), false]);
      await goAtp(p);
      const n = await p.evaluate(async () => { const rows = document.querySelectorAll('#ac-tbl table.dt tbody tr').length; const l = (await ga('atp')).filter(r => r.year === 2026); return [rows, l.filter(r => atpTestType(r) === 'atp').length, (document.querySelector('#ac-tbl') || {}).innerText.includes('P-') ] });
      ok('EU (P3): modulul ATP — tabelul are toate testele ATP ale anului si niciun test de proteine', [n[0], n[2]], [Math.min(n[1], 50), false]);
      await goAtp(p, PT);
    }

    // ── 0.37 (3): cautarea dupa nr. de inregistrare (ATP / Proteine), cu o parte din numar si fara spatii ──
    if (await p.$('#atp-f-reg')) {
      await p.fill('#atp-f-reg', ' p-' + lang + ' /20'); await p.waitForTimeout(500);
      const regs = await p.evaluate(() => [...document.querySelectorAll('#app-mn table.dt tbody tr')].map(t => t.cells[2] && t.cells[2].innerText.trim()));
      ok('ATP: cautarea dupa o parte din nr. de inregistrare (fara spatii, fara majuscule) gaseste doar testul lui', regs, [REG]);
      ok('ATP: campul de cautare pastreaza focusul', await p.evaluate(() => document.activeElement && document.activeElement.id), 'atp-f-reg');
      await p.fill('#atp-f-reg', ''); await p.waitForTimeout(400);
    } else ok('ATP: campul de cautare dupa nr. de inregistrare exista', false, true);
    // ── matricea probelor: click pe celula filtreaza tabelul (D8); fereastra celulei si fila Probe 14.24 au iesit la 0.41 P1 ──
    await p.evaluate(() => { nav('autocontrol') }); await p.waitForTimeout(700);
    await p.click('#app-mn [onclick="setAutoType(\'micro\')"], #app-mn [onclick="_acFamTab(\'micro\')"]'); await p.waitForTimeout(500);
    const cell = await p.$('#app-mn .ac-matrix td[onclick]');
    if (cell) {
      // D8, P2: click pe celula filtreaza tabelul de dedesubt; fereastra nu mai exista (verificat pe larg in ac_click.js)
      await cell.click(); await p.waitForTimeout(600);
      ok('EU (D8): click pe celula — fara fereastra, tabelul filtrat (doua etichete)', await p.evaluate(() => [!!document.getElementById('ac-popup-el'), document.querySelectorAll('#app-mn .ac-chip').length]), [false, 2]);
      await p.evaluate(() => _acClr('all')); await p.waitForTimeout(400);
    } else ok('matricea are celule', false, true);
    // ── 0.37 (A): paginarea tabelului de probe, sus si jos, aceeasi functie ──
    await p.evaluate(() => { A.year = 2026; Object.keys(_autoProbeFilters).forEach(k => { _autoProbeFilters[k] = '' }); setAutoQ('all'); _autoType = 'micro'; _autoTab = 'prezentare'; _acView = 'lst'; render() }); await p.waitForTimeout(700);
    const pgA = () => p.evaluate(() => { const b = [...document.querySelectorAll('#app-mn .ac-pag')]; const t = document.querySelector('#app-mn table.dt');
      return { n: b.length, txt: b.map(x => x.querySelector('span').innerText.trim()), topAboveTable: !!(b[0] && t && (b[0].compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)),
        bottomBelow: !!(b[1] && t && (t.compareDocumentPosition(b[1]) & Node.DOCUMENT_POSITION_FOLLOWING)), first: t ? t.tBodies[0].rows[0].cells[0].innerText.trim() : '' } });
    const pg1 = await pgA();
    ok('Probe: paginarea apare deasupra si dedesubtul tabelului, cu acelasi text', [pg1.n, pg1.topAboveTable, pg1.bottomBelow, pg1.txt[0] === pg1.txt[1], /(Page|Pagina) 1\//.test(pg1.txt[0] || ''), pg1.first], [2, true, true, true, true, '1']);
    await p.click('#app-mn .ac-pag:first-of-type button[onclick="setAutoPage(1)"], #app-mn .ac-pag button[onclick="setAutoPage(1)"]'); await p.waitForTimeout(600);
    const pg2 = await pgA();
    ok('Probe: butonul de sus duce la pagina 2 (ambele randuri de paginare arata 2, primul rand e 51)', [pg2.n, /(Page|Pagina) 2\//.test(pg2.txt[0] || ''), pg2.txt[0] === pg2.txt[1], pg2.first], [2, true, true, '51']);
    const nb = await p.$$('#app-mn .ac-pag'); if (nb[1]) { await (await nb[1].$('button[onclick="setAutoPage(0)"]')).click(); await p.waitForTimeout(600) }
    ok('Probe: butonul de jos « duce inapoi la pagina 1', (await pgA()).first, '1');
    // ── 0.37 (3): Configurare, tipurile de proba alfabetic; ordinea salvata neschimbata ──
    const cfgOrd = await p.evaluate(async () => { const before = JSON.stringify(CFG.probe_types); _cfgTab = 'dateintro'; nav('config'); await new Promise(r => setTimeout(r, 900));
      const el = [...document.querySelectorAll('#app-mn .tag-list')].find(x => x.querySelector('[onclick^="renameProbe("]'));
      const shown = el ? [...el.querySelectorAll('.tag')].map(t => t.firstChild.textContent) : [];
      return { shown, sorted: shown.slice().sort((a, b) => a.localeCompare(b)), same: before === JSON.stringify(CFG.probe_types),
        idxOk: el ? [...el.querySelectorAll('.tag')].every(t => { const i = +t.querySelector('[onclick^="renameProbe("]').getAttribute('onclick').match(/\d+/)[0]; const p = CFG.probe_types[i]; return (typeof p === 'string' ? p : p.name) === t.firstChild.textContent }) : false } });
    ok('Configurare: tipurile de proba afisate alfabetic, fiecare cu indexul real, lista salvata neatinsa', [cfgOrd.shown.length > 5, JSON.stringify(cfgOrd.shown) === JSON.stringify(cfgOrd.sorted), cfgOrd.idxOk, cfgOrd.same], [true, true, true, true]);
    // ── dashboard, „Situatia”, tabelul indicatorilor (1.3): randul testelor de proteine (0.37, commit 2; dashboard 14.12.2026: randul din panoul
    // „Perioada aceasta” a iesit, ramane cel din card, cu procentul de conformitate si numarul testelor) ──
    const st = await p.evaluate(async () => { const l = (await ga('atp')).filter(r => r.year === 2026 && atpTestType(r) === 'protein'); return { n: l.length, nc: l.filter(r => atpVerdict(r) === 'neconform').length, conf: l.filter(r => atpVerdict(r) === 'conform').length } });
    await p.evaluate(() => { A.year = 2026; CFG.dash_view = 'situatia'; nav('dashboard') }); await p.waitForTimeout(1200);
    const drow = await p.evaluate(() => { const L = _acFamName('prot', CFG.lang === 'en'); const r = document.querySelector('.sit-tb tr[data-k="prot"]'); return r ? { L: L, t: r.innerText.replace(/\s+/g, ' '), dw: r.getAttribute('data-dw') } : null });
    // 0.39 T9b - eticheta randului vine din _acFamName('prot') (T6), nu scrisa aici: aceeasi sursa ca pagina
    ok('dashboard („Situatia”): randul testelor de proteine din tabel („<_acFamName(prot)>”, numarul testelor, neconformele), cheia acMethods',
      drow && [drow.t.indexOf(drow.L) === 0 && new RegExp(' ' + st.n + ' ').test(drow.t + ' '), drow.dw, st.nc > 0 === new RegExp(', ' + st.nc + ' ').test(drow.t)], [true, 'acMethods', true]);
    // ── Word: Analiza Autocontrol, ATP-ul numara doar ATP; proteinele au rand si sectiune proprii ──
    const nAtp = await p.evaluate(async () => (await ga('atp')).filter(r => r.year === 2026 && atpTestType(r) === 'atp').length);
    await p.evaluate(() => nav('rapoarte')); await p.waitForTimeout(900);
    const d = await docText(p, '#app-mn button.btn.bp[onclick^="genWord(genAnalizaAutoWord,"]');
    has('Word „Analiza Autocontrol”: randul ATP numara doar testele ATP (' + nAtp + ')', new RegExp((E ? 'ATP \\(bioluminescence\\)' : 'ATP \\(bioluminescenta\\)') + ' \\| ' + nAtp + ' \\|').test(d.text.replace(/\s*\|\s*/g, ' | ')) ? 'x' : '', /x/);
    const dn = d.text.replace(/\s*\|\s*/g, ' | ');
    has('Word „Analiza Autocontrol”: randul „Teste rapide de proteine” (' + st.n + ' / ' + st.conf + ' / ' + st.nc + ')', dn, new RegExp((E ? 'Protein residue tests' : 'Teste rapide de proteine') + ' \\| ' + st.n + ' \\| ' + st.conf + ' \\| ' + st.nc + ' \\|'));
    has('Word „Analiza Autocontrol”: sectiunea 3.2 si nota „din care atentie”', dn, E ? /3\.2 Protein residue tests \(colorimetric\)[\s\S]*of which trace \(borderline\) \d/ : /3\.2 Teste rapide de proteine \(colorimetric\)[\s\S]*din care atentie \d/);
  }
  // ── 0.37 (B): graficul pe tip de proba din Prezentare — editia EU: primul, deschis, cu grupa de structuri; editia RO: ca 14.19 ──
  {
    await p.evaluate(async () => { if (CFG.lang !== 'en') await toggleLang(); A.year = 2026; setAutoQ('all'); nav('autocontrol') }); await p.waitForTimeout(800);
    await p.evaluate(() => { setAutoType('micro') }); await p.waitForTimeout(900);
    const lay = await p.evaluate(() => { const mn = document.getElementById('app-mn'), hdr = mn.querySelector('.ch-card:not(.plc) .chh'), mx = mn.querySelector('.ac-matrix');
      return { hdr: hdr ? hdr.innerText.trim() : null, before: !!(hdr && mx && (hdr.compareDocumentPosition(mx) & Node.DOCUMENT_POSITION_FOLLOWING)), sel: !!document.getElementById('ac-grp'), chart: mn.querySelectorAll('.ch-card:not(.plc) button.chl-r').length > 0 } });   // 0.38 P6: in editia EU lista Structuri e in randul perioadei (D3)
    const GS = '#ac-grp';
    {   // 0.38 R: ambele editii (CPIAAM 14.22 are graficul primul, deschis, cu lista Structuri)
      ok(ed.toUpperCase() + ': graficul e primul (inaintea matricei), cu randuri care se apasa, lista de structuri si randul care spune ce numara', [lay.before, lay.chart, lay.sel, /Microbiological samples by type, in the chosen period/.test(lay.hdr || '')], [true, true, true, true]);
      for (const g of ['all', 'spital', 'ambul', 'spzi']) {
        await p.selectOption(GS, g); await p.waitForTimeout(900);
        const r = await p.evaluate(async g => { const pts = (CFG.probe_types || []).map(x => x.id), secs = (CFG.sections || []).filter(s => g === 'all' || secGroupOf(s) === g).map(s => s.id);
          const want = (await ga('autocontrol')).filter(x => x.year === 2026 && pts.indexOf(x.probe_type) >= 0 && secs.indexOf(x.section) >= 0).length;
          // 1.2+ (graficele): cifra scrisa pe rand, „9 of 108”; suma celor doua numere = neconformele si totalul reale
          let got = 0; document.querySelectorAll('#app-mn .ch-card:not(.plc) .chl-v').forEach(v => { const m = v.innerText.match(/of (\d+)/); if (m) got += +m[1]; });
          return { want, got, sel: document.getElementById('ac-grp').value } }, g);
        ok(ed.toUpperCase() + ': grupa „' + g + '” — graficul numara probele microbiologice ale structurilor din grupa (' + r.want + ')', [r.sel, r.got], [g, r.want]);
      }
      await p.selectOption(GS, 'all'); await p.waitForTimeout(500);
    }
  }
  // ── 0.37 (E): treapta „atentie” = setarea spitalului (doar editia EU): bifa din Configurare → Suprafete ATP/UV; pagina, panoul, Word ──
  {
    await p.evaluate(async () => { if (CFG.lang !== 'en') await toggleLang(); A.year = 2026; _cfgTab = 'dateintro'; nav('config') }); await p.waitForTimeout(1000);
    const box = await p.$('#cfg-prot-nc');
    ok('Configurare: bifa „A trace (borderline) result is non-compliant” exista doar in editia EU, bifata implicit', box ? [true, await box.isChecked()] : [false], ed === 'en' ? [true, true] : [false]);
    if (box) {
      const snap = async () => { await goAtp(p, ed === 'en' ? 'prot' : 'atp', 'sit'); const kp = await figB(p, 0);   // 0.38 (P3): proteinele au fila lor in editia EU; Probe P3: procentul povestii
        await viewL(p, 'lst');
        const caut = await p.evaluate(() => [...document.querySelectorAll('#app-mn table.dt tbody tr')].filter(t => /Trace \(borderline\)/.test(t.innerText)).map(t => (t.innerText.match(/\b(NC|C) !/) || [''])[0]));
        const st = await p.evaluate(async () => { const l = (await ga('atp')).filter(r => r.year === 2026 && atpTestType(r) === 'protein'); return { conf: l.filter(r => atpVerdict(r) === 'conform').length, nc: l.filter(r => atpVerdict(r) === 'neconform').length, caut: l.filter(r => atpIsCaution(r)).length } });
        await p.evaluate(() => { CFG.dash_view = 'situatia'; nav('dashboard') }); await p.waitForTimeout(1000);
        const drow = await p.evaluate(() => { const r = document.querySelector('.sit-tb tr[data-k="prot"]'); return r ? r.innerText.replace(/\s+/g, ' ') : '' });
        await p.evaluate(() => nav('rapoarte')); await p.waitForTimeout(900);
        const d = await docText(p, '#app-mn button.btn.bp[onclick^="genWord(genAnalizaAutoWord,"]');
        return { caut, kp, st, drow, word: (d.text.match(/of which trace \(borderline\) \d+ \(counted as [^;]+;/) || [''])[0] } };
      const s1 = await snap();
      await p.evaluate(async () => { _cfgTab = 'dateintro'; nav('config') }); await p.waitForTimeout(900);
      await p.evaluate(() => { const b = document.getElementById('cfg-prot-nc'); b.click() }); await p.waitForTimeout(700);
      const saved = await p.evaluate(async () => [CFG.prot_attention_nc, (await _cfgLoadMain() || {}).prot_attention_nc]);
      ok('debifat: CFG.prot_attention_nc = false, salvat in configurare', saved, [false, false]);
      const s2 = await snap();
      ok('implicit: atentie = neconform (insigna „NC !”, nota Word „counted as non-compliant”)', [s1.caut.length > 0 && s1.caut.every(x => x === 'NC !'), /counted as non-compliant/.test(s1.word)], [true, true]);
      ok('debifat: atentie = conform cu avertisment (insigna „C !”, nota Word „counted as compliant with a warning”), istoricul recalculat',
        [s2.caut.length === s1.caut.length && s2.caut.every(x => x === 'C !'), /counted as compliant with a warning/.test(s2.word), s2.st.conf === s1.st.conf + s1.st.caut, s2.st.nc === s1.st.nc - s1.st.caut], [true, true, true, true]);
      // dashboard 14.12.2026: randul din „Perioada aceasta” a iesit; procentul din „Autocontrol pe metode” urmeaza setarea (acFamCount -> atpVerdict)
      ok('procentul povestii si randul din tabelul „Situatiei” se schimba cu setarea', [s1.kp !== s2.kp, s1.drow !== '' && s1.drow !== s2.drow], [true, true]);
      await p.evaluate(async () => { _cfgTab = 'dateintro'; nav('config') }); await p.waitForTimeout(900);
      await p.evaluate(() => document.getElementById('cfg-prot-nc').click()); await p.waitForTimeout(600);
      ok('bifat la loc: CFG.prot_attention_nc = true', await p.evaluate(() => CFG.prot_attention_nc), true);
      await p.evaluate(() => _goSecuritate()); await p.waitForTimeout(800);
      has('pagina Securitate: fraza despre setarea treptei „atentie”', await main(p), /protein residue trace setting is one of these hospital settings[\s\S]*nothing is stored on the test/);

      // ── 0.42 (K1): scara kitului din cardul Configurare → Suprafete ATP/UV, prin click; apoi dialogul de proteine si Ajutorul o arata ──
      const cfgOpen = async () => { await p.evaluate(() => { _cfgTab = 'dateintro'; nav('config') }); await p.waitForTimeout(900);
        await p.evaluate(() => { document.querySelectorAll('.pn-collapsed').forEach(e => e.classList.remove('pn-collapsed')); document.querySelectorAll('details').forEach(d => { d.open = true }) }); await p.waitForTimeout(200); };
      const lblIn = async i => (await p.$$('#cfg-kit-steps .cfg-kit-lbl'))[i];
      const protHint = async () => { await goAtp(p, 'prot'); await openNew(p); await p.selectOption('#f-atp-type', 'protein'); await p.waitForTimeout(250); const t = await preview(p); await p.evaluate(() => closeM()); await p.waitForTimeout(300); return t; };
      await cfgOpen();
      ok('K1: cardul scarii kitului — numele, trei randuri goale, fara „Remove kit scale” (nicio scara salvata)',
        await p.evaluate(() => [!!document.getElementById('cfg-kit-name'), document.querySelectorAll('#cfg-kit-steps .cfg-kit-row').length, !!document.querySelector('[onclick="removeProtKitScale()"]')]), [true, 3, false]);
      has('K1: fara scara, dialogul de proteine are fraza generala (treptele din instructiunile kitului)', await protHint(), /read against its instructions for use/);
      await cfgOpen();
      await p.fill('#cfg-kit-name', 'Clean kit'); await (await lblIn(0)).fill('✓');
      let d1 = A.dialogs.length; await p.click('[onclick="saveProtKitScale()"]'); await p.waitForTimeout(500);
      ok('K1: o singura treapta completata — mesajul „at least 2 steps”, nimic salvat', [A.dialogs.length > d1 && /at least 2 steps/.test(A.dialogs[A.dialogs.length - 1]), await p.evaluate(() => !!CFG.prot_kit_scale)], [true, false]);
      await (await lblIn(1)).fill('!'); await (await lblIn(2)).fill('X');
      await p.click('[onclick="_cfgKitAdd()"]'); await p.waitForTimeout(200);
      ok('K1: „+ Step” adauga un rand, textul scris ramane (fara render)', await p.$$eval('#cfg-kit-steps .cfg-kit-lbl', x => x.map(i => i.value)), ['✓', '!', 'X', '']);
      await (await lblIn(3)).fill('x');
      d1 = A.dialogs.length; await p.click('[onclick="saveProtKitScale()"]'); await p.waitForTimeout(500);
      ok('K1: etichete duplicate (X / x) — mesajul, nimic salvat', [A.dialogs.length > d1 && /must be different/.test(A.dialogs[A.dialogs.length - 1]), await p.evaluate(() => !!CFG.prot_kit_scale)], [true, false]);
      await (await lblIn(3)).fill('XX');
      await p.click('[onclick="saveProtKitScale()"]'); await p.waitForTimeout(900);
      const KITW = { name: 'Clean kit', steps: [{ label: '✓', state: 'clean' }, { label: '!', state: 'caution' }, { label: 'X', state: 'fail' }, { label: 'XX', state: 'fail' }] };
      ok('K1: salvat prin „Save kit scale” — CFG.prot_kit_scale si in configurarea din baza', await p.evaluate(async () => [CFG.prot_kit_scale, (await _cfgLoadMain() || {}).prot_kit_scale]), [KITW, KITW]);
      has('K1: dialogul de proteine arata fraza cu scara kitului', await protHint(), /The hospital’s kit \(Clean kit\): ✓ = no detectable protein; ! = trace \(borderline\); X, XX = protein detected\./);
      await p.evaluate(() => nav('ajutor')); await p.waitForTimeout(900);
      const faq = await p.evaluate(() => document.getElementById('app-mn').textContent);
      ok('K1: Ajutorul (intrebarea despre proteine) arata scara kitului; exemplul Medi-Check a iesit', [/The hospital’s kit \(Clean kit\)/.test(faq), /Medi-Check: ✓/.test(faq)], [true, false]);
      await cfgOpen();
      await p.click('[onclick="removeProtKitScale()"]'); await p.waitForTimeout(900);
      ok('K1: „Remove kit scale” (cu confirmare) — scara stearsa si din baza', await p.evaluate(async () => [CFG.prot_kit_scale === undefined, (await _cfgLoadMain() || {}).prot_kit_scale === undefined]), [true, true]);
      has('K1: dupa stergere, dialogul revine la fraza generala', await protHint(), /read against its instructions for use/);
    }
  }
  ok('fara erori in pagina', A.errors, []);
  await A.close();
  console.log('\n' + (fail ? fail + ' esuate.' : 'Toate trec.'));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('EROARE ' + e.stack); process.exit(1) });
