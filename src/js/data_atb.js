// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Data — ATB_LIST, MDR_OPTS, ATB_ROUTES
// ═════════════════════════════════════════════════════════════

// 1.0 G3-d (planul din INVESTIGATIE_1.0.md §6.1–6.2, aprobat de user cu schimbarea pentru calea necunoscuta) - clasele AWaRe dupa lista OMS
// „WHO Access, Watch, Reserve (AWaRe) classification of antibiotics for evaluation and monitoring of use, 2025” (publicatia B09489, 5.09.2025;
// B09489-eng.xlsx din Resurse, md5 474a75d024d774bfda692ea265efbb81, foaia „AWaRe classification 2025”: 268 de randuri, Access 93, Watch 145,
// Reserve 30). Fata de 0.44: J04AB02 rifampicina A -> W si A07AA11 rifaximina X -> W (OMS: Watch); J04AC01 izoniazida, J04AK01 pirazinamida,
// J04AK02 etambutol A -> X (lista OMS nu le clasifica). Fosfomicina J01XX01 si minociclina J01AA08 au doua randuri OMS dupa cale
// („Fosfomycin_IV” Reserve, „Fosfomycin_oral” Watch; „Minocycline_IV” Reserve, „Minocycline_oral” Watch): `awRoute` {P parenteral, O oral};
// `aw` ramane clasa parenterala, pentru afisarea fara cale (lista din Configurare). Cu cale necunoscuta, atbAWaRe da 'U': in afara procentelor.
// Restul de 75 de coduri: aceeasi clasa ca in lista 2025 (comparatia, §6.1). Testul: dev-tools/eu-tools/ref/aware_2025.json.
// 1.0 D1 (planul §14, aprobat 02.12.2026; indexul ATC/DDD al OMS „Last updated: 2026-01-20”, randurile citite de Fable, 1dc76cb) - noua coduri au DDD
// diferit pe cale, ca fosfomicina (b1): `dddRoute` {O oral, P parenteral}; `ddd` ramane valoarea afisata fara cale. Fara cale cunoscuta DDD-ul nu se
// calculeaza (gramele se spun). Randurile indexului, verbatim: J01CA01 „2 g O; 6 g P”, J01CA04 „1.5 g O; 3 g P”, J01CR02 „1.5 g O (Refers to amoxicillin);
// 3 g P (Refers to amoxicillin)”, J01DC02 „0.5 g O; 3 g P”, J01FA09 „0.5 g O; 1 g P”, J01FA10 „0.3 g O; 0.5 g P”, J01FF01 „1.2 g O; 1.8 g P”, J01MA02
// „1 g O; 0.8 g P”, J05AB06 „3 g O; 0.5 g P”.
// 1.0 D3 (planul §14, decizia userului din 02.12.2026): colistina in milioane de unitati (MU), cum da indexul OMS: J01XB01 „3 MU Inhal.powder;
// 3 MU Inhal.solution; 9 MU P”, A07AA10 „9 MU O”. `unit:'MU'` = cantitatea se introduce si se salveaza in MU (`quantity_mu`), nu in grame; nicio
// echivalenta in grame (gramele depind de sarea cantarita). Pana la 1.0: 0,3 g, fara sursa. Calea „I” (inhalator) are doza doar unde codul o da.
// 1.0 D4 (planul §14, varianta B aprobata de Fable la 02.12.2026): amfotericina B are DDD-ul dupa forma, randul indexului OMS: J02AA01 „35 mg P;
// 210 mg P (lipid formulations)”. `dddForm` {conv conventionala, lipid formele lipidice}; forma se alege in dialog (campul `formulation` al
// inregistrarii, doar la acest cod); fara forma DDD-ul nu se calculeaza si se spune (nu se ghiceste din numele produsului). `ddd` ramane cel afisat.
// 1.0 D5 (planul §14, completarea 2e Fable): formele inhalatorii au in index o doza proprie, pe forma — J01DF01 „0.225 g Inhal.solution; 4 g P”,
// J01GB01 „0.112 g Inhal.powder; 0.3 g Inhal.solution; 0.24 g P”, J01GB06 „0.59 g Inhal.solution; 1 g P”, J01MA12 „0.24 g Inhal.solution; 0.5 g O;
// 0.5 g P”. Decizia: pe calea inhalatorie (INH) DDD-ul nu se calculeaza si se spune, cu dozele indexului; `dddInhRef` {powder, solution} le tine
// doar pentru fraza (nu intra in calcul). Celelalte cai raman pe `ddd`.
const ATB_LIST=[
{get g(){return CFG.lang==='en'?'Tetracyclines (J01A)':'Tetracicline (J01A)'},items:[{a:'J01AA02',n:'Doxiciclina',ddd:0.1,aw:'A'},{a:'J01AA07',n:'Tetraciclina',ddd:1,aw:'A'},{a:'J01AA08',n:'Minociclina',ddd:0.2,aw:'R',awRoute:{P:'R',O:'W'}},{a:'J01AA12',n:'Tigeciclina',ddd:0.1,aw:'R'}]},
{get g(){return CFG.lang==='en'?'Amphenicols (J01B)':'Amfenicoli (J01B)'},items:[{a:'J01BA01',n:'Cloramfenicol',ddd:3,aw:'A'}]},
{get g(){return CFG.lang==='en'?'Beta-lactams: Penicillins (J01C)':'Beta-lactamice: Peniciline (J01C)'},items:[{a:'J01CA01',n:'Ampicilina',ddd:2,dddRoute:{O:2,P:6},aw:'A'},{a:'J01CA04',n:'Amoxicilina',ddd:1.5,dddRoute:{O:1.5,P:3},aw:'A'},{a:'J01CA08',n:'Pivmecilinam',ddd:0.6,aw:'A'},{a:'J01CA12',n:'Piperacilina',ddd:14,aw:'W'},{a:'J01CE01',n:'Benzilpenicilina',ddd:3.6,aw:'A'},{a:'J01CE02',n:'Fenoximetilpenicilina',ddd:2,aw:'A'},{a:'J01CF01',n:'Dicloxacilina',ddd:2,aw:'A'},{a:'J01CF02',n:'Cloxacilina',ddd:2,aw:'A'},{a:'J01CF04',n:'Oxacilina',ddd:2,aw:'A'},{a:'J01CF05',n:'Flucloxacilina',ddd:2,aw:'A'},{a:'J01CR01',n:'Ampicilina+Sulbactam',ddd:6,aw:'A'},{a:'J01CR02',n:'Amoxicilina+Acid clavulanic',ddd:3,dddRoute:{O:1.5,P:3},aw:'A'},{a:'J01CR05',n:'Piperacilina+Tazobactam',ddd:14,aw:'W'}]},
{get g(){return CFG.lang==='en'?'Beta-lactams: Cephalosporins (J01D)':'Beta-lactamice: Cefalosporine (J01D)'},items:[{a:'J01DB01',n:'Cefalexina',ddd:2,aw:'A'},{a:'J01DB04',n:'Cefazolina',ddd:3,aw:'A'},{a:'J01DB05',n:'Cefadroxil',ddd:2,aw:'A'},{a:'J01DC02',n:'Cefuroxima',ddd:3,dddRoute:{O:0.5,P:3},aw:'W'},{a:'J01DC04',n:'Cefaclor',ddd:1,aw:'W'},{a:'J01DD01',n:'Cefotaxima',ddd:4,aw:'W'},{a:'J01DD02',n:'Ceftazidima',ddd:4,aw:'W'},{a:'J01DD04',n:'Ceftriaxona',ddd:2,aw:'W'},{a:'J01DD08',n:'Cefixima',ddd:0.4,aw:'W'},{a:'J01DD12',n:'Cefoperazona',ddd:4,aw:'W'},{a:'J01DD13',n:'Cefpodoxima',ddd:0.4,aw:'W'},{a:'J01DD14',n:'Ceftibuten',ddd:0.4,aw:'W'},{a:'J01DD52',n:'Ceftazidima+Avibactam',ddd:6,aw:'R'},{a:'J01DI54',n:'Ceftolozana+Tazobactam',ddd:3,aw:'R'},{a:'J01DE01',n:'Cefepima',ddd:4,aw:'W'},{a:'J01DI01',n:'Ceftobiprola',ddd:1.5,aw:'R'},{a:'J01DI02',n:'Ceftarolina',ddd:1.2,aw:'R'}]},
{get g(){return CFG.lang==='en'?'Beta-lactams: Carbapenems (J01DH)':'Beta-lactamice: Carbapeneme (J01DH)'},items:[{a:'J01DH02',n:'Meropenem',ddd:3,aw:'W'},{a:'J01DH03',n:'Ertapenem',ddd:1,aw:'W'},{a:'J01DH04',n:'Doripenem',ddd:1.5,aw:'W'},{a:'J01DH51',n:'Imipenem+Cilastatina',ddd:2,aw:'W'},{a:'J01DH56',n:'Imipenem+Cilastatina+Relebactam',ddd:2,aw:'R'}]},
{get g(){return CFG.lang==='en'?'Beta-lactams: Monobactams (J01DF)':'Beta-lactamice: Monobactame (J01DF)'},items:[{a:'J01DF01',n:'Aztreonam',ddd:4,dddInhRef:{solution:0.225},aw:'R'}]},
{get g(){return CFG.lang==='en'?'Sulfonamides and Trimethoprim (J01E)':'Sulfonamide si Trimetoprim (J01E)'},items:[{a:'J01EA01',n:'Trimetoprim',ddd:0.4,aw:'A'},{a:'J01EE01',n:'Sulfametoxazol+Trimetoprim (Co-trimoxazol)',ddd:1.92,aw:'A'}]},
{get g(){return CFG.lang==='en'?'Macrolides (J01FA)':'Macrolide (J01FA)'},items:[{a:'J01FA01',n:'Eritromicina',ddd:1,aw:'W'},{a:'J01FA02',n:'Spiramicina',ddd:3,aw:'W'},{a:'J01FA06',n:'Roxitromicina',ddd:0.3,aw:'W'},{a:'J01FA07',n:'Josamicina',ddd:2,aw:'W'},{a:'J01FA09',n:'Claritromicina',ddd:0.5,dddRoute:{O:0.5,P:1},aw:'W'},{a:'J01FA10',n:'Azitromicina',ddd:0.5,dddRoute:{O:0.3,P:0.5},aw:'W'},{a:'J01FA15',n:'Telitromicina',ddd:0.8,aw:'W'}]},
{get g(){return CFG.lang==='en'?'Lincosamides (J01FF)':'Lincosamide (J01FF)'},items:[{a:'J01FF01',n:'Clindamicina',ddd:1.8,dddRoute:{O:1.2,P:1.8},aw:'A'},{a:'J01FF02',n:'Lincomicina',ddd:1.8,aw:'W'}]},
{get g(){return CFG.lang==='en'?'Aminoglycosides (J01G)':'Aminoglicozide (J01G)'},items:[{a:'J01GA01',n:'Streptomicina',ddd:1,aw:'W'},{a:'J01GB01',n:'Tobramicina',ddd:0.24,dddInhRef:{powder:0.112,solution:0.3},aw:'W'},{a:'J01GB03',n:'Gentamicina',ddd:0.24,aw:'A'},{a:'J01GB06',n:'Amikacina',ddd:1,dddInhRef:{solution:0.59},aw:'A'},{a:'J01GB07',n:'Netilmicina',ddd:0.35,aw:'W'}]},
{get g(){return CFG.lang==='en'?'Quinolones (J01M)':'Chinolone (J01M)'},items:[{a:'J01MA01',n:'Ofloxacina',ddd:0.4,aw:'W'},{a:'J01MA02',n:'Ciprofloxacina',ddd:0.8,dddRoute:{O:1,P:0.8},aw:'W'},{a:'J01MA06',n:'Norfloxacina',ddd:0.8,aw:'W'},{a:'J01MA12',n:'Levofloxacina',ddd:0.5,dddInhRef:{solution:0.24},aw:'W'},{a:'J01MA14',n:'Moxifloxacina',ddd:0.4,aw:'W'}]},
{get g(){return CFG.lang==='en'?'Glycopeptides (J01XA)':'Glicopeptide (J01XA)'},items:[{a:'J01XA01',n:'Vancomicina',ddd:2,aw:'W'},{a:'J01XA02',n:'Teicoplanina',ddd:0.4,aw:'W'},{a:'J01XA04',n:'Dalbavancina',ddd:1.5,aw:'R'}]},
{get g(){return CFG.lang==='en'?'Polymyxins (J01XB)':'Polimixine (J01XB)'},items:[{a:'J01XB01',n:'Colistina (Polimixina E)',ddd:9,unit:'MU',dddRoute:{P:9,I:3},aw:'R'},{a:'J01XB02',n:'Polimixina B',ddd:0.15,aw:'R'}]},
{get g(){return CFG.lang==='en'?'Oxazolidinones (J01XX)':'Oxazolidinone (J01XX)'},items:[{a:'J01XX08',n:'Linezolid',ddd:1.2,aw:'R'},{a:'J01XX09',n:'Daptomicina',ddd:0.28,aw:'R'},{a:'J01XX11',n:'Tedizolid',ddd:0.2,aw:'R'}]},
{get g(){return CFG.lang==='en'?'Nitroimidazoles (J01XD)':'Nitroimidazoli (J01XD)'},items:[{a:'J01XD01',n:'Metronidazol',ddd:1.5,oralCode:'P01AB01',aw:'A'}]},
// 1.0 D6 (a; constatarea 1 a lui Fable, decizia userului din 02.12.2026) - indexul OMS, J01XD, verbatim: „Only formulations for parenteral use of e.g.
// metronidazole are classified in this group. Oral formulations and suppositories of imidazole derivatives are classified in P01 - Antiprotozoals.”
// J01XD01 metronidazole „1.5 g P”; P01AB01 metronidazole „2 g O; 2 g R”. Lista AWaRe 2025: „Metronidazole_IV” J01XD01 Access, „Metronidazole_oral”
// P01AB01 Access. `oralCode` la J01XD01: o inregistrare J01XD01 cu calea orala se calculeaza si se afiseaza ca P01AB01 (2 g), fara sa i se schimbe
// datele (atbDDD, atcRouteCanon); fara cale ramane parenterala, cum spune codul. Calea rectala (2 g) nu e in aplicatie: limita (atc_ddd_check).
{get g(){return CFG.lang==='en'?'Nitroimidazoles, oral (P01AB)':'Nitroimidazoli orali (P01AB)'},items:[{a:'P01AB01',n:'Metronidazol (oral)',ddd:2,aw:'A'}]},
// 1.0 G3-d (b1, planul §6.3, aprobat 01.12.2026) - DDD-ul fosfomicinei dupa cale (dddRoute), din indexul ATC/DDD al OMS, grupa J01XX (Resurse:
// „Indexul ATC DDD al OMS grupa J01XX.pdf”, md5 a7fdb499…, „Last updated: 2026-01-20”): „J01XX01 fosfomycin 3 g O / 8 g P”. Verbatim: „The parenteral
// DDD for fosfomycin is based on the use of a single prophylactic dose in connection with surgery, whilst the oral DDD is based on treatment of
// uncomplicated lower urinary tract infections given as a single dose of fosfomycin trometamol.” `ddd` (8) ramane pentru afisarea fara cale.
// 1.0 G5-h (K11): eticheta grupului „(J01XX)” -> „(J01X)”: grupul contine si J01XE01 (nitrofurantoina, din 0.24), deci J01XX era prea ingust
{get g(){return CFG.lang==='en'?'Other antibacterials (J01X)':'Alte antibacteriene (J01X)'},items:[{a:'J01XX01',n:'Fosfomicina',ddd:8,dddRoute:{O:3,P:8},aw:'R',awRoute:{P:'R',O:'W'}},{a:'J01XX04',n:'Spectinomicina',ddd:3,aw:'A'},{a:'J01XE01',n:'Nitrofurantoina',ddd:0.2,aw:'A'}]},
{get g(){return CFG.lang==='en'?'Systemic antimycotics (J02)':'Antimicotice sistemice (J02)'},items:[{a:'J02AA01',n:'Amfotericina B',ddd:0.035,dddForm:{conv:0.035,lipid:0.21},aw:'X'},{a:'J02AB02',n:'Ketoconazol',ddd:0.2,aw:'X'},{a:'J02AC01',n:'Fluconazol',ddd:0.2,aw:'X'},{a:'J02AC02',n:'Itraconazol',ddd:0.2,aw:'X'},{a:'J02AC03',n:'Voriconazol',ddd:0.4,aw:'X'},{a:'J02AC04',n:'Posaconazol',ddd:0.3,aw:'X'},{a:'J02AC05',n:'Isavuconazol',ddd:0.2,aw:'X'},{a:'J02AX04',n:'Caspofungina',ddd:0.05,aw:'X'},{a:'J02AX05',n:'Micafungina',ddd:0.1,aw:'X'},{a:'J02AX06',n:'Anidulafungina',ddd:0.1,aw:'X'}]},
{get g(){return CFG.lang==='en'?'Antivirals (J05)':'Antivirale (J05)'},items:[{a:'J05AB01',n:'Aciclovir',ddd:4,aw:'X'},{a:'J05AB06',n:'Ganciclovir',ddd:0.5,dddRoute:{O:3,P:0.5},aw:'X'},{a:'J05AB11',n:'Valaciclovir',ddd:3,aw:'X'},{a:'J05AB14',n:'Valganciclovir',ddd:0.9,aw:'X'},{a:'J05AH02',n:'Oseltamivir',ddd:0.15,aw:'X'},{a:'J05AB16',n:'Remdesivir',ddd:0.12,aw:'X'}]},
{get g(){return CFG.lang==='en'?'Antituberculosis agents (J04)':'Antituberculoase (J04)'},items:[{a:'J04AB02',n:'Rifampicina',ddd:0.6,aw:'W'},{a:'J04AC01',n:'Izoniazida',ddd:0.3,aw:'X'},{a:'J04AK01',n:'Pirazinamida',ddd:1.5,aw:'X'},{a:'J04AK02',n:'Etambutol',ddd:1.2,aw:'X'}]},
{get g(){return CFG.lang==='en'?'Intestinal / local anti-infectives (A07AA)':'Anti-infectioase intestinale / locale (A07AA)'},items:[{a:'A07AA02',n:'Nistatina (oral)',ddd:0,aw:'X'},{a:'A07AA09',n:'Vancomicina (oral)',ddd:2,aw:'W'},{a:'A07AA10',n:'Colistina (oral)',ddd:9,unit:'MU',aw:'R'},{a:'A07AA11',n:'Rifaximina',ddd:0.6,aw:'W'},{a:'A07AA12',n:'Fidaxomicina',ddd:0.4,aw:'W'}]}
];
// v0.15 - denumirile ENGLEZESTI (DCI) ale antibioticelor din ATB_LIST, doar pentru AFISARE in modul EN (atbLabel, helpers.js).
// ATB_LIST ramane in romana: `atb_name` din inregistrari se salveaza de acolo, iar importurile de laborator potrivesc
// denumirile romanesti din fisiere pe aceasta lista. Cheia e codul ATC asa cum e in ATB_LIST (din 0.24 codul ECDC, vezi
// ATC_RENAMED mai jos).
const ATB_NAMES_EN={
  J01AA02:'Doxycycline',J01AA07:'Tetracycline',J01AA08:'Minocycline',J01AA12:'Tigecycline',J01BA01:'Chloramphenicol',
  J01CA01:'Ampicillin',J01CA04:'Amoxicillin',J01CA08:'Pivmecillinam',J01CA12:'Piperacillin',J01CE01:'Benzylpenicillin',
  J01CE02:'Phenoxymethylpenicillin',J01CF01:'Dicloxacillin',J01CF02:'Cloxacillin',J01CF04:'Oxacillin',J01CF05:'Flucloxacillin',
  J01CR01:'Ampicillin/sulbactam',J01CR02:'Amoxicillin/clavulanic acid',J01CR05:'Piperacillin/tazobactam',
  J01DB01:'Cefalexin',J01DB04:'Cefazolin',J01DB05:'Cefadroxil',J01DC02:'Cefuroxime',J01DC04:'Cefaclor',
  J01DD01:'Cefotaxime',J01DD02:'Ceftazidime',J01DD04:'Ceftriaxone',J01DD08:'Cefixime',J01DD12:'Cefoperazone',
  J01DD13:'Cefpodoxime',J01DD14:'Ceftibuten',J01DD52:'Ceftazidime/avibactam',J01DI54:'Ceftolozane/tazobactam',
  J01DE01:'Cefepime',J01DI01:'Ceftobiprole',J01DI02:'Ceftaroline',J01DH02:'Meropenem',J01DH03:'Ertapenem',J01DH04:'Doripenem',
  J01DH51:'Imipenem/cilastatin',J01DH56:'Imipenem/cilastatin/relebactam',J01DF01:'Aztreonam',J01EA01:'Trimethoprim',
  J01EE01:'Sulfamethoxazole/trimethoprim (co-trimoxazole)',J01FA01:'Erythromycin',J01FA02:'Spiramycin',J01FA06:'Roxithromycin',
  J01FA07:'Josamycin',J01FA09:'Clarithromycin',J01FA10:'Azithromycin',J01FA15:'Telithromycin',J01FF01:'Clindamycin',
  J01FF02:'Lincomycin',J01GA01:'Streptomycin',J01GB01:'Tobramycin',J01GB03:'Gentamicin',J01GB06:'Amikacin',J01GB07:'Netilmicin',
  J01MA01:'Ofloxacin',J01MA02:'Ciprofloxacin',J01MA06:'Norfloxacin',J01MA12:'Levofloxacin',J01MA14:'Moxifloxacin',
  J01XA01:'Vancomycin',J01XA02:'Teicoplanin',J01XA04:'Dalbavancin',J01XB01:'Colistin (polymyxin E)',J01XB02:'Polymyxin B',
  J01XX08:'Linezolid',J01XX09:'Daptomycin',J01XX11:'Tedizolid',J01XD01:'Metronidazole',J01XX01:'Fosfomycin',
  J01XX04:'Spectinomycin',J01XE01:'Nitrofurantoin',J02AA01:'Amphotericin B',J02AB02:'Ketoconazole',J02AC01:'Fluconazole',
  J02AC02:'Itraconazole',J02AC03:'Voriconazole',J02AC04:'Posaconazole',J02AC05:'Isavuconazole',J02AX04:'Caspofungin',
  J02AX05:'Micafungin',J02AX06:'Anidulafungin',J05AB01:'Aciclovir',J05AB06:'Ganciclovir',J05AB11:'Valaciclovir',
  J05AB14:'Valganciclovir',J05AH02:'Oseltamivir',J05AB16:'Remdesivir',J04AB02:'Rifampicin',J04AC01:'Isoniazid',
  J04AK01:'Pyrazinamide',J04AK02:'Ethambutol',A07AA02:'Nystatin (oral)',A07AA09:'Vancomycin (oral)',A07AA10:'Colistin (oral)',
  A07AA11:'Rifaximin',A07AA12:'Fidaxomicin',P01AB01:'Metronidazole (oral)'
};
// 0.21 (R3) - DENUMIRILE SCURTE SI COMERCIALE ale combinatiilor de antibiotice, intr-o SINGURA lista, pe cod ATC. Inainte
// erau scrise de mana in patru locuri (XDR_CAT, XDR_ABREV si XDR_INTRINSIC_AG din xdr.js, MIC_CAT din raport_micro.js), iar
// importul de laborator nu le avea deloc: „Amoxiclav” primea prin prefix codul amoxicilinei simple (J01CA04), „Augmentin” si
// „Biseptol” nu primeau niciun cod. Aici sunt doar numele care existau deja in acele liste; nu s-a adaugat niciunul nou.
// Cine le citeste: motorul XDR (le pune in categoria agentului-ancora si in rezistentele naturale), importul de laborator
// (_labAtcSyn, potrivire EXACTA dupa normalizare, niciodata prefix), raportul microbiologic. Un nume nou se adauga AICI, nu in
// modulele care il citesc. Codurile scurte (<=4 litere) se potrivesc doar exact peste tot, ca „sam” sa nu prinda altceva.
const ATB_SINONIME={
  J01CR02:['augmentin','amoxiclav','amoksiclav','amc','aug'],                      // amoxicilina + acid clavulanic
  J01CR01:['sam','ams'],                                                          // ampicilina + sulbactam
  J01CR05:['tazocin','tzp'],                                                      // piperacilina + tazobactam
  J01EE01:['biseptol','sumetrolim','septrin','sxt','tsu','tmp smx','tmp smz']     // sulfametoxazol + trimetoprim
};
// 0.24 - CODURI ATC CORECTATE. Sursa: protocolul ECDC PPS v6.1, Anexa 2 (Codebook), tabelul „Antimicrobial ATC codes (2021)”,
// coloanele „generic name” / „ATC5 code” (verbatim):
//   „Ceftolozane and beta-lactamase inhibitor”  J01DI54        „Cefoperazone, combinations”  J01DD62
//   „Nitrofurantoin”                            J01XE01        „Methenamine”                 J01XX05
// Pana la 0.23 lista de mai sus dadea ceftolozan-tazobactamului codul J01DD62 si nitrofurantoinei codul J01XX05, adica codurile
// altor doua medicamente (la fel in CPIAAM 14.13). Tabelul ECDC din pps_adapters/helicwin_code_map.js (ReferencePPS.mdb v4.8.1)
// da aceleasi perechi. Doza DDD si clasa AWaRe nu se schimba.
// Inregistrarile salvate inainte poarta codul vechi pana le rescrie migrarea (backup.js). ORICE cautare dupa cod in lista
// (denumire, DDD, AWaRe, coloana din antibiograma, optiunea selectata intr-un dialog) trece prin atcCanon, ca o inregistrare
// nemigrata (migrare esuata, calculator vechi, backup vechi) sa se afiseze si sa se calculeze ca una migrata.
// Garda pe nume (decizia userului, 07.10.2026): codul vechi se traduce doar cand numele salvat e al medicamentului din lista
// (`re`) sau lipseste. Un nume care spune altceva (cefoperazona, metenamina, sau orice alt nume) pastreaza codul: acolo codul
// poate fi chiar cel corect din indexul OMS, venit dintr-un fisier. Un nume care e el insusi un cod ATC conteaza ca lipsa.
// Datele PPS din HelicsWin NU trec prin traducere fara nume: acolo J01DD62 e chiar cefoperazona (pps.js da numele HelicsWin).
// J01DI04 (a3, decizia 4) e alt caz: lista sugerata de antibiotice cu avizare (config.js) dadea „Ceftarolina” cu J01DI04, codul
// cefiderocolului („Cefiderocol” J01DI04, „Ceftaroline fosamil” J01DI02, acelasi tabel ECDC). J01DI04 nu e in ATB_LIST, deci
// FARA nume nu se traduce (noName:false): un fisier de laborator cu J01DI04 inseamna chiar cefiderocol. Se traduce cand numele
// e ceftarolina sau cand numele e chiar codul vechi — asa scrie aplicatia numele unei avizari facute din lista cu avizare
// (atb_name:atbName(atc), care intoarce codul cand nu-l gaseste in lista), deci inregistrarea vine din aplicatie, nu dintr-un fisier.
const ATC_RENAMED={
  J01DD62:{to:'J01DI54',re:/ceftoloz/},                   // ceftolozan + tazobactam
  J01XX05:{to:'J01XE01',re:/nitrofur/},                   // nitrofurantoina
  J01DI04:{to:'J01DI02',re:/ceftarol/,noName:false},      // ceftarolina (doar in lista cu avizare si in avizari)
  // 1.0 D2 (planul §14, Fable 02.12.2026, indexul ATC/DDD al OMS „Last updated: 2026-01-20”): in index J05AX09 e maraviroc (0,6 g O); remdesivirul e
  // J05AB16, 0,12 g P. Lista aplicatiei dadea „Remdesivir” pe J05AX09 cu 0,1 g. Fara nume codul ramane (noName:false: un fisier cu J05AX09 e maraviroc);
  // cu numele remdesivir sau cu numele egal cu codul vechi (o avizare facuta din lista) se traduce.
  J05AX09:{to:'J05AB16',re:/remdesivir/,noName:false}     // remdesivir
};
// Codul canonic (cel din lista) al unui cod salvat; `nume` = denumirea salvata langa cod (atb_name, name), daca exista.
// Intoarce codul primit, neschimbat, cand nu e in ATC_RENAMED sau cand numele spune alt medicament. Fara nume (sau cu un cod in
// loc de nume), codul vechi ramane cand spitalul l-a definit el insusi ca antibiotic personalizat (CFG.custom_antibiotics: atunci
// e al lui) si cand regula codului cere nume (noName:false) — in afara cazului in care numele e chiar codul vechi (vezi J01DI04).
function atcCanon(atc,nume){
  var k=String(atc||'').trim().toUpperCase(),r=ATC_RENAMED[k];
  if(!r)return atc;
  var n=String(nume||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  if(!n||/^[a-z]\d\d[a-z]{2}\d\d$/.test(n)){
    if(r.noName===false&&n!==k.toLowerCase())return atc;
    var cust=(typeof CFG!=='undefined'&&Array.isArray(CFG.custom_antibiotics))?CFG.custom_antibiotics:[];
    return cust.some(function(c){return String(c.a||'').trim().toUpperCase()===k})?atc:r.to;
  }
  return r.re.test(n)?r.to:atc;
}
const MDR_OPTS=['Nu','ESBL','CRE','CPE','MRSA','VRE','XDR','PDR'];
const ATB_ROUTES=[{v:'PO',n:'Oral (PO)'},{v:'IV',get n(){return CFG.lang==='en'?'Intravenous (IV)':'Intravenos (IV)'}},{v:'IM',n:'Intramuscular (IM)'},{v:'INH',get n(){return CFG.lang==='en'?'Inhalation':'Inhalator'}},{v:'TOP',get n(){return CFG.lang==='en'?'Topical':'Topic'}}];

// v13.45 - lista de antibiotice = statica (ATB_LIST) + personalizate (CFG.custom_antibiotics).
// getAtbList() returneaza lista combinata; folosita in IAAM, Consum ATB, Antibiograma.
// Custom items apar intr-un grup separat "★ Antibiotice personalizate" la final.
function getAtbList(){
  try{
    if(typeof CFG==='undefined'||!CFG.custom_antibiotics||!CFG.custom_antibiotics.length)return ATB_LIST;
    var items=CFG.custom_antibiotics.map(function(c){return {a:c.a||('CUSTOM_'+(c.n||'').replace(/\s+/g,'_')),n:c.n||'?',ddd:(typeof c.ddd==='number'?c.ddd:(parseFloat(c.ddd)||0)),aw:c.aw||'X',_custom:true}});
    return ATB_LIST.concat([{g:(CFG.lang==='en'?'★ Custom antibiotics':'★ Antibiotice personalizate'),items:items}]);
  }catch(e){return ATB_LIST}
}
