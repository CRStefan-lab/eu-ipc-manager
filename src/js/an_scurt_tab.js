// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Anul pe scurt (1.4): ecranele cu tabele (sectii, tipuri de infectii), dispozitivele, C. difficile, expunerile, legaturile, indicatorii
// ═════════════════════════════════════════════════════════════
// 1.4 (alegerea userului, 26.12.2026: „O singura prezentare mare”) - ce cer inspectorii la sfarsit de an (infectiile pe tip, pe luni si pe sectii, langa
// externarile sectiei si ale spitalului), plus situatia fiecarei sectii pe un rand. Ca in an_scurt.js, nicio formula noua: dashSecFrom (vederea „Pe
// sectie”), secOccupancyDetail si secBedDays (Statistici), computeOMSIndicators (dispozitivele), icdUnitSheet / icdFormH, aesUnitSheet, dddYoY,
// acFamCount, dashSitRows. O cifra care lipseste e „—” si se spune de ce; o sectie nu se compara cu ea insasi pe alte luni.
//   _ysMore(M)      datele in plus, puse in model de ysModel
//   _ysTb(o)        tabelul unui ecran lat; _ysHeat(v, mx) = celula colorata dupa numar

const YS_TB_MAX=14;   // randurile unui tabel pe ecran; restul se aduna intr-un singur rand

async function _ysMore(M){
  const S=M.S,y=M.y,ms=S.ms,lm=yearLastMonth(y),atb=await ga('atb_consum'),of=(L,yy)=>L.filter(r=>+r.year===yy),aY=of(atb,y),au=S.d.audits||[];
  const iaY=(await ga('iaam')).filter(r=>+r.year===y),D={iaam:iaY,atb:aY,audits:au,trainings:[],ha:S.ha},aM=_dddMonths(atb,y,_haR(1,S.d.lm)),occ={};M.occ.forEach(o=>{occ[o.id]=o});
  const cell=(h,m,id)=>((h.months[m-1]||{}).sections||[]).find(x=>x.section_id===id)||{},inS=(L,id)=>L.filter(r=>r.section===id),sec=[];
  for(const s of (CFG.sections||[])){
    const X=ms.filter(m=>_haEntered(cell(S.ha,m,s.id).externati)),Z=ms.filter(m=>_haEntered(cell(S.ha,m,s.id).omzile)),B=X.filter(m=>Z.indexOf(m)>=0),t=(L,k)=>L.reduce((a,m)=>a+(+cell(S.ha,m,s.id)[k]||0),0);
    const R=dashSecFrom(D,s.id,y,lm),o=occ[s.id]||null,ext=t(X,'externati'),omz=t(Z,'omzile'),extB=t(B,'externati'),XB=X.length?X:Z,bdays=XB.length?secBedDays(s,y,1,12,XB):0,dX=XB.reduce((a,m)=>a+new Date(y,m,0).getDate(),0),beds=dX?bdays/dX:0;
    const P=await dddPeriod(atb,y,s.id,aM),dy=inS(aY,s.id).length&&P.months.length?await dddYoY(atb,y,s.id,P):null,mc=acFamCount('micro',inS(M.fam.micro,s.id)),cur=inS(S.cur,s.id);
    // rata unei sectii = totalul ei / numitor, doar daca toate cazurile ei sunt in lunile introduse (altfel randul s-ar contrazice); auditul facut in doua sectii e al amandurora
    const all=L=>haInMonths(cur,L).length===cur.length,aud=audPctList(au.filter(a=>_audSecIds(a).indexOf(s.id)>=0||_audSecIds(a).indexOf(s.name)>=0));
    if(!ext&&!omz&&!cur.length&&!R.cases&&!mc.n&&R.ddd100==null&&!aud.length)continue;
    sec.push({id:s.id,fx:X.length===ms.length,fz:Z.length===ms.length,ext:X.length?ext:null,omz:Z.length?omz:null,beds:beds>0?beds:null,los:extB>0?t(B,'omzile')/extB:null,turn:beds>0&&ext>0?ext/beds:null,occ:o?o.v:null,occP:o?o.p:null,
      cur,rate:omz>0&&all(Z)?cur.length/omz*1000:null,r100:ext>0&&all(X)?cur.length/ext*100:null,ddd:R.ddd100,dddP:dy&&dy.same?dy.prev:null,mc,aud:_avg1(aud)});
  }
  // dispozitivele: cazurile pe care le numara Statistici Spital, pe lunile care au zile-dispozitiv in ambii ani (aceleasi luni la numarator si la numitor)
  const dev=[],dd=(h,m,id)=>+(((h.months[m-1]||{}).device_days||{})[id])||0,q=async(yy,L)=>(await computeOMSIndicators(yy,L)).dispozitive;
  // doar dispozitivele cu o localizare a lor (sonda, ventilatie, cateter venos central): localizarile nu se suprapun, deci suma e numarul de infectii
  const DT=(CFG.device_day_types||[]).filter(d=>IAAM_DEVICE_SITES[d.id]),dAll=(await q(y,S.cur)).filter(x=>IAAM_DEVICE_SITES[x.id]&&x.cazuri),dOut=[];
  for(const d of DT){
    const m1=ms.filter(m=>dd(S.ha,m,d.id)>0);const nA=(dAll.find(x=>x.id===d.id)||{}).cazuri||0;if(!m1.length){if(nA)dOut.push([d.name,nA]);continue}const m0=m1.filter(m=>dd(S.haPv,m,d.id)>0),inM=L=>haInMonths(L,m1),sum=h=>m1.reduce((a,m)=>a+dd(h,m,d.id),0);
    const n=((await q(y,inM(S.ia))).find(x=>x.id===d.id)||{}).cazuri||0,same=S.hasP&&m0.length===m1.length,n0=same?((await q(y-1,inM(S.pAll))).find(x=>x.id===d.id)||{}).cazuri||0:null;
    dev.push({name:d.name,n,days:sum(S.ha),v:n/sum(S.ha)*1000,n0,p:same?n0/sum(S.haPv)*1000:null,part:m1.length<ms.length?haMonthsLabel(m1):''});if(nA>n)dOut.push([d.name,nA-n])}
  // C. difficile si expunerile: anul trecut doar pe aceleasi luni, doar daca registrul exista deja (regStart) si doar daca anul ales nu are nimic in afara lor
  const cmp=(all,ym,cut)=>{const k=regStart(all,ym),L=of(all,y);return regMonths(ms,y-1,k).length===ms.length&&cut(L,ms).length===L.length?cut(of(all,y-1),ms):null};
  const ic=(await ga('icd_cases')).filter(r=>r.kind==='case'),ae=(await ga('aes_events')).filter(r=>r.kind==='event');
  const icdYm=r=>[r.year,+String(r.date_onset||'').slice(5,7)||r.month],aesYm=r=>[r.year,+String(r.date||'').slice(5,7)];
  const aP=await dddPeriod(atb,y,'',aM);
  return {sec,dev,devN:dAll.reduce((a,x)=>a+x.cazuri,0),dOut,atbY:aY,aM:aP.months.length?aP.months:aM,
    icd:{L:of(ic,y),P:cmp(ic,icdYm,_icdInMonths),f:await icdUnitSheet(y)},aes:{L:of(ae,y),P:cmp(ae,aesYm,_aesInMonths),f:await aesUnitSheet(y)},
    audP:(await ga('audits')).filter(r=>+r.year===y-1)};
}

// ── bucati ──
// numar cu separatorul limbii si cuvantul lui: „7.354 de pacienti”
function _ysC(n,E,ro,ro1,en,en1){return fn(n)+' '+(E?(n===1?en1:en):n===1?ro1:(_roDe(n)?'de ':'')+ro)}
const YS_HEAT=['','ys-h1','ys-h2','ys-h3','ys-h4','ys-h5'];
function _ysHeat(v,mx){return v?[YS_HEAT[Math.max(1,Math.ceil(v/mx*5))],v]:['ys-z','0']}
// o celula = html sau [clasa, html]; un rand = {h, s: sub nume, c: celulele, cls}
function _ysTb(o){
  const td=x=>Array.isArray(x)?'<td'+(x[0]?' class="'+x[0]+'"':'')+'>'+x[1]+'</td>':'<td>'+x+'</td>',tr=(r,d)=>'<tr'+(r.cls?' class="'+r.cls+'"':'')+(d!=null?' data-d="'+d.toFixed(2)+'"':'')+'><th scope="row">'+esc(r.h)+(r.s?'<small>'+esc(r.s)+'</small>':'')+'</th>'+r.c.map(td).join('')+'</tr>';
  return '<div class="ys-tw"><table class="ys-tb'+(o.rows.length>14?' ys-tb3':o.rows.length>9?' ys-tb2':'')+(o.cls?' '+o.cls:'')+'"><thead><tr>'+o.cols.map((c,i)=>'<th scope="col">'+(i||c?c:'')+'</th>').join('')+'</tr></thead><tbody>'+
    o.rows.map((r,i)=>tr(r,.15+i*.05)).join('')+'</tbody>'+(o.foot?'<tfoot>'+tr(o.foot)+'</tfoot>':'')+'</table></div>'}
// bara din celula: cifra, apoi bara de la zero (cu linia pragului)
function _ysCell(v,mx,txt,lim,hot,d){return v==null?nd():'<span class="ys-ce">'+_ysBar(v,mx,lim,hot?'ys-wn':'',d)+'<b>'+txt+'</b></span>'}
function _ysCe0(txt){return '<span class="ys-ce"><span></span><b>'+txt+'</b></span>'}
// coloane pe luni, de la zero: anul acesta (cu cifra deasupra) si anul trecut langa el; hi = luna scoasa in fata (celelalte palide)
function _ysCols(A,B,f,label,hi){
  const mx=Math.max.apply(null,A.concat(B||[]).map(v=>v||0))||1,p=v=>(v/mx*100).toFixed(1);
  return '<div class="ys-c2'+'" role="img" aria-label="'+esc(label+': '+A.map((v,i)=>v==null?'':periodLabel(i+1,i+1)+' '+f(v)).filter(Boolean).join(', '))+'">'+A.map((v,i)=>'<div>'+(B&&B[i]!=null?'<i class="ys-c0" data-h="'+p(B[i])+'" data-d="'+(.15+i*.05).toFixed(2)+'"></i>':'')+
    (v==null?'':'<span'+(hi!=null&&i!==hi?' class="ys-lo"':'')+' data-h="'+p(v)+'"><i data-d="'+(.2+i*.05).toFixed(2)+'"></i><b>'+f(v)+'</b></span>')+'</div>').join('')+'</div>'}
// ce lipseste la sectii: luni, zile-pacient cu totul; suma sectiilor fata de totalul spitalului
function _ysPart(M,E,zOnly){const W=M.sec.filter(s=>s.ext!=null||s.omz!=null),hx=W.some(s=>s.ext!=null),hz=W.some(s=>s.omz!=null),P=[];
  if(!hz)P.push(E?'Patient-days by ward are not entered.':'Zilele-pacient pe sectii nu sunt introduse.');
  if(!hx&&!zOnly)P.push(E?'Discharges by ward are not entered.':'Externarile pe sectii nu sunt introduse.');
  if(W.some(s=>hz&&!s.fz||hx&&!zOnly&&!s.fx))P.push(E?'Some wards do not have every month entered; their figures use the months they have.':'Unele sectii nu au toate lunile introduse; cifrele lor sunt pe lunile pe care le au.');
  return P.join(' ')}
function _ysNoTot(M,E){return M.S.hp&&M.S.hp.none&&M.sec.some(s=>s.omz!=null)?(E?'The hospital’s total patient-days are not entered, so occupied beds are not calculated.':'Zilele-pacient ale intregului spital nu sunt introduse, deci paturile ocupate nu se calculeaza.'):''}
function _ysTot(M,k){const h=M.S.ha.months||[];return M.S.ms.reduce((a,m)=>a+(+((h[m-1]||{})[k])||0),0)}
function _ysSums(M,E){const X=_ysTot(M,'externati'),Z=_ysTot(M,'omzile'),f=k=>M.sec.reduce((a,w)=>a+(w[k]||0),0),x=f('ext'),z=f('omz');
  return X&&x&&x!==X||Z&&z&&z!==Z?(E?'The whole-hospital row is the total entered in Hospital Statistics; the wards add up to '+_ysC(x,E,'','','discharges','discharge')+' and '+_ysC(z,E,'','','patient-days','patient-day')+'.':'Randul „Tot spitalul” e totalul din Statistici Spital; sectiile aduna '+_ysC(x,E,'externari','externare')+' si '+_ysC(z,E,'zile-pacient','zi-pacient')+'.'):''}
function _ysAttr(M,E){const n=M.S.cur.filter(r=>r.section_attribution&&r.section_attribution!==r.section).length;
  return !n?'':E?_ysCs(n,E)+(n===1?' is':' are')+' counted at the ward that reported '+(n===1?'it':'them')+', although the form names another ward as the place of acquisition.':(n===1?'Un caz e numarat':_ysCs(n,E)+' sunt numarate')+' la sectia care '+(n===1?'l-a':'le-a')+' raportat, desi fisa scrie alta sectie de dobandire.'}

// ── sectiile: paturi, externari, zile-pacient, ocupare, durata de sedere, rulaj ──
function _ysBeds(M,E){
  const S=M.S,O=M.occ,W=M.sec.filter(s=>s.ext!=null||s.omz!=null).sort((a,b)=>(b.ext||0)-(a.ext||0));if(W.length<2)return null;
  const ref=bmVal('activity','occupancy_high'),lim=ref?+ref.value:null,hi=lim==null?[]:O.filter(w=>w.v>lim),n=O.length,L=lim==null?'':fn(lim)+'%';let t;
  const W1=n<W.length,wd=W1?(E?' with data':' cu date'):'';if(!n||lim==null)t=E?'The activity of the '+W.length+' wards':'Activitatea celor '+roNum(W.length,'sectii');
  else t=!hi.length?(E?'No ward'+wd+' was above '+L+' bed occupancy':'Nicio sectie'+wd+' nu a trecut de '+L+' din paturi ocupate')
    :hi.length===n?(E?(n===1?'The ward'+wd+' was':'All '+n+' wards'+wd+' were')+' above '+L+' bed occupancy':(n===1?'Sectia'+wd+' a avut':'Toate cele '+roNum(n,'sectii')+wd+' au avut')+' peste '+L+' din paturi ocupate')
    :E?hi.length+' of '+n+' wards'+wd+' were above '+L+' bed occupancy':(hi.length===1?'O sectie':hi.length)+' din '+(hi.length===1?n:roNum(n,'sectii'))+(hi.length===1&&wd?' sectii':'')+wd+(hi.length===1?' a avut':' au avut')+' peste '+L+' din paturi ocupate';
  const V=W.slice(0,W.length>YS_TB_MAX?YS_TB_MAX-1:YS_TB_MAX),R=W.slice(V.length),mxX=Math.max.apply(null,V.map(w=>w.ext||0))||1,mxO=Math.max(100,Math.max.apply(null,O.map(w=>w.v).concat(0))*1.02),num=v=>v==null?nd():fn(v),s1=(A,k)=>A.reduce((a,w)=>a+(w[k]||0),0),any=(A,k)=>A.some(w=>w[k]!=null);
  const occ=w=>w.occ==null?nd():_ysCell(w.occ,mxO,_ysPct(w.occ)+(w.occP!=null?'<small>'+(E?'last year ':'anul trecut ')+_ysPct(w.occP)+'</small>':''),lim,lim!=null&&w.occ>lim,.3);
  const rows=V.map(w=>({h:rSec(w.id),c:[w.beds==null?nd():fnr(w.beds,1),w.ext==null?nd():_ysCell(w.ext,mxX,fn(w.ext),null,false,.2),num(w.omz),occ(w),w.los==null?nd():fnd(w.los,1),w.turn==null?nd():fnd(w.turn,1)]}));
  if(R.length)rows.push({h:E?R.length+' other wards':'Alte '+roNum(R.length,'sectii'),cls:'ys-sub',c:[any(R,'beds')?fnr(s1(R,'beds'),1):nd(),num(any(R,'ext')?s1(R,'ext'):null),num(any(R,'omz')?s1(R,'omz'):null),'','','']});
  const h=(S.ha.months||[]),X=_ysTot(M,'externati'),Z=_ysTot(M,'omzile'),wx=s1(W,'ext'),nb=W.filter(w=>w.beds==null).length,P=[];
  const T=W.filter(w=>w.occ!=null),bdT=O.length?O.reduce((a,o)=>a+(o.bd||0),0):0,ozT=O.reduce((a,o)=>a+(o.oz||0),0);
  const bT=s1(W,'beds'),foot={h:E?'Whole hospital':'Tot spitalul',c:[bT>0?fnr(bT,1):nd(),X?_ysCe0(fn(X)):nd(),Z?fn(Z):nd(),T.length&&bdT>0?_ysCe0(_ysPct(ozT/bdT*100)):nd(),X&&Z&&S.ms.every(m=>+((h[m-1]||{}).externati)>0===+((h[m-1]||{}).omzile)>0)?fnd(Z/X,1):nd(),bT>0&&X&&wx===X&&!nb?fnd(X/bT,1):nd()]};
  const lg=W.filter(w=>w.los!=null).sort((a,b)=>b.los-a.los);if(lg.length>1&&fnd(lg[0].los,1)!==fnd(lg[1].los,1))P.push((W.some(w=>w.los==null)?(E?'Longest average stay, of the wards with data: ':'Cea mai lunga sedere, dintre sectiile cu date: '):(E?'Longest average stay: ':'Cea mai lunga sedere: '))+esc(rSec(lg[0].id))+', '+fnd(lg[0].los,1)+(E?' days on average.':' zile in medie.'));
  if(hi.length)P.push(E?'Crowded wards and busy staff make transmission easier.':'Aglomeratia si personalul incarcat usureaza transmiterea infectiilor.');
  const nt=[_ysPart(M,E),_ysNoTot(M,E),_ysSums(M,E)];
  if(nb)nt.push(E?(nb===1?'One ward has':nb+' wards have')+' no number of beds entered.':(nb===1?'O sectie nu are':roNum(nb,'sectii')+' nu au')+' numarul de paturi introdus.');
  if(M.mE&&S.ms[S.ms.length-1]>M.mE)nt.push((E?'Occupancy uses the completed months, ':'Ocuparea e pe lunile incheiate, ')+periodLabel(1,M.mE)+'.');
  const vis=_ysTb({cols:[E?'Ward':'Sectia',E?'Beds':'Paturi',E?'Discharges':'Externari',E?'Patient-days':'Zile-pacient',(E?'Occupied beds':'Paturi ocupate')+(lim!=null?'<small>'+(E?'the line: ':'linia: ')+L+'</small>':''),(E?'Average stay':'Durata medie')+'<small>'+(E?'days':'zile')+'</small>',(E?'Turnover':'Rulaj')+'<small>'+(E?'discharges per bed':'externari pe pat')+'</small>'],rows,foot})+
    _ysQ(nt.filter(Boolean).join(' '));
  const pp=_ysP(P.join(' '));return {k:'paturi',w:1,nav:E?'Wards: beds and discharges':'Sectiile: paturi si externari',kick:(E?'Activity of the wards, ':'Activitatea sectiilor, ')+(S.per?S.per+' ':'')+M.y,t,body:P.length?pp:'',vis};
}

// ── infectiile pe tip ──
// familiile: respiratoriile aduna trei grupe ECDC (pneumonii, tract respirator inferior, COVID-19), restul raman grupele fisei
const YS_RESP=['PN','LRI','COV'];
function _ysTypes(L,E){
  const F={},no={k:'',l:E?'No type recorded':'Fara tip scris',L:[],sub:{}};
  L.forEach(r=>{const c=iaamCatCode(r),g=IAAM_CATS.find(z=>z.items.some(i=>i.c===c));if(!g){no.L.push(r);return}
    const p=g.g.split(' — '),cd=p[0],nm=p.slice(1).join(' — ')||g.g,k=YS_RESP.indexOf(cd)>=0?'RESP':cd,f=F[k]=F[k]||{k,l:k==='RESP'?(E?'Respiratory infections':'Infectii respiratorii'):nm,L:[],sub:{}};
    f.L.push(r);const s=f.sub[cd]=f.sub[cd]||{l:nm,c:cd,L:[]};s.L.push(r)});
  const O=Object.keys(F).map(k=>F[k]).sort((a,b)=>b.L.length-a.L.length||a.l.localeCompare(b.l));if(no.L.length)O.push(no);return O}
function _ysLow(s){return (/^[A-Z]{2}/.test(s)?s:s.charAt(0).toLowerCase()+s.slice(1)).replace(/\/[A-Z](?=[a-z])/g,m=>m.toLowerCase())}
function _ysSubs(f){return Object.keys(f.sub).map(k=>f.sub[k]).sort((a,b)=>b.L.length-a.L.length)}

function _ysTypeMon(M,E){
  const S=M.S,L=S.ia,T=_ysTypes(L,E),K=T.filter(f=>f.k);if(!K.length)return null;
  const n=L.length,top=K.filter(f=>f.L.length===K[0].L.length),P=[],on=S.ibm.map((v,i)=>v==null?0:i+1).filter(Boolean),un=L.filter(r=>!(+r.month>=1&&+r.month<=12)).length;
  const t=K.length===1?(E?'One type of infection: ':'Un singur tip de infectie: ')+_ysLow(K[0].l)+', '+_ysCs(K[0].L.length,E)
    :top.length===1?(E?'Most frequent type of infection: ':'Cel mai frecvent tip de infectie: ')+_ysLow(K[0].l)+', '+K[0].L.length+(E?' of ':' din ')+n
    :top.length<4?(E?'Most frequent types of infection: ':'Cele mai frecvente tipuri de infectie: ')+_ysJoin(top.map(f=>_ysLow(f.l)),E)+(E?', '+K[0].L.length+' each':', cate '+K[0].L.length)
    :_ysCap(_ysInf(n,E))+(E?', of '+K.length+' types':', de '+roNum(K.length,'tipuri'));
  const rs=K.find(f=>f.k==='RESP'),gi=K.find(f=>f.k==='GI');
  if(rs){const s=_ysSubs(rs);P.push(E?_ysC(rs.L.length,E,'','','respiratory infections','respiratory infection')+(s.length>1?': '+s.map(x=>x.L.length+' '+esc(_ysLow(x.l))).join(', '):' ('+esc(_ysLow(s[0].l))+')')+'.'
    :_ysCap(roNum(rs.L.length,'infectii respiratorii','infectie respiratorie'))+(s.length>1?': '+s.map(x=>esc(_ysLow(x.l))+' '+x.L.length).join(', '):' ('+esc(_ysLow(s[0].l))+')')+'.')}
  if(gi){const cd=gi.L.filter(r=>iaamCatCode(r)==='GI-CDI').length,all=cd===gi.L.length;P.push(E?_ysC(gi.L.length,E,'','','gastrointestinal infections','gastrointestinal infection')+(cd?(all?(cd===1?',':', all'):', of which '+cd)+' with Clostridioides difficile':'')+'.':_ysCap(roNum(gi.L.length,'infectii gastrointestinale','infectie gastrointestinala'))+(cd?(all?(cd===1?',':', toate'):', din care '+cd)+' cu Clostridioides difficile':'')+'.')}
  const at=(A,m)=>A.filter(r=>+r.month===m).length,mx=Math.max.apply(null,K.map(f=>Math.max.apply(null,on.map(m=>at(f.L,m)).concat(0))))||1,cells=A=>on.map(m=>_ysHeat(at(A,m),mx)).concat([['ys-tt',A.length]]);
  const rows=[];T.forEach(f=>{const s=_ysSubs(f);rows.push({h:f.l,s:f.k&&f.k!=='RESP'?f.k:'',c:cells(f.L)});if(f.k==='RESP'&&s.length>1)s.forEach(x=>rows.push({h:x.l,s:x.c,cls:'ys-sub',c:on.map(m=>{const v=at(x.L,m);return v?String(v):['ys-z','0']}).concat([String(x.L.length)])}))});
  const vis=_ysTb({cls:'ys-tm',cols:[E?'Type of infection':'Tipul infectiei'].concat(on.map(m=>periodLabel(m,m)),['Total']),rows,foot:{h:E?'All infections':'Toate infectiile',c:on.map(m=>String(at(L,m))).concat([String(n)])}})+
    _ysQ((E?'The darker the cell, the more cases in that month. The types are the ECDC groups of the case form.':'Cu cat celula e mai inchisa, cu atat sunt mai multe cazuri in luna aceea. Tipurile sunt grupele ECDC din fisa cazului.')+(un?(E?' '+_ysCs(un,E)+' without a month '+(un===1?'is':'are')+' only in the total.':' '+(un===1?'Un caz fara luna e':_ysCs(un,E)+' fara luna sunt')+' doar in total.'):''));
  return {k:'tipuri',w:1,nav:E?'Types by month':'Tipurile, pe luni',kick:(E?'Infections by type and by month, ':'Infectiile pe tip si pe luni, ')+M.y,t,body:_ysP(P.join(' ')),vis};
}

function _ysTypeWard(M,E){
  const S=M.S,L=S.cur,T=_ysTypes(L,E);if(!L.length||!T.length)return null;
  const W=M.sec.filter(s=>s.cur.length||s.ext!=null||s.omz!=null).sort((a,b)=>b.cur.length-a.cur.length||(b.ext||0)-(a.ext||0));if(!W.length)return null;
  const F=T.length>8?T.slice(0,7).concat([{k:'+',l:E?'Other types':'Alte tipuri',L:T.slice(7).reduce((a,f)=>a.concat(f.L),[])}]):T,h=S.ha.months||[],X=S.ms.reduce((a,m)=>a+(+((h[m-1]||{}).externati)||0),0),XM=S.ms.filter(m=>+((h[m-1]||{}).externati)>0);
  const Z=S.days||0,r100=X>0&&haInMonths(L,XM).length===L.length?L.length/X*100:null,R3=W.filter(w=>w.cur.length>=3&&w.rate!=null).sort((a,b)=>b.rate-a.rate),w0=R3[0],P=[];let t;
  if(w0&&S.rate!=null&&w0.rate>S.rate&&(R3.length<2||fnd(R3[1].rate,2)!==fnd(w0.rate,2)))t=(E?'Highest infection rate: ':'Cea mai mare rata a infectiilor: ')+rSec(w0.id)+', '+fnd(w0.rate,2)+(E?' per 1000 patient-days':' la 1000 de zile-pacient')+(W.some(w=>w.rate>w0.rate)?(E?' (of the wards with at least 3 cases)':' (dintre sectiile cu cel putin 3 cazuri)'):'');
  else t=r100!=null?(E?_ysInf(L.length,E)+' at '+_ysC(X,E,'','','discharges','discharge'):_ysCap(_ysInf(L.length,E))+' la '+_ysC(X,E,'externari','externare')):(E?_ysInf(L.length,E)+' by type and ward':_ysCap(_ysInf(L.length,E))+', pe tip si pe sectie');
  const rz=S.rate!=null?fnd(S.rate,2)+(E?' per 1000 patient-days':' la 1000 de zile-pacient'):'';
  if(r100!=null)P.push(E?'Whole hospital: '+_ysInf(L.length,E)+' at '+_ysC(X,E,'','','discharges','discharge')+', that is '+fnd(r100,2)+' per 100'+(rz?', or '+rz:'')+'.':'Tot spitalul: '+_ysInf(L.length,E)+' la '+_ysC(X,E,'externari','externare')+', adica '+fnd(r100,2)+' la 100'+(rz?' sau '+rz:'')+'.');
  else{if(rz)P.push((E?'Whole hospital: ':'Tot spitalul: ')+_ysInf(L.length,E)+', '+rz+'.');if(X)P.push(E?'Discharges are entered only for '+haMonthsLabel(XM)+', so the hospital’s rate per 100 discharges is not shown.':'Externarile sunt introduse doar pe '+haMonthsLabel(XM)+', deci rata spitalului la 100 de externari nu apare.')}
  const mx=Math.max.apply(null,W.map(w=>Math.max.apply(null,F.map(f=>f.L.filter(r=>r.section===w.id).length))))||1,V=W.slice(0,W.length>YS_TB_MAX?YS_TB_MAX-1:YS_TB_MAX),R=W.slice(V.length),num=v=>v==null?nd():fn(v),s1=(A,k)=>A.some(w=>w[k]!=null)?A.reduce((a,w)=>a+(w[k]||0),0):null;
  const row=(nm,A,x,z,r1,r2,cls)=>({h:nm,cls,c:[num(x),num(z)].concat(F.map(f=>_ysHeat(f.L.filter(r=>A.indexOf(r.section)>=0).length,mx)),[['ys-tt',L.filter(r=>A.indexOf(r.section)>=0).length],r1==null?nd():fnd(r1,2),r2==null?nd():fnd(r2,2)])});
  const rows=V.map(w=>row(rSec(w.id),[w.id],w.ext,w.omz,w.r100,w.rate));
  if(R.length)rows.push(row(E?R.length+' other wards':'Alte '+roNum(R.length,'sectii'),R.map(w=>w.id),s1(R,'ext'),s1(R,'omz'),null,null,'ys-sub'));
  const known={};W.forEach(w=>{known[w.id]=1});const ls=L.filter(r=>!known[r.section]);
  if(ls.length)rows.push({h:E?'No ward in Settings':'Fara sectie in Configurare',cls:'ys-sub',c:[nd(),nd()].concat(F.map(f=>_ysHeat(f.L.filter(r=>!known[r.section]).length,mx)),[['ys-tt',ls.length],nd(),nd()])});
  const foot={h:E?'Whole hospital':'Tot spitalul',c:[X?fn(X):nd(),Z?fn(Z):nd()].concat(F.map(f=>String(f.L.length)),[String(L.length),r100==null?nd():fnd(r100,2),S.rate==null?nd():fnd(S.rate,2)])};
  const nt=[_ysAttr(M,E),_ysSums(M,E)];
  if(_ysPart(M,E))nt.push(_ysPart(M,E));if(S.d.iaOut&&S.d.iaOut.n&&S.hp&&!S.hp.none)nt.push(haOutsideNote(S.d.iaOut.n,S.d.iaOut.missing,M.y,E));
  if(W.some(w=>w.r100!=null&&w.cur.length&&/\bati\b|terapie intensiva|\bicu\b|intensive/i.test(rSec(w.id))))nt.push(E?'Intensive care transfers most of its patients instead of discharging them, so its rate per 100 discharges is higher.':'Terapia intensiva isi transfera pacientii, are putine externari, deci rata ei la 100 de externari iese mai mare.');
  if(W.some(w=>w.cur.length&&(w.ext!=null&&w.r100==null||w.omz!=null&&w.rate==null)))nt.push(E?'A ward with cases in months that are not entered has no rate.':'O sectie cu cazuri in luni neintroduse nu are rata.');
  if(W.some(w=>w.cur.length&&w.cur.length<3&&(w.rate!=null||w.r100!=null)))nt.push(E?'A ward with one or two cases has a rate that changes a lot with a single case.':'La o sectie cu unul sau doua cazuri, rata se schimba mult de la un singur caz.');
  const vis=_ysTb({cls:'ys-tm',cols:[E?'Ward':'Sectia',E?'Discharges':'Externari',E?'Patient-days':'Zile-pacient'].concat(F.map(f=>esc(f.l)),['Total',E?'per 100 discharges':'la 100 de externari',E?'per 1000 patient-days':'la 1000 de zile-pacient']),rows,foot})+_ysQ(nt.filter(Boolean).join(' '));
  return {k:'tipsectii',w:1,nav:E?'Types by ward, with discharges':'Tipurile pe sectii, cu externarile',kick:(E?'Infections by type and by ward, with the discharges, ':'Infectiile pe tip si pe sectii, cu externarile, ')+(S.per?S.per+' ':'')+M.y,t,body:P.map(_ysP).join(''),vis};
}

// ── infectiile legate de un dispozitiv ──
function _ysDevs(M,E){
  const D=M.dev;if(!D.length||!M.S.ia.length)return null;const n=M.devN,tot=M.S.cur.length,y=M.y,P=[];
  const t=!n?(E?'No infection linked to a medical device':'Nicio infectie legata de un dispozitiv medical'):n+(E?' of '+_ysInf(tot,E)+(n===1?' is':' are')+' linked to a medical device':' din '+_ysInf(tot,E)+(n===1?' e legata':' sunt legate')+' de un dispozitiv medical');
  P.push(E?'The rate is per 1000 days with the device, so it does not depend on how many patients had one.':'Rata e la 1000 de zile cu dispozitivul, deci nu depinde de cati pacienti l-au avut.');
  if(M.dOut.length)P.push(E?'Not in the rates, because the device-days are missing: '+M.dOut.map(x=>esc(x[0])+' ('+_ysCs(x[1],E)+')').join(', ')+'.':'In afara ratelor, pentru ca lipsesc zilele cu dispozitivul: '+M.dOut.map(x=>esc(x[0])+' ('+_ysCs(x[1],E)+')').join(', ')+'.');
  const up=D.filter(d=>d.p!=null&&Math.abs(d.n-d.n0)>=3);if(up.length)P.push(up.map(d=>esc(d.name)+(E?': '+d.n0+' cases last year, '+d.n+' this year':': '+_ysCs(d.n0,E)+' anul trecut, '+d.n+' anul acesta')).join('; ')+'.');
  const mx=Math.max.apply(null,D.map(d=>Math.max(d.v,d.p||0)))*1.15||1;
  const vis='<div class="ys-ab">'+D.map((d,i)=>_ysYoY({v:d.v,p:d.p,per:_ysCs(d.n,E)+(E?' in ':' in ')+_ysC(d.days,E,'zile','zi','days','day')+(d.part?', '+d.part:'')},d.name,mx,'',2,.2+i*.3,y,null)).join('')+'</div>'+(D.some(d=>d.p!=null)?_ysLg([['ys-k-pv',String(y-1)+(M.S.per?(E?', the same months':', aceleasi luni'):'')],['ys-k-n',String(y)]]):'');
  return {k:'dispozitive',nav:E?'Devices':'Dispozitive',kick:(E?'Infections per 1000 device-days, ':'Infectii la 1000 de zile-dispozitiv, ')+(M.S.per?M.S.per+' ':'')+y,t,body:P.map(_ysP).join(''),vis};
}

// ── C. difficile ──
function _ysCdi(M,E){
  const I=M.icd,L=I.L,f=I.f;if(!L.length)return null;const n=L.length,P=[],ec=_icdEcdc(),cl=(A,k)=>A.filter(r=>icdClassOf(r)===k).length;
  const cnt=A=>{if(ec){const h=icdFormH(A);return {ha:h.ha,co:h.caUnk,rec:h.rec,out:h.outside}}return {ha:cl(A,'nosocomial'),co:cl(A,'comunitar'),un:A.length-cl(A,'nosocomial')-cl(A,'comunitar')}};
  const a=cnt(L),b=I.P?cnt(I.P):null,cd=n===1?(E?'One case of C. difficile infection':'Un caz de infectie cu C. difficile'):E?n+' cases of C. difficile infection':roNum(n,'cazuri de infectie')+' cu C. difficile';
  const t=cd+(a.ha?(E?(a.ha===n?(n===1?', linked to healthcare':', all linked to healthcare'):', '+a.ha+' linked to healthcare'):(a.ha===n?(n===1?', legat de ingrijirile medicale':', toate legate de ingrijirile medicale'):', '+a.ha+(a.ha===1?' legat':' legate')+' de ingrijirile medicale')):'');
  if(I.P)P.push(E?'In the same period of last year: '+I.P.length+'.':'In aceeasi perioada a anului trecut: '+I.P.length+'.');
  if(f.pozitivitate!=null&&+f.probeTestate===1)P.push(f.pozitivitate>0?(E?'The only tested sample was positive.':'Singura proba testata a fost pozitiva.'):(E?'The only tested sample was negative.':'Singura proba testata a fost negativa.'));else if(f.pozitivitate!=null)P.push(E?_ysPct(f.pozitivitate)+' of the '+fn(f.probeTestate)+' tested samples were positive.':_ysPct(f.pozitivitate)+' din cele '+_ysC(f.probeTestate,E,'probe testate','proba testata')+' au fost pozitive.');
  const gc=M.S.cur.filter(r=>iaamCatCode(r)==='GI-CDI').length;
  let body=P.length?_ysP(P.join(' ')):'';if(f.incidentaNoso!=null)body+=_ysBig([[fnd(f.incidentaNoso,2),(E?'healthcare-associated cases per 10 000 patient-days':'cazuri legate de ingrijiri la 10.000 de zile-pacient')+(f.rataNoso&&f.rataNoso.months.length<12?', '+f.rataNoso.label:'')]]);
  const nt=f.rataNoso?icdRateOutNote(f,E):'';if(nt)body+=_ysQ(esc(nt));if(gc!==a.ha)body+=_ysQ(E?'The C. difficile register is kept separately from the infection register, so the two numbers can differ.':'Registrul C. difficile se tine separat de registrul infectiilor, deci cele doua numere pot fi diferite.');
  const R=[[E?'Healthcare-associated':'Legate de ingrijirile medicale','ha'],[ec?(E?'Community or unknown origin':'Din comunitate sau origine necunoscuta'):(E?'Community':'Din comunitate'),'co'],['un' in a?(E?'Undetermined':'Nedeterminate'):'','un'],[E?'Recurrences':'Recidive','rec'],[E?'Not hospitalised':'Nespitalizate','out']].filter(x=>a[x[1]]||b&&b[x[1]]);
  const mx=Math.max.apply(null,R.map(x=>Math.max(a[x[1]]||0,b?b[x[1]]||0:0)))*1.1||1,em=(v,d)=>'<em><i data-w="'+(v/mx*100).toFixed(1)+'" data-d="'+d.toFixed(2)+'"></i>'+v+'</em>';
  const vis='<div class="ys-wd">'+R.map((x,i)=>'<div class="ys-eq"><b>'+x[0]+'</b><span>'+(b?em(b[x[1]]||0,.2+i*.1):'')+em(a[x[1]]||0,.3+i*.1)+'</span></div>').join('')+'</div>'+_ysLg([b&&['ys-k-pv',String(M.y-1)+(M.S.per?(E?', the same months':', aceleasi luni'):'')],['ys-k-n',String(M.y)]]);
  return {k:'cdiff',nav:'C. difficile',kick:(E?'C. difficile register, ':'Registrul C. difficile, ')+M.y,t,body,vis};
}

// ── antibioticele pe sectii ──
function _ysAtbW(M,E){
  const W=M.sec.filter(s=>s.ddd!=null).sort((a,b)=>b.ddd-a.ddd);if(W.length<2)return null;
  const V=W.slice(0,10),mx=Math.max.apply(null,V.map(w=>Math.max(w.ddd,w.dddP||0)))*1.15,hp=V.some(w=>w.dddP!=null),d=M.by.ddd,P=[],y=M.y;
  const no=(CFG.sections||[]).filter(s=>!W.some(w=>w.id===s.id)&&M.atbY.some(r=>r.section===s.id&&M.aM.indexOf(+r.month)>=0));
  const t=(no.length?(E?'Highest antibiotic use of the wards with patient-days: ':'Dintre sectiile cu zile-pacient, cel mai mare consum de antibiotice: '):(E?'Highest antibiotic use: ':'Cel mai mare consum de antibiotice: '))+rSec(W[0].id)+', '+fnd(W[0].ddd,1)+(E?' DDD per 100 patient-days':' DDD la 100 de zile-pacient');
  if(d&&d.v!=null)P.push((E?'Whole hospital: ':'Tot spitalul: ')+fnd(d.v,1)+(E?' DDD per 100 patient-days.':' DDD la 100 de zile-pacient.'));
  const Q=buildConsumMatrix(M.atbY.filter(r=>M.aM.indexOf(+r.month)>=0),y,null,null,null,null).rows.filter(r=>r.totalDDD>0),sum=Q.reduce((a,r)=>a+r.totalDDD,0);
  if(Q.length>2)P.push((E?'Most used: ':'Cele mai folosite: ')+Q.slice(0,3).map(r=>esc(_atbLow(r.name))+' ('+_ysPct(r.totalDDD/sum*100)+')').join(', ')+'.');
  const up=W.filter(w=>w.dddP>0).map(w=>({w,x:(w.ddd-w.dddP)/w.dddP*100})).sort((a,b)=>b.x-a.x)[0];if(up&&up.x>=10)P.push(E?'The largest rise: '+esc(rSec(up.w.id))+', by '+fnd(up.x,0)+'%.':'Cea mai mare crestere: '+esc(rSec(up.w.id))+', cu '+fnd(up.x,0)+'%.');
  const em=(v,dd)=>'<em><i data-w="'+(v/mx*100).toFixed(1)+'" data-d="'+dd.toFixed(2)+'"></i>'+fnd(v,1)+'</em>';
  const nq=[no.length&&((E?'Without patient-days, so without a rate: ':'Fara zile-pacient, deci fara rata: ')+esc(no.slice(0,3).map(s=>rSec(s.id)).join(', '))+(no.length>3?(E?' and '+(no.length-3)+' more':' si inca '+(no.length-3)):'')+'.'),_ysPart(M,E,1)].filter(Boolean).join(' ');
  const vis='<div class="ys-wd">'+V.map((w,i)=>'<div class="ys-eq"><b>'+esc(rSec(w.id))+'</b><span>'+(w.dddP!=null?em(w.dddP,.2+i*.08):'')+em(w.ddd,.3+i*.08)+'</span></div>').join('')+'</div>'+
    _ysLg([hp&&['ys-k-pv',String(y-1)+(d&&d.per?(E?', the same months':', aceleasi luni'):'')],['ys-k-n',String(y)],W.length>10&&['',E?'and '+(W.length-10)+' more':'si inca '+(W.length-10)]])+(nq?_ysQ(nq):'');
  return {k:'atbsectii',nav:E?'Antibiotics by ward':'Antibioticele pe sectii',kick:(E?'Antibiotic use by ward, ':'Consumul de antibiotice pe sectii, ')+(d&&d.per?d.per+' ':'')+y,t,body:P.map(_ysP).join(''),vis};
}

// ── expunerile accidentale ale personalului: doar numere, fara sectie si fara cod ──
function _ysExpo(M,E){
  const A=M.aes,L=A.L,n=L.length;if(!n)return null;const P=[],f=A.f,cnt=(k,arr)=>arr.map(o=>({l:_aesL(o),v:o.v,n:L.filter(r=>r[k]===o.v).length,p:A.P?A.P.filter(r=>r[k]===o.v).length:null})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
  // o categorie cu o singura expunere ar arata o persoana: ramane fara nume; sub trei expuneri nu se arata nici momentul, nici categoria, nici abaterea
  const one=L2=>{const u=L2.filter(x=>x.n===1),k=L2.filter(x=>x.n>1);return !u.length||!k.length?k:k.concat([{l:u.length>1?(E?'Other categories, one each':'Alte categorii, cate una'):(E?'Another category':'Alta categorie'),n:u.length}])};
  const m=n<3?[]:cnt('moment',AES_MOMENT),c=n<3?[]:one(cnt('categorie',AES_CATEG)),ex=k=>E?k+(k===1?' accidental exposure':' accidental exposures'):roNum(k,'expuneri accidentale','expunere accidentala');
  const pi=f.percutanate,top=m.length>1&&m[0].n>1&&m[0].n>m[1].n?m[0]:null;
  const t=(E?(n===1?'One accidental exposure':ex(n)):(n===1?'O expunere accidentala':ex(n)))+(E?' of the staff':' a personalului'.replace(' a ',n===1?' a ':' ale '))+(pi?(E?', '+(pi===n?(n===1?'by a needle or a sharp':'all by a needle or a sharp'):pi+' by a needle or a sharp'):', '+(pi===n?(n===1?'prin intepare sau taiere':'toate prin intepare sau taiere'):pi+' prin intepare sau taiere')):'');
  if(A.P)P.push(E?'In the same period of last year: '+A.P.length+'.':'In aceeasi perioada a anului trecut: '+A.P.length+'.');
  if(top)P.push(E?'The most frequent moment: '+esc(_aesLc(top.l))+' ('+top.n+').':'Momentul cel mai frecvent: '+esc(_aesLc(top.l))+' ('+top.n+').');
  const cs=_aesConstatari(Object.assign({},f,{neprotejati:null,schemaNeterminata:null})).filter(x=>x.s).sort((a,b)=>(a.grav==='r'?0:1)-(b.grav==='r'?0:1));if(cs.length&&n>2)P.push((E?'To correct first: ':'De corectat intai: ')+cs.slice(0,2).map(x=>esc(x.s[0])+' ('+esc(String(x.s[1]).replace(/ %/,'%'))+')').join(', ')+'.');
  let body=P.map(_ysP).join('');if(f.rataMiiZile!=null)body+=_ysBig([[fnd(f.rataMiiZile,2),(E?'per 1000 patient-days':'la 1000 de zile-pacient')+(f.rata.months.length<12?', '+f.rata.label:'')]]);
  const no=f.rataMiiZile!=null&&f.rata.missing&&f.rata.missing.length?n-f.rata.n:0;if(no>0)body+=_ysQ(E?ex(no)+(no===1?' is':' are')+' in months without patient-days, not in the rate.':ex(no)+(no===1?' e':' sunt')+' in luni fara zile-pacient, deci nu intra in rata.');
  const mx=Math.max.apply(null,m.concat(c).map(x=>x.n).concat(1))*1.05,row=(x,i)=>'<div><span>'+esc(x.l)+'</span>'+_ysBar(x.n,mx,null,'',.2+i*.06)+'<b>'+x.n+'</b></div>',blk=(h,A2,o)=>A2.length?'<h3 class="ys-h3">'+h+'</h3><div class="ys-rw ys-ex">'+A2.slice(0,6).map((x,i)=>row(x,i+o)).join('')+'</div>':'';
  const vis=blk(E?'When it happened':'Cand s-a intamplat',m,0)+blk(E?'Who was exposed':'Cine a fost expus',c,6)+(n<3?_ysQ(E?'With fewer than three exposures, the moment and the staff category are not shown, so that nobody can be recognised.':'Sub trei expuneri, momentul si categoria de personal nu se arata, ca sa nu poata fi recunoscuta o persoana.'):'');
  return {k:'expuneri',nav:E?'Staff exposures':'Expunerile personalului',kick:(E?'Accidental exposures to blood and body fluids, ':'Expuneri accidentale la sange si produse biologice, ')+M.y,t,body,vis};
}

// ── auditurile pe tipuri ──
function _ysAud(M,E){
  const A=M.S.d.audits||[],by={},r=M.by.audits,P0=_audUpTo(M.audP,_audAvgMonth(A));A.forEach(a=>{(by[a.audit_type||'']=by[a.audit_type||'']||[]).push(a)});
  const L=Object.keys(by).map(k=>{const v=audPctList(by[k]),p=audPctList(P0.filter(a=>(a.audit_type||'')===k));return {k,n:v.length,v:_avg1(v),p:_avg1(p)}}).filter(x=>x.n).sort((a,b)=>a.v-b.v);if(L.length<2)return null;
  const w=L.filter(x=>x.v===L[0].v),tg=r&&r.tg&&r.tg.op==='gte'?r.tg.t:null,lo=tg==null?[]:L.filter(x=>x.v<tg),V=L.slice(0,9),nm=x=>_audCatName(x.k),nA=n=>E?n+(n===1?' audit':' audits'):roNum(n,'audituri','audit'),N=L.reduce((s,x)=>s+x.n,0),P=[];
  const t=L[0].v===L[L.length-1].v?(E?'All types of audit had the same compliance: ':'Toate tipurile de audit au aceeasi conformitate: ')+_ysPct(L[0].v):(E?'Lowest compliance: ':'Cea mai mica conformitate: ')+(w.length>2?(E?w.length+' types of audit':roNum(w.length,'tipuri de audit')):_ysJoin(w.map(nm),E))+', '+_ysPct(L[0].v);
  P.push(E?_ysCap(nA(N))+' of '+L.length+' types.':_ysCap(nA(N))+' de '+roNum(L.length,'tipuri')+'.');if(audNoPct(A))P.push(audNoPctNote(A,E));
  if(tg!=null)P.push(E?(lo.length?lo.length+(lo.length===1?' type is':' types are')+' below the average target of '+fn(tg)+'%.':'No type is below the average target of '+fn(tg)+'%.'):(lo.length?(lo.length===1?'Un tip e':roNum(lo.length,'tipuri')+' sunt')+' sub tinta mediei, de '+fn(tg)+'%.':'Niciun tip nu e sub tinta mediei, de '+fn(tg)+'%.'));
  const vis='<div class="ys-rw ys-pb">'+V.map((x,i)=>'<div><span>'+esc(nm(x))+'</span>'+_ysBar(x.v,100,tg,tg!=null&&x.v<tg?'ys-wn':'',.2+i*.07)+'<b>'+_ysPct(x.v)+'<small>'+nA(x.n)+(x.p!=null?(E?'; last year ':'; anul trecut ')+_ysPct(x.p):'')+'</small></b></div>').join('')+'</div>'+
    _ysLg([lo.length<V.length&&['ys-k-n',E?'average compliance':'conformitatea medie'],lo.length&&['ys-k-wn',E?'below the target':'sub tinta'],L.length>9&&['',E?'and '+(L.length-9)+' more':'si inca '+(L.length-9)]]);
  return {k:'audituri',nav:E?'Audits by type':'Auditurile pe tipuri',kick:(E?'IPC audits, ':'Audituri IPC, ')+(r&&r.per?r.per+' ':'')+M.y,t,body:P.map(_ysP).join(''),vis};
}

// ── fiecare sectie pe un rand, cu semnalele ei ──
function _ysAllW(M,E){
  const S=M.S,W=M.sec.filter(s=>s.omz!=null||s.ext!=null||s.cur.length);if(W.length<2)return null;
  const ref=bmVal('activity','occupancy_high'),lim=ref?+ref.value:null,sg=w=>[lim!=null&&w.occ!=null&&w.occ>lim,S.rate!=null&&w.rate!=null&&w.cur.length>=3&&w.rate>S.rate,_rpNcHi(w.mc.nc,w.mc.n)],
    un=w=>lim!=null&&w.occ==null||w.cur.length>=3&&w.rate==null||!w.mc.n,G=W.map(w=>({w,s:sg(w)})).map(x=>Object.assign(x,{n:x.s.filter(Boolean).length,u:un(x.w)})).sort((a,b)=>b.n-a.n||(b.w.rate||0)-(a.w.rate||0)||(b.w.omz||0)-(a.w.omz||0));
  const two=G.filter(x=>x.n>=2),one=G.filter(x=>x.n===1),nu=G.filter(x=>x.u).length,nm=x=>rSec(x.w.id);
  const t=two.length?(E?(two.length===1?'One ward has':two.length+' wards have')+' more than one warning sign':(two.length===1?'O sectie are':roNum(two.length,'sectii')+' au')+' mai mult de un semnal')+(two.length<=3?': '+_ysJoin(two.map(nm),E):'')
    :one.length?(E?'No ward has more than one warning sign':'Nicio sectie nu are mai mult de un semnal')+(nu?(E?' in the data entered':' in datele introduse'):''):!nu?(E?'No ward has a warning sign':'Nicio sectie nu are vreun semnal'):nu===G.length?(E?'The '+G.length+' wards, side by side':'Cele '+roNum(G.length,'sectii')+', una langa alta'):(E?'No warning sign in the data entered':'Niciun semnal in datele introduse');
  const sN=[lim!=null&&(E?'more than '+fn(lim)+'% occupied beds':'peste '+fn(lim)+'% din paturi ocupate'),S.rate!=null&&(E?'an infection rate above the hospital’s (from 3 cases)':'rata infectiilor peste cea a spitalului (de la 3 cazuri)'),E?'more than 15% non-compliant samples':'peste 15% probe neconforme'].filter(Boolean);
  const V=G.slice(0,G.length>YS_TB_MAX?YS_TB_MAX-1:YS_TB_MAX),Q=G.slice(V.length),hot=(b,h)=>b?['ys-hot',h]:h,d=M.by.ddd;
  const rows=V.map(x=>{const w=x.w,c=w.mc;return {h:nm(x),c:[hot(x.s[0],w.occ==null?nd():_ysPct(w.occ)),String(w.cur.length),hot(x.s[1],w.rate==null?nd():fnd(w.rate,2)),hot(x.s[2],c.n?_ysPct(c.nc/c.n*100)+'<small>'+c.nc+(E?' of ':' din ')+c.n+'</small>':nd()),w.ddd==null?nd():fnd(w.ddd,1),w.aud==null?nd():_ysPct(w.aud),['ys-tt',x.n?String(x.n):x.u?nd():'<span class="ys-z">0</span>']]}});
  const ncT=c=>c.n?_ysPct(c.nc/c.n*100)+'<small>'+c.nc+(E?' of ':' din ')+c.n+'</small>':nd(),sum=(h,cu,mi)=>rows.push({h,cls:'ys-sub',c:[nd(),String(cu.length),nd(),ncT(acFamCount('micro',mi)),nd(),nd(),'']});
  if(Q.length){const id=Q.map(x=>x.w.id);sum(E?Q.length+' other wards':'Alte '+roNum(Q.length,'sectii'),S.cur.filter(r=>id.indexOf(r.section)>=0),M.fam.micro.filter(r=>id.indexOf(r.section)>=0))}
  const kn=G.map(x=>x.w.id),lc=S.cur.filter(r=>kn.indexOf(r.section)<0),lm=M.fam.micro.filter(r=>kn.indexOf(r.section)<0);if(lc.length||lm.length)sum(E?'Elsewhere, or no ward in Settings':'In alta parte sau fara sectie in Configurare',lc,lm);
  const o1=L=>L.some(m=>m>=1&&S.ms.indexOf(m)<0),nt=[_ysAttr(M,E)];if(S.per&&(o1(M.fam.micro.map(r=>_maMonth(r)||0))||o1((S.d.audits||[]).map(_audMonth))))nt.push((E?'Beds and infections: ':'Paturile si infectiile: ')+S.per+(E?'. Samples and audits: the whole year so far.':'. Probele si auditurile: tot anul de pana acum.'));
  if(d&&d.v!=null&&d.per&&d.per!==S.per)nt.push((E?'Antibiotics: ':'Antibioticele: ')+d.per+'.');
  nt.push(_ysPart(M,E,1),_ysNoTot(M,E));if(nu)nt.push(E?'Where data are missing, a ward can have more signs than shown; “—” means it cannot be said that there is none.':'Unde lipsesc date, o sectie poate avea mai multe semnale decat se vad; „—” = nu se poate spune ca nu e niciunul.');
  const c=acFamCount('micro',M.fam.micro),bd=M.occ.reduce((a,o)=>a+(o.bd||0),0),oz=M.occ.reduce((a,o)=>a+(o.oz||0),0),aud=_avg1(audPctList(S.d.audits||[]));
  const foot={h:E?'Whole hospital':'Tot spitalul',c:[bd>0?_ysPct(oz/bd*100):nd(),String(S.cur.length),S.rate==null?nd():fnd(S.rate,2),c.n?_ysPct(c.nc/c.n*100)+'<small>'+c.nc+(E?' of ':' din ')+c.n+'</small>':nd(),d&&d.v!=null?fnd(d.v,1):nd(),aud==null?nd():_ysPct(aud),'']};
  const vis=_ysTb({cols:[E?'Ward':'Sectia',E?'Occupied beds':'Paturi ocupate',E?'Infections':'Infectii',(E?'Infections':'Infectii')+'<small>'+(E?'per 1000 patient-days':'la 1000 de zile-pacient')+'</small>',(E?'Non-compliant samples':'Probe neconforme')+'<small>'+(E?'microbiological':'microbiologice')+'</small>',(E?'Antibiotics':'Antibiotice')+'<small>'+(E?'DDD per 100 patient-days':'DDD la 100 de zile-pacient')+'</small>',(E?'Audits':'Audituri')+'<small>'+(E?'average compliance':'conformitate medie')+'</small>',E?'Signs':'Semnale'],rows,foot})+
    (nt.filter(Boolean).length?_ysQ(nt.filter(Boolean).join(' ')):'');
  return {k:'toate',w:1,nav:E?'Every ward on one line':'Fiecare sectie pe un rand',kick:(E?'The wards side by side, ':'Sectiile, una langa alta, ')+(S.per?S.per+' ':'')+M.y,t,body:_ysP((E?'A sign means: ':'Un semnal inseamna: ')+_ysJoin(sN,E).replace(/ (si|and) (?=[^,]*$)/,E?' or ':' sau ')+'.'),vis};
}

// ── legaturile: aceleasi luni, una sub alta ──
function _ysLinks(M,E){
  const S=M.S,h=S.ha.months||[],y=M.y,mon=r=>_maMonth(r)||0;if(S.rate==null||S.cur.length<3)return null;
  const Zm=_sitMonths(m=>S.ms.indexOf(m)>=0&&+((h[m-1]||{}).omzile)>0?+h[m-1].omzile:null),rt=M.by.rate.ser,A=(rt||[]).map((v,i)=>Zm[i]==null?null:v);if(A.filter(v=>v!=null).length<3)return null;
  const oc=M.occM||[],dd=(M.by.ddd&&M.by.ddd.ser)||[],inA=m=>A[m-1]!=null,mic=M.fam.micro.filter(r=>inA(mon(r))),ncS=_sitMonths(m=>{const L=mic.filter(r=>mon(r)===m);if(!L.length)return null;const c=acFamCount('micro',L);return c.n?c.nc/c.n*100:null});
  const ord=A.map((v,i)=>[i,v==null?-1:v]).sort((a,b)=>b[1]-a[1]);if(!(ord[0][1]>0)||fnd(ord[0][1],2)===fnd(ord[1][1],2))return null;const k=ord[0][0],mn=_ysMon(k,E),P=[];
  // media unei serii se scrie doar cand are exact lunile ratei infectiilor
  const same=q=>A.every((v,i)=>(v==null)===(q[i]==null)),cl=q=>A.map((v,i)=>v==null||q[i]==null?null:q[i]);
  const c=acFamCount('micro',mic),bd=M.occ.reduce((a,o)=>a+(o.bd||0),0),oz=M.occ.reduce((a,o)=>a+(o.oz||0),0);
  const R=[{l:E?'Infections per 1000 patient-days':'Infectii la 1000 de zile-pacient',s:A,f:v=>fnd(v,2),a:S.rate},{l:E?'Occupied beds, %':'Paturi ocupate, %',s:cl(oc),f:v=>fnd(v,0),a:bd>0&&same(oc)?oz/bd*100:null,u:'%',ro:'paturile ocupate',en:'occupied beds'},
    {l:E?'Antibiotics, DDD per 100 patient-days':'Antibiotice, DDD la 100 de zile-pacient',s:cl(dd),f:v=>fnd(v,0),a:M.by.ddd&&same(dd)?M.by.ddd.v:null,u:'',ro:'consumul de antibiotice',en:'antibiotic use'},{l:E?'Non-compliant microbiological samples, %':'Probe microbiologice neconforme, %',s:ncS,f:v=>fnd(v,0),a:c.n?c.nc/c.n*100:null,u:'%',ro:'probele neconforme',en:'non-compliant samples'}].filter(r=>r.s.filter(v=>v!=null).length>=3);
  if(R.length<2)return null;
  const t=E?'The month with the highest infection rate: '+mn:'Luna cu cea mai mare rata a infectiilor: '+mn;
  const Q=R.slice(1).filter(r=>r.s[k]!=null&&r.a!=null),dir=r=>Math.abs(r.s[k]-r.a)<=.05*r.a||r.f(r.s[k])===r.f(r.a)?0:r.s[k]>r.a?1:-1,lst=d=>Q.filter(r=>dir(r)===d).map(r=>(E?r.en:r.ro)+' ('+r.f(r.s[k])+r.u+(E?' against ':' fata de ')+r.f(r.a)+r.u+')');
  const up=lst(1),dn=lst(-1),eq=lst(0);
  if(up.length)P.push((E?'In '+mn+', above the average: ':'In '+mn+', peste medie: ')+_ysJoin(up,E)+'.');
  if(dn.length)P.push((E?(up.length?'Below the average: ':'In '+mn+', below the average: '):(up.length?'Sub medie: ':'In '+mn+', sub medie: '))+_ysJoin(dn,E)+'.');
  if(eq.length)P.push((E?'Close to the average: ':'Aproape de medie: ')+_ysJoin(eq,E)+'.');
  const o=sitOutbreakOf(S.outb,S.ia.filter(r=>+r.month===k+1)),nk=S.ia.filter(r=>+r.month===k+1).length;if(o&&o.n>1)P.push(E?o.n+' of the '+_ysCs(nk,E)+' in '+mn+' come from the outbreak '+esc(_ysFocName(o.f,E))+'.':o.n+' din '+_ysCs(nk,E)+' din '+mn+' vin din focarul '+esc(_ysFocName(o.f,E))+'.');
  const vis='<div class="ys-lk">'+R.map(r=>'<h3>'+r.l+(r.a!=null?'<small>'+(E?'average: ':'media: ')+r.f(r.a)+'</small>':'')+'</h3>'+_ysCols(Array.from({length:12},(_,i)=>r.s[i]==null?null:r.s[i]),null,r.f,r.l,k)).join('')+'</div>'+_ysAxis();
  return {k:'legaturi',nav:E?'The months side by side':'Lunile, una sub alta',kick:(E?'What else happened in those months, ':'Ce s-a mai intamplat in aceleasi luni, ')+y,t,body:P.map(_ysP).join('')+_ysQ(E?'Two things rising in the same month show where to look; they do not prove that one caused the other.':'Doua lucruri care cresc in aceeasi luna arata unde merita cautat; nu dovedesc ca unul l-a provocat pe celalalt.'),vis};
}

// ── toti indicatorii anului ──
function _ysInd(M,E){
  const L=Object.keys(M.by).map(k=>M.by[k]).filter(r=>r.v!=null);if(L.length<3)return null;
  const T=L.filter(r=>r.tr),ok=T.filter(r=>r.tr.cls==='ok').length,wn=T.filter(r=>r.tr.cls==='wn').length,f=(r,v)=>v==null?nd():fnd(v,r.dec)+(r.u||''),ind=n=>E?n+(n===1?' indicator':' indicators'):roNum(n,'indicatori','indicator');
  const t=!T.length?(E?'The '+L.length+' indicators of the year':'Cei '+roNum(L.length,'indicatori')+' ai anului'):!ok&&!wn?(E?'The indicators are about the same as last year':'Indicatorii sunt aproape ca anul trecut')
    :E?'Compared with last year: '+[ok&&ok+' better',wn&&wn+' worse'].filter(Boolean).join(', '):'Fata de anul trecut: '+[ok&&(ok===1?'un indicator mai bun':ind(ok)+' mai buni'),wn&&(ok?wn+(wn===1?' mai slab':' mai slabi'):wn===1?'un indicator mai slab':ind(wn)+' mai slabi')].filter(Boolean).join(', ');
  const hp=L.some(r=>r.p!=null&&r.k!=='beds'),tg=L.filter(r=>r.tg),met=tg.filter(r=>r.tg.st==='conform').length;
  const rows=L.map(r=>{const D=Math.pow(10,r.dec),x=r.p!=null&&!r.nocmp?(Math.round(r.v*D)-Math.round(r.p*D))/D:null,g=r.tg;
    return {h:r.l,s:[r.x,r.per&&r.per!==M.S.per?r.per:''].filter(Boolean).join(' · '),c:(hp?[f(r,r.p)]:[]).concat([['ys-tt',f(r,r.v)]],hp?[x==null?'':x===0?'=':'<span class="'+(r.tr&&r.tr.cls==='ok'?'ys-tok':r.tr&&r.tr.cls==='wn'?'ys-twn':'')+'">'+(x>0?'↑ ':'↓ ')+fnd(Math.abs(x),r.mode==='pp'?1:r.dec)+(r.mode==='pp'?(E?' pp':' p.p.'):'')+'</span>']:[],[g?esc(g.txt)+' <span class="'+(g.st==='conform'?'ys-tok':g.st==='neconform'?'ys-tal':'ys-twn')+'">'+(g.st==='conform'?'✓':g.st==='neconform'?'!!':'!')+'</span>':''])}});
  const vis=_ysTb({cls:'ys-ti',cols:[E?'Indicator':'Indicatorul'].concat(hp?[String(M.y-1)]:[],[String(M.y)],hp?[E?'Change':'Schimbare']:[],[E?'Target':'Tinta']),rows})+_ysQ(E?(hp?'Last year is counted over the same months. “pp” = percentage points, the difference between two percentages. Better or worse: a change of at least 10% or 2 pp. ':'')+'Target: ✓ met, ! close, !! not met.'+(L.some(r=>r.p!=null&&r.nocmp)?' Without a change written: the two years cannot be compared directly.':''):(hp?'Anul trecut e numarat pe aceleasi luni. „p.p.” = puncte procentuale, diferenta dintre doua procente. Mai bun sau mai slab: o schimbare de cel putin 10% sau 2 p.p. ':'')+'Tinta: ✓ atinsa, ! aproape, !! neatinsa.'+(L.some(r=>r.p!=null&&r.nocmp)?' Fara schimbare scrisa: cei doi ani nu se pot compara direct.':''));
  return {k:'indicatori',w:1,nav:E?'All indicators':'Toti indicatorii',kick:(E?'The indicators of the year, ':'Indicatorii anului, ')+(M.S.per?M.S.per+' ':'')+M.y,t,body:tg.length?_ysP(E?met+' of the '+tg.length+' targets '+(met===1?'is':'are')+' met.':met+' din cele '+roNum(tg.length,'tinte')+(met===1?' e atinsa.':' sunt atinse.')):'',vis};
}
