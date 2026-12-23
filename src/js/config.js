// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Config — CFG, loadCfg, saveCfg, ensureConfigIds
// ═════════════════════════════════════════════════════════════

// ═══ CAMPURI DE CONFIGURARE CARE RAMAN PE CALCULATOR (0.25, punctul 4) ═══
// Decizia 7 a userului (06.10.2026): cheia API e locala, nesincronizata si absenta din backup. Pana la 0.24 statea in CFG,
// deci pleca in fisierul de sincronizare, in backup-urile exportate si in copiile automate de la actualizare.
// Regula: un camp din CFG_LOCAL_ONLY nu se scrie in afara calculatorului (cfgForExport, in toti cei patru scriitori: fisierul de
// sincronizare, backup-ul de la schimbarea fisierului, backup-ul manual, copia automata) si nu se ia din afara (_extractCfg il
// scoate din orice configurare importata: merge, restaurare, schimbarea fisierului, wizard). Cheia sta in localStorage
// (LSP+'ai_key', per editie si per browser) si se citeste/scrie doar prin aiKey() / aiKeySet().
const CFG_LOCAL_ONLY=['ai_api_key'];
function cfgLocalOnlyIn(c){return c&&typeof c==='object'?CFG_LOCAL_ONLY.filter(function(k){return c[k]!=null&&c[k]!==''}):[]}
function cfgDropLocalOnly(c){if(c&&typeof c==='object')CFG_LOCAL_ONLY.forEach(function(k){delete c[k]});return c}
function cfgForExport(){var o=Object.assign({},CFG);CFG_LOCAL_ONLY.forEach(function(k){delete o[k]});return o}
function aiKey(){try{return localStorage.getItem(LSP+'ai_key')||''}catch(e){return ''}}
function aiKeySet(v){try{if(v)localStorage.setItem(LSP+'ai_key',v);else localStorage.removeItem(LSP+'ai_key')}catch(e){}}
// La pornire: cheia ramasa in configurare (0.24 si mai vechi) trece pe calculator si iese din CFG. O cheie deja locala nu se
// suprascrie (e a calculatorului). Intoarce null daca nu era nimic, altfel {kept:true daca locala era deja alta}.
function aiKeyMigrateFromCfg(){
  if(!('ai_api_key' in CFG))return null;
  var k=CFG.ai_api_key;delete CFG.ai_api_key;
  if(!k)return {empty:true};
  var loc=aiKey();if(!loc)aiKeySet(k);
  return {kept:!!loc&&loc!==k};
}
// Textele care spun ce s-a intamplat cu cheia, scrise din ce au facut functiile de mai sus (regula 0.20 / R4: o afirmatie despre
// protectia datelor vine din functia care o face). `m` = rezultatul lui aiKeyMigrateFromCfg.
function aiKeyMovedNote(m,isEN){
  if(!m||m.empty)return '';
  return isEN
    ?'The AI API key was moved to this computer (this browser)'+(m.kept?'; the key already saved here was kept':'')+': from now on it is not written to the synchronisation file or to backups. Copies made before still contain it: exported backups, older versions of the synchronisation file (OneDrive / Google Drive history) and the automatic copies made at updates. It disappears from the shared file only after every computer using that file has been updated. If those files were accessible to other people, generate a new key with the provider and delete the old one.'
    :'Cheia API pentru AI a fost mutata pe acest calculator (in acest browser)'+(m.kept?'; s-a pastrat cheia deja salvata aici':'')+': de acum nu mai intra in fisierul de sincronizare si nici in backup. Copiile facute inainte o contin in continuare: backup-urile exportate, versiunile mai vechi ale fisierului de sincronizare (istoricul OneDrive / Google Drive) si copiile automate de la actualizari. Din fisierul comun dispare abia dupa ce s-au actualizat toate calculatoarele care il folosesc. Daca aceste fisiere au fost accesibile altor persoane, genereaza o cheie noua la furnizor si sterge-o pe cea veche.';
}
function aiKeyIgnoredNote(isEN){
  return isEN
    ?'The AI API key contained in this file was not taken: the key stays only on the computer where it was entered. If you use AI analysis, enter it in Settings, AI.'
    :'Cheia API pentru AI din acest fisier nu a fost preluata: cheia sta doar pe calculatorul pe care a fost introdusa. Daca folosesti analiza AI, introdu-o in Configurare, la AI.';
}
// ═══ PROTECTIA DATELOR: CE SE INREGISTREAZA (0.26) ═══
// Cardul „Protectia datelor” din Configurare (cfg-dp) scrie CFG.dp_use_fo / CFG.dp_hbv. Fara alegere salvata se aplica
// implicitul din profilul de tara (COUNTRY.dataProtection): RO pornit / pornit (ca in v14.0), EU oprit / oprit. Nimic nu se
// scrie la pornire, deci o configurare veche, fara cheile noi, se comporta ca inainte. Cheile se sincronizeaza (politica
// spitalului), deci NU sunt in CFG_LOCAL_ONLY si nici in protectedKeys.
//   dpUseFo(): numarul foii de observatie — fisa IAAM, contactii, avizarile de antibiotice (ICD si auditul FO nu depind de el)
//   dpHbv():   statusul vaccinal HVB si datele schemei la expunerile accidentale (tabelul agregat al Figurii 3 nu depinde de el)
// 0.28 - implicitul vine din profilul de tara (cpv: profilul completat bate COUNTRY.dataProtection; editia RO nu are profil).
function _dpDefault(k){var v=(typeof cpv==='function')?cpv('dataProtection.'+k):((typeof COUNTRY!=='undefined'&&COUNTRY.dataProtection)||{})[k];return v!==false}
function dpUseFo(){return (CFG&&typeof CFG.dp_use_fo==='boolean')?CFG.dp_use_fo:_dpDefault('useFoNumber')}
function dpHbv(){return (CFG&&typeof CFG.dp_hbv==='boolean')?CFG.dp_hbv:_dpDefault('recordHbvStatus')}
// 0.26 (3) - coloana FO dintr-un tabel (antet, rand, latimi Word): fara FO coloana k iese, iar latimile ramase se intind pe
// aceeasi latime totala (tabelele Word au latimea paginii fixa).
function dpFoCols(a,k){return dpUseFo()?a:a.filter(function(_,i){return i!==k})}
function dpFoWidths(w,k){if(dpUseFo())return w;var sum=function(x){return x.reduce(function(s,v){return s+v},0)},t=sum(w),r=w.filter(function(_,i){return i!==k}),u=sum(r),
  o=r.map(function(x){return Math.floor(x*t/u)});o[o.length-1]+=t-sum(o);return o}
// Extract valid config object from potentially corrupted backup structures
function _extractCfg(c){return cfgDropLocalOnly(_extractCfg0(c))}
function _extractCfg0(c){
  if(!c||typeof c!=='object')return null;
  // If it's a plain config object — check for any known config keys
  function _looksLikeCfg(o){return o&&typeof o==='object'&&(o.hospital_name||o.sections||o.probe_types||o.setup_complete!==undefined)}
  if(!Array.isArray(c)&&_looksLikeCfg(c))return c;
  // If it's an array (from getAll on config store) — unwrap
  let obj=Array.isArray(c)?c[0]:c;
  if(!obj||typeof obj!=='object')return null;
  if(_looksLikeCfg(obj))return obj;
  // Check nested "0" keys (corrupted by Object.assign on array)
  for(let i=0;i<5;i++){if(obj['0']&&typeof obj['0']==='object'){obj=obj['0']}else break;if(_looksLikeCfg(obj))return obj}
  return null;
}

const APP_VERSION='1.3';
// 0.40 M4 (D6) - limba unei seminte (lista de configurare creata o data, text pus intr-o inregistrare la aplicarea unui sablon) =
// limba interfetei in momentul crearii, nu limba editiei. Editia RO (fara profil) ramane pe limba editiei, deci identica cu CPIAAM,
// pana iese la M7. La incarcarea fisierului (CFG inca nedefinit, profile.js neincarcat) e limba editiei: asa porneste o instalare noua.
// 1.2 (comparatia cu CPIAAM 14.27, 14.12.2026) - limba aleasa in primul pas al wizard-ului (wizSetLang), inainte sa existe o configurare
// salvata. Pana la 1.1 o instalare noua pornea in limba editiei (engleza) si crea listele implicite (codurile de deseuri, tipurile de
// proba, originile, suprafetele ATP / UV ...) in engleza; un spital romanesc le pastra asa si dupa ce trecea interfata pe romana.
// Alegerea sta in localStorage (LSP+'boot_lang'), wizard-ul reincarca pagina, iar CFG se construieste de la inceput in limba aleasa.
// Dupa prima salvare conteaza doar CFG.lang. Resetul complet o sterge (prefixul LSP).
function _bootLang(){try{var l=localStorage.getItem(LSP+'boot_lang');if(l==='ro'||l==='en')return l}catch(e){}return COUNTRY.app.defaultLang}
function _seedEn(){if(typeof CFG!=='undefined'&&CFG&&CFG.lang)return CFG.lang==='en';return _bootLang()==='en'}   // garda D1 (0.41): fara CFG.lang, limba de pornire (1.2), altfel implicitul editiei
// v13.48 - factorul de risc care se auto-bifeaza din "Internari anterioare" (pas 2 Spitalizare)
// 0.40 M4 (D6b) - o CHEIE: se salveaza mereu cu numele romanesc (cel din datele CPIAAM si din toate fisele existente), in orice editie
// si limba, si se afiseaza in engleza prin rfLabel. Valoarea englezeasca salvata de editia EU pana la 0.39 se migreaza (migrateSeedKeys,
// backup.js) si, pana atunci, se recunoaste la citire (rfIsPrevAdm).
const RF_PREV_ADMISSION='Internare anterioara (ultimele 6 luni)';
const RF_PREV_ADMISSION_EN='Previous admission (last 6 months)';
function rfIsPrevAdm(n){return n===RF_PREV_ADMISSION||n===RF_PREV_ADMISSION_EN}
// Numele afisat al unui factor de risc salvat: cheia de mai sus in limba interfetei (editia cu profil; editia RO il arata ca v14.0),
// restul cum l-a scris spitalul.
function rfLabel(n,isEN){if(!rfIsPrevAdm(n))return n;return isEN?RF_PREV_ADMISSION_EN:RF_PREV_ADMISSION}
// v13.48 - factori de risc care sunt STARI, nu evenimente cu durata → nu primesc rand de detalii.
// Restul (dispozitive, antibioterapie, intervenii, transfuzii, plus factorii personalizati) primesc.
// 0.40 M4 (D6c) - o singura lista, cu ambele denumiri, potrivita normalizat (fara majuscule si diacritice): o lista de factori creata in
// romana si una creata in engleza se recunosc la fel, in orice editie. Valoarea salvata ramane cea introdusa.
const RF_NO_DETAIL=['Diabetes mellitus','Obesity','Prolonged hospitalisation (>7 days)','Age >65 years','Diabet zaharat','Obezitate','Internare prelungita (>7 zile)','Varsta >65 ani'];
function _seedNorm(s){return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[ţț]/g,'t').replace(/[şș]/g,'s').replace(/\s+/g,' ').trim().toLowerCase()}
var _RF_NO_DETAIL_N=RF_NO_DETAIL.map(_seedNorm);
function rfNeedsDetail(name){return _RF_NO_DETAIL_N.indexOf(_seedNorm(name))<0}
// 0.40 M4 - cele trei liste implicite sunt functii: limba se alege la creare (_seedEn), nu la incarcarea fisierului
function _DEFAULT_ATP_SURFACES(){return _seedEn()?[
  {id:'atp_001',name:'Humidifier (bubbler) water',threshold:60},{id:'atp_002',name:'Drinking water',threshold:50},
  {id:'atp_003',name:'Light switch',threshold:150},{id:'atp_004',name:'Bedside table',threshold:150},
  {id:'atp_005',name:'Sink tap',threshold:150},{id:'atp_006',name:'Bed mattress',threshold:150},
  {id:'atp_007',name:'IV pole',threshold:150},{id:'atp_008',name:'Bed frame/rail',threshold:150},
  {id:'atp_009',name:'Treatment trolley',threshold:75},{id:'atp_010',name:'Soap dispenser',threshold:150},
  {id:'atp_011',name:'Treatment table',threshold:150},{id:'atp_012',name:'Sink',threshold:150},
  {id:'atp_013',name:'Tableware',threshold:60},{id:'atp_014',name:'Direct food-contact surfaces',threshold:60},
  {id:'atp_015',name:'Indirect food-contact surfaces',threshold:120},{id:'atp_016',name:'Skin',threshold:300},
  {id:'atp_017',name:'Other surface',threshold:150}
]:[
  {id:'atp_001',name:'Apa barbotor',threshold:60},{id:'atp_002',name:'Apa potabila',threshold:50},
  {id:'atp_003',name:'Intrerupator',threshold:150},{id:'atp_004',name:'Noptiera',threshold:150},
  {id:'atp_005',name:'Robinet chiuveta',threshold:150},{id:'atp_006',name:'Saltea pat',threshold:150},
  {id:'atp_007',name:'Stativ perfuzie',threshold:150},{id:'atp_008',name:'Tablie/margine pat',threshold:150},
  {id:'atp_009',name:'Carucior tratamente',threshold:75},{id:'atp_010',name:'Dozator sapun',threshold:150},
  {id:'atp_011',name:'Masa tratamente',threshold:150},{id:'atp_012',name:'Chiuveta',threshold:150},
  {id:'atp_013',name:'Vesela',threshold:60},{id:'atp_014',name:'Suprafete contact direct alimente',threshold:60},
  {id:'atp_015',name:'Suprafete contact indirect alimente',threshold:120},{id:'atp_016',name:'Tegumente',threshold:300},
  {id:'atp_017',name:'Alta suprafata',threshold:150}
];}
// v13.53 - dispozitive pentru care se colecteaza ZILE-DISPOZITIV ca total lunar per spital/sectie.
// Numitorul cerut de noul OMS pentru ratele la 1000 zile-dispozitiv. Se introduc agregat (ca om-zilele),
// NU se urmareste niciun pacient — aplicatia ramane asistent CPIAAM, vezi "Scop si limite" din CLAUDE.md.
function _DEFAULT_DEVICE_DAYS(){return _seedEn()?[
  {id:'dd_urinar',name:'Urinary catheter',short:'UTI'},
  {id:'dd_ventil',name:'Mechanical ventilation',short:'VAP'},
  {id:'dd_cvc',name:'Central venous catheter (CVC)',short:'BSI'}
]:[
  {id:'dd_urinar',name:'Sonda urinara',short:'ITU'},
  {id:'dd_ventil',name:'Ventilatie mecanica',short:'PAV'},
  {id:'dd_cvc',name:'Cateter venos central (CVC)',short:'BSI'}
];}
function _DEFAULT_UV_SURFACES(){return _seedEn()?[
  {id:'uv_001',name:'Patient bed'},{id:'uv_002',name:'Bedside table'},{id:'uv_003',name:'Floor'},
  {id:'uv_004',name:'Wall'},{id:'uv_005',name:'Other surfaces'}
]:[
  {id:'uv_001',name:'Pat salon'},{id:'uv_002',name:'Noptiera'},{id:'uv_003',name:'Podea'},
  {id:'uv_004',name:'Perete'},{id:'uv_005',name:'Alte suprafete'}
];}
var A={year:new Date().getFullYear(),page:'dashboard',charts:{},darkMode:false,notifications:[],dashWidgets:{kpi:true,charts:true,docsKpi:true,termKpi:true,desChart:true,iaamSec:true}};

// ═══ INTERNATIONALIZATION ═══

function T(key){const lang=CFG.lang||'ro';return LANG[lang]?.[key]||LANG.ro[key]||key}
function getMO(){return (LANG[CFG.lang||'ro']||LANG.ro).months}
var MO=['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'];
function updateMO(){MO=getMO()}
function getCurrentUser(){return CFG.current_user||CFG.author_name||'Necunoscut'}

const GDPR_NOTE='Utilizatorul este singurul responsabil pentru securitatea datelor pacientilor (din anchetele epidemiologice) si a oricaror alte date cu caracter personal introduse in aplicatie, in conformitate cu Regulamentul (UE) 2016/679 (GDPR) si legislatia nationala privind protectia datelor cu caracter personal. Prin utilizarea acestei aplicatii, utilizatorul confirma ca a citit, a inteles si accepta in totalitate Termenii si Conditiile de utilizare.';

const TERMS_TEXT=`TERMENI DE UTILIZARE SI LIMITARE A RASPUNDERII

Aceasta aplicatie este furnizata gratuit, „ca atare" (as is), fara nicio garantie expresa sau implicita privind functionalitatea, acuratetea, completitudinea sau adecvarea pentru un scop particular.

Responsabilitatea utilizatorului: Utilizatorul (persoana fizica sau juridica) care instaleaza si utilizeaza aceasta aplicatie este singurul responsabil pentru: corectitudinea datelor introduse; securitatea datelor cu caracter personal prelucrate prin intermediul aplicatiei, inclusiv dar fara a se limita la datele pacientilor, datele din anchetele epidemiologice si orice alte date sensibile; respectarea Regulamentului (UE) 2016/679 (GDPR), a Legii nr. 190/2018 si a oricarei alte legislatii aplicabile privind protectia datelor cu caracter personal; implementarea masurilor tehnice si organizatorice adecvate de securitate conform art. 32 GDPR; obtinerea si documentarea bazei legale pentru prelucrarea datelor cu caracter personal.

Stocarea datelor: Toate datele sunt stocate exclusiv pe calculatorul utilizatorului (local, in browser). Dezvoltatorul aplicatiei nu colecteaza, nu transmite si nu are acces la nicio data introdusa de utilizator. Atunci cand utilizatorul activeaza optional un serviciu AI extern (API), este responsabilitatea exclusiva a utilizatorului sa se asigure ca datele transmise nu contin informatii cu caracter personal sau ca transmiterea este conforma cu legislatia aplicabila.

Limitarea raspunderii: Dezvoltatorul nu poate fi tinut responsabil pentru nicio pierdere de date, nicio utilizare necorespunzatoare, nicio bresa de securitate, nicio dauna directa sau indirecta rezultata din utilizarea sau imposibilitatea utilizarii acestei aplicatii, in limitele articolelor 7 si 8 din EUPL-1.2 si ale legii aplicabile. Utilizarea aplicatiei se face pe riscul exclusiv al utilizatorului.

Drepturi de autor si licenta de utilizare:
© 2025-2026 Dr. Chitu Robert Stefan, Romania. Toate drepturile morale rezervate.
Aceasta aplicatie este opera originala a autorului Dr. Chitu Robert Stefan, protejata prin Legea nr. 8/1996 privind dreptul de autor si drepturile conexe, precum si prin legislatia europeana aplicabila.
Codul aplicatiei este distribuit sub Licenta Publica a Uniunii Europene v. 1.2 (EUPL-1.2). Documentatia din codul sursa (docs/, README), profilurile de tara si datele demo sunt distribuite sub licenta Creative Commons Atribuire-Partajare in Conditii Identice 4.0 International (CC BY-SA 4.0). Bibliotecile incluse in aplicatie isi pastreaza licentele lor. Autorul distribuie aplicatia gratuit.

ESTE PERMIS:
- Utilizarea fara nicio plata de licenta, in orice unitate sanitara, publica sau privata, si in orice scop
- Copierea si redistribuirea aplicatiei, pe orice suport (USB, e-mail, retea locala etc.). Aplicatia data mai departe neschimbata respecta licenta: fisierul contine mentiunile, textul licentei si adresa codului sursa.
- Modificarea aplicatiei pentru uz propriu
- Redistribuirea versiunilor modificate, in conditiile EUPL-1.2: cu mentiunile privind autorul, dreptul de autor, licenta si renuntarea la garantii pastrate, cu indicarea modificarilor si a datei lor, si cu codul sursa pus la dispozitie (o copie sau adresa unde poate fi obtinut liber)

ESTE INTERZIS:
- Distribuirea aplicatiei sau a unui produs derivat sub alta licenta decat EUPL-1.2 sau o versiune ulterioara a ei, ori cu conditii suplimentare care restrang drepturile date de licenta. Exceptie (art. 5 EUPL): un produs derivat bazat atat pe aplicatie, cat si pe un alt produs licentiat in baza unei licente compatibile enumerate in apendicele EUPL poate fi distribuit in conditiile acelei licente compatibile
- Distribuirea aplicatiei sau a unui produs derivat fara codul sursa (sau fara adresa unde poate fi obtinut liber)
- Eliminarea sau modificarea mentiunilor privind autorul, dreptul de autor, licenta si renuntarea la garantii
- Utilizarea numelui autorului pentru a promova produse derivate, in afara mentionarii originii produsului

Text complet licenta: pagina „Securitate si date”, sectiunea „Licente”, si fisierul LICENSE din codul sursa.
EUPL-1.2: Decizia de punere in aplicare (UE) 2017/863 a Comisiei, JO L 128, 19.5.2017.
CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/legalcode.ro
${COUNTRY.app.sourceUrl?'Cod sursa: '+COUNTRY.app.sourceUrl+'\n':''}Contact: ${COUNTRY.app.contactEmail}`;

// v0.1 EU - nota GDPR si termenii, in engleza. Editia EU porneste in engleza; pana acum ecranul de
// termeni spunea in engleza ca „documentul legal e in romana". Textul romanesc ramane originalul.
// Diferenta de continut: Legea nr. 190/2018 (legea romaneasca de aplicare a GDPR) devine „legislatia
// nationala aplicabila", pentru ca utilizatorul editiei EU poate fi din orice stat membru.
// TRADUCERE DE REVIZUIT DE AUTOR inainte de publicarea editiei EU.
const GDPR_NOTE_EN='The user is solely responsible for the security of patient data (from epidemiological investigations) and of any other personal data entered in the application, in accordance with Regulation (EU) 2016/679 (GDPR) and the applicable national data protection legislation. By using this application, the user confirms having read, understood and fully accepted the Terms and Conditions of use.';

const TERMS_TEXT_EN=`TERMS OF USE AND LIMITATION OF LIABILITY

This application is provided free of charge, "as is", without any express or implied warranty as to its functionality, accuracy, completeness or fitness for a particular purpose.

User responsibility: The user (natural or legal person) who installs and uses this application is solely responsible for: the correctness of the data entered; the security of the personal data processed through the application, including but not limited to patient data, data from epidemiological investigations and any other sensitive data; compliance with Regulation (EU) 2016/679 (GDPR), with the national legislation implementing it and with any other applicable legislation on the protection of personal data; implementing appropriate technical and organisational security measures in accordance with Article 32 GDPR; establishing and documenting the legal basis for processing personal data.

Data storage: All data is stored exclusively on the user's computer (locally, in the browser). The developer of the application does not collect, transmit or have access to any data entered by the user. When the user optionally enables an external AI service (API), it is the user's sole responsibility to ensure that the data transmitted contains no personal data, or that the transmission complies with the applicable legislation.

Limitation of liability: The developer cannot be held liable for any loss of data, any improper use, any security breach, or any direct or indirect damage resulting from the use of, or the inability to use, this application, within the limits of Articles 7 and 8 of the EUPL-1.2 and of the applicable law. The application is used at the user's sole risk.

Copyright and licence:
© 2025-2026 Dr. Chitu Robert Stefan, Romania. All moral rights reserved.
This application is an original work of the author, Dr. Chitu Robert Stefan, protected by Romanian Law no. 8/1996 on copyright and related rights and by the applicable European legislation.
The application code is distributed under the European Union Public Licence v. 1.2 (EUPL-1.2). The documentation in the source code (docs/, README), the country profiles and the demo data are distributed under the Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0). The libraries included in the application keep their own licences. The author distributes the application free of charge.

PERMITTED:
- Use without any licence fee, in any healthcare facility, public or private, and for any purpose
- Copying and redistributing the application, on any medium (USB, e-mail, local network, etc.). The application passed on unchanged complies with the licence: the file carries the notices, the licence text and the address of the source code.
- Modifying the application for one's own use
- Redistributing modified versions, under the terms of the EUPL-1.2: with the notices about the author, the copyright, the licence and the disclaimer of warranty kept, with the changes and their date indicated, and with the source code made available (a copy or an address where it can be freely obtained)

PROHIBITED:
- Distributing the application or a derivative work under a licence other than the EUPL-1.2 or a later version of it, or with additional terms that restrict the rights granted by the licence. Exception (Article 5 EUPL): a derivative work based upon both the application and another work licensed under a compatible licence listed in the EUPL appendix may be distributed under the terms of that compatible licence
- Distributing the application or a derivative work without the source code (or without an address where it can be freely obtained)
- Removing or altering the notices about the author, the copyright, the licence and the disclaimer of warranty
- Using the author's name to promote derivative works, beyond stating the origin of the work

Full licence text: the "Security and data" page, "Licences" section, and the LICENSE file in the source code.
EUPL-1.2: Commission Implementing Decision (EU) 2017/863, OJ L 128, 19.5.2017.
CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/legalcode
${COUNTRY.app.sourceUrl?'Source code: '+COUNTRY.app.sourceUrl+'\n':''}Contact: ${COUNTRY.app.contactEmail}`;

function gdprNote(){return CFG.lang==='en'?GDPR_NOTE_EN:GDPR_NOTE}
function termsText(){return CFG.lang==='en'?TERMS_TEXT_EN:TERMS_TEXT}

// 1.2 (comparatia cu CPIAAM 14.27, 14.12.2026) - originea infectiei: cheia se salveaza pe caz, eticheta se afiseaza in limba interfetei.
// Pana la 1.1 eticheta se lua din CFG.origins, rescris la pornire in limba de atunci: dupa o schimbare de limba fisa si Ancheta
// epidemiologica Word ramaneau in limba veche („Current admission (this hospital)” intr-un document romanesc).
const ORIGIN_LABELS={en:{internare_curenta:'Current admission (this hospital)',
    acelasi_spital:'Previous admission — same hospital',
    alt_spital:'Other acute care hospital (transfer/import)',
    ltcf:'Long-term care facility (LTCF/nursing home)',
    comunitara:'Community-acquired infection (non-HAI)',
    nespecificat:'Unknown / unspecified origin'},ro:{internare_curenta:'Internarea curentă (în acest spital)',
    acelasi_spital:'Internare anterioară — același spital',
    alt_spital:'Alt spital de îngrijire acută (transfer/import)',
    ltcf:'Centru de îngrijire pe termen lung (LTCF/cămin)',
    comunitara:'Infecție comunitară (non-IAAM)',
    nespecificat:'Origine necunoscută / nespecificată'}};
function originLabels(isEN){return ORIGIN_LABELS[isEN?'en':'ro']}
function originLabel(k,isEN){if(!k)return '';return ORIGIN_LABELS[isEN?'en':'ro'][k]||(CFG.origins&&CFG.origins[k])||k}

var CFG={
  id:1, hospital_name:'', hospital_short:'', cpiaam_name:COUNTRY.app.unitName, hospital_code:'',
  author_name:'', personnel:[], sections:[],
  // v13.81 - granularitatea datei la expunerile accidentale. „zi" (implicit) permite
  // analiza pe zile si ore; „luna" e pentru spitalele mici, unde sectie + categorie + data ar
  // putea identifica persoana. Vezi comentariul de scop din aes.js.
  aes_date_mode:'zi',
  // v13.57 - ultimele trei sunt cerute de noul ordin. Exsudatele de personal se inregistreaza
  // AGREGAT (sectie + campanie in „Detalii proba"), fara nume — evidenta nominala si serologia
  // raman la medicina muncii, vezi „Scop si limite" din CLAUDE.md.
  probe_types:_seedEn()?['Surfaces — other','Airborne microflora','Sterile — instruments','Sterile — water',
    'Sterile — soft materials','Staff hands','Linen','Filters','Tableware','Baby bottles/teats','Humidifiers (bubblers)',
    'Staff nasopharyngeal swabs','Dialysis / hydrotherapy water','Sterilisation biological indicator']:['Suprafete — altele','Aeromicroflora','Sterile — instrumentar','Sterile — apa',
    'Sterile — material moale','Maini personal','Lenjerie','Filtre','Vesela','Biberoane/tetine','Barbotoare',
    'Exsudate nazo-faringiene personal','Apa de dializa / hidroterapie','Test biologic sterilizare'],
  infection_types:_seedEn()?['SSI — Surgical site infection','BSI — Bloodstream infection','Pneumonia/VAP',
    'UTI — Urinary tract infection','Bacteraemia','CDI — Clostridioides difficile','COVID-19','Sepsis','Other']:['ISC — Infectie Situs Chirurgical','ITS — Infectie Tract Sangvin','Pneumonie/VAP',
    'ITU — Infectie Tract Urinar','Bacteriemie','ICD — Clostridioides difficile','COVID-19','Sepsis','Altele'],
  doc_categories:[],
  waste_codes:_seedEn()?[
    {id:'w01',code:'18 01 01',name:'Sharps (needles, scalpels, blades)',category:'periculos',standard:true,active:true},
    {id:'w02',code:'18 01 02',name:'Body parts and organs, including blood bags',category:'periculos',standard:true,active:true},
    {id:'w03',code:'18 01 03*',name:'Infectious waste (collection and disposal subject to special requirements)',category:'periculos',standard:true,active:true},
    {id:'w04',code:'18 01 04',name:'Non-infectious waste (equipment, dressings, disposable clothing)',category:'nepericulos',standard:true,active:true},
    {id:'w05',code:'18 01 06*',name:'Hazardous chemicals',category:'periculos',standard:true,active:true},
    {id:'w06',code:'18 01 07',name:'Chemicals other than those mentioned in 18 01 06',category:'nepericulos',standard:true,active:true},
    {id:'w07',code:'18 01 08*',name:'Cytotoxic and cytostatic medicines',category:'periculos',standard:true,active:true,note_populatie:''},
    {id:'w08',code:'18 01 09',name:'Medicines other than those mentioned in 18 01 08',category:'nepericulos',standard:true,active:true,note_populatie:''},
    {id:'w09',code:'18 01 10*',name:'Amalgam waste from dental care',category:'periculos',standard:true,active:false},
    {id:'w10',code:'20 01 01',name:'Paper and cardboard',category:'reciclabil',standard:true,active:true},
    {id:'w11',code:'20 01 08',name:'Biodegradable kitchen waste',category:'nepericulos',standard:true,active:true},
    {id:'w12',code:'20 03 01',name:'Mixed municipal waste (household)',category:'nepericulos',standard:true,active:true}]:[
    {id:'w01',code:'18 01 01',name:'Obiecte ascutite (ace, bisturie, lame)',category:'periculos',standard:true,active:true},
    {id:'w02',code:'18 01 02',name:'Parti anatomice si organe, inclusiv pungi de sange',category:'periculos',standard:true,active:true},
    {id:'w03',code:'18 01 03*',name:'Deseuri infectioase (colectare si eliminare cu masuri speciale)',category:'periculos',standard:true,active:true},
    {id:'w04',code:'18 01 04',name:'Deseuri neinfectioase (echipamente, pansamente, imbracaminte unica folosinta)',category:'nepericulos',standard:true,active:true},
    {id:'w05',code:'18 01 06*',name:'Substante chimice periculoase',category:'periculos',standard:true,active:true},
    {id:'w06',code:'18 01 07',name:'Substante chimice, altele decat cele de la 18 01 06',category:'nepericulos',standard:true,active:true},
    {id:'w07',code:'18 01 08*',name:'Medicamente citotoxice si citostatice',category:'periculos',standard:true,active:true,note_populatie:'Cantitatile de la populatie se raporteaza separat catre DSP (Instructiunea 6.226/2024)'},
    {id:'w08',code:'18 01 09',name:'Medicamente, altele decat cele de la 18 01 08',category:'nepericulos',standard:true,active:true,note_populatie:'Cantitatile de la populatie se raporteaza separat catre DSP (Instructiunea 6.226/2024)'},
    {id:'w09',code:'18 01 10*',name:'Deseuri de amalgam de la tratamentele stomatologice',category:'periculos',standard:true,active:false},
    {id:'w10',code:'20 01 01',name:'Hartie si carton',category:'reciclabil',standard:true,active:true},
    {id:'w11',code:'20 01 08',name:'Deseuri biodegradabile din bucatarii',category:'nepericulos',standard:true,active:true},
    {id:'w12',code:'20 03 01',name:'Deseuri municipale amestecate (menajere)',category:'nepericulos',standard:true,active:true}],
  origins:Object.assign({},originLabels(_seedEn())),   // 1.2 - etichetele din ORIGIN_LABELS; cititorii folosesc originLabel(k,isEN)
  biocide_budget:0, biocide_products:[],
  ai_provider:'', ai_model:'', ai_endpoint:'',   // 0.25 - cheia API nu mai sta in CFG (aiKey)
  backup_interval_days:7, last_backup:null, setup_complete:false, tutorial_shown:false, lang:_bootLang(),
  dark_mode:false, theme:'', theme_menu:'', file_location:'',   // 1.2: tema si meniul (PLAN_TEME), pe calculator; gol = THEME_DEFAULT / THEME_MENU_DEFAULT
  dash_widgets:{kpi:true,charts:true,docsKpi:true,termKpi:true,desChart:true,iaamSec:true},
  ipc_categories:[],
  audit_prof_categories:_seedEn()?['Doctor','Nurse','Nursing auxiliary','Porter','Other']:['Medic','Asistent medical','Infirmiera','Brancardier','Altul'],
  atp_surface_types:_DEFAULT_ATP_SURFACES().map(s=>({...s})),
  uv_surface_types:_DEFAULT_UV_SURFACES().map(s=>({...s})),
  custom_antibiotics:[],
  device_day_types:_DEFAULT_DEVICE_DAYS().map(s=>({...s})),
  // v13.55 - antibiotice cu regim restrictionat (necesita avizare). Gol implicit: lista de
  // antibiotice avizabile e o DECIZIE A SPITALULUI, nu o presupunem noi. Butonul din Configurare
  // incarca sugestia WHO Reserve daca userul o vrea.
  atb_restricted:[],
  // v13.58 - grile de audit personalizate de spital: {audit_type: [{text_ro,text_en,ref,section}]}
  audit_templates:{}
};

// v13.55 - sugestie de lista cu avizare: grupa Reserve (WHO AWaRe) + carbapenemele Watch.
// NU se aplica automat — se incarca doar la cererea explicita a userului din Configurare.
// 0.24 (decizia 4 a userului) - ceftarolina pe J01DI02, nu J01DI04. Protocolul ECDC PPS v6.1, Anexa 2, „Antimicrobial ATC codes
// (2021)”: „Ceftaroline fosamil” J01DI02, „Cefiderocol” J01DI04. Cu J01DI04, ceftarolina prescrisa din lista (J01DI02) nu aparea
// ca antibiotic cu avizare. Intrarile deja incarcate se migreaza (backup.js, migrateAtcCodes; data_atb.js, ATC_RENAMED).
const _ATB_RESTRICTED_SUGGESTED=[
  {atc:'J01DH51',name:'Imipenem/cilastatin'},{atc:'J01DH02',name:'Meropenem'},
  {atc:'J01DH03',name:'Ertapenem'},{atc:'J01XB01',name:'Colistin'},
  {atc:'J01XX08',name:'Linezolid'},{atc:'J01AA12',name:'Tigeciclina'},
  {atc:'J01XX09',name:'Daptomicina'},{atc:'J01DI02',name:'Ceftarolina'},
  {atc:'J01XA01',name:'Vancomicina IV'},{atc:'J01XA02',name:'Teicoplanina'},
  {atc:'J01DD52',name:'Ceftazidim/avibactam'},{atc:'J01DI54',name:'Ceftolozan/tazobactam'}
];

// Section templates for wizard

// v0.1 EU - sabloanele de structuri vin din fisierul editiei (COUNTRY.sectionTemplates);
// id-urile se pun aici, ca inainte, la incarcarea aplicatiei.
const SEC_TPL={};Object.keys(COUNTRY.sectionTemplates).forEach(function(k){var t=COUNTRY.sectionTemplates[k];SEC_TPL[k]={label:t.label,labelEn:t.labelEn,sections:t.sections.map(function(s){return Object.assign({},s,{id:genId('sec')})})}});

async function loadCfg(){
  try{const c=await _cfgLoadMain();if(c)Object.assign(CFG,c)}catch(e){}_cfgRefresh();   // v13.99 get(1), nu getAll: store-ul tine si backup-urile automate (1,4 GB la user → Out of Memory)
  // Migrate: populate atp_surface_types if missing
  if(!CFG.atp_surface_types||!CFG.atp_surface_types.length){
    CFG.atp_surface_types=_DEFAULT_ATP_SURFACES().map(s=>({...s}));
  }
  if(!CFG.uv_surface_types||!CFG.uv_surface_types.length){
    CFG.uv_surface_types=_DEFAULT_UV_SURFACES().map(s=>({...s}));
  }
  // v13.45 - custom_antibiotics pentru utilizatori existenti (config salvat nu are cheia)
  if(!Array.isArray(CFG.custom_antibiotics))CFG.custom_antibiotics=[];
  // v13.55 - antibiotice cu avizare (utilizatori existenti)
  if(!Array.isArray(CFG.atb_restricted))CFG.atb_restricted=[];
  // v13.58 - sabloane de grila per spital (utilizatori existenti)
  if(!CFG.audit_templates||typeof CFG.audit_templates!=='object'||Array.isArray(CFG.audit_templates))CFG.audit_templates={};
  // v13.53 - dispozitive pentru zile-dispozitiv (utilizatori existenti)
  if(!Array.isArray(CFG.device_day_types)||!CFG.device_day_types.length)CFG.device_day_types=_DEFAULT_DEVICE_DAYS().map(function(s){return {...s}});
  // v13.43 - migrare origini IAAM la lista ECDC-aliniata (relabel + adauga LTCF, ordine logica).
  // Origini nu sunt user-editabile (fara UI), deci inlocuim complet pentru a forta ordinea corecta.
  // Datele vechi pastreaza cheia (ex 'nespecificat' → eticheta noua "Origine necunoscuta"); cheile inca rezolva in Word.
  // 1.2 - din ORIGIN_LABELS (aceleasi texte); afisarea trece prin originLabel(k,isEN), deci limba e cea a interfetei, nu cea de la pornire
  CFG.origins=Object.assign({},originLabels(_seedEn()));

  // Migrate: populate ipc_categories if missing
  if(!CFG.ipc_categories||!CFG.ipc_categories.length){
    CFG.ipc_categories=[
      {id:genId('ipc'),name_ro:'Igiena mainilor',name_en:'Hand hygiene',color:'#1565C0',source_module:'audit',audit_type:'igm',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Dotare puncte igiena',name_en:'Hygiene point equipment',color:'#2E7D32',source_module:'audit',audit_type:'dotare_igiena',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Curatenie si dezinfectie',name_en:'Cleaning & disinfection',color:'#E65100',source_module:'audit',audit_type:'curatenie',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Rotatie biocide',name_en:'Biocide rotation',color:'#6A1B9A',source_module:'audit',audit_type:'rotatie_biocide',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Sterilizare si reprocesare',name_en:'Sterilisation & reprocessing',color:'#00695C',source_module:'audit',audit_type:'sterilizare',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Pregatire preoperatorie',name_en:'Preoperative preparation',color:'#AD1457',source_module:'audit',audit_type:'preoperator',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Gestionare deseuri',name_en:'Waste management',color:'#795548',source_module:'audit',audit_type:'deseuri',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Governance IPC',name_en:'IPC Governance',color:'#5E35B1',source_module:'audit',audit_type:'governance_ipc',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Precautiuni izolare',name_en:'Isolation precautions',color:'#C62828',source_module:'audit',audit_type:'precautiuni_izolare',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Supraveghere epidemiologica',name_en:'Epidemiological surveillance',color:'#0D47A1',source_module:'iaam',audit_type:null,standard:true,active:true},
      {id:genId('ipc'),name_ro:'Dispozitive invazive',name_en:'Invasive devices',color:'#B71C1C',source_module:'iaam',audit_type:null,standard:true,active:true},
      {id:genId('ipc'),name_ro:'Infectii chirurgicale',name_en:'Surgical site infections',color:'#4E342E',source_module:'iaam',audit_type:null,standard:true,active:true},
      {id:genId('ipc'),name_ro:'Antibiotic Stewardship',name_en:'Antibiotic Stewardship',color:'#1B5E20',source_module:'atb_consum',audit_type:null,standard:true,active:true},
      {id:genId('ipc'),name_ro:'Educatie si formare',name_en:'Education & training',color:'#FF6F00',source_module:'trainings',audit_type:null,standard:true,active:true},
      {id:genId('ipc'),name_ro:'Audit si conformitate',name_en:'Audit & compliance',color:'#0D9488',source_module:'audit',audit_type:'agregat',standard:true,active:true},
      // v13.55 - doua grile noi pentru antibiotice. NU refolosesc categoria "Antibiotic Stewardship"
      // (source_module:'atb_consum'): schimbarea sursei ar rescrie auto-calculul obiectivelor existente.
      {id:genId('ipc'),name_ro:'Audit program stewardship ATB',name_en:'ATB stewardship program audit',color:'#166534',source_module:'audit',audit_type:'stewardship',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Audit clinic FO — antibiotice',name_en:'Clinical chart audit — antibiotics',color:'#15803D',source_module:'audit',audit_type:'atb_fo',standard:true,active:true},
      // v13.56 - grilele cerute de noul ordin la capitolul audituri IPC
      {id:genId('ipc'),name_ro:'Componente de baza IPC (OMS)',name_en:'IPC Core Components (WHO)',color:'#1E3A8A',source_module:'audit',audit_type:'ipcaf',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Preparate sterile',name_en:'Sterile preparations',color:'#0E7490',source_module:'audit',audit_type:'preparate_sterile',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Circuite functionale',name_en:'Functional flows',color:'#7C2D12',source_module:'audit',audit_type:'circuite_functionale',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Auto-evaluare sistem supraveghere',name_en:'Surveillance system self-assessment',color:'#4C1D95',source_module:'audit',audit_type:'autoeval_supraveghere',standard:true,active:true},
      {id:genId('ipc'),name_ro:'Focare epidemice',name_en:'Outbreak management',color:'#D32F2F',source_module:null,audit_type:null,standard:true,active:true}
    ];
  }
  // Migrate waste_codes: add standard codes from Ordinul 1226/2012 if missing, migrate dangerous->category
  var _stdWaste=_seedEn()?[
    {id:'w01',code:'18 01 01',name:'Sharps (needles, scalpels, blades)',category:'periculos',standard:true},
    {id:'w02',code:'18 01 02',name:'Body parts and organs, including blood bags',category:'periculos',standard:true},
    {id:'w03',code:'18 01 03*',name:'Infectious waste (collection and disposal subject to special requirements to prevent infection)',category:'periculos',standard:true},
    {id:'w04',code:'18 01 04',name:'Non-infectious waste (equipment, dressings, disposable clothing)',category:'nepericulos',standard:true},
    {id:'w05',code:'18 01 06*',name:'Hazardous chemicals',category:'periculos',standard:true},
    {id:'w06',code:'18 01 07',name:'Chemicals other than those mentioned in 18 01 06',category:'nepericulos',standard:true},
    {id:'w07',code:'18 01 08*',name:'Cytotoxic and cytostatic medicines',category:'periculos',standard:true},
    {id:'w08',code:'18 01 09',name:'Medicines other than those mentioned in 18 01 08',category:'nepericulos',standard:true},
    {id:'w09',code:'18 01 10*',name:'Amalgam waste from dental care',category:'periculos',standard:true},
    {id:'w10',code:'20 01 01',name:'Paper and cardboard',category:'reciclabil',standard:true},
    {id:'w11',code:'20 01 08',name:'Biodegradable kitchen waste',category:'nepericulos',standard:true},
    {id:'w12',code:'20 03 01',name:'Mixed municipal waste (household)',category:'nepericulos',standard:true}
  ]:[
    {id:'w01',code:'18 01 01',name:'Obiecte ascutite (ace, bisturie, lame)',category:'periculos',standard:true},
    {id:'w02',code:'18 01 02',name:'Parti anatomice si organe, inclusiv pungi de sange',category:'periculos',standard:true},
    {id:'w03',code:'18 01 03*',name:'Deseuri infectioase (a caror colectare si eliminare fac obiectul unor masuri speciale)',category:'periculos',standard:true},
    {id:'w04',code:'18 01 04',name:'Deseuri neinfectioase (echipamente, pansamente, imbracaminte de unica folosinta)',category:'nepericulos',standard:true},
    {id:'w05',code:'18 01 06*',name:'Substante chimice periculoase',category:'periculos',standard:true},
    {id:'w06',code:'18 01 07',name:'Substante chimice, altele decat cele de la 18 01 06',category:'nepericulos',standard:true},
    {id:'w07',code:'18 01 08*',name:'Medicamente citotoxice si citostatice',category:'periculos',standard:true},
    {id:'w08',code:'18 01 09',name:'Medicamente, altele decat cele de la 18 01 08',category:'nepericulos',standard:true},
    {id:'w09',code:'18 01 10*',name:'Deseuri de amalgam de la tratamentele stomatologice',category:'periculos',standard:true},
    {id:'w10',code:'20 01 01',name:'Hartie si carton',category:'reciclabil',standard:true},
    {id:'w11',code:'20 01 08',name:'Deseuri biodegradabile din bucatarii',category:'nepericulos',standard:true},
    {id:'w12',code:'20 03 01',name:'Deseuri municipale amestecate (menajere)',category:'nepericulos',standard:true}
  ];
  if(!CFG.waste_codes||!CFG.waste_codes.length){
    CFG.waste_codes=_stdWaste;
  } else {
    // Migrate old format (dangerous boolean) to new format (category string)
    CFG.waste_codes.forEach(function(w){
      if(!w.category){
        w.category=w.dangerous?'periculos':'nepericulos';
      }
    });
    // Ensure active field exists
    CFG.waste_codes.forEach(function(w){if(w.active===undefined)w.active=true});
    // Ensure all standard codes are present
    var _existCodes={};CFG.waste_codes.forEach(function(w){_existCodes[w.code]=true});
    _stdWaste.forEach(function(sw){
      if(!_existCodes[sw.code]){CFG.waste_codes.push(JSON.parse(JSON.stringify(sw)))}
    });
  }
  if(!CFG.audit_prof_categories||!CFG.audit_prof_categories.length){
    CFG.audit_prof_categories=_seedEn()?['Doctor','Nurse','Nursing auxiliary','Porter','Other']:['Medic','Asistent medical','Infirmiera','Brancardier','Altul'];
  }
  if(!CFG.risk_factors_config||!CFG.risk_factors_config.length){
    CFG.risk_factors_config=_seedEn()?[
      {name:'Central venous catheter (CVC)',pinned:true},{name:'Peripheral venous catheter (PVC)',pinned:true},
      {name:'Urinary catheter',pinned:true},{name:'Endotracheal intubation / mechanical ventilation',pinned:true},
      {name:'Surgery',pinned:true},{name:'Diabetes mellitus',pinned:true},
      {name:'Prior antibiotic therapy (>48h)',pinned:true},{name:'Immunodeficiency / immunosuppression',pinned:true},
      {name:'Obesity',pinned:false},{name:'Cancer / chemotherapy',pinned:false},
      {name:'Prolonged hospitalisation (>7 days)',pinned:false},{name:'Age >65 years',pinned:false},
      {name:'Parenteral nutrition',pinned:false},{name:'Blood transfusion',pinned:false},
      {name:'Surgical drain',pinned:false},
      {name:RF_PREV_ADMISSION,pinned:false}
    ]:[
      {name:'Cateter venos central (CVC)',pinned:true},{name:'Cateter venos periferic (CVP)',pinned:true},
      {name:'Cateter urinar',pinned:true},{name:'Intubatie orotraheala / ventilatie mecanica',pinned:true},
      {name:'Interventie chirurgicala',pinned:true},{name:'Diabet zaharat',pinned:true},
      {name:'Antibioterapie anterioara (>48h)',pinned:true},{name:'Imunodepresie / imunosupresie',pinned:true},
      {name:'Obezitate',pinned:false},{name:'Neoplasm / chimioterapie',pinned:false},
      {name:'Internare prelungita (>7 zile)',pinned:false},{name:'Varsta >65 ani',pinned:false},
      {name:'Nutritie parenterala',pinned:false},{name:'Transfuzie sanguina',pinned:false},
      {name:'Drenaj chirurgical',pinned:false},
      {name:RF_PREV_ADMISSION,pinned:false}
    ];
  }
  // v13.48 - factor nou pentru utilizatorii existenti (se auto-bifeaza din Internari anterioare, pas 2)
  // 0.40 M4: recunoaste si valoarea englezeasca de dinainte de 0.40 (pana o migreaza migrateSeedKeys), deci nu mai adauga a doua varianta
  if(Array.isArray(CFG.risk_factors_config)&&!CFG.risk_factors_config.some(function(f){return rfIsPrevAdm(f&&f.name)})){
    CFG.risk_factors_config.push({name:RF_PREV_ADMISSION,pinned:false});
  }
  let _comorbAdded=false;
  if(!CFG.comorbidities_config||!CFG.comorbidities_config.length){
    CFG.comorbidities_config=_seedEn()?[
      {name:'HTN (Arterial hypertension)',pinned:true},{name:'Type 1 diabetes mellitus',pinned:true},
      {name:'Type 2 diabetes mellitus',pinned:true},{name:'Ischaemic heart disease',pinned:true},
      {name:'COPD',pinned:true},{name:'Chronic kidney disease',pinned:true},
      {name:'Cancer (active or past)',pinned:true},{name:'Obesity',pinned:true},
      {name:'Atrial fibrillation',pinned:false},{name:'Heart failure',pinned:false},
      {name:'Liver cirrhosis',pinned:false},{name:'Cerebrovascular disease (stroke)',pinned:false},
      {name:'Dementia',pinned:false},{name:'Depression',pinned:false},
      {name:'Autoimmune disease',pinned:false},{name:'Organ transplant',pinned:false},
      {name:'Immunosuppression (HIV, chemotherapy)',pinned:false},{name:'Liver failure',pinned:false}
    ]:[
      {name:'HTA (Hipertensiune arteriala)',pinned:true},{name:'Diabet zaharat tip 1',pinned:true},
      {name:'Diabet zaharat tip 2',pinned:true},{name:'Cardiopatie ischemica',pinned:true},
      {name:'BPOC',pinned:true},{name:'Insuficienta renala cronica',pinned:true},
      {name:'Neoplasm (activ sau in antecedente)',pinned:true},{name:'Obezitate',pinned:true},
      {name:'Fibrilatie atriala',pinned:false},{name:'Insuficienta cardiaca',pinned:false},
      {name:'Ciroza hepatica',pinned:false},{name:'Boala cerebrovasculara (AVC)',pinned:false},
      {name:'Dementa',pinned:false},{name:'Depresie',pinned:false},
      {name:'Boala autoimuna',pinned:false},{name:'Transplant organ',pinned:false},
      {name:'Imunodepresie (HIV, chimioterapie)',pinned:false},{name:'Insuficienta hepatica',pinned:false}
    ];_comorbAdded=true;
  }
  if(!CFG.devices_config||!CFG.devices_config.length){
    CFG.devices_config=_seedEn()?[
      {name:'IUC (Indwelling urinary catheter)',pinned:true},{name:'CVC (Central venous catheter)',pinned:true},
      {name:'PVC (Peripheral venous catheter)',pinned:true},{name:'ETI (Endotracheal intubation)',pinned:true},
      {name:'Tracheostomy',pinned:true},{name:'NGT (Nasogastric tube)',pinned:true},
      {name:'Surgical drain',pinned:false},{name:'Dialysis catheter',pinned:false},
      {name:'Arterial catheter',pinned:false},{name:'Epidural catheter',pinned:false},
      {name:'Temporary pacemaker',pinned:false},{name:'ECMO',pinned:false}
    ]:[
      {name:'SUV (Sonda urinara vezicala)',pinned:true},{name:'CVC (Cateter venos central)',pinned:true},
      {name:'CVP (Cateter venos periferic)',pinned:true},{name:'IOT (Intubatie orotraheala)',pinned:true},
      {name:'TR.ST (Traheostomie)',pinned:true},{name:'SNG (Sonda nazogastrica)',pinned:true},
      {name:'Dren chirurgical',pinned:false},{name:'Cateter de dializa',pinned:false},
      {name:'Cateter arterial',pinned:false},{name:'Cateter epidural',pinned:false},
      {name:'Pacemaker temporar',pinned:false},{name:'ECMO',pinned:false}
    ];_comorbAdded=true;
  }
  // Migrate: add deseuri audit category if missing
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='deseuri')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Gestionare deseuri',name_en:'Waste management',color:'#795548',source_module:'audit',audit_type:'deseuri',standard:true,active:true});
    _comorbAdded=true;
  }
  // Add Focare epidemice category if missing (needed for Obiective SMART template)
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>(c.name_ro||'').indexOf('Focare')>=0)){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Focare epidemice',name_en:'Outbreaks',color:'#D32F2F',source_module:'iaam',audit_type:null,standard:true,active:true});
    _comorbAdded=true;
  }
  // v13.55: cele doua grile noi pentru antibiotice (utilizatori existenti)
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(function(c){return c.audit_type==='stewardship'})){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Audit program stewardship ATB',name_en:'ATB stewardship program audit',color:'#166534',source_module:'audit',audit_type:'stewardship',standard:true,active:true});
    _comorbAdded=true;
  }
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(function(c){return c.audit_type==='atb_fo'})){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Audit clinic FO — antibiotice',name_en:'Clinical chart audit — antibiotics',color:'#15803D',source_module:'audit',audit_type:'atb_fo',standard:true,active:true});
    _comorbAdded=true;
  }
  // v13.56: grilele noi de audit IPC (utilizatori existenti)
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(function(c){return c.audit_type==='ipcaf'})){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Componente de baza IPC (OMS)',name_en:'IPC Core Components (WHO)',color:'#1E3A8A',source_module:'audit',audit_type:'ipcaf',standard:true,active:true});
    _comorbAdded=true;
  }
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(function(c){return c.audit_type==='preparate_sterile'})){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Preparate sterile',name_en:'Sterile preparations',color:'#0E7490',source_module:'audit',audit_type:'preparate_sterile',standard:true,active:true});
    _comorbAdded=true;
  }
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(function(c){return c.audit_type==='circuite_functionale'})){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Circuite functionale',name_en:'Functional flows',color:'#7C2D12',source_module:'audit',audit_type:'circuite_functionale',standard:true,active:true});
    _comorbAdded=true;
  }
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(function(c){return c.audit_type==='autoeval_supraveghere'})){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Auto-evaluare sistem supraveghere',name_en:'Surveillance system self-assessment',color:'#4C1D95',source_module:'audit',audit_type:'autoeval_supraveghere',standard:true,active:true});
    _comorbAdded=true;
  }
  // v12.62: Add Governance IPC category (WHO Core Components 1+2+6)
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='governance_ipc')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Governance IPC',name_en:'IPC Governance',color:'#5E35B1',source_module:'audit',audit_type:'governance_ipc',standard:true,active:true});
    _comorbAdded=true;
  }
  // v12.62: Add Precautiuni Izolare category (justificat de rata MDR in spitale romanesti)
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='precautiuni_izolare')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Precautiuni izolare',name_en:'Isolation precautions',color:'#C62828',source_module:'audit',audit_type:'precautiuni_izolare',standard:true,active:true});
    _comorbAdded=true;
  }
  // v12.63: Faza 2 — categoriile medium-priority din WHO/ECDC gap analysis
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='infrastructura_ipc')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Infrastructura IPC',name_en:'IPC Infrastructure',color:'#37474F',source_module:'audit',audit_type:'infrastructura_ipc',standard:true,active:true});
    _comorbAdded=true;
  }
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='epp_ipc')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'EPP (Echipament Individual de Protectie)',name_en:'PPE (Personal Protective Equipment)',color:'#00838F',source_module:'audit',audit_type:'epp_ipc',standard:true,active:true});
    _comorbAdded=true;
  }
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='injection_safety')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Siguranta injectii si sharps',name_en:'Injection Safety & Sharps',color:'#EF6C00',source_module:'audit',audit_type:'injection_safety',standard:true,active:true});
    _comorbAdded=true;
  }
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='ambulatoriu_ipc')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Ambulatoriu IPC',name_en:'Outpatient IPC',color:'#00695C',source_module:'audit',audit_type:'ambulatoriu_ipc',standard:true,active:true});
    _comorbAdded=true;
  }
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='raspuns_focar')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Raspuns la focar',name_en:'Outbreak response',color:'#B71C1C',source_module:'audit',audit_type:'raspuns_focar',standard:true,active:true});
    _comorbAdded=true;
  }
  // v12.65: Vaccinare Personal (doar audit operational, fara stocare date personale — GDPR-safe)
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='vaccinare_personal')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Vaccinare personal (verificare)',name_en:'Personnel vaccination (audit)',color:'#558B2F',source_module:'audit',audit_type:'vaccinare_personal',standard:true,active:true});
    _comorbAdded=true;
  }
  // v12.69: Circuit Lenjerie (din Chestionar Control Asepsie — topic distinct)
  if(CFG.ipc_categories&&CFG.ipc_categories.length&&!CFG.ipc_categories.find(c=>c.audit_type==='circuit_lenjerie')){
    CFG.ipc_categories.push({id:genId('ipc'),name_ro:'Circuit lenjerie',name_en:'Linen and laundry',color:'#6D4C41',source_module:'audit',audit_type:'circuit_lenjerie',standard:true,active:true});
    _comorbAdded=true;
  }
  // Migrate: add HII (High Impact Interventions) audit categories if missing
  var _hiiCats=[
    {id:'hii_iap',name_ro:'Interventii impact major — IAP/VAP',name_en:'High Impact Interventions — VAP',color:'#7C3AED',source_module:'audit',audit_type:'hii_iap',standard:true,active:true},
    {id:'hii_cvp',name_ro:'Interventii impact major — CVP',name_en:'High Impact Interventions — PVC',color:'#2563EB',source_module:'audit',audit_type:'hii_cvp',standard:true,active:true},
    {id:'hii_cvc',name_ro:'Interventii impact major — CVC',name_en:'High Impact Interventions — CVC',color:'#0891B2',source_module:'audit',audit_type:'hii_cvc',standard:true,active:true},
    {id:'hii_ssi',name_ro:'Interventii impact major — SSI',name_en:'High Impact Interventions — SSI',color:'#059669',source_module:'audit',audit_type:'hii_ssi',standard:true,active:true},
    {id:'hii_sst',name_ro:'Interventii impact major — SST',name_en:'High Impact Interventions — SST',color:'#D97706',source_module:'audit',audit_type:'hii_sst',standard:true,active:true},
    {id:'hii_itu',name_ro:'Interventii impact major — ITU',name_en:'High Impact Interventions — CAUTI',color:'#DC2626',source_module:'audit',audit_type:'hii_itu',standard:true,active:true},
    {id:'hii_atb',name_ro:'Utilizare judicioasa antibiotice',name_en:'Antimicrobial Stewardship',color:'#4F46E5',source_module:'audit',audit_type:'hii_atb',standard:true,active:true}
  ];
  if(CFG.ipc_categories&&CFG.ipc_categories.length){
    _hiiCats.forEach(function(hc){
      if(!CFG.ipc_categories.find(c=>c.id===hc.id||c.audit_type===hc.audit_type)){
        CFG.ipc_categories.push(hc);_comorbAdded=true;
      }
    });
  }
  // Ensure all config items have unique IDs
  if(ensureConfigIds()||_comorbAdded){await saveCfg();await migrateDataToIds()}
  updateSidebar();
}
// v13.96 (G-20) - marca de timp pe elementele de configurare MODIFICATE local (sectii, probe, produse…),
// ca merge-ul sa poata propaga redenumirile, paturile, tipul etc. prin last-write-wins pe element.
// Snapshot-ul se compara la fiecare salvare; dupa un merge se reface fara stampile (saveCfg(true)),
// ca elementele venite de la colega sa nu para modificate aici.
var _cfgSnap=null;
// 0.29 (1) - device_day_types: id-ul tipului e cheie in hospital_activity (months[].device_days[id]), deci regula pe element, ca sectiile.
const _CFG_STAMP_KEYS=['sections','biocide_products','waste_recipients','probe_types','waste_codes','doc_categories','infection_types','ipc_categories','atp_surface_types','uv_surface_types','personnel','iaam_custom_cats','device_day_types'];
// 0.29 (1) - campurile de configurare care se sincronizeaza ca o valoare intreaga, „cel mai nou castiga”: scalarii politicii spitalului
// si listele / perechile fara id folosit in inregistrari (factorii de risc se salveaza in fisa dupa NUME, aliasurile sunt perechi, codul
// ATC al antibioticelor personalizate e chiar codul). Pana la 0.28 Object.assign din _smartMergeCfg lua MEREU valoarea din fisier: o
// schimbare locala inca nescrisa se pierdea la primul merge, iar un camp golit (pragul de focar) revenea de la colega.
// Marca e in CFG._cfg_ts[cheie] (ISO), pusa de _cfgStampChanged doar cand valoarea s-a schimbat fata de instantaneu — si cand cheia a
// disparut: marca ramane, deci golirea se propaga. Regula de merge: cfgMergeStamped (sync.js). Ce nu e aici si nu e in _CFG_STAMP_KEYS,
// protectedKeys (sync.js) sau CFG_LOCAL_ONLY trece inca prin Object.assign: o cheie noua de configurare se pune intr-una din liste.
const CFG_SYNC_KEYS=['dp_use_fo','dp_hbv','currency','foc_min_cazuri','cpiaam_name','hospital_code','biocide_budget','dateFormat',
  'backup_interval_days','ast_standard','biocide_guide_notes','biocide_guide_po','aes_date_mode','cpiaam_coordinator',
  'atb_restricted','custom_antibiotics','audit_prof_categories','comorbidities_config','devices_config','risk_factors_config',
  'lab_sample_types','lab_profiles','atb_aliases','germ_aliases','audit_templates','origins','prot_attention_nc','prot_kit_scale'];
// O valoare „goala” (lipsa, null, '', [] sau {}) e una singura: `CFG.lab_profiles=[]` pus la prima deschidere a importului nu e o editare,
// deci nu primeste marca (altfel o lista goala ar deveni „cea mai noua” si ar sterge-o pe a colegei).
function _cfgSyncVal(v){if(v===undefined||v===null||v==='')return '∅';if(typeof v==='object'&&!Object.keys(v).length)return '∅';return JSON.stringify(v)}
function _cfgStampChanged(){
  var snap={},now=new Date().toISOString();
  _CFG_STAMP_KEYS.forEach(function(k){(Array.isArray(CFG[k])?CFG[k]:[]).forEach(function(it){
    if(!it||typeof it!=='object'||!it.id)return;
    var j=JSON.stringify(Object.assign({},it,{_modifiedAt:undefined}));var sk=k+'|'+it.id;
    if(_cfgSnap&&_cfgSnap[sk]!==undefined&&_cfgSnap[sk]!==j)it._modifiedAt=now;
    snap[sk]=j;
  })});
  CFG_SYNC_KEYS.forEach(function(k){var j=_cfgSyncVal(CFG[k]),sk='='+k;
    if(_cfgSnap&&_cfgSnap[sk]!==undefined&&_cfgSnap[sk]!==j){if(!CFG._cfg_ts||typeof CFG._cfg_ts!=='object')CFG._cfg_ts={};CFG._cfg_ts[k]=now}
    snap[sk]=j;
  });
  _cfgSnap=snap;
}
// fromMerge = fara marcaje noi: dupa merge (ce a venit de la colega nu e editare locala) si dupa o restaurare (0.29, ca la inregistrari:
// o restaurare nu e o editare; un backup cu _cfg_ts isi pastreaza marcile, unul fara cade pe regula veche).
// quiet (0.29, 3) = doar la merge: scriere directa in IndexedDB, fara _syncDebounce; daca fisierul trebuie rescris, o decide merge-ul.
async function saveCfg(fromMerge,quiet){if(fromMerge)_cfgSnap=null;_cfgStampChanged();CFG.id=1;if(quiet)await _idbPut('config',CFG);else await pt('config',CFG);_cfgRefresh();updateSidebar()}
// Dupa incarcarea si dupa fiecare salvare a configurarii: moneda (core.js) si ce aplica profilul de tara (profile.js, 0.28).
function _cfgRefresh(){_curRefresh();if(typeof _profileRefresh==='function')_profileRefresh();if(typeof palChartLocale==='function')palChartLocale()}
// Debounced variant — coalesces multiple rapid calls into 1 DB write (prevents double-click duplicates)
var _saveCfgTimer=null,_saveCfgPending=null;
function saveCfgDebounced(){
  if(_saveCfgTimer)clearTimeout(_saveCfgTimer);
  return new Promise(function(resolve){
    _saveCfgPending=resolve;
    _saveCfgTimer=setTimeout(async function(){
      _saveCfgTimer=null;var cb=_saveCfgPending;_saveCfgPending=null;
      try{await saveCfg();if(cb)cb(true)}catch(e){console.warn('saveCfgDebounced:',e);if(cb)cb(false)}
    },350);
  });
}

// v12.72 — ensures v12.62+ IPC categories are present. Apelata si din sync (_importFromHandle)
// dupa ce sync-ul suprascrie CFG.ipc_categories cu lista veche dintr-un fisier generat de o app mai veche.
// Returneaza true daca s-a adaugat ceva (pentru a trigger saveCfg).
function ensureStandardIpcCategories(){
  if(!CFG.ipc_categories||!CFG.ipc_categories.length)return false;
  var changed=false;
  var needed=[
    {at:'governance_ipc',ro:'Governance IPC',en:'IPC Governance',color:'#5E35B1'},
    {at:'precautiuni_izolare',ro:'Precautiuni izolare',en:'Isolation precautions',color:'#C62828'},
    {at:'infrastructura_ipc',ro:'Infrastructura IPC',en:'IPC Infrastructure',color:'#37474F'},
    {at:'epp_ipc',ro:'EPP (Echipament Individual de Protectie)',en:'PPE (Personal Protective Equipment)',color:'#00838F'},
    {at:'injection_safety',ro:'Siguranta injectii si sharps',en:'Injection Safety & Sharps',color:'#EF6C00'},
    {at:'ambulatoriu_ipc',ro:'Ambulatoriu IPC',en:'Outpatient IPC',color:'#00695C'},
    {at:'raspuns_focar',ro:'Raspuns la focar',en:'Outbreak response',color:'#B71C1C'},
    {at:'vaccinare_personal',ro:'Vaccinare personal (verificare)',en:'Personnel vaccination (audit)',color:'#558B2F'},
    {at:'circuit_lenjerie',ro:'Circuit lenjerie',en:'Linen and laundry',color:'#6D4C41'}
  ];
  needed.forEach(function(n){
    if(!CFG.ipc_categories.find(function(c){return c.audit_type===n.at})){
      CFG.ipc_categories.push({id:genId('ipc'),name_ro:n.ro,name_en:n.en,color:n.color,source_module:'audit',audit_type:n.at,standard:true,active:true});
      changed=true;
    }
  });
  return changed;
}

function getP(role){return CFG.personnel.find(p=>p.role===role)||{name:'—',title:''}}
// managerul e rolul „manager”; pana la 1.2 inclusiv iesea directorul medical, cand era completat, deci coperta si semnatura „MANAGER” purtau numele lui
function getMgr(){return getP('manager')}
function getCoord(){return getP('coordinator')}


// ═══ DATA MIGRATION: text→ID ═══
function _matchOldInfToEcdc(text){if(!text)return null;const tl=text.toLowerCase();
  const map={'isc':'SSI-S','situs chirurgical':'SSI-S','its':'C-CVC','tract sangvin':'C-CVC','pneumonie':'PN1','vap':'PN1',
    'itu':'UTI-A','tract urinar':'UTI-A','bacteriemie':'UO','icd':'ICD','clostridioides':'ICD','covid':'COV-MM','sepsis':'CSEP'};
  for(const[k,v] of Object.entries(map)){if(tl.includes(k))return v}return null}
async function migrateDataToIds(){
  let migrated=0;
  // Build lookup maps: name→id for current config
  const secMap={};CFG.sections.forEach(s=>{if(sn(s)!=='?')secMap[sn(s)]=s.id});
  const probeMap={};(CFG.probe_types||[]).forEach(p=>{if(sn(p)!=='?')probeMap[sn(p)]=p.id});
  const infMap={};(CFG.infection_types||[]).forEach(t=>{if(sn(t)!=='?')infMap[sn(t)]=t.id});
  const wasteMap={};(CFG.waste_codes||[]).forEach(w=>{wasteMap[w.code]=w.id});
  const bioMap={};(CFG.biocide_products||[]).forEach(p=>{if(sn(p)!=='?')bioMap[sn(p)]=p.id});
  const docCatMap={};(CFG.doc_categories||[]).forEach(c=>{if(sn(c)!=='?')docCatMap[sn(c)]=c.id});

  // Migrate IAAM records
  const iaamAll=await ga('iaam');
  for(const r of iaamAll){
    let changed=false;
    if(r.section&&!r.section.startsWith('sec_')&&secMap[r.section]){r.section=secMap[r.section];changed=true}
    if(r.infection_type&&!r.infection_type.startsWith('inf_')&&infMap[r.infection_type]){r.infection_type=infMap[r.infection_type];changed=true}
    // Migrate: if iaam_category is empty but infection_type has a value, try to match ECDC code
    if(!r.iaam_category&&r.infection_type){
      const itVal=rInf(r.infection_type);
      // Try matching old infection_type text to ECDC category
      const ecdcMatch=_matchOldInfToEcdc(itVal);
      if(ecdcMatch){r.iaam_category=ecdcMatch;r.infection_type=ecdcMatch;changed=true}
      else{r.iaam_category=r.infection_type;changed=true}
    }
    // Migrate prev_admissions string → array
    if(r.prev_admissions&&typeof r.prev_admissions==='string'){r.prev_admissions=[{hospital:r.prev_admissions,section:'',interval:''}];changed=true}
    // Migrate bulletin_nr string → bulletins array
    if(r.bulletin_nr&&typeof r.bulletin_nr==='string'&&!r.bulletins){r.bulletins=[{nr:r.bulletin_nr,date:''}];changed=true}
    // Migrate comorbidities string → array
    if(r.comorbidities&&typeof r.comorbidities==='string'){r.comorbidities=r.comorbidities.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);changed=true}
    if(changed){await pt('iaam',r);migrated++}
  }
  // Migrate Autocontrol records
  const autoAll=await ga('autocontrol');
  for(const r of autoAll){
    let changed=false;
    if(r.section&&!r.section.startsWith('sec_')&&secMap[r.section]){r.section=secMap[r.section];changed=true}
    if(r.probe_type&&!r.probe_type.startsWith('probe_')&&probeMap[r.probe_type]){r.probe_type=probeMap[r.probe_type];changed=true}
    if(changed){await pt('autocontrol',r);migrated++}
  }
  // Migrate Deseuri records — waste fields are stored as r[wasteCode] → need to change to r[wasteId]
  const desAll=await ga('deseuri');
  for(const r of desAll){
    let changed=false;
    // Check if keys are old codes (contain spaces like '18 01 01') vs new IDs (waste_xxx)
    for(const [code,wId] of Object.entries(wasteMap)){
      if(r[code]!==undefined&&!code.startsWith('waste_')){
        r[wId]=r[code];delete r[code];changed=true;
      }
    }
    if(changed){await pt('deseuri',r);migrated++}
  }
  // Migrate Biocide records
  const bioAll=await ga('biocide');
  for(const r of bioAll){
    let changed=false;
    if(r.product_name&&!r.product_name.startsWith('bio_')&&bioMap[r.product_name]){
      r.product_id=bioMap[r.product_name];changed=true}
    if(changed){await pt('biocide',r);migrated++}
  }
  // Migrate PPS records
  const ppsAll=await ga('pps');
  for(const r of ppsAll){
    let changed=false;
    if(r.section&&!r.section.startsWith('sec_')&&secMap[r.section]){r.section=secMap[r.section];changed=true}
    if(changed){await pt('pps',r);migrated++}
  }
  // Migrate Documents
  const docsAll=await ga('documents');
  for(const r of docsAll){
    let changed=false;
    if(r.category&&!r.category.startsWith('doccat_')&&docCatMap[r.category]){r.category=docCatMap[r.category];changed=true}
    if(changed){await pt('documents',r);migrated++}
  }
  return migrated;
}

// Ensure all config items have IDs (called on load)
function ensureConfigIds(){
  let changed=false;
  // Default names for recovery when objects lose their name field
  const DEF_PROBES=_seedEn()?['Surfaces — other','Airborne microflora','Sterile — instruments','Sterile — water',
    'Sterile — soft materials','Staff hands','Linen','Filters','Tableware','Baby bottles/teats','Humidifiers (bubblers)',
    'Staff nasopharyngeal swabs','Dialysis / hydrotherapy water','Sterilisation biological indicator']:['Suprafete — altele','Aeromicroflora','Sterile — instrumentar','Sterile — apa',
    'Sterile — material moale','Maini personal','Lenjerie','Filtre','Vesela','Biberoane/tetine','Barbotoare',
    'Exsudate nazo-faringiene personal','Apa de dializa / hidroterapie','Test biologic sterilizare'];
  const DEF_INF=_seedEn()?['SSI — Surgical site infection','BSI — Bloodstream infection','Pneumonia/VAP',
    'UTI — Urinary tract infection','Bacteraemia','CDI — Clostridioides difficile','COVID-19','Sepsis','Other']:['ISC — Infectie Situs Chirurgical','ITS — Infectie Tract Sangvin','Pneumonie/VAP',
    'ITU — Infectie Tract Urinar','Bacteriemie','ICD — Clostridioides difficile','COVID-19','Sepsis','Altele'];
  const DEF_DOCCAT=_seedEn()?['Sanitary operating permit',COUNTRY.authorities.publicHealthDir+' approval','Fire safety approval','Environmental permit',
    'Compliance plan',COUNTRY.authorities.publicHealthDir+' inspection report','Accreditation certificate','Other documents']:['Autorizatie Sanitara de Functionare','Aviz '+COUNTRY.authorities.publicHealthDir,'Aviz ISU','Autorizatie de Mediu',
    'Plan de Conformare','Proces-verbal control '+COUNTRY.authorities.publicHealthDir,'Acreditare '+COUNTRY.authorities.accreditation,'Alte documente'];

  // Helper: normalize array — handles strings, objects missing name/id, mixed arrays
  // defaults: optional array of default names, used to recover missing names by index
  function normalizeArr(arr,prefix,defaults){
    if(!arr||!arr.length)return arr;
    const out=[];
    for(let i=0;i<arr.length;i++){
      const item=arr[i];
      if(typeof item==='string'){
        out.push({id:genId(prefix),name:item});changed=true;
      } else if(item&&typeof item==='object'){
        if(!item.id||item.id.includes('NaN')){item.id=genId(prefix);changed=true}
        // Fix missing name — try fallbacks
        if(!item.name||item.name==='undefined'){
          // Try to recover from defaults by index position
          if(defaults&&i<defaults.length){item.name=defaults[i];changed=true}
          else if(item.label){item.name=item.label;changed=true}
          else if(typeof item.value==='string'){item.name=item.value;changed=true}
          else{item.name=prefix+'_'+(i+1);changed=true}
        }
        out.push(item);
      }
    }
    return out;
  }

  // Helper: detect invalid ID (missing, undefined, or contains NaN)
  function badId(id){return !id||id==='undefined'||id.includes('NaN')}

  // Sections — these have more complex structure (beds, code, etc.)
  CFG.sections.forEach(s=>{
    if(badId(s.id)){s.id=genId('sec');changed=true}
    if(!s.name||s.name==='undefined'){s.name=(_seedEn()?'Ward ':'Sectie ')+(CFG.sections.indexOf(s)+1);changed=true}
  });
  // Deduplicate section IDs (if NaN bug created identical IDs)
  const seenSecIds=new Set();CFG.sections.forEach(s=>{if(seenSecIds.has(s.id)){s.id=genId('sec');changed=true}seenSecIds.add(s.id)});
  // Migration: ensure section type field
  CFG.sections.forEach(s=>{if(!s.type){s.type='sectie';changed=true}});
  // Probe types
  CFG.probe_types=normalizeArr(CFG.probe_types,'probe',DEF_PROBES);
  // v13.57 - tipurile noi cerute de ordin, adaugate la utilizatorii existenti. Comparatie pe nume
  // normalizat, ca sa nu duplic daca userul si le-a creat deja manual cu aceeasi denumire.
  (_seedEn()?['Staff nasopharyngeal swabs','Dialysis / hydrotherapy water','Sterilisation biological indicator']:['Exsudate nazo-faringiene personal','Apa de dializa / hidroterapie','Test biologic sterilizare']).forEach(function(nm){
    var exists=(CFG.probe_types||[]).some(function(p){
      var n=(typeof p==='string'?p:(p&&p.name)||'');
      return n.trim().toLowerCase()===nm.trim().toLowerCase();
    });
    if(!exists)CFG.probe_types.push({id:genId('probe'),name:nm});
  });
  // Infection types
  CFG.infection_types=normalizeArr(CFG.infection_types,'inf',DEF_INF);
  // Waste codes: ensure IDs and category field
  (CFG.waste_codes||[]).forEach(w=>{
    if(badId(w.id)){w.id=genId('waste');changed=true}
    if(!w.category){w.category=w.dangerous?'periculos':'nepericulos';changed=true}
  });
  // Biocide products (no defaults — user-defined)
  CFG.biocide_products=normalizeArr(CFG.biocide_products||[],'bio',null);
  // Document categories
  if(!CFG.doc_categories||CFG.doc_categories.length===0){
    CFG.doc_categories=DEF_DOCCAT.map(name=>({id:genId('doccat'),name}));
    changed=true;
  }else{CFG.doc_categories=normalizeArr(CFG.doc_categories,'doccat',DEF_DOCCAT)}
  // ── Deduplicate all config arrays by name (fixes sync merge duplicates) ──
  ['sections','probe_types','infection_types','waste_codes','doc_categories','biocide_products','ipc_categories'].forEach(function(key){
    var arr=CFG[key];if(!arr||!Array.isArray(arr))return;
    var seen={};var deduped=[];
    for(var i=0;i<arr.length;i++){
      var item=arr[i];var base=typeof item==='string'?item:(item.name||item.name_ro||'');
      if(!base){deduped.push(item);continue}
      // v13.94 (G-29) - cheia include TIPUL: un cabinet „Pediatrie" langa sectia „Pediatrie" e o
      // forma acceptata explicit (_secDisplayName), dar dedup-ul pe nume il stergea la pornire.
      var name=base+(typeof item==='object'&&item.type?'|'+item.type:'');
      if(seen[name]){changed=true;continue} // skip duplicate
      seen[name]=true;deduped.push(item);
    }
    CFG[key]=deduped;
  });
  // Personnel: ensure IDs
  (CFG.personnel||[]).forEach(p=>{if(badId(p.id)){p.id=genId('pers');changed=true}});
  // ATP/UV surface types
  (CFG.atp_surface_types||[]).forEach(s=>{if(badId(s.id)){s.id=genId('atp');changed=true}});
  (CFG.uv_surface_types||[]).forEach(s=>{if(badId(s.id)){s.id=genId('uv');changed=true}});
  // IPC categories
  (CFG.ipc_categories||[]).forEach(c=>{if(badId(c.id)){c.id=genId('ipc');changed=true}});
  // IAAM custom categories
  if(!CFG.iaam_custom_cats)CFG.iaam_custom_cats=[];
  // Comorbidities defaults
  if(!CFG.comorbidities_config||!CFG.comorbidities_config.length){
    CFG.comorbidities_config=_seedEn()?[
      {name:'HTN (Arterial hypertension)',pinned:true},{name:'Type 1 diabetes mellitus',pinned:true},
      {name:'Type 2 diabetes mellitus',pinned:true},{name:'Ischaemic heart disease',pinned:true},
      {name:'COPD',pinned:true},{name:'Chronic kidney disease',pinned:true},
      {name:'Cancer (active or past)',pinned:true},{name:'Obesity',pinned:true},
      {name:'Atrial fibrillation',pinned:false},{name:'Heart failure',pinned:false},
      {name:'Liver cirrhosis',pinned:false},{name:'Cerebrovascular disease (stroke)',pinned:false},
      {name:'Dementia',pinned:false},{name:'Depression',pinned:false},
      {name:'Autoimmune disease',pinned:false},{name:'Organ transplant',pinned:false},
      {name:'Immunosuppression (HIV, chemotherapy)',pinned:false},{name:'Liver failure',pinned:false}
    ]:[
      {name:'HTA (Hipertensiune arteriala)',pinned:true},{name:'Diabet zaharat tip 1',pinned:true},
      {name:'Diabet zaharat tip 2',pinned:true},{name:'Cardiopatie ischemica',pinned:true},
      {name:'BPOC',pinned:true},{name:'Insuficienta renala cronica',pinned:true},
      {name:'Neoplasm (activ sau in antecedente)',pinned:true},{name:'Obezitate',pinned:true},
      {name:'Fibrilatie atriala',pinned:false},{name:'Insuficienta cardiaca',pinned:false},
      {name:'Ciroza hepatica',pinned:false},{name:'Boala cerebrovasculara (AVC)',pinned:false},
      {name:'Dementa',pinned:false},{name:'Depresie',pinned:false},
      {name:'Boala autoimuna',pinned:false},{name:'Transplant organ',pinned:false},
      {name:'Imunodepresie (HIV, chimioterapie)',pinned:false},{name:'Insuficienta hepatica',pinned:false}
    ];changed=true;
  }
  // Devices defaults
  if(!CFG.devices_config||!CFG.devices_config.length){
    CFG.devices_config=_seedEn()?[
      {name:'IUC (Indwelling urinary catheter)',pinned:true},{name:'CVC (Central venous catheter)',pinned:true},
      {name:'PVC (Peripheral venous catheter)',pinned:true},{name:'ETI (Endotracheal intubation)',pinned:true},
      {name:'Tracheostomy',pinned:true},{name:'NGT (Nasogastric tube)',pinned:true},
      {name:'Surgical drain',pinned:false},{name:'Dialysis catheter',pinned:false},
      {name:'Arterial catheter',pinned:false},{name:'Epidural catheter',pinned:false},
      {name:'Temporary pacemaker',pinned:false},{name:'ECMO',pinned:false}
    ]:[
      {name:'SUV (Sonda urinara vezicala)',pinned:true},{name:'CVC (Cateter venos central)',pinned:true},
      {name:'CVP (Cateter venos periferic)',pinned:true},{name:'IOT (Intubatie orotraheala)',pinned:true},
      {name:'TR.ST (Traheostomie)',pinned:true},{name:'SNG (Sonda nazogastrica)',pinned:true},
      {name:'Dren chirurgical',pinned:false},{name:'Cateter de dializa',pinned:false},
      {name:'Cateter arterial',pinned:false},{name:'Cateter epidural',pinned:false},
      {name:'Pacemaker temporar',pinned:false},{name:'ECMO',pinned:false}
    ];changed=true;
  }

  return changed;
}

// ═══════════════════════════════════════════════════════════════
// WEIGHTED BEDS (cerinta 6)
// ═══════════════════════════════════════════════════════════════
function parseDM(str){const p=(str||'').split('.');return{day:+p[0]||1,month:+p[1]||1}}
function getWeightedBeds(secIdOrName,year){
  const sec=CFG.sections.find(s=>s.id===secIdOrName)||CFG.sections.find(s=>s.name===secIdOrName);if(!sec)return 0;
  const per=sec.bed_periods||[];if(per.length===0)return sec.beds||0;
  const leap=(year%4===0&&year%100!==0)||year%400===0;const diy=leap?366:365;
  let tbd=0;per.forEach(p=>{
    const s=parseDM(p.start),e=parseDM(p.end);
    const sd=new Date(year,s.month-1,s.day),ed=new Date(year,e.month-1,e.day);
    const days=Math.round((ed-sd)/864e5)+1;tbd+=Math.max(0,days)*(p.beds||0);
  });return tbd/diy;
}
function getTotalWeightedBeds(year){return CFG.sections.reduce((s,sec)=>s+getWeightedBeds(sec.id,year),0)}

