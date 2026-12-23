// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Raport microbiologic trimestrial / anual
// ═════════════════════════════════════════════════════════════
// Reproduce raportul pe care laboratorul si CPIAAM il fac manual: enumerarea tulpinilor izolate
// pe germen, produs si sectie, plus tabelul de rezistenta pe categorii de antibiotice.
// Citeste din `lab_isolates` — acelasi store in care importa deja antibiograma.js, deci nu se
// introduc date de doua ori.
//
// VERIFICAT pe raportul real al colegei (trim. I 2025, 78 de izolate): toate cele 8 numaratori de
// tulpini si toate cele 9 procente ies identic — S. aureus / Oxacilina 12/20 = 60%,
// Klebsiella / Augmentin 11/16 = 68,75%, E. coli / Biseptol 15/29 = 51,72%.
//
// ═══ CELE DOUA MODURI DE NUMITOR, SI DE CE CONTEAZA ═══
// Tabelul de lucru al laboratorului marcheaza DOAR rezistentele; o casuta goala inseamna ori
// „testat si sensibil", ori „netestat", si nu se poate spune care. Raportul manual trateaza goalele
// ca nerezistent si imparte la TOTALUL tulpinilor din acel germen — de aceea iese 89,65% la
// E. coli / Ampicilina (26 din 29). Cand datele au S/I/R complet, numitorul corect e cate au fost
// TESTATE, nu cate au fost izolate.
// Modul se detecteaza singur si se SCRIE IN RAPORT, ca nimeni sa nu compare doua trimestre
// calculate altfel. Nu ghicim si nu convertim tacit.
//
// ATENTIE la clasificarea MDR/XDR: pe date „doar R" ea NU se poate face — Magiorakos cere
// nesensibil din cate au fost testate. Vezi nota din raport.

// Categoriile in care se raporteaza rezistenta. Ordinea conteaza: se ia PRIMA potrivire, deci
// cele specifice stau inaintea celor generale (Gentamicina inaintea Aminoglicozidelor).
// Denumirile din laborator vin cu greseli de tastare, rupturi de rand, denumiri comerciale si
// prescurtari — de aceea potrivirea e pe expresie, nu pe lista de nume exacte. Exemple reale
// intalnite: „Eriritromicina", „Norfolxacin", „Ceftriaxon e", „Biseptol", „Augmentin",
// „Ac.nalidixic", „Piperacilin /Taz" si „Piperacilina/tazz" in acelasi set de tabele.
const MIC_CAT=[
  {k:'oxacilina',   ro:'Oxacilina (meticilino-rezistenta)', en:'Oxacillin (methicillin resistance)', re:/oxacil+in|meticil+in|methicil+in|cefoxitin/},
  {k:'ampicilina',  ro:'Ampicilina',                        en:'Ampicillin',                         re:/^ampicil+in/},
  {k:'amoxiclav',   ro:'Amoxicilina + acid clavulanic',     en:'Amoxicillin-clavulanate',            re:/amoxi.*clav/,atc:'J01CR02'},   // + ATB_SINONIME (0.21)
  {k:'penicilina',  ro:'Penicilina',                        en:'Penicillin',                         re:/^penicil+in|benz[iy]l ?penicil+in/},
  {k:'ceftarolina', ro:'Cefalosporine anti-MRSA (ceftarolina)', en:'Anti-MRSA cephalosporins',    re:/ceftarolin|ceftobiprol/},
  // v0.14 - Reg. (UE) 2026/2097 (anexa II, 4.1.1) cere si „noi agenti antimicrobieni”. Inainte ceftazidim-avibactam cadea
  // la „Cefalosporine G2/G3” (contine „ceftazidim”), meropenem-vaborbactam si imipenem-relebactam la „Carbapeneme”, iar
  // cefepima, cefiderocolul si aztreonamul nu se potriveau cu nimic. Combinatiile noi stau deci INAINTEA categoriilor vechi.
  {k:'bl_nou',      ro:'Beta-lactamice + inhibitori noi',  en:'New beta-lactam/beta-lactamase inhibitor combinations', re:/avibactam|vaborbactam|relebactam|ceftolozan/},
  {k:'cefiderocol', ro:'Cefiderocol',                       en:'Cefiderocol',                        re:/cefiderocol/},
  {k:'ceph4',       ro:'Cefalosporine G4 (cefepima)',       en:'4th gen. cephalosporins (cefepime)', re:/cefepim|cefpirom/},
  {k:'ceph23',      ro:'Cefalosporine G2/G3',               en:'2nd/3rd gen. cephalosporins',        re:/cefuroxim|cefotaxim|ceftriaxon|ceftazidim|cefoperazon|cefixim|ceftibuten|cefpodoxim|cefalexin|cephalexin|cefazolin|cefalotin|cephalothin/},
  {k:'carbapeneme', ro:'Carbapeneme',                       en:'Carbapenems',                        re:/imipenem|meropenem|ertapenem|doripenem/},
  {k:'aztreonam',   ro:'Aztreonam',                         en:'Aztreonam',                          re:/aztreonam/},
  {k:'fluoroq',     ro:'Fluorochinolone',                   en:'Fluoroquinolones',                   re:/ciprofloxacin|levofloxacin|ofloxacin|norfl|norfol|moxifloxacin|acid nalidixic|ac\.?\s*nalidixic|nalidixic acid/},
  {k:'macrolide',   ro:'Macrolide',                         en:'Macrolides',                         re:/eritromicin|eriritromicin|erythromycin|claritromicin|clarithromycin|azitromicin|azithromycin/},
  {k:'clindamicina',ro:'Clindamicina',                      en:'Clindamycin',                        re:/clindam[iy]cin|lincom[iy]cin/},
  {k:'gentamicina', ro:'Gentamicina',                       en:'Gentamicin',                         re:/^gentamicin/},
  {k:'aminogliz',   ro:'Alte aminoglicozide',               en:'Other aminoglycosides',              re:/amikacin|tobram[iy]cin|netilm[iy]cin|kanam[iy]cin|streptom[iy]cin/},
  {k:'sxt',         ro:'Trimetoprim-Sulfametoxazol',        en:'Trimethoprim-sulfamethoxazole',      re:/trimetoprim|trimethoprim|sulfametoxazol|sulfamethoxaz|cotrimoxazol/,atc:'J01EE01'},   // + ATB_SINONIME (0.21)
  {k:'tetracicline',ro:'Tetracicline',                      en:'Tetracyclines',                      re:/tetrac[iy]clin|doxic[iy]clin|doxyc[iy]clin|minoc[iy]clin|tigec[iy]clin/},
  {k:'glicopept',   ro:'Glicopeptide (vancomicina)',        en:'Glycopeptides (vancomycin)',         re:/vancom[iy]cin|teicoplanin/},
  {k:'linezolid',   ro:'Linezolid',                         en:'Linezolid',                          re:/linezolid|tedizolid/},
  // v0.17 - categorii care lipseau (lista de defecte demo, punctul 13): daptomicina si antifungicele (Candida, mucegaiuri)
  {k:'daptomicina', ro:'Daptomicina',                       en:'Daptomycin',                         re:/daptom[iy]cin/},
  {k:'azoli',       ro:'Antifungice azolice',               en:'Azole antifungals',                  re:/fluconazol|voriconazol|itraconazol|posaconazol|isavuconazol|ketoconazol/},
  {k:'echinocand',  ro:'Echinocandine',                     en:'Echinocandins',                      re:/caspofungin|micafungin|anidulafungin|rezafungin/},
  {k:'amfotericina',ro:'Amfotericina B',                    en:'Amphotericin B',                     re:/amfotericin|amphotericin/},
  {k:'flucitozina', ro:'Flucitozina',                       en:'Flucytosine',                        re:/flucitozin|flucytosin|5 ?fc\b|5-fc\b/},
  {k:'nitrofur',    ro:'Nitrofurantoin',                    en:'Nitrofurantoin',                     re:/nitrofurantoin/},
  {k:'fosfomicina', ro:'Fosfomicina',                       en:'Fosfomycin',                         re:/fosfom[iy]cin/},
  {k:'colistin',    ro:'Colistin / polimixine',             en:'Colistin / polymyxins',              re:/colistin|polimixin|polymyxin/},
  {k:'rifampicina', ro:'Rifampicina',                       en:'Rifampicin',                         re:/rifampicin|rifampin/},
  {k:'cloramfenicol',ro:'Cloramfenicol',                    en:'Chloramphenicol',                    re:/cloramfenicol|chloramphenicol/},
  {k:'piptazo',     ro:'Piperacilina/tazobactam',           en:'Piperacillin-tazobactam',            re:/piperacil+in/,atc:'J01CR05'}   // + ATB_SINONIME (0.21)
];
function _micL(o){return (CFG.lang==='en'&&o&&o.en)?o.en:(o?o.ro:'')}
// Normalizare identica cu cea din motorul de clasificare: fara diacritice, fara punctuatie.
function _micNorm(s){
  return String(s||'').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g,'')
    .replace(/[ţț]/g,'t').replace(/[şș]/g,'s')
    .replace(/\s+/g,' ').trim();
}
// 0.21 (R3) - denumirile scurte si comerciale (Augmentin, Biseptol, Tazocin, SXT ...) vin din ATB_SINONIME (data_atb.js), aceeasi
// lista pe care o citesc motorul XDR si importurile de laborator; categoriile de mai sus care au `atc` o consulta dupa expresie.
// Potrivirea pastreaza felul vechi al expresiilor de aici: un nume lung se cauta in denumire („Augmentin 1 g”), un cod scurt
// (<=4 litere) doar ca un cuvant intreg („SXT”, „TMP/SXT”). Prima potrivire castiga, in aceeasi ordine ca inainte.
function _micSin(n,atc){
  if(!atc||typeof ATB_SINONIME==='undefined'||!ATB_SINONIME[atc])return false;
  var t=' '+String(n||'').replace(/[^a-z0-9]+/g,' ').trim()+' ';
  return ATB_SINONIME[atc].some(function(s){var x=_micNorm(s).replace(/[^a-z0-9]+/g,' ').trim();if(!x)return false;
    return x.length<=4?t.indexOf(' '+x+' ')>=0:t.indexOf(x)>=0});
}
function micCategorie(numeAtb){
  var n=_micNorm(numeAtb);
  if(!n)return null;
  // Aliasul invatat are PRIORITATE fata de expresii: e o decizie luata de om pentru laboratorul
  // lui, iar expresiile sunt doar o presupunere generala. `_ignora` inseamna „nu e antibiotic",
  // marcat explicit — se trateaza ca nepotrivit, dar nu mai apare in lista de mapat.
  var al=(CFG&&CFG.atb_aliases)?CFG.atb_aliases[n]:null;
  if(al==='_ignora')return null;
  if(al){var g=MIC_CAT.find(function(x){return x.k===al});if(g)return g}
  for(var i=0;i<MIC_CAT.length;i++){if(MIC_CAT[i].re.test(n)||_micSin(n,MIC_CAT[i].atc))return MIC_CAT[i]}
  return null;
}


// ═══ INTERPRETAREA REZULTATULUI S / I / R ═══
// La 50 de spitale sunt 50 de programe de laborator si introducere libera, deci acelasi rezultat
// vine scris in zeci de feluri: „S", „s", „Sens", „SENSIBIL", „sensibila", „susceptible",
// „R", „Rez", „rezistent", „rezistenta", „I", „Int", „intermediar", si — la EUCAST din 2019 —
// „sensibil expunere crescuta", care inseamna I, nu S.
//
// ORDINEA CONDITIILOR E CRITICA: „sensibil expunere crescuta" contine cuvantul „sensibil", deci
// daca se verifica S inaintea lui, un rezultat I ar fi citit ca S — iar un izolat nesensibil ar
// disparea din numarator si ar cobori procentul de rezistenta fara nicio eroare.
//
// Ce NU se poate interpreta intoarce null si SE NUMARA, nu se presupune sensibil. Un rezultat
// necunoscut tratat tacit ca sensibil e exact tiparul care ascunde o rezistenta.
function micSIR(val){
  var v=_micNorm(val);
  if(!v)return null;
  // I inainte de S — vezi nota de mai sus.
  if(/expunere crescuta|expunere marita|increased exposure/.test(v))return 'I';
  if(/^(i|int|interm)\b|^intermediar|^intermediat|^intermediate/.test(v))return 'I';
  if(/^(r|rez|rezist|resist)\b|^rezistent|^rezistenta|^resistant|^rezistente/.test(v))return 'R';
  if(/^(s|sen|sens|sensib|suscept|sensible)\b|^sensibil|^sensibila|^susceptible/.test(v))return 'S';
  // Fara ancorare la inceput, ca ultima incercare — pentru forme de tip „rezultat: rezistent".
  if(/rezistent|resistant/.test(v))return 'R';
  if(/intermediar|intermediate/.test(v))return 'I';
  if(/sensibil|susceptible/.test(v))return 'S';
  return null;
}
// 0.19 (R1, decizia 3; din CPIAAM 14.2) - interpretori cu roluri separate (1.0 G3-c: trei, nu doi):
//  1. MARKERII DEDUSI (MRSA / MRCoNS dedus, C3G-NS, CAR-NS, VAN-NS) si DTR: „I” MEREU alaturi de R — nesensibilClasif(). Au definitiile
//     lor („non-susceptible” = R sau I in protocolul ECDC PPS v6.1, citat in pps.js; Kadri, „intermediate or resistant”).
//  1b. CLASIFICAREA MDR / XDR si sugestia MDR din fisa IAAM: dupa regula aplicatiei (xdrNesensibil / amrICounts, xdr.js, comentariul cu
//     citatele): EUCAST doar R, CLSI sau profilul 'nonsusceptible' R sau I. Clasa PDR si „posibil PDR”: R sau I (Reg. (UE) 2026/2097,
//     4.1.2). Pana la 1.0 clasificarea socotea mereu R sau I; un P. aeruginosa salbatic raportat EUCAST iesea XDR.
//  2. PROCENTELE PE ANTIBIOTIC din raportul microbiologic (coloana de rezistenta pe categorie): urmeaza standardul ales in
//     Configurare → Laborator (CFG.ast_standard, implicit EUCAST) — micNesensibil(). EUCAST: rezistenta = R, iar „I” e
//     sensibil la expunere crescuta; CLSI: rezistenta = R + I (intermediar).
function astStandard(){return (typeof CFG!=='undefined'&&CFG&&CFG.ast_standard==='CLSI')?'CLSI':'EUCAST'}
function nesensibilClasif(sir){return sir==='R'||sir==='I'}
function micNesensibil(sir){return sir==='R'||(sir==='I'&&astStandard()==='CLSI')}
// 1.0 G3-c (D-I5) - nota de metoda, scrisa din regula: citeaza 4.1.2 verbatim (definitia lui „I” si clauza PDR), Magiorakos (definitia lui
// „non-susceptible”), EUCAST v16.1 (doar titlul si versiunea: documentul nu e in Resurse) si regula aplicatiei. M4 (inchis la G3-c): EARS-Net
// exprima rezistenta ca procent de izolate R; coloana R sau I sta alaturi.
function astNesensibilText(){var isEN=typeof CFG!=='undefined'&&CFG&&CFG.lang==='en';
  var iNS=(typeof amrICounts==='function')?amrICounts():true,prof=(typeof amrClassIRule==='function')&&amrClassIRule()==='nonsusceptible';
  return (astStandard()==='CLSI'
  ?(isEN?'Resistance percentages: R or I (CLSI: I = intermediate).':'Procentele de rezistenta: R sau I (CLSI: I = intermediar).')
  :(isEN?'Resistance percentages: R only (EUCAST: I = susceptible, increased exposure).':'Procentele de rezistenta: doar R (EUCAST: I = sensibil la expunere crescuta).'))+
  (isEN
    ?' MDR/XDR classification: '+(iNS?'R or I'+(prof?' (country profile).':' (CLSI: “I” = intermediate).'):'R only.')+
     ' Magiorakos et al. 2012 define non-susceptible as “resistant, intermediate or non-susceptible when using clinical breakpoints”, written when “I” meant intermediate; with EUCAST Clinical Breakpoint Tables v16.1 (24.06.2026) and Regulation (EU) 2026/2097, Annex, 4.1.2, “I” is “Clinically Susceptible, increased exposure (I) — a micro-organism is defined as ‘susceptible, increased exposure’ (I), when there is a high likelihood of therapeutic success because exposure to the agent is increased by adjusting the dosing regimen or by its concentration at the site of infection.”'+
     ' Suspected PDR and possibly PDR count R or I, as the same clause requires: “an isolate is defined as possibly PDR, when it is either ‘resistant’ (R) or ‘susceptible, increased exposure’ (I), to all the antimicrobial agents tested in the laboratory”; a narrow panel of agents to which the wild type is “I” can therefore flag a non-MDR isolate as possibly PDR.'+
     ' The derived MRSA, C3G-NS, CAR-NS and VAN-NS markers and DTR count R or I, as in their definitions. EARS-Net expresses resistance as the percentage of R isolates; the R or I column is shown alongside.'
    :' Clasificarea MDR/XDR: '+(iNS?'R sau I'+(prof?' (profilul tarii).':' (CLSI: „I” = intermediar).'):'doar R.')+
     ' Magiorakos et al. 2012 definesc nesensibilitatea ca „resistant, intermediate or non-susceptible when using clinical breakpoints”, scris cand „I” insemna intermediar; cu EUCAST Clinical Breakpoint Tables v16.1 (24.06.2026) si Reg. (UE) 2026/2097, anexa, 4.1.2, „I” e: „un microorganism este definit ca fiind „sensibil, expunere crescută” (I) atunci când există o probabilitate mare de succes terapeutic dacă expunerea la agent este crescută prin ajustarea regimului de dozare sau prin concentrația sa la locul infecției.”'+
     ' Suspiciunea de PDR si „posibil PDR” socotesc R sau I, cum cere aceeasi clauza: „un izolat este definit ca fiind RPM posibil în cazul în care este fie „rezistent” (R), fie „sensibil, expunere crescută” (I) la toți agenții antimicrobieni testați în laborator;” — un panel ingust, numai cu agenti la care tulpina salbatica e „I”, poate marca deci „posibil PDR” un izolat non-MDR.'+
     ' MRSA dedus, markerii C3G-NS, CAR-NS, VAN-NS si DTR socotesc R sau I, ca in definitiile lor. EARS-Net exprima rezistenta ca procent de izolate R; coloana R sau I sta alaturi.')}

// Gruparea germenilor pentru raport. Eticheta din laborator vine adesea cu marcaje lipite
// („Klebsiella ESBL +", „Stafilococ auriu (ex.faringian)PED"), deci se potriveste pe radacina.
const MIC_GERM=[
  {k:'saureus',    ro:'Staphylococcus aureus',       en:'Staphylococcus aureus',       re:/staph.*aureus|stafilococ auriu|s\.? ?aureus|mrsa|mssa/},
  {k:'scn',        ro:'Stafilococ coagulazo-negativ',en:'Coagulase-negative staphylococci',re:/coagulazo|coagulase|coag[a-z.]*[- ]*neg|\bc(o)?ns\b|epidermidis|haemolyticus|saprophyticus|hominis/},
  {k:'ecoli',      ro:'Escherichia coli',            en:'Escherichia coli',            re:/e\.? ?coli|escherichia/},
  {k:'klebsiella', ro:'Klebsiella spp.',             en:'Klebsiella spp.',             re:/klebsiella/},
  {k:'proteus',    ro:'Proteus spp.',                en:'Proteus spp.',                re:/proteus/},
  {k:'enterococ',  ro:'Enterococcus spp.',           en:'Enterococcus spp.',           re:/enterococ/},
  {k:'enterobact', ro:'Enterobacter spp.',           en:'Enterobacter spp.',           re:/enterobacter/},
  {k:'citrobacter',ro:'Citrobacter spp.',            en:'Citrobacter spp.',            re:/citrobacter/},
  {k:'pseudomonas',ro:'Pseudomonas aeruginosa',      en:'Pseudomonas aeruginosa',      re:/pseudomonas/},
  {k:'acinetobact',ro:'Acinetobacter spp.',          en:'Acinetobacter spp.',          re:/acinetobacter/},
  {k:'serratia',   ro:'Serratia spp.',               en:'Serratia spp.',               re:/serratia/},
  {k:'morganella', ro:'Morganella spp.',             en:'Morganella spp.',             re:/morganella/},
  {k:'strepto',    ro:'Streptococcus spp.',          en:'Streptococcus spp.',          re:/streptococ/},
  {k:'candida',    ro:'Candida spp.',                en:'Candida spp.',                re:/candida|candidozyma/},
  {k:'cdifficile', ro:'Clostridioides difficile',    en:'Clostridioides difficile',    re:/difficile/}
];
function micGrupGermen(nume){
  var n=_micNorm(nume);
  if(!n)return null;
  var al=(CFG&&CFG.germ_aliases)?CFG.germ_aliases[n]:null;
  if(al){var g=MIC_GERM.find(function(x){return x.k===al});if(g)return g}
  for(var i=0;i<MIC_GERM.length;i++){if(MIC_GERM[i].re.test(n))return MIC_GERM[i]}
  return null;
}
// Marcajele de rezistenta scrise in eticheta germenului de catre laborator.
// Numele sectiei. Importul de laborator stocheaza `section` fie ca id din configurare (cand a
// gasit potrivirea), fie ca TEXT BRUT din fisier (cand nu a gasit-o) — vezi processLabCSV.
// rSec() pe un text brut intoarce „(sters din configurare)", ceea ce e derutant: sectia nu a fost
// stearsa, doar nu a fost niciodata mapata. Deci: daca e id cunoscut, il rezolvam; altfel afisam
// textul asa cum a venit.
function micNumeSectie(v){
  if(!v)return CFG.lang==='en'?'(unspecified)':'(nespecificat)';
  var gasit=(CFG.sections||[]).find(function(x){return x.id===v});
  if(gasit)return rSec(v);
  return String(v).trim()||(CFG.lang==='en'?'(unspecified)':'(nespecificat)');
}
// ═══ INDICATORII EARS-Net ═══
// v0.14 - decizia userului (01.10.2026), la analiza Reg. (UE) 2026/2097. Anexa II, 4.1.1, verbatim:
//   „Datele raportate se referă la izolatele sanguine și din LCR (izolate invazive), cum ar fi:
//    — Staphylococcus aureus: sensibilitatea la meticilină și la alți betalactami antistafilococici;
//    — Enterobacterales (cum ar fi complexul Klebsiella pneumoniae și Escherichia coli): rezistența/susceptibilitatea la
//      cefalosporine de a treia generație și la carbapeneme, precum și, dacă sunt disponibile, la noi agenți
//      antimicrobieni și la colistină;
//    — specii de Acinetobacter (inclusiv complexul Acinetobacter baumannii): rezistența/susceptibilitatea la carbapeneme,
//      iar în izolatele rezistente la carbapeneme, rezistența/susceptibilitatea la noi agenți antimicrobieni;
//    — Pseudomonas aeruginosa: rezistența/susceptibilitatea la carbapeneme, iar în izolatele rezistente la carbapeneme,
//      rezistența/susceptibilitatea la noi agenți antimicrobieni;
//    — Enterococcus faecium și Enterococcus faecalis: rezistența/susceptibilitatea la glicopeptide.”
// Ce face aplicatia:
//   - indicatorii se calculeaza din ANTIBIOGRAMA (agentii de mai jos, pe cod ATC, cod EUCAST sau denumire), nu din
//     eticheta laboratorului; etichetele (MRSA, ESBL, VRE, CRE) raman numarate separat, la „Fenotipuri”;
//   - doua tabele: izolatele invazive (sange, LCR — perimetrul regulamentului) si toate produsele, pentru context;
//   - primul izolat din fiecare specie la fiecare pacient, in perioada (0.21: pacientul = initiale + data nasterii + sex, ca la
//     antibiograma locala, fara sectie; fara data si sex, doar initialele — regula de rezerva, numarata in nota de metoda);
//   - numai loturile cu S/I/R complet: pe un lot „doar R” nu se stie la ce a fost testat izolatul, deci nu exista numitor;
//   - un izolat e R la un grup daca e R la cel putin un agent al lui (I daca nu are R, dar are I). Se dau AMBELE procente,
//     % R si % R+I (nesensibil), fara sa se aleaga in locul cititorului; tabelele vechi ale raportului folosesc R+I;
//   - carbapenemele la P. aeruginosa si Acinetobacter fara ertapenem (rezistenta naturala);
//   - „agentii noi” la Acinetobacter si P. aeruginosa doar la izolatele R la carbapeneme, cum cere textul; randurile cu
//     agenti noi si colistina apar numai daca s-au testat („daca sunt disponibile”).
const MIC_EARS_ATC={
  METI:['J01CF03','J01CF04','J01DC01'],C3G:['J01DD01','J01DD02','J01DD04'],
  CARB:['J01DH51','J01DH02','J01DH03','J01DH04'],CARB_NF:['J01DH51','J01DH02','J01DH04'],
  NEW:['J01DD52','J01DH52','J01DH56','J01DI54','J01DI04'],COL:['J01XB01','J01XB02'],GLY:['J01XA01','J01XA02']
};
// 0.24 - J01DD62 scos din NEW: e cefoperazona-combinatii (protocolul ECDC PPS v6.1), nu ceftolozan-tazobactam (J01DI54, data_atb.js
// ATC_RENAMED). Un izolat nemigrat cu J01DD62 si numele ceftolozanului ajunge la J01DI54 prin atcCanon (_micEarsIn).
const MIC_EARS_COD={
  METI:['oxa','fox','met'],C3G:['ctx','cro','caz'],CARB:['ipm','mem','etp','dor'],CARB_NF:['ipm','mem','dor'],
  NEW:['cza','mev','imr','c/t','czt','fdc'],COL:['cst','col','pmb'],GLY:['van','tec','tei']
};
const MIC_EARS_RE={
  METI:function(n){return /oxacil+in|meticil+in|methicil+in|cefoxitin/.test(n)},   // v0.17 - si grafia englezeasca (oxacillin)
  C3G:function(n){return /cefotaxim|ceftriaxon|ceftazidim/.test(n)&&!/avibactam/.test(n)},
  CARB:function(n){return /imipenem|meropenem|ertapenem|doripenem/.test(n)&&!/relebactam|vaborbactam/.test(n)},
  CARB_NF:function(n){return /imipenem|meropenem|doripenem/.test(n)&&!/relebactam|vaborbactam/.test(n)},
  NEW:function(n){return /avibactam|vaborbactam|relebactam|ceftolozan|cefiderocol/.test(n)},
  COL:function(n){return /colistin|polimixin|polymyxin/.test(n)},
  GLY:function(n){return /vancomicin|vancomycin|teicoplanin/.test(n)}
};
// Aliasurile din „Denumiri nerecunoscute” sunt chei MIC_CAT (regula din CLAUDE.md, v0.12)
const MIC_EARS_AL={METI:['oxacilina'],C3G:[],CARB:['carbapeneme'],CARB_NF:['carbapeneme'],NEW:['bl_nou','cefiderocol'],COL:['colistin'],GLY:['glicopept']};
const MIC_EARS_SP={SAU:'Staphylococcus aureus',ECO:'Escherichia coli',KPN:'Klebsiella pneumoniae (complex)',
  ACI:'Acinetobacter spp.',PAE:'Pseudomonas aeruginosa',EFA:'Enterococcus faecalis',EFM:'Enterococcus faecium'};
const MIC_EARS=[
  {sp:'SAU',ag:'METI',ro:'meticilina (oxacilina / cefoxitina) — MRSA',en:'meticillin (oxacillin / cefoxitin) — MRSA'},
  {sp:'ECO',ag:'C3G',ro:'cefalosporine de generatia a III-a',en:'third-generation cephalosporins'},
  {sp:'ECO',ag:'CARB',ro:'carbapeneme',en:'carbapenems'},
  {sp:'ECO',ag:'NEW',opt:1,ro:'agenti noi (beta-lactamice + inhibitori noi, cefiderocol)',en:'new agents (new beta-lactam/inhibitor combinations, cefiderocol)'},
  {sp:'ECO',ag:'COL',opt:1,ro:'colistina',en:'colistin'},
  {sp:'KPN',ag:'C3G',ro:'cefalosporine de generatia a III-a',en:'third-generation cephalosporins'},
  {sp:'KPN',ag:'CARB',ro:'carbapeneme',en:'carbapenems'},
  {sp:'KPN',ag:'NEW',opt:1,ro:'agenti noi (beta-lactamice + inhibitori noi, cefiderocol)',en:'new agents (new beta-lactam/inhibitor combinations, cefiderocol)'},
  {sp:'KPN',ag:'COL',opt:1,ro:'colistina',en:'colistin'},
  {sp:'ACI',ag:'CARB_NF',ro:'carbapeneme',en:'carbapenems'},
  {sp:'ACI',ag:'NEW',inCR:'CARB_NF',opt:1,ro:'agenti noi, la izolatele rezistente la carbapeneme',en:'new agents, in carbapenem-resistant isolates'},
  {sp:'PAE',ag:'CARB_NF',ro:'carbapeneme',en:'carbapenems'},
  {sp:'PAE',ag:'NEW',inCR:'CARB_NF',opt:1,ro:'agenti noi, la izolatele rezistente la carbapeneme',en:'new agents, in carbapenem-resistant isolates'},
  {sp:'EFA',ag:'GLY',ro:'glicopeptide (vancomicina / teicoplanina)',en:'glycopeptides (vancomycin / teicoplanin)'},
  {sp:'EFM',ag:'GLY',ro:'glicopeptide (vancomicina / teicoplanina)',en:'glycopeptides (vancomycin / teicoplanin)'}
];
// Specia, pentru indicatori. Mai stricta decat MIC_GERM: „Klebsiella spp.” nu e complexul K. pneumoniae, iar
// E. gallinarum (rezistenta naturala la vancomicina) nu e nici E. faecalis, nici E. faecium.
function micEarsSp(r){
  var n=_micNorm(r.organism),c=String(r.organism_code||'').toUpperCase();
  if(/staph.*aureus|stafilococ auriu|\bs\.? ?aureus|\bmrsa\b|\bmssa\b/.test(n)||c==='STAAUR')return 'SAU';
  if(/escherichia coli|\be\.? ?coli\b/.test(n)||c==='ESCCOL')return 'ECO';
  if(/klebsiella (pneumoniae|variicola|quasipneumoniae)|\bk\.? ?pneumoniae/.test(n)||c==='KLEPNE')return 'KPN';
  if(/pseudomonas aeruginosa|\bp\.? ?aeruginosa/.test(n)||c==='PSEAER')return 'PAE';
  if(/acinetobacter/.test(n)||/^ACI/.test(c))return 'ACI';
  if(/enterococcus faecalis|\be\.? ?faecalis/.test(n)||c==='ENCFAE')return 'EFA';
  if(/enterococcus faecium|\be\.? ?faecium/.test(n)||c==='ENCFAI')return 'EFM';
  return null;
}
function micInvaziv(r){
  return /hemocult|hemokult|sange|sanguin|blood|\blcr\b|cefalorahid|cerebrospinal|\bcsf\b/.test(_micNorm(r.sample_type));
}
function _micEarsIn(s,grp){
  var c=String(atcCanon(s.atb_code,s.atb_name)||'').toUpperCase();
  if(c&&MIC_EARS_ATC[grp].indexOf(c)>=0)return true;
  var n=_micNorm(s.atb_name||'');
  if(!n)return false;
  var al=(CFG&&CFG.atb_aliases)?CFG.atb_aliases[n]:null;
  if(al==='_ignora')return false;
  if(al&&MIC_EARS_AL[grp].indexOf(al)>=0)return true;
  return MIC_EARS_COD[grp].indexOf(n)>=0||MIC_EARS_RE[grp](n);
}
// Rezultatul izolatului pentru un grup de agenti: 'R' / 'I' / 'S', sau null daca nu s-a testat niciunul.
function _micEarsRes(r,grp){
  var t=false,rr=false,ii=false;
  (r.susceptibility||[]).forEach(function(s){
    if(!_micEarsIn(s,grp))return;
    var x=micSIR(s.result);if(!x)return;
    t=true;if(x==='R')rr=true;else if(x==='I')ii=true;
  });
  return t?(rr?'R':(ii?'I':'S')):null;
}
function micEarsNet(izolate,loturi){
  var complet=function(r){return !!loturi[r._import_batch||'_fara_lot']};
  var exclDoarR=izolate.filter(function(r){return !complet(r)&&micEarsSp(r)}).length;
  // 0.21 (R3) - primul izolat cu aceeasi cheie de pacient ca Antibiograma locala (labFirstIsolates / labPatientKey, din
  // CPIAAM 14.4): initiale + data nasterii + sex, fara sectie; regula de rezerva si cate izolate a legat ea: antibiograma.js.
  var prim=function(lista){return labFirstIsolates(lista,function(r){return micEarsSp(r)||null})};
  var calc=function(lista){
    return MIC_EARS.map(function(def){
      var din=lista.filter(function(r){return micEarsSp(r)===def.sp});
      if(def.inCR)din=din.filter(function(r){return _micEarsRes(r,def.inCR)==='R'});
      var t=0,R=0,I=0;
      din.forEach(function(r){var x=_micEarsRes(r,def.ag);if(!x)return;t++;if(x==='R')R++;else if(x==='I')I++});
      return {def:def,n:din.length,testate:t,R:R,I:I,pctR:t?R/t*100:null,pctRI:t?(R+I)/t*100:null};
    }).filter(function(x){return x.def.opt?x.testate>0:x.n>0});
  };
  var ok=izolate.filter(complet);
  var pInv=prim(ok.filter(micInvaziv)),pToate=prim(ok),inv=pInv.izolate,toate=pToate.izolate;
  return {invazive:calc(inv),toate:calc(toate),nInv:inv.length,nToate:toate.length,exclDoarR:exclDoarR,
    rezervaInv:pInv.legateRezerva,rezerva:pToate.legateRezerva};   // 0.21: legate doar pe initiale (regula de rezerva)
}

function micMarkeri(r){
  var n=_micNorm(r.organism)+' '+_micNorm(r.notes||'');
  return {esbl:/esbl/.test(n), mrsa:/mrsa/.test(n), vre:/\bvre\b/.test(n), cre:/\bcre\b|carbapenemaz/.test(n)};
}

// ═══ AGREGAREA ═══
// `q` = 1..4 pentru trimestru, 0 sau null pentru an intreg.
async function micAggregate(year,q){
  var toate=await ga('lab_isolates');
  var alAnului=toate.filter(function(r){return r.year===year});
  var faraData=0;
  var izolate=alAnului.filter(function(r){
    if(!q)return true;
    var d=(typeof parseDate==='function')?parseDate(r.date):null;
    if(!d){faraData++;return false}
    return (Math.floor(d.getMonth()/3)+1)===q;
  });

  // Modul de numitor — se detecteaza PE LOT DE IMPORT, ca in xdr.js (v13.94, G-07). Inainte un singur
  // S/I intr-un lot nou comuta tot raportul pe „complet", iar tulpinile din loturile „doar R" (unde
  // netestatul nu se distinge de sensibil) primeau numitorul „cate au fost testate" — adica doar
  // cele R: rezistenta iesea umflata (pana la 100%), si tot cu modul perioadei curente se recalcula
  // si perioada anterioara, deci „evolutia" era inventata.
  // Regula pe tulpina: dintr-un lot complet intra in numitor daca a fost testata in categorie;
  // dintr-un lot „doar R" intra intotdeauna (numitorul e totalul tulpinilor, ca in raportul manual).
  var loturi={};
  izolate.forEach(function(r){
    var b=r._import_batch||'_fara_lot';
    if(!(b in loturi))loturi[b]=false;
    if((r.susceptibility||[]).some(function(s){var x=micSIR(s.result);return x==='S'||x==='I'}))loturi[b]=true;
  });
  var nrLoturi=Object.keys(loturi).length;
  var nrLoturiComplete=Object.keys(loturi).filter(function(b){return loturi[b]}).length;
  var mod=(nrLoturi&&nrLoturiComplete===nrLoturi)?'complet':(nrLoturiComplete===0?'doar_R':'mixt');

  var germeni={},nepotrivite={},rezNeinterpretate={};
  izolate.forEach(function(r){
    var g=micGrupGermen(r.organism);
    var cheie=g?g.k:('alt_'+_micNorm(r.organism).slice(0,24));
    if(!germeni[cheie]){
      germeni[cheie]={cheie:cheie,nume:g?_micL(g):(r.organism||'(nespecificat)'),recunoscut:!!g,
        n:0,esbl:0,mrsa:0,mrcons:0,vre:0,cre:0,c3gns:0,carns:0,vanns:0,peProdus:{},peSectie:{},cat:{}};
    }
    var G=germeni[cheie];G.n++;
    var _complet=!!loturi[r._import_batch||'_fara_lot'];
    if(!_complet)G.nDoarR=(G.nDoarR||0)+1;else G.nComplet=(G.nComplet||0)+1;   // 0.40 M7a (N2, din CPIAAM 14.4) - numitorul markerilor dedusi
    var m=micMarkeri(r);
    // 0.40 M7a (N3, din CPIAAM 14.1) - eticheta „MRSA” pusa unui stafilococ coagulazo-negativ e MR-CoNS, nu MRSA.
    if(m.esbl)G.esbl++;if(m.mrsa){if(g&&g.k==='scn')G.mrcons++;else G.mrsa++}if(m.vre)G.vre++;if(m.cre)G.cre++;
    var prod=labSampleLabel((r.sample_type||'').trim(),CFG.lang==='en')||(CFG.lang==='en'?'(unspecified)':'(nespecificat)');   // 0.40 M4: „necunoscut” / „unknown” = un singur rand
    if(!G.peProdus[prod])G.peProdus[prod]={n:0,sectii:{}};
    G.peProdus[prod].n++;
    var sec=micNumeSectie(r.section);
    G.peProdus[prod].sectii[sec]=(G.peProdus[prod].sectii[sec]||0)+1;
    G.peSectie[sec]=(G.peSectie[sec]||0)+1;

    // Rezistenta pe categorii. Un izolat conteaza O SINGURA DATA per categorie, chiar daca are
    // mai multe antibiotice din ea — altfel un germen testat la trei fluorochinolone ar aparea
    // de trei ori in numarator si procentul ar depasi 100.
    var testatIn={},rIn={},rNS={},c3gNS=false,vanNS=false;   // 0.19 rIn = procentele (dupa standard), rNS = clasificarea (R sau I)
    (r.susceptibility||[]).forEach(function(s){
      var c=micCategorie(s.atb_name||s.atb_code);
      if(!c){
        var nn=(s.atb_name||'').trim();
        // Cele marcate explicit „nu e antibiotic" nu se mai raporteaza ca nerecunoscute.
        var ign=(CFG&&CFG.atb_aliases)&&CFG.atb_aliases[_micNorm(nn)]==='_ignora';
        if(nn&&!ign)nepotrivite[nn]=(nepotrivite[nn]||0)+1;
        return;
      }
      // Interpretarea e TOLERANTA si se face la citire, nu ne bazam pe ce a scris importul:
      // acelasi camp poate contine „R", „Rez", „rezistenta" sau „Sensibil expunere crescuta".
      var sir=micSIR(s.result);
      if(!sir){var vv=String(s.result||'').trim();if(vv)rezNeinterpretate[vv]=(rezNeinterpretate[vv]||0)+1;return}
      testatIn[c.k]=1;
      if(micNesensibil(sir))rIn[c.k]=1;
      if(nesensibilClasif(sir)){rNS[c.k]=1;
        // 0.40 M7a (N2, din CPIAAM 14.1, decizia 3) - markerii ECDC (PPS Tabelul II.6) se citesc pe AGENT, nu pe categoria raportului:
        // C3G = cefotaxima, ceftriaxona, ceftazidima (categoria „G2/G3” amesteca generatiile); VAN = vancomicina. Abatere de la 14.27:
        // agentul trebuie sa fie si in categoria lui (ceph23 / glicopept), deci ceftazidima-avibactam (categoria bl_nou, 0.14) nu e C3G-NS.
        var _an=_micNorm(s.atb_name||s.atb_code);
        if(c.k==='ceph23'&&/cefotaxim|ceftriaxon|ceftazidim/.test(_an))c3gNS=true;
        if(c.k==='glicopept'&&/vancom[iy]cin/.test(_an))vanNS=true;}
    });
    Object.keys(testatIn).forEach(function(k){
      if(!G.cat[k])G.cat[k]={k:k,testat:0,r:0,testatComplet:0,rComplet:0};
      G.cat[k].testat++;
      if(rIn[k])G.cat[k].r++;
      if(_complet){G.cat[k].testatComplet++;if(rIn[k])G.cat[k].rComplet++}
    });
    // MRSA se DEDUCE din antibiograma (oxacilina sau cefoxitin nesensibil), nu doar din eticheta.
    // Verificat pe raportul real: 12 din 20 de tulpini de S. aureus au oxacilina sau cefoxitin
    // marcat R, exact cele 12 MRSA numarate manual. Eticheta ramane ca alternativa, pentru cazul
    // in care laboratorul o scrie dar nu raporteaza oxacilina.
    // v0.12 - la stafilococii coagulazo-negativi, oxacilina rezistenta inseamna MRCoNS, nu MRSA („MRSA” e doar
    // S. aureus); inainte erau numarati la MRSA si aparea „MRSA” in dreptul lui S. epidermidis.
    if(g&&g.k==='saureus'&&rNS['oxacilina']&&!m.mrsa)G.mrsa++;
    if(g&&g.k==='scn'&&rNS['oxacilina']&&!m.mrsa)G.mrcons++;   // 0.40 M7a (N3) - eticheta a numarat-o deja
    // 0.40 M7a (N2, din CPIAAM 14.1, decizia 3; numitorul din 14.4) - fenotipurile de SUPRAVEGHERE se deduc din antibiograma (ca PPS
    // Tabelul II.6): C3G-NS si CAR-NS la Enterobacterales, CAR-NS la Pseudomonas / Acinetobacter, VAN-NS la enterococi; DOAR pe loturile cu
    // S/I/R complet, numitorul = tulpinile din acele loturi (G.nComplet). ESBL si CRE/CPE raman numaratori SEPARATE, din eticheta
    // laboratorului, si nu se aduna cu cele deduse (regula 0.22). Nu sunt indicatorii EARS-Net (micEarsNet: primul izolat pe pacient,
    // speciile EARS-Net, % R si % R+I), care au tabelul lor.
    var _ent=g&&/^(ecoli|klebsiella|proteus|enterobact|citrobacter|serratia|morganella)$/.test(g.k);
    if(_complet){
      if(_ent&&c3gNS)G.c3gns++;
      if((_ent||(g&&/^(pseudomonas|acinetobact)$/.test(g.k)))&&rNS['carbapeneme'])G.carns++;
      if(g&&g.k==='enterococ'&&vanNS)G.vanns++;
    }
    // 0.19 - DTR (Kadri 2018) la bacteriile gram-negative, doar pe loturile complete (pe „doar R” un S lipsa nu se vede).
    // R5 (0b) - evaluabil dupa nota d a lui Kadri (carbapenem + cefalosporina cu spectru extins + fluorochinolona); DTR = niciun
    // agent de prima linie S. Decizia sta in micDtrEval, testata separat.
    var _gn=g&&/^(ecoli|klebsiella|proteus|enterobact|citrobacter|serratia|morganella|pseudomonas|acinetobact)$/.test(g.k);
    var _dtE=micDtrEval(r.susceptibility,g&&g.k);   // 0.24 (b): agentii dupa grupul germenului (notele b, c, e ale lui Kadri)
    if(_complet&&_gn&&_dtE.evaluabil){G.dtrEval=(G.dtrEval||0)+1;if(_dtE.dtr)G.dtr=(G.dtr||0)+1}
  });

  // Procentele. Numitorul difera dupa mod — vezi nota din capul fisierului.
  Object.keys(germeni).forEach(function(gk){
    var G=germeni[gk];
    G.rezistente=Object.keys(G.cat).map(function(k){
      var c=G.cat[k],def=MIC_CAT.find(function(x){return x.k===k});
      var numitor=(c.testatComplet||0)+(G.nDoarR||0);   // v13.94 (G-07) numitor pe tulpina, dupa lotul ei
      c.numitor=numitor;
      return {k:k,nume:def?_micL(def):k,nR:c.r,nTestat:c.testat,numitor:numitor,
        pct:numitor>0?Math.round(c.r/numitor*10000)/100:null};
    }).filter(function(x){return x.nR>0}).sort(function(a,b){return b.pct-a.pct});
  });

  var lista=Object.keys(germeni).map(function(k){return germeni[k]})
    .sort(function(a,b){return b.n-a.n});
  return {an:year,trimestru:q||0,total:izolate.length,faraData:faraData,mod:mod,nrLoturi:nrLoturi,nrLoturiComplete:nrLoturiComplete,
    germeni:lista,nepotrivite:nepotrivite,rezNeinterpretate:rezNeinterpretate,ears:micEarsNet(izolate,loturi),
    nerecunoscuti:lista.filter(function(g){return !g.recunoscut}).length};
}


// ═══ CE MAI SCOATE ANALIZA, PESTE TABELUL DE REZISTENTA ═══
// Lucrurile pe care raportul manual le contine dar le calculeaza de mana, si cele pe care nu le
// contine pentru ca ar dura prea mult.

// Pragul sub care un procent nu se interpreteaza. ECDC/EARS-Net nu raporteaza sub 10 izolate;
// aplicatia foloseste deja acelasi prag in matricea de antibiograma (abg_low_n).
const MIC_N_MIN=10;

// Perioada anterioara: trimestrul precedent, iar pentru T1 ultimul trimestru al anului trecut.
// Pentru raportul anual, anul precedent.
function micPerioadaAnterioara(an,q){
  if(!q)return {an:an-1,q:0};
  return q>1?{an:an,q:q-1}:{an:an-1,q:4};
}
// Evolutia fata de perioada anterioara, in puncte procentuale. Intoarce null cand nu exista
// termen de comparatie — NU zero, ca sa nu para stabilitate acolo unde nu s-a masurat nimic.
function micEvolutie(dAcum,dInainte){
  if(!dInainte||!dInainte.total)return null;
  var out={};
  dAcum.germeni.forEach(function(G){
    var Gi=dInainte.germeni.find(function(x){return x.cheie===G.cheie});
    if(!Gi)return;
    // Se compara TOATE categoriile testate in ambele perioade, nu doar cele care au acum
    // rezistenta. Prima varianta pornea de la lista rezistentelor curente, care exclude ce a
    // ajuns la zero — deci o rezistenta scazuta de la 100% la 0% disparea din tabel. Adica exact
    // vestea buna, singura care arata ca o masura a functionat.
    if(G.n<MIC_N_MIN||Gi.n<MIC_N_MIN)return;
    var pctDin=function(GG,k){
      var c=GG.cat[k];if(!c||!c.testat)return null;
      var numitor=c.numitor;   // v13.94 (G-07) numitorul propriu al fiecarei perioade, nu modul perioadei curente
      return numitor>0?Math.round(c.r/numitor*10000)/100:null;
    };
    var chei={};Object.keys(G.cat).forEach(function(k){chei[k]=1});
    Object.keys(Gi.cat).forEach(function(k){chei[k]=1});
    Object.keys(chei).forEach(function(k){
      var acum=pctDin(G,k),inainte=pctDin(Gi,k);
      if(acum===null||inainte===null)return;
      if(acum===inainte)return;   // fara schimbare, nu ocupa un rand
      var def=MIC_CAT.find(function(x){return x.k===k});
      out[G.cheie+'|'+k]={germen:G.nume,cat:def?_micL(def):k,acum:acum,inainte:inainte,
        delta:Math.round((acum-inainte)*10)/10,nAcum:G.n,nInainte:Gi.n};
    });
  });
  return out;
}

// Antibioticele ramase eficiente — reversul tabelului de rezistenta, si singurul lucru din raport
// care ajuta direct la alegerea tratamentului empiric. Se calculeaza doar cand exista S/I/R
// complet: pe date „doar R" nu se poate spune ca ceva e sensibil, doar ca nu a fost marcat.
function micEficiente(d){
  if(d.mod==='doar_R')return null;   // v13.94 (G-07) pe 'mixt' se folosesc doar tulpinile din loturile complete
  var out=[];
  d.germeni.forEach(function(G){
    if(G.n<MIC_N_MIN)return;
    var ef=[];
    Object.keys(G.cat).forEach(function(k){
      var c=G.cat[k];if(!c.testatComplet)return;
      var pctR=Math.round(c.rComplet/c.testatComplet*1000)/10;
      if(pctR<=20)ef.push({cat:k,nume:(function(dd){return dd?_micL(dd):k})(MIC_CAT.find(function(x){return x.k===k})),
        pctR:pctR,testat:c.testatComplet});
    });
    if(ef.length)out.push({germen:G.nume,n:G.n,eficiente:ef.sort(function(a,b){return a.pctR-b.pctR})});
  });
  return out;
}

// Rezistenta pe sectii — arata UNDE e problema, nu doar ca exista. Raportul manual nu o contine
// pentru ca ar insemna refacerea numaratorii pentru fiecare sectie.
function micPeSectie(d,cheieGermen,cheieCat){
  var G=d.germeni.find(function(x){return x.cheie===cheieGermen});
  if(!G)return null;
  return G.peSectie;
}

// Fenotipurile de rezistenta cu semnificatie epidemiologica, deduse din antibiograma acolo unde
// se poate. MRSA se deduce (oxacilina/cefoxitin nesensibil) — verificat pe date reale.
// ESBL NU se poate deduce din „doar R": fenotipul cere cefalosporina de generatia III rezistenta
// SI carbapenem sensibil, iar sensibilul lipseste. Ramane citit din eticheta laboratorului.
// 0.19 (R1; din CPIAAM 14.8) - DTR, „difficult-to-treat resistance” (Kadri SS et al., Clin Infect Dis 2018;67:1803-1814),
// definitia citata verbatim in literatura care o aplica: „intermediate (I) or resistant (R) to all reported agents within the
// carbapenem, other β-lactam, and fluoroquinolone categories”; „Isolates lacking susceptibility testing results in any of
// these drugs were not designated as DTR.” Agentii de prima linie: carbapeneme (imipenem, meropenem, ertapenem, doripenem),
// alte beta-lactamice cu eficienta inalta (piperacilina-tazobactam, ceftazidima, cefepima, ceftriaxona, cefotaxima,
// aztreonam), fluorochinolone (ciprofloxacina, levofloxacina). Combinatiile noi (ceftazidima-avibactam, ceftolozan-
// tazobactam, meropenem-vaborbactam, imipenem-relebactam, cefiderocol) NU intra: DTR masoara tocmai lipsa optiunilor de
// prima linie. „I” e nesensibil, ca in definitie si ca la clasificarea MDR/XDR (nesensibilClasif). Indicator CLINIC
// complementar, nu inlocuieste XDR; se poate determina pe panelurile obisnuite, pe care XDR ramane adesea „posibil”.
// Regex-urile acopera ambele grafii (regula din 0.17): piperacilin/piperacillin, ceftazidim(a|e), ciprofloxacin(a).
// 0.24 (b) - agentii dupa specie, din notele Tabelului 1 al lui Kadri 2018 (verbatim). Rand „Carbapenems”: „Imipenem, meropenem,
// ertapenem^b, doripenem”, nota b: „Applicable for Enterobacteriaceae only.” Rand „β-lactams”: „... ceftriaxone^c, cefotaxime^c ...”,
// rand „Fluoroquinolones”: „Ciprofloxacin, levofloxacin, moxifloxacin^c”, nota c: „Not applicable for P. aeruginosa.” Nota e:
// „Intermediate or resistant to piperacillin-tazobactam and ampicillin-sulbactam (A. baumannii only) and intermediate or resistant
// to aztreonam (not applicable for A. baumannii).” Deci, cu `grup` (cheia din MIC_GERM): ertapenemul e carbapenem doar la
// Enterobacterales; ceftriaxona, cefotaxima si moxifloxacina nu conteaza la Pseudomonas (nici ca agent de prima linie, nici la
// poarta); ampicilina-sulbactam e beta-lactamic de prima linie doar la Acinetobacter, iar aztreonamul nu conteaza la Acinetobacter.
// Moxifloxacina intra la fluorochinolone (decizia 3 a userului, 07.10.2026). Grupurile aplicatiei sunt mai largi decat taxonii
// studiului (Pseudomonas spp., Acinetobacter spp.), ca la DTR insusi (vezi micDtrEval). FARA `grup` functia ramane cea de dinainte
// de 0.24 (testele RO din CPIAAM 14.13 o cheama asa); raportul trimite intotdeauna grupul (micAggregate).
const MIC_DTR_ENTERO=/^(ecoli|klebsiella|proteus|enterobact|citrobacter|serratia|morganella)$/;
function micDtrCat(numeAtb,grup){
  var n=_micNorm(numeAtb);if(!n)return null;
  var gk=(grup&&typeof grup==='object')?grup.k:grup;
  if(/avibactam|vaborbactam|relebactam|ceftolozan|cefiderocol|durlobactam|enmetazobactam/.test(n))return null;
  if(/imipenem|meropenem|ertapenem|doripenem/.test(n)){
    if(gk&&!/imipenem|meropenem|doripenem/.test(n)&&!MIC_DTR_ENTERO.test(gk))return null;   // nota b: ertapenem doar la Enterobacterales
    return 'c';
  }
  if(gk==='pseudomonas'&&/ceftriaxon|cefotaxim/.test(n))return null;   // nota c
  if(gk==='acinetobact'&&/aztreonam/.test(n))return null;              // nota e
  if(/piperacilin|piperacillin|ceftazidim|cefepim|ceftriaxon|cefotaxim|aztreonam/.test(n)||_micSin(n,'J01CR05'))return 'b';   // Tazocin: ATB_SINONIME (0.21)
  if(gk==='acinetobact'&&(/ampicil+in.*sulbactam|sulbactam.*ampicil+in/.test(n)||_micSin(n,'J01CR01')))return 'b';   // nota e (SAM: ATB_SINONIME)
  if(/ciprofloxacin|levofloxacin/.test(n))return 'f';
  if(gk&&gk!=='pseudomonas'&&/moxifloxacin/.test(n))return 'f';   // Tabelul 1 + nota c (decizia 3)
  return null;
}
// R5 (0b) - poarta DTR strinsa la Kadri 2018. Nota d la Tabelul 1: „DTR assessment requires in vitro testing against
// ≥1 carbapenem, ≥1 extended-spectrum cephalosporin, and ≥1 fluoroquinolone.” Cefalosporinele cu spectru extins sunt cele
// din Tabelul 1: „Ceftazidime, cefepime, ceftriaxone, cefotaxime”. Piperacilina-tazobactam si aztreonamul raman agenti de prima
// linie (un S la ele inseamna non-DTR; nota e: „These drugs were only included in the assessment of DTR when results were
// reported.”), dar singure nu fac tulpina evaluabila. Pana la R5 (si in CPIAAM 14.13) ajungea orice beta-lactamic din „b”.
// Taxonii: studiul a validat definitia pe „Escherichia coli, Enterobacter spp., Klebsiella spp., P. aeruginosa, or
// A. baumannii complex”; aplicatia o extinde la celelalte grupuri gram-negative din _gn (decizia userului, scris in nota de metoda).
// 0.24 (b) - `grup` trece mai departe la micDtrCat: la Pseudomonas, ceftriaxona si cefotaxima nu fac tulpina evaluabila (nota c).
function micDtrEsc(numeAtb,grup){return micDtrCat(numeAtb,grup)==='b'&&/ceftazidim|cefepim|ceftriaxon|cefotaxim/.test(_micNorm(numeAtb))}
function micDtrEval(sus,grup){
  var t={c:0,e:0,f:0},s=false;
  (sus||[]).forEach(function(x){var n=x.atb_name||x.atb_code,c=micDtrCat(n,grup),r=micSIR(x.result);if(!c||!r)return;
    if(c!=='b')t[c]++;if(micDtrEsc(n,grup))t.e++;if(!nesensibilClasif(r))s=true});
  var ev=!!(t.c&&t.e&&t.f);
  return {evaluabil:ev,dtr:ev&&!s};
}
function micFenotipuri(d){
  var out=[];
  d.germeni.forEach(function(G){
    var f=[];
    // 0.40 M7a (N2, N3) - ca in CPIAAM 14.27: markerii dedusi poarta „(dedus)”, mecanismele confirmate „(eticheta laborator)”
    var isEN=CFG.lang==='en',ded=isEN?' (derived)':' (dedus)',lab=isEN?' (lab label)':' (eticheta laborator)';
    if(G.mrsa)f.push({cod:'MRSA',n:G.mrsa,din:G.n});
    if(G.mrcons)f.push({cod:'MR-CoNS',n:G.mrcons,din:G.n});
    if(G.c3gns)f.push({cod:'C3G-NS'+ded,n:G.c3gns,din:G.nComplet||0});   // numitorul: tulpinile din loturile complete (14.4)
    if(G.carns)f.push({cod:'CAR-NS'+ded,n:G.carns,din:G.nComplet||0});
    if(G.vanns)f.push({cod:'VAN-NS'+ded,n:G.vanns,din:G.nComplet||0});
    if(G.dtr)f.push({cod:'DTR',n:G.dtr,din:G.dtrEval||0});   // 0.19 numitorul: tulpinile evaluabile (R5: micDtrEval, nota d a lui Kadri)
    if(G.esbl)f.push({cod:'ESBL'+lab,n:G.esbl,din:G.n});
    if(G.vre)f.push({cod:'VRE'+lab,n:G.vre,din:G.n});
    if(G.cre)f.push({cod:'CRE/CPE'+lab,n:G.cre,din:G.n});
    if(f.length)out.push({germen:G.nume,fenotipuri:f});
  });
  return out;
}

// ═══ NARATIVUL ═══
// „29 tulpini Escherichia coli, dintre care 8 ESBL pozitive: 22 din uroculturi (12 din Medicala,
//  2 din O-G...), 5 din secretii purulente (toate din Chirurgie)..."
function micFrazaGermen(G){
  var isEN=CFG.lang==='en';
  var s=G.n+(isEN?' '+enPl(G.n,'isolate','isolates')+' of ':(G.n===1?' tulpina ':' tulpini '))+G.nume;
  var mk=[];
  if(G.esbl)mk.push(G.esbl+' ESBL+');
  if(G.mrsa)mk.push(G.mrsa+' MRSA');
  if(G.mrcons)mk.push(G.mrcons+' MR-CoNS');   // 0.40 M7a (N3, din CPIAAM 14.9): numele din glosar
  if(G.c3gns)mk.push(G.c3gns+(isEN?' C3G non-susceptible':' nesensibile la C3G'));   // 0.40 M7a (N2)
  if(G.carns)mk.push(G.carns+(isEN?' carbapenem non-susceptible':' nesensibile la carbapeneme'));
  if(G.dtr)mk.push(G.dtr+(isEN?' difficult-to-treat (DTR)':' greu de tratat (DTR)'));
  if(G.vre)mk.push(G.vre+' VRE');
  if(G.cre)mk.push(G.cre+(isEN?' carbapenemase-producing':' producatoare de carbapenemaza'));
  if(mk.length)s+=(isEN?', of which ':', dintre care ')+mk.join(', ');
  var prod=Object.keys(G.peProdus).sort(function(a,b){return G.peProdus[b].n-G.peProdus[a].n});
  if(prod.length){
    s+=': '+prod.map(function(p){
      var P=G.peProdus[p];
      var sec=Object.keys(P.sectii).sort(function(a,b){return P.sectii[b]-P.sectii[a]});
      var det=sec.map(function(x){return P.sectii[x]+' '+(isEN?'from ':'din ')+x}).join(', ');
      return P.n+' '+(isEN?'from ':'din ')+p+(det?' ('+det+')':'');
    }).join(', ');
  }
  return s+'.';
}

// ═══ SCHITA DE CONCLUZII ═══
// Aceeasi regula ca la ancheta IAAM: compune din date ce se poate deduce, si marcheaza explicit
// ce trebuie completat de om, in loc sa inventeze.
function micSchitaConcluzii(d){
  var isEN=CFG.lang==='en';var f=[];
  if(!d.total)return isEN?'[No isolates recorded for the period.]':'[Nicio tulpina inregistrata pe perioada.]';
  var peSectie={};
  d.germeni.forEach(function(G){Object.keys(G.peSectie).forEach(function(s){peSectie[s]=(peSectie[s]||0)+G.peSectie[s]})});
  var top=Object.keys(peSectie).sort(function(a,b){return peSectie[b]-peSectie[a]}).slice(0,3);
  if(top.length)f.push((isEN?'The wards sending the most samples for bacteriological testing were ':
    'Sectiile care au trimis cele mai multe probe pentru analize bacteriologice au fost ')+top.join(', ')+'.');

  // Rezistentele mari, spuse cu cifra. Pragul de 50% e ales ca sa nu umple textul, nu e o norma.
  var mari=[];
  d.germeni.forEach(function(G){
    (G.rezistente||[]).forEach(function(r){
      if(r.pct!==null&&r.pct>=50&&r.nR>=3)mari.push({g:G.nume,c:r.nume,p:r.pct,n:r.nR,d:r.numitor});
    });
  });
  mari.sort(function(a,b){return b.p-a.p});
  mari.slice(0,6).forEach(function(x){
    f.push((isEN?'Resistance of ':'Rezistenta ')+x.g+(isEN?' to ':' la ')+x.c+': '+
      fp(x.n,x.d)+' ('+x.n+'/'+x.d+').');
  });

  if(d.mod==='mixt'){
    f.push(isEN?'[Only '+d.nrLoturiComplete+' of '+d.nrLoturi+' imported batches contain full S/I/R results; for the others, percentages are calculated against all isolates of each organism.]'
               :'[Doar '+d.nrLoturiComplete+' din '+d.nrLoturi+' loturi importate contin S/I/R complet; pentru celelalte, procentele sunt calculate din totalul tulpinilor fiecarui germen.]');
  }
  else if(d.mod==='doar_R'){
    f.push(isEN?'[The data recorded only resistances, so susceptibility was not distinguished from untested. Percentages are calculated against all isolates of each organism.]'
               :'[Datele contin doar rezistentele, deci sensibilul nu se distinge de netestat. Procentele sunt calculate din totalul tulpinilor fiecarui germen.]');
  }
  if(d._evo&&Object.keys(d._evo).length){
    var lista=Object.keys(d._evo).map(function(k){return d._evo[k]})
      .filter(function(e){return Math.abs(e.delta)>=5})
      .sort(function(a,b){return Math.abs(b.delta)-Math.abs(a.delta)}).slice(0,4);
    lista.forEach(function(e){
      f.push((isEN?'Resistance of ':'Rezistenta ')+e.germen+(isEN?' to ':' la ')+e.cat+
        (e.delta>0?(isEN?' rose ':' a crescut ') : (isEN?' fell ':' a scazut '))+
        fnd(Math.abs(e.delta),1)+(isEN?' percentage points, from ':' puncte procentuale, de la ')+
        fnd(e.inainte,1)+' %'+(isEN?' to ':' la ')+fnd(e.acum,1)+' %'+'.');   // 1.0 G0-e (A7): o zecimala la ambele capete (pana la 1.0 „90.91 % la 50 %”)
    });
  } else {
    f.push(isEN?'[Trend against the previous period: fill in — no comparable data was imported for it.]'
               :'[Evolutia fata de perioada anterioara: de completat — nu exista date comparabile importate pentru ea.]');
  }
  f.push(isEN?'[Therapeutic recommendation arising from these figures: fill in.]'
             :'[Recomandarea terapeutica ce decurge din aceste cifre: de completat.]');
  return f.join(' ');
}

// ═══ WORD ═══
async function genRaportMicroWord(q){
  const isEN=CFG.lang==='en';const y=A.year;
  showGen();
  try{
    const d=await micAggregate(y,q);
    // Perioada anterioara, pentru evolutie. Daca nu exista date, evolutia ramane null si nu se
    // scrie nimic — nu se afiseaza „0 puncte" acolo unde nu s-a masurat nimic.
    const pa=micPerioadaAnterioara(y,q);
    const dPrec=await micAggregate(pa.an,pa.q);
    const evo=micEvolutie(d,dPrec);
    d._evo=evo;
    if(!d.total){
      alert(_Mf('Nu exista izolate de laborator inregistrate pe {per}.',
        {per:(q?((isEN?'Q':'T')+q+' '):'')+y}));
      return;
    }
    const per=q?((isEN?'Q':'T')+q+' '+y):(''+y);   // 1.0 G0-e (B10): Q in engleza, ca numele fisierului
    const children=[];
    children.push(wH1((isEN?'Analysis of organisms isolated in the laboratory and their antimicrobial resistance — ':
      'Raport de analiza privind situatia germenilor izolati in laborator si rezistenta la antibiotice — ')+per));
    children.push(wP(CFG.hospital_name||'',{size:22,bold:true}));
    children.push(wSp(120));

    children.push(wP((isEN?'In ':'In ')+per+
      (isEN?' the microbiology laboratory isolated the following organisms from admitted patients:'
           :' s-au izolat in laboratorul de microbiologie al spitalului urmatoarele categorii de germeni de la pacientii internati:'),
      {bold:true}));
    d.germeni.forEach(function(G){children.push(wP('— '+micFrazaGermen(G)))});
    children.push(wSp(140));

    // Tabelul de rezistenta
    children.push(wH1(isEN?'Antimicrobial resistance':'Rezistenta la antibiotice'));
    const W=[3000,3200,1400,1400];
    const randuri=[wTblHead([isEN?'Organism':'Germeni izolati',isEN?'Antimicrobial':'Antibiotice',
      isEN?'Resistance':'Rezistenta',isEN?'n':'n'],W)];
    var i=0;
    d.germeni.forEach(function(G){
      if(!G.rezistente||!G.rezistente.length)return;
      G.rezistente.forEach(function(r,k){
        randuri.push(wTblRow([k===0?G.nume:'',r.nume,fp(r.nR,r.numitor),r.nR+'/'+r.numitor],W,i%2===1));
        i++;
      });
    });
    children.push(new docx.Table({width:{size:9000,type:docx.WidthType.DXA},columnWidths:W,rows:randuri}));
    children.push(wSp(120));

    // Nota de metoda — ce numitor s-a folosit. Fara ea, doua trimestre calculate diferit
    // ar fi comparate ca si cum ar fi la fel.
    if(d.mod==='mixt'){
      // v13.94 (G-07) - loturi cu moduri diferite in aceeasi perioada: nota spune exact cum s-a calculat.
      children.push(wP(isEN
        ?'Method: '+d.nrLoturiComplete+' of '+d.nrLoturi+' imported batches contain full S/I/R results and the others record only resistances. For isolates from complete batches the denominator is the number TESTED in each category; for isolates from resistance-only batches all isolates of the organism are counted. '+astNesensibilText()
        :'Metoda: '+d.nrLoturiComplete+' din '+d.nrLoturi+' loturi importate contin S/I/R complet, iar celelalte doar rezistentele. Pentru tulpinile din loturile complete numitorul e numarul celor TESTATE in fiecare categorie; pentru cele din loturile „doar R" intra in numitor toate tulpinile germenului. '+astNesensibilText(),
        {size:16,italics:true}));
    } else
    children.push(wP(d.mod==='complet'
      ?(isEN?'Method: percentages are calculated against the number of isolates TESTED for each antimicrobial (full S/I/R results available). '+astNesensibilText()
            :'Metoda: procentele sunt calculate din numarul de tulpini TESTATE pentru fiecare antibiotic (rezultatele S/I/R sunt complete). '+astNesensibilText())
      :(isEN?'Method: the imported data records only resistances, so a susceptible result cannot be distinguished from an untested one. Percentages are therefore calculated against ALL isolates of each organism, as in the manual report. For MDR/XDR classification, full S/I/R results are required.'
            :'Metoda: datele importate contin doar rezistentele, deci un rezultat sensibil nu se poate deosebi de unul netestat. Procentele sunt calculate din TOTALUL tulpinilor fiecarui germen, ca in raportul intocmit manual. Pentru clasificarea MDR/XDR sunt necesare rezultatele S/I/R complete.'),
      {size:16,italics:true}));

    if(d.faraData){
      children.push(wP((isEN?'Note: ':'Nota: ')+d.faraData+
        (isEN?' '+enPl(d.faraData,'isolate','isolates')+' of this year '+enPl(d.faraData,'has','have')+' no date and could not be assigned to a quarter. They are not included above.'
             :' tulpini din acest an nu au data si nu s-au putut incadra in trimestru. Nu sunt incluse mai sus.'),
        {size:16,italics:true,color:WC.amber}));
    }
    var neint=Object.keys(d.rezNeinterpretate||{});
    if(neint.length){
      children.push(wP((isEN?'Result values that could not be read as S/I/R (excluded, NOT counted as susceptible): ':
        'Valori de rezultat care nu s-au putut citi ca S/I/R (excluse, NU numarate ca sensibil): ')+
        neint.sort().map(function(n){return '„'+n+'" ('+d.rezNeinterpretate[n]+')'}).join(', '),
        {size:16,italics:true,color:WC.amber}));
    }
    var nep=Object.keys(d.nepotrivite||{});
    if(nep.length){
      children.push(wP((isEN?'Antimicrobials not recognised (excluded from the table): ':
        'Antibiotice nerecunoscute (excluse din tabel): ')+
        nep.sort().map(function(n){return n+' ('+d.nepotrivite[n]+')'}).join(', '),
        {size:16,italics:true,color:WC.amber}));
    }
    children.push(wSp(140));

    // ── Evolutia fata de perioada anterioara ──
    var cheiEvo=evo?Object.keys(evo):[];
    if(cheiEvo.length){
      children.push(wH1((isEN?'Change against ':'Evolutia fata de ')+
        (pa.q?((isEN?'Q':'T')+pa.q+' '+pa.an):(''+pa.an))));
      const WE=[2600,2600,1250,1250,1300];
      const rEvo=[wTblHead([isEN?'Organism':'Germen',isEN?'Antimicrobial':'Antibiotic',
        (pa.q?((isEN?'Q':'T')+pa.q):(''+pa.an)),(q?((isEN?'Q':'T')+q):(''+y)),isEN?'Change':'Evolutie'],WE)];
      cheiEvo.map(function(k){return evo[k]}).sort(function(a,b){return Math.abs(b.delta)-Math.abs(a.delta)})
        .forEach(function(e,i){
          var sageata=e.delta>0?'▲ +':(e.delta<0?'▼ ':'= ');
          // 1.0 G0-f (F6): o zecimala peste tot si „pp”, ca in fraza de concluzie si in panoul de referinte (pana la 1.0 „90.91 % | 50 % | ▼ 40.9 p.p.”)
          rEvo.push(wTblRow([e.germen,e.cat,fnd(e.inainte,1)+' %',fnd(e.acum,1)+' %',
            sageata+fnd(Math.abs(e.delta),1)+' pp'],WE,i%2===1));
        });
      children.push(new docx.Table({width:{size:9000,type:docx.WidthType.DXA},columnWidths:WE,rows:rEvo}));
      children.push(wP(isEN?'Only organisms with at least '+MIC_N_MIN+' isolates in BOTH periods are compared; below that a percentage moves too much on one isolate to mean anything.'
                           :'Se compara doar germenii cu cel putin '+MIC_N_MIN+' izolate in AMBELE perioade; sub pragul asta un procent se misca prea mult de la un singur izolat ca sa insemne ceva.',
        {size:16,italics:true}));
      children.push(wSp(140));
    }

    // ── Fenotipuri de rezistenta ──
    var fen=micFenotipuri(d);
    if(fen.length){
      children.push(wH1(isEN?'Resistance phenotypes':'Fenotipuri de rezistenta'));
      fen.forEach(function(F){
        children.push(wP('— '+F.germen+': '+F.fenotipuri.map(function(x){
          return x.cod+' '+x.n+'/'+x.din+' ('+fp(x.n,x.din)+')'}).join(', ')));
      });
      // 0.40 M7a (N2, N3) - textul CPIAAM 14.27, plus fraza care ii deosebeste de indicatorii EARS-Net (regula 0.22)
      children.push(wP((isEN?'MRSA / MR-CoNS are derived from the antibiogram (oxacillin or cefoxitin non-susceptible). C3G-NS (cefotaxime, ceftriaxone or ceftazidime), CAR-NS and VAN-NS are surveillance markers derived from the antibiogram, as in ECDC PPS Table II.6, counted only on import batches with full S/I/R results (denominator: isolates from those batches). They are not the EARS-Net resistance indicators (their own section), which count only the first isolate per patient of the EARS-Net species and give % R and % R+I. ESBL, VRE and CRE/CPE are mechanisms confirmed by the laboratory and are read from its label; they are separate counts and are not added to the derived ones.'
                           :'MRSA / MR-CoNS se deduc din antibiograma (oxacilina sau cefoxitin nesensibil). C3G-NS (cefotaxima, ceftriaxona sau ceftazidima), CAR-NS si VAN-NS sunt markeri de supraveghere dedusi din antibiograma, ca in PPS ECDC Tabelul II.6, numarati doar pe loturile cu S/I/R complet (numitorul: tulpinile din acele loturi). Nu sunt indicatorii de rezistenta EARS-Net (sectiunea lor), care numara doar primul izolat al fiecarui pacient, la speciile EARS-Net, si dau % R si % R+I. ESBL, VRE si CRE/CPE sunt mecanisme confirmate de laborator si se citesc din eticheta lui; sunt numaratori separate si nu se aduna cu cele deduse.')+
        // 0.19 - DTR (din CPIAAM 14.8), cu definitia si numitorul ei
        // R5 (0b) - poarta si taxonii, dupa Kadri (vezi micDtrEval)
        (isEN?' DTR (difficult-to-treat resistance, Kadri et al., Clin Infect Dis 2018): Gram-negative isolate that is R or I to ALL reported first-line agents in the carbapenem, other beta-lactam (piperacillin-tazobactam, ceftazidime, cefepime, ceftriaxone, cefotaxime, aztreonam) and fluoroquinolone categories; counted only on complete batches; an isolate is assessed only if at least one carbapenem, one extended-spectrum cephalosporin (ceftazidime, cefepime, ceftriaxone or cefotaxime) and one fluoroquinolone were tested (Kadri, Table 1, note d) — piperacillin-tazobactam or aztreonam alone are not enough; denominator = isolates assessed; novel combinations (ceftazidime-avibactam etc.) are not part of the definition. The study validated the definition on five taxa (E. coli, Klebsiella spp., Enterobacter spp., P. aeruginosa, A. baumannii complex); the application extends it to Proteus, Citrobacter, Serratia, Morganella and the other Pseudomonas and Acinetobacter species. The agents depend on the species (notes to Table 1): ertapenem counts only for Enterobacterales; ceftriaxone, cefotaxime and moxifloxacin do not apply to Pseudomonas; ampicillin-sulbactam is a first-line agent only for Acinetobacter, where aztreonam does not apply.'
             :' DTR (rezistenta greu de tratat, Kadri et al., Clin Infect Dis 2018): tulpina gram-negativa R sau I la TOTI agentii de prima linie raportati din categoriile carbapeneme, alte beta-lactamice (piperacilina-tazobactam, ceftazidima, cefepima, ceftriaxona, cefotaxima, aztreonam) si fluorochinolone; numarata doar pe loturile complete; o tulpina se evalueaza doar daca s-au testat cel putin un carbapenem, o cefalosporina cu spectru extins (ceftazidima, cefepima, ceftriaxona sau cefotaxima) si o fluorochinolona (Kadri, Tabelul 1, nota d) — piperacilina-tazobactam sau aztreonamul singure nu ajung; numitorul = tulpinile evaluate; combinatiile noi (ceftazidima-avibactam etc.) nu intra in definitie. Studiul a validat definitia pe cinci taxoni (E. coli, Klebsiella spp., Enterobacter spp., P. aeruginosa, complexul A. baumannii); aplicatia o extinde la Proteus, Citrobacter, Serratia, Morganella si la celelalte specii de Pseudomonas si Acinetobacter. Agentii se aleg dupa specie (notele Tabelului 1): ertapenemul conteaza doar la Enterobacterales; ceftriaxona, cefotaxima si moxifloxacina nu se aplica la Pseudomonas; ampicilina-sulbactam e agent de prima linie doar la Acinetobacter, unde aztreonamul nu se aplica.'),
        {size:16,italics:true}));
      children.push(wSp(140));
    }

    // ── Indicatorii EARS-Net (v0.14, Reg. (UE) 2026/2097) — vezi nota de la MIC_EARS ──
    var ea=d.ears;
    if(ea&&(ea.toate.length||ea.exclDoarR)){
      children.push(wH1(isEN?'EARS-Net resistance indicators':'Indicatori de rezistenta EARS-Net'));
      children.push(wP(isEN
        ?'Regulation (EU) 2026/2097 (Annex II, 4.1.1) covers the resistance of these organisms in invasive isolates (blood and CSF), as reported to EARS-Net. Calculated from the antibiogram, on the first isolate of each species per patient in the period.'
        :'Regulamentul (UE) 2026/2097 (anexa II, 4.1.1) priveste rezistenta acestor germeni in izolatele invazive (sange si LCR), asa cum se raporteaza la EARS-Net. Calculat din antibiograma, pe primul izolat din fiecare specie la fiecare pacient, in perioada.'));
      const WEA=[2100,3000,900,700,700,850,850];
      // 0.35 (B5) - sub tabelul izolatelor invazive, referinta EARS-Net (% R, media UE/SEE; din profilul tarii daca e completat). Doar
      // in editia cu methods.bmRefLines; in editia RO nimic nou.
      const refEars=[].concat(bmRefParas('iaam','mrsa_percent',isEN,isEN?'S. aureus / meticillin (MRSA), % R':'S. aureus / meticilina (MRSA), % R'),
        bmRefParas('iaam','car_ns_kpn_percent',isEN,isEN?'K. pneumoniae / carbapenems, % R':'K. pneumoniae / carbapeneme, % R'));
      const tabEars=function(titlu,rows,refs){
        children.push(wP(titlu,{bold:true}));
        if(!rows.length){children.push(wP(isEN?'No isolate of these organisms.':'Niciun izolat din acesti germeni.',{size:16,italics:true}));children.push(wSp(100));return}
        const rr=[wTblHead([isEN?'Organism':'Germen',isEN?'Antimicrobial':'Antibiotic',isEN?'Tested':'Testate','R','I','% R','% R+I'],WEA)];
        var mic=false;
        rows.forEach(function(x,i){
          var m=x.testate>0&&x.testate<MIC_N_MIN;if(m)mic=true;
          rr.push(wTblRow([MIC_EARS_SP[x.def.sp],_micL(x.def),String(x.testate),String(x.R),String(x.I),
            x.pctR==null?'—':fnd(x.pctR,1)+' %'+(m?'*':''),x.pctRI==null?'—':fnd(x.pctRI,1)+' %'+(m?'*':'')],WEA,i%2===1));
        });
        children.push(new docx.Table({width:{size:9100,type:docx.WidthType.DXA},columnWidths:WEA,rows:rr}));
        if(mic)children.push(wP(isEN?'* fewer than '+MIC_N_MIN+' isolates tested: the percentage is not interpreted.':'* sub '+MIC_N_MIN+' izolate testate: procentul nu se interpreteaza.',{size:16,italics:true}));
        (refs||[]).forEach(function(x){children.push(x)});
        children.push(wSp(100));
      };
      tabEars((isEN?'Invasive isolates (blood, CSF): ':'Izolate invazive (sange, LCR): ')+ea.nInv,ea.invazive,refEars);
      tabEars((isEN?'All specimens, for context: ':'Toate produsele patologice, pentru context: ')+ea.nToate,ea.toate);
      children.push(wP(isEN
        ?'Method: an isolate is R to a group when it is R to at least one agent of the group (I when it has no R but has an I). % R = resistant of those tested; % R+I = non-susceptible (resistant or susceptible, increased exposure) of those tested — the tables above use non-susceptible. Carbapenems for P. aeruginosa and Acinetobacter exclude ertapenem (intrinsic resistance). The indicators come from the antibiogram, not from the laboratory label (MRSA, ESBL, VRE and CRE labels are counted under Resistance phenotypes). The patient is recognised by initials + date of birth + sex when the laboratory supplied them, whatever the ward; without date of birth and sex, by initials alone, so two patients with the same initials and the same species in the period count as one. The application keeps no other identifier.'
        :'Metoda: un izolat e R la un grup daca e R la cel putin un agent din grup (I daca nu are R, dar are I). % R = rezistente din cele testate; % R+I = nesensibile (rezistent sau sensibil la expunere crescuta) din cele testate — tabelele de mai sus folosesc nesensibilul. La P. aeruginosa si Acinetobacter carbapenemele nu includ ertapenemul (rezistenta naturala). Indicatorii vin din antibiograma, nu din eticheta laboratorului (etichetele MRSA, ESBL, VRE si CRE sunt numarate la Fenotipuri de rezistenta). Pacientul se recunoaste dupa initiale + data nasterii + sex, cand laboratorul le-a dat, oricare ar fi sectia; fara data nasterii si sex, doar dupa initiale, deci doi pacienti cu aceleasi initiale si aceeasi specie in perioada se socotesc unul. Aplicatia nu tine alt identificator.',
        {size:16,italics:true}));
      // 0.21 (R3, conditia userului) - cate izolate au fost legate de unul anterior doar pe regula de rezerva (initiale fara data
      // nasterii si sex), langa indicatori: cititorul vede cat de mult depinde primul izolat de aproximare.
      if(ea.rezerva||ea.rezervaInv)children.push(wP(isEN
        ?(ea.rezerva+' '+enPl(ea.rezerva,'isolate was','isolates were')+' counted as repeats of an earlier isolate on initials alone (no date of birth and sex from the laboratory)'+(ea.rezervaInv?', of which '+ea.rezervaInv+' invasive':'')+'.')
        :((ea.rezerva===1?'1 izolat a fost socotit repetare':roNum(ea.rezerva,'izolate au fost socotite repetari'))+(ea.rezerva===1?' a unui izolat anterior':' ale unui izolat anterior')+' doar dupa initiale (fara data nasterii si sex de la laborator)'+(ea.rezervaInv?', dintre care '+ea.rezervaInv+' invazive':'')+'.'),
        {size:16,italics:true}));
      if(ea.exclDoarR)children.push(wP(isEN
        ?ea.exclDoarR+' '+enPl(ea.exclDoarR,'isolate','isolates')+' of these organisms '+enPl(ea.exclDoarR,'comes','come')+' from import batches that record only resistances: they are not in the indicators, because it is not known what they were tested for.'
        :(ea.exclDoarR===1?'1 izolat din acesti germeni vine':roNum(ea.exclDoarR,'izolate')+' din acesti germeni vin')+' din loturi de import care contin doar rezistentele: nu intra in indicatori, pentru ca nu se stie la ce au fost testate.',
        {size:16,italics:true,color:WC.amber}));
      children.push(wSp(140));
    }

    // ── Multirezistenta (MDR / XDR / PDR) ──
    // Cerut de user: cifra asta lipsea din raportul trimestrial. Tabelul de mai sus da rezistenta
    // pe CATEGORII DE ANTIBIOTIC (cate tulpini sunt rezistente la cefalosporine), nu cati germeni
    // MULTIREZISTENTI sunt si unde. Se calculeaza cu motorul din xdr.js, deci incadrarea din raport
    // si cea de pe pagina de alerte sunt aceleasi — nu doua raspunsuri la aceeasi intrebare.
    // MDR nu se raporteaza la DSP la un singur caz; aici e analiza proprie.
    if(typeof xdrRun==='function'&&typeof xdrMDRSummary==='function'){
      const dx=await xdrRun(y,q);
      const sx=xdrMDRSummary(dx);
      if(sx.total.clasificate>0){
        children.push(wH1(isEN?'Multidrug resistance (MDR / XDR / PDR)':'Multirezistenta (MDR / XDR / PDR)'));
        children.push(wP((isEN
          ?'Of the '+sx.total.n+' isolates of the period, '+sx.total.clasificate+' belong to species covered by the Magiorakos definition. Of those, '
          :'Din cele '+sx.total.n+' tulpini ale perioadei, '+sx.total.clasificate+' sunt din specii acoperite de definitia Magiorakos. Dintre acestea, ')+
          sx.total.mdrPlus+(isEN?' are at least MDR (':' sunt cel putin MDR (')+fnd(sx.total.pct,1)+' %'+')'+
          (sx.total.xdr?(isEN?', of which ':', din care ')+sx.total.xdr+' XDR':'')+'.',{bold:true}));
        // 0.19 (R1, decizia 2) - cele trei trepte PDR, alaturi, fiecare cu criteriul ei si cu numarul ei (xdrPdrNames).
        // „suspiciune PDR” = clasa motorului; „posibil PDR” = marcajul regulamentului, pe aceleasi izolate; „PDR confirmat de
        // laboratorul de referinta” = bifa din registrul de alerte (anul, si trimestrul dupa data probei, cand e cerut).
        const pn=xdrPdrNames(isEN),qq=isEN?['“','”']:['„','”'];
        const nPos=dx.rezultate.filter(function(r){return r.clasificare&&r.clasificare.pdrUE2028}).length;
        const nConf=(typeof xdrAlerts==='function')?(await xdrAlerts(y)).filter(function(a){
          return a.clasa==='PDR'&&a.pdr_confirmat&&(!q||!a.date_sample||Math.ceil((+a.date_sample.slice(5,7))/3)===q)}).length:0;
        children.push(wP((isEN?'PDR, in three steps: ':'PDR, in trei trepte: ')+
          qq[0]+pn.susp.et+qq[1]+' ('+pn.susp.crit+'): '+sx.total.pdr+'; '+
          qq[0]+pn.pos.et+qq[1]+' ('+pn.pos.crit+'): '+nPos+'; '+
          qq[0]+pn.conf.et+qq[1]+' ('+pn.conf.crit+'): '+nConf+'.'));

        const WM=[2600,900,1100,1100,800,700,900,700,700];
        const rM=[wTblHead([isEN?'Organism':'Germen',isEN?'Isolates':'Tulpini',isEN?'Classifiable':'Clasificabile',
          isEN?'At least MDR':'Cel putin MDR','%','MDR',isEN?'poss. XDR':'pos. XDR','XDR',isEN?'susp. PDR':'susp. PDR'],WM)];
        sx.germeni.filter(function(b){return b.clasificate>0}).forEach(function(b,i){
          rM.push(wTblRow([b.nume,String(b.n),String(b.clasificate),String(b.mdrPlus),
            (b.pct==null?'—':fnd(b.pct,1)+' %'),String(b.mdr||0),String(b.posibil||0),String(b.xdr||0),String(b.pdr||0)],WM,i%2===1));
        });
        children.push(new docx.Table({width:{size:9500,type:docx.WidthType.DXA},columnWidths:WM,rows:rM}));
        children.push(wSp(120));

        // Pe sectii — numai cele care au macar un multirezistent, altfel tabelul se umple de zerouri.
        const secMDR=sx.sectii.filter(function(b){return b.mdrPlus>0});
        if(secMDR.length){
          const WSM=[3800,1700,1900,1600];
          const rSM=[wTblHead([isEN?'Ward':'Sectia',isEN?'Isolates':'Tulpini',
            isEN?'At least MDR':'Cel putin MDR','%'],WSM)];
          secMDR.forEach(function(b,i){
            rSM.push(wTblRow([b.nume,String(b.clasificate),String(b.mdrPlus),(b.pct==null?'—':fnd(b.pct,1)+' %')],WSM,i%2===1));
          });
          children.push(wP(isEN?'Distribution of multidrug-resistant isolates by ward':'Distributia tulpinilor multirezistente pe sectii',{bold:true}));
          children.push(new docx.Table({width:{size:9000,type:docx.WidthType.DXA},columnWidths:WSM,rows:rSM}));
          children.push(wSp(120));
        }

        // Nota de metoda. Cele doua numaratori difera si trebuie spus, altfel „cel putin MDR" si
        // coloana „MDR" par sa se contrazica.
        children.push(wP(isEN
          ?'Method: “at least MDR” means non-susceptible ('+(typeof amrNsShort==='function'?amrNsShort(true):'R or “I”')+') to at least one agent in three or more antimicrobial categories, and therefore also covers XDR and PDR; the “MDR” column is the exclusive class, so that the columns add up. The denominator is the number of isolates whose species has a Magiorakos category table — species without one (streptococci, non-auris candida, C. difficile) can be neither MDR nor non-MDR and are left out. A single MDR case is not reported to the public health authority; it is reported as an outbreak, with at least two healthcare-associated cases epidemiologically linked.'
          :'Metoda: „cel putin MDR" inseamna nesensibil ('+(typeof amrNsShort==='function'?amrNsShort(false):'R sau „I”')+') la cel putin un agent din trei sau mai multe categorii antimicrobiene, deci acopera si XDR, si PDR; coloana „MDR" e clasa exclusiva, ca sa se adune coloanele. Numitorul e numarul de tulpini din specii care au tabel de categorii Magiorakos — cele fara (streptococi, candide non-auris, C. difficile) nu pot fi nici MDR, nici non-MDR si raman in afara. Un caz MDR nu se raporteaza singur la '+phDir('n')+'; se raporteaza ca focar, la cel putin doua cazuri IAAM cu legatura epidemiologica.',
          {size:16,italics:true}));
        if(dx.nrLoturiComplete<dx.nrLoturi){
          children.push(wP(isEN
            ?'Caution: '+(dx.nrLoturi-dx.nrLoturiComplete)+' of '+dx.nrLoturi+' import batches record only resistances. On those, XDR and PDR cannot be confirmed — such isolates appear under “possible XDR”. The MDR figure stays valid, because it rests only on the resistances actually recorded.'
            :'Atentie: '+(dx.nrLoturi-dx.nrLoturiComplete)+' din '+dx.nrLoturi+' loturi de import contin doar rezistentele. Pe acelea XDR si PDR nu se pot confirma — tulpinile respective apar la „posibil XDR". Cifra MDR ramane valida, pentru ca se sprijina numai pe rezistentele chiar inregistrate.',
            {size:16,italics:true,color:WC.amber}));
        }
        children.push(wSp(140));
      }
    }

    // ── Antibiotice ramase eficiente ──
    var ef=micEficiente(d);
    if(ef&&ef.length){
      children.push(wH1(isEN?'Antimicrobials still effective (resistance ≤ 20%)':'Antibiotice ramase eficiente (rezistenta ≤ 20%)'));
      ef.forEach(function(E){
        children.push(wP('— '+E.germen+' ('+E.n+(isEN?' isolates': ' tulpini')+'): '+
          E.eficiente.map(function(x){return x.nume+' '+indFmt(x.pctR,' %')}).join(', ')));
      });
      children.push(wP(isEN?'This is the side of the table that guides empirical therapy. Shown only for organisms with at least '+MIC_N_MIN+' isolates.'
                           :'E fata tabelului care ghideaza terapia empirica. Se arata doar pentru germenii cu cel putin '+MIC_N_MIN+' izolate.',
        {size:16,italics:true}));
      children.push(wSp(140));
    }

    // ── Unde e problema: rezistenta pe sectii, pentru germenii cu volum ──
    var cuVolum=d.germeni.filter(function(G){return G.n>=MIC_N_MIN});
    if(cuVolum.length){
      children.push(wH1(isEN?'Distribution by ward':'Distributia pe sectii'));
      const WS=[3400,4000,1600];
      const rS=[wTblHead([isEN?'Organism':'Germen',isEN?'Ward':'Sectia',isEN?'Isolates':'Tulpini'],WS)];
      var j=0;
      cuVolum.forEach(function(G){
        Object.keys(G.peSectie).sort(function(a,b){return G.peSectie[b]-G.peSectie[a]})
          .forEach(function(sec,k){
            rS.push(wTblRow([k===0?G.nume:'',sec,String(G.peSectie[sec])],WS,j%2===1));j++;
          });
      });
      children.push(new docx.Table({width:{size:9000,type:docx.WidthType.DXA},columnWidths:WS,rows:rS}));
      children.push(wSp(140));
    }

    children.push(wH1(isEN?'Conclusions':'Concluzii'));
    children.push(wP(micSchitaConcluzii(d)));
    children.push(wSp(120));
    children.push(wH1(isEN?'Recommendations':'Recomandari'));
    children.push(wP(isEN?'[To be completed.]':'[De completat.]'));
    // 0.22 (R4; din CPIAAM 14.9) - glosarul termenilor de rezistenta (MDR, XDR, PDR, DTR, C3G-NS...), acelasi ca in Raportul Anual.
    // In CPIAAM doar in romana; aici si in engleza, pentru ca fiecare intrare are fullEn.
    if(typeof wAbbreviationsGlossary==='function'&&typeof ABBREVIATIONS!=='undefined'){children.push(wSp(160));wAbbreviationsGlossary(['Germeni']).forEach(function(k){children.push(k)})}
    children.push(wSp(200));
    children.push(wP((isEN?'Epidemiologist,':'Medic epidemiolog,'),{bold:true}));
    children.push(wP('..........................................'));

    const doc=new docx.Document({sections:[{children:children}]});
    const blob=await docx.Packer.toBlob(doc);
    saveAs(blob,(isEN?'Microbiology_Report_':'Raport_Microbiologic_')+(q?((isEN?'Q':'T')+q+'_'):'')+y+'.docx');   // v0.4 EU: nume englezesc in modul EN
  }catch(e){errAlert(e,'Nu am putut genera raportul microbiologic.','Could not generate the microbiology report.')}
  finally{hideGen()}
}
