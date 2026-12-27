// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Anul pe scurt (1.4): anul din bara de sus, pe capitole, cate o idee pe ecran, de aratat in sedinta si la control
// ═════════════════════════════════════════════════════════════
// 1.4 (alegerea userului, 25.12.2026, macheta „Anul pe scurt”) - se deschide din dashboard, vederea „Situatia”. Un ecran = o idee: titlul e constatarea,
// desenul e anul. Douazeci si trei de ecrane, pe sase capitole (_ysChapters): cele din macheta, cele cerute dupa prezentarile de anul trecut si, la
// 26.12.2026, situatia intregului spital, pentru sedinta si pentru control; ecranele cu tabele sunt in an_scurt_tab.js. Nicio formula noua: cifrele sunt cele ale vederii „Situatia” (dashSitData, dashSitRows: aceleasi luni, aceeasi comparatie), ale paginii
// Obiective (classifyObjectives), ale instruirii (trainingCoverage), ale Statisticilor (secOccupancyDetail) si ale raportului (codurile de deseuri, NC recurente). Un ecran fara date nu apare. Nu scrie nimic in baza si nu arata niciun pacient.
//   ysModel(an)            datele, o singura data
//   ysScenes(M, isEN)      ecranele: [{k, ch, nav, kick, t, body, vis, w}] (ch = capitolul, w:1 = ecran lat, cu tabel; t = text simplu, body / vis = HTML gata)
//   anScurtPrint()         toate ecranele pe hartie sau in PDF, cate unul pe pagina
//   anScurtOpen()          deschide; sagetile, PageUp / PageDown, spatiu, Home / End, Escape; „Deruleaza singur” = 8 s pe ecran, se opreste la ultimul
// Miscarea: o data, la intrarea in ecran, oprita de „miscare redusa”. Latimile si intarzierile stau in data-w / -h / -l / -d, puse de _ysPlace.

const YS_MS=8000,YS_SQ_MAX=2000;

async function ysModel(y){
  const S=await dashSitData(y),rows=await dashSitRows(S,CFG.lang==='en'),by={};rows.forEach(r=>{by[r.k]=r});
  const ofY=L=>L.filter(r=>+r.year===y),at=ofY(await ga('atp')),uv=ofY(await ga('uvcheck')),isT=k=>at.filter(r=>atpTestType(r)===k);
  const iaam=await ga('iaam'),byId={};iaam.forEach(r=>{byId[r.id]=r});
  // probele microbiologice de anul trecut, pana la aceeasi luna (ca randul din „Situatia”)
  const micro=await ga('autocontrol'),mic=ofY(micro),mon=r=>_maMonth(r)||(+r.quarter?3*(+r.quarter):0),me=mic.reduce((x,r)=>Math.max(x,mon(r)),0);
  // ocuparea pe sectii: lunile incheiate cu zile-pacient, sectiile cu paturi (ca in Statistici si in raport)
  const occ=[],mE=S.hp&&!S.hp.none?Math.min(monthsComplete(y),S.ms[S.ms.length-1]):0;
  if(mE)for(const s of (CFG.sections||[])){if(s.type==='spitalizare_zi'||s.type==='cabinet')continue;
    const o=await secOccupancyDetail(s.id,y,1,mE);if(o.pct==null)continue;const q=await secOccupancyDetail(s.id,y-1,1,mE);occ.push({id:s.id,v:o.pct,bd:secBedDays(s,y,1,mE,o.ms),n:o.n,of:o.of,ms:o.ms,p:q.pct!=null&&q.ms.join()===o.ms.join()?q.pct:null})}
  occ.forEach(o=>{o.oz=o.v*o.bd/100});occ.sort((a,b)=>b.v-a.v);
  // ocuparea spitalului pe luni: aceleasi sectii, luna cu luna (zile-pacient / zile-pat)
  const occM=_sitMonths(m=>{let z=0,b=0;occ.forEach(o=>{if(o.ms.indexOf(m)<0)return;const s=(CFG.sections||[]).find(x=>x.id===o.id),c=(S.ha.months[m-1].sections||[]).find(x=>x.section_id===o.id);z+=+c.omzile||0;b+=secBedDays(s,y,m,m)});return b>0?z/b*100:null});
  const des=await ga('deseuri');
  const igm=(S.d.audits||[]).filter(a=>{const c=ipcCatById(a.audit_type);return c&&c.audit_type==='igm'});
  const M={y,S,by,byId,
    // toate cazurile din rata, dupa ziua confirmarii: un caz raportat in alt an se vede tot in ziua lui
    conf:iaamRateCases(iaam).filter(r=>+String(r.date_confirmed||'').slice(0,4)===y),
    micro0:micro.filter(r=>+r.year===y-1&&mon(r)<=me),occ,occM,mE,des,
    fam:{micro:mic,atp:isT('atp'),prot:isT('protein'),uv},
    tc:await trainingCoverage(y),igm};
  return Object.assign(M,await _ysMore(M));
}

// ── bucati comune ──
function _ysMon(i,E){const n=T('months_full')[i];return E?n:n.toLowerCase()}
// „ianuarie–septembrie” pentru luni la rand; altfel „ian–mar, mai”
function _ysPer(ms,E){if(!ms.length)return '';const a=ms[0],b=ms[ms.length-1];if(ms.length===12)return '';
  return ms.length!==b-a+1?haMonthsLabel(ms):a===b?_ysMon(a-1,E):_ysMon(a-1,E)+'–'+_ysMon(b-1,E)}
function _ysCap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
// „s-a”, „zi-pacient”, „ian–sep” raman pe acelasi rand
function _ysNb(h){return h.replace(/[^\s<>]+[-–][^\s<>]+/g,m=>m.length>14?m:'<span class="ys-nb">'+m+'</span>')}
function _ysP(t){return '<p>'+t+'</p>'}
function _ysQ(t){return '<p class="ys-q">'+t+'</p>'}
function _ysJoin(L,E){return L.length<2?L.join(''):L.slice(0,-1).join(', ')+(E?' and ':' si ')+L[L.length-1]}
function _ysBig(L){L=L.filter(Boolean);return L.length?'<div class="ys-big">'+L.map(x=>'<div><b>'+x[0]+'</b>'+x[1]+'</div>').join('')+'</div>':''}
// legenda: [clasa patratului, text]; fara clasa = doar text
function _ysLg(L){L=L.filter(Boolean);return L.length?'<div class="ys-lg">'+L.map(x=>'<span>'+(x[0]?'<i class="'+x[0]+'"></i>':'')+x[1]+'</span>').join('')+'</div>':''}
// bara pe o scala de la 0 la mx; t = tinta (linia), cls: ys-hi (inalta), ys-pv (anul trecut)
function _ysBar(v,mx,t,cls,d){const p=x=>Math.max(0,Math.min(100,x/mx*100)).toFixed(2);
  return '<span class="ys-bu'+(cls?' '+cls:'')+'" aria-hidden="true"><i data-w="'+p(v)+'" data-d="'+(d||0)+'"></i>'+(t!=null?'<u data-l="'+p(t)+'"></u>':'')+'</span>'}
function _ysPct(v){return fnd(v,1)+'%'}
function _ysCs(n,E){return E?n+(n===1?' case':' cases'):roNum(n,'cazuri','caz')}
function _ysInf(n,E){return E?n+(n===1?' infection':' infections'):roNum(n,'infectii','infectie')}
// cate un patrat (sau cerc) pe inregistrare; marimea dupa numar, ca desenul sa incapa pe ecran
function _ysDots(n,isN,cls,label){const s=n<=150?'ys-s1':n<=420?'ys-s2':n<=1000?'ys-s3':'ys-s4';let bad=0,j=0,h='';for(let i=0;i<n;i++)if(isN(i))bad++;
  for(let i=0;i<n;i++)h+=isN(i)?'<i class="ys-n" data-d="'+(.35+(j++)/bad).toFixed(2)+'"></i>':'<i></i>';
  return '<div class="ys-sq '+s+(cls?' '+cls:'')+'" role="img" aria-label="'+esc(label)+'">'+h+'</div>'}

// doua bare, anul trecut si anul acesta, cu linia tintei (sau a bugetului): g = {t, x: textul de sub linie}
function _ysYoY(r,name,mx,u,dec,d0,y,g){const tv=g?g.t:null,row=(l,v,c,d)=>'<div class="ys-r"><span>'+l+'</span>'+_ysBar(v,mx,tv,c,d)+'<b>'+fnd(v,dec)+u+'</b></div>';
  return '<h3>'+esc(name)+(r.per?'<small>'+esc(r.per)+'</small>':'')+'</h3>'+(r.p!=null?row(y-1,r.p,'ys-hi ys-pv',d0):'')+row(y,r.v,'ys-hi',d0+.2)+(g?'<div class="ys-r"><span></span><span class="ys-ax"><span data-l="'+(tv/mx*100).toFixed(2)+'">'+esc(g.x)+u+'</span></span></div>':'')}

// ── 1. anul, zi cu zi ──
function _ysYear(M,E){
  const S=M.S,y=M.y,act=S.hp&&!S.hp.none;if(!act&&!S.ia.length&&!M.conf.length)return null;
  const now=todayStart(),last=m=>{const n=new Date(y,m,0).getDate();return y===now.getFullYear()&&m===now.getMonth()+1?now.getDate():n};
  const inF={};S.outb.forEach(f=>(f.case_ids||[]).forEach(id=>{inF[id]=1}));
  const day={},shown=S.ms.filter(m=>new Date(y,m-1,1)<=now);let placed=0;
  M.conf.forEach(r=>{const p=String(r.date_confirmed).split('-'),m=+p[1],d=+p[2];if(shown.indexOf(m)<0||!(d>=1&&d<=last(m)))return;
    const k=m+'-'+d,o=day[k]=day[k]||{n:0,f:0};o.n++;placed++;if(inF[r.id])o.f++});
  const tot=shown.reduce((s,m)=>s+last(m),0),bad=Object.keys(day).length,free=tot-bad;if(!tot)return null;
  const idS={};M.conf.forEach(r=>{const p=String(r.date_confirmed).split('-');if(shown.indexOf(+p[1])>=0&&+p[2]>=1&&+p[2]<=last(+p[1]))idS[r.id]=1});
  const lost=S.cur.filter(r=>!idS[r.id]).length,per=_ysPer(shown,E),anyF=Object.keys(day).some(k=>day[k].f);
  const days=n=>E?n+(n===1?' day':' days'):roNum(n,'zile','zi');
  let t,P=[];
  if(!placed&&!lost){t=E?'No infection recorded in '+days(tot):'Nicio infectie inregistrata in '+days(tot);
    if(S.prev.length)P.push(_ysP((E?'In the same period of last year there '+(S.prev.length===1?'was ':'were '):'In aceeasi perioada a anului trecut '+(S.prev.length===1?'a fost ':'au fost '))+(!E&&S.prev.length===1?'una':S.prev.length)+'.'))}
  else if(!placed||lost>S.cur.length*.1){t=E?_ysInf(S.cur.length,E)+' recorded':(S.cur.length===1?'O infectie inregistrata':_ysInf(S.cur.length,E)+' inregistrate')}
  else t=E?'No infection was confirmed on '+free+' of '+days(tot):'In '+free+' din '+days(tot)+' nu s-a confirmat nicio infectie';
  if(placed)P.push(_ysP(E?'Each square is one day. On '+(bad===1?'one day, ':bad+' days, ')+(placed===1?'one healthcare-associated infection was':placed+' healthcare-associated infections were')+' confirmed.'
    :'Fiecare patrat e o zi. '+(bad===1?'Intr-o zi':'In '+days(bad))+(placed===1?' s-a confirmat o infectie asociata asistentei medicale.':' s-au confirmat '+roNum(placed,'infectii asociate asistentei medicale')+'.')));
  if(lost)P.push(_ysQ(E?lost+(lost===1?' case has':' cases have')+' no confirmation date in these months, so '+(lost===1?'it is':'they are')+' not among the days.'
    :lost===1?'Un caz nu are data confirmarii in aceste luni, deci nu apare pe zile.':roNum(lost,'cazuri')+' nu au data confirmarii in aceste luni, deci nu apar pe zile.'));
  // cel mai lung sir de zile fara infectie confirmata; doar cand fiecare caz are ziua lui, altfel sirul ar putea fi fals
  if(placed&&!lost&&shown.length===shown[shown.length-1]-shown[0]+1){let n=0,best=0,to=null;
    shown.forEach(m=>{for(let d=1;d<=last(m);d++){if(day[m+'-'+d])n=0;else if(++n>best){best=n;to=new Date(y,m-1,d)}}});
    if(best>1){const fr=new Date(to.getFullYear(),to.getMonth(),to.getDate()-best+1),w=x=>x.getDate()+' '+_ysMon(x.getMonth(),E);
      P.push(_ysBig([[E?best+' days':roNum(best,'zile'),(E?'in a row without a confirmed infection, ':'la rand fara infectie confirmata, ')+w(fr)+' – '+w(to)]]))}}
  let k=0;
  const vis='<div class="ys-yr" role="img" aria-label="'+esc(E?'Each day of the period: '+free+' of '+tot+' without a confirmed infection':'Fiecare zi a perioadei: '+free+' din '+tot+' fara infectie confirmata')+'">'+shown.map((m,i)=>{
    let h='<div data-d="'+(i*.05).toFixed(2)+'"><span>'+esc(periodLabel(m,m))+'</span>';
    for(let d=1;d<=last(m);d++){k++;const o=day[m+'-'+d];
      h+=o?'<i class="'+(o.f?'ys-f':'ys-c')+'" data-d="'+(.35+k/tot*1.6).toFixed(2)+'" title="'+esc(d+' '+periodLabel(m,m)+': '+_ysInf(o.n,E)+(o.f?(E?', '+o.f+' in an outbreak':', '+o.f+' dintr-un focar'):''))+'"></i>':'<i></i>'}
    return h+'</div>'}).join('')+'</div>'+
    _ysLg([placed&&['ys-k-n',E?'infection confirmed':'infectie confirmata'],anyF&&['ys-k-al',E?'infection in an outbreak':'infectie dintr-un focar']]);
  return {k:'an',nav:E?'The year':'Anul',kick:_ysCap((per?per+' ':'')+y),t,body:P.join(''),vis};
}

// ── 2. spitalul: externarile si zilele-pacient pe luni, durata de sedere, ocuparea ──
function _ysHospital(M,E){
  const S=M.S,y=M.y,act=S.hp&&!S.hp.none;if(!act)return null;
  const g=(h,m,k)=>{const v=(h.months[m-1]||{})[k];return +v>0?+v:null},sum=(h,L,k)=>L.reduce((a,m)=>a+(g(h,m,k)||0),0),has=(h,k)=>S.ms.filter(m=>g(h,m,k)!=null),same=(A,B)=>A.length>0&&A.length===B.length&&A.every((x,i)=>x===B[i]);
  const X=has(S.ha,'externati'),X0=has(S.haPv,'externati'),D=has(S.ha,'omzile'),D0=has(S.haPv,'omzile'),B=X.filter(m=>D.indexOf(m)>=0),B0=X0.filter(m=>D0.indexOf(m)>=0),C=has(S.ha,'ambul_total'),C0=has(S.haPv,'ambul_total');if(!X.length&&!D.length)return null;
  const los=(h,L)=>sum(h,L,'omzile')/sum(h,L,'externati'),was=v=>'<small>'+(E?'last year ':'anul trecut ')+v+'</small>',lm=L=>L.length<S.ms.length?' ('+haMonthsLabel(L)+')':'',xN=sum(S.ha,X,'externati'),dN=sum(S.ha,D,'omzile'),xP=same(X,X0)?sum(S.haPv,X,'externati'):null,dP=same(D,D0)?sum(S.haPv,D,'omzile'):null;
  const de=n=>_roDe(n)?'de ':'',bd=M.occ.reduce((a,o)=>a+o.bd,0),oz=M.occ.reduce((a,o)=>a+o.oz,0);
  const t=X.length?(E?fn(xN)+(xN===1?' patient discharged':' patients discharged')+lm(X)+(xP!=null?', against '+fn(xP)+' last year':''):(xN===1?'S-a externat un pacient':'S-au externat '+fn(xN)+' '+de(xN)+'pacienti')+lm(X)+(xP!=null?', fata de '+fn(xP)+' anul trecut':'')):E?fn(dN)+' patient-days':fn(dN)+' '+de(dN)+'zile-pacient';
  const big=_ysBig([D.length&&[fn(dN),(E?'patient-days':de(dN)+'zile-pacient')+lm(D)+(dP!=null?was(fn(dP)):'')],
    B.length&&[fnd(los(S.ha,B),1),(E?'days, average stay':'zile, durata medie de sedere')+lm(B)+(same(B,B0)?was(fnd(los(S.haPv,B),1)):'')],
    bd>0&&[_ysPct(oz/bd*100),(E?'of the beds were occupied':'din paturi au fost ocupate')+(M.mE!==S.ms[S.ms.length-1]?', '+periodLabel(1,M.mE):'')],
    C.length&&[fn(sum(S.ha,C,'ambul_total')),(E?'outpatient consultations':de(sum(S.ha,C,'ambul_total'))+'consultatii in ambulatoriu')+lm(C)+(same(C,C0)?was(fn(sum(S.haPv,C,'ambul_total'))):'')]]);
  const ser=(h,L,k)=>_sitMonths(m=>L.indexOf(m)>=0?g(h,m,k):null),blk=(l,L,L0,k)=>L.length?'<h3 class="ys-h3">'+l+'</h3>'+_ysCols(ser(S.ha,L,k),L0.length?ser(S.haPv,L0,k):null,fn,l):'';
  const vis=blk(E?'Discharges by month':'Externari pe luni',X,X0,'externati')+blk(E?'Patient-days by month':'Zile-pacient pe luni',D,D0,'omzile')+_ysAxis()+_ysLg([(X0.length||D0.length)&&['ys-k-pv',String(y-1)],['ys-k-n',String(y)]]);
  return {k:'spital',nav:E?'Hospital':'Spitalul',kick:(E?'Hospital activity, ':'Activitatea spitalului, ')+(S.per?S.per+' ':'')+y,t,body:big,vis};
}

// ── 3. infectiile pe luni ──
function _ysMonths(M,E){
  const S=M.S,y=M.y,B=S.ibm,tot=B.reduce((s,v)=>s+(v||0),0);if(!S.ia.length||!tot)return null;
  const inF={};S.outb.forEach(f=>(f.case_ids||[]).forEach(id=>{inF[id]=1}));
  const of=m=>S.ia.filter(r=>+r.month===m),F=B.map((v,i)=>v?of(i+1).filter(r=>inF[r.id]).length:0),mx=Math.max.apply(null,B.map(v=>v||0));
  const tr=S.trRate,dn=S.cur.length-S.prev.length,per=(S.per?S.per+' ':'')+y;let t;
  if(!tr)t=E?(S.cur.length===1?'One infection':_ysInf(S.cur.length,E))+(S.hasP?', '+S.prev.length+' last year':''):(S.cur.length===1?'O infectie':_ysInf(S.cur.length,E))+(S.hasP?' fata de '+S.prev.length+' anul trecut':'');
  else if(tr.cls==='b')t=E?'Infections about the same as last year':'Infectii aproape ca anul trecut';
  // rata si numarul de cazuri pot merge in sensuri diferite (alt numar de zile-pacient): titlul spune atunci rata
  else if((dn<0)===(tr.cls==='ok')&&dn)t=tr.cls==='ok'?(E?'Fewer infections than last year':'Mai putine infectii decat anul trecut'):(E?'More infections than last year':'Mai multe infectii decat anul trecut');
  else t=tr.cls==='ok'?(E?'The infection rate is lower than last year':'Rata infectiilor a scazut fata de anul trecut'):(E?'The infection rate is higher than last year':'Rata infectiilor a crescut fata de anul trecut');
  // varful se cauta in lunile titlului (cele comparate); un caz din alta luna ramane doar in desen
  const ord=B.map((v,i)=>[i,S.ms.indexOf(i+1)>=0?v||0:0]).sort((a,b)=>b[1]-a[1]),two=ord.slice(0,2).sort((a,b)=>a[0]-b[0]),sum2=two[0][1]+two[1][1];
  const P=[],cn=S.cur.length,pk=cn>=10&&S.ms.length>=5&&two[0][1]>0&&two[1][1]>0&&sum2>=cn/2&&ord[2][1]<ord[1][1],mn=two.map(x=>_ysMon(x[0],E));
  if(pk){t+=(E?', gathered in ':', adunate in ')+_ysJoin(mn,E);P.push(E?sum2+' of the '+_ysCs(cn,E)+' are in '+_ysJoin(mn,E)+'.':sum2+' din '+_ysCs(cn,E)+' sunt in '+_ysJoin(mn,E)+'.')}
  const top=ord[0],o=top[1]>=3?sitOutbreakOf(S.outb,of(top[0]+1)):null;
  if(o&&o.n>=top[1]/2)P.push(E?'In '+_ysMon(top[0],E)+', '+(o.n===top[1]?'all '+o.n:o.n+' of '+top[1])+' come from a single outbreak.':'In '+_ysMon(top[0],E)+', '+(o.n===top[1]?'toate cele '+o.n+' vin':o.n+' din '+top[1]+' vin')+' dintr-un singur focar.');
  let body=P.length?_ysP(P.join(' ')):'';
  body+=S.rate!=null?_ysBig([[fnd(S.rate,2),(E?'per 1000 patient-days':'la 1000 zile-pacient')+(S.per?', '+S.per:'')],S.rateP!=null&&[fnd(S.rateP,2),E?'last year'+(S.per?', the same months':''):'anul trecut'+(S.per?', aceleasi luni':'')]])
    :_ysQ(E?'Patient-days are not entered, so the rate cannot be calculated.':'Zilele-pacient nu sunt introduse, deci rata nu se poate calcula.');
  if(S.part)body+=_ysQ(S.part);
  if(S.d.iaOut&&S.d.iaOut.n&&S.hp&&!S.hp.none){const nt=haOutsideNote(S.d.iaOut.n,S.d.iaOut.missing,y,E);if(nt)body+=_ysQ(nt)}
  const no=B.map((v,i)=>v==null?i+1:0).filter(Boolean),fut=no.length&&y>=new Date().getFullYear()&&no[no.length-1]===12&&no.length===12-no[0]+1;
  const vis='<div class="ys-col" role="img" aria-label="'+esc((E?'Cases by month, ':'Cazuri pe luni, ')+y+': '+B.map((v,i)=>v==null?'':periodLabel(i+1,i+1)+' '+v).filter(Boolean).join(', '))+'">'+B.map((v,i)=>v==null?'<div></div>':
    '<div><span data-d="'+(.6+i*.12).toFixed(2)+'">'+v+'</span>'+(F[i]?'<i class="ys-f" data-h="'+(F[i]/mx*88).toFixed(1)+'" data-d="'+(.2+i*.12).toFixed(2)+'"></i>':'')+(v-F[i]?'<i data-h="'+((v-F[i])/mx*88).toFixed(1)+'" data-d="'+(.2+i*.12).toFixed(2)+'"></i>':'')+'</div>').join('')+'</div>'+_ysAxis()+
    _ysLg([['ys-k-n',E?'cases':'cazuri'],F.some(Boolean)&&['ys-k-al',E?'cases in outbreaks':'cazuri din focare'],no.length&&['',(_ysPer(no,E))+(fut?(E?': no data yet':': inca fara date'):(E?': no data':': fara date'))]]);
  return {k:'luni',nav:E?'Infections':'Infectii',kick:(E?'Healthcare-associated infections':'Infectii asociate asistentei medicale')+', '+per,t,body,vis};
}
function _ysAxis(tight){return '<div class="ys-mo'+(tight?' ys-mo0':'')+'" aria-hidden="true">'+Array.from({length:12},(_,i)=>'<span>'+esc(periodLabel(i+1,i+1))+'</span>').join('')+'</div>'}

// ── 4. sectiile ──
function _ysWards(M,E){
  const S=M.S,W=S.wards,hasP=S.hasP;if(!W.length||!S.cur.length&&!S.prev.length)return null;
  const q=w=>rSec(w.id),up=hasP?W.filter(w=>sitWardState(w)==='al').sort((a,b)=>(b.c-b.p)-(a.c-a.p))[0]:null,dn=hasP?W.filter(w=>sitWardState(w)==='ok').sort((a,b)=>(a.c-a.p)-(b.c-b.p))[0]:null;
  const ft=w=>E?'from '+w.p+' to '+w.c:'de la '+w.p+' la '+w.c,top=W.filter(w=>w.c&&w.c===W[0].c),P=[];let t;
  if(up&&dn)t=E?'Cases rose in '+q(up)+' ('+ft(up)+') and fell in '+q(dn)+' ('+ft(dn)+')':'Cazurile au crescut in '+q(up)+' ('+ft(up)+') si au scazut in '+q(dn)+' ('+ft(dn)+')';
  else if(up)t=E?'Cases rose in '+q(up)+', '+ft(up):'Cazurile au crescut in '+q(up)+', '+ft(up);
  else if(dn)t=E?'Cases fell in '+q(dn)+', '+ft(dn):'Cazurile au scazut in '+q(dn)+', '+ft(dn);
  else if(hasP)t=E?'No ward changed much from last year':'Nicio sectie nu s-a schimbat mult fata de anul trecut';
  else if(top.length<=2)t=E?'Most cases were in '+_ysJoin(top.map(q),E):'Cele mai multe cazuri au fost in '+_ysJoin(top.map(q),E);
  else t=E?'The cases are spread over '+W.length+' wards':'Cazurile sunt impartite intre '+roNum(W.length,'sectii');
  if(up){const L=S.cur.filter(r=>r.section===up.id),o=sitOutbreakOf(S.outb,L);
    P.push(o?(E?(o.n===L.length?'All ':'')+o.n+(o.n===L.length?'':' of the '+L.length)+' cases in '+esc(q(up))+(o.n===1?' comes':' come')+' from the outbreak '+esc(_ysFocName(o.f,E))+'.':(o.n===L.length?'Toate cele '+roNum(o.n,'cazuri'):o.n+' din cele '+roNum(L.length,'cazuri'))+' din '+esc(q(up))+(o.n===1?' vine':' vin')+' din focarul '+esc(_ysFocName(o.f,E))+'.')
      :(E?'The cases in '+esc(q(up))+' are not linked to an outbreak.':'Cazurile din '+esc(q(up))+' nu sunt legate de un focar.'))}
  const big=top.filter(w=>w!==up&&w!==dn)[0];
  if(big)P.push(E?esc(q(big))+' had '+_ysCs(big.c,E)+(hasP?(big.p===big.c?', the same as last year':', '+big.p+' last year'):'')+'.':'In '+esc(q(big))+(big.c===1?' a fost 1 caz':' au fost '+_ysCs(big.c,E))+(hasP?(big.p===big.c?', ca anul trecut':', fata de '+big.p+' anul trecut'):'')+'.');
  const L=W.slice(0,8),R=W.slice(8),rc=R.reduce((s,w)=>s+w.c,0),mx=Math.max.apply(null,L.map(w=>Math.max(w.c,w.p)))*1.1,no=S.cur.filter(r=>!r.section).length;
  if(R.length)P.push(E?'Another '+R.length+(R.length===1?' ward':' wards')+' had '+_ysCs(rc,E)+'.':(R.length===1?'Inca o sectie are ':'Alte '+roNum(R.length,'sectii')+' au ')+_ysCs(rc,E)+'.');
  let body=P.map(_ysP).join('');if(no)body+=_ysQ(E?_ysCs(no,E)+(no===1?' has':' have')+' no ward recorded.':no===1?'Un caz nu are sectia scrisa.':_ysCs(no,E)+' nu au sectia scrisa.');
  const em=(v,d)=>'<em><i data-w="'+(v/mx*100).toFixed(1)+'" data-d="'+d.toFixed(2)+'"></i>'+v+'</em>';
  const vis='<div class="ys-wd">'+L.map((w,i)=>{const s=hasP?sitWardState(w):'';return '<div class="'+(s==='al'?'ys-al':s==='ok'?'ys-ok':'ys-eq')+'"><b>'+esc(q(w))+'</b><span>'+(hasP?em(w.p,.2+i*.09):'')+em(w.c,.3+i*.09)+'</span></div>'}).join('')+'</div>'+
    _ysLg([hasP&&['ys-k-pv',(M.y-1)+(S.per?(E?', the same months':', aceleasi luni'):'')],['ys-k-n',String(M.y)],up&&['ys-k-al',E?'rose a lot':'a crescut mult'],dn&&['ys-k-ok',E?'fell a lot':'a scazut mult']]);
  return {k:'sectii',nav:E?'Wards':'Sectii',kick:(E?'Infections by ward':'Infectii pe sectii')+', '+(S.per?S.per+' ':'')+M.y,t,body,vis};
}
function _ysFocName(f,E){return f.name||f.pathogen||(E?'without a name':'fara denumire')}

// ── 5. germenii, MDR si originea ──
function _ysGerms(M,E){
  const S=M.S,L=S.cur,by={};let no=0;L.forEach(r=>{const g=String(r.organism||'').trim();if(!g){no++;return}const o=by[g]=by[g]||{g,n:0,m:0};o.n++;if(r.mdr)o.m++});
  const G=Object.keys(by).map(k=>by[k]).sort((a,b)=>b.n-a.n||a.g.localeCompare(b.g));if(!G.length)return null;
  const top=G.filter(x=>x.n===G[0].n),P=[];let t;
  if(top.length===1&&G[0].n>1)t=E?'Most frequent organism: '+G[0].g+', '+G[0].n+' of '+_ysCs(L.length,E):'Cel mai frecvent germen: '+G[0].g+', '+G[0].n+' din '+_ysCs(L.length,E);
  else if(top.length===2&&G[0].n>1)t=E?'Most frequent organisms: '+_ysJoin(top.map(x=>x.g),E)+', '+_ysCs(G[0].n,E)+' each':'Cei mai frecventi germeni: '+_ysJoin(top.map(x=>x.g),E)+', cate '+_ysCs(G[0].n,E);
  else t=G.length===1?G[0].g+(E?', one case':', un caz'):E?'No organism stands out: '+G.length+' in '+_ysCs(L.length,E):'Niciun germen nu iese in fata: '+G.length+' diferiti in '+_ysCs(L.length,E);
  const a=iaamMdrStats(L),b=iaamMdrStats(S.prev),r=M.by.mdr;
  if(a.elig===1)P.push((E?'The only case with an organism that can be MDR '+(a.mdr?'was':'was not')+' multidrug-resistant':'Singurul caz cu un germen care poate fi MDR '+(a.mdr?'a fost':'nu a fost')+' multirezistent')+(r.p!=null?(E?'; last year '+b.mdr+' of '+b.elig+' (':'; anul trecut '+b.mdr+' din '+b.elig+' (')+_ysPct(r.p)+')':'')+'.');
  else if(a.elig)P.push((E?a.mdr+' of the '+a.elig+' cases with an organism that can be MDR '+(a.mdr===1?'was':'were')+' multidrug-resistant (':a.mdr+' din '+'cele '+_ysCs(a.elig,E)+' cu un germen care poate fi MDR '+(a.mdr===1?'a fost multirezistent (':'au fost multirezistente ('))+_ysPct(r.v)+')'+(r.p!=null?(E?'; last year '+b.mdr+' of '+b.elig+' (':'; anul trecut '+b.mdr+' din '+b.elig+' (')+_ysPct(r.p)+')':'')+'.');
  // localizarea: grupele ECDC ale fisei
  const T={};L.forEach(x=>{const c=iaamCatCode(x),g=IAAM_CATS.find(z=>z.items.some(i=>i.c===c));if(g){const k=g.g.split(' — ').slice(1).join(' — ')||g.g;T[k]=(T[k]||0)+1}});
  const tl=Object.keys(T).sort((x,z)=>T[z]-T[x]||x.localeCompare(z)).slice(0,3);
  if(tl.length&&L.length>1)P.push((E?'Most frequent sites: ':'Cele mai frecvente localizari: ')+tl.map(k=>esc(/^COVID/.test(k)?k:k.charAt(0).toLowerCase()+k.slice(1))+' ('+T[k]+')').join(', ')+'.');
  const oc=k=>L.filter(x=>x.origin===k).length,cur=oc('internare_curenta'),imp=oc('acelasi_spital')+oc('alt_spital')+oc('ltcf');
  if(L.length>1&&cur===L.length)P.push(E?'All '+cur+' were acquired during the current admission.':'Toate cele '+cur+' au aparut in internarea curenta.');
  else if(L.length>1&&(cur||imp))P.push(E?cur+' of '+L.length+' were acquired during the current admission'+(imp?', '+imp+' came from an earlier admission or another facility':'')+'.':cur+' din '+L.length+(cur===1?' a aparut':' au aparut')+' in internarea curenta'+(imp?', '+imp+(imp===1?' vine':' vin')+' dintr-o internare anterioara sau din alta unitate':'')+'.');
  const V=G.slice(0,8),R=G.slice(8),rn=R.reduce((s,x)=>s+x.n,0),mx=Math.max(G[0].n,rn,no)*1.05,p=v=>(v/mx*100).toFixed(2);
  const row=(l,n,m,i,c)=>'<div><span'+(c?' class="'+c+'"':'')+'>'+esc(l)+'</span><span class="ys-bu" aria-hidden="true">'+(n-m?'<i data-w="'+p(n-m)+'" data-d="'+(.2+i*.09).toFixed(2)+'"></i>':'')+(m?'<i class="ys-f" data-l="'+p(n-m)+'" data-w="'+p(m)+'" data-d="'+(.6+i*.09).toFixed(2)+'"></i>':'')+'</span><b>'+n+(m?'<small>'+m+' MDR</small>':'')+'</b></div>';
  const vis='<div class="ys-rw ys-ge">'+V.map((x,i)=>row(x.g,x.n,x.m,i)).join('')+(R.length?row(E?R.length+(R.length===1?' other organism':' other organisms'):(R.length===1?'inca un germen':'alti '+roNum(R.length,'germeni')),rn,R.reduce((s,x)=>s+x.m,0),V.length,'ys-mu'):'')+(no?row(E?'no organism recorded':'fara germen scris',no,0,V.length+1,'ys-mu'):'')+'</div>'+
    _ysLg([['ys-k-n',E?'cases':'cazuri'],a.mdr&&['ys-k-al',E?'multidrug-resistant (MDR)':'multirezistente (MDR)']]);
  return {k:'germeni',nav:E?'Organisms':'Germeni',kick:(E?'Organisms of the infections, ':'Germenii infectiilor, ')+(S.per?S.per+' ':'')+M.y,t,body:P.map(_ysP).join(''),vis};
}

// ── 6. focarele ──
function _ysOutb(M,E){
  const S=M.S,y=M.y,a0=new Date(y,0,1),a1=new Date(y,11,31);
  // focarele anului: scrise in el, inca deschise (ca „Situatia”) sau trecute dintr-un an in altul; cele doar legate prin cazuri raman la sectii si la luni
  const OB=S.outb.filter(f=>{const p=parseDate(f.date_start),q=parseDate(f.date_stop);return +f.year===y||S.open.indexOf(f)>=0||!!(p&&q&&p<=a1&&q>=a0)});
  const L=OB.filter(f=>parseDate(f.date_start)).sort((a,b)=>String(a.date_start).localeCompare(String(b.date_start))),n=OB.length;if(!n)return null;
  const cl=OB.filter(f=>f.status==='inchis'),op=OB.filter(f=>f.status!=='inchis'),dz=f=>{const a=parseDate(f.date_start),b=parseDate(f.date_stop);return a&&b&&b>=a?Math.round((b-a)/864e5):null};
  const d1=cl.length===1?dz(cl[0]):null,din=d=>E?(d===0?'the same day':'in '+d+(d===1?' day':' days')):(d===0?'in aceeasi zi':'in '+roNum(d,'zile','zi'));let t;
  if(n===1)t=E?(cl.length?'One outbreak, closed'+(d1!=null?' '+din(d1):''):'One outbreak, still open'):(cl.length?'Un focar, inchis'+(d1!=null?' '+din(d1):''):'Un focar, inca deschis');
  else{const c=!cl.length?'':cl.length===n?(E?'all closed':'toate inchise'):cl.length===1?(E?'one closed':'unul inchis')+(d1!=null?' '+din(d1):''):cl.length+(E?' closed':' inchise'),o=!op.length?'':op.length===n?(E?'all still open':'toate inca deschise'):op.length===1?(E?'one still open':'unul inca deschis'):op.length+(E?' still open':' inca deschise');
    t=(E?(n===2?'Two':n)+' outbreaks: ':(n===2?'Doua focare: ':roNum(n,'focare')+': '))+[c,o].filter(Boolean).join(', ')}
  const act=op.reduce((a,f)=>a.concat((f.actions||[]).filter(x=>x&&x.action).map(x=>({a:x,f}))),[]),done=act.filter(x=>x.a.status==='finalizat').length,rest=act.filter(x=>x.a.status!=='finalizat'),late=rest.filter(x=>focActionLate(x.a)).length;
  const where=op.length===1&&(op[0].sections||[]).length===1?(E?'In '+esc(rSec(op[0].sections[0]))+', ':'In '+esc(rSec(op[0].sections[0]))+', '):'',P=[];
  if(act.length)P.push(E?_ysCap(where+(done===act.length?(act.length===1?'the measure is done':'all '+act.length+' measures are done'):act.length===1?'the measure is not done yet':done+' of '+act.length+' measures '+(done===1?'is':'are')+' done')+(late?(act.length===1?' and is past the deadline':', '+late+(late===1?' is':' are')+' past the deadline'):'')+'.')
    :_ysCap(where+(done===act.length?(act.length===1?'masura e facuta':'toate cele '+roNum(act.length,'masuri')+' sunt facute'):act.length===1?'masura nu e inca facuta':done+' din '+roNum(act.length,'masuri','masura')+(done===1?' e facuta':' sunt facute'))+(late?act.length===1?' si are termenul depasit':', '+(late===1?'una are termenul depasit':late+' au termenul depasit'):'')+'.'));
  else if(op.length)P.push(E?'No measures are written for '+(op.length===1?'the open outbreak.':'the open outbreaks.'):'Nu sunt scrise masuri pentru '+(op.length===1?'focarul deschis.':'focarele deschise.'));
  // cazurile unui focar = inregistrarile existente, fara cele infirmate (ca regula de inchidere)
  const cs=f=>iaamRateCases((f.case_ids||[]).map(id=>M.byId[id]).filter(Boolean)).length,now=todayStart(),end=new Date(y,11,31),shown=L.slice(-5),miss=n-shown.length;
  const vis='<div class="ys-fo">'+shown.map((f,i)=>{const o=f.status!=='inchis',a=_tlPos(parseDate(f.date_start),new Date(y,0,1),end),z=o?(now<end?now:end):(parseDate(f.date_stop)||parseDate(f.date_start));
    const b=_tlPos(new Date(z.getFullYear(),z.getMonth(),z.getDate()+1),new Date(y,0,1),end),w=Math.max(1.2,(z>=end?100:b)-a),l=Math.min(a,98.8),k=dz(f);
    return '<div class="'+(o?'ys-al':'ys-eq')+'"><b>'+esc(_ysFocName(f,E))+'<small>'+esc([_ysCs(cs(f),E),(f.sections||[]).map(s=>rSec(s)).join(', '),o?(E?'still open':'inca deschis')+(f.date_start?(E?', since ':', din ')+fmtDate(f.date_start):''):(E?'closed':'inchis')+(k!=null?' '+din(k):'')].filter(Boolean).join(' · '))+'</small></b><span class="ys-tr" aria-hidden="true"><i data-l="'+l.toFixed(2)+'" data-w="'+Math.min(w,100-l).toFixed(2)+'" data-d="'+(.3+i*.25).toFixed(2)+'"></i></span></div>'}).join('')+'</div>'+(shown.length?_ysAxis(1):'')+
    (miss>0?_ysQ(E?'and '+miss+' more '+(miss===1?'outbreak':'outbreaks'):'si inca '+roNum(miss,'focare','focar')):'')+
    (rest.length?'<ul class="ys-ms">'+rest.sort((a,b)=>(focActionLate(b.a)?1:0)-(focActionLate(a.a)?1:0)||String(a.a.deadline||'9').localeCompare(String(b.a.deadline||'9'))).slice(0,4).map((x,i)=>{const l=focActionLate(x.a);
      return '<li data-d="'+(.9+i*.12).toFixed(2)+'"'+(l?' class="ys-al"':'')+'>'+ico(l?'triangle-alert':'clock')+'<span>'+esc(String(x.a.action).replace(/\s*\([^()]*\)\s*$/,''))+(x.a.deadline?'<small>'+(E?'deadline ':'termen ')+esc(fmtDate(x.a.deadline))+(l?(E?', passed':', depasit'):'')+'</small>':'')+'</span></li>'}).join('')+'</ul>'+
      (rest.length>4?_ysQ(E?'and '+(rest.length-4)+' more '+(rest.length===5?'measure':'measures')+' to finish':'si inca '+roNum(rest.length-4,'masuri','masura')+' de terminat'):''):'');
  return {k:'focare',nav:E?'Outbreaks':'Focare',kick:(E?'Outbreaks in ':'Focare in ')+y,t,body:P.map(_ysP).join(''),vis};
}

// ── 7. autocontrolul: metodele nu se aduna intre ele ──
function _ysControl(M,E){
  const C={};AC_FAMS.forEach(k=>{C[k]=acFamCount(k,M.fam[k])});const K=AC_FAMS.filter(k=>C[k].n>0);if(!K.length)return null;
  const m=K[0],c=C[m],r=M.by[m],dt=x=>String(x.date||''),L=M.fam[m].slice().sort((a,b)=>dt(a).localeCompare(dt(b))||(+a.month||0)-(+b.month||0));
  const bad=x=>acFamCount(m,[x]).nc>0,U=E?{micro:['microbiological samples','microbiological sample'],atp:['ATP tests','ATP test'],prot:['protein residue tests','protein residue test'],uv:['UV checks','UV check']}
    :{micro:['probe microbiologice','proba microbiologica'],atp:['teste ATP','test ATP'],prot:['teste de proteine','test de proteine'],uv:['verificari UV','verificare UV']},u=U[m],mas=!E&&(m==='atp'||m==='prot');
  const all=c.nc===0&&c.n>1;let t;
  if(E)t=all?'All '+c.n+' '+u[0]+' were compliant':c.conf+' of '+c.n+' '+(c.n===1?u[1]:u[0])+(c.conf===1?' was':' were')+' compliant';
  else t=all?'Toate cele '+roNum(c.n,u[0])+' au fost conforme':c.conf+' din '+roNum(c.n,u[0],u[1])+(c.conf===1?(mas?' a fost conform':' a fost conforma'):' au fost conforme');
  const one=E?(m==='uv'?'check':m==='micro'?'sample':'test'):(m==='uv'?'o verificare':m==='micro'?'o proba':'un test'),ord=E?(m==='micro'?'in sampling order':'in date order'):(m==='micro'?'in ordinea recoltarii':'in ordinea datei'),P=[],dots=c.n<=YS_SQ_MAX;
  if(dots)P.push(E?'Each square is one '+one+', '+ord+(c.nc?'; the '+(c.nc===1?'non-compliant one is':c.nc+' non-compliant ones are')+' coloured.':'.'):'Fiecare patrat e '+one+', '+ord+(c.nc?'; '+(c.nc===1?(mas?'cel neconform e colorat.':'cea neconforma e colorata.'):(mas?'cele '+c.nc+' neconforme sunt colorate.':'cele '+c.nc+' neconforme sunt colorate.')):'.'));
  if(r&&r.p!=null&&r.v!=null)P.push(E?'Compliant: '+_ysPct(r.v)+' this year, '+_ysPct(r.p)+' last year'+(r.per?' ('+r.per+')':'')+'.':'Conforme: '+_ysPct(r.v)+' anul acesta, '+_ysPct(r.p)+' anul trecut'+(r.per?' ('+r.per+')':'')+'.');
  else if(r&&r.v!=null)P.push(E?'Compliant: '+_ysPct(r.v)+'.':'Conforme: '+_ysPct(r.v)+'.');
  let body=P.map(_ysP).join('');if(K.length>1)body+=_ysQ(E?'The other methods are read separately, because they measure something else.':'Celelalte metode se citesc separat, pentru ca masoara altceva.');
  const row=(k,i)=>{const x=C[k],v=x.conf/x.n*100;return '<div><span>'+esc(_acFamName(k,E))+'</span>'+_ysBar(v,100,null,'',.6+i*.15)+'<b>'+_ysPct(v)+'<small>'+x.conf+(E?' of ':' din ')+(E?x.n+' '+(x.n===1?{atp:'test',prot:'test',uv:'check',micro:'sample'}[k]:_acFamUnit(k,E)):roNum(x.n,_acFamUnit(k,E),{atp:'test',prot:'test',uv:'verificare',micro:'proba'}[k]))+'</small></b></div>'};
  const vis=(dots?_ysDots(c.n,i=>bad(L[i]),'',t):'')+(K.length>1||!dots?'<div class="ys-rw">'+(dots?K.slice(1):K).map(row).join('')+'</div>':'');
  return {k:'autocontrol',nav:E?'Self-inspection':'Autocontrol',kick:(E?'Cleaning self-inspection, ':'Autocontrolul curateniei, ')+(r&&r.per?r.per+' ':'')+M.y,t,body,vis};
}

// ── 8. probele microbiologice pe tipuri: unde sunt neconformitatile ──
function _ysSamples(M,E){
  const A=M.fam.micro,B=M.micro0,nc=x=>x.result==='neconform',T={},T0={},add=(o,x)=>{const k=x.probe_type||'',z=o[k]=o[k]||{k,n:0,b:0};z.n++;if(nc(x))z.b++};A.forEach(x=>add(T,x));B.forEach(x=>add(T0,x));
  const L=Object.keys(T).map(k=>T[k]),bad=L.filter(x=>x.b).sort((a,b)=>b.b/b.n-a.b/a.n||b.b-a.b),ok=L.filter(x=>!x.b);if(!bad.length||L.length<2)return null;
  const nm=x=>rProbe(x.k),pc=x=>x.b/x.n*100,S1=n=>E?n+(n===1?' sample':' samples'):roNum(n,'probe','proba'),hi=bad.filter(x=>_rpNcHi(x.b,x.n)),w=hi[0]||bad[0],P=[];
  const tie=bad.filter(x=>x.b*w.n===w.b*x.n),t=tie.length>1?(E?'Weakest results: ':'Cele mai slabe rezultate: ')+(tie.length===2?_ysJoin(tie.map(nm),E):E?tie.length+' types of sample':roNum(tie.length,'tipuri de probe'))+(E?', ':', cate ')+_ysPct(pc(w))+(E?' non-compliant each':' neconforme'):(E?'Weakest results: ':'Cele mai slabe rezultate: ')+nm(w)+', '+w.b+(E?' of ':' din ')+S1(w.n)+(E?' non-compliant':w.b===1?' neconforma':' neconforme');
  const most=bad.slice().sort((a,b)=>b.b-a.b)[0],all=bad.reduce((s,x)=>s+x.b,0);
  if(tie.indexOf(most)<0)P.push(E?'The largest number is at '+esc(nm(most))+': '+most.b+' of the '+all+' non-compliant samples.':'Cele mai multe sunt la '+esc(nm(most))+': '+most.b+' din cele '+all+' neconforme.');
  if(ok.length)P.push(E?'All samples were compliant for '+ok.length+' '+(ok.length===1?'type':'types')+': '+ok.sort((a,b)=>b.n-a.n).slice(0,3).map(x=>esc(nm(x))).join(', ')+(ok.length>3?' and '+(ok.length-3)+' more':'')+'.'
    :'Fara nicio neconformitate: '+ok.sort((a,b)=>b.n-a.n).slice(0,3).map(x=>esc(nm(x))).join(', ')+(ok.length>3?' si inca '+(ok.length-3):'')+'.');
  const q=x=>+(x.quarter||Math.ceil(x.month/3)),rk=[..._acRecurKeys(A,x=>x.section+'|'+x.probe_type,nc,q)].map(k=>{const z=k.split('|');return {s:z[0],p:z[1],n:A.filter(x=>x.section===z[0]&&x.probe_type===z[1]&&nc(x)).length}}).sort((a,b)=>b.n-a.n);
  if(rk.length)P.push((E?'Repeated in more than one quarter: ':'S-au repetat in mai mult de un trimestru: ')+rk.slice(0,3).map(z=>esc(rSec(z.s)+' ('+rProbe(z.p)+')')).join(', ')+(rk.length>3?(E?' and '+(rk.length-3)+' more':' si inca '+(rk.length-3)):'')+'.');
  const V=bad.slice(0,8),mx=Math.max(20,Math.max.apply(null,V.map(pc)))*1.1;
  const vis='<div class="ys-rw ys-pb">'+V.map((x,i)=>{const o=T0[x.k];return '<div><span>'+esc(nm(x))+'</span>'+_ysBar(pc(x),mx,15,_rpNcHi(x.b,x.n)?'ys-al':'',.2+i*.09)+'<b>'+_ysPct(pc(x))+'<small>'+x.b+(E?' of ':' din ')+x.n+(o?(E?'; last year ':'; anul trecut ')+o.b+(E?' of ':' din ')+o.n:'')+'</small></b></div>'}).join('')+'</div>'+
    _ysLg([['ys-k-n',E?'non-compliant samples, of those of that type':'probe neconforme, din cele de acel tip'],hi.length&&['ys-k-al',E?'above 15%':'peste 15%'],bad.length>8&&['',E?'and '+(bad.length-8)+' more':'si inca '+(bad.length-8)]]);
  return {k:'probe',nav:E?'Samples':'Probe',kick:(E?'Microbiological samples by type, ':'Probele microbiologice pe tipuri, ')+(M.by.micro&&M.by.micro.per?M.by.micro.per+' ':'')+M.y,t,body:P.map(_ysP).join(''),vis};
}

// ── 9. antibioticele ──
function _ysAtb(M,E){
  const d=M.by.ddd,a=M.by.access,hasD=d&&d.v!=null,hasA=a&&a.v!=null;if(!hasD&&!hasA)return null;
  const y=M.y,P=[],U=E?'DDD per 100 patient-days':'DDD la 100 zile-pacient',tx=g=>(g.op==='gte'?(E?'at least ':'cel putin '):(E?'at most ':'cel mult '))+fn(g.t),met=g=>g.st==='conform',tl=r=>r.tg?{t:r.tg.t,x:(E?'target: ':'tinta: ')+tx(r.tg)}:null;let t;
  if(hasD){const g=d.tg&&d.tg.op!=='gte'?d.tg:null,x=d.p>0&&!d.nocmp?(d.v-d.p)/d.p*100:null,w=x==null?null:fnd(Math.abs(x),1),same=x!=null&&w===fnd(0,1),dn=x<0;
    if(x==null)t=fnd(d.v,1)+' '+U+(g?(met(g)?(E?', within the target':', in tinta'):(E?', above the target':', peste tinta')):'');
    else{t=same?(E?'Antibiotic use is the same as last year':'Consumul de antibiotice e la fel ca anul trecut'):E?'Antibiotic use '+(dn?'fell':'rose')+' by '+w+'%':'Consumul a '+(dn?'scazut':'crescut')+' cu '+w+'%';
      if(g)t+=met(g)?(E?(dn||same?' and is within the target':' but stays within the target'):(dn||same?' si e in tinta':', dar ramane in tinta')):(E?(dn?' but is still above the target':' and is above the target'):(dn?', dar e inca peste tinta':' si e peste tinta'))}}
  else t=E?_ysPct(a.v)+' of the antibiotics are in the Access group':_ysPct(a.v)+' din antibiotice sunt din grupa Access';
  if(hasA){const g=a.tg,s=g?(met(g)?(E?', so the target of ':', deci tinta de ')+fn(g.t)+(E?'% is met':'% e atinsa'):(E?', below the target of ':', sub tinta de ')+fn(g.t)+'%'):'';
    P.push(E?'The Access group, the first-choice antibiotics, makes up '+_ysPct(a.v)+' of use'+s+'.':'Antibioticele din grupa Access, cele de prima alegere, sunt '+_ysPct(a.v)+' din consum'+s+'.')}
  let body=P.map(_ysP).join('');if(d&&d.note)body+=_ysQ(esc(d.note));
  if(!hasD)body+=_ysQ(M.S.hp&&!M.S.hp.none?(E?'Patient-days are not entered for the months with antibiotic use, so the DDD rate cannot be calculated.':'Zilele-pacient nu sunt introduse in lunile cu consum de antibiotice, deci DDD la 100 zile-pacient nu se poate calcula.'):E?'Patient-days are not entered, so the DDD rate cannot be calculated.':'Zilele-pacient nu sunt introduse, deci DDD la 100 zile-pacient nu se poate calcula.');
  const vis='<div class="ys-ab">'+(hasD?_ysYoY(d,U,Math.max(d.v,d.p||0,d.tg?d.tg.t:0)*1.15||1,'',1,.2,y,tl(d)):'')+(hasA?_ysYoY(a,E?'Access antibiotics, share of use':'Antibiotice Access, din consum',100,'%',1,.6,y,tl(a)):'')+'</div>';
  return {k:'antibiotice',nav:E?'Antibiotics':'Antibiotice',kick:(E?'Antibiotic use, ':'Consumul de antibiotice, ')+y,t,body,vis};
}

// ── 10. deseurile si biocidele ──
function _ysWaste(M,E){
  const w=M.by.waste,d=M.by.waste1000,b=M.by.biocide,y=M.y,hasW=w&&w.v>0,hasB=b&&b.v>0;if(!hasW&&!hasB)return null;
  const lc=s=>s.charAt(0).toLowerCase()+s.slice(1),moneyT=v=>fn(Math.round(v))+' '+CUR,money=v=>esc(moneyT(v)),bud=+CFG.biocide_budget||0,P=[];let t,vis='';
  const sp=d&&d.v!=null&&hasW&&d.per===w.per;
  if(sp){const tr=d.p!=null?stTrend(d.v,d.p,'rel','down',E,2):null,k=fnd(d.v/1000,2)+(E?' kg of waste per patient-day':' kg de deseuri pe zi-pacient'),k0=d.p!=null?fnd(d.p/1000,2):'';
    t=k+(tr?(tr.cls==='b'?(E?', about the same as last year':', aproape ca anul trecut'):(E?', against '+k0+' last year':', fata de '+k0+' anul trecut')):'')}
  else if(hasW)t=E?fn(Math.round(w.v))+' kg of waste collected':'S-au strans '+fn(Math.round(w.v))+' kg de deseuri';
  else t=E?'Biocides used: '+moneyT(b.v):'Biocide folosite: '+moneyT(b.v);
  const bp=hasW&&b&&b.per!==w.per?' ('+(b.per||periodLabel(1,12))+')':'';
  if(hasW){
    const wc=(CFG.waste_codes||[]).filter(c=>c.active!==false),ms=[];(w.ser||[]).forEach((v,i)=>{if(v!=null)ms.push(i+1)});
    const q=(c,yy)=>M.des.filter(r=>+r.year===yy&&ms.indexOf(+r.month)>=0).reduce((s,r)=>s+(+r[c.id]||0),0),L=wc.map(c=>({c,v:q(c,y),p:q(c,y-1)})).filter(x=>x.v>0||x.p>0).sort((a,z)=>z.v-a.v);
    const hz=L.filter(x=>String(x.c.code||'').indexOf('*')>=0).reduce((s,x)=>s+x.v,0),tot=w.v;
    P.push((E?'In total '+fn(Math.round(tot))+' kg'+(w.p!=null?', '+fn(Math.round(w.p))+' last year':''):'In total '+fn(Math.round(tot))+' kg'+(w.p!=null?', fata de '+fn(Math.round(w.p))+' anul trecut':''))+(hz>0?(E?'; '+_ysPct(hz/tot*100)+' are hazardous':'; '+_ysPct(hz/tot*100)+' sunt periculoase'):'')+'.');
    if(!sp&&d&&d.v!=null&&d.per)P.push(E?'Patient-days are entered only for '+d.per+': '+fnd(d.v/1000,2)+' kg per patient-day'+(d.p!=null?', against '+fnd(d.p/1000,2)+' last year':'')+'.':'Zilele-pacient sunt introduse doar pe '+d.per+': '+fnd(d.v/1000,2)+' kg pe zi-pacient'+(d.p!=null?', fata de '+fnd(d.p/1000,2)+' anul trecut':'')+'.');
    const V=L.length>6?L.slice(0,5).concat([{o:L.length-5,v:L.slice(5).reduce((s,x)=>s+x.v,0),p:L.slice(5).reduce((s,x)=>s+x.p,0)}]):L,hp=w.p!=null,mx=Math.max.apply(null,V.map(x=>Math.max(x.v,hp?x.p:0)));
    const em=(v,dd)=>'<em><i data-w="'+(v/mx*100).toFixed(1)+'" data-d="'+dd.toFixed(2)+'"></i>'+fn(Math.round(v))+' kg</em>',nm=c=>String(c.name||c.code).replace(/\s*\([^()]*\)\s*$/,'');
    vis='<div class="ys-wd ys-wc">'+V.map((x,i)=>'<div class="ys-eq"><b>'+(x.o?(E?'Other '+x.o+' codes':'Alte '+roNum(x.o,'coduri')):esc(nm(x.c))+(x.c.name?'<small>'+esc(x.c.code)+'</small>':''))+'</b><span>'+(hp?em(x.p,.2+i*.08):'')+em(x.v,.3+i*.08)+'</span></div>').join('')+'</div>'+
      _ysLg([hp&&['ys-k-pv',(y-1)+(w.per?(E?', the same months':', aceleasi luni'):'')],['ys-k-n',String(y)]])}
  if(hasB){
    const u=bud>0?b.v/bud*100:null;
    P.push((hasW?(E?'Biocides used'+bp+': '+money(b.v):'Biocide folosite'+bp+': '+money(b.v))+(b.p!=null?(E?', '+money(b.p)+' last year':', fata de '+money(b.p)+' anul trecut'):''):(b.p!=null?(E?'Last year '+money(b.p):'Anul trecut '+money(b.p)):''))+(u!=null?(hasW||b.p!=null?'; ':'')+(E?_ysPct(u)+' of the budget for the year':_ysPct(u)+' din bugetul anului'):''));
    P[P.length-1]=P[P.length-1]?P[P.length-1]+'.':'';
    const mx=Math.max(b.v,b.p||0,bud)*1.15;
    vis+='<div class="ys-ab ys-bi">'+_ysYoY(b,(E?'Biocides used, ':'Biocide folosite, ')+CUR,mx,'',0,.8,y,bud>0?{t:bud,x:(E?'budget: ':'buget: ')+fn(bud)}:null)+'</div>'}
  return {k:'deseuri',nav:hasW?(E?'Waste':'Deseuri'):(E?'Biocides':'Biocide'),kick:(hasW&&hasB?(E?'Waste and biocides, ':'Deseuri si biocide, '):hasW?(E?'Medical waste, ':'Deseurile medicale, '):(E?'Biocides, ':'Biocide, '))+((hasW?w.per:b.per)?(hasW?w.per:b.per)+' ':'')+y,t,body:P.filter(Boolean).map(_ysP).join(''),vis};
}

// ── 11. oamenii: instruirea si auditurile ──
function _ysPeople(M,E){
  const c=M.tc,au=M.by.audits,hasT=c.target||c.trained>0,hasA=au&&au.v!=null;if(!hasT&&!hasA)return null;
  const y=M.y,P=[],tr=c.target?Math.min(c.trained,c.target):c.trained,g=c.target?(M.by.training||{}).tg:null,col=n=>E?n+(n===1?' colleague':' colleagues'):roNum(n,'colegi','coleg');let t;
  if(hasT)t=c.target?(tr>=c.target?(c.target===1?(E?'The only colleague to train was trained':'Singurul coleg de instruit a fost instruit'):E?'All '+c.target+' colleagues were trained':'Toti cei '+roNum(c.target,'colegi')+' au fost instruiti'):E?tr+' of '+col(c.target)+(tr===1?' was':' were')+' trained':tr+' din '+col(c.target)+(tr===1?' a fost instruit':' au fost instruiti')):E?col(tr)+(tr===1?' was':' were')+' trained':col(tr)+(tr===1?' a fost instruit':' au fost instruiti');
  else t=E?'Audits: '+_ysPct(au.v)+' compliant on average':'Audituri: conformitate medie de '+_ysPct(au.v);
  if(c.target){const left=g&&g.op==='gte'?Math.max(0,Math.ceil(c.target*g.t/100-1e-9)-tr):null;
    P.push((c.target<=YS_SQ_MAX?(E?'Each circle is one person. ':'Fiecare cerc e un om. '):'')+(left==null?'':left?(E?'To reach the target of '+fn(g.t)+'%, '+col(left)+(left===1?' still has':' still have')+' to be trained.':'Pentru tinta de '+fn(g.t)+'% '+(left===1?'mai e de instruit un coleg.':'mai sunt de instruit '+left+'.')):(E?'The target of '+fn(g.t)+'% is met.':'Tinta de '+fn(g.t)+'% e atinsa.')))}
  else if(hasT)P.push(E?'The number of staff to train this year is not entered, so the share cannot be calculated.':'Numarul personalului de instruit in an nu e introdus, deci procentul nu se poate calcula.');
  if(c.over)P.push(E?c.over+' more than the number of staff to train signed.':'Au semnat cu '+c.over+' mai multi decat personalul de instruit.');
  const avg=audPctList(M.igm),hv=_avg1(avg),ho=(M.S.objs||[]).find(o=>{const k=ipcCatById(o.ipc_category_id);return o.source_type==='auto'&&o.target!=null&&o.target!==''&&k&&k.audit_type==='igm'}),ht=ho?{t:+ho.target,op:ho.operator}:null;
  if(hv!=null&&ht&&ht.op==='gte')P.push(hv<ht.t?(E?'Hand hygiene is below its target: '+_ysPct(hv)+' against '+fn(ht.t)+'%.':'Igiena mainilor e sub tinta: '+_ysPct(hv)+' fata de '+fn(ht.t)+'%.'):(E?'Hand hygiene has reached its target.':'Igiena mainilor si-a atins tinta.'));
  const tgt=g=>g?(E?', target ':', tinta ')+(g.op==='gte'?'':'≤ ')+fn(g.t)+'%':'',nA=n=>E?n+(n===1?' audit':' audits'):roNum(n,'audituri','audit');
  const row=(l,v,n,g,d)=>'<div><span>'+l+'</span>'+_ysBar(v,100,g?g.t:null,'',d)+'<b>'+_ysPct(v)+'<small>'+nA(n)+tgt(g)+'</small></b></div>';
  const rw=(hv!=null?row(E?'Hand hygiene':'Igiena mainilor',hv,avg.length,ht,.6):'')+(hasA?row(E?'All audits':'Toate auditurile',au.v,audPctList(M.S.d.audits).length,au.tg,.75):'');
  const vis=(c.target?(c.target<=YS_SQ_MAX?_ysDots(c.target,i=>i>=tr,'ys-pe',t):'<div class="ys-rw"><div><span>'+(E?'Staff trained':'Personal instruit')+'</span>'+_ysBar(c.pct,100,g?g.t:null,'',.2)+'<b>'+_ysPct(c.pct)+'</b></div></div>'):'')+(rw?'<div class="ys-rw">'+rw+'</div>':'');
  return {k:'oameni',nav:E?'People':'Oameni',kick:(E?'Training and audits, ':'Instruire si audituri, ')+y,t,body:P.filter(Boolean).map(_ysP).join(''),vis};
}

// ── 12. de hotarat ──
function _ysDecide(M,E){
  const S=M.S,O=S.objs||[],late=S.open.map(f=>({f,n:(f.actions||[]).filter(focActionLate).length})).filter(x=>x.n);if(!O.length&&!late.length)return null;
  const c=classifyObjectives(O),ev=c.total-c.unregistered,gap=o=>+o.target?Math.abs(+o._currentValue-+o.target)/Math.abs(+o.target):0,st=k=>O.filter(o=>o._status===k).sort((a,b)=>gap(b)-gap(a));let t;
  if(!ev)t=O.length?(E?'No objective has a value yet':'Niciun obiectiv nu are inca o valoare'):(E?'To discuss in the meeting':'De discutat in sedinta');
  else t=c.achieved===ev&&ev>1?(E?'All '+ev+' measured objectives are met':'Toate cele '+roNum(ev,'obiective masurate')+' sunt atinse'):E?c.achieved+' of '+ev+' measured '+(ev===1?'objective':'objectives')+(c.achieved===1?' is met':' are met'):c.achieved+' din '+roNum(ev,'obiective masurate','obiectiv masurat')+(c.achieved===1?' e atins':' sunt atinse');
  const ob=o=>{const u=_objUnitLabel(_objUnit(o)),us=u==='%'?'%':u?' '+u:'';return {b:E?(o.title_en||o.title_ro):o.title_ro,s:fn(+o._currentValue)+us+(E?', target ':', tinta ')+(o.operator==='gte'?(E?'at least ':'cel putin '):(E?'at most ':'cel mult '))+fn(+o.target)+us}};
  const D=st('neconform').map(ob).concat(late.map(x=>({b:(E?'Outbreak: ':'Focar: ')+_ysFocName(x.f,E),s:E?x.n+(x.n===1?' measure':' measures')+' past the deadline':x.n===1?'o masura cu termenul depasit':roNum(x.n,'masuri')+' cu termenul depasit'})),st('atentie').map(ob)),top=D.slice(0,4);
  const body=top.length?'<p class="ys-dh">'+(ev?(E?'To discuss in the meeting':'De discutat in sedinta'):(E?'Not finished yet':'Inca neterminate'))+'</p><ul class="ys-ds">'+top.map((x,i)=>'<li data-d="'+(.3+i*.1).toFixed(2)+'">'+esc(x.b)+'<small>'+esc(x.s)+'</small></li>').join('')+'</ul>'+(D.length>4?_ysQ(E?'and '+(D.length-4)+' more':'si inca '+(D.length-4)):''):ev?_ysP(E?'No measured objective is below its target and no outbreak measure is late.':'Niciun obiectiv masurat nu e sub tinta si nicio masura de focar nu are termenul depasit.'):'';
  const IC={conform:['ys-o-conform',ico('check')],atentie:['ys-o-atentie',ico('clock')],neconform:['ys-o-neconform',ico('triangle-alert')],neinregistrat:['ys-o-neinregistrat',ico('circle-help')]},A=['conform','atentie','neconform','neinregistrat'].reduce((a,k)=>a.concat(st(k).map(o=>[k,o])),[]),mx=24;
  const vis=O.length?'<div class="ys-ob">'+A.slice(0,mx).map((x,i)=>'<div class="'+IC[x[0]][0]+'" data-d="'+(.3+i*.05).toFixed(2)+'">'+IC[x[0]][1]+'<span>'+esc(E?(x[1].title_en||x[1].title_ro):x[1].title_ro)+'</span></div>').join('')+'</div>'+
    _ysLg([A.length>mx&&['',E?'and '+(A.length-mx)+' more':'si inca '+(A.length-mx)],c.achieved&&['','<b>'+c.achieved+'</b> '+(E?'met':c.achieved===1?'atins':'atinse')],c.partial&&['','<b>'+c.partial+'</b> '+(E?'close to the target':'aproape de tinta')],c.unmet&&['','<b>'+c.unmet+'</b> '+(E?'not met':c.unmet===1?'neatins':'neatinse')],c.unregistered&&['','<b>'+c.unregistered+'</b> '+(E?'without data':'fara date')]]):'';
  return {k:'hotarat',nav:E?'To decide':'De hotarat',kick:(O.length?(E?'Objectives for ':'Obiectivele anului '):(E?'The year ':'Anul '))+M.y,t,body,vis};
}
// capitolele, in ordinea din bara de jos: [romana, engleza, ecranele]
function _ysChapters(){return [['Spitalul','Hospital',[_ysHospital,_ysBeds]],['Infectiile','Infections',[_ysYear,_ysMonths,_ysTypeMon,_ysTypeWard,_ysWards,_ysDevs,_ysGerms,_ysOutb,_ysCdi]],['Antibioticele','Antibiotics',[_ysAtb,_ysAtbW]],
  ['Curatenia','Cleaning',[_ysControl,_ysSamples,_ysWaste]],['Oamenii','People',[_ysPeople,_ysAud,_ysExpo]],['Concluziile','Conclusions',[_ysAllW,_ysLinks,_ysInd,_ysDecide]]]}
function ysScenes(M,isEN){const L=[];_ysChapters().forEach((c,i)=>c[2].forEach(f=>{const s=f(M,isEN);if(s){s.ch=i;L.push(s)}}));return L}

// ── fereastra ──
var _ys=null;   // {i: ecranul, n, t: derularea pornita, from: elementul cu focusul de dinainte}
function _ysPlace(r){
  const P={w:'width',h:'height',l:'left'};Object.keys(P).forEach(k=>r.querySelectorAll('[data-'+k+']').forEach(e=>{e.style[P[k]]=e.getAttribute('data-'+k)+'%'}));
  r.querySelectorAll('[data-n]').forEach(e=>{e.style.flexGrow=e.getAttribute('data-n')});r.querySelectorAll('[data-d]').forEach(e=>{e.style.animationDelay=e.getAttribute('data-d')+'s'});
}
async function anScurtOpen(){
  if(_ys||document.getElementById('ys-ov'))return;
  const E=CFG.lang==='en',y=A.year,from=document.activeElement;_ys={i:0,n:0,t:0,from};let L;
  try{L=ysScenes(await ysModel(y),E)}catch(e){_ys=null;return errAlert(e,'Anul pe scurt nu s-a putut deschide.','The year in brief could not be opened.')}
  if(!L.length){_ys=null;return showGoNotice({title:E?'Nothing to show yet':'Inca nu e nimic de aratat',text:E?'There are no data for '+y+' yet. Choose another year in the top bar.':'Nu sunt inca date pentru '+y+'. Alege alt an in bara de sus.'})}
  const d=document.createElement('div'),B=(id,js,ic,l,after)=>'<button type="button" class="ys-btn" id="'+id+'" onclick="'+js+'" aria-label="'+l+'">'+(after?'':ico(ic))+'<span>'+l+'</span>'+(after?ico(ic):'')+'</button>';
  d.id='ys-ov';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','ys-h');
  d.innerHTML='<div class="ys-top"><span><b id="ys-h">'+(E?y+' in brief':'Anul '+y+', pe scurt')+'</b>'+(CFG.hospital_name?' · '+esc(CFG.hospital_name):'')+'</span><button type="button" class="ys-btn" id="ys-pl" onclick="anScurtPlay()"></button>'+B('ys-pr','anScurtPrint()','printer',E?'Print or PDF':'Printeaza sau PDF')+B('ys-x','anScurtClose()','x',E?'Close':'Inchide')+'</div>'+
    '<div class="ys-main" id="ys-m">'+L.map((s,i)=>'<section class="ys-sc'+(s.w?' ys-w':'')+'" data-i="'+i+'" data-k="'+s.k+'"><div class="ys-t"><div class="ys-kick">'+_ysNb(esc(s.kick))+'</div><h2>'+_ysNb(esc(s.t))+'</h2>'+s.body+'</div><div>'+s.vis+'</div></section>').join('')+'</div>'+
    '<div class="ys-foot">'+B('ys-p','anScurtGo(-1)','chevron-left',E?'Back':'Inapoi')+'<nav class="ys-nav" aria-label="'+(E?'Screens':'Ecranele')+'">'+_ysChapters().map((c,j)=>{const K=L.map((s,i)=>[s,i]).filter(x=>x[0].ch===j);return K.length?'<div data-n="'+K.length+'"><b>'+c[E?1:0]+'</b>'+K.map(x=>'<button type="button" onclick="anScurtShow('+x[1]+')" aria-label="'+esc(x[0].nav)+'" title="'+esc(x[0].nav)+'"></button>').join('')+'</div>':''}).join('')+'</nav><span class="ys-ct" id="ys-ct" aria-hidden="true"></span>'+B('ys-n','anScurtGo(1)','chevron-right',E?'Next':'Inainte',1)+'</div>'+
    '<div class="ys-sr" id="ys-live" aria-live="polite"></div>';
  _ysPlace(d);document.body.appendChild(d);document.body.classList.add('ys-lock');_ys.n=L.length;
  document.addEventListener('keydown',_ysKey,true);_ysFace();anScurtShow(0);
  const n=document.getElementById('ys-n');(n&&!n.disabled?n:document.getElementById('ys-x')).focus({preventScroll:true});
}
function anScurtClose(){
  const d=document.getElementById('ys-ov');if(!d)return;const f=_ys&&_ys.from;clearTimeout(_ys&&_ys.t);_ys=null;
  document.removeEventListener('keydown',_ysKey,true);document.body.classList.remove('ys-lock');d.remove();
  // pagina s-a putut redesena sub fereastra (sincronizare): atunci focusul merge pe butonul nou
  const b=f&&f.isConnected&&f!==document.body?f:document.getElementById('ys-open');if(b&&b.focus)b.focus({preventScroll:true});
}
// toate ecranele, cate unul pe pagina A4 orizontala (styles.css, „ys-pg”); pe hartie mereu in culorile modului deschis
function anScurtPrint(){
  if(!_ys)return;_ysStop();const c=document.body.classList,dk=c.contains('dark'),back=()=>{window.removeEventListener('afterprint',back);if(dk)c.add('dark')};
  window.addEventListener('afterprint',back);c.remove('dark');window.print();
}
function _ysFace(){const E=CFG.lang==='en',b=document.getElementById('ys-pl');if(!b||!_ys)return;const l=_ys.t?(E?'Pause':'Pauza'):(E?'Play by itself':'Deruleaza singur');b.innerHTML=ico(_ys.t?'pause':'play')+'<span>'+l+'</span>';b.setAttribute('aria-label',l);if(_ys.n<2)b.hidden=true}
function _ysStop(){if(_ys&&_ys.t){clearTimeout(_ys.t);_ys.t=0;_ysFace()}}
function _ysNext(){_ys.t=setTimeout(function(){if(!_ys)return;_ysDraw(_ys.i+1);if(_ys.i>=_ys.n-1){_ys.t=0;_ysFace()}else _ysNext()},YS_MS);_ysFace()}
function anScurtPlay(){if(!_ys)return;if(_ys.t)return _ysStop();if(_ys.i>=_ys.n-1)_ysDraw(0);_ysNext()}
function anScurtGo(d){if(_ys)anScurtShow(_ys.i+d)}
function anScurtShow(i){_ysStop();_ysDraw(i)}
function _ysDraw(i){
  const r=document.getElementById('ys-ov');if(!r||!_ys)return;i=Math.max(0,Math.min(_ys.n-1,i));_ys.i=i;
  r.querySelectorAll('.ys-sc').forEach((s,j)=>s.classList.toggle('on',j===i));
  r.querySelectorAll('.ys-nav button').forEach((b,j)=>{b.classList.toggle('ys-past',j<i);if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  r.querySelectorAll('.ys-nav>div').forEach(d=>d.classList.toggle('ys-now',!!d.querySelector('[aria-current]')));
  document.getElementById('ys-ct').textContent=(i+1)+(CFG.lang==='en'?' of ':' din ')+_ys.n;
  document.getElementById('ys-m').scrollTop=0;
  const p=document.getElementById('ys-p'),n=document.getElementById('ys-n'),f=document.activeElement;p.disabled=!i;n.disabled=i===_ys.n-1;
  if(f&&f.disabled)(n.disabled?p:n).focus({preventScroll:true});
  document.getElementById('ys-live').textContent=(i+1)+(CFG.lang==='en'?' of ':' din ')+_ys.n+'. '+r.querySelector('.ys-sc.on h2').textContent;
}
// tastele merg doar la fereastra, cat e deschisa (pagina de sub ea nu le primeste)
function _ysKey(e){
  const r=document.getElementById('ys-ov');if(!r||!_ys||document.getElementById('go-notice'))return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();return anScurtClose()}
  if(e.key==='Tab'){const L=[...r.querySelectorAll('button')].filter(b=>!b.disabled&&!b.hidden),i=L.indexOf(document.activeElement);
    if(i<0&&r.contains(document.activeElement))return;if(i<0||(e.shiftKey?i===0:i===L.length-1)){e.preventDefault();L[e.shiftKey?L.length-1:0].focus()}return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key===' '&&e.target&&e.target.closest&&e.target.closest('#ys-ov button'))return;
  const d={ArrowRight:1,PageDown:1,' ':1,ArrowLeft:-1,PageUp:-1}[e.key];
  if(d||e.key==='Home'||e.key==='End'){e.preventDefault();e.stopPropagation();if(d)anScurtGo(d);else anScurtShow(e.key==='Home'?0:_ys.n-1)}
}
