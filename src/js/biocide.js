// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Biocide
// ═════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
var _bioFilters={search:'',type:'',month:'',tp:''};
// v12.97 - Sortare tabel sumar stocuri (state pastrat intre render-uri)
var _bioSumSort={key:'tp',dir:'asc'};
// v12.100 - sumarul afiseaza implicit TOATE produsele (nu doar filtrate). Toggle din header.
var _bioSumarShowAll=true;
// v13.24 - state persist pentru collapse/expand sumar (era hardcodat 'open' la fiecare render)
var _bioSumarOpen=true;
function bioSumarToggle(){_bioSumarShowAll=!_bioSumarShowAll;render()}
function bioSumarToggleOpen(e){_bioSumarOpen=e.target.open}
function bioSortSumar(key){
  if(_bioSumSort.key===key)_bioSumSort.dir=(_bioSumSort.dir==='asc'?'desc':'asc');
  else{_bioSumSort.key=key;_bioSumSort.dir='asc'}
  render();
}
// v12.97 - Click pe rand din tabel sumar: expand card + scroll spre el
function bioSumarFocus(key){
  _bioExpanded[key]=true;
  render();
  setTimeout(function(){
    var el=document.querySelector('[data-bio-key="'+CSS.escape(key)+'"]');
    if(el){el.scrollIntoView({behavior:'smooth',block:'start'});el.style.outline='3px solid var(--c-info)';setTimeout(function(){el.style.outline=''},1800)}
  },80);
}
// v12.52: per-product expand state (default collapsed)
var _bioExpanded={};
function bioToggleProd(k){_bioExpanded[k]=!_bioExpanded[k];render()}
function bioExpandAll(){document.querySelectorAll('[data-bio-key]').forEach(function(n){_bioExpanded[n.dataset.bioKey]=true});render()}
function bioCollapseAll(){_bioExpanded={};render()}
// v12.55: add blank aviz slot for a product — editable inline in the product card
// v13.97 (G-27b) - orice actiune pe avize/documente redesena editorul din CFG, care nu avea inca ce era
// tastat in formular (producator, distribuitor, substante, profile): totul se pierdea, fara mesaj.
// Se salveaza intai silentios (ca la profile), apoi se redeseneaza.
async function _bioKeepAndRerender(pid){
  try{if(document.getElementById('bep-mfr'))await bioSaveProduct(pid,true);else await saveCfg()}catch(e){console.warn('[CPIAAM] bioKeep',e);await saveCfg()}
  bioEditProduct(pid);
}
// 0.36 - data unui aviz (panoul de avize din pagina si dialogul produsului): se scrie in CFG, se salveaza si se redeseneaza doar
// cu anul intreg. Inainte, la prima cifra a anului, „0002” se salva (si pleca prin sincronizare) iar redesenarea lua focusul,
// deci data ramanea cu anul 0002. La iesirea din camp (_bioAvizDateBlur) anul scurt se corecteaza (26 -> 2026) si se aplica.
// pid = produsul din dialog (_bioKeepAndRerender), null = panoul din pagina (saveCfg + render).
// 0.36 (1b) - only==='save': dialogul miscarii (_renderBioAvizeInDialog) si editBioAvize (_renderBioAvizeRows) doar salveaza, fara
// redesenare, ca inainte; acolo un an scurt se salva ca 0026, acum asteapta anul intreg si se corecteaza la iesirea din camp.
function _bioAvizDate(input,idx,ai,field,pid,only){
  var v=input.value||'';if(_dateIncomplete(v))return;
  var a=((CFG.biocide_products[idx]||{}).avize||[])[ai];if(!a||(a[field]||'')===v)return;
  a[field]=v;
  if(only==='save')saveCfg();else if(pid)_bioKeepAndRerender(pid);else{saveCfg();render()}
}
function _bioAvizDateBlur(input,idx,ai,field,pid,only){_autoFixYear(input);_bioAvizDate(input,idx,ai,field,pid,only)}
function bioAddAviz(pid){
  if(!pid)return;
  var prod=(CFG.biocide_products||[]).find(function(p){return p.id===pid});
  if(!prod){alert(_M('Produs nedetectat'));return}
  if(!prod.avize)prod.avize=[];
  prod.avize.push({nr:'',date_issued:'',date_expiry:''});
  saveCfg();render();
}
var BIO_PRODUCT_TYPES=[
  {id:'TP1',name:'Igiena umana',name_en:'Human hygiene',desc:'Sapunuri, geluri de dus, produse de igiena',desc_en:'Soaps, shower gels, hygiene products'},
  {id:'TP2',name:'Dezinfectante suprafete',name_en:'Surface disinfectants',desc:'Dezinfectante suprafete, pavimente, mobilier',desc_en:'Disinfectants for surfaces, floors, furniture'},
  {id:'TP4',name:'Dezinfectante alimentare',name_en:'Food area disinfectants',desc:'Dezinfectante suprafete contact cu alimente',desc_en:'Disinfectants for food-contact surfaces'},
  {id:'TP14',name:'Rodenticide',name_en:'Rodenticides',desc:'Produse pentru controlul rozatoarelor',desc_en:'Products for rodent control'},
  {id:'TP18',name:'Insecticide',name_en:'Insecticides',desc:'Produse pentru controlul insectelor',desc_en:'Products for insect control'},
  {id:'TP22',name:'Fluide imbalsam.',name_en:'Embalming fluids',desc:'Fluide de imbalsamare si taxidermie',desc_en:'Embalming and taxidermist fluids'}
];
// 1.0+ J2b (sistemul J) - culorile tipurilor de produs stau in styles.css (.bio-tpd-TP*, cate una pe fiecare tema), nu aici: BIO_TP_COLORS si
// _bioTpColor (v12.87, gradientul capului de card) au iesit odata cu gradientul. Eticheta tipului e plina, cu codul in --onAccent.
// 0.34 (contrast C) - clasa pastilei TP; styles.css da nuanta mai deschisa in modul intunecat pentru TP-urile care nu ating 6,35:1
// 1.0 G0-e (M-C 14) - termenul Regulamentului (UE) 528/2012 in engleza e „product-type (PT)”: codul salvat ramane „TP2”, in engleza se
// afiseaza „PT2” (ca la regula 0.16, o cheie romaneasca printr-un mapper).
function bioTpShow(id){var s=String(id==null?'':id);return (typeof CFG!=='undefined'&&CFG.lang==='en')?s.replace(/^TP(?=\d)/,'PT'):s}
function _bioTpCls(tp){var k=String(tp||'').toUpperCase();return 'bio-tpd-'+(BIO_PRODUCT_TYPES.some(function(t){return t.id===k})?k:'X')}
// 1.0+ J2a (refacerea vizuala; decizia userului 2, 02.12.2026) - o singura regula pentru starea unui aviz de biocid. O folosesc pagina Biocide
// (starea de pe produs, panoul de avize, dialogul produsului, dialogul avizelor), clopotelul (checkBioAvize) si dashboard-ul („Necesita atentie”).
// Zilele pana la expirare se numara ca la termene (_dlDaysLeft: parseDate + todayStart + Math.round, zile intregi in ziua locala): expirat =
// zile < 0 (din ziua de DUPA data expirarii); expira curand = 0 .. CAL_EVT_EXP_SOON (30), cu ziua a 30-a inclusa, ca in calendar (calEvtClass);
// null = fara data sau data neparsabila. Pana la J2a pagina si clopotelul foloseau new Date(data) (miezul noptii UTC, deci „Expirat” din ziua
// expirarii, de la 02:00 / 03:00) si „acum + 30 de zile”; dashboard-ul dadea deja aceeasi stare ca regula de aici (ziua locala, < azi + 31 de zile).
function bioAvizState(dateExpiry){var d=_dlDaysLeft(dateExpiry);if(d===null)return null;return d<0?'expired':d<=CAL_EVT_EXP_SOON?'soon':'valid'}
// avizul cu data de expirare cea mai noua (comparatie pe sirul AAAA-LL-ZZ, ca pana acum); null fara avize
function bioAvizLatest(avize){return (avize&&avize.length)?avize.reduce(function(a,b){return(b.date_expiry||'')>(a.date_expiry||'')?b:a},avize[0]):null}
// 1.0+ J2b (refacerea vizuala, sistemul J, macheta J1; W1 aprobata de user la 02.12.2026) - pagina Biocide pe clasele sistemului (styles.css,
// sectiunea „Biocide (J2)”), fara culori si marimi scrise in pagina. Calculele, filtrele si datele salvate sunt cele de pana acum; se adauga:
// (a) lista de produse grupata sub tipul ei, cu rand de grup („TP1 · Igiena umana · 3 produse”; lista era deja sortata pe tip, v12.90);
// (b) filtrele rapide pe tip, cu numarul de produse, in locul listei derulante (aceeasi stare, _bioFilters.tp);
// (c) „+ Miscare” pe randul produsului: dialogul de azi (editBio) cu produsul ales;
// (d) banda cu avizele expirate si cele care expira in CAL_EVT_EXP_SOON zile (ultimul aviz al fiecarui produs, bioAvizState, ca pe dashboard),
//     cu „Arata doar acestea” (_bioFilters.aviz); fara niciun astfel de aviz banda lipseste.
// Eticheta tipului e plina, cu codul (bioTpShow: „PT2” in engleza, „TP2” in romana); culoarea ei sta in styles.css (.bio-tpd-TP*), pe ambele teme.
function _bioProdOf(r){return r.product_id?(CFG.biocide_products||[]).find(function(p){return p.id===r.product_id}):null}
function _bioTpLabel(tp,isEN){var t=BIO_PRODUCT_TYPES.find(function(x){return x.id===tp});
  return '<span class="bio-tp '+_bioTpCls(tp)+'"'+(t?' title="'+esc(isEN?t.name_en:t.name)+'"':'')+'>'+(tp?esc(bioTpShow(tp)):'-')+'</span>'}
// starea ultimului aviz al fiecarui produs din catalog: {pid: 'expired'|'soon'|'valid'|null}
function _bioAvizStates(){var o={};(CFG.biocide_products||[]).forEach(function(p){var l=bioAvizLatest(p.avize);o[p.id]=(l&&l.date_expiry)?bioAvizState(l.date_expiry):null});return o}
function _bioAvizBandText(nExp,nSoon,isEN){var d=CAL_EVT_EXP_SOON;
  if(isEN){var e=nExp===1?'1 product authorisation has expired':nExp+' product authorisations have expired';
    if(!nSoon)return e+'.';
    if(!nExp)return (nSoon===1?'1 product authorisation expires':nSoon+' product authorisations expire')+' within '+d+' days.';
    return e+'; '+nSoon+' '+(nSoon===1?'expires':'expire')+' within '+d+' days.'}
  var eR=roNum(nExp,'avize de produs au expirat','aviz de produs a expirat');
  if(!nSoon)return eR+'.';
  if(!nExp)return roNum(nSoon,'avize de produs expira','aviz de produs expira')+' in '+d+' de zile.';
  return eR+'; '+nSoon+' expira in '+d+' de zile.'}
// 1.0+ J2d (F2 de la verificarea lui Fable) - cheia de filtru a unui tip: id-ul din BIO_PRODUCT_TYPES, altfel '_none' („Fara tip”), aceeasi regula
// ca randul de grup („Fara tip de produs”), deci numerele pastilelor se aduna cu „Toate tipurile”
function _bioTpKey(tp){return BIO_PRODUCT_TYPES.some(function(t){return t.id===tp})?tp:'_none'}
function _bioSetTp(tp){_bioFilters.tp=tp;render()}
function _bioAvizOnly(){_bioFilters.aviz=_bioFilters.aviz?'':'alert';render()}
// starea stocului unui produs, dupa cantitate: 0 epuizat, 1 scazut (sub 5), 2 ok; o citesc sumarul si povestea paginii
function bioStockState(q){return q<=0?0:q<5?1:2}
// 1.3 (3, cererea userului, 23.12.2026) - povestea paginii (stBox), in locul cardurilor: stocul ramas, consumul fata de aceleasi luni din anul trecut
// (dataLastMonth pe iesiri), produsele fara stoc. Avizele raman in banda de dedesubt, unde e si filtrul lor. v = {si, intr, ies} ale anului.
async function _bioStoryHTML(allData,v,isEN){
  var E=isEN,y=A.year,cur=esc(CUR),mon=function(x){return fn(Math.round(x))+' '+cur},fin=v.si+v.intr-v.ies,d=Math.round(fin)-Math.round(v.si);
  var val=function(l,t,m){return l.reduce(function(s,r){return s+(r.type===t&&(+r.month||0)<=m?(+r.value_lei||0):0)},0)};
  var mx=dataLastMonth(allData,y,function(r){return r.type==='iesire'})||dataLastMonth(allData,y);
  var prev=(await ga('biocide')).filter(function(r){return r.year===y-1}),perP=mx?periodLabel(1,mx)+' '+(y-1):'',iP=mx?val(prev,'intrare',mx):0,eP=mx?val(prev,'iesire',mx):0;
  // stocul pe produs, ca in sumar: miscarile anului + produsele din catalog fara nicio miscare
  var G={};(CFG.biocide_products||[]).forEach(function(p){G[p.id]={n:p.name||p.id,q:0,u:p.unit,v:0,c:0,i:0}});
  allData.forEach(function(r){var k=r.product_id||'name:'+(r.product_name||'—'),g=G[k]||(G[k]={n:r.product_id?rBioProd(r.product_id):(r.product_name||'—'),q:0,u:r.unit,v:0,c:0,i:0}),w=+r.value_lei||0;
    if(r.type==='iesire'){g.c+=w;g.v-=w}else if(r.type==='intrare'){g.i+=w;g.v+=w}else if(r.type==='stoc_initial')g.v+=w;
    g.q+=(r.type==='iesire'?-1:(r.type==='intrare'||r.type==='stoc_initial')?1:0)*(+r.quantity||0)});
  var L=Object.keys(G).map(function(k){return {k:k,n:G[k].n,q:G[k].q,u:G[k].u,s:bioStockState(G[k].q)}}),out=L.filter(function(x){return x.s===0}),low=L.filter(function(x){return x.s===1});
  var ls=function(l,cls){return stList(l.map(function(x){return [x.n,'','bioSumarFocus('+_jsArg(x.k)+')']}),cls,E,E?['products','product']:['produse','produs'])};
  var P=[];
  P.push((E?'Consumption: ':'Consumul: ')+'<b>'+mon(v.ies)+'</b>'+(mx?(E?' in ':' in ')+periodLabel(1,mx)+' '+y:'')+(eP>0?' ('+mon(eP)+' in '+perP+')':'')+
    (E?'; receipts: ':'; intrarile: ')+'<b>'+mon(v.intr)+'</b>'+(iP>0?' ('+mon(iP)+' in '+perP+')':'')+'.');
  if(+CFG.biocide_budget>0){var u=v.ies/CFG.biocide_budget*100;
    P.push((E?'Of the '+mon(CFG.biocide_budget)+' budget for the year, ':'Din bugetul anului, '+mon(CFG.biocide_budget)+', s-a consumat ')+stW(u>100?'al':'b',stPct(v.ies,+CFG.biocide_budget))+(E?' has been used.':'.'))}
  if(out.length)P.push((E?'Out of stock: ':'Fara stoc: ')+ls(out,'al')+'.');
  if(low.length)P.push((E?'Running low, fewer than 5 units left: ':'Pe terminate, sub 5 unitati: ')+ls(low,'wn')+'.');
  if(!out.length&&!low.length)P.push(stW('ok',E?(L.length===1?'The product is in stock':'All '+L.length+' products are in stock'):(L.length===1?'Produsul are stoc':'Toate cele '+roNum(L.length,'produse')+' au stoc'))+'.');
  // 1.4: lista care se deschide din fiecare cifra (cifra.js); g = campul din G (v stocul, c consumul, i intrarile), in valoare
  var foc=function(k){return 'bioSumarFocus('+_jsArg(k)+')'},pw=E?['products','product']:['produse','produs'],first=E?'by product; tap one to see its movements':'pe produse; apasa pe unul ca sa-i vezi miscarile';
  var byP=function(g){return cfBars(Object.keys(G).filter(function(k){return Math.abs(G[k][g])>=0.005}).map(function(k){return {l:G[k].n,n:G[k][g],go:foc(k)}}).sort(function(a,b){return b.n-a.n}),{own:1,w:pw,fmt:function(x){return fn(Math.round(x))+' '+CUR}})};
  var v2=function(x){return fnd(x,2)};
  return stBox({title:(E?'Biocide stock: ':'Stocul de biocide: ')+stW('b',mon(fin))+(d===0?(E?', the same as at the start of the year':', cat la inceputul anului')
      :(E?', '+fn(Math.abs(d))+(d>0?' more':' less')+' than at the start of the year':', cu '+fn(Math.abs(d))+(d>0?' mai mult':' mai putin')+' decat la inceputul anului')),
    paras:P,figs:[
    {v:fn(Math.round(fin)),l:cur+(E?', closing stock':', stoc final'),sub:(E?'opening stock ':'stoc initial ')+mon(v.si),
      open:function(){return {t:cfHow(fn(Math.round(fin))+' '+CUR),s:first,h:cfCalc([{v:v2(v.si),l:E?'opening stock':'stoc initial'},'+',{v:v2(v.intr),l:E?'receipts':'intrari'},'−',{v:v2(v.ies),l:E?'consumption':'consum'},'=',{v:v2(fin),l:CUR+(E?', closing stock':', stoc final')}])+byP('v')}}},
    {v:fn(Math.round(v.ies)),l:cur+(E?', consumption':', consum'),sub:eP>0?mon(eP)+' in '+perP:'',
      open:v.ies>0&&function(){return {t:E?'What was used, '+fn(Math.round(v.ies))+' '+CUR:'Ce s-a consumat, '+fn(Math.round(v.ies))+' '+CUR,s:first,h:byP('c')}}},
    {v:fn(Math.round(v.intr)),l:cur+(E?', receipts':', intrari'),sub:iP>0?mon(iP)+' in '+perP:'',
      open:v.intr>0&&function(){return {t:E?'What was received, '+fn(Math.round(v.intr))+' '+CUR:'Ce a intrat, '+fn(Math.round(v.intr))+' '+CUR,s:first,h:byP('i')}}},
    {v:out.length+low.length,l:E?'products out of stock or low':'produse fara stoc sau pe terminate',st:out.length?'al':low.length?'wn':'',sub:(E?'of '+L.length:'din '+L.length),
      open:out.length+low.length>0&&function(){var M=out.concat(low);return {t:E?M.length+' '+(M.length===1?'product':'products')+' to order':roNum(M.length,'produse de comandat','produs de comandat'),s:E?'out of stock first, then the ones running low':'intai cele fara stoc, apoi cele pe terminate',
        h:cfRows(M.map(function(x){return {go:_cfJs(foc(x.k),1),b:x.n,c:x.s?(E?'running low':'pe terminate'):(E?'out of stock':'fara stoc'),d:fn(x.q)+' '+bioUnitLabel(x.u||''),st:x.s?'wn':'al'}}))}}}]});
}
async function rBio(el){
  var isEN=CFG.lang==='en';
  const allData=(await ga('biocide')).filter(r=>r.year===A.year);
  const bf=_bioFilters;
  const _avSt=_bioAvizStates();
  const _avAlert=function(pid){var s=pid?_avSt[pid]:null;return s==='expired'||s==='soon'};
  const data=allData.filter(r=>{
    if(bf.type&&r.type!==bf.type)return false;
    if(bf.month&&r.month!==+bf.month)return false;
    // v12.90 — filtru pe categoria TP (produs): citeste prioritar din catalog, fallback la record
    if(bf.tp){
      var prodRec=r.product_id?(CFG.biocide_products||[]).find(p=>p.id===r.product_id):null;
      var tpRec=(prodRec&&prodRec.product_type)||r.product_type||'';
      if(_bioTpKey(tpRec)!==bf.tp)return false;
    }
    // 1.0+ J2b (W1 d) - „Arata doar acestea”: produsele cu ultimul aviz expirat sau care expira curand
    if(bf.aviz&&!_avAlert(r.product_id))return false;
    if(bf.search){
      // v12.83: fuzzy search pe nume + cod intern + lot + cod EU TP + producator/distribuitor
      const q=bf.search.toLowerCase();
      const prod=r.product_id?(CFG.biocide_products||[]).find(p=>p.id===r.product_id):null;
      const haystack=[
        r.product_id?rBioProd(r.product_id):r.product_name||'',
        prod?(prod.code||''):'',
        prod?(prod.manufacturer||''):'',
        prod?(prod.distributor||''):'',
        prod?(prod.product_type||''):'',
        r.lot||'',
        r.product_type||''
      ].join(' ').toLowerCase();
      // Multi-term search: each space-separated term must match
      var terms=q.split(/\s+/).filter(Boolean);
      if(!terms.every(function(t){return haystack.includes(t)}))return false;
    }
    return true;
  });
  // KPI-urile de sus folosesc allData (an intreg), nu datele filtrate — sumarul ramane stabil
  const si=allData.filter(b=>b.type==='stoc_initial').reduce((s,b)=>s+(+b.value_lei||0),0);
  const intr=allData.filter(b=>b.type==='intrare').reduce((s,b)=>s+(+b.value_lei||0),0);
  const ies=allData.filter(b=>b.type==='iesire').reduce((s,b)=>s+(+b.value_lei||0),0);
  let h=allData.length?await _bioStoryHTML(allData,{si:si,intr:intr,ies:ies},isEN):'';
  // 1.0+ J2b (W1 d) - banda avizelor: ultimul aviz al fiecarui produs, expirat sau care expira in CAL_EVT_EXP_SOON zile
  var nAvExp=0,nAvSoon=0;Object.keys(_avSt).forEach(function(k){if(_avSt[k]==='expired')nAvExp++;else if(_avSt[k]==='soon')nAvSoon++});
  if(nAvExp||nAvSoon)h+='<div class="bio-band '+(nAvExp?'al':'av')+'"><span class="bio-band-t">'+_bioAvizBandText(nAvExp,nAvSoon,isEN)+'</span>'+
    '<button class="btn bo bsm" onclick="_bioAvizOnly()">'+(bf.aviz?(isEN?'Show all':'Arata toate'):(isEN?'Show only these':'Arata doar acestea'))+'</button></div>';
  // Filter bar
  h+='<div class="ac-filters bio-filters">'+
    (isEN?'<input type="text" placeholder="Search name / code / lot / PT / manufacturer..." value="':'<input type="text" placeholder="Cauta nume / cod / lot / TP / producator..." value="')+esc(bf.search)+(isEN?'" id="bio-search" oninput="_bioFilters.search=this.value;_renderKeepFocus()" title="Fuzzy search: you can search for several terms separated by spaces" class="bio-search">':'" id="bio-search" oninput="_bioFilters.search=this.value;_renderKeepFocus()" title="Fuzzy search: se poate cauta dupa mai multi termeni separati cu spatii" class="bio-search">')+
    (isEN?'<select onchange="_bioFilters.type=this.value;render()" title="Filter by movement type (opening stock / receipt / issue)">':'<select onchange="_bioFilters.type=this.value;render()" title="Filtru dupa tipul miscarii (stoc initial / intrare / iesire)">')+
      (isEN?'<option value="">All movements</option><option value="stoc_initial"':'<option value="">Toate miscarile</option><option value="stoc_initial"')+(bf.type==='stoc_initial'?' selected':'')+(isEN?'>Opening stock</option><option value="intrare"':'>Stoc initial</option><option value="intrare"')+(bf.type==='intrare'?' selected':'')+(isEN?'>Receipt</option><option value="iesire"':'>Intrare</option><option value="iesire"')+(bf.type==='iesire'?' selected':'')+(isEN?'>Issue</option></select>':'>Iesire</option></select>')+
    '<select onchange="_bioFilters.month=this.value;render()">'+
      (isEN?'<option value="">All months</option>':'<option value="">Toate lunile</option>')+MO.map((m,i)=>'<option value="'+(i+1)+'"'+(bf.month===(i+1)+''?' selected':'')+'>'+m+'</option>').join('')+'</select>'+
    '<button class="btn bo bsm" onclick="_bioFilters={search:\'\',type:\'\',month:\'\',tp:\'\',aviz:\'\'};render()">'+(isEN?'Clear filters':'Scoate filtrele')+'</button>'+
  '</div>';
  // 1.0+ J2b (W1 b) - filtrele rapide pe tip (in locul listei derulante), cu numarul de produse din catalog; tipurile fara produs nu apar
  (function(){
    var cnt={},tot=0;(CFG.biocide_products||[]).forEach(function(p){var t=_bioTpKey(p.product_type||'');cnt[t]=(cnt[t]||0)+1;tot++});
    var items=[{id:'',label:isEN?'All types':'Toate tipurile',n:tot,onclick:"_bioSetTp('')"}];
    BIO_PRODUCT_TYPES.forEach(function(t){if(!cnt[t.id]&&bf.tp!==t.id)return;
      items.push({id:t.id,label:esc(bioTpShow(t.id))+' · '+esc(isEN?t.name_en:t.name),n:cnt[t.id]||0,onclick:"_bioSetTp('"+t.id+"')",title:isEN?t.desc_en:t.desc})});
    if(cnt._none||bf.tp==='_none')items.push({id:'_none',label:isEN?'No type':'Fara tip',n:cnt._none||0,onclick:"_bioSetTp('_none')"});
    h+='<div class="bio-tp-pills">'+tabBar(items,bf.tp||'','pill','tb-inline')+'</div>';
  })();
  h+='<div class="act-row">'+
      (isEN?'<button class="btn bo bsm" onclick="bioExpandAll()">Expand all</button>':'<button class="btn bo bsm" onclick="bioExpandAll()">Deschide toate</button>')+
      (isEN?'<button class="btn bo bsm" onclick="bioCollapseAll()">Collapse all</button>':'<button class="btn bo bsm" onclick="bioCollapseAll()">Inchide toate</button>')+
    '<span class="act-sp"></span>'+
    // v0.13 - la dreapta, ca pe toate paginile: importul, exportul (ghidul), apoi actiunea principala
      (isEN?'<button class="btn bs" onclick="importBiocideBalanceExcel()" title="Import stock balance XLSX">'+ico('upload')+'Import stock balance (Excel)</button>':'<button class="btn bs" onclick="importBiocideBalanceExcel()" title="Import balanta stocuri XLSX">'+ico('upload')+'Importa balanta (Excel)</button>')+
      // v0.15 EU - ghidul e scris pe ordinul romanesc de biocide; in editia EU e ascuns (decizia userului b5)
      ((methodOf('biocideGuide')===false)?'':(isEN?'<button class="btn bw" onclick="genGhidBiocideOpenWizard()" title="Generate a printable A4 HTML biocide usage guide">'+ico('file-text')+'Biocide guide</button>':'<button class="btn bw" onclick="genGhidBiocideOpenWizard()" title="Genereaza ghid utilizare biocide HTML imprimabil A4">'+ico('file-text')+'Ghidul de biocide</button>'))+
      (isEN?'<button class="btn bp" onclick="editBio()">+ Add movement</button>':'<button class="btn bp" onclick="editBio()">+ Adauga miscare</button>')+
  '</div>';
  // Grupeaza pe produs
  const groups={};
  data.forEach(function(r){
    const key=r.product_id||('name:'+(r.product_name||'—'));
    if(!groups[key])groups[key]={pid:r.product_id||null,pname:r.product_id?rBioProd(r.product_id):(r.product_name||'—'),rows:[]};
    groups[key].rows.push(r);
  });
  // v13.17 - Include si produsele din catalog care NU au miscari inca (apar ca produse goale, fara records)
  // Inainte: pagina arata "Nicio inregistrare" cand user crea produse in catalog dar fara miscari.
  // Filtreaza produse din catalog dupa filter bar (TP, search) - sa fie consistent cu records filtrate.
  if(!bf.type&&!bf.month){ // doar daca nu sunt filtre care exclud explicit produsele fara miscari
    (CFG.biocide_products||[]).forEach(function(p){
      if(groups[p.id])return; // are deja miscari, skip
      // Aplica filtru TP daca activ
      if(bf.tp&&_bioTpKey(p.product_type||'')!==bf.tp)return;
      if(bf.aviz&&!_avAlert(p.id))return;   // 1.0+ J2b (W1 d)
      // Aplica filtru search daca activ (nume + cod + producator + distribuitor + TP)
      if(bf.search){
        var q=bf.search.toLowerCase();
        var hay=[p.name||'',p.code||'',p.manufacturer||'',p.distributor||'',p.product_type||''].join(' ').toLowerCase();
        var terms=q.split(/\s+/).filter(Boolean);
        if(!terms.every(function(t){return hay.indexOf(t)>=0}))return;
      }
      groups[p.id]={pid:p.id,pname:p.name||p.id,rows:[]};
    });
  }
  // v12.97 - TABEL SUMAR STOCURI (deasupra cards, sortabil, color-coded status)
  // v12.100 - Construire date sumar din TOATE records-urile (nu doar filtrate) cand _bioSumarShowAll=true.
  // Toggle prin buton in header - default arata toate produsele indiferent de filtre.
  function _bioBuildSumar(){
    var srcGroups=groups; // default = filtrate
    if(_bioSumarShowAll){
      // Reconstruieste grupurile din ALL DATA (an curent intreg, fara filtre)
      srcGroups={};
      allData.forEach(function(r){
        var key=r.product_id||('name:'+(r.product_name||'—'));
        if(!srcGroups[key])srcGroups[key]={pid:r.product_id||null,pname:r.product_id?rBioProd(r.product_id):(r.product_name||'—'),rows:[]};
        srcGroups[key].rows.push(r);
      });
    }
    return Object.keys(srcGroups).map(function(key){
      var g=srcGroups[key];
      var prod=g.pid?(CFG.biocide_products||[]).find(function(p){return p.id===g.pid}):null;
      var tp=(prod&&prod.product_type)||(g.rows[0]&&g.rows[0].product_type)||'';
      var um=bioUnitLabel((prod&&prod.unit)||(g.rows[0]&&g.rows[0].unit)||'');
      var siQ=g.rows.filter(function(r){return r.type==='stoc_initial'}).reduce(function(s,r){return s+(+r.quantity||0)},0);
      var inQ=g.rows.filter(function(r){return r.type==='intrare'}).reduce(function(s,r){return s+(+r.quantity||0)},0);
      var outQ=g.rows.filter(function(r){return r.type==='iesire'}).reduce(function(s,r){return s+(+r.quantity||0)},0);
      var stoc=siQ+inQ-outQ;
      // 1.0+ J2b - starea stocului ca pastila de stare (.bdg-r / -a / -g), cifra in cerneala starii (.bio-st-*)
      var so=bioStockState(stoc),stCls=['r','a','g'][so],status=so===0?(isEN?'Out of stock':'Epuizat'):so===1?(isEN?'Low':'Scazut'):'OK';
      return {key:key,pname:g.pname,pid:g.pid,tp:tp,um:um,stoc:stoc,nMisc:g.rows.length,status:status,stCls:stCls,statusOrder:so};
    });
  }
  // Helper-i declarati inainte de folosire (evitam dependent hoisting in async block)
  var _tpNumExt=function(tp){var n=parseInt(String(tp||'').replace(/^TP/i,''));return isNaN(n)?999:n};
  var _sumArrow=function(k){return _bioSumSort.key===k?(_bioSumSort.dir==='asc'?' ▲':' ▼'):''};
  var sumar=_bioBuildSumar();
  // Sortare dupa _bioSumSort
  sumar.sort(function(a,b){
    var k=_bioSumSort.key,dir=_bioSumSort.dir==='asc'?1:-1;
    var va,vb;
    if(k==='tp'){va=_tpNumExt(a.tp);vb=_tpNumExt(b.tp)}
    else if(k==='stoc'||k==='nMisc'||k==='status'){va=k==='status'?a.statusOrder:a[k];vb=k==='status'?b.statusOrder:b[k]}
    else{va=String(a[k]||'').toLowerCase();vb=String(b[k]||'').toLowerCase()}
    if(va<vb)return -1*dir;
    if(va>vb)return 1*dir;
    return 0;
  });
  // Header inteligent: count per status
  var nEpuizat=sumar.filter(function(s){return s.statusOrder===0}).length;
  var nScazut=sumar.filter(function(s){return s.statusOrder===1}).length;
  var nOK=sumar.filter(function(s){return s.statusOrder===2}).length;
  var summaryHeaderText=(isEN?'STOCK SUMMARY ('+sumar.length+' products)':'SUMAR STOCURI ('+sumar.length+' produse)')+
    (nEpuizat>0?(isEN?' • <span class="bio-st-r">'+nEpuizat+' out of stock</span>':' • <span class="bio-st-r">'+nEpuizat+' epuizat'+(nEpuizat>1?'e':'')+'</span>'):'')+
    (nScazut>0?' • <span class="bio-st-a">'+nScazut+(isEN?' below threshold</span>':' sub prag</span>'):'')+
    (nOK>0?' • <span class="bio-st-g">'+nOK+' OK</span>':'');
  // v12.100 - toggle filtrate vs toate (default = toate, ignora filtrele de mai sus)
  var hasActiveFilter=!!(bf.search||bf.type||bf.month||bf.tp||bf.aviz);
  var toggleBtn=hasActiveFilter?(isEN?'<button class="btn bo bsm" onclick="event.stopPropagation();event.preventDefault();bioSumarToggle()" style="margin-left:10px" title="Switch between all products and only those in the active filter">':'<button class="btn bo bsm" onclick="event.stopPropagation();event.preventDefault();bioSumarToggle()" style="margin-left:10px" title="Comuta intre toate produsele si doar cele din filtrul activ">')+(_bioSumarShowAll?(isEN?'Show filtered products only':'Arata doar produsele filtrate'):(isEN?'Show all products':'Arata toate produsele'))+'</button>':'';
  var modeLabel=hasActiveFilter?(_bioSumarShowAll?(isEN?'<span class="bio-note">(ignores filters)</span>':'<span class="bio-note">(ignora filtrele)</span>'):(isEN?'<span class="bio-note av">(filtered only)</span>':'<span class="bio-note av">(doar filtrate)</span>')):'';
  if(sumar.length>0){
    h+='<details class="pn bio-sum"'+(_bioSumarOpen?' open':'')+' ontoggle="bioSumarToggleOpen(event)">'+
      '<summary class="bio-sum-h">'+
        '<span class="bio-chev">▾</span>'+summaryHeaderText+modeLabel+toggleBtn+
        (isEN?'<span class="bio-sum-hint">click a row for details</span>':'<span class="bio-sum-hint">click rand pentru detalii</span>')+
      '</summary>'+
      '<div class="bio-sum-box">'+
        '<table class="dt">'+
        '<thead><tr>'+
          (isEN?'<th class="ac-sortable" onclick="bioSortSumar(\'pname\')">Product':'<th class="ac-sortable" onclick="bioSortSumar(\'pname\')">Produs')+_sumArrow('pname')+'</th>'+
          '<th class="ac-sortable bio-c-tp" onclick="bioSortSumar(\'tp\')">'+(isEN?'PT':'TP')+_sumArrow('tp')+'</th>'+
          (isEN?'<th class="ac-sortable num" onclick="bioSortSumar(\'stoc\')">Stock':'<th class="ac-sortable num" onclick="bioSortSumar(\'stoc\')">Stoc')+_sumArrow('stoc')+'</th>'+
          (isEN?'<th>Unit</th>':'<th>UM</th>')+
          '<th class="ac-sortable bio-c-st" onclick="bioSortSumar(\'status\')">Status'+_sumArrow('status')+'</th>'+
          (isEN?'<th class="ac-sortable num" onclick="bioSortSumar(\'nMisc\')">Movements':'<th class="ac-sortable num" onclick="bioSortSumar(\'nMisc\')">Miscari')+_sumArrow('nMisc')+'</th>'+
        '</tr></thead><tbody>';
    sumar.forEach(function(s){
      // v12.99 - dataset attribute in loc de inline JSON.stringify (sigur la nume produs cu apostroafe / ghilimele)
      var keyAttr=String(s.key||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
      h+='<tr data-bio-sumar-key="'+keyAttr+'" onclick="bioSumarFocus(this.dataset.bioSumarKey)" class="bio-sum-r">'+
        '<td class="bio-pn">'+esc(s.pname)+'</td>'+
        '<td>'+_bioTpLabel(s.tp,isEN)+'</td>'+
        '<td class="num bio-st-'+s.stCls+'">'+fn(s.stoc)+'</td>'+
        '<td class="bio-muted">'+esc(s.um||'-')+'</td>'+
        '<td class="bio-c-st"><span class="bdg bdg-'+s.stCls+'">'+s.status+'</span></td>'+
        '<td class="num bio-muted">'+s.nMisc+'</td>'+
      '</tr>';
    });
    h+='</tbody></table></div></details>';
  }
  // v12.90 — sortare prioritara pe TP (TP1 < TP2 < TP4 < TP14 < TP18 < TP22 < fara-TP), apoi alfabetic
  const _tpOf=function(g){
    var prod=g.pid?(CFG.biocide_products||[]).find(function(p){return p.id===g.pid}):null;
    return (prod&&prod.product_type)||(g.rows[0]&&g.rows[0].product_type)||'';
  };
  const _tpNum=function(tp){var n=parseInt(String(tp||'').replace(/^TP/i,''));return isNaN(n)?999:n};
  const groupKeys=Object.keys(groups).sort(function(a,b){
    var tpA=_tpOf(groups[a]),tpB=_tpOf(groups[b]);
    var dA=_tpNum(tpA),dB=_tpNum(tpB);
    if(dA!==dB)return dA-dB;
    return groups[a].pname.localeCompare(groups[b].pname);
  });
  if(groupKeys.length===0){
    // 0.34 (54) - fara filtru: actiunea si capitolul din manual
    var _bes=isEN?'<div class="pn"><div class="pb"><div class="es"><p>No biocide records'+(bf.search||bf.type||bf.month||bf.tp||bf.aviz?' matching the selected filters':'')+'.</p></div></div></div>':'<div class="pn"><div class="pb"><div class="es"><p>Nicio inregistrare biocide'+(bf.search||bf.type||bf.month||bf.tp||bf.aviz?' cu filtrele selectate':'')+'.</p></div></div></div>';
    h+=(bf.search||bf.type||bf.month||bf.tp||bf.aviz)?_bes:esAct(_bes,{label:(isEN?'New entry':'Inregistrare'),onclick:'editBio()'},'biocide');
    el.innerHTML=h;return;
  }
  // Cand exista filtre active, extinde automat toate grupurile ca userul sa vada imediat rezultatele
  const forceExpand=!!(bf.search||bf.type||bf.month||bf.tp||bf.aviz);
  // 0.34 (54) - produse definite, dar nicio miscare in an: caseta mica deasupra listei de produse
  if(!allData.length&&!forceExpand)h+='<div class="pn"><div class="pb">'+emptyState((isEN?'No biocide movement recorded for ':'Nicio miscare de biocide inregistrata pentru ')+A.year+'.',
    {label:(isEN?'New entry':'Inregistrare'),onclick:'editBio()'},'biocide',null,'es-sm')+'</div></div>';
  // 1.0+ J2b (W1 a) - cate produse are fiecare tip in lista afisata (randul de grup)
  var _grpN={};groupKeys.forEach(function(k){var t=_tpOf(groups[k]);_grpN[t]=(_grpN[t]||0)+1});
  var _grpCur=null;
  h+='<div class="pn bio-list"><div class="pb">';
  // 1.0+ J2a - starea avizului vine din bioAvizState (ziua locala, CAL_EVT_EXP_SOON); now / soon de aici (new Date, UTC) au iesit
  groupKeys.forEach(function(k){
    const g=groups[k];const rows=g.rows;
    // Cantitati
    const gSiQ=rows.filter(function(r){return r.type==='stoc_initial'}).reduce(function(s,r){return s+(+r.quantity||0)},0);
    const gInQ=rows.filter(function(r){return r.type==='intrare'}).reduce(function(s,r){return s+(+r.quantity||0)},0);
    const gOutQ=rows.filter(function(r){return r.type==='iesire'}).reduce(function(s,r){return s+(+r.quantity||0)},0);
    const gFinalQ=gSiQ+gInQ-gOutQ;
    // Valori
    const gSi=rows.filter(function(r){return r.type==='stoc_initial'}).reduce(function(s,r){return s+(+r.value_lei||0)},0);
    const gIn=rows.filter(function(r){return r.type==='intrare'}).reduce(function(s,r){return s+(+r.value_lei||0)},0);
    const gOut=rows.filter(function(r){return r.type==='iesire'}).reduce(function(s,r){return s+(+r.value_lei||0)},0);
    const gFinal=gSi+gIn-gOut;
    const expanded=forceExpand||!!_bioExpanded[k];
    const pidx=g.pid?(CFG.biocide_products||[]).findIndex(function(p){return p.id===g.pid}):-1;
    const prod=pidx>=0?CFG.biocide_products[pidx]:null;
    // v12.87 — FIX: TP/UM citite prioritar din CATALOG produs (nu din rows[0])
    // Altfel, dupa edit TP in catalog, card-ul afisa inca TP vechi din records
    // v12.88 — defensiv: rows.length===0 edge case (produs orfan)
    const firstRow=rows.length>0?rows[0]:{};
    const tp=(prod&&prod.product_type)||firstRow.product_type||'';
    const um=bioUnitLabel((prod&&prod.unit)||firstRow.unit||'');
    // 1.0+ J2b (W1 a) - randul de grup la primul produs al fiecarui tip
    if(tp!==_grpCur){_grpCur=tp;
      var _tpo=BIO_PRODUCT_TYPES.find(function(t){return t.id===tp});var _gn=_grpN[tp]||0;
      h+='<div class="bio-grp">'+_bioTpLabel(tp,isEN)+'<span class="bio-grp-t">'+(_tpo?' · '+esc(isEN?_tpo.name_en:_tpo.name):(isEN?' · No product type':' · Fara tip de produs'))+
        ' · '+(isEN?_gn+(_gn===1?' product':' products'):roNum(_gn,'produse','produs'))+'</span></div>';
    }
    // v12.76 — Aviz panel ca <details> dropdown: compact cand inchis (status + nr latest), tabel editabil la expand
    var latestAviz=null,avizStatus='',avizIco='',avizStCls='';
    if(prod&&prod.avize&&prod.avize.length>0){
      latestAviz=bioAvizLatest(prod.avize);
      if(latestAviz.date_expiry){
        var _avSt1=bioAvizState(latestAviz.date_expiry);
        if(_avSt1==='expired'){avizStatus=(isEN?'Expired ':'Expirat ')+fmtDate(latestAviz.date_expiry);avizStCls='r';avizIco=ico('triangle-alert')}
        else if(_avSt1==='soon'){avizStatus=(isEN?'Expires ':'Expira ')+fmtDate(latestAviz.date_expiry);avizStCls='a';avizIco=ico('hourglass')}
        else{avizStatus=(isEN?'\u2713 Valid until ':'\u2713 Valabil pana la ')+fmtDate(latestAviz.date_expiry);avizStCls='g'}
      } else {avizStatus=isEN?'no expiry date':'fara data expirare';avizStCls='m'}
    }
    // Compact summary line (vizibil cand dropdown-ul e inchis)
    var avizSummaryLine='';
    if(latestAviz){
      avizSummaryLine='<span class="bio-st-'+avizStCls+' bio-b">'+avizIco+esc(avizStatus)+'</span>'+
        (latestAviz.nr||latestAviz.number?(isEN?'<span class="bio-note">No.: <strong>':'<span class="bio-note">Nr: <strong>')+esc(latestAviz.nr||latestAviz.number)+'</strong></span>':'')+
        (prod.avize.length>1?'<span class="bio-note">(+'+(prod.avize.length-1)+(isEN?' older)</span>':' vechi)</span>'):'');
    } else {
      avizSummaryLine=(isEN?'<span class="bio-muted bio-i">No authorisation registered</span>':'<span class="bio-muted bio-i">Fara aviz inregistrat</span>');
    }
    // Dropdown Avize
    var avizPanel='<details class="bio-sec">'+
      '<summary class="bio-sec-h">'+
        ico('clipboard-list','solo')+
        (isEN?'<strong>Product authorisations</strong>':'<strong>Avize produs</strong>')+
        '<span class="bio-sec-s">'+avizSummaryLine+'</span>'+
        (g.pid?'<button class="btn bo bsm" onclick="event.preventDefault();event.stopPropagation();bioAddAviz('+_jsArg(g.pid)+(isEN?')">+ Add authorisation</button>':')">+ Adauga aviz</button>'):'')+
        (isEN?'<span class="bio-muted">\u25BE edit</span>':'<span class="bio-muted">\u25BE editare</span>')+
      '</summary>'+
      '<div class="bio-sec-b">';
    if(!prod||!prod.avize||prod.avize.length===0){
      avizPanel+=isEN?'<div class="bio-muted bio-i">No authorisation registered'+(prod?' — add one with the “+ Add authorisation” button above':'')+'</div>':'<div class="bio-muted bio-i">Niciun aviz inregistrat'+(prod?' — adauga prin butonul „+ Adauga aviz" de mai sus':'')+'</div>';
    } else {
      avizPanel+='<table class="bio-mini">'+
        (isEN?'<tr><th>Authorisation No.</th><th>Issued</th><th>Expiry</th><th>Status</th><th></th></tr>':'<tr><th>Nr. Aviz</th><th>Emitere</th><th>Expirare</th><th>Status</th><th></th></tr>');
      prod.avize.forEach(function(a,ai){
        var stat='\u2014';
        if(a.date_expiry){var _avSt2=bioAvizState(a.date_expiry);
          stat=_avSt2==='expired'?(isEN?'<span class="bio-st-r bio-b">'+ico('triangle-alert')+'Expired</span>':'<span class="bio-st-r bio-b">'+ico('triangle-alert')+'Expirat</span>'):_avSt2==='soon'?(isEN?'<span class="bio-st-a bio-b">'+ico('hourglass')+'Expiring soon</span>':'<span class="bio-st-a bio-b">'+ico('hourglass')+'Expira curand</span>'):(isEN?'<span class="bio-st-g">\u2713 Valid</span>':'<span class="bio-st-g">\u2713 Valabil</span>');
        }
        avizPanel+='<tr>'+
          '<td><input class="bio-in bio-in-nr" value="'+esc(a.nr||a.number||'')+(isEN?'" placeholder="No." onchange="CFG.biocide_products[':'" placeholder="Nr." onchange="CFG.biocide_products[')+pidx+'].avize['+ai+'].nr=this.value;saveCfg()"></td>'+
          '<td><input class="bio-in" type="date" value="'+esc(a.date_issued||'')+'" onchange="_bioAvizDate(this,'+pidx+','+ai+',\'date_issued\')" onblur="_bioAvizDateBlur(this,'+pidx+','+ai+',\'date_issued\')"></td>'+
          '<td><input class="bio-in" type="date" value="'+esc(a.date_expiry||'')+'" onchange="_bioAvizDate(this,'+pidx+','+ai+',\'date_expiry\')" onblur="_bioAvizDateBlur(this,'+pidx+','+ai+',\'date_expiry\')"></td>'+
          '<td>'+stat+'</td>'+
          '<td><button class="bio-icobtn bio-del" onclick="if(confirm(\''+_M('Stergi acest aviz?')+'\')){CFG.biocide_products['+pidx+'].avize.splice('+ai+(isEN?',1);saveCfg();render()}" title="Delete authorisation">'+ico('trash-2','solo')+'</button></td>':',1);saveCfg();render()}" title="Sterge aviz">'+ico('trash-2','solo')+'</button></td>')+
          '</tr>';
      });
      avizPanel+='</table>';
    }
    avizPanel+='</div></details>';
    // v12.77 — Balanta compacta (dropdown) + Stoc Actual vizibil in header
    const umLabel=esc(um||'');
    var _bc=function(lbl,q,v,cur){return '<div class="bio-bal-c'+(cur?' cur':'')+'"><div class="bio-bal-l">'+lbl+'</div><div class="bio-bal-v">'+fn(q)+' <span class="bio-bal-u">'+umLabel+'</span></div><div class="bio-bal-m">'+fn(Math.round(v))+' '+esc(CUR)+'</div></div>'};
    var balancePanel='<details class="bio-sec">'+
      '<summary class="bio-sec-h">'+
        ico('chart-column','solo')+
        (isEN?'<strong>Detailed balance</strong>':'<strong>Balanta detaliata</strong>')+
        (isEN?'<span class="bio-sec-s bio-muted">Opening stock '+fn(gSiQ)+' + Receipts '+fn(gInQ)+' \u2212 Issues '+fn(gOutQ)+' = '+fn(gFinalQ)+' '+umLabel+'</span>':'<span class="bio-sec-s bio-muted">Stoc initial '+fn(gSiQ)+' + Intrari '+fn(gInQ)+' \u2212 Iesiri '+fn(gOutQ)+' = '+fn(gFinalQ)+' '+umLabel+'</span>')+
        (isEN?'<span class="bio-muted">\u25BE details</span>':'<span class="bio-muted">\u25BE detalii</span>')+
      '</summary>'+
      '<div class="bio-bal">'+
        _bc(isEN?'OPENING STOCK':'STOC INITIAL',gSiQ,gSi)+'<span class="bio-bal-op">+</span>'+
        _bc(isEN?'RECEIPTS':'INTRARI',gInQ,gIn)+'<span class="bio-bal-op">\u2212</span>'+
        _bc(isEN?'ISSUES':'IESIRI',gOutQ,gOut)+'<span class="bio-bal-op">=</span>'+
        _bc(isEN?'CURRENT STOCK':'STOC ACTUAL',gFinalQ,gFinal,true)+
      '</div>';
    // v12.84 — Miscari lunare mutate IN dropdown Balanta (era sub produs, separat)
    const sortedRowsBio=rows.slice().sort(function(a,b){return(+a.month||0)-(+b.month||0)});
    balancePanel+='<div class="bio-sec-b bio-mov">'+
      (isEN?'<div class="bio-sub">MONTHLY MOVEMENTS</div>':'<div class="bio-sub">MISCARI LUNARE</div>')+
      (isEN?'<table class="dt"><thead><tr><th>#</th><th>Month</th><th>Type</th><th>Lot</th><th class="num">Qty</th><th class="num">Value</th><th>Actions</th></tr></thead><tbody>':'<table class="dt"><thead><tr><th>#</th><th>Luna</th><th>Tip</th><th>Lot</th><th class="num">Cant.</th><th class="num">Valoare</th><th>Actiuni</th></tr></thead><tbody>');
    if(sortedRowsBio.length===0){balancePanel+=(isEN?'<tr><td colspan="7" class="bio-empty-row">No movements recorded</td></tr>':'<tr><td colspan="7" class="bio-empty-row">Nicio miscare inregistrata</td></tr>')}
    else sortedRowsBio.forEach(function(r,i){
      // v12.88 — guard r.id: daca e undefined, afisam rand fara butoane ca sa evitam editBio(undefined)/delRec(undefined)
      var hasId=r.id!=null&&r.id!=='';
      var actions=hasId
        ?'<button onclick="editBio('+_jsArg(r.id)+(isEN?')" title="Edit">&#9998;</button><button onclick="delRec(\'biocide\',':')" title="Editare">&#9998;</button><button onclick="delRec(\'biocide\',')+_jsArg(r.id)+(isEN?')" title="Delete">'+ico('trash-2','solo')+'</button>':')" title="Sterge">'+ico('trash-2','solo')+'</button>')
        :(isEN?'<span title="Record without ID — open the editor manually to correct it" class="bio-st-r">'+ico('triangle-alert','solo')+'</span>':'<span title="Inregistrare fara ID — deschide editor manual pentru a o corecta" class="bio-st-r">'+ico('triangle-alert','solo')+'</span>');
      balancePanel+='<tr><td>'+(i+1)+'</td><td>'+(r.month?MO[r.month-1]:'')+'</td>'+
        '<td><span class="bdg '+(r.type==='intrare'?'bdg-g':r.type==='iesire'?'bdg-a':'bdg-b')+'">'+(r.type==='stoc_initial'?(isEN?'Opening stock':'Stoc initial'):r.type==='intrare'?(isEN?'Receipt':'Intrare'):(isEN?'Issue':'Iesire'))+'</span></td>'+
        '<td class="bio-muted">'+esc(r.lot||'')+'</td>'+
        '<td class="num">'+fn(r.quantity)+'</td>'+
        '<td class="num">'+fn(Math.round((r.value_lei||0)*100)/100)+'</td>'+
        '<td class="act">'+actions+'</td></tr>';
    });
    balancePanel+='</tbody></table></div></details>';
    // v12.82 — Documente PRODUS (din CFG.biocide_products[i].documents) + fallback agregare records vechi (pentru migratie)
    var docsAgg={};BIO_ATT_TYPES.forEach(function(t){docsAgg[t.key]=[]});
    var totalProdDocs=0;
    if(prod&&prod.documents){
      BIO_ATT_TYPES.forEach(function(t){
        (prod.documents[t.key]||[]).forEach(function(f,fi){docsAgg[t.key].push({file:f,src:'product',fi:fi,pid:prod.id,key:t.key})});
      });
      BIO_ATT_TYPES.forEach(function(t){totalProdDocs+=(prod.documents[t.key]||[]).length});
    }
    // Legacy atasamente pe records — afisate DOAR daca produsul nu are inca documente produs (migratie pending)
    var legacyCount=0;
    rows.forEach(function(r){BIO_ATT_TYPES.forEach(function(t){legacyCount+=(_getBioAttFiles(r,t.key)||[]).length})});
    if(totalProdDocs===0&&legacyCount>0){
      rows.forEach(function(r){
        BIO_ATT_TYPES.forEach(function(t){
          var files=_getBioAttFiles(r,t.key);
          files.forEach(function(f,fi){docsAgg[t.key].push({file:f,src:'record',recId:r.id,fi:fi,key:t.key,month:r.month,type:r.type})});
        });
      });
    }
    var totalDocs=0;BIO_ATT_TYPES.forEach(function(t){totalDocs+=docsAgg[t.key].length});
    var docsPanel='';
    if(totalDocs>0||prod){
      var docSummary=BIO_ATT_TYPES.map(function(t){var c=docsAgg[t.key].length;return '<span class="bio-b">'+t.icon+' '+(isEN?t.label_en:t.label)+' ('+c+')</span>'}).join(' \u00B7 ');
      var migHint=totalProdDocs===0&&legacyCount>0?(isEN?'<span class="bio-note av">'+ico('triangle-alert')+'legacy — run migration</span>':'<span class="bio-note av">'+ico('triangle-alert')+'legacy — ruleaza migratie</span>'):'';
      docsPanel='<details class="bio-sec">'+
        '<summary class="bio-sec-h">'+
          ico('paperclip','solo')+
          (isEN?'<strong>Product documents</strong>':'<strong>Documente produs</strong>')+
          '<span class="bio-sec-s">'+docSummary+migHint+'</span>'+
          (isEN?'<span class="bio-muted">\u25BE manage</span>':'<span class="bio-muted">\u25BE gestioneaza</span>')+
        '</summary>'+
        '<div class="bio-sec-b">';
      // v13.20 - banner migratie SUS, mai prominent, sa atraga atentia inainte de a vedea documentele individuale
      if(legacyCount>0&&prod){
        docsPanel+='<div class="bio-legacy">'+
          ico('triangle-alert','solo')+
          '<div class="bio-legacy-t">'+
            (isEN?'<div class="bio-legacy-h">Old documents on movements (legacy): ':'<div class="bio-legacy-h">Documente vechi pe miscari (legacy): ')+legacyCount+'</div>'+
            (isEN?'<div>The documents are attached to each movement separately (the old way). Click to move them to product level (deduplicated) - cleaner and easier to manage.</div>':'<div>Documentele apar pe fiecare miscare individual (vechiul mod). Click pentru a le muta la nivel de produs (deduplicat) - rezultat mai curat si mai usor de gestionat.</div>')+
          '</div>'+
          '<button class="btn bo bsm" style="white-space:nowrap" onclick="bioMigrateDocsToProduct('+_jsArg(prod.id)+(isEN?')">'+ico('refresh-cw')+'Move to product</button>':')">'+ico('refresh-cw')+'Muta la produs</button>')+
        '</div>';
      }
      BIO_ATT_TYPES.forEach(function(t){
        var items=docsAgg[t.key];
        docsPanel+='<div class="bio-doc">'+
          '<div class="bio-doc-h">'+
            '<span>'+t.icon+' '+(isEN?t.label_en:t.label)+' ('+items.length+')</span>'+
            (prod?'<button class="btn bo bsm" style="margin-left:auto" onclick="bioAddProductDoc('+_jsArg(prod.id)+','+_jsArg(t.key)+(isEN?')">+ Add</button>':')">+ Adauga</button>'):'')+
          '</div>';
        if(items.length===0){docsPanel+=(isEN?'<div class="bio-muted bio-i">(no documents)</div>':'<div class="bio-muted bio-i">(niciun document)</div>')}
        else items.forEach(function(it){
          if(it.src==='product'){
            docsPanel+='<div class="bio-doc-r">'+
              '<span class="bio-doc-n" title="'+esc(it.file.name)+'">'+esc(it.file.name)+'</span>'+
              '<button class="bio-icobtn" onclick="bioViewProductDoc('+_jsArg(it.pid)+','+_jsArg(it.key)+','+(+it.fi)+(isEN?')" title="View">'+ico('eye','solo')+'</button>':')" title="Vizualizeaza">'+ico('eye','solo')+'</button>')+
              '<button class="bio-icobtn" onclick="bioDownloadProductDoc('+_jsArg(it.pid)+','+_jsArg(it.key)+','+(+it.fi)+(isEN?')" title="Download">'+ico('download','solo')+'</button>':')" title="Descarca">'+ico('download','solo')+'</button>')+
              '<button class="bio-icobtn bio-del" onclick="bioDeleteProductDoc('+_jsArg(it.pid)+','+_jsArg(it.key)+','+(+it.fi)+(isEN?')" title="Delete">'+ico('trash-2','solo')+'</button>':')" title="Sterge">'+ico('trash-2','solo')+'</button>')+
              '</div>';
          } else { // src=record (legacy)
            var src=(it.type==='intrare'?(isEN?'Receipt ':'Intrare '):it.type==='iesire'?(isEN?'Issue ':'Iesire '):(isEN?'Opening stock ':'Stoc initial '))+(it.month?MO[it.month-1]:'');
            docsPanel+='<div class="bio-doc-r legacy">'+
              '<span class="bio-doc-n" title="'+esc(it.file.name)+'">'+esc(it.file.name)+' <span class="bio-st-a">('+src+' — legacy)</span></span>'+
              '<button class="bio-icobtn" onclick="bioViewAttByRec('+_jsArg(it.recId)+','+_jsArg(it.key)+','+(+it.fi)+(isEN?')" title="View">'+ico('eye','solo')+'</button>':')" title="Vizualizeaza">'+ico('eye','solo')+'</button>')+
              '<button class="bio-icobtn" onclick="bioDownloadAttByRec('+_jsArg(it.recId)+','+_jsArg(it.key)+','+(+it.fi)+(isEN?')" title="Download">'+ico('download','solo')+'</button>':')" title="Descarca">'+ico('download','solo')+'</button>')+
              '</div>';
          }
        });
        docsPanel+='</div>';
      });
      // v13.20 - banner-ul de migratie a fost mutat SUS (deasupra documentelor) pentru vizibilitate
      docsPanel+='</div></details>';
    }
    // 1.0+ J2b - capul produsului: neutru (fara gradientul in culoarea tipului, v12.90), eticheta tipului plina, „+ Miscare” (W1 c) si editarea
    var tpName=(BIO_PRODUCT_TYPES.find(function(t){return t.id===tp})||{})[isEN?'name_en':'name']||'';
    h+='<div data-bio-key="'+esc(k)+'" class="bio-card'+(expanded?' open':'')+'">';
    h+='<div onclick="bioToggleProd(this.parentElement.dataset.bioKey)" class="bio-ph"'+(expanded?'':svRid(rows))+'>';
    h+='<span class="bio-chev">'+ico(expanded?'chevron-down':'chevron-right','solo')+'</span>';
    h+='<strong class="bio-ph-name">'+esc(g.pname)+'</strong>';
    if(tp)h+='<span title="'+esc(tpName)+'" class="bio-tp '+_bioTpCls(tp)+'">'+esc(bioTpShow(tp))+'</span>';
    // 1.0+ J2e (hotararea userului, 03.12.2026; DESIGN_SISTEM_J §13, W1 e) - starea avizului si pe randul inchis, doar expirat sau care expira
    // curand: pastila de stare cu simbolul ei, din bioAvizState (ca banda, cardul deschis si dashboard-ul); valabil = nimic; data in title
    if(avizStCls==='r'||avizStCls==='a')h+='<span class="bdg bdg-'+avizStCls+' bio-ph-av" title="'+esc(avizStatus)+'">'+avizIco+
      (avizStCls==='r'?(isEN?'Authorisation expired':'Aviz expirat'):(isEN?'Authorisation expiring soon':'Aviz expira curand'))+'</span>';
    if(um)h+=(isEN?'<span class="bio-ph-chip">Unit: ':'<span class="bio-ph-chip">UM: ')+esc(um)+'</span>';
    h+='<span class="bio-ph-chip">'+rows.length+(isEN?' movements</span>':' miscari</span>');
    h+=(isEN?'<span class="bio-ph-stock">Stock: ':'<span class="bio-ph-stock">Stoc: ')+fn(gFinalQ)+' '+umLabel+'</span>';
    // 1.0+ J2b (W1 c) - miscare noua pentru acest produs: dialogul de azi, cu produsul ales
    if(g.pid)h+='<button class="btn bo bsm" onclick="event.stopPropagation();editBio(null,'+_jsArg(g.pid)+')">'+(isEN?'+ Add movement':'+ Adauga miscare')+'</button>';
    // v12.79 — edit pencil pentru proprietati produs (doar daca are product_id)
    if(g.pid)h+='<button onclick="event.stopPropagation();bioEditProduct('+_jsArg(g.pid)+(isEN?')" title="Edit product properties (name, PT, unit, manufacturer)" class="bio-icobtn bio-ph-edit">&#9998;</button>':')" title="Editeaza proprietati produs (nume, TP, UM, producator)" class="bio-icobtn bio-ph-edit">&#9998;</button>');
    h+='</div>';
    // v12.84 — Panelele (Avize/Documente/Balanta) apar DOAR cand produsul e expandat (▼).
    // Balanta include in dropdown-ul sau KPI grid + tabel MISCARI LUNARE (mutat din bloc separat).
    if(expanded){
      h+=avizPanel;
      if(docsPanel)h+=docsPanel;
      h+=balancePanel;
    }
    h+='</div>';
  });
  h+='</div></div>';
  el.innerHTML=h;
}
var _editBioRec=null;
function _renderBioAvizeInDialog(prodId){
  if(!prodId)return '';
  var isEN=CFG.lang==='en';
  const pidx=CFG.biocide_products.findIndex(p=>p.id===prodId);
  if(pidx<0)return '';
  const p=CFG.biocide_products[pidx];
  const avize=p.avize||[];
  // 1.0+ J2a - starea avizului: bioAvizState
  let h='<div class="biod-mt12-pt12-bt1_solid_varbrd"><div class="biod-dflex-aicenter-g8-mb8"><label class="biod-fs13-b700-cneutral">'+(isEN?'Product approvals':'Avize produs')+'</label>'+
    '<button class="btn bo bsm" onclick="addBioAviz('+pidx+');editBio(_editBioRec?.id)">+ '+(isEN?'Add approval':'Adauga aviz')+'</button></div>';
  if(avize.length===0)h+='<div class="biod-fs11-ctxtL">'+(isEN?'No approvals registered':'Niciun aviz inregistrat')+'</div>';
  else{
    h+='<table class="dt biod-fs11"><thead><tr><th>'+(isEN?'Approval No.':'Nr. Aviz')+'</th><th>'+(isEN?'Issued':'Emitere')+'</th><th>'+(isEN?'Expiry':'Expirare')+'</th><th>Status</th><th>&#215;</th></tr></thead><tbody>';
    avize.forEach(function(a,ai){
      var status='—';if(a.date_expiry){var _avSt3=bioAvizState(a.date_expiry);status=_avSt3==='expired'?'<span class="biod-calarm-b700">'+(isEN?'Expired':'Expirat')+'</span>':_avSt3==='soon'?'<span class="biod-cwarnink-b700">'+(isEN?'Expiring soon':'Expira curand')+'</span>':'<span class="biod-cok">'+(isEN?'Valid':'Valabil')+'</span>'}
      h+='<tr><td><input value="'+esc(a.nr||'')+(isEN?'" placeholder="Authorisation No." onchange="CFG.biocide_products[':'" placeholder="Nr. aviz" onchange="CFG.biocide_products[')+pidx+'].avize['+ai+'].nr=this.value;saveCfg()" class="biod-bd1_solid_varbrd-r4-p3_6-fs11-w90"></td>'+
        '<td><input type="date" value="'+esc(a.date_issued||'')+'" onchange="_bioAvizDate(this,'+pidx+','+ai+',\'date_issued\',null,\'save\')" onblur="_bioAvizDateBlur(this,'+pidx+','+ai+',\'date_issued\',null,\'save\')" class="biod-bd1_solid_varbrd-r4-p3_6-fs11"></td>'+
        '<td><input type="date" value="'+esc(a.date_expiry||'')+'" onchange="_bioAvizDate(this,'+pidx+','+ai+',\'date_expiry\',null,\'save\')" onblur="_bioAvizDateBlur(this,'+pidx+','+ai+',\'date_expiry\',null,\'save\')" class="biod-bd1_solid_varbrd-r4-p3_6-fs11"></td>'+
        '<td>'+status+'</td>'+
        '<td class="act"><button onclick="CFG.biocide_products['+pidx+'].avize.splice('+ai+(isEN?',1);saveCfg();editBio(_editBioRec?.id)" title="Delete authorisation">'+ico('trash-2','solo')+'</button></td></tr>':',1);saveCfg();editBio(_editBioRec?.id)" title="Sterge aviz">'+ico('trash-2','solo')+'</button></td></tr>');
    });
    h+='</tbody></table>';
  }
  h+='</div>';return h;
}
// v12.83 — Dialog rapid creare produs in catalog, din editBio. Dupa salvare, revine la editBio cu produsul preselectat.
function bioQuickAddProduct(){
  var isEN=CFG.lang==='en';
  var tpOpts=BIO_PRODUCT_TYPES.map(function(t){return '<option value="'+t.id+'">'+esc(bioTpShow(t.id))+' — '+(isEN?t.name_en:t.name)+'</option>'}).join('');
  var umList=['buc','flacon','bidon','cutie','tablete','L','mL','kg','g'];
  var umOpts=umList.map(function(u){return '<option value="'+u+'">'+esc(bioUnitLabel(u))+'</option>'}).join('');
  // Pre-fill from f-prod-custom daca user scrisese acolo ceva
  var prefilled='';try{var el=document.getElementById('f-prod-custom');if(el&&el.value)prefilled=el.value}catch(e){}
  var h=(isEN?'<div class="biod-fs13"><p class="biod-fs11-ctxtL-mb10">Create a new product in the catalogue. After saving you return to the current movement with the product preselected.</p>':'<div class="biod-fs13"><p class="biod-fs11-ctxtL-mb10">Creare produs nou in catalog. Dupa salvare te intorci la miscarea curenta cu produsul preselectat.</p>')+
    (isEN?'<div class="fr"><div class="fg"><label>Name *</label><input id="bqap-name" value="':'<div class="fr"><div class="fg"><label>Denumire *</label><input id="bqap-name" value="')+esc(prefilled)+(isEN?'" class="biod-w100p-p6_10-bd1_solid_varbrd-r6" placeholder="e.g. ALCHOSEPT"></div></div>':'" class="biod-w100p-p6_10-bd1_solid_varbrd-r6" placeholder="Ex: ALCHOSEPT"></div></div>')+
    (isEN?'<div class="fr biod-mt8"><div class="fg"><label>Internal code</label><input id="bqap-code" class="biod-w100p-p6_10-bd1_solid_varbrd-r6" placeholder="ALCH-001"></div>':'<div class="fr biod-mt8"><div class="fg"><label>Cod intern</label><input id="bqap-code" class="biod-w100p-p6_10-bd1_solid_varbrd-r6" placeholder="ALCH-001"></div>')+
    '<div class="fg"><label>'+(isEN?'PT':'TP')+'</label><select id="bqap-tp" class="biod-w100p-p6_10-bd1_solid_varbrd-r6">'+tpOpts+'</select></div>'+
    (isEN?'<div class="fg biod-xw120"><label>Unit</label><select id="bqap-um" class="biod-w100p-p6_10-bd1_solid_varbrd-r6">':'<div class="fg biod-xw120"><label>UM</label><select id="bqap-um" class="biod-w100p-p6_10-bd1_solid_varbrd-r6">')+umOpts+'</select></div></div>'+
    (isEN?'<div class="fr biod-mt8"><div class="fg"><label>Manufacturer</label><input id="bqap-mfr" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div>':'<div class="fr biod-mt8"><div class="fg"><label>Producator</label><input id="bqap-mfr" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div>')+
    (isEN?'<div class="fg"><label>Distributor</label><input id="bqap-dist" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>':'<div class="fg"><label>Distribuitor</label><input id="bqap-dist" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>')+
    (isEN?'<div class="ib inf biod-mt10-fs11"><span>'+ico('paperclip')+'You add the documents (BPR authorisation, technical data sheet, SDS) later from the product card → click <strong>&#9998;</strong> in the header.</span></div>':'<div class="ib inf biod-mt10-fs11"><span>'+ico('paperclip')+'Documentele (Aviz BPR, Fisa tehnica, SDS) le adaugi ulterior din cardul de produs → click <strong>&#9998;</strong> din header.</span></div>')+
  '</div>';
  // Save current editBio record state (qty, val, type, month, lot)
  _bioRecSnapshot=_editBioRec?JSON.parse(JSON.stringify(_editBioRec)):{};
  // v13.97 (G-27c) - si valorile TASTATE in formularul de miscare (existau doar in DOM si se pierdeau)
  try{['f-qty','f-val','f-tp','f-mo','f-lot','f-um','f-bio-mfr','f-bio-dist','f-bio-ptype'].forEach(function(id){var el=document.getElementById(id);if(el)_bioRecSnapshot['_dom_'+id]=el.value})}catch(e){}
  openM(isEN?'+ New catalogue product':'+ Produs nou in catalog',h,
    (isEN?'<button class="btn bp" onclick="bioQuickAddProductSave()">Save</button>':'<button class="btn bp" onclick="bioQuickAddProductSave()">Salveaza</button>')+
    (isEN?'<button class="btn bo" onclick="bioQuickAddProductCancel()">Cancel</button>':'<button class="btn bo" onclick="bioQuickAddProductCancel()">Anuleaza</button>'));
  attachDirtyTracking();
  setTimeout(function(){var el=document.getElementById('bqap-name');if(el)el.focus()},100);
}
var _bioRecSnapshot=null;
async function bioQuickAddProductSave(){
  var isEN=CFG.lang==='en';
  var v=function(id){var el=document.getElementById(id);return el?el.value.trim():''};
  var name=v('bqap-name');if(!name){alert(_M('Numele produsului este obligatoriu.'));return}
  if((CFG.biocide_products||[]).some(function(p){return(p.name||'').toLowerCase()===name.toLowerCase()})){
    alert(_Mf('Produsul „{n}" exista deja in catalog.',{n:name}));return;
  }
  var pid=(typeof genId==='function'?genId('bp'):'bp_'+Date.now());
  var newProd={id:pid,name:name,code:v('bqap-code'),product_type:v('bqap-tp'),unit:v('bqap-um'),manufacturer:v('bqap-mfr'),distributor:v('bqap-dist'),avize:[],documents:{aviz:[],fisa_tehnica:[],sds:[],alte_doc:[]}};
  // v12.91 — auto-populare din template (daca numele matchuieste un produs RO cunoscut)
  var tpl=_matchBioTemplate(name,newProd.product_type);
  var applied=tpl?_applyBioTemplate(newProd,tpl):0;
  if(!CFG.biocide_products)CFG.biocide_products=[];
  CFG.biocide_products.push(newProd);
  await saveCfg();
  closeM();
  // Re-open editBio cu record-ul restaurat + produs preselectat
  var snap=_bioRecSnapshot;_bioRecSnapshot=null;
  if(snap){snap.product_id=pid;snap.product_name=name;if(!snap.product_type)snap.product_type=newProd.product_type;if(!snap.unit)snap.unit=newProd.unit;_editBioRec=snap}
  await editBio(snap&&snap.id);_bioApplySnapshot(snap);   // v13.97 (G-27c) produsul preselectat + valorile tastate
  if(typeof showToast==='function')showToast(isEN?'Product “'+name+'” added'+(applied>0?' (protocol pre-filled from template)':''):'Produs „'+name+'" adaugat'+(applied>0?' (protocol pre-populat din template RO)':''));
}
// v13.97 (G-27c) - editBio reincarca inregistrarea din baza (sau creeaza una goala), deci snapshot-ul se
// pune inapoi DUPA randare: produsul ales si valorile tastate inainte de „+ Produs nou".
function _bioApplySnapshot(snap){
  if(!snap)return;
  try{
    Object.keys(snap).forEach(function(k){if(k.indexOf('_dom_')!==0)return;var el=document.getElementById(k.slice(5));if(el&&snap[k]!==undefined&&snap[k]!=='')el.value=snap[k]});
    if(snap.product_id){var ps=document.getElementById('f-prod');if(ps){ps.value=snap.product_id;ps.dispatchEvent(new Event('change'))}}
    // v0.10 - campul de produs liber e ascuns implicit: daca snapshot-ul l-a completat, se arata
    var pc=document.getElementById('f-prod-custom');if(pc&&pc.value){pc.style.display='';var pl=document.getElementById('f-prod-custom-lnk');if(pl)pl.style.display='none'}
  }catch(e){console.warn('[CPIAAM] bioApplySnapshot',e)}
}
function bioQuickAddProductCancel(){
  closeM();
  var snap=_bioRecSnapshot;_bioRecSnapshot=null;
  if(snap){_editBioRec=snap;editBio(snap.id).then(function(){_bioApplySnapshot(snap)})}
}
function bioProdChanged(){
  const sel=document.getElementById('f-prod');if(!sel||!sel.value)return;
  const prod=CFG.biocide_products.find(p=>p.id===sel.value);if(!prod)return;
  const mfr=document.getElementById('f-bio-mfr'),dist=document.getElementById('f-bio-dist');
  if(mfr&&!mfr.value&&prod.manufacturer)mfr.value=prod.manufacturer;
  if(dist&&!dist.value&&prod.distributor)dist.value=prod.distributor;
}
// 1.0+ J2b (W1 c) - pid: miscare noua pentru un produs ales din lista („+ Miscare” pe randul produsului); restul dialogului e cel de azi
async function editBio(id,pid){
  const isEN=CFG.lang==='en';
  // v12.93 - FIX: id poate fi number (records vechi) sau string (records noi via genId).
  // Strict equal === esua pentru records migrate (id number) vs onclick stringify (id string).
  let r=id!=null?(await ga('biocide')).find(x=>String(x.id)===String(id)):{year:A.year,type:'iesire',month:new Date().getMonth()+1};
  if(id!=null&&r)_editRemember('biocide',r);   // v13.98
  if(!r)r={year:A.year,type:'iesire',month:new Date().getMonth()+1};
  if(id==null&&pid)r.product_id=pid;
  _editBioRec=r;
  const selProd=r.product_id||'';
  const prods=CFG.biocide_products.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===selProd?' selected':'')+'>'+esc(sn(p))+'</option>').join('');
  // v12.82 — Documentele NU se mai ataseaza pe miscare. Se gestioneaza la nivel de produs.
  // Afisam un info box cu instructiuni si legacy warning daca mai exista atasamente pe acest record.
  var legacyAtt=0;if(r.attachments)BIO_ATT_TYPES.forEach(function(t){legacyAtt+=(_getBioAttFiles(r,t.key)||[]).length});
  // v13.5 - wrap text intr-un singur span ca flex sa nu rupa text-ul (.ib are display:flex care trata strong-urile ca flex items separate)
  var attHtml='<div class="ib inf biod-mt14-fs11"><span class="biod-f1">'+
    (isEN?'<strong>'+ico('paperclip')+'Documents</strong> — attachments (BPR authorisation, technical data sheet, SDS, other) are now managed at <strong>product</strong> level (click &#9998; on the card header in the list). Once for all movements of the same product.':'<strong>'+ico('paperclip')+'Documente</strong> — atasamentele (Aviz BPR, Fisa tehnica, SDS, alte) se gestioneaza acum la nivel de <strong>produs</strong> (click &#9998; pe header-ul cardului din lista). O singura data pentru toate miscarile aceluiasi produs.')+
    (legacyAtt>0?'<div class="biod-mt6-p6_8-bgwarnbg-bd1_solid_varcwa"><strong>'+ico('triangle-alert')+legacyAtt+(isEN?' legacy document(s) on this movement.</strong> Run the migration from the product card to move them.</div>':' document(e) legacy pe aceasta miscare.</strong> Ruleaza migrarea din cardul de produs pentru a le muta.</div>'):'')+
  '</span></div>';
  openM(id?(isEN?'Edit':'Editare'):(isEN?'New entry':'Inregistrare Noua'),
    (isEN?'<div class="fr"><div class="fg"><label>Product</label>':'<div class="fr"><div class="fg"><label>Produs</label>')+
      '<div class="biod-dflex-g6-aistretch">'+
        (isEN?'<select id="f-prod" onchange="bioProdChanged()" class="biod-f1"><option value="">— Select product —</option>':'<select id="f-prod" onchange="bioProdChanged()" class="biod-f1"><option value="">— Selecteaza produs —</option>')+prods+'</select>'+
        (isEN?'<button class="btn bo bsm biod-wsnowrap" onclick="bioQuickAddProduct()" title="Create a new product in the catalogue">+ Add product</button>':'<button class="btn bo bsm biod-wsnowrap" onclick="bioQuickAddProduct()" title="Creeaza produs nou in catalog">+ Adauga produs</button>')+
      '</div>'+
      // v0.10 - campul de text liber (produs in afara catalogului) sta ascuns in spatele unui link; apare deschis doar cand
      // miscarea are deja un astfel de produs. Inainte erau trei cai vizibile de a alege produsul, deci produse duplicate.
      (function(){var cust=CFG.biocide_products.find(p=>p.id===(r.product_id||r.product_name))?'':(r.product_name||'');
        return '<div class="biod-mt4"><a href="#" id="f-prod-custom-lnk" style="font-size:11px;'+(cust?'display:none':'')+'" onclick="this.style.display=\'none\';var c=document.getElementById(\'f-prod-custom\');c.style.display=\'\';c.focus();return false">'+(isEN?'Product not in the catalogue? Type its name':'Produs care nu e in catalog? Scrie-i numele')+'</a>'+
        (isEN?'<input id="f-prod-custom" placeholder="or enter a new product manually" value="':'<input id="f-prod-custom" placeholder="sau introdu manual un produs nou" value="')+esc(cust)+'" style="font-size:11px;'+(cust?'':'display:none')+'"></div></div>'})()+
    (isEN?'<div class="fg"><label>Unit</label><input id="f-um" value="':'<div class="fg"><label>UM</label><input id="f-um" value="')+esc(r.unit||'')+(isEN?'" placeholder="pcs 0.5L"></div></div>':'" placeholder="buc 0.5L"></div></div>')+
    (isEN?'<div class="fr3"><div class="fg"><label>Type</label><select id="f-tp"><option value="stoc_initial" ':'<div class="fr3"><div class="fg"><label>Tip</label><select id="f-tp"><option value="stoc_initial" ')+(r.type==='stoc_initial'?'selected':'')+(isEN?'>Opening stock</option><option value="intrare" ':'>Stoc initial</option><option value="intrare" ')+(r.type==='intrare'?'selected':'')+(isEN?'>Receipt</option><option value="iesire" ':'>Intrare</option><option value="iesire" ')+(r.type==='iesire'?'selected':'')+(isEN?'>Issue</option></select></div>':'>Iesire</option></select></div>')+
    (isEN?'<div class="fg"><label>Month</label><select id="f-mo"><option value="">—</option>':'<div class="fg"><label>Luna</label><select id="f-mo"><option value="">—</option>')+moOpts(r.month)+'</select></div>'+
    '<div class="fg"><label>Lot</label><input id="f-lot" value="'+esc(r.lot||'')+'"></div></div>'+
    (isEN?'<div class="fr"><div class="fg"><label>Quantity</label><input type="number" step="0.01" id="f-qty" value="':'<div class="fr"><div class="fg"><label>Cantitate</label><input type="number" step="0.01" id="f-qty" value="')+esc(r.quantity||'')+'"></div>'+
    (isEN?'<div class="fg"><label>Value (':'<div class="fg"><label>Valoare (')+esc(CUR)+')</label><input type="number" step="0.01" id="f-val" value="'+esc(r.value_lei||'')+'"></div></div>'+
    (isEN?'<div class="fr3"><div class="fg"><label>Manufacturer</label><input id="f-bio-mfr" value="':'<div class="fr3"><div class="fg"><label>Producator</label><input id="f-bio-mfr" value="')+esc(r.manufacturer||'')+(isEN?'" list="dl-bio-mfr" placeholder="Manufacturer"></div>':'" list="dl-bio-mfr" placeholder="Producator"></div>')+
    (isEN?'<div class="fg"><label>Distributor</label><input id="f-bio-dist" value="':'<div class="fg"><label>Distribuitor</label><input id="f-bio-dist" value="')+esc(r.distributor||'')+(isEN?'" list="dl-bio-dist" placeholder="Distributor"></div>':'" list="dl-bio-dist" placeholder="Distribuitor"></div>')+
    (isEN?'<div class="fg"><label>Product type (EU)</label><select id="f-bio-ptype"><option value="">— Not selected —</option>':'<div class="fg"><label>Tip produs (EU)</label><select id="f-bio-ptype"><option value="">— Neselectat —</option>')+BIO_PRODUCT_TYPES.map(function(t){return '<option value="'+t.id+'"'+(r.product_type===t.id?' selected':'')+' title="'+esc(isEN?t.desc_en:t.desc)+'">'+esc(t.id)+' — '+esc(isEN?t.name_en:t.name)+'</option>'}).join('')+'</select></div></div>'+
    '<datalist id="dl-bio-mfr">'+[...new Set(CFG.biocide_products.map(p=>p.manufacturer).filter(Boolean))].map(v=>'<option value="'+esc(v)+'">').join('')+'</datalist>'+
    '<datalist id="dl-bio-dist">'+[...new Set(CFG.biocide_products.map(p=>p.distributor).filter(Boolean))].map(v=>'<option value="'+esc(v)+'">').join('')+'</datalist>'+
    _renderBioAvizeInDialog(selProd)+attHtml,
  // v13.62 - id-ul se interpola neincadrat in ghilimele. Mişcarile create de importul Excel
  // au id string (genId('bio')), deci onclick devenea saveBio(bio_a1b2c3…) → ReferenceError:
  // butonul „Salveaza" nu facea nimic, fara niciun mesaj, iar corectura userului se pierdea.
  // Butonul de editare din tabel trimitea deja id-ul corect, cu JSON.stringify.
  (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button><button class="btn bp" onclick="saveBio(':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button><button class="btn bp" onclick="saveBio(')+_jsArg(id||null)+(isEN?')">Save</button>':')">Salveaza</button>'));
  if(id==null&&pid)bioProdChanged();   // producatorul si distribuitorul din catalog, ca la alegerea din lista
  setTimeout(()=>attachDirtyTracking(),50);
}
// Normalize attachments: old format (single object) → array
function _getBioAttFiles(r,key){
  if(!r||!r.attachments||!r.attachments[key])return [];
  const v=r.attachments[key];
  if(Array.isArray(v))return v;
  return [v]; // backward compat: single object → array of 1
}
function _migrateBioAtt(r,key){
  if(!r.attachments)r.attachments={};
  const v=r.attachments[key];
  if(v&&!Array.isArray(v))r.attachments[key]=[v]; // migrate single→array
  if(!r.attachments[key])r.attachments[key]=[];
}
function uploadBioAttModal(key){
  if(!_editBioRec||!_editBioRec.id)return;
  const inp=document.createElement('input');inp.type='file';inp.accept='.pdf,.doc,.docx,.jpg,.png,.jpeg';inp.multiple=true;
  inp.onchange=async e=>{const files=Array.from(e.target.files);if(!files.length)return;
    _migrateBioAtt(_editBioRec,key);
    for(const f of files){
      if(f.size>10*1024*1024){alert(_Mf('Fisierul {n} depaseste 10MB.',{n:f.name}));continue}
      if(!_attDirHandle){
        alert(CFG.lang==='en'?'Please configure the attachments folder first.\nGo to: Configure > Files & Backup > Storage Attachments > Choose folder':'Configureaza mai intai folderul de atasamente.\nMergi la: Configurare > Fisiere si backup > Stocare Atasamente > Alege folder atasamente');
        return;
      }
      const idx=_editBioRec.attachments[key].length;
      try{const ext=f.name.split('.').pop()||'bin';
        const fname='bio_'+JSON.stringify(_editBioRec.id)+'_'+key+'_'+idx+'_'+Date.now()+'.'+ext;
        await attWriteFile('biocide',fname,f);
        _editBioRec.attachments[key].push({name:f.name,type:f.type,size:f.size,filename:fname,on_disk:true});
      }catch(err){errAlert(err,'Nu am putut salva fisierul atasat.','Could not save the attached file.');return}
    }
    await pt('biocide',_editBioRec);editBio(_editBioRec.id)};inp.click();
}
function removeBioAttModal(key,idx){
  if(!_editBioRec||!_editBioRec.id||!_editBioRec.attachments)return;
  if(!confirm(CFG.lang==='en'?'Delete attached document?':'Stergi documentul atasat?'))return;
  _migrateBioAtt(_editBioRec,key);
  const att=_editBioRec.attachments[key][idx];
  if(att&&att.on_disk&&att.filename)attDeleteFile('biocide',att.filename);
  _editBioRec.attachments[key].splice(idx,1);
  pt('biocide',_editBioRec).then(()=>editBio(_editBioRec.id));
}
function downloadBioAttModal(key,idx){
  if(!_editBioRec||!_editBioRec.attachments)return;
  const files=_getBioAttFiles(_editBioRec,key);
  const att=files[idx];if(!att)return;
  if(att.on_disk&&att.filename){
    attReadFile('biocide',att.filename).then(file=>saveAs(file,att.name)).catch(()=>alert(_M('Nu pot citi fisierul de pe disc.')));return;
  }
  if(att.data){const a=document.createElement('a');a.href=att.data;a.download=att.name;a.click()}
}
// v13.19 - helper: deschide blob/URL in tab nou. Fereastra e deschisa SYNC in user gesture
// (evita blocarea de pop-up). Apoi async populam location-ul cand fisierul e gata.
function _bioOpenInNewTab(promiseOrUrl){
  // Deschidem fereastra IMEDIAT (sync, user gesture - browser-ul nu blocheaza)
  var w=window.open('about:blank','_blank');
  if(!w){alert(_M('Browser-ul a blocat fereastra noua. Permite pop-up-uri pentru aceasta aplicatie si reincearca.'));return}
  if(typeof promiseOrUrl==='string'){w.location=promiseOrUrl;return}
  // Promise care returneaza URL string sau blob
  promiseOrUrl.then(function(res){
    if(!res){w.close();return}
    var url=typeof res==='string'?res:URL.createObjectURL(res);
    w.location=url;
  }).catch(function(e){
    try{w.close()}catch(_){}
    alert(_Mf('Nu pot citi fisierul: {e}',{e:(e&&e.message||e)}));
  });
}
function viewBioAttModal(key,idx){
  if(!_editBioRec||!_editBioRec.attachments)return;
  const files=_getBioAttFiles(_editBioRec,key);
  const att=files[idx];if(!att)return;
  if(att.on_disk&&att.filename){_bioOpenInNewTab(attReadFile('biocide',att.filename));return}
  if(att.data)_bioOpenInNewTab(att.data);
}
// v12.79 — view/download standalone (din dropdown „Documente produs", fara sa deschida record-ul)
function bioViewAttByRec(recId,key,idx){
  // v13.19 - sync user gesture: deschide fereastra imediat, populeaza async dupa
  var w=window.open('about:blank','_blank');
  if(!w){alert(_M('Browser-ul a blocat fereastra noua. Permite pop-up-uri pentru aceasta aplicatie.'));return}
  (async()=>{
    try{
      var rec=(await ga('biocide')).find(function(r){return r.id===recId});
      if(!rec){w.close();return alert(_M('Inregistrarea nu mai exista.'))}
      var att=(_getBioAttFiles(rec,key)||[])[idx];
      if(!att){w.close();return alert(_M('Fisierul nu mai este disponibil.'))}
      if(att.on_disk&&att.filename){var f=await attReadFile('biocide',att.filename);w.location=URL.createObjectURL(f);return}
      if(att.data){w.location=att.data;return}
      w.close();
    }catch(e){try{w.close()}catch(_){}errAlert(e,'Nu am putut deschide fisierul.','Could not open the file.')}
  })();
}
async function bioDownloadAttByRec(recId,key,idx){
  try{var rec=(await ga('biocide')).find(function(r){return r.id===recId});if(!rec)return alert(_M('Inregistrarea nu mai exista.'));
    var att=(_getBioAttFiles(rec,key)||[])[idx];if(!att)return alert(_M('Fisierul nu mai este disponibil.'));
    if(att.on_disk&&att.filename){var f=await attReadFile('biocide',att.filename);saveAs(f,att.name);return}
    if(att.data){var a=document.createElement('a');a.href=att.data;a.download=att.name;a.click()}
  }catch(e){errAlert(e,'Nu am putut descarca fisierul.','Could not download the file.')}
}
// v12.82 — Editor produs COMPLET (identificare, clasificare, parteneri, avize, documente produs).
// Documentele la nivel de PRODUS inlocuiesc atasamentele duplicate pe fiecare miscare.
function bioEditProduct(pid){
  var isEN=CFG.lang==='en';
  var idx=(CFG.biocide_products||[]).findIndex(function(p){return p.id===pid});
  if(idx<0)return alert(_M('Produs negasit.'));
  var p=CFG.biocide_products[idx];
  if(!p.documents)p.documents={aviz:[],fisa_tehnica:[],sds:[],alte_doc:[]};
  if(!p.avize)p.avize=[];
  // v13.62 - optiune goala, ca in dialogul de miscare. Produsele create din Configurare se
  // salveaza FARA product_type si FARA unit; aici niciun <option> nu primea `selected`, deci
  // browserul afisa prima optiune: TP1 „Igiena umana" si UM „buc". Userul deschidea cardul doar
  // ca sa completeze producatorul, apasa Salveaza, iar bioSaveProduct vedea TP schimbat si il
  // propaga in TOATE miscarile produsului — un dezinfectant de suprafete devenea „igiena umana"
  // in filtre si in tabelul sumar, iar UM-ul scris liber pe miscari era inlocuit cu „buc".
  var tpOpts='<option value=""'+(p.product_type?'':' selected')+(isEN?'>— Not selected —</option>':'>— Neselectat —</option>')+
    BIO_PRODUCT_TYPES.map(function(t){return '<option value="'+t.id+'"'+(p.product_type===t.id?' selected':'')+'>'+esc(bioTpShow(t.id))+' — '+esc(isEN?t.name_en:t.name)+'</option>'}).join('');
  var umList=['buc','flacon','bidon','cutie','tablete','L','mL','kg','g'];
  var umOpts='<option value=""'+(p.unit?'':' selected')+(isEN?'>— Not selected —</option>':'>— Neselectat —</option>')+
    umList.map(function(u){return '<option value="'+u+'"'+(p.unit===u?' selected':'')+'>'+esc(bioUnitLabel(u))+'</option>'}).join('');
  // 1.0+ J2a - starea avizului: bioAvizState
  // Sectiunea avize tabel
  var avizHtml='';
  if(p.avize.length===0){avizHtml=isEN?'<div class="biod-ctxtL-fstitalic-p6_0-fs11">No authorisation registered</div>':'<div class="biod-ctxtL-fstitalic-p6_0-fs11">Niciun aviz inregistrat</div>'}
  else{
    avizHtml='<table class="biod-w100p-bordcollapse-fs11">'+
      (isEN?'<tr class="biod-ctxtL-fs11"><th class="biod-taleft-p3_4">No.</th><th class="biod-taleft-p3_4">Issued</th><th class="biod-taleft-p3_4">Expiry</th><th class="biod-taleft-p3_4">Status</th><th class="biod-w24"></th></tr>':'<tr class="biod-ctxtL-fs11"><th class="biod-taleft-p3_4">Nr.</th><th class="biod-taleft-p3_4">Emitere</th><th class="biod-taleft-p3_4">Expirare</th><th class="biod-taleft-p3_4">Status</th><th class="biod-w24"></th></tr>');
    p.avize.forEach(function(a,ai){
      var stat='—';
      if(a.date_expiry){var _avSt4=bioAvizState(a.date_expiry);
        stat=_avSt4==='expired'?(isEN?'<span class="biod-calarm-b700">'+ico('triangle-alert')+'Expired</span>':'<span class="biod-calarm-b700">'+ico('triangle-alert')+'Expirat</span>'):_avSt4==='soon'?(isEN?'<span class="biod-cwarnink-b700">'+ico('hourglass')+'Soon</span>':'<span class="biod-cwarnink-b700">'+ico('hourglass')+'Curand</span>'):(isEN?'<span class="biod-cok">'+ico('check')+'Valid</span>':'<span class="biod-cok">'+ico('check')+'Valabil</span>');}
      avizHtml+='<tr>'+
        '<td class="biod-p3_4"><input value="'+esc(a.nr||a.number||'')+(isEN?'" placeholder="No." onchange="CFG.biocide_products[':'" placeholder="Nr." onchange="CFG.biocide_products[')+idx+'].avize['+ai+'].nr=this.value;saveCfg()" class="biod-w110-p3_6-bd1_solid_varbrd-r4-fs11"></td>'+
        '<td class="biod-p3_4"><input type="date" value="'+esc(a.date_issued||'')+'" onchange="_bioAvizDate(this,'+idx+','+ai+',\'date_issued\','+_jsArg(pid)+')" onblur="_bioAvizDateBlur(this,'+idx+','+ai+',\'date_issued\','+_jsArg(pid)+')" class="biod-p3_6-bd1_solid_varbrd-r4-fs11"></td>'+
        '<td class="biod-p3_4"><input type="date" value="'+esc(a.date_expiry||'')+'" onchange="_bioAvizDate(this,'+idx+','+ai+',\'date_expiry\','+_jsArg(pid)+')" onblur="_bioAvizDateBlur(this,'+idx+','+ai+',\'date_expiry\','+_jsArg(pid)+')" class="biod-p3_6-bd1_solid_varbrd-r4-fs11"></td>'+
        '<td class="biod-p3_4">'+stat+'</td>'+
        '<td class="biod-p3_4"><button onclick="if(confirm(\''+_M('Stergi aviz?')+'\')){CFG.biocide_products['+idx+'].avize.splice('+ai+',1);_bioKeepAndRerender('+_jsArg(pid)+(isEN?')}" title="Delete" class="biod-bgnone-bdnone-curpointer-calarm-fs1">'+ico('trash-2','solo')+'</button></td>':')}" title="Sterge" class="biod-bgnone-bdnone-curpointer-calarm-fs1">'+ico('trash-2','solo')+'</button></td>')+
      '</tr>';
    });
    avizHtml+='</table>';
  }
  // Sectiunea documente produs (4 tipuri)
  var docsHtml='';
  BIO_ATT_TYPES.forEach(function(t){
    var files=p.documents[t.key]||[];
    docsHtml+='<div style="border:2px solid '+t.brd+';border-radius:8px;padding:10px;background:'+t.bg+';margin-bottom:8px">'+
      '<div class="biod-dflex-aicenter-g8-mb6">'+
      '<span class="biod-fs16">'+t.icon+'</span><strong style="font-size:12px;color:'+t.color+'">'+(isEN?t.label_en:t.label)+'</strong>'+
      '<button class="btn bo bsm biod-mlauto" onclick="bioAddProductDoc('+_jsArg(pid)+','+_jsArg(t.key)+(isEN?')">+ Add</button></div>':')">+ Adauga</button></div>');
    if(files.length===0){docsHtml+=(isEN?'<div class="biod-fs11-ctxtL-tacenter-p4_0">No documents</div>':'<div class="biod-fs11-ctxtL-tacenter-p4_0">Niciun document</div>')}
    else{
      files.forEach(function(f,fi){
        docsHtml+='<div class="biod-dflex-aicenter-g6-p3_0-fs11">'+
          '<span class="biod-f1-ohidden-textellipsis-wsnowrap" title="'+esc(f.name)+'">'+esc(f.name)+'</span>'+
          '<button onclick="bioViewProductDoc('+_jsArg(pid)+','+_jsArg(t.key)+','+fi+(isEN?')" title="View" class="biod-bgnone-bdnone-curpointer-fs13-p2_4">'+ico('eye','solo')+'</button>':')" title="Vizualizare" class="biod-bgnone-bdnone-curpointer-fs13-p2_4">'+ico('eye','solo')+'</button>')+
          '<button onclick="bioDownloadProductDoc('+_jsArg(pid)+','+_jsArg(t.key)+','+fi+(isEN?')" title="Download" class="biod-bgnone-bdnone-curpointer-fs13-p2_4">'+ico('download','solo')+'</button>':')" title="Descarca" class="biod-bgnone-bdnone-curpointer-fs13-p2_4">'+ico('download','solo')+'</button>')+
          '<button onclick="bioDeleteProductDoc('+_jsArg(pid)+','+_jsArg(t.key)+','+fi+(isEN?')" title="Delete" class="biod-bgnone-bdnone-curpointer-fs13-p2_42">'+ico('trash-2','solo')+'</button>':')" title="Sterge" class="biod-bgnone-bdnone-curpointer-fs13-p2_42">'+ico('trash-2','solo')+'</button>')+
          '</div>';
      });
    }
    docsHtml+='</div>';
  });
  var h='<div class="biod-fs13">'+
    // IDENTIFICARE
    (isEN?'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">IDENTIFICATION</h4>':'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">IDENTIFICARE</h4>')+
    (isEN?'<div class="fr"><div class="fg"><label>Name</label><input id="bep-name" value="':'<div class="fr"><div class="fg"><label>Denumire</label><input id="bep-name" value="')+esc(p.name||'')+'" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div>'+
    (isEN?'<div class="fg biod-xw180"><label>Internal code</label><input id="bep-code" value="':'<div class="fg biod-xw180"><label>Cod intern</label><input id="bep-code" value="')+esc(p.code||'')+'" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div></div></div>'+
    // CLASIFICARE
    (isEN?'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">CLASSIFICATION</h4>':'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">CLASIFICARE</h4>')+
    (isEN?'<div class="fr"><div class="fg"><label>Product type (PT)</label><select id="bep-tp" class="biod-w100p-p6_10-bd1_solid_varbrd-r6">':'<div class="fr"><div class="fg"><label>Tip produs (TP)</label><select id="bep-tp" class="biod-w100p-p6_10-bd1_solid_varbrd-r6">')+tpOpts+'</select></div>'+
    (isEN?'<div class="fg biod-xw140"><label>Unit</label><select id="bep-um" class="biod-w100p-p6_10-bd1_solid_varbrd-r6">':'<div class="fg biod-xw140"><label>UM</label><select id="bep-um" class="biod-w100p-p6_10-bd1_solid_varbrd-r6">')+umOpts+'</select></div></div></div>'+
    // PARTENERI
    (isEN?'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">PARTNERS</h4>':'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">PARTENERI</h4>')+
    (isEN?'<div class="fr"><div class="fg"><label>Manufacturer</label><input id="bep-mfr" value="':'<div class="fr"><div class="fg"><label>Producator</label><input id="bep-mfr" value="')+esc(p.manufacturer||'')+'" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div>'+
    (isEN?'<div class="fg"><label>Distributor</label><input id="bep-dist" value="':'<div class="fg"><label>Distribuitor</label><input id="bep-dist" value="')+esc(p.distributor||'')+'" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div></div></div>'+
    // AVIZE
    (isEN?'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">BPR AUTHORISATIONS <button class="btn bo bsm biod-ml8" onclick="bioAddAviz(':'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">AVIZE BPR <button class="btn bo bsm biod-ml8" onclick="bioAddAviz(')+_jsArg(pid)+');bioEditProduct('+_jsArg(pid)+(isEN?')">+ Add authorisation</button></h4>':')">+ Adauga aviz</button></h4>')+
    avizHtml+'</div>'+
    // DOCUMENTE PRODUS
    (isEN?'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb2">PRODUCT DOCUMENTS':'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb2">DOCUMENTE PRODUS')+
      '<button class="btn bo bsm biod-mlauto" onclick="bioDownloadAllProductDocs('+_jsArg(pid)+(isEN?')" title="Download all documents for this product">'+ico('download')+'Download all</button>':')" title="Descarca toate documentele pentru acest produs">'+ico('download')+'Descarca tot</button>')+
    '</h4>'+
    (isEN?'<div class="biod-fs11-ctxtL-mb8">BPR authorisation, technical data sheet, SDS and other documents — attached once per product (not on each movement).</div>':'<div class="biod-fs11-ctxtL-mb8">Aviz BPR, Fisa tehnica, SDS si alte documente — se ataseaza o singura data pe produs (nu pe fiecare miscare).</div>')+
    docsHtml+'</div>'+
    // v12.91 — PROPRIETATI PROTOCOL + PROFILE DE UTILIZARE (seed din template RO)
    _bioProtocolSectionHtml(pid,p)+
    _bioUsageProfilesSectionHtml(pid,p)+
    // v12.85 — FUZIONEAZA CU ALT PRODUS (pentru duplicate create inainte de fuzzy match)
    _bioMergeSectionHtml(pid,p)+
  '</div>';
  openM((isEN?'Edit product: ':'Editare produs: ')+esc(p.name||''),h,
    '<button class="btn bp" onclick="bioSaveProduct('+_jsArg(pid)+(isEN?')">Save</button>':')">Salveaza</button>')+
    (isEN?'<button class="btn bo" onclick="safeCloseM()">Close</button>':'<button class="btn bo" onclick="safeCloseM()">Inchide</button>'));
  attachDirtyTracking();
  // v12.94 — modal mai lat (1100px) pentru tabel Profile + sectiunea Fuzioneaza colapsata
  setTimeout(function(){var m=document.getElementById('mdc');if(m)m.classList.add('bio-wide-modal')},20);
}
async function bioSaveProduct(pid,skipCloseAndRender){
  var isEN=CFG.lang==='en';
  var idx=(CFG.biocide_products||[]).findIndex(function(p){return p.id===pid});if(idx<0)return;
  var v=function(id){var el=document.getElementById(id);return el?el.value.trim():''};
  var oldTp=CFG.biocide_products[idx].product_type||'';
  var oldUm=CFG.biocide_products[idx].unit||'';
  var oldName=CFG.biocide_products[idx].name||'';
  var newName=v('bep-name');
  var newTp=v('bep-tp');
  var newUm=v('bep-um');
  // v12.91 — salvare PROPRIETATI PROTOCOL + PROFILE UTILIZARE
  var prod=CFG.biocide_products[idx];
  var activeVal=v('bep-active');if(activeVal)prod.active_substances=activeVal;else delete prod.active_substances;
  var valopVal=v('bep-valop-val'),valopCond=v('bep-valop-cond');
  if(valopVal||valopCond)prod.validity_opened={value:valopVal,conditions:valopCond};else delete prod.validity_opened;
  var waterSel=document.getElementById('bep-water');if(waterSel&&waterSel.value)prod.water_req=waterSel.value;else delete prod.water_req;
  var warnBox=document.getElementById('bep-warns');
  if(warnBox){
    var warns=[];warnBox.querySelectorAll('input[type=checkbox][data-warn]').forEach(function(cb){if(cb.checked)warns.push(cb.getAttribute('data-warn'))});
    if(warns.length)prod.warnings=warns;else delete prod.warnings;
  }
  // Profile de utilizare — citire din tabel
  var profBody=document.getElementById('bep-prof-body');
  if(profBody){
    var byIdx={};
    profBody.querySelectorAll('[data-i]').forEach(function(el){
      var i=+el.getAttribute('data-i'),f=el.getAttribute('data-f');
      if(!byIdx[i])byIdx[i]={};
      byIdx[i][f]=(el.value||'').trim();
    });
    var newProfiles=Object.keys(byIdx).sort(function(a,b){return(+a)-(+b)}).map(function(k){return byIdx[k]});
    if(newProfiles.length)prod.usage_profiles=newProfiles;else delete prod.usage_profiles;
  }
  // v12.88 — propagare records INAINTE de saveCfg + try-catch: daca esueaza la record
  // 5/10, raportam partial ca user-ul sa stie ca sunt n-m records desync
  var propagated=0,failed=0,lastErr=null;
  if(newTp!==oldTp||newUm!==oldUm||newName!==oldName){
    try{
      var all=await ga('biocide');
      var recs=all.filter(function(r){return r.product_id===pid});
      for(var i=0;i<recs.length;i++){
        var r=recs[i];var changed=false;
        if(newTp&&r.product_type!==newTp){r.product_type=newTp;changed=true}
        if(newUm&&r.unit!==newUm){r.unit=newUm;changed=true}
        if(newName&&r.product_name!==newName){r.product_name=newName;changed=true}
        if(changed){r._modifiedAt=Date.now();
          try{await pt('biocide',r);propagated++}
          catch(e){failed++;lastErr=e;break}
        }
      }
    }catch(e){lastErr=e}
  }
  // Salvare catalog DUPA propagare records (daca records au esuat partial, macar catalog e consistent cu ce s-a salvat)
  CFG.biocide_products[idx].name=newName;
  CFG.biocide_products[idx].code=v('bep-code');
  CFG.biocide_products[idx].product_type=newTp;
  CFG.biocide_products[idx].unit=newUm;
  CFG.biocide_products[idx].manufacturer=v('bep-mfr');
  CFG.biocide_products[idx].distributor=v('bep-dist');
  try{await saveCfg()}catch(e){lastErr=e}
  // v12.91 — daca skipCloseAndRender=true (ex. apelat de bioAddUsageProfile), nu inchide modalul
  if(!skipCloseAndRender){closeM();render()}
  if(typeof showToast==='function'&&!skipCloseAndRender){
    if(failed>0)showToast(isEN?'Product partially updated: '+propagated+' movements OK, '+failed+' failed. '+((lastErr&&lastErr.message)||''):'Produs partial actualizat: '+propagated+' miscari OK, '+failed+' esuate. '+((lastErr&&lastErr.message)||''));
    else showToast(isEN?'Product updated'+(propagated>0?' \u2022 '+propagated+' movements synchronised':''):'Produs actualizat'+(propagated>0?' \u2022 '+propagated+' miscari sincronizate':''));
  }
}
// v12.85 — Sectiune Fuzioneaza cu alt produs (in dialogul de editare produs)
// Pentru duplicate create inainte de fuzzy match la import (ex: DESOGEN AERO vs DESOGEN AERO 5L).
function _bioMergeSectionHtml(pid,p){
  var isEN=CFG.lang==='en';
  var others=(CFG.biocide_products||[]).filter(function(x){return x.id!==pid}).slice().sort(function(a,b){
    var sa=_jaccardBio(p.name||'',a.name||'');
    var sb=_jaccardBio(p.name||'',b.name||'');
    if(sa!==sb)return sb-sa;
    return String(a.name||'').localeCompare(String(b.name||''));
  });
  if(others.length===0)return '';
  var defaultSel='';
  if(others.length>0){var s0=_jaccardBio(p.name||'',others[0].name||'');if(s0>=0.8)defaultSel=others[0].id}
  var opts=(isEN?'<option value="">\u2014 select the target product \u2014</option>':'<option value="">\u2014 selecteaza produsul destinatie \u2014</option>');
  others.forEach(function(op){
    var score=_jaccardBio(p.name||'',op.name||'');
    var scoreStr='';
    if(score>=0.9)scoreStr=' '+Math.round(score*100)+'% match';
    else if(score>=0.5)scoreStr=' (~'+Math.round(score*100)+'%)';
    opts+='<option value="'+esc(op.id)+'"'+(defaultSel===op.id?' selected':'')+'>'+esc(op.name||op.id)+scoreStr+'</option>';
  });
  // v12.94 — sectiune COLAPSATA default (ascunsa pana cand user da click; rar folosit)
  return (isEN?'<details class="biod-mb14-bgwarnbg-bd1_solid_varcwa-r8"><summary class="biod-curpointer-p10_12-fs12-b700-cwarnin">'+ico('triangle-alert')+'MERGE WITH ANOTHER PRODUCT (advanced option) <span class="biod-fs11-b400-cwarnink">- click to expand</span></summary><div class="biod-p0_12_12_12"><div class="biod-fs11-cwarnink-mb8">Use ONLY if you entered this product as a duplicate of an existing one. Choose the target product from the dropdown - ALL movements, authorisations and documents here will be moved to that product, and this product will be deleted.</div><div class="fr biod-aiflexend"><div class="fg"><label class="biod-fs11-cwarnink">Target product</label><select id="bep-merge-target" class="biod-w100p-p6_10-bd1_solid_varcwa-r6-fs1">':'<details class="biod-mb14-bgwarnbg-bd1_solid_varcwa-r8"><summary class="biod-curpointer-p10_12-fs12-b700-cwarnin">'+ico('triangle-alert')+'FUZIONEAZA CU ALT PRODUS (optiune avansata) <span class="biod-fs11-b400-cwarnink">- click pentru a expanda</span></summary><div class="biod-p0_12_12_12"><div class="biod-fs11-cwarnink-mb8">Foloseste DOAR daca ai introdus acest produs ca duplicat al altuia existent. Alege produsul destinatie din dropdown - TOATE miscarile, avizele si documentele de aici vor fi mutate la acel produs, iar acest produs va fi sters.</div><div class="fr biod-aiflexend"><div class="fg"><label class="biod-fs11-cwarnink">Produs destinatie</label><select id="bep-merge-target" class="biod-w100p-p6_10-bd1_solid_varcwa-r6-fs1">')+opts+'</select></div><button class="btn btn-danger bsm biod-wsnowrap" onclick="bioMergeProduct('+_jsArg(pid)+(isEN?')">'+ico('link')+'Merge products</button></div></div></details>':')">'+ico('link')+'Uneste produsele</button></div></div></details>');
}
// v12.91 — Sectiune PROPRIETATI PROTOCOL (substante active, valabilitate dupa deschidere, apa, avertismente)
function _bioProtocolSectionHtml(pid,p){
  var isEN=CFG.lang==='en';
  var v=p.validity_opened||{value:'',conditions:''};
  var warns=p.warnings||[];
  var waterOpts=(typeof BIO_WATER_REQS!=='undefined'?BIO_WATER_REQS:[{id:'',label:''}]).map(function(w){
    return '<option value="'+esc(w.id)+'"'+((p.water_req||'')===w.id?' selected':'')+'>'+esc(isEN&&w.label_en||w.label)+'</option>';
  }).join('');
  // v13.2 - layout grid uniform pentru avertismente (chips de aceeasi marime, fara wrapping urat)
  var warnChips=(typeof BIO_WARNINGS!=='undefined'?BIO_WARNINGS:[]).map(function(w){
    var checked=warns.indexOf(w.id)>=0;
    return '<label style="display:flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid '+(checked?'var(--c-warn)':'var(--brd)')+';border-radius:6px;font-size:11px;background:'+(checked?'var(--c-warn-bg)':'var(--card)')+';color:'+(checked?'var(--c-warn-ink)':'var(--txt)')+';font-weight:'+(checked?'600':'400')+';cursor:pointer;line-height:1.3;min-height:32px"><input type="checkbox" data-warn="'+esc(w.id)+'"'+(checked?' checked':'')+' class="biod-m0-fsh0"><span>'+esc(isEN&&w.label_en||w.label)+'</span></label>';
  }).join('');
  // v12.92 - Dropdown MANUAL: user alege template generic dupa categorie (nu auto-detectie pe brand)
  var autoTpl=_matchBioTemplate(p.name,p.product_type);
  var tplOpts=(isEN?'<option value="">-- Choose protocol template --</option>':'<option value="">-- Alege template protocol --</option>');
  if(typeof BIO_USAGE_TEMPLATES!=='undefined'){
    Object.keys(BIO_USAGE_TEMPLATES).forEach(function(k){
      var t=BIO_USAGE_TEMPLATES[k];
      var isAuto=autoTpl===t?(isEN?' (suggested)':' (sugerat)'):'';
      tplOpts+='<option value="'+esc(k)+'">'+esc((isEN&&t.label_en)||t.label||k)+isAuto+'</option>';
    });
  }
  var tplBox='<div class="biod-m0_0_10-p8_10-bginfobg-bd1_solid_va">'+
    (isEN?'<div class="biod-fs11-cinfo-mb6"><strong>Generic protocol templates</strong> (classified by active substance, per '+esc(cpv('termsEn.disinfectionOrder'))+'). Not tied to a specific brand.</div>':'<div class="biod-fs11-cinfo-mb6"><strong>Template-uri generice protocol</strong> (clasificare dupa substanta activa'+((methodOf('biocideGuide')===false)?'':', conform Ord. 1761/2021')+'). Nu sunt asociate cu un brand specific.</div>')+
    '<div class="biod-dflex-g6-aicenter">'+
      '<select id="bep-tpl-choose" class="biod-f1-p6_10-bd1_solid_varbrd-r6-fs12">'+tplOpts+'</select>'+
      '<button class="btn bp bsm" onclick="bioApplyTemplateByKey('+_jsArg(pid)+(isEN?')" style="white-space:nowrap">Apply template</button>':')" style="padding:6px 14px;font-size:11px;white-space:nowrap">Aplica sablonul</button>')+
    '</div>'+
    (isEN?'<div class="biod-fs11-cinfo-mt4">Apply fills ONLY the empty fields - your manual edits are kept.</div>':'<div class="biod-fs11-cinfo-mt4">Aplica suprascrie DOAR campurile goale - editarea ta manuala este pastrata.</div>')+
  '</div>';
  return (isEN?'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">PROTOCOL PROPERTIES</h4>':'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb">PROPRIETATI PROTOCOL</h4>')+
    tplBox+
    (isEN?'<div class="fr"><div class="fg"><label>Active substances</label><input id="bep-active" value="':'<div class="fr"><div class="fg"><label>Substante active</label><input id="bep-active" value="')+esc(p.active_substances||'')+(isEN?'" placeholder="e.g. DDAC 17% + QAC C12-C18 4.5%" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>':'" placeholder="ex: DDAC 17% + QAC C12-C18 4.5%" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>')+
    (isEN?'<div class="fr biod-mt6"><div class="fg"><label>Shelf life after opening</label><input id="bep-valop-val" value="':'<div class="fr biod-mt6"><div class="fg"><label>Valabilitate dupa deschidere</label><input id="bep-valop-val" value="')+esc(v.value||'')+(isEN?'" placeholder="e.g. 6 months / per label" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div>':'" placeholder="ex: 6 luni / conf. eticheta" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div>')+
    (isEN?'<div class="fg"><label>Storage conditions</label><input id="bep-valop-cond" value="':'<div class="fg"><label>Conditii depozitare</label><input id="bep-valop-cond" value="')+esc(v.conditions||'')+(isEN?'" placeholder="e.g. 5-30°C, tightly closed" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>':'" placeholder="ex: 5-30°C, inchis etans" class="biod-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>')+
    // v13.6 - Cerinte apa pe rand propriu (compact), Avertismente pe rand intreg (full width pentru ca grid-ul are spatiu pentru chips de min 180px)
    (isEN?'<div class="fr biod-mt6"><div class="fg biod-xw280"><label>Water for preparation</label><select id="bep-water" class="biod-w100p-p6_10-bd1_solid_varbrd-r6">':'<div class="fr biod-mt6"><div class="fg biod-xw280"><label>Cerinte apa preparare</label><select id="bep-water" class="biod-w100p-p6_10-bd1_solid_varbrd-r6">')+waterOpts+'</select></div></div>'+
    (isEN?'<div class="biod-mt10"><label class="biod-b600-fs12-dblock-mb4">Warnings</label><div id="bep-warns" class="biod-p8-bd1_solid_varbrd-r6-bgbg-dgrid-g">':'<div class="biod-mt10"><label class="biod-b600-fs12-dblock-mb4">Avertismente</label><div id="bep-warns" class="biod-p8-bd1_solid_varbrd-r6-bgbg-dgrid-g">')+warnChips+'</div></div>'+
  '</div>';
}
// Sectiune PROFILE DE UTILIZARE (tabel: utilizare / nivel / concentratie / doza / timp / tehnica / protocol)
// v12.94 — PROFILE DE UTILIZARE redesign: cards verticale in loc de tabel orizontal cu 7 coloane.
// Fiecare profil are header (nr + buton sterge) + body cu campuri pe randuri (2 coloane label/input).
// Mai compact vertical, mai usor de citit pe ecrane mici, fara scroll orizontal.
function _bioUsageProfilesSectionHtml(pid,p){
  var isEN=CFG.lang==='en';
  var profiles=p.usage_profiles||[];
  var useOpts=(typeof BIO_USE_TYPES!=='undefined'?BIO_USE_TYPES:[]).map(function(u){return '<option value="'+esc(u.id)+'">'+esc(isEN&&u.label_en||u.label)+'</option>'}).join('');
  var levelOpts=(typeof BIO_USAGE_LEVELS!=='undefined'?BIO_USAGE_LEVELS:[]).map(function(l){return '<option value="'+esc(l.id)+'">'+esc(isEN&&l.label_en||l.label)+'</option>'}).join('');
  var rows='';
  var pidEsc=_jsArg(pid);
  if(profiles.length===0){
    rows=(isEN?'<div class="biod-tacenter-ctxtL-fstitalic-p14-fs11-b">No usage profile. Click “+ Add profile” or “Apply template” above.</div>':'<div class="biod-tacenter-ctxtL-fstitalic-p14-fs11-b">Niciun profil de utilizare. Click „+ Adauga profil" sau „Aplica sablonul" de mai sus.</div>');
  } else {
    profiles.forEach(function(pr,i){
      var useSel=useOpts.replace('value="'+esc(pr.use||'')+'"','value="'+esc(pr.use||'')+'" selected');
      var lvlSel=levelOpts.replace('value="'+esc(pr.level||'')+'"','value="'+esc(pr.level||'')+'" selected');
      // Card vertical (fiecare profil = un card cu header + body cu campuri pe randuri grid 2-col)
      rows+='<div class="bio-prof-card">'+
        '<div class="bio-prof-head">'+
          (isEN?'<span>Profile #':'<span>Profil #')+(i+1)+'</span>'+
          '<span class="biod-f1"></span>'+
          '<button onclick="bioDeleteUsageProfile('+pidEsc+','+i+(isEN?')" title="Delete profile" class="biod-bgnone-bdnone-curpointer-calarm-fs12">'+ico('trash-2','solo')+'</button>':')" title="Sterge profil" class="biod-bgnone-bdnone-curpointer-calarm-fs12">'+ico('trash-2','solo')+'</button>')+
        '</div>'+
        '<div class="bio-prof-body">'+
          '<div class="bio-prof-row">'+
            (isEN?'<div><label>Use</label><select data-f="use" data-i="':'<div><label>Utilizare</label><select data-f="use" data-i="')+i+(isEN?'"><option value="">-- select --</option>':'"><option value="">-- selecteaza --</option>')+useSel+'</select></div>'+
            (isEN?'<div><label>Disinfection level</label><select data-f="level" data-i="':'<div><label>Nivel dezinfectie</label><select data-f="level" data-i="')+i+(isEN?'"><option value="">-- select --</option>':'"><option value="">-- selecteaza --</option>')+lvlSel+'</select></div>'+
          '</div>'+
          '<div class="bio-prof-row">'+
            (isEN?'<div><label>Concentration</label><input data-f="concentration" data-i="':'<div><label>Concentratie</label><input data-f="concentration" data-i="')+i+'" value="'+esc(pr.concentration||'')+(isEN?'" placeholder="2% / undiluted / 1 tab/3L cold water"></div>':'" placeholder="2% / nediluat / 1 tbl/3L apa rece"></div>')+
            (isEN?'<div><label>Dose</label><input data-f="dose" data-i="':'<div><label>Doza</label><input data-f="dose" data-i="')+i+'" value="'+esc(pr.dose||'')+(isEN?'" placeholder="20 ml/L / 3 ml / wiping"></div>':'" placeholder="20 ml/L / 3 ml / stergere"></div>')+
          '</div>'+
          '<div class="bio-prof-row">'+
            (isEN?'<div><label>Contact time</label><input data-f="contact_time" data-i="':'<div><label>Timp contact</label><input data-f="contact_time" data-i="')+i+'" value="'+esc(pr.contact_time||'')+'" placeholder="5 min / 30 sec / 60 min"></div>'+
            (isEN?'<div><label>Application technique</label><input data-f="technique" data-i="':'<div><label>Tehnica aplicare</label><input data-f="technique" data-i="')+i+'" value="'+esc(pr.technique||'')+(isEN?'" placeholder="wiping / immersion / spraying"></div>':'" placeholder="stergere / imersie / pulverizare"></div>')+
          '</div>'+
          '<div class="bio-prof-row">'+
            (isEN?'<div class="bio-prof-full"><label>Short protocol + warnings</label><textarea data-f="protocol" data-i="':'<div class="bio-prof-full"><label>Protocol scurt + avertismente</label><textarea data-f="protocol" data-i="')+i+(isEN?'" rows="2" placeholder="e.g. Bactericidal + virucidal. COLD WATER mandatory. Clean conditions." class="biod-resivertical-mh34">':'" rows="2" placeholder="ex: Bactericid + virucid. APA RECE obligatoriu. Conditii curatenie." class="biod-resivertical-mh34">')+esc(pr.protocol||'')+'</textarea></div>'+
          '</div>'+
        '</div>'+
      '</div>';
    });
  }
  return (isEN?'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb2">USAGE PROFILES':'<div class="biod-mb14"><h4 class="biod-fs13-cneutral-m0_0_8-bb1_solid_varb2">PROFILE DE UTILIZARE')+
    '<button class="btn bo bsm" onclick="bioAddUsageProfile('+pidEsc+(isEN?')" style="margin-left:auto">+ Add profile</button></h4>':')" style="padding:2px 10px;font-size:11px;margin-left:auto">+ Adauga profil</button></h4>')+
    (isEN?'<div class="biod-fs11-ctxtL-mb8">Each profile = a combination of use + level + concentration. A product can have several profiles (e.g. surfaces 5 min clean conditions, surfaces 60 min dirty conditions).</div>':'<div class="biod-fs11-ctxtL-mb8">Fiecare profil = o combinatie utilizare + nivel + concentratie. Un produs poate avea mai multe profile (ex: suprafete 5 min curatenie, suprafete 60 min murdarie).</div>')+
    '<div id="bep-prof-body">'+rows+'</div>'+
  '</div>';
}
// v13.1 - Helper: re-render dialog produs cu scroll preserve / scroll la noul card
// Inainte: bioEditProduct(pid) reset modalul + scroll la 0 -> user trebuia sa scrolleze inapoi.
// Acum: fie pastreaza scroll-ul anterior, fie face scroll smooth la ultimul profil card.
function _bioReRenderEditor(pid,opts){
  opts=opts||{};
  var mb=document.querySelector('.mb');
  var savedScroll=mb?mb.scrollTop:0;
  bioEditProduct(pid);
  setTimeout(function(){
    var mb2=document.querySelector('.mb');if(!mb2)return;
    if(opts.scrollToLastProfile){
      var cards=mb2.querySelectorAll('.bio-prof-card');
      if(cards.length){cards[cards.length-1].scrollIntoView({behavior:'smooth',block:'center'});return}
    }
    // default: restaureaza scroll-ul anterior
    mb2.scrollTop=savedScroll;
  },60);
}
// CRUD profile utilizare
async function bioAddUsageProfile(pid){
  await bioSaveProduct(pid,true); // save fields inainte de re-render. v13.96 (G-53) await: altfel redenumirea din formular se pierdea
  var p=(CFG.biocide_products||[]).find(function(x){return x.id===pid});if(!p)return;
  if(!p.usage_profiles)p.usage_profiles=[];
  p.usage_profiles.push({use:'suprafete',level:'intermediar',concentration:'',dose:'',contact_time:'',technique:'',protocol:''});
  saveCfg();
  _bioReRenderEditor(pid,{scrollToLastProfile:true}); // v13.1 scroll la noul profil
}
async function bioDeleteUsageProfile(pid,idx){
  if(!confirm(_M('Stergi acest profil de utilizare?')))return;
  await bioSaveProduct(pid,true);
  var p=(CFG.biocide_products||[]).find(function(x){return x.id===pid});if(!p||!p.usage_profiles)return;
  p.usage_profiles.splice(idx,1);
  saveCfg();
  _bioReRenderEditor(pid); // v13.1 pastreaza scroll
}
// Aplica template peste produsul curent (din editor) - auto-match pe keywords
async function bioApplyTemplateToProduct(pid){
  var isEN=CFG.lang==='en';
  var p=(CFG.biocide_products||[]).find(function(x){return x.id===pid});if(!p)return;
  var tpl=_matchBioTemplate(p.name,p.product_type);
  if(!tpl){alert(_Mf('Nu exista template generic pentru numele „{n}". Foloseste dropdown-ul manual.',{n:p.name}));return}
  var applied=_applyBioTemplate(p,tpl);
  await saveCfg();
  if(typeof showToast==='function')showToast(isEN?'Template applied: '+applied+' fields filled':'Template aplicat: '+applied+' campuri populate');
  _bioReRenderEditor(pid); // v13.1
}
// v12.92 - Aplica template-ul ales MANUAL din dropdown (nu pe keyword match)
async function bioApplyTemplateByKey(pid){
  var isEN=CFG.lang==='en';
  var sel=document.getElementById('bep-tpl-choose');
  var key=sel?sel.value:'';
  if(!key){alert(_M('Selecteaza un template din dropdown.'));return}
  var tpl=_getBioTemplateByKey(key);
  if(!tpl){alert(_Mf('Template invalid: {k}',{k:key}));return}
  var p=(CFG.biocide_products||[]).find(function(x){return x.id===pid});if(!p)return;
  // Salveaza modificarile curente din formular inainte de aplicare template (sa nu se piarda)
  await bioSaveProduct(pid,true);
  var applied=_applyBioTemplate(p,tpl);
  await saveCfg();
  if(typeof showToast==='function')showToast(isEN?'Template applied: '+applied+' fields filled (from '+(tpl.label_en||tpl.label||key)+')':'Template aplicat: '+applied+' campuri populate (din '+(tpl.label||key)+')');
  _bioReRenderEditor(pid); // v13.1
}
async function bioMergeProduct(sourcePid){
  var isEN=CFG.lang==='en';
  var sel=document.getElementById('bep-merge-target');
  var targetPid=sel?sel.value:'';
  if(!targetPid){alert(_M('Selecteaza un produs destinatie din dropdown.'));return}
  if(targetPid===sourcePid){alert(_M('Nu poti fuziona un produs cu el insusi.'));return}
  // v12.88 — snapshot + try-catch: daca o parte esueaza (pt record / saveCfg), raportam clar
  var sIdx=CFG.biocide_products.findIndex(function(p){return p.id===sourcePid});
  var tIdx=CFG.biocide_products.findIndex(function(p){return p.id===targetPid});
  if(sIdx<0||tIdx<0){alert(_M('Produs(e) negasit(e).'));return}
  var source=CFG.biocide_products[sIdx];
  var target=CFG.biocide_products[tIdx];
  var allRecs=await ga('biocide');
  var recs=allRecs.filter(function(r){return r.product_id===sourcePid});
  var sourceAvize=(source.avize||[]).length;
  var sourceDocs=0;BIO_ATT_TYPES.forEach(function(t){sourceDocs+=((source.documents||{})[t.key]||[]).length});
  var sourceProfiles=(source.usage_profiles||[]).length;
  if(!confirm(_Mf('Fuzionezi „{s}" in „{t}"?',{s:(source.name||''),t:(target.name||'')})+'\n\n'+
    '\u2022 '+recs.length+(isEN?' movements will be reassigned\n':' miscari vor fi reatribuite\n')+
    '\u2022 '+sourceAvize+(isEN?' authorisations will be combined (deduplicated by No.+expiry date)\n':' avize vor fi combinate (deduplicare dupa Nr+data expirare)\n')+
    '\u2022 '+sourceDocs+(isEN?' documents will be combined (deduplicated by file name)\n':' documente vor fi combinate (deduplicare dupa nume fisier)\n')+
    '\u2022 '+sourceProfiles+(isEN?' usage profiles will be combined (dedup by use+level+concentration)\n':' profile utilizare vor fi combinate (dedup utilizare+nivel+concentratie)\n')+
    (isEN?'\u2022 Protocol properties (substances, shelf life, warnings, water) taken from the source if the target has none\n':'\u2022 Proprietati protocol (substante, valabilitate, avertismente, apa) preluate de la sursa daca tinta nu le are\n')+
    (isEN?'\u2022 Product “':'\u2022 Produsul „')+(source.name||'')+(isEN?'” will be deleted from the catalogue\n\n':'" va fi sters din catalog\n\n')+
    (isEN?'This cannot be undone. Continue?':'Operatia nu poate fi anulata. Continui?')))return;
  // Snapshot pentru rollback daca pt() esueaza la mijloc
  var targetSnapshot={
    avize:(target.avize||[]).slice(),
    documents:JSON.parse(JSON.stringify(target.documents||{aviz:[],fisa_tehnica:[],sds:[],alte_doc:[]})),
    // v12.100 - snapshot pentru protocoale (rollback complet daca pt() esueaza)
    usage_profiles:(target.usage_profiles||[]).slice(),
    active_substances:target.active_substances,
    validity_opened:target.validity_opened?JSON.parse(JSON.stringify(target.validity_opened)):null,
    warnings:(target.warnings||[]).slice(),
    water_req:target.water_req
  };
  var failedRec=-1,lastErr=null;
  try{
    // 1. Merge avize in memorie (dedup)
    if(!target.avize)target.avize=[];
    (source.avize||[]).forEach(function(a){
      var dup=target.avize.some(function(b){return (b.nr||b.number||'')===(a.nr||a.number||'')&&(b.date_expiry||'')===(a.date_expiry||'')});
      if(!dup)target.avize.push(a);
    });
    // 2. Merge documents
    if(!target.documents)target.documents={aviz:[],fisa_tehnica:[],sds:[],alte_doc:[]};
    BIO_ATT_TYPES.forEach(function(t){
      if(!target.documents[t.key])target.documents[t.key]=[];
      var existing={};target.documents[t.key].forEach(function(f){existing[f.name]=1});
      (((source.documents||{})[t.key])||[]).forEach(function(f){
        if(!existing[f.name])target.documents[t.key].push(f);
      });
    });
    // v12.100 - 2b. Merge usage_profiles (dedup dupa use+level+concentration)
    if(!target.usage_profiles)target.usage_profiles=[];
    var existingProfiles={};
    target.usage_profiles.forEach(function(p){
      existingProfiles[(p.use||'')+'|'+(p.level||'')+'|'+(p.concentration||'')]=1;
    });
    (source.usage_profiles||[]).forEach(function(p){
      var key=(p.use||'')+'|'+(p.level||'')+'|'+(p.concentration||'');
      if(!existingProfiles[key]){target.usage_profiles.push(JSON.parse(JSON.stringify(p)));existingProfiles[key]=1}
    });
    // Daca target nu avea active_substances/validity/warnings, prelua de la source
    if(!target.active_substances&&source.active_substances)target.active_substances=source.active_substances;
    if(!target.validity_opened&&source.validity_opened)target.validity_opened=JSON.parse(JSON.stringify(source.validity_opened));
    if((!target.warnings||!target.warnings.length)&&source.warnings&&source.warnings.length)target.warnings=source.warnings.slice();
    if(!target.water_req&&source.water_req)target.water_req=source.water_req;
    // 3. Reassign records (persist one by one)
    for(var i=0;i<recs.length;i++){
      var r=recs[i];
      r.product_id=targetPid;
      r.product_name=target.name;
      if(target.product_type)r.product_type=target.product_type;
      if(target.unit)r.unit=target.unit;
      r._modifiedAt=Date.now();
      try{await pt('biocide',r)}catch(e){failedRec=i;lastErr=e;throw e}
    }
    // 4. Revalidate source e tot acolo (in caz ca sync a venit intre timp)
    var sIdxFinal=CFG.biocide_products.findIndex(function(p){return p.id===sourcePid});
    if(sIdxFinal>=0){if(typeof _cfgMarkDeleted==='function')_cfgMarkDeleted('biocide_products',CFG.biocide_products[sIdxFinal]);CFG.biocide_products.splice(sIdxFinal,1)}   // v13.96 (G-20)
    // 5. Salveaza catalog
    await saveCfg();
    closeM();render();
    if(typeof showToast==='function')showToast(isEN?'Merged: '+recs.length+' movements \u2192 “'+(target.name||'')+'”':'Fuzionat: '+recs.length+' miscari \u2192 „'+(target.name||'')+'"');
    if(typeof logActivity==='function')logActivity(isEN?'Biocide merge: “'+(source.name||'')+'” \u2192 “'+(target.name||'')+'” ('+recs.length+' movements, '+sourceAvize+' authorisations, '+sourceDocs+' docs)':'Biocide fuziune: „'+(source.name||'')+'" \u2192 „'+(target.name||'')+'" ('+recs.length+' miscari, '+sourceAvize+' avize, '+sourceDocs+' docs)');
  }catch(e){
    // Rollback: restaureaza avize/documents target (records pot ramane partial mutate — le raportam)
    target.avize=targetSnapshot.avize;
    target.documents=targetSnapshot.documents;
    // v12.100 - rollback complet incl. profile + proprietati protocol
    target.usage_profiles=targetSnapshot.usage_profiles;
    target.active_substances=targetSnapshot.active_substances;
    target.validity_opened=targetSnapshot.validity_opened;
    target.warnings=targetSnapshot.warnings;
    target.water_req=targetSnapshot.water_req;
    var partialMsg=failedRec>=0
      ?(isEN?'Merge failed at movement '+(failedRec+1)+'/'+recs.length+'. '+failedRec+' movements already moved, '+(recs.length-failedRec)+' left untouched. You can try again.':'Fuziune esuata la miscarea '+(failedRec+1)+'/'+recs.length+'. '+failedRec+' miscari deja mutate, '+(recs.length-failedRec)+' ramase neatinse. Poti sa reincerci.')
      :(isEN?'Merge failed: ':'Fuziune esuata: ')+((e&&e.message)||e);
    alert(''+partialMsg);
    render();
  }
}
// v12.82 — CRUD documente la nivel de PRODUS (stocate in CFG.biocide_products[].documents[key][])
function bioAddProductDoc(pid,key){
  var idx=(CFG.biocide_products||[]).findIndex(function(p){return p.id===pid});if(idx<0)return;
  var p=CFG.biocide_products[idx];
  if(!p.documents)p.documents={};if(!p.documents[key])p.documents[key]=[];
  var inp=document.createElement('input');inp.type='file';inp.accept='.pdf,.doc,.docx,.jpg,.png,.jpeg';inp.multiple=true;
  inp.onchange=async function(e){
    var files=Array.from(e.target.files);if(!files.length)return;
    if(!_attDirHandle){alert(_M('Configureaza mai intai folderul de atasamente: Configurare → Fisiere si backup → Stocare Atasamente'));return}
    for(var i=0;i<files.length;i++){var f=files[i];
      if(f.size>10*1024*1024){alert(_Mf('Fisierul {n} depaseste 10MB.',{n:f.name}));continue}
      try{
        var ext=f.name.split('.').pop()||'bin';
        // v13.94 (G-27) - JSON.stringify punea ghilimele in numele fisierului; File System Access
        // API le refuza, deci atasarea unui document la produs esua de fiecare data.
        var fname='bp_'+String(p.id).replace(/[^A-Za-z0-9_-]/g,'')+'_'+key+'_'+Date.now()+'_'+i+'.'+ext;
        await attWriteFile('biocide',fname,f);
        p.documents[key].push({name:f.name,type:f.type,size:f.size,filename:fname,on_disk:true});
      }catch(err){errAlert(err,'Nu am putut salva fisierul atasat.','Could not save the attached file.');return}
    }
    await _bioKeepAndRerender(pid);render();   // v13.97 (G-27b) pastreaza ce e tastat in formular
  };inp.click();
}
function bioViewProductDoc(pid,key,fi){
  // v13.19 - sync user gesture
  var p=(CFG.biocide_products||[]).find(function(x){return x.id===pid});if(!p||!p.documents||!p.documents[key])return;
  var att=p.documents[key][fi];if(!att)return;
  var w=window.open('about:blank','_blank');
  if(!w){alert(_M('Browser-ul a blocat fereastra noua. Permite pop-up-uri pentru aceasta aplicatie.'));return}
  (async()=>{
    try{
      if(att.on_disk&&att.filename){var f=await attReadFile('biocide',att.filename);w.location=URL.createObjectURL(f);return}
      if(att.data){w.location=att.data;return}
      w.close();
    }catch(e){try{w.close()}catch(_){}errAlert(e,'Nu am putut deschide fisierul.','Could not open the file.')}
  })();
}
async function bioDownloadProductDoc(pid,key,fi){
  var p=(CFG.biocide_products||[]).find(function(x){return x.id===pid});if(!p||!p.documents||!p.documents[key])return;
  var att=p.documents[key][fi];if(!att)return;
  try{
    if(att.on_disk&&att.filename){var f=await attReadFile('biocide',att.filename);saveAs(f,att.name);return}
    if(att.data){var a=document.createElement('a');a.href=att.data;a.download=att.name;a.click()}
  }catch(e){errAlert(e,'Nu am putut descarca fisierul.','Could not download the file.')}
}
// v12.83 — Download bulk: toate documentele produs (Aviz+Fisa+SDS+Alte) secvential
async function bioDownloadAllProductDocs(pid){
  var isEN=CFG.lang==='en';
  var p=(CFG.biocide_products||[]).find(function(x){return x.id===pid});if(!p||!p.documents)return;
  var all=[];BIO_ATT_TYPES.forEach(function(t){(p.documents[t.key]||[]).forEach(function(f){all.push({file:f,label:isEN?t.label_en:t.label})})});
  if(all.length===0){alert(_M('Nu exista documente pentru acest produs.'));return}
  if(!confirm(_Mf('Descarci {c} fisiere pentru „{p}"? Browserul va cere permisiune pentru descarcari multiple.',{c:all.length,p:(p.name||(isEN?'product':'produs'))})))return;
  for(var i=0;i<all.length;i++){
    var it=all[i];
    try{
      if(it.file.on_disk&&it.file.filename){
        var f=await attReadFile('biocide',it.file.filename);
        saveAs(f,'['+it.label+'] '+it.file.name);
      }else if(it.file.data){var a=document.createElement('a');a.href=it.file.data;a.download='['+it.label+'] '+it.file.name;a.click()}
      await new Promise(function(ok){setTimeout(ok,250)}); // delay pentru browser
    }catch(e){console.warn('Download failed:',it.file.name,e)}
  }
  if(typeof showToast==='function')showToast(isEN?all.length+' files downloaded for '+(p.name||'product'):all.length+' fisiere descarcate pentru '+(p.name||'produs'));
}
async function bioDeleteProductDoc(pid,key,fi){
  if(!confirm(_M('Stergi documentul?')))return;
  var idx=(CFG.biocide_products||[]).findIndex(function(p){return p.id===pid});if(idx<0)return;
  var p=CFG.biocide_products[idx];if(!p.documents||!p.documents[key])return;
  var att=p.documents[key][fi];
  if(att&&att.on_disk&&att.filename){try{await attDeleteFile('biocide',att.filename)}catch(e){}}
  p.documents[key].splice(fi,1);
  await _bioKeepAndRerender(pid);render();   // v13.97 (G-27b) pastreaza ce e tastat in formular
}
// v12.82 — Migratie atasamente de pe records la nivel de produs
// Deduplicare: fisiere cu acelasi `name` din miscari diferite ale aceluiasi produs → pastram primul
async function bioMigrateDocsToProduct(pid){
  if(!confirm(_M('Migrezi documentele de pe miscari la nivel de produs?\n\nAceasta operatiune:\n• Copie fisierele unice pe produs\n• Elimina atasamentele de pe fiecare miscare\n• Deduplica fisierele cu nume identic\n• Recomandare: fa un backup JSON inainte (Configurare → Backup)')))return;
  var records=await ga('biocide');
  var targets=pid?records.filter(function(r){return r.product_id===pid}):records;
  var moved=0,deduped=0;
  for(var ri=0;ri<targets.length;ri++){
    var r=targets[ri];if(!r.attachments||!r.product_id)continue;
    var pidx=(CFG.biocide_products||[]).findIndex(function(p){return p.id===r.product_id});
    if(pidx<0)continue;
    var p=CFG.biocide_products[pidx];if(!p.documents)p.documents={aviz:[],fisa_tehnica:[],sds:[],alte_doc:[]};
    BIO_ATT_TYPES.forEach(function(t){
      if(!p.documents[t.key])p.documents[t.key]=[];
      var files=_getBioAttFiles(r,t.key);
      files.forEach(function(f){
        var exists=p.documents[t.key].some(function(x){return x.name===f.name});
        if(exists){deduped++}
        else{p.documents[t.key].push(f);moved++}
      });
    });
    // Clean record attachments
    r.attachments={};await pt('biocide',r,true);
  }
  await saveCfg();render();
  alert(_Mf('Migratie completa:\n\u2022 {m} documente mutate la produs\n\u2022 {d} duplicate eliminate\n\nFisierele raman pe disc \u2014 au fost doar re-referentiate.',{m:moved,d:deduped}));
}
async function saveBio(id){
  var isEN=CFG.lang==='en';
  const v=s=>document.getElementById(s).value;
  const selVal=v('f-prod').trim();
  const customVal=(document.getElementById('f-prod-custom')?.value||'').trim();
  const prodVal=selVal||customVal;
  if(!prodVal){alert(_M('Completeaza produsul.'));return}
  const prodObj=CFG.biocide_products.find(p=>p.id===prodVal)||CFG.biocide_products.find(p=>p.name===prodVal);
  const rec={year:A.year,product_id:prodObj?prodObj.id:prodVal,product_name:prodObj?prodObj.name:(customVal||prodVal),unit:v('f-um').trim(),type:v('f-tp'),month:+v('f-mo')||null,lot:v('f-lot').trim(),quantity:+v('f-qty')||0,value_lei:+v('f-val')||0,manufacturer:(document.getElementById('f-bio-mfr')?.value||'').trim(),distributor:(document.getElementById('f-bio-dist')?.value||'').trim(),product_type:(document.getElementById('f-bio-ptype')?.value||'')};
  if(id){
    const old=(await ga('biocide')).find(x=>String(x.id)===String(id));
    if(old?.attachments)rec.attachments=old.attachments;
    // v13.62 - `notes` nu are camp in formular, dar importul din balanta Excel il completeaza cu
    // provenienta datelor („Import Excel balanta 01.01→31.03"). saveBio reconstruia inregistrarea
    // de la zero si copia doar `attachments`, deci la prima editare a miscarii proveninta disparea.
    if(old&&old.notes!==undefined&&old.notes!=='')rec.notes=old.notes;
    rec.id=id;
  }
  if(id!=null&&!(await _editCheckConflict('biocide',id)))return;   // v13.98
  await pt('biocide',rec);logActivity(isEN?(id?'Edited':'Added')+' biocide — '+rec.product_name:(id?'Editat':'Adaugat')+' biocid — '+rec.product_name);toastSaved();closeM();render();
}

// ── Biocide Attachments (cerinta 7) ──
// 0.32 - tipul documentului e o categorie, nu o stare: aceeasi culoare neutra (iconita si eticheta il spun)
const BIO_ATT_TYPES=[
  {key:'aviz',icon:ico('clipboard-list','solo'),label:'Aviz',label_en:'Authorisation',title:'Aviz biocid (autorizatie punere pe piata)',title_en:'Biocide authorisation (placing on the market)',color:'var(--c-neutral)',bg:'var(--c-neutral-bg)',brd:'var(--brd)'},
  {key:'fisa_tehnica',icon:ico('file-text','solo'),label:'Fi\u0219\u0103 tehn.',label_en:'Tech. sheet',title:'Fisa tehnica produs',title_en:'Product technical data sheet',color:'var(--c-neutral)',bg:'var(--c-neutral-bg)',brd:'var(--brd)'},
  {key:'sds',icon:ico('triangle-alert','solo'),label:'SDS',label_en:'SDS',title:'Fisa date de securitate (SDS/FDS)',title_en:'Safety data sheet (SDS)',color:'var(--c-neutral)',bg:'var(--c-neutral-bg)',brd:'var(--brd)'},
  {key:'alte_doc',icon:ico('paperclip','solo'),label:'Alte',label_en:'Other',title:'Alte documente',title_en:'Other documents',color:'var(--c-neutral)',bg:'var(--c-neutral-bg)',brd:'var(--brd)'}
];
function bioAttIcons(r){
  var isEN=CFG.lang==='en';
  return '<div style="display:flex;gap:3px;flex-wrap:wrap">'+BIO_ATT_TYPES.map(t=>{
    const files=_getBioAttFiles(r,t.key);
    if(!files.length)return '';
    const cnt=files.length>1?' ('+files.length+')':'';
    return '<button onclick="showBioAttPopup(event,'+_jsArg(r.id)+','+_jsArg(t.key)+')" title="'+(isEN?t.title_en:t.title)+cnt+'" style="display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:4px;font-size:11px;font-weight:600;cursor:pointer;border:1px solid '+t.brd+';background:'+t.bg+';color:'+t.color+'">'+t.icon+' '+(isEN?t.label_en:t.label)+cnt+'</button>';
  }).join('')+'</div>';
}
function showBioAttPopup(evt,id,key){
  var isEN=CFG.lang==='en';
  evt.stopPropagation();
  // Remove any existing popup
  var old=document.getElementById('bio-att-popup');if(old)old.remove();
  ga('biocide').then(function(data){
    var rec=data.find(function(x){return String(x.id)===String(id)});if(!rec)return;
    var files=_getBioAttFiles(rec,key);if(!files.length)return;
    var t=BIO_ATT_TYPES.find(function(x){return x.key===key})||{icon:'',label:key};
    var h='<div id="bio-att-popup">'+   // D2b: asezarea suprafetei e regula #bio-att-popup din styles.css; left / top le pune codul de mai jos
      '<div class="bapd-dflex-jcspacebetween-aicenter-mb8"><strong>'+t.icon+' '+(isEN&&t.label_en||t.label)+'</strong>'+
      '<button onclick="document.getElementById(\'bio-att-popup\').remove()" class="bapd-bgnone-bdnone-curpointer-fs16-ctxtL">&times;</button></div>';
    files.forEach(function(f,fi){
      h+='<div class="bapd-dflex-aicenter-g6-p4_0-bb1_solid_va">'+
        '<span class="bapd-f1-ohidden-textellipsis-wsnowrap" title="'+esc(f.name)+'">'+esc(f.name)+'</span>'+
        '<button onclick="viewBioAttIdx('+_jsArg(id)+',\''+key+'\','+fi+(isEN?')" title="View" class="bapd-bgnone-bdnone-curpointer-fs14-p2">'+ico('eye','solo')+'</button>':')" title="Vizualizeaza" class="bapd-bgnone-bdnone-curpointer-fs14-p2">'+ico('eye','solo')+'</button>')+
        '<button onclick="downloadBioAttIdx('+_jsArg(id)+',\''+key+'\','+fi+(isEN?')" title="Download" class="bapd-bgnone-bdnone-curpointer-fs14-p2">'+ico('download','solo')+'</button></div>':')" title="Descarca" class="bapd-bgnone-bdnone-curpointer-fs14-p2">'+ico('download','solo')+'</button></div>');
    });
    h+='<div class="bapd-mt8-dflex-g6">'+
      '<button class="btn bo bsm" onclick="editBio('+_jsArg(id)+(isEN?');document.getElementById(\'bio-att-popup\').remove()">&#9998; Edit</button>':');document.getElementById(\'bio-att-popup\').remove()">&#9998; Editare</button>')+
      (files.length>1?'<button class="btn bo bsm" onclick="downloadBioAttAll('+_jsArg(id)+',\''+key+(isEN?'\')">'+ico('download')+'Download all</button>':'\')">'+ico('download')+'Descarca toate</button>'):'')+
      '</div></div>';
    var popup=document.createElement('div');popup.innerHTML=h;var el=popup.firstChild;
    document.body.appendChild(el);
    // Position near click
    var r=evt.target.getBoundingClientRect();
    el.style.left=Math.min(r.left,window.innerWidth-el.offsetWidth-10)+'px';
    el.style.top=Math.min(r.bottom+4,window.innerHeight-el.offsetHeight-10)+'px';
    // Close on outside click
    setTimeout(function(){document.addEventListener('click',function _cl(e){if(!el.contains(e.target)){el.remove();document.removeEventListener('click',_cl)}})},100);
  });
}
function viewBioAttIdx(id,key,idx){
  // v13.19 - sync user gesture
  var w=window.open('about:blank','_blank');
  if(!w){alert(_M('Browser-ul a blocat fereastra noua. Permite pop-up-uri pentru aceasta aplicatie.'));return}
  (async()=>{
    try{
      var data=await ga('biocide');var rec=data.find(function(x){return String(x.id)===String(id)});if(!rec){w.close();return}
      var files=_getBioAttFiles(rec,key);var att=files[idx];if(!att){w.close();return}
      if(att.on_disk&&att.filename){var file=await attReadFile('biocide',att.filename);w.location=URL.createObjectURL(file);return}
      if(att.data){w.location=att.data;return}
      w.close();
    }catch(e){try{w.close()}catch(_){}errAlert(e,'Nu am putut citi fisierul.','Could not read the file.')}
  })();
}
async function downloadBioAttIdx(id,key,idx){
  var data=await ga('biocide');var rec=data.find(function(x){return String(x.id)===String(id)});if(!rec)return;
  var files=_getBioAttFiles(rec,key);var att=files[idx];if(!att)return;
  if(att.on_disk&&att.filename){try{var file=await attReadFile('biocide',att.filename);saveAs(file,att.name);return}catch(e){alert(_M('Nu pot citi fisierul de pe disc.'))};return}
  if(att.data){var a=document.createElement('a');a.href=att.data;a.download=att.name;a.click()}
}
async function downloadBioAttAll(id,key){
  var data=await ga('biocide');var rec=data.find(function(x){return String(x.id)===String(id)});if(!rec)return;
  var files=_getBioAttFiles(rec,key);
  for(var i=0;i<files.length;i++){
    var att=files[i];
    if(att.on_disk&&att.filename){try{var file=await attReadFile('biocide',att.filename);saveAs(file,att.name)}catch(e){}}
    else if(att.data){var a=document.createElement('a');a.href=att.data;a.download=att.name;a.click()}
  }
}
function uploadBioAtt(id,key){
  const inp=document.createElement('input');inp.type='file';inp.accept='.pdf,.doc,.docx,.jpg,.png,.jpeg';inp.multiple=true;
  inp.onchange=async e=>{const files=Array.from(e.target.files);if(!files.length)return;
    const data=await ga('biocide');const rec=data.find(x=>String(x.id)===String(id));if(!rec)return;
    _migrateBioAtt(rec,key);
    for(const f of files){
      if(f.size>10*1024*1024){alert(_Mf('Fisierul {n} depaseste 10MB.',{n:f.name}));continue}
      if(!_attDirHandle){
        alert(CFG.lang==='en'?'Please configure the attachments folder first.\nGo to: Configure > Files & Backup > Storage Attachments > Choose folder':'Configureaza mai intai folderul de atasamente.\nMergi la: Configurare > Fisiere si backup > Stocare Atasamente > Alege folder atasamente');
        return;
      }
      const idx=rec.attachments[key].length;
      try{const ext=f.name.split('.').pop()||'bin';
        const fname='bio_'+JSON.stringify(id)+'_'+key+'_'+idx+'_'+Date.now()+'.'+ext;
        await attWriteFile('biocide',fname,f);
        rec.attachments[key].push({name:f.name,type:f.type,size:f.size,filename:fname,on_disk:true});
      }catch(err){errAlert(err,'Nu am putut salva fisierul atasat.','Could not save the attached file.');return}
    }
    await pt('biocide',rec);render()};inp.click();
}
async function downloadBioAtt(id,key){
  const data=await ga('biocide');const rec=data.find(x=>String(x.id)===String(id));
  const files=_getBioAttFiles(rec,key);if(!files.length)return;
  const att=files[0];
  if(att.on_disk&&att.filename){
    try{const file=await attReadFile('biocide',att.filename);
      saveAs(file,att.name);return}catch(e){alert(_M('Nu pot citi fisierul de pe disc. Reconecteaza folderul de atasamente din Configurare.'))}
    return;
  }
  if(att.data){const a=document.createElement('a');a.href=att.data;a.download=att.name;a.click()}
}
function viewBioAtt(id,key){
  // v13.19 - sync user gesture
  var w=window.open('about:blank','_blank');
  if(!w){alert(_M('Browser-ul a blocat fereastra noua. Permite pop-up-uri pentru aceasta aplicatie.'));return}
  (async()=>{
    try{
      const data=await ga('biocide');const rec=data.find(x=>String(x.id)===String(id));
      const files=_getBioAttFiles(rec,key);if(!files||!files.length){w.close();return}
      const att=files[0];
      if(att.on_disk&&att.filename){const file=await attReadFile('biocide',att.filename);w.location=URL.createObjectURL(file);return}
      if(att.data){w.location=att.data;return}
      w.close();
    }catch(e){try{w.close()}catch(_){}alert(_M('Nu pot citi fisierul de pe disc. Reconecteaza folderul de atasamente din Configurare.'))}
  })();
}

// ── Avize Biocide (C3+C4) ──
function editBioAvize(prodIdx){
  var isEN=CFG.lang==='en';
  var p=CFG.biocide_products[prodIdx];if(!p)return;
  if(!p.avize)p.avize=[];
  var h='<div id="bio-avize-list">';
  h+=_renderBioAvizeRows(prodIdx);
  h+='</div>';
  h+='<button class="btn bo" onclick="addBioAviz('+prodIdx+(isEN?')" style="margin-top:8px">+ Add authorisation</button>':')" style="margin-top:8px">+ Adauga aviz</button>');
  openM((isEN?'Authorisations — ':'Avize — ')+esc(p.name||'?'),h,
    (isEN?'<button class="btn bo" onclick="closeM();render()">Close</button>':'<button class="btn bo" onclick="closeM();render()">Inchide</button>'));
}
function _renderBioAvizeRows(prodIdx){
  var isEN=CFG.lang==='en';
  var p=CFG.biocide_products[prodIdx];if(!p||!p.avize)return '';
  var h=(isEN?'<table class="dt biod-fs12"><thead><tr><th>Authorisation No.</th><th>Issue date</th><th>Expiry date</th><th>&#215;</th></tr></thead><tbody>':'<table class="dt biod-fs12"><thead><tr><th>Nr. Aviz</th><th>Data emitere</th><th>Data expirare</th><th>&#215;</th></tr></thead><tbody>');
  p.avize.forEach(function(a,ai){
    h+='<tr>'+
      '<td><input value="'+esc(a.nr||'')+'" onchange="CFG.biocide_products['+prodIdx+'].avize['+ai+(isEN?'].nr=this.value;saveCfg()" placeholder="Authorisation No." class="biod-bd1_solid_varbrd-r4-p3_6-w100p-fs11"></td>':'].nr=this.value;saveCfg()" placeholder="Nr. aviz" class="biod-bd1_solid_varbrd-r4-p3_6-w100p-fs11"></td>')+
      '<td><input type="date" value="'+esc(a.date_issued||'')+'" onchange="_bioAvizDate(this,'+prodIdx+','+ai+',\'date_issued\',null,\'save\')" onblur="_bioAvizDateBlur(this,'+prodIdx+','+ai+',\'date_issued\',null,\'save\')" class="biod-bd1_solid_varbrd-r4-p3_6-fs11"></td>'+
      '<td><input type="date" value="'+esc(a.date_expiry||'')+'" onchange="_bioAvizDate(this,'+prodIdx+','+ai+',\'date_expiry\',null,\'save\')" onblur="_bioAvizDateBlur(this,'+prodIdx+','+ai+',\'date_expiry\',null,\'save\')" class="biod-bd1_solid_varbrd-r4-p3_6-fs11"></td>'+
      '<td class="act"><button onclick="CFG.biocide_products['+prodIdx+'].avize.splice('+ai+',1);saveCfg();editBioAvize('+prodIdx+')">'+ico('trash-2','solo')+'</button></td></tr>';
  });
  h+='</tbody></table>';
  return h;
}
function addBioAviz(prodIdx){
  var p=CFG.biocide_products[prodIdx];if(!p)return;
  if(!p.avize)p.avize=[];
  p.avize.push({nr:'',date_issued:'',date_expiry:''});
  saveCfg();editBioAvize(prodIdx);
}
// ═════════════════════════════════════════════════════════════
// v12.61 — Import Excel Balanta de Stocuri (Romanian pharmacy/accounting format)
// ═════════════════════════════════════════════════════════════
// Suporta formatul uzual: header cu "Balanta stocuri", "Data inceput/sfarsit",
// grupuri de coloane Initial|Intrari|Iesiri|Final cu sub-headers Cantitate/Valoare.
// Agregheaza rowurile cu acelasi nume (multi-lot devine o singura inregistrare per tip).
var _bioImportData=null;
async function importBiocideBalanceExcel(){
  var isEN=CFG.lang==='en';
  if(typeof XLSX==='undefined'){alert(_M('Biblioteca XLSX nu este disponibila (offline?).'));return}
  var inp=document.createElement('input');
  inp.type='file';inp.accept='.xlsx,.xls,.xlsm';
  inp.onchange=async function(){
    var f=inp.files[0];if(!f)return;
    try{
      showGen&&showGen(isEN?'Reading the Excel file...':'Se citeste fisierul Excel...');
      var ab=await f.arrayBuffer();
      // 1.0 G2-a (K1b) - o data Excel din antetul balantei iese AAAA-LL-ZZ (cellDates + xlsxIsoDates; dateNF acopera doar numFmt 14), nu
      // „m/d/yy” (citita zi/luna = luna gresita)
      var wb=XLSX.read(ab,{cellDates:true,dateNF:'yyyy-mm-dd'});
      var ws=wb.Sheets[wb.SheetNames[0]];xlsxIsoDates(ws);
      var rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:false,defval:'',dateNF:'yyyy-mm-dd'});
      var parsed=_parseBioBalanceXlsx(rows);
      hideGen&&hideGen();
      if(!parsed||!parsed.products.length){
        alert(_M('Format nerecunoscut. Fisierul trebuie sa fie o balanta de stocuri cu coloane:\n - Id, Cod, Nume produs\n - Grupuri Initial / Intrari / Iesiri / Final\n - Sub-headers Cantitate + Valoare'));
        return;
      }
      _bioImportData=parsed;
      _showBioImportPreview();
    }catch(e){hideGen&&hideGen();errAlert(e,'Nu am putut citi fisierul Excel.','Could not read the Excel file.');console.error(e)}
  };
  inp.click();
}
function _parseBioBalanceXlsx(rows){
  // Gaseste randul cu sub-headers care contine "Cantitate" si "Valoare" in multiple coloane
  var headerIdx=-1;
  for(var i=0;i<Math.min(rows.length,30);i++){
    var r=rows[i]||[];var cnt=0,vals=0;
    r.forEach(function(c){var h=String(c||'').toLowerCase().trim();if(h==='cantitate')cnt++;else if(h==='valoare')vals++});
    if(cnt>=2&&vals>=2){headerIdx=i;break}
  }
  if(headerIdx<0)return null;
  var sub=rows[headerIdx]||[];
  var grp=rows[headerIdx-1]||[];
  // Mapare coloane fixe (pot varia; identificam prin sub-headers)
  var colId=-1,colCod=-1,colNume=-1,colPret=-1;
  sub.forEach(function(h,ci){
    var hh=String(h||'').toLowerCase().trim();
    if((hh==='id'||hh==='id produs'||hh==='cod intern')&&colId<0)colId=ci;
    else if((hh==='cod'||hh==='cod produs')&&colCod<0)colCod=ci;
    else if((hh==='nume'||hh==='denumire'||hh==='denumire produs'||hh==='produs')&&colNume<0)colNume=ci;
    else if((hh==='pret'||hh==='pret unitar')&&colPret<0)colPret=ci;
  });
  if(colNume<0)return null;
  if(colId<0)colId=colNume; // fallback — foloseste numele ca id
  // Identifica perechi Cantitate/Valoare per grup (Initial/Intrari/Iesiri/Final)
  // grp[i] contine "Initial"/"Intrari"/etc la pozitia de start a grupului; sub[i] are Cantitate/Valoare.
  var typeCols={};var currentType=null;
  for(var ci=0;ci<Math.max(sub.length,grp.length);ci++){
    var g=String(grp[ci]||'').toLowerCase().trim();
    if(g.indexOf('initial')>=0||g.indexOf('sold initial')>=0||g.indexOf('stoc initial')>=0)currentType='initial';
    else if(g.indexOf('intrari')>=0||g.indexOf('intrare')>=0)currentType='intrari';
    else if(g.indexOf('iesiri')>=0||g.indexOf('iesire')>=0||g.indexOf('consum')>=0)currentType='iesiri';
    else if(g.indexOf('final')>=0)currentType='final';
    var s=String(sub[ci]||'').toLowerCase().trim();
    if(currentType&&s==='cantitate'&&typeCols[currentType]===undefined)typeCols[currentType]={q:ci,v:-1};
    if(currentType&&s==='valoare'&&typeCols[currentType]&&typeCols[currentType].v<0)typeCols[currentType].v=ci;
  }
  // Extrage perioada din metadata (primele randuri)
  var periodStart='',periodEnd='',year=new Date().getFullYear(),mStart=1,mEnd=12;
  for(var i=0;i<headerIdx;i++){
    var txt=(rows[i]||[]).join(' ');
    var mSt=txt.match(/Data\s+inceput:?\s*(\d{1,2})[.\/\-](\d{1,2})[.\/\-](\d{2,4})/i);
    if(mSt){periodStart=mSt[0];mStart=+mSt[2]||1;year=+mSt[3]||year;if(year<100)year+=2000}
    // 1.0 G2-a (K1b) - si AAAA-LL-ZZ: asa iese o data Excel din celula ei (dateNF)
    var mStI=!mSt&&txt.match(/Data\s+inceput:?\s*(\d{4})-(\d{1,2})-(\d{1,2})/i);
    if(mStI){periodStart=mStI[0];mStart=+mStI[2]||1;year=+mStI[1]||year}
    var mEn=txt.match(/Data\s+sfarsit:?\s*(\d{1,2})[.\/\-](\d{1,2})[.\/\-](\d{2,4})/i);
    if(mEn){periodEnd=mEn[0];mEnd=+mEn[2]||12}
    var mEnI=!mEn&&txt.match(/Data\s+sfarsit:?\s*(\d{4})-(\d{1,2})-(\d{1,2})/i);
    if(mEnI){periodEnd=mEnI[0];mEnd=+mEnI[2]||12}
  }
  // Parseaza randurile produs
  var agg={};
  for(var i=headerIdx+1;i<rows.length;i++){
    var r=rows[i]||[];
    var numeStr=String(r[colNume]||'').trim();
    var idStr=String(r[colId]||'').trim();
    if(!numeStr)continue;
    var numeLow=numeStr.toLowerCase();
    if(numeLow==='total'||numeLow.indexOf('total general')>=0||idStr.toLowerCase()==='total')continue;
    // Extrage qty/val pentru fiecare tip
    // v13.62 - parseLocalNum: balanta vine cu format contabil („12.500,00"), pe care parserul
    // vechi il taia la 12,5. Vezi comentariul din helpers.js.
    function getNum(ci){if(ci<0)return 0;return parseLocalNum(r[ci])}
    var ini={q:typeCols.initial?getNum(typeCols.initial.q):0,v:typeCols.initial?getNum(typeCols.initial.v):0};
    var intr={q:typeCols.intrari?getNum(typeCols.intrari.q):0,v:typeCols.intrari?getNum(typeCols.intrari.v):0};
    var ies={q:typeCols.iesiri?getNum(typeCols.iesiri.q):0,v:typeCols.iesiri?getNum(typeCols.iesiri.v):0};
    // Skip rows fara nicio miscare si fara stoc
    if(ini.q===0&&intr.q===0&&ies.q===0)continue;
    // Agregat pe nume produs (insensibil la majuscule/spatii)
    var key=numeStr.trim().toUpperCase().replace(/\s+/g,' ');
    if(!agg[key]){
      agg[key]={nume:numeStr,cod:String(r[colCod]||'').trim(),ext_id:idStr,
        initial:{q:0,v:0},intrari:{q:0,v:0},iesiri:{q:0,v:0}};
    }
    agg[key].initial.q+=ini.q;agg[key].initial.v+=ini.v;
    agg[key].intrari.q+=intr.q;agg[key].intrari.v+=intr.v;
    agg[key].iesiri.q+=ies.q;agg[key].iesiri.v+=ies.v;
  }
  var products=Object.keys(agg).map(function(k){return agg[k]}).sort(function(a,b){return a.nume.localeCompare(b.nume)});
  return {period:{start:periodStart,end:periodEnd,year:year,monthStart:mStart,monthEnd:mEnd},products:products};
}
// Ghicireste Product Type (TP) dupa cuvinte cheie in nume
function _guessBioTp(name){
  var n=(name||'').toLowerCase();
  if(/sapun|sapun lichid|gel.*maini|alcool sanitar|aniosgel|dermobacter|antisept/.test(n))return 'TP1';
  if(/rodent|raticid/.test(n))return 'TP14';
  if(/insect/.test(n))return 'TP18';
  if(/dezinf.*alim|alim.*dezinf|steril\s*c/.test(n))return 'TP4';
  return 'TP2'; // default: dezinfectant suprafete
}
function _guessBioUnit(name){
  var n=(name||'').toLowerCase();
  if(/tablet|comprimat/.test(n))return 'tablete';
  if(/flacon|bidon|sticla/.test(n))return 'flacon';
  if(/servetel/.test(n))return 'cutie';
  if(/ml|litru|\bl\b/.test(n))return 'flacon';
  return 'buc';
}
function _matchBioProduct(nume){
  var norm=nume.trim().toUpperCase().replace(/\s+/g,' ');
  var p=(CFG.biocide_products||[]).find(function(x){return String(x.name||'').trim().toUpperCase().replace(/\s+/g,' ')===norm});
  return p||null;
}
// v12.85 — fuzzy match pentru import biocide: detecteaza duplicate „DESOGEN AERO" vs „DESOGEN AERO 5L".
// Normalize: strip unitati (L/ML/G/KG/BUC/FLACON/BIDON/CUTIE/TABLETE), procente, volume numerice, punctuatie.
// v12.89 — try-catch defensiv: input cu caractere unicode exotice (RTL, control chars) nu mai crapa dropdown-ul merge/import.
function _normBioForMatch(s){
  try{
    return String(s||'').toUpperCase()
      .replace(/[_\-,;:\/\\]/g,' ')
      .replace(/\b\d+[\.,]?\d*\s*(L|ML|LITRI|MILILITRI|KG|KILOGRAME|G|GR|GRAME|BUC|BUCATI|FL|FLAC|FLACON|FLACOANE|BIDON|BIDOANE|CUTIE|CUTII|TAB|TABLETE|TB|PCS)\b/g,' ')
      .replace(/\b\d+[\.,]?\d*\s*%/g,' ')
      .replace(/\b\d+[\.,]?\d*\b/g,' ')
      .replace(/\s+/g,' ').trim();
  }catch(e){return String(s||'').toUpperCase().trim()}
}
function _tokensBio(s){return _normBioForMatch(s).split(' ').filter(function(t){return t.length>1})}
function _jaccardBio(a,b){
  try{
    var ta={};var tb={};_tokensBio(a).forEach(function(t){ta[t]=1});_tokensBio(b).forEach(function(t){tb[t]=1});
    var ka=Object.keys(ta),kb=Object.keys(tb);if(!ka.length||!kb.length)return 0;
    var inter=0;ka.forEach(function(t){if(tb[t])inter++});
    var uni=ka.length+kb.length-inter;
    return uni?inter/uni:0;
  }catch(e){return 0}
}
// v12.92 — matcher template-uri protocoale GENERICE (fara nume de brand)
// Score = numar cuvinte-cheie matched in numele produsului + bonus daca TP coincide cu tp_hint
function _matchBioTemplate(name,tp){
  try{
    if(!name||typeof BIO_USAGE_TEMPLATES==='undefined')return null;
    var norm=String(name||'').toLowerCase().trim();
    var best=null,bestScore=0;
    Object.keys(BIO_USAGE_TEMPLATES).forEach(function(key){
      var t=BIO_USAGE_TEMPLATES[key];
      if(!t.keywords)return;
      var score=0;
      t.keywords.forEach(function(kw){
        if(norm.indexOf(String(kw||'').toLowerCase())>=0)score++;
      });
      if(tp&&t.tp_hint===tp&&score>0)score+=0.5;
      if(score>bestScore){best=t;bestScore=score}
    });
    return bestScore>0?best:null;
  }catch(e){return null}
}
// Returneaza template-ul dupa cheie tehnica (din dropdown manual)
function _getBioTemplateByKey(key){
  if(!key||typeof BIO_USAGE_TEMPLATES==='undefined')return null;
  return BIO_USAGE_TEMPLATES[key]||null;
}
// Aplica template peste produs EXISTENT - populeaza doar campurile goale (nu suprascrie ce a completat user-ul)
function _applyBioTemplate(product,template){
  if(!product||!template)return 0;
  var changed=0;
  if(!product.active_substances&&template.active_substances){product.active_substances=template.active_substances;changed++}
  if(!product.validity_opened&&template.validity_opened){product.validity_opened=JSON.parse(JSON.stringify(template.validity_opened));changed++}
  if((!product.warnings||!product.warnings.length)&&template.warnings&&template.warnings.length){product.warnings=template.warnings.slice();changed++}
  if(!product.water_req&&template.water_req){product.water_req=template.water_req;changed++}
  if(!product.product_type&&template.tp_hint){product.product_type=template.tp_hint;changed++}
  if(!product.unit&&template.default_um){product.unit=template.default_um;changed++}
  if((!product.usage_profiles||!product.usage_profiles.length)&&template.usage_profiles&&template.usage_profiles.length){
    product.usage_profiles=JSON.parse(JSON.stringify(template.usage_profiles));changed++;
  }
  return changed;
}
// Returneaza top N produse din catalog cu similarity >= threshold (default 0.5)
function _suggestBioProducts(nume,topN,threshold){
  topN=topN||5;threshold=threshold==null?0.5:threshold;
  return (CFG.biocide_products||[]).map(function(p){
    return {prod:p,score:_jaccardBio(nume,p.name||'')};
  }).filter(function(x){return x.score>=threshold}).sort(function(a,b){return b.score-a.score}).slice(0,topN);
}
function _showBioImportPreview(){
  var isEN=CFG.lang==='en';
  if(!_bioImportData)return;
  var d=_bioImportData;var p=d.period;
  var monthOpts=function(sel){return MO.map(function(m,i){return '<option value="'+(i+1)+'"'+(sel===i+1?' selected':'')+'>'+m+'</option>'}).join('')};
  var h='<div class="biod-fs13">';
  h+=(isEN?'<div class="ib inf biod-mb12"><span><strong>Detected period:</strong> ':'<div class="ib inf biod-mb12"><span><strong>Perioada detectata:</strong> ')+esc(p.start||'—')+' → '+esc(p.end||'—')+(isEN?' (year ':' (an ')+esc(p.year)+')<br>'+
    '<strong>'+d.products.length+(isEN?' products</strong> aggregated from the file.</span></div>':' produse</strong> agregate din fisier.</span></div>');
  // Optiuni import
  h+='<div class="pn"><div class="pb">';
  h+=(isEN?'<div class="fr"><div class="fg"><label>Year</label><input type="number" id="bimp-year" value="':'<div class="fr"><div class="fg"><label>An</label><input type="number" id="bimp-year" value="')+esc(p.year)+'" min="2000" max="2099" class="biod-p4_8-bd1_solid_varbrd-r4"></div>';
  h+=(isEN?'<div class="fg"><label>Month for opening stock</label><select id="bimp-m-ini" class="biod-p4_8-bd1_solid_varbrd-r4">':'<div class="fg"><label>Luna pentru Stoc Initial</label><select id="bimp-m-ini" class="biod-p4_8-bd1_solid_varbrd-r4">')+monthOpts(p.monthStart)+'</select></div>';
  h+=(isEN?'<div class="fg"><label>Month for receipts</label><select id="bimp-m-int" class="biod-p4_8-bd1_solid_varbrd-r4">':'<div class="fg"><label>Luna pentru Intrari</label><select id="bimp-m-int" class="biod-p4_8-bd1_solid_varbrd-r4">')+monthOpts(p.monthEnd)+'</select></div>';
  h+=(isEN?'<div class="fg"><label>Month for issues (consumption)</label><select id="bimp-m-ies" class="biod-p4_8-bd1_solid_varbrd-r4">':'<div class="fg"><label>Luna pentru Iesiri (consum)</label><select id="bimp-m-ies" class="biod-p4_8-bd1_solid_varbrd-r4">')+monthOpts(p.monthEnd)+'</select></div>';
  h+='</div></div></div>';
  h+=(isEN?'<div class="ib wrn biod-m10_0-fs12"><span><strong>'+ico('triangle-alert')+'Warning:</strong> existing records for the same period are not replaced — the import adds to them. If you have already entered data for this period manually, delete them first or cancel this import.</span></div>':'<div class="ib wrn biod-m10_0-fs12"><span><strong>'+ico('triangle-alert')+'Atentie:</strong> inregistrarile existente pentru aceeasi perioada nu sunt inlocuite — se adauga in plus. Daca ai introdus deja manual date pentru aceasta perioada, sterge-le intai sau anuleaza acest import.</span></div>');
  // Preview produse
  h+='<div class="biod-oxauto-xh50vh-overauto-bd1_solid_va">';
  h+=(isEN?'<table class="dt biod-m0-fs11"><thead class="biod-possticky-top0-bgneutral-conAccent"><tr><th>Import</th><th>Name in file</th><th class="biod-mw220">Catalogue product</th><th>PT</th><th>Unit</th><th class="biod-taright">Opening Q</th><th class="biod-taright">Opening V</th><th class="biod-taright">Receipts Q</th><th class="biod-taright">Receipts V</th><th class="biod-taright">Issues Q</th><th class="biod-taright">Issues V</th></tr></thead><tbody>':'<table class="dt biod-m0-fs11"><thead class="biod-possticky-top0-bgneutral-conAccent"><tr><th>Import</th><th>Nume din fisier</th><th class="biod-mw220">Produs catalog</th><th>TP</th><th>UM</th><th class="biod-taright">Initial Q</th><th class="biod-taright">Initial V</th><th class="biod-taright">Intrari Q</th><th class="biod-taright">Intrari V</th><th class="biod-taright">Iesiri Q</th><th class="biod-taright">Iesiri V</th></tr></thead><tbody>');
  // v12.85 — suggestions cu fuzzy match; user alege din dropdown daca e +nou sau se potriveste cu produs existent
  d.products.forEach(function(prd,i){
    var match=_matchBioProduct(prd.nume);
    var suggestions=_suggestBioProducts(prd.nume,5,0.5);
    var tp=match?(match.product_type||_guessBioTp(prd.nume)):_guessBioTp(prd.nume);
    var um=match?(match.unit||_guessBioUnit(prd.nume)):_guessBioUnit(prd.nume);
    // Construieste dropdown: default selected = match exact > fuzzy >=0.9 > +nou
    var defaultSel='';
    if(match)defaultSel=match.id;
    else if(suggestions.length>0&&suggestions[0].score>=0.9)defaultSel=suggestions[0].prod.id;
    // Ensure exact match appears in list even if duplicate in suggestions
    var listIds={};suggestions.forEach(function(s){listIds[s.prod.id]=s});
    if(match&&!listIds[match.id])suggestions.unshift({prod:match,score:1});
    var selOpts=(isEN?'<option value="">+ Create new product</option>':'<option value="">+ Creaza produs nou</option>');
    // Lista toate produsele din catalog cu highlighting pentru cele sugerate
    var sortedAll=(CFG.biocide_products||[]).slice().sort(function(a,b){
      var sa=_jaccardBio(prd.nume,a.name||'');var sb=_jaccardBio(prd.nume,b.name||'');
      if(sa!==sb)return sb-sa;
      return String(a.name||'').localeCompare(String(b.name||''));
    });
    sortedAll.forEach(function(p){
      var score=_jaccardBio(prd.nume,p.name||'');
      var label=esc(p.name||p.id);
      var scoreStr='';
      if(match&&match.id===p.id)scoreStr=' \u2713 exact';
      else if(score>=0.9)scoreStr=' ('+Math.round(score*100)+'% match)';
      else if(score>=0.5)scoreStr=' (~'+Math.round(score*100)+'%)';
      selOpts+='<option value="'+esc(p.id)+'"'+(defaultSel===p.id?' selected':'')+'>'+label+scoreStr+'</option>';
    });
    var statusLabel='';
    if(match)statusLabel=(isEN?'<span class="biod-cok-fs11">\u2713 exact match</span>':'<span class="biod-cok-fs11">\u2713 match exact</span>');
    else if(suggestions.length>0&&suggestions[0].score>=0.9)statusLabel='<span class="biod-cinfo-fs11">'+ico('zap')+'auto-match '+Math.round(suggestions[0].score*100)+'%</span>';
    else if(suggestions.length>0)statusLabel='<span class="biod-cwarnink-fs11">? similar '+Math.round(suggestions[0].score*100)+'%</span>';
    else statusLabel=(isEN?'<span class="biod-ctxtL-fs11">+ new</span>':'<span class="biod-ctxtL-fs11">+ nou</span>');
    h+='<tr>'+
      '<td class="biod-tacenter"><input type="checkbox" id="bimp-ck-'+i+'" checked></td>'+
      '<td><strong>'+esc(prd.nume)+(isEN?'</strong><br><span class="biod-fs11-ctxtL">code: ':'</strong><br><span class="biod-fs11-ctxtL">cod: ')+esc(prd.cod||'—')+' | id: '+esc(prd.ext_id||'—')+'</span></td>'+
      '<td><select id="bimp-prod-'+i+'" class="biod-w100p-p3_6-bd1_solid_varbrd-r4-fs11">'+selOpts+'</select><div class="biod-mt2">'+statusLabel+'</div></td>'+
      '<td><input type="text" id="bimp-tp-'+i+'" value="'+esc(tp)+'" class="biod-w45-p2_4-bd1_solid_varbrd-r3-fs11"></td>'+
      '<td><input type="text" id="bimp-um-'+i+'" value="'+esc(um)+'" class="biod-w60-p2_4-bd1_solid_varbrd-r3-fs11"></td>'+
      '<td class="biod-taright">'+fn(prd.initial.q)+'</td><td class="biod-taright">'+fn(Math.round(prd.initial.v*100)/100)+'</td>'+
      '<td class="biod-taright">'+fn(prd.intrari.q)+'</td><td class="biod-taright">'+fn(Math.round(prd.intrari.v*100)/100)+'</td>'+
      '<td class="biod-taright">'+fn(prd.iesiri.q)+'</td><td class="biod-taright">'+fn(Math.round(prd.iesiri.v*100)/100)+'</td>'+
    '</tr>';
  });
  h+='</tbody></table></div>';
  h+=(isEN?'<div class="ib inf biod-mt8-fs11"><span>'+ico('lightbulb')+'<strong>The “Catalogue product” column</strong> lets you pick an existing product instead of creating a duplicate. Fuzzy matching detects variants such as “DESOGEN AERO” vs “DESOGEN AERO 5L”. Check each row: <b>\u2713 exact</b> = identical name \u00B7 <b>'+ico('zap')+'auto-match</b> = very likely match (>=90%) \u00B7 <b>?</b> similar = check manually \u00B7 <b>+ new</b> = no suggestions (new product).</span></div>':'<div class="ib inf biod-mt8-fs11"><span>'+ico('lightbulb')+'<strong>Coloana „Produs catalog"</strong> iti permite sa alegi un produs existent in loc sa creezi duplicat. Fuzzy match detecteaza variante ca „DESOGEN AERO" vs „DESOGEN AERO 5L". Verifica fiecare rand: <b>\u2713 exact</b> = nume identic \u00B7 <b>'+ico('zap')+'auto-match</b> = potrivire foarte probabila (>=90%) \u00B7 <b>?</b> similar = verifica manual \u00B7 <b>+ nou</b> = fara sugestii (produs nou).</span></div>');
  // Totaluri
  var sumIniQ=d.products.reduce(function(s,p){return s+p.initial.q},0);
  var sumIniV=d.products.reduce(function(s,p){return s+p.initial.v},0);
  var sumIntQ=d.products.reduce(function(s,p){return s+p.intrari.q},0);
  var sumIntV=d.products.reduce(function(s,p){return s+p.intrari.v},0);
  var sumIesQ=d.products.reduce(function(s,p){return s+p.iesiri.q},0);
  var sumIesV=d.products.reduce(function(s,p){return s+p.iesiri.v},0);
  h+='<div class="biod-mt10-p8-bgbg-r6-fs12">'+
    (isEN?'<strong>Totals:</strong> Opening: ':'<strong>Totaluri:</strong> Initial: ')+fn(sumIniQ)+(isEN?' units / ':' um / ')+fn(Math.round(sumIniV))+' '+esc(CUR)+' | '+
    (isEN?'Receipts: ':'Intrari: ')+fn(sumIntQ)+(isEN?' units / ':' um / ')+fn(Math.round(sumIntV))+' '+esc(CUR)+' | '+
    (isEN?'Issues: ':'Iesiri: ')+fn(sumIesQ)+(isEN?' units / ':' um / ')+fn(Math.round(sumIesV))+' '+esc(CUR)+'</div>';
  h+='</div>';
  openM(isEN?'Biocide Stock Balance Import — Preview':'Import Balanta Biocide — Previzualizare',h,
    (isEN?'<button class="btn bp" onclick="_doBioImport()">'+ico('check')+'Import</button>':'<button class="btn bp" onclick="_doBioImport()">'+ico('check')+'Importa</button>')+
    (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button>':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button>'));
  attachDirtyTracking();
}
async function _doBioImport(){
  var isEN=CFG.lang==='en';
  if(!_bioImportData){closeM();return}
  var d=_bioImportData;
  var year=parseInt(document.getElementById('bimp-year').value)||d.period.year;
  var mIni=parseInt(document.getElementById('bimp-m-ini').value)||d.period.monthStart;
  var mInt=parseInt(document.getElementById('bimp-m-int').value)||d.period.monthEnd;
  var mIes=parseInt(document.getElementById('bimp-m-ies').value)||d.period.monthEnd;
  var added=0,newProds=0;
  if(!CFG.biocide_products)CFG.biocide_products=[];
  for(var i=0;i<d.products.length;i++){
    var ck=document.getElementById('bimp-ck-'+i);
    if(!ck||!ck.checked)continue;
    var p=d.products[i];
    var tp=(document.getElementById('bimp-tp-'+i).value||'TP2').trim().toUpperCase();
    var um=(document.getElementById('bimp-um-'+i).value||'buc').trim();
    // v12.85 — user alege din dropdown: produs existent (PID) sau „+ nou" (valoare goala)
    // v12.88 — defensiv: daca chosenPid nu exista in catalog (sync intre deschidere preview si click), fallback la create
    var sel=document.getElementById('bimp-prod-'+i);
    var chosenPid=sel?sel.value:'';
    var pid;
    var existing=chosenPid?(CFG.biocide_products||[]).find(function(x){return x.id===chosenPid}):null;
    if(existing){pid=existing.id;if(!existing.product_type)existing.product_type=tp;if(!existing.unit)existing.unit=um}
    else{
      pid=(typeof genId==='function'?genId('bp'):'bp_'+Date.now()+'_'+i);
      var newP={id:pid,name:p.nume,product_type:tp,unit:um,code:p.cod,avize:[]};
      // v12.91 — auto-populare protocol din template RO la import Excel
      var tpl2=_matchBioTemplate(p.nume,tp);
      if(tpl2)_applyBioTemplate(newP,tpl2);
      CFG.biocide_products.push(newP);
      newProds++;
    }
    // Creeaza inregistrari biocide
    if(p.initial.q>0||p.initial.v>0){
      await pt('biocide',{id:(typeof genId==='function'?genId('bio'):'bio_'+Date.now()+'_i'+i),year:year,month:mIni,type:'stoc_initial',product_id:pid,product_type:tp,unit:um,quantity:p.initial.q,value_lei:p.initial.v,lot:'',_createdBy:getCurrentUser?getCurrentUser():'',notes:'Import Excel balanta '+(d.period.start||'')+'→'+(d.period.end||'')});added++;
    }
    if(p.intrari.q>0||p.intrari.v>0){
      await pt('biocide',{id:(typeof genId==='function'?genId('bio'):'bio_'+Date.now()+'_in'+i),year:year,month:mInt,type:'intrare',product_id:pid,product_type:tp,unit:um,quantity:p.intrari.q,value_lei:p.intrari.v,lot:'',_createdBy:getCurrentUser?getCurrentUser():'',notes:'Import Excel balanta '+(d.period.start||'')+'→'+(d.period.end||'')});added++;
    }
    if(p.iesiri.q>0||p.iesiri.v>0){
      await pt('biocide',{id:(typeof genId==='function'?genId('bio'):'bio_'+Date.now()+'_ie'+i),year:year,month:mIes,type:'iesire',product_id:pid,product_type:tp,unit:um,quantity:p.iesiri.q,value_lei:p.iesiri.v,lot:'',_createdBy:getCurrentUser?getCurrentUser():'',notes:'Import Excel balanta '+(d.period.start||'')+'→'+(d.period.end||'')});added++;
    }
  }
  if(newProds>0)await saveCfg();
  _bioImportData=null;
  closeM();
  showToast(isEN?'Import successful: '+added+' records'+(newProds>0?' ('+newProds+' new products added to the catalogue)':''):'Import reusit: '+added+' inregistrari'+(newProds>0?' ('+newProds+' produse noi adaugate in CFG)':''));
  if(typeof logActivity==='function')logActivity(isEN?'Biocide stock balance Excel import: +'+added+' records, '+newProds+' new products':'Import Excel balanta biocide: +'+added+' inregistrari, '+newProds+' produse noi');
  render();
}

// v0.16 - UM-ul produsului se salveaza ca in lista romaneasca (cheie); in engleza se afiseaza tradus. Valorile scrise de
// mana de user (altele decat lista) raman cum au fost scrise.
var _BIO_UNIT_EN={buc:'pcs',flacon:'bottle',bidon:'canister',cutie:'box',tablete:'tablets'};
function bioUnitLabel(u){return (CFG.lang==='en'&&_BIO_UNIT_EN[u])||u}
