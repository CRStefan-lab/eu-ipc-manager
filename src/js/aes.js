// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Accidente cu Expunere la produse biologice (AES)
// ═════════════════════════════════════════════════════════════
// Store: 'aes_events', doua feluri de inregistrari separate prin `kind`:
//   kind:'event' — evenimentele de expunere (analiza circumstantelor, partea CPIAAM)
//   kind:'fig2'  — tabelul anual primit de la medicina muncii (id: 'aesfig2_YYYY')
//
// ═══ DELIMITAREA, LUATA DIN TEXTUL ORDINULUI — nu presupusa ═══
//
// Proiectul de ordin (transparenta decizionala), sectiunea „7.A. Metodologia de supraveghere a
// expunerii accidentale a personalului", imparte explicit sarcinile. Citate verbatim, ca sa nu
// fie nevoie ca sesiunea urmatoare sa le reconstituie din memorie:
//
//   „Reprezentantul CPIAAM/SPIAAM — care participa la ANALIZA CIRCUMSTANTELOR incidentului,
//    la EVALUAREA FACTORILOR DE RISC si la IMPLEMENTAREA MASURILOR DE PREVENIRE."
//
//   „Medicul de medicina muncii / medicul desemnat — care realizeaza evaluarea expunerii,
//    recomanda si administreaza profilaxia post-expunere, completeaza fisa de incident,
//    stabileste calendarul monitorizarii si inchide cazul."
//
//   Atributiile medicului de medicina muncii, lit. (a): „inregistreaza evenimentul in REGISTRUL
//   PROPRIU al expunerilor accidentale la produse biologice"; lit. (g): „face analiza SEMESTRIALA
//   a cazurilor"; lit. (h): „intocmeste si transmite ANUAL catre directia de sanatate publica
//   situatia centralizata a accidentelor de expunere la produse biologice si a vaccinarilor
//   impotriva VHB [...] IN COLABORARE CU seful/coordonatorul SPIAAM/CPIAAM, si anual completeaza
//   evidenta vaccinarilor personalului medico-sanitar expus [...] SI O TRIMITE la serviciul/
//   compartimentul/medicul responsabil pentru prevenirea IAAM."
//
// DECI: registrul propriu, evaluarea, profilaxia, monitorizarea, seroconversia, inchiderea cazului
// si analiza semestriala sunt ale MEDICINEI MUNCII. Aplicatia nu le tine si nu le dubleaza.
// Partea CPIAAM e analiza circumstantelor si a factorilor de risc, plus colaborarea la situatia
// anuala. Tabelul din Figura 2 VINE la CPIAAM completat — deci se introduce ca total agregat,
// exact ca om-zilele din Statistici Spital, nu se calculeaza aici.
//
// NU SE ADAUGA AICI, niciodata: nume, prenume, CNP, serologia persoanei expuse sau a pacientului
// sursa, statusul vaccinal individual, decizia de profilaxie, calendarul de monitorizare.
//
// FISA OFICIALA CERE CNP (Figura 1, „DATE PERSOANA EXPUSA": Initiale, CNP, Data nasterii, Sex).
// Userul a decis ca aplicatia nu stocheaza CNP — vezi constatarea 1 din PLAN_ALINIERE_OMS_NOU.md.
// Consecinta, spusa pe fata si in interfata: aplicatia NU produce fisa oficiala completa, ci doar
// partea CPIAAM. Anexa 5 cere „cod intern" in loc de CNP, si aia e varianta pe care o folosim aici
// (constatarea 2 din plan — merita depusa ca observatie la consultarea publica).
//
// De ce exista totusi un identificator: regasirea fisei cand intreaba DSP, evitarea dublarii la
// centralizare, si depistarea EXPUNERILOR REPETATE la acelasi cod, care e semnal IPC real.
// Cheia care leaga codul de persoana ramane la medicina muncii, NU in aplicatie.
//
// ═══ DOUA REGIMURI DE RAPORTARE, SI AMANDOUA CONTEAZA ═══
//
// Ord. 1101/2016 — ORDINUL IN VIGOARE. Citat adus de user, verbatim:
//   „colecteaza si trimite fisele de raportare a expunerii accidentale a personalului
//    medico-sanitar, de ingrijire si auxiliar la produse biologice, completate, LUNAR, PANA IN
//    DATA DE 5 A LUNII pentru luna anterioara, directiei de sanatate publica judetene si a
//    municipiului Bucuresti"
//
// Proiectul de ordin (transparenta decizionala) muta asta: medicul de medicina muncii transmite
// situatia centralizata ANUAL, „in colaborare cu seful/coordonatorul SPIAAM/CPIAAM", iar DSP
// centralizeaza fisele trimestrial.
//
// GRESEALA MEA, notata ca sa nu se repete: citisem proiectul si am „corectat" planul de aliniere,
// crezand ca „lunar pana in 5" e o scapare de memorie. Nu era — e textul in vigoare. Un proiect
// in consultare nu inlocuieste ordinul aplicabil. De aceea modulul tine AMBELE: circuitul lunar
// al fisei (primita / validata / transmisa) plus lista lunara pentru DSP, cerute de 1101, SI
// analiza anuala plus tabelul agregat, cerute de proiect. Cand proiectul intra in vigoare, nu se
// pierde nimic — se foloseste mai putin.

// Categoriile din Figura 2 a ordinului, in ordinea din tabel. `fig2` marcheaza randurile care
// apar in tabelul oficial — restul sunt adaugate de noi pentru analiza si se raporteaza la „alte".
const AES_CATEG=[
  {v:'medic',      ro:'Medic',                   en:'Physician',            fig2:true},
  {v:'asistent',   ro:'Asistent medical',        en:'Nurse',                fig2:true},
  {v:'ingrijire',  ro:'Personal de ingrijire',   en:'Nursing care staff',   fig2:true},
  {v:'auxiliar',   ro:'Personal auxiliar',       en:'Auxiliary staff',      fig2:true},
  {v:'laborator',  ro:'Personal de laborator',   en:'Laboratory staff'},
  {v:'student',    ro:'Student / elev practica', en:'Student / trainee'},
  {v:'altul',      ro:'Alta categorie',          en:'Other'}
];
// Mecanismul — cele cinci categorii din fisa oficiala (rubrica „MECANISMUL EXPUNERII ACCIDENTALE").
// Spune CINE a produs accidentul.
const AES_MECANISM=[
  {v:'auto',       ro:'Autoaccidentare',                                  en:'Self-inflicted'},
  {v:'pacient',    ro:'Accidentare de catre un pacient',                  en:'Caused by a patient'},
  {v:'coleg',      ro:'Accidentare de catre un coleg',                    en:'Caused by a colleague'},
  {v:'colectare',  ro:'Prin colectare-transport de deseuri intepatoare',  en:'During sharps waste collection/transport'},
  {v:'altul',      ro:'Alt mecanism',                                     en:'Other mechanism'}
];
// Momentul — NU e in fisa oficiala. E analiza CPIAAM ceruta de sectiunea E („analiza
// circumstantelor"), si e campul care spune UNDE se rupe procesul, deci unde se intervine.
const AES_MOMENT=[
  {v:'in_folosire',    ro:'In timpul folosirii la pacient',        en:'During use on the patient'},
  {v:'dupa_folosire',  ro:'Dupa folosire, inainte de eliminare',   en:'After use, before disposal'},
  {v:'la_eliminare',   ro:'La eliminarea in cutie',                en:'While disposing into the container'},
  {v:'recapisonare',   ro:'La recapisonarea acului',               en:'While recapping the needle'},
  {v:'transfer',       ro:'La transferul intre maini / pe tava',   en:'While passing or transferring'},
  {v:'curatenie',      ro:'La curatenie / manipularea deseurilor', en:'During cleaning / waste handling'},
  {v:'altul',          ro:'Alt moment',                            en:'Other'}
];
const AES_MANEVRA=[
  {v:'rutina',  ro:'Manevra de rutina',   en:'Routine procedure'},
  {v:'urgenta', ro:'Situatie de urgenta', en:'Emergency situation'}
];
const AES_LEZIUNE=[
  {v:'superficiala', ro:'Superficiala', en:'Superficial'},
  {v:'profunda',     ro:'Profunda',     en:'Deep'}
];
const AES_LOC_CONTACT=[
  {v:'mucoase',   ro:'Mucoase',            en:'Mucous membranes'},
  {v:'teg_intact',ro:'Tegumente intacte',  en:'Intact skin'},
  {v:'teg_lezat', ro:'Tegumente lezate',   en:'Non-intact skin'}
];
// EPP — lista din rubrica „PREVENIREA" a fisei oficiale.
const AES_EPP=[
  {v:'manusi',    ro:'Manusi',          en:'Gloves'},
  {v:'masca',     ro:'Masca',           en:'Mask'},
  {v:'halat',     ro:'Halat',           en:'Gown'},
  {v:'protector', ro:'Protector facial',en:'Face shield'}
];
// Dispozitivul — nu e in fisa oficiala ca lista inchisa, dar evaluarea incidentului cere „tipul
// instrumentului/materialului implicat (ac, bisturiu, eprubeta, sistem de recoltare, echipament
// laborator etc.)". Lista urmeaza exemplele din text.
const AES_DISPOZITIV=[
  {v:'ac',        ro:'Ac (seringa, recoltare, perfuzie)', en:'Needle (syringe, blood draw, IV)'},
  {v:'ac_sutura', ro:'Ac de sutura',                      en:'Suture needle'},
  {v:'bisturiu',  ro:'Bisturiu / lama',                   en:'Scalpel / blade'},
  {v:'eprubeta',  ro:'Eprubeta / sistem de recoltare',    en:'Tube / blood collection system'},
  {v:'echip_lab', ro:'Echipament de laborator',           en:'Laboratory equipment'},
  {v:'sticla',    ro:'Sticla sparta (fiola, flacon)',     en:'Broken glass (ampoule, vial)'},
  {v:'fara',      ro:'Fara dispozitiv (stropire, contact)',en:'No device (splash, contact)'},
  {v:'altul',     ro:'Alt instrument / material',         en:'Other instrument / material'}
];
// Cele cinci optiuni din rubrica „Status vaccinal HVB" a fisei oficiale (Figura 1, Anexa 3).
// SINGURA data de sanatate individuala pe care aplicatia o tine despre un angajat, si e aici pentru
// ca ordinul o da explicit CPIAAM: „inregistreaza vaccinarea antihepatita B a persoanei expuse",
// „urmareste vaccinarea persoanei expuse si finalizarea schemei de vaccinare", „transmite situatia
// vaccinarilor persoanelor expuse [...] medicului de medicina muncii". Nu se poate urmari
// finalizarea unei scheme fara sa stii de unde a pornit. Restul evidentei vaccinale a personalului
// ramane la medicina muncii — vezi „Scop si limite" din CLAUDE.md.
const AES_STATUS_VACC=[
  {v:'completa',   ro:'Vaccinare completa (3 doze)', en:'Complete (3 doses)'},
  {v:'incompleta', ro:'Vaccinare incompleta',        en:'Incomplete'},
  {v:'in_curs',    ro:'In curs de vaccinare',        en:'Vaccination in progress'},
  {v:'nevaccinat', ro:'Nevaccinat',                  en:'Not vaccinated'},
  {v:'necunoscut', ro:'Necunoscut',                  en:'Unknown'}
];
const AES_DA_NU=[
  {v:'da', ro:'Da', en:'Yes'},
  {v:'nu', ro:'Nu', en:'No'}
];
const AES_DA_NU_NA=[
  {v:'da',      ro:'Da',            en:'Yes'},
  {v:'nu',      ro:'Nu',            en:'No'},
  {v:'nu_stiu', ro:'Nu se stie',    en:'Unknown'}
];
function _aesL(o){return (CFG.lang==='en'&&o&&o.en)?o.en:(o?o.ro:'')}
// v0.15 EU - editia europeana citeaza Directiva 2010/32/UE in locul circuitului din Ord. 1101/2016 (decizia userului b6)
// 0.35 (A1) - in ramura EU (methods.aes==='eu') textele citeaza Directiva 2010/32/UE (acordul-cadru privind prevenirea ranirilor cu
// obiecte ascutite din sectorul spitalicesc si al asistentei medicale), anexa: clauza 6 = eliminare, prevenire si protectie (inclusiv
// vaccinarea oferita cand evaluarea riscului arata un risc), clauza 9 = raportarea, clauza 10 = raspunsul si urmarirea. In ramura EU
// nu exista „fisa oficiala”, „Anexa 5”, „ordinul” sau „CPIAAM” (in romana: „echipa de prevenire a infectiilor”); ramura cu regulile RO
// ramane byte cu byte cea din v14.0 / CPIAAM.
// 0.43 (S) - atribuirile verificate pe text (Resurse: CELEX_32010L0032_EN_TXT.pdf si _RO_TXT.pdf, JO L 134, 1.6.2010, p. 66–72).
// Clauzele, verbatim (anexa: Acordul-cadru HOSPEEM–EPSU):
//   EN „Clause 6: Elimination, prevention and protection
//   1. Where the results of the risk assessment reveal a risk of injuries with a sharp and/or infection, workers’ exposure must be
//   eliminated by taking the following measures, without prejudice to their order:
//   — specifying and implementing safe procedures for using and disposing of sharp medical instruments and contaminated waste. These
//   procedures shall be regularly reassessed and shall form an integral part of the measures for the information and training of
//   workers referred in clause 8,
//   — eliminating the unnecessary use of sharps by implementing changes in practice and on the basis of the results of the risk
//   assessment, providing medical devices incorporating safety-engineered protection mechanisms,
//   — the practice of recapping shall be banned with immediate effect;
//   2. Having regard to the activity and the risk assessment, the risk of exposure must be reduced to as low a level as necessary in
//   order to protect adequately the safety and health of the workers concerned. The following measures are to be applied in the light
//   of the results of the risk assessment:
//   — place effective disposal procedures and clearly marked and technically safe containers for the handling of disposable sharps and
//   injection equipment as close as possible to the assessed areas where sharps are being used or to be found,
//   — prevent the risk of infections by implementing safe systems of work, by:
//   (a) developing a coherent overall prevention policy, which covers technology, organisation of work, working conditions, work related
//   psycho-social factors and the influence of factors related to the working environment;
//   (b) training;
//   (c) conducting health surveillance procedures, in compliance with Article 14 of Directive 2000/54/EC;
//   — use of personal protective equipment;
//   3. If the assessment referred to in clause 5 reveals that there is a risk to the safety and health of workers due to their exposure
//   to biological agents for which effective vaccines exist, workers shall be offered vaccination;
//   4. Vaccination and, if necessary, revaccination shall be carried out in accordance with national law and/or practice, including the
//   determination of the type of vaccines:
//   — workers shall be informed of the benefits and drawbacks of both vaccination and non-vaccination,
//   — vaccination must be offered free of charge to all workers and students delivering healthcare and related activities at the
//   workplace.”
//   EN „Clause 9: Reporting
//   1. This includes the revision of the reporting procedures in place with health and safety representatives and/or appropriate
//   employers/workers representatives. Reporting mechanisms should include local, national and European-wide systems;
//   2. Workers shall immediately report any accident or incident involving sharps to the employers and/or the person in charge, and/or
//   to the person responsible for safety and health at work.”
//   EN „Clause 10: Response and follow-up
//   Policies and procedures shall be in place where a sharp injury occurs. All workers must be made aware of these policies and
//   procedures. These should be in accordance with European, national/regional legislation and collective agreements, as appropriate.
//   In particular the following action shall be taken:
//   — the employer takes the immediate steps for the care of the injured worker, including the provision of post-exposure prophylaxis
//   and the necessary medical tests where indicated for medical reasons, and appropriate health surveillance in accordance with clause
//   6(2)(c),
//   — the employer investigates the causes and circumstances and records the accident/incident, taking — where appropriate — the
//   necessary action. The worker must provide the relevant information at the appropriate time to complete the details of the accident
//   or incident,
//   — the employer shall, in cases of injury, consider the following steps including counselling of workers where appropriate and
//   guaranteed medical treatment. Rehabilitation, continued employment and access to compensation shall be in accordance with national
//   and/or sectoral agreements or legislation.
//   Confidentiality of injury, diagnosis and treatment is paramount and must be respected.”
//   RO „Clauza 6: Eliminarea, prevenirea și protecția
//   1. În cazul în care rezultatele evaluării riscurilor evidențiază riscul rănirii cu un obiect ascuțit și/sau riscul infectării,
//   expunerea trebuie eliminată prin adoptarea următoarelor măsuri, fără a aduce atingere ordinii acestora:
//   — specificarea și implementarea unor proceduri sigure de utilizare și eliminare a instrumentelor medicale ascuțite și a deșeurilor
//   contaminate. Aceste proceduri trebuie să fie reevaluate în mod regulat și trebuie să facă parte integrantă din măsurile de informare
//   și formare a lucrătorilor menționate la clauza 8;
//   — eliminarea utilizării inutile a obiectelor ascuțite prin implementarea de schimbări în privința practicilor și pe baza rezultatelor
//   evaluării riscurilor, asigurând dispozitive medicale care încorporează mecanisme de protecție menite să asigure siguranța;
//   — trebuie să se interzică imediat practica repoziționării tecii acelor de unică folosință.
//   2. Cu privire la activitate și la evaluarea riscurilor, riscul expunerii trebuie redus până la nivelul necesar pentru protejarea
//   adecvată a siguranței și a sănătății lucrătorilor vizați. Următoarele măsuri trebuie aplicate în lumina rezultatelor evaluării
//   riscurilor:
//   — plasarea dispozitivelor de eliminare eficace și a recipientelor marcate vizibil și sigure din punct de vedere tehnic pentru
//   manipularea obiectelor ascuțite de unică folosință și a echipamentelor de injectare cât mai aproape de zonele evaluate în care sunt
//   utilizate sau pot fi găsite obiecte ascuțite;
//   — prevenirea riscului infecțiilor prin implementarea unor sisteme de lucru sigure, prin:
//   (a) dezvoltarea unei politici de prevenire cuprinzătoare și coerente, care să includă tehnologia, organizarea muncii, condițiile de
//   muncă, factorii psihosociali asociați și influența factorilor legați de mediul de lucru;
//   (b) formarea profesională;
//   (c) aplicarea unor proceduri de supraveghere a stării de sănătate, în conformitate cu articolul 14 din Directiva 2000/54/CE;
//   — utilizarea echipamentului individual de protecție.
//   3. Dacă evaluarea menționată la clauza 5 relevă existența unui risc asupra securității și sănătății lucrătorilor datorat expunerii
//   acestora la agenți biologici împotriva cărora există vaccinuri eficace, lucrătorilor ar trebui li se ofere posibilitatea vaccinării.
//   4. Vaccinarea și, după caz, revaccinarea trebuie efectuate în conformitate cu legea și/sau practicile naționale, incluzând
//   determinarea tipului de vaccin.
//   — Lucrătorii trebuie informați despre avantajele și dezavantajele vaccinării sau ale lipsei vaccinării.
//   — Vaccinarea trebuie pusă gratuit la dispoziția tuturor lucrătorilor și a studenților care prestează la locul de muncă activități
//   de asistență medicală și activități asociate.”
//   RO „Clauza 9: Raportarea
//   1. Aceasta include revizuirea procedurilor de raportare aplicate împreună cu reprezentanții cu răspunderi specifice privind
//   securitatea și sănătatea lucrătorilor și/sau cu reprezentanții adecvați ai angajatorilor/lucrătorilor. Printre mecanismele de
//   raportare ar trebui să se numere sistemele existente la nivel local, național și european.
//   2. Lucrătorii trebuie să semnaleze imediat superiorului lor și/sau persoanei responsabile și/sau persoanei însărcinate cu
//   securitatea și sănătatea la locul de muncă orice accident sau incident în care sunt implicate obiecte ascuțite.”
//   RO „Clauza 10: Reacții și monitorizare
//   Politicile și procedurile trebuie să fie aplicate în cazul în care se produce o rănire cauzată de un obiect ascuțit. Toți lucrătorii
//   trebuie să fie sensibilizați cu privire la aceste proceduri și politici. Aceste activități ar trebui să fie conforme cu legislația
//   europeană, națională/regională și cu acordurile colective, după caz.
//   În special, trebuie adoptate următoarele acțiuni:
//   — angajatorul trebuie să ia măsuri imediate în favoarea asistenței lucrătorului rănit, inclusiv prin asigurarea profilaxiei
//   postexpunere și a testelor medicale necesare atunci când acestea sunt indicate din motive medicale și a supravegherii adecvate a
//   sănătății în conformitate cu clauza 6 punctul 2 litera (c);
//   — angajatorul investighează cauzele și circumstanțele și înregistrează accidentul/incidentul, adoptând – după caz – acțiunile
//   necesare. Lucrătorul trebuie să furnizeze informațiile relevante la momentul adecvat pentru a completa detaliile necesare privind
//   accidentul sau incidentul în cauză;
//   — angajatorul trebuie, în cazul în care se produce o rănire, să ia în considerare următoarele etape, inclusiv consilierea
//   lucrătorilor, după caz, și tratamentul medical garantat. Reabilitarea, continuarea contractului de muncă și accesul la compensații
//   trebuie să fie în conformitate cu acordurile sau cu legislația națională și/sau sectorială.
//   Confidențialitatea cu privire la rănire, diagnostic și la tratament este esențială și trebuie respectată.”
// Ce leaga textele de pe ecran de clauze: vaccinarea oferita = clauza 6 alin. 3–4; raportarea imediata = clauza 9 alin. 2; analiza
// circumstantelor (partea echipei IPC), profilaxia post-expunere si urmarirea = clauza 10. **„Urmareste finalizarea schemei de
// vaccinare” NU e in clauza 6**: e regula aplicatiei (in profilul RO din Ord. 1101/2016, Anexa 3: CPIAAM „urmareste vaccinarea persoanei
// expuse si finalizarea schemei de vaccinare”); textele EU o leaga de clauza 6 doar prin „vaccinarea se ofera”.
function _aesEu(){return methodOf('aes')==='eu'}   // 0.40 M1: prin methodOf
function _aesLc(t){return t.charAt(0).toLowerCase()+t.slice(1)}   // eticheta in mijlocul frazei
function _aesName(arr,v){var o=arr.find(function(x){return x.v===v});return o?_aesL(o):(v||'—')}

// Tipul expunerii NU se alege dintr-un selector: se DEDUCE din natura consemnata in fisa, exact
// cum e structurata acolo (intepare / taiere / contact cu fluid + locul contactului). Ordinul
// clasifica expunerea in percutanata, mucosala, cutanata si prin aerosoli.
function aesTipExpunere(r){
  if(r.nat_intepare==='da'||r.nat_taiere==='da')return 'percutanata';
  if(r.nat_aerosoli==='da')return 'aerosoli';
  if(r.nat_contact==='da'){
    if(r.loc_contact==='mucoase')return 'mucosala';
    if(r.loc_contact==='teg_lezat'||r.loc_contact==='teg_intact')return 'cutanata';
  }
  return '';
}
function aesTipName(v){
  var isEN=CFG.lang==='en';
  return {percutanata:isEN?'Percutaneous':'Percutanata',mucosala:isEN?'Mucosal':'Mucosala',
    cutanata:isEN?'Cutaneous':'Cutanata',aerosoli:isEN?'Aerosols':'Prin aerosoli'}[v]||'—';
}

// Granularitatea datei — configurabila. Fisa oficiala cere data SI ora, dar „sectie + categorie +
// data" intr-un compartiment mic poate identifica persoana. Implicit data exacta; spitalele mici
// pot trece pe luna din Configurare, si atunci ora nu se mai cere.
function aesDateMode(){return (CFG&&CFG.aes_date_mode==='luna')?'luna':'zi'}
function aesFmtDate(d){
  if(!d)return '—';
  if(aesDateMode()==='luna'){var p=String(d).split('-');if(p.length>=2)return (MO[+p[1]-1]||p[1])+' '+p[0]}
  return fmtDate(d);
}

// ═══ AGREGARE + INDICATORI ═══
// Ratele lipsa raman null, nu 0 (regula „Rate si numitori" din CLAUDE.md).
// FILTRU POZITIV pe `kind==='event'`, nu negativ. Prima varianta excludea doar 'fig2'; cand a
// aparut 'fig3', inregistrarea aceea a inceput sa fie numarata ca expunere, deci totalul si
// procentele au iesit gresite fara nicio eroare. Un filtru negativ pe o lista care creste se
// strica tacut la fiecare valoare noua.
async function aesUnitSheet(year){
  var toate=await ga('aes_events');
  var ev=toate.filter(function(r){return r.kind==='event'&&r.year===year});
  var fig2=toate.find(function(r){return r.kind==='fig2'&&r.year===year})||{};
  var out={an:year,total:ev.length,percutanate:0,mucosale:0,cutanate:0,aerosoli:0,neincadrate:0,
    laEliminare:0,recapisonare:0,sigNeactivat:0,sigExista:0,faraCutieLaPunct:0,cutieSupra:0,
    faraPrecautiuni:0,faraEPP:0,leziuniProfunde:0,inUrgenta:0,vechimeSub1An:0,
    colectareDeseuri:0,deLaColeg:0,netransmise:0,nevalidate:0,neprotejati:0,schemaNeterminata:0};
  // 0.26 (4) - fara statusul HVB (cardul „Protectia datelor”) cele doua contoare lipsesc, nu sunt 0: nu s-a masurat nimic
  var _hbv=dpHbv();if(!_hbv){delete out.neprotejati;delete out.schemaNeterminata}

  ev.forEach(function(r){
    var t=aesTipExpunere(r);
    if(t==='percutanata')out.percutanate++;
    else if(t==='mucosala')out.mucosale++;
    else if(t==='cutanata')out.cutanate++;
    else if(t==='aerosoli')out.aerosoli++;
    else out.neincadrate++;
    if(r.moment==='la_eliminare')out.laEliminare++;
    if(r.moment==='recapisonare')out.recapisonare++;
    if(r.mecanism==='colectare')out.colectareDeseuri++;
    if(r.mecanism==='coleg')out.deLaColeg++;
    if(r.sig_exista==='da'){out.sigExista++;if(r.sig_activat==='nu')out.sigNeactivat++}
    if(r.cutie_prezenta==='nu')out.faraCutieLaPunct++;
    if(r.cutie_supra==='da')out.cutieSupra++;
    if(r.precautiuni==='nu')out.faraPrecautiuni++;
    if(!Array.isArray(r.epp)||!r.epp.length)out.faraEPP++;
    if(r.leziune==='profunda')out.leziuniProfunde++;
    if(r.manevra==='urgenta')out.inUrgenta++;
    var v=parseFloat(r.vechime_serviciu);if(!isNaN(v)&&v<1)out.vechimeSub1An++;
    // Circuitul fisei — sarcina lunara din Ord. 1101/2016, art. citat in capul fisierului.
    if(!r.fisa_transmisa)out.netransmise++;
    if(!r.fisa_validata)out.nevalidate++;
    // Expunere la personal fara protectie anti-HVB — indicator de prevenire, nu doar evidenta.
    if(_hbv&&(r.status_vacc==='nevaccinat'||r.status_vacc==='incompleta'))out.neprotejati++;
    // Schema inceputa si neinchisa — chiar sarcina de urmarire pe care ordinul o da CPIAAM.
    if(_hbv&&r.vacc_initiata&&!r.vacc_finalizata)out.schemaNeterminata++;
  });

  // Expuneri repetate la acelasi cod — semnal despre postul de lucru, nu despre om.
  var peCod={};
  ev.forEach(function(r){var c=(r.cod||'').trim();if(c)peCod[c]=(peCod[c]||0)+1});
  out.coduriRepetate=Object.keys(peCod).filter(function(c){return peCod[c]>1});
  out.expuneriRepetate=out.coduriRepetate.reduce(function(s,c){return s+peCod[c]},0);

  // Distributii — cheie de grupare, deci orfanii din configurare se colapseaza intr-un rand
  out.peSectie={};out.peCategorie={};out.peMoment={};out.peMecanism={};
  ev.forEach(function(r){
    var s=r.section?rSec(r.section):(CFG.lang==='en'?'(unspecified)':'(nespecificat)');
    out.peSectie[s]=(out.peSectie[s]||0)+1;
    out.peCategorie[_aesName(AES_CATEG,r.categorie)]=(out.peCategorie[_aesName(AES_CATEG,r.categorie)]||0)+1;
    out.peMoment[_aesName(AES_MOMENT,r.moment)]=(out.peMoment[_aesName(AES_MOMENT,r.moment)]||0)+1;
    out.peMecanism[_aesName(AES_MECANISM,r.mecanism)]=(out.peMecanism[_aesName(AES_MECANISM,r.mecanism)]||0)+1;
  });
  // Numarul de expuneri pe categoriile din Figura 2 — coloana 1 a tabelului, calculata din evenimente.
  out.fig2Expuneri={};
  AES_CATEG.filter(function(c){return c.fig2}).forEach(function(c){out.fig2Expuneri[c.v]=0});
  ev.forEach(function(r){if(out.fig2Expuneri[r.categorie]!==undefined)out.fig2Expuneri[r.categorie]++});

  // Numitorii vin din Statistici Spital — sursa unica, ca peste tot in aplicatie.
  var ha=await getHospitalActivity(year);
  // v13.94 (G-11) - `paturi_medii` nu intra in test: e umplut din configurare de getHospitalActivity
  // chiar fara nicio inregistrare, deci analiza scria „0 zile-pacient" in loc de „—".
  var areActivitate=(ha.months||[]).some(function(m){return m&&(m.omzile||m.externati)});
  out.omZile=areActivitate?await getOmZileForPeriod(year,1,12):null;
  var ps=0,pc=0;(ha.months||[]).forEach(function(m){if(m&&m.paturi_medii){ps+=+m.paturi_medii;pc++}});
  out.paturi=pc?Math.round(ps/pc*10)/10:null;
  // 1.2+ (povestea pe AES) - rata doar pe lunile cu zile-pacient introduse (haPeriod, ca la IAAM): expunerile altor luni ar umfla-o. Aceeasi cifra pe
  // pagina si in analiza Word. rata = {n, omz, label, months, missing}; out.total ramane totalul anului.
  var hp=await haPeriod(year,1,12),omzR=0;
  if(!hp.none)hp.months.forEach(function(m){omzR+=+ha.months[m-1].omzile||0});
  var evR=hp.none?ev:_aesInMonths(ev,hp.months);
  out.rata={n:evR.length,omz:omzR,label:hp.label,months:hp.none?[]:hp.months,missing:hp.none?[]:hp.missing};
  out.rataMiiZile=(omzR>0)?Math.round(evR.length/omzR*1000*100)/100:null;
  out.rataSutaPaturi=(out.paturi>0)?Math.round(out.total/out.paturi*100*10)/10:null;

  out.fig2=fig2;
  return out;
}
// expunerile din lunile date, dupa data lor (o expunere fara data citibila ramane, ca un caz IAAM fara luna)
function _aesInMonths(list,ms){return list.filter(function(r){var m=+String(r.date||'').slice(5,7);return !(m>=1&&m<=12)||ms.indexOf(m)>=0})}
function _aesPct(n,total){return (total>0)?Math.round(n/total*1000)/10:null}

// ═══ CE SE FACE CU CIFRELE ═══
// Ordinul da CPIAAM „evaluarea factorilor de risc si implementarea masurilor de prevenire", deci
// fiecare constatare trimite la itemul de audit sau la modulul care o rezolva. Nu exista praguri
// nationale, deci nu pretindem unele — semnalam tiparul si spunem unde se lucreaza.
function _aesConstatari(f){
  var isEN=CFG.lang==='en';var out=[];
  if(!f.total)return out;
  var p=function(n){return _aesPct(n,f.total)};
  // s = forma scurta pentru poveste, [ro, en, cifra]; fara ea (fisele de transmis) constatarea are fraza ei in poveste
  var add=function(cond,grav,t,fix,s){if(cond)out.push({grav:grav,t:t,f:fix,s:s?[isEN?s[1]:s[0],s[2]]:null})};

  add(f.recapisonare>0,'r',
    isEN?f.recapisonare+' '+enPl(f.recapisonare,'exposure','exposures')+' while recapping the needle':roNum(f.recapisonare,'expuneri','expunere')+' la recapisonarea acului',
    isEN?'Recapping should not occur at all. Audit “Injection safety”, item 12.'
        :'Recapisonarea nu ar trebui sa se intample deloc. Auditul „Siguranta injectiilor", itemul 12.',
    ['recapisonarea acului','needle recapping',f.recapisonare]);
  add(p(f.laEliminare)!==null&&p(f.laEliminare)>=25,'a',
    isEN?p(f.laEliminare)+'% of exposures happen while disposing into the container'
        :fp(f.laEliminare,f.total)+' din expuneri se produc la eliminarea in cutie',
    isEN?'This points at container placement and filling, not at training. Audit “Injection safety”, items 11 and 13.'
        :'Asta arata spre amplasarea si umplerea cutiilor, nu spre instruire. Auditul „Siguranta injectiilor", itemii 11 si 13.',
    ['eliminarea in cutie','disposal into the container',fp(f.laEliminare,f.total)]);
  add(f.colectareDeseuri>0,'r',
    isEN?f.colectareDeseuri+' '+enPl(f.colectareDeseuri,'exposure','exposures')+' during sharps waste collection or transport'
        :roNum(f.colectareDeseuri,'expuneri','expunere')+' la colectarea sau transportul deseurilor intepatoare',
    isEN?'The problem is upstream — containers closed and filled correctly. Module “Waste” and audit “Injection safety”, item 13.'
        :'Problema e mai sus pe circuit — cutii inchise si umplute corect. Modulul „Deseuri" si auditul „Siguranta injectiilor", itemul 13.',
    ['colectarea deseurilor intepatoare','sharps waste collection',f.colectareDeseuri]);
  add(f.faraCutieLaPunct>0,'r',
    isEN?f.faraCutieLaPunct+' '+enPl(f.faraCutieLaPunct,'exposure','exposures')+' with no sharps container at the point of care'
        :roNum(f.faraCutieLaPunct,'expuneri','expunere')+' fara cutie pentru intepatoare la punctul de ingrijire',
    isEN?'Audit “Injection safety”, item 11 — a container at the point of care, max 3/4 full.'
        :'Auditul „Siguranta injectiilor", itemul 11 — cutie la punctul de ingrijire, max 3/4 plina.',
    ['lipsa cutiei la punctul de ingrijire','no sharps container at the point of care',f.faraCutieLaPunct]);
  add(f.cutieSupra>0,'a',
    isEN?f.cutieSupra+' '+enPl(f.cutieSupra,'exposure','exposures')+' with an overfilled container':roNum(f.cutieSupra,'expuneri','expunere')+' cu cutia supraincarcata',
    isEN?'Audit “Injection safety”, item 13 — full containers are closed and removed.'
        :'Auditul „Siguranta injectiilor", itemul 13 — cutiile pline se inchid si se elimina.',
    ['cutia supraincarcata','overfilled containers',f.cutieSupra]);
  add(f.faraPrecautiuni>0,'r',
    isEN?f.faraPrecautiuni+' '+enPl(f.faraPrecautiuni,'exposure','exposures')+' recorded with standard precautions NOT applied'
        :roNum(f.faraPrecautiuni,'expuneri inregistrate','expunere inregistrata')+' cu precautiunile standard NEAPLICATE',
    _aesEu()?(isEN?'This is the field the exposure record asks for, and it is the shortest route to a corrective measure. Module “Training”.'
        :'E campul cerut de inregistrarea expunerii, si e drumul cel mai scurt spre o masura corectiva. Modulul „Instruire”.'):
    (isEN?'This is the field the official form asks for, and it is the shortest route to a corrective measure. Module “Training”.'
        :'E campul cerut de fisa oficiala, si e drumul cel mai scurt spre o masura corectiva. Modulul „Instruire".'),
    ['precautiunile standard neaplicate','standard precautions not applied',f.faraPrecautiuni]);
  add(f.sigNeactivat>0,'a',
    isEN?f.sigNeactivat+' of '+f.sigExista+' exposures with a safety device had the mechanism NOT activated'
        :f.sigNeactivat+' din '+f.sigExista+' expuneri cu dispozitiv de siguranta au avut mecanismul NEACTIVAT',
    isEN?'The device exists but is not used as designed — targeted training on that device, not general training.'
        :'Dispozitivul exista dar nu e folosit cum trebuie — instruire tintita pe dispozitivul acela, nu instruire generala.',
    ['dispozitivul de siguranta neactivat','safety device not activated',f.sigNeactivat]);
  add(f.mucosale>0&&f.faraEPP>0,'a',
    isEN?f.faraEPP+' '+enPl(f.faraEPP,'exposure','exposures')+' recorded with no PPE worn':roNum(f.faraEPP,'expuneri inregistrate','expunere inregistrata')+' fara niciun EPP purtat',
    isEN?'Mucosal exposures are prevented by a face shield. Audit “PPE”.'
        :'Expunerile mucoase se previn cu protectorul facial. Auditul „EPP".',
    ['lipsa echipamentului de protectie','no PPE worn',f.faraEPP]);
  add(p(f.inUrgenta)!==null&&p(f.inUrgenta)>=40,'a',
    isEN?p(f.inUrgenta)+'% of exposures happen during emergency situations'
        :fp(f.inUrgenta,f.total)+' din expuneri se produc in situatii de urgenta',
    isEN?'Prevention has to be built into the emergency procedure itself, not taught separately.'
        :'Prevenirea trebuie pusa in procedura de urgenta, nu predata separat.',
    ['situatiile de urgenta','emergency situations',fp(f.inUrgenta,f.total)]);
  add(p(f.vechimeSub1An)!==null&&p(f.vechimeSub1An)>=30,'a',
    isEN?p(f.vechimeSub1An)+'% of exposures involve staff with under one year in the current post'
        :fp(f.vechimeSub1An,f.total)+' din expuneri sunt la personal cu sub un an in serviciul actual',
    isEN?'The gap is in induction training, not in the annual session. Module “Training”.'
        :'Lipsa e in instruirea la angajare, nu in sesiunea anuala. Modulul „Instruire".',
    ['personalul cu sub un an in post','staff with under one year in post',fp(f.vechimeSub1An,f.total)]);
  add(f.neprotejati!=null&&f.neprotejati>0,'r',
    isEN?f.neprotejati+' of '+f.total+' exposures occurred in staff not vaccinated or with an incomplete HBV scheme'
        :f.neprotejati+' din '+f.total+' expuneri s-au produs la personal nevaccinat sau cu schema HVB incompleta',
    _aesEu()?(isEN?'This is where the vaccination coverage gap turns into actual risk. It belongs in the staff vaccination coverage sheet and in the discussion with occupational health.':'Aici se transforma golul de acoperire vaccinala in risc real. Locul lui e in fisa de acoperire vaccinala a personalului si in discutia cu medicina muncii.'):
    isEN?'This is where the vaccination coverage gap turns into actual risk. It belongs in the unit vaccination sheet (figure 3) and in the discussion with occupational health.'
        :'Aici se transforma golul de acoperire vaccinala in risc real. Locul lui e in fisa unitatii (figura 3) si in discutia cu medicina muncii.',
    ['personalul neprotejat HVB','staff not protected against HBV',f.neprotejati]);
  add(f.schemaNeterminata!=null&&f.schemaNeterminata>0,'a',
    isEN?f.schemaNeterminata+' '+enPl(f.schemaNeterminata,'exposed person','exposed people')+' started the vaccination scheme and have not completed it'
        :(f.schemaNeterminata===1?'1 persoana expusa a inceput schema de vaccinare si nu a finalizat-o':roNum(f.schemaNeterminata,'persoane expuse')+' au inceput schema de vaccinare si nu au finalizat-o'),
    _aesEu()?(isEN?'Directive 2010/32/EU (Annex, clause 6): vaccination is offered where the risk assessment shows a risk; follow the completion of the scheme together with occupational health.':'Directiva 2010/32/UE (anexa, clauza 6): vaccinarea se ofera unde evaluarea riscului arata un risc; finalizarea schemei se urmareste impreuna cu medicina muncii.'):
    isEN?(cpv('regulations.mainOrder')+': the infection prevention team follows the vaccination of the exposed person and the completion of the scheme.')
        :'Ord. 1101/2016: CPIAAM urmareste vaccinarea persoanei expuse si finalizarea schemei de vaccinare.',
    ['schema de vaccinare neterminata','unfinished vaccination scheme',f.schemaNeterminata]);
  add(f.nevalidate>0||f.netransmise>0,'a',
    isEN?f.nevalidate+' '+enPl(f.nevalidate,'file','files')+' not yet validated, '+f.netransmise+' not yet transmitted'
        :roNum(f.nevalidate,'fise nevalidate','fisa nevalidata')+', '+f.netransmise+(f.netransmise===1?' netransmisa':' netransmise'),
    _aesEu()?(isEN?'Directive 2010/32/EU (Annex, clause 9): every sharps injury is reported immediately under the employer\'s procedure; the forms are transmitted as the national rules require.':'Directiva 2010/32/UE (anexa, clauza 9): orice ranire cu obiecte ascutite se raporteaza imediat, dupa procedura angajatorului; fisele se transmit cum cer regulile nationale.'):
    isEN?(cpv('regulations.mainOrder')+': the completed forms are collected and sent monthly, by the 5th, for the previous month.')
        :'Ord. 1101/2016: fisele completate se colecteaza si se trimit lunar, pana in data de 5, pentru luna anterioara.');
  add(f.coduriRepetate.length>0,'a',
    isEN?f.coduriRepetate.length+' '+enPl(f.coduriRepetate.length,'code','codes')+' with more than one exposure this year ('+f.expuneriRepetate+' events)'
        :roNum(f.coduriRepetate.length,'coduri','cod')+' cu mai mult de o expunere in acest an ('+f.expuneriRepetate+' evenimente)',
    isEN?'A repeat exposure is a signal about the workstation or the procedure, not about the person.'
        :'O expunere repetata e un semnal despre postul de lucru sau despre procedura, nu despre om.',
    ['expunerile repetate la acelasi cod','repeat exposures on the same code',f.coduriRepetate.length]);
  return out;
}

// ═══ PAGINA ═══
var _aesFilters={q:'',mecanism:'',moment:'',stare:''};
function _aesSetFilter(k,v){_aesFilters[k]=v;_aesRedrawTable()}

function _aesFiltered(all){
  var q=(_aesFilters.q||'').toLowerCase();
  return all.filter(function(r){
    if(_aesFilters.mecanism&&r.mecanism!==_aesFilters.mecanism)return false;
    if(_aesFilters.moment&&r.moment!==_aesFilters.moment)return false;
    if(_aesFilters.stare==='netransmise'&&r.fisa_transmisa)return false;
    if(_aesFilters.stare==='nevalidate'&&r.fisa_validata)return false;
    if(q){
      var hay=((r.cod||'')+' '+(r.notes||'')+' '+(r.masuri||'')+' '+(r.section?rSec(r.section):'')).toLowerCase();
      if(hay.indexOf(q)<0)return false;
    }
    return true;
  });
}
// Tabelul se redeseneaza SINGUR la cautare — nu render() global, ca sa nu se piarda focusul.
async function _aesRedrawTable(){
  var box=document.getElementById('aes-tbl');if(!box)return;
  var all=(await ga('aes_events')).filter(function(r){return r.kind==='event'&&r.year===A.year});
  box.innerHTML=_aesTableHTML(all);
}
function _aesTableHTML(all){
  var isEN=CFG.lang==='en';
  var list=_aesFiltered(all).sort(function(a,b){return (b.date||'').localeCompare(a.date||'')});
  // 0.33 (punctul 0) - in engleza „with the selected filters” doar cand chiar e un filtru activ (sirul romanesc neschimbat)
  var _fa=!!(_aesFilters.q||_aesFilters.mecanism||_aesFilters.moment||_aesFilters.stare);
  // 0.34 (54) - fara nicio expunere in an (si fara filtru) caseta goala comuna; sirul romanesc vechi ramane pentru filtre
  if(!list.length&&!all.length&&!_fa)return emptyState((isEN?'No exposure recorded.':'Nicio expunere inregistrata.'),{label:(isEN?'Add exposure':'Adauga expunere'),onclick:'editAES()'},'aes');
  if(!list.length)return '<div class="ib inf"><span>'+(isEN?(_fa?'No exposure recorded with the selected filters.':'No exposure recorded.'):(_fa?'Nicio expunere inregistrata cu filtrele selectate.':'Nicio expunere inregistrata.'))+'</span></div>';
  var h='<table class="dt"><thead><tr>'+
    '<th>'+(isEN?'Date':'Data')+'</th><th>'+(isEN?'Code':'Cod')+'</th><th>'+(isEN?'Category':'Categorie')+'</th>'+
    '<th>'+(isEN?'Ward':'Sectie')+'</th><th>'+(isEN?'Exposure type':'Tipul expunerii')+'</th>'+
    '<th>'+(isEN?'Mechanism':'Mecanismul')+'</th><th>'+(isEN?'File':'Fisa')+'</th><th></th></tr></thead><tbody>';
  list.forEach(function(r){
    var t=aesTipExpunere(r);
    h+='<tr><td>'+esc(aesFmtDate(r.date))+'</td>'+
      '<td><strong>'+esc(r.cod||'—')+'</strong></td>'+
      '<td>'+esc(_aesName(AES_CATEG,r.categorie))+'</td>'+
      '<td>'+esc(r.section?rSec(r.section):'—')+'</td>'+
      '<td>'+(t?esc(aesTipName(t)):'<span class="bdg bdg-a">'+(isEN?'not classifiable':'neincadrabil')+'</span>')+'</td>'+
      '<td>'+esc(_aesName(AES_MECANISM,r.mecanism))+'</td>'+
      '<td>'+(r.fisa_transmisa?'<span class="bdg bdg-g">'+(isEN?'transmitted':'transmisa')+'</span>'
        :(r.fisa_validata?'<span class="bdg bdg-a">'+(isEN?'validated':'validata')+'</span>'
        :'<span class="bdg bdg-r">'+(isEN?'pending':'de validat')+'</span>'))+'</td>'+
      '<td class="act"><button onclick="editAES('+_jsArg(r.id)+')" title="'+T('btn_edit')+'">&#9998;</button>'+
        '<button onclick="delAES('+_jsArg(r.id)+')" title="'+T('btn_delete')+'">'+ico('trash-2','solo')+'</button></td></tr>';
  });
  return h+'</tbody></table>';
}

// 1.2+ (povestea pe AES, 23.12.2026) - in locul cardurilor si al panoului pliat „Ce spun cifrele”: rata fata de aceleasi luni din anul trecut, cate
// expuneri si ce fel, unde si cand, ce e de corectat (constatarile din _aesConstatari, cate doua, cele grave intai), fisele. Lista intreaga a
// constatarilor, cu locul unde se rezolva fiecare, e in fereastra aesFindings. Schimbarea fata de anul trecut ramane FARA culoare: mai putine
// expuneri declarate nu inseamna neaparat mai putine accidente (poate fi subraportare).
function _aesStF(k,v){_aesFilters={q:'',mecanism:'',moment:'',stare:''};if(k)_aesFilters[k]=v;render()}
async function aesFindings(){
  var isEN=CFG.lang==='en',c=_aesConstatari(await aesUnitSheet(A.year));
  openM((isEN?'What the numbers say — and where it gets fixed':'Ce spun cifrele — si unde se rezolva'),
    c.map(function(x){return '<div class="ib '+(x.grav==='r'?'wrn':'inf')+' aesd-find"><span><strong>'+esc(x.t)+'</strong><br>'+esc(x.f)+'</span></div>'}).join(''),
    '<button class="btn bo" onclick="closeM()">'+(isEN?'Close':'Inchide')+'</button>');
}
async function _aesStoryHTML(f,constatari,evs,isEN){
  var E=isEN,y=A.year,R=f.rata,n=f.total;
  var prevAll=(await ga('aes_events')).filter(function(r){return r.kind==='event'&&r.year===y-1}),haP=await getHospitalActivity(y-1);
  // anul trecut pe aceleasi luni; rata lui doar daca are zile-pacient in toate (tiparul povestii IAAM), altfel fraza pe lunile comune
  var omz=function(ha,L){return L.reduce(function(t,m){return t+(+((ha.months[m-1]||{}).omzile)||0)},0)};
  var msP=R.months.filter(function(m){var mo=haP.months[m-1];return mo&&_haEntered(mo.omzile)});
  var ms=R.months.length?R.months:null,prev=ms?_aesInMonths(prevAll,ms):prevAll,hasP=prevAll.length>0,same=ms&&msP.length===ms.length,omzP=omz(haP,msP);
  var rt=f.rataMiiZile,rtP=hasP&&same&&omzP>0?prev.length/omzP*1000:null,tr=stTrend(rt,rtP,'rel','down',E,2);
  var per=(ms?R.label+' ':'')+y,perP=(ms?R.label+' ':'')+(y-1),ex=function(k){return E?k+' '+enPl(k,'exposure','exposures'):roNum(k,'expuneri','expunere')};
  var title=rt!=null?(E?'Accidental exposure rate in '+per+': ':'Rata expunerilor accidentale in '+per+': ')+stW('b',fnd(rt,2))+(E?' per 1000 patient-days':' la 1000 zile-pacient')+
      (tr?', '+tr.word+(tr.d?' ('+fnd(rtP,2)+')':''):'')
    :(E?'Accidental exposures in '+y+': ':'Expuneri accidentale in '+y+': ')+stW('b',n);
  var P=[],k1=[];
  // (1) cate, fata de anul trecut, si ce fel de expunere
  if(f.percutanate)k1.push([E?'percutaneous':(f.percutanate===1?'percutanata':'percutanate'),f.percutanate]);
  if(f.mucosale)k1.push([E?'mucosal':(f.mucosale===1?'mucoasa':'mucoase'),f.mucosale]);
  if(f.cutanate)k1.push([E?'cutaneous':(f.cutanate===1?'cutanata':'cutanate'),f.cutanate]);
  if(f.aerosoli)k1.push([E?'by aerosols':'prin aerosoli',f.aerosoli]);
  P.push((E?'<b>'+ex(n)+'</b> recorded in '+y:'S-au inregistrat <b>'+ex(n)+'</b> in '+y)+(hasP?' ('+prev.length+' in '+perP+')':'')+
    (k1.length?': '+k1.map(function(x){return x[1]+' '+x[0]}).join(', '):'')+'.'+
    (rt==null?(E?' Patient-days are missing: enter them in ':' Lipsesc zilele-pacient: se introduc in ')+stA("nav('statistici')",E?'Hospital Statistics':'Statistici Spital')+'.':''));
  // (2) unde (sectiile) si cand (momentul: legatura = filtrul momentului)
  var secs=stTop(evs,function(r){return r.section}),mom=stTop(evs,function(r){return r.moment});
  var one=secs.length>2&&secs[0][1]===1;   // cate una pe sectie: numele a doua dintre ele n-ar spune nimic
  if(secs.length)P.push((one?(E?'One exposure in each of '+secs.length+' wards':'Cate o expunere in '+roNum(secs.length,'sectii','sectie')):(E?'By ward: ':'Pe sectii: ')+stList(secs.map(function(s){return [rSec(s[0]),s[1]]}),'b',E,E?['wards','ward']:['sectii','sectie']))+
    (mom.length?(E?'; the most frequent moment: ':'; momentul cel mai frecvent: ')+stA('_aesStF(\'moment\','+_jsArg(mom[0][0])+')',esc(_aesLc(_aesName(AES_MOMENT,mom[0][0]))))+' ('+mom[0][1]+')':'')+'.');
  // (3) ce e de corectat: constatarile cu forma scurta, cele grave intai
  var cs=constatari.filter(function(c){return c.s}).sort(function(a,b){return (a.grav==='r'?0:1)-(b.grav==='r'?0:1)}),rest=cs.length-2;
  P.push(cs.length?(E?'To correct first: ':'De corectat intai: ')+cs.slice(0,2).map(function(c){return stW(c.grav==='r'?'al':'wn',esc(c.s[0]))+' ('+esc(String(c.s[1]))+')'}).join(rest>0?', ':(E?' and ':' si '))+
      (rest>0?(E?' and '+rest+' more '+enPl(rest,'finding','findings'):' si inca '+roNum(rest,'observatii','observatie')):'')+'. '+stA('aesFindings()',E?'See where each is fixed':'Vezi unde se rezolva fiecare')+'.'
    :stW('ok',E?'No finding to correct in the recorded circumstances.':'Nimic de corectat in circumstantele inregistrate.'));
  // (4) fisele netransmise / nevalidate
  var nt=f.netransmise,nv=f.nevalidate,nvT=nv?(E?' and '+stW('wn',nv+' '+enPl(nv,'is','are')+' not validated'):', iar '+stW('wn',nv+(nv===1?' nu este validata':' nu sunt validate'))):'';
  P.push(nt?stW('al',E?nt+' '+enPl(nt,'form is','forms are')+' not transmitted':roNum(nt,'fise','fisa')+(nt===1?' nu este transmisa':' nu sunt transmise'))+nvT+'. '+
      stA('_aesStF(\'stare\',\'netransmise\')',E?'Show them':'Arata-le')+'.'
    :nv?(E?'All forms are transmitted':'Toate fisele sunt transmise')+nvT+'. '+stA('_aesStF(\'stare\',\'nevalidate\')',E?'Show them':'Arata-le')+'.'
    :stW('ok',E?'All forms are validated and transmitted.':'Toate fisele sunt validate si transmise.'));
  // (5) expunerile din lunile fara zile-pacient; lunile comune cand anul trecut are zile-pacient doar pe o parte
  var out=R.missing.length?evs.length-R.n:0,p5=[];
  if(out>0){var lb=haMonthsLabel(R.missing)+' '+y;p5.push(E?ex(out)+' in '+lb+' '+enPl(out,'is','are')+' not in the rate: patient-days are not entered for '+(R.missing.length===1?'that month':'those months')+' yet.'
    :ex(out)+' din '+lb+' nu intra in rata: zilele-pacient nu sunt introduse inca pentru '+(R.missing.length===1?'acea luna':'acele luni')+'.')}
  if(hasP&&ms&&!same&&omzP>0){var haC=await getHospitalActivity(y),oc=omz(haC,msP);
    if(oc>0)p5.push(yoyPartNote(msP,y,fnd(_aesInMonths(evs,msP).length/oc*1000,2),fnd(_aesInMonths(prevAll,msP).length/omzP*1000,2),E))}
  if(p5.length)P[4]=p5.join(' ');
  // 1.4: lista care se deschide din fiecare cifra (cifra.js)
  var mon=function(r){return +String(r.date||'').slice(5,7)},row=function(r){var t=aesTipExpunere(r);
    return {go:'editAES('+_jsArg(r.id)+')',id:r.id,a:aesFmtDate(r.date),b:r.section?rSec(r.section):'—',s:t?aesTipName(t):'',c:_aesName(AES_MECANISM,r.mecanism),d:r.cod||'—'}};
  var newest=function(a,b){return String(b.date||'').localeCompare(String(a.date||''))};
  var pcL=evs.filter(function(r){return aesTipExpunere(r)==='percutanata'}).sort(newest),ntL=evs.filter(function(r){return !r.fisa_transmisa}).sort(function(a,b){return newest(b,a)});
  return stBox({title:title,paras:P,figs:[
    {v:n,l:E?'exposures':'expuneri',sub:hasP?prev.length+' in '+perP:'',
      open:n>0&&function(){return {t:E?'When the '+ex(n)+' happened':n===1?'Cand a fost expunerea':'Cand au fost cele '+ex(n),s:E?'tap a moment to see its exposures':'apasa pe un moment ca sa-i vezi expunerile',
        h:cfBars(cfCount(evs,function(r){return r.moment},function(k){return _aesName(AES_MOMENT,k)},function(k){return '_aesStF(\'moment\','+_jsArg(k)+')'},E?'moment not recorded':'moment necompletat'),{w:E?['moments','moment']:['momente','moment'],more:{js:'_aesStF()',n:n}})}}},
    {v:rt!=null?fnd(rt,2):nd(),l:E?'per 1000 patient-days':'la 1000 zile-pacient',sub:rtP!=null?fnd(rtP,2)+' in '+perP:'',
      open:rt!=null&&function(){return {t:cfHow(fnd(rt,2)),s:(E?'the rate in ':'rata pe ')+per,
        h:cfCalc([{v:fn(R.n),l:cfW(R.n,'exposures','exposure','expuneri','expunere')},':',{v:fn(R.omz),l:E?'patient-days':'zile-pacient'},'× 1000 =',{v:fnd(rt,2),l:E?'per 1000 patient-days':'la 1000 zile-pacient'}])+cfBars(cfMonths(_aesInMonths(evs,R.months),R.months,mon),{cap:13})}}},
    {v:f.percutanate,l:E?'percutaneous':'percutanate',sub:stPct(f.percutanate,n),
      open:pcL.length>0&&function(){return {t:E?pcL.length+' percutaneous '+enPl(pcL.length,'exposure','exposures'):roNum(pcL.length,'expuneri percutanate','expunere percutanata'),s:E?'the newest first':'cele mai noi primele',h:cfRows(pcL.map(row),pcL.length>CF_ROWS&&{js:'_aesStF()',l:E?'Show all exposures in the table':'Arata toate expunerile in tabel'})}}},
    {v:f.netransmise,l:E?'forms to transmit':'fise de transmis',st:f.netransmise?'al':'',
      open:ntL.length>0&&function(){return {t:E?ntL.length+' '+enPl(ntL.length,'form','forms')+' to transmit':roNum(ntL.length,'fise de transmis','fisa de transmis'),s:E?'the oldest first':'cele mai vechi primele',h:cfRows(ntL.map(row),{js:'_aesStF(\'stare\',\'netransmise\')',n:ntL.length})}},
      sub:_aesEu()?(isEN?'as the national rules require':'cum cer regulile nationale'):(isEN?('monthly, by the 5th ('+esc(cpv('regulations.mainOrder'))+')'):'lunar, pana in 5 (Ord. 1101/2016)')}]});
}
// 1.0+ J7e (sistemul J) - pagina Expuneri pe clase aes-* (styles.css, „J7e”), aceleasi valori; cardul plin „Total expuneri” (aprobat de user la
// 04.12.2026). Dialogurile (expunerea, Figura 2, Figura 3) raman pentru trecerea prin dialoguri.
async function rAES(el){
  const isEN=CFG.lang==='en';
  const all=(await ga('aes_events')).filter(function(r){return r.kind==='event'&&r.year===A.year});
  const f=await aesUnitSheet(A.year);
  const constatari=_aesConstatari(f);

  let h=f.total?await _aesStoryHTML(f,constatari,all,isEN):'';

  // Delimitarea, scrisa pe ecran — ca sa nu fie nevoie sa o caute nimeni in documentatie.
  // v0.10 - pliabila, cu starea retinuta (explOpen): textul de delimitare impingea tabelul in jos la fiecare vizita
  h+='<details class="expl aes-mb12" data-k="aes_scope"'+(explOpen('aes_scope')?' open':'')+' ontoggle="explToggle(this)"><summary class="aes-fs12-b600-ctxtL-curpointer-mb6">'+(isEN?'What belongs to the infection prevention team and what to occupational health':_aesEu()?'Ce tine de echipa de prevenire a infectiilor si ce tine de medicina muncii':'Ce tine de CPIAAM si ce tine de medicina muncii')+'</summary><div class="ib inf"><span>'+
    (_aesEu()?(isEN?'Directive 2010/32/EU (Annex, clauses 6, 9 and 10) asks the employer to prevent sharps injuries, to have them reported and to follow every incident up. In this application the infection prevention team keeps its part: the <strong>analysis of the circumstances</strong>, the <strong>risk factors</strong> and the <strong>preventive measures</strong>. The register itself, the exposure assessment, prophylaxis, monitoring, seroconversion and case closure belong to <strong>occupational health</strong> and are not stored here. The code is an internal one — the key linking it to a person stays with them.'
         :'Directiva 2010/32/UE (anexa, clauzele 6, 9 si 10) cere angajatorului sa previna ranirile cu obiecte ascutite, sa asigure raportarea lor si urmarirea fiecarui incident. In aplicatie, echipa de prevenire a infectiilor isi tine partea: <strong>analiza circumstantelor</strong>, <strong>evaluarea factorilor de risc</strong> si <strong>masurile de prevenire</strong>. Registrul propriu, evaluarea expunerii, profilaxia, monitorizarea, seroconversia si inchiderea cazului sunt ale <strong>medicinei muncii</strong> si nu se stocheaza aici. Codul e unul intern — cheia care il leaga de o persoana ramane la ei.'):
    (isEN?'The order gives the infection prevention team the <strong>analysis of the circumstances</strong>, the <strong>risk factors</strong> and the <strong>preventive measures</strong>. The register itself, the exposure assessment, prophylaxis, monitoring, seroconversion and case closure belong to <strong>occupational health</strong> and are not stored here. The code is an internal one — the key linking it to a person stays with them. Because the official form requires the national ID number, which this app never stores, what is recorded here is the IPC team part, not the complete official form.'
         :'Ordinul da CPIAAM <strong>analiza circumstantelor</strong>, <strong>evaluarea factorilor de risc</strong> si <strong>masurile de prevenire</strong>. Registrul propriu, evaluarea expunerii, profilaxia, monitorizarea, seroconversia si inchiderea cazului sunt ale <strong>medicinei muncii</strong> si nu se stocheaza aici. Codul e unul intern — cheia care il leaga de o persoana ramane la ei. Pentru ca fisa oficiala cere CNP, pe care aplicatia nu il stocheaza niciodata, aici se tine partea CPIAAM, nu fisa oficiala completa.'))+
    '</span></div></details>';

  if(f.neincadrate>0){
    h+='<div class="ib wrn aes-mb12"><span><strong>'+f.neincadrate+'</strong> '+
      (isEN?enPl(f.neincadrate,'exposure','exposures')+' cannot be typed — the nature of the exposure (needlestick, cut, fluid contact) is not filled in. They count in the total but in none of the type figures.'
           :'expunere(i) nu se pot incadra ca tip — natura expunerii (intepare, taiere, contact cu fluid) nu e completata. Intra in total, dar in niciuna dintre cifrele pe tipuri.')+'</span></div>';
  }

  h+='<div class="ac-filters">'+
    '<div class="fg"><label>'+(isEN?'Search':'Cauta')+'</label><input value="'+esc(_aesFilters.q)+'" placeholder="'+(isEN?'code, ward or notes':'cod, sectie sau observatii')+'" oninput="_aesFilters.q=this.value;_aesRedrawTable()"></div>'+
    '<div class="fg"><label>'+(isEN?'Mechanism':'Mecanismul')+'</label><select onchange="_aesSetFilter('+_jsArg('mecanism')+',this.value)"><option value="">'+(isEN?'All':'Toate')+'</option>'+
      AES_MECANISM.map(function(o){return '<option value="'+o.v+'"'+(_aesFilters.mecanism===o.v?' selected':'')+'>'+esc(_aesL(o))+'</option>'}).join('')+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Moment':'Momentul')+'</label><select onchange="_aesSetFilter('+_jsArg('moment')+',this.value)"><option value="">'+(isEN?'All':'Toate')+'</option>'+
      AES_MOMENT.map(function(o){return '<option value="'+o.v+'"'+(_aesFilters.moment===o.v?' selected':'')+'>'+esc(_aesL(o))+'</option>'}).join('')+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'File status':'Starea fisei')+'</label><select onchange="_aesSetFilter('+_jsArg('stare')+',this.value)"><option value="">'+(isEN?'All':'Toate')+'</option>'+
      '<option value="nevalidate"'+(_aesFilters.stare==='nevalidate'?' selected':'')+'>'+(isEN?'Not validated':'Nevalidate')+'</option>'+
      '<option value="netransmise"'+(_aesFilters.stare==='netransmise'?' selected':'')+'>'+(isEN?'Not transmitted':'Netransmise')+'</option></select></div>'+
  '</div>';

  // v0.13 - randul de actiuni: la stanga datele agregate, la dreapta documentele Word si actiunea principala
  h+='<div class="act-row">'+
      '<button class="btn bo bsm" onclick="aesEditFig2()">'+(isEN?'Fill in the annual table':'Completeaza tabelul anual')+'</button>'+
      '<button class="btn bo bsm" onclick="aesEditFig3()">'+(isEN?'Fill in the vaccination sheet':'Completeaza fisa de vaccinare')+'</button>'+
    '<span class="act-sp"></span>'+
      // 1.2 - cele trei documente Word intr-un singur meniu „Documente (Word)”; handlerele raman aceleasi
      menuDD(isEN?'Documents (Word)':'Documente (Word)',[
        {onclick:'genAESFig3Word()',label:(isEN?'Vaccination sheet (Word)':'Fisa vaccinare (Word)')},
        {onclick:'genAESUnitSheetWord()',label:(isEN?'Annual analysis (Word)':'Analiza anuala (Word)')},
        {onclick:'genAESLunarWord()',label:(isEN?'Monthly list for the authority':(_aesEu()?'Lista lunara pentru autoritate':'Lista lunara pentru DSP'))}],{ico:'file-text'})+
    '<button class="btn bp" onclick="editAES()">+ '+(isEN?'Add exposure':'Adauga expunere')+'</button></div>';

  h+='<div class="aes-oxauto" id="aes-tbl">'+_aesTableHTML(all)+'</div>';   // v0.11 - pe telefon tabelul iesea din pagina

  if(f.total){
    var tabel=function(titlu,obj){
      var chei=Object.keys(obj).sort(function(a,b){return obj[b]-obj[a]});
      // 1.2+ (graficele): barele cu numarul si procentul pe rand, in locul tabelului fara antet
      return '<div class="ch-card">'+chHead(titlu)+barList(chei.map(function(k){return {l:k,segs:[{n:obj[k],c:'neutral'}],v:obj[k]+' <small>('+stPct(obj[k],f.total)+')</small>'}}))+'</div>';
    };
    h+='<div class="ch-grid aes-mt16">'+
      tabel(isEN?'By ward':'Pe sectii',f.peSectie)+
      tabel(isEN?'By professional category':'Pe categorii profesionale',f.peCategorie)+
      tabel(_aesEu()?(isEN?'By mechanism':'Pe mecanism'):(isEN?'By mechanism (official form)':'Pe mecanism (fisa oficiala)'),f.peMecanism)+
      tabel(isEN?'By moment (prevention analysis)':'Pe moment (analiza de prevenire)',f.peMoment)+
    '</div>';
  }
  el.innerHTML=h;
}

// ═══ DIALOGUL — urmeaza rubricile fisei oficiale, in ordinea din ea ═══
async function editAES(id){
  const isEN=CFG.lang==='en';
  let r=id?(await ga('aes_events')).find(function(x){return x.id===id}):null;if(r)_editRemember('aes_events',r);   // v13.98
  if(!r)r={epp:[]};
  const epp=Array.isArray(r.epp)?r.epp:[];
  const opt=function(arr,sel){return arr.map(function(o){return '<option value="'+o.v+'"'+(sel===o.v?' selected':'')+'>'+esc(_aesL(o))+'</option>'}).join('')};
  const luna=aesDateMode()==='luna';

  openM(id?(isEN?'Edit exposure':'Editare expunere'):(isEN?'New exposure':'Expunere noua'),
    '<div class="fr"><div class="fg"><label>'+(isEN?'Case registration no. / internal code':'Nr. inregistrare caz / cod intern')+' *</label>'+
      '<input id="f-aes-cod" value="'+esc(r.cod||'')+'" placeholder="'+(isEN?'e.g. AES-2026-014':'ex. AES-2026-014')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Exposure date':'Data expunerii')+' *</label>'+
      '<input type="'+(luna?'month':'date')+'" id="f-aes-date" value="'+esc(luna?String(r.date||'').slice(0,7):(r.date||''))+'"></div>'+
      (luna?'':'<div class="fg"><label>'+(isEN?'Hour':'Ora')+'</label><input type="time" id="f-aes-ora" value="'+esc(r.ora||'')+'"></div>')+
    '</div>'+

    '<div class="ib inf aesd-fs11-mb10"><span>'+
      (_aesEu()?(isEN?'This app never stores a national identification number, so what you fill in here is an <strong>internal code</strong> chosen by the hospital. The key linking it to a person stays with occupational health.'
           :'Aplicatia nu stocheaza niciodata un numar national de identificare, deci aici se completeaza un <strong>cod intern</strong>, ales de spital. Cheia care il leaga de o persoana ramane la medicina muncii.'):
      (isEN?'The official form asks for the national ID number. This app never stores it, so what you fill in here is the <strong>internal code</strong> from Annex 5 — chosen by the hospital. The key linking it to a person stays with occupational health.'
           :'Fisa oficiala cere CNP. Aplicatia nu il stocheaza niciodata, deci aici se completeaza <strong>codul intern</strong> din Anexa 5, ales de spital. Cheia care il leaga de o persoana ramane la medicina muncii.'))+
      '</span></div>'+

    '<div class="fr"><div class="fg"><label>'+(isEN?'Professional category':'Categoria profesionala')+' *</label>'+
      '<select id="f-aes-categ"><option value="">—</option>'+opt(AES_CATEG,r.categorie)+'</select></div>'+
      '<div class="fg"><label>'+(isEN?'Ward / department where it happened':'Sectia / compartimentul unde s-a produs')+'</label>'+
      '<select id="f-aes-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div></div>'+
    // 0.26 (4) - fara statusul HVB randul si explicatia lipsesc; la salvare valorile vechi raman
    (dpHbv()?'<div class="fr"><div class="fg"><label>'+(isEN?'HBV vaccination status':'Status vaccinal HVB')+'</label>'+
      '<select id="f-aes-statvacc"><option value="">—</option>'+opt(AES_STATUS_VACC,r.status_vacc)+'</select></div>'+
      '<div class="fg"><label>'+(isEN?'Post-exposure vaccination started on':'Vaccinare postexpunere initiata la')+'</label>'+
      '<input type="date" id="f-aes-vaccini" value="'+esc(r.vacc_initiata||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Vaccination scheme completed on':'Schema de vaccinare finalizata la')+'</label>'+
      '<input type="date" id="f-aes-vaccfin" value="'+esc(r.vacc_finalizata||'')+'"></div></div>'+
    '<div class="ib inf aesd-fs11-mb10"><span>'+
      (_aesEu()?(isEN?'Directive 2010/32/EU (Annex, clause 6) requires vaccination to be offered when the risk assessment shows a risk; the infection prevention team <strong>records the anti-HBV vaccination status of the exposed person and follows the scheme to completion</strong>, together with occupational health. This is the only individual health item stored here — it is attached to the internal code, never to a name, and the rest of the staff immunisation record stays with occupational health.'
           :'Directiva 2010/32/UE (anexa, clauza 6) cere ca vaccinarea sa fie oferita cand evaluarea riscului arata un risc; echipa de prevenire a infectiilor <strong>inregistreaza statusul vaccinal anti-HVB al persoanei expuse si urmareste finalizarea schemei</strong>, impreuna cu medicina muncii. E singura data de sanatate individuala tinuta aici — sta legata de codul intern, niciodata de un nume, iar restul evidentei vaccinale a personalului ramane la medicina muncii.'):
      (isEN?'The order gives the infection prevention team the duty to <strong>record the anti-HBV vaccination of the exposed person and follow the scheme to completion</strong>. This is the only individual health item stored here — it is attached to the internal code, never to a name, and the rest of the staff immunisation record stays with occupational health.'
           :'Ordinul da CPIAAM sarcina de a <strong>inregistra vaccinarea anti-HVB a persoanei expuse si de a urmari finalizarea schemei</strong>. E singura data de sanatate individuala tinuta aici — sta legata de codul intern, niciodata de un nume, iar restul evidentei vaccinale a personalului ramane la medicina muncii.'))+
      '</span></div>':'')+
    '<div class="fg"><label>'+(isEN?'Place where the exposure occurred':'Locul producerii expunerii')+'</label>'+
      '<input id="f-aes-loc" value="'+esc(r.loc||'')+'" placeholder="'+(isEN?'e.g. patient room 4, treatment room, laboratory':'ex. salon 4, sala de tratamente, laborator')+'"></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Years in the profession':'Vechime in activitatea profesionala (ani)')+'</label>'+
      '<input type="number" min="0" step="0.5" id="f-aes-vprof" value="'+esc(r.vechime_prof!=null?r.vechime_prof:'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Years in the current post':'Vechime in serviciul actual (ani)')+'</label>'+
      '<input type="number" min="0" step="0.5" id="f-aes-vserv" value="'+esc(r.vechime_serviciu!=null?r.vechime_serviciu:'')+'"></div></div>'+

    '<div class="pn"><div class="ph"><h3>'+(_aesEu()?(isEN?'Nature of the exposure':'Natura expunerii'):(isEN?'Nature of the exposure (official form)':'Natura expunerii (fisa oficiala)'))+'</h3></div><div class="pb">'+
      '<div class="fr"><div class="fg"><label>'+(isEN?'Needlestick':'Intepare cu ac')+'</label>'+
        '<select id="f-aes-intepare"><option value="">—</option>'+opt(AES_DA_NU,r.nat_intepare)+'</select></div>'+
        '<div class="fg"><label>'+(isEN?'Cut':'Taiere')+'</label>'+
        '<select id="f-aes-taiere"><option value="">—</option>'+opt(AES_DA_NU,r.nat_taiere)+'</select></div>'+
        '<div class="fg"><label>'+(isEN?'If cut — injury':'Daca taiere — leziunea')+'</label>'+
        '<select id="f-aes-leziune"><option value="">—</option>'+opt(AES_LEZIUNE,r.leziune)+'</select></div></div>'+
      '<div class="fr"><div class="fg"><label>'+(isEN?'Contact with biological fluid':'Contact cu fluid biologic')+'</label>'+
        '<select id="f-aes-contact"><option value="">—</option>'+opt(AES_DA_NU,r.nat_contact)+'</select></div>'+
        '<div class="fg"><label>'+(isEN?'If yes — fluid type':'Daca da — tipul fluidului')+'</label>'+
        '<input id="f-aes-fluid" value="'+esc(r.fluid||'')+'"></div>'+
        '<div class="fg"><label>'+(isEN?'Contact site':'Locul contactului')+'</label>'+
        '<select id="f-aes-loccontact"><option value="">—</option>'+opt(AES_LOC_CONTACT,r.loc_contact)+'</select></div></div>'+
      '<div class="fr"><div class="fg"><label>'+(isEN?'Aerosol exposure':'Expunere prin aerosoli')+'</label>'+
        '<select id="f-aes-aerosoli"><option value="">—</option>'+opt(AES_DA_NU,r.nat_aerosoli)+'</select></div>'+
        '<div class="fg"><label>'+(isEN?'Procedure':'Manevra')+'</label>'+
        '<select id="f-aes-manevra"><option value="">—</option>'+opt(AES_MANEVRA,r.manevra)+'</select></div></div>'+
      '<div class="ib inf aesd-fs11"><span>'+
        (_aesEu()?(isEN?'The exposure type (percutaneous / mucosal / cutaneous / aerosols) is derived from these answers — it is not chosen separately.'
             :'Tipul expunerii (percutanata / mucosala / cutanata / prin aerosoli) se deduce din raspunsurile astea — nu se alege separat.'):
        (isEN?'The exposure type (percutaneous / mucosal / cutaneous / aerosols) is derived from these answers, as the order classifies it — it is not chosen separately.'
             :'Tipul expunerii (percutanata / mucosala / cutanata / prin aerosoli) se deduce din raspunsurile astea, asa cum il clasifica ordinul — nu se alege separat.'))+
        '</span></div>'+
    '</div></div>'+

    '<div class="pn"><div class="ph"><h3>'+(_aesEu()?(isEN?'Mechanism and prevention':'Mecanismul si prevenirea'):(isEN?'Mechanism and prevention (official form)':'Mecanismul si prevenirea (fisa oficiala)'))+'</h3></div><div class="pb">'+
      '<div class="fr"><div class="fg"><label>'+(isEN?'Mechanism':'Mecanismul expunerii')+' *</label>'+
        '<select id="f-aes-mecanism"><option value="">—</option>'+opt(AES_MECANISM,r.mecanism)+'</select></div>'+
        '<div class="fg"><label>'+(isEN?'Standard precautions applied':'Aplicarea precautiunilor standard')+'</label>'+
        '<select id="f-aes-precautiuni"><option value="">—</option>'+opt(AES_DA_NU,r.precautiuni)+'</select></div></div>'+
      '<div class="fg"><label>'+(isEN?'PPE worn at the time':'Echipament de protectie purtat')+'</label>'+
        '<div class="aesd-dgrid-gridrepeatautofitm-g6">'+
        AES_EPP.map(function(o){return '<label class="aesd-dflex-aicenter-g6-b400">'+
          '<input type="checkbox" id="f-aes-epp-'+o.v+'" '+(epp.indexOf(o.v)>=0?'checked':'')+'> '+esc(_aesL(o))+'</label>'}).join('')+
        '</div></div>'+
    '</div></div>'+

    '<div class="pn"><div class="ph"><h3>'+(isEN?'Circumstance analysis — the IPC team part':_aesEu()?'Analiza circumstantelor — partea echipei de prevenire a infectiilor':'Analiza circumstantelor — partea CPIAAM')+'</h3></div><div class="pb">'+
      '<div class="ib inf aesd-fs11"><span>'+
        (_aesEu()?(isEN?'These fields are the infection prevention team\'s part of the follow-up that Directive 2010/32/EU (Annex, clause 10) asks for after an incident — the analysis of the circumstances and of the risk factors — and they are what turns a count into a targeted measure.'
             :'Campurile astea sunt partea echipei de prevenire a infectiilor din urmarirea pe care Directiva 2010/32/UE (anexa, clauza 10) o cere dupa un incident — analiza circumstantelor si a factorilor de risc — si sunt cele care transforma o numaratoare intr-o masura tintita.'):
        (isEN?'These fields are not in the official form. They are what the order assigns to the IPC team representative — the analysis of the circumstances and of the risk factors — and they are what turns a count into a targeted measure.'
             :'Campurile astea nu sunt in fisa oficiala. Sunt exact ce da ordinul reprezentantului CPIAAM — analiza circumstantelor si a factorilor de risc — si sunt cele care transforma o numaratoare intr-o masura tintita.'))+
        '</span></div>'+
      '<div class="fr"><div class="fg"><label>'+(isEN?'Instrument / material involved':'Instrumentul / materialul implicat')+'</label>'+
        '<select id="f-aes-disp"><option value="">—</option>'+opt(AES_DISPOZITIV,r.dispozitiv)+'</select></div>'+
        '<div class="fg"><label>'+(isEN?'Moment in the process':'Momentul in proces')+'</label>'+
        '<select id="f-aes-moment"><option value="">—</option>'+opt(AES_MOMENT,r.moment)+'</select></div></div>'+
      '<div class="fr"><div class="fg"><label>'+(isEN?'Device had a safety mechanism':'Dispozitivul avea mecanism de siguranta')+'</label>'+
        '<select id="f-aes-sig"><option value="">—</option>'+opt(AES_DA_NU_NA,r.sig_exista)+'</select></div>'+
        '<div class="fg"><label>'+(isEN?'Mechanism was activated':'Mecanismul a fost activat')+'</label>'+
        '<select id="f-aes-sigact"><option value="">—</option>'+opt(AES_DA_NU_NA,r.sig_activat)+'</select></div></div>'+
      '<div class="fr"><div class="fg"><label>'+(isEN?'Sharps container at the point of care':'Cutie pentru intepatoare la punctul de ingrijire')+'</label>'+
        '<select id="f-aes-cutie"><option value="">—</option>'+opt(AES_DA_NU_NA,r.cutie_prezenta)+'</select></div>'+
        '<div class="fg"><label>'+(isEN?'Container was overfilled':'Cutia era supraincarcata')+'</label>'+
        '<select id="f-aes-cutiesupra"><option value="">—</option>'+opt(AES_DA_NU_NA,r.cutie_supra)+'</select></div></div>'+
      '<div class="fg"><label>'+(isEN?'Preventive measure implemented':'Masura de prevenire implementata')+'</label>'+
        '<textarea id="f-aes-masuri" rows="2" placeholder="'+(isEN?'What was changed so it does not happen again — not the treatment of the person.':'Ce s-a schimbat ca sa nu se repete — nu tratamentul persoanei.')+'">'+esc(r.masuri||'')+'</textarea></div>'+
      '<div class="fg"><label>'+(isEN?'Notes':'Observatii')+'</label>'+
        '<textarea id="f-aes-notes" rows="2">'+esc(r.notes||'')+'</textarea></div>'+
    '</div></div>'+

    '<div class="pn"><div class="ph"><h3>'+(isEN?'File circuit — monthly duty':'Circuitul fisei — sarcina lunara')+'</h3></div><div class="pb">'+
      '<div class="fr">'+
        '<div class="fg"><label>'+(isEN?'File received on':'Fisa primita la')+'</label><input type="date" id="f-aes-primita" value="'+esc(r.fisa_primita||'')+'"></div>'+
        '<div class="fg"><label>'+(isEN?'Validated on':'Validata la')+'</label><input type="date" id="f-aes-validata" value="'+esc(r.fisa_validata||'')+'"></div>'+
        '<div class="fg"><label>'+(isEN?'Transmitted to the authority on':(_aesEu()?'Transmisa autoritatii la':'Transmisa la DSP la'))+'</label><input type="date" id="f-aes-transmisa" value="'+esc(r.fisa_transmisa||'')+'"></div>'+
      '</div>'+
      '<div class="ib inf aesd-fs11"><span>'+
        (_aesEu()?(isEN?'Directive 2010/32/EU (Annex, clauses 9 and 10): the injury is <strong>reported immediately</strong> and followed up — assessment, post-exposure prophylaxis, follow-up — under the employer\'s procedure, by occupational health. The form circuit below (received / validated / transmitted) follows the national rules.'
                  :'Directiva 2010/32/UE (anexa, clauzele 9 si 10): ranirea se <strong>raporteaza imediat</strong> si se urmareste — evaluare, profilaxie post-expunere, monitorizare — dupa procedura angajatorului, de medicina muncii. Circuitul fisei de mai jos (primita / validata / transmisa) urmeaza regulile nationale.'):
        isEN?(esc(cpv('regulations.mainOrder'))+' — in force: the completed forms are collected and sent <strong>monthly, by the 5th</strong>, for the previous month. The draft order moves this to an annual centralised situation; both are supported, so nothing is lost when it changes.')
             :'Ord. 1101/2016, in vigoare: fisele completate se colecteaza si se trimit <strong>lunar, pana in data de 5</strong>, pentru luna anterioara. Proiectul de ordin muta asta la o situatie centralizata anuala; aplicatia le acopera pe amandoua, deci nu se pierde nimic cand se schimba.')+
        '</span></div>'+
    '</div></div>'+
    '<div class="ib wrn aesd-fs11"><span>'+
      (isEN?'Serology of the exposed person and of the source patient, post-exposure prophylaxis, the monitoring calendar and case closure are recorded by occupational health, in their own register. They are deliberately absent here.'
           :'Serologia persoanei expuse si a pacientului sursa, profilaxia post-expunere, calendarul de monitorizare si inchiderea cazului se inregistreaza la medicina muncii, in registrul lor propriu. Lipsesc de aici in mod deliberat.')+
      '</span></div>',

    '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'+
    '<button class="btn bp" onclick="saveAES('+(id?_jsArg(id):'')+')">'+T('btn_save')+'</button>'
  );
  attachDirtyTracking();
}

async function saveAES(id){
  var v=function(s){var el=document.getElementById(s);return el?el.value:''};
  var ck=function(s){var el=document.getElementById(s);return !!(el&&el.checked)};
  var cod=v('f-aes-cod').trim();
  if(!cod){alert(_M('Completeaza numarul de inregistrare al cazului.'));return}
  var data=v('f-aes-date');
  if(!data){alert(_M('Selectati data.'));return}
  if(aesDateMode()==='luna')data=data+'-01';
  if(!v('f-aes-categ')){alert(_M('Selecteaza categoria profesionala.'));return}
  if(!v('f-aes-mecanism')){alert(_M('Selecteaza mecanismul expunerii.'));return}

  var epp=[];AES_EPP.forEach(function(o){if(ck('f-aes-epp-'+o.v))epp.push(o.v)});
  // Pastrez campurile interne ale inregistrarii existente — functia reconstruieste obiectul de la
  // zero, iar fara asta s-ar pierde orice camp intern (regula din CLAUDE.md).
  var hbvForm=!!document.getElementById('f-aes-statvacc');   // 0.26 (4) - citit inainte de primul await
  if(id&&!(await _editCheckConflict('aes_events',id)))return;   // v13.98
  var vechi=id?(await ga('aes_events')).find(function(x){return x.id===id}):null;
  var rec={kind:'event',year:yearOfDate(data),cod:cod,date:data,ora:v('f-aes-ora'),
    categorie:v('f-aes-categ'),section:v('f-aes-sec'),loc:v('f-aes-loc').trim(),
    status_vacc:v('f-aes-statvacc'),vacc_initiata:v('f-aes-vaccini'),vacc_finalizata:v('f-aes-vaccfin'),
    vechime_prof:v('f-aes-vprof'),vechime_serviciu:v('f-aes-vserv'),
    nat_intepare:v('f-aes-intepare'),nat_taiere:v('f-aes-taiere'),leziune:v('f-aes-leziune'),
    nat_contact:v('f-aes-contact'),fluid:v('f-aes-fluid').trim(),loc_contact:v('f-aes-loccontact'),
    nat_aerosoli:v('f-aes-aerosoli'),manevra:v('f-aes-manevra'),
    mecanism:v('f-aes-mecanism'),precautiuni:v('f-aes-precautiuni'),epp:epp,
    dispozitiv:v('f-aes-disp'),moment:v('f-aes-moment'),
    sig_exista:v('f-aes-sig'),sig_activat:v('f-aes-sigact'),
    cutie_prezenta:v('f-aes-cutie'),cutie_supra:v('f-aes-cutiesupra'),
    fisa_primita:v('f-aes-primita'),fisa_validata:v('f-aes-validata'),fisa_transmisa:v('f-aes-transmisa'),
    masuri:v('f-aes-masuri').trim(),notes:v('f-aes-notes').trim()};
  if(vechi)Object.keys(vechi).forEach(function(k){if(k.charAt(0)==='_'&&rec[k]===undefined)rec[k]=vechi[k]});
  // fara statusul HVB in formular (bifa oprita) raman valorile vechi, nu se sterg
  if(!hbvForm){['status_vacc','vacc_initiata','vacc_finalizata'].forEach(function(k){rec[k]=vechi&&vechi[k]||''})}
  if(id)rec.id=id;
  await pt('aes_events',rec);
  logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' occupational exposure '+cod:(id?'Editata':'Adaugata')+' expunere accidentala '+cod);
  closeM();toastSaved();render();
}

async function delAES(id){
  if(!confirm(_M('Stergi aceasta inregistrare de expunere?')))return;
  const u=[];await dl('aes_events',id,u);logActivity(CFG.lang==='en'?'Deleted occupational exposure':'Stearsa expunere accidentala');await delDone(u);
}

// ═══ FIGURA 2 — tabelul primit de la medicina muncii ═══
// Ordinul, atributiile medicului de medicina muncii lit. (h): completeaza anual evidenta
// vaccinarilor personalului expus „si o trimite la serviciul/compartimentul/medicul responsabil
// pentru prevenirea IAAM". Deci CPIAAM PRIMESTE tabelul; nu il calculeaza. Coloana de expuneri
// inregistrate se afiseaza totusi din evenimentele proprii, ca sa se vada daca cele doua evidente
// se potrivesc — o nepotrivire inseamna fise care nu au ajuns la CPIAAM.
const AES_FIG2_COL=[
  {k:'vaccinati',   ro:'Vaccinati postexpunere',        en:'Vaccinated post-exposure'},
  {k:'testati_imed',ro:'Testati imediat dupa expunere', en:'Tested immediately after exposure'},
  {k:'testati_6l',  ro:'Testati la 6 luni',             en:'Tested at 6 months'},
  {k:'sc_hiv',      ro:'Seroconversie HIV',             en:'HIV seroconversion'},
  {k:'sc_aghbs',    ro:'Seroconversie AgHBs pozitiv',   en:'HBsAg positive'},
  {k:'sc_achbs',    ro:'Seroconversie Ac antiHBs pozitiv',en:'Anti-HBs positive'},
  {k:'sc_vhc',      ro:'Seroconversie VHC',             en:'HCV seroconversion'}
];
async function aesEditFig2(){
  const isEN=CFG.lang==='en';const y=A.year;
  const r=(await ga('aes_events')).find(function(x){return x.kind==='fig2'&&x.year===y})||{};
  const d=r.date||{};
  const cat=AES_CATEG.filter(function(c){return c.fig2});
  const f=await aesUnitSheet(y);
  let h='<div class="ib inf aesd-mb10"><span>'+
    (_aesEu()?(isEN?'This is the table <strong>occupational health fills in and sends to the infection prevention team</strong> every year. It is entered here as an aggregate, exactly like patient-days come from Hospital Statistics — the app holds no one\'s individual vaccination or serology.'
         :'E tabelul pe care <strong>medicina muncii il completeaza si il trimite anual echipei de prevenire a infectiilor</strong>. Se introduce aici ca agregat, exact cum vin om-zilele din Statistici Spital — aplicatia nu tine vaccinarea sau serologia nimanui, individual.'):
    (isEN?'This is the table <strong>occupational health fills in and sends to the infection prevention team</strong> every year (order, duties of the occupational physician, letter h). It is entered here as an aggregate, exactly like patient-days come from Hospital Statistics — the app holds no one\'s individual vaccination or serology.'
         :'E tabelul pe care <strong>medicina muncii il completeaza si il trimite anual la CPIAAM</strong> (ordinul, atributiile medicului de medicina muncii, litera h). Se introduce aici ca agregat, exact cum vin om-zilele din Statistici Spital — aplicatia nu tine vaccinarea sau serologia nimanui, individual.'))+
    '</span></div>';
  h+='<div class="aesd-oxauto"><table class="dt"><thead><tr><th>'+(isEN?'Category':'Categoria')+'</th>'+
    '<th>'+(isEN?'Exposures (from this app)':'Expuneri (din aplicatie)')+'</th>'+
    AES_FIG2_COL.map(function(c){return '<th>'+esc(_aesL(c))+'</th>'}).join('')+'</tr></thead><tbody>';
  cat.forEach(function(c){
    h+='<tr><td><strong>'+esc(_aesL(c))+'</strong></td>'+
      '<td class="aesd-taright">'+(f.fig2Expuneri[c.v]||0)+'</td>'+
      AES_FIG2_COL.map(function(col){
        var val=(d[c.v]&&d[c.v][col.k]!=null)?d[c.v][col.k]:'';
        return '<td><input type="number" min="0" id="f-aesf2-'+c.v+'-'+col.k+'" value="'+esc(val)+'" class="aesd-w70-p4"></td>';
      }).join('')+'</tr>';
  });
  h+='</tbody></table></div>';
  openM((isEN?'Annual table from occupational health — ':'Tabelul anual de la medicina muncii — ')+y,h,
    '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'+
    '<button class="btn bp" onclick="saveAESFig2()">'+T('btn_save')+'</button>');
  attachDirtyTracking();
}
async function saveAESFig2(){
  var y=A.year;var d={};
  AES_CATEG.filter(function(c){return c.fig2}).forEach(function(c){
    d[c.v]={};
    AES_FIG2_COL.forEach(function(col){
      var el=document.getElementById('f-aesf2-'+c.v+'-'+col.k);
      d[c.v][col.k]=el?el.value.trim():'';
    });
  });
  var vechi=(await gaAll('aes_events')).find(function(x){return x.kind==='fig2'&&x.year===y});
  var rec={kind:'fig2',year:y,id:'aesfig2_'+y,date:d};
  if(vechi)Object.keys(vechi).forEach(function(k){if(k.charAt(0)==='_'&&rec[k]===undefined)rec[k]=vechi[k]});
  await pt('aes_events',rec);
  closeM();toastSaved();render();
}

// ═══ WORD — analiza anuala, partea CPIAAM ═══
async function genAESUnitSheetWord(){
  const isEN=CFG.lang==='en';const y=A.year;
  showGen();
  try{
    const f=await aesUnitSheet(y);
    const {Document,Packer,Table,WidthType}=docx;
    const children=[];
    children.push(wH1((isEN?'Accidental exposure to biological products — annual analysis ':'Expunerea accidentala la produse biologice — analiza anuala ')+y));
    children.push(wP(CFG.hospital_name||'',{size:22,bold:true}));
    children.push(wP(isEN?'Circumstance and risk-factor analysis carried out by the infection prevention team.'
                         :_aesEu()?'Analiza circumstantelor si a factorilor de risc, realizata de echipa de prevenire a infectiilor.':'Analiza circumstantelor si a factorilor de risc, realizata de CPIAAM.',{size:18,italics:true}));
    children.push(wSp(120));

    const W=[6200,2800];
    const rnd=function(e,v){return [e,(v===null||v===undefined||v==='')?'—':fn(v)]};
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W,rows:[
      wTblHead([isEN?'Indicator':'Indicator',isEN?'Value':'Valoare'],W),
      wTblRow(rnd(isEN?'Average beds':'Numar paturi (medie)',f.paturi),W),
      wTblRow(rnd(isEN?'Patient-days':'Numar zile-pacient',f.omZile),W,true),
      wTblRow(rnd(isEN?'Total exposures recorded':'Total expuneri inregistrate',f.total),W),
      wTblRow(rnd(isEN?'Percutaneous':'Percutanate',f.percutanate),W,true),
      wTblRow(rnd(isEN?'Mucosal':'Mucosale',f.mucosale),W),
      wTblRow(rnd(isEN?'Cutaneous':'Cutanate',f.cutanate),W,true),
      wTblRow(rnd(isEN?'Aerosols':'Prin aerosoli',f.aerosoli),W),
      wTblRow(rnd(isEN?'Deep injuries':'Leziuni profunde',f.leziuniProfunde),W,true),
      wTblRow(rnd(isEN?'During emergency situations':'Produse in situatii de urgenta',f.inUrgenta),W)
    ]}));
    children.push(wSp(140));

    children.push(wH1(isEN?'Derived indicators':'Indicatori derivati'));
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W,rows:[
      wTblHead([isEN?'Indicator':'Indicator',isEN?'Value':'Valoare'],W),
      wTblRow([isEN?'Exposures / 1000 patient-days':'Expuneri / 1000 zile-pacient',
        f.rataMiiZile===null?(isEN?'— (no patient-days recorded)':'— (fara om-zile inregistrate)'):indFmt(f.rataMiiZile)],W),
      wTblRow([isEN?'Exposures / 100 beds':'Expuneri / 100 paturi',
        f.rataSutaPaturi===null?(isEN?'— (no bed data recorded)':'— (fara date despre paturi)'):indFmt(f.rataSutaPaturi)],W,true)
    ]}));
    children.push(wSp(140));

    if(f.total){
      const W3=[5000,2000,2000];
      const tab=function(titlu,obj){
        children.push(wH1(titlu));
        const chei=Object.keys(obj).sort(function(a,b){return obj[b]-obj[a]});
        children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W3,rows:[
          wTblHead([titlu,isEN?'Cases':'Cazuri','%'],W3)
        ].concat(chei.map(function(k,i){
          return wTblRow([k,String(obj[k]),fp(obj[k],f.total)],W3,i%2===1);
        }))}));
        children.push(wSp(120));
      };
      tab(_aesEu()?(isEN?'By mechanism':'Pe mecanism'):(isEN?'By mechanism (official form)':'Pe mecanismul din fisa oficiala'),f.peMecanism);
      tab(isEN?'Where the process breaks':'Unde se rupe procesul',f.peMoment);
      tab(isEN?'By professional category':'Pe categorii profesionale',f.peCategorie);

      const constatari=_aesConstatari(f);
      if(constatari.length){
        children.push(wH1(isEN?'Findings and preventive measures':'Constatari si masuri de prevenire'));
        constatari.forEach(function(c){
          children.push(wP('• '+c.t,{bold:true}));
          children.push(wP('   '+c.f,{size:18,italics:true}));
        });
        children.push(wSp(120));
      }
    }

    children.push(wP(_aesEu()?(isEN
      ?'The register of accidental exposures, the exposure assessment, post-exposure prophylaxis, the monitoring calendar, seroconversion and case closure are kept by occupational health. This document contains the infection prevention team\'s part of the prevention and follow-up required by Directive 2010/32/EU (Annex, clauses 6, 9 and 10): the analysis of the circumstances, of the risk factors and the preventive measures.'
      :'Registrul expunerilor accidentale, evaluarea expunerii, profilaxia post-expunere, calendarul de monitorizare, seroconversia si inchiderea cazului sunt tinute de medicina muncii. Documentul de fata contine partea echipei de prevenire a infectiilor din prevenirea si urmarirea cerute de Directiva 2010/32/UE (anexa, clauzele 6, 9 si 10): analiza circumstantelor, a factorilor de risc si masurile de prevenire.'):(isEN
      ?'The register of accidental exposures, the exposure assessment, post-exposure prophylaxis, the monitoring calendar, seroconversion and case closure are kept by occupational health. This document contains the part the order assigns to the infection prevention team: the analysis of the circumstances, of the risk factors and the preventive measures.'
      :'Registrul expunerilor accidentale, evaluarea expunerii, profilaxia post-expunere, calendarul de monitorizare, seroconversia si inchiderea cazului sunt tinute de medicina muncii. Documentul de fata contine partea pe care ordinul o da CPIAAM: analiza circumstantelor, a factorilor de risc si masurile de prevenire.'),
      {size:16,italics:true}));

    const doc=new Document({sections:[{children:children}]});
    const blob=await Packer.toBlob(doc);
    saveAs(blob,(isEN?'Exposure_analysis_':'Analiza_AES_')+y+'.docx');
  }catch(e){errAlert(e,'Nu am putut genera analiza anuala.','Could not generate the annual analysis.')}
  finally{hideGen()}
}

// Lista lunara care se transmite la DSP pana in data de 5 pentru luna anterioara — sarcina din
// Ord. 1101/2016, citata verbatim in capul fisierului. Contine codurile, nu persoanele: cheia
// cod-persoana ramane la medicina muncii, iar fisele nominale se trimit separat de ei.
// 1.0 G0-b - luna propusa si anul ei. Pana la 1.0 propunerea era luna anterioara a ceasului, cu anul din bara: in ianuarie, cu bara pe anul
// nou, iesea decembrie al anului nou (o luna viitoare, fara expuneri), nu decembrie al anului incheiat. Acum: cu bara pe anul de azi, luna
// anterioara (in ianuarie, decembrie al anului trecut, iar anul listei devine acela); cu bara pe un an trecut, decembrie al lui; cu bara pe un an
// viitor, ianuarie. Anul ales se scrie in intrebare, ca userul sa vada pentru ce an tasteaza luna.
function aesDefaultMonth(barYear,now){
  var cy=now.getFullYear(),cm=now.getMonth()+1;
  if(barYear<cy)return {y:barYear,m:12};
  if(barYear>cy)return {y:barYear,m:1};
  return cm===1?{y:cy-1,m:12}:{y:cy,m:cm-1};
}
async function genAESLunarWord(){
  const isEN=CFG.lang==='en';
  // Implicit luna anterioara — chiar aia se raporteaza pana in 5.
  const def=aesDefaultMonth(A.year,new Date()),y=def.y;
  const raspuns=prompt((isEN?'Month to transmit (1-12), year ':'Luna de transmis (1-12), anul ')+y+':',String(def.m));
  if(raspuns===null)return;
  const m=parseInt(raspuns,10);
  if(!(m>=1&&m<=12)){alert(_M('Luna trebuie sa fie intre 1 si 12.'));return}
  showGen();
  try{
    const pref=y+'-'+String(m).padStart(2,'0');
    const list=(await ga('aes_events')).filter(function(r){
      return r.kind==='event'&&String(r.date||'').indexOf(pref)===0;
    }).sort(function(a,b){return (a.date||'').localeCompare(b.date||'')});
    if(!list.length){alert(_Mf('Nu exista expuneri inregistrate pe luna {luna}.',{luna:(MO[m-1]||m)+' '+y}));return}
    const {Document,Packer,Table,WidthType}=docx;
    const children=[];
    children.push(wH1((isEN?'Accidental exposures — ':'Expuneri accidentale la produse biologice — ')+(MO[m-1]||m)+' '+y));
    children.push(wP(CFG.hospital_name||'',{size:22,bold:true}));
    children.push(wSp(120));
    const W=[1200,1500,1700,1800,1500,1300];
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W,rows:[
      wTblHead([isEN?'Date':'Data',isEN?'Code':'Cod',isEN?'Category':'Categorie',
        isEN?'Ward':'Sectie',isEN?'Type':'Tipul',isEN?'Transmitted':'Transmisa'],W)
    ].concat(list.map(function(r,i){
      var t=aesTipExpunere(r);
      return wTblRow([aesFmtDate(r.date),r.cod||'—',_aesName(AES_CATEG,r.categorie),
        r.section?rSec(r.section):'—',t?aesTipName(t):'—',
        r.fisa_transmisa?fmtDate(r.fisa_transmisa):'—'],W,i%2===1);
    }))}));
    children.push(wSp(160));
    const netr=list.filter(function(r){return !r.fisa_transmisa}).length;
    children.push(wP((isEN?'Total: ':'Total: ')+list.length+(isEN?' '+enPl(list.length,'exposure','exposures')+'.':' expunere(i).')+
      (netr?(isEN?' Not yet transmitted: '+netr+'.':' Netransmise inca: '+netr+'.'):''),{bold:true}));
    children.push(wSp(120));
    if(_aesEu())children.push(wP(isEN
      ?'Transmitted as the national rules require (Directive 2010/32/EU, Annex, clause 9: injuries are reported immediately under the employer\'s procedure). Persons are identified by internal code; the key linking the code to a person is kept by occupational health, together with serology and post-exposure follow-up.'
      :'Se transmite cum cer regulile nationale (Directiva 2010/32/UE, anexa, clauza 9: ranirile se raporteaza imediat, dupa procedura angajatorului). Persoanele sunt identificate prin cod intern; cheia care leaga codul de persoana e tinuta de medicina muncii, impreuna cu serologia si urmarirea post-expunere.',
      {size:16,italics:true}));
    else children.push(wP(isEN
      ?('Sent monthly, by the 5th of the month, for the previous month ('+cpv('regulations.mainOrder')+'). Persons are identified by internal code; the key linking the code to a person is kept by occupational health, together with serology and post-exposure follow-up.')
      :'Se trimite lunar, pana in data de 5 a lunii, pentru luna anterioara (Ord. 1101/2016). Persoanele sunt identificate prin cod intern; cheia care leaga codul de persoana e tinuta de medicina muncii, impreuna cu serologia si urmarirea post-expunere.',
      {size:16,italics:true}));
    const doc=new Document({sections:[{children:children}]});
    const blob=await Packer.toBlob(doc);
    saveAs(blob,(isEN?'Exposures_':'AES_')+y+'_'+String(m).padStart(2,'0')+'.docx');
  }catch(e){errAlert(e,'Nu am putut genera lista lunara.','Could not generate the monthly list.')}
  finally{hideGen()}
}

// ═══ FIGURA 3 — fisa unitatii privind vaccinarea antihepatita B a personalului ═══
// Ord. 1101/2016, Anexa 3, atributiile serviciului/compartimentului de prevenire a IAAM, verbatim:
//   „intocmeste si transmite ANUAL catre directia de sanatate publica judeteana si a municipiului
//    Bucuresti fisa unitatii sanitare privind situatia vaccinarii antihepatita B a personalului
//    medico-sanitar, de ingrijire si auxiliar, conform machetei prezentate in figura 3."
// DIFERENTA fata de Figura 2, si de aceea sunt doua ecrane separate: Figura 2 o completeaza medicul
// de medicina muncii si o trimite la CPIAAM (deci noi o PRIMIM), iar la ea semneaza managerul si
// medicul de medicina muncii; Figura 3 o INTOCMESTE CPIAAM, si o semneaza managerul impreuna cu
// seful serviciului de prevenire a IAAM. Trece testul de scop din CLAUDE.md — produce un document
// semnat de CPIAAM. Cifrele vin tot agregat de la evidenta de personal si de la medicina muncii;
// aplicatia nu tine statusul vaccinal individual al nimanui.
// Acopera TOT personalul angajat, nu doar pe cei expusi accidental — alt numitor decat Figura 2.
const AES_FIG3_COL=[
  {k:'angajat',    ro:'Personal angajat',                       en:'Staff employed'},
  {k:'vacc_inain', ro:'Vaccinat HB inainte de anul raportarii', en:'HB-vaccinated before the reporting year'},
  {k:'vacc_anul',  ro:'Vaccinat HB in anul raportarii',         en:'HB-vaccinated during the reporting year'},
  {k:'ac_prezenti',ro:'Cu Ac antiHBs prezenti (vaccinare incerta/neefectuata)',en:'Anti-HBs present (uncertain/no vaccination)'}
];
async function aesEditFig3(){
  const isEN=CFG.lang==='en';const y=A.year;
  const r=(await ga('aes_events')).find(function(x){return x.kind==='fig3'&&x.year===y})||{};
  const d=r.date||{};
  const cat=AES_CATEG.filter(function(c){return c.fig2});
  let h='<div class="ib inf aesd-mb10"><span>'+
    (_aesEu()?(isEN?'Staff vaccination coverage, drawn up by the IPC team with occupational health for the hospital management (Directive 2010/32/EU, Annex, clause 6: vaccination is offered where the risk assessment shows a risk). It covers <strong>all employed staff</strong>, not only those accidentally exposed. The figures are entered in aggregate; the application keeps no one\'s individual vaccination status.'
               :'Acoperirea vaccinala a personalului, intocmita de echipa IPC cu medicina muncii, pentru conducerea spitalului (Directiva 2010/32/UE, anexa, clauza 6: vaccinarea se ofera unde evaluarea riscului arata un risc). Acopera <strong>tot personalul angajat</strong>, nu doar pe cei expusi accidental. Cifrele se introduc agregat; aplicatia nu tine statusul vaccinal individual al nimanui.'):
    isEN?(esc(cpv('regulations.mainOrder'))+', Annex 3: the infection prevention team <strong>draws up and transmits</strong> this sheet to the public health authority every year, and its head signs it alongside the manager. It covers <strong>all employed staff</strong>, not only those accidentally exposed — a different denominator from the occupational-medicine table. The figures are entered in aggregate; the app holds no individual vaccination status.')
         :'Ord. 1101/2016, Anexa 3: CPIAAM <strong>intocmeste si transmite</strong> anual fisa asta la DSP, iar seful serviciului o semneaza alaturi de manager. Acopera <strong>tot personalul angajat</strong>, nu doar pe cei expusi accidental — alt numitor decat tabelul de la medicina muncii. Cifrele se introduc agregat; aplicatia nu tine statusul vaccinal individual al nimanui.')+
    '</span></div>';
  h+='<div class="aesd-oxauto"><table class="dt"><thead><tr><th>'+(isEN?'Category':'Categoria')+'</th>'+
    AES_FIG3_COL.map(function(c){return '<th>'+esc(_aesL(c))+'</th>'}).join('')+'</tr></thead><tbody>';
  cat.forEach(function(c){
    h+='<tr><td><strong>'+esc(_aesL(c))+'</strong></td>'+
      AES_FIG3_COL.map(function(col){
        var val=(d[c.v]&&d[c.v][col.k]!=null)?d[c.v][col.k]:'';
        return '<td><input type="number" min="0" id="f-aesf3-'+c.v+'-'+col.k+'" value="'+esc(val)+'" class="aesd-w80-p4"></td>';
      }).join('')+'</tr>';
  });
  h+='</tbody></table></div>'+
    '<div class="ib inf aesd-fs11-mt8"><span>'+
    (isEN?'The total row is computed from the categories when the sheet is generated.'
         :'Randul „total" se calculeaza din categorii la generarea fisei.')+'</span></div>';
  openM((isEN?'Unit sheet — anti-HBV vaccination of staff — ':'Fisa unitatii — vaccinarea anti-HVB a personalului — ')+y,h,
    '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'+
    '<button class="btn bp" onclick="saveAESFig3()">'+T('btn_save')+'</button>');
  attachDirtyTracking();
}
async function saveAESFig3(){
  var y=A.year;var d={};
  AES_CATEG.filter(function(c){return c.fig2}).forEach(function(c){
    d[c.v]={};
    AES_FIG3_COL.forEach(function(col){
      var el=document.getElementById('f-aesf3-'+c.v+'-'+col.k);
      d[c.v][col.k]=el?el.value.trim():'';
    });
  });
  var vechi=(await gaAll('aes_events')).find(function(x){return x.kind==='fig3'&&x.year===y});
  var rec={kind:'fig3',year:y,id:'aesfig3_'+y,date:d};
  if(vechi)Object.keys(vechi).forEach(function(k){if(k.charAt(0)==='_'&&rec[k]===undefined)rec[k]=vechi[k]});
  await pt('aes_events',rec);
  closeM();toastSaved();render();
}
// Totalul pe coloana — suma categoriilor. Intoarce null cand nicio categorie nu e completata, ca sa
// nu iasa un 0 fals intr-un document trimis la DSP (regula „Rate si numitori" din CLAUDE.md).
function _aesFig3Total(d,k){
  var s=0,n=0;
  AES_CATEG.filter(function(c){return c.fig2}).forEach(function(c){
    var v=d[c.v]&&d[c.v][k];
    if(v!==''&&v!=null&&!isNaN(+v)){s+=+v;n++}
  });
  return n?s:null;
}
async function genAESFig3Word(){
  const isEN=CFG.lang==='en';const y=A.year;
  showGen();
  try{
    const rec=(await ga('aes_events')).find(function(x){return x.kind==='fig3'&&x.year===y});
    if(!rec||!rec.date){alert(_M('Completeaza intai fisa de vaccinare a personalului.'));return}
    const d=rec.date;
    const {Document,Packer,Table,WidthType}=docx;
    const children=[];
    children.push(wH1(isEN?'Unit sheet — anti-hepatitis B vaccination of medical, care and auxiliary staff'
                          :'Fisa unitatii sanitare privind vaccinarea antihepatita B a personalului medico-sanitar, de ingrijire si auxiliar'));
    children.push(wP((isEN?'Reporting year: ':'Anul raportarii: ')+y,{bold:true}));
    children.push(wP((CFG.hospital_name||''),{size:22,bold:true}));
    children.push(wSp(140));
    const W=[2600,1600,1600,1600,1600];
    const cap=[isEN?'Category':'Categoria'].concat(AES_FIG3_COL.map(function(c){return _aesL(c)}));
    const randuri=[wTblHead(cap,W)];
    const fmt=function(v){return (v===''||v==null)?'—':String(v)};
    randuri.push(wTblRow(['total'].concat(AES_FIG3_COL.map(function(c){
      var t=_aesFig3Total(d,c.k);return t===null?'—':String(t);
    })),W));
    AES_CATEG.filter(function(c){return c.fig2}).forEach(function(c,i){
      randuri.push(wTblRow([_aesL(c)].concat(AES_FIG3_COL.map(function(col){
        return fmt(d[c.v]?d[c.v][col.k]:'');
      })),W,i%2===0));
    });
    children.push(new Table({width:{size:9000,type:WidthType.DXA},columnWidths:W,rows:randuri}));
    children.push(wSp(240));
    children.push(wP(isEN?'Hospital manager,':'Manager,',{bold:true}));
    children.push(wP('..........................................'));
    children.push(wSp(120));
    children.push(wP(isEN?'Head of the infection prevention service/department,'
                         :'Seful serviciului/compartimentului de prevenire a infectiilor asociate asistentei medicale,',{bold:true}));
    children.push(wP('..........................................'));
    children.push(wSp(160));
    if(_aesEu())children.push(wP(isEN?'Prepared annually for the hospital management and occupational health; transmitted further as the national rules require.':'Se intocmeste anual pentru conducerea spitalului si medicina muncii; se transmite mai departe cum cer regulile nationale.',{size:16,italics:true}));
    // 0.39 T8 (D5-a) - „county” = valoarea editiei RO; termsEn.regional a iesit din schema si din COUNTRY (ramura cu regulile RO, singurul cititor)
    else children.push(wP(isEN?('Transmitted annually to the county public health authority ('+cpv('regulations.mainOrder')+', Annex 3, figure 3).')
                         :'Se transmite anual directiei de sanatate publica judetene si a municipiului Bucuresti (Ord. 1101/2016, Anexa 3, figura 3).',
      {size:16,italics:true}));
    const doc=new Document({sections:[{children:children}]});
    const blob=await Packer.toBlob(doc);
    saveAs(blob,(isEN?'HBV_Vaccination_Unit_Sheet_':'Fisa_Unitatii_Vaccinare_HVB_')+y+'.docx');
  }catch(e){errAlert(e,'Nu am putut genera fisa unitatii.','Could not generate the unit sheet.')}
  finally{hideGen()}
}
