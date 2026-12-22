// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.32 (auditul vizual 2, punctul 35) - paleta aplicatiei, citita din variabilele de rol din styles.css (blocul PALETA).
// Ecranul citeste variabilele cu getComputedStyle, deci graficele urmeaza si tema (.dark pe body). Documentele (graficele
// din Word, paginile tiparibile) folosesc PAL_DOC: aceleasi valori ca modul deschis, fixe, ca un raport generat in modul
// intunecat sa nu iasa cu text deschis pe hartie alba. PAL_DOC e singurul loc din src/js cu culori scrise direct
// (dev-tools/eu-tools/colors.js il trateaza ca fisier de paleta); daca se schimba o valoare in styles.css, se schimba si aici
// (testul le compara).
var PAL_ROLES=['neutral','ok','warn','warn-ink','alarm','info','nodata','neutral-bg','ok-bg','warn-bg','alarm-bg','info-bg','nodata-bg','ok-cell','warn-cell','alarm-cell','s1','s2','s3','s4','s5','s6','chart-text','chart-grid','surface','overlay'];
var PAL_DOC={neutral:'#12354E',ok:'#1A7F5A',warn:'#B7791F','warn-ink':'#92600F',alarm:'#C2410C',info:'#2563B0',nodata:'#6B7673',
  'neutral-bg':'#E4EEF1','ok-bg':'#EFF8F3','warn-bg':'#FCF5E6','alarm-bg':'#FDF1EC','info-bg':'#EDF2FA','nodata-bg':'#FAFBFB',
  'ok-cell':'#D5F6DC','warn-cell':'#FEE1B8','alarm-cell':'#F9D4D0',   // 0.38 (P1b) - celulele de stare (styles.css, PALETA)
  s1:'#0072B2',s2:'#D55E00',s3:'#009E73',s4:'#CC79A7',s5:'#E69F00',s6:'#56B4E9','chart-text':'#4C5C66','chart-grid':'rgba(14,38,54,.08)',
  surface:'#FFFFFF',overlay:'rgba(0,0,0,.5)',paper:'#FFFFFF',
  rule:'#CCCCCC',ink:'#000000'};   // 0.43 (C), doar documente: rule = chenarele tabelelor Word, ink = textul negru al formularului oficial (Figura 2)  // surface: fundalul cardului (inelul unui donut); paper: fundalul graficelor din Word
// TEME (generat de dev-tools/eu-tools/teme_css.js din dev-tools/eu-tools/ref/teme/culori-teme.json; nu se editeaza)
// THEMES: id si numele (ro / en) din cardul „Aspect” (mostrele sunt clase in blocul TEME din styles.css); THEME_MENUS: felurile meniului.
var THEMES=[{id:'bleumarin',ro:'Bleumarin',en:'Navy'},
  {id:'mare',ro:'Mare',en:'Sea'},
  {id:'padure',ro:'Padure',en:'Forest'},
  {id:'maslin',ro:'Maslin',en:'Olive'},
  {id:'pamant',ro:'Pamant',en:'Earth'},
  {id:'visina',ro:'Visina',en:'Cherry'},
  {id:'liliac',ro:'Liliac',en:'Lilac'},
  {id:'ardezie',ro:'Ardezie',en:'Slate'},
  {id:'contrast',ro:'Contrast',en:'High contrast'}];
var THEME_MENUS=['alb','nuantat','colorat'],THEME_DEFAULT='bleumarin',THEME_MENU_DEFAULT='colorat';
// /TEME
// pal(rol) - culoarea de rol pentru ecran, din tema curenta; pal(rol,true) - culoarea pentru documente (fixa, deschisa).
function pal(role,doc){
  if(doc||typeof document==='undefined'||!document.body)return PAL_DOC[role];
  var v='';try{v=getComputedStyle(document.body).getPropertyValue('--c-'+role).trim()}catch(e){}
  return v||PAL_DOC[role];
}
// 0.43 (C) palDoc(rol) - culoarea de rol pentru Word: PAL_DOC fara „#” (docx o cere asa). In src/js nu se scrie nicio culoare de Word
// direct (colors.js --check vede si forma fara „#”); WC (rapoarte.js) ramane paleta de titluri a documentelor, exceptie declarata (G1 a).
function palDoc(role){var c=PAL_DOC[role];return typeof c==='string'&&c.charAt(0)==='#'?c.slice(1).toUpperCase():c}
// palSeries(doc) - cele sase culori pentru seriile unui grafic (Okabe–Ito), in ordinea temei.
function palSeries(doc){return ['s1','s2','s3','s4','s5','s6'].map(function(k){return pal(k,doc)})}
// palSeriesN(n,doc) - n culori de serie: cele sase, apoi gri („fara date”) pentru „restul”, apoi de la capat.
function palSeriesN(n,doc){var s=palSeries(doc).concat([pal('nodata',doc)]),o=[];for(var i=0;i<n;i++)o.push(s[i%s.length]);return o}
// palA(culoare,alfa) - aceeasi culoare cu transparenta (umplerea unei arii, a unei bare estompate). Primeste #rgb, #rrggbb
// sau rgb()/rgba(); intoarce rgba().
function palA(c,a){
  c=String(c||'').trim();var r,g,b,m;
  if(c.charAt(0)==='#'){var h=c.slice(1);if(h.length===3)h=h.replace(/./g,'$&$&');r=parseInt(h.slice(0,2),16);g=parseInt(h.slice(2,4),16);b=parseInt(h.slice(4,6),16)}
  else if((m=c.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/))){r=+m[1];g=+m[2];b=+m[3]}
  else return c;
  return 'rgba('+r+','+g+','+b+','+a+')';
}

// 0.32 (40) - graficele in tema: culorile implicite Chart.js (textul axelor si al legendelor, grila) din variabilele temei.
// Chemata de applyDark (deci la pornire si la fiecare schimbare de tema); wChartImage pune paleta documentelor (doc=true)
// doar pe durata desenului unui grafic pentru Word, apoi le pune la loc.
function palChartDefaults(doc){
  if(typeof Chart==='undefined'||!Chart.defaults)return;
  Chart.defaults.color=pal('chart-text',doc);
  Chart.defaults.borderColor=pal('chart-grid',doc);
  // 0.32 (43) - aceeasi infatisare pe toate graficele, ecran si Word: fontul aplicatiei (--f) pe treptele scarii de la 0.13
  // (textul 12, titlul 13), legenda sus. Un grafic nou nu-si mai pune marimi sau pozitia legendei; unitatea axei: palAxis.
  var f='';try{f=getComputedStyle(document.body).getPropertyValue('--f').trim()}catch(e){}
  Chart.defaults.font.family=f||"'Segoe UI',system-ui,sans-serif";
  Chart.defaults.font.size=PAL_FONT.text;
  Chart.defaults.plugins.legend.position='top';
  Chart.defaults.plugins.title.font={size:PAL_FONT.title,weight:'bold'};
  palChartLocale();
}
// 0.32 (verificare, corectia 1) - numerele de pe axe cu separatoarele LIMBII aplicatiei, ca fn() / fnd() de pe carduri (1,355.97 /
// 1.355,97). Fara asta Chart.js le lua de la sistemul de operare: in engleza, pe un calculator romanesc, axa arata „7.000” si cardul
// de langa ea „7,000”. Graficele din Word iau aceeasi limba (documentul se scrie in limba interfetei). Chemata si din _cfgRefresh, deci
// la fiecare schimbare de limba; pune DOAR limba, nu si culorile (o sincronizare in timpul unui export Word nu schimba paleta lui).
function palLocale(){return (typeof CFG!=='undefined'&&CFG&&CFG.lang==='en')?'en-GB':'ro-RO'}
function palChartLocale(){if(typeof Chart!=='undefined'&&Chart.defaults)Chart.defaults.locale=palLocale()}
// treptele scarii de fonturi folosite in grafice (0.13: 11 · 12 · 13 · 14 · 16 · 20 · 28): eticheta mica (adnotari), text, titlu
var PAL_FONT={small:11,text:12,title:13};
// palAxis(text) - titlul unei axe: unitatea masurii (kg, cazuri, %, DDD/100 zile-pacient). Fiecare axa de valori are unul.
function palAxis(text){return {display:true,text:text,font:{size:PAL_FONT.text}}}
// palSnapshot() - valoarea fiecarui rol in tema curenta (inainte / dupa schimbarea temei)
function palSnapshot(){var o={};PAL_ROLES.forEach(function(r){o[r]=pal(r)});return o}
function _palNorm(c){return String(c||'').replace(/\s+/g,'').toLowerCase()}
function _palRgb(c){var x=palA(c,1);var m=/^rgba\((\d+(?:\.\d+)?),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?),1\)$/.exec(_palNorm(x));return m?m[1]+','+m[2]+','+m[3]:null}
// palRecolor(obj,inainte,dupa) - la schimbarea temei, in datele si optiunile unui grafic deja desenat, fiecare culoare care e
// valoarea unui rol in tema veche devine valoarea aceluiasi rol in tema noua: identica -> valoarea noua; aceeasi nuanta cu alta
// transparenta (palA) -> nuanta noua cu aceeasi transparenta. Culorile care nu sunt roluri (date) raman. Graficul se
// recoloreaza pe loc (applyDark), fara render(), ca un formular deschis sa nu se piarda.
function palRecolor(obj,from,to){
  // doua roluri pot avea aceeasi valoare intr-o tema (in modul intunecat textul graficelor si „fara date” sunt amandoua #A8B4C4):
  // sub ticks / legenda / titlu castiga textul graficelor, sub grid grila, altfel primul rol din PAL_ROLES
  var exact={},rgb={};
  Object.keys(from).forEach(function(r){if(!to[r])return;var n=_palNorm(from[r]);(exact[n]=exact[n]||[]).push(r);var k=_palRgb(from[r]);if(k)(rgb[k]=rgb[k]||[]).push(r)});
  function pick(list,pref){return to[pref&&list.indexOf(pref)>=0?pref:list[0]]}
  function conv(v,pref){
    if(typeof v!=='string')return v;var n=_palNorm(v);if(exact[n])return pick(exact[n],pref);
    var k=_palRgb(v);if(!k||!rgb[k])return v;
    var m=/^rgba\([^,]+,[^,]+,[^,]+,([\d.]+)\)$/.exec(n),c=pick(rgb[k],pref);return m?palA(c,+m[1]):c;
  }
  var seen=[];
  (function walk(o,d,pref){
    if(!o||typeof o!=='object'||d>8||seen.indexOf(o)>=0)return;seen.push(o);
    if(typeof Element!=='undefined'&&o instanceof Element)return;
    Object.keys(o).forEach(function(k){var v=o[k];
      if(/colou?r$/i.test(k)&&(typeof v==='string'||Array.isArray(v))){o[k]=Array.isArray(v)?v.map(function(x){return conv(x,pref)}):conv(v,pref)}
      else if(v&&typeof v==='object')walk(v,d+1,/^(ticks|labels|legend|title)$/.test(k)?'chart-text':(k==='grid'?'chart-grid':pref))});
  })(obj,0,null);
  return obj;
}

// 0.33 (contrast, randul 5) - textul pe o culoare care e o DATA (categoria de audit, tipul de produs biocid, recipientul de deseuri):
// alb sau aproape negru, cel cu contrastul mai mare fata de culoare (luminanta relativa WCAG 2.x; cele doua contraste sunt egale pe la
// L = 0,18). Culoarea datelor nu urmeaza tema, deci nici textul de pe ea. Primeste #rgb, #rrggbb sau rgb()/rgba(); altceva -> alb.
var PAL_ON_DATA={light:'#FFFFFF',dark:'#0F172A'};
function palLum(c){
  c=String(c||'').trim();var r,g,b,m;
  if(c.charAt(0)==='#'){var h=c.slice(1);if(h.length===3)h=h.replace(/./g,'$&$&');if(!/^[0-9a-f]{6}/i.test(h))return null;r=parseInt(h.slice(0,2),16);g=parseInt(h.slice(2,4),16);b=parseInt(h.slice(4,6),16)}
  else if((m=c.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/))){r=+m[1];g=+m[2];b=+m[3]}
  else return null;
  var lin=function(v){v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};
  return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);
}
function palOnData(c){
  var L=palLum(c),Ld=palLum(PAL_ON_DATA.dark);if(L===null)return PAL_ON_DATA.light;
  return 1.05/(L+0.05)>=(L+0.05)/(Ld+0.05)?PAL_ON_DATA.light:PAL_ON_DATA.dark;
}
