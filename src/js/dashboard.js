// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Dashboard
// ═════════════════════════════════════════════════════════════

// DASHBOARD
// ═══════════════════════════════════════════════════════════════
async function rDash(el){
  // v13.96 (G-59) - externatii vin tot din Statistici Spital; campul vechi din deseuri (`pac_ext`) nu e
  // scris de nimeni, deci cardul „kg deseuri / pacient externat" nu aparea niciodata.
  const _haWr=await getHospitalActivity(A.year);
  // v0.7 - cazurile infirmate nu sunt IAAM: nu intra nici in card, nici in rata, nici in grafice (ca in Statistici).
  const y=A.year,ia=iaamRateCases((await ga('iaam')).filter(r=>r.year===y)),au=(await ga('autocontrol')).filter(r=>r.year===y),
    de=(await ga('deseuri')).filter(r=>r.year===y),bi=(await ga('biocide')).filter(r=>r.year===y);
  // Previous year data for KPI trends
  // v0.7 - anul in curs se compara cu ACEEASI perioada din anul anterior (ian–luna curenta), nu cu anul intreg:
  // 9 luni fata de 12 aratau o scadere care nu exista („↓ -21 vs 2025”).
  const _lm=yearLastMonth(y),_inP=r=>!(r.month>_lm),_vsLbl=' vs '+(_lm<12?periodLabel(1,Math.max(_lm,1))+' ':'')+(y-1),_vsLblAll=_vsLbl;
  // 1.0 G3 (N2 ii): cazurile IAAM se compara pe lunile cu zile-pacient ale anului (haPeriod), aceleasi in ambii ani; cardul arata totalul anului
  const _haD=(typeof haPeriod==='function')?await haPeriod(y,1,12):null,_hmD=(_haD&&!_haD.none)?_haD.months:null;
  const _vsH=_hmD?' vs '+((_hmD.length===12&&!_haD.missing.length)?'':_haD.label+' ')+(y-1):null;
  const pIa=iaamRateCases((await ga('iaam')).filter(r=>r.year===y-1&&_inP(r)&&(!_hmD||haInMonths([r],_hmD).length))),
    // 1.2 (verificarea de ansamblu): deseurile pe lunile cu cantitati in AMBII ani, biocidele pana la ultima luna cu miscari a anului (nu pana la
    // luna de azi): ian–sep fata de un an intreg arata o scadere care nu exista
    _wq=r=>(CFG.waste_codes||[]).some(w=>w.active!==false&&+r[w.id]>0),pDeA=(await ga('deseuri')).filter(r=>r.year===y-1&&_inP(r)&&_wq(r)),
    _wM=[...new Set(de.filter(_wq).map(r=>+r.month))].filter(m=>pDeA.some(r=>+r.month===m)).sort((a,b)=>a-b),pDe=pDeA.filter(r=>_wM.indexOf(+r.month)>=0),deC=de.filter(r=>_wM.indexOf(+r.month)>=0),
    _bE=dataLastMonth(bi,y)||_lm,pBi=(await ga('biocide')).filter(r=>r.year===y-1&&!(r.month>_bE));
  const _lblM=ms=>' vs '+(ms.length===12?'':haMonthsLabel(ms)+' ')+(y-1),_vsD=_lblM(_wM),_vsB=' vs '+(_bE<12?periodLabel(1,Math.max(_bE,1))+' ':'')+(y-1);
  const docs=await ga('documents'),dls=await ga('deadlines');
  const conf=au.filter(p=>p.result==='conform').length,totP=au.length,
    totD=de.reduce((s,r)=>s+(CFG.waste_codes||[]).filter(w=>w.active!==false).reduce((a,w)=>a+(+r[w.id]||0),0),0),
    consBio=bi.filter(b=>b.type==='iesire').reduce((s,b)=>s+(+b.value_lei||0),0);
  const wb=getTotalWeightedBeds(y);
  // Previous year KPI values
  const pIaC=pIa.length,
    _wSum=L=>L.reduce((s,r)=>s+(CFG.waste_codes||[]).filter(w=>w.active!==false).reduce((a,w)=>a+(+r[w.id]||0),0),0),pTotD=_wSum(pDe),
    pConsBio=pBi.filter(b=>b.type==='iesire').reduce((s,b)=>s+(+b.value_lei||0),0);
  // Trend helper: returns HTML for trend arrow. lessIsBetter=true means decrease is good
  function kpiTrend(cur,prev,lessIsBetter,prevHasData,curHasData,lbl){var _vsLbl=lbl||_vsLblAll;
    // 0.34 (53) - curHasData===false: anul curent n-are nicio inregistrare (deseuri, biocide), deci nu exista o scadere de comparat
    if(prevHasData===false||curHasData===false)return '';
    if(prev===0&&cur===0)return '';
    const diff=cur-prev;if(diff===0)return '<div class="kpi-trend neutral">='+_vsLbl+'</div>';
    const up=diff>0,arrow=up?'&#8593;':'&#8595;';
    const cls=up?(lessIsBetter?'up-bad':'up-good'):(lessIsBetter?'down-good':'down-bad');
    // v0.7 - sageata spune sensul; cifra e diferenta absoluta (inainte „↓ -21”, semn dublu)
    return '<div class="kpi-trend '+cls+'" title="'+_trendTitle(/good/.test(cls))+'">'+arrow+' '+fn(Math.abs(diff))+_vsLbl+'</div>';
  }
  // 0.32 (38) - cuvantul de langa simbolul ✓ / ! al sagetii (title): sensul sagetii nu spune singur daca e bine
  function _trendTitle(good){return CFG.lang==='en'?(good?'Favourable trend':'Unfavourable trend'):(good?'Evolutie favorabila':'Evolutie nefavorabila')}
  // 1.0 G2-b (K2) - datele se citesc cu parseDate (helpers.js), ca peste tot. Pana la 1.0 aici era o copie locala (v13.9) care muta o data
  // imposibila („30.02.2026” -> 2 martie, deci un document numarat valabil / care expira) si cadea pe new Date(s) (formatul american).
  // Acum o data imposibila sau necitita = null: documentul nu e numarat nici valabil, nici expirat, ca pe pagina Documente.
  const _today0=new Date();_today0.setHours(0,0,0,0);
  const docsValid=docs.filter(d=>{if(!d.date_expiry)return true;const dt=parseDate(d.date_expiry);return dt&&dt>=_today0}).length;
  // Sparkline data: IAAM per month
  const ibm=Array(12).fill(0);ia.forEach(r=>{if(r.month>=1&&r.month<=12)ibm[r.month-1]++});
  // tendinta (sparkTrend): rosu doar in directia rea, >= 25 % si >= o unitate, pe lunile incheiate; deseurile si biocidele raman neutre
  const _mc=monthsComplete(y),_spk=t=>t==='bad'?pal('alarm'):pal('neutral');
  // Sparkline data: deseuri per month
  const dbm=Array(12).fill(0);de.forEach(r=>{if(r.month>=1&&r.month<=12)dbm[r.month-1]+=(CFG.waste_codes||[]).filter(w=>w.active!==false).reduce((a,w)=>a+(+r[w.id]||0),0)});
  const bbm=Array(12).fill(0);bi.filter(b=>b.type==='iesire').forEach(r=>{if(r.month>=1&&r.month<=12)bbm[r.month-1]+=(+r.value_lei||0)});
  // v0.7 - lunile care n-au venit inca nu au date: null (graficul se opreste), nu 0 (o prabusire falsa in oct–dec)
  [ibm,dbm,bbm].forEach(a=>{for(let i=_lm;i<12;i++)if(!a[i])a[i]=null});

  const isEN=CFG.lang==='en';
  // Urgent items: expired docs + overdue deadlines
  // v13.12 - parseDate robust (records vechi cu format ISO complet, RO, timestamp ms ar fi pierdut altfel)
  const urgentItems=[];
  docs.forEach(d=>{if(!d.date_expiry)return;var dt=parseDate(d.date_expiry);if(dt&&dt<_today0)urgentItems.push({icon:icoDot('alarm'),text:(isEN?'Expired: ':'Expirat: ')+d.name,link:'documente',kind:'doc'})});
  dls.forEach(d=>{if(!d.due_date)return;if(d.status==='trimis'||d.status==='finalizat')return;var dt=parseDate(d.due_date);if(dt&&dt<_today0)urgentItems.push({icon:icoDot('alarm'),text:(isEN?'Overdue: ':'Depasit: ')+d.name,link:'termene',_dlId:d.id,_parent:d._parentName||'',_due:d.due_date,kind:'dl'})});
  // v12.83: alerte expirare avize biocide (expirat sau expira in urmatoarele 30 zile)
  // 1.0 G5 (3a): numele produsului fara esc() aici — caseta scrie tot randul prin esc(u.text); dublat, „A & B” iesea „A &amp; B”
  // 1.0+ J2a - starea avizului din bioAvizState (biocide.js), aceeasi ca pe pagina Biocide si in clopotel; aici rezultatul nu se schimba
  // (pana acum: parseDate, < azi = expirat, < azi + 31 de zile = expira curand, adica exact 0..30 de zile)
  (CFG.biocide_products||[]).forEach(function(p){
    var latest=bioAvizLatest(p.avize);
    if(!latest||!latest.date_expiry)return;
    var st=bioAvizState(latest.date_expiry);if(!st)return;
    if(st==='expired')urgentItems.push({icon:icoDot('alarm'),text:(isEN?'Expired biocide approval: ':'Aviz biocid expirat: ')+(p.name||'')+' ('+fmtDate(latest.date_expiry)+')',link:'biocide',kind:'bioExp'});
    else if(st==='soon')urgentItems.push({icon:icoDot('warn'),text:(isEN?'Biocide approval expiring: ':'Aviz biocid expira curand: ')+(p.name||'')+' ('+fmtDate(latest.date_expiry)+')',link:'biocide',kind:'bioSoon'});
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
  // 1.0+ J3 (W3, sistemul J) - „Necesita atentie” pe patru grupuri (termene depasite, documente expirate, avize de biocid expirate, avize
  // care expira in CAL_EVT_EXP_SOON zile, al patrulea avertisment), fiecare cu numarul lui (dashAttentionGroups); titlul spune separat
  // alarmele si avertismentele. Randurile si legaturile „Deschide” sunt cele de pana acum (dashAlarmRows), in afara fondului rosu.
  if(urgentRows.length>0){
    var _ag=dashAttentionGroups(urgentRows,isEN),_nAl=0,_nAv=0;_ag.forEach(function(g){if(g.cls==='al')_nAl+=g.n;else _nAv+=g.n});
    h+='<div class="dash-urgent '+(_nAl?'al':'av')+'"><div class="dash-urgent-icon">'+ico('triangle-alert','solo')+'</div><div class="dash-urgent-list">'+
      '<strong>'+T('cal_urgent_title')+'</strong><span class="dash-urg-cnt">'+dashAttentionCount(_nAl,_nAv,isEN)+'</span>'+
      _ag.map(function(g){
        return '<div class="dash-urg-grp '+g.cls+'"><div class="dash-urg-h">'+esc(g.label)+' <span class="dash-urg-n">'+g.n+'</span></div>'+
          g.rows.map(function(u){
            var navCall=u._dlId!=null?'_calNavToEvent('+_jsArg(u.link)+','+_jsArg(u._dlId)+')':'nav('+_jsArg(u.link)+')';
            return '<div class="dash-urg-r">'+u.icon+esc(u.text)+' <a onclick="'+navCall+';return false">'+(isEN?'View':'Deschide')+'</a></div>';
          }).join('')+'</div>';
      }).join('')+
    '</div></div>'}
  _cut('alerts');
  // 4. KPI cards
  h+='<div class="dash-section'+(_dw.kpi===false?' hidden':'')+'" data-dw="kpi"><div class="kg">'+
    // Dashboard 14.12.2026 (PLAN_DASH): cardurile anului stau doar in „Situatia”, unde cardul plin e „IAAM / 1000 zile-pacient” (indicatorii-cheie);
    // „Cazuri IAAM” (cardul plin al vederii „Astazi” din J3) e neutru, iar cardurile dublate cu indicatorii-cheie au iesit: „Probe autocontrol”
    // (= „Conformitate autocontrol — microbiologic”) si „IAAM/1000 zile spit.” (= „IAAM / 1000 zile-pacient”).
    '<div class="kc'+kcState('n')+'" onclick="nav(\'iaam\')">'+kcIco('hash')+'<div class="kl"><span>'+T('kpi_iaam')+'</span>'+sparkSVG(ibm,50,16,_spk(sparkTrend(ibm,_mc,'up',1)))+'</div><div class="kv">'+ia.length+'</div><div class="ks">'+y+'</div>'+kpiTrend(_hmD?haInMonths(ia,_hmD).length:ia.length,pIaC,true,pIa.length>0,undefined,_vsH)+'</div>'+
    '<div class="kc'+kcState('n')+'" onclick="nav(\'deseuri\')">'+kcIco('weight')+'<div class="kl"><span>'+T('kpi_deseuri')+'</span>'+sparkSVG(dbm,50,16,pal('neutral'))+'</div><div class="kv">'+(de.length?fnr(totD,1)+' kg':nd())+'</div><div class="ks">'+y+'</div>'+kpiTrend(Math.round(_wSum(deC)),Math.round(pTotD),true,pDe.length>0,de.length>0,_vsD)+'</div>'+
    '<div class="kc'+kcState('n')+'" onclick="nav(\'biocide\')">'+kcIco('banknote')+'<div class="kl"><span>'+T('kpi_biocide')+'</span>'+sparkSVG(bbm,50,16,pal('neutral'))+'</div><div class="kv">'+(bi.length?fn(Math.round(consBio))+' '+CUR:nd())+'</div><div class="ks">'+y+'</div>'+kpiTrend(Math.round(consBio),Math.round(pConsBio),true,pBi.length>0,bi.length>0,_vsB)+'</div>'+
    // A1-05: zilele-pacient vin din Statistici Spital (sursa unica din v12.35). Pe campul vechi
    // din deseuri erau mereu 0, deci cele doua carduri de rate nu se afisau niciodata.
    /* 1.2: lunile cu cantitati si cu numitor (wasteRates, ca Statistici si rapoartele) */(()=>{const wr=wasteRates(de,_haWr,y,null,true),tzs=wr.omz,tpe=wr.ext;const des1000=wr.perDay===null?'—':fnd(wr.perDay*1000,2);const desPe=wr.perExt===null?'—':fnd(wr.perExt,2);return (tzs>0?(isEN?'<div class="kc'+kcState('n')+'" onclick="nav(\'deseuri\')">'+kcIco('activity')+'<div class="kl">kg waste/1000 patient-days</div><div class="kv">':'<div class="kc'+kcState('n')+'" onclick="nav(\'deseuri\')">'+kcIco('activity')+'<div class="kl">kg des/1000 zile spit.</div><div class="kv">')+des1000+'</div></div>':'')+(tpe>0?(isEN?'<div class="kc'+kcState('n')+'" onclick="nav(\'deseuri\')">'+kcIco('activity')+'<div class="kl">kg waste/discharge</div><div class="kv">':'<div class="kc'+kcState('n')+'" onclick="nav(\'deseuri\')">'+kcIco('activity')+'<div class="kl">kg des/pac. ext.</div><div class="kv">')+desPe+'</div></div>':'')})()+'</div></div>';
  _cut('kpi');
  // 6. Audituri + Instruire KPI
  const audits=(await ga('audits')).filter(r=>r.year===y);
  const trains=(await ga('trainings')).filter(r=>r.year===y);
  const avgCompl=audits.length>0?Math.round(audits.reduce((s,r)=>s+(r.compliance_pct||0),0)/audits.length*10)/10:0;
  // v0.5 - acoperirea instruirii din trainingCoverage (instruire.js): au semnat PV-ul / personalul care trebuie
  // instruit, introdus pe pagina Instruire. Inainte se impartea la CFG.personnel (echipa CPIAAM): 1960 %.
  const trCov=(typeof trainingCoverage==='function')?await trainingCoverage(y):{pct:null};
  h+='<div class="dash-section'+(_dw.audKpi===false?' hidden':'')+'" data-dw="audKpi"><div class="kg">'+
    '<div class="kc'+kcState('n')+'" onclick="nav(\'audituri\')">'+kcIco('hash')+'<div class="kl">'+(isEN?'Audits':'Audituri')+'</div><div class="kv">'+audits.length+'</div><div class="ks">'+(isEN?'Avg compliance':'Conformitate medie')+': '+pctOrDash(avgCompl,audits.length,avgCompl+'%')+'</div></div>'+
    '<div class="kc'+kcState('n')+'" onclick="nav(\'instruire\')">'+kcIco('hash')+'<div class="kl">'+(isEN?'Trainings':'Instruiri')+'</div><div class="kv">'+trains.length+'</div><div class="ks">'+(isEN?'Staff trained':'Personal instruit')+': '+(trCov.pct===null?'—':indFmt(trCov.pct,'%')+' ('+trCov.trained+'/'+trCov.target+')')+'</div></div>'+
  '</div></div>';
  _cut('audKpi');
  // Panoul „Documente si capacitate” (doar in „Situatia”; dashboard 14.12.2026, PLAN_DASH). Pana atunci era „Perioada aceasta” (0.34, 51): fereastra
  // 30/60/90 cu termenele si planificarile (aceleasi ca lista „Evenimente” de pe „Astazi”), documentele expirate (si in caseta de alerte),
  // ATP / proteine / UV (si in „Autocontrol pe metode”). Au ramas cele doua randuri care nu apar altundeva. Fiecare rand pastreaza cheia lui din
  // „Personalizeaza” (docsKpi, kpi pentru paturi); panoul dispare doar cand ambele sunt ascunse (dashPanelRefresh).
  const _row=o=>'<div class="dp-row'+(_dw[o.dw]===false?' hidden':'')+'" data-dw="'+o.dw+'">'+
    '<span class="dp-dot"></span><span class="dp-l">'+o.l+'</span><span class="dp-v">'+o.v+'</span>'+
    '<a href="#" class="dp-go" onclick="nav('+_jsArg(o.go)+');return false">'+(isEN?'see':'vezi')+'</a></div>';
  const _rows=[
    _row({dw:'docsKpi',l:isEN?'Valid documents':'Documente valabile',v:docsValid,go:'documente'}),
    _row({dw:'kpi',l:isEN?'Weighted beds ('+y+')':'Paturi ponderate ('+y+')',v:wb.toFixed(0),go:'config'})
  ].join('');
  h+='<div class="pn dash-section dp-panel" id="dash-docsKpi-wrap"><div class="ph"><h3>'+(isEN?'Documents and capacity':'Documente si capacitate')+'</h3></div><div class="pb">'+
    '<div class="dp-rows">'+_rows+'</div></div></div>';
  _cut('docsKpi');
  // 7. Charts IAAM/Auto
  h+='<div class="dash-section'+(_dw.charts===false?' hidden':'')+'" data-dw="charts"><div class="cr">'+
    '<div class="cb"><h4>'+T('ch_iaam_lunar')+'</h4><div class="cc"><canvas id="c1"></canvas></div>'+
    '<div id="c1-legend" class="dshl-fs11-ctxtL-p6_10-lh15">'+
    '<span class="dshl-cinfo-b600">— — —</span> '+(CFG.lang==='en'?'Mean':'Medie')+' · '+
    '<span class="dshl-calarm-b600">· · · · ·</span> '+(CFG.lang==='en'?'Upper control limit — above = statistical alarm':'Limita superioara de control — peste = alarma statistica')+
    '</div></div>'+
    '<div class="cb"><h4>'+T('ch_auto_conf')+'</h4><div class="cc"><canvas id="c2"></canvas></div></div>'+
  '</div></div>';
  _cut('charts');
  // Charts Deseuri/Sectii
  h+='<div class="dash-section'+(_dw.desChart===false?' hidden':'')+'" data-dw="desChart"><div class="cr">'+
    '<div class="cb"><h4>'+T('ch_deseuri_lunar')+'</h4><div class="cc"><canvas id="c3"></canvas></div></div>'+
    '<div class="cb"><h4>'+T('ch_iaam_sectii')+'</h4><div class="cc"><canvas id="c4"></canvas></div></div>'+
  '</div></div>';
  _cut('desChart');
  // 8. Activity feed
  const actLog=getActivityLog();
  h+='<div class="dash-section'+(_dw.activity===false?' hidden':'')+'" data-dw="activity">';
  if(actLog.length>0){
    h+='<div class="dash-activity"><strong>'+(isEN?'Recent Activity':'Activitate Recenta')+'</strong>';
    actLog.slice(0,5).forEach(a=>{
      const t=new Date(a.time);const tStr=String(t.getDate()).padStart(2,'0')+'.'+String(t.getMonth()+1).padStart(2,'0')+' '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
      h+='<div class="act-item"><span class="act-time">'+tStr+'</span><span class="act-text">'+a.text+'</span></div>';
    });
    h+='</div>';
  }
  h+='</div>';
  _cut('activity');
  // 0.34 (50) - doua vederi. „Astazi”: alertele, calendarul cu „Upcoming” pe Azi, fereastra 30/60/90, cardurile anului, restul.
  // „Situatia”: alertele, cei 5 indicatori-cheie (calculati doar aici, prin functiile Raportului Anual), „HAI — monthly”, calendarul,
  // restul in ordinea veche. Indicatorii au data-dw="kpi": „Personalizeaza” ii ascunde cu cardurile principale, ca pana acum.
  if(dashView()==='situatia')S.key=await dashKeyIndicators(y,isEN);
  if(dashView()==='azi')S.todo=await dashTodoHTML(y,isEN,_dw.todo===false);
  if(dashView()==='sectie')S.sectie=await dashSecHTML(y,isEN);
  h=_pre+dashSectionOrder(dashView()).map(k=>S[k]||'').join('');
  el.innerHTML=h;
  dashPanelRefresh();
  // Store chart data for lazy init
  A._dashChartData={ibm,conf,totP,dbm,ia,MO,y};
  // Build charts if visible
  if(_dw.charts!==false||_dw.desChart!==false)initDashCharts();
  // Build notifications
  buildNotifications();
  // Mini-calendar
  if(_dw.miniCal!==false){const mc=document.getElementById('dash-mini-cal');if(mc)renderDashCalendar().then(html=>{mc.innerHTML=html})}
}
// 1.0 G5-d (planul §11, punctul 4) - alarmele: instantele depasite ale aceluiasi sablon (`_parent` = `_parentName`, cel putin doua)
// devin un singur rand „<sablon> — N depasite (cel mai vechi: ZZ.LL.AAAA)”, pus in locul primei instante, cu legatura spre cea mai veche
// (Termene deschide grupul sablonului si o evidentiaza). Un termen fara sablon, o singura instanta, documentele si avizele raman randuri proprii.
// Aceeasi functie pentru caseta de alarme a dashboard-ului si pentru clopotel (ui.js), deci clopotelul numara randurile listei: un sablon
// cu N termene depasite conteaza o data. Pura: elementele {text, link, _dlId, _parent, _due, …}.
function dashAlarmRows(items,isEN){
  var by={};(items||[]).forEach(function(u){if(u&&u._parent)(by[u._parent]=by[u._parent]||[]).push(u)});
  var done={},out=[];
  (items||[]).forEach(function(u){
    var g=u&&u._parent?by[u._parent]:null;
    if(!g||g.length<2){out.push(u);return}
    if(done[u._parent])return;done[u._parent]=true;
    var old=g.slice().sort(function(a,b){return String(a._due||'')<String(b._due||'')?-1:String(a._due||'')>String(b._due||'')?1:0})[0];
    out.push({icon:u.icon,link:u.link,urgent:u.urgent,kind:u.kind,_dlId:old._dlId,_parent:u._parent,_group:g.length,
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
      const lc=pal('chart-text');
      var isEN=CFG.lang==='en';
      // v13.50 - fiecare eticheta pe alta poziorizontala (start/end/center) ca sa nu se suprapuna
      // nici cand valorile sunt apropiate. In cazul degenerat desenam DOAR media.
      spcAnnotations.meanLine={type:'line',yMin:spc.mean,yMax:spc.mean,borderColor:pal('info'),borderWidth:2,borderDash:[6,4],
        label:{display:true,content:(isEN?'Mean':'Medie')+': '+spc.mean,position:'start',backgroundColor:pal('info-bg'),color:pal('info'),font:{size:PAL_FONT.small}}};
      if(spc.degenerate){
        // variatie zero intre luni → limitele coincid cu media si nu au valoare informativa
        spcAnnotations.meanLine.label.content=(isEN?'Mean':'Medie')+': '+spc.mean+(isEN?' (no variation — control limits N/A)':' (variatie zero — limite inaplicabile)');
      }else{
        spcAnnotations.uclLine={type:'line',yMin:spc.ucl,yMax:spc.ucl,borderColor:pal('alarm'),borderWidth:2,borderDash:[4,4],
          label:{display:true,content:(isEN?'Upper limit':'Limita sup.')+': '+spc.ucl,position:'end',backgroundColor:pal('alarm-bg'),color:pal('alarm'),font:{size:PAL_FONT.small}}};
        if(spc.lcl>0)spcAnnotations.lclLine={type:'line',yMin:spc.lcl,yMax:spc.lcl,borderColor:pal('ok'),borderWidth:2,borderDash:[4,4],
          label:{display:true,content:(isEN?'Lower limit':'Limita inf.')+': '+spc.lcl,position:'center',backgroundColor:pal('ok-bg'),color:pal('ok'),font:{size:PAL_FONT.small}}};
      }
    }
    // 0.34 (56) - fara canvas gol (si fara legenda mediei / limitei sub o caseta goala)
    const _c1ok=chartOrEmpty('c1',chartHasData(_mi.data)),_c1lg=document.getElementById('c1-legend');if(_c1lg)_c1lg.style.display=_c1ok?'':'none';
    if(_c1ok)A.charts.c1=new Chart(document.getElementById('c1'),{type:'bar',data:{labels:monthInProgressLabels(d.MO,_mi.cur,_isEN),datasets:[{label:CFG.lang==='en'?'Cases':'Cazuri',data:_mi.data,backgroundColor:bgColors,borderColor:brdColors,borderWidth:1}]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{beginAtZero:true,title:palAxis(_isEN?'Cases':'Cazuri'),ticks:{precision:0,color:tc}},x:{ticks:{color:tc}}},plugins:{legend:{display:false},annotation:{annotations:spcAnnotations}}}});
    A._spcData=spc;
    if(!A.charts.c2&&chartOrEmpty('c2',d.totP>0))A.charts.c2=new Chart(document.getElementById('c2'),{type:'doughnut',data:{labels:[T('ch_conforme'),T('ch_neconforme')],datasets:[{data:[d.conf,d.totP-d.conf],backgroundColor:[pal('ok'),pal('warn')]}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:tc}}}}});
  }
  if(widgetVisible('desChart')&&document.getElementById('c3')&&!A.charts.c3){
    // 0.32 (44) - o suma lunara (kg) e o cantitate, deci bare, ca „HAI — monthly”; inainte arie. Luna in curs: bara mai deschisa.
    const _md=monthInProgress(d.dbm,d.y);
    if(chartOrEmpty('c3',chartHasData(_md.data)))A.charts.c3=new Chart(document.getElementById('c3'),{type:'bar',data:{labels:monthInProgressLabels(d.MO,_md.cur,CFG.lang==='en'),datasets:[{label:'kg',data:_md.data,
      backgroundColor:_md.data.map((v,i)=>palA(pal('neutral'),i===_md.cur?.3:.75)),borderColor:pal('neutral'),borderWidth:1}]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{beginAtZero:true,title:palAxis('kg'),ticks:{color:tc}},x:{ticks:{color:tc}}},plugins:{legend:{display:false}}}});
    const sc={};d.ia.forEach(r=>{const sn=rSec(r.section_attribution||r.section);sc[sn]=(sc[sn]||0)+1});
    if(chartOrEmpty('c4',Object.keys(sc).length>0))
      A.charts.c4=new Chart(document.getElementById('c4'),{type:'bar',data:{labels:Object.keys(sc),datasets:[{label:CFG.lang==='en'?'Cases':'Cazuri',data:Object.values(sc),backgroundColor:palA(pal('neutral'),.53),borderColor:pal('neutral'),borderWidth:1}]},options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',scales:{x:{beginAtZero:true,title:palAxis(CFG.lang==='en'?'Cases':'Cazuri'),ticks:{precision:0,color:tc}},y:{ticks:{color:tc}}},plugins:{legend:{display:false}}}});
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
  steps.push({k:'iaam',ok:st.iaam,t:isEN?'The first HAI case.':'Primul caz IAAM.',a:isEN?'New case':'Caz nou',go:'iaam'});
  steps.push({k:'lab',ok:st.lab,t:isEN?'The first laboratory import (the local antibiogram and the XDR alerts are built from it).':'Primul import de laborator (din el se fac antibiograma locala si alertele XDR).',
    a:isEN?'Import Laboratory Data':'Import Date Laborator',go:'lab'});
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
      ['kpi',ico('chart-column','solo'),isEN?'Key indicators and year cards':'Indicatori-cheie si cardurile anului'],
      ['acMethods',ico('circle-check','solo'),isEN?'Quality control by method':'Autocontrol pe metode'],   // 0.43 (K1)
      ['audKpi',ico('circle-check','solo'),isEN?'Audits & Trainings':'Audituri & Instruiri'],
      ['docsKpi',ico('calendar','solo'),isEN?'Documents and capacity':'Documente si capacitate']
    ]},
    {title:isEN?'Charts':'Grafice',items:[
      ['charts',ico('trending-up','solo'),isEN?'HAI / Quality control':'IAAM / Autocontrol'],
      ['desChart',ico('clipboard-list','solo'),isEN?'Waste / Sections':'Deseuri / Sectii']
    ]}
  ];
  if(v==='sectie')return [];   // 15.12.2026: vederea „Pe sectie” are o singura sectiune, deci nimic de ascuns (butonul nu apare)
  return [
    {title:isEN?'To do':'De lucru',items:[['todo',ico('clipboard-list','solo'),isEN?'To do':'De lucru']]},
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
  return v==='situatia'?['key','charts','kpi','audKpi','docsKpi','desChart']
    :v==='sectie'?['sectie']:['alerts','todo','miniCal','activity'];
}
async function dashOrder(v){CFG.dash_view=v==='situatia'||v==='sectie'?v:'azi';await saveCfg();render()}
// Cei 5 indicatori-cheie din „Situatia”. Fiecare din functiile paginii lui sau ale Raportului Anual (nu calcul nou); comparatia pe
// ACEEASI perioada din anul trecut (regula 0.7), cu zilele-pacient si consumul acelor luni (D7). PPS fara comparatie (ancheta punctuala).
async function dashKeyIndicators(y,isEN){
  const d=await collectAllData(y),lm=d.lm,ia=iaamRateCases(d.ia),pia=iaamRateCases(d.pIaP);
  const vs=' vs '+(lm<12?periodLabel(1,Math.max(lm,1))+' ':'')+(y-1);
  // 1.0 G3 (N2 ii): rata IAAM pe lunile cu zile-pacient (d.iaR, d.haP), comparata cu ACELEASI luni din anul trecut (zilele-pacient ale lor)
  const iaRt=d.iaR?iaamRateCases(d.iaR):ia,hm=(d.haP&&!d.haP.none)?d.haP.months:null;
  const vsH=' vs '+(d.iaPer?d.iaPer+' ':(lm<12?periodLabel(1,Math.max(lm,1))+' ':''))+(y-1);
  // 1.2 (verificarea de ansamblu): sageata ratei doar pe lunile cu zile-pacient in AMBII ani, si doar cand anul trecut are cazuri inregistrate
  const haPv=await getHospitalActivity(y-1),hmP=hm?hm.filter(m=>{const mo=haPv.months[m-1];return mo&&+mo.omzile>0}):[];
  let pDaysH=0,cDaysH=0;for(const m of hmP){pDaysH+=await getOmZileForPeriod(y-1,m,m)||0;cDaysH+=await getOmZileForPeriod(y,m,m)||0}
  const _hAll=hm&&hmP.length===hm.length,vsR=_hAll?vsH:' vs '+haMonthsLabel(hmP)+' '+(y-1);
  const days=_zilePacient(d.omZile,d.de);
  const rate=ratePer1000(iaRt.length,days),pRate=iaamRateCases(d.pIa).length&&hmP.length?ratePer1000(haInMonths(pia,hmP).length,pDaysH):null,cRate=_hAll?rate:ratePer1000(haInMonths(iaRt,hmP).length,cDaysH);
  const mdS=iaamMdrStats(ia),pMdS=iaamMdrStats(pia);   // 1.2: din cazurile cu germeni care pot fi MDR
  const conf=d.au.filter(p=>p.result==='conform').length,pConf=d.pAuP.filter(p=>p.result==='conform').length;
  const mx=buildConsumMatrix(d.atb,y,null,null,null,null).totals;
  // 1.2: % Access pe lunile cu consum in ambii ani (dddAccessYoY, ca pagina Consum)
  const _ml=[];for(let i=1;i<=lm;i++)_ml.push(i);
  const aX=dddAccessYoY(await ga('atb_consum'),y,_ml),vsA=' vs '+(aX.months.length===12?'':haMonthsLabel(aX.months)+' ')+(y-1),vsQ=' vs '+(d.pAuLabel||(y-1));
  const pp=ppsTotals(d.pps);
  const pct=(n,dd)=>dd>0?n/dd*100:null;
  // sageata: sensul + diferenta, aceeasi clasa ca pe cardurile anului (up-good / up-bad ...); fara una din valori, nimic
  const tr=(cur,prev,lessIsBetter,dec,unit,lbl)=>{
    if(cur==null||prev==null)return '';
    const V=lbl||vs,diff=Math.round((cur-prev)*Math.pow(10,dec))/Math.pow(10,dec);
    if(diff===0)return '<div class="kpi-trend neutral">='+V+'</div>';
    const up=diff>0,cls=up?(lessIsBetter?'up-bad':'up-good'):(lessIsBetter?'down-good':'down-bad');
    return '<div class="kpi-trend '+cls+'">'+(up?'&#8593;':'&#8595;')+' '+fnd(Math.abs(diff),dec)+(unit||'')+V+'</div>';
  };
  const qc=pct(conf,d.au.length),pqc=pct(pConf,d.pAuP.length);
  const acc=mx.j01DDD>0?mx.pctAccess:null;
  // fiecare card scris intreg (testul 47g: kcState in clasa, glifa cardului chiar inaintea etichetei)
  const tail=(ks,trend)=>'</div>'+(ks?'<div class="ks">'+ks+'</div>':'')+trend+'</div>';
  return '<div class="dash-section'+(widgetVisible('kpi')?'':' hidden')+'" data-dw="kpi"><div class="dash-key-t">'+(isEN?'Key indicators':'Indicatori-cheie')+' '+y+'</div><div class="kg dash-key">'+
    // 1.0+ J3 - „IAAM / 1000 zile-pacient” e cardul plin al vederii „Situatia” (coloana „Principal”, aprobat de user la 03.12.2026); neutru
    '<div class="kc'+kcState('n')+' k-main" onclick="nav(\'iaam\')">'+kcIco('activity')+'<div class="kl">'+(isEN?'HAI / 1000 patient-days':'IAAM / 1000 zile-pacient')+'</div><div class="kv">'+(rate==null?nd():fnd(rate,2))+
      tail(iaRt.length+' / '+(days>0?fn(days):'—'),tr(cRate,pRate,true,2,'',vsR))+
    '<div class="kc'+kcState('n')+'" onclick="nav(\'iaam\')">'+kcIco('percent')+'<div class="kl">'+(isEN?'MDR (HAI cases)':'MDR (cazuri IAAM)')+'</div><div class="kv">'+pctOrDash(mdS.mdr,mdS.elig)+
      tail(mdS.mdr+' / '+mdS.elig+(isEN?' that can be MDR':' care pot fi MDR'),tr(mdS.pct,pMdS.pct,true,1,' pp',vsH))+
    '<div class="kc'+kcState(qc>=80?'ok':qc>=60?'av':'al',qc,d.au.length)+'" onclick="nav(\'autocontrol\')">'+kcIco('circle-check')+'<div class="kl">'+(isEN?'Quality control conformity — microbiological':'Conformitate autocontrol — microbiologic')+'</div><div class="kv">'+pctOrDash(conf,d.au.length)+
      tail(conf+' / '+d.au.length,tr(qc,pqc,false,1,' pp',vsQ))+
    await dashAcMethodsCard(y,d.au,isEN)+
    // 1.0 G3-d (b2): cardul „% Access” neutru — verdele la ≥ 60 % (tinta fara document) a iesit
    '<div class="kc'+kcState('n')+'" onclick="nav(\'consum_atb\')">'+kcIco('percent')+'<div class="kl">'+(isEN?'% Access (DDD J01 and AWaRe non-J01)':'% Access (DDD J01 si AWaRe non-J01)')+'</div><div class="kv">'+(acc==null?nd():fnd(acc,1)+'%')+
      tail('',tr(aX.cur,aX.prev,false,1,' pp',vsA))+
    '<div class="kc'+kcState('n')+'" onclick="nav(\'pps\')">'+kcIco('percent')+'<div class="kl">'+(isEN?'HAI prevalence (PPS)':'Prevalenta IAAM (PPS)')+'</div><div class="kv">'+pctOrDash(pp.hai,pp.pat)+
      tail(pp.pat>0?pp.hai+' / '+pp.pat:'','')+
  '</div></div>';
}

// 0.43 (K1) - cardul „Autocontrol pe metode” din „Situatia”, sub conformitatea microbiologica: un rand pe metoda (AC_FAMS), probele si
// conformitatea din acFamCount (aceeasi functie ca pagina Autocontrol, Analiza multianuala si Word-urile), fara total intre metode; un rand fara
// probe arata „—” (nd), nu 0 %; punctul de avertisment doar la NC > 0; click pe rand = fila metodei (_acGoFam). Cheia in „Personalizeaza”: acMethods.
async function dashAcMethodsRows(y,au){
  var at=await ga('atp'),uv=(await ga('uvcheck')).filter(function(r){return r.year===y});
  var src={micro:au,atp:at.filter(function(r){return r.year===y&&atpTestType(r)==='atp'}),prot:at.filter(function(r){return r.year===y&&atpTestType(r)==='protein'}),uv:uv};
  return AC_FAMS.map(function(k){var c=acFamCount(k,src[k]);return {k:k,n:c.n,nc:c.nc,pct:c.n?c.pct:null}});
}
async function dashAcMethodsCard(y,au,isEN){
  var rows=await dashAcMethodsRows(y,au);
  return '<div class="kc'+kcState('n')+' kc-acm'+(widgetVisible('acMethods')?'':' hidden')+'" data-dw="acMethods">'+kcIco('circle-check')+'<div class="kl">'+(isEN?'Quality control by method':'Autocontrol pe metode')+'</div><div class="acm-rows">'+
    rows.map(function(r){var st=r.nc>0?'av':'';
      return '<div class="dp-row acm-row'+(st?' dp-'+st:'')+'" onclick="_acGoFam('+_jsArg(r.k)+')" title="'+esc(_acFamName(r.k,isEN))+'"><span class="dp-dot">'+(st?icoDot('warn'):'')+'</span><span class="dp-l">'+esc(_acFamName(r.k,isEN))+'</span>'+
        '<span class="dp-v">'+(r.pct===null?nd():fnd(r.pct,1)+' %')+'</span><span class="dp-x">'+r.n+' '+_acFamUnit(r.k,isEN)+'</span></div>'}).join('')+'</div></div>';
}

// 0.34 (51) - panoul „Perioada aceasta” se ascunde doar cand toate randurile lui sunt ascunse din „Personalizeaza”.
function dashPanelRefresh(){
  // 15.12.2026: doar panoul „Documente si capacitate” (randuri cu chei); „De lucru” are clasa dp-panel, dar se ascunde intreg prin cheia lui
  var p=document.getElementById('dash-docsKpi-wrap');if(!p)return;
  var rows=[].slice.call(p.querySelectorAll('.dp-row'));
  p.classList.toggle('hidden',!rows.some(function(r){return !r.classList.contains('hidden')}));
}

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
    if(open.length)rows.push({k:'focare',st:late?'al':'av',n:open.length,go:'focare',l:isEN?'Open outbreak: measures not finished':'Focar deschis: masuri nefinalizate',sub:late?(isEN?late+' past the deadline':late+' cu termenul depasit'):''})}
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
async function dashTodoHTML(y,isEN,hidden){
  const now=new Date(),q=y===now.getFullYear()?Math.ceil((now.getMonth()+1)/3):0;
  const rows=dashTodoFrom({iaam:(await ga('iaam')).filter(r=>r.year===y),outbreaks:await ga('outbreaks'),alerts:await ga('ipc_registry'),ha:await getHospitalActivity(y),
    deseuri:(await ga('deseuri')).filter(r=>r.year===y),atb:(await ga('atb_consum')).filter(r=>r.year===y),auto:(await ga('autocontrol')).filter(r=>r.year===y),secs:CFG.sections||[]},y,monthsComplete(y),q,isEN);
  const dot={al:'alarm',av:'warn','':'info'};
  const body=rows.length?'<div class="dp-rows">'+rows.map(o=>'<div class="dp-row'+(o.st?' dp-'+o.st:'')+'" data-todo="'+o.k+'"><span class="dp-dot">'+icoDot(dot[o.st])+'</span>'+
      '<span class="dp-l">'+o.l+(o.sub?'<span class="dp-sub">'+esc(o.sub)+'</span>':'')+'</span><span class="dp-v">'+o.n+(o.of?'/'+o.of:'')+'</span>'+
      '<a href="#" class="dp-go" onclick="nav('+_jsArg(o.go)+');return false">'+(isEN?'open':'deschide')+'</a></div>').join('')+'</div>'
    :'<div class="dp-none">'+(isEN?'Nothing open in the data of '+y+'.':'Nimic deschis in datele anului '+y+'.')+'</div>';
  return '<div class="pn dash-section dp-panel dp-todo'+(hidden?' hidden':'')+'" data-dw="todo"><div class="ph"><h3>'+(isEN?'To do':'De lucru')+'</h3>'+
    '<span class="dp-hint">'+(isEN?'what the data show is still open':'ce arata datele ca a ramas deschis')+'</span></div><div class="pb">'+body+'</div></div>';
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
  const aud=(d.audits||[]).filter(r=>r.section===secId),audN=aud.filter(r=>r.compliance_pct!=null&&r.compliance_pct!=='');
  const last=ia.slice().sort((a,b)=>String(b.date_confirmed||'').localeCompare(String(a.date_confirmed||''))).slice(0,5);
  return {cases:ia.length,out:ia.length-inM.length,months:M.length,of:lm,pd:pd||null,rate:pd?ratePer1000(inM.length,pd):null,
    ddd:ddd,ddd100:dp.pd&&ac.length?ddd/dp.pd*100:null,dddMonths:dp.months.length,aud:aud.length,audAvg:audN.length?audN.reduce((t,r)=>t+(+r.compliance_pct),0)/audN.length:null,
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
    '<select class="dash-sec-sel" aria-label="'+(isEN?'Ward':'Sectia')+'" onchange="dashSecPick(this.value)">'+secOptsGrouped(id)+'</select></div><div class="pb">';
  h+='<div class="kg">'+
    '<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">'+(isEN?'HAI cases':'Cazuri IAAM')+'</div>'+kv(R.cases,String(y))+
    '<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">'+(isEN?'HAI / 1000 patient-days':'IAAM / 1000 zile-pacient')+'</div>'+kv(R.rate==null?nd():fnd(R.rate,2),
      R.pd?fn(R.pd)+(isEN?' patient-days':' zile-pacient')+part+(R.out?(isEN?' · '+R.out+' cases outside these months':' · '+R.out+' cazuri in afara acestor luni'):''):(isEN?'no patient-days entered':'fara zile-pacient introduse'))+
    '<div class="kc'+kcState('n')+'">'+kcIco('percent')+'<div class="kl">'+(isEN?'Bed occupancy':'Ocuparea paturilor')+'</div>'+kv(occ.pct==null?nd():fnd(occ.pct,1)+'%',occ.n&&occ.n<occ.of?'('+occ.n+(isEN?' of ':' din ')+occ.of+(isEN?' months)':' luni)'):'')+
    '<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">'+(isEN?'DDD / 100 patient-days':'DDD / 100 zile-pacient')+'</div>'+kv(R.ddd100==null?nd():fnd(R.ddd100,1),R.ddd100==null?'':fn(Math.round(R.ddd))+' DDD'+partD)+
    '<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">'+(isEN?'IPC audits':'Audituri IPC')+'</div>'+kv(R.aud,R.audAvg==null?'':(isEN?'mean compliance ':'conformitate medie ')+fnd(R.audAvg,1)+'%')+
    '<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">'+(isEN?'Training sessions':'Instruiri')+'</div>'+kv(R.trainings,'')+'</div>';
  const fams=await _acHomeFams([{id:id}],{whole:true,year:y});
  h+='<h4 class="dash-sec-h">'+(isEN?'Self-inspection in '+y:'Autocontrol in '+y)+'</h4><div class="dp-rows acm-rows">'+fams.map(f=>{const c=_acSecCount(f,id);
    return '<div class="dp-row acm-row'+(c&&c.bad?' dp-al':'')+'" onclick="_acGoFam('+_jsArg(f.k)+')"><span class="dp-dot">'+icoDot(!c?'nodata':c.bad?'alarm':'ok')+'</span>'+
      '<span class="dp-l">'+_acFamName(f.k,isEN)+'</span><span class="dp-sub dp-sub-r">'+(c?_acCountTxt(c)+' · '+(isEN?'last ':'ultimul ')+fmtDate(c.last):(isEN?'not tested':'netestat'))+'</span></div>'}).join('')+'</div>';
  h+='<h4 class="dash-sec-h">'+(isEN?'Latest HAI cases':'Ultimele cazuri IAAM')+'</h4>';
  h+=R.last.length?'<table class="dt"><thead><tr><th>'+(isEN?'Confirmed':'Confirmat')+'</th><th>'+(isEN?'Patient':'Pacient')+'</th><th>'+(isEN?'Type':'Tip')+'</th><th>'+(isEN?'Organism':'Germen')+'</th></tr></thead><tbody>'+
    R.last.map(r=>'<tr class="dash-sec-row" onclick="editIAAM('+_jsArg(r.id)+')"><td>'+fmtDate(r.date_confirmed)+'</td><td>'+esc(r.patient_initials||'')+'</td><td>'+esc(iaamCatCode(r))+'</td><td>'+esc((r.germeni&&r.germeni.length?r.germeni[0].name:r.organism)||'—')+'</td></tr>').join('')+'</tbody></table>'
    :'<div class="dp-none">'+(isEN?'No HAI cases in this ward in '+y+'.':'Niciun caz IAAM in aceasta sectie in '+y+'.')+'</div>';
  return h+'</div></div>';
}
