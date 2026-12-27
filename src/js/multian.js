// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Analiza Multi-An
// ═════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
var _multiAnCharts={};var _maSelectedYears=null;
// v14.27 (CPIAAM, 0.39 R) - toate metodele de autocontrol in sumarul multi-an, cate un rand pe metoda (Conformitate si Total teste), FARA rand
// total intre metode (regula de la 14.26 / 0.38: metodele masoara lucruri diferite). Conformitatea fara teste in an e null („—”), nu 0 %.
// Cifrele vin din acFamCount (autocontrol.js), aceeasi numaratoare ca a cardurilor din Autocontrol; cheile sunt ale familiilor (AC_FAMS).
// Testele ATP / UV nu au camp de luna, deci pentru comparatia pe aceeasi perioada luna se ia din data (_maMonth).
const MA_AC_METHODS=[{k:'micro',ro:'microbiologic',en:'microbiological'},{k:'atp',ro:'ATP',en:'ATP'},{k:'prot',ro:'teste de proteine',en:'protein tests'},{k:'uv',ro:'UV',en:'UV'}];
function _maMonth(r){return +r.month||(r.date?+String(r.date).slice(5,7):0)}
function _maAcStat(k,src,y,lm){
  var list=k==='micro'?src.auto:(k==='uv'?src.uv:src.atp);
  var c=acFamCount(k,list.filter(function(r){return r.year===y&&(!lm||(Array.isArray(lm)?lm.indexOf(_maMonth(r))>=0:_maMonth(r)<=lm))}));
  return {n:c.n,p:c.n?c.conf/c.n*100:null};   // p = nerotunjit
}
// dupa 1.3 - lunile unei comparatii cu anul p: din ms raman cele in care registrul exista deja in anul p (regStart); toate raman = null (ca pana acum)
function _maFrom(ms,recs,p){const L=regMonths(ms,p,regStart(recs,r=>[r.year,_maMonth(r)]));return L.length===ms.length?null:L}
function _maAcRecs(k,src){return (k==='micro'?src.auto:(k==='uv'?src.uv:src.atp)).filter(r=>acFamCount(k,[r]).n>0)}
// 1.2: ultima luna din an cu teste ale unei metode (0 = niciuna): pana acolo se compara cu anul dinainte
function _maAcLast(k,src,y){
  var list=k==='micro'?src.auto:(k==='uv'?src.uv:src.atp);
  return [12,11,10,9,8,7,6,5,4,3,2,1].find(function(m){return acFamCount(k,list.filter(function(r){return r.year===y&&_maMonth(r)===m})).n>0})||0;
}
async function getAvailableYears(){
  const all=await ga('iaam');const au=await ga('autocontrol');const de=await ga('deseuri');const atb=await ga('atb_consum');
  const years=new Set();
  all.forEach(r=>{if(r.year)years.add(r.year)});au.forEach(r=>{if(r.year)years.add(r.year)});
  de.forEach(r=>{if(r.year)years.add(r.year)});atb.forEach(r=>{if(r.year)years.add(r.year)});
  return [...years].sort();
}
function _maToggleYear(y){
  if(!_maSelectedYears)return;
  if(_maSelectedYears.has(y))_maSelectedYears.delete(y);else _maSelectedYears.add(y);
  render();
}
// 0.32 (35, 37) - culorile anilor din paleta unica (urmeaza si tema): anul cel mai recent din selectie e neutru, anii trecuti gri,
// tot mai deschis cu cat sunt mai vechi (inainte o paleta proprie: anul trecut rosu, anul curent albastru).
function _yearColor(y,years){var mx=Math.max.apply(null,years);if(y===mx)return pal('neutral');
  var rest=years.filter(function(x){return x!==mx}).sort(function(a,b){return b-a}),i=rest.indexOf(y);
  // 1.2 (comparatia cu CPIAAM 14.27, grupul 4) - de la trei ani in sus nuantele de gri nu se mai deosebesc: anii trecuti iau seria Okabe–Ito
  // (s1, s2 ..., in ordinea de la cel mai recent), anul cel mai recent ramane neutru; cu doi ani, ca pana acum (neutru si gri)
  if(years.length>=3)return pal('s'+(i%6+1));
  return palA(pal('nodata'),Math.max(.35,.9-i*.2))}
// 1.0+ J7g (sistemul J) - Analiza multianuala pe clase ma-* (styles.css, „J7g”), aceleasi valori; fara carduri KPI. Raman pe element culorile
// calculate (anul ales, sensul tendintei).
// 1.2+ (graficele, 23.12.2026) - titlul fiecarui grafic spune constatarea: ultimul an fata de cel dinainte, pe ACELEASI luni (cele cu date);
// anii stau in antet cu culoarea lor, fara caseta de legenda. _maCut: lunile de dupa ultima luna cu date raman goale, nu 0.
function _maCut(ds,years,lastOf){ds.forEach((d,i)=>{const e=lastOf(years[i]);d.data=d.data.map((v,m)=>m>=e?null:v)})}
function _maLines(id,ds,o){const n=ds.length;return chLines(id,ds.map((d,i)=>({label:d.label,data:d.data,c:d.borderColor,w:i===n-1?3:2,dash:-1})),o)}
// deseurile se compara pe lunile cu cantitati in ambii ani (dupa 1.3; pana la 1.3 un an trecut inceput in iulie se compara cu ian–sep).
// {cur: lunile cu cantitati ale anului y, both: cele care au si in anul p}
function maWasteMonths(de,y,p){const has=yy=>_haR(1,12).filter(m=>(de||[]).some(r=>+r.year===yy&&+r.month===m&&(CFG.waste_codes||[]).some(w=>+r[w.id]>0))),c=has(y),b=has(p);return{cur:c,both:c.filter(m=>b.includes(m))}}
async function _maHeads(years,D,isEN){
  const y=years[years.length-1],p=years[years.length-2],set=(i,t,sub)=>{const el=document.getElementById('ma-h'+i);if(!el)return;
    el.innerHTML=chHead(t,sub)+'<div class="chk ma-key">'+years.slice().reverse().map(x=>'<span><i class="chk-i '+(x===years[years.length-1]?'chk-now':'chk-past')+'" style="background:'+_yearColor(x,years)+'"></i>'+x+'</span>').join('')+'</div>'};
  const per=e=>e<12?periodLabel(1,e)+' ':'',vs=isEN?', against ':', fata de ',pct=(c,b)=>b>0&&Math.abs(c-b)/b>=.005?(isEN?' ('+(c>b?'up ':'down ')+fnd(Math.abs(c-b)/b*100,0)+'%)':' (cu '+fnd(Math.abs(c-b)/b*100,0)+'% mai '+(c>b?'mult':'putin')+')'):'';
  // lunile comparate cand registrul a inceput in cursul anului p (_maFrom): {f(an) pe ele, titlul lor}; fara nicio luna comuna, doar anul y
  // cazurile: lunile cu zile-pacient ale anului y (fara ele, pana la ultima luna cu cazuri), ca randul din tabel; inceputul registrului se cauta si in cazurile infirmate
  const _al=D.iaAll||D.ia,hp=await haPeriod(y,1,12),on=(yy,ms)=>haInMonths(D.ia.filter(r=>+r.year===yy),ms).length;
  let e=dataLastMonth(D.ia,y),ms=hp.none?_haR(1,dataLastMonth(_al,y)||e):hp.months,L=e?_maFrom(ms,_al,p):null,q=L&&L.length?L:ms,a=on(y,q),b=on(p,q),w1=monthsYearLabel(q,y);
  set(1,e?(isEN?a+' HAI cases':roNum(a,'cazuri IAAM','caz IAAM'))+' in '+w1+(L&&!L.length?'':vs+b+' in '+p):(isEN?'No HAI cases in ':'Niciun caz IAAM in ')+y,isEN?'HAI cases by month':'Cazuri IAAM pe luni');
  e=_maAcLast('micro',D.ac,y);a=_maAcStat('micro',D.ac,y,e).p;b=_maAcStat('micro',D.ac,p,e).p;w1=per(e)+y;L=e?_maFrom(_haR(1,e),_maAcRecs('micro',D.ac),p):null;
  if(L&&L.length){a=_maAcStat('micro',D.ac,y,L).p;b=_maAcStat('micro',D.ac,p,L).p;w1=monthsYearLabel(L,y)}else if(L)b=null;
  set(2,a==null?(isEN?'No samples in ':'Nicio proba in ')+y:(isEN?'Compliance ':'Conformitate ')+fnd(a,1)+'% in '+w1+(b==null?'':vs+fnd(b,1)+'% in '+p),isEN?'Compliant microbiological samples, by quarter':'Probe microbiologice conforme, pe trimestre');
  const kg=L=>L.reduce((s,r)=>s+(CFG.waste_codes||[]).reduce((q,w)=>q+(+r[w.id]||0),0),0);
  const w=maWasteMonths(D.de,y,p),wm=w.both.length?w.both:w.cur,onM=yy=>kg(D.de.filter(r=>+r.year===yy&&wm.includes(+r.month)));a=onM(y);b=onM(p);
  set(3,wm.length?fn(Math.round(a))+' kg in '+monthsYearLabel(wm,y)+(w.both.length?vs+fn(Math.round(b))+pct(a,b):''):(isEN?'No quantities in ':'Nicio cantitate in ')+y,isEN?'Waste by month':'Deseuri pe luni');
  const P=await dddPeriod(D.atb,y),Y=await dddYoY(D.atb,y,'',P);
  set(4,Y.cur==null?(isEN?'No rate for ':'Fara rata pentru ')+y:fnd(Y.cur,2)+' DDD in '+monthsYearLabel(Y.months,y)+vs+fnd(Y.prev,2)+pct(Y.cur,Y.prev),isEN?'Antibiotics, DDD per 100 patient-days, by month':'Antibiotice, DDD la 100 zile-pacient, pe luni');
}
async function rMultiAn(el){
  const isEN=CFG.lang==='en';const allAvail=await getAvailableYears();
  Object.values(_multiAnCharts).forEach(c=>{try{c.destroy()}catch(e){}});_multiAnCharts={};
  if(allAvail.length<2){
    el.innerHTML='<div class="ib wrn">'+T('multian_need_2y')+'</div>';return;
  }
  // Init selected years on first load — all selected
  if(!_maSelectedYears){_maSelectedYears=new Set(allAvail)}
  const years=[...allAvail].filter(y=>_maSelectedYears.has(y)).sort();
  // Year selector chips
  var ySel='<div class="act-row ma-g6"><span class="ma-fs12-ctxtL-mr4">'+(isEN?'Years:':'Ani:')+'</span>';
  allAvail.forEach(function(y){
    var on=_maSelectedYears.has(y);
    ySel+='<button onclick="_maToggleYear('+y+')" class="ma-yr" style="border:1px solid '+(on?'var(--c-neutral)':'var(--brd)')+';background:'+(on?'var(--c-neutral)':'transparent')+';color:'+(on?'var(--onAccent)':'var(--txt)')+';font-weight:'+(on?'600':'400')+'">'+y+'</button>';
  });
  // v0.13 - exportul sta sus, la dreapta randului, ca pe celelalte pagini (era la capatul paginii, sub grafice)
  var ySelExp=ySel+'<span class="act-sp"></span><button class="btn bw" onclick="exportMultiAnWord()">'+T('multian_export_word')+'</button></div>';
  ySel+='</div>';
  if(years.length<2){
    el.innerHTML=ySel+'<div class="ib wrn">'+(isEN?'Select at least 2 years for comparison':'Selecteaza cel putin 2 ani pentru comparatie')+'</div>';return;
  }
  // v0.7 - fara cazurile infirmate (nu sunt IAAM), ca in Statistici si pe dashboard
  const _iaAll=await ga('iaam'),allIAAM=iaamRateCases(_iaAll),allAuto=await ga('autocontrol'),allDes=await ga('deseuri'),allATB=await ga('atb_consum');
  const _acSrc={auto:allAuto,atp:await ga('atp'),uv:await ga('uvcheck')};   // v14.27 (0.39 R)
  // v0.7 - anul in curs e incomplet: lunile viitoare sunt null in grafice, iar tendinta din tabel compara ultimul an
  // cu ACEEASI perioada din anul dinainte (altfel ian–sep fata de un an intreg iese „Scadere”).
  const _lmOf=y=>yearLastMonth(y),_inM=(r,m2)=>!(r.month>m2),_future=(a,y)=>{for(let i=_lmOf(y);i<12;i++)if(!a[i])a[i]=null;return a};
  el.innerHTML=ySelExp+'<div class="ib inf">'+(isEN?'Comparative analysis across '+years.length+' years ('+years.join(', ')+')':'Analiza comparativa pe '+years.length+' ani ('+years.join(', ')+')')+'</div>'+
    '<div class="ch-grid">'+[1,2,3,4].map(i=>'<div class="ch-card"><div id="ma-h'+i+'"></div><div class="ch-h220"><canvas id="ma-c'+i+'"></canvas></div></div>').join('')+'</div>'+
    '<div class="pn"><div class="ph"><h3>'+(isEN?'Comparative Summary':'Sumar Comparativ')+'</h3></div><div class="pb" id="ma-table"></div></div>';
  // 0.32 (41) - luna in curs (monthInProgress): segmentul spre ea punctat, numele ei in legenda anului
  const _maCurLbl=(y,mi)=>String(y)+(mi.cur>=0?' ('+MO[mi.cur]+' '+(isEN?'in progress':'în curs')+')':'');
  // Chart 1: IAAM monthly per year
  const _hpY={};for(const y of years)_hpY[y]=await haPeriod(y,1,12);   // 1.3: lunile fara zile-pacient si fara cazuri nu sunt 0
  const ds1=years.map((y,yi)=>{const yd=allIAAM.filter(r=>r.year===y);const ibm=Array(12).fill(0);yd.forEach(r=>{if(r.month>=1&&r.month<=12)ibm[r.month-1]++});const mi=monthInProgress(iaamMonthsEntered(ibm,_hpY[y]),y);
    return{label:_maCurLbl(y,mi),data:mi.data,borderColor:_yearColor(y,years),backgroundColor:palA(_yearColor(y,years),.2),fill:false,tension:0,segment:{borderDash:c=>c.p1DataIndex===mi.cur?[5,4]:undefined}}});
  _maCut(ds1,years,y=>dataLastMonth(allIAAM,y));_multiAnCharts.c1=_maLines('ma-c1',ds1,{unit:isEN?'Cases':'Cazuri',count:true});
  // Chart 2: Autocontrol quarterly conformity per year
  const ds2=years.map((y,yi)=>{const yd=allAuto.filter(r=>r.year===y);const qd=[1,2,3,4].map(q=>{const qr=yd.filter(r=>r.quarter===q);return qr.length>0?Math.round(qr.filter(r=>r.result==='conform').length/qr.length*100):null});
    return{label:String(y),data:qd,borderColor:_yearColor(y,years),backgroundColor:palA(_yearColor(y,years),.2),fill:false,tension:0,spanGaps:true}});
  _multiAnCharts.c2=_maLines('ma-c2',ds2,{unit:isEN?'Compliant samples (%)':'Probe conforme (%)',min:Math.max(0,Math.floor((Math.min.apply(null,[].concat.apply([],ds2.map(d=>d.data)).filter(v=>v!=null).concat(100))-5)/10)*10),max:100,pct:true,spanGaps:true,labels:isEN?['Q1','Q2','Q3','Q4']:['T1','T2','T3','T4']});
  // Chart 3: Deseuri monthly total per year
  const ds3=years.map((y,yi)=>{const yd=allDes.filter(r=>r.year===y);const dbm=Array(12).fill(0);yd.forEach(r=>{if(r.month>=1&&r.month<=12){let tot=0;CFG.waste_codes.forEach(w=>{tot+=(+r[w.id]||0)});dbm[r.month-1]=Math.round(tot*10)/10}});const mi=monthInProgress(monthsEntered(dbm,()=>false),y);   // 1.3: o luna fara nicio cantitate nu e 0 kg
    
    return{label:_maCurLbl(y,mi),data:mi.data,borderColor:_yearColor(y,years),backgroundColor:palA(_yearColor(y,years),.2),fill:false,tension:0,segment:{borderDash:c=>c.p1DataIndex===mi.cur?[5,4]:undefined}}});
  _maCut(ds3,years,y=>dataLastMonth(allDes,y,r=>(CFG.waste_codes||[]).some(w=>+r[w.id]>0)));_multiAnCharts.c3=_maLines('ma-c3',ds3,{unit:'kg'});
  // Chart 4: DDD/100 patient-days monthly per year
  // v13.94 (G-16) - DDD-ul se DEDUCE din ATC + grame (`r.ddd_value` nu exista; graficul era 0 in fiecare
  // an), iar numitorul sunt om-zilele reale din Statistici Spital, ca in Raportul Anual, nu paturi×365/12.
  const _omz={};for(const y of years){_omz[y]=[];for(let m=1;m<=12;m++){let v=0;try{v=await getOmZileForPeriod(y,m,m)}catch(e){}_omz[y].push(+v||0)}}
  const ds4=years.map((y,yi)=>{const yd=allATB.filter(r=>r.year===y);const dddm=Array(12).fill(0);
    yd.forEach(r=>{if(r.month>=1&&r.month<=12)dddm[r.month-1]+=_dddRec(r)});
    const normalized=dddm.map((v,i)=>_omz[y][i]>0?Math.round(v/_omz[y][i]*100*100)/100:null);
    return{label:String(y),data:normalized,borderColor:_yearColor(y,years),backgroundColor:palA(_yearColor(y,years),.2),fill:false,tension:0}});
  _multiAnCharts.c4=_maLines('ma-c4',ds4,{unit:isEN?'DDD/100 patient-days':'DDD/100 zile-pacient'});
  await _maHeads(years,{ia:allIAAM,iaAll:_iaAll,ac:_acSrc,de:allDes,atb:allATB},isEN);
  // Comparative table
  const tbl=document.getElementById('ma-table');
  const M=await maTableRows(years,{ia:allIAAM,iaAll:_iaAll,ac:_acSrc,de:allDes},isEN),_yL=years[years.length-1],_lmL=M.lm,_part=_lmL<12;
  const _yLbl=y=>y+(_part&&y===_yL?' ('+periodLabel(1,_lmL)+')':'');
  let th='<table class="dt"><thead><tr><th>'+(isEN?'Indicator':'Indicator')+'</th>';years.forEach(y=>{th+='<th>'+_yLbl(y)+'</th>'});th+='<th>'+(isEN?'Change':'Schimbare')+(_part?'<br><span class="ma-b400-fs11">'+periodLabel(1,_lmL)+' '+years[years.length-2]+' / '+_yL+'</span>':'')+'<br><span class="ma-b400-fs11">'+(isEN?'pp = percentage points':'p.p. = puncte procentuale')+'</span></th></tr></thead><tbody>';
  // pe luni incomplete, langa sageata se scriu si cele doua valori comparate (altfel „92% 92% ↑ Crestere” pare o greseala)
  M.rows.forEach(r=>{th+='<tr><td><strong>'+r.lab+'</strong></td>'+r.v.map(v=>'<td class="num">'+v+'</td>').join('')+'<td>'+maChange(r.t,r.up,r.fmt)+(r.cmp?' <span class="ma-fs11-ctxtL-wsnowrap">('+r.cmp+')</span>':'')+'</td></tr>'});
  th+='</tbody></table>';tbl.innerHTML=th;
}
// Tabelul comparativ, o singura data pentru pagina si pentru Word: {lm, rows:[{lab, v (textele pe ani), t (cele doua valori comparate), up, fmt,
// cmp ('ian–sep: 37 → 38'; gol cand anii sunt intregi)}]}. Valorile pe an sunt totalul anului; schimbarea compara aceleasi luni in ambii ani.
async function maTableRows(years,src,isEN){
  const allIAAM=src.ia,_iaAll=src.iaAll||src.ia,allDes=src.de,_yL=years[years.length-1],_lmL=Math.max(yearLastMonth(_yL),1),_inM=(r,m2)=>!(r.month>m2),_p=years[years.length-2],two=years.length>1,rows=[];
  // 1.2 (verificarea de ansamblu): e = ultima luna cu date a indicatorului in ultimul an (dataLastMonth); fara el, luna de azi. Un an cu cantitati
  // pana in septembrie se compara cu ian–sep, nu cu anul intreg; perioada se scrie cand difera de cea din antet.
  const _cmp=(t,per,fmt)=>t[0]!=null&&t[1]!=null?(per?per+': ':'')+(fmt||String)(t[0])+' → '+(fmt||String)(t[1]):'';
  // e=0: nimic introdus in ultimul an, deci nu e o scadere cu 100 %: schimbarea ramane „—”
  const _row=(f,up,fmt,e)=>{const E=Math.min(_lmL,e||_lmL),pt=E<12,v=years.map(y=>f(y,12)),t=two&&e===0?[null,null]:pt&&two?[f(_p,E),v[v.length-1]]:v;
    return{v,t,up,fmt,cmp:pt&&t.length===2?_cmp(t,E<_lmL?periodLabel(1,E):'',fmt):''}};
  // registrul inceput in cursul anului de dinainte: doar lunile in care exista in ambii ani; niciuna = fara comparatie (E = ultima luna, sau lista lunilor)
  const _from=(r,f,recs,E)=>{if(!two||E===0)return r;const L=_maFrom(Array.isArray(E)?E:_haR(1,Math.min(_lmL,E||_lmL)),recs,_p);if(!L)return r;
    const t=L.length?[f(_p,L),f(_yL,L)]:[null,null];return{v:r.v,t,up:r.up,fmt:r.fmt,cmp:_cmp(t,haMonthsLabel(L),r.fmt)}};
  const _acRow=(m,q,up,fmt)=>{const f=(y,m2)=>_maAcStat(m.k,src.ac,y,m2)[q],e=_maAcLast(m.k,src.ac,_yL);return _from(_row(f,up,fmt,e),f,_maAcRecs(m.k,src.ac),e)};
  const _pc=v=>fnd(v,1)+'%';_pc.pp=true;const _kg=v=>fn(Math.round(v));_kg.rel=true;
  // 1.0 G3 (N2 ii): randurile IAAM compara pe lunile cu zile-pacient ale ultimului an (haPeriod), aceleasi in ambii ani, cand lipseste vreo luna;
  // valorile pe an raman totalul (§9.1). Fara luni lipsa, ca pana acum (_row).
  const _hpL=(typeof haPeriod==='function')?await haPeriod(_yL,1,12):null,_hmM=(_hpL&&!_hpL.none&&_hpL.missing.length)?_hpL.months:null;
  // fara nicio zi-pacient in ultimul an: pana la ultima luna cu cazuri (ca iaamMonthsEntered), nu anul intreg fata de un an neterminat
  const _iaE=_hpL&&_hpL.none?dataLastMonth(_iaAll,_yL):undefined;
  const _rowIa=(fM,up,fmt)=>{const r=_row((y,m2)=>fM(y,null,m2),up,fmt,_iaE),F=(y,ms)=>fM(y,ms);if(!_hmM||!two)return _from(r,F,_iaAll,_iaE);
    const t=[fM(_p,_hmM),fM(_yL,_hmM)];return _from({v:r.v,t,up,fmt,cmp:_cmp(t,_hpL.label,fmt)},F,_iaAll,_hmM)};
  const _iaOf=(y,ms,m2)=>{const yd=allIAAM.filter(r=>r.year===y&&(ms?true:_inM(r,m2)));return ms?haInMonths(yd,ms):yd};
  const add=(lab,r,txt)=>rows.push({lab,v:r.v.map(txt),t:r.t,up:r.up,fmt:r.fmt,cmp:r.cmp}),pcT=v=>v===null?'—':_pc(v);
  add(isEN?'Total HAI cases':'Total cazuri IAAM',_rowIa((y,ms,m2)=>_iaOf(y,ms,m2).length),String);
  // v13.94 (G-16) - fara cazuri procentul e „—", nu 0% (regula „Rate si numitori").
  add(isEN?'% MDR (of cases that can be MDR)':'% MDR (din cazurile care pot fi MDR)',_rowIa((y,ms,m2)=>iaamMdrStats(_iaOf(y,ms,m2)).pct,false,_pc),pcT);
  // Rows: conformitatea fiecarei metode de autocontrol (v14.27, 0.39 R; fara rand total intre metode). O metoda fara date: „—”, iar
  // tendinta doar „—” (maChange pe null), fara „(— → —)”.
  MA_AC_METHODS.forEach(m=>add(isEN?'QC compliance — '+m.en:'Conformitate autocontrol — '+m.ro,_acRow(m,'p',true,_pc),pcT));
  const _kgOn=(y,ms)=>Math.round(allDes.filter(r=>r.year===y&&(!ms||ms.includes(+r.month))).reduce((s,r)=>s+(CFG.waste_codes||[]).reduce((a,w)=>a+(+r[w.id]||0),0),0)*10)/10,_dv=years.map(y=>_kgOn(y));
  const _wm=two?maWasteMonths(allDes,_yL,_p).both:[],_dt=two?(_wm.length?[_kgOn(_p,_wm),_kgOn(_yL,_wm)]:[null,null]):_dv;
  add(isEN?'Total waste (kg)':'Total deseuri (kg)',{v:_dv,t:_dt,up:null,fmt:_kg,cmp:_wm.length&&_wm.length<12?_cmp(_dt,_wm.length===_lmL&&_wm[_wm.length-1]===_lmL?'':haMonthsLabel(_wm),_kg):''},v=>fn(Math.round(v)));
  // Rows: totalul de teste al fiecarei metode (v14.27, 0.39 R; fara rand total intre metode)
  MA_AC_METHODS.forEach(m=>add(isEN?'Total tests — '+m.en:'Total teste — '+m.ro,_acRow(m,'n',null,null),String));
  return{lm:_lmL,rows};
}
// 1.2+ - schimbarea in cifre (pana la 1.2 un cuvant: „Crestere” rosu si la 37 -> 38 de cazuri). upIsGood: true / false; null = fara sens bun sau
// rau (kilograme, numar de teste), deci fara culoare. Culoarea apare doar cand schimbarea conteaza (stTrend: 10 % sau 2 puncte).
function maChange(vals,upIsGood,fmt){
  const r=maChangeOf(vals,upIsGood,fmt);if(!r)return nd();
  return r.same?'<span class="ma-ctxtL">'+r.x+'</span>':stW(r.cls,r.x);
}
// schimbarea ca text simplu (Word) si culoarea ei (pagina); null = nu se poate compara
function maChangeOf(vals,upIsGood,fmt){
  if(vals.length<2)return null;const c=vals[vals.length-1],p=vals[vals.length-2];if(c==null||p==null)return null;
  const pp=!!(fmt&&fmt.pp),r1=v=>Math.round(v*10)/10,d=pp?r1(c)-r1(p):c-p,E=CFG.lang==='en',t=stTrend(c,p,pp?'pp':'rel',upIsGood?'up':'down',E,pp?1:0);
  if(!t||!t.d)return {same:true,cls:'b',x:E?'no change':'la fel'};
  const x=(d>0?'↑ ':'↓ ')+(pp?fnd(Math.abs(d),1)+(E?' pp':' p.p.'):fmt&&fmt.rel&&p>0?fnd(Math.abs(d)/p*100,1)+'%':fn(Math.abs(d)));
  return {cls:upIsGood==null?'b':t.cls,x:x};
}
async function exportMultiAnWord(){
  showGen(CFG.lang==='en'?'Generating the multi-year report...':'Se genereaza raportul multi-an...');
  try{
    // v13.94 (G-16) - exportul respecta anii bifati pe pagina, nu toti anii disponibili.
    const isEN=CFG.lang==='en';const _allAv=await getAvailableYears();const years=_maSelectedYears?[..._allAv].filter(y=>_maSelectedYears.has(y)).sort():_allAv;
    const _iaAll=await ga('iaam'),allIAAM=iaamRateCases(_iaAll),allAuto=await ga('autocontrol'),allDes=await ga('deseuri');
    const _acSrc={auto:allAuto,atp:await ga('atp'),uv:await ga('uvcheck')};   // v14.27 (0.39 R)
    // tabelul paginii (maTableRows): totalul fiecarui an si schimbarea pe aceleasi luni in ambii ani; antetul ultimului an spune pana unde sunt date
    const _yL=years[years.length-1],_p=years[years.length-2],M=await maTableRows(years,{ia:allIAAM,iaAll:_iaAll,ac:_acSrc,de:allDes},isEN);
    const _dl=Math.max(dataLastMonth(allIAAM,_yL),dataLastMonth(allDes,_yL),...MA_AC_METHODS.map(m=>_maAcLast(m.k,_acSrc,_yL))),_yLbl=y=>String(y)+(y===_yL&&_dl>0&&_dl<12?' ('+periodLabel(1,_dl)+')':'');
    const children=[...wCover(isEN?'Multi-Year Comparative Analysis':'Analiza Comparativa Multi-An',CFG.cpiaam_name+' — '+years.join(', '))];
    children.push(wH1(isEN?'1. Summary':'1. Sumar'));children.push(wSp(40));
    // Summary table
    const cw=years.length>1?(years.length>5?1500:years.length>4?2300:3100):0,yw=Math.floor((9026-cw-(years.length>5?1500:years.length>4?2100:years.length>1?2700:3000))/years.length),cols=[9026-yw*years.length-cw,...years.map(()=>yw),...(cw?[cw]:[])];
    const _cmpM=M.rows.some(r=>r.cmp),_noC=M.rows.every(r=>!maChangeOf(r.t,r.up,r.fmt)),_chg=r=>{const c=maChangeOf(r.t,r.up,r.fmt);return c?c.x+(r.cmp?' ('+r.cmp+')':''):'—'};
    children.push(_rpT(cols,[isEN?'Indicator':'Indicator',...years.map(_yLbl),...(years.length>1?[(isEN?'Change ':'Schimbare ')+_p+' / '+_yL]:[])],M.rows.map((r,i)=>wTblRow([r.lab,...r.v,...(years.length>1?[_chg(r)]:[])],cols,i%2===1))));
    if(years.length>1)children.push(wP(isEN?'The figure for each year is the total recorded in that year. '+(_cmpM?'The change compares the same months in both years, the months with data, written in brackets or next to the year in the header.':_noC?'The two years have no months with data in common, so the change is not calculated.':'The change compares the two full years.')+' pp = percentage points.':'Cifra fiecarui an este totalul inregistrat in acel an. '+(_cmpM?'Schimbarea compara aceleasi luni in ambii ani, lunile cu date, scrise in paranteza sau langa an, in antet.':_noC?'Cei doi ani nu au luni cu date in comun, deci schimbarea nu se calculeaza.':'Schimbarea compara cei doi ani intregi.')+' p.p. = puncte procentuale.',{size:18,italics:true,before:80}));
    children.push(wSp(80));
    // IAAM per year per month
    children.push(wH1(isEN?'2. HAI Cases by Month':'2. Cazuri IAAM pe Luna'));children.push(wSp(40));
    const mw=Math.floor(7826/years.length),mcols=[9026-mw*years.length,...years.map(()=>mw)],mv={};
    for(const y of years){const a=Array(12).fill(0);allIAAM.forEach(r=>{if(r.year===y&&r.month>=1&&r.month<=12)a[r.month-1]++});mv[y]=iaamMonthsEntered(a,await haPeriod(y,1,12))}   // o luna fara date introduse e „—”, nu 0
    children.push(_rpT(mcols,[isEN?'Month':'Luna',...years.map(String)],MO.map((m,mi)=>wTblRow([m,...years.map(y=>mv[y][mi]===null?'—':String(mv[y][mi]))],mcols,mi%2===1))));
    if(years.some(y=>mv[y].includes(null)))children.push(wP(isEN?'— = month with no patient-days and no cases entered.':'— = luna fara zile-pacient si fara cazuri introduse.',{size:18,before:80,italics:true,color:WC.gray}));
    children.push(...wSigBlock());
    await saveDocx(makeDoc(children,(isEN?'Multi-Year Analysis':'Analiza Multi-An'),'MultiAn'),(isEN?'Multi_Year_Analysis_':'Analiza_MultiAn_')+years.join('-')+'.docx');
    logActivity(isEN?'Generated Multi-Year Analysis':'Generat Analiza Multi-An');
  }catch(e){errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}finally{hideGen()}
}

