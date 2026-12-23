// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.40 (M2) - regulile de metoda alese de profil, prin click, in ambele limbi.
//   node dev-tools/eu-tools/methods_click.js <dist> <port> [demo.json]     (iesire 1 daca pica ceva)
// Intai fara profil (regulile europene), apoi Configurare → Tara → Importa fisier (profiles/RO.json) → Salveaza, si aceleasi
// pagini trebuie sa arate regulile romanesti. 0.40 M7: editia RO (dist-ro), etalonul celei de-a doua treceri, a iesit; asteptarile sunt literale.
// Ce se verifica, pe fiecare regula (METODE_0.40.md §2.2):
//   haiCaseForm  fisa de caz din IAAM (documentul Word): Figura 2 sau campurile ECDC
//   cdi          Registrul ICD: povestea spune „nedeterminate” (metodologia nationala) sau „asociere necunoscuta” (ECDC)
//   aes          Expuneri: Directiva 2010/32/UE (european) sau circuitul fisei din ordinul national
//   biocideGuide butonul ghidului pe pagina Biocide si cardul lui din Rapoarte
//   wasteNationalNotes nota „Instructiunea 6.226/2024” sub codurile 18 01 08* / 18 01 09 (Deseuri)
//   labIdDobSex  importul de laborator: data nasterii si sexul din CNP (un CNP sintetic, construit aici) si nota de protectia datelor
const path = require('path'), fs = require('fs');
const boot = require('./sync2/boot.js');
const JSZip = require('jszip');
const DIST = process.argv[2], PORT = +process.argv[3] || 3570;
const DEMO = process.argv[4] || path.join(__dirname, '..', 'demo_data_en.json');
const RO_JSON = path.join(__dirname, '..', '..', 'profiles', 'RO.json');
const CNP = '1500101400121';   // sintetic: 1 = barbat nascut 1900-1999, 500101 = 01.01.1950, cifra de control corecta (acelasi ca in suita)
let fail = 0;
const ok = (name, got, want) => { const g = typeof got === 'string' ? got : JSON.stringify(got), w = typeof want === 'string' ? want : JSON.stringify(want);
  const pass = g === w; if (!pass) fail++; console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };

async function docText(p, sel) {
  await p.evaluate(() => { window.__cap = []; window.saveAs = (blob, name) => { const fr = new FileReader(); fr.onload = () => window.__cap.push({ name, data: fr.result }); fr.readAsDataURL(blob); }; });
  await p.click(sel); await p.waitForFunction(() => window.__cap.length > 0, null, { timeout: 20000 });
  const c = (await p.evaluate(() => window.__cap))[0];
  const z = await JSZip.loadAsync(Buffer.from(c.data.split(',')[1], 'base64'));
  const xml = await z.file('word/document.xml').async('string');
  return xml.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}
const pageText = async (p, page) => { await p.evaluate(pg => nav(pg), page); await p.waitForTimeout(900); return p.evaluate(() => document.getElementById('app-mn').innerText) };

// nat = true: regulile romanesti asteptate; false: cele europene
async function checks(p, nat, tag) {
  for (const lang of ['en', 'ro']) {
    const E = lang === 'en';
    await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang(); A.year = 2026 }, lang); await p.waitForTimeout(1200);
    console.log('\n── ' + tag + ', ' + lang.toUpperCase() + ' ──');
    // haiCaseForm
    await pageText(p, 'iaam');
    await p.locator('#app-mn .iaam-dt details.mdd summary').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(300);   // o derulare inchide meniul
    await p.click('#app-mn .iaam-dt tbody tr >> nth=0 >> details.mdd summary');   // 1.2: fisa e in meniul „Mai mult” (PR 41)
    const doc = await docText(p, '#app-mn details.mdd[open] button[onclick*="genFisaIAAM("]');
    ok('fisa de caz IAAM: ' + (nat ? 'Figura 2 (fisa nationala)' : 'campurile ECDC, fara Figura 2'), /Figur[ae] 2/.test(doc), nat);
    // cdi
    const icd = await pageText(p, 'icd');
    ok('Registrul ICD: ' + (nat ? 'povestea spune „nedeterminate” (metodologia nationala)' : 'povestea spune „asociere necunoscuta” (ECDC)'),
      await p.evaluate(E => { const t = document.querySelector('#app-mn .ac-st').textContent; return [(E ? /indeterminate/ : /nedeterminate/).test(t), (E ? /of unknown association/ : /cu asociere necunoscuta/).test(t)] }, E), [nat, !nat]);   // 1.3: cardul a devenit cifra „comunitare” din poveste
    // aes
    const aes = await pageText(p, 'aes');
    ok('Expuneri: ' + (nat ? 'circuitul fisei din ordinul national, fara Directiva 2010/32/UE' : 'Directiva 2010/32/UE'),
      [/2010\/32/.test(aes), await p.evaluate(() => _aesEu())], [!nat, !nat]);
    // biocideGuide
    await pageText(p, 'biocide');
    const bg = await p.$$eval('#app-mn button[onclick="genGhidBiocideOpenWizard()"]', b => b.length);
    await pageText(p, 'rapoarte');
    const rg = await p.$$eval('#app-mn button[onclick="genGhidBiocideOpenWizard()"]', b => b.length);
    ok('ghidul de biocide: butonul pe Biocide si cardul din Rapoarte ' + (nat ? 'vizibile' : 'ascunse'), [bg > 0, rg > 0], [nat, nat]);
    // 0.40 M3: numele echipei (team.*) — titlul cardului Raportului Anual pe pagina Rapoarte, in romana; in ambele limbi forma scurta
    const rap = await pageText(p, 'rapoarte');
    if (!E) ok('Rapoarte (romana): ' + (nat ? '„Raport Anual CPIAAM”' : '„Raport Anual”, fara CPIAAM'), /Raport Anual CPIAAM/.test(rap), nat);
    ok('numele echipei (forma scurta, eticheta fisierelor): ' + (nat ? 'CPIAAM' : 'ale editiei'), await p.evaluate(() => _team('s') + ' | ' + cpv('team.fileTag')), nat ? 'CPIAAM | CPIAAM' : (E ? 'IPC team | ' : 'echipa PCI | '));
    // wasteNationalNotes
    const des = await pageText(p, 'deseuri');
    ok('Deseuri: nota „Instructiunea 6.226/2024” sub 18 01 08* / 18 01 09 ' + (nat ? 'afisata' : 'absenta'), (des.match(/6\.226\/2024/g) || []).length, nat ? 2 : 0);
    // labIdDobSex
    const lab = await p.evaluate(c => [JSON.stringify(labDobSexDinId(c)), labDataProtectionNote(CFG.lang === 'en')], CNP);
    ok('importul de laborator: data nasterii si sexul din CNP ' + (nat ? 'deduse' : 'necitite'), lab[0], nat ? '{"dob":"1950-01-01","sex":"M"}' : 'null');
    ok('… nota de protectia datelor: ' + (nat ? 'din numar doar data nasterii si sexul' : 'coloana numarului nu se citeste'),
      [/date of birth and sex|data nasterii si sexul/.test(lab[1]), /column is not read|coloana (CNP|lui) nu se citeste/.test(lab[1])], [nat, !nat]);
    ok('… nota pomeneste CNP-ul ' + (nat ? '(din profil)' : 'deloc'), /CNP/.test(lab[1]), nat);   // 0.40 M2b: in romana numele numarului vine din profil
  }
}

(async () => {
  const A = await boot(DIST, PORT, DEMO); const p = A.p;
  console.log('Editia: EU — ' + DIST);   // 0.41 P8: o singura editie, cu profil (profileOn a iesit)
  {
    await checks(p, false, 'editia EU fara profil');
    // Configurare → Tara: randurile noi, apoi Importa fisier → Salveaza
    await p.evaluate(async () => { if (CFG.lang !== 'ro') await toggleLang(); _cfgTab = 'tara'; nav('config') }); await p.waitForTimeout(1500);
    const sel = await p.$$eval('#cfg-tara select[id^="cp-methods-"]', s => s.map(x => x.id.slice(11) + ':' + [...x.options].map(o => o.value || '(' + o.textContent + ')').join('|')));
    ok('cardul Tara: cele sase reguli noi (plus regula XDR din 0.35), cu implicitul editiei si valorile listei inchise', sel.join(' ; '),
      'haiCaseForm:(Implicitul editiei: campurile ECDC (implicitul european))|ecdc|fig2 ; cdi:(Implicitul editiei: protocolul ECDC v2.4 (implicitul european))|ecdc|national ; ' +
      'aes:(Implicitul editiei: Directiva 2010/32/UE (implicitul european))|eu|ro ; biocideGuide:(Implicitul editiei: nu)|true|false ; ' +
      'wasteNationalNotes:(Implicitul editiei: nu)|true|false ; labIdDobSex:(Implicitul editiei: nu)|cnp ; xdrReportSingleCase:(Implicitul editiei: da)|true|false ; ' +
      // 1.0 G3-c (D-I1): „I” la clasificarea MDR / XDR
      'amrClassI:(Implicitul editiei: dupa standardul laboratorului: EUCAST doar R, CLSI R sau I (implicitul european))|standard|nonsusceptible');
    const fc = p.waitForEvent('filechooser');
    await p.click('#cfg-tara button[onclick="cpImportFile()"]'); await (await fc).setFiles(RO_JSON); await p.waitForTimeout(1500);
    const shown = await p.$$eval('#cfg-tara select[id^="cp-methods-"]', s => s.map(x => x.id.slice(11) + '=' + x.value));
    ok('dupa import: valorile din RO.json in card', shown.join(' '), 'haiCaseForm=fig2 cdi=national aes=ro biocideGuide=true wasteNationalNotes=true labIdDobSex=cnp xdrReportSingleCase=true amrClassI=standard');   // 1.0 G3-c
    ok('dupa import: numele echipei din RO.json in card', await p.$$eval('#cfg-tara input[id^="cp-team-"]', s => s.map(x => x.id.slice(8) + '=' + x.value).join(' ')),
      'name=CPIAAM nameGen=CPIAAM nameShort=CPIAAM fileTag=CPIAAM');
    await p.click('#cfg-tara button.bp[onclick="saveCountryProfile()"]'); await p.waitForTimeout(2000);
    ok('salvat: CFG.country_profile are regulile', await p.evaluate(() => ['haiCaseForm', 'cdi', 'aes', 'biocideGuide', 'wasteNationalNotes', 'labIdDobSex'].map(k => methodOf(k)).join(' ')),
      'fig2 national ro true true cnp');
    await checks(p, true, 'editia EU + RO.json');
  }
  if (A.errors.length) { console.log('Erori in pagina: ' + A.errors.join(' | ')); fail++ }
  console.log(fail ? '\n' + fail + ' esuate.' : '\nToate trec.');
  await A.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('OPRIT: ' + e.stack); process.exit(2) });
