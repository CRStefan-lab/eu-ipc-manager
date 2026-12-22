// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═══════════════════════════════════════════════════════════════
// MANUAL — DIFERENTELE EDITIEI (R5, 0.23)
// manual.js e copia exacta din CPIAAM (14.13) si se actualizeaza doar prin copiere (decizia 1 a userului, 07.10.2026).
// Diferentele stau aici, pe doua niveluri, alese dupa cheile COUNTRY.methods / COUNTRY.app, nu dupa tara:
//  1) MAN_EU_SECTIONS — capitolele care difera mult intre editii (fisa ECDC / Figura 2, ICD, expunerile, termenele) se
//     inlocuiesc INTREGI, dupa id-ul sectiunii; testul verifica ca id-ul exista in MAN_SECTIONS.
//  2) MAN_EU_PHRASES — termenii scurti (DSP, CNP, lei, CPIAAM, ordinele) se inlocuiesc la nivel de fraza; textul de gasit
//     trebuie sa apara EXACT O DATA in sectiunea si limba lui (titlu + introducere + corp), altfel testul pica: o actualizare
//     RO care schimba fraza se vede imediat, nu ramane o inlocuire care nu mai prinde nimic.
//  3) MAN_ADD — ce are aplicatia si manualul RO nu descrie (in AMBELE editii, decizia 3): o adaugire dupa un text-ancora (`after`,
//     `html`) sau o corectura (`find`, `repl`), fiecare gasita exact o data. Schimba si textul romanesc al editiei RO, deci fiecare
//     intrare e listata in notele de portare (dev-tools/PORTARE_RO_R5.md).
// Se aplica la afisare, doar pe limba afisata: in editia EU valorile din COUNTRY sunt getter-e dupa limba (CFG.lang).
// O intrare are `when` (functie, implicit adevarat); `repl` / `html` pot fi siruri sau functii (citesc COUNTRY la afisare).
// ═══════════════════════════════════════════════════════════════
// ── Conditiile: citesc profilul de tara, niciodata COUNTRY.code (decizia 5 a userului, 07.10.2026) ──
// Regulile de metoda vin din methodOf (profilul, altfel COUNTRY.methods; 0.40 M1). Pentru termeni (autoritatea, echipa, sabloanele de sectii, ordinul principal) nu
// exista o cheie de metoda: conditia compara valoarea din profil cu termenul pe care il numeste manualul RO, deci un profil care
// numeste altfel autoritatea sau echipa primeste textul general, oricare ar fi tara.
var MAN_IF={
  ecdcForm:  function(){return methodOf('haiCaseForm')==='ecdc'},
  ecdcCdi:   function(){return methodOf('cdi')==='ecdc'},
  euAes:     function(){return methodOf('aes')==='eu'},
  noBioGuide:function(){return methodOf('biocideGuide')===false},
  noWasteNat:function(){return methodOf('wasteNationalNotes')===false},
  noCnp:     function(){return methodOf('labIdDobSex')!=='cnp'},          // fara CNP la import, deci si fara eSpital (fisierele lui au CNP)
  authority: function(){return cpv('authorities.publicHealthDir')!=='DSP'},
  team:      function(){return !_teamIsCpiaam()},                              // 0.40 M3: numele echipei din profil (team.name), nu unitName
  natOrder:  function(){return cpv('regulations.mainOrder')!=='OMS 1101/2016'},
  templates: function(){return Object.keys(COUNTRY.sectionTemplates||{}).join()!=='municipal,judetean'}
};
// Adresa aplicatiei din profil (fara https:// si fara / la sfarsit), cum o scrie manualul.
function _manHome(){return String(COUNTRY.app.homeUrl||'').replace(/^https?:\/\//,'').replace(/\/$/,'')}
// Sabloanele de sectii din wizard, cu numele din profil.
function _manTpl(en){var t=COUNTRY.sectionTemplates||{};return Object.keys(t).map(function(k){return en?'“'+t[k].labelEn+'”':'„'+t[k].label+'”'}).join(' / ')}

// ── 1) Capitolele inlocuite intregi ──
// Textele vin din cod (iaam.js, rapoarte.js genFisaIAAM_ECDC, icd.js icdClassifyECDC, aes.js _aesEu, calendar.js EU_RAPORTARI) si din
// manualul EU de pana la 0.22 (ICD si fisa ECDC), pe structura capitolului din manual.js. Un capitol inlocuit NU urmeaza o actualizare
// RO a aceluiasi capitol: la o copie noua a lui manual.js, capitolele de aici se compara cu cele RO de mana (notele de portare).
// 0.26 (4) - cu bifa HVB oprita (cardul „Protectia datelor”) aplicatia nu tine nicio data de sanatate despre angajati; corpul
// capitolului e o functie (manApply o evalueaza la afisare), ca sa citeasca bifa.
var MAN_NO_HBV={ro:'Aplicatia nu tine nicio data de sanatate despre angajati (optiunea din Configurare &rarr; Spital &rarr; Protectia datelor e oprita).',
  en:'The application keeps no health data about employees (the option in Settings &rarr; Hospital &rarr; Data protection is off).'};
var MAN_HBV_WHY={ro:'<strong>Statusul vaccinal HVB</strong> e singura data de sanatate individuala despre un angajat, legata doar de cod, pentru ca finalizarea schemei se urmareste impreuna cu medicina muncii (clauza 6).',
  en:'<strong>Hepatitis B vaccination status</strong> is the only individual health data item about an employee, tied only to the code, because the completion of the schedule is followed together with occupational health (clause 6).'};
function _manNoHbv(L,b){return dpHbv()?b:b.split(MAN_HBV_WHY[L]).join(MAN_NO_HBV[L])}
var MAN_EU_SECTIONS=[
 // Fisa de caz pe campurile ECDC in locul Figurii 2 (COUNTRY.methods.haiCaseForm)
 {id:'iaam',when:MAN_IF.ecdcForm,
  ro:{t:'IAAM / Anchete epidemiologice',
   lead:'Fisa fiecarui caz de infectie asociata asistentei medicale, completata in 10 pasi. Din ea ies <strong>Fisa de caz IAAM pe campurile ECDC</strong> si <strong>Ancheta epidemiologica</strong> in Word, iar cazurile alimenteaza ratele, focarele si rapoartele.',
   b:'<h4>Lista cazurilor</h4>'+
   _mUl(['<strong>Cronologie IAAM</strong> deasupra listei: cazurile pe luni sau pe an, cu grupari suspecte evidentiate.',
    'Carduri: Total cazuri, MDR, Completare medie.',
    'Filtre: cautare, sectie, luna (prinde si cazurile a caror internare se suprapune cu luna), MDR, completare.',
    'Pe fiecare rand: &#9998; Editeaza, {{ico:clipboard-list}}Fisa IAAM, {{ico:file-text}}Ancheta epidemiologica, Duplica, {{ico:trash-2}}Sterge.',
    'Badge-ul de completare e verde doar la 100 %, galben intre 40 si 99 %, rosu sub 40 %.'])+
   '<h4>Cei 10 pasi ai fisei</h4>'+
   _mTbl(null,[
    ['1. Date pacient','Initiale, data nasterii, varsta (si luni sub 1 an), sex, mediu urban/rural, luna si anul raportarii. Daca initialele, data nasterii si sexul se potrivesc cu un caz anterior, apare „Pacient cu IAAM anterior identificat”.'],
    ['2. Spitalizare','Sectia raportoare si <strong>sectia de dobandire</strong> (atribuirea epidemiologica), nr. inregistrare, nr. FO, medic, internare/externare (zilele se calculeaza), diagnostice cu cod, internari in ultimele 6 luni.'],
    ['3. Infectie','Categoria IAAM (Anexa 9 ECDC sau personalizata), debut, confirmare, raportare la echipa de prevenire a infectiilor, localizare, buletine, mod de depistare, colonizare / infectie activa, negativare.'],
    ['4. Etiologie','Pana la 3 germeni, cu tipul probei si antibiograma S/I/R. Daca antibiograma contrazice incadrarea MDR aleasa, apare „Antibiograma indica …” cu butonul '+_mUi('Aplica')+'.'],
    ['5. Factori de risc','Factorii fixati ca bife, ceilalti din lista (configurabili), cu datele de aplicare si de scoatere ale dispozitivelor.'],
    ['6. Tratament ATB','Antibioticele, cu cale, date de start/stop si zile calculate, sau „Fara tratament antibiotic”.'],
    ['7. Istoric clinic','Antecedente, comorbiditati, proceduri cu data, dispozitive invazive si data aplicarii lor.'],
    ['8. Contacti si focar','Contactii sau „fara contacti”, atitudinea fata de contacti, daca face parte dintr-un focar.'],
    ['9. Masuri si cauzalitate','Izolare, precautiuni, echipamente, curatenie terminala, reinstruire, biocide (din configurare), sursa suspectata.'],
    ['10. Externare si clasificare','Status la externare, originea infectiei, <strong>clasificarea finala</strong> (colonizare / infectie confirmata / infirmat), concluzii cu '+_mUi('Compune o schita')+', validarea echipei de prevenire a infectiilor.']])+
   '<h4>Fisa de caz IAAM (Word)</h4>'+
   _mUl(['Campurile de caz ECDC: codul definitiei de caz, infectie sau colonizare, data si ziua debutului (internarea = ziua 1), prezenta la internare, originea, dispozitivul invaziv relevant inainte de debut, sursa infectiei sanguine, germenii cu markerii de rezistenta. Definitiile de caz sunt cele din Regulamentul de punere in aplicare (UE) 2026/2097, anexa II; codurile, cele din protocolul ECDC PPS.',
    'Dispozitivul relevant se verifica fata de fereastra regulamentului cand datele lui de aplicare si de scoatere sunt completate la pasul 5: sonda urinara in cele 7 zile dinaintea debutului, dispozitivul respirator invaziv sau cateterul in cele 48 de ore. Fara date, fisa spune ca momentul nu e inregistrat.',
    'Data aplicarii dispozitivului din pasul 7 apare in fisa doar informativ: nu spune despre care dispozitiv e vorba, deci nu intra in fereastra de mai sus.',
    'Markerii de rezistenta se deduc din antibiograma germenului: meticilina la S. aureus, glicopeptidele la enterococi, cefalosporinele G3 si carbapenemele la enterobacterii, carbapenemele la Pseudomonas si Acinetobacter. Ce nu s-a testat apare „netestat”.'])+
   _mWhy('<strong>Cazurile clasificate „Infirmat” raman in total, dar nu intra in nicio rata.</strong> Rata IAAM la 1000 de zile-pacient se calculeaza doar pe cazurile neinfirmate.')+
   _mTip(_mUi('Duplica')+' pastreaza sectiile, categoria, modul de depistare, factorii de risc si masurile, si goleste datele pacientului, datele calendaristice, germenii si antibioticele. E util pentru cazuri din acelasi context.')+
   _mWarn('Inainte de raportul anual, trimestrial sau analiza IAAM, aplicatia anunta cazurile incomplete si ofera '+_mUi('Mergi la IAAM')+' sau '+_mUi('Continua oricum')+'.')},
  en:{t:'HAI / Epidemiological investigations',
   lead:'The record of each healthcare-associated infection case, filled in 10 steps. It produces the <strong>HAI case report on the ECDC fields</strong> and the <strong>Epidemiological investigation</strong> in Word, and the cases feed the rates, outbreaks and reports.',
   b:'<h4>The case list</h4>'+
   _mUl(['<strong>HAI timeline</strong> above the list: cases by month or year, with suspected groupings highlighted.',
    'Cards: Total cases, MDR, Average completion.',
    'Filters: search, ward, month (also matches cases whose stay overlaps the month), MDR, completion.',
    'Per row: &#9998; Edit, {{ico:clipboard-list}}HAI case form, {{ico:file-text}}Investigation, Duplicate, {{ico:trash-2}}Delete.',
    'The completion badge is green only at 100 %, yellow from 40 to 99 %, red below 40 %.'])+
   '<h4>The 10 steps</h4>'+
   _mTbl(null,[
    ['1. Patient','Initials, date of birth, age (and months under 1 year), sex, urban/rural, reporting month and year. If initials, date of birth and sex match an earlier case, “Patient with a previous HAI” appears.'],
    ['2. Hospitalisation','Reporting ward and <strong>ward of acquisition</strong> (epidemiological attribution), register no., record no., physician, admission/discharge (days computed), coded diagnoses, admissions in the last 6 months.'],
    ['3. Infection','HAI category (ECDC case definitions or custom), onset, confirmation, report to the IPC team, site, lab reports, detection mode, colonisation / active infection, negative result.'],
    ['4. Aetiology','Up to 3 organisms, with sample type and S/I/R antibiogram. If the antibiogram contradicts the chosen MDR label, “The antibiogram indicates …” appears with '+_mUi('Apply')+'.'],
    ['5. Risk factors','Pinned factors as checkboxes, the rest from the list (configurable), with the insertion and removal dates of the devices.'],
    ['6. Antibiotic treatment','Antibiotics with route, start/stop dates and computed days, or “No antibiotic treatment”.'],
    ['7. Clinical history','History, comorbidities, dated procedures, invasive devices and their insertion date.'],
    ['8. Contacts and outbreak','Contacts or “no contacts”, contact management, whether it belongs to an outbreak.'],
    ['9. Measures and causality','Isolation, precautions, equipment, terminal cleaning, retraining, biocides (from settings), suspected source.'],
    ['10. Discharge and classification','Status at discharge, origin, <strong>final classification</strong> (colonisation / confirmed infection / ruled out), conclusions with '+_mUi('Draft')+', IPC team validation.']])+
   '<h4>The HAI case report (Word)</h4>'+
   _mUl(['The ECDC case fields: case definition code, infection or colonisation, date and day of onset (admission = day 1), present at admission, origin, relevant invasive device before onset, source of a bloodstream infection, microorganisms with their resistance markers. The case definitions are those of Commission Implementing Regulation (EU) 2026/2097, Annex II; the codes, those of the ECDC PPS protocol.',
    'The relevant device is checked against the window of the regulation when its insertion and removal dates are filled in at step 5: urinary catheter in the 7 days before onset, an invasive respiratory device or a vascular catheter in the 48 hours before onset. Without dates, the report says the time is not recorded.',
    'The device insertion date from step 7 appears in the report for information only: it does not say which device it belongs to, so it does not enter the window above.',
    'The resistance markers are derived from the antibiogram of the organism: meticillin for S. aureus, glycopeptides for enterococci, third-generation cephalosporins and carbapenems for Enterobacterales, carbapenems for Pseudomonas and Acinetobacter. What was not tested shows as “not tested”.'])+
   _mWhy('<strong>Cases classified “Ruled out” stay in the total but enter no rate.</strong> The HAI rate per 1000 patient-days uses only the cases not ruled out.')+
   _mTip(_mUi('Duplicate')+' keeps the wards, category, detection mode, risk factors and measures, and clears patient data, dates, organisms and antibiotics. Useful for cases from the same context.')+
   _mWarn('Before the annual, quarterly or HAI analysis report, the application lists incomplete cases and offers '+_mUi('Go to HAI')+' or '+_mUi('Continue anyway')+'.')}},
 // Incadrarea ICD dupa protocolul ECDC si sinteza spitalului (COUNTRY.methods.cdi; icd.js icdClassifyECDC, icdIsRecurrence)
 {id:'icd',when:MAN_IF.ecdcCdi,
  ro:{t:'Registrul ICD (Clostridioides difficile)',
   lead:'<strong>Toate</strong> cazurile de infectie cu C. difficile — nu doar cele asociate asistentei medicale — cu incadrarea calculata ca in protocolul ECDC de supraveghere a ICD si sinteza spitalului.',
   b:'<h4>Sursa cazului — primul camp</h4>'+
   '<p>Multe cazuri vin din urgenta, spitalizare de zi, ambulatoriu sau de la un laborator extern, deci pacientul nu a fost internat. Sursa schimba eticheta numarului de inregistrare (FO, registru SZ, registru UPU, registru de consultatii, buletin de analiza). Toate raman in registru, dar sinteza spitalului numara, ca protocolul ECDC, doar pacientii <strong>spitalizati</strong> (sursa „Sectie cu paturi”); celelalte apar acolo ca dintre cazurile din afara numaratorului ECDC.</p>'+
   '<h4>Incadrarea se calculeaza singura</h4>'+
   '<p>Din data si locul debutului, data internarii, data ultimei externari dupa o internare cu innoptare si, cand nu exista o externare, raspunsul la <em>Internare cu innoptare intr-o unitate sanitara in cele 12 saptamani dinaintea debutului</em> (Nu / Da / Necunoscut); ziua internarii e ziua 1. Spitalizarea de zi si consultatiile din ambulatoriu nu se socotesc.</p>'+
   _mTbl(['Incadrare','Cand'],[
    ['Nosocomial','Debut in spital din ziua 3 a internarii; sau debut la domiciliu ori in ziua 1–2 a internarii, la mai putin de 4 saptamani de la o externare.'],
    ['Comunitar','Debut la domiciliu ori in ziua 1–2 a internarii, fara externare in cele 12 saptamani dinaintea debutului: ultima externare e mai veche de 12 saptamani sau, fara data, raspunsul e „Nu”.'],
    ['Asociere necunoscuta','Debut la domiciliu ori in ziua 1–2 a internarii, la 4–12 saptamani de la externare.'],
    ['Recidiva','Debut la peste 2 si sub 8 saptamani (15–55 de zile) dupa debutul episodului anterior, cu remiterea simptomelor intre ele; se completeaza <em>Debutul episodului anterior</em>, iar fara el cazul nu e recidiva. Sub 14 zile e acelasi episod (o proba pozitiva repetata), nu un caz nou: formularul avertizeaza. Se numara separat.']])+
   _mWhy('Regulile sunt cele din protocolul ECDC de supraveghere a ICD, versiunea 2.4 (definitiile de caz: Regulamentul de punere in aplicare (UE) 2026/2097, anexa II). <strong>Data ultimei externari e cea care decide</strong>; fara ea, „comunitar” cere ca pacientul sa nu fi avut nicio internare cu innoptare in cele 12 saptamani, deci un caz fara data e comunitar doar cu raspunsul „Nu”. Cand data si raspunsul se contrazic, castiga data, iar formularul o spune.')+
   _mWarn('Cand datele nu ajung — lipseste locul debutului, sau data internarii la un debut in spital, sau externarea e dupa debut, sau, fara data externarii, raspunsul despre internarea cu innoptare e „Da” ori „Necunoscut” — cazul ramane <strong>neincadrat</strong> si se vede ca atare. O eticheta ghicita ar ajunge in raport ca si cum ar fi verificata. Poti pune incadrarea manual (apare „pus manual”).')+
   '<h4>Ce mai contine</h4>'+
   _mUl(['Carduri: Total (registrul intreg, cu numarul cazurilor spitalizate dedesubt), apoi, dupa Form H, doar pentru cei spitalizati: Nosocomiale (cu rata la 10.000 zile-pacient), Comunitare, Asociere necunoscuta — toate fara recidive — si Recurente; filtre pe incadrare (inclusiv „Neincadrate”) si sursa.',
    'Testul de confirmare (toxine A/B, PCR, ambele), factorii de risc, forma severa, legatura cu fisa IAAM.',
    _mUi('Probe de scaun testate')+' — total testate si pozitive, pe an, de la laborator. Putine teste cu pozitivitate mare inseamna subtestare, nu incidenta mica.',
    _mUi('Sinteza spitalului (Word)')+' — datele la nivel de spital ale supravegherii ECDC a ICD, pe randurile Form H: cazurile asociate asistentei medicale, cele comunitare si de origine necunoscuta (impreuna, cu defalcarea dedesubt), ambele fara recidive, recidivele si totalul, care e suma celor trei (controlul cerut de formular), plus cazurile din afara numaratorului si numitorii (paturile, externarile si zilele-pacient vin din Statistici Spital). Fiecare caz are si fisa individuala in Word, cu regulile de incadrare scrise in document.'])},
  en:{t:'C. difficile register (CDI)',
   lead:'<strong>All</strong> Clostridioides difficile infection cases — not only healthcare-associated ones — with classification computed as in the ECDC CDI surveillance protocol, and the hospital summary.',
   b:'<h4>Case source — the first field</h4>'+
   '<p>Many cases come from the emergency department, day hospital, outpatient clinic or an external laboratory, so the patient was never admitted. The source changes the label of the registration number. All of them stay in the register, but the hospital summary counts, as the ECDC protocol does, only <strong>hospitalised</strong> patients (source “Inpatient ward”); the others appear there as cases outside the ECDC numerator.</p>'+
   '<h4>Classification is computed</h4>'+
   '<p>From the onset date and place, the admission date, the last discharge after an overnight stay and, when there is no discharge, the answer to <em>Overnight stay in a healthcare facility in the 12 weeks before onset</em> (No / Yes / Unknown); the day of admission is day 1. Day hospital and outpatient visits do not count.</p>'+
   _mTbl(['Class','When'],[
    ['Healthcare-associated','Onset in hospital on day 3 or later; or onset in the community, or on day 1–2 of the admission, less than 4 weeks after a discharge.'],
    ['Community-associated','Onset in the community, or on day 1–2 of the admission, with no discharge in the 12 weeks before onset: the last discharge is older than 12 weeks or, without a date, the answer is “No”.'],
    ['Unknown association','Onset in the community, or on day 1–2 of the admission, 4–12 weeks after a discharge.'],
    ['Recurrence','Onset more than 2 and less than 8 weeks (15–55 days) after the onset of the previous episode, with symptoms resolved in between; fill in <em>Onset of previous episode</em>, without it the case is not a recurrence. Under 14 days it is the same episode (a repeat positive), not a new case: the form warns. Counted separately.']])+
   _mWhy('The rules are those of the ECDC CDI surveillance protocol, version 2.4 (case definitions: Commission Implementing Regulation (EU) 2026/2097, Annex II). <strong>The last discharge date is what decides</strong>; without it, “community-associated” requires no overnight stay in a healthcare facility in the previous 12 weeks, so a case without a date is community-associated only with the answer “No”. When the date and the answer disagree, the date wins and the form says so.')+
   _mWarn('When data is insufficient — onset place missing, admission date missing for in-hospital onset, discharge after onset, or, without a discharge date, the overnight-stay answer is “Yes” or “Unknown” — the case stays <strong>unclassified</strong> and is shown as such. A guessed label would reach the report as if checked. You can set it manually (marked “set manually”).')+
   '<h4>What else it holds</h4>'+
   _mUl(['Cards: Total (the whole register, with the number of hospitalised cases below), then, following Form H, for hospitalised patients only: Healthcare-associated (with the rate per 10,000 patient-days), Community, Unknown association — all without recurrences — and Recurrences; filters on class (including “Unclassified”) and source.',
    'Confirmation test (toxins A/B, PCR, both), risk factors, severe forms, link to the HAI record.',
    _mUi('Stool samples tested')+' — total tested and positive per year, from the laboratory. Few tests with high positivity means under-testing, not low incidence.',
    _mUi('Hospital summary (Word)')+' — the hospital-level data of the ECDC CDI surveillance, on the Form H rows: (1) healthcare-associated cases without recurrences; (2) community-associated cases and cases of unknown origin, without recurrences (one row, with the breakdown below it); (3) recurrences; and the total, the sum of the three rows (the consistency check the form asks for), plus the cases outside the numerator and the denominators (beds, discharges and patient-days come from Hospital Statistics). Each case also has an individual Word record, with the classification rules written into the document.'])}},

 // Expunerile: Directiva 2010/32/UE in locul circuitului din ordinul national (COUNTRY.methods.aes; aes.js _aesEu)
 {id:'aes',when:MAN_IF.euAes,
  ro:{t:'Expuneri accidentale la produse biologice',
   lead:'Partea echipei de prevenire a infectiilor din expunerile accidentale ale personalului: <strong>analiza circumstantelor, factorii de risc si masurile de prevenire</strong>, plus fisele si tabelele care se transmit.',
   b:function(){return _manNoHbv('ro',_mWhy('Medicina muncii tine registrul propriu, evaluarea expunerii, profilaxia, monitorizarea si inchiderea cazului — nimic din toate acestea nu se pastreaza aici (Directiva 2010/32/UE, anexa, clauzele 9 si 10: ranirea se raporteaza imediat si se urmareste dupa procedura angajatorului). Persoana e identificata printr-un <strong>cod intern</strong>, fara nume si fara numar national de identificare. <strong>Statusul vaccinal HVB</strong> e singura data de sanatate individuala despre un angajat, legata doar de cod, pentru ca finalizarea schemei se urmareste impreuna cu medicina muncii (clauza 6).')+
   '<h4>Inregistrarea unei expuneri</h4>'+_mSteps([_mUi('+ Expunere noua')+': codul intern, data (si ora), categoria profesionala, sectia, statusul vaccinal HVB si datele schemei postexpunere, locul, vechimea.',
    '<strong>Natura expunerii</strong>: intepare, taiere, contact cu fluid (tip si loc), aerosoli, manevra. Tipul expunerii (percutanata, mucoasa, cutanata) se deduce din raspunsuri.',
    '<strong>Mecanismul si prevenirea</strong>: mecanismul, precautiunile standard, echipamentul de protectie.',
    '<strong>Analiza circumstantelor</strong>: instrumentul, momentul in proces, mecanismul de siguranta (exista / activat), cutia pentru intepatoare (supraincarcata?), masura de prevenire.',
    '<strong>Circuitul fisei</strong>: primita, validata, transmisa autoritatii — cum cer regulile nationale.'])+
   '<h4>Ce obtii</h4>'+
   _mUl(['Carduri: total expuneri, percutanate, mucoase/cutanate, rata la 1000 zile-pacient („—” fara om-zile), fise de transmis.',
    '<strong>„Ce spun cifrele — si unde se rezolva”</strong>: constatari automate (recapisonare, cutii supraincarcate, mecanism de siguranta neactivat, fara EPP, personal nou, personal neprotejat HVB, scheme nefinalizate, expuneri repetate pe acelasi cod), fiecare cu auditul sau modulul unde se corecteaza.',
    'Distributii pe sectii, categorii profesionale, mecanism si moment.',
    _mUi('Analiza anuala (Word)')+', '+_mUi('Lista lunara pentru autoritate')+' (alegi luna), '+_mUi('Fisa vaccinare (Word)')+'.'])+
   '<h4>Cele doua tabele agregate</h4>'+
   _mTbl(null,[
    [_mUi('Tabelul anual de la medicina muncii'),'Il primeste echipa de prevenire a infectiilor; se introduce pe categorii, cu numarul de expuneri din aplicatie alaturi, pentru comparatie.'],
    [_mUi('Fisa de vaccinare a personalului'),'Acoperirea vaccinala a personalului, intocmita cu medicina muncii pentru conducerea spitalului, pentru tot personalul angajat, nu doar pentru cei expusi; cifrele se introduc agregat. Se exporta in Word cu total si semnaturi.']]))}},
  en:{t:'Occupational exposures to biological material',
   lead:'The IPC team’s share of staff occupational exposures: <strong>analysis of circumstances, risk factors and prevention measures</strong>, plus the forms and tables to be submitted.',
   b:function(){return _manNoHbv('en',_mWhy('Occupational health keeps its own register, exposure assessment, prophylaxis, follow-up and case closure — none of this is stored here (Directive 2010/32/EU, Annex, clauses 9 and 10: the injury is reported immediately and followed up under the employer\'s procedure). The person is identified by an <strong>internal code</strong>, with no name or national ID. <strong>Hepatitis B vaccination status</strong> is the only individual health data item about an employee, tied only to the code, because the completion of the schedule is followed together with occupational health (clause 6).')+
   '<h4>Recording an exposure</h4>'+_mSteps([_mUi('+ New exposure')+': internal code, date (and time), professional category, ward, HBV vaccination status and post-exposure schedule dates, place, seniority.',
    '<strong>Nature of exposure</strong>: needlestick, cut, contact with fluid (type and site), aerosols, procedure. The exposure type (percutaneous, mucosal, cutaneous) is deduced from the answers.',
    '<strong>Mechanism and prevention</strong>: mechanism, standard precautions, protective equipment.',
    '<strong>Analysis of circumstances</strong>: device, moment in the process, safety mechanism (present / activated), sharps container (overfilled?), prevention measure.',
    '<strong>Form workflow</strong>: received, validated, transmitted to the authority — as the national rules require.'])+
   '<h4>What you get</h4>'+
   _mUl(['Cards: total exposures, percutaneous, mucosal/cutaneous, rate per 1000 patient-days (“—” without patient-days), forms to submit.',
    '<strong>“What the figures say — and where it is fixed”</strong>: automatic findings (recapping, overfilled containers, safety mechanism not activated, no PPE, new staff, staff not protected against HBV, unfinished schedules, repeated exposures on the same code), each pointing to the audit or module where it is corrected.',
    'Distributions by ward, professional category, mechanism and moment.',
    _mUi('Annual analysis (Word)')+', '+_mUi('Monthly list for the authority')+' (choose the month), '+_mUi('Vaccination sheet (Word)')+'.'])+
   '<h4>The two aggregate tables</h4>'+
   _mTbl(null,[
    [_mUi('Annual table from occupational health'),'Received by the IPC team; entered by category, with the application’s exposure count alongside for comparison.'],
    [_mUi('Staff vaccination sheet'),'Staff vaccination coverage, drawn up with occupational health for the hospital management, for all employed staff, not only those exposed; the figures are entered in aggregate. Exported to Word with totals and signatures.']]))}}},

 // Termenele: memento-urile europene (calendar.js EU_RAPORTARI, EU_ZILE); termenele nationale vin din profil (D1)
 // Dashboard 14.12.2026 (PLAN_DASH, cererea userului): cele doua vederi nu mai au nicio sectiune comuna, deci capitolul se scrie intreg aici
 // (pana atunci, suprapuneri peste capitolul din manual.js: 0.34 punctele 50, 51, 55; J3 caseta pe grupuri; moneda din Configurare).
 {id:'dashboard',
  ro:{t:'Dashboard',
   lead:'Trei vederi: <strong>Astazi</strong>, ce ai de facut, <strong>Situatia</strong>, cifrele anului, si <strong>Pe sectie</strong>, tot ce tine de o sectie.',
   b:function(){return '<h4>Astazi</h4>'+
   _mUl(['Caseta <strong>„Atentie! Actiuni necesare”</strong>, cand exista ceva urgent, grupata pe fel: termene depasite, documente expirate, avize de biocid expirate si, separat, in chihlimbar, avizele care expira in '+CAL_EVT_EXP_SOON+' de zile. Fiecare grup are numarul lui, iar titlul spune separat cate alarme si cate avertismente sunt; „Deschide” duce la locul fiecaruia.',
    'Panoul <strong>„De lucru”</strong>: ce arata datele ca a ramas deschis. Fise IAAM completate sub 100 %, cazuri IAAM fara „validat de”, masurile nefinalizate din focarele deschise (rosu cand au termenul depasit), alertele XDR inca deschise, lunile incheiate fara zile-pacient, consum de antibiotice sau deseuri introduse si, in anul in curs, sectiile fara proba microbiologica in trimestrul acesta. Un rand apare doar cand are ceva deschis; „deschide” duce la pagina lui.',
    '<strong>Calendarul lunii</strong> si lista <strong>„Evenimente”</strong>, cu filele Azi / Maine / 7 / 30 / 90 zile: termene, expirari de documente si avize, evenimente, instruiri si audituri planificate. Lista porneste pe Azi; cand azi nu e nimic, spune care e urmatorul.',
    '<strong>Activitatea recenta</strong>: ultimele cinci actiuni facute pe acest calculator.'])+
   _mWhy('Pe Astazi stau doar lucrurile de facut. Un audit sau o instruire pusa in Calendar apare aici; cifrele si graficele sunt pe Situatia, o singura data.')+
   '<h4>Situatia</h4>'+
   _mUl(['<strong>Indicatorii-cheie</strong>: IAAM / 1000 zile-pacient, MDR in cazurile IAAM cu germeni care pot fi MDR, conformitatea autocontrolului microbiologic, autocontrolul pe metode (microbiologic, ATP, teste de proteine, UV), % Access (DDD J01 si AWaRe non-J01) si prevalenta IAAM din PPS, fiecare comparat cu aceleasi luni din anul trecut, doar cele care au date in amandoi anii (PPS fara comparatie: ancheta e punctuala).',
    '<strong>Graficele</strong> IAAM lunar (cu media si limita superioara de control) si conformitatea autocontrolului.',
    '<strong>Cardurile anului</strong>: Cazuri IAAM, Deseuri (kg), Consum biocide ('+esc(CUR)+'); plus kg deseuri/1000 zile spit. si kg/pacient externat cand Statistici Spital are date.',
    '<strong>Auditurile si instruirile</strong>: conformitatea medie a auditurilor, personalul instruit.',
    '<strong>Documente si capacitate</strong>: documentele valabile si paturile ponderate ale anului.',
    '<strong>Graficele</strong> deseurilor lunare si IAAM pe sectii.'])+
   '<h4>Pe sectie</h4>'+
   _mUl(['Alegi sectia din lista; alegerea ramane pe calculatorul tau.',
    'Cardurile anului pentru sectie: cazurile IAAM, IAAM / 1000 zile-pacient, ocuparea paturilor, DDD / 100 zile-pacient, auditurile IPC (cu conformitatea medie) si instruirile. Rata si DDD-ul se calculeaza pe aceleasi luni: cele in care sectia are zile-pacient introduse in Statistici spital; cand lipsesc luni, cardul spune cate, iar cazurile din afara lor se numara separat.',
    '<strong>Autocontrolul</strong> pe metode: cate teste, cate neconforme si data ultimului; un clic deschide metoda.',
    '<strong>Ultimele cazuri IAAM</strong> ale sectiei (cel mult cinci); un clic deschide fisa.'])+
   _mWhy('Sageata de tendinta de pe carduri compara cu <strong>aceeasi perioada</strong> din anul trecut („vs ian–sep 2025”). Comparat cu un an intreg, orice an in curs ar parea in scadere.')+
   _mTip('Vederea aleasa ramane pe calculatorul tau. '+_mUi('{{ico:settings}}Personalizeaza dashboard')+' arata doar zonele vederii deschise si ascunde sau arata fiecare dintre ele; alertele nu se ascund, iar vederea „Pe sectie” nu are ce ascunde. Cat timp un pas de pornire nu e facut, deasupra apare panoul <strong>„Primii pasi”</strong>: sectiile (doar daca lipsesc), statisticile spitalului, primul caz IAAM, primul import de laborator si termenele de raportare din profilul de tara. Pasul facut primeste bifa; panoul dispare cand sunt facuti toti sau la „Ascunde”.')}},
  en:{t:'Dashboard',
   lead:'Three views: <strong>Today</strong>, what you have to do, <strong>Overview</strong>, the figures of the year, and <strong>By ward</strong>, everything about one ward.',
   b:function(){return '<h4>Today</h4>'+
   _mUl(['The <strong>“Attention! Actions needed”</strong> box when something is urgent, grouped by kind: overdue deadlines, expired documents, expired biocide approvals and, separately, in amber, the approvals expiring within '+CAL_EVT_EXP_SOON+' days. Each group shows its number, and the title gives the alarms and the warnings separately; “View” leads to each item.',
    'The <strong>“To do”</strong> panel: what the data show is still open. HAI case forms filled in below 100 %, HAI cases without “validated by”, the unfinished measures of open outbreaks (red when past the deadline), XDR alerts still open, the completed months without patient-days, antibiotic consumption or waste entered and, in the current year, the wards without a microbiological sample this quarter. A row appears only when something is open; “open” leads to its page.',
    'The <strong>month calendar</strong> and the <strong>“Upcoming”</strong> list, with tabs Today / Tomorrow / 7 / 30 / 90 days: deadlines, document and permit expiries, events, planned training sessions and audits. The list starts on Today; when nothing is scheduled today, it names the next item.',
    '<strong>Recent activity</strong>: the last five actions made on this computer.'])+
   _mWhy('Today shows only what there is to do. An audit or a training session put in the Calendar appears here; the figures and charts are on Overview, once.')+
   '<h4>Overview</h4>'+
   _mUl(['The <strong>key indicators</strong>: HAI / 1000 patient-days, MDR among the HAI cases with organisms that can be MDR, microbiological quality control conformity, quality control by method (microbiological, ATP, protein residue tests, UV), % Access (DDD J01 and AWaRe non-J01) and HAI prevalence from the PPS, each compared with the same months last year, only those with data in both years (PPS without comparison: the survey is a point survey).',
    'The monthly HAI <strong>chart</strong> (with mean and upper control limit) and quality control compliance.',
    'The <strong>year cards</strong>: HAI cases, Waste (kg), Biocide consumption ('+esc(CUR)+'); plus kg waste/1000 patient-days and kg/discharged patient when Hospital Statistics has data.',
    '<strong>Audits and training</strong>: average audit compliance, trained staff.',
    '<strong>Documents and capacity</strong>: valid documents and the weighted beds of the year.',
    'The <strong>charts</strong> of monthly waste and HAI by ward.'])+
   '<h4>By ward</h4>'+
   _mUl(['Choose the ward from the list; the choice stays on your computer.',
    'The year cards of the ward: HAI cases, HAI / 1000 patient-days, bed occupancy, DDD / 100 patient-days, IPC audits (with the mean compliance) and training sessions. The rate and the DDD use the same months: those in which the ward has patient-days entered in Hospital statistics; when months are missing, the card says how many, and the cases outside them are counted separately.',
    '<strong>Self-inspection</strong> by method: how many tests, how many non-conforming and the date of the last one; a click opens the method.',
    'The <strong>latest HAI cases</strong> of the ward (at most five); a click opens the case form.'])+
   _mWhy('The trend arrow on the cards compares with the <strong>same period</strong> last year (“vs Jan–Sep 2025”). Compared with a whole year, any current year would look like a decrease.')+
   _mTip('The chosen view stays on your computer. '+_mUi('{{ico:settings}}Customise dashboard')+' lists only the areas of the open view and hides or shows each of them; the alerts cannot be hidden, and the By ward view has nothing to hide. While a start-up step is not done, a <strong>“First steps”</strong> panel appears at the top: the wards (only if missing), hospital statistics, the first HAI case, the first laboratory import and the reporting deadlines from the country profile. A step that is done gets a tick; the panel disappears when all are done or on “Hide”.')}}},
 {id:'calendar',
  ro:{t:'Calendar si termene de raportare',
   lead:'Calendarul lunar sau anual al tuturor termenelor, expirarilor si evenimentelor, plus evidenta raportarilor recurente.',
   b:'<h4>Fila Calendar</h4>'+
   _mUl(['Vederile '+_mUi('Luna')+' si '+_mUi('An')+', butonul '+_mUi('Astazi')+'. Click pe o zi pentru evenimentele ei; '+_mUi('+ Adauga Eveniment')+' (si pe mai multe zile).',
    'Culorile sunt cele din legenda de sub calendar, cate una pe fel: termene si raportari, expirari de documente si avize, evenimente, instruiri si termene finalizate, audituri. Un termen depasit sau un document expirat devine rosu, iar o expirare in urmatoarele 30 de zile chihlimbar.'])+
   '<h4>Fila Raportari / Termene</h4>'+
   _mSteps([_mUi('+ Adauga Raportare')+': denumirea, destinatarul, frecventa — singulara, zilnic (optional doar zile lucratoare), saptamanal, lunar („pana pe data de”), trimestrial, anual sau perioada definita — lunile active si un link optional.',
    'Raportarile recurente se grupeaza, cu progresul facut / total; fiecare aparitie are statusul ei, schimbat direct din rand: Neinceput &rarr; In lucru &rarr; Finalizat.',
    'Filtrul implicit e „Doar nefinalizate”. Termenele depasite apar in clopotel si pe Dashboard. Doua sau mai multe aparitii depasite ale aceleiasi raportari recurente apar pe un singur rand, cu numarul lor si data celei mai vechi; clopotelul numara randurile, nu termenele.'])+
   _mTip(_mUi('{{ico:clipboard-list}}Termene europene')+' adauga memento-uri anuale pentru datele europene de supraveghere — datele ICD dupa protocolul ECDC, consumul de antimicrobiene al spitalului (pentru ESAC-Net), verificarea transmiterii EARS-Net de catre laborator, raportul anual catre conducere — si zilele de constientizare (5 mai, 18 noiembrie). Termenele le fixeaza coordonatorul national, deci ajusteaza datele. Cele care exista deja nu se dubleaza; aparitiile pentru un an nou se creeaza prima data cand deschizi acel an. Raportarile nationale nu vin din acest buton, ci din profilul tarii (Configurare, fila Tara); fraza de sub butoane spune cate sunt.')},
  en:{t:'Calendar and reporting deadlines',
   lead:'Monthly or yearly calendar of every deadline, expiry and event, plus the record of recurring reports.',
   b:'<h4>Calendar tab</h4>'+
   _mUl([_mUi('Month')+' and '+_mUi('Year')+' views, the '+_mUi('Today')+' button. Click a day for its events; '+_mUi('+ Add Event')+' (multi-day too).',
    'The colours are those of the legend under the calendar, one per kind: deadlines and reports, document and permit expiries, events, training sessions and completed deadlines, audits. An overdue deadline or an expired document turns red, and an expiry within the next 30 days amber.'])+
   '<h4>Reports / Deadlines tab</h4>'+
   _mSteps([_mUi('+ Add Report')+': name, recipient, frequency — one-off, daily (optionally workdays only), weekly, monthly (“by day”), quarterly, yearly or defined period — active months and an optional link.',
    'Recurring reports are grouped, with done / total progress; each occurrence has its own status, changed from the row: Not started &rarr; In progress &rarr; Done.',
    'The default filter is “Only pending”. Overdue deadlines appear in the bell and on the Dashboard. Two or more overdue occurrences of the same recurring report appear as one row, with their number and the date of the oldest; the bell counts rows, not deadlines.'])+
   _mTip(_mUi('{{ico:clipboard-list}}Add European dates')+' adds yearly reminders for the European surveillance data — CDI data under the ECDC protocol, hospital antimicrobial consumption (for ESAC-Net), checking the EARS-Net submission by the laboratory, the annual report to the management — and the awareness days (5 May, 18 November). The national coordinator sets the deadlines, so adjust the dates. Those that already exist are not duplicated; occurrences for a new year are created the first time you open that year. National reports do not come from this button but from the country profile (Settings, Country tab); the sentence under the buttons says how many there are.')}}
];

// ── 2) Termenii scurti, la nivel de fraza ──
// Fiecare `find` apare exact o data in sectiunea si limba lui din manual.js (testul). Unde valoarea vine din profil (adresa aplicatiei,
// sabloanele, pragul de focar in engleza), profilul RO reproduce exact textul din manual.js — testul o verifica in editia RO.
// In editia EU, interfata in romana mai spune „DSP” pe pagina XDR si la autocontrol si „CPIAAM” pe doua carduri din Rapoarte (mostenite
// din v14.0, raman pentru etapa profilului de tara): manualul descrie aceste locuri fara sa citeze eticheta.
var _MT='echipa de prevenire a infectiilor',_MTg='echipei de prevenire a infectiilor',_MA='autoritatea de sanatate publica',_MAg='autoritatii de sanatate publica';
function _manP(id,lang,when,find,repl){return {id:id,lang:lang,when:when,find:find,repl:repl}}
var MAN_EU_PHRASES=[
 // 1.0 G3-e - regula de inchidere a focarului: doua perioade maxime de incubatie ale agentului (campul focarului), nu „14 zile”
 _manP('focare','ro',null,'Cardul „Zile de la ultimul caz” — peste 14 zile inseamna doua perioade de incubatie fara caz nou, argumentul pentru inchidere.',
   'Un focar se poate inchide dupa doua perioade maxime de incubatie ale agentului fara caz nou: perioada se scrie pe focar (in zile, rotunjit in sus; gol pentru un agent fara perioada definita, de exemplu colonizarile cu CPE), iar detaliul si raportul Word spun cate zile au trecut de la ultimul caz si daca pragul e atins (la un focar inchis, la data inchiderii). Cardul „Zile de la ultimul caz” numara doar focarele active; sub cifra spune daca s-au atins doua perioade de incubatie (atins / neatins; cu mai multe focare, la cate din ele), dupa perioada scrisa pe fiecare focar.'),
 _manP('focare','en',null,'The “Days since last case” card — over 14 days means two incubation periods with no new case, the argument for closing.',
   'An outbreak can be closed after two maximum incubation periods of the agent with no new case: the period is written on the outbreak (in days, rounded up; empty for an agent with no defined period, for example CPE colonisation), and the detail and the Word report say how many days have passed since the last case and whether the threshold is reached (for a closed outbreak, at the closure date). The “Days since last case” card counts only active outbreaks; under the figure it says whether two incubation periods have been reached (reached / not reached; with several outbreaks, in how many of them), from the period written on each outbreak.'),
 // 0.42 (E1, D4–D6) - referinta ESAC-Net: procentele AWaRe ale tarii pe sectorul spitalicesc, DDD pe total, fara marcaj UE/SEE pe grafic
 // 1.0 G3-d (b2): „tinta OMS (cel putin 60 % Access)” — fara document — devine linia de referinta a tintei globale ONU (70 %, tot consumul uman)
 // 1.2 (povestea pe pagini, 19.12.2026) - cardurile AWaRe au devenit povestea filei Sumar; tinta globala ramane reper, fara prag si fara culoare
 _manP('consum','ro',null,'Carduri AWaRe cu tinta OMS (cel putin 60 % Access)','Pe fila Sumar, sus, <strong>povestea</strong> perioadei (din ianuarie pana la ultima luna cu consum, fata de aceleasi luni din anul trecut; culoarea doar la o schimbare de cel putin 10 %, la procente de cel putin 2 puncte): DDD la 100 de zile-pacient (pe lunile care au si consum, si zile-pacient; lunile ramase in afara se spun), procentele AWaRe, cu tinta globala de cel putin 70 % Access din tot consumul uman de antibiotice (2030) ca reper, fara prag si fara culoare, cele mai folosite substante (cate doua; „si inca N” deschide Inregistrarile) si sectiile cu cel mai mare consum la 100 de zile-pacient (numele sectiei o alege in filtru); alaturi patru cifre: DDD la 100 zile-pacient, Access, Watch, Reserve'),
 _manP('consum','en',null,'AWaRe cards with the WHO target (at least 60 % Access)','On the Summary tab, at the top, the <strong>story</strong> of the period (from January to the last month with consumption, compared with the same months last year; colour only for a change of at least 10 %, for percentages at least 2 points): DDD per 100 patient-days (over the months that have both consumption and patient-days; the months left out are stated), the AWaRe percentages, with the global target of at least 70 % Access of all human antibiotic use (2030) as a reference, without a threshold or colour, the most used substances (two of them; “and N more” opens Records) and the wards with the highest consumption per 100 patient-days (the ward name selects it in the filter); beside it four figures: DDD per 100 patient-days, Access, Watch, Reserve'),
 _manP('consum','ro',null,'„Comparatie ESAC-Net”: compara doar procentele AWaRe. Densitatea spitalului si referinta ESAC-Net (date comunitare) se afiseaza separat, fiecare in unitatea ei — nu se pot compara direct.',
   '„Comparatie ESAC-Net”: compara procentele AWaRe ale spitalului cu cele ale sectorului spitalicesc al tarii, cand profilul de tara le da (pentru UE/SEE nu exista o medie publicata pe acest sector). Densitatea spitalului (DDD la 100 de zile-pacient) si referinta ESAC-Net (DDD la 1000 de locuitori pe zi, consumul total: comunitar + spital), fiecare cu anul datelor, se afiseaza separat — nu se pot compara direct.'),
 _manP('consum','en',null,'“ESAC-Net comparison”: compares only the AWaRe percentages. Hospital density and the ESAC-Net reference (community data) are shown separately, each in its own unit — they cannot be compared directly.',
   '“ESAC-Net comparison”: compares the hospital’s AWaRe percentages with those of the country’s hospital sector, when the country profile gives them (there is no published EU/EEA mean for this sector). Hospital density (DDD per 100 patient-days) and the ESAC-Net reference (DDD per 1000 inhabitants per day, total care: community + hospital), each with its data year, are shown separately — they cannot be compared directly.'),
 // Adresa aplicatiei, din profil (COUNTRY.app.homeUrl)
 _manP('instalare','ro',null,'<strong>crstefan-lab.github.io/cpiaam-management</strong>',function(){return '<strong>'+_manHome()+'</strong>'}),
 _manP('instalare','en',null,'<strong>crstefan-lab.github.io/cpiaam-management</strong>',function(){return '<strong>'+_manHome()+'</strong>'}),

 // Echipa (team.name, prin _teamIsCpiaam; 0.40 M3)
 _manP('intro','ro',MAN_IF.team,'Un asistent pentru <strong>Compartimentul de Prevenire a Infectiilor Asociate Asistentei Medicale</strong> (CPIAAM): supraveghere, analiza, audituri, instruire si rapoartele pe care le semneaza CPIAAM.',
   'Un asistent pentru <strong>echipa de prevenire si control al infectiilor</strong> din spital: supraveghere, analiza, audituri, instruire si rapoartele pe care le semneaza echipa.'),
 _manP('intro','ro',MAN_IF.team,'Medicul epidemiolog si coordonatorul CPIAAM','Medicul epidemiolog si coordonatorul '+_MTg),
 _manP('intro','ro',MAN_IF.team,'Aplicatia e un <strong>asistent pentru CPIAAM</strong>, nu sistemul informatic al spitalului. Intra ce produce un document semnat sau un indicator calculat de CPIAAM.',
   'Aplicatia e un <strong>asistent pentru '+_MT+'</strong>, nu sistemul informatic al spitalului. Intra ce produce un document semnat sau un indicator calculat de echipa.'),
 _manP('intro','ro',MAN_IF.team,'doar partea CPIAAM (vezi Expuneri accidentale)','doar partea '+_MTg+' (vezi Expuneri accidentale)'),
 _manP('intro','en',MAN_IF.team,'<strong>infection prevention and control team</strong> (CPIAAM)','<strong>infection prevention and control team</strong>'),
 // Licenta (0.44 P3): manual.js (copia CPIAAM) spune CC BY-NC-SA; aplicatia e sub EUPL-1.2 (codul, manualul inclus: D3d)
 _manP('intro','ro',null,'Gratuita, open-source (CC BY-NC-SA 4.0), functioneaza fara internet.','Gratuita, open-source (EUPL-1.2), functioneaza fara internet.'),
 _manP('intro','en',null,'Free, open source (CC BY-NC-SA 4.0), works offline.','Free, open source (EUPL-1.2), works offline.'),
 _manP('interfata','ro',MAN_IF.team,'Meniul din stanga urmeaza activitatile CPIAAM','Meniul din stanga urmeaza activitatile '+_MTg),
 _manP('setup','ro',MAN_IF.team,'echipa CPIAAM si semnatarii documentelor',_MT+' si semnatarii documentelor'),
 _manP('ritm','ro',MAN_IF.team,'Ritmul de lucru CPIAAM','Ritmul de lucru al echipei'),
 _manP('config','ro',MAN_IF.team,'echipa CPIAAM si cine semneaza documentele',_MT+' si cine semneaza documentele'),
 _manP('instruire','ro',MAN_IF.team,'aceea e echipa CPIAAM.','aceea e '+_MT+'.'),
 _manP('gdpr','ro',MAN_IF.team,'<td>Echipa CPIAAM</td>','<td>Echipa de prevenire a infectiilor</td>'),
 _manP('gdpr','ro',MAN_IF.team,'colegii din CPIAAM','colegii din '+_MT),
 _manP('rapoarte','ro',MAN_IF.team,'Toate documentele Word ale CPIAAM intr-un singur loc.','Toate documentele Word ale '+_MTg+' intr-un singur loc.'),
 _manP('rapoarte','ro',MAN_IF.team,'<td>Raport Anual CPIAAM</td>','<td>Raport Anual</td>'),
 _manP('rapoarte','ro',MAN_IF.team,'<td>PV Sedinta CPIAAM</td>','<td>PV Sedinta</td>'),

 // Autoritatea de sanatate publica (cpv('authorities.publicHealthDir'))
 _manP('ritm','ro',MAN_IF.authority,'le treci in registrul DSP.','le treci in registrul de alerte.'),
 _manP('autocontrol','ro',MAN_IF.authority,'(inclusiv „cu DSP / fara DSP”)','(inclusiv dupa probele prelucrate si de '+_MA+')'),
 _manP('autocontrol','ro',MAN_IF.authority,'daca proba e recoltata de DSP.','daca proba e recoltata de '+_MA+'.'),
 _manP('autocontrol','ro',MAN_IF.authority,'marcajul DSP','marcajul '+_MAg),
 // 0.38 (P2) - editia EU: probele microbiologice pe scheletul modulului (Prezentare si Probe = o singura fila „Probe”, cardurile-buton, filtrele
 // cu etichete, o singura matrice, click pe celula = filtrul tabelului, D8). (0.41 P7: fara conditie — o singura editie, cu schelet.)
 _manP('autocontrol','ro',null,'iar deasupra filtrul de perioada: Anul complet, T1–T4.','iar perioada (Anul complet, T1–T4) si structurile (Toate, Spital, Ambulatoriu, Spitalizare de zi) se aleg o singura data, pe pagina principala sau in randul de filtre al oricarei file, si raman aceleasi in toate filele.'),   // 0.38 (P6, D3)
 _manP('autocontrol','ro',null,'<h4>Probele microbiologice — patru file</h4>','<h4>Pagina principala, uneltele ei si probele microbiologice</h4>'),   // 0.38 (P6)
 _manP('autocontrol','ro',null,'<tr><td>Prezentare</td><td>Carduri (Total probe, Conformitate, Acoperire sectii, Acoperire tipuri, NC recurente), apoi <strong>graficul probelor microbiologice pe tip de proba</strong> (deschis; lista <strong>Structuri</strong> il restrange la Spital, Ambulatoriu sau Spitalizare de zi; ATP-ul si testele de proteine nu intra, sunt alt registru) si <strong>matricea de acoperire</strong>: sectiile pe randuri, tipurile de probe pe coloane, separat pentru Spital / Spitalizare de zi / Ambulatoriu.</td></tr>',''),
 _manP('autocontrol','ro',null,'<tr><td>Probe</td><td>Tabelul probelor, 50 pe pagina (butoanele de pagina sunt si deasupra, si sub tabel)',
   '<tr><td>Probe Microbiologice (fila)</td><td>Fila are doua vederi, alese din pastilele de sub file: <strong>Situatia</strong> si <strong>Lista probelor</strong> (cu numarul probelor din lista). „+ Adauga Proba” e in amandoua, importul si exportul CSV doar in Lista. <strong>Situatia</strong> incepe cu <strong>povestea</strong> perioadei: un titlu cu conformitatea si cel mult patru fraze, mereu in aceeasi ordine — cate probe s-au recoltat si cate au iesit conforme, fata de aceleasi luni din anul trecut; de unde au venit cele mai multe neconformitati (cel mult doua tipuri de proba si doua sectii, restul ca „si inca N”, link spre lista); unde se repeta neconformitatea (aceeasi sectie si acelasi tip, in doua trimestre sau mai multe); acoperirea, cu linkul „Arata ce lipseste” spre lista sectiilor fara probe si a zonelor netestate. O fraza fara continut nu apare. In dreapta, patru cifre: conformitatea, probele recoltate, neconformele si locurile unde se repeta; ultimele trei deschid Lista filtrata. Apoi perioada si structurile, <strong>graficul</strong> pe tip de proba si <strong>matricea</strong> sectie × tip, una singura, cu randurile grupate pe Spital / Spitalizare de zi / Ambulatoriu si numele intreg al tipului cand duci mouse-ul pe antet. <strong>Lista probelor</strong> are perioada, structurile si filtrele pe un rand, filtrele active ca etichete cu × si butonul „Sterge filtrele”, apoi tabelul probelor, 50 pe pagina, cu paginarea sus si jos'),
 _manP('autocontrol','ro',null,'<p>Pastilele de deasupra fiecarei matrice filtreaza celulele: Toate / Conforme / Cu neconformitati / NC &gt;25 % / Netestat. Click pe o celula arata probele, iar <strong>click pe o proba din fereastra</strong> te duce la ea in fila Probe (filtrata pe acea celula, cu randul evidentiat).</p>',
   '<p>Lista „Arata” de deasupra matricei pastreaza doar sectiile cautate: Toate / Conforme / Cu neconformitati / NC &gt;25 % / Netestat. <strong>Click pe o celula</strong> deschide Lista probelor filtrata pe sectia si tipul ei (celula ramane conturata cand te intorci la Situatia); filtrul apare ca eticheta cu ×.</p>'),
 // 0.38 (P3) - editia EU: ATP si testele de proteine sunt doua file; fila ATP pe acelasi schelet ca probele microbiologice
 _manP('autocontrol','ro',null,'Pagina are trei file de tip','Dupa pagina principala (fila Prezentare), pagina are patru file de tip'),   // 0.38 (P6)
 _manP('autocontrol','ro',null,'<span class="man-ui">{{ico:zap}}ATP / Proteine</span>','<span class="man-ui">{{ico:zap}}ATP</span>, <span class="man-ui">{{ico:pipette}}Proteine</span>'),
 _manP('autocontrol','ro',null,', cu citire repetata optionala.',', cu citire repetata optionala. Fila ATP are aceeasi asezare ca probele microbiologice: <strong>Situatia</strong> (povestea, cu retestarea intr-o propozitie, cele patru cifre, graficul pe suprafete, matricea sectie × suprafata; click pe celula deschide lista filtrata) si <strong>Lista testelor</strong> (perioada si filtrele cu etichetele lor, tabelul paginat sus si jos, cu locatia si observatiile in coloana „Detalii”).'),
 _manP('autocontrol','ro',null,'in aceeasi fila, cu ','in fila lor, Proteine, cu aceeasi asezare ca fila ATP (graficul pe tip de proba arata cele trei trepte citite pe kit, matricea e sectie × tip de proba, coloana „Kit” are lotul si citirea kitului, „Retest” are treapta retestului si verdictul ei), cu '),   // 0.38 (P3, P4)
 _manP('autocontrol','en',null,'The page has three type tabs','After the main page (the Overview tab), the page has four type tabs'),   // 0.38 (P6)
 _manP('autocontrol','en',null,'<span class="man-ui">{{ico:zap}}ATP / Proteins</span>','<span class="man-ui">{{ico:zap}}ATP</span>, <span class="man-ui">{{ico:pipette}}Protein residue</span>'),
 _manP('autocontrol','en',null,'with an optional repeat reading.','with an optional repeat reading. The ATP tab has the same layout as microbiological samples: the <strong>Summary</strong> (the story, with the retest in one clause, the four figures, the chart by surface, the ward × surface matrix; clicking a cell opens the filtered list) and the <strong>Test list</strong> (the period and filters with their labels, the table with page buttons above and below, location and notes in the “Details” column).'),
 _manP('autocontrol','en',null,'in the same tab, with ','in their own tab, Protein residue, laid out like the ATP tab (the chart by sample type shows the three readings of the kit, the matrix is ward × sample type, the “Kit” column has the lot and the kit reading, “Retest” has the retest step and its verdict), with '),   // 0.38 (P3, P4)
 _manP('autocontrol','ro',null,'<strong>UV</strong>: Pass / Fail ales de evaluator, fara prag.','<strong>UV</strong>: Pass / Fail ales de evaluator, fara prag. Fila UV are aceeasi asezare ca fila ATP: <strong>Situatia</strong> (povestea si cele patru cifre, graficul pe suprafete, matricea sectie × suprafata; click pe celula deschide lista filtrata) si <strong>Lista verificarilor</strong> (perioada si filtrele cu etichetele lor, tabelul paginat sus si jos, cu observatiile).'),
 _manP('autocontrol','en',null,'<strong>UV</strong>: Pass / Fail chosen by the evaluator, no threshold.','<strong>UV</strong>: Pass / Fail chosen by the evaluator, no threshold. The UV tab has the same layout as the ATP tab: the <strong>Summary</strong> (the story and the four figures, the chart by surface, the ward × surface matrix; clicking a cell opens the filtered list) and the <strong>Check list</strong> (the period and filters with their labels, the table with the page buttons above and below and the notes).'),
 _manP('autocontrol','en',null,'with the period filter above: Full year, Q1–Q4.','with the period (Full year, Q1–Q4) and the structures (All, Hospital, Outpatient, Day hospital) chosen once, on the main page or in the filter row of any tab, and kept in every tab.'),   // 0.38 (P6, D3)
 _manP('autocontrol','en',null,'<h4>Microbiological samples — four tabs</h4>','<h4>The main page, its tools and the microbiological samples</h4>'),   // 0.38 (P6)
 _manP('autocontrol','en',null,'<tr><td>Overview</td><td>Cards (Total samples, Compliance, Ward coverage, Type coverage, Recurrent non-compliance), then the <strong>chart of microbiological samples by sample type</strong> (open; the <strong>Structures</strong> list narrows it to Hospital, Outpatient or Day hospital; ATP and protein tests are a separate register and are not counted) and the <strong>coverage matrix</strong>: wards in rows, sample types in columns, separately for Hospital / Day hospital / Outpatients.</td></tr>',''),
 _manP('autocontrol','en',null,'<tr><td>Samples</td><td>The sample table, 50 per page (page buttons both above and below the table)',
   '<tr><td>Microbiological Samples (tab)</td><td>The tab has two views, chosen with the pills under the tabs: <strong>Summary</strong> and <strong>Sample list</strong> (with the number of samples in the list). “+ Add Sample” is in both, CSV import and export only in the list. The <strong>Summary</strong> starts with the <strong>story</strong> of the period: a title with the compliance and at most four sentences, always in the same order — how many samples were taken and how many were compliant, against the same months of last year; where most non-compliances came from (at most two sample types and two wards, the rest as “and N more”, a link to the list); where non-compliance repeats (same ward and type, in two quarters or more); the coverage, with the “Show what is missing” link to the wards with no sample and the untested zones. A sentence with nothing to say does not appear. On the right, four figures: the compliance, the samples taken, the non-compliant ones and the places where non-compliance repeats; the last three open the filtered list. Then the period and structures, the <strong>chart</strong> by sample type and the <strong>matrix</strong> ward × type, a single one, its rows grouped into Hospital / Day hospital / Outpatient and the full type name when you hover the header. The <strong>Sample list</strong> has the period, structures and filters on one row, the active filters as labels with × and a “Clear filters” button, then the sample table, 50 per page, with the page buttons above and below'),
 // 0.38 (P8) - editia EU: raportul Word nu aduna metodele intr-un total si are tabelul de acoperire pe familii al paginii principale
 _manP('autocontrol','ro',null,'Raportul Word cuprinde si ATP, si UV.','Raportul Word cuprinde si ATP, si UV, fiecare cu randul lui: metodele nu se aduna intr-un total (masoara lucruri diferite). Dupa sumarul general vine tabelul de acoperire pe familii de pe pagina principala, pe tot anul: in fiecare sectie testele si neconformele, cu procentul testelor conforme, ✓ toate conforme, ! cel putin un neconform, „—” netestat.'),
 _manP('autocontrol','en',null,'The Word report includes ATP and UV.','The Word report includes ATP and UV, each on its own row: the methods are not added into a total (they measure different things). After the general summary comes the coverage-by-family table from the main page, for the whole year: in each ward the tests and the non-compliant ones, with the share of compliant tests, ✓ all compliant, ! at least one non-compliant, “—” not tested.'),
 // 0.38 (P6) - editia EU: pagina principala (fila Prezentare / Overview) inaintea Planificarii; Planificarea si Harta de risc devin unelte ale ei
 // 1.2 (comparatia cu CPIAAM 14.27): Planificarea si Harta de risc sunt din nou file; perioada ca pastile; panoul „De facut”
 _manP('autocontrol','ro',null,'<tr><td>Planificare</td><td>','<tr><td>Prezentare (pagina principala)</td><td>Pagina pe care intri din meniu. Sus <strong>perioada</strong> (Anul complet, T1–T4, cu un click) si <strong>structurile</strong>, apoi <span class="man-ui">{{ico:file-text}}Raport Word</span> (Analiza Autocontrol). Apoi <strong>povestea autocontrolului</strong>, ca in file: titlul numeste familia cu cea mai mica conformitate, iar dedesubt, in cel mult patru propozitii, apar toate familiile dintr-o privire (testele, neconformele, conformitatea fiecareia), sectiile cu cele mai multe neconformitati pe toate familiile (doua nume, restul in matrice), locurile unde neconformitatea se repeta (click deschide lista familiei) si sectiile fara niciun test. In dreapta, cate o cifra pe familie — probe microbiologice, ATP, teste de proteine, testare UV — cu conformitatea (aceeasi ca in povestea filei), numarul de teste si de neconforme; click pe cifra deschide fila. O familie fara nicio inregistrare in an are „—” si duce direct la prima inregistrare. Sub poveste, panoul <strong>De facut</strong>: primul rand numara zonele de risc intarziate (din Harta de risc); apoi combinatiile tip de proba × sectie din Planificare (re-testare dupa o neconformitate, nerecoltat in perioada, nerecoltat de peste 6 luni); apoi sectiile in care se folosesc ATP sau UV (cel putin un test anul acesta sau anul trecut) si care nu au niciun test in perioada. Click pe un rand deschide Planificarea cu lista lui desfacuta, sau fila ATP / UV. Dedesubt, cate zone cu risc inalt sunt la zi si cate au intarziat. Dedesubt, <strong>matricea de acoperire pe familii</strong>: sectiile pe randuri (grupate pe Spital / Spitalizare de zi / Ambulatoriu), familiile pe coloane, sectiile in ordine alfabetica in fiecare grup, in fiecare celula cate teste s-au facut in perioada si cate au fost neconforme (de exemplu 26 · 3 NC); procentul si data ultimului test apar cand tii mouse-ul pe celula. ✓ daca toate testele din perioada au fost conforme, ! daca a fost cel putin unul neconform, „—” daca sectia nu a fost testata. Lista de langa titlu arata o singura sectie. Click pe o celula deschide fila familiei filtrata pe sectie.</td></tr><tr><td>Planificare (fila, doar probele microbiologice)</td><td>'),
 _manP('autocontrol','en',null,'<tr><td>Planning</td><td>','<tr><td>Overview (main page)</td><td>The page you reach from the menu. At the top the <strong>period</strong> (Full Year, Q1–Q4, one click) and the <strong>structures</strong>, then <span class="man-ui">{{ico:file-text}}Word report</span> (Quality Control Analysis). Then the <strong>quality control story</strong>, as in the tabs: the title names the family with the lowest compliance, and below it, in four sentences at most, come all families at a glance (tests, non-compliant ones, the compliance of each), the wards with the most non-compliances across all families (two names, the rest in the matrix), the places where non-compliance repeats (a click opens the list of the family) and the wards with no test at all. On the right, one figure per family — microbiological samples, ATP, protein residue tests, UV checks — with the compliance (the same as in the story of its tab) and the number of tests and of non-compliant ones; clicking a figure opens the tab. A family with nothing recorded in the year shows “—” and leads straight to the first record. Under the story, the <strong>To do</strong> panel: the first row counts the overdue risk zones (from the risk map); then the sample type × ward combinations from Planning (retest after a non-conformity, not sampled in the period, not sampled for more than 6 months); then the wards where ATP or UV is used (at least one test this year or last year) and that have no test in the period. Clicking a row opens Planning with its list expanded, or the ATP / UV tab. Below, how many high-risk zones are up to date and how many are overdue. Below, the <strong>coverage matrix by family</strong>: wards in rows (grouped into Hospital / Day hospital / Outpatient), families in columns, wards in alphabetical order within each group, each cell how many tests were done in the period and how many were non-compliant (for example 26 · 3 NC); the percentage and the date of the last test appear when you point at the cell. ✓ if every test in the period was compliant, ! if at least one was non-compliant, “—” if the ward was not tested. The list next to the title shows a single ward. Clicking a cell opens the family tab filtered on the ward.</td></tr><tr><td>Planning (tab, microbiological samples only)</td><td>'),
 _manP('autocontrol','ro',null,'<tr><td>Harta de risc</td><td>','<tr><td>Harta de risc (fila)</td><td>'),
 _manP('autocontrol','en',null,'<tr><td>Risk map</td><td>','<tr><td>Risk map (tab)</td><td>'),
 // 1.2 (comparatia cu CPIAAM 14.27, grupul 3): harta de risc legata de planificare (frecventa din lista, starea zonei, lista din Planificare)
 _manP('autocontrol','ro',null,'Lista de facut pentru perioada aleasa: (1)','Lista de facut pentru perioada aleasa: mai intai <strong>zonele de risc intarziate</strong> (din Harta de risc: zonele a caror ultima proba microbiologica din sectie e mai veche decat frecventa lor, cu motivul scris langa fiecare), apoi (1)'),
 _manP('autocontrol','en',null,'To-do list for the chosen period: (1)','To-do list for the chosen period: first the <strong>overdue risk zones</strong> (from the risk map: the zones whose last microbiological sample in the ward is older than their frequency, with the reason next to each), then (1)'),
 _manP('autocontrol','ro',null,'frecventa de recoltare, masuri de control, data revizuirii.','frecventa de recoltare (aleasa din lista: lunar, trimestrial, semestrial, anual, dupa eveniment; textul de langa ea e o precizare), masuri de control, data revizuirii. Sub frecventa, starea de azi: <strong>La zi</strong> sau <strong>Intarziat</strong>, dupa ultima proba microbiologica din sectia zonei, de orice tip (lunar 31 de zile, trimestrial 92, semestrial 183, anual 366; „dupa eveniment” nu intarzie). La un punct salvat inainte de versiunea 1.2 frecventa se citeste din text si apare „(citit din text)”, pana la prima salvare.'),
 _manP('autocontrol','en',null,'sampling frequency, control measures, review date.','sampling frequency (chosen from a list: monthly, quarterly, every 6 months, yearly, after an event; the text next to it is a detail), control measures, review date. Under the frequency, today\'s state: <strong>Up to date</strong> or <strong>Overdue</strong>, from the last microbiological sample of any type in the zone\'s ward (monthly 31 days, quarterly 92, every 6 months 183, yearly 366; “after an event” is never overdue). For a point saved before version 1.2 the frequency is read from the text and shows “(read from the text)” until it is saved again.'),
 _manP('autocontrol','en',null,'<p>The pills above each matrix filter the cells. Clicking a cell shows its samples, and <strong>clicking a sample in that window</strong> takes you to it in the Samples tab (filtered on that cell, with the row highlighted).</p>',
   '<p>The “Show” list above the matrix keeps only the wards you look for: All / Conformant / Non-conformities / NC &gt;25 % / Not tested. <strong>Clicking a cell</strong> opens the Sample list filtered on its ward and type (the cell stays outlined when you go back to the Summary); the filter appears as a label with ×.</p>'),
 _manP('xdr','ro',MAN_IF.authority,'<strong>ce trebuie raportat la DSP</strong>','<strong>ce trebuie raportat la '+_MA+'</strong>'),
 _manP('xdr','ro',MAN_IF.authority,'In fila <strong>De raportat la DSP</strong>,','In prima fila, cu cazurile de raportat,'),
 _manP('xdr','ro',MAN_IF.authority,'<span class="man-ui">Export registrul DSP (Excel)</span> pentru transmitere.','Exportul registrului in Excel (butonul de deasupra tabelului), pentru transmitere.'),
 _manP('documente','ro',MAN_IF.authority,'Implicit: autorizatie sanitara de functionare, aviz DSP, aviz ISU, autorizatie de mediu, plan de conformare, proces-verbal de control DSP, acreditare ANMCS, alte documente.',
   'Implicit: autorizatia sanitara de functionare, avizul si procesul-verbal de control ale '+_MAg+', avizul de securitate la incendiu, autorizatia de mediu, planul de conformare, certificatul de acreditare, alte documente.'),

 // Numarul national de identificare: editia nu il citeste (COUNTRY.methods.labIdDobSex)
 _manP('intro','ro',MAN_IF.noCnp,'fara nume, CNP sau adresa','fara nume, numar national de identificare sau adresa'),
 _manP('gdpr','ro',MAN_IF.noCnp,'Fara nume, CNP sau adresa.','Fara nume, numar national de identificare sau adresa.'),
 _manP('gdpr','ro',MAN_IF.noCnp,'<tr><td>CNP din fisierele de laborator</td><td>Se citeste <strong>doar in memorie</strong>, ca sa se afle data nasterii si sexul, si nu se salveaza.</td></tr>',
   '<tr><td>Numarul national de identificare din fisierele de laborator</td><td><strong>Nu se citeste.</strong> Data nasterii si sexul vin doar din coloanele lor.</td></tr>'),
 _manP('gdpr','en',MAN_IF.noCnp,'<tr><td>National ID in lab files</td><td>Read <strong>only in memory</strong>, to derive date of birth and sex, and not saved.</td></tr>',
   '<tr><td>National ID in lab files</td><td><strong>Not read.</strong> Date of birth and sex come only from their own columns.</td></tr>'),
 _manP('antibiograma','ro',MAN_IF.noCnp,' (inclusiv registrul de rezultate eSpital)',''),
 _manP('antibiograma','en',MAN_IF.noCnp,' (including the eSpital results register)',''),
 _manP('antibiograma','ro',MAN_IF.noCnp,'Daca fisierul are CNP, data nasterii si sexul se calculeaza din el in memorie, iar CNP-ul nu se salveaza.',
   'Data nasterii si sexul se iau doar din coloanele cu antetul lor („Data nasterii”, „Sex”); coloana cu numarul national de identificare nu se citeste.'),
 _manP('antibiograma','en',MAN_IF.noCnp,'If the file has a national ID, date of birth and sex are derived from it in memory and the ID is not saved.',
   'Date of birth and sex are taken only from the columns headed with them (“Date of birth”, “Sex”); the national ID column is not read.'),

 // Moneda, pe spital (CUR = moneda din Configurare, implicit cea a profilului, apoi EUR; D4)
 _manP('biocide','ro',null,'stocuri si consum in lei','stocuri si consum valoric'),
 _manP('biocide','ro',null,'valoare in lei.',function(){return 'valoare in moneda din Configurare &rarr; Informatii Spital (acum '+esc(CUR)+').'}),
 _manP('biocide','ro',null,'Stoc final (lei)',function(){return 'Stoc final ('+esc(CUR)+')'}),
 _manP('biocide','en',null,'stock and consumption in lei','stock and consumption by value'),
 _manP('biocide','en',null,'with lot, quantity and value.',function(){return 'with lot, quantity and value, in the currency set in Settings &rarr; Hospital Information (now '+esc(CUR)+').'}),

 // Ghidul de biocide, ascuns pana la o versiune pe Reg. (UE) 528/2012 (COUNTRY.methods.biocideGuide)
 _manP('biocide','ro',MAN_IF.noBioGuide,', documentele fiecarui produs si ghidul de utilizare.',' si documentele fiecarui produs.'),
 _manP('biocide','ro',MAN_IF.noBioGuide,'<h4>Produsul si ghidul</h4>','<h4>Produsul</h4>'),
 _manP('biocide','ro',MAN_IF.noBioGuide,'<li><span class="man-ui">Genereaza Ghid</span> produce ghidul de utilizare a biocidelor, pentru printare sau PDF.</li>',''),
 _manP('biocide','en',MAN_IF.noBioGuide,', product documents and the usage guide.',' and product documents.'),
 _manP('biocide','en',MAN_IF.noBioGuide,'<h4>The product and the guide</h4>','<h4>The product</h4>'),
 _manP('biocide','en',MAN_IF.noBioGuide,'<li><span class="man-ui">Generate guide</span> produces the biocide usage guide, for printing or PDF.</li>',''),

 // Ordinele nationale
 _manP('deseuri','ro',MAN_IF.noWasteNat,'<strong>Catalogul recipientelor</strong> (Ord. MS 1226/2012): ','<strong>Catalogul recipientelor</strong>: '),
 // 0.28 - pragul de focar: numarul din aplicatie (focMinCazuri = pragul spitalului, altfel al tarii) si al tarii (focCountryMin:
 // profilul, apoi COUNTRY.outbreak.minCases), nu „3” scris de mana. Cu pragul 3 (editia RO, editia EU fara profil) textul e cel vechi.
 _manP('focare','ro',function(){return focMinCazuri()!==3},'cel putin <strong>3 cazuri cu acelasi germen, in aceeasi sectie</strong>',function(){return 'cel putin <strong>'+focMinCazuri()+' cazuri cu acelasi germen, in aceeasi sectie</strong>'}),
 _manP('focare','en',function(){return focMinCazuri()!==3},'at least <strong>3 cases with the same organism in the same ward</strong>',function(){return 'at least <strong>'+focMinCazuri()+' cases with the same organism in the same ward</strong>'}),
 _manP('focare','ro',function(){return MAN_IF.natOrder()||focCountryMin()!==3},'Pragul de 3 cazuri e cel cerut de ordin.',function(){return 'Pragul de '+focCountryMin()+' cazuri '+(profileOverride('termsEn.outbreakThreshold')||(MAN_IF.natOrder()?'e un prag de alerta obisnuit, nu o regula europeana':'e cel cerut de ordin'))+'.'}),
 _manP('focare','en',null,'The 3-case threshold is the one required by the order.',function(){return 'The '+focCountryMin()+'-case threshold '+cpv('termsEn.outbreakThreshold')+'.'}),
 _manP('ritm','ro',null,'Termenele exacte de raportare sunt in Calendar &rarr; <span class="man-ui">{{ico:clipboard-list}}Termene conform OMS</span>.',
   'Memento-urile pentru raportarile europene se adauga din Calendar &rarr; '+_mUi('{{ico:clipboard-list}}Termene europene')+'; termenele exacte le fixeaza coordonatorul national.'),
 _manP('ritm','en',null,'Exact reporting deadlines are in Calendar &rarr; <span class="man-ui">{{ico:clipboard-list}}Deadlines per the order</span>.',
   'Reminders for the European reporting are added from Calendar &rarr; '+_mUi('{{ico:clipboard-list}}Add European dates')+'; the national coordinator sets the exact deadlines.'),

 // Sabloanele de sectii din wizard (COUNTRY.sectionTemplates)
 _manP('setup','ro',null,'(„Spital municipal tip” / „Spital judetean tip”)',function(){return '('+_manTpl(false)+')'}),
 _manP('setup','en',MAN_IF.templates,'(municipal / county hospital)',function(){return '('+_manTpl(true)+')'})
];

// ── 3) In ambele editii: ce are aplicatia si manualul CPIAAM 14.13 nu descrie (decizia 3; lista in PORTARE_RO_R5.md) ──
function _manA(id,lang,after,html){return {id:id,lang:lang,after:after,html:html}}
function _manF(id,lang,find,repl){return {id:id,lang:lang,find:find,repl:repl}}
function _manW(x,when){x.when=when;return x}   // 0.26 - o intrare care depinde de o alegere din configurare (cardul „Protectia datelor”)
// O eticheta (_mUi) citata altfel decat pe ecran: se inlocuieste toata eticheta, cu marcajul ei, deci textul de gasit e unic.
function _manLbl(id,lang,vechi,nou,when){return {id:id,lang:lang,when:when||null,find:_mUi(vechi),repl:typeof nou==='function'?function(){return _mUi(nou())}:_mUi(nou)}}
// Randurile PDR din tabelul XDR, scrise din xdrPdrNames (aceleasi nume si criterii ca pagina XDR, glosarul si raportul).
function _manPdrRows(isEN){
  var n=xdrPdrNames(isEN),cap=function(x){return x.charAt(0).toUpperCase()+x.slice(1)};
  return '<tr><td>'+cap(n.susp.et)+'</td><td>'+cap(n.susp.crit)+'.</td></tr>'+
    '<tr><td>&#9873; '+cap(n.pos.et)+'</td><td>'+cap(n.pos.crit)+'. '+(isEN?'Shown as a flag next to the class, not as a class of its own.':'Apare ca steag langa clasa, nu ca o clasa separata.')+'</td></tr>'+
    '<tr><td>'+cap(n.conf.et)+'</td><td>'+cap(n.conf.crit)+'.</td></tr>';
}
var MAN_ADD=[
 // 1.2 (pagini incarcate, 14.12.2026) - XDR: caseta „Ce face pagina” si legenda pliate implicit; cardurile pe prima fila; „Toate izolatele” paginata cate 50
 _manA('xdr','ro','<strong>Toate izolatele</strong>, <strong>Diagnostic potrivire</strong> (denumirile de antibiotice nerecunoscute) si <strong>Tabele de referinta</strong> completeaza pagina.',' Cardurile cu cifrele anului stau pe prima fila, cea cu cazurile de raportat; pe celelalte file datele incep imediat sub file. Lista <strong>Toate izolatele</strong> are cate 50 de izolate pe pagina. Explicatia paginii („Ce face pagina”) si legenda incadrarilor („Ce inseamna fiecare incadrare”) stau pliate deasupra filelor; un click pe titlu le deschide, iar aplicatia tine minte alegerea pe acest calculator.'),
 _manA('xdr','en','<strong>All isolates</strong>, <strong>Matching diagnostics</strong> (unrecognised antibiotic names) and <strong>Reference tables</strong> complete the page.',' The cards with the year’s figures are on the first tab, the one with the cases to report; on the other tabs the data start right under the tabs. The <strong>All isolates</strong> list shows 50 isolates per page. The page explanation (“What this page does”) and the classification key (“What each classification means”) are folded above the tabs; a click on the title opens them, and the application remembers the choice on this computer.'),
 // 1.2 (pagini incarcate, 14.12.2026) - Consum pe file: Sumar, Inregistrari (cautare, paginata), Pe medic curant, Durata terapiei, Avizari
 _manA('aes','ro','fiecare cu auditul sau modulul unde se corecteaza.',' Constatarile stau pliate intr-un singur rand, cu numarul lor si cate cer atentie; un click pe rand le deschide, iar aplicatia tine minte alegerea pe acest calculator.'),
 _manA('aes','en','each pointing to the audit or module where it is corrected.',' The findings are folded into a single row, with their number and how many need attention; a click on the row opens them, and the application remembers the choice on this computer.'),
 _manF('aes','ro',_mUi('Analiza anuala (Word)'),'Din meniul '+_mUi('Documente (Word)')+': '+_mUi('Analiza anuala (Word)')),
 _manF('aes','en',_mUi('Annual analysis (Word)'),'From the '+_mUi('Documents (Word)')+' menu: '+_mUi('Annual analysis (Word)')),
 _manA('statistici','ro','<h4>Ce se introduce, lunar</h4>','<p>Pagina are trei file: <strong>Date pe luni</strong> (datele totale, zilele-dispozitiv si detaliile pe sectie), <strong>Indicatori</strong> (ce se calculeaza din ele) si <strong>Ambulatoriu</strong>. Schimbarea filei nu pierde ce ai scris si inca n-ai salvat.</p>'),
 _manA('statistici','en','<h4>What to enter, monthly</h4>','<p>The page has three tabs: <strong>Monthly data</strong> (the hospital totals, the device-days and the per-ward detail), <strong>Indicators</strong> (what is computed from them) and <strong>Outpatient</strong>. Switching tabs does not lose what you typed and have not saved yet.</p>'),
 // 1.2 (povestea pe pagini, 19.12.2026) - cardurile de sus au devenit povestea paginii (kg pe zi-pacient in loc de kg la 1000 de zile)
 _manF('deseuri','ro','kg deseuri la 1000 de zile de spitalizare si kg pe pacient externat — au nevoie de Statistici Spital.','Sus, <strong>povestea</strong> perioadei (din ianuarie pana la ultima luna cu cantitati, fata de aceleasi luni din anul trecut; culoarea doar la o schimbare de cel putin 10 %): kg pe zi-pacient (pe lunile care au si cantitati, si zile-pacient), totalul, partea periculoasa (codurile cu „*”), luna cu cele mai multe deseuri si lunile fara cantitati; alaturi patru cifre, intre ele kg pe pacient externat. Zilele-pacient si externarile vin din Statistici Spital. Povestea se rescrie la fiecare camp completat. Cantitatea fiecarui cod e in coloana TOTAL a tabelului, iar denumirea lunga a codului se vede intreaga cu mouse-ul pe ea.'),
 _manF('deseuri','en','kg waste per 1000 patient-days and kg per discharged patient — they need Hospital Statistics.','At the top, the <strong>story</strong> of the period (from January to the last month with quantities, compared with the same months last year; colour only for a change of at least 10 %): kg per patient-day (over the months that have both quantities and patient-days), the total, the hazardous share (codes with “*”), the month with the most waste and the months without quantities; beside it four figures, among them kg per discharged patient. Patient-days and discharges come from Hospital Statistics. The story is rewritten after each field you fill in. The quantity of each code is in the TOTAL column of the table, and the long name of a code shows in full when you hover over it.'),
 _manA('consum','ro','<h4>Ce obtii</h4>','<p>Pagina are cinci file: <strong>Sumar</strong> (povestea, graficele si tabelul pe substante), <strong>Inregistrari</strong> (lista consumului, cu cautare dupa substanta, cod ATC sau sectie, cate 50 pe pagina), <strong>Pe medic curant</strong>, <strong>Durata terapiei</strong> si <strong>Avizari</strong> (registrul, tot cate 50 pe pagina). Filtrele de sectie, luna si perioada lucreaza pe Sumar si pe Inregistrari.</p>'),
 _manA('consum','en','<h4>What you get</h4>','<p>The page has five tabs: <strong>Summary</strong> (the story, the charts and the table by substance), <strong>Records</strong> (the consumption list, searchable by substance, ATC code or ward, 50 per page), <strong>By attending physician</strong>, <strong>Therapy duration</strong> and <strong>Approvals</strong> (the register, also 50 per page). The ward, month and period filters apply to Summary and Records.</p>'),
 // 1.0 G0-d (N1, N3, N4) - dupa import bara merge pe cel mai recent an cu date; fisierul demo nu devine fisier de sincronizare si are banda lui
 // 1.0 D1 (planul §14): calea conteaza la DDD pentru codurile cu doza OMS diferita pe cale; la combinatiile cu inhibitor cantitatea = componenta principala
 _manA('consum','ro','calea; optional medicul curant.',' La combinatiile cu inhibitor de beta-lactamaza (amoxicilina + acid clavulanic, piperacilina + tazobactam, ceftazidima + avibactam, imipenem + cilastatina) cantitatea e cea a componentei principale (amoxicilina, piperacilina, ceftazidima, imipenem), ca in indexul ATC/DDD al OMS. La substantele cu DDD diferit pe cale (ampicilina, amoxicilina, amoxicilina + acid clavulanic, cefuroxima, claritromicina, azitromicina, clindamicina, ciprofloxacina, fosfomicina, ganciclovir) dialogul nu propune nicio cale: fara cale aleasa, DDD-ul nu se calculeaza si gramele se spun sub tabel.'+
  ' Colistina se introduce in milioane de unitati (MU), unitatea in care OMS ii da DDD-ul (9 MU parenteral, 3 MU inhalator; colistina orala 9 MU); o inregistrare mai veche, in grame, ramane cu DDD-ul necalculat, spus sub tabel, pana se reintroduce cantitatea in MU.'+
  ' La amfotericina B dialogul cere si forma (conventionala sau lipidica): OMS da 35 mg pentru forma conventionala si 210 mg pentru formele lipidice; fara forma aleasa, DDD-ul nu se calculeaza si se spune sub tabel.'+
  ' Pe calea inhalatorie aplicatia nu calculeaza DDD-ul aztreonamului, tobramicinei, amikacinei si levofloxacinei (OMS le da doze proprii pe forma inhalatorie); cantitatile lor au un rand separat si se spun sub tabel.'+
  ' Metronidazolul oral are codul lui (P01AB01, 2 g): o inregistrare de metronidazol J01XD01 cu calea orala se calculeaza si se afiseaza ca metronidazol oral. La co-trimoxazol (sulfametoxazol + trimetoprim) cantitatea e suma celor doua componente (OMS: 1,92 g = 4 comprimate de 0,4 g + 80 mg). Procentele AWaRe se calculeaza ca la ECDC: pe antibacterienele J01 si pe antimicrobienele AWaRe din afara J01 (vancomicina, colistina, rifaximina si fidaxomicina orale, rifampicina, metronidazolul oral).'),   // 1.0 D3; 1.0 D4; 1.0 D5; 1.0 D6
 _manA('consum','en','route; optionally the physician.',' For combinations with a beta-lactamase inhibitor (amoxicillin + clavulanic acid, piperacillin + tazobactam, ceftazidime + avibactam, imipenem + cilastatin) the quantity is that of the main component (amoxicillin, piperacillin, ceftazidime, imipenem), as in the WHO ATC/DDD index. For substances whose DDD depends on the route (ampicillin, amoxicillin, amoxicillin + clavulanic acid, cefuroxime, clarithromycin, azithromycin, clindamycin, ciprofloxacin, fosfomycin, ganciclovir) the dialog proposes no route: without a chosen route the DDD is not calculated and the grams are stated under the table.'+
  ' Colistin is entered in million units (MU), the unit of its WHO DDD (9 MU parenteral, 3 MU inhaled; oral colistin 9 MU); an older record in grams keeps its DDD uncalculated, stated under the table, until the quantity is re-entered in MU.'+
  ' For amphotericin B the dialog also asks for the formulation (conventional or lipid): the WHO gives 35 mg for the conventional form and 210 mg for lipid formulations; without a chosen formulation the DDD is not calculated and is stated under the table.'+
  ' On the inhaled route the application does not calculate the DDD of aztreonam, tobramycin, amikacin and levofloxacin (the WHO gives their inhaled forms doses of their own); their quantities have a separate row and are stated under the table.'+
  ' Oral metronidazole has its own code (P01AB01, 2 g): a metronidazole record J01XD01 with the oral route is calculated and shown as oral metronidazole. For co-trimoxazole (sulfamethoxazole + trimethoprim) the quantity is the sum of the two components (WHO: 1.92 g = 4 tablets of 0.4 g + 80 mg). The AWaRe percentages are calculated as by the ECDC: on the J01 antibacterials and on the non-J01 AWaRe antimicrobials (oral vancomycin, colistin, rifaximin and fidaxomicin, rifampicin, oral metronidazole).'),   // 1.0 D3; 1.0 D4; 1.0 D5; 1.0 D6
 // 1.2 (comparatia cu CPIAAM 14.27) - limba se alege in primul pas al asistentului; listele implicite se creeaza in limba aleasa
 _manA('setup','ro','compartimentului (apar pe toate documentele).',' Sus, in dreapta, alegi limba (English / Rom\u00e2n\u0103): listele implicite (de exemplu codurile de deseuri si tipurile de probe) se creeaza in limba aleasa aici; ce ai scris deja ramane.'),
 _manA('setup','en','team name (they appear on every document).',' At the top right you choose the language (English / Rom\u00e2n\u0103): the default lists (for example the waste codes and sample types) are created in the language chosen here; what you have already typed stays.'),
 _manA('setup','ro',', daca ai deja un fisier de date.',' Dupa import, bara de sus trece pe cel mai recent an cu date din fisier. Fisierul demo (date sintetice) nu se leaga ca fisier de sincronizare, iar deasupra fiecarei pagini o banda spune ca datele sunt sintetice si pana la ce zi merg: termenele de dupa acea zi apar depasite pentru ca demo-ul se opreste acolo.'),
 _manA('setup','en',', if you already have a data file.',' After the import, the year bar moves to the most recent year with data in the file. The demo file (synthetic data) is not linked as the synchronisation file, and a band above every page says that the data are synthetic and up to which day they run: deadlines after that day show as overdue because the demo stops there.'),
 // 0.43 (L2) - cronologia IAAM pe zile in ambele moduri (L): barele, textul la trecerea cu mouse-ul, click pe bara = pasul ei, linia de azi
 _manA('iaam','ro','cazurile pe luni sau pe an, cu grupari suspecte evidentiate.',' Fiecare caz are barele lui pe zile: internarea, infectia si antibioticele (hasurat unde infectia si antibioticele se suprapun); trecand cu mouse-ul peste o bara vezi internarea, debutul infectiei, antibioticele si sectia, iar un click pe bara deschide cazul la pasul ei (Spitalizare, Infectie sau Tratament ATB). Linia rosie verticala este ziua de azi.'),
 _manA('iaam','en','cases by month or year, with suspected groupings highlighted.',' Each case has its bars by day: the stay, the infection and the antibiotics (hatched where the infection and the antibiotics overlap); hovering over a bar shows the stay, the infection onset, the antibiotics and the ward, and a click on a bar opens the case at its step (Hospitalisation, Infection or Antibiotic treatment). The red vertical line is today.'),
 // 0.43 (T3) - Raportul Anual cu sectiunile noi si PV-ul anual pe aceleasi functii ca trimestrialul
 _manA('rapoarte','ro','obiective (daca exista); analize grafice; insight-uri corelate; recomandari; concluzii; glosarul de abrevieri; semnaturi.',' In plus fata de capitolele de mai sus: gradul de ocupare pe sectie (pe lunile incheiate, cu sectiile peste prag ca zone cu risc), IAAM pe sectii cu germenii, pe luni, originea cu concluzia ei si focarele, autocontrolul pe sectii cu marcajul sub prag si neconformitatile recurente (in mai mult de un trimestru), deseurile doar pe codurile cu cantitati si cu dinamica lunara, primele produse biocide cu TP, planul de masuri (responsabilul si termenul le completeaza comisia) si concluziile numerotate — aceleasi sectiuni ca raportul trimestrial.'),
 _manA('rapoarte','ro',' — procesul-verbal al sedintei, cu ordinea de zi.',' Implicit e scurt: la desfasurarea sedintei doar tabelul „Sumar executiv”, cu trimitere la Raportul Anual (Anexa 2); apoi masurile pentru anul urmator, din analiza anului, cu responsabilul si termenul goale, si concluziile numerotate; nr. / data si ora raman de completat de mana. Cu '+_mUi('cu continutul integral al Raportului Anual (sectiunile 1–9 si graficele)')+' bifat, la desfasurarea sedintei intra tot continutul raportului trimestrial, pe tot anul (activitatea si ocuparea, IAAM, autocontrolul, deseurile si biocidele, antibioticele, auditurile, instruirea, comparatia cu anul anterior), plus graficele de sinteza; limita bugetara si necesarul raman de completat de mana.'),
 _manA('rapoarte','en','objectives (if any); chart analyses; correlated insights; recommendations; conclusions; abbreviation glossary; signatures.',' In addition to these chapters: bed occupancy by ward (over the completed months, with the wards above the threshold as risk areas), HAI by ward with organisms, by month, origin with its conclusion and outbreaks, quality control by ward with the below-threshold marker and recurrent non-compliances (in more than one quarter), waste only on the codes with quantities and with the monthly trend, the main biocide products with PT, the action plan (the committee fills in the responsible person and the deadline) and the numbered conclusions — the same sections as the quarterly report.'),
 _manA('rapoarte','en',' — the meeting minutes, with the agenda.',' By default it is short: the proceedings hold only the “Executive summary” table, referring to the Annual Report (Annex 2); then the measures for the next year, from the analysis of the year, with the responsible person and the deadline left empty, and the numbered conclusions; the number / date and time are left to be filled in by hand. With '+_mUi('with the full content of the Annual Report (sections 1–9 and charts)')+' ticked, the proceedings hold the whole content of the quarterly report, over the year (activity and occupancy, HAI, quality control, waste and biocides, antibiotics, audits, training, comparison with the previous year), plus the summary charts; the budget limit and requirements are left to be filled in by hand.'),
 // 1.2 (comparatia cu CPIAAM 14.27, grupul 4) - IAAM infirmate sub „Total cazuri”, concluzia Word a consumului, culorile multi-an, importul si cardul MDR
 // 1.2 (povestea pe pagini, 19.12.2026) - Audituri, Instruire, Obiective: cardurile au devenit povestea paginii
 _manF('audituri','ro','Carduri: Total audituri, Conformitate medie, Neconformitati, Sectii auditate. Verde de la 80 %, galben de la 60 %.','Sus, <strong>povestea</strong> anului: conformitatea medie fata de aceleasi luni din anul trecut (culoarea schimbarii doar de la 2 puncte), cate audituri, in cate sectii si cu cate neconformitati, cele mai slabe doua categorii (numele filtreaza lista), auditurile sub 80 % si sectiile lor, cel mai bun rezultat. Alaturi patru cifre: conformitatea medie, auditurile, neconformitatile, sectiile auditate. Verde de la 80 %, galben de la 60 %.'),
 _manF('audituri','en','Cards: Total audits, Average compliance, Non-compliances, Wards audited. Green from 80 %, yellow from 60 %.','At the top, the <strong>story</strong> of the year: average compliance compared with the same months last year (colour for a change only from 2 points), how many audits, in how many wards and with how many non-compliances, the two weakest categories (the name filters the list), the audits below 80 % and their wards, the best result. Beside it four figures: average compliance, audits, non-compliances, wards audited. Green from 80 %, yellow from 60 %.'),
 _manF('instruire','ro','Carduri: total instruiri, total participanti, sesiunile anului (minimum 2 pe an), promovati la test.','Sus, <strong>povestea</strong> anului: personalul instruit (au semnat PV-ul / personalul de instruit), sesiunile si participantii fata de aceleasi luni din anul trecut, minimul de 2 sesiuni pe an (verde cand e atins, galben doar la un an incheiat sub minim), rezultatul testului si sectiile fara nicio instruire in an. Alaturi patru cifre: personal instruit, sesiuni, participanti, promovati la test.'),
 _manF('instruire','en','Cards: total trainings, total participants, sessions this year (minimum 2 per year), passed the test.','At the top, the <strong>story</strong> of the year: staff trained (signed the training record / staff to be trained), sessions and participants compared with the same months last year, the minimum of 2 sessions per year (green when met, yellow only for a past year below the minimum), the test result and the wards without any training in the year. Beside it four figures: staff trained, sessions, participants, passed the test.'),
 _manA('obiective','ro','<h4>Statusul</h4>','<p>In modul Monitorizare, sus, <strong>povestea</strong> anului: cate obiective evaluate sunt atinse (gradul de conformitate), apoi cele neatinse, cele aproape de tinta si cele fara valoare, cate doua cu valoarea si tinta, restul „si inca N”, care aplica filtrul starii. Alaturi patru cifre: gradul de conformitate, atinse, aproape de tinta, neatinse. Fara comparatie cu anul trecut: obiectivele si tintele unui an nu sunt ale celuilalt.</p>'),
 _manA('obiective','en','<h4>Status</h4>','<p>In Monitor mode, at the top, the <strong>story</strong> of the year: how many evaluated objectives are met (the compliance level), then those not met, those close to the target and those without a value, two of each with value and target, the rest as “and N more”, which applies the status filter. Beside it four figures: compliance level, met, close to the target, not met. No comparison with last year: one year’s objectives and targets are not the other’s.</p>'),
 // 1.2 (povestea pe pagini, 19.12.2026) - cardurile au devenit povestea paginii (si in capitolul inlocuit, si in cel din manual.js: aceeasi fraza)
 // 1.2 - conventiile: comparatia doar pe lunile cu date; avertismentul la inchiderea unui dialog nesalvat
 _manA('interfata','ro','din anul trecut, nu cu anul intreg.',' Intra doar lunile care au date: daca introducerea s-a oprit in august, comparatia se opreste in august in amandoi anii, iar perioada e scrisa langa cifra.'),
 _manA('interfata','en','of last year, not the whole year.',' Only the months with data are used: if data entry stopped in August, the comparison stops in August in both years, and the period is written next to the figure.'),
 _manA('interfata','ro','Confirmarea ca inregistrarea a intrat in baza.',' Daca inchizi un dialog in care ai scris ceva si n-ai salvat (Anuleaza, X, Escape sau click in afara), aplicatia intreaba intai.'),
 _manA('interfata','en','Confirmation that the record reached the database.',' If you close a dialog with something written and not saved (Cancel, X, Escape or a click outside), the application asks first.'),
 _manF('iaam','ro','Carduri: Total cazuri, MDR, Completare medie.','Sus, <strong>povestea</strong> anului: rata IAAM la 1000 zile-pacient pe lunile cu zile-pacient introduse, fata de aceleasi luni din anul trecut, doar cele cu zile-pacient in amandoi anii (culoarea doar la o schimbare de cel putin 10 %); cate cazuri (cele infirmate nu se numara, si se spune); sectiile si infectiile cele mai frecvente (cate doua, apoi „si inca N”); cazurile cu germeni MDR, ca procent din cazurile cu germeni care pot fi MDR (un streptococ sau o candida nu pot fi, deci nu intra in numitor); fisele incomplete. Alaturi patru cifre: rata, cazurile, MDR, fisele incomplete. Numele unei sectii, „Arata-le” si cifrele MDR / fise incomplete aplica filtrul listei.'),
 _manF('iaam','en','Cards: Total cases, MDR, Average completion.','At the top, the <strong>story</strong> of the year: the HAI rate per 1000 patient-days over the months with patient-days entered, compared with the same months last year, only those with patient-days in both years (colour only for a change of at least 10 %); how many cases (ruled-out cases are not counted, and this is said); the most frequent wards and infections (two of each, then “and N more”); the cases with MDR organisms, as a percentage of the cases with organisms that can be MDR (a streptococcus or a candida cannot be, so it does not enter the denominator); the incomplete forms. Beside it four figures: the rate, the cases, MDR, the incomplete forms. A ward name, “Show them” and the MDR / incomplete-forms figures apply the list filter.'),
 _manA('consum','ro',' si analiza AI si din Generare Rapoarte.',' Raportul Word se incheie cu o concluzie scrisa din cifre, fara praguri: procentul Access si DDD la 100 de zile-pacient fata de aceeasi perioada din anul trecut si primele trei antibiotice Watch, cu partea lor din DDD-urile J01.'),
 _manA('consum','en',' and AI analysis also from Generate reports.',' The Word report ends with a conclusion written from the figures, without thresholds: the Access percentage and DDD per 100 patient-days compared with the same period of the previous year, and the three most used Watch antibiotics, with their share of J01 DDDs.'),
 _manA('multian','ro','DDD la 100 zile-pacient pe luni.',' Cu trei ani sau mai multi, fiecare an trecut are culoarea lui; anul cel mai recent ramane culoarea de baza.'),
 _manA('multian','en','DDD per 100 patient-days by month.',' With three years or more, each past year has its own colour; the most recent year keeps the base colour.'),
 _manA('antibiograma','ro','<h4>Matricea de sensibilitate</h4>','<p>Importul e butonul plin din dreapta randului de sus. Cardul „Cel putin MDR” se apasa: duce la pagina XDR (randul „Vezi alertele”).</p>'),
 _manA('antibiograma','en','<h4>The susceptibility matrix</h4>','<p>The import is the filled button on the right of the top row. The “At least MDR” card can be pressed: it opens the XDR page (the “See the alerts” line).</p>'),
 // 0.43 (T2) - raportul trimestrial pe structura PV-ului, cu cele doua comparatii si bifa „ca proces-verbal de sedinta”
 _manA('rapoarte','ro',', cu comparatia fata de trimestrul anterior (T1 fata de T4 din anul trecut).',' Si fata de acelasi trimestru al anului trecut. Fiecare sectiune are contextul, tabelele si o concluzie scrisa din cifre: activitatea si gradul de ocupare pe sectie (sectiile peste prag sunt zone cu risc), IAAM pe luni, pe sectii cu germenii, spectrul cu MDR, originea si focarele, autocontrolul pe metode, pe tipuri si pe sectii, cu neconformitatile recurente, deseurile cu dinamica lunara, biocidele cu primele produse, antibioticele, auditurile si instruirea; apoi masurile (responsabilul si termenul le completeaza comisia), concluziile numerotate si graficele. Cu '+_mUi('ca proces-verbal de sedinta (ordine de zi, participanti, semnaturi)')+' bifat, acelasi continut iese ca proces-verbal, pe scheletul PV-ului anual.'),
 _manA('rapoarte','en',', compared with the previous quarter (Q1 with last year Q4).',' And with the same quarter of the previous year. Each section has its context, tables and a conclusion written from the figures: activity and bed occupancy by ward (wards above the threshold are risk areas), HAI by month, by ward with organisms, the spectrum with MDR, origin and outbreaks, quality control by method, sample type and ward, with recurrent non-compliances, waste with the monthly trend, biocides with the main products, antibiotics, audits and training; then the measures (the committee fills in the responsible person and the deadline), the numbered conclusions and the charts. With '+_mUi('as meeting minutes (agenda, participants, signatures)')+' ticked, the same content comes out as meeting minutes, on the skeleton of the annual minutes.'),
 // 0.43 (Z1) - om-zilele totale = spitalizare continua, fara spitalizarea de zi (definitia ECDC, verbatim); suma sectiilor propusa; ocuparea pe sectie
 // (coloana de la T1, cu lunile fara om-zile in afara calculului de la Z)
 _manA('statistici','ro','Vin de la serviciul de statistica.',' Om-zilele sunt ale <strong>spitalizarii continue, fara spitalizarea de zi</strong>, cum le defineste protocolul ECDC PPS v6.1: „Include all beds that may generate (in)patient-days and admissions/discharges. Exclude beds which are exclusively used for day cases (e.g. day-care wards).” si „Exclude day cases: patients undergoing same day treatment or surgery; patients seen at outpatient department; patients in the emergency room; dialysis patients (outpatients).” Cand exista date in '+_mUi('Detalii per sectie (spital)')+', tabelul are coloana '+_mUi('Suma sectiilor')+' (suma sectiilor cu spitalizare continua), iar '+_mUi('Preia suma sectiilor')+', deasupra tabelului, o scrie in casutele lunilor unde difera (se pastreaza dupa '+_mUi('Salveaza')+'). O luna in care o sectie nu are inca om-zile arata suma cu „*” si nu se preia: ar scrie un total mai mic decat cel real; cu mouse-ul pe ea se vad sectiile care lipsesc. Om-zilele spitalizarii de zi apar separat, adunate pe an, informativ, si nu intra in total.'),
 _manA('statistici','en','They come from the statistics department.',' Patient-days are those of <strong>inpatient stays, excluding day cases</strong>, as defined by the ECDC PPS protocol v6.1: “Include all beds that may generate (in)patient-days and admissions/discharges. Exclude beds which are exclusively used for day cases (e.g. day-care wards).” and “Exclude day cases: patients undergoing same day treatment or surgery; patients seen at outpatient department; patients in the emergency room; dialysis patients (outpatients).” When there is data in '+_mUi('Details per ward (hospital)')+', the table has a '+_mUi('Ward sum')+' column (the sum of the inpatient wards), and '+_mUi('Use the ward sum')+', above the table, writes it into the boxes of the months where it differs (kept after '+_mUi('Save')+'). A month in which a ward has no patient-days yet shows its sum with “*” and is not used: it would write a total lower than the real one; hovering over it shows the missing wards. Day-hospital patient-days are shown separately, added up over the year, for information, and are not part of the total.'),
 _manA('statistici','ro','pe trimestre, anual si pe sectii (pe <strong>sectia de dobandire</strong>).',' Pe sectie si <strong>gradul de ocupare a paturilor</strong>: om-zilele sectiei / zilele-pat, pe lunile incheiate; o luna fara om-zile introduse iese din calcul si se spune („8 din 10 luni”), iar peste pragul de ocupare ridicata (implicit 85 %, din profilul tarii) apare avertismentul.'),
 _manA('statistici','en','by quarter, year and ward (the <strong>ward of acquisition</strong>).',' Per ward also the <strong>bed occupancy</strong>: the ward’s patient-days / bed-days over the completed months; a month without patient-days entered is left out, and the page says so (“8 of 10 months”), and above the high-occupancy threshold (85 % by default, from the country profile) a warning appears.'),
 // 0.37 (D) - testele de proteine in engleza: „Protein residue tests (colorimetric)” si cele trei stari (ambele editii, doar engleza;
 // textul romanesc ramane 14.19). In editia EU, ce sunt si prin ce difera de ATP si de lamelele de contact (ambele limbi).
 _manF('autocontrol','en','<h4>ATP, protein tests and UV</h4>','<h4>ATP, protein residue tests and UV</h4>'),
 _manF('autocontrol','en','<strong>Rapid protein tests</strong> (colorimetric, e.g. Pro-Check)','<strong>Protein residue tests</strong> (colorimetric swab tests)'),
 _manF('autocontrol','en','Choose the colour read on the swab: <strong>clean</strong> = compliant; <strong>caution</strong> and <strong>protein present</strong> = non-compliant.',
   function(){return 'Choose the reading on the swab. '+esc(atpProtScaleText(true))}),   // 0.42 (K1): si scara kitului (sau fraza generala), text scris de spital
 _manF('autocontrol','en','The protein test shows <strong>protein residues</strong>','The protein residue test shows <strong>protein residues</strong>'),
 _manF('autocontrol','en','“Caution” means the surface is re-cleaned and retested: it counts as non-compliant but is also shown separately (“of which caution”).',
   function(){return atpCautionNc()?'“Trace (borderline)” means the surface is re-cleaned and retested: it counts as non-compliant but is also shown separately (“of which trace”).':
     '“Trace (borderline)” means the surface is re-cleaned and retested: in this hospital it counts as compliant with a warning and is shown separately (“of which trace”).'}),
 // 0.37 (E) - editia EU cu treapta „atentie” conforma cu avertisment (setarea spitalului): textul romanesc al scarii si al „atentiei”
 _manW(_manF('autocontrol','ro','Se alege culoarea citita pe tampon: <strong>curat</strong> = conform; <strong>atentie</strong> si <strong>proteine prezente</strong> = neconform.',function(){return 'Se alege citirea de pe tampon. '+esc(atpProtScaleText(false))}),function(){return !atpCautionNc()}),
 // 0.42 (K1) - cu treapta „atentie” neconforma (implicit) textul romanesc din manual.js ramane; dupa el, scara kitului (sau fraza generala)
 _manW(_manA('autocontrol','ro','<strong>atentie</strong> si <strong>proteine prezente</strong> = neconform.',function(){return ' '+esc(atpKitScaleText(false))}),function(){return atpCautionNc()}),
 _manW(_manF('autocontrol','ro','„Atentie” inseamna ca suprafata se recurata si se retesteaza: se numara la neconforme, dar apare si separat („din care atentie”).','„Atentie” inseamna ca suprafata se recurata si se retesteaza: in acest spital se numara la conforme, cu avertisment, si apare separat („din care atentie”).'),function(){return !atpCautionNc()}),
 _manA('autocontrol','en','they are never added into one figure.',' <strong>What protein residue tests are:</strong> colorimetric swab tests for protein residues after cleaning (Clean Card PRO, Medi-Check and similar kits), semi-quantitative (a step, not a measurement). They are distinct from ATP (bioluminescence, RLU) and from contact slides / dip-slides (Hygicult TPC, E, Y&amp;F), which are <strong>microbiological</strong> samples (culture, CFU, 24-48 h) and are recorded in Microbiological samples as a sample type. The step read on the kit goes in “Kit reading” (optional, for example XX), shown in the table and in the Word report. '+atpCautionSettingText(true)),
 _manA('autocontrol','ro','nu se aduna niciodata intr-o singura cifra.',' <strong>Ce sunt testele de proteine:</strong> teste colorimetrice pe tampon pentru reziduurile de proteine dupa curatare (Clean Card PRO, Medi-Check si kituri similare), semicantitative (o treapta, nu o masuratoare). Sunt diferite de ATP (bioluminescenta, RLU) si de lamelele de contact / dip-slide (Hygicult TPC, E, Y&amp;F), care sunt probe <strong>microbiologice</strong> (cultura, UFC, 24-48 h) si se inregistreaza la Probe microbiologice, ca tip de proba. Treapta citita pe kit se scrie in „Citirea kitului” (optional, de exemplu XX) si apare in tabel si in raportul Word. '+atpCautionSettingText(false)),
 // Anul cazului in numele fisierelor (iaamCaseYear, 0.22)
 _manA('iaam','ro','Duplica, {{ico:trash-2}}Sterge.',' Fisierele Word ale cazului poarta in nume anul cazului (anul raportarii din fisa, altfel anul confirmarii sau al internarii), nu anul ales in bara de sus.'),
 _manA('iaam','en',', Duplicate, {{ico:trash-2}}Delete.',' The Word files of a case are named with the case year (the reporting year of the form, else the year of confirmation or admission), not the year selected in the top bar.'),
 // Codurile COVID-19 si avertismentul de debut (0.14, Reg. (UE) 2026/2097)
 _manA('iaam','ro','colonizare / infectie activa, negativare.',' COVID-19 are coduri proprii (COV-ASY, COV-MM, COV-SEV, din Reg. (UE) 2026/2097). La un debut in ziua 1 sau 2 a internarii fisa afiseaza regula regulamentului pentru cand infectia tine totusi de internarea curenta — un avertisment, nu o oprire a salvarii.'),
 _manA('iaam','en','colonisation / active infection, negative result.',' COVID-19 has its own codes (COV-ASY, COV-MM, COV-SEV, from Regulation (EU) 2026/2097). With onset on day 1 or 2 of the admission, the form shows the rule of the regulation for when the infection still belongs to the current stay — a warning, not a block on saving.'),
 // Cele trei trepte PDR (R1, decizia 2)
 _manF('xdr','ro','<tr><td>Suspiciune PDR</td><td>Nesensibil la toti agentii testati, cu acoperire de cel putin 90 %. Se raporteaza la DSP.</td></tr><tr><td>&#9873; PDR 2028</td><td>Marcheaza izolatele care ar fi „possibly PDR” dupa Reg. (UE) 2026/2097, aplicabil de la 1.07.2028.</td></tr>',function(){return _manPdrRows(false)}),
 _manF('xdr','en','<tr><td>Suspected PDR</td><td>Non-susceptible to all agents tested, with at least 90 % coverage. Reported to public health.</td></tr><tr><td>&#9873; PDR 2028</td><td>Marks isolates that would be “possibly PDR” under Reg. (EU) 2026/2097, applicable from 1.07.2028.</td></tr>',function(){return _manPdrRows(true)}),
 // Indicatorii EARS-Net din raportul microbiologic (micEarsNet, 0.14)
 // 1.0+ J4 (W2, W4) - lista cazurilor IAAM (pastilele Completare / MDR, luna o data pe serie, „Editeaza” cu text) si bara de jos a formularului;
 // textele sunt aceleasi in capitolul din manual.js (fisa nationala) si in cel inlocuit (fisa ECDC), deci o intrare le prinde pe amandoua
 _manF('iaam','ro','Filtre: cautare, sectie, luna (prinde si cazurile a caror internare se suprapune cu luna), MDR, completare.',
  'Filtre: cautare, sectie, luna (prinde si cazurile a caror internare se suprapune cu luna); sub ele, doua grupuri de pastile, <strong>Completare</strong> (Toate / Complete / Incomplete) si <strong>MDR</strong> (Toate / Doar MDR / Non-MDR), fiecare cu numarul de cazuri pe care il lasa in lista impreuna cu celelalte filtre. Luna se scrie o data, pe primul caz al fiecarei luni.'),
 _manF('iaam','en','Filters: search, ward, month (also matches cases whose stay overlaps the month), MDR, completion.',
  'Filters: search, ward, month (also matches cases whose stay overlaps the month); below them, two groups of pills, <strong>Completion</strong> (All / Complete / Incomplete) and <strong>MDR</strong> (All / MDR only / Non-MDR), each with the number of cases it leaves in the list together with the other filters. The month is written once, on the first case of each month.'),
 // 1.2 (paginile incarcate) - pe rand: „Editeaza” si meniul „Mai mult” (fisa, ancheta, dublarea, stergerea, cu nume); lista pe pagini de 50
 _manF('iaam','ro','Pe fiecare rand: &#9998; Editeaza, ','Pe fiecare rand: '+_mUi('Editeaza')+' si meniul '+_mUi('Mai mult')+', cu '),
 _manF('iaam','en','Per row: &#9998; Edit, ','Per row: '+_mUi('Edit')+' and the '+_mUi('More')+' menu, with '),
 _manA('iaam','ro','Badge-ul de completare e verde doar la 100 %, galben intre 40 si 99 %, rosu sub 40 %.',' Lista are cate 50 de cazuri pe pagina, cu butoanele de pagina deasupra si dedesubt.'),
 _manA('iaam','en','The completion badge is green only at 100 %, yellow from 40 to 99 %, red below 40 %.',' The list shows 50 cases per page, with the page buttons above and below it.'),
 _manA('iaam','ro','<h4>Cei 10 pasi ai fisei</h4>','<p>In stanga, fiecare pas are starea lui: cerc plin cu bifa = complet, jumatate = partial, cerc gol = necompletat; pasii fara camp obligatoriu au „optional”. Jos: '+_mUi('Inapoi')+' si '+_mUi('Urmatorul')+' cu numele pasului si '+_mUi('Salveaza si inchide')+', care salveaza fisa intreaga de la orice pas si inchide fereastra.</p>'),
 _manA('iaam','en','<h4>The 10 steps</h4>','<p>On the left, each step shows its state: a full circle with a tick = complete, half = partial, an empty circle = not filled in; steps without a required field are marked “optional”. At the bottom: '+_mUi('Previous')+' and '+_mUi('Next')+' with the name of the step, and '+_mUi('Save and close')+', which saves the whole form from any step and closes the window.</p>'),
 // Auditurile fara date (0.34, punctul 57, D10): cele 12 categorii obisnuite, restul pliate
 // 1.2 (pagini incarcate) - cardurile sub butonul „Audit nou”, lista sub filtre
 _manA('audituri','ro','Formularul se deschide pe pagina, nu intr-o fereastra.',' Cat timp anul nu are niciun audit, se vad cele 12 categorii obisnuite (igiena mainilor, dotarea punctelor de igiena, curatenie, sterilizare, precautii de izolare, EPP, siguranta injectiilor, deseuri, circuitul lenjeriei, HII CVC, HII sonda urinara, rotatia biocidelor); restul sunt sub „+N alte categorii”. Dupa primul audit, cardurile de categorie stau sub butonul '+_mUi('Audit nou')+' (un click le deschide), iar lista auditurilor sta imediat sub filtrele pe categorie, care arata numarul de audituri. In caseta, categoriile cu audituri stau primele, iar celelalte se pliaza.'),
 _manA('audituri','en','The form opens on the page, not in a window.',' While the year has no audit, the 12 usual categories are shown (hand hygiene, hand hygiene stations, cleaning, sterilisation, isolation precautions, PPE, injection safety, waste, linen circuit, HII CVC, HII urinary catheter, biocide rotation); the rest are under “+N other categories”. After the first audit, the category cards sit under the '+_mUi('New audit')+' button (one click opens them), and the list of audits sits right under the category filters, which show the number of audits. In the box, the categories with audits come first and the others fold away.'),
 // Panoul „Primii pasi” (0.34, punctul 55) inlocuieste „Cum incepi”: pasul 4 dupa editie (profilul de tara sau sabloanele din Calendar)
 _manA('micro','ro','<li>Multirezistenta MDR / XDR / PDR — acelasi motor ca pagina Alerte XDR.</li>','<li><strong>Indicatorii de rezistenta EARS-Net</strong> (Reg. (UE) 2026/2097, anexa II, 4.1.1): pe primul izolat din fiecare specie la fiecare pacient, separat pentru izolatele invazive (sange, LCR) si pentru toate produsele, cu % R si % R+I. Vin din antibiograma, doar din loturile cu S/I/R complet, nu din eticheta laboratorului.</li>'),
 _manA('micro','en','<li>MDR / XDR / PDR — the same engine as the XDR alerts page.</li>','<li><strong>EARS-Net resistance indicators</strong> (Regulation (EU) 2026/2097, Annex II, 4.1.1): on the first isolate of each species per patient, separately for invasive isolates (blood, CSF) and for all specimens, with % R and % R+I. They come from the antibiogram, only from batches with complete S/I/R, not from the laboratory label.</li>'),
 // Poarta DTR (Kadri 2018, nota d; R5 punctul 0b) si agentii dupa specie (notele b, c, e; 0.24)
 _manA('micro','ro','Spune mai mult clinicianului decat XDR, care pe panelurile obisnuite ramane adesea „posibil”.',' Se evalueaza doar cand s-au testat cel putin un carbapenem, o cefalosporina cu spectru extins si o fluorochinolona (piperacilina-tazobactam sau aztreonamul singure nu ajung). Studiul a validat definitia pe E. coli, Klebsiella, Enterobacter, P. aeruginosa si A. baumannii; la celelalte gram-negative aplicatia o extinde. Agentii se aleg dupa specie, ca in notele studiului: ertapenemul conteaza doar la Enterobacterales; ceftriaxona, cefotaxima si moxifloxacina nu se aplica la Pseudomonas; ampicilina-sulbactam e agent de prima linie doar la Acinetobacter, unde aztreonamul nu se aplica.'),
 _manA('micro','en','It tells the clinician more than XDR, which on usual panels often stays “possible”.',' It is assessed only when at least one carbapenem, one extended-spectrum cephalosporin and one fluoroquinolone were tested (piperacillin-tazobactam or aztreonam alone are not enough). The study validated the definition on E. coli, Klebsiella, Enterobacter, P. aeruginosa and A. baumannii; for the other gram-negatives the application extends it. The agents depend on the species, as in the notes of the study: ertapenem counts only for Enterobacterales; ceftriaxone, cefotaxime and moxifloxacin do not apply to Pseudomonas; ampicillin-sulbactam is a first-line agent only for Acinetobacter, where aztreonam does not apply.'),
 // Initialele din coloana „Nume pacient” (R4, LAB_HDR_NUME)
 _manA('antibiograma','ro','<strong>Din buletin se pastreaza doar initialele, data nasterii si sexul.</strong>',' La importul automat al unui tabel, initialele se iau dintr-o coloana cu antetul exact „Nume pacient”; numele intreg se citeste doar in memorie si nu se salveaza.'),
 _manA('antibiograma','en','<strong>Only initials, date of birth and sex are kept from the report.</strong>',' In the automatic import of a table, the initials come from a column headed exactly “Patient name”; the full name is read only in memory and not saved.'),
 // 1.0 G2-a (K1, K1b) - datele din fisier: ordinea luna/zi opreste importul, o data imposibila nu se salveaza, celulele de data Excel dupa valoare
 _manA('antibiograma','ro','Altfel ai avea „480 izolate importate” si o matrice goala.',' Tot asa, importul se opreste cand coloana de data e scrisa luna/zi (o valoare ca 12/31/2026): citita zi/luna, la celelalte date ziua si luna s-ar inversa. O data imposibila (30.02, luna 13) nu se salveaza: izolatul intra fara data, iar mesajul de la sfarsit il numara. Celulele de tip data din Excel se citesc dupa valoarea lor, oricare ar fi formatul afisat.'),
 _manA('antibiograma','en','Otherwise you would get “480 isolates imported” and an empty matrix.',' Likewise, the import stops when the date column is written month/day (a value such as 12/31/2026): read as day/month, the day and month of the other dates would be swapped. An impossible date (30.02, month 13) is not saved: the isolate goes in without a date, and the message at the end counts it. Excel date cells are read by their value, whatever format they display.'),
 // Markerii din tabelul PPS II.6 (R5 punctul 0a; 0.31 punctul 1: randurile protocolului)
 _manA('pps','ro','tabelele ECDC II.1, II.3, II.6, III.1, III.2, factorii de risc si concluziile.',' Tabelul II.6 are randurile protocolului ECDC PPS v6.1: MRSA si VRSA (S. aureus), VRE (enterococi), 3GC-NS si CAR-NS la Enterobacterales, CAR-NS la P. aeruginosa si la Acinetobacter. MRSA, VRSA si VRE numara rezultatele R; 3GC-NS si CAR-NS numara rezultatele R sau I, din izolatele cu markerul raportat.'),
 _manA('pps','en','ECDC tables II.1, II.3, II.6, III.1, III.2, risk factors and conclusions.',' Table II.6 has the rows of the ECDC PPS protocol v6.1: MRSA and VRSA (S. aureus), VRE (enterococci), C3G-NS and CAR-NS in Enterobacterales, CAR-NS in P. aeruginosa and in Acinetobacter. MRSA, VRSA and VRE count R results; C3G-NS and CAR-NS count R or I results, among the isolates with the marker reported.'),
 // Etichetele citate cu alt text decat cel de pe ecran (verificarea din dev-tools/eu-tools/man_labels.js, pasul 5). In romana,
 // butonul din Statistici a fost redenumit la 0.9 (stergerile in masa cu eticheta intreaga); in engleza, interfata noastra are
 // traducerea ei de la 0.2, nu pe cea din CPIAAM. Unde capitolul e inlocuit in editia EU, corectura e doar pentru editia RO.
 _manLbl('statistici','ro','Sterge tot anul',function(){return 'Sterge toate datele statistice din '+A.year}),
 _manLbl('statistici','en','Delete whole year',function(){return 'Delete all statistics for '+A.year}),
 _manLbl('instalare','en','{{ico:upload}}Install the application','{{ico:upload}}Install the app on this computer'),
 _manLbl('setup','en','{{ico:folder}}Skip wizard — Load saved data','{{ico:folder}}Skip setup — Load saved data'),
 _manLbl('interfata','en','Mark as read','Mark all read'),
 // 1.0 G0-e: butonul se numeste acum „Customise dashboard”, ca in manual.js; corectura etichetei nu mai e nevoie
 _manLbl('autocontrol','en','{{ico:microscope}}Microbiological samples','{{ico:microscope}}Microbiological Samples'),
 _manLbl('autocontrol','en','+ Add sample','+ Add Sample'),
 _manLbl('consum','en','+ Add consumption','+ Add Consumption'),
 _manLbl('consum','en','Import data','Import Data'),
 _manLbl('antibiograma','en','Not correct — map manually','Not right — map manually'),
 _manLbl('xdr','en','Export public health register (Excel)',function(){return 'Export the '+cpv('authorities.publicHealthDir')+' register (Excel)'}),
 _manLbl('xdr','en','Export request (Excel)','Export the request (Excel)'),
 _manLbl('audituri','en','Hand hygiene compliance report','Hand Hygiene Compliance Report'),
 _manLbl('obiective','en','{{ico:file-text}}Export Word report','{{ico:file-text}}Export Word Report'),
 _manLbl('instruire','en','+ New training','+ New Training'),
 _manLbl('documente','en','+ Add document','+ Add Document'),
 _manLbl('rapoarte','en','{{ico:sparkles}}Word + AI analysis','{{ico:sparkles}}Word + AI Analysis'),
 _manLbl('rapoarte','en','Annual minutes','Annual Minutes'),
 _manLbl('rapoarte','en','HAI electronic register (Excel)','HAI Electronic Registry (Excel)'),
 _manLbl('rapoarte','en','Tick all','Check all'),
 _manLbl('rapoarte','en','Save as default','Also save as default'),
 _manLbl('sync','en','Create new sync file','Create a new sync file'),
 _manLbl('sync','en','Reconnect to existing file','Reconnect to the existing file'),
 _manLbl('ajutor','en','{{ico:search}}Run diagnostic','{{ico:search}}Run Diagnostic'),
 _manLbl('aes','en','Monthly list for public health','Monthly list for the authority',function(){return !MAN_IF.euAes()}),
 // Nota „ce pleaca la AI” (aiDataNote) si cheia (aiKeyWhere): din 14.14 sunt in manual.js insusi (0.37: scoase de aici)
 // 0.25 (5) - previzualizarea AI si sectiile sub cod: din 14.14 in manual.js (0.37: scoase de aici)
 // 0.26 (2) - cardul „Protectia datelor” din Configurare → Spital: paragraful e in manual.js din 14.14, cu implicitul scris („bifata”); aici
 // implicitul vine din profilul de tara (_dpDefault: profilul completat, apoi COUNTRY.dataProtection; editia EU: nebifata). In editia RO iese textul 14.19.
 _manF('config','ro','(implicit bifata) si '+_mUi('Înregistrăm statusul vaccinal HVB la expuneri')+' (implicit bifata).',function(){var on=function(k){return _dpDefault(k)?'bifata':'nebifata'};
  return '(implicit '+on('useFoNumber')+') si '+_mUi('Înregistrăm statusul vaccinal HVB la expuneri')+' (implicit '+on('recordHbvStatus')+').'}),
 _manF('config','en','(default: ticked) and '+_mUi('We record the HBV vaccination status at exposures')+' (default: ticked).',function(){var on=function(k){return _dpDefault(k)?'ticked':'not ticked'};
  return '(default: '+on('useFoNumber')+') and '+_mUi('We record the HBV vaccination status at exposures')+' (default: '+on('recordHbvStatus')+').'}),
 // 0.28 - Configurare → Tara (profilul de tara) si pragul de focar al spitalului, doar in editia care foloseste profilul
 // 1.2 (PLAN_TEME) - fila „Date & Backup” e despartita in doua (userul, 15.12.2026: numele se confunda cu „Introducere date”):
 // „Fisiere si backup” (sincronizarea, backup-ul, atasamentele, stergerea, setup-ul) si „Preferinte” (cardul Aspect, formatul datei si limba)
 _manLbl('config','ro','{{ico:save}}Date &amp; Backup','{{ico:save}}Fisiere si backup'),
 _manLbl('config','en','{{ico:save}}Data &amp; Backup','{{ico:save}}Files &amp; Backup'),
 _manF('config','ro','{{ico:sparkles}}AI</span>.','{{ico:sparkles}}AI</span>, <span class="man-ui">{{ico:palette}}Preferinte</span>.'),
 _manF('config','en','{{ico:sparkles}}AI</span>.','{{ico:sparkles}}AI</span>, <span class="man-ui">{{ico:palette}}Preferences</span>.'),
 _manF('config','ro','Patru file: ','Sase file (Tara e descrisa mai jos): '),
 _manF('config','ro','<h4>Date &amp; Backup</h4><ul><li>Formatul datei si limba.</li>','<h4>Fisiere si backup</h4><ul>'),
 _manF('config','en','<h4>Data &amp; Backup</h4><ul><li>Date format and language.</li>','<h4>Files &amp; Backup</h4><ul>'),
 _manA('config','ro','Fiecare furnizor are pasii pentru obtinerea cheii.</p>','<h4>Preferinte</h4><ul><li>Cardul <strong>Aspect</strong>: tema de culori (9 teme, de la Bleumarin la Contrast), meniul (alb, nuantat sau colorat) si modul (Deschis sau Inchis). Se aplica pe loc si raman ale acestui calculator: fiecare coleg isi alege culorile lui. Culorile care arata starea (rosu, galben, verde), graficele si documentele Word sunt aceleasi in toate temele.</li><li>Formatul datei si limba.</li></ul>'),
 _manA('config','en','Each provider has the steps to get a key.</p>','<h4>Preferences</h4><ul><li>The <strong>Appearance</strong> card: the colour theme (nine, from Navy to High contrast), the menu (white, tinted or coloured) and the mode (Light or Dark). They apply at once and stay with this computer: each colleague chooses their own colours. The colours that show a state (red, amber, green), the charts and the Word documents are the same in every theme.</li><li>Date format and language.</li></ul>'),
 _manF('instalare','ro','Configurare &rarr; Date &amp; Backup','Configurare &rarr; Fisiere si backup'),
 _manF('instalare','en','Settings &rarr; Data &amp; Backup','Settings &rarr; Files &amp; Backup'),
 _manF('setup','ro','Configurare &rarr; Date &amp; Backup','Configurare &rarr; Fisiere si backup'),
 _manF('setup','en','Settings &rarr; Data &amp; Backup','Settings &rarr; Files &amp; Backup'),
 _manF('biocide','ro','Configurare &rarr; Date &amp; Backup','Configurare &rarr; Fisiere si backup'),
 _manF('biocide','en','Settings &rarr; Data &amp; Backup','Settings &rarr; Files &amp; Backup'),
 _manA('config','ro',null,function(){return '<h4>Tara (profilul de tara)</h4><p>Tabul <strong>Tara</strong> tine profilul de tara: autoritatile si actele citate in pagini si in documente, raportarile nationale, valorile de referinta (rapoartele Word si liniile „Referinta” de sub cardurile PPS, din raportul microbiologic si din Word-ul igienei mainilor), abrevierile din glosar si implicitele (numarul foii de observatie, statusul vaccinal HVB, moneda, pragul de focar, regula de raportare a XDR la un singur caz, fraza cu reperele nationale pentru asistentul AI). Fiecare camp spune unde apare; un camp gol pastreaza valoarea editiei, scrisa cu gri. Valorile se scriu in engleza, cu actele citate cum sunt publicate oficial, si apar exact cum sunt scrise in ambele limbi ale interfetei.</p><ul><li>'+_mUi('Salveaza')+' verifica tot profilul (o greseala opreste salvarea si e aratata in card), il aplica pe toate calculatoarele care folosesc acelasi fisier de sincronizare (castiga profilul cel mai nou) si transforma raportarile nationale in termene repetitive in Calendar; un rand scos din profil isi sterge termenele viitoare nefinalizate, iar o raportare a spitalului cu aceeasi denumire ramane a spitalului.</li><li>'+_mUi('Exporta fisier')+' scrie profilul salvat intr-un fisier; '+_mUi('Importa fisier')+' il citeste in card, de verificat si salvat (un fisier cu o singura greseala se refuza intreg).</li><li>'+_mUi('Scoate profilul')+' readuce valorile editiei, pe toate calculatoarele.</li></ul><p>Pragul de focar al spitalului, daca e altul decat al tarii (acum '+focCountryMin()+' cazuri), se pune in <strong>Informatii Spital</strong>; gol = pragul tarii.</p>'}),
 _manA('config','en',null,function(){return '<h4>Country (the country profile)</h4><p>The <strong>Country</strong> tab holds the country profile: the authorities and legal acts cited on the pages and in the documents, the national reports, the reference values (the Word reports and the “Reference” lines under the PPS cards, in the microbiology report and in the hand hygiene Word reports), the glossary abbreviations and the defaults (medical record number, HBV vaccination status, currency, outbreak threshold, the XDR single-case reporting rule, the sentence with the national benchmarks for the AI assistant). Each field says where it appears; an empty field keeps the value of the edition, shown in grey. The values are written in English, with legal acts cited as officially published, and appear exactly as written in both languages of the interface.</p><ul><li>'+_mUi('Save')+' checks the whole profile (an error stops the save and is shown in the card), applies it on every computer that uses the same synchronisation file (the newest profile wins) and turns the national reports into recurring deadlines in the Calendar; a row removed from the profile deletes its future unfinished deadlines, and a hospital report with the same name stays the hospital’s.</li><li>'+_mUi('Export file')+' writes the saved profile to a file; '+_mUi('Import file')+' reads one into the card, to be checked and saved (a file with a single error is refused whole).</li><li>'+_mUi('Remove profile')+' brings back the values of the edition, on every computer.</li></ul><p>The hospital outbreak threshold, if it differs from the country one (now '+focCountryMin()+' cases), is set in <strong>Hospital Information</strong>; empty = the country threshold.</p>'}),
 // 0.40 (M5, D7) - trecerea de la aplicatia romaneasca: doar cu profilul unei tari care lucra in ea (migManOn, ajutor.js); pasii si ce nu
 // trece stau pe pagina „Securitate si date”, sectiunea 10, scrisi din aceleasi functii
 _manW(_manA('instalare','ro',null,function(){return '<h4>Trecerea de la '+MIG_FROM.name+'</h4><p>Un spital care lucreaza in '+MIG_FROM.name+' trece pe aceasta aplicatie intr-o zi aleasa: backup complet in '+MIG_FROM.name+' (cu folderul de atasamente conectat), de atunci '+MIG_FROM.name+' nu mai inregistreaza nimic, backup-ul se incarca aici (la prima pornire, „Sari peste wizard — Incarca datele salvate”), apoi profilul tarii (Configurare &rarr; Tara) si un fisier de sincronizare nou, la care se leaga celelalte calculatoare. Cele doua aplicatii nu scriu niciodata in acelasi fisier. Pasii, si ce nu trece cu backup-ul (cheia AI, legatura cu fisierele, copiile automate, aplicatia instalata, alegerile fiecarui calculator), sunt pe pagina <strong>Securitate si date</strong>, sectiunea 10.</p>'}),function(){return migManOn()}),
 _manW(_manA('instalare','en',null,function(){return '<h4>Moving from '+MIG_FROM.name+'</h4><p>A hospital that works in '+MIG_FROM.name+' moves to this application on a chosen day: a full backup in '+MIG_FROM.name+' (with the attachments folder connected), from then on '+MIG_FROM.name+' records nothing, the backup is loaded here (at the first start, “Skip setup — Load saved data”), then the country profile (Settings &rarr; Country) and a new synchronisation file, to which the other computers connect. The two applications never write to the same file. The steps, and what does not move with the backup (the AI key, the links to the files, the automatic copies, the installed application, the choices of each computer), are on the <strong>Security and data</strong> page, section 10.</p>'}),function(){return migManOn()}),
 // 0.40 (M2) - sectiunea Metode a profilului (profile.js): regulile de metoda alese de profil
 _manA('config','ro',null,function(){return '<p>Sectiunea <strong>Metode</strong> alege, pentru fisa de caz IAAM, incadrarea cazurilor ICD, expunerile accidentale, ghidul de biocide, notele la codurile de deseuri si data nasterii si sexul din numarul national la importul de laborator, intre implicitul european si o metodologie nationala scrisa in aplicatie (azi, a Romaniei). O metoda nationala cere completate in profil campurile pe care le citeaza documentele ei (autoritatea, actul); altfel profilul nu se salveaza, iar mesajul numeste campul.</p>'}),
 _manA('config','en',null,function(){return '<p>The <strong>Methods</strong> section chooses, for each of these, between the European default and a national methodology written into the application (today, Romania’s): the HAI case form; the CDI case classification; accidental exposures; the biocide guide; the notes on the waste codes; and, at the laboratory import, whether the date of birth and sex are read from the national identification number. A national method needs the fields its documents cite (the authority, the legal act) filled in the profile; otherwise the profile is not saved, and the message names the field.</p>'}),
 // 0.35 (B6) - regula „la un singur caz” pentru XDR confirmat si suspiciunea de PDR vine din profilul de tara (xdrSingleCase, xdr.js)
 _manF('xdr','ro','XDR confirmat, suspiciunea de PDR si orice <em>Candida (Candidozyma) auris</em>, chiar un singur caz.',function(){return xdrSingleCase()
   ?'XDR confirmat, suspiciunea de PDR si orice <em>Candida (Candidozyma) auris</em>, chiar un singur caz, conform profilului de tara.'
   :'orice <em>Candida (Candidozyma) auris</em>, chiar un singur caz; XDR confirmat si suspiciunea de PDR se raporteaza ca focar (profilul de tara nu cere un singur caz).'}),
 _manF('xdr','en','confirmed XDR, suspected PDR and any <em>Candida (Candidozyma) auris</em>, even a single case.',function(){return xdrSingleCase()
   ?'confirmed XDR, suspected PDR and any <em>Candida (Candidozyma) auris</em>, even a single case, as required by the country profile.'
   :'any <em>Candida (Candidozyma) auris</em>, even a single case; confirmed XDR and suspected PDR are reported as an outbreak (the country profile does not require a single case).'}),
 // 0.29 - sincronizarea: setarile spitalului „cel mai nou castiga” (0.29, 1) si rescrierea fisierului doar cand e nevoie (0.29, 3). Doar
 // in editia cu profil (EU): editia RO ramane textul 14.13 pana preia proiectul RO reparatiile (semnalarea din 10.10, a doua — punctele
 // 2-5; punctul 1, setarile, nu e in ea), iar captura RO trebuie sa ramana identica.
 // G0 (13.12.2026) - ultima fraza din ambele intrari: fisierul spune ce aplicatie l-a scris, fisierul altei aplicatii se refuza (sync.js, _syncRefuseCheck)
 _manA('sync','ro','Pe fiecare inregistrare castiga versiunea cea mai noua.',' Setarile spitalului urmeaza aceeasi regula (o setare golita se goleste si pe celelalte calculatoare); ce tine fiecare calculator pentru el (utilizatorul, limba, modul de afisare, setarile AI, perioada si cardurile dashboard-ului, legatura cu fisierul) nu se ia din fisier. Dupa ce citeste fisierul, un calculator il rescrie doar daca are ceva ce lipseste din el. Fisierul spune ce aplicatie l-a scris; un fisier scris de alta aplicatie nu se citeste si nu se scrie: legatura se scoate, iar datele acelei aplicatii se aduc prin backup (pagina Securitate si date).'),
 _manA('sync','en','Per record, the newest version wins.',' The hospital settings follow the same rule (a cleared setting is cleared on the other computers too); what each computer keeps for itself (user, language, display mode, AI settings, dashboard period and cards, the link to the file) is not taken from the file. After reading the file, a computer rewrites it only if it has something the file lacks. The file says which application wrote it; a file written by another application is neither read nor written: the computer disconnects from it, and the data of that application is brought over with a backup (Security and data page).'),
 // 0.26 (3) - numarul FO dupa bifa din cardul „Protectia datelor”: cu bifa oprita fisa, focarele, avizarile si documentele nu-l mai au,
 // deci manualul nu-l mai numeste; cu bifa pornita spune unde se opreste. Se aplica si peste capitolul IAAM al editiei EU (aceeasi fraza).
 _manW(_manF('iaam','ro','nr. inregistrare, nr. FO, medic','nr. inregistrare, medic'),function(){return !dpUseFo()}),
 _manW(_manF('iaam','en','register no., record no., physician','register no., physician'),function(){return !dpUseFo()}),
 // 0.37: in capitolul IAAM din manual.js (14.14) fraza e scrisa; capitolul ECDC al editiei EU o primeste de aici, cu bifa pornita, iar cu
 // bifa oprita iese din capitolul manual.js
 // Exportul HelicsWin cu mai multe studii si arhiva .zip (0.37, C16)
 _manA('pps','ro','si alegi fisierul.',' Merge si arhiva .zip a exportului. Daca fisierul are mai multe studii, aplicatia le arata cu perioada si numarul de pacienti si importa doar studiul ales (anul importului e anul lui).'),
 _manA('pps','en','and choose the file.',' The .zip archive of the export works too. If the file holds several studies, the application lists them with their period and number of patients and imports only the one you choose (the import year is its year).'),
 _manW(_manA('iaam','ro','internari in ultimele 6 luni.',' Numarul FO (si la contacti) se poate scoate din Configurare &rarr; Spital &rarr; Protectia datelor.'),function(){return dpUseFo()&&MAN_IF.ecdcForm()}),
 _manW(_manA('iaam','en','admissions in the last 6 months.',' The record number (also for contacts) can be removed in Settings &rarr; Hospital &rarr; Data protection.'),function(){return dpUseFo()&&MAN_IF.ecdcForm()}),
 _manW(_manF('iaam','ro',' Numarul FO (si la contacti) se poate scoate din Configurare &rarr; Spital &rarr; Protectia datelor.',''),function(){return !dpUseFo()&&!MAN_IF.ecdcForm()}),
 _manW(_manF('iaam','en',' The record number (also for contacts) can be removed in Settings &rarr; Hospital &rarr; Data protection.',''),function(){return !dpUseFo()&&!MAN_IF.ecdcForm()}),
 _manW(_manF('consum','ro','(data, nr. FO, sectia,','(data, sectia,'),function(){return !dpUseFo()}),
 _manW(_manF('consum','en','(date, record no., ward,','(date, ward,'),function(){return !dpUseFo()}),
 // 0.26 (4) - statusul vaccinal HVB dupa bifa din cardul „Protectia datelor”: cu bifa oprita formularul expunerii, constatarile si
 // tabelul din „Date personale” nu-l mai au. Pasii si constatarile sunt aceleasi fraze si in capitolul AES al editiei EU; fraza din
 // casuta „De ce” difera, deci in capitolul EU o scrie corpul capitolului (MAN_NO_HBV), aici doar peste manual.js.
 _manW(_manF('aes','ro',', statusul vaccinal HVB si datele schemei postexpunere, locul',', locul'),function(){return !dpHbv()}),
 _manW(_manF('aes','en',', HBV vaccination status and post-exposure schedule dates, place',', place'),function(){return !dpHbv()}),
 _manW(_manF('aes','ro',', personal neprotejat HVB, scheme nefinalizate, expuneri repetate',', expuneri repetate'),function(){return !dpHbv()}),
 _manW(_manF('aes','en',', staff not protected against HBV, unfinished schedules, repeated',', repeated'),function(){return !dpHbv()}),
 _manW(_manF('aes','ro','<strong>Statusul vaccinal HVB</strong> e singura data de sanatate individuala despre un angajat, legata doar de cod, pentru ca ordinul cere CPIAAM sa urmareasca finalizarea schemei.',function(){return MAN_NO_HBV.ro}),function(){return !dpHbv()&&!MAN_IF.euAes()}),
 _manW(_manF('aes','en','<strong>Hepatitis B vaccination status</strong> is the only individual health data item about an employee, tied only to the code, because the order asks the team to follow the completion of the schedule.',function(){return MAN_NO_HBV.en}),function(){return !dpHbv()&&!MAN_IF.euAes()}),
 _manW(_manF('gdpr','ro','Statusul vaccinal HVB e singura data de sanatate individuala.','Nicio data de sanatate.'),function(){return !dpHbv()}),
 _manW(_manF('gdpr','en','HBV vaccination status is the only individual health data item.','No health data.'),function(){return !dpHbv()}),
 // 0.26 (5) - pagina „Securitate si date” si „Scrie autorului”: din 14.14 in manual.js (0.37: scoase de aici)
 // 0.30 - bibliotecile sunt in fisier, deci fisierul descarcat merge si fara internet; verificarea automata a versiunii se poate opri pe
 // calculator (pagina Securitate, sectiunea 4). Doar in editia cu profil: editia RO ramane textul 14.13 pana preia CPIAAM bibliotecile
 // (semnalarea din 10.10, a treia, fara patch), iar captura RO trebuie sa ramana identica.
 _manA('instalare','ro','nu are memoria offline a variantei instalate.',' Bibliotecile sunt in fisier, deci se deschide si fara internet; reteaua trebuie doar pentru verificarea versiunii, actualizare si analiza AI. Verificarea automata a versiunii la pornire se poate opri pe fiecare calculator, din pagina Securitate si date (sectiunea 4); '+_mUi('{{ico:refresh-cw}}Verifica update-uri')+' din Despre merge oricum.'),
 _manA('instalare','en','and has no offline cache.',' The libraries are inside the file, so it also opens without internet; the network is needed only for the version check, the update and the AI analysis. The automatic version check at start-up can be turned off on each computer, on the Security and data page (section 4); '+_mUi('{{ico:refresh-cw}}Check for updates')+' in About works either way.'),
 // 0.33 (punctul 48, D6): „expira in <= 7 zile” e chihlimbar, ca in Calendar (0.32); rosu ramane doar pentru expirat. In ambele editii.
 _manF('documente','ro','Urgent / Expirat</td><td>In cel mult 7 zile; dupa expirare apare „Expirat (N zile)”','Expirat</td><td>Dupa data de expirare apare „Expirat (N zile)”'),
 _manF('documente','ro','Expira curand</td><td>In cel mult 30 de zile','Expira curand</td><td>In cel mult 30 de zile (si in ultimele 7)'),
 _manF('documente','en','Urgent / Expired</td><td>Within 7 days; after expiry “Expired (N days)”','Expired</td><td>After the expiry date: “Expired (N days)”'),
 _manF('documente','en','Expiring soon</td><td>Within 30 days','Expiring soon</td><td>Within 30 days (including the last 7)'),
 // 1.0 G0-e (M-A..M-D, lectura lui Fable a manualului englezesc) - corecturi pe textul din manual.js (copia CPIAAM), la sfarsitul listei,
 // ca sa se aplice dupa adaugirile ancorate mai sus (o ancora pe acelasi text ramane valabila)
 _manF('config','en','Four tabs: ','Six tabs (Country is described below): '),
 _manF('ritm','en','Every rate — HAI, C. difficile, exposures, DDD, waste per patient-day, device rates — is divided by them.','Every rate — HAI, C. difficile, exposures, DDD, waste — is divided by them; the device rates are divided by the device-days.'),
 _manF('ritm','en','C. difficile unit sheet','C. difficile hospital summary'),
 _manF('multian','en','“2026 (Jan–Oct)”','“2026 (Jan–Sep)”'),
 _manF('xdr','en','Non-susceptible in all categories but at most two.','Non-susceptible to at least one agent in all but two or fewer categories.'),
 _manF('xdr','en','Intrinsic resistances of the species (EUCAST v1.2) are not counted.','Intrinsic resistance of the species (EUCAST Expected Resistant Phenotypes v1.2) is not counted.'),
 _manF('ajutor','en','written from the code of the version and from the hospital settings','generated from this version of the application and from the hospital settings'),
 _manF('ajutor','en','opens your e-mail program','opens your email program'),
 _manF('audituri','en','IPCAF, the 7 HII grids and more. Plus the hospital own grids.','IPCAF, the 7 High Impact Interventions (HII) grids and more. Plus the hospital’s own grids.'),
 // 1.0+ J2b (refacerea vizuala, W1) - lista pe pagina Biocide: grupata pe tip, filtrele rapide pe tip in locul listei derulante, „+ Miscare”
 // pe randul produsului, banda avizelor; cardul nu mai e colorat dupa tip (doar eticheta). Inlocuieste cele doua corecturi G0-e (M-C 14).
 _manF('biocide','ro','Fiecare produs are cardul lui, colorat dupa clasa TP, cu „Balanta detaliata” si miscarile lunare. Filtre: cautare, tip miscare, TP, luna.',
  'Produsele sunt grupate pe tipul de produs (TP), fiecare grup cu numarul lui de produse. Fiecare produs are cardul lui, cu eticheta tipului, „Balanta detaliata” si miscarile lunare; '+_mUi('+ Miscare')+' de pe randul produsului deschide o inregistrare noua pentru el. Filtre: cautare, tip miscare, luna; sub ele, cate un filtru rapid pe fiecare tip, cu numarul de produse.'),
 _manF('biocide','en','Each product has its own card, coloured by TP class, with the detailed balance and monthly movements. Filters: search, movement type, TP, month.',
  'Products are grouped by product type (PT), each group with its number of products. Each product has its own card, with the product-type label, the detailed balance and monthly movements; '+_mUi('+ Movement')+' on the product row opens a new entry for that product. Filters: search, movement type, month; below them, one quick filter per product type, with the number of products.'),
 _manA('biocide','ro','Cele expirate sau care expira in 30 de zile apar in clopotel si pe Dashboard.',' Si in banda de deasupra filtrelor, unde '+_mUi('Arata doar acestea')+' lasa in lista doar acele produse, iar pe randul produsului, si cand cardul e inchis, „Aviz expirat” sau „Aviz expira curand”.'),
 _manA('biocide','en','Expired ones, or those expiring within 30 days, appear in the bell and on the Dashboard.',' And in the band above the filters, where '+_mUi('Show only these')+' keeps only those products in the list, and on the product row, even with the card closed, as “Authorisation expired” or “Authorisation expiring soon”.'),
 _manF('rapoarte','en','patient movement; chapters','hospital activity; chapters'),
 _manF('rapoarte','en','(Q1 with last year Q4)','(Q1 with Q4 of the previous year)'),
 _manF('intro','en','staff triage or vaccination','daily staff health screening or vaccination'),
 _manF('intro','en','the hospital single register','the hospital’s central patient register'),
 _manF('sync','en','colleagues changes are read','colleagues’ changes are read'),
 _manF('sync','en','keeps the colleague version','keeps the colleague’s version'),
 _manF('autocontrol','en','non-compliances to re-test','non-compliances to retest'),
 _manF('sync','en','If the database is empty at startup','If the database is empty at start-up'),
 _manF('iaam','en','with suspected groupings highlighted.','with suspected clusters highlighted.'),
 // 1.0 G3-c (M1 / C12, D-I5) - „I” la MDR / XDR dupa standardul laboratorului (EUCAST: doar R; CLSI sau profilul: R sau I); PDR pe R sau I
 _manF('xdr','ro','„I” (sensibil la expunere crescuta) se numara ca <strong>nesensibil</strong> la clasificare, cum cer Magiorakos si regulamentul UE.','Cu EUCAST (implicit), „I” (sensibil, expunere crescuta) <strong>nu</strong> se numara la MDR si XDR: socotit, un izolat salbatic ar iesi rezistent. Cu CLSI („I” = intermediar) sau cand o cere profilul tarii, se numara. Suspiciunea de PDR si „posibil PDR” socotesc R sau I, cum cere Reg. (UE) 2026/2097.'),
 _manF('xdr','en','“I” (susceptible, increased exposure) counts as <strong>non-susceptible</strong> for classification, as Magiorakos and the EU regulation require.','With EUCAST (the default), “I” (susceptible, increased exposure) does <strong>not</strong> count for MDR and XDR: counted, a wild-type isolate would look resistant. With CLSI (“I” = intermediate) or when the country profile says so, it counts. Suspected PDR and possibly PDR count R or I, as Regulation (EU) 2026/2097 requires.'),
 _manF('micro','ro','si schimba doar procentele de rezistenta pe antibiotic. La clasificare, „I” se numara mereu ca nesensibil.','si schimba procentele de rezistenta pe antibiotic si „I” la clasificarea MDR / XDR (EUCAST: doar R; CLSI: R sau I). Suspiciunea de PDR, „posibil PDR”, markerii dedusi si DTR socotesc mereu R sau I.'),
 _manF('micro','en','and changes only the per-antibiotic resistance percentages. For classification “I” always counts as non-susceptible.','and changes the per-antibiotic resistance percentages and “I” in the MDR / XDR classification (EUCAST: R only; CLSI: R or I). Suspected PDR, possibly PDR, the derived markers and DTR always count R or I.'),
 // 1.0 G3 (N2 ii) - rata anuala IAAM si comparatia pe lunile cu zile-pacient introduse (haPeriod), aceleasi in ambii ani; totalul ramane
 _manA('statistici','ro','pe trimestre, anual si pe sectii (pe <strong>sectia de dobandire</strong>).',' Rata anuala la 1000 de zile-pacient se calculeaza pe lunile cu zile-pacient introduse (si un 0 scris conteaza); numarul de cazuri al anului ramane totalul, iar cazurile din lunile fara zile-pacient sunt spuse sub tabel.'),
 _manA('statistici','en','by quarter, year and ward (the <strong>ward of acquisition</strong>).',' The annual rate per 1000 patient-days uses the months with patient-days entered (a written 0 counts); the number of cases of the year stays the total, and the cases from months without patient-days are named under the table.'),
 _manA('multian','ro','iar tendinta se calculeaza pe aceeasi perioada.',' La IAAM, cand lipsesc zilele-pacient ale unor luni, tendinta foloseste lunile cu zile-pacient ale ultimului an, aceleasi in ambii ani, si le spune langa sageata.'),
 _manA('multian','en','and the trend uses the same period.',' For HAI, when the patient-days of some months are missing, the trend uses the months with patient-days of the last year, the same in both years, and names them next to the arrow.')
];


// 0.33 (D3): manual.js e copia exacta din CPIAAM si are emoji-uri; la afisare devin iconite. Intai emoji -> jeton {{ico:<nume>}} /
// {{dot:<stare>}} (pe textul din manual.js, INAINTE de suprapuneri, cu harta din icons.js; spatiul de dupa emoji intra in jeton, ca la
// icoText), deci textele de gasit si de pus din fisierul asta se scriu cu jetoane, fara emoji. La sfarsit jeton -> ico() / icoDot().
var MAN_TYPO_KEEP=[0x270E];   // ✎ in text (pe randurile tabelelor e iconita, prin _dtEnhance)
function manTok(s){
  if(!s||typeof s!=='string')return s;
  // emoji-ul poate fi scris ca atare sau ca entitate HTML (&#NNNNNN;), cum le scrie manual.js
  return s.replace(/(?:(\p{Extended_Pictographic})|&#(\d+);|&#x([0-9a-fA-F]+);)(?:\uFE0F|&#65039;)? ?/gu,function(m,e,d,x){var c=e?e.codePointAt(0):d?+d:parseInt(x,16);
    // decizia se ia dupa hartile din icons.js, nu dupa \p{Extended_Pictographic}: Chromium socoteste si ✎ (U+270E) emoji, Node nu;
    // simbolurile tipografice raman text (MAN_TYPO_KEEP)
    if(MAN_TYPO_KEEP.indexOf(c)>=0)return m;
    if(EMOJI_ICO[c])return '{{ico:'+EMOJI_ICO[c]+'}}';if(EMOJI_DOT[c])return '{{dot:'+EMOJI_DOT[c]+'}}';
    return EMOJI_DROP.indexOf(c)>=0?'':m})
  // <strong>emoji</strong> text: spatiul de dupa eticheta tine tot de emoji (iconita are marginea ei)
  .replace(/(\{\{(?:ico|dot):[a-z0-9-]+\}\})(<\/(?:strong|b|em|span)>) /g,'$1$2');
}
function manUntok(s){
  if(!s||typeof s!=='string')return s;
  return s.replace(/\{\{(ico|dot):([a-z0-9-]+)\}\}/g,function(m,k,n){return k==='ico'?ico(n):icoDot(n)});
}
function _manTokC(c){return {t:manTok(c.t),lead:manTok(c.lead||''),b:manTok(c.b)}}
function _manWhen(x){try{return !x.when||!!x.when()}catch(e){return false}}
function _manVal(v){return typeof v==='function'?v():v}
function _manRep(c){return {t:c.t,lead:c.lead,b:_manVal(c.b)}}   // capitolul de inlocuire cu corpul evaluat
// Intoarce o copie a sectiunilor cu suprapunerile aplicate pe limba L ('ro' / 'en'). Sectiunile neatinse raman aceleasi obiecte.
// `miss` (optional) primeste intrarile active care nu s-au putut aplica (de ex. o fraza EU care a schimbat ancora unei adaugiri).
function manApply(secs,L,miss){
  var bySec={};
  MAN_EU_SECTIONS.forEach(function(x){if(_manWhen(x)&&x[L])bySec[x.id]=x});
  return secs.map(function(s){
    var rep=bySec[s.id],ph=MAN_EU_PHRASES.filter(function(x){return x.id===s.id&&x.lang===L&&_manWhen(x)}),
        ad=MAN_ADD.filter(function(x){return x.id===s.id&&x.lang===L&&_manWhen(x)});
    var o={};Object.keys(s).forEach(function(k){o[k]=s[k]});
    var c=_manTokC(rep?{t:rep[L].t,lead:rep[L].lead||'',b:_manVal(rep[L].b)}:{t:s[L].t,lead:s[L].lead||'',b:s[L].b});
    var rp=function(x,tip){
      var f=['t','lead','b'].filter(function(k){return (c[k]||'').indexOf(x.find)>=0})[0];
      if(f)c[f]=c[f].split(x.find).join(_manVal(x.repl));
      else if(miss)miss.push(tip+' '+s.id+'/'+L+': „'+x.find.slice(0,60)+'” nu s-a gasit la aplicare');
    };
    ph.forEach(function(x){rp(x,'fraza')});
    ad.forEach(function(x){
      if(x.find)return rp(x,'corectura');
      var h=_manVal(x.html);
      if(x.after){var i=c.b.indexOf(x.after);if(i>=0)c.b=c.b.slice(0,i+x.after.length)+h+c.b.slice(i+x.after.length);
        else if(miss)miss.push('adaugire '+s.id+'/'+L+': ancora „'+x.after.slice(0,60)+'” nu s-a gasit la aplicare')}
      else c.b+=h;
    });
    o[L]={t:manUntok(c.t),lead:manUntok(c.lead),b:manUntok(c.b)};return o;
  });
}
// Verificarea pentru teste: id-uri existente, texte de gasit exact o data (pe textul RO din manual.js, inainte de suprapuneri),
// sectiuni de inlocuire complete. Intoarce lista problemelor (goala = in regula).
function manOverlayCheck(){
  var P=[],ids={};MAN_SECTIONS.forEach(function(s){ids[s.id]=s});
  var cnt=function(t,f){return t.split(f).length-1};
  MAN_EU_SECTIONS.forEach(function(x){
    if(!ids[x.id])P.push('sectiune: id necunoscut '+x.id);
    ['ro','en'].forEach(function(L){if(!x[L]||!x[L].t||!x[L].b)P.push('sectiune '+x.id+': lipseste '+L+'.t sau '+L+'.b')});
  });
  var rep={};MAN_EU_SECTIONS.forEach(function(x){rep[x.id]=x});
  MAN_EU_PHRASES.forEach(function(x){
    var s=ids[x.id];if(!s){P.push('fraza: id necunoscut '+x.id);return}
    // o sectiune inlocuita isi scrie singura formularile; o fraza peste ea s-ar aplica pe un text pe care nu-l verifica nimic
    if(rep[x.id]){P.push('fraza '+x.id+'/'+x.lang+': sectiunea e inlocuita intreaga in MAN_EU_SECTIONS');return}
    var c=s[x.lang];if(!c){P.push('fraza: limba '+x.lang+' lipseste la '+x.id);return}
    var ct=_manTokC(c),n=cnt((ct.t||'')+'\u0000'+(ct.lead||'')+'\u0000'+(ct.b||''),x.find);
    if(n!==1)P.push('fraza '+x.id+'/'+x.lang+': „'+x.find.slice(0,60)+'” apare de '+n+' ori');
  });
  var tot=function(c){c=_manTokC(c);return (c.t||'')+'\u0000'+(c.lead||'')+'\u0000'+(c.b||'')};
  MAN_ADD.forEach(function(x){
    var s=ids[x.id];if(!s){P.push('adaugire: id necunoscut '+x.id);return}
    if(x.find){
      if(cnt(tot(s[x.lang]),x.find)!==1)P.push('corectura '+x.id+'/'+x.lang+': „'+x.find.slice(0,60)+'” nu apare exact o data');
      // fara `when`, corectura se aplica si peste capitolul inlocuit; cu `when`, aplicarea reala de mai jos o verifica in editia testata
      if(!x.when&&rep[x.id]&&rep[x.id][x.lang]&&cnt(tot(_manRep(rep[x.id][x.lang])),x.find)!==1)P.push('corectura '+x.id+'/'+x.lang+': nu apare exact o data in textul de inlocuire');
      return;
    }
    if(x.after&&cnt(manTok(s[x.lang].b||''),x.after)!==1)P.push('adaugire '+x.id+'/'+x.lang+': ancora „'+x.after.slice(0,60)+'” nu apare exact o data');
    // adaugirea se aplica si peste textul de inlocuire, deci ancora trebuie sa fie exact o data si acolo
    if(x.after&&!x.when&&rep[x.id]&&rep[x.id][x.lang]&&cnt(manTok(_manVal(rep[x.id][x.lang].b)||''),x.after)!==1)P.push('adaugire '+x.id+'/'+x.lang+': ancora nu apare exact o data in textul de inlocuire');
  });
  // Aplicarea reala, cu profilul incarcat, pe ambele limbi: o intrare activa care nu prinde nimic (pentru ca alta i-a schimbat textul)
  // nu se vede altfel.
  ['ro','en'].forEach(function(L){var l0=CFG.lang;CFG.lang=L;try{manApply(MAN_SECTIONS,L,P)}finally{CFG.lang=l0}});
  return P;
}
// rManual (manual.js) citeste MAN_SECTIONS; il invelim ca sa citeasca varianta cu suprapuneri, pe limba afisata.
(function(){
  if(typeof rManual!=='function')return;
  var _rmRO=rManual;
  rManual=function(el){
    var L=CFG.lang==='en'?'en':'ro',saved=MAN_SECTIONS;
    MAN_SECTIONS=manApply(saved,L);
    try{return _rmRO(el)}finally{MAN_SECTIONS=saved}
  };
})();
