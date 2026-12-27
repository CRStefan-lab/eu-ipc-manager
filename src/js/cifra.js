// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// 1.4 (cererea userului, 23.12.2026: „Lista se deschide din cifra”, „Da, pe toate cardurile”) - o cifra din cardul cu poveste isi deschide sub card
// inregistrarile din care e facuta: apasata o data se deschide, a doua oara se inchide; o singura lista deschisa. stFigs (helpers.js) deseneaza
// cifrele si tine minte functiile lor `open` (_cfReg); lista se construieste abia la apasare, din aceleasi date din care pagina a scris cifra, deci
// nu exista o a doua numaratoare. open() intoarce {t: titlul, s: ce fel de lista e, h: continutul}, facut din:
//   cfCalc   calculul unei rate (12 cazuri : 9 000 zile-pacient × 1000 = 1,33);
//   cfRows   cel mult patru inregistrari, un click deschide fisa;
//   cfBars   impartirea cifrei pe sectii, luni, coduri (bare din charts.js); barele se aduna mereu la cifra: un rand „fara ...” si unul „alte N”;
//   cfFoot   legatura catre tabelul paginii, deja filtrat (ce facea cifra pana la 1.3).
// Miscarea: lista se deschide lin o data, la apasare; dupa o redesenare (salvare, sincronizare) ramane deschisa, fara animatie. Nimic in bucla.
// ═════════════════════════════════════════════════════════════
const CF_ROWS=4,CF_BARS=12;
let _cf=null,_cfGoTo=null;   // lista deschisa {p: pagina, k: cardul, i: cifra}; tabelul paginii la care se ajunge dupa cfGo
function _cfStill(){return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}
function _cfBox(k){return [...document.querySelectorAll('#app-mn .ac-st[data-cf]')].find(b=>b.dataset.cf===k)||null}
function cfOpen(btn){
  const box=btn.closest('.ac-st'),k=box.dataset.cf,i=+btn.dataset.i;
  if(_cf&&_cf.k===k&&_cf.i===i&&btn.classList.contains('cf-on')){cfClose();return}
  if(_cf&&_cf.k!==k)cfClose();
  _cf={p:A.page,k:k,i:i};_cfShow(box,true);
}
// still = false la o redesenare: lista reapare deschisa, fara miscare si fara derulare
function _cfShow(box,move){
  const f=(_cfReg[_cf.k]||[])[_cf.i],btn=box.querySelector('.ac-st-f[data-i="'+_cf.i+'"]');
  if(!f||!btn||btn.tagName!=='BUTTON'){_cf=null;return}
  const E=CFG.lang==='en',c=f(),old=box.querySelector('.cf-w'),w=old||document.createElement('div');
  _cfOff(box);btn.classList.add('cf-on');btn.setAttribute('aria-expanded','true');btn.setAttribute('aria-controls','cf-list');
  clearTimeout(w._cfT);w.className='cf-w'+(move?' cf-in':' cf-still')+(old&&move?' on':'');
  w.innerHTML='<div class="cf-i"><div class="cf-p" id="cf-list" role="region" aria-label="'+esc(c.t)+'"><div class="cf-h"><b>'+esc(c.t)+'</b><span>'+esc(c.s||'')+'</span>'+
    '<button type="button" class="btn bo bsm" onclick="cfClose(true)">'+(E?'Close':'Inchide')+'</button></div>'+c.h+'</div></div>';
  if(!old){box.appendChild(w);box.addEventListener('keydown',_cfKey);void w.offsetHeight}
  w.classList.add('on');_cfPlace(box);
  if(move)setTimeout(()=>{if(_cf&&w.isConnected)_cfReveal(w)},_cfStill()?0:340);
}
function _cfOff(box){box.querySelectorAll('.cf-on').forEach(b=>{b.classList.remove('cf-on');b.setAttribute('aria-expanded','false');b.removeAttribute('aria-controls')})}
// coltul care arata spre cifra apasata
function _cfPlace(box){
  const b=box.querySelector('.cf-on'),p=box.querySelector('.cf-p');if(!b||!p)return;
  const r=b.getBoundingClientRect();p.style.setProperty('--cf-x',Math.round(r.left+r.width/2-p.getBoundingClientRect().left)+'px');
}
// lista care iese din ecran se aduce la vedere: intreaga cand incape, altfel de la titlul ei
function _cfReveal(w){
  const r=w.getBoundingClientRect(),h=window.innerHeight;if(r.bottom<=h-8&&r.top>=60)return;
  w.scrollIntoView({block:r.height>h-90?'start':'nearest',behavior:_cfStill()?'auto':'smooth'});
}
// back: focusul inapoi pe cifra („Inchide” si Escape)
function cfClose(back){
  const s=_cf;_cf=null;const box=s&&_cfBox(s.k);if(!box)return;
  const b=box.querySelector('.cf-on'),w=box.querySelector('.cf-w');_cfOff(box);
  if(back&&b)b.focus();
  if(w){w.classList.remove('on','cf-in','cf-still');w.setAttribute('inert','');w._cfT=setTimeout(()=>{if(!w.classList.contains('on'))w.remove()},_cfStill()?0:340)}
}
function _cfKey(e){if(e.key==='Escape'&&_cf){e.stopPropagation();cfClose(true)}}
// alta pagina din meniu: nimic nu ramane deschis
function cfForget(){_cf=null;_cfGoTo=null}
// dupa render(): lista deschisa ramane, cu datele de acum; dupa cfGo se deruleaza la tabelul paginii
function _cfAfter(){
  const g=_cfGoTo;_cfGoTo=null;
  if(_cf){const b=_cf.p===A.page?_cfBox(_cf.k):null;if(b)_cfShow(b,false);else _cf=null}
  if(!g||g.p!==A.page||Date.now()-g.t>3000)return;
  const box=_cfBox(g.k),mn=document.getElementById('app-mn');if(!mn)return;
  const t=mn.querySelector('[data-cf-list]')||[...mn.querySelectorAll('table')].find(x=>x.getClientRects().length&&(!box||box.compareDocumentPosition(x)&4));
  if(t&&(t.getBoundingClientRect().top>window.innerHeight-160||t.getBoundingClientRect().top<60))t.scrollIntoView({block:'start',behavior:_cfStill()?'auto':'smooth'});
}
// cfGo: actiunea veche a cifrei (filtrul paginii, alta pagina), cu lista inchisa si cu tabelul adus la vedere
// (o actiune care nu redeseneaza pagina isi face singura derularea, deci tinta expira)
function cfGo(fn,own){const s=_cf;cfClose();_cfGoTo=s&&!own&&{p:s.p,k:s.k,t:Date.now()};fn()}
// own = actiunea deruleaza singura la locul ei
function _cfJs(js,own){return 'cfGo(function(){'+js+'}'+(own?',1':'')+')'}
window.addEventListener('resize',()=>{const b=_cf&&_cfBox(_cf.k);if(b)_cfPlace(b)});
// ── continutul listelor; textele din date trec prin esc() aici ──
// parts = [{v (text), l}] cu semnele intre ele ca text: [{v:'48',l:'cazuri'},':',{v:'36 000',l:'zile-pacient'},'× 1000 =',{...}]
function cfCalc(parts){return '<div class="cf-c">'+parts.map(p=>typeof p==='string'?'<em>'+esc(p)+'</em>':'<div><b>'+esc(p.v)+'</b>'+esc(p.l)+'</div>').join('')+'</div>'}
// more = {js, n (cate sunt in tabel), l (textul legaturii, cand nu e tabelul paginii), own}
function cfFoot(more,shown){
  if(!more)return '';const E=CFG.lang==='en';
  const l=more.l||(more.n>shown?(E?'See all '+fn(more.n)+' in the table':'Vezi toate cele '+fn(more.n)+' in tabel'):(E?'Show in the table':'Arata in tabel'));
  return '<div class="cf-f">'+stA(_cfJs(more.js,more.own),esc(l))+'</div>';
}
// rows = [{go (onclick-ul fisei), id, a (data / luna), b (numele), s (sub nume), cl (eticheta mica), c, d, n (0..100: bara de completare), st ('ok' / 'wn' / 'al')}]; fara more
// (pagina nu are un tabel filtrat pe ele) se scriu toate randurile, ca nimic sa nu lipseasca pe tacute
function cfRows(rows,more){
  const N={ok:'ac-st-ok',wn:'ac-st-wn',al:'ac-st-al'};
  return '<div>'+(more?rows.slice(0,CF_ROWS):rows).map(r=>{
    const in_='<span class="cf-m">'+esc(r.a||'—')+'</span><span><b>'+esc(r.b||'—')+'</b>'+(r.s?'<small>'+esc(r.s)+'</small>':'')+'</span><span>'+(r.cl?'<small>'+esc(r.cl)+'</small>':'')+esc(r.c||'')+'</span>'+
      '<span class="cf-m">'+(r.st?'<span class="'+N[r.st]+'">'+esc(r.d||'')+'</span>':esc(r.d||''))+(r.n!=null?chBar([{n:r.n,c:'warnf'}],100,null,6):'')+'</span>';
    return r.go?'<button type="button" class="cf-r"'+(r.id!=null?' data-rid="'+esc(String(r.id))+'"':'')+' onclick="'+r.go+'">'+in_+ico('chevron-right','solo')+'</button>':'<div class="cf-r">'+in_+'<span></span></div>';
  }).join('')+'</div>'+cfFoot(more,Math.min(rows.length,CF_ROWS));
}
// items = [{l, sub, n, v (HTML; fara = fn(n)), c (rolul barei), go (onclick: filtrul paginii)}]; peste CF_BARS restul se aduna intr-un rand, deci barele fac mereu
// cifra. Procente pe rand: {l, k, d} (k din d), pe scara 0-100; restul = suma k din suma d. o = {max, more, cap, fmt, own, keep (go deschide un dialog: lista ramane), w: [plural, singular],
// rest(randurile ramase) = {n, v}, cand restul nu e o suma (o medie)}; none:1 pe un rand = inregistrarile fara cheie
function cfBars(items,o){
  o=o||{};const E=CFG.lang==='en',cap=o.cap||CF_BARS,fmt=o.fmt||fn,pc=items.some(x=>x.d!=null),w=o.w||(E?['others','other']:['altele','alta']);
  let L=items;
  if(items.length>cap){
    // randul „fara sectie” (none) nu e o sectie: ramane al lui, la sfarsit, in afara lui „inca N sectii”
    const no=items.filter(x=>x.none),real=items.filter(x=>!x.none),q=cap-1-no.length,r=real.slice(q),s=k=>r.reduce((t,x)=>t+(+x[k]||0),0),l=E?r.length+' more '+(r.length===1?w[1]:w[0]):'inca '+roNum(r.length,w[0],w[1]);
    L=real.slice(0,q).concat([o.rest?Object.assign({l:l,c:'soft'},o.rest(r)):pc?{l:l,k:s('k'),d:s('d'),c:'soft'}:{l:l,n:s('n'),c:'soft'}],no);
  }
  const mx=o.max||(pc?100:Math.max.apply(null,L.map(x=>+x.n||0).concat(0))||1);
  const row=x=>({l:x.l,sub:x.sub,segs:[{n:pc?(x.d>0?x.k/x.d*100:0):+x.n||0,c:x.c||'neutral'}],go:x.go?(o.keep?x.go:_cfJs(x.go,o.own)):'',v:x.v!=null?x.v:pc?stPct(x.k,x.d)+' <small>'+(E?x.k+' of '+x.d:x.k+' din '+x.d)+'</small>':esc(fmt(+x.n||0))});
  const h=L.length>4?Math.ceil(L.length/2):L.length,list=a=>'<div>'+barList(a.map(row),{h:10,max:mx})+'</div>';
  return '<div class="cf-g'+(L.length>4?'':' cf-g1')+'">'+list(L.slice(0,h))+(L.length>h?list(L.slice(h)):'')+'</div>'+cfFoot(o.more,o.more&&o.more.n!=null?o.more.n:0);
}
// numaratoarea pe o cheie, cu randul celor fara cheie (stTop le sare), ca barele sa se adune la cifra: name(k) = text, go(k) = filtrul paginii
function cfCount(recs,key,name,go,none){
  const L=stTop(recs,key).map(x=>({l:name(x[0]),n:x[1],go:go?go(x[0]):''})),r=recs.length-L.reduce((t,x)=>t+x.n,0);
  return r>0?L.concat([{l:none,n:r,c:'soft',none:1}]):L;
}
// (cu {cap:13} la cfBars: 12 luni si randul fara luna) pe lunile ms: cate inregistrari (sau suma val(r)); mf(r) = luna. O inregistrare fara luna, socotita in cifra, are randul ei
function cfMonths(recs,ms,mf,val){
  mf=mf||(r=>+r.month);val=val||(()=>1);const s=l=>l.reduce((t,r)=>t+(+val(r)||0),0),L=ms.map(m=>({l:MO[m-1],n:s(recs.filter(r=>mf(r)===m))})),x=recs.filter(r=>!(mf(r)>=1&&mf(r)<=12));
  return x.length?L.concat([{l:CFG.lang==='en'?'no month':'fara luna',n:s(x),c:'soft'}]):L;
}
function cfHow(v){return (CFG.lang==='en'?'Where '+v+' comes from':'Cum iese '+v)}
function cfNoWard(E){return E?'no ward':'fara sectie'}
// cuvantul de sub cifra mare a unui calcul, cu singularul lui (numarul e scris separat, deci fara „de”)
function cfW(n,en,en1,ro,ro1){return CFG.lang==='en'?(+n===1?en1:en):(+n===1?ro1:ro)}
