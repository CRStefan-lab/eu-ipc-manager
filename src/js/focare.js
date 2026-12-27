// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Modul Focare (v13.50)
// Store: 'outbreaks'. Entitate focar + registru + curba epidemica + plan de masuri + raport Word.
// Detectia automata de cluster tine cont de SECTIE (cea din Cronologie grupa doar pe patogen
// si producea fals-pozitive intre sectii fara legatura epidemiologica).
// ═════════════════════════════════════════════════════════════

const FOC_STATUS=[
  {v:'suspiciune',n:'Suspiciune',en:'Suspected',cls:'bdg-b',color:'var(--c-info)'},
  {v:'confirmat',n:'Confirmat — activ',en:'Confirmed — active',cls:'bdg-r',color:'var(--c-alarm)'},
  {v:'sub_control',n:'Sub control',en:'Under control',cls:'bdg-a',color:'var(--c-warn-ink)'},
  {v:'inchis',n:'Inchis',en:'Closed',cls:'bdg-g',color:'var(--c-ok)'}
];
function focStatus(v){return FOC_STATUS.find(function(s){return s.v===v})||FOC_STATUS[0]}
// Fereastra temporala (zile) in care 2 cazuri cu acelasi germen se considera legate epidemiologic
const FOC_WINDOW_DAYS=30;
// v13.54 - noul OMS cere cumul de MINIM 3 cazuri cu aceeasi etiologie pentru semnalare.
// Configurabil: daca textul final schimba pragul, se modifica aici, nu prin cod nou.
// FUNCTIE, nu const: un const s-ar evalua la incarcarea scriptului, cand CFG inca nu e citit din DB.
// 0.28 - ordinea: pragul pus de spital (CFG.foc_min_cazuri), apoi implicitul tarii (focCountryMin: profilul de tara, apoi
// COUNTRY.outbreak.minCases), apoi 3. Textele din Ajutor si din manual citesc aceste numere, nu un „3” scris de mana.
function focCountryMin(){var c=parseInt(cpv('outbreak.minCases'),10);return (c>=2&&c<=10)?c:3}
function focMinCazuri(){var v=(typeof CFG!=='undefined')?parseInt(CFG.foc_min_cazuri,10):NaN;return (v>=2&&v<=10)?v:focCountryMin()}

var _focFilters={status:'',q:''};
var _focOpen={};

// Data de referinta a unui caz pentru cronologia focarului: confirmarea, altfel debutul, altfel internarea
// 1.0 G0-b (N5) - cardul „Cazuri implicate” de pe pagina: „N din M cazuri IAAM”. Pana la 1.0 M era iaamAll.length, adica toate
// cazurile anului barei ±1, cu cele infirmate (pe demo „10 of 99”, fata de 38 de cazuri IAAM in 2026 pe toate celelalte pagini). Acum M =
// cazurile anului care intra in rata (iaamRateCases, aceeasi definitie ca Statistici si Raportul Anual), iar N = cazurile legate de un focar
// care sunt printre ele, ca fractia sa aiba sens (un caz din decembrie anul trecut legat de un focar care continua nu e „din” cazurile anului).
function focCaseShare(outbreaks,iaam,y){
  var yc=iaamRateCases((iaam||[]).filter(function(r){return (+r.year||0)===y})),ys={};
  yc.forEach(function(r){ys[r.id]=1});
  var seen={},n=0;
  (outbreaks||[]).forEach(function(f){(f.case_ids||[]).forEach(function(id){if(ys[id]&&!seen[id]){seen[id]=1;n++}})});
  return {n:n,of:yc.length};
}
function focCaseDate(r){return r.date_confirmed||r.date_symptom_onset||r.date_admission||''}
// 1.0 G3-e (planul din INVESTIGATIE_1.0.md §8, aprobat cu completarile userului) - regula de inchidere a unui focar: doua perioade maxime de
// incubatie ale agentului fara caz nou. `f.incubation_max_days` (intreg 1–365, in zile, rotunjit in sus; gol = null, fara valoare implicita pe
// agent: colonizarile cu CPE nu au perioada definita). `cazuri` = inregistrarile IAAM (lista sau harta id -> caz); se iau case_ids, fara cele
// infirmate (iaamRateCases); data cazului = focCaseDate, ca pe curba. Data de referinta: azi pentru un focar deschis; pentru unul inchis, data
// inchiderii („la inchidere”); inchis fara data de inchidere: zilele nu se numara, se da doar ultimul caz (completarea (a) a userului).
// Zile intregi intre doua miezuri de noapte locale, Math.round (ca _dlDaysLeft): peste schimbarea orei diferenta e 23 sau 25 h.
// Intoarce null fara niciun caz datat; altfel {days, last, ref, closed, inc, threshold, reached} (inc / threshold / reached null fara camp; days / ref
// null la inchis fara data).
function focIncubationState(f,cazuri,azi){
  if(!f)return null;
  var map=cazuri||{},get=Array.isArray(map)?function(id){return map.find(function(c){return c&&c.id===id})}:function(id){return map[id]};
  var cs=iaamRateCases((f.case_ids||[]).map(get).filter(Boolean));
  var last='';cs.forEach(function(c){var d=focCaseDate(c);if(d&&parseDate(d)&&d>last)last=String(d).slice(0,10)});
  if(!last)return null;
  var closed=f.status==='inchis',ref=closed?(f.date_stop||null):(azi||todayISO());
  var n=parseInt(f.incubation_max_days,10),inc=(n>=1&&n<=365)?n:null;
  var days=null;if(ref){var a=parseDate(last),b=parseDate(ref);if(a&&b)days=Math.round((b-a)/864e5)}
  var threshold=inc?2*inc:null;
  return {days:days,last:last,ref:ref,closed:closed,inc:inc,threshold:threshold,reached:(threshold!==null&&days!==null)?days>=threshold:null};
}
// Fraza starii (detaliul focarului si raportul Word): text simplu, aceeasi in ambele locuri.
function focIncubationText(st,isEN){
  if(!st)return '';
  var zl=function(n){return isEN?(n===1?'1 day':n+' days'):(n===1?'1 zi':n+' zile')};
  if(st.days===null)return isEN?'Last case: '+fmtDate(st.last)+'. The outbreak is closed without a closure date, so the days are not counted.'
    :'Ultimul caz: '+fmtDate(st.last)+'. Focarul e inchis fara data de inchidere, deci zilele nu se numara.';
  var head=(st.closed?(isEN?'At closure: ':'La inchidere: '):'')+(isEN?zl(st.days)+' since the last case ('+fmtDate(st.last)+')':zl(st.days)+' de la ultimul caz ('+fmtDate(st.last)+')');
  if(st.inc===null)return head+(isEN?'. An outbreak can be closed after two maximum incubation periods of the agent without a new case; the period is not filled in.'
    :'. Un focar se poate inchide dupa doua perioade maxime de incubatie ale agentului fara caz nou; perioada nu e completata.');
  return head+(isEN?'; two maximum incubation periods = '+zl(st.threshold)+' — '+(st.reached?'reached':'not reached')
    :'; doua perioade maxime de incubatie = '+zl(st.threshold)+' — '+(st.reached?'atins':'neatins'))+'.';
}
function focCaseGerms(r){
  var g=(r.germeni||[]).map(function(x){return (x.name||'').trim()}).filter(Boolean);
  if(!g.length&&r.organism)g=[String(r.organism).trim()];
  return g;
}

// ═══ Detectie clustere nedeclarate (patogen + SECTIE + fereastra temporala) ═══
// 0.21 (R3) - o masura din planul de focar e „depasita” abia a doua zi dupa termen, dupa aceeasi regula ca termenele din
// Calendar (_dlDaysLeft, calendar.js: zile intregi intre miezuri de noapte locale). Inainte se compara miezul noptii zilei
// scadente cu ora curenta, deci o masura cu termen AZI aparea depasita din primul minut al zilei, pe pagina si in raportul
// Word. O data care nu se poate citi nu e „depasita” (_dlDaysLeft da null). Defectul exista si in CPIAAM 14.12.
function focActionLate(a){return !!a&&a.status!=='finalizat'&&!!a.deadline&&_dlDaysLeft(a.deadline)<0}
function focDetectClusters(cases,declaredIds){
  var declared=declaredIds||new Set();
  var groups={};
  cases.forEach(function(r){
    if(declared.has(r.id))return;
    var d=focCaseDate(r);if(!d)return;
    focCaseGerms(r).forEach(function(gn){
      var k=gn+'|||'+(r.section||'');
      if(!groups[k])groups[k]=[];
      groups[k].push({r:r,t:new Date(d+'T00:00:00').getTime()});
    });
  });
  var out=[];
  Object.keys(groups).forEach(function(k){
    var arr=groups[k];if(arr.length<focMinCazuri())return;
    arr.sort(function(a,b){return a.t-b.t});
    // lanturi de cazuri consecutive aflate la <= FOC_WINDOW_DAYS unul de altul
    var chain=[arr[0]];
    for(var i=1;i<arr.length;i++){
      var gap=Math.round((arr[i].t-chain[chain.length-1].t)/86400000);   // v13.94 (G-36) zile intregi, imun la ora de vara
      if(gap<=FOC_WINDOW_DAYS){chain.push(arr[i])}
      else{if(chain.length>=focMinCazuri())out.push(_focMkCluster(k,chain));chain=[arr[i]]}
    }
    if(chain.length>=focMinCazuri())out.push(_focMkCluster(k,chain));
  });
  return out.sort(function(a,b){return b.ids.length-a.ids.length});
}
// v13.50 - data locala YYYY-MM-DD. toISOString ar scadea o zi in fusul RO (UTC+2/+3),
// deci intervalul focarului ar incepe cu o zi inaintea primului caz real.
// v13.60 - pastrat ca nume, dar delega la helperul comun dateISO().
function _focLocalDate(ms){return dateISO(new Date(ms))}
function _focMkCluster(key,chain){
  var parts=key.split('|||');
  return {pathogen:parts[0],section:parts[1],ids:chain.map(function(c){return c.r.id}),
    date_start:_focLocalDate(chain[0].t),
    date_stop:_focLocalDate(chain[chain.length-1].t),
    mdr:(chain.map(function(c){return (c.r.germeni||[]).filter(function(g){return g.mdr&&g.mdr!=='Nu'}).map(function(g){return g.mdr})}).flat()[0]||'')};
}

// 1.3 (3, cererea userului, 23.12.2026) - povestea paginii (stBox), in locul cardurilor: focarele active, cat a trecut de la ultimul caz fata de regula de
// inchidere (focIncubationText, aceeasi fraza ca in detaliu), masurile nefinalizate si cazurile. d = cifrele calculate in rFocare.
// 1.4: un focar in lista care se deschide din cifra (cifra.js), aici si pe „Situatia”
function focCfRow(f,isEN,go,byId){   // byId: cazurile existente (un caz sters intre timp nu se mai numara, ca pe card)
  return {go:go,id:f.id,a:f.date_start?fmtDate(f.date_start):'',b:f.name||f.pathogen||(isEN?'(untitled)':'(fara denumire)'),s:f.name?f.pathogen:'',c:(f.sections||[]).map(function(s){return rSec(s)}).join(', ')||'—',
    d:(function(n){return isEN?n+' '+enPl(n,'case','cases'):roNum(n,'cazuri','caz')})((f.case_ids||[]).filter(function(id){return byId[id]}).length)};
}
function _focStShow(id){_focOpen[id]=true;_focFilters={status:'',q:''};render()}
function _focStoryHTML(d,caseById,isEN){
  var E=isEN,y=A.year,na=d.active.length,nm=function(f){return f.name||f.pathogen||(E?'(untitled)':'(fara denumire)')},W=E?['outbreaks','outbreak']:['focare','focar'];
  var lk=function(l,cls){return stList(l.map(function(f){return [nm(f),'','_focStShow('+_jsArg(f.id)+')']}),cls,E,W)};
  var closed=d.all.filter(function(f){return f.status==='inchis'}),P=[];
  var title=na?stW('al',E?na+' active '+enPl(na,'outbreak','outbreaks'):roNum(na,'focare active','focar activ'))+': '+lk(d.active,'b')
    :stW(d.clusters?'b':'ok',E?'No active outbreak':'Niciun focar activ')+' in '+y;
  if(d.clusters)P.push(stW('wn',E?d.clusters+' possible undeclared '+enPl(d.clusters,'outbreak','outbreaks'):roNum(d.clusters,'posibile focare nedeclarate','posibil focar nedeclarat'))+(E?', below: to be checked.':', mai jos: de verificat.'));
  d.active.slice(0,2).forEach(function(f){var t=focIncubationText(focIncubationState(f,caseById),E);if(t)P.push((na>1?'<b>'+esc(nm(f))+'</b>: ':'')+esc(t))});
  var acts=[],late=0;d.active.forEach(function(f){(f.actions||[]).forEach(function(a){acts.push(a);if(focActionLate(a))late++})});
  var open=acts.filter(function(a){return a.status!=='finalizat'}).length;
  if(acts.length)P.push(open?(E?'Control measures: ':'Masurile din plan: ')+stW('wn',E?open+' of '+acts.length+' not completed':open+' din '+acts.length+(open===1?' nefinalizata':' nefinalizate'))+
      (late?', '+stW('al',E?late+' past '+enPl(late,'its deadline','their deadline'):late+' cu termenul depasit'):'')+'.'
    :stW('ok',E?'All '+acts.length+' control measures are completed':'Toate masurile din plan sunt finalizate')+'.');
  if(d.share.of)P.push(E?'<b>'+d.share.n+'</b> of the '+d.share.of+' HAI cases in '+y+' '+enPl(d.share.n,'is','are')+' part of an outbreak ('+stPct(d.share.n,d.share.of)+').'
    :'<b>'+d.share.n+'</b> din '+roNum(d.share.of,'cazuri','caz')+' IAAM din '+y+(d.share.n===1?' face':' fac')+' parte dintr-un focar ('+stPct(d.share.n,d.share.of)+').');
  if(closed.length)P.push((E?'Closed: ':(closed.length===1?'Inchis: ':'Inchise: '))+lk(closed,'b')+'.');
  // 1.4: lista care se deschide din fiecare cifra (cifra.js)
  var go=function(f){return _cfJs('_focStShow('+_jsArg(f.id)+')')};
  var since=d.active.map(function(f){return {f:f,s:focIncubationState(f,caseById)}}).sort(function(a,b){return (a.s&&a.s.days!=null?a.s.days:1e9)-(b.s&&b.s.days!=null?b.s.days:1e9)}),zl=function(x){return E?x+' '+enPl(x,'day','days'):roNum(x,'zile','zi')};
  var todo=[];d.active.forEach(function(f){(f.actions||[]).forEach(function(a){if(a.status!=='finalizat')todo.push({f:f,a:a})})});todo.sort(function(x,z){return String(x.a.deadline||'9').localeCompare(String(z.a.deadline||'9'))});
  var inY={};iaamRateCases(Object.keys(caseById).map(function(k){return caseById[k]}).filter(function(r){return (+r.year||0)===y})).forEach(function(r){inY[r.id]=1});
  var perF=function(){var seen={};return d.all.map(function(f){var k=0;(f.case_ids||[]).forEach(function(id){if(inY[id]&&!seen[id]){seen[id]=1;k++}});return {l:nm(f),sub:f.status==='inchis'?(E?'closed':'inchis'):(E?'active':'activ'),n:k,go:'_focStShow('+_jsArg(f.id)+')'}}).filter(function(x){return x.n}).sort(function(a,b){return b.n-a.n})};
  return stBox({title:title,paras:P,figs:[
    {v:na,l:E?enPl(na,'active outbreak','active outbreaks'):na===1?'focar activ':'focare active',st:na?'al':'',sub:E?'of '+d.all.length+' in '+y:'din '+d.all.length+' in '+y,
      open:na>0&&function(){return {t:E?na+' active '+enPl(na,'outbreak','outbreaks'):roNum(na,'focare active','focar activ'),s:E?'tap one to open it in the registry':'apasa pe unul ca sa-l deschizi in registru',h:cfRows(d.active.map(function(f){return focCfRow(f,E,go(f),caseById)}))}}},
    {v:d.days===null?nd():d.days,l:E?'days since the last case':'zile de la ultimul caz',sub:d.inc||(!na?(E?'no active outbreak':'niciun focar activ'):d.days===null?(E?'no linked cases':'fara cazuri legate'):''),
      open:d.days!==null&&function(){return {t:E?'Days since the last case, by outbreak':'Zilele de la ultimul caz, pe focare',s:E?'an outbreak can be closed after two maximum incubation periods without a new case':'un focar se poate inchide dupa doua perioade maxime de incubatie fara caz nou',
        h:cfRows(since.map(function(x){var s=x.s;return {go:go(x.f),id:x.f.id,a:s?fmtDate(s.last):'',b:nm(x.f),s:s?(E?'the date of the last case':'data ultimului caz'):(E?'no linked case with a date':'niciun caz legat cu data'),cl:s?(E?'Two incubation periods':'Doua perioade de incubatie'):'',
          c:!s?'':s.threshold===null?(E?'period not filled in':'perioada nu e completata'):zl(s.threshold)+(s.reached?(E?', reached':', atins'):(E?', not reached':', neatins')),d:s&&s.days!=null?zl(s.days):'—'}}))}}},
    {v:acts.length?open:nd(),l:E?'measures not completed':'masuri nefinalizate',st:open?(late?'al':'wn'):'',sub:acts.length?(E?'of '+acts.length+' in the plan':'din '+acts.length+' in plan'):(E?'no measure in the plan':'nicio masura in plan'),
      open:open>0&&function(){return {t:E?open+' '+enPl(open,'measure','measures')+' not completed':roNum(open,'masuri nefinalizate','masura nefinalizata'),s:E?'the earliest deadline first':'cu termenul cel mai apropiat primele',
        h:cfRows(todo.map(function(x){var a=x.a,lt=focActionLate(a);return {go:go(x.f),id:x.f.id,a:a.deadline?fmtDate(a.deadline):(E?'no deadline':'fara termen'),b:a.action||'—',s:nm(x.f),c:a.responsible||'—',d:lt?(E?'overdue':'depasita'):a.status==='in_lucru'?(E?'in progress':'in lucru'):(E?'not started':'neinceputa'),st:lt?'al':''}}))}}},
    {v:d.share.n,l:E?'cases in outbreaks':'cazuri in focare',sub:(E?'of '+d.share.of+' HAI cases':'din '+roNum(d.share.of,'cazuri','caz')+' IAAM'),
      open:d.share.n>0&&function(){return {t:E?d.share.n+' HAI '+enPl(d.share.n,'case','cases')+' in outbreaks':roNum(d.share.n,'cazuri IAAM','caz IAAM')+' in focare',s:(E?'by outbreak; cases of ':'pe focare; cazurile din ')+y+(E?' only':''),h:cfBars(perF(),{w:W})}}}]});
}
// ═══ Pagina principala ═══
async function rFocare(el){
  const isEN=CFG.lang==='en';
  // v13.97 (G-54) - focarele si cazurile trec granita de an: un focar inceput pe 28.12 se vede si in
  // ianuarie (cat timp e deschis sau se inchide in anul curent), iar cazurile din anul vecin se pot
  // lega si intra in detectia lantului 28.12 → 05.01 → 10.01.
  const _y=A.year;
  const all=(await ga('outbreaks')).filter(function(f){
    if(f.year===_y)return true;
    var ds=String(f.date_start||''),de=String(f.date_stop||'');
    return !!ds&&ds<=_y+'-12-31'&&(de?de>=_y+'-01-01':f.status!=='inchis');
  });
  const iaamAll=(await ga('iaam')).filter(function(r){return Math.abs((+r.year||0)-_y)<=1});
  const caseById={};iaamAll.forEach(function(r){caseById[r.id]=r});

  // cazuri deja atribuite unui focar
  const assigned=new Set();
  all.forEach(function(f){(f.case_ids||[]).forEach(function(id){assigned.add(id)})});

  // ── KPI ──
  const active=all.filter(function(f){return f.status!=='inchis'});
  const share=focCaseShare(all,iaamAll,_y),casesInvolved=share.n;
  // 1.0 G3-e - cardul numara doar focarele active (un focar inchis nu mai e de urmarit), fara cazurile infirmate, in zile intregi
  // (focIncubationState); neutru, fara prag: pragul e al agentului, pe fiecare focar (detaliul).
  const lastCaseDays=(function(){
    var ds=active.map(function(f){var s=focIncubationState(f,caseById);return s?s.days:null}).filter(function(x){return x!==null});
    return ds.length?Math.min.apply(null,ds):null;
  })();
  // 1.2 (comparatia cu CPIAAM 14.27, grupul 4) - sub cifra, dintr-o privire, daca s-au atins doua perioade maxime de incubatie fara caz nou (regula
  // de inchidere, pe agentul fiecarui focar activ); fara perioada completata ramane indemnul de pana acum. Cardul ramane neutru.
  const incNote=(function(){
    var st=active.map(function(f){return focIncubationState(f,caseById)}).filter(function(x){return x&&x.reached!==null});
    if(!st.length)return null;
    var r=st.filter(function(x){return x.reached}).length,nInc=active.length-st.length;
    if(active.length===1)return isEN?'two incubation periods ('+st[0].threshold+' days): '+(r?'reached':'not reached'):'doua perioade de incubatie ('+roNum(st[0].threshold,'zile','zi')+'): '+(r?'atins':'neatins');
    return (isEN?'two incubation periods reached in '+r+' of '+active.length+' outbreaks':'doua perioade de incubatie atinse la '+r+' din '+roNum(active.length,'focare','focar'))+
      (nInc?(isEN?' ('+nInc+' without a period)':' ('+nInc+' fara perioada)'):'');
  })();

  _focRp={};
  // ── Alerta clustere nedeclarate ──
  // 0.20 (R2 §1.14; CPIAAM 14.12) - fara cazurile infirmate (iaamRateCases exclude DOAR classification==='infirmat'; un caz
  // inca neverificat, cu incadrarea goala, ramane in detectie)
  const clusters=focDetectClusters(iaamRateCases(iaamAll),assigned).filter(function(c){return (c.ids||[]).some(function(id){return caseById[id]&&caseById[id].year===A.year})});   // v13.97 (G-54) doar lanturile cu macar un caz in anul barei
  let h=all.length?_focStoryHTML({all:all,active:active,share:share,days:lastCaseDays,inc:incNote,clusters:clusters.length},caseById,isEN):'';
  if(clusters.length>0){
    // 1.0+ J4c (sistemul J) - pagina Focare pe clase (styles.css, „Focare (J4)”); asezarea ramane cea de azi
    h+='<div class="pn foc-clu"><div class="ph"><h3>'+ico('triangle-alert')+
      (isEN?'Possible undeclared outbreaks':'Posibile focare nedeclarate')+' ('+clusters.length+')</h3></div><div class="pb">'+
      (isEN?'<div class="ib inf foc-clu-ib"><span>A cluster of <strong>at least '+focMinCazuri()+' cases with the same organism, in the same ward</strong>, occurring less than '+FOC_WINDOW_DAYS+' days apart. Check it and declare the outbreak if the epidemiological link is confirmed.</span></div>':'<div class="ib inf foc-clu-ib"><span>Cumul de <strong>minim '+focMinCazuri()+' cazuri cu acelasi germen, in aceeasi sectie</strong>, aparute la mai putin de '+FOC_WINDOW_DAYS+' zile unul de altul. Verifica si declara focarul daca se confirma legatura epidemiologica.</span></div>');
    clusters.forEach(function(cl,i){
      h+='<div class="foc-clu-r">'+
        '<div class="foc-main"><strong>'+esc(cl.pathogen)+'</strong>'+(cl.mdr?' <span class="bdg bdg-r">'+esc(cl.mdr)+'</span>':'')+
          '<div class="foc-meta">'+esc(rSec(cl.section))+' · '+cl.ids.length+(isEN?' cases · ':' cazuri · ')+esc(fmtDate(cl.date_start))+' — '+esc(fmtDate(cl.date_stop))+'</div></div>'+
        '<button class="btn bp bsm" onclick="focFromCluster('+i+')">'+(isEN?'Declare outbreak':'Declara focar')+'</button>'+
      '</div>';
    });
    h+='</div></div>';
    window._focClusters=clusters;
  } else { window._focClusters=[]; }

  // ── Filtre + buton adaugare ──
  // J4g (hotararea userului, 03.12.2026): cautarea redeseneaza cu _renderKeepFocus, ca celelalte cautari (render() scotea campul din pagina la
  // fiecare litera, deci focusul se pierdea); campul are id-ul dupa care _renderKeepFocus il regaseste
  h+='<div class="ac-filters">'+
    '<div class="fg"><label>'+(isEN?'Search':'Cauta')+'</label><input value="'+esc(_focFilters.q)+(isEN?'" placeholder="name or organism" id="foc-search" oninput="_focFilters.q=this.value;_renderKeepFocus()"></div>':'" placeholder="denumire sau germen" id="foc-search" oninput="_focFilters.q=this.value;_renderKeepFocus()"></div>')+
    '<div class="fg"><label>Status</label><select onchange="_focFilters.status=this.value;render()"><option value="">'+(isEN?'All':'Toate')+'</option>'+
      FOC_STATUS.map(function(s){return '<option value="'+s.v+'"'+(_focFilters.status===s.v?' selected':'')+'>'+(isEN?s.en:s.n)+'</option>'}).join('')+'</select></div>'+
  '</div>';
  h+='<div class="act-row"><span class="act-sp"></span><button class="btn bp" onclick="editFocar()">+ '+(isEN?'Add outbreak':'Adauga focar')+'</button></div>';

  // ── Lista focare ──
  let list=all.slice();
  if(_focFilters.status)list=list.filter(function(f){return f.status===_focFilters.status});
  if(_focFilters.q){var q=_focFilters.q.toLowerCase();list=list.filter(function(f){return (f.name||'').toLowerCase().indexOf(q)>=0||(f.pathogen||'').toLowerCase().indexOf(q)>=0})}
  list.sort(function(a,b){return (b.date_start||'').localeCompare(a.date_start||'')});

  if(list.length===0){
    var _fes='<div class="es"><p>'+(all.length===0?(isEN?'No outbreaks recorded for':'Niciun focar inregistrat pentru')+' '+A.year+'.':(isEN?'No outbreak matches the filters.':'Niciun focar nu corespunde filtrelor.'))+'</p></div>';
    h+=all.length===0?esAct(_fes,{label:(isEN?'Add outbreak':'Adauga focar'),onclick:'editFocar()'},'focare'):_fes;   // 0.34 (54)
  } else {
    h+='<div class="pn"><div class="ph"><h3>'+(isEN?'Outbreak registry':'Registru focare')+'</h3></div><div class="pb foc-list" data-cf-list>';
    list.forEach(function(f){
      const st=focStatus(f.status);
      const cs=(f.case_ids||[]).map(function(id){return caseById[id]}).filter(Boolean);
      const open=_focOpen[f.id]===true;
      const acts=(f.actions||[]);
      const actDone=acts.filter(function(a){return a.status==='finalizat'}).length;
      h+='<div class="foc-item'+(open?' open':'')+'">'+
        '<div class="foc-h" onclick="_focToggle('+_jsArg(f.id)+')">'+
          '<span class="term-chev">'+ico('chevron-right','solo')+'</span>'+
          '<div class="foc-main">'+
            '<div class="term-name">'+esc(f.name||(isEN?'(untitled)':'(fara denumire)'))+'</div>'+
            '<div class="term-meta">'+
              esc(f.pathogen||'—')+(f.mdr?' · <span class="term-late-n">'+esc(f.mdr)+'</span>':'')+
              ' · '+((f.sections||[]).map(function(s){return esc(rSec(s))}).join(', ')||'—')+
              ' · '+(f.date_start?esc(fmtDate(f.date_start)):'—')+(f.date_stop?' — '+esc(fmtDate(f.date_stop)):(isEN?' — ongoing':' — in desfasurare'))+
            '</div>'+
          '</div>'+
          '<span class="bdg bdg-b">'+cs.length+(isEN?' cases</span>':' cazuri</span>')+
          (acts.length?'<span class="bdg '+(actDone===acts.length?'bdg-g':'bdg-a')+'">'+actDone+'/'+acts.length+(isEN?' measures</span>':' masuri</span>'):'')+
          '<span class="bdg '+st.cls+'">'+(isEN?st.en:st.n)+'</span>'+
          '<div onclick="event.stopPropagation()" class="term-acts">'+
            '<button class="btn bo bsm" onclick="genFocarWord('+_jsArg(f.id)+(isEN?')" title="Download report (Word)">'+ico('file-text','solo')+'</button>':')" title="Descarca raportul (Word)">'+ico('file-text','solo')+'</button>')+
            '<button class="btn bo bsm" onclick="editFocar('+_jsArg(f.id)+(isEN?')" title="Edit">&#9998;</button>':')" title="Editeaza">&#9998;</button>')+
            // 1.0+ J4c - stergerea focarului gri, rosie doar la hover si la focus (ca stergerea sablonului din Calendar, J4-0)
            '<button class="btn bo bsm term-del" onclick="delFocar('+_jsArg(f.id)+(isEN?')" title="Delete">'+ico('trash-2','solo')+'</button>':')" title="Sterge">'+ico('trash-2','solo')+'</button>')+
          '</div>'+
        '</div>';
      if(open)h+='<div class="foc-body">'+_focDetail(f,cs)+'</div>';
      h+='</div>';
    });
    h+='</div></div>';
  }
  el.innerHTML=h;
  focReplayMount(el);
}

// ═══ Detaliu focar: descriere + curba epidemica + cazuri + masuri ═══
// 1.0+ J4c - detaliul focarului pe clase (styles.css, „Focare (J4)”); inaltimea barelor curbei ramane pe element (e o data)
function _focDetail(f,cs){
  var isEN=CFG.lang==='en';
  let h='';
  if(f.description)h+='<div class="ib inf foc-clu-ib">'+esc(f.description)+'</div>';
  // 1.0 G3-e - starea fata de regula de inchidere, deasupra curbei; atins = ok (punctul + cuvantul), altfel neutru
  var _inc=focIncubationState(f,cs);
  if(_inc)h+='<div class="foc-inc"'+(_inc.reached?' title="'+(isEN?'reached':'atins')+'"':'')+'>'+(_inc.reached?icoDot('ok'):'')+esc(focIncubationText(_inc,isEN))+'</div>';
  // 1.3 - focarul derulat zi cu zi (foc_derulat.js); curba pe saptamani ramane pentru un focar prea lung
  h+=focReplayHTML(f,cs)||focCurveHTML(cs);
  // cazuri
  if(cs.length){
    h+='<div class="foc-tbl"><table class="dt foc-dt"><thead><tr>'+
      (function(s){return dpUseFo()?s:s.replace(/<th>(Record No\.|Nr\. FO)<\/th>/,'')})(isEN?'<th>Patient</th><th>Record No.</th><th>Ward</th><th>Date</th><th>Organism</th><th>Classification</th><th></th></tr></thead><tbody>':'<th>Pacient</th><th>Nr. FO</th><th>Sectia</th><th>Data</th><th>Germen</th><th>Clasificare</th><th></th></tr></thead><tbody>');   // 0.26 (3) - fara FO, fara coloana
    cs.sort(function(a,b){return (focCaseDate(a)||'').localeCompare(focCaseDate(b)||'')});
    cs.forEach(function(c){
      h+='<tr><td>'+esc(c.patient||('P-'+c.id))+'</td>'+(dpUseFo()?'<td>'+esc(c.fo_number||'—')+'</td>':'')+'<td>'+esc(rSec(c.section))+'</td>'+
        '<td>'+(focCaseDate(c)?esc(fmtDate(focCaseDate(c))):'—')+'</td>'+
        '<td>'+esc(focCaseGerms(c).join(', ')||'—')+'</td>'+
        '<td>'+esc(c.classification?classifLabel(c):(iaamTypeLabel(c)||'—'))+'</td>'+   // 1.4: cat nu e clasificarea finala, raspunsul de la pasul 3
        '<td class="act"><button onclick="editIAAM('+_jsArg(c.id)+(isEN?')" title="Open the case">&#9998;</button></td></tr>':')" title="Deschide cazul">&#9998;</button></td></tr>');
    });
    h+='</tbody></table></div>';
  } else {
    h+=(isEN?'<div class="foc-empty">No case assigned to this outbreak. Edit the outbreak to link cases.</div>':'<div class="foc-empty">Niciun caz atribuit acestui focar. Editeaza focarul pentru a lega cazuri.</div>');
  }
  // masuri
  const acts=f.actions||[];
  h+=(isEN?'<div class="foc-sec"><strong class="foc-sec-h">Action plan</strong>':'<div class="foc-sec"><strong class="foc-sec-h">Plan de masuri</strong>');
  if(acts.length===0){h+=(isEN?'<div class="foc-empty">No measure defined.</div>':'<div class="foc-empty">Nicio masura definita.</div>')}
  else{
    h+='<div class="foc-tbl"><table class="dt foc-dt"><thead><tr>'+
      (isEN?'<th>Measure</th><th class="foc-w150">Responsible</th><th class="foc-w110">Deadline</th><th class="foc-w130">Status</th></tr></thead><tbody>':'<th>Masura</th><th class="foc-w150">Responsabil</th><th class="foc-w110">Termen</th><th class="foc-w130">Status</th></tr></thead><tbody>');
    acts.forEach(function(a,i){
      const late=focActionLate(a);
      h+='<tr'+(late?' class="term-late"':'')+'><td>'+esc(a.action||'—')+'</td><td>'+esc(a.responsible||'—')+'</td>'+
        '<td>'+(a.deadline?esc(fmtDate(a.deadline)):'—')+(late?(isEN?' <span class="term-late-n">overdue</span>':' <span class="term-late-n">depasit</span>'):'')+'</td>'+
        '<td><select onchange="focSetActionStatus('+_jsArg(f.id)+','+i+',this.value)" class="term-st">'+
          ['neinceput','in_lucru','finalizat'].map(function(s){return '<option value="'+s+'"'+((a.status||'neinceput')===s?' selected':'')+'>'+(isEN?{neinceput:'Not started',in_lucru:'In progress',finalizat:'Completed'}:{neinceput:'Neinceput',in_lucru:'In lucru',finalizat:'Finalizat'})[s]+'</option>'}).join('')+
        '</select></td></tr>';
    });
    h+='</tbody></table></div>';
  }
  h+='</div>';
  if(f.conclusions)h+=(isEN?'<div class="foc-sec"><strong class="foc-sec-h">Conclusions</strong><div class="foc-concl">':'<div class="foc-sec"><strong class="foc-sec-h">Concluzii</strong><div class="foc-concl">')+esc(f.conclusions)+'</div></div>';
  return h;
}

// 1.3 - focarul derulat zi cu zi (foc_derulat.js): cel mult atatea zile in desen; zile inainte de primul debut; zile dupa ultimul eveniment
const FOC_RP_MAX=183,FOC_RP_PRE=14,FOC_RP_POST=7;
// ═══ Curba epidemica — histograma pe zile (fara Chart.js: div-uri, zero lifecycle de curatat) ═══
function focCurveHTML(cs){
  var isEN=CFG.lang==='en';
  const ds=cs.map(focCaseDate).filter(Boolean).sort();
  if(ds.length<1)return '';
  const t0=new Date(ds[0]+'T00:00:00').getTime(),t1=new Date(ds[ds.length-1]+'T00:00:00').getTime();
  const days=Math.max(1,Math.round((t1-t0)/86400000)+1);
  // grupare pe zi (sau pe saptamana daca intervalul e lung, ca sa rămână lizibil)
  const byWeek=days>42;
  const buckets={};
  ds.forEach(function(d){
    const t=new Date(d+'T00:00:00').getTime();
    const idx=byWeek?Math.floor((t-t0)/(7*86400000)):Math.round((t-t0)/86400000);
    buckets[idx]=(buckets[idx]||0)+1;
  });
  const n=byWeek?Math.floor((t1-t0)/(7*86400000))+1:days;
  const max=Math.max.apply(null,Object.keys(buckets).map(function(k){return buckets[k]}));
  let bars='';
  for(let i=0;i<n;i++){
    const v=buckets[i]||0;
    const dt=new Date(t0+i*(byWeek?7:1)*86400000);
    const lbl=byWeek?((isEN?'W':'S')+(i+1)):(dt.getDate()+'.'+(dt.getMonth()+1));
    bars+='<div class="foc-bar-wrap" title="'+lbl+': '+v+(isEN?' '+enPl(v,'case','cases')+'">':' caz(uri)">')+
      '<div class="foc-bar-val">'+(v||'')+'</div>'+
      '<div class="foc-bar" style="height:'+(v?Math.max(6,Math.round(v/max*54)):0)+'px"></div>'+
      '<div class="foc-bar-lbl">'+lbl+'</div></div>';
  }
  return (isEN?'<div class="foc-sec"><strong class="foc-sec-h">Epidemic curve</strong>':'<div class="foc-sec"><strong class="foc-sec-h">Curba epidemica</strong>')+
    '<span class="foc-curve-n">'+(isEN?(byWeek?'grouped by week':'cases per day'):(byWeek?'grupat pe saptamani':'cazuri pe zi'))+' · '+cs.length+(isEN?' cases</span>':' cazuri</span>')+
    '<div class="foc-curve">'+bars+'</div></div>';
}

// ═══ Actiuni ═══
function _focToggle(id){_focOpen[id]=!_focOpen[id];render()}

async function focSetActionStatus(fid,idx,st){
  const all=await ga('outbreaks');const f=all.find(function(x){return x.id===fid});if(!f)return;
  if(!Array.isArray(f.actions)||!f.actions[idx])return;
  f.actions[idx].status=st;await pt('outbreaks',f);render();
}

async function delFocar(id){
  if(!confirm(_M('Stergi acest focar? Cazurile IAAM legate NU se sterg.')))return;
  const u=[];await dl('outbreaks',id,u);logActivity(CFG.lang==='en'?'Deleted outbreak':'Sters focar');await delDone(u);
}

// Creare focar pre-completat dintr-un cluster detectat automat
function focFromCluster(i){
  const cl=(window._focClusters||[])[i];if(!cl)return;
  editFocar(null,{
    name:cl.pathogen+' — '+rSec(cl.section),
    pathogen:cl.pathogen,mdr:cl.mdr||'',
    sections:[cl.section],
    date_start:cl.date_start,date_stop:'',
    status:'suspiciune',
    case_ids:cl.ids.slice(),
    description:CFG.lang==='en'?'Outbreak detected automatically: '+cl.ids.length+' cases with the same organism in the same ward, within '+FOC_WINDOW_DAYS+' days.':'Focar detectat automat: '+cl.ids.length+' cazuri cu acelasi germen in aceeasi sectie, in interval de '+FOC_WINDOW_DAYS+' zile.'
  });
}

// ═══ Editor focar ═══
var _focDraft=null;
async function editFocar(id,preset){
  const isEN=CFG.lang==='en';
  const all=await ga('outbreaks');
  let f=id?all.find(function(x){return x.id===id}):null;if(f)_editRemember('outbreaks',f);   // v13.98
  _focDraft=f?JSON.parse(JSON.stringify(f)):Object.assign({year:A.year,name:'',pathogen:'',mdr:'',sections:[],
    date_start:todayISO(),date_stop:'',status:'suspiciune',case_ids:[],description:'',actions:[],conclusions:''},preset||{});
  if(!Array.isArray(_focDraft.sections))_focDraft.sections=[];
  if(!Array.isArray(_focDraft.case_ids))_focDraft.case_ids=[];
  if(!Array.isArray(_focDraft.actions))_focDraft.actions=[];

  const iaamAll=(await ga('iaam')).filter(function(r){return Math.abs((+r.year||0)-A.year)<=1});   // v13.97 (G-54) si anii vecini
  window._focIaamCache=iaamAll;

  openM(id?(isEN?'Edit outbreak':'Editare focar'):(isEN?'New outbreak':'Focar nou'),
    (isEN?'<div class="fg"><label>Outbreak name *</label><input id="f-foc-name" value="':'<div class="fg"><label>Denumire focar *</label><input id="f-foc-name" value="')+esc(_focDraft.name)+(isEN?'" placeholder="e.g. Clostridioides difficile — General Surgery"></div>':'" placeholder="ex: Clostridioides difficile — Chirurgie Generala"></div>')+
    (isEN?'<div class="fr3"><div class="fg"><label>Organism / agent</label><input id="f-foc-path" value="':'<div class="fr3"><div class="fg"><label>Germen / agent</label><input id="f-foc-path" value="')+esc(_focDraft.pathogen)+(isEN?'" placeholder="e.g. Klebsiella pneumoniae"></div>':'" placeholder="ex: Klebsiella pneumoniae"></div>')+
    (isEN?'<div class="fg"><label>Resistance profile</label><select id="f-foc-mdr"><option value="">—</option>':'<div class="fg"><label>Profil rezistenta</label><select id="f-foc-mdr"><option value="">—</option>')+
      MDR_OPTS.filter(function(m){return m!=='Nu'}).map(function(m){return '<option value="'+m+'"'+(_focDraft.mdr===m?' selected':'')+'>'+m+'</option>'}).join('')+'</select></div>'+
    '<div class="fg"><label>Status</label><select id="f-foc-status">'+
      FOC_STATUS.map(function(s){return '<option value="'+s.v+'"'+(_focDraft.status===s.v?' selected':'')+'>'+(isEN?s.en:s.n)+'</option>'}).join('')+'</select></div></div>'+
    // 1.0 G3-e - perioada maxima de incubatie a agentului (regula de inchidere: doua perioade fara caz nou)
    (isEN?'<div class="fg"><label>Maximum incubation period of the agent (days)</label>':'<div class="fg"><label>Perioada maxima de incubatie a agentului (zile)</label>')+
      '<input type="number" id="f-foc-inc" min="1" max="365" step="1" class="focd-w120" value="'+(_focDraft.incubation_max_days!=null?esc(String(_focDraft.incubation_max_days)):'')+'">'+
      (isEN?'<small class="focd-ctxtL-fs11-dblock-mt2">In days, rounded up. Leave empty if the agent has no defined incubation period (for example CPE colonisation).</small></div>'
           :'<small class="focd-ctxtL-fs11-dblock-mt2">In zile, rotunjit in sus. Lasa gol daca agentul nu are o perioada de incubatie definita (de exemplu colonizarile cu CPE).</small></div>')+
    (isEN?'<div class="fr"><div class="fg"><label>Outbreak start date</label><input type="date" id="f-foc-start" value="':'<div class="fr"><div class="fg"><label>Data debut focar</label><input type="date" id="f-foc-start" value="')+esc(_focDraft.date_start||'')+'"></div>'+
    (isEN?'<div class="fg"><label>Closure date</label><input type="date" id="f-foc-stop" value="':'<div class="fg"><label>Data inchidere</label><input type="date" id="f-foc-stop" value="')+esc(_focDraft.date_stop||'')+'">'+
      (isEN?'<small class="focd-ctxtL-fs11-dblock-mt2">Leave empty if the outbreak is ongoing</small></div></div>':'<small class="focd-ctxtL-fs11-dblock-mt2">Lasa gol daca focarul e in desfasurare</small></div></div>')+
    (isEN?'<div class="fg"><label>Wards involved</label><div id="f-foc-secs" class="focd-dflex-fwwrap-g8-xh120-overauto-bd1">':'<div class="fg"><label>Sectii implicate</label><div id="f-foc-secs" class="focd-dflex-fwwrap-g8-xh120-overauto-bd1">')+
      (CFG.sections||[]).map(function(s){return '<label class="focd-dflex-aicenter-g5-fs11-curpointer-w"><input type="checkbox" value="'+esc(s.id)+'"'+(_focDraft.sections.indexOf(s.id)>=0?' checked':'')+' onchange="_focToggleSec('+_jsArg(s.id)+',this.checked)"> '+esc(_secDisplayName?_secDisplayName(s):s.name)+'</label>'}).join('')+
    '</div></div>'+
    (isEN?'<div class="fg"><label>Linked HAI cases <span class="focd-fs11-ctxtL">(':'<div class="fg"><label>Cazuri IAAM legate <span class="focd-fs11-ctxtL">(')+_focDraft.case_ids.length+(isEN?' selected)</span></label>':' selectate)</span></label>')+
      '<div id="f-foc-cases" class="focd-xh160-overauto-bd1_solid_varbrd-r6">'+_focCaseChecks(iaamAll)+'</div></div>'+
    (isEN?'<div class="fg"><label>Description / context</label><textarea id="f-foc-desc" rows="2">':'<div class="fg"><label>Descriere / context</label><textarea id="f-foc-desc" rows="2">')+esc(_focDraft.description)+'</textarea></div>'+
    (isEN?'<div class="fg"><label>Action plan</label><div id="f-foc-acts">':'<div class="fg"><label>Plan de masuri</label><div id="f-foc-acts">')+_focActRows()+'</div>'+
      (isEN?'<button class="btn bo bsm focd-mt6" onclick="focAddAction()">+ Add measure</button></div>':'<button class="btn bo bsm focd-mt6" onclick="focAddAction()">+ Adauga masura</button></div>')+
    (isEN?'<div class="fg"><label>Conclusions</label><textarea id="f-foc-concl" rows="2">':'<div class="fg"><label>Concluzii</label><textarea id="f-foc-concl" rows="2">')+esc(_focDraft.conclusions)+'</textarea></div>',
    (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button><button class="btn bp" onclick="saveFocar(':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button><button class="btn bp" onclick="saveFocar(')+_jsArg(id||null)+(isEN?')">Save</button>':')">Salveaza</button>'));
  setTimeout(function(){addDatePreview('f-foc-start');addDatePreview('f-foc-stop');attachDirtyTracking()},50);
}
function _focCaseChecks(iaamAll){
  var isEN=CFG.lang==='en';
  if(!iaamAll.length)return (isEN?'<div class="focd-fs11-ctxtL">No HAI case in ':'<div class="focd-fs11-ctxtL">Niciun caz IAAM in ')+A.year+'.</div>';
  return iaamAll.slice().sort(function(a,b){return (focCaseDate(b)||'').localeCompare(focCaseDate(a)||'')}).map(function(c){
    const g=focCaseGerms(c).join(', ');
    return '<label class="focd-dflex-aicenter-g6-fs11-curpointer-p">'+
      '<input type="checkbox" value="'+esc(c.id)+'"'+(_focDraft.case_ids.indexOf(c.id)>=0?' checked':'')+' onchange="_focToggleCase('+_jsArg(c.id)+',this.checked)"> '+
      '<span>'+esc(c.patient||('P-'+c.id))+(c.fo_number&&dpUseFo()?(isEN?' (record ':' (FO ')+esc(c.fo_number)+')':'')+' · '+esc(rSec(c.section))+' · '+(focCaseDate(c)?esc(fmtDate(focCaseDate(c))):'—')+(g?' · '+esc(g):'')+'</span></label>';
  }).join('');
}
function _focToggleSec(id,on){
  if(on){if(_focDraft.sections.indexOf(id)<0)_focDraft.sections.push(id)}
  else _focDraft.sections=_focDraft.sections.filter(function(x){return x!==id});
  markFormDirty();
}
function _focToggleCase(id,on){
  if(on){if(_focDraft.case_ids.indexOf(id)<0)_focDraft.case_ids.push(id)}
  else _focDraft.case_ids=_focDraft.case_ids.filter(function(x){return x!==id});
  markFormDirty();
}
function _focActRows(){
  var isEN=CFG.lang==='en';
  if(!_focDraft.actions.length)return (isEN?'<div class="focd-ctxtL-fs11">No measure added.</div>':'<div class="focd-ctxtL-fs11">Nicio masura adaugata.</div>');
  return _focDraft.actions.map(function(a,i){
    return '<div class="foc-act-row">'+
      '<input class="fa-act" value="'+esc(a.action||'')+(isEN?'" placeholder="Control measure" oninput="_focDraft.actions[':'" placeholder="Masura de control" oninput="_focDraft.actions[')+i+'].action=this.value">'+
      '<input class="fa-resp" value="'+esc(a.responsible||'')+(isEN?'" placeholder="Responsible" oninput="_focDraft.actions[':'" placeholder="Responsabil" oninput="_focDraft.actions[')+i+'].responsible=this.value">'+
      '<input type="date" class="fa-dl" value="'+esc(a.deadline||'')+(isEN?'" title="Deadline" oninput="_focDraft.actions[':'" title="Termen" oninput="_focDraft.actions[')+i+'].deadline=this.value">'+
      '<button class="contact-del" onclick="focRemoveAction('+i+')">&times;</button></div>';
  }).join('');
}
function focAddAction(){
  _focDraft.actions.push({action:'',responsible:'',deadline:'',status:'neinceput'});markFormDirty();
  const el=document.getElementById('f-foc-acts');if(el)el.innerHTML=_focActRows();
}
function focRemoveAction(i){
  _focDraft.actions.splice(i,1);markFormDirty();
  const el=document.getElementById('f-foc-acts');if(el)el.innerHTML=_focActRows();
}
async function saveFocar(id){
  const v=function(s){const e=document.getElementById(s);return e?e.value:''};
  const rec=Object.assign({},_focDraft,{
    // v13.62 - anul focarului urmeaza data lui de debut, nu anul selectat in bara de sus.
    year:yearOfDate(v('f-foc-start')),
    name:v('f-foc-name').trim(),pathogen:v('f-foc-path').trim(),mdr:v('f-foc-mdr'),
    status:v('f-foc-status'),date_start:v('f-foc-start'),date_stop:v('f-foc-stop'),
    description:v('f-foc-desc').trim(),conclusions:v('f-foc-concl').trim()
  });
  // 1.0 G3-e - perioada de incubatie: intreg 1–365 sau gol (null); citita inainte de primul await
  var _incRaw=String(v('f-foc-inc')).trim();
  if(_incRaw===''){rec.incubation_max_days=null}
  else{var _incN=Number(_incRaw);if(!(Number.isInteger(_incN)&&_incN>=1&&_incN<=365)){alert(_M('Perioada maxima de incubatie se scrie in zile intregi, de la 1 la 365 (rotunjit in sus), sau se lasa goala.'));return}rec.incubation_max_days=_incN}
  if(!rec.name){alert(_M('Completeaza denumirea focarului.'));return}
  if(rec.date_start&&rec.date_stop&&rec.date_start>rec.date_stop){alert(_M('Data de debut este dupa data de inchidere.'));return}
  rec.actions=(rec.actions||[]).filter(function(a){return a&&((a.action||'').trim()||(a.responsible||'').trim()||a.deadline)});
  if(id)rec.id=id;
  if(id&&!(await _editCheckConflict('outbreaks',id)))return;   // v13.98
  await pt('outbreaks',rec);
  logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' outbreak — '+rec.name:(id?'Editat':'Adaugat')+' focar — '+rec.name);toastSaved();
  closeM();render();
}

// ═══ Raport Word focar ═══
async function genFocarWord(id){
  var isEN=CFG.lang==='en';
  const f=(await ga('outbreaks')).find(function(x){return x.id===id});if(!f){alert(_M('Focar negasit.'));return}
  const iaamAll=await ga('iaam');
  const cs=(f.case_ids||[]).map(function(cid){return iaamAll.find(function(r){return r.id===cid})}).filter(Boolean);
  cs.sort(function(a,b){return (focCaseDate(a)||'').localeCompare(focCaseDate(b)||'')});
  const W1=[3600,5426];
  const kv=function(k,val){return wTblRow([{text:k,bold:true},{text:(val===0?'0':(val||'—'))}],W1)};
  const T1=function(rows){return new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W1,rows:rows})};
  const dsh=function(x){const s=(x==null?'':String(x)).trim();return s||'—'};
  const st=focStatus(f.status);
  const ch=[];
  ch.push(wP([wTR(CFG.cpiaam_name,{bold:true,size:22,color:WC.navy})],{align:AlignmentType.CENTER}),wSp(40));
  ch.push(wP([wTR(isEN?'OUTBREAK REPORT':'RAPORT DE FOCAR',{bold:true,size:28,color:WC.navy})],{align:AlignmentType.CENTER}));
  ch.push(wP([wTR(dsh(f.name),{bold:true,size:22,color:WC.navy})],{align:AlignmentType.CENTER}),wSp(60));
  ch.push(T1([
    kv(isEN?'Organism / agent':'Germen / agent',dsh(f.pathogen)),kv(isEN?'Resistance profile':'Profil rezistenta',dsh(f.mdr)),
    kv(isEN?'Wards involved':'Sectii implicate',(f.sections||[]).map(function(s){return rSec(s)}).join(', ')||'—'),
    kv(isEN?'Start date':'Data debut',f.date_start?fmtDate(f.date_start):'—'),
    kv(isEN?'Closure date':'Data inchidere',f.date_stop?fmtDate(f.date_stop):(isEN?'Outbreak ongoing':'Focar in desfasurare')),
    kv(isEN?'Duration':'Durata',(f.date_start&&f.date_stop)?(calcDays(f.date_start,f.date_stop)+(isEN?' days':' zile')):'—'),
    kv('Status',isEN?st.en:st.n),kv(isEN?'Number of cases':'Numar cazuri',cs.length),
    kv(isEN?'Maximum incubation period':'Perioada maxima de incubatie',f.incubation_max_days?(f.incubation_max_days+(isEN?(f.incubation_max_days===1?' day':' days'):(f.incubation_max_days===1?' zi':' zile'))):'—')   // 1.0 G3-e
  ]),wSp(80));
  var _incW=focIncubationState(f,cs);if(_incW)ch.push(wP(focIncubationText(_incW,isEN),{size:20}),wSp(60));   // 1.0 G3-e: aceeasi fraza ca in detaliu, fara culoare
  ch.push(wH1(isEN?'I. CONTEXT AND DESCRIPTION':'I. CONTEXT SI DESCRIERE'),wSp(40),wP(dsh(f.description),{size:20}),wSp(80));
  ch.push(wH1(isEN?'II. CASES INCLUDED':'II. CAZURI INCLUSE'),wSp(40));
  if(!cs.length){ch.push(wP(isEN?'No case assigned.':'Niciun caz atribuit.',{size:20}))}
  else{
    const WC3=dpFoWidths([1500,1100,2000,1300,2126,1000],1);   // 0.26 (3) - fara FO, fara coloana
    ch.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WC3,rows:[
      wTblHead(dpFoCols(isEN?['Patient','Record No.','Ward','Date','Organism','MDR']:['Pacient','Nr. FO','Sectia','Data','Germen','MDR'],1),WC3),
      ...cs.map(function(c,i){return wTblRow(dpFoCols([dsh(c.patient||('P-'+c.id)),dsh(c.fo_number),dsh(rSec(c.section)),
        focCaseDate(c)?fmtDate(focCaseDate(c)):'—',dsh(focCaseGerms(c).join(', ')),
        (c.germeni||[]).some(function(g){return g.mdr&&g.mdr!=='Nu'})?(isEN?'YES':'DA'):(isEN?'NO':'NU')],1),WC3,i%2===1)})]}));
  }
  ch.push(wSp(80));
  // curba epidemica ca tabel (text) — Word nu primeste HTML
  ch.push(wH1(isEN?'III. TIME DISTRIBUTION OF CASES':'III. DISTRIBUTIA TEMPORALA A CAZURILOR'),wSp(40));
  (function(){
    const byDate={};cs.forEach(function(c){const d=focCaseDate(c);if(d)byDate[d]=(byDate[d]||0)+1});
    const keys=Object.keys(byDate).sort();
    if(!keys.length){ch.push(wP('—',{size:20}));return}
    const WD=[4513,4513];
    ch.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WD,rows:[
      wTblHead(isEN?['Date','New cases']:['Data','Cazuri noi'],WD),
      ...keys.map(function(k,i){return wTblRow([fmtDate(k),String(byDate[k])],WD,i%2===1)})]}));
  })();
  ch.push(wSp(80));
  ch.push(wH1(isEN?'IV. ACTION PLAN':'IV. PLAN DE MASURI'),wSp(40));
  (function(){
    const acts=(f.actions||[]);
    if(!acts.length){ch.push(wP('—',{size:20}));return}
    const WA=[3900,1900,1300,1926];
    const lbl=isEN?{neinceput:'Not started',in_lucru:'In progress',finalizat:'Completed'}:{neinceput:'Neinceput',in_lucru:'In lucru',finalizat:'Finalizat'};
    ch.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WA,rows:[
      wTblHead(isEN?['Measure','Responsible','Deadline','Status']:['Masura','Responsabil','Termen','Status'],WA),
      ...acts.map(function(a,i){const late=focActionLate(a);
        return wTblRow([dsh(a.action),dsh(a.responsible),a.deadline?fmtDate(a.deadline):'—',lbl[a.status||'neinceput']],WA,i%2===1,late)})]}));
  })();
  ch.push(wSp(80));
  ch.push(wH1(isEN?'V. CONCLUSIONS AND RECOMMENDATIONS':'V. CONCLUZII SI RECOMANDARI'),wSp(40),wP(dsh(f.conclusions),{size:20}),wSp(80));
  ch.push(...wSigBlock());
  await saveDocx(makeDoc(ch,isEN?'Outbreak Report':'Raport Focar',isEN?'Outbreak_Report':'Raport_Focar'),(isEN?'Outbreak_Report_':'Raport_Focar_')+(f.name||(isEN?'outbreak':'focar')).replace(/[^a-zA-Z0-9]/g,'_').slice(0,40)+'_'+A.year+'.docx');
  logActivity(isEN?'Generated outbreak report — '+f.name:'Generat raport focar — '+f.name);
}
