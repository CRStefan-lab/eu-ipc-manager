// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Dashboard „Astazi” (1.3, cererea userului din 23.12.2026: aplicatia sa fie mai placuta, pas cu pas): salutul cu primul lucru al zilei si cate
// lucruri sunt la zi, alertele pliate pe grupuri, „De lucru” ca fise cu iconita
// ═════════════════════════════════════════════════════════════
// Miscarea spune ceva sau nu exista. Pagina intra animata o singura data, la deschiderea aplicatiei (_azIntro); dupa aceea se misca doar ce s-a
// schimbat de la ultima afisare (_azPrev): bara creste si fisa terminata se bifeaza. Nimic in bucla. „Miscare redusa” din sistem opreste tot
// (regula din styles.css; bara, animata din cod, intreaba matchMedia). Nimic nu se scrie in baza: starea tine cat e deschisa aplicatia.
let _azIntro=false,_azPrev=null,_azDone={},_azOpen={};
// cele unsprezece lucruri urmarite: grupurile de alarma din dashAttentionGroups (dl, doc, bioExp) si randurile lui dashTodoFrom, fiecare cu iconita lui
const AZ_WATCH=[['dl','clock'],['doc','file-text'],['bioExp','spray-can'],['iaamInc','clipboard-list'],['iaamVal','clipboard-check'],['focare','activity'],
  ['xdr','biohazard'],['omzile','users'],['atb','pill'],['deseuri','trash-2'],['auto','microscope']];
function azIcon(k){const w=AZ_WATCH.find(x=>x[0]===(k==='bioSoon'?'bioExp':k));return ico(w?w[1]:'clipboard-list','solo')}
// numele unui lucru terminat (fisa bifata)
function azDoneLabel(k,isEN){return ({iaamInc:isEN?'HAI case forms complete':'Fisele IAAM sunt complete',iaamVal:isEN?'HAI cases validated':'Cazurile IAAM sunt validate',
  focare:isEN?'Outbreak measures finished':'Masurile de focar sunt finalizate',xdr:isEN?'XDR alerts closed':'Alertele XDR sunt inchise',omzile:isEN?'Patient-days entered':'Zilele-pacient sunt introduse',
  atb:isEN?'Antibiotic consumption entered':'Consumul de antibiotice e introdus',deseuri:isEN?'Medical waste entered':'Deseurile medicale sunt introduse',
  auto:isEN?'Every ward has a sample this quarter':'Toate sectiile au proba in trimestrul acesta'})[k]||''}
// partea zilei, dupa ora locala (0..23): cerul si salutul
function azPart(h){return h>=5&&h<9?'dawn':h>=9&&h<17?'day':h>=17&&h<20?'dusk':'night'}
function azHello(h,name,isEN){
  const g=h>=5&&h<11?(isEN?'Good morning':'Buna dimineata'):h>=11&&h<18?(isEN?(h<12?'Good morning':'Good afternoon'):'Buna ziua'):(isEN?'Good evening':'Buna seara');
  return g+(name?', '+name:'');
}
// numele celui care lucreaza acum, fara titluri; gol cand nu e ales nimeni (getCurrentUser intoarce atunci „Necunoscut”)
function azName(v){const n=String(v||'').replace(/^((dr|as|ing|prof|conf|farm|biol)\.?\s+)+/i,'').trim();return /^(necunoscut|unknown)$/i.test(n)?'':n}
function azDay(d,isEN){
  const Z=isEN?['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']:['Duminica','Luni','Marti','Miercuri','Joi','Vineri','Sambata'];
  const L=isEN?['January','February','March','April','May','June','July','August','September','October','November','December']
    :['ianuarie','februarie','martie','aprilie','mai','iunie','iulie','august','septembrie','octombrie','noiembrie','decembrie'];
  return Z[d.getDay()]+', '+d.getDate()+' '+L[d.getMonth()];
}
// azState: ce e deschis din AZ_WATCH, dupa alerte si randurile de lucru; un aviz care expira curand e avertisment, nu un lucru ramas in urma. Pura.
function azState(todo,groups){const o={};(todo||[]).forEach(r=>{o[r.k]=1});(groups||[]).forEach(g=>{if(g.cls==='al')o[g.k]=1});return o}
// azNewDone: cheile fiselor „De lucru” deschise la ultima afisare si inchise acum, pe acelasi an (alt an = alte date, nu un lucru terminat). Pura.
function azNewDone(prev,open,y){return prev&&prev.y===y?AZ_WATCH.map(w=>w[0]).filter(k=>prev.open[k]&&!open[k]&&azDoneLabel(k,true)):[]}
// primul lucru al zilei, o singura propozitie: masurile de focar cu termenul depasit, apoi primul grup de alarma, apoi primul rand de lucru. Pura.
function azFirst(todo,groups,isEN){
  const f=todo.find(r=>r.k==='focare'&&r.late);
  if(f)return isEN?'First today: the open outbreak, with <b>'+f.late+(f.late===1?' measure':' measures')+' past the deadline</b>.':'Primul lucru azi: focarul deschis, cu <b>'+roNum(f.late,'masuri','masura')+' cu termenul depasit</b>.';
  const g=groups.find(x=>x.cls==='al');
  if(g)return (isEN?'First today: <b>':'Primul lucru azi: <b>')+esc(g.label.charAt(0).toLowerCase()+g.label.slice(1))+' ('+g.n+')</b>.';
  if(todo.length)return (isEN?'Nothing urgent. When you have a minute: <b>':'Nimic urgent. Cand ai un minut: <b>')+esc(todo[0].l)+'</b>.';
  return isEN?'<b>Everything is up to date.</b> Well done.':'<b>Totul e la zi.</b> Frumos lucrat.';
}
// cerul: soarele urca si coboara dupa ora (5–20), noaptea e luna; culorile sunt in styles.css, din temele aplicatiei
function azSky(part,h){
  const t=Math.max(0,Math.min(1,(h-5)/15)),x=Math.round(70+t*220),y=Math.round(78-Math.sin(t*Math.PI)*46);
  return '<svg class="az-sky" viewBox="0 0 360 140" aria-hidden="true" focusable="false">'+
    (part==='night'?'<g class="az-star"><circle cx="60" cy="30" r="1.4"/><circle cx="112" cy="18" r="1"/><circle cx="168" cy="40" r="1.2"/><circle cx="214" cy="16" r="1"/><circle cx="318" cy="24" r="1.4"/><circle cx="336" cy="60" r="1"/></g><g class="az-sun"><path d="M262 26a18 18 0 1 0 16 27a14 14 0 0 1-16-27z"/></g>'
      :'<g class="az-sun"><circle class="az-halo" cx="'+x+'" cy="'+y+'" r="30"/><circle cx="'+x+'" cy="'+y+'" r="15"/></g>')+
    '<g class="az-cloud"><path d="M96 66h40a9 9 0 0 0 0-18 14 14 0 0 0-27-3 11 11 0 0 0-13 21z"/></g><g class="az-cloud az-cloud2"><path d="M286 48h30a7 7 0 0 0 0-14 11 11 0 0 0-21-2 8.5 8.5 0 0 0-9 16z"/></g>'+
    '<path class="az-hill" d="M0 140C46 104 98 92 150 104S262 84 360 96V140z"/><path class="az-hill az-hill2" d="M40 140C92 112 138 116 206 124S310 112 360 120V140z"/></svg>';
}
function azHeroHTML(todo,groups,open,isEN,now,hidden){
  const h=now.getHours(),part=azPart(h),n=AZ_WATCH.length,ok=AZ_WATCH.filter(w=>!open[w[0]]).length;
  return '<section class="dash-section az-hero az-'+part+(hidden?' hidden':'')+'" data-dw="azHero"><div class="az-txt"><div class="az-day">'+azDay(now,isEN)+'</div><h2>'+esc(azHello(h,azName(getCurrentUser()),isEN))+'</h2>'+
    '<p>'+azFirst(todo,groups,isEN)+'</p><div class="az-prog"><span class="az-bar" data-ok="'+ok+'" data-n="'+n+'"><i></i></span><span>'+(isEN?ok+' of '+n+' things up to date':ok+' din '+n+' lucruri la zi')+'</span></div></div>'+azSky(part,h)+'</section>';
}
// alertele: un rand pe grup (dashAttentionGroups), pliat; elementele lui la un clic. Grupul deschis ramane deschis la redesenare (_azOpen).
function azAlertsHTML(groups,isEN){
  if(!groups.length)return '';
  const snz=almState().snz,nt=u=>{const z=almSnoozedNote(u._keys,snz,isEN);return z?'<small>'+z+'</small>':''};   // amanata din clopotel: ramane aici, cu data
  let nAl=0,nAv=0;groups.forEach(g=>{if(g.cls==='al')nAl+=g.n;else nAv+=g.n});
  return '<section class="az-al" aria-label="'+esc(T('cal_urgent_title')+dashAttentionCount(nAl,nAv,isEN))+'">'+groups.map(g=>
    '<details class="az-g '+g.cls+'" data-g="'+g.k+'"'+(_azOpen[g.k]?' open':'')+' ontoggle="_azOpen[this.dataset.g]=this.open"><summary onclick="this.parentNode.classList.add(\'az-mv\')"><span class="az-ic">'+azIcon(g.k)+'</span><span class="az-gl">'+esc(g.label)+'</span><span class="az-n">'+g.n+'</span>'+
    '<span class="az-chev">'+ico('chevron-down','solo')+'</span></summary><div class="az-gr">'+
    g.rows.map(u=>'<a href="#" onclick="'+(u._dlId!=null?'_calNavToEvent('+_jsArg(u.link)+','+_jsArg(u._dlId)+')':'nav('+_jsArg(u.link)+')')+';return false"><span>'+esc(u.text)+nt(u)+'</span>'+ico('chevron-right','solo')+'</a>').join('')+'</div></details>').join('')+'</section>';
}
// „De lucru”: randurile lui dashTodoFrom, plus cele terminate de la ultima afisare (doneK), bifate, la locul lor din AZ_WATCH
function azTodoHTML(todo,doneK,freshK,y,isEN,hidden){
  const at=k=>AZ_WATCH.findIndex(w=>w[0]===k),L=todo.map(r=>({k:r.k,r:r})).concat(doneK.map(k=>({k:k}))).sort((a,b)=>at(a.k)-at(b.k));
  return '<section class="dash-section az-todo'+(hidden?' hidden':'')+'" data-dw="todo"><h3>'+(isEN?'To do':'De lucru')+'</h3>'+(L.length?'<div class="az-cards">'+L.map(c=>{
    if(!c.r)return '<div class="az-c az-ok'+(freshK.includes(c.k)?' az-new':'')+'" data-todo="'+c.k+'"><span class="az-ic">'+ico('check','solo')+'</span><span class="az-l">'+azDoneLabel(c.k,isEN)+'<small>'+(isEN?'done':'gata')+'</small></span></div>';
    const r=c.r;
    return '<button type="button" class="az-c'+(r.st?' '+r.st:'')+'" data-todo="'+r.k+'" onclick="nav('+_jsArg(r.go)+')"><span class="az-ic">'+azIcon(r.k)+'</span><span class="az-l">'+r.l+(r.sub?'<small>'+esc(r.sub)+'</small>':'')+'</span>'+
      '<span class="az-n">'+r.n+(r.of?'<small>/'+r.of+'</small>':'')+'</span></button>';
  }).join('')+'</div>':'<p class="az-none">'+(isEN?'Nothing open in the data of '+y+'.':'Nimic deschis in datele anului '+y+'.')+'</p>')+'</section>';
}
// azSections: cele trei sectiuni ale vederii „Astazi” (dashboard.js, rDash) si starea retinuta pentru afisarea urmatoare
function azSections(todo,rows,y,isEN,now,dw){
  const groups=dashAttentionGroups(rows,isEN),open=azState(todo,groups),fresh=azNewDone(_azPrev,open,y);
  if(!_azPrev||_azPrev.y!==y)_azDone={};
  fresh.forEach(k=>{_azDone[k]=1});Object.keys(_azDone).forEach(k=>{if(open[k])delete _azDone[k]});
  const was=_azPrev&&_azPrev.y===y?AZ_WATCH.filter(w=>!_azPrev.open[w[0]]).length:0;
  _azPrev={y:y,open:open};
  return {was:was,azHero:azHeroHTML(todo,groups,open,isEN,now,dw.azHero===false),alerts:azAlertsHTML(groups,isEN),todo:azTodoHTML(todo,Object.keys(_azDone),fresh,y,isEN,dw.todo===false)};
}
// dupa scrierea paginii: bara la valoarea ei (crescand de la cea de data trecuta) si intrarea animata, o data la deschiderea aplicatiei
function azAfter(el,was){
  const b=el.querySelector('.az-bar');if(!b)return;
  const n=+b.dataset.n,ok=+b.dataset.ok,i=b.firstChild,w=v=>(v/n*100)+'%';i.style.width=w(ok);
  if(was!==ok&&i.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)i.animate([{width:w(was)},{width:w(ok)}],{duration:900,delay:200,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
  if(!_azIntro){_azIntro=true;el.classList.add('az-in');setTimeout(()=>el.classList.remove('az-in'),2500)}
}
