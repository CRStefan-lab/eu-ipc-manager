// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Fisa sectiei (1.3, cererea userului din 23.12.2026): o pagina A4 pentru medicul sef, din vederea „Pe sectie” a dashboard-ului
// ═════════════════════════════════════════════════════════════
// Titlul spune constatarea, apoi cel mult trei propozitii, cel mult patru cifre fata de anul trecut, cazurile pe luni, masurile ramase deschise,
// neconformitatile din autocontrol si semnaturile. Se deschide in fereastra proprie si se printeaza de acolo; nu se salveaza nimic in baza.
// Fara date de pacient (nici initiale): fisa pleaca din compartiment. Nicio formula noua: iaamRateCases, ratePer1000, iaamMdrStats, dddPeriod / dddYoY,
// acFamCount, focActionLate, aceleasi ca pe pagini. Comparatia merge pe aceleasi luni din anul trecut (regula de la 1.2).

// Partea pura. d = {iaam, audits, outbreaks (toate), micro (tot store-ul autocontrol), ha, haP (getHospitalActivity y / y-1), nc: [{date, what, res}]
// (neconformitatile sectiei din anul y, toate metodele), lastAc (ultima luna cu un test al sectiei)}; lm = yearLastMonth(y)
function fisaSecFrom(d,sec,y,lm){
  var mine=function(L,yy){return (L||[]).filter(function(r){return r.section===sec&&+r.year===yy})},omz=function(h,m){var mo=((h&&h.months)||[])[m-1],s=mo&&(mo.sections||[]).find(function(x){return x.section_id===sec});return s?+s.omzile||0:0};
  var ia=iaamRateCases(mine(d.iaam,y)),iaP=iaamRateCases(mine(d.iaam,y-1)),anyP=(d.iaam||[]).some(function(r){return +r.year===y-1}),au=mine(d.audits,y),auP=mine(d.audits,y-1),mi=mine(d.micro,y),miP=mine(d.micro,y-1);
  var top=function(L,f){return L.reduce(function(a,r){return Math.max(a,f(r)||0)},0)},mon=function(r){return +r.month||0};
  // lunile ratei = cele in care sectia are zile-pacient; perioada fisei = pana la ultima luna cu ceva inregistrat in sectie
  var ms=[];for(var m=1;m<=lm;m++)if(omz(d.ha,m)>0)ms.push(m);
  // 1.4: un audit fara procent nu lungeste perioada fisei (ar aduna luni in plus in cifrele anului trecut), decat cand sectia nu are altceva
  var E1=function(L){return Math.min(lm,Math.max(ms.length?ms[ms.length-1]:0,top(ia,mon),top(L,_audMonth),top(mi,mon),+d.lastAc||0))},e=E1(au.filter(function(r){return audPct(r)!==null}))||E1(au);
  if(!e)return null;
  var to=function(L,f){return L.filter(function(r){return f(r)<=e})},cur=to(ia,mon),prev=to(iaP,mon),sum=function(h){return ms.reduce(function(t,x){return t+omz(h,x)},0)};
  var same=ms.length>0&&ms.every(function(x){return omz(d.haP,x)>0}),rc=haInMonths(ia,ms);
  var bm=function(L){var o=Array(e).fill(0);L.forEach(function(r){var k=mon(r);if(k>=1&&k<=e)o[k-1]++});return o};
  // focarul care explica cele mai multe cazuri ale sectiei (cel putin doua)
  var o=sitOutbreakOf(d.outbreaks,cur),ids={};if(o&&o.n<2)o=null;if(o)(o.f.case_ids||[]).forEach(function(i){ids[i]=1});
  var fm=o?bm(cur.filter(function(r){return ids[r.id]})):Array(e).fill(0);
  var aC=to(au,_audMonth),aP=to(auP,_audMonth),low=aC.filter(function(r){return audPct(r)!==null}).sort(function(a,b){return audPct(a)-audPct(b)});
  // masurile: din focarele deschise care ating sectia (cu stare), apoi cele cerute la audituri (fara stare in aplicatie), cu termen
  var acts=[];(d.outbreaks||[]).filter(function(f){return f.status!=='inchis'&&((f.sections||[]).indexOf(sec)>=0||(o&&o.f.id===f.id))}).forEach(function(f){(f.actions||[]).forEach(function(a){
    if(a.status!=='finalizat'&&a.action)acts.push({t:a.action,who:a.responsible||'',due:a.deadline||'',late:focActionLate(a)})})});
  acts.sort(function(a,b){return String(a.due||'9').localeCompare(String(b.due||'9'))});
  var aud=au.filter(function(r){return _audMonth(r)<=lm&&String(r.measures||'').trim()}).sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))}).map(function(r){return {type:r.audit_type,date:r.date,t:String(r.measures).trim(),who:r.measure_responsible||'',due:r.measure_deadline||'',pct:audPct(r)}});
  return {y:y,sec:sec,e:e,ms:ms,cases:cur.length,casesP:prev.length,hasP:anyP,out:cur.length-haInMonths(cur,ms).length,
    rate:ms.length?ratePer1000(rc.length,sum(d.ha)):null,rateP:same&&anyP?ratePer1000(haInMonths(iaP,ms).length,sum(d.haP)):null,
    mdr:iaamMdrStats(cur),mdrP:iaamMdrStats(prev),bm:bm(cur),bmP:bm(prev),fm:fm,foc:o?{n:o.n,open:o.f.status!=='inchis',name:o.f.name||''}:null,
    aud:audAvg(aC),audP:audAvg(aP),audN:low.length,audT:aC.length,low:low.slice(0,2).map(function(r){return {type:r.audit_type,pct:audPct(r)}}),
    ac:acFamCount('micro',to(mi,mon)),acP:acFamCount('micro',to(miP,mon)),acts:acts,auds:aud,
    nc:(d.nc||[]).slice().sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))})};
}
async function fisaSecData(sec,y){
  var lm=yearLastMonth(y),at=await ga('atp'),uv=await ga('uvcheck'),mi=await ga('autocontrol'),of=function(L){return L.filter(function(r){return r.section===sec&&+r.year===y})},E=CFG.lang==='en';
  var nc=of(mi).filter(function(r){return r.result!=='conform'}).map(function(r){return {date:r.date,what:rProbe(r.probe_type)+(r.details?': '+r.details:''),res:r.organism||''}})
    .concat(of(at).filter(function(r){return atpVerdict(r)==='neconform'}).map(function(r){var p=atpTestType(r)==='protein';return {date:r.date,what:(p?_acFamName('prot',E):'ATP')+': '+atpSampleName(r),res:atpResultText(r,E)}}))
    .concat(of(uv).filter(_uvNc).map(function(r){return {date:r.date,what:_acFamName('uv',E)+': '+(_cfgItemName(CFG.uv_surface_types||[],r.surface)||'—'),res:E?'marker visible':'marker vizibil'}}));
  var last=of(at).concat(of(uv)).reduce(function(a,r){return Math.max(a,_maMonth(r)||0)},0);
  var D=fisaSecFrom({iaam:await ga('iaam'),audits:await ga('audits'),outbreaks:(await ga('outbreaks')).filter(function(f){return +f.year===y||f.status!=='inchis'}),micro:mi,ha:await getHospitalActivity(y),haP:await getHospitalActivity(y-1),nc:nc,lastAc:last},sec,y,lm);
  if(!D)return null;
  var atb=await ga('atb_consum'),P=await dddPeriod(atb,y,sec,_haR(1,D.e)),own=atb.filter(function(r){return r.section===sec&&+r.year===y});
  D.ddd=own.length?dddRateOn(own,P):null;var Y=D.ddd!=null?await dddYoY(atb,y,sec,P):null;D.dddP=Y&&Y.same?Y.prev:null;
  return D;
}
function _fisaPer(D){return (D.e===12?'':periodLabel(1,D.e)+' ')+D.y}
// titlul: cate cazuri, fata de anul trecut, si focarul care explica o parte din ele
function fisaSecTitle(D,isEN){
  var E=isEN,n=D.cases,p=D.casesP,w=esc(rSec(D.sec)),h=w+': ';
  if(!n)h+=E?'no HAI cases':'niciun caz IAAM';else h+=E?n+(n===1?' HAI case':' HAI cases'):roNum(n,'cazuri IAAM','caz IAAM');
  if(D.hasP){var k=Math.abs(n-p);
    if(!n)h+=p?(E?', '+p+' last year':', '+p+' anul trecut'):(E?', as last year':', ca anul trecut');
    else h+=n===p?(E?', the same as last year':', la fel ca anul trecut'):n>p?(E?', '+k+' more than last year':', cu '+k+' mai mult'+(k===1?'':'e')+' decat anul trecut'):(E?', '+k+' fewer than last year':', cu '+k+' mai putin'+(k===1?'':'e')+' decat anul trecut')}
  if(!D.foc)return h;
  var M=[];D.fm.forEach(function(v,i){if(v)M.push(i)});var full=T('months_full'),mw=M.length===1?(E?' in '+full[M[0]]:' in '+full[M[0]].toLowerCase()):'';
  var all=D.foc.n===n,t=all?(E?'all from one outbreak':'toate din acelasi focar'):(E?D.foc.n+mw+', from one outbreak':D.foc.n+mw+', din acelasi focar');
  return h+(D.hasP&&n>p||all?'; ':(E?', but ':', dar '))+stW(D.foc.open?'al':'b',t);
}
// propozitiile de sub titlu, doar ce nu spun cifrele: germenii MDR, cel mai slab audit, rata care lipseste
function fisaSecParas(D,isEN){
  var E=isEN,P=[],of=function(m){return m.mdr+(E?' of ':' din ')+m.elig};
  if(D.mdr.elig){var t=stTrend(D.mdr.pct,D.mdrP.pct,'pp','down',E,1);
    P.push((E?'MDR organisms in ':'Germeni MDR la ')+stW(t?t.cls:'b',of(D.mdr))+(E?(D.mdr.elig===1?' case that can be MDR':' cases that can be MDR'):(D.mdr.elig===1?' caz care poate fi MDR':' cazuri care pot fi MDR'))+(D.hasP&&D.mdrP.elig?(E?' ('+of(D.mdrP)+' last year)':' ('+of(D.mdrP)+' anul trecut)'):'')+'.')}
  if(D.audN>1&&D.low.length){var lo=D.low[0];
    P.push((E?'The lowest audit: ':'Cel mai slab audit: ')+esc(_audCatName(lo.type))+' ('+stW(lo.pct<60?'al':lo.pct<80?'wn':'b',fnd(lo.pct,1)+'%')+').')}
  if(D.rate==null&&D.cases)P.push(E?'The patient-days of the ward are not entered, so there is no rate.':'Zilele-pacient ale sectiei nu sunt introduse, deci nu exista rata.');
  else if(D.out)P.push(E?(D.out===1?'1 case is':D.out+' cases are')+' in months without patient-days, so not in the rate.':(D.out===1?'Un caz e':roNum(D.out,'cazuri sunt','caz e'))+' in luni fara zile-pacient, deci nu intra in rata.');
  return P;
}
// cifrele: {v, l, sub, st (culoarea schimbarii fata de anul trecut, stTrend)}; una fara date nu apare
function fisaSecFigs(D,isEN){
  var E=isEN,F=[],s=function(v){return v==null?'':v+' in '+(D.y-1)},pl=D.ms.length&&D.ms.length<D.e?haMonthsLabel(D.ms):'',cl=function(c,p,m,g,d){var t=stTrend(c,p,m,g,E,d);return t?t.cls:'b'};
  if(D.rate!=null)F.push({v:fnd(D.rate,2),l:E?'HAI per 1000 patient-days':'IAAM la 1000 zile-pacient',sub:[pl,s(D.rateP==null?null:fnd(D.rateP,2))].filter(Boolean).join(' · '),st:cl(D.rate,D.rateP,'rel','down',2)});
  else F.push({v:D.cases,l:E?(D.cases===1?'HAI case':'HAI cases'):(D.cases===1?'caz IAAM':'cazuri IAAM'),sub:D.hasP?s(D.casesP):'',st:'b'});
  if(D.aud!=null)F.push({v:fnd(D.aud,1)+'%',l:D.audN===1?(D.audT>1?(E?'the only audit with a percentage':'singurul audit cu procent'):E?'the one audit of the ward':'singurul audit al sectiei'):(E?'average of '+D.audN+' audits':'media a '+roNum(D.audN,'audituri','audit')),sub:s(D.audP==null?null:fnd(D.audP,1)+'%'),st:cl(D.aud,D.audP,'pp','up',1)});
  var of=function(c){return c.conf+(E?' of ':' din ')+c.n},pc=function(c){return c.n?c.conf/c.n*100:null};
  if(D.ac.n)F.push({v:of(D.ac),l:E?'microbiological samples compliant':'probe microbiologice conforme',sub:D.acP.n?s(of(D.acP)):'',st:cl(pc(D.ac),pc(D.acP),'pp','up',1)});
  if(D.ddd!=null)F.push({v:fnd(D.ddd,1),l:E?'DDD per 100 patient-days':'DDD la 100 zile-pacient',sub:s(D.dddP==null?null:fnd(D.dddP,1)),st:cl(D.ddd,D.dddP,'rel','down',1)});
  return F;
}
// cazurile pe luni: o pereche de bare pe luna (anul trecut gri, anul acesta plin; luna cu cazuri din focar in culoarea de alarma), masurate de la zero
function fisaSecChart(D,isEN){
  if(!D.cases&&!D.casesP)return '';
  var E=isEN,W=690,H=112,n=D.e,w=W/n,b=Math.min(24,w/2-3),mx=Math.max.apply(null,D.bm.concat(D.bmP,[1])),g='';
  D.bm.forEach(function(v,i){var c=w*i+w/2,hh=function(x){return x/mx*(H-22)},r=function(x,val,f){return val?'<rect x="'+x.toFixed(1)+'" y="'+(H-hh(val)).toFixed(1)+'" width="'+b.toFixed(1)+'" height="'+hh(val).toFixed(1)+'" fill="'+f+'"/>':''};
    g+=(D.hasP?r(c-b-1,D.bmP[i],pal('rule',true)):'')+r(D.hasP?c+1:c-b/2,v,D.fm[i]?pal('alarm',true):pal('neutral',true))+
      (v?'<text x="'+(D.hasP?c+1+b/2:c).toFixed(1)+'" y="'+(H-hh(v)-5).toFixed(1)+'" class="b">'+v+'</text>':'')+'<text x="'+c.toFixed(1)+'" y="'+(H+17)+'">'+MO[i]+'</text>'});
  return '<h2>'+(E?'HAI cases by month':'Cazuri IAAM pe luna')+'</h2><p class="k">'+(D.hasP?'<i class="p"></i>'+(D.y-1)+' ':'')+'<i class="c"></i>'+D.y+(D.foc?' <i class="f"></i>'+(E?D.y+', a month with cases from the outbreak':D.y+', luna cu cazuri din focar'):'')+'</p>'+
    '<svg viewBox="0 0 '+W+' '+(H+22)+'" role="img" aria-label="'+(E?'HAI cases by month':'Cazuri IAAM pe luna')+'">'+g+'<line x1="0" x2="'+W+'" y1="'+H+'" y2="'+H+'"/></svg>';
}
const FISA_MAX_ACT=5,FISA_MAX_AUD=2,FISA_MAX_NC=4,FISA_MAX_TXT=110;   // cat incape pe o pagina; restul se numara, un text mai lung se taie la cuvant
function _fisaCut(t){t=String(t||'').trim();return t.length<=FISA_MAX_TXT?t:t.slice(0,FISA_MAX_TXT-1).replace(/\s+\S*$/,'')+'…'}
function fisaSecHTML(D,isEN,today){
  var E=isEN,hosp=esc(CFG.hospital_name||''),c=function(r){return pal(r,true)},more=function(n,pl,sg){return n>0?'<p class="m">'+(E?'and '+n+' more':'si inca '+roNum(n,pl,sg))+'</p>':''};
  var due=function(a){return a.due?(E?'due ':'termen ')+esc(fmtDate(a.due)):(E?'no deadline':'fara termen')};
  var css='@page{size:A4;margin:14mm 15mm}*{box-sizing:border-box}body{font-family:Inter,"Segoe UI",Arial,sans-serif;font-size:13px;line-height:1.5;color:'+c('ink')+';max-width:700px;margin:24px auto;padding:0 16px;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
    '.h{display:flex;justify-content:space-between;gap:16px;color:'+c('chart-text')+'}h1{font-size:24px;line-height:1.25;margin:10px 0 8px;color:'+c('neutral')+'}h2{font-size:14px;margin:14px 0 2px;color:'+c('neutral')+'}p{margin:0 0 4px}.t{font-size:14px}'+
    '.ac-st-ok{color:'+c('ok')+';font-weight:700}.ac-st-wn{color:'+c('warn-ink')+';font-weight:700}.ac-st-al{color:'+c('alarm')+';font-weight:700}.ac-st-b{font-weight:700}'+
    '.g{display:flex;gap:10px;margin:14px 0 0}.g div{flex:1 1 0;background:'+c('neutral-bg')+';border-radius:6px;padding:10px 12px}.g b{display:block;font-size:20px;line-height:1.3;white-space:nowrap}.g span,.g small{display:block}.g small{font-size:12px;color:'+c('chart-text')+'}'+
    'svg{display:block;width:100%}svg text{font-size:12px;text-anchor:middle;fill:'+c('chart-text')+'}svg .b{font-weight:700;fill:'+c('ink')+'}svg line{stroke:'+c('chart-text')+'}'+
    '.k{font-size:12px;color:'+c('chart-text')+'}.k i{display:inline-block;width:10px;height:10px;margin:0 5px 0 12px}.k i:first-child{margin-left:0}.k .p{background:'+c('rule')+'}.k .c{background:'+c('neutral')+'}.k .f{background:'+c('alarm')+'}'+
    'table{width:100%;border-collapse:collapse}td{padding:4px 10px 4px 0;font-size:12px;line-height:1.4;border-bottom:1px solid '+c('rule')+';vertical-align:top}td:last-child{padding-right:0}.n{width:84px;white-space:nowrap}.w{width:150px}.r{width:176px;text-align:right;white-space:nowrap}tr{page-break-inside:avoid}.m,.s{font-size:12px;color:'+c('chart-text')+'}'+
    '.z{display:flex;justify-content:space-between;gap:24px;margin-top:28px;page-break-inside:avoid}button{font:inherit;padding:8px 16px;margin-bottom:16px;cursor:pointer}@media print{button{display:none}body{margin:0;padding:0;max-width:none}}@media(max-width:560px){.g{flex-wrap:wrap}.g div{flex-basis:40%}}';
  var A=D.acts.slice(0,FISA_MAX_ACT),U=D.auds.slice(0,FISA_MAX_AUD),N=D.nc.slice(0,FISA_MAX_NC),h='';
  h+='<div class="h"><span>'+(hosp?hosp+' · ':'')+(E?'Ward sheet':'Fisa sectiei')+'</span><span>'+_fisaPer(D)+'</span></div><h1>'+fisaSecTitle(D,E)+'</h1>'+(function(P){return P.length?'<p class="t">'+P.join(' ')+'</p>':''})(fisaSecParas(D,E));
  h+='<div class="g">'+fisaSecFigs(D,E).map(function(f){return '<div><b>'+stW(f.st,f.v)+'</b><span>'+f.l+'</span>'+(f.sub?'<small>'+f.sub+'</small>':'')+'</div>'}).join('')+'</div>'+fisaSecChart(D,E);
  if(A.length)h+='<h2>'+(E?'Outbreak measures still open':'Masuri de focar inca deschise')+'</h2><table>'+A.map(function(a){return '<tr><td>'+esc(_fisaCut(a.t))+'</td><td class="w">'+esc(a.who)+'</td><td class="r">'+(a.late?stW('al',due(a)+(E?', overdue':', depasit')):due(a))+'</td></tr>'}).join('')+'</table>'+more(D.acts.length-A.length,'masuri','masura');
  if(U.length)h+='<h2>'+(E?'Measures requested at audits':'Masuri cerute la audituri')+'</h2><table>'+U.map(function(a){return '<tr><td><b>'+esc(_audCatName(a.type))+'</b>'+(a.pct!=null?' ('+fnd(a.pct,1)+'%)':'')+': '+esc(_fisaCut(a.t))+'</td><td class="w">'+esc(a.who)+'</td><td class="r">'+due(a)+'</td></tr>'}).join('')+'</table>'+more(D.auds.length-U.length,'audituri cu masuri','audit cu masuri');
  h+='<h2>'+(E?'Non-compliant in self-inspection':'Neconforme in autocontrol')+'</h2>'+(N.length?'<table>'+N.map(function(r){return '<tr><td class="n">'+esc(fmtDate(r.date))+'</td><td>'+esc(_fisaCut(r.what))+'</td><td class="w">'+esc(r.res)+'</td></tr>'}).join('')+'</table>'+more(D.nc.length-N.length,'rezultate','rezultat')
    :'<p>'+(E?'No non-compliant result in '+D.y+'.':'Niciun rezultat neconform in '+D.y+'.')+'</p>');
  h+='<div class="z"><span>'+(E?'Head of ward ':'Medic sef sectie ')+'..............................</span><span>'+(E?'IPC team ':esc(_team('n','cap'))+' ')+'..............................</span></div>'+
    '<p class="s">'+(E?'Prepared on ':'Intocmita la ')+today+(E?'. Cases are counted, with no patient data.':'. Cazurile sunt doar numarate, fara date de pacient.')+'</p>';
  return '<!DOCTYPE html><html lang="'+(E?'en':'ro')+'"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(rSec(D.sec))+' '+_fisaPer(D)+'</title><style>'+css+'</style></head><body><button type="button" onclick="window.print()">'+(E?'Print':'Printeaza')+'</button>'+h+'</body></html>';
}
// o fisa mai lunga decat pagina (cel mult patru liste, dar textele le scrie spitalul) se micsoreaza la printare cat sa incapa pe A4: 297 mm fara margini
const FISA_PAGE_H=1000;
function _fisaFit(w){
  var d=w.document,a=d.querySelector('.h').getBoundingClientRect().top,b=d.querySelector('.s').getBoundingClientRect().bottom,z=FISA_PAGE_H/(b-a);
  if(!(z<1))return;
  var st=d.createElement('style');st.textContent='@media print{body{zoom:'+z.toFixed(3)+'}}';d.head.appendChild(st);
}
// fereastra se deschide in click (altfel browserul o blocheaza), apoi se umple cand datele sunt citite
async function fisaSecOpen(){
  var isEN=CFG.lang==='en',w=window.open('about:blank','_blank');
  if(!w){alert(_M('Browser-ul a blocat fereastra noua. Permite pop-up-uri pentru aceasta aplicatie.'));return}
  try{
    var D=await fisaSecData(dashSecId(),A.year);
    if(!D){w.close();showToast(isEN?'Nothing is recorded in this ward in '+A.year+'.':'Nimic inregistrat in aceasta sectie in '+A.year+'.');return}
    w.document.write(fisaSecHTML(D,isEN,fmtDateNow()));w.document.close();_fisaFit(w);
  }catch(e){w.close();errAlert(e,'Fisa sectiei nu s-a putut deschide.','The ward sheet could not be opened.')}
}
