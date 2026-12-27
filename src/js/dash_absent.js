// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Dashboard „Astazi”: „De cand ai lipsit” (macheta aprobata de user, 23.12.2026) — ce au adaugat sau au modificat colegii cat timp cel care
// lucreaza acum nu a folosit aplicatia, si termenele care s-au apropiat intre timp
// ═════════════════════════════════════════════════════════════
// Absenta = cel putin AB_GAP fara nicio miscare in aplicatie (inchisa sau lasata deschisa). Ora ultimei folosiri se tine pe calculator, pe numele din
// „Cine lucreaza acum” (LSP+'absent' = {nume: {last, from, to, shown}}); nu pleaca in fisierul de sincronizare. from..to = absenta neconfirmata: ramane
// pana la „Am vazut”; daca nu a fost nimic de aratat (shown fals), urmatoarea absenta porneste de la ultima folosire. Nimic nu se scrie in inregistrari.
// Ora aratata e cea la care a fost salvata. Ce era salvat inainte sa pleci, dar a ajuns aici prin sincronizare abia dupa, e tot noutate (cererea userului,
// 23.12.2026): merge-ul noteaza pe calculator cand a ajuns fiecare inregistrare (LSP+'absent_in'), iar randul spune „ajuns intre timp”.
// Fara nume ales nu se poate spune cine e „coleg”: cardul lipseste.
const AB_GAP=36e5,AB_MAX=4,AB_IN_DAYS=60,AB_IN_MAX=3000;
let _abT=0,_abU='',_abFrom=null,_abSeenRows={},_abIds={};
// felurile de inregistrari, in ordinea in care conteaza. s = store-ul, f = filtrul (pozitiv), n = [sg, pl] romana, e = [sg, pl] engleza, g = 'f' la feminin,
// nm = numele aratat cand e o singura inregistrare, c = familia de autocontrol (acFamCount), av = noutate care cere atentie, go = pagina
const AB_KINDS=[
  {k:'focare',s:'outbreaks',ic:'activity',av:1,n:['focar','focare'],e:['outbreak','outbreaks'],nm:r=>r.name,go:()=>nav('focare')},
  {k:'xdr',s:'ipc_registry',f:r=>r.kind==='amr_alert',ic:'biohazard',av:1,g:'f',n:['alerta XDR','alerte XDR'],e:['XDR alert','XDR alerts'],nm:r=>r.organism,go:()=>{_xdrTab='registru';nav('xdr')}},
  {k:'iaam',s:'iaam',ic:'clipboard-list',n:['caz IAAM','cazuri IAAM'],e:['HAI case','HAI cases'],go:()=>nav('iaam')},
  {k:'icd',s:'icd_cases',f:r=>r.kind==='case',ic:'clipboard-list',n:['caz ICD','cazuri ICD'],e:['CDI case','CDI cases'],go:()=>nav('icd')},
  {k:'audits',s:'audits',ic:'clipboard-check',n:['audit','audituri'],e:['audit','audits'],nm:r=>abLow(_audCatName(r.audit_type)),go:()=>nav('audituri')},
  {k:'micro',s:'autocontrol',c:'micro',ic:'microscope',g:'f',n:['proba de autocontrol','probe de autocontrol'],e:['quality-control sample','quality-control samples'],go:()=>_acGoFam('micro',true)},
  {k:'aes',s:'aes_events',f:r=>r.kind==='event',ic:'syringe',g:'f',n:['expunere accidentala','expuneri accidentale'],e:['accidental exposure','accidental exposures'],go:()=>nav('aes')},
  {k:'atp',s:'atp',f:r=>atpTestType(r)==='atp',c:'atp',ic:'microscope',n:['test ATP','teste ATP'],e:['ATP test','ATP tests'],go:()=>_acGoFam('atp',true)},
  {k:'prot',s:'atp',f:r=>atpTestType(r)==='protein',c:'prot',ic:'microscope',n:['test de proteine','teste de proteine'],e:['protein test','protein tests'],go:()=>_acGoFam('prot',true)},
  {k:'uv',s:'uvcheck',c:'uv',ic:'microscope',g:'f',n:['verificare UV','verificari UV'],e:['UV check','UV checks'],go:()=>_acGoFam('uv',true)},
  {k:'lab',s:'lab_isolates',ic:'flask-conical',n:['izolat de laborator','izolate de laborator'],e:['laboratory isolate','laboratory isolates'],go:()=>nav('antibiograma')},
  {k:'train',s:'trainings',ic:'users',g:'f',n:['instruire','instruiri'],e:['training session','training sessions'],nm:r=>r.topic,go:()=>nav('instruire')},
  {k:'docs',s:'documents',ic:'file-text',n:['document','documente'],e:['document','documents'],nm:r=>r.name,go:()=>nav('documente')},
  {k:'reg',s:'ipc_registry',f:r=>r.kind==='raport_sectie'||r.kind==='sanctiune',ic:'file-text',g:'f',n:['inregistrare in registre','inregistrari in registre'],e:['register entry','register entries'],go:()=>nav('documente')},
  {k:'risc',s:'ipc_registry',f:r=>r.kind==='risc',ic:'map-pin',g:'f',n:['zona de risc','zone de risc'],e:['risk zone','risk zones'],go:()=>nav('autocontrol')},
  {k:'avz',s:'atb_approvals',ic:'pill',g:'f',n:['avizare de antibiotic','avizari de antibiotice'],e:['antibiotic approval','antibiotic approvals'],go:()=>_dddGo('avz')},
  {k:'atb',s:'atb_consum',ic:'pill',g:'f',n:['inregistrare de consum','inregistrari de consum'],e:['consumption entry','consumption entries'],go:()=>_dddGo('inreg')},
  {k:'des',s:'deseuri',ic:'trash-2',g:'f',n:['inregistrare de deseuri','inregistrari de deseuri'],e:['waste entry','waste entries'],go:()=>nav('deseuri')},
  {k:'bio',s:'biocide',ic:'spray-can',g:'f',n:['miscare de biocid','miscari de biocide'],e:['biocide movement','biocide movements'],go:()=>nav('biocide')},
  {k:'stat',s:'hospital_activity',ic:'users',n:['an din Statistici','ani din Statistici'],e:['year in Statistics','years in Statistics'],go:()=>nav('statistici')},
  {k:'pps',s:'pps',ic:'hospital',g:'f',n:['inregistrare PPS','inregistrari PPS'],e:['PPS entry','PPS entries'],go:()=>nav('pps')},
  {k:'obj',s:'objectives',ic:'target',n:['obiectiv','obiective'],e:['objective','objectives'],go:()=>nav('obiective')},
  {k:'plan',s:'ipc_registry',f:r=>r.kind==='plan_ipc',ic:'calendar',n:['plan anual','planuri anuale'],e:['annual plan','annual plans'],nm:r=>r.year,own:1,go:y=>planOpen(y)},
  {k:'evt',s:'events',ic:'calendar',n:['eveniment din Calendar','evenimente din Calendar'],e:['Calendar event','Calendar events'],nm:r=>r.title,go:()=>nav('calendar')}
];
function abLow(s){s=String(s||'');return /^.[a-z]/.test(s)?s.charAt(0).toLowerCase()+s.slice(1):s}
function abMe(){return azName(getCurrentUser())?String(getCurrentUser()).trim():''}

// ─── absenta (pure) ───
// abAway: absenta de aratat la ora now (ms): cea care tine inca sau tocmai s-a incheiat, legata de cea neconfirmata; null = nimic de spus
function abAway(st,now){
  if(!st||!st.last)return null;
  if(now-st.last>=AB_GAP)return {from:st.from&&st.shown?st.from:st.last,to:now};
  return st.from?{from:st.from,to:st.to}:null;
}
// abNews: inregistrarile altora din intervalul (from, to]: noi (dupa _createdAt) sau doar modificate (dupa _modifiedAt). Fara marca de timp = nu intra
// (migrarile si termenele generate nu sunt noutati). got = {id: [n, m]}, cand a ajuns aici prin sincronizare: n = prima data, m = ultima modificare;
// ajunsa dupa from, inregistrarea intra si daca era salvata dinainte. Una noua aici, dar schimbata ultima data chiar de user (pe alt calculator), nu e noutate.
function abNews(rows,me,from,to,got){
  const ts=v=>v?Date.parse(v):NaN,inn=v=>ts(v)>from&&ts(v)<=to,oth=v=>!!v&&String(v).trim()!==me,out={add:[],mod:[],from:from};
  (rows||[]).forEach(r=>{
    const g=got&&got[r.id]||[0,0],late=(t,v)=>t>from&&ts(v)<=to;
    if(oth(r._createdBy)&&(inn(r._createdAt)||(late(g[0],r._createdAt)&&(!r._modifiedBy||oth(r._modifiedBy)))))out.add.push(r);
    else if(oth(r._modifiedBy)&&(inn(r._modifiedAt)||late(Math.max(g[0],g[1]),r._modifiedAt)))out.mod.push(r)});
  return out;
}
// abGot: sosirile notate dupa inca un merge (pura). list = [[store, id, noua aici]]; raman cele din ultimele AB_IN_DAYS zile, cel mult AB_IN_MAX
function abGot(got,list,now){
  const all=[];Object.keys(got||{}).forEach(s=>Object.keys(got[s]||{}).forEach(id=>all.push([s,id,got[s][id]])));
  const by={};all.forEach(x=>{by[x[0]+'|'+x[1]]=x});
  (list||[]).forEach(x=>{const k=x[0]+'|'+x[1],o=by[k];if(!o)all.push(by[k]=[x[0],x[1],x[2]?[now,0]:[0,now]]);else o[2]=x[2]?[now,0]:[o[2][0],now]});
  const t=x=>Math.max(x[2][0],x[2][1]),out={};
  all.filter(x=>now-t(x)<AB_IN_DAYS*864e5).sort((a,b)=>t(b)-t(a)).slice(0,AB_IN_MAX).forEach(x=>{(out[x[0]]||(out[x[0]]={}))[x[1]]=x[2]});
  return out;
}
// abSoon: termenele nefinalizate care au intrat in cele 7 zile dinaintea scadentei cat timp ai lipsit
function abSoon(dls,from){
  const f=new Date(from);f.setHours(0,0,0,0);
  return (dls||[]).filter(d=>!d._isTemplate&&d.due_date&&d.status!=='finalizat'&&d.status!=='trimis').map(d=>({d:d,n:_dlDaysLeft(d.due_date)}))
    .filter(x=>x.n!==null&&x.n>=0&&x.n<=7&&Math.round((parseDate(x.d.due_date)-f)/864e5)>7).sort((a,b)=>a.n-b.n);
}

// ─── textele ───
function _abClock(d){return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function _abAgo(d,now){const z=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate());return Math.round((z(now)-z(d))/864e5)}
function abDate(d,now,isEN){const s=azDay(d,isEN);return (isEN?s:s.charAt(0).toLowerCase()+s.slice(1))+(d.getFullYear()!==now.getFullYear()?' '+d.getFullYear():'')}
// cand: azi cu ora, ieri, altfel ziua
function abWhen(t,now,isEN){const d=new Date(t),n=_abAgo(d,now);return n<=0?(isEN?'today at ':'azi la ')+_abClock(d):n===1?(isEN?'yesterday':'ieri'):abDate(d,now,isEN)}
function abSince(t,now,isEN){const d=new Date(t),n=_abAgo(d,now),z=n<=0?(isEN?'today':'azi'):n===1?(isEN?'yesterday':'ieri'):abDate(d,now,isEN);
  return isEN?'since '+z+', '+_abClock(d):'de '+z+', ora '+_abClock(d)}
// cine: un nume, doua, altfel cati; „Necunoscut” (nimeni ales pe celalalt calculator) nu se scrie
function abWho(names,isEN){
  const u=[...new Set(names.map(x=>String(x||'').trim()).filter(azName))];
  return u.length>2?(isEN?u.length+' people':roNum(u.length,'persoane')):u.join(isEN?' and ':' si ');
}
// numele unui fel, dupa numar: noi / modificate
function abCount(K,n,mod,isEN){
  const f=K.g==='f';
  if(isEN)return mod?n+' '+K.e[n===1?0:1]+' changed':n===1?'A new '+K.e[0]:n+' new '+K.e[1];
  const a=mod?(n===1?(f?'modificata':'modificat'):'modificate'):n===1?(f?'noua':'nou'):'noi';
  return (n===1?(f?'O ':'Un ')+K.n[0]:roNum(n,K.n[1]))+' '+a;
}
function _abSecs(L,isEN){
  const ids=[...new Set(L.map(r=>r.section).filter(id=>id&&(CFG.sections||[]).some(s=>s.id===id||s.name===id)))];
  return !ids.length?'':ids.length>2?(isEN?' in '+ids.length+' wards':' din '+roNum(ids.length,'sectii')):(isEN?' in ':' la ')+ids.map(id=>esc(rSec(id))).join(isEN?' and ':' si ');
}
// abRow: randul unui fel {k, html, n, av, who, t}; t = cea mai noua noutate
function abRow(K,news,now,isEN){
  const A1=news.add,M=news.mod,L=A1.length?A1:M,mod=!A1.length,one=L.length===1,nm=one&&K.nm?String(K.nm(L[0])||'').trim():'',sec=_abSecs(L,isEN);
  let h='<b>'+abCount(K,L.length,mod,isEN)+'</b>'+(nm?': '+esc(nm):'')+(sec?(nm||mod?',':'')+sec:''),av=!mod&&!!K.av;
  if(K.k==='audits'&&one&&audPct(L[0])!==null)h+=', '+fnd(audPct(L[0]),0)+' %';
  if(K.c&&!mod){
    const c=acFamCount(K.c,L),f=K.g==='f';
    if(c.nc){av=true;h+=', '+(one?(isEN?'non-conforming':f?'neconforma':'neconform'):isEN?c.nc+' non-conforming':roNum(c.nc,'neconforme',f?'neconforma':'neconform'))}
    else if(c.conf===c.n)h+=', '+(one?(isEN?'conforming':f?'conforma':'conform'):isEN?'all conforming':'toate conforme');
  }
  if(A1.length&&M.length)h+='; '+(isEN?M.length+' changed':M.length===1?(K.g==='f'?'una modificata':'unul modificat'):M.length+' modificate');
  const t=r=>Date.parse(A1.includes(r)?r._createdAt:r._modifiedAt),all=A1.concat(M),last=Math.max.apply(null,all.map(t)),late=last<=news.from;   // late: tot randul era salvat dinainte sa pleci
  return {k:K.k,ic:K.ic,av:av,n:all.length,html:h,t:last,sub:[esc(abWho(all.map(r=>A1.includes(r)?r._createdBy:r._modifiedBy),isEN)),abWhen(last,now,isEN),late?(isEN?'arrived meanwhile':'ajuns intre timp'):''].filter(Boolean).join(', ')};
}
// abRows: cel mult AB_MAX randuri; ce nu incape sta intr-un singur rand, cu legaturi. data = {store: inregistrari}, got = {store: sosiri}
function abRows(data,me,from,to,now,isEN,got){
  const rows=[],ids={};
  AB_KINDS.forEach(K=>{
    const nw=abNews((data[K.s]||[]).filter(r=>!K.f||K.f(r)),me,from,to,(got||{})[K.s]),all=nw.add.concat(nw.mod);if(!all.length)return;
    rows.push(Object.assign(abRow(K,nw,now,isEN),{K:K}));
    ids[K.k]={s:K.s,ids:all.map(r=>r.id),y:Math.max.apply(null,all.map(r=>+r.year||0))||null};
  });
  const so=abSoon(data.deadlines,from),room=AB_MAX-(so.length?1:0),show=rows.length>room?rows.slice(0,room-1):rows,rest=rows.slice(show.length);
  if(rest.length){
    const n=rest.reduce((a,r)=>a+r.n,0),L=rest.slice(0,4).map(r=>'<a href="#" onclick="abGo('+_jsArg(r.k)+');return false">'+(isEN?r.n+' '+r.K.e[r.n===1?0:1]:roNum(r.n,r.K.n[1],r.K.n[0]))+'</a>');
    show.push({k:'rest',ic:'layers',n:n,html:'<b>'+(isEN?n+' more':'Inca '+roNum(n,'noutati'))+'</b>: '+L.join(', ')+(rest.length>4?(isEN?' and others':' si altele'):''),sub:''});
  }
  if(so.length){
    const n=so.length,z=so[0].n,q=z===0?(isEN?'today':'azi'):z===1?(isEN?'tomorrow':'maine'):isEN?'in '+z+' days':'in '+z+' zile';
    show.push({k:'dl',ic:'clock',av:true,n:n,html:'<b>'+(n===1?(isEN?'A deadline is coming':'Un termen se apropie'):isEN?n+' deadlines are coming':roNum(n,'termene se apropie'))+'</b>: '+esc(so[0].d.name)+(n>1?(isEN?' and '+(n-1)+(n===2?' other':' others'):' si inca '+(n===2?'unul':n-1)):''),
      sub:n>1?(isEN?'the first ':'primul ')+q:q});
    ids.dl={id:so[0].d.id};
  }
  return {rows:show,ids:ids};
}
function abHTML(rows,from,now,isEN,hidden,fresh){
  return '<section class="dash-section az-ab'+(hidden?' hidden':'')+'" data-dw="absent"><div class="az-ab-h"><h3>'+(isEN?'While you were away':'De cand ai lipsit')+'</h3><span>'+abSince(from,now,isEN)+'</span>'+
    '<button type="button" class="btn bo bsm" onclick="abSeen()">'+(isEN?'Mark as seen':'Am vazut')+'</button></div>'+rows.map(r=>{
    const c='az-ab-r'+(r.av?' av':'')+(fresh(r)?' az-ab-new':''),b='<span class="az-ic">'+ico(r.ic,'solo')+'</span><span class="az-ab-t">'+r.html+'</span>'+(r.sub?'<small>'+r.sub+'</small>':'');
    return r.k==='rest'?'<div class="'+c+'">'+b+'</div>':'<button type="button" class="'+c+'" data-ab="'+r.k+'" onclick="abGo('+_jsArg(r.k)+')">'+b+ico('chevron-right','solo')+'</button>'}).join('')+'</section>';
}

// ─── starea, pe calculator ───
function _abLoad(k){try{const o=JSON.parse(localStorage.getItem(LSP+(k||'absent'))||'{}');return o&&typeof o==='object'?o:{}}catch(e){return {}}}
function _abSave(o,k){try{localStorage.setItem(LSP+(k||'absent'),JSON.stringify(o))}catch(e){}}
// abArrived: chemata de merge (sync.js) cu ce a adus fisierul, inainte de redesenare. O absenta la care nu fusese nimic de aratat poate avea acum.
function abArrived(list){
  const L=(list||[]).filter(x=>AB_KINDS.some(K=>K.s===x[0]));if(!L.length)return;
  _abSave(abGot(_abLoad('absent_in'),L,Date.now()),'absent_in');
  const all=_abLoad();let ch=false;Object.keys(all).forEach(u=>{const st=all[u];if(st&&st.from&&!st.shown){st.shown=true;ch=true}});if(ch)_abSave(all);
}
// abSection: cardul pentru vederea „Astazi” ('' = nimic nou). Baza se citeste doar cand exista o absenta.
async function abSection(isEN,now,dw){
  const me=abMe(),all=_abLoad(),st=me&&all[me],w=abAway(st,+now);_abU=me;_abFrom=w?w.from:null;
  if(!w)return '';
  const data={},ss=[...new Set(AB_KINDS.map(K=>K.s).concat('deadlines'))],L=await Promise.all(ss.map(s=>ga(s)));ss.forEach((s,i)=>{data[s]=L[i]});
  const R=abRows(data,me,w.from,w.to,now,isEN,_abLoad('absent_in'));_abIds=R.ids;
  st.from=w.from;st.to=w.to;st.shown=R.rows.length>0;_abSave(all);
  if(!R.rows.length)return '';
  // un rand intra animat o data: la prima afisare sau cand sincronizarea ii aduce ceva nou
  const sig=r=>w.from+'|'+r.k+'|'+r.n,was=_abSeenRows;_abSeenRows={};R.rows.forEach(r=>{_abSeenRows[sig(r)]=1});
  return abHTML(R.rows,w.from,now,isEN,dw.absent===false,r=>!was[sig(r)]);
}
// un clic pe rand: pagina, pe anul inregistrarilor, cu randurile lor luminate (svMark, ui.js)
function abGo(k){
  const x=_abIds[k];if(!x)return;
  if(k==='dl')return _calNavToEvent('termene',x.id);
  const K=AB_KINDS.find(K=>K.k===k);if(x.y&&!K.own)_cqYear(x.y);   // own: pagina isi alege singura anul (planul e pentru anul urmator)
  svLight(x.s,x.ids);K.go(x.y);
}
function abSeen(){
  const all=_abLoad(),st=all[_abU];if(st){st.from=st.to=null;st.shown=false;st.last=Date.now();_abSave(all)}
  _abFrom=null;const e=document.querySelector('#app-mn .az-ab');if(!e)return;
  if(!e.animate||matchMedia('(prefers-reduced-motion:reduce)').matches){e.remove();return}
  e.style.overflow='hidden';const a=e.animate([{height:e.offsetHeight+'px',opacity:1,marginBottom:getComputedStyle(e).marginBottom},{height:0,opacity:0,marginBottom:0,paddingTop:0,paddingBottom:0}],{duration:280,easing:'ease-in-out'});
  a.onfinish=()=>e.remove();setTimeout(()=>e.remove(),400);
}
// abTouch: userul foloseste aplicatia. Dupa o absenta, intervalul ei se retine, iar „Astazi”, daca e deschis, se redeseneaza cu cardul.
function abTouch(){
  const now=Date.now(),me=abMe();if(!me||(me===_abU&&now-_abT<3e4))return;
  const all=_abLoad(),st=all[me]||(all[me]={}),w=abAway(st,now);
  if(w){st.from=w.from;st.to=w.to}
  if(st.last&&now-st.last>=AB_GAP&&w.from!==_abFrom)st.shown=true;   // „Astazi” n-a fost inca desenat pentru absenta asta: poate fi ceva de aratat
  st.last=now;_abSave(all);_abT=now;_abU=me;
  if(w&&w.from!==_abFrom)setTimeout(abRefresh,250);
}
function abRefresh(){if(A.page==='dashboard'&&dashView()==='azi'&&!_userIsEditing()&&!document.querySelector('#mov.sh'))render()}
function abInit(){
  ['pointerdown','pointermove','keydown','wheel'].forEach(e=>window.addEventListener(e,abTouch,{passive:true,capture:true}));
  window.addEventListener('focus',()=>{const w=abAway(_abLoad()[abMe()],Date.now());if(w&&w.from!==_abFrom)abRefresh()});
}
