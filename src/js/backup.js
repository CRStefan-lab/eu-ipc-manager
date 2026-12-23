// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Backup — Export / Import
// ═════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// PWA install prompt — show button ONLY when Chrome offers native install
var _pwaInstallPrompt=null;
function _updateInstallBtn(){var b=document.getElementById('btn-pwa-install');if(!b)return;
  b.style.display=_pwaInstallPrompt?'':'none';
}
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();_pwaInstallPrompt=e;_updateInstallBtn();});
window.addEventListener('appinstalled',function(){_pwaInstallPrompt=null;_updateInstallBtn();showToast(CFG&&CFG.lang==='en'?'Application installed successfully!':'Aplicatia a fost instalata cu succes!');});
function installPWA(){
  if(_pwaInstallPrompt){_pwaInstallPrompt.prompt();_pwaInstallPrompt.userChoice.then(function(r){if(r.outcome==='accepted'){_pwaInstallPrompt=null;_updateInstallBtn();}});}
}
function downloadApp(){
  const html='<!DOCTYPE html>'+document.documentElement.outerHTML;
  saveAs(new Blob([html],{type:'text/html;charset=utf-8'}),COUNTRY.app.htmlFileName);
  logActivity(CFG.lang==='en'?'Downloaded the app to this computer':'Descarcat aplicatia pe calculator');
}
var _lastBackupName='';
// v13.62 - gaAll, nu ga: backup-ul trebuie sa contina si tombstone-urile (_deleted). Cu ga()
// istoricul stergerilor lipsea din backup, iar la restaurare cl() le stergea si pe cele locale.
// In sync, o inregistrare stearsa care nu mai are tombstone reapare la primul merge.
// Aceeasi conventie ca la backup-ul automat dinainte de „switch file" (sync.js).
async function expAll(){const d={};for(const s of ST){if(s==='config')continue;d[s]=await gaAll(s)}
  // Re-embed on_disk attachments as base64 for portable backup
  if(_attDirHandle){
    for(const rec of (d.biocide||[])){
      if(!rec.attachments)continue;
      for(const key of Object.keys(rec.attachments)){
        const val=rec.attachments[key];
        const items=Array.isArray(val)?val:[val];
        for(const att of items){
          if(att&&att.on_disk&&att.filename&&!att.data){
            try{const file=await attReadFile('biocide',att.filename);
              att.data=await new Promise(ok=>{const r=new FileReader();r.onload=e=>ok(e.target.result);r.readAsDataURL(file)});
            }catch(e){console.warn('Cannot read bio attachment for backup:',att.filename,e)}
          }
        }
      }
    }
    for(const rec of (d.documents||[])){
      if(rec.file_meta&&rec.file_meta.on_disk&&rec.file_meta.filename&&!rec.file_data){
        try{const file=await attReadFile('documents',rec.file_meta.filename);
          rec.file_data=await new Promise(ok=>{const r=new FileReader();r.onload=e=>ok(e.target.result);r.readAsDataURL(file)});
        }catch(e){console.warn('Cannot read doc attachment for backup:',rec.file_meta.filename,e)}
      }
    }
  }
  // v13.94 (G-47) - `last_backup` se marca INAINTE de dialogul de salvare: un Cancel reducea la
  // tacere reminder-ul de backup fara sa se fi salvat nimic. Acum se marcheaza dupa scriere.
  const out={app:syncFileStamp(),version:APP_VERSION,exported:new Date().toISOString(),config:cfgForExport(),...d};
  const fname=_lastBackupName||(COUNTRY.app.filePrefix+'_Backup_'+A.year+'_'+todayISO()+'.json');
  const blob=new Blob([JSON.stringify(out,null,2)],{type:'application/json'});
  // Use File System Access API (remembers last folder) with fallback
  if(window.showSaveFilePicker){
    try{const _bkOpts={suggestedName:fname,types:[{description:'JSON',accept:{'application/json':['.json']}}]};
      const _bkSh=await loadFileHandle().catch(()=>null);if(_bkSh)_bkOpts.startIn=_bkSh;
      const fh=await window.showSaveFilePicker(_bkOpts);
      _lastBackupName=fh.name;const wr=await fh.createWritable();await wr.write(blob);await wr.close();
      CFG.last_backup=new Date().toISOString();await saveCfg();
    }catch(e){if(e.name==='AbortError')return;saveAs(blob,fname);CFG.last_backup=new Date().toISOString();await saveCfg()}
  }else{saveAs(blob,fname);CFG.last_backup=new Date().toISOString();await saveCfg()}
  logActivity(CFG.lang==='en'?'Backup exported':'Backup exportat');showToast(CFG.lang==='en'?'Backup saved successfully!':'Backup salvat cu succes!')}
// ═══ MIGRARE DATE INTRE VERSIUNI ═══
// ═══ 1.0 G0-d (N1, N3, N4) — ce face un import dupa ce a scris datele ═══
// N1: dupa un import (wizard-ul, restaurarea din Configurare) bara de sus trece pe cel mai recent an cu date din fisier, nu ramane pe anul
// calendaristic: un backup (sau demo-ul, care se opreste la 30.09.2026) deschis in alt an pornea pe un an gol. Se socotesc doar store-urile
// cu inregistrari de activitate (nu termenele, evenimentele, documentele, obiectivele: au ani viitori prin natura lor) si doar anii pana la
// anul de azi; o inregistrare stearsa nu conteaza. Fara niciun an: null (bara ramane unde era).
var IMPORT_YEAR_STORES=['iaam','autocontrol','deseuri','hospital_activity','atb_consum','lab_isolates','audits','trainings','outbreaks','icd_cases','aes_events','biocide','atp','uvcheck','pps'];
function importYearHint(d,now){
  var cy=(now||new Date()).getFullYear(),best=null;
  IMPORT_YEAR_STORES.forEach(function(s){(Array.isArray(d&&d[s])?d[s]:[]).forEach(function(r){
    if(!r||r._deleted)return;var y=parseInt(r.year,10);if(y>=1990&&y<=cy&&(best===null||y>best))best=y})});
  return best;
}
// N3: fisierul demo poarta `_demo: true`, `_generated` (ziua pana la care merg inregistrarile) si `_disclaimer`. Le pastram pe calculator
// (localStorage, LSP+'demo': o proprietate a datelor incarcate aici, nu o setare de sincronizat; resetul o sterge cu prefixul) si le arata
// banda de pe fiecare pagina. Orice alt import (un backup real) o scoate.
function demoMetaOf(d){
  if(!d||d._demo!==true)return null;
  var g=String(d._generated||'');
  return {generated:/^\d{4}-\d{2}-\d{2}$/.test(g)?g:null,disclaimer:String(d._disclaimer||'').slice(0,300)};
}
function importMarks(d){
  var y=importYearHint(d),m=demoMetaOf(d);
  try{if(y)sessionStorage.setItem(LSP+'import_year',String(y));else sessionStorage.removeItem(LSP+'import_year')}catch(e){}
  try{if(m)localStorage.setItem(LSP+'demo',JSON.stringify(m));else localStorage.removeItem(LSP+'demo')}catch(e){}
  return {year:y,demo:m};
}
// La pornirea de dupa import (wizard-ul reincarca pagina): anul ales o singura data, apoi cheia se sterge.
function importYearTake(){
  try{var v=sessionStorage.getItem(LSP+'import_year');if(v===null)return null;sessionStorage.removeItem(LSP+'import_year');
    var y=parseInt(v,10);return (y>=1990&&y<=2100)?y:null}catch(e){return null}
}
function demoMeta(){try{var v=localStorage.getItem(LSP+'demo');if(!v)return null;var m=JSON.parse(v);return m&&typeof m==='object'?m:null}catch(e){return null}}
// N2 (i): textul benzii spune si de ce termenele de dupa ziua demo-ului apar depasite (aplicatia socoteste la data de azi).
function demoBandText(m,isEN){
  if(!m)return '';
  var h=(typeof CFG!=='undefined'&&CFG.hospital_name)?CFG.hospital_name:'',dt=m.generated?fmtDate(m.generated):null;
  return isEN?'Synthetic demo data'+(h?' — '+h:'')+(dt?', records up to '+dt:'')+'. Not real patients or staff.'+(dt?' Deadlines after '+dt+' show as overdue because the demo stops there.':'')
    :'Date demonstrative sintetice'+(h?' — '+h:'')+(dt?', inregistrari pana la '+dt:'')+'. Nu sunt pacienti sau angajati reali.'+(dt?' Termenele de dupa '+dt+' apar depasite pentru ca demo-ul se opreste acolo.':'');
}
function demoBandRefresh(){
  var el=typeof document!=='undefined'&&document.getElementById('demo-band');if(!el)return;
  var m=demoMeta();
  if(!m){el.style.display='none';el.textContent='';el.removeAttribute('title');return}
  el.textContent=demoBandText(m,CFG.lang==='en');if(m.disclaimer)el.title=m.disclaimer;el.style.display='';
}

function migrateBackupData(d){
  const fromVer=d.version||'1.0';
  let migrated=0;
  // Migrare campuri IAAM: infection_type → iaam_category (v9 → v10)
  if(d.iaam&&Array.isArray(d.iaam)){
    d.iaam.forEach(r=>{
      if(r.infection_type&&!r.iaam_category){r.iaam_category=r.infection_type;delete r.infection_type;migrated++}
      // Asigura campuri obligatorii. v13.62 - anul si luna se deduc din datele proprii ale
      // fisei (confirmare → debut → internare), nu din ceasul calculatorului: o fisa din 2023
      // fara camp `year` ajungea tacut in anul curent si aparea in raportul anual gresit.
      var _md=parseDate(r.date_confirmed||r.date_symptom_onset||r.date_admission||r.date_reported||'');
      if(!r.year)r.year=_md?_md.getFullYear():new Date().getFullYear();
      if(!r.month)r.month=_md?_md.getMonth()+1:new Date().getMonth()+1;
      if(!r.completion)r.completion=0;
    });
  }
  // Migrare autocontrol: puncte_control → check_points (v8 → v10)
  if(d.autocontrol&&Array.isArray(d.autocontrol)){
    d.autocontrol.forEach(r=>{
      if(r.puncte_control&&!r.check_points){r.check_points=r.puncte_control;delete r.puncte_control;migrated++}
    });
  }
  // Migrare audits: tip → audit_type (v9 → v10)
  if(d.audits&&Array.isArray(d.audits)){
    d.audits.forEach(r=>{
      if(r.tip&&!r.audit_type){r.audit_type=r.tip;delete r.tip;migrated++}
    });
  }
  // Asigura ca fiecare record are _appVersion
  ST.forEach(s=>{
    if(d[s]&&Array.isArray(d[s])){
      d[s].forEach(r=>{if(!r._appVersion)r._appVersion=fromVer});
    }
  });
  // 0.24 - codurile ATC de dinainte de 0.24 primesc codul din lista la restaurare (decizia 2 a userului: fara mesaj)
  if(typeof migrateAtcCodes==='function')migrateAtcCodes(d);
  // 0.27 (3) - inregistrarile sterse dintr-un backup de dinainte de 0.27 se golesc la restaurare (tombstone, core.js), fara mesaj
  if(typeof emptyDeletedRecords==='function')emptyDeletedRecords(d);
  // 0.40 M4 (D6b) - cheile salvate in engleza de editia EU pana la 0.39 primesc cheia romaneasca la restaurare, fara mesaj (ca 0.24)
  if(typeof migrateSeedKeys==='function')migrateSeedKeys(d);
  return d;
}
// 0.27 (3) - golirea inregistrarilor sterse inainte de 0.27, care isi pastreaza continutul. Functie pura pe structura unui backup
// sau a fisierului de sincronizare ({store:[...]}, inclusiv cheile scurte ale backup-urilor vechi): inlocuieste PE LOC, ca
// migrateAtcCodes, fiecare inregistrare cu _deleted care mai are continut cu tombstone(r) si intoarce ce a schimbat. Nu atinge
// configurarea, inregistrarile active si marcile de timp (o migrare nu e o editare: la merge decide marca, ca inainte). A doua
// rulare nu mai gaseste nimic (idempotenta).
function emptyDeletedRecords(d){
  var st={n:0,peStore:{},recs:[]};if(!d||typeof d!=='object')return st;
  var plin=function(r){return Object.keys(r).some(function(k){return !(k==='id'||k==='kind'||k==='year'||k.charAt(0)==='_')})};
  Object.keys(d).forEach(function(s){
    if(s==='config'||!Array.isArray(d[s]))return;
    for(var i=0;i<d[s].length;i++){var r=d[s][i];
      if(r&&typeof r==='object'&&r._deleted&&plin(r)){var t=tombstone(r);d[s][i]=t;st.n++;st.peStore[s]=(st.peStore[s]||0)+1;st.recs.push([s,t])}}
  });
  return st;
}
// Golirea la pornire: aceeasi regula ca migrarea codurilor ATC (0.24). Starea in localStorage (LSP+'tomb_027'): 'pending' o pune
// checkUpgradeBackup DUPA ce copia automata de la actualizare s-a salvat (copia pastreaza continutul, pana iese din rotatie:
// decizia C a userului); 'done' cand o rulare nu mai gaseste nimic. Scrie cu pt(...,true): fara marca noua, deci un merge cu un
// calculator care a editat intre timp inregistrarea (reinviind-o) decide ca inainte. Fisierul comun se rescrie la urmatoarea
// scriere, iar ce vine din el se goleste la citire (_importFromHandle).
var _tombMigRan=false;
function _tombMigState(v){try{if(v)localStorage.setItem(LSP+'tomb_027',v);return localStorage.getItem(LSP+'tomb_027')}catch(e){return null}}
async function tombMigrateStartup(){
  if(_tombMigState()!=='pending')return null;
  _tombMigRan=true;
  try{
    var d={};for(var s of ST){if(s==='config')continue;d[s]=await gaAll(s)}
    var st=emptyDeletedRecords(d);
    for(var i=0;i<st.recs.length;i++)await pt(st.recs[i][0],st.recs[i][1],true);
    if(!st.n)_tombMigState('done');   // se reincearca la fiecare pornire pana nu mai gaseste nimic
    if(st.n)console.info('[0.27] inregistrari sterse golite: '+st.n+' '+JSON.stringify(st.peStore));
    return st;
  }catch(e){console.warn('Golirea inregistrarilor sterse a esuat (se reincearca la pornirea urmatoare):',e);return null}
}
// Fraza din mesajul de actualizare (decizia B a userului): doar cand s-a golit ceva, in cuvinte simple
function tombMigNote(st,isEN){
  var n=st&&st.n||0;if(!n)return '';
  return isEN?(n===1?'1 record deleted earlier no longer keeps its content.':n+' records deleted earlier no longer keep their content.')
             :(n===1?'1 inregistrare stearsa mai demult nu mai pastreaza continutul.':n+' inregistrari sterse mai demult nu mai pastreaza continutul.');
}

// ═══ 0.40 M4 (D6b) - CHEILE SALVATE IN ENGLEZA → CHEIA ROMANEASCA ═══
// Doua valori pe care aplicatia le salveaza si le compara, scrise de editia EU pana la 0.39 in engleza: factorul de risc „Previous
// admission (last 6 months)” (config.js, RF_PREV_ADMISSION_EN) si tipul de proba de laborator „unknown” (antibiograma.js). De la 0.40 cheia
// e una singura, romaneasca, in orice editie si limba (decizia D6b), afisata prin mapper (rfLabel, labSampleLabel). Unde stau:
//   configurarea:  risk_factors_config[].name (doua intrari = una; ramane cea romaneasca, cu bifa „fixat” a oricareia);
//   iaam:          risk_factors[] (fara dubluri) si cheile din risk_factor_details (detaliile romanesti castiga, altfel cele englezesti);
//   lab_isolates, ipc_registry:  sample_type „unknown” (orice majuscule) → „necunoscut”.
// Functie PURA si idempotenta, ca migrateAtcCodes: rescrie pe loc `d` = {store:[...], config} si intoarce {n, cfg, peStore, recs}. Nu atinge
// marcile de timp (o migrare nu e o editare). A doua rulare nu mai schimba nimic.
function migrateSeedKeys(d){
  var st={n:0,cfg:0,peStore:{},recs:[]};if(!d||typeof d!=='object')return st;
  var RO='Internare anterioara (ultimele 6 luni)',EN='Previous admission (last 6 months)';
  var cfg=null;
  if(d.config){cfg=(typeof _extractCfg==='function')?_extractCfg(d.config):null;if(!cfg){var _c0=Array.isArray(d.config)?d.config[0]:d.config;if(_c0&&typeof _c0==='object')cfg=_c0}}
  if(cfg&&Array.isArray(cfg.risk_factors_config)){
    var l=cfg.risk_factors_config,iRo=-1,iEn=-1;
    l.forEach(function(f,i){if(f&&f.name===RO&&iRo<0)iRo=i;if(f&&f.name===EN&&iEn<0)iEn=i});
    if(iEn>=0){
      if(iRo<0){l[iEn].name=RO}
      else{if(l[iEn].pinned)l[iRo].pinned=true;l.splice(iEn,1)}
      st.cfg++;
    }
  }
  var unk=function(v){return typeof v==='string'&&/^unknown$/i.test(v.trim())};
  var FIX={
    iaam:function(r){
      var ch=false;
      if(Array.isArray(r.risk_factors)&&r.risk_factors.indexOf(EN)>=0){
        var seen=false;   // pe locul ei; o singura data, daca fisa le avea pe amandoua
        r.risk_factors=r.risk_factors.map(function(x){return x===EN?RO:x}).filter(function(x){if(x!==RO)return true;if(seen)return false;seen=true;return true});
        ch=true;
      }
      var det=r.risk_factor_details;
      if(det&&typeof det==='object'&&Object.prototype.hasOwnProperty.call(det,EN)){
        if(!Object.prototype.hasOwnProperty.call(det,RO))det[RO]=det[EN];
        delete det[EN];ch=true;
      }
      return ch;
    },
    lab_isolates:function(r){if(unk(r.sample_type)){r.sample_type='necunoscut';return true}return false},
    ipc_registry:function(r){if(unk(r.sample_type)){r.sample_type='necunoscut';return true}return false}
  };
  Object.keys(FIX).forEach(function(s){
    if(!Array.isArray(d[s]))return;
    d[s].forEach(function(r){if(r&&typeof r==='object'&&FIX[s](r)){st.n++;st.peStore[s]=(st.peStore[s]||0)+1;st.recs.push([s,r])}});
  });
  return st;
}
// La pornire: aceeasi regula ca migrarea codurilor ATC (0.24) si golirea inregistrarilor sterse (0.27). Starea in localStorage
// (LSP+'seed_keys_040'): 'pending' o pune checkUpgradeBackup DUPA ce copia automata s-a salvat; 'done' cand o rulare nu mai gaseste
// nimic. Scrie cu pt(...,true) (fara marca noua) si configurarea cu saveCfg(true). Ce vine din fisierul de sincronizare se mapeaza la
// citire (_importFromHandle), din backup la restaurare (migrateBackupData).
var _seedMigRan=false;
function _seedMigState(v){try{if(v)localStorage.setItem(LSP+'seed_keys_040',v);return localStorage.getItem(LSP+'seed_keys_040')}catch(e){return null}}
async function seedMigrateStartup(){
  if(_seedMigState()!=='pending')return null;
  _seedMigRan=true;
  try{
    var d={config:CFG,iaam:await gaAll('iaam'),lab_isolates:await gaAll('lab_isolates'),ipc_registry:await gaAll('ipc_registry')};
    var st=migrateSeedKeys(d);
    for(var i=0;i<st.recs.length;i++)await pt(st.recs[i][0],st.recs[i][1],true);
    if(st.cfg)await saveCfg(true);
    if(!st.n&&!st.cfg)_seedMigState('done');   // se reincearca la fiecare pornire pana nu mai schimba nimic
    if(st.n||st.cfg)console.info('[0.40] chei romanesti: '+st.n+' inregistrari '+JSON.stringify(st.peStore)+(st.cfg?', lista factorilor de risc':''));
    return st;
  }catch(e){console.warn('Migrarea cheilor (0.40) a esuat (se reincearca la pornirea urmatoare):',e);return null}
}
// Fraza din mesajul de actualizare: doar cand s-a schimbat ceva
function seedMigNote(st,isEN){
  if(!st||(!st.n&&!st.cfg))return '';
  return isEN?'Saved values brought to a single key (“Previous admission”, sample type “unknown”): '+st.n+' records'+(st.cfg?' and the risk factor list':'')+'.'
             :'Valori salvate aduse la o singura cheie („Internare anterioara”, tipul de proba „necunoscut”): '+st.n+' inregistrari'+(st.cfg?' si lista factorilor de risc':'')+'.';
}

// ═══ 0.24 - MIGRAREA CODURILOR ATC (J01DD62 -> J01DI54 ceftolozan-tazobactam, J01XX05 -> J01XE01 nitrofurantoina) ═══
// Sursa si garda pe nume: data_atb.js, ATC_RENAMED / atcCanon. Aici doar UNDE stau codurile: store -> [obiect, camp cod, camp nume,
// numele e scris de aplicatie] pentru fiecare cod din inregistrare. Store-ul `pps` NU e in lista: acolo codurile vin din HelicsWin si
// sunt cele ECDC (J01DD62 e chiar cefoperazona). Lista antibioticelor personalizate (CFG.custom_antibiotics) e a spitalului si nu se
// atinge. A treia lista cu coduri, CFG.atb_restricted (antibioticele cu avizare, a3), se migreaza din `d.config`.
// Un nume scris de aplicatie care e chiar codul vechi (atbName intoarce codul cand nu-l gaseste in lista) devine denumirea din lista;
// numele scrise de laborator raman cum le-a scris laboratorul.
const ATC_MIG_FIELDS={
  atb_consum:function(r){return [[r,'atc','atb_name',1]]},
  atb_approvals:function(r){return [[r,'atc','atb_name',1]]},
  lab_isolates:function(r){return (r.susceptibility||[]).map(function(x){return [x,'atb_code','atb_name',0]})},
  iaam:function(r){
    var o=(r.antibiotics||[]).map(function(x){return [x,'atc','name',1]});
    (r.germeni||[]).forEach(function(g){(g&&g.susceptibility||[]).forEach(function(x){o.push([x,'atb_code','atb_name',0])})});
    return o;
  },
  audits:function(r){return (r.rows||[]).map(function(x){return [x,'atc','atb',1]})}   // auditul foii de observatie (atb_fo)
};
var _atcNameFix=function(o,f,vechi,nou){if(String(o[f]||'').trim().toUpperCase()===vechi&&typeof atbName==='function')o[f]=atbName(nou)};
// Functie PURA: `d` = {store:[inregistrari], config} (backup, fisier de sincronizare sau baza locala citita intreaga). Rescrie codurile
// pe loc si intoarce {n: inregistrari schimbate, coduri: coduri rescrise in inregistrari, cfg: intrari rescrise in lista cu avizare,
// cfgDup: intrari unite cu una existenta, pastrate: coduri vechi lasate de garda pe nume, perechi: {'VECHI>NOU':numar},
// peStore:{store:numar}, recs:[[store,inregistrare]]}. A doua rulare pe acelasi `d` nu mai schimba nimic.
function migrateAtcCodes(d){
  var st={n:0,coduri:0,cfg:0,cfgDup:0,pastrate:0,perechi:{},peStore:{},recs:[]};
  if(!d||typeof ATC_RENAMED==='undefined'||typeof atcCanon!=='function')return st;
  // a3 - lista antibioticelor cu avizare (CFG.atb_restricted: {atc, name, approver}). Daca dupa traducere doua intrari au acelasi cod
  // din lista (ceftarolina incarcata din sugestie pe J01DI04 si adaugata de mana pe J01DI02), raman una: prima, cu avizantul celei
  // de-a doua cand prima nu are. Se unesc doar intrarile pe un cod-tinta din ATC_RENAMED; alte dubluri ale spitalului nu se ating.
  var cfg=null;
  if(d.config){cfg=(typeof _extractCfg==='function')?_extractCfg(d.config):null;if(!cfg){var _c0=Array.isArray(d.config)?d.config[0]:d.config;if(_c0&&typeof _c0==='object')cfg=_c0}}
  if(cfg&&Array.isArray(cfg.atb_restricted)){
    var tinte={};Object.keys(ATC_RENAMED).forEach(function(k){tinte[ATC_RENAMED[k].to]=true});
    var out=[],prim={};
    cfg.atb_restricted.forEach(function(x){
      if(!x||typeof x!=='object'){out.push(x);return}
      var v=x.atc;
      if(typeof v==='string'&&ATC_RENAMED[v.trim().toUpperCase()]){
        var c=atcCanon(v,x.name),vk=v.trim().toUpperCase();
        if(c===v)st.pastrate++;
        else{x.atc=c;_atcNameFix(x,'name',vk,c);st.cfg++;var pk=vk+'>'+c;st.perechi[pk]=(st.perechi[pk]||0)+1}
      }
      var k=String(x.atc||'');
      if(tinte[k]&&prim[k]){if(!prim[k].approver&&x.approver)prim[k].approver=x.approver;st.cfgDup++;return}
      if(tinte[k])prim[k]=x;
      out.push(x);
    });
    if(st.cfgDup)cfg.atb_restricted=out;
  }
  Object.keys(ATC_MIG_FIELDS).forEach(function(s){
    if(!Array.isArray(d[s]))return;
    d[s].forEach(function(r){
      if(!r||typeof r!=='object')return;
      var ch=0;
      ATC_MIG_FIELDS[s](r).forEach(function(e){
        var o=e[0],v=o&&o[e[1]];
        if(typeof v!=='string'||!ATC_RENAMED[v.trim().toUpperCase()])return;
        var c=atcCanon(v,o[e[2]]);
        if(c===v){st.pastrate++;return}
        o[e[1]]=c;ch++;st.coduri++;
        if(e[3])_atcNameFix(o,e[2],v.trim().toUpperCase(),c);
        var k=v.trim().toUpperCase()+'>'+c;st.perechi[k]=(st.perechi[k]||0)+1;
      });
      if(ch){st.n++;st.peStore[s]=(st.peStore[s]||0)+1;st.recs.push([s,r])}
    });
  });
  return st;
}
// La pornire: citeste store-urile cu coduri (gaAll, si tombstone-urile — o restaurare nu trebuie sa readuca un cod vechi) si scrie
// doar inregistrarile schimbate, cu pt(...,true): marca de timp ramane cea veche, ca la _purgeIaamDomiciliu. Migrarea ruleaza la
// pornire, INAINTE de merge-ul cu fisierul de sincronizare (init.js); cu marca noua, copia locala nemigrata a unei inregistrari
// editate intre timp pe alt calculator ar fi castigat merge-ul si ar fi sters editarea. Celelalte calculatoare isi migreaza singure
// copiile, iar ce vine din fisier se mapeaza la merge (sync.js).
// Starea, in localStorage (LSP+'atc_codes_024'): 'pending' = de rulat (pus de checkUpgradeBackup DUPA copia automata), 'done' =
// ultima rulare n-a mai gasit nimic. Fara copie de siguranta starea nu devine 'pending', deci migrarea nu ruleaza.
var _atcMigRan=false;
// 1.0 D2: starea „done” poarta lista codurilor din ATC_RENAMED pe care le-a acoperit; o intrare noua (J05AX09, 1.0) face ca migrarea sa ruleze inca o data,
// tot dupa copia automata de la actualizare (migrarea e idempotenta: codurile deja traduse nu se mai ating). Un „done” vechi, fara lista, inseamna 0.24–0.44.
function _atcMigSig(){return typeof ATC_RENAMED!=='undefined'?Object.keys(ATC_RENAMED).sort().join(','):''}
function _atcMigState(v){try{if(v)localStorage.setItem(LSP+'atc_codes_024',v==='done'?'done|'+_atcMigSig():v);var s=localStorage.getItem(LSP+'atc_codes_024');
  if(s&&s.indexOf('done')===0)return s==='done|'+_atcMigSig()?'done':null;return s}catch(e){return null}}
async function atcMigrateStartup(){
  if(_atcMigState()!=='pending')return null;
  _atcMigRan=true;
  try{
    var d={config:CFG};for(var s in ATC_MIG_FIELDS)d[s]=await gaAll(s);
    var st=migrateAtcCodes(d);
    for(var i=0;i<st.recs.length;i++)await pt(st.recs[i][0],st.recs[i][1],true);
    // lista cu avizare: fara marca (0.29: atb_restricted e in CFG_SYNC_KEYS, iar o migrare nu e o editare). Fiecare calculator isi
    // migreaza singur lista, iar ce vine din fisier se mapeaza la citire (migrateAtcCodes in _importFromHandle), deci nu e nevoie de marca.
    if(st.cfg||st.cfgDup)await saveCfg(true);
    if(!st.n&&!st.cfg&&!st.cfgDup)_atcMigState('done');   // se reincearca la fiecare pornire pana nu mai schimba nimic
    if(st.n||st.cfg||st.pastrate)console.info('[ATC 0.24] coduri rescrise: '+st.coduri+' in '+st.n+' inregistrari '+JSON.stringify(st.peStore)+'; lista cu avizare: '+st.cfg+' (+'+st.cfgDup+' unite); pastrate de garda pe nume: '+st.pastrate);
    return st;
  }catch(e){console.warn('Migrarea codurilor ATC a esuat (se reincearca la pornirea urmatoare):',e);return null}
}
// Fraza din mesajul de actualizare (sau din toast, la o reincercare): cate inregistrari, ce perechi de coduri, cate pastrate.
function atcMigNote(st,isEN){
  if(!st||(!st.n&&!st.cfg&&!st.cfgDup&&!st.pastrate))return '';
  var pp=Object.keys(st.perechi).map(function(k){var a=k.split('>');return a[0]+' → '+a[1]+' ('+atbLabel(a[1])+')'}).join(', ');
  var parti=[];
  if(st.n)parti.push(isEN?st.coduri+' codes in '+st.n+' records':st.coduri+' coduri in '+st.n+' inregistrari');
  if(st.cfg||st.cfgDup)parti.push(isEN?st.cfg+' entries in the restricted antibiotic list'+(st.cfgDup?', '+st.cfgDup+' merged with an existing entry':''):st.cfg+' intrari in lista antibioticelor cu avizare'+(st.cfgDup?', '+st.cfgDup+' unite cu o intrare existenta':''));
  var t=parti.length?(isEN?'ATC codes corrected to the ECDC protocol and the WHO ATC/DDD index: '+parti.join('; ')+' ('+pp+').':'Coduri ATC corectate dupa protocolul ECDC si indexul ATC/DDD al OMS: '+parti.join('; ')+' ('+pp+').'):'';   // 1.0 D2: si indexul OMS (remdesivirul)
  if(st.pastrate)t+=(t?' ':'')+(isEN?st.pastrate+' old codes kept: the saved name is another medicine.':st.pastrate+' coduri vechi pastrate: numele salvat arata alt medicament.');
  return t;
}

// v13.62 - textul spunea „inlocuieste datele existente", dar categoriile care lipsesc din backup
// raman neatinse (asa functioneaza importul, si e bine ca e asa). La restaurarea unui backup mai
// vechi decat un modul nou — focare, avizari ATB, registru IPC — acele date NU se intorc la starea
// din backup. Userul trebuie sa stie asta inainte, nu dupa.
// `file` (1.3): fisierul deja ales (wizard-ul rulat din nou pe o aplicatie folosita, wizSkipImport); fara el, se cere aici
function impAll(file){if(!file&&!confirm(CFG.lang==='en'?'Import replaces the data categories present in the backup file.\nCategories missing from the backup (e.g. modules added after it was made) stay unchanged.\n\nContinue?':'Importul inlocuieste categoriile de date care exista in fisierul de backup.\nCategoriile care lipsesc din backup (module aparute dupa realizarea lui) raman neschimbate.\n\nContinua?'))return;
  const inp=document.createElement('input');inp.type='file';inp.accept='.json';
  const run=async f=>{if(!f)return;var _rel=null;
    try{let d=JSON.parse(await f.text());
    // 0.25 (4) - cheia API dintr-un backup vechi nu se preia (_extractCfg o scoate); se spune o data, la sfarsit
    var _keyIn=!!(d&&d.config&&typeof cfgLocalOnlyIn==='function'&&cfgLocalOnlyIn(_extractCfg0(d.config)).indexOf('ai_api_key')>=0);
    // Afiseaza info versiune
    const fromVer=d.version||'necunoscuta';
    // 1.3 (cererea userului, 23.12.2026) - backup CPIAAM pe un calculator unde aplicatia a fost deja folosita: se spune ce se inlocuieste, iar
    // fisierul de sincronizare propriu se deconecteaza (syncUnlink), ca sa nu primeasca datele din backup peste ale lui
    var _mig=typeof syncFileIsMig==='function'&&syncFileIsMig(d);
    if(_mig){_rel=await importLock();if(!_rel){importBusyNotice(CFG.lang==='en');return}}
    var _ownSync=_mig?await syncOwnFileName():'',_here=_mig?migUsedNote(await migLocalCount(d),_ownSync,!_fileHandle,CFG.lang==='en'):'';
    if(fromVer!==APP_VERSION){
      // 0.40 M5 (D7) - in editia cu profil, un backup de pe liniile aplicatiei romanesti (migFromVersion, ajutor.js) spune de unde vine
      var _mf=(typeof migFromVersion==='function'&&migFromVersion(fromVer))?' '+(CFG.lang==='en'?'from ':'din ')+MIG_FROM.name:'';
      if(!confirm(CFG.lang==='en'?'Backup is from version '+fromVer+_mf+' (current: v'+APP_VERSION+').\nData will be migrated automatically.\n\n'+_here+'Continue?':'Backup-ul este din versiunea '+fromVer+_mf+' (actuala: v'+APP_VERSION+').\nDatele vor fi migrate automat.\n\n'+_here+'Continua?'))return;
    }
    // Aplica migrarile de campuri
    d=migrateBackupData(d);
    // Support old format keys (ia→iaam, etc.)
    const oldMap={ia:'iaam',au:'autocontrol',de:'deseuri',bi:'biocide',pp:'pps',docs:'documents',terms:'deadlines'};
    for(const[key,store] of Object.entries(oldMap)){if(d[key]&&!d[store]){d[store]=d[key];delete d[key]}}
    if(_mig&&!await syncUnlink(CFG.lang==='en'))return;
    // 1.3: numele spitalului ramane cel de aici doar daca e completat; la un backup CPIAAM vine din backup (aici poate fi unul scris de proba). Numele intreg si cel scurt vin din acelasi loc
    if(d.config){const cfg=_extractCfg(d.config);if(cfg){var savedId={current_user:CFG.current_user,author_name:CFG.author_name};var _idSrc=CFG.hospital_name&&!(_mig&&cfg.hospital_name)?CFG:cfg;['hospital_name','hospital_short'].forEach(function(k){savedId[k]=_idSrc[k]||''});if(_mig)savedId.sync_file_name='';Object.assign(CFG,cfg);Object.assign(CFG,savedId);if(!cfg._cfg_ts)delete CFG._cfg_ts}await saveCfg(true)}   // 0.29 (1) restaurarea nu pune marcaje noi pe configurare; marcile sunt cele din backup sau niciuna (altfel marcile vechi ale acestui calculator ar sta langa valorile restaurate)
    // Import all stores by name.
    // v13.62 - pt(...,true): restaurarea NU trebuie sa reScrie _modifiedAt/_modifiedBy. Inainte
    // fiecare inregistrare restaurata primea ora importului, deci parea cea mai recenta versiune.
    // Efect intr-un spital cu doua calculatoare pe acelasi fisier de sync: cine restaura un
    // backup vechi suprascria tacut, la primul merge, tot ce lucrase colega intre timp.
    // Restaurarea partiala se raporteaza — un store golit de cl() si nescris de pt() nu mai
    // trece neobservat printre celelalte 19.
    var impFail=[];
    for(const s of ST)if(d[s]&&Array.isArray(d[s])){
      try{await cl(s);for(const i of d[s])await pt(s,i,true)}
      catch(errStore){impFail.push(s+' ('+(errStore&&errStore.message?errStore.message:errStore)+')')}
    }
    if(impFail.length)alert((CFG.lang==='en'?'Some stores could not be restored:\n':'Unele categorii nu au putut fi restaurate:\n')+impFail.join('\n'));
    // Write imported attachments to disk if directory available
    if(_attDirHandle){
      for(const rec of (d.biocide||[])){
        if(!rec.attachments)continue;
        let bioChanged=false;
        for(const key of Object.keys(rec.attachments)){
          const val=rec.attachments[key];
          const items=Array.isArray(val)?val:[val];
          for(const att of items){
            if(att&&att.data&&!att.on_disk){
              try{const resp=await fetch(att.data);const blob=await resp.blob();
                const ext=att.name?.split('.').pop()||'bin';
                const fname='bio_'+JSON.stringify(rec.id)+'_'+key+'_'+Math.random().toString(36).slice(2,6)+'.'+ext;
                await attWriteFile('biocide',fname,blob);
                att.filename=fname;att.on_disk=true;delete att.data;bioChanged=true;
              }catch(err){console.warn('Import: cannot write bio att to disk:',err)}
            }
          }
        }
        // 0.27 (0) - mutarea atasamentului pe disc nu e o editare: marca de timp si marcajul de stergere raman cele din backup
        if(bioChanged)await pt('biocide',rec,true);
      }
      for(const rec of (d.documents||[])){
        if(rec.file_data&&!(rec.file_meta&&rec.file_meta.on_disk)){
          try{const resp=await fetch(rec.file_data);const blob=await resp.blob();
            const ext=rec.file_name?.split('.').pop()||'bin';
            const fname='doc_'+JSON.stringify(rec.id)+'.'+ext;
            await attWriteFile('documents',fname,blob);
            rec.file_meta={filename:fname,size:blob.size,type:blob.type,on_disk:true};
            delete rec.file_data;await pt('documents',rec,true);   // 0.27 (0) - la fel
          }catch(err){console.warn('Import: cannot write doc att to disk:',err)}
        }
      }
    }
    localStorage.setItem(LSP+'last_version',APP_VERSION);
    // 1.0 G0-d (N1, N3): bara pe cel mai recent an cu date; marcajul demo pus sau scos dupa fisier
    var _im=importMarks(d);importYearTake();if(_im.year){A.year=_im.year;var _ys=document.getElementById('ys');if(_ys)_ys.value=A.year}
    alert(_Mf('Import finalizat din v{v}! ({n} module importate)',{v:fromVer,n:ST.filter(s=>d[s]&&d[s].length).length})+(_keyIn?'\n\n'+aiKeyIgnoredNote(CFG.lang==='en'):''));
    await loadCfg();demoBandRefresh();if(_mig)updateSyncIndicator();render();if(_mig)migGuideAfterImport()}catch(e){errAlert(e,'Importul nu a reusit. Datele existente nu au fost modificate.','The import failed. Existing data was left unchanged.')}finally{if(_rel)_rel()}};
  if(file)return run(file);
  inp.onchange=e=>run(e.target.files[0]);inp.click()}

// ═══ 1.0 D1 (planul §14, completarea 2b a lui Fable) - inregistrarile de consum cu calea IV la cele trei coduri al caror DDD scade ═══
// Ampicilina (J01CA01) 2 -> 6 g, amoxicilina (J01CA04) 1,5 -> 3 g, claritromicina (J01FA09) 0,5 -> 1 g la calea parenterala. O cale „IV” pusa automat de
// un import fara coloana de cale (pana la 1.0) nu lasa nicio urma, deci nu se poate deosebi de una reala: mesajul de actualizare spune o data cate sunt si
// cere verificarea lor; nimic nu se schimba automat. Pura (dddIvCount) + citirea din baza (dddIvCheck).
var DDD_IV_CHECK=['J01CA01','J01CA04','J01FA09'];
// 1.0 D6 (c): si inregistrarile de amfotericina B fara forma (`amfo`): de la 1.0 (D4) DDD-ul lor nu se mai calculeaza
function dddIvCount(recs){var st={n:0,perCod:{},amfo:0};(recs||[]).forEach(function(r){if(!r||r._deleted)return;var a=atcCanon(r.atc,r.atb_name);
  if(a==='J02AA01'&&!(r.formulation==='conv'||r.formulation==='lipid')){st.amfo++;return}
  if(DDD_IV_CHECK.indexOf(a)<0||atbRouteKind(r.route)!=='P')return;st.n++;st.perCod[a]=(st.perCod[a]||0)+1});return st}
// 1.0 D6 (c): randul mesajului de actualizare pentru amfotericina B fara forma; '' la 0
function dddAmfoNote(st,isEN){var n=st&&st.amfo;if(!(n>0))return '';var u=n===1;
  return isEN?(u?'1 amphotericin B consumption record':n+' amphotericin B consumption records')+' without the formulation: from 1.0 the DDD of amphotericin B depends on the formulation (WHO: 35 mg conventional, 210 mg lipid formulations), so '+(u?'its':'their')+' DDD is no longer calculated until you edit '+(u?'it':'them')+' and choose the formulation.'
    :(u?'1 inregistrare':roNum(n,'inregistrari'))+' de consum de amfotericina B fara forma: de la 1.0 DDD-ul amfotericinei B depinde de forma (OMS: 35 mg conventionala, 210 mg formele lipidice), deci DDD-ul '+(u?'ei':'lor')+' nu se mai calculeaza pana nu '+(u?'o editati':'le editati')+' si alegeti forma.'}
async function dddIvCheck(){return dddIvCount(await ga('atb_consum'))}
function dddIvNote(st,isEN){if(!st||!st.n)return '';
  var l=DDD_IV_CHECK.filter(function(a){return st.perCod[a]}).map(function(a){var it=_atbItem(a);return String(atbLabel(a)).toLowerCase()+': '+st.perCod[a]+' ('+fnr(it.ddd,3)+' → '+fnr(it.dddRoute.P,3)+' g)'}).join(', ');
  return isEN?st.n+' consumption '+(st.n===1?'record':'records')+' with the IV route for '+l+': from 1.0 their DDD is the WHO parenteral one, so it is lower than before. Please check the route of these records (an IV route set by an import without a route column may be wrong).'
    :(st.n===1?'1 inregistrare':roNum(st.n,'inregistrari'))+' de consum cu calea IV la '+l+': de la 1.0 DDD-ul lor e cel parenteral al OMS, deci mai mic decat inainte. Verificati calea acestor inregistrari (o cale IV pusa de un import fara coloana de cale poate fi gresita).'}
