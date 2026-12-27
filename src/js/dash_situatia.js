// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Dashboard, vederea „Situatia” (1.3): povestea perioadei, doua grafice, un tabel
// ═════════════════════════════════════════════════════════════
// 1.3 (alegerea userului, 23.12.2026, macheta „Situatia”) - in locul celor ~13 carduri si al celor patru grafice: povestea perioadei (stBox, ca pe
// pagini), doua grafice al caror titlu e constatarea (IAAM pe luni, cu anul trecut; IAAM pe sectii, anul trecut -> anul acesta) si un tabel cu toti
// indicatorii, pe un rand fiecare. Nicio formula noua: cifrele sunt ale paginilor si ale Raportului Anual (collectAllData, iaamRateCases, dddYoY,
// acFamCount, wasteRates, ppsTotals, trainingCoverage), iar comparatia merge pe lunile cu date in amandoi anii (1.2).
// „Personalizeaza”: fiecare rand si grafic pastreaza cheia cardului pe care il inlocuieste (kpi, acMethods, audKpi, docsKpi, charts, desChart), deci o
// configurare salvata ascunde ce ascundea; povestea are cheia ei, sitStory.

// lunile 1..12 cu valoarea lui f(m); null = luna fara date (regula 0.7 si monthsEntered)
function _sitMonths(f){var o=[];for(var m=1;m<=12;m++){var v=f(m);o.push(v==null||!isFinite(v)?null:+v)}return o}
// „Pe luni” (cererea userului, 23.12.2026: doua linii fara scala, cu anul trecut suprapus, se citeau gresit): o bara pe luna, doar anul acesta, pe
// 12 locuri fixe (ian–dec), de la zero (un procent: pana la 100 %), deci inaltimea e cifra, nu diferenta marita; o luna fara date e un loc gol. Sub
// bare, luna de urmarit in cuvinte: maximul, iar unde mai mult e mai bine (good:'up') minimul; aceeasi luna e bara plina. '' sub trei luni cu date.
function sitBars(ser,o,isEN){
  var ms=[];(ser||[]).forEach(function(v,i){if(v!=null)ms.push(i)});if(ms.length<3)return '';
  var up=o.good==='up',val=function(i){return +(+ser[i]).toFixed(o.dec)},f=function(i){return fnd(ser[i],o.dec)+(o.u||'')};
  var k=ms.reduce(function(a,i){return (up?val(i)<val(a):val(i)>val(a))?i:a},ms[0]),flat=ms.every(function(i){return val(i)===val(ms[0])});
  var top=o.u==='%'?100:Math.max.apply(null,ms.map(function(i){return +ser[i]})),H=26,W=12;
  var b=ms.map(function(i){var h=top>0?Math.max(ser[i]>0?2:0,+ser[i]/top*H):0;
    return '<rect class="sit-b'+(i===k&&!flat?' sit-b1':'')+'" x="'+(i*W+1)+'" y="'+(H-h).toFixed(1)+'" width="'+(W-3)+'" height="'+h.toFixed(1)+'"/><rect class="sit-bh" x="'+(i*W)+'" y="0" width="'+W+'" height="'+(H+2)+'"><title>'+MO[i]+': '+f(i)+'</title></rect>'}).join('');
  var word=flat?(isEN?'the same every month':'la fel in fiecare luna'):(up?(isEN?'lowest':'minim'):(isEN?'highest':'maxim'))+' '+f(k)+' in '+(isEN?MO[k]:MO[k].toLowerCase());
  return '<svg class="sit-sp" width="'+(12*W)+'" height="'+(H+2)+'" role="img" aria-label="'+esc(word)+'"><line class="sit-l0" x1="0" x2="'+(12*W)+'" y1="'+(H+.5)+'" y2="'+(H+.5)+'"/>'+b+'</svg><small>'+esc(word)+'</small>';
}
// tinta unui rand = obiectivul SMART activ al anului care masoara acelasi lucru (aceeasi alegere ca _calcAutoValue: modulul categoriei, apoi titlul);
// starea se calculeaza cu _getObjStatus pe cifra randului. Fara obiectiv: null (randul n-are tinta, nu se inventeaza un prag).
function sitTarget(objs,kind,v){
  var o=(objs||[]).find(function(x){
    if(x.source_type!=='auto'||x.target==null||x.target==='')return false;
    var c=ipcCatById(x.ipc_category_id),sm=c&&c.source_module,t=String(x.title_ro||'').toLowerCase();
    if(kind==='rate')return sm==='iaam'&&!/cauti|clabsi|vap|ssi|24/.test(t);
    if(kind==='access')return sm==='atb_consum'&&/aware|access/.test(t);
    if(kind==='ddd')return sm==='atb_consum'&&!/aware|access/.test(t);
    if(kind==='audits')return sm==='audit'&&c.audit_type==='agregat';
    return kind==='training'&&sm==='trainings';
  });
  if(!o)return null;
  var u=_objUnit(o);
  return {t:+o.target,op:o.operator,txt:(o.operator==='gte'?'≥ ':'≤ ')+fn(+o.target)+(u==='%'?'%':u==='\u2030'?'':u?' '+_objUnitLabel(u):''),st:v==null?'neinregistrat':_getObjStatus(v,o.target,o.operator)};
}
// sectiile dupa schimbare: [{id, p, c}] din cazurile aceleiasi perioade (cur, prev), cele mai multe cazuri primele. Cheia = sectia fisei (r.section),
// ca in povestea paginii IAAM si in vederea „Pe sectie”.
function sitWards(cur,prev){
  var m={};(cur||[]).forEach(function(r){var k=r.section||'';if(!k)return;(m[k]=m[k]||{id:k,p:0,c:0}).c++});
  (prev||[]).forEach(function(r){var k=r.section||'';if(!k)return;(m[k]=m[k]||{id:k,p:0,c:0}).p++});
  return Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return b.c-a.c||b.p-a.p||String(rSec(a.id)).localeCompare(String(rSec(b.id)))});
}
// o schimbare pe sectie conteaza de la 3 cazuri si de la jumatate din anul trecut (2 -> 9 da; 12 -> 15 nu): 'al' in crestere, 'ok' in scadere, '' altfel
function sitWardState(w){var d=w.c-w.p;if(Math.abs(d)<3||Math.abs(d)<w.p/2)return '';return d>0?'al':'ok'}

// Toate datele vederii, o singura data. y = anul din bara de sus.
async function dashSitData(y){
  const d=await collectAllData(y),pd=y-1,hp=d.haP,ha=await getHospitalActivity(y),haPv=await getHospitalActivity(pd);
  const allI=await ga('iaam'),ia=iaamRateCases(d.ia),pAll=iaamRateCases(d.pIa),rs=regStart(allI,r=>[r.year,r.month]);
  // luni = lunile cu zile-pacient ale anului (haPeriod); fara niciuna, pana la ultima luna cu cazuri (nu pana la luna de azi)
  const e=dataLastMonth(ia,y)||d.lm,ms=hp&&!hp.none?hp.months:_haR(1,Math.max(e,1));
  // comparatia cu anul trecut: doar cand registrul IAAM exista deja in toate lunile (regStart, ca in Raportul Anual; altfel lunile de dinaintea lui ar
  // parea „0 cazuri”) si cand in anul ales s-a introdus ceva (un an abia inceput nu e o scadere la 0). Registru inceput la mijloc: `part`, pe lunile comune.
  const cm=regMonths(ms,pd,rs),hasP=pAll.length>0&&cm.length===ms.length&&(ia.length>0||!!(hp&&!hp.none));
  const cur=haInMonths(ia,ms),prev=hasP?haInMonths(pAll,ms):[],per=ms.length===12?'':haMonthsLabel(ms);
  const omz=(h,L)=>L.reduce((t,m)=>{const mo=h.months[m-1];return t+(mo&&_haEntered(mo.omzile)?+mo.omzile:0)},0);
  const msP=hp&&!hp.none?cm.filter(m=>{const mo=haPv.months[m-1];return mo&&+mo.omzile>0}):[],same=msP.length>0&&msP.length===ms.length;
  const days=_zilePacient(d.omZile,d.de),rate=ratePer1000(cur.length,days);
  const rateP=hasP&&same?ratePer1000(prev.length,omz(haPv,ms)):null;
  const inM=L=>L.filter(r=>msP.indexOf(+r.month)>=0);
  // o parte din luni: cifrele pe lunile comune (yoyPartNote), fara sageata
  const part=pAll.length&&!same&&msP.length&&omz(ha,msP)>0?yoyPartNote(msP,y,fnd(inM(ia).length/omz(ha,msP)*1000,2),fnd(inM(pAll).length/omz(haPv,msP)*1000,2),CFG.lang==='en'):'';
  const cnt=L=>_sitMonths(m=>L.filter(r=>+r.month===m).length);
  const ibm=iaamMonthsEntered(cnt(ia),hp).map((v,i)=>i>=d.lm&&!v?null:v),pbm=pAll.length?iaamMonthsEntered(cnt(pAll),await haPeriod(pd,1,12)).map((v,i)=>pd*12+i+1<rs?null:v):Array(12).fill(null);
  const outb=await ga('outbreaks'),open=outb.filter(f=>f.status!=='inchis'&&(+f.year===y||(+f.year<y&&y===new Date().getFullYear())));
  const byId={},iaId={};if(open.length)allI.forEach(r=>{byId[r.id]=r});ia.forEach(r=>{iaId[r.id]=1});
  // un focar scris in alt an, cu cazuri in anul ales, e tot focarul acelor cazuri
  return {y,byId,d,ia,pAll,hasP,cur,prev,ms,per,rate,rateP,days,part,ha,haPv,ibm,pbm,omz,hp,outb:outb.filter(f=>+f.year===y||open.indexOf(f)>=0||(f.case_ids||[]).some(id=>iaId[id])),open,late:open.reduce((n,f)=>n+(f.actions||[]).filter(focActionLate).length,0),
    trRate:stTrend(rate,rateP,'rel','down',CFG.lang==='en',2),objs:d.objectives,wards:sitWards(cur,prev)};
}
function _haR(a,b){const o=[];for(let m=a;m<=b;m++)o.push(m);return o}

// Randurile tabelului: {dw, k, l, v, p, dec, u, mode, good, ser: 12 luni ale anului acesta, tg, go, per, note, neu (fara culoare pe schimbare),
// nocmp (cifra de anul trecut fara schimbare: perioade care nu se compara)}
async function dashSitRows(S,isEN){
  const E=isEN,y=S.y,d=S.d,R=[],mL=ms=>ms.length===12?'':haMonthsLabel(ms),lbl=e=>e&&e<12?periodLabel(1,e):'';
  // infectii
  R.push({dw:'kpi',k:'rate',l:E?'HAI per 1000 patient-days':'IAAM la 1000 zile-pacient',v:S.rate,p:S.rateP,dec:2,mode:'rel',good:'down',go:"nav('iaam')",per:S.per,note:S.part,
    ser:_sitMonths(m=>S.ibm[m-1]==null||!(+(S.ha.months[m-1]||{}).omzile>0)?null:S.ibm[m-1]/+S.ha.months[m-1].omzile*1000)});
  const md=iaamMdrStats(S.cur),mdP=iaamMdrStats(S.prev);
  R.push({dw:'kpi',k:'mdr',l:E?'MDR, of the cases that can be MDR':'MDR, din cazurile care pot fi MDR',v:md.pct,p:mdP.pct,dec:1,u:'%',mode:'pp',good:'down',go:"nav('iaam')",per:S.per,x:md.elig?md.mdr+(E?' of ':' din ')+md.elig:''});
  const pp=ppsTotals(d.pps),ppP=ppsTotals((await ga('pps')).filter(r=>r.year===y-1));
  R.push({dw:'kpi',k:'pps',l:E?'HAI prevalence (PPS)':'Prevalenta IAAM (PPS)',v:pp.pat>0?pp.hai/pp.pat*100:null,p:ppP.pat>0?ppP.hai/ppP.pat*100:null,dec:1,u:'%',nocmp:true,go:"nav('pps')",x:pp.pat>0?pp.hai+(E?' of ':' din ')+pp.pat:'',note:E?'A point survey: one day a year, so the two years are not compared.':'Ancheta de o zi pe an, deci cei doi ani nu se compara.'});
  // antibiotice: aceleasi functii ca povestea paginii Consum
  const atb=(await ga('atb_consum')).filter(r=>+r.year===y||+r.year===y-1),aM=_dddMonths(atb,y,_haR(1,d.lm));
  const dR=await dddPeriod(atb,y,'',aM),dY=aM.length?await dddYoY(atb,y,'',dR):{same:false,months:[]},dX=aM.length?dddAccessYoY(atb,y,aM):null,of=yy=>atb.filter(r=>+r.year===yy);
  // Access al anului ales, pe toate lunile lui cu consum (1.4: si cand anul trecut nu are consum deloc; pana atunci randul ramanea „—”)
  const aT=aM.length?buildConsumMatrix(of(y).filter(r=>aM.indexOf(+r.month)>=0),y,null,null,null,null).totals:null;
  const dS=(yy,h)=>_sitMonths(m=>dddRateOn(of(yy),dddPeriodFrom(atb,h,yy,'',[m]))),aS=yy=>_sitMonths(m=>{const L=of(yy).filter(r=>+r.month===m);if(!L.length)return null;const t=buildConsumMatrix(L,yy,null,null,null,null).totals;return t.j01DDD>0?t.pctAccess:null});
  const dc=dddRateOn(of(y),dR),dpn=!dY.same&&dY.cur!=null&&dY.prev!=null?yoyPartNote(dY.months,y,fnd(dY.cur,2),fnd(dY.prev,2),E):'';
  R.push({dw:'kpi',k:'ddd',l:E?'Antibiotics, DDD per 100 patient-days':'Antibiotice, DDD la 100 zile-pacient',v:dc,p:dY.same?dY.prev:null,dec:2,mode:'rel',good:'down',go:"nav('consum_atb')",per:mL(dR.months),note:dpn,ser:aM.length?dS(y,S.ha):null});
  R.push({dw:'kpi',k:'access',l:E?'Access antibiotics (AWaRe)':'Antibiotice Access (AWaRe)',v:aT&&aT.j01DDD>0?aT.pctAccess:null,p:dX&&dX.same?dX.prev:null,dec:1,u:'%',mode:'pp',good:'up',go:"nav('consum_atb')",per:mL(aM),x:E?'of the DDD J01 and AWaRe non-J01':'din DDD J01 si AWaRe non-J01',ser:aM.length?aS(y):null});
  // autocontrol: o familie pe rand, fara total intre metode (acFamCount); microbiologicul ramane pe cheia indicatorilor-cheie
  const at=await ga('atp'),uv=await ga('uvcheck'),SRC={micro:await ga('autocontrol'),atp:at.filter(r=>atpTestType(r)==='atp'),prot:at.filter(r=>atpTestType(r)==='protein'),uv};
  AC_FAMS.forEach(k=>{
    const mon=r=>_maMonth(r)||(+r.quarter?3*(+r.quarter):0),A_=SRC[k].filter(r=>+r.year===y),B=SRC[k].filter(r=>+r.year===y-1),e=A_.reduce((x,r)=>Math.max(x,mon(r)),0),Bp=B.filter(r=>mon(r)<=e);
    const a=acFamCount(k,A_),b=acFamCount(k,Bp),sr=L=>_sitMonths(m=>{const z=L.filter(r=>mon(r)===m);return z.length?acFamCount(k,z).pct:null});
    R.push({dw:k==='micro'?'kpi':'acMethods',k,l:_acFamName(k,E)+(E?', compliant':', conforme'),v:a.n?a.conf/a.n*100:null,p:b.n?b.conf/b.n*100:null,dec:1,u:'%',mode:'pp',good:'up',go:'_acGoFam('+_jsArg(k)+')',per:lbl(e),
      x:a.n?a.n+' '+(a.n===1?(k==='micro'?(E?'sample':'proba'):k==='uv'?(E?'check':'verificare'):'test'):_acFamUnit(k,E))+(a.nc?', '+a.nc+(E?' non-compliant':a.nc===1?' neconforma':' neconforme'):''):'',ser:sr(A_)});
  });
  // audituri si instruire
  const au=d.audits,auPA=(await ga('audits')).filter(r=>r.year===y-1),aE=_audAvgMonth(au),auP=_audUpTo(auPA,aE);
  const auNo=audNoPct(au),auS=L=>_sitMonths(m=>audAvg(L.filter(r=>_audMonth(r)===m)));   // 1.4: auditurile fara procent nu intra in medie (audAvg) si se spun
  R.push({dw:'audKpi',k:'audits',l:E?'Average audit compliance':'Conformitatea medie a auditurilor',v:audAvg(au),p:audAvg(auP),dec:1,u:'%',mode:'pp',good:'up',go:"nav('audituri')",per:lbl(aE),x:au.length?(E?au.length+(au.length===1?' audit':' audits'):roNum(au.length,'audituri','audit'))+(auNo?', '+auNo+(E?' without a percentage':' fara procent'):''):'',ser:auS(au)});
  const tc=await trainingCoverage(y),tp=await trainingCoverage(y-1),nT=d.trainings.length;
  R.push({dw:'audKpi',k:'training',l:E?'Staff trained':'Personal instruit',v:tc.pct,p:tp.pct,dec:1,u:'%',nocmp:true,go:"nav('instruire')",x:tc.target?tc.trained+(E?' of ':' din ')+tc.target:nT?(E?nT+(nT===1?' session':' sessions'):roNum(nT,'instruiri','instruire')):'',note:E?'Last year is the whole year.':'Anul trecut e anul intreg.'});
  // deseuri si biocide: cantitati, deci fara culoare pe schimbare
  const wA=await ga('deseuri'),wc=(CFG.waste_codes||[]).filter(w=>w.active!==false),wk=(yy,m)=>wA.filter(r=>+r.year===yy&&+r.month===m).reduce((s,r)=>s+wc.reduce((a,w)=>a+(+r[w.id]||0),0),0);
  const wS=yy=>monthsEntered(_sitMonths(m=>wk(yy,m)),()=>false),w1=wS(y),w0=wS(y-1),wM=_haR(1,12).filter(m=>w1[m-1]!=null),wSum=(a,L)=>L.length?L.reduce((s,m)=>s+(a[m-1]||0),0):null,wSame=wM.length&&wM.every(m=>w0[m-1]!=null);
  R.push({dw:'kpi',k:'waste',l:E?'Waste, kg':'Deseuri, kg',v:wSum(w1,wM),p:wSame?wSum(w0,wM):null,dec:0,neu:true,go:"nav('deseuri')",per:mL(wM),ser:w1});
  const wr=wasteRates(wA,S.ha,y,null,true),wrP=wasteRates(wA,S.haPv,y-1,wr.months,true),wrS=(h,yy)=>_sitMonths(m=>{const q=wasteRates(wA,h,yy,[m],true);return q.perDay==null?null:q.perDay*1000});
  R.push({dw:'kpi',k:'waste1000',l:E?'Waste, kg per 1000 patient-days':'Deseuri, kg la 1000 zile-pacient',v:wr.perDay==null?null:wr.perDay*1000,p:wr.months.length&&wrP.months.length===wr.months.length&&wrP.perDay!=null?wrP.perDay*1000:null,dec:2,neu:true,go:"nav('deseuri')",per:mL(wr.months),ser:wrS(S.ha,y)});
  const xM=wM.filter(m=>+(S.ha.months[m-1]||{}).externati>0),wx=wasteRates(wA,S.ha,y,xM,true),wxP=wasteRates(wA,S.haPv,y-1,xM,true),xSame=xM.length&&xM.every(m=>w0[m-1]!=null&&+(S.haPv.months[m-1]||{}).externati>0);
  R.push({dw:'kpi',k:'wasteExt',l:E?'Waste, kg per discharged patient':'Deseuri, kg pe pacient externat',v:wx.perExt,p:xSame?wxP.perExt:null,dec:2,neu:true,go:"nav('deseuri')",per:mL(xM)});
  const bA=(await ga('biocide')).filter(b=>b.type==='iesire'),bE=dataLastMonth(bA,y),bv=(yy,m)=>bA.filter(r=>+r.year===yy&&+r.month===m).reduce((s,b)=>s+(+b.value_lei||0),0),bT=yy=>_haR(1,bE).reduce((s,m)=>s+bv(yy,m),0),bP=bA.some(r=>+r.year===y-1&&+r.month<=bE);
  R.push({dw:'kpi',k:'biocide',l:(E?'Biocides used, ':'Biocide consumate, ')+CUR,v:bE?bT(y):null,p:bE&&bP?bT(y-1):null,dec:0,neu:true,go:"nav('biocide')",per:lbl(bE),ser:bE?_sitMonths(m=>m<=bE?bv(y,m):null):null});
  // documente si capacitate
  const t0=todayStart(),docs=await ga('documents'),ok=docs.filter(x=>{if(!x.date_expiry)return true;const t=parseDate(x.date_expiry);return t&&t>=t0}).length;
  R.push({dw:'docsKpi',k:'docs',l:E?'Valid documents, today':'Documente valabile, azi',v:docs.length?ok:null,p:null,dec:0,neu:true,go:"nav('documente')",x:docs.length?(E?'of ':'din ')+docs.length:''});
  R.push({dw:'kpi',k:'beds',l:E?'Weighted beds':'Paturi ponderate',v:getTotalWeightedBeds(y)||null,p:getTotalWeightedBeds(y-1)||null,dec:0,neu:true,go:"nav('config')"});
  R.forEach(r=>{r.tg=sitTarget(S.objs,r.k,r.v);
    r.tr=r.neu||r.nocmp||r.p==null||r.v==null?null:stTrend(r.v,r.p,r.mode,r.good,E,r.dec)});
  return R;
}
// un rand al tabelului; perMain = perioada din antet, scrisa langa nume doar cand randul are alta
function _sitRowHTML(r,perMain,isEN,dw){
  const E=isEN,f=v=>v==null?nd():fnd(v,r.dec)+(r.u||''),nr=v=>fnd(Math.abs(v),r.mode==='pp'?1:r.dec);
  // cerut de user (23.12.2026): sageata in sus / in jos, nu semnul; unitatea scrisa in cuvinte o singura data, in capul de tabel, iar pe rand „p.p.”
  let ch='';
  if(r.v!=null&&r.p!=null&&!r.nocmp){const D=Math.pow(10,r.dec),x=(Math.round(r.v*D)-Math.round(r.p*D))/D;   // diferenta cifrelor afisate
    ch=x===0?'<span class="ac-st-m">=</span>':'<span class="'+(r.tr&&r.tr.cls==='ok'?'ac-st-ok':r.tr&&r.tr.cls==='wn'?'ac-st-wn':'ac-st-m')+'">'+(x>0?'↑ ':'↓ ')+nr(x)+(r.mode==='pp'?'<i class="sit-u">'+(E?'pp':'p.p.')+'</i>':'')+'</span>'}
  const T=r.tg,TC={conform:['ac-st-ok','✓',E?'met':'atinsa'],atentie:['ac-st-wn','!',E?'close to the target':'aproape de tinta'],neconform:['ac-st-al','!!',E?'not met':'neatinsa'],neinregistrat:['ac-st-m','',E?'no value yet':'fara valoare']}[T?T.st:'']||null;
  const sub=[r.x||'',r.per&&r.per!==perMain&&(r.v!=null||r.p!=null)?r.per:''].filter(Boolean).join(' · ');
  return '<tr data-dw="'+r.dw+'" data-k="'+r.k+'"'+(dw[r.dw]===false?' class="hidden"':'')+'><td class="sit-n"><a href="#" onclick="event.preventDefault();'+r.go+'">'+esc(r.l)+'</a>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</td>'+
    '<td class="sit-v">'+f(r.v)+'</td><td class="sit-p"'+(r.note?' title="'+esc(r.note)+'"':'')+'>'+f(r.p)+'</td><td>'+ch+'</td>'+
    '<td class="sit-s">'+sitBars(r.ser,r,E)+'</td>'+
    '<td class="sit-t">'+(TC?'<span class="'+TC[0]+'" title="'+TC[2]+'">'+(TC[1]?TC[1]+' ':'')+esc(T.txt)+'</span>':'')+'</td></tr>';
}
// focarul care explica cele mai multe cazuri dintr-o lista: {f, n} sau null
function sitOutbreakOf(outb,cases){
  let best=null;(outb||[]).forEach(f=>{const s={};(f.case_ids||[]).forEach(id=>{s[id]=1});const n=cases.filter(r=>s[r.id]).length;if(n&&(!best||n>best.n))best={f,n}});return best;
}
// lista IAAM filtrata pe un singur criteriu ('sec' / 'mdr' / 'month'), pusa inainte de nav, deci o singura randare
function dashGoIaam(k,v){_iaamFilters={search:'',sec:'',mdr:'',compl:'',month:''};_iaamFilters[k]=v;nav('iaam')}
function dashGoFoc(id){_focOpen[id]=true;nav('focare')}

// Povestea: titlul (rata fata de anul trecut + sectia care a urcat cel mai mult), cel mult cinci propozitii in ordine fixa, patru cifre.
function dashSitStory(S,rows,isEN){
  const E=isEN,y=S.y,P=[],by={};rows.forEach(r=>{by[r.k]=r});
  const per=(S.per?S.per+' ':'')+y,perP=(S.per?S.per+' ':'')+(y-1),hasP=S.hasP,tr=S.trRate,cs=n=>E?n+(n===1?' case':' cases'):roNum(n,'cazuri','caz');
  const Per=per.charAt(0).toUpperCase()+per.slice(1),up=hasP?S.wards.filter(w=>sitWardState(w)==='al').sort((a,b)=>(b.c-b.p)-(a.c-a.p))[0]:null;
  let t=Per+': ';
  if(tr)t+=tr.cls==='b'?(E?'HAI about the same as last year':'IAAM aproape ca anul trecut'):tr.cls==='ok'?stW('ok',E?'fewer HAI than last year':'mai putine IAAM decat anul trecut'):stW('wn',E?'more HAI than last year':'mai multe IAAM decat anul trecut');
  else t+=S.cur.length?cs(S.cur.length)+(E?' of HAI':' IAAM'):(E?'no HAI cases':'niciun caz IAAM');
  if(up)t+=tr&&tr.cls==='wn'?(E?', mostly in ':', mai ales in ')+stW('al',esc(rSec(up.id)))+(E?' (from '+up.p+' to '+up.c+' cases)':' (de la '+up.p+' la '+cs(up.c)+')')
    :(E?', but ':', dar in ')+stW('al',esc(rSec(up.id)))+(E?' rose from '+up.p+' to '+up.c+' cases':' au urcat de la '+up.p+' la '+cs(up.c));
  // (1) cazurile si rata
  P.push((!S.cur.length?(E?'No HAI case was recorded':'Nu s-a inregistrat niciun caz IAAM'):E?'<b>'+cs(S.cur.length)+'</b> of HAI recorded':'S-au inregistrat <b>'+cs(S.cur.length)+' IAAM</b>')+(hasP?' ('+S.prev.length+(E?' last year)':' anul trecut)'):'')+
    (S.rate!=null?(E?', that is '+fnd(S.rate,2)+' per 1000 patient-days':', adica '+fnd(S.rate,2)+' la 1000 zile-pacient')+(S.rateP!=null?' ('+fnd(S.rateP,2)+')':'')+'.'
      :(E?'. Patient-days are missing: enter them in ':'. Lipsesc zilele-pacient: se introduc in ')+stA("nav('statistici')",E?'Hospital Statistics':'Statistici Spital')+'.')+(S.part?' '+S.part:''));
  // (2) unde: sectia care a urcat, cu focarul care o explica; altfel sectiile cu cele mai multe cazuri
  if(up){const L=S.cur.filter(r=>r.section===up.id),o=sitOutbreakOf(S.outb,L);
    if(o)P.push((E?'In '+esc(rSec(up.id))+', '+stW('al',o.n+' of the '+L.length+' cases')+' belong to the outbreak ':'In '+esc(rSec(up.id))+', '+stW('al',o.n+' din cele '+L.length+' cazuri')+' sunt din focarul ')+stA('dashGoFoc('+_jsArg(o.f.id)+')',esc(o.f.name||(E?'untitled':'fara denumire')))+'.');
    else P.push((E?'In '+esc(rSec(up.id))+' the cases are not linked to an outbreak. ':'In '+esc(rSec(up.id))+' cazurile nu sunt legate de un focar. ')+stA('dashGoIaam(\'sec\','+_jsArg(up.id)+')',E?'Show them':'Arata-le')+'.');
  }else if(S.wards.length&&S.wards[0].c)P.push((E?'Most cases were in ':'Cele mai multe cazuri au fost in ')+stList(S.wards.filter(w=>w.c).map(w=>[rSec(w.id),w.c]),'b',E,E?['wards','ward']:['sectii','sectie'],"nav('iaam')")+'.');
  // (3) ce merge mai bine (cel mult doua, cea mai mare schimbare relativa prima)
  const NM=E?{ddd:'antibiotic consumption',access:'the share of Access antibiotics',micro:'the microbiological samples',atp:'the ATP tests',prot:'the protein tests',uv:'the UV checks',audits:'the audits',mdr:'the share of MDR'}
    :{ddd:'consumul de antibiotice',access:'ponderea antibioticelor Access',micro:'probele microbiologice',atp:'testele ATP',prot:'testele de proteine',uv:'verificarile UV',audits:'auditurile',mdr:'ponderea MDR'};
  const rel=r=>Math.abs(r.v-r.p)/(r.p||1),dwo=CFG.dash_widgets||{},vis=r=>dwo[r.dw]!==false,F=r=>fnd(r.v,r.dec)+(r.u||'')+(E?', was ':', era ')+fnd(r.p,r.dec)+(r.u||'');
  const pick=c=>rows.filter(r=>NM[r.k]&&vis(r)&&r.tr&&r.tr.cls===c).sort((a,b)=>rel(b)-rel(a)).slice(0,2);
  const good=pick('ok'),bad=pick('wn'),jo=L=>L.join(E?' and ':' si ');
  if(good.length)P.push((E?'Better than last year: ':'Merge mai bine: ')+jo(good.map(r=>stW('ok',NM[r.k])+' ('+F(r)+')'))+'.');
  // (4) ce s-a inrautatit; fara, obiectivul cel mai departe de tinta
  const obj=(S.objs||[]).filter(o=>o._status==='neconform'||o._status==='atentie').map(o=>({o,g:+o.target?Math.abs(+o._currentValue-+o.target)/Math.abs(+o.target):0})).sort((a,b)=>(a.o._status==='neconform'?0:1)-(b.o._status==='neconform'?0:1)||b.g-a.g)[0];
  const oT=obj&&(st=>{const o=obj.o,u=_objUnit(o),us=u==='%'?'%':'';return stA('_objFilter=\''+st+'\';nav(\'obiective\')',esc(E?(o.title_en||o.title_ro):o.title_ro))+' ('+fn(+o._currentValue)+us+(E?', target ':', tinta ')+(o.operator==='gte'?'≥ ':'≤ ')+fn(+o.target)+us+')'})(obj.o._status);
  if(bad.length||oT)P.push((bad.length?(E?'Worse than last year: ':'Mai slab ca anul trecut: ')+jo(bad.map(r=>stW('wn',NM[r.k])+' ('+F(r)+')'))+'. ':'')+(oT?(E?'Furthest from its target: ':'Cel mai departe de tinta: ')+oT+'.':''));
  // (5) focarele deschise si masurile depasite; altfel cazurile din lunile fara zile-pacient
  const op=S.open;
  if(op.length)P.push((E?(op.length===1?'Outbreak still open: ':'Outbreaks still open: '):(op.length===1?'Focar inca deschis: ':'Focare inca deschise: '))+stList(op.map(f=>[f.name||'','','dashGoFoc('+_jsArg(f.id)+')']),'al',E,E?['outbreaks','outbreak']:['focare','focar'],"nav('focare')")+
    (S.late?(E?', with '+stW('al',S.late+(S.late===1?' measure':' measures')+' past the deadline'):', cu '+stW('al',S.late===1?'o masura depasita':roNum(S.late,'masuri depasite','masura depasita'))):'')+'.');
  const nOut=S.d.iaOut&&S.hp&&!S.hp.none&&S.d.iaOut.n?haOutsideNote(S.d.iaOut.n,S.d.iaOut.missing,y,E):'';
  if(nOut){if(P.length<5)P.push(nOut);else P[0]+=' '+nOut}
  const c=classifyObjectives(S.objs),ev=c.total-c.unregistered,m=iaamMdrStats(S.cur),mp=iaamMdrStats(S.prev);
  // 1.4: lista care se deschide din fiecare cifra (cifra.js); legatura duce la pagina ei
  const pg=(js,ro,en)=>({js,l:E?'Open the '+en+' page':'Deschide pagina '+ro}),newest=(a,b)=>(+b.month||0)-(+a.month||0)||String(b.date_confirmed||'').localeCompare(String(a.date_confirmed||''));
  const mdrL=S.cur.filter(r=>r.mdr).sort(newest),oSt={neconform:0,atentie:1,conform:2},left=(S.objs||[]).filter(o=>o._status in oSt).sort((a,b)=>oSt[a._status]-oSt[b._status]||String(a.code||'').localeCompare(String(b.code||''),undefined,{numeric:true}));
  return stBox({title:t,paras:P,figs:[
    {v:S.rate!=null?fnd(S.rate,2):nd(),l:E?'HAI per 1000 patient-days':'IAAM la 1000 zile-pacient',st:tr?tr.cls:'',sub:S.rateP!=null?fnd(S.rateP,2)+' in '+perP:'',
      open:S.rate!=null&&(()=>({t:cfHow(fnd(S.rate,2)),s:(E?'the rate in ':'rata pe ')+per,
        h:cfCalc([{v:fn(S.cur.length),l:cfW(S.cur.length,'HAI cases','HAI case','cazuri IAAM','caz IAAM')},':',{v:fn(S.days),l:E?'patient-days':'zile-pacient'},'× 1000 =',{v:fnd(S.rate,2),l:E?'per 1000 patient-days':'la 1000 zile-pacient'}])+
          cfBars(cfMonths(S.cur,S.ms),{cap:13,more:pg("nav('iaam')",'IAAM','HAI')})}))},
    {v:ev?c.achieved+(E?' of ':' din ')+ev:nd(),l:E?'objectives met':'obiective atinse',sub:ev?[c.partial?c.partial+(E?' close':' aproape'):'',c.unmet?c.unmet+(E?' not met':c.unmet===1?' neatins':' neatinse'):''].filter(Boolean).join(', '):'',
      open:ev>0&&(()=>({t:E?'The '+ev+' evaluated '+(ev===1?'objective':'objectives'):ev===1?'Obiectivul evaluat':'Cele '+roNum(ev,'obiective evaluate'),s:E?'those not met first, then those close to the target':'intai cele neatinse, apoi cele aproape de tinta',
        h:cfRows(left.map(o=>objCfRow(o,E,'_objExpanded['+_jsArg(o.id)+']=true;_objFilter=\'toate\';nav(\'obiective\')')),pg("_objFilter='toate';nav('obiective')",'Obiective','Objectives'))}))},
    {v:m.mdr,l:E?'cases with MDR organisms':'cazuri cu germeni MDR',sub:hasP?mp.mdr+' in '+perP:'',
      open:m.mdr>0&&(()=>({t:cs(m.mdr)+(E?' with MDR organisms':' cu germeni MDR'),s:E?'the newest first':'cele mai noi primele',
        h:cfRows(mdrL.map(r=>({go:'editIAAM('+_jsArg(r.id)+')',id:r.id,a:MO[r.month-1],b:rSec(r.section),s:rInf(r.iaam_category||r.infection_type),c:_arrLen(r.germeni)?r.germeni.map(g=>g.name).join(', '):r.organism||'—',d:r.patient_initials||'—'})),
          pg("dashGoIaam('mdr','da')",'IAAM','HAI'))}))},
    {v:op.length,l:E?(op.length===1?'open outbreak':'open outbreaks'):(op.length===1?'focar deschis':'focare deschise'),st:op.length?'al':'',sub:op.length===1?(op[0].sections||[]).slice(0,2).map(s=>rSec(s)).map(esc).join(', '):'',
      open:op.length>0&&(()=>({t:E?op.length+' '+(op.length===1?'open outbreak':'open outbreaks'):roNum(op.length,'focare deschise','focar deschis'),s:E?'tap one to open it':'apasa pe unul ca sa-l deschizi',
        h:cfRows(op.map(f=>focCfRow(f,E,'dashGoFoc('+_jsArg(f.id)+')',S.byId)),pg("nav('focare')",'Focare','Outbreaks'))}))}]});
}
// Graficul pe luni: titlul spune luna peste limita de control (si focarul ei), altfel ca nicio luna n-a trecut
function dashSitMonthTitle(S,isEN){
  const E=isEN,sp=calcSPC(S.ibm,monthInProgress(S.ibm,S.y).complete),full=T('months_full');
  if(!sp||sp.degenerate)return E?'HAI cases by month':'Cazuri IAAM pe luna';
  const ov=S.ibm.map((v,i)=>[i,v]).filter(x=>x[1]!=null&&x[1]>sp.ucl).sort((a,b)=>b[1]-a[1]);
  if(!ov.length)return E?'No month above the control limit':'Nicio luna peste limita de control';
  const i=ov[0][0],n=ov[0][1],o=sitOutbreakOf(S.outb,S.ia.filter(r=>+r.month===i+1)),mn=x=>full[x[0]];
  if(ov.length>1)return (E?ov.length+' months above the control limit: ':ov.length+' luni peste limita de control: ')+ov.slice(0,3).sort((a,b)=>a[0]-b[0]).map(x=>mn(x)+' ('+x[1]+')').join(', ')+(ov.length>3?'…':'');
  return (E?mn(ov[0])+' was above the control limit: '+n+(n===1?' case':' cases'):mn(ov[0])+' a trecut de limita de control: '+roNum(n,'cazuri','caz'))+(o&&o.n>=n/2?(E?', '+o.n+' of them in one outbreak':', '+o.n+' dintr-un focar'):'');
}
function dashSitWardTitle(S,isEN){
  const E=isEN,W=S.wards;if(!S.hasP)return E?'HAI cases by ward':'Cazuri IAAM pe sectie';
  const up=W.filter(w=>sitWardState(w)==='al').sort((a,b)=>(b.c-b.p)-(a.c-a.p))[0],dn=W.filter(w=>sitWardState(w)==='ok').sort((a,b)=>(a.c-a.p)-(b.c-b.p))[0],q=w=>esc(rSec(w.id));
  if(up&&dn)return E?q(up)+' rose the most, '+q(dn)+' fell the most':'Cea mai mare crestere: '+q(up)+'. Cea mai mare scadere: '+q(dn);
  if(up)return (E?'The largest rise: ':'Cea mai mare crestere: ')+q(up);
  if(dn)return (E?'The largest fall: ':'Cea mai mare scadere: ')+q(dn);
  return E?'No ward changed much from last year':'Nicio sectie nu s-a schimbat mult fata de anul trecut';
}
// sectiile, cate un rand: cercul gol = anul trecut, plin = anul acesta; coordonatele in procente, deci textul nu se scaleaza. Cel mult zece randuri.
function dashSitWardsHTML(S,isEN){
  const E=isEN,W=S.wards.slice(0,10),mx=Math.max.apply(null,W.map(w=>Math.max(w.c,w.p)).concat([1])),X=v=>(2+v/mx*94).toFixed(1)+'%',hasP=S.hasP,rest=S.wards.length-W.length;
  if(!W.length)return '<div class="es es-chart"><p>'+(E?'No HAI cases in this period.':'Niciun caz IAAM in aceasta perioada.')+'</p></div>';
  return '<div>'+W.map(w=>{const s=hasP?sitWardState(w):'',c=s==='al'?' sit-al':s==='ok'?' sit-ok':'',dif=hasP&&w.p!==w.c;
    return '<button type="button" class="sit-wr'+c+'" onclick="dashSitGoSec('+_jsArg(w.id)+')"><span class="sit-wn">'+esc(rSec(w.id))+'</span>'+
      '<svg class="sit-wl" height="22" aria-hidden="true"><line class="sit-l0" x1="2%" x2="96%" y1="11" y2="11"/>'+(dif?'<line class="sit-l1" x1="'+X(w.p)+'" x2="'+X(w.c)+'" y1="11" y2="11"/><circle class="sit-c0" cx="'+X(w.p)+'" cy="11" r="5"/>':'')+'<circle class="sit-c1" cx="'+X(w.c)+'" cy="11" r="6"/></svg>'+
      '<span class="sit-wv">'+(dif?w.p+' → '+w.c:w.c)+'</span></button>'}).join('')+
    (rest>0?'<div class="sit-rest">'+stA("nav('iaam')",E?'and '+rest+' more '+(rest===1?'ward':'wards'):'si inca '+roNum(rest,'sectii','sectie'))+'</div>':'')+'</div>';
}
async function dashSitGoSec(id){CFG.dash_sec=id;await dashOrder('sectie')}

async function dashSitHTML(y,isEN){
  const E=isEN,S=await dashSitData(y),rows=await dashSitRows(S,E),dw=CFG.dash_widgets||{},H=k=>dw[k]===false?' hidden':'';
  const per=(S.per?S.per+' ':'')+y,hasP=S.hasP,pL=S.pbm.some(v=>v!=null),hasC=rows.some(r=>r.p!=null&&r.k!=='beds');
  A._dashChartData={ibm:S.ibm,pbm:S.pbm,ia:S.ia,MO,y};
  return '<div class="dash-section'+H('sitStory')+'" data-dw="sitStory">'+dashSitStory(S,rows,E)+'</div>'+
    '<div class="sit-ch"><div class="sit-c dash-section'+H('charts')+'" data-dw="charts"><h4>'+dashSitMonthTitle(S,E)+'</h4><p class="sit-s0">'+(E?'HAI cases by month'+(pL?'; the grey line is '+(y-1):''):'Cazuri IAAM pe luna'+(pL?'; linia gri e '+(y-1):''))+'</p><div class="cc"><canvas id="c1"></canvas></div>'+
      '<div id="c1-legend" class="sit-lg"></div></div>'+
    '<div class="sit-c dash-section'+H('desChart')+'" data-dw="desChart"><h4>'+dashSitWardTitle(S,E)+'</h4><p class="sit-s0">'+(E?'HAI cases by ward, '+per+(hasP?'; the empty circle is '+(y-1):''):'Cazuri IAAM pe sectie, '+per+(hasP?'; cercul gol e '+(y-1):''))+'</p>'+dashSitWardsHTML(S,E)+'</div></div>'+
    '<div class="sit-c dash-section" id="dash-sit-tbl"><h4>'+(E?'All indicators, one row each':'Toti indicatorii, pe un rand fiecare')+'</h4><p class="sit-s0">'+(!hasC?(E?per+'. There are no comparable data for '+(y-1)+'; the target is the SMART objective.':per.charAt(0).toUpperCase()+per.slice(1)+'. Pentru '+(y-1)+' nu sunt date de comparat; tinta e obiectivul SMART.'):E?per+' against the same months of '+(y-1)+'. The bars are the months of '+y+', measured from zero; the target is the SMART objective.':per.charAt(0).toUpperCase()+per.slice(1)+' fata de aceleasi luni din '+(y-1)+'. Barele sunt lunile din '+y+', masurate de la zero; tinta e obiectivul SMART.')+'</p>'+
      '<div class="sit-tw"><table class="sit-tb"><thead><tr><th>Indicator</th><th>'+y+'</th><th>'+(y-1)+'</th><th>'+(E?'Change':'Schimbare')+'<small>'+(E?'pp = percentage points':'p.p. = puncte procentuale')+'</small></th><th class="sit-s">'+(E?'By month':'Pe luni')+'<small>'+(E?'Jan to Dec ':'ian – dec ')+y+'</small></th><th>'+(E?'Target':'Tinta')+'</th></tr></thead><tbody>'+
      rows.map(r=>_sitRowHTML(r,S.per,E,dw)).join('')+'</tbody></table></div></div>';
}
// tabelul se ascunde doar cand toate randurile lui sunt ascunse din „Personalizeaza”
function dashPanelRefresh(){
  var p=document.getElementById('dash-sit-tbl');if(!p)return;
  p.classList.toggle('hidden',![].slice.call(p.querySelectorAll('tbody tr')).some(function(r){return !r.classList.contains('hidden')}));
}
