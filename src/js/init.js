// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Init — Application Startup
// ═════════════════════════════════════════════════════════════

// ═══ AUTO-UPDATE CHECK ═══
const UPDATE_URL=COUNTRY.app.homeUrl+'version.json';
// Adresa afisata, fara protocol si fara bara finala: „crstefan-lab.github.io/cpiaam-management".
function _appHomeLabel(){return COUNTRY.app.homeUrl.replace(/^https?:\/\//,'').replace(/\/$/,'')}
function vCmp(a,b){const pa=(a+'').split('.').map(Number),pb=(b+'').split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){const x=pa[i]||0,y=pb[i]||0;if(x!==y)return x-y}return 0}
function checkForUpdate(){
  fetch(UPDATE_URL,{cache:'no-store'}).then(r=>r.json()).then(d=>{
    if(vCmp(d.version,APP_VERSION)>0){
      // On HTTPS/PWA: trigger SW update — auto-reload will follow via controllerchange/message
      if(location.protocol==='https:'&&'serviceWorker' in navigator){
        navigator.serviceWorker.ready.then(function(reg){if(reg)reg.update()}).catch(function(){});
        // Also show banner as fallback in case SW update takes long
        setTimeout(function(){if(vCmp(d.version,APP_VERSION)>0)showUpdateBanner(d)},8000);
      } else {
        showUpdateBanner(d);
      }
    }
  }).catch(()=>{/* offline or error — silent */});
}
// PWA: auto-update via Service Worker
var _swReloading=false;
function _swAutoReload(){
  if(_swReloading)return;_swReloading=true;
  showToast(CFG.lang==='en'?'Updating the app...':'Se actualizeaza aplicatia...');
  setTimeout(function(){window.location.reload()},1500);
}
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message',function(e){
    if(e.data&&e.data.type==='UPDATE_AVAILABLE')_swAutoReload();
  });
  navigator.serviceWorker.addEventListener('controllerchange',function(){
    if(document.visibilityState==='visible')_swAutoReload();
  });
}
// 0.30 (D3) - verificarea automata a versiunii la pornire e o setare a calculatorului (CFG.update_check_auto, protectedKeys),
// pornita implicit; butonul „Cauta o versiune noua” merge oricum. Cererea de actualizare a service worker-ului (inainte, la incarcarea
// scriptului, cand CFG nu era inca citit) pleaca acum tot de aici, deci tot dupa setare. Pagina Securitate o descrie din aceeasi functie.
function updateCheckAuto(){return CFG.update_check_auto!==false}
function _updateCheckStartup(){
  if(!updateCheckAuto())return;
  checkForUpdate();
  if('serviceWorker' in navigator)navigator.serviceWorker.ready.then(function(reg){if(reg)reg.update().catch(function(){})}).catch(function(){});
}
function showUpdateBanner(d){
  if(document.getElementById('update-banner'))return;
  const cl=Array.isArray(d.changelog)?d.changelog.join(' • '):'';
  const b=document.createElement('div');b.id='update-banner';
  /* D5a: asezarea bannerului e regula #update-banner din styles.css */
  var isHttps=location.protocol==='https:';
  var isEN=CFG.lang==='en';
  var actionBtn=isHttps
    ?(isEN?'<button class="btn bp bsm" onclick="forceUpdatePWA()">Update now</button>':'<button class="btn bp bsm" onclick="forceUpdatePWA()">Actualizeaza acum</button>')
    :(isEN?'<button class="btn bp bsm" onclick="downloadUpdate('+_jsArg(d.url)+','+_jsArg(d.version)+')">Download now</button>':'<button class="btn bp bsm" onclick="downloadUpdate('+_jsArg(d.url)+','+_jsArg(d.version)+')">Descarca acum</button>');
  b.innerHTML=(isEN?'<div class="iub-f1-mw200"><strong>New version available (v'+esc(d.version)+')</strong>':'<div class="iub-f1-mw200"><strong>Versiune noua disponibila (v'+esc(d.version)+')</strong>')+
    (cl?' — <span class="iub-fs12">'+esc(cl)+'</span>':'')+
    '</div><div class="iub-dflex-g6-fsh0">'+
    actionBtn+
    '<button class="btn bo bsm" onclick="dismissUpdate()">&times;</button></div>';
  const mn=document.getElementById('app-mn');
  if(mn)mn.insertBefore(b,mn.firstChild);
  else document.body.insertBefore(b,document.body.firstChild);
}
function forceUpdatePWA(){
  showToast(CFG.lang==='en'?'Updating...':'Se actualizeaza...');
  if('serviceWorker' in navigator){
    navigator.serviceWorker.ready.then(function(reg){
      if(reg)reg.update().then(function(){
        // Give SW time to install, then force reload (guarded)
        setTimeout(function(){if(!_swReloading){_swReloading=true;window.location.reload()}},2000);
      }).catch(function(){_swAutoReload()});
    }).catch(function(){_swAutoReload()});
  } else {
    window.location.reload();
  }
}
async function downloadUpdate(url,version){
  showToast(CFG.lang==='en'?'Downloading the update...':'Se descarca actualizarea...');
  try{
    var response=await fetch(url,{cache:'no-store'});
    if(!response.ok)throw new Error('HTTP '+response.status);
    var newHTML=await response.text();
    if(newHTML.length<1000||!newHTML.includes('APP_VERSION')){throw new Error('Continut invalid')}
    // Get current filename for download
    var curName=COUNTRY.app.htmlFileName;
    try{var pp=decodeURIComponent(location.pathname.split('/').pop()||'');if(pp&&pp.endsWith('.html'))curName=pp}catch(e){}
    saveAs(new Blob([newHTML],{type:'text/html;charset=utf-8'}),curName);
    dismissUpdate();showUpdateSuccess(version,curName);
  }catch(err){
    showToast(CFG.lang==='en'?'Download failed. Check your connection.':'Eroare la descarcare. Verifica conexiunea.');
  }
}
function showUpdateSuccess(version,fname){
  var banner=document.getElementById('update-banner');if(banner)banner.remove();
  var b=document.createElement('div');b.id='update-success';
  /* D5a: regula #update-success din styles.css */
  var isEN=CFG.lang==='en';
  b.innerHTML=isEN?'<strong>\u2713 Version '+esc(version)+' has been downloaded!</strong><br>'+
    '<span class="ius-fs12"><strong>Next steps:</strong><br>'+
    '1. Find the file <strong>'+esc(fname)+'</strong> in the <strong>Downloads</strong> folder<br>'+
    '2. Copy it OVER the old file in the app folder<br>'+
    '3. Close this page and reopen the file</span><br>'+
    '<span class="ius-fs11-cok">Your data is safe — it is stored in the browser, not in the file.</span><br>'+
    '<span class="ius-fs11-cinfo">Or, simpler: open <a href="'+COUNTRY.app.homeUrl+'" target="_blank" class="ius-cinfo-b700">'+_appHomeLabel()+'</a> directly — it updates automatically!</span>'
    :'<strong>\u2713 Versiunea '+esc(version)+' s-a descarcat!</strong><br>'+
    '<span class="ius-fs12"><strong>Pasii urmatori:</strong><br>'+
    '1. Cauta fisierul <strong>'+esc(fname)+'</strong> in folderul <strong>Downloads</strong><br>'+
    '2. Copiaza-l PESTE fisierul vechi din folderul aplicatiei<br>'+
    '3. Inchide aceasta pagina si redeschide fisierul</span><br>'+
    '<span class="ius-fs11-cok">Datele tale sunt in siguranta — sunt stocate in browser, nu in fisier.</span><br>'+
    '<span class="ius-fs11-cinfo">Sau mai simplu: deschide direct <a href="'+COUNTRY.app.homeUrl+'" target="_blank" class="ius-cinfo-b700">'+_appHomeLabel()+'</a> — se actualizeaza automat!</span>';
  var mn=document.getElementById('app-mn');
  if(mn)mn.insertBefore(b,mn.firstChild);
  else document.body.insertBefore(b,document.body.firstChild);
}
function dismissUpdate(){
  const b=document.getElementById('update-banner');if(b)b.remove();
}
async function checkForUpdateManual(e){
  const btn=e?e.currentTarget:null;
  if(btn){btn.disabled=true;btn._h=btn.innerHTML;btn.innerHTML=ico('hourglass','solo')}
  try{
    const r=await fetch(UPDATE_URL+'?t='+Date.now(),{cache:'no-store'});
    const d=await r.json();
    if(vCmp(d.version,APP_VERSION)>0){showUpdateBanner(d)}
    else{showToast(CFG.lang==='en'?'\u2713 The app is up to date (v'+APP_VERSION+')':'\u2713 Aplicatia este la zi (v'+APP_VERSION+')')}
  }catch(err){showToast(CFG.lang==='en'?'Could not check: '+(err.message||err.name||'unknown error'):'Nu s-a putut verifica: '+(err.message||err.name||'eroare necunoscuta'))}
  finally{if(btn){btn.disabled=false;btn.innerHTML=btn._h||ico('refresh-cw','solo')}}
}

function checkEmptyDB(){
  if(CFG.setup_complete)return;
  const hadData=localStorage.getItem(LSP+'had_data');
  if(hadData==='true'){
    setTimeout(()=>{
      showEmptyDBWarning();
    },500);
  }
}
function showEmptyDBWarning(){
  const d=document.createElement('div');d.id='empty-db-warning';
  /* D5a: regula #empty-db-warning din styles.css */
  var isEN=CFG.lang==='en';
  d.innerHTML='<div class="ied-bgcard-r16-p32-xw480-w90p-boxsshL">'+
    '<div class="ied-tacenter-mb16"><span class="ied-fs48">'+ico('triangle-alert','solo')+'</span></div>'+
    (isEN?'<h2 class="ied-calarm-tacenter-m0_0_12">The database is empty</h2>':'<h2 class="ied-calarm-tacenter-m0_0_12">Baza de date este goala</h2>')+
    (isEN?'<p class="ied-ctxt-fs14-lh16-m0_0_8">The app detected that you had data before, but the database is now empty. This can happen if:</p>':'<p class="ied-ctxt-fs14-lh16-m0_0_8">Aplicatia a detectat ca ai avut date anterior, dar acum baza de date este goala. Acest lucru se poate intampla daca:</p>')+
    '<ul class="ied-ctxt-fs13-lh18-m0_0_16-pl20">'+
    (isEN?'<li>You moved the file to another folder</li>':'<li>Ai mutat fisierul in alt folder</li>')+
    (isEN?'<li>The browser cleared its data (Clear Cache)</li>':'<li>Browser-ul a sters datele (Clear Cache)</li>')+
    (isEN?'<li>You reinstalled the browser</li></ul>':'<li>Ai reinstalat browser-ul</li></ul>')+
    (isEN?'<p class="ied-cok-fs13-b600-m0_0_16">'+ico('save')+'If you have a saved JSON backup, you can load it now without losing anything.</p>':'<p class="ied-cok-fs13-b600-m0_0_16">'+ico('save')+'Daca ai un backup JSON salvat, il poti incarca acum fara sa pierzi nimic.</p>')+
    '<div class="ied-dflex-g10-jccenter-fwwrap">'+
    (isEN?'<button onclick="document.getElementById(\'empty-db-warning\').remove();impAll()" class="btn bp">'+ico('folder')+'Load a backup</button>':'<button onclick="document.getElementById(\'empty-db-warning\').remove();impAll()" class="btn bp">'+ico('folder')+'Incarca un backup</button>')+
    (isEN?'<button onclick="document.getElementById(\'empty-db-warning\').remove();if(window.showOpenFilePicker)syncReadFile();else impAll()" class="btn bw">'+ico('file-text')+'Load the sync file</button>':'<button onclick="document.getElementById(\'empty-db-warning\').remove();if(window.showOpenFilePicker)syncReadFile();else impAll()" class="btn bw">'+ico('file-text')+'Incarca fisierul de sincronizare</button>')+
    (isEN?'<button onclick="document.getElementById(\'empty-db-warning\').remove()" class="btn bo">Start from scratch</button>':'<button onclick="document.getElementById(\'empty-db-warning\').remove()" class="btn bo">Incepe de la zero</button>')+
    '</div></div>';
  document.body.appendChild(d);
}

// ═══ AUTO-BACKUP LA UPGRADE ═══
async function checkUpgradeBackup(){
  const lastVer=localStorage.getItem(LSP+'last_version');
  // v14.0 - rulare temporara a unei versiuni MAI VECHI decat ultima deschisa (cache-ul HTTP de 10 minute al
  // GitHub Pages servea copia veche imediat dupa o actualizare, 27.09.2026): nu e „upgrade reusit”, nu se face
  // snapshot (cel de dinaintea versiunii noi exista deja, iar unul nou ar purta eticheta versiunii pe care NU o
  // contine) si „ultima versiune rulata” ramane cea mare, ca sa nu se repete snapshot-ul cand revine cea noua.
  if(lastVer&&vCmp(lastVer,APP_VERSION)>0){showOlderVersionNotice(lastVer);return}
  localStorage.setItem(LSP+'last_version',APP_VERSION);
  if(!lastVer)return; // prima rulare, nu exista date vechi
  if(lastVer===APP_VERSION)return; // aceeasi versiune
  // Versiune diferita — facem backup automat
  try{
    // v13.96 (G-42) - gaAll: cu ga() backup-ul pierdea tombstone-urile si o restaurare reinvia stergerile la primul merge.
    // v13.99 - INTAI curatarea (pe chei, fara sa incarce nimic), APOI snapshot-ul. Curatarea din v13.96 rula
    // dupa snapshot si cu getAll() pe 'config': la prima ei rulare, cu 82 de backup-uri vechi (1,4 GB) in
    // store, le incarca pe toate PESTE baza intreaga ca obiecte + sirul JSON + inca un sir JSON indentat
    // intr-un Blob pe care nu-l folosea nimeni — „Out of Memory” in aplicatia instalata.
    await _pruneAutoBackups(2);
    const d={};for(const s of ST){if(s==='config')continue;d[s]=await gaAll(s)}
    const out={version:lastVer,upgraded_to:APP_VERSION,auto_backup:true,exported:new Date().toISOString(),config:cfgForExport(),...d};
    // Salvam in IndexedDB un backup intern (nu cerem file picker); se pastreaza ultimele 3, se descarca din
    // Configurare → Date & Backup (v13.96, G-42).
    await pt('config',{id:'_auto_backup_'+lastVer,type:'auto_backup',version:lastVer,date:new Date().toISOString(),data:JSON.stringify(out)},true);
    // 0.24 - migrarea codurilor ATC (backup.js), DUPA ce copia automata s-a salvat: fara copie, starea nu devine 'pending'.
    var _atc=null;
    if(typeof atcMigrateStartup==='function'&&_atcMigState()!=='done'){_atcMigState('pending');_atc=await atcMigrateStartup()}
    // 0.27 (3) - golirea inregistrarilor sterse de dinainte de 0.27 (backup.js), tot DUPA copia automata
    var _tomb=null;
    if(typeof tombMigrateStartup==='function'&&_tombMigState()!=='done'){_tombMigState('pending');_tomb=await tombMigrateStartup()}
    // 0.40 M4 (D6b) - cheile salvate in engleza → cheia romaneasca (backup.js), tot DUPA copia automata
    var _seed=null;
    if(typeof seedMigrateStartup==='function'&&_seedMigState()!=='done'){_seedMigState('pending');_seed=await seedMigrateStartup()}
    // 1.0 D1 (2b Fable): la trecerea la 1.0, o singura data — cate inregistrari de consum ale celor trei coduri al caror DDD parenteral e acum mai mare
    // (deci DDD-ul lor scade) au calea IV; nicio schimbare automata (o cale „IV” pusa de un import fara coloana de cale nu se poate deosebi)
    var _ddd=null;
    if(typeof dddIvCheck==='function'&&vCmp(lastVer,'1.0')<0&&vCmp(APP_VERSION,'1.0')>=0){try{_ddd=await dddIvCheck()}catch(e){}}
    showUpgradeNotice(lastVer,_atc,_tomb,_seed,_ddd);
  }catch(e){console.error('Auto-backup failed:',e)}
}
// v13.99 - curatarea backup-urilor automate pe CHEI (getAllKeys + delete), fara sa incarce nicio valoare:
// raman cele mai noi `keep` (dupa versiune, vCmp), restul se sterg definitiv (nu se sincronizeaza, deci
// fara tombstone). Ruleaza si la fiecare pornire, in fundal: cine a ramas cu zeci de backup-uri din
// versiunile fara curatare (v11.6 → v13.95) scapa de ele la prima pornire, nu abia la urmatoarea actualizare.
async function _pruneAutoBackups(keep){
  try{
    var keys=(await _idbGetAllKeys('config')).filter(_isAutoBackupKey);
    keys.sort(function(a,b){return vCmp(b.slice(13),a.slice(13))});   // '_auto_backup_' are 13 caractere
    var n=0;for(var i=keep;i<keys.length;i++){await _idbHardDelete('config',keys[i]);n++}
    if(n)console.info('[CPIAAM] Backup-uri automate vechi sterse: '+n+' (raman '+Math.min(keep,keys.length)+').');
    return n;
  }catch(e){console.warn('Auto-backup prune:',e);return 0}
}
function showOlderVersionNotice(lastVer){
  const d=document.createElement('div');d.id='upgrade-notice';
  d.className='inb-older';   // D5a: regula #upgrade-notice.inb-older din styles.css
  var isEN=CFG.lang==='en';
  d.innerHTML='<div class="iun-f1"><strong>'+(isEN?'You are running v'+esc(APP_VERSION)+', but v'+esc(lastVer)+' was already opened on this computer':'Rulezi v'+esc(APP_VERSION)+', desi pe acest calculator a fost deja deschisa v'+esc(lastVer))+'</strong> — '+
    (isEN?'the browser served an older copy from its cache. The newer version loads at the next start, or press “Update now” when the banner appears. Your data was not touched.':'browserul a servit o copie mai veche din cache. Versiunea noua se incarca la urmatoarea deschidere, sau apasa „Actualizeaza acum” cand apare bannerul. Datele tale nu au fost atinse.')+'</div>'+
    '<button class="btn bo bsm" onclick="document.getElementById(\'upgrade-notice\').remove()">&times;</button>';
  const mn=document.getElementById('app-mn');if(mn)mn.insertBefore(d,mn.firstChild);
}
// 0.25 (4) - o singura data, la pornirea in care cheia a fost mutata din configurare pe calculator (textul: aiKeyMovedNote)
function showAiKeyMovedNotice(m){
  var t=aiKeyMovedNote(m,CFG.lang==='en');if(!t)return;
  const d=document.createElement('div');d.id='aikey-notice';
  /* D5a: regula #aikey-notice din styles.css */
  d.innerHTML='<div class="iak-f1"><strong>'+ico('lock')+'</strong><span id="aikey-notice-t"></span></div><button class="btn bo bsm" onclick="document.getElementById(\'aikey-notice\').remove()">&times;</button>';
  d.querySelector('#aikey-notice-t').textContent=t;
  const mn=document.getElementById('app-mn');if(mn)mn.insertBefore(d,mn.firstChild);
}
function showUpgradeNotice(fromVer,atcMig,tombMig,seedMig,dddIv){
  const d=document.createElement('div');d.id='upgrade-notice';
  d.className='inb-upgrade';   // D5a: regula #upgrade-notice.inb-upgrade din styles.css
  var isEN=CFG.lang==='en';
  d.innerHTML=(isEN?'<div class="iun-f1"><strong>'+ico('check')+'Upgrade successful: v'+esc(fromVer)+' &#8594; v'+esc(APP_VERSION)+'</strong>':'<div class="iun-f1"><strong>'+ico('check')+'Upgrade reusit: v'+esc(fromVer)+' &#8594; v'+esc(APP_VERSION)+'</strong>')+
    (isEN?' — An automatic backup of your data was created (Settings &#8594; Files &amp; Backup &#8594; automatic backups). ':' — Un backup automat al datelor tale a fost creat (Configurare &#8594; Fisiere si backup &#8594; backup-uri automate). ')+
    (isEN?'<span class="iun-fs12-op8">We recommend also saving a manual backup (Settings &#8594; Backup).</span></div>':'<span class="iun-fs12-op8">Recomandam sa salvezi si un backup manual (Configurare &#8594; Backup).</span></div>')+
    '<button class="btn bo bsm" onclick="document.getElementById(\'upgrade-notice\').remove()">&times;</button>';
  // 0.24 - numarul inregistrarilor cu coduri ATC corectate (backup.js, atcMigNote), o singura data: aici, la actualizare
  var _atcT=(atcMig&&typeof atcMigNote==='function')?atcMigNote(atcMig,isEN):'';
  if(_atcT&&d.firstChild){var _ax=document.createElement('div');_ax.id='upgrade-atc';_ax.style.marginTop='4px';_ax.textContent=_atcT;d.firstChild.appendChild(_ax)}
  // 0.27 (3) - inregistrarile sterse golite la aceasta pornire, doar cand numarul e mai mare ca zero (decizia B)
  var _tombT=(tombMig&&typeof tombMigNote==='function')?tombMigNote(tombMig,isEN):'';
  if(_tombT&&d.firstChild){var _tx=document.createElement('div');_tx.id='upgrade-tomb';_tx.style.marginTop='4px';_tx.textContent=_tombT;d.firstChild.appendChild(_tx)}
  // 0.40 M4 - valorile aduse la cheia romaneasca, doar cand s-a schimbat ceva
  var _seedT=(seedMig&&typeof seedMigNote==='function')?seedMigNote(seedMig,isEN):'';
  if(_seedT&&d.firstChild){var _sx=document.createElement('div');_sx.id='upgrade-seed';_sx.style.marginTop='4px';_sx.textContent=_seedT;d.firstChild.appendChild(_sx)}
  // 1.0 D1 (2b Fable): randul cu inregistrarile IV ale celor trei coduri, doar cu N > 0
  var _dddT=(dddIv&&typeof dddIvNote==='function')?[dddIvNote(dddIv,isEN),(typeof dddAmfoNote==='function')?dddAmfoNote(dddIv,isEN):''].filter(Boolean).join(' '):'';   // 1.0 D6 (c): + amfotericina B fara forma
  if(_dddT&&d.firstChild){var _dx=document.createElement('div');_dx.id='upgrade-ddd';_dx.style.marginTop='4px';_dx.textContent=_dddT;d.firstChild.appendChild(_dx)}
  const mn=document.getElementById('app-mn');
  if(mn)mn.insertBefore(d,mn.firstChild);
}

(async()=>{
  // 1.2 (PLAN_TEME) - tema si meniul se pun pe <html> inainte de orice: ecranul de incarcare si wizard-ul (prima pornire) au deja culorile
  // alese pe acest calculator sau implicitele (fara asta ar aparea valorile de pana la teme, din :root). Dupa incarcarea configurarii, mai jos.
  try{var _th0=localStorage.getItem(LSP+'theme'),_mn0=localStorage.getItem(LSP+'theme_menu');A.theme=themeId(_th0);A.menuTheme=themeMenu(_mn0);
    document.documentElement.setAttribute('data-theme',A.theme);document.documentElement.setAttribute('data-menu',A.menuTheme)}catch(e){}
  // 0.29 (5) - singura conexiune care ramane deschisa: santinela ferestrei. Celelalte se inchid dupa tranzactia lor (_txClose, core.js);
  // fara una deschisa, o fereastra n-ar mai afla de stergerea bazei (resetul complet facut din alta fereastra: onversionchange -> _dbGone,
  // 0.27) si ar recrea-o goala la urmatoarea scriere. O conexiune in plus nu incetineste nimic (miile de conexiuni o faceau).
  try{window._dbSentinel=await odb()}catch(e){console.error('DB init error:',e)}
  try{await windowRegister()}catch(e){}   // 1.3: asteapta un import CPIAAM in curs in alta fereastra (sync.js), inainte de a citi configurarea
  // Stocare PERSISTENTA: fara apelul asta, IndexedDB e best-effort si browserul o poate
  // EVACUA sub presiune de disc sau dupa neutilizare indelungata — pierdere totala de date,
  // fara avertisment, pentru userii care nu au fisier de sincronizare. Apelul nu deschide
  // niciun dialog in Chrome/Edge (se acorda pe euristici); refuzul nu strica nimic.
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().then(function(g){console.info('[CPIAAM] Stocare persistenta: '+(g?'acordata':'refuzata — datele raman best-effort'))})}catch(e){}
  const _cfgMain=await _cfgLoadMain();const configs=_cfgMain?[_cfgMain]:[];   // v13.99 doar inregistrarea de configurare, nu si backup-urile automate
  // A2-11 - ecranul de incarcare se ascunde DUPA prima randare, nu inainte de ea.
  // Pana acum disparea imediat ce se citea configurarea, dar aplicatia devine vizibila abia
  // dupa render(), care face 17 citiri din baza si construieste graficele. Intre cele doua
  // momente fereastra ramanea complet ALBA — exact ce reclama userul: „se incarca", apoi alb,
  // apoi aplicatia. Nu face pornirea mai rapida, dar elimina intervalul in care pare blocata.
  const _hideLoader=function(){var l=document.getElementById('app-loading');if(l)l.style.display='none'};
  const lsSetup=localStorage.getItem(LSP+'setup_complete')==='true';
  if((configs.length>0&&configs[0].setup_complete)||lsSetup){
    // If localStorage says setup is complete but IDB doesn't have config yet, reload config
    if(lsSetup&&(configs.length===0||!configs[0].setup_complete)){try{await loadCfg()}catch(e){}}

    await loadCfg();
    // 0.25 (4) - cheia API ramasa in configurare trece pe calculator (aiKeyMigrateFromCfg, config.js); configurarea se rescrie fara ea
    var _aiKeyMig=null;try{_aiKeyMig=(typeof aiKeyMigrateFromCfg==='function')?aiKeyMigrateFromCfg():null;if(_aiKeyMig)await saveCfg()}catch(e){console.warn('AI key move:',e)}
    // v13.96 (G-20) - snapshot-ul initial al elementelor de configurare se ia DUPA incarcare; luat inainte,
    // prima editare de dupa pornire nu primea marca de timp si nu se propaga la merge.
    if(typeof _cfgStampChanged==='function'){_cfgSnap=null;_cfgStampChanged()}
    // Dark mode: prefer localStorage (per-browser) over CFG (synced)
    var lsDark=localStorage.getItem(LSP+'dark_mode');
    A.darkMode=lsDark!==null?lsDark==='true':!!CFG.dark_mode;
    // 1.2 (PLAN_TEME) - tema si meniul, la fel: localStorage (pe browser), altfel CFG, altfel implicitele; applyDark le pune pe <html>
    var lsTh=localStorage.getItem(LSP+'theme'),lsMn=localStorage.getItem(LSP+'theme_menu');
    A.theme=themeId(lsTh!==null?lsTh:CFG.theme);A.menuTheme=themeMenu(lsMn!==null?lsMn:CFG.theme_menu);
    applyDark();
    updateMO();
    document.getElementById('btn-lang').textContent=CFG.lang==='en'?'EN':'RO';
    if(typeof tbTitles==='function')tbTitles();   // 1.0 G5 (2a): titlurile barei de sus in limba interfetei
    localStorage.setItem(LSP+'had_data','true');
    document.getElementById('app-sb').style.display='flex';
    document.getElementById('app-mn').style.display='block';
    updateSidebar();updateSyncIndicator();updateUserPill();applySbCollapse();_sbGroupsInit();
    // 1.0 G0-d (N1): prima pornire dupa un import din wizard: bara pe cel mai recent an cu date din fisier (importMarks, backup.js)
    if(typeof importYearTake==='function'){var _iy=importYearTake();if(_iy)A.year=_iy}
    document.getElementById('ys').value=A.year;
    if(typeof demoBandRefresh==='function')demoBandRefresh();   // 1.0 G0-d (N3)
    await checkUpgradeBackup();
    // 0.24 - reincercarea migrarii codurilor ATC ramase 'pending' de la o pornire anterioara (backup.js); INAINTE de randare si de
    // merge, ca nimic sa nu editeze o inregistrare in timp ce migrarea o rescrie. Mesajul apare doar daca s-a schimbat ceva.
    if(typeof atcMigrateStartup==='function'&&!_atcMigRan){try{var _atcR=await atcMigrateStartup();if(_atcR&&_atcR.n)showToast(atcMigNote(_atcR,CFG.lang==='en'))}catch(e){}}
    // 0.27 (3) - la fel, golirea inregistrarilor sterse ramasa 'pending' (backup.js)
    if(typeof tombMigrateStartup==='function'&&!_tombMigRan){try{var _tombR=await tombMigrateStartup();if(_tombR&&_tombR.n)showToast(tombMigNote(_tombR,CFG.lang==='en'))}catch(e){}}
    // 0.40 M4 - la fel, cheile salvate in engleza ramase 'pending' (backup.js)
    if(typeof seedMigrateStartup==='function'&&!_seedMigRan){try{var _seedR=await seedMigrateStartup();if(_seedR&&(_seedR.n||_seedR.cfg))showToast(seedMigNote(_seedR,CFG.lang==='en'))}catch(e){}}
    // Asteptam prima randare, apoi ascundem ecranul de incarcare. try/finally: daca randarea
    // esueaza, loader-ul TREBUIE sa dispara oricum — altfel aplicatia pare blocata definitiv.
    try{await render()}catch(e){console.error('Prima randare a esuat:',e)}finally{_hideLoader()}
    if(_aiKeyMig&&!_aiKeyMig.empty)showAiKeyMovedNotice(_aiKeyMig);
    // Restore file handles from IndexedDB (persists across refresh/close)
    // v12.49 fix: also run initial merge — otherwise new data written by other PCs
    // since last poll seed is missed until file changes again.
    restoreFileHandle().then(async ()=>{
      updateSyncIndicator();
      if(typeof migGuideStartup==='function')migGuideStartup();   // 1.3: dupa importul unui backup CPIAAM din wizard, pasii care au ramas (dupa ce se stie daca e un fisier legat)
      if(_fileHandle){
        try{await _importFromHandle(_fileHandle,true)}catch(e){console.warn('Startup merge failed:',e)}
        // 0.25 (4) - fisierul comun se rescrie imediat fara cheie (altfel ar mai sta in el pana la urmatoarea modificare)
        if(_aiKeyMig&&!_aiKeyMig.empty){try{await syncWrite()}catch(e){console.warn('AI key move, sync write:',e)}}
        startSyncPoll();
      }
    });
    abInit();   // „De cand ai lipsit” (dash_absent.js): ora ultimei folosiri, dupa prima afisare
    restoreAttDirHandle();
    _migrateDeseuriToHA().catch(function(){});
    if(typeof _purgeIaamDomiciliu==='function')_purgeIaamDomiciliu().catch(function(){});   // v13.95 (G-64)
    setTimeout(function(){_pruneAutoBackups(3).catch(function(){})},1500);   // v13.99 curata backup-urile automate acumulate
    setTimeout(buildNotifications,3000);
    // v13.97 (G-51) - sabloanele de raportari fara instante pe anul curent primesc instantele la pornire.
    // 1.0 G5-j: si pentru anul calendaristic curent, cand bara e pe alt an. Dupa un import, prima pornire pune bara pe cel mai recent an cu date
    // din fisier (N1, importYearTake), deci instantele anului curent (termenele depasite din clopotel si din caseta de alarme) se generau abia
    // la pornirea urmatoare: masurat pe demo la 15.02.2027, 17 notificari dupa import, 24 dupa reincarcare (137 -> 201 de termene).
    setTimeout(function(){if(typeof _calEnsureInstancesForYear!=='function')return;
      var cy=+todayISO().slice(0,4),ys=[A.year];if(cy!==A.year)ys.push(cy);
      ys.reduce(function(p,y){return p.then(function(t){return _calEnsureInstancesForYear(y).then(function(n){return t+(n||0)})})},Promise.resolve(0))
        .then(function(n){if(n)buildNotifications()}).catch(function(){})},2500);
    setTimeout(_updateCheckStartup,4000);   // 0.30 (D3) - doar cu setarea pornita
    setTimeout(_updateInstallBtn,500);
  } else {
    _hideLoader();
    checkEmptyDB();
    showWizard();
  }
})()
</script>

</body>
