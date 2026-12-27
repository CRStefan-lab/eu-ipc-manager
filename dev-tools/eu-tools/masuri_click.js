// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// masuri_click.js (23.12.2026) — povestea unei masuri prin click, pe demo-ul englezesc: fila „Evaluation of measures” de pe Obiective, filtrele, randul
// care deschide povestea, derularea, legatura inapoi, iconita de pe randul instruirii, alegerea a ce se urmareste (salvata si citita din baza),
// intrarea din meniu (Monitorizarea, nu fila masurilor).
// Uz: node dev-tools/eu-tools/masuri_click.js <dist> <port>     (iesire 1 daca pica ceva)
'use strict';
const path = require('path'), boot = require('./sync2/boot.js');
const [dist, port] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node masuri_click.js <dist> <port>'); process.exit(2); }
let fail = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want), pass = g === w; if (!pass) fail++;
  console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
(async () => {
  const S = await boot(dist, +port, path.join(__dirname, '..', 'demo_data_en.json')), p = S.p; p.setDefaultTimeout(8000);
  const w = ms => p.waitForTimeout(ms);
  await p.evaluate(async () => { if (CFG.lang !== 'en') toggleLang(); A.year = 2026; nav('obiective'); await render() }); await w(500);
  const h3 = () => p.evaluate(() => document.querySelector('.ac-st h3').textContent), rows = () => p.locator('.ms-row').count();
  await p.click('button.tab:has-text("Evaluation of measures")'); await p.waitForSelector('.ms-row');
  const fig = await p.evaluate(() => [...document.querySelectorAll('.ac-st-f b')].map(x => +x.textContent)), all = await rows();
  ok('lista: cifrele din caseta se aduna la numarul de randuri', fig.reduce((a, b) => a + b, 0), all);
  ok('titlul spune aceleasi cifre', new RegExp('^After ' + fig[0] + ' of ' + (fig[0] + fig[1] + fig[2]) + ' measures').test(await h3()), true);
  await p.click('.ms button.tab:has-text("Worse")'); await w(400);
  ok('filtrul „Worse”', [await rows(), await p.evaluate(() => [...document.querySelectorAll('.ms-row .ms-v')].every(x => /^Worse/.test(x.textContent)))], [fig[1], true]);
  await p.evaluate(() => _msSetFilter('')); await w(400);
  await p.click('.ms-row:has-text("Prevention of surgical site infections")'); await p.waitForSelector('.ms-svg');
  const st = () => p.evaluate(() => ({ b: document.getElementById('ms-b').textContent, a: document.getElementById('ms-a').textContent, off: document.querySelectorAll('.ms-off').length, l: document.querySelector('.ply-l').textContent }));
  const s0 = await st();
  ok('povestea: 4 inainte, 2 dupa, nimic ascuns; patratele = cazurile', [s0.b, s0.a, s0.off, await p.locator('.ms-kb').count(), await p.locator('.ms-ka').count(), await p.locator('.ms-km').count()], ['4', '2', 0, 4, 2, 2]);
  await p.click('.ply-b'); await w(150); const s1 = await st(); await p.click('.ply-b');
  ok('Play: porneste de la prima luna, partea de dupa inca nu are cifra', [/2025/.test(s1.l), s1.a, s1.off > 0], [true, '–', true]);
  await p.evaluate(() => { const r = document.querySelector('.ply-r'); r.value = 6; r.dispatchEvent(new Event('input')) });
  ok('luna masurii: linia se vede, tot inainte e numarat', await p.evaluate(() => [document.querySelector('.ply-l').textContent, document.getElementById('ms-b').textContent, document.querySelector('.ms-pill').classList.contains('ms-off')]), ['March 2026 · month of the training', '4', false]);
  await p.click('.ms-back'); await p.waitForSelector('.ms-row'); ok('inapoi la toate masurile', await rows(), all);
  await p.click('.ms-row:has-text("Clostridioides")'); await w(500); ok('fara date dupa instruire: numeste luna, fara grafic', [/2026 has no patient-days entered in Hospital Statistics$/.test(await h3()), await p.locator('.ms-svg').count()], [true, 0]);
  await p.evaluate(() => nav('dashboard')); await w(600); await p.evaluate(() => nav('obiective')); await w(600);
  ok('alta intrare pe Obiective (meniul, dashboard-ul): Monitorizarea, nu fila masurilor', await p.evaluate(() => [_objMode, document.querySelectorAll('.ms-row,.ms-back').length]), ['monitor', 0]);
  await p.click('button.tab:has-text("Evaluation of measures")'); await p.waitForSelector('.ms-row'); ok('fila: lista intreaga', await rows(), all);
  // instruirea: ce se urmareste
  await p.evaluate(() => nav('instruire')); await w(700);
  await p.click('tr:has-text("Prevention of surgical site infections") button[title="Evaluation of the measure"] >> nth=0'); await p.waitForSelector('.ms-back');
  ok('iconita de pe randul instruirii deschide povestea ei', /surgical site infections/.test(await h3()), true);
  await p.click('.ms-fol a'); await p.waitForSelector('#f-tfollow'); await w(400);   // openM muta focusul pe primul camp dupa deschidere
  ok('prima optiune e propunerea dupa tema', await p.evaluate(() => { const s = document.getElementById('f-tfollow'); return [s.value, s.options[0].textContent] }), ['', 'Suggested by the topic: Surgical site infections']);
  await p.fill('#f-ttopic', 'Prevention of surgical site infections, hand hygiene first'); await p.fill('#f-ttopic', 'Hand hygiene in theatre');
  ok('propunerea se schimba odata cu tema', await p.evaluate(() => document.getElementById('f-tfollow').options[0].textContent), 'Suggested by the topic: Audit: Hand hygiene');
  await p.selectOption('#f-tfollow', 'mdr'); await p.click('#mov button:has-text("Save")'); await w(900);
  ok('alegerea se salveaza si povestea o urmeaza', [await p.evaluate(async () => (await ga('trainings')).filter(t => t.topic === 'Hand hygiene in theatre').map(t => t.follow)), await p.evaluate(() => document.querySelector('.ms-fol').textContent)], [['mdr'], 'Followed: Cases with MDR organisms. Change']);
  // formatorii: un rand inchis, lista cu bife la click, Escape inchide doar lista, salvarea, cel care nu mai e la Personal
  await p.evaluate(async () => { window._pers = CFG.personnel; CFG.personnel = Array.from({ length: 30 }, (_, i) => ({ name: 'Person ' + (i + 1), title: 'Nurse' }));
    const t = (await ga('trainings')).find(x => x.topic === 'Hand hygiene in theatre'); t.trainers = [{ name: 'Gone Away', title: '' }]; await pt('trainings', t); await editTraining(t.id) }); await w(500);
  const sum = () => p.evaluate(() => document.getElementById('f-trsum').innerText.replace(/\s+/g, ' ')), hgt = () => p.evaluate(() => document.querySelector('.mb').scrollHeight);
  const h0 = await hgt(); ok('formatorii: un singur rand, cu 30 de persoane', [await p.evaluate(() => document.querySelector('.instd-dd').offsetHeight <= 48), await sum()], [true, 'Gone Away']);
  await p.click('.instd-dd summary'); await w(200);
  ok('lista deschisa: nu intinde fereastra, e in ecran, cat campul de lata', await p.evaluate(h => { const l = document.getElementById('f-trainers'), r = l.getBoundingClientRect(), f = document.querySelector('.instd-dd').getBoundingClientRect(), m = document.querySelector('.mb');
    return [m.scrollHeight === h, r.top >= 0 && r.bottom <= innerHeight, Math.abs(r.width - f.width) < 2 && Math.abs(r.left - f.left) < 2, !!l.contains(document.elementFromPoint(r.left + 40, r.top + 20))] }, h0), [true, true, true, true]);
  await p.click('#f-trainers label:has-text("Person 2") >> nth=0'); await p.locator('#f-trainers label:has-text("Person 28")').click(); await w(150);
  ok('alegerea se vede pe rand, lista ramane deschisa', [await sum(), await p.evaluate(() => document.querySelector('.instd-dd').open)], ['Gone Away, Person 2, Person 28 3', true]);
  ok('multe nume: coloana nu se largeste, dialogul nu deruleaza lateral', await p.evaluate(() => { const W = () => [document.getElementById('f-tsec').offsetWidth, document.querySelector('.instd-dd').offsetWidth]; const a = W(); _instrTrOpts.forEach((o, i) => { if (i < 20) _instrTrPick(i, true) }); const b = W(), m = document.querySelector('.mb'); _instrTrOpts.forEach((o, i) => { if (i < 20 && i !== 1) _instrTrPick(i, false) }); return [a[0] === b[0] && a[1] === b[1] && a[0] === a[1], m.scrollWidth <= m.clientWidth] }), [true, true]);
  await p.keyboard.press('Escape'); await w(200);
  ok('Escape inchide lista, nu fereastra', await p.evaluate(() => [document.querySelector('.instd-dd').open, document.getElementById('mov').classList.contains('sh'), !!document.getElementById('unsaved-warning')]), [false, true, false]);
  await p.click('#mov button:has-text("Save")'); await w(900);
  ok('formatorii salvati, cu cel care nu mai e la Personal', await p.evaluate(async () => { const t = (await ga('trainings')).find(x => x.topic === 'Hand hygiene in theatre'); CFG.personnel = window._pers; return [t.trainers.map(x => x.name), t.trainer] }), [['Gone Away', 'Person 2', 'Person 28'], 'Gone Away, Person 2, Person 28']);
  await p.setViewportSize({ width: 390, height: 844 }); await w(400);
  ok('telefon: pagina nu deruleaza lateral', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await p.evaluate(async () => { window._pers = CFG.personnel; CFG.personnel = Array.from({ length: 30 }, (_, i) => ({ name: 'Dr. Popescu-Ionescu Alexandra Maria Constantinescu ' + i, title: 'Medic primar epidemiolog, coordonator al echipei' })); await editTraining(null) }); await w(500);
  await p.click('.instd-dd summary'); await w(200);
  ok('telefon: numele lungi din lista nu se suprapun', await p.evaluate(() => { const r = [...document.querySelectorAll('#f-trainers label')]; CFG.personnel = window._pers; return r.filter(x => x.scrollHeight > x.offsetHeight + 1).length }), 0);
  ok('erori de pagina', S.errors, []);
  await S.close();
  console.log(fail ? fail + ' esuate.' : 'Toate trec.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
