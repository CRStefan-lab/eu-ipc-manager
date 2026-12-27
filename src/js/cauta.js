// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Cautarea rapida din bara de sus (1.3): sectii, germeni, inregistrari, pagini, setari si actiuni, dintr-un singur camp (click sau Ctrl+K)
// ═════════════════════════════════════════════════════════════
// Nu scrie nimic in baza si nu trimite nimic: citeste ce e deja pe calculator, la deschiderea casetei. Doua reguli:
//  - o cifra de pe un rand e exact lista pe care o deschide randul (aceleasi filtre ca pagina, pe acelasi an, spus pe rand);
//  - cautarea nu tine cont de diacritice si majuscule (_faqNorm, ca in Ajutor si manual).
// cqFind e pura: (text, date, limba) -> [{g, items:[{t, s, ico, k, go}]}]; go e functia randului.
var _cqData=null,_cqItems=[],_cqSel=0,_cqSeq=0,CQ_MAX=5;
// 0 = titlul incepe cu textul, 1 = toate cuvintele sunt inceputuri de cuvinte din titlu, 2 = undeva in titlu, 3 = doar in cuvintele-cheie, -1 = nu
function cqScore(q,title,keys){
  var n=_faqNorm(q);if(!n)return -1;
  var T=_faqNorm(title),w=n.split(' '),at=function(H,x){return (' '+H).indexOf(' '+x)>=0},all=function(f){return w.every(f)};
  if(T.indexOf(n)===0)return 0;
  if(all(function(x){return at(T,x)}))return 1;
  if(all(function(x){return x.length>3&&T.indexOf(x)>=0}))return 2;
  var K=T+' '+_faqNorm(keys);
  return all(function(x){return at(K,x)})?3:-1;
}
function _cqRank(q,list,max){var n=_faqNorm(q);   // la aceeasi treapta, numele exact e primul
  return list.map(function(x,i){return {x:x,i:i,s:cqScore(q,x.t,x.k)}}).filter(function(o){return o.s>=0})
    .sort(function(a,b){return a.s-b.s||(_faqNorm(b.x.t)===n)-(_faqNorm(a.x.t)===n)||a.i-b.i}).slice(0,max).map(function(o){return o.x});
}
// asteapta un element al paginii noi (paginile se randeaza asincron), cel mult ~2 s
function _cqWait(id,fn){var n=0;(function w(){var e=document.getElementById(id);if(e){fn(e);return}if(++n<40)setTimeout(w,50)})()}
function _cqCfg(tab,id){
  if(tab==='dateintro'){window._cfgIntroOpen=window._cfgIntroOpen||{};window._cfgIntroOpen[id]=true}
  _cfgTab=tab;nav('config');_cqWait(id,function(e){setTimeout(function(){e=document.getElementById(id)||e;_cqFlash(e)},120)});
}
function _cqFlash(e){e.classList.remove('cq-flash');void e.offsetWidth;e.classList.add('cq-flash');e.scrollIntoView({block:'start'})}
function _cqYear(y){if(A.year!==y){A.year=y;var s=document.getElementById('ys');if(s)s.value=y}}
function _cqIaam(f,y){_cqYear(y);_iaamFilters=Object.assign({search:'',sec:'',mdr:'',compl:'',month:''},f);nav('iaam');
  // lista filtrata, nu povestea anului de deasupra ei: raspunsul trebuie sa se vada fara derulare
  _cqWait('iaam-search',function(){setTimeout(function(){var e=document.getElementById('iaam-search');if(!e)return;(e.closest('.ac-filters')||e).scrollIntoView({block:'start'})},150)})}
function _cqProbe(sec){_autoQ='all';_autoChartGrp='all';_acGoFam('micro');_autoProbeFilters.sec=sec;_acView='lst';render()}
// actiunile: ce se inregistreaza des, plus copia de siguranta; k = cuvintele dupa care se mai gasesc
function cqActions(isEN){
  var E=function(en,ro){return isEN?en:ro},P=function(p,f){return function(){nav(p);f()}};
  return [
    {t:E('Add HAI case','Adauga caz IAAM'),k:'nou new infectie fisa pacient add infection patient',ico:'plus',go:P('iaam',function(){editIAAM(null)})},
    {t:E('Add microbiological sample','Adauga proba microbiologica'),k:'noua new autocontrol add quality control',ico:'plus',go:function(){_acGoFam('micro');editAuto(null)}},
    {t:E('Add ATP test','Adauga test ATP'),k:'nou new rlu suprafata add surface autocontrol',ico:'plus',go:function(){_acGoFam('atp');editAtp(null)}},
    {t:E('Add outbreak','Adauga focar'),k:'nou new declara add epidemic',ico:'plus',go:P('focare',function(){editFocar()})},
    {t:E('Add staff training','Adauga instruire'),k:'noua new curs personal pv add course',ico:'plus',go:P('instruire',function(){editTraining()})},
    {t:E('Add document','Adauga document'),k:'nou new procedura protocol add procedure',ico:'plus',go:P('documente',function(){editDoc()})},
    {t:E('Add exposure event','Adauga expunere accidentala'),k:'noua new intepatura ac aes add needlestick',ico:'plus',go:P('aes',function(){editAES()})},
    {t:E('Download a backup now','Descarca acum un backup'),k:'copie de siguranta salvare json export save copy',ico:'download',stay:true,go:function(){toolbarBackup()}},
    {t:E('Switch day / night','Schimba modul zi / noapte'),k:'intunecat luminos tema dark light mode theme',ico:'moon',stay:true,go:function(){toggleDark()}}
  ];
}
// cuvintele dupa care se mai gaseste o pagina sau un card, in afara numelui
var CQ_KEYS={iaam:'infectii nosocomiale cazuri ancheta hai infections cases',focare:'epidemie outbreak cluster',icd:'clostridioides difficile cdi',aes:'intepatura ac needlestick',
  statistici:'om-zile externati paturi numitor zile-pacient patient-days beds',autocontrol:'probe atp uv proteine samples',biocide:'dezinfectant aviz disinfectant',deseuri:'kg recipiente waste',
  pps:'prevalenta helicswin prevalence',consum_atb:'ddd aware access antibiotic',antibiograma:'laborator import rezistenta whonet laboratory resistance',xdr:'mdr candida auris rezistenta',
  audituri:'igiena mainilor hand hygiene',obiective:'plan anual program de prevenire protocoale dosar tinte targets annual plan',instruire:'cursuri training',documente:'proceduri protocoale procedures',calendar:'termene raportari deadlines',
  multian:'comparatie ani years',rapoarte:'word raport anual trimestrial proces-verbal pv report',config:'setari optiuni settings',securitate:'gdpr licente cdn protectia datelor',
  changelog:'versiune noutati changelog','cfg-bkp':'copie de siguranta restaurare incarca restore','cfg-sync':'onedrive google drive fisier comun colega shared file',
  'cfg-dp':'gdpr foaie de observatie hepatita','cfg-aspect':'tema culori noapte colour theme dark','cfg-lang':'romana engleza english','cfg-sec-sp':'paturi compartimente beds',
  'cfg-att':'fisiere pdf folder','cfg-ai':'gemini claude chatgpt inteligenta artificiala cheie','cfg-tara':'profil romania country profile','cfg-info':'nume spital moneda prag focar currency'};
function cqPlaces(isEN){
  var E=function(en,ro){return isEN?en:ro},L=[],cfg=E('Settings','Configurare');
  document.querySelectorAll('.sb-nav .ni[data-p],.sb-help [data-p]').forEach(function(n){var p=n.dataset.p,s=n.querySelector('span');
    L.push({t:getPageTitle(p)||s.textContent,s:E('Page','Pagina'),k:s.textContent+' '+(CQ_KEYS[p]||''),ico:p==='config'?'settings':'arrow-right',go:function(){nav(p)}})});
  L.push({t:getPageTitle('securitate'),s:E('Page','Pagina'),k:CQ_KEYS.securitate,ico:'lock',go:_goSecuritate});
  var C=function(tab,id,t,sub){L.push({t:t,s:cfg+' › '+sub,k:CQ_KEYS[id]||'',ico:'settings',go:function(){_cqCfg(tab,id)}})},H=E('Hospital','Spital'),F=E('Files & Backup','Fisiere si backup'),R=E('Preferences','Preferinte');
  C('spital','cfg-info',E('Hospital information','Informatii spital'),H);C('spital','cfg-dp',E('Data protection','Protectia datelor'),H);C('spital','cfg-pers',E('Staff and signatories','Personal si semnatari'),H);
  C('spital','cfg-sec-sp',E('Wards','Sectii'),H);C('spital','cfg-sec-am',E('Outpatient clinics','Cabinete ambulatoriu'),H);C('tara','cfg-tara',E('Country profile','Profilul tarii'),E('Country','Tara'));
  C('date','cfg-sync',E('File synchronization','Sincronizarea fisierului'),F);C('date','cfg-bkp',E('Backup and restore','Backup si restaurare'),F);C('date','cfg-att',E('Attachments folder','Folderul de atasamente'),F);
  C('pref','cfg-aspect',E('Colour theme','Tema de culori'),R);C('pref','cfg-lang',E('Language and date format','Limba si formatul datei'),R);C('ai','cfg-ai',E('AI settings','Configurare AI'),'AI');
  _CFG_GROUPS(isEN).forEach(function(g){g.items.forEach(function(it){C('dateintro',it[0],it[1],g.label)})});
  secTitles(isEN).forEach(function(t,i){L.push({t:t,s:getPageTitle('securitate')+' › '+E('section ','sectiunea ')+(i+1),ico:'lock',go:function(){_goSecuritate();_cqWait('sec-'+(i+1),function(e){_cqFlash(e)})}})});
  return L;
}
function _cqGerms(r){return (r.germeni&&r.germeni.length?r.germeni.map(function(g){return g.name||''}):[r.organism||'']).filter(Boolean)}
function cqFind(q,D,isEN){
  var E=function(en,ro){return isEN?en:ro},G=[],y=D.year,nq=_faqNorm(q);
  var cases=function(n){return isEN?n+' '+enPl(n,'HAI case','HAI cases'):roNum(n,'cazuri IAAM','caz IAAM')},samples=function(n){return isEN?n+' '+enPl(n,'sample','samples'):roNum(n,'probe','proba')};
  if(!nq)return [{g:E('Quick actions','Actiuni rapide'),items:D.actions.slice(0,6)}];
  // sectiile: fisa sectiei, apoi listele ei; la mai multe sectii potrivite, doar fisele
  var S=_cqRank(q,D.sections.map(function(s){return {t:_secDisplayName(s),k:s.code||'',s:E('Ward page, ','Pagina sectiei, ')+y,ico:'hospital',id:s.id,go:function(){CFG.dash_view='sectie';CFG.dash_sec=s.id;saveCfg();nav('dashboard')}}}),CQ_MAX);
  if(S.length===1||(S.length&&(_faqNorm(S[0].t)===nq||(cqScore(q,S[0].t)===0&&S.length<=2)))){
    var id=S[0].id,nI=D.iaam.filter(function(r){return r.year===y&&r.section===id}).length,nP=D.auto.filter(function(r){return r.year===y&&r.section===id}).length,more=[];
    if(nI)more.push({t:S[0].t+E(': HAI cases',': cazurile IAAM'),s:cases(nI)+', '+y,ico:'activity',go:function(){_cqIaam({sec:id},y)}});
    if(nP)more.push({t:S[0].t+E(': microbiological samples',': probele microbiologice'),s:samples(nP)+', '+y,ico:'flask-conical',go:function(){_cqProbe(id)}});
    S=[S[0]].concat(more,S.slice(1));
  }
  if(S.length)G.push({g:E('Wards','Sectii'),items:S});
  // germenii gasiti in cazuri: numarul e al listei IAAM filtrate pe acel germen; fara cazuri in anul ales, ultimul an cu cazuri
  var N={};D.iaam.forEach(function(r){_cqGerms(r).forEach(function(n){N[n]=1})});
  var B=_cqRank(q,Object.keys(N).sort().map(function(n){return {t:n}}),CQ_MAX).map(function(o){
    var by={};D.iaam.forEach(function(r){if(iaamSearchHit(r,o.t))by[r.year]=(by[r.year]||0)+1});
    var yy=by[y]?y:Math.max.apply(null,Object.keys(by).map(Number));
    return {t:o.t,s:cases(by[yy])+', '+yy,ico:'biohazard',go:function(){_cqIaam({search:o.t},yy)}};
  });
  if(B.length)G.push({g:E('Organisms','Germeni'),items:B});
  // inregistrarile: numarul de inregistrare al unei probe, focarele, documentele
  var R=[],rq=_regNorm(q);
  var yr=/^(19|20)\d\d$/.test(nq)&&+nq<=D.maxYear;
  if(/\d/.test(q)&&rq.length>1&&!yr)D.auto.map(function(r){return {r:r,i:r.reg_number?_regNorm(r.reg_number).indexOf(rq):-1}}).filter(function(o){return o.i>=0})
    .sort(function(a,b){return (a.i>0)-(b.i>0)||String(b.r.date||'').localeCompare(String(a.r.date||''))}).slice(0,3)
    .forEach(function(o){var r=o.r;R.push({t:E('Sample no. ','Proba nr. ')+r.reg_number+', '+rProbe(r.probe_type),s:rSec(r.section)+', '+fmtDate(r.date),ico:'flask-conical',v:o.i?1:0,go:function(){_cqYear(r.year);_acGoFam('micro');editAuto(r.id)}})});
  // initialele, numarul de inregistrare al cazului: cautarea paginii IAAM, cu acelasi rezultat
  if((!S.length&&!B.length&&nq.length>1)||/^[a-z]\.(\s*[a-z]\.?)*$/i.test(q.trim())){var nC=D.iaam.filter(function(r){return r.year===y&&iaamSearchHit(r,q.trim())}).length;
    if(nC)R.push({t:E('HAI cases with “','Cazurile IAAM cu „')+q.trim()+'”',s:cases(nC)+', '+y,ico:'activity',v:1,go:function(){_cqIaam({search:q.trim()},y)}})}
  R=R.concat(_cqRank(q,D.foc.map(function(r){return {t:r.name||r.pathogen||'',k:r.pathogen||'',s:E('Outbreak, ','Focar, ')+(r.year||''),ico:'triangle-alert',go:function(){_cqYear(r.year||A.year);nav('focare');editFocar(r.id)}}}).filter(function(x){return x.t}),3),
    _cqRank(q,D.docs.map(function(r){return {t:r.name||'',s:E('Document','Document'),ico:'file-text',go:function(){nav('documente');editDoc(r.id)}}}).filter(function(x){return x.t}),3));
  var Ac=_cqRank(q,D.actions,3),Pl=_cqRank(q,D.places,CQ_MAX);
  if(yr&&+nq!==y)Ac.unshift({t:E('Go to year ','Treci pe anul ')+nq,s:'',ico:'calendar',v:0,go:function(){_cqYear(+nq);render()}});
  if(Ac.length)G.push({g:E('Actions','Actiuni'),items:Ac});
  if(Pl.length)G.push({g:E('Pages and settings','Pagini si setari'),items:Pl});
  if(R.length)G.push({g:E('Records','Inregistrari'),items:R.slice(0,CQ_MAX)});
  // grupul cu cea mai buna potrivire e primul („securitate” -> pagina Securitate, nu autorizatia de securitate la incendiu)
  G.forEach(function(g,i){g.i=i;g.v=Math.min.apply(null,g.items.map(function(x){if(x.v!=null)return x.v;var c=cqScore(q,x.t,x.k);return c<0?9:c}))});
  G.sort(function(a,b){return a.v-b.v||a.i-b.i});
  G.push({g:'',items:[{t:E('Search the manual for “','Cauta in manual „')+q.trim()+'”',s:'',ico:'book-open',go:function(){nav('manual');_cqWait('man-q',function(e){e.value=q.trim();_manFilter(q.trim())})}}]});
  return G;
}
async function _cqLoad(){
  var isEN=CFG.lang==='en',r=await Promise.all([ga('iaam'),ga('autocontrol'),ga('outbreaks'),ga('documents')]);
  _cqData={year:A.year,maxYear:new Date().getFullYear()+1,sections:CFG.sections||[],iaam:r[0],auto:r[1],foc:r[2],docs:r[3],actions:cqActions(isEN),places:cqPlaces(isEN)};
}
function _cqDraw(){
  var box=document.getElementById('cq-list'),q=document.getElementById('cq-in'),isEN=CFG.lang==='en';if(!box||!_cqData)return;
  _cqItems=[];var h='';
  cqFind(q.value,_cqData,isEN).forEach(function(g){
    h+=g.g?'<div class="cq-g">'+esc(g.g)+'</div>':'<div class="cq-line"></div>';
    g.items.forEach(function(x){var i=_cqItems.push(x)-1;
      h+='<div class="cq-i" role="option" id="cq-o-'+i+'" data-i="'+i+'"><span class="cq-ic">'+ico(x.ico,'solo')+'</span><span class="cq-t">'+esc(x.t)+'</span><span class="cq-s">'+esc(x.s||'')+'</span></div>'});
  });
  box.innerHTML=h+'<div class="cq-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> '+(isEN?'choose':'alegi')+'</span><span><kbd>Enter</kbd> '+(isEN?'open':'deschizi')+'</span><span><kbd>Esc</kbd> '+(isEN?'close':'inchizi')+'</span></div>';
  _cqPick(0);
}
function _cqPick(i){
  _cqSel=Math.max(0,Math.min(_cqItems.length-1,i));
  document.querySelectorAll('#cq-list .cq-i').forEach(function(e){var on=+e.dataset.i===_cqSel;e.classList.toggle('on',on);e.setAttribute('aria-selected',on);if(on)e.scrollIntoView({block:'nearest'})});
  document.getElementById('cq-in').setAttribute('aria-activedescendant','cq-o-'+_cqSel);
}
function _cqBusy(){return ['mov','abg-ov','wiz-ov','postwiz-ov','genov','cal-pop-ov','empty-db-warning','ys-ov'].some(function(id){var e=document.getElementById(id),c=e&&getComputedStyle(e);return c&&c.display!=='none'&&c.visibility!=='hidden'&&c.pointerEvents!=='none'})}
async function cqOpen(){
  var c=document.getElementById('cq'),q=document.getElementById('cq-in');if(!c||_cqBusy())return;
  if(!c.classList.contains('open')){c.classList.add('open');q.setAttribute('aria-expanded','true');var s=++_cqSeq;q.focus();await _cqLoad();if(s!==_cqSeq)return;_cqDraw()}
  else{q.focus();q.select()}
}
// keepFocus: la Tab, focusul pleaca singur mai departe; un blur() aici l-ar intoarce in camp
function cqClose(keepFocus){var c=document.getElementById('cq'),q=document.getElementById('cq-in');if(!c||!c.classList.contains('open'))return;
  _cqSeq++;_cqData=null;_cqItems=[];c.classList.remove('open');q.value='';q.setAttribute('aria-expanded','false');if(!keepFocus)q.blur();document.getElementById('cq-list').innerHTML='';cqFit()}
// carduri nesalvate in Configurare: se intreaba o singura data, inainte de a schimba ceva (filtre, an, fila); nav() ar intreba dupa. `stay` = nu pleaca
function cqGo(i){var x=_cqItems[i];if(!x)return;cqClose();
  if(!x.stay&&_cfgHasDirty()){
    if(!confirm(_M('Ai modificari nesalvate in Configurare (cardurile marcate „nesalvat”). Pleci fara sa le salvezi?')))return;
    document.querySelectorAll('#app-mn .pn.cfg-dirty').forEach(function(e){e.classList.remove('cfg-dirty')});
  }
  if(!x.stay)window.scrollTo(0,0);x.go()}
function cqLang(){
  var q=document.getElementById('cq-in'),k=document.getElementById('cq-k'),b=document.getElementById('cq-b'),isEN=CFG.lang==='en';if(!q)return;
  q.placeholder=isEN?'Search a ward, organism, setting...':'Cauta sectie, germen, setare...';q.setAttribute('aria-label',isEN?'Quick search':'Cautare rapida');
  b.title=(isEN?'Quick search':'Cautare rapida')+' (Ctrl+K)';b.setAttribute('aria-label',b.title);
  k.textContent=/Mac/.test(navigator.platform||'')?'⌘ K':'Ctrl K';
}
// campul intreg doar cand titlul paginii si butoanele barei lasa cel putin 200 px; altfel lupa (telefon, titlu lung, numele fisierului de sincronizare).
// Cand nici lupa n-are loc, liniile dintre butoane ii fac loc (.cq-tight): bara nu capata un rand in plus. Liniile ascunse se socotesc in continuare,
// altfel masuratoarea s-ar schimba dupa propriul rezultat
function cqFit(){
  var c=document.getElementById('cq'),tb=c&&c.closest('.tb'),h=document.getElementById('pt'),a=tb&&tb.querySelector('.tb-actions');if(!a||!tb.clientWidth||c.classList.contains('open'))return;
  var w=0,rg=document.createRange();[].forEach.call(a.children,function(e){if(e.classList.contains('tb-sep'))w+=23;else if(e.offsetWidth){var m=getComputedStyle(e);w+=e.offsetWidth+parseFloat(m.marginLeft)+parseFloat(m.marginRight)+10}});
  rg.selectNodeContents(h);var t=[].reduce.call(rg.getClientRects(),function(s,x){return s+x.width},0);
  var room=tb.clientWidth-48-t-w,big=window.innerWidth>768,wide=big&&room-48>=200;
  c.classList.toggle('cq-mini',!wide);tb.classList.toggle('cq-wide',wide);tb.classList.toggle('cq-tight',!big||room<52);
}
function _cqInit(){
  var c=document.getElementById('cq'),q=document.getElementById('cq-in'),L=document.getElementById('cq-list');if(!c)return;
  // lista se deschide la click, la Ctrl+K, la scris sau cu sageata in jos; nu doar la focus, ca Tab / Shift+Tab sa treaca mai departe prin bara
  q.addEventListener('click',function(){if(!c.classList.contains('open'))cqOpen()});document.getElementById('cq-b').addEventListener('click',function(){cqOpen()});
  q.addEventListener('input',function(){if(c.classList.contains('open'))_cqDraw();else cqOpen()});
  q.addEventListener('keydown',function(e){
    if(!c.classList.contains('open')){if(e.key==='ArrowDown'){e.preventDefault();cqOpen()}return}
    if(e.key==='ArrowDown'){e.preventDefault();_cqPick(_cqSel+1)}else if(e.key==='ArrowUp'){e.preventDefault();_cqPick(_cqSel-1)}
    else if(e.key==='Enter'){e.preventDefault();cqGo(_cqSel)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cqClose()}
    else if(e.key==='Tab')cqClose(true);
  });
  L.addEventListener('mousemove',function(e){var r=e.target.closest('.cq-i');if(r&&+r.dataset.i!==_cqSel)_cqPick(+r.dataset.i)});
  L.addEventListener('mousedown',function(e){e.preventDefault()});
  L.addEventListener('click',function(e){var r=e.target.closest('.cq-i');if(r)cqGo(+r.dataset.i)});
  if(typeof ResizeObserver!=='undefined'){var ro=new ResizeObserver(function(){requestAnimationFrame(cqFit)});[c.closest('.tb'),document.getElementById('pt'),c.closest('.tb').querySelector('.tb-actions')].forEach(function(e){ro.observe(e)})}
  document.addEventListener('mousedown',function(e){if(!c.contains(e.target))cqClose()});
  document.addEventListener('keydown',function(e){
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.key==='k'||e.key==='K')){if(_cqBusy())return;e.preventDefault();cqOpen()}
  });
}
if(typeof document!=='undefined'&&document.addEventListener){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',_cqInit);else _cqInit()}
