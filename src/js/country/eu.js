// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════════════════
// IPC Manager — Edition configuration: European Union (EU/EEA)
// ═════════════════════════════════════════════════════════════════════════
// 0.40 M7: singura editie. Pana la 0.39 avea perechea country/ro.js (editia RO, etalonul de regresie fata de CPIAAM);
// Romania e acum o tara ca oricare alta: valorile ei sunt in profiles/RO.json (profilul de tara), nu intr-un fisier de editie.
// Implicitul de aici = ECDC / UE; ce difera de la tara la tara vine din profil (cpv, methodOf).
// ═════════════════════════════════════════════════════════════════════════

const COUNTRY = {
  code: 'EU',
  name: 'Uniunea Europeana',
  nameEn: 'European Union',

  // ── Identitatea editiei ──
  // Toate numele difera de CPIAAM Management: cele doua aplicatii pot sta pe acelasi domeniu (crstefan-lab.github.io)
  // fara sa-si imparta baza de date, cheile din localStorage sau cache-urile service worker-ului.
  app: {
    name: 'IPC Manager',
    shortName: 'IPC Manager',
    description: 'IPC Manager — infection prevention and control management for hospitals',
    manifestDescription: 'Infection prevention and control management for hospitals',
    htmlLang: 'en',
    defaultLang: 'en',
    unitName: 'IPC Team',
    // 0.39 T4b (D4) - numele echipei in textele care in editia RO spun „CPIAAM”: nominativ, genitiv, forma scurta.
    // In romana dupa limba interfetei (_euRo), in engleza „IPC team” in toate trei.
    get teamName(){ return _euRo() ? 'echipa de prevenire a infectiilor' : 'IPC team'; },
    get teamNameGen(){ return _euRo() ? 'echipei de prevenire a infectiilor' : 'IPC team'; },
    get teamNameShort(){ return _euRo() ? 'echipa PCI' : 'IPC team'; },
    homeUrl: 'https://crstefan-lab.github.io/eu-ipc-manager/',   // aplicatia construita de GitHub Actions din repo-ul public (0.44, D1 = V3)
    sourceUrl: 'https://github.com/crstefan-lab/eu-ipc-manager',   // 0.44 (P3, D1 = V3): sursa publica (EUPL-1.2 art. 5); About, termenii, antetul dist
    contactEmail: 'cpiaam.app@gmail.com',
    // G0 (13.12.2026) - identitatea scrisa in fisierul de sincronizare si in backup-uri (campul `app`, sync.js: syncFileStamp / syncFileOwner).
    // Nu se schimba niciodata: dupa ea un calculator recunoaste fisierul ca fiind al acestei aplicatii.
    fileAppId: 'ipc-manager',
    dbName: 'IPCM1',
    fileHandleDbName: 'IPCM_FH',
    storagePrefix: 'ipcm_',
    cachePrefix: 'ipcm',
    filePrefix: 'IPCM',
    htmlFileName: 'IPC_Manager.html',
    dataFileName: 'IPCM_data.json',
    reportFileTag: ''          // R5 (0d) - fara eticheta: Raport_Anual_<an>.docx in romana, ca Annual_Report_<an>.docx in engleza
  },

  // ── Sabloane de structuri pentru wizard (pasul 2) ──
  // Fara id-uri: config.js le pune la incarcare (genId e in core.js, care se incarca dupa acest fisier).
  // `type` ramane cheia interna: 'sectie' = ward, 'compartiment' = unit.
  sectionTemplates: {
    general:{label:'Spital general tip',labelEn:'Typical general hospital',sections:[
      {name:'Internal Medicine',code:'IM',beds:50},{name:'General Surgery',code:'GS',beds:30},
      {name:'Obstetrics and Gynaecology',code:'OBG',beds:20},{name:'Paediatrics',code:'PAED',beds:20},
      {name:'Orthopaedics and Traumatology',code:'ORTH',beds:18},{name:'ENT',code:'ENT',beds:9},
      {name:'Rehabilitation',code:'REH',beds:15},{name:'Intensive Care Unit',code:'ICU',beds:6,type:'compartiment'},
      {name:'Neurology',code:'NEU',beds:20},{name:'Operating Theatre',code:'OT',beds:0,type:'compartiment'},
      {name:'Emergency Department',code:'ED',beds:0,type:'compartiment'}]},
    regional:{label:'Spital regional tip',labelEn:'Typical regional / teaching hospital',sections:[
      {name:'Internal Medicine I',code:'IM1',beds:60},{name:'Internal Medicine II',code:'IM2',beds:40},
      {name:'General Surgery I',code:'GS1',beds:40},{name:'General Surgery II',code:'GS2',beds:30},
      {name:'Obstetrics and Gynaecology',code:'OBG',beds:30},{name:'Paediatrics',code:'PAED',beds:30},
      {name:'Orthopaedics and Traumatology',code:'ORTH',beds:25},{name:'ENT',code:'ENT',beds:15},
      {name:'Ophthalmology',code:'OPH',beds:15},{name:'Urology',code:'URO',beds:20},
      {name:'Dermatology',code:'DERM',beds:15},{name:'Neurology',code:'NEU',beds:25},
      {name:'Intensive Care Unit',code:'ICU',beds:12,type:'compartiment'},{name:'Cardiology',code:'CARD',beds:30},
      {name:'Neonatology',code:'NEO',beds:15,type:'compartiment'},{name:'Rehabilitation',code:'REH',beds:20},
      {name:'Operating Theatre',code:'OT',beds:0,type:'compartiment'},{name:'Emergency Department',code:'ED',beds:0,type:'compartiment'}]}
  },

  // ── Moneda afisata langa sume ──
  // EUR implicit (decizia userului, 02.10.2026). Statele din afara zonei euro (RO, PL, CZ, HU, SE, DK, BG) isi pun
  // moneda in Configurare (CFG.currency, methods.currencySetting); campurile salvate raman oricum doar numere.
  currency: 'EUR',

  // ── Termeni folositi DOAR in textele in engleza ──
  // Formularile generice pentru un spital din orice stat membru (profilul tarii le poate inlocui).
  termsEn: {
    nationalId: 'national ID number',
    currentOrder: 'national regulations',
    disinfectionOrder: 'national disinfection guidelines',
    // v0.17 - pragul de 3 cazuri vine din ordinul romanesc; in UE e doar un prag de alerta obisnuit
    outbreakThreshold: 'is a usual alert threshold, not a European rule'
  },

  // ── Referinte legale ──
  // Confirmate de user (13.10.2026, DECIZII_CONTINUT_2026-10-13.md, B8). Nu exista un ordin european unic pentru prevenirea
  // infectiilor: unde editia RO citeaza Ord. 1101/2016, editia EU trimite la ghidurile nationale,
  // cu Recomandarea Consiliului 2009/C 151/01 ca baza europeana. Deseurile au echivalent real in
  // dreptul UE (Directiva-cadru + Lista europeana a deseurilor, aceleasi coduri 18 01 xx).
  // v0.11 - in modul romanesc al editiei EU, referintele europene apar in romana (inainte ramaneau in engleza in
  // mijlocul frazei romanesti: „Coduri conform Directive 2008/98/EC”). Sunt getter-e: limba se citeste la folosire,
  // nu la incarcare (CFG nu exista inca atunci), iar in afara aplicatiei (build.js) ies in engleza.
  regulations: {
    get mainOrder(){ return _euRo() ? 'ghidurile nationale de prevenire a infectiilor' : 'national IPC guidelines'; },
    get mainOrderFull(){ return _euRo() ? 'Ghidurile nationale de prevenire si control al infectiilor' : 'National infection prevention and control guidelines'; },
    get mainOrderLong(){ return _euRo() ? 'Ghidurile nationale de prevenire si control al infectiilor (Recomandarea Consiliului 2009/C 151/01)' : 'National infection prevention and control guidelines (Council Recommendation 2009/C 151/01)'; },

    get wasteOrder(){ return _euRo() ? 'Directiva 2008/98/CE' : 'Directive 2008/98/EC'; },
    get wasteOrderFull(){ return _euRo() ? 'Directiva 2008/98/CE si Lista europeana a deseurilor (Decizia 2000/532/CE)' : 'Directive 2008/98/EC and the European List of Waste (Decision 2000/532/EC)'; },
    // R5 (0c) - actele din introducerea glosarului din rapoartele Word; aceleasi trei ca textul englezesc (mainOrder,
    // termsEn.disinfectionOrder, wasteOrder), ca editia EU in romana sa nu citeze ordinele romanesti.
    get glossaryLaws(){ return _euRo() ? 'ghidurile nationale de prevenire a infectiilor; ghidurile nationale de dezinfectie; Directiva 2008/98/CE' : 'national IPC guidelines; national disinfection guidelines; Directive 2008/98/EC'; },

    // v0.15 - baza europeana a supravegherii (decizia userului, punctul c): langa ghidurile nationale si Recomandarea
    // Consiliului, regulamentul privind amenintarile transfrontaliere si definitiile de caz din regulamentul de punere in aplicare.
    get surveillanceBasis(){ return _euRo() ? 'Regulamentul (UE) 2022/2371 si Regulamentul de punere in aplicare (UE) 2026/2097' : 'Regulation (EU) 2022/2371 and Commission Implementing Regulation (EU) 2026/2097'; },

    get ppsMethodology(){ return _euRo() ? 'protocolul ECDC PPS 6.1' : 'ECDC PPS protocol 6.1'; },
    get ppsMethodologyFull(){ return _euRo() ? 'Studiul de prevalenta de moment ECDC al infectiilor asociate asistentei medicale si al consumului de antimicrobiene in spitalele europene pentru pacienti acuti — protocolul, versiunea 6.1' : 'ECDC point prevalence survey of healthcare-associated infections and antimicrobial use in European acute care hospitals — protocol version 6.1'; }
  },

  // ── Autoritati ──
  // Denumiri generice: fiecare stat are propria autoritate (Gesundheitsamt, ARS, GGD, HSE ...).
  // „Public Health" tine locul lui „DSP" in propozitii de tipul „Raportat la DSP".
  authorities: {
    get ministryShort(){ return _euRo() ? 'MS' : 'MoH'; },
    get ministryName(){ return _euRo() ? 'Ministerul Sanatatii' : 'Ministry of Health'; },
    get publicHealth(){ return _euRo() ? 'institutul de sanatate publica' : 'NPHI'; },
    get publicHealthFull(){ return _euRo() ? 'Institutul national de sanatate publica' : 'National public health institute'; },
    get accreditation(){ return _euRo() ? 'organismul de acreditare' : 'accreditation body'; },
    get accreditationFull(){ return _euRo() ? 'Organismul national de acreditare in sanatate' : 'National healthcare accreditation body'; },
    get publicHealthDir(){ return _euRo() ? 'autoritatea de sanatate publica' : 'Public Health'; },
    get publicHealthDirFull(){ return _euRo() ? 'Autoritatea regionala de sanatate publica' : 'Regional public health authority'; },
    // 0.39 T2 - formele romanesti cerute de fraza (phDir, profile.js): genitivul, dupa un substantiv („registrul …”, „raportarea …”; ca
    // _MAg din manual_eu.js), si eticheta scurta (coloana, filtru, insigna; D1). In engleza aceeasi forma ca publicHealthDir.
    get publicHealthDirAttr(){ return _euRo() ? 'autoritatii de sanatate publica' : 'Public Health'; },
    get publicHealthDirLabel(){ return _euRo() ? 'Sanatate publica' : 'Public Health'; },
    get environment(){ return _euRo() ? 'agentia de mediu' : 'environmental agency'; }
  },

  // ── Raportari ──
  reporting: {
    get ppsDestination(){ return _euRo() ? 'coordonatorul national PPS (pentru ECDC)' : 'the national PPS coordinator (for ECDC)'; },
    ppsSubmissionTool: 'HelicsWin.Net',
    get monthlyReportRecipient(){ return _euRo() ? 'autoritatea de sanatate publica' : 'Public Health'; }
  },

  // ── Reguli de continut care difera intre editii (v0.15) ──
  // Deciziile userului (02.10.2026, „aprob 0.15 si 0.16 cum le-ai propus”), pe planul din 01.10.2026:
  //   b1 fisa de caz IAAM pe campurile ECDC / Reg. (UE) 2026/2097, nu pe Figura 2 a ordinului romanesc;
  //   b2 incadrarea ICD dupa protocolul ECDC (externare cu 4-12 saptamani inainte = nedeterminat, si la debutul in spital);
  //   b3 valorile de referinta europene (ECDC PPS 2022-2023, EARS-Net 2023) in locul celor INSP / ANMCS;
  //   b4 in Calendar doar raportarile europene, plus ce adauga spitalul;
  //   b5 ghidul de biocide (scris pe Ord. 1761/2021) ascuns pana la o versiune pe Reg. (UE) 528/2012 + EN 14885;
  //   b6 la expunerile accidentale, referinta e Directiva 2010/32/UE; campurile raman.
  methods: {
    haiCaseForm: 'ecdc',
    cdi: 'ecdc',
    biocideGuide: false,
    aes: 'eu',
    wasteNationalNotes: false,
    // punctul c: moneda implicita EUR, cu setare pe spital (Configurare → Informatii spital) pentru statele din afara zonei euro.
    // 0.40 M7: reportingTemplates, currencySetting, aiNationalContext, bmRefLines si countryProfile au iesit odata cu editia RO: in singura
    // editie ramasa erau constante (termenele europene + cele din profil, moneda pe spital, prompturile din profil, liniile de referinta, profilul).
    // Valori verificate pe documentele din Resurse (0.43 S, 03.11.2026; la 0.15 prin cautare web):
    //   ECDC PPS 2022-2023 (raportul de supraveghere): „The prevalence of patients with at least one HAI in the EU/EEA sample was 7.1%
    //   (country range: 3.1–13.8%)”; „The prevalence of patients receiving at least one antimicrobial in the EU/EEA sample was 35.5%
    //   (country range 20.8–56.5%)”;
    //   EARS-Net, Annual Epidemiological Report for 2025 (date 2025; 1.0 G4-a, 02.12.2026; Resurse: EARS-Net-AER-2026.pdf, md5 44083737…),
    //   Table 8b, p. 31, „Total number of invasive isolates tested (n) and percentages of isolates with AMR phenotype, by bacterial species and
    //   antimicrobial group/agent, population-weighted EU/EEA mean and trend and 2025 EU/EEA country range, 2021–2025”, coloana 2025, verbatim:
    //     „Staphylococcus aureus  MRSA  … 98 312  14.2  104 483  14.1  ↓*”;
    //     „Klebsiella pneumoniae  Carbapenem (imipenem/meropenem) resistance  … 62 151  11.3  66 620  12.0  ↑  0.0-69.7”.
    //   Pana la 1.0: raportul pentru 2024 (date 2024), 14,2 % / 11,3 % — aceleasi cifre in coloana 2024 a tabelului de acum; pana la 0.42: date
    //   2023, 15,8 % / 13,3 %, fara document in Resurse.
    //   Pragurile nationale (INSP, ANMCS, media spitalelor municipale) nu au echivalent european si se scot: `null` = fara valoare de
    //   referinta, deci raportul nu mai compara cu o cifra romaneasca.
    benchmarks: [
      ['iaam','rate_per_1000',null],
      ['iaam','mdr_percent',null],
      ['iaam','mrsa_percent',{value:14.1,year:2025,unit:'%',source:'ECDC, EARS-Net AER 2025 (date 2025), media UE/SEE ponderata pe populatie (izolate invazive)',sourceEn:'ECDC, EARS-Net AER 2025 (2025 data), EU/EEA population-weighted mean (invasive isolates)',comparator:'max'}],
      ['iaam','car_ns_kpn_percent',{value:12.0,year:2025,unit:'%',source:'ECDC, EARS-Net AER 2025 (date 2025), K. pneumoniae rezistenta la carbapeneme, media UE/SEE ponderata pe populatie (izolate invazive)',sourceEn:'ECDC, EARS-Net AER 2025 (2025 data), carbapenem-resistant K. pneumoniae, EU/EEA population-weighted mean (invasive isolates)',comparator:'max'}],
      ['pps','hai_prevalence',{value:7.1,unit:'%',source:'ECDC PPS 2022-2023 — UE/SEE',sourceEn:'ECDC PPS 2022-2023 — EU/EEA',comparator:'max'}],
      ['pps','amu_prevalence',{value:35.5,unit:'%',source:'ECDC PPS 2022-2023 — UE/SEE',sourceEn:'ECDC PPS 2022-2023 — EU/EEA',comparator:'max'}],
      ['autocontrol','overall_conformity',null],
      ['deseuri','kg_per_patient_day',null],
      // 0.35 (A3) - media ESAC-Net a tarii: editia EU arata doar media UE/SEE; profilul tarii o pune la loc (profiles/RO.json)
      ['atb','esac_country_ddd1000',null],
      ['atb','esac_country_access',null],
      ['atb','esac_country_watch',null],
      ['atb','esac_country_reserve',null]
      // 1.0 G3-b (S4): focare_per_year, documented_indication, dangerous_percent, avg_compliance si cele doua „tinte OMS” de igiena a
      // mainilor (hand_hygiene_compliance, igm_compliance; 0.35 B5) au iesit din BENCHMARKS (fara cititor), deci si randurile lor de aici
    ],
    // 0.35 (A4) - CPIAAM si IAAM sunt denumirile romanesti ale echipei si ale infectiilor: ies din glosarul EU (Ajutor, Raportul
    // Anual) si revin prin profilul Romaniei (profiles/RO.json, glossaryAdd).
    // 0.39 T3 (D2-a) - APCI (asociatia romaneasca) iese la fel; textul HII si referintele itemilor HII citeaza atunci „Saving Lives” (_apciOn).
    // 1.0 G0-f (F3): IAAM si „WHO / OMS” raman in glosarul interfetei romanesti, care le foloseste („Cazuri IAAM”, „Metodologie OMS”); in engleza
    // ies, iar „WHO” intra (GLOSSARY_EN, benchmarks.js). Glosarul englezesc ramane cel de la 0.35 (A4).
    glossaryRemove: ['INSP','ANMCS','DSP','MS','CPIAAM','APCI'],
    glossaryAdd: [
      {abbr:'EARS-Net',full:'European Antimicrobial Resistance Surveillance Network (ECDC)',fullEn:'European Antimicrobial Resistance Surveillance Network (ECDC)',cat:'Organizatii'},
      {abbr:'EU / EEA',full:'Uniunea Europeana / Spatiul Economic European',fullEn:'European Union / European Economic Area',cat:'Organizatii'}
    ],
    // 0.21 (R3) - numarul national de identificare NU se citeste la import: data nasterii si sexul vin doar din coloanele lor
    // („Data nasterii” / „Date of birth”, „Sex”). Decodarea CNP-ului e o regula romaneasca (profiles/RO.json, methods.labIdDobSex).
    labIdDobSex: null,
    // 0.35 (B6) - regula „XDR confirmat si suspiciunea de PDR se raporteaza la un singur caz” (din editia RO) ramane implicita; profilul de
    // tara o poate opri (methods.xdrReportSingleCase=false: se raporteaza ca focar). C. auris ramane raportabil mereu (decizia D6).
    xdrReportSingleCase: true,
    // 1.0 G3-c (D-I1) - „I” la MDR / XDR dupa standardul laboratorului (EUCAST: doar R; CLSI: R sau I); 'nonsusceptible' doar prin profil
    amrClassI: 'standard'
  },

  // ── Focare (0.28): pragul de semnalare automata (cazuri cu acelasi germen, in aceeasi sectie). Pragul pus de spital
  // (CFG.foc_min_cazuri) il bate; in editia EU il poate da si profilul de tara (focMinCazuri, focare.js).
  outbreak: {
    minCases: 3
  },

  // ── Planul anual: rubrica de viza a autoritatii de sanatate publica pe coperta (actele de baza: lista plan.basis din profil). ──
  plan: {
    visa: false
  },

  // ── Asistentul AI (0.28): fraza cu reperele nationale. Goala aici; in editia EU o scrie profilul de tara. ──
  ai: {
    nationalContext: ''
  },

  // ── Protectia datelor (0.26): implicitele cardului „Protectia datelor” din Configurare. Editia europeana porneste fara
  // numarul foii de observatie si fara statusul vaccinal HVB la expuneri (minimizarea datelor); spitalul le poate porni.
  dataProtection: {
    useFoNumber: false,
    recordHbvStatus: false
  }
};
// Limba aplicatiei la momentul folosirii (vezi getter-ele de mai sus).
function _euRo(){ return typeof CFG !== 'undefined' && !!CFG && CFG.lang === 'ro'; }

// Expose globally (CPIAAM modules use window.COUNTRY)
if (typeof window !== 'undefined') window.COUNTRY = COUNTRY;
