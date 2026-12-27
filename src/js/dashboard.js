// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Dashboard
// ═════════════════════════════════════════════════════════════

// DASHBOARD
// ═══════════════════════════════════════════════════════════════
async function rDash(el){
  const y=A.year;
  const docs=await ga('documents'),dls=await ga('deadlines');
  // 1.0 G2-b (K2) - datele se citesc cu parseDate (helpers.js), ca peste tot: o data imposibila sau necitita = null.
  const _today0=new Date();_today0.setHours(0,0,0,0);
  const isEN=CFG.lang==='en';
  // Urgent items: expired docs + overdue deadlines
  // v13.12 - parseDate robust (records vechi cu format ISO complet, RO, timestamp ms ar fi pierdut altfel)
  const urgentItems=[];
  docs.forEach(d=>{if(!d.date_expiry)return;var dt=parseDate(d.date_expiry);if(dt&&dt<_today0)urgentItems.push({icon:icoDot('alarm'),text:d.name,link:'documente',kind:'doc',_keys:[ALM_KEY.doc(d)]})});
  dls.forEach(d=>{if(!d.due_date)return;if(d.status==='trimis'||d.status==='finalizat')return;var dt=parseDate(d.due_date);if(dt&&dt<_today0)urgentItems.push({icon:icoDot('alarm'),text:d.name,link:'termene',_dlId:d.id,_parent:d._parentName||'',_due:d.due_date,kind:'dl',_keys:[ALM_KEY.dl(d)]})});
  // v12.83: alerte expirare avize biocide (expirat sau expira in urmatoarele 30 zile)
  // 1.0 G5 (3a): numele produsului fara esc() aici — caseta scrie tot randul prin esc(u.text); dublat, „A & B” iesea „A &amp; B”
  // 1.0+ J2a - starea avizului din bioAvizState (biocide.js), aceeasi ca pe pagina Biocide si in clopotel; aici rezultatul nu se schimba
  // (pana acum: parseDate, < azi = expirat, < azi + 31 de zile = expira curand, adica exact 0..30 de zile)
  (CFG.biocide_products||[]).forEach(function(p){
    var latest=bioAvizLatest(p.avize);
    if(!latest||!latest.date_expiry)return;
    var st=bioAvizState(latest.date_expiry);if(!st)return;
    if(st==='expired')urgentItems.push({icon:icoDot('alarm'),text:(p.name||'')+' ('+fmtDate(latest.date_expiry)+')',link:'biocide',kind:'bioExp',_keys:[ALM_KEY.bio(p,latest)]});
    else if(st==='soon')urgentItems.push({icon:icoDot('warn'),text:(p.name||'')+' ('+fmtDate(latest.date_expiry)+')',link:'biocide',kind:'bioSoon',_keys:[ALM_KEY.bio(p,latest)]});
  });

  let h='<div class="print-header"></div>';
  // 0.34 (55) - „Primii pasi” inlocuieste panoul A2-07 („Cum incepi”, care aparea doar fara sectii, deci nu dupa wizard): patru
  // pasi cu starea fiecaruia, plus sectiile cand lipsesc. Dispare cand sunt toti facuti sau la „Ascunde” (CFG.dash_start_hidden,
  // alegerea calculatorului). Pe demo toti sunt facuti, deci panoul nu apare in capturi.
  if(!CFG.dash_start_hidden){const _st=await dashStartState(y);if(!dashStartDone(_st))h+=dashStartHTML(_st,isEN)}
  if(dashThemeHintOn())h+=dashThemeHintHTML(isEN);   // 1.2 (PLAN_TEME): anuntul despre temele de culori, pana la „Am inteles”
  // v13.14 - CONFIG BAR redesign: buton cu icon gear + badge count + panou cu toggle switches grupate pe categorii cu mini-icon
  const _dw=CFG.dash_widgets||{};
  // Dashboard 14.12.2026 (cererea userului): „Personalizeaza” arata doar sectiunile vederii deschise (dashWidgetGroups). Cheile si valorile
  // salvate raman aceleasi (CFG.dash_widgets); cheia atpKpi a iesit odata cu randurile ATP / proteine / UV din panou.
  const _dwGroups=dashWidgetGroups(dashView(),isEN);
  const _totalWidgets=_dwGroups.reduce((s,g)=>s+g.items.length,0);
  const _activeWidgets=_dwGroups.reduce((s,g)=>s+g.items.filter(([k])=>_dw[k]!==false).length,0);
  // 15.12.2026: fara nimic de ascuns (vederea „Pe sectie”) butonul nu apare; bara pastreaza comutatorul vederilor
  h+='<div class="dash-cfg-bar">'+(!_totalWidgets?'':'<button id="dash-cfg-btn" class="dash-cfg-btn-pretty" onclick="toggleDashCfg()" title="'+(isEN?'Configure sections':'Configureaza sectiuni')+'">'+
    '<span class="dash-cfg-icon">'+ico('settings','solo')+'</span>'+
    '<span class="dash-cfg-text">'+(isEN?'Customise dashboard':'Personalizeaza dashboard')+'</span>'+
    '<span class="dash-cfg-count" id="dash-cfg-count">'+_activeWidgets+'/'+_totalWidgets+'</span>'+
    '<span class="dash-cfg-caret">&#9660;</span>'+
  '</button>')+
  // 0.34 (50) - comutatorul vederilor; handlerul se numeste dashOrder (captura apasa orice onclick cu „tab” / „view”)
  '<span class="dash-view-sw">'+tabBar([{id:'azi',label:isEN?'Today':'Astazi',onclick:"dashOrder('azi')"},{id:'situatia',label:isEN?'Overview':'Situatia',onclick:"dashOrder('situatia')"},{id:'sectie',label:isEN?'By ward':'Pe sectie',onclick:"dashOrder('sectie')"}],dashView(),'pill','tb-inline')+'</span>'+
  // 1.4: anul din bara de sus pe tot ecranul, de aratat in sedinta (an_scurt.js)
  (dashView()==='situatia'?'<button id="ys-open" class="btn bo" onclick="anScurtOpen()">'+ico('play')+(isEN?'The year in brief':'Anul pe scurt')+'</button>':'')+
  '</div>';
  h+='<div id="dash-cfg-panel" class="dash-cfg-panel">';
  _dwGroups.forEach(g=>{
    h+='<div class="dash-cfg-group"><div class="dash-cfg-group-title">'+g.title+'</div><div class="dash-cfg-group-items">';
    g.items.forEach(([k,ic,lbl])=>{
      var on=_dw[k]!==false;
      h+='<div class="dash-cfg-toggle'+(on?' on':'')+'" data-dwkey="'+k+'" onclick="toggleWidget(\''+k+'\')" role="switch" aria-checked="'+on+'" tabindex="0">'+
        '<span class="dcti">'+ic+'</span>'+
        '<span class="dctl">'+lbl+'</span>'+
        '<span class="dcts" aria-hidden="true"></span>'+
      '</div>';
    });
    h+='</div></div>';
  });
  h+='</div>';
  // 0.34 (50) - sectiunile se taie pe nume si se asaza dupa vedere (dashOrder): _pre = antetul comun (Primii pasi, bara)
  const _pre=h,S={};let _m=h.length;const _cut=k=>{S[k]=h.slice(_m);_m=h.length};
  // 1. QUICK ACTIONS — eliminat in v13.13 (redundant cu sidebar; "Genereaza Raport" doar naviga, "Proba Autocontrol" mergea doar la microbio si confuza userul cu privire la ATP/UV)
  // 2. CALENDAR & EVENIMENTE — moved up
  h+='<div class="dash-section'+(_dw.miniCal===false?' hidden':'')+'" data-dw="miniCal"><div id="dash-mini-cal"></div></div>';
  _cut('miniCal');
  // 3. URGENT BANNER (if any expired/overdue)
  // 1.0 G5-d: instantele depasite ale aceluiasi sablon se aduna intr-un rand (dashAlarmRows)
  const urgentRows=dashAlarmRows(urgentItems,isEN);
  // 1.3 (dash_azi.js): alertele pe grupuri (dashAttentionGroups), pliate; titlul grupului spune felul, deci randul are doar numele
  // 8. Activity feed
  const actLog=getActivityLog();
  h+='<div class="dash-section'+(_dw.activity===false?' hidden':'')+'" data-dw="activity">';
  if(actLog.length>0){
    h+='<div class="dash-activity"><strong>'+(isEN?'Recent Activity':'Activitate Recenta')+'</strong>';
    actLog.slice(0,5).forEach(a=>{
      const t=new Date(a.time);const tStr=String(t.getDate()).padStart(2,'0')+'.'+String(t.getMonth()+1).padStart(2,'0')+' '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
      h+='<div class="act-item"><span class="act-time">'+tStr+'</span><span class="act-text">'+esc(a.text)+'</span></div>';
    });
    h+='</div>';
  }
  h+='</div>';
  _cut('activity');
  // 1.3 - „Situatia” = povestea, doua grafice si tabelul indicatorilor (dash_situatia.js); datele se citesc doar in vederea deschisa
  if(dashView()==='situatia')S.sit=await dashSitHTML(y,isEN);
  let _az=null;if(dashView()==='azi'){_az=azSections(await dashTodoRows(y,isEN),urgentRows,y,isEN,new Date(),_dw);S.azHero=_az.azHero;S.alerts=_az.alerts;S.todo=_az.todo;S.absent=await abSection(isEN,new Date(),_dw)}   // absent: dash_absent.js
  if(dashView()==='sectie')S.sectie=await dashSecHTML(y,isEN);
  h=_pre+dashSectionOrder(dashView()).map(k=>S[k]||'').join('');
  el.innerHTML=h;
  if(_az)azAfter(el,_az.was);
  dashPanelRefresh();
  // Build charts if visible
  if(dashView()==='situatia'&&_dw.charts!==false)initDashCharts();
  // Build notifications
  buildNotifications();
  // Mini-calendar
  if(_dw.miniCal!==false){const mc=document.getElementById('dash-mini-cal');if(mc)renderDashCalendar().then(html=>{mc.innerHTML=html})}
}
// 1.0 G5-d (planul §11, punctul 4) - alarmele: instantele depasite ale aceluiasi sablon (`_parent` = `_parentName`, cel putin doua)
// devin un singur rand „<sablon> — N depasite (cel mai vechi: ZZ.LL.AAAA)”, pus in locul primei instante, cu legatura spre cea mai veche
// (Termene deschide grupul sablonului si o evidentiaza). Un termen fara sablon, o singura instanta, documentele si avizele raman randuri proprii.
// Clopotelul grupeaza la fel (almGroup, alarms.js) si numara randurile: un sablon cu N termene depasite conteaza o data. Pura: elementele {text, link, _dlId, _parent, _due, …}.
function dashAlarmRows(items,isEN){
  var by={};(items||[]).forEach(function(u){if(u&&u._parent)(by[u._parent]=by[u._parent]||[]).push(u)});
  var done={},out=[];
  (items||[]).forEach(function(u){
    var g=u&&u._parent?by[u._parent]:null;
    if(!g||g.length<2){out.push(u);return}
    if(done[u._parent])return;done[u._parent]=true;
    var old=g.slice().sort(function(a,b){return String(a._due||'')<String(b._due||'')?-1:String(a._due||'')>String(b._due||'')?1:0})[0];
    out.push({icon:u.icon,link:u.link,urgent:u.urgent,kind:u.kind,_dlId:old._dlId,_parent:u._parent,_group:g.length,_keys:g.flatMap(function(x){return x._keys||[]}),
      text:u._parent+' — '+g.length+(isEN?' overdue (oldest: ':' depasite (cel mai vechi: ')+fmtDate(old._due)+')'});
  });
  return out;
}
// 1.0+ J3 (W3) - grupurile casetei „Necesita atentie”, in ordinea fixa a sistemului J: termene depasite, documente expirate, avize de biocid
// expirate (alarma), avize care expira in CAL_EVT_EXP_SOON zile (avertisment). n = cate elemente are grupul (un rand de sablon cu N
// aparitii depasite numara N, ca textul lui); un grup gol nu apare. Un rand fara kind (cititor vechi) intra la termene daca are _dlId,
// altfel la documente.
function dashAttentionGroups(rows,isEN){
  var D=[['dl','al',isEN?'Overdue deadlines':'Termene depasite'],['doc','al',isEN?'Expired documents':'Documente expirate'],
    ['bioExp','al',isEN?'Expired biocide approvals':'Avize de biocid expirate'],
    ['bioSoon','av',isEN?'Biocide approvals expiring within '+CAL_EVT_EXP_SOON+' days':'Avize de biocid care expira in '+CAL_EVT_EXP_SOON+' de zile']];
  return D.map(function(d){
    var r=(rows||[]).filter(function(u){return (u.kind||(u._dlId!=null?'dl':'doc'))===d[0]});
    return {k:d[0],cls:d[1],label:d[2],rows:r,n:r.reduce(function(a,u){return a+(u._group||1)},0)};
  }).filter(function(g){return g.rows.length>0});
}
// titlul casetei: alarmele si avertismentele, separat; un numar zero nu se scrie
function dashAttentionCount(nAl,nAv,isEN){
  var p=[];
  if(nAl)p.push(isEN?nAl+(nAl===1?' alarm':' alarms'):roNum(nAl,'alarme','alarma'));
  if(nAv)p.push(isEN?nAv+(nAv===1?' warning':' warnings'):roNum(nAv,'avertismente','avertisment'));
  return p.length?' · '+p.join(' · '):'';
}
// 0.32 (41, decizia D8 a userului, 11.10.2026) - media si limitele de control se calculeaza pe lunile INCHEIATE (nComplete,
// din monthsComplete), cu zerourile lor: o luna fara nicio infectie e o masuratoare (0), nu o lipsa. Luna in curs nu intra (e
// partiala), ca si lunile care n-au venit. Inainte se filtra v>0: lunile cu 0 cazuri ieseau din calcul, deci media si limita
// ieseau mai mari, iar luna in curs intra cu ce avea pana atunci. Fara nComplete: toate valorile non-null (anii incheiati).
function calcSPC(data,nComplete){
  const vals=(data||[]).slice(0,nComplete==null?(data||[]).length:nComplete).filter(v=>v!=null&&!isNaN(+v)).map(Number);if(vals.length<3)return null;
  const mean=vals.reduce((s,v)=>s+v,0)/vals.length;
  const mr=[];for(let i=1;i<vals.length;i++)mr.push(Math.abs(vals[i]-vals[i-1]));
  const mrBar=mr.length>0?mr.reduce((s,v)=>s+v,0)/mr.length:0;
  const ucl=mean+2.66*mrBar;const lcl=Math.max(0,mean-2.66*mrBar);
  // v13.50 - cand variatia dintre luni e zero (ex: toate lunile cu cazuri au exact 1 caz), mrBar=0
  // si UCL=LCL=media → limitele de control nu au sens statistic. Le marcam degenerate ca sa nu fie desenate
  // (inainte toate 3 liniile cadeau pe aceeasi valoare si etichetele se suprapuneau ilizibil).
  return{mean:Math.round(mean*100)/100,ucl:Math.round(ucl*100)/100,lcl:Math.round(lcl*100)/100,
    degenerate:!(mrBar>0),n:vals.length};
}
// legenda graficului IAAM pe luni: media si limitele de control, cu cifrele lor (1.3)
function dashSpcLegend(spc,isEN){
  if(!spc)return '';
  const m='<span class="dshl-cinfo-b600">— — —</span> '+(isEN?'Mean':'Medie')+' '+fnd(spc.mean,2);
  if(spc.degenerate)return m+(isEN?' (no variation — control limits N/A)':' (variatie zero — limite inaplicabile)');
  return m+' · <span class="dshl-calarm-b600">· · · · ·</span> '+(isEN?'Upper control limit':'Limita superioara de control')+' '+fnd(spc.ucl,2)+(spc.lcl>0?' · '+(isEN?'Lower limit':'Limita inf.')+' '+fnd(spc.lcl,2):'');
}
function initDashCharts(){
  const d=A._dashChartData;if(!d)return;
  const tc=pal('chart-text');
  if(widgetVisible('charts')&&document.getElementById('c1')&&!A.charts.c1){
    const _mi=monthInProgress(d.ibm,d.y),_isEN=CFG.lang==='en';
    const spc=calcSPC(d.ibm,_mi.complete);
    // 0.32 (46) - barele sunt neutre (HAI = neutru, punctul 37); rosie doar luna peste limita superioara de control, adica
    // alarma statistica. Media si limita raman cum sunt. Inainte toate barele erau rosii si luna peste limita doar „mai rosie”.
    const _ovUcl=v=>!!(spc&&v>spc.ucl);
    // luna in curs: bara mai deschisa (partiala); rosie si ea daca a trecut deja de limita
    const bgColors=_mi.data.map((v,i)=>_ovUcl(v)?pal('alarm'):palA(pal('neutral'),i===_mi.cur?.3:.75));
    const brdColors=_mi.data.map(v=>_ovUcl(v)?pal('alarm'):pal('neutral'));
    const spcAnnotations={};
    if(spc){
      // 1.3 - cifrele mediei si ale limitelor stau in legenda de sub grafic, cu separatoarele limbii; etichetele de pe grafic acopereau barele.
      // In cazul degenerat (variatie zero intre luni) limitele coincid cu media si nu au valoare informativa: se deseneaza doar media.
      const _ln=(v,c,dash)=>({type:'line',yMin:v,yMax:v,borderColor:pal(c),borderWidth:2,borderDash:dash,label:{display:false}});
      spcAnnotations.meanLine=_ln(spc.mean,'info',[6,4]);
      if(!spc.degenerate){spcAnnotations.uclLine=_ln(spc.ucl,'alarm',[4,4]);if(spc.lcl>0)spcAnnotations.lclLine=_ln(spc.lcl,'ok',[4,4])}
    }
    // 0.34 (56) - fara canvas gol (si fara legenda mediei / limitei sub o caseta goala)
    const _c1ok=chartOrEmpty('c1',chartHasData(_mi.data)),_c1lg=document.getElementById('c1-legend');if(_c1lg){_c1lg.classList.toggle('hidden',!_c1ok||!spc);_c1lg.innerHTML=dashSpcLegend(spc,_isEN)}
    // 1.3 - anul trecut pe acelasi grafic, ca linie gri (null = luna fara date: linia se rupe); un clic pe o luna deschide cazurile ei
    const _pv=chartHasData(d.pbm)?[{type:'line',label:String(d.y-1),data:d.pbm,borderColor:pal('nodata'),backgroundColor:pal('nodata'),borderWidth:2,pointRadius:2,tension:0,order:0}]:[];
    if(_c1ok)A.charts.c1=new Chart(document.getElementById('c1'),{type:'bar',data:{labels:monthInProgressLabels(d.MO,_mi.cur,_isEN),datasets:_pv.concat([{label:String(d.y),data:_mi.data,backgroundColor:bgColors,borderColor:brdColors,borderWidth:1,order:1}])},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},onClick:(ev,els)=>{if(els&&els.length)dashGoIaam('month',String(els[0].index+1))},scales:{y:{beginAtZero:true,title:palAxis(_isEN?'Cases':'Cazuri'),ticks:{precision:0,color:tc}},x:{ticks:{color:tc},grid:{display:false}}},plugins:{legend:{display:false},annotation:{annotations:spcAnnotations}}}});
    A._spcData=spc;
  }
  // Mini-calendar
  if(widgetVisible('miniCal')){const mc=document.getElementById('dash-mini-cal');if(mc&&!mc.innerHTML)renderDashCalendar().then(html=>{mc.innerHTML=html})}
}

// ═══════════════════════════════════════════════════════════════

// 0.34 (55) - starea pasilor de pornire. Sectiile conteaza doar cand lipsesc (wizard-ul le cere, deci de obicei exista).
// Pasul 4 = cel putin un sablon de termen (_isTemplate) in Calendar; in editia cu profil il pun raportarile profilului de tara.
async function dashStartState(y){
  return {secs:(CFG.sections||[]).length>0,
    stats:(await getOmZileForPeriod(y,1,12))>0,
    iaam:(await ga('iaam')).length>0,
    lab:(await ga('lab_isolates')).length>0,
    cal:(await ga('deadlines')).some(function(d){return d._isTemplate})};
}
function dashStartDone(st){return st.secs&&st.stats&&st.iaam&&st.lab&&st.cal}
// 1.2 (PLAN_TEME) - anuntul despre temele de culori (cererea userului, 15.12.2026: „sa-i si anuntam acest lucru, poate multi trec cu vederea”).
// O caseta sus pe dashboard, pe fiecare calculator, pana la „Am inteles”, pana la „Alege tema” sau pana cand cineva isi alege tema ori meniul
// (setTheme / setMenuStyle). Cheia e locala (LSP+'theme_hint'): fiecare coleg vede anuntul o data, pe calculatorul lui; resetul o sterge.
function dashThemeHintOn(){try{return !localStorage.getItem(LSP+'theme_hint')}catch(e){return false}}
function dashThemeHintDone(){try{localStorage.setItem(LSP+'theme_hint','1')}catch(e){}var b=document.getElementById('dash-theme-hint');if(b)b.remove()}
function _goCfgPref(){dashThemeHintDone();_cfgTab='pref';nav('config')}
function dashThemeHintHTML(isEN){
  return '<div class="ib inf th-hint" id="dash-theme-hint">'+ico('palette')+'<span class="th-hint-t">'+(isEN?
    '<strong>New: you choose the colours.</strong> In Settings → Preferences → Appearance: 9 colour themes, a white, tinted or coloured menu, and Light or Dark mode. The choice stays on this computer only, so each colleague can have their own.':
    '<strong>Nou: culorile le alegi tu.</strong> In Configurare → Preferinte → Aspect: 9 teme de culori, meniul alb, nuantat sau colorat si modul Deschis sau Inchis. Alegerea ramane doar pe acest calculator, deci fiecare coleg isi pune culorile lui.')+
    '</span><span class="th-hint-act"><button class="btn bo bsm" onclick="_goCfgPref()">'+(isEN?'Choose a theme':'Alege tema')+'</button>'+
    '<button class="btn bo bsm" onclick="dashThemeHintDone()">'+(isEN?'Got it':'Am inteles')+'</button></span></div>';
}
function dashStartHTML(st,isEN){
  var steps=[];
  if(!st.secs)steps.push({k:'secs',ok:false,t:isEN?'The hospital wards and structures — every record is attached to one.':'Sectiile si structurile spitalului — fiecare inregistrare se leaga de una.',
    a:isEN?'Settings → Wards':'Configurare → Sectii',go:'secs'});
  steps.push({k:'stats',ok:st.stats,t:isEN?'Hospital statistics: patient-days and discharges by month (the denominator of every rate).':'Statisticile spitalului: om-zilele si externatii pe luni (numitorul tuturor ratelor).',
    a:isEN?'Hospital Statistics':'Statistici Spital',go:'stats'});
  steps.push({k:'iaam',ok:st.iaam,t:isEN?'The first HAI case.':'Primul caz IAAM.',a:isEN?'Add HAI case':'Adauga caz IAAM',go:'iaam'});
  steps.push({k:'lab',ok:st.lab,t:isEN?'The first laboratory import (the local antibiogram and the XDR alerts are built from it).':'Primul import de laborator (din el se fac antibiograma locala si alertele XDR).',
    a:isEN?'Import laboratory results':'Importa rezultate de laborator',go:'lab'});
  steps.push({k:'cal',ok:st.cal,t:isEN?'The reporting deadlines: they come from the country profile and appear in the Calendar.':'Termenele de raportare: vin din profilul de tara si apar in Calendar.',
      a:isEN?'Settings → Country':'Configurare → Tara',go:'tara'});
  var n=steps.filter(function(x){return x.ok}).length;
  return '<div class="pn dash-start dshl-mb14"><div class="ph"><h3>'+(isEN?'First steps':'Primii pasi')+
    ' <span class="dash-start-n">'+n+' / '+steps.length+'</span></h3>'+
    '<button class="btn bo bsm" onclick="dashStartHide()">'+(isEN?'Hide':'Ascunde')+'</button></div><div class="pb">'+
    '<p class="dash-start-intro">'+(isEN?'These steps make the application usable. The panel disappears when all are done.':'Pasii acestia fac aplicatia utilizabila. Panoul dispare cand sunt facuti toti.')+'</p>'+
    '<ol class="dash-start-list">'+steps.map(function(x,i){
      return '<li class="'+(x.ok?'ok':'')+'"><span class="ds-mark">'+(x.ok?ico('check','solo'):(i+1))+'</span><span class="ds-t">'+x.t+
        (x.ok?' <span class="ds-done">'+(isEN?'done':'facut')+'</span>':'')+'</span>'+
        (x.ok?'':'<button class="btn bo bsm" onclick="dashStartGo('+_jsArg(x.go)+')">'+x.a+'</button>')+'</li>'}).join('')+
    '</ol>'+_esTail(null,'dashboard')+'</div></div>';
}
// Fiecare pas duce direct la locul lui (si deschide actiunea, unde exista una).
function dashStartGo(k){
  if(k==='secs')return nav('config');
  if(k==='stats')return nav('statistici');
  if(k==='tara'){_cfgTab='tara';return nav('config')}
  if(k==='cal')return nav('calendar',{calTab:'termene'});
  if(k==='iaam'){nav('iaam');return setTimeout(function(){editIAAM()},300)}
  if(k==='lab'){nav('antibiograma');return setTimeout(function(){importLabCSV()},300)}
}
async function dashStartHide(){CFG.dash_start_hidden=true;await saveCfg();render()}

// 0.34 (50) - vederea dashboard-ului: alegerea calculatorului (CFG.dash_view, protectedKeys), implicit „Astazi”.
function dashView(){return CFG.dash_view==='situatia'||CFG.dash_view==='sectie'?CFG.dash_view:'azi'}   // 15.12.2026: a treia vedere, „Pe sectie”
// Grupurile din „Personalizeaza” pe vedere: fiecare cheie apare doar in vederea in care are ce ascunde (dashSectionOrder). Alertele nu se ascund.
function dashWidgetGroups(v,isEN){
  if(v==='situatia')return [
    {title:isEN?'Indicators':'Indicatori',items:[
      ['sitStory',ico('clipboard-list','solo'),isEN?'The story of the period':'Povestea perioadei'],   // 1.3; celelalte chei sunt cele de pana la 1.2: randurile tabelului
      ['kpi',ico('chart-column','solo'),isEN?'Table: infections, antibiotics, waste, biocides':'Tabel: infectii, antibiotice, deseuri, biocide'],
      ['acMethods',ico('circle-check','solo'),isEN?'Table: ATP, protein and UV tests':'Tabel: testele ATP, de proteine si UV'],
      ['audKpi',ico('circle-check','solo'),isEN?'Table: audits and training':'Tabel: audituri si instruiri'],
      ['docsKpi',ico('calendar','solo'),isEN?'Table: valid documents':'Tabel: documente valabile']
    ]},
    {title:isEN?'Charts':'Grafice',items:[
      ['charts',ico('trending-up','solo'),isEN?'HAI by month':'IAAM pe luni'],
      ['desChart',ico('clipboard-list','solo'),isEN?'HAI by ward':'IAAM pe sectii']
    ]}
  ];
  if(v==='sectie')return [];   // 15.12.2026: vederea „Pe sectie” are o singura sectiune, deci nimic de ascuns (butonul nu apare)
  return [
    {title:isEN?'To do':'De lucru',items:[['azHero',ico('sun','solo'),isEN?'Greeting and the first thing today':'Salutul si primul lucru al zilei'],   // 1.3
      ['absent',ico('users','solo'),isEN?'While you were away':'De cand ai lipsit'],   // dash_absent.js
      ['todo',ico('clipboard-list','solo'),isEN?'To do':'De lucru']]},
    {title:isEN?'Calendar & Activity':'Calendar & Activitate',items:[
      ['miniCal',ico('calendar','solo'),isEN?'Calendar & Events':'Calendar & Evenimente'],
      ['activity',ico('bell','solo'),isEN?'Recent Activity':'Activitate Recenta']
    ]}
  ];
}
function dashSectionOrder(v){
  // Dashboard 14.12.2026 (PLAN_DASH, cererea userului): nicio sectiune in ambele vederi. „Astazi” = ce e de facut (alertele, calendarul cu
  // „Evenimente”, activitatea); „Situatia” = indicatorii si graficele. Pana atunci (0.34, punctul 50) ambele aveau toate sectiunile.
  // 15.12.2026: „De lucru” (todo) pe Astazi, sub alerte; vederea „Pe sectie” are o singura sectiune.
  return v==='situatia'?['sit']
    :v==='sectie'?['sectie']:['azHero','absent','alerts','todo','miniCal','activity'];
}
async function dashOrder(v){CFG.dash_view=v==='situatia'||v==='sectie'?v:'azi';stIntro('dashboard:'+CFG.dash_view);await saveCfg();render()}
// Dashboard 15.12.2026 (cererea userului, macheta aleasa „Amandoua”; PLAN_DASH §„De lucru si Pe sectie”) - panoul „De lucru” pe Astazi:
// ce arata datele ca a ramas deschis. Functie pura pe date (testata in test_pure): d = {iaam (anul y), outbreaks, alerts (amr_alert),
// ha (getHospitalActivity(y)), deseuri, atb (anul y), auto (anul y), secs}; mc = lunile incheiate (monthsComplete), q = trimestrul in curs
// (0 = anul nu e cel in curs). Un rand apare doar cu ceva deschis (n > 0). Masurile din audituri nu intra: nu au o stare „facut”.
// st: 'al' = alarma (masuri de focar cu termenul depasit), 'av' = avertisment, '' = de introdus (informativ).
function dashTodoFrom(d,y,mc,q,isEN){
  const rows=[],per=a=>a.length>3?periodLabel(a[0],a[a.length-1]):a.map(m=>periodLabel(m,m)).join(', ');
  const ia=d.iaam||[];
  const inc=ia.filter(r=>(r.completion===undefined||r.completion===null?calcIaamCompletion(r).total:+r.completion)<100).length;
  if(inc)rows.push({k:'iaamInc',st:'av',n:inc,go:'iaam',l:isEN?'HAI case forms not complete':'Fise IAAM necompletate',sub:isEN?'filled in below 100 %':'completate sub 100 %'});
  const nv=ia.filter(r=>r.classification!=='infirmat'&&!r.validated_by).length;
  if(nv)rows.push({k:'iaamVal',st:'av',n:nv,go:'iaam',l:isEN?'HAI cases not validated':'Cazuri IAAM nevalidate',sub:isEN?'no “validated by” yet':'fara „validat de”'});
  const fo=(d.outbreaks||[]).filter(f=>f.status!=='inchis');
  if(fo.length){const open=[].concat.apply([],fo.map(f=>(f.actions||[]).filter(a=>a.status!=='finalizat'))),late=open.filter(focActionLate).length;
    if(open.length)rows.push({k:'focare',st:late?'al':'av',n:open.length,late:late,go:'focare',l:isEN?'Open outbreak: measures not finished':'Focar deschis: masuri nefinalizate',sub:late?(isEN?late+' past the deadline':late+' cu termenul depasit'):''})}
  const xa=(d.alerts||[]).filter(r=>r.kind==='amr_alert'&&r.status!=='inchis').length;
  if(xa)rows.push({k:'xdr',st:'av',n:xa,go:'xdr',l:isEN?'XDR alerts still open':'Alerte XDR deschise',sub:isEN?'initial or under monitoring':'initiale sau in monitorizare'});
  const miss=f=>{const o=[];for(let m=1;m<=mc;m++)if(!f(m))o.push(m);return o};
  const hm=(d.ha&&d.ha.months)||[];
  const mO=miss(m=>hm[m-1]&&+hm[m-1].omzile>0),mA=miss(m=>(d.atb||[]).some(r=>r.month===m)),mD=miss(m=>(d.deseuri||[]).some(r=>r.month===m));
  if(mO.length)rows.push({k:'omzile',st:'',n:mO.length,go:'statistici',l:isEN?'Patient-days to enter (Hospital statistics)':'Zile-pacient de introdus (Statistici spital)',sub:per(mO)});
  if(mA.length)rows.push({k:'atb',st:'',n:mA.length,go:'consum_atb',l:isEN?'Antibiotic consumption to enter':'Consum de antibiotice de introdus',sub:per(mA)});
  if(mD.length)rows.push({k:'deseuri',st:'',n:mD.length,go:'deseuri',l:isEN?'Medical waste to enter':'Deseuri medicale de introdus',sub:per(mD)});
  if(q){const secs=(d.secs||[]).filter(s=>secGroupOf(s)==='spital'),au=(d.auto||[]).filter(r=>Math.ceil((+r.month||0)/3)===q);
    const nt=secs.filter(s=>!au.some(r=>r.section===s.id)).length;
    if(nt)rows.push({k:'auto',st:'',n:nt,of:secs.length,go:'autocontrol',l:isEN?'Wards without a microbiological sample this quarter':'Sectii fara proba microbiologica in trimestrul acesta',sub:(isEN?'Q':'T')+q})}
  return rows;
}
async function dashTodoRows(y,isEN){   // 1.3: fisele le scrie azTodoHTML (dash_azi.js)
  const now=new Date(),q=y===now.getFullYear()?Math.ceil((now.getMonth()+1)/3):0;
  return dashTodoFrom({iaam:(await ga('iaam')).filter(r=>r.year===y),outbreaks:await ga('outbreaks'),alerts:await ga('ipc_registry'),ha:await getHospitalActivity(y),
    deseuri:(await ga('deseuri')).filter(r=>r.year===y),atb:(await ga('atb_consum')).filter(r=>r.year===y),auto:(await ga('autocontrol')).filter(r=>r.year===y),secs:CFG.sections||[]},y,monthsComplete(y),q,isEN);
}

// Vederea „Pe sectie” (15.12.2026): tot ce tine de o sectie, pe anul ales. Sectia aleasa e a calculatorului (CFG.dash_sec, protectedKeys).
// dashSecFrom e pura (test_pure): d = {iaam, atb, audits, trainings (anul y, toate sectiile), ha (getHospitalActivity(y))}, lm = yearLastMonth(y).
// Rata IAAM si DDD / 100 zile-pacient pe aceleasi luni: cele in care sectia are zile-pacient introduse (regula ratei din 1.0 G3, pe sectie);
// cazurile din afara lor se numara separat (out). Fara nicio luna: rata si DDD-ul sunt null („—”).
function dashSecFrom(d,secId,y,lm){
  const hm=(d.ha&&d.ha.months)||[],M=[],ML=[];let pd=0;for(let m=1;m<=lm;m++)ML.push(m);
  for(let m=1;m<=lm;m++){const mo=hm[m-1],sd=mo&&(mo.sections||[]).find(x=>x.section_id===secId);if(sd&&+sd.omzile>0){M.push(m);pd+=+sd.omzile}}
  const ia=iaamRateCases((d.iaam||[]).filter(r=>r.section===secId)),inM=ia.filter(r=>M.indexOf(+r.month)>=0);
  // 1.2: DDD / 100 pe lunile cu consum in spital si zile-pacient ale sectiei (dddPeriodFrom, ca pagina Consum)
  const dp=dddPeriodFrom((d.atb||[]).map(r=>r.year===undefined?Object.assign({year:y},r):r),d.ha,y,secId,ML),ac=(d.atb||[]).filter(r=>r.section===secId&&dp.months.indexOf(+r.month)>=0),ddd=ac.reduce((t,r)=>t+_dddRec(r),0);
  const aud=(d.audits||[]).filter(r=>r.section===secId);
  const last=ia.slice().sort((a,b)=>String(b.date_confirmed||'').localeCompare(String(a.date_confirmed||''))).slice(0,5);
  return {cases:ia.length,out:ia.length-inM.length,months:M.length,of:lm,pd:pd||null,rate:pd?ratePer1000(inM.length,pd):null,
    ddd:ddd,ddd100:dp.pd&&ac.length?ddd/dp.pd*100:null,dddMonths:dp.months.length,aud:aud.length,audAvg:audAvg(aud),audNo:audNoPct(aud),
    trainings:(d.trainings||[]).filter(r=>r.section===secId).length,last:last};
}
// sectia vederii: cea aleasa pe acest calculator; altfel prima sectie / compartiment cu paturi (alfabetic), apoi prima structura a spitalului
function dashSecId(){const s=CFG.sections||[],by=f=>s.filter(f).sort((a,b)=>sn(a).localeCompare(sn(b)))[0];
  return s.some(x=>x.id===CFG.dash_sec)?CFG.dash_sec:((by(x=>x.type==='sectie'||x.type==='compartiment')||by(x=>secGroupOf(x)==='spital')||s[0]||{}).id||null)}
async function dashSecPick(v){CFG.dash_sec=v;await saveCfg();render()}
async function dashSecHTML(y,isEN){
  const id=dashSecId();
  if(!id)return '<div class="pn dash-section"><div class="pb">'+emptyState(isEN?'No wards configured yet.':'Nu exista inca nicio sectie configurata.',{label:isEN?'Configure wards':'Configureaza sectiile',onclick:"nav('config')",ico:'settings'},'config')+'</div></div>';
  const lm=yearLastMonth(y),R=dashSecFrom({iaam:(await ga('iaam')).filter(r=>r.year===y),atb:(await ga('atb_consum')).filter(r=>r.year===y),
    audits:(await ga('audits')).filter(r=>r.year===y),trainings:(await ga('trainings')).filter(r=>trainingYear(r)===y),ha:await getHospitalActivity(y)},id,y,lm);
  const occ=lm?await secOccupancyDetail(id,y,1,lm):{pct:null};
  const part=R.months&&R.months<R.of?' ('+R.months+(isEN?' of ':' din ')+R.of+(isEN?' months)':' luni)'):'';
  const partD=R.dddMonths&&R.dddMonths<R.of?' ('+R.dddMonths+(isEN?' of ':' din ')+R.of+(isEN?' months)':' luni)'):'';
  // 15.12.2026: cardurile sectiei sunt neutre (numaratori si rate fara prag); glifa dupa notiune (KPI_CARDS_0.32.md, „Glifa”)
  const kv=(v,s)=>'<div class="kv">'+v+'</div><div class="ks">'+(s||'')+'</div></div>';
  let h='<div class="pn dash-section dash-sec"><div class="ph"><h3>'+(isEN?'Ward':'Sectia')+'</h3>'+
    '<select class="dash-sec-sel" aria-label="'+(isEN?'Ward':'Sectia')+'" onchange="dashSecPick(this.value)">'+secOptsGrouped(id)+'</select>'+
    '<button type="button" class="btn bo bsm" onclick="fisaSecOpen()">'+ico('printer')+(isEN?'Ward sheet':'Fisa sectiei')+'</button></div><div class="pb">';   // 1.3 - o pagina pentru medicul sef (fisa_sectie.js)
  h+='<div class="kg">'+
    '<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">'+(isEN?'HAI cases':'Cazuri IAAM')+'</div>'+kv(R.cases,String(y))+
    '<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">'+(isEN?'HAI / 1000 patient-days':'IAAM / 1000 zile-pacient')+'</div>'+kv(R.rate==null?nd():fnd(R.rate,2),
      R.pd?fn(R.pd)+(isEN?' patient-days':' zile-pacient')+part+(R.out?(isEN?' · '+R.out+' cases outside these months':' · '+R.out+' cazuri in afara acestor luni'):''):(isEN?'no patient-days entered':'fara zile-pacient introduse'))+
    '<div class="kc'+kcState('n')+'">'+kcIco('percent')+'<div class="kl">'+(isEN?'Bed occupancy':'Ocuparea paturilor')+'</div>'+kv(occ.pct==null?nd():fnd(occ.pct,1)+'%',occ.n&&occ.n<occ.of?'('+occ.n+(isEN?' of ':' din ')+occ.of+(isEN?' months)':' luni)'):'')+
    '<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">'+(isEN?'DDD / 100 patient-days':'DDD / 100 zile-pacient')+'</div>'+kv(R.ddd100==null?nd():fnd(R.ddd100,1),R.ddd100==null?'':fn(Math.round(R.ddd))+' DDD'+partD)+
    '<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">'+(isEN?'IPC audits':'Audituri IPC')+'</div>'+kv(R.aud,R.audAvg==null?'':(isEN?'mean compliance ':'conformitate medie ')+fnd(R.audAvg,1)+'%'+(R.audNo?', '+R.audNo+(isEN?' without a percentage':' fara procent'):''))+
    '<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">'+(isEN?'Training sessions':'Instruiri')+'</div>'+kv(R.trainings,'')+'</div>';
  const fams=await _acHomeFams([{id:id}],{whole:true,year:y});
  h+='<h4 class="dash-sec-h">'+(isEN?'Self-inspection in '+y:'Autocontrol in '+y)+'</h4><div class="dp-rows acm-rows">'+fams.map(f=>{const c=_acSecCount(f,id);
    return '<div class="dp-row acm-row'+(c&&c.bad?' dp-al':'')+'" onclick="_acGoFam('+_jsArg(f.k)+')"><span class="dp-dot">'+icoDot(!c?'nodata':c.bad?'alarm':'ok')+'</span>'+
      '<span class="dp-l">'+_acFamName(f.k,isEN)+'</span><span class="dp-sub dp-sub-r">'+(c?_acCountTxt(c)+' · '+(isEN?'last ':'ultimul ')+esc(fmtDate(c.last)):(isEN?'not tested':'netestat'))+'</span></div>'}).join('')+'</div>';
  h+='<h4 class="dash-sec-h">'+(isEN?'Latest HAI cases':'Ultimele cazuri IAAM')+'</h4>';
  h+=R.last.length?'<table class="dt"><thead><tr><th>'+(isEN?'Confirmed':'Confirmat')+'</th><th>'+(isEN?'Patient':'Pacient')+'</th><th>'+(isEN?'Type':'Tip')+'</th><th>'+(isEN?'Organism':'Germen')+'</th></tr></thead><tbody>'+
    R.last.map(r=>'<tr class="dash-sec-row" onclick="editIAAM('+_jsArg(r.id)+')"><td>'+esc(fmtDate(r.date_confirmed))+'</td><td>'+esc(r.patient_initials||'')+'</td><td>'+esc(iaamCatCode(r))+'</td><td>'+esc((r.germeni&&r.germeni.length?r.germeni[0].name:r.organism)||'—')+'</td></tr>').join('')+'</tbody></table>'
    :'<div class="dp-none">'+(isEN?'No HAI cases in this ward in '+y+'.':'Niciun caz IAAM in aceasta sectie in '+y+'.')+'</div>';
  return h+'</div></div>';
}
