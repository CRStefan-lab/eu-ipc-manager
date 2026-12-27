// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Deseuri Medicale
// ═════════════════════════════════════════════════════════════

// DESEURI MODULE
// ═══════════════════════════════════════════════════════════════
// 0.40 M1 - nota nationala a codurilor 18 01 08* / 18 01 09 (medicamentele de la populatie) se alege la afisare, dupa
// methodOf('wasteNationalNotes'), nu la crearea configurarii: nicio regula citita la incarcare. Nota salvata (editia RO, sau scrisa de
// spital) ramane cum e; in editia cu profil, un cod standard fara nota o primeste in limba interfetei, cu autoritatea din profil.
function wasteNatNote(w){
  if(!w||methodOf('wasteNationalNotes')===false)return '';
  if(w.note_populatie)return w.note_populatie;
  if(!w.standard||(w.code!=='18 01 08*'&&w.code!=='18 01 09'))return '';
  return CFG.lang==='en'?'Quantities collected from the public are reported separately to '+cpv('authorities.publicHealthDir')+' (Instruction 6.226/2024)'
    :'Cantitatile de la populatie se raporteaza separat catre '+phDir('n')+' (Instructiunea 6.226/2024)';
}
// 1.2 (verificarea de ansamblu) - kg pe zi-pacient si kg pe pacient externat: doar lunile care au si cantitati, si numitorul (pana acum cantitatile
// unei parti din an se imparteau la zilele-pacient ale tuturor lunilor introduse, sau invers). recs = inregistrarile de deseuri (orice an), ha =
// getHospitalActivity(y), ms = perioada (implicit anul), active = doar codurile active (paginile; rapoartele numara toate codurile, ca pana acum).
// {perDay, perExt (null fara numitor), months, omz, ext, out = lunile cu cantitati, dar fara zile-pacient}
function wasteRates(recs,ha,y,ms,active){
  var R={kg:0,omz:0,kgX:0,ext:0,months:[],out:[]},wc=(CFG.waste_codes||[]).filter(function(w){return !active||w.active!==false}),by={};
  (recs||[]).forEach(function(r){if(+r.year===+y)by[+r.month]=(by[+r.month]||0)+wc.reduce(function(a,w){return a+(+r[w.id]||0)},0)});
  (ms||[1,2,3,4,5,6,7,8,9,10,11,12]).forEach(function(m){if(!(by[m]>0))return;var mo=((ha&&ha.months)||[])[m-1]||{};
    if(+mo.omzile>0){R.months.push(m);R.kg+=by[m];R.omz+=+mo.omzile}else R.out.push(m);
    if(+mo.externati>0){R.kgX+=by[m];R.ext+=+mo.externati}});
  R.perDay=R.omz>0?R.kg/R.omz:null;R.perExt=R.ext>0?R.kgX/R.ext:null;return R;
}
// 1.2 (povestea pe pagini, 19.12.2026) - in locul cardurilor Total / kg la 1000 zile / kg pe pacient externat: lunile anului pana la ultima
// luna cu cantitati, fata de ACELEASI luni din anul trecut (regula 0.7); kg pe zi-pacient pe aceleasi luni (zilele-pacient din Statistici),
// deseurile periculoase (codurile cu „*”), luna cu cele mai multe deseuri, lunile fara cantitati. Se rescrie pe loc dupa fiecare camp
// (_desRefreshTotals), fara render.
async function _desStoryHTML(isEN){
  var E=isEN,y=A.year,wc=(CFG.waste_codes||[]).filter(function(w){return w.active!==false});
  var recs=await ga('deseuri'),byY=function(yy){var o={};recs.forEach(function(r){if(r.year===yy)o[r.month]=r});return o},cM=byY(y),pM=byY(y-1);
  var mt=function(o,m,f){var r=o[m];if(!r)return 0;var t=0;wc.forEach(function(w){if(!f||f(w))t+=+r[w.id]||0});return t};
  // 1.2 (verificarea de ansamblu): W = lunile cu cantitati; rata pe lunile care au si zile-pacient (M), comparatia pe aceleasi luni din anul trecut,
  // doar cand au si acolo ambele cifre; o luna fara una din cifre iese din amandoua partile si se spune (regula ratei IAAM, haPeriod)
  var haC=(await getHospitalActivity(y)).months||[],haP=(await getHospitalActivity(y-1)).months||[];
  var W=[];for(var m=1;m<=12;m++)if(mt(cM,m)>0)W.push(m);
  if(!W.length)return '';
  var hv=function(h,m,k){return +((h[m-1]||{})[k])||0},sum=function(o,ms,f){var t=0;ms.forEach(function(m){t+=mt(o,m,f)});return t},sumH=function(h,ms,k){var t=0;ms.forEach(function(m){t+=hv(h,m,k)});return t};
  var M=W.filter(function(m){return hv(haC,m,'omzile')>0}),out=W.filter(function(m){return !(hv(haC,m,'omzile')>0)});
  var WP=W.filter(function(m){return mt(pM,m)>0}),MP=M.filter(function(m){return mt(pM,m)>0&&hv(haP,m,'omzile')>0}),sameW=WP.length===W.length,sameM=M.length>0&&MP.length===M.length;
  var X=W.filter(function(m){return hv(haC,m,'externati')>0}),ext=sumH(haC,X,'externati'),gx=sum(cM,X);
  var per=monthsYearLabel(M.length?M:W,y),perW=monthsYearLabel(W,y),perWP=monthsYearLabel(W,y-1),perMP=monthsYearLabel(M,y-1);
  var dang=function(w){return String(w.code||'').indexOf('*')>=0};
  var gt=sum(cM,W),gp=sum(pM,W),dg=sum(cM,W,dang),rt=function(o,h,ms){return ms.length?sum(o,ms)/sumH(h,ms,'omzile'):null};
  var kd=rt(cM,haC,M),kdP=sameM?rt(pM,haP,M):null,tr=stTrend(kd,kdP,'rel','down',E,2),trT=sameW?stTrend(gt,gp,'rel','down',E,1):null;
  var kg=function(v){return fnd(v,1)+' kg'};
  var title=(E?'Medical waste in '+per+': ':'Deseurile medicale in '+per+': ')+
    (kd!=null?stW(tr?tr.cls:'b',fnd(kd,2)+' kg')+(E?' per patient-day':' pe zi-pacient')+(tr?', '+tr.word+(tr.d?' ('+fnd(kdP,2)+')':''):'')
      :stW('b',kg(gt))+(E?' (patient-days missing)':' (lipsesc zilele-pacient)'));
  var P=[];
  // (1) cantitatea, fata de aceleasi luni din anul trecut, si partea periculoasa
  P.push((E?'<b>'+kg(gt)+'</b> collected':'S-au colectat <b>'+kg(gt)+'</b>')+(perW!==per?' in '+perW:'')+(sameW?' ('+kg(gp)+' in '+perWP+')':'')+
    (dg>0?(E?', of which '+stW('b',kg(dg)+' hazardous')+' ('+stPct(dg,gt)+')':', din care '+stW('b',kg(dg)+' periculoase')+' ('+stPct(dg,gt)+')'):'')+'.');
  // (2) luna cu cele mai multe deseuri
  var top=0,tm=0;W.forEach(function(k){var v=mt(cM,k);if(v>top){top=v;tm=k}});
  if(W.length>1)P.push((E?'The month with the most waste: ':'Luna cu cele mai multe deseuri: ')+stW('b',periodLabel(tm,tm))+' ('+kg(top)+').');
  // (3) lunile incheiate fara nicio cantitate (luna in curs nu e o lipsa: cantitatile se scriu la sfarsitul ei)
  var miss=[];for(var q=1;q<=monthsComplete(y);q++)if(!(mt(cM,q)>0))miss.push(q);
  if(miss.length)P.push(stW('wn',(E?'No quantities for ':'Lipsesc cantitatile pentru ')+haMonthsLabel(miss)+' '+y)+(E?': they are not in the totals or the comparison.':': nu intra in totaluri si in comparatie.'));
  // (4) lunile cu cantitati, dar fara zile-pacient; comparatia pe lunile comune, cand anul trecut nu are toate lunile perioadei
  var n4=[];
  if(M.length&&out.length)n4.push(E?'The quantities of '+haMonthsLabel(out)+' '+y+' are not in the kg per patient-day: patient-days are not entered for '+(out.length===1?'that month':'those months')+' yet.'
    :'Cantitatile din '+haMonthsLabel(out)+' '+y+' nu intra in cifra pe zi-pacient: zilele-pacient nu sunt introduse inca pentru '+(out.length===1?'acea luna':'acele luni')+'.');
  if(!sameM&&MP.length)n4.push(yoyPartNote(MP,y,fnd(rt(cM,haC,MP),2)+(E?' kg per patient-day':' kg pe zi-pacient'),fnd(rt(pM,haP,MP),2),E));
  else if(!sameW&&WP.length&&!MP.length)n4.push(yoyPartNote(WP,y,kg(sum(cM,WP)),kg(sum(pM,WP)),E));
  P.push(n4.join(' '));
  // 1.4: lista care se deschide din fiecare cifra (cifra.js)
  var one=function(o,w){var t=0;W.forEach(function(m){t+=+((o[m]||{})[w.id])||0});return t},k1=function(v){return fnd(v,1)};
  var codes=function(f){return cfBars(wc.filter(function(w){return (!f||f(w))&&one(cM,w)>0}).map(function(w){return {l:w.name||w.code,sub:w.name?w.code:'',n:one(cM,w)}}).sort(function(a,b){return b.n-a.n}),{fmt:function(v){return k1(v)+' kg'},w:E?['codes','code']:['coduri','cod']})};
  var byM=function(ms,k,h){return cfBars(ms.map(function(m){var v=mt(cM,m)/hv(h,m,k);return {l:MO[m-1],n:v,v:fnd(v,2)}}))},perX=monthsYearLabel(X.length?X:W,y);
  return stBox({title:title,paras:P,figs:[
    {v:kd!=null?fnd(kd,2):nd(),l:E?'kg per patient-day':'kg pe zi-pacient',st:tr?tr.cls:'',sub:kdP!=null?fnd(kdP,2)+' in '+perMP:'',
      open:kd!=null&&function(){return {t:cfHow(fnd(kd,2)),s:(E?'in ':'pe ')+per+(E?', then month by month':', apoi luna de luna'),
        h:cfCalc([{v:k1(sum(cM,M)),l:'kg'},':',{v:fn(sumH(haC,M,'omzile')),l:E?'patient-days':'zile-pacient'},'=',{v:fnd(kd,2),l:E?'kg per patient-day':'kg pe zi-pacient'}])+byM(M,'omzile',haC)}}},
    {v:fn(Math.round(gt)),l:E?'kg in total':'kg in total',st:trT?trT.cls:'',sub:sameW?fn(Math.round(gp))+' in '+perWP:'',
      open:gt>0&&function(){return {t:E?'What the '+k1(gt)+' kg are':'Din ce sunt cele '+k1(gt)+' kg',s:E?'by waste code':'pe coduri de deseuri',h:codes()}}},
    {v:stPct(dg,gt),l:E?'hazardous':'periculoase',sub:kg(dg),
      open:dg>0&&function(){return {t:cfHow(stPct(dg,gt)),s:E?'the hazardous codes, marked with *':'codurile periculoase, cele cu *',
        h:cfCalc([{v:k1(dg),l:E?'kg hazardous':'kg periculoase'},':',{v:k1(gt),l:'kg in total'},'=',{v:stPct(dg,gt),l:E?'hazardous':'periculoase'}])+codes(dang)}}},
    {v:ext>0?fnd(gx/ext,2):nd(),l:E?'kg per discharged patient':'kg pe pacient externat',sub:ext>0?(E?fn(ext)+' discharges':fn(ext)+(ext===1?' externare':(_roDe(ext)?' de':'')+' externari')):'',
      open:ext>0&&function(){return {t:cfHow(fnd(gx/ext,2)),s:(E?'in ':'pe ')+perX+(E?', then month by month':', apoi luna de luna'),
        h:cfCalc([{v:k1(gx),l:'kg'},':',{v:fn(ext),l:cfW(ext,'discharges','discharge','externari','externare')},'=',{v:fnd(gx/ext,2),l:E?'kg per discharged patient':'kg pe pacient externat'}])+byM(X,'externati',haC)}}}]});
}
// 1.0+ J6b (sistemul J) - pagina Deseuri pe clase des-* (styles.css, „J6b”), aceleasi valori; cardul plin „Total deseuri” (aprobat de user la
// 04.12.2026). Raman pe element doar culorile categoriei (date) pe pastile; dialogul recipientului (wRecipEdit) ramane.
async function rDes(el){
  var isEN=CFG.lang==='en';
  const data=(await ga('deseuri')).filter(r=>r.year===A.year),byM={};data.forEach(r=>{byM[r.month]=r});
  var activeWC=CFG.waste_codes.filter(function(w){return w.active!==false});
  let gt=0;const ct={};activeWC.forEach(w=>{ct[w.id]=0});
  data.forEach(r=>{activeWC.forEach(w=>{const v=+r[w.id]||0;ct[w.id]+=v;gt+=v})});

  // Get hospital activity for KPIs
  var ha=await getHospitalActivity(A.year);
  var totalOmZile=0,totalExt=0;
  ha.months.forEach(function(m){if(m.omzile)totalOmZile+=+m.omzile;if(m.externati)totalExt+=+m.externati});
  // 1.0 G0-c (N9): cu separatoarele limbii (fnd), ca in Statistici; pana la 1.0 toFixed („1355.97” in ambele limbi)
  // 1.2 - rata IAAM / 1000 a iesit de pe aceasta pagina (e in Statistici Spital si pe pagina IAAM)

  // 1.2 (povestea pe pagini) - povestea in locul cardurilor (fara cantitati in an: nimic, tabelul e locul unde se scriu)
  el.innerHTML='<div id="des-story-w">'+(await _desStoryHTML(isEN))+'</div>'+
  (totalOmZile===0?(isEN?'<div class="ib wrn des-mb10">Enter the statistical data in the <a class="des-hl" href="#" onclick="event.preventDefault();nav(\'statistici\')">Hospital Statistics</a> module.</div>':'<div class="ib wrn des-mb10">Introduceti datele statistice in modulul <a class="des-hl" href="#" onclick="event.preventDefault();nav(\'statistici\')">Statistici Spital</a>.</div>'):'')+
  (isEN?'<div class="ib inf">Enter the monthly quantities (kg). Data are saved whenever a field is changed.</div>':'<div class="ib inf">Completeaza cantitatile lunare (kg). Datele se salveaza la modificarea fiecarui camp.</div>')+
  '<div class="pn"><div class="pb des-scroll des-gridwrap">'+
    (isEN?'<table class="dt"><thead><tr><th class="des-mw130">Code</th>':'<table class="dt"><thead><tr><th class="des-mw130">Cod</th>')+MO.map(m=>'<th class="des-r65">'+m+'</th>').join('')+'<th class="des-r80">TOTAL</th></tr></thead><tbody>'+
    activeWC.map(w=>{var _nn=wasteNatNote(w),noteHtml=_nn?'<br><span class="des-warn2" title="'+esc(_nn)+'">'+ico('triangle-alert')+esc(_nn)+'</span>':'';return '<tr><td><strong>'+esc(w.code)+'</strong><br><span class="des-sub" title="'+esc(w.name||w.code)+'">'+esc(w.name||w.code)+'</span>'+noteHtml+'</td>'+
      MO.map((_,mi)=>{const v=byM[mi+1]?byM[mi+1][w.id]||'':'';return'<td class="des-p3"><input class="des-in" type="number" step="0.01" min="0" value="'+v+'" onchange="sDes('+(mi+1)+','+_jsArg(w.id)+',this.value)"></td>'}).join('')+
      '<td class="des-r" id="des-rt-'+esc(w.id)+'"><strong>'+fn(Math.round(ct[w.id]*100)/100)+'</strong> <span class="des-kg">kg</span></td></tr>'}).join('')+
    '<tr class="des-total"><td>TOTAL (kg)</td>'+
      MO.map((_,mi)=>{let mt=0;activeWC.forEach(w=>{mt+=+(byM[mi+1]?.[w.id])||0});return'<td class="des-r" id="des-mt-'+(mi+1)+'">'+(mt>0?fn(Math.round(mt*100)/100)+' kg':'')+'</td>'}).join('')+
      '<td class="des-r" id="des-gt">'+fn(Math.round(gt*100)/100)+' kg</td></tr>'+
  '</tbody></table></div></div>'+

  // v12.98 - Forecast recipiente + catalog
  _wRecipForecastHtml(byM,activeWC)+
  _wRecipCatalogHtml();
}
// v12.98 - Forecast necesar recipiente pentru luni ramase din anul curent
function _wRecipForecastHtml(byM,activeWC){
  var isEN=CFG.lang==='en';
  if(typeof CFG.waste_recipients==='undefined'||(CFG.waste_recipients||[]).length===0){
    return (isEN?'<div class="pn"><div class="ph"><h3>Containers needed for the remaining months</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Necesar recipiente pentru luni ramase</h3></div><div class="pb">')+
      (isEN?'<div class="ib inf des-sm"><span>To see the automatic forecast of the containers needed (sharps boxes, yellow bags, etc.), define the container catalogue below according to '+esc(cpv('regulations.wasteOrder'))+'. Click <strong>"Add the 12 standard types"</strong> to start from a representative catalogue.</span></div>':'<div class="ib inf des-sm"><span>Pentru a vedea forecast-ul automat al necesarului de recipiente (cutii taietoare-intepatoare, saci galbeni, etc.), defineste in jos catalogul de recipiente '+(_roTermOn('regulations.wasteOrder','OMS 1226/2012')?'conform Ord. MS 1226/2012':'in conformitate cu '+esc(cpv('regulations.wasteOrder')))+'. Click <strong>"Adauga cele 12 tipuri standard"</strong> ca sa pornesti de la un catalog reprezentativ.</span></div>')+
      '</div></div>';
  }
  // Calculeaza luni cu date YTD si forecast pe luni ramase
  // 0.20 (R2, §1.9; din CPIAAM 14.1) - „luna curenta” are O SINGURA definitie in aplicatie, yearLastMonth(an) (0.7: lunile de
  // dupa ea sunt null in grafice); numarul de luni YTD vine din ea, iar suma numara DOAR lunile pana la ea. Inainte, suma aduna
  // toate lunile inregistrate, deci o luna viitoare completata din greseala (v12.100 o ignora doar la numarul de luni) umfla
  // media si prognoza. Pentru un an viitor yearLastMonth da 0 si prognoza nu se calculeaza.
  var monthsYTD=yearLastMonth(A.year);
  var monthsRem=12-monthsYTD;
  var rows='',totalCost=0,hasCost=false,anyHasMapping=false;
  activeWC.forEach(function(w){
    var totalYTD=0;Object.keys(byM).forEach(function(m){if(+m<=monthsYTD)totalYTD+=+(byM[m][w.id])||0});
    if(totalYTD<=0)return;
    if(monthsYTD<=0)return; // v12.99 defensiv: fara luni cu date, nu putem calcula medie/forecast
    var avgPerMonth=totalYTD/monthsYTD;
    var forecastRem=avgPerMonth*monthsRem;
    var totalNeeded=totalYTD+forecastRem;
    // Cauta recipient mapped la cod
    var code=w.code||'';
    var recip=null;
    if(typeof getRecipientForWasteCode==='function'){recip=getRecipientForWasteCode(code)}
    if(!recip){
      rows+='<tr class="des-warnbg"><td><strong>'+esc(w.code||'')+'</strong> '+esc(w.name||'')+'</td>'+
        '<td class="des-r">'+fn(Math.round(totalYTD*10)/10)+' kg</td>'+
        '<td class="des-r">'+fn(Math.round(forecastRem*10)/10)+' kg</td>'+
        (isEN?'<td class="des-warn" colspan="3">No container mapped to this code. Add one to the catalogue.</td></tr>':'<td class="des-warn" colspan="3">Niciun recipient mapat la acest cod. Adauga in catalog.</td></tr>');
      return;
    }
    anyHasMapping=true;
    var cap=recip.capacity_kg||1;
    var bucYTD=Math.ceil(totalYTD/cap);
    var bucRem=Math.ceil(forecastRem/cap);
    var bucTotal=Math.ceil(totalNeeded/cap);
    var costStr='-';
    if(recip.cost_lei){
      hasCost=true;
      var costVal=bucRem*recip.cost_lei;
      totalCost+=costVal;
      costStr=fn(Math.round(costVal))+' '+esc(CUR);
    }
    rows+='<tr><td><strong>'+esc(w.code||'')+'</strong> <span class="des-sub">'+esc(w.name||'')+'</span></td>'+
      '<td class="des-r">'+fn(Math.round(totalYTD*10)/10)+' kg<br><span class="des-sub">'+monthsYTD+(isEN?' months</span></td>':' luni</span></td>')+
      '<td class="des-rw7">'+fn(Math.round(forecastRem*10)/10)+' kg<br><span class="des-lbl">'+monthsRem+(isEN?' months remaining</span></td>':' luni ramase</span></td>')+
      '<td><span class="des-cat" style="background:'+_wasteCatColor(recip.category)+';color:'+palOnData(_wasteCatColor(recip.category))+'">'+esc(recip.name||'')+'</span><br><span class="des-sub">'+esc(recip.capacity_kg||0)+(isEN?' kg / pc</span></td>':' kg / buc</span></td>')+
      '<td class="des-rbig">'+bucRem+(isEN?' pcs<br><span class="des-lbl">year total: ':' buc<br><span class="des-lbl">total an: ')+bucTotal+(isEN?' pcs</span></td>':' buc</span></td>')+
      '<td class="des-rw6">'+costStr+'</td></tr>';
  });
  if(rows===''){
    return (isEN?'<div class="pn"><div class="ph"><h3>Containers needed for the remaining months</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Necesar recipiente pentru luni ramase</h3></div><div class="pb">')+
      (isEN?'<div class="ib inf des-sm">No waste code with YTD quantities. Fill in the monthly kg in the table above and come back here.</div>':'<div class="ib inf des-sm">Niciun cod deseu cu cantitati YTD. Completeaza tabelul de mai sus cu kg lunare si revino aici.</div>')+
      '</div></div>';
  }
  return (isEN?'<div class="pn"><div class="ph"><h3>Containers needed for the remaining months ('+monthsRem+' months)</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Necesar recipiente pentru luni ramase ('+monthsRem+' luni)</h3></div><div class="pb">')+
    (isEN?'<div class="ib inf des-intro"><span>Forecast based on the YTD consumption ('+monthsYTD+' months), extrapolated linearly to the remaining months. The <strong>Pcs needed</strong> column shows how many containers must be ordered for the remaining months.</span></div>':'<div class="ib inf des-intro"><span>Forecast bazat pe consumul YTD ('+monthsYTD+' luni) extrapolat liniar pentru lunile ramase. Coloana <strong>Buc necesare</strong> arata cate recipiente trebuie comandate pentru luni ramase.</span></div>')+
    '<div class="des-scroll"><table class="dt des-sm">'+
    (isEN?'<thead><tr><th>Waste code</th><th class="des-r">YTD consumption</th><th class="des-r">Forecast, remaining months</th><th>Container</th><th class="des-r">Pcs needed</th><th class="des-r">Cost (optional)</th></tr></thead>':'<thead><tr><th>Cod deseu</th><th class="des-r">Consum YTD</th><th class="des-r">Forecast luni ramase</th><th>Recipient</th><th class="des-r">Buc necesare</th><th class="des-r">Cost (optional)</th></tr></thead>')+
    '<tbody>'+rows+'</tbody>'+
    (hasCost?(isEN?'<tfoot><tr class="des-total"><td class="des-r" colspan="5">ESTIMATED TOTAL BUDGET (remaining months, containers with a cost only)</td><td class="des-r">':'<tfoot><tr class="des-total"><td class="des-r" colspan="5">TOTAL BUGET ESTIMAT (luni ramase, doar recipiente cu cost)</td><td class="des-r">')+fn(Math.round(totalCost))+' '+esc(CUR)+'</td></tr></tfoot>':'')+
    '</table></div>'+
    (anyHasMapping?'':(isEN?'<div class="ib wrn des-note">No container mapped to your active codes. Add containers with the correct waste codes to the catalogue below.</div>':'<div class="ib wrn des-note">Niciun recipient mapat la codurile tale active. Adauga recipiente in catalogul de mai jos cu coduri deseu corecte.</div>'))+
    '</div></div>';
}
// v12.98 - Catalog recipiente (CRUD)
function _wRecipCatalogHtml(){
  var isEN=CFG.lang==='en';
  var recips=CFG.waste_recipients||[];
  var rows='';
  if(recips.length===0){
    rows=(isEN?'<tr><td class="des-empty" colspan="6">No container defined. Click "Add the 12 standard types" ('+esc(cpv('regulations.wasteOrder'))+').</td></tr>':'<tr><td class="des-empty" colspan="6">Niciun recipient definit. Click "Adauga cele 12 tipuri standard" '+(_roTermOn('regulations.wasteOrder','OMS 1226/2012')?'Ord. 1226/2012':'din '+esc(cpv('regulations.wasteOrder')))+'.</td></tr>');
  } else {
    // Sortez dupa categorie + capacitate
    recips.slice().sort(function(a,b){
      var ca=String(a.category||''),cb=String(b.category||'');
      if(ca!==cb)return ca.localeCompare(cb);
      return (a.capacity_kg||0)-(b.capacity_kg||0);
    }).forEach(function(r,_i){
      var idx=recips.indexOf(r);
      var codes=(r.waste_codes||[]).map(function(c){return '<span class="des-code">'+esc(c)+'</span>'}).join(' ');
      rows+='<tr>'+
        '<td><strong>'+esc(r.name||'')+'</strong><br><span class="des-sub">'+esc(_wasteCtypeLabel(r.container_type))+'</span></td>'+
        '<td><span class="des-cat" style="background:'+_wasteCatColor(r.category)+';color:'+palOnData(_wasteCatColor(r.category))+'">'+esc(_wasteCatLabel(r.category))+'</span></td>'+
        '<td>'+codes+'</td>'+
        '<td class="des-rmono">'+esc(r.capacity_kg||'-')+' kg<br><span class="des-sub">'+esc(r.capacity_L||'-')+' L</span></td>'+
        '<td class="des-r">'+(r.cost_lei?fn(r.cost_lei)+' '+esc(CUR):'<span class="des-it">-</span>')+'</td>'+
        '<td class="act"><button onclick="wRecipEdit('+idx+(isEN?')" title="Edit">&#9998;</button><button onclick="wRecipDelete(':')" title="Editeaza">&#9998;</button><button onclick="wRecipDelete(')+idx+(isEN?')" title="Delete">'+ico('trash-2','solo')+'</button></td>':')" title="Sterge">'+ico('trash-2','solo')+'</button></td>')+
      '</tr>';
    });
  }
  return (isEN?'<div class="pn"><div class="ph"><h3>Medical waste container catalogue ('+esc(cpv('regulations.wasteOrder'))+')</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3>Catalog recipiente deseuri ('+esc(_roTerm('regulations.wasteOrder','OMS 1226/2012','Ord. MS 1226/2012'))+')</h3></div><div class="pb">')+
    '<div class="des-bar">'+
      (isEN?'<button class="btn bp" onclick="wRecipEdit(-1)">+ Add container</button>':'<button class="btn bp" onclick="wRecipEdit(-1)">+ Adauga recipient</button>')+
      (recips.length===0?(isEN?'<button class="btn bo" onclick="wRecipPrePopulate()" title="Adds 12 standard types according to '+esc(cpv('regulations.wasteOrder'))+'">'+ico('chart-column')+'Add the 12 standard types</button>':'<button class="btn bo" onclick="wRecipPrePopulate()" title="Adauga 12 tipuri standard '+(_roTermOn('regulations.wasteOrder','OMS 1226/2012')?'conform ord. 1226/2012':'in conformitate cu '+esc(cpv('regulations.wasteOrder')))+'">'+ico('chart-column')+'Adauga cele 12 tipuri standard</button>'):'')+
      '<span class="des-right">'+recips.length+(isEN?' types defined</span>':' tipuri definite</span>')+
    '</div>'+
    '<div class="des-scroll"><table class="dt des-sm">'+
    (isEN?'<thead><tr><th>Name / Container type</th><th>Category</th><th>Waste codes</th><th class="des-r">Capacity</th><th class="des-r">Cost (':'<thead><tr><th>Nume / Tip container</th><th>Categorie</th><th>Cod-uri deseu</th><th class="des-r">Capacitate</th><th class="des-r">Cost (')+esc(CUR)+(isEN?') <span class="des-unit">opt.</span></th><th>Actions</th></tr></thead>':') <span class="des-unit">opt.</span></th><th>Actiuni</th></tr></thead>')+
    '<tbody>'+rows+'</tbody></table></div>'+
    '</div></div>';
}
// CRUD recipiente
async function wRecipPrePopulate(){
  if(typeof defaultWasteRecipients!=='function'){alert(_M('Erori la incarcarea seed-ului default.'));return}
  if(!CFG.waste_recipients)CFG.waste_recipients=[];
  // v12.99 - duplicate detection dupa nume (in caz ca user apasa de 2 ori sau sync aduce date)
  var existingNames={};(CFG.waste_recipients||[]).forEach(function(r){existingNames[(r.name||'').toLowerCase()]=true});
  var DEFAULT_WASTE_RECIPIENTS=defaultWasteRecipients();   // 0.40 M4: in limba interfetei la apasare
  var toAdd=DEFAULT_WASTE_RECIPIENTS.filter(function(d){return !existingNames[(d.name||'').toLowerCase()]});
  if(toAdd.length===0){alert(_Mf('Toate cele {n} tipuri standard sunt deja in catalog.',{n:DEFAULT_WASTE_RECIPIENTS.length}));return}
  var skipped=DEFAULT_WASTE_RECIPIENTS.length-toAdd.length;
  if(!confirm(_Mf('Vor fi adaugate {n} tipuri standard de recipiente {wr}',{n:toAdd.length,wo:cpv('regulations.wasteOrder'),wr:_roTermOn('regulations.wasteOrder','OMS 1226/2012')?'conform Ord. MS 1226/2012':'in conformitate cu '+cpv('regulations.wasteOrder')})+(CFG.lang==='en'?(skipped>0?' ('+skipped+' already present will be kept unchanged)':'')+'. You can edit / delete them later. Continue?':(skipped>0?' ('+skipped+' deja existente vor fi pastrate intacte)':'')+'. Le poti edita / sterge ulterior. Continui?')))return;
  toAdd.forEach(function(d){
    var copy=JSON.parse(JSON.stringify(d));
    copy.id=_wasteRecipId();
    CFG.waste_recipients.push(copy);
  });
  await saveCfg();
  if(typeof showToast==='function')showToast(CFG.lang==='en'?'Added '+toAdd.length+' standard container types'+(skipped>0?' ('+skipped+' duplicates skipped)':''):'Adaugate '+toAdd.length+' tipuri recipiente standard'+(skipped>0?' ('+skipped+' duplicate sarite)':''));
  if(typeof logActivity==='function')logActivity(CFG.lang==='en'?'Pre-filled the waste container catalogue (+'+toAdd.length+' types, '+skipped+' duplicates skipped)':'Pre-populare catalog recipiente deseuri (+'+toAdd.length+' tipuri, '+skipped+' duplicate sarite)');
  rDes(document.getElementById('pc'));
}
function wRecipEdit(idx){
  var isEN=CFG.lang==='en';
  var r=idx>=0?(CFG.waste_recipients||[])[idx]:{};
  var isNew=idx<0;
  var catOpts=WASTE_CATEGORIES.map(function(c){return '<option value="'+esc(c.id)+'"'+(r.category===c.id?' selected':'')+'>'+esc(isEN&&c.labelEn||c.label)+'</option>'}).join('');
  var ctypeOpts=WASTE_CONTAINER_TYPES.map(function(t){return '<option value="'+esc(t.id)+'"'+(r.container_type===t.id?' selected':'')+'>'+esc(isEN&&t.labelEn||t.label)+'</option>'}).join('');
  var colorOpts=WASTE_COLORS.map(function(c){return '<option value="'+esc(c.id)+'"'+(r.color===c.id?' selected':'')+'>'+esc(isEN&&c.labelEn||c.label)+'</option>'}).join('');
  // Coduri deseu ca checkbox-uri pe baza WASTE_CATEGORIES
  var allCodes=[];
  WASTE_CATEGORIES.forEach(function(c){c.codes.forEach(function(code){if(allCodes.indexOf(code)<0)allCodes.push(code)})});
  var existingCodes=r.waste_codes||[];
  var codesHtml=allCodes.map(function(c){return '<label style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border:1px solid var(--brd);border-radius:14px;font-size:11px;background:'+(existingCodes.indexOf(c)>=0?'var(--c-warn-bg)':'var(--card)')+';margin:2px;cursor:pointer"><input type="checkbox" data-wcode="'+esc(c)+'"'+(existingCodes.indexOf(c)>=0?' checked':'')+' class="wrd-m0">'+esc(c)+'</label>'}).join('');
  var h='<div class="wrd-fs13">'+
    (isEN?'<div class="fr"><div class="fg"><label>Container name</label><input id="wr-name" value="':'<div class="fr"><div class="fg"><label>Nume recipient</label><input id="wr-name" value="')+esc(r.name||'')+(isEN?'" placeholder="e.g. 5L sharps box" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>':'" placeholder="ex: Cutie 5L taietoare-intepatoare" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>')+
    (isEN?'<div class="fr wrd-mt8"><div class="fg"><label>Category</label><select id="wr-cat" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6">':'<div class="fr wrd-mt8"><div class="fg"><label>Categorie</label><select id="wr-cat" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6">')+catOpts+'</select></div>'+
    (isEN?'<div class="fg"><label>Container type</label><select id="wr-ctype" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6">':'<div class="fg"><label>Tip container</label><select id="wr-ctype" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6">')+ctypeOpts+'</select></div>'+
    (isEN?'<div class="fg wrd-xw200"><label>Colour</label><select id="wr-color" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6">':'<div class="fg wrd-xw200"><label>Culoare</label><select id="wr-color" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6">')+colorOpts+'</select></div></div>'+
    (isEN?'<div class="wrd-mt10"><label class="wrd-b600-fs12">Compatible waste codes (HG 856/2002)</label>':'<div class="wrd-mt10"><label class="wrd-b600-fs12">Coduri deseu compatibile (HG 856/2002)</label>')+
      '<div id="wr-codes" class="wrd-mt4-p6-bd1_solid_varbrd-r6-bgbg">'+codesHtml+'</div></div>'+
    (isEN?'<div class="fr wrd-mt10"><div class="fg"><label>Capacity (kg) - estimated maximum weight</label><input id="wr-capkg" type="number" step="0.1" min="0" value="':'<div class="fr wrd-mt10"><div class="fg"><label>Capacitate (kg) - greutate maxima estimata</label><input id="wr-capkg" type="number" step="0.1" min="0" value="')+esc(r.capacity_kg||'')+(isEN?'" placeholder="e.g. 5" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6"></div>':'" placeholder="ex: 5" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6"></div>')+
    (isEN?'<div class="fg"><label>Capacity (L)</label><input id="wr-capl" type="number" step="0.1" min="0" value="':'<div class="fg"><label>Capacitate (L)</label><input id="wr-capl" type="number" step="0.1" min="0" value="')+esc(r.capacity_L||'')+(isEN?'" placeholder="e.g. 60" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6"></div>':'" placeholder="ex: 60" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6"></div>')+
    '<div class="fg"><label>Cost ('+esc(CUR)+') <span class="wrd-b400-cinherit-op75-fs11">- optional</span></label><input id="wr-cost" type="number" step="0.01" min="0" value="'+esc(r.cost_lei||'')+(isEN?'" placeholder="e.g. 8.50" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>':'" placeholder="ex: 8.50" class="wrd-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>')+
    '<div class="wrd-mt8"><label class="wrd-dflex-aicenter-g6-fs12"><input type="checkbox" id="wr-innerbag"'+(r.needs_inner_bag?' checked':'')+(isEN?'> Needs an inner bag</label></div>':'> Necesita sac interior</label></div>')+
  '</div>';
  openM(isNew?(isEN?'+ New container':'+ Recipient nou'):(isEN?'Edit container':'Editare recipient'),h,
    '<button class="btn bp" onclick="wRecipSave('+idx+(isEN?')">Save</button>':')">Salveaza</button>')+
    (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button>':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button>'));
  attachDirtyTracking();
}
async function wRecipSave(idx){
  var v=function(id){var el=document.getElementById(id);return el?el.value.trim():''};
  var n=v('wr-name');if(!n){alert(_M('Numele recipientului este obligatoriu.'));return}
  var capKg=parseFloat(v('wr-capkg'));if(!capKg||capKg<=0){alert(_M('Capacitatea (kg) este obligatorie si trebuie sa fie pozitiva.'));return}
  var codes=[];document.querySelectorAll('[data-wcode]:checked').forEach(function(c){codes.push(c.getAttribute('data-wcode'))});
  if(codes.length===0){alert(_M('Selecteaza cel putin un cod deseu.'));return}
  var costEl=document.getElementById('wr-cost');var costVal=costEl?parseFloat(costEl.value):0;
  var rec={
    id:idx>=0?(CFG.waste_recipients[idx].id||_wasteRecipId()):_wasteRecipId(),
    name:n,
    category:v('wr-cat'),
    container_type:v('wr-ctype'),
    color:v('wr-color'),
    waste_codes:codes,
    capacity_kg:capKg,
    capacity_L:parseFloat(v('wr-capl'))||null,
    needs_inner_bag:document.getElementById('wr-innerbag').checked
  };
  if(costVal>0)rec.cost_lei=costVal;
  if(!CFG.waste_recipients)CFG.waste_recipients=[];
  if(idx>=0)CFG.waste_recipients[idx]=rec;else CFG.waste_recipients.push(rec);
  await saveCfg();
  closeM();
  if(typeof showToast==='function')showToast(CFG.lang==='en'?(idx>=0?'Container updated':'Container added'):(idx>=0?'Recipient actualizat':'Recipient adaugat'));
  if(typeof logActivity==='function')logActivity(CFG.lang==='en'?(idx>=0?'Edited':'Added')+' waste container: '+n:(idx>=0?'Editat':'Adaugat')+' recipient deseuri: '+n);
  rDes(document.getElementById('pc'));
}
async function wRecipDelete(idx){
  var r=(CFG.waste_recipients||[])[idx];if(!r)return;
  if(!confirm(_Mf('Stergi recipientul „{n}"?',{n:(r.name||'')})))return;
  CFG.waste_recipients.splice(idx,1);
  await saveCfg(); // v12.99 - await pentru a preveni racing la click rapid
  if(typeof showToast==='function')showToast(CFG.lang==='en'?'Container deleted':'Recipient sters');
  rDes(document.getElementById('pc'));
}
// v13.62 - actualizeaza DOAR totalurile, nu toata pagina. Inainte `sDes` se termina cu
// rDes(...), care rescrie el.innerHTML cu tot tabelul: userul scria o cantitate si apasa Tab,
// focusul ajungea pe luna urmatoare, apoi await-urile se terminau si innerHTML distrugea inputul
// de sub cursor — utilizatorul continua sa tasteze in gol. Exact tiparul interzis in CLAUDE.md.
async function _desRefreshTotals(){
  const data=(await ga('deseuri')).filter(r=>r.year===A.year),byM={};data.forEach(r=>{byM[r.month]=r});
  const activeWC=CFG.waste_codes.filter(function(w){return w.active!==false});
  let gt=0;const ct={};activeWC.forEach(w=>{ct[w.id]=0});
  data.forEach(r=>{activeWC.forEach(w=>{const v=+r[w.id]||0;ct[w.id]+=v;gt+=v})});
  const set=(id,txt)=>{const e=document.getElementById(id);if(e)e.innerHTML=txt};
  const kg=v=>fn(Math.round(v*100)/100)+' kg';
  activeWC.forEach(w=>{
    set('des-rt-'+w.id,'<strong>'+fn(Math.round(ct[w.id]*100)/100)+'</strong> <span class="des-kg">kg</span>');
    set('des-kpi-'+w.id,kg(ct[w.id]));
  });
  for(let mi=0;mi<12;mi++){let mt=0;activeWC.forEach(w=>{mt+=+((byM[mi+1]||{})[w.id])||0});set('des-mt-'+(mi+1),mt>0?kg(mt):'')}
  set('des-gt',kg(gt));
  // 1.2 (povestea pe pagini) - povestea se rescrie pe loc (in locul celor trei carduri de pana acum)
  set('des-story-w',await _desStoryHTML(CFG.lang==='en'));_cfAfter();   // 1.4: lista deschisa din cifra ramane
}
async function sDes(month,field,value){
  const data=(await ga('deseuri')).filter(r=>r.year===A.year);let rec=data.find(r=>r.month===month);
  if(!rec){rec={year:A.year,month};CFG.waste_codes.forEach(w=>{if(w.active!==false)rec[w.id]=0});rec.om_zile=0}
  // v13.94 (G-04) - valoarea vine dintr-un <input type="number">, deci e mereu in format JS (punct
  // zecimal). `parseLocalNum` e pentru FISIERE si trateaza „12.345" ca 12.345 (separator de mii):
  // o cantitate de pe cantar cu trei zecimale intra de o mie de ori mai mare, fara nicio eroare.
  rec[field]=+value||0;await pt('deseuri',rec);logActivity(CFG.lang==='en'?'Updated waste — month '+month:'Actualizat deseuri — luna '+month);
  await _desRefreshTotals();
}

