// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Audituri IPC — Complete Module
// TIP A: Igiena Mainilor (WHO 5 Momente, calupuri)
// TIP B: Generic Checklist (curatenie, rotatie, sterilizare, preoperator, custom)
// Special: Dotare Puncte Igiena, Agregat IPC
// ═════════════════════════════════════════════════════════════

// v12.68 — Checklist Cunoastere si Conformitate Proces Igiena Mainilor
// (complement la WHO 5 Moments observational; inspirat din checklist-ul intern CPIAAM)
// Partea 1: Structura (existenta resurse + cunoastere teoretica) | 2: Proces (observatie directa) | 3: Rezultat
const IGM_KNOWLEDGE=[
  // Part 1 — Structura procesului
  {id:'k1_1a',part:'structura',partLabel:'1. Structura procesului',partLabel_en:'1. Process structure',text_ro:'Exista planificat cursul de instruire in planul de spalare a mainilor',text_en:'Training is scheduled in the hand hygiene plan',ref:'Plan SM'},
  {id:'k1_1b',part:'structura',partLabel:'1. Structura procesului',partLabel_en:'1. Process structure',text_ro:'Exista dovada instruirii persoanei auditate cu privire la spalarea mainilor',text_en:'There is evidence that the audited person was trained in hand washing',ref:'PV instruire'},
  {id:'k1_1c',part:'structura',partLabel:'1. Structura procesului',partLabel_en:'1. Process structure',text_ro:'Persoana auditata are acces la dispenserul cu sapun',text_en:'The audited person has access to the soap dispenser',ref:''},
  {id:'k1_1d',part:'structura',partLabel:'1. Structura procesului',partLabel_en:'1. Process structure',text_ro:'Cunoaste la cat timp se completeaza cu sapun fiecare dozator',text_en:'Knows how often each dispenser is refilled with soap',ref:''},
  {id:'k1_1e',part:'structura',partLabel:'1. Structura procesului',partLabel_en:'1. Process structure',text_ro:'Are acces la prosoape de hartie',text_en:'Has access to paper towels',ref:''},
  {id:'k1_1f',part:'structura',partLabel:'1. Structura procesului',partLabel_en:'1. Process structure',text_ro:'Utilizeaza afisul de la fiecare chiuveta in timpul manevrei de spalare',text_en:'Uses the poster at each sink while washing hands',ref:'Afis WHO'},
  {id:'k1_2',part:'structura',partLabel:'1. Structura procesului',partLabel_en:'1. Process structure',text_ro:'Cunoaste termenul de valabilitate dupa deschidere al antisepticului utilizat',text_en:'Knows the shelf life after opening of the antiseptic used',ref:''},
  {id:'k1_3',part:'structura',partLabel:'1. Structura procesului',partLabel_en:'1. Process structure',text_ro:'Cunoaste frecventa schimbarii flaconului cu dezinfectant',text_en:'Knows how often the disinfectant bottle is changed',ref:''},
  // Part 2 — Proces (observatie directa)
  {id:'k2_1',part:'proces',partLabel:'2. Proces (observatie directa)',partLabel_en:'2. Process (direct observation)',text_ro:'Mainile sunt fara bijuterii (inele, bratari)',text_en:'Hands are free of jewellery (rings, bracelets)',ref:'OD'},
  {id:'k2_2',part:'proces',partLabel:'2. Proces (observatie directa)',partLabel_en:'2. Process (direct observation)',text_ro:'Unghiile sunt taiate scurt',text_en:'Nails are cut short',ref:'OD'},
  {id:'k2_3',part:'proces',partLabel:'2. Proces (observatie directa)',partLabel_en:'2. Process (direct observation)',text_ro:'Unghiile fara lac / oja',text_en:'Nails without varnish / polish',ref:'OD'},
  {id:'k2_4',part:'proces',partLabel:'2. Proces (observatie directa)',partLabel_en:'2. Process (direct observation)',text_ro:'Respecta timpul de spalare igienica (20-30 sec)',text_en:'Respects the hygienic hand washing time (20-30 sec)',ref:'OD'},
  {id:'k2_5',part:'proces',partLabel:'2. Proces (observatie directa)',partLabel_en:'2. Process (direct observation)',text_ro:'Respecta toate cele 11 etape de spalare (umectare, sapun, palma/palma, palma/dos, intre degete, degete intrepatrunse, police, degete in palma, clatire, stergere prosop, inchidere robinet cu prosop)',text_en:'Follows all 11 hand washing steps (wet hands, soap, palm to palm, palm over back, between fingers, interlaced fingers, thumbs, fingertips in palm, rinse, dry with towel, turn off tap with towel)',ref:'WHO 11 etape'},
  {id:'k2_6a',part:'proces',partLabel:'2. Proces (observatie directa)',partLabel_en:'2. Process (direct observation)',text_ro:'Respecta cele 8 etape de dezinfectie cu SHA (mana curata, doza SHA, palma/palma, palma/dos, intre degete, intrepatrunse, police, degete in palma)',text_en:'Follows the 8 handrub steps with ABHR (clean hands, ABHR dose, palm to palm, palm over back, between fingers, interlaced, thumbs, fingertips in palm)',ref:'WHO 8 etape'},
  {id:'k2_6b',part:'proces',partLabel:'2. Proces (observatie directa)',partLabel_en:'2. Process (direct observation)',text_ro:'NU clateste mana dupa dezinfectia cu SHA',text_en:'Does NOT rinse hands after ABHR handrub',ref:'OD'},
  {id:'k2_6c',part:'proces',partLabel:'2. Proces (observatie directa)',partLabel_en:'2. Process (direct observation)',text_ro:'NU sterge mana dupa dezinfectia cu SHA',text_en:'Does NOT wipe hands after ABHR handrub',ref:'OD'},
  {id:'k2_7',part:'proces',partLabel:'2. Proces (observatie directa)',partLabel_en:'2. Process (direct observation)',text_ro:'Cunoaste cand se imbraca manusile (4 situatii: ingrijire pacient, manevre invazive, acelasi pacient dupa manevre multiple, intre 2 pacienti)',text_en:'Knows when to put on gloves (4 situations: patient care, invasive procedures, same patient after multiple procedures, between 2 patients)',ref:''},
  // Part 3 — Rezultat
  {id:'k3_1',part:'rezultat',partLabel:'3. Rezultat',partLabel_en:'3. Outcome',text_ro:'Cunoaste planul de spalare a mainilor (enumera minim 1 activitate din plan)',text_en:'Knows the hand hygiene plan (names at least 1 activity from the plan)',ref:'Plan SM'},
  {id:'k3_2',part:'rezultat',partLabel:'3. Rezultat',partLabel_en:'3. Outcome',text_ro:'Cunoaste cand se spala mainile (5 momente OMS)',text_en:'Knows when to perform hand hygiene (WHO 5 Moments)',ref:'WHO 5 Moments'}
];

// ═══ WHO 5 MOMENTS ═══
const WHO_MOM=[
  {id:'m1',n:'1',label_ro:'Inainte de contactul cu pacientul',label_en:'Before patient contact',cl:'m1c',bg:'var(--m1-bg)',border:'var(--m1)',ink:'var(--m1-ink)'},
  {id:'m2',n:'2',label_ro:'Inainte de procedura aseptica',label_en:'Before aseptic procedure',cl:'m2c',bg:'var(--m2-bg)',border:'var(--m2)',ink:'var(--m2-ink)'},
  {id:'m3',n:'3',label_ro:'Dupa riscul la expunere',label_en:'After exposure risk',cl:'m3c',bg:'var(--m3-bg)',border:'var(--m3)',ink:'var(--m3-ink)'},
  {id:'m4',n:'4',label_ro:'Dupa contactul cu pacientul',label_en:'After patient contact',cl:'m4c',bg:'var(--m4-bg)',border:'var(--m4)',ink:'var(--m4-ink)'},
  {id:'m5',n:'5',label_ro:'Dupa contactul cu mediul pacientului',label_en:'After contact with patient environment',cl:'m5c',bg:'var(--m5-bg)',border:'var(--m5)',ink:'var(--m5-ink)'}
];
const NCC_MOM={
  m1:{ro:'Reamintire protocoale, afisaj la intrarea in salon, sesiune formare individuala.',en:'Protocol reminder, display at ward entrance, individual training session.'},
  m2:{ro:'Verificare disponibilitate SHA la punctul de ingrijire; reforjare proceduri aseptice.',en:'Verify ABHR availability at point of care; reinforce aseptic procedures.'},
  m3:{ro:'Reforjare proceduri post-expunere; verificare dotare chiuvete si dispensere SHA.',en:'Reinforce post-exposure procedures; verify sink and ABHR dispenser availability.'},
  m4:{ro:'Campanie constientizare; monitorizare directa perioade de varf activitate.',en:'Awareness campaign; direct monitoring during peak activity periods.'},
  m5:{ro:'Reforjare igiena mediului pacientului; afisaj Momentul 5 in saloane.',en:'Reinforce patient environment hygiene; display Moment 5 in wards.'}
};

// ═══ PREDEFINED AUDIT ITEMS ═══
const AUDIT_ITEMS={
  curatenie:[
    // v12.69 — detalii adaugate din Chestionar Control Asepsie
    {text_ro:'Mopuri plate utilizate la suprafete de max. 30 mp, schimbate intre incaperi si in functie de zona de risc',text_en:'Flat mops used for max 30 sqm areas, changed between rooms and per risk zone',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Mopurile se colecteaza in saci galbeni dupa fiecare etapa si se transporta la spalatorie',text_en:'Mops collected in yellow bags after each stage and transported to laundry',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Lavete impaturite corect (pe jumatate, in forma „S") pentru utilizare eficienta pe suprafata manii',text_en:'Cleaning cloths folded correctly (half, "S" shape) for effective hand-sized surface use',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Ustensile de curatenie dedicate zonei de risc, individualizate prin cod de culori',text_en:'Cleaning tools dedicated to risk zone, individualized by color code',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Periuta WC pastrata in solutie dezinfectanta intre utilizari',text_en:'WC brush kept in disinfectant solution between uses',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Dezinfectia sifonului de pardoseala cu solutie corespunzatoare',text_en:'Floor drain disinfection with appropriate solution',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Aparate frigorifice — termometre si grafice de temperatura completate la zi, stare igienica corespunzatoare',text_en:'Refrigeration equipment — thermometers and temperature charts up to date, adequate hygienic condition',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Pardoseala — curatenie generala si dezinfectie',text_en:'Floor — general cleaning and disinfection',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Suprafete de lucru (mese, blaturi)',text_en:'Work surfaces (tables, countertops)',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Paturi — cadru metalic + tablie',text_en:'Beds — metal frame + headboard',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Paturi — saltele (protectie, curatenie)',text_en:'Beds — mattresses (protection, cleanliness)',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Paturi — lenjerie curata, schimbata conform protocol',text_en:'Beds — clean linens, changed per protocol',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Noptiere / mesute pacient',text_en:'Bedside tables / patient tables',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Echipamente medicale (stative, aparate)',text_en:'Medical equipment (stands, devices)',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Baie / grup sanitar — pardoseala si obiecte sanitare',text_en:'Bathroom — floor and sanitary objects',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Dozatoare sapun / dezinfectant funcionale si alimentate',text_en:'Soap / disinfectant dispensers functional and stocked',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Manere usi si intrerupatoare',text_en:'Door handles and light switches',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Cos deseuri cu capac, functional, etichetat',text_en:'Waste bin with lid, functional, labeled',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Zona curata / murdara separata si marcata',text_en:'Clean / dirty zone separated and marked',ref:COUNTRY.regulations.mainOrder},
    {text_ro:'Evidenta si respectare protocol curatenie (fisele de curatenie)',text_en:'Cleaning protocol records maintained (cleaning sheets)',ref:COUNTRY.regulations.mainOrder}
  ],
  rotatie_biocide:[
    {text_ro:'Planul de rotatie biocide exista si este actualizat',text_en:'A biocide rotation plan exists and is current',ref:'OMS 1101/2016',section:'Plan si conformitate'},
    {text_ro:'Rotatia biocidelor se face conform planului',text_en:'Biocide rotation follows the plan',ref:'OMS 1101/2016',section:'Plan si conformitate'},
    {text_ro:'Planul e fundamentat pe spectrul de actiune necesar si pe rezultatele autocontrolului',text_en:'The plan is based on the required spectrum and on autocontrol results',ref:'EN 14885',section:'Plan si conformitate'},
    {text_ro:'Produsele au aviz/notificare in vigoare si fisa tehnica disponibila',text_en:'Products hold a valid authorisation and their data sheet is available',ref:'Reg. UE 528/2012',section:'Plan si conformitate'},
    {text_ro:'Concentratia solutiilor este corecta',text_en:'Solution concentrations are correct',ref:'OMS 1101/2016',section:'Preparare si utilizare'},
    {text_ro:'Solutiile sunt preparate zilnic / conform instructiunilor',text_en:'Solutions are prepared daily or per instructions',ref:'OMS 1101/2016',section:'Preparare si utilizare'},
    {text_ro:'Timpul de contact indicat de producator este respectat efectiv',text_en:'The contact time stated by the manufacturer is actually respected',ref:'EN 14885',section:'Preparare si utilizare'},
    {text_ro:'Recipientele sunt etichetate (produs, concentratie, data preparare)',text_en:'Containers are labelled (product, concentration, preparation date)',ref:'OMS 1101/2016',section:'Preparare si utilizare'},
    {text_ro:'Se foloseste apa si dozare corespunzatoare, cu dispozitiv de masura, nu „la ochi"',text_en:'Correct water and dosing are used, with a measuring device, not by eye',ref:'EN 14885',section:'Preparare si utilizare'},
    {text_ro:'Biocidele sunt depozitate corect (temp, lumina, termen)',text_en:'Biocides are stored correctly (temperature, light, expiry)',ref:'Reg. UE 528/2012',section:'Depozitare si siguranta'},
    {text_ro:'Produsele nu se amesteca intre ele si nu se transvazeaza in ambalaje neetichetate',text_en:'Products are not mixed or decanted into unlabelled containers',ref:'Reg. UE 528/2012',section:'Depozitare si siguranta'},
    {text_ro:'Fisele cu date de securitate sunt accesibile personalului care manipuleaza',text_en:'Safety data sheets are accessible to the staff who handle the products',ref:'Reg. UE 528/2012',section:'Depozitare si siguranta'},
    {text_ro:'Personalul cunoaste protocoalele de dilutie',text_en:'Staff know the dilution protocols',ref:'OMS 1101/2016',section:'Evidenta si instruire'},
    {text_ro:'Registrul de biocide este completat la zi',text_en:'The biocide register is kept up to date',ref:'OMS 1101/2016',section:'Evidenta si instruire'},
    {text_ro:'Eficienta rotatiei este evaluata prin rezultatele autocontrolului microbiologic',text_en:'Rotation effectiveness is assessed through microbiological autocontrol results',ref:'EN 14885',section:'Evidenta si instruire'}
  ],
  sterilizare:[
    // Section A: Procesul de sterilizare
    // Controlul biologic (decizia userului, 23.12.2026; pana la 1.3 „saptamanal”): Ord. MS 1761/2021, Anexa 4, pct. 2 lit. B lit. c): „zilnic, cu
    // indicator biologic (ISO 11138-1-8), în prima şarjă pentru autoclavele din staţiile de sterilizare”
    {text_ro:'Autoclavele sunt verificate tehnic si au buletin metrologic valid',text_en:'Autoclaves are technically verified with valid metrological certificate',ref:COUNTRY.regulations.mainOrder,section:'A'},
    {text_ro:'Testele Bowie-Dick se efectueaza zilnic',text_en:'Bowie-Dick tests are performed daily',ref:COUNTRY.regulations.mainOrder,section:'A'},
    {text_ro:'Indicatorii chimici sunt utilizati pe fiecare pachet',text_en:'Chemical indicators are used on every package',ref:COUNTRY.regulations.mainOrder,section:'A'},
    {text_ro:'Controlul biologic se efectueaza zilnic, la prima sarja',text_en:'Biological control is performed daily, in the first load',ref:COUNTRY.regulations.mainOrder,section:'A'},
    {text_ro:'Parametrii ciclului sunt inregistrati si verificati',text_en:'Cycle parameters are recorded and verified',ref:COUNTRY.regulations.mainOrder,section:'A'},
    {text_ro:'Materialele sterile sunt depozitate corect',text_en:'Sterile materials are stored correctly',ref:COUNTRY.regulations.mainOrder,section:'A'},
    {text_ro:'Termenul de valabilitate a sterilizarii este respectat',text_en:'Sterilisation expiry date is respected',ref:COUNTRY.regulations.mainOrder,section:'A'},
    // v12.69 — adaugat din Chestionar Control Asepsie
    {text_ro:'Lampile UV — registru de evidenta zilnica a numarului total de ore de functionare, completat la zi',text_en:'UV lamps — daily log of total operating hours, up to date',ref:COUNTRY.regulations.mainOrder,section:'A'},
    // Section B: Reprocesare instrumente
    {text_ro:'Decontaminarea instrumentelor se face imediat dupa utilizare',text_en:'Instrument decontamination is done immediately after use',ref:COUNTRY.regulations.mainOrder,section:'B'},
    {text_ro:'Curatarea si spalarea instrumentelor respecta protocolul',text_en:'Instrument cleaning and washing follows protocol',ref:COUNTRY.regulations.mainOrder,section:'B'},
    {text_ro:'Ambalarea materialelor este corecta si integra',text_en:'Material packaging is correct and intact',ref:COUNTRY.regulations.mainOrder,section:'B'},
    {text_ro:'Trasabilitatea instrumentelor este asigurata',text_en:'Instrument traceability is ensured',ref:COUNTRY.regulations.mainOrder,section:'B'},
    {text_ro:'Personalul are instruire specifica documentata',text_en:'Staff has documented specific training',ref:COUNTRY.regulations.mainOrder,section:'B'}
  ],
  preoperator:[
    // Antibioticoprofilaxia (decizia userului, 23.12.2026; pana la 1.3 „30-60 min”): ghidul OMS SSI 2018, in cele 120 de minute dinaintea inciziei,
    // dupa timpul de injumatatire al antibioticului; aceeasi regula ca hii_ssi_3 si ca protocolul din dosar (dosar_doc.js)
    {text_ro:'Pacientul face baie/dus cu sapun sau antiseptic inainte de interventie',text_en:'The patient bathes or showers with soap or antiseptic before surgery',ref:'OMS SSI 2018',section:'Pregatirea pacientului'},
    {text_ro:'Pregatirea preoperatorie a pielii pacientului este conforma',text_en:'Preoperative skin preparation of the patient is compliant',ref:'OMS SSI 2018',section:'Pregatirea pacientului'},
    {text_ro:'Antisepticul cutanat este pe baza de alcool cu clorhexidina, acolo unde nu e contraindicat',text_en:'Skin antisepsis uses alcohol-based chlorhexidine where not contraindicated',ref:'OMS SSI 2018',section:'Pregatirea pacientului'},
    {text_ro:'Antisepticul este lasat sa se usuce complet inainte de incizie',text_en:'The antiseptic is allowed to dry completely before incision',ref:'OMS SSI 2018',section:'Pregatirea pacientului'},
    {text_ro:'Tunderea (nu barbieritul) zonei operatorii — daca este necesar',text_en:'Clipping, not shaving, of the operative site — only if necessary',ref:'OMS SSI 2018',section:'Pregatirea pacientului'},
    {text_ro:'Glicemia perioperatorie este controlata la pacientii diabetici si nediabetici',text_en:'Perioperative glycaemia is controlled in diabetic and non-diabetic patients',ref:'OMS SSI 2018',section:'Pregatirea pacientului'},
    {text_ro:'Normotermia este mentinuta pe durata interventiei',text_en:'Normothermia is maintained throughout the procedure',ref:'OMS SSI 2018',section:'Pregatirea pacientului'},
    {text_ro:'Antibioticoprofilaxia administrata in cele 120 de minute dinaintea inciziei',text_en:'Antibiotic prophylaxis given within the 120 minutes before incision',ref:'OMS SSI 2018',section:'Antibioticoprofilaxie'},
    {text_ro:'Alegerea antibioticului respecta protocolul local pentru tipul de interventie',text_en:'Antibiotic choice follows the local protocol for the procedure type',ref:'OMS SSI 2018',section:'Antibioticoprofilaxie'},
    {text_ro:'Profilaxia NU se prelungeste postoperator peste intervalul recomandat',text_en:'Prophylaxis is not extended postoperatively beyond the recommended window',ref:'OMS SSI 2018',section:'Antibioticoprofilaxie'},
    {text_ro:'Se administreaza doza suplimentara la interventii prelungite sau cu pierdere mare de sange',text_en:'A redose is given for prolonged procedures or major blood loss',ref:'CDC SSI 2017',section:'Antibioticoprofilaxie'},
    {text_ro:'Igiena mainilor echipei chirurgicale — conformitate',text_en:'Surgical team hand hygiene — compliance',ref:'OMS',section:'Echipa si camp operator'},
    {text_ro:'Spalarea chirurgicala respecta durata si tehnica prevazute in protocol',text_en:'Surgical scrub respects the protocol duration and technique',ref:'OMS',section:'Echipa si camp operator'},
    {text_ro:'Echipament protectie steril complet (halat, manusi, masca, boneta)',text_en:'Complete sterile protective attire (gown, gloves, mask, cap)',ref:'OMS',section:'Echipa si camp operator'},
    {text_ro:'Campul operator steril mentinut corect',text_en:'The sterile field is correctly maintained',ref:'OMS',section:'Echipa si camp operator'},
    {text_ro:'Traficul in sala de operatie este limitat, iar usile raman inchise',text_en:'Traffic in theatre is limited and doors remain closed',ref:'CDC SSI 2017',section:'Sala de operatie'},
    {text_ro:'Temperatura in sala de operatii conform normelor',text_en:'Theatre temperature complies with the norms',ref:'OMS 1101/2016',section:'Sala de operatie'},
    {text_ro:'Verificare checklist chirurgical OMS (Sign In, Time Out, Sign Out)',text_en:'WHO surgical safety checklist verified (Sign In, Time Out, Sign Out)',ref:'OMS',section:'Sala de operatie'},
    {text_ro:'Circuitele curat/murdar respectate in blocul operator',text_en:'Clean/dirty flows respected in the theatre block',ref:'OMS 1101/2016',section:'Sala de operatie'},
    {text_ro:'Curatenia si dezinfectia intre interventii',text_en:'Cleaning and disinfection between procedures',ref:'OMS 1101/2016',section:'Sala de operatie'},
    {text_ro:'Plaga se acopera cu pansament steril mentinut 24-48h',text_en:'The wound is covered with a sterile dressing kept 24-48h',ref:'OMS SSI 2018',section:'Postoperator'},
    {text_ro:'Supravegherea ISC se face activ, inclusiv dupa externare, cu definitii standardizate',text_en:'SSI surveillance is active, including post-discharge, with standard definitions',ref:'ECDC',section:'Postoperator'},
    {text_ro:'Rata ISC pe tip de interventie este calculata si comunicata chirurgilor',text_en:'SSI rate by procedure type is computed and fed back to surgeons',ref:'ECDC',section:'Postoperator'}
  ],
  dotare_igiena:[
    {text_ro:'Dozator sapun lichid',text_en:'Liquid soap dispenser',ref:''},
    {text_ro:'Dozator SHA (solutie hidroalcoolica)',text_en:'ABHR dispenser (alcohol-based hand rub)',ref:''},
    {text_ro:'Prosoape hartie / uscator maini',text_en:'Paper towels / hand dryer',ref:''},
    {text_ro:'Cos deseuri cu capac si pedala',text_en:'Waste bin with lid and pedal',ref:''},
    {text_ro:'Afis igiena mainilor (WHO)',text_en:'Hand hygiene poster (WHO)',ref:''}
  ],
  // v12.62: Audit Governance IPC (WHO IPC Core Component 1+2+6, ANMCS compliance)
  governance_ipc:[
    {text_ro:'Comitetul CPIAAM se intruneste trimestrial sau la nevoie, cu PV semnat si arhivat',text_en:'The IPC committee meets quarterly or as needed, with signed and archived minutes',ref:'ANMCS',section:'Structura si decizii'},
    {text_ro:'Componenta comitetului este stabilita prin decizie scrisa, actualizata la schimbari de personal',text_en:'Committee membership is set by written decision, updated when staff change',ref:'ANMCS',section:'Structura si decizii'},
    {text_ro:'Coordonator CPIAAM cu fisa postului clara si timp alocat IPC documentat',text_en:'IPC lead with a clear job description and documented IPC time allocation',ref:'OMS',section:'Structura si decizii'},
    {text_ro:'Structura CPIAAM este prevazuta in ROF si in organigrama unitatii',text_en:'The IPC unit appears in the organisational rules and the org chart',ref:'ANMCS',section:'Structura si decizii'},
    {text_ro:'Deciziile comitetului sunt comunicate sectiilor si exista dovada comunicarii',text_en:'Committee decisions are communicated to wards, with proof of communication',ref:'ANMCS',section:'Structura si decizii'},
    {text_ro:'Plan Anual de Prevenire si Limitare IAAM exista, este avizat de Comitet si actualizat',text_en:'An annual HAI prevention plan exists, endorsed by the committee and kept current',ref:'OMS',section:'Planificare si buget'},
    {text_ro:'Planul anual are activitati, termene si responsabili nominalizati',text_en:'The annual plan has activities, deadlines and named responsible persons',ref:'OMS',section:'Planificare si buget'},
    {text_ro:'Obiective SMART IPC stabilite pentru anul curent, monitorizate trimestrial cu feedback',text_en:'SMART IPC objectives set for the current year, monitored quarterly with feedback',ref:'OMS',section:'Planificare si buget'},
    {text_ro:'Buget IPC dedicat si urmarit (biocide, consumabile igiena, EPP)',text_en:'A dedicated IPC budget exists and is tracked (biocides, hygiene supplies, PPE)',ref:'OMS',section:'Planificare si buget'},
    {text_ro:'Necesarul de consumabile IPC este fundamentat pe consumul real, nu estimat global',text_en:'IPC supply needs are based on actual consumption, not global estimates',ref:'OMS',section:'Planificare si buget'},
    {text_ro:'Ghiduri scrise disponibile pe sectii (igiena, curatenie, precautiuni izolare, invazive)',text_en:'Written guidelines available on wards (hygiene, cleaning, isolation, invasive devices)',ref:'OMS',section:'Proceduri si documente'},
    {text_ro:'Procedurile au editie/revizie, data intrarii in vigoare si lista de difuzare',text_en:'Procedures carry edition/revision, effective date and distribution list',ref:'ANMCS',section:'Proceduri si documente'},
    {text_ro:'Procedurile sunt revizuite la termenul stabilit sau la schimbarea reglementarilor',text_en:'Procedures are reviewed on schedule or when regulations change',ref:'ANMCS',section:'Proceduri si documente'},
    {text_ro:'Raport Anual CPIAAM aprobat de Comitetul Director si transmis la DSP/autoritatea sanitara',text_en:'Annual IPC report approved by the board and submitted to the health authority',ref:'ANMCS',section:'Raportare si evaluare'},
    {text_ro:'Raportarile periodice catre autoritati sunt transmise in termen, cu dovada expedierii',text_en:'Periodic reports to authorities are submitted on time, with proof of dispatch',ref:'ANMCS',section:'Raportare si evaluare'},
    {text_ro:'Rezultatele supravegherii si ale auditurilor sunt prezentate conducerii cel putin semestrial',text_en:'Surveillance and audit results are presented to management at least twice a year',ref:'OMS',section:'Raportare si evaluare'},
    {text_ro:'Exista analiza anuala a gradului de indeplinire a planului, cu masuri pentru anul urmator',text_en:'An annual review of plan achievement exists, with actions for the following year',ref:'OMS',section:'Raportare si evaluare'}
  ],
  // v12.63: Audit Infrastructura IPC (WHO Core Component 8 — Built environment)
  infrastructura_ipc:[
    {text_ro:'Apa potabila este disponibila permanent in toate zonele de ingrijire',text_en:'Potable water is permanently available in all care areas',ref:'OMS Minimum Requirements',section:'Apa si sanitatie'},
    {text_ro:'Apa tehnica (dializa, instrumentar) monitorizata si analizata conform protocol',text_en:'Technical water (dialysis, instruments) is monitored and analysed per protocol',ref:'OMS',section:'Apa si sanitatie'},
    {text_ro:'Instalatiile sanitare sunt functionale, suficiente si separate pe sexe',text_en:'Sanitation facilities are functional, sufficient and sex-separated',ref:'WASH FIT',section:'Apa si sanitatie'},
    {text_ro:'Se aplica masuri de prevenire a legionelozei la instalatiile de apa calda',text_en:'Legionella prevention measures are applied to hot water systems',ref:'OMS',section:'Apa si sanitatie'},
    {text_ro:'Chiuvete chirurgicale cu capsule microfiltrante (unde risc contaminare apa)',text_en:'Surgical scrub sinks with microfilters where water contamination is a risk',ref:'OMS',section:'Apa si sanitatie'},
    {text_ro:'Dozatoare SHA densitate adecvata — la fiecare pat / punct de ingrijire',text_en:'Handrub dispensers at adequate density — at every bed or point of care',ref:'OMS',section:'Igiena mainilor'},
    {text_ro:'Chiuvetele pentru igiena mainilor sunt separate de cele pentru materiale',text_en:'Handwashing sinks are separate from utility sinks',ref:'OMS',section:'Igiena mainilor'},
    {text_ro:'Saloane izolare aer/contact disponibile in numar adecvat pentru nivelul de activitate',text_en:'Airborne/contact isolation rooms available in numbers adequate to activity',ref:'OMS',section:'Izolare si ventilatie'},
    {text_ro:'Rata schimbare aer (ACH) in saloane izolare masurata si documentata periodic',text_en:'Air changes per hour in isolation rooms measured and documented periodically',ref:'OMS',section:'Izolare si ventilatie'},
    {text_ro:'Ventilatia din blocul operator este verificata periodic (presiune, filtre, debit)',text_en:'Operating theatre ventilation is periodically verified (pressure, filters, flow)',ref:'OMS',section:'Izolare si ventilatie'},
    {text_ro:'Distanta intre paturi respecta minimul prevazut, iar gradul de ocupare nu il incalca',text_en:'Bed spacing meets the minimum and occupancy does not breach it',ref:'OMS Minimum Requirements',section:'Izolare si ventilatie'},
    {text_ro:'Separare circuite curat/murdar in blocuri operatorii, ATI, sterilizare',text_en:'Clean/dirty separation in theatres, ICU and sterilisation',ref:'OMS',section:'Circuite si spatii'},
    {text_ro:'Spatii depozitare sterile: temperatura, umiditate, curatenie in parametri',text_en:'Sterile storage: temperature, humidity and cleanliness within parameters',ref:'OMS/PAHO 2016',section:'Circuite si spatii'},
    {text_ro:'Exista spatiu dedicat pentru curatenie (utilaje, solutii), separat de zonele de ingrijire',text_en:'A dedicated housekeeping room exists, separate from care areas',ref:'OMS',section:'Circuite si spatii'},
    {text_ro:'Spatiul de depozitare temporara a deseurilor este conform si securizat',text_en:'Temporary waste storage is compliant and secured',ref:'OMS 1226/2012',section:'Circuite si spatii'},
    {text_ro:'Depozit EPP cu stoc minim pentru situatii de criza + acces restrictionat',text_en:'PPE store with a minimum crisis stock and restricted access',ref:'OMS',section:'Materiale si echipamente'},
    {text_ro:'Exista plan de mentenanta preventiva pentru echipamentele critice IPC',text_en:'A preventive maintenance plan exists for critical IPC equipment',ref:'OMS',section:'Materiale si echipamente'},
    {text_ro:'Defectiunile care afecteaza IPC sunt raportate si remediate cu termen urmarit',text_en:'Faults affecting IPC are reported and fixed against a tracked deadline',ref:'OMS',section:'Materiale si echipamente'}
  ],
  // v12.63: Audit PPE — post-COVID focus
  epp_ipc:[
    {text_ro:'EPP disponibil la punctele de ingrijire (masca, manusi, halat, boneta)',text_en:'PPE available at points of care (mask, gloves, gown, cap)',ref:'OMS',section:'Disponibilitate'},
    {text_ro:'EPP disponibil in marimi diferite, potrivite personalului',text_en:'PPE available in different sizes, suitable for staff',ref:'OMS',section:'Disponibilitate'},
    {text_ro:'Stoc minim EPP pe sectii pentru pregatire criza / pandemie',text_en:'A minimum PPE stock is kept on wards for crisis or pandemic readiness',ref:'OMS',section:'Disponibilitate'},
    {text_ro:'Depozit EPP cu evidenta consumului si termen de valabilitate urmarit',text_en:'PPE store with consumption records and expiry tracking',ref:'OMS',section:'Disponibilitate'},
    {text_ro:'EPP adecvat riscului — masca FFP2/FFP3 vs chirurgicala, halat impermeabil unde necesar',text_en:'PPE matched to risk — FFP2/FFP3 vs surgical mask, impermeable gown where needed',ref:'OMS',section:'Alegerea EPP'},
    {text_ro:'Alegerea EPP se face pe evaluarea riscului procedurii, nu din obisnuinta',text_en:'PPE choice follows a risk assessment of the procedure, not habit',ref:'OMS',section:'Alegerea EPP'},
    {text_ro:'Protectia oculara/faciala se foloseste la procedurile cu risc de stropire',text_en:'Eye or face protection is used for procedures with splash risk',ref:'CDC',section:'Alegerea EPP'},
    {text_ro:'Mastile FFP sunt testate pentru etanseitate (fit test/fit check) la personalul expus',text_en:'FFP masks are fit-tested or fit-checked for exposed staff',ref:'OMS',section:'Alegerea EPP'},
    {text_ro:'Tehnica corecta imbracare EPP (donning) — ordinea: halat, masca, ochelari, manusi',text_en:'Correct donning sequence — gown, mask, eye protection, gloves',ref:'CDC',section:'Tehnica'},
    {text_ro:'Tehnica corecta dezbracare EPP (doffing) — pasul CRITIC pentru prevenirea contaminarii',text_en:'Correct doffing sequence — the critical step for preventing contamination',ref:'CDC',section:'Tehnica'},
    {text_ro:'Igiena mainilor se face imediat dupa scoaterea manusilor si la finalul dezechiparii',text_en:'Hand hygiene immediately after glove removal and at the end of doffing',ref:'OMS',section:'Tehnica'},
    {text_ro:'Manusile se schimba intre pacienti si intre zone curate si murdare la acelasi pacient',text_en:'Gloves are changed between patients and between clean and dirty sites on one patient',ref:'OMS',section:'Tehnica'},
    {text_ro:'Manusile NU inlocuiesc igiena mainilor si nu se dezinfecteaza pentru reutilizare',text_en:'Gloves do not replace hand hygiene and are not disinfected for reuse',ref:'OMS',section:'Tehnica'},
    {text_ro:'Exista spatiu si oglinda pentru dezechipare in zonele cu precautiuni',text_en:'A doffing space with a mirror exists in precaution areas',ref:'CDC',section:'Tehnica'},
    {text_ro:'EPP contaminat aruncat la cod 18 01 03* (deseuri infectioase) — nu amestecat',text_en:'Contaminated PPE discarded as infectious waste — not mixed',ref:'OMS 1226/2012',section:'Eliminare si instruire'},
    {text_ro:'Echipament specific servirea mesei (costum galben / halat unica folosinta + manusi + boneta + masca)',text_en:'Dedicated attire for meal service (gown, gloves, cap, mask)',ref:'OMS 1101/2016',section:'Eliminare si instruire'},
    {text_ro:'Instruire personal pe utilizarea EPP documentata (semestrial sau la schimbare protocoale)',text_en:'Documented PPE training (twice yearly or when protocols change)',ref:'OMS',section:'Eliminare si instruire'},
    {text_ro:'Se observa periodic practica reala de imbracare/dezbracare, nu doar instruirea teoretica',text_en:'Actual donning and doffing practice is periodically observed, not just taught',ref:'OMS',section:'Eliminare si instruire'}
  ],
  // v12.63: Audit Injection Safety & Sharps (WHO major focus area)
  injection_safety:[
    {text_ro:'Seringi si ace de unica folosinta — NU refolosite',text_en:'Single-use syringes and needles — never reused',ref:'OMS 2016',section:'Practica injectiei'},
    {text_ro:'Tehnica aseptica la pregatirea si administrarea injectiei',text_en:'Aseptic technique when preparing and giving the injection',ref:'OMS 2016',section:'Practica injectiei'},
    {text_ro:'O seringa noua pentru fiecare pacient SI pentru fiecare acces la flacon',text_en:'A new syringe for each patient AND for each vial entry',ref:'CDC SIP',section:'Practica injectiei'},
    {text_ro:'Solutiile perfuzabile si trusele nu se folosesc pentru mai multi pacienti',text_en:'Infusion solutions and sets are not used for more than one patient',ref:'CDC SIP',section:'Practica injectiei'},
    {text_ro:'Zona de preparare a injectiilor este curata, separata de zona de manipulare a materialului folosit',text_en:'The injection preparation area is clean and separate from the used-material area',ref:'OMS 2016',section:'Practica injectiei'},
    {text_ro:'Dopul flaconului se dezinfecteaza si se lasa sa se usuce inainte de punctie',text_en:'The vial stopper is disinfected and allowed to dry before puncture',ref:'CDC SIP',section:'Medicatie si flacoane'},
    {text_ro:'Flacoane multidoza — etichetate cu data deschiderii si termen de utilizare',text_en:'Multi-dose vials — labelled with opening date and expiry',ref:'OMS 2016',section:'Medicatie si flacoane'},
    {text_ro:'Flacoanele multidoza nu sunt pastrate in salon sau in caruciorul de tratament',text_en:'Multi-dose vials are not kept in the patient room or on the treatment trolley',ref:'CDC SIP',section:'Medicatie si flacoane'},
    {text_ro:'Se prefera flacoanele unidoza pentru pacientii cu risc si pentru medicatia de risc inalt',text_en:'Single-dose vials are preferred for at-risk patients and high-risk medication',ref:'CDC SIP',section:'Medicatie si flacoane'},
    {text_ro:'Medicatia preparata este administrata imediat sau etichetata cu ora prepararii',text_en:'Prepared medication is given immediately or labelled with the preparation time',ref:'CDC SIP',section:'Medicatie si flacoane'},
    {text_ro:'Cutii rigide pentru obiecte ascutite la punctul de ingrijire, max 3/4 pline',text_en:'Rigid sharps containers at the point of care, filled to max 3/4',ref:'OMS 2016',section:'Obiecte ascutite'},
    {text_ro:'Acele NU se reincapisoneaza, nu se indoaie si nu se detaseaza manual de seringa',text_en:'Needles are not recapped, bent or manually detached from the syringe',ref:'OMS 2016',section:'Obiecte ascutite'},
    {text_ro:'Cutiile pline sunt inchise definitiv si eliminate ca deseu intepator-taietor',text_en:'Full containers are permanently closed and disposed of as sharps waste',ref:'OMS 1226/2012',section:'Obiecte ascutite'},
    {text_ro:'Dispozitivele cu mecanism de siguranta sunt folosite acolo unde sunt disponibile',text_en:'Safety-engineered devices are used where available',ref:'Directiva 2010/32/UE',section:'Obiecte ascutite'},
    {text_ro:'Registru accident de intepare (BBP) + protocol post-expunere cunoscut de personal',text_en:'Needlestick injury register and a post-exposure protocol known to staff',ref:'Directiva 2010/32/UE',section:'Expunere accidentala'},
    {text_ro:'Profilaxie post-expunere disponibila (HBV, HIV) — kit + acces medic 24/7',text_en:'Post-exposure prophylaxis available (HBV, HIV) — kit and 24/7 physician access',ref:'OMS',section:'Expunere accidentala'},
    {text_ro:'Primul ajutor dupa intepare este afisat la punctele de ingrijire',text_en:'First aid after a needlestick is posted at points of care',ref:'OMS',section:'Expunere accidentala'},
    {text_ro:'Instruire personal anti-intepare documentata (tehnici, manipulare, eliminare)',text_en:'Documented staff training on sharps safety (technique, handling, disposal)',ref:'Directiva 2010/32/UE',section:'Expunere accidentala'}
  ],
  // v12.63: Audit Ambulatoriu IPC (justificat de volumul Ambulatoriu — Raport 2025: 47 probe)
  ambulatoriu_ipc:[
    {text_ro:'Exista un plan IPC scris pentru ambulatoriu, cu responsabil desemnat',text_en:'A written IPC plan for outpatient care exists, with a designated lead',ref:'CDC Outpatient 2016',section:'Organizare'},
    {text_ro:'Personalul din ambulatoriu are instruire IPC la angajare si anual',text_en:'Outpatient staff receive IPC training at hire and annually',ref:'CDC Outpatient 2016',section:'Organizare'},
    {text_ro:'Registru proceduri minim invazive + incidente IPC ambulatorii',text_en:'Register of minimally invasive procedures and outpatient IPC incidents',ref:'CDC Outpatient 2016',section:'Organizare'},
    {text_ro:'Triaj IPC la prezentare — simptome respiratorii, MDR suspect, plagi deschise',text_en:'IPC triage on arrival — respiratory symptoms, suspected MDR, open wounds',ref:'CDC Outpatient 2016',section:'Triaj si igiena respiratorie'},
    {text_ro:'Igiena respiratorie: masti disponibile la intrare, cos cu capac pentru servetele',text_en:'Respiratory hygiene: masks available at entry, lidded bin for tissues',ref:'CDC Outpatient 2016',section:'Triaj si igiena respiratorie'},
    {text_ro:'Pacientii cu simptome respiratorii sunt separati spatial sau programati distinct',text_en:'Patients with respiratory symptoms are spatially separated or scheduled apart',ref:'CDC Outpatient 2016',section:'Triaj si igiena respiratorie'},
    {text_ro:'Dozatoare cu solutie hidroalcoolica la intrare, in sala de asteptare si in fiecare cabinet',text_en:'Alcohol-based handrub dispensers at entry, in the waiting area and in each room',ref:'OMS',section:'Igiena mainilor'},
    {text_ro:'Igiena mainilor se face inainte si dupa fiecare pacient, inclusiv la consultatii scurte',text_en:'Hand hygiene before and after every patient, including brief consultations',ref:'OMS',section:'Igiena mainilor'},
    {text_ro:'Decontaminare suprafete intre pacienti in cabinete consultatie',text_en:'Surface decontamination between patients in consultation rooms',ref:'CDC Outpatient 2016',section:'Curatenie si suprafete'},
    {text_ro:'Timpul de contact al dezinfectantului este respectat, nu doar stergerea',text_en:'Disinfectant contact time is respected, not just wiping',ref:'CDC Outpatient 2016',section:'Curatenie si suprafete'},
    {text_ro:'Separare circuit curat/murdar in cabinete (mai ales dermato, ORL, oftalmologie)',text_en:'Clean/dirty separation within rooms (especially dermatology, ENT, ophthalmology)',ref:'CDC Outpatient 2016',section:'Curatenie si suprafete'},
    {text_ro:'Instrumente unica folosinta sau pre-sterilizate — trasabilitate documentata',text_en:'Single-use or pre-sterilised instruments — documented traceability',ref:'CDC Outpatient 2016',section:'Instrumentar si dispozitive'},
    {text_ro:'Instrumentarul reutilizabil se reproceseaza dupa procedura scrisa, cu evidenta',text_en:'Reusable instruments are reprocessed per written procedure, with records',ref:'OMS/PAHO 2016',section:'Instrumentar si dispozitive'},
    {text_ro:'Clasificarea Spaulding e aplicata: critic → sterilizare, semicritic → dezinfectie inalta',text_en:'Spaulding classification applied: critical to sterilisation, semi-critical to high-level disinfection',ref:'CDC Outpatient 2016',section:'Instrumentar si dispozitive'},
    {text_ro:'Sonde/echipamente de contact (ex. ecograf) sunt dezinfectate intre pacienti',text_en:'Contact probes and equipment (e.g. ultrasound) are disinfected between patients',ref:'CDC Outpatient 2016',section:'Instrumentar si dispozitive'},
    {text_ro:'Seringi si ace de unica folosinta, o singura utilizare, un singur pacient',text_en:'Single-use syringes and needles, one use, one patient',ref:'OMS 2016',section:'Injectii si medicatie'},
    {text_ro:'Flacoanele multidoza, daca se folosesc, sunt pastrate in zona curata de preparare',text_en:'Multi-dose vials, if used, are kept in the clean preparation area',ref:'CDC Outpatient 2016',section:'Injectii si medicatie'},
    {text_ro:'Cutii rigide pentru obiecte ascutite in fiecare cabinet unde se fac injectii',text_en:'Rigid sharps containers in every room where injections are given',ref:'OMS 2016',section:'Injectii si medicatie'},
    {text_ro:'Informare pacient cu instructiuni post-procedura scrise (ingrijire plaga, semne infectie)',text_en:'Written post-procedure instructions given to the patient (wound care, signs of infection)',ref:'CDC Outpatient 2016',section:'Informarea pacientului'},
    {text_ro:'Pacientul stie pe cine sa contacteze daca apar semne de infectie dupa externare',text_en:'The patient knows whom to contact if signs of infection appear after discharge',ref:'CDC Outpatient 2016',section:'Informarea pacientului'}
  ],
  // v12.69: Audit Circuit Lenjerie — topic distinct din Chestionar Control Asepsie
  circuit_lenjerie:[
    {text_ro:'Colectarea lenjeriei murdare in saci impermeabili, respectand codul de culori',text_en:'Soiled linen collected in impermeable bags following the colour code',ref:'CDC',section:'Colectare la sursa'},
    {text_ro:'Lenjeria se colecteaza la patul pacientului, fara a fi scuturata sau sortata in salon',text_en:'Linen is bagged at the bedside, not shaken or sorted in the room',ref:'CDC',section:'Colectare la sursa'},
    {text_ro:'Lenjeria contaminata cu sange/fluide se colecteaza separat, in sac dublu marcat',text_en:'Linen soiled with blood or fluids is collected separately, in a marked double bag',ref:'CDC',section:'Colectare la sursa'},
    {text_ro:'Sacii nu se umplu peste 3/4 si se inchid inainte de transport',text_en:'Bags are filled to max 3/4 and closed before transport',ref:'CDC',section:'Colectare la sursa'},
    {text_ro:'EPP adecvat pentru manipulare lenjerie murdara (manusi nesterile + sort)',text_en:'Adequate PPE for handling soiled linen (non-sterile gloves and apron)',ref:'CDC',section:'Manipulare si personal'},
    {text_ro:'Igiena mainilor se face dupa scoaterea EPP, la fiecare manipulare',text_en:'Hand hygiene is performed after PPE removal at every handling step',ref:'OMS',section:'Manipulare si personal'},
    {text_ro:'Manipularea la patul pacientului cu igiena mainilor anterioara si cu EPP adecvat',text_en:'Handling at the bedside preceded by hand hygiene and with adequate PPE',ref:'OMS',section:'Manipulare si personal'},
    {text_ro:'Personalul care manipuleaza lenjerie este instruit si instruirea e documentata',text_en:'Staff handling linen are trained and the training is documented',ref:'CDC',section:'Manipulare si personal'},
    {text_ro:'Transportul lenjeriei murdare la spalatorie in saci impermeabili, pe circuit separat (murdar)',text_en:'Soiled linen transported to the laundry in impermeable bags, on a separate dirty route',ref:'CDC',section:'Transport'},
    {text_ro:'Carucioarele de transport sunt dedicate si se dezinfecteaza dupa fiecare utilizare',text_en:'Transport trolleys are dedicated and disinfected after each use',ref:'CDC',section:'Transport'},
    {text_ro:'Receptionarea lenjeriei curate in saci curati, pe circuit separat (curat)',text_en:'Clean linen received in clean bags, on a separate clean route',ref:'CDC',section:'Transport'},
    {text_ro:'Parametrii de spalare (temperatura, timp, dozare) sunt monitorizati si inregistrati',text_en:'Wash parameters (temperature, time, dosing) are monitored and recorded',ref:'EN 14065',section:'Procesare'},
    {text_ro:'Exista contract si specificatie tehnica daca spalarea e externalizata',text_en:'A contract and technical specification exist if laundering is outsourced',ref:'EN 14065',section:'Procesare'},
    {text_ro:'Se face control microbiologic periodic al lenjeriei curate',text_en:'Periodic microbiological control of clean linen is performed',ref:'EN 14065',section:'Procesare'},
    {text_ro:'Depozitarea lenjeriei curate in dulapuri igienizate, pe rafturi, sub cheie',text_en:'Clean linen stored in sanitised, shelved, lockable cupboards',ref:'CDC',section:'Depozitare si evidenta'},
    {text_ro:'Stocul de lenjerie acopera necesarul pentru schimbarea conform protocolului',text_en:'The linen stock covers the need for protocol-compliant changes',ref:'CDC',section:'Depozitare si evidenta'},
    {text_ro:'Registru evidenta circuit lenjerie (cantitate, date, receptii)',text_en:'Linen circuit register (quantities, dates, receipts)',ref:'OMS',section:'Depozitare si evidenta'}
  ],
  // v12.65: Audit Vaccinare Personal (approach B — verificare operationala, FARA stocare date personale)
  // WHO IPC Component 3+5. Orice date vaccinale personale ale angajatilor ramân în registrul HR/Medicina Muncii,
  // aplicatia doar auditează existența sistemului si acoperirea agregată.
  vaccinare_personal:[
    {text_ro:'Registru vaccinal personal exista (fizic sau electronic, separat de CPIAAM Manager)',text_en:'A staff immunisation register exists (paper or electronic, kept outside this app)',ref:'CDC ACIP',section:'Organizare si evidenta'},
    {text_ro:'Registrul este tinut de medicina muncii, iar CPIAAM primeste doar date agregate',text_en:'The register is held by occupational health; IPC receives aggregate data only',ref:'GDPR art. 9',section:'Organizare si evidenta'},
    {text_ro:'Consimtamant GDPR (art. 9) colectat in scris de la fiecare persoana pentru fiecare vaccin inregistrat',text_en:'Written GDPR consent collected for each person and each recorded vaccine',ref:'GDPR art. 9',section:'Organizare si evidenta'},
    {text_ro:'Oferirea vaccinarii la angajare documentata in procedura HR (obligatoriu HBV)',text_en:'Vaccination offered at hire is documented in the HR procedure (HBV mandatory)',ref:'CDC ACIP',section:'Organizare si evidenta'},
    {text_ro:'Acoperire HBV (Hepatita B) personal medical > 90% — confirmata prin registru agregat',text_en:'Hepatitis B coverage of clinical staff above 90%, confirmed from the aggregate register',ref:'CDC ACIP',section:'Acoperire vaccinala'},
    {text_ro:'Se verifica raspunsul post-vaccinal HBV (anti-HBs) la personalul expus',text_en:'Post-vaccination anti-HBs response is checked for exposed staff',ref:'CDC ACIP',section:'Acoperire vaccinala'},
    {text_ro:'Campanie vaccinare gripa sezoniera organizata anual, cu rata de acoperire raportata',text_en:'An annual seasonal influenza campaign is run, with coverage reported',ref:'CDC ACIP',section:'Acoperire vaccinala'},
    {text_ro:'Rata de acoperire antigripala este calculata pe categorii (medici, asistenti, auxiliar)',text_en:'Influenza coverage is computed by staff category (doctors, nurses, auxiliary)',ref:'ECDC',section:'Acoperire vaccinala'},
    {text_ro:'Se verifica imunizarea pentru rujeola-oreion-rubeola si varicela la personalul fara istoric',text_en:'MMR and varicella immunity is verified for staff without documented history',ref:'CDC ACIP',section:'Acoperire vaccinala'},
    {text_ro:'Rezultatele acoperirii sunt raportate comitetului si folosite ca indicator anual',text_en:'Coverage results are reported to the committee and used as an annual indicator',ref:'OMS',section:'Acoperire vaccinala'},
    {text_ro:'Personalul refuzant semneaza o declaratie si primeste informare privind riscul',text_en:'Staff who decline sign a declination form and receive risk information',ref:'CDC ACIP',section:'Refuz si contraindicatii'},
    {text_ro:'Procedura post-expunere accidentala (BBP) disponibila si cunoscuta de personal — kit + medic 24/7',text_en:'Post-exposure procedure available and known to staff — kit and 24/7 physician access',ref:'OMS',section:'Expunere accidentala'},
    {text_ro:'Registru accidente de expunere la sange/fluide completat lunar, cu raport anual la Medicina Muncii',text_en:'Blood/fluid exposure register completed monthly, with an annual report to occupational health',ref:'Directiva 2010/32/UE',section:'Expunere accidentala'},
    {text_ro:'Personalul nevaccinat expus primeste profilaxie post-expunere in intervalul recomandat',text_en:'Unvaccinated exposed staff receive post-exposure prophylaxis within the recommended window',ref:'CDC ACIP',section:'Expunere accidentala'}
  ],
  // v12.63: Audit Raspuns Focar (Outbreak Response Readiness)
  raspuns_focar:[
    {text_ro:'Procedura scrisa de raspuns la focar este disponibila si actualizata',text_en:'A written outbreak response procedure is available and current',ref:'ECDC',section:'Pregatire'},
    {text_ro:'Echipa de raspuns rapid desemnata (epidemiolog, microbiolog, manager, sef sectie)',text_en:'A rapid response team is designated (epidemiologist, microbiologist, manager, ward head)',ref:'ECDC',section:'Pregatire'},
    {text_ro:'Kit preluare cazuri (EPP, containere probe, formulare raportare) gata accesibil',text_en:'A case-handling kit (PPE, sample containers, forms) is readily accessible',ref:'ECDC',section:'Pregatire'},
    {text_ro:'Registru focar disponibil + exercitii table-top anuale pentru familiarizare',text_en:'An outbreak register exists and annual table-top exercises are run',ref:'ECDC',section:'Pregatire'},
    {text_ro:'Pragul de alerta este definit in scris (numarul de cazuri care declanseaza ancheta)',text_en:'The alert threshold is defined in writing (case count that triggers investigation)',ref:'ECDC',section:'Detectie si confirmare'},
    {text_ro:'Exista mecanism de detectare precoce din datele de laborator si de supraveghere',text_en:'An early-detection mechanism exists from laboratory and surveillance data',ref:'ECDC',section:'Detectie si confirmare'},
    {text_ro:'Se confirma existenta focarului prin comparatie cu incidenta de fond',text_en:'The outbreak is confirmed by comparison with the baseline incidence',ref:'ECDC',section:'Detectie si confirmare'},
    {text_ro:'Se foloseste o definitie de caz scrisa, aplicata uniform pe durata anchetei',text_en:'A written case definition is used, applied uniformly throughout the investigation',ref:'ECDC',section:'Ancheta'},
    {text_ro:'Se construieste curba epidemica si lista liniara a cazurilor',text_en:'An epidemic curve and a line list of cases are produced',ref:'ECDC',section:'Ancheta'},
    {text_ro:'Pacienti contact identificabili rapid din registrele electronice/pe hartie',text_en:'Contact patients can be identified quickly from electronic or paper records',ref:'ECDC',section:'Ancheta'},
    {text_ro:'Se formuleaza si se testeaza o ipoteza privind sursa si modul de transmitere',text_en:'A hypothesis on source and transmission is formulated and tested',ref:'ECDC',section:'Ancheta'},
    {text_ro:'Se recolteaza probe de mediu si de la personal atunci cand ipoteza o justifica',text_en:'Environmental and staff samples are taken when the hypothesis warrants it',ref:'ECDC',section:'Ancheta'},
    {text_ro:'Masurile de control se aplica imediat, fara a astepta finalizarea anchetei',text_en:'Control measures are applied immediately, without waiting for the investigation to end',ref:'ECDC',section:'Control'},
    {text_ro:'Se dispun izolarea/cohortarea si intarirea curateniei in zona afectata',text_en:'Isolation or cohorting and enhanced cleaning are implemented in the affected area',ref:'ECDC',section:'Control'},
    {text_ro:'Se restrictioneaza internarile/transferurile in zona afectata daca este necesar',text_en:'Admissions or transfers to the affected area are restricted if needed',ref:'ECDC',section:'Control'},
    {text_ro:'Notificare DSP in max 24-48h prevazuta in procedura',text_en:'Notification of the health authority within 24-48h is part of the procedure',ref:'ECDC',section:'Comunicare si inchidere'},
    {text_ro:'Comunicarea catre personal, pacienti si apartinatori este planificata si documentata',text_en:'Communication to staff, patients and families is planned and documented',ref:'ECDC',section:'Comunicare si inchidere'},
    {text_ro:'Inchiderea focarului se declara pe criterii scrise (perioada fara cazuri noi)',text_en:'Outbreak closure is declared on written criteria (period with no new cases)',ref:'ECDC',section:'Comunicare si inchidere'},
    {text_ro:'Lesson learned dupa focare anterioare documentate si comunicate personalului',text_en:'Lessons learned from previous outbreaks are documented and shared with staff',ref:'ECDC',section:'Comunicare si inchidere'},
    {text_ro:'Raportul final de focar este intocmit si arhivat',text_en:'A final outbreak report is written and archived',ref:'ECDC',section:'Comunicare si inchidere'}
  ],
  // v12.62: Audit Precautiuni de Izolare (justificat de rata MDR — Raport 2025: 66,7%)
  precautiuni_izolare:[
    {text_ro:'Identificare pacient cu precautiuni speciale la internare (triaj MDR, simptomatici)',text_en:'Patients needing precautions are identified at admission (MDR triage, symptomatic)',ref:'CDC 2007',section:'Identificare si semnalizare'},
    {text_ro:'Semne vizibile la intrarea in salon indicand tipul de precautiuni (contact / picaturi / aer)',text_en:'Visible signage at the room entrance indicating the precaution type',ref:'CDC 2007',section:'Identificare si semnalizare'},
    {text_ro:'Tipul de precautiuni ales corespunde caii de transmitere a agentului',text_en:'The chosen precaution type matches the transmission route of the agent',ref:'CDC 2007',section:'Identificare si semnalizare'},
    {text_ro:'Informatia despre precautiuni insoteste pacientul la transfer intre sectii',text_en:'Precaution information follows the patient on transfer between wards',ref:'CDC 2007',section:'Identificare si semnalizare'},
    {text_ro:'EPP corespunzator disponibil in fata salonului, in cantitate suficienta',text_en:'Appropriate PPE available outside the room in sufficient quantity',ref:'CDC 2007',section:'Aplicarea precautiunilor'},
    {text_ro:'Respectarea celor 5 momente OMS la fiecare contact cu pacientul izolat',text_en:'WHO 5 moments respected at every contact with the isolated patient',ref:'OMS',section:'Aplicarea precautiunilor'},
    {text_ro:'Tehnica corecta imbracare/dezbracare EPP (donning/doffing)',text_en:'Correct PPE donning and doffing technique',ref:'CDC 2007',section:'Aplicarea precautiunilor'},
    {text_ro:'Echipament dedicat pacientului (stetoscop, termometru) sau dezinfectat intre pacienti',text_en:'Patient-dedicated equipment (stethoscope, thermometer) or disinfected between patients',ref:'CDC 2007',section:'Aplicarea precautiunilor'},
    {text_ro:'Pacientul este cazat singur sau cohortat cu pacienti cu acelasi agent',text_en:'The patient is in a single room or cohorted with patients carrying the same agent',ref:'CDC 2007',section:'Aplicarea precautiunilor'},
    {text_ro:'Usa salonului ramane inchisa la precautiuni de transmitere aeriana',text_en:'The room door stays closed for airborne precautions',ref:'CDC 2007',section:'Aplicarea precautiunilor'},
    {text_ro:'Pacientul poarta masca chirurgicala cand paraseste salonul, daca e cazul',text_en:'The patient wears a surgical mask when leaving the room, where applicable',ref:'CDC 2007',section:'Aplicarea precautiunilor'},
    {text_ro:'Vizitatorii sunt informati si instruiti privind precautiunile aplicate',text_en:'Visitors are informed and instructed on the precautions in place',ref:'CDC 2007',section:'Aplicarea precautiunilor'},
    {text_ro:'Curatenia in salonul de izolare se face ultima, cu ustensile dedicate',text_en:'Isolation room cleaning is done last, with dedicated equipment',ref:'CDC 2007',section:'Curatenie si deseuri'},
    {text_ro:'Frecventa curateniei in salonul de izolare este crescuta fata de standard',text_en:'Cleaning frequency in the isolation room is increased above standard',ref:'CDC 2007',section:'Curatenie si deseuri'},
    {text_ro:'Curatenia terminala se face dupa externare, inainte de ocuparea patului',text_en:'Terminal cleaning is done after discharge, before the bed is reoccupied',ref:'CDC 2007',section:'Curatenie si deseuri'},
    {text_ro:'Deseurile si lenjeria din salonul de izolare se gestioneaza ca infectioase',text_en:'Waste and linen from the isolation room are handled as infectious',ref:'OMS 1226/2012',section:'Curatenie si deseuri'},
    {text_ro:'Transport pacient izolat cu notificare prealabila a serviciilor destinatare (radiologie, bloc operator)',text_en:'Isolated patient transport with prior notification of receiving services',ref:'CDC 2007',section:'Transport si ridicare'},
    {text_ro:'Ridicare precautiuni doar pe criterii medicale documentate (culturi negative, vindecare)',text_en:'Precautions are lifted only on documented medical criteria',ref:'CDC 2007',section:'Transport si ridicare'},
    {text_ro:'Personal instruit in managementul precautiilor de izolare, cu dovada scrisa',text_en:'Staff trained in isolation management, with written evidence',ref:'CDC 2007',section:'Transport si ridicare'},
    {text_ro:'Triaj epidemiologic zilnic al personalului (simptome respiratorii, febra) consemnat in registru',text_en:'Daily epidemiological screening of staff recorded in a register',ref:'OMS',section:'Transport si ridicare'}
  ],
  deseuri:[
    {text_ro:'Separarea deseurilor la sursa — containere distincte pe categorii',text_en:'Waste segregation at source — distinct containers per category',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Containere etichetate corect (cod culoare + cod deseu)',text_en:'Containers correctly labeled (color code + waste code)',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Saci galbeni pentru deseuri periculoase — integri si inchisi corect',text_en:'Yellow bags for hazardous waste — intact and properly sealed',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Cutii de carton rigide pentru obiecte ascutite/taietoare — max 3/4 pline',text_en:'Rigid cardboard boxes for sharps — max 3/4 full',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Depozitare temporara — spatiu dedicat, acces restrictionat, curat',text_en:'Temporary storage — dedicated area, restricted access, clean',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Temperatura depozitare temporara < 20°C (sau < 4°C daca > 48h)',text_en:'Temporary storage temp < 20°C (or < 4°C if > 48h)',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Transport intern pe circuite separate (curat/murdar)',text_en:'Internal transport on separate circuits (clean/dirty)',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Carucioare transport curatate si dezinfectate dupa fiecare utilizare',text_en:'Transport carts cleaned and disinfected after each use',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Evidenta cantarire pe categorii de deseuri — registru completat',text_en:'Weighing records per waste category — registry completed',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Contract valid cu firma de eliminare deseuri periculoase',text_en:'Valid contract with hazardous waste disposal company',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Borderouri de predare-primire completate si arhivate',text_en:'Handover forms completed and archived',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Personal instruit — evidenta instruirii privind gestionarea deseurilor',text_en:'Staff trained — waste management training records',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Echipament de protectie (manusi groase, sort) disponibil pentru personalul de curatenie',text_en:'Protective equipment (thick gloves, apron) available for cleaning staff',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Nu se recicleaza sau refolosesc obiecte din deseuri periculoase',text_en:'Hazardous waste items are not recycled or reused',ref:COUNTRY.regulations.wasteOrder},
    {text_ro:'Deseuri lichide (chimice, farmaceutice) — colectare si eliminare conform',text_en:'Liquid waste (chemical, pharmaceutical) — compliant collection and disposal',ref:COUNTRY.regulations.wasteOrder}
  ],
  // v13.55 — Auditul programului de Antibiotic Stewardship, structurat pe cele 7 elemente
  // de baza CDC (Core Elements of Hospital Antibiotic Stewardship Programs).
  // Grila evalueaza PROGRAMUL (o data pe an), nu prescriptiile — pentru prescriptii vezi grila
  // separata "Audit clinic FO — antibiotice" (indicatorii ECDC/Global-PPS).
  stewardship:[
    // 1. Leadership commitment
    {text_ro:'Conducerea spitalului a aprobat formal programul de utilizare judicioasa a antibioticelor (decizie/dispozitie scrisa)',text_en:'Hospital leadership has formally approved the antibiotic stewardship program (written decision)',ref:'CDC Core Elements — Leadership',section:'1. Angajamentul conducerii'},
    {text_ro:'Programul are resurse alocate (timp de lucru dedicat, buget, suport IT)',text_en:'The program has allocated resources (dedicated work time, budget, IT support)',ref:'CDC Core Elements — Leadership',section:'1. Angajamentul conducerii'},
    {text_ro:'Rezultatele programului sunt prezentate periodic conducerii si Comitetului de prevenire',text_en:'Program results are periodically presented to leadership and the prevention committee',ref:'CDC Core Elements — Leadership',section:'1. Angajamentul conducerii'},
    // 2. Accountability
    {text_ro:'Este desemnat prin decizie un responsabil (lider) al programului de stewardship',text_en:'A program leader is formally designated by written decision',ref:'CDC Core Elements — Accountability',section:'2. Responsabilitate'},
    {text_ro:'Responsabilitatile liderului sunt descrise in fisa postului sau in decizie',text_en:'Leader responsibilities are described in the job description or decision',ref:'CDC Core Elements — Accountability',section:'2. Responsabilitate'},
    // 3. Pharmacy expertise
    {text_ro:'Un farmacist este desemnat co-responsabil pentru imbunatatirea prescrierii antibioticelor',text_en:'A pharmacist is designated as co-lead for improving antibiotic prescribing',ref:'CDC Core Elements — Pharmacy expertise',section:'3. Expertiza farmaceutica'},
    {text_ro:'Farmacia furnizeaza periodic datele de consum (cantitati/DDD) catre program',text_en:'Pharmacy regularly provides consumption data (quantities/DDD) to the program',ref:'CDC Core Elements — Pharmacy expertise',section:'3. Expertiza farmaceutica'},
    // 4. Action
    {text_ro:'Exista ghid local de antibioterapie empirica, bazat pe antibiograma locala, actualizat in ultimele 24 de luni',text_en:'A local empiric antibiotic guideline based on the local antibiogram exists, updated in the last 24 months',ref:'CDC Core Elements — Action',section:'4. Actiuni'},
    {text_ro:'Exista lista antibioticelor cu regim restrictionat si procedura de avizare',text_en:'A restricted antibiotic list and approval procedure exist',ref:'CDC Core Elements — Action',section:'4. Actiuni'},
    {text_ro:'Se practica reevaluarea la 48-72h („antibiotic time-out") documentata in foaia de observatie',text_en:'A documented 48-72h review ("antibiotic time-out") is practiced in the patient chart',ref:'CDC Core Elements — Action',section:'4. Actiuni'},
    {text_ro:'Exista protocol de trecere IV → oral pentru antibioticele cu biodisponibilitate buna',text_en:'An IV to oral switch protocol exists for antibiotics with good bioavailability',ref:'CDC Core Elements — Action',section:'4. Actiuni'},
    {text_ro:'Profilaxia antibiotica perioperatorie este protocolizata si limitata la maximum 24h',text_en:'Perioperative antibiotic prophylaxis is protocolized and limited to max 24h',ref:'CDC Core Elements — Action',section:'4. Actiuni'},
    // 5. Tracking
    {text_ro:'Se monitorizeaza consumul de antibiotice in DDD/100 zile-pat, pe sectii',text_en:'Antibiotic consumption is monitored as DDD/100 patient-days, per ward',ref:'CDC Core Elements — Tracking',section:'5. Monitorizare'},
    {text_ro:'Se monitorizeaza distributia AWaRe (Access / Watch / Reserve)',text_en:'AWaRe distribution (Access / Watch / Reserve) is monitored',ref:'CDC Core Elements — Tracking',section:'5. Monitorizare'},
    {text_ro:'Se monitorizeaza rezistenta la antibiotice prin antibiograma locala',text_en:'Antimicrobial resistance is monitored through the local antibiogram',ref:'CDC Core Elements — Tracking',section:'5. Monitorizare'},
    {text_ro:'Se auditeaza periodic calitatea prescrierii pe foile de observatie',text_en:'Prescribing quality is periodically audited on patient charts',ref:'CDC Core Elements — Tracking',section:'5. Monitorizare'},
    // 6. Reporting
    {text_ro:'Datele de consum si rezistenta sunt raportate periodic medicilor prescriptori si sefilor de sectie',text_en:'Consumption and resistance data are periodically reported to prescribers and ward heads',ref:'CDC Core Elements — Reporting',section:'6. Raportare'},
    {text_ro:'Consumul clasificat AWaRe este publicat conform cerintelor legale',text_en:'AWaRe-classified consumption is published per legal requirements',ref:'CDC Core Elements — Reporting',section:'6. Raportare'},
    // 7. Education
    {text_ro:'Personalul medical este instruit anual privind utilizarea judicioasa a antibioticelor',text_en:'Medical staff receive annual training on judicious antibiotic use',ref:'CDC Core Elements — Education',section:'7. Educatie'},
    {text_ro:'Exista materiale informative privind rezistenta la antibiotice pentru pacienti/apartinatori',text_en:'Informational materials on antibiotic resistance exist for patients/families',ref:'CDC Core Elements — Education',section:'7. Educatie'}
  ],
  // v13.56 — CELE 8 COMPONENTE DE BAZA IPC (OMS / IPCAF). Evaluare ANUALA, verificata de DSP.
  // Este o grila de conformitate pe cele 8 componente, nu instrumentul IPCAF complet cu scor 0-800
  // (acela e un instrument de cercetare OMS); ce cere ordinul e evaluarea anuala pe componente.
  ipcaf:[
    {text_ro:'Exista un program IPC scris, cu obiective anuale si activitati definite',text_en:'A written IPC programme with annual objectives and defined activities exists',ref:'OMS — Componenta 1',section:'1. Programul IPC'},
    {text_ro:'Echipa IPC are personal dedicat, cu norma stabilita si fise de post',text_en:'The IPC team has dedicated staff with defined workload and job descriptions',ref:'OMS — Componenta 1',section:'1. Programul IPC'},
    {text_ro:'Exista un comitet multidisciplinar care sprijina programul IPC',text_en:'A multidisciplinary committee supports the IPC programme',ref:'OMS — Componenta 1',section:'1. Programul IPC'},
    {text_ro:'Programul are buget propriu identificabil',text_en:'The programme has an identifiable dedicated budget',ref:'OMS — Componenta 1',section:'1. Programul IPC'},
    {text_ro:'Exista ghiduri/proceduri scrise pentru principalele activitati IPC (igiena mainilor, precautiuni, sterilizare, deseuri)',text_en:'Written guidelines exist for the main IPC activities',ref:'OMS — Componenta 2',section:'2. Ghiduri IPC'},
    {text_ro:'Ghidurile sunt adaptate contextului local si revizuite periodic',text_en:'Guidelines are adapted to the local context and periodically reviewed',ref:'OMS — Componenta 2',section:'2. Ghiduri IPC'},
    {text_ro:'Personalul relevant a fost instruit pe ghidurile aplicabile postului sau',text_en:'Relevant staff have been trained on the guidelines applicable to their role',ref:'OMS — Componenta 2',section:'2. Ghiduri IPC'},
    {text_ro:'Aplicarea ghidurilor este monitorizata prin audit',text_en:'Guideline adherence is monitored through audit',ref:'OMS — Componenta 2',section:'2. Ghiduri IPC'},
    {text_ro:'Instruirea IPC se face cel putin anual pentru tot personalul cu risc',text_en:'IPC training is delivered at least annually to all at-risk staff',ref:'OMS — Componenta 3',section:'3. Educatie si instruire'},
    {text_ro:'Instruirea include componenta practica, nu doar prezentare teoretica',text_en:'Training includes a practical component, not only theory',ref:'OMS — Componenta 3',section:'3. Educatie si instruire'},
    {text_ro:'Se evalueaza cunostintele dobandite (test/chestionar) si se pastreaza evidenta',text_en:'Acquired knowledge is assessed (test) and records are kept',ref:'OMS — Componenta 3',section:'3. Educatie si instruire'},
    {text_ro:'Personalul nou angajat este instruit IPC inainte de a incepe activitatea',text_en:'Newly hired staff receive IPC training before starting work',ref:'OMS — Componenta 3',section:'3. Educatie si instruire'},
    {text_ro:'Se desfasoara supraveghere activa a IAAM, cu definitii de caz standardizate',text_en:'Active HAI surveillance is performed using standardised case definitions',ref:'OMS — Componenta 4',section:'4. Supravegherea IAAM'},
    {text_ro:'Datele de supraveghere sunt analizate si transformate in indicatori (rate, nu numai numere)',text_en:'Surveillance data are analysed into indicators (rates, not just counts)',ref:'OMS — Componenta 4',section:'4. Supravegherea IAAM'},
    {text_ro:'Rezultatele sunt comunicate periodic sectiilor si conducerii',text_en:'Results are periodically communicated to wards and management',ref:'OMS — Componenta 4',section:'4. Supravegherea IAAM'},
    {text_ro:'Exista procedura de detectare si raspuns la focar',text_en:'An outbreak detection and response procedure exists',ref:'OMS — Componenta 4',section:'4. Supravegherea IAAM'},
    {text_ro:'Se implementeaza strategii multimodale (nu doar afise sau doar instruire)',text_en:'Multimodal strategies are implemented (not posters or training alone)',ref:'OMS — Componenta 5',section:'5. Strategii multimodale'},
    {text_ro:'Strategiile includ schimbarea sistemului (dotare, infrastructura), nu doar comportament',text_en:'Strategies include system change (supplies, infrastructure), not just behaviour',ref:'OMS — Componenta 5',section:'5. Strategii multimodale'},
    {text_ro:'Exista campanii/echipe locale („champions") care sustin implementarea',text_en:'Local champions or campaigns support implementation',ref:'OMS — Componenta 5',section:'5. Strategii multimodale'},
    {text_ro:'Se auditeaza periodic practicile IPC (igiena mainilor si altele)',text_en:'IPC practices are periodically audited (hand hygiene and others)',ref:'OMS — Componenta 6',section:'6. Monitorizare, audit si feedback'},
    {text_ro:'Rezultatele auditurilor sunt returnate ca feedback celor auditati',text_en:'Audit results are fed back to those audited',ref:'OMS — Componenta 6',section:'6. Monitorizare, audit si feedback'},
    {text_ro:'Feedback-ul se face la timp (nu la luni distanta de audit)',text_en:'Feedback is timely (not months after the audit)',ref:'OMS — Componenta 6',section:'6. Monitorizare, audit si feedback'},
    {text_ro:'Se stabilesc masuri corective si se verifica realizarea lor',text_en:'Corrective actions are set and their completion is verified',ref:'OMS — Componenta 6',section:'6. Monitorizare, audit si feedback'},
    {text_ro:'Se respecta numarul de paturi si distanta minima intre paturi',text_en:'Bed numbers and minimum spacing between beds are respected',ref:'OMS — Componenta 7',section:'7. Incarcatura de lucru, personal si paturi'},
    {text_ro:'Nivelul de incadrare cu personal este adecvat volumului de activitate',text_en:'Staffing levels are adequate for the workload',ref:'OMS — Componenta 7',section:'7. Incarcatura de lucru, personal si paturi'},
    {text_ro:'Gradul de ocupare nu depaseste capacitatea sectiei in mod curent',text_en:'Occupancy does not routinely exceed ward capacity',ref:'OMS — Componenta 7',section:'7. Incarcatura de lucru, personal si paturi'},
    {text_ro:'Apa curenta, sapun si solutie hidroalcoolica sunt disponibile permanent la punctul de ingrijire',text_en:'Running water, soap and alcohol-based handrub are permanently available at the point of care',ref:'OMS — Componenta 8',section:'8. Mediu, materiale si echipamente'},
    {text_ro:'Echipamentul individual de protectie este disponibil in cantitate si marimi suficiente',text_en:'PPE is available in sufficient quantity and sizes',ref:'OMS — Componenta 8',section:'8. Mediu, materiale si echipamente'},
    {text_ro:'Exista capacitate adecvata de curatenie, dezinfectie si sterilizare',text_en:'Adequate cleaning, disinfection and sterilisation capacity exists',ref:'OMS — Componenta 8',section:'8. Mediu, materiale si echipamente'},
    {text_ro:'Exista camere de izolare sau posibilitatea de cohortare a pacientilor',text_en:'Isolation rooms or patient cohorting capability exist',ref:'OMS — Componenta 8',section:'8. Mediu, materiale si echipamente'},
    {text_ro:'Gestionarea deseurilor si a lenjeriei se face in conditii de siguranta',text_en:'Waste and linen are managed safely',ref:'OMS — Componenta 8',section:'8. Mediu, materiale si echipamente'}
  ],
  // v13.56 — Preparate sterile (solutii, truse, campuri): audit trimestrial.
  preparate_sterile:[
    {text_ro:'Zona de preparare este separata de zonele de trafic si de zonele murdare',text_en:'The preparation area is separated from traffic and dirty zones',ref:''+COUNTRY.regulations.mainOrder+'',section:'Spatiu si conditii'},
    {text_ro:'Suprafetele si mobilierul din zona de preparare sunt lavabile si dezinfectate inainte de fiecare sesiune',text_en:'Surfaces and furniture are washable and disinfected before each session',ref:''+COUNTRY.regulations.mainOrder+'',section:'Spatiu si conditii'},
    {text_ro:'Accesul in zona de preparare este limitat la personalul instruit',text_en:'Access to the preparation area is limited to trained staff',ref:''+COUNTRY.regulations.mainOrder+'',section:'Spatiu si conditii'},
    {text_ro:'Personalul respecta igiena mainilor si poarta echipament adecvat (masca, boneta, manusi sterile)',text_en:'Staff perform hand hygiene and wear appropriate attire (mask, cap, sterile gloves)',ref:''+COUNTRY.regulations.mainOrder+'',section:'Tehnica aseptica'},
    {text_ro:'Se respecta tehnica aseptica de deschidere a ambalajelor sterile',text_en:'Aseptic technique is used when opening sterile packaging',ref:''+COUNTRY.regulations.mainOrder+'',section:'Tehnica aseptica'},
    {text_ro:'Dopurile flacoanelor se dezinfecteaza si se lasa sa se usuce inainte de punctie',text_en:'Vial stoppers are disinfected and allowed to dry before puncture',ref:''+COUNTRY.regulations.mainOrder+'',section:'Tehnica aseptica'},
    {text_ro:'Se foloseste ac si seringa noua pentru fiecare preparare',text_en:'A new needle and syringe are used for each preparation',ref:''+COUNTRY.regulations.mainOrder+'',section:'Tehnica aseptica'},
    {text_ro:'Flacoanele multidoza sunt etichetate cu data si ora deschiderii',text_en:'Multi-dose vials are labelled with date and time of opening',ref:''+COUNTRY.regulations.mainOrder+'',section:'Etichetare si valabilitate'},
    {text_ro:'Preparatele au eticheta cu denumire, concentratie, data/ora prepararii si termen de utilizare',text_en:'Preparations are labelled with name, concentration, preparation date/time and expiry',ref:''+COUNTRY.regulations.mainOrder+'',section:'Etichetare si valabilitate'},
    {text_ro:'Preparatele nefolosite in intervalul admis se elimina, nu se pastreaza',text_en:'Preparations not used within the allowed interval are discarded, not kept',ref:''+COUNTRY.regulations.mainOrder+'',section:'Etichetare si valabilitate'},
    {text_ro:'Se verifica integritatea ambalajului si indicatorul de sterilizare inainte de utilizare',text_en:'Package integrity and the sterilisation indicator are checked before use',ref:''+COUNTRY.regulations.mainOrder+'',section:'Materiale sterile'},
    {text_ro:'Materialele sterile sunt depozitate curat, uscat, ferite de praf si de umezeala',text_en:'Sterile materials are stored clean, dry and protected from dust and moisture',ref:''+COUNTRY.regulations.mainOrder+'',section:'Materiale sterile'},
    {text_ro:'Se respecta principiul „primul intrat — primul iesit" la stocul de material steril',text_en:'FIFO is applied to the sterile stock',ref:''+COUNTRY.regulations.mainOrder+'',section:'Materiale sterile'},
    {text_ro:'Exista evidenta scrisa a preparatelor efectuate (registru sau fisa)',text_en:'A written record of preparations exists',ref:''+COUNTRY.regulations.mainOrder+'',section:'Evidenta'},
    {text_ro:'Personalul care prepara este instruit si instruirea este documentata',text_en:'Staff performing preparations are trained and training is documented',ref:''+COUNTRY.regulations.mainOrder+'',section:'Evidenta'}
  ],
  // v13.56 — Circuite functionale: audit trimestrial. Separat de circuit_lenjerie (doar lenjerie).
  circuite_functionale:[
    {text_ro:'Circuitul curat si cel murdar sunt separate fizic sau in timp, si sunt marcate',text_en:'Clean and dirty flows are separated physically or in time, and are marked',ref:''+COUNTRY.regulations.mainOrder+'',section:'Principii generale'},
    {text_ro:'Nu exista incrucisari intre circuitul steril si cel al deseurilor',text_en:'No crossing between the sterile flow and the waste flow',ref:''+COUNTRY.regulations.mainOrder+'',section:'Principii generale'},
    {text_ro:'Circuitele sunt afisate/documentate si cunoscute de personal',text_en:'Flows are documented and known by staff',ref:''+COUNTRY.regulations.mainOrder+'',section:'Principii generale'},
    {text_ro:'Circuitul pacientului: internare, investigatii, sala de operatie, salon — fara intoarceri prin zone murdare',text_en:'Patient flow avoids return through dirty zones',ref:''+COUNTRY.regulations.mainOrder+'',section:'Circuitul pacientului'},
    {text_ro:'Pacientii cu izolare/precautiuni de contact au traseu si programare separate',text_en:'Patients under isolation have separate routing and scheduling',ref:''+COUNTRY.regulations.mainOrder+'',section:'Circuitul pacientului'},
    {text_ro:'Circuitul instrumentarului: murdar → spalare/dezinfectie → ambalare → sterilizare → depozitare, intr-un singur sens',text_en:'Instrument flow is unidirectional: dirty to washing to packing to sterilisation to storage',ref:''+COUNTRY.regulations.mainOrder+'',section:'Circuitul instrumentarului'},
    {text_ro:'Instrumentarul steril nu traverseaza zone de reprocesare murdara',text_en:'Sterile instruments do not cross dirty reprocessing zones',ref:''+COUNTRY.regulations.mainOrder+'',section:'Circuitul instrumentarului'},
    {text_ro:'Circuitul alimentelor: receptie, preparare, distributie si returnarea veselei sunt separate',text_en:'Food flow: receipt, preparation, distribution and dish return are separated',ref:''+COUNTRY.regulations.mainOrder+'',section:'Circuitul alimentelor'},
    {text_ro:'Carucioarele de alimente nu sunt folosite pentru alt tip de transport',text_en:'Food trolleys are not used for other transport',ref:''+COUNTRY.regulations.mainOrder+'',section:'Circuitul alimentelor'},
    {text_ro:'Circuitul lenjeriei: curata si murdara nu se intersecteaza, transport in recipiente inchise',text_en:'Linen flow: clean and dirty do not cross; transport in closed containers',ref:''+COUNTRY.regulations.mainOrder+'',section:'Lenjerie si deseuri'},
    {text_ro:'Circuitul deseurilor se face pe traseu si la ore stabilite, in recipiente inchise',text_en:'Waste flow follows a set route and schedule, in closed containers',ref:''+COUNTRY.regulations.wasteOrder+'',section:'Lenjerie si deseuri'},
    {text_ro:'Spatiul de depozitare temporara a deseurilor este securizat si marcat',text_en:'Temporary waste storage is secured and marked',ref:''+COUNTRY.regulations.wasteOrder+'',section:'Lenjerie si deseuri'},
    {text_ro:'Circuitul personalului: vestiare filtru, echipare/dezechipare in spatii dedicate',text_en:'Staff flow: filter changing rooms, gowning and de-gowning in dedicated spaces',ref:''+COUNTRY.regulations.mainOrder+'',section:'Circuitul personalului'},
    {text_ro:'Circuitul vizitatorilor este reglementat, cu program si acces limitat in zonele de risc',text_en:'Visitor flow is regulated, with limited access to risk areas',ref:''+COUNTRY.regulations.mainOrder+'',section:'Circuitul personalului'}
  ],
  // v13.56 — Auto-evaluarea sistemului de supraveghere. Atributele CDC pentru evaluarea
  // sistemelor de supraveghere in sanatate publica, cerute ca auto-evaluare de noul ordin.
  autoeval_supraveghere:[
    {text_ro:'Definitiile de caz sunt clare si aplicate uniform de toti cei care raporteaza',text_en:'Case definitions are clear and applied uniformly by all reporters',ref:'Atribute CDC — simplitate',section:'Simplitate'},
    {text_ro:'Fluxul de raportare are pasi putini si este usor de urmat',text_en:'The reporting flow has few steps and is easy to follow',ref:'Atribute CDC — simplitate',section:'Simplitate'},
    {text_ro:'Timpul necesar completarii unei fise este rezonabil pentru personalul de sectie',text_en:'Time to complete a case form is reasonable for ward staff',ref:'Atribute CDC — simplitate',section:'Simplitate'},
    {text_ro:'Sistemul poate integra o infectie noua sau o cerinta noua fara reproiectare',text_en:'The system can absorb a new infection type or requirement without redesign',ref:'Atribute CDC — flexibilitate',section:'Flexibilitate'},
    {text_ro:'Sistemul s-a adaptat deja la o schimbare de definitie sau de raportare',text_en:'The system has already adapted to a definition or reporting change',ref:'Atribute CDC — flexibilitate',section:'Flexibilitate'},
    {text_ro:'Sectiile raporteaza fara a fi nevoie de solicitari repetate',text_en:'Wards report without repeated reminders being needed',ref:'Atribute CDC — acceptanta',section:'Acceptanta'},
    {text_ro:'Medicii curanti considera supravegherea utila, nu doar o obligatie administrativa',text_en:'Clinicians consider surveillance useful, not merely administrative',ref:'Atribute CDC — acceptanta',section:'Acceptanta'},
    {text_ro:'Exista feedback catre sectii, iar acesta este perceput ca util',text_en:'Feedback to wards exists and is perceived as useful',ref:'Atribute CDC — acceptanta',section:'Acceptanta'},
    {text_ro:'Fisele ajung la CPIAAM in termenul stabilit',text_en:'Case forms reach the IPC team within the set deadline',ref:'Atribute CDC — oportunitate',section:'Raportare la timp'},
    {text_ro:'Raportarile catre '+COUNTRY.authorities.publicHealthDir+' se transmit la termenele impuse',text_en:'Reports to the health authority are submitted by the required deadlines',ref:'Atribute CDC — oportunitate',section:'Raportare la timp'},
    {text_ro:'Intervalul dintre depistarea cazului si raportare este monitorizat',text_en:'The interval between case detection and reporting is monitored',ref:'Atribute CDC — oportunitate',section:'Raportare la timp'},
    {text_ro:'Fisele primite sunt complete (fara campuri obligatorii goale)',text_en:'Received forms are complete (no empty mandatory fields)',ref:'Atribute CDC — calitatea datelor',section:'Raportare corecta si completa'},
    {text_ro:'Datele raportate corespund cu cele din foaia de observatie si din buletinele de laborator',text_en:'Reported data match the chart and laboratory reports',ref:'Atribute CDC — calitatea datelor',section:'Raportare corecta si completa'},
    {text_ro:'Se face verificare activa pe sectii pentru cazurile nediagnosticate sau neinregistrate',text_en:'Active ward checks are performed for undiagnosed or unrecorded cases',ref:'Atribute CDC — sensibilitate',section:'Raportare corecta si completa'},
    {text_ro:'Se estimeaza subraportarea (ex: prin comparatie cu datele de laborator)',text_en:'Under-reporting is estimated (e.g. by comparison with laboratory data)',ref:'Atribute CDC — sensibilitate',section:'Raportare corecta si completa'},
    {text_ro:'Datele de supraveghere au generat cel putin o masura concreta in ultimul an',text_en:'Surveillance data produced at least one concrete action in the past year',ref:'Atribute CDC — utilitate',section:'Utilitate'},
    {text_ro:'Indicatorii calculati sunt folositi in obiectivele anuale ale CPIAAM',text_en:'Computed indicators are used in the annual IPC objectives',ref:'Atribute CDC — utilitate',section:'Utilitate'},
    {text_ro:'Rezultatele au fost prezentate conducerii si Comitetului de prevenire',text_en:'Results were presented to management and the prevention committee',ref:'Atribute CDC — utilitate',section:'Utilitate'},
    {text_ro:'Efortul consumat de sistem este proportional cu informatia obtinuta',text_en:'The effort the system consumes is proportional to the information obtained',ref:'Atribute CDC — eficienta',section:'Eficienta'},
    {text_ro:'Colectarea datelor nu se dubleaza intre servicii (aceeasi data introdusa o singura data)',text_en:'Data collection is not duplicated across services',ref:'Atribute CDC — eficienta',section:'Eficienta'}
  ]
};


// v13.56 - grilele ale caror it.section e un titlu de grup afisabil in formular.
const AUD_GROUPED=['stewardship','ipcaf','preparate_sterile','circuite_functionale','autoeval_supraveghere',
  'ambulatoriu_ipc','governance_ipc','injection_safety','raspuns_focar','vaccinare_personal',
  'circuit_lenjerie','infrastructura_ipc','epp_ipc','rotatie_biocide','precautiuni_izolare','preoperator'];

// ═══ HII — HIGH IMPACT INTERVENTIONS (APCI/Saving Lives) ═══
const HII_ITEMS={
  hii_iap:[
    {id:'hii_iap_1',text_ro:'Cap patul ridicat 30-45° (daca nu exista contraindicatii), consemnat in fisa',text_en:'Head of bed elevated 30-45° (if no contraindications), documented in chart',ref:'APCI/Saving Lives',section:'Ingrijire continua'},
    {id:'hii_iap_2',text_ro:'Evaluare zilnica posibilitate detubare precoce, consemnat',text_en:'Daily assessment for early extubation, documented',ref:'APCI/Saving Lives',section:'Ingrijire continua'},
    {id:'hii_iap_3',text_ro:'Evaluare zilnica reducere/intrerupere sedare, consemnat',text_en:'Daily sedation reduction/interruption assessment, documented',ref:'APCI/Saving Lives',section:'Ingrijire continua'},
    {id:'hii_iap_4',text_ro:'Igiena orala conform protocolului unitatii',text_en:'Oral hygiene per unit protocol',ref:'APCI/Saving Lives',section:'Ingrijire continua'},
    {id:'hii_iap_5',text_ro:'Aspiratie subglotica (daca exista tub cu port subglotic)',text_en:'Subglottic aspiration (if tube with subglottic port available)',ref:'APCI/Saving Lives',section:'Ingrijire continua'}
  ],
  hii_cvp:[
    {id:'hii_cvp_1',text_ro:'Tehnica aseptica inclusiv igiena mainilor',text_en:'Aseptic technique including hand hygiene',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvp_2',text_ro:'Evaluarea venelor pacientului inainte de insertie',text_en:'Patient vein assessment before insertion',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvp_3',text_ro:'Dezinfectie tegument cu clorhexidina 2% in alcool 70% (povidon-iodina la alergie)',text_en:'Skin disinfection with 2% chlorhexidine in 70% alcohol (povidone-iodine if allergic)',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvp_4',text_ro:'Pansament steril semipermeabil transparent cu data si ora insertiei',text_en:'Sterile transparent semi-permeable dressing with insertion date and time',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvp_5',text_ro:'Consemnare in documente: data, ora, motiv, tip, marime, loc insertie',text_en:'Documentation: date, time, reason, type, size, insertion site',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvp_6',text_ro:'Igiena mainilor inainte si dupa atingerea pacientului',text_en:'Hand hygiene before and after patient contact',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_cvp_7',text_ro:'Echipament individual de protectie conform procedurilor',text_en:'Personal protective equipment per procedures',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_cvp_8',text_ro:'Inspectie vizuala zilnica loc insertie + evaluare necesitate mentinere',text_en:'Daily visual inspection of insertion site + necessity assessment',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_cvp_9',text_ro:'Inlocuirea pansamentului cand este umed, desprins sau murdar',text_en:'Dressing replacement when wet, loose or soiled',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_cvp_10',text_ro:'Manipulare aseptica a conexiunilor si dispozitivelor',text_en:'Aseptic handling of connections and devices',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'}
  ],
  hii_cvc:[
    {id:'hii_cvc_1',text_ro:'Tehnica aseptica la insertie',text_en:'Aseptic technique at insertion',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvc_2',text_ro:'Selectare loc insertie si evaluare integritate vasculara (ecografie de rutina, preferat subclavicular)',text_en:'Insertion site selection and vascular integrity assessment (routine ultrasound, subclavian preferred)',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvc_3',text_ro:'Dezinfectie tegument cu clorhexidina 2% in alcool 70%',text_en:'Skin disinfection with 2% chlorhexidine in 70% alcohol',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvc_4',text_ro:'Pansament semipermeabil steril cu data si ora insertiei',text_en:'Sterile semi-permeable dressing with insertion date and time',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvc_5',text_ro:'Consemnare in documente: data, ora, motiv, tip cateter, loc insertie',text_en:'Documentation: date, time, reason, catheter type, insertion site',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_cvc_6',text_ro:'Igiena mainilor inainte si dupa atingerea pacientului',text_en:'Hand hygiene before and after patient contact',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_cvc_7',text_ro:'Echipament individual de protectie conform procedurilor',text_en:'Personal protective equipment per procedures',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_cvc_8',text_ro:'Inspectie vizuala zilnica loc insertie + evaluare zilnica necesitate',text_en:'Daily visual inspection of insertion site + daily necessity assessment',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_cvc_9',text_ro:'Dezinfectia hub-urilor si conectorilor (scrub the hub min 15 secunde)',text_en:'Hub and connector disinfection (scrub the hub min 15 seconds)',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_cvc_10',text_ro:'Inlocuire pansament cand umed/desprins sau conform protocolului',text_en:'Dressing replacement when wet/loose or per protocol',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'}
  ],
  hii_ssi:[
    {id:'hii_ssi_1',text_ro:'Dus preoperator cu sapun cu o zi inainte sau in ziua interventiei',text_en:'Preoperative shower with soap the day before or day of surgery',ref:'APCI/Saving Lives',section:'A. Preoperator'},
    {id:'hii_ssi_2',text_ro:'Indepartare par cu aparat tuns electric (nu lame ras), cat mai aproape de interventie',text_en:'Hair removal with electric clippers (not razor blades), as close to surgery as possible',ref:'APCI/Saving Lives',section:'A. Preoperator'},
    {id:'hii_ssi_3',text_ro:'Profilaxie antibiotica administrata max 120 min inainte de incizie',text_en:'Antibiotic prophylaxis administered max 120 min before incision',ref:'APCI/Saving Lives',section:'A. Preoperator'},
    {id:'hii_ssi_4',text_ro:'Dezinfectia chirurgicala a mainilor conform prevederilor legale',text_en:'Surgical hand disinfection per legal requirements',ref:'APCI/Saving Lives',section:'A. Preoperator'},
    {id:'hii_ssi_5',text_ro:'Dezinfectie tegument cu clorhexidina in solutie alcoolica',text_en:'Skin disinfection with chlorhexidine in alcoholic solution',ref:'APCI/Saving Lives',section:'B. Intraoperator'},
    {id:'hii_ssi_6',text_ro:'Normotermia — masurare si mentinere temperatura centrala',text_en:'Normothermia — core temperature measurement and maintenance',ref:'APCI/Saving Lives',section:'B. Intraoperator'},
    {id:'hii_ssi_7',text_ro:'Suplimentare oxigen (max 80% la adulti intubati, la indicatia anestezistului)',text_en:'Oxygen supplementation (max 80% in intubated adults, per anesthesiologist)',ref:'APCI/Saving Lives',section:'B. Intraoperator'},
    {id:'hii_ssi_8',text_ro:'Controlul glicemiei si normoglicemia perioperatorie',text_en:'Blood glucose control and perioperative normoglycemia',ref:'APCI/Saving Lives',section:'B. Intraoperator'}
  ],
  hii_sst:[
    {id:'hii_sst_1',text_ro:'Tehnica aseptica in managementul plagii',text_en:'Aseptic technique in wound management',ref:'APCI/Saving Lives',section:'Management'},
    {id:'hii_sst_2',text_ro:'Evaluarea plagii: rezultate clinice, imagistice, laborator consemnate',text_en:'Wound assessment: clinical, imaging, laboratory results documented',ref:'APCI/Saving Lives',section:'Management'},
    {id:'hii_sst_3',text_ro:'Recoltare probe microbiologice din plaga la suspiciune infectie',text_en:'Microbiological sampling from wound when infection suspected',ref:'APCI/Saving Lives',section:'Management'},
    {id:'hii_sst_4',text_ro:'Mediu optim vindecare, consult multidisciplinar la evolutie stationara',text_en:'Optimal healing environment, multidisciplinary consult for static evolution',ref:'APCI/Saving Lives',section:'Management'},
    {id:'hii_sst_5',text_ro:'Informare personal si educarea pacientului privind statusul infectios',text_en:'Staff notification and patient education regarding infectious status',ref:'APCI/Saving Lives',section:'Management'}
  ],
  hii_itu:[
    {id:'hii_itu_1',text_ro:'Evaluare alternativa la cateterizare (cateter extern, cateterism intermitent)',text_en:'Assessment of catheterization alternatives (external catheter, intermittent catheterization)',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_itu_2',text_ro:'Tehnica aseptica la insertie, inclusiv igiena mainilor',text_en:'Aseptic technique at insertion, including hand hygiene',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_itu_3',text_ro:'Echipament individual de protectie la insertie',text_en:'Personal protective equipment at insertion',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_itu_4',text_ro:'Selectie cateter de dimensiune adecvata + sistem de drenaj cu circuit inchis',text_en:'Appropriate size catheter selection + closed drainage system',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_itu_5',text_ro:'Consemnare in documente: motiv, data insertie, tip si dimensiune cateter',text_en:'Documentation: reason, insertion date, catheter type and size',ref:'APCI/Saving Lives',section:'A. Insertie'},
    {id:'hii_itu_6',text_ro:'Igiena mainilor inainte si dupa atingerea pacientului',text_en:'Hand hygiene before and after patient contact',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_itu_7',text_ro:'Echipament individual de protectie conform procedurilor',text_en:'Personal protective equipment per procedures',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_itu_8',text_ro:'Evaluare zilnica necesitate cateter (documentata), la termen lung la fiecare schimbare',text_en:'Daily catheter necessity assessment (documented), at long-term at each change',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_itu_9',text_ro:'Toaleta zilnica a meatului uretral',text_en:'Daily urethral meatus hygiene',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_itu_10',text_ro:'Intretinere circuit inchis, golire punga cu recipient curat, notare date schimbare',text_en:'Closed circuit maintenance, bag emptying with clean container, change dates noted',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'},
    {id:'hii_itu_11',text_ro:'Informarea pacientului privind motivul insertiei si planul de reevaluare/indepartare',text_en:'Patient information regarding insertion reason and reassessment/removal plan',ref:'APCI/Saving Lives',section:'B. Ingrijire continua'}
  ],
  hii_atb:[
    {id:'hii_atb_1',text_ro:'Documentare diagnostic clinic si indicatie tratament antimicrobian',text_en:'Clinical diagnosis documentation and antimicrobial treatment indication',ref:'APCI/Saving Lives',section:'A. Prescriere'},
    {id:'hii_atb_2',text_ro:'Initierea tratamentului antimicrobian conform ghidurilor nationale/interne',text_en:'Antimicrobial treatment initiation per national/internal guidelines',ref:'APCI/Saving Lives',section:'A. Prescriere'},
    {id:'hii_atb_3',text_ro:'Doza si calea de administrare corecte, documentate',text_en:'Correct dose and route of administration, documented',ref:'APCI/Saving Lives',section:'A. Prescriere'},
    {id:'hii_atb_4',text_ro:'Indicatia antimicrobienelor documentata in dosarul pacientului',text_en:'Antimicrobial indication documented in patient file',ref:'APCI/Saving Lives',section:'A. Prescriere'},
    {id:'hii_atb_5',text_ro:'Culturi microbiologice recoltate inainte de inceperea tratamentului',text_en:'Microbiological cultures collected before treatment initiation',ref:'APCI/Saving Lives',section:'A. Prescriere'},
    {id:'hii_atb_6',text_ro:'Revizuire rezultate microbiologie si ajustare terapie daca necesar',text_en:'Microbiology results review and therapy adjustment if needed',ref:'APCI/Saving Lives',section:'A. Prescriere'},
    {id:'hii_atb_7',text_ro:'Revizuire la 72 ore: toate antimicrobienele au evaluare documentata',text_en:'72-hour review: all antimicrobials have documented assessment',ref:'APCI/Saving Lives',section:'B. Recomandari'},
    {id:'hii_atb_8',text_ro:'Terapia conform ghidurilor nationale sau interne bazate pe dovezi',text_en:'Therapy per national or evidence-based internal guidelines',ref:'APCI/Saving Lives',section:'B. Recomandari'},
    {id:'hii_atb_9',text_ro:'Revizuire medicatie intravenoasa in vederea substitutiei orale',text_en:'IV medication review for oral switch',ref:'APCI/Saving Lives',section:'B. Recomandari'},
    {id:'hii_atb_10',text_ro:'Durata terapiei clar stabilita sau termen reevaluare documentat',text_en:'Therapy duration clearly set or reassessment date documented',ref:'APCI/Saving Lives',section:'B. Recomandari'}
  ]
};

// ═══ PAGE STATE ═══
var _auditView='list';
var _auditFilter='';
var _audNewOpen=null;   // 1.2: alegerea categoriei pentru un audit nou deschisa / inchisa (null = dupa an: deschisa doar fara audituri)
function _audNewToggle(){_audNewOpen=!document.querySelector('#app-mn .aud-new-box');render()}
var _auditSearch='';
var _igmSecs=[];
var _igmEditId=null;
var _genItems=[];
var _genEditId=null;
var _dotareData={};
var _dotareEditId=null;
var _agregatData={};
var _agregatEditId=null;
var _customItems=[];
var _customEditId=null;

// ═══ HELPERS ═══
// v12.58: banner „Printeaza fisa goala" (reutilizat pe toate tipurile de audit)
// Motivatie (feedback user): auditurile pe teren (observatie directa) pierd contextul daca nu sunt
// notate pe hartie pe moment — uiti pe ce sectie ce ai vazut. Banner vizibil in capatul paginii +
// subnota explicativa + buton clar.
function _fisaGoalBanner(onclickCode){
  var isEN=CFG.lang==='en';
  return '<div class="aud-bgwarnbg-bd1_solid_varcwa-r8-p10_14">'+
    '<div class="aud-fs20">'+ico('file-text','solo')+'</div>'+
    '<div class="aud-f1-mw200">'+
      '<div class="aud-fs13-b600-cwarnink">'+(isEN?'Print blank audit sheet':'Printeaza fisa de audit goala')+'</div>'+
      '<div class="aud-fs11-cwarnink-lh14">'+(isEN?'For field audits (direct observation). Write on paper during observation, then enter the data in this form.':'Pentru audituri pe teren (observatie directa). Consemneaza pe hartie in timpul observatiei, apoi introdu datele in acest formular.')+'</div>'+
    '</div>'+
    '<button class="btn bo bsm aud-fsh0" onclick="'+onclickCode+'">'+ico('printer')+(isEN?'Print blank form':'Printeaza fisa goala')+'</button>'+
  '</div>';
}
// v0.15 - referinta unui item de audit, la AFISARE (in inregistrare ramane sirul salvat). Actele romanesti trec prin
// COUNTRY (in editia RO dau exact acelasi sir), iar in engleza „OMS” e WHO, nu ordinul ministrului.
var _AUD_REF_EN={'OD':'DO','Plan SM':'HH plan','PV instruire':'Training record','Afis WHO':'WHO poster','WHO 8 etape':'WHO 8 steps',
  'WHO 11 etape':'WHO 11 steps','Directiva 2010/32/UE':'Directive 2010/32/EU','Reg. UE 528/2012':'Regulation (EU) 528/2012',
  'Atribute CDC — utilitate':'CDC attributes — usefulness','Atribute CDC — simplitate':'CDC attributes — simplicity',
  'Atribute CDC — oportunitate':'CDC attributes — timeliness','Atribute CDC — acceptanta':'CDC attributes — acceptability',
  'Atribute CDC — sensibilitate':'CDC attributes — sensitivity','Atribute CDC — flexibilitate':'CDC attributes — flexibility',
  'Atribute CDC — eficienta':'CDC attributes — efficiency','Atribute CDC — calitatea datelor':'CDC attributes — data quality'};
// 0.39 T4b - textul unui item de audit la afisare. text_ro din sabloane si din inregistrari NU se schimba (rankFailingAuditItems
// grupeaza pe el, iar auditurile salvate il poarta), deci numele echipei si al autoritatii se pun aici, pe cuvant intreg, cu forma
// ceruta de locul din fraza (_team, phDir). In editia RO toate formele dau „CPIAAM” / „DSP” / „CPIAAM Management”: textul iese byte cu
// byte, si „DSP/autoritatea sanitara” ramane neatins. In engleza: text_en (scris fara termeni nationali), ca pana acum.
var _AUD_TERM_RULES=[
  [/\bCPIAAM Manager\b/g,function(){return COUNTRY.app.name==='CPIAAM Management'?'CPIAAM Manager':COUNTRY.app.name}],
  [/\bDSP\/autoritatea sanitara\b/g,function(m){return phDir('n')==='DSP'?m:phDir('n')}],
  [/\b(la|iar) CPIAAM\b/g,function(m,p){return p+' '+_team('n')}],
  [/\bCoordonator CPIAAM\b/g,function(){return 'Coordonator '+_team('s')}],
  [/\bRaport Anual CPIAAM\b/g,function(){return 'Raport Anual '+_teamAl()}],
  [/\bCPIAAM\b/g,function(){return _team('g')}],
  [/\bDSP\b/g,function(){return phDir('a')}]
];
function _audItemText(it,isEN){
  if(!it)return '';
  if(isEN)return it.text_en||it.text_ro||'';
  var t=String(it.text_ro||'');
  if(!/\b(CPIAAM|DSP)\b/.test(t))return t;
  _AUD_TERM_RULES.forEach(function(r){t=t.replace(r[0],r[1])});
  return t;
}
function _audRef(ref){
  if(!ref)return ref||'';
  var r=String(ref);
  // 0.28 - referintele scrise la incarcare din COUNTRY (in limba de atunci) iau valoarea din profilul de tara, cand e completata.
  // Fara profil raman exact cum au fost scrise.
  var po=['regulations.mainOrder','regulations.wasteOrder','authorities.accreditation'];
  for(var i=0;i<po.length;i++){var v=profileOverride(po[i]);if(v!==undefined&&_countryBoth(po[i]).indexOf(r)>=0)return v}
  if(r==='OMS 1101/2016')return cpv('regulations.mainOrder');
  if(r==='OMS 1226/2012')return cpv('regulations.wasteOrder');
  if(r==='ANMCS')return cpv('authorities.accreditation');
  if(r==='APCI/Saving Lives'&&typeof _apciOn==='function'&&!_apciOn())return 'Saving Lives';   // 0.39 T3 (D2-a): fara APCI in glosar (editia EU fara profilul RO)
  if(CFG.lang!=='en')return r;
  if(_AUD_REF_EN[r])return _AUD_REF_EN[r];
  return r.replace(/\bOMS\b/g,'WHO').replace(/Componenta/g,'Core component');
}
function _audCatName(catId){
  var c=ipcCatById(catId);if(!c)return catId?((typeof _orphanLabel==='function')?_orphanLabel():catId):'—';   // v13.96 (G-61) categorie stearsa → eticheta, nu id brut
  return (CFG.lang==='en')?(c.name_en||c.name_ro):c.name_ro;
}
function _audCatColor(catId){var c=ipcCatById(catId);return c?c.color:'var(--txtL)'}
// 1.0 G5-h (K10, regula D7-A de la 0.33): culoarea categoriei e o data, nu o stare — titlurile formularelor de audit sunt neutre, iar culoarea
// ramane ca punct inaintea numelui (acelasi punct ca in coloana „Tip” a listei)
function _audCatDot(catId){return '<span class="aud-catdot" style="background:'+esc(_audCatColor(catId))+'"></span>'}
function _audCatAuditType(catId){var c=ipcCatById(catId);return c?c.audit_type:null}
function _getAuditCats(){return activeIpcCats().filter(c=>c.source_module==='audit')}
// 0.34 (57, decizia D10 a userului) - categoriile de audit obisnuite, aratate cand anul n-are inca niciun audit (dupa audit_type, deci
// si dupa redenumire). Rotatia biocidelor in locul IPCAF. Categoriile adaugate de spital nu intra: stau sub „+N alte categorii”.
var AUD_COMMON_TYPES=['igm','dotare_igiena','curatenie','sterilizare','precautiuni_izolare','epp_ipc','injection_safety','deseuri','circuit_lenjerie','hii_cvc','hii_itu','rotatie_biocide'];
function _persOpts(selId){return (CFG.personnel||[]).map(p=>'<option value="'+esc(p.id)+'"'+(p.id===selId?' selected':'')+'>'+esc(p.name||p.id)+'</option>').join('')}
function _persName(id){var p=(CFG.personnel||[]).find(x=>x.id===id);return p?(p.name||p.id):(id||'—')}
function _mkCalup(){var c={id:genId('cal'),cat:(CFG.audit_prof_categories||[])[0]||'Medic'};WHO_MOM.forEach(function(m){c[m.id]=null;});return c}
function _momLabel(m){return (CFG.lang==='en')?m.label_en:m.label_ro}
function _nccLabel(mid){var n=NCC_MOM[mid];return n?((CFG.lang==='en')?n.en:n.ro):''}

// 1.2 (povestea pe pagini, 19.12.2026) - in locul cardurilor Total / Conformitate medie / Neconformitati / Sectii auditate: conformitatea medie
// (aceeasi medie a lui compliance_pct ca pana acum) fata de aceleasi luni din anul trecut (luna auditului din data, altfel din trimestru),
// categoriile cele mai slabe, auditurile sub 80 % (pragul starii de pana acum), cel mai bun rezultat. Numele unei categorii filtreaza lista.
// sectia unui audit (text): lista sectiilor, cand auditul are mai multe
// Sectiile unui audit, ca lista de id-uri: un audit agregat are mai multe (r.sections; in r.section sta textul „ATI, Neurologie”), celelalte una.
// Numararea sectiilor auditate si listele pe sectii trec pe aici, altfel „ATI, Neurologie” ar fi inca o sectie.
function _audSecIds(r){return (Array.isArray(r.sections)&&r.sections.length)?r.sections.map(function(s){return s&&typeof s==='object'?s.id||s.name:s}).filter(Boolean):(r.section?[r.section]:[])}
function _audSecCount(l){var m={};(l||[]).forEach(function(r){new Set(_audSecIds(r)).forEach(function(k){m[k]=(m[k]||0)+1})});return m}
function _audSecLabel(r){return (Array.isArray(r.sections)&&r.sections.length)?r.sections.map(function(s){return s&&(s.name||rSec(s.id))}).filter(Boolean).join(', '):rSec(r.section)}
function _audMonth(r){var m=+(String(r.date||'').slice(5,7));return m||(+r.quarter?3*(+r.quarter):0)}
// 1.4: perioada mediei e a auditurilor cu procent. Un audit fara procent facut dupa ultimul cu procent ar aduna luni in plus in media anului trecut.
// _audAvgMonth = ultima luna cu un audit cu procent (fara niciunul: ultima luna cu audit); _audUpTo = auditurile din lunile 1..m.
function _audAvgMonth(l){var top=function(x){return x.reduce(function(a,r){return Math.max(a,_audMonth(r))},0)},s=(l||[]).filter(function(r){return audPct(r)!==null});return top(s.length?s:(l||[]))}
function _audUpTo(l,m){return (l||[]).filter(function(r){var k=_audMonth(r);return k>=1&&k<=m})}
async function _audStoryHTML(allData,isEN){
  var E=isEN,y=A.year,mx=0;allData.forEach(function(r){var m=_audMonth(r);if(m>mx)mx=m});mx=mx||12;
  var prevAll=(await ga('audits')).filter(function(r){return r.year===y-1}),prev=_audUpTo(prevAll,mx),mxA=_audAvgMonth(allData)||mx;
  var per=periodLabel(1,mx)+' '+y,perP=periodLabel(1,mx)+' '+(y-1),perA=periodLabel(1,mxA)+' ';
  var avg=function(l){var v=audAvg(l);return v===null?null:Math.round(v*10)/10},nP=audPctList(allData).length;   // 1.4: doar auditurile cu procent (audPct)
  var nc=function(l){return l.reduce(function(s,r){return s+((r.total_items||0)-(r.conform_items||0))},0)};
  var c=avg(allData),p=avg(_audUpTo(prevAll,mxA)),tr=stTrend(c,p,'pp','up',E,1),st=function(x){var k=kcState(x>=80?'ok':x>=60?'av':'al',x,1);return k===' k-ok'?'ok':k===' k-av'?'wn':k===' k-al'?'al':'b'};
  var pc=function(x){return fnd(x,Math.round(x*10)%10?1:0)+'%'};
  var aud=function(n){return E?n+' '+(n===1?'audit':'audits'):roNum(n,'audituri','audit')};
  var secM=_audSecCount(allData),secs=Object.keys(secM).length,ncN=nc(allData);
  var title=c==null?(E?'No audit with a compliance percentage in '+per:'Niciun audit cu procent de conformitate in '+per):(E?'Average audit compliance in '+perA+y+': ':'Conformitatea medie a auditurilor in '+perA+y+': ')+stW(st(c),pc(c))+(tr?', '+tr.word+(tr.d?' ('+pc(p)+')':''):'');
  var P=[];
  // (1) cate audituri, in cate sectii, cu cate neconformitati
  P.push((E?'<b>'+aud(allData.length)+'</b> done':'S-au facut <b>'+aud(allData.length)+'</b>')+(secs?(E?' in '+secs+' '+(secs===1?'ward':'wards'):' in '+roNum(secs,'sectii','sectie')):'')+
    (prevAll.length?' ('+prev.length+' in '+perP+')':'')+(ncN?(E?', with '+stW('wn',ncN+' non-compliant '+(ncN===1?'item':'items'))+' found':', cu '+stW('wn',roNum(ncN,'neconformitati','neconformitate'))+' la itemii verificati'):c==null?'':(E?', with '+stW('ok','no non-compliant item'):', '+stW('ok','fara nicio neconformitate')))+'.');
  // (2) categoriile cele mai slabe (media lor), legatura = filtrul categoriei
  var cats={};allData.forEach(function(r){var k=r.audit_type||'';if(!cats[k])cats[k]=[];cats[k].push(r)});
  var cl=Object.keys(cats).map(function(k){return [k,avg(cats[k])]}).filter(function(x){return x[1]!==null}).sort(function(a,b){return a[1]-b[1]||String(_audCatName(a[0])).localeCompare(_audCatName(b[0]))});
  var weak=cl.filter(function(x){return x[1]<100});
  if(cl.length)P.push(weak.length?(E?'The weakest categories: ':'Cele mai slabe categorii: ')+weak.slice(0,2).map(function(x){return stA('_auditFilter='+_jsArg(x[0])+';render()',esc(_audCatName(x[0])))+' ('+stW(st(x[1]),pc(x[1]))+')'}).join(E?' and ':' si ')+'.'
    :stW('ok',E?'Every category is at 100%.':'Toate categoriile sunt la 100%.'));
  // (3) auditurile sub 80 %, cu sectiile lor
  var low=allData.filter(function(r){var p=audPct(r);return p!==null&&p<80});
  var lowM=_audSecCount(low),ls=Object.keys(lowM).map(function(k){return [k,lowM[k]]}).sort(function(a,b){return b[1]-a[1]||String(a[0]).localeCompare(String(b[0]))});
  if(nP)P.push(low.length?stW('al',aud(low.length))+(E?(low.length===1?' was':' were')+' below 80%':(low.length===1?' a iesit':' au iesit')+' sub 80%')+
    (ls.length?(E?', in ':', in ')+stList(ls.map(function(x){return [rSec(x[0]),x[1]>1?x[1]:'']}),'b',E,E?['wards','ward']:['sectii','sectie']):'')+'.'
    :stW('ok',E?'No audit below 80%.':'Niciun audit sub 80%.'));
  // (4) cel mai bun rezultat (cand nu e acelasi cu cel mai slab)
  var best=cl.slice().sort(function(a,b){return b[1]-a[1]||String(_audCatName(a[0])).localeCompare(_audCatName(b[0]))})[0];
  if(best&&cl.length>1&&weak.length&&best[0]!==weak[0][0])P.push((E?'The best result: ':'Cel mai bun rezultat: ')+stW('ok',esc(_audCatName(best[0]))+' ('+pc(best[1])+')')+'.');
  // (5) auditurile fara procent: numarate mai sus, in afara mediei
  if(nP&&nP<allData.length)P.push(audNoPctNote(allData,E));
  // 1.4: lista care se deschide din fiecare cifra (cifra.js)
  var all="_auditFilter='';_auditSearch='';render()",bad=function(r){return (r.total_items||0)-(r.conform_items||0)};
  var secMulti=allData.some(function(r){return _audSecIds(r).length>1}),secNo=allData.filter(function(r){return !_audSecIds(r).length}).length;
  var secBars=Object.keys(secM).map(function(k){return {l:rSec(k),n:secM[k]}}).sort(function(a,b){return b.n-a.n||a.l.localeCompare(b.l)}).concat(secNo?[{l:cfNoWard(E),n:secNo,c:'soft',none:1}]:[]);
  var row=function(r,x){var v=audPct(r),s=v===null?'':st(v);return Object.assign({go:'_editExistingAudit('+_jsArg(r.id)+')',id:r.id,a:r.date?fmtDate(r.date):r.quarter?(E?'Q':'T')+r.quarter:'',b:_audCatName(r.audit_type),s:_audSecLabel(r),d:v===null?'—':pc(v),st:s==='b'?'':s},x)};
  var newest=allData.slice().sort(function(a,b){return _audMonth(b)-_audMonth(a)||String(b.date||'').localeCompare(String(a.date||''))}),ncL=newest.filter(function(r){return bad(r)>0}).sort(function(a,b){return bad(b)-bad(a)});
  var allM={js:all,l:E?'Show all audits in the table':'Arata toate auditurile in tabel'};
  return stBox({title:title,paras:P,figs:[
    {v:c!=null?pc(c):nd(),l:E?'average compliance':'conformitate medie',st:c!=null?st(c):'',sub:p!=null?pc(p)+' in '+perA+(y-1):'',
      open:c!=null&&function(){return {t:cfHow(pc(c)),s:nP===1?(E?'a single audit':'un singur audit')+(nP<allData.length?(E?' with a percentage':' cu procent'):''):E?'the average of the '+aud(nP)+(nP<allData.length?' with a percentage':'')+', by category, the weakest first':'media celor '+aud(nP)+(nP<allData.length?' cu procent':'')+', pe categorii, cele mai slabe primele',
        h:cfBars(cl.map(function(x){return {l:_audCatName(x[0]),sub:aud(audPctList(cats[x[0]]).length),n:x[1],v:pc(x[1]),c:{ok:'okf',wn:'warnf',al:'alarm'}[st(x[1])],go:'_auditFilter='+_jsArg(x[0])+';render()',R:cats[x[0]]}}),
          {max:100,w:E?['categories','category']:['categorii','categorie'],rest:function(l){var v=avg([].concat.apply([],l.map(function(x){return x.R})));return {n:v,v:pc(v)}}})}}},
    {v:allData.length,l:E?'audits':'audituri',sub:prevAll.length?prev.length+' in '+perP:'',
      open:allData.length>0&&function(){return {t:aud(allData.length)+' in '+y,s:E?'the newest first':'cele mai noi primele',h:cfRows(newest.map(function(r){return row(r,{c:audPct(r)===null&&!(+r.total_items>0)?(E?'no item assessed':'niciun item evaluat'):E?(r.conform_items||0)+' of '+(r.total_items||0)+(r.total_items===1?' item compliant':' items compliant'):(r.conform_items||0)+' din '+roNum(r.total_items||0,'itemi conformi','item conform')})}),{js:all,n:allData.length})}}},
    {v:ncN,l:E?'non-compliant items':'neconformitati',st:ncN?'wn':'',sub:prevAll.length?nc(prev)+' in '+perP:'',
      open:ncN>0&&function(){return {t:E?ncN+' non-compliant '+(ncN===1?'item':'items'):roNum(ncN,'neconformitati','neconformitate'),s:E?'the audits with the most first':'auditurile cu cele mai multe primele',
        h:cfRows(ncL.map(function(r){return row(r,{cl:E?'Non-compliant':'Neconforme',c:E?bad(r)+' of '+(r.total_items||0)+(r.total_items===1?' item':' items'):bad(r)+' din '+roNum(r.total_items||0,'itemi','item')})}),ncL.length>CF_ROWS&&allM)}}},
    {v:secs,l:E?'wards audited':'sectii auditate',sub:prevAll.length?Object.keys(_audSecCount(prev)).length+' in '+perP:'',
      open:secs>0&&function(){return {t:E?secs+' '+(secs===1?'ward':'wards')+' audited':roNum(secs,'sectii auditate','sectie auditata'),s:(E?'how many audits in each':'cate audituri in fiecare')+(secMulti?(E?'; an audit done in several wards counts in each of them':'; un audit facut in mai multe sectii e numarat la fiecare'):''),
        h:cfBars(secBars,{w:E?['wards','ward']:['sectii','sectie'],more:allM})}}}]});
}

// ═══ MAIN PAGE RENDERER ═══
// 1.0+ J7a (sistemul J) - pagina Audituri (lista, vederile pe tip si sectie, formularele inline: generic, IGM, dotare, agregat, personalizat, FO)
// pe clase aud-* (styles.css, „J7a”), aceleasi valori; cardul plin „Total audituri” (aprobat de user la 04.12.2026), formularul FO fara card plin.
async function rAudit(el){
  // v13.94 (G-03) - `isEN` era folosit la butonul „Raport Complianta Igiena Mainilor" fara sa fie
  // declarat aici: cu un singur audit IGM in anul selectat, pagina arunca ReferenceError si ramanea
  // pe continutul precedent (dupa salvarea unui audit IGM, formularul nu se mai inchidea).
  var isEN=CFG.lang==='en';
  if(_auditView==='igm')return _renderIgmAudit(el,_igmEditId);
  if(_auditView==='generic')return _renderGenericAudit(el,_genEditId);
  if(_auditView==='dotare')return _renderDotareAudit(el,_dotareEditId);
  if(_auditView==='agregat')return _renderAgregatAudit(el,_agregatEditId);
  if(_auditView==='custom')return _renderCustomAudit(el,_customEditId);
  if(_auditView==='atb_fo')return _renderFoAudit(el,_foEditId);

  // ── LIST VIEW ──
  var allData=(await ga('audits')).filter(r=>r.year===A.year);
  var f=_auditFilter;var q=(_auditSearch||'').toLowerCase();
  var data=allData.filter(r=>{
    if(f&&r.audit_type!==f)return false;
    if(q){var fields=[_audCatName(r.audit_type),rSec(r.section),_persName(r.auditor),r.date||'',r.observations||''];
      if(!fields.some(x=>(x||'').toLowerCase().includes(q)))return false}
    return true;
  }).sort((a,b)=>(b.date||'').localeCompare(a.date||''));

  // KPIs
  var total=allData.length;

  // 1.2 (povestea pe pagini) - povestea in locul cardurilor; fara niciun audit in an, categoriile si ecranul gol al listei
  var h=total?await _audStoryHTML(allData,isEN):'';

  // Audit type grid
  var cats=_getAuditCats();
  // v0.10 - categoriile fara audituri in an (22 din 30 in demo) stau restranse sub un rand „+N fara audituri”, cu starea
  // retinuta; cardurile raman punctul de pornire al unui audit nou, deci se pot deschide oricand. Pastilele de filtrare
  // arata doar categoriile cu audituri (o pastila care filtreaza la nimic nu ajuta).
  var _audCnt=function(c){return allData.filter(r=>r.audit_type===c.id).length};
  var _catsFull=cats.filter(c=>_audCnt(c)>0),_catsEmpty=cats.filter(c=>_audCnt(c)===0);
  // 0.34 (57, D10) - anul fara niciun audit: se vad categoriile obisnuite (AUD_COMMON_TYPES), restul sub „+N alte categorii”,
  // pliate; inainte pliatorul se deschidea singur cu toate 30. Cu audituri, regula de la 0.10 ramane.
  var _noAud=!allData.length;
  if(_noAud){_catsFull=cats.filter(c=>AUD_COMMON_TYPES.indexOf(c.audit_type)>=0);_catsEmpty=cats.filter(c=>AUD_COMMON_TYPES.indexOf(c.audit_type)<0)}
  var _audCard=c=>{
    var cnt=allData.filter(r=>r.audit_type===c.id).length;
    var av=audAvg(allData.filter(r=>r.audit_type===c.id)),avg=Math.round(av);
    var clr=avg>=80?'var(--c-ok)':avg>=60?'var(--c-warn)':'var(--c-alarm)';
    // 0.33 (49, D7-A): discul spune starea (conformitatea medie, aceleasi praguri ca bara), glifa spune categoria (audit_type);
    // culoarea salvata a categoriei ramane doar punctul din coloana „Tip” si coloana din Configurare
    var st=av!==null?(avg>=80?'ok':avg>=60?'warn':'alarm'):'';
    return '<div class="aud-type-card" onclick="_startNewAudit('+_jsArg(c.id)+')">'+
      '<div class="aud-tc-icon">'+icoDisc(audCatIco(c.audit_type),st)+'</div>'+
      '<div class="aud-tc-name">'+esc(_audCatName(c.id))+'</div>'+
      '<div class="aud-tc-count">'+cnt+' '+T('aud_total').toLowerCase()+'</div>'+
      (av!==null?'<div class="aud-score-bar"><div class="aud-score-fill" style="width:'+avg+'%;background:'+clr+'"></div></div>':'')+'</div>';
  };
  var _grid=(_catsFull.length?'<div class="aud-type-grid">'+_catsFull.map(_audCard).join('')+'</div>':'')+
    (_catsEmpty.length?'<details class="expl aud-m4_0_14" data-k="'+(_noAud?'aud_more':'aud_empty')+'"'+(explOpen(_noAud?'aud_more':'aud_empty',!_noAud&&!_catsFull.length)?' open':'')+' ontoggle="explToggle(this)"><summary class="aud-curpointer-fs12-ctxtL-p4_0">'+
      (_noAud?(isEN?'+'+_catsEmpty.length+' other categories':'+'+_catsEmpty.length+' alte categorii'):
      (isEN?'+'+_catsEmpty.length+' categories without audits in '+A.year+' — open to start one':'+'+_catsEmpty.length+' categorii fara audituri in '+A.year+' — deschide ca sa pornesti unul'))+'</summary>'+
      '<div class="aud-type-grid aud-mt8">'+_catsEmpty.map(_audCard).join('')+'</div></details>':'');

  // v12.73: actiune doar raport igiena maini (butoanele „+Audit Nou" eliminate — cardurile de sus sunt
  // punctul de intrare unic. Redundant sa avem 3 cai identice de creare)
  // 1.2 (pagini incarcate, 14.12.2026) - categoriile apareau de doua ori (cardurile si pastilele de filtrare), iar lista incepea dupa un ecran.
  // Cardurile raman punctul de intrare unic pentru un audit nou, dar stau sub butonul „+ Audit nou” (deschise implicit doar cand anul nu are
  // niciun audit); pastilele raman filtrul listei, cu numarul lor.
  var hasIgm=allData.some(function(r){return r.audit_type&&_getAuditCats().some(function(c){return c.id===r.audit_type&&c.audit_type==='igm'})});
  var _newOpen=_audNewOpen===null?_noAud:_audNewOpen;
  h+='<div class="aud-dflex-g8-jcflexend-mb14">'+
    (hasIgm?'<button class="btn bw" onclick="_showIgmReportDialog()">'+ico('trending-up')+(isEN?'Hand hygiene report':'Raport de igiena mainilor')+'</button>':'')+
    '<button class="btn bp" aria-expanded="'+_newOpen+'" onclick="_audNewToggle()">'+ico(_newOpen?'chevron-down':'plus')+(isEN?'Add audit':'Adauga audit')+'</button>'+
  '</div>';
  if(_newOpen)h+='<div class="aud-new-box"><div class="aud-new-h">'+(isEN?'Choose the category of the new audit':'Alege categoria auditului nou')+'</div>'+_grid+'</div>';

  // Filter tabs - 0.33 (60): pastile mici (tabBar), fara culoarea categoriei; handlerele de azi
  h+='<div class="aud-dflex-fwwrap-g6-aicenter-mb14">'+
    tabBar([{id:'',label:T('aud_toate')+' ('+allData.length+')',onclick:"_auditFilter='';render()"}].concat(
    cats.filter(c=>_audCnt(c)>0||f===c.id).map(c=>{var cnt=allData.filter(r=>r.audit_type===c.id).length;
      return {id:c.id,label:esc(_audCatName(c.id))+' ('+cnt+')',onclick:'_auditFilter='+_jsArg(c.id)+';render()'};
    })),f||'','pill','tb-inline')+
    '<input type="text" placeholder="'+T('aud_toate')+'..." value="'+esc(_auditSearch)+'" id="aud-search" oninput="_auditSearch=this.value;_renderKeepFocus()" class="aud-p5_10-bd1_solid_varbrd-r6-fs12-w160">'+
  '</div>';

  // Table
  h+='<div class="pn"><div class="pb aud-oxauto">';
  if(data.length===0){
    h+=(isEN?'<div class="es"><p>No audits '+(f||q?'found with the selected filters':'for '+A.year)+'.</p>':'<div class="es"><p>Niciun audit '+(f||q?'gasit cu filtrele selectate':'pentru '+A.year)+'.</p>')+
      (_newOpen?(isEN?'<p class="aud-fs12-ctxtL-mt8">Click a card above to start a new audit.</p></div>':'<p class="aud-fs12-ctxtL-mt8">Click pe un card de mai sus pentru a incepe un audit nou.</p></div>')
        :(isEN?'<p class="aud-fs12-ctxtL-mt8">Press “Add audit” to start one.</p></div>':'<p class="aud-fs12-ctxtL-mt8">Apasa „Adauga audit” ca sa incepi unul.</p></div>'));   // 1.2: cardurile sunt sub buton
  } else {
    h+='<table class="dt"><thead><tr><th>#</th><th>'+T('aud_data')+(isEN?'</th><th>Type</th><th>':'</th><th>Tip</th><th>')+T('aud_sectie')+'</th><th>'+T('aud_auditor')+'</th><th>'+T('aud_scor')+'</th><th>'+T('actiuni')+'</th></tr></thead><tbody>'; /* v0.7 - coloana are butoanele, nu un rezultat */
    data.forEach((r,i)=>{
      var pct=audPct(r),pCls=pct>=80?'bdg-g':pct>=60?'bdg-a':'bdg-r';
      var catClr=_audCatColor(r.audit_type);
      // v13.96 (G-61) - auditurile IGM salveaza `section` ca nume unite cu virgula; rSec le dadea „(sters din
      // configurare)". Cand exista lista `sections`, se afiseaza numele din ea.
      var secLbl=esc(_audSecLabel(r));
      h+='<tr><td>'+(i+1)+'</td><td>'+esc(fmtDate(r.date))+'</td>'+
        '<td><span class="aud-catdot4" style="background:'+esc(catClr)+'"></span>'+esc(_audCatName(r.audit_type))+'</td>'+
        '<td>'+secLbl+'</td><td>'+esc(_persName(r.auditor))+'</td>'+
        '<td>'+(pct===null?nd():'<span class="bdg '+pCls+'">'+esc(pct)+'%</span>')+'</td>'+
        '<td class="act">'+
          '<button onclick="_editExistingAudit('+_jsArg(r.id)+')" title="'+T('btn_edit')+'">&#9998;</button>'+
          '<button onclick="_genAuditWord('+_jsArg(r.id)+')" title="'+(isEN?'Download report (Word)':'Descarca raportul (Word)')+'">'+ico('file-text','solo')+'</button>'+
          '<button onclick="delRec(\'audits\','+_jsArg(r.id)+')" title="'+T('btn_delete')+'">'+ico('trash-2','solo')+'</button></td></tr>';
    });
    h+='</tbody></table>';
  }
  h+='</div></div>';
  el.innerHTML=h;
}

// ═══ AUDIT TYPE SELECTOR MODAL ═══
function _showAuditTypeModal(){
  var isEN=CFG.lang==='en';
  var cats=_getAuditCats();
  var body='<div class="aud-type-grid">'+cats.map(c=>{
    return '<div class="aud-type-card" onclick="closeM();_startNewAudit('+_jsArg(c.id)+')">'+
      '<div class="aud-tc-icon">'+icoDisc(audCatIco(c.audit_type))+'</div>'+
      '<div class="aud-tc-name">'+esc(_audCatName(c.id))+'</div>'+
    '</div>';
  }).join('')+'</div>';
  openM(T('aud_nou')+(isEN?' — Select type':' — Selecteaza tipul'),body,(isEN?'<button class="btn bo" onclick="closeM()">Cancel</button>':'<button class="btn bo" onclick="closeM()">Anuleaza</button>'));
}

function _startNewAudit(ipcCatId){
  _audNewOpen=null;   // 1.2: la intoarcerea in lista, alegerea categoriei e inchisa
  _genDraft=null;_customDraft=null;_igmDraft=null;
  var at=_audCatAuditType(ipcCatId);
  if(at==='igm'){_igmEditId=null;_igmSecs=[];_auditView='igm';render();return}
  if(at==='dotare_igiena'){_dotareEditId=null;_dotareData={catId:ipcCatId,sections:{}};_auditView='dotare';render();return}
  if(at==='agregat'){_agregatEditId=null;_agregatData={catId:ipcCatId};_auditView='agregat';render();return}
  if(at==='atb_fo'){_foEditId=null;_foRows=[_foMkRow()];_foMeta={};_auditView='atb_fo';_foCatId=ipcCatId;render();return}
  // v13.56 - dispecerizare pe DATE, nu pe lista scrisa de mana. Lista veche enumera doar
  // 6 tipuri, desi AUDIT_ITEMS avea intrebari pentru 15: governance_ipc, infrastructura_ipc,
  // epp_ipc, injection_safety, ambulatoriu_ipc, circuit_lenjerie, vaccinare_personal,
  // raspuns_focar si precautiuni_izolare se deschideau ca grila CUSTOM GOALA, cu intrebarile
  // definite in cod dar niciodata incarcate. Acum orice cheie din AUDIT_ITEMS merge automat.
  // (dotare_igiena e si el in AUDIT_ITEMS, dar are view propriu verificat mai sus — ordinea conteaza.)
  if(AUDIT_ITEMS[at]){
    _genEditId=null;
    _genItems=audTemplateItems(at);
    _auditView='generic';_genEditCatId=ipcCatId;render();return;
  }
  if(at&&at.startsWith('hii_')&&HII_ITEMS[at]){
    _genEditId=null;
    _genItems=HII_ITEMS[at].map((it,i)=>({id:genId('gi'),text_ro:it.text_ro,text_en:it.text_en,ref:it.ref||'',section:it.section||'',result:'',note:''}));
    _auditView='generic';_genEditCatId=ipcCatId;render();return;
  }
  // Custom or unknown
  _customEditId=null;_customItems=[{id:genId('ci'),text_ro:'',text_en:'',ref:'',result:'',note:''}];
  _auditView='custom';_customCatId=ipcCatId;render();
}

async function _editExistingAudit(id){
  var r=(await ga('audits')).find(x=>x.id===id);if(!r)return;
  var at=_audCatAuditType(r.audit_type);
  if(at==='igm'){_igmEditId=id;_igmSecs=JSON.parse(JSON.stringify(r.sections||[]));_auditView='igm';render();return}
  if(at==='dotare_igiena'){_dotareEditId=id;_dotareData=JSON.parse(JSON.stringify(r));_auditView='dotare';render();return}
  if(at==='agregat'){_agregatEditId=id;_agregatData=JSON.parse(JSON.stringify(r));_auditView='agregat';render();return}
  if(at==='atb_fo'){_foEditId=id;_foRows=JSON.parse(JSON.stringify(r.rows||[]));_foMeta={};_foCatId=r.audit_type;_auditView='atb_fo';render();return}
  if(AUDIT_ITEMS[at]){
    _genEditId=id;_genItems=JSON.parse(JSON.stringify(r.items||[]));_genEditCatId=r.audit_type;_auditView='generic';render();return;
  }
  if(at&&at.startsWith('hii_')&&HII_ITEMS[at]){
    _genEditId=id;_genItems=JSON.parse(JSON.stringify(r.items||[]));_genEditCatId=r.audit_type;_auditView='generic';render();return;
  }
  // Custom
  _customEditId=id;_customItems=JSON.parse(JSON.stringify(r.items||[]));_customCatId=r.audit_type;_auditView='custom';render();
}

function _backToList(){_auditView='list';_igmEditId=null;_genEditId=null;_dotareEditId=null;_agregatEditId=null;_customEditId=null;_foEditId=null;_genDraft=null;_customDraft=null;_igmDraft=null;render()}

// Handlerele care schimba lista de intrebari (bifare C/NC/NA, adaugare, stergere) cheama render(),
// iar render() reconstruieste antetul din inregistrare — care, la un audit nou, e goala. Rezultat:
// sectia, observatiile, recomandarile, masurile, termenul si responsabilul se stergeau la FIECARE
// raspuns bifat. Pe o grila de 31 de intrebari inseamna ca tot ce scrie auditorul dispare, fara
// niciun mesaj si fara nicio eroare in consola. Pastram continutul formularului inainte de
// redesenare si il punem inapoi peste inregistrare (regula „Redesenare si focus" din CLAUDE.md).
var _genDraft=null,_customDraft=null,_igmDraft=null;
function _audGrabDraft(ids){
  if(!document.getElementById(ids[0]))return null;
  var d={};
  Object.keys(ids[1]).forEach(function(camp){
    var e=document.getElementById(ids[1][camp]);
    if(e)d[camp]=e.value;
  });
  return d;
}
function _audApplyDraft(r,d){
  if(!d)return r;
  Object.keys(d).forEach(function(k){if(d[k]!==undefined)r[k]=d[k]});
  return r;
}
var _GEN_FIELDS=['f-gen-date',{date:'f-gen-date',section:'f-gen-sec',auditor:'f-gen-auditor',
  observations:'f-gen-obs',recommendations:'f-gen-rec',measures:'f-gen-measures',
  measure_deadline:'f-gen-deadline',measure_responsible:'f-gen-resp'}];
var _CUST_FIELDS=['f-cust-date',{date:'f-cust-date',section:'f-cust-sec',auditor:'f-cust-auditor',
  observations:'f-cust-obs',recommendations:'f-cust-rec'}];
var _IGM_FIELDS=['f-igm-date',{date:'f-igm-date',auditor:'f-igm-auditor',
  audit_subtype:'f-igm-subtype',duration:'f-igm-dur'}];

// ═══════════════════════════════════════════════════════════════
// TIP A: HAND HYGIENE AUDIT (WHO 5 Moments with calups)
// ═══════════════════════════════════════════════════════════════
var _igmMeta={};

async function _renderIgmAudit(el,id){
  var isEN=CFG.lang==='en';
  var r=null;
  if(id){r=(await ga('audits')).find(x=>x.id===id);if(r)_editRemember('audits',r);if(r&&!_igmSecs.length)_igmSecs=JSON.parse(JSON.stringify(r.sections||[]))}
  if(!r)r={date:todayISO(),auditor:'',audit_subtype:'planif',duration:60};
  r=_audApplyDraft(r,_igmDraft);_igmDraft=null;
  _igmMeta=r;

  // Find igm category
  var igmCat=(CFG.ipc_categories||[]).find(c=>c.audit_type==='igm');
  var catId=igmCat?igmCat.id:'';

  var h='<div class="aud-dflex-aicenter-g10-mb16">'+
    '<button class="btn bo bsm" onclick="_backToList()">&#8592; '+T('aud_inapoi')+'</button>'+
    '<h3 class="aud-m0-cneutral">'+T('aud_igm_m1').split(' ')[0]+' '+T('pt_audituri')+' — '+T('aud_igm_calup')+'</h3>'+
  '</div>';

  // v12.58: banner „Printeaza fisa goala" in capul paginii
  h+=_fisaGoalBanner('genIgmBlankForm()');

  // Metadata card
  h+=(isEN?'<div class="pn"><div class="ph"><h3>Audit identification</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Date identificare audit</h3></div><div class="pb">')+
    '<div class="fr">'+
      '<div class="fg"><label>'+T('aud_data')+'</label><input type="date" id="f-igm-date" value="'+esc(r.date||'')+'"></div>'+
      '<div class="fg"><label>'+T('aud_auditor')+'</label><select id="f-igm-auditor"><option value="">—</option>'+_persOpts(r.auditor)+'</select></div>'+
      '<div class="fg"><label>'+T('aud_subtip')+'</label><select id="f-igm-subtype">'+
        '<option value="planif"'+(r.audit_subtype==='planif'?' selected':'')+'>'+T('aud_planificat')+'</option>'+
        '<option value="inopinat"'+(r.audit_subtype==='inopinat'?' selected':'')+'>'+T('aud_inopinat')+'</option>'+
        '<option value="tematic"'+(r.audit_subtype==='tematic'?' selected':'')+'>'+T('aud_tematic')+'</option>'+
      '</select></div>'+
      '<div class="fg"><label>'+T('aud_durata')+'</label><input type="number" id="f-igm-dur" value="'+esc(r.duration||60)+'" min="10" max="480"></div>'+
    '</div>'+
  '</div></div>';

  // Add section row
  h+='<div class="aud-dflex-g8-aicenter-m12_0">'+
    '<select id="igm-sec-sel"><option value="">— '+T('aud_sectie')+' —</option>'+secOptsGrouped('')+'</select>'+
    '<button class="btn bo bsm" onclick="_igmAddSec()">'+T('aud_igm_adauga_sec')+'</button>'+
  '</div>';

  // Sections
  if(!_igmSecs.length){
    h+=(isEN?'<div class="ib inf">No ward added yet. Select one from the list above.</div>':'<div class="ib inf">Nu a fost adaugata nicio sectie. Selectati din lista de mai sus.</div>');
  } else {
    _igmSecs.forEach(sec=>{
      var sc=_igmCalcScore(sec);
      var scBdg=sc.pct!=null?'<span class="bdg '+(sc.pct>=80?'bdg-g':sc.pct>=50?'bdg-a':'bdg-r')+'">'+esc(sc.pct)+'% ('+sc.da+'/'+sc.tot+')</span>':(CFG.lang==='en'?'<span class="aud-fs11-ctxtL">no data</span>':'<span class="aud-fs11-ctxtL">fara date</span>');
      // Fara JSON.stringify in id: producea id="igm-sec-"s1"", parserul taia la al doilea
      // ghilimel si TOATE cardurile primeau acelasi id gol. _igmRenderTbody / _igmUpdScore /
      // _igmTogSec cautau dupa id-ul intreg, primeau null si redesenarea partiala nu mai facea
      // nimic: la „+ calup" datele cresteau, dar randul nu aparea pe ecran.
      h+='<div class="aud-scard" id="igm-sec-'+esc(sec.id)+'">';
      h+='<div class="aud-shdr" onclick="_igmTogSec('+_jsArg(sec.id)+')">'+
        '<div><h4 class="aud-m0-dinline">'+esc(sec.name)+'</h4> <span class="aud-fs11-ctxtL">('+sec.calups.length+(isEN?' observations)</span></div>':' observatii)</span></div>')+
        '<div class="aud-dflex-aicenter-g8">'+
          '<span id="igm-sc-'+esc(sec.id)+'">'+scBdg+'</span>'+
          '<button class="btn bo bsm" onclick="event.stopPropagation();_igmRemSec('+_jsArg(sec.id)+')">&#215;</button>'+
        '</div>'+
      '</div>';
      h+='<div class="aud-sbody" id="igm-bd-'+esc(sec.id)+'" style="display:'+(_igmSecOpen[sec.id]===false?'none':'block')+'">';
      // v12.68 — Checklist Cunoastere si Conformitate Proces (grupate pe parti)
      if(!sec.knowledge)sec.knowledge={};
      h+='<details'+(_igmKnowOpen[sec.id]?' open':'')+' ontoggle="_igmKnowOpen['+_jsArg(sec.id)+(isEN?']=this.open" class="aud-mb14-bd1_solid_varbrd-r6-ohidden"><summary class="aud-p8_12-curpointer-bgbg-fs12-b600-cneu">'+ico('book-open')+'Knowledge and Process Compliance Checklist (':']=this.open" class="aud-mb14-bd1_solid_varbrd-r6-ohidden"><summary class="aud-p8_12-curpointer-bgbg-fs12-b600-cneu">'+ico('book-open')+'Checklist Cunoastere si Conformitate Proces (')+_igmKnowledgeScore(sec).done+'/'+IGM_KNOWLEDGE.length+(isEN?' assessed)</summary>':' evaluate)</summary>');
      h+='<div class="aud-p10_12-fs11">';
      h+=(isEN?'<div class="aud-ctxtL-mb8">Assesses process structure, theoretical knowledge and direct observation. Per ward (aggregate). For each item: <strong>C</strong>=Compliant, <strong>NC</strong>=Non-compliant, <strong>NA</strong>=Not applicable.</div>':'<div class="aud-ctxtL-mb8">Evalueaza structura procesului, cunoasterea teoretica si observatia directa. Per sectie (agregat). Pentru fiecare item: <strong>C</strong>=Conform, <strong>NC</strong>=Neconform, <strong>NA</strong>=Neaplicabil.</div>');
      var lastPart='';
      IGM_KNOWLEDGE.forEach(function(k){
        if(k.partLabel!==lastPart){
          lastPart=k.partLabel;
          h+='<div class="aud-mt8-p4_8-bgneutral-conAccent-fs11-b6">'+esc(isEN?(k.partLabel_en||k.partLabel):k.partLabel)+'</div>';
        }
        var val=sec.knowledge[k.id]||'';
        h+='<div class="aud-dflex-aicenter-g8-p4_0-bb1_solid_var">'+
          '<div class="aud-f1-fs11">'+esc(_audItemText(k,isEN))+(k.ref?'<span class="aud-fs11-ctxtL-ml6">['+esc(_audRef(k.ref))+']</span>':'')+'</div>'+
          '<div class="aud-dflex-g3">'+
            '<span class="aud-gen-btn'+(val==='C'?' c-on':'')+' aud-curpointer" onclick="_igmSetKnow('+_jsArg(sec.id)+','+_jsArg(k.id)+',\'C\')">C</span>'+
            '<span class="aud-gen-btn'+(val==='NC'?' nc-on':'')+' aud-curpointer" onclick="_igmSetKnow('+_jsArg(sec.id)+','+_jsArg(k.id)+',\'NC\')">NC</span>'+
            '<span class="aud-gen-btn'+(val==='NA'?' na-on':'')+' aud-curpointer" onclick="_igmSetKnow('+_jsArg(sec.id)+','+_jsArg(k.id)+',\'NA\')">NA</span>'+
          '</div>'+
        '</div>';
      });
      var ks=_igmKnowledgeScore(sec);
      h+=(isEN?'<div class="aud-mt10-p8-bgbg-r4-fs12"><strong>Knowledge score: </strong>':'<div class="aud-mt10-p8-bgbg-r4-fs12"><strong>Scor cunoastere: </strong>')+(ks.evaluable>0?Math.round(ks.conform/ks.evaluable*100)+'% ('+ks.conform+'/'+ks.evaluable+(isEN?' compliant, ':' conforme, ')+ks.na+' N/A)':'—')+'</div>';
      h+='</div></details>';
      // Observatie directa (existing)
      h+=(isEN?'<div class="aud-fs11-ctxtL-mb8">'+ico('eye')+'<strong>Direct observation — WHO 5 Moments</strong> · 1 row = 1 person observed · Tick YES/NO for each applicable WHO moment.</div>':'<div class="aud-fs11-ctxtL-mb8">'+ico('eye')+'<strong>Observatie directa — WHO 5 Momente</strong> · 1 rand = 1 persoana observata · Bifati DA/NU pentru fiecare moment OMS aplicabil.</div>');
      h+='<div class="aud-oxauto"><table class="aud-tbl"><thead><tr><th class="aud-taleft-mw120">'+T('aud_igm_cat_prof')+'</th>';
      WHO_MOM.forEach(m=>{
        h+='<th class="aud-mw80" style="background:'+m.bg+';border-bottom:2px solid '+m.border+'"><div class="aud-dflex-flexcolumn-aicenter-g2"><span class="'+m.cl+'">'+m.n+'</span><span class="aud-fs11" style="color:'+m.ink+'">M'+m.n+'</span></div></th>';
      });
      h+='<th class="aud-w30"></th></tr></thead><tbody id="igm-tb-'+esc(sec.id)+'">';
      sec.calups.forEach(c=>{h+=_igmRowHTML(sec,c)});
      h+='</tbody></table></div>';
      h+='<div class="aud-mt8"><button class="btn bo bsm" onclick="_igmAddCalup('+_jsArg(sec.id)+')">'+T('aud_igm_adauga_calup')+'</button></div>';
      h+='</div></div>';
    });
  }

  // Actions (v12.58: buton fisa goala mutat in banner-ul din capul paginii)
  h+='<div class="aud-dflex-g8-mt16-fwwrap">'+
    (isEN?'<button class="btn bp" onclick="_saveIgmAudit()">Save</button>':'<button class="btn bp" onclick="_saveIgmAudit()">Salveaza</button>')+
    (isEN?'<button class="btn bo" onclick="_backToList()">Cancel</button>':'<button class="btn bo" onclick="_backToList()">Anuleaza</button>')+
  '</div>';

  el.innerHTML=h;
}

function _igmRowHTML(sec,c){
  var isEN=CFG.lang==='en';
  var catOpts=(CFG.audit_prof_categories||[]).map(p=>'<option value="'+esc(p)+'"'+(c.cat===p?' selected':'')+'>'+esc(p)+'</option>').join('');
  var mc=WHO_MOM.map(m=>{
    var obs=c[m.id];var v=obs?obs.val:null;
    var pref=sec.id+c.id+m.id;
    var subHtml='';
    if(v==='DA'){
      subHtml='<div class="aud-sub-sel">'+
        '<span class="aud-fr'+(obs.met==='FR'?' on':'')+'" onclick="_igmSetMet('+_jsArg(sec.id)+','+_jsArg(c.id)+','+_jsArg(m.id)+(isEN?',\'FR\')" title="Handrub with alcohol-based solution (ABHR)">HR</span>':',\'FR\')" title="Frecare cu solutie hidroalcoolica (SHA)">FR</span>')+
        '<span class="aud-sp'+(obs.met==='SP'?' on':'')+'" onclick="_igmSetMet('+_jsArg(sec.id)+','+_jsArg(c.id)+','+_jsArg(m.id)+(isEN?',\'SP\')" title="Handwash with soap and water">HW</span></div>':',\'SP\')" title="Spalare cu apa si sapun">SP</span></div>');
    } else if(v==='NU'){
      subHtml='<div class="aud-sub-sel">'+
        '<span class="aud-man'+(obs.man?' on':'')+'" onclick="_igmSetMan('+_jsArg(sec.id)+','+_jsArg(c.id)+','+_jsArg(m.id)+(isEN?')" title="Gloves">'+ico('hand','solo')+'</span></div>':')" title="Manusi">'+ico('hand','solo')+'</span></div>');
    }
    return '<td style="background:'+m.bg+'"><div class="aud-mcell">'+
      '<div class="aud-dflex-g3">'+
        '<span class="aud-da'+(v==='DA'?' on':'')+'" id="da-'+esc(pref)+'" onclick="_igmSetVal('+_jsArg(sec.id)+','+_jsArg(c.id)+','+_jsArg(m.id)+(isEN?',\'DA\')">YES</span>':',\'DA\')">DA</span>')+
        '<span class="aud-nu'+(v==='NU'?' on':'')+'" id="nu-'+esc(pref)+'" onclick="_igmSetVal('+_jsArg(sec.id)+','+_jsArg(c.id)+','+_jsArg(m.id)+(isEN?',\'NU\')">NO</span>':',\'NU\')">NU</span>')+
      '</div><div id="sub-'+esc(pref)+'">'+subHtml+'</div></div></td>';
  }).join('');
  return '<tr id="igm-r-'+esc(c.id)+'"><td><select class="aud-fs11-p3-bd1_solid_varbrd-r4-xw120" onchange="_igmSetCat('+_jsArg(sec.id)+','+_jsArg(c.id)+',this.value)">'+catOpts+'</select></td>'+mc+
    '<td><button class="aud-bgnone-bdnone-curpointer-fs16-ctxtL" onclick="_igmRemCalup('+_jsArg(sec.id)+','+_jsArg(c.id)+(isEN?')" title="Delete observation">&#215;</button></td></tr>':')" title="Sterge observatie">&#215;</button></td></tr>');
}

function _igmAddSec(){
  var sel=document.getElementById('igm-sec-sel');if(!sel||!sel.value)return;
  var secId=sel.value;var secName=rSec(secId);
  if(_igmSecs.find(s=>s.id===secId)){alert(_M('Sectia este deja adaugata.'));return}
  var calups=[];for(var i=0;i<10;i++)calups.push(_mkCalup());
  _igmDraft=_audGrabDraft(_IGM_FIELDS);
  _igmSecs.push({id:secId,name:secName,calups:calups,knowledge:{}});
  render();
}
// v12.68: Checklist cunoastere — set valoare + calcul scor per sectie
function _igmSetKnow(sid,itemId,val){
  var s=_igmSecs.find(function(x){return x.id===sid});if(!s)return;
  if(!s.knowledge)s.knowledge={};
  // Toggle: click pe aceeasi valoare o sterge
  if(s.knowledge[itemId]===val){delete s.knowledge[itemId]}else{s.knowledge[itemId]=val}
  _igmDraft=_audGrabDraft(_IGM_FIELDS);
  render();
}
function _igmKnowledgeScore(sec){
  if(!sec||!sec.knowledge)return{done:0,evaluable:0,conform:0,na:0};
  var done=0,conform=0,na=0;
  IGM_KNOWLEDGE.forEach(function(k){
    var v=sec.knowledge[k.id];
    if(v){done++;if(v==='C')conform++;else if(v==='NA')na++}
  });
  return{done:done,evaluable:done-na,conform:conform,na:na};
}
function _igmRemSec(sid){if(!confirm(CFG.lang==='en'?'Remove section from audit?':'Eliminati sectia din audit?'))return;_igmDraft=_audGrabDraft(_IGM_FIELDS);_igmSecs=_igmSecs.filter(s=>s.id!==sid);render()}
// v13.96 (G-26e) - starea „deschis/pliat" a checklist-ului de cunoastere si a sectiei se pastreaza peste
// render(): fiecare bifa redesena formularul si inchidea panoul, deci 20 de itemi x fiecare sectie.
var _igmKnowOpen={},_igmSecOpen={};
function _igmTogSec(sid){var bd=document.getElementById('igm-bd-'+sid);if(bd){var open=bd.style.display==='none';bd.style.display=open?'block':'none';_igmSecOpen[sid]=open}}
function _igmAddCalup(sid){var s=_igmSecs.find(x=>x.id===sid);if(!s)return;s.calups.push(_mkCalup());_igmRenderTbody(sid);_igmUpdScore(sid)}
function _igmRemCalup(sid,cid){var s=_igmSecs.find(x=>x.id===sid);if(!s)return;s.calups=s.calups.filter(x=>x.id!==cid);_igmRenderTbody(sid);_igmUpdScore(sid)}
function _igmSetCat(sid,cid,val){var s=_igmSecs.find(x=>x.id===sid);if(!s)return;var c=s.calups.find(x=>x.id===cid);if(c)c.cat=val}

function _igmSetVal(sid,cid,mid,val){
  var s=_igmSecs.find(x=>x.id===sid);if(!s)return;
  var c=s.calups.find(x=>x.id===cid);if(!c)return;
  var cur=c[mid];
  if(cur&&cur.val===val){c[mid]=null}
  else if(val==='DA'){c[mid]={val:'DA',met:'FR'}}
  else{c[mid]={val:'NU',man:false}}
  _igmUpdCellUI(sid,cid,mid,c[mid]);_igmUpdScore(sid);
}
function _igmSetMet(sid,cid,mid,met){
  var s=_igmSecs.find(x=>x.id===sid);if(!s)return;
  var c=s.calups.find(x=>x.id===cid);if(!c||!c[mid]||c[mid].val!=='DA')return;
  c[mid].met=met;_igmUpdCellUI(sid,cid,mid,c[mid]);
}
function _igmSetMan(sid,cid,mid){
  var s=_igmSecs.find(x=>x.id===sid);if(!s)return;
  var c=s.calups.find(x=>x.id===cid);if(!c||!c[mid]||c[mid].val!=='NU')return;
  c[mid].man=!c[mid].man;_igmUpdCellUI(sid,cid,mid,c[mid]);
}

function _igmUpdCellUI(sid,cid,mid,obs){
  var isEN=CFG.lang==='en';
  var pref=sid+cid+mid;
  var da=document.getElementById('da-'+pref);var nu=document.getElementById('nu-'+pref);var sub=document.getElementById('sub-'+pref);
  if(!da||!nu||!sub)return;
  var v=obs?obs.val:null;
  da.className='aud-da'+(v==='DA'?' on':'');
  nu.className='aud-nu'+(v==='NU'?' on':'');
  if(v==='DA'){
    sub.innerHTML='<div class="aud-sub-sel">'+
      '<span class="aud-fr'+(obs.met==='FR'?' on':'')+'" onclick="_igmSetMet('+_jsArg(sid)+','+_jsArg(cid)+','+_jsArg(mid)+(isEN?',\'FR\')" title="Handrub with alcohol-based solution (ABHR)">HR</span>':',\'FR\')" title="Frecare cu solutie hidroalcoolica (SHA)">FR</span>')+
      '<span class="aud-sp'+(obs.met==='SP'?' on':'')+'" onclick="_igmSetMet('+_jsArg(sid)+','+_jsArg(cid)+','+_jsArg(mid)+(isEN?',\'SP\')" title="Handwash with soap and water">HW</span></div>':',\'SP\')" title="Spalare cu apa si sapun">SP</span></div>');
  } else if(v==='NU'){
    sub.innerHTML='<div class="aud-sub-sel">'+
      '<span class="aud-man'+(obs.man?' on':'')+'" onclick="_igmSetMan('+_jsArg(sid)+','+_jsArg(cid)+','+_jsArg(mid)+(isEN?')" title="Gloves">'+ico('hand','solo')+'</span></div>':')" title="Manusi">'+ico('hand','solo')+'</span></div>');
  } else {sub.innerHTML=''}
}

function _igmCalcScore(sec){
  var da=0,nu=0,tot=0,fr=0,sp=0,man=0;
  sec.calups.forEach(c=>{WHO_MOM.forEach(m=>{var o=c[m.id];if(!o)return;
    if(o.val==='DA'){da++;tot++;if(o.met==='FR')fr++;else sp++}
    else if(o.val==='NU'){nu++;tot++;if(o.man)man++}
  })});
  return{da:da,nu:nu,tot:tot,fr:fr,sp:sp,man:man,pct:tot>0?Math.round(da/tot*100):null};
}

function _igmUpdScore(sid){
  var s=_igmSecs.find(x=>x.id===sid);if(!s)return;
  var sc=_igmCalcScore(s);var el=document.getElementById('igm-sc-'+sid);if(!el)return;
  if(sc.pct!=null){var cls=sc.pct>=80?'bdg-g':sc.pct>=50?'bdg-a':'bdg-r';el.innerHTML='<span class="bdg '+cls+'">'+esc(sc.pct)+'% ('+sc.da+'/'+sc.tot+')</span>'}
  else{el.innerHTML=(CFG.lang==='en'?'<span class="aud-fs11-ctxtL">no data</span>':'<span class="aud-fs11-ctxtL">fara date</span>')}
}

function _igmRenderTbody(sid){
  var s=_igmSecs.find(x=>x.id===sid);if(!s)return;
  var tb=document.getElementById('igm-tb-'+sid);if(!tb)return;
  tb.innerHTML=s.calups.map(c=>_igmRowHTML(s,c)).join('');
}

async function _saveIgmAudit(){
  var v=s=>{var el=document.getElementById(s);return el?el.value:''};
  var date=v('f-igm-date');if(!date){alert(_M('Selectati data.'));return}
  if(!_igmSecs.length){alert(_M('Adaugati cel putin o sectie.'));return}
  var igmCat=(CFG.ipc_categories||[]).find(c=>c.audit_type==='igm');
  var catId=igmCat?igmCat.id:'';
  // Global score
  var da=0,nu=0,tot=0;
  _igmSecs.forEach(sec=>{var sc=_igmCalcScore(sec);da+=sc.da;nu+=sc.nu;tot+=sc.tot});
  if(_audNeedAnswers(tot,_M('ocazie de igiena')))return;
  var pct=tot>0?Math.round(da/tot*100):0;
  var secNames=_igmSecs.map(s=>s.name).filter(Boolean).join(', ');
  var rec={year:yearOfDate(date,A.year),audit_type:catId,date:date,auditor:v('f-igm-auditor'),
    section:secNames,
    audit_subtype:v('f-igm-subtype'),duration:parseInt(v('f-igm-dur'))||60,
    sections:JSON.parse(JSON.stringify(_igmSecs)),
    compliance_pct:pct,total_items:tot,conform_items:da,
    observations:'',recommendations:'',created_at:new Date().toISOString()};
  if(_igmEditId)rec.id=_igmEditId;
  if(rec.id&&!(await _editCheckConflict('audits',rec.id,{onReload:_backToList})))return;   // v13.98
  await pt('audits',rec);toastSaved();
  logActivity(CFG.lang==='en'?(_igmEditId?'Edited':'Added')+' hand hygiene audit — '+pct+'%':(_igmEditId?'Editat':'Adaugat')+' audit Igiena Mainilor — '+pct+'%');
  _backToList();
}

// ═══════════════════════════════════════════════════════════════
// TIP B: GENERIC CHECKLIST AUDIT
// ═══════════════════════════════════════════════════════════════
var _genEditCatId='';

async function _renderGenericAudit(el,id){
  var isEN=CFG.lang==='en';
  var r=null;
  if(id){r=(await ga('audits')).find(x=>x.id===id);if(r)_editRemember('audits',r);if(r&&!_genItems.length)_genItems=JSON.parse(JSON.stringify(r.items||[]))}
  if(!r)r={date:todayISO(),auditor:'',section:'',observations:'',recommendations:'',measures:'',measure_deadline:'',measure_responsible:''};
  r=_audApplyDraft(r,_genDraft);_genDraft=null;

  var catName=_audCatName(_genEditCatId);
  var at=_audCatAuditType(_genEditCatId);
  var hasSections=(at==='sterilizare');

  var h='<div class="aud-dflex-aicenter-g10-mb16">'+
    '<button class="btn bo bsm" onclick="_backToList()">&#8592; '+T('aud_inapoi')+'</button>'+
    '<h3 class="aud-m0">'+_audCatDot(_genEditCatId)+esc(catName)+'</h3>'+
  '</div>';

  // v12.58: banner „Printeaza fisa goala" in capul paginii
  h+=_fisaGoalBanner("genAuditBlankForm('"+_genEditCatId+"')");

  // Metadata
  h+=(isEN?'<div class="pn"><div class="ph"><h3>Identification</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Date identificare</h3></div><div class="pb">')+
    '<div class="fr">'+
      '<div class="fg"><label>'+T('aud_data')+'</label><input type="date" id="f-gen-date" value="'+esc(r.date||'')+'"></div>'+
      '<div class="fg"><label>'+T('aud_sectie')+'</label><select id="f-gen-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div>'+
      '<div class="fg"><label>'+T('aud_auditor')+'</label><select id="f-gen-auditor"><option value="">—</option>'+_persOpts(r.auditor)+'</select></div>'+
    '</div>'+
  '</div></div>';

  // Items checklist
  if(hasSections){
    var secA=_genItems.filter(it=>it.section==='A');
    var secB=_genItems.filter(it=>it.section==='B');
    h+=_genSectionHTML(T('aud_sect_a')+(isEN?': Sterilisation process':': Procesul de sterilizare'),secA,'A');
    h+=_genSectionHTML(T('aud_sect_b')+(isEN?': Instrument reprocessing':': Reprocesare instrumente'),secB,'B');
  } else if(AUD_GROUPED.indexOf(at)>=0){
    // v13.55/13.56 - grilele din AUD_GROUPED au it.section ca titlu de grup afisabil.
    // Lista e explicita, nu automata: grilele HII au si ele it.section, dar se afiseaza plat
    // de la introducerea lor si nu le schimb aspectul fara ca userul sa ceara.
    var groups=[];
    _genItems.forEach(function(it){var s=it.section||'Altele';if(groups.indexOf(s)<0)groups.push(s)});
    groups.forEach(function(g){
      h+=_genSectionHTML(esc(_M(g)),_genItems.filter(function(it){return (it.section||'Altele')===g}),g);
    });
  } else {
    h+=_genSectionHTML(esc(catName),_genItems,'');
  }

  // v13.58 - sablonul spitalului: taie o data intrebarile care nu te privesc si toate
  // auditurile viitoare de acest tip pornesc din varianta ta.
  h+=_audTemplateBar(at);

  // Observations and measures
  h+='<div class="pn"><div class="ph"><h3>'+T('aud_observatii')+' / '+T('aud_recomandari')+'</h3></div><div class="pb">'+
    '<div class="fr"><div class="fg"><label>'+T('aud_observatii')+'</label><textarea id="f-gen-obs" rows="2">'+esc(r.observations||'')+'</textarea></div>'+
    '<div class="fg"><label>'+T('aud_recomandari')+'</label><textarea id="f-gen-rec" rows="2">'+esc(r.recommendations||'')+'</textarea></div></div>'+
    '<div class="fr"><div class="fg"><label>'+T('aud_masuri_corective')+'</label><textarea id="f-gen-measures" rows="2">'+esc(r.measures||'')+'</textarea></div>'+
    '<div class="fg"><label>'+T('aud_termen')+'</label><input type="date" id="f-gen-deadline" value="'+esc(r.measure_deadline||'')+'"></div>'+
    '<div class="fg"><label>'+T('aud_responsabil')+'</label><input id="f-gen-resp" value="'+esc(r.measure_responsible||'')+'"></div></div>'+
  '</div></div>';

  // Actions (v12.58: buton fisa goala mutat in banner-ul din capul paginii)
  h+='<div class="aud-dflex-g8-mt16-fwwrap">'+
    (isEN?'<button class="btn bp" onclick="_saveGenericAudit()">Save</button>':'<button class="btn bp" onclick="_saveGenericAudit()">Salveaza</button>')+
    (isEN?'<button class="btn bo" onclick="_backToList()">Cancel</button>':'<button class="btn bo" onclick="_backToList()">Anuleaza</button>')+
  '</div>';

  el.innerHTML=h;
}

function _genSectionHTML(title,items,sectionId){
  var isEN=CFG.lang==='en';
  var h='<div class="pn aud-mt12"><div class="ph"><h3>'+title+'</h3></div><div class="pb">';
  items.forEach((it,idx)=>{
    var globalIdx=_genItems.indexOf(it);
    var txt=_audItemText(it,CFG.lang==='en');
    h+='<div class="aud-gen-item">'+
      '<div class="aud-gen-nr">'+(idx+1)+'</div>'+
      '<div class="aud-gen-text">'+esc(txt)+'</div>'+
      '<div class="aud-gen-ref">'+esc(_audRef(it.ref))+'</div>'+
      '<div class="aud-gen-btns">'+
        '<span class="aud-gen-btn'+(it.result==='C'?' c-on':'')+'" onclick="_genSetResult('+globalIdx+',\'C\')">C</span>'+
        '<span class="aud-gen-btn'+(it.result==='NC'?' nc-on':'')+'" onclick="_genSetResult('+globalIdx+',\'NC\')">NC</span>'+
        '<span class="aud-gen-btn'+(it.result==='NA'?' na-on':'')+'" onclick="_genSetResult('+globalIdx+',\'NA\')">N/A</span>'+
      '</div>'+
      '<div class="aud-w120"><input value="'+esc(it.note||'')+'" onchange="_genItems['+globalIdx+'].note=this.value" placeholder="'+T('aud_nota')+'" class="aud-w100p-p3-bd1_solid_varbrd-r4-fs11"></div>'+
      '<div class="aud-w24"><button onclick="_genRemoveItem('+globalIdx+(isEN?')" title="Delete question" class="aud-bgnone-bdnone-curpointer-calarm-fs14">'+ico('trash-2','solo')+'</button></div>':')" title="Sterge intrebare" class="aud-bgnone-bdnone-curpointer-calarm-fs14">'+ico('trash-2','solo')+'</button></div>')+
    '</div>';
  });
  h+='<div class="aud-mt8"><button class="btn bo bsm" onclick="_genAddItem('+_jsArg(sectionId||'')+(isEN?')">+ Add question</button></div>':')">+ Adauga intrebare</button></div>');
  h+='</div></div>';
  return h;
}

function _genSetResult(idx,val){
  _genDraft=_audGrabDraft(_GEN_FIELDS);
  if(_genItems[idx].result===val)_genItems[idx].result='';
  else _genItems[idx].result=val;
  render();
}
function _genRemoveItem(idx){
  if(!confirm(CFG.lang==='en'?'Remove this question?':'Stergi aceasta intrebare?'))return;
  _genDraft=_audGrabDraft(_GEN_FIELDS);
  _genItems.splice(idx,1);render();
}
function _genAddItem(sectionId){
  var isEN=CFG.lang==='en';
  var txt=prompt(isEN?'Question text:':'Textul intrebarii:');
  if(!txt||!txt.trim())return;
  var ref=prompt(isEN?'Reference (optional):':'Referinta (optional):','');
  _genDraft=_audGrabDraft(_GEN_FIELDS);
  _genItems.push({id:genId('gi'),text_ro:txt.trim(),text_en:txt.trim(),ref:ref||'',section:sectionId||'',result:'',note:''});
  render();
}

// Un audit fara niciun raspuns s-ar salva cu compliance_pct:0 — nedeosebit de un audit facut
// si picat integral. Zeroul fals intra apoi in media pe categorie, in KPI-urile dashboard-ului,
// in auto-calculul obiectivelor si in Raportul Anual trimis la DSP, unde nimeni nu mai poate
// spune daca e o performanta reala sau un formular inchis din greseala. Il oprim aici, in
// singurul loc unde inca stim ca lipseste numitorul (regula „Rate si numitori" din CLAUDE.md).
// Alternativa — sa salvam null si sa filtram in cele 13 locuri care citesc campul — ar fi
// insemnat sa atingem tot motorul de rapoarte pentru acelasi rezultat.
// 1.4: auditurile goale salvate inainte de aceasta garda ies acum din medii la citire (audPct / audAvg, helpers.js); garda ramane.
function _audNeedAnswers(totalEval,unitate){
  if(totalEval>0)return false;
  alert(_Mf('Nu ai evaluat nicio {unitate}. Completeaza cel putin un raspuns inainte de a salva — altfel auditul s-ar inregistra cu 0% conformitate, ca si cum ar fi fost evaluat in intregime si picat.',{unitate:unitate}));
  return true;
}

async function _saveGenericAudit(){
  var v=s=>{var el=document.getElementById(s);return el?el.value:''};
  var date=v('f-gen-date');if(!date){alert(_M('Selectati data.'));return}
  var sec=v('f-gen-sec');if(needSection(sec))return;
  var items=_genItems;
  var totalEval=0,conform=0;
  items.forEach(it=>{if(it.result==='C'||it.result==='NC'){totalEval++;if(it.result==='C')conform++}});
  if(_audNeedAnswers(totalEval,_M('intrebare')))return;
  var pct=totalEval>0?Math.round(conform/totalEval*1000)/10:0;
  var rec={year:yearOfDate(date,A.year),audit_type:_genEditCatId,section:sec,date:date,auditor:v('f-gen-auditor'),
    items:JSON.parse(JSON.stringify(items)),
    compliance_pct:pct,total_items:totalEval,conform_items:conform,
    observations:v('f-gen-obs').trim(),recommendations:v('f-gen-rec').trim(),
    measures:v('f-gen-measures').trim(),measure_deadline:v('f-gen-deadline'),measure_responsible:v('f-gen-resp').trim(),
    created_at:new Date().toISOString()};
  if(_genEditId)rec.id=_genEditId;
  if(rec.id&&!(await _editCheckConflict('audits',rec.id,{onReload:_backToList})))return;   // v13.98
  await pt('audits',rec);toastSaved();
  logActivity(CFG.lang==='en'?(_genEditId?'Edited':'Added')+' audit '+_audCatName(_genEditCatId)+' — '+pct+'%':(_genEditId?'Editat':'Adaugat')+' audit '+_audCatName(_genEditCatId)+' — '+pct+'%');
  _backToList();
}

// ═══════════════════════════════════════════════════════════════
// DOTARE PUNCTE IGIENA (section × equipment table)
// ═══════════════════════════════════════════════════════════════

async function _renderDotareAudit(el,id){
  var isEN=CFG.lang==='en';
  var r=null;
  if(id){r=(await ga('audits')).find(x=>x.id===id);if(r)_editRemember('audits',r);if(r)_dotareData=JSON.parse(JSON.stringify(r))}
  // v13.96 (G-26b) - salvarea scrie `sections_data`, formularul citea `.sections`: la redeschidere grila
  // era goala si o salvare suprascria datele. Se incarca din campul salvat.
  if(_dotareData&&!_dotareData.sections&&_dotareData.sections_data)_dotareData.sections=JSON.parse(JSON.stringify(_dotareData.sections_data));
  if(!r)r={date:todayISO(),auditor:''};
  var dotareCat=(CFG.ipc_categories||[]).find(c=>c.audit_type==='dotare_igiena');
  var catId=dotareCat?dotareCat.id:(_dotareData.catId||'');
  var dotItems=AUDIT_ITEMS.dotare_igiena||[];
  // 0.40 M7a (N1, din CPIAAM 14.1, decizia 6 a userului) - coloana „Lipseste”: elementul a fost verificat si NU exista → evaluat,
  // neconform. Inlocuieste regula 0.12 (un element fara nicio bifa intr-o sectie auditata = lipsa): un rand fara nicio bifa nu se numara.
  var cols=[T('aud_prezent'),T('aud_functional'),T('aud_curat'),T('aud_accesibil'),(isEN?'Missing':'Lipseste'),T('aud_obs')];

  // Ensure sections data
  if(!_dotareData.sections)_dotareData.sections={};
  var secList=CFG.sections||[];

  var h='<div class="aud-dflex-aicenter-g10-mb16">'+
    '<button class="btn bo bsm" onclick="_backToList()">&#8592; '+T('aud_inapoi')+'</button>'+
    '<h3 class="aud-m0">'+_audCatDot(catId)+esc(_audCatName(catId))+'</h3>'+
  '</div>';

  // v12.58: banner „Printeaza fisa goala" in capul paginii
  h+=_fisaGoalBanner('genDotareBlankForm()');

  h+=(isEN?'<div class="pn"><div class="ph"><h3>Identification</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Date identificare</h3></div><div class="pb">')+
    '<div class="fr">'+
      '<div class="fg"><label>'+T('aud_data')+'</label><input type="date" id="f-dot-date" value="'+esc(r.date||'')+'"></div>'+
      '<div class="fg"><label>'+T('aud_auditor')+'</label><select id="f-dot-auditor"><option value="">—</option>'+_persOpts(r.auditor)+'</select></div>'+
    '</div>'+
  '</div></div>';

  // 0.40 M7a (N1) - cum se citeste un rand (vezi _saveDotareAudit)
  h+='<div class="ib inf aud-mb10"><span>'+(isEN?'Tick <strong>Missing</strong> when the item was checked and is not there: it counts as non-compliant. An item with no tick at all is not counted.'
    :'Bifati <strong>Lipseste</strong> cand elementul a fost verificat si nu exista: se numara neconform. Un element fara nicio bifa nu se numara.')+'</span></div>';
  // Table per section
  secList.forEach(sec=>{
    if(!_dotareData.sections[sec.id])_dotareData.sections[sec.id]={};
    var sd=_dotareData.sections[sec.id];
    h+='<div class="aud-scard"><div class="aud-shdr"><h4 class="aud-m0">'+esc(sec.name||sec.id)+'</h4></div>';
    h+='<div class="aud-sbody"><table class="aud-dot-tbl"><thead><tr><th class="aud-taleft">'+T('aud_echipament')+'</th>';
    cols.forEach(c=>{h+='<th>'+esc(c)+'</th>'});
    h+='</tr></thead><tbody>';
    dotItems.forEach((it,ii)=>{
      var key=ii;var txt=_audItemText(it,CFG.lang==='en');
      if(!sd[key])sd[key]={p:false,f:false,c:false,a:false,lipsa:false,obs:''};
      var d=sd[key];
      h+='<tr><td class="aud-taleft-fs12">'+esc(txt)+'</td>';
      ['p','f','c','a','lipsa'].forEach(fld=>{
        h+='<td><input type="checkbox" '+(d[fld]?'checked':'')+' onchange="_dotareData.sections['+_jsArg(sec.id)+']['+key+'].'+fld+'=this.checked"'+(fld==='lipsa'?' title="'+(isEN?'Checked and missing — counts as non-compliant':'Verificat si lipseste — se numara neconform')+'"':'')+'></td>';
      });
      h+='<td><input value="'+esc(d.obs||'')+'" onchange="_dotareData.sections['+_jsArg(sec.id)+']['+key+'].obs=this.value" class="aud-w80-p2-bd1_solid_varbrd-r3-fs11"></td></tr>';
    });
    h+='</tbody></table></div></div>';
  });

  // Observations
  h+='<div class="pn"><div class="ph"><h3>'+T('aud_observatii')+'</h3></div><div class="pb">'+
    '<textarea id="f-dot-obs" rows="3">'+esc(r.observations||'')+'</textarea>'+
  '</div></div>';

  h+='<div class="aud-dflex-g8-mt16-fwwrap">'+
    (isEN?'<button class="btn bp" onclick="_saveDotareAudit()">Save</button>':'<button class="btn bp" onclick="_saveDotareAudit()">Salveaza</button>')+
    (isEN?'<button class="btn bo" onclick="_backToList()">Cancel</button>':'<button class="btn bo" onclick="_backToList()">Anuleaza</button>')+
  '</div>';

  el.innerHTML=h;
}

async function _saveDotareAudit(){
  var v=s=>{var el=document.getElementById(s);return el?el.value:''};
  var date=v('f-dot-date');if(!date){alert(_M('Selectati data.'));return}
  var dotareCat=(CFG.ipc_categories||[]).find(c=>c.audit_type==='dotare_igiena');
  var catId=dotareCat?dotareCat.id:'';
  var dotItems=AUDIT_ITEMS.dotare_igiena||[];
  var cnt=dotareCount(_dotareData.sections,dotItems),totalEval=cnt.total,conform=cnt.conform;
  if(_audNeedAnswers(totalEval,_M('dotare la vreun punct de igiena')))return;
  var pct=totalEval>0?Math.round(conform/totalEval*1000)/10:0;
  var rec={year:yearOfDate(date,A.year),audit_type:catId,section:'',date:date,auditor:v('f-dot-auditor'),
    sections_data:JSON.parse(JSON.stringify(_dotareData.sections)),
    compliance_pct:pct,total_items:totalEval,conform_items:conform,
    observations:v('f-dot-obs').trim(),created_at:new Date().toISOString()};
  if(_dotareEditId)rec.id=_dotareEditId;
  if(rec.id&&!(await _editCheckConflict('audits',rec.id,{onReload:_backToList})))return;   // v13.98
  await pt('audits',rec);toastSaved();
  logActivity(CFG.lang==='en'?(_dotareEditId?'Edited':'Added')+' hygiene point equipment audit — '+pct+'%':(_dotareEditId?'Editat':'Adaugat')+' audit Dotare Puncte Igiena — '+pct+'%');
  _backToList();
}

// 0.40 M7a (N1, din CPIAAM 14.1, decizia 6 a userului) - conformitatea auditului de dotare, pura (testata). Un element intra in numitor
// cand are cel putin o bifa, „Lipseste” inclusiv; e conform doar cu toate patru (Prezent, Functional, Curat, Accesibil) si fara „Lipseste”.
// Un rand fara nicio bifa nu se numara (regula 0.12, „rand gol = lipsa”, nu mai exista). Auditurile salvate isi pastreaza `compliance_pct`.
function dotareCount(sections,dotItems){
  var total=0,conform=0;
  Object.keys(sections||{}).forEach(function(secId){
    var sd=sections[secId]||{};
    (dotItems||[]).forEach(function(it,ii){
      var d=sd[ii];if(!d)return;
      if(d.p||d.f||d.c||d.a||d.lipsa){total++;if(!d.lipsa&&d.p&&d.f&&d.c&&d.a)conform++}
    });
  });
  return {total:total,conform:conform};
}

// ═══════════════════════════════════════════════════════════════
// AGREGAT IPC (quarterly matrix)
// ═══════════════════════════════════════════════════════════════

async function _renderAgregatAudit(el,id){
  var isEN=CFG.lang==='en';
  var r=null;
  if(id){r=(await ga('audits')).find(x=>x.id===id);if(r)_editRemember('audits',r);if(r)_agregatData=JSON.parse(JSON.stringify(r))}
  if(!r)r={date:todayISO(),auditor:'',quarter:Math.ceil((new Date().getMonth()+1)/3),conclusions:''};
  var agregCat=(CFG.ipc_categories||[]).find(c=>c.audit_type==='agregat');
  var catId=agregCat?agregCat.id:'';

  // Get all audits for this year to auto-populate matrix
  var allAudits=(await ga('audits')).filter(a=>a.year===A.year&&a.audit_type!==catId);
  var auditCats=_getAuditCats().filter(c=>c.audit_type!=='agregat');
  var secList=CFG.sections||[];

  // Build matrix: section × auditCat → avg compliance
  if(!_agregatData.matrix)_agregatData.matrix={};
  if(!_agregatData.overrides)_agregatData.overrides={};
  if(!_agregatData.measures)_agregatData.measures=[];
  // v12.64: Feedback loop — status implementare masuri din T anterior (WHO IPC Component 6)
  if(!_agregatData.feedback)_agregatData.feedback={};

  var h='<div class="aud-dflex-aicenter-g10-mb16">'+
    '<button class="btn bo bsm" onclick="_backToList()">&#8592; '+T('aud_inapoi')+'</button>'+
    '<h3 class="aud-m0">'+_audCatDot(catId)+T('aud_agregat_titlu')+'</h3>'+
  '</div>';

  h+=(isEN?'<div class="pn"><div class="ph"><h3>Identification</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Date identificare</h3></div><div class="pb">')+
    '<div class="fr">'+
      '<div class="fg"><label>'+T('aud_data')+'</label><input type="date" id="f-agr-date" value="'+esc(r.date||'')+'"></div>'+
      '<div class="fg"><label>'+T('aud_auditor')+'</label><select id="f-agr-auditor"><option value="">—</option>'+_persOpts(r.auditor)+'</select></div>'+
      '<div class="fg"><label>'+T('aud_trimestru')+'</label><select id="f-agr-q">'+
        [1,2,3,4].map(q=>'<option value="'+q+'"'+(q===(r.quarter||1)?' selected':'')+(isEN?'>Q':'>T')+q+'</option>').join('')+
      '</select></div>'+
    '</div>'+
  '</div></div>';

  // Matrix table
  // v12.73: filtrare automata — in matrice apar doar tipurile de audit pentru care exista date in trimestru.
  // Daca nu exista audituri deloc, afisam un mesaj explicativ in loc de matrice goala cu 24 coloane.
  h+=(isEN?'<div class="pn"><div class="ph"><h3>Compliance Matrix: Wards × Audit Types</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Matrice Conformitate Sectii × Tipuri Audit</h3></div><div class="pb">');
  h+='<div class="ib inf aud-fs12-mb10"><span>'+
    (isEN?'<strong>'+ico('chart-column')+'Auto-calculated from existing audits:</strong> For each ward × audit type combination, compliance is taken automatically from the audits completed in the quarter. ':'<strong>'+ico('chart-column')+'Auto-calcul din auditurile existente:</strong> Pentru fiecare combinatie sectie × tip audit, conformitatea se ia automat din auditurile completate in trimestru. ')+
    (isEN?'Cells in <em>italics</em> are auto-calculated, cells in <strong>normal font</strong> are manual overrides. Leave blank if you do not want an override.':'Celulele in <em>italic</em> sunt auto-calculate, cele cu <strong>font normal</strong> sunt override-uri manuale. Lasa necompletat daca nu vrei override.')+
  '</span></div>';
  // Filtram doar categoriile cu audituri in trimestru (reduce matricea de la 24+ la cateva coloane relevante)
  var relevantCats=auditCats.filter(function(c){return allAudits.some(function(a){return a.audit_type===c.id})});
  if(allAudits.length===0){
    h+='<div class="es aud-p30-tacenter">'+
      (isEN?'<p class="aud-fs14-ctxtL">No completed audits in '+A.year+'. The matrix fills in automatically as you add audits (hand hygiene, cleaning, sterilisation, etc.).</p>':'<p class="aud-fs14-ctxtL">Nu exista audituri completate in '+A.year+'. Matricea se populeaza automat pe masura ce adaugi audituri (Igiena mainilor, Curatenie, Sterilizare, etc.).</p>')+
      (isEN?'<p class="aud-fs12-ctxtL-mt10">You can still save the aggregate audit with general observations / conclusions, or come back later once you have individual audits.</p>':'<p class="aud-fs12-ctxtL-mt10">Poti totusi salva auditul Agregat cu observatii / concluzii generale, sau revino mai tarziu dupa ce ai audituri punctuale.</p>')+
    '</div>';
  } else {
    var displayCats=relevantCats.length>0?relevantCats:auditCats;
    h+='<div class="aud-oxauto"><table class="dt aud-fs11" style="min-width:'+(300+displayCats.length*110)+'px">'+
      '<thead><tr><th class="aud-taleft-mw200-possticky-left0-bgneutr">'+T('aud_sectie')+'</th>';
    displayCats.forEach(function(c){
      h+='<th class="aud-agh" style="background:'+esc(c.color)+';color:'+palOnData(c.color)+'">'+esc(_audCatName(c.id))+'</th>';
    });
    h+='<th class="aud-mw80">'+T('aud_scor_mediu')+'</th></tr></thead><tbody>';

    secList.forEach(sec=>{
      if(!_agregatData.matrix[sec.id])_agregatData.matrix[sec.id]={};
      var rowVals=[];
      h+='<tr><td class="aud-taleft-b600-possticky-left0-bgcard-z">'+esc(sec.name||sec.id)+'</td>';
      displayCats.forEach(c=>{
        var oKey=sec.id+'_'+c.id;
        var autoVal=null;
        // Auto-calc: average compliance of audits for this section and this audit type
        var matching=allAudits.filter(a=>audPct(a)!==null&&a.audit_type===c.id&&(a.section===sec.id||(a.sections||[]).find(s=>s.id===sec.id)));
        if(matching.length>0)autoVal=Math.round(audAvg(matching));
        var hasOverride=_agregatData.overrides[oKey]!=null;
        var val=hasOverride?_agregatData.overrides[oKey]:autoVal;
        if(val!=null)rowVals.push(val);
        _agregatData.matrix[sec.id][c.id]=val;
        var bg=val!=null?(val>=80?'var(--c-ok-bg)':val>=60?'var(--c-warn-bg)':'var(--c-alarm-bg)'):'';
        // v12.73: stil diferit pentru auto vs override (italic = auto, normal = override manual)
        var fontStyle=hasOverride?'font-weight:700':(val!=null?'font-style:italic;color:var(--txtL)':'');
        var title=isEN?(hasOverride?'Manual override':(val!=null?'Auto-calculated from '+matching.length+' audit(s)':'No data — complete the corresponding audit')):(hasOverride?'Override manual':(val!=null?'Auto-calculat din '+matching.length+' audit(uri)':'Fara date — completeaza auditul respectiv'));
        h+='<td style="background:'+bg+'" title="'+title+'"><input type="number" min="0" max="100" value="'+(val!=null?val:'')+'" onchange="_agregatOverride('+_jsArg(sec.id)+','+_jsArg(c.id)+',this.value)" class="aud-agin" style="'+fontStyle+'"></td>';
      });
      var avg=rowVals.length>0?Math.round(rowVals.reduce((s,v)=>s+v,0)/rowVals.length):null;
      var avgClr=avg!=null?(avg>=80?'var(--c-ok)':avg>=60?'var(--c-warn-ink)':'var(--c-alarm)'):'var(--txtL)';
      h+='<td style="font-weight:700;color:'+avgClr+'">'+(avg!=null?avg+'%':'—')+'</td></tr>';
    });
    h+='</tbody></table></div>';
  } // end else (allAudits.length > 0)
  h+='</div></div>'; // close .pb and .pn for matrix section

  // v12.64: Feedback loop — Status implementare masuri T anterior
  h+=(isEN?'<div class="pn"><div class="ph"><h3>'+ico('notebook-pen')+'Implementation status of previous-quarter actions</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>'+ico('notebook-pen')+'Status implementare masuri T anterior</h3></div><div class="pb">')+
    (isEN?'<div class="ib inf aud-fs11-mb10">For each ward, record the actions set in the previous quarter and their implementation status. Helps track IPC feedback (WHO Core Component 6 — monitoring, audit & feedback). Leave the row blank for wards without actions.</div>':'<div class="ib inf aud-fs11-mb10">Pentru fiecare sectie, noteaza ce masuri au fost stabilite in trimestrul anterior si statusul implementarii. Ajuta la urmarirea feedback-ului IPC (WHO Core Component 6 — monitoring, audit & feedback). Sectiuni fara masuri lasa randul gol.</div>')+
    '<div class="aud-oxauto"><table class="dt aud-fs11-m0">'+
    (isEN?'<thead><tr><th class="aud-taleft">Ward</th><th>Actions set in the previous quarter</th><th>Status</th><th>Reason (if partial/not impl.)</th></tr></thead><tbody>':'<thead><tr><th class="aud-taleft">Sectia</th><th>Actiuni stabilite T anterior</th><th>Status</th><th>Motiv (daca partial/ne-impl.)</th></tr></thead><tbody>');
  secList.forEach(function(sec){
    if(!_agregatData.feedback[sec.id])_agregatData.feedback[sec.id]={action:'',status:'',reason:''};
    var fb=_agregatData.feedback[sec.id];
    h+='<tr>'+
      '<td class="aud-taleft-b600-wsnowrap">'+esc(sec.name||sec.id)+'</td>'+
      '<td><input value="'+esc(fb.action||'')+'" onchange="_agregatData.feedback['+_jsArg(sec.id)+(isEN?'].action=this.value" placeholder="E.g. hand hygiene retraining, dispenser repair" class="aud-w100p-p3_5-bd1_solid_varbrd-r3-fs11"></td>':'].action=this.value" placeholder="Ex: re-instruire igiena maini, reparatie dozator" class="aud-w100p-p3_5-bd1_solid_varbrd-r3-fs11"></td>')+
      '<td><select onchange="_agregatData.feedback['+_jsArg(sec.id)+'].status=this.value" class="aud-p3_5-bd1_solid_varbrd-r3-fs11-mw130">'+
        '<option value="">—</option>'+
        '<option value="implemented"'+(fb.status==='implemented'?' selected':'')+(isEN?'>Implemented</option>':'>Implementat</option>')+
        '<option value="partial"'+(fb.status==='partial'?' selected':'')+'>Partial</option>'+
        '<option value="not_implemented"'+(fb.status==='not_implemented'?' selected':'')+(isEN?'>Not implemented</option>':'>Ne-implementat</option>')+
        '<option value="na"'+(fb.status==='na'?' selected':'')+'>N/A</option>'+
      '</select></td>'+
      '<td><input value="'+esc(fb.reason||'')+'" onchange="_agregatData.feedback['+_jsArg(sec.id)+'].reason=this.value" placeholder="Opt." class="aud-w100p-p3_5-bd1_solid_varbrd-r3-fs11"></td>'+
    '</tr>';
  });
  h+='</tbody></table></div>'+
    (isEN?'<div class="aud-fs11-ctxtL-mt8-fstitalic">Tip: for the next quarter, look for wards with a repeated "Not implemented" status → an organisational blockage that needs escalation to the hospital manager.</div>':'<div class="aud-fs11-ctxtL-mt8-fstitalic">Tip: pentru urmatorul trimestru, vezi sectiunile cu status „Ne-implementat" repetat → blocaj organizational ce necesita escalare la Manager.</div>')+
  '</div></div>';

  // Conclusions
  h+='<div class="pn"><div class="ph"><h3>'+T('aud_concluzii')+'</h3></div><div class="pb">'+
    '<textarea id="f-agr-conclusions" rows="3">'+esc(r.conclusions||'')+'</textarea>'+
  '</div></div>';

  h+='<div class="aud-dflex-g8-mt16-fwwrap">'+
    (isEN?'<button class="btn bp" onclick="_saveAgregatAudit()">Save</button>':'<button class="btn bp" onclick="_saveAgregatAudit()">Salveaza</button>')+
    (isEN?'<button class="btn bo" onclick="_backToList()">Cancel</button>':'<button class="btn bo" onclick="_backToList()">Anuleaza</button>')+
  '</div>';

  el.innerHTML=h;
}

function _agregatOverride(secId,catId,val){
  var oKey=secId+'_'+catId;
  if(val===''||isNaN(parseInt(val))){delete _agregatData.overrides[oKey]}
  else{_agregatData.overrides[oKey]=parseInt(val)}
}

async function _saveAgregatAudit(){
  var v=s=>{var el=document.getElementById(s);return el?el.value:''};
  var date=v('f-agr-date');if(!date){alert(_M('Selectati data.'));return}
  var agregCat=(CFG.ipc_categories||[]).find(c=>c.audit_type==='agregat');
  var catId=agregCat?agregCat.id:'';
  // Calc overall compliance from matrix
  var vals=[];
  Object.keys(_agregatData.matrix||{}).forEach(secId=>{
    var row=_agregatData.matrix[secId];
    Object.keys(row).forEach(cId=>{if(row[cId]!=null)vals.push(row[cId])});
  });
  // Matricea agregatului se completeaza din auditurile deja facute pe trimestru. Goala inseamna
  // ca nu exista pe ce calcula, iar un 0% salvat aici ar arata la fel cu un trimestru dezastruos.
  if(!vals.length){
    alert(_M('Matricea este goala — nu exista audituri pe trimestrul si sectiile selectate. Fa intai auditurile pe categorii, apoi revino la agregat; altfel s-ar salva 0% conformitate pe date inexistente.'));
    return;
  }
  var pct=vals.length>0?Math.round(vals.reduce((s,v)=>s+v,0)/vals.length):0;
  var rec={year:yearOfDate(date,A.year),audit_type:catId,date:date,auditor:v('f-agr-auditor'),
    quarter:parseInt(v('f-agr-q'))||1,
    matrix:JSON.parse(JSON.stringify(_agregatData.matrix||{})),
    overrides:JSON.parse(JSON.stringify(_agregatData.overrides||{})),
    measures:JSON.parse(JSON.stringify(_agregatData.measures||[])),
    feedback:JSON.parse(JSON.stringify(_agregatData.feedback||{})),
    conclusions:v('f-agr-conclusions').trim(),
    compliance_pct:pct,total_items:vals.length,conform_items:vals.filter(v=>v>=80).length,
    created_at:new Date().toISOString()};
  if(_agregatEditId)rec.id=_agregatEditId;
  if(rec.id&&!(await _editCheckConflict('audits',rec.id,{onReload:_backToList})))return;   // v13.98
  await pt('audits',rec);toastSaved();
  logActivity(CFG.lang==='en'?(_agregatEditId?'Edited':'Added')+' aggregate IPC audit Q'+rec.quarter+' — '+pct+'%':(_agregatEditId?'Editat':'Adaugat')+' audit Agregat IPC T'+rec.quarter+' — '+pct+'%');
  _backToList();
}

// ═══════════════════════════════════════════════════════════════
// CUSTOM AUDIT
// ═══════════════════════════════════════════════════════════════
var _customCatId='';

async function _renderCustomAudit(el,id){
  var isEN=CFG.lang==='en';
  var r=null;
  if(id){r=(await ga('audits')).find(x=>x.id===id);if(r)_editRemember('audits',r);if(r&&!_customItems.length)_customItems=JSON.parse(JSON.stringify(r.items||[]))}
  if(!r)r={date:todayISO(),auditor:'',section:'',observations:'',recommendations:''};
  r=_audApplyDraft(r,_customDraft);_customDraft=null;

  var h='<div class="aud-dflex-aicenter-g10-mb16">'+
    '<button class="btn bo bsm" onclick="_backToList()">&#8592; '+T('aud_inapoi')+'</button>'+
    '<h3 class="aud-m0-cneutral">'+T('aud_custom')+'</h3>'+
  '</div>';

  // v12.58: banner „Printeaza fisa goala" in capul paginii
  h+=_fisaGoalBanner('genCustomBlankForm()');

  h+=(isEN?'<div class="pn"><div class="ph"><h3>Identification</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Date identificare</h3></div><div class="pb">')+
    '<div class="fr">'+
      '<div class="fg"><label>'+T('aud_data')+'</label><input type="date" id="f-cust-date" value="'+esc(r.date||'')+'"></div>'+
      '<div class="fg"><label>'+T('aud_sectie')+'</label><select id="f-cust-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div>'+
      '<div class="fg"><label>'+T('aud_auditor')+'</label><select id="f-cust-auditor"><option value="">—</option>'+_persOpts(r.auditor)+'</select></div>'+
    '</div>'+
  '</div></div>';

  // Items
  h+='<div class="pn"><div class="ph"><h3>Checklist</h3><button class="btn bo bsm" onclick="_customAddItem()">'+T('aud_adauga_item')+'</button></div><div class="pb">';
  _customItems.forEach((it,i)=>{
    h+='<div class="aud-gen-item">'+
      '<div class="aud-gen-nr">'+(i+1)+'</div>'+
      '<div class="aud-gen-text"><input value="'+esc(it.text_ro||'')+'" onchange="_customItems['+i+(isEN?'].text_ro=this.value" placeholder="Item checked" class="aud-w100p-p4-bd1_solid_varbrd-r4-fs12"></div>':'].text_ro=this.value" placeholder="Element verificat" class="aud-w100p-p4-bd1_solid_varbrd-r4-fs12"></div>')+
      '<div class="aud-gen-btns">'+
        '<span class="aud-gen-btn'+(it.result==='C'?' c-on':'')+'" onclick="_customSetResult('+i+',\'C\')">C</span>'+
        '<span class="aud-gen-btn'+(it.result==='NC'?' nc-on':'')+'" onclick="_customSetResult('+i+',\'NC\')">NC</span>'+
        '<span class="aud-gen-btn'+(it.result==='NA'?' na-on':'')+'" onclick="_customSetResult('+i+',\'NA\')">N/A</span>'+
      '</div>'+
      '<div class="aud-w100"><input value="'+esc(it.note||'')+'" onchange="_customItems['+i+'].note=this.value" placeholder="'+T('aud_nota')+'" class="aud-w100p-p3-bd1_solid_varbrd-r4-fs11"></div>'+
      '<button class="aud-bgnone-bdnone-curpointer-fs16-ctxtL" onclick="_customRemItem('+i+')">&#215;</button>'+
    '</div>';
  });
  h+='</div></div>';

  // Observations
  h+='<div class="pn"><div class="ph"><h3>'+T('aud_observatii')+'</h3></div><div class="pb">'+
    '<div class="fr"><div class="fg"><label>'+T('aud_observatii')+'</label><textarea id="f-cust-obs" rows="2">'+esc(r.observations||'')+'</textarea></div>'+
    '<div class="fg"><label>'+T('aud_recomandari')+'</label><textarea id="f-cust-rec" rows="2">'+esc(r.recommendations||'')+'</textarea></div></div>'+
  '</div></div>';

  h+='<div class="aud-dflex-g8-mt16-fwwrap">'+
    (isEN?'<button class="btn bp" onclick="_saveCustomAudit()">Save</button>':'<button class="btn bp" onclick="_saveCustomAudit()">Salveaza</button>')+
    (isEN?'<button class="btn bo" onclick="_backToList()">Cancel</button>':'<button class="btn bo" onclick="_backToList()">Anuleaza</button>')+
  '</div>';

  el.innerHTML=h;
}

function _customAddItem(){_customDraft=_audGrabDraft(_CUST_FIELDS);_customItems.push({id:genId('ci'),text_ro:'',text_en:'',ref:'',result:'',note:''});render()}
function _customRemItem(i){_customDraft=_audGrabDraft(_CUST_FIELDS);_customItems.splice(i,1);render()}
function _customSetResult(i,val){_customDraft=_audGrabDraft(_CUST_FIELDS);if(_customItems[i].result===val)_customItems[i].result='';else _customItems[i].result=val;render()}

async function _saveCustomAudit(){
  var v=s=>{var el=document.getElementById(s);return el?el.value:''};
  var date=v('f-cust-date');if(!date){alert(_M('Selectati data.'));return}
  var sec=v('f-cust-sec');
  var items=_customItems.filter(it=>it.text_ro);
  var totalEval=0,conform=0;
  items.forEach(it=>{if(it.result==='C'||it.result==='NC'){totalEval++;if(it.result==='C')conform++}});
  if(_audNeedAnswers(totalEval,_M('intrebare')))return;
  var pct=totalEval>0?Math.round(conform/totalEval*1000)/10:0;
  var rec={year:yearOfDate(date,A.year),audit_type:_customCatId,section:sec,date:date,auditor:v('f-cust-auditor'),
    items:JSON.parse(JSON.stringify(items)),
    compliance_pct:pct,total_items:totalEval,conform_items:conform,
    observations:v('f-cust-obs').trim(),recommendations:v('f-cust-rec').trim(),
    created_at:new Date().toISOString()};
  if(_customEditId)rec.id=_customEditId;
  if(rec.id&&!(await _editCheckConflict('audits',rec.id,{onReload:_backToList})))return;   // v13.98
  await pt('audits',rec);toastSaved();
  logActivity(CFG.lang==='en'?(_customEditId?'Edited':'Added')+' custom audit — '+pct+'%':(_customEditId?'Editat':'Adaugat')+' audit custom — '+pct+'%');
  _backToList();
}

// ═══════════════════════════════════════════════════════════════
// WORD EXPORT — Completed audit
// ═══════════════════════════════════════════════════════════════

async function _genAuditWord(id){
  var r=(await ga('audits')).find(x=>x.id===id);if(!r)return;
  var at=_audCatAuditType(r.audit_type);
  if(at==='igm')return genAuditWordIgm(r);
  if(at==='agregat')return genAuditWordAgregat(r);
  return genAuditWordGeneric(r);
}

async function genAuditWordIgm(r){
  var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the hand hygiene audit report...':'Se genereaza raport Audit Igiena Mainilor...');
  try{
    var {Table,WidthType}=docx;
    var secs=r.sections||[];
    // Global stats
    var da=0,nu=0,tot=0,fr=0,sp=0,man=0,secSc=[],mD={};
    WHO_MOM.forEach(m=>{mD[m.id]={da:0,nu:0,tot:0,fr:0,sp:0,man:0}});
    secs.forEach(sec=>{
      var sc=_igmCalcScore(sec);secSc.push({name:sec.name,da:sc.da,nu:sc.nu,tot:sc.tot,pct:sc.pct});
      da+=sc.da;nu+=sc.nu;tot+=sc.tot;fr+=sc.fr;sp+=sc.sp;man+=sc.man;
      sec.calups.forEach(c=>{WHO_MOM.forEach(m=>{
        var o=c[m.id];if(!o)return;
        if(o.val==='DA'){mD[m.id].da++;mD[m.id].tot++;mD[m.id].fr+=(o.met==='FR'?1:0);mD[m.id].sp+=(o.met==='SP'?1:0)}
        else if(o.val==='NU'){mD[m.id].nu++;mD[m.id].tot++;mD[m.id].man+=(o.man?1:0)}
      })});
    });
    var pct=tot>0?Math.round(da/tot*100):0;
    var tW=[3000,1500,1500,1500,1500,2000];

    // Results table
    var resRows=[wTblHead(isEN?['Indicator','Value']:['Indicator','Valoare'],tW.slice(0,2))];
    resRows.push(wTblRow([(isEN?'Total opportunities':'Total oportunitati'),tot],tW.slice(0,2)));
    resRows.push(wTblRow([(isEN?'Compliant (YES)':'Conforme (DA)'),da],tW.slice(0,2),true));
    resRows.push(wTblRow([(isEN?'Non-compliant (NO)':'Neconforme (NU)'),nu],tW.slice(0,2)));
    resRows.push(wTblRow([(isEN?'Compliance rate':'Rata conformitate'),pct+'%'],tW.slice(0,2),true));
    resRows.push(wTblRow([(isEN?'HR method (ABHR handrub)':'Metoda FR (frecare SHA)'),fr+' ('+(da>0?Math.round(fr/da*100):0)+'%)'],tW.slice(0,2)));
    resRows.push(wTblRow([(isEN?'HW method (hand washing)':'Metoda SP (spalare)'),sp+' ('+(da>0?Math.round(sp/da*100):0)+'%)'],tW.slice(0,2),true));
    resRows.push(wTblRow([(isEN?'NO with gloves':'NU cu manusi'),man+' ('+(nu>0?Math.round(man/nu*100):0)+'%)'],tW.slice(0,2)));

    // Sections table
    var secRows=[wTblHead(isEN?['Ward','YES','NO','Total','Rate (%)']:['Sectie','DA','NU','Total','Rata (%)'],tW.slice(0,5))];
    secSc.forEach((s,i)=>{secRows.push(wTblRow([s.name,s.da,s.nu,s.tot,s.pct!=null?s.pct+'%':'—'],tW.slice(0,5),i%2===1))});

    // Moments table
    var momRows=[wTblHead(isEN?['WHO Moment','YES','HR','HW','NO','Gloves','Total','Rate (%)']:['Moment WHO','DA','FR','SP','NU','Manusi','Total','Rata (%)'],tW.concat([1000,1000]))];
    WHO_MOM.forEach((m,i)=>{
      var md=mD[m.id];var mp=md.tot>0?Math.round(md.da/md.tot*100):null;
      momRows.push(wTblRow(['M'+m.n+' — '+_momLabel(m),md.da,md.fr,md.sp,md.nu,md.man,md.tot,mp!=null?mp+'%':'—'],tW.concat([1000,1000]),i%2===1));
    });

    // Non-conformities
    var ncP=[];
    WHO_MOM.forEach(m=>{var md=mD[m.id];if(md.nu>0){
      var np=md.tot>0?Math.round(md.nu/md.tot*100):0;
      ncP.push(wP(isEN?'Moment '+m.n+' — '+_momLabel(m)+': '+md.nu+' non-compliant of '+md.tot+' ('+np+'%)':'Momentul '+m.n+' — '+_momLabel(m)+': '+md.nu+' neconforme din '+md.tot+' ('+np+'%)',{bold:true}));
      ncP.push(wP((isEN?'Corrective action: ':'Masura corectiva: ')+_nccLabel(m.id)));ncP.push(wSp(40));
    }});
    if(!ncP.length)ncP.push(wP(isEN?'No non-compliances were identified.':'Nu au fost identificate neconformitati.'));

    var children=[
      ...wCover(isEN?'HAND HYGIENE AUDIT REPORT\nWHO 5 Moments':'RAPORT AUDIT IGIENA MAINILOR\nWHO 5 Momente',CFG.hospital_name+' — '+fmtDate(r.date),WC.navy),
      wH1(isEN?'GENERAL INFORMATION':'DATE GENERALE'),
      wP((isEN?'Audit date: ':'Data auditului: ')+fmtDate(r.date)),
      wP('Auditor: '+_persName(r.auditor)),
      wP(isEN?'Audit type: '+({planif:T('aud_planificat'),inopinat:T('aud_inopinat'),tematic:T('aud_tematic')}[r.audit_subtype||'planif']||r.audit_subtype):'Tip audit: '+(r.audit_subtype||'planificat')),
      wP((isEN?'Session duration: ':'Durata sesiune: ')+(r.duration||60)+' min'),
      wP(isEN?'References: '+cpv('regulations.mainOrder')+', WHO Hand Hygiene 5 Moments, ECDC, '+cpv('authorities.accreditation'):'Referinte: '+_roTerm('regulations.mainOrder','OMS 1101/2016','Ord. MS 1101/2016')+', WHO Hand Hygiene 5 Moments, ECDC, '+cpv('authorities.accreditation')),
      wSp(100),
      wH1(isEN?'1. OVERALL RESULTS':'1. REZULTATE GLOBALE'),
      new Table({rows:resRows,width:{size:11000,type:WidthType.DXA}}),
      ...bmRefParas('audituri','hand_hygiene_target',isEN),   // 0.35 (B5) - tinta aplicatiei, doar in editia cu methods.bmRefLines
      wSp(100),
      wH1(isEN?'2. SCORES BY WARD':'2. SCORURI PE SECTII'),
      new Table({rows:secRows,width:{size:11000,type:WidthType.DXA}}),
      wSp(100),
      wH1(isEN?'3. COMPLIANCE BY WHO MOMENT':'3. CONFORMITATE PE MOMENTE WHO'),
      new Table({rows:momRows,width:{size:11000,type:WidthType.DXA}}),
      wSp(100),
      wH1(isEN?'4. NON-COMPLIANCES AND CORRECTIVE ACTIONS':'4. NECONFORMITATI SI MASURI CORECTIVE'),
      ...ncP,
      ...wSigBlock()
    ];
    var doc=makeDoc(children,isEN?'Hand Hygiene Audit':'Audit Igiena Mainilor','AuditIgm_'+r.date);
    await saveDocx(doc,(isEN?'Hand_Hygiene_Audit_':'Audit_Igiena_Mainilor_')+r.date+'.docx');
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}

// ── IGM Filtered Report Dialog & Generator ──
function _showIgmReportDialog(){
  var isEN=CFG.lang==='en';
  var secOps='<option value="">'+(isEN?'All sections':'Toate sectiile')+'</option>'+secOptsGrouped('');
  var catOps='<option value="">'+(isEN?'All categories':'Toate categoriile')+'</option>'+(CFG.audit_prof_categories||[]).map(function(c){return '<option value="'+esc(c)+'">'+esc(c)+'</option>'}).join('');
  var momOps='<option value="">'+(isEN?'All moments':'Toate momentele')+'</option>'+WHO_MOM.map(function(m){return '<option value="'+m.id+'">'+m.id.toUpperCase()+' — '+(isEN?m.label_en:m.label_ro)+'</option>'}).join('');
  var today=todayISO();
  var jan1=A.year+'-01-01';
  openM(isEN?'Hand Hygiene Compliance Report':'Raport Complianta Igiena Mainilor',
    '<div class="fr"><div class="fg"><label>'+(isEN?'From':'De la')+'</label><input type="date" id="igm-rpt-from" value="'+jan1+'"></div>'+
    '<div class="fg"><label>'+(isEN?'To':'Pana la')+'</label><input type="date" id="igm-rpt-to" value="'+today+'"></div></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Section':'Sectia')+'</label><select id="igm-rpt-sec">'+secOps+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Professional category':'Categorie profesionala')+'</label><select id="igm-rpt-cat">'+catOps+'</select></div></div>'+
    '<div class="fg"><label>'+(isEN?'WHO Moment':'Moment OMS')+'</label><select id="igm-rpt-mom">'+momOps+'</select></div>',
    '<button class="btn bo" onclick="closeM()">'+(isEN?'Cancel':'Anuleaza')+'</button>'+
    '<button class="btn bp" onclick="genIgmFilteredReport()">'+(isEN?'Download report (Word)':'Descarca raportul (Word)')+'</button>');
}

async function genIgmFilteredReport(){
  closeM();showGen(CFG.lang==='en'?'Generating the compliance report...':'Se genereaza raport complianta...');
  try{
    var isEN=CFG.lang==='en';
    var mc=document;
    var dateFrom=mc.getElementById('igm-rpt-from')?mc.getElementById('igm-rpt-from').value:'';
    var dateTo=mc.getElementById('igm-rpt-to')?mc.getElementById('igm-rpt-to').value:'';
    var secFilter=mc.getElementById('igm-rpt-sec')?mc.getElementById('igm-rpt-sec').value:'';
    var catFilter=mc.getElementById('igm-rpt-cat')?mc.getElementById('igm-rpt-cat').value:'';
    var momFilter=mc.getElementById('igm-rpt-mom')?mc.getElementById('igm-rpt-mom').value:'';

    // Find IGM audit type IDs
    var igmCats=_getAuditCats().filter(function(c){return c.audit_type==='igm'});
    var igmIds=igmCats.map(function(c){return c.id});

    // Get all IGM audits
    var allAud=(await ga('audits')).filter(function(r){
      if(!igmIds.includes(r.audit_type))return false;
      if(dateFrom&&r.date<dateFrom)return false;
      if(dateTo&&r.date>dateTo)return false;
      return true;
    });

    // Aggregate data from all calups across all audits
    var totals={da:0,nu:0,tot:0,fr:0,sp:0,man:0};
    var perMoment={};WHO_MOM.forEach(function(m){perMoment[m.id]={da:0,nu:0,tot:0}});
    var perCat={};
    var perSec={};

    allAud.forEach(function(aud){
      var sections=aud.sections||[];
      sections.forEach(function(sec){
        if(secFilter&&sec.id!==secFilter)return;
        var secName=sec.name||rSec(sec.id);
        if(!perSec[secName])perSec[secName]={da:0,nu:0,tot:0};
        (sec.calups||[]).forEach(function(cal){
          if(catFilter&&cal.cat!==catFilter)return;
          if(!perCat[cal.cat||'?'])perCat[cal.cat||'?']={da:0,nu:0,tot:0,fr:0,sp:0};
          WHO_MOM.forEach(function(m){
            if(momFilter&&m.id!==momFilter)return;
            var obs=cal[m.id];if(!obs||!obs.val)return;
            var isDA=obs.val==='DA';
            totals.tot++;totals.da+=isDA?1:0;totals.nu+=isDA?0:1;
            if(isDA&&obs.met==='FR')totals.fr++;
            if(isDA&&obs.met==='SP')totals.sp++;
            if(!isDA&&obs.man)totals.man++;
            perMoment[m.id].tot++;perMoment[m.id].da+=isDA?1:0;perMoment[m.id].nu+=isDA?0:1;
            perCat[cal.cat||'?'].tot++;perCat[cal.cat||'?'].da+=isDA?1:0;perCat[cal.cat||'?'].nu+=isDA?0:1;
            if(isDA&&obs.met==='FR')perCat[cal.cat||'?'].fr++;
            if(isDA&&obs.met==='SP')perCat[cal.cat||'?'].sp++;
            perSec[secName].tot++;perSec[secName].da+=isDA?1:0;perSec[secName].nu+=isDA?0:1;
          });
        });
      });
    });

    if(totals.tot===0){hideGen();alert(isEN?'No data found with selected filters.':'Nu s-au gasit date cu filtrele selectate.');return}

    var pct=totals.tot>0?Math.round(totals.da/totals.tot*1000)/10:0;
    var pctColor=pct>=80?palDoc('ok'):pct>=60?palDoc('warn-ink'):palDoc('alarm');

    // Build Word document
    var {Document,Paragraph,Table,TableRow,TableCell,WidthType,TextRun,AlignmentType,HeadingLevel,BorderStyle}=docx;
    var filterDesc=(dateFrom||dateTo?((isEN?'Period: ':'Perioada: ')+(dateFrom||'...')+' — '+(dateTo||'...')):(isEN?'Year ':'Anul ')+A.year)+
      (secFilter?(isEN?' | Ward: ':' | Sectia: ')+rSec(secFilter):'')+
      (catFilter?(isEN?' | Category: ':' | Categorie: ')+catFilter:'')+
      (momFilter?' | Moment: '+momFilter.toUpperCase():'');

    var children=[
      ...wCover(isEN?'Compliance Report\nHand Hygiene — WHO 5 Moments':'Raport Complianta\nIgiena Mainilor — OMS 5 Momente',CFG.hospital_name+(CFG.hospital_short?' ('+CFG.hospital_short+')':''),palDoc('neutral')),
      new Paragraph({text:filterDesc,spacing:{before:200,after:200},style:'Normal'}),
      // Summary table
      // v13.94 (G-26) - wTblHead/wTblRow intorc TableRow (obiect neiterabil): imprastiate direct in
      // `children`, generarea arunca TypeError si butonul dadea mereu „Nu am putut genera". Randurile
      // intra intr-un Table, ca in genAuditWordIgm.
      new Paragraph({text:isEN?'Overall Results':'Rezultate Generale',heading:HeadingLevel.HEADING_2,spacing:{before:300,after:100}}),
      new Table({width:{size:10000,type:WidthType.DXA},rows:[
        wTblHead(isEN?['Indicator','Value']:['Indicator','Valoare'],[5000,5000]),
        wTblRow([(isEN?'Total opportunities observed':'Total oportunitati observate'),String(totals.tot)],[5000,5000]),
        wTblRow([(isEN?'Compliant (YES)':'Conforme (DA)'),String(totals.da)],[5000,5000],true),
        wTblRow([(isEN?'Non-compliant (NO)':'Neconforme (NU)'),String(totals.nu)],[5000,5000]),
        wTblRow([(isEN?'COMPLIANCE':'COMPLIANTA'),fnr(pct,1)+'%'],[5000,5000],true),
        wTblRow([(isEN?'HR method (ABHR handrub)':'Metoda FR (frecare SHA)'),String(totals.fr)],[5000,5000]),
        wTblRow([(isEN?'HW method (hand washing)':'Metoda SP (spalare)'),String(totals.sp)],[5000,5000],true),
        wTblRow([(isEN?'Gloves used (at NO)':'Manusi utilizate (la NU)'),String(totals.man)],[5000,5000])]}),
      ...bmRefParas('audituri','hand_hygiene_target',isEN),   // 0.35 (B5)
      // Per moment
      new Paragraph({text:isEN?'Compliance by WHO Moment':'Complianta per Moment OMS',heading:HeadingLevel.HEADING_2,spacing:{before:400,after:100}}),
      new Table({width:{size:10000,type:WidthType.DXA},rows:[wTblHead(isEN?['Moment','Opportunities','Compliant','%']:['Moment','Oportunitati','Conforme','%'],[3000,2500,2500,2000])].concat(WHO_MOM.map(function(m,i){
        var d=perMoment[m.id]||{tot:0,da:0};var p=d.tot>0?Math.round(d.da/d.tot*1000)/10:null;
        return wTblRow([m.id.toUpperCase()+' — '+(isEN?m.label_en:m.label_ro),String(d.tot),String(d.da),p===null?'—':fnr(p,1)+'%'],[3000,2500,2500,2000],i%2===1);
      }))})
    ];
    // Per professional category
    var catKeys=Object.keys(perCat).sort();
    if(catKeys.length>0){
      children.push(new Paragraph({text:isEN?'Compliance by Professional Category':'Complianta per Categorie Profesionala',heading:HeadingLevel.HEADING_2,spacing:{before:400,after:100}}));
      children.push(new Table({width:{size:10000,type:WidthType.DXA},rows:[wTblHead(isEN?['Category','Opportunities','Compliant','%','HR','HW']:['Categorie','Oportunitati','Conforme','%','FR','SP'],[2500,1500,1500,1500,1500,1500])].concat(catKeys.map(function(k,i){
        var d=perCat[k];var p=d.tot>0?Math.round(d.da/d.tot*1000)/10:null;
        return wTblRow([k,String(d.tot),String(d.da),p===null?'—':fnr(p,1)+'%',String(d.fr||0),String(d.sp||0)],[2500,1500,1500,1500,1500,1500],i%2===1);
      }))}));
    }
    // Per section
    var secKeys=Object.keys(perSec).sort();
    if(secKeys.length>0){
      children.push(new Paragraph({text:isEN?'Compliance by Ward':'Complianta per Sectie',heading:HeadingLevel.HEADING_2,spacing:{before:400,after:100}}));
      children.push(new Table({width:{size:10000,type:WidthType.DXA},rows:[wTblHead(isEN?['Ward','Opportunities','Compliant','%']:['Sectie','Oportunitati','Conforme','%'],[4000,2000,2000,2000])].concat(secKeys.map(function(k,i){
        var d=perSec[k];var p=d.tot>0?Math.round(d.da/d.tot*1000)/10:null;
        return wTblRow([k,String(d.tot),String(d.da),p===null?'—':fnr(p,1)+'%'],[4000,2000,2000,2000],i%2===1);
      }))}));
    }
    children.push(new Paragraph({text:'',spacing:{before:200}}));
    children.push(new Paragraph({text:(isEN?'Number of audits included: ':'Numar audituri incluse: ')+allAud.length,spacing:{before:100}}));
    children.push(...wSigBlock());

    var doc=makeDoc(children,isEN?'Hand Hygiene Compliance Report':'Raport Complianta Igiena Mainilor','RaportIGM');
    await saveDocx(doc,(isEN?'Hand_Hygiene_Compliance_':'Raport_Complianta_IGM_')+A.year+'.docx');
  }catch(e){errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}

async function genAuditWordGeneric(r){
  var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the audit report...':'Se genereaza raport Audit...');
  try{
    var {Table,WidthType}=docx;
    var catName=_audCatName(r.audit_type);
    var items=(r.items||[]).slice();
    // v13.96 (G-26c) - auditul FO salveaza `rows` (prescriptii x indicatori), Dotare `sections_data`
    // (sectie x punct x criterii); niciunul nu are `items`, deci exportul Word iesea cu tabelul gol.
    if(!items.length&&Array.isArray(r.rows)&&typeof FO_IND!=='undefined'){
      r.rows.forEach(function(row,ri){FO_IND.forEach(function(ind){var v=row[ind.id];if(!v)return;
        var lbl=(row.fo?((isEN?'Chart ':'FO ')+row.fo):((isEN?'Prescription ':'Prescriptia ')+(ri+1)))+(row.atb?' — '+(isEN?atbLabel(row.atc,row.atb):row.atb):'')+' · '+_foIndLabel(ind);   // 0.39 T7 - in engleza DCI-ul (regula 0.15); romana: numele salvat
        items.push({text_ro:lbl,text_en:lbl,ref:'',result:v,note:row.note||''})})});
    }
    if(!items.length&&r.sections_data&&typeof r.sections_data==='object'){
      var dotItems=(typeof AUDIT_ITEMS!=='undefined'&&AUDIT_ITEMS.dotare_igiena)||[];
      Object.keys(r.sections_data).forEach(function(secId){var sd=r.sections_data[secId]||{};Object.keys(sd).forEach(function(k){
        var d=sd[k];if(!d||!(d.p||d.f||d.c||d.a||d.lipsa||d.obs))return;var it=dotItems[+k]||{};   // 0.40 M7a (N1) - „Lipseste” = NC
        var txt=it.text_ro||it.ro||it.text||((isEN?'Item ':'Punct ')+(+k+1)),txtEn=it.text_en||it.en||txt;
        items.push({text_ro:rSec(secId)+' · '+txt,text_en:rSec(secId)+' · '+txtEn,ref:'',result:(!d.lipsa&&d.p&&d.f&&d.c&&d.a)?'C':'NC',
          note:(d.lipsa?(isEN?'missing':'lipseste'):(isEN?[d.p?'present':'',d.f?'functional':'',d.c?'clean':'',d.a?'accessible':'']:[d.p?'prezent':'',d.f?'functional':'',d.c?'curat':'',d.a?'accesibil':'']).filter(Boolean).join(', '))+(d.obs?' — '+d.obs:'')})})});
    }
    var tW=[500,4000,1200,800,800,800,2000];
    var headCells=[T('aud_nr_crt'),T('aud_element'),T('aud_referinta'),'C','NC','N/A',T('aud_nota')],_p=audPct(r);
    var rows=[wTblHead(headCells,tW)];
    items.forEach((it,i)=>{
      var txt=_audItemText(it,CFG.lang==='en');
      rows.push(wTblRow([i+1,txt,_audRef(it.ref),it.result==='C'?(isEN?'YES':'DA'):'',it.result==='NC'?(isEN?'YES':'DA'):'',it.result==='NA'?(isEN?'YES':'DA'):'',it.note||''],tW,i%2===1,it.result==='NC'));
    });
    var children=[
      ...wCover((isEN?'AUDIT REPORT\n':'RAPORT AUDIT\n')+catName,CFG.hospital_name+' — '+fmtDate(r.date),WC.navy,r.year||yearOfDate(r.date)),
      wH1(isEN?'GENERAL INFORMATION':'DATE GENERALE'),
      wP((isEN?'Audit type: ':'Tip audit: ')+catName),
      wP((isEN?'Date: ':'Data: ')+fmtDate(r.date)),
      wP(secLabel(r.section)),
      wP('Auditor: '+_persName(r.auditor)),
      wSp(100),
      wH1(isEN?'ASSESSMENT RESULTS':'REZULTATE EVALUARE'),
      new Table({rows:rows,width:{size:11000,type:WidthType.DXA}}),
      wSp(100),
      wH2(isEN?'COMPLIANCE SCORE':'SCOR CONFORMITATE'),
      wP((isEN?'Total items assessed: ':'Total itemi evaluati: ')+(r.total_items||0),{bold:true}),
      wP((isEN?'Compliant: ':'Conformi: ')+(r.conform_items||0),{bold:true,color:palDoc('ok')}),
      wP((isEN?'Score: ':'Scor: ')+(_p===null?'—':fnr(_p,1)+'%'),Object.assign({bold:true,size:24},_p===null?{}:{color:_p>=80?palDoc('ok'):_p>=60?palDoc('warn-ink'):palDoc('alarm')})),
      ...(r.observations?[wH2(isEN?'OBSERVATIONS':'OBSERVATII'),wP(r.observations)]:[]),
      ...(r.recommendations?[wH2(isEN?'RECOMMENDATIONS':'RECOMANDARI'),wP(r.recommendations)]:[]),
      ...(r.measures?[wH2(isEN?'CORRECTIVE ACTIONS':'MASURI CORECTIVE'),wP(r.measures),wP((isEN?'Deadline: ':'Termen: ')+fmtDate(r.measure_deadline)),wP((isEN?'Responsible: ':'Responsabil: ')+(r.measure_responsible||'—'))]:[]),
      ...wSigBlock()
    ];
    var doc=makeDoc(children,'Audit — '+catName,'Audit_'+r.date);
    await saveDocx(doc,'Audit_'+catName.replace(/[^a-zA-Z0-9]/g,'_')+'_'+r.date+'.docx');
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}

async function genAuditWordAgregat(r){
  var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the aggregate audit report...':'Se genereaza raport Audit Agregat...');
  try{
    var {Table,WidthType}=docx;
    var auditCats=_getAuditCats().filter(c=>c.audit_type!=='agregat');
    var secList=CFG.sections||[];
    var matrix=r.matrix||{};

    // Build header
    var headCells=[T('aud_sectie')].concat(auditCats.map(c=>_audCatName(c.id).substring(0,18))).concat([T('aud_scor_mediu')]);
    var colW=auditCats.map(()=>1200);
    var tW=[2500].concat(colW).concat([1200]);
    var rows=[wTblHead(headCells,tW)];

    secList.forEach((sec,si)=>{
      var rowData=[sec.name||sec.id];var vals=[];
      auditCats.forEach(c=>{
        var val=matrix[sec.id]?matrix[sec.id][c.id]:null;
        if(val!=null)vals.push(val);
        rowData.push(val!=null?fnr(+val,1)+'%':'—');
      });
      var avg=vals.length>0?Math.round(vals.reduce((s,v)=>s+v,0)/vals.length):null;
      rowData.push(avg!=null?avg+'%':'—');
      rows.push(wTblRow(rowData,tW,si%2===1));
    });

    var children=[
      ...wCover((isEN?'AGGREGATE IPC AUDIT\nQuarterly Matrix Q':'AUDIT AGREGAT IPC\nMatrice Trimestriala T')+(r.quarter||'?'),CFG.hospital_name+' — '+fmtDate(r.date),WC.navy),
      wH1(isEN?'GENERAL INFORMATION':'DATE GENERALE'),
      wP((isEN?'Date: ':'Data: ')+fmtDate(r.date)),
      wP('Auditor: '+_persName(r.auditor)),
      wP((isEN?'Quarter: Q':'Trimestru: T')+(r.quarter||'?')+' / '+A.year),
      wSp(100),
      wH1(isEN?'COMPLIANCE MATRIX':'MATRICE CONFORMITATE'),
      new Table({rows:rows,width:{size:11000,type:WidthType.DXA}}),
      wSp(100),
      wH2((isEN?'OVERALL SCORE: ':'SCOR GENERAL: ')+(audPct(r)===null?'—':fnr(audPct(r),1)+'%')),
      ...(r.conclusions?[wH2(isEN?'CONCLUSIONS':'CONCLUZII'),wP(r.conclusions)]:[]),
      ...wSigBlock()
    ];
    var doc=makeDoc(children,(isEN?'Aggregate IPC Audit Q':'Audit Agregat IPC T')+(r.quarter||'?'),'AuditAgregat_T'+(r.quarter||0)+'_'+r.date);
    await saveDocx(doc,(isEN?'Aggregate_IPC_Audit_Q':'Audit_Agregat_IPC_T')+(r.quarter||0)+'_'+r.date+'.docx');
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}

// ═══════════════════════════════════════════════════════════════
// WORD EXPORT — Blank forms
// ═══════════════════════════════════════════════════════════════

async function genAuditBlankForm(ipcCatId){
  var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the blank form...':'Se genereaza fisa goala...');
  try{
    var {Table,WidthType}=docx;
    var catName=ipcCatId?_audCatName(ipcCatId):'';   // 1.0 G0-e (C18): fara categorie, fara „—” in titlu si in numele fisierului
    var at=_audCatAuditType(ipcCatId);
    var items=AUDIT_ITEMS[at]||HII_ITEMS[at]||[];
    // v12.70: scos coloana Referinta (ordinele se modifica in timp — inutil pe hartie) si
    // latimi reduse ca tabelul sa incapa in A4 portrait (usable ~9638 DXA = 11906 - 2*1134).
    var tW=[500,5400,700,700,700,1638]; // total = 9638 DXA
    var headCells=[T('aud_nr_crt'),T('aud_element'),'C','NC','N/A',T('aud_nota')];
    var rows=[wTblHead(headCells,tW)];
    items.forEach((it,i)=>{
      var txt=_audItemText(it,CFG.lang==='en');
      rows.push(wTblRow([i+1,txt,'','','',''],tW,i%2===1));
    });
    var children=[
      ...wCover((isEN?'AUDIT FORM\n':'FISA AUDIT\n')+catName,CFG.hospital_name+(isEN?' — IPC team':' — C.P.I.A.A.M.'),WC.navy),
      wH1(isEN?'IDENTIFICATION':'DATE IDENTIFICARE'),
      wP(isEN?'Audit date: _______________':'Data auditului: _______________'),
      wP(isEN?'Ward: _______________':'Sectia: _______________'),
      wP('Auditor: _______________'),
      wSp(100),
      wH1(isEN?'AUDIT CHECKLIST':'CHECKLIST AUDIT'),
      wP(isEN?'Legend: C = Compliant  |  NC = Non-compliant  |  N/A = Not applicable':'Legenda: C = Conform  |  NC = Neconform  |  N/A = Neaplicabil',{size:16,italics:true}),
      new Table({rows:rows,width:{size:9638,type:WidthType.DXA}}),
      wSp(100),
      wH2(isEN?'RESULT':'REZULTAT'),
      wP(isEN?'Total items assessed: ______':'Total itemi evaluati: ______'),
      wP(isEN?'Compliant: ______':'Conformi: ______'),
      wP(isEN?'Compliance score: ______%':'Scor conformitate: ______%'),
      wSp(100),
      wH2(isEN?'OBSERVATIONS':'OBSERVATII'),wP('_______________________________________________'),
      wH2(isEN?'RECOMMENDATIONS':'RECOMANDARI'),wP('_______________________________________________'),
      wH2(isEN?'CORRECTIVE ACTIONS':'MASURI CORECTIVE'),wP('_______________________________________________'),
      wP(isEN?'Deadline: _______________  Responsible: _______________':'Termen: _______________  Responsabil: _______________'),
      ...wSigBlock()
    ];
    var doc=makeDoc(children,catName?(isEN?'Audit Form — ':'Fisa Audit — ')+catName:(isEN?'Audit Form':'Fisa Audit'),isEN?'Audit form':'FisaAudit');   // 1.0 G0-e (B12): numele din subsol, in limba documentului
    await saveDocx(doc,catName?(isEN?'Audit_Form_':'Fisa_Audit_')+catName.replace(/[^a-zA-Z0-9]/g,'_')+'.docx':(isEN?'Audit_Form.docx':'Fisa_Audit.docx'));
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}

// v12.58: fisa goala „Dotare Puncte Igiena" — lista echipamente cu coloane Prezent/Functional/Curat/Accesibil
async function genDotareBlankForm(){
  var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the blank hygiene point equipment form...':'Se genereaza fisa goala Dotare...');
  try{
    var {Table,WidthType}=docx;
    var items=AUDIT_ITEMS.dotare_igiena||[];
    // v12.70: latimi reduse pentru A4 portrait (total = 9638 DXA)
    var tW=[500,3700,700,700,700,700,600,2038]; // = 9638 (0.40 M7a, N1: + coloana L, ca in CPIAAM 14.1)
    var headCells=isEN?['No.','Item','P','F','C','A','M','Notes']:['Nr','Element','P','F','C','A','L','Obs.'];
    var rows=[wTblHead(headCells,tW)];
    items.forEach(function(it,i){
      var txt=_audItemText(it,CFG.lang==='en');
      rows.push(wTblRow([i+1,txt,'','','','','',''],tW,i%2===1));
    });
    var children=[
      ...wCover(isEN?'AUDIT FORM\nHygiene Point Equipment':'FISA AUDIT\nDotare Puncte Igiena',CFG.hospital_name+(isEN?' — IPC team':' — C.P.I.A.A.M.'),WC.navy),
      wH1(isEN?'IDENTIFICATION':'DATE IDENTIFICARE'),
      wP(isEN?'Audit date: _______________':'Data auditului: _______________'),
      wP(isEN?'Ward / Hygiene point checked: _______________':'Sectia / Punctul de igiena verificat: _______________'),
      wP('Auditor: _______________'),
      wSp(100),
      wH1(isEN?'EQUIPMENT CHECKLIST':'CHECKLIST DOTARE'),
      wP(isEN?'Legend: P = Present  |  F = Functional  |  C = Clean  |  A = Accessible  |  M = Missing (checked and absent — non-compliant). Tick each applicable column for the item checked.':'Legenda: P = Prezent  |  F = Functional  |  C = Curat  |  A = Accesibil  |  L = Lipseste (verificat si absent — neconform). Bifati fiecare coloana aplicabila pentru elementul verificat.',{size:16,italics:true}),
      new Table({rows:rows,width:{size:9638,type:WidthType.DXA}}),
      wSp(100),
      wH2(isEN?'OBSERVATIONS':'OBSERVATII'),wP('_______________________________________________'),
      wH2(isEN?'RECOMMENDATIONS':'RECOMANDARI'),wP('_______________________________________________'),
      ...wSigBlock()
    ];
    var doc=makeDoc(children,isEN?'Audit Form — Hygiene Point Equipment':'Fisa Audit Dotare Puncte Igiena',isEN?'Hygiene point equipment form':'FisaDotare');
    await saveDocx(doc,isEN?'Audit_Form_Hygiene_Points.docx':'Fisa_Audit_Dotare.docx');
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}

// v12.58: fisa goala „Audit personalizat" — tabel gol cu 20 randuri pentru items scrise de mana
async function genCustomBlankForm(){
  var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the blank custom audit form...':'Se genereaza fisa goala Audit personalizat...');
  try{
    var {Table,WidthType}=docx;
    // v12.70: latimi reduse pentru A4 portrait (total = 9638 DXA)
    var tW=[500,5400,700,700,700,1638]; // = 9638
    var headCells=isEN?['No.','Item to check','C','NC','N/A','Notes']:['Nr','Element de verificat','C','NC','N/A','Observatie'];
    var rows=[wTblHead(headCells,tW)];
    for(var i=0;i<20;i++){
      rows.push(wTblRow([i+1,'','','','',''],tW,i%2===1));
    }
    var children=[
      ...wCover(isEN?'CUSTOM AUDIT FORM':'FISA AUDIT PERSONALIZAT',CFG.hospital_name+(isEN?' — IPC team':' — C.P.I.A.A.M.'),WC.navy),
      wH1(isEN?'IDENTIFICATION':'DATE IDENTIFICARE'),
      wP(isEN?'Audit date: _______________':'Data auditului: _______________'),
      wP(isEN?'Ward: _______________':'Sectia: _______________'),
      wP('Auditor: _______________'),
      wP(isEN?'Audit subject / topic: _______________________________________________':'Subiect / Tema audit: _______________________________________________'),
      wSp(100),
      wH1('CHECKLIST'),
      wP(isEN?'Legend: C = Compliant  |  NC = Non-compliant  |  N/A = Not applicable.':'Legenda: C = Conform  |  NC = Neconform  |  N/A = Neaplicabil.',{size:16,italics:true}),
      new Table({rows:rows,width:{size:9638,type:WidthType.DXA}}),
      wSp(100),
      wH2(isEN?'OBSERVATIONS':'OBSERVATII'),wP('_______________________________________________'),
      wH2(isEN?'RECOMMENDATIONS':'RECOMANDARI'),wP('_______________________________________________'),
      wH2(isEN?'CORRECTIVE ACTIONS':'MASURI CORECTIVE'),wP('_______________________________________________'),
      wP(isEN?'Deadline: _______________  Responsible: _______________':'Termen: _______________  Responsabil: _______________'),
      ...wSigBlock()
    ];
    var doc=makeDoc(children,isEN?'Custom Audit Form':'Fisa Audit Personalizat','FisaCustom');
    await saveDocx(doc,isEN?'Custom_Audit_Form.docx':'Fisa_Audit_Personalizat.docx');
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}

async function genIgmBlankForm(){
  var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the blank hand hygiene form...':'Se genereaza fisa goala Igiena Mainilor...');
  try{
    var {Table,TableRow,TableCell,WidthType,ShadingType}=docx;
    // v12.57: orientare landscape + headers scurte M1..M5 (fara truncarea "Dupa contactul c...") + legenda completa deasupra tabelului
    var momHeaders=[isEN?'Prof. cat.':'Cat. prof.'].concat(WHO_MOM.map(function(m){return 'M'+m.n})).concat(['Obs.']);
    var tW=[2000].concat(WHO_MOM.map(function(){return 2000})).concat([2000]);
    var rows=[wTblHead(momHeaders,tW)];
    for(var i=0;i<15;i++){
      var cells=[''].concat(WHO_MOM.map(function(){return ''})).concat(['']);
      rows.push(wTblRow(cells,tW,i%2===1));
    }
    var momLegend=(isEN?'WHO Moments: ':'Momente OMS: ')+WHO_MOM.map(function(m){return 'M'+m.n+' — '+_momLabel(m)}).join('  |  ');
    var children=[
      ...wCover(isEN?'HAND HYGIENE AUDIT FORM\nWHO 5 Moments':'FISA AUDIT IGIENA MAINILOR\nWHO 5 Momente',CFG.hospital_name+(isEN?' — IPC team':' — C.P.I.A.A.M.'),WC.navy),
      wH1(isEN?'IDENTIFICATION':'DATE IDENTIFICARE'),
      wP(isEN?'Audit date: _______________':'Data auditului: _______________'),
      wP(isEN?'Ward: _______________':'Sectia: _______________'),
      wP('Auditor: _______________'),
      wP(isEN?'Session duration: ______ min   Audit type: _______________':'Durata sesiune: ______ min   Tip audit: _______________'),
      wSp(100),
      wH1(isEN?'PART A — KNOWLEDGE AND PROCESS COMPLIANCE CHECKLIST':'PARTEA A — CHECKLIST CUNOASTERE SI CONFORMITATE PROCES'),
      wP(isEN?'Assesses process structure, theoretical knowledge and direct observation. Mark each item: C (Compliant) / NC (Non-compliant) / NA (Not applicable).':'Evalueaza structura procesului, cunoasterea teoretica si observatia directa. Marcati pentru fiecare item: C (Conform) / NC (Neconform) / NA (Neaplicabil).',{size:18,italics:true}),
      (function(){
        // v12.68: checklist cunoastere per parti (Structura / Proces / Rezultat)
        var kW=[500,7500,700,700,700,3900];
        var kRows=[wTblHead(isEN?['No.','Criterion','C','NC','NA','Notes / Source']:['Nr.','Criteriu','C','NC','NA','Observatii / Sursa'],kW)];
        var lastPart='';var idx=0;
        IGM_KNOWLEDGE.forEach(function(k){
          if(k.partLabel!==lastPart){
            lastPart=k.partLabel;
            // header de parte
            kRows.push(new TableRow({children:[new TableCell({borders:BRDS,width:{size:14000,type:WidthType.DXA},columnSpan:6,shading:{type:ShadingType.CLEAR,fill:palDoc('info-bg')},margins:MARG,children:[wP(isEN?(k.partLabel_en||k.partLabel):k.partLabel,{bold:true,size:18,color:WC.navy})]})]}));
          }
          idx++;
          kRows.push(wTblRow([String(idx),_audItemText(k,isEN),'','','',_audRef(k.ref)],kW,idx%2===0));
        });
        return new Table({rows:kRows,width:{size:14000,type:WidthType.DXA}});
      })(),
      wSp(100),
      wH1(isEN?'PART B — WHO 5 MOMENTS OBSERVATION TABLE':'PARTEA B — TABEL OBSERVATII WHO 5 MOMENTE'),
      wP(isEN?'How to complete: 1 row = 1 professional observed. For each applicable WHO moment, record YES/NO and the method (HR/HW). For NO, tick G if gloves were used.':'Mod de completare: 1 rand = 1 profesionist observat. Pentru fiecare moment OMS aplicabil, inregistrati DA/NU si metoda (FR/SP). La NU bifati M daca s-au folosit manusi.',{size:18,italics:true}),
      wP(momLegend,{size:16,italics:true}),
      wP(isEN?'Observation legend: YES = hand hygiene performed  |  NO = hand hygiene not performed  |  HR = handrub with alcohol-based solution (ABHR)  |  HW = hand washing with soap and water  |  G = gloves':'Legenda observatii: DA = igiena efectuata  |  NU = igiena neefectuata  |  FR = frecare cu solutie hidroalcoolica (SHA)  |  SP = spalare cu apa si sapun  |  M = manusi',{size:16}),
      new Table({rows:rows,width:{size:14000,type:WidthType.DXA}}),
      wSp(100),
      wH2(isEN?'RESULT':'REZULTAT'),
      wP((isEN?'Part A — Knowledge score: ______ / ':'Partea A — Scor cunoastere: ______ / ')+IGM_KNOWLEDGE.length+' ( ______% )'),
      wP(isEN?'Part B — Total opportunities: ______  Compliant (YES): ______  Non-compliant (NO): ______':'Partea B — Total oportunitati: ______  Conforme (DA): ______  Neconforme (NU): ______'),
      wP(isEN?'Part B — Compliance rate: ______%':'Partea B — Rata conformitate: ______%'),
      wSp(100),
      wH2(isEN?'OBSERVATIONS':'OBSERVATII'),wP('_______________________________________________'),
      ...wSigBlock()
    ];
    var doc=makeDoc(children,isEN?'Hand Hygiene Audit Form':'Fisa Audit Igiena Mainilor',isEN?'Hand hygiene audit form':'FisaIgm',{landscape:true});
    await saveDocx(doc,isEN?'Hand_Hygiene_Audit_Form.docx':'Fisa_Audit_Igiena_Mainilor.docx');
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}

// ═══════════════════════════════════════════════════════════════
// v13.55 — AUDIT CLINIC AL FOILOR DE OBSERVATIE (prescrieri de antibiotice)
// Indicatorii de calitate ECDC PPS / Global-PPS. Spre deosebire de grilele generice
// (o intrebare = un raspuns), aici UNITATEA AUDITATA E PRESCRIPTIA: fiecare rand din
// tabel e o prescriptie din foaia de observatie, evaluata pe cei 7 indicatori.
// De aceea are view propriu si nu se poate turna in AUDIT_ITEMS.
// ═══════════════════════════════════════════════════════════════
var _foRows=[],_foEditId=null,_foCatId='',_foMeta={};

const FO_IND=[
  {id:'doc',    ro:'Indicatia documentata in FO', en:'Indication documented',    tip:'Motivul prescrierii este scris in foaia de observatie',tip_en:'The reason for prescribing is written in the patient chart'},
  {id:'stop',   ro:'Data stop / reevaluare',      en:'Stop / review date',       tip:'Exista data de oprire sau de reevaluare consemnata',tip_en:'A stop or review date is recorded'},
  {id:'ghid',   ro:'Conform ghidului local',      en:'Guideline compliant',      tip:'Alegerea, doza si durata respecta ghidul local de antibioterapie',tip_en:'Choice, dose and duration follow the local antibiotic guideline'},
  {id:'cultura',ro:'Proba microbiologica inainte',en:'Sample before start',      tip:'S-a recoltat proba microbiologica inainte de prima doza',tip_en:'A microbiological sample was taken before the first dose'},
  {id:'reeval', ro:'Reevaluare la 48-72h',        en:'48-72h review',            tip:'Reevaluarea terapiei la 48-72h e consemnata in FO',tip_en:'The 48-72h therapy review is recorded in the chart'},
  {id:'ivpo',   ro:'Trecere IV la oral evaluata', en:'IV to oral assessed',      tip:'S-a evaluat trecerea la forma orala cand pacientul o permitea',tip_en:'Switching to oral was assessed when the patient allowed it'},
  {id:'profil', ro:'Profilaxie chirurgicala sub 24h',en:'Surgical prophylaxis <=24h',tip:'Profilaxia perioperatorie nu depaseste 24 de ore (N/A daca nu e profilaxie)',tip_en:'Perioperative prophylaxis does not exceed 24 hours (N/A if not prophylaxis)'}
];
const FO_TIP_PRESC=[
  {v:'empiric',ro:'Empiric',en:'Empiric'},
  {v:'tintit',ro:'Tintit (dupa antibiograma)',en:'Targeted'},
  {v:'profilaxie_chir',ro:'Profilaxie chirurgicala',en:'Surgical prophylaxis'},
  {v:'profilaxie_med',ro:'Profilaxie medicala',en:'Medical prophylaxis'}
];

function _foMkRow(){var r={id:genId('fo'),fo:'',atc:'',atb:'',tip:'empiric',note:''};FO_IND.forEach(function(i){r[i.id]=''});return r}
function _foIndLabel(i){return (CFG.lang==='en')?i.en:i.ro}

// Scor: NA nu intra in numitor (indicatorul nu era aplicabil prescriptiei).
function _foScore(rows){
  var per={},totC=0,totEval=0;
  FO_IND.forEach(function(i){per[i.id]={c:0,eval:0}});
  (rows||[]).forEach(function(r){
    FO_IND.forEach(function(i){
      var v=r[i.id];
      if(v==='C'||v==='NC'){per[i.id].eval++;totEval++;if(v==='C'){per[i.id].c++;totC++}}
    });
  });
  return {per:per,conform:totC,evaluate:totEval,pct:totEval>0?Math.round(totC/totEval*1000)/10:null};
}

async function _renderFoAudit(el,id){
  var isEN=CFG.lang==='en';
  var r=null;
  if(id){r=(await ga('audits')).find(function(x){return x.id===id});if(r)_editRemember('audits',r);if(r&&!_foRows.length)_foRows=JSON.parse(JSON.stringify(r.rows||[]))}
  if(!r)r={date:todayISO(),auditor:'',section:'',observations:'',recommendations:'',measures:'',measure_deadline:'',measure_responsible:''};
  if(!_foRows.length)_foRows=[_foMkRow()];

  var catName=_audCatName(_foCatId);
  var sc=_foScore(_foRows);

  var h='<div class="aud-dflex-aicenter-g10-mb16">'+
    '<button class="btn bo bsm" onclick="_backToList()">&#8592; '+T('aud_inapoi')+'</button>'+
    '<h3 class="aud-m0">'+_audCatDot(_foCatId)+esc(catName)+'</h3></div>';

  h+='<div class="ib inf">'+(isEN
    ?'Each row is one antibiotic prescription reviewed in a patient chart. Quality indicators: ECDC PPS / Global-PPS. N/A answers are excluded from the denominator.'
    :'Fiecare rand este o prescriptie de antibiotic verificata intr-o foaie de observatie. Indicatori de calitate: ECDC PPS / Global-PPS. Raspunsurile N/A nu intra in numitor.')+'</div>';

  h+='<div class="pn"><div class="ph"><h3>'+(isEN?'Identification':'Date identificare')+'</h3></div><div class="pb">'+
    '<div class="fr">'+
      '<div class="fg"><label>'+T('aud_data')+'</label><input type="date" id="f-fo-date" value="'+esc(r.date||'')+'"></div>'+
      '<div class="fg"><label>'+T('aud_sectie')+'</label><select id="f-fo-sec"><option value="">-</option>'+secOptsGrouped(r.section)+'</select></div>'+
      '<div class="fg"><label>'+T('aud_auditor')+'</label><select id="f-fo-auditor"><option value="">-</option>'+_persOpts(r.auditor)+'</select></div>'+
    '</div></div></div>';

  // 0.34 (R5) - discul cardului (ca toate cardurile, 0.33); starea aceeasi ca _foKcState, care o reface la redesenarea scorului
  h+='<div class="kg aud-m12_0"><div class="kc'+kcState(sc.pct>=80?'ok':sc.pct>=60?'av':'al',sc.pct,sc.pct===null?0:sc.evaluate)+'" id="fo-kc">'+kcIco('circle-check')+'<div class="kl">'+(isEN?'Overall compliance':'Conformitate globala')+'</div>'+
    '<div class="kv" id="fo-pct">'+(sc.pct===null?'—':esc(sc.pct)+'%')+'</div>'+
    '<div class="ks" id="fo-sub">'+sc.conform+'/'+sc.evaluate+' '+(isEN?'answers':'raspunsuri')+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">'+(isEN?'Prescriptions reviewed':'Prescriptii verificate')+'</div><div class="kv" id="fo-n">'+_foRows.length+'</div></div></div>';

  h+='<div class="pn"><div class="ph"><h3>'+(isEN?'Reviewed prescriptions':'Prescriptii auditate')+'</h3></div><div class="pb">';
  h+='<div class="aud-oxauto"><table class="dt aud-fs11-mw900"><thead><tr>'+
    (isEN?'<th class="aud-w80">Chart no.</th><th class="aud-w150">Antibiotic</th>':'<th class="aud-w80">Nr. FO</th><th class="aud-w150">Antibiotic</th>')+
    '<th class="aud-w110">'+(isEN?'Type':'Tip')+'</th>'+
    FO_IND.map(function(i){return '<th class="aud-mw78" title="'+esc(isEN?(i.tip_en||i.tip):i.tip)+'">'+esc(_foIndLabel(i))+'</th>'}).join('')+
    '<th class="aud-w110">'+T('aud_nota')+'</th><th class="aud-w26"></th></tr></thead><tbody id="fo-tb">';
  h+=_foRowsHTML();
  h+='</tbody></table></div>';
  h+='<div class="aud-mt10"><button class="btn bo bsm" onclick="_foAddRow()">+ '+(isEN?'Add prescription':'Adauga prescriptie')+'</button></div>';
  h+='</div></div>';

  h+='<div class="pn aud-mt12"><div class="ph"><h3>'+(isEN?'Result per indicator':'Rezultat pe indicator')+'</h3></div>'+
    '<div class="pb"><div id="fo-ind-tbl">'+_foIndTableHTML(sc)+'</div></div></div>';

  h+='<div class="pn aud-mt12"><div class="ph"><h3>'+T('aud_observatii')+' / '+T('aud_recomandari')+'</h3></div><div class="pb">'+
    '<div class="fr"><div class="fg"><label>'+T('aud_observatii')+'</label><textarea id="f-fo-obs" rows="2">'+esc(r.observations||'')+'</textarea></div>'+
    '<div class="fg"><label>'+T('aud_recomandari')+'</label><textarea id="f-fo-rec" rows="2">'+esc(r.recommendations||'')+'</textarea></div></div>'+
    '<div class="fr"><div class="fg"><label>'+T('aud_masuri_corective')+'</label><textarea id="f-fo-measures" rows="2">'+esc(r.measures||'')+'</textarea></div>'+
    '<div class="fg"><label>'+T('aud_termen')+'</label><input type="date" id="f-fo-deadline" value="'+esc(r.measure_deadline||'')+'"></div>'+
    '<div class="fg"><label>'+T('aud_responsabil')+'</label><input id="f-fo-resp" value="'+esc(r.measure_responsible||'')+'"></div></div></div></div>';

  h+='<div class="aud-dflex-g8-mt16-fwwrap">'+
    '<button class="btn bp" onclick="_saveFoAudit()">'+(isEN?'Save':'Salveaza')+'</button>'+
    '<button class="btn bo" onclick="_backToList()">'+T('btn_cancel')+'</button></div>';

  el.innerHTML=h;
}

function _foRowsHTML(){
  var isEN=CFG.lang==='en';
  return _foRows.map(function(row,idx){
    var opts='<option value="">-</option>';
    (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(function(g){
      opts+='<optgroup label="'+esc(g.g)+'">';
      g.items.forEach(function(it){opts+='<option value="'+esc(it.a)+'"'+(it.a===atcCanon(row.atc,row.atb)?' selected':'')+'>'+esc(atbLabel(it.a,it.n))+'</option>'});
      opts+='</optgroup>';
    });
    var tipH=FO_TIP_PRESC.map(function(t){return '<option value="'+t.v+'"'+(t.v===row.tip?' selected':'')+'>'+esc(CFG.lang==='en'?t.en:t.ro)+'</option>'}).join('');
    var cells=FO_IND.map(function(i){
      var v=row[i.id]||'';
      // &quot; in atributul onclick: browserul il decodeaza in " inainte de a parsa JS-ul,
      // deci scap de scaparea de apostrofuri in sir imbricat in sir.
      var btn=function(val,cls,lbl,ttl){
        return '<span class="aud-gen-btn'+(v===val?' '+cls:'')+' aud-w24-h22-lh22"'+
          // `&quot;` e DEJA delimitatorul sirului in atribut; JSON.stringify mai adauga o pereche, deci
          // iesea _foSet(0,""ind"",""da"") — eroare de sintaxa, butonul nu facea nimic.
          ' onclick="_foSet('+idx+','+_jsArg(i.id)+',&quot;'+val+'&quot;)" title="'+ttl+'">'+lbl+'</span>';
      };
      return '<td class="aud-tacenter-p3"><div class="aud-gen-btns aud-jccenter">'+
        btn('C','c-on',(isEN?'Y':'D'),(isEN?'Yes / compliant':'Da / conform'))+btn('NC','nc-on','N',(isEN?'No / non-compliant':'Nu / neconform'))+btn('NA','na-on','-',(isEN?'Not applicable':'Nu se aplica'))+
      '</div></td>';
    }).join('');
    return '<tr>'+
      '<td><input value="'+esc(row.fo||'')+'" oninput="_foRows['+idx+'].fo=this.value" class="aud-w100p-p3-bd1_solid_varbrd-r4-fs11"></td>'+
      '<td><select onchange="_foSetAtb('+idx+',this.value)" class="aud-w100p-p3-bd1_solid_varbrd-r4-fs11">'+opts+'</select></td>'+
      '<td><select onchange="_foRows['+idx+'].tip=this.value" class="aud-w100p-p3-bd1_solid_varbrd-r4-fs11">'+tipH+'</select></td>'+
      cells+
      '<td><input value="'+esc(row.note||'')+'" oninput="_foRows['+idx+'].note=this.value" class="aud-w100p-p3-bd1_solid_varbrd-r4-fs11"></td>'+
      '<td><button class="btn bo bsm" onclick="_foRemRow('+idx+(isEN?')" title="Delete prescription">'+ico('x','solo')+'</button></td></tr>':')" title="Sterge prescriptia">'+ico('x','solo')+'</button></td></tr>');
  }).join('');
}

function _foIndTableHTML(sc){
  var isEN=CFG.lang==='en';
  var h='<table class="dt aud-fs12"><thead><tr><th>Indicator</th>'+
    '<th class="aud-w90">'+(isEN?'Compliant':'Conforme')+'</th><th class="aud-w90">'+(isEN?'Evaluated':'Evaluate')+'</th>'+
    '<th class="aud-w90">%</th></tr></thead><tbody>';
  FO_IND.forEach(function(i){
    var p=sc.per[i.id];
    var pct=p.eval>0?Math.round(p.c/p.eval*1000)/10:null;
    var col=pct===null?'var(--txtL)':(pct>=80?'var(--c-ok)':(pct>=60?'var(--c-warn-ink)':'var(--c-alarm)'));
    h+='<tr><td>'+esc(_foIndLabel(i))+'<div class="aud-fs11-ctxtL">'+esc(isEN?(i.tip_en||i.tip):i.tip)+'</div></td>'+
      '<td>'+p.c+'</td><td>'+p.eval+'</td>'+
      '<td style="font-weight:700;color:'+col+'">'+(pct===null?'—':pct+'%')+'</td></tr>';
  });
  h+='</tbody></table>';
  return h;
}

// Redesenez doar ce se schimba (tbody + scoruri), nu toata pagina prin render(): altfel
// s-ar pierde focusul din inputurile de Nr. FO / nota in timp ce userul scrie in ele.
// 0.32 (36) - starea cardului „Conformitate globala”, si la redesenarea scorului (inainte culoarea ramanea cea de la deschidere)
function _foKcState(sc){return kcState(sc.pct>=80?'ok':sc.pct>=60?'av':'al',sc.pct,sc.pct===null?0:sc.evaluate)}
function _foRefreshScore(){
  var sc=_foScore(_foRows);
  var kc=document.getElementById('fo-kc');if(kc)kc.className='kc'+_foKcState(sc);
  var p=document.getElementById('fo-pct'),s=document.getElementById('fo-sub'),n=document.getElementById('fo-n'),t=document.getElementById('fo-ind-tbl');
  if(p)p.textContent=(sc.pct===null?'—':sc.pct+'%');
  if(s)s.textContent=sc.conform+'/'+sc.evaluate+' '+(CFG.lang==='en'?'answers':'raspunsuri');
  if(n)n.textContent=_foRows.length;
  if(t)t.innerHTML=_foIndTableHTML(sc);
}
function _foRedrawRows(){var tb=document.getElementById('fo-tb');if(tb)tb.innerHTML=_foRowsHTML();_foRefreshScore()}
function _foSet(idx,ind,val){
  if(!_foRows[idx])return;
  _foRows[idx][ind]=(_foRows[idx][ind]===val)?'':val;
  _foRedrawRows();
}
function _foSetAtb(idx,atc){
  if(!_foRows[idx])return;
  _foRows[idx].atc=atc;
  _foRows[idx].atb=atc?((typeof atbName==='function')?atbName(atc):atc):'';
}
function _foAddRow(){_foRows.push(_foMkRow());_foRedrawRows()}
function _foRemRow(idx){
  if(_foRows.length<=1){_foRows=[_foMkRow()];_foRedrawRows();return}
  _foRows.splice(idx,1);_foRedrawRows();
}

async function _saveFoAudit(){
  var v=function(s){var el=document.getElementById(s);return el?el.value:''};
  var date=v('f-fo-date');if(!date){alert(_M('Selectati data.'));return}
  var sec=v('f-fo-sec');if(needSection(sec))return;
  var rows=_foRows.filter(function(r){
    return (r.fo||'').trim()||r.atc||FO_IND.some(function(i){return r[i.id]});
  });
  if(!rows.length){alert(CFG.lang==='en'?'Add at least one prescription.':'Adaugati cel putin o prescriptie.');return}
  var sc=_foScore(rows);
  // Randurile pot exista fara niciun indicator bifat (doar Nr. FO si antibioticul): _foScore
  // intoarce corect pct null, dar inregistrarea l-ar salva ca 0 — vezi _audNeedAnswers.
  if(_audNeedAnswers(sc.evaluate,_M('prescriptie')))return;
  var rec={year:yearOfDate(date,A.year),audit_type:_foCatId,section:sec,date:date,auditor:v('f-fo-auditor'),
    rows:JSON.parse(JSON.stringify(rows)),
    // compliance_pct / total_items / conform_items pastreaza numele folosite de lista de audituri,
    // de KPI-uri si de auto-calculul obiectivelor - grila noua se integreaza fara cod suplimentar.
    compliance_pct:(sc.pct===null?0:sc.pct),total_items:sc.evaluate,conform_items:sc.conform,
    n_prescriptions:rows.length,
    observations:v('f-fo-obs').trim(),recommendations:v('f-fo-rec').trim(),
    measures:v('f-fo-measures').trim(),measure_deadline:v('f-fo-deadline'),measure_responsible:v('f-fo-resp').trim(),
    created_at:new Date().toISOString()};
  if(_foEditId)rec.id=_foEditId;
  if(rec.id&&!(await _editCheckConflict('audits',rec.id,{onReload:_backToList})))return;   // v13.98
  await pt('audits',rec);toastSaved();
  logActivity(CFG.lang==='en'?(_foEditId?'Edited':'Added')+' antibiotic chart audit - '+rows.length+' prescriptions, '+(sc.pct===null?'-':sc.pct+'%'):(_foEditId?'Editat':'Adaugat')+' audit clinic FO antibiotice - '+rows.length+' prescriptii, '+(sc.pct===null?'-':sc.pct+'%'));
  _backToList();
}


// ═══ v13.58 — SABLONUL DE GRILA AL SPITALULUI ═══
// Pana acum grila se reincarca din AUDIT_ITEMS la FIECARE audit nou, deci un spital care
// stergea intrebarile irelevante le stergea din nou de fiecare data. CFG.audit_templates[at]
// pastreaza varianta proprie; lista din cod ramane referinta la care se poate reveni oricand.
function audTemplateItems(at){
  var tpl=(CFG.audit_templates||{})[at];
  var src=(Array.isArray(tpl)&&tpl.length)?tpl:(AUDIT_ITEMS[at]||[]);
  return src.map(function(it){
    return {id:genId('gi'),text_ro:it.text_ro,text_en:it.text_en||it.text_ro,
      ref:it.ref||'',section:it.section||'',result:'',note:''};
  });
}
function audHasTemplate(at){
  var t=(CFG.audit_templates||{})[at];
  return Array.isArray(t)&&t.length>0;
}
function _audTemplateBar(at){
  if(!at||!AUDIT_ITEMS[at])return '';
  var isEN=CFG.lang==='en';
  var has=audHasTemplate(at);
  var std=(AUDIT_ITEMS[at]||[]).length;
  var info=has
    ? (isEN?'Using your hospital template':'Se foloseste sablonul spitalului')+' — '+_genItems.length+' '+(isEN?'questions':'intrebari')+
      ' <span class="aud-ctxtL">('+(isEN?'standard has':'standardul are')+' '+std+')</span>'
    : (isEN?'Using the standard grid':'Se foloseste grila standard')+' — '+std+' '+(isEN?'questions':'intrebari');
  return '<div class="aud-tplbar">'+
    '<span class="aud-fs12-ctxt">'+(has?ico('pin'):ico('clipboard-list'))+info+'</span>'+
    '<div class="aud-f1"></div>'+
    '<button class="btn bo bsm" onclick="audSaveTemplate()" title="'+
      (isEN?'Future audits of this type start from the current list':'Auditurile viitoare de acest tip pornesc din lista curenta')+
      '">'+ico('save')+(isEN?'Save as hospital template':'Salveaza ca sablon al spitalului')+'</button>'+
    (has?'<button class="btn bo bsm" onclick="audResetTemplate()" title="'+
      (isEN?'Discard the hospital template and reload the standard grid':'Renunta la sablon si reincarca grila standard')+
      '">&#8634; '+(isEN?'Back to standard grid':'Revino la grila standard')+'</button>':'')+
    '</div>';
}
function audSaveTemplate(){
  var at=_audCatAuditType(_genEditCatId);
  if(!at||!AUDIT_ITEMS[at])return;
  var isEN=CFG.lang==='en';
  var items=_genItems.filter(function(it){return (it.text_ro||'').trim()});
  if(!items.length){alert(isEN?'The grid is empty.':'Grila nu are nicio intrebare.');return}
  if(!confirm((isEN?'Save these ':'Salvez aceste ')+items.length+
    (isEN?' questions as your hospital template for this audit type? Every future audit of this type will start from them.'
        :' intrebari ca sablon al spitalului pentru acest tip de audit? Toate auditurile viitoare de acest tip vor porni de la ele.')))return;
  if(!CFG.audit_templates)CFG.audit_templates={};
  // Pastrez doar definitia intrebarii, NU raspunsurile din auditul curent.
  CFG.audit_templates[at]=items.map(function(it){
    return {text_ro:it.text_ro,text_en:it.text_en||it.text_ro,ref:it.ref||'',section:it.section||''};
  });
  saveCfg();
  if(typeof showToast==='function')showToast((isEN?'Template saved: ':'Sablon salvat: ')+items.length+(isEN?' questions.':' intrebari.'));
  _genDraft=_audGrabDraft(_GEN_FIELDS);
  render();
}
function audResetTemplate(){
  var at=_audCatAuditType(_genEditCatId);
  if(!at)return;
  var isEN=CFG.lang==='en';
  if(!confirm(isEN?'Discard the hospital template and reload the standard grid? The current audit will be refilled with the standard questions.'
                 :'Renunti la sablonul spitalului si reincarci grila standard? Auditul curent va fi recompletat cu intrebarile standard.'))return;
  if(CFG.audit_templates)delete CFG.audit_templates[at];
  saveCfg();
  _genItems=audTemplateItems(at);
  if(typeof showToast==='function')showToast(isEN?'Standard grid restored.':'S-a revenit la grila standard.');
  _genDraft=_audGrabDraft(_GEN_FIELDS);
  render();
}
