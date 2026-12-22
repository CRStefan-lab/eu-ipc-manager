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
  var c=acFamCount(k,list.filter(function(r){return r.year===y&&(!lm||_maMonth(r)<=lm)}));
  return {n:c.n,pct:c.n?Math.round(c.conf/c.n*100):null};
}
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
  const allIAAM=iaamRateCases(await ga('iaam')),allAuto=await ga('autocontrol'),allDes=await ga('deseuri'),allATB=await ga('atb_consum');
  const _acSrc={auto:allAuto,atp:await ga('atp'),uv:await ga('uvcheck')};   // v14.27 (0.39 R)
  // v0.7 - anul in curs e incomplet: lunile viitoare sunt null in grafice, iar tendinta din tabel compara ultimul an
  // cu ACEEASI perioada din anul dinainte (altfel ian–sep fata de un an intreg iese „Scadere”).
  const _lmOf=y=>yearLastMonth(y),_inM=(r,m2)=>!(r.month>m2),_future=(a,y)=>{for(let i=_lmOf(y);i<12;i++)if(!a[i])a[i]=null;return a};
  el.innerHTML=ySelExp+'<div class="ib inf">'+(isEN?'Comparative analysis across '+years.length+' years ('+years.join(', ')+')':'Analiza comparativa pe '+years.length+' ani ('+years.join(', ')+')')+'</div>'+
    '<div class="ma-dgrid-grid1fr_1fr-g16-mb20">'+
      '<div class="pn"><div class="ph"><h3>'+T('multian_iaam')+'</h3></div><div class="pb ma-h280"><canvas id="ma-c1"></canvas></div></div>'+
      '<div class="pn"><div class="ph"><h3>'+T('multian_auto')+'</h3></div><div class="pb ma-h280"><canvas id="ma-c2"></canvas></div></div>'+
      '<div class="pn"><div class="ph"><h3>'+T('multian_deseuri')+'</h3></div><div class="pb ma-h280"><canvas id="ma-c3"></canvas></div></div>'+
      '<div class="pn"><div class="ph"><h3>'+T('multian_ddd')+'</h3></div><div class="pb ma-h280"><canvas id="ma-c4"></canvas></div></div>'+
    '</div>'+
    '<div class="pn"><div class="ph"><h3>'+(isEN?'Comparative Summary':'Sumar Comparativ')+'</h3></div><div class="pb" id="ma-table"></div></div>';
  const tc=pal('chart-text');
  // 0.32 (41) - luna in curs (monthInProgress): segmentul spre ea punctat, numele ei in legenda anului
  const _maCurLbl=(y,mi)=>String(y)+(mi.cur>=0?' ('+MO[mi.cur]+' '+(isEN?'in progress':'în curs')+')':'');
  // Chart 1: IAAM monthly per year
  const ds1=years.map((y,yi)=>{const yd=allIAAM.filter(r=>r.year===y);const ibm=Array(12).fill(0);yd.forEach(r=>{if(r.month>=1&&r.month<=12)ibm[r.month-1]++});const mi=monthInProgress(ibm,y);
    return{label:_maCurLbl(y,mi),data:mi.data,borderColor:_yearColor(y,years),backgroundColor:palA(_yearColor(y,years),.2),fill:false,tension:0,segment:{borderDash:c=>c.p1DataIndex===mi.cur?[5,4]:undefined}}});
  _multiAnCharts.c1=new Chart(document.getElementById('ma-c1'),{type:'line',data:{labels:MO,datasets:ds1},options:{responsive:true,maintainAspectRatio:false,scales:{y:{beginAtZero:true,title:palAxis(isEN?'Cases':'Cazuri'),ticks:{precision:0,color:tc}},x:{ticks:{color:tc}}},plugins:{legend:{labels:{color:tc}}}}});
  // Chart 2: Autocontrol quarterly conformity per year
  const ds2=years.map((y,yi)=>{const yd=allAuto.filter(r=>r.year===y);const qd=[1,2,3,4].map(q=>{const qr=yd.filter(r=>r.quarter===q);return qr.length>0?Math.round(qr.filter(r=>r.result==='conform').length/qr.length*100):null});
    return{label:String(y),data:qd,borderColor:_yearColor(y,years),backgroundColor:palA(_yearColor(y,years),.2),fill:false,tension:0,spanGaps:true}});
  _multiAnCharts.c2=new Chart(document.getElementById('ma-c2'),{type:'line',data:{labels:['T1','T2','T3','T4'],datasets:ds2},options:{responsive:true,maintainAspectRatio:false,scales:{y:{beginAtZero:true,max:100,title:palAxis(isEN?'Compliant samples (%)':'Probe conforme (%)'),ticks:{callback:v=>v+'%',color:tc}},x:{ticks:{color:tc}}},plugins:{legend:{labels:{color:tc}}}}});
  // Chart 3: Deseuri monthly total per year
  const ds3=years.map((y,yi)=>{const yd=allDes.filter(r=>r.year===y);const dbm=Array(12).fill(0);yd.forEach(r=>{if(r.month>=1&&r.month<=12){let tot=0;CFG.waste_codes.forEach(w=>{tot+=(+r[w.id]||0)});dbm[r.month-1]=Math.round(tot*10)/10}});const mi=monthInProgress(dbm,y);
    return{label:_maCurLbl(y,mi),data:mi.data,borderColor:_yearColor(y,years),backgroundColor:palA(_yearColor(y,years),.2),fill:false,tension:0,segment:{borderDash:c=>c.p1DataIndex===mi.cur?[5,4]:undefined}}});
  _multiAnCharts.c3=new Chart(document.getElementById('ma-c3'),{type:'line',data:{labels:MO,datasets:ds3},options:{responsive:true,maintainAspectRatio:false,scales:{y:{beginAtZero:true,title:palAxis('kg'),ticks:{color:tc}},x:{ticks:{color:tc}}},plugins:{legend:{labels:{color:tc}}}}});
  // Chart 4: DDD/100 patient-days monthly per year
  // v13.94 (G-16) - DDD-ul se DEDUCE din ATC + grame (`r.ddd_value` nu exista; graficul era 0 in fiecare
  // an), iar numitorul sunt om-zilele reale din Statistici Spital, ca in Raportul Anual, nu paturi×365/12.
  const _omz={};for(const y of years){_omz[y]=[];for(let m=1;m<=12;m++){let v=0;try{v=await getOmZileForPeriod(y,m,m)}catch(e){}_omz[y].push(+v||0)}}
  const ds4=years.map((y,yi)=>{const yd=allATB.filter(r=>r.year===y);const dddm=Array(12).fill(0);
    yd.forEach(r=>{if(r.month>=1&&r.month<=12)dddm[r.month-1]+=_dddRec(r)});
    const normalized=dddm.map((v,i)=>_omz[y][i]>0?Math.round(v/_omz[y][i]*100*100)/100:null);
    return{label:String(y),data:normalized,borderColor:_yearColor(y,years),backgroundColor:palA(_yearColor(y,years),.2),fill:false,tension:0}});
  _multiAnCharts.c4=new Chart(document.getElementById('ma-c4'),{type:'line',data:{labels:MO,datasets:ds4},options:{responsive:true,maintainAspectRatio:false,scales:{y:{beginAtZero:true,title:palAxis(isEN?'DDD/100 patient-days':'DDD/100 zile-pacient'),ticks:{color:tc}},x:{ticks:{color:tc}}},plugins:{legend:{labels:{color:tc}}}}});
  // Comparative table
  const tbl=document.getElementById('ma-table');
  // v0.7 - ultimul an incomplet: antetul arata perioada, iar tendinta se calculeaza pe aceleasi luni in ambii ani
  const _yL=years[years.length-1],_lmL=Math.max(_lmOf(_yL),1),_part=_lmL<12;
  const _yLbl=y=>y+(_part&&y===_yL?' ('+periodLabel(1,_lmL)+')':'');
  // valoarea unui indicator pe an: (an, ultima luna) → numar sau null; tendinta = [anul dinainte pe aceleasi luni, ultimul an]
  // pe an incomplet, langa sageata se scriu si cele doua valori comparate (altfel „92% 92% ↑ Crestere” pare o greseala)
  // 1.2 (verificarea de ansamblu): e = ultima luna cu date a indicatorului in ultimul an (dataLastMonth); fara el, luna de azi. Un an cu cantitati
  // pana in septembrie se compara cu ian–sep, nu cu anul intreg; perioada se scrie cand difera de cea din antet.
  const _row=(f,upIsGood,fmt,e)=>{const E=Math.min(_lmL,e||_lmL),pt=E<12,v=years.map(y=>f(y,12));const t=pt&&years.length>1?[f(years[years.length-2],E),v[v.length-1]]:v;
    const cmp=pt&&t.length===2&&t[0]!=null&&t[1]!=null?' <span class="ma-fs11-ctxtL-wsnowrap">('+(E<_lmL?periodLabel(1,E)+': ':'')+(fmt||String)(t[0])+' → '+(fmt||String)(t[1])+')</span>':'';
    return{v,tr:trendArrow(t,upIsGood)+cmp}};
  const _pc=v=>v+'%';
  // 1.0 G3 (N2 ii): randurile IAAM compara pe lunile cu zile-pacient ale ultimului an (haPeriod), aceleasi in ambii ani, cand lipseste vreo luna;
  // valorile pe an raman totalul (§9.1). Fara luni lipsa, ca pana acum (_row).
  const _hpL=(typeof haPeriod==='function')?await haPeriod(_yL,1,12):null,_hmM=(_hpL&&!_hpL.none&&_hpL.missing.length)?_hpL.months:null;
  const _rowIa=(fM,upIsGood,fmt)=>{const r=_row((y,m2)=>fM(y,null,m2),upIsGood,fmt);if(!_hmM||years.length<2)return r;
    const t=[fM(years[years.length-2],_hmM),fM(_yL,_hmM)];
    const cmp=t[0]!=null&&t[1]!=null?' <span class="ma-fs11-ctxtL-wsnowrap">('+_hpL.label+': '+(fmt||String)(t[0])+' → '+(fmt||String)(t[1])+')</span>':'';
    return {v:r.v,tr:trendArrow(t,upIsGood)+cmp}};
  const _iaOf=(y,ms,m2)=>{const yd=allIAAM.filter(r=>r.year===y&&(ms?true:_inM(r,m2)));return ms?haInMonths(yd,ms):yd};
  let th='<table class="dt"><thead><tr><th>'+(isEN?'Indicator':'Indicator')+'</th>';years.forEach(y=>{th+='<th>'+_yLbl(y)+'</th>'});th+='<th>'+(isEN?'Trend':'Tendinta')+(_part?'<br><span class="ma-b400-fs11">'+periodLabel(1,_lmL)+' '+years[years.length-2]+' / '+_yL+'</span>':'')+'</th></tr></thead><tbody>';
  // Row: Total IAAM
  th+='<tr><td><strong>'+(isEN?'Total HAI cases':'Total cazuri IAAM')+'</strong></td>';
  const iaamR=_rowIa((y,ms,m2)=>_iaOf(y,ms,m2).length);
  iaamR.v.forEach(v=>{th+='<td>'+v+'</td>'});th+='<td>'+iaamR.tr+'</td></tr>';
  // Row: MDR %
  th+='<tr><td><strong>'+(isEN?'% MDR (of cases that can be MDR)':'% MDR (din cazurile care pot fi MDR)')+'</strong></td>';
  // v13.94 (G-16) - fara cazuri procentul e „—", nu 0% (regula „Rate si numitori").
  const mdrR=_rowIa((y,ms,m2)=>{const yd=_iaOf(y,ms,m2);const p=iaamMdrStats(yd).pct;return p===null?null:Math.round(p)},false,_pc);
  mdrR.v.forEach(v=>{th+='<td>'+(v===null?'—':v+'%')+'</td>'});th+='<td>'+mdrR.tr+'</td></tr>';
  // Rows: conformitatea fiecarei metode de autocontrol (v14.27, 0.39 R; fara rand total intre metode). O metoda fara date: „—”, iar
  // tendinta doar „—” (trendArrow pe null), fara „(— → —)”.
  MA_AC_METHODS.forEach(function(m){
    th+='<tr><td><strong>'+(isEN?'QC compliance — '+m.en:'Conformitate autocontrol — '+m.ro)+'</strong></td>';
    const R=_row((y,m2)=>_maAcStat(m.k,_acSrc,y,m2).pct,true,_pc,_maAcLast(m.k,_acSrc,_yL));
    R.v.forEach(v=>{th+='<td>'+(v===null?'—':v+'%')+'</td>'});th+='<td>'+R.tr+'</td></tr>';
  });
  // Row: Total waste
  th+='<tr><td><strong>'+(isEN?'Total waste (kg)':'Total deseuri (kg)')+'</strong></td>';
  const desR=_row((y,m2)=>{const yd=allDes.filter(r=>r.year===y&&_inM(r,m2));return Math.round(yd.reduce((s,r)=>s+CFG.waste_codes.reduce((a,w)=>a+(+r[w.id]||0),0),0)*10)/10},false,v=>fn(Math.round(v)),dataLastMonth(allDes,_yL,r=>(CFG.waste_codes||[]).some(w=>+r[w.id]>0)));
  desR.v.forEach(v=>{th+='<td>'+fn(v)+'</td>'});th+='<td>'+desR.tr+'</td></tr>';
  // Rows: totalul de teste al fiecarei metode (v14.27, 0.39 R; fara rand total intre metode)
  MA_AC_METHODS.forEach(function(m){
    th+='<tr><td><strong>'+(isEN?'Total tests — '+m.en:'Total teste — '+m.ro)+'</strong></td>';
    const R=_row((y,m2)=>_maAcStat(m.k,_acSrc,y,m2).n,true,null,_maAcLast(m.k,_acSrc,_yL));
    R.v.forEach(v=>{th+='<td>'+v+'</td>'});th+='<td>'+R.tr+'</td></tr>';
  });
  th+='</tbody></table>';tbl.innerHTML=th;
}
function trendArrow(vals,upIsGood){
  if(vals.length<2)return'—';const last=vals[vals.length-1],prev=vals[vals.length-2];
  if(last==null||prev==null)return'—';
  if(last===prev)return'<span class="ma-ctxtL">→ '+T('multian_trend_stable')+'</span>';
  const up=last>prev;const good=upIsGood?up:!up;
  return'<span class="ma-b6" style="color:'+(good?'var(--c-ok)':'var(--c-alarm)')+'">'+(up?'↑':'↓')+' '+(up?T('multian_trend_up'):T('multian_trend_down'))+'</span>';
}
async function exportMultiAnWord(){
  showGen(CFG.lang==='en'?'Generating the multi-year report...':'Se genereaza raportul multi-an...');
  try{
    // v13.94 (G-16) - exportul respecta anii bifati pe pagina, nu toti anii disponibili.
    const isEN=CFG.lang==='en';const _allAv=await getAvailableYears();const years=_maSelectedYears?[..._allAv].filter(y=>_maSelectedYears.has(y)).sort():_allAv;
    const allIAAM=iaamRateCases(await ga('iaam')),allAuto=await ga('autocontrol'),allDes=await ga('deseuri');
    const _acSrc={auto:allAuto,atp:await ga('atp'),uv:await ga('uvcheck')};   // v14.27 (0.39 R)
    // v0.7 - ultimul an incomplet: antetul spune perioada (ex. „2026 (ian–sep)”), ca pe ecran
    const _yL=years[years.length-1],_lmL=Math.max(yearLastMonth(_yL),1),_yLbl=y=>String(y)+(_lmL<12&&y===_yL?' ('+periodLabel(1,_lmL)+')':'');
    const children=[...wCover(isEN?'Multi-Year Comparative Analysis':'Analiza Comparativa Multi-An',CFG.cpiaam_name+' — '+years.join(', '))];
    children.push(wH1(isEN?'1. Summary':'1. Sumar'));children.push(wSp(40));
    // Summary table
    const cols=[3000,...years.map(()=>Math.floor(6026/years.length))];
    const hdr=[isEN?'Indicator':'Indicator',...years.map(_yLbl)];
    const iaamRow=[isEN?'Total HAI':'Total IAAM',...years.map(y=>String(allIAAM.filter(r=>r.year===y).length))];
    const mdrRow=[isEN?'% MDR (of cases that can be MDR)':'% MDR (din cazurile care pot fi MDR)',...years.map(y=>{const yd=allIAAM.filter(r=>r.year===y);const p=iaamMdrStats(yd).pct;return p===null?'—':Math.round(p)+'%'})];
    // v14.27 (0.39 R) - cate un rand pe metoda (conformitate, apoi total teste), ca in tabelul din pagina; fara rand total intre metode
    const acConfRows=MA_AC_METHODS.map(m=>[isEN?'QC compliance — '+m.en:'Conformitate AC — '+m.ro,...years.map(y=>{const v=_maAcStat(m.k,_acSrc,y).pct;return v===null?'—':v+'%'})]);
    const acTotRows=MA_AC_METHODS.map(m=>[isEN?'Total tests — '+m.en:'Total teste — '+m.ro,...years.map(y=>String(_maAcStat(m.k,_acSrc,y).n))]);
    const desRow=[isEN?'Total waste (kg)':'Total deseuri (kg)',...years.map(y=>{const yd=allDes.filter(r=>r.year===y);return String(Math.round(yd.reduce((s,r)=>s+CFG.waste_codes.reduce((a,w)=>a+(+r[w.id]||0),0),0)*10)/10)})];
    const _maRows=[iaamRow,mdrRow,...acConfRows,desRow,...acTotRows];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},rows:[wTblHead(hdr,cols),..._maRows.map((r,i)=>wTblRow(r,cols,i%2===1))]}));
    children.push(wSp(80));
    // IAAM per year per month
    children.push(wH1(isEN?'2. HAI Cases by Month':'2. Cazuri IAAM pe Luna'));children.push(wSp(40));
    const mcols=[1200,...years.map(()=>Math.floor(7826/years.length))];
    const mhdr=[isEN?'Month':'Luna',...years.map(String)];
    const mrows=[wTblHead(mhdr,mcols)];
    MO.forEach((m,mi)=>{const cells=[m,...years.map(y=>mi+1>yearLastMonth(y)&&!allIAAM.some(r=>r.year===y&&r.month===mi+1)?'—':String(allIAAM.filter(r=>r.year===y&&r.month===mi+1).length))];mrows.push(wTblRow(cells,mcols,mi%2===1))});
    children.push(new Table({width:{size:9026,type:WidthType.DXA},rows:mrows}));
    children.push(wSp(40));
    children.push(wP(isEN?'Note: Charts are available in the interactive application.':'Nota: Graficele sunt disponibile in aplicatia interactiva.'));
    children.push(...wSigBlock());
    await saveDocx(makeDoc(children,(isEN?'Multi-Year Analysis':'Analiza Multi-An'),'MultiAn'),(isEN?'Multi_Year_Analysis_':'Analiza_MultiAn_')+years.join('-')+'.docx');
    logActivity(isEN?'Generated Multi-Year Analysis':'Generat Analiza Multi-An');
  }catch(e){errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}finally{hideGen()}
}

