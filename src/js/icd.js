// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Registrul ICD (Clostridioides difficile) — noul OMS
// ═════════════════════════════════════════════════════════════
// Store: 'icd_cases', doua feluri de inregistrari separate prin `kind`:
//   kind:'case' — cazurile individuale
//   kind:'lab'  — totalurile anuale de probe de scaun (id: 'icdlab_YYYY')
//
// DE CE REGISTRU DE SINE STATATOR si nu extensie a fisei IAAM: ordinul cere TOATE cazurile ICD,
// nu doar cele nosocomiale, iar cazurile se prezinta si in UPU/CPU, in spitalizare de zi sau la
// laborator contra cost — deci multe NU au fost internate. Fisa IAAM presupune internare (foaie
// de observatie, sectie, data internarii), deci un caz din ambulatoriu nu ar fi avut unde sa intre,
// iar rubricile „comunitare" si „nedeterminate" din fisa unitatii ar fi iesit mereu goale.
// Sursa cazului e primul camp, nu sectia. Legatura cu o fisa IAAM existenta e OPTIONALA, ca sa nu
// se introduca acelasi caz nosocomial de doua ori.
//
// CORECTIE de la user (v13.71): „nu cere foaie de observatie" NU inseamna „nu cere niciun numar".
// Spitalizarea de zi si CPU/UPU au registrele lor de inregistrare (SZ, respectiv CPU), iar
// laboratorul da numar de buletin. Fara numarul locului unde s-a prezentat pacientul, cazul nu mai
// poate fi regasit in evidenta spitalului si nu se poate verifica la un control. Deci numarul de
// inregistrare exista MEREU ca si camp — isi schimba doar eticheta, dupa sursa.

// `reg` = eticheta numarului de inregistrare, DIFERITA pe sursa. Nu toate cazurile au foaie de
// observatie, dar aproape toate au un numar in registrul locului unde s-au prezentat: spitalizarea
// de zi are registrul SZ, CPU/UPU are registrul propriu, laboratorul da numar de buletin.
// Fara numarul acela cazul nu mai poate fi regasit in evidenta spitalului — deci campul exista
// mereu, doar ca isi schimba numele. `sec` spune daca selectorul de structura are sens.
const ICD_SOURCES=[
  {v:'sectie',           ro:'Sectie cu paturi',        en:'Inpatient ward',        reg:{ro:'Nr. foaie de observatie (FO)',en:'Medical record no.'},          sec:true},
  {v:'upu',              ro:'UPU / CPU',               en:'Emergency department',  reg:{ro:'Nr. inregistrare CPU/UPU',    en:'Emergency register no.'},           sec:false},
  {v:'spitalizare_zi',   ro:'Spitalizare de zi',       en:'Day hospitalisation',   reg:{ro:'Nr. inregistrare SZ',         en:'Day-hospitalisation register no.'}, sec:true},
  {v:'ambulatoriu',      ro:'Ambulatoriu',             en:'Outpatient clinic',     reg:{ro:'Nr. registru de consultatii', en:'Consultation register no.'},        sec:true},
  {v:'laborator_extern', ro:'Laborator extern',        en:'External laboratory',   reg:{ro:'Nr. buletin de analiza',      en:'Lab report no.'},                   sec:false}
];
function icdRegLabel(v){
  var o=ICD_SOURCES.find(function(x){return x.v===v});
  if(!o)return CFG.lang==='en'?'Registration no.':'Nr. inregistrare';
  return CFG.lang==='en'?o.reg.en:o.reg.ro;
}
function icdHasSection(v){var o=ICD_SOURCES.find(function(x){return x.v===v});return !!(o&&o.sec)}
const ICD_CLASS=[
  {v:'nosocomial',   ro:'Nosocomial',   en:'Healthcare-associated', cls:'bdg-r'},
  {v:'comunitar',    ro:'Comunitar',    en:'Community-associated',  cls:'bdg-g'},
  {v:'nedeterminat', ro:'Nedeterminat', en:'Indeterminate',         cls:'bdg-a'}
];
const ICD_TESTS=[
  {v:'toxine', ro:'Toxine A/B',            en:'Toxin A/B'},
  {v:'pcr',    ro:'PCR gene toxine',       en:'PCR toxin genes'},
  {v:'ambele', ro:'Ambele',                en:'Both'}
];
// Factorii de risc din Figura 1.2 a ordinului. Cheie stabila + eticheta bilingva.
const ICD_RISK=[
  {k:'atb3m',        ro:'Antibiotic in ultimele 3 luni',            en:'Antibiotic in the last 3 months'},
  {k:'ppi',          ro:'Antisecretorii gastrice (IPP / anti-H2)',  en:'Gastric antisecretory drugs (PPI / H2)'},
  {k:'immunosupp',   ro:'Imunosupresoare',                          en:'Immunosuppressants'},
  {k:'cytostatic',   ro:'Citostatice',                              en:'Cytostatics'},
  {k:'immunodep',    ro:'Pacient imunodeprimat',                    en:'Immunocompromised patient'},
  {k:'contact_icd',  ro:'Contact cu un caz ICD',                    en:'Contact with a CDI case'},
  {k:'gi_surgery',   ro:'Interventie chirurgicala GI (2 saptamani)',en:'GI surgery (last 2 weeks)'}
];
function _icdL(o){return CFG.lang==='en'?o.en:o.ro}
function icdSourceName(v){var o=ICD_SOURCES.find(function(x){return x.v===v});return o?_icdL(o):(v||'—')}
function icdClassName(v){
  // 0.36 (C14) - in editia EU clasa protocolului ECDC se numeste „Unknown association (UA CDI)”; cheia salvata ramane `nedeterminat`
  if(v==='nedeterminat'&&_icdEcdc())return CFG.lang==='en'?'Unknown association':'Asociere necunoscuta';
  var o=ICD_CLASS.find(function(x){return x.v===v});return o?_icdL(o):(v||'—')}
function icdClassCls(v){var o=ICD_CLASS.find(function(x){return x.v===v});return o?o.cls:'bdg-b'}

// ═══ CLASIFICARE AUTOMATA ═══
// Regulile din metodologia ICD a ordinului. Intoarce null cand datele nu permit incadrarea —
// NICIODATA o incadrare „din oficiu": clasificarea o valideaza medicul epidemiolog din DSP, iar
// o eticheta gresita pusa automat ar calatori mai departe in raportul catre DSP ca si cum ar fi
// verificata. Userul o poate suprascrie manual, si atunci se marcheaza ca atare.
//
// TEXTUL DIN FISA DE CAZ A METODOLOGIEI, verbatim — nu-l rescrie dupa memorie sau dupa ECDC:
//   nosocomial : debut in spital dupa minim 48 de ore de la internare
//                SAU debut in spital in primele 48 de ore la un pacient care a fost spitalizat
//                    in urma cu mai putin de 4 saptamani
//                SAU debut la domiciliu la mai putin de 4 saptamani de la externare
//   comunitar  : debut la domiciliu la mai mult de 12 saptamani de la ultima externare
//                SAU debut in spital in primele 48 de ore de la internare
//   nedeterminat: debut la domiciliu la 4–12 saptamani de la externare
//
// DE CE RAMURA „spital sub 48h" NU PRODUCE NICIODATA „nedeterminat": pentru ca metodologia
// pune explicit acel caz la COMUNITAR (clauza a doua), iar „nedeterminat" il defineste doar
// pentru debutul la domiciliu. Definitiile ECDC/ESCMID trateaza debutul sub 48h la fel cu cel
// din comunitate si i-ar aplica fereastra de 4–12 saptamani, deci un pacient externat acum 6
// saptamani ar iesi „nedeterminat" acolo si „comunitar" aici. Nu e un defect: aplicatia produce
// fisa nationala, deci urmeaza textul national. Verificat pe metodologie in august 2026;
// intrebarea s-a pus deja o data — daca reapare, raspunsul e aici, nu in alta analiza.
// Ordinea conteaza: un caz care indeplineste si clauza de nosocomial, si a doua clauza de
// comunitar (debut sub 48h cu spitalizare acum 3 saptamani) e nosocomial — clauza specifica bate.
const _ICD_WEEK=7*864e5;
// v0.15 EU - editia europeana incadreaza dupa protocolul ECDC (decizia userului b2); editia RO ramane pe metodologia nationala.
function _icdEcdc(){return methodOf('cdi')==='ecdc'}   // 0.40 M1: prin methodOf
function icdClassify(r){
  if(_icdEcdc())return icdClassifyECDC(r);
  var onset=parseDate(r.date_onset);
  if(!onset)return null;
  var lastD=parseDate(r.date_last_discharge);
  if(r.onset_place==='spital'){
    var adm=parseDate(r.date_admission);
    if(!adm)return null;                       // fara data internarii nu se poate calcula pragul de 48h
    // v13.94 (G-36) - diferenta pe epoch intre doua miezuri de noapte locale e cu o ora mai scurta
    // peste trecerea la ora de vara: 28.03 → 30.03 dadea 47 h si cazul iesea „comunitar". Se
    // numara zile calendaristice intregi, apoi ore.
    var ore=Math.round((onset-adm)/864e5)*24;
    if(ore>=48)return 'nosocomial';            // debut in spital, la 48h sau mai mult de la internare
    // debut in primele 48h: nosocomial DOAR daca a mai fost spitalizat in ultimele 4 saptamani
    if(lastD){
      var zileLast=Math.round((onset-lastD)/864e5);
      if(zileLast<0)return null;               // v13.94 (G-37) externare dupa debut — date incoerente, ca la „domiciliu"
      if(zileLast<28)return 'nosocomial';
    }
    return 'comunitar';
  }
  if(r.onset_place==='domiciliu'){
    if(!lastD)return 'comunitar';              // niciun contact spitalicesc anterior
    var sapt=Math.round((onset-lastD)/864e5)/7;   // v13.94 (G-36) zile intregi, imun la ora de vara
    if(sapt<0)return null;                     // externare dupa debut — date incoerente
    if(sapt<4)return 'nosocomial';
    if(sapt<=12)return 'nedeterminat';
    return 'comunitar';
  }
  return null;
}
// ═══ INCADRAREA DUPA ECDC (editia EU; v0.15, verificata pe protocol la 0.36, C14) ═══
// Protocolul ECDC de supraveghere a ICD, versiunea 2.4 („European surveillance of Clostridioides difficile infections – surveillance
// protocol version 2.4”, in Resurse: clostridium-difficile-infections-EU-surveillance-protocol-vers2.4.pdf). Textul, verbatim:
//   „CDI case origin. The origin of a CDI case can be healthcare-associated, community-associated or unknown, based on the date and
//    location of the onset of CDI symptoms (Figure 2). If information on the date of onset is unavailable, then the date of the first
//    positive sample can be used as a proxy.”
//   „48h — In practice, for this protocol, ‘48h’ is interpreted as on the day of admission or on the following day”
//   „Healthcare-associated CDI (HA CDI) is defined as a case of CDI with onset of symptoms:
//    • on day three or later, following admission to a healthcare facility on day one,
//    OR
//    • within four weeks of discharge from a healthcare facility (including the current hospital or a previous stay in any other
//      healthcare facility) EITHER in the community OR on the day of admission to a healthcare facility (day 1) or on the following
//      day (day 2).”
//   „Community-associated CDI (CA CDI) is defined as a case of CDI with onset of symptoms:
//    • outside of healthcare facilities AND without discharge from a healthcare facility within the previous 12 weeks,
//    OR
//    • on the day of admission to a healthcare facility or on the following day AND not resident in a healthcare facility within the
//      previous 12 weeks.”
//   „Unknown association CDI (UA CDI) is defined as a case of CDI with onset of symptoms:
//    • outside of healthcare facilities AND discharged from a healthcare facility within the previous 4–12 weeks,
//    OR
//    • on the day of admission to a healthcare facility (day 1) or on the following day (day 2) AND resident in a healthcare facility
//      within the previous 4–12 weeks.”
//   Form C, „CDI case origin”: „*note: only consider healthcare facility contacts with overnight stay”
//   Definitii: „For the purposes of establishing ‘CDI case origin’ and facilitating data collection regarding a ‘previous healthcare
//    admission’, a healthcare facility is defined as a facility that provides services for patients (or residents) that require an
//    overnight stay, i.e. ‘acute and chronic care hospitals and long-term care facilities’.”
//   Form C: „Previous healthcare admission (optional): previous admission to a healthcare facility in the last three months relative to
//    the onset of CDI: Yes/No/Unknown.”
// Cum se aplica (deciziile userului D4, D6 din 15-16.10.2026):
// - internarea = ziua 1; debutul in spital din ziua 3 = HA. Zile calendaristice intregi (Math.round pe epoch), ca in icdClassify:
//   peste trecerea la ora de vara diferenta dintre doua miezuri de noapte e 23 h.
// - debut in comunitate sau in ziua 1-2: decide data ultimei externari dupa o internare cu innoptare. „within four weeks” = sub 28 de
//   zile (Reg. (UE) 2026/2097, anexa II, 4.2: „la mai puțin de 28 de zile de la o externare anterioară”), „4–12 weeks” = 28-84 de zile,
//   peste 84 = CA. UA se salveaza cu cheia veche `nedeterminat` si se afiseaza „asociere necunoscuta” (icdClassName).
// - FARA data de externare, CA cere ce spune textul: nicio externare / sedere cu innoptare in cele 12 saptamani. De aceea campul
//   `prev_stay_12w` (nu / da / necunoscut, varianta pe 12 saptamani a lui „Previous healthcare admission” din Form C): `nu` = CA;
//   `da` fara data, `necunoscut` si campul lipsa (inregistrarile de dinainte de 0.36) = null, neincadrat. Pana la 0.35 un caz fara
//   data iesea CA din oficiu, contrar regulii „Cand datele nu ajung pentru o clasificare”.
// - o data de externare si bifa in contradictie: castiga data (e o masuratoare), previzualizarea o spune (icdStayConflict), nu blocheaza.
// - data debutului lipsa: aplicatia o cere la salvare, deci rezerva protocolului (prima proba pozitiva) nu se foloseste.
// DIFERENTA FATA DE EDITIA RO (voita): debutul in spital in primele 48 h la un pacient externat acum 4-12 saptamani iese aici
// „asociere necunoscuta”; metodologia nationala il pune „comunitar” (vezi comentariul de la icdClassify).
const ICD_STAY=[
  {v:'nu',         ro:'Nu',         en:'No'},
  {v:'da',         ro:'Da',         en:'Yes'},
  {v:'necunoscut', ro:'Necunoscut', en:'Unknown'}
];
// cheile romanesti salvate, afisate in limba interfetei (regula 0.16: cheia ramane, eticheta trece prin mapper)
function icdStayLabel(v){var o=ICD_STAY.find(function(x){return x.v===v});return o?_icdL(o):''}
function icdClassifyECDC(r){
  var onset=parseDate(r.date_onset);
  if(!onset)return null;
  if(r.onset_place==='spital'){
    var adm=parseDate(r.date_admission);
    if(!adm)return null;
    if(Math.round((onset-adm)/864e5)>=2)return 'nosocomial';   // ziua 3 sau mai tarziu
  }else if(r.onset_place!=='domiciliu')return null;
  // debut in comunitate sau in primele 2 zile de internare
  var lastD=parseDate(r.date_last_discharge);
  if(lastD){
    var zile=Math.round((onset-lastD)/864e5);
    if(zile<0)return null;                      // externare dupa debut — date incoerente
    if(zile<28)return 'nosocomial';
    if(zile<=84)return 'nedeterminat';          // UA, „asociere necunoscuta”
    return 'comunitar';
  }
  return r.prev_stay_12w==='nu'?'comunitar':null;   // fara data: CA doar cu „nicio internare cu innoptare in 12 saptamani”
}
// Data ultimei externari si raspunsul `prev_stay_12w` se contrazic: „Nu” cu o externare in ultimele 12 saptamani, sau „Da” cu ultima
// externare mai veche de 12 saptamani. Incadrarea urmeaza data; functia spune doar ca e de verificat.
function icdStayConflict(r){
  var onset=parseDate(r.date_onset),lastD=parseDate(r.date_last_discharge);
  if(!onset||!lastD||!r.prev_stay_12w)return false;
  var zile=Math.round((onset-lastD)/864e5);
  if(zile<0)return false;
  return (r.prev_stay_12w==='nu'&&zile<=84)||(r.prev_stay_12w==='da'&&zile>84);
}

// Recidiva e o axa SEPARATA de nosocomial/comunitar: fisa unitatii le numara distinct.
// Test pozitiv in scaun diareic la 2–8 saptamani dupa remiterea episodului anterior.
//
// METODOLOGIA SE CONTRAZICE AICI, iar alegerea e deliberata. Sectiunea de definitii spune
// „simptomatologia reapare intre 2 si 8 saptamani dupa DEBUTUL episodului anterior", iar fisa
// de caz spune „care apar intre 2 si 8 saptamani dupa REMITEREA episodului anterior". Cele doua
// dau rezultate diferite cu exact aceleasi date. Urmam fisa de caz — remiterea — pentru ca fisa
// e documentul care se completeaza si se trimite, iar campul din aplicatie se numeste explicit
// „Sfarsitul episodului anterior", deci userul introduce chiar data pe care o cere fisa.
// Peste 8 saptamani metodologia numeste cazul NOU, nu recidiva, deci pragul de sus e inclusiv.
function icdIsRecurrence(r){
  if(_icdEcdc())return icdIsRecurrenceECDC(r);   // 0.36 (C14, D6): editia EU numai dupa protocol, fara regula pe sfarsitul episodului
  var prev=parseDate(r.prev_episode_end),onset=parseDate(r.date_onset);
  if(!prev||!onset)return false;
  var sapt=(onset-prev)/_ICD_WEEK;
  return sapt>=2&&sapt<=8;
}
// ═══ RECIDIVA DUPA ECDC (editia EU, 0.36 / C14) ═══
// Protocolul ECDC de supraveghere a ICD v2.4, verbatim:
//   Form C: „Recurrent CDI (required): Yes/No/Unknown. Choose yes if the patient had an episode of CDI (return of diarrhoeal stools
//    with a positive laboratory test after the end of treatment) more than two weeks and less than eight weeks following the onset of
//    a previous episode. When reporting recurrent cases, ’symptoms of CDI present at admission’ and the ‘date of onset of CDI
//    symptoms’ should be for this recurrent episode rather than for a previous episode.”
//   Definitii: „CDI cases with a positive C. difficile stool specimen between two to eight weeks of the last positive specimen are
//    considered recurrent cases (Figure 1).” — „CDI cases with a positive C. difficile stool specimen less than 14 days since the last
//    positive specimen are considered duplicate episodes, and are not reported as separate cases (Figure 1).” — „Cases with a positive
//    laboratory test for CDI more than 14 days (two weeks) after the last positive specimen are considered a new case.”
//   Form H: „Number of recurrent CDI cases (required): number of CDI episodes with onset within two and eight weeks of a previous
//    episode (including recurrent cases that are healthcare-associated, community-associated or have an unknown association).”
// Protocolul se contrazice intre sectiuni (debutul episodului anterior in Form C si Form H, ultima proba pozitiva in definitii).
// Urmam Form C, formularul care se completeaza (D5, ca la metodologia nationala: fisa de caz castiga): de la DEBUTUL episodului
// anterior, strict „more than two weeks and less than eight weeks” = 15-55 de zile; zile calendaristice intregi (Math.round).
// D6 („protocolul castiga”): in editia EU recidiva se judeca NUMAI dupa `prev_episode_onset`; sfarsitul episodului anterior
// (`prev_episode_end`, regula RO) nu se mai foloseste, campul e ascuns si valoarea salvata se pastreaza. Fara debutul anterior: nu e
// recidiva (Form H: cazurile cu „unknown recurrence status” intra la origine). `is_recurrence` salvat nu se citeste in editia EU.
// D5b: sub 14 zile e acelasi episod („duplicate episodes”), nu un caz nou: previzualizarea avertizeaza (icdRepeatPositive), nu blocheaza.
function _icdPrevOnsetDays(r){
  var po=parseDate(r.prev_episode_onset),on=parseDate(r.date_onset);
  if(!po||!on)return null;
  return Math.round((on-po)/864e5);
}
function icdIsRecurrenceECDC(r){var d=_icdPrevOnsetDays(r);return d!==null&&d>14&&d<56}
// D5b: debutul anterior la mai putin de 14 zile (sau dupa debutul de acum): acelasi episod / date de verificat
function icdRepeatPositive(r){var d=_icdPrevOnsetDays(r);return d!==null&&d<14}
// Recidiva folosita la numarare si afisare: editia EU calculeaza mereu (nu citeste `is_recurrence`), editia RO ca pana acum.
function icdRecOf(r){return _icdEcdc()?icdIsRecurrenceECDC(r):!!(r.is_recurrence||icdIsRecurrence(r))}
// Incadrarea efectiva: manuala daca userul a pus una, altfel cea calculata.
function icdClassOf(r){return r.classification_manual||icdClassify(r)}

// ═══ NUMARATORUL FORM H (editia EU, 0.36 / C14-3, deciziile D9 si D10) ═══
// Protocolul ECDC de supraveghere a ICD v2.4, verbatim:
//   „Numerator data are collected for all hospitalised patients that meet the definition of CDI, and meet at least one of the
//    following inclusion criteria. Inclusion criteria: • the date of CDI symptom onset was within the surveillance period (even if the
//    patient was admitted before the start of the surveillance period) OR • the patient was admitted to the hospital during the
//    surveillance period with signs and symptoms of CDI present at admission, even if this episode of CDI was already diagnosed prior
//    to admission (e.g. at the outpatient department) OR • recurrent cases of CDI (see definition below). Exclusion criteria: • day
//    cases, e.g. one day surgery; patients in the emergency room; dialysis patients (outpatients).”
//   Form H: „Number of HA CDI cases (required): number of healthcare-associated CDI cases within the surveillance period (i.e. with
//    onset on day three or later, following admission to a healthcare facility on day one, OR in the community within four weeks of
//    discharge from any healthcare facility). Exclude recurrent cases. Do include cases that have an unknown recurrence status.”
//   „Number of CA CDI cases and CDI cases of unknown origin (required): number of community-associated CDI cases and cases of unknown
//    origin within the surveillance period [...] OR a CDI case discharged from a healthcare facility 4–12 weeks before the onset, OR
//    cases for which the origin is unknown. Exclude recurrent cases. Do include cases that have an unknown recurrence status.”
//   „Number of recurrent CDI cases (required): number of CDI episodes with onset within two and eight weeks of a previous episode
//    (including recurrent cases that are healthcare-associated, community-associated or have an unknown association).”
//   „Total CDI cases (required): this new variable is an internal consistency check. This should be equal to the [Number of HA CDI
//    case] + [Number of CA CDI cases and CDI cases of unknown origin] + [Number of recurrent CDI cases].”
// D10 (a): numaratorul = cazurile cu sursa „Sectie cu paturi” (spitalizate); UPU / CPU, spitalizarea de zi, ambulatoriul si
// laboratorul extern raman in registru si in defalcarea pe sursa, numarate separat ca „in afara numaratorului ECDC” (`outside`).
// D9: HA fara recidive; CA + asociere necunoscuta + neincadrate fara recidive; recidivele (orice origine); `sum` = suma celor trei,
// controlul cerut de Form H, comparat cu `total` (cazurile spitalizate, numarate independent). Recidiva = icdIsRecurrenceECDC,
// originea = icdClassOf (incadrarea manuala, daca exista, castiga). Nu citeste baza: primeste lista, ca sa fie testabila.
function icdFormH(cases){
  var o={total:0,ha:0,caUnk:0,ca:0,ua:0,unk:0,rec:0,outside:0,outsideBySrc:{}};
  (cases||[]).forEach(function(r){
    if(r.kind!=='case')return;
    if(r.source!=='sectie'){o.outside++;o.outsideBySrc[r.source||'']=(o.outsideBySrc[r.source||'']||0)+1;return}
    o.total++;
    if(icdIsRecurrenceECDC(r)){o.rec++;return}
    var c=icdClassOf(r);
    if(c==='nosocomial'){o.ha++;return}
    o.caUnk++;
    if(c==='comunitar')o.ca++;else if(c==='nedeterminat')o.ua++;else o.unk++;
  });
  o.sum=o.ha+o.caUnk+o.rec;
  return o;
}

// ═══ AGREGAREA PENTRU FISA UNITATII (Figura 1.3) ═══
// Intoarce exact rubricile cerute de ordin. Ratele lipsa raman null, nu 0.
async function icdUnitSheet(year){
  var all=(await ga('icd_cases')).filter(function(r){return r.kind==='case'&&r.year===year});
  var lab=(await ga('icd_cases')).find(function(r){return r.kind==='lab'&&r.year===year})||{};
  var out={an:year,total:all.length,nosocomiale:0,comunitare:0,nedeterminate:0,neincadrate:0,recurente:0};
  all.forEach(function(r){
    var c=icdClassOf(r);
    if(c==='nosocomial')out.nosocomiale++;
    else if(c==='comunitar')out.comunitare++;
    else if(c==='nedeterminat')out.nedeterminate++;
    else out.neincadrate++;
    if(icdRecOf(r))out.recurente++;
  });
  out.probeTestate=(lab.tested!=null&&lab.tested!=='')?+lab.tested:null;
  out.probePozitive=(lab.positive!=null&&lab.positive!=='')?+lab.positive:null;
  // Numitorii de activitate vin din Statistici Spital — sursa unica, ca peste tot in aplicatie.
  var ha=await getHospitalActivity(year);
  // Fara nicio luna completata in Statistici Spital, „0 zile-pacient" si „0 externari" ar fi
  // zerouri false intr-un formular oficial — un spital cu zero zile de spitalizare nu exista.
  // Numarul de paturi trata deja cazul asta cu null; le aliniem, ca sa se citeasca „—" peste tot
  // unde numitorul lipseste, nu doar la unele randuri (regula „Rate si numitori").
  // v13.94 (G-11) - `paturi_medii` NU intra in test: e umplut de fallback-ul din getHospitalActivity
  // (paturile din configurare) chiar cand nu exista nicio inregistrare, deci garda trecea si
  // fisa scria „0" la zile-pacient si externari.
  var areActivitate=(ha.months||[]).some(function(m){return m&&(m.omzile||m.externati)});
  out.omZile=areActivitate?await getOmZileForPeriod(year,1,12):null;
  out.externati=areActivitate?await getExternatiForPeriod(year,1,12):null;
  var ps=0,pc=0;(ha.months||[]).forEach(function(m){if(m&&m.paturi_medii){ps+=+m.paturi_medii;pc++}});
  out.paturi=pc?Math.round(ps/pc*10)/10:null;
  // 0.36 (C14-3) - editia EU: numaratorul si randurile Form H (spitalizatii, recidivele separat); incidenta HA pe HA fara recidive
  if(_icdEcdc())out.formH=icdFormH(all);
  // Incidenta nosocomiala la 10.000 zile-pacient (numitorul cerut de metodologie)
  // 1.4 (decizia userului, 24.12.2026) - incidenta doar pe lunile cu zile-pacient introduse (haPeriod, ca la IAAM si expuneri): cazurile celorlalte luni
  // ar umfla-o. Randurile sintezei raman ale anului intreg. rataNoso = {n, omz, out, later, label, months, missing}; out = cazurile din lunile fara
  // zile-pacient, later = cele cu data debutului dupa luna de azi (o data scrisa gresit), amandoua in afara ratei.
  var nNoso=out.formH?out.formH.ha:out.nosocomiale,hp=await haPeriod(year,1,12),omzR=0;
  if(!hp.none)hp.months.forEach(function(m){omzR+=+ha.months[m-1].omzile||0});
  var nHA=function(l){return out.formH?icdFormH(l).ha:l.filter(function(r){return icdClassOf(r)==='nosocomial'}).length};
  var nR=hp.none?nNoso:nHA(_icdInMonths(all,hp.months)),nK=hp.none?nNoso:nHA(_icdInMonths(all,hp.months.concat(hp.missing)));
  out.rataNoso={n:nR,omz:omzR,out:nK-nR,later:nNoso-nK,label:hp.label,months:hp.none?[]:hp.months,missing:hp.none?[]:hp.missing};
  out.incidentaNoso=(omzR>0)?Math.round(nR/omzR*10000*100)/100:null;
  // Pozitivitatea testarii — indicator de intensitate, NU incidenta
  out.pozitivitate=(out.probeTestate>0&&out.probePozitive!=null)?Math.round(out.probePozitive/out.probeTestate*1000)/10:null;
  return out;
}

// cazurile din lunile date, dupa data debutului (un caz fara data citibila ramane, ca un caz IAAM fara luna)
function _icdInMonths(list,ms){return list.filter(function(r){var m=+String(r.date_onset||'').slice(5,7);return !(m>=1&&m<=12)||ms.indexOf(m)>=0})}
// fraza cazurilor lasate in afara incidentei, aceeasi pe pagina si in Word; '' cand nu sunt
function icdRateOutNote(f,isEN){
  var R=f.rataNoso,L=R.later?(isEN?R.later+' healthcare-associated '+enPl(R.later,'case has','cases have')+' an onset date in the future and '+enPl(R.later,'is','are')+' not in the incidence: check the date.'
    :(R.later===1?'1 caz are':roNum(R.later,'cazuri')+' au')+' data debutului in viitor si nu intra in incidenta: verifica data.'):'';
  if(!(R.out>0))return L;
  var one=R.missing.length===1,lb=haMonthsLabel(R.missing)+' '+f.an;
  return isEN?R.out+' healthcare-associated '+enPl(R.out,'case','cases')+' in '+lb+' '+enPl(R.out,'is','are')+' not in the incidence: patient-days are not entered for '+(one?'that month':'those months')+' yet.'+(L?' '+L:'')
    :(f.formH?roNum(R.out,'cazuri asociate ingrijirilor','caz asociat ingrijirilor'):roNum(R.out,'cazuri nosocomiale','caz nosocomial'))+' din '+lb+' nu intra in incidenta: zilele-pacient nu sunt introduse inca pentru '+(one?'acea luna':'acele luni')+'.'+(L?' '+L:'');
}

// ═══ PAGINA ═══
var _icdFilters={q:'',cls:'',src:''};
function _icdSetFilter(k,v){_icdFilters[k]=v;render()}

// 1.3 (3, cererea userului, 23.12.2026) - povestea paginii (stBox), in locul cardurilor. Cu incadrarea ECDC originea si recidivele sunt cele din
// Form H (spitalizatii, fara recidive la origine), altfel cele din registru; totalul ramane registrul intreg. Anul trecut: aceleasi luni cu
// zile-pacient introduse (haPeriod), dupa data debutului.
function _icdStF(k,v){_icdFilters={q:'',cls:'',src:''};_icdFilters[k]=v;render()}
async function _icdStoryHTML(all,fisa,isEN){
  var E=isEN,y=A.year,fh=fisa.formH,K=fh?{ha:fh.ha,ca:fh.ca,ua:fh.ua,rec:fh.rec,of:fh.total}:{ha:fisa.nosocomiale,ca:fisa.comunitare,ua:fisa.nedeterminate,rec:fisa.recurente,of:fisa.total};
  var cs=function(n){return E?n+' CDI '+enPl(n,'case','cases'):roNum(n,'cazuri ICD','caz ICD')},P=[];
  var hp=await haPeriod(y),inM=function(l){return hp.none?l:l.filter(function(r){return hp.months.indexOf(+String(r.date_onset||'').slice(5,7))>=0})};
  var prevAll=(await ga('icd_cases')).filter(function(r){return r.kind==='case'&&r.year===y-1}),cur=inM(all).length,prev=inM(prevAll).length,perP=hp.label+' '+(y-1);
  var title=stW('b',cs(all.length))+' in '+y+', '+(E?'of which '+K.ha+' healthcare-associated':'din care '+K.ha+(fh?' asociate ingrijirilor medicale':(K.ha===1?' nosocomial':' nosocomiale')));
  if(prevAll.length&&!hp.none)P.push(E?'In '+hp.label+' '+y+', <b>'+cur+'</b> '+enPl(cur,'case was','cases were')+' recorded, against '+prev+' in the same months of '+(y-1)+'.'
    :'In '+hp.label+' '+y+(cur===1?' s-a inregistrat <b>1 caz</b>':' s-au inregistrat <b>'+roNum(cur,'cazuri')+'</b>')+', fata de '+prev+' in aceleasi luni din '+(y-1)+'.');
  // originea, fara zerouri; neincadratele doar la ECDC (cele din registru au caseta lor, mai jos)
  var or=[[K.ha,E?'healthcare-associated':fh?'asociate ingrijirilor medicale':'nosocomiale'],[K.ca,E?'community':'comunitare'],[K.ua,fh?(E?'of unknown association':'cu asociere necunoscuta'):(E?'indeterminate':'nedeterminate')],
    [fh?fh.unk:0,E?'not classified':'neincadrate'],[K.rec,E?enPl(K.rec,'recurrence','recurrences'):K.rec===1?'recidiva':'recidive']].filter(function(x){return x[0]>0}).map(function(x){return x[0]+' '+x[1]}).join(', ');
  if(fh)P.push(E?'<b>'+fh.total+'</b> '+enPl(fh.total,'patient was','patients were')+' hospitalised (ECDC numerator)'+(or?': '+or:'')+'.'
    :'<b>'+fh.total+'</b> '+(fh.total===1?'pacient era spitalizat':(_roDe(fh.total)?'de ':'')+'pacienti erau spitalizati')+' (numaratorul ECDC)'+(or?': '+or:'')+'.');
  else if(or)P.push((E?'Origin: ':'Originea: ')+or+'.');
  var sec=stTop(all.filter(function(r){return r.section}),function(r){return r.section});
  if(sec.length)P.push((E?'By ward: ':'Pe sectii: ')+stList(sec.map(function(s){return [rSec(s[0]),s[1]]}),'b',E,E?['wards','ward']:['sectii','sectie'])+'.');
  if(fisa.pozitivitate!==null)P.push((E?'Of '+fn(fisa.probeTestate)+' stool samples tested, ':'Din '+roNum(fisa.probeTestate,'probe de scaun testate','proba de scaun testata')+', ')+
    '<b>'+fisa.probePozitive+'</b> '+(E?enPl(fisa.probePozitive,'was','were')+' positive':(fisa.probePozitive===1?'a fost pozitiva':'au fost pozitive'))+' ('+stPct(fisa.probePozitive,fisa.probeTestate)+').');
  else P.push((E?'The stool samples tested are not entered: ':'Probele de scaun testate nu sunt introduse: ')+stA('icdEditLab()',E?'enter them':'introdu-le')+'.');
  var R=fisa.rataNoso,outN=fisa.incidentaNoso!==null?icdRateOutNote(fisa,E):'';if(outN)P.push(outN);
  // 1.4: lista care se deschide din fiecare cifra (cifra.js); originea pe aceeasi regula ca numaratoarea (icdFormH, respectiv icdUnitSheet)
  var newest=function(a,b){return String(b.date_onset||'').localeCompare(String(a.date_onset||''))},isRec=function(r){return fh?icdIsRecurrenceECDC(r):icdRecOf(r)};
  var of=fh?all.filter(function(r){return r.source==='sectie'}):all,by=function(c){return of.filter(function(r){return (!fh||!isRec(r))&&icdClassOf(r)===c}).sort(newest)},recL=of.filter(isRec).sort(newest);
  var row=function(r){var c=icdClassOf(r);return {go:'editICD('+_jsArg(r.id)+')',id:r.id,a:r.date_onset?fmtDate(r.date_onset):'',b:r.section?rSec(r.section):'—',s:r.source?icdSourceName(r.source):'',c:c?icdClassName(c):(E?'not classified':'neincadrat'),d:r.patient_initials||'—'}};
  var rows=function(l){return cfRows(l.map(row),l.length>CF_ROWS&&{js:"_icdStF('cls','')",l:E?'Show all cases in the table':'Arata toate cazurile in tabel'})},n1=E?'the newest first':'cele mai noi primele',haL=by('nosocomial'),caL=by('comunitar');
  return stBox({title:title,paras:P,figs:[
    {v:all.length,l:E?'CDI cases':'cazuri ICD',sub:prevAll.length?(prevAll.length+(E?' in all of ':' in tot anul ')+(y-1)):'',
      open:all.length>0&&function(){return {t:E?'Where the '+cs(all.length)+' '+enPl(all.length,'was','were'):all.length===1?'Unde a fost cazul':'Unde au fost cele '+cs(all.length),s:E?'by ward':'pe sectii',
        h:cfBars(cfCount(all,function(r){return r.section},rSec,null,cfNoWard(E)),{w:E?['wards','ward']:['sectii','sectie'],more:{js:"_icdStF('cls','')",n:all.length}})}}},
    {v:K.ha,l:fh?(E?'healthcare-associated':'asociate ingrijirilor'):(E?'healthcare-associated':'nosocomiale'),sub:fisa.incidentaNoso!==null?indFmt(fisa.incidentaNoso)+(E?' / 10,000 patient-days':' / 10.000 zile-pacient'):(E?'no patient-days':'fara om-zile'),
      open:haL.length>0&&function(){return {t:cs(haL.length)+(fh?(E?', healthcare-associated':', asociate ingrijirilor'):(E?', healthcare-associated':(haL.length===1?' nosocomial':' nosocomiale'))),s:n1,
        h:(fisa.incidentaNoso!==null?cfCalc([{v:fn(R.n),l:cfW(R.n,'cases','case','cazuri','caz')},':',{v:fn(R.omz),l:E?'patient-days':'zile-pacient'},E?'× 10,000 =':'× 10.000 =',{v:indFmt(fisa.incidentaNoso),l:E?'per 10,000 patient-days':'la 10.000 zile-pacient'}])+(outN?'<p class="cf-n">'+outN+'</p>':''):'')+rows(haL)}}},
    {v:K.ca,l:E?'community':'comunitare',sub:K.ua+(fh?(E?' of unknown association':' cu asociere necunoscuta'):(E?' indeterminate':' nedeterminate')),
      open:caL.length>0&&function(){return {t:cs(caL.length)+(E?', community':(caL.length===1?' comunitar':' comunitare')),s:n1,h:rows(caL)}}},
    {v:K.rec,l:E?enPl(K.rec,'recurrence','recurrences'):K.rec===1?'recidiva':'recidive',sub:(E?'of '+K.of:'din '+K.of),
      open:recL.length>0&&function(){return {t:E?recL.length+' '+enPl(recL.length,'recurrence','recurrences'):roNum(recL.length,'recidive','recidiva'),s:n1,h:rows(recL)}}}]});
}
// 1.0+ J7d (sistemul J) - Registrul ICD pe clase icd-* (styles.css, „J7d”), aceleasi valori; cardul plin „Total cazuri ICD” (aprobat de user la
// 04.12.2026). Dialogul cazului (editICD, _icdPreview) si cel al laboratorului raman pentru trecerea prin dialoguri.
async function rICD(el){
  const isEN=CFG.lang==='en';
  const all=(await ga('icd_cases')).filter(function(r){return r.kind==='case'&&r.year===A.year});
  const fisa=await icdUnitSheet(A.year);

  // 0.36 (C14-3) - editia EU: cardurile de origine si recidivele dupa Form H (spitalizatii, fara recidive la origine); totalul ramane
  // registrul intreg, cu numarul cazurilor din numaratorul ECDC dedesubt
  const fh=fisa.formH;
  let h=all.length?await _icdStoryHTML(all,fisa,isEN):'';

  // Cazuri care nu se pot incadra automat — semnalate explicit, nu ascunse
  if(fisa.neincadrate>0){
    h+='<div class="ib wrn icd-mb12"><span>'+
      // 0.20 (R2 §1.15; CPIAAM 14.12) - motivele reale ale neincadrarii: lipsa datei ultimei externari NU blocheaza incadrarea
      // 0.36 (C14) - editia EU: al patrulea motiv, fara data externarii raspunsul la internarea cu innoptare in 12 saptamani nu e „Nu”
      (_icdEcdc()?(isEN?'<strong>'+fisa.neincadrate+'</strong> '+enPl(fisa.neincadrate,'case','cases')+' cannot be classified automatically — the onset place is missing, the admission date is missing for an in-hospital onset, the last discharge is after the onset, or, without a discharge date, the overnight stay in the previous 12 weeks is not answered “No”. In the hospital summary, those of hospitalised patients are counted with unknown origin (ECDC Form H).'
           :'<strong>'+fisa.neincadrate+'</strong> caz(uri) nu se pot incadra automat — lipseste locul debutului, lipseste data internarii la un debut in spital, ultima externare e dupa debut sau, fara data externarii, la internarea cu innoptare in ultimele 12 saptamani raspunsul nu e „Nu”. In sinteza spitalului, cele ale pacientilor spitalizati intra la origine necunoscuta (Form H ECDC).')
      :(isEN?'<strong>'+fisa.neincadrate+'</strong> '+enPl(fisa.neincadrate,'case','cases')+' cannot be classified automatically — the onset place is missing, the admission date is missing for an in-hospital onset, or the last discharge is after the onset. They are counted in the total but not in any category of the unit sheet.'
           :'<strong>'+fisa.neincadrate+'</strong> caz(uri) nu se pot incadra automat — lipseste locul debutului, lipseste data internarii la un debut in spital, sau ultima externare e dupa debut. Intra in total, dar in nicio rubrica a fisei unitatii.'))+
      '</span></div>';
  }

  // Filtre
  h+='<div class="ac-filters">'+
    '<div class="fg"><label>'+(isEN?'Search':'Cauta')+'</label><input value="'+esc(_icdFilters.q)+'" placeholder="'+(isEN?'initials or notes':'initiale sau observatii')+'" oninput="_icdFilters.q=this.value;_icdRedrawTable()"></div>'+
    '<div class="fg"><label>'+(isEN?'Classification':'Incadrare')+'</label><select onchange="_icdSetFilter(\'cls\',this.value)"><option value="">'+(isEN?'All':'Toate')+'</option>'+
      ICD_CLASS.map(function(c){return '<option value="'+c.v+'"'+(_icdFilters.cls===c.v?' selected':'')+'>'+icdClassName(c.v)+'</option>'}).join('')+
      '<option value="_none"'+(_icdFilters.cls==='_none'?' selected':'')+'>'+(isEN?'Not classified':'Neincadrate')+'</option></select></div>'+
    '<div class="fg"><label>'+(isEN?'Source':'Sursa cazului')+'</label><select onchange="_icdSetFilter(\'src\',this.value)"><option value="">'+(isEN?'All':'Toate')+'</option>'+
      ICD_SOURCES.map(function(s){return '<option value="'+s.v+'"'+(_icdFilters.src===s.v?' selected':'')+'>'+_icdL(s)+'</option>'}).join('')+'</select></div>'+
  '</div>';

  // v0.13 - randul de actiuni: la stanga datele agregate, la dreapta exportul si actiunea principala
  h+='<div class="act-row">'+
      '<button class="btn bo bsm" onclick="icdEditLab()">'+(isEN?'Fill in samples tested':'Completeaza probele testate')+'</button>'+
    '<span class="act-sp"></span>'+
      '<button class="btn bw bsm" onclick="genICDUnitSheetWord()">'+(_icdEcdc()?(isEN?'Download hospital summary (Word)':'Descarca sinteza spitalului (Word)'):(isEN?'Download unit sheet (Word)':'Descarca fisa unitatii (Word)'))+'</button>'+
    '<button class="btn bp" onclick="editICD()">+ '+(isEN?'Add CDI case':'Adauga caz ICD')+'</button></div>';

  h+='<div id="icd-tbl">'+_icdTableHTML(all)+'</div>';

  // Fisa unitatii, pe scurt, ca sa se vada ce se trimite la DSP
  h+='<div class="pn icd-mt16"><div class="ph"><h3>'+(_icdEcdc()?(isEN?'Hospital summary — ECDC CDI surveillance':'Sinteza spitalului — supravegherea ECDC a ICD'):(isEN?'Unit sheet — what goes to the public health authority':'Fisa unitatii — ce se trimite la DSP'))+'</h3></div><div class="pb">'+
    '<table class="dt"><tbody>'+
    _icdRow(isEN?'Average beds':'Numar paturi (medie)',fisa.paturi)+
    _icdRow(isEN?'Discharges':'Numar externari',fisa.externati)+
    _icdRow(isEN?'Patient-days':'Numar zile-pacient',fisa.omZile)+
    (fh?_icdFormHRows(fh,isEN).map(function(x){return _icdRow(x[0],x[1])}).join('')+
      _icdRow(isEN?'Total stool samples tested':'Numar total probe de scaun testate',fisa.probeTestate)+
      _icdRow(isEN?'Positive stool samples':'Numar probe de scaun pozitive',fisa.probePozitive)+'</tbody></table>'+
      (fh.sum!==fh.total?'<div class="ib wrn icd-mt8-fs12"><span>'+(isEN?'Consistency check failed: the three rows add up to '+fh.sum+', the hospitalised cases are '+fh.total+'.':'Controlul nu iese: cele trei randuri dau '+fh.sum+', cazurile spitalizate sunt '+fh.total+'.')+'</span></div>':''):
    _icdRow(isEN?'Healthcare-associated CDI cases':'Cazuri ICD nosocomiale',fisa.nosocomiale)+
    _icdRow(isEN?'Community CDI cases':'Cazuri ICD comunitare',fisa.comunitare)+
    _icdRow(isEN?'Indeterminate-origin CDI cases':'Cazuri ICD de origine nedeterminata',fisa.nedeterminate)+
    _icdRow(isEN?'Recurrent CDI cases':'Cazuri ICD recurente',fisa.recurente)+
    _icdRow(isEN?'Total stool samples tested':'Numar total probe de scaun testate',fisa.probeTestate)+
    _icdRow(isEN?'Positive stool samples':'Numar probe de scaun pozitive',fisa.probePozitive)+
    '</tbody></table>')+
    '<div class="ib inf icd-mt10-fs12"><span>'+
      (_icdEcdc()?(isEN?'The total of tested samples is an indicator of <strong>testing intensity</strong>, not a denominator for incidence. Cases are classified as in the ECDC CDI surveillance protocol (v2.4): discharge 4-12 weeks before onset is <strong>unknown association</strong>, also when onset is within the first 2 days of admission; without a discharge date, a case is community-associated only with no overnight stay in a healthcare facility in the previous 12 weeks. The summary follows ECDC Form H: only hospitalised patients (source “Inpatient ward”), recurrences counted apart and not in the origin rows, cases of unknown origin or not classified counted with community-associated. A classification can be overridden in the case form.'
                     :'Totalul probelor testate e un indicator de <strong>intensitate a testarii</strong>, nu numitor de incidenta. Cazurile se incadreaza ca in protocolul ECDC de supraveghere a ICD (v2.4): externarea cu 4-12 saptamani inainte de debut inseamna <strong>asociere necunoscuta</strong>, si cand debutul e in primele 2 zile de internare; fara data externarii, un caz e comunitar doar daca nu a avut nicio internare cu innoptare in ultimele 12 saptamani. Sinteza urmeaza Form H ECDC: doar pacientii spitalizati (sursa „Sectie cu paturi”), recidivele numarate separat si nu in randurile de origine, cazurile de origine necunoscuta sau neincadrate numarate cu cele comunitare. Incadrarea se poate modifica manual in fisa cazului.')
      :(isEN?'The total of tested samples is an indicator of <strong>testing intensity</strong>, not a denominator for incidence. The classification of each case is validated by the public health epidemiologist.'
           :'Totalul probelor testate e un indicator de <strong>intensitate a testarii</strong>, nu numitor de incidenta. Incadrarea fiecarui caz o valideaza medicul epidemiolog din DSP.'))+
    '</span></div>'+
  '</div></div>';

  el.innerHTML=h;
}
// Randurile sintezei dupa Form H (editia EU), aceleasi pe pagina si in Word: HA, CA + origine necunoscuta (cu „din care”),
// recidivele, totalul de control si cazurile din afara numaratorului ECDC.
function _icdFormHRows(fh,isEN){
  return [
    [isEN?'Healthcare-associated CDI cases (recurrences excluded)':'Cazuri ICD asociate asistentei medicale (fara recidive)',fh.ha],
    [isEN?'Community-associated CDI cases and cases of unknown origin (recurrences excluded)':'Cazuri ICD comunitare si de origine necunoscuta (fara recidive)',fh.caUnk],
    [isEN?'— of which community-associated':'— din care comunitare',fh.ca],
    [isEN?'— of which unknown association':'— din care cu asociere necunoscuta',fh.ua],
    [isEN?'— of which not classified':'— din care neincadrate',fh.unk],
    [isEN?'Recurrent CDI cases':'Cazuri ICD recurente',fh.rec],
    [isEN?'Total CDI cases (= the three rows above, Form H consistency check)':'Total cazuri ICD (= cele trei randuri de mai sus, controlul Form H)',fh.sum],
    [isEN?'Cases outside the ECDC numerator (not hospitalised: emergency department, day hospital, outpatient clinic, external laboratory)':'Cazuri in afara numaratorului ECDC (nespitalizate: UPU / CPU, spitalizare de zi, ambulatoriu, laborator extern)',fh.outside]
  ];
}
function _icdRow(label,val){
  return '<tr><td>'+label+'</td><td class="icd-taright-b700-w130">'+
    (val===null||val===undefined||val===''?'—':fn(val))+'</td></tr>';
}

// Tabelul se redeseneaza SINGUR la cautare — nu render() global, ca sa nu se piarda focusul
// din campul in care userul inca scrie (regula din CLAUDE.md).
function _icdRedrawTable(){
  var box=document.getElementById('icd-tbl');if(!box)return;
  ga('icd_cases').then(function(rows){
    var all=rows.filter(function(r){return r.kind==='case'&&r.year===A.year});
    box.innerHTML=_icdTableHTML(all);
  });
}
function _icdTableHTML(all){
  const isEN=CFG.lang==='en';
  var data=all.filter(function(r){
    if(_icdFilters.src&&r.source!==_icdFilters.src)return false;
    if(_icdFilters.cls){
      var c=icdClassOf(r);
      if(_icdFilters.cls==='_none'){if(c)return false}
      else if(c!==_icdFilters.cls)return false;
    }
    if(_icdFilters.q){
      var q=_icdFilters.q.toLowerCase();
      var f=[r.patient_initials||'',r.notes||'',icdSourceName(r.source),r.reg_number||''];
      if(!f.some(function(x){return String(x).toLowerCase().indexOf(q)>=0}))return false;
    }
    return true;
  }).sort(function(a,b){return (b.date_onset||'').localeCompare(a.date_onset||'')});

  if(all.length===0){
    // 0.35 (A2), verificata pe protocolul ECDC v2.4 la 0.36 (C14-3): protocolul numara doar pacientii spitalizati („Numerator data are
    // collected for all hospitalised patients that meet the definition of CDI [...] Exclusion criteria: • day cases, e.g. one day surgery;
    // patients in the emergency room; dialysis patients (outpatients).”), oricare le-ar fi originea, si recidivele. Fraza din 0.35 („toate
    // cazurile diagnosticate in spital”) era mai larga decat textul. Enumerarea surselor din registru e a metodologiei nationale si ramane
    // doar sub regulile RO; in editia EU cazurile din acele surse se pot inregistra, dar stau in afara sintezei (icdFormH, D10).
    return '<div class="es"><p>'+(isEN?'No CDI case recorded for ':'Niciun caz ICD inregistrat pentru ')+A.year+'.</p>'+
      '<p class="icd-fs12-ctxtL">'+(_icdEcdc()?(isEN?'The ECDC CDI surveillance protocol counts the CDI cases of <strong>hospitalised</strong> patients, whatever their origin (healthcare-associated, community-associated, unknown association), and the recurrences; day cases, emergency department patients and outpatient dialysis are excluded. Cases from those sources can still be recorded here: they stay outside the hospital summary.'
        :'Protocolul ECDC de supraveghere a ICD numara cazurile de ICD ale pacientilor <strong>spitalizati</strong>, oricare le-ar fi originea (asociate asistentei medicale, comunitare, cu asociere necunoscuta), si recidivele; spitalizarea de zi, pacientii din urgenta si dializa din ambulatoriu nu intra. Cazurile din aceste surse se pot inregistra si aici: raman in afara sintezei spitalului.'):
      (isEN?'The order requires <strong>all</strong> CDI cases, not only the healthcare-associated ones — including those diagnosed in the emergency department, day hospitalisation or an external laboratory.'
        :'Ordinul cere <strong>toate</strong> cazurile ICD, nu doar cele nosocomiale — inclusiv cele diagnosticate in UPU, in spitalizare de zi sau la un laborator extern.'))+'</p>'+
      '<button class="btn bp" onclick="editICD()">+ '+(isEN?'Add the first case':'Adauga primul caz')+'</button>'+_esTail(null,'icd')+'</div>';
  }
  if(data.length===0)return '<div class="es"><p>'+(isEN?'No case matches the filters.':'Niciun caz nu corespunde filtrelor.')+'</p></div>';

  var h='<div class="pn"><div class="pb icd-oxauto"><table class="dt"><thead><tr>'+
    '<th>#</th><th>'+(isEN?'Onset':'Debut')+'</th><th>'+(isEN?'Patient':'Pacient')+'</th><th>'+(isEN?'Source':'Sursa')+'</th>'+
    '<th>'+(isEN?'Classification':'Incadrare')+'</th><th>'+(isEN?'Test':'Test')+'</th><th>'+(isEN?'Rec.':'Rec.')+'</th><th>'+(isEN?'Actions':'Actiuni')+'</th></tr></thead><tbody>';
  data.forEach(function(r,i){
    var c=icdClassOf(r);
    var rec=icdRecOf(r);
    var t=ICD_TESTS.find(function(x){return x.v===r.test_type});
    h+='<tr><td>'+(i+1)+'</td>'+
      '<td class="icd-fs11">'+esc(fmtDate(r.date_onset))+'</td>'+
      '<td><strong>'+esc(r.patient_initials||'—')+'</strong>'+(r.age?'<br><span class="icd-fs11-ctxtL">'+esc(String(r.age))+(r.sex?' · '+esc(r.sex):'')+'</span>':'')+'</td>'+
      '<td class="icd-fs11">'+esc(icdSourceName(r.source))+(r.section?'<br><span class="icd-fs11-ctxtL">'+esc(rSec(r.section))+'</span>':'')+(r.reg_number?'<br><span class="icd-fs11-ctxtL">'+esc(icdRegLabel(r.source))+': '+esc(r.reg_number)+'</span>':'')+'</td>'+
      '<td><span class="bdg '+icdClassCls(c)+'">'+(c?esc(icdClassName(c)):(isEN?'not classified':'neincadrat'))+'</span>'+
        (r.classification_manual?'<br><span class="icd-fs11-ctxtL">'+(isEN?'set manually':'pus manual')+'</span>':'')+'</td>'+
      '<td class="icd-fs11">'+(t?esc(_icdL(t)):'—')+'</td>'+
      '<td>'+(rec?'<span class="bdg bdg-a">'+(isEN?'yes':'da')+'</span>':'—')+'</td>'+
      '<td class="act"><button onclick="editICD('+_jsArg(r.id)+')" title="'+T('btn_edit')+'">&#9998;</button>'+'<button onclick="genICDCaseWord('+_jsArg(r.id)+')" title="'+(isEN?'Case record (Word)':'Fisa de caz (Word)')+'">'+ico('file-text','solo')+'</button>'+
        '<button onclick="delRec(\'icd_cases\','+_jsArg(r.id)+')" title="'+T('btn_delete')+'">'+ico('trash-2','solo')+'</button></td></tr>';
  });
  return h+'</tbody></table></div></div>';
}

// ═══ DIALOG CAZ ═══
async function editICD(id){
  const isEN=CFG.lang==='en';
  let r=id?(await ga('icd_cases')).find(function(x){return x.id===id}):null;if(r)_editRemember('icd_cases',r);   // v13.98
  // Fisele IAAM din acelasi an, pentru selectorul de legatura. Doar cele confirmate.
  const iaamList=(await ga('iaam')).filter(function(x){return x.year===A.year&&x.classification!=='infirmat'});
  if(!r)r={source:'',onset_place:'',test_type:'',risk:{}};
  const risk=r.risk||{};
  const opt=function(arr,sel){return arr.map(function(o){return '<option value="'+o.v+'"'+(sel===o.v?' selected':'')+'>'+esc(_icdL(o))+'</option>'}).join('')};

  openM(id?(isEN?'Edit CDI case':'Editare caz ICD'):(isEN?'New CDI case':'Caz ICD nou'),
    // Sursa e PRIMUL camp: ea decide daca sectia are sens, nu invers.
    '<div class="fr"><div class="fg"><label>'+(isEN?'Case source':'Sursa cazului')+' *</label>'+
      '<select id="f-icd-src" onchange="_icdToggleSection()"><option value="">—</option>'+opt(ICD_SOURCES,r.source)+'</select></div>'+
      // Numarul de inregistrare isi schimba eticheta dupa sursa (FO / SZ / CPU / buletin).
      '<div class="fg"><label id="f-icd-reglbl">'+esc(icdRegLabel(r.source))+'</label>'+
      '<input id="f-icd-reg" value="'+esc(r.reg_number||'')+'"></div></div>'+
    '<div class="fr"><div class="fg" id="f-icd-secwrap" style="'+(icdHasSection(r.source)?'':'display:none')+'"><label>'+(isEN?'Structure':'Structura')+'</label>'+
      '<select id="f-icd-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div>'+
      '<div class="fg"></div></div>'+

    '<div class="fr3"><div class="fg"><label>'+(isEN?'Initials':'Initiale')+'</label><input id="f-icd-ini" value="'+esc(r.patient_initials||'')+'" placeholder="A.B."></div>'+
      '<div class="fg"><label>'+(isEN?'Age':'Varsta')+'</label><input type="number" id="f-icd-age" value="'+esc(r.age!=null?String(r.age):'')+'" min="0" max="120"></div>'+
      '<div class="fg"><label>'+(isEN?'Sex':'Sex')+'</label><select id="f-icd-sex"><option value="">—</option>'+
        ['M','F'].map(function(s){return '<option value="'+s+'"'+(r.sex===s?' selected':'')+'>'+s+'</option>'}).join('')+'</select></div></div>'+

    '<div class="fr"><div class="fg"><label>'+(isEN?'Onset date':'Data debutului')+' *</label><input type="date" id="f-icd-onset" value="'+esc(r.date_onset||'')+'" onchange="_icdPreview()"></div>'+
      '<div class="fg"><label>'+(isEN?'Onset place':'Locul debutului')+'</label><select id="f-icd-place" onchange="_icdPreview()"><option value="">—</option>'+
        '<option value="spital"'+(r.onset_place==='spital'?' selected':'')+'>'+(isEN?'In hospital':'In spital')+'</option>'+
        '<option value="domiciliu"'+(r.onset_place==='domiciliu'?' selected':'')+'>'+(isEN?'At home':'La domiciliu')+'</option></select></div></div>'+

    '<div class="fr"><div class="fg"><label>'+(isEN?'Admission date (if onset in hospital)':'Data internarii (daca debutul e in spital)')+'</label><input type="date" id="f-icd-adm" value="'+esc(r.date_admission||'')+'" onchange="_icdPreview()"></div>'+
      '<div class="fg"><label>'+(_icdEcdc()?(isEN?'Last discharge (after an overnight stay)':'Data ultimei externari (dupa o internare cu innoptare)'):(isEN?'Last discharge date':'Data ultimei externari'))+'</label><input type="date" id="f-icd-disch" value="'+esc(r.date_last_discharge||'')+'" onchange="_icdPreview()"></div></div>'+
    // 0.36 (C14, D4) - protocolul ECDC: fara data externarii, „comunitar” cere ca pacientul sa nu fi avut nicio internare cu
    // innoptare in cele 12 saptamani dinaintea debutului. Campul exista doar in editia EU; cheile salvate nu / da / necunoscut.
    (_icdEcdc()?'<div class="fr"><div class="fg"><label>'+(isEN?'Overnight stay in a healthcare facility in the 12 weeks before onset':'Internare cu innoptare intr-o unitate sanitara in cele 12 saptamani dinaintea debutului')+'</label>'+
      '<select id="f-icd-stay" onchange="_icdPreview()"><option value="">—</option>'+ICD_STAY.map(function(o){return '<option value="'+o.v+'"'+(r.prev_stay_12w===o.v?' selected':'')+'>'+esc(icdStayLabel(o.v))+'</option>'}).join('')+'</select></div>'+
      '<div class="fg"></div></div>':'')+
    // `.ib` e display:flex, deci FIECARE copil direct devine coloana — si un nod de text neinvelit
    // e si el copil. Textul cu <strong> in mijloc iesea in 5 coloane inguste, cu etichetele strivite
    // la 32-48px. De aceea continutul sta intr-un singur <span>: flex-ul primeste un copil, iar
    // textul curge normal in interiorul lui. Orice caseta .ib cu marcaj inline are nevoie de asta.
    '<div class="ib inf icdd-fs11-mb10"><span>'+
      (_icdEcdc()?(isEN?'Admission = day 1. <strong>Onset in hospital on day 3 or later</strong>: healthcare-associated. <strong>Onset at home or on day 1–2</strong>: the last discharge after an overnight stay decides — under 4 weeks = healthcare-associated, 4–12 weeks = unknown association, over 12 weeks = community-associated. Without a discharge date, the case is community-associated only if there was <strong>no</strong> overnight stay in a healthcare facility in the 12 weeks before onset; “Yes” without a date, or “Unknown”, leaves it unclassified. Day hospital and outpatient visits do not count (ECDC CDI surveillance protocol v2.4).'
           :'Internarea = ziua 1. <strong>Debut in spital din ziua 3</strong>: nosocomial (asociat asistentei medicale). <strong>Debut la domiciliu sau in ziua 1–2</strong>: decide ultima externare dupa o internare cu innoptare — sub 4 saptamani = nosocomial, 4–12 saptamani = asociere necunoscuta, peste 12 saptamani = comunitar. Fara data externarii, cazul e comunitar doar daca <strong>nu</strong> a avut nicio internare cu innoptare in cele 12 saptamani dinaintea debutului; „Da” fara data sau „Necunoscut” il lasa neincadrat. Spitalizarea de zi si consultatiile din ambulatoriu nu se socotesc (protocolul ECDC de supraveghere a ICD, v2.4).'):
      (isEN?'The last discharge date decides the classification, but the scale differs by onset place. <strong>Onset at home</strong>: under 4 weeks since discharge = healthcare-associated, 4–12 weeks = indeterminate, over 12 weeks = community. <strong>Onset in hospital within 48h</strong>: healthcare-associated only if the patient was hospitalised in the last 4 weeks, otherwise community — "indeterminate" does not apply here. Without the discharge date, a case with onset at home counts as community.'
           :'Data ultimei externari decide incadrarea, dar scala difera dupa locul debutului. <strong>Debut la domiciliu</strong>: sub 4 saptamani de la externare = nosocomial, 4–12 saptamani = nedeterminat, peste 12 saptamani = comunitar. <strong>Debut in spital sub 48h</strong>: nosocomial doar daca a mai fost spitalizat in ultimele 4 saptamani, altfel comunitar — „nedeterminat" nu se aplica aici. Fara data externarii, un caz cu debut la domiciliu se considera comunitar.'))+'</span></div>'+

    '<div id="f-icd-preview" class="icdd-mb10"></div>'+

    '<div class="fr"><div class="fg"><label>'+(isEN?'Confirmation test':'Test de confirmare')+'</label><select id="f-icd-test"><option value="">—</option>'+opt(ICD_TESTS,r.test_type)+'</select></div>'+
      // 0.36 (C14, D6) - editia EU: recidiva numai dupa debutul episodului anterior (Form C); sfarsitul episodului (regula RO) nu
      // apare, iar valoarea lui salvata se pastreaza la salvare (saveICD)
      (_icdEcdc()?'<div class="fg"><label>'+(isEN?'Onset of previous episode (recurrence: more than 2 and less than 8 weeks)':'Debutul episodului anterior (recidiva: peste 2 si sub 8 saptamani)')+'</label><input type="date" id="f-icd-prevon" value="'+esc(r.prev_episode_onset||'')+'" onchange="_icdPreview()"></div></div>'
      :'<div class="fg"><label>'+(isEN?'End of previous episode (for recurrence)':'Sfarsitul episodului anterior (pentru recidiva)')+'</label><input type="date" id="f-icd-prev" value="'+esc(r.prev_episode_end||'')+'" onchange="_icdPreview()"></div></div>')+

    '<div class="fg"><label>'+(isEN?'Risk factors':'Factori de risc')+'</label><div class="icdd-dgrid-grid1fr_1fr-g4-fs12">'+
      ICD_RISK.map(function(f){return '<label class="icdd-dflex-aicenter-g6-b400"><input type="checkbox" id="f-icd-rk-'+f.k+'"'+(risk[f.k]?' checked':'')+'> '+esc(_icdL(f))+'</label>'}).join('')+
    '</div></div>'+

    '<div class="fr3"><div class="fg"><label>'+(isEN?'Pseudomembranous colitis':'Colita pseudomembranoasa')+'</label><select id="f-icd-colo"><option value="">—</option>'+
      '<option value="da"'+(r.colonoscopy==='da'?' selected':'')+'>'+(isEN?'yes':'da')+'</option><option value="nu"'+(r.colonoscopy==='nu'?' selected':'')+'>'+(isEN?'no':'nu')+'</option></select></div>'+
      '<div class="fg"><label>'+(isEN?'Histopathology':'Histopatologie')+'</label><select id="f-icd-histo"><option value="">—</option>'+
      '<option value="da"'+(r.histopathology==='da'?' selected':'')+'>'+(isEN?'yes':'da')+'</option><option value="nu"'+(r.histopathology==='nu'?' selected':'')+'>'+(isEN?'no':'nu')+'</option></select></div>'+
      '<div class="fg"><label>'+(isEN?'Complicated CDI':'ICD complicat')+'</label><select id="f-icd-compl"><option value="">—</option>'+
      '<option value="da"'+(r.complicated==='da'?' selected':'')+'>'+(isEN?'yes':'da')+'</option><option value="nu"'+(r.complicated==='nu'?' selected':'')+'>'+(isEN?'no':'nu')+'</option></select></div></div>'+

    '<div class="fr"><div class="fg"><label>'+(isEN?'Override classification (optional)':'Incadrare manuala (optional)')+'</label>'+
      '<select id="f-icd-manual"><option value="">'+(isEN?'— use the automatic one —':'— foloseste incadrarea automata —')+'</option>'+opt(ICD_CLASS,r.classification_manual)+'</select></div>'+
      // Selector, nu text liber: o referinta scrisa de mana nu se poate verifica si nu duce nicaieri.
      // Cu id-ul fisei, cazul nosocomial din registru si fisa IAAM raman legate verificabil.
      '<div class="fg"><label>'+(isEN?'Linked HAI record (optional)':'Fisa IAAM legata (optional)')+'</label>'+
      '<select id="f-icd-iaam">'+_icdIaamOptions(iaamList,r.iaam_ref)+'</select></div></div>'+

    '<div class="fg"><label>'+(isEN?'Notes':'Observatii')+'</label><textarea id="f-icd-notes" rows="2">'+esc(r.notes||'')+'</textarea></div>',
  '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button><button class="btn bp" onclick="saveICD('+_jsArg(id||null)+')">'+T('btn_save')+'</button>');
  setTimeout(function(){_icdPreview();attachDirtyTracking()},60);
}
// Formularul se muleaza pe sursa: eticheta numarului de inregistrare se schimba (FO / SZ / CPU /
// buletin), iar selectorul de structura apare doar acolo unde exista una in configurare — sectii,
// spitalizare de zi si cabinete de ambulatoriu. Pentru CPU/UPU si pentru laboratorul extern nu are
// ce alege, deci nu-l aratam ca sa nu para un camp neconpletat.
function _icdToggleSection(){
  var s=document.getElementById('f-icd-src');if(!s)return;
  var w=document.getElementById('f-icd-secwrap');
  if(w)w.style.display=icdHasSection(s.value)?'':'none';
  var lbl=document.getElementById('f-icd-reglbl');
  if(lbl)lbl.textContent=icdRegLabel(s.value);
}
// Previzualizarea incadrarii, live, ca userul sa vada CE produc datele introduse si sa observe
// imediat daca ii lipseste data ultimei externari. Doar zona de previzualizare se redeseneaza.
function _icdPreview(){
  var box=document.getElementById('f-icd-preview');if(!box)return;
  var v=function(id){var e=document.getElementById(id);return e?e.value:''};
  var draft={date_onset:v('f-icd-onset'),onset_place:v('f-icd-place'),
    date_admission:v('f-icd-adm'),date_last_discharge:v('f-icd-disch'),prev_episode_end:v('f-icd-prev'),prev_episode_onset:v('f-icd-prevon'),
    prev_stay_12w:v('f-icd-stay')||null};
  var c=icdClassify(draft),rec=icdIsRecurrence(draft);
  const isEN=CFG.lang==='en';
  // 0.36 (C14) - editia EU: data externarii si raspunsul despre internarea cu innoptare se contrazic; castiga data, aici doar se spune
  var conf=_icdEcdc()&&icdStayConflict(draft)?'<div class="ib wrn icdd-fs12-m6_0_0"><span>'+
    (isEN?'The discharge date and the answer on the overnight stay in the previous 12 weeks disagree; the classification follows the date.'
         :'Data externarii si raspunsul despre internarea cu innoptare in ultimele 12 saptamani nu se potrivesc; incadrarea urmeaza data.')+'</span></div>':'';
  // 0.36 (C14, D5b) - debutul anterior la mai putin de 14 zile: protocolul ECDC il socoteste acelasi episod, nu un caz nou
  var rep14=_icdEcdc()&&icdRepeatPositive(draft)?'<div class="ib wrn icdd-fs12-m6_0_0"><span>'+
    (isEN?'The previous episode started less than 14 days before this onset: for the ECDC protocol it is the same episode (a repeat positive), not a new case or a recurrence. Check the dates before saving.'
         :'Episodul anterior a inceput cu mai putin de 14 zile inainte de acest debut: pentru protocolul ECDC e acelasi episod (o proba pozitiva repetata), nu un caz nou si nici o recidiva. Verifica datele inainte de salvare.')+'</span></div>':'';
  if(!c){
    box.innerHTML='<div class="ib wrn icdd-fs12-m0">'+
      (_icdEcdc()?(isEN?'Not classifiable yet — fill in the onset date, the onset place, the admission date for onset in hospital and, without a discharge date, whether there was an overnight stay in the 12 weeks before onset (“No” = community-associated).'
                       :'Inca nu se poate incadra — completeaza data debutului, locul debutului, data internarii pentru debut in spital si, fara data externarii, daca a existat o internare cu innoptare in cele 12 saptamani dinaintea debutului („Nu” = comunitar).')
      :(isEN?'Not classifiable yet — fill in the onset date, the onset place and (for onset in hospital) the admission date.'
           :'Inca nu se poate incadra — completeaza data debutului, locul debutului si, pentru debut in spital, data internarii.'))+'</div>'+conf+rep14;
    return;
  }
  box.innerHTML='<div class="ib inf icdd-fs12-m0">'+
    (isEN?'Automatic classification: ':'Incadrare automata: ')+'<span class="bdg '+icdClassCls(c)+'">'+esc(icdClassName(c))+'</span>'+
    (rec?' &middot; <span class="bdg bdg-a">'+(isEN?'recurrence':'recidiva')+'</span>':'')+
    '</div>'+conf+rep14;
}

async function saveICD(id){
  const v=function(s){var e=document.getElementById(s);return e?e.value:''};
  // 0.36 (C14) - campurile care exista doar intr-o editie: existenta lor se citeste aici, inainte de primul await (regula 0.26: un
  // camp care nu e in formular nu se sterge la salvare, se pastreaza valoarea veche)
  const hasStay=!!document.getElementById('f-icd-stay'),hasPrevEnd=!!document.getElementById('f-icd-prev');
  const src=v('f-icd-src');
  if(!src){alert(_M('Selecteaza sursa cazului.'));return}
  const onset=v('f-icd-onset');
  if(!onset){alert(_M('Completeaza data debutului.'));return}
  var risk={};ICD_RISK.forEach(function(f){var e=document.getElementById('f-icd-rk-'+f.k);risk[f.k]=!!(e&&e.checked)});
  // Anul urmeaza DATA DEBUTULUI, nu bara de sus (regula A1-30).
  const rec={kind:'case',year:yearOfDate(onset),source:src,
    section:icdHasSection(src)?v('f-icd-sec'):'',reg_number:v('f-icd-reg').trim(),
    patient_initials:v('f-icd-ini').trim(),age:v('f-icd-age')!==''?+v('f-icd-age'):null,sex:v('f-icd-sex'),
    date_onset:onset,onset_place:v('f-icd-place'),
    date_admission:v('f-icd-adm'),date_last_discharge:v('f-icd-disch'),
    prev_episode_end:v('f-icd-prev'),test_type:v('f-icd-test'),
    risk:risk,colonoscopy:v('f-icd-colo'),histopathology:v('f-icd-histo'),complicated:v('f-icd-compl'),
    classification_manual:v('f-icd-manual'),iaam_ref:v('f-icd-iaam'),notes:v('f-icd-notes').trim()};
  if(_icdEcdc())rec.prev_episode_onset=v('f-icd-prevon');   // v0.15 EU - recidiva dupa debutul episodului anterior (ECDC)
  if(hasStay)rec.prev_stay_12w=v('f-icd-stay')||null;        // 0.36 (C14, D4): nu / da / necunoscut; necompletat = null
  rec.is_recurrence=icdIsRecurrence(rec);
  if(id){
    rec.id=id;
    // Pastram campurile interne ale inregistrarii existente (regula A1-15 / A1-33).
    if(!(await _editCheckConflict('icd_cases',id)))return;   // v13.98
    var ex=(await gaAll('icd_cases')).find(function(x){return x.id===id});
    if(ex)Object.keys(ex).forEach(function(k){if(k.charAt(0)==='_'&&!(k in rec))rec[k]=ex[k]});
    if(ex&&!hasStay&&ex.prev_stay_12w!=null)rec.prev_stay_12w=ex.prev_stay_12w;   // campul ascuns nu se sterge
    if(ex&&!hasPrevEnd&&ex.prev_episode_end)rec.prev_episode_end=ex.prev_episode_end;   // D6: idem, sfarsitul episodului in editia EU
  }
  await pt('icd_cases',rec);
  logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' CDI case — '+icdSourceName(rec.source):(id?'Editat':'Adaugat')+' caz ICD — '+icdSourceName(rec.source));
  toastSaved();closeM();render();
}

// ═══ TOTALURILE DE LABORATOR (probe de scaun) ═══
async function icdEditLab(){
  const isEN=CFG.lang==='en';
  const y=A.year;
  const r=(await ga('icd_cases')).find(function(x){return x.kind==='lab'&&x.year===y})||{};
  openM((isEN?'Stool samples tested — ':'Probe de scaun testate — ')+y,
    '<div class="ib inf icdd-fs12"><span>'+
      (isEN?'Two numbers the laboratory can provide for the whole year. They measure <strong>testing intensity</strong> — a low number of tests with a high positivity rate means under-testing, not a low incidence.'
           :'Doua numere pe care le poate da laboratorul pentru tot anul. Masoara <strong>intensitatea testarii</strong> — putine teste cu pozitivitate mare inseamna subtestare, nu incidenta mica.')+'</span></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Total stool samples tested':'Numar total probe de scaun testate')+'</label>'+
      '<input type="number" id="f-icdlab-t" min="0" value="'+esc(r.tested!=null?String(r.tested):'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Positive samples':'Numar probe pozitive')+'</label>'+
      '<input type="number" id="f-icdlab-p" min="0" value="'+esc(r.positive!=null?String(r.positive):'')+'"></div></div>',
  '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button><button class="btn bp" onclick="saveICDLab()">'+T('btn_save')+'</button>');
  setTimeout(function(){attachDirtyTracking()},60);
}
async function saveICDLab(){
  const y=A.year;
  const v=function(s){var e=document.getElementById(s);return e?e.value:''};
  const t=v('f-icdlab-t'),p=v('f-icdlab-p');
  if(t!==''&&p!==''&&(+p)>(+t)){alert(_M('Probele pozitive nu pot fi mai multe decat cele testate.'));return}
  // Id determinist pe an: doua calculatoare care completeaza acelasi an scriu aceeasi inregistrare,
  // deci merge-ul pe _modifiedAt decide, in loc sa creeze doua randuri de laborator pentru un an.
  const rec={id:'icdlab_'+y,kind:'lab',year:y,tested:t!==''?+t:null,positive:p!==''?+p:null};
  await pt('icd_cases',rec);
  toastSaved();closeM();render();
}

// ═══ RAPORT WORD — FISA UNITATII (Figura 1.3 din ordin) ═══
async function genICDUnitSheetWord(){
  showGen(T('gen_se_genereaza'));
  try{
    const isEN=CFG.lang==='en';
    const y=A.year;
    const f=await icdUnitSheet(y);
    const cases=(await ga('icd_cases')).filter(function(r){return r.kind==='case'&&r.year===y});
    var children=[];
    var title=_icdEcdc()?(isEN?'CDI hospital summary — ':'Sinteza ICD a spitalului — ')+y:(isEN?'CDI unit sheet — ':'Fisa unitatii ICD — ')+y;
    children.push(wH1(title));
    children.push(wP(CFG.hospital_name||'',{size:22,bold:true}));
    children.push(wSp(120));

    // Tabelul cerut de ordin, in ordinea din Figura 1.3
    var W=[6200,2800];
    // 0.36 (C14-3) - editia EU: randurile Form H (aceeasi lista ca pe pagina, _icdFormHRows)
    var randuri=f.formH?[
      [isEN?'Number of beds (average)':'Numar paturi (medie)',f.paturi],
      [isEN?'Number of discharges':'Numar externari',f.externati],
      [isEN?'Patient-days':'Numar zile pacienti',f.omZile]
    ].concat(_icdFormHRows(f.formH,isEN)).concat([
      [isEN?'Total stool samples tested':'Numar total probe de scaun testate',f.probeTestate],
      [isEN?'Positive stool samples':'Numar probe de scaun pozitive',f.probePozitive]
    ]):[
      [isEN?'Number of beds (average)':'Numar paturi (medie)',f.paturi],
      [isEN?'Number of discharges':'Numar externari',f.externati],
      [isEN?'Patient-days':'Numar zile pacienti',f.omZile],
      [isEN?'Healthcare-associated CDI cases':'Numar cazuri ICD nosocomiale',f.nosocomiale],
      [isEN?'Community-associated CDI cases':'Numar cazuri ICD comunitare',f.comunitare],
      [isEN?'Indeterminate-origin CDI cases':'Numar cazuri ICD de origine nedeterminata',f.nedeterminate],
      [isEN?'Recurrent CDI cases':'Numar cazuri ICD recurente',f.recurente],
      [isEN?'Total stool samples tested':'Numar total probe de scaun testate',f.probeTestate],
      [isEN?'Positive stool samples':'Numar probe de scaun pozitive',f.probePozitive]
    ];
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W,rows:[
      wTblHead([isEN?'Indicator':'Indicator',isEN?'Value':'Valoare'],W)
    ].concat(randuri.map(function(x,i){
      return wTblRow([x[0],(x[1]===null||x[1]===undefined||x[1]==='')?'—':fn(x[1])],W,i%2===1);
    }))}));
    children.push(wSp(160));

    // Indicatorii derivati — cu numitor lipsa raportat ca atare, niciodata 0
    children.push(wH1(isEN?'Derived indicators':'Indicatori derivati'));
    var W2=[6200,2800];
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W2,rows:[
      wTblHead([isEN?'Indicator':'Indicator',isEN?'Value':'Valoare'],W2),
      wTblRow([f.formH?(isEN?'Healthcare-associated incidence (recurrences excluded) / 10,000 patient-days':'Incidenta cazurilor asociate asistentei medicale (fara recidive) / 10.000 zile-pacient'):(isEN?'Healthcare-associated incidence / 10,000 patient-days':'Incidenta nosocomiala / 10.000 zile-pacient'),
        f.incidentaNoso===null?(isEN?'— (no patient-days recorded)':'— (fara om-zile inregistrate)'):indFmt(f.incidentaNoso)],W2),
      wTblRow([isEN?'Stool test positivity rate':'Rata de pozitivitate a testarii',
        f.pozitivitate===null?(isEN?'— (lab totals not filled in)':'— (totalurile de laborator necompletate)'):indFmt(f.pozitivitate,' %')],W2,true)
    ]}));
    children.push(wSp(120));
    var outN=f.incidentaNoso!==null?icdRateOutNote(f,isEN):'';
    if(outN)children.push(wP(outN,{size:18,bold:true}));
    children.push(wP(isEN
      ?'The total of tested samples is an indicator of testing intensity, not a denominator for incidence. A small number of tests with a high positivity rate indicates under-testing, not a low incidence.'
      :'Totalul probelor testate este un indicator de intensitate a testarii, nu numitor de incidenta. Un numar mic de teste cu pozitivitate mare indica subtestare, nu incidenta scazuta.',
      {size:18,italics:true}));
    if(_icdEcdc())children.push(wP(isEN
      ?'Classification as in the ECDC CDI surveillance protocol v2.4 (admission = day 1; only stays with an overnight stay count): healthcare-associated — onset in the hospital on day 3 or later, or onset in the community or on day 1-2 less than 4 weeks after a discharge; unknown association — discharge 4 to 12 weeks before onset; community-associated — no discharge and no overnight stay in a healthcare facility in the previous 12 weeks. Recurrence — onset more than 2 and less than 8 weeks (15 to 55 days) after the onset of the previous episode; under 14 days it is the same episode, not a new case.'
      :'Incadrare ca in protocolul ECDC de supraveghere a ICD, v2.4 (internarea = ziua 1; se socotesc doar internarile cu innoptare): asociata asistentei medicale — debut in spital din ziua 3, sau debut in comunitate ori in ziua 1-2 la mai putin de 4 saptamani de la o externare; asociere necunoscuta — externare cu 4-12 saptamani inainte de debut; comunitara — nicio externare si nicio internare cu innoptare in ultimele 12 saptamani. Recidiva — debut la peste 2 si sub 8 saptamani (15-55 de zile) dupa debutul episodului anterior; sub 14 zile e acelasi episod, nu un caz nou.',
      {size:18,italics:true}));

    if(f.neincadrate>0){
      children.push(wSp(120));
      children.push(wP((isEN?'Note: '+f.neincadrate:'Nota: '+(f.neincadrate===1?'1 caz nu a putut fi incadrat':roNum(f.neincadrate,'cazuri')+' nu au putut fi incadrate'))+(_icdEcdc()?(isEN
        ?' '+enPl(f.neincadrate,'case','cases')+' could not be classified (missing onset place or admission date, last discharge after the onset, or, without a discharge date, the overnight stay in the previous 12 weeks not answered “No”). Those of hospitalised patients are counted above with unknown origin (ECDC Form H).'
        :' (lipseste locul debutului sau data internarii, ultima externare e dupa debut sau, fara data externarii, la internarea cu innoptare in ultimele 12 saptamani raspunsul nu e „Nu”). Cele ale pacientilor spitalizati sunt numarate mai sus la origine necunoscuta (Form H ECDC).')
        :(isEN
        ?' '+enPl(f.neincadrate,'case','cases')+' could not be classified (missing onset place, admission date or last discharge date). '+(f.neincadrate===1?'It is':'They are')+' included in the total but in none of the categories above.'
        :' (lipseste locul debutului, data internarii sau data ultimei externari). '+(f.neincadrate===1?'Este inclus':'Sunt incluse')+' in total, dar in niciuna dintre rubricile de mai sus.')),
        {size:18,bold:true}));
    }

    // Defalcarea pe sursa cazului — arata de unde vin cazurile, inclusiv cele neinternate
    children.push(wPB());
    children.push(wH1(isEN?'Breakdown by case source':'Defalcare pe sursa cazului'));
    var W3=[5000,2000,2000];
    var perSursa={};
    cases.forEach(function(r){var k=r.source||'';perSursa[k]=(perSursa[k]||0)+1});
    var rows3=[wTblHead([isEN?'Source':'Sursa',isEN?'Cases':'Cazuri',isEN?'% of total':'% din total'],W3)];
    ICD_SOURCES.forEach(function(s,i){
      var n=perSursa[s.v]||0;
      rows3.push(wTblRow([_icdL(s),String(n),f.total>0?fp(n,f.total):'—'],W3,i%2===1));
    });
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W3,rows:rows3}));
    if(f.formH&&f.formH.outside>0){children.push(wSp(80));children.push(wP(isEN
      ?f.formH.outside+' '+enPl(f.formH.outside,'case','cases')+' outside the ECDC numerator: the ECDC CDI surveillance protocol counts only hospitalised patients (day cases, emergency department patients and outpatient dialysis are excluded), so these cases are in the register and in this breakdown, not in the hospital summary.'
      :roNum(f.formH.outside,'cazuri','caz')+' in afara numaratorului ECDC: protocolul ECDC de supraveghere a ICD numara doar pacientii spitalizati (spitalizarea de zi, pacientii din urgenta si dializa din ambulatoriu nu intra), deci aceste cazuri sunt in registru si in aceasta defalcare, nu in sinteza spitalului.',
      {size:18,italics:true}))}

    children.push(wPB());
    children.push(...wSigBlock());

    var docName=(_icdEcdc()?(isEN?'CDI_Hospital_Summary_':'Sinteza_ICD_'):(isEN?'CDI_Unit_Sheet_':'Fisa_Unitatii_ICD_'))+y;
    var doc=makeDoc(children,title,docName);
    var blob=await docx.Packer.toBlob(doc);
    saveAs(blob,docName+'.docx');
    hideGen();
  }catch(e){
    hideGen();
    console.error('ICD Word export error:',e);
    errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.');
  }
}

// Optiunile pentru legatura cu o fisa IAAM: initiale + sectie + data confirmarii, ca sa fie
// recunoscibila. Daca fisa legata nu mai exista (stearsa intre timp), pastram optiunea cu o
// eticheta explicita — altfel selectorul ar cadea tacit pe „fara legatura" si legatura s-ar
// pierde la prima re-salvare, fara ca nimeni sa observe.
function _icdIaamOptions(list,sel){
  const isEN=CFG.lang==='en';
  var h='<option value="">'+(isEN?'— no linked record —':'— fara fisa legata —')+'</option>';
  var gasit=false;
  (list||[]).forEach(function(x){
    if(x.id===sel)gasit=true;
    var et=[x.patient_initials||'?',rSec(x.section),fmtDate(x.date_confirmed||x.date_reported||'')].filter(Boolean).join(' · ');
    h+='<option value="'+esc(String(x.id))+'"'+(x.id===sel?' selected':'')+'>'+esc(et)+'</option>';
  });
  if(sel&&!gasit){
    h+='<option value="'+esc(String(sel))+'" selected>'+
      (isEN?'(linked record no longer exists)':'(fisa legata nu mai exista)')+'</option>';
  }
  return h;
}

// ═══ FISA DE CAZ INDIVIDUALA (Figura 1.2 din ordin) ═══
// Documentul care insoteste cazul: identificare, incadrare, factori de risc, confirmare.
// Fara nume, prenume sau CNP — regula GDPR a aplicatiei, confirmata de user la analiza ordinului.
async function genICDCaseWord(id){
  showGen(T('gen_se_genereaza'));
  try{
    const isEN=CFG.lang==='en';
    const r=(await ga('icd_cases')).find(function(x){return x.id===id});
    if(!r){hideGen();alert(_M('Inregistrarea nu mai exista.'));return}
    const cls=icdClassOf(r);
    const rec=icdRecOf(r);
    var children=[];
    var title=(isEN?'CDI case record — ':'Fisa de caz ICD — ')+(r.patient_initials||'—');
    children.push(wH1(title));
    children.push(wP(CFG.hospital_name||'',{size:22,bold:true}));
    children.push(wSp(120));

    const W=[3600,5400];
    const rand=function(et,val){return wTblRow([et,(val===null||val===undefined||val==='')?'—':String(val)],W)};
    const da=function(b){return b?(isEN?'yes':'da'):(isEN?'no':'nu')};

    // 1. Identificare — initiale, varsta, sex. Fara identificatori de pacient.
    children.push(wH1(isEN?'1. Identification':'1. Identificare',WC.navy));
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W,rows:[
      rand(isEN?'Patient initials':'Initiale pacient',r.patient_initials),
      rand(isEN?'Age':'Varsta',r.age),
      rand(isEN?'Sex':'Sex',r.sex),
      rand(isEN?'Case source':'Sursa cazului',icdSourceName(r.source)),
      rand(icdRegLabel(r.source),r.reg_number),
      rand(isEN?'Structure':'Structura',r.section?rSec(r.section):'')
    ]}));
    children.push(wSp(160));

    // 2. Incadrarea si datele care o produc — ca cititorul sa poata reface rationamentul
    children.push(wH1(isEN?'2. Classification':'2. Incadrarea cazului',WC.navy));
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W,rows:[
      rand(isEN?'Onset date':'Data debutului',fmtDate(r.date_onset)),
      rand(isEN?'Onset place':'Locul debutului',r.onset_place==='spital'?(isEN?'In hospital':'In spital'):(r.onset_place==='domiciliu'?(isEN?'At home':'La domiciliu'):'')),
      rand(isEN?'Admission date':'Data internarii',r.date_admission?fmtDate(r.date_admission):''),
      rand(isEN?'Last discharge date':'Data ultimei externari',r.date_last_discharge?fmtDate(r.date_last_discharge):''),
    ].concat(_icdEcdc()?[rand(isEN?'Overnight stay in a healthcare facility in the 12 weeks before onset':'Internare cu innoptare in cele 12 saptamani dinaintea debutului',icdStayLabel(r.prev_stay_12w))]:[]).concat([
      rand(isEN?'Classification':'Incadrare',cls?icdClassName(cls):(isEN?'not classifiable with the available data':'nu se poate incadra cu datele disponibile')),
      rand(isEN?'Classification set':'Incadrarea a fost',r.classification_manual?(isEN?'manually':'pusa manual'):(cls?(isEN?'computed automatically':'calculata automat'):'—')),
    // 0.36 (C14, D6) - editia EU judeca recidiva numai dupa debutul episodului anterior: sfarsitul lui nu intra in fisa
    ].concat(_icdEcdc()?[rand(isEN?'Onset of previous episode':'Debutul episodului anterior',r.prev_episode_onset?fmtDate(r.prev_episode_onset):'')]
      :[rand(isEN?'End of previous episode':'Sfarsitul episodului anterior',r.prev_episode_end?fmtDate(r.prev_episode_end):'')]).concat([
      rand(isEN?'Recurrence':'Recidiva',da(rec))
    ]))}));
    children.push(wSp(80));
    if(_icdEcdc())children.push(wP(isEN
      ?'Classification as in the ECDC CDI surveillance protocol v2.4 (only stays with an overnight stay count): healthcare-associated — onset in the facility on day 3 or later (admission = day 1), or onset in the community or within the first 2 days of admission less than 4 weeks after a discharge; community-associated — no discharge and no overnight stay in a healthcare facility in the previous 12 weeks; unknown association — discharge 4 to 12 weeks before onset. Recurrence — onset more than 2 and less than 8 weeks (15 to 55 days) after the onset of the previous episode; under 14 days it is the same episode, not a new case.'
      :'Incadrare ca in protocolul ECDC de supraveghere a ICD, v2.4 (se socotesc doar internarile cu innoptare): asociat asistentei medicale — debut in unitate in ziua 3 sau mai tarziu (internarea = ziua 1), sau debut in comunitate ori in primele 2 zile de internare la mai putin de 4 saptamani de la o externare; comunitar — nicio externare si nicio internare cu innoptare in ultimele 12 saptamani; asociere necunoscuta — externare cu 4-12 saptamani inainte de debut. Recidiva — debut la peste 2 si sub 8 saptamani (15-55 de zile) dupa debutul episodului anterior; sub 14 zile e acelasi episod, nu un caz nou.',
      {size:16,italics:true}));
    else children.push(wP(isEN
      ?'The classification is validated by the public health epidemiologist. Rules (national CDI surveillance methodology, case report form): healthcare-associated — onset in hospital at 48h or more after admission, or onset within the first 48h in a patient hospitalised less than 4 weeks earlier, or onset at home less than 4 weeks after discharge; community — onset at home more than 12 weeks after the last discharge, or onset in hospital within the first 48h of admission; indeterminate — onset at home 4 to 12 weeks after discharge.'
      :'Incadrarea se valideaza de catre medicul epidemiolog din DSP. Reguli (metodologia nationala de supraveghere a ICD, fisa de caz): nosocomial — debut in spital la 48h sau mai mult de la internare, sau debut in primele 48h la un pacient spitalizat in urma cu mai putin de 4 saptamani, sau debut la domiciliu la mai putin de 4 saptamani de la externare; comunitar — debut la domiciliu la mai mult de 12 saptamani de la ultima externare, sau debut in spital in primele 48 de ore de la internare; nedeterminat — debut la domiciliu la 4-12 saptamani de la externare.',
      {size:16,italics:true}));
    children.push(wSp(160));

    // 3. Confirmarea de laborator
    children.push(wH1(isEN?'3. Laboratory confirmation':'3. Confirmarea de laborator',WC.navy));
    var t=ICD_TESTS.find(function(x){return x.v===r.test_type});
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W,rows:[
      rand(isEN?'Confirmation test':'Test de confirmare',t?_icdL(t):''),
      // v0.16 - in engleza „da”/„nu” salvate se traduc (in romana valoarea ramane cum era scrisa)
      rand(isEN?'Pseudomembranous colitis (colonoscopy)':'Colita pseudomembranoasa (colonoscopie)',isEN?({da:'yes',nu:'no'}[r.colonoscopy]||r.colonoscopy):r.colonoscopy),
      rand(isEN?'Histopathology':'Histopatologie',r.histopathology),
      rand(isEN?'Complicated CDI':'ICD complicat',isEN?({da:'yes',nu:'no'}[r.complicated]||r.complicated):r.complicated)
    ]}));
    children.push(wSp(160));

    // 4. Factorii de risc din Figura 1.2
    children.push(wH1(isEN?'4. Risk factors':'4. Factori de risc',WC.navy));
    var risk=r.risk||{};
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W,
      rows:ICD_RISK.map(function(f,i){return wTblRow([_icdL(f),da(risk[f.k])],W,i%2===1,!!risk[f.k])})}));

    if(r.notes){
      children.push(wSp(160));
      children.push(wH1(isEN?'5. Notes':'5. Observatii',WC.navy));
      children.push(wP(r.notes,{size:20}));
    }

    children.push(wPB());
    children.push(...wSigBlock());

    var docName=(isEN?'CDI_Case_':'Fisa_Caz_ICD_')+
      String(r.patient_initials||'caz').replace(/[^a-zA-Z0-9]/g,'_')+'_'+(r.date_onset||'');
    var doc=makeDoc(children,title,docName);
    var blob=await docx.Packer.toBlob(doc);
    saveAs(blob,docName+'.docx');
    hideGen();
  }catch(e){
    hideGen();
    console.error('ICD case Word error:',e);
    errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.');
  }
}
