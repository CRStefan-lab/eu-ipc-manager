// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Focare: focarul derulat zi cu zi (1.3, cererea userului din 23.12.2026)
// ═════════════════════════════════════════════════════════════
// In detaliul unui focar, in locul curbei epidemice: sus debuturile pe zi (un patrat = un caz), dedesubt pacientii pe sectii, cu internarea si debutul,
// jos masurile din plan, la termenul lor. Butonul (play.js) deruleaza zilele; oprit, desenul arata tot focarul. Nimic nou in baza: cazurile legate si
// planul de masuri, ca in tabelele de sub el. Un focar pe mai mult de FOC_RP_MAX zile (focare.js) ramane cu curba epidemica pe
// saptamani (focCurveHTML).
var _focRp={};   // modelele focarelor deschise, dupa randul din pagina

// Ce se deseneaza, ca zile numarate de la prima zi (0). Debutul = data debutului simptomelor, fara ea data cazului (focCaseDate). Cazurile infirmate si
// cele fara nicio data nu intra in desen, dar se numara. null = nimic de desenat sau interval prea lung.
function focReplay(f,cs,azi){
  var ok=iaamRateCases(cs||[]),D=_tlDayN,today=D(azi||todayISO()),noDate=0;
  var P=ok.map(function(r){
    var on=D(r.date_symptom_onset||focCaseDate(r));if(on==null){noDate++;return null}
    var a=D(r.date_admission),b=D(r.date_discharge);
    return {id:r.id,name:r.patient||r.patient_initials||'P-'+r.id,sec:r.section||'',on:on,ini:a!=null&&a<=on?a:on,out:b!=null&&b>=on?b:null};
  }).filter(Boolean);
  if(!P.length)return null;
  var min=function(L){return Math.min.apply(null,L)},max=function(L){return Math.max.apply(null,L)};
  var on=P.map(function(p){return p.on}),o0=min(on),o1=max(on),stop=f.status==='inchis'?D(f.date_stop):null;if(stop!=null&&stop<o1)stop=null;
  var acts=(f.actions||[]).map(function(a){return {d:D(a.deadline),t:String(a.action||''),done:a.status==='finalizat',late:focActionLate(a)}}).filter(function(a){return a.d!=null&&a.t});
  // prima zi: internarile, dar cel mult FOC_RP_PRE zile inainte de primul debut; ultima: ultimul debut, inchiderea, ultimul termen, apoi externarile
  // (la un focar deschis, azi) in cel mult FOC_RP_POST zile
  var s=Math.max(o0-FOC_RP_PRE,min(P.map(function(p){return p.ini}).concat(acts.map(function(a){return a.d}))));
  var e0=max([o1,stop==null?o1:stop].concat(acts.map(function(a){return a.d}))),far=max(P.map(function(p){return p.out==null?(f.status==='inchis'?p.on:today):p.out}));
  var e=Math.max(e0,Math.min(far,e0+FOC_RP_POST))+1,n=e-s+1;
  if(n>FOC_RP_MAX)return null;
  var secs=[],by={};
  P.sort(function(a,b){return a.on-b.on||a.ini-b.ini}).forEach(function(p){if(!by[p.sec]){by[p.sec]={id:p.sec,rows:[]};secs.push(by[p.sec])}
    by[p.sec].rows.push({id:p.id,name:p.name,on:p.on-s,from:Math.max(p.ini-s,0),cut:p.ini<s,to:Math.min((p.out==null?(f.status==='inchis'?e:Math.max(p.on,Math.min(today,e))):p.out)-s,n-1),out:p.out==null?null:p.out-s})});
  var day=Array(n).fill(0);P.forEach(function(p){day[p.on-s]++});
  return {n:n,start:s,secs:secs,day:day,first:o0-s,last:o1-s,stop:stop==null?null:stop-s,cases:P.length,
    acts:acts.filter(function(a){return a.d>=s&&a.d<=e}).sort(function(a,b){return a.d-b.d}).map(function(a){return {d:a.d-s,t:a.t,done:a.done,late:a.late}}),
    out:(cs||[]).length-ok.length,noDate:noDate,more:f.status!=='inchis'&&today>e};
}
// ziua i a modelului ca {d, m}; numararea in UTC, ca _tlDayN (nicio ora de vara la mijloc)
function _focRpDay(M,i){var x=new Date((M.start+i)*864e5);return {d:x.getUTCDate(),m:x.getUTCMonth()}}
function _focRpDate(M,i,isEN,full){var x=_focRpDay(M,i),n=full?T('months_full')[x.m]:MO[x.m];return x.d+' '+(isEN?n:n.toLowerCase())}
// titlul = constatarea: cate cazuri, in cate zile, in ce sectii
function focReplayTitle(M,isEN){
  var E=isEN,z=M.last-M.first+1,S=M.secs.slice().sort(function(a,b){return b.rows.length-a.rows.length}),sn=function(s){return rSec(s.id)||'—'};
  var t=(E?M.cases+(M.cases===1?' case':' cases'):roNum(M.cases,'cazuri','caz'))+(M.cases===1?(E?', on ':', pe ')+_focRpDate(M,M.first,E,true):z===1?(E?' on a single day':' intr-o singura zi'):(E?' in '+z+' days':' in '+roNum(z,'zile','zi')));
  if(S.length===1)return t+(E?', in ':', in ')+sn(S[0]);
  var r=S.slice(2).reduce(function(a,s){return a+s.rows.length},0);
  return t+': '+S.slice(0,2).map(function(s){return s.rows.length+' in '+sn(s)}).join(', ')+(r?(E?' and '+r+' in other wards':' si '+r+' in alte sectii'):'');
}
// Zilele se numara de la ultimul debut si o spun asa: regula de inchidere de deasupra (focIncubationText) numara de la data cazului (confirmarea).
// ce se stie la sfarsitul zilei i (HTML: cuvintele colorate ca in povestile paginilor)
function focReplayText(M,i,isEN){
  var E=isEN,c=0,l=-1,nw=[],nd=function(n){return E?n+(n===1?' day':' days'):roNum(n,'zile','zi')};
  M.secs.forEach(function(s){s.rows.forEach(function(r){if(r.on<=i){c++;if(r.on>l)l=r.on}if(r.on===i)nw.push(r.name+' ('+rSec(s.id)+')')})});
  var h='<strong>'+esc(_focRpDate(M,i,E,true))+'</strong> · ';
  if(!c)return h+(E?'no case yet':'niciun caz inca');
  if(M.stop!=null&&i>=M.stop)return h+stW('ok',E?'outbreak closed':'focar inchis')+(E?', ':', la ')+nd(M.stop-M.last)+(E?' after the last onset':' de la ultimul debut');
  h+=stW('al',E?c+(c===1?' case':' cases'):roNum(c,'cazuri','caz'));
  return h+(nw.length?(E?', new: ':', nou: ')+esc(nw.slice(0,2).join(', '))+(nw.length>2?(E?' and '+(nw.length-2)+' more':' si inca '+(nw.length-2)):''):', '+nd(i-l)+(E?' without a new onset':' fara debut nou'));
}
function _focRpCut(t){t=t.trim();if(t.length<=46)return t;return t.slice(0,45).replace(/\s+\S*$/,'').replace(/(\s+\S{1,3})+$/,'').replace(/[(,;:\s]+$/,'')+'…'}
// Desenul: coordonatele pe orizontala in procente (textul nu se scaleaza), pe verticala in px. Ce e la dreapta zilei derulate e taiat cu un clip.
function focReplayHTML(f,cs){
  var M=focReplay(f,cs),E=CFG.lang==='en';if(!M)return '';
  var id='foc-rp-'+Object.keys(_focRp).length;_focRp[id]=M;
  var X=function(d){return (d/M.n*100).toFixed(2)+'%'},RH=26,mx=Math.max.apply(null,M.day.concat([1])),bh=Math.min(18,Math.floor(72/mx)),y0=mx*bh+6,y=y0+10,lb='',bars='',g='',ln='',ac='';
  M.day.forEach(function(v,d){for(var k=0;k<v;k++)g+='<rect class="focr-k" x="'+X(d)+'" y="'+(y0-2-(k+1)*bh)+'" width="'+X(1)+'" height="'+bh+'" rx="3"/>'});
  M.secs.forEach(function(s){
    lb+='<text class="focr-s" x="0" y="'+(y+17)+'">'+esc(rSec(s.id)||'—')+'</text>';y+=RH;
    s.rows.forEach(function(r){
      lb+='<text class="focr-n" x="100%" dx="-10" y="'+(y+17)+'">'+esc(r.name)+'</text>';
      bars+='<g><title>'+esc(r.name+': '+(r.cut?(E?'admitted before ':'internat inainte de '):(E?'admitted ':'internat '))+_focRpDate(M,r.from,E)+(E?', onset ':', debut ')+_focRpDate(M,r.on,E)+(r.out==null?'':(E?', discharged ':', externat ')+_focRpDate(M,r.out,E)))+'</title>'+
        '<rect class="focr-b0" x="'+X(r.from)+'" y="'+(y+3)+'" width="'+X(r.on-r.from+1)+'" height="20" rx="4"/><rect class="focr-b1" x="'+X(r.on)+'" y="'+(y+3)+'" width="'+X(r.to-r.on+1)+'" height="20" rx="4"/><circle class="focr-d" cx="'+X(r.on+.5)+'" cy="'+(y+13)+'" r="6"/></g>';
      y+=RH});
    y+=6});
  if(M.acts.length){
    lb+='<text class="focr-s" x="0" y="'+(y+17)+'">'+(E?'Measures':'Masuri')+'</text><text class="focr-u" x="0" y="'+(y+33)+'">'+(E?'at the planned date':'la termenul din plan')+'</text>';
    M.acts.forEach(function(a,k){var ya=y+4+k*21,end=a.d/M.n>.5;
      var cl='<g class="focr-a'+(a.late?' focr-al':a.done?' focr-ok':'')+'" data-d="'+a.d+'">';
      ln+=cl+'<line x1="'+X(a.d+.5)+'" x2="'+X(a.d+.5)+'" y1="'+y0+'" y2="'+(ya+9)+'"/></g>';   // liniile intai: textele stau peste ele
      ac+=cl+'<title>'+esc(_focRpDate(M,a.d,E)+': '+a.t+(a.done?(E?' (completed)':' (finalizata)'):a.late?(E?' (overdue)':' (depasita)'):''))+'</title>'+
        '<circle cx="'+X(a.d+.5)+'" cy="'+(ya+9)+'" r="4"/><text x="'+X(a.d+.5)+'" dx="'+(end?-10:10)+'" y="'+(ya+13)+'"'+(end?' text-anchor="end"':'')+'>'+esc(_focRpCut(a.t))+'</text></g>'});
    y+=Math.max(2,M.acts.length)*21+8}
  var H=y+22,st=Math.max(1,Math.ceil(M.n/12)),ax='';
  for(var d=0;d<M.n;d++){if(M.n<=45||d%st===0)ax+='<line class="focr-g" x1="'+X(d)+'" x2="'+X(d)+'" y1="'+y0+'" y2="'+(y+2)+'"/>';
    if(d%st===0&&d>0&&d<M.n-st/2)ax+='<text class="focr-x" x="'+X(d+.5)+'" y="'+(y+18)+'">'+_focRpDate(M,d,E)+'</text>'}
  var miss=[M.out?(E?M.out+(M.out===1?' refuted case':' refuted cases'):roNum(M.out,'cazuri infirmate','caz infirmat')):'',M.noDate?(E?M.noDate+(M.noDate===1?' case without a date':' cases without a date'):roNum(M.noDate,'cazuri fara data','caz fara data')):''].filter(Boolean).join(', ');
  return '<div class="foc-sec focr" id="'+id+'"><strong class="foc-sec-h">'+esc(focReplayTitle(M,E))+'</strong><div data-ply="1"></div>'+
    '<div class="focr-w"><div class="focr-in"><svg class="focr-lb" height="'+H+'" aria-hidden="true"><text class="focr-u" x="0" y="'+(y0-6)+'">'+(E?'Onsets per day':'Debuturi pe zi')+'</text>'+lb+'</svg>'+
    '<svg class="focr-t" height="'+H+'" role="img" aria-label="'+esc(focReplayTitle(M,E))+'"><defs><clipPath id="'+id+'-c"><rect x="0" y="0" width="100%" height="'+H+'"/></clipPath></defs>'+ax+
    '<g clip-path="url(#'+id+'-c)">'+g+bars+'</g><line class="focr-l" x1="0" x2="100%" y1="'+y0+'" y2="'+y0+'"/>'+ln+'<line class="focr-now hidden" x1="0" x2="0" y1="0" y2="'+(y+2)+'"/>'+ac+'</svg></div></div>'+
    '<div class="focr-lg">'+(E?'<i class="focr-i0"></i> in hospital <i class="focr-i1"></i> after onset <i class="focr-i2"></i> onset of symptoms (without it, the confirmation date)':'<i class="focr-i0"></i> internat <i class="focr-i1"></i> dupa debut <i class="focr-i2"></i> debutul simptomelor (fara el, data confirmarii)')+
      (M.more?'<br>'+(E?'The outbreak is still open; the drawing stops on ':'Focarul e inca deschis; desenul se opreste pe ')+_focRpDate(M,M.n-1,E,true)+'.':'')+(miss?'<br>'+(E?'Not drawn: ':'Nu apar in desen: ')+miss+'.':'')+'</div></div>';
}
// leaga butonul de fiecare focar deschis (dupa ce pagina e scrisa)
function focReplayMount(root){
  [].slice.call((root||document).querySelectorAll('.focr')).forEach(function(el){
    var M=_focRp[el.id];if(!M)return;
    var clip=el.querySelector('clipPath rect'),now=el.querySelector('.focr-now'),A=[].slice.call(el.querySelectorAll('.focr-a')),isEN=CFG.lang==='en';
    playMount(el.querySelector("[data-ply]"),{n:M.n,smooth:true,label:function(i){return focReplayText(M,i,isEN)},draw:function(i,x){
      var end=i>=M.n-1,p=(Math.min(x+1,M.n)/M.n*100).toFixed(2)+'%';
      clip.setAttribute('width',p);now.setAttribute('x1',p);now.setAttribute('x2',p);now.classList.toggle('hidden',end);
      A.forEach(function(g){g.classList.toggle('focr-off',+g.dataset.d>i)});
    }});
  });
}
