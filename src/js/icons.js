// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═══ ICONITELE (0.33, auditul vizual 2, punctele 47–49) ═══
// Un singur set de iconite desenate, in locul emoji-urilor: Lucide (lucide-static@1.48.0, licenta ISC; iconitele derivate din
// Feather: MIT), contur de 2 px pe o grila de 24, in culoarea textului (currentColor), deci urmeaza tema. Desenele stau in
// src/lib/lucide-1.48.0-icons.js (LUCIDE), scris de dev-tools/eu-tools/icons_js.js din pachet, doar pentru numele din ICO_LIST.
// Reguli (decizia userului, 11.10.2026):
//  - ICONITELE RAMAN PESTE TOT; dispar emoji-urile. Unde nu poate sta un desen (<option>, toast, Word) emoji-ul se scoate.
//  - ico(nume) da un <svg> cu margine la dreapta (spatiul dintre iconita si text il da CSS-ul, nu un spatiu in sir: sirul
//    romanesc ramane byte cu byte dupa ce i se scoate emoji-ul si spatiul de dupa el); ico(nume,'solo') fara margine, pentru
//    butoanele care au doar iconita (au title / aria-label).
//  - In tab-uri, butoane si meniuri iconita ia culoarea textului; in cardurile KPI si de audit sta pe un disc nuantat (.disc.d-*)
//    in culoarea STARII cardului (kcState), nu a modulului.
//  - Un nume nou = rand nou in ICO_LIST, apoi `node dev-tools/eu-tools/icons_js.js`. Suita verifica: fiecare nume folosit in cod
//    e in ICO_LIST, fiecare nume din ICO_LIST e folosit, LUCIDE are exact numele din ICO_LIST.
const ICO_LIST=[
  'arrow-right','book-open','calendar','check','chevron-down','chevron-left','chevron-right','chevrons-left','chevrons-right','circle-check','circle-help','circle-x','clipboard-list','copy',
  'download','droplet','eye','file-text','flask-conical','folder','folder-open','git-merge','globe','hand','hospital','hourglass',
  'info','lightbulb','link','lock','mail','map-pin','menu','microscope','monitor','moon','notebook-pen','palette','paperclip','pencil','pill',
  'pin','plus','printer','refresh-cw','save','search','settings','sparkles','sun','trash-2','trending-up','triangle-alert','unlink',
  'upload','user','wrench','zap','bell','chart-column',
  // cardurile KPI (47g, decizia D2: glifa dupa notiune, KPI_CARDS_0.32.md)
  'hash','percent','clock','users','gauge',
  // categoriile de audit (punctul 49), dupa audit_type; o categorie adaugata de spital primeste clipboard-list
  'activity','bandage','biohazard','building','clipboard-check','door-open','droplets','file-search','flame','iv-bag','landmark',
  'layers','pipette','repeat','route','scissors','shield-check','shield-plus','shirt','soap-dispenser-droplet','spray-can',
  'stethoscope','syringe','target','wind',
  // butoanele de inchidere / scoatere a unui rand (punctul 58, fostul .btn-x)
  'x',
  // derularea in timp (play.js, 1.3)
  'play','pause'
];
function ico(n,cls){
  var d=(typeof LUCIDE!=='undefined')&&LUCIDE[n];
  if(!d){if(typeof console!=='undefined')console.warn('ico: iconita necunoscuta',n);return ''}
  return '<svg class="ico'+(cls?' '+cls:'')+'" data-i="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+d+'</svg>';
}
// elementele statice din index.html (bara de sus, meniul de sincronizare) se scriu fara cod: <span data-icon="nume"></span>, umplut
// la incarcare; data-icon-txt = iconita urmata de text (cu margine), altfel singura (fara margine). Butonul primeste title din pagina.
function icoFill(root){(root||document).querySelectorAll('[data-icon]').forEach(function(e){if(!e.firstChild)e.innerHTML=ico(e.getAttribute('data-icon'),e.hasAttribute('data-icon-txt')?'':'solo')})}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('DOMContentLoaded',function(){icoFill()});
// disc nuantat cu iconita, pentru cardurile KPI si de audit; st = '' | 'ok' | 'warn' | 'alarm' | 'info' | 'nodata' (neutru = '')
// discul unui card KPI (47g): glifa dupa NOTIUNE (KPI_CARDS_0.32.md), culoarea dupa starea cardului (.kc.k-ok / k-av / k-al, din CSS)
function kcIco(n){return '<span class="disc kc-ico" aria-hidden="true">'+ico(n,'solo')+'</span>'}
function icoDisc(n,st){return '<span class="disc'+(st?' d-'+st:'')+'" aria-hidden="true">'+ico(n,'solo')+'</span>'}
// emoji (dupa codul Unicode, ca in sursa sa nu stea niciun emoji) -> iconita: pentru textele care nu se scriu in cod (manualul, copie exacta din CPIAAM, se afiseaza prin icoText) si pentru
// plasa din _dtEnhance (butoanele de pe randurile tabelelor). Punctele de stare devin puncte CSS (.dot, punctul 48); decoratiile
// fara inteles (artificiile de la „Bine ai venit!”, degetul aratator) dispar. FE0F (selectorul de varianta) se scoate odata cu emoji-ul.
const EMOJI_ICO={0x1F5D1:'trash-2',0x270E:'pencil',0x1F4C4:'file-text',0x1F4D1:'file-text',0x1F4CB:'clipboard-list',
  0x1F5D0:'copy',0x1F441:'eye',0x2B07:'download',0x23EC:'download',0x1F4E5:'download',0x1F4E4:'upload',
  0x1F4BE:'save',0x1F504:'refresh-cw',0x1F4C1:'folder',0x1F4C2:'folder-open',0x2705:'circle-check',0x2714:'check',
  0x26A0:'triangle-alert',0x1F4CA:'chart-column',0x1F4C8:'trending-up',0x1F512:'lock',0x23F3:'hourglass',0x1F527:'wrench',
  0x1F4C5:'calendar',0x1F5D3:'calendar',0x1F916:'sparkles',0x2795:'plus',0x2699:'settings',0x2600:'sun',0x1F319:'moon',
  0x1F964:'hand',0x1F4DD:'notebook-pen',0x1F52C:'microscope',0x1F4CE:'paperclip',0x1F3A8:'palette',0x2709:'mail',
  0x1F4E7:'mail',0x1F50D:'search',0x274C:'circle-x',0x1F517:'link',0x1F6AB:'unlink',0x1F4DA:'book-open',
  0x1F514:'bell',0x1F5A8:'printer',0x1F4CC:'pin',0x26A1:'zap',0x1F4A1:'lightbulb',0x1F4CD:'map-pin',
  0x1F3E5:'hospital',0x1F30E:'globe',0x1F310:'globe',0x1F464:'user',0x1F9EA:'flask-conical',0x1F489:'pill',
  0x1F4A7:'droplet',0x1F500:'git-merge',0x2139:'info',0x1F4BB:'monitor',0x2753:'circle-help',
  0x25B6:'chevron-right',0x25C0:'chevron-left',0x2630:'menu'};
const EMOJI_DOT={0x1F534:'alarm',0x1F7E0:'warn',0x1F7E1:'warn',0x1F7E2:'ok',0x1F535:'info',0x26AB:'nodata'};
const EMOJI_DROP=[0x1F389,0x261D];
// punct de stare (punctul 48): st = 'ok' | 'warn' | 'alarm' | 'info' | 'nodata'
function icoDot(st){return '<span class="dot d-'+(st||'nodata')+'" aria-hidden="true"></span>'}
// un text cu emoji -> acelasi text cu iconite (emoji-ul si spatiul de dupa el devin iconita, cu marginea ei)
function icoText(s){
  if(!s)return s;
  // dupa hartile de mai sus, nu dupa \p{Extended_Pictographic} (difera intre motoare, fix-ul 47a); un text care e deja HTML ramane cum e
  var o='',a=Array.from(String(s));
  for(var i=0;i<a.length;i++){var c=a[i].codePointAt(0),r=EMOJI_ICO[c]?ico(EMOJI_ICO[c]):EMOJI_DOT[c]?icoDot(EMOJI_DOT[c]):EMOJI_DROP.indexOf(c)>=0?'':null;
    if(r===null){o+=a[i];continue}
    o+=r;if(a[i+1]==='\uFE0F')i++;if(a[i+1]===' ')i++}
  return o;
}
// cardurile de audit (punctul 49): iconita dupa audit_type (cheia stabila; id-ul categoriei e aleator)
const AUD_CAT_ICO={igm:'hand',dotare_igiena:'soap-dispenser-droplet',curatenie:'spray-can',rotatie_biocide:'repeat',sterilizare:'flame',
  preoperator:'scissors',deseuri:'biohazard',governance_ipc:'landmark',precautiuni_izolare:'door-open',agregat:'clipboard-check',
  stewardship:'pill',atb_fo:'file-search',ipcaf:'layers',preparate_sterile:'pipette',circuite_functionale:'route',
  autoeval_supraveghere:'activity',infrastructura_ipc:'building',epp_ipc:'shield-check',injection_safety:'syringe',
  ambulatoriu_ipc:'stethoscope',raspuns_focar:'target',vaccinare_personal:'shield-plus',circuit_lenjerie:'shirt',hii_iap:'wind',
  hii_cvp:'iv-bag',hii_cvc:'iv-bag',hii_ssi:'scissors',hii_sst:'bandage',hii_itu:'droplets',hii_atb:'pill'};
function audCatIco(auditType){return AUD_CAT_ICO[auditType]||'clipboard-list'}
