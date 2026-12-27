// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Sync — File System Access API
// ═════════════════════════════════════════════════════════════

// Toolbar quick-save and backup buttons
async function toolbarSave(){
  if(_fileHandle){await syncWrite();showToast(CFG.lang==='en'?'Data saved to file':'Date salvate in fisier')}
  else{showToast(CFG.lang==='en'?'Not connected to a file. Go to Settings to connect.':'Nu esti conectat la fisier. Mergi la Configurare.')}
}
async function toolbarBackup(){await expAll()}

// Persist FileSystemFileHandle in IndexedDB (survives refresh/close)
function _fhDB(){return new Promise((ok,no)=>{const r=indexedDB.open(COUNTRY.app.fileHandleDbName,1);r.onupgradeneeded=e=>e.target.result.createObjectStore('handles');r.onsuccess=()=>{if(typeof _dbCloseOnDelete==='function')_dbCloseOnDelete(r.result);ok(r.result)};r.onerror=()=>no(r.error)})}   // 0.27 (4): se inchide la stergere
// 1.0 G0-f (F1) - uita fisierul legat (cand in locul lui se incarca un fisier demo, care nu se leaga)
async function forgetFileHandle(){try{const db=await _fhDB();const tx=_txClose(db,db.transaction('handles','readwrite'));tx.objectStore('handles').delete('syncFile');await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=no})}catch(e){console.warn('forgetFileHandle:',e)}}
async function saveFileHandle(fh){try{const db=await _fhDB();const tx=_txClose(db,db.transaction('handles','readwrite'));tx.objectStore('handles').put(fh,'syncFile');await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=no})}catch(e){console.warn('saveFileHandle:',e)}}
async function loadFileHandle(){try{const db=await _fhDB();return new Promise((ok,no)=>{const tx=_txClose(db,db.transaction('handles','readonly'));const r=tx.objectStore('handles').get('syncFile');r.onsuccess=()=>ok(r.result||null);r.onerror=()=>ok(null)})}catch(e){return null}}
async function restoreFileHandle(){
  const _g=_syncGen,fh=await loadFileHandle();if(!fh)return;
  // 1.3: numele aratat e al fisierului tinut minte (la el duce clicul); pana la 1.2 un backup al aplicatiei vechi, incarcat aici, il inlocuia cu numele fisierului lui
  if(fh.name&&CFG.sync_file_name&&CFG.sync_file_name!==fh.name){CFG.sync_file_name=fh.name;try{await saveCfg(true,true)}catch(e){}}
  try{
    const perm=await fh.queryPermission({mode:'readwrite'});
    if(_g!==_syncGen)return;   // 1.3: deconectat intre timp (syncUnlink)
    if(perm==='granted'){_fileHandle=fh;updateSyncIndicator();return}
    // requestPermission needs user gesture — try it, but if it fails
    // the yellow pill + click handler (syncReconnect) will handle it
    try{
      const req=await fh.requestPermission({mode:'readwrite'});
      if(_g!==_syncGen)return;
      if(req==='granted'){_fileHandle=fh;updateSyncIndicator();return}
    }catch(e2){if(_g!==_syncGen)return}
    // Still not granted — save filename for yellow pill display
    if(!CFG.sync_file_name&&fh.name){CFG.sync_file_name=fh.name;await saveCfg()}
    updateSyncIndicator();
  }catch(e){console.warn('restoreFileHandle:',e)}
}
// ── Attachments directory handle (File System Access API) ──
var _attDirHandle=null;
async function saveAttDirHandle(h){try{const db=await _fhDB();const tx=_txClose(db,db.transaction('handles','readwrite'));tx.objectStore('handles').put(h,'attDir');await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=no})}catch(e){console.warn('saveAttDirHandle:',e)}}
async function loadAttDirHandle(){try{const db=await _fhDB();return new Promise((ok,no)=>{const tx=_txClose(db,db.transaction('handles','readonly'));const r=tx.objectStore('handles').get('attDir');r.onsuccess=()=>ok(r.result||null);r.onerror=()=>ok(null)})}catch(e){return null}}
// 1.3 - fisierul de sincronizare propriu, ca nume: cel legat, altfel cel tinut minte (asteapta permisiunea browserului), altfel numele din configurare,
// daca nu e al unui fisier CPIAAM venit cu un backup. '' = calculatorul nu are inca unul.
async function syncOwnFileName(){
  if(_fileHandle)return _fileHandle.name||CFG.sync_file_name||'';
  var n=CFG.sync_file_name||'';if(!n)return '';
  var st=null;try{st=await loadFileHandle()}catch(e){}
  if(st&&st.name)return st.name;
  return typeof MIG_FROM!=='undefined'&&n.toLowerCase().indexOf(MIG_FROM.storagePrefix)===0?'':n;
}
async function restoreAttDirHandle(){
  const h=await loadAttDirHandle();if(!h)return;
  try{const perm=await h.queryPermission({mode:'readwrite'});
    if(perm==='granted'){_attDirHandle=h;CFG.att_dir_name=h.name;return}
    const req=await h.requestPermission({mode:'readwrite'});
    if(req==='granted'){_attDirHandle=h;CFG.att_dir_name=h.name}
  }catch(e){console.warn('restoreAttDirHandle:',e)}
}
function showAttReconnectBanner(){
  if(sessionStorage.getItem(LSP+'att_banner_dismissed'))return;
  const existing=document.getElementById('att-reconnect-banner');if(existing)return;
  const banner=document.createElement('div');banner.id='att-reconnect-banner';
  /* D5a: regula #att-reconnect-banner din styles.css */
  banner.innerHTML=CFG.lang==='en'?ico('paperclip')+'Reconnect the attachments folder: <strong>'+esc(CFG.att_dir_name||'')+'</strong> <button onclick="pickAttDir().then(()=>{sessionStorage.setItem(LSP+\'att_banner_dismissed\',\'1\');var b=document.getElementById(\'att-reconnect-banner\');if(b)b.remove()})" class="atb-btn">Reconnect</button><button onclick="sessionStorage.setItem(LSP+\'att_banner_dismissed\',\'1\');this.parentElement.remove()" class="atb-x">&times;</button>':ico('paperclip')+'Reconecteaza folderul de atasamente: <strong>'+esc(CFG.att_dir_name||'')+'</strong> <button onclick="pickAttDir().then(()=>{sessionStorage.setItem(LSP+\'att_banner_dismissed\',\'1\');var b=document.getElementById(\'att-reconnect-banner\');if(b)b.remove()})" class="atb-btn">Reconecteaza</button><button onclick="sessionStorage.setItem(LSP+\'att_banner_dismissed\',\'1\');this.parentElement.remove()" class="atb-x">&times;</button>';
  document.body.prepend(banner);
}
async function pickAttDir(){
  if(!window.showDirectoryPicker){alert(_M('Browserul nu suporta File System Access API. Foloseste Chrome/Edge.'));return}
  try{_attDirHandle=await window.showDirectoryPicker({mode:'readwrite'});
    CFG.att_dir_name=_attDirHandle.name;await saveCfg();
    await saveAttDirHandle(_attDirHandle);
    alert(_Mf('Folder atasamente selectat: {n}',{n:_attDirHandle.name}));render();
  }catch(e){if(e.name!=='AbortError')errAlert(e,'Nu am putut deschide fisierul de sincronizare.','Could not open the sync file.')}
}
// ── File I/O helpers for attachments on disk ──
async function attWriteFile(subdir,filename,blob){
  if(!_attDirHandle)throw new Error('No attachment directory');
  const dir=await _attDirHandle.getDirectoryHandle(subdir,{create:true});
  const fh=await dir.getFileHandle(filename,{create:true});
  const wr=await fh.createWritable();await wr.write(blob);await wr.close();
  return {subdir,filename,size:blob.size,type:blob.type}
}
async function attReadFile(subdir,filename){
  if(!_attDirHandle)throw new Error('No attachment directory');
  const dir=await _attDirHandle.getDirectoryHandle(subdir);
  const fh=await dir.getFileHandle(filename);
  return await fh.getFile()
}
async function attDeleteFile(subdir,filename){
  if(!_attDirHandle)return;
  try{const dir=await _attDirHandle.getDirectoryHandle(subdir);
    await dir.removeEntry(filename)}catch(e){console.warn('attDeleteFile:',e)}
}
async function migrateAttachmentsToDisk(){
  if(!_attDirHandle){alert(_M('Selecteaza mai intai folderul de atasamente din Configurare.'));return}
  if(!confirm(CFG.lang==='en'?'Migration will move attachments from database to disk. Continue?':'Migrarea va muta atasamentele din baza de date pe disc. Continua?'))return;
  let count=0,errors=0;
  const bios=await ga('biocide');
  for(const rec of bios){
    if(!rec.attachments)continue;
    let changed=false;
    for(const key of Object.keys(rec.attachments)){
      const att=rec.attachments[key];
      if(att.data&&!att.on_disk){
        try{const resp=await fetch(att.data);const blob=await resp.blob();
          const ext=att.name?.split('.').pop()||'bin';
          const fname='bio_'+JSON.stringify(rec.id)+'_'+key+'.'+ext;
          await attWriteFile('biocide',fname,blob);
          att.filename=fname;att.on_disk=true;delete att.data;changed=true;count++;
        }catch(e){errors++;console.warn('Migrate bio:',e)}
      }
    }
    if(changed)await pt('biocide',rec,true);   // 0.27 (0) - migrare, nu editare: fara marca de timp noua
  }
  const docs=await ga('documents');
  for(const rec of docs){
    if(rec.file_data&&!(rec.file_meta&&rec.file_meta.on_disk)){
      try{const resp=await fetch(rec.file_data);const blob=await resp.blob();
        const ext=rec.file_name?.split('.').pop()||'bin';
        const fname='doc_'+JSON.stringify(rec.id)+'.'+ext;
        await attWriteFile('documents',fname,blob);
        rec.file_meta={filename:fname,size:blob.size,type:blob.type,on_disk:true};
        delete rec.file_data;await pt('documents',rec,true);count++;   // 0.27 (0) - la fel
      }catch(e){errors++;console.warn('Migrate doc:',e)}
    }
  }
  alert(_Mf('{c} atasamente migrate pe disc.',{c:count})+(errors?' '+_Mf('{e} erori.',{e:errors}):''));render();
}
async function countBase64Attachments(){
  let count=0;
  const bios=await ga('biocide');
  for(const rec of bios){if(!rec.attachments)continue;for(const key of Object.keys(rec.attachments)){if(rec.attachments[key].data&&!rec.attachments[key].on_disk)count++}}
  const docs=await ga('documents');
  for(const rec of docs){if(rec.file_data&&!(rec.file_meta&&rec.file_meta.on_disk))count++}
  return count;
}

var _fileHandle=null;
var _lastSyncRead=0,_lastSyncSize=0,_syncPollTimer=null;
// 1.3 - fisierul la care se refera referinta. Un fisier NOU, ales dupa altul in aceeasi sesiune, parea „schimbat din afara” fata de referinta celui
// vechi: aplicatia incerca sa-l imbine, JSON.parse pe gol esua, scrierea se anula, iar fisierul ramanea gol cu indicatorul verde.
var _lastSyncFH=null;
async function _syncSameFile(a,b){if(a===b)return true;if(!a||!b)return false;try{return await a.isSameEntry(b)}catch(e){return false}}
async function _syncPoll(){
  if(!_fileHandle)return;
  // Skip merge if user is editing (modal open)
  // v13.94 (G-17) - garda veche era mereu adevarata dupa PRIMUL dialog din sesiune (`#mdc` nu se
  // goleste la closeM, iar vizibilitatea modalului e prin clasa `.sh`, nu prin style): poll-ul
  // nu mai rula niciodata si modificarile colegei apareau doar la reincarcare.
  var _movEl=document.getElementById('mov');if(_movEl&&_movEl.classList.contains('sh'))return;
  // 0.29 (4) - o scriere in curs isi face singura verificarea si recitirea; sondajul nu o dubleaza
  if(_syncWriteP)return;
  try{
    var file=await _fileHandle.getFile();var modified=file.lastModified;var fsize=file.size;
    // 0.29 (4) - fara referinta (nicio citire sau scriere inca) fisierul se IMBINA, nu se adopta: altfel ce a scris altcineva pana atunci
    // ramanea necitit pana la urmatoarea schimbare (merge-ul e idempotent, deci o imbinare in plus nu strica nimic)
    if(modified===_lastSyncRead&&fsize===_lastSyncSize)return;
    // File changed, merging. Referinta o pune DOAR importul reusit (la sfarsitul lui _importFromHandle): pana la verificarea 0.29 sondajul o
    // muta pe fisier inainte de import, deci un merge esuat (JSON adus pe jumatate de OneDrive / Drive) lasa o referinta fara merge, iar
    // scrierea urmatoare vedea fisierul „neschimbat” si il suprascria cu baza locala (sync2 nobase).
    flashSyncIndicator();
    await _importFromHandle(_fileHandle,true);
  }catch(e){console.warn('[CPIAAM Sync] Poll failed:',e.message)}
}
function startSyncPoll(){
  stopSyncPoll();if(!_fileHandle)return;
  var interval=((CFG.sync_poll_interval||30))*1000;
  if(interval===0)return;
  // 0.29 (4) - referinta ramane cea de la ultima citire sau scriere a fisierului. Pana la 0.28 era mutata pe fisierul de acum, fara merge:
  // ce scrisese altcineva cat sondajul era oprit (schimbarea intervalului, reconectarea) ramanea necitit (sync2 pollstart).
  _syncPollTimer=setInterval(_syncPoll,interval);
  setTimeout(_syncPoll,5000);
}
function stopSyncPoll(){if(_syncPollTimer){clearInterval(_syncPollTimer);_syncPollTimer=null}}
function flashSyncIndicator(){
  var el=document.getElementById('sync-indicator');if(!el)return;
  el.style.transition='box-shadow 0.3s';
  el.style.boxShadow='0 0 8px var(--c-info)';
  setTimeout(function(){el.style.boxShadow='none'},2000);
}
function updateSyncIndicator(){
  const el=document.getElementById('sync-indicator');if(!el)return;
  const txt=document.getElementById('sync-text');if(!txt)return;
  el.className='sync-pill';
  if(!_fileHandle){
    if(CFG.sync_file_name){
      el.classList.add('sync-yellow');
      txt.textContent=(CFG.lang==='en'?'Click to reconnect: ':'Click pentru reconectare: ')+CFG.sync_file_name;
    } else {
      el.classList.add('sync-red');
      txt.textContent=CFG.lang==='en'?'Not synced':'Nesincronizat';
    }
  } else {
    el.classList.add('sync-green');
    txt.textContent=(CFG.lang==='en'?'Synced: ':'Sincronizat: ')+_fileHandle.name;
  }
  el.style.cssText='';
  var slc=document.getElementById('sync-log-count');
  if(slc){var cnt=(CFG.sync_log||[]).length;slc.textContent=CFG.lang==='en'?(cnt?cnt+' syncs recorded':'No sync yet'):(cnt?cnt+' sincronizari inregistrate':'Nicio sincronizare inca')}
}
function syncIndicatorClick(){
  if(!_fileHandle&&CFG.sync_file_name){syncReconnect();return}
  syncPickFile();
}
function toggleSyncMenu(){const m=document.getElementById('sync-menu');if(!m)return;m.classList.toggle('sh')}
function closeSyncMenu(){const m=document.getElementById('sync-menu');if(m)m.classList.remove('sh')}
document.addEventListener('click',function(e){if(!e.target.closest('#sync-indicator')&&!e.target.closest('#sync-menu'))closeSyncMenu()});
// Auto-reconnect on first user interaction (needs user gesture for permission)
var _autoReconnectDone=false;
document.addEventListener('click',async function(){
  if(_autoReconnectDone||_fileHandle||!CFG.sync_file_name)return;
  _autoReconnectDone=true;
  const _g=_syncGen,stored=await loadFileHandle();if(!stored)return;
  try{const perm=await stored.requestPermission({mode:'readwrite'});
    if(perm==='granted'&&_g===_syncGen){_fileHandle=stored;await _syncAfterReconnect();showToast((CFG.lang==='en'?'Automatically reconnected to ':'Reconectat automat la ')+stored.name)}
  }catch(e){}
},{once:false});
function disconnectSync(){stopSyncPoll();_fileHandle=null;CFG.sync_file_name='';saveCfg();updateSyncIndicator();render()}
async function syncReconnect(){
  if(!window.showOpenFilePicker){alert(_M('Browserul nu suporta File System Access API.'));return}
  // First try restoring the stored handle
  const _g=_syncGen,stored=await loadFileHandle();
  if(stored){
    try{const perm=await stored.requestPermission({mode:'readwrite'});
      if(_g!==_syncGen)return;   // 1.3: deconectat cat timp browserul cerea permisiunea
      if(perm==='granted'){_fileHandle=stored;await saveFileHandle(stored);
        await _syncAfterReconnect();return}
    }catch(e){console.warn('Handle permission failed:',e)}
  }
  // If handle restore failed, let user pick the existing file
  const _srOpts={types:[{description:'JSON',accept:{'application/json':['.json']}}]};
  if(stored)_srOpts.startIn=stored;
  try{const[fh]=await window.showOpenFilePicker(_srOpts);
    if(await _syncPickRefused(fh))return;   // G0
    _fileHandle=fh;CFG.sync_file_name=fh.name;await saveCfg();
    await saveFileHandle(fh);
    await _syncAfterReconnect();
  }catch(e){if(e.name!=='AbortError')errAlert(e,'Nu am putut deschide fisierul de sincronizare.','Could not open the sync file.')}
}
async function _syncAfterReconnect(){
  var localData=await ga('iaam');var localAuto=await ga('autocontrol');
  var hasLocalData=localData.length>0||localAuto.length>0;
  if(hasLocalData){
    // v12.56 DATA PROTECTION: only write back if merge succeeded. Previously, a silent
    // merge failure (JSON parse error from half-downloaded GDrive file, permission glitch)
    // would still trigger syncWrite, overwriting cloud data with our stale local DB.
    var _mergeOk=false;
    try{
      await _importFromHandle(_fileHandle,true);
      _mergeOk=true;
    }catch(e){
      console.warn('Merge read failed:',e);
      if(_syncRefused(e)){render();return}   // G0 - legatura scoasa, mesajul spus
      var _mrIsEN=CFG.lang==='en';
      showToast(_mrIsEN?'Merge failed — not writing to protect remote data':'Citirea fisierului a esuat — nu scriu in fisier pentru a proteja datele de pe cloud');
    }
    if(_mergeOk){
      await syncWrite();
    }
    updateSyncIndicator();
  } else {
    // DB gol — import simplu (prima deschidere pe acest calculator)
    try{await _importFromHandle(_fileHandle,true)}catch(e){
      console.warn('Import from sync file failed:',e);
      updateSyncIndicator();
      if(_syncRefused(e)){render();return}   // G0
    }
  }
  startSyncPoll();
  render();
}
async function syncPickFile(){
  if(!window.showSaveFilePicker){alert(_M('Browserul tau nu suporta File System Access API. Foloseste Chrome sau Edge.'));return}
  try{var _sfName=COUNTRY.app.filePrefix+'_'+(CFG.hospital_name||CFG.hospital_short||'data').replace(/[^a-zA-Z0-9\u00C0-\u024F]/g,'_').replace(/_+/g,'_').substring(0,40)+'.json';
  const _spOpts={suggestedName:_sfName,types:[{description:'JSON',accept:{'application/json':['.json']}}]};
    const _spSh=await loadFileHandle().catch(()=>null);if(_spSh)_spOpts.startIn=_spSh;
    var _prevFH=_fileHandle,_prevName=CFG.sync_file_name;   // v13.94 (G-48) ca sa putem reveni la Anuleaza
    // 1.3 - inapoi la starea dinainte: si fisierul tinut minte care asteapta permisiunea (_spSh). Pana la 1.2, Anuleaza pe un calculator nelegat lasa
    // tinut minte fisierul abia ales, iar la pornirea urmatoare aplicatia se lega la el si scria in el.
    var _back=async function(){_fileHandle=_prevFH||null;CFG.sync_file_name=_prevName||'';await saveCfg();var h=_prevFH||_spSh;if(h)await saveFileHandle(h);else await forgetFileHandle();updateSyncIndicator()};
    _fileHandle=await window.showSaveFilePicker(_spOpts);
    CFG.sync_file_name=_fileHandle.name;await saveCfg();
    await saveFileHandle(_fileHandle);
    // Check if file already has data — warn before overwrite
    try{
      var existingFile=await _fileHandle.getFile();
      if(existingFile.size>50){
        var existingText=await existingFile.text();
        var existingData=JSON.parse(existingText);
        // G0 - peste fisierul altei aplicatii nu se scrie (pana aici „Suprascrii? OK” il suprascria, iar calculatoarele ei luau datele de aici)
        var _ownP=syncFileOwner(existingData);
        if(_ownP==='other'||_ownP==='newer'){
          var _refT=syncRefuseText(existingData,_fileHandle.name,_ownP,CFG.lang==='en',false);
          await _back();
          syncRefuseShow(_refT,CFG.lang==='en');return;
        }
        var hasData=existingData&&(existingData.iaam||existingData.autocontrol||existingData.documents);
        if(hasData){
          var isEN=CFG.lang==='en';
          if(!confirm(isEN?'This file already contains data! Overwrite with your local data?\n\nCancel = abort, OK = overwrite':'Fisierul contine deja date! Suprascrii cu datele tale locale?\n\nAnuleaza = renunta, OK = suprascrie')){
            // v13.94 (G-48) - Anuleaza la avertisment inseamna „raman pe fisierul vechi", nu deconectare.
            await _back();return;
          }
        }
      }
    }catch(e){/* file empty or not JSON — proceed with write */}
    await syncWrite();updateSyncIndicator();startSyncPoll();render();
    setTimeout(()=>showFileLocationModal(),300);
  }catch(e){if(e.name!=='AbortError')errAlert(e,'Nu am putut deschide fisierul de sincronizare.','Could not open the sync file.')}}
function showFileLocationModal(){
  const isEN=CFG.lang==='en';
  const cur=CFG.file_location||'';
  const body='<p class="syn-fs13-mb14">'+T('sync_unde_fisier')+'</p>'+
    '<div class="syn-dflex-flexcolumn-g10">'+
    '<label class="syn-dflex-aicenter-g8-curpointer-p10_12"><input type="radio" name="floc" value="local"'+(cur==='local'?' checked':'')+' class="syn-acneutral"> '+T('sync_doar_pc')+'</label>'+
    '<label class="syn-dflex-aicenter-g8-curpointer-p10_12"><input type="radio" name="floc" value="cloud"'+(cur==='cloud'?' checked':'')+' class="syn-acneutral"> '+T('sync_cloud')+'</label>'+
    '<label class="syn-dflex-aicenter-g8-curpointer-p10_12"><input type="radio" name="floc" value="unknown"'+(cur==='unknown'?' checked':'')+' class="syn-acneutral"> '+T('sync_nu_stiu')+'</label>'+
    '</div>'+
    '<p class="syn-fs11-ctxtL-mt10">'+T('sync_nota_cloud')+'</p>';
  openM(T('sync_locatie_fisier'),body,
    '<button class="btn bp" onclick="saveFileLocation()">OK</button>');
}
async function saveFileLocation(){
  const sel=document.querySelector('input[name=floc]:checked');
  if(sel){CFG.file_location=sel.value;await saveCfg();updateSyncIndicator()}
  closeM()}
async function saveFileLocationCfg(v){
  CFG.file_location=v;await saveCfg();updateSyncIndicator();render()}
var _syncWriting=false;
// v12.54: throttle flag — prevents toast spam if error persists (syncWrite fires every 2s
// after any edit via _syncDebounce). Reset on successful write so a future error shows again.
var _syncWriteErrorShown=false;
// v13.94 (G-40) - dupa un merge din poll, render() reconstruieste pagina si sterge ce nu a fost inca
// salvat: formularele inline de audit (antet, observatii) sau celula in care se scrie in Deseuri /
// Statistici. Cand userul e in mijlocul unei editari, merge-ul se face, dar redesenarea asteapta
// urmatorul poll.
function _userIsEditing(){
  var ae=document.activeElement;var pc=document.getElementById('pc');
  if(ae&&pc&&pc.contains(ae)&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return true;
  if(typeof _auditView!=='undefined'&&_auditView&&_auditView!=='list')return true;
  return false;
}
// 0.29 (4) - o singura scriere odata (single-flight): un apel venit cat o scriere e in curs nu porneste a doua in paralel, ci cere inca o
// rulare dupa ea si primeste aceeasi promisiune (se rezolva cand si datele lui sunt in fisier). Pana la 0.28 debounce-ul, importul dinaintea
// scrierii, sondajul si apelurile directe se puteau suprapune.
var _syncWriteP=null,_syncWriteAgain=false;
function syncWrite(){
  if(!_fileHandle)return Promise.resolve();
  if(_syncWriteP){_syncWriteAgain=true;return _syncWriteP}
  _syncWriting=true;
  _syncWriteP=(async function(){
    try{do{_syncWriteAgain=false;await _syncWriteOnce(false)}while(_syncWriteAgain&&_fileHandle)}
    finally{_syncWriteP=null;_syncWriting=false}
  })();
  return _syncWriteP;
}
// Marcajul scrierii: prima cheie din fisier, ca sa fie recitit din primii octeti. Versiunile vechi nu-l citesc (iau doar store-urile,
// `config` si `exported`).
function _syncWriteId(){return 'w'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
// ═══ G0 (13.12.2026) - IDENTITATEA FISIERULUI DE SINCRONIZARE ═══
// Pana la 1.1 fisierul nu spunea ce aplicatie l-a scris, iar formatul e acelasi cu al lui CPIAAM Management (forkul): IPC Manager se lega la un
// fisier CPIAAM fara nicio intrebare, ii lua toate inregistrarile si ii scria toate inregistrarile spitalului (masurat in sync2 `foreign`, pe demo
// 3 269 intr-o singura citire), iar calculatoarele CPIAAM le luau la randul lor. Decizia userului (13.12.2026): un fisier scris de alta aplicatie
// se REFUZA — nu se citeste, nu se scrie, legatura se scoate; datele CPIAAM vin prin backup (Securitate si date, sectiunea 10).
// Fiecare fisier scris de aplicatie (sincronizarea, backup-ul manual, backup-ul de la schimbarea fisierului) poarta campul `app`; `version` si
// `exported` (data scrierii) raman, pentru versiunile vechi. `format` creste doar cand se schimba felul in care se scriu datele: o versiune care
// citeste un format mai mic nu-l citeste gresit, ci cere actualizarea.
var SYNC_FILE_FORMAT=1;
function syncFileStamp(){return {id:COUNTRY.app.fileAppId,name:COUNTRY.app.name,version:APP_VERSION,format:SYNC_FILE_FORMAT}}
// Cine a scris fisierul: 'self' (aceasta aplicatie), 'other' (alta aplicatie), 'newer' (aceasta aplicatie, intr-un format mai nou), 'unknown'.
// Un fisier fara camp (scris inainte de G0) se recunoaste dupa `version`: CPIAAM Management e pe 10.x–14.x (aceeasi regula ca migFromVersion),
// IPC Manager pe 0.x–1.x; dupa G0 fiecare fisier al acestei aplicatii are campul, deci o versiune >= 10 fara camp e doar a lui CPIAAM. Fara camp si
// fara versiune (fisiere foarte vechi, fisiere create goale): 'unknown', citit ca pana acum. Limita: un fisier CPIAAM rescris deja de IPC Manager 1.1
// (inainte de G0) spune `version` 1.1 si se citeste ca al nostru.
function syncFileOwner(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return 'unknown';
  var a=d.app;
  if(a&&typeof a==='object'&&!Array.isArray(a)&&a.id!=null&&String(a.id)!==''){
    if(String(a.id)!==COUNTRY.app.fileAppId)return 'other';
    var f=Number(a.format);return (isFinite(f)&&f>SYNC_FILE_FORMAT)?'newer':'self';
  }
  var m=/^\s*(\d+)(?:\.|\s*$)/.exec(d.version==null?'':String(d.version));
  if(!m)return 'unknown';
  return +m[1]>=10?'other':'self';
}
// Aplicatia si versiunea care au scris fisierul, ca text („CPIAAM Management 14.27”, „IPC Manager 1.1”); '' cand nu se stie.
function syncFileWriter(d){
  var o=syncFileOwner(d);if(o==='unknown')return '';
  var a=(d.app&&typeof d.app==='object'&&!Array.isArray(d.app))?d.app:null;
  var nm=a&&a.name?String(a.name):(o==='other'?(typeof MIG_FROM!=='undefined'?MIG_FROM.name:''):COUNTRY.app.name);
  var v=a&&a.version!=null?String(a.version):(d.version!=null?String(d.version):'');
  return (nm+(v?' '+v:'')).trim();
}
// 1.3: fisierul e al lui CPIAAM Management (sincronizare sau backup): dupa incarcarea lui se arata pasii trecerii (showMigGuide, ajutor.js)
function syncFileIsMig(d){return syncFileOwner(d)==='other'&&typeof MIG_FROM!=='undefined'&&syncFileWriter(d).indexOf(MIG_FROM.name)===0}
// Fraza refuzului: ce fisier, cine l-a scris, ce s-a intamplat si ce se face. `dropped` = legatura a fost scoasa (fisierul era cel legat).
function syncRefuseText(d,fileName,own,isEN,dropped){
  var w=syncFileWriter(d),fn=fileName?'„'+fileName+'”':(isEN?'the file':'fisierul');
  if(own==='newer'){
    return isEN?'The synchronisation file '+fn+' was written by '+w+' in a newer format than this version ('+APP_VERSION+') reads. It was not read and nothing was written to it. Update the application; the file is read again after the update'+(dropped?' (click the synchronisation indicator to reconnect).':'.')
      :'Fisierul de sincronizare '+fn+' a fost scris de '+w+' intr-un format mai nou decat citeste aceasta versiune ('+APP_VERSION+'). Nu a fost citit si nu s-a scris nimic in el. Actualizeaza aplicatia; dupa actualizare fisierul se citeste din nou'+(dropped?' (click pe indicatorul de sincronizare pentru reconectare).':'.');
  }
  var mig=typeof MIG_FROM!=='undefined'&&w.indexOf(MIG_FROM.name)===0;
  return (isEN?'The file '+fn+' was written by '+(w||'another application')+', not by '+COUNTRY.app.name+'. The two applications do not use the same synchronisation file: nothing was read from it and nothing was written to it'+(dropped?', and this computer is no longer connected to it':'')+'.'+(mig?' Data from '+MIG_FROM.name+' is brought over with a backup (Security and data, section 10).':' Use a synchronisation file of '+COUNTRY.app.name+'.')
    :'Fisierul '+fn+' a fost scris de '+(w||'alta aplicatie')+', nu de '+COUNTRY.app.name+'. Cele doua aplicatii nu folosesc acelasi fisier de sincronizare: nu s-a citit nimic din el si nu s-a scris nimic in el'+(dropped?', iar acest calculator nu mai e legat la el':'')+'.'+(mig?' Datele din '+MIG_FROM.name+' se aduc prin backup (Securitate si date, sectiunea 10).':' Foloseste un fisier de sincronizare al '+COUNTRY.app.name+'.'));
}
// Legatura cu un fisier refuzat: sondajul se opreste. Fisierul altei aplicatii se uita de tot; cel intr-un format mai nou ramane numit (indicatorul
// galben „Click pentru reconectare”), ca dupa actualizare reconectarea sa fie un click.
async function _syncDropLink(own){
  stopSyncPoll();_fileHandle=null;
  if(own!=='newer'){CFG.sync_file_name='';try{await saveCfg(true,true)}catch(e){}try{if(typeof forgetFileHandle==='function')await forgetFileHandle()}catch(e){}}
  try{updateSyncIndicator()}catch(e){}
}
// ═══ 1.3 - DECONECTAREA INAINTE DE UN BACKUP CPIAAM (impAll) ═══
// Backup-ul inlocuieste datele de aici, deci fisierul de sincronizare propriu primeste intai ultimele editari, apoi legatura se scoate: pana acum
// aplicatia scria backup-ul si in el, peste ce era acolo. Un merge sau o reconectare pornite inainte (un fisier adus incet din cloud) se opresc la
// prima verificare (`_syncGen`), altfel ar aduce inapoi datele inlocuite.
var _syncGen=0,_syncWriteOk=false;
function _syncUnlinkedStop(gen){if(gen===_syncGen)return;var e=new Error('sync link removed');e.code='syncUnlinked';throw e}
// true = deconectat; false = utilizatorul a renuntat (fisierul nu a primit ultimele editari)
async function syncUnlink(isEN){
  stopSyncPoll();_syncGen++;
  if(_fileHandle){
    var nm=_fileHandle.name;_syncWriteOk=false;
    await Promise.race([syncWrite(),new Promise(function(r){setTimeout(r,20000)})]);
    if(!_syncWriteOk&&!confirm(isEN?'The latest edits made here could not be saved in the synchronisation file “'+nm+'”. If you continue, they are lost.\n\nContinue?':'Ultimele editari de aici nu s-au putut salva in fisierul de sincronizare „'+nm+'”. Daca mergi mai departe, se pierd.\n\nContinua?')){startSyncPoll();return false}
  }
  _syncGen++;clearTimeout(_syncTimer);_syncTimer=null;await _syncDropLink('other');return true;
}
// Alta fereastra a aplicatiei are legatura si configurarea ei in memorie si le-ar pune la loc dupa import (gasit la verificarea separata), deci importul
// cere sa fie singura deschisa. Doua blocari ale browserului (Web Locks), care se elibereaza singure la inchidere sau la o cadere: fiecare fereastra tine
// `window` (impartita) cat e deschisa; importul tine `import` (exclusiva), iar o fereastra deschisa in timpul lui asteapta la pornire sa se termine.
function _locksOn(){return typeof navigator!=='undefined'&&!!(navigator.locks&&navigator.locks.request)}
async function windowRegister(){
  if(!_locksOn())return;
  try{await navigator.locks.request(LSP+'import',{mode:'shared'},function(){return new Promise(function(ok){
    navigator.locks.request(LSP+'window',{mode:'shared'},function(){ok();return new Promise(function(){})}).catch(ok)})})}catch(e){}
}
// Functia care elibereaza blocarea; null = mai e o fereastra deschisa. Un browser fara Web Locks: ca pana acum.
function importLock(){
  if(!_locksOn())return Promise.resolve(function(){});
  return new Promise(function(ok){
    navigator.locks.request(LSP+'import',{ifAvailable:true},async function(l){
      if(!l){ok(null);return}
      var n=(await navigator.locks.query()).held.filter(function(x){return x.name===LSP+'window'}).length;
      if(n>1){ok(null);return}
      return new Promise(function(rel){ok(rel)});
    }).catch(function(){ok(function(){})});
  });
}
function importBusyNotice(isEN){
  showGoNotice({title:isEN?'The application is open in another window':'Aplicatia e deschisa si in alta fereastra',
    text:isEN?'Close the other windows and tabs of '+COUNTRY.app.name+' on this computer, then load the backup again. Nothing was changed.':'Inchide celelalte ferestre si file cu '+COUNTRY.app.name+' de pe acest calculator, apoi incarca din nou backup-ul. Nu s-a schimbat nimic.'});
}
// 1.3 (23.12.2026) - refuzul se arata in fereastra aplicatiei, cu drumul in el: butonul deschide pasii trecerii (showMigGuide, ajutor.js), iar bucata
// „Securitate si date, sectiunea 10” din syncRefuseText e legatura. Intr-un alert() al browserului trebuia cautata singur pagina, care nu e in meniu.
function syncRefuseShow(text,isEN){
  var lk=isEN?'Security and data, section 10':'Securitate si date, sectiunea 10',has=text.indexOf(lk)>=0;
  // Cat timp e deschis wizard-ul, pagina si pasii ar sta in spatele lui: butonul incarca backup-ul chiar de acolo
  var wz=document.getElementById('wiz-ov'),inWiz=!!(wz&&wz.style.display==='flex');
  showGoNotice({title:isEN?'This synchronisation file cannot be used here':'Fisierul de sincronizare nu se poate folosi aici',text:text,
    link:has&&!inWiz?{text:lk,fn:function(){_goSecuritate(10)}}:null,
    go:!has?null:inWiz?{label:isEN?'Load a backup':'Incarca un backup',fn:wizSkipImport}:{label:isEN?'Show the steps':'Arata-mi pasii',fn:showMigGuide}});
}
// Mesajul refuzului, o data pe sesiune pentru acelasi fisier si aceeasi cauza (sondajul il intalneste la fiecare citire).
var _syncRefuseShown={};
function _syncRefuseNotice(key,text){if(_syncRefuseShown[key])return;_syncRefuseShown[key]=1;try{syncRefuseShow(text,CFG.lang==='en')}catch(e){}}
// Garda unica, chemata la inceputul lui _importFromHandle (toate caile de citire trec pe acolo): un fisier 'other' sau 'newer' arunca o eroare cu
// code 'syncFileRefused' inainte de orice mapare sau scriere; daca era fisierul legat, legatura se scoate.
async function _syncRefuseCheck(d,fh){
  var own=syncFileOwner(d);if(own!=='other'&&own!=='newer')return;
  var linked=!!(fh&&_fileHandle&&fh===_fileHandle);
  if(linked)await _syncDropLink(own);
  var text=syncRefuseText(d,fh&&fh.name,own,CFG.lang==='en',linked);
  _syncRefuseNotice((fh&&fh.name||'')+'|'+own,text);
  var err=new Error(text);err.code='syncFileRefused';err.owner=own;throw err;
}
// Inainte de a lega un fisier ales de utilizator: refuzul se spune de fiecare data, iar fisierul nu se leaga deloc. true = refuzat.
async function _syncPickRefused(fh){
  var d=null;try{d=JSON.parse(await (await fh.getFile()).text())}catch(e){return false}   // ilizibil: drumul obisnuit spune ce e
  var own=syncFileOwner(d);if(own!=='other'&&own!=='newer')return false;
  syncRefuseShow(syncRefuseText(d,fh.name,own,CFG.lang==='en',false),CFG.lang==='en');
  // 1.3: numele fisierului refuzat, venit in configurare odata cu backup-ul CPIAAM, se uita: indicatorul cerea la nesfarsit reconectarea la el
  // Fisierul tinut minte nu se uita decat daca e chiar cel refuzat: poate fi fisierul propriu al spitalului, care asteapta permisiunea.
  if(own==='other'&&!_fileHandle&&CFG.sync_file_name){
    var st=await loadFileHandle(),same=!st&&CFG.sync_file_name===fh.name;
    if(st)try{same=await fh.isSameEntry(st)}catch(e){}
    if(same)await _syncDropLink(own);
    else{var n=await syncOwnFileName();if(n!==CFG.sync_file_name){CFG.sync_file_name=n;try{await saveCfg(true,true)}catch(e){}updateSyncIndicator()}}
  }
  return true;
}
// Wizard-ul („Am deja date: incarca un backup”): fisierul altei aplicatii se incarca (calea de trecere), dar nu se leaga.
function wizForeignNote(d,isEN){
  var w=syncFileWriter(d)||(isEN?'another application':'alta aplicatie');
  return isEN?'The file was written by '+w+'. Its data was loaded, but it did not become the synchronisation file: the two applications do not use the same file. Create a new synchronisation file from the synchronisation indicator at the top.'
    :'Fisierul a fost scris de '+w+'. Datele lui au fost incarcate, dar fisierul nu a devenit fisier de sincronizare: cele doua aplicatii nu folosesc acelasi fisier. Creeaza un fisier de sincronizare nou din indicatorul de sincronizare de sus.';
}
function _syncRefused(e){return !!(e&&(e.code==='syncFileRefused'||e.code==='syncUnlinked'))}   // 1.3: si legatura scoasa intre timp: nu e o eroare de aratat
async function _syncBuild(id){
  var d={};for(var s of ST){if(s==='config')continue;d[s]=await gaAll(s)}
  return JSON.stringify({_writeId:id,app:syncFileStamp(),version:APP_VERSION,exported:new Date().toISOString(),exportedBy:getCurrentUser(),config:cfgForExport(),...d},null,2);
}
async function _syncWriteOnce(retry){
  var _gen=_syncGen;   // 1.3
  try{
    // 0.29 (4) - continutul se construieste INAINTE de verificare, deci intre verificare si scriere raman doar createWritable / write / close
    // (pana la 0.28: si citirea tuturor store-urilor si serializarea, ~80-100 ms pe demo).
    var id=_syncWriteId(),text=await _syncBuild(id);
    // v12.56 DATA PROTECTION — pre-write consistency check.
    // Before overwriting the file with local DB, verify the file on disk hasn't changed
    // externally since our last known read (e.g. GDrive/OneDrive brought a newer version
    // from the cloud). If it did, merge the new content FIRST so we don't clobber another
    // PC's changes. If we can't even read the file to check, abort the write — it's safer
    // to lose one local write than to overwrite cloud data with stale info.
    try{
      var _preFile=await _fileHandle.getFile();
      if(_lastSyncFH!==_fileHandle&&await _syncSameFile(_lastSyncFH,_fileHandle))_lastSyncFH=_fileHandle;   // acelasi fisier, alt obiect (redeschis, reconectat)
      var _hadBaseline=(_lastSyncRead>0||_lastSyncSize>0)&&_lastSyncFH===_fileHandle;
      var _fileChangedExternally=_hadBaseline&&(_preFile.lastModified>_lastSyncRead||_preFile.size!==_lastSyncSize);
      // Verificarea 0.29 - fara referinta (nicio citire reusita si nicio scriere proprie: merge-ul de la pornire a esuat pe un fisier adus pe
      // jumatate, iar utilizatorul a salvat ceva inainte ca sondajul sa reuseasca) fisierul se IMBINA intai, ca in _syncAfterReconnect
      // (v12.56). Pana aici se scria direct, deci fisierul era suprascris cu baza locala veche. Daca imbinarea esueaza, eroarea ajunge in
      // catch-ul de mai jos: scriere anulata, cu mesajul existent. Un fisier gol (nou creat) se scrie direct.
      if(!_hadBaseline&&(await _preFile.text()).trim()){
        console.info('[CPIAAM Sync] No baseline yet — merging the file before the first write');
        await _importFromHandle(_fileHandle,true,undefined,true);
        text=await _syncBuild(id);
      } else if(_fileChangedExternally){
        console.info('[CPIAAM Sync] Pre-write merge: file changed externally (mod '+_preFile.lastModified+' vs '+_lastSyncRead+', size '+_preFile.size+' vs '+_lastSyncSize+')');
        await _importFromHandle(_fileHandle,true,undefined,true);
        text=await _syncBuild(id);
      }
    }catch(preErr){
      console.warn('[CPIAAM Sync] Pre-write check failed — aborting write to protect data:',preErr);
      if(_syncRefused(preErr))return;   // G0 - refuzul are mesajul lui; nu se scrie
      if(!_syncWriteErrorShown){
        _syncWriteErrorShown=true;
        var _paIsEN=CFG.lang==='en';
        showToast(_paIsEN?'Cannot verify file state — write aborted to protect data':'Nu pot verifica starea fisierului — scriere anulata pentru a proteja datele');
      }
      return;
    }
    _syncUnlinkedStop(_gen);
    var _wfh=_fileHandle,wr=await _wfh.createWritable();
    await wr.write(text);
    await wr.close();
    // 0.29 (4) - recitirea: fisierul trebuie sa fie scrierea noastra. Pana la 0.28 referinta se lua dintr-un getFile() separat, deci o
    // scriere a altui calculator cazuta intre close si getFile era socotita deja citita si nu se mai imbina niciodata (sync2 inject).
    var f=await _wfh.getFile(),head='';try{head=await f.slice(0,200).text()}catch(e){}
    if(head.indexOf('"_writeId": "'+id+'"')>=0){_lastSyncRead=f.lastModified;_lastSyncSize=f.size;_lastSyncFH=_wfh;_syncWriteErrorShown=false;_syncWriteOk=true;return}
    if(!retry){
      console.info('[CPIAAM Sync] File rewritten by another computer right after our write — merging it and writing once more');
      await _importFromHandle(_fileHandle,true,undefined,true);
      return _syncWriteOnce(true);
    }
    // a doua oara tot nu e scrierea noastra: ne oprim; referinta ramane in urma, deci sondajul vede schimbarea si o imbina
    console.warn('[CPIAAM Sync] File rewritten by another computer again after the retry — left to the next poll');
  }catch(e){
    console.warn('Sync write failed:',e);
    if(_syncRefused(e))return;   // G0 - fisierul a fost rescris de alta aplicatie intre scrierea noastra si recitire
    // v12.54: visible toast on first failure. Silent on repeats until a successful write resets the flag.
    if(!_syncWriteErrorShown){
      _syncWriteErrorShown=true;
      var _eIsEN=CFG.lang==='en';
      showToast((_eIsEN?'Could not save to file: ':'Nu s-a putut salva in fisier: ')+(e.message||e.name||(_eIsEN?'unknown error':'eroare necunoscuta')));
    }
  }
}
// v12.50: warn user if they try to close browser while a sync write is pending/in-progress
// This prevents orphan .crswap files from incomplete createWritable→close flows.
window.addEventListener('beforeunload',function(e){
  if(_fileHandle&&(_syncTimer||_syncWriting)){
    e.preventDefault();
    var msg=CFG.lang==='en'?'Data is still saving to file. Close anyway?':'Datele inca se salveaza in fisier. Inchizi oricum?';
    e.returnValue=msg;
    return msg;
  }
});
async function syncReadFile(){
  if(!window.showOpenFilePicker){alert(_M('Browserul tau nu suporta File System Access API. Foloseste Chrome/Edge.'));return}
  try{const _rfOpts={types:[{description:'JSON',accept:{'application/json':['.json']}}]};
    const _rfSh=await loadFileHandle().catch(()=>null);if(_rfSh)_rfOpts.startIn=_rfSh;
    const[fh]=await window.showOpenFilePicker(_rfOpts);
    // v12.51: if user picked the same file already connected, skip confusing dialog — just re-merge
    if(_fileHandle&&fh.isSameEntry){
      try{
        var _sameEntry=await fh.isSameEntry(_fileHandle);
        if(_sameEntry){
          showToast(CFG.lang==='en'?'Re-syncing current file...':'Resincronizez fisierul curent...');
          await _importFromHandle(fh,true);
          return;
        }
      }catch(_e){/* isSameEntry not available — fall through to dialog */}
    }
    // G0 - fisierul altei aplicatii nu se deschide deloc: nici dialogul, nici previzualizarea
    if(await _syncPickRefused(fh))return;
    // If there's local data OR a previously connected file, show smart dialog
    var hasLocalData=false;
    for(var si=0;si<ST.length;si++){if(ST[si]==='config')continue;var lr=await gaAll(ST[si]);if(lr.length>0){hasLocalData=true;break}}
    if(hasLocalData||_fileHandle){
      _pendingFileHandle=fh;
      _showFileActionDialog(fh.name,_fileHandle?_fileHandle.name:(CFG.sync_file_name||(CFG.lang==='en'?'local data':'date locale')));
      return;
    }
    // No local data, not connected — direct import
    // 1.0 G0-f (F1): un fisier demo (`_demo: true`) se incarca, dar nu se leaga ca fisier de sincronizare (ca in wizard, N4)
    var _isDemoF=false;try{_isDemoF=typeof demoMetaOf==='function'&&!!demoMetaOf(JSON.parse(await (await fh.getFile()).text()))}catch(e){}
    if(_isDemoF){await _importFromHandle(fh,true,'replace');updateSyncIndicator();render();return}
    _fileHandle=fh;CFG.sync_file_name=fh.name;await saveCfg();await saveFileHandle(fh);
    await _importFromHandle(fh,true,'replace');updateSyncIndicator();startSyncPoll();render();
  }catch(e){if(e.name!=='AbortError')errAlert(e,'Importul nu a reusit. Datele existente nu au fost modificate.','The import failed. Existing data was left unchanged.')}}
var _pendingFileHandle=null;
function _showFileActionDialog(newName,currentName){
  var isEN=CFG.lang==='en';
  var h='<div class="syn-fs13-lh18">';
  h+='<div class="ib inf syn-mb14"><span>';
  h+=(isEN?'You are currently connected to':'Esti conectat la')+' <strong>'+esc(currentName)+'</strong>. ';
  h+=(isEN?'What do you want to do with':'Ce vrei sa faci cu')+' <strong>'+esc(newName)+'</strong>?</span></div>';
  // Option 1: Preview
  h+='<div class="syn-curpointer-p14-bd2_solid_varbrd-r10" style="border-color:var(--brd)" onclick="_fileActionPreview()" onmouseover="this.style.borderColor=\'var(--c-info)\'" onmouseout="this.style.borderColor=\'var(--brd)\'">';
  h+='<div class="syn-dflex-aicenter-g10"><span class="syn-fs20">'+ico('eye','solo')+'</span><div>';
  h+='<strong class="syn-cinfo">'+(isEN?'View only':'Doar vizualizare')+'</strong><br>';
  h+='<span class="syn-fs11-ctxtL">'+(isEN?'See what the file contains without changing anything. Your connection stays on':'Vezi ce contine fisierul fara sa modifici nimic. Conexiunea ramane la')+' '+esc(currentName)+'.</span>';
  h+='</div></div></div>';
  // Option 2: Merge
  h+='<div class="syn-curpointer-p14-bd2_solid_varbrd-r10" style="border-color:var(--brd)" onclick="_fileActionMerge()" onmouseover="this.style.borderColor=\'var(--c-ok)\'" onmouseout="this.style.borderColor=\'var(--brd)\'">';
  h+='<div class="syn-dflex-aicenter-g10"><span class="syn-fs20">'+ico('refresh-cw','solo')+'</span><div>';
  h+='<strong class="syn-cok">'+(isEN?'Merge data':'Combina datele')+'</strong><br>';
  h+='<span class="syn-fs11-ctxtL">'+(isEN?'Import new records from this file into your database. Your connection stays on':'Importa inregistrarile noi din acest fisier in baza ta. Conexiunea ramane la')+' '+esc(currentName)+'.</span>';
  h+='</div></div></div>';
  // Option 3: Switch
  h+='<div class="syn-curpointer-p14-bd2_solid_varbrd-r10" style="border-color:var(--brd)" onclick="_fileActionSwitch()" onmouseover="this.style.borderColor=\'var(--c-warn)\'" onmouseout="this.style.borderColor=\'var(--brd)\'">';
  h+='<div class="syn-dflex-aicenter-g10"><span class="syn-fs20">'+ico('git-merge','solo')+'</span><div>';
  h+='<strong class="syn-cwarnink">'+(isEN?'Switch file':'Schimba fisierul')+'</strong><br>';
  h+='<span class="syn-fs11-ctxtL">'+(isEN?'Save current data, create backup, disconnect from current file and connect to this one.':'Salveaza datele curente, creeaza backup, deconecteaza de la fisierul actual si conecteaza la acesta.')+' '+esc(currentName)+' '+(isEN?'stays intact on disk.':'ramane intact pe disc.')+'</span>';
  h+='</div></div></div>';
  h+='</div>';
  openM(isEN?'Open file':'Deschide fisier',h,'<button class="btn bo" onclick="_pendingFileHandle=null;closeM();">'+(isEN?'Cancel':'Anuleaza')+'</button>');
}
// ── Option 1: Preview (read-only) ──
async function _fileActionPreview(){
  if(!_pendingFileHandle){closeM();return}
  try{
    var isEN=CFG.lang==='en';
    var file=await _pendingFileHandle.getFile();
    var text=await file.text();
    var d=JSON.parse(text);
    var h='<div class="syn-fs13">';
    h+='<div class="ib inf syn-mb14"><span>';
    h+='<strong>'+esc(_pendingFileHandle.name)+'</strong><br>';
    if(d.exportedBy)h+=(isEN?'Exported by: ':'Exportat de: ')+'<strong>'+esc(d.exportedBy)+'</strong>';
    if(d.exported)h+=' — '+esc(d.exported.slice(0,10)+' '+d.exported.slice(11,16));
    var _wr=syncFileWriter(d);   // G0 - aplicatia care a scris fisierul (fisierele vechi, fara camp: dupa versiune)
    if(_wr)h+='<br>'+(isEN?'Written by: ':'Scris de: ')+esc(_wr);else if(d.version)h+='<br>'+(isEN?'Version: ':'Versiune: ')+esc(String(d.version));
    h+='</span></div>';
    h+='<table class="dt syn-fs12"><thead><tr><th>'+(isEN?'Store':'Modul')+'</th><th class="syn-taright">'+(isEN?'Records':'Inregistrari')+'</th></tr></thead><tbody>';
    var storeNames=isEN?{iaam:'HAI / Investigations',autocontrol:'Quality control',deseuri:'Waste',biocide:'Biocides',pps:'PPS',documents:'Documents',deadlines:'Deadlines/Reporting',events:'Events',audits:'Audits',trainings:'Training',atp:'ATP samples',uvcheck:'UV testing',atb_consum:'Antibiotic consumption',objectives:'Objectives',outbreaks:'Outbreaks'}:{iaam:'IAAM / Anchete',autocontrol:'Autocontrol',deseuri:'Deseuri',biocide:'Biocide',pps:'PPS',documents:'Documente',deadlines:'Termene/Raportari',events:'Evenimente',audits:'Audituri',trainings:'Instruiri',atp:'Probe ATP',uvcheck:'Testare UV',atb_consum:'Consum Antibiotice',objectives:'Obiective',outbreaks:'Focare'};
    var totalRecs=0;
    ST.forEach(function(s){
      if(s==='config')return;
      var arr=d[s];var cnt=Array.isArray(arr)?arr.length:0;
      if(cnt>0){totalRecs+=cnt;h+='<tr><td>'+(storeNames[s]||s)+'</td><td class="syn-taright"><strong>'+cnt+'</strong></td></tr>'}
    });
    h+='<tr class="syn-bgneutral-conAccent-b700"><td>'+(isEN?'Total':'Total')+'</td><td class="syn-taright">'+totalRecs+'</td></tr>';
    h+='</tbody></table>';
    if(d.config&&d.config.hospital_name){h+='<div class="syn-mt10-fs11-ctxtL">'+(isEN?'Hospital: ':'Spital: ')+esc(d.config.hospital_name)+'</div>'}
    h+='</div>';
    closeM();
    openM(isEN?'File Preview (read-only)':'Previzualizare fisier (doar citire)',h,
      '<button class="btn bo" onclick="_pendingFileHandle=null;closeM()">'+(isEN?'Close':'Inchide')+'</button>');
  }catch(e){errAlert(e,'Nu am putut citi fisierul de sincronizare.','Could not read the sync file.');_pendingFileHandle=null;closeM()}
}
// ── Option 2: Merge (import without changing connection) ──
// v12.51: reuse _importFromHandle instead of duplicating (incomplete) merge logic.
// The previous implementation skipped _smartMergeCfg and ID remapping — records referencing
// new sections/probes from the remote file would have broken references after merge.
async function _fileActionMerge(){
  if(!_pendingFileHandle){closeM();return}
  try{
    var tempHandle=_pendingFileHandle;
    _pendingFileHandle=null;
    closeM();
    // 1.0 G5-c (5): demo-ul (`_demo: true`) nu se imbina niciodata cu datele spitalului: refuz, nimic citit in baza, nimic legat.
    // Refuz, nu confirmare: nu exista un caz in care amestecul sa fie dorit (planul §11).
    var _isDemoM=false;try{_isDemoM=typeof demoMetaOf==='function'&&!!demoMetaOf(JSON.parse(await (await tempHandle.getFile()).text()))}catch(e){}
    if(_isDemoM){alert(_M('Fisierul ales e demo-ul (date sintetice). Imbinarea l-ar amesteca cu datele spitalului si l-ar lega ca fisier de sincronizare. Pentru demo foloseste un profil de browser separat.'));return}
    var wasDisconnected=!_fileHandle;
    // Preserve current connection identity — _importFromHandle sets CFG.sync_file_name = fh.name,
    // but when we merge file B into an existing connection to file A, we want to stay on A.
    var savedConnectionName=_fileHandle?_fileHandle.name:null;
    if(wasDisconnected){
      _fileHandle=tempHandle;
      CFG.sync_file_name=tempHandle.name;
      await saveCfg();
      await saveFileHandle(tempHandle);
    }
    // Full merge: smart config merge + ID remap + per-record _modifiedAt resolution.
    await _importFromHandle(tempHandle,true);
    if(!wasDisconnected&&savedConnectionName){
      CFG.sync_file_name=savedConnectionName;
      await saveCfg();
    }
    if(wasDisconnected&&_fileHandle){await syncWrite();startSyncPoll()}
    updateSyncIndicator();render();
  }catch(e){if(_syncRefused(e)){updateSyncIndicator();render();return}errAlert(e,'Sincronizarea nu a reusit. Datele locale au ramas neschimbate.','Sync failed. Local data was left unchanged.')}
}
// ── Option 3: Switch file (backup + clean + import) ──
async function _fileActionSwitch(){
  if(!_pendingFileHandle){closeM();return}
  var isEN=CFG.lang==='en';
  closeM();
  try{
    // v12.51 pre-flight: validate new file is parseable BEFORE destroying local DB.
    // Previously cl(s) was called before import — if import failed (corrupt JSON, permission
    // revoked mid-flight), local data was lost. Now we parse first and abort on failure.
    try{
      var _newFile=await _pendingFileHandle.getFile();
      var _newText=await _newFile.text();
      var _newData=JSON.parse(_newText);
      if(!_newData||typeof _newData!=='object'||Array.isArray(_newData)){
        throw new Error(isEN?'not a valid '+COUNTRY.app.shortName+' JSON object':'nu este un obiect JSON '+COUNTRY.app.shortName+' valid');   // 0.39 T4a
      }
      // G0 - fisierul altei aplicatii: nimic sters, nimic legat (syncReadFile il opreste deja; aici, plasa)
      var _ownS=syncFileOwner(_newData);
      if(_ownS==='other'||_ownS==='newer'){syncRefuseShow(syncRefuseText(_newData,_pendingFileHandle.name,_ownS,isEN,false),isEN);_pendingFileHandle=null;return}
    }catch(preErr){
      alert((isEN?'New file invalid — switch aborted, local data preserved: ':'Fisierul nou este invalid — schimbare anulata, datele locale nu au fost atinse: ')+preErr.message);
      _pendingFileHandle=null;
      return;
    }
    // Step 1: Save current data to current file
    if(_fileHandle){
      showToast(isEN?'Saving current data...':'Salvez datele curente...');
      await syncWrite();
    }
    // Step 2: Create backup on disk
    showToast(isEN?'Creating backup...':'Creez backup...');
    var backupData={};for(var si=0;si<ST.length;si++){var s=ST[si];if(s==='config')continue;backupData[s]=await gaAll(s)}
    var backupJson=JSON.stringify({app:syncFileStamp(),version:APP_VERSION,exported:new Date().toISOString(),exportedBy:getCurrentUser(),config:cfgForExport(),...backupData},null,2);
    var ts=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
    var backupName=COUNTRY.app.filePrefix+'_backup_'+ts+'.json';
    try{
      var bkOpts={suggestedName:backupName,types:[{description:'JSON Backup',accept:{'application/json':['.json']}}]};
      var bkHandle=await window.showSaveFilePicker(bkOpts);
      var bkWr=await bkHandle.createWritable();await bkWr.write(backupJson);await bkWr.close();
      showToast((isEN?'Backup saved: ':'Backup salvat: ')+backupName);
    }catch(bkErr){
      if(bkErr.name==='AbortError'){
        // User cancelled backup — ask if they want to continue anyway
        if(!confirm(isEN?'No backup created. Continue switching file anyway? (Current data is still saved in the connected file)':'Nu s-a creat backup. Continui schimbarea fisierului? (Datele curente sunt salvate in fisierul conectat)'))return;
      }else{throw bkErr}
    }
    // Step 3: Stop sync, clear IndexedDB
    stopSyncPoll();
    for(var si=0;si<ST.length;si++){var s=ST[si];if(s==='config')continue;await cl(s)}
    // Step 4: Connect to new file and do pure import
    // 1.0 G0-f (F1): fisierul demo inlocuieste datele, dar nu devine fisier de sincronizare; legatura veche se uita (datele ei au fost scrise la pasul 1)
    if(typeof demoMetaOf==='function'&&demoMetaOf(_newData)){
      var _dfh=_pendingFileHandle;_pendingFileHandle=null;_fileHandle=null;CFG.sync_file_name='';await saveCfg();await forgetFileHandle();
      await _importFromHandle(_dfh,true,'replace');updateSyncIndicator();
      showToast(isEN?'Demo data loaded — not linked as the synchronisation file':'Date demo incarcate — nelegate ca fisier de sincronizare');
      return;
    }
    _fileHandle=_pendingFileHandle;_pendingFileHandle=null;
    CFG.sync_file_name=_fileHandle.name;await saveCfg();await saveFileHandle(_fileHandle);
    await _importFromHandle(_fileHandle,true,'replace');
    showToast((isEN?'Connected to: ':'Conectat la: ')+_fileHandle.name);
    startSyncPoll();
  }catch(e){alert((isEN?'Error switching file: ':'Eroare la schimbarea fisierului: ')+e.message)}
}
// Smart merge config arrays by ID — adds new items, updates existing by _modifiedAt
// Listele de configurare care se imbina pe element (nume, marca pe element, _cfg_del) — v12.99, v13.94 (G-19), 0.29 (1).
const arrayKeys=['sections','biocide_products','waste_recipients','probe_types','waste_codes','doc_categories','infection_types','ipc_categories','atp_surface_types','uv_surface_types','personnel','iaam_custom_cats','device_day_types'];   // = _CFG_STAMP_KEYS (config.js)
// v13.94 (G-19) - preferintele per-calculator nu se iau de la colega la fiecare merge.
// 0.29 (1) - si setarile AI (cheia e locala din 0.25: un furnizor schimbat de colega i-ar strica cheia), perioada si cardurile
// dashboard-ului (preferinte de afisare), tutorialul si marcajul copiei PPS facute pe ACEST calculator. 1.0 G5-c (K8): compartment_name si
// hospital_code_pps (notate la 0.29: nu le scrie si nu le citeste nimic) au iesit din lista.
const protectedKeys=['ai_api_key','hospital_name','hospital_short','current_user','author_name','sync_file_name','file_location','setup_complete','lang','dark_mode','att_dir_name','last_backup','sync_log','sync_poll_interval',
  'ai_provider','ai_model','ai_endpoint','dash_period','dash_widgets','dash_start_hidden','dash_view','dash_sec','tutorial_shown','_ppsPreS4BackupDone',
  'iaam_cols',   // 1.4 (tabelele) - coloanele listei de cazuri IAAM
  'theme','theme_menu',   // 1.2 (PLAN_TEME) - tema de culori si meniul, alese pe fiecare calculator, ca dark_mode
  'update_check_auto'];   // 0.30 (D3) - verificarea versiunii la pornire, pe calculator
// 0.29 (3) - ce din configurare ar prelua celalalt calculator daca am rescrie fisierul: fara cheile protejate si locale, fara id-uri si
// marci de inregistrare; elementele listelor pe element reduse la nume + marca (doar asa le preia celalalt: element nou, sau marca mai
// noua; un camp nemarcat diferit pe un element vechi nu trece oricum, iar comparat ar rescrie fisierul la nesfarsit).
function _cfgDigest(c){
  if(!c||typeof c!=='object')return '';
  var skip={id:1,_modifiedAt:1,_modifiedBy:1,_createdAt:1,_createdBy:1,_appVersion:1},o={};
  protectedKeys.forEach(function(k){skip[k]=1});(typeof CFG_LOCAL_ONLY!=='undefined'?CFG_LOCAL_ONLY:[]).forEach(function(k){skip[k]=1});
  Object.keys(c).sort().forEach(function(k){if(skip[k]||c[k]===undefined)return;var v=c[k];
    if(arrayKeys.indexOf(k)>=0&&Array.isArray(v))v=v.map(function(it){return (it&&typeof it==='object')?String(it.name||it.name_ro||'')+'|'+String(it._modifiedAt||''):String(it)}).sort();
    o[k]=v});
  return JSON.stringify(o);
}
// 0.29 (3) - rescrierea dupa merge, doar cand localul are ceva ce lipseste din fisier (pana la 0.28: dupa ORICE merge, deci o singura
// editare pornea un du-te-vino A, B, A, B ... la fiecare sondaj, cat timp erau deschise doua calculatoare — sync2 pingpong). Intarziere
// 2 s + 0-3 s la intamplare (doua calculatoare care imbina in acelasi moment nu scriu deodata) si cel mult 3 rescrieri la rand fara nicio
// scriere locala intre ele (plasa de siguranta pentru o diferenta care nu converge; _syncDebounce, la orice salvare locala, o reseteaza).
var _mergeWriteRun=0;
function _syncAfterMerge(){
  if(!_fileHandle)return;
  if(_mergeWriteRun>=3){if(_mergeWriteRun===3)console.warn('[CPIAAM Sync] 3 rewrites after merge in a row without a local change — stopping until the next local change');_mergeWriteRun++;return}
  _mergeWriteRun++;
  clearTimeout(_syncTimer);_syncTimer=setTimeout(async function(){_syncTimer=null;await syncWrite()},2000+Math.floor(Math.random()*3000));
}
// 0.29 (1) - campurile din CFG_SYNC_KEYS (config.js): „cel mai nou castiga”, dupa CFG._cfg_ts[cheie]. Functie pura pe cele doua obiecte.
//   - marca din fisier mai noua: se ia valoarea din fisier; daca in fisier cheia lipseste (camp golit), se sterge si local;
//   - marca locala mai noua, egala, sau doar localul are marca: ramane valoarea locala (un calculator pe o versiune veche nu pune marci,
//     dar copiaza _cfg_ts prin Object.assign si il scrie inapoi; schimbarile lui la aceste campuri pierd pana se actualizeaza);
//   - fara marca pe nicio parte: regula veche (cheia ramane in `remote`, deci Object.assign de la sfarsit o ia din fisier).
// _cfg_ts rezultat = cea mai noua marca pe fiecare cheie, din ambele parti (si pentru chei pe care versiunea asta nu le cunoaste).
function cfgMergeStamped(local,remote){
  var lt=(local._cfg_ts&&typeof local._cfg_ts==='object')?local._cfg_ts:{},rt=(remote._cfg_ts&&typeof remote._cfg_ts==='object')?remote._cfg_ts:{},ts={};
  Object.keys(lt).forEach(function(k){ts[k]=lt[k]});
  Object.keys(rt).forEach(function(k){if(!ts[k]||String(rt[k])>String(ts[k]))ts[k]=rt[k]});
  CFG_SYNC_KEYS.forEach(function(k){
    var l=String(lt[k]||''),r=String(rt[k]||'');
    if(!l&&!r)return;
    if(r>l){if(Object.prototype.hasOwnProperty.call(remote,k)&&remote[k]!==undefined)local[k]=remote[k];else delete local[k]}
    delete remote[k];
  });
  if(Object.keys(ts).length)local._cfg_ts=ts;
  delete remote._cfg_ts;
}
function _smartMergeCfg(local,remote){
  // v12.99 - waste_recipients adaugat (era pierdut la merge cross-PC, vezi audit v12.98)
  // v13.94 (G-19) - listele care lipseau de aici erau INLOCUITE in bloc de Object.assign, cu id-urile
  // celuilalt calculator: categoriile IPC (genId pe fiecare PC) lasau toate auditurile locale cu
  // „(sters din configurare)" dupa „Combina datele"; la fel suprafetele ATP/UV, personalul si
  // categoriile IAAM personalizate. Acum se imbina pe nume, ca sectiile (name sau name_ro).
  // v13.96 (G-20) - registrul de stergeri (CFG._cfg_del[lista][id]=data): reuniune cu marca cea mai noua,
  // apoi elementele sterse ies din lista locala si nu se mai adauga din remote. O editare LOCALA mai
  // noua decat stergerea (element cu _modifiedAt > data stergerii) castiga si elementul revine.
  var _del={};
  [local._cfg_del,remote._cfg_del].forEach(function(reg){
    if(!reg||typeof reg!=='object')return;
    Object.keys(reg).forEach(function(k){if(!_del[k])_del[k]={};Object.keys(reg[k]||{}).forEach(function(id){var ts=reg[k][id];if(!_del[k][id]||String(ts)>String(_del[k][id]))_del[k][id]=ts})});
  });
  local._cfg_del=_del;delete remote._cfg_del;
  var _isDel=function(key,it){if(!it||typeof it!=='object'||!it.id)return false;var ts=_del[key]&&_del[key][it.id];if(!ts)return false;return !(it._modifiedAt&&String(it._modifiedAt)>String(ts))};
  // arrayKeys si protectedKeys: la nivelul fisierului (0.29, 3), citite si de _cfgDigest
  // ALL arrays merge by name to prevent duplicates when same item has different IDs across users
  arrayKeys.forEach(key=>{
    if(!remote[key]||!Array.isArray(remote[key]))return;
    if(!local[key]||!Array.isArray(local[key])){local[key]=remote[key].filter(function(it){return !_isDel(key,it)});delete remote[key];return}
    const localArr=local[key];const remoteArr=remote[key];
    // v13.96 (G-20) - intai ies elementele sterse (pe oricare calculator), ca potrivirea pe nume sa nu le
    // lege de un element re-creat cu acelasi nume.
    for(var _di=localArr.length-1;_di>=0;_di--){if(_isDel(key,localArr[_di]))localArr.splice(_di,1)}
    // Build local map by name (primary) and id (fallback)
    const localByName={};const localById={};
    localArr.forEach((item,i)=>{
      if(typeof item==='string'){localByName[item]={item,idx:i};return}
      var _nmL=item.name||item.name_ro;if(_nmL)localByName[_nmL]={item,idx:i};   // v13.94 (G-19) categoriile IPC au name_ro
      if(item.id)localById[item.id]={item,idx:i};
    });
    remoteArr.forEach(rItem=>{
      if(typeof rItem!=='string'&&_isDel(key,rItem))return;   // v13.96 (G-20) sters — nu se mai adauga
      if(typeof rItem==='string'){if(!localByName[rItem])localArr.push(rItem);return}
      // Match by name first, then by id
      var _nmR=rItem.name||rItem.name_ro;var match=_nmR?localByName[_nmR]:null;
      if(!match&&rItem.id)match=localById[rItem.id];
      if(!match){
        // New item from remote — add it (keep remote id)
        localArr.push(rItem);
      } else {
        // Existing item — merge remote fields into local (keep local id)
        var lItem=match.item;
        // v13.96 (G-20) - editarile se propaga: elementul cu marca de timp mai noua da campurile
        // (last-write-wins pe element, ca la inregistrari). Fara marci (elemente vechi) ramane regula
        // veche: se completeaza doar campurile locale goale, deci redenumirile nu treceau niciodata.
        var rNewer=!!(rItem._modifiedAt&&(!lItem._modifiedAt||String(rItem._modifiedAt)>String(lItem._modifiedAt)));
        Object.keys(rItem).forEach(function(k){
          if(k==='id')return; // keep local id
          if(rNewer||lItem[k]===undefined||lItem[k]===null||lItem[k]===''){
            lItem[k]=rItem[k];
          }
        });
      }
    });
    delete remote[key];
  });
  // Protect identity fields — never overwrite local hospital/user info from remote
  protectedKeys.forEach(k=>{delete remote[k]});
  cfgMergeStamped(local,remote);
  // 0.28 (3) - profilul de tara e un singur obiect, cu marca lui de timp (_modifiedAt, pusa la Salveaza / Scoate profilul): castiga
  // cel mai nou; la egalitate, sau cand cel venit nu e un profil valid, ramane cel local. Fara regula asta, Object.assign de mai
  // jos l-ar lua mereu pe cel din fisier, si o salvare locala mai noua s-ar pierde la primul sondaj.
  if('country_profile' in remote){
    var _lp=local.country_profile,_rp=remote.country_profile,_lt=String((_lp&&_lp._modifiedAt)||''),_rt=String((_rp&&_rp._modifiedAt)||'');
    var _rOk=!!(_rp&&typeof _rp==='object'&&!Array.isArray(_rp)&&(typeof profileValidate!=='function'||profileValidate(_rp,false).ok));
    if(_rOk&&_rt>_lt)local.country_profile=_rp;
    delete remote.country_profile;
  }
  // Merge remaining scalar fields
  Object.assign(local,remote);
}
async function _importFromHandle(fh,skipReload,mode,noWriteBack){
  // mode: 'merge' (default, poll/reconnect) or 'replace' (switch file)
  // noWriteBack (0.29, 3): merge-ul facut chiar de syncWrite (inainte de scriere / la recitire) nu programeaza alta scriere
  var _ahead=0,_gen=_syncGen;
  const file=await fh.getFile();const text=await file.text();const d=JSON.parse(text);
  _syncUnlinkedStop(_gen);   // 1.3
  await _syncRefuseCheck(d,fh);   // G0 - fisierul altei aplicatii (sau intr-un format mai nou): nimic citit, nimic scris
  // 0.24 - codurile ATC de dinainte de 0.24 venite din fisier (un calculator inca pe 0.23) primesc codul din lista, fara mesaj
  // (decizia 2 a userului): inregistrarile si lista cu avizare din configurare, deci INAINTE de imbinarea configurarii si de Smart
  // Merge. Marca de timp a inregistrarii nu se schimba, deci merge-ul decide ca inainte.
  // 0.29 (3) - amprenta configurarii din fisier se ia INAINTE de maparea de mai jos: daca localul e deja migrat, configurarea din fisier
  // difera de a noastra si se rescrie curatata; daca nici localul nu e migrat, rescrierea n-ar curata nimic si nu se face.
  var _rDig=null;try{if(d.config&&mode!=='replace')_rDig=_cfgDigest(_extractCfg(JSON.parse(JSON.stringify(d.config))))}catch(e){}
  var _mapped={},_mapRec=function(st){(st&&st.recs||[]).forEach(function(x){if(x&&x[1])_mapped[x[0]+'|'+x[1].id]=1})};
  if(typeof migrateAtcCodes==='function'){try{_mapRec(migrateAtcCodes(d))}catch(e){console.warn('ATC map at merge:',e)}}
  // 0.27 (3) - inregistrarile sterse care mai au continut (scrise de un calculator inca pe o versiune veche) se golesc la citire,
  // fara mesaj si fara marca noua; merge-ul decide ca inainte. Cat timp acel calculator nu se actualizeaza, el poate pune la loc
  // copia intreaga in fisier (la marci egale isi pastreaza copia locala) — pagina Securitate o spune.
  if(typeof emptyDeletedRecords==='function'){try{_mapRec(emptyDeletedRecords(d))}catch(e){console.warn('Tombstone map at merge:',e)}}
  // 0.40 M4 (D6b) - cheile salvate in engleza de un calculator inca pe 0.39 primesc cheia romaneasca la citire, fara mesaj si fara marca
  if(typeof migrateSeedKeys==='function'){try{_mapRec(migrateSeedKeys(d))}catch(e){console.warn('Seed keys map at merge:',e)}}
  // CEAS DECALAT: merge-ul e „ultima scriere castiga" pe _modifiedAt, deci un calculator cu
  // ceasul dat inainte isi impune editarile chiar si cand sunt, in realitate, mai vechi. Fara
  // vector clocks nu se poate repara; se poate macar SPUNE cand fisierul vine „din viitor" —
  // semnul sigur ca unul dintre ceasuri e gresit, inainte sa se piarda ceva.
  try{
    if(d.exported){
      var _skewMs=new Date(d.exported).getTime()-Date.now();
      if(_skewMs>5*60*1000&&!window._skewWarned){
        window._skewWarned=true;
        showToast(CFG.lang==='en'
          ?'Sync file written '+Math.round(_skewMs/60000)+' min in the future — one computer has a wrong clock; newer edits may lose to older ones'
          :'Fisierul de sincronizare e scris cu '+Math.round(_skewMs/60000)+' min in viitor — un calculator are ceasul gresit; editari mai noi pot pierde in fata celor vechi');
      }
    }
  }catch(e){}
  // v12.56: remember file state at read time so syncWrite can detect external changes (GDrive/OneDrive downloaded newer)
  var _ifhLastMod=file.lastModified;var _ifhSize=file.size;
  // v13.62 - snapshot al configurarii REMOTE, luat INAINTE de merge.
  // _extractCfg intoarce chiar obiectul primit (aceeasi referinta, config.js), iar
  // _smartMergeCfg face `delete remote[key]` pe cele 7 array-uri si pe cheile protejate —
  // inclusiv hospital_name si setup_complete. Cand remap-ul de mai jos re-apela _extractCfg pe
  // acelasi obiect, el nu mai trecea de _looksLikeCfg, intorcea null, si _idRemap ramanea GOL
  // intotdeauna: remap-ul era cod mort de la introducerea lui. Consecinta reala — proba unei
  // colege pastra id-ul ei de sectie, care dupa merge nu mai exista in configurarea locala
  // (merge-ul pe nume pastreaza id-ul local), deci rSec cadea pe fallback si afisa id-ul brut,
  // iar proba disparea din matricea de acoperire, din filtre si din pivotul Excel.
  // 1.0 G5-c (K7): si tipurile de zile-dispozitiv — id-ul lor e cheie in hospital_activity.months[].device_days
  var _RMK=['sections','probe_types','biocide_products','waste_codes','doc_categories','atp_surface_types','uv_surface_types','ipc_categories','device_day_types'];
  var _rcfgSnap=null;
  if(d.config){
    var _c0=_extractCfg(d.config);
    if(_c0){_rcfgSnap={};_RMK.forEach(function(k){
      if(Array.isArray(_c0[k]))_rcfgSnap[k]=_c0[k].map(function(it){return {id:it&&it.id,name:it&&(it.name||it.name_ro)}});   // v13.94 (G-19) name_ro la categoriile IPC
    })}
  }
  _syncUnlinkedStop(_gen);
  if(d.config){const cfg=_extractCfg(d.config);if(cfg){
    if(mode==='replace'){
      // Replace config entirely from new file; keep only who's using THIS PC
      var savedUser={current_user:CFG.current_user,author_name:CFG.author_name};
      Object.assign(CFG,cfg);Object.assign(CFG,savedUser);if(!cfg._cfg_ts)delete CFG._cfg_ts;   // 0.29 (1) marcile fisierului nou, nu ale celui vechi
    } else {
      _smartMergeCfg(CFG,cfg);
    }
    // 1.0 G0-f (F1): un fisier demo nu e fisier de sincronizare, deci numele lui nu intra in configurare
    CFG.sync_file_name=(typeof demoMetaOf==='function'&&demoMetaOf(d))?'':fh.name;
    // v12.72: dupa sync, asigura categoriile IPC standard definite in cod (fisierul sync poate fi dintr-o app mai veche)
    if(typeof ensureStandardIpcCategories==='function')ensureStandardIpcCategories();
    if(_rDig!==null&&_cfgDigest(CFG)!==_rDig)_ahead++;   // 0.29 (3) configurarea locala are ce lipseste din fisier (sau e deja curatata)
    await saveCfg(true,true);   // v13.96 (G-20) snapshot fara stampile: ce a venit de la colega nu e editare locala; 0.29 (3) fara _syncDebounce
  }}
  // Support old format keys → remap to current store names
  const oldMap={ia:'iaam',au:'autocontrol',de:'deseuri',bi:'biocide',pp:'pps',docs:'documents',terms:'deadlines'};
  for(const[key,store] of Object.entries(oldMap)){if(d[key]&&!d[store])d[store]=d[key]}
  // ── ID Remapping — when same-name items have different IDs across users ──
  var _idRemap={};
  if(_rcfgSnap){
    // Build remap: remote_id → local_id for config arrays matched by name
    _RMK.forEach(function(key){
      var localArr=CFG[key]||[];var remoteArr=_rcfgSnap[key]||[];
      var localByName={};localArr.forEach(function(it){var _n=it&&(it.name||it.name_ro);if(_n)localByName[_n]=it.id});
      remoteArr.forEach(function(rIt){
        if(rIt.name&&rIt.id&&localByName[rIt.name]&&localByName[rIt.name]!==rIt.id){
          _idRemap[rIt.id]=localByName[rIt.name];
        }
      });
    });
  }
  // Apply remap to all data records from file
  if(Object.keys(_idRemap).length>0){
    // v13.62 - numele REALE ale campurilor. Lista veche continea trei care nu exista nicaieri in
    // aplicatie (`biocide_product`, `waste_code`, `doc_category`); campurile efectiv salvate sunt
    // `product_id` (biocide) si `category` (documente). Deci chiar daca remap-ul ar fi primit
    // date, ar fi corectat doar `section` si `probe_type`.
    var _remapFields=['section','section_attribution','probe_type','product_id','category',
      'surface_type','surface','audit_type','ipc_category_id'];
    for(var _sk of ST){
      if(_sk==='config'||!d[_sk]||!Array.isArray(d[_sk]))continue;
      d[_sk].forEach(function(rec){
        _remapFields.forEach(function(f){if(rec[f]&&_idRemap[rec[f]])rec[f]=_idRemap[rec[f]]});
        // instruirea urmarita printr-un audit (masuri.js) tine id-ul categoriei dupa prefix: 'aud:' + id
        if(typeof rec.follow==='string'&&rec.follow.indexOf('aud:')===0&&_idRemap[rec.follow.slice(4)])rec.follow='aud:'+_idRemap[rec.follow.slice(4)];
        if(rec.applicable_probes&&Array.isArray(rec.applicable_probes)){
          rec.applicable_probes=rec.applicable_probes.map(function(id){return _idRemap[id]||id});
        }
      });
      // La deseuri codurile nu sunt VALORI de camp, ci CHEI pe inregistrarea lunii
      // (`rec[w.id] = cantitate`), deci se remapeaza cheia, nu continutul.
      // 1.0 G5-c (K7): la statistici zilele-dispozitiv sunt tot CHEI (`months[m].device_days[idTip] = zile`): doua calculatoare care au creat
      // independent acelasi tip („Cateter urinar”) au id-uri diferite, iar fara remapare zilele introduse pe unul nu intrau in rata celuilalt.
      // Cheia se redenumeste dupa harta; daca luna are deja o valoare sub id-ul local, ea ramane (aceeasi inregistrare, doua chei: cea locala).
      // 1.0 G5 (verificarea Fable a lui G5-c): acelasi lucru pentru zilele-pacient pe sectie, `months[m].sections[] = {section_id, omzile, …}` —
      // o sectie creata pe ambele calculatoare are id-uri diferite, deci randul ei din Statistici nu intra in ocupare / rate pe celalalt.
      // `section_id` se rescrie dupa harta; daca luna are deja un rand cu id-ul local, el ramane si cel venit cu id-ul vechi iese.
      if(_sk==='hospital_activity'){
        d[_sk].forEach(function(rec){(rec.months||[]).forEach(function(mo){if(!mo)return;var dd=mo.device_days;
          if(dd&&typeof dd==='object')Object.keys(_idRemap).forEach(function(oldId){if(!Object.prototype.hasOwnProperty.call(dd,oldId))return;var nid=_idRemap[oldId];
            if(nid&&nid!==oldId){if(!Object.prototype.hasOwnProperty.call(dd,nid))dd[nid]=dd[oldId];delete dd[oldId]}});
          if(Array.isArray(mo.sections)){var have={};mo.sections.forEach(function(sd){if(sd&&sd.section_id&&!_idRemap[sd.section_id])have[sd.section_id]=true});
            mo.sections=mo.sections.filter(function(sd){var nid=sd&&sd.section_id&&_idRemap[sd.section_id];if(!nid||nid===sd.section_id)return true;
              if(have[nid])return false;sd.section_id=nid;have[nid]=true;return true})}})});
      }
      if(_sk==='deseuri'){
        d[_sk].forEach(function(rec){
          Object.keys(_idRemap).forEach(function(oldId){
            if(Object.prototype.hasOwnProperty.call(rec,oldId)){
              var nid=_idRemap[oldId];
              if(nid&&nid!==oldId){rec[nid]=(+rec[nid]||0)+(+rec[oldId]||0);delete rec[oldId]}
            }
          });
        });
      }
    }
  }
  // ── Smart Merge ──
  var report={added:0,updated:0,deleted:0,kept:0,conflicts:0,byUser:{}},_arr=[],_known=0;
  for(const s of ST){
    if(s==='config')continue;
    var fileRecs=d[s];
    if(!fileRecs||!Array.isArray(fileRecs))continue;
    // Get all local records (including tombstones)
    var localRecs=await gaAll(s);
    var localMap={};for(var i=0;i<localRecs.length;i++)localMap[localRecs[i].id]=localRecs[i];
    var fileMap={};for(var i=0;i<fileRecs.length;i++)fileMap[fileRecs[i].id]=fileRecs[i];
    // Collect all unique IDs
    var allIds={};
    for(var i=0;i<localRecs.length;i++)allIds[localRecs[i].id]=true;
    for(var i=0;i<fileRecs.length;i++)allIds[fileRecs[i].id]=true;
    var fromFile=[];   // 0.29 (2) doar ce aduce fisierul; ce castiga localul nu se mai rescrie
    var ids=Object.keys(allIds);
    for(var k=0;k<ids.length;k++){
      var id=ids[k];var loc=localMap[id]||null;var fil=fileMap[id]||null;
      if(fil&&!loc){
        // New from file
        fromFile.push(fil);report.added++;
        _mergeTrack(report,fil._modifiedBy||fil._createdBy||d.exportedBy||'?','added',s);
      } else if(loc&&!fil){
        // Local only — keep
        report.kept++;_ahead++;
      } else {
        // Both exist — compare timestamps
        var locT=loc._modifiedAt||loc._createdAt||'';
        var filT=fil._modifiedAt||fil._createdAt||'';
        if(fil._deleted&&!loc._deleted){
          // File says deleted, local alive — newer wins
          if(filT>=locT){fromFile.push(fil);report.deleted++;_mergeTrack(report,fil._deletedBy||d.exportedBy||'?','deleted',s)}
          else{report.kept++;_ahead++}
        } else if(loc._deleted&&!fil._deleted){
          // Local deleted, file alive — file wins if newer (undelete)
          if(filT>=locT){fromFile.push(fil);report.updated++;_mergeTrack(report,fil._modifiedBy||d.exportedBy||'?','updated',s)}
          else{report.kept++;_ahead++}
        } else {
          // Both alive or both deleted — newer wins
          if(filT>locT){fromFile.push(fil);report.updated++;_mergeTrack(report,fil._modifiedBy||d.exportedBy||'?','updated',s)}
          else{report.kept++;if(locT>filT)_ahead++;
            // marci egale = aceeasi inregistrare: nimic de scris, in afara de cazul in care fisierul are inca forma de dinainte de mapare
            // (cod ATC vechi, stearsa cu continut) iar copia locala e deja cea mapata — atunci rescrierea curata fisierul (0.29, 3)
            else if(_mapped[s+'|'+id]&&JSON.stringify(loc)===JSON.stringify(fil))_ahead++}
        }
      }
    }
    // 0.29 (2) - pana la 0.28: cl(s), apoi pt() pe TOATE inregistrarile (3 253 pe demo, 3-17 s pe merge, in crestere). O salvare facuta
    // de utilizator in timpul buclei, pe o inregistrare existenta, era suprascrisa cu copia citita inainte — pierduta fara mesaj (testul
    // m7 din dev-tools/eu-tools/sync2). Acum: o singura tranzactie pe store, doar inregistrarile aduse de fisier, fiecare recitita in
    // tranzactie si scrisa doar daca cea din baza nu e intre timp mai noua. Rezultatul, fara salvari concurente, e acelasi (testul mixed).
    await _mergeWriteStore(s,fromFile,_gen);
    _known+=localRecs.length+fileRecs.length-ids.length;   // aflate si aici, si in fisier
    fromFile.forEach(function(r){if(!r._deleted)_arr.push([s,r.id,!localMap[r.id]])});
  }
  // „De cand ai lipsit” (dash_absent.js): cand a ajuns aici fiecare inregistrare. Un fisier care n-are nimic in comun cu baza e legat prima data (sau
  // e un alt fisier): tot ce aduce e istoria lui, nu noutati.
  if(_known&&mode!=='replace'&&typeof abArrived==='function'){try{abArrived(_arr)}catch(e){console.warn('Arrival note at merge:',e)}}   // un necaz aici nu opreste imbinarea
  _syncUnlinkedStop(_gen);
  // v12.56: seed pre-write baseline so subsequent syncWrite can detect if the file was
  // updated externally between our read and our write. Without this, writes could clobber
  // fresh cloud data (GDrive finishes downloading mid-session, write overwrites it).
  // 1.3: doar pentru fisierul legat (sau cand nu e niciunul). Imbinarea unui ALT fisier nu atinge referinta celui legat: fara ea, un fisier legat
  // golit o clipa de OneDrive / Drive ar parea nou creat si s-ar scrie peste el, in loc sa se astepte.
  if(!_fileHandle||await _syncSameFile(fh,_fileHandle)){_lastSyncRead=_ifhLastMod;_lastSyncSize=_ifhSize;_lastSyncFH=_fileHandle||fh}
  if(_ahead&&mode!=='replace'&&!noWriteBack)_syncAfterMerge();   // 0.29 (3)
  // 1.0 G0-f (F1): importul „replace” (schimbarea fisierului, deschiderea din Configurare fara date locale) e un import ca al wizard-ului: marcajul
  // demo se pune sau se scoate dupa fisier, iar bara trece pe cel mai recent an cu date (importMarks, backup.js). Merge-ul nu atinge marcajul.
  if(mode==='replace'&&typeof importMarks==='function'){var _imR=importMarks(d);importYearTake();if(_imR.year){A.year=_imR.year;var _ysR=document.getElementById('ys');if(_ysR)_ysR.value=A.year}if(typeof demoBandRefresh==='function')demoBandRefresh()}
  if(skipReload){
    if(report.added||report.updated||report.deleted){showMergePopup(report)}
    else{showToast(CFG.lang==='en'?'Sync OK — no changes':'Sincronizare OK — fara modificari')}
    // v13.94 (G-40) - nu redesenam peste un formular in lucru (render() ar sterge ce nu e salvat).
    updateSyncIndicator();if(!_userIsEditing())render();
  } else {
    alert(_Mf('Import reusit! +{a} noi, {u} actualizate',{a:report.added,u:report.updated}));
    location.reload();
  }
}
// 0.29 (2) - scrierea merge-ului intr-un store: o tranzactie readwrite (atomica fata de orice alta scriere in store), fiecare inregistrare
// adusa de fisier recitita in ea si pusa doar daca in baza nu e una mai noua (salvata local dupa ce merge-ul a citit store-ul: ramane, si
// pleaca in fisier la urmatoarea scriere). Fara pt(): marcile raman ale fisierului si merge-ul nu porneste singur _syncDebounce.
async function _mergeWriteStore(s,recs,gen){
  if(!recs||!recs.length)return 0;
  const d=await odb();
  if(gen!==undefined)try{_syncUnlinkedStop(gen)}catch(e){d.close();throw e}   // 1.3: verificat chiar inainte de tranzactie; una pornita deja e inaintea golirii din impAll
  return new Promise(function(ok,no){
    var t=_txClose(d,d.transaction(s,'readwrite')),os=t.objectStore(s),n=0;
    recs.forEach(function(rec){
      var g=os.get(rec.id);
      g.onsuccess=function(){var cur=g.result,ct=cur?String(cur._modifiedAt||cur._createdAt||''):'',ft=String(rec._modifiedAt||rec._createdAt||'');
        if(cur&&ct>ft)return;
        os.put(rec);n++};
    });
    t.oncomplete=function(){ok(n)};t.onerror=function(){no(t.error)};t.onabort=function(){no(t.error||new Error('merge abort: '+s))};
  });
}
function _mergeTrack(report,user,action,store){
  if(!user)user='?';
  if(!report.byUser[user])report.byUser[user]={added:0,updated:0,deleted:0,stores:{}};
  report.byUser[user][action]++;
  if(store){
    if(!report.byUser[user].stores[store])report.byUser[user].stores[store]={added:0,updated:0,deleted:0};
    report.byUser[user].stores[store][action]++;
  }
}
function _mergeLabel(n,singRO,plurRO,singEN,plurEN){
  var isEN=CFG.lang==='en';
  if(n===1)return n+' '+(isEN?singEN:singRO);
  return n+' '+(isEN?plurEN:plurRO);
}
function _timeAgo(ts){
  var isEN=CFG.lang==='en';
  var diff=Date.now()-ts;
  var sec=Math.floor(diff/1000);
  if(sec<60)return isEN?'just now':'chiar acum';
  var min=Math.floor(sec/60);
  if(min<60)return min+(isEN?' min ago':' min in urma');
  var hrs=Math.floor(min/60);
  if(hrs<24)return hrs+(isEN?'h ago':'h in urma');
  var days=Math.floor(hrs/24);
  return days+(isEN?'d ago':'z in urma');
}
function showMergePopup(report){
  var isEN=CFG.lang==='en';
  var total=report.added+report.updated+report.deleted;
  // A) Toast discret
  var parts=[];
  if(report.added)parts.push('+'+report.added+(isEN?' new':' noi'));
  if(report.updated)parts.push(report.updated+(isEN?' updated':' modif.'));
  if(report.deleted)parts.push(report.deleted+(isEN?' deleted':' sterse'));
  showToast('Sync: '+parts.join(', '));
  // B) Push notification to bell
  var notif={icon:ico('refresh-cw','solo'),text:(isEN?'Sync: ':'Sincronizare: ')+parts.join(', '),link:'sync_details',_mergeReport:report,_time:Date.now(),urgent:false};
  A.notifications.unshift(notif);
  updateNotifBadge();
  // C) Persist to sync_log
  if(!CFG.sync_log)CFG.sync_log=[];
  CFG.sync_log.unshift({time:new Date().toISOString(),report:{added:report.added,updated:report.updated,deleted:report.deleted,kept:report.kept,byUser:report.byUser}});
  if(CFG.sync_log.length>50)CFG.sync_log.length=50;
  // 0.29 (3) - sync_log e protejat (nu pleaca in fisier), deci salvarea lui nu rescrie fisierul: pana la 0.29 aceasta salvare, dupa
  // ORICE merge care aducea ceva, pornea _syncDebounce si o scriere (o parte din du-te-vino-ul masurat in sync2 pingpong)
  saveCfg(false,true);
}
function showSyncDetails(idx){
  var ni=A.notifications[idx];
  if(!ni||!ni._mergeReport)return;
  var report=ni._mergeReport;
  var isEN=CFG.lang==='en';
  var h='<div class="syn-fs13-lh18">';
  h+='<div class="syn-dflex-g12-mb14-fwwrap">';
  if(report.added)h+='<div class="syn-bgokbg-cok-p6_14-r6-fs12"><strong>+'+esc(report.added)+'</strong> '+(isEN?'new':'noi')+'</div>';
  if(report.updated)h+='<div class="syn-bginfobg-cinfo-p6_14-r6-fs12"><strong>'+esc(report.updated)+'</strong> '+(isEN?'updated':'actualizate')+'</div>';
  if(report.deleted)h+='<div class="syn-bgalarmbg-calarm-p6_14-r6-fs12"><strong>'+esc(report.deleted)+'</strong> '+(isEN?'deleted':'sterse')+'</div>';
  h+='</div>';
  var users=Object.keys(report.byUser);
  if(users.length>0){
    h+='<table class="syn-w100p-fs12-bordcollapse">';
    h+='<thead><tr class="syn-bb2_solid_varbrd"><th class="syn-taleft-p6_8">'+(isEN?'User':'Utilizator')+'</th>';
    h+='<th class="syn-p6_8-cok">+'+(isEN?' New':' Noi')+'</th>';
    h+='<th class="syn-p6_8-cinfo">&#9998;'+(isEN?' Updated':' Modif.')+'</th>';
    h+='<th class="syn-p6_8-calarm">'+ico('trash-2','solo')+(isEN?' Deleted':' Sterse')+'</th></tr></thead><tbody>';
    var sNames=isEN?{iaam:'HAI',autocontrol:'QC',deseuri:'Waste',biocide:'Biocides',pps:'PPS',documents:'Documents',deadlines:'Deadlines',events:'Events',audits:'Audits',trainings:'Training',atp:'ATP',uvcheck:'UV',atb_consum:'ATB consumption',objectives:'Objectives',outbreaks:'Outbreaks'}:{iaam:'IAAM',autocontrol:'Autocontrol',deseuri:'Deseuri',biocide:'Biocide',pps:'PPS',documents:'Documente',deadlines:'Termene',events:'Evenimente',audits:'Audituri',trainings:'Instruiri',atp:'ATP',uvcheck:'UV',atb_consum:'Consum ATB',objectives:'Obiective',outbreaks:'Focare'};
    for(var u=0;u<users.length;u++){
      var name=users[u];var us=report.byUser[name];
      var storeDetail='';
      if(us.stores){var parts=[];Object.keys(us.stores).forEach(function(st){var ss=us.stores[st];var acts=[];
        if(ss.added)acts.push('+'+ss.added);if(ss.updated)acts.push('~'+ss.updated);if(ss.deleted)acts.push('-'+ss.deleted);
        if(acts.length)parts.push((sNames[st]||st)+': '+acts.join(', '))});storeDetail=parts.join(' | ')}
      h+='<tr class="syn-bb1_solid_varbrd"><td class="syn-p6_8-b500">'+esc(name)+'</td>';
      h+='<td class="syn-tacenter-p6_8">'+esc(us.added||'—')+'</td>';
      h+='<td class="syn-tacenter-p6_8">'+esc(us.updated||'—')+'</td>';
      h+='<td class="syn-tacenter-p6_8">'+esc(us.deleted||'—')+'</td></tr>';
      if(storeDetail)h+='<tr><td class="syn-p2_8_8_24-fs11-ctxtL" colspan="4">'+esc(storeDetail)+'</td></tr>';
    }
    h+='</tbody></table>';
  }
  h+='<p class="syn-fs11-ctxtL-mt12">'+(isEN?'Conflicts resolved by timestamp — the newest version wins.':'Conflictele se rezolva prin timestamp — versiunea cea mai recenta castiga.')+'</p>';
  h+='</div>';
  openM(isEN?'Sync Summary':'Rezumat sincronizare',h,
    '<button class="btn bp" onclick="closeM()">OK</button>');
}

// ── Sync Log (persistent history) ──
function showSyncLog(){
  var isEN=CFG.lang==='en';
  var log=CFG.sync_log||[];
  var h='<div class="syn-fs13">';
  if(!log.length){
    h+='<p class="syn-ctxtL-tacenter-p20">'+(isEN?'No sync events yet.':'Nicio sincronizare inregistrata.')+'</p>';
  } else {
    h+='<table class="syn-w100p-fs12-bordcollapse">';
    h+='<thead><tr class="syn-bb2_solid_varbrd">';
    h+='<th class="syn-taleft-p8">'+(isEN?'Date / Time':'Data / Ora')+'</th>';
    h+='<th class="syn-p8-cok">+'+(isEN?' New':' Noi')+'</th>';
    h+='<th class="syn-p8-cinfo">&#9998;'+(isEN?' Upd':' Modif.')+'</th>';
    h+='<th class="syn-p8-calarm">'+ico('trash-2','solo')+(isEN?' Del':' Sterse')+'</th>';
    h+='<th class="syn-p8">'+(isEN?'Users':'Utilizatori')+'</th>';
    h+='<th class="syn-p8"></th></tr></thead><tbody>';
    log.forEach(function(entry,idx){
      var d=new Date(entry.time);
      var dt=fmtDate(entry.time.slice(0,10))+' '+entry.time.slice(11,16);
      var r=entry.report;
      var users=r.byUser?Object.keys(r.byUser).map(function(u){return esc(u)}).join(', '):'—';
      h+='<tr class="syn-bb1_solid_varbrd">';
      h+='<td class="syn-p8-wsnowrap">'+esc(dt)+'</td>';
      h+='<td class="syn-tacenter-p8">'+esc(r.added||'—')+'</td>';
      h+='<td class="syn-tacenter-p8">'+esc(r.updated||'—')+'</td>';
      h+='<td class="syn-tacenter-p8">'+esc(r.deleted||'—')+'</td>';
      h+='<td class="syn-p8-fs11">'+users+'</td>';
      h+='<td class="syn-p8"><button class="btn bo" onclick="showSyncLogDetail('+idx+')">'+(isEN?'Details':'Detalii')+'</button></td>';
      h+='</tr>';
    });
    h+='</tbody></table>';
  }
  h+='</div>';
  openM(isEN?'Sync History':'Istoric sincronizari',h,
    '<button class="btn bp" onclick="closeM()">OK</button>'+(log.length?'<button class="btn bo" onclick="if(confirm(\''+(isEN?'Clear sync history?':'Stergi istoricul sincronizarilor?')+'\')){{CFG.sync_log=[];saveCfg();closeM();showSyncLog()}}">'+(isEN?'Clear history':'Sterge istoric')+'</button>':''));
}
function showSyncLogDetail(idx){
  var log=CFG.sync_log||[];
  var entry=log[idx];if(!entry)return;
  var r=entry.report;
  var isEN=CFG.lang==='en';
  var dt=fmtDate(entry.time.slice(0,10))+' '+entry.time.slice(11,16);
  var h='<div class="syn-fs13-lh18">';
  h+='<p class="syn-mb10-ctxtL">'+esc(dt)+'</p>';
  h+='<div class="syn-dflex-g12-mb14-fwwrap">';
  if(r.added)h+='<div class="syn-bgokbg-cok-p6_14-r6-fs12"><strong>+'+esc(r.added)+'</strong> '+(isEN?'new':'noi')+'</div>';
  if(r.updated)h+='<div class="syn-bginfobg-cinfo-p6_14-r6-fs12"><strong>'+esc(r.updated)+'</strong> '+(isEN?'updated':'actualizate')+'</div>';
  if(r.deleted)h+='<div class="syn-bgalarmbg-calarm-p6_14-r6-fs12"><strong>'+esc(r.deleted)+'</strong> '+(isEN?'deleted':'sterse')+'</div>';
  h+='</div>';
  var users=r.byUser?Object.keys(r.byUser):[];
  if(users.length>0){
    h+='<table class="syn-w100p-fs12-bordcollapse">';
    h+='<thead><tr class="syn-bb2_solid_varbrd"><th class="syn-taleft-p6_8">'+(isEN?'User':'Utilizator')+'</th>';
    h+='<th class="syn-p6_8-cok">+'+(isEN?' New':' Noi')+'</th>';
    h+='<th class="syn-p6_8-cinfo">&#9998;'+(isEN?' Updated':' Modif.')+'</th>';
    h+='<th class="syn-p6_8-calarm">'+ico('trash-2','solo')+(isEN?' Deleted':' Sterse')+'</th></tr></thead><tbody>';
    var sNames=isEN?{iaam:'HAI',autocontrol:'QC',deseuri:'Waste',biocide:'Biocides',pps:'PPS',documents:'Documents',deadlines:'Deadlines',events:'Events',audits:'Audits',trainings:'Training',atp:'ATP',uvcheck:'UV',atb_consum:'ATB consumption',objectives:'Objectives',outbreaks:'Outbreaks'}:{iaam:'IAAM',autocontrol:'Autocontrol',deseuri:'Deseuri',biocide:'Biocide',pps:'PPS',documents:'Documente',deadlines:'Termene',events:'Evenimente',audits:'Audituri',trainings:'Instruiri',atp:'ATP',uvcheck:'UV',atb_consum:'Consum ATB',objectives:'Obiective',outbreaks:'Focare'};
    for(var u=0;u<users.length;u++){
      var name=users[u];var us=r.byUser[name];
      // Build store detail string
      var storeDetail='';
      if(us.stores){
        var parts=[];
        Object.keys(us.stores).forEach(function(st){
          var ss=us.stores[st];var acts=[];
          if(ss.added)acts.push('+'+ss.added);if(ss.updated)acts.push('~'+ss.updated);if(ss.deleted)acts.push('-'+ss.deleted);
          if(acts.length)parts.push((sNames[st]||st)+': '+acts.join(', '));
        });
        storeDetail=parts.join(' | ');
      }
      h+='<tr class="syn-bb1_solid_varbrd"><td class="syn-p6_8-b500">'+esc(name)+'</td>';
      h+='<td class="syn-tacenter-p6_8">'+esc(us.added||'—')+'</td>';
      h+='<td class="syn-tacenter-p6_8">'+esc(us.updated||'—')+'</td>';
      h+='<td class="syn-tacenter-p6_8">'+esc(us.deleted||'—')+'</td></tr>';
      if(storeDetail)h+='<tr><td class="syn-p2_8_8_24-fs11-ctxtL" colspan="4">'+esc(storeDetail)+'</td></tr>';
    }
    h+='</tbody></table>';
  }
  h+='</div>';
  openM((isEN?'Sync Details — ':'Detalii sincronizare — ')+dt,h,
    '<button class="btn bo" onclick="showSyncLog()">'+(isEN?'&larr; Back to list':'&larr; Inapoi la lista')+'</button><button class="btn bp" onclick="closeM()">OK</button>');
}

// ── User Pill (toolbar) ──
function getUserInitials(name){
  if(!name)return '?';
  var words=name.replace(/^(Dr\.|As\.|Prof\.|Ing\.)\s*/i,'').trim().split(/\s+/).filter(function(w){return w.length>0});
  if(!words.length)return '?';
  if(words.length>=2&&words[0][0]&&words[1][0])return(words[0][0]+words[1][0]).toUpperCase();
  return(words[0].substring(0,2)||'?').toUpperCase();
}
function getUserShortName(name){
  if(!name)return '';
  var clean=name.replace(/^(Dr\.|As\.|Prof\.|Ing\.)\s*/i,'').trim();
  if(clean.length<=15)return clean;
  var words=clean.split(/\s+/);
  return words[0]+(words[1]?' '+words[1][0]+'.':'');
}
function updateUserPill(){
  var pill=document.getElementById('user-pill');if(!pill)return;
  var user=getCurrentUser();
  var isSet=CFG.current_user&&CFG.current_user!=='Necunoscut';
  if(isSet){
    pill.className='user-pill';
    pill.innerHTML='<div class="user-avatar">'+esc(getUserInitials(user))+'</div>'+
      '<span class="user-pill-name">'+esc(getUserShortName(user))+'</span>';
  } else {
    pill.className='user-pill user-pill-warn';
    pill.innerHTML='<div class="user-avatar user-avatar-warn">?</div>'+
      '<span class="user-pill-name">'+(CFG.lang==='en'?'Set user':'Seteaza utilizatorul')+'</span>';
  }
}
function toggleUserMenu(){
  var existing=document.getElementById('user-menu');
  if(existing){existing.remove();return}
  var pill=document.getElementById('user-pill');
  var isEN=CFG.lang==='en';
  var h='<div class="user-menu sh" id="user-menu">';
  h+='<div class="user-menu-hdr">'+(isEN?'Who is working now?':'Cine lucreaza acum?')+'</div>';
  (CFG.personnel||[]).forEach(function(p){
    if(!p.name)return;
    if(typeof ROLE_HIDDEN_FROM_USER_MENU!=='undefined'&&ROLE_HIDDEN_FROM_USER_MENU.indexOf(p.role)>=0)return;
    var isActive=CFG.current_user===p.name;
    var initials=getUserInitials(p.name);
    h+='<div class="user-menu-item'+(isActive?' active':'')+'" onclick="setCurrentUser('+_jsArg(p.name)+')">';
    h+='<div class="user-avatar usm-w20-h20-fs11">'+esc(initials)+'</div>';
    h+='<div><div>'+esc(p.name)+'</div>';
    if(p.title)h+='<div class="usm-fs11-ctxtL">'+esc(p.title)+'</div>';
    h+='</div></div>';
  });
  h+='</div>';
  pill.insertAdjacentHTML('beforeend',h);
  setTimeout(function(){
    document.addEventListener('click',function _closeUM(e){
      if(!e.target.closest('#user-pill')){
        var m=document.getElementById('user-menu');if(m)m.remove();
        document.removeEventListener('click',_closeUM);
      }
    });
  },10);
}
function setCurrentUser(name){
  CFG.current_user=name;saveCfg();
  var m=document.getElementById('user-menu');if(m)m.remove();
  updateUserPill();updateNotifBadge();   // amanarile sunt ale celui ales
  if(A.page==='dashboard'&&!_userIsEditing())render();   // salutul si „De cand ai lipsit” sunt ale celui ales
}

