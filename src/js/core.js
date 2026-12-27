// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Core — IndexedDB & ID System
// ═════════════════════════════════════════════════════════════

// v13.50 - VER 8→9: store nou 'outbreaks' (modul focare). Upgrade-ul doar CREEAZA store-ul lipsa,
// nu atinge datele existente (onupgradeneeded itereaza ST si sare peste cele care exista deja).
// v13.55 - VER 9→10: store nou 'atb_approvals' (evidenta avizarilor pentru antibioticele cu regim
// restrictionat). Sync-ul si backup-ul itereaza ST, deci nu e nevoie de cod suplimentar acolo.
// v13.57 - VER 10→11: store nou ipc_registry. Tine trei registre administrative CPIAAM,
// separate prin campul kind: harta punctelor de risc, rapoartele primite de la responsabilii pe
// sectii si propunerile de sanctiuni. Un singur store, nu trei: sunt inregistrari administrative
// de aceeasi natura (data + sectie + subiect + stare) si evita 3 bump-uri de versiune DB.
// v13.70 - VER 11→12: store nou 'icd_cases' (registrul ICD cerut de noul OMS). Tine doua feluri
// de inregistrari, separate prin campul kind: 'case' = cazurile individuale, 'lab' = totalurile
// anuale de probe de scaun testate/pozitive (indicator de intensitate a testarii, dat de laborator).
// Un singur store, ca la ipc_registry — evita inca un bump de versiune pentru doua numere pe an.
// v13.81 - VER 12→13: store nou 'aes_events' (expunerile accidentale la produse biologice).
// Tine doua feluri de inregistrari, separate prin campul kind: 'event' = analiza circumstantelor
// fiecarei expuneri (partea pe care ordinul o da CPIAAM), 'fig2' = tabelul anual primit de la
// medicina muncii (id: 'aesfig2_YYYY'). Acelasi tipar ca la ipc_registry si icd_cases — un singur
// store, ca sa nu fie nevoie de inca un bump de versiune pentru cateva totaluri pe an.
// v0.1 EU - numele bazei si prefixul cheilor din localStorage vin din fisierul editiei (country/*.js),
// ca doua editii pe acelasi domeniu sa nu-si imparta datele. Editia RO pastreaza 'CPIAAM4' si 'cpiaam_'.
const LSP=COUNTRY.app.storagePrefix;
// Moneda afisata langa sume (biocide, deseuri, rapoarte). Campurile salvate raman `value_lei`, `cost_lei`.
// v0.15 EU - editia europeana are moneda pe spital (CFG.currency, din Configurare): statele din afara zonei euro.
// `_curRefresh()` o reciteste dupa incarcarea si dupa fiecare salvare a configurarii; editia RO ramane pe 'lei'.
// 0.28 - fara moneda aleasa de spital, implicitul e al profilului de tara (cpv), apoi al editiei.
var CUR=COUNTRY.currency;
function _curRefresh(){CUR=(typeof CFG!=='undefined'&&CFG&&String(CFG.currency||'').trim())||(typeof cpv==='function'?cpv('currency'):COUNTRY.currency)}
const DB=COUNTRY.app.dbName,VER=13,ST=['iaam','autocontrol','deseuri','biocide','pps','config','documents','deadlines','events','audits','trainings','atp','uvcheck','atb_consum','objectives','lab_isolates','hospital_activity','outbreaks','atb_approvals','ipc_registry','icd_cases','aes_events'];
// 0.27 (4) - fiecare apel deschide o conexiune noua, care nu se inchide. O cerere de STERGERE a bazei (resetul complet, din
// aceasta fereastra sau din alta) ramanea blocata cat timp exista una deschisa. La stergere (newVersion===null) conexiunea se
// inchide singura, iar alta fereastra a aplicatiei se reincarca (_dbGone); o actualizare de schema (newVersion numeric) nu e atinsa.
function _dbCloseOnDelete(d){d.onversionchange=function(e){if(e.newVersion===null){try{d.close()}catch(x){}if(typeof _dbGone==='function')_dbGone()}}}
function odb(){return new Promise((ok,no)=>{const r=indexedDB.open(DB,VER);r.onupgradeneeded=e=>{const d=e.target.result;ST.forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id',autoIncrement:true})})};r.onsuccess=()=>{_dbCloseOnDelete(r.result);ok(r.result)};r.onerror=()=>no(r.error)})}
// 0.29 (5) - conexiunea deschisa de odb() se inchide cand tranzactia ei se termina (complete / abort / error). Pana la 0.29 nu se
// inchidea niciuna: cu fiecare conexiune ramasa deschisa, scrierile urmatoare deveneau mai lente (sync2 odb: 764 -> 1 290 ms pe lotul
// de 1 000 de scrieri, al cincilea fata de primul), iar merge-ul de pana la 0.29 deschidea cate una pe inregistrare (sync2 mergetime).
// close() asteapta oricum tranzactiile in curs. Orice cod nou care deschide o tranzactie pe o conexiune din odb() o trece prin _txClose.
function _txClose(d,t){var c=function(){try{d.close()}catch(e){}};t.addEventListener('complete',c);t.addEventListener('abort',c);t.addEventListener('error',c);return t}
async function ga(s){const d=await odb();return new Promise((ok,no)=>{const t=_txClose(d,d.transaction(s,'readonly')),r=t.objectStore(s).getAll();r.onsuccess=()=>ok(r.result.filter(function(x){return!x._deleted}));r.onerror=()=>no(r.error)})}
async function gaAll(s){const d=await odb();return new Promise((ok,no)=>{const t=_txClose(d,d.transaction(s,'readonly')),r=t.objectStore(s).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
// A1-34 - id unic la CREARE, generat de aplicatie, nu de baza de date.
// Store-urile sunt declarate cu autoIncrement, deci o inregistrare fara `id` primea 1, 2, 3…
// pe FIECARE calculator, independent. Merge-ul din sync se face strict pe `id`: doua colege
// care adauga fiecare cate o proba intre doua poll-uri primeau amandoua id=1, iar la
// sincronizare una o suprascria tacit pe cealalta — raportul de merge o contoriza chiar ca
// „actualizata". genId foloseste crypto.randomUUID, deci coliziunea devine imposibila.
// Aici, in `pt`, nu la cele 13 locuri de creare: acopera si modulele viitoare, fara sa fie
// nevoie sa-si aminteasca cineva regula.
// DE CE NU MIGRAM si inregistrarile existente: fiecare calculator si-ar renumerota local
// propriile copii, deci aceeasi inregistrare deja sincronizata ar primi id-uri DIFERITE pe
// cele doua masini si la urmatorul merge ar aparea de doua ori. Am transforma o suprascriere
// tacuta intr-o duplicare tacuta. Coliziunile deja produse nu se pot repara retroactiv —
// datele suprascrise nu mai exista. Oprim doar producerea altora noi.
// Valoarea intoarsa de pt() (cheia generata de baza) nu e folosita nicaieri — verificat.
var _svLast=null;
async function pt(s,i,preserveMeta){
  if(i&&i.id===undefined&&s!=='config'){
    i.id=(typeof genId==='function')?genId(s.slice(0,3)):(s.slice(0,3)+'_'+Date.now()+'_'+Math.random().toString(36).slice(2,8));
  }
  if(!preserveMeta){
    // 0.27 (2) - o salvare facuta de utilizator nu poarta marcajul de stergere. Dialogurile care copiaza campurile „_” din
    // inregistrarea veche (termene, ICD, PPS, AES Figura 2/3) il copiau si pe el, deci „OK = salveaza oricum” din garda de
    // conflict lasa inregistrarea stearsa, desi mesajul spune ca revine. Marcajul se scrie doar cu preserveMeta: dl(),
    // merge-ul, migrarile si restaurarile (0.27 punctul 0 si testul static din test_xdr_engine.js).
    delete i._deleted;delete i._deletedAt;delete i._deletedBy;
    var user=getCurrentUser();
    if(!i._createdBy){i._createdBy=user;i._createdAt=new Date().toISOString()}
    i._modifiedBy=user;i._modifiedAt=new Date().toISOString();
    i._appVersion=APP_VERSION;
    if(s!=='config')_svLast={s:s,id:i.id,y:i.year,t:Date.now()};   // 1.3 (2): ce a salvat utilizatorul, pentru randul evidentiat (svMark, ui.js)
  }
  const d=await odb();return new Promise((ok,no)=>{const t=_txClose(d,d.transaction(s,'readwrite')),r=t.objectStore(s).put(i);r.onsuccess=()=>{ok(r.result);_syncDebounce()};r.onerror=()=>no(r.error)})
}
// 0.27 (1) - o inregistrare stearsa nu-si mai pastreaza continutul. Raman doar id-ul, `kind` si `year` (dupa ele se
// gaseste la merge si in registrele cu mai multe feluri de inregistrari) si TOATE campurile care incep cu „_” (conventia
// proiectului: „_” = intern: cine a salvat sau a sters si cand, lotul de import, legatura cu sablonul de termen, marcajul
// PPS din HelicsWin). Regula e pe prefix, nu o lista de mana: un camp intern nou ramane fara sa-l adauge cineva aici,
// iar testul pe datele demo (test_xdr_engine.js, 0.27 punctul 1) il face o decizie, nu o surpriza. Un camp intern nou
// NU poarta continut (date de pacient, texte libere). Functie pura: aceeasi la stergere, la pornire si la citirea
// fisierului de sincronizare sau a unui backup (0.27, punctul 3).
function tombstone(rec){
  var o={};if(!rec||typeof rec!=='object')return o;
  Object.keys(rec).forEach(function(k){if(k==='id'||k==='kind'||k==='year'||k.charAt(0)==='_')o[k]=rec[k]});
  return o;
}
// 1.3 (4) - `undo` (o lista, doar la stergerile facute de utilizator) primeste inregistrarea intreaga si marca stergerii, pentru „Anuleaza” (delDone,
// ui.js). Copia sta doar in memorie, cat timp e afisat mesajul; in baza ramane tombstone-ul, ca inainte.
async function dl(s,id,undo){
  const d=await odb();
  var rec=await new Promise(function(ok){var t=_txClose(d,d.transaction(s,'readonly')),r=t.objectStore(s).get(id);r.onsuccess=function(){ok(r.result)};r.onerror=function(){ok(null)}});
  // v13.94 (G-18) - tombstone-ul pastra `_modifiedAt` de la ultima editare, deci la merge o stergere
  // nu putea fi niciodata „mai noua" decat versiunea pe care o stergea: o editare a colegei de
  // dinaintea stergerii o reinvia tacit. Stergerea e o modificare si primeste marca ei de timp.
  const full=rec;
  if(rec){rec=tombstone(rec);rec._deleted=true;rec._deletedBy=getCurrentUser();rec._deletedAt=new Date().toISOString();rec._modifiedAt=rec._deletedAt;rec._modifiedBy=rec._deletedBy;await pt(s,rec,true);if(undo&&!full._deleted)undo.push({s:s,rec:full,t:rec._modifiedAt})}
  _syncDebounce();
}
// Anularea e o editare a utilizatorului: inregistrarea se scrie intreaga, cu marca de timp noua, deci castiga si pe calculatoarele la care stergerea a
// ajuns deja. Se scrie doar peste stergerea pe care o anuleaza: daca intre timp cineva a readus sau a sters din nou inregistrarea, ramane ce e in baza.
async function dlUndo(undo){
  const back=[];
  for(const x of undo){const c=await _idbGet(x.s,x.rec.id);if(!c||!c._deleted||c._modifiedAt!==x.t)continue;await pt(x.s,x.rec);back.push(x)}
  return back;
}
var _syncTimer=null;function _syncDebounce(){if(!_fileHandle)return;if(typeof _mergeWriteRun!=='undefined')_mergeWriteRun=0;clearTimeout(_syncTimer);_syncTimer=setTimeout(async ()=>{_syncTimer=null;await syncWrite()},2000)}

// v13.96 (G-42) - stergere REALA (fara tombstone), doar pentru inregistrari interne care nu se sincronizeaza
// (backup-urile automate din store-ul config). Pentru date, foloseste dl().
async function _idbHardDelete(s,id){const d=await odb();return new Promise((ok,no)=>{const t=_txClose(d,d.transaction(s,'readwrite')),r=t.objectStore(s).delete(id);r.onsuccess=()=>ok();r.onerror=()=>no(r.error)})}
// v13.99 - citiri PUNCTUALE din store-ul 'config'. Store-ul tine inregistrarea de configurare (id 1) SI
// backup-urile automate de la actualizari ('_auto_backup_<versiune>', cate ~15 MB fiecare, cu toata baza
// serializata inauntru). getAll() pe store le deserializa pe TOATE ca sa ia primul element: 82 de
// backup-uri = 1,4 GB de siruri la fiecare pornire, iar curatarea din v13.96 le incarca a doua oara,
// peste snapshot-ul nou — „Aw, Snap! Out of Memory” in aplicatia instalata. NICIODATA ga()/gaAll() pe 'config'.
// 0.29 (3) - scriere directa, fara marci si fara _syncDebounce: configurarea imbinata la merge (ce a venit din fisier nu e o editare locala)
async function _idbPut(s,obj){const d=await odb();return new Promise((ok,no)=>{const t=_txClose(d,d.transaction(s,'readwrite')),r=t.objectStore(s).put(obj);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function _idbGet(s,id){const d=await odb();return new Promise((ok,no)=>{const t=_txClose(d,d.transaction(s,'readonly')),r=t.objectStore(s).get(id);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function _idbGetAllKeys(s){const d=await odb();return new Promise((ok,no)=>{const t=_txClose(d,d.transaction(s,'readonly')),r=t.objectStore(s).getAllKeys();r.onsuccess=()=>ok(r.result||[]);r.onerror=()=>no(r.error)})}
function _isAutoBackupKey(k){return typeof k==='string'&&k.indexOf('_auto_backup_')===0}
// Inregistrarea de configurare, fara sa incarce backup-urile: get(1); daca lipseste (baze vechi, id
// diferit), se cauta printre CHEI prima care nu e backup si se citeste doar aceea.
async function _cfgLoadMain(){
  var c=null;try{c=await _idbGet('config',1)}catch(e){}
  if(c)return c;
  try{var keys=(await _idbGetAllKeys('config')).filter(function(k){return !_isAutoBackupKey(k)});
    for(var i=0;i<keys.length;i++){var r=await _idbGet('config',keys[i]);if(r&&r.type!=='auto_backup')return r}}catch(e){}
  return null;
}
async function cl(s){const d=await odb();return new Promise((ok,no)=>{const t=_txClose(d,d.transaction(s,'readwrite')),r=t.objectStore(s).clear();r.onsuccess=()=>ok();r.onerror=()=>no(r.error)})}

// ═══ v13.98 — GARDA DE CONFLICT LA SALVARE (optimistic locking) ═══
// Merge-ul e last-write-wins pe inregistrarea INTREAGA, fara imbinare pe campuri. Scenariul adus de user:
// A lasa fisa IAAM deschisa la 20% si pleaca; B o termina intre timp; A se intoarce, o duce la 50% si
// salveaza — versiunea lui A (construita din copia veche din dialog) e „mai noua", castiga merge-ul si
// sterge tot ce a facut B, fara niciun mesaj. Garda: la deschidere retinem marca de timp a inregistrarii;
// la salvare aducem intai fisierul de sync (daca s-a schimbat de la ultima citire) si, daca marca din
// baza difera de cea de la deschidere, intrebam: suprascrie sau pastreaza versiunea lor.
var _editLoadedMeta={};
function _editRemember(store,rec){if(!rec||rec.id===undefined||rec.id===null)return;_editLoadedMeta[store+'|'+rec.id]=rec._modifiedAt||''}
async function _editCheckConflict(store,id,opts){
  opts=opts||{};
  if(id===undefined||id===null||id==='')return true;
  var key=store+'|'+id;var loaded=_editLoadedMeta[key];
  if(loaded===undefined)return true;   // deschis fara sa fi trecut pe aici (creare) — nu avem cu ce compara
  try{
    if(typeof _fileHandle!=='undefined'&&_fileHandle&&typeof _importFromHandle==='function'){
      var f=await _fileHandle.getFile();
      if(f.lastModified>(typeof _lastSyncRead!=='undefined'?_lastSyncRead:0)||f.size!==(typeof _lastSyncSize!=='undefined'?_lastSyncSize:0))await _importFromHandle(_fileHandle,true);
    }
  }catch(e){console.warn('[CPIAAM] conflict check: sync read failed',e)}
  var cur=null;try{cur=(await gaAll(store)).find(function(r){return r&&String(r.id)===String(id)})}catch(e){}
  if(!cur)return true;
  var curMod=cur._modifiedAt||'';
  if(curMod===loaded&&!cur._deleted)return true;
  var isEN=(typeof CFG!=='undefined'&&CFG&&CFG.lang==='en');
  var who=cur._deleted?(cur._deletedBy||'?'):(cur._modifiedBy||'?');
  var when=cur._deleted?(cur._deletedAt||''):(cur._modifiedAt||'');
  var whenStr='';try{var d=new Date(when);if(!isNaN(d))whenStr=(typeof fmtDate==='function'&&typeof dateISO==='function'?fmtDate(dateISO(d)):'')+' '+d.toTimeString().slice(0,5)}catch(e){}
  var msg=cur._deleted
    ?(isEN?'This record was DELETED in the meantime by '+who+' ('+whenStr+').\n\nOK = save anyway (the record comes back with your version)\nCancel = keep it deleted (your changes are discarded)'
          :'Aceasta inregistrare a fost STEARSA intre timp de '+who+' ('+whenStr+').\n\nOK = salveaza oricum (inregistrarea revine cu versiunea ta)\nAnuleaza = ramane stearsa (modificarile tale se pierd)')
    :(isEN?'This record was modified in the meantime by '+who+' ('+whenStr+'). Saving would OVERWRITE their changes with your version.\n\nOK = overwrite with your version\nCancel = keep their version (what you changed in this dialog is discarded; reopen the record to see their version)'
          :'Aceasta inregistrare a fost modificata intre timp de '+who+' ('+whenStr+'). Salvarea ta ar SUPRASCRIE modificarile lor cu versiunea ta.\n\nOK = suprascrie cu versiunea ta\nAnuleaza = pastreaza versiunea lor (ce ai modificat in acest dialog se pierde; redeschide inregistrarea ca sa vezi versiunea lor)');
  if(confirm(msg)){if(typeof logActivity==='function')logActivity(isEN?'Save conflict, overwritten: '+store+' '+id+' ('+who+"'s version)":'Conflict la salvare, suprascris: '+store+' '+id+' (versiunea lui '+who+')');return true}
  delete _editLoadedMeta[key];
  if(typeof opts.onReload==='function')opts.onReload();
  else{try{if(typeof closeM==='function')closeM()}catch(e){}if(typeof render==='function')render()}
  return false;
}

// ═══ ID SYSTEM ═══
// Generate unique ID with prefix
var _idCounter=0;
function genId(prefix){
  // Prefer crypto.randomUUID for cross-device collision-free IDs (sync safety)
  if(typeof crypto!=='undefined'&&crypto.randomUUID){return prefix+'_'+crypto.randomUUID().replace(/-/g,'').slice(0,16)}
  // Fallback: timestamp + counter + random (reduces collision vs plain timestamp)
  if(typeof _idCounter!=='number'||isNaN(_idCounter))_idCounter=0;
  var rnd=Math.floor(Math.random()*65536).toString(36);
  return prefix+'_'+Date.now().toString(36)+'_'+(++_idCounter).toString(36)+'_'+rnd;
}
