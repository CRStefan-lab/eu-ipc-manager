// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// 1.2+ (graficele si tabelele, 23.12.2026) - piesele comune ale graficelor de pe pagini:
//   chHead   antetul unui grafic: titlul spune constatarea (cu cifra), randul de sub el spune ce se masoara si cheia culorilor;
//   barList  bare orizontale din HTML + SVG, cu cifra scrisa pe rand; in locul graficelor pe categorii, unde cititorul cauta un nume si o cifra;
//   barCell  aceeasi bara intr-o celula de tabel;
//   bullet   valoarea fata de tinta ei, pe o scara care le cuprinde pe amandoua;
//   chLines  liniile lunare ale mai multor ani (Chart.js), fara caseta de legenda: anii stau in antet, cu culoarea lor.
// Latimile sunt procente in atributele SVG (x, width), nu stiluri pe element. Culorile sunt rolurile din styles.css (.chb-*); culoarea nu e singurul
// semn: cifra e scrisa langa bara, iar segmentele au nume in title.
// ═════════════════════════════════════════════════════════════
// clasele scrise intregi, ca dlg_static.js sa le gaseasca: rolul -> clasa barei (.chb-*) si a semnului din cheie (.chk-*). okf / warnf = plin, ok / warn = deschis
const CH_BAR={ok:'chb-ok',warn:'chb-warn',alarm:'chb-alarm',neutral:'chb-neutral',soft:'chb-soft',past:'chb-past',okf:'chb-okf',warnf:'chb-warnf'};
const CH_KEY={ok:'chk-ok',warn:'chk-warn',alarm:'chk-alarm',neutral:'chk-neutral',soft:'chk-soft',past:'chk-past',now:'chk-now',ref:'chk-ref',dot:'chk-dot',dia:'chk-dia',band:'chk-band'};
// key = [{c: rolul culorii (ok / warn / alarm / neutral / soft / ref; now / past = linia anului ales, groasa, si a anului trecut, subtire, ca in chLines), l: text}]; title si sub sunt HTML gata escapat
function chHead(title,sub,key){
  return '<div class="chh"><h3>'+title+'</h3>'+(sub||key?'<p>'+(sub||'')+chKey(key)+'</p>':'')+'</div>';
}
function chKey(key){
  return key&&key.length?'<span class="chk">'+key.map(function(k){return '<span><i class="chk-i '+CH_KEY[k.c]+'"></i>'+esc(k.l)+'</span>'}).join('')+'</span>':'';
}
function _chPct(v,max){return max>0?Math.max(0,Math.min(100,v/max*100)):0}
function _chN(x){return String(Math.round(x*100)/100)}
// segs = [{n, c, t (textul scris in segment, doar cand incape), l (numele, pentru title)}]; ref = {v, l}: marcajul unei valori de referinta
function chBar(segs,max,ref,h){
  h=h||12;var x=0,g='',t='';
  (segs||[]).forEach(function(s){
    var w=_chPct(s.n,max);if(!(w>0))return;
    // un segment cat de mic se vede (cel putin 0,8 %), fara sa schimbe cifra scrisa pe rand
    var wv=Math.max(w,.8);g+='<rect class="'+CH_BAR[s.c]+'" x="'+_chN(Math.min(x,99.2))+'%" y="0" width="'+_chN(wv)+'%" height="'+h+'" rx="3">'+(s.l?'<title>'+esc(s.l)+'</title>':'')+'</rect>';
    if(s.t&&w>=9)t+='<text x="'+_chN(x)+'%" dx="8" y="'+(h/2)+'" dy=".35em">'+esc(s.t)+'</text>';
    x+=w;
  });
  var r=ref&&ref.v!=null?'<line class="chb-ref" x1="'+_chN(_chPct(ref.v,max))+'%" x2="'+_chN(_chPct(ref.v,max))+'%" y1="-3" y2="'+(h+3)+'">'+(ref.l?'<title>'+esc(ref.l)+'</title>':'')+'</line>':'';
  return '<svg class="chb" width="100%" height="'+h+'" aria-hidden="true" focusable="false"><rect class="chb-bg" x="0" y="0" width="100%" height="'+h+'" rx="3"></rect>'+g+t+r+'</svg>';
}
// rows = [{l (text), sub (text), segs, v (HTML, cifra randului), go (onclick), title}]; o = {max, ref, h, cls}. Fara max: cel mai lung rand.
function barList(rows,o){
  o=o||{};
  var sum=function(r){return (r.segs||[]).reduce(function(a,s){return a+(+s.n||0)},0)};
  var max=o.max||Math.max.apply(null,rows.map(sum).concat(o.ref&&o.ref.v?o.ref.v:0));
  return '<div class="chl'+(o.cls?' '+o.cls:'')+'">'+rows.map(function(r){
    var in_='<span class="chl-l">'+esc(r.l)+(r.sub?'<small>'+esc(r.sub)+'</small>':'')+'</span><span class="chl-b">'+chBar(r.segs,max,o.ref,o.h)+'</span><span class="chl-v">'+r.v+'</span>';
    var tt=r.title?' title="'+esc(r.title)+'"':'';
    return r.go?'<button type="button" class="chl-r" onclick="'+r.go+'"'+tt+'>'+in_+'</button>':'<div class="chl-r"'+tt+'>'+in_+'</div>';
  }).join('')+'</div>';
}
// celula de tabel cu bara: cifra la dreapta barei, aliniata cu restul coloanei
function barCell(v,max,txt,c){return '<td class="chc"><div><span>'+chBar([{n:v||0,c:c||'neutral'}],max,null,8)+'</span><b>'+txt+'</b></div></td>'}
// valoarea fata de tinta: scara merge pana la 125 % din cea mai mare dintre ele (cel mult lim, 100 la procente), deci o depasire se vede ca depasire
function bullet(v,target,c,lim){
  var m=Math.max(+v||0,+target||0)*1.25;if(lim&&m>lim)m=lim;
  return chBar([{n:+v||0,c:c}],m,{v:+target},10);
}
// series = [{label, data, c (culoare), w, dash (indexul lunii in curs)}]; o = {unit, count, max, pct, labels}
function chLines(canvas,series,o){
  o=o||{};var c=chartOrEmpty(canvas,series.some(function(s){return chartHasData(s.data)}));if(!c)return null;
  return new Chart(c,{type:'line',data:{labels:o.labels||MO.map(function(m){return m.slice(0,3)}),datasets:series.map(function(s){
    return {label:s.label,data:s.data,borderColor:s.c,backgroundColor:s.c,borderWidth:s.w||2,pointRadius:s.w>2?3:2,pointHoverRadius:5,fill:false,tension:0,spanGaps:!!o.spanGaps,
      segment:s.dash>=0?{borderDash:function(x){return x.p1DataIndex===s.dash?[5,4]:undefined}}:undefined}})},
    options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{display:false}},
      scales:{y:{beginAtZero:!(o.min>0),min:o.min>0?o.min:undefined,max:o.max,title:palAxis(o.unit||''),ticks:o.count?{precision:0}:(o.pct?{callback:function(v){return v+'%'}}:{})},x:{grid:{display:false}}}}});
}
// titlul unui grafic pe categorii: „eticheta: 9 din 108 (8%)”; „din” / „of” dupa limba
function chOf(n,d,isEN){return n+(isEN?' of ':' din ')+d+(d>0?' ('+stPct(n,d)+')':'')}
