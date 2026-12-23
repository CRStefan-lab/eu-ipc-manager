// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Derularea in timp (1.3): butonul Play / Pauza si bara de timp, aceleasi pe toate paginile care au o derulare (focarul zi cu zi, graficele pe luni)
// ═════════════════════════════════════════════════════════════
// playMount(caseta, o) scrie comenzile in caseta si le leaga de desenul paginii:
//   o.n       numarul de pasi (zile, luni); sub 2 nu e nimic de derulat si caseta ramane goala
//   o.draw    draw(i, x): deseneaza starea pasului i (0..n-1); x = pozitia continua, doar cu o.smooth (altfel
//             x === i); intre doi pasi i e pasul care tocmai apare, deci textul si desenul spun aceeasi zi
//   o.label   label(i): ce scrie langa bara la pasul i (HTML gata escapat); lipsa = nimic
//   o.ms      cat tine un pas, in ms; lipsa = 450, cu toata derularea intre 4 si 14 secunde
//   o.smooth  desenul e chemat la fiecare cadru, nu doar la schimbarea pasului
// Reguli: porneste oprita, pe ultimul pas (pagina arata tot, ca fara derulare); Play de la capat o ia de la inceput; se opreste singura cand caseta
// iese din pagina (alta pagina, redesenare); cine a cerut „miscare redusa” vede pasii pe rand, fara miscare continua. Nu scrie nimic in baza.
function playStepMs(n,ms){return ms>0?ms:Math.max(4000,Math.min(14000,n*450))/n}
function playMount(box,o){
  if(!box||!o||!(o.n>1)){if(box)box.innerHTML='';return null}
  var isEN=CFG.lang==='en',n=o.n,ms=playStepMs(n,o.ms),x=n-1,last=-1,raf=0,t0=0;
  var still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches,smooth=!!o.smooth&&!still;
  box.innerHTML='<div class="ply"><button type="button" class="btn bo bsm ply-b"></button>'+
    '<input type="range" class="ply-r" min="0" max="'+(n-1)+'" step="1" aria-label="'+(isEN?'Time':'Timpul')+'"><span class="ply-l" aria-live="off"></span></div>';
  var B=box.querySelector('.ply-b'),R=box.querySelector('.ply-r'),L=box.querySelector('.ply-l');
  function face(on){B.innerHTML=on?ico('pause')+(isEN?'Pause':'Pauza'):ico('play')+(isEN?'Play':'Deruleaza');B.setAttribute('aria-pressed',on?'true':'false')}
  function show(v){
    x=Math.max(0,Math.min(n-1,v));var i=smooth?Math.ceil(x-1e-6):Math.floor(x+1e-6);
    if(i!==last){last=i;R.value=i;var t=o.label?o.label(i):'';L.innerHTML=t;R.setAttribute('aria-valuetext',L.textContent);o.draw(i,smooth?x:i)}
    else if(smooth)o.draw(i,x);
  }
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;face(false)}
  function tick(t){
    if(!box.isConnected){raf=0;return}
    if(!t0)t0=t-x*ms;
    show((t-t0)/ms);
    if(x>=n-1){stop();return}
    raf=requestAnimationFrame(tick);
  }
  function start(){if(x>=n-1){last=-1;x=0}t0=0;face(true);raf=requestAnimationFrame(tick)}
  B.addEventListener('click',function(){if(raf)stop();else start()});
  R.addEventListener('input',function(){stop();last=-1;show(+R.value)});
  face(false);show(n-1);
  return {stop:stop,show:function(i){stop();last=-1;show(i)}};
}
