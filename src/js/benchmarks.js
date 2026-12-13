// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Benchmarks Database (referinte publice pentru interpretare)
// Surse: INSP, ECDC, WHO AWaRe, ESAC-Net, ANMCS, Ord. 1101/2016
// ═════════════════════════════════════════════════════════════
// Structura: { category: { key: {value, unit, source, comparator, interpret?} } }
//   comparator: 'max' (user value sub/peste prag dorit este max), 'min' (min), 'near' (10% in jur)

// 1.0 G3-b (S4, aprobat de user la 13.11.2026) - sase valori fara niciun cititor au iesit: focare_per_year, documented_indication,
// hand_hygiene_compliance, dangerous_percent, avg_compliance, igm_compliance. Erau scoase in editia EU (eu.js), absente din profiles/RO.json,
// cu surse romanesti fara document (INSP, ANMCS, Ord. 1101/2016). Pragul de 80 % al indicatiei documentate din PPS (pps.js) e al aplicatiei si se scrie asa (S3).
var BENCHMARKS={
  iaam:{
    rate_per_1000:{value:3.5,unit:'‰',source:'INSP 2024 — mediana spitale municipale',sourceEn:COUNTRY.authorities.publicHealth+' 2024 — median, municipal hospitals',comparator:'max',
      interpret:function(v){var isEN=CFG.lang==='en';return isEN?(v<=2?'very good':v<=3.5?'below median':v<=5?'slightly above median':'high'):(v<=2?'foarte bine':v<=3.5?'sub mediana':v<=5?'usor peste mediana':'ridicat')}},
    mdr_percent:{value:30,unit:'%',source:'INSP — prag maxim MDR/total IAAM',sourceEn:COUNTRY.authorities.publicHealth+' — maximum threshold MDR/total HAI',comparator:'max'},
    mrsa_percent:{value:50,unit:'%',source:'INSP 2024 — prevalenta MRSA nationala',sourceEn:COUNTRY.authorities.publicHealth+' 2024 — national MRSA prevalence',comparator:'max'},
    car_ns_kpn_percent:{value:40,unit:'%',source:'INSP 2024 — Klebsiella carbapenem-NS',sourceEn:COUNTRY.authorities.publicHealth+' 2024 — Klebsiella carbapenem-NS',comparator:'max'},
  },
  pps:{
    hai_prevalence:{value:6.5,unit:'%',source:'ECDC PPS 2022 — Romania',comparator:'max'},
    amu_prevalence:{value:35.5,unit:'%',source:'ECDC PPS 2022-2023 — UE/SEE',sourceEn:'ECDC PPS 2022-2023 — EU/EEA',comparator:'max'},   // 0.43 S (D5): pana la 0.42 32,5 „UE median”, fara sursa
  },
  atb:{
    // 0.43 S (D5): ddd_per_1000 (360), ddd_per_100 (36) si j01d_c3g (9,5), „ESAC-Net 2023”, au iesit: fara cititor si fara sursa — ESAC-Net
    // raporteaza consumul spitalicesc pe 1000 de locuitori, nu pe zile-pacient (AER-antimicrobial-consumption.pdf, Resurse).
    // 1.0 G3-d (b2, planul §6.3, aprobat 01.12.2026): tinta de 60 % Access („WHO AWaRe 2023”) a iesit — fara document in Resurse. In locul ei,
    // tinta GLOBALA a declaratiei politice ONU privind RAM (2024), preluata de stirea OMS din 26.09.2024 (Resurse: „World leaders commit to.pdf”,
    // md5 344f0234…, pagina 2), verbatim: „On human health, the declaration sets a more ambitious target that at least 70% of antibiotics used for
    // human health globally should belong to the WHO Access group antibiotics with relatively minimal side effects and lower potential to cause AMR.”
    // E o tinta pentru tot consumul uman, nu a unui spital: se arata doar ca rand de referinta (bmRefText), fara comparator, fara prag, fara culoare
    // si fara „Status”; nu e in PROFILE_BM_KEYS (un profil nu o schimba), ci in BM_EU_ONLY. (Pe pagina 1 a stirii, „60%” e altceva: tarile cu
    // planuri nationale finantate.)
    access_global:{value:70,op:'≥',year:2030,unit:'%',source:'declaratia politica ONU privind RAM, 2024 (stirea OMS din 26.09.2024)',sourceEn:'UN political declaration on AMR, 2024 (WHO news, 26 September 2024)'},
    // 1.0 G3-d: „max Watch 30 %” si „max Reserve 10 %” au iesit — lista OMS AWaRe 2025 nu fixeaza maxime (fara sursa). Tinta Access si sursa ei:
    // G3-d (b), cand indexul / declaratia ONU sunt in Resurse.
    // 0.35 (A3) - media ESAC-Net a tarii, afisata langa media UE/SEE pe pagina Consum si in Word-ul consumului (bmVal, consum_atb.js). Editia o
    // scoate (eu.js); profilul tarii o pune la loc (profiles/RO.json). `near` = o medie, nu un prag (nu se compara).
    // 0.42 (E1, deciziile D4–D7 ale lui Fable, 02.11.2026) - valorile din exporturile ECDC AMC (ESAC-Net) din dev-tools/eu-tools/ref/ (README-ul de
    // acolo, 02.11.2026). Tara: procentele AWaRe pe SECTORUL SPITALICESC (comparatorul unui spital, D4), DDD/1000 locuitori/zi pe TOTAL (comunitar +
    // spital, D5), aceeasi definitie ca valoarea UE/SEE. Pana la 0.41 erau „consum comunitar, Romania, 2022”: 24,8 si 45 / 42 / 13 — gresite (13 %
    // era procentul chinolonelor din raportul 2022). `year` = anul datelor, scris langa valoare (linia de sub graficul ESAC, Word-ul consumului).
    // 1.0 G4-a (02.12.2026) - DDD-ul total al tarii din raportul ESAC-Net pentru 2025 (ESAC-Net-AER-2025.pdf, md5 29a56e4a…), Table 3, p. 7, „Total
    // consumption of antibacterials for systemic use (ATC J01): DDD per 1 000 inhabitants per day, EU/EEA countries, 2019–2025”, verbatim:
    // „Romania 25.8 25.2 25.7 27.6 27.4 25.2 24.2 …” (coloana 2025: 24.2). Pana la 1.0: 25,9 din exportul dashboard-ului AMC din 02.11.2026 (comunitar
    // 24,0 + spital 1,9; raportul da 22,5 + 1,7). Procentele AWaRe pe sectorul spitalicesc (mai jos) nu sunt in raport (doar Reserve, Table 8: 3,7 %):
    // vin din tabloul AMC nou (amc.ecdc.europa.eu, Country report, Romania, Hospital care, valori relative, 2025: Access 27,5 %, Watch 67,9 %, Reserve 3,8 %,
    // Unclassified 0,8 %; capturile userului, 02.12.2026) si din fisierul lui de date (Resurse: AMC_dashboard_data_1997_2025.xlsx, versiunea din
    // 22.10.2026, md5 4f40200b…; foaia AWaRe, RO 2025 HOSP: 27,48 / 67,93 / 3,77 %). Reserve 3,8 % fata de 3,7 % in raport: rotunjire.
    esac_country_ddd1000:{value:24.2,year:2025,unit:'DDD/1000 loc./zi',unitEn:'DDD/1000 inhabitants/day',source:'ECDC, raportul anual ESAC-Net 2025 (date 2025), tabelul 3, total (comunitar + spital), J01, Romania',sourceEn:'ECDC, ESAC-Net annual epidemiological report 2025 (2025 data), Table 3, total care (community + hospital), J01, Romania',comparator:'near'},
    esac_country_access:{value:27.5,year:2025,unit:'%',source:'ECDC, tabloul AMC (amc.ecdc.europa.eu), Country report, AWaRe, sector spitalicesc, Romania, 2025, valori relative (accesat 02.12.2026)',sourceEn:'ECDC AMC dashboard (amc.ecdc.europa.eu), Country report, AWaRe, hospital care, Romania, 2025, relative values (accessed 02.12.2026)',comparator:'near'},
    esac_country_watch:{value:67.9,year:2025,unit:'%',source:'ECDC, tabloul AMC (amc.ecdc.europa.eu), Country report, AWaRe, sector spitalicesc, Romania, 2025, valori relative (accesat 02.12.2026)',sourceEn:'ECDC AMC dashboard (amc.ecdc.europa.eu), Country report, AWaRe, hospital care, Romania, 2025, relative values (accessed 02.12.2026)',comparator:'near'},
    esac_country_reserve:{value:3.8,year:2025,unit:'%',source:'ECDC, tabloul AMC (amc.ecdc.europa.eu), Country report, AWaRe, sector spitalicesc, Romania, 2025, valori relative (accesat 02.12.2026)',sourceEn:'ECDC AMC dashboard (amc.ecdc.europa.eu), Country report, AWaRe, hospital care, Romania, 2025, relative values (accessed 02.12.2026)',comparator:'near'},
    // 0.42 (E1, D6–D7) - media UE/SEE: valori europene, nu nationale (BM_EU_ONLY, profile.js: profilul nu le schimba). Exporturile nu au un rand
    // agregat; raportul anual ESAC-Net 2024 (README din ref/): 20,3 DDD/1000 locuitori/zi si Access 60,3 % pe total (comunitar + spital), J01.
    // Pe sectorul spitalicesc nu exista o medie UE/SEE publicata, deci graficul nu mai are marcaj UE/SEE (pana la 0.41: 65 / 30 / 5 — 65 % e
    // TINTA UE, nu media), iar Word-ul da UE/SEE doar pe DDD si Access, cu tinta scrisa ca tinta.
    // 1.0 G4-a (02.12.2026) - raportul ESAC-Net pentru 2025 (ESAC-Net-AER-2025.pdf, md5 29a56e4a…), randurile „EU/EEA” (26 de state UE + Islanda si
    // Norvegia, nota d), coloana 2025, verbatim: Table 3, p. 7: „EU/EEAc 19.8 16.4 16.4 19.3 19.9 20.2 18.8”; Table 4, p. 9, „Percentage of WHO AWaRe
    // Access group consumption”: „EU/EEAd 61.0 60.4 60.6 59.9 61.3 61.4 62.3”. Concluziile cheie dau valorile UE (fara SEE): „18.9 DDD per 1 000
    // inhabitants per day (DID) in 2025” si „The EU population-weighted mean percentage of antimicrobial consumption for the WHO AWaRe Access group
    // was 62.5% in 2025” — aici se ia randul UE/SEE, ca eticheta. Pana la 1.0: 20,3 / 60,3 din raportul pentru 2024 (date 2024).
    esac_eu_ddd1000:{value:18.8,year:2025,unit:'DDD/1000 loc./zi',unitEn:'DDD/1000 inhabitants/day',source:'ECDC, raportul anual ESAC-Net 2025 (date 2025), tabelul 3, total (comunitar + spital), J01, UE/SEE',sourceEn:'ECDC, ESAC-Net annual epidemiological report 2025 (2025 data), Table 3, total care (community + hospital), J01, EU/EEA',comparator:'near'},
    esac_eu_access:{value:62.3,year:2025,unit:'%',source:'ECDC, raportul anual ESAC-Net 2025 (date 2025), tabelul 4, total (comunitar + spital), UE/SEE',sourceEn:'ECDC, ESAC-Net annual epidemiological report 2025 (2025 data), Table 4, total care (community + hospital), EU/EEA',comparator:'near'}
  },
  // 0.43 (T1, D9) - pragul gradului de ocupare peste care pagina Statistici (si rapoartele, de la T2) avertizeaza. Tinta aplicatiei, fara
  // sursa publicata si fara an; spitalul o schimba prin profilul de tara (PROFILE_BM_KEYS), nu prin cod.
  activity:{
    occupancy_high:{value:85,unit:'%',source:'tinta aplicatiei',sourceEn:'application target',comparator:'max'}
  },
  autocontrol:{
    overall_conformity:{value:95,unit:'%',source:'ANMCS — tinta conformitate autocontrol',sourceEn:COUNTRY.authorities.accreditation+' — QC compliance target',comparator:'min'},
    atp_conformity:{value:90,unit:'%',source:'Protocoale interne — conformitate ATP bioluminescenta',sourceEn:'Internal protocols — ATP bioluminescence compliance',comparator:'min'},
    uv_pass_rate:{value:85,unit:'%',source:'Protocoale interne — rata trecere UV check',sourceEn:'Internal protocols — UV check pass rate',comparator:'min'}
  },
  deseuri:{
    kg_per_patient_day:{value:1.5,unit:'kg/om-zi',unitEn:'kg/patient-day',source:'Medie nationala spitale municipale',sourceEn:'National average, municipal hospitals',comparator:'max',
      interpret:function(v){var isEN=CFG.lang==='en';return isEN?(v<=1.0?'very efficient':v<=1.5?'average':v<=2?'slightly above average':'high'):(v<=1.0?'foarte eficient':v<=1.5?'in medie':v<=2?'usor peste medie':'ridicat')}},
  },
  audituri:{
    // 0.35 (B5, decizia D4) - o singura tinta pentru auditul de igiena a mainilor, 80 %, a aplicatiei: OMS nu stabileste o cifra
    // universala, deci nu se citeaza o sursa care n-o contine. Afisata ca linie de referinta in Word-ul IGM si in raportul anual de
    // complianta (bmRefParas, audituri.js), doar in editia cu methods.bmRefLines. Ramane implicita in eu.js (nu intra in profiles/RO.json).
    hand_hygiene_target:{value:80,unit:'%',source:'tinta aplicatiei (OMS nu stabileste o cifra universala)',sourceEn:'application target (WHO sets no universal figure)',comparator:'min'}
  }
};

// ═════════════════════════════════════════════════════════════
// ABREVIERI — glosar centralizat pentru rapoarte
// ═════════════════════════════════════════════════════════════
// 0.22 (R4) - categoriile glosarului, cu eticheta in romana si in engleza: o singura harta pentru Ajutor (_glosarHTML) si pentru
// rapoartele Word (wAbbreviationsGlossary). Ordinea cheilor e ordinea din glosar.
var _GLOSAR_CAT={IPC:['Concepte IPC','IPC concepts'],Germeni:['Germeni si rezistenta','Organisms and resistance'],
  Infectii:['Tipuri de infectii','Infection types'],Dispozitive:['Dispozitive invazive','Invasive devices'],
  ATB:['Antibiotice si stewardship','Antibiotics and stewardship'],Metodologie:['Metodologie','Methodology'],
  Organizatii:['Organizatii si reglementari','Organisations and regulations'],Sectii:['Sectii si spatii clinice','Wards and clinical areas']};
// 0.22 (R4, decizia userului) - intrarea PDR se scrie din xdrPdrNames (xdr.js): cele trei nume din aplicatie, fiecare cu criteriul
// lui, ca glosarul sa nu poata spune altceva decat pagina XDR. Prima fraza e cea din CPIAAM 14.12 (Magiorakos 2012); 14.12 scria
// apoi „PDR posibil”, aici numele sunt cele din xdrPdrNames („posibil PDR”). E un getter pentru ca xdr.js se incarca DUPA acest fisier.
function _glPdr(isEN){
  var b=isEN?'Pandrug-resistant: non-susceptibility to all agents in all antimicrobial categories (Magiorakos et al. 2012).':'Pandrug-Resistant (panrezistent): nesensibil la toti agentii din toate categoriile (Magiorakos 2012).';
  if(typeof xdrPdrNames!=='function')return b;
  var n=xdrPdrNames(isEN),o=isEN?'“':'„',c='”';
  return b+(isEN?' In the application, three steps: ':' In aplicatie, trei trepte: ')+[n.susp,n.pos,n.conf].map(function(x){return o+x.et+c+' — '+x.crit}).join('; ')+'.';
}
var ABBREVIATIONS=[
  // Concepte IPC
  {abbr:'CPIAAM',full:'Compartimentul de Prevenire a Infectiilor Asociate Asistentei Medicale',fullEn:'Department for the Prevention of Healthcare-Associated Infections (Romanian name of the IPC team)',cat:'IPC'},
  {abbr:'IPC',full:'Infection Prevention and Control (Prevenirea si Controlul Infectiilor)',fullEn:'Infection Prevention and Control',cat:'IPC'},
  {abbr:'IAAM',full:'Infectii Asociate Asistentei Medicale',fullEn:'Healthcare-associated infections (Romanian abbreviation, = HAI)',cat:'IPC'},
  {abbr:'HAI',full:'Healthcare-Associated Infection (echivalent international al IAAM)',fullEn:'Healthcare-Associated Infection',cat:'IPC'},
  {abbr:'PPS',full:'Point Prevalence Survey (Studiu de Prevalenta de Moment)',fullEn:'Point Prevalence Survey',cat:'IPC'},
  {abbr:'HII',full:'High Impact Interventions (interventii cu impact major) — pachete de masuri pentru dispozitive si proceduri, din programul britanic „Saving Lives”; grilele de audit din aplicatie citeaza sursa „APCI/Saving Lives”',fullEn:'High Impact Interventions — care bundles for devices and procedures from the UK “Saving Lives” programme; the audit grids in the application cite the source “APCI/Saving Lives”',cat:'IPC'},
  {abbr:'AES',full:'Expunere accidentala la sange sau alte produse biologice (intepare, taiere, stropire)',fullEn:'Accidental exposure to blood or other body fluids (needlestick, cut, splash) — Romanian abbreviation',cat:'IPC'},
  {abbr:'IGM',full:'Igiena mainilor (audit de complianta, cele 5 momente OMS)',fullEn:'Hand hygiene (compliance audit, the WHO 5 Moments) — Romanian abbreviation',cat:'IPC'},
  {abbr:'FO',full:'Foaia de observatie clinica a pacientului',fullEn:'Patient’s clinical record (medical chart) — Romanian abbreviation',cat:'IPC'},
  // Germeni si rezistente
  // v14.9 - termenii de rezistenta folositi in raportul microbiologic si pe pagina Alerte XDR, cu definitia si sursa.
  // 0.22 (R4) - lista din CPIAAM 14.12, textul romanesc cuvant cu cuvant (in afara de PDR); fullEn la fiecare intrare, scurt, cu
  // sursa langa definitie: Magiorakos et al., Clin Microbiol Infect 2012;18:268-281 (MDR, XDR, PDR; PDF in Resurse) si Reg. (UE)
  // 2026/2097, Anexa II 4.1.2 (cele trei trepte PDR, din xdrPdrNames). Nu sunt traduceri ale textului romanesc.
  // 0.22 (R4, commit separat) - DTR si markerii „-NS”, din sursele puse de user in Resurse la 07.10.2026 (pana atunci fullEn gol,
  // marcat `pendingSource`). Citatele, verbatim:
  // DTR - Kadri SS et al., Difficult-to-Treat Resistance in Gram-negative Bacteremia at 173 US Hospitals, Clin Infect Dis
  //   2018;67:1803-1814 (ciy378.pdf). Introducerea: „treatment-limiting resistance to all first-line agents, that is, all
  //   β-lactams, including carbapenems and β-lactamase inhibitor combinations, and fluoroquinolones, which can be described as
  //   difficult-to-treat resistance (DTR)”. Tabelul 1, „Proposed definition”: „Intermediate or resistant to all reported agents
  //   in carbapenem, β-lactam, and fluoroquinolone categories (including additional agents when results available)”. Nota d:
  //   „DTR assessment requires in vitro testing against ≥1 carbapenem, ≥1 extended-spectrum cephalosporin, and ≥1
  //   fluoroquinolone.” Nota e: „Intermediate or resistant to piperacillin-tazobactam and ampicillin-sulbactam (A. baumannii
  //   only) and intermediate or resistant to aztreonam (not applicable for A. baumannii). These drugs were only included in the
  //   assessment of DTR when results were reported.” Taxonii: „Escherichia coli, Enterobacter spp., Klebsiella spp.,
  //   P. aeruginosa, or A. baumannii complex”.
  // C3G-NS, CAR-NS, VAN-NS - ECDC, Point prevalence survey of healthcare-associated infections and antimicrobial use in European
  //   acute care hospitals – protocol version 6.1, Stockholm 2022, „Antimicrobial resistance phenotype”: „Report S (susceptible,
  //   standard dosing regimen), I (susceptible, increased exposure), R (resistant) or UNK (unknown) for the antimicrobial group
  //   (preferred) or for tested antimicrobials within the group. Reporting group susceptibility requires that at least one
  //   antimicrobial belonging to the group is tested.” „If several antibiotics within the group were tested (e.g. carbapenems
  //   (CAR)), then report the least susceptible result for the group (e.g. meropenem R and imipenem I, then CAR R).”
  //   „Enterobacterales (Selection: Escherichia coli, Klebsiella spp., Enterobacter spp., Proteus spp., Citrobacter spp.,
  //   Serratia spp., Morganella spp.): C3G, CAR”; „Third-generation cephalosporins (C3G): cefotaxime (CTX), ceftriaxone (CRO),
  //   ceftazidime (CAZ)”; „Carbapenems (CAR): imipenem (IPM), meropenem (MEM), doripenem (DOR)”, la Enterobacterales,
  //   „Pseudomonas aeruginosa: CAR” si „Acinetobacter spp.: CAR”; „Enterococcus spp.: GLY”, „VRE: Resistant to glycopeptides
  //   (GLY): vancomycin (VAN) or teicoplanin (TEC)”. Protocolul nu foloseste sufixul „-NS”; „nesensibil” = R sau I, din
  //   Magiorakos 2012: „non-susceptibility refers to either a resistant, intermediate or non-susceptible result obtained from in
  //   vitro antimicrobial susceptibility testing.” (la PDR, protocolul spune la fel: „R or I to all antimicrobial agents tested”).
  // 1.0 G3-c - „nesensibil” la MDR / XDR urmeaza standardul laboratorului (EUCAST: R; CLSI sau profilul: R sau I); comentariul din xdr.js
  {abbr:'MDR',full:'Multidrug-Resistant (multirezistent): nesensibil la cel putin un agent din 3 sau mai multe categorii antimicrobiene (Magiorakos et al., ECDC/CDC 2012). Un MRSA e intotdeauna MDR. Nesensibil = R cu EUCAST („I” = sensibil, expunere crescuta, Reg. (UE) 2026/2097); R sau I cu CLSI sau cand o cere profilul tarii.',fullEn:'Multidrug-resistant: acquired non-susceptibility to at least one agent in three or more antimicrobial categories; an MRSA is always considered MDR. Non-susceptible = R with EUCAST (“I” = susceptible, increased exposure, Regulation (EU) 2026/2097); R or I with CLSI or when the country profile says so. Source: Magiorakos et al., Clin Microbiol Infect 2012.',cat:'Germeni'},
  {abbr:'XDR',full:'Extensively Drug-Resistant (rezistenta extinsa): nesensibil la cel putin un agent din toate categoriile antimicrobiene, cu exceptia a cel mult doua (Magiorakos 2012). „Posibil XDR” = profil compatibil, dar antibiograma incompleta.',fullEn:'Extensively drug-resistant: non-susceptibility to at least one agent in all but two or fewer antimicrobial categories (the isolate remains susceptible to only one or two categories). Source: Magiorakos et al. 2012. “Possible XDR” in the application: compatible profile, incomplete antibiogram.',cat:'Germeni'},
  {abbr:'PDR',get full(){return _glPdr(false)},get fullEn(){return _glPdr(true)},cat:'Germeni'},   // 0.22 din xdrPdrNames
  {abbr:'DTR',full:'Difficult-to-Treat Resistance (rezistenta greu de tratat): bacterie gram-negativa nesensibila (R sau I) la TOATE antibioticele de prima linie testate — carbapeneme, alte beta-lactamice (piperacilina-tazobactam, cefalosporine cu spectru extins, aztreonam) si fluorochinolone (Kadri et al., Clin Infect Dis 2018). Folosita de ghidurile IDSA si ESCMID pentru Pseudomonas aeruginosa.',fullEn:'Difficult-to-treat resistance: gram-negative isolate intermediate or resistant to all reported agents in the carbapenem, β-lactam and fluoroquinolone categories, i.e. no active first-line agent; assessment requires testing of ≥1 carbapenem, ≥1 extended-spectrum cephalosporin and ≥1 fluoroquinolone. Defined for E. coli, Klebsiella spp., Enterobacter spp., P. aeruginosa and A. baumannii. Source: Kadri et al., Clin Infect Dis 2018;67:1803-1814 (Table 1).',cat:'Germeni'},
  {abbr:'MRSA',full:'Methicillin-Resistant Staphylococcus aureus (stafilococ auriu meticilino-rezistent)',fullEn:'Methicillin-resistant Staphylococcus aureus',cat:'Germeni'},
  {abbr:'MR-CoNS',full:'Methicillin-Resistant Coagulase-Negative Staphylococci (stafilococi coagulazo-negativi meticilino-rezistenti) — nu sunt MRSA',fullEn:'Methicillin-resistant coagulase-negative staphylococci — not MRSA',cat:'Germeni'},
  {abbr:'C3G-NS',full:'Nesensibil la cefalosporinele de generatia a III-a (cefotaxima, ceftriaxona, ceftazidima), dedus din antibiograma — marker ECDC (PPS, EARS-Net); include ESBL, AmpC si carbapenemaze',fullEn:'Third-generation cephalosporin non-susceptible: Enterobacterales isolate R or I to cefotaxime, ceftriaxone or ceftazidime (ECDC PPS marker C3G; the least susceptible result of the group counts). Sources: ECDC PPS protocol v6.1; non-susceptible = R or I, Magiorakos et al. 2012.',cat:'Germeni'},
  {abbr:'VAN-NS',full:'Nesensibil la vancomicina (enterococi), dedus din antibiograma',fullEn:'Vancomycin non-susceptible: Enterococcus spp. isolate R or I to vancomycin. The ECDC PPS marker is the glycopeptide group (GLY: vancomycin or teicoplanin) in Enterococcus spp. (VRE) and S. aureus (VRSA). Sources: ECDC PPS protocol v6.1; non-susceptible = R or I, Magiorakos et al. 2012.',cat:'Germeni'},
  {abbr:'CRE',full:'Carbapenem-Resistant Enterobacterales (Enterobacterale rezistente la carbapeneme), eticheta laboratorului',fullEn:'Carbapenem-resistant Enterobacterales — laboratory label',cat:'Germeni'},
  {abbr:'CAR-NS',full:'Carbapenem Non-Susceptible (nesensibil la carbapeneme), dedus din antibiograma — marker ECDC',fullEn:'Carbapenem non-susceptible: isolate of Enterobacterales, Pseudomonas aeruginosa or Acinetobacter spp. R or I to imipenem, meropenem or doripenem (ECDC PPS marker CAR; the least susceptible result of the group counts). Sources: ECDC PPS protocol v6.1; non-susceptible = R or I, Magiorakos et al. 2012.',cat:'Germeni'},
  {abbr:'ESBL',full:'Extended-Spectrum Beta-Lactamases (beta-lactamaze cu spectru extins) — mecanism confirmat de laborator',fullEn:'Extended-spectrum beta-lactamases — mechanism confirmed by the laboratory',cat:'Germeni'},
  {abbr:'C3G',full:'Cefalosporine de generatia a III-a (ceftriaxona, ceftazidima, cefotaxima)',fullEn:'Third-generation cephalosporins (ceftriaxone, ceftazidime, cefotaxime)',cat:'Germeni'},
  {abbr:'CPE',full:'Carbapenemase-Producing Enterobacterales (Enterobacterale producatoare de carbapenemaze) — mecanism confirmat de laborator',fullEn:'Carbapenemase-producing Enterobacterales — mechanism confirmed by the laboratory',cat:'Germeni'},
  {abbr:'VRE',full:'Vancomycin-Resistant Enterococcus (enterococ rezistent la vancomicina) — eticheta laboratorului',fullEn:'Vancomycin-resistant Enterococcus — laboratory label',cat:'Germeni'},
  // Tipuri de infectii
  {abbr:'SSI',full:'Surgical Site Infection (Infectia Situsului Chirurgical)',fullEn:'Surgical Site Infection',cat:'Infectii'},
  {abbr:'SST',full:'Skin and Soft Tissue Infection (Infectie de piele si tesut moale)',fullEn:'Skin and Soft Tissue Infection',cat:'Infectii'},
  {abbr:'ITU / UTI',full:'Infectie Tract Urinar / Urinary Tract Infection',fullEn:'Urinary Tract Infection (ITU = Romanian abbreviation)',cat:'Infectii'},
  {abbr:'PAV / VAP',full:'Pneumonie asociata ventilatiei mecanice / Ventilator-Associated Pneumonia',fullEn:'Ventilator-associated pneumonia (PAV = Romanian abbreviation)',cat:'Infectii'},
  {abbr:'IAP',full:'Intubation-Associated Pneumonia (pneumonie asociata intubatiei) — cod ECDC din fisa IAAM',fullEn:'Intubation-associated pneumonia — ECDC code used in the HAI case form',cat:'Infectii'},
  {abbr:'CAUTI',full:'Catheter-Associated Urinary Tract Infection (infectie urinara asociata sondei urinare)',fullEn:'Catheter-associated urinary tract infection',cat:'Infectii'},
  {abbr:'CLABSI',full:'Central Line-Associated Bloodstream Infection (bacteriemie asociata cateterului venos central)',fullEn:'Central line-associated bloodstream infection',cat:'Infectii'},
  {abbr:'ICD / CDI',full:'Infectie cu Clostridioides difficile / C. difficile Infection',fullEn:'Clostridioides difficile infection (ICD = Romanian abbreviation)',cat:'Infectii'},
  {abbr:'BSI',full:'Bloodstream Infection (infectie sanguina / bacteriemie)',fullEn:'Bloodstream infection',cat:'Infectii'},
  // Dispozitive invazive
  {abbr:'CVP',full:'Cateter Venos Periferic',fullEn:'Peripheral Venous Catheter',cat:'Dispozitive'},
  {abbr:'CVC',full:'Cateter Venos Central',fullEn:'Central Venous Catheter',cat:'Dispozitive'},
  {abbr:'IOT',full:'Intubatie Oro-Traheala',fullEn:'Orotracheal Intubation',cat:'Dispozitive'},
  {abbr:'SNG',full:'Sonda Nazo-Gastrica',fullEn:'Nasogastric Tube',cat:'Dispozitive'},
  {abbr:'SUV',full:'Sonda Urinara Vezicala',fullEn:'Urinary Bladder Catheter',cat:'Dispozitive'},
  // Antibiotice si stewardship
  {abbr:'AMS',full:'Antimicrobial Stewardship (utilizare judicioasa antibiotice)',fullEn:'Antimicrobial Stewardship (judicious use of antibiotics)',cat:'ATB'},
  {abbr:'DDD',full:'Defined Daily Dose (Doza Zilnica Definita — OMS)',fullEn:'Defined Daily Dose (WHO)',cat:'ATB'},
  {abbr:'AWaRe',full:'Access / Watch / Reserve — clasificare WHO antibiotice',fullEn:'Access / Watch / Reserve — WHO antibiotic classification',cat:'ATB'},
  {abbr:'ATC',full:'Anatomical Therapeutic Chemical (cod international medicament)',fullEn:'Anatomical Therapeutic Chemical (international drug code)',cat:'ATB'},
  {abbr:'J01',full:'Grupa ATC a antibioticelor de uz sistemic',fullEn:'ATC group of antibacterials for systemic use',cat:'ATB'},
  {abbr:'AMU',full:'Antimicrobial Use (utilizarea antimicrobienelor, indicator din studiul PPS)',fullEn:'Antimicrobial use (indicator of the point prevalence survey)',cat:'ATB'},
  {abbr:'EUCAST',full:'European Committee on Antimicrobial Susceptibility Testing — standardul european de interpretare a antibiogramei',fullEn:'European Committee on Antimicrobial Susceptibility Testing — the European standard for interpreting antibiograms',cat:'ATB'},
  {abbr:'CLSI',full:'Clinical and Laboratory Standards Institute — standardul american de interpretare a antibiogramei',fullEn:'Clinical and Laboratory Standards Institute — the American standard for interpreting antibiograms',cat:'ATB'},
  // Metodologie autocontrol
  {abbr:'ATP',full:'Adenozin Trifosfat (bioluminescenta pentru verificare rapida curatenie)',fullEn:'Adenosine Triphosphate (bioluminescence for rapid cleaning verification)',cat:'Metodologie'},
  {abbr:'RLU',full:'Relative Light Units (unitate masura bioluminescenta ATP)',fullEn:'Relative Light Units (ATP bioluminescence unit)',cat:'Metodologie'},
  {abbr:'SHA',full:'Solutie Hidroalcoolica (dezinfectant maini)',fullEn:'Alcohol-based hand rub (hand disinfectant)',cat:'Metodologie'},
  {abbr:'EPP',full:'Echipament de protectie personala (halat, manusi, masca, boneta)',fullEn:'Personal Protective Equipment, PPE (gown, gloves, mask, cap)',cat:'Metodologie'},
  {abbr:'OD',full:'Observatie Directa',fullEn:'Direct Observation',cat:'Metodologie'},
  {abbr:'FR / SP',full:'Frecare (cu SHA) / Spalare (apa+sapun) — metode igiena maini',fullEn:'Hand rubbing (with alcohol-based rub) / Hand washing (soap and water) — hand hygiene methods',cat:'Metodologie'},
  // Organizatii si reglementari
  {abbr:'WHO / OMS',full:'World Health Organization / Organizatia Mondiala a Sanatatii',fullEn:'World Health Organization (OMS = Romanian abbreviation)',cat:'Organizatii'},
  {abbr:'ECDC',full:'European Centre for Disease Prevention and Control',fullEn:'European Centre for Disease Prevention and Control',cat:'Organizatii'},
  {abbr:'INSP',full:'Institutul National de Sanatate Publica (Romania)',fullEn:'National Institute of Public Health (Romania)',cat:'Organizatii'},
  {abbr:'ANMCS',full:'Autoritatea Nationala de Management al Calitatii in Sanatate',fullEn:'National Authority for Quality Management in Health Care (Romania)',cat:'Organizatii'},
  {abbr:'DSP',full:'Directia de Sanatate Publica judeteana sau a municipiului Bucuresti',fullEn:'County or Bucharest Public Health Directorate (Romania)',cat:'Organizatii'},
  {abbr:'MS',full:'Ministerul Sanatatii (Romania)',fullEn:'Ministry of Health (Romania)',cat:'Organizatii'},
  {abbr:'APCI',full:'Asociatia pentru Prevenirea si Controlul Infectiilor (Romania) — apci.ro',fullEn:'Association for Infection Prevention and Control (Romania) — apci.ro',cat:'Organizatii'},
  {abbr:'ESAC-Net',full:'European Surveillance of Antimicrobial Consumption Network (ECDC)',fullEn:'European Surveillance of Antimicrobial Consumption Network (ECDC)',cat:'Organizatii'},
  // Sectii si spatii clinice
  {abbr:'BO',full:'Bloc Operator',fullEn:'Operating Theatre',cat:'Sectii'},
  {abbr:'ATI',full:'Anestezie si Terapie Intensiva',fullEn:'Anaesthesia and Intensive Care (ICU)',cat:'Sectii'},
  {abbr:'UPU / CPU',full:'Unitate Primiri Urgente / Compartiment Primiri Urgente',fullEn:'Emergency Department / Emergency Unit (ED)',cat:'Sectii'},
  {abbr:'RMFB',full:'Recuperare, Medicina Fizica si Balneologie',fullEn:'Rehabilitation, Physical Medicine and Balneology',cat:'Sectii'},
  {abbr:'OG',full:'Obstetrica-Ginecologie',fullEn:'Obstetrics and Gynaecology',cat:'Sectii'},
  {abbr:'NN',full:'Neonatologie',fullEn:'Neonatology',cat:'Sectii'},
  {abbr:'ORL',full:'Otorinolaringologie',fullEn:'Otorhinolaryngology (ENT)',cat:'Sectii'}
];

// v0.15 EU - valorile de referinta si glosarul dupa editie (COUNTRY.methods; in editia RO listele sunt goale).
// `null` scoate valoarea: fara referinta, raportul arata „—”, nu o comparatie cu o cifra nationala straina cititorului.
(function(){
  var M=(typeof COUNTRY!=='undefined'&&COUNTRY.methods)||{};
  (M.benchmarks||[]).forEach(function(o){
    var c=BENCHMARKS[o[0]];if(!c)return;
    if(o[2]===null)delete c[o[1]];else c[o[1]]=o[2];
  });
  if((M.glossaryRemove||[]).length)ABBREVIATIONS=ABBREVIATIONS.filter(function(a){return M.glossaryRemove.indexOf(a.abbr)<0});
  (M.glossaryAdd||[]).forEach(function(a){ABBREVIATIONS.push(a)});
})();
// 1.0 G0-f (F3, corectia lui G0-c N8 si G0-e B11) - glosarul urmeaza LIMBA interfetei, nu profilul: in engleza ies abrevierile romanesti pe
// care interfata englezeasca nu le foloseste si intra cele englezesti pe care le foloseste (UTI, VAP, CDI, PVC — codurile ECDC ale fisei —,
// HR / HW — fisa si rapoartele de igiena a mainilor); in romana glosarul ramane al textului romanesc (ICD, UPU / CPU, FO, ITU, CVP, AES …).
// Se aplica in _bmApply (la fiecare schimbare de limba: toggleLang -> saveCfg -> _cfgRefresh), sub listele profilului: profilul RO readuce
// abrevierile romanesti si in engleza, unde codurile CRIn-CVP ale fisei fig2 le folosesc. Verificarea pe captura: glossary_use.js.
var GLOSSARY_EN={
  remove:['IAAM','WHO / OMS','AES','IGM','FO','ITU / UTI','PAV / VAP','ICD / CDI','CVP','IOT','SNG','SUV','SHA','EPP','OD','BO','ATI','UPU / CPU','RMFB','OG','NN','ORL','FR / SP'],
  add:[
    {abbr:'WHO',full:'Organizatia Mondiala a Sanatatii (World Health Organization)',fullEn:'World Health Organization',cat:'Organizatii'},
    {abbr:'UTI',full:'Infectie de tract urinar (Urinary Tract Infection)',fullEn:'Urinary tract infection',cat:'Infectii'},
    {abbr:'VAP',full:'Pneumonie asociata ventilatiei mecanice (Ventilator-Associated Pneumonia)',fullEn:'Ventilator-associated pneumonia',cat:'Infectii'},
    {abbr:'CDI',full:'Infectie cu Clostridioides difficile (C. difficile Infection)',fullEn:'Clostridioides difficile infection',cat:'Infectii'},
    {abbr:'PVC',full:'Cateter venos periferic (Peripheral Venous Catheter)',fullEn:'Peripheral venous catheter',cat:'Dispozitive'},
    {abbr:'HR / HW',full:'Frecare cu solutie hidroalcoolica / Spalare cu apa si sapun (Hand rubbing / Hand washing)',fullEn:'Hand rubbing (with alcohol-based handrub) / Hand washing (soap and water) — hand hygiene methods (WHO)',cat:'Metodologie'}
  ]
};
// 0.28 - profilul de tara (profile.js) se aplica PESTE starea editiei de mai sus, de fiecare data din aceeasi copie, ca o
// schimbare de profil sa nu se adune peste cea veche. _bmApply(rows, add, remove) e chemat de _profileRefresh; fara profil
// (si in editia RO) listele sunt goale si BENCHMARKS / ABBREVIATIONS raman exact cele de mai sus.
var _BM_EDITION=(function(){var o={};Object.keys(BENCHMARKS).forEach(function(c){o[c]={};Object.keys(BENCHMARKS[c]).forEach(function(k){o[c][k]=BENCHMARKS[c][k]})});return o})();
var _ABBR_EDITION=ABBREVIATIONS.slice();
// 0.39 T3 (D2-a) - APCI e in glosar dupa editie + profil (editia RO o are; editia EU o scoate, profilul RO o readuce). Un singur predicat,
// citit de intrarea HII si de referintele itemilor HII din audituri (_audRef): fara APCI in glosar, sursa grilelor se citeaza „Saving Lives”,
// exact cum e citata azi, fara „APCI/”. Intrarea din _ABBR_EDITION nu se atinge (o copie), ca profilul sa o poata readuce.
function _apciOn(){return (ABBREVIATIONS||[]).some(function(a){return String(a.abbr).toLowerCase()==='apci'})}
function _glApciHii(){if(_apciOn())return;
  ABBREVIATIONS=ABBREVIATIONS.map(function(a){return a.abbr!=='HII'?a:Object.assign({},a,{full:String(a.full).replace('„APCI/Saving Lives”','„Saving Lives”'),
    fullEn:String(a.fullEn).replace('“APCI/Saving Lives”','“Saving Lives”')})})}
_glApciHii();
// rows: [{indicator:'cat.cheie', value, unit, source, comparator}] — valoarea profilului, scrisa ca atare in ambele limbi.
// Intrarea e noua (fara `interpret`, ale carui praguri sunt ale valorii vechi); unitatea si comparatia lipsa vin din editie.
function _bmApply(rows,add,remove,srcDefault){
  Object.keys(_BM_EDITION).forEach(function(c){var t=BENCHMARKS[c];Object.keys(t).forEach(function(k){delete t[k]});
    Object.keys(_BM_EDITION[c]).forEach(function(k){t[k]=_BM_EDITION[c][k]})});
  (rows||[]).forEach(function(r){var p=String(r.indicator).split('.'),t=BENCHMARKS[p[0]];if(!t)return;
    // 0.40 M5b (O3) - unitRo / sourceRo (optionale) se afiseaza in romana; fara ele, valoarea englezeasca in ambele limbi (regula 0.28)
    var b=_BM_EDITION[p[0]][p[1]]||{},u=r.unit||b.unit||'',s=r.source||srcDefault||'';
    t[p[1]]={value:r.value,unit:r.unitRo||u,unitEn:r.unit||b.unitEn||u,source:r.sourceRo||s,sourceEn:s,comparator:r.comparator||b.comparator||'max'};
    if(r.year!=null)t[p[1]].year=r.year;   // 0.42 (E1) - anul datelor, din randul profilului (fara el, niciun an: nu se ia anul editiei)
  });
  var rm=(remove||[]).map(function(x){return String(x).toLowerCase()});
  var _en=typeof CFG!=='undefined'&&CFG.lang==='en';   // 1.0 G0-f (F3): lista limbii, sub profil
  var base=_en?_ABBR_EDITION.filter(function(a){return GLOSSARY_EN.remove.indexOf(a.abbr)<0}).concat(GLOSSARY_EN.add):_ABBR_EDITION;
  ABBREVIATIONS=base.filter(function(a){return rm.indexOf(String(a.abbr).toLowerCase())<0});
  (add||[]).forEach(function(a){
    ABBREVIATIONS=ABBREVIATIONS.filter(function(x){return String(x.abbr).toLowerCase()!==String(a.abbr).toLowerCase()});
    ABBREVIATIONS.push({abbr:a.abbr,full:a.nameRo||a.name,fullEn:a.name,cat:a.category});   // 0.40 M5b (O2): nameRo doar in romana
  });
  _glApciHii();   // 0.39 T3
}

// 0.35 - o valoare de referinta citita direct (nu comparata): intrarea din BENCHMARKS sau null cand editia sau profilul a scos-o.
// Cititorii scriu cheia literal (bmVal('atb','esac_country_access')): testul PROFILE_BM_KEYS ii gaseste dupa ea.
function bmVal(cat,key){var b=(BENCHMARKS[cat]||{})[key];return b&&b.value!=null&&isFinite(b.value)?b:null}
// 0.35 (B5) - linia de referinta de sub un card sau un tabel: „Reference: 7.1% (ECDC PPS 2022-2023 — EU/EEA)”, text gri, fara prag si fara
// culoare. Mereu pornita (D3; 0.40 M7: methods.bmRefLines a iesit odata cu editia RO). Valoarea vine din BENCHMARKS, deci
// din editie sau din profilul tarii (bmVal). `what` = ce masoara, cand nu se vede din loc (randurile EARS-Net).
function bmRefText(cat,key,isEN,what){
  var b=bmVal(cat,key);if(!b)return '';
  var u=(isEN?b.unitEn:'')||b.unit||'',src=(isEN?b.sourceEn:'')||b.source||'',v=b.value;
  var val=(b.op?b.op+' ':'')+(typeof fnd==='function'?fnd(v,v%1?1:0):String(v))+(u==='%'?'%':(u?' '+u:''));   // 1.0 G3-d (b2): `op` („≥”) la o tinta
  return (isEN?'Reference':'Referinta')+(what?', '+what:'')+': '+val+(src?(src.indexOf('(')>=0?' — '+src:' ('+src+')'):'');
}
function bmRefLine(cat,key,isEN,what){var t=bmRefText(cat,key,isEN,what);return t?'<div class="ks">'+esc(t)+'</div>':''}
function bmRefParas(cat,key,isEN,what){var t=bmRefText(cat,key,isEN,what);return t?[wP(t,{size:16,italics:true})]:[]}
// Helper — compare user value cu benchmark, returneaza evaluare
function bm_compare(category,key,value){
  var isEN=CFG.lang==='en';
  var b=(BENCHMARKS[category]||{})[key];
  if(!b||value==null||isNaN(value))return null;
  if(isEN)b=Object.assign({},b,{unit:b.unitEn||b.unit,source:b.sourceEn||b.source});
  var delta=value-b.value;
  var pct=b.value!==0?Math.round(delta/b.value*1000)/10:0;
  var better;
  if(b.comparator==='max')better=value<=b.value;
  else if(b.comparator==='min')better=value>=b.value;
  else better=Math.abs(pct)<=10;
  // 1.0 G0-e (C16): „beyond threshold” / „peste prag” se scria si pentru o valoare SUB o tinta minima (Access 56,4 % fata de 60 %); acum dupa sens
  var interpret=b.interpret?b.interpret(value):(isEN?(better?'compliant':(b.comparator==='min'?'below target':b.comparator==='max'?'above limit':'outside range'))
    :(better?'conform':(b.comparator==='min'?'sub tinta':b.comparator==='max'?'peste prag':'in afara intervalului')));
  return{
    benchmark:b,userValue:value,delta:delta,pctDelta:pct,better:better,interpret:interpret,
    statusIcon:better?'\u2713':'',   // 0.33 (D5): in Word fara semnul de avertisment; interpretarea spune singura
    statusColor:better?palDoc('ok'):palDoc('alarm'),
    deltaArrow:delta>0?'\u25B2':delta<0?'\u25BC':'\u2192',
    vsText:isEN?(better?'below/within the reference limit':(b.comparator==='min'?'below the reference value':'beyond the reference limit')):(better?'sub/in limita de referinta':(b.comparator==='min'?'sub valoarea de referinta':'peste limita de referinta'))
  };
}
// Returneaza textul formatat pentru narrative: "vs INSP 3.5‰ (+0.2‰, ±5%)"
function bm_text(category,key,value){
  var c=bm_compare(category,key,value);if(!c)return '';
  var b=c.benchmark;
  return 'vs '+b.source.split('—')[0].trim()+' '+b.value+b.unit+' ('+(c.delta>=0?'+':'')+c.delta.toFixed(1)+b.unit+', '+(c.pctDelta>=0?'+':'')+c.pctDelta+'%) — '+c.vsText;
}
