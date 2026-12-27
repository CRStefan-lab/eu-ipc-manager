// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Documente / Autorizatii
// ═════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// DOC_CATS now lives in CFG.doc_categories (as [{id,name}]) — set up by ensureConfigIds()
function getDocCats(){return CFG.doc_categories||[]}

function docStatus(d){
  if(!d.date_expiry)return{cls:'bdg-b',text:'Permanent',textEn:'Permanent',icon:icoDot('info')};
  // v13.94 (G-38) - zile calendaristice intregi: un document care expira AZI e „0 zile", nu „Expirat".
  // 0.42 (Q3) - fara rezerva new Date(...): ea readucea exact ce parseDate refuza acum (30.02 -> 02.03, 12/31/2026 ghicit american); o data
  // de expirare care nu se poate citi nu e nici valabila, nici expirata: starea neutra „—”, ca deadlineStatus la un termen neparsabil.
  const exp=parseDate(d.date_expiry);if(!exp)return{cls:'bdg-b',text:'—',textEn:'—',icon:''};
  const now=todayStart(),diff=Math.round((exp-now)/864e5);
  if(diff<0)return{cls:'bdg-r',text:'Expirat ('+Math.abs(diff)+' zile)',textEn:'Expired ('+Math.abs(diff)+' days)',icon:icoDot('alarm')};
  if(diff<=7)return{cls:'bdg-a',text:diff+' zile',textEn:diff+' days',icon:icoDot('warn')};
  if(diff<=30)return{cls:'bdg-a',text:diff+' zile',textEn:diff+' days',icon:icoDot('warn')};
  return{cls:'bdg-g',text:diff+' zile',textEn:diff+' days',icon:icoDot('ok')};
}
var _docFilters={search:'',cat:'',status:''};
// 1.3 (3, cererea userului, 23.12.2026) - povestea paginii (stBox), in locul cardurilor: ce a expirat si de cat timp, ce urmeaza, apoi cele patru cifre.
// n = numaratorile paginii (valid / soon / expired), aceleasi pe care le filtreaza lista. O data neparsabila nu e in niciuna si se spune.
function _docStF(v){_docFilters={search:'',cat:'',status:v};render()}
function _docStoryHTML(allData,n,isEN){
  var E=isEN,left=function(d){return d.date_expiry?_dlDaysLeft(d.date_expiry):null},nm=function(d){return d.name||d.number||rDocCat(d.category)||'—'};
  var days=function(x){return E?x+' '+enPl(x,'day','days'):roNum(x,'zile','zi')},W=E?['documents','document']:['documente','document'];
  var by=function(a,b){return left(a)-left(b)},ex=allData.filter(function(d){return left(d)<0&&left(d)!==null}).sort(by);
  var fut=allData.filter(function(d){return left(d)!==null&&left(d)>=0}).sort(by),soon=fut.filter(function(d){return left(d)<=30}),nx=fut[0];
  var perm=allData.filter(function(d){return !d.date_expiry}).length,bad=allData.filter(function(d){return d.date_expiry&&left(d)===null}).length;
  var ls=function(l,cls,more){return stList(l.map(function(d){var x=Math.abs(left(d));return [nm(d),x?days(x):(E?'today':'azi'),'editDoc('+_jsArg(d.id)+')']}),cls,E,W,more)};
  var title=n.expired?stW('al',n.expired+(E?' of ':' din ')+(E?allData.length+' '+enPl(allData.length,'document','documents'):roNum(allData.length,'documente','document')))+(E?enPl(n.expired,' has',' have')+' expired':n.expired===1?' a expirat':' au expirat')
    :n.soon?stW('wn',E?n.soon+' '+enPl(n.soon,'document expires','documents expire')+' within 30 days':roNum(n.soon,'documente expira','document expira')+' in 30 de zile')
    :stW('ok',E?'No document has expired':'Niciun document nu a expirat');
  var P=[];
  if(ex.length)P.push((E?'Expired, with the days passed: ':'Expirate, cu zilele trecute: ')+ls(ex,'al',"_docStF('expired')")+'.');
  if(soon.length)P.push((E?'Expiring within 30 days: ':'Expira in 30 de zile: ')+ls(soon,'wn',"_docStF('expSoon')")+'.');
  else if(nx)P.push((E?'Nothing else expires in the next 30 days; next is ':'In urmatoarele 30 de zile nu mai expira nimic; urmeaza ')+stA('editDoc('+_jsArg(nx.id)+')',esc(nm(nx)))+(E?', on ':', pe ')+fmtDate(nx.date_expiry)+'.');
  if(n.valid)P.push((E?'<b>'+n.valid+'</b> '+enPl(n.valid,'is','are')+' valid':'<b>'+n.valid+'</b> '+(n.valid===1?'e valabil':'sunt valabile'))+
    (perm?(E?', '+perm+' of them with no expiry date':', din care '+perm+' fara termen de expirare'):'')+'.');
  if(bad)P.push(stW('wn',E?bad+' '+enPl(bad,'has','have')+' an expiry date that cannot be read':bad+(bad===1?' are o data':' au o data')+' de expirare care nu se poate citi')+'.');
  // 1.4: lista care se deschide din fiecare cifra (cifra.js)
  var row=function(d){var x=left(d);return {go:'editDoc('+_jsArg(d.id)+')',id:d.id,a:d.date_expiry?fmtDate(d.date_expiry):'—',b:nm(d),s:d.name?d.number:'',c:rDocCat(d.category),
    d:x===null?(d.date_expiry?'—':'Permanent'):x<0?(E?days(-x)+' ago':'de '+days(-x)):x?(E?'in '+days(x):'in '+days(x)):(E?'today':'azi'),st:x===null?'':x<0?'al':x<=30?'wn':''}};
  var val=fut.concat(allData.filter(function(d){return !d.date_expiry})),first=E?'the soonest first':'cele mai apropiate primele';
  return stBox({title:title,paras:P,figs:[
    {v:n.expired,l:E?'expired':'expirate',st:n.expired?'al':'',sub:ex.length?(E?'the oldest '+days(-left(ex[0]))+' ago':'cel mai vechi de '+days(-left(ex[0]))):'',
      open:ex.length>0&&function(){return {t:E?ex.length+' expired '+enPl(ex.length,'document','documents'):roNum(ex.length,'documente expirate','document expirat'),s:E?'the oldest first':'cele mai vechi primele',h:cfRows(ex.map(row),{js:"_docStF('expired')",n:ex.length})}}},
    {v:n.soon,l:E?'expire within 30 days':'expira in 30 de zile',st:n.soon?'wn':'',
      open:soon.length>0&&function(){return {t:E?soon.length+' '+enPl(soon.length,'document expires','documents expire')+' within 30 days':roNum(soon.length,'documente expira','document expira')+' in 30 de zile',s:first,h:cfRows(soon.map(row),{js:"_docStF('expSoon')",n:soon.length})}}},
    {v:n.valid,l:E?'valid':'valabile',sub:perm?(E?perm+' with no expiry date':perm+' fara termen'):'',
      open:val.length>0&&function(){return {t:E?val.length+' valid '+enPl(val.length,'document','documents'):roNum(val.length,'documente valabile','document valabil'),s:perm?(E?'the next to expire first, those without an expiry date last':'intai cele care expira mai repede, la urma cele fara termen'):first,h:cfRows(val.map(row),{js:"_docStF('valid')",n:bad?0:val.length})}}},
    {v:nx?left(nx):nd(),l:E?'days to the next expiry':'zile pana la urmatoarea expirare',sub:nx?esc(nm(nx)):'',
      open:fut.length>0&&function(){return {t:E?'What expires next':'Ce urmeaza sa expire',s:first,h:cfRows(fut.map(row),fut.length>CF_ROWS&&{js:"_docStF('valid')",l:E?'Show the valid documents in the table':'Arata documentele valabile in tabel'})}}}]});
}
// 1.0+ J7c (sistemul J) - pagina Documente (si registrele rapoartelor si sanctiunilor de pe ea) pe clase doc-* (styles.css, „J7c”), aceleasi valori;
// fara card plin (aprobat de user la 04.12.2026: cifra de actionat, expirate / expira curand, are stare). Dialogurile raman.
async function rDoc(el){
  const isEN=CFG.lang==='en';
  const allData=(await ga('documents')).sort((a,b)=>{
    if(!a.date_expiry)return 1;if(!b.date_expiry)return-1;return new Date(a.date_expiry)-new Date(b.date_expiry)});
  const df=_docFilters;
  const data=allData.filter(d=>{
    if(df.cat&&d.category!==df.cat)return false;
    // v13.62 - filtrul "Valabile" compara cu 'Expirat', dar docStatus intoarce
    // 'Expirat (N zile)', deci conditia era mereu falsa si filtrul nu elimina nimic —
    // selectand "Valabile" lista ramanea identica, cu tot cu documentele expirate.
    // "Expira curand" pastra doar 8-30 zile, in timp ce cardul KPI numara 0-30: un document
    // care expira peste 3 zile era numarat in card dar lipsea din lista.
    if(df.status){const st=docStatus(d);
      const isExpired=st.text.indexOf('Expirat')===0;
      const _exp=d.date_expiry?parseDate(d.date_expiry):null,daysLeft=_exp?Math.round((_exp-todayStart())/864e5):null;   // 0.42 (Q3): data neparsabila = null
      if(df.status==='valid'&&isExpired)return false;
      if(df.status==='expSoon'&&!(daysLeft!==null&&daysLeft>=0&&daysLeft<=30))return false;
      if(df.status==='expired'&&!isExpired)return false;
    }
    if(df.search){const q=df.search.toLowerCase();
      const fields=[d.name||'',d.number||'',rDocCat(d.category),d.observations||''];
      if(!fields.some(x=>x.toLowerCase().includes(q)))return false}
    return true;
  });
  // 0.42 (Q3) - o data de expirare neparsabila nu intra in niciun card (nici valabil, nici expira, nici expirat), ca in docStatus
  const valid=allData.filter(d=>{if(!d.date_expiry)return true;const e=parseDate(d.date_expiry);return !!e&&e>=todayStart()}).length;
  const expSoon=allData.filter(d=>{if(!d.date_expiry)return false;const e=parseDate(d.date_expiry);if(!e)return false;const diff=Math.round((e-todayStart())/864e5);return diff>=0&&diff<=30}).length;
  const expired=allData.filter(d=>{if(!d.date_expiry)return false;const e=parseDate(d.date_expiry);return !!e&&e<todayStart()}).length;
  const _docHasFile=allData.some(d=>d.file_data||(d.file_meta&&d.file_meta.on_disk));
  let h=allData.length?_docStoryHTML(allData,{valid:valid,soon:expSoon,expired:expired},isEN):'';
  // Filter bar
  h+='<div class="ac-filters doc-dflex-fwwrap-g8-aicenter-mb14">'+
    (isEN?'<input type="text" placeholder="Search..." value="':'<input type="text" placeholder="Cauta..." value="')+esc(df.search)+'" id="doc-search" oninput="_docFilters.search=this.value;_renderKeepFocus()" class="doc-p6_10-bd1_solid_varbrd-r6-fs12-w160">'+
    '<select class="doc-p6-bd1_solid_varbrd-r6-fs12" onchange="_docFilters.cat=this.value;render()">'+
      (isEN?'<option value="">All categories</option>':'<option value="">Toate categoriile</option>')+getDocCats().map(c=>'<option value="'+esc(c.id)+'"'+(df.cat===c.id?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>'+
    '<select class="doc-p6-bd1_solid_varbrd-r6-fs12" onchange="_docFilters.status=this.value;render()">'+
      (isEN?'<option value="">All statuses</option><option value="valid"':'<option value="">Toate statusurile</option><option value="valid"')+(df.status==='valid'?' selected':'')+(isEN?'>Valid</option><option value="expSoon"':'>Valabile</option><option value="expSoon"')+(df.status==='expSoon'?' selected':'')+(isEN?'>Expiring soon</option><option value="expired"':'>Expira curand</option><option value="expired"')+(df.status==='expired'?' selected':'')+(isEN?'>Expired</option></select>':'>Expirate</option></select>')+
    '<button class="btn bo bsm" onclick="_docFilters={search:\'\',cat:\'\',status:\'\'};render()">'+(isEN?'Clear filters':'Scoate filtrele')+'</button>'+
  '</div>';
  h+=(isEN?'<div class="doc-dflex-jcflexend-mb14"><button class="btn bp" onclick="editDoc()">+ Add document</button></div>':'<div class="doc-dflex-jcflexend-mb14"><button class="btn bp" onclick="editDoc()">+ Adauga document</button></div>')+
  '<div class="pn"><div class="pb doc-oxauto">'+
  (data.length===0?(allData.length?(isEN?'<div class="es"><p>No document added.</p></div>':'<div class="es"><p>Niciun document adaugat.</p></div>')
    :esAct((isEN?'<div class="es"><p>No document added.</p></div>':'<div class="es"><p>Niciun document adaugat.</p></div>'),{label:(isEN?'Add document':'Adauga document'),onclick:'editDoc()'},'documente')):
    // v0.8 - coloana „Fisier” apare doar cand un document are fisier atasat
    (isEN?'<table class="dt"><thead><tr><th>Category</th><th>Name / No.</th><th>Issued</th><th>Expiry</th><th>Status</th>'+(_docHasFile?'<th>File</th>':'')+'<th>Actions</th></tr></thead><tbody>':'<table class="dt"><thead><tr><th>Categorie</th><th>Denumire / Nr.</th><th>Emitere</th><th>Expirare</th><th>Status</th>'+(_docHasFile?'<th>Fisier</th>':'')+'<th>Actiuni</th></tr></thead><tbody>')+
    data.map(d=>{const st=docStatus(d);return '<tr><td>'+esc(rDocCat(d.category))+'</td><td><strong>'+esc(d.name||'—')+'</strong><br><span class="doc-fs11-ctxtL">'+esc(d.number||'')+'</span></td>'+
      '<td class="doc-fs11">'+esc(fmtDate(d.date_issue))+'</td><td class="doc-fs11">'+(d.date_expiry?esc(fmtDate(d.date_expiry)):'Permanent')+'</td>'+
      '<td><span class="bdg '+st.cls+'">'+st.icon+(isEN?st.textEn:st.text)+'</span></td>'+
      // v13.62 - conditia era doar d.file_data, dar saveDoc scrie fisierul pe disc si sterge
      // file_data (pastreaza file_meta). Butonul de descarcare nu se mai randa niciodata:
      // userul atasa autorizatia sanitara si vedea „—" in coloana Fisier, ca si cum nu ar exista.
      (!_docHasFile?'':'<td>'+((d.file_data||(d.file_meta&&d.file_meta.on_disk))?'<button class="btn bo bsm" onclick="downloadDocFile('+_jsArg(d.id)+(isEN?')" title="Download">'+ico('download'):')" title="Descarca">'+ico('download'))+esc(d.file_name||(d.file_meta&&d.file_meta.filename)||(isEN?'file':'fisier'))+'</button>':'<span class="doc-ctxtL-fs11">—</span>')+'</td>')+
      '<td class="act"><button onclick="editDoc('+_jsArg(d.id)+')">&#9998;</button><button onclick="delRec(\'documents\','+_jsArg(d.id)+')">'+ico('trash-2','solo')+'</button></td></tr>'}).join('')+
    '</tbody></table>')+
  '</div></div>';

  // v13.57 - registrele administrative CPIAAM (Anexa 4), colapsabile, inchise implicit:
  // pagina arata la fel ca inainte pentru cine nu le foloseste.
  const reg=(await ga('ipc_registry')).filter(r=>r.year===A.year);
  const rapoarte=reg.filter(r=>r.kind==='raport_sectie');
  const sanct=reg.filter(r=>r.kind==='sanctiune');
  h+='<div class="pn doc-mt16" id="doc-p-resp"><div class="ph"><h3>'+
    (isEN?'Ward IPC responsible reports':'Rapoarte de la responsabilii IPC pe sectii')+
    ' <span class="doc-b400-ctxtL-fs12">('+rapoarte.length+')</span></h3></div>'+
    '<div class="pb">'+_regReportsHTML(rapoarte)+'</div></div>';
  h+='<div class="pn doc-mt12" id="doc-p-sanct"><div class="ph"><h3>'+
    (isEN?'Disciplinary proposals register':'Registrul propunerilor de sanctiuni')+
    ' <span class="doc-b400-ctxtL-fs12">('+sanct.length+')</span></h3></div>'+
    '<div class="pb">'+_regSanctHTML(sanct)+'</div></div>';

  el.innerHTML=h;
  _regSetupCollapse();
}
async function editDoc(id){
  var isEN=CFG.lang==='en';
  let r=id?(await ga('documents')).find(x=>x.id===id):{category:''};if(!r)r={category:''};
  if(id&&r.id!==undefined)_editRemember('documents',r);   // v13.98
  // v13.96 - categoria stearsa din configurare ramane vizibila (nu se reatribuie tacit primei din lista)
  const catOpts=((r.category&&!getDocCats().some(function(c){return c.id===r.category}))?'<option value="'+esc(r.category)+'" selected>'+esc(_orphanLabel())+'</option>':'')+optsId(getDocCats(),r.category);
  openM(id?(isEN?'Edit Document':'Editare Document'):(isEN?'New Document':'Document Nou'),
    (isEN?'<div class="fg"><label>Category</label><select id="f-cat">':'<div class="fg"><label>Categorie</label><select id="f-cat">')+catOpts+'</select></div>'+
    // v13.62 - esc() pe valorile puse in atribute. Fara el, o denumire care contine ghilimele
    // („Autorizatie sanitara "Spitalul Municipal" nr. 5") era taiata de parserul HTML la al
    // doilea ghilimele: inputul se deschidea cu textul trunchiat, iar la urmatoarea salvare
    // restul denumirii se pierdea definitiv. Un `<` in denumire strica randarea randului.
    (isEN?'<div class="fr"><div class="fg"><label>Name</label><input id="f-name" value="':'<div class="fr"><div class="fg"><label>Denumire</label><input id="f-name" value="')+esc(r.name||'')+'"></div>'+
    (isEN?'<div class="fg"><label>Document number</label><input id="f-nr" value="':'<div class="fg"><label>Numar document</label><input id="f-nr" value="')+esc(r.number||'')+'"></div></div>'+
    (isEN?'<div class="fr"><div class="fg"><label>Issue date</label><input type="date" id="f-di" value="':'<div class="fr"><div class="fg"><label>Data emiterii</label><input type="date" id="f-di" value="')+esc(r.date_issue||'')+'"></div>'+
    (isEN?'<div class="fg"><label>Expiry date (optional)</label><input type="date" id="f-de" value="':'<div class="fg"><label>Data expirarii (optional)</label><input type="date" id="f-de" value="')+esc(r.date_expiry||'')+'"></div></div>'+
    (isEN?'<div class="fg"><label>Notes</label><textarea id="f-obs" rows="2">':'<div class="fg"><label>Observatii</label><textarea id="f-obs" rows="2">')+esc(r.observations||'')+'</textarea></div>'+
    (isEN?'<div class="fg"><label>Attached file (PDF, image — max 10MB)</label><input type="file" id="f-file" accept=".pdf,.doc,.docx,.jpg,.png,.jpeg"></div>':'<div class="fg"><label>Fisier atasat (PDF, imagine — max 10MB)</label><input type="file" id="f-file" accept=".pdf,.doc,.docx,.jpg,.png,.jpeg"></div>')+
    (r.file_data||r.file_meta?(isEN?'<div class="ib inf">Existing file: '+esc(r.file_name||'')+(r.file_meta?.on_disk?' (on disk)':'')+' — it will be replaced if you upload a new one.</div>':'<div class="ib inf">Fisier existent: '+esc(r.file_name||'')+(r.file_meta?.on_disk?' (pe disc)':'')+' — va fi inlocuit daca incarci unul nou.</div>'):''),
  (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button><button class="btn bp" onclick="saveDoc(':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button><button class="btn bp" onclick="saveDoc(')+_jsArg(id||null)+(isEN?')">Save</button>':')">Salveaza</button>'));
  setTimeout(()=>{addDatePreview('f-di');addDatePreview('f-de');attachDirtyTracking()},50);
}
async function saveDoc(id){
  const v=s=>document.getElementById(s).value;
  const rec={category:v('f-cat'),name:v('f-name').trim(),number:v('f-nr').trim(),date_issue:v('f-di'),date_expiry:v('f-de'),observations:v('f-obs').trim()};
  if(id){const old=(await ga('documents')).find(x=>x.id===id);
    if(old?.file_data){rec.file_data=old.file_data;rec.file_name=old.file_name;rec.file_type=old.file_type}
    if(old?.file_meta){rec.file_meta=old.file_meta;rec.file_name=old.file_name;rec.file_type=old.file_type}
    rec.id=id}
  const fileInput=document.getElementById('f-file');
  if(fileInput.files.length>0){
    const f=fileInput.files[0];if(f.size>10*1024*1024){alert(_M('Max 10MB.'));return}
    if(!_attDirHandle){
      alert(CFG.lang==='en'?'Please configure the attachments folder first.\nGo to: Configure > Files & Backup > Storage Attachments > Choose folder':'Configureaza mai intai folderul de atasamente.\nMergi la: Configurare > Fisiere si backup > Stocare Atasamente > Alege folder atasamente');
      return;
    }
    rec.file_name=f.name;rec.file_type=f.type;
    try{const ext=f.name.split('.').pop()||'bin';
      const fname='doc_'+(id||Date.now())+'.'+ext;
      await attWriteFile('documents',fname,f);
      rec.file_meta={filename:fname,size:f.size,type:f.type,on_disk:true};
      delete rec.file_data;
    }catch(err){errAlert(err,'Nu am putut salva fisierul atasat.','Could not save the attached file.');return}
  }
  if(id&&!(await _editCheckConflict('documents',id)))return;   // v13.98
  await pt('documents',rec);logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' document — '+rec.name:(id?'Editat':'Adaugat')+' document — '+rec.name);toastSaved();closeM();render();
}
async function downloadDocFile(id){
  const data=await ga('documents');const d=data.find(x=>x.id===id);if(!d)return;
  if(d.file_meta&&d.file_meta.on_disk&&d.file_meta.filename){
    try{const file=await attReadFile('documents',d.file_meta.filename);
      saveAs(file,d.file_name||d.file_meta.filename);return}catch(e){console.warn('Disk read failed:',e);alert(_M('Nu pot citi fisierul de pe disc. Reconecteaza folderul de atasamente din Configurare.'))}
    return;
  }
  if(!d.file_data)return;
  const a=document.createElement('a');a.href=d.file_data;a.download=d.file_name;a.click();
}

// ═══════════════════════════════════════════════════════════════
// v13.57 — REGISTRE ADMINISTRATIVE CPIAAM (Anexa 4 din noul ordin)
// Doua registre in store-ul ipc_registry, separate prin kind:
//   'raport_sectie' — rapoartele primite de la responsabilii IPC desemnati pe sectii
//   'sanctiune'     — propunerile de sanctiuni, atributie a sefului CPIAAM
// Stau in modulul Documente: sunt inscrisuri pe care CPIAAM le detine si le arhiveaza.
// Responsabilul desemnat pe fiecare sectie se configureaza in Configurare (CFG.sections[i]).
// ═══════════════════════════════════════════════════════════════
var _regPanelOpen={};

function _regSetupCollapse(){
  ['doc-p-resp','doc-p-sanct'].forEach(function(id){
    var pn=document.getElementById(id);if(!pn)return;
    if(!_regPanelOpen[id])pn.classList.add('pn-collapsed');
    var h3=pn.querySelector('.ph h3');if(!h3)return;
    if(!h3.querySelector('.pn-chev')){
      var chev=document.createElement('span');
      chev.className='pn-chev';
      chev.style.cssText='display:inline-block;width:14px;text-align:center;font-size:11px;transition:transform .15s;margin-right:6px;color:var(--txtL)';
      chev.innerHTML=ico('chevron-right','solo');
      h3.insertBefore(chev,h3.firstChild);
    }
    h3.style.cursor='pointer';
    h3.onclick=function(){_regTogglePanel(id)};
  });
}
function _regTogglePanel(id){
  var pn=document.getElementById(id);if(!pn)return;
  var wasCollapsed=pn.classList.contains('pn-collapsed');
  pn.classList.toggle('pn-collapsed',!wasCollapsed);
  _regPanelOpen[id]=wasCollapsed;
  _dtxSchedule();   // tabelul din panou are marime abia acum
}

// Responsabilul IPC desemnat pe o sectie, din configurare
function secResponsible(secId){
  var s=(CFG.sections||[]).find(function(x){return x.id===secId});
  if(!s)return '';
  return (s.ipc_responsible||'').trim();
}

// ── Registrul rapoartelor primite de la responsabilii pe sectii ──
function _regReportsHTML(list){
  var isEN=CFG.lang==='en';
  var faraResp=(CFG.sections||[]).filter(function(s){return !(s.ipc_responsible||'').trim()}).length;
  var h='';
  if(faraResp){
    h+='<div class="ib wrn doc-mb10">'+faraResp+' '+(isEN
      ?'ward(s) have no designated IPC responsible. Set them in Settings → Data entry → IPC responsibles per ward.'
      :'sectii nu au responsabil IPC desemnat. Se completeaza in Configurare → Introducere date → Responsabili IPC pe sectii.')+'</div>';
  }
  h+='<div class="doc-dflex-jcflexend-mb10">'+
    '<button class="btn bo bsm" onclick="editIpcReport()">+ '+(isEN?'Record report':'Inregistreaza raport')+'</button></div>';
  if(!list.length){
    h+='<div class="es"><p>'+(isEN?'No report recorded this year.':'Niciun raport inregistrat in anul curent.')+'</p></div>';
    return h;
  }
  h+='<div class="doc-oxauto"><table class="dt"><thead><tr>'+
    '<th class="doc-w95">'+(isEN?'Received on':'Data primirii')+'</th>'+
    '<th class="doc-w80">'+(isEN?'Period':'Perioada')+'</th>'+
    '<th>'+(isEN?'Ward':'Sectia')+'</th>'+
    '<th>'+(isEN?'Reported by':'Transmis de')+'</th>'+
    '<th>'+(isEN?'Subject':'Continut / constatari')+'</th>'+
    '<th class="doc-w100">'+(isEN?'Follow-up':'Masuri')+'</th>'+
    '<th class="doc-w70"></th></tr></thead><tbody>';
  list.slice().sort(function(a,b){return (b.date||'').localeCompare(a.date||'')}).forEach(function(r){
    var st=r.followup_done
      ?'<span class="bdg bdg-g">'+(isEN?'Done':'Rezolvat')+'</span>'
      :(r.followup?'<span class="bdg bdg-a">'+(isEN?'Pending':'In lucru')+'</span>':'<span class="doc-ctxtL">—</span>');
    h+='<tr><td>'+esc(fmtDate(r.date))+'</td><td class="doc-fs11">'+esc(r.period||'—')+'</td>'+
      '<td>'+esc(rSec(r.section))+'</td><td class="doc-fs12">'+esc(r.reported_by||'—')+'</td>'+
      '<td class="doc-fs12">'+esc(r.subject||'')+(r.findings?'<div class="doc-fs11-ctxtL">'+esc(r.findings)+'</div>':'')+'</td>'+
      '<td>'+st+'</td>'+
      '<td class="act"><button onclick="editIpcReport('+_jsArg(r.id)+(isEN?')" title="Edit">&#9998;</button>':')" title="Editeaza">&#9998;</button>')+
      '<button onclick="delIpcRegistry('+_jsArg(r.id)+(isEN?',\'raport\')" title="Delete">'+ico('trash-2','solo')+'</button></td></tr>':',\'raport\')" title="Sterge">'+ico('trash-2','solo')+'</button></td></tr>');
  });
  h+='</tbody></table></div>';
  return h;
}

async function editIpcReport(id){
  var isEN=CFG.lang==='en';
  var all=await ga('ipc_registry');
  var r=id?all.find(function(x){return x.id===id}):null;if(r)_editRemember('ipc_registry',r);   // v13.98
  if(!r)r={kind:'raport_sectie',date:todayISO(),period:'',section:'',
    reported_by:'',subject:'',findings:'',followup:'',followup_done:false,notes:''};
  openM(id?(isEN?'Edit report':'Editare raport'):(isEN?'Record ward report':'Inregistrare raport de la responsabil'),
    '<div class="fr"><div class="fg"><label>'+(isEN?'Received on':'Data primirii')+'</label><input type="date" id="f-rp-date" value="'+esc(r.date||'')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Reporting period':'Perioada raportata')+'</label>'+
      '<input id="f-rp-period" value="'+esc(r.period||'')+'" placeholder="'+(isEN?'e.g. Q2 2026':'ex: T2 2026, iulie 2026')+'"></div></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Ward':'Sectia')+'</label>'+
      '<select id="f-rp-sec" onchange="_rpFillResp()"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Reported by':'Transmis de')+'</label>'+
      '<input id="f-rp-by" value="'+esc(r.reported_by||'')+'" placeholder="'+(isEN?'designated responsible':'responsabilul desemnat')+'"></div></div>'+
    '<div class="fg"><label>'+(isEN?'Subject':'Continut')+'</label><input id="f-rp-subj" value="'+esc(r.subject||'')+'" placeholder="'+(isEN?'e.g. monthly IPC report':'ex: raport lunar IPC, autocontrol, incident')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Findings':'Constatari')+'</label><textarea id="f-rp-find" rows="3">'+esc(r.findings||'')+'</textarea></div>'+
    '<div class="fg"><label>'+(isEN?'Follow-up required':'Masuri dispuse / de urmarit')+'</label><textarea id="f-rp-fu" rows="2">'+esc(r.followup||'')+'</textarea></div>'+
    '<div class="fg"><label class="docd-dflex-aicenter-g8-curpointer">'+
      '<input type="checkbox" id="f-rp-fud" '+(r.followup_done?'checked':'')+'> '+(isEN?'Follow-up completed':'Masurile au fost realizate')+'</label></div>',
    '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'+
    '<button class="btn bp" onclick="saveIpcReport('+_jsArg(id||null)+')">'+T('btn_save')+'</button>');
  setTimeout(function(){if(typeof attachDirtyTracking==='function')attachDirtyTracking()},50);
}

// Pre-completez „Transmis de" cu responsabilul configurat, dar NU suprascriu ce a scris userul.
function _rpFillResp(){
  var sec=document.getElementById('f-rp-sec'),by=document.getElementById('f-rp-by');
  if(!sec||!by)return;
  if((by.value||'').trim())return;
  by.value=secResponsible(sec.value);
}

async function saveIpcReport(id){
  var mc=document.getElementById('mdc');
  var v=function(s){var el=(mc?mc.querySelector('#'+s):null)||document.getElementById(s);return el?el.value:''};
  var ck=function(s){var el=(mc?mc.querySelector('#'+s):null)||document.getElementById(s);return el?el.checked:false};
  var date=v('f-rp-date'); if(!date){alert(_M('Selectati data.'));return}
  var sec=v('f-rp-sec'); if(needSection(sec))return;
  var rec={kind:'raport_sectie',year:yearOfDate(date),date:date,period:v('f-rp-period').trim(),section:sec,
    reported_by:v('f-rp-by').trim(),subject:v('f-rp-subj').trim(),findings:v('f-rp-find').trim(),
    followup:v('f-rp-fu').trim(),followup_done:ck('f-rp-fud'),notes:''};
  if(id)rec.id=id;
  if(id&&!(await _editCheckConflict('ipc_registry',id)))return;   // v13.98
  await pt('ipc_registry',rec);
  _regPanelOpen['doc-p-resp']=true;
  logActivity(CFG.lang==='en'?(id?'Edited':'Recorded')+' ward IPC responsible report — '+rSec(sec):(id?'Editat':'Inregistrat')+' raport responsabil sectie — '+rSec(sec));toastSaved();
  closeM();render();
}

// ── Registrul propunerilor de sanctiuni ──
const SANCT_STATUS=[
  {v:'inaintata',ro:'Inaintata',en:'Submitted',bdg:'bdg-b'},
  {v:'aprobata',ro:'Aprobata',en:'Approved',bdg:'bdg-g'},
  {v:'respinsa',ro:'Respinsa',en:'Rejected',bdg:'bdg-r'},
  {v:'clasata',ro:'Clasata',en:'Closed',bdg:'bdg-a'}
];
function sanctStatus(v){return SANCT_STATUS.find(function(x){return x.v===v})||SANCT_STATUS[0]}

function _regSanctHTML(list){
  var isEN=CFG.lang==='en';
  var h='<div class="ib inf doc-mb10">'+(isEN
    ? 'Register of disciplinary proposals submitted by the IPC lead. Records the role and the ward only; no personal data (no names) are stored.'
    : 'Registrul propunerilor de sanctiuni inaintate de seful '+esc(_team('g'))+(_roTermOn('regulations.mainOrder','OMS 1101/2016')?' (atributie prevazuta in Anexa 4)':'')+'. Se consemneaza fapta, sectia si destinatarul propunerii, plus rezultatul.')+'</div>';
  h+='<div class="doc-dflex-jcflexend-mb10">'+
    '<button class="btn bo bsm" onclick="editSanct()">+ '+(isEN?'Add proposal':'Adauga propunere')+'</button></div>';
  if(!list.length){
    h+='<div class="es"><p>'+(isEN?'No proposal recorded this year.':'Nicio propunere inregistrata in anul curent.')+'</p></div>';
    return h;
  }
  h+='<div class="doc-oxauto"><table class="dt"><thead><tr>'+
    '<th class="doc-w95">'+(isEN?'Date':'Data')+'</th>'+
    '<th>'+(isEN?'Ward':'Sectia')+'</th>'+
    '<th class="doc-w130">'+(isEN?'Role concerned':'Functia vizata')+'</th>'+
    '<th>'+(isEN?'Non-compliance':'Abaterea constatata')+'</th>'+
    '<th>'+(isEN?'Proposal':'Propunerea')+'</th>'+
    '<th class="doc-w110">'+(isEN?'Submitted to':'Inaintata catre')+'</th>'+
    '<th class="doc-w95">'+(isEN?'Status':'Stare')+'</th>'+
    '<th class="doc-w70"></th></tr></thead><tbody>';
  list.slice().sort(function(a,b){return (b.date||'').localeCompare(a.date||'')}).forEach(function(r){
    var st=sanctStatus(r.status);
    h+='<tr><td>'+esc(fmtDate(r.date))+'</td><td>'+esc(rSec(r.section))+'</td>'+
      '<td class="doc-fs12">'+esc(r.role||'—')+'</td>'+
      '<td class="doc-fs12">'+esc(r.finding||'')+'</td>'+
      '<td class="doc-fs12">'+esc(r.proposal||'')+'</td>'+
      '<td class="doc-fs12">'+esc(r.submitted_to||'—')+'</td>'+
      '<td><span class="bdg '+st.bdg+'">'+esc(isEN?st.en:st.ro)+'</span></td>'+
      '<td class="act"><button onclick="editSanct('+_jsArg(r.id)+(isEN?')" title="Edit">&#9998;</button>':')" title="Editeaza">&#9998;</button>')+
      '<button onclick="delIpcRegistry('+_jsArg(r.id)+(isEN?',\'sanctiune\')" title="Delete">'+ico('trash-2','solo')+'</button></td></tr>':',\'sanctiune\')" title="Sterge">'+ico('trash-2','solo')+'</button></td></tr>');
  });
  h+='</tbody></table></div>';
  return h;
}

async function editSanct(id){
  var isEN=CFG.lang==='en';
  var all=await ga('ipc_registry');
  var r=id?all.find(function(x){return x.id===id}):null;if(r)_editRemember('ipc_registry',r);   // v13.98
  if(!r)r={kind:'sanctiune',date:todayISO(),section:'',role:'',
    finding:'',proposal:'',submitted_to:'',status:'inaintata',result_date:'',notes:''};
  var stOpts=SANCT_STATUS.map(function(s){return '<option value="'+s.v+'"'+(s.v===r.status?' selected':'')+'>'+(isEN?s.en:s.ro)+'</option>'}).join('');
  openM(id?(isEN?'Edit proposal':'Editare propunere'):(isEN?'New proposal':'Propunere de sanctiune'),
    '<div class="fr"><div class="fg"><label>'+(isEN?'Date':'Data')+'</label><input type="date" id="f-sn-date" value="'+esc(r.date||'')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Ward':'Sectia')+'</label><select id="f-sn-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div></div>'+
    '<div class="fg"><label>'+(isEN?'Role concerned':'Functia vizata')+'</label>'+
      '<input id="f-sn-role" value="'+esc(r.role||'')+'" placeholder="'+(isEN?'e.g. nurse, orderly':'ex: asistent medical, infirmiera, medic')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Non-compliance found':'Abaterea constatata')+'</label><textarea id="f-sn-find" rows="2">'+esc(r.finding||'')+'</textarea></div>'+
    '<div class="fg"><label>'+(isEN?'Proposal':'Propunerea')+'</label><textarea id="f-sn-prop" rows="2" placeholder="'+(isEN?'e.g. re-training, written warning':'ex: reinstruire, avertisment scris')+'">'+esc(r.proposal||'')+'</textarea></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Submitted to':'Inaintata catre')+'</label>'+
      '<input id="f-sn-to" value="'+esc(r.submitted_to||'')+'" placeholder="'+(isEN?'e.g. hospital manager':'ex: manager, director medical, sef sectie')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Status':'Stare')+'</label><select id="f-sn-st">'+stOpts+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Resolution date':'Data solutionarii')+'</label><input type="date" id="f-sn-rd" value="'+esc(r.result_date||'')+'"></div></div>'+
    '<div class="fg"><label>'+(isEN?'Notes':'Observatii')+'</label><textarea id="f-sn-n" rows="2">'+esc(r.notes||'')+'</textarea></div>',
    '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'+
    '<button class="btn bp" onclick="saveSanct('+_jsArg(id||null)+')">'+T('btn_save')+'</button>');
  setTimeout(function(){if(typeof attachDirtyTracking==='function')attachDirtyTracking()},50);
}

async function saveSanct(id){
  var mc=document.getElementById('mdc');
  var v=function(s){var el=(mc?mc.querySelector('#'+s):null)||document.getElementById(s);return el?el.value:''};
  var date=v('f-sn-date'); if(!date){alert(_M('Selectati data.'));return}
  var fin=v('f-sn-find').trim(); if(!fin){alert(CFG.lang==='en'?'Describe the non-compliance.':'Descrieti abaterea constatata.');return}
  var rec={kind:'sanctiune',year:yearOfDate(date),date:date,section:v('f-sn-sec'),role:v('f-sn-role').trim(),
    finding:fin,proposal:v('f-sn-prop').trim(),submitted_to:v('f-sn-to').trim(),
    status:v('f-sn-st')||'inaintata',result_date:v('f-sn-rd'),notes:v('f-sn-n').trim()};
  if(id)rec.id=id;
  if(id&&!(await _editCheckConflict('ipc_registry',id)))return;   // v13.98
  await pt('ipc_registry',rec);
  _regPanelOpen['doc-p-sanct']=true;
  logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' disciplinary proposal':(id?'Editata':'Adaugata')+' propunere de sanctiune');toastSaved();
  closeM();render();
}

async function delIpcRegistry(id,what){
  var isEN=CFG.lang==='en';
  if(!confirm(isEN?'Delete this record?':'Stergi aceasta inregistrare?'))return;
  const u=[];await dl('ipc_registry',id,u);
  _regPanelOpen[what==='sanctiune'?'doc-p-sanct':'doc-p-resp']=true;
  logActivity(isEN?'Deleted a record from the IPC team register':'Stearsa inregistrare din registrul '+_team('g'));
  await delDone(u);
}
