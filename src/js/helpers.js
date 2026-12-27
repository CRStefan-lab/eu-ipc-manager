// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Helpers — Utility Functions
// ═════════════════════════════════════════════════════════════

// v13.12 - parser robust pentru toate formatele de date (records vechi pot avea ISO complet, format RO, timestamp ms, etc.)
// Returneaza Date la 00:00 local sau null pentru input invalid.
// 0.42 (Q3, decizia D3 a lui Fable, 02.11.2026) - o data imposibila nu se mai muta in alta zi: ziua sau luna in afara calendarului
// (30.02, 31.04, 29.02 intr-un an nebisect, luna 0 sau 13) -> null, nu „ziua de dupa” (pana la 0.41 new Date(an,luna,zi) reporta:
// 30.02.2026 iesea 02.03.2026, iar 12/31/2026 citit Z/L/AAAA cu luna 31 iesea 12.07.2028). „Z.L.AA” cu PUNCTE (1.3.26) = 20AA; cu „/”
// sau „-” si an pe doua cifre nu se ghiceste (5/3/26 poate fi 5 martie sau 3 mai) -> null, ca formatul american. Un numar care nu
// e marca de timp in ms (mai putin de 10 cifre, de exemplu serialul Excel 46000) -> null. (Pana la 1.0 aici scria ca serialul il citeste
// parseLabDate: nu il citeste nici ea; o celula .xlsx de tip data ajunge AAAA-LL-ZZ prin dateNF, 1.0 G2-a.)
// Marca de timp in ms (10+ cifre) si ISO cu ora raman cum erau. Inventarul apelantilor: INVESTIGATIE_0.42.md, §7.
function _dateYMD(y,m,d){
  if(!(m>=1&&m<=12&&d>=1&&d<=31))return null;
  var x=new Date(2000,0,1,0,0,0,0);x.setFullYear(y,m-1,d);   // setFullYear: si anii sub 100 (0002-05-01 cat se tasteaza anul) raman anul scris
  return (x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d)?x:null;
}
// 1.0 G2-a (K1b) - celulele de tip data dintr-o foaie .xlsx / .xls / .ods citita cu cellDates:true primesc textul AAAA-LL-ZZ (cu „ hh:mm”
// cand au ora), din valoarea lor, inainte de sheet_to_json(raw:false). Fara asta, formatele de data predefinite ale Excel ies in ordinea
// americana: numFmt 14 „m/d/yy” (3/8/26) si numFmt 22 „m/d/yy h:mm” (3/8/26 10:30), citite apoi zi/luna (3 august). dateNF acopera doar
// formatul 14 (masurat). Textul se scrie cu XLSX.SSF.format, nu cu getDate(): obiectul Date facut de cellDates e ora 00:00 UTC, deci intr-un
// fus la vest de Greenwich getDate() da ziua de dinainte (masurat pe America/New_York). O celula doar cu ora (ziua 0 a Excel) ramane cum e.
// Celulele text nu se ating. Intoarce cate celule a rescris.
function xlsxIsoDates(ws){
  if(!ws||typeof XLSX==='undefined'||!XLSX.SSF)return 0;
  var n=0;
  Object.keys(ws).forEach(function(k){
    if(k.charAt(0)==='!')return;var c=ws[k];
    if(!c||c.t!=='d'||Object.prototype.toString.call(c.v)!=='[object Date]'||isNaN(c.v))return;
    var d=XLSX.SSF.format('yyyy-mm-dd',c.v);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d<'1900-01-01')return;
    var h=XLSX.SSF.format('hh:mm',c.v);
    c.w=h==='00:00'?d:d+' '+h;n++;
  });
  return n;
}
function parseDate(s){
  if(!s)return null;
  if(s instanceof Date)return isNaN(s)?null:new Date(s.getFullYear(),s.getMonth(),s.getDate(),0,0,0,0);
  s=String(s).trim();if(!s)return null;
  var m;
  // 1. Format input type=date: YYYY-MM-DD
  if((m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/)))return _dateYMD(+m[1],+m[2],+m[3]);
  // 2. ISO complet cu T: YYYY-MM-DDTHH:MM:SS[.ms][Z|±HH:MM] — ziua scrisa trebuie sa existe; apoi ziua LOCALA a momentului, ca inainte
  if((m=s.match(/^(\d{4})-(\d{2})-(\d{2})T/))){
    if(!_dateYMD(+m[1],+m[2],+m[3]))return null;
    var p=new Date(s);
    return isNaN(p)?null:new Date(p.getFullYear(),p.getMonth(),p.getDate(),0,0,0,0);
  }
  // 3. Format RO: DD.MM.YYYY / DD/MM/YYYY / DD-MM-YYYY
  if((m=s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/)))return _dateYMD(+m[3],+m[2],+m[1]);
  // 3b. DD.MM.YY, doar cu puncte -> 20YY; cu „/” sau „-” nu se ghiceste
  if((m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2})$/)))return _dateYMD(2000+(+m[3]),+m[2],+m[1]);
  if(/^\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2}$/.test(s))return null;
  // 4. Timestamp ms (10+ cifre)
  if(/^\d{10,}$/.test(s)){
    var p2=new Date(parseInt(s,10));
    return isNaN(p2)?null:new Date(p2.getFullYear(),p2.getMonth(),p2.getDate(),0,0,0,0);
  }
  // 4b. Orice alt numar (serial Excel, an singur, zecimal, negativ) -> null
  if(/^-?\d+([.,]\d+)?$/.test(s))return null;
  // 5. Fallback parser nativ (texte de felul „March 1, 2026”)
  var fb=new Date(s);
  return isNaN(fb)?null:new Date(fb.getFullYear(),fb.getMonth(),fb.getDate(),0,0,0,0);
}
// ISO YYYY-MM-DD din orice format suportat (sau null daca invalid). Folosit pentru chei de zi in calendar grid.
function parseDateISO(s){var dt=parseDate(s);if(!dt)return null;return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0')}

// Toast notification
function showToast(msg,ms){
  const t=document.createElement('div');
  t.className='hlp-toast';   // D5a: regula body>div.hlp-toast din styles.css
  t.setAttribute('role','status');
  // 1.3 (4): deasupra mesajelor inca afisate, ca un mesaj nou sa nu acopere butonul „Anuleaza”
  const on=[...document.querySelectorAll('.hlp-toast')].map(e=>window.innerHeight-e.getBoundingClientRect().top);if(on.length)t.style.bottom=Math.round(Math.max(...on)+8)+'px';
  t.textContent=msg;document.body.appendChild(t);t._tm=setTimeout(()=>t.remove(),ms||3000);
  return t;
}

// A2-02 - confirmare vizibila dupa o salvare reusita. 27 de cai de salvare se terminau cu
// `closeM();render()` si atat: dialogul disparea si userul nu avea niciun semn ca inregistrarea
// chiar a intrat. Se vedea doar daca randul aparea in tabelul de dedesubt — dar nu apare cand
// inregistrarea cade sub un filtru activ, intr-o sectiune pliata sau in alt an.
// `saveHA` din Statistici facea deja asta corect; acum e la fel peste tot.
// 1.3 (2): bifa desenata in mesaj, iar dupa redesenare randul salvat se lumineaza in lista (svMark, ui.js). more = „Salveaza si adauga alta”: dialogul se
// redeschide peste lista, deci randurile seriei se arata toate la inchiderea lui.
function toastSaved(more){const t=showToast(CFG.lang==='en'?'Saved':'Salvat');t.classList.add('sv');t.insertAdjacentHTML('afterbegin',ico('check'));svMark(t,more)}

// A2-05 - mesaj de eroare lizibil, in locul textului brut al exceptiei.
// 45 de locuri afisau `alert('Eroare: '+e.message)`, adica lucruri de tipul
// „Failed to execute 'getFileHandle' on 'FileSystemDirectoryHandle'" unei asistente de spital:
// niciun indiciu despre ce s-a intamplat si ce are de facut. Acum: ce a esuat, ce se poate face,
// iar detaliul tehnic ramane in consola, pentru diagnostic.
function errAlert(e,roMsg,enMsg){
  console.error(roMsg||'Eroare:',e);
  var en=CFG.lang==='en';
  var det=(e&&e.message)?String(e.message):String(e||'');
  var hint='';
  if(/NotAllowedError|SecurityError|permission/i.test(det))
    hint=en?'The browser blocked access to the file. Reconnect the file or folder from Settings.'
           :'Browserul a blocat accesul la fisier. Reconecteaza fisierul sau folderul din Configurare.';
  else if(/NotFoundError|no such file|could not be found/i.test(det))
    hint=en?'The file or folder no longer exists at that location.'
           :'Fisierul sau folderul nu mai exista la locatia respectiva.';
  else if(/QuotaExceeded|storage/i.test(det))
    hint=en?'The browser has run out of storage space. Export a backup and remove old attachments.'
           :'Nu mai este spatiu de stocare in browser. Exporta un backup si elimina atasamente vechi.';
  else if(/JSON|Unexpected token|Unexpected end/i.test(det))
    hint=en?'The file is not a valid '+COUNTRY.app.shortName+' backup — it may be damaged or the wrong file.'   // 0.39 T4a: numele aplicatiei
           :'Fisierul nu este un backup '+COUNTRY.app.shortName+' valid — poate fi deteriorat sau alt fisier.';
  else if(/NetworkError|Failed to fetch|ERR_/i.test(det))
    hint=en?'No connection could be made. Check the internet connection.'
           :'Nu s-a putut face conexiunea. Verifica legatura la internet.';
  else
    hint=en?'If it keeps happening, take a screenshot and report it.'
           :'Daca se repeta, fa o captura de ecran si semnaleaza problema.';
  alert((en?(enMsg||'The operation failed.'):(roMsg||'Operatiunea nu a reusit.'))+'\n\n'+hint);
}

// A2-04 - traducerea mesajelor de validare si eroare. Dictionarul MSG_EN (data_lang.js) e cheiat
// pe textul ROMANESC, deci call site-ul ramane lizibil si nu e nevoie de 79 de nume de chei noi.
// Orice text fara traducere cade pe romana — nimic nu dispare si nimic nu afiseaza o cheie bruta.
function _M(ro){
  if(!CFG||CFG.lang!=='en')return ro;
  return (typeof MSG_EN!=='undefined'&&MSG_EN[ro])?MSG_EN[ro]:ro;
}

// A2-04b - mesaje cu valori interpolate. `_M` merge doar pe text fix, pentru ca dictionarul e
// cheiat pe sirul complet: `alert('Importate '+n+' probe')` ar cere o cheie diferita pentru
// fiecare valoare a lui n. Aici cheia e SABLONUL, cu locuri marcate {asa}, iar valorile se
// substituie dupa traducere — deci un singur rand in dictionar acopera toate valorile.
function _Mf(ro,params){
  var s=_M(ro);
  if(params)Object.keys(params).forEach(function(k){s=s.split('{'+k+'}').join(params[k])});
  return s;
}

// Activity log (localStorage, max 20 entries)
function logActivity(text){
  const log=getActivityLog();
  log.unshift({time:new Date().toISOString(),text:text});
  if(log.length>20)log.length=20;
  try{localStorage.setItem(LSP+'activity',JSON.stringify(log))}catch(e){console.warn('activity',e)}   // browserul plin: jurnalul nu opreste o salvare reusita
}
function getActivityLog(){try{const l=JSON.parse(localStorage.getItem(LSP+'activity')||'[]');return Array.isArray(l)?l:[]}catch(e){return []}}

// A1-35 - eticheta pentru o referinta care nu mai exista in configurare.
// Inainte, cei patru helperi de mai jos intorceau ID-UL BRUT cand elementul fusese sters, deci
// in Ancheta Epidemiologica, in tabelele Raportului Anual si chiar in NUMELE fisierului livrat
// aparea „s_a3f9c2d1e8b04a7f". Un cod intern nu spune nimic destinatarului unui raport trimis
// la DSP si nu e cautabil nici macar in aplicatie.
// CONSECINTA ASUMATA: in `analysis.js` si in tabelele de distributie din `rapoarte.js`
// rezultatul e folosit drept CHEIE de grupare, deci toti orfanii se aduna acum intr-un SINGUR
// rand in loc de cate unul per cod. Totalul nu se schimba, iar un rand cu eticheta clara e mai
// onest decat trei randuri cu coduri opace pe care nimeni nu le poate interpreta.
// Numele de fisier au helper separat (_orphanFile), pentru ca eticheta cu spatii si paranteze
// ar deveni „_sters_din_configurare_" dupa curatarea caracterelor.
function _orphanLabel(){return CFG.lang==='en'?'(deleted from settings)':'(sters din configurare)'}
// v14.21 - numele unui element de configurare dupa id (A11, semnalare EU 20.10.2026), cu doua nuante RO: inregistrarile vechi de UV
// (si datele demo) tin NUMELE suprafetei, nu id-ul (editUv selecteaza si dupa nume), deci se cauta si dupa nume; iar o valoare care
// nu arata ca un id (prefix_cod) e un nume vechi si se afiseaza ca atare — „(sters din configurare)” ar fi sters informatia.
// Doar un id care nu mai exista primeste _orphanLabel(). Text simplu: cine il pune in HTML il trece prin esc().
// (Copiat din CPIAAM 14.21 la IPC Manager 0.38 P5; inlocuieste regula din 0.38 P1, care dadea eticheta orfana si unui nume vechi.)
function _cfgItemName(list,v){
  if(!v)return '';var l=list||[],k=String(v);
  var s=l.find(function(x){return x&&x.id===k})||l.find(function(x){return x&&String(x.name||'').toLowerCase()===k.toLowerCase()});
  if(s)return s.name;
  return /^[a-z]+_[A-Za-z0-9]+$/.test(k)?_orphanLabel():k;
}
function _orphanFile(){return CFG.lang==='en'?'deleted_item':'element_sters'}
// Numele sectiei, curatat pentru un nume de fisier. O sectie stearsa nu produce
// "_sters_din_configurare_", ci o eticheta scurta si lizibila.
function _secFileName(id){
  var s=(CFG.sections||[]).find(function(x){return x.id===id})||(CFG.sections||[]).find(function(x){return x.name===id});
  var t=s?_secDisplayName(s):_orphanFile();
  return String(t).replace(/[^a-zA-Z0-9]/g,'_').replace(/_+/g,'_').replace(/^_+|_+$/g,'');
}

// Resolve ID→name for each config type. Returns name or the orphan label if not found.
function rSec(id){if(!id)return '—';const s=CFG.sections.find(x=>x.id===id)||CFG.sections.find(x=>x.name===id);return s?_secDisplayName(s):_orphanLabel()}
function secLabel(secId){const sec=CFG.sections.find(s=>s.id===secId)||CFG.sections.find(s=>s.name===secId);if(!sec)return CFG.lang==='en'?'Ward —':'Sectia —';const t=sec.type||'sectie';if(CFG.lang==='en'){const pe={sectie:'Ward',compartiment:'Unit',spitalizare_zi:'Day hospital',cpu_upu:'ED',bloc_operator:'Operating theatre',bloc_alimentar:'Hospital kitchen',spalatorie:'Laundry',laborator:'Laboratory',cabinet:'Outpatient clinic',explorari:'Functional diagnostics',radiologie:'Radiology/Imaging',serviciu:'Service',altul:''};const p=pe[t]!==undefined?pe[t]:'Ward';return (p?p+': ':'')+(sec.name||sec.id)}const prefixes={sectie:'Sectia',compartiment:'Compartimentul',spitalizare_zi:'Spitalizare de Zi',cpu_upu:'CPU/UPU',bloc_operator:'Bloc Operator',bloc_alimentar:'Bloc Alimentar',spalatorie:'Spalatoria',laborator:'Laboratorul',cabinet:'Cabinetul',explorari:'Explorari Functionale',radiologie:'Radiologie/Imagistica',serviciu:'Serviciul',altul:''};return (prefixes[t]||'Sectia')+' '+(sec.name||sec.id)}
// 0.39 T4b (D4) - numele echipei acolo unde editia RO scrie „CPIAAM” (COUNTRY.app): f='n' nominativ (subiect, dupa prepozitie:
// „catre …”, „la …”), 'g' genitiv (dupa un substantiv: „sedinta …”, „seful …”), 's' forma scurta (titlu, eticheta, semnatura).
// c='cap' = majuscula initiala (inceput de celula), 'up' = majuscule (semnaturi). In editia RO toate dau „CPIAAM”, deci textul ramane
// byte cu byte; in editia EU, in romana, „echipa de prevenire a infectiilor” / „echipei …” / „echipa PCI”, in engleza „IPC team”.
// 0.40 (M3, D5) - prin cpv: profilul de tara (team.*), altfel editia.
function _team(f,c){var v=String(cpv(f==='g'?'team.nameGen':f==='s'?'team.nameShort':'team.name'));
  return c==='up'?v.toUpperCase():c==='cap'?v.charAt(0).toUpperCase()+v.slice(1):v}
// Comparatia cu termenul (ca MAN_IF): acordul gramatical care difera intre „CPIAAM” (substantiv neutru, nedeclinat) si „echipa” (feminin).
function _teamIsCpiaam(){return cpv('team.name')==='CPIAAM'}
// Dupa un substantiv masculin / neutru nearticulat („Raport Anual …”, „Document intern …”): „CPIAAM” sau „al echipei …”; agentul
// unui participiu („Elaborat …”): „CPIAAM” sau „de echipa PCI”. Tot comparatia cu termenul: editia RO ramane byte cu byte.
function _teamAl(){return _teamIsCpiaam()?_team('s'):'al '+_team('g')}
function _teamBy(){return _teamIsCpiaam()?_team('s'):'de '+_team('s')}
// Eticheta din titlul unui document („Raport Anual CPIAAM”, „PV Sedinta CPIAAM”): editia RO o pastreaza, editia EU scrie doar
// „Raport Anual” / „PV Sedinta”, ca manualul (manual_eu.js, R5) si ca numele fisierelor (reportFileTag).
function _teamTag(){return _teamIsCpiaam()?' '+_team('s'):''}
const ROLE_MAP={get coordinator(){return 'Coordonator '+_team('s')},medic_bi:'Medic Boli Infectioase',asistent_igiena:'Asistent Igiena',director_medical:'Director medical',manager:'Manager',sef_sectie:'Sef Sectie',asistent_sef:'Asistent Sef',administrator:'Administrator',responsabil_deseuri:'Responsabil deseuri',other:'Altul'};
// v0.1 EU - denumirile rolurilor in engleza (wizard, Configurare, semnaturi). Cheile raman aceleasi.
const ROLE_MAP_EN={coordinator:'IPC lead',medic_bi:'Infectious diseases physician',asistent_igiena:'IPC nurse',director_medical:'Medical director',manager:'Hospital manager',sef_sectie:'Head of ward',asistent_sef:'Head nurse',administrator:'Administrator',responsabil_deseuri:'Waste manager',other:'Other'};
function _roleMap(){return CFG&&CFG.lang==='en'?ROLE_MAP_EN:ROLE_MAP}
const ROLE_HIDDEN_FROM_USER_MENU=['director_medical','manager'];
function roleOpts(sel){return Object.entries(_roleMap()).map(([v,n])=>'<option value="'+v+'"'+(sel===v?' selected':'')+'>'+esc(n)+'</option>').join('')}
function roleName(role){return _roleMap()[role]||role||(CFG&&CFG.lang==='en'?'Other':'Altul')}
function rProbe(id){if(!id)return '—';const a=CFG.probe_types||[];const p=a.find(x=>x.id===id)||a.find(x=>x.name===id);return p?(p.name||p.id):_orphanLabel()}
function rInf(id){if(!id)return '—';return iaamCatLabel(id)}
function rBioProd(id){if(!id)return '—';const a=CFG.biocide_products||[];const p=a.find(x=>x.id===id)||a.find(x=>x.name===id);return p?(p.name||p.id):_orphanLabel()}
function rDocCat(id){if(!id)return '—';const a=CFG.doc_categories||[];const c=a.find(x=>x.id===id)||a.find(x=>x.name===id);return c?(c.name||c.id):_orphanLabel()}

// Safe name accessor — never returns undefined
function sn(obj){if(!obj)return '—';if(typeof obj==='string')return obj;return obj.name||obj.label||obj.code||obj.id||'?'}

// A2-01 - mesaj pentru campul obligatoriu „Sectia". Cand spitalul nu are inca nicio sectie
// configurata, dropdown-ul contine doar „—", deci „Selecteaza sectia." cerea ceva imposibil
// de facut din acel ecran, fara nicio indicatie unde se rezolva. Acum mesajul numeste locul.
// Intoarce true daca validarea a esuat, ca sa se poata scrie: if(needSection(sec))return;
function needSection(val){
  if(val)return false;
  var en=CFG.lang==='en';
  if(!(CFG.sections||[]).length){
    alert(en?'No ward or structure is configured yet.\n\nGo to Settings → Wards / Structures and add at least one, then come back.'
            :'Nu ai inca nicio sectie sau structura configurata.\n\nMergi la Configurare → Sectii / Structuri, adauga cel putin una, apoi revino aici.');
  }else{
    alert(en?'Select the ward.':'Selecteaza sectia.');
  }
  return true;
}

// Check if a probe type applies to a section (for autocontrol filtering)
function isProbeApplicable(secId,ptId){
  const sec=CFG.sections.find(x=>x.id===secId);
  if(!sec)return true;
  const ap=sec.applicable_probes;
  if(!ap||!Array.isArray(ap)||ap.length===0)return true; // all applicable by default
  return ap.includes(ptId);
}
function getApplicableCombinations(probeTypes,sections){
  let count=0;
  probeTypes.forEach(pt=>{sections.forEach(s=>{if(isProbeApplicable(s.id,pt.id))count++})});
  return count;
}

// v0.7 - prefixul nu se adauga cand numele il spune deja („Cab. Cabinet Medicina Interna”, „SpZi Spitalizare de zi ...”)
// v0.18 - in engleza abrevierile romanesti („Cab.”, „SpZi”) nu spun nimic: sufix „(clinic)” / „(day hospital)”, si doar
// cand numele nu o spune deja („Internal Medicine Outpatient Clinic” ramane asa). In romana, neschimbat.
function _secDisplayName(s){var n=sn(s);
  if(CFG.lang==='en'){
    if(s.type==='cabinet'&&!/^cab|\b(clinic|outpatient)\b/i.test(n))return n+' (clinic)';
    if(s.type==='spitalizare_zi'&&!/^(spzi|spitalizare de zi)|\bday (hospital|care)\b/i.test(n))return n+' (day hospital)';
    return n;
  }
  if(s.type==='cabinet'&&!/^cab/i.test(n))return 'Cab. '+n;if(s.type==='spitalizare_zi'&&!/^(spzi|spitalizare de zi|day hospital|day care)/i.test(n))return 'SpZi '+n;return n}
function secOpts(selId){return CFG.sections.slice().sort(function(a,b){return _secDisplayName(a).localeCompare(_secDisplayName(b))}).map(s=>'<option value="'+esc(s.id)+'" '+(s.id===selId?'selected':'')+'>'+esc(_secDisplayName(s))+'</option>').join('')}
// v13.23 - 3 grupuri: Spital sectii/structuri, Spitalizare de Zi, Ambulatoriu cabinete
// 0.37 (B) - grupa unei structuri, aceeasi impartire ca secOptsGrouped: 'ambul' (cabinet), 'spzi' (spitalizare de zi), 'spital' (restul)
function secGroupOf(s){return s&&s.type==='cabinet'?'ambul':s&&s.type==='spitalizare_zi'?'spzi':'spital'}
function secOptsGrouped(selId){
  var sp=[],sz=[],am=[];
  CFG.sections.forEach(function(s){
    if(s.type==='cabinet')am.push(s);
    else if(s.type==='spitalizare_zi')sz.push(s);
    else sp.push(s);
  });
  sp.sort(function(a,b){return sn(a).localeCompare(sn(b))});
  sz.sort(function(a,b){return sn(a).localeCompare(sn(b))});
  am.sort(function(a,b){return sn(a).localeCompare(sn(b))});
  var isEN=CFG.lang==='en';   // v0.18 - etichetele grupurilor erau doar in romana
  var h='<optgroup label="'+(isEN?'Hospital - Wards / Units':'Spital - Sectii / Structuri')+'">'+sp.map(function(s){return '<option value="'+esc(s.id)+'"'+(s.id===selId?' selected':'')+'>'+esc(sn(s))+'</option>'}).join('')+'</optgroup>';
  if(sz.length)h+='<optgroup label="'+(isEN?'Day Hospital':'Spitalizare de Zi')+'">'+sz.map(function(s){return '<option value="'+esc(s.id)+'"'+(s.id===selId?' selected':'')+'>'+esc(_secDisplayName(s))+'</option>'}).join('')+'</optgroup>';
  if(am.length)h+='<optgroup label="'+(isEN?'Outpatient - Clinics':'Ambulatoriu - Cabinete')+'">'+am.map(function(s){return '<option value="'+esc(s.id)+'"'+(s.id===selId?' selected':'')+'>'+esc(_secDisplayName(s))+'</option>'}).join('')+'</optgroup>';
  return h;
}

// Generic opts from array of {id,name}
function optsId(arr,selId){return (arr||[]).slice().sort(function(a,b){var na=typeof a==='string'?a:(a.name||a.id||'');var nb=typeof b==='string'?b:(b.name||b.id||'');return na.localeCompare(nb)}).map(v=>{const id=v.id||v.name||v;const nm=v.name||v.id||v;const sel=id===selId||nm===selId;return '<option value="'+esc(id)+'" '+(sel?'selected':'')+'>'+esc(nm)+'</option>'}).join('')}

// v13.62 - parser numeric pentru valori venite din fisiere externe (Excel, CSV, LIS).
// Importurile faceau `parseFloat(String(v).replace(/\s/g,'').replace(',','.'))`, care merge pe
// „1,5" dar cade pe orice valoare care are SI separator de mii SI zecimale: „12.500,00" devenea
// 12,5, adica de o mie de ori mai putin. La biocide era agravat de `sheet_to_json(...,raw:false)`,
// care intoarce textul FORMATAT al celulei — deci o balanta de farmacie cu format contabil intra
// exact in forma care se sparge, iar costul biocidelor pe zi-pat iesea cu trei ordine de marime
// sub realitate, fara nicio eroare in consola.
// Regula: cand exista ambii separatori, ultimul e cel zecimal, restul sunt de mii.
// Cand exista unul singur urmat de exact 3 cifre, cazul e ambiguu („1.234" / „1,234"): aplicam
// conventia romaneasca — punctul e mereu separator de mii, virgula e mereu zecimala. Asta
// pastreaza si comportamentul vechi pentru „1,234", ca sa nu se schimbe date deja importate.
function parseLocalNum(v){
  if(v===undefined||v===null||v==='')return 0;
  if(typeof v==='number')return isFinite(v)?v:0;
  var s=String(v).trim();
  if(!s)return 0;
  s=s.replace(/[^\d.,\-]/g,'');
  if(!s||s==='-')return 0;
  var neg=s.charAt(0)==='-';
  s=s.replace(/-/g,'');
  if(!s)return 0;
  var lastC=s.lastIndexOf(','),lastD=s.lastIndexOf('.');
  var dec;
  if(lastC<0&&lastD<0)dec=-1;
  else if(lastC>=0&&lastD>=0)dec=Math.max(lastC,lastD);
  else{
    var only=lastC>=0?lastC:lastD;
    var cnt=(s.match(lastC>=0?/,/g:/\./g)||[]).length;
    if(cnt>1)dec=-1;   // v13.97 - acelasi separator de mai multe ori („1,000,000") e sigur separator de mii
    else if(s.length-only-1===3&&s.charAt(only)==='.')dec=-1;
    else dec=only;
  }
  var intPart=dec>=0?s.slice(0,dec):s;
  var frac=dec>=0?s.slice(dec+1):'';
  intPart=intPart.replace(/[.,]/g,'');
  frac=frac.replace(/[.,]/g,'');
  var n=parseFloat((intPart||'0')+(frac?'.'+frac:''));
  if(!isFinite(n))return 0;
  return neg?-n:n;
}

// v13.62 - tokenizer CSV corect. Importurile foloseau `l.match(/(".*?"|[^,]+)/g)`, care NU
// produce token pentru un camp gol: „a,,b" da 2 tokeni in loc de 3, deci toate coloanele de
// dupa prima celula goala se deplaseaza cu una si valorile ajung tacut in campuri gresite.
// Trateaza si ghilimelele duplicate din interiorul unui camp („" → ").
function _csvSplit(line,sep){
  sep=sep||',';
  var out=[],cur='',q=false;
  for(var i=0;i<line.length;i++){
    var ch=line.charAt(i);
    if(q){
      if(ch==='"'){if(line.charAt(i+1)==='"'){cur+='"';i++}else q=false}
      else cur+=ch;
    }else{
      if(ch==='"')q=true;
      else if(ch===sep){out.push(cur);cur=''}
      else cur+=ch;
    }
  }
  out.push(cur);
  return out.map(function(s){return s.trim()});
}

// v0.2 EU - in engleza: 55,297 si 85.6 % (separatoare englezesti); in romana ramane 55.297 si 85,6 %.
// 1.3: un text care nu e numar (camp stricat) da „—”, ca fnd; un numar scris ca text ramane cum era
function fn(n){if(typeof n==='string'&&isNaN(+n))return '—';return n!=null?n.toLocaleString(CFG.lang==='en'?'en-GB':'ro-RO'):'—'}
function fp(n,d){return d>0?(CFG.lang==='en'?(n/d*100).toFixed(1):(n/d*100).toFixed(1).replace('.',','))+' %':'—'}
// 0.34 (53) - zero nu e alarma. Un procent fara numitor nu e „0 %”: e o masuratoare care lipseste („—” gri, ca ratele din 0.7).
// pctOrDash(n,d,txt): d>0 → txt (textul de azi al locului, ca demo-ul si editia RO sa ramana identice) sau, fara txt, procentul
// cu o zecimala si separatoarele limbii; altfel nd(). Insigna calculata din procent (tinta OMS, „conform”) se pune doar cand d>0.
// Aceeasi regula pentru cantitati fara nicio inregistrare in an (kg, bani): nd() in loc de „0 kg”.
function nd(){return '<span class="nd">—</span>'}
// 1.0 G2-b (K4) - un numarator care nu e numar (NaN, undefined, text) da si el „—”: pana la 1.0 fnd(NaN) dadea „—” si i se lipea „%”
function pctOrDash(n,d,txt){if(!(d>0))return nd();if(txt!==undefined)return txt;var x=+n;if(!isFinite(x))return nd();return fnd(x/d*100,1)+'%'}
// 1.4 (26.12.2026) - procentul unui audit, sau null cand nu are unul: camp gol, ori niciun punct evaluat (auditurile vechi goale s-au salvat cu 0 %,
// de dinainte ca _audNeedAnswers sa le opreasca). null nu e 0: auditul se numara, dar nu intra in medie, nu e „sub 80 %” si se afiseaza „—”.
// Orice medie de audituri trece prin audAvg; cate au ramas in afara o spune audNoPctNote.
function audPct(r){
  if(!r||(r.total_items!=null&&r.total_items!==''&&!(+r.total_items>0)))return null;
  var p=r.compliance_pct;return p==null||p===''||!isFinite(+p)?null:+p;
}
function audPctList(l){return (l||[]).map(audPct).filter(function(p){return p!==null})}
function audAvg(l){var v=audPctList(l);return v.length?v.reduce(function(s,x){return s+x},0)/v.length:null}
function audNoPct(l){return (l||[]).length-audPctList(l).length}
function audNoPctNote(l,isEN){var n=audNoPct(l);return !n?'':isEN?n+(n===1?' audit without a percentage is':' audits without a percentage are')+' not counted in the average.':
  roNum(n,'audituri','audit')+' fara procent nu intra in medie.'}
// 0.34 (54) - un singur ecran gol: fraza, cel mult o actiune (buton plin) si capitolul din manual. text/note sunt HTML gata
// tradus; act = {label, onclick, ico} sau null; man = id-ul capitolului (MAN_SECTIONS) sau null; cls = 'es-sm' (caseta mica,
// in grafice si deasupra unei liste). Casetele „nu corespunde filtrelor” raman simple: acolo actiunea e sa schimbi filtrul.
function emptyState(text,act,man,note,cls){
  return '<div class="es'+(cls?' '+cls:'')+'"><p>'+text+'</p>'+(note?'<p class="es-note">'+note+'</p>':'')+_esTail(act,man)+'</div>';
}
// Aceeasi actiune si acelasi link pe o caseta .es deja scrisa in modul (textul ei, deci si sirul romanesc, ramane cum e):
// se pun inaintea primului </div> de dupa class="es" (casetele .es nu au div-uri in ele).
function esAct(box,act,man){
  var i=box.indexOf('class="es'),j=i<0?-1:box.indexOf('</div>',i);
  return j<0?box:box.slice(0,j)+_esTail(act,man)+box.slice(j);
}
function _esTail(act,man){
  return (act?'<button class="btn bp" onclick="'+act.onclick+'">'+(act.ico?ico(act.ico):'')+act.label+'</button>':'')+
    (man?'<div class="es-man"><a href="#" onclick="_goManual('+_jsArg(man)+');return false">'+ico('book-open')+'Manual: '+_manTitle(man)+'</a></div>':'');
}
// 1.2 (paginile incarcate) - meniul derulant pentru actiunile rare (documentele Word ale unei pagini, actiunile rare ale unui
// rand): un buton conturat care deschide o lista. items = [{label, onclick, ico}] (label = HTML gata tradus, onclick = codul
// handlerului de azi, neschimbat); o = {v: varianta butonului ('bw' implicit), ico, title, solo: doar iconita}. Lista se inchide la
// alegere (_mddClose), la click in afara si la Escape (ui.js). Elementele listei nu sunt .btn: sunt randuri de meniu.
function menuDD(label,items,o){o=o||{};
  return '<details class="mdd" ontoggle="_mddPlace(this)"><summary class="btn '+(o.v||'bw')+' bsm" aria-haspopup="menu"'+(o.title?' title="'+esc(o.title)+'" aria-label="'+esc(o.title)+'"':'')+'>'+
    (o.ico?ico(o.ico):'')+(o.solo?'':label+ico('chevron-down'))+'</summary><div class="mdd-list" role="menu">'+
    items.map(function(it){return '<button type="button" class="mdd-it" role="menuitem"'+(it.title?' title="'+esc(it.title)+'"':'')+' onclick="_mddClose(this);'+it.onclick+'">'+(it.ico?ico(it.ico):'')+it.label+'</button>'}).join('')+
    '</div></details>';
}
// Lista se aseaza fata de fereastra (position:fixed), ca sa nu fie taiata de un tabel cu derulare laterala sau de un panou
// (.pn{overflow:hidden}); sub buton, aliniata la dreapta, sau deasupra lui cand nu incape jos. O derulare o inchide (ui.js).
function _mddPlace(d){
  var l=d.querySelector('.mdd-list'),s=d.querySelector('summary');if(!l||!s)return;
  l.style.maxHeight='';
  if(!d.open){l.style.position=l.style.top=l.style.left=l.style.right='';return}
  _mddCloseAll(d);
  var r=s.getBoundingClientRect(),w=l.offsetWidth,hgt=l.offsetHeight,top=r.bottom+4;
  // 1.4 - sus, lista sta sub bara aplicatiei; o lista lunga (coloanele IAAM) care nu incape nici jos, nici sus urca atat cat sa incapa, iar una
  // mai lunga decat ecranul se deruleaza in ea
  var tb=document.querySelector('.tb'),t0=(tb&&!d.closest('#mov')?tb.offsetHeight:0)+8,lim=window.innerHeight-8;
  if(top+hgt>lim){top=Math.min(r.top-hgt-4,lim-hgt);if(top<t0)top=Math.max(t0,lim-hgt);if(hgt>lim-t0)l.style.maxHeight=(lim-t0)+'px'}
  l.style.position='fixed';l.style.right='auto';l.style.top=Math.round(top)+'px';l.style.left=Math.round(Math.max(8,Math.min(r.right-w,window.innerWidth-w-8)))+'px';
}
function _mddClose(el){var d=el&&el.closest?el.closest('details.mdd'):null;if(d)d.open=false}
function _mddCloseAll(keep){document.querySelectorAll('details.mdd[open]').forEach(function(d){if(d!==keep)d.open=false})}
// 0.34 (56) - fara canvas gol: un grafic se deseneaza doar daca seria are cel putin o valoare nenula; altfel canvas-ul se
// ascunde si in locul lui sta o caseta goala mica, fara buton. Intoarce canvas-ul (de desenat) sau null. Reversibil: la o
// redesenare cu date (filtrul de la Consum) caseta dispare si canvas-ul revine; cine redeseneaza distruge intai graficul vechi.
function chartOrEmpty(c,hasData,msg){
  var el=typeof c==='string'?document.getElementById(c):c;if(!el)return null;
  var nx=el.nextElementSibling,box=nx&&nx.classList.contains('es-chart')?nx:null;
  if(hasData){if(box)box.remove();el.style.display='';return el}
  el.style.display='none';
  if(!box){var isEN=CFG.lang==='en',w=document.createElement('div');
    w.innerHTML=emptyState(msg||(isEN?'The chart appears when there are data for '+A.year+'.':'Graficul apare cand exista date pentru '+A.year+'.'),null,null,null,'es-sm es-chart');
    el.parentNode.insertBefore(w.firstChild,el.nextSibling)}
  return null;
}
function chartHasData(serie){return (serie||[]).some(function(v){return v!=null&&+v!==0})}
// Titlul capitolului din manual, in limba si editia afisate (cu suprapunerile din manual_eu.js).
function _manTitle(id){
  var L=CFG.lang==='en'?'en':'ro',s=(typeof MAN_SECTIONS!=='undefined'?MAN_SECTIONS:[]).filter(function(x){return x.id===id})[0];
  if(!s)return id;
  if(typeof manApply==='function')s=manApply([s],L)[0];
  return s[L].t;
}
// Deschide manualul la un capitol: pagina se randeaza asincron, deci asteptam capitolul (cel mult ~2 s).
function _goManual(id){
  nav('manual');var n=0;
  (function w(){var c=document.getElementById('man-'+id);if(c){_manGo(id);return}if(++n<40)setTimeout(w,50)})();
}
// v0.7 - numar cu zecimale fixe si separatoare dupa limba (1.355,97 / 1,355.97); null → „—”.
// 1.0 G0-c (N9) - numar cu separatoarele limbii si CEL MULT max zecimale (fara zerouri la coada): „1,765”, „1,394.3” / „1.765”, „1.394,3”.
// Pentru tabelele care scriau String(Math.round(v*10)/10); fnd(n,dec) ramane pentru zecimalele fixe.
// 1.0 G0-e (C26) - singular / plural in textele englezesti cu un numar cunoscut („1 exposure”, „12 isolates”), in locul lui „(s)”
function enPl(n,one,many){return +n===1?one:many}
function fnr(n,max){return (n==null||isNaN(n))?'—':(+n).toLocaleString(CFG.lang==='en'?'en-GB':'ro-RO',{minimumFractionDigits:0,maximumFractionDigits:max})}
function fnd(n,dec){return (n==null||isNaN(n))?'—':(+n).toLocaleString(CFG.lang==='en'?'en-GB':'ro-RO',{minimumFractionDigits:dec,maximumFractionDigits:dec})}
// v0.7 - anul in curs nu e un an intreg. yearLastMonth(an) = ultima luna care a inceput (anul curent: luna de azi;
// ani trecuti: 12; ani viitori: 0). Lunile de dupa ea nu au date: in grafice sunt null (nu 0), iar comparatiile cu
// anul anterior se fac pe ACEEASI perioada — altfel ian–sep fata de un an intreg arata o scadere care nu exista.
function yearLastMonth(y){var t=new Date(),cy=t.getFullYear();return y<cy?12:(y===cy?t.getMonth()+1:0)}
// 0.32 (auditul vizual 2, punctul 41) - luna in curs pe graficele lunare de SUME (cazuri, kg).
// monthsComplete(an): cate luni s-au INCHEIAT (anii trecuti 12, anul in curs luna curenta - 1, un an viitor 0).
// monthInProgress(serie,an): ultima luna completa e ultima desenata normal; luna in curs (doar in anul in curs) ramane doar
// daca are deja date (> 0), altfel null, ca sa nu para o prabusire la 0; lunile de dupa ea sunt null (regula v0.7). cur =
// indexul lunii in curs desenate (-1 = nu se deseneaza); graficul o arata mai deschis / punctat, cu eticheta din
// monthInProgressLabels. Aceeasi functie in graficele IAAM (dashboard, multian) si deseuri (multian).
function monthsComplete(y){var t=new Date(),cy=t.getFullYear();return y<cy?12:(y===cy?t.getMonth():0)}
function monthInProgress(arr,y){
  var done=monthsComplete(y),started=yearLastMonth(y),cur=started>done?started-1:-1;
  var data=(arr||[]).map(function(v,i){if(i>=started)return null;if(i===cur&&!(+v>0))return null;return v});
  return {data:data,cur:cur>=0&&data[cur]!=null?cur:-1,complete:done};
}
function monthInProgressLabels(labels,cur,isEN){var l=(labels||[]).slice();if(cur>=0&&l[cur]!=null)l[cur]=l[cur]+(isEN?' (in progress)':' (în curs)');return l}
function periodLabel(m1,m2){var M=CFG.lang==='en'?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','nov','dec'];return m1===m2?M[m1-1]:M[m1-1]+'–'+M[m2-1]}
// v0.10 - explicatii pliabile (<details class="expl" data-k=...>) cu starea retinuta pe calculator; implicit deschise,
// ca prima vizita sa le vada, iar cine le-a inchis o data nu le mai are deasupra tabelului.
function explOpen(k,def){try{var v=localStorage.getItem(LSP+'expl_'+k);return v===null?def!==false:v==='1'}catch(e){return def!==false}}
function explToggle(el){try{localStorage.setItem(LSP+'expl_'+el.getAttribute('data-k'),el.open?'1':'0')}catch(e){}}
// v0.7 - cazurile care intra in rata IAAM: fara cele infirmate (aceeasi definitie ca Statistici Spital si Obiective).
function iaamRateCases(list){return (list||[]).filter(function(r){return r.classification!=='infirmat'})}
// are cazul un germen identificat? Grupa „Special” din lista (neidentificat, fara examinare, steril, indisponibil) se salveaza tot ca germen, cu
// numele in limba din ziua aceea, deci se recunoaste dupa cod sau dupa nume
var GERM_NONE_RE=/^\s*(microorganism(ul)? neidentificat|unidentified microorganism|fara examinare microbiologica|no microbiological examination|rezultat steril|sterile result|rezultat indisponibil|result not available)/i;
function iaamHasOrganism(r){
  var L=(r.germeni&&r.germeni.length)?r.germeni:[{name:r.organism}];
  return L.some(function(g){var n=g&&g.name;return !!n&&String((g&&g.code)||'').charAt(0)!=='_'&&!GERM_NONE_RE.test(n)});
}
// Garda pe null/undefined/'' — NU pe falsy: esc(0) intorcea '' si zeroul disparea de pe ecran.
function esc(s){if(s===null||s===undefined||s==='')return '';return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
// v13.62 - argument de tip string pentru un handler inline (onclick="f(...)").
// JSON.stringify produce literalul JS corect, esc() il face sigur in interiorul atributului;
// parserul HTML decodeaza entitatile inainte ca JS-ul sa vada sirul, deci functia primeste
// valoarea BRUTA. Inainte se transmitea `esc(nume)`, adica textul ESCAPAT — iar cand acel text
// era folosit drept CHEIE de date (ex. _termExpanded), cheia scrisa la click nu se potrivea
// niciodata cu cea citita la randare: un template cu „&" in nume nu se deschidea deloc.
function _jsArg(v){return esc(JSON.stringify(v==null?'':v))}
function fmtDate(iso){if(!iso)return '—';const p=iso.split('-');if(p.length!==3)return iso;const[y,m,d]=p;const fmt=CFG.dateFormat||'dd.mm.yyyy';if(fmt==='mm/dd/yyyy')return m+'/'+d+'/'+y;if(fmt==='yyyy-mm-dd')return iso;if(fmt==='dd/mm/yyyy')return d+'/'+m+'/'+y;return d+'.'+m+'.'+y}
// v13.60 - data calendaristica din componentele LOCALE, niciodata prin toISOString().
// toISOString() converteste in UTC: in Romania, intre 00:00 si 02:00/03:00 ora locala
// intoarce ziua precedenta. Orice camp de tip data foloseste dateISO()/todayISO().
function dateISO(d){
  if(!(d instanceof Date)||isNaN(d.getTime()))return '';
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function todayISO(){return dateISO(new Date())}
// 1.0 G5 (punctul 3 Fable) - numeral + substantiv in romana: „de” cand numarul e intreg si ultimele doua cifre sunt 00 (in afara de 0) sau 20–99
// („20 de cazuri”, „37 de probe”, „100 de cazuri”; „19 cazuri”, „101 cazuri”, „0 cazuri”). Un numar cu zecimale nu primeste „de” aici. Doar in
// naratiunile si documentele generate (analysis.js, rapoarte.js), nu in interfata. `sg` = forma de singular, pentru 1 (optional).
function _roDe(n){n=Math.abs(+n);if(!isFinite(n)||n!==Math.floor(n)||n===0)return false;var r=n%100;return r===0||r>=20}
function roNum(n,pl,sg){return n+' '+(sg&&+n===1?sg:(_roDe(n)?'de ':'')+pl)}
// 0.36 - un <input type="date"> are anul sub 1000 cat timp userul inca il tasteaza: Chrome trimite „change” / „input” la fiecare
// cifra, deci „2026” trece prin 0002, 0020, 0202. Un handler care salveaza, redeseneaza sau rescrie campul la acel moment strica
// tastarea (anul ramane 0002, sau _autoFixYear il face 2002 si urmatoarea cifra o ia de la capat). Handlerul asteapta anul intreg;
// onblur aplica _autoFixYear (26 -> 2026) si ce a ramas neaplicat. Testul „campurile de data” din test_xdr_engine.js o cere.
function _dateIncomplete(v){if(!v)return false;var p=String(v).split('-');return p.length===3&&parseInt(p[0],10)<1000}
// v13.62 - anul unei inregistrari se deduce din DATA ei, nu din anul selectat in bara de sus.
// Modulele noi (registre, avizari ATB, focare) au un <input type="date"> precompletat cu ziua
// curenta, dar stampilau `year:A.year`. Daca userul comutase toolbar-ul pe alt an ca sa termine
// raportul precedent, inregistrarea de azi primea anul acela: disparea din toate listele, care
// filtreaza pe A.year, desi era in baza si avea data corecta. Nimic nu lega cele doua valori.
// v13.94 (G-38) - miezul noptii LOCAL de azi, pentru comparatii de tip „a expirat / e depasit".
// `new Date('YYYY-MM-DD')` e miezul noptii UTC, deci un termen scadent AZI parea depasit din 02:00.
// 0.32 (auditul vizual 2, punctul 36) - culoarea unui card KPI spune STAREA, nu modulul. Regulile si fiecare card:
// dev-tools/eu-tools/KPI_CARDS_0.32.md (un card nou se trece acolo). stare: 'n' neutru, 'ok' in regula, 'av' avertisment,
// 'al' alarma; valoare: cifra cardului; numitor: cate inregistrari sustin cifra (cand se da, 0 = fara date = neutru).
// Un zero nu e niciodata rosu sau chihlimbar (av / al cer valoare > 0). Intoarce clasa de adaugat dupa "kc" ('' sau ' k-...').
function kcState(stare,valoare,numitor){
  if(stare!=='ok'&&stare!=='av'&&stare!=='al')return '';
  if(numitor!==undefined&&!(+numitor>0))return '';
  if(valoare===null||valoare===undefined||valoare===''||isNaN(+valoare))return '';
  if((stare==='av'||stare==='al')&&!(+valoare>0))return '';
  return ' k-'+stare;
}
// 1.2 (povestea pe pagini; userul, 19.12.2026: „Toate sase”) - caseta „povestea” a Autocontrolului (_acStoryHTML) pe paginile IAAM, Consum
// antibiotice, Audituri, Instruire, Obiective si Deseuri, in locul randului de carduri: titlul cu constatarea, cel mult cinci propozitii in
// ordine fixa (o propozitie fara continut nu se scrie), liste cu cel mult doua nume si „si inca N”, si patru cifre mari. Aceleasi clase (.ac-st,
// styles.css). Culorile: verde = in regula, chihlimbar = de urmarit, rosu = neconform / rezistenta, albastru = legaturile; o schimbare fata de
// anul trecut se coloreaza doar cand conteaza (stTrend), iar un zero nu e niciodata rosu. Cifrele sunt ale paginii (aceleasi functii).
// stW: un cuvant colorat ('ok' / 'wn' / 'al' / 'b' ingrosat / 'm' estompat); clasele scrise intregi (dlg_static le cauta in cod)
function stW(cls,txt){var C={ok:'ac-st-ok',wn:'ac-st-wn',al:'ac-st-al',b:'ac-st-b',m:'ac-st-m'};return '<span class="'+(C[cls]||C.b)+'">'+txt+'</span>'}
// stA: o legatura care face o actiune a paginii (js = cod gata escapat pentru atribut: argumentele prin _jsArg)
function stA(js,txt){return '<a href="#" class="ac-st-a" onclick="event.preventDefault();'+js+'">'+txt+'</a>'}
// stTop: numaratoarea pe o cheie, cele mai multe primele: [[cheie, n], ...]
function stTop(recs,keyFn){
  var m={};(recs||[]).forEach(function(r){var k=keyFn(r);if(k==null||k==='')return;m[k]=(m[k]||0)+1});
  return Object.keys(m).map(function(k){return [k,m[k]]}).sort(function(a,b){return b[1]-a[1]||String(a[0]).localeCompare(String(b[0]))});
}
// stList: cel mult doua nume, restul „si inca N”. arr = [[nume (text), adaos, onclick?]]; cu onclick numele e legatura, altfel cuvantul cls;
// w = [plural, singular] in limba interfetei; more = onclick-ul lui „si inca N” (fara: text simplu)
function stList(arr,cls,isEN,w,more){
  var t=arr.slice(0,2).map(function(x){return (x[2]?stA(x[2],esc(x[0])):stW(cls,esc(x[0])))+(x[1]!=null&&x[1]!==''?' ('+x[1]+')':'')}),r=arr.length-2;
  if(r>0){var mt=isEN?r+' more '+(r===1?w[1]:w[0]):'inca '+roNum(r,w[0],w[1]);return t.join(', ')+(isEN?' and ':' si ')+(more?stA(more,mt):mt)}
  return t.join(isEN?' and ':' si ');
}
// stTrend: schimbarea fata de anul trecut, {cls, word}; null fara una din valori. mode 'rel' (rate si cantitati: culoare de la 10 %) sau
// 'pp' (procente: de la 2 puncte); good = 'down' (mai putin e mai bine) sau 'up'; dec = zecimalele afisate („la fel” = aceeasi cifra pe ecran)
function stTrend(c,p,mode,good,isEN,dec){
  if(c==null||p==null||!isFinite(c)||!isFinite(p))return null;
  if(fnd(c,dec)===fnd(p,dec))return {cls:'b',word:isEN?'the same as last year':'la fel ca anul trecut',d:0};
  var d=c-p,big=mode==='pp'?Math.abs(d)>=2:(p>0?Math.abs(d)/p>=0.1:true);
  return {cls:big?((d<0)===(good==='down')?'ok':'wn'):'b',word:d>0?(isEN?'up on last year':'in crestere fata de anul trecut'):(isEN?'down on last year':'in scadere fata de anul trecut'),d:d};
}
// 1.2 (verificarea de ansamblu) - comparatia cu anul trecut cand anul trecut are ambele cifre doar pe O PARTE din lunile perioadei: titlul nu spune o
// crestere sau o scadere (ar compara perioade diferite), iar cifrele pe lunile comune se scriu in fraza asta. ms = lunile comune; cur, prev = text
// formatat; '' fara luni comune. Text simplu, pentru povesti si pentru Word.
function yoyPartNote(ms,y,cur,prev,isEN){
  if(!ms||!ms.length||cur==null||prev==null)return '';
  return isEN?'Over the months with data in both years ('+haMonthsLabel(ms)+'): '+cur+' in '+y+', '+prev+' in '+(y-1)+'.'
    :'Pe lunile cu date in ambii ani ('+haMonthsLabel(ms)+'): '+cur+' in '+y+', '+prev+' in '+(y-1)+'.';
}
// lunile unui an cu date: ultima luna (cel mult luna de azi) in care o inregistrare trece de has; 0 = niciuna. Un an fara date dupa septembrie se
// compara cu ianuarie–septembrie din anul trecut, nu cu anul trecut intreg (yearLastMonth e 12 in decembrie si intr-un an incheiat).
function dataLastMonth(recs,y,has){
  var lm=yearLastMonth(y),mx=0;
  (recs||[]).forEach(function(r){if(+r.year!==y||(has&&!has(r)))return;var m=+r.month||(+r.quarter?+r.quarter*3:0);if(m>lm)m=+r.month?0:lm;if(m>mx)mx=m});
  return mx;
}
// inceputul unui registru: trimestrul primei lui inregistrari, ca an*12+luna (prima luna a trimestrului); null = nefolosit vreodata. Pe trimestru, nu pe
// luna: un prim caz in februarie nu inseamna ca registrul a inceput in februarie. ym(r) = [an, luna] sau null. regMonths: lunile ms ale anului y in
// care registrul exista deja (o luna de dinaintea lui nu e un 0, ci o lipsa: nu intra intr-o comparatie cu anul trecut).
function regStart(recs,ym){var a=null;(recs||[]).forEach(function(r){var x=ym(r);if(!x||!+x[0]||!(+x[1]>=1&&+x[1]<=12))return;var k=+x[0]*12+(+x[1])-((+x[1]-1)%3);if(a===null||k<a)a=k});return a}
function regMonths(ms,y,start){return start===null?[]:ms.filter(function(m){return y*12+m>=start})}
// 1.3 - o luna in care nu s-a introdus nimic nu e un 0 pe un grafic lunar (null: linia se opreste, bara lipseste, media si limitele de control
// nu o numara). Pana la 1.2 regula 0.7 oprea graficul la luna de azi, deci in decembrie, cu date pana in septembrie, oct si nov cadeau la 0.
// monthsEntered(serie, has): o luna ramane cand are o valoare > 0 sau cand has(luna 1..12) spune ca s-a introdus ceva.
// iaamMonthsEntered(serie, hp): cazurile IAAM; o luna cu zile-pacient introduse si fara cazuri e o masuratoare (0, decizia D8). hp = haPeriod(an);
// fara nicio luna cu zile-pacient (hp.none) nu se poate deosebi, deci seria ramane cum e.
function monthsEntered(arr,has){return (arr||[]).map(function(v,i){return +v>0||has(i+1)?v:null})}
// fara nicio luna cu zile-pacient nu se stie ce s-a introdus: seria se opreste la ultima luna cu cazuri
function iaamMonthsEntered(arr,hp){
  if(!hp)return (arr||[]).slice();
  if(hp.none){var e=(arr||[]).reduce(function(m,v,i){return +v>0?i+1:m},0);return monthsEntered(arr,function(m){return m<=e})}
  return monthsEntered(arr,function(m){return hp.months.indexOf(m)>=0})
}
// stBox: caseta intreaga. o = {title (HTML), paras: [HTML, ...] (cele goale nu se scriu, cel mult cinci), figs (stFigs), id (optional, pentru o
// actualizare pe loc)}
function stBox(o){
  var k=o.id||A.page;
  return '<div class="ac-st"'+(o.id?' id="'+esc(o.id)+'"':'')+' data-cf="'+esc(k)+'"><div class="ac-st-txt"><h3>'+o.title+'</h3>'+
    (o.paras||[]).filter(Boolean).slice(0,5).map(function(p){return '<p>'+p+'</p>'}).join('')+'</div>'+stFigs(o.figs,k)+'</div>';
}
// stFigs: cifrele din dreapta. figs = [{v, l, sub, st ('ok' / 'wn' / 'al' / ''), open (lista care se deschide din cifra, cifra.js: functie fara parametri, chemata
// la apasare), on (onclick; fara lista = face direct actiunea)}]; fara amandoua = cifra simpla. key = data-cf al casetei (_cfReg: functiile de deschis)
var _cfReg={};
function stFigs(figs,key){
  var CF={ok:' ac-st-f-ok',wn:' ac-st-f-wn',al:' ac-st-f-al'};figs=figs||[];
  _cfReg[key]=figs.map(function(f){return f.open||null});
  return '<div class="ac-st-big">'+figs.map(function(f,i){
    var c='ac-st-f'+(CF[f.st]||''),in_='<b>'+f.v+'</b><span>'+f.l+'</span>'+(f.sub?'<i>'+f.sub+'</i>':'');
    if(f.open)return '<button type="button" class="'+c+'" data-i="'+i+'" aria-expanded="false" onclick="cfOpen(this)">'+in_+'<span class="cf-ch">'+ico('chevron-down','solo')+'</span></button>';
    return f.on?'<button type="button" class="'+c+'" onclick="'+f.on+'">'+in_+'</button>':'<div class="'+c+'">'+in_+'</div>';
  }).join('')+'</div>';
}
// stPct: procentul afisat, intreg fara zecimale, altfel o zecimala (ca _acStPct), cu „%”; „—” fara numitor
function stPct(n,d){if(!(d>0))return nd();var x=n/d*100;return fnd(x,Math.round(x*10)%10?1:0)+'%'}
// 0.33 (auditul vizual 2, punctul 60) - o singura bara de taburi in locul celor patru stiluri (.ac-ttab, .ac-mtab, .cal-view-btns,
// .dash-period-tab, plus butoanele cu stil inline). kind: 'main' = subliniat (nivelul principal al paginii), 'pill' = pastile mici
// (al doilea nivel, filtrele). list: [{id, label (HTML: iconita + text), onclick, n (numar, optional), title}]. FIECARE TAB ISI
// PASTREAZA HANDLERUL DE AZI: capture.js apasa orice onclick care contine „tab” / „view”, deci un handler comun nou ar schimba ce
// parcurge captura (capcana din 0.9). role="tablist" / role="tab" / aria-selected; un singur tab in ordinea Tab (cel activ),
// sagetile stanga / dreapta, Home si End muta focusul (tabKey).
function tabBar(list,active,kind,cls){
  return '<div class="tabbar tb-'+(kind||'main')+(cls?' '+cls:'')+'" role="tablist">'+list.map(function(t){
    var on=t.id===active;
    return '<button type="button" role="tab" class="tab'+(on?' act':'')+'" aria-selected="'+on+'" tabindex="'+(on?0:-1)+'" onclick="'+t.onclick+'" onkeydown="tabKey(event)"'+
      (t.title?' title="'+esc(t.title)+'"':'')+'>'+t.label+(t.n!=null?'<span class="tab-n">'+t.n+'</span>':'')+'</button>';
  }).join('')+'</div>';
}
function tabKey(e){
  var k=e.key;if(k!=='ArrowRight'&&k!=='ArrowLeft'&&k!=='Home'&&k!=='End')return;
  var all=[].slice.call(e.currentTarget.parentNode.querySelectorAll('[role=tab]')),i=all.indexOf(e.currentTarget);
  var j=k==='Home'?0:k==='End'?all.length-1:(i+(k==='ArrowRight'?1:-1)+all.length)%all.length;
  all[j].focus();e.preventDefault();
}
function todayStart(){var t=new Date();t.setHours(0,0,0,0);return t}
// numarul zilei (zile intregi in UTC, fara schimbarea orei): cronologia IAAM (_tlPos, iaam.js) si focarul zi cu zi (foc_derulat.js); null fara data
function _tlDayN(d){var x=d instanceof Date?d:(d?parseDate(d):null);return x&&!isNaN(x.getTime())?Math.round(Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())/864e5):null}
// 0.43 (T3) - anul unei instruiri: al datei ei, cand exista si se citeste (regula „Anul unei inregistrari vine din data ei proprie”); altfel
// anul salvat. Salvarea foloseste deja yearOfDate (instruire.js); cititorii (collectAllData, pagina Instruire, trainingCoverage) trec pe aici,
// ca o inregistrare veche, salvata cu anul din bara de sus, sa apara in anul datei ei. Fara migrare: se repara la prima editare.
function trainingYear(r){var d=r&&r.date?parseDate(r.date):null;return d?d.getFullYear():(r?r.year:undefined)}
function yearOfDate(dateStr,fallback){
  var d=parseDate(dateStr);
  if(d)return d.getFullYear();
  return fallback!==undefined?fallback:A.year;
}
function fmtDateNow(){return fmtDate(todayISO())}
function addDatePreview(inputId){
  const inp=document.getElementById(inputId);if(!inp)return;
  const preview=document.createElement('small');
  preview.className='hlp-dprev';   // D5a: regula body small.hlp-dprev din styles.css
  // v0.10 - sub camp apare data asa cum a inteles-o aplicatia („→ 13.05.2026”), si doar atunci. Inainte, cu campul gol,
  // scria „Format: dd.mm.yyyy” sub un camp nativ care arata data in formatul sistemului (poate alt format) — deruta.
  preview.textContent='';
  inp.parentNode.appendChild(preview);
  var upd=function(){preview.textContent=inp.value?'\u2192 '+fmtDate(inp.value):''};
  inp.addEventListener('change',upd);inp.addEventListener('input',upd);
  if(inp.value)preview.textContent='\u2192 '+fmtDate(inp.value);
}
function calcAge(dob){if(!dob)return '';const b=new Date(dob),t=new Date(),m=t.getMonth()-b.getMonth()+(t.getFullYear()-b.getFullYear())*12;if(m<12)return m+' luni';return Math.floor(m/12)}
function calcDays(d1,d2){if(!d1||!d2)return '';const a=new Date(d1),b=new Date(d2);const diff=Math.ceil((b-a)/864e5);return diff>=0?diff:''}
function germenName(code){for(const g of GERMENI_LIST)for(const it of g.items)if(it.c===code)return it.n;return code}
// v0.14 - Reg. (UE) 2026/2097, anexa II, 4.2: o infectie e „asociata dispozitivului” numai pentru LOCALIZAREA lui.
//   4.2.15: „O infecție la nivelul tractului urinar este definită ca fiind asociată unui cateter dacă un cateter urinar
//            permanent a fost prezent (chiar și intermitent) în cele 7 zile care precedă debutul infecției.”
//   4.2.10: „Pneumonia este definită ca fiind asociată intubării (IAP) în cazul în care un dispozitiv respirator invaziv a
//            fost prezent (chiar și intermitent) în cele 48 de ore care precedă debutul infecției.”
//   4.2.5:  „BSI asociată unui cateter confirmată microbiologic se raportează ca CRI3.”
// Deci la rata CAUTI intra doar ITU, la VAP doar pneumoniile (si cea neonatala), la CLABSI doar bacteriemia pe CVC. Inainte
// intra orice IAAM cu dispozitivul bifat: un pacient din ATI cu pneumonie, sonda si CVC intra in toate trei ratele.
// Ferestrele de 7 zile / 48 h NU se pot verifica: fisa nu are data dispozitivului (vezi DEFECTE_DEMO, lista D).
// Un dispozitiv adaugat de user in Configurare nu are regula de localizare, deci ramane pe regula veche (dispozitivul bifat).
// 0.19 (R1, decizia 1 din 06.10.2026, in ambele editii) - numaratorul ratei pe CVC (CLABSI) = BSI, BSI-CRI, CRI3-CVC, NEO-LCBI
// si NEO-CNSB (BSI neonatal confirmat de laborator cu stafilococi coagulazo-negativi, in protocolul ECDC — nu meningita).
// NU intra CRI1-CVC / CRI2-CVC (infectie locala / generala de cateter, fara BSI) si nici NEO-CSEP (sepsis clinic, fara
// confirmare de laborator). Inainte (0.14) numaratorul era doar CRI3-CVC si BSI-CRI, deci un BSI primar la purtator de CVC
// nu intra in rata; CPIAAM 14.1 numara si CRI1/CRI2, care nu sunt bacteriemii.
var IAAM_DEVICE_SITES={dd_urinar:/^UTI-[AB]$/,dd_ventil:/^(PN[1-5]|IAP|NEO-PNEU)$/,dd_cvc:/^(BSI|BSI-CRI|CRI3-CVC|NEO-LCBI|NEO-CNSB)$/};
function iaamCatCode(r){var c=(r&&(r.iaam_category||r.infection_type))||'';return (typeof LEGACY_CODE_MAP!=='undefined'&&LEGACY_CODE_MAP[c])||c}
function iaamDeviceSiteOk(r,devId){var re=IAAM_DEVICE_SITES[devId];return re?re.test(iaamCatCode(r)):true}
// are cazul dispozitivul bifat (dispozitive invazive sau factori de risc)? Cuvintele obiectivelor CAUTI / CLABSI / VAP, mutate aici din obiective.js ca
// povestea masurilor (masuri.js) sa numere la fel. Editia are listele semanate in engleza sau in romana, deci se cauta amandoua; `iot` si `eti` doar
// ca un cuvant intreg (v13.94, G-34: „Antib-iot-erapie” nu e intubatie).
var IAAM_DEVICE_WORDS={dd_urinar:['suv','sonda urin','cateter urin','urinary catheter',/\biuc\b/],dd_cvc:['cvc','cateter venos central','central venous catheter'],
  dd_ventil:[/\biot\b/,'intubatie','ventilatie mecanica','ventilat',/\beti\b/,'intubation','mechanical ventilation']};
function iaamHasDevice(r,devId){
  var pool=[].concat(r.invasive_devices||[],r.risk_factors||[]).map(function(x){return String(x||'').toLowerCase()});
  return pool.some(function(x){return (IAAM_DEVICE_WORDS[devId]||[]).some(function(w){return w instanceof RegExp?w.test(x):x.indexOf(w)>=0})});
}
// 1.0 G0-b (N6) - codurile infectiilor de cateter venos periferic sunt salvate ca CRI1-CVP / CRI2-CVP / CRI3-CVP (CVP = cateter venos
// periferic, prescurtarea romaneasca), iar lista ECDC (helicwin_code_map.js, din ReferencePPS.mdb) le are CRI1-PVC / CRI2-PVC / CRI3-PVC.
// Cheia salvata ramane (LEGACY_CODE_MAP traduce deja PVC -> CVP la citire); cu fisa de caz ECDC (methodOf('haiCaseForm')==='ecdc') codul
// se AFISEAZA in forma ECDC, ca la regula 0.16 (o cheie romaneasca se arata printr-un mapper). Profilul RO (fig2) pastreaza CVP.
var IAAM_CODE_ECDC={'CRI1-CVP':'CRI1-PVC','CRI2-CVP':'CRI2-PVC','CRI3-CVP':'CRI3-PVC'};
function iaamCodeShow(c){return (c&&IAAM_CODE_ECDC[c]&&typeof methodOf==='function'&&methodOf('haiCaseForm')==='ecdc')?IAAM_CODE_ECDC[c]:c}
function iaamCatLabel(code){if(!code)return '—';for(const g of IAAM_CATS)for(const it of g.items)if(it.c===code)return iaamCodeShow(it.c)+' — '+it.n;if(LEGACY_CODE_MAP[code]){const nc=LEGACY_CODE_MAP[code];for(const g of IAAM_CATS)for(const it of g.items)if(it.c===nc){const sh=iaamCodeShow(it.c);return sh+' — '+it.n+(sh===code?'':' (legacy: '+code+')')}}/* 1.0 G0-c: fara „(legacy: …)” cand codul vechi e chiar cel afisat (CRI3-PVC din HelicsWin, cu fisa ECDC) */const cust=(CFG.iaam_custom_cats||[]).find(x=>x.id===code);if(cust)return cust.name;const old=(CFG.infection_types||[]).find(x=>x.id===code||x.name===code);if(old)return typeof old==='string'?old:(old.name||code);return code}
// IPC Category helpers (used by audituri, obiective, config_page)
function ipcCatById(id){if(!id)return null;return (CFG.ipc_categories||[]).find(function(x){return x.id===id})||(CFG.ipc_categories||[]).find(function(x){return x.name_ro===id||x.name_en===id||x.audit_type===id})}
function activeIpcCats(){return (CFG.ipc_categories||[]).filter(function(c){return c.active!==false})}

function iaamCatOpts(sel){let h='<option value="">—</option>';IAAM_CATS.forEach(g=>{h+='<optgroup label="'+esc(g.g)+'">';g.items.forEach(it=>{h+='<option value="'+esc(it.c)+'"'+(it.c===sel?' selected':'')+'>'+esc(iaamCodeShow(it.c))+' — '+esc(it.n)+'</option>'});h+='</optgroup>'});const cust=CFG.iaam_custom_cats||[];if(cust.length){h+=(CFG.lang==='en'?'<optgroup label="Custom">':'<optgroup label="Personalizate">');cust.forEach(c=>{h+='<option value="'+esc(c.id)+'"'+(c.id===sel?' selected':'')+'>'+esc(c.name)+'</option>'});h+='</optgroup>'}return h}
function germeniOpts(){let h=(CFG.lang==='en'?'<option value="">— Select organism —</option>':'<option value="">— Selecteaza germen —</option>');GERMENI_LIST.forEach(g=>{h+='<optgroup label="'+esc(g.g)+'">';g.items.forEach(it=>{h+='<option value="'+esc(it.c)+'">'+esc(it.n)+' ('+esc(it.c)+')</option>'});h+='</optgroup>'});return h}
function needsMDRo(code){if(!code)return false;if(code.startsWith('VIR'))return false;if(code.startsWith('CAN')||code.startsWith('ASP')||code.startsWith('YEA')||code.startsWith('FUN')||code.startsWith('FIL'))return false;if(code==='PAROTH'||code.startsWith('_'))return false;return true}
function needsCustomName(code){if(!code)return false;const item=germenName(code);return/Alt[eiă]|alt[eiă]|Other|spp\.,? ?alt|nespecificat|neidentificat/i.test(item)||code.startsWith('_')}
function _allGermeniFlat(){const arr=[];GERMENI_LIST.forEach(g=>g.items.forEach(it=>arr.push({c:it.c,n:it.n,g:g.g})));return arr}
// v0.16 - valorile salvate de fisa IAAM ca chei romanesti (precautii, reinstruire, starea la externare, cauza decesului),
// AFISATE in engleza cu etichetele din formular (iaam.js, pasii 8 si 9). In romana intoarce valoarea neschimbata.
var _IAAM_VAL_EN={'Standard':'Standard','Contact':'Contact precautions','Precautiuni de contact':'Contact precautions',
  'Aeriene':'Airborne precautions','Precautiuni aeriene':'Airborne precautions','Picatura':'Droplet precautions',
  'Precautiuni de picatura':'Droplet precautions','Contact+Aeriene':'Contact + Airborne','Contact + Aeriene':'Contact + Airborne',
  'Contact+Picatura':'Contact + Droplet','Contact + Picatura':'Contact + Droplet',
  'Nu este necesara':'Not required','Da - efectuata':'Yes - done','Da - programata':'Yes - scheduled',
  'Vindecat':'Cured','Ameliorat':'Improved','Transferat':'Transferred','Decedat':'Deceased',
  'IAAM':'HAI','Posibil IAAM':'Possibly caused by HAI','Fara legatura':'Unrelated to HAI','Necunoscut':'Unknown'};
function iaamValLabel(v){return (CFG.lang==='en'&&v&&_IAAM_VAL_EN[v])||v}
// v0.15 - denumirea AFISATA a unui antibiotic dupa codul ATC: in engleza DCI-ul englezesc (ATB_NAMES_EN, apoi tabelul ECDC al
// HelicsWin), in romana exact ce se afisa inainte (`fallback`, apoi lista). Nu se salveaza niciodata ce intoarce.
// 0.24 - codul trece intai prin atcCanon (data_atb.js), cu `fallback` (denumirea salvata) drept garda pe nume: un cod de dinainte
// de 0.24 (J01DD62, J01XX05) da denumirea medicamentului din lista, iar unul pastrat de garda (numele spune cefoperazona) da
// denumirea ECDC a codului.
// 1.0 G0-e (B13) - un text liber care e EXACT numele unui antibiotic din lista (fara majuscule, fara diacritice) se afiseaza ca atbLabel
// (in engleza DCI-ul); orice alt text ramane cum l-a scris userul. Pentru detaliile salvate ca text (antibioterapia anterioara din fisa IAAM).
function atbNameShow(t){
  var s=String(t==null?'':t).trim();if(!s||typeof _atbFlat!=='function')return t;
  if(/[,;]/.test(s))return s.split(/([,;]\s*)/).map(function(x,i){return i%2?x:atbNameShow(x)}).join('');   // 1.0 G0-f (F4): o lista „A, B”
  var k=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  var hit=Object.values(_atbFlat()).find(function(x){return String(x.n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()===k});
  return hit?atbLabel(hit.a,hit.n):t;
}
function atbLabel(atc,fallback){
  if(typeof atcCanon==='function')atc=atcCanon(atc,fallback);
  if(CFG.lang==='en'&&atc){
    var n=(typeof ATB_NAMES_EN!=='undefined'&&ATB_NAMES_EN[atc])||(typeof HWN_ATC_NAMES!=='undefined'&&HWN_ATC_NAMES[atc]);
    if(n)return String(n).trim();
  }
  return fallback||(typeof atbName==='function'?atbName(atc):atc);
}
// 1.4 - infectie sau colonizare (pasul 3 al fisei); fara raspuns '' (documentul scrie semnul lui de necompletat)
function iaamTypeLabel(r){
  if(r.active_type==='colonizare')return CFG.lang==='en'?'Colonisation':'Colonizare';
  return r.active_type==='infectie'?(CFG.lang==='en'?'Active infection':'Infectie activa'):'';
}
// 1.4 - contactii de salon: 'nu' (raspuns), 'da' (raspuns sau lista completata), '' (fara raspuns). Textul „Fara contacti de salon” din
// fisele vechi ramane „nu”: acolo nu se mai poate deosebi raspunsul de valoarea pusa de aplicatie.
function iaamContactsAnswer(r){
  if(r.no_contacts)return 'nu';
  if(Array.isArray(r.contacts))return r.contacts.some(function(c){return c&&(c.initials||(c.fo&&dpUseFo()))})||r.has_contacts?'da':'';
  const t=typeof r.contacts==='string'?r.contacts.trim():'';
  return t==='Fara contacti de salon'?'nu':(t||r.has_contacts?'da':'');
}
function atbOpts(){let h=(CFG.lang==='en'?'<option value="">— Select antibiotic —</option>':'<option value="">— Selecteaza antibiotic —</option>');(typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(g=>{h+='<optgroup label="'+esc(g.g)+'">';g.items.forEach(it=>{h+='<option value="'+esc(it.a)+'">'+esc(atbLabel(it.a,it.n))+' ('+esc(it.a)+')</option>'});h+='</optgroup>'});return h}

function detLabel(v){return DET_LABELS[v]||v||'—'}
function moOpts(s){return MO.map((m,i)=>'<option value="'+(i+1)+'" '+(i+1===s?'selected':'')+'>'+m+'</option>').join('')}
function optsO(obj,sel){return Object.entries(obj).map(([k,v])=>'<option value="'+k+'" '+(k===sel?'selected':'')+'>'+v+'</option>').join('')}

// 0.21 (R3) - tipurile de proba de laborator: lista din Configurare sau, cat nu s-a salvat niciuna, lista implicita a editiei
// (cea pe care o arata si Configurarea). O singura sursa pentru Configurare si pentru fisa IAAM (tipul probei pe germen).
const LAB_SAMPLE_DEFAULT_RO=['hemocultura','urocultura','coprocultura','exudat faringian','secretie plaga','aspirat traheal','lichid pleural','LCR','altele'];
const LAB_SAMPLE_DEFAULT_EN=['Blood culture','Urine culture','Stool culture','Throat swab','Wound swab','Tracheal aspirate','Pleural fluid','CSF','Other'];
// 0.40 M4 (D6b) - tipul de proba „necunoscut” e o CHEIE: importul o salveaza mereu in romana (ca datele CPIAAM); se afiseaza in limba
// interfetei in editia cu profil (editia RO o arata ca v14.0). `unknown`, salvat de editia EU pana la 0.39, se migreaza (migrateSeedKeys,
// backup.js) si, pana atunci, se afiseaza la fel. Orice alt tip ramane cum l-a scris laboratorul.
function labSampleLabel(v,isEN){var s=String(v==null?'':v);if(!/^(necunoscut|unknown)$/i.test(s.trim()))return s;return isEN?'unknown':'necunoscut'}
function labSampleTypesDefault(){return (typeof _seedEn==='function'?_seedEn():COUNTRY.app.defaultLang==='en')?LAB_SAMPLE_DEFAULT_EN:LAB_SAMPLE_DEFAULT_RO}
// elementele asa cum sunt salvate (text sau {name}); labSampleTypes() da doar denumirile
function labSampleTypesRaw(){return (typeof CFG!=='undefined'&&CFG&&CFG.lab_sample_types)||labSampleTypesDefault()}
function labSampleTypes(){return labSampleTypesRaw().map(function(t){return typeof t==='string'?t:(t&&t.name)}).filter(Boolean)}
// 0.21 (R3; din CPIAAM 14.12, decizia 7) - „Data aplicarii dispozitivului medical / interventiei chirurgicale”: campul
// `date_device` din pasul Istoric clinic; gol = data primei proceduri datate. O singura definitie, pentru Figura 2 si fisa ECDC.
function iaamDeviceDate(r){return (r&&r.date_device)||((Array.isArray(r&&r.procedures_list)?r.procedures_list:[]).map(function(p){return p&&p.date}).filter(Boolean).sort()[0])||''}
// 0.22 (R4, decizia userului din 07.10.2026) - anul unui caz IAAM in numele fisierelor (Figura 2, Ancheta, fisa ECDC): anul
// inregistrarii (`r.year`, „Anul raportarii” din fisa), apoi anul datei confirmarii, apoi al internarii; bara de sus doar ca
// ultima rezerva. Inainte Figura 2 si Ancheta luau bara de sus, deci un caz deschis cu bara pe alt an iesea cu anul gresit.
function iaamCaseYear(r){return (+(r&&r.year))||yearOfDate(r&&r.date_confirmed,null)||yearOfDate(r&&r.date_admission,null)||A.year}
// 0.37 (D, E) - editia EU (structura dupa editie, regula 0.18): citirea kitului, ajutorul extins si setarea treptei „atentie”.
// Editia RO ramane CPIAAM 14.19.
// Fraza scarii testelor de proteine (dialog, Ajutor, manual) in editia EU: cele trei stari si verdictul fiecareia, scrisa dintr-un singur loc.
function atpProtScaleText(isEN){
  var v=!atpCautionNc()?(isEN?'No detectable protein = compliant; trace (borderline) = compliant with a warning (shown separately, the surface is re-cleaned and retested); protein detected = non-compliant.':
    'Curat = conform; atentie = conform cu avertisment (apare separat, suprafata se recurata si se retesteaza); proteine prezente = neconform.'):
    (isEN?'No detectable protein = compliant; trace (borderline) and protein detected = non-compliant (with a trace the surface is re-cleaned and retested).':
    'Curat = conform; atentie si proteine prezente = neconform (la atentie suprafata se recurata si se retesteaza).');
  return v+' '+atpKitScaleText(isEN);   // 0.42 (K1): scara kitului spitalului, altfel fraza generala
}
// 0.42 (K1, deciziile D9 a / D10 ale lui Fable, 02.11.2026) - scara kitului de proteine e o SETARE a spitalului: CFG.prot_kit_scale =
// {name, steps:[{label, state}]} (state = una din cele trei stari, ATP_PROTEIN_CODES). Doar TEXT: fraza scarii (atpProtScaleText) o citeste
// in dialog, Ajutor, manual si Word-ul Analizei Autocontrol; verdictul ramane al starii alese pe test (protein_result), deci pe testele
// salvate nu se scrie nimic. Fara IFU aplicatia nu propune nicio scara de producator (D10: exemplul Medi-Check din Ajutor a iesit).
// In CFG_SYNC_KEYS: o lista fara id-uri, valoarea intreaga, „cel mai nou castiga”. Textul intors e simplu: locurile HTML il trec prin esc().
var ATP_KIT_STATES=['clean','caution','fail'];
// validarea: null = in regula, altfel mesajul (_M). Aceeasi la salvarea din card si la citire (o valoare sosita prin sincronizare).
function atpKitScaleCheck(o){
  if(!o||typeof o!=='object')return _M('Scara kitului nu e completata.');
  if(String(o.name||'').trim().length>40)return _M('Numele kitului are cel mult 40 de caractere.');
  var st=Array.isArray(o.steps)?o.steps:[];
  if(st.length<2)return _M('Scara kitului are nevoie de cel putin 2 trepte.');
  var seen={};
  for(var i=0;i<st.length;i++){
    var l=String((st[i]&&st[i].label)||'').trim();
    if(!l)return _M('Fiecare treapta are nevoie de o eticheta.');
    if(l.length>20)return _M('Eticheta unei trepte are cel mult 20 de caractere.');
    if(seen[l.toLowerCase()])return _M('Etichetele treptelor trebuie sa fie diferite.');
    seen[l.toLowerCase()]=1;
    if(ATP_KIT_STATES.indexOf(st[i].state)<0)return _M('Starea unei trepte trebuie aleasa din lista.');
  }
  return null;
}
// cititorul: scara salvata, curatata, sau null (fara scara sau o scara invalida)
function atpKitScale(){
  var o=(typeof CFG!=='undefined'&&CFG)?CFG.prot_kit_scale:null;
  if(!o||atpKitScaleCheck(o))return null;
  return {name:String(o.name||'').trim(),steps:o.steps.map(function(x){return {label:String(x.label).trim(),state:x.state}})};
}
// fraza scarii kitului: treptele grupate pe stare, in ordinea starilor; fara scara, fraza generala
function atpKitScaleText(isEN){
  var k=atpKitScale();
  if(!k)return isEN?'The kit’s own steps (colours or symbols) are read against its instructions for use; the hospital can write its kit scale in Settings → Quality control and laboratory → ATP/UV Surfaces.':
    'Treptele kitului (culori sau simboluri) se citesc dupa instructiunile lui de utilizare; spitalul isi poate scrie scara kitului in Configurare → Autocontrol si laborator → Suprafete ATP/UV.';
  var L={clean:['curat','no detectable protein'],caution:['atentie','trace (borderline)'],fail:['proteine prezente','protein detected']};
  var parts=ATP_KIT_STATES.map(function(s){var ls=k.steps.filter(function(x){return x.state===s}).map(function(x){return x.label});return ls.length?ls.join(', ')+' = '+L[s][isEN?1:0]:''}).filter(Boolean);
  return (isEN?'The hospital’s kit':'Kitul spitalului')+(k.name?' ('+k.name+')':'')+': '+parts.join('; ')+'.';
}
// 0.37 (E) - treapta „atentie” (trace) la proteine e o SETARE a spitalului in editia EU: CFG.prot_attention_nc, implicit true =
// neconform (comportamentul CPIAAM 14.19, decizia D1 a userului RO), false = conforma cu avertisment. Editia RO: mereu neconform.
// Verdictul se calculeaza la afisare, numai in atpVerdict; in inregistrare nu se scrie nimic, deci schimbarea setarii recalculeaza
// si testele vechi. Scara (curat / atentie / proteine prezente) ramane fixa.
function atpCautionNc(){return typeof CFG==='undefined'||!CFG||CFG.prot_attention_nc!==false}
// Fraza setarii (Ajutor, manual, pagina Securitate), editia EU.
function atpCautionSettingText(isEN){
  return isEN?'Whether a trace counts as non-compliant (the default) or as compliant with a warning is a hospital setting: Settings → Quality control and laboratory → ATP/UV Surfaces. The verdict is worked out from it when shown, for past tests too; nothing is stored on the test.':
    'Daca treapta „atentie” se numara la neconforme (implicit) sau la conforme cu avertisment e o setare a spitalului: Configurare → Autocontrol si laborator → Suprafete ATP/UV. Verdictul se calculeaza din ea la afisare, si pentru testele vechi; pe test nu se scrie nimic.';
}

