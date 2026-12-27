// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Alarmele de la clopotel (1.4, macheta aprobata de user, 25.12.2026): dupa urgenta, cu ce se poate face pe fiecare rand
// ═════════════════════════════════════════════════════════════
// Trepte: „Acum” (depasite, expirate, neraportate, cu termen astazi), „In urmatoarele 7 zile”, „Pana pe <data>” (pana la 30 de zile, pliat), „Amanate”
// (pliat), apoi randurile aplicatiei (sincronizare, atasamente, backup). Clopotelul numara doar randurile din „Acum”.
// Elementele le strange buildNotifications (ui.js), in A.notifications: {kind, icon, title, sub, days, key, act, …}; days = zile pana la termen (negativ =
// depasit; null = fara data, dar de facut acum). Un element fara kind e un rand al aplicatiei (sincronizarea: link 'sync_details').
// „Amana” si „nou” se tin pe calculator, pe numele din „Cine lucreaza acum” (LSP+'alarme' = {nume: {snz: {cheie: data}, seen: [cheie]}}): nu se scriu in
// inregistrari si nu pleaca in fisierul de sincronizare, deci amanarea unuia nu ascunde alarma celorlalti. Cheia contine si data termenului: un termen mutat
// nu mai e amanat. O alarma cu termenul in viitor nu se poate amana dincolo de termen. O alarma amanata ramane si pe „Astazi”, unde documentele, avizele si
// termenele depasite spun data la care revine (almSnoozedNote).
const ALM_DAYS=30,ALM_WEEK=7,ALM_SYNC=3;
const ALM_KEY={dl:d=>'dl|'+d.id+'|'+d.due_date,doc:d=>'doc|'+d.id+'|'+d.date_expiry,bio:(p,a)=>'bio|'+(p.id||p.name)+'|'+(a.nr||'')+'|'+a.date_expiry,
  foc:(f,a,i)=>'foc|'+f.id+'|'+a.action+'|'+a.deadline+(i?'|'+i:''),xdr:r=>'xdr|'+r.id,spc:(y,m)=>'spc|'+y+'|'+m};
let _almSeen0=null,_almMenu='',_almOpen={};

// ── starea pe calculator ──
function almUser(){return String(getCurrentUser()||'')}
// un continut stricat (nu un obiect, o data care nu se citeste) = fara amanari: alarma se vede
function _almStore(){const ob=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};try{return ob(JSON.parse(localStorage.getItem(LSP+'alarme')||'{}'))}catch(e){return {}}}
function almState(){const s=_almStore()[almUser()]||{},z={};Object.keys(s.snz||{}).forEach(k=>{if(/^\d{4}-\d\d-\d\d$/.test(s.snz[k])&&parseDate(s.snz[k]))z[k]=s.snz[k]});return {snz:z,seen:Array.isArray(s.seen)?s.seen:null}}
// intoarce false cand browserul nu mai are loc (almSnooze o spune)
function almSave(s){const o=_almStore(),t=todayISO(),z={};Object.keys(s.snz).forEach(k=>{if(s.snz[k]>t)z[k]=s.snz[k]});
  o[almUser()]={snz:z,seen:s.seen};try{localStorage.setItem(LSP+'alarme',JSON.stringify(o));return true}catch(e){console.warn('alarme',e);return false}}

// ── datele, pure ──
function _almIn(n){const d=todayStart();d.setDate(d.getDate()+n);return dateISO(d)}
// almOpts: cele trei amanari; una care trece de termen devine „La termen”, o singura data. Termenul de maine are doar „Maine”. Pura (dupa ceas).
function almOpts(days,isEN){
  const L=isEN?['Tomorrow','In 3 days','In a week','On the due date']:['Maine','Peste 3 zile','Peste o saptamana','La termen'],out=[];
  [1,3,7].forEach((n,i)=>{const cap=days>0&&n>days,k=cap?days:n;if(!out.some(o=>o.n===k))out.push({n:k,d:_almIn(k),l:cap?L[3]:L[i]})});
  return out;
}
// almSplit: elementele pe trepte, dupa amanari. O data de amanare venita azi sau trecuta nu mai conteaza. Pura (dupa ceas).
function almSplit(items,snz){
  const t=todayISO(),o={now:[],wk:[],far:[],snz:[],app:[]};
  (items||[]).forEach(x=>{
    if(!x.kind){o.app.push(x);return}
    if(snz&&snz[x.key]>t){o.snz.push(x);return}
    if(x.days==null||x.days<=0)o.now.push(x);else if(x.days<=ALM_WEEK)o.wk.push(x);else if(x.days<=ALM_DAYS)o.far.push(x);
  });
  // „Acum”: masurile de focar depasite, alertele XDR si cresterea de cazuri, apoi cele mai vechi depasiri, apoi astazi
  const rk=x=>x.days===0?3:x.kind==='foc'?0:x.kind==='xdr'||x.kind==='spc'?1:2,dd=x=>x.days==null?0:x.days,by=(a,b)=>dd(a)-dd(b)||String(a.title).localeCompare(String(b.title));
  o.now.sort((a,b)=>rk(a)-rk(b)||by(a,b));o.wk.sort(by);o.far.sort(by);o.snz.sort((a,b)=>snz[a.key]<snz[b.key]?-1:snz[a.key]>snz[b.key]?1:by(a,b));
  Object.keys(o).forEach(k=>{if(k!=='app')o[k]=almGroup(o[k],x=>(k==='snz'?snz[x.key]:'')+(x.days<0?'-':x.days===0?'0':'+'))});
  return o;
}
// almGroup: aparitiile aceluiasi sablon din aceeasi treapta (cel putin doua, cu aceeasi stare: depasite / astazi / viitoare) sunt un singur rand, in locul primei
function almGroup(rows,same){
  const by={},out=[];
  rows.forEach(x=>{if(!x.parent){out.push({x:x,keys:[x.key]});return}
    const k=x.parent+'|'+same(x);if(by[k]){by[k].list.push(x);by[k].keys.push(x.key);return}
    out.push(by[k]={x:x,keys:[x.key],list:[x]})});
  out.forEach(r=>{if(r.list&&r.list.length>1){r.x=r.list.reduce((a,b)=>b.days<a.days?b:a);r.n=r.list.length}delete r.list});
  return out;
}
function _almDay(iso,isEN){const s=azDay(parseDate(iso),isEN);return isEN?s:s.charAt(0).toLowerCase()+s.slice(1)}
// almWhen: starea randului, scrisa la fel peste tot. exp = document sau aviz („expirat”), altfel termen. Pura (dupa ceas).
function almWhen(d,exp,isEN){
  if(d==null)return '';
  const wd=d>0?_almDay(_almIn(d),isEN).split(',')[0]:'',z=roNum(Math.abs(d),'zile','zi');
  if(d<0)return exp?(isEN?'expired '+(-d)+(d===-1?' day ago':' days ago'):'expirat de '+z):(isEN?(-d)+(d===-1?' day overdue':' days overdue'):'termen depasit cu '+z);
  if(d===0)return exp?(isEN?'expires today':'expira astazi'):(isEN?'due today':'termen astazi');
  const p=d===1?(isEN?'tomorrow, ':'maine, ')+wd:isEN?'in '+d+' days, '+wd:'peste '+z+', '+wd;
  return exp?(isEN?'expires ':'expira ')+p:p;
}
function almGroupWhen(r,isEN){
  const d=r.x.days,n=r.n;
  if(d<0)return isEN?n+' overdue, the oldest by '+(-d)+(d===-1?' day':' days'):n+' depasite, cel mai vechi cu '+roNum(-d,'zile','zi');
  return isEN?n+' deadlines, the first '+almWhen(d,false,true):roNum(n,'termene')+', primul '+almWhen(d,false,false);
}
// nota de pe „Astazi”: randul e amanat (toate elementele lui), pana la cea mai apropiata data. '' altfel
function almSnoozedNote(keys,snz,isEN){
  const t=todayISO();if(!keys||!keys.length||!keys.every(k=>k&&snz[k]>t))return '';
  return (isEN?'alarm snoozed until ':'alarma amanata pana ')+_almDay(keys.map(k=>snz[k]).sort()[0],isEN);
}

// ── strangerea lor (buildNotifications, ui.js) ──
// d = {docs, deadlines, outbreaks, reg (ipc_registry)}, products = CFG.biocide_products. Pura (dupa ceas si limba).
function almCollect(d,products,isEN){
  const n=[],add=(o)=>{if(o.days===undefined||o.days===null&&!o.always||o.days>ALM_DAYS)return;n.push(o)};
  (d.docs||[]).forEach(x=>{if(!x.date_expiry)return;const dz=_dlDaysLeft(x.date_expiry);
    add({kind:'doc',icon:'file-text',title:x.name||(isEN?'(untitled)':'(fara denumire)'),sub:'Document',days:dz,exp:1,key:ALM_KEY.doc(x),act:'open',id:x.id})});
  (d.deadlines||[]).forEach(t=>{if(!t.due_date||t.status==='trimis'||t.status==='finalizat'||t._isTemplate)return;
    add({kind:'dl',icon:'clock',title:t.name||(isEN?'(untitled)':'(fara denumire)'),sub:t.recipient?(isEN?'For ':'Pentru ')+t.recipient:'',days:_dlDaysLeft(t.due_date),key:ALM_KEY.dl(t),parent:t._parentName||'',act:'done',id:t.id,due:t.due_date})});
  // masurile din planul unui focar deschis, cu termen: aceeasi stare ca pe pagina Focare (focActionLate)
  (d.outbreaks||[]).filter(f=>f.status!=='inchis').forEach(f=>(f.actions||[]).forEach((a,j,l)=>{if(!a||a.status==='finalizat'||!a.deadline)return;
    const nth=l.slice(0,j).filter(b=>b&&b.action===a.action&&b.deadline===a.deadline).length;   // a cata dintre cele scrise la fel
    add({kind:'foc',icon:'activity',title:a.action||(isEN?'Outbreak measure':'Masura de focar'),sub:(isEN?'Outbreak: ':'Focar: ')+(f.name||f.pathogen||''),days:_dlDaysLeft(a.deadline),key:ALM_KEY.foc(f,a,nth),act:'done',id:f.id,aText:a.action,nth:nth,due:a.deadline,y:f.year||yearOfDate(f.date_start),ds:f.date_start||'',de:f.date_stop||''})}));
  // alertele din registrul XDR, deschise si fara „Data raportarii” (insigna „neraportat” din registru)
  (d.reg||[]).filter(r=>r.kind==='amr_alert'&&r.status!=='inchis'&&!r.date_dsp).forEach(r=>
    add({kind:'xdr',icon:'biohazard',title:(r.organism||'—')+', '+_xdrAlertLabel(r),state:isEN?'not reported to '+cpv('authorities.publicHealthDir'):'neraportata la '+phDir('n'),
      sub:_xdrSecName(r.section)+(r.date_sample?(isEN?', sampled on ':', recoltata pe ')+fmtDate(r.date_sample):''),days:null,always:1,key:ALM_KEY.xdr(r),act:'open',id:r.id,y:r.year}));
  // ultimul aviz al fiecarui produs, ca pe pagina Biocide si pe „Astazi”: un aviz vechi, inlocuit de unul nou, nu e o alarma
  (products||[]).forEach(p=>{if(p.in_stock===false)return;const a=bioAvizLatest(p.avize);if(!a||!a.date_expiry)return;
    add({kind:'bio',icon:'spray-can',title:p.name||'',sub:(isEN?'Biocide authorisation':'Aviz de biocid')+(a.nr?' '+a.nr:''),days:_dlDaysLeft(a.date_expiry),exp:1,key:ALM_KEY.bio(p,a),act:'open',id:p.id})});
  return n;
}

// ── lista ──
function almBadge(){return almSplit(A.notifications,almState().snz).now.length}
function _almRow(r,st,isEN,snz,fresh){
  const x=r.x,k=_jsArg(r.keys[0]),when=r.n?almGroupWhen(r,isEN):x.state||almWhen(x.days,x.exp,isEN),title=r.n?x.parent:x.title,
    cls=st==='snz'||st==='far'?'':x.days===0||st==='wk'?' av':' al',menu=_almMenu===r.keys[0];
  const act=st==='snz'?'<button type="button" class="btn bo bsm" onclick="almBack('+k+')">'+(isEN?'Bring back':'Adu inapoi')+'</button>'
    :(x.act==='done'&&!r.n?'<button type="button" class="btn bo bsm" onclick="almDone('+k+')">'+(isEN?'Mark as done':'Finalizeaza')+'</button>':'<button type="button" class="btn bo bsm" onclick="almGo('+k+')">'+(isEN?'Open':'Deschide')+'</button>')+
     (st==='far'?'':'<button type="button" class="btn bo bsm am-z" aria-expanded="'+menu+'" onclick="almMenu('+k+')">'+(isEN?'Snooze':'Amana')+'</button>'+(menu?'<div class="am-m">'+almOpts(x.days,isEN).map(o=>
       '<button type="button" onclick="almSnooze('+k+',\''+o.d+'\')">'+o.l+'<span>'+_almDay(o.d,isEN)+'</span></button>').join('')+'<p>'+(isEN?'It stays under “Snoozed” and on its own page.':'Ramane scrisa la „Amanate” si pe pagina ei.')+'</p></div>':''));
  return '<div class="am-r'+cls+'" data-k="'+esc(r.keys[0])+'"><span class="am-i">'+ico(x.icon,'solo')+'</span><div class="am-t"><button type="button" onclick="almGo('+k+')">'+esc(title)+'</button>'+
    (fresh?'<span class="am-new">'+(isEN?'new':'nou')+'</span>':'')+'<small><strong>'+esc(when)+'</strong>'+(x.sub?' · '+esc(x.sub):'')+(st==='snz'?' · '+(isEN?'back on ':'revine ')+_almDay(snz[r.keys[0]],isEN):'')+'</small></div><div class="am-a">'+act+'</div></div>';
}
function _almApp(x,isEN){
  const idx=A.notifications.indexOf(x),sy=x.link==='sync_details',ago=sy&&x._time?_timeAgo(x._time):'';
  const go=sy?'toggleNotif();showSyncDetails('+idx+')':x.bkp?'almBackup()':'toggleNotif();nav('+_jsArg(x.link)+')';
  return '<div class="am-r am-app"><span class="am-i">'+(/^[a-z0-9-]+$/.test(x.icon||'')?ico(x.icon,'solo'):icoText(x.icon))+'</span><div class="am-t"><span>'+esc(x.text)+'</span>'+(x.sub||ago?'<small>'+esc(x.sub||ago)+'</small>':'')+'</div><div class="am-a"><button type="button" class="btn bo bsm" onclick="'+go+'">'+
    (sy?(isEN?'Details':'Detalii'):x.bkp?(isEN?'Download a backup':'Descarca un backup'):(isEN?'Open':'Deschide'))+'</button></div></div>';
}
function almHTML(items,state,seen0,isEN){
  const S=almSplit(items,state.snz),old=seen0&&new Set(seen0),nNow=S.now.length,nWk=S.wk.length,nSnz=S.snz.length,
    rows=(l,st)=>l.map(r=>_almRow(r,st,isEN,state.snz,!!old&&(st==='now'||st==='wk')&&r.keys.some(k=>!old.has(st+':'+k)))).join('');
  const fold=(k,l,label,sub)=>l.length?'<details class="am-f"'+(_almOpen[k]?' open':'')+' ontoggle="_almOpen.'+k+'=this.open"><summary>'+ico('chevron-right','solo')+'<span>'+label+(sub?' <small>'+sub+'</small>':'')+'</span><span class="am-n">'+l.length+'</span></summary>'+rows(l,k)+'</details>':'';
  const sync=S.app.filter(x=>x.link==='sync_details').slice(0,ALM_SYNC),app=sync.concat(S.app.filter(x=>x.link!=='sync_details'));
  return '<div class="am-h"><h2>'+(isEN?'Alarms':'Alarme')+'</h2><span>'+(isEN?nNow+' now · '+nWk+' in the next 7 days':nNow+' acum · '+nWk+' in urmatoarele 7 zile')+'</span></div><div class="am-b">'+
    (nNow?'<div class="am-g al">'+(isEN?'Now':'Acum')+'<span class="am-n">'+nNow+'</span></div>'+rows(S.now,'now'):'<p class="am-none">'+ico('circle-check','solo')+(nSnz?(isEN?'Nothing else to do now: '+nSnz+(nSnz===1?' alarm is':' alarms are')+' snoozed.':'Nimic altceva de facut acum: '+(nSnz===1?'o alarma e amanata.':roNum(nSnz,'alarme')+' sunt amanate.')):isEN?'Nothing overdue and nothing due today.':'Nimic depasit si nimic cu termen astazi.')+'</p>')+
    (nWk?'<div class="am-g av">'+(isEN?'In the next 7 days':'In urmatoarele 7 zile')+'<span class="am-n">'+nWk+'</span></div>'+rows(S.wk,'wk'):'')+
    fold('far',S.far,(isEN?'Until ':'Pana pe ')+azDay(parseDate(_almIn(ALM_DAYS)),isEN).split(', ')[1],isEN?'documents, authorisations, deadlines':'documente, avize, termene')+
    fold('snz',S.snz,isEN?'Snoozed':'Amanate','')+app.map(x=>_almApp(x,isEN)).join('')+'</div>';
}
// almDraw: lista deschisa, cu derularea si focusul pastrate; retine ce s-a vazut, pentru semnul „nou” de data viitoare
function almDraw(){
  const dd=document.getElementById('notif-dd');if(!dd||!dd.classList.contains('sh'))return;
  const b=dd.querySelector('.am-b'),top=b?b.scrollTop:0,f=dd.contains(document.activeElement)&&document.activeElement.getAttribute('onclick'),s=almState(),isEN=CFG.lang==='en';
  dd.innerHTML=almHTML(A.notifications,s,_almSeen0,isEN);dd.querySelector('.am-b').scrollTop=top;
  if(f){const e=[...dd.querySelectorAll('button')].find(x=>x.getAttribute('onclick')===f)||dd;e.focus({preventScroll:true})}
  const m=dd.querySelector('.am-m');if(m)m.scrollIntoView({block:'nearest'});
  const S=almSplit(A.notifications,s.snz),L=[];['now','wk'].forEach(k=>S[k].forEach(r=>r.keys.forEach(x=>L.push(k+':'+x))));s.seen=L;almSave(s);
}
async function toggleNotif(){
  const dd=document.getElementById('notif-dd'),b=document.getElementById('btn-notif'),on=!dd.classList.contains('sh');
  dd.classList.toggle('sh');if(b)b.setAttribute('aria-expanded',on);if(!on)return;
  _almMenu='';_almOpen={};_almSeen0=almState().seen;
  dd.setAttribute('aria-label',CFG.lang==='en'?'Alarms':'Alarme');almDraw();
  await buildNotifications();   // la zi la fiecare deschidere, nu cum era la ultima afisare a dashboard-ului
}
function almClose(focus){const dd=document.getElementById('notif-dd');if(!dd||!dd.classList.contains('sh'))return;toggleNotif();if(focus)document.getElementById('btn-notif').focus()}
document.addEventListener('click',e=>{const p=e.composedPath();if(!p.some(n=>n.id==='notif-dd'||n.id==='btn-notif'||n.classList&&n.classList.contains('hlp-toast')))almClose()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const dd=document.getElementById('notif-dd');if(!dd||!dd.classList.contains('sh'))return;
  if(_almMenu){_almMenu='';almDraw()}else almClose(true)});

// ── ce se poate face pe un rand ──
function _almFind(key){const S=almSplit(A.notifications,almState().snz);for(const k of ['now','wk','far','snz']){const r=S[k].find(x=>x.keys[0]===key);if(r)return r}return null}
function almMenu(key){_almLast=null;_almMenu=_almMenu===key?'':key;almDraw()}
// Dupa o actiune lista se reface si randul urmator urca sub cursor: al doilea click al unui dublu click nu trebuie sa-l atinga si pe el.
// Se recunoaste dupa timp si loc, fata de ultima actiune facuta: un click pe alt rand merge oricat de repede. Din tastatura (detail 0) nu e nevoie: dupa
// o actiune butonul ei nu mai exista, iar focusul e pe lista.
let _almLast=null;
function _almAgain(){const e=window.event;if(!e||!e.detail)return false;const t=performance.now(),l=_almLast;
  if(l&&t-l.t<700&&Math.abs(e.clientX-l.x)<12&&Math.abs(e.clientY-l.y)<12)return true;
  _almLast={t:t,x:e.clientX,y:e.clientY};return false}
function almSnooze(key,until){
  if(_almAgain())return;
  const r=_almFind(key),s=almState();_almMenu='';if(!r)return almDraw();
  r.keys.forEach(k=>{s.snz[k]=until});
  if(!almSave(s))showToast(CFG.lang==='en'?'The browser has no room left to keep the snooze.':'Browserul nu mai are loc ca sa tina minte amanarea.',6000);
  almRefresh();
}
function almBack(key){if(_almAgain())return;const r=_almFind(key),s=almState();if(r)r.keys.forEach(k=>{delete s.snz[k]});almSave(s);almRefresh()}
// amanarea se vede si pe „Astazi”, deci pagina se redeseneaza cand e deschisa
function almRefresh(){updateNotifBadge();if(A.page==='dashboard')render()}
async function almGo(key){
  const r=_almFind(key);if(!r)return;const x=r.x;almClose();
  if(x.kind==='dl'){_termFilters={search:'',dest:'',status:'active'};_calNavToEvent('termene',x.id)}
  else if(x.kind==='doc'){_docFilters={search:'',cat:'',status:''};svLight('documents',[x.id]);nav('documente')}
  else if(x.kind==='foc'){if(x.y&&!_almFocIn(x,A.year))_cqYear(x.y);_focFilters={status:'',q:''};svLight('outbreaks',[x.id]);dashGoFoc(x.id)}
  else if(x.kind==='xdr'){if(x.y)_cqYear(x.y);_xdrTab='registru';svLight('ipc_registry',[x.id]);nav('xdr')}
  else if(x.kind==='bio'){_bioFilters={search:'',type:'',month:'',tp:'',aviz:'alert'};nav('biocide')}
  else if(x.kind==='spc'){_cqYear(x.y);CFG.dash_view='situatia';nav('dashboard');_cqWait('c1',()=>setTimeout(()=>{const e=document.getElementById('c1');if(e)e.scrollIntoView({block:'center'})},150))}   // graficul cu limita de control e in „Situatia”
}
// focarul se vede pe pagina Focare in anul y (aceeasi regula ca rFocare)
function _almFocIn(x,y){return x.y===y||!!x.ds&&x.ds<=y+'-12-31'&&(!x.de||x.de>=y+'-01-01')}
async function almBackup(){await toolbarBackup();await buildNotifications()}
// „Finalizeaza”: acelasi status ca pe pagina lui (Termene, planul focarului). Inregistrarea se citeste din nou din baza.
// was = undefined: finalizeaza; altfel pune la loc `was`. Intoarce statusul de dinainte, sau null cand elementul nu mai e cum era in lista (sters, mutat,
// finalizat sau redeschis intre timp, aici ori pe alt calculator): atunci nu scrie nimic.
async function almSetDone(x,was){
  const undo=was!==undefined,dn=s=>s==='finalizat'||s==='trimis',st=x.kind==='dl'?'deadlines':'outbreaks',rec=(await ga(st)).find(r=>r.id===x.id);
  const it=!rec?null:x.kind==='dl'?(rec.due_date===x.due?rec:null):(rec.actions||[]).filter(a=>a&&a.action===x.aText&&a.deadline===x.due)[x.nth];
  if(!it||dn(it.status)!==undo)return null;
  const old=it.status||'neinceput';it.status=undo?was:'finalizat';await pt(st,rec);return old;
}
async function almDone(key){
  if(_almAgain())return;
  const r=_almFind(key),E=CFG.lang==='en';if(!r||r.n)return;
  const gone=()=>showToast(E?'It has changed in the meantime; the list is up to date now.':'S-a schimbat intre timp; lista e acum la zi.',6000);
  try{
    const was=await almSetDone(r.x);
    if(was===null){gone();return almAfter()}
    logActivity((E?'Done — ':'Finalizat — ')+r.x.title);
    undoToast('check',(E?'Done: ':'Finalizat: ')+(r.x.title.length>60?r.x.title.slice(0,58)+'…':r.x.title),async()=>{
      try{if(await almSetDone(r.x,was)===null)gone();else logActivity((E?'Reopened — ':'Redeschis — ')+r.x.title)}catch(e){errAlert(e,'Nu s-a putut anula.','It could not be undone.')}
      await almAfter();
    });
  }catch(e){errAlert(e,'Nu s-a putut salva.','It could not be saved.')}
  await almAfter();
}
// lista si, cand arata aceleasi date, pagina; o pagina cu un formular deschis nu se redeseneaza
async function almAfter(){await buildNotifications();if(['dashboard','calendar','focare'].includes(A.page)&&!_userIsEditing())await render()}
