// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Motor de clasificare MDR / XDR / PDR + alerte C. auris
// ═════════════════════════════════════════════════════════════
// Portarea in aplicatie a motorului propriu al userului (HTML de sine statator, v6.0), pastrand
// tabelele de categorii asa cum le-a scris el. Ce s-a schimbat fata de original:
//
//  1. NU isi mai citeste propriul fisier. Motorul din HTML avea parser pentru eSpital, pentru
//     tabelar lat/lung si pentru .docx. Aplicatia are deja importul de laborator (antibiograma.js
//     -> `lab_isolates`), cu profiluri de coloane si aliasuri invatate. Doua importuri paralele ar
//     insemna aceleasi date introduse de doua ori si doua raspunsuri diferite la aceeasi intrebare.
//  2. Alertele nu raman intr-un tabel de pe ecran. Cazurile XDR / suspiciune PDR / C. auris se pot
//     inscrie in registrul unitatii (store `ipc_registry`, kind `amr_alert`), cu statusul si datele
//     de raportare — pentru ca asta e documentul pe care CPIAAM il tine si il trimite la DSP.
//  3. Poarta pe modul datelor — vezi mai jos. E singura modificare de LOGICA, si e restrictiva.
//
// ═══ DE CE NU SE POATE CONFIRMA XDR PE DATE „DOAR R" ═══
// Definitia Magiorakos cere „non-sensibil la cel putin un agent din TOATE categoriile testate, cu
// exceptia a cel mult doua". Deci are nevoie de dovada ca o categorie a fost TESTATA si a iesit
// sensibila. Multe tabele de laborator marcheaza insa doar rezistentele: o casuta goala inseamna
// ori „testat si sensibil", ori „netestat", si nu se poate spune care.
// Pe astfel de date numarul de categorii sensibile iese artificial 0 la fiecare izolat, deci
// PRACTIC ORICE germen rezistent la trei categorii ar fi raportat XDR. Ar fi o alerta falsa
// trimisa la DSP, nu o eroare de afisaj.
//
// MDR insa RAMANE valid: „non-sensibil in cel putin 3 categorii" se sprijina numai pe rezistentele
// inregistrate, care sunt adevarate. E o limita inferioara, deci nu poate fi supraevaluata.
//
// Modul se stabileste PE LOT DE IMPORT (`_import_batch`), nu global: un spital care trece la
// exportul complet la jumatatea anului trebuie sa poata confirma XDR pe loturile noi fara sa
// astepte anul urmator. Lotul care contine macar un rezultat S sau I inregistreaza si sensibilele.
//
// ═══ CE SE RAPORTEAZA ═══
// Adresa DSP Gorj 7415/31.07.2026 (adusa de user): XDR confirmat si suspiciunea de PDR se
// raporteaza imediat, la un singur caz, IAAM sau non-IAAM; toate cazurile de colonizare sau
// infectie cu Candidozyma (Candida) auris se raporteaza indiferent de profilul de rezistenta.
// MDR NU se raporteaza singur — doar ca focar (cel putin 2 cazuri IAAM cu legatura epidemiologica),
// deci ramane in modulul Focare.

// ── Normalizare ──
// Difera intentionat de `_micNorm` din raport_micro.js: aici punctuatia devine SPATIU, nu dispare.
// Potrivirea pe categorii se face pe cuvinte („piperacilina/tazobactam" -> „piperacilina
// tazobactam"), iar daca punctuatia s-ar sterge ar iesi „piperacilinatazobactam" si nu s-ar mai
// potrivi cu niciun agent din tabel.
function _xdrNorm(s){
  if(s===null||s===undefined)return '';
  return String(s).toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g,'')
    .replace(/[ţț]/g,'t').replace(/[şș]/g,'s')
    .replace(/[^a-z0-9]+/g,' ')
    .trim();
}
// Interpretarea S/I/R e a aplicatiei (micSIR din raport_micro.js) — un singur interpretor pentru
// tot programul, ca acelasi „Sensibil expunere crescuta" sa insemne acelasi lucru peste tot.
function xdrSIR(v){
  if(typeof micSIR==='function')return micSIR(v);
  var s=_xdrNorm(v);if(!s)return null;
  if(/expunere crescuta|increased exposure/.test(s))return 'I';
  if(/^(i|int|intermediar)/.test(s))return 'I';
  if(/^(r|rez|resist)/.test(s))return 'R';
  if(/^(s|sen|suscept)/.test(s))return 'S';
  return null;
}
// 1.0 G3-c (M1 / C12; deciziile D-I1–D-I5 ale userului si ale lui Fable, 16.11.2026; INVESTIGATIE_1.0.md §5) - „I” la clasificarea MDR / XDR.
// Reg. de punere in aplicare (UE) 2026/2097, anexa, 4.1.2, verbatim:
//   „Clinically Susceptible, increased exposure (I) — a micro-organism is defined as ‘susceptible, increased exposure’ (I), when there is a high
//    likelihood of therapeutic success because exposure to the agent is increased by adjusting the dosing regimen or by its concentration at the
//    site of infection.”
//   „an isolate is defined as possibly PDR, when it is either ‘resistant’ (R) or ‘susceptible, increased exposure’ (I), to all the antimicrobial
//    agents tested in the laboratory;”
// Regulamentul nu defineste MDR si XDR; defineste doar PDR, cu R sau I. Magiorakos et al. 2012 (Clin Microbiol Infect 18:268–281), verbatim:
//   „A bacterial isolate was considered non-susceptible to an antimicrobial agent when it tested resistant, intermediate or non-susceptible when
//    using clinical breakpoints as interpretive criteria [...] provided by [...] EUCAST, [...] CLSI [...] and/or the US Food and Drug Administration”
// — scris cand „I” insemna „intermediar”. Regula aplicatiei (D-I1, methods.amrClassI, implicit 'standard'):
//   - 'standard': dupa standardul laboratorului (astStandard, raport_micro.js) — EUCAST: MDR / XDR numara doar R (EUCAST Clinical Breakpoint
//     Tables v16.1, 24.06.2026: „I” = sensibil la expunere crescuta); CLSI: R sau I („I” = intermediar, ca in Magiorakos);
//   - 'nonsusceptible': „I” mereu nesensibil (Magiorakos citit literal), pentru o tara care o cere prin profil.
// Clasa PDR („suspiciune PDR”) si marcajul pdrUE2028 („posibil PDR”) raman pe R sau I (regulamentul, D-I2): xdrNesensibilRI.
// Markerii dedusi (C3G-NS, CAR-NS, VAN-NS) si DTR au definitiile lor (R sau I): nesensibilClasif, raport_micro.js — nu urmeaza regula asta.
function amrClassIRule(){var m=(typeof methodOf==='function')?methodOf('amrClassI'):null;return m==='nonsusceptible'?'nonsusceptible':'standard'}
// „I” socotit nesensibil la MDR / XDR?
function amrICounts(){return amrClassIRule()==='nonsusceptible'||(typeof astStandard==='function'&&astStandard()==='CLSI')}
function xdrNesensibil(sir,iNS){if(iNS===undefined)iNS=amrICounts();return sir==='R'||(sir==='I'&&!!iNS)}
function xdrNesensibilRI(sir){return sir==='R'||sir==='I'}
// Ce inseamna „nesensibil” la MDR / XDR acum, pentru textele paginii: „R” (EUCAST) sau „R sau „I”” (CLSI / profil)
function amrNsShort(isEN){return amrICounts()?(isEN?'R or “I”':'R sau „I”'):'R'}

// ═══ TABELELE DE CATEGORII ANTIMICROBIENE (Magiorakos et al., ECDC/CDC 2012) ═══
// Copiate din motorul userului. Fiecare categorie = [nume, [denumiri acceptate, normalizate]].
// 0.22 (R4, punctul 7) - grafiile romanesti scurte, fara „-a” final, pe care laboratoarele le scriu („Cefepim”, „Oxacilin”,
// „Cefixim”), sunt in liste: potrivirea e exacta sau prin includere, iar prefixul comun cere cel putin 9 litere, deci o forma
// de 7-8 litere nu ajungea la agentul ei. „Cefepim: R” cadea la nepotrivite (un Pseudomonas XDR iesea MDR), „Oxacilin: R” nu
// declansa regula MRSA = MDR. Testul din test_xdr_engine.js cere ca ORICE denumire terminata in „-a” (cel putin 6 litere) sa se
// potriveasca si fara „-a”, in aceeasi categorie: un nume nou adaugat aici fara forma scurta pica testul. Defect si in CPIAAM 14.12.
const XDR_CAT={
  SAUREUS:[
    ['Aminoglicozide',['gentamicina','gentamicin','kanamicina','kanamycin','tobramicina','tobramycin']],
    ['Ansamicine (rifampicina)',['rifampicina','rifampicin','rifampin','rifamp']],
    ['Cefalosporine anti-MRSA',['ceftarolina','ceftaroline']],
    // „Beta-lactamice", nu „beta-lactamine": forma internationala e cea din ATC (J01C/J01D
    // „beta-lactam antibacterials") si din Magiorakos insusi („Anti-staphylococcal β-lactams").
    // „Beta-lactamine" e forma franceza, raspandita in romana dar nu cea a sursei. In plus,
    // aplicatia scrie deja „beta-lactamaze" pentru ESBL — „lactamine" si „lactamaze" la o litera
    // distanta, pentru antibiotic si pentru enzima care il distruge, e o confuzie gata facuta.
    // ATENTIE: sirul asta e si CHEIE — XDR_KEY_CAT.SAUREUS il cauta cu `tabel[k][0]===nume`.
    // Daca il schimbi aici, schimba-l si acolo, altfel categoria-cheie nu mai e gasita si XDR
    // nu se mai confirma niciodata la S. aureus, fara nicio eroare.
    ['Beta-lactamice antistafilococice',['oxacilina','oxacilin','oxacillin','cefoxitin','cefoxitina','meticilina','methicillin','flucloxacilina']],
    ['Fluorochinolone',['ciprofloxacina','ciprofloxacin','moxifloxacina','moxifloxacin','levofloxacina','levofloxacin','ofloxacina','norfloxacina']],
    ['Inhibitori ai caii folatilor',['trimetoprim sulfametoxazol','trimetoprim sulfamethoxazole','trimethoprim sulfametoxazol','trimethoprim sulfamethoxazole','trimetoprim sulfametoxazole','trimethoprim sulfametoxazole','sulfametoxazol trimetoprim','sulfamethoxazole trimethoprim','cotrimoxazol','co trimoxazol','cotrimoxazole']],
    ['Acid fusidic',['acid fusidic','fusidic acid','fusidat','fusidin']],
    ['Glicopeptide',['vancomicina','vancomycin','teicoplanina','teicoplanin','telavancina','telavancin']],
    ['Glicilcicline',['tigeciclina','tigecycline']],
    ['Lincosamide',['clindamicina','clindamycin','lincomicina','lincomycin']],
    ['Lipopeptide',['daptomicina','daptomycin']],
    ['Macrolide',['eritromicina','erythromycin','azitromicina','azithromycin','claritromicina','clarithromycin']],
    ['Oxazolidinone',['linezolid','tedizolid']],
    ['Fenicoli',['cloramfenicol','chloramphenicol']],
    ['Acizi fosfonici',['fosfomicina','fosfomycin']],
    ['Streptogramine',['quinupristina dalfopristina','quinupristin dalfopristin','synercid']],
    ['Tetracicline',['tetraciclina','tetracycline','doxiciclina','doxycycline','minociclina','minocycline']]
  ],
  ENTEROCOCCUS:[
    ['Aminoglicozide (nivel inalt)',['gentamicina','gentamicin','gentamicina hlr','streptomicina','streptomycin','gentamicina nivel inalt','high level gentamicin']],
    ['Carbapeneme',['imipenem','meropenem','doripenem']],
    ['Fluorochinolone',['ciprofloxacina','ciprofloxacin','levofloxacina','levofloxacin','moxifloxacina','moxifloxacin']],
    ['Glicopeptide',['vancomicina','vancomycin','teicoplanina','teicoplanin']],
    ['Glicilcicline',['tigeciclina','tigecycline']],
    ['Lipopeptide',['daptomicina','daptomycin']],
    ['Macrolide',['eritromicina','erythromycin','azitromicina','claritromicina']],
    ['Oxazolidinone',['linezolid','tedizolid']],
    ['Peniciline',['ampicilina','ampicillin','amoxicilina','amoxicillin','penicilina','penicillin']],
    ['Streptogramine',['quinupristina dalfopristina','quinupristin dalfopristin','synercid']],
    ['Tetracicline',['doxiciclina','doxycycline','minociclina','minocycline','tetraciclina','tetracycline']],
    ['Acizi fosfonici',['fosfomicina','fosfomycin']]
  ],
  ENTEROBACTERALES:[
    ['Aminoglicozide',['gentamicina','gentamicin','tobramicina','tobramycin','amikacina','amikacin','netilmicina','netilmicin']],
    ['Peniciline antipseudomonale + IBL',['ticarcilina acid clavulanic','ticarcillin clavulanate','piperacilina tazobactam','piperacillin tazobactam']],
    ['Carbapeneme',['ertapenem','imipenem','meropenem','doripenem']],
    ['Cefalosporine gen. I-II',['cefazolina','cefazolin','cefalotina','cephalothin','cefuroxim','cefuroxima','cefuroxime','cefalexina','cephalexin']],
    ['Cefalosporine cu spectru extins (gen. III-IV)',['cefotaxim','cefotaxima','cefotaxime','ceftriaxona','ceftriaxone','ceftazidim','ceftazidima','ceftazidime','cefepima','cefepim','cefepime','cefpodoxima','cefixima','cefixim']],
    ['Cefamicine',['cefoxitin','cefoxitina','cefotetan']],
    ['Fluorochinolone',['ciprofloxacina','ciprofloxacin','levofloxacina','levofloxacin','moxifloxacina','moxifloxacin','norfloxacina','ofloxacina']],
    ['Inhibitori ai caii folatilor',['trimetoprim sulfametoxazol','trimetoprim sulfamethoxazole','trimethoprim sulfametoxazol','trimethoprim sulfamethoxazole','trimetoprim sulfametoxazole','trimethoprim sulfametoxazole','sulfametoxazol trimetoprim','sulfamethoxazole trimethoprim','cotrimoxazol','co trimoxazol','cotrimoxazole']],
    ['Glicilcicline',['tigeciclina','tigecycline']],
    ['Monobactami',['aztreonam']],
    ['Peniciline',['ampicilina','ampicillin','amoxicilina','amoxicillin']],
    ['Peniciline + IBL',['amoxicilina acid clavulanic','amoxicillin clavulanate','ampicilina sulbactam','ampicillin sulbactam']],
    ['Fenicoli',['cloramfenicol','chloramphenicol']],
    ['Acizi fosfonici',['fosfomicina','fosfomycin']],
    ['Polimixine',['colistin','colistina','colistin sulfat','colistimetat','colimicina','polimixina b','polymyxin b','polimixina']],
    ['Tetracicline',['tetraciclina','tetracycline','doxiciclina','doxycycline','minociclina','minocycline']]
  ],
  PSEUDOMONAS:[
    ['Aminoglicozide',['gentamicina','gentamicin','tobramicina','tobramycin','amikacina','amikacin','netilmicina','netilmicin']],
    ['Carbapeneme antipseudomonale',['imipenem','meropenem','doripenem']],
    ['Cefalosporine antipseudomonale',['ceftazidim','ceftazidima','ceftazidime','cefepima','cefepim','cefepime']],
    ['Fluorochinolone antipseudomonale',['ciprofloxacina','ciprofloxacin','levofloxacina','levofloxacin']],
    ['Peniciline antipseudomonale + IBL',['ticarcilina acid clavulanic','ticarcillin clavulanate','piperacilina tazobactam','piperacillin tazobactam','piperacilina']],
    ['Monobactami',['aztreonam']],
    ['Acizi fosfonici',['fosfomicina','fosfomycin']],
    ['Polimixine',['colistin','colistina','colistin sulfat','colistimetat','colimicina','polimixina b','polymyxin b','polimixina']]
  ],
  ACINETOBACTER:[
    ['Aminoglicozide',['gentamicina','gentamicin','tobramicina','tobramycin','amikacina','amikacin','netilmicina','netilmicin']],
    ['Carbapeneme antipseudomonale',['imipenem','meropenem','doripenem']],
    ['Fluorochinolone antipseudomonale',['ciprofloxacina','ciprofloxacin','levofloxacina','levofloxacin']],
    ['Peniciline antipseudomonale + IBL',['piperacilina tazobactam','piperacillin tazobactam','ticarcilina acid clavulanic','ticarcillin clavulanate']],
    ['Cefalosporine cu spectru extins',['cefotaxim','cefotaxima','ceftriaxona','ceftriaxone','ceftazidim','ceftazidima','cefepima','cefepim','cefepime']],
    ['Inhibitori ai caii folatilor',['trimetoprim sulfametoxazol','trimetoprim sulfamethoxazole','trimethoprim sulfametoxazol','trimethoprim sulfamethoxazole','trimetoprim sulfametoxazole','trimethoprim sulfametoxazole','sulfametoxazol trimetoprim','sulfamethoxazole trimethoprim','cotrimoxazol','co trimoxazol','cotrimoxazole']],
    ['Peniciline + IBL',['ampicilina sulbactam','ampicillin sulbactam','sulbactam']],
    ['Polimixine',['colistin','colistina','colistin sulfat','colistimetat','colimicina','polimixina b','polymyxin b','polimixina']],
    ['Tetracicline',['tetraciclina','tetracycline','doxiciclina','doxycycline','minociclina','minocycline']]
  ]
};

// Abrevieri EUCAST / CLSI. Multe laboratoare exporta antibiogramele cu coduri (AMP, CRO, MEM,
// CST...). Se adauga automat la fiecare categorie, pe baza denumirii ei. Codurile scurte
// (<=4 caractere) se potrivesc DOAR exact, altfel „cef" ar prinde „cefepima" si ar muta agentul
// in categoria gresita.
const XDR_ABREV=[
  [/aminoglicozid/,                    ['gen','gm','tob','amk','net','str','hlg','hls']],
  [/ansamicin/,                        ['rif','rfp']],
  [/anti-mrsa|anti mrsa/,              ['cpt']],
  [/antistafiloco/,                    ['oxa','fox','met']],
  [/fluorochinolon/,                   ['cip','lvx','lev','mfx','mxf','nor','ofx']],
  [/folatilor/,                        ['tmp']],   // sxt, tsu: ATB_SINONIME (0.21)
  [/acid fusidic/,                     ['fus']],
  [/glicopeptid/,                      ['van','tec','tei','vla']],
  [/glicilciclin/,                     ['tgc','tig']],
  [/lincosamid/,                       ['cli','clin']],
  [/lipopeptid/,                       ['dap']],
  [/macrolid/,                         ['ery','azm','clr','ent']],
  [/oxazolidinon/,                     ['lnz','lzd']],
  [/fenicol/,                          ['chl','chlo']],
  [/acizi fosfonici/,                  ['fof','fos']],
  [/streptogramin/,                    ['qda','syn']],
  [/tetraciclin/,                      ['tet','dox','min','tcy']],
  [/carbapenem/,                       ['ipm','mem','etp','dor']],
  [/cefalosporine gen/,                ['czo','cfz','cxm','lex','cef']],
  // 0.22 (R4, punctul 8) - ancorat la numele categoriei de CEFALOSPORINE. Forma veche (/spectru extins|antipseudomonale$/) prindea si
  // „Carbapeneme antipseudomonale” si „Fluorochinolone antipseudomonale”, iar potrivirea alege prima categorie: la Pseudomonas si
  // Acinetobacter „CAZ: R” / „FEP: R” se numarau ca nesensibil la CARBAPENEME (ultima linie). Masurat pe cele 1.024 de combinatii
  // S/R a 10 antibiotice, cu doar ceftazidima si cefepima scrise ca cod: clasa diferea in 646 (Pseudomonas) si 284 (Acinetobacter).
  // Defect si in CPIAAM 14.12. Testul: nicio denumire si niciun cod in doua categorii ale aceluiasi grup.
  [/^cefalosporine .*(spectru extins|antipseudomonale)/, ['ctx','cro','caz','fep','cpd','cfm']],
  [/cefamicin/,                        ['fox','ctt']],
  [/monobactam/,                       ['atm']],
  [/peniciline antipseudomonale/,      ['tim','pip','tcc']],   // tzp: ATB_SINONIME (0.21)
  [/^peniciline$/,                     ['amp','pen','amx']],
  [/polimixin/,                        ['cst','col','pmb','cln']]
];
Object.keys(XDR_CAT).forEach(function(g){
  XDR_CAT[g].forEach(function(c){
    var n=_xdrNorm(c[0]);
    XDR_ABREV.forEach(function(pair){
      if(pair[0].test(n))pair[1].forEach(function(cod){if(c[1].indexOf(cod)===-1)c[1].push(cod)});
    });
  });
});

// 0.21 (R3) - denumirile scurte si comerciale ale combinatiilor (Augmentin, Amoxiclav, AMC, Tazocin, Biseptol, SXT ...) vin din
// ATB_SINONIME (data_atb.js), aceeasi lista pe care o citesc importurile de laborator. Fiecare cod ATC are aici agentul-ANCORA:
// sinonimele intra in categoria care contine ancora, in fiecare grup. Inainte codurile AMC/SAM/AMS/AUG se adaugau dupa numele
// categoriei („peniciline ibl”), deci si la Acinetobacter, unde categoria Magiorakos e doar ampicilina-sulbactam: un „AMC: R”
// la Acinetobacter (rezistenta naturala, EUCAST tabelul 2) se numara ca nesensibil. Cu ancora, AMC/AUG raman la Enterobacterales.
const XDR_SIN_ANCORA={J01CR02:'amoxicilina acid clavulanic',J01CR01:'ampicilina sulbactam',J01CR05:'piperacilina tazobactam',J01EE01:'trimetoprim sulfametoxazol'};
function _xdrSin(atc){return (typeof ATB_SINONIME!=='undefined'&&ATB_SINONIME[atc])?ATB_SINONIME[atc]:[]}
Object.keys(XDR_CAT).forEach(function(g){
  XDR_CAT[g].forEach(function(c){
    Object.keys(XDR_SIN_ANCORA).forEach(function(atc){
      if(c[1].indexOf(XDR_SIN_ANCORA[atc])<0)return;
      _xdrSin(atc).forEach(function(sn){var n=_xdrNorm(sn);if(c[1].indexOf(n)===-1)c[1].push(n)});
    });
  });
});

// Categorii OBLIGATORIU testate ca sa se poata confirma XDR / PDR.
// Magiorakos: incadrarea e valida doar daca izolatul a fost testat la „toate sau aproape toate"
// categoriile. Fara cele de ultima linie (carbapeneme, polimixine, glicopeptide) nu se poate
// afirma ca izolatul e nesensibil la tot in afara de cel mult doua. Un panel uzual de urocultura,
// cu 6-8 antibiotice, NU permite confirmarea XDR.
const XDR_KEY_CAT={
  // Sirul trebuie sa fie IDENTIC cu eticheta din XDR_CAT.SAUREUS — vezi nota de acolo.
  SAUREUS:['Beta-lactamice antistafilococice','Glicopeptide','Oxazolidinone','Lipopeptide'],
  ENTEROCOCCUS:['Peniciline','Glicopeptide','Oxazolidinone','Lipopeptide'],
  ENTEROBACTERALES:['Carbapeneme','Polimixine','Aminoglicozide','Fluorochinolone','Cefalosporine cu spectru extins (gen. III-IV)'],
  PSEUDOMONAS:['Carbapeneme antipseudomonale','Polimixine','Aminoglicozide','Fluorochinolone antipseudomonale','Cefalosporine antipseudomonale'],
  ACINETOBACTER:['Carbapeneme antipseudomonale','Polimixine','Aminoglicozide','Tetracicline']
};

// Categoriile de ULTIMA LINIE. Se folosesc numai pe loturile care inregistreaza doar rezistentele,
// ca sa se separe cele doua situatii care acolo arata la fel: un ESBL banal (rezistent la
// cefalosporine, aminoglicozide si chinolone) e MDR si atat, pe cand un izolat rezistent la
// carbapeneme sau la colistin e candidat de XDR si trebuie trimis la laborator pentru antibiograma
// extinsa. Fara distinctia asta, pe date „doar R" ORICE MDR ar aparea ca „posibil XDR", pentru ca
// acolo numarul de categorii sensibile e artificial zero la fiecare izolat. Prins la testare.
const XDR_LAST_RESORT={
  SAUREUS:['Glicopeptide','Oxazolidinone','Lipopeptide','Glicilcicline'],
  ENTEROCOCCUS:['Glicopeptide','Oxazolidinone','Lipopeptide','Glicilcicline'],
  ENTEROBACTERALES:['Carbapeneme','Polimixine','Glicilcicline'],
  PSEUDOMONAS:['Carbapeneme antipseudomonale','Polimixine'],
  ACINETOBACTER:['Carbapeneme antipseudomonale','Polimixine']
};

const XDR_GROUP_NAME={
  SAUREUS:'Staphylococcus aureus',
  ENTEROCOCCUS:'Enterococcus spp.',
  ENTEROBACTERALES:'Enterobacterales',
  PSEUDOMONAS:'Pseudomonas aeruginosa',
  ACINETOBACTER:'Acinetobacter spp.',
  CAURIS:'Candidozyma (Candida) auris'
};

// Denumirile categoriilor in engleza — DOAR pentru afisare. Eticheta romaneasca din XDR_CAT ramane
// cheia de comparatie (XDR_KEY_CAT, XDR_LAST_RESORT, XDR_ABREV) si nu se atinge.
const XDR_CAT_EN={
  'Aminoglicozide':'Aminoglycosides',
  'Ansamicine (rifampicina)':'Ansamycins (rifampicin)',
  'Cefalosporine anti-MRSA':'Anti-MRSA cephalosporins',
  'Beta-lactamice antistafilococice':'Anti-staphylococcal beta-lactams',
  'Fluorochinolone':'Fluoroquinolones',
  'Inhibitori ai caii folatilor':'Folate pathway inhibitors',
  'Acid fusidic':'Fusidic acid',
  'Glicopeptide':'Glycopeptides',
  'Glicilcicline':'Glycylcyclines',
  'Lincosamide':'Lincosamides',
  'Lipopeptide':'Lipopeptides',
  'Macrolide':'Macrolides',
  'Oxazolidinone':'Oxazolidinones',
  'Fenicoli':'Phenicols',
  'Acizi fosfonici':'Phosphonic acids',
  'Streptogramine':'Streptogramins',
  'Tetracicline':'Tetracyclines',
  'Aminoglicozide (nivel inalt)':'Aminoglycosides (high level)',
  'Carbapeneme':'Carbapenems',
  'Peniciline':'Penicillins',
  'Peniciline antipseudomonale + IBL':'Antipseudomonal penicillins + beta-lactamase inhibitors',
  'Cefalosporine gen. I-II':'Cephalosporins, 1st-2nd gen.',
  'Cefalosporine cu spectru extins (gen. III-IV)':'Extended-spectrum cephalosporins (3rd-4th gen.)',
  'Cefamicine':'Cephamycins',
  'Monobactami':'Monobactams',
  'Peniciline + IBL':'Penicillins + beta-lactamase inhibitors',
  'Polimixine':'Polymyxins',
  'Carbapeneme antipseudomonale':'Antipseudomonal carbapenems',
  'Cefalosporine antipseudomonale':'Antipseudomonal cephalosporins',
  'Fluorochinolone antipseudomonale':'Antipseudomonal fluoroquinolones',
  'Cefalosporine cu spectru extins':'Extended-spectrum cephalosporins'
};
function _xdrCatL(n){return (CFG.lang==='en'&&XDR_CAT_EN[n])||n}

// Identificarea grupului. C. auris se verifica PRIMA: e alerta prin ea insasi, indiferent de
// antibiograma, si nu are tabel de categorii Magiorakos.
function xdrGroup(numeGermen){
  var g=_xdrNorm(numeGermen);
  if(!g)return null;
  if(/auris|candidozyma/.test(g))return 'CAURIS';
  if(/staphylococcus aureus|staph aureus|s aureus|stafilococ auriu|mrsa|mssa/.test(g))return 'SAUREUS';
  if(/enterococcus|enterococ|e faecalis|e faecium/.test(g))return 'ENTEROCOCCUS';
  if(/pseudomonas aeruginosa|p aeruginosa|pseudomonas/.test(g))return 'PSEUDOMONAS';
  if(/acinetobacter|a baumannii/.test(g))return 'ACINETOBACTER';
  // v0.16 - + yersinia, plesiomonas, leclercia: enterobacterale cu rand propriu in tabelul EUCAST de rezistente naturale
  if(/escherichia|e coli|klebsiella|enterobacter|proteus|serratia|citrobacter|morganella|providencia|salmonella|shigella|hafnia|raoultella|pantoea|yersinia|plesiomonas|leclercia|enterobacterale|enterobacteriace/.test(g))return 'ENTEROBACTERALES';
  return null;
}

// 1.2 (verificarea de ansamblu) - % MDR in cazurile IAAM. Numitorul = cazurile cu cel putin un germen care POATE fi MDR (specii cu tabel de categorii
// Magiorakos; regula v13.86, ca in raportul microbiologic si pe pagina XDR); pana acum erau toate cazurile, deci un caz cu C. difficile, cu Candida sau
// fara germen identificat cobora procentul. Un caz marcat MDR intra oricum in numitor. {n = toate cazurile, mdr, elig, out, pct (null fara numitor)}
function iaamCanBeMdr(r){
  if(r.mdr)return true;
  var names=(r.germeni&&r.germeni.length)?r.germeni.map(function(g){return g&&g.name}):[r.organism];
  return names.some(function(n){var g=xdrGroup(n);return !!(g&&XDR_CAT[g])});
}
function iaamMdrStats(list){
  var L=list||[],m=L.filter(function(r){return !!r.mdr}).length,e=L.filter(iaamCanBeMdr).length;
  return {n:L.length,mdr:m,elig:e,out:L.length-e,pct:e>0?m/e*100:null};
}
// fraza numitorului, sub tabelele cu % MDR; cu cazurile ramase in afara
function iaamMdrNote(st,isEN){
  if(!st||!st.n)return '';
  return (isEN?'% MDR = MDR cases out of those with organisms that can be MDR (S. aureus, enterococci, Enterobacterales, P. aeruginosa, Acinetobacter).'
    :'% MDR = cazurile MDR din cele cu germeni care pot fi MDR (S. aureus, enterococi, enterobacterale, P. aeruginosa, Acinetobacter).')+
    (st.out?(isEN?' '+st.out+' '+(st.out===1?'case':'cases')+' with other organisms or none identified '+(st.out===1?'is':'are')+' left out.'
      :' '+roNum(st.out,'cazuri','caz')+' cu alti germeni sau fara germen identificat nu intra in procent.'):'');
}

// Potrivirea antibioticului cu o categorie.
//
// Se compara FARA SPATII. Denumirile din laborator vin rupte de randul tabelului sau lipite de
// separatori — „Ceftriaxon e", „Trimetoprim/Sulfametoxazol", „Piperacilin /Taz" — iar spatiile
// sunt tocmai partea care difera. Fara asta, prima rulare a testului a ratat trei denumiri reale
// luate din tabelele laboratorului.
var _xdrFlat={};
Object.keys(XDR_CAT).forEach(function(g){
  _xdrFlat[g]=XDR_CAT[g].map(function(c){
    return c[1].map(function(a){return a.replace(/ /g,'')});
  });
});
// Prefixul comun a doua siruri. Prinde trunchierile si greselile de tastare de la coada
// („piperacilintaz" vs „piperacilinatazobactam"), acolo unde nici egalitatea, nici includerea
// nu ajuta.
function _xdrPrefixLen(a,b){
  var n=Math.min(a.length,b.length),i=0;
  while(i<n&&a.charCodeAt(i)===b.charCodeAt(i))i++;
  return i;
}
function xdrFindCat(grup,numeAntibiotic){var m=_xdrMatch(grup,numeAntibiotic);return m?m.i:null}
// v0.14 - aceeasi potrivire, dar intoarce si agentul din tabel care s-a potrivit ({i, ag}; ag null pe calea aliasului),
// ca rezistentele naturale sa se poata exclude pe AGENT: „amoxicilina acid clavulanic” contine „amoxicilina”, dar
// la Klebsiella doar ampicilina/amoxicilina e naturala, nu si combinatia cu inhibitor.
function _xdrMatch(grup,numeAntibiotic){
  var tabel=_xdrFlat[grup];
  if(!tabel)return null;
  var a=_xdrNorm(numeAntibiotic).replace(/ /g,'');
  // v13.94 (G-32d) - aliasurile de antibiotice din Configurare se aplica si aici: raportul microbiologic
  // le folosea, motorul XDR nu, desi tabul „Diagnostic" trimitea userul sa le mapeze.
  var _al=(typeof CFG!=='undefined'&&CFG&&CFG.atb_aliases&&typeof _micNorm==='function')?CFG.atb_aliases[_micNorm(numeAntibiotic)]:null;
  // v0.12 - aliasul salvat de dialogul „Denumiri nerecunoscute” e o CHEIE de categorie din raportul microbiologic
  // (MIC_CAT: „carbapeneme”, „fluoroq” ...), nu un nume de antibiotic. Citit ca nume, nu se potrivea cu niciun agent,
  // deci antibioticul mapat de user iesea tot necunoscut pentru motorul XDR. Acum: „ignora” = nu e antibiotic; altfel
  // categoria Magiorakos e cea ale carei antibiotice se potrivesc cu expresia categoriei MIC — doar daca e una
  // singura (o categorie MIC care acopera doua categorii Magiorakos nu spune in care cade, deci ramane numele brut).
  if(_al==='_ignora')return null;
  if(_al&&typeof MIC_CAT!=='undefined'){
    var _mc=MIC_CAT.find(function(x){return x.k===_al});
    if(_mc){
      var _hits=[];
      XDR_CAT[grup].forEach(function(c,ci){if(c[1].some(function(ag){return _mc.re.test(_micNorm(ag))}))_hits.push(ci)});
      if(_hits.length===1)return {i:_hits[0],ag:null};
    }
  }
  if(!a)return null;

  // Pasul 1 — egalitate sau includere. Castiga potrivirea CEA MAI LUNGA, altfel
  // „ampicilinasulbactam" ar fi luat drept „ampicilina" simpla si ar cadea in alta categorie.
  // Codurile scurte (<=4 caractere) se potrivesc doar exact, ca „cef" sa nu prinda „cefepima".
  var idx=null,lung=-1,i,j,agent,agBest=null;
  for(i=0;i<tabel.length;i++){
    for(j=0;j<tabel[i].length;j++){
      agent=tabel[i][j];
      var ok=agent.length<=4?(a===agent):(a===agent||a.indexOf(agent)>=0);
      if(ok&&agent.length>lung){lung=agent.length;idx=i;agBest=agent}
    }
  }
  if(idx!==null)return {i:idx,ag:agBest};

  // Pasul 2 — abia daca nimic nu s-a potrivit exact, prefix comun de cel putin 9 caractere.
  // Ordinea conteaza: daca s-ar incerca prefixul de la inceput, „Ampicilina" ar prinde si
  // „ampicilinasulbactam", cu acelasi scor, si ar cadea in categoria gresita.
  var maxPref=8;
  for(i=0;i<tabel.length;i++){
    for(j=0;j<tabel[i].length;j++){
      agent=tabel[i][j];
      if(agent.length<9)continue;
      var p=_xdrPrefixLen(a,agent);
      if(p>maxPref){maxPref=p;idx=i;agBest=agent}
    }
  }
  return idx===null?null:{i:idx,ag:agBest};
}

// ═══ REZISTENTE NATURALE (intrinseci) ═══
// v0.14 - decizia userului (01.10.2026), la analiza Reg. (UE) 2026/2097 (anexa II, 4.1.2 trimite la Magiorakos 2012):
// agentii la care specia e rezistenta in mod natural NU se numara la MDR / XDR / PDR. Magiorakos 2012 (notele tabelelor)
// cere explicit sa nu fie folositi la incadrare; altfel orice Klebsiella „rezistenta la ampicilina” ar avea gratis o
// categorie nesensibila, iar un Proteus n-ar putea fi niciodata XDR confirmat, pentru ca polimixinele sunt categorie-cheie.
// O categorie in care TOTI agentii sunt naturali pentru specie iese cu totul: nu se numara la total, nu e cheie si nu e
// ultima linie (ex.: polimixinele la Proteus, Morganella, Providencia, Serratia).
//
// SURSA: EUCAST „Expected Resistant Phenotypes” v1.2 (ianuarie 2023), tabelele 1, 2 si 4 — verificat rand cu rand pe
// document la 02.10.2026 (PDF adus de user; copie in Drive, EU_IPC_Manager/Resurse). Din fiecare rand intra doar agentii
// care exista in tabelele Magiorakos ale grupului (XDR_CAT): nitrofurantoina, acidul fusidic sau cefalosporinele la
// enterococi nu sunt categorii aici, deci nu au ce exclude. Exceptia e TICARCILINA simpla (0.19, ca in CPIAAM 14.1): nu e
// agent Magiorakos, dar un rezultat de laborator la „ticarcilina” se potriveste prin prefix cu ticarcilina-clavulanat
// (penicilinele antipseudomonale + IBL) si ar conta ca rezistenta dobandita, desi la 1.1, 1.4, 1.7, 1.8, 1.17 si 1.19
// e fenotip asteptat; de aceea verificarea rezistentei naturale se face pe denumire INAINTE de potrivirea pe categorie,
// iar ticarcilina-clavulanat ramane. Diferente fata de tabelul reconstituit din 0.14, toate dupa document:
//   - tigeciclina NU e fenotip asteptat la nicio enterobacterala (coloana goala in tabelul 1): scoasa de la Morganella,
//     Proteus si Providencia;
//   - Hafnia alvei: ampicilina, amoxicilina-acid clavulanic si polimixinele (nu cefazolina si cefoxitina);
//   - Morganella: + ampicilina-sulbactam, fara cefuroxima; Providencia rettgeri si stuartii: + ampicilina-sulbactam;
//     P. stuartii fara aminoglicozide (nu sunt in tabel); Serratia marcescens: + cefoxitina;
//     E. gallinarum / casseliflavus: + quinupristina-dalfopristina;
//   - randuri noi: Citrobacter amalonaticus (si sedlakii, farmeri, rodentium), C. murliniae, Escherichia hermannii,
//     Leclercia adecarboxylata (fosfomicina), Plesiomonas shigelloides, Yersinia enterocolitica si pseudotuberculosis,
//     Acinetobacter baumannii / pittii / nosocomialis (tabelul 2: cefotaxim, ceftriaxona, trimetoprim, tetraciclina si
//     doxiciclina — nu minociclina; ampicilina-sulbactam NU, nota 1), macrolidele la E. faecalis, E. faecium,
//     E. gallinarum si E. casseliflavus (tabelul 4).
// Ramas in afara, cu motiv: rezistenta de NIVEL SCAZUT la aminoglicozide a enterococilor (nota 1, tabelul 4) — categoria
// Magiorakos e gentamicina de nivel inalt, care nu e asteptata; P. aeruginosa (tabelul 2) — agentii asteptati rezistenti
// (ertapenem, cefotaxim, tetracicline, trimetoprim ...) nu sunt in tabelul Magiorakos al speciei. Aeromonas nu e grup XDR.
// Un agent lipsa aici = o rezistenta naturala numarata ca dobandita (MDR in plus); un agent pus gresit aici = o
// rezistenta reala ignorata. La o versiune noua a documentului EUCAST, tabelul se reverifica pe ea, nu din memorie.
//
// Agentii se dau ca DENUMIRI din XDR_CAT (si codurile EUCAST/CLSI din XDR_ABREV), sau ca o categorie intreaga ({cat}).
// Se compara cu agentul din tabel potrivit si cu denumirea laboratorului (trimetoprimul singur se potriveste, prin
// prefix, cu cotrimoxazolul din tabel, dar doar el e fenotip asteptat la Acinetobacter).
const XDR_INTRINSIC_AG={
  AMP:{cat:'Peniciline'},                                       // ampicilina, amoxicilina (+ AMP, AMX, PEN)
  TIC:{ag:['ticarcilina','ticarcillin','tic']},                  // doar simpla; ticarcilina-clavulanat NU (0.19)
  AMC:{ag:['amoxicilina acid clavulanic','amoxicillin clavulanate'].concat(_xdrSin('J01CR02'))},   // + Augmentin, Amoxiclav, AMC ... (0.21)
  SAM:{ag:['ampicilina sulbactam','ampicillin sulbactam'].concat(_xdrSin('J01CR01'))},
  CZO:{ag:['cefazolina','cefazolin','cefalotina','cephalothin','cefalexina','cephalexin','cefadroxil','czo','cfz','lex','cef']},
  CXM:{ag:['cefuroxim','cefuroxima','cefuroxime','cxm']},
  FOX:{cat:'Cefamicine'},                                       // cefoxitina, cefotetan
  TET:{cat:'Tetracicline'},
  COL:{cat:'Polimixine'},
  FOS:{cat:'Acizi fosfonici'},
  CTX:{ag:['cefotaxim','cefotaxima','cefotaxime','ceftriaxona','ceftriaxone','ctx','cro']},
  TMP:{ag:['trimetoprim','trimethoprim','tmp']},
  TETD:{ag:['tetraciclina','tetracycline','doxiciclina','doxycycline','tet','dox']},   // minociclina NU
  MAC:{cat:'Macrolide'},
  QD:{cat:'Streptogramine'},                                    // quinupristina-dalfopristina
  VAN:{ag:['vancomicina','vancomycin','van']}                   // teicoplanina NU
};
// Ordinea conteaza: castiga primul rand potrivit (K. aerogenes inaintea lui Klebsiella). Al cincilea element e numarul
// randului din tabelul EUCAST (0.19): intra in eticheta `intrinsec` a rezultatului si in tabelul de referinta de pe pagina
// XDR, ca regula sa se poata verifica pe document — NU in coloana de specie din registru sau din documentele catre DSP.
const XDR_INTRINSIC=[
  ['ENTEROBACTERALES',/klebsiella aerogenes|enterobacter aerogenes/,'Klebsiella aerogenes',['AMP','AMC','SAM','CZO','FOX'],'1.6'],
  ['ENTEROBACTERALES',/\bklebsiella\b|\braoultella\b/,'Klebsiella / Raoultella',['AMP','TIC'],'1.7, 1.8, 1.17'],
  ['ENTEROBACTERALES',/citrobacter (koseri|diversus|amalonaticus|sedlakii|farmeri|rodentium)/,'Citrobacter koseri / amalonaticus',['AMP','TIC'],'1.1'],
  ['ENTEROBACTERALES',/citrobacter (freundii|braakii|murliniae|werkmanii|youngae)/,'Citrobacter freundii complex',['AMP','AMC','SAM','CZO','FOX'],'1.2'],
  // \b: „enterobacterales” / „enterobacteriaceae” (denumiri generice) nu au granita de cuvant dupa „enterobacter”
  ['ENTEROBACTERALES',/\benterobacter\b(?! sakazakii)/,'Enterobacter cloacae complex',['AMP','AMC','SAM','CZO','FOX'],'1.3'],
  ['ENTEROBACTERALES',/escherichia hermannii/,'Escherichia hermannii',['AMP','TIC'],'1.4'],
  ['ENTEROBACTERALES',/\bhafnia\b/,'Hafnia alvei',['AMP','AMC','COL'],'1.5'],
  ['ENTEROBACTERALES',/leclercia/,'Leclercia adecarboxylata',['FOS'],'1.9'],
  ['ENTEROBACTERALES',/\bmorganella\b/,'Morganella morganii',['AMP','AMC','SAM','CZO','TET','COL'],'1.10'],
  ['ENTEROBACTERALES',/plesiomonas/,'Plesiomonas shigelloides',['AMP','AMC','SAM'],'1.11'],
  ['ENTEROBACTERALES',/proteus mirabilis/,'Proteus mirabilis',['TET','COL'],'1.12'],
  ['ENTEROBACTERALES',/proteus (vulgaris|penneri)/,'Proteus vulgaris / penneri',['AMP','CZO','CXM','TET','COL'],'1.13, 1.14'],
  ['ENTEROBACTERALES',/providencia (rettgeri|stuartii)/,'Providencia rettgeri / stuartii',['AMP','AMC','SAM','CZO','TET','COL'],'1.15, 1.16'],
  ['ENTEROBACTERALES',/serratia marcescens/,'Serratia marcescens',['AMP','AMC','SAM','CZO','FOX','CXM','COL'],'1.18'],
  ['ENTEROBACTERALES',/yersinia enterocolitica/,'Yersinia enterocolitica',['AMP','AMC','SAM','TIC','CZO','FOX'],'1.19'],
  ['ENTEROBACTERALES',/yersinia pseudotuberculosis/,'Yersinia pseudotuberculosis',['COL'],'1.20'],
  ['ACINETOBACTER',/acinetobacter (baumannii|pittii|nosocomialis)|\ba baumannii\b/,'Acinetobacter baumannii / pittii / nosocomialis',['CTX','TMP','TETD'],'2.1'],
  ['ENTEROCOCCUS',/enterococcus faecalis|\be faecalis/,'Enterococcus faecalis',['QD','MAC'],'4.7'],
  ['ENTEROCOCCUS',/enterococcus (gallinarum|casseliflavus)/,'Enterococcus gallinarum / casseliflavus',['VAN','QD','MAC'],'4.8'],
  ['ENTEROCOCCUS',/enterococcus faecium|\be faecium/,'Enterococcus faecium',['MAC'],'4.9']
];
// ═══ AGENTII NOI (dupa Magiorakos 2012) ═══
// v0.14 - ceftazidim-avibactam, meropenem-vaborbactam, imipenem-relebactam, ceftolozan-tazobactam, cefiderocol,
// aztreonam-avibactam, sulbactam-durlobactam nu sunt in tabelele Magiorakos. Inainte cadeau, prin includere, in categoria
// componentei vechi („ceftazidimavibactam” contine „ceftazidim”): un S la ceftazidim-avibactam facea categoria
// cefalosporinelor „sensibila” daca nu se testase si ceftazidima, deci un XDR putea iesi non-XDR. Acum nu se numara la
// MDR/XDR, dar conteaza la PDR, cum cere Reg. (UE) 2026/2097 (4.1.2): „un izolat este definit ca nefiind RPM în cazul în
// care este „sensibil, regim de dozare standard” (S) la cel puțin unul dintre agenții antimicrobieni testați”.
const XDR_NOI_RE=/avibactam|vaborbactam|relebactam|ceftolozan|cefiderocol|durlobactam/;
const XDR_NOI_COD=['cza','czt','mev','imr','fdc','sud'];
function _xdrAgentNou(nume){
  var a=_xdrNorm(nume).replace(/ /g,'');
  if(!a)return false;
  if(XDR_NOI_RE.test(a)||XDR_NOI_COD.indexOf(a)>=0)return true;
  // aliasul din „Denumiri nerecunoscute” (cheie MIC_CAT, v0.12)
  var al=(typeof CFG!=='undefined'&&CFG&&CFG.atb_aliases&&typeof _micNorm==='function')?CFG.atb_aliases[_micNorm(nume)]:null;
  return al==='bl_nou'||al==='cefiderocol';
}
var _xdrIntrCache={};
// {specie, set:{agent_fara_spatii:true}} pentru specia izolatului, sau null.
function _xdrIntrinsic(grup,organism){
  var o=_xdrNorm(organism);
  if(!o||!XDR_CAT[grup])return null;
  for(var k=0;k<XDR_INTRINSIC.length;k++){
    var rd=XDR_INTRINSIC[k];
    if(rd[0]!==grup||!rd[1].test(o))continue;
    if(_xdrIntrCache[k])return _xdrIntrCache[k];
    var set={};
    rd[3].forEach(function(cod){
      var d=XDR_INTRINSIC_AG[cod];
      if(d.cat){
        XDR_CAT[grup].forEach(function(c,ci){if(c[0]===d.cat)_xdrFlat[grup][ci].forEach(function(a){set[a]=true})});
      }else d.ag.forEach(function(a){set[_xdrNorm(a).replace(/ /g,'')]=true});
    });
    return (_xdrIntrCache[k]={specie:rd[2]+' ('+rd[4]+')',set:set});
  }
  return null;
}

// ═══ CLASIFICAREA ═══
// MDR = nesensibil la >=1 agent din >=3 categorii
// XDR = nesensibil la >=1 agent din TOATE categoriile testate, cu exceptia a cel mult 2
// PDR = nesensibil la TOTI agentii din TOATE categoriile testate
//
// `poateConfirma` = lotul de import inregistreaza si rezultatele sensibile. Cand e fals, XDR si
// PDR se retrogradeaza la „Posibil XDR" — vezi nota din capul fisierului. MDR nu se atinge.
// `organism` (v0.14) = denumirea germenului, pentru rezistentele naturale (XDR_INTRINSIC); fara ea nu se exclude nimic.
function xdrClassify(grup,rezultate,poateConfirma,organism){
  var tabel=XDR_CAT[grup];
  if(!tabel)return null;

  var stare=tabel.map(function(){return {testate:0,nonSensibile:0,nonSensibileRI:0,agenti:[]}});
  var iNS=amrICounts();   // 1.0 G3-c: o data pe izolat
  var nepotrivite=[];
  // v0.14 - rezistentele naturale: agentii se scot din numaratoare, categoriile integral naturale ies din tabel
  var nat=_xdrIntrinsic(grup,organism);
  var catNA=tabel.map(function(c,k){return !!nat&&_xdrFlat[grup][k].every(function(a){return nat.set[a]})});
  var naturale=[],noi=[];

  (rezultate||[]).forEach(function(r){
    var sir=(r.sir==='R'||r.sir==='I'||r.sir==='S')?r.sir:xdrSIR(r.sir);
    if(!sir)return;
    if(_xdrAgentNou(r.antibiotic)){noi.push({ab:r.antibiotic,sir:sir});return}   // v0.14 - vezi XDR_NOI_RE
    // 0.19 - rezistenta naturala pe DENUMIRE, inaintea potrivirii pe categorie: ticarcilina simpla nu e agent Magiorakos
    // si s-ar potrivi prin prefix cu ticarcilina-clavulanat (vezi nota de la XDR_INTRINSIC); codul „TIC” n-ar fi potrivit deloc.
    if(nat&&nat.set[_xdrNorm(r.antibiotic).replace(/ /g,'')]){naturale.push({ab:r.antibiotic,sir:sir});return}
    var m=_xdrMatch(grup,r.antibiotic);
    if(!m){if(r.antibiotic)nepotrivite.push(r.antibiotic);return}
    var idx=m.i;
    if(nat&&((m.ag&&nat.set[m.ag])||catNA[idx])){naturale.push({ab:r.antibiotic,sir:sir});return}
    stare[idx].testate++;
    stare[idx].agenti.push({ab:r.antibiotic,sir:sir});
    if(xdrNesensibil(sir,iNS))stare[idx].nonSensibile++;   // MDR / XDR: regula aplicatiei (R; R sau I cu CLSI / profil)
    if(xdrNesensibilRI(sir))stare[idx].nonSensibileRI++;   // clasa PDR: R sau I (regulamentul)
  });

  var testate=stare.filter(function(c){return c.testate>0});
  var nrTestate=testate.length,nrTotal=tabel.length-catNA.filter(Boolean).length;
  var catNonSensibile=testate.filter(function(c){return c.nonSensibile>0}).length;
  var catSensibile=testate.filter(function(c){return c.nonSensibile===0}).length;
  var catIntegral=testate.filter(function(c){return c.nonSensibileRI===c.testate}).length;   // 1.0 G3-c: PDR pe R sau I (D-I2)
  var acoperire=nrTotal?nrTestate/nrTotal:0;

  var cheie=XDR_KEY_CAT[grup]||[];
  var cheieLipsa=cheie.filter(function(nume){
    var i=-1;
    for(var k=0;k<tabel.length;k++)if(tabel[k][0]===nume){i=k;break}
    if(i>=0&&catNA[i])return false;   // v0.14 - categorie integral naturala pentru specie: nu se cere
    return i===-1||stare[i].testate===0;
  });
  // v0.18 - pragul de confirmare a XDR RAMANE acoperire >= 70 % + categoriile-cheie (citirea „all or nearly all” din
  // Magiorakos), in ambele editii. S-a cantarit varianta „XDR confirmat doar daca (categorii testate si complet
  // sensibile) + (categorii netestate) <= 2” (decizia din 05.10.2026, dev-tools/VERIFICARE_SEMNALARE_RO_2026-10-05.md):
  // MASURAT, la Enterobacterales ar cere 15 din cele 16 categorii testate pe fiecare izolat; niciun laborator nu le
  // testeaza, deci nu s-ar mai confirma niciun XDR si nu s-ar mai raporta niciunul. O poarta care nu confirma niciodata
  // nimic nu exista. Forma cinstita e cea a aplicatiei: langa fiecare XDR/PDR se arata cate categorii au fost testate
  // (nrTestate/nrTotal, cheieLipsa), cum langa procentul MDR se scrie cate tulpini au ramas in afara. Nu redeschide.
  var acoperireOK=acoperire>=0.7&&cheieLipsa.length===0;
  // v0.14 - un S la un agent nou (in afara categoriilor) exclude PDR-ul (Reg. (UE) 2026/2097, „nefiind RPM”)
  var noiS=noi.some(function(x){return x.sir==='S'});
  var toateNonSensibile=nrTestate>0&&catIntegral===nrTestate&&!noiS;
  var profilXDR=catSensibile<=2&&catNonSensibile>=3;

  // Rezistenta la o categorie de ultima linie — singurul criteriu care mai separa ceva pe un lot
  // care inregistreaza doar rezistentele.
  var ultimaLinie=(XDR_LAST_RESORT[grup]||[]).some(function(nume){
    for(var k=0;k<tabel.length;k++)if(tabel[k][0]===nume)return stare[k].nonSensibile>0;
    return false;
  });

  // v0.14 - Reg. (UE) 2026/2097, anexa II, 4.1.2 (rezistenta panmedicamentoasa, RPM = PDR):
  //   „un izolat este definit ca fiind RPM confirmat în cazul în care este „rezistent” (R) sau „sensibil, expunere
  //    crescută” (I) la toți agenții din toate categoriile de antimicrobiene, confirmat printr-un test de referință [...]”
  //   „un izolat este definit ca fiind RPM posibil în cazul în care este fie „rezistent” (R), fie „sensibil, expunere
  //    crescută” (I) la toți agenții antimicrobieni testați în laborator;”
  //   „un izolat este definit ca nefiind RPM în cazul în care este „sensibil, regim de dozare standard” (S) la cel puțin
  //    unul dintre agenții antimicrobieni testați.”
  // Regulamentul socoteste deci „I” impreuna cu „R” la PDR; MDR si XDR nu le defineste (1.0 G3-c: xdrNesensibil urmeaza regula aplicatiei,
  // clasa PDR si marcajul pdrUE2028 raman pe R sau I, prin nonSensibileRI / catIntegral si _toateRI).
  // Decizia userului (06.10.2026, R1 / 0.19; inlocuieste decizia din 01.10.2026, care avea clasa proprie `PDR_posibil`):
  // regula PDR ramane cea de acum pana la aplicarea regulamentului (1 iulie 2028), iar izolatele care DUPA regulament ar
  // fi „PDR posibil” se SEMNALEAZA (marcaj in tabele + caseta pe pagina XDR, ca in CPIAAM 14.3), fara clasa in defalcare.
  // Trei nume, aceleasi in ambele editii, fiecare cu criteriul lui (xdrPdrNames; in caseta si in raport, prima mentiune
  // e urmata de criteriu):
  //   - clasa `PDR`, raportabila: „suspiciune PDR” / „suspected PDR” = nesensibil la tot ce s-a testat, cu >= 90 % din
  //     categoriile Magiorakos testate, inclusiv cele-cheie; in romana e termenul adresei DSP, neschimbat;
  //   - marcajul `pdrUE2028`: „posibil PDR” / „possible PDR” = R sau „I” la TOATE antibioticele testate, oricate ar fi,
  //     inclusiv cele fara categorie Magiorakos (definitia regulamentului, mai sus); doar pe loturile cu S/I/R complet si
  //     cand clasa nu e deja PDR; nu se raporteaza singur, cere antibiograma extinsa. Termenul e al lui Magiorakos 2012
  //     (Clin Microbiol Infect 18:268-281, p. 278-279; PDF in Resurse), verbatim:
  //     „In cases of incomplete testing, bacterial isolates can only be characterized as ‘possible XDR’ or ‘possible PDR’
  //      and these results cannot be compared with other ‘possible XDR’,’possible PDR’ or confirmed XDR and PDR obtained
  //      from other studies.” [...] „‘Possible XDR’ and ‘possible PDR’, however, should still be regarded as markers of
  //      extensive resistance and their use should be encouraged despite limitations in their interpretation.”
  //     Si p. 277-278: „In contrast to MDR and XDR, however, it is necessary to test every antimicrobial agent listed for
  //      the respective organism or organism group in Tables 1–5 in order to conclusively characterize a bacterial
  //      isolate as PDR.”
  //   - bifa `pdr_confirmat` din registrul de alerte: „PDR confirmat de laboratorul de referinta” / „PDR confirmed by the
  //     reference laboratory” — motorul nu o deduce niciodata.
  // Un XDR confirmat care e R/I la tot ce s-a testat ramane XDR (alerta neschimbata), cu marcajul in rezultat.
  // Pe loturile „doar R” nu se aplica: acolo totul pare R, pentru ca S-urile lipsesc din fisier.
  var clasa='Nespecificat',avertisment=null;

  if(nrTestate===0){
    clasa='fara_abg';
  }else if(!poateConfirma){
    // Lot care inregistreaza doar rezistentele. Numarul de categorii SENSIBILE nu inseamna nimic
    // aici (e mereu zero), deci nu se poate folosi. Ce ramane valid e numarul de categorii
    // REZISTENTE, care e o limita inferioara adevarata: MDR se poate afirma, XDR si PDR nu.
    if(catNonSensibile>=3&&ultimaLinie){clasa='posibil_XDR';avertisment='mod_doar_R'}
    else if(catNonSensibile>=3)clasa='MDR';
    else clasa='non_MDR';
  }else if(toateNonSensibile&&acoperire>=0.9&&cheieLipsa.length===0){
    clasa='PDR';
  }else if(profilXDR&&acoperireOK){
    clasa='XDR';
    if(acoperire<0.9){
      avertisment='confirmat_partial';
    }
  }else if(profilXDR&&(ultimaLinie||catSensibile===0)){
    // Profil compatibil cu XDR, dar antibiograma nu permite confirmarea.
    // NU se raporteaza la DSP — se cere antibiograma extinsa.
    // 0.19 (R1, din CPIAAM 14.1, 4B.14) - „posibil XDR” cere un semn real: rezistenta la o categorie de ULTIMA LINIE
    // (acelasi criteriu ca pe loturile „doar R”) sau nicio categorie testata sensibila. Pe un panel mic, „sensibil in cel
    // mult 2 categorii” e atins si de un ESBL banal (R la C3G, aminoglicozide, chinolone; S la meropenem si pip-tazo),
    // care iesea „posibil XDR” si cerea antibiograma extinsa fara motiv. Acum ramane MDR. Pragul de confirmare
    // (acoperire >= 70 % + categoriile-cheie) nu s-a schimbat — vezi nota de la `acoperireOK`.
    clasa='posibil_XDR';
    avertisment='acoperire';
  }else if(catNonSensibile>=3){
    clasa='MDR';
  }else{
    clasa='non_MDR';
  }

  // v0.12 - Magiorakos 2012, nota la tabelul pentru S. aureus: „MRSA is always considered MDR by
  // virtue of being an MRSA." Un MRSA cu rezistenta doar la oxacilina/cefoxitina iesea non-MDR.
  // Nu schimba XDR/PDR si nu produce alerte DSP (MDR nu se raporteaza), doar clasa si procentul MDR.
  var esteMRSA=false;
  if(grup==='SAUREUS')for(var km=0;km<tabel.length;km++)if(tabel[km][0]==='Beta-lactamice antistafilococice'){esteMRSA=stare[km].nonSensibile>0;break}
  if(esteMRSA&&clasa==='non_MDR')clasa='MDR';

  // 0.19 (R1) - numele campurilor sunt cele ale motorului RO (CPIAAM 14.1+): intrinsec, excluseIntrinsec, esteMRSA, ca
  // testele comune (dev-tools/test_xdr_engine.js) sa ruleze pe ambele. Aliasurile EU din 0.14 (specieNaturala = intrinsec,
  // naturale ~ excluseIntrinsec, pdrPosibil = pdrUE2028) raman TRANZITORIU; fiecare valoare se calculeaza o singura data, aici, iar aliasul
  // primeste aceeasi referinta — egalitatea e verificata de test (sectiunea „Editia EU”). `naturale` tine si S/I/R-ul
  // rezultatului exclus (nu doar numele), de aceea e lista de obiecte; `excluseIntrinsec` da numele, ca in RO.
  var intrinsec=nat?nat.specie:null;
  var excluseIntrinsec=naturale.map(function(x){return x.ab});
  // marcajul „posibil PDR” (decizia de mai sus): TOATE rezultatele testate, nu doar cele cu categorie Magiorakos
  var _toateRI=(rezultate||[]).map(function(r){return (r.sir==='R'||r.sir==='I'||r.sir==='S')?r.sir:xdrSIR(r.sir)}).filter(Boolean);
  var pdrUE2028=!!poateConfirma&&_toateRI.length>0&&_toateRI.every(function(s){return s==='R'||s==='I'})&&clasa!=='PDR';
  return {clasa:clasa,avertisment:avertisment,cheieLipsa:cheieLipsa,poateConfirma:!!poateConfirma,
    intrinsec:intrinsec,excluseIntrinsec:excluseIntrinsec,pdrUE2028:pdrUE2028,
    esteMDR:catNonSensibile>=3||esteMRSA,esteMRSA:esteMRSA,ultimaLinie:ultimaLinie,pdrPosibil:pdrUE2028,
    nrTestate:nrTestate,nrTotal:nrTotal,catNonSensibile:catNonSensibile,catSensibile:catSensibile,iNesensibil:iNS,
    catIntegralNonSensibile:catIntegral,acoperire:acoperire,stare:stare,nepotrivite:nepotrivite,
    naturale:naturale,specieNaturala:intrinsec,noi:noi,
    catNaturale:tabel.filter(function(c,k){return catNA[k]}).map(function(c){return c[0]})};
}

// Eticheta afisata pentru fiecare clasa. Clasa e un COD intern (`posibil_XDR`), nu un text —
// altfel n-ar putea fi tradusa si nici filtrata fara sa se compare siruri romanesti.
function xdrClassLabel(c){
  var isEN=CFG.lang==='en';
  // 0.19 - clasa raportabila e „suspiciune PDR” / „suspected PDR” in ambele editii (decizia din 06.10.2026, vezi xdrClassify);
  // „possible PDR” e marcajul regulamentului (xdrPdrNames), nu o clasa
  var m={PDR:isEN?'suspected PDR':'suspiciune PDR',
    XDR:'XDR',posibil_XDR:isEN?'possible XDR':'posibil XDR',
    MDR:'MDR',non_MDR:isEN?'non-MDR':'non-MDR',fara_abg:isEN?'no usable AST':'fara antibiograma',
    CAURIS:'C. auris',Nespecificat:'—'};
  return m[c]||c;
}
// v0.14 - eticheta unei alerte din registru: „PDR confirmat” doar cand laboratorul de referinta a confirmat (bifa din
// registru), cum cere Reg. (UE) 2026/2097 — motorul nu poate confirma singur un PDR.
function _xdrAlertLabel(r){
  if(r&&r.clasa==='PDR'&&r.pdr_confirmat)return xdrPdrNames(CFG.lang==='en').conf.et;
  return xdrClassLabel(r?r.clasa:'');
}
// 0.19 (R1, decizia 2) - cele trei trepte PDR, cu numele si criteriul fiecareia; in caseta de pe pagina XDR si in raportul
// microbiologic prima mentiune a fiecarui nume e urmata de criteriu, in paranteza. Aceleasi nume in ambele editii.
// 0.22 (R4, punctul 6) - autoritatea la care se raporteaza vine din profilul de tara (cpv('authorities.publicHealthDir')): in editia
// RO „DSP”, deci textul ramane cel de pana acum; in editia EU, si in romana, „autoritatea de sanatate publica”, nu DSP.
function xdrPdrNames(isEN){
  return isEN?{
    susp:{et:'suspected PDR',crit:'non-susceptible to everything tested, with at least 90 % of the Magiorakos categories tested, key categories included; reported to '+cpv('authorities.publicHealthDir')},
    pos:{et:'possible PDR',crit:'R or “I” to every antibiotic tested, however many — Regulation (EU) 2026/2097, Annex II 4.1.2, from 1 July 2028; an extended antibiogram is requested, not reported by itself'},
    conf:{et:'PDR confirmed by the reference laboratory',crit:'the tick in the alert register, after the reference laboratory’s answer'}
  }:{
    susp:{et:'suspiciune PDR',crit:'nesensibil la tot ce s-a testat, cu cel putin 90 % din categoriile Magiorakos testate, inclusiv cele-cheie; se raporteaza la '+cpv('authorities.publicHealthDir')},
    pos:{et:'posibil PDR',crit:'R sau „I” la toate antibioticele testate, oricate ar fi — Reg. (UE) 2026/2097, Anexa II 4.1.2, de la 1 iulie 2028; se cere antibiograma extinsa, nu se raporteaza singur'},
    conf:{et:'PDR confirmat de laboratorul de referinta',crit:'bifa din registrul de alerte, dupa raspunsul laboratorului de referinta'}
  };
}
function xdrClassCls(c){
  return {PDR:'bdg-r',XDR:'bdg-r',CAURIS:'bdg-r',posibil_XDR:'bdg-a',MDR:'bdg-b'}[c]||'bdg-g';
}
function xdrWarnText(cod,cl){
  var isEN=CFG.lang==='en';
  if(cod==='confirmat_partial')return isEN
    ?'Confirmed XDR on '+cl.nrTestate+'/'+cl.nrTotal+' categories tested (all key categories present). Check the full antibiogram with the laboratory.'
    :'Confirmat XDR pe '+cl.nrTestate+'/'+cl.nrTotal+' categorii testate (toate categoriile-cheie sunt prezente). Verifica antibiograma completa la laborator.';
  if(cod==='acoperire')return isEN
    ?'The antibiogram does not allow XDR to be confirmed: '+cl.nrTestate+'/'+cl.nrTotal+' categories tested'+
      (cl.cheieLipsa.length?', key categories missing: '+cl.cheieLipsa.map(_xdrCatL).join(', '):'')+'. Request an extended antibiogram before reporting.'
    :'Antibiograma nu permite confirmarea XDR: '+cl.nrTestate+'/'+cl.nrTotal+' categorii testate'+
      (cl.cheieLipsa.length?', lipsesc categoriile-cheie: '+cl.cheieLipsa.join(', '):'')+'. Solicita antibiograma extinsa la laborator inainte de raportare.';
  if(cod==='mod_doar_R')return isEN
    ?'Non-susceptible in '+cl.catNonSensibile+' categories, including one of last resort — so this isolate is at least MDR and is a candidate for XDR. It cannot be confirmed: the import batch records only resistances, so a susceptible result cannot be told apart from an untested one. Ask the laboratory for the export with full S/I/R results.'
    :'Nesensibil in '+cl.catNonSensibile+' categorii, dintre care una de ultima linie — deci izolatul e cel putin MDR si e candidat de XDR. Confirmarea nu se poate face: lotul de import contine doar rezistentele, deci un rezultat sensibil nu se poate deosebi de unul netestat. Cere laboratorului exportul cu rezultate S/I/R complete.';
  return '';
}

// 0.35 (B6) - regula „XDR confirmat si suspiciunea de PDR se raporteaza la un singur caz” (adresa DSP din capul fisierului) e o cheie
// de profil: methods.xdrReportSingleCase, implicit true in ambele editii (country/*.js). Cu false (doar printr-un profil de tara, editia
// EU), XDR si suspiciunea de PDR raman in registru, dar nu sunt „de raportat”: se raporteaza ca focar, ca MDR; C. auris ramane raportabil
// mereu (decizia D6). Textele leaga regula de profil (0.41 P6: mereu; textele fostei editii RO au iesit odata cu _xdrPfOn).
function xdrSingleCase(){return methodOf('xdrReportSingleCase')!==false}   // 0.40 M1: prin methodOf
function _xdrPf(isEN){return isEN?', as required by the country profile':', conform profilului de tara'}
// Legenda, coloana „unde”, la XDR si la suspiciunea de PDR, in editia cu profil (fara profil, textul ramane cel din v14.0, la locul lui).
function _xdrUndeSingle(isEN){
  if(!xdrSingleCase())return isEN?'Not on a single case (country profile): reported as an outbreak, from the Outbreaks module.':'Nu la un singur caz (profilul de tara): se raporteaza ca focar, din modulul Focare.';
  var a=cpv('authorities.publicHealthDir');
  return isEN?'To '+a+', immediately, on a single case, as required by the country profile.':'La '+a+', imediat, la un singur caz, conform profilului de tara.';
}

// Fraza „Ce face pagina” in editia cu profil: autoritatea din profil, regula „la un singur caz” legata de profil.
function _xdrIntroPf(isEN){
  var a=esc(cpv('authorities.publicHealthDir')),one=xdrSingleCase(),
      pdr=' (with at least 90 % of the categories tested, key categories included)';
  if(isEN)return '<strong>What this page does:</strong> it applies the Magiorakos (ECDC/CDC 2012) definition to the isolates already imported into the laboratory module, and singles out the cases that must be reported to '+a+' — '+
    (one?'<strong>confirmed XDR</strong>, <strong>suspected PDR</strong>'+pdr+' and <strong>every Candidozyma (Candida) auris</strong>, one case being enough, HAI or not, as required by the country profile. MDR alone is not reported here; it is reported as an outbreak, from the Outbreaks module.'
        :'<strong>every Candidozyma (Candida) auris</strong>, one case being enough, HAI or not. <strong>Confirmed XDR</strong> and <strong>suspected PDR</strong>'+pdr+' are listed too, but the country profile does not require reporting a single case: like MDR, they are reported as an outbreak, from the Outbreaks module.');
  return '<strong>Ce face pagina:</strong> aplica definitia Magiorakos (ECDC/CDC 2012) peste izolatele deja importate in modulul de laborator si scoate cazurile care trebuie raportate la '+a+' — '+
    (one?'<strong>XDR confirmat</strong>, <strong>suspiciune PDR</strong> si <strong>orice Candidozyma (Candida) auris</strong>, la un singur caz, IAAM sau non-IAAM, conform profilului de tara. MDR NU se raporteaza la '+a+' — nici individual, nici pe total. Se raporteaza doar FOCARUL, cand exista cel putin doua cazuri IAAM cu legatura epidemiologica, si asta din modulul Focare.'
        :'<strong>orice Candidozyma (Candida) auris</strong>, la un singur caz, IAAM sau non-IAAM. <strong>XDR confirmat</strong> si <strong>suspiciunea de PDR</strong> apar si ele, dar profilul de tara nu cere raportarea la un singur caz: ca MDR, se raporteaza doar FOCARUL, cand exista cel putin doua cazuri IAAM cu legatura epidemiologica, din modulul Focare.');
}

// Raportabil la DSP: XDR + suspiciune PDR + C. auris. Vezi adresa DSP din capul fisierului.
function xdrReportable(grup,cl){
  var isEN=CFG.lang==='en';
  if(grup==='CAURIS')return {da:true,motiv:isEN?'Candidozyma auris — reportable whatever the resistance profile':'Candidozyma auris — raportabil indiferent de profilul de rezistenta'};
  if(!cl)return {da:false,motiv:''};
  if((cl.clasa==='PDR'||cl.clasa==='XDR')&&!xdrSingleCase())return {da:false,motiv:cl.clasa==='PDR'
    ?(isEN?'Suspected PDR — the country profile does not require reporting a single case; reported as an outbreak (Outbreaks module)':'Suspiciune PDR — profilul de tara nu cere raportarea la un singur caz; se raporteaza ca focar (modulul Focare)')
    :(isEN?'XDR confirmed — the country profile does not require reporting a single case; reported as an outbreak (Outbreaks module)':'XDR confirmat — profilul de tara nu cere raportarea la un singur caz; se raporteaza ca focar (modulul Focare)')};
  if(cl.clasa==='PDR')return {da:true,motiv:isEN?'Suspected PDR — report immediately'+_xdrPf(true):'Suspiciune PDR — raportare imediata'+_xdrPf(false)};
  if(cl.clasa==='XDR')return {da:true,motiv:isEN?'XDR confirmed — report immediately (1 case, HAI or non-HAI)'+_xdrPf(true):'XDR confirmat — raportare imediata (1 caz, IAAM sau non-IAAM)'+_xdrPf(false)};
  if(cl.clasa==='posibil_XDR')return {da:false,motiv:isEN?'Profile compatible with XDR but NOT confirmed — incomplete antibiogram. Not reported until extended testing.':'Profil compatibil XDR, dar NECONFIRMAT — antibiograma incompleta. Nu se raporteaza pana la testarea extinsa.'};
  if(cl.clasa==='MDR')return {da:false,motiv:isEN?'MDR — reported only as an outbreak (>=2 HAI cases with an epidemiological link)':'MDR — NU se raporteaza la '+phDir('n')+'; doar focarul se raporteaza (>=2 cazuri IAAM cu legatura epidemiologica)'};
  return {da:false,motiv:''};
}

// ═══ RULAREA PESTE IZOLATELE DIN LABORATOR ═══
// Citeste `lab_isolates` — acelasi store in care importa antibiograma.js si din care citeste
// raportul microbiologic. Nicio introducere de date in plus.
async function xdrRun(year,q){
  var toate=await ga('lab_isolates');
  var alAnului=toate.filter(function(r){return r.year===year});
  var faraData=0;
  var izolate=alAnului.filter(function(r){
    if(!q)return true;
    var d=(typeof parseDate==='function')?parseDate(r.date):null;
    if(!d){faraData++;return false}
    return (Math.floor(d.getMonth()/3)+1)===q;
  });

  // Modul de inregistrare, PE LOT DE IMPORT. Un lot care contine macar un S sau un I inregistreaza
  // si sensibilele, deci pe el se poate confirma XDR. Vezi nota din capul fisierului.
  var loturi={};
  izolate.forEach(function(r){
    var b=r._import_batch||'_fara_lot';
    if(!loturi[b])loturi[b]=false;
    if((r.susceptibility||[]).some(function(s){var x=xdrSIR(s.result);return x==='S'||x==='I'}))loturi[b]=true;
  });
  var nrLoturiComplete=Object.keys(loturi).filter(function(b){return loturi[b]}).length;
  var nrLoturi=Object.keys(loturi).length;

  var rezultate=[];
  izolate.forEach(function(r){
    var grup=xdrGroup(r.organism);
    var rez=(r.susceptibility||[]).map(function(s){
      return {antibiotic:s.atb_name||s.atb_code||'',sir:xdrSIR(s.result)};
    }).filter(function(x){return x.sir});
    var poateConfirma=!!loturi[r._import_batch||'_fara_lot'];
    var cl=(grup&&grup!=='CAURIS')?xdrClassify(grup,rez,poateConfirma,r.organism):null;
    var rap=xdrReportable(grup,cl);
    rezultate.push({
      iso_id:r.id,
      iso_key:r.year+'|'+(r.nr_buletin||'')+'|'+(r.organism||''),
      nr_buletin:r.nr_buletin||'',
      // Initialele, cand importul le-a putut extrage. Ele prefilleaza registrul de alerte, unde
      // DSP le cere — altfel s-ar retasta de mana pentru fiecare caz. Salvasem campul pe izolat
      // la v13.89 si scrisesem in changelog ca prefilleaza registrul, dar nu-l dusesem pana aici:
      // afirmatia era falsa. Prins la auditul de la v13.92.
      patient_initials:r.patient_initials||'',
      date:r.date||'',
      section:r.section||'',
      sample_type:r.sample_type||'',
      organism:r.organism||'—',
      grup:grup,
      numeGrup:grup?XDR_GROUP_NAME[grup]:(CFG.lang==='en'?'Species not covered by the definition':'Specie neacoperita de definitie'),
      clasificare:cl,
      clasa:grup==='CAURIS'?'CAURIS':(cl?cl.clasa:null),
      raportabil:rap.da,
      motiv:rap.motiv,
      nrTeste:rez.length,
      iaam_case_id:r.iaam_case_id||null,
      poateConfirma:poateConfirma
    });
  });

  var n=function(f){return rezultate.filter(f).length};
  return {
    an:year,trimestru:q||0,faraData:faraData,
    total:izolate.length,
    nrLoturi:nrLoturi,nrLoturiComplete:nrLoturiComplete,
    rezultate:rezultate,
    kpi:{
      raportabile:n(function(r){return r.raportabil}),
      pdr:n(function(r){return r.clasa==='PDR'}),
      xdr:n(function(r){return r.clasa==='XDR'}),
      cauris:n(function(r){return r.grup==='CAURIS'}),
      posibil:n(function(r){return r.clasa==='posibil_XDR'}),
      mdr:n(function(r){return r.clasa==='MDR'}),
      clasificate:n(function(r){return !!r.clasificare})
    }
  };
}

// ═══════════════════════════════════════════════════════════════
// SITUATIA MULTIREZISTENTEI (MDR) — pentru analiza interna, NU pentru DSP
// ═══════════════════════════════════════════════════════════════
// Cerut de user pentru rapoartele trimestriale ale colegei. MDR **nu intra in registrul de alerte**
// si nu se raporteaza la DSP la un singur caz — acolo raman doar XDR, suspiciunea de PDR si
// C. auris. Dar se numara si se arata, pentru ca asta e cifra care intra in analiza trimestriala
// si care lipsea: pana acum raportul microbiologic dadea rezistenta pe categorii de antibiotic,
// nu cati germeni multirezistenti sunt si unde.
//
// DOUA NUMARATORI DIFERITE, si e important sa nu fie amestecate:
//   `mdrPlus` = **cel putin MDR** (nesensibil in >=3 categorii). Include XDR si PDR, pentru ca
//               ele sunt prin definitie si MDR. Asta e cifra care se raporteaza ca prevalenta.
//   `mdr`     = clasa EXCLUSIVA MDR (fara XDR/PDR/posibil XDR). Asta e cifra din defalcarea pe
//               clase, ca sa se adune la total.
// Fara distinctia asta, „13 MDR" ar insemna doua lucruri diferite in doua tabele alaturate.
//
// NUMITORUL e numarul de izolate CLASIFICABILE, nu totalul. Un streptococ sau o candida non-auris
// nu au tabel de categorii Magiorakos, deci nu pot fi nici MDR, nici non-MDR — inclusi in numitor,
// ar cobori procentul fara sa insemne nimic. Cate au ramas neclasificabile se scrie langa procent.
function _xdrBucket(cheie,nume){
  return {cheie:cheie,nume:nume,n:0,clasificate:0,mdrPlus:0,mdr:0,posibil:0,xdr:0,pdr:0,cauris:0,pct:null};
}
function _xdrAddTo(b,r){
  b.n++;
  if(r.grup==='CAURIS')b.cauris++;
  if(!r.clasificare)return;
  b.clasificate++;
  if(r.clasificare.esteMDR)b.mdrPlus++;
  if(r.clasa==='MDR')b.mdr++;
  else if(r.clasa==='posibil_XDR')b.posibil++;
  else if(r.clasa==='XDR')b.xdr++;
  else if(r.clasa==='PDR')b.pdr++;
}
function _xdrFinish(b){
  // Rata fara numitor intoarce null si se afiseaza „—", niciodata 0 (regula din CLAUDE.md).
  b.pct=b.clasificate>0?Math.round(b.mdrPlus/b.clasificate*1000)/10:null;   // v0.8 - procente cu o zecimala, ca in restul aplicatiei
  return b;
}
function xdrMDRSummary(d){
  var germeni={},sectii={},produse={};
  var total=_xdrBucket('_total','TOTAL');
  d.rezultate.forEach(function(r){
    // Gruparea germenilor e cea din raportul microbiologic, ca randurile sa se potriveasca cu
    // tabelele pe care colega le are deja.
    var g=(typeof micGrupGermen==='function')?micGrupGermen(r.organism):null;
    var gk=g?g.k:('alt_'+String(r.organism||'').toLowerCase().slice(0,24));
    var gn=g?((CFG.lang==='en'&&g.en)?g.en:g.ro):(r.organism||(CFG.lang==='en'?'(unspecified)':'(nespecificat)'));
    if(!germeni[gk])germeni[gk]=_xdrBucket(gk,gn);
    _xdrAddTo(germeni[gk],r);

    var sk=r.section||'_none',sn=_xdrSecName(r.section);
    if(!sectii[sk])sectii[sk]=_xdrBucket(sk,sn);
    _xdrAddTo(sectii[sk],r);

    var pk=labSampleLabel((r.sample_type||'').trim(),false)||'_none';   // 0.40 M4: „necunoscut” si „unknown” in acelasi rand
    var pn=labSampleLabel((r.sample_type||'').trim(),CFG.lang==='en')||(CFG.lang==='en'?'(unspecified)':'(nespecificat)');
    if(!produse[pk])produse[pk]=_xdrBucket(pk,pn);
    _xdrAddTo(produse[pk],r);

    _xdrAddTo(total,r);
  });
  var lista=function(o){
    return Object.keys(o).map(function(k){return _xdrFinish(o[k])})
      .sort(function(a,b){return b.mdrPlus-a.mdrPlus||b.n-a.n});
  };
  return {germeni:lista(germeni),sectii:lista(sectii),produse:lista(produse),
    total:_xdrFinish(total),neclasificate:total.n-total.clasificate};
}

// ═══════════════════════════════════════════════════════════════
// REGISTRUL DE ALERTE — store `ipc_registry`, kind `amr_alert`
// ═══════════════════════════════════════════════════════════════
// Registrul unitatii sanitare pentru alerte XDR / PDR / C. auris, cerut de DSP. Il tine si il
// semneaza CPIAAM, deci intra in scopul aplicatiei (vezi regula practica din CLAUDE.md).
// Sta in `ipc_registry`, langa celelalte registre administrative, ca sa nu fie nevoie de inca un
// bump de versiune a bazei pentru o inregistrare de aceeasi natura (data + sectie + subiect + stare).
// FILTRU POZITIV pe kind — vezi regula din CLAUDE.md: pe un store cu mai multe feluri de
// inregistrari se filtreaza pe ce vrei, nu pe ce excluzi.
const XDR_STATUS=[
  {v:'initial',      ro:'initial',         en:'initial'},
  {v:'monitorizare', ro:'in monitorizare', en:'under monitoring'},
  {v:'inchis',       ro:'inchis',          en:'closed'}
];
function xdrStatusLabel(v){var o=XDR_STATUS.find(function(x){return x.v===v});return o?(CFG.lang==='en'?o.en:o.ro):(v||'—')}
function xdrStatusCls(v){return v==='inchis'?'bdg-g':(v==='monitorizare'?'bdg-a':'bdg-r')}

async function xdrAlerts(year){
  var all=(await ga('ipc_registry')).filter(function(r){return r.kind==='amr_alert'});
  return year?all.filter(function(r){return r.year===year}):all;
}

// ═══════════════════════════════════════════════════════════════
// PAGINA
// ═══════════════════════════════════════════════════════════════
var _xdrTab='alerte';
var _xdrQ=0;
var _xdrData=null;

var _xdrPage=0,_xdrPageSig='';   // 1.2: pagina listei „Toate izolatele”; orice schimbare de fila, perioada sau an duce la pagina 1
function setXdrTab(t){_xdrTab=t;_xdrPage=0;render()}
function setXdrPage(p){_xdrPage=p;render()}
function setXdrQ(q){_xdrQ=q;_xdrPage=0;render()}

// 1.2+ (povestea pe XDR, 23.12.2026) - in locul cardurilor: cate izolate se raporteaza si pe ce clase, cate nu sunt inca in registrul de alerte, unde
// sunt, posibil XDR (de completat antibiograma), cat e „cel putin MDR” din izolatele clasificabile, fata de aceleasi luni din anul trecut.
// Cifrele sunt ale lui xdrRun / xdrMDRSummary, pe perioada aleasa. _xdrGo = fila (fara „tab” in nume: capture.js apasa acele onclick-uri).
function _xdrGo(t){setXdrTab(t)}
function _xdrMonth(r){return +String(r.date||'').slice(5,7)||0}
// „cel putin MDR” din izolatele clasificabile, fata de aceleasi luni din anul trecut (pana la ultima luna cu izolate din perioada lui d; izolatele fara
// data raman in amandoi anii). Aceeasi cifra pe pagina XDR si pe Antibiograma locala. d = xdrRun(an, trimestru).
async function _xdrMdrCmp(d,isEN){
  var mx=d.rezultate.reduce(function(m,r){return Math.max(m,_xdrMonth(r))},0)||12,q=d.trimestru,y=d.an-1;
  var dp=await xdrRun(y,q),pc=function(t){return t.clasificate>0?t.mdrPlus/t.clasificate*100:null};
  var t=xdrMDRSummary(d).total,tp=xdrMDRSummary({rezultate:dp.rezultate.filter(function(r){return _xdrMonth(r)<=mx})}).total,a=pc(t),b=pc(tp);
  return {t:t,tp:tp,p:a,pp:b,tr:stTrend(a,b,'pp','down',isEN,1),mx:mx,perP:(q?(isEN?'Q':'T')+q+' ':mx<12?periodLabel(1,mx)+' ':'')+y};
}
// 1.4 - „cel putin MDR”, din cifra (paginile XDR si Antibiograma): calculul si grupele de germeni; M = _xdrMdrCmp, more = legatura de jos
function _xdrMdrPanel(d,M,more){
  var E=CFG.lang==='en',T=M.t;
  return {t:cfHow(fnd(M.p,1)+'%'),s:E?'the organisms with the most MDR isolates first':'germenii cu cele mai multe izolate MDR primii',
    h:cfCalc([{v:fn(T.mdrPlus),l:E?'at least MDR':'cel putin MDR'},':',{v:fn(T.clasificate),l:E?'classifiable isolates':'izolate clasificabile'},'=',{v:fnd(M.p,1)+'%',l:E?'at least MDR':'cel putin MDR'}])+
      cfBars(xdrMDRSummary(d).germeni.filter(function(g){return g.clasificate>0}).map(function(g){return {l:g.nume,k:g.mdrPlus,d:g.clasificate}}),{w:E?['organisms','organism']:['germeni','germen'],more:more})};
}
async function _xdrStoryHTML(d,inRegistru,isEN){
  var E=isEN,y=d.an,K=d.kpi,n=K.raportabile,per=(d.trimestru?(E?'Q':'T')+d.trimestru+' ':'')+y;
  var auth=E?esc(cpv('authorities.publicHealthDir')):esc(phDir('n')),iso=function(k){return E?k+' '+enPl(k,'isolate','isolates'):roNum(k,'izolate','izolat')};
  var M=await _xdrMdrCmp(d,E),T=M.t,p1=M.p,p0=M.pp,tr=M.tr;
  var title=n?stW('al',iso(n))+(E?' to report to '+auth+' in '+per:' de raportat la '+auth+' in '+per)
    :stW('ok',E?'No isolate to report to '+auth:'Niciun izolat de raportat la '+auth)+' in '+per;
  var P=[],rap=d.rezultate.filter(function(r){return r.raportabil});
  if(n){
    // (1) pe clase si pe sectii
    var cl=stTop(rap,function(r){return r.clasa==='CAURIS'?'C. auris':xdrClassLabel(r.clasa)}),sec=stTop(rap,function(r){return r.section||''});
    P.push((E?'By class: ':'Pe clase: ')+cl.map(function(c){return '<b>'+esc(c[0])+'</b> ('+c[1]+')'}).join(', ')+
      (sec.length?(E?'; by ward: ':'; pe sectii: ')+stList(sec.map(function(s){return [_xdrSecName(s[0]),s[1]]}),'b',E,E?['wards','ward']:['sectii','sectie']):'')+'.');
    // (2) registrul de alerte: ce nu e inca inscris
    var ns=rap.filter(function(r){return !inRegistru[r.iso_key]}).length;
    P.push(ns?stW('wn',E?iso(ns)+' '+enPl(ns,'is','are')+' not in the alert register yet':ns===1?'1 izolat nu este inca in registrul de alerte':iso(ns)+' nu sunt inca in registrul de alerte')+
        (E?': enter '+(ns===1?'it':'them')+' from the list below.':ns===1?': se inscrie din lista de mai jos.':': se inscriu din lista de mai jos.')
      :stW('ok',E?'All are in the alert register.':'Toate sunt in registrul de alerte.'));
  }
  // (3) posibil XDR: la laborator, nu la autoritate
  if(K.posibil)P.push(stW('wn',iso(K.posibil))+(E?' could be XDR, but the antibiogram is incomplete: ask the laboratory for extended testing. ':(K.posibil===1?' ar putea fi XDR':' ar putea fi XDR')+
    ', dar antibiograma nu este completa: se cere laboratorului testarea extinsa. ')+stA("_xdrGo('posibil')",E?'Show them':'Arata-le')+'.');
  // (4) cel putin MDR, din izolatele clasificabile
  P.push(T.clasificate?(E?'At least MDR: ':'Cel putin MDR: ')+'<b>'+T.mdrPlus+'</b>'+(E?' of '+T.clasificate+' classifiable isolates (':' din '+roNum(T.clasificate,'izolate clasificabile','izolat clasificabil')+' (')+
      stW(tr?tr.cls:'b',fnd(p1,1)+'%')+')'+(tr?', '+tr.word+(tr.d?' ('+fnd(p0,1)+'%)':''):'')+(E?'. MDR alone is not reported, only an outbreak. ':'. MDR singur nu se raporteaza, doar un focar. ')+
      stA("_xdrGo('mdr')",E?'See the overview':'Vezi situatia')+'.'
    :(E?'No isolate belongs to a species with a classification table, so MDR and XDR cannot be computed.':'Niciun izolat nu e dintr-o specie cu tabel de clasificare, deci MDR si XDR nu se pot calcula.'));
  // (5) profilul tarii fara raportare la un singur caz
  if(!xdrSingleCase()&&K.xdr+K.pdr)P.push(E?'The country profile asks for XDR and suspected PDR to be reported only as an outbreak: XDR '+K.xdr+', suspected PDR '+K.pdr+'.'
    :'Profilul tarii cere raportarea XDR si a suspiciunii de PDR doar ca focar: XDR '+K.xdr+', suspiciune PDR '+K.pdr+'.');
  // 1.4: lista care se deschide din fiecare cifra (cifra.js)
  var newest=function(a,b){return String(b.date||'').localeCompare(String(a.date||''))},al=function(r){return inRegistru[r.iso_key]};
  var row=function(r,x){return Object.assign({id:r.iso_id,a:r.date?fmtDate(r.date):'',b:_xdrSecName(r.section),s:r.sample_type,cl:r.clasa==='CAURIS'?'':xdrClassLabel(r.clasa),c:r.organism,d:r.patient_initials||'—'},x)};
  var rapL=rap.slice().sort(function(a,b){return (al(a)?1:0)-(al(b)?1:0)||newest(a,b)}),posL=d.rezultate.filter(function(r){return r.clasa==='posibil_XDR'}).sort(newest);
  return stBox({title:title,paras:P,figs:[
    {v:n,l:E?'to report':'de raportat',st:n?'al':'',sub:xdrSingleCase()?(isEN?'XDR + suspected PDR + C. auris':'XDR + suspiciune PDR + C. auris'):'C. auris',
      open:n>0&&function(){return {t:iso(n)+(E?' to report':' de raportat'),s:E?'those not in the register first, then the newest':'intai cele neinscrise in registru, apoi cele mai noi',
        h:cfRows(rapL.map(function(r){var a=al(r);return row(r,{go:a?'xdrEditAlert('+_jsArg(a.id)+')':'xdrAddAlert('+_jsArg(r.iso_key)+')',d:a?xdrStatusLabel(a.status):(E?'not in the register':'neinscris'),st:a?'':'wn'})}),{js:"_xdrGo('alerte')",n:n})}}},
    {v:K.posibil,l:E?'possible XDR':'posibil XDR',st:K.posibil?'wn':'',sub:isEN?'extended antibiogram needed':'de completat antibiograma',
      open:K.posibil>0&&function(){return {t:iso(K.posibil)+(E?' with possible XDR':' posibil XDR'),s:E?'the newest first':'cele mai noi primele',h:cfRows(posL.map(function(r){return row(r,{cl:''})}),{js:"_xdrGo('posibil')",n:K.posibil})}}},
    {v:p1!=null?fnd(p1,1)+'%':nd(),l:E?'at least MDR':'cel putin MDR',st:tr?(tr.cls==='b'?'':tr.cls):'',sub:p0!=null?fnd(p0,1)+'% in '+M.perP:'',
      open:p1!=null&&function(){return _xdrMdrPanel(d,M,{js:"_xdrGo('mdr')",l:E?'See the MDR overview':'Vezi situatia MDR'})}},
    {v:K.clasificate,l:E?'classified':'clasificate',sub:(isEN?'of ':'din ')+(E?iso(d.total):roNum(d.total,'izolate','izolat')),
      open:K.clasificate>0&&function(){return {t:E?'How the '+iso(K.clasificate)+' '+enPl(K.clasificate,'was','were')+' classified':K.clasificate===1?'Cum s-a incadrat izolatul':'Cum s-au incadrat cele '+iso(K.clasificate),s:E?'by class':'pe clase',
        h:cfBars(cfCount(d.rezultate.filter(function(r){return !!r.clasificare}),function(r){return r.clasa},xdrClassLabel),{more:{js:"_xdrGo('toate')",l:E?'See all isolates':'Vezi toate izolatele'}})}}}]});
}

// 1.0+ J5b (sistemul J) - pagina XDR pe clase (styles.css, „XDR (J5)”): asezarea ramane cea de azi; pe element raman doar culoarea calculata din
// legenda (x.uc, o data) si marginea unui buton (regula D9). Tabelul MDR pierde dungile (sistemul J: tabelele .dt fara dungi). Dialogul xdrEditAlert ramane.
async function rXDR(el){
  const isEN=CFG.lang==='en';
  const d=await xdrRun(A.year,_xdrQ);
  _xdrData=d;
  const alerte=await xdrAlerts(A.year);
  const inRegistru={};alerte.forEach(function(a){if(a.iso_key)inRegistru[a.iso_key]=a});

  // 1.2 (pagini incarcate, 14.12.2026) - caseta „Ce face pagina” si legenda stateau deschise deasupra fiecarei file (datele incepeau la ~1 150 px):
  // caseta e acum pliata sub titlul ei, legenda tot pe fiecare fila, dar pliata implicit (starea aleasa ramane a calculatorului).
  let h='<details class="expl xdr-intro" data-k="xdr_intro"'+(explOpen('xdr_intro',false)?' open':'')+' ontoggle="explToggle(this)"><summary class="xdr-leg-h">'+
    (isEN?'What this page does':'Ce face pagina')+'</summary><div class="ib inf"><span>'+
    (_xdrIntroPf(isEN))+
    '</span></div></details>';

  // Poarta pe modul datelor — se spune PE ECRAN, nu doar in raport.
  if(d.total&&d.nrLoturiComplete===0){
    h+='<div class="ib wrn"><span>'+
      (isEN?'<strong>The imported data records only resistances.</strong> A blank cell means either “tested and susceptible” or “not tested”, and the two cannot be told apart. XDR and PDR need proof that a category was tested and came out susceptible, so on this data they <strong>cannot be confirmed</strong> — such isolates are listed under “possible XDR”. MDR is still valid, because it rests only on the resistances actually recorded. To classify XDR, ask the laboratory for the export with full S/I/R results.'
           :'<strong>Datele importate contin doar rezistentele.</strong> O casuta goala inseamna ori „testat si sensibil", ori „netestat", si nu se poate spune care. XDR si PDR au nevoie de dovada ca o categorie a fost testata si a iesit sensibila, deci pe aceste date <strong>nu se pot confirma</strong> — izolatele respective apar la „posibil XDR". MDR ramane valid, pentru ca se sprijina numai pe rezistentele chiar inregistrate. Ca sa se poata clasifica XDR, cere laboratorului exportul cu rezultate S/I/R complete.')+
      '</span></div>';
  }else if(d.total&&d.nrLoturiComplete<d.nrLoturi){
    h+='<div class="ib wrn"><span>'+
      (isEN?'<strong>Mixed data.</strong> '+d.nrLoturiComplete+' of '+d.nrLoturi+' import batches record full S/I/R results; on the rest only resistances were recorded, so XDR cannot be confirmed there and those isolates stay under “possible XDR”.'
           :'<strong>Date mixte.</strong> '+d.nrLoturiComplete+' din '+d.nrLoturi+' loturi de import au rezultate S/I/R complete; pe restul s-au inregistrat doar rezistentele, deci acolo XDR nu se poate confirma si izolatele raman la „posibil XDR".')+
      '</span></div>';
  }

  // 0.19 (R1, decizia 2; ca in CPIAAM 14.3) - semnalizarea regulii PDR din Reg. (UE) 2026/2097 (se aplica din 1 iulie 2028);
  // motorul nu se schimba pana atunci. Fiecare nume e urmat de criteriul lui (xdrPdrNames).
  var _nPdr28=d.rezultate.filter(function(r){return r.clasificare&&r.clasificare.pdrUE2028}).length;
  var _reg28=todayISO()>='2028-07-01';
  if(_nPdr28||_reg28){
    var _pn=xdrPdrNames(isEN);
    h+='<div class="ib wrn"><span>'+(isEN
      ?'<strong>'+(_reg28?'Regulation (EU) 2026/2097 applies since 1 July 2028 — the PDR rule in this application must be updated.':'Regulation (EU) 2026/2097 — PDR rule from 1 July 2028.')+'</strong> '+
        (_nPdr28?_nPdr28+' '+enPl(_nPdr28,'isolate is','isolates are')+' “'+_pn.pos.et+'” ('+_pn.pos.crit+'). ':'')+
        'Until then the current rule stays: “'+_pn.susp.et+'” ('+esc(_pn.susp.crit)+'), and “'+_pn.conf.et+'” ('+_pn.conf.crit+'). The regulation concerns EU surveillance of invasive isolates (blood, CSF). Marked &#9873; in “To report” and “All isolates”.'
      :'<strong>'+(_reg28?'Reg. (UE) 2026/2097 se aplica din 1 iulie 2028 — regula PDR din aplicatie trebuie actualizata.':'Reg. (UE) 2026/2097 — regula PDR de la 1 iulie 2028.')+'</strong> '+
        (_nPdr28?_nPdr28+' izolat(e) sunt „'+_pn.pos.et+'” ('+_pn.pos.crit+'). ':'')+
        'Pana atunci ramane regula actuala: „'+_pn.susp.et+'” ('+esc(_pn.susp.crit)+'), iar „'+_pn.conf.et+'” e '+_pn.conf.crit+'. Regulamentul priveste supravegherea UE a izolatelor invazive (sange, LCR). Marcate cu &#9873; in „De raportat” si „Toate izolatele”.')+
      '</span></div>';
  }
  // 1.2+ (povestea pe XDR, 23.12.2026) - in locul celor sapte carduri, tot doar pe prima fila (pe celelalte datele incep imediat sub file)
  if(_xdrTab==='alerte'&&d.total)h+=await _xdrStoryHTML(d,inRegistru,isEN);

  // Perioada + importul.
  // Butonul de import e AICI, nu doar in Antibiograma Locala: colegele nu il gaseau, si e firesc —
  // pagina asta e cea la care te uiti dupa ce vin rezultatele, deci acolo cauti si incarcarea.
  // Deschide acelasi dialog (`importLabCSV`), deci nu exista doua drumuri de import, ci doua usi
  // catre acelasi drum. Dupa import, `render()` reafiseaza pagina curenta, adica tot asta.
  // v0.13 - perioada e un filtru (lista), ca in Autocontrol; importul ramane la dreapta randului
  // 1.2 (comparatia cu CPIAAM 14.27, grupul 4) - perioada din nou ca pastile (in 14.27 erau; de la 0.13 o lista): un click si alegerea vizibila
  h+='<div class="ac-filters"><div class="fg ac-per"><label>'+(isEN?'Period':'Perioada')+'</label>'+
    tabBar([[0,isEN?'Whole year':'Anul intreg'],[1,isEN?'Q1':'T1'],[2,isEN?'Q2':'T2'],[3,isEN?'Q3':'T3'],[4,isEN?'Q4':'T4']].map(function(p){return {id:p[0],label:p[1],onclick:'setXdrQ('+p[0]+')'}}),_xdrQ,'pill','tb-inline');
  h+='</div>'+
    '<button class="btn bs bsm" style="margin-left:auto;margin-bottom:14px" onclick="importLabCSV()">'+ico('folder-open')+
    (isEN?'Import laboratory results':'Importa rezultate de laborator')+'</button>'+
  '</div>';
  if(_xdrQ&&d.faraData){
    h+='<div class="ib wrn xdr-t12"><span>'+
      (isEN?'<strong>'+d.faraData+'</strong> '+enPl(d.faraData,'isolate','isolates')+' of this year '+enPl(d.faraData,'has','have')+' no date and could not be assigned to a quarter. They are not included above — switch to “Whole year” to see them.'
           :'<strong>'+d.faraData+'</strong> izolat(e) din acest an nu au data si nu s-au putut incadra in trimestru. Nu sunt incluse mai sus — treci pe „Anul intreg" ca sa le vezi.')+'</span></div>';
  }

  // Tab-uri
  const tabs=[['alerte',isEN?'To report to '+esc(cpv('authorities.publicHealthDir')):'De raportat la '+esc(phDir('n'))],
    ['posibil',isEN?'Possible XDR':'Posibil XDR'],
    ['mdr',isEN?'MDR — overview':'Multirezistenta (MDR)'],
    ['registru',isEN?'Alert register':'Registrul de alerte'],
    ['toate',isEN?'All isolates':'Toate izolatele'],
    ['diagnostic',isEN?'Name check':'Verificarea denumirilor'],
    ['referinta',isEN?'Reference tables':'Tabele de referinta']];
  // v0.10 - sapte taburi: mai strans, fiecare pe un rand; 0.33 (60) - tabBar, handlerul de azi
  var _tn={alerte:d.kpi.raportabile};   // 1.2: cate sunt de raportat, pe fila (cardurile stau doar pe ea); mai multe numere nu incap pe un rand la 1366 px
  h+=tabBar(tabs.map(function(t){return {id:t[0],label:t[1],n:_tn[t[0]],onclick:"setXdrTab('"+t[0]+"')"}}),_xdrTab,'main','tb-dense');

  h+=_xdrLegend(isEN);

  if(_xdrTab==='alerte')          h+=_xdrTabAlerte(d,inRegistru,isEN);
  else if(_xdrTab==='posibil')    h+=_xdrTabPosibil(d,isEN);
  else if(_xdrTab==='mdr')        h+=_xdrTabMDR(d,isEN);
  else if(_xdrTab==='registru')   h+=_xdrTabRegistru(alerte,isEN,_xdrQ?await xdrRun(A.year,0):d);   // 1.0 G3-c (D-I4): clasa de acum, pe tot anul
  else if(_xdrTab==='toate')      h+=_xdrTabToate(d,isEN);
  else if(_xdrTab==='diagnostic') h+=_xdrTabDiagnostic(d,isEN);
  else                            h+=_xdrTabReferinta(isEN);

  el.innerHTML=h;
  if(_xdrTab==='registru')plcMount('xdr-play');
}

// ── Legenda incadrarilor ──
// Cerut de user: „posibil XDR" si „suspiciune PDR" au aceeasi forma — adjectiv + acronim de trei
// litere — iar „posibil" si „suspiciune" sunt cvasi-sinonime in romana, desi inseamna actiuni
// OPUSE: una se trimite la DSP azi, cealalta la laborator si nicidecum la DSP. Confuzia e reala,
// nu ipotetica: userul insusi a scris „posibil PDR" de doua ori la o zi dupa ce am construit
// modulul. Numele raman (》suspiciune PDR《 e formularea din adresa DSP, nu se schimba), deci
// diferenta se face aici, scrisa.
//
// Legenda sta SUB taburi si se afiseaza pe ORICE tab, inclusiv cand nu exista niciun izolat —
// exact situatia in care userul a semnalat problema. Altfel „suspiciune PDR" e un cuvant care
// apare pe ecran doar cand ai deja un caz, adica exact cand nu mai ai timp sa te lamuresti ce e.
function _xdrLegend(isEN){
  var L=[
    {cls:'bdg-r',et:xdrClassLabel('XDR'),
     // Prima aparitie a cuvantului „nesensibil" il si explica. E jargon si nu se explica singur:
     // cine il citeste prima oara ori il ia drept „rezistent", ori se blocheaza. Semnalat de user.
     // 0.21 (R3) - formularea din CPIAAM 14.12, in ambele limbi: „R sau „I”” spune exact ce socoteste motorul (doi interpretori
     // pentru „I”, raport_micro.js), unde „intermediar” ar fi fost corect doar dupa CLSI.
     // 1.0 G3-c - „R” sau „R sau „I”” dupa regula aplicatiei (amrNsShort); la PDR ramane R sau I (regulamentul)
     ce:isEN?'non-susceptible ('+amrNsShort(true)+') to everything but at most 2 categories, confirmed on the antibiogram'
            :'nesensibil ('+amrNsShort(false)+') la tot in afara de cel mult 2 categorii, confirmat pe antibiograma',
     unde:_xdrUndeSingle(isEN),uc:xdrSingleCase()?'var(--c-alarm)':'var(--c-warn-ink)'},
    {cls:'bdg-r',et:xdrClassLabel('PDR'),
     ce:isEN?'non-susceptible (R or I) to everything that was tested, with at least 90 % of the categories tested, key categories included — “suspected”, because PDR is confirmed by the reference laboratory, not by us'
            :'nesensibil la tot ce s-a testat — scrie „suspiciune" pentru ca PDR-ul adevarat se confirma la laboratorul de referinta, nu la noi',
     unde:_xdrUndeSingle(isEN),uc:xdrSingleCase()?'var(--c-alarm)':'var(--c-warn-ink)'},
    {cls:'bdg-r',et:'C. auris',
     ce:isEN?'any isolation or colonisation, whatever the resistance profile'
            :'orice izolare sau colonizare, indiferent de profilul de rezistenta',
     unde:isEN?'To '+cpv('authorities.publicHealthDir')+', immediately.':'La '+phDir('n')+', imediat.',uc:'var(--c-alarm)'},
    {cls:'bdg-a',et:'⚑ '+xdrPdrNames(isEN).pos.et,   // 0.19 - marcaj, nu clasa: izolatul isi pastreaza incadrarea Magiorakos
     ce:xdrPdrNames(isEN).pos.crit,
     unde:isEN?'To the LABORATORY, for an extended antibiogram. NOT to '+cpv('authorities.publicHealthDir')+'.'
              :'La LABORATOR, pentru antibiograma extinsa. NU la '+phDir('n')+'.',uc:'var(--c-warn-ink)'},
    {cls:'bdg-a',et:xdrClassLabel('posibil_XDR'),
     ce:isEN?'the profile looks like XDR, but the data does not allow it to be confirmed — too few categories tested, key categories missing, or the batch records only resistances'
            :'profilul arata a XDR, dar datele nu permit confirmarea — prea putine categorii testate, lipsesc cele-cheie, sau lotul contine doar rezistentele',
     unde:isEN?'To the LABORATORY, for an extended antibiogram. NOT to '+cpv('authorities.publicHealthDir')+'.'
              :'La LABORATOR, pentru antibiograma extinsa. NU la '+phDir('n')+'.',uc:'var(--c-warn-ink)'},
    {cls:'bdg-b',et:'MDR',
     ce:isEN?'non-susceptible in at least 3 antimicrobial categories'
            :'nesensibil in cel putin 3 categorii antimicrobiene',
     unde:isEN?'Own analysis. To '+cpv('authorities.publicHealthDir')+' only as an outbreak (at least 2 linked HAI cases).'
              :'Cifra de analiza proprie. NU se raporteaza la '+phDir('n')+'. Doar un FOCAR se raporteaza — cel putin 2 cazuri IAAM cu legatura epidemiologica — si atunci din modulul Focare.',uc:'var(--txtL)'}
  ];
  // v0.10 - pliabila, cu starea retinuta: aceeasi explicatie de ~900 px aparea pe fiecare tab, deasupra tabelului
  var h='<details class="expl xdr-leg" data-k="xdr_legend"'+(explOpen('xdr_legend',false)?' open':'')+' ontoggle="explToggle(this)">'+   // 1.2: pliata implicit
    '<summary class="xdr-leg-h">'+
    (isEN?'What each classification means':'Ce inseamna fiecare incadrare')+'</summary>';
  L.forEach(function(x){
    // Fiecare rand e un flex cu DOI copii: badge-ul si textul invelit intr-un singur <span>.
    // Nodurile de text neinvelite ar deveni si ele coloane si ar fi strivite (regula flex din CLAUDE.md).
    h+='<div class="xdr-leg-r">'+
      '<span class="bdg '+x.cls+' xdr-leg-b">'+esc(x.et)+'</span>'+
      '<span class="xdr-leg-t">'+esc(x.ce)+
        ' — <strong style="color:'+x.uc+'">'+esc(x.unde)+'</strong></span>'+
    '</div>';
  });
  h+='<div class="xdr-leg-n">'+
    // 0.19 - „posibil XDR” e clasa; „posibil PDR” e marcajul regulamentului; „suspiciune PDR” e clasa raportabila (xdrPdrNames)
    (isEN?'<strong>“Possible XDR”, “possible PDR” and “suspected PDR” are three different things.</strong> “Possible XDR” means <em>we cannot say</em> — the data is missing, so it goes to the laboratory. “Possible PDR” (&#9873;) is the marker of Regulation (EU) 2026/2097 for an isolate R or I to every antibiotic tested; it keeps its Magiorakos class and goes to the laboratory for an extended antibiogram. “Suspected PDR” means <em>we assert it</em> and it goes to '+esc(cpv('authorities.publicHealthDir'))+'; the word is there because the final confirmation comes from the reference laboratory.'
         :'<strong>„posibil" si „suspiciune" nu sunt doua trepte ale aceluiasi lucru.</strong> „Posibil XDR" inseamna <em>nu putem afirma</em> — lipsesc datele, deci merge la laborator. „Suspiciune PDR" inseamna <em>afirmam</em>, si merge la '+esc(phDir('n'))+'; cuvantul e acolo pentru ca ultima confirmare o da laboratorul de referinta.')+
    '<br>'+
    // 1.0 G3-c (D-I5) - regula noua: „I” la MDR / XDR dupa standardul laboratorului (sau profil); PDR pe R sau I
    (amrClassIRule()==='nonsusceptible'
      ?(isEN?'<strong>“Non-susceptible” in MDR and XDR includes “I” (the country profile says so)</strong>, as in the Magiorakos definition read literally. Suspected PDR and possibly PDR count R or I, as Regulation (EU) 2026/2097 requires.'
            :'<strong>„Nesensibil” la MDR si XDR include si „I” (asa cere profilul tarii)</strong>, ca in definitia Magiorakos citita literal. Suspiciunea de PDR si „posibil PDR” socotesc R sau I, cum cere Reg. (UE) 2026/2097.')
      :astStandard()==='CLSI'
      ?(isEN?'<strong>“Non-susceptible” in MDR and XDR includes “I”</strong>: the laboratory reports by CLSI, where “I” is “intermediate”, as in the Magiorakos definition. Suspected PDR and possibly PDR count R or I, as Regulation (EU) 2026/2097 requires.'
            :'<strong>„Nesensibil” la MDR si XDR include si „I”</strong>: laboratorul raporteaza dupa CLSI, unde „I” e „intermediar”, ca in definitia Magiorakos. Suspiciunea de PDR si „posibil PDR” socotesc R sau I, cum cere Reg. (UE) 2026/2097.')
      :(isEN?'<strong>“Non-susceptible” in MDR and XDR is R</strong>: the laboratory reports by EUCAST, where “I” means “susceptible, increased exposure” (EUCAST and Regulation (EU) 2026/2097), so it is not counted. Counted, it would make a wild-type isolate look resistant: a wild-type Pseudomonas aeruginosa, “I” at standard breakpoints, would come out XDR and be reported. With CLSI (Settings → Laboratory), “I” is “intermediate” and counts, as in the Magiorakos definition. Suspected PDR and possibly PDR count R or I, as the regulation requires.'
            :'<strong>„Nesensibil” la MDR si XDR inseamna R</strong>: laboratorul raporteaza dupa EUCAST, unde „I” inseamna „sensibil, expunere crescuta” (EUCAST si Reg. (UE) 2026/2097), deci nu se socoteste. Socotit, ar face rezistent un izolat salbatic: un Pseudomonas aeruginosa salbatic, „I” la pragurile standard, ar iesi XDR si s-ar raporta. Cu CLSI (Configurare → Laborator), „I” e „intermediar” si se socoteste, ca in definitia Magiorakos. Suspiciunea de PDR si „posibil PDR” socotesc R sau I, cum cere regulamentul.'))+
    '</div></details>';
  return h;
}

// ── Tab: de raportat ──
function _xdrTabAlerte(d,inRegistru,isEN){
  var rap=d.rezultate.filter(function(r){return r.raportabil});
  if(!d.total){
    return '<div class="es"><p>'+(isEN?'No laboratory isolate recorded for ':'Niciun izolat de laborator inregistrat pentru ')+A.year+'.</p>'+
      '<p class="xdr-note">'+(isEN?'The engine classifies what the laboratory module already holds — import the antibiograms first.'
        :'Motorul clasifica ce exista deja in modulul de laborator — importa intai antibiogramele.')+'</p>'+
      // Butonul importa DIRECT, nu trimite pe alta pagina sa cauti acolo butonul.
      '<button class="btn bp" onclick="importLabCSV()">'+ico('folder-open')+(isEN?'Import laboratory results':'Importa rezultate de laborator')+'</button> '+
      '<button class="btn bo" onclick="nav(\'antibiograma\')">'+(isEN?'See the local antibiogram':'Vezi antibiograma locala')+'</button>'+_esTail(null,'xdr')+'</div>';
  }
  if(!rap.length){
    return '<div class="es"><p><strong>'+(isEN?'No XDR / suspected PDR / C. auris case.':'Niciun caz XDR / suspiciune PDR / C. auris.')+'</strong></p>'+
      '<p class="xdr-note">'+(isEN?'Action: notify the public health authority by email that there are no new alerts for the period.'
        :'Actiune: anunta '+esc(phDir('n'))+' prin e-mail ca nu exista alerte noi pe perioada.')+'</p></div>';
  }
  var h='<div class="xdr-actr"><button class="btn bw bsm" onclick="xdrExportAlerte()">'+
    (isEN?'Download the '+esc(cpv('authorities.publicHealthDir'))+' register (Excel)':'Descarca registrul '+esc(phDir('a'))+' (Excel)')+'</button></div>';
  h+='<div class="pn"><div class="pb xdr-scroll"><table class="dt"><thead><tr>'+
    '<th>#</th><th>'+(isEN?'Bulletin':'Buletin')+'</th><th>'+(isEN?'Organism':'Microorganism')+'</th><th>'+(isEN?'Classification':'Incadrare')+'</th>'+
    '<th>'+(isEN?'Ward':'Sectia')+'</th><th>'+(isEN?'Sample':'Proba')+'</th><th>'+(isEN?'Date':'Data')+'</th>'+
    '<th>'+(isEN?'S cat. / tested':'Cat. S / testate')+'</th><th>'+(isEN?'Register':'Registru')+'</th><th>'+(isEN?'Actions':'Actiuni')+'</th></tr></thead><tbody>';
  rap.forEach(function(r,i){
    var c=r.clasificare;
    var a=inRegistru[r.iso_key];
    h+='<tr><td>'+(i+1)+'</td>'+
      '<td>'+esc(r.nr_buletin||'—')+'</td>'+
      '<td><i>'+esc(r.organism)+'</i></td>'+
      '<td><span class="bdg '+xdrClassCls(r.clasa)+'">'+esc(xdrClassLabel(r.clasa))+'</span>'+_xdrPdr28Badge(c,isEN)+'</td>'+
      '<td class="xdr-td">'+esc(_xdrSecName(r.section))+'</td>'+
      '<td class="xdr-td">'+esc(labSampleLabel(r.sample_type,CFG.lang==='en')||'—')+'</td>'+
      '<td class="xdr-td">'+(r.date?esc(fmtDate(r.date)):'—')+'</td>'+
      '<td>'+(c?c.catSensibile+' / '+c.nrTestate:'—')+'</td>'+
      '<td>'+(a?'<span class="bdg '+xdrStatusCls(a.status)+'">'+esc(xdrStatusLabel(a.status))+'</span>':'<span class="xdr-sub">'+(isEN?'not entered':'neinscris')+'</span>')+'</td>'+
      '<td class="act">'+(a
        ?'<button onclick="xdrEditAlert('+_jsArg(a.id)+')" title="'+(isEN?'Open the register entry':'Deschide inregistrarea din registru')+'">&#9998;</button>'
        :'<button onclick="xdrAddAlert('+_jsArg(r.iso_key)+')" title="'+(isEN?'Add to the alert register':'Adauga in registrul de alerte')+'">&#43;</button>')+
      '</td></tr>';
    if(r.motiv||(c&&c.avertisment)){
      h+='<tr><td></td><td class="xdr-motiv" colspan="9">'+esc(r.motiv)+
        // `--warnTxt`, nu `--amber`: masurat, amber pe fundal de card da 3,03 in modul luminos,
        // sub pragul de 4,5 pentru text de 11px. Aceeasi pereche ca la avertismentul MDR din v13.76.
        (c&&c.avertisment?'<div class="xdr-warn">'+ico('triangle-alert')+esc(xdrWarnText(c.avertisment,c))+'</div>':'')+'</td></tr>';
    }
  });
  return h+'</tbody></table></div></div>';
}

// ── Tab: posibil XDR ──
function _xdrTabPosibil(d,isEN){
  var pos=d.rezultate.filter(function(r){return r.clasa==='posibil_XDR'});
  if(!pos.length)return '<div class="es"><p>'+(isEN?'No isolate with an XDR-compatible profile and an incomplete antibiogram.':'Niciun izolat cu profil compatibil XDR si antibiograma incompleta.')+'</p></div>';
  var h='<div class="ib wrn"><span>'+
    (isEN?'These isolates look extensively resistant, but the definition cannot be applied to them — either too few categories were tested, or the key categories are missing, or the batch records only resistances. <strong>They are not reported to '+esc(cpv('authorities.publicHealthDir'))+' in this state.</strong> Send the list below to the laboratory and ask for the missing categories.'
         :'Izolatele de mai jos par extensiv rezistente, dar definitia nu li se poate aplica — ori s-au testat prea putine categorii, ori lipsesc categoriile-cheie, ori lotul contine doar rezistentele. <strong>In starea asta nu se raporteaza la '+esc(phDir('n'))+'.</strong> Trimite lista laboratorului si cere categoriile care lipsesc.')+'</span></div>'+
    '<div class="xdr-actr"><button class="btn bo bsm" onclick="xdrExportPosibil()">'+
    (isEN?'Download the request (Excel)':'Descarca solicitarea (Excel)')+'</button></div>';
  h+='<div class="pn"><div class="pb xdr-scroll"><table class="dt"><thead><tr>'+
    '<th>#</th><th>'+(isEN?'Bulletin':'Buletin')+'</th><th>'+(isEN?'Organism':'Microorganism')+'</th><th>'+(isEN?'Sample':'Proba')+'</th>'+
    '<th>'+(isEN?'Date':'Data')+'</th><th>'+(isEN?'Categories tested':'Categorii testate')+'</th><th>'+(isEN?'Key categories missing':'Categorii-cheie lipsa')+'</th></tr></thead><tbody>';
  pos.forEach(function(r,i){
    var c=r.clasificare;
    h+='<tr><td>'+(i+1)+'</td><td>'+esc(r.nr_buletin||'—')+'</td><td><i>'+esc(r.organism)+'</i></td>'+
      '<td class="xdr-td">'+esc(labSampleLabel(r.sample_type,CFG.lang==='en')||'—')+'</td><td class="xdr-td">'+(r.date?esc(fmtDate(r.date)):'—')+'</td>'+
      '<td>'+c.nrTestate+' / '+c.nrTotal+'</td>'+
      '<td class="xdr-td">'+(c.cheieLipsa.length?esc(c.cheieLipsa.map(_xdrCatL).join(', ')):(r.poateConfirma?'—':(isEN?'(batch records only resistances)':'(lotul contine doar rezistentele)')))+'</td></tr>';
  });
  return h+'</tbody></table></div></div>';
}

// ── Tab: multirezistenta (MDR) ──
// Cifrele pentru analiza trimestriala, nu pentru DSP. Vezi nota de la `xdrMDRSummary`.
// 1.2 (comparatia cu CPIAAM 14.27) - „nesensibil (…)” din amrNsShort: cu EUCAST (implicit) motorul numara doar R (amrClassIRule, 1.0),
// iar textul spunea „R sau I”; legenda de deasupra o spunea corect.
function _xdrTabMDR(d,isEN){
  if(!d.total)return '<div class="es"><p>'+(isEN?'No isolate for the period.':'Niciun izolat pe perioada.')+'</p></div>';
  var s=xdrMDRSummary(d);
  var T=s.total;

  var h='<div class="ib inf"><span>'+
    (isEN?'<strong>These figures are for your own quarterly analysis, not for the public health authority.</strong> A single MDR case is not reported on its own — it is reported as an outbreak, when there are at least two healthcare-associated cases with an epidemiological link. What is counted here is <strong>at least MDR</strong>: non-susceptible ('+amrNsShort(true)+') in three or more antimicrobial categories, which by definition also covers XDR and PDR.'
         :'<strong>Cifrele de aici sunt pentru analiza proprie, trimestriala, nu pentru '+esc(phDir('n'))+'.</strong> Un caz MDR NU se raporteaza la '+esc(phDir('n'))+', oricate ar fi. Se raporteaza FOCARUL, si numai daca exista cel putin doua cazuri IAAM cu legatura epidemiologica intre ele — si atunci din modulul Focare, nu de aici. Se numara <strong>cel putin MDR</strong>: nesensibil ('+amrNsShort(false)+') in trei sau mai multe categorii antimicrobiene, ceea ce prin definitie acopera si XDR, si PDR.')+
    '</span></div>';

  h+='<div class="kg">'+
    // 1.0+ J5b - „Cel putin MDR” e cardul plin al filei MDR (aprobat de user la 03.12.2026; fila alertelor nu are card plin); neutru
    '<div class="kc'+kcState('n')+' k-main">'+kcIco('microscope')+'<div class="kl">'+(isEN?'AT LEAST MDR':'CEL PUTIN MDR')+'</div><div class="kv">'+T.mdrPlus+'</div><div class="ks">'+
      (T.pct!==null?fnd(T.pct,1)+' %'+(isEN?' of the classified isolates':' din izolatele clasificate'):(isEN?'no classifiable isolate':'niciun izolat clasificabil'))+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('microscope')+'<div class="kl">'+(isEN?'MDR (exclusive)':'MDR (clasa exclusiva)')+'</div><div class="kv">'+T.mdr+'</div><div class="ks">'+(isEN?'without XDR / PDR':'fara XDR / PDR')+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('microscope')+'<div class="kl">'+(isEN?'CLASSIFIABLE':'CLASIFICABILE')+'</div><div class="kv">'+T.clasificate+'</div><div class="ks">'+
      (isEN?'of '+T.n+' isolates':'din '+T.n+' izolate')+'</div></div>'+
  '</div>';

  if(s.neclasificate){
    h+='<div class="ib wrn xdr-t12"><span>'+
      (isEN?'<strong>'+s.neclasificate+'</strong> '+enPl(s.neclasificate,'isolate has','isolates have')+' no Magiorakos category table for their species (streptococci, non-auris candida, C. difficile and so on). They can be neither MDR nor non-MDR, so they stay out of the denominator — otherwise the percentage would fall without anything having changed.'
           :'<strong>'+s.neclasificate+'</strong> izolat(e) sunt din specii care nu au tabel de categorii Magiorakos (streptococi, candide non-auris, C. difficile s.a.). Ele nu pot fi nici MDR, nici non-MDR, deci raman in afara numitorului — altfel procentul ar scadea fara sa se fi schimbat nimic.')+'</span></div>';
  }

  h+=_xdrMDRTable(isEN?'By organism':'Pe germen',isEN?'Organism':'Germen',s.germeni,isEN);
  h+=_xdrMDRTable(isEN?'By ward':'Pe sectie',isEN?'Ward':'Sectia',s.sectii,isEN);
  h+=_xdrMDRTable(isEN?'By specimen':'Pe produs patologic',isEN?'Specimen':'Produs',s.produse,isEN);
  return h;
}
function _xdrMDRTable(titlu,colLabel,lista,isEN){
  var randuri=lista.filter(function(b){return b.n>0});
  if(!randuri.length)return '';
  var h='<div class="pn"><div class="ph"><h3>'+titlu+'</h3></div><div class="pb xdr-scroll"><table class="dt"><thead><tr>'+
    '<th>'+colLabel+'</th><th>'+(isEN?'Isolates':'Izolate')+'</th><th>'+(isEN?'Classifiable':'Clasificabile')+'</th>'+
    '<th>'+(isEN?'At least MDR':'Cel putin MDR')+'</th><th>%</th>'+
    '<th>MDR</th><th>'+(isEN?'poss. XDR':'pos. XDR')+'</th><th>XDR</th><th>'+(isEN?'susp. PDR':'susp. PDR')+'</th><th>C. auris</th></tr></thead><tbody>';
  randuri.forEach(function(b,i){
    h+='<tr><td class="xdr-b">'+esc(b.nume)+'</td>'+
      '<td>'+b.n+'</td><td>'+b.clasificate+'</td>'+
      '<td><strong>'+b.mdrPlus+'</strong></td>'+
      '<td>'+(b.pct!==null?fnd(b.pct,1)+' %':'—')+'</td>'+
      '<td>'+(b.mdr||'—')+'</td><td>'+(b.posibil||'—')+'</td>'+
      '<td>'+(b.xdr?'<span class="bdg bdg-r">'+b.xdr+'</span>':'—')+'</td>'+
      '<td>'+(b.pdr?'<span class="bdg bdg-r">'+b.pdr+'</span>':'—')+'</td>'+
      '<td>'+(b.cauris?'<span class="bdg bdg-r">'+b.cauris+'</span>':'—')+'</td></tr>';
  });
  return h+'</tbody></table></div></div>';
}

// ── Tab: toate izolatele ──
function _xdrTabToate(d,isEN){
  if(!d.total)return '<div class="es"><p>'+(isEN?'No isolate for the period.':'Niciun izolat pe perioada.')+'</p></div>';
  // 1.2 (pagini incarcate; PLAN_AC D) - lista paginata cate 50, sus si jos (_acPagHTML); coloana „#” continua numerotarea pe paginile urmatoare
  var n=d.rezultate.length,pages=Math.max(1,Math.ceil(n/AC_PAGE_SIZE)),sig=A.year+'|'+_xdrQ+'|'+n;if(sig!==_xdrPageSig){_xdrPage=0;_xdrPageSig=sig}if(_xdrPage>pages-1)_xdrPage=pages-1;
  var off=_xdrPage*AC_PAGE_SIZE,pag=_acPagHTML(n,pages,isEN,_xdrPage,'setXdrPage','izolate','isolates');
  var h=pag+'<div class="pn"><div class="pb xdr-scroll"><table class="dt"><thead><tr>'+
    '<th>#</th><th>'+(isEN?'Bulletin':'Buletin')+'</th><th>'+(isEN?'Organism':'Microorganism')+'</th><th>'+(isEN?'Group':'Grup')+'</th>'+
    '<th>'+(isEN?'Classification':'Incadrare')+'</th><th>'+(isEN?'non-S':'non-S')+'</th><th>S</th>'+
    '<th>'+(isEN?'Tested':'Testate')+'</th><th>'+(isEN?'No. ATB':'Nr. ATB')+'</th></tr></thead><tbody>';
  d.rezultate.slice(off,off+AC_PAGE_SIZE).forEach(function(r,i){
    var c=r.clasificare;
    h+='<tr><td>'+(off+i+1)+'</td><td>'+esc(r.nr_buletin||'—')+'</td><td><i>'+esc(r.organism)+'</i>'+_xdrNatNote(c,isEN)+'</td>'+
      '<td class="xdr-td">'+esc(r.numeGrup)+'</td>'+
      '<td>'+(r.clasa?'<span class="bdg '+xdrClassCls(r.clasa)+'">'+esc(xdrClassLabel(r.clasa))+'</span>':'<span class="bdg bdg-b">—</span>')+_xdrPdr28Badge(c,isEN)+'</td>'+
      '<td>'+(c?c.catNonSensibile:'—')+'</td><td>'+(c?c.catSensibile:'—')+'</td>'+
      '<td>'+(c?c.nrTestate+'/'+c.nrTotal:'—')+'</td><td>'+r.nrTeste+'</td></tr>';
  });
  return h+'</tbody></table></div></div>'+pag;
}

// 0.19 - marcajul „posibil PDR” (Reg. (UE) 2026/2097), langa incadrare; criteriul in titlu
function _xdrPdr28Badge(c,isEN){
  if(!c||!c.pdrUE2028)return '';
  var pn=xdrPdrNames(isEN).pos;
  return ' <span class="bdg bdg-a" title="'+esc(pn.crit)+'">&#9873; '+esc(pn.et)+'</span>';
}
// v0.14 - agentii scosi din incadrare ca rezistenta naturala a speciei (XDR_INTRINSIC), sub numele germenului
function _xdrNatNote(c,isEN){
  if(!c||!c.naturale||!c.naturale.length)return '';
  var ab=[];c.naturale.forEach(function(x){if(ab.indexOf(x.ab)<0)ab.push(x.ab)});
  return '<div class="xdr-sub">'+(isEN?'Intrinsic resistance, not counted: ':'Rezistenta naturala, nenumarata: ')+esc(ab.join(', '))+'</div>';
}
const XDR_INTRINSIC_LBL={
  AMP:['ampicilina / amoxicilina','ampicillin / amoxicillin'],TIC:['ticarcilina simpla (nu ticarcilina-clavulanat)','ticarcillin alone (not ticarcillin-clavulanate)'],AMC:['amoxicilina-acid clavulanic','amoxicillin-clavulanate'],
  SAM:['ampicilina-sulbactam','ampicillin-sulbactam'],CZO:['cefalosporine gen. I (cefazolina, cefalotina, cefalexina, cefadroxil)','1st-gen. cephalosporins (cefazolin, cefalotin, cefalexin, cefadroxil)'],
  CXM:['cefuroxima','cefuroxime'],FOX:['cefamicine (cefoxitina, cefotetan)','cephamycins (cefoxitin, cefotetan)'],
  TET:['tetracicline','tetracyclines'],COL:['polimixine (colistina, polimixina B)','polymyxins (colistin, polymyxin B)'],
  FOS:['fosfomicina','fosfomycin'],CTX:['cefotaxim, ceftriaxona','cefotaxime, ceftriaxone'],
  TMP:['trimetoprim singur (nu cotrimoxazol)','trimethoprim alone (not co-trimoxazole)'],
  TETD:['tetraciclina, doxiciclina (nu minociclina)','tetracycline, doxycycline (not minocycline)'],MAC:['macrolide','macrolides'],
  QD:['quinupristina-dalfopristina','quinupristin-dalfopristin'],VAN:['vancomicina (nu teicoplanina)','vancomycin (not teicoplanin)']
};

// ── Tab: diagnostic potrivire ──
// Un antibiotic nerecunoscut iese tacit din numaratoare si poate schimba incadrarea fara nicio
// eroare — de aceea nepotrivitele se numara si se arata, nu dispar.
function _xdrTabDiagnostic(d,isEN){
  var nepot={},specii={},faraAbg=0,natur={},noiAg={};
  d.rezultate.forEach(function(r){
    if(r.clasificare){
      (r.clasificare.nepotrivite||[]).forEach(function(a){nepot[a]=(nepot[a]||0)+1});
      (r.clasificare.naturale||[]).forEach(function(x){var k=r.clasificare.specieNaturala+': '+x.ab;natur[k]=(natur[k]||0)+1});
      (r.clasificare.noi||[]).forEach(function(x){noiAg[x.ab]=(noiAg[x.ab]||0)+1});
      if(r.clasificare.clasa==='fara_abg')faraAbg++;
    }
    if(!r.grup&&r.organism&&r.organism!=='—')specii[r.organism]=(specii[r.organism]||0)+1;
  });
  var cuCl=d.rezultate.filter(function(r){return r.clasificare});
  var medieTestate=cuCl.length?cuCl.reduce(function(s,r){return s+r.clasificare.nrTestate},0)/cuCl.length:0;
  var totalNepot=Object.keys(nepot).reduce(function(s,k){return s+nepot[k]},0);
  var totalPot=cuCl.reduce(function(s,r){return s+r.nrTeste},0);
  var procNepot=totalPot?totalNepot/totalPot:0;

  var h='';
  if(cuCl.length&&(medieTestate<3||procNepot>0.4)){
    h+='<div class="ib wrn"><span>'+
      (isEN?'<strong>Careful — the antimicrobial names may not be matching.</strong> On average only <strong>'+medieTestate.toFixed(1)+'</strong> categories per isolate were recognised, and <strong>'+Math.round(procNepot*100)+'%</strong> of the results were not matched to any known antimicrobial. Classifications shown can be <strong>false negatives</strong>. Map the unrecognised names in Local antibiogram → Unrecognised names.'
           :'<strong>Atentie — denumirile de antibiotic ar putea sa nu se potriveasca.</strong> In medie doar <strong>'+medieTestate.toFixed(1)+'</strong> categorii pe izolat au fost recunoscute, iar <strong>'+Math.round(procNepot*100)+'%</strong> dintre rezultate nu s-au potrivit cu niciun antibiotic cunoscut. Incadrarile afisate pot fi <strong>fals negative</strong>. Mapeaza denumirile nerecunoscute din Antibiograma Locala → Denumiri nerecunoscute.')+'</span></div>';
  }
  h+='<div class="pn"><div class="pb">';
  var chei=Object.keys(nepot);
  if(chei.length){
    h+='<h4>'+(isEN?'Antimicrobials not in the Magiorakos tables':'Antibiotice care nu sunt in tabelele Magiorakos')+' ('+chei.length+')</h4>'+
      '<p class="xdr-note">'+(isEN?'These were ignored when classifying. Some are correct — nitrofurantoin, for instance, is not part of the Magiorakos categories.'
        :'Acestea au fost ignorate la clasificare. Unele sunt corecte — nitrofurantoina, de exemplu, nu face parte din categoriile Magiorakos.')+'</p><div class="xdr-mb14">';
    chei.sort(function(a,b){return nepot[b]-nepot[a]}).forEach(function(a){
      h+='<span class="bdg bdg-b xdr-chip">'+esc(a)+' &times;'+nepot[a]+'</span>';
    });
    h+='</div>';
  }
  var sp=Object.keys(specii);
  if(sp.length){
    h+='<h4>'+(isEN?'Species without a category table':'Specii fara tabel de categorii')+' ('+sp.length+')</h4>'+
      '<p class="xdr-note">'+(isEN?'The Magiorakos definition sets no thresholds for these — they are not classified automatically.'
        :'Definitia Magiorakos nu prevede praguri pentru ele — nu se clasifica automat.')+'</p><div class="xdr-mb14">';
    sp.sort(function(a,b){return specii[b]-specii[a]}).forEach(function(a){
      h+='<span class="bdg bdg-b xdr-chip">'+esc(a)+' &times;'+specii[a]+'</span>';
    });
    h+='</div>';
  }
  var nat=Object.keys(natur);
  if(nat.length){
    h+='<h4>'+(isEN?'Intrinsic resistance left out of the classification':'Rezistente naturale scoase din incadrare')+' ('+nat.length+')</h4>'+
      '<p class="xdr-note">'+(isEN?'Results for agents the species is naturally resistant to, as in Magiorakos 2012 (to which Regulation (EU) 2026/2097 refers). They do not count towards MDR, XDR or PDR. The list of species and agents is on the Reference tables tab.'
        :'Rezultate la agenti la care specia e rezistenta in mod natural, ca in Magiorakos 2012 (la care trimite Regulamentul (UE) 2026/2097). Nu se numara la MDR, XDR sau PDR. Lista speciilor si a agentilor e in tabul Tabele de referinta.')+'</p><div class="xdr-mb14">';
    nat.sort(function(a,b){return natur[b]-natur[a]}).forEach(function(a){
      h+='<span class="bdg bdg-b xdr-chip">'+esc(a)+' &times;'+natur[a]+'</span>';
    });
    h+='</div>';
  }
  var noiK=Object.keys(noiAg);
  if(noiK.length){
    h+='<h4>'+(isEN?'New agents, outside the Magiorakos categories':'Agenti noi, in afara categoriilor Magiorakos')+' ('+noiK.length+')</h4>'+
      '<p class="xdr-note">'+(isEN?'Newer beta-lactam/beta-lactamase inhibitor combinations and cefiderocol. They do not count towards MDR or XDR, but a susceptible result to any of them rules out PDR (Regulation (EU) 2026/2097).'
        :'Combinatiile noi de beta-lactamice cu inhibitori si cefiderocolul. Nu se numara la MDR si XDR, dar un rezultat sensibil la oricare dintre ele exclude PDR-ul (Regulamentul (UE) 2026/2097).')+'</p><div class="xdr-mb14">';
    noiK.sort(function(a,b){return noiAg[b]-noiAg[a]}).forEach(function(a){
      h+='<span class="bdg bdg-b xdr-chip">'+esc(a)+' &times;'+noiAg[a]+'</span>';
    });
    h+='</div>';
  }
  if(faraAbg){
    h+='<h4>'+(isEN?'Isolates without a usable antibiogram':'Izolate fara antibiograma interpretabila')+'</h4>'+
      '<p class="xdr-note"><strong>'+faraAbg+'</strong> '+
      (isEN?enPl(faraAbg,'isolate','isolates')+' of a covered species '+enPl(faraAbg,'has','have')+' no result that could be read as S/I/R.':'izolat(e) dintr-o specie acoperita nu au niciun rezultat care sa poata fi citit ca S/I/R.')+'</p>';
  }
  if(!chei.length&&!sp.length&&!faraAbg&&!nat.length&&!noiK.length){
    h+='<p class="xdr-note">'+(isEN?'Nothing to flag — everything was recognised.':'Nimic de semnalat — totul a fost recunoscut.')+'</p>';
  }
  return h+'</div></div>';
}

// ── Tab: tabele de referinta ──
function _xdrTabReferinta(isEN){
  var h='<div class="ib inf"><span>'+
    (isEN?'The antimicrobial categories used by the classification, per organism group, exactly as in Magiorakos et al. (ECDC/CDC 2012). The standard EUCAST/CLSI codes (AMP, CRO, MEM, CST…) are added automatically to each category, so an antibiogram exported with codes is matched too.'
         :'Categoriile antimicrobiene folosite la clasificare, pe grupuri de germeni, exact ca in Magiorakos et al. (ECDC/CDC 2012). Codurile standard EUCAST/CLSI (AMP, CRO, MEM, CST…) se adauga automat la fiecare categorie, deci se potriveste si o antibiograma exportata cu coduri.')+'</span></div>';
  Object.keys(XDR_CAT).forEach(function(g){
    h+='<div class="pn xdr-mb12"><div class="ph"><h3><i>'+esc(XDR_GROUP_NAME[g])+'</i> — '+XDR_CAT[g].length+
      (isEN?' categories':' categorii')+'</h3></div><div class="pb xdr-scroll"><table class="dt"><tbody>';
    XDR_CAT[g].forEach(function(c,i){
      var cheie=(XDR_KEY_CAT[g]||[]).indexOf(c[0])>=0;
      h+='<tr><td class="xdr-w34">'+(i+1)+'</td>'+
        '<td class="xdr-b">'+esc(_xdrCatL(c[0]))+(cheie?' <span class="bdg bdg-a">'+(isEN?'key':'cheie')+'</span>':'')+'</td>'+
        '<td class="xdr-sub">'+esc(c[1].slice(0,8).join(', '))+(c[1].length>8?' …':'')+'</td></tr>';
    });
    h+='</tbody></table></div></div>';
  });
  // v0.14 - rezistentele naturale, ca sa poata fi verificate pe document (vezi XDR_INTRINSIC)
  h+='<div class="pn xdr-mb12"><div class="ph"><h3>'+(isEN?'Intrinsic resistance (not counted)':'Rezistente naturale (nenumarate)')+'</h3></div><div class="pb xdr-scroll">'+
    '<p class="xdr-note">'+(isEN?'Agents the species is naturally resistant to. Their results are left out of MDR, XDR and PDR; a category made only of such agents is not counted for that species, nor required as a key category. The table follows the EUCAST Expected Resistant Phenotypes, version 1.2 (January 2023), for the agents that are in the Magiorakos tables.'
      :'Agentii la care specia e rezistenta in mod natural. Rezultatele lor nu intra la MDR, XDR si PDR; o categorie formata numai din astfel de agenti nu se numara pentru specia respectiva si nu se cere ca categorie-cheie. Tabelul urmeaza EUCAST Expected Resistant Phenotypes, versiunea 1.2 (ianuarie 2023), pentru agentii din tabelele Magiorakos.')+'</p>'+
    '<table class="dt"><tbody>';
  XDR_INTRINSIC.forEach(function(rd){
    h+='<tr><td class="xdr-b xdr-nw"><i>'+esc(rd[2])+'</i> <span class="xdr-subn">'+esc(rd[4])+'</span></td><td class="xdr-t12">'+
      esc(rd[3].map(function(cod){return XDR_INTRINSIC_LBL[cod][isEN?1:0]}).join('; '))+'</td></tr>';
  });
  h+='</tbody></table></div></div>';
  h+='<div class="ib inf xdr-t12"><span>'+
    (isEN?'A category marked <strong>key</strong> must have been tested before XDR or PDR can be confirmed. Without the last-line categories there is no way to say the isolate is non-susceptible to everything but two.'
         :'O categorie marcata <strong>cheie</strong> trebuie sa fi fost testata ca sa se poata confirma XDR sau PDR. Fara categoriile de ultima linie nu se poate afirma ca izolatul e nesensibil la tot in afara de cel mult doua.')+'</span></div>';
  return h;
}

// Numele sectiei. Importul de laborator stocheaza `section` fie ca id din configurare, fie ca TEXT
// BRUT cand nu a gasit potrivirea — acelasi tratament ca in raportul microbiologic.
function _xdrSecName(v){
  if(typeof micNumeSectie==='function')return micNumeSectie(v);
  if(!v)return CFG.lang==='en'?'(unspecified)':'(nespecificat)';
  var g=(CFG.sections||[]).find(function(x){return x.id===v});
  return g?rSec(v):String(v);
}

// ═══════════════════════════════════════════════════════════════
// REGISTRUL — tab, dialog, salvare
// ═══════════════════════════════════════════════════════════════
// 1.0 G3-c (D-I4) - clasa unei alerte e scrisa la salvare si e ce s-a raportat: nu se migreaza. Cand clasa calculata acum pentru izolatul
// ei (iso_key) e alta, randul o spune sub insigna, fara sa schimbe inregistrarea. `dAn` = rularea pe tot anul (xdrRun(an,0)).
function xdrAlertClassNow(r,dAn){
  if(!r||!r.iso_key||!dAn||!dAn.rezultate)return null;
  var x=dAn.rezultate.find(function(z){return z.iso_key===r.iso_key});
  var c=x&&x.clasificare&&x.clasificare.clasa;
  return (c&&r.clasa&&c!==r.clasa)?c:null;
}
// 1.2+ (Play) - alertele cu acelasi germen, la pacienti internati in acelasi timp (xdrPlayGroups); mai multe grupuri = pastile. Fara suprapuneri: nimic
var _xdrPlayI=0;
function _xdrPlayGo(i){_xdrPlayI=i;render()}
function _xdrPlayHTML(alerte,isEN){
  var G=xdrPlayGroups(alerte,A.year);if(!G.length)return plcHTML('xdr-play',null);
  if(_xdrPlayI>=G.length)_xdrPlayI=0;
  return (G.length>1?tabBar(G.map(function(g,i){return {id:i,label:esc(g.org),n:g.P.length,onclick:'_xdrPlayGo('+i+')'}}),_xdrPlayI,'pill','tb-inline'):'')+plcHTML('xdr-play',xdrPlay(G[_xdrPlayI],A.year,isEN));
}
function _xdrTabRegistru(alerte,isEN,dAn){
  if(!alerte.length){
    return '<div class="es"><p>'+(isEN?'The alert register is empty for ':'Registrul de alerte e gol pentru ')+A.year+'.</p>'+
      '<p class="xdr-note">'+(isEN?'Entries are added from the “To report to '+esc(cpv('authorities.publicHealthDir'))+'” tab, with the classification already filled in — or by hand, for a case that did not come through the laboratory import.'
        :'Inregistrarile se adauga din tabul „De raportat la '+esc(phDir('n'))+'", cu incadrarea deja completata — sau manual, pentru un caz care nu a venit prin importul de laborator.')+'</p>'+
      '<button class="btn bp" onclick="xdrEditAlert()">+ '+(isEN?'Add alert':'Adauga alerta')+'</button></div>';
  }
  var h='<div class="xdr-bar">'+
    '<button class="btn bo bsm" onclick="xdrExportRegistru()">'+(isEN?'Download the register (Excel)':'Descarca registrul (Excel)')+'</button>'+
    '<button class="btn bp" onclick="xdrEditAlert()">+ '+(isEN?'Add alert':'Adauga alerta')+'</button></div>';
  h+=_xdrPlayHTML(alerte,isEN);
  h+='<div class="pn"><div class="pb xdr-scroll"><table class="dt"><thead><tr>'+
    '<th>#</th><th>'+(isEN?'Initials':'Initiale')+'</th><th>'+(isEN?'Organism':'Microorganism')+'</th><th>'+(isEN?'Class':'Incadrare')+'</th>'+
    '<th>'+(isEN?'Ward':'Sectia')+'</th><th>'+(isEN?'Sampled':'Recoltat')+'</th><th>'+(isEN?'Reported to '+esc(cpv('authorities.publicHealthDir')):'Raportat la '+esc(phDir('n')))+'</th>'+
    '<th>'+(isEN?'Status':'Status')+'</th><th>'+(isEN?'Actions':'Actiuni')+'</th></tr></thead><tbody>';
  alerte.slice().sort(function(a,b){return (b.date_sample||'').localeCompare(a.date_sample||'')}).forEach(function(r,i){
    h+='<tr><td>'+(i+1)+'</td>'+
      '<td><strong>'+esc(r.initials||'—')+'</strong>'+(r.age?'<br><span class="xdr-sub">'+esc(String(r.age))+(r.sex?' · '+esc(r.sex):'')+'</span>':'')+'</td>'+
      '<td><i>'+esc(r.organism||'—')+'</i></td>'+
      '<td><span class="bdg '+xdrClassCls(r.clasa)+'">'+esc(_xdrAlertLabel(r))+'</span>'+
        (function(c){return c?'<br><span class="xdr-sub">'+(isEN?'Class under the current rule: ':'Incadrarea dupa regula de acum: ')+esc(xdrClassLabel(c))+'</span>':''})(xdrAlertClassNow(r,dAn))+'</td>'+
      '<td class="xdr-td">'+esc(_xdrSecName(r.section))+'</td>'+
      '<td class="xdr-td">'+(r.date_sample?esc(fmtDate(r.date_sample)):'—')+'</td>'+
      // Badge, nu text rosu: `--red` pe fundal de card da 3,76 in modul luminos, sub prag.
      // Perechea din `.bdg-r` e proiectata pentru asta si se inverseaza corect in modul intunecat.
      '<td class="xdr-td">'+(r.date_dsp?esc(fmtDate(r.date_dsp)):'<span class="bdg bdg-r">'+(isEN?'not reported':'neraportat')+'</span>')+'</td>'+
      '<td><span class="bdg '+xdrStatusCls(r.status)+'">'+esc(xdrStatusLabel(r.status))+'</span></td>'+
      '<td class="act"><button onclick="xdrEditAlert('+_jsArg(r.id)+')" title="'+T('btn_edit')+'">&#9998;</button>'+
        '<button onclick="delRec(\'ipc_registry\','+_jsArg(r.id)+')" title="'+T('btn_delete')+'">'+ico('trash-2','solo')+'</button></td></tr>';
  });
  return h+'</tbody></table></div></div>';
}

// Pre-completeaza o inregistrare noua din izolatul clasificat, apoi deschide dialogul.
async function xdrAddAlert(isoKey){
  var d=_xdrData;
  if(!d){render();return}
  var r=d.rezultate.find(function(x){return x.iso_key===isoKey});
  if(!r){alert(_M('Izolatul nu mai exista in lista. Reincarca pagina.'));return}
  xdrEditAlert(null,r);
}

async function xdrEditAlert(id,pre){
  const isEN=CFG.lang==='en';
  let r=id?(await ga('ipc_registry')).find(function(x){return x.id===id}):null;if(r)_editRemember('ipc_registry',r);   // v13.98
  if(!r){
    // `getCurrentUser()` intoarce „Necunoscut" cand nu s-a ales inca un utilizator. Acel cuvant NU
    // are ce cauta in rubrica „persoana care a validat datele" din registrul trimis la DSP — mai
    // bine gol, ca sa se vada ca trebuie completat.
    var uz=(typeof getCurrentUser==='function')?getCurrentUser():'';
    if(uz==='Necunoscut'||uz==='Unknown')uz='';
    r={status:'initial',localitate:'',unitate:CFG.hospital_name||'',validat_de:uz};
    if(pre){
      r.iso_key=pre.iso_key;r.nr_buletin=pre.nr_buletin;r.organism=pre.organism;
      r.initials=pre.patient_initials||'';
      r.clasa=pre.clasa;r.section=pre.section;r.sample_type=pre.sample_type;r.date_sample=pre.date;
      r.cat_sensibile=pre.clasificare?pre.clasificare.catSensibile:null;
      r.cat_testate=pre.clasificare?pre.clasificare.nrTestate:null;
      r.iaam=pre.iaam_case_id?'IAAM':'';
      r.iaam_case_id=pre.iaam_case_id||null;
    }
  }
  const opt=function(arr,sel){return arr.map(function(o){return '<option value="'+o.v+'"'+(sel===o.v?' selected':'')+'>'+esc(CFG.lang==='en'?o.en:o.ro)+'</option>'}).join('')};
  const catOpts=(typeof IAAM_CATS!=='undefined'?IAAM_CATS:[]).map(function(g){
    return '<optgroup label="'+esc(g.g)+'">'+g.items.map(function(it){
      return '<option value="'+esc(it.c)+'"'+(r.cod_iaam===it.c?' selected':'')+'>'+esc(iaamCodeShow(it.c)+' — '+it.n)+'</option>'}).join('')+'</optgroup>';
  }).join('');

  openM(id?(isEN?'Edit alert':'Editare alerta'):(isEN?'New alert in the register':'Alerta noua in registru'),
    // Ce vine din motor — se arata, dar se poate corecta: incadrarea o valideaza epidemiologul.
    '<div class="ib inf xdrd-fs12"><span>'+
      (isEN?'The fields filled in from the antibiogram can be corrected — the classification is validated by the epidemiologist, the engine only proposes it. Patient identification stays at initials, age and sex; the application never stores names or the personal numeric code.'
           :'Campurile completate din antibiograma se pot corecta — incadrarea o valideaza medicul epidemiolog, motorul doar o propune. Identificarea pacientului ramane la initiale, varsta si sex; aplicatia nu stocheaza niciodata numele si nici CNP-ul.')+'</span></div>'+

    // Ce vine din motor si NU se editeaza: legatura cu izolatul (dupa care se vede in tabelul de
    // detectie ca alerta e deja inscrisa) si cele doua numere care ajung in coloanele `[auto]` ale
    // registrului. La o inregistrare noua nu exista `vechi` din care sa fie pastrate, deci trebuie
    // sa treaca prin formular — altfel se pierd tacut si aceeasi alerta s-ar putea adauga de doua ori.
    '<input type="hidden" id="f-xa-isokey" value="'+esc(r.iso_key||'')+'">'+
    '<input type="hidden" id="f-xa-catS" value="'+esc(r.cat_sensibile!=null?String(r.cat_sensibile):'')+'">'+
    '<input type="hidden" id="f-xa-catT" value="'+esc(r.cat_testate!=null?String(r.cat_testate):'')+'">'+
    '<input type="hidden" id="f-xa-iaamid" value="'+esc(r.iaam_case_id||'')+'">'+
    '<div class="fr3"><div class="fg"><label>'+(isEN?'Classification':'Incadrare')+' *</label><select id="f-xa-clasa">'+
      ['XDR','PDR','CAURIS'].map(function(c){return '<option value="'+c+'"'+(r.clasa===c?' selected':'')+'>'+esc(xdrClassLabel(c))+'</option>'}).join('')+'</select></div>'+
      '<div class="fg"><label>'+(isEN?'Organism':'Microorganism')+' *</label><input id="f-xa-org" value="'+esc(r.organism||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Laboratory bulletin':'Buletin laborator')+'</label><input id="f-xa-bul" value="'+esc(r.nr_buletin||'')+'"></div></div>'+
    // v0.14 - Reg. (UE) 2026/2097: PDR-ul se confirma la laboratorul de referinta; bifa se pastreaza doar pentru clasa PDR
    '<div class="fg"><label class="xdrd-dflex-aicenter-g6-textnone-lett0"><input type="checkbox" id="f-xa-pdrconf"'+(r.pdr_confirmat?' checked':'')+'> '+
      (isEN?'PDR confirmed by the reference laboratory (Regulation (EU) 2026/2097)':'PDR confirmat de laboratorul de referinta (Regulamentul (UE) 2026/2097)')+'</label></div>'+

    '<div class="fr3"><div class="fg"><label>'+(isEN?'Initials':'Initiale')+'</label><input id="f-xa-ini" value="'+esc(r.initials||'')+'" placeholder="A.B."></div>'+
      '<div class="fg"><label>'+(isEN?'Age':'Varsta')+'</label><input type="number" id="f-xa-age" value="'+esc(r.age!=null?String(r.age):'')+'" min="0" max="120"></div>'+
      '<div class="fg"><label>'+(isEN?'Sex':'Sex')+'</label><select id="f-xa-sex"><option value="">—</option>'+
        ['M','F'].map(function(s){return '<option value="'+s+'"'+(r.sex===s?' selected':'')+'>'+s+'</option>'}).join('')+'</select></div></div>'+

    '<div class="fr"><div class="fg"><label>'+(isEN?'Ward of detection':'Sectia de depistare')+'</label><select id="f-xa-sec"><option value="">—</option>'+
      secOptsGrouped(_xdrSecId(r.section))+'</select></div>'+
      '<div class="fg"><label>'+(isEN?'Ward of admission':'Sectia de internare')+'</label><select id="f-xa-secadm"><option value="">—</option>'+
      secOptsGrouped(r.section_adm||'')+'</select></div></div>'+

    '<div class="fr3"><div class="fg"><label>'+(isEN?'Sample type / site':'Tip proba / localizare')+'</label><input id="f-xa-proba" value="'+esc(r.sample_type||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Sampling date':'Data recoltarii')+'</label><input type="date" id="f-xa-dsample" value="'+esc(r.date_sample||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Validation date':'Data validarii probei')+'</label><input type="date" id="f-xa-dvalid" value="'+esc(r.date_valid||'')+'"></div></div>'+

    '<div class="fr3"><div class="fg"><label>'+(isEN?'Admission date':'Data internarii')+'</label><input type="date" id="f-xa-dadm" value="'+esc(r.date_admission||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Symptom onset':'Data debut simptomatologie')+'</label><input type="date" id="f-xa-donset" value="'+esc(r.date_onset||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Discharge date':'Data externarii')+'</label><input type="date" id="f-xa-ddisch" value="'+esc(r.date_discharge||'')+'"></div></div>'+

    '<div class="fr3"><div class="fg"><label>'+(isEN?'HAI / non-HAI':'IAAM / non-IAAM')+'</label><select id="f-xa-iaam"><option value="">—</option>'+
      '<option value="IAAM"'+(r.iaam==='IAAM'?' selected':'')+(isEN?'>HAI</option><option value="non-IAAM"':'>IAAM</option><option value="non-IAAM"')+(r.iaam==='non-IAAM'?' selected':'')+(isEN?'>non-HAI</option>':'>non-IAAM</option>')+
      '<option value="colonizare"'+(r.iaam==='colonizare'?' selected':'')+'>'+(isEN?'colonisation':'colonizare')+'</option></select></div>'+
      '<div class="fg"><label>'+(isEN?'Clinical form':'Forma clinica')+'</label><input id="f-xa-forma" value="'+esc(r.forma_clinica||'')+'" placeholder="'+(isEN?'infection / colonisation, site':'infectie / colonizare, localizare')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Isolated (yes/no)':'Izolat (da/nu)')+'</label><select id="f-xa-izolat"><option value="">—</option>'+
        '<option value="da"'+(r.izolat==='da'?' selected':'')+'>'+(isEN?'yes':'da')+'</option><option value="nu"'+(r.izolat==='nu'?' selected':'')+'>'+(isEN?'no':'nu')+'</option></select></div></div>'+

    '<div class="fr"><div class="fg"><label>'+(isEN?'HAI diagnosis code (European Decision)':'COD diagnostic IAAM (Decizia Europeana)')+'</label>'+
      '<select id="f-xa-cod"><option value="">—</option>'+catOpts+'</select></div>'+
      // Originile sunt un OBIECT cheie->eticheta, nu o lista — se citesc cu `optsO`, ca in fisa IAAM (1.2: originLabels, in limba interfetei).
      '<div class="fg"><label>'+(isEN?'Origin of the HAI':'Originea IAAM')+'</label><select id="f-xa-orig"><option value="">—</option>'+
        optsO(originLabels(isEN),r.origine)+'</select></div></div>'+

    '<div class="fr3"><div class="fg"><label>'+(isEN?'Source (known/unknown)':'Sursa infectiei')+'</label><input id="f-xa-sursa" value="'+esc(r.sursa||'')+'" placeholder="'+(isEN?'known / unknown':'cunoscuta / necunoscuta')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Suspected transmission route':'Calea de transmitere suspicionata')+'</label><input id="f-xa-cale" value="'+esc(r.cale||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'No. of contacts':'Nr. total contacti')+'</label><input type="number" id="f-xa-contacti" value="'+esc(r.nr_contacti!=null?String(r.nr_contacti):'')+'" min="0"></div></div>'+

    '<div class="fr3"><div class="fg"><label>'+(isEN?'Population at risk':'Populatie la risc')+'</label><input id="f-xa-risc" value="'+esc(r.populatie_risc||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Outcome':'Stare')+'</label><input id="f-xa-stare" value="'+esc(r.stare||'')+'" placeholder="'+(isEN?'improved / transferred / deceased':'ameliorat / transferat / decedat')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Locality':'Localitate')+'</label><input id="f-xa-loc" value="'+esc(r.localitate||'')+'"></div></div>'+

    '<div class="fr3"><div class="fg"><label>'+(isEN?'Status':'Status')+' *</label><select id="f-xa-status">'+opt(XDR_STATUS,r.status||'initial')+'</select></div>'+
      '<div class="fg"><label>'+(isEN?'First reported to '+esc(cpv('authorities.publicHealthDir')):'Data raportarii initiale la '+esc(phDir('n')))+'</label><input type="date" id="f-xa-ddsp" value="'+esc(r.date_dsp||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Monitoring ended':'Data incheierii monitorizarii')+'</label><input type="date" id="f-xa-dclose" value="'+esc(r.date_close||'')+'"></div></div>'+

    '<div class="fr"><div class="fg"><label>'+(isEN?'Validated by':'Numele persoanei care a validat datele')+'</label><input id="f-xa-validat" value="'+esc(r.validat_de||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Health unit':'Unitate sanitara')+'</label><input id="f-xa-unit" value="'+esc(r.unitate||'')+'"></div></div>'+

    '<div class="fg"><label>'+(isEN?'Other notes':'Alte observatii')+'</label><textarea id="f-xa-obs" rows="2">'+esc(r.observatii||'')+'</textarea></div>',

  '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'+
  '<button class="btn bp" onclick="xdrSaveAlert('+_jsArg(id||null)+')">'+T('btn_save')+'</button>');
  setTimeout(function(){attachDirtyTracking()},60);
}
// Sectia din izolat poate fi id de configurare sau TEXT BRUT din fisierul de laborator (importul
// il pastreaza ca atare cand nu gaseste potrivirea). Selectorul lucreaza pe id-uri, deci textul
// brut se incearca intai pe numele sectiilor configurate; daca nici asa nu se potriveste, ramane
// gol, ca userul sa aleaga. Fara pasul asta, dialogul aparea cu sectia goala desi tabelul de
// deasupra o afisa — arata ca o pierdere de date.
function _xdrSecId(v){
  if(!v)return '';
  var secs=CFG.sections||[];
  if(secs.some(function(x){return x.id===v}))return v;
  var n=String(v).trim().toLowerCase();
  var g=secs.find(function(x){return String(x.name||'').trim().toLowerCase()===n});
  return g?g.id:'';
}

async function xdrSaveAlert(id){
  const isEN=CFG.lang==='en';
  const v=function(i){var e=document.getElementById(i);return e?e.value:''};
  const org=v('f-xa-org').trim();
  if(!org){alert(_M('Completeaza microorganismul.'));return}
  // Salvarile care reconstruiesc obiectul trebuie sa pastreze campurile interne ale celui existent
  // (regula din CLAUDE.md) — altfel `iso_key` se pierde si alerta se poate adauga a doua oara din
  // tabul de detectie, ca si cum nu ar fi fost inscrisa niciodata.
  if(id&&!(await _editCheckConflict('ipc_registry',id)))return;   // v13.98
  const vechi=id?(await ga('ipc_registry')).find(function(x){return x.id===id}):null;
  const dSample=v('f-xa-dsample');
  const rec=Object.assign({},vechi||{},{
    id:id||undefined,
    kind:'amr_alert',
    // Anul vine din data proprie a inregistrarii, nu din bara de sus (regula din CLAUDE.md).
    year:yearOfDate(dSample||v('f-xa-ddsp')||todayISO(),A.year),
    iso_key:v('f-xa-isokey')||'',
    iaam_case_id:v('f-xa-iaamid')||null,
    cat_sensibile:v('f-xa-catS')!==''?+v('f-xa-catS'):null,
    cat_testate:v('f-xa-catT')!==''?+v('f-xa-catT'):null,
    clasa:v('f-xa-clasa'),
    pdr_confirmat:v('f-xa-clasa')==='PDR'&&!!(document.getElementById('f-xa-pdrconf')||{}).checked,
    organism:org,
    nr_buletin:v('f-xa-bul').trim(),
    initials:v('f-xa-ini').trim(),
    age:v('f-xa-age')!==''?+v('f-xa-age'):null,
    sex:v('f-xa-sex'),
    section:v('f-xa-sec'),
    section_adm:v('f-xa-secadm'),
    sample_type:v('f-xa-proba').trim(),
    date_sample:dSample,
    date_valid:v('f-xa-dvalid'),
    date_admission:v('f-xa-dadm'),
    date_onset:v('f-xa-donset'),
    date_discharge:v('f-xa-ddisch'),
    iaam:v('f-xa-iaam'),
    forma_clinica:v('f-xa-forma').trim(),
    izolat:v('f-xa-izolat'),
    cod_iaam:v('f-xa-cod'),
    origine:v('f-xa-orig'),
    sursa:v('f-xa-sursa').trim(),
    cale:v('f-xa-cale').trim(),
    nr_contacti:v('f-xa-contacti')!==''?+v('f-xa-contacti'):null,
    populatie_risc:v('f-xa-risc').trim(),
    stare:v('f-xa-stare').trim(),
    localitate:v('f-xa-loc').trim(),
    status:v('f-xa-status'),
    date_dsp:v('f-xa-ddsp'),
    date_close:v('f-xa-dclose'),
    date_update:todayISO(),
    validat_de:v('f-xa-validat').trim(),
    unitate:v('f-xa-unit').trim(),
    observatii:v('f-xa-obs').trim()
  });
  if(!id)delete rec.id;
  await pt('ipc_registry',rec);
  toastSaved();
  closeM();render();
}

// ═══════════════════════════════════════════════════════════════
// EXPORTURI EXCEL
// ═══════════════════════════════════════════════════════════════
// Antetul registrului, exact cum il cere DSP. Ultimele trei coloane sunt adaugate de aplicatie si
// marcate `[auto]`, ca sa se vada ca nu fac parte din formularul oficial.
const XDR_REG_HEADER=['Nr. Crt.','Data raportarii initiale la DSP','STATUS (initial/ in monitorizare/ inchis)',
  'Data ultimei actualizari','Data incheierii monitorizarii','LOCALITATE','UNITATE SANITARA',
  'SECTIE (de internare)','SECTIE (de depistare)','MICROORGANISM','INITIALE','VARSTA','SEX',
  'DATA INTERNARII','Data debut simptomatologie','Semne','Simptome','Forma clinica',
  'Data recoltarii probei','Data validarii probei','TIP PROBA/ LOCALIZARE','IAAM/ non-IAAM',
  'COD diagnostic IAAM conform Deciziei Europene','Denumire DIAGNOSTIC IAAM','ORIGINEA IAAM',
  'Sursa infectiei (cunoscut/ necunoscut)','Calea de transmitere suspicionata','Nr. total contacti',
  'Populatie la risc','Izolat (da/nu)','DATA EXTERNARE','STARE','ALTE OBSERVATII',
  'Numele persoanei care a validat datele','[auto] INCADRARE','[auto] Cod cerere laborator',
  '[auto] Categorii sensibile / testate'];
// Acelasi antet, in engleza, pentru exportul din interfata in engleza. Aceeasi ordine si acelasi numar
// de coloane (randurile se completeaza pe index).
// 0.28 - functie: autoritatea vine din profilul de tara (cpv), citita la export, nu la incarcare.
// 0.39 T2 - antetul romanesc al registrului: forma oficiala de mai sus, cu autoritatea din phDir pe pozitia 1 (in editia RO tot „DSP”)
function xdrRegHeaderRo(){var h=XDR_REG_HEADER.slice();h[1]='Data raportarii initiale la '+phDir('n');return h}
function xdrRegHeaderEn(){return ['No.','Date first reported to '+cpv('authorities.publicHealthDir'),'STATUS (initial/ under monitoring/ closed)',
  'Date of last update','Date monitoring ended','LOCALITY','HEALTH UNIT',
  'WARD (of admission)','WARD (of detection)','MICROORGANISM','INITIALS','AGE','SEX',
  'ADMISSION DATE','Symptom onset date','Signs','Symptoms','Clinical form',
  'Sampling date','Sample validation date','SAMPLE TYPE/ SITE','HAI/ non-HAI',
  'HAI diagnosis CODE per the European Decision','HAI DIAGNOSIS name','HAI ORIGIN',
  'Source of infection (known/ unknown)','Suspected transmission route','Total no. of contacts',
  'Population at risk','Isolated (yes/no)','DISCHARGE DATE','OUTCOME','OTHER NOTES',
  'Name of the person who validated the data','[auto] CLASSIFICATION','[auto] Laboratory request code',
  '[auto] Susceptible / tested categories']}

function _xdrCatName(cod){
  if(!cod||typeof IAAM_CATS==='undefined')return '';
  for(var i=0;i<IAAM_CATS.length;i++){
    var it=IAAM_CATS[i].items.find(function(x){return x.c===cod});
    if(it)return it.n;
  }
  return '';
}
// In inregistrare se salveaza CHEIA originii, ca in fisa IAAM; in registrul trimis la DSP trebuie
// sa ajunga eticheta, nu cheia interna.
function _xdrOriginLabel(k){return originLabel(k,CFG.lang==='en')}   // 1.2 - in limba interfetei (ORIGIN_LABELS, config.js)
function _xdrXlsxReady(){
  if(typeof XLSX==='undefined'){
    alert(_M('Biblioteca de export Excel nu s-a incarcat. Verifica legatura la internet si reincarca aplicatia.'));
    return false;
  }
  return true;
}
function _xdrSaveXlsx(aoa,sheetName,fileBase){
  var ws=XLSX.utils.aoa_to_sheet(aoa);
  var wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,sheetName);
  XLSX.writeFile(wb,fileBase+'_'+todayISO().replace(/-/g,'')+'.xlsx');
}

// Registrul propriu-zis — ce s-a inscris si se urmareste.
async function xdrExportRegistru(){
  if(!_xdrXlsxReady())return;
  try{
    var alerte=await xdrAlerts(A.year);
    if(!alerte.length){alert(_M('Registrul de alerte e gol pentru anul curent.'));return}
    var randuri=alerte.slice().sort(function(a,b){return (a.date_sample||'').localeCompare(b.date_sample||'')})
      .map(function(r,i){
        var a=new Array(XDR_REG_HEADER.length).fill('');
        a[0]=i+1;
        a[1]=r.date_dsp?fmtDate(r.date_dsp):'';
        a[2]=xdrStatusLabel(r.status);
        a[3]=r.date_update?fmtDate(r.date_update):'';
        a[4]=r.date_close?fmtDate(r.date_close):'';
        a[5]=r.localitate||'';
        a[6]=r.unitate||CFG.hospital_name||'';
        a[7]=r.section_adm?_xdrSecName(r.section_adm):'';
        a[8]=r.section?_xdrSecName(r.section):'';
        a[9]=r.organism||'';
        a[10]=r.initials||'';
        a[11]=r.age!=null?r.age:'';
        a[12]=r.sex||'';
        a[13]=r.date_admission?fmtDate(r.date_admission):'';
        a[14]=r.date_onset?fmtDate(r.date_onset):'';
        a[17]=r.forma_clinica||'';
        a[18]=r.date_sample?fmtDate(r.date_sample):'';
        a[19]=r.date_valid?fmtDate(r.date_valid):'';
        a[20]=labSampleLabel(r.sample_type,CFG.lang==='en');
        a[21]=CFG.lang==='en'?({'IAAM':'HAI','non-IAAM':'non-HAI','colonizare':'colonisation'}[r.iaam]||r.iaam||''):(r.iaam||'');
        a[22]=iaamCodeShow(r.cod_iaam||'');   // 1.0 G0-b (N6): codul ECDC cu fisa ECDC
        a[23]=_xdrCatName(r.cod_iaam);
        a[24]=_xdrOriginLabel(r.origine);
        a[25]=r.sursa||'';
        a[26]=r.cale||'';
        a[27]=r.nr_contacti!=null?r.nr_contacti:'';
        a[28]=r.populatie_risc||'';
        a[29]=CFG.lang==='en'?({da:'yes',nu:'no'}[r.izolat]||r.izolat||''):(r.izolat||'');
        a[30]=r.date_discharge?fmtDate(r.date_discharge):'';
        a[31]=r.stare||'';
        a[32]=r.observatii||'';
        a[33]=r.validat_de||'';
        a[34]=_xdrAlertLabel(r);
        a[35]=r.nr_buletin||'';
        a[36]=(r.cat_sensibile!=null&&r.cat_testate!=null)?(r.cat_sensibile+' / '+r.cat_testate):'';
        return a;
      });
    _xdrSaveXlsx([CFG.lang==='en'?xdrRegHeaderEn():xdrRegHeaderRo()].concat(randuri),(CFG.lang==='en'?'Alert register':'Registru alerte'),(CFG.lang==='en'?'Alert_register_XDR_PDR_Cauris_':'Registru_alerte_XDR_PDR_Cauris_')+A.year);
  }catch(e){errAlert(e,'Nu am putut exporta registrul de alerte.','Could not export the alert register.')}
}

// Alertele detectate acum, in acelasi format — pentru cazul in care nu s-au inscris inca in registru.
async function xdrExportAlerte(){
  if(!_xdrXlsxReady())return;
  try{
    var d=_xdrData;
    if(!d){render();return}
    var rap=d.rezultate.filter(function(r){return r.raportabil});
    if(!rap.length){alert(_M('Nu exista cazuri de raportat pe perioada selectata.'));return}
    var randuri=rap.map(function(r,i){
      var c=r.clasificare;
      var a=new Array(XDR_REG_HEADER.length).fill('');
      a[0]=i+1;
      a[2]=xdrStatusLabel('initial');
      a[6]=CFG.hospital_name||'';
      a[8]=r.section?_xdrSecName(r.section):'';
      a[9]=r.organism||'';
      a[18]=r.date?fmtDate(r.date):'';
      a[20]=labSampleLabel(r.sample_type,CFG.lang==='en');
      a[21]=r.iaam_case_id?(CFG.lang==='en'?'HAI':'IAAM'):'';
      a[32]=r.motiv||'';
      a[34]=xdrClassLabel(r.clasa);
      a[35]=r.nr_buletin||'';
      a[36]=c?(c.catSensibile+' / '+c.nrTestate):'';
      return a;
    });
    _xdrSaveXlsx([CFG.lang==='en'?xdrRegHeaderEn():xdrRegHeaderRo()].concat(randuri),(CFG.lang==='en'?'Alerts to report':'Alerte de raportat'),(CFG.lang==='en'?'Alerts_XDR_PDR_Cauris_':'Alerte_XDR_PDR_Cauris_')+A.year);
  }catch(e){errAlert(e,'Nu am putut exporta alertele.','Could not export the alerts.')}
}

// Solicitarea catre laborator — ce categorii lipsesc ca sa se poata incadra.
async function xdrExportPosibil(){
  if(!_xdrXlsxReady())return;
  try{
    var d=_xdrData;
    if(!d){render();return}
    var pos=d.rezultate.filter(function(r){return r.clasa==='posibil_XDR'});
    if(!pos.length){alert(_M('Nu exista izolate in aceasta categorie.'));return}
    var antet=CFG.lang==='en'?['No.','Laboratory bulletin','Date','Sample','Ward','Microorganism',
      'Categories tested','Key categories not tested','Additional antibiotics requested']:['Nr.','Buletin laborator','Data','Proba','Sectia','Microorganism',
      'Categorii testate','Categorii-cheie netestate','Antibiotice suplimentare solicitate'];
    var randuri=pos.map(function(r,i){
      var c=r.clasificare;
      return [i+1,r.nr_buletin||'',r.date?fmtDate(r.date):'',labSampleLabel(r.sample_type,CFG.lang==='en'),
        r.section?_xdrSecName(r.section):'',r.organism||'',
        c.nrTestate+' / '+c.nrTotal,
        c.cheieLipsa.length?c.cheieLipsa.map(_xdrCatL).join(', '):(r.poateConfirma?'':(CFG.lang==='en'?'(batch records only resistances)':'(lotul contine doar rezistentele)')),''];
    });
    _xdrSaveXlsx([antet].concat(randuri),(CFG.lang==='en'?'Extended antibiogram':'Antibiograma extinsa'),(CFG.lang==='en'?'Extended_antibiogram_request_':'Solicitare_antibiograma_extinsa_')+A.year);
  }catch(e){errAlert(e,'Nu am putut exporta solicitarea.','Could not export the request.')}
}
