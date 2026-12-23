// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// 1.2+ (Play pe IAAM, Autocontrol si XDR, 23.12.2026, hotararea userului: „varianta B”) - desenele care se deruleaza in timp. Mecanismul (butonul,
// bara de timp, oprirea) e playMount din play.js, acelasi ca la focar; aici sunt doar datele si desenul:
//   iaamPlay  cazurile IAAM pe sectii de-a lungul anului (data confirmarii), cu coloanele lunilor deasupra;
//   acPlay    probele neconforme pe sectii; un arc leaga locurile in care neconformitatea revine (_acRecurKeys: aceeasi sectie si acelasi tip de
//             proba, in doua trimestre sau mai multe);
//   xdrPlay   alertele din registru cu acelasi germen, la pacienti internati in acelasi timp: spitalizarea, proba, rezultatul.
// Fiecare intoarce null cand datele nu au ce derula (sub plMin cazuri, nicio suprapunere), altfel {title, sub(z), key, note, draw(z), from, to, step, ms, L}:
// z = ziua (numar intreg de la 1 ianuarie, plDay), draw = continutul unui <svg>. Desenul de la ultimul pas e intreg, deci pagina spune totul si fara Play.
// Culorile sunt rolurile din styles.css (.plc-*); nicio culoare si niciun stil pe element.
// ═════════════════════════════════════════════════════════════
const PLC_W=1060,plMin=4,plcRows=14;
// ziua d fata de 1 ianuarie y (0 = 1 ianuarie); null pe o data necitibila. Zile intregi, deci fara efectul schimbarii orei.
function plDay(d,y){var x=d instanceof Date?d:parseDate(d);return x?Math.round((Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())-Date.UTC(y,0,1))/864e5):null}
function plDate(z,y){return new Date(y,0,1+Math.floor(z))}
function plLabel(z,y,isEN){return plDate(z,y).toLocaleDateString(isEN?'en-GB':'ro-RO',{day:'numeric',month:'long'})}
function plShort(z,y,isEN){return plDate(z,y).toLocaleDateString(isEN?'en-GB':'ro-RO',{day:'numeric',month:'short'}).replace('.','')}
function _plcN(x){return String(Math.round(x*10)/10)}
function _plcT(x,y,s,c,a){return '<text x="'+_plcN(x)+'" y="'+_plcN(y)+'"'+(c?' class="'+c+'"':'')+(a?' text-anchor="'+a+'"':'')+'>'+esc(s)+'</text>'}
function _plcL(x1,y1,x2,y2,c){return '<line x1="'+_plcN(x1)+'" y1="'+_plcN(y1)+'" x2="'+_plcN(x2)+'" y2="'+_plcN(y2)+'" class="'+c+'"/>'}
function _plcDot(x,y,r,c,t){return '<circle cx="'+_plcN(x)+'" cy="'+_plcN(y)+'" r="'+_plcN(r)+'" class="'+c+'">'+(t?'<title>'+esc(t)+'</title>':'')+'</circle>'}
function _plcName(s,n){return s.length>n?s.slice(0,n-1)+'…':s}
// un punct nou e mai mare in primele zile dupa ce apare
function _plcR(r,age,days){return age<days?r+(days-age)/days*5:r}
// axa lunilor m1..m2: x(z) si marginile
function _plcAxis(y,m1,m2){
  var z0=plDay(new Date(y,m1-1,1),y),z1=plDay(new Date(y,m2,1),y),X0=196,X1=PLC_W-64;
  return {z0:z0,z1:z1,X0:X0,X1:X1,x:function(z){return X0+(X1-X0)*(z-z0)/(z1-z0)},ms:Array.from({length:m2-m1+1},function(_,i){return {m:m1+i,a:plDay(new Date(y,m1-1+i,1),y),b:plDay(new Date(y,m1+i,1),y)}})};
}
function _plcMonths(A,top,bot){return A.ms.map(function(q){return _plcL(A.x(q.a),top,A.x(q.a),bot,'plc-g')+_plcT((A.x(q.a)+A.x(q.b))/2,bot+20,periodLabel(q.m,q.m),'plc-m','middle')}).join('')}
// primele plcRows sectii dupa numarul de inregistrari; cate raman in afara se spun in nota
function _plcSecs(L){var g=stTop(L,function(r){return r.s}).map(function(a){return a[0]});return {ids:g.slice(0,plcRows),rest:g.length-Math.min(g.length,plcRows)}}

// ── IAAM ── cases = cazurile care intra in rata (iaamRateCases); mEnd = ultima luna cu date
function iaamPlay(cases,y,mEnd,isEN){
  var E=isEN,z9=plDay(new Date(y,mEnd,1),y),out=0,L=[];
  (cases||[]).forEach(function(r){var z=plDay(r.date_confirmed,y);if(z==null||z<0||z>=z9){out++;return}L.push({s:r.section||'',z:z,t:rSec(r.section)+', '+fmtDate(r.date_confirmed)+' · '+rInf(r.iaam_category||r.infection_type)})});
  if(L.length<plMin)return null;
  L.sort(function(a,b){return a.z-b.z});
  var A=_plcAxis(y,1,mEnd),S=_plcSecs(L),n=L.length,rh=34,top=126,bot=top+S.ids.length*rh,H=bot+30;
  var pm=A.ms.map(function(q){return L.filter(function(r){return r.z>=q.a&&r.z<q.b}).length}),mx=Math.max.apply(null,pm);
  // constatarea: cele trei luni la rand cu cele mai multe cazuri, cand au cel putin 40 % din ele; altfel sectiile
  var bi=0,bs=-1;for(var i=0;i+3<=pm.length;i++){var q=pm[i]+pm[i+1]+pm[i+2];if(q>bs){bs=q;bi=i}}
  var cz=function(k){return E?k+' '+enPl(k,'case','cases'):roNum(k,'cazuri','caz')},per=periodLabel(1,mEnd)+' '+y,topS=stTop(L,function(r){return r.s});
  var title=pm.length>3&&bs/n>=.4?(E?bs+' of the '+n+' HAI cases were in '+periodLabel(bi+1,bi+3)+' '+y:bs+' din cele '+roNum(n,'cazuri','caz')+' IAAM au fost in '+periodLabel(bi+1,bi+3)+' '+y)
    :(E?'HAI cases in '+per+': most in '+esc(rSec(topS[0][0]))+' ('+topS[0][1]+' of '+n+')':'Cazurile IAAM in '+per+': cele mai multe pe '+esc(rSec(topS[0][0]))+' ('+topS[0][1]+' din '+n+')');
  // cazurile din aceeasi sectie si aceeasi zi (sau foarte apropiate) se aseaza unul peste altul
  var seen={};L.forEach(function(r){var k=r.s+'|'+Math.round(A.x(r.z)/10);seen[k]=(seen[k]||0)+1;r.k=seen[k]-1});
  return {title:title,from:0,to:z9-1,step:1,ms:35,H:H,label:function(z){return plLabel(z,y,E)},
    note:(out?(E?cz(out)+' without a confirmation date in the period '+enPl(out,'is','are')+' not drawn. ':cz(out)+' fara data confirmarii in perioada nu '+(out===1?'apare':'apar')+' in desen. '):'')+(S.rest?(E?S.rest+' more '+enPl(S.rest,'ward','wards')+' not shown.':'Inca '+roNum(S.rest,'sectii','sectie')+' in afara desenului.'):''),
    sub:function(z){
      var v=L.filter(function(r){return r.z<=z}),end=z>=z9-1;
      var h='<b>'+(end?per:plLabel(z,y,E))+'</b> · '+stW(v.length?'al':'b',cz(v.length));
      if(end)return h+(topS.length>1?(E?', most in ':', cele mai multe pe ')+esc(rSec(topS[0][0]))+' ('+topS[0][1]+(E?') and ':') si ')+esc(rSec(topS[1][0]))+' ('+topS[1][1]+')':'');
      var l=stTop(v.filter(function(r){return z-r.z<30}),function(r){return r.s})[0];
      return h+(l&&l[1]>1?(E?', in the last 30 days mostly in ':', in ultimele 30 de zile mai ales pe ')+esc(rSec(l[0]))+' ('+l[1]+')':'');
    },
    draw:function(z){
      var end=z>=z9-1,h=_plcT(A.X0-14,92,E?'Cases per month':'Cazuri pe luna','plc-m','end')+_plcMonths(A,top-8,bot);
      A.ms.forEach(function(q){var k=L.filter(function(r){return r.z>=q.a&&r.z<q.b&&r.z<=z}).length;if(!k)return;var w=A.x(q.b)-A.x(q.a)-10,ht=k/mx*66;
        h+='<rect x="'+_plcN(A.x(q.a)+5)+'" y="'+_plcN(98-ht)+'" width="'+_plcN(w)+'" height="'+_plcN(ht)+'" rx="2" class="plc-col"/>'+_plcT(A.x(q.a)+5+w/2,98-ht-6,String(k),'plc-b','middle')});
      h+=_plcL(A.X0,98.5,A.X1,98.5,'plc-ax');
      S.ids.forEach(function(s,i){var yy=top+i*rh+14,v=L.filter(function(r){return r.s===s&&r.z<=z}),nm=rSec(s)||(E?'(no ward)':'(fara sectie)');
        h+=_plcT(A.X0-14,yy+5,_plcName(nm,24),v.length?'plc-b':'plc-m','end')+_plcL(A.X0,yy,A.X1,yy,'plc-g');
        v.forEach(function(r){var age=z-r.z;h+=_plcDot(A.x(r.z),yy+4-Math.min(r.k,3)*7,end?6:_plcR(6,age,7),'plc-al'+(!end&&age>45?' plc-old':''),r.t)});
        h+=_plcT(PLC_W-26,yy+5,String(v.length),v.length?'plc-b':'plc-m','end')});
      return h+(end?'':_plcL(A.x(z),30,A.x(z),bot,'plc-now'));
    }};
}

// ── Autocontrol ── data = probele perioadei alese (paginii); se deseneaza cele neconforme, iar revenirile sunt cele din poveste (_acRecurKeys)
function acPlay(data,y,isEN){
  var E=isEN,bad=(data||[]).filter(function(r){return r.result!=='conform'}),ms=(data||[]).map(function(r){return +r.month}).filter(function(m){return m>=1&&m<=12});
  if(bad.length<2||!ms.length)return null;
  var m1=Math.min.apply(null,ms),m2=Math.max.apply(null,ms),A=_plcAxis(y,m1,m2),out=0,L=[];
  bad.forEach(function(r){var z=plDay(r.date,y);if(z==null||z<A.z0||z>=A.z1){out++;return}
    L.push({s:r.section||'',p:r.probe_type,k:r.section+'|'+r.probe_type,q:r.quarter||Math.ceil(r.month/3),z:z,t:rProbe(r.probe_type)+', '+fmtDate(r.date)+(r.organism?' · '+r.organism:'')})});
  if(L.length<2)return null;
  L.sort(function(a,b){return a.z-b.z});
  var rk=_acRecurKeys(bad,function(r){return r.section+'|'+r.probe_type},function(){return true},function(r){return r.quarter||Math.ceil(r.month/3)});
  // un lant = probele neconforme din acelasi loc, in ordinea datei; ret = de cand a revenit (prima proba din alt trimestru)
  var C=[];rk.forEach(function(k){var c=L.filter(function(r){return r.k===k});if(c.length<2)return;var f=c.find(function(r){return r.q!==c[0].q});if(f)C.push({k:k,s:c[0].s,p:c[0].p,L:c,ret:f.z})});
  C.sort(function(a,b){return a.ret-b.ret});
  // sectiile cu reveniri primele, apoi dupa numar
  var S=_plcSecs(L),cs={};C.forEach(function(c){(cs[c.s]=cs[c.s]||[]).push(c)});
  S.ids.sort(function(a,b){return (cs[b]||[]).length-(cs[a]||[]).length});
  var Y={},yy=30;S.ids.forEach(function(s){var k=(cs[s]||[]).length;yy+=k?26:16;Y[s]=yy;yy+=k>1?30:16});
  var bot=yy,H=bot+30,n=L.length,nr=C.length,nc=function(k){return E?k+' '+enPl(k,'non-compliant sample','non-compliant samples'):roNum(k,'probe neconforme','proba neconforma')};
  var seen={};L.forEach(function(r){var k=r.s+'|'+r.z;seen[k]=(seen[k]||0)+1;r.j=seen[k]-1});
  var pl=function(k){return E?k+' '+enPl(k,'place','places'):roNum(k,'locuri','loc')};
  return {title:nr?(E?nc(n)+', and in '+pl(nr)+' the non-compliance came back':nc(n)+', iar in '+pl(nr)+' neconformitatea revine'):(E?nc(n)+', none repeated in the same place':nc(n)+', niciuna repetata in acelasi loc'),
    from:A.z0,to:A.z1-1,step:1,ms:Math.max(35,Math.round(9000/(A.z1-A.z0))),H:H,label:function(z){return plLabel(z,y,E)},
    note:(E?'Place = the same ward and the same sample type; “came back” = in another quarter.':'Loc = aceeasi sectie si acelasi tip de proba; „revine” = in alt trimestru.')+(out?' '+(E?nc(out)+' without a date in the period not drawn.':nc(out)+' fara data in perioada, in afara desenului.'):'')+(S.rest?' '+(E?S.rest+' more '+enPl(S.rest,'ward','wards')+' not shown.':'Inca '+roNum(S.rest,'sectii','sectie')+' in afara desenului.'):''),
    sub:function(z){var v=L.filter(function(r){return r.z<=z}).length,b=C.filter(function(c){return c.ret<=z}).length,end=z>=A.z1-1;
      return '<b>'+(end?periodLabel(m1,m2)+' '+y:plLabel(z,y,E))+'</b> · '+stW(v?'al':'b',nc(v))+(b?(E?', back in '+pl(b):', a revenit in '+pl(b)):v?(E?', none repeated so far':', niciuna repetata pana acum'):'')},
    draw:function(z){
      var end=z>=A.z1-1,h=_plcMonths(A,8,bot),lit={};
      C.forEach(function(c){if(c.ret<=z)lit[c.k]=1});
      S.ids.forEach(function(s){var y0=Y[s],v=L.filter(function(r){return r.s===s&&r.z<=z}),nm=rSec(s)||(E?'(no ward)':'(fara sectie)');
        h+=_plcT(A.X0-14,y0+5,_plcName(nm,24),v.length?'plc-b':'plc-m','end')+_plcL(A.X0,y0,A.X1,y0,'plc-g');
        (cs[s]||[]).forEach(function(c,ci){var dn=ci>0,last=null;
          for(var j=1;j<c.L.length;j++){var p=c.L[j-1],r=c.L[j];if(r.z>z)break;last=r;if(r.z===p.z)continue;var a=A.x(p.z),b=A.x(r.z);h+='<path d="M'+_plcN(a)+' '+y0+'Q'+_plcN((a+b)/2)+' '+(y0+(dn?26:-26))+' '+_plcN(b)+' '+y0+'" class="plc-arc"><title>'+esc(rProbe(c.p))+'</title></path>'}
          // eticheta sta langa ultima proba, doar la primele doua locuri ale sectiei (al treilea ar cadea peste ele; il spune title-ul arcului)
          if(last&&c.ret<=z&&ci<2){var lx=A.x(last.z),r2=lx>A.X1-200;h+=_plcT(lx+(r2?-12:12),y0+(dn?21:-9),(E?'back: ':'revine: ')+_plcName(rProbe(c.p),28),'plc-s plc-alt',r2?'end':'')}});
        v.forEach(function(r){h+=_plcDot(A.x(r.z),y0-Math.min(r.j,2)*10,end?6.5:_plcR(6.5,z-r.z,7),lit[r.k]?'plc-al':'plc-al plc-old',r.t)});
        h+=_plcT(PLC_W-26,y0+5,String(v.length),v.length?'plc-b':'plc-m','end')});
      return h+(end?'':_plcL(A.x(z),8,A.x(z),bot,'plc-now'));
    }};
}

// ── XDR ── grupurile de alerte din registru: acelasi germen, cu spitalizari care se suprapun (fara data externarii: pana azi, dar nu
// dupa sfarsitul anului). Fiecare grup: {org, cls ('' cand clasele difera), P: [{i, s, a, e (null = inca internat), p, v}], days = zilele cu cel putin doi pacienti deodata}.
function xdrPlayGroups(alerts,y){
  var tz=Math.min(plDay(todayStart(),y),plDay(new Date(y,11,31),y)),by={},G=[];
  (alerts||[]).forEach(function(r){var a=plDay(r.date_admission,y),p=plDay(r.date_sample||r.date_received,y),e=r.date_discharge?plDay(r.date_discharge,y):null;if(a==null||p==null||(e!=null&&e<a))return;
    var k=String(r.organism||'').trim().toLowerCase();(by[k]=by[k]||[]).push({i:r.initials||'?',s:r.section||'',a:a,e:e,x:e==null?Math.max(tz,p):e,p:p,v:r.date_valid?plDay(r.date_valid,y):null,org:r.organism||'',cls:r.clasa||''})});
  Object.keys(by).forEach(function(k){
    var L=by[k].sort(function(a,b){return a.a-b.a}),cur=null,mx=0;
    L.forEach(function(r){if(cur&&r.a<=mx){cur.P.push(r);mx=Math.max(mx,r.x)}else{cur={org:r.org,P:[r]};mx=r.x;G.push(cur)}});
  });
  G=G.filter(function(g){return g.P.length>1});
  G.forEach(function(g){g.cls=g.P.every(function(r){return r.cls===g.P[0].cls})?g.P[0].cls:'';g.bands=_plcBands(g.P);g.days=g.bands.reduce(function(a,b){return a+b[1]-b[0]},0);g.last=Math.max.apply(null,g.P.map(function(r){return r.p}))});
  return G.filter(function(g){return g.days>0}).sort(function(a,b){return b.last-a.last});
}
// intervalele in care sunt internati cel putin doi pacienti ai grupului
function _plcBands(P){
  var ev=[],n=0,st=0,B=[];P.forEach(function(r){ev.push([r.a,1]);ev.push([r.x,-1])});
  ev.sort(function(a,b){return a[0]-b[0]||a[1]-b[1]}).forEach(function(e){var o=n;n+=e[1];if(o<2&&n>=2)st=e[0];if(o>=2&&n<2&&e[0]>st)B.push([st,e[0]])});return B;
}
function xdrPlay(g,y,isEN){
  if(!g)return null;
  var E=isEN,P=g.P.slice().sort(function(a,b){return a.s===b.s?a.a-b.a:rSec(a.s).localeCompare(rSec(b.s))}),secs=P.map(function(r){return r.s}).filter(function(s,i,a){return a.indexOf(s)===i});
  var tz=Math.min(plDay(todayStart(),y),plDay(new Date(y,11,31),y));
  // fereastra: de la prima internare la ultima externare sau ultimul rezultat, plus cateva zile; un pacient inca internat nu o lungeste pana azi
  var z0=Math.min.apply(null,P.map(function(r){return r.a}))-1,zx=Math.max.apply(null,P.map(function(r){return Math.max(r.e==null?0:r.e,r.p,r.v||0)})),z1=Math.max(Math.min(zx+4,Math.max(tz,zx)),z0+7);
  var X0=196,X1=PLC_W-26,x=function(z){return X0+(X1-X0)*(Math.min(z,z1)-z0)/(z1-z0)},rh=40,top=30,Y=[],yy=top;
  P.forEach(function(r,i){if(i&&P[i-1].s!==r.s)yy+=12;Y.push(yy);yy+=rh});var bot=yy,H=bot+52,days=z1-z0,tk=[1,2,3,4,7,14,28].find(function(k){return days/k<=10})||56;
  var pat=function(k){return E?k+' '+enPl(k,'patient','patients'):roNum(k,'pacienti','pacient')},cl=g.cls?xdrClassLabel(g.cls):'',dz=function(k){return E?k+' '+enPl(k,'day','days'):roNum(k,'zile','zi')};
  var over=function(z){return g.bands.reduce(function(a,b){return a+Math.max(0,Math.min(z,b[1])-b[0])},0)};
  return {title:esc(g.org+(cl&&g.cls!=='CAURIS'?' '+cl:''))+(secs.length===1?(E?' in ':' pe ')+esc(rSec(secs[0])||'—'):'')+': '+pat(P.length)+(secs.length>1?(E?' in '+secs.length+' wards':' pe '+roNum(secs.length,'sectii','sectie')):'')+(E?', in hospital at the same time':', internati in acelasi timp'),
    from:z0+1,to:z1,step:.25,ms:Math.max(35,Math.round(9000/(4*days))),H:H,label:function(z){return plLabel(z,y,E)},
    key:[{c:'dot',l:E?'sample taken':'proba recoltata'},{c:'dia',l:E?'result validated':'rezultat validat'},{c:'band',l:E?'at least two in hospital':'cel putin doi internati'}],
    note:E?'From the alert register: the same organism, with overlapping stays. Overlap does not prove transmission; it shows where to look.':'Din registrul de alerte: acelasi germen, cu spitalizari suprapuse. Suprapunerea nu dovedeste transmiterea, arata unde se cauta.',
    sub:function(z){var n=P.filter(function(r){return (r.v==null?r.p:r.v)<=z}).length,o=Math.floor(over(z));
      return '<b>'+plLabel(z,y,E)+'</b> · '+stW(n?'al':'b',E?n+' '+enPl(n,'alert','alerts'):roNum(n,'alerte','alerta'))+(o?', '+dz(o)+(E?' in hospital at the same time':' internati in acelasi timp'):'')},
    draw:function(z){
      var end=z>=z1,h='';
      for(var d=Math.ceil(z0);d<=z1;d+=days>70?tk:1)h+=_plcL(x(d),top-12,x(d),bot+4,'plc-g');
      for(var t=z0+1;t<=z1;t+=tk)h+=_plcT(x(t),bot+24,plShort(t,y,E),'plc-m','middle');
      g.bands.forEach(function(b){if(z<=b[0])return;h+='<rect x="'+_plcN(x(b[0]))+'" y="'+(top-8)+'" width="'+_plcN(x(Math.min(z,b[1]))-x(b[0]))+'" height="'+_plcN(bot-top+8)+'" class="plc-band"/>'});
      P.forEach(function(r,i){var y0=Y[i];if(!i||P[i-1].s!==r.s)h+=_plcT(14,y0+16,_plcName(rSec(r.s)||'—',18),'plc-b');if(z<r.a)return;
        var e=Math.min(z,r.x),pe=Math.min(e,r.p),bar=function(a,b,c){return b>a?'<rect x="'+_plcN(x(a))+'" y="'+y0+'" width="'+_plcN(x(b)-x(a))+'" height="22" rx="4" class="'+c+'"/>':''};
        h+=_plcT(X0-14,y0+16,r.i,'','end')+bar(r.a,pe,'plc-stay')+(e>r.p?bar(r.p,e,'plc-stay2'):'');
        if(z>=r.p)h+=_plcDot(x(r.p),y0+11,end?6.5:_plcR(6.5,z-r.p,2),'plc-al',(E?'Sample taken ':'Proba recoltata ')+plLabel(r.p,y,E));
        if(r.v!=null&&z>=r.v)h+='<path d="M'+_plcN(x(r.v))+' '+(y0+3)+'l7 8l-7 8l-7-8z" class="plc-dia"><title>'+esc((E?'Result validated ':'Rezultat validat ')+plLabel(r.v,y,E))+'</title></path>'});
      return h+(end?'':_plcL(x(z),top-12,x(z),bot+4,'plc-now'));
    }};
}

// ── cardul ── desenul de la ultimul pas, pliabil (starea ramane pe calculator); plcMount il leaga de playMount dupa ce pagina e scrisa
const _plcSpec={};
function plcHTML(id,o){
  delete _plcSpec[id];if(!o)return '';_plcSpec[id]=o;
  return '<details class="expl ch-card plc" id="'+id+'" data-k="'+id+'"'+(explOpen(id,true)?' open':'')+' ontoggle="explToggle(this)"><summary><h3>'+o.title+'</h3></summary>'+
    '<div class="plc-sub"><p id="'+id+'-s">'+o.sub(o.to)+'</p>'+chKey(o.key)+'</div>'+
    '<div class="plc-scr"><svg id="'+id+'-g" class="plc-svg" viewBox="0 0 '+PLC_W+' '+_plcN(o.H)+'" role="img" aria-label="'+esc(String(o.title).replace(/<[^>]*>/g,''))+'">'+o.draw(o.to)+'</svg></div>'+
    '<div id="'+id+'-p"></div>'+(o.note?'<p class="ch-note">'+esc(o.note)+'</p>':'')+'</details>';
}
// pe telefon desenul e mai lat decat ecranul: ziua derulata ramane in vedere
function _plcFollow(g){
  var b=g.parentNode,n=g.querySelector('.plc-now');if(!b||!n||b.scrollWidth<=b.clientWidth+2)return;
  b.scrollLeft=Math.max(0,+n.getAttribute('x1')/PLC_W*b.scrollWidth-b.clientWidth*.75);
}
function plcMount(id){
  var o=_plcSpec[id],box=document.getElementById(id+'-p');if(!o||!box)return;
  var n=Math.round((o.to-o.from)/o.step)+1,at=function(i){return i>=n-1?o.to:o.from+i*o.step},s=document.getElementById(id+'-s'),g=document.getElementById(id+'-g'),last='';
  playMount(box,{n:n,ms:o.ms,label:function(i){return o.label(at(i))},draw:function(i){var z=at(i),t=o.sub(z);g.innerHTML=o.draw(z);if(t!==last){last=t;s.innerHTML=t}_plcFollow(g)}});
}
