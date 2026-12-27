// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════════════════
// IPC Manager — profilul de tara (0.28)
// ═════════════════════════════════════════════════════════════════════════
// Editia EU = ECDC implicit + profil de tara + configurarea spitalului (Principii EU, b). Profilul e un fisier de date
// completat pe ecran (Configurare → Tara), exportat si importat ca JSON, sincronizat ca un singur obiect: CFG.country_profile.
// 0.40 M7: editia RO (care nu folosea profilul) a iesit; fara profil completat, cpv() intoarce COUNTRY (implicitul european).
//
// Reguli (decizii ale userului, 10.10.2026):
// - o singura schema (PROFILE_SCHEMA), folosita de card (campurile), de validarea la import si de export;
// - un camp intra in schema doar daca aplicatia il citeste undeva; explicatia lui spune unde apare;
// - valorile se scriu doar in engleza, cu numele actelor cum sunt citate oficial; apar asa cum sunt scrise, in ambele limbi
//   ale interfetei;
// - sinonimele pentru importuri (denumiri de antibiotice, capete de coloana) NU intra aici (1.1).
// ═════════════════════════════════════════════════════════════════════════

var PROFILE_FORMAT='IPCM-country-profile';
// 2 (0.40 M2): sectiunea `methods` (regulile de metoda). O versiune mai veche a aplicatiei refuza fisierul cu mesajul „scris de o versiune
// mai noua”, nu cu o lista de chei necunoscute.
var PROFILE_SCHEMA_VERSION=2;

// Indicatorii cu valoare de referinta afisata: cei 9 din tabelul „Referinta” din rapoartele Word (wBenchmarkPanel); de la 0.35 (A3)
// media ESAC-Net a tarii (pagina Consum si Word-ul consumului, bmVal) si (B5) liniile de referinta (bmRefLine / bmRefParas: cardurile PPS,
// tabelul EARS-Net din raportul microbiologic, Word-ul IGM). Restul valorilor din BENCHMARKS nu au cititor, deci nu intra in profil.
var PROFILE_BM_KEYS=['iaam.rate_per_1000','iaam.mdr_percent','autocontrol.overall_conformity','autocontrol.atp_conformity',
  'autocontrol.uv_pass_rate','deseuri.kg_per_patient_day',   // 1.0 G3-d (b2): atb.aware_access (60 %) a iesit
  'atb.esac_country_ddd1000','atb.esac_country_access','atb.esac_country_watch','atb.esac_country_reserve',
  'iaam.mrsa_percent','iaam.car_ns_kpn_percent','pps.hai_prevalence','pps.amu_prevalence','audituri.hand_hygiene_target',
  'activity.occupancy_high'];   // 0.43 (T1, D9): tinta aplicatiei, schimbata de spital prin profil
// 0.42 (E1, D7) - valorile de referinta europene (media UE/SEE ESAC-Net) au cititor (Consum, Word-ul consumului), dar nu sunt nationale: nu intra
// in PROFILE_BM_KEYS, deci un profil de tara nu le poate schimba. Testul schemei le accepta doar din lista asta.
var BM_EU_ONLY=['atb.esac_eu_ddd1000','atb.esac_eu_access','atb.access_global'];   // 1.0 G3-d (b2): tinta globala ONU (70 %)
var PROFILE_BM_LABEL={
  'iaam.rate_per_1000':['Rata IAAM /1000 zile-pacient','HAI rate /1000 patient-days'],
  'iaam.mdr_percent':['% MDR din total IAAM','% MDR of all HAI'],
  'autocontrol.overall_conformity':['Conformitate autocontrol microbiologic','Microbiological QC compliance'],
  'autocontrol.atp_conformity':['Conformitate ATP','ATP compliance'],
  'autocontrol.uv_pass_rate':['Rata trecere UV','UV pass rate'],
  'deseuri.kg_per_patient_day':['Deseuri kg / om-zi','Waste kg / patient-day'],
  // 0.42 (E1, D4–D5) - DDD pe total (comunitar + spital), procentele AWaRe pe sectorul spitalicesc (pana la 0.41 toate „comunitar”)
  'atb.esac_country_ddd1000':['ESAC-Net, media tarii: DDD/1000 locuitori/zi (total: comunitar + spital)','ESAC-Net, country mean: DDD/1000 inhabitants/day (total: community + hospital)'],
  'atb.esac_country_access':['ESAC-Net, media tarii: % Access (sector spitalicesc)','ESAC-Net, country mean: % Access (hospital sector)'],
  'atb.esac_country_watch':['ESAC-Net, media tarii: % Watch (sector spitalicesc)','ESAC-Net, country mean: % Watch (hospital sector)'],
  'atb.esac_country_reserve':['ESAC-Net, media tarii: % Reserve (sector spitalicesc)','ESAC-Net, country mean: % Reserve (hospital sector)'],
  'iaam.mrsa_percent':['MRSA, % R (izolate invazive)','MRSA, % R (invasive isolates)'],
  'iaam.car_ns_kpn_percent':['K. pneumoniae rezistenta la carbapeneme, % R (izolate invazive)','Carbapenem-resistant K. pneumoniae, % R (invasive isolates)'],
  'pps.hai_prevalence':['PPS: prevalenta IAAM','PPS: HAI prevalence'],
  'pps.amu_prevalence':['PPS: prevalenta consumului de antimicrobiene','PPS: antimicrobial use prevalence'],
  'audituri.hand_hygiene_target':['Igiena mainilor: tinta de conformitate','Hand hygiene: compliance target'],
  'activity.occupancy_high':['Grad de ocupare a paturilor: pragul de ocupare ridicata','Bed occupancy: high-occupancy threshold']
};
// Frecventele raportarilor din profil (vocabularul fisierului) → cheile din Calendar (calendar.js).
var PROFILE_FREQ={weekly:'saptamanal',monthly:'lunar',quarterly:'trimestrial',annual:'anual'};
var PROFILE_GLOSS_CATS=['IPC','Germeni','Infectii','Dispozitive','ATB','Metodologie','Organizatii','Sectii'];

// Verificarea unui rand de raportare, peste campurile lui: ziua unei raportari saptamanale e 1-7, luna se da doar la cele anuale.
// Intoarce [cod eroare, camp] sau null.
function _pfReportRow(r){
  if(r.frequency==='weekly'&&r.day!=null&&r.day>7)return ['weekday','day'];
  if(r.frequency!=='annual'&&r.month!=null)return ['month','month'];
  return null;
}

// Tipuri: str (text pe un rand), text (mai multe randuri), date (AAAA-LL-ZZ), int, num, bool, enum, list (randuri cu campuri),
// strlist (lista de texte). `where` = unde apare valoarea (din inventarul cititorilor, 0.28 pasul 0), ro / en.
var PROFILE_SCHEMA=[
  {id:'identity',label:['Profilul','Profile'],fields:[
    {key:'meta.country',type:'str',max:2,re:/^[A-Z]{2}$/,label:['Tara (cod ISO, 2 litere)','Country (ISO code, 2 letters)'],
      where:['Numele fisierului exportat si id-urile raportarilor generate in Calendar.','The exported file name and the ids of the reports generated in the Calendar.']},
    {key:'meta.name',type:'str',max:80,label:['Numele profilului','Profile name'],where:['Cardul Tara (profilul activ).','The Country card (active profile).']},
    // 0.40 M5b (O5) - numele tarii (aceeasi forma in ambele limbi): eticheta mediei ESAC-Net a tarii in Word-ul consumului („Romania media”)
    {key:'meta.countryName',type:'str',max:60,label:['Numele tarii','Country name'],where:['Word-ul consumului de antibiotice: eticheta mediei ESAC-Net a tarii (fara nume: codul tarii).','The antibiotic consumption Word report: the label of the country ESAC-Net mean (without a name: the country code).']},
    {key:'meta.author',type:'str',max:80,label:['Autor','Author'],where:['Cardul Tara (profilul activ).','The Country card (active profile).']},
    {key:'meta.date',type:'date',label:['Data','Date'],where:['Cardul Tara (profilul activ).','The Country card (active profile).']},
    {key:'meta.sources',type:'text',max:1000,label:['Surse','Sources'],where:['Cardul Tara: de unde vin valorile (acte, rapoarte nationale).','The Country card: where the values come from (legal acts, national reports).']}
  ]},
  {id:'authorities',label:['Autoritati','Authorities'],fields:[
    {key:'authorities.publicHealth',type:'str',max:60,label:['Institutul national de sanatate publica (scurt)','National public health institute (short)'],
      where:['Sursa valorilor de referinta din profil (tabelul „Referinta” din rapoartele Word), cand randul nu are sursa lui.','The source of the profile reference values (the “Reference” table of the Word reports) when a row has no source of its own.']},
    {key:'authorities.publicHealthDir',type:'str',max:60,label:['Autoritatea regionala de sanatate publica (scurt)','Regional public health authority (short)'],
      where:['Pagina XDR (registrul, alertele, legenda), Autocontrol (filtrul si coloana probelor trimise), Calendar (destinatari), Statistici, Rapoarte (PV), importul de laborator.',
             'The XDR page (register, alerts, legend), Quality control (filter and column of the samples sent), Calendar (recipients), Hospital statistics, Reports (minutes), the laboratory import.']},
    {key:'authorities.accreditation',type:'str',max:60,label:['Organismul de acreditare (scurt)','Accreditation body (short)'],
      where:['Referintele itemilor de audit, raportul de igiena a mainilor, Rapoarte, Calendar (destinatari), promptul AI (autocontrol).',
             'Audit item references, the hand hygiene report, Reports, Calendar (recipients), the AI prompt (quality control).']},
    {key:'authorities.environment',type:'str',max:60,label:['Agentia de mediu (scurt)','Environmental agency (short)'],
      where:['Calendar (lista de destinatari ai unei raportari).','Calendar (recipient list of a report).']}
    // 0.39 T8 (D5-a) - termsEn.regional a iesit: singurul cititor e ramura cu regulile RO a Expunerilor (aes.js), iar editia EU are methods.aes='eu'
    // din 0.35, deci campul nu mai avea cititor in editia care foloseste profilul (regula 0.28).
  ]},
  {id:'legal',label:['Referinte legale','Legal references'],fields:[
    {key:'regulations.mainOrder',type:'str',max:80,label:['Reglementarea principala (scurt)','Main regulation (short)'],
      where:['Referintele itemilor de audit, Expuneri accidentale, ghidul de biocide, Raportul Anual, PV-ul, introducerea glosarului.','Audit item references, Accidental exposures, the biocide guide, the Annual Report, the minutes, the glossary introduction.']},
    {key:'regulations.mainOrderLong',type:'str',max:200,label:['Reglementarea principala (lung)','Main regulation (long)'],
      where:['PV-ul (Rapoarte).','The minutes (Reports).']},
    {key:'termsEn.currentOrder',type:'str',max:120,label:['Reglementarea care fixeaza termenele (in fraza)','Regulation that sets the reporting deadlines (in a sentence)'],
      where:['Calendar: mesajul despre raportarile create din profil (si, in regulile romanesti, butonul de termene, Ajutorul, manualul).','Calendar: the message about the reports created from the profile (and, under the Romanian rules, the deadlines button, Help, the manual).']},
    {key:'regulations.wasteOrder',type:'str',max:80,label:['Reglementarea deseurilor (scurt)','Waste regulation (short)'],
      where:['Deseuri (recipiente), referintele itemilor de audit, ghidul de biocide, PV-ul, introducerea glosarului, promptul AI (deseuri).','Waste (containers), audit item references, the biocide guide, the minutes, the glossary introduction, the AI prompt (waste).']},
    {key:'regulations.wasteOrderFull',type:'str',max:200,label:['Reglementarea deseurilor (intreg)','Waste regulation (full)'],
      where:['Configurare, cardul Coduri deseuri.','Settings, the Waste codes card.']},
    {key:'regulations.surveillanceBasis',type:'str',max:200,label:['Baza legala a supravegherii','Legal basis of surveillance'],
      where:['PV-ul (Rapoarte).','The minutes (Reports).']},
    {key:'termsEn.disinfectionOrder',type:'str',max:120,label:['Ghidul de dezinfectie','Disinfection guideline'],
      where:['Biocide (protocol), ghidul de biocide, Rapoarte, introducerea glosarului.','Biocides (protocol), the biocide guide, Reports, the glossary introduction.']},
    {key:'termsEn.nationalId',type:'str',max:80,label:['Numele numarului national de identificare','Name of the national identification number'],
      where:['Importul de laborator (previzualizarea si nota de protectia datelor).','The laboratory import (preview and data protection note).']},
    {key:'regulations.ppsMethodology',type:'str',max:120,label:['Metodologia PPS','PPS methodology'],
      where:['Raportul PPS Word.','The PPS Word report.']},
    {key:'reporting.ppsDestination',type:'str',max:120,label:['Destinatarul datelor PPS','Recipient of the PPS data'],
      where:['Raportul PPS Word.','The PPS Word report.']}
  ]},
  {id:'reports',label:['Raportari nationale','National reporting calendar'],fields:[
    {key:'reports',type:'list',max:40,unique:'name',rowCheck:_pfReportRow,label:['Raportari','Reports'],
      where:['Calendar, Termene: devin raportari repetitive la salvarea profilului (se schimba din profil; un rand scos isi sterge termenele viitoare nefinalizate).','Calendar, Deadlines: they become recurring reports when the profile is saved (change them in the profile; a removed row deletes its future unfinished deadlines).'],
      item:[
        {key:'name',type:'str',max:120,req:true,label:['Denumire','Name']},
        {key:'recipient',type:'str',max:80,label:['Destinatar','Recipient']},
        {key:'frequency',type:'enum',values:['weekly','monthly','quarterly','annual'],req:true,label:['Frecventa','Frequency']},
        {key:'day',type:'int',min:1,max:31,label:['Ziua (saptamanal: 1 = luni ... 7 = duminica)','Day (weekly: 1 = Monday ... 7 = Sunday)']},
        {key:'month',type:'int',min:1,max:12,label:['Luna (doar anual)','Month (annual only)']},
        {key:'notes',type:'text',max:400,label:['Note','Notes']}
      ]}
  ]},
  {id:'benchmarks',label:['Valori de referinta','Reference values'],fields:[
    {key:'benchmarks',type:'list',max:PROFILE_BM_KEYS.length,unique:'indicator',label:['Valori de referinta','Reference values'],
      where:['Tabelul „Referinta” din rapoartele Word (Raportul Anual, consumul de antibiotice, deseurile) si media ESAC-Net a tarii (procentele AWaRe pe sectorul spitalicesc, DDD pe total), cu anul datelor, langa media UE/SEE (pagina Consum si Word-ul consumului); liniile „Referinta” de sub cardurile PPS, din tabelul EARS-Net al raportului microbiologic si din Word-ul IGM.','The “Reference” table of the Word reports (Annual Report, antibiotic consumption, waste) and the country ESAC-Net mean (AWaRe percentages for the hospital sector, DDD for total care), with the data year, next to the EU/EEA mean (Consumption page and the consumption Word report); the “Reference” lines under the PPS cards, in the EARS-Net table of the microbiology report and in the hand hygiene Word reports.'],
      item:[
        {key:'indicator',type:'enum',values:PROFILE_BM_KEYS,req:true,label:['Indicator','Indicator']},
        {key:'value',type:'num',req:true,label:['Valoare','Value']},
        {key:'unit',type:'str',max:30,label:['Unitate','Unit']},
        {key:'source',type:'str',max:160,label:['Sursa','Source']},
        {key:'comparator',type:'enum',values:['max','min','near'],label:['Comparatie','Comparison']},
        // 0.40 M5b (O3) - exceptie declarata de la regula 0.28 (valorile in engleza, la fel in ambele limbi): unitatea si sursa in romana,
        // optionale, afisate doar in romana (rapoartele Word in modul romanesc)
        {key:'unitRo',type:'str',max:30,label:['Unitate in romana (optional)','Unit in Romanian (optional)']},
        {key:'sourceRo',type:'str',max:160,label:['Sursa in romana (optional)','Source in Romanian (optional)']},
        // 0.42 (E1) - anul datelor (optional), scris langa valoare: media ESAC-Net a tarii (linia de sub graficul ESAC, Word-ul consumului)
        {key:'year',type:'int',min:1990,max:2100,label:['Anul datelor (optional)','Data year (optional)']}
      ]}
  ]},
  {id:'glossary',label:['Glosar','Glossary'],fields:[
    {key:'glossaryAdd',type:'list',max:60,unique:'abbr',label:['Abrevieri de adaugat','Abbreviations to add'],
      where:['Glosarul din Ajutor, din Raportul Anual si din raportul microbiologic.','The glossary in Help, in the Annual Report and in the microbiology report.'],
      item:[
        {key:'abbr',type:'str',max:20,req:true,label:['Abreviere','Abbreviation']},
        {key:'name',type:'str',max:160,req:true,label:['Denumire','Name']},
        {key:'category',type:'enum',values:PROFILE_GLOSS_CATS,req:true,label:['Categorie','Category']},
        // 0.40 M5b (O2) - exceptie declarata de la regula 0.28, doar pentru glosar: denumirea in romana, optionala, afisata doar in romana
        {key:'nameRo',type:'str',max:160,label:['Denumire in romana (optional)','Name in Romanian (optional)']}
      ]},
    {key:'glossaryRemove',type:'strlist',max:60,itemMax:20,label:['Abrevieri de scos','Abbreviations to remove'],
      where:['Aceleasi glosare.','The same glossaries.']}
  ]},
  {id:'defaults',label:['Implicite','Defaults'],fields:[
    {key:'dataProtection.useFoNumber',type:'bool',label:['Numarul foii de observatie (implicit)','Medical record number (default)'],
      where:['Implicitul cardului „Protectia datelor”; alegerea spitalului din card il bate.','The default of the “Data protection” card; the hospital choice in that card overrides it.']},
    {key:'dataProtection.recordHbvStatus',type:'bool',label:['Statusul vaccinal HVB la expuneri (implicit)','Hepatitis B vaccination status at exposures (default)'],
      where:['Implicitul cardului „Protectia datelor”; alegerea spitalului din card il bate.','The default of the “Data protection” card; the hospital choice in that card overrides it.']},
    {key:'currency',type:'str',max:10,label:['Moneda (implicit)','Currency (default)'],
      where:['Sumele din Biocide, Deseuri si rapoarte; moneda aleasa de spital in Informatii o bate.','Amounts in Biocides, Waste and reports; the currency chosen by the hospital in Information overrides it.']}
  ]},
  {id:'outbreak',label:['Focare si asistentul AI','Outbreaks and AI assistant'],fields:[
    {key:'outbreak.minCases',type:'int',min:2,max:10,label:['Pragul de focar (cazuri)','Outbreak threshold (cases)'],
      where:['Detectia automata a focarelor, Ajutor, manualul; pragul pus de spital in Informatii il bate.','Automatic outbreak detection, Help, the manual; the threshold set by the hospital in Information overrides it.']},
    {key:'termsEn.outbreakThreshold',type:'str',max:160,label:['Despre prag (continuarea frazei „Pragul de N cazuri ...”)','About the threshold (continues “The N-case threshold ...”)'],
      where:['Ajutor (Cum declar un focar?) si manualul, in engleza.','Help (How do I declare an outbreak?) and the manual, in English.']},
    {key:'ai.nationalContext',type:'text',max:600,label:['Context national pentru asistentul AI','National context for the AI assistant'],
      where:['Promptul analizei AI a IAAM, dupa reperele europene.','The prompt of the HAI AI analysis, after the European benchmarks.']}
  ]},
  // Planul anual (plan_doc.js): pe ce acte se sprijina si daca are rubrica de viza. Exceptie declarata de la regula 0.28, ca la glosar:
  // numele si textul in romana, optionale, afisate doar in romana.
  {id:'plan',label:['Planul anual','Annual plan'],fields:[
    {key:'plan.basis',type:'list',max:10,unique:'name',label:['Baza planului anual (acte)','Basis of the annual plan (acts)'],
      where:['Planul anual (Word), capitolul „Scop si baza”; fara randuri: cadrul general european. Cadrul OMS se scrie mereu.','The annual plan (Word), chapter “Purpose and basis”; without rows: the general European framework. The WHO framework is always listed.'],
      item:[
        {key:'name',type:'str',max:120,req:true,label:['Actul','Act']},
        {key:'text',type:'text',max:400,req:true,label:['Ce cere','What it requires']},
        {key:'nameRo',type:'str',max:120,label:['Actul in romana (optional)','Act in Romanian (optional)']},
        {key:'textRo',type:'text',max:400,label:['Ce cere, in romana (optional)','What it requires, in Romanian (optional)']}
      ]},
    {key:'plan.visa',type:'bool',label:['Rubrica de viza a autoritatii de sanatate publica pe planul anual','Endorsement box of the public health authority on the annual plan'],
      where:['Coperta planului anual (Word); se poate schimba pentru fiecare plan.','The cover of the annual plan (Word); it can be changed for each plan.']}
  ]},
  // 0.40 (M3, D5) - numele echipei in texte, in formele cerute de fraza (_team, helpers.js), si eticheta din numele Raportului Anual si al
  // PV-ului. Toate trei formele sau niciuna (V7). Fara profil: cele ale editiei (COUNTRY.app, prin PROFILE_PATH_ALIAS).
  {id:'team',label:['Echipa','Team'],fields:[
    {key:'team.name',type:'str',max:80,label:['Numele echipei (subiect; dupa „la”, „catre”)','Team name (as subject; after a preposition)'],
      where:['Textele paginilor si ale documentelor care numesc echipa: Rapoarte (titluri, PV-ul), Instruire, Configurare (personalul), FAQ-ul, manualul.','Page and document texts that name the team: Reports (titles, the minutes), Training, Settings (staff), the FAQ, the manual.']},
    {key:'team.nameGen',type:'str',max:80,label:['Numele echipei, la genitiv („sedinta …”, „seful …”)','Team name, genitive (“the meeting of …”)'],
      where:['Aceleasi texte, in romana, dupa un substantiv; in engleza la fel ca numele.','The same texts, in Romanian after a noun; in English the same as the name.']},
    {key:'team.nameShort',type:'str',max:40,label:['Numele echipei, scurt (titluri, etichete, semnaturi)','Team name, short (titles, labels, signatures)'],
      where:['Titlurile documentelor, semnaturile, rolul „Coordonator …”.','Document titles, signatures, the “Coordinator …” role.']},
    {key:'team.fileTag',type:'str',max:30,re:/^[A-Za-z0-9_-]+$/,label:['Eticheta din numele fisierelor (Raport Anual, PV), in romana','Tag in the file names (Annual Report, minutes), in Romanian'],
      where:['Numele fisierelor Word ale Raportului Anual si ale PV-ului in romana: eticheta sta intre „Raport_” si an; gol = fara eticheta.','The file names of the Annual Report and minutes Word files in Romanian: the tag goes between “Raport_” and the year; empty = no tag.']}
  ]},
  // 0.40 (M2) - regulile de metoda (methodOf, profile.js). Valori dintr-o lista inchisa a nucleului: implicitul european sau metodologia
  // nationala scrisa in cod, cu numele tarii in eticheta (azi doar Romania). O metodologie noua = cod nou in nucleu + o valoare noua aici.
  // `vlabels` = eticheta fiecarei valori in card si in mesajele validarii. Combinatiile refuzate: PROFILE_REQUIRES (mai jos).
  {id:'methods',label:['Metode','Methods'],fields:[
    {key:'methods.haiCaseForm',type:'enum',values:['ecdc','fig2'],label:['Fisa de caz IAAM','HAI case form'],
      vlabels:{ecdc:['campurile ECDC (implicitul european)','the ECDC case fields (European default)'],fig2:['Romania — Figura 2 (fisa nationala)','Romania — Figure 2 (national case form)']},
      where:['Fisa de caz din IAAM (documentul Word) si manualul.','The case form in HAI (the Word document) and the manual.']},
    {key:'methods.cdi',type:'enum',values:['ecdc','national'],label:['Incadrarea cazurilor ICD','CDI case classification'],
      vlabels:{ecdc:['protocolul ECDC v2.4 (implicitul european)','the ECDC protocol v2.4 (European default)'],national:['Romania — metodologia nationala de supraveghere a ICD','Romania — national CDI surveillance methodology']},
      where:['Registrul ICD (originea, recidiva, sinteza spitalului, fisa de caz), Ajutor si manualul.','The CDI register (origin, recurrence, hospital summary, case form), Help and the manual.']},
    {key:'methods.aes',type:'enum',values:['eu','ro'],label:['Expunerile accidentale','Accidental exposures'],
      vlabels:{eu:['Directiva 2010/32/UE (implicitul european)','Directive 2010/32/EU (European default)'],ro:['Romania — circuitul fisei din Ord. 1101/2016, Anexa 3','Romania — the form circuit of Order 1101/2016, Annex 3']},
      where:['Expuneri accidentale (fisa, raportul anual, textele paginii), Ajutor si manualul.','Accidental exposures (the form, the annual report, the page texts), Help and the manual.']},
    {key:'methods.biocideGuide',type:'bool',label:['Romania — ghidul tiparibil de biocide (scris pe Ord. 1761/2021)','Romania — printable biocide guide (written on Order 1761/2021)'],
      where:['Biocide (butonul ghidului, nota sabloanelor de protocol), Rapoarte (cardul ghidului) si manualul.','Biocides (the guide button, the note on the protocol templates), Reports (the guide card) and the manual.']},
    {key:'methods.wasteNationalNotes',type:'bool',label:['Romania — notele nationale la codurile de deseuri (18 01 08* / 18 01 09)','Romania — national notes on the waste codes (18 01 08* / 18 01 09)'],
      where:['Deseuri (nota de sub cod), Configurare (cardul Coduri deseuri) si manualul.','Waste (the note under the code), Settings (the Waste codes card) and the manual.']},
    {key:'methods.labIdDobSex',type:'enum',values:['cnp'],label:['Data nasterii si sexul din numarul national, la importul de laborator','Date of birth and sex from the national number, at the laboratory import'],
      vlabels:{'':['nu','no'],cnp:['Romania — din CNP (CNP-ul nu se pastreaza)','Romania — from the CNP (the CNP is not kept)']},
      where:['Importul de laborator (coloana numarului, previzualizarea, nota de protectia datelor), pagina Securitate, Ajutor si manualul.','The laboratory import (the number column, the preview, the data protection note), the Security page, Help and the manual.']}
  ]},
  // 0.35 (B6) - regula de raportare a XDR / suspiciunii de PDR (xdrSingleCase, xdr.js)
  {id:'xdr',label:['Alerte XDR','XDR alerts'],fields:[
    {key:'methods.xdrReportSingleCase',type:'bool',label:['XDR confirmat si suspiciunea de PDR se raporteaza la un singur caz','Confirmed XDR and suspected PDR are reported on a single case'],
      where:['Pagina XDR (ce se raporteaza, legenda, cardul „De raportat”, motivul din registru si din exportul lui) si manualul. Debifat: XDR si suspiciunea de PDR raman in registru si se raporteaza ca focar; Candida auris se raporteaza la un singur caz oricum.',
             'The XDR page (what is reported, the legend, the “To report” card, the reason in the register and in its export) and the manual. Unticked: XDR and suspected PDR stay in the register and are reported as an outbreak; Candida auris is reported on a single case anyway.']},
    // 1.0 G3-c (D-I1) - „I” la clasificarea MDR / XDR (amrClassIRule, xdr.js). Clasa PDR si „posibil PDR” raman pe R sau I.
    {key:'methods.amrClassI',type:'enum',values:['standard','nonsusceptible'],label:['„I” la clasificarea MDR / XDR','“I” in the MDR / XDR classification'],
      vlabels:{standard:['dupa standardul laboratorului: EUCAST doar R, CLSI R sau I (implicitul european)','by the laboratory standard: EUCAST R only, CLSI R or I (European default)'],
        nonsusceptible:['„I” mereu nesensibil (Magiorakos 2012 citit literal)','“I” always non-susceptible (Magiorakos 2012 read literally)']},
      where:['Clasificarea MDR / XDR (pagina XDR, registrul, raportul microbiologic, sugestia MDR din fisa IAAM), nota de metoda, Ajutor si manualul.',
             'The MDR / XDR classification (XDR page, register, microbiology report, the MDR suggestion in the HAI case form), the method note, Help and the manual.']}
  ]}
];

// ── Citirea ──
function profileActive(){
  if(typeof CFG==='undefined'||!CFG)return null;
  var p=CFG.country_profile;return (p&&typeof p==='object'&&!Array.isArray(p))?p:null;
}
// 0.40 (M3) - o cheie de profil care in COUNTRY sta sub alt nume: numele echipei sunt in COUNTRY.app (0.39 T4b), langa identitatea
// editiei, dar in profil au sectiunea lor (team.*). cpv, cardul (valoarea editiei, cu gri) si profile_from_ro.js trec prin aceeasi harta.
var PROFILE_PATH_ALIAS={'team.name':'app.teamName','team.nameGen':'app.teamNameGen','team.nameShort':'app.teamNameShort','team.fileTag':'app.reportFileTag'};
function _countryPath(path){path=PROFILE_PATH_ALIAS[path]||path;var o=(typeof COUNTRY!=='undefined')?COUNTRY:undefined;var ks=String(path).split('.');
  for(var i=0;i<ks.length;i++){if(o==null)return undefined;o=o[ks[i]]}return o}
function _pvFilled(v){return typeof v==='string'?v.trim()!=='':typeof v==='number'?isFinite(v):typeof v==='boolean'}
// cpv('authorities.publicHealthDir'): valoarea din profil daca e completata, altfel cea din COUNTRY (getter-ele editiei EU dau
// textul in limba interfetei). In editia RO intoarce mereu COUNTRY.
function cpv(path){
  var p=profileActive();
  if(p&&_pvFilled(p[path]))return typeof p[path]==='string'?p[path].trim():p[path];
  return _countryPath(path);
}
// Listele profilului (raportari, valori de referinta, glosar): [] fara profil.
// 0.40 (M1) - o regula de metoda (COUNTRY.methods.<cheie>) se citeste doar prin methodOf: valoarea din profil (methods.<cheie>, cand
// schema o are si profilul o completeaza), altfel cea a editiei. Codul regulilor ramane in nucleu (fisa Figura 2, ICD-ul national, AES
// pe ordinul national, ghidul de biocide, CNP); profilul alege doar care porneste. Listele (benchmarks, glossary*) raman citite
// direct, declarate in test; cheile de editie (reportingTemplates, currencySetting, aiNationalContext, bmRefLines, countryProfile) au iesit la M7.
function methodOf(k){return cpv('methods.'+k)}
function profileList(key){var p=profileActive();return (p&&Array.isArray(p[key]))?p[key]:[]}
// Doar valoarea completata in profil (undefined altfel), pentru locurile unde fara profil textul ramane cel vechi al editiei
// (o fraza romaneasca scrisa in cod, nu o valoare din COUNTRY).
// 0.39 T2 - autoritatea de sanatate publica in ramurile romanesti, in forma ceruta de fraza: 'n' baza (dupa „la”, „cu”, „fara”,
// „anunta”), 'a' genitivul (dupa un substantiv: „registrul …”, „raportarea …”), 'l' eticheta (coloana, filtru, insigna). In editia RO
// toate dau „DSP” (ro.js), deci textul ramane byte cu byte. Profilul tine o singura forma, nedeclinata (asa apare si in engleza), deci cu
// profil completat toate formele sunt valoarea lui; formele nu intra in PROFILE_SCHEMA.
function phDir(f){var o=profileOverride('authorities.publicHealthDir');if(o!==undefined)return o;
  return _countryPath(f==='a'?'authorities.publicHealthDirAttr':f==='l'?'authorities.publicHealthDirLabel':'authorities.publicHealthDir')}
// 0.39 T5 - un act sau o institutie romaneasca pomenita in textul romanesc al unui modul (tiparul MAN_IF, 0.23): cand valoarea de tara
// (profilul completat, altfel editia) e termenul editiei RO, ramane textul romanesc vechi, byte cu byte („Ord. MS 1226/2012”, nu
// „OMS 1226/2012”); altfel valoarea (in editia EU fara profil, getter-ul dupa limba din eu.js). _roTermOn = doar comparatia, pentru un
// text care nu are echivalent in afara editiei RO (se scoate).
function _roTermOn(path,termRO){return cpv(path)===termRO}
function _roTerm(path,termRO,textRO){var v=cpv(path);return v===termRO?textRO:v}
function profileOverride(path){var p=profileActive();if(p&&_pvFilled(p[path]))return typeof p[path]==='string'?p[path].trim():p[path];return undefined}
// Valoarea din COUNTRY in ambele limbi ale interfetei ([ro, en]); getter-ele editiei EU citesc CFG.lang la folosire. Pentru textele
// fixate la incarcare (referintele itemilor de audit), ca sa le recunoastem in orice limba au fost scrise.
function _countryBoth(path){
  if(typeof CFG==='undefined'||!CFG)return [_countryPath(path)];
  var old=CFG.lang,out=[];
  try{CFG.lang='ro';out.push(_countryPath(path));CFG.lang='en';out.push(_countryPath(path))}finally{CFG.lang=old}
  return out;
}
// Actele din introducerea glosarului (rapoartele Word), in modul romanesc. Fara profil: COUNTRY.regulations.glossaryLaws (in editia
// RO, ordinele romanesti cu numele lor intreg); cu profil, aceleasi trei acte ca textul englezesc, fiecare din profil sau din editie.
function glossaryLaws(){
  var p=profileActive();
  if(!p||!['regulations.mainOrder','termsEn.disinfectionOrder','regulations.wasteOrder'].some(function(k){return _pvFilled(p[k])}))return COUNTRY.regulations.glossaryLaws;
  return [cpv('regulations.mainOrder'),cpv('termsEn.disinfectionOrder'),cpv('regulations.wasteOrder')].join('; ');
}
// Ce aplica profilul peste starea editiei (chemat de _cfgRefresh dupa incarcarea si dupa fiecare salvare a configurarii):
// valorile de referinta si glosarul (benchmarks.js). Moneda o reciteste _curRefresh (core.js), tot prin cpv.
function _profileRefresh(){
  if(typeof _bmApply!=='function')return;
  // Sursa implicita a unui rand fara sursa: institutul national din profil, altfel numele profilului.
  var p=profileActive(),src=profileOverride('authorities.publicHealth')||(p&&_pvFilled(p['meta.name'])?p['meta.name'].trim():'');
  _bmApply(profileList('benchmarks'),profileList('glossaryAdd'),profileList('glossaryRemove'),src);
}

// ── Raportarile din profil → sabloane de termen in Calendar (0.28, punctul 4) ──
// Id stabil: aceeasi tara si aceeasi denumire dau acelasi id pe orice calculator (doua calculatoare care salveaza acelasi profil
// scriu aceeasi inregistrare, iar sincronizarea le uneste). Doua FNV-1a pe 32 de biti, cu seminte diferite = 16 cifre hex.
function _pfHash(s){var a=0x811c9dc5,b=0x050c5d1f;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);a=Math.imul(a^c,0x01000193)>>>0;b=Math.imul(b^c,0x01000193)>>>0;b^=b>>>13}
  return ('0000000'+a.toString(16)).slice(-8)+('0000000'+b.toString(16)).slice(-8)}
function profileReportId(country,name){return 'dlp_'+_pfHash(String(country||'XX').toUpperCase()+'|'+String(name||'').trim().replace(/\s+/g,' ').toLowerCase())}
// Sablonul (store `deadlines`) pentru un rand de raportare: frecventa in cheile Calendarului; saptamanal: ziua 1 = luni -> day_of_week 0;
// lunar / trimestrial / anual: ziua lunii (15 cand lipseste, ca in Calendar); anual: si luna (month_of_year, 12 cand lipseste).
function profileReportTemplate(r,country){
  var f=PROFILE_FREQ[r.frequency];
  var t={id:profileReportId(country,r.name),name:String(r.name).trim().replace(/\s+/g,' '),recipient:r.recipient||'',frequency:f,status:'neinceput',observations:r.notes||'',_isTemplate:true,url:'',due_date:''};
  if(f==='saptamanal'){t.day_of_week=(r.day>=1&&r.day<=7)?r.day-1:0;t.active_months=[]}
  else{t.day_of_month=r.day||15;if(f==='anual')t.month_of_year=r.month||12}
  return t;
}

// ── Schema: cautare si curatare ──
function profileField(key){for(var g=0;g<PROFILE_SCHEMA.length;g++){var fs=PROFILE_SCHEMA[g].fields;for(var i=0;i<fs.length;i++)if(fs[i].key===key)return fs[i]}return null}
function profileKeys(){var a=[];PROFILE_SCHEMA.forEach(function(g){g.fields.forEach(function(f){a.push(f.key)})});return a}

// Verifica o valoare fata de definitia ei. Intoarce [valoare curatata, eroare|null]. Gol = necompletat (nu e eroare).
function _pfCheck(f,v){
  if(v===undefined||v===null)return [undefined,null];
  switch(f.type){
    case 'str':case 'text':
      if(typeof v!=='string')return [undefined,'type'];
      var s=f.type==='str'?v.trim():v.replace(/\r\n/g,'\n').trim();
      if(s.length>f.max)return [undefined,'long'];
      if(s&&f.re&&!f.re.test(s))return [undefined,'format'];
      return [s,null];
    case 'date':
      if(typeof v!=='string')return [undefined,'type'];
      var d=v.trim();if(d&&!/^\d{4}-\d{2}-\d{2}$/.test(d))return [undefined,'format'];
      return [d,null];
    case 'int':case 'num':
      if(v==='')return [undefined,null];
      if(typeof v!=='number'||!isFinite(v))return [undefined,'type'];
      if(f.type==='int'&&Math.round(v)!==v)return [undefined,'type'];
      if((f.min!=null&&v<f.min)||(f.max!=null&&v>f.max))return [undefined,'range'];
      return [v,null];
    case 'bool':
      if(typeof v!=='boolean')return [undefined,'type'];
      return [v,null];
    case 'enum':
      if(v==='')return [undefined,null];
      if(f.values.indexOf(v)<0)return [undefined,'value'];
      return [v,null];
    case 'strlist':
      if(!Array.isArray(v))return [undefined,'type'];
      if(v.length>f.max)return [undefined,'many'];
      var out=[];for(var i=0;i<v.length;i++){if(typeof v[i]!=='string')return [undefined,'type'];var t=v[i].trim();if(t.length>f.itemMax)return [undefined,'long'];if(t)out.push(t)}
      return [out,null];
    case 'list':
      if(!Array.isArray(v))return [undefined,'type'];
      if(v.length>f.max)return [undefined,'many'];
      var rows=[];
      for(var r=0;r<v.length;r++){
        var it=v[r];if(!it||typeof it!=='object'||Array.isArray(it))return [undefined,'type',r];
        var known={};f.item.forEach(function(x){known[x.key]=1});
        for(var k in it)if(!known[k])return [undefined,'field',r,k];
        var row={};
        for(var j=0;j<f.item.length;j++){var sf=f.item[j];var c=_pfCheck(sf,it[sf.key]);
          if(c[1])return [undefined,c[1],r,sf.key];
          if(sf.req&&!_pvFilled(c[0]))return [undefined,'required',r,sf.key];
          if(c[0]!==undefined&&c[0]!=='')row[sf.key]=c[0];
        }
        if(f.rowCheck){var rc=f.rowCheck(row);if(rc)return [undefined,rc[0],r,rc[1]]}
        if(f.unique){var uv=String(row[f.unique]).toLowerCase();
          for(var u=0;u<rows.length;u++)if(String(rows[u][f.unique]).toLowerCase()===uv)return [undefined,'dup',r,f.unique]}
        rows.push(row);
      }
      return [rows,null];
  }
  return [undefined,'type'];
}
var _PF_ERR={type:['tip gresit','wrong type'],long:['prea lung','too long'],format:['format gresit','wrong format'],range:['in afara intervalului','out of range'],
  value:['valoare necunoscuta','unknown value'],many:['prea multe randuri','too many rows'],field:['camp necunoscut','unknown field'],required:['camp obligatoriu gol','required field empty'],
  dup:['valoare repetata','duplicate value'],weekday:['ziua saptamanii e 1-7','the weekday is 1-7'],month:['luna se da doar la raportarile anuale','the month is given only for annual reports']};

// Validarea unui profil (obiectul din CFG sau `profile` din fisier). Cheile necunoscute si valorile gresite sunt erori: importul se
// refuza intreg, nu se pastreaza „ce a mers”. Intoarce {ok, errors:[text], unknown:[cheie], profile:curatat}.
function profileValidate(p,isEN){
  var L=isEN?1:0,errors=[],unknown=[],clean={};
  if(!p||typeof p!=='object'||Array.isArray(p))return {ok:false,errors:[isEN?'Not a profile object.':'Nu e un profil.'],unknown:[],profile:null};
  var keys=profileKeys();
  Object.keys(p).forEach(function(k){if(k==='_modifiedAt')return;if(keys.indexOf(k)<0)unknown.push(k)});
  keys.forEach(function(k){
    var f=profileField(k),c=_pfCheck(f,p[k]);
    if(c[1]){var where=f.label[L]+(c[2]!=null?(isEN?', row ':', randul ')+(c[2]+1):'')+(c[3]?' ('+c[3]+')':'');errors.push(where+': '+_PF_ERR[c[1]][L]);return}
    if(c[0]!==undefined&&!(typeof c[0]==='string'&&c[0]===''))clean[k]=c[0];
  });
  unknown.forEach(function(k){errors.push((isEN?'Unknown key: ':'Cheie necunoscuta: ')+k)});
  _pfRequires(clean,isEN).forEach(function(e){errors.push(e)});
  if(typeof p._modifiedAt==='string')clean._modifiedAt=p._modifiedAt;
  return {ok:!errors.length,errors:errors,unknown:unknown,profile:errors.length?null:clean};
}

// 0.40 (M2) - combinatiile refuzate (V1–V6, METODE_0.40.md §2.3): o metoda nationala cere campurile pe care le citeaza textele ei.
// Campul cerut trebuie completat IN profil: valoarea editiei EU (implicitul european) nu are ce cauta intr-o fisa nationala.
var PROFILE_REQUIRES=[
  {id:'V1',key:'methods.haiCaseForm',val:'fig2',needs:['authorities.publicHealthDir','regulations.mainOrder']},
  {id:'V2',key:'methods.cdi',val:'national',needs:['authorities.publicHealthDir']},
  {id:'V3',key:'methods.aes',val:'ro',needs:['authorities.publicHealthDir','regulations.mainOrder']},
  {id:'V4',key:'methods.labIdDobSex',val:'cnp',needs:['termsEn.nationalId']},
  {id:'V5',key:'methods.biocideGuide',val:true,needs:['termsEn.disinfectionOrder']},
  {id:'V6',key:'methods.wasteNationalNotes',val:true,needs:['regulations.wasteOrder']}
];
function profileValueLabel(f,v,L){if(f.type==='bool')return v===true?['da','yes'][L]:['nu','no'][L];
  var vl=f.vlabels&&f.vlabels[v==null?'':v];return vl?vl[L]:String(v)}
// V7: cele trei forme ale numelui echipei se dau impreuna (o forma lipsa ar amesteca numele editiei cu al profilului in aceeasi fraza).
var PROFILE_TOGETHER=[{id:'V7',keys:['team.name','team.nameGen','team.nameShort']}];
function _pfRequires(clean,isEN){
  var L=isEN?1:0,out=[];
  PROFILE_TOGETHER.forEach(function(g){var got=g.keys.filter(function(k){return _pvFilled(clean[k])});if(!got.length||got.length===g.keys.length)return;
    g.keys.forEach(function(k){if(_pvFilled(clean[k]))return;var nf=profileField(k);
      out.push(isEN?'“'+nf.label[1]+'” is empty: the three team name forms are given together, or none.':'„'+nf.label[0]+'” e gol: cele trei forme ale numelui echipei se dau impreuna, sau niciuna.')})});
  PROFILE_REQUIRES.forEach(function(r){
    if(clean[r.key]!==r.val)return;var f=profileField(r.key);
    r.needs.forEach(function(k){if(_pvFilled(clean[k]))return;var nf=profileField(k);
      out.push(isEN?f.label[1]+' = “'+profileValueLabel(f,r.val,1)+'” requires “'+nf.label[1]+'” to be filled in the profile.'
        :f.label[0]+' = „'+profileValueLabel(f,r.val,0)+'” cere completat in profil „'+nf.label[0]+'”.')})
  });
  return out;
}

// ── Fisierul ──
// Exportul: un obiect cu formatul, versiunea schemei si profilul (fara marca de sincronizare, care e a calculatorului).
function profileExportObj(p){var o={};Object.keys(p||{}).forEach(function(k){if(k!=='_modifiedAt')o[k]=p[k]});
  return {format:PROFILE_FORMAT,schema:PROFILE_SCHEMA_VERSION,profile:o}}
function profileFileName(p){var c=(p&&typeof p['meta.country']==='string'&&/^[A-Z]{2}$/.test(p['meta.country']))?p['meta.country']:'XX';
  return ((typeof COUNTRY!=='undefined'&&COUNTRY.app&&COUNTRY.app.filePrefix)||'IPCM')+'_profile_'+c+'.json'}
// Citirea unui fisier: textul JSON → {ok, errors, unknown, profile}. Formatul si versiunea schemei se verifica intai.
function profileParseFile(text,isEN){
  var o;try{o=JSON.parse(text)}catch(e){return {ok:false,errors:[isEN?'The file is not valid JSON.':'Fisierul nu e JSON valid.'],unknown:[],profile:null}}
  if(!o||o.format!==PROFILE_FORMAT)return {ok:false,errors:[isEN?'This is not a country profile file.':'Fisierul nu e un profil de tara.'],unknown:[],profile:null};
  if(typeof o.schema!=='number'||o.schema>PROFILE_SCHEMA_VERSION)return {ok:false,errors:[isEN?'The profile was written by a newer version of the application (schema '+o.schema+').':'Profilul e scris de o versiune mai noua a aplicatiei (schema '+o.schema+').'],unknown:[],profile:null};
  var extra=Object.keys(o).filter(function(k){return ['format','schema','profile'].indexOf(k)<0});
  var v=profileValidate(o.profile,isEN);
  if(extra.length){v.ok=false;v.profile=null;extra.forEach(function(k){v.unknown.push(k);v.errors.push((isEN?'Unknown key: ':'Cheie necunoscuta: ')+k)})}
  return v;
}
