// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// iaam_form_click.js (1.4) — formularul de caz IAAM, prin click, pe demo-ul romanesc cu profilul Romaniei:
//   1. un caz nou nu are niciun raspuns medical pus de aplicatie; parcurs pe toti pasii si salvat, raspunsurile nealese raman goale;
//   2. salvarea cere sectia; o data imposibila opreste salvarea, cu mesajul langa camp si in bara de jos;
//   3. butoanele de raspuns: un click alege, al doilea sterge; „Da” la contacti si la focar arata detaliile, iar ce e scris ramane la vedere;
//   4. propunerile de un click (sectia, medicul, „Azi”, clasificarea ca la pasul 3); potrivirea cu un pacient anterior;
//   5. lista pasilor spune ce lipseste, iar un caz incomplet se deschide la primul pas incomplet;
//   6. dublarea nu copiaza raspunsurile despre pacient;
//   9. factorii de risc si istoricul clinic sunt obligatorii: „nu are” e un raspuns si nu sta langa un factor sau un istoric scris;
//   7. fiecare caz din demo, deschis, trecut prin toti pasii si salvat, ramane la fel (in afara de campurile noi declarate mai jos).
// Uz: node dev-tools/eu-tools/iaam_form_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node iaam_form_click.js <dist> <port>'); process.exit(2); }
const DEMO = path.join(__dirname, '..', 'demo_data.json'), PROF = path.join(__dirname, '..', '..', 'profiles', 'RO.json'), dir = path.resolve(dist);
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(+port);
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); const pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 820 }, locale: 'ro-RO', timezoneId: 'Europe/Bucharest' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; delete window.showSaveFilePicker } catch (e) {} window.showOpenFilePicker = undefined; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://localhost:' + port + '/'); await p.waitForTimeout(2000);
  const fc = p.waitForEvent('filechooser'); await p.evaluate(() => { wizSkipImport() }); await (await fc).setFiles(DEMO);
  await p.waitForLoadState('load'); await p.waitForTimeout(5000);
  await p.evaluate(async pr => { if (CFG.lang !== 'ro') await toggleLang(); CFG.country_profile = pr; await saveCfg(); A.year = 2026; nav('iaam'); await render() }, JSON.parse(fs.readFileSync(PROF, 'utf8')).profile);
  await p.waitForTimeout(600);
  const W = ms => p.waitForTimeout(ms || 120), N = () => p.evaluate(async () => (await ga('iaam')).length), n0 = await N();
  const seg = (id, v) => p.click('#' + id + ' label:has(input[value="' + v + '"])').then(() => W()), val = id => p.evaluate(i => _iwSegVal(i), id);
  const vis = id => p.evaluate(i => { const e = document.getElementById(i); return !!(e && e.offsetParent) }, id), step = s => p.evaluate(s => iaamNavTo(s), s).then(() => W(90));
  const save = () => p.click('#iw-footer .btn:has-text("Salveaza si inchide")').then(() => W(450));
  const newRec = ids => p.evaluate(async i => (await ga('iaam')).find(x => !i.includes(x.id)), ids), ids = () => p.evaluate(async () => (await ga('iaam')).map(r => r.id));

  await p.evaluate(() => editIAAM()); await W(300);
  ok('1: caz neatins: 0 %, un singur buton plin', [await p.textContent('.iw-nav-pct strong'), await p.$$eval('#iw-footer .bp', e => e.length)], ['0%', 1]);
  await save();
  ok('2: fara sectie nu se salveaza; pasul 2, mesajul langa camp si in bara de jos', [await N() - n0, await p.evaluate(() => _iaamStep), (await p.textContent('.fg.iw-bad .iw-err')).trim(), await p.textContent('#iw-fst')],
    [0, 1, 'Alege sectia. Fara ea cazul nu se poate salva.', 'Nu se poate salva inca: lipseste sectia.']);
  await p.click('#f-sec-chips .iw-chip >> nth=0'); await W(); await p.click('#f-doc-chips .iw-chip >> nth=0'); await W();
  ok('4: sectia si medicul dintr-un click', await p.evaluate(() => [!!document.getElementById('f-sec').value, !!document.getElementById('f-doc').value]), [true, true]);
  for (const [x, y, m] of [['2026-09-14', '2026-09-04', 'Externarea e inaintea internarii (14.09.2026).'], ['2031-01-02', '', 'Data internarii e in viitor.']]) {
    await p.fill('#f-dint', x); await p.fill('#f-dext', y); await save();
    ok('2: data imposibila nu se salveaza: ' + m, [await N() - n0, (await p.textContent('.fg.iw-bad .iw-err')).trim()], [0, m]);
  }
  await p.fill('#f-dint', '2026-09-14'); await p.fill('#f-dext', '2026-09-24'); await W();
  ok('2: datele corectate: mesajul dispare', await p.evaluate(() => document.getElementById('iw-fst').hidden), true);
  for (let s = 0; s < 10; s++) await step(s);
  await step(0);
  ok('5: lista pasilor spune ce lipseste, doar la pasii vizitati si incompleti', await p.$$eval('#iw-nav .iw-nav-miss', e => e.map(x => x.textContent)), ['lipseste: categoria IAAM, infectie sau colonizare, modul de depistare, data raportarii',
    'lipseste: germenul', 'lipseste: factorii de risc', 'lipseste: antibioticul sau „fara tratament”', 'lipseste: istoricul clinic', 'lipseste: contactii de salon, focarul', 'lipseste: izolarea, precautiunile', 'lipseste: starea la externare, originea infectiei']);
  let I = await ids(); await save(); const r = await newRec(I);
  ok('1: raspunsurile medicale nealese raman goale', ['mediu', 'sex', 'detection', 'active_type', 'outbreak', 'no_contacts', 'has_contacts', 'isolation', 'ppe_used', 'terminal_cleaning', 'classification', 'cauza_deces', 'date_reported'].map(k => r[k] === undefined ? null : r[k]),
    ['', '', '', '', '', false, false, null, null, null, '', '', '']);
  await p.evaluate(i => editIAAM(i), r.id); await W(300);
  ok('5: cazul incomplet se deschide la primul pas caruia ii lipseste ceva', await p.evaluate(() => _iaamStep), 0);
  const prev = await p.evaluate(async () => (await ga('iaam')).find(x => x.patient_initials && x.date_of_birth && x.sex));
  await p.fill('#f-pinit', prev.patient_initials); await p.fill('#f-dob', prev.date_of_birth); await seg('f-sex', prev.sex); await W(800);
  ok('4: pacientul cu IAAM anterioara e recunoscut', /Pacient cu IAAM anterior identificat/.test(await p.textContent('#f-iaam-match-banner')), true);
  await seg('f-mediu', 'Rural'); const m1 = await val('f-mediu'); await seg('f-mediu', 'Rural');
  ok('3: un click alege, al doilea sterge', [m1, await val('f-mediu')], ['Rural', '']);
  await p.focus('#f-mediu input'); await p.keyboard.press('Space'); await W(); const k1 = await val('f-mediu'); await p.keyboard.press('ArrowRight'); await W();
  ok('3: si din tastatura (spatiu, sageata)', [k1, await val('f-mediu')], ['Urban', 'Rural']);
  await step(2); await p.click('#f-drap-chips .iw-chip'); await seg('f-act', 'colonizare');
  ok('4: „Azi” la data raportarii', await p.evaluate(() => document.getElementById('f-drap').value === todayISO()), true);
  await step(7); const h0 = [await vis('f-contacts-list'), await vis('f-attitude'), await vis('f-foc-det')]; await seg('f-ctc', 'da'); await seg('f-foc', 'da');
  ok('3: contactii si detaliile focarului apar la „Da”', [h0, [await vis('f-contacts-list'), await vis('f-attitude'), await vis('f-foc-det')]], [[false, false, false], [true, true, true]]);
  await p.fill('#f-foc-det', 'text scris'); await p.fill('#f-attitude', 'screening'); await seg('f-ctc', 'nu'); await seg('f-foc', 'nu');
  ok('3: ce e deja scris ramane la vedere', [await vis('f-attitude'), await vis('f-foc-det')], [true, true]);
  // 9. factorii de risc si istoricul clinic, obligatorii (26.12.2026): raspunsul „nu are” si ce il scoate
  const none = id => p.evaluate(i => { const c = document.getElementById(i); return [c.checked, c.disabled] }, id), st = k => p.locator('#iw-nav .iw-nav-item').nth(k).locator('.iw-st').getAttribute('title');
  await step(4); ok('9: fara raspuns, mesajul sta sub bifa', (await p.textContent('[data-f=f-no-rf] .iw-err')).trim(), 'Alege factorii de risc sau bifeaza ca nu are.');
  await p.click('#f-no-rf'); await W(); const n1 = [await none('f-no-rf'), await st(4), await p.locator('[data-f=f-no-rf] .iw-err').count()];
  await p.click('.rf-checks input >> nth=0'); await W(); const n2 = [await none('f-no-rf'), await st(4)]; await p.click('.rf-checks input >> nth=0'); await W();
  ok('9: „fara factori de risc” incheie pasul; un factor ales o scoate si o inchide; scos factorul, pasul e iar gol', [n1, n2, await none('f-no-rf'), await st(4)], [[[true, false], 'Complet', 0], [[false, true], 'Complet'], [false, false], 'Necompletat']);
  await p.click('#f-no-rf'); await step(1); await p.click('button[onclick="addPrevAdmRow()"]'); await p.fill('#f-prev-list input >> nth=0', 'Spitalul X'); await step(4);
  ok('9: o internare anterioara scrisa dupa „nu are” devine factor de risc', [await none('f-no-rf'), await p.evaluate(() => _iaamDraft.risk_factors.length)], [[false, true], 1]);
  await p.evaluate(() => { _iaamDraft.prev_admissions = []; removeRiskChip(_iaamDraft.risk_factors[0]) }); await p.click('#f-no-rf'); await W();
  await step(6); await p.click('#f-no-hist'); await W(); const h1 = [await none('f-no-hist'), await st(6)]; await p.click('#f-comorb .rf-checks input >> nth=0'); await W(); const h2 = [await none('f-no-hist'), await st(6)];
  await p.fill('#f-hist', 'HTA de zece ani'); await W(); const h3 = [await none('f-no-hist'), await st(6)]; await p.fill('#f-hist', ''); await p.click('#f-comorb .rf-checks input >> nth=0'); await W();
  await p.fill('#f-comorb-custom', 'Guta'); await p.click('button[onclick="addComorbCustom()"]'); await W(); const h4 = [await none('f-no-hist'), await p.locator('#f-comorb .rf-chip').count()]; await p.click('#f-comorb .rf-chip button'); await W();
  ok('9: istoricul: „fara antecedente” incheie pasul; comorbiditatile singure il lasa partial; textul il incheie; caseta de comorbiditati merge', [h1, h2, h3, h4, await none('f-no-hist')],
    [[[true, false], 'Complet'], [[false, true], 'Partial'], [[false, true], 'Complet'], [[false, true], 1], [false, false]]);
  await p.click('#f-no-hist'); await W();
  const dv = '#iw-content input[onchange^="toggleDevice"]'; await p.click(dv + ' >> nth=0'); await W(); const v1 = await st(4); await step(4); const v2 = [await none('f-no-rf'), (await p.textContent('[data-f=f-no-rf] .iw-err')).trim()];
  await step(6); await p.click(dv + ' >> nth=0'); await step(4); const v3 = await none('f-no-rf'); await p.click('#f-no-rf'); await W();
  ok('9: un dispozitiv invaziv la pasul 7 scoate „fara factori de risc” si o tine inchisa, cu motivul scris', [v1, v2, v3, await st(4)], ['Necompletat', [[false, true], 'Alege factorii de risc.'], [false, false], 'Complet']);
  await step(6); await p.fill('#f-dev-date', '2026-09-15'); await p.fill('#f-dev-custom', 'Stent'); await p.click('button[onclick="addDeviceCustom()"]'); await W();
  const q1 = [await p.inputValue('#f-dev-date'), await p.locator('#iw-content select[id=f-dev-dd]').count(), await p.locator('#f-devices .rf-chip').count()]; await p.click('#f-devices .rf-chip button'); await p.fill('#f-dev-date', ''); await W(); await step(4);   // pus si scos in aceeasi trecere, dispozitivul lasa raspunsul de la pasul 5
  ok('9: un dispozitiv adaugat din text nu sterge data dispozitivului', [q1, await none('f-no-rf')], [['2026-09-15', 1, 1], [true, false]]);
  await step(8); await seg('f-izolare', 'nu'); await seg('f-epp', 'da');
  await step(9); await p.click('#iw-content .iw-chip'); await p.selectOption('#f-status-ext', 'Decedat'); await W();
  ok('4: clasificarea ca la pasul 3; cauza decesului nu e aleasa din start', await p.evaluate(() => [document.getElementById('f-class').value, document.querySelectorAll('input[name=f-cauza-deces]:checked').length]), ['colonizare', 0]);
  await save(); const r2 = await p.evaluate(async i => (await ga('iaam')).find(x => x.id === i), r.id);
  ok('raspunsurile alese sunt salvate', [r2.mediu, r2.active_type, r2.no_contacts, r2.has_contacts, r2.outbreak, r2.isolation, r2.ppe_used, r2.terminal_cleaning === undefined, r2.classification, r2.status_externare, r2.cauza_deces, r2.no_risk_factors, r2.no_history, r2.risk_factors, r2.clinical_history],
    ['Rural', 'colonizare', true, false, 'nu', false, true, true, 'colonizare', 'Decedat', '', true, true, [], '']);
  await p.evaluate(i => editIAAM(i), r.id); await W(200);
  ok('5: cu pasii 1 si 2 completi, cazul se deschide la pasul 3', [await p.evaluate(() => _iaamStep), await p.evaluate(() => iaamMissing(_iaamDraft, 2).map(x => x.id))], [2, ['f-iaam-cat', 'f-dep']]);
  await p.evaluate(() => closeM());
  I = await ids(); const src = await p.evaluate(async () => (await ga('iaam')).find(x => x.active_type && x.outbreak && x.mediu && Array.isArray(x.contacts) && x.contacts.length && x.risk_factors.length).id);
  await p.evaluate(i => duplicateIAAM(i), src); await W(300); await save(); const d = await newRec(I);
  ok('6: dublarea lasa goale mediul, tipul, focarul, contactii, raspunsurile „nu are”, istoricul si clasificarea; pastreaza categoria', [d.clinical_history, !!d.no_risk_factors, !!d.no_history, !!d.no_antibiotic, d.mediu, d.active_type, d.outbreak, d.contacts, !!d.no_contacts, d.classification, !!d.iaam_category], ['', false, false, false, '', '', '', [], false, '', true]);
  await p.evaluate(async i => { for (const x of i) await dl('iaam', x) }, [r.id, d.id]);
  await p.evaluate(async () => editIAAM((await ga('iaam')).find(x => (x.germeni || []).length).id, 3)); await W(300);
  ok('5: deschis la Etiologie, cazul isi arata germenii: lista de cautare nu se deschide singura peste ei', await p.evaluate(() => [_iaamStep, getComputedStyle(document.getElementById('f-germ-dd')).display]), [3, 'none']);
  await p.evaluate(() => closeM());
  // 1.4, dupa verificarea separata: clicul cu apasare de 90 ms, imediat dupa ce s-a scris intr-un camp, ajunge la pasul ales
  await p.evaluate(() => editIAAM()); await W(300); await p.fill('#f-pinit', 'Z.Z.');
  const nb = await p.locator('#iw-nav .iw-nav-item').nth(1).boundingBox(); await p.mouse.move(nb.x + 60, nb.y + nb.height / 2); await p.mouse.down(); await W(90); await p.mouse.up(); await W(150);
  ok('8: scris intr-un camp, apoi clic (90 ms) pe pasul 2 din lista: se deschide pasul 2', await p.evaluate(() => [_iaamStep, _iaamDraft.patient_initials]), [1, 'Z.Z.']);
  // salvarea oprita nu muta diagnosticele secundare
  await p.selectOption('#f-sec', { index: 1 }); await p.fill('#f-dint', '2026-09-14'); await p.fill('#f-dext', '2026-09-04');
  await p.evaluate(() => { addDiagSecRow(); addDiagSecRow() }); const dg = () => p.locator('#iw-content textarea[oninput*="diag_secondary"]');
  await dg().nth(1).fill('Diabet'); await p.evaluate(() => saveIAAM()); await W(150);
  ok('8: salvarea oprita: pe ecran raman doar randurile scrise, cu numerele lor', [await dg().count(), await dg().nth(0).inputValue(), await p.evaluate(() => _iaamDraft.diag_secondary.length)], [1, 'Diabet', 1]);
  await p.fill('#f-dext', '0026-09-20'); await p.locator('#f-dext').evaluate(e => { e.focus(); e.blur() }); await W(100);
  ok('8: un an scurt se intregeste la iesirea din camp, iar zilele se recalculeaza', [await p.inputValue('#f-dext'), await p.inputValue('#f-nzi')], ['2026-09-20', '6']);
  await p.click('#iw-nav .iw-nav-item >> nth=0'); await p.click('#f-dob'); await p.fill('#f-dob', '0050-04-12'); await p.click('#f-pinit'); await W(100);
  await p.click('#iw-footer button:has-text("Salveaza si inchide")'); await W(200);
  ok('8: data nasterii cu anul „50”: salvarea oprita spune de ce, langa camp si in bara de jos', [await p.$$eval('[data-f=f-dob] .iw-err', e => e.map(x => x.textContent)), await p.locator('#iw-fst').textContent(), await p.evaluate(() => document.activeElement.id)],
    [['Data nasterii: anul nu e scris intreg.'], 'Nu se poate salva inca: Data nasterii: anul nu e scris intreg.', 'f-dob']);
  await p.click('#iw-nav .iw-nav-item >> nth=5'); await p.evaluate(() => { _iaamAtb.push({ code: 'J01CA04', name: 'Amoxicilina', date_start: '', date_stop: '' }); renderIaamSection(5) }); await W(100);
  const ab = p.locator('#iw-content input[type=date]').first(); await ab.fill('0026-10-09'); await p.click('#iw-hdr'); await W(150);
  ok('8: data unui antibiotic cu anul „26”: pe ecran si in fisa e 2026', [await ab.inputValue(), await p.evaluate(() => _iaamAtb[0].date_start)].map(x => x.slice(0, 4)), ['2026', '2026']);
  await p.evaluate(() => { closeM() });
  // o fisa veche, cu textul „Fara contacti de salon”
  await p.evaluate(async () => { const x = JSON.parse(JSON.stringify((await ga('iaam')).find(r => r.completion === 100))); x.id = 'iaam_proba_v13'; x.contacts = 'Fara contacti de salon'; delete x.no_contacts; delete x.has_contacts; await pt('iaam', x, true); await editIAAM('iaam_proba_v13', 7) });
  await W(200); ok('8: „Fara contacti de salon” dintr-o fisa veche apare ca „Nu”', await p.evaluate(() => _iwSegVal('f-ctc')), 'nu');
  await p.evaluate(() => saveIAAM()); await W(300);
  ok('8: si ramane „nu” dupa salvare', await p.evaluate(async () => iaamContactsAnswer((await ga('iaam')).find(r => r.id === 'iaam_proba_v13'))), 'nu');
  await p.evaluate(async () => { await dl('iaam', 'iaam_proba_v13') });
  // 7. campurile care se pot schimba la prima salvare, la fel ca in 1.3 (masurat pe main aab5e35): patient (copia initialelor), risk_factor_details (randuri
  // goale pentru factorii alesi) si risk_factors (internarea anterioara, dedusa din pasul 2); nou in 1.4: has_contacts, dedus din lista contactilor
  const diff = await p.evaluate(async () => { const D = {}, all = (await ga('iaam')).map(x => x.id);
    for (const id of all) { const cl = r => { const o = {}; Object.keys(r).forEach(k => { if (k[0] !== '_') o[k] = r[k] }); return o }, a = cl((await ga('iaam')).find(r => r.id === id));
      await editIAAM(id); for (let s = 0; s < 10; s++) iaamNavTo(s); await saveIAAM(); const open = document.getElementById('mov').classList.contains('sh'), b = cl((await ga('iaam')).find(r => r.id === id));
      if (open) { (D.NESALVAT = D.NESALVAT || []).push(id); closeM() }
      new Set(Object.keys(a).concat(Object.keys(b))).forEach(k => { const x = JSON.stringify(a[k]), y = JSON.stringify(b[k]); if (x === y || (a[k] === undefined && /^(""|null|false|\[\]|\{\})$/.test(y))) return; (D[k] = D[k] || []).push(id + ' ' + x + ' -> ' + y) }) }
    return { n: all.length, D } });
  Object.keys(diff.D).forEach(k => console.log('      ' + k + ': ' + diff.D[k].length + '  ' + String(diff.D[k][0]).slice(0, 200)));
  ok('7: cele ' + diff.n + ' cazuri din demo, redeschise si salvate, raman la fel (in afara campurilor deduse)', Object.keys(diff.D).filter(k => !['has_contacts', 'patient', 'risk_factor_details', 'risk_factors'].includes(k)), []);
  ok('erori de pagina', errs, []);
  await b.close(); srv.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
