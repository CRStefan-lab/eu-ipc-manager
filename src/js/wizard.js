// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Setup Wizard
// ═════════════════════════════════════════════════════════════

// SETUP WIZARD (cerinta 10)
// ═══════════════════════════════════════════════════════════════
var WZ={hospital_name:'',cpiaam_name:COUNTRY.app.unitName,sections:[],personnel:[],author_name:'',file_location:'browser',_filePicked:false,_filePickedName:'',_attDirPicked:false,_attDirName:''};

function showWizard(){
  // 1.2 - ce s-a scris in primul pas inainte de alegerea limbii (wizSetLang reincarca pagina)
  try{var _d=JSON.parse(sessionStorage.getItem(LSP+'wz_draft')||'null');if(_d){WZ.hospital_name=_d.h||'';WZ.cpiaam_name=_d.c||WZ.cpiaam_name}sessionStorage.removeItem(LSP+'wz_draft')}catch(e){}
  document.getElementById('wiz-ov').style.display='flex';
  document.getElementById('app-sb').style.display='none';
  document.getElementById('app-mn').style.display='none';
  renderWizStep(1);
}
// 1.2 - limba aleasa in primul pas. Nicio configurare nu e inca salvata (wizard-ul o scrie la sfarsit), deci pagina se reincarca si
// CFG se construieste de la inceput in limba aleasa, cu listele implicite in limba ei. Ce s-a scris deja in pas trece prin sessionStorage.
function wizSetLang(l){
  if(l===CFG.lang)return;
  var h0=document.getElementById('wz-hosp'),c0=document.getElementById('wz-cpiaam');
  // wizard-ul rulat din nou (configurare deja salvata): doar limba interfetei, listele existente raman ale spitalului
  if(CFG.setup_complete){if(h0)WZ.hospital_name=h0.value;if(c0)WZ.cpiaam_name=c0.value;CFG.lang=l;updateMO();saveCfg();updateLangUI();renderWizStep(1);return}
  try{localStorage.setItem(LSP+'boot_lang',l);
    sessionStorage.setItem(LSP+'wz_draft',JSON.stringify({h:h0?h0.value:WZ.hospital_name,c:c0?c0.value:WZ.cpiaam_name}))}catch(e){}
  location.reload();
}
function hideWizard(){
  document.getElementById('wiz-ov').style.display='none';
  document.getElementById('app-sb').style.display='flex';
  document.getElementById('app-mn').style.display='block';
}
async function wizSkipImport(){
  // Try File System Access API first, fallback to file input
  if(window.showOpenFilePicker){
    const _wOpts={types:[{description:'JSON',accept:{'application/json':['.json']}}]};
    const _wSh=await loadFileHandle().catch(()=>null);if(_wSh)_wOpts.startIn=_wSh;
    window.showOpenFilePicker(_wOpts).then(async([fh])=>{
      const file=await fh.getFile();const text=await file.text();
      try{
        var _keyIn=false;try{var _raw=JSON.parse(text);_keyIn=!!(_raw&&_raw.config&&cfgLocalOnlyIn(_extractCfg0(_raw.config)).indexOf('ai_api_key')>=0)}catch(e){}   // 0.25 (4)
        // 1.3: wizard-ul rulat din nou pe o aplicatie folosita: acelasi drum ca „Incarca Backup din fisier” (spune ce inlocuieste, deconecteaza fisierul legat)
        if(CFG.setup_complete&&typeof _raw!=='undefined'&&syncFileIsMig(_raw)){hideWizard();return impAll(file)}
        // v13.96 (G-43) - acelasi drum ca impAll: migrarile de campuri, config despachetat cu _extractCfg,
        // identitatea locala (utilizator, autor) NU se ia de la colega, inregistrarile cu preserveMeta
        // (altfel toate primeau ora importului si castigau merge-ul in fata versiunilor colegei).
        const d=(typeof migrateBackupData==='function')?migrateBackupData(JSON.parse(text)):JSON.parse(text);
        var _ownN=await syncOwnFileName();   // 1.3: wizard-ul rulat din nou pe un calculator legat pastreaza fisierul lui
        if(d.config){const cfg=(typeof _extractCfg==='function')?_extractCfg(d.config):d.config;if(cfg){const keep={current_user:CFG.current_user,author_name:CFG.author_name};Object.assign(CFG,cfg);Object.keys(keep).forEach(k=>{if(keep[k])CFG[k]=keep[k]});if(!cfg._cfg_ts)delete CFG._cfg_ts}CFG.setup_complete=true;await saveCfg(true)}   // 0.29 (1) fara marcaje noi; marcile din backup sau niciuna
        // Import all data stores
        const storeMap={ia:'iaam',au:'autocontrol',de:'deseuri',bi:'biocide',pp:'pps',docs:'documents',terms:'deadlines',events:'events',audits:'audits',trainings:'trainings',atp:'atp',uvcheck:'uvcheck',ac:'atb_consum'};
        for(const[key,store] of Object.entries(storeMap)){if(d[key]&&!d[store])for(const r of d[key])await pt(store,r,true)}
        // Also try direct store names (from full backup)
        for(const s of ST){if(d[s]&&Array.isArray(d[s]))for(const r of d[s])await pt(s,r,true)}
        // Set file handle for future sync
        // 1.0 G0-d (N4): fisierul demo nu devine fisier de sincronizare (dupa reincarcare browserul ar cere permisiunea de scriere in el,
        // iar aplicatia ar scrie in fisierul demo). Un backup real se leaga ca pana acum.
        const _im=importMarks(d);
        // G0 (13.12.2026) - fisierul altei aplicatii (backup-ul sau fisierul de sincronizare CPIAAM Management: calea de trecere, Securitate §10) se
        // incarca, dar nu devine fisier de sincronizare, ca demo-ul: altfel IPC Manager ar scrie in el, iar calculatoarele celeilalte aplicatii ar lua datele.
        var _wOwn=(typeof syncFileOwner==='function'&&typeof _raw!=='undefined')?syncFileOwner(_raw):'unknown',_wForeign=_wOwn==='other'||_wOwn==='newer';
        if(!_im.demo&&!_wForeign){_fileHandle=fh;CFG.sync_file_name=fh.name;await saveCfg();await saveFileHandle(fh)}else{if(_wOwn==='other')CFG.sync_file_name=_ownN;await saveCfg()}   // 1.3: numele fisierului altei aplicatii, venit cu configurarea, nu ramane (unul in format mai nou ramane numit, G0)
        if(typeof _raw!=='undefined'&&syncFileIsMig(_raw))localStorage.setItem(LSP+'mig_guide','1');   // 1.3: pasii ramasi, la prima pornire (init.js)
        localStorage.setItem(LSP+'had_data','true');
        localStorage.setItem(LSP+'setup_complete','true');
        alert(_M('Date importate cu succes!')+(_wForeign?'\n\n'+wizForeignNote(_raw,CFG.lang==='en'):'')+(_keyIn?'\n\n'+aiKeyIgnoredNote(CFG.lang==='en'):''));location.reload();
      }catch(e){errAlert(e,'Importul nu a reusit. Datele existente nu au fost modificate.','The import failed. Existing data was left unchanged.')}
    }).catch(e=>{if(e.name!=='AbortError')errAlert(e,'Nu am putut citi fisierul.','Could not read the file.')});
  }else{
    // Fallback: file input
    const inp=document.createElement('input');inp.type='file';inp.accept='.json';
    inp.onchange=async e=>{const f=e.target.files[0];if(!f)return;
      try{
        let d=JSON.parse(await f.text());var _migF=syncFileIsMig(d),_ownN=await syncOwnFileName();
        if(CFG.setup_complete&&_migF){hideWizard();return impAll(f)}   // 1.3 (ca mai sus)
        var _keyIn=!!(d&&d.config&&cfgLocalOnlyIn(_extractCfg0(d.config)).indexOf('ai_api_key')>=0);   // 0.25 (4)
        d=(typeof migrateBackupData==='function')?migrateBackupData(d):d;   // v13.96 (G-43)
        if(d.config){const cfg=(typeof _extractCfg==='function')?_extractCfg(d.config):d.config;if(cfg){const keep={current_user:CFG.current_user,author_name:CFG.author_name};Object.assign(CFG,cfg);Object.keys(keep).forEach(k=>{if(keep[k])CFG[k]=keep[k]});if(!cfg._cfg_ts)delete CFG._cfg_ts}CFG.setup_complete=true;await saveCfg(true)}   // 0.29 (1) fara marcaje noi; marcile din backup sau niciuna
        // Import all data stores (direct names)
        for(const s of ST){if(d[s]&&Array.isArray(d[s])){await cl(s);for(const r of d[s])await pt(s,r,true)}}
        // Import short-key aliases from older backups
        const storeMap={ia:'iaam',au:'autocontrol',de:'deseuri',bi:'biocide',pp:'pps',docs:'documents',terms:'deadlines',events:'events',audits:'audits',trainings:'trainings',atp:'atp',uvcheck:'uvcheck',ac:'atb_consum',obj:'objectives',lab:'lab_isolates'};
        // 0.27 (0) - restaurare, nu editare: marcile de timp si marcajul de stergere raman cele din backup (ca la cheile lungi, mai sus)
        for(const[key,store] of Object.entries(storeMap)){if(d[key]&&Array.isArray(d[key]))for(const r of d[key])await pt(store,r,true)}
        importMarks(d);   // 1.0 G0-d (N1, N3)
        if(_migF){CFG.sync_file_name=_ownN;await saveCfg(true);localStorage.setItem(LSP+'mig_guide','1')}   // 1.3 (ca mai sus)
        localStorage.setItem(LSP+'had_data','true');
        localStorage.setItem(LSP+'setup_complete','true');
        alert(_M('Date importate cu succes!')+(_keyIn?'\n\n'+aiKeyIgnoredNote(CFG.lang==='en'):''));location.reload();
      }catch(e){errAlert(e,'Importul nu a reusit. Datele existente nu au fost modificate.','The import failed. Existing data was left unchanged.')}};
    inp.click();
  }
}

function renderWizStep(step){
  const c=document.getElementById('wiz-card');
  // v0.1 EU - wizard-ul era doar in romana; editia EU porneste in engleza (COUNTRY.app.defaultLang).
  var isEN=CFG.lang==='en';
  const steps=[1,2,3,4,5,6,7];
  const bar='<div class="wiz-steps">'+steps.map(s=>'<div class="wiz-step'+(s<step?' done':'')+(s===step?' active':'')+'"></div>').join('')+'</div>';

  if(step===1){
    c.innerHTML=bar+
      // 1.2 (comparatia cu CPIAAM 14.27) - limba se alege inainte de orice: listele implicite se creeaza in limba ei (_bootLang, config.js)
      '<div class="wz-lang"><span class="wz-lang-l">'+(isEN?'Language':'Limba')+'</span>'+
        tabBar([{id:'en',label:'English',onclick:"wizSetLang('en')"},{id:'ro',label:'Rom\u00e2n\u0103',onclick:"wizSetLang('ro')"}],CFG.lang,'pill','tb-inline')+'</div>'+
      (isEN?'<h2>Welcome!</h2><p class="wiz-sub">Set up your hospital to start working with '+esc(COUNTRY.app.name)+'.</p>':'<h2>Bun venit!</h2><p class="wiz-sub">Configureaza-ti spitalul pentru a incepe lucrul cu '+esc(COUNTRY.app.name)+'.</p>')+
      '<div class="wz-bginfobg-bd2_solid_varcin-r8-p14-mb16">'+
        (location.protocol==='https:'?
          '<button class="btn bp wz-mb10" onclick="installPWA()">'+ico('upload')+(isEN?'Install the app on this computer':'Instaleaza aplicatia pe calculator')+'</button>'+
          '<p class="wz-fs12-cinfo-lh15-m0">'+(isEN?'The app installs directly from the browser and works offline. <strong>Your data stays on your computer only</strong>; it is not sent online and no one else can access it. Colleagues share data through a common JSON file (OneDrive/Google Drive).':'Aplicatia se instaleaza direct din browser si functioneaza offline. <strong>Datele raman doar pe PC-ul tau</strong>, nu sunt trimise online si nu sunt accesibile altor persoane. Sincronizarea cu colegii se face prin fisierul JSON partajat (OneDrive/Google Drive).')+'</p>'+
          '<div class="wz-mt8"><button class="btn bo bsm" onclick="downloadApp()">'+(isEN?'or download the HTML file (fallback)':'sau descarca fisierul HTML (fallback)')+'</button></div>'
        :
          '<button class="btn bp wz-mb10" onclick="downloadApp()">'+ico('download')+(isEN?'Download the app to this computer':'Descarca aplicatia pe calculator')+'</button>'+
          '<p class="wz-fs12-cinfo-lh15-m0">'+(isEN?'Download the app and put it in a folder on your computer (ideally in OneDrive or Google Drive). For automatic updates and full offline use, open the online version: ':'Descarca aplicatia si pune-o intr-un folder pe calculator (recomandat in OneDrive sau Google Drive). Pentru update automat si functionare offline completa, foloseste versiunea online: ')+'<a href="'+COUNTRY.app.homeUrl+'" target="_blank" class="wz-cinfo">'+_appHomeLabel()+'</a></p>'
        )+
      '</div>'+
      '<div class="fg"><label>'+(isEN?'Hospital name':'Denumirea spitalului')+'</label><input id="wz-hosp" value="'+esc(WZ.hospital_name)+'" placeholder="'+(isEN?'e.g. General Hospital ...':'ex: Spitalul Municipal ...')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Name of the infection prevention and control team':'Denumirea compartimentului')+'</label><input id="wz-cpiaam" value="'+esc(WZ.cpiaam_name)+'" placeholder="'+esc(COUNTRY.app.unitName)+'"></div>'+
      '<div class="wiz-nav"><div></div><button class="btn bp" onclick="wizNext(1)">'+(isEN?'Continue':'Continua')+' &#8594;</button></div>'+
      '<div class="wz-mt20-pt16-bt1_solid_varbrd-tacenter">'+
        '<p class="wz-fs12-ctxtL-mb10">'+(isEN?'Do you already have a saved JSON backup?':'Ai deja un backup JSON salvat anterior?')+'</p>'+
        '<button class="btn bo" onclick="wizSkipImport()">'+ico('folder')+(isEN?'Skip setup \u2014 Load saved data':'Sari peste wizard \u2014 Incarca datele salvate')+'</button>'+
      '</div>';
  }
  else if(step===2){
    let rows=WZ.sections.map((s,i)=>
      '<tr><td><input id="wz-sn-'+i+'" value="'+esc(s.name)+'" class="wz-w100p-p4_6-bd1_solid_varbrd-r4-fs12"></td>'+
      '<td><input id="wz-sc-'+i+'" value="'+esc(s.code||'')+'" class="wz-w100p-p4_6-bd1_solid_varbrd-r4-fs12-tac-w60"></td>'+
      '<td><select id="wz-st-'+i+'" class="wz-p3-bd1_solid_varbrd-r4-fs11"><option value="sectie"'+((s.type||'sectie')!=='compartiment'?' selected':'')+'>'+(isEN?'Ward':'Sectie')+'</option><option value="compartiment"'+((s.type||'sectie')==='compartiment'?' selected':'')+'>'+(isEN?'Unit':'Compartiment')+'</option></select></td>'+
      '<td><input type="number" id="wz-sb-'+i+'" value="'+esc(s.beds||0)+'" min="0" class="wz-w60-p4_6-bd1_solid_varbrd-r4-fs12-tar"></td>'+
      '<td><button onclick="collectWzSec();WZ.sections.splice('+i+',1);renderWizStep(2)" title="'+T('btn_delete')+'" class="wz-bgnone-bdnone-curpointer-fs14">'+ico('trash-2','solo')+'</button></td></tr>').join('');
    c.innerHTML=bar+
      (isEN?'<h2>Add the hospital wards</h2><p class="wiz-sub">Pick a template or add them one by one.</p>':'<h2>Adauga sectiile spitalului</h2><p class="wiz-sub">Alege un template sau adauga manual.</p>')+
      '<div class="bg wz-mb16">'+
        Object.keys(SEC_TPL).map(function(k){return '<button class="btn bo bsm" onclick="loadWzTpl(\''+k+'\')">'+esc(isEN?SEC_TPL[k].labelEn:SEC_TPL[k].label)+'</button>'}).join('')+'</div>'+
      '<table class="dt"><thead><tr><th>'+(isEN?'Ward':'Sectie')+'</th><th class="wz-w70">'+(isEN?'Code':'Cod')+'</th><th class="wz-w100">'+(isEN?'Type':'Tip')+'</th><th class="wz-w70">'+(isEN?'Beds':'Paturi')+'</th><th class="wz-w40">&#215;</th></tr></thead>'+
      '<tbody>'+rows+'</tbody></table>'+
      '<button class="btn bo bsm wz-mt8" onclick="collectWzSec();WZ.sections.push({name:\'\',code:\'\',beds:0});renderWizStep(2)">+ '+(isEN?'Add ward':'Adauga sectie')+'</button>'+
      '<div class="ib inf wz-mt12-fs12">'+ico('info')+(isEN?'Enter the current number of beds for each ward. If the bed count changes during the year (renovation, expansion), you can set separate periods later in Settings &#8594; Hospital, with the calendar button next to each ward.':'Introdu numarul curent de paturi pentru fiecare sectie. Daca numarul de paturi variaza in cursul anului (renovari, extinderi), poti configura perioade distincte ulterior din Configurare &#8594; Spital, folosind butonul de calendar din dreptul fiecarei sectii.')+'</div>'+
      '<div class="wiz-nav"><button class="btn bo" onclick="collectWzSec();renderWizStep(1)">&#8592; '+(isEN?'Back':'Inapoi')+'</button><button class="btn bp" onclick="wizNext(2)">'+(isEN?'Continue':'Continua')+' &#8594;</button></div>';
  }
  else if(step===3){
    let rows=WZ.personnel.map((p,i)=>
      '<tr><td><input id="wz-pn-'+i+'" value="'+esc(p.name)+'" class="wz-w100p-p4_6-bd1_solid_varbrd-r4-fs12"></td>'+
      '<td><input id="wz-pt-'+i+'" value="'+esc(p.title||'')+'" class="wz-w100p-p4_6-bd1_solid_varbrd-r4-fs12"></td>'+
      '<td><select id="wz-pr-'+i+'" class="wz-p3-bd1_solid_varbrd-r4-fs11">'+roleOpts(p.role)+'</select></td>'+
      '<td class="wz-tacenter"><input type="checkbox" id="wz-ps-'+i+'"'+(p.sign?' checked':'')+'></td>'+
      '<td><button onclick="collectWzPers();WZ.personnel.splice('+i+',1);renderWizStep(3)" title="'+T('btn_delete')+'" class="wz-bgnone-bdnone-curpointer-fs14">'+ico('trash-2','solo')+'</button></td></tr>').join('');
    c.innerHTML=bar+
      (isEN?'<h2>Add the staff</h2><p class="wiz-sub">The people who sign the generated documents (IPC lead, manager, etc.).</p>':'<h2>Adauga personalul</h2><p class="wiz-sub">Persoanele care semneaza documentele generate (coordonator, manager, etc.).</p>')+
      '<table class="dt"><thead><tr><th>'+(isEN?'Name':'Nume')+'</th><th>'+(isEN?'Title / Position':'Titlu / Functie')+'</th><th class="wz-w110">'+(isEN?'Role':'Rol')+'</th><th class="wz-w50">'+(isEN?'Signs':'Semn.')+'</th><th class="wz-w40">&#215;</th></tr></thead>'+
      '<tbody>'+rows+'</tbody></table>'+
      '<button class="btn bo bsm wz-mt8" onclick="collectWzPers();WZ.personnel.push({name:\'\',title:\'\',role:\'other\',sign:true});renderWizStep(3)">+ '+(isEN?'Add person':'Adauga persoana')+'</button>'+
      '<div class="wiz-nav"><button class="btn bo" onclick="collectWzPers();renderWizStep(2)">&#8592; '+(isEN?'Back':'Inapoi')+'</button><button class="btn bp" onclick="wizNext(3)">'+(isEN?'Continue':'Continua')+' &#8594;</button></div>';
  }
  else if(step===4){
    var _wzPersNames=WZ.personnel.filter(function(p){return p.name}).map(function(p){return p.name});
    c.innerHTML=bar+
      (isEN?'<h2>Who are you?</h2><p class="wiz-sub">Your name appears in the app credits and in the footer of generated documents. It also identifies your changes when several people work on the same file.</p>':'<h2>Cine esti tu?</h2><p class="wiz-sub">Numele tau va aparea in creditul aplicatiei si in footer-ul documentelor generate. De asemenea, va fi folosit pentru identificarea modificarilor cand lucrati mai multi pe acelasi fisier.</p>')+
      (_wzPersNames.length>0?
        '<div class="fg"><label>'+(isEN?'Pick from the staff you added':'Alege din personalul adaugat')+'</label><select id="wz-author-sel" onchange="document.getElementById(\'wz-author\').value=this.value"><option value="">'+(isEN?'— Or type it below —':'— Scrie manual mai jos —')+'</option>'+
        _wzPersNames.map(function(n){return '<option value="'+esc(n)+'"'+(WZ.author_name===n?' selected':'')+'>'+esc(n)+'</option>'}).join('')+
        '</select></div>':'')+
      '<div class="fg"><label>'+(isEN?'Full name':'Numele complet')+'</label><input id="wz-author" value="'+esc(WZ.author_name)+'" placeholder="'+(isEN?'e.g. Dr. Jane Smith':'ex: Dr. Popescu Ion')+'"></div>'+
      '<div class="wiz-note">'+gdprNote()+'</div>'+
      '<div class="wiz-nav"><button class="btn bo" onclick="renderWizStep(3)">&#8592; '+(isEN?'Back':'Inapoi')+'</button><button class="btn bp" onclick="wizNext(4)">'+(isEN?'Continue':'Continua')+' &#8594;</button></div>';
  }
  else if(step===5){
    // Data file location
    const curLoc=WZ.file_location||'browser';
    c.innerHTML=bar+
      (isEN?'<h2>Where do you want to keep the app data?</h2>'+
      '<p class="wiz-sub">This decides how the data is stored and synchronised.</p>':'<h2>Unde vrei sa salvezi datele aplicatiei?</h2>'+
      '<p class="wiz-sub">Alegerea afecteaza modul in care datele sunt stocate si sincronizate.</p>')+
      '<div class="wz-dflex-flexcolumn-g10-m16_0">'+
        '<label class="wz-floc" style="border:2px solid '+(curLoc==='browser'?'var(--c-neutral)':'var(--brd)')+';background:'+(curLoc==='browser'?'var(--c-neutral-bg)':'var(--bg)')+'">'+
          '<input type="radio" name="wz-floc" value="browser"'+(curLoc==='browser'?' checked':'')+' onchange="WZ.file_location=this.value;renderWizStep(5)" class="wz-acneutral-mt3">'+
          (isEN?'<div><strong>Browser only</strong> <span class="wz-floc-note">(not recommended)</span><br><span class="wz-fs12-ctxtL">Data is kept only in IndexedDB. It is lost if the browsing data is cleared.</span></div></label>':'<div><strong>Doar in browser</strong> <span class="wz-floc-note">(nu recomand)</span><br><span class="wz-fs12-ctxtL">Datele se stocheaza doar in IndexedDB. Se pierd la stergerea datelor de navigare.</span></div></label>')+
        '<label class="wz-floc" style="border:2px solid '+(curLoc==='local'?'var(--c-neutral)':'var(--brd)')+';background:'+(curLoc==='local'?'var(--c-neutral-bg)':'var(--bg)')+'">'+
          '<input type="radio" name="wz-floc" value="local"'+(curLoc==='local'?' checked':'')+' onchange="WZ.file_location=this.value;renderWizStep(5)" class="wz-acneutral-mt3">'+
          (isEN?'<div><strong>Local file on this computer</strong><br><span class="wz-fs12-ctxtL">Creates a JSON file on disk. Data is saved automatically on every change.</span></div></label>':'<div><strong>Fisier local pe acest calculator</strong><br><span class="wz-fs12-ctxtL">Creaza un fisier JSON pe disc. Datele sunt salvate automat la fiecare modificare.</span></div></label>')+
        '<label class="wz-floc" style="border:2px solid '+(curLoc==='cloud'?'var(--c-neutral)':'var(--brd)')+';background:'+(curLoc==='cloud'?'var(--c-neutral-bg)':'var(--bg)')+'">'+
          '<input type="radio" name="wz-floc" value="cloud"'+(curLoc==='cloud'?' checked':'')+' onchange="WZ.file_location=this.value;renderWizStep(5)" class="wz-acneutral-mt3">'+
          (isEN?'<div><strong>File in OneDrive / Google Drive</strong> <span class="wz-floc-note">(recommended)</span><br><span class="wz-fs12-ctxtL">Pick a cloud folder. Data is synchronised automatically between computers.</span></div></label>':'<div><strong>Fisier in OneDrive / Google Drive</strong> <span class="wz-floc-note">(recomandat)</span><br><span class="wz-fs12-ctxtL">Alege un folder din cloud. Datele sunt sincronizate automat intre calculatoare.</span></div></label>')+
      '</div>'+
      (WZ._filePicked?'<div class="ib suc wz-fs12"><span>'+icoDot('ok')+(isEN?'File created':'Fisier creat')+': <strong>'+esc(WZ._filePickedName||'')+'</strong></span></div>':'')+
      (!window.showSaveFilePicker?'<div class="ib wrn wz-fs12">'+ico('triangle-alert')+(isEN?'Your browser cannot save to disk. Use Chrome or Edge for this feature.':'Browserul tau nu suporta salvarea pe disc. Foloseste Chrome sau Edge pentru aceasta functionalitate.')+'</div>':'')+
      '<div class="wiz-nav"><button class="btn bo" onclick="renderWizStep(4)">&#8592; '+(isEN?'Back':'Inapoi')+'</button><button class="btn bp" onclick="wizNext(5)">'+(isEN?'Continue':'Continua')+' &#8594;</button></div>';
  }
  else if(step===6){
    // Attachments folder
    c.innerHTML=bar+
      (isEN?'<h2>Choose a folder for attachments (optional)</h2>'+
      '<p class="wiz-sub">Documents attached to biocides (authorisations, technical sheets, SDS), scanned documents, etc. are saved here. We recommend a subfolder next to the data file.</p>':'<h2>Alege un folder pentru atasamente (optional)</h2>'+
      '<p class="wiz-sub">Aici se vor salva documentele atasate la biocide (avize, fise tehnice, SDS), documente scanate, etc. Recomandam un subfolder in acelasi loc cu fisierul de date.</p>')+
      (WZ._attDirPicked?'<div class="ib suc wz-m14_0-fs12"><span>'+ico('folder')+(isEN?'Selected folder':'Folder selectat')+': <strong>'+esc(WZ._attDirName||'')+'</strong></span></div>':
       '<div class="ib inf wz-m14_0-fs12">'+(isEN?'No folder selected yet. You can choose one now or later in Settings.':'Niciun folder selectat inca. Poti alege acum sau mai tarziu din Configurare.')+'</div>')+
      '<div class="wz-dflex-g10-m14_0">'+
        '<button class="btn bp" onclick="wizPickAttDir()">'+ico('folder')+(isEN?'Choose folder':'Alege folder')+'</button>'+
        '<button class="btn bo" onclick="renderWizStep(7)">'+(isEN?'Skip':'Sari peste')+'</button>'+
      '</div>'+
      '<div class="wiz-nav"><button class="btn bo" onclick="renderWizStep(5)">&#8592; '+(isEN?'Back':'Inapoi')+'</button><button class="btn bp" onclick="wizNext(6)">'+(isEN?'Continue':'Continua')+' &#8594;</button></div>';
  }
  else if(step===7){
    c.innerHTML=bar+
      '<div class="wz-tacenter-p20_0">'+
      '<div class="wz-fs48-mb16">'+ico('circle-check','solo')+'</div>'+
      (isEN?'<h2>Done! Setup is complete.</h2>'+
      '<p class="wiz-sub">You can start working. Every setting can be changed later on the Settings page.</p>':'<h2>Gata! Configurarea este completa.</h2>'+
      '<p class="wiz-sub">Poti incepe lucrul. Toate setarile pot fi modificate ulterior din pagina Configurare.</p>')+
      // 0.34 (55) - panoul de pe dashboard (regula 0.10: cand se schimba ce vede userul la pornire, se schimba si textul)
      '<p class="wiz-sub">'+(isEN?'On the dashboard, the “First steps” panel shows what is left: hospital statistics, the first HAI case, the first laboratory import and the reporting deadlines.'
        :'Pe dashboard, panoul „Primii pasi” arata ce a mai ramas: statisticile spitalului, primul caz IAAM, primul import de laborator si termenele de raportare.')+'</p>'+
      '<button class="btn bp" onclick="finishWizard()">'+(isEN?'Continue':'Continua')+' &#8594;</button></div>';
  }
}

function collectWzSec(){WZ.sections.forEach((s,i)=>{const el=document.getElementById('wz-sn-'+i);if(el){s.name=el.value.trim();s.code=document.getElementById('wz-sc-'+i).value.trim();const _tv=document.getElementById('wz-st-'+i)?.value;if(!s.type||s.type==='sectie'||s.type==='compartiment')s.type=_tv||'sectie';/* v13.94 (G-28) selectul are doar sectie/compartiment; cabinetele, CPU etc. isi pastreaza tipul la re-rulare */s.beds=+document.getElementById('wz-sb-'+i).value||0}})}
function collectWzPers(){WZ.personnel.forEach((p,i)=>{const el=document.getElementById('wz-pn-'+i);if(el){p.name=el.value.trim();p.title=document.getElementById('wz-pt-'+i).value.trim();p.role=document.getElementById('wz-pr-'+i).value;p.sign=document.getElementById('wz-ps-'+i).checked}})}
// v13.94 (G-28) - sablonul inlocuia TOATE structurile fara confirmare, cu id-uri noi: la re-rularea
// setup-ului toate inregistrarile ramaneau legate de sectiile vechi („sters din configurare").
function loadWzTpl(key){const t=SEC_TPL[key];if(!t)return;
  if(WZ.sections&&WZ.sections.length&&!confirm(_M('Sablonul inlocuieste toate structurile din lista cu unele noi. Inregistrarile existente vor ramane legate de sectiile vechi. Continui?')))return;
  WZ.sections=JSON.parse(JSON.stringify(t.sections));renderWizStep(2)}

function wizNext(step){
  if(step===1){
    WZ.hospital_name=document.getElementById('wz-hosp').value.trim();
    WZ.cpiaam_name=document.getElementById('wz-cpiaam').value.trim()||COUNTRY.app.unitName;
    if(!WZ.hospital_name){alert(_M('Completeaza denumirea spitalului.'));return}
    renderWizStep(2);
  } else if(step===2){
    collectWzSec();WZ.sections=WZ.sections.filter(s=>s.name);
    if(WZ.sections.length===0){alert(_M('Adauga cel putin o sectie.'));return}
    renderWizStep(3);
  } else if(step===3){
    collectWzPers();WZ.personnel=WZ.personnel.filter(p=>p.name);
    if(WZ.personnel.length===0){alert(_M('Adauga cel putin o persoana.'));return}
    renderWizStep(4);
  } else if(step===4){
    WZ.author_name=document.getElementById('wz-author').value.trim();
    if(!WZ.author_name){alert(_M('Completeaza numele tau.'));return}
    renderWizStep(5);
  } else if(step===5){
    // File location step — create file if needed
    if(WZ.file_location==='local'||WZ.file_location==='cloud'){
      if(!WZ._filePicked&&window.showSaveFilePicker){
        wizPickDataFile().then(ok=>{if(ok)renderWizStep(6);});return;
      }
    }
    renderWizStep(6);
  } else if(step===6){
    renderWizStep(7);
  }
}
async function wizPickDataFile(){
  if(!window.showSaveFilePicker){alert(_M('Browserul nu suporta File System Access API. Foloseste Chrome/Edge.'));return false}
  try{
    const _wpOpts={suggestedName:COUNTRY.app.dataFileName,types:[{description:'JSON',accept:{'application/json':['.json']}}]};
    const _wpSh=await loadFileHandle().catch(()=>null);if(_wpSh)_wpOpts.startIn=_wpSh;
    _fileHandle=await window.showSaveFilePicker(_wpOpts);
    WZ._filePicked=true;WZ._filePickedName=_fileHandle.name;
    return true;
  }catch(e){if(e.name!=='AbortError')errAlert(e,'Nu am putut citi fisierul.','Could not read the file.');return false}
}
async function wizPickAttDir(){
  if(!window.showDirectoryPicker){alert(_M('Browserul nu suporta Directory Picker. Foloseste Chrome/Edge.'));return}
  try{
    const dh=await window.showDirectoryPicker({mode:'readwrite'});
    _attDirHandle=dh;WZ._attDirPicked=true;WZ._attDirName=dh.name;
    renderWizStep(6);
  }catch(e){if(e.name!=='AbortError')errAlert(e,'Nu am putut citi fisierul.','Could not read the file.')}
}

async function finishWizard(){
  CFG.hospital_name=WZ.hospital_name;CFG.cpiaam_name=WZ.cpiaam_name;
  CFG.sections=WZ.sections.map(s=>({...s,id:s.id||genId('sec'),type:s.type||'sectie',bed_periods:s.bed_periods||[]}));
  CFG.personnel=WZ.personnel.map(p=>({...p,id:p.id||genId('pers')}));
  CFG.author_name=WZ.author_name;
  CFG.current_user=WZ.author_name;
  CFG.file_location=WZ.file_location||'browser';
  CFG.setup_complete=true;
  localStorage.setItem(LSP+'setup_complete','true');
  ensureConfigIds();
  // Save file handle + att dir if picked during wizard
  if(_fileHandle){CFG.sync_file_name=_fileHandle.name;await saveFileHandle(_fileHandle);await syncWrite()}
  if(_attDirHandle&&WZ._attDirPicked){CFG.att_dir_name=_attDirHandle.name;await saveAttDirHandle(_attDirHandle)}
  await saveCfg();hideWizard();
  localStorage.setItem(LSP+'had_data','true');
  document.getElementById('app-sb').style.display='flex';
  document.getElementById('app-mn').style.display='block';
  updateSidebar();document.getElementById('ys').value=A.year;
  // v0.1 EU - butonul de limba si titlurile din bara de sus erau cele statice (RO) pana la prima comutare.
  updateLangUI();
  // Ensure sync indicator updates after wizard (C2 fix)
  setTimeout(()=>updateSyncIndicator(),100);
  if(!CFG.tutorial_shown){showPostWizard()}
  else{render()}
}

// ═══ POST-WIZARD FLOW: Termeni → Tutorial → Start ═══
function showPostWizard(){
  const ov=document.getElementById('postwiz-ov');ov.style.display='flex';
  renderPWStep('terms');
}
function hidePW(){document.getElementById('postwiz-ov').style.display='none'}
function renderPWStep(step){
  const c=document.getElementById('postwiz-card');const isEN=CFG.lang==='en';
  if(step==='terms'){
    c.innerHTML=
      '<h2 class="wz-cneutral-mb12">'+(isEN?'Terms and Conditions':'Termeni si Conditii')+'</h2>'+
      '<p class="wz-fs12-ctxtL-mb14">'+(isEN?'Please read and accept the terms before continuing.':'Te rugam sa citesti si sa accepti termenii inainte de a continua.')+'</p>'+
      '<div class="wz-xh300-overauto-bgbg-bd1_solid_varbrd">'+termsText()+'</div>'+
      '<label class="wz-dflex-aicenter-g8-mt14-fs13-curpointe"><input type="checkbox" id="pw-terms-cb" onchange="document.getElementById(\'pw-terms-btn\').disabled=!this.checked;document.getElementById(\'pw-terms-btn\').style.opacity=this.checked?1:0.5"> '+(isEN?'I have read and accept the Terms and Conditions':'Am citit si accept Termenii si Conditiile')+'</label>'+
      '<div class="wz-taright-mt16"><button class="btn bp" id="pw-terms-btn" disabled onclick="renderPWStep(\'tutorial\')" style="opacity:0.5">'+(isEN?'Continue':'Continua')+' &#8594;</button></div>';
  }
  else if(step==='tutorial'){
    c.innerHTML=
      '<h2 class="wz-cneutral-mb6">'+(isEN?'Welcome!':'Bine ai venit!')+'</h2>'+
      '<p class="wz-fs13-ctxtL-mb20">'+(isEN?'A few important tips before you start:':'Cateva sfaturi importante inainte de a incepe:')+'</p>'+
      '<div class="wz-dflex-flexcolumn-g16">'+
        '<div class="wz-bgbg-r10-p14-bord4_solid_varcne">'+
          '<h4 class="wz-fs13-cneutral-mb6">'+ico('save')+(isEN?'Tip 1 — Data Backup':'Sfat 1 — Backup-ul datelor')+'</h4>'+
          '<p class="wz-fs12-lh16-ctxt">'+(isEN?'Your data is stored in this computer\'s browser. If you clear browser data or reinstall, you\'ll lose it. To stay safe:':'Datele tale sunt stocate in browserul acestui calculator. Daca stergi datele browserului sau reinstalezi, le pierzi. Pentru siguranta:')+'</p>'+
          '<ul class="wz-fs12-lh17-ctxt-m6_0_0_16-p0">'+
            '<li>'+(isEN?'Click the <strong>'+ico('save')+'Save JSON</strong> button in the toolbar and choose a file in your OneDrive or Google Drive folder. This way your data is saved automatically and you can access it from any computer.':'Apasa butonul <strong>'+ico('save')+'Salveaza JSON</strong> din toolbar si alege un fisier din folderul tau OneDrive sau Google Drive. Astfel datele se salveaza automat si le poti accesa de pe orice calculator.')+'</li>'+
            '<li>'+(isEN?'If you don\'t use OneDrive/Google Drive, periodically click the <strong>'+ico('save')+'Save Backup</strong> button to download a copy of your data.':'Daca nu folosesti OneDrive/Google Drive, apasa periodic butonul <strong>'+ico('save')+'Salveaza Backup</strong> pentru a descarca o copie a datelor.')+'</li>'+
          '</ul>'+
          '<p class="wz-fs12-mt8">&#8594; <a href="#ghid-sincronizare" onclick="nav(\'ajutor\');setTimeout(function(){var el=document.getElementById(\'ghid-sincronizare\');if(el)el.scrollIntoView({behavior:\'smooth\'})},200)" class="wz-cneutral-tdu-curpointer">'+(isEN?'See the complete guide on data and synchronization':'Vezi ghidul complet despre date si sincronizare')+'</a></p>'+
        '</div>'+
        '<div class="wz-bgbg-r10-p14-bord4_solid_varcin">'+
          '<h4 class="wz-fs13-cneutral-mb6">'+ico('globe')+(isEN?'Tip 2 — Recommended Browser':'Sfat 2 — Browser recomandat')+'</h4>'+
          '<p class="wz-fs12-lh16-ctxt">'+(isEN?'Use <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>. The automatic sync feature works ONLY in these browsers.':'Foloseste <strong>Google Chrome</strong> sau <strong>Microsoft Edge</strong>. Functia de sincronizare automata functioneaza DOAR in aceste browsere.')+'</p>'+
        '</div>'+
        '<div class="wz-bgbg-r10-p14-bord4_solid_varcwa">'+
          '<h4 class="wz-fs13-cneutral-mb6">'+ico('monitor')+(isEN?'Tip 3 — Multiple Computers':'Sfat 3 — Mai multe calculatoare')+'</h4>'+
          '<p class="wz-fs12-lh16-ctxt">'+(isEN?'Want to work from another computer? Place the HTML file and the data file in the same synced folder (OneDrive/Google Drive). On the other computer, open the app, click <strong>I already have data</strong> and select the file.':'Vrei sa lucrezi si de pe alt calculator? Pune fisierul HTML si fisierul de date in acelasi folder sincronizat (OneDrive/Google Drive). Pe celalalt calculator deschizi aplicatia, apesi <strong>Am deja date</strong> si selectezi fisierul.')+'</p>'+
        '</div>'+
        '<div class="wz-bgbg-r10-p14-bord4_solid_varcok">'+
          '<h4 class="wz-fs13-cneutral-mb6">'+ico('circle-help')+(isEN?'Tip 4 — Help':'Sfat 4 — Ajutor')+'</h4>'+
          '<p class="wz-fs12-lh16-ctxt">'+(isEN?'Need help? Check the <strong>Help / FAQ</strong> page from the side menu anytime.':'Ai intrebari? Consulta oricand pagina <strong>Ajutor / FAQ</strong> din meniul lateral.')+'</p>'+
        '</div>'+
      '</div>'+
      '<div class="wz-tacenter-mt20"><button class="btn bp" onclick="finishPostWizard()">'+ico('circle-check')+(isEN?'Got it, let\'s start!':'Am inteles, incepe lucrul!')+'</button></div>';
  }
}
async function finishPostWizard(){
  CFG.tutorial_shown=true;await saveCfg();
  hidePW();render();setTimeout(buildNotifications,1000);
}

function rerunWizard(){
  WZ.hospital_name=CFG.hospital_name;WZ.cpiaam_name=CFG.cpiaam_name;
  WZ.sections=JSON.parse(JSON.stringify(CFG.sections));
  WZ.personnel=JSON.parse(JSON.stringify(CFG.personnel));
  WZ.author_name=CFG.author_name;
  showWizard();
}

