// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — UI — Navigation, Modal, Dark Mode, Notifications
// ═════════════════════════════════════════════════════════════

// SIDEBAR UPDATE
function updateSidebar(){
  document.getElementById('sb-title').textContent=CFG.cpiaam_name||COUNTRY.app.unitName;
  document.getElementById('sb-sub').textContent=CFG.hospital_name||'—';
  // v13.62 - `el.textContent=...` sterge TOTI copiii elementului. Anteturile de grup aveau
  // data-t pe ele insele, deci fiecare apel de aici stergea chevronul si contorul injectate de
  // _sbGroupsInit. La pornire ordinea era norocoasa (updateSidebar rula inaintea injectarii),
  // dar saveCfg() cheama updateSidebar() — deci la primul merge de sync, sau la orice salvare
  // de configurare, indicatorii dispareau si nu mai reveneau pana la reincarcarea paginii.
  // De aceea grupurile pareau ca nu au niciun indiciu ca se pot plia, inca din v13.59.
  // Acum data-t sta pe un <span> interior; re-injectarea de mai jos e a doua plasa de siguranta.
  document.querySelectorAll('[data-t]').forEach(el=>{el.textContent=T(el.dataset.t)});
  // v0.2 EU - titlurile (tooltip) din bara de sus, eticheta afisata pe sidebar-ul minimizat si fisierul
  // de sincronizare din meniu erau fixe, in romana, in index.html.
  document.querySelectorAll('[data-t-title]').forEach(el=>{el.title=T(el.dataset.tTitle)});
  document.querySelectorAll('.ni[data-tooltip]').forEach(a=>{const s=a.querySelector('[data-t]');if(s)a.dataset.tooltip=s.textContent});
  var _rcd=document.getElementById('sync-reconnect-desc');if(_rcd)_rcd.textContent=(CFG.lang==='en'?'Select '+COUNTRY.app.dataFileName+' again':'Re-selecteaza '+COUNTRY.app.dataFileName);
  if(typeof _sbGroupsInit==='function')_sbGroupsInit();
  document.getElementById('sb-footer').innerHTML=
    (CFG.lang==='en'?'<div>Developed by <strong>Dr. Chitu Robert Stefan</strong><br>with the assistance of Claude AI (Anthropic)<br>&copy; 2025&ndash;':'<div>Dezvoltat de <strong>Dr. Chitu Robert Stefan</strong><br>cu asistenta Claude AI (Anthropic)<br>&copy; 2025&ndash;')+new Date().getFullYear()+' &middot; <a href="#" onclick="_goSecuritate();return false" class="sbf-ctxtL-fs11">EUPL-1.2</a></div>'+   // 0.44 (P3): licenta, textul pe pagina Securitate
    '<div class="sbf-mt4">v'+APP_VERSION+' &middot; '+(CFG.lang==='en'?'Local data':'Date locale')+' — IndexedDB</div>'+
    '<div class="sbf-mt4"><a href="#" onclick="event.preventDefault();nav(\'terms\')" class="sb-terms sbf-fs11-tdunderline">'+T('sb_termeni')+'</a></div>';
}

// NAVIGATION, MODAL, UTILITIES
// ═══════════════════════════════════════════════════════════════
// PT a fost sters in v13.74: constanta cu titlurile paginilor era COD MORT (zero utilizari).
// Titlul din bara de sus vine din getPageTitle(), care are propria harta de chei de traducere.
// Descoperit cand pagina ICD noua afisa „Dashboard" desi ii adaugasem titlul in PT.


// 1.3 (cererea userului, 23.12.2026) - stIntro: caseta cu poveste a unei pagini intra animata o singura data, la prima deschidere a paginii dupa
// pornirea aplicatiei (la fel ca „Astazi”, dash_azi.js); clasa sta pe #app-mn inainte de randare, deci textul nu apare de doua ori. Filtrele nu o repornesc.
const _stSeen={};
function stIntro(k){if(_stSeen[k])return;_stSeen[k]=1;const m=document.getElementById('app-mn');if(m){m.classList.add('st-in');setTimeout(()=>m.classList.remove('st-in'),2500)}}
function nav(p,opts){
  // v0.10 - plecarea din Configurare cu carduri nesalvate cere confirmare (config_page.js, _cfgHasDirty)
  if(A.page==='config'&&p!=='config'&&typeof _cfgHasDirty==='function'&&_cfgHasDirty()&&!confirm(_M('Ai modificari nesalvate in Configurare (cardurile marcate „nesalvat”). Pleci fara sa le salvezi?')))return;
  if(p==='dashboard'&&A.page!=='dashboard')_azDone={};   // 1.3: fisele bifate raman cat stai pe dashboard, apoi pleaca (dash_azi.js)
  stIntro(p==='dashboard'?p+':'+dashView():p);
  cfForget();   // 1.4: lista deschisa dintr-o cifra nu trece pe alta pagina (cifra.js)
  A.page=p;document.querySelectorAll('.ni').forEach(n=>n.classList.toggle('a',n.dataset.p===p));
  document.querySelectorAll('.sb-hl').forEach(function(n){n.classList.toggle('a',n.dataset.p===p)});
  _sbRevealGroup(p);
  // Calendar tab override: nav('calendar', {calTab:'termene'}) preserves custom tab
  if(p==='calendar'){_calTab=(opts&&opts.calTab)||'calendar'}
  // Highlight target: nav(page, {highlightId:42}) scrolls to + flashes element after render
  if(opts&&opts.highlightId!=null)window._navHighlight={page:p,id:opts.highlightId};
  if(p==='autocontrol'&&typeof _acOnNav==='function')_acOnNav();   // 0.38 (P6): editia EU intra pe pagina principala
  if(p==='obiective'&&typeof _msOnNav==='function')_msOnNav();   // povestea unei masuri (masuri.js): intrarea din meniu deschide Monitorizarea
  if(p==='consum_atb'&&typeof _dddOnNav==='function')_dddOnNav();   // 1.2 (pagini incarcate): intrarea din meniu duce pe fila Sumar
  document.getElementById('pt').textContent=getPageTitle(p);closeSidebar();dch();render()}
// 1.3 (2, cererea userului, 23.12.2026) - dupa o salvare facuta de utilizator, randul inregistrarii se lumineaza scurt in lista de pe pagina, ca sa se
// vada unde a intrat; daca nu se vede acolo (alt an in bara de sus, filtru, alta pagina a listei, grupa pliata), mesajul „Salvat” o spune.
// pt() tine minte inregistrarea (_svLast, core.js), toastSaved() o pune la rand, render() o arata. Randul se gaseste dupa butoanele lui, care au id-ul in
// onclick, deci o lista noua nu cere nimic in plus; un card fara buton cu id-ul lui primeste data-rid, iar capul unei grupe pliate poarta id-urile
// randurilor ascunse (svRid): se lumineaza el, fara sa se deschida grupa.
let _svQ=[],_svHold='',_svToast=null;
function svMark(toast,more){
  const l=_svLast;_svLast=null;_svToast=toast;_svHold=more?'wait':'';
  if(l&&Date.now()-l.t<5000&&!_svQ.some(x=>x.id===l.id))_svQ.push(l);
}
// svLight: aceeasi lumina pe randurile unei liste deschise din alt loc („De cand ai lipsit”, dash_absent.js); un rand care nu se vede nu e un repros
function svLight(s,ids){_svQ=ids.slice(0,40).map(id=>({s:s,id:id,quiet:true}));_svHold=''}
function svRid(l){return ' data-rid="'+esc(l.map(r=>r.id).join(' '))+'"'}
function _svHas(on,id){return typeof id==='number'?new RegExp('\\('+id+'[,)]').test(on):on.includes(JSON.stringify(id))}
function _svRows(mn,id){
  const out=new Set();
  mn.querySelectorAll('[onclick]').forEach(e=>{if(_svHas(e.getAttribute('onclick'),id)){const r=e.closest('tr,.term-h,.foc-h');if(r)out.add(r)}});
  mn.querySelectorAll('[data-rid]').forEach(e=>{if(e.dataset.rid.split(' ').includes(String(id)))out.add(e)});
  // rand intr-un <details> inchis (miscarile unui produs biocid): se lumineaza titlul lui, al celui mai din afara, care se vede
  return [...new Set([...out].map(e=>{let d=e.closest('details:not([open])'),t=e;while(d){t=d.querySelector('summary')||d;d=d.parentElement.closest('details:not([open])')}return t}))];
}
async function _svShow(){
  if(!_svQ.length)return;
  if(_svHold){_svHold='seen';return}
  const mn=document.getElementById('app-mn'),q=_svQ;_svQ=[];if(!mn)return;
  const vis=[],lost=[];
  q.forEach(x=>{const r=_svRows(mn,x.id).filter(e=>e.getClientRects().length);if(r.length)vis.push(...r);else if(!x.quiet)lost.push(x)});
  vis.sort((a,b)=>!!b.closest('.cf-w')-!!a.closest('.cf-w'));   // lista deschisa din cifra (cifra.js) e mai aproape de ce facea userul
  if(vis.length){
    vis.forEach(e=>{e.classList.add('sv-row');setTimeout(()=>e.classList.remove('sv-row'),3200)});
    // prima celula, nu randul: un rand mai lat decat ecranul (telefon) ar misca tabelul si lateral
    const b=vis[0].getBoundingClientRect(),still=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
    if(b.top<100||b.bottom>window.innerHeight-20)(vis[0].cells?vis[0].cells[0]:vis[0]).scrollIntoView({block:'center',behavior:still?'auto':'smooth'});
  }
  const n=await _svNote(mn,lost);if(n)_svSay(n);
}
// de ce nu se vede randul; '' cand pagina nu are o lista a acelui registru (o proba salvata de pe pagina cu carduri), deci nu e nimic de explicat
async function _svNote(mn,lost){
  if(!lost.length)return '';
  const E=CFG.lang==='en',x=lost[lost.length-1];
  // fisa IAAM spune singura anul, intr-un mesaj (saveIAAM)
  if(x.y&&+x.y!==+A.year)return x.s==='iaam'?'':E?'It is in '+x.y+'; the top bar shows '+A.year+'.':'E in anul '+x.y+'; bara de sus arata '+A.year+'.';
  const on=[...mn.querySelectorAll('tr [onclick],.term-h [onclick],.foc-h [onclick]')].map(e=>e.getAttribute('onclick'));
  if(!on.length||!(await ga(x.s)).some(r=>on.some(o=>_svHas(o,r.id))))return '';
  return E?'It is not in the list shown now: a filter, another page of the list or a folded group hides it.':'Nu se vede in lista de acum: o ascunde un filtru, alta pagina a listei sau o grupa pliata.';
}
function _svSay(n){
  let t=_svToast;if(!t||!t.isConnected){t=showToast(CFG.lang==='en'?'Saved':'Salvat');t.classList.add('sv');t.insertAdjacentHTML('afterbegin',ico('check'))}
  const s=document.createElement('small');s.textContent=n;t.appendChild(s);
  clearTimeout(t._tm);t._tm=setTimeout(()=>t.remove(),8000);
}
// 1.3 (4, lista aprobata de user la 23.12.2026) - dupa o stergere facuta de utilizator: randul dispare si cele de sub el urca in locul lui, apoi pagina se
// redeseneaza, iar mesajul are „Anuleaza” cat timp linia de sub text se scurteaza (DEL_MS; mouse-ul sau focusul pe mesaj o opresc). undo = lista
// umpluta de dl(). Orice stergere noua din pagini se termina cu delDone(undo), nu cu render().
var DEL_MS=8000;
async function delDone(undo){
  await _delFold(undo);await render();
  if(undo.length)_delToast(undo);
}
async function _delFold(undo){
  const mn=document.getElementById('app-mn');
  if(!mn||undo.length>5||window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const rows=undo.flatMap(x=>_svRows(mn,x.rec.id)).filter(e=>e.getClientRects().length);if(!rows.length)return;
  rows.forEach(e=>{
    const h=e.getBoundingClientRect().height;e.classList.add('dl-out');
    if(e.tagName==='TR'&&e.parentNode)[...e.parentNode.children].slice([...e.parentNode.children].indexOf(e)+1).slice(0,40).forEach(n=>{n.style.setProperty('--dl-h',-h+'px');n.classList.add('dl-up')});
  });
  await new Promise(ok=>setTimeout(ok,300));
}
function _delToast(undo){
  const E=CFG.lang==='en',n=undo.length;
  undoToast('trash-2',n===1?(E?'Deleted':'Sters'):E?n+' records deleted':roNum(n,'inregistrari sterse','inregistrare stearsa'),()=>_delUndo(undo));
}
// mesajul cu „Anuleaza” DEL_MS (stergerea, „Finalizeaza” din alarme); fn = ce se intampla la „Anuleaza”
function undoToast(icon,text,fn){
  const E=CFG.lang==='en',t=showToast(text,DEL_MS);
  t.classList.add('dl');t.insertAdjacentHTML('afterbegin',ico(icon));
  const b=document.createElement('button');b.type='button';b.className='dl-undo';b.textContent=E?'Undo':'Anuleaza';
  b.onclick=()=>{b.disabled=true;clearTimeout(t._tm);t.remove();fn()};
  const bar=document.createElement('i');bar.className='dl-bar';t.append(b,bar);
  const hold=()=>{clearTimeout(t._tm);t.classList.add('hold')},go=()=>{if(!t.isConnected||t.matches(':hover')||t.contains(document.activeElement))return;clearTimeout(t._tm);t.classList.remove('hold');t._tm=setTimeout(()=>t.remove(),DEL_MS)};
  t.addEventListener('mouseenter',hold);t.addEventListener('focusin',hold);t.addEventListener('mouseleave',go);t.addEventListener('focusout',()=>setTimeout(go,0));
}
async function _delUndo(undo){
  const E=CFG.lang==='en';let back;
  try{back=await dlUndo(undo)}catch(e){errAlert(e,'Stergerea nu a putut fi anulata.','The deletion could not be undone.');return}
  if(!back.length){showToast(E?'The record has changed in the meantime; nothing was undone.':'Inregistrarea s-a schimbat intre timp; nu s-a anulat nimic.',6000);return}
  logActivity(E?'Undid a deletion ('+back.length+')':'Stergere anulata ('+back.length+')');
  const t=showToast(E?(back.length===1?'Restored':back.length+' records restored'):back.length===1?'Pusa la loc':roNum(back.length,'inregistrari puse la loc','inregistrare pusa la loc'));
  t.classList.add('sv');t.insertAdjacentHTML('afterbegin',ico('check'));
  back.slice(0,20).forEach(x=>{_svLast={s:x.s,id:x.rec.id,y:x.rec.year,t:Date.now()};svMark(t)});
  // un formular deschis in pagina nu se redeseneaza (s-ar pierde ce s-a scris); lista apare la zi cand se inchide
  if(!_userIsEditing())render();
}
function dch(){Object.values(A.charts).forEach(c=>{try{c.destroy()}catch(e){}});A.charts={}}
// Intoarce promisiunea, ca apelantii care au nevoie sa stie CAND s-a terminat randarea sa poata
// astepta (startup-ul o foloseste ca sa nu ascunda ecranul de incarcare prea devreme).
// Apelantii care o ignora se comporta exact ca inainte.
function render(){return Promise.resolve(renderPage(A.page)).then(function(r){_chartsGc();_esOneFilled();_cfAfter();_svShow();return r})}
// 0.34 - regula 0.9 (un singur buton plin pe pagina): cand pagina arata un ecran gol cu actiunea lui (butonul plin din .es, 54), celelalte
// butoane pline ale paginii trec pe contur, ca actiunea ecranului gol sa fie singura evidentiata (la Consum erau doua: „+ Add
// Consumption” si „Import Data”). Doar in pagina (#app-mn), dupa randare; dialogurile nu sunt atinse.
function _esOneFilled(){
  var mn=document.getElementById('app-mn');if(!mn)return;
  var keep=mn.querySelector('.es .btn.bp');if(!keep)return;
  mn.querySelectorAll('.btn.bp').forEach(function(b){if(b!==keep){b.classList.remove('bp');b.classList.add('bo')}});
}
// 0.34 (R3) - graficele unei pagini parasite care nu stau in A.charts (Consum, Multi-an) ramaneau in Chart.instances, cu
// canvas-ul scos din pagina. Dupa fiecare randare se distrug cele al caror canvas nu mai e in document. Graficele pentru Word
// (wChartImage) isi lipesc canvas-ul in document cat se deseneaza, deci nu sunt atinse.
function _chartsGc(){
  if(typeof Chart==='undefined'||!Chart.instances)return;
  Object.values(Chart.instances).forEach(function(c){try{if(!c.canvas||!c.canvas.isConnected)c.destroy()}catch(e){}});
}
// v13.94 (G-24) - redesenare care pastreaza focusul si cursorul in campul din care a pornit.
// `render()` reconstruieste pagina, deci campul de cautare disparea din DOM la fiecare litera si
// userul trebuia sa dea click in el dupa fiecare caracter (audituri, biocide, documente, calendar…).
async function _renderKeepFocus(){
  var el=document.activeElement,id=el&&el.id,pos=null;
  try{pos=el&&el.selectionStart}catch(e){}
  await renderPage(A.page);
  if(id){var n=document.getElementById(id);if(n){n.focus();try{if(pos!=null)n.setSelectionRange(pos,pos)}catch(e){}}}
}
function changeYear(d){A.year+=d;document.getElementById('ys').value=A.year;render()}

var _formDirty=false,_formTrack=null;   // _formTrack: dialogul deschis urmareste modificarile (attachDirtyTracking)
function openM(t,body,foot){const m=document.getElementById('mdc');
  _formDirty=false;_formTrack=null;m.classList.remove('iw-modal');
  m.innerHTML='<div class="mh"><h3>'+t+'</h3><button class="cx" onclick="safeCloseM()">&times;</button></div><div class="mb">'+body+'</div>'+(foot?'<div class="mf">'+foot+'</div>':'');
  document.getElementById('mov').classList.add('sh');
  // A2-03 - focusul se aseaza singur in primul camp editabil. Inainte ramanea pe BODY, deci
  // intr-un formular cu 14 campuri userul trebuia sa ia mouse-ul ca sa inceapa sa scrie.
  // Sarim peste input[type=file] (deschide un dialog de sistem la Enter) si peste campurile
  // ascunse sau dezactivate. setTimeout, ca sa apuce randarea sa se aseze.
  setTimeout(function(){
    try{
      var f=m.querySelector('.mb input:not([type=file]):not([type=hidden]):not([disabled]):not([readonly]),.mb select:not([disabled]),.mb textarea:not([disabled]):not([readonly])');
      // 1.4: un camp cu data-nofocus nu primeste focusul singur (cautarea de germeni isi deschide lista la focus, peste germenii cazului)
      if(f&&f.offsetParent!==null&&!f.hasAttribute('data-nofocus'))f.focus({preventScroll:true});
    }catch(e){}
  },60);
}
function closeM(){_formDirty=false;document.getElementById('mov').classList.remove('sh');if(_svHold==='seen'){_svHold='';_svShow()}}
function markFormDirty(){_formDirty=true}
// 1.2: ascultatorul e pe caseta dialogului, nu pe fiecare camp: prinde si campurile adaugate dupa deschidere (rand nou, maparea importului). openM il
// opreste, deci fiecare dialog cu date de salvat il cere. Nu conteaza campurile care se salveaza singure la schimbare (avizele produsului) si cele
// din o.skip (alegerea unui fisier sau a unui profil nu e o munca de pierdut).
function attachDirtyTracking(o){
  const mo=document.getElementById('mdc');if(!mo)return;
  _formTrack=o||{};
  if(mo._dirtyOn)return;mo._dirtyOn=true;
  const h=function(e){var t=e.target;if(!_formTrack||!t||!t.matches||!t.matches('input,select,textarea'))return;
    if(_formTrack.skip&&t.matches(_formTrack.skip))return;
    if(/saveCfg\(|_bioAvizDate/.test(t.getAttribute('onchange')||''))return;
    markFormDirty()};
  mo.addEventListener('change',h);mo.addEventListener('input',h);
}
function safeCloseM(){
  if(_formDirty){showUnsavedWarning();return}
  closeM();
}
// onClose (1.2) = ce se inchide la „fara salvare” (antibiograma germenului, peste fisa); fara el, dialogul
var _unsavedClose=null;
function showUnsavedWarning(onClose){
  if(document.getElementById('unsaved-warning'))return;
  _unsavedClose=onClose||null;
  var isEN=CFG.lang==='en';
  const d=document.createElement('div');d.id='unsaved-warning';
  /* D5a: regula #unsaved-warning din styles.css */
  d.innerHTML='<div class="uwd-bgcard-r12-p24-xw360-w90p-tacenter-b">'+
    '<div class="uwd-fs28-mb12">'+ico('triangle-alert','solo')+'</div>'+
    (isEN?'<h3 class="uwd-fs16-b600-cneutral-mb8">Unsaved data</h3>':'<h3 class="uwd-fs16-b600-cneutral-mb8">Date nesalvate</h3>')+
    (isEN?'<p class="uwd-fs13-ctxtL-mb20">You have entered data that has not been saved. Are you sure you want to close without saving?</p>':'<p class="uwd-fs13-ctxtL-mb20">Ai date introduse care nu au fost salvate. E\u0219ti sigur c\u0103 vrei s\u0103 \u00EEnchizi f\u0103r\u0103 s\u0103 salvezi?</p>')+
    '<div class="uwd-dflex-g10-jccenter">'+
    (isEN?'<button class="btn bo uwd-mw120" onclick="dismissWarningAndClose()">Close without saving</button>':'<button class="btn bo uwd-mw120" onclick="dismissWarningAndClose()">\u00CEnchide f\u0103r\u0103 salvare</button>')+
    (isEN?'<button class="btn bp uwd-mw120" onclick="dismissWarning()">Stay in the form</button>':'<button class="btn bp uwd-mw120" onclick="dismissWarning()">R\u0103m\u00E2n \u00EEn formular</button>')+
    '</div></div>';
  document.body.appendChild(d);
}
function dismissWarning(){const w=document.getElementById('unsaved-warning');if(w)w.remove()}
function dismissWarningAndClose(){dismissWarning();var f=_unsavedClose;_unsavedClose=null;if(f){f();return}_formDirty=false;closeM()}
// 1.3 (cererea userului, 23.12.2026) - un mesaj care trimite undeva are drumul in el: fereastra aplicatiei in locul lui alert(), care nu poate avea
// link. o = {title, text, link: {text (bucata din text care devine legatura), fn}, go: {label, fn}}; fara `go`, doar Inchide. Sta pe un strat propriu (#go-notice),
// nu in #mov: mesajul poate veni din sondajul de sincronizare, peste o fisa deschisa, pe care openM ar sterge-o.
var _goNoticeFn={},_goNoticeFocus=null;
function showGoNotice(o){
  closeGoNotice();
  var isEN=CFG.lang==='en',g=o.go||null,txt=esc(o.text||''),lk=o.link?esc(o.link.text):'';
  if(lk)txt=txt.split(lk).join('<a href="#" class="gon-link" onclick="goNoticeGo(\'link\');return false">'+lk+'</a>');
  _goNoticeFn={link:lk?o.link.fn:null,go:g?g.fn:null};_goNoticeFocus=document.activeElement;
  var d=document.createElement('div');d.id='go-notice';d.setAttribute('role','alertdialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','gon-t');d.setAttribute('aria-describedby','gon-x');
  d.innerHTML='<div class="gon-box"><h3 class="gon-title" id="gon-t">'+ico('triangle-alert')+esc(o.title||'')+'</h3><p class="gon-text" id="gon-x">'+txt+'</p><div class="gon-btns">'+
    '<button class="btn bo" onclick="closeGoNotice()">'+(isEN?'Close':'Inchide')+'</button>'+
    (g?'<button class="btn bp" onclick="goNoticeGo(\'go\')">'+esc(g.label)+'</button>':'')+'</div></div>';
  document.body.appendChild(d);
  var b=d.querySelector('.btn.bp')||d.querySelector('.btn');if(b)b.focus({preventScroll:true});
}
function closeGoNotice(){var d=document.getElementById('go-notice');if(!d)return;d.remove();_goNoticeFn={};
  var f=_goNoticeFocus;_goNoticeFocus=null;try{if(f&&f.isConnected&&f.focus)f.focus({preventScroll:true})}catch(e){}}
// Drumul din mesaj: o fisa cu date nesalvate intreaba intai (ca X-ul ei), apoi se inchide si se deschide pagina
function goNoticeGo(w){
  var fn=_goNoticeFn[w];closeGoNotice();if(fn)_goNoticeRun(fn);
}
function _goNoticeRun(fn){
  // antibiograma sta deasupra fisei IAAM si are steagul ei de date nesalvate
  if(document.getElementById('abg-ov')){var next=function(){closeAbgModal();_goNoticeRun(fn)};if(_abgDirty)showUnsavedWarning(next);else next();return}
  var mov=document.getElementById('mov');
  if(!mov||!mov.classList.contains('sh')){fn();return}
  if(_formDirty){showUnsavedWarning(function(){closeM();fn()});return}
  closeM();fn();
}
// A1-07 (v13.61) — plasa de siguranta pentru overlay-ul de generare.
// 10 din 27 de generatoare nu aveau try/finally, deci o eroare la mijloc lasa ecranul blocat
// definitiv. Acum overlay-ul se ascunde singur daca generarea nu s-a incheiat in timp util,
// iar userul poate oricum sa iasa cu Escape sau click pe fundal.
var _genWatchdog=null;
function showGen(t){
  document.getElementById('gen-txt').textContent=t||(CFG.lang==='en'?'Generating...':'Se genereaza...');
  document.getElementById('genov').classList.add('sh');
  if(_genWatchdog)clearTimeout(_genWatchdog);
  _genWatchdog=setTimeout(function(){
    var ov=document.getElementById('genov');
    if(ov&&ov.classList.contains('sh')){
      hideGen();
      if(typeof showToast==='function')showToast(CFG.lang==='en'
        ?'Generation took too long or failed. Nothing was saved — try again.'
        :'Generarea a durat prea mult sau a esuat. Nu s-a salvat nimic — incearca din nou.');
    }
  },90000);
}
function hideGen(){
  if(_genWatchdog){clearTimeout(_genWatchdog);_genWatchdog=null}
  document.getElementById('genov').classList.remove('sh');
}
// Iesire manuala: Escape sau click pe fundalul overlay-ului.
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){var ov=document.getElementById('genov');if(ov&&ov.classList.contains('sh'))hideGen()}
});
async function delRec(store,id){if(!confirm(T('confirma_stergere')))return;const u=[];await dl(store,id,u);await delDone(u)}

// ═══════════════════════════════════════════════════════════════
// ROUTER
// ═══════════════════════════════════════════════════════════════
async function renderPage(p){const el=document.getElementById('pc');dch();switch(p){
  case'dashboard':return rDash(el);case'iaam':return rIAAM(el);case'focare':return rFocare(el);case'icd':return rICD(el);case'aes':return rAES(el);case'autocontrol':return rAuto(el);
  case'deseuri':return rDes(el);case'statistici':return rStatistici(el);case'biocide':return rBio(el);case'pps':return rPPS(el);case'consum_atb':return rConsumATB(el);
  case'antibiograma':return rAntibiograma(el);case'xdr':return rXDR(el);case'documente':return rDoc(el);case'termene':A.page='calendar';return rCalendar(el);case'calendar':return rCalendar(el);
  case'audituri':return rAudit(el);case'obiective':return rObiective(el);case'instruire':return rInstr(el);
  case'rapoarte':return rRap(el);case'multian':return rMultiAn(el);case'config':return rCfg(el);case'ajutor':return rAjutor(el);
  case'manual':return rManual(el);case'changelog':return rChangelog(el);case'about':return rAbout(el);case'terms':return rTerms(el);case'securitate':return rSecuritate(el);
  default:el.innerHTML=(CFG.lang==='en'?'<p>Page not found.</p>':'<p>Pagina nu exista.</p>')}}


// ═══════════════════════════════════════════════════════════════
// 5A.1 — DARK MODE
// ═══════════════════════════════════════════════════════════════
function toggleSidebar(){
  const sb=document.getElementById('app-sb'),ov=document.getElementById('sb-overlay');
  sb.classList.toggle('sb-open');ov.classList.toggle('sb-show');
}
function closeSidebar(){
  const sb=document.getElementById('app-sb'),ov=document.getElementById('sb-overlay');
  sb.classList.remove('sb-open');ov.classList.remove('sb-show');
}
// ── Sidebar collapse (hamburger) ──
var _sbCollapsed=localStorage.getItem(LSP+'sb_collapsed')==='true';
function toggleSbCollapse(){
  _sbCollapsed=!_sbCollapsed;
  localStorage.setItem(LSP+'sb_collapsed',_sbCollapsed);
  applySbCollapse();
}
function applySbCollapse(){
  var sb=document.getElementById('app-sb');
  var mn=document.getElementById('app-mn');
  if(!sb)return;
  if(_sbCollapsed){sb.classList.add('sb-mini');if(mn)mn.classList.add('mn-expanded')}
  else{sb.classList.remove('sb-mini');if(mn)mn.classList.remove('mn-expanded')}
  // Re-render page after CSS transition completes to fix chart dimensions
  setTimeout(function(){render()},350);
}
function toggleDark(){
  A.darkMode=!A.darkMode;CFG.dark_mode=A.darkMode;localStorage.setItem(LSP+'dark_mode',A.darkMode?'true':'false');saveCfg();applyDark()}
async function toggleLang(){
  CFG.lang=CFG.lang==='ro'?'en':'ro';updateMO();await saveCfg();updateLangUI();render()}
// 1.0 G5 (punctul 2a Fable, 01.12.2026) - titlurile celor trei butoane din bara de sus, in limba interfetei; scrise si la pornire (init.js), nu doar
// la schimbarea limbii: textul static din index.html e in engleza de la G5-f, deci in romana, dupa o repornire, ramaneau englezesti.
function tbTitles(){
  const isEN=CFG.lang==='en';
  const bkp=document.getElementById('btn-bkp');if(bkp)bkp.title=isEN?'Download a backup':'Descarca un backup';
  const sv=document.getElementById('btn-save');if(sv)sv.title=isEN?'Save data now':'Salveaza datele acum';
  const dk=document.getElementById('btn-dark');if(dk)dk.title=isEN?'Day/Night mode':'Mod zi/noapte';}
function updateLangUI(){
  const btn=document.getElementById('btn-lang');if(btn)btn.textContent=CFG.lang==='ro'?'RO':'EN';
  if(typeof demoBandRefresh==='function')demoBandRefresh();   // 1.0 G0-d: banda demo in limba curenta
  tbTitles();
  updateSidebar();updateSyncIndicator();
  document.getElementById('pt').textContent=getPageTitle(A.page);
  if(typeof cqLang==='function')cqLang();   // 1.3 - cautarea rapida (cauta.js)
  if(typeof _a11yPass==='function')_a11yPass(document);}
function getPageTitle(p){
  const map={aes:'pt_aes',icd:'pt_icd',focare:'pt_focare',statistici:'pt_statistici',dashboard:'pt_dashboard',iaam:'pt_iaam',autocontrol:'pt_autocontrol',deseuri:'pt_deseuri',
    biocide:'pt_biocide',pps:'pt_pps',consum_atb:'pt_consum_atb',antibiograma:'pt_antibiograma',xdr:'pt_xdr',documente:'pt_documente',termene:'pt_termene',calendar:'pt_calendar',
    audituri:'pt_audituri',obiective:'pt_obiective',instruire:'pt_instruire',rapoarte:'pt_rapoarte',multian:'pt_multian',
    config:'pt_config',ajutor:'pt_ajutor',manual:'pt_manual',changelog:'pt_changelog',about:'pt_despre',terms:'pt_terms',securitate:'pt_securitate'};
  if(p==='autocontrol')return CFG.lang==='en'?'Quality Control':'Autocontrol';   // 0.38 (P6, A8, D2): familia e in subtitlu
  return T(map[p]||'pt_dashboard')}
// 1.2 (PLAN_TEME) - tema de culori si meniul: atributele data-theme / data-menu de pe <html> (blocul TEME din styles.css, generat de
// dev-tools/eu-tools/teme_css.js). themeId / themeMenu intorc o valoare cunoscuta (altfel implicita), deci o valoare veche sau stricata
// din localStorage nu lasa aplicatia fara tema. setTheme / setMenuStyle: ca toggleDark, pe calculator (localStorage + CFG, protectedKeys).
function themeId(v){return (typeof THEMES!=='undefined'&&THEMES.some(function(t){return t.id===v}))?v:(typeof THEME_DEFAULT!=='undefined'?THEME_DEFAULT:'')}
function themeMenu(v){return (typeof THEME_MENUS!=='undefined'&&THEME_MENUS.indexOf(v)>=0)?v:(typeof THEME_MENU_DEFAULT!=='undefined'?THEME_MENU_DEFAULT:'')}
function setTheme(v){A.theme=themeId(v);dashThemeHintDone();CFG.theme=A.theme;localStorage.setItem(LSP+'theme',A.theme);saveCfg();applyDark()}
function setMenuStyle(v){A.menuTheme=themeMenu(v);dashThemeHintDone();CFG.theme_menu=A.menuTheme;localStorage.setItem(LSP+'theme_menu',A.menuTheme);saveCfg();applyDark()}
function setDarkMode(on){if(!!A.darkMode!==!!on)toggleDark()}
function applyDark(){
  var before=(typeof palSnapshot==='function'&&document.body)?palSnapshot():null;
  var de=document.documentElement;
  if(A.theme===undefined)A.theme=themeId(CFG.theme);if(A.menuTheme===undefined)A.menuTheme=themeMenu(CFG.theme_menu);
  if(A.theme)de.setAttribute('data-theme',A.theme);else de.removeAttribute('data-theme');
  if(A.menuTheme)de.setAttribute('data-menu',A.menuTheme);else de.removeAttribute('data-menu');
  document.body.classList.toggle('dark',A.darkMode);
  var dki=document.getElementById('btn-dark-i');if(dki)dki.innerHTML=ico(A.darkMode?'sun':'moon','solo');
  // 0.32 (40) - culorile implicite ale graficelor din tema, apoi TOATE graficele deschise (Chart.instances: dashboard, consum,
  // multian, autocontrol, PPS) se recoloreaza pe loc, rol cu rol (palRecolor); inainte doar cele din A.charts, si doar axele.
  if(typeof palChartDefaults==='function')palChartDefaults();
  if(before&&typeof Chart!=='undefined'&&Chart.instances){var after=palSnapshot();
    Object.values(Chart.instances).forEach(function(ch){if(!ch)return;
      try{palRecolor(ch.data,before,after);palRecolor(ch.config&&ch.config.options,before,after);ch.update('none')}catch(e){console.warn('recolor',e)}})}
  if(typeof _themeCardRefresh==='function')_themeCardRefresh();   // 1.2: cardul „Aspect”, daca e deschis, arata alegerea curenta
}

// ═══════════════════════════════════════════════════════════════
// 5A.2 — NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════
// 1.4: o singura rulare odata (dashboard-ul si clopotelul o pot cere impreuna): doua in paralel ar scrie fiecare urmatorul termen al unui termen recurent
// (autoAdvanceRecurring). Cine cere cat timp una merge primeste rularea de dupa ea, cu datele de atunci.
let _bnNow=null,_bnNext=null;
function buildNotifications(){
  if(_bnNext)return _bnNext;
  const run=()=>{_bnNext=null;return _bnNow=_buildNotifications().finally(()=>{_bnNow=null})};
  return _bnNow?(_bnNext=_bnNow.then(run,run)):run();
}
async function _buildNotifications(){
  // v13.97 (G-51) - sabloanele de raportari fara instante pe anul curent le primesc aici (o data pe an si
  // pe sesiune): la pornire, la schimbarea anului din bara si la fiecare deschidere a dashboard-ului.
  try{if(typeof _calEnsureInstancesForYear==='function')await _calEnsureInstancesForYear()}catch(e){}
  const n=[],now=new Date(),isEN=CFG.lang==='en';
  // Deadlines — auto-generate next recurring if current is overdue
  await autoAdvanceRecurring(await ga('deadlines'));
  // 1.4 (alarms.js) - documente, termene, masuri de focar, alerte XDR neraportate, avize de biocid; treptele si amanarile se fac la afisare
  n.push(...almCollect({docs:await ga('documents'),deadlines:await ga('deadlines'),outbreaks:await ga('outbreaks'),reg:await ga('ipc_registry')},CFG.biocide_products,isEN));
  // SPC focar alerts
  if(A._spcData&&A._dashChartData){const spc=A._spcData,ibm=A._dashChartData.ibm,y=A._dashChartData.y;
    ibm.forEach((v,i)=>{if(v>spc.ucl)n.push({kind:'spc',icon:'activity',title:T('spc_focar_alert').replace('{m}',MO[i]).replace('{v}',v).replace('{u}',spc.ucl),state:isEN?'above the control limit':'peste limita de control',sub:String(y),days:null,key:ALM_KEY.spc(y,i+1),act:'open',y:y})})}
  // Attachment folder disconnected
  if(!_attDirHandle&&CFG.att_dir_name)n.push({icon:'paperclip',text:(isEN?'Attachment folder disconnected: ':'Folder atasamente deconectat: ')+CFG.att_dir_name,sub:isEN?'Reconnect it in Settings':'Se reconecteaza din Configurare',link:'config'});
  // Backup
  const lb=CFG.last_backup?new Date(CFG.last_backup):null,bd=lb?Math.ceil((now-lb)/86400000):0;
  if(!lb)n.push({icon:'save',bkp:1,text:isEN?'No backup created yet':'Nu ai facut niciun backup',sub:_fileHandle?'':isEN?'The data are only on this computer':'Datele sunt doar pe calculatorul acesta',link:'config'});
  else if(now-lb>=(CFG.backup_interval_days||7)*86400000)n.push({icon:'save',bkp:1,text:isEN?'No backup for '+bd+' days':'Nu ai facut backup de '+roNum(bd,'zile','zi'),sub:(isEN?'The last one: ':'Ultimul: ')+fmtDate(dateISO(lb)),link:'config'});
  // Preserve sync notifications from auto-poll
  A.notifications=(A.notifications||[]).filter(ni=>ni.link==='sync_details').concat(n);updateNotifBadge()}
async function autoAdvanceRecurring(terms){
  const now=new Date();
  for(const t of terms){
    // v13.46 FIX - inainte doar 'trimis' bloca auto-avansarea; un termen 'finalizat' si depasit
    // genera totusi instanta urmatoare (duplicate). Acum ambele statusuri "done" opresc generarea.
    if(!t.due_date||t.status==='trimis'||t.status==='finalizat')continue;
    if(t.frequency==='singulara'||!t.frequency)continue;
    // v13.94 (G-02) - sabloanele din Calendar isi genereaza instantele prin _genInstancesForTemplate
    // (cu dedup pe _parentName); intrau si ele aici, cu „Termen limita" in trecut, si primeau cate
    // un termen-fantoma la fiecare randare a dashboard-ului. Instantele generate au _parentName.
    if(t._isTemplate||t._parentName)continue;
    const today0=new Date();today0.setHours(0,0,0,0);
    const dl=parseDate(t.due_date);if(!dl||dl>=today0)continue;
    // This recurring deadline is overdue — check if next instance exists
    const dd=new Date(t.due_date);
    const stepMonths=t.frequency==='lunar'?1:t.frequency==='trimestrial'?3:t.frequency==='anual'?12:0;
    if(!stepMonths)continue;
    dd.setMonth(dd.getMonth()+stepMonths);
    const nextDue=dateISO(dd);
    const baseName=String(t.name||'').replace(/ — .+$/,'');
    const newName=baseName+' — '+MO[dd.getMonth()]+' '+dd.getFullYear();
    // v13.94 (G-02) - garda compara numele VECHI (`t.name`) cu termenul nou, care primeste sufixul
    // lunii, deci nu se potrivea niciodata: fiecare randare crea inca o copie (reprodus: 41 → 43 →
    // 45 termene dupa doua deschideri ale dashboard-ului). Acum se cauta pe data + numele de baza.
    const exists=terms.find(x=>x.due_date===nextDue&&(x.name===newName||x.name===t.name||String(x.name||'').replace(/ — .+$/,'')===baseName));
    if(!exists){
      await pt('deadlines',{name:newName,recipient:t.recipient,frequency:t.frequency,due_date:nextDue,status:'neinceput',url:t.url||'',observations:''});
    }
  }
}
// 1.4: clopotelul numara alarmele de acum, fara cele amanate; lista (alarms.js) se reface daca e deschisa
function updateNotifBadge(){
  const badge=document.getElementById('notif-badge'),cnt=almBadge();
  badge.textContent=cnt;badge.style.display=cnt>0?'flex':'none';almDraw()}

// ═══════════════════════════════════════════════════════════════
// 5A.3 — PRINT DASHBOARD
// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
// 5A.5 — DASHBOARD WIDGET CONFIG
// ═══════════════════════════════════════════════════════════════
function toggleWidget(key){
  const w=CFG.dash_widgets||{};
  w[key]=w[key]===false?true:false;CFG.dash_widgets=w;saveCfg();
  // 0.34 (50) - toate sectiunile cu cheia (indicatorii-cheie din „Situatia” au cheia cardurilor principale, „kpi”)
  document.querySelectorAll('[data-dw="'+key+'"]').forEach(function(sec){sec.classList.toggle('hidden',w[key]===false)});
  if(typeof dashPanelRefresh==='function')dashPanelRefresh();
  // v13.14 - sync toggle UI + badge count
  const tog=document.querySelector('.dash-cfg-toggle[data-dwkey="'+key+'"]');
  if(tog){tog.classList.toggle('on',w[key]!==false);tog.setAttribute('aria-checked',w[key]!==false)}
  const allTogs=document.querySelectorAll('.dash-cfg-toggle');
  if(allTogs.length){var on=0;allTogs.forEach(t=>{if(t.classList.contains('on'))on++});var badge=document.getElementById('dash-cfg-count');if(badge)badge.textContent=on+'/'+allTogs.length}
  if(key==='charts'&&w[key]!==false)setTimeout(()=>initDashCharts(),50);
  if(key==='miniCal'&&w[key]!==false){const mc=document.getElementById('dash-mini-cal');if(mc&&!mc.innerHTML)renderDashCalendar().then(html=>{mc.innerHTML=html})}
}
function widgetVisible(key){return(CFG.dash_widgets||{})[key]!==false}
var _dashCfgOpen=false;
function toggleDashCfg(){
  _dashCfgOpen=!_dashCfgOpen;
  const panel=document.getElementById('dash-cfg-panel'),btn=document.getElementById('dash-cfg-btn');
  if(panel)panel.classList.toggle('open',_dashCfgOpen);
  if(btn)btn.classList.toggle('open',_dashCfgOpen);
}
// ═══ v13.59 — GRUPURI COLAPSABILE IN SIDEBAR ═══
// Starea traieste in localStorage, nu in CFG: e o preferinta de afisare a fiecarui calculator,
// nu o setare a spitalului care sa se sincronizeze intre utilizatori.
var _SB_GRP_KEY=LSP+'sb_groups';
function _sbGroupState(){
  try{var s=JSON.parse(localStorage.getItem(_SB_GRP_KEY)||'{}');return (s&&typeof s==='object')?s:{}}
  catch(e){return {}}
}
function _sbSaveGroupState(s){try{localStorage.setItem(_SB_GRP_KEY,JSON.stringify(s))}catch(e){}}

function _sbApplyGroup(key,open){
  var hdr=document.querySelector('.ns.nsg[data-grp="'+key+'"]');
  if(hdr){hdr.classList.toggle('open',!!open);hdr.setAttribute('aria-expanded',open?'true':'false')}
  document.querySelectorAll('.ni[data-grp="'+key+'"]').forEach(function(n){
    n.classList.toggle('ni-hidden',!open);
  });
}
function toggleSbGroup(key){
  var st=_sbGroupState();
  var isOpen=(st[key]!==false);    // lipsa din obiect = deschis
  st[key]=!isOpen;
  _sbSaveGroupState(st);
  _sbApplyGroup(key,st[key]);
}
// Daca userul navigheaza (din dashboard, dintr-o alerta, dintr-un buton) catre o pagina
// dintr-un grup pliat, grupul se deschide singur — altfel elementul activ ar fi invizibil.
function _sbRevealGroup(page){
  var it=document.querySelector('.ni[data-p="'+page+'"][data-grp]');
  if(!it)return;
  var key=it.dataset.grp;
  var st=_sbGroupState();
  if(st[key]===false){st[key]=true;_sbSaveGroupState(st);_sbApplyGroup(key,true)}
}
function _sbGroupsInit(){
  var st=_sbGroupState();
  document.querySelectorAll('.ns.nsg').forEach(function(hdr){
    var key=hdr.dataset.grp;
    // Indicatorii se re-injecteaza daca lipsesc (idempotent), dar ascultatorii se leaga o
    // SINGURA data — altfel o re-injectare ar dubla handlerul si un click ar plia si desfasura
    // instantaneu la loc.
    if(!hdr.querySelector('.ns-chev')){
      var n=document.querySelectorAll('.ni[data-grp="'+key+'"]').length;
      var chev=document.createElement('span');
      // v13.62 - chevron SVG in locul triunghiului: se randeaza curat la 13px si
      // e consecvent cu iconitele SVG ale intrarilor de meniu. Culoarea vine din CSS,
      // nu mai e moştenita din antetul estompat, unde era practic invizibil.
      chev.className='ns-chev';
      chev.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
      hdr.insertBefore(chev,hdr.firstChild);
      var cnt=document.createElement('span');
      cnt.className='ns-count';cnt.textContent=n;
      hdr.appendChild(cnt);
      hdr.setAttribute('role','button');
      hdr.setAttribute('tabindex','0');
      hdr.setAttribute('title',CFG.lang==='en'?'Click to collapse / expand this group':'Click pentru a plia / desfasura grupul');
    }
    if(!hdr.dataset.sbBound){
      hdr.dataset.sbBound='1';
      hdr.addEventListener('click',function(){toggleSbGroup(key)});
      hdr.addEventListener('keydown',function(e){
        if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleSbGroup(key)}
      });
    }
    _sbApplyGroup(key,st[key]!==false);
  });
  _sbRevealGroup(A.page);
}

// ═══════════════════════════════════════════════════════════════
// v0.8 - TABELE: imbunatatiri aplicate dupa fiecare randare, fara sa atinga modulele
// ═══════════════════════════════════════════════════════════════
// Un singur loc pentru toate tabelele .dt (35 in aplicatie), ca sa nu se editeze fiecare modul:
//  - coloana in care TOATE celulele sunt numere (cu %, ‰, kg, lei, EUR) sau „—” primeste clasa .num:
//    aliniere la dreapta si cifre de aceeasi latime, deci coloanele se compara dintr-o privire;
//    datele calendaristice (13.05.2026) NU sunt numere aici;
//  - tabelele mai inalte decat ecranul isi pastreaza antetul la derulare (.dt-stick / .dt-box);
//  - un tabel care continua spre dreapta are marginea estompata (.x-more) pana e derulat la capat;
//  - un antet taiat cu „…” primeste numele intreg la trecerea mouse-ului.
// Nu schimba continutul si nici handler-ele: doar clase, atribute title si un ascultator de derulare.
var _DTX_NUM=/^[-+−]?\d[\d.,\s]*(\s?(%|‰|kg|g|mg|ml|UI|lei|EUR|€))?$/,_DTX_DATE=/^\d{1,2}[./]\d{1,2}[./]\d{2,4}$/;
// 0.33 - butoanele de pe rand cu un emoji ramas (plasa pentru codul vechi): emoji-ul se cauta dupa codul Unicode in EMOJI_ICO
// (icons.js), deci aici nu sta niciun emoji; desenul e cel Lucide, ca peste tot.
var _DTX_TITLE={'pencil':'btn_edit','trash-2':'btn_delete'};
// Antet fix: orice tabel mai inalt decat ecranul (1.4; pana atunci doar de la 40 de randuri, deci un audit cu 26 de randuri sau matricea
// antibiogramei isi pierdeau antetul). Cand tabelul incape in latime, containerele lui cu derulare laterala devin vizibile (.dtx-novf) si
// antetul se lipeste sub bara de sus a paginii; derularea ramane a paginii, fara o a doua bara. Doar cand tabelul e mai lat decat pagina
// primeste o cutie proprie de derulare (.dt-box), cu antetul lipit in ea; pe telefon, unde o cutie in pagina incurca derularea, tot de la 40.
// In dialoguri, ca pana acum: derularea e a dialogului.
function _dtxStick(t,nRows){
  var w=t.parentElement;if(!w||!t.offsetHeight)return;   // un tabel dintr-un card pliat nu are inca marime: se masoara la deschiderea cardului
  var dlg=!!t.closest('#mdc'),tb=document.querySelector('.tb'),win=dlg?nRows>=40:nRows>=40||t.offsetHeight>window.innerHeight-(tb?tb.offsetHeight:56)-40;
  var box=null,up=[];
  for(var p=w;win&&p&&p.id!=='app-mn'&&p.id!=='mdc';p=p.parentElement){
    var ov=getComputedStyle(p).overflowX,own=p.classList.contains('dtx-novf')||p.classList.contains('dt-box');
    if(ov==='hidden'&&!p.classList.contains('pn'))win=false;   // o zona pliabila taie antetul lipit
    if(!own&&ov!=='auto'&&ov!=='scroll')continue;
    // o cutie cu inaltime maxima proprie isi pastreaza derularea si antetul lipit in ea: facuta vizibila, randurile de sub limita ei ar fi taiate
    if(!own)p._dtxMh=parseFloat(getComputedStyle(p).maxHeight)||0;
    if(p._dtxMh&&t.offsetHeight>p._dtxMh){if(p===w)box=p;win=false;continue}
    var cs=getComputedStyle(p),room=p.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0);   // fara marginile interioare: un tabel cat cutia cu tot cu ele iesea taiat in dreapta
    if(t.offsetWidth<=room+1){up.push(p);continue}
    if(p===w&&(nRows>=40||(window.innerWidth>768&&t.offsetHeight>p.scrollHeight*.7)))box=p;
    win=false;
  }
  if(!win&&!box)up=[];
  w.classList.toggle('dt-box',!!box);
  if(!up.length)w.classList.remove('dtx-novf');
  up.forEach(function(p){p.classList.add('dtx-novf')});
  t.classList.toggle('dt-stick',win);
  if(win){var pn=t.closest('.pn');if(pn)pn.classList.add('dtx-clip')}
}
function _dtxMore(box){var m=box.scrollLeft+box.clientWidth<box.scrollWidth-2;box.classList.toggle('x-more',m)}
function _dtEnhance(root){
  root=root||document;
  var tb=document.querySelector('.tb');if(tb)document.documentElement.style.setProperty('--tbh',tb.offsetHeight+'px');
  // 1.4 - si matricele (antibiograma, Autocontrolul) isi pastreaza antetul; restul imbunatatirilor sunt ale tabelelor .dt
  root.querySelectorAll('.abg-matrix,.ac-matrix table').forEach(function(t){if(t.tHead&&t.tBodies[0]&&t.offsetParent)_dtxStick(t,t.tBodies[0].rows.length)});
  root.querySelectorAll('table.dt').forEach(function(t){
    var body=t.tBodies[0];if(!body)return;
    var rows=[].slice.call(body.rows),sig=rows.length+':'+(body.textContent||'').length;
    _dtxStick(t,rows.length);   // la fiecare trecere: latimea ferestrei poate sa se fi schimbat
    if(t.getAttribute('data-dtx')===sig)return;t.setAttribute('data-dtx',sig);
    // 1. coloane numerice (pe coloane reale, cu colspan: randul TOTAL se aliniaza cu restul)
    var vc=function(r){var a=[],c=0;[].forEach.call(r.cells,function(td){a[c]=td.colSpan===1?td:null;c+=td.colSpan||1});a.length=c;return a};
    var grid=rows.map(vc),n=0;grid.forEach(function(g){if(g.length>n)n=g.length});
    var hr=t.tHead&&t.tHead.rows.length===1?vc(t.tHead.rows[0]):null;
    for(var i=0;i<n;i++){
      var num=0,bad=0;
      grid.forEach(function(g){var c=g[i];if(!c||bad)return;if(c.classList.contains('act')||c.querySelector('button,input,select,textarea')){bad=1;return}
        var s=(c.textContent||'').trim();if(!s||s==='—'||s==='-')return;
        if(_DTX_DATE.test(s)||!_DTX_NUM.test(s))bad=1;else num++});
      if(bad||num<1)continue;
      grid.forEach(function(g){if(g[i])g[i].classList.add('num')});
      if(hr&&hr.length===n&&hr[i])hr[i].classList.add('num');
    }
    // 3. antete taiate
    if(t.tHead)[].forEach.call(t.tHead.querySelectorAll('th'),function(th){if(!th.title&&th.scrollWidth>th.clientWidth+1)th.title=(th.textContent||'').trim()});
  });
  // 5. butoanele de pe rand: iconite desenate unitar in locul emoji-urilor (pe Windows emoji-urile ies colorate si
  //    diferite), cu numele din title si pentru cititoarele de ecran; stergerea e separata si devine rosie la hover
  root.querySelectorAll('table td.act button:not([data-ico])').forEach(function(b){
    var k=(b.textContent||'').replace(/\uFE0F/g,'').trim(),cp=k&&k.length<=2?k.codePointAt(0):0,sv=!k&&b.querySelector('svg.ico'),ic=sv?sv.getAttribute('data-i'):cp&&EMOJI_ICO[cp];
    b.setAttribute('data-ico',ic||'-');if(!ic)return;
    if(!b.title&&_DTX_TITLE[ic])b.title=T(_DTX_TITLE[ic]);
    if(b.title&&!b.getAttribute('aria-label'))b.setAttribute('aria-label',b.title);
    if(!sv)b.innerHTML=ico(ic,'solo');
    if(ic==='trash-2')b.classList.add('act-del');
  });
  // 4. marginea din dreapta, pentru orice container derulabil cu tabel
  root.querySelectorAll('table').forEach(function(t){
    var box=t.parentElement;if(!box)return;
    var cs=getComputedStyle(box);if(cs.overflowX!=='auto'&&cs.overflowX!=='scroll')return;
    if(!box._dtxOn){box._dtxOn=1;box.addEventListener('scroll',function(){_dtxMore(box)},{passive:true})}
    _dtxMore(box);
  });
}
// v0.10 - grila de carduri KPI echilibrata: cu auto-fit, 6 carduri pe o latime de 5 lasau unul singur pe randul al
// doilea; acum randurile au acelasi numar de carduri (3+3, 4+4). Doar cand cardurile nu incap pe un rand.
function _kgBalance(root){
  (root||document).querySelectorAll('.kg').forEach(function(g){
    g.style.gridTemplateColumns='';
    var n=[].filter.call(g.children,function(c){return c.offsetParent!==null}).length;if(n<2)return;
    var tr=getComputedStyle(g).gridTemplateColumns.split(' ').filter(function(x){return parseFloat(x)>0}).length;
    if(!tr||n<=tr)return;
    var rows=Math.ceil(n/tr),cols=Math.ceil(n/rows);
    if(cols<tr)g.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
  });
}
var _dtxPending=0;
function _dtxSchedule(){if(_dtxPending)return;_dtxPending=1;requestAnimationFrame(function(){_dtxPending=0;try{_dtEnhance(document.getElementById('app-mn'));var m=document.getElementById('mdc');if(m)_dtEnhance(m);_kgBalance(document.getElementById('app-mn'));if(typeof _a11yPass==='function'){_a11yPass(document.getElementById('app-mn'));if(m)_a11yPass(m)}}catch(e){console.warn('dtx',e)}})}
(function(){
  function start(){
    if(!window.MutationObserver)return;
    var o=new MutationObserver(_dtxSchedule);
    ['app-mn','mdc'].forEach(function(id){var el=document.getElementById(id);if(el)o.observe(el,{childList:true,subtree:true})});
    window.addEventListener('resize',_dtxSchedule);
    // latimea paginii se schimba animat (.mn: meniul care apare sau se strange), deci se masoara inca o data la sfarsit
    var mn=document.querySelector('.mn');if(mn)mn.addEventListener('transitionend',function(e){if(e.target===mn)_dtxSchedule()});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

// v0.9 - TASTATURA SI CITITOARE DE ECRAN
// Meniul din stanga si pastilele din bara de sus sunt <a>/<span> fara href, deci Tab sarea peste ele: primesc
// tabindex si rol, iar Enter/Spatiu le apasa. Butoanele doar cu iconita primesc numele din title si pentru
// cititoarele de ecran (aria-label). Ruleaza la pornire, dupa schimbarea limbii si dupa fiecare randare.
function _a11yPass(root){
  root=root||document;
  root.querySelectorAll('.sb [onclick]:not(button):not(a[href]):not(input):not(select):not([tabindex]),.tb [onclick]:not(button):not(a[href]):not(input):not(select):not([tabindex])').forEach(function(el){
    el.setAttribute('tabindex','0');if(!el.getAttribute('role'))el.setAttribute('role',el.tagName==='A'?'link':'button');
  });
  root.querySelectorAll('button[title]').forEach(function(b){
    var t=(b.textContent||'').replace(/[\s️]/g,'');
    if(!/[A-Za-z0-9Ā-ɏ]{3}/.test(t))b.setAttribute('aria-label',b.title);
  });
}
document.addEventListener('keydown',function(e){
  if(e.key!=='Enter'&&e.key!==' ')return;
  var el=e.target;if(!el||!el.getAttribute)return;
  var r=el.getAttribute('role');
  if((r==='link'||r==='button')&&el.tagName!=='BUTTON'&&!(el.tagName==='A'&&el.hasAttribute('href'))){e.preventDefault();el.click()}
});
// 1.2 - meniurile derulante (menuDD): un singur meniu deschis; click in afara sau Escape il inchide, focusul revine pe buton.
document.addEventListener('click',function(e){if(typeof _mddCloseAll!=='function')return;var d=e.target&&e.target.closest?e.target.closest('details.mdd'):null;_mddCloseAll(d)});
window.addEventListener('scroll',function(e){if(typeof _mddCloseAll!=='function')return;var t=e.target;if(t&&t.closest&&t.closest('.mdd-list'))return;_mddCloseAll(null)},true);
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;var d=document.querySelector('details.mdd[open]');if(!d)return;d.open=false;var s=d.querySelector('summary');if(s)s.focus()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){_a11yPass(document)});else _a11yPass(document);
