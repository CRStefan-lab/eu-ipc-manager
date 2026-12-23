// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.36 (C14) - Registrul ICD prin click, in ambele limbi: cardurile, dialogul unui caz nou (campurile editiei EU in toate valorile,
// previzualizarea incadrarii), salvarea, redeschiderea, fisa de caz Word si sinteza Word. Totul prin butoanele paginii (regula „Cum se
// testeaza un handler inline”), nu prin apeluri din consola; datele se citesc la final din IndexedDB (ga).
//   node dev-tools/eu-tools/icd_click.js <dist> <port> [demo.json]     (iesire 1 daca pica ceva)
// Editia o afla din pagina (COUNTRY.methods.cdi). Pe editia RO verifica doar ca nimic din editia EU nu apare (campul, eticheta UA).
const path = require('path');
const boot = require('./sync2/boot.js');
const JSZip = require('jszip');
const DIST = process.argv[2], PORT = +process.argv[3] || 3560;
const DEMO = process.argv[4] || path.join(__dirname, '..', 'demo_data.json');
let fail = 0;
const ok = (name, got, want) => { const g = typeof got === 'string' ? got : JSON.stringify(got), w = typeof want === 'string' ? want : JSON.stringify(want);
  const pass = g === w; if (!pass) fail++; console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
const has = (name, text, re, want = true) => ok(name, re.test(text), want);

async function docText(p, click) {
  await p.evaluate(() => { window.__cap = []; window.saveAs = (blob, name) => { const fr = new FileReader(); fr.onload = () => window.__cap.push({ name, data: fr.result }); fr.readAsDataURL(blob); }; });
  await p.click(click); await p.waitForFunction(() => window.__cap.length > 0, null, { timeout: 20000 });
  const c = (await p.evaluate(() => window.__cap))[0];
  const z = await JSZip.loadAsync(Buffer.from(c.data.split(',')[1], 'base64'));
  const xml = await z.file('word/document.xml').async('string');
  return { name: c.name, text: xml.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'") };
}
const preview = p => p.evaluate(() => (document.getElementById('f-icd-preview') || {}).innerText || '');
async function openNew(p) { await p.click('#app-mn button.btn[onclick="editICD()"]'); await p.waitForSelector('#f-icd-src', { timeout: 5000 }); await p.waitForTimeout(150) }
async function save(p) { await p.click('#mov .btn.bp[onclick^="saveICD("]'); await p.waitForTimeout(700) }
async function openEdit(p, id) { await p.click('#icd-tbl button[onclick="editICD(' + JSON.stringify(id).replace(/"/g, '&quot;') + ')"], #icd-tbl button[onclick=\'editICD(' + JSON.stringify(id) + ')\']'); await p.waitForSelector('#f-icd-src', { timeout: 5000 }); await p.waitForTimeout(150) }
const rec = (p, ini) => p.evaluate(async i => { const r = (await ga('icd_cases')).filter(x => x.kind === 'case' && x.patient_initials === i); return r.length ? Object.assign({ _cls: icdClassOf(r[0]) }, r[0]) : null }, ini);

(async () => {
  const A = await boot(DIST, PORT, DEMO); const p = A.p;
  const eu = await p.evaluate(() => !!(COUNTRY.methods && COUNTRY.methods.cdi === 'ecdc'));
  console.log('Editia: ' + (eu ? 'EU (cdi = ecdc)' : 'RO (metodologia nationala)') + ' — ' + DIST);
  for (const lang of ['en', 'ro']) {
    const E = lang === 'en';
    // toggleLang redeseneaza pagina curenta mai tarziu: intai limba, apoi pagina
    await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang(); A.year = 2026 }, lang); await p.waitForTimeout(1200);
    await p.evaluate(() => nav('icd')); await p.waitForTimeout(900);
    console.log('\n── ' + lang.toUpperCase() + ' ──');
    const page = await p.evaluate(() => document.getElementById('app-mn').innerText);
    if (eu) {
      const story = await p.evaluate(() => (document.querySelector('#app-mn .ac-st') || { innerText: '' }).innerText); // 1.3 (3): povestea, in locul cardurilor
      has('povestea: „asociere necunoscuta”, nu „nedeterminate”', story, E ? /of unknown association/ : /cu asociere necunoscuta/);
      has('povestea: fara „nedeterminate”', story, E ? /indeterminate/i : /nedeterminate/i, false);
      // ── sinteza Form H (C14-3): randurile paginii = icdFormH pe cazurile din baza, cardurile la fel ──
      const fh = await p.evaluate(async () => icdFormH((await ga('icd_cases')).filter(r => r.kind === 'case' && r.year === 2026)));
      const rows = await p.evaluate(() => [...document.querySelectorAll('#app-mn .pn table.dt tbody tr')].filter(tr => tr.cells.length === 2).map(tr => [tr.cells[0].innerText.trim(), tr.cells[1].innerText.trim()]));
      const row = re => { const x = rows.find(r => re.test(r[0])); return x ? x[1] : '(lipsa)' };
      ok('sinteza (pagina): HA / CA+necunoscut / recidive / total / in afara = icdFormH (' + [fh.ha, fh.caUnk, fh.rec, fh.sum, fh.outside].join(' / ') + ')',
        [row(E ? /^Healthcare-associated CDI cases \(recurrences excluded\)/ : /^Cazuri ICD asociate asistentei medicale \(fara recidive\)/),
         row(E ? /^Community-associated CDI cases and cases of unknown origin/ : /^Cazuri ICD comunitare si de origine necunoscuta/),
         row(E ? /^Recurrent CDI cases/ : /^Cazuri ICD recurente/), row(E ? /^Total CDI cases/ : /^Total cazuri ICD/),
         row(E ? /^Cases outside the ECDC numerator/ : /^Cazuri in afara numaratorului ECDC/)], [fh.ha, fh.caUnk, fh.rec, fh.sum, fh.outside].map(String));
      ok('sinteza (pagina): totalul de control = cazurile spitalizate, fara avertisment', [fh.sum === fh.total, /Consistency check failed|Controlul nu iese/.test(page)], [true, false]);
      const kv = await p.evaluate(() => [...document.querySelectorAll('#app-mn .ac-st-f')].map(x => [x.querySelector('b').innerText.trim(), (x.querySelector('i') || { innerText: '' }).innerText]));
      ok('povestea: HA / comunitare / asociere necunoscuta / recidive dupa Form H', [kv[1][0], kv[2][0], kv[2][1].split(' ')[0], kv[3][0]], [fh.ha, fh.ca, fh.ua, fh.rec].map(String));
      has('povestea: numarul pacientilor spitalizati (numaratorul ECDC)', story, new RegExp(fh.total + (E ? ' patients? (was|were) hospitalised \\(ECDC numerator\\)' : ' (de )?pacient(i)? (era|erau) spitaliza(t|ti) \\(numaratorul ECDC\\)')));
      // fraza A2 pe un an fara cazuri
      await p.evaluate(() => { A.year = 2024; nav('icd') }); await p.waitForTimeout(700);
      const empty = await p.evaluate(() => document.getElementById('icd-tbl').innerText);
      has('ecranul gol (A2): doar pacientii spitalizati, cu excluderile protocolului', empty, E ? /counts the CDI cases of hospitalised patients[\s\S]*day cases, emergency department patients and outpatient dialysis are excluded/ : /numara cazurile de ICD ale pacientilor spitalizati[\s\S]*spitalizarea de zi, pacientii din urgenta si dializa din ambulatoriu nu intra/);
      await p.evaluate(() => { A.year = 2026; nav('icd') }); await p.waitForTimeout(800);
    } else has('metodologia nationala: „nedeterminate” ramane', page, E ? /indeterminate/i : /nedeterminate/i);

    // ── caz nou: sursa UPU, debut la domiciliu, fara externare ──
    const INI = 'Z.' + (E ? 'E' : 'R') + '.';
    await openNew(p);
    await p.selectOption('#f-icd-src', 'upu');
    await p.fill('#f-icd-ini', INI);
    await p.fill('#f-icd-onset', '2026-04-10');
    await p.selectOption('#f-icd-place', 'domiciliu'); await p.waitForTimeout(150);
    const stayEl = await p.$('#f-icd-stay');
    if (!eu) { ok('editia RO: campul „internare cu innoptare” nu exista', !!stayEl, false);
      ok('editia RO: recidiva pe sfarsitul episodului (campul exista), fara debutul anterior', [!!(await p.$('#f-icd-prev')), !!(await p.$('#f-icd-prevon'))], [true, false]);
      has('editia RO: fara externare, previzualizarea spune comunitar', await preview(p), E ? /Community-associated/ : /Comunitar/);
      await save(p); const r = await rec(p, INI); ok('editia RO: salvat fara prev_stay_12w, comunitar', [r && r.prev_stay_12w, r && r._cls], [undefined, 'comunitar']);
      continue; }
    ok('campul „internare cu innoptare in 12 saptamani” exista, cu cele 3 raspunsuri', await p.$$eval('#f-icd-stay option', o => o.map(x => x.value + '=' + x.textContent).join('|')),
      E ? '=—|nu=No|da=Yes|necunoscut=Unknown' : '=—|nu=Nu|da=Da|necunoscut=Necunoscut');
    const want = { '': 'none', nu: 'ca', da: 'none', necunoscut: 'none' };
    for (const v of ['', 'nu', 'da', 'necunoscut']) {
      await p.selectOption('#f-icd-stay', v); await p.waitForTimeout(120);
      const t = await preview(p);
      const got = /Not classifiable yet|Inca nu se poate incadra/.test(t) ? 'none' : /Community-associated|Comunitar/.test(t) ? 'ca' : t.slice(0, 60);
      ok('previzualizare, fara externare, raspuns „' + (v || '—') + '”', got, want[v]);
    }
    // contradictia: „Nu” cu externare acum 40 de zile -> asociere necunoscuta + avertisment
    await p.selectOption('#f-icd-stay', 'nu'); await p.fill('#f-icd-disch', '2026-03-01'); await p.waitForTimeout(150);
    let t = await preview(p);
    has('contradictie „Nu” + externare acum 40 de zile: incadrarea urmeaza data (asociere necunoscuta)', t, E ? /Unknown association/ : /Asociere necunoscuta/);
    has('contradictie: avertismentul', t, E ? /disagree; the classification follows the date/ : /nu se potrivesc; incadrarea urmeaza data/);
    await p.fill('#f-icd-disch', ''); await p.waitForTimeout(120);
    t = await preview(p);
    has('fara externare, „Nu”: fara avertisment', t, /disagree|nu se potrivesc/, false);
    await save(p);
    let r = await rec(p, INI);
    ok('salvat: prev_stay_12w = nu, incadrat comunitar', [r && r.prev_stay_12w, r && r._cls], ['nu', 'comunitar']);
    // redeschidere prin butonul de pe rand, apoi celelalte valori
    for (const [v, saved, cls] of [['necunoscut', 'necunoscut', null], ['da', 'da', null], ['', null, null], ['nu', 'nu', 'comunitar']]) {
      await openEdit(p, r.id);
      const shown = await p.$eval('#f-icd-stay', s => s.value);
      await p.selectOption('#f-icd-stay', v); await save(p);
      const r2 = await rec(p, INI);
      ok('redeschis (afisat „' + shown + '”), salvat „' + (v || '—') + '”: camp ' + JSON.stringify(saved) + ', incadrare ' + cls, [r2.prev_stay_12w, r2._cls], [saved, cls]);
      r = r2;
    }
    // fisa de caz Word: randul nou si regula scrisa dupa protocol
    const d1 = await docText(p, '#icd-tbl button[onclick^="genICDCaseWord("][onclick*="' + r.id + '"]');
    has('fisa de caz Word: randul „internare cu innoptare” cu raspunsul', d1.text, E ? /Overnight stay in a healthcare facility in the 12 weeks before onset\s*No/ : /Internare cu innoptare in cele 12 saptamani dinaintea debutului\s*Nu/);
    has('fisa de caz Word: regula spune „asociere necunoscuta” si internarea cu innoptare', d1.text, E ? /unknown association — discharge 4 to 12 weeks.*no overnight stay|no overnight stay[\s\S]*unknown association/ : /asociere necunoscuta — externare cu 4-12|nicio internare cu innoptare/);
    has('fisa de caz Word: fara „indeterminate” / „nedeterminat”', d1.text, E ? /ndeterminate/ : /edeterminat/, false);
    // ── recidiva (C14-2): campul sfarsitului episodului lipseste, debutul anterior decide, avertismentul sub 14 zile ──
    await openEdit(p, r.id);
    ok('recidiva: in editia EU doar „Debutul episodului anterior”, fara „Sfarsitul episodului anterior”', [!!(await p.$('#f-icd-prev')), !!(await p.$('#f-icd-prevon'))], [false, true]);
    await p.fill('#f-icd-prevon', '2026-03-31'); await p.waitForTimeout(150);   // 10 zile
    t = await preview(p);
    has('recidiva: debutul anterior acum 10 zile -> avertismentul „acelasi episod”', t, E ? /same episode \(a repeat positive\)/ : /acelasi episod \(o proba pozitiva repetata\)/);
    const recBadge = () => p.evaluate(() => [...document.querySelectorAll('#f-icd-preview .bdg')].some(b => /^(recurrence|recidiva)$/.test(b.textContent)));
    ok('recidiva: acum 10 zile nu e recidiva (fara insigna)', await recBadge(), false);
    await p.fill('#f-icd-prevon', '2026-02-28'); await p.waitForTimeout(150);   // 41 de zile
    t = await preview(p);
    ok('recidiva: acum 41 de zile -> insigna „recidiva”', await recBadge(), true);
    has('recidiva: acum 41 de zile fara avertisment', t, E ? /same episode/ : /acelasi episod/, false);
    await save(p);
    let rr = await rec(p, INI);
    ok('recidiva: salvat debutul anterior, numarat ca recidiva (icdRecOf)', [rr.prev_episode_onset, await p.evaluate(x => icdRecOf(x), rr)], ['2026-02-28', true]);
    // campul ascuns nu se sterge: un caz cu `prev_episode_end` (demo 2026_05), deschis si salvat fara schimbari
    const d5 = await p.evaluate(async () => (await ga('icd_cases')).find(x => x.id === 'icd_demo_2026_05'));
    if (d5) {
      await openEdit(p, d5.id); await save(p);
      const d5b = await p.evaluate(async () => { const x = (await ga('icd_cases')).find(y => y.id === 'icd_demo_2026_05'); return [x.prev_episode_end, x.prev_episode_onset || '', icdRecOf(x)] });
      ok('recidiva: demo 2026_05 salvat fara schimbari pastreaza sfarsitul episodului (ascuns); recidiva doar cu debutul anterior', d5b, [d5.prev_episode_end, d5.prev_episode_onset || '', !!d5.prev_episode_onset]);
      const d3 = await docText(p, '#icd-tbl button[onclick^="genICDCaseWord("][onclick*="icd_demo_2026_05"]');
      has('recidiva: fisa de caz Word fara randul „sfarsitul episodului anterior”', d3.text, E ? /End of previous episode/ : /Sfarsitul episodului anterior/, false);
      has('recidiva: fisa de caz Word cu debutul anterior si regula 15-55 de zile', d3.text, E ? /Onset of previous episode[\s\S]*15 to 55 days/ : /Debutul episodului anterior[\s\S]*15-55 de zile/);
    } else ok('demo: cazul icd_demo_2026_05 exista', false, true);
    // sinteza Word
    const d2 = await docText(p, '#app-mn button[onclick="genICDUnitSheetWord()"]');
    has('sinteza Word: randul „din care cu asociere necunoscuta” (Form H)', d2.text, E ? /— of which unknown association/ : /— din care cu asociere necunoscuta/);
    has('sinteza Word: fara „indeterminate” / „nedeterminat”', d2.text, E ? /ndeterminate/ : /edeterminat/, false);
    const fh2 = await p.evaluate(async () => icdFormH((await ga('icd_cases')).filter(r => r.kind === 'case' && r.year === 2026)));
    has('sinteza Word: randurile Form H cu valorile (HA, CA+necunoscut, recidive, total, in afara)', d2.text, new RegExp(E
      ? 'Healthcare-associated CDI cases \\(recurrences excluded\\)\\s*' + fh2.ha + '[\\s\\S]*cases of unknown origin \\(recurrences excluded\\)\\s*' + fh2.caUnk + '[\\s\\S]*Recurrent CDI cases\\s*' + fh2.rec + '[\\s\\S]*Form H consistency check\\)\\s*' + fh2.sum + '[\\s\\S]*outpatient clinic, external laboratory\\)\\s*' + fh2.outside
      : 'Cazuri ICD asociate asistentei medicale \\(fara recidive\\)\\s*' + fh2.ha + '[\\s\\S]*de origine necunoscuta \\(fara recidive\\)\\s*' + fh2.caUnk + '[\\s\\S]*Cazuri ICD recurente\\s*' + fh2.rec + '[\\s\\S]*controlul Form H\\)\\s*' + fh2.sum + '[\\s\\S]*ambulatoriu, laborator extern\\)\\s*' + fh2.outside));
    has('sinteza Word: nota despre cazurile din afara numaratorului ECDC', d2.text, E ? /cases? outside the ECDC numerator: the ECDC CDI surveillance protocol counts only hospitalised patients/   /* 1.0 G0-e (C26): singular / plural */ : /(1 caz|cazuri) in afara numaratorului ECDC: protocolul ECDC de supraveghere a ICD numara doar pacientii spitalizati/);
  }
  // ── FAQ (Ajutor): cele doua intrebari ICD, deschise prin click pe <summary> ──
  for (const lang of ['en', 'ro']) {
    const E = lang === 'en';
    await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang() }, lang); await p.waitForTimeout(1200);
    await p.evaluate(() => nav('ajutor')); await p.waitForTimeout(900);
    const faq = async q => { const h = await p.$$('#app-mn details summary'); for (const x of h) { if ((await x.innerText()).trim() === q) { await x.click(); await p.waitForTimeout(100);
      return p.evaluate(e => e.parentElement.innerText, x) } } return '(lipsa)' };
    const a1 = await faq(E ? 'How do I record a CDI case that was never admitted?' : 'Cum inregistrez un caz ICD care nu a fost internat?');
    const a2 = await faq(E ? 'Why is a CDI case not classified automatically?' : 'De ce nu se incadreaza automat un caz ICD?');
    console.log('\n── FAQ ' + lang.toUpperCase() + ' ──');
    if (eu) {
      has('FAQ: cazul neinternat ramane in registru, sinteza numara doar spitalizatii', a1, E ? /counts only hospitalised patients[\s\S]*outside the ECDC numerator/ : /numara doar pacientii spitalizati[\s\S]*afara numaratorului ECDC/);
      has('FAQ: fara „ordin” / „the order”', a1, E ? /[Oo]rder/ : /Ordinul/, false);
      has('FAQ: incadrarea dupa protocol (asociere necunoscuta, internarea cu innoptare)', a2, E ? /unknown association[\s\S]*overnight stay/ : /asociere necunoscuta[\s\S]*internare cu innoptare/);
      has('FAQ: fara „nedeterminat” si fara epidemiologul DSP', a2, E ? /indeterminate|public health epidemiologist/ : /nedeterminat|DSP/, false);
    } else {
      has('editia RO: FAQ-ul neinternat neschimbat (ordinul / the order)', a1, E ? /all<\/strong>|all CDI cases are recorded/ : /Ordinul cere toate cazurile ICD/);
      has('editia RO: FAQ-ul incadrarii neschimbat (nedeterminat, epidemiologul)', a2, E ? /indeterminate[\s\S]*public health epidemiologist/ : /nedeterminat[\s\S]*DSP/);
    }
  }
  if (A.errors.length) { console.log('Erori in pagina: ' + A.errors.join(' | ')); fail++ }
  console.log(fail ? '\n' + fail + ' esuate.' : '\nToate trec.');
  await A.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('OPRIT: ' + e.stack); process.exit(2) });
