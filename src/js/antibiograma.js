// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Antibiograma Locala
// ═════════════════════════════════════════════════════════════

// 5B.1 — ANTIBIOGRAMA LOCALA
// ═══════════════════════════════════════════════════════════════
// buildAntibiogramMatrix — citeste din lab_isolates (prioritar) sau iaam (fallback)
// filters: {year, section, sampleType, source, period, firstIsolateOnly}
// 0.21 (R3; din CPIAAM 14.4) - cheia pseudonima a pacientului pe izolat: initiale + data nasterii + sex; fara initiale, buletinul.
// REGULA DE REZERVA (RO 14.4), pentru izolatele fara data nasterii si fara sex — toate cele importate inainte de 0.21 si tot
// demo-ul: cheia ramane initialele (doar literele, majuscule), cu data si sexul goale. Deci aceleasi initiale + aceeasi specie
// in perioada = acelasi pacient, ORICARE ar fi sectia. Pretul: doi pacienti diferiti cu aceleasi initiale si aceeasi specie se
// socotesc unul (un izolat in minus); de aceea raportul microbiologic spune cate izolate au fost legate asa. Un izolat cu data
// si sex si unul fara, ale aceluiasi pacient, au chei diferite: se numara de doua ori (nu se presupune ca sunt acelasi).
function labPatientKey(r){
  var pk=String((r&&r.patient_initials)||'').replace(/[^A-Za-z]/g,'').toUpperCase();
  if(!pk)return 'b:'+((r&&(r.nr_buletin||r.id))||'');
  return 'p:'+pk+'|'+((r&&r.patient_dob)||'')+'|'+String((r&&r.patient_sex)||'').toUpperCase().slice(0,1);
}
// true cand cheia s-a facut prin regula de rezerva: are initiale, dar nici data nasterii, nici sexul
function labPatientKeyFallback(r){
  return !!String((r&&r.patient_initials)||'').replace(/[^A-Za-z]/g,'')&&!(r&&r.patient_dob)&&!(r&&r.patient_sex);
}
// Primul izolat pe pacient si specie, in ordinea datei (CLSI M39 / EARS-Net) — o singura implementare, pentru Antibiograma
// locala si pentru indicatorii EARS-Net. `spFn(r)` da specia; null = izolatul nu intra deloc. `legateRezerva` = cate izolate
// au fost socotite repetari ale unui izolat anterior DOAR pe regula de rezerva (initiale fara data nasterii si sex).
function labFirstIsolates(lista,spFn){
  var seen={},legate=0;
  var izo=lista.slice().sort(function(a,b){return String(a.date||'').localeCompare(String(b.date||''))}).filter(function(r){
    var sp=spFn(r);if(sp===null||sp===undefined)return false;
    var k=String(sp).toLowerCase()+'|'+labPatientKey(r);
    if(seen[k]){if(labPatientKeyFallback(r))legate++;return false}
    seen[k]=true;return true;
  });
  return {izolate:izo,legateRezerva:legate};
}
function buildAntibiogramMatrixFromLab(isolates,filters){
  let data=isolates.filter(r=>r.year===(filters.year||A.year));
  if(filters.section)data=data.filter(r=>r.section===filters.section);
  if(filters.sampleType)data=data.filter(r=>r.sample_type===filters.sampleType);
  if(filters.source==='iaam')data=data.filter(r=>r.source==='iaam');
  else if(filters.source==='lab')data=data.filter(r=>r.source==='lab');
  if(filters.period){
    var pm={T1:[1,2,3],T2:[4,5,6],T3:[7,8,9],T4:[10,11,12]};
    if(pm[filters.period])data=data.filter(r=>{var m=r.date?parseInt(r.date.split('-')[1]):0;return pm[filters.period].includes(m)});
  }
  if(filters.firstIsolateOnly){
    // v14.1 (decizia 4) - primul izolat pe PACIENT si specie in perioada (CLSI M39, EARS-Net), nu pe buletin: un pacient
    // cu trei hemoculturi pozitive cu aceeasi tulpina intra o data, nu de trei ori. Cheia pacientului e pseudonima, din
    // ce exista deja pe izolat — initialele —, fara nicio data noua stocata (regula „fara identificatori”). Izolatul fara
    // initiale cade pe numarul buletinului (comportamentul vechi). Coliziunile (aceleasi initiale, alt pacient) sunt
    // rare si duc doar la un izolat in minus; se spune langa bifa. Ordinea e cronologica: „primul” e cel mai vechi.
    // v14.4 - aliniat cu editia EU: cheia pacientului = initiale + data nasterii + sex (cele trei date permise de regula
    // de scop), FARA sectie — pacientul se muta intre sectii, iar aceeasi tulpina ar intra de doua ori. Data nasterii si
    // sexul se pastreaza la import cand laboratorul le da (coloane dedicate sau deduse din CNP, care nu se stocheaza).
    // [comentariile v14.1 si v14.4 copiate din CPIAAM 14.12; 0.21 (R3) — inainte, din 0.12, cheia EU era initiale + sectie]
    data=labFirstIsolates(data,function(r){return String(r.organism_code||r.organism||'')}).izolate;
  }

  const gMap={};
  data.forEach(r=>{
    if(!r.susceptibility||r.susceptibility.length===0)return;
    const key=r.organism_code||r.organism;
    if(!gMap[key])gMap[key]={code:r.organism_code||'',name:r.organism,isolates:[],iaamCount:0};
    gMap[key].isolates.push(r.susceptibility);
    if(r.source==='iaam')gMap[key].iaamCount++;
  });

  const atbSet=new Set();
  // 0.24: coloana se alege dupa codul din lista (atcCanon): un izolat nemigrat (J01XX05) intra la J01XE01, nu se pierde
  Object.values(gMap).forEach(gd=>{gd.isolates.forEach(sus=>{sus.forEach(s=>{if(s.atb_code)atbSet.add(atcCanon(s.atb_code,s.atb_name))})})});
  const atbCols=[];
  (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(grp=>{grp.items.forEach(atb=>{if(atbSet.has(atb.a))atbCols.push({code:atb.a,name:atbLabel(atb.a,atb.n),group:grp.g})})});

  const germeni=Object.values(gMap).map(gd=>{
    const count=gd.isolates.length;
    const atbs=atbCols.map(ac=>{
      let tested=0,susceptible=0;
      gd.isolates.forEach(sus=>{
        const entry=sus.find(s=>atcCanon(s.atb_code,s.atb_name)===ac.code);
        if(entry){tested++;if(entry.result==='S')susceptible++}
      });
      return{code:ac.code,name:ac.name,tested,susceptible,pctS:tested>0?Math.round(susceptible/tested*100):null};
    });
    return{code:gd.code,name:gd.name,count,iaamCount:gd.iaamCount,atbs};
  }).sort((a,b)=>b.count-a.count);
  return{germeni,atbCols,totalIsolates:data.length,totalIAAM:data.filter(r=>r.source==='iaam').length};
}

// Legacy wrapper — fallback pe IAAM daca lab_isolates gol
function buildAntibiogramMatrix(cases,year,secFilter){
  const filtered=cases.filter(r=>r.year===year&&(!secFilter||r.section===secFilter));
  const gMap={};
  filtered.forEach(r=>{
    (r.germeni||[]).forEach(g=>{
      if(!g.susceptibility||g.susceptibility.length===0)return;
      const key=g.code||g.name;
      if(!gMap[key])gMap[key]={code:g.code,name:g.name,isolates:[]};
      gMap[key].isolates.push(g.susceptibility);
    });
  });
  const atbSet=new Set();
  Object.values(gMap).forEach(gd=>{gd.isolates.forEach(sus=>{sus.forEach(s=>{atbSet.add(atcCanon(s.atb_code,s.atb_name))})})});
  const atbCols=[];
  (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(grp=>{grp.items.forEach(atb=>{if(atbSet.has(atb.a))atbCols.push({code:atb.a,name:atbLabel(atb.a,atb.n),group:grp.g})})});
  const germeni=Object.values(gMap).map(gd=>{
    const count=gd.isolates.length;
    const atbs=atbCols.map(ac=>{
      let tested=0,susceptible=0;
      gd.isolates.forEach(sus=>{const entry=sus.find(s=>atcCanon(s.atb_code,s.atb_name)===ac.code);if(entry){tested++;if(entry.result==='S')susceptible++}});
      return{code:ac.code,name:ac.name,tested,susceptible,pctS:tested>0?Math.round(susceptible/tested*100):null};
    });
    return{code:gd.code,name:gd.name,count,atbs};
  }).sort((a,b)=>b.count-a.count);
  return{germeni,atbCols};
}

var _abgSource='lab'; // 'lab' = from lab_isolates, 'iaam' = fallback
// 1.2+ (povestea pe Antibiograma, 23.12.2026) - cifrele unui an, pe lunile 1..m2: izolatele, cate din IAAM, numararea pe germene si rezultatele S din
// toate cele testate. useLab = din laborator; altfel germenii cu antibiograma din fisele IAAM. Fara niciun rezultat testat media e null, nu 0.
function _abgYear(labData,cases,y,useLab,m2){
  var o={n:0,iaam:0,germs:{},rez:{},s:0,t:0},inM=function(d,m){var k=+String(d||'').slice(5,7)||+m||0;return !k||k<=m2};
  var add=function(k,sus){o.n++;o.germs[k]=(o.germs[k]||0)+1;var z=o.rez[k]||(o.rez[k]={s:0,t:0});(sus||[]).forEach(function(x){o.t++;z.t++;if(x.result==='S'){o.s++;z.s++}})};
  if(useLab)labData.forEach(function(r){if(r.year!==y||!inM(r.date))return;if(r.source==='iaam')o.iaam++;add(r.organism_code||r.organism,r.susceptibility)});
  else cases.forEach(function(r){if(r.year===y&&inM(null,r.month))(r.germeni||[]).forEach(function(g){if(g.susceptibility&&g.susceptibility.length)add(g.code||g.name,g.susceptibility)})});
  o.mean=o.t>0?o.s/o.t*100:null;return o;
}
// perechile germen–antibiotic cu cel putin minN izolate testate, fara rezistentele naturale ale speciei (XDR_INTRINSIC, prin _mdrIntrinsic): matricea
// le arata pe toate, dar o rezistenta naturala nu e o constatare. test(pctS) alege; cele cu cele mai multe izolate nesensibile primele.
function abgPairs(germeni,test,minN){
  var out=[];
  germeni.forEach(function(g){
    var nat=_mdrIntrinsic({name:g.name}),pre=nat?nat.pre:[];
    g.atbs.forEach(function(a){if(a.tested>=minN&&test(a.pctS)&&!pre.some(function(p){return a.code.indexOf(p)===0}))out.push({germ:g.name,atb:a.name,pct:a.pctS,n:a.tested,rez:a.tested-a.susceptible})});
  });
  return out.sort(function(a,b){return b.rez-a.rez||a.pct-b.pct});
}
function _abgGoMx(){var m=document.getElementById('abg-matrix-wrap');if(m&&m.scrollIntoView)m.scrollIntoView({block:'start'})}
// in locul cardurilor: cat e „cel putin MDR” (cifra paginii XDR), cate izolate si ce germeni, unde e sensibilitatea sub 50 % (pragul rosu al
// matricei, cel putin 10 testate), la ce raspunde germenul cel mai frecvent (cel putin 80 %, pragul verde), ce se raporteaza.
async function _abgStoryHTML(labData,useLab,isEN){
  var E=isEN,y=A.year,cases=await ga('iaam'),c=_abgYear(labData,cases,y,useLab,12),P=[];
  var mx=0;(useLab?labData:cases).forEach(function(r){if(r.year===y)mx=Math.max(mx,+String(r.date||'').slice(5,7)||(useLab?0:+r.month)||0)});mx=mx||12;
  var p=_abgYear(labData,cases,y-1,useLab,mx),perP=(mx<12?periodLabel(1,mx)+' ':'')+(y-1);
  var iso=function(k){return E?k+' '+enPl(k,'isolate','isolates'):roNum(k,'izolate','izolat')},pw=E?['pairs','pair']:['perechi','pereche'],aw=E?['antibiotics','antibiotic']:['antibiotice','antibiotic'];
  var dx=useLab?await xdrRun(y,0):null,M=dx?await _xdrMdrCmp(dx,E):null,hasM=!!(M&&M.p!=null);
  var ms=stTrend(c.mean,p.mean,'pp','up',E,0),mt=function(tr,v,dec){return tr?', '+tr.word+(tr.d?' ('+fnd(v,dec)+'%)':''):''};
  var title=hasM?(E?'At least MDR in '+y+': ':'Cel putin MDR in '+y+': ')+stW(M.tr?M.tr.cls:'b',fnd(M.p,1)+'%')+(E?' of classifiable isolates':' din izolatele clasificabile')+mt(M.tr,M.pp,1)
    :(E?'Mean susceptibility in '+y+': ':'Sensibilitatea medie in '+y+': ')+stW(ms?ms.cls:'b',c.mean==null?nd():fnd(c.mean,0)+'%')+mt(ms,p.mean,0);
  // (1) izolatele si germenii cei mai frecventi
  var gt=Object.keys(c.germs).map(function(k){return [germenName(k)||k,c.germs[k]]}).sort(function(a,b){return b[1]-a[1]});
  P.push((E?'<b>'+iso(c.n)+'</b>':'<b>'+iso(c.n)+'</b>')+(p.n?' ('+p.n+' in '+perP+')':'')+(E?', most often ':', cel mai des ')+stList(gt,'b',E,E?['organisms','organism']:['germeni','germen'],'_abgGoMx()')+'.');
  // (2) unde e sensibilitatea sub 50 %; loturile care au doar rezistentele nu pot da un procent de sensibilitate
  var G=(useLab?buildAntibiogramMatrixFromLab(labData,{year:y}):buildAntibiogramMatrix(cases,y,'')).germeni,part=dx&&dx.nrLoturiComplete<dx.nrLoturi;
  var shA=function(s){return String(s).replace(/ \([^()]*\)$/,'')};   // fara sinonimul din paranteza (intreg in antetul matricei)
  var nm=function(x){return [x.germ+' – '+shA(x.atb),x.pct+'%']};
  if(part)P.push(stW('wn',E?(dx.nrLoturi-dx.nrLoturiComplete)+' of '+dx.nrLoturi+' imports contain only resistant results':(dx.nrLoturi-dx.nrLoturiComplete)+' din '+roNum(dx.nrLoturi,'importuri','import')+' au doar rezultatele rezistente')+
    (E?', so the susceptibility percentages below look lower than they are.':', deci procentele de sensibilitate de mai jos par mai mici decat sunt.'));
  else{
    var lo=abgPairs(G,function(v){return v<50},10);
    P.push(lo.length?(E?'Susceptibility below 50%: ':'Sensibilitate sub 50%: ')+stList(lo.map(nm),'al',E,pw,'_abgGoMx()')+(E?'; natural resistance is not counted.':'; rezistentele naturale nu se numara.')
      :(E?'No organism has a susceptibility below 50% to an antibiotic tested on at least 10 isolates.':'Niciun germen nu are sensibilitatea sub 50% la un antibiotic testat pe cel putin 10 izolate.'));
    // (3) la ce raspunde germenul cel mai frecvent
    var hi=G.length?abgPairs([G[0]],function(v){return v>=80},10).sort(function(a,b){return b.pct-a.pct||b.n-a.n}):[];
    if(hi.length)P.push(esc(G[0].name)+(E?' stays susceptible (at least 80%) to ':' ramane sensibil (cel putin 80%) la ')+stList(hi.map(function(x){return [shA(x.atb),x.pct+'%']}),'ok',E,aw,'_abgGoMx()')+'.');
  }
  // (4) ce se raporteaza: pagina XDR
  if(dx){var nr=dx.kpi.raportabile,au=E?esc(cpv('authorities.publicHealthDir')):esc(phDir('n'));
    P.push((nr?stW('al',E?iso(nr)+' to report to '+au:iso(nr)+' de raportat la '+au):stW('ok',E?'No isolate to report to '+au:'Niciun izolat de raportat la '+au))+'. '+stA("nav('xdr')",E?'See the alerts':'Vezi alertele')+'.')}
  // (5) cate vin din cazurile IAAM
  if(useLab&&c.iaam)P.push(iso(c.iaam)+' ('+stPct(c.iaam,c.n)+(E?') '+enPl(c.iaam,'comes','come')+' from HAI cases.':c.iaam===1?') provine din cazuri IAAM.':') provin din cazuri IAAM.'));
  // 1.4: lista care se deschide din fiecare cifra (cifra.js)
  var gw=E?['organisms','organism']:['germeni','germen'],mxF={js:'_abgGoMx()',own:1,l:E?'See the matrix':'Vezi matricea'};
  var opG=function(){return {t:E?iso(c.n)+' by organism':(c.n===1?'Izolatul':'Cele '+iso(c.n))+' pe germeni',s:E?'the most frequent first':'cei mai frecventi primii',h:cfBars(gt.map(function(x){return {l:x[0],n:x[1]}}),{w:gw,more:mxF})}};
  var F=[{v:c.n,l:E?'isolates':'izolate',sub:p.n?p.n+' in '+perP:'',open:c.n>0&&opG},
    {v:c.mean==null?nd():fnd(c.mean,0)+'%',l:E?'mean susceptibility':'sensibilitate medie',st:c.mean==null||part?'':c.mean>=70?'ok':'wn',sub:c.mean==null?(E?'no result tested':'niciun rezultat testat'):p.mean!=null?fnd(p.mean,0)+'% in '+perP:'',
      open:c.mean!=null&&function(){return {t:cfHow(fnd(c.mean,0)+'%'),s:E?'results S out of all tested; the most tested organisms first':'rezultatele S din toate cele testate; germenii cu cele mai multe rezultate primii',
        h:cfCalc([{v:fn(c.s),l:E?'susceptible results (S)':'rezultate sensibile (S)'},':',{v:fn(c.t),l:E?'results tested':'rezultate testate'},'=',{v:fnd(c.mean,0)+'%',l:E?'mean susceptibility':'sensibilitate medie'}])+
          cfBars(Object.keys(c.rez).filter(function(k){return c.rez[k].t>0}).map(function(k){return {l:germenName(k)||k,k:c.rez[k].s,d:c.rez[k].t}}).sort(function(a,b){return b.d-a.d}),{w:gw,more:mxF})}}}];
  if(hasM)F.push({v:fnd(M.p,1)+'%',l:E?'at least MDR':'cel putin MDR',st:M.tr&&M.tr.cls!=='b'?M.tr.cls:'',sub:M.t.mdrPlus+(E?' of '+M.t.clasificate+' classifiable':' din '+M.t.clasificate+' clasificabile'),
    open:M.t.mdrPlus>0&&function(){return _xdrMdrPanel(dx,M,{js:"nav('xdr')",l:E?'Open the MDR/XDR/PDR page':'Deschide pagina MDR/XDR/PDR'})}});
  F.push(useLab?{v:c.iaam,l:E?'isolates from HAI cases':'izolate din cazuri IAAM',sub:stPct(c.iaam,c.n),
    open:c.iaam>0&&function(){return {t:E?iso(c.iaam)+' from HAI cases':(c.iaam===1?'Un izolat din cazuri IAAM':'Cele '+iso(c.iaam)+' din cazuri IAAM'),s:E?'by ward':'pe sectii',
      h:cfBars(cfCount(labData.filter(function(r){return r.year===y&&r.source==='iaam'}),function(r){return r.section},rSec,null,cfNoWard(E)),{w:E?['wards','ward']:['sectii','sectie'],more:{js:"nav('iaam')",l:E?'Open the HAI cases page':'Deschide pagina IAAM'}})}}}
    :{v:gt.length,l:E?'organisms':'germeni',open:gt.length>0&&opG});
  return stBox({title:title,paras:P,figs:F});
}
// 1.0+ J5a (sistemul J) - pagina Antibiograma pe clase (styles.css, „Antibiograma (J5)”); asezarea si marimea matricei raman cele de azi.
async function rAntibiograma(el){
  var isEN=CFG.lang==='en';
  const labData=await ga('lab_isolates');
  const useLab=labData.length>0;
  _abgSource=useLab?'lab':'iaam';

  // izolatele anului: din laborator, altfel germenii cu antibiograma din fisele IAAM
  const totalIsolates=_abgYear(labData,await ga('iaam'),A.year,useLab,12).n;

  // Collect unique sample types from lab data
  const sampleTypes=[...new Set(labData.filter(r=>r.year===A.year).map(r=>r.sample_type).filter(Boolean))].sort();

  // Info box / fallback warning
  let h='';
  // 0.34 (54) - nici laborator, nici germeni din fisele IAAM: caseta goala comuna cu importul (caseta galbena spune
  // „se afiseaza datele din cazurile IAAM”, fals cand nu exista niciunul)
  if(!useLab&&!totalIsolates){
    h+=emptyState((isEN?'No data imported from the laboratory for ':'Nu exista date importate din laborator pentru ')+A.year+'.',
      {label:(isEN?'Import laboratory results':'Importa rezultate de laborator'),onclick:'importLabCSV()',ico:'folder-open'},'antibiograma');
  } else if(!useLab){
    h+=(isEN?'<div class="ib wrn"><span>No data imported from the laboratory. Showing the data from HAI cases.<br>':'<div class="ib wrn"><span>Nu exista date importate din laborator. Se afiseaza datele din cazurile IAAM.<br>')+
      (isEN?'<strong>Import the laboratory data</strong> for the full antibiogram.</span></div>':'<strong>Importa datele din laborator</strong> pentru antibiograma completa.</span></div>');
  }
  // 1.2+ (povestea pe Antibiograma) - in locul cardurilor si al casetei care repeta numarul de izolate
  if(totalIsolates)h+=await _abgStoryHTML(labData,useLab,isEN);

  // Filtre + butoane
  var secOpts=(isEN?'<option value="">All wards</option>':'<option value="">Toate sectiile</option>')+(CFG.sections||[]).map(s=>'<option value="'+esc(s.id)+'">'+esc(sn(s))+'</option>').join('');
  var sampleOpts=(isEN?'<option value="">All sample types</option>':'<option value="">Toate tipurile</option>')+sampleTypes.map(t=>'<option value="'+esc(t)+'">'+esc(labSampleLabel(t,isEN))+'</option>').join('');

  h+=(isEN?'<div class="pn"><div class="ph abg-ph"><h3>Local Antibiogram</h3>':'<div class="pn"><div class="ph abg-ph"><h3>Antibiograma Locala</h3>')+
    '<div class="abg-acts">'+
    // v0.13 - ordinea de pe toate paginile: uneltele, apoi importul si exporturile, la dreapta
    '<button class="btn bo bsm" onclick="labAliasDialog()">'+(CFG.lang==='en'?'Unrecognised names':'Denumiri nerecunoscute')+'</button>'+
    '<button class="btn bo bsm" onclick="nav(\'xdr\')">'+(CFG.lang==='en'?'See the MDR / XDR classification':'Vezi clasificarea MDR / XDR')+'</button>'+
    '<button class="btn bw bsm" onclick="genAntibiogramaWord()">'+T('abg_export_word')+'</button>'+
    '<button class="btn bw bsm" onclick="genAntibiogramaWHONET()">'+T('abg_export_whonet')+'</button>'+
    // 1.2 (comparatia cu CPIAAM 14.27, grupul 4) - importul e actiunea principala a paginii (in 14.27 era butonul plin): ultimul, la dreapta, plin
    '<button class="btn bp bsm" onclick="importLabCSV()">'+ico('folder-open')+(isEN?'Import laboratory results':'Importa rezultate de laborator')+'</button>'+
    '</div></div><div class="pb">';

  // Filter row
  h+='<div class="abg-filters">';
  h+='<select id="abg-sec-filter" onchange="abgRefreshMatrix()" class="abg-sel">'+secOpts+'</select>';
  if(useLab){
    h+='<select id="abg-sample-filter" onchange="abgRefreshMatrix()" class="abg-sel">'+sampleOpts+'</select>';
    h+='<select id="abg-source-filter" onchange="abgRefreshMatrix()" class="abg-sel">'+
      (isEN?'<option value="">Source: All</option><option value="iaam">HAI only</option><option value="lab">Non-HAI only</option></select>':'<option value="">Sursa: Toate</option><option value="iaam">Doar IAAM</option><option value="lab">Doar non-IAAM</option></select>');
    h+='<select id="abg-period-filter" onchange="abgRefreshMatrix()" class="abg-sel">'+
      (isEN?'<option value="">Full year</option><option value="T1">Q1 (Jan-Mar)</option><option value="T2">Q2 (Apr-Jun)</option><option value="T3">Q3 (Jul-Sep)</option><option value="T4">Q4 (Oct-Dec)</option></select>':'<option value="">Anul complet</option><option value="T1">T1 (Ian-Mar)</option><option value="T2">T2 (Apr-Iun)</option><option value="T3">T3 (Iul-Sep)</option><option value="T4">T4 (Oct-Dec)</option></select>');
    h+=(isEN?'<label class="abg-first"><input type="checkbox" id="abg-first-isolate" onchange="abgRefreshMatrix()" title="First isolate per patient and species (CLSI M39 / EARS-Net). The patient is recognised by initials + date of birth + sex when the laboratory supplied them; without initials, by report number."> First isolate per patient</label>':'<label class="abg-first"><input type="checkbox" id="abg-first-isolate" onchange="abgRefreshMatrix()" title="Primul izolat pe pacient si specie (CLSI M39 / EARS-Net). Pacientul se recunoaste dupa initiale + data nasterii + sex, cand laboratorul le-a dat; fara initiale, dupa numarul buletinului."> Primul izolat/pacient</label>');   // 0.21 title din CPIAAM 14.12
  }
  h+='</div>';

  // Legenda
  h+='<div class="abg-legend">'+
    '<span><i class="abg-s"></i> '+T('abg_verde')+'</span>'+
    '<span><i class="abg-i"></i> '+T('abg_galben')+'</span>'+
    '<span><i class="abg-r"></i> '+T('abg_rosu')+'</span>'+
    // 1.4 (tabelele) - celula netestata e goala, deci si patratelul ei din legenda
    '<span><i class="abg-na"></i> '+T('abg_gri')+'</span>'+
    '<span class="abg-low">'+T('abg_low_n')+'</span>'+
  '</div>';
  h+='<div id="abg-matrix-wrap"></div>';
  h+='</div></div>';

  // Istoric importuri (doar daca useLab)
  if(useLab){
    var batches={};
    labData.filter(r=>r.year===A.year).forEach(r=>{
      var b=r._import_batch||'—';
      if(!batches[b])batches[b]={count:0,date:r._createdAt||''};
      batches[b].count++;
      if(r._createdAt&&r._createdAt>batches[b].date)batches[b].date=r._createdAt;
    });
    var batchList=Object.entries(batches);
    if(batchList.length>0){
      h+=(isEN?'<div class="pn abg-sec"><div class="ph"><h3>Laboratory Import History</h3></div><div class="pb abg-scroll">':'<div class="pn abg-sec"><div class="ph"><h3>Istoric Importuri Laborator</h3></div><div class="pb abg-scroll">')+
        (isEN?'<table class="dt"><thead><tr><th>Batch / Label</th><th>No. of isolates</th><th>Import date</th><th>Actions</th></tr></thead><tbody>':'<table class="dt"><thead><tr><th>Batch / Label</th><th>Nr. izolate</th><th>Data import</th><th>Actiuni</th></tr></thead><tbody>');
      batchList.forEach(([b,info])=>{
        h+='<tr><td>'+esc(b)+'</td><td>'+info.count+'</td><td>'+(info.date?esc(fmtDate(dateISO(new Date(info.date)))):'—') /* v0.7 - _createdAt e marca UTC: ziua locala, formatul aplicatiei */+'</td>'+
          '<td class="act"><button onclick="labDeleteBatch('+_jsArg(b)+')" title="'+
          (CFG.lang==='en'?'Delete this whole import':'Sterge tot acest import')+'">'+ico('trash-2','solo')+'</button></td></tr>';
      });
      h+='</tbody></table></div></div>';
    }
  }

  el.innerHTML=h;
  abgRefreshMatrix();
}

async function abgRefreshMatrix(){
  const wrap=document.getElementById('abg-matrix-wrap');if(!wrap)return;
  const secFilter=document.getElementById('abg-sec-filter')?.value||'';
  let germeni,atbCols;

  if(_abgSource==='lab'){
    const labData=await ga('lab_isolates');
    const filters={year:A.year,section:secFilter,
      sampleType:document.getElementById('abg-sample-filter')?.value||'',
      source:document.getElementById('abg-source-filter')?.value||'',
      period:document.getElementById('abg-period-filter')?.value||'',
      firstIsolateOnly:document.getElementById('abg-first-isolate')?.checked||false};
    var result=buildAntibiogramMatrixFromLab(labData,filters);
    germeni=result.germeni;atbCols=result.atbCols;
  } else {
    const cases=await ga('iaam');
    var result2=buildAntibiogramMatrix(cases,A.year,secFilter);
    germeni=result2.germeni;atbCols=result2.atbCols;
  }

  if(germeni.length===0||atbCols.length===0){_abgMx=null;wrap.innerHTML='<p class="abg-empty">'+T('abg_no_data')+'</p>';return}
  _abgMx={germeni:germeni,atbCols:atbCols};
  abgDrawMatrix();
}

// 1.4 (tabelele) - matricea pe Gram: o pastila pe fel de germen, doar antibioticele testate la germenii aratati, cu numele intregi, pe verticala,
// si cu clasa lor la vedere (cerinta userului, 23.12.2026: „beta-lactamice” ramane deasupra penicilinelor, cefalosporinelor si carbapenemelor).
// Cifrele sunt cele din buildAntibiogramMatrix*: aici se alege doar ce se arata.
var _abgMx=null,_abgGramSel='neg';
// Coloratia Gram dupa denumire, pe genurile din GERMENI_LIST (acoperite unul cate unul de test) si pe prescurtarile laboratorului. Fungii,
// micobacteriile, bacteriile atipice si un nume necunoscut intorc '' si stau la „Alti germeni”, nu intr-o grupa ghicita.
var ABG_GRAM_NEG=/gram\W{0,3}neg|actinobacillus|streptobacillus|pantoea|raoultella|cronobacter|\b(ps|kl|kleb)\. ?[a-z]|\b[esckp]\. ?(cloacae|marcescens|maltophilia|freundii|koseri|vulgaris|variicola|jejuni)\b|escherichia|\be\.? ?coli\b|klebsiella|\bk\. ?(pneumoniae|oxytoca|aerogenes)|enterobact|citrobacter|proteus|\bp\. ?(aeruginosa|mirabilis)|serratia|hafnia|morganella|providencia|salmonella|shigella|yersinia|acinetobacter|\ba\. ?baumannii|pseudomona|stenotrophomonas|burkholderia|haemophilus|legionella|achromobacter|aeromonas|agrobacterium|alcaligenes|campylobacter|flavobacterium|gardnerella|helicobacter|pasteurella|moraxella|neisseria|bacteroides|prevotella|fusobacterium/i;
var ABG_GRAM_POS=/gram\W{0,3}po[sz]|staphylococc|stafilococ|\bsta(ph|f)\b|micrococc|\bs\. ?(aureus|epidermidis|haemolyticus|hominis|saprophyticus|pneumoniae|pyogenes|agalactiae)|\bc\. ?difficile|\b(mrsa|mssa|scn|cons)\b|streptococ|enterococ|\be\. ?(faecalis|faecium)|\bvre\b|corynebacterium|bacillus|listeria|clostridi|propionibacterium|cutibacterium/i;
function abgGram(code,name){
  var n=String(code&&typeof germenName==='function'?germenName(code):'')+' '+String(name||'');
  return ABG_GRAM_NEG.test(n)?'neg':ABG_GRAM_POS.test(n)?'pos':'';   // intai negativii: „Bacillus gram negativ”, Actinobacillus
}
// Ce se arata pentru o pastila ('neg', 'pos', 'oth', '' = toti): germenii si coloanele cu cel putin un izolat testat la ei.
function abgPick(mx,g){
  var rows=mx.germeni.filter(function(x){return !g||(abgGram(x.code,x.name)||'oth')===g});
  return {rows:rows,cols:mx.atbCols.map(function(c,i){return i}).filter(function(i){return rows.some(function(r){return r.atbs[i].tested>0})})};
}
// Clasa dintr-un grup al listei de antibiotice: „Beta-lactamice: Peniciline (J01C)” -> [Beta-lactamice, Peniciline]; „Macrolide (J01FA)” -> ['', Macrolide]
function abgClass(group){var t=String(group||'').split(' (')[0],k=t.indexOf(': ');return k<0?['',t]:[t.slice(0,k),t.slice(k+2)]}
// Numele din antet: fara sinonimul din paranteza (ramane in title), cu loc de rupere la combinatii; „(oral)” ramane, altfel ar fi alt medicament
function abgHeadName(n){return String(n||'').replace(/ \((?!oral)[^)]*\)$/i,'').replace(/\s*([+\/])\s*/g,' $1 ')}
// Un cuvant lung al clasei se poate desparti cu cratima cand clasa are doar doua coloane inguste (cratima moale: nu se vede altfel)
function _abgShy(t){return esc(t).replace(/[a-z]{11,}/gi,function(w){return w.replace(/^(.{7,}?)(?=[^aeiou][aeiou].{2})/i,'$1&shy;')})}
// Antetul pe trei trepte: familia (Beta-lactamice), clasa, antibioticul. O clasa cu un singur antibiotic nu are loc pe orizontala, deci numele ei
// sta langa medicament, pe verticala; coloana lui ocupa si treptele de deasupra.
function abgHeadHTML(cols){
  var r=['','',''],C=cols.map(function(c){var k=abgClass(c.group);return {c:c,u:k[0],s:k[1]}});
  var runs=function(list,key){var o=[];list.forEach(function(x){var z=o[o.length-1];if(z&&z[0][key]===x[key])z.push(x);else o.push([x])});return o};
  var k=0,drug=function(x,row,cls){
    r[row]+='<th class="abg-d" scope="col" data-c="'+(k++)+'"'+(row<2?' rowspan="'+(3-row)+'"':'')+' title="'+esc(x.c.name)+' ('+esc(x.c.code)+')'+(cls?', '+esc(cls.toLowerCase()):'')+'"><span class="abg-v">'+esc(abgHeadName(x.c.name))+
      (cls?'<small>'+esc(cls)+'</small>':'')+'</span></th>'};
  runs(C,'u').forEach(function(f){
    var fam=f[0].u,one=!fam||f.length===1;
    if(!one)r[0]+='<th class="abg-grp abg-fam" scope="colgroup" colspan="'+f.length+'">'+esc(fam)+'</th>';
    runs(f,'s').forEach(function(g){
      var row=one?0:1;
      if(g.length===1){drug(g[0],row,one&&fam?fam+', '+g[0].s.toLowerCase():g[0].s);return}
      r[row]+='<th class="abg-grp" scope="colgroup" colspan="'+g.length+'"'+(one?' rowspan="2"':'')+' title="'+esc(g[0].s)+'">'+_abgShy(g[0].s)+'</th>';
      g.forEach(function(x){drug(x,2,'')});
    });
  });
  return '<thead><tr><th rowspan="3" class="abg-th-germ">'+T('abg_germen')+'</th><th rowspan="3" class="abg-th-n">n</th>'+r[0]+'</tr><tr>'+r[1]+'</tr><tr>'+r[2]+'</tr></thead>';
}
function abgGramPick(g){_abgGramSel=g;abgDrawMatrix()}
function abgDrawMatrix(){
  const wrap=document.getElementById('abg-matrix-wrap');if(!wrap||!_abgMx)return;
  const isEN=CFG.lang==='en',mx=_abgMx,cnt={neg:0,pos:0,oth:0};
  mx.germeni.forEach(x=>{cnt[abgGram(x.code,x.name)||'oth']++});
  // o pastila apare doar cand are germeni; alegerea se pastreaza, iar cand filtrele o golesc se arata prima cu germeni
  const pills=[['neg',isEN?'Gram-negative':'Gram-negativi'],['pos',isEN?'Gram-positive':'Gram-pozitivi'],['oth',isEN?'Other organisms':'Alti germeni']].filter(x=>cnt[x[0]]);
  const sel=_abgGramSel===''||cnt[_abgGramSel]?_abgGramSel:pills[0][0];
  const K=abgPick(mx,sel);
  let h='<div class="abg-bar">'+tabBar(pills.concat([['',isEN?'All':'Toti']]).map(x=>({id:x[0],label:x[1],n:x[0]?cnt[x[0]]:mx.germeni.length,onclick:'abgGramPick('+_jsArg(x[0])+')'})),sel,'pill','tb-inline')+
    '<span class="abg-unit">'+(isEN?'% susceptible':'% sensibile')+'</span><span class="abg-cap" id="abg-cap"></span></div>';
  if(!K.cols.length){wrap.innerHTML=h+'<p class="abg-empty">'+(isEN?'No antibiotic tested for these organisms.':'Niciun antibiotic testat la acesti germeni.')+'</p>';return}
  h+='<div class="abg-wrap"><table class="abg-matrix">'+abgHeadHTML(K.cols.map(i=>mx.atbCols[i]))+'<tbody>';
  K.rows.forEach(gd=>{
    h+='<tr><th scope="row">'+esc(gd.name)+'<span class="abg-n">'+esc(gd.code)+'</span></th><td class="abg-tot">'+gd.count+'</td>';
    K.cols.forEach(i=>{
      const a=gd.atbs[i];
      if(a.tested===0){h+='<td class="abg-na"></td>';return}
      const cls=a.pctS>=80?'abg-s':a.pctS>=50?'abg-i':'abg-r';
      h+='<td class="'+cls+(a.tested<10?' abg-low':'')+'" title="'+esc(abgCellText(gd,a,isEN))+'">'+a.pctS+(a.tested<10?'*':'')+'</td>';
    });
    h+='</tr>';
  });
  wrap.innerHTML=h+'</tbody></table></div>';
  const t=wrap.querySelector('.abg-matrix');t.style.minWidth=(214+K.cols.length*33)+'px';   // sub latimea asta tabelul se deruleaza lateral
  t.addEventListener('mouseover',e=>_abgMark(t,e.target.closest('td,th')));
  t.addEventListener('mouseleave',()=>_abgMark(t,null));
}
// Fraza unei celule: aceleasi numere din care iese procentul
function abgCellText(gd,a,isEN){
  const w=gd.name+', '+a.name.toLowerCase()+': ';
  return w+(a.tested===0?(isEN?'not tested':'netestat'):a.susceptible+(isEN?' of '+a.tested+' susceptible':' din '+a.tested+(a.tested===1?' sensibil':' sensibile'))+' ('+a.pctS+'%)');
}
// Randul si antibioticul de sub mouse (pe telefon, celula atinsa), cu fraza celulei deasupra tabelului
function _abgMark(t,c){
  t.querySelectorAll('.hv,.hvc').forEach(x=>x.classList.remove('hv','hvc'));
  const cap=document.getElementById('abg-cap');if(cap)cap.textContent='';
  const tr=c&&c.closest('tbody tr');if(!tr||!_abgMx)return;
  tr.classList.add('hv');
  const k=c.cellIndex-2;if(k<0)return;
  [].forEach.call(t.tBodies[0].rows,x=>x.cells[k+2].classList.add('hv'));
  const th=t.tHead.querySelector('[data-c="'+k+'"]');if(th)th.classList.add('hv');
  c.classList.add('hvc');
  if(cap)cap.textContent=c.title||(tr.cells[0].firstChild.textContent+', '+(th?th.title.replace(/ \([A-Z]\d\d[^)]*\).*$/,'').toLowerCase():'')+': '+(CFG.lang==='en'?'not tested':'netestat'));
}

// ── Word Export Antibiograma ──
// 1.0 G5-e (planul §11, punctul 3; gasit de Fable la 25.11): latimile matricei din Word. Pana la 1.0 tabelul nu avea columnWidths, deci
// grila iesea cu coloane egale (LibreOffice si Word o folosesc), iar „Staphylococcus haemolyticus” se rupea in silabe. Coloana germenului
// primeste latimea celui mai lung CUVANT din numele de pe pagina (9 pt: ~105 twips pe litera + marginile celulei), intre 1 400 si 3 000;
// „n” 500; antibioticele impart restul, ultima ia rotunjirea, deci suma ramane 9 026 (latimea paginii A4 din makeDoc).
function abgDocWidths(names,nAtb){
  var longest=0;(names||[]).forEach(function(n){String(n||'').split(/\s+/).forEach(function(w){if(w.length>longest)longest=w.length})});
  var org=Math.min(3000,Math.max(1400,longest*105+260)),nW=500,k=Math.max(1,nAtb|0),per=Math.floor((9026-org-nW)/k);
  var ws=[org,nW];for(var i=0;i<k;i++)ws.push(per);ws[ws.length-1]+=9026-ws.reduce(function(a,b){return a+b},0);
  return ws;
}
// 1.0 G5 (3b, decizia userului, 01.12.2026): antetul matricei din Word cu numele antibioticelor scrise vertical, de jos in sus (btLr), intregi —
// pe ~565 twips de coloana se rupeau in silabe („Mer ope ne m”). Germenul si „n” raman orizontale. Numele nu se scurteaza.
// 1.0 G5 (punctul 3 Fable, decizia userului): un nume de peste 18 litere se scrie pe DOUA randuri verticale (abgSplitName), rupt dupa „/” (sau „+”) sau
// inainte de „ (”, la taietura cu cel mai scurt rand lung; inaltimea antetului dupa cel mai lung RAND (~95 twips pe litera la 9 pt + margini), intre
// 900 si 5 200. Inainte un singur nume, „Sulfamethoxazole/trimethoprim (co-trimoxazole)” (46 de litere), ducea antetul la ~4 600 twips; rupt, ~3 000.
// Doua paragrafe in celula btLr, fara spatiu dupa, marginile laterale ale celulei 40 twips: doua randuri de 9 pt incap in ~565 twips de coloana.
var ABG_SPLIT_MIN=19;
function abgSplitName(name){
  var s=String(name||'');if(s.length<ABG_SPLIT_MIN)return [s];
  var cuts=[],i;
  for(i=0;i<s.length;i++){
    // 1.0 G5 (punctul 2a Fable): si dupa „+”, cum scrie lista romaneasca numele compuse („Amoxicilina+Acid clavulanic”)
    if((s.charAt(i)==='/'||s.charAt(i)==='+')&&i<s.length-1)cuts.push([s.slice(0,i+1),s.slice(i+1)]);
    if(s.charAt(i)===' '&&s.charAt(i+1)==='('&&i>0)cuts.push([s.slice(0,i),s.slice(i+1)]);
  }
  if(!cuts.length)return [s];
  cuts.sort(function(a,b){return Math.max(a[0].length,a[1].length)-Math.max(b[0].length,b[1].length)});
  return cuts[0];
}
function abgHeadHeight(names){var longest=0;(names||[]).forEach(function(c){abgSplitName(c).forEach(function(l){if(l.length>longest)longest=l.length})});return Math.min(5200,Math.max(900,longest*95+220))}
function abgHeadRow(cells,widths){
  var h=abgHeadHeight(cells.slice(2));
  return new TableRow({tableHeader:true,height:{value:h,rule:'atLeast'},children:cells.map(function(c,i){var vert=i>=2;
    var lines=vert?abgSplitName(c):[c];
    return new TableCell({borders:BRDS,width:{size:widths[i],type:WidthType.DXA},shading:{type:ShadingType.CLEAR,fill:WC.navy},
      margins:vert?{top:MARG.top,bottom:MARG.bottom,left:40,right:40}:MARG,
      verticalAlign:vert?VerticalAlign.BOTTOM:VerticalAlign.CENTER,textDirection:vert?'btLr':undefined,
      children:lines.map(function(l){return wP(l,{bold:true,size:18,color:WC.white,align:vert?AlignmentType.LEFT:AlignmentType.CENTER,pOpts:vert?{spacing:{before:0,after:0}}:{}})})})})});
}
async function genAntibiogramaWord(){
  const secFilter=document.getElementById('abg-sec-filter')?.value||'';
  let germeni,atbCols,sourceLabel;
  const labData=await ga('lab_isolates');
  if(labData.length>0){
    const filters={year:A.year,section:secFilter,
      sampleType:document.getElementById('abg-sample-filter')?.value||'',
      source:document.getElementById('abg-source-filter')?.value||'',
      period:document.getElementById('abg-period-filter')?.value||'',
      firstIsolateOnly:document.getElementById('abg-first-isolate')?.checked||false};
    var r=buildAntibiogramMatrixFromLab(labData,filters);
    germeni=r.germeni;atbCols=r.atbCols;
    sourceLabel=(CFG.lang==='en'?'Imported laboratory data, '+r.totalIsolates+' isolates':'Date laborator importate, '+r.totalIsolates+' izolate');
  } else {
    const cases=await ga('iaam');
    var r2=buildAntibiogramMatrix(cases,A.year,secFilter);
    germeni=r2.germeni;atbCols=r2.atbCols;
    sourceLabel=(CFG.lang==='en'?'Data from HAI cases':'Date din cazuri IAAM');
  }
  if(germeni.length===0){alert(_M('Nu exista date de antibiograma.'));return}
  const E=CFG.lang==='en';
  const title=E?'LOCAL ANTIBIOGRAM':'ANTIBIOGRAMA LOCALA';
  const subtitle=CFG.hospital_name+' — '+A.year;
  const children=[...wCover(title,subtitle,WC.navy),wH1(title),wSp(40)];
  // Summary
  children.push(wP(E?sourceLabel+'. Year '+A.year+'.':
    sourceLabel+'. Anul '+A.year+'.',{size:20,before:40}));
  if(secFilter){const sName=rSec(secFilter);children.push(wP((E?'Filtered by ward: ':'Filtrat pe sectia: ')+sName,{size:20,italic:true}))}
  children.push(wSp(60));
  // Legend
  children.push(wInfoBox((E?'Colour coding: Green (≥80% S), Yellow (50–79%), Red (<50%). * = less than 10 isolates (not statistically significant).':
    'Cod culoare: Verde (>=80% S), Galben (50-79%), Rosu (<50%). * = mai putin de 10 izolate (nesemnificativ statistic).'),WC.bgBlue,WC.blue));
  children.push(wSp(80));
  // Matrix table — landscape-friendly: limit columns, split if needed
  const maxCols=12;// Reasonable for A4
  for(let ci=0;ci<atbCols.length;ci+=maxCols){
    const slice=atbCols.slice(ci,ci+maxCols);
    const ws=abgDocWidths(germeni.map(gd=>gd.name+' ('+gd.code+')'),slice.length);
    // 1.0 G0-e (C19): numele intreg (Word il rupe pe randuri in celula); taiat la 10 litere, „Ampicillin” si „Ampicillin.” ieseau identice
    const hdrCells=[E?'Organism':'Germen','n',...slice.map(ac=>ac.name)];
    const rows=[abgHeadRow(hdrCells,ws)];   // 1.0 G5 (3b): antetele antibioticelor verticale
    germeni.forEach((gd,ri)=>{
      const cells=[gd.name+' ('+gd.code+')',String(gd.count)];
      const cellObjs=[];
      slice.forEach(ac=>{
        const a=gd.atbs.find(x=>x.code===ac.code);
        if(!a||a.tested===0){cells.push('—')}
        else{cells.push(a.pctS+'%'+(a.tested<10?'*':''))}
      });
      rows.push(wTblRow(cells,ws,ri%2===1,false,false,true));   // 1.0 G5 (3b): randul germenului nu se rupe intre pagini
    });
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:ws,rows}));   // 1.0 G5-e: fara columnWidths grila iesea cu coloane egale
    if(ci+maxCols<atbCols.length)children.push(wSp(60));
  }
  children.push(wSp(100));
  children.push(...wSigBlock());
  const doc=makeDoc(children,title,(E?'Local Antibiogram':'Antibiograma Locala'));
  await saveDocx(doc,(E?'Local_Antibiogram_':'Antibiograma_Locala_')+A.year+'.docx');
}

// ═══════════════════════════════════════════════════════════════
// IMPORT CSV LABORATOR → lab_isolates
// ═══════════════════════════════════════════════════════════════
function importLabCSV(){
  var isEN=CFG.lang==='en';
  openM((isEN?'Import laboratory results':'Importa rezultate de laborator'),
    // `.ib` e display:flex, deci FIECARE copil direct devine coloana — inclusiv nodurile de text
    // neinvelite. Aici erau 9 copii (text + <br> + <strong> + bullet-uri), deci caseta iesea in
    // noua coloane inguste, cu bullet-ul singur pe un rand. Semnalat de user pe o captura.
    // Continutul intra intr-un SINGUR <span>; regula din CLAUDE.md.
    (isEN?'<div class="ib inf"><span>Import antibiogram data from the microbiology laboratory.<br><br>':'<div class="ib inf"><span>Importa datele de antibiograma din laboratorul de microbiologie.<br><br>')+
    (isEN?'<strong>Accepted formats:</strong><br>':'<strong>Formate acceptate:</strong><br>')+
    (isEN?'&#8226; <strong>XLSX / XLS / HTML from the LIS</strong> (laboratory register format — request code, name, age, test, value)<br>':'&#8226; <strong>XLSX / XLS / HTML din LIS</strong> (format registru laborator — Cod cerere, Nume, Varsta, Analiza, Valoare)<br>')+
    (isEN?'&#8226; <strong>Tabular CSV</strong> — one line per antibiotic: bulletin no.; date; ward; sample type; organism; antibiotic; result (S/I/R)<br>':'&#8226; <strong>CSV tabelar</strong> — o linie per antibiotic: nr_buletin; data; sectie; tip_proba; germen; antibiotic; rezultat (S/I/R)<br>')+
    (isEN?'&#8226; <strong>Narrative result</strong> — the whole result as free text in one column; recognised automatically<br>':'&#8226; <strong>Rezultat narativ</strong> — rezultatul intreg ca text liber intr-o coloana; se recunoaste singur<br>')+
    (isEN?'&#8226; <strong>Word (.docx)</strong> — the tables in the document are read as a spreadsheet</span></div>':'&#8226; <strong>Word (.docx)</strong> — tabelele din document se citesc ca foaie de calcul</span></div>')+
    (isEN?'<div class="fg"><label>Laboratory file</label><input type="file" id="f-lab" accept=".csv,.txt,.tsv,.xls,.xlsx,.xlsm,.ods,.html,.htm,.docx"></div>':'<div class="fg"><label>Fisier din laborator</label><input type="file" id="f-lab" accept=".csv,.txt,.tsv,.xls,.xlsx,.xlsm,.ods,.html,.htm,.docx"></div>')+
    (isEN?'<div class="fg"><label>Import label (e.g. Q1-2026)</label><input id="f-lab-batch" value="':'<div class="fg"><label>Label import (ex: T1-2026)</label><input id="f-lab-batch" value="')+esc('import-'+todayISO())+'" class="labd-w160"></div>'+
    '<div id="lab-profil-box">'+(typeof labProfileOptions==='function'?labProfileOptions():'')+'</div>'+
    '<div id="lab-preview"></div>',
  (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button>':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button>')+
  '<button class="btn bo" onclick="labProfileSave()" id="lab-prof-save" style="display:none">'+(CFG.lang==='en'?'Remember these columns':'Tine minte coloanele alese')+'</button>'+
  (isEN?'<button class="btn bp" id="lab-import-btn" onclick="processLabImport()" disabled>Import</button>':'<button class="btn bp" id="lab-import-btn" onclick="processLabImport()" disabled>Importa</button>'));
  attachDirtyTracking({skip:'#f-lab,#lab-profil'});
  document.getElementById('f-lab').onchange=previewLabFile;
}

// v13.62 - orice cale de eroare din previzualizare trebuie sa STEARGA starea fisierului
// anterior. Inainte, daca alegeai un fisier bun (preview OK, buton activ) si apoi te razgandeai
// si alegeai unul care esueaza la parsare, butonul „Importa" ramanea activ si _labRows continea
// inca randurile primului fisier — clic pe Importa importa fisierul precedent, cu mesaj de succes.
function _labResetState(msg){
  window._labRows=null;window._labRowsAll=null;window._labHeader=null;window._labParsed=null;window._labFormat=null;window._labESpital=null;window._labAuto=null;window._labMatrix=null;
  window._labYear=null;   // v13.96 (G-62) altfel un registru .xlsx mostenea anul HTML-ului importat inainte
  var btn=document.getElementById('lab-import-btn');if(btn)btn.disabled=true;
  var pv=document.getElementById('lab-preview');
  // `.ib` e display:flex, deci marcajul inline din mesaj (<strong>, <br>) ar deveni coloane.
  // Invelirea se face AICI, o singura data, pentru toate mesajele de eroare ale dialogului —
  // nu la fiecare apelant, care ar uita-o. Vezi regula din CLAUDE.md.
  if(pv&&msg!==undefined)pv.innerHTML=msg?'<div class="ib wrn"><span>'+msg+'</span></div>':'';
}

// ═══ FORMATE PE CARE NU LE PUTEM CITI — REFUZ EXPLICIT, CU CE ARE DE FACUT ═══
// Preluat din motorul original al userului, care avea exact lista asta. Fara ea, un PDF ajunge pe
// ramura de text si iese ori „Fisier gol sau prea putine date", ori un preview cu antete
// neinteligibile — userul nu are de unde sa stie ca problema e formatul, nu fisierul.
// A devenit necesar si dintr-un motiv nou: de la v13.86 recunoastem OLE2 ca .xls binar, dar .doc
// (Word vechi) e TOT OLE2 — fara garda de mai jos, un .doc ar fi trimis la cititorul de Excel si
// ar iesi „Nu am putut citi fisierul Excel. Salveaza-l ca CSV", ceea ce e derutant pentru un Word.
// `accept` de pe input nu e o garda: cine alege „Toate fisierele" sau trage fisierul peste dialog
// trece de el.
const LAB_EXT_NESUPORTATE={
  pdf:{ro:'PDF-ul nu poate fi citit automat — textul din tabele se pierde la extragere.',
       en:'A PDF cannot be read automatically — table text is lost on extraction.'},
  doc:{ro:'Formatul .doc (Word vechi) nu este suportat.',en:'The old .doc format is not supported.'},
  rtf:{ro:'Formatul RTF nu este suportat.',en:'RTF is not supported.'},
  mht:{ro:'Formatul MHT nu este suportat.',en:'MHT is not supported.'},
  mhtml:{ro:'Formatul MHT nu este suportat.',en:'MHT is not supported.'},
  jpg:{ro:'Imaginile nu pot fi citite.',en:'Images cannot be read.'},
  jpeg:{ro:'Imaginile nu pot fi citite.',en:'Images cannot be read.'},
  png:{ro:'Imaginile nu pot fi citite.',en:'Images cannot be read.'},
  gif:{ro:'Imaginile nu pot fi citite.',en:'Images cannot be read.'},
  zip:{ro:'Arhivele nu se pot importa. Dezarhiveaza intai si alege fisierul din interior.',
       en:'Archives cannot be imported. Unzip first and pick the file inside.'}
};
function _labNesuportat(motiv){
  const isEN=CFG.lang==='en';
  return '<strong>'+(isEN?'Unsupported format.':'Format nesuportat.')+'</strong> '+motiv+'<br>'+
    (isEN?'Ask the laboratory to export the report as, in order of preference: <strong>XLSX</strong>, XLS, HTML or CSV.'
         :'Cere laboratorului exportul raportului, in ordinea preferintei: <strong>XLSX</strong>, XLS, HTML sau CSV.');
}

// ── Auto-detect format ──
async function previewLabFile(){
  _labResetState('');
  const f=document.getElementById('f-lab').files[0];if(!f)return;
  const isEN=CFG.lang==='en';
  const ext=(f.name.split('.').pop()||'').toLowerCase();
  if(LAB_EXT_NESUPORTATE[ext]){
    _labResetState(_labNesuportat(LAB_EXT_NESUPORTATE[ext][isEN?'en':'ro']));
    return;
  }
  // Fisierele binare NU sunt text. Se recunosc dupa semnatura, nu dupa extensie — laboratoarele
  // pun „.xls" pe fisiere care sunt de fapt HTML, si „.xls" pe binare OLE2 adevarate.
  //   PK..        = arhiva ZIP  -> .xlsx / .ods
  //   D0 CF 11 E0 = OLE2        -> .xls binar vechi
  // Pana la v13.86 .xlsx-ul era REFUZAT, cu sfatul „salveaza-l ca CSV". Dar SheetJS e deja
  // incarcat in aplicatie (il foloseste PPS), deci refuzul era o restrictie fara motiv: cele mai
  // multe laboratoare exporta exact .xlsx. Semnalat de user, care avea dreptate ca motorul
  // original citea mai multe formate.
  const head=new Uint8Array(await f.slice(0,8).arrayBuffer());
  // „%PDF" — verificat si dupa continut, nu doar dupa extensie: un PDF redenumit .csv ar trece
  // altfel de garda de mai sus si ar produce un preview fara sens.
  if(head[0]===0x25&&head[1]===0x50&&head[2]===0x44&&head[3]===0x46){
    _labResetState(_labNesuportat(LAB_EXT_NESUPORTATE.pdf[isEN?'en':'ro']));
    return;
  }
  const eZip=head[0]===0x50&&head[1]===0x4B;
  const eOle=head[0]===0xD0&&head[1]===0xCF&&head[2]===0x11&&head[3]===0xE0;
  // .docx e tot o arhiva ZIP, deci se verifica INAINTEA ramurii Excel — altfel ar ajunge la
  // SheetJS, care nu stie ce sa faca cu word/document.xml.
  if(eZip&&ext==='docx'){
    if(typeof labReadDocx!=='function'){
      _labResetState(isEN?'The Word reader did not load. Reload the application.':'Cititorul de Word nu s-a incarcat. Reincarca aplicatia.');
      return;
    }
    let txtD;
    try{
      const matD=await labReadDocx(await f.arrayBuffer());
      window._labSursa='Word (.docx)';window._labMatrix=matD;
      // Intai recunoasterea automata dupa continut. Doar daca ea nu scoate niciun izolat se cade
      // pe drumurile vechi — asa nu se pierde nimic din ce mergea inainte.
      const dA=(typeof labAutoDetect==='function')?labAutoDetect(matD):null;
      if(dA&&labAutoIzolate(matD,dA).length)return previewLabAuto(matD,dA);
      const iD=(typeof labIsESpital==='function')?labIsESpital(matD):-1;
      if(iD>=0)return previewLabESpital(matD,iD);
      txtD=labMatrixToTSV(matD);
    }catch(e){
      console.log('DOCX:',e);
      _labResetState(e&&e.message==='NO_DECOMPRESSION'
        ?(isEN?'This browser cannot unzip .docx files. Use an up-to-date Chrome or Edge, or save the file as <strong>XLSX</strong> / <strong>CSV</strong>.'
              :'Browserul acesta nu poate dezarhiva fisiere .docx. Foloseste Chrome sau Edge actualizat, ori salveaza fisierul ca <strong>XLSX</strong> / <strong>CSV</strong>.')
        :(isEN?'Could not read the Word file. Save it as <strong>XLSX</strong> or <strong>CSV</strong> and try again.'
              :'Nu am putut citi fisierul Word. Salveaza-l ca <strong>XLSX</strong> sau <strong>CSV</strong> si incearca din nou.'));
      return;
    }
    if(!txtD||txtD.split('\n').length<2){
      _labResetState(isEN?'The Word file contains no table or text that can be read as data.':'Fisierul Word nu contine niciun tabel sau text care sa poata fi citit ca date.');
      return;
    }
    window._labSursa='Word (.docx)';
    return previewLabCSV(txtD);
  }
  if(eZip||eOle){
    if(typeof XLSX==='undefined'){
      _labResetState(isEN?'The Excel reader library did not load. Check the internet connection and reload the application, or save the file as <strong>CSV</strong>.':'Biblioteca de citire Excel nu s-a incarcat. Verifica legatura la internet si reincarca aplicatia, sau salveaza fisierul ca <strong>CSV</strong>.');
      return;
    }
    let txtX;
    try{
      // 1.0 G2-a (K1b) - o celula de tip data cu un format predefinit al Excel (numFmt 14 „m/d/yy”, 22 „m/d/yy h:mm”) iesea ca text in
      // ordinea americana („3/8/26”), citit apoi zi/luna (3 august in loc de 8 martie). dateNF acopera doar formatul 14; xlsxIsoDates
      // (helpers.js) scrie toate celulele de tip data AAAA-LL-ZZ, din valoarea lor. Celulele text raman cum sunt scrise.
      const wb=XLSX.read(new Uint8Array(await f.arrayBuffer()),{type:'array',cellDates:true,dateNF:'yyyy-mm-dd'});
      // Foaia cu cele mai multe randuri — un export are adesea si foi de antet sau de legenda.
      let best=null,bestN=-1;
      wb.SheetNames.forEach(function(n){
        const ws=wb.Sheets[n];if(!ws||!ws['!ref'])return;
        const nr=XLSX.utils.decode_range(ws['!ref']).e.r;
        if(nr>bestN){bestN=nr;best=ws}
      });
      if(!best){_labResetState(isEN?'The Excel file contains no sheet with data.':'Fisierul Excel nu contine nicio foaie cu date.');return}
      // Intai matricea, ca sa se poata verifica daca e un RAPORT (registru de rezultate eSpital)
      // si nu un tabel. Un raport are antet de firma pe primele randuri si celule imbinate, deci
      // pe drumul tabelar prima linie ar deveni „<NUMELE SPITALULUI>" — exact ce a raportat
      // userul. Verificat pe fisierul lui real.
      xlsxIsoDates(best);   // 1.0 G2-a (K1b)
      const mat=XLSX.utils.sheet_to_json(best,{header:1,defval:'',raw:false,blankrows:true,dateNF:'yyyy-mm-dd'});
      window._labSursa=eOle?(isEN?'Excel (binary .xls)':'Excel (.xls binar)'):'Excel (.xlsx / .ods)';window._labMatrix=mat;
      // Intai recunoasterea automata dupa continut; drumurile vechi raman ca plasa.
      const dA2=(typeof labAutoDetect==='function')?labAutoDetect(mat):null;
      if(dA2&&labAutoIzolate(mat,dA2).length)return previewLabAuto(mat,dA2);
      const iESp=(typeof labIsESpital==='function')?labIsESpital(mat):-1;
      if(iESp>=0)return previewLabESpital(mat,iESp);
      // Separator TAB, nu „;": previzualizarea CSV imparte randul cu split() simplu, deci un „;"
      // aflat intr-o celula ar deplasa toate coloanele de dupa el. Tabul nu apare in celule.
      txtX=labMatrixToTSV(mat);
    }catch(e){
      console.log('XLSX:',e);
      _labResetState(isEN?'Could not read the Excel file. Save it from Excel as <strong>CSV</strong> and try again.':'Nu am putut citi fisierul Excel. Salveaza-l din Excel ca <strong>CSV</strong> si incearca din nou.');
      return;
    }
    window._labSursa=eOle?(isEN?'Excel (binary .xls)':'Excel (.xls binar)'):'Excel (.xlsx / .ods)';
    return previewLabCSV(txtX);
  }
  window._labSursa='CSV / text';
  const txt=await f.text();
  // Fisierele text trec si ele prin recunoasterea automata: se face intai o matrice, cu acelasi
  // separator pe care il detecteaza si previzualizarea tabelara.
  // HTML-ul din LIS NU trece pe aici — are drum propriu, verificat, pentru dialectul lui.
  if(!(txt.trim().startsWith('<')||txt.includes('<table')||txt.includes('<!DOCTYPE'))){
    const lin=txt.split('\n').filter(function(l){return l.trim()});
    if(lin.length>1){
      const sp=lin[0].indexOf('\t')>=0?'\t':(lin[0].indexOf(';')>=0?';':',');
      const matT=lin.map(function(l){return l.split(sp).map(function(c){return c.replace(/^["']|["']$/g,'').trim()})});
      window._labMatrix=matT;
      const dT=(typeof labAutoDetect==='function')?labAutoDetect(matT):null;
      if(dT&&labAutoIzolate(matT,dT).length)return previewLabAuto(matT,dT);
    }
  }
  // Detect HTML (XLS from LIS is actually HTML)
  if(txt.trim().startsWith('<')||txt.includes('<table')||txt.includes('<!DOCTYPE')){
    return previewLabHTML(txt);
  }
  return previewLabCSV(txt);
}

// ── FORMAT 1: HTML/XLS din LIS (registru laborator) ──
function previewLabHTML(txt){
  var isEN=CFG.lang==='en';
  const parser=new DOMParser();
  const doc=parser.parseFromString(txt,'text/html');
  const tables=doc.querySelectorAll('table');
  // Find the data table (largest one)
  let dataTable=null,maxRows=0;
  tables.forEach(t=>{const rc=t.querySelectorAll('tr').length;if(rc>maxRows){maxRows=rc;dataTable=t}});
  if(!dataTable||maxRows<3){_labResetState(isEN?'No valid table was found in the file.':'Nu s-a gasit un tabel valid in fisier.');return}

  const trs=dataTable.querySelectorAll('tbody tr, tr');
  const rows=[];
  trs.forEach(tr=>{
    const cells=tr.querySelectorAll('td');
    if(cells.length>=5){
      rows.push(Array.from(cells).map(td=>td.textContent.replace(/\s+/g,' ').trim()));
    }
  });
  if(rows.length<2){_labResetState(isEN?'The table does not contain enough data.':'Tabelul nu contine suficiente date.');return}

  // Parse period from HTML title if available
  const periodMatch=txt.match(/\((\d{2}\/\d{2}\/\d{4})\s.*?(\d{2}\/\d{2}\/\d{4})/);
  const periodYear=periodMatch?periodMatch[2].split('/')[2]:String(A.year);

  // Group by cod cerere → parse organisms + S/I/R
  const parsed=parseLabRegistru(rows);

  window._labParsed=parsed;
  window._labFormat='registru';
  window._labYear=+periodYear;

  // Stats
  const negCount=parsed.filter(p=>p.negative).length;
  const posCount=parsed.filter(p=>!p.negative).length;
  const orgSet=new Set();parsed.forEach(p=>{if(!p.negative)p.organisms.forEach(o=>orgSet.add(o.name))});
  let totalAtb=0;parsed.forEach(p=>{if(!p.negative)p.organisms.forEach(o=>{totalAtb+=o.susceptibility.length})});

  let h=isEN?('<div class="ib suc"><span>Format detected: <strong>Laboratory register (LIS)</strong><br>'+
    rows.length+' rows → '+parsed.length+' bulletins ('+posCount+' positive, '+negCount+' negative)<br>'+
    orgSet.size+' different organisms, '+totalAtb+' antibiotic tests</span></div>'+
    '<div class="ib wrn labd-mt8"><span><strong>Data protection:</strong> Patient names, the '+esc(cpv('termsEn.nationalId'))+' and other personal data are <strong>NOT</strong> imported and are not stored in the application.</span></div>'):(
    '<div class="ib suc"><span>Format detectat: <strong>Registru laborator (LIS)</strong><br>'+
    rows.length+' randuri → '+parsed.length+' buletine ('+posCount+' pozitive, '+negCount+' negative)<br>'+
    orgSet.size+' germeni diferiti, '+totalAtb+' teste antibiotic</span></div>'+
    '<div class="ib wrn labd-mt8"><span><strong>Protectia datelor:</strong> Numele pacientilor, CNP si alte date personale <strong>NU</strong> se importa si nu se stocheaza in aplicatie.</span></div>');

  // Preview table — NO patient names (GDPR)
  h+='<div class="labd-xh250-overauto-m10_0-bd1_solid_varb">'+
    (isEN?'<table class="dt labd-fs12"><thead><tr><th>Code</th><th>Organism</th><th>S</th><th>R</th></tr></thead><tbody>':'<table class="dt labd-fs12"><thead><tr><th>Cod</th><th>Germen</th><th>S</th><th>R</th></tr></thead><tbody>');
  var shown=0;
  parsed.forEach(p=>{
    if(p.negative)return;
    p.organisms.forEach(o=>{
      if(shown>=20)return;
      const sAtb=o.susceptibility.filter(s=>s.result==='S').map(s=>s.atb_name).join(', ');
      const rAtb=o.susceptibility.filter(s=>s.result==='R').map(s=>s.atb_name).join(', ');
      h+='<tr><td>'+esc(p.cod)+'</td><td>'+esc(o.name)+'</td>'+
        '<td class="labd-cok-fs11">'+esc(sAtb)+'</td>'+
        '<td class="labd-calarm-fs11">'+esc(rAtb)+'</td></tr>';
      shown++;
    });
  });
  if(shown>=20)h+=(isEN?'<tr><td colspan="4" class="labd-tacenter-ctxtL">... and '+(posCount-20)+' more isolates</td></tr>':'<tr><td colspan="4" class="labd-tacenter-ctxtL">... si inca '+(posCount-20)+' izolate</td></tr>');
  h+='</tbody></table></div>';

  h+=(isEN?'<div class="fg"><label>Sample type (from the test)</label><input id="lab-sample-type" value="'+((typeof _seedEn==='function'?_seedEn():COUNTRY.app.defaultLang==='en')?'purulent secretion':'secretie purulenta')+'" class="labd-w220"></div>':'<div class="fg"><label>Tip proba (din analiza)</label><input id="lab-sample-type" value="secretie purulenta" class="labd-w220"></div>');

  document.getElementById('lab-preview').innerHTML=h;
  document.getElementById('lab-import-btn').disabled=false;
  var _bs=document.getElementById('lab-prof-save');if(_bs)_bs.style.display='';
}

// `cols` = {cod, analiza, valoare}. Implicit 0/3/4 — pozitiile din exportul HTML al LIS, singurul
// format cunoscut cand a fost scrisa functia. Cand acelasi registru vine ca .xlsx, coloanele pot
// sta altfel, deci indicii se pot da explicit; userul le alege din dialog si profilul le retine.
// v14.6 (CPIAAM 14.12) - si `date`, `section`, `sample`: coloanele alese in dialog pentru Data / Sectie / Tip proba. Fiecare
// cerere ia valoarea de pe primul ei rand care o are. Fara ele (indice -1 sau lipsa) campurile raman goale, ca inainte.
function parseLabRegistru(rows,cols){
  const C=cols||{};
  const cCod=(C.cod>=0?C.cod:0),cAn=(C.analiza>=0?C.analiza:3),cVal=(C.valoare>=0?C.valoare:4);
  // Group rows by cod cerere
  const groups={};const order=[];
  rows.forEach(r=>{
    const cod=(r[cCod]||'').trim();if(!cod||!/^\d+$/.test(cod))return;
    if(!groups[cod]){groups[cod]={cod,test:(r[cAn]||'').trim(),vals:[],labels:[],data:'',sec:'',proba:''};order.push(cod)}
    // v14.6 - data, sectia si proba din coloanele alese in dialog (primul rand al cererii care le are)
    if(C.date>=0&&!groups[cod].data)groups[cod].data=String(r[C.date]||'').trim();
    if(C.section>=0&&!groups[cod].sec)groups[cod].sec=String(r[C.section]||'').trim();
    if(C.sample>=0&&!groups[cod].proba)groups[cod].proba=String(r[C.sample]||'').trim();
    groups[cod].vals.push((r[cVal]||'').trim());
    // v13.62 - pastram eticheta analizei de pe FIECARE rand („Sensibil la:" / „Rezistent la:").
    // Inainte se retinea doar eticheta primului rand din grup, iar S/I/R se deducea exclusiv din
    // pozitia randului — deci un buletin cu o singura linie de valori era interpretat ca „toate
    // sensibile", inclusiv cand acea linie era lista de antibiotice REZISTENTE. O tulpina
    // pan-rezistenta aparea in antibiograma locala cu 100% sensibilitate.
    groups[cod].labels.push((r[cAn]||'').trim());
  });

  return order.map(cod=>{
    const g=groups[cod];
    const vals=g.vals;
    // Check if negative (all "absent")
    if(vals.length===1&&/absent/i.test(vals[0])){
      return{cod:g.cod,test:g.test,negative:true,organisms:[],data:g.data,sec:g.sec,proba:g.proba};
    }
    // Parse organisms from first value line
    const orgLine=vals[0]||'';
    const organisms=parseOrganisms(orgLine);
    if(organisms.length===0){
      return{cod:g.cod,test:g.test,negative:true,organisms:[],data:g.data,sec:g.sec,proba:g.proba};
    }

    // Parse S/I/R lines (remaining vals)
    const atbLines=vals.slice(1);
    const atbLabels=(g.labels||[]).slice(1);
    if(organisms.length===1){
      // Single organism: eticheta randului decide S/I/R; pozitia e doar cadere de siguranta.
      assignSIR(organisms[0],atbLines,atbLabels);
    } else {
      // Multiple organisms: lines prefixed with "1. ..., 2. ..."
      atbLines.forEach((line,lineIdx)=>{
        organisms.forEach((org,orgIdx)=>{
          const prefix=(orgIdx+1)+'.';
          const regex=new RegExp((orgIdx+1)+'\\.\\s*([^\\d]+?)(?='+(orgIdx<organisms.length-1?(orgIdx+2)+'\\.':'$')+')');
          const m=line.match(regex);
          if(m){
            const atbs=m[1].trim().replace(/,\s*$/,'');
            if(!org._atbLines){org._atbLines=[];org._atbLabels=[]}
            org._atbLines.push(atbs);
            org._atbLabels.push(atbLabels[lineIdx]||'');
          }
        });
      });
      organisms.forEach(org=>{
        if(org._atbLines)assignSIR(org,org._atbLines,org._atbLabels);
        delete org._atbLines;delete org._atbLabels;
      });
    }
    return{cod:g.cod,test:g.test,negative:false,organisms,data:g.data,sec:g.sec,proba:g.proba};   // v14.6
  });
}

function parseOrganisms(line){
  const orgs=[];
  // Multiple organisms: "1. E.coli -prezent, 2. Proteus sp-prezent"
  const multiMatch=line.match(/\d+\.\s*.+?-?\s*prezent/gi);
  if(multiMatch&&multiMatch.length>1){
    multiMatch.forEach(m=>{
      const name=m.replace(/^\d+\.\s*/,'').replace(/\s*-?\s*prezent.*$/i,'').trim();
      if(name)orgs.push({name,susceptibility:[]});
    });
    return orgs;
  }
  // Single organism: "Staphylococcus aureus-prezent" or "Stafilococ coagulazo-negativ - prezent (...)"
  if(/prezent/i.test(line)){
    const name=line.replace(/\s*-?\s*prezent.*$/i,'').replace(/\(.*?\)/g,'').trim();
    if(name)orgs.push({name,susceptibility:[]});
  }
  // Cadere de siguranta: nu toate exporturile scriu cuvantul „prezent". Unele pun direct
  // denumirea („Escherichia coli"). Fara pasul asta, o astfel de linie nu producea NICIUN
  // organism, deci toata cererea iesea „negativa" si nu se importa nimic — o tacere care arata
  // exact ca un fisier fara izolate pozitive. Se cauta o denumire cunoscuta in text, dar numai
  // daca linia nu spune deja „absent" / „fara crestere" / „steril".
  if(!orgs.length&&typeof _lfGasesteOrganism==='function'&&
     !(typeof LF_RE_FARA_CRESTERE!=='undefined'&&LF_RE_FARA_CRESTERE.test(line))){
    const g=_lfGasesteOrganism(line);
    if(g)orgs.push({name:g,susceptibility:[]});
  }
  return orgs;
}

// Eticheta analizei („Sensibil la:", „Intermediar la:", „Rezistent la:") → S / I / R.
// Intoarce null cand eticheta nu spune nimic, ca sa cada pe euristica pozitionala.
// GERMENI_LIST e o lista de GRUPURI ({g:'Cocci Gram-pozitivi', items:[{c,n}]}), nu de germeni.
// Doua locuri o parcurgeau ca si cum ar fi plata si citeau `g.n` direct de pe grup — care nu
// exista, deci `g.n.toLowerCase()` arunca „Cannot read properties of undefined". Defectul era
// ASCUNS de un altul: importul murea mai devreme, la cautarea selectoarelor dupa id, deci nu se
// ajungea niciodata aici. Dupa repararea id-urilor a iesit imediat la suprafata.
// (Comentariul de mai sus apartine lui `_sirFromLabel` / `_germFind`, aflate mai jos.)

// ═══ STERGEREA UNUI IMPORT INTREG ═══
// Cerut de user dupa ce o colega a importat un fisier cu maparea gresita: 573 de izolate, fiecare
// cu alt „germen", si nicio cale de a le scoate. Un import gresit nu era reversibil decat prin
// restaurarea unui backup, adica pierzand tot ce s-a mai lucrat intre timp.
// Sterge DOAR izolatele de laborator din lotul si anul respectiv (`_import_batch` + `year`) —
// nu atinge cazurile IAAM si nici alte loturi. Stergerea trece prin `dl()`, deci e tombstone si
// se propaga la sincronizare; altfel izolatele s-ar intoarce de pe celalalt calculator.
async function labDeleteBatch(batch){
  const isEN=CFG.lang==='en';
  const toate=await ga('lab_isolates');
  // Lotul se sterge INTREG, pe toti anii, nu doar pe cel din bara de sus. De cand anul se ia din
  // data fiecarui izolat, un singur import poate produce inregistrari pe doi ani (un registru
  // decembrie–ianuarie). „Sterge tot acest import" trebuie sa insemne tot importul; altfel ar
  // ramane o jumatate invizibila, pe alt an, si userul ar crede ca a curatat.
  const ale=toate.filter(function(r){return (r._import_batch||'—')===batch});
  if(!ale.length){render();return}
  const legate=ale.filter(function(r){return r.iaam_case_id}).length;
  const peAn={};ale.forEach(function(r){peAn[r.year]=(peAn[r.year]||0)+1});
  const aniTxt=Object.keys(peAn).sort().map(function(y){return y+': '+peAn[y]}).join(', ');
  const maiMultiAni=Object.keys(peAn).length>1;
  if(!confirm(_Mf('Stergi tot importul „{b}"?\n\n{n} izolate vor fi sterse definitiv.{y}{i}\n\nCazurile IAAM NU se sterg — doar izolatele de laborator.',
      {b:batch,n:ale.length,
       y:maiMultiAni?(isEN?'\nWarning: the batch spans several years — '+aniTxt+'. All of them are deleted.':'\nAtentie: lotul se intinde pe mai multi ani — '+aniTxt+'. Se sterg toate.'):'',
       i:legate?(isEN?'\n'+legate+' of them are linked to HAI cases; the link is lost.':'\n'+legate+' dintre ele sunt legate de cazuri IAAM; legatura se pierde.'):''})))return;
  const u=[];for(const r of ale)await dl('lab_isolates',r.id,u);
  await delDone(u);
}

// ═══ POTRIVIREA SPECIEI — NU se face cu `matchAtbName` ═══
// `matchAtbName` compara prefixe de 6 caractere. Pentru denumiri de antibiotic, unde apar greseli
// de tastare si prescurtari, e potrivit. Pentru SPECII e catastrofal: „Klebsiella pneumoniae" si
// „Klebsiella aerogenes" au acelasi prefix de sase („klebsi"), deci castiga prima intrare din
// lista. La fel Staphylococcus, Streptococcus, Enterococcus, Enterobacter.
// PRINS LA TESTARE: un import in care laboratorul scrisese „Klebsiella pneumoniae" a produs un
// izolat „Klebsiella aerogenes". Specie gresita in antibiograma locala, in raportul microbiologic
// si in registrul trimis la DSP — fara nicio eroare.
// Aceeasi greseala era si in importul registrului LIS, de la inceputul lui.
// Regula: cod exact, apoi nume complet normalizat, apoi gen+specie. Daca nu se potriveste nimic,
// se intoarce null si se PASTREAZA denumirea laboratorului — mai bine textul lui decat o specie
// inventata; gruparile din rapoarte si din motorul XDR lucreaza oricum pe expresii, nu pe cod.
function _labNormGerm(s){
  return String(s||'').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g,'')
    .replace(/\b(spp|sp|species)\b\.?/g,' ')
    .replace(/[^a-z0-9]+/g,' ').trim();
}
// v13.97 (G-49) - lista „Tipuri probe laborator" din Configurare exista, dar nu o citea nimeni. Acum
// normalizeaza denumirea produsului venita din fisier („URC ", „Urocultură", „urocultura urina") la tipul
// configurat, ca raportul microbiologic si filtrele sa nu numere acelasi produs sub trei nume.
function _labNormSample(v){
  var s=String(v||'').trim().toLowerCase();if(!s)return s;
  var lst=(typeof CFG!=='undefined'&&CFG&&Array.isArray(CFG.lab_sample_types))?CFG.lab_sample_types:[];
  var norm=function(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[ţț]/g,'t').replace(/[şș]/g,'s').trim()};
  var ns=norm(s);
  for(var i=0;i<lst.length;i++){
    var nm=typeof lst[i]==='string'?lst[i]:((lst[i]&&lst[i].name)||'');var nn=norm(nm);if(!nn)continue;
    if(nn===ns)return nm.toLowerCase();
    if(ns.length>=6&&(ns.indexOf(nn)===0||nn.indexOf(ns)===0))return nm.toLowerCase();
  }
  return s;
}
function _labMatchGerm(nume){
  const brut=String(nume||'').trim();
  const n=_labNormGerm(brut);
  if(!n)return null;
  let g=_germFind(function(x){return x.c&&String(x.c).toLowerCase()===brut.toLowerCase()});
  if(g)return g;
  g=_germFind(function(x){return _labNormGerm(x.n)===n});
  if(g)return g;
  const t=n.split(' ');
  if(t.length>=2){
    const gs=t[0]+' '+t[1];
    g=_germFind(function(x){var y=_labNormGerm(x.n).split(' ');return y.length>=2&&(y[0]+' '+y[1])===gs});
    if(g)return g;
  }
  if(t.length===1){
    g=_germFind(function(x){return _labNormGerm(x.n)===t[0]});
    if(g)return g;
  }
  // 1.0 G5-g (planul §11, punctul 7): aliasurile ca REGULA pe GERMENI_LIST, nu ca lista scrisa de mana.
  // (a) initiala genului + specia („E. coli”, „K. pneumoniae”, „S.aureus”): intrarea „Gen specie” (binom: gen cu majuscula, specia cu litere mici,
  //     nu „spp” / „altii” / „nespecificat(i)” / „cocci” / „bacili”) cu aceeasi initiala si aceeasi specie, doar daca e EXACT una (pe lista de azi:
  //     62 de forme, 0 ambigue — test). Mai multe sau niciuna: null, numele laboratorului ramane.
  var ab=/^([A-Za-z])(?:\.\s*|\s+)([A-Za-z]{3,})\b/.exec(brut);   // o singura litera, urmata de punct sau spatiu
  if(ab){
    var L=ab[1].toLowerCase(),sp=ab[2].toLowerCase(),hits=[];
    _germFind(function(x){var m=_germBinom(x.n);if(m&&m[0].charAt(0)===L&&m[1]===sp)hits.push(x);return false});
    if(hits.length===1)return hits[0];
  }
  // (b) „Gen sp.” / „Gen spp.” -> intrarea „Gen spp. nespecificat(i)” a genului, cand exista (KLENSP pentru Klebsiella); altfel null.
  var gs1=/^([A-Za-z]+)\s+spp?\.?$/i.exec(brut);
  if(gs1){var G=gs1[1].toLowerCase();g=_germFind(function(x){return new RegExp('^'+G+' spp\\.? nespecificati?$','i').test(x.n)});if(g)return g}
  return null;
}
// 1.0 G5-g: [gen, specie] (litere mici) pentru un nume de forma „Gen specie …”, altfel null
function _germBinom(n){var m=/^([A-Z][a-z]+) ([a-z]{3,})\b/.exec(String(n||''));if(!m||/^(spp|altii|nespecificati?|cocci|bacili)$/.test(m[2]))return null;return [m[1].toLowerCase(),m[2]]}
function _germFind(pred){
  if(typeof GERMENI_LIST==='undefined')return null;
  for(var i=0;i<GERMENI_LIST.length;i++){
    var it=GERMENI_LIST[i]&&GERMENI_LIST[i].items;
    if(!it)continue;
    for(var j=0;j<it.length;j++){if(pred(it[j]))return it[j]}
  }
  return null;
}
function _sirFromLabel(lbl){
  var s=String(lbl||'').toLowerCase();
  if(/rezist/.test(s))return 'R';
  if(/intermed/.test(s))return 'I';
  if(/sensib/.test(s))return 'S';
  return null;
}
function assignSIR(org,atbLines,atbLabels){
  atbLines.forEach((line,idx)=>{
    // v13.62 - eticheta randului are prioritate. Pozitia ramane doar cadere de siguranta,
    // pentru exporturile care nu eticheteaza categoriile.
    let result=_sirFromLabel(atbLabels&&atbLabels[idx]);
    if(!result){
      if(atbLines.length===1)result='S';
      else if(atbLines.length===2)result=idx===0?'S':'R';
      else result=idx===0?'S':(idx===1?'I':'R');// 3+ lines: S, I, R
    }

    splitAtbList(line).forEach(atbName=>{
      if(atbName){
        org.susceptibility.push({atb_code:_labAtcBest(atbName),atb_name:atbName,result});
      }
    });
  });
}

function splitAtbList(line){
  // Split "Ciprofloxacin, Clindamicina, Eritromicina" → array, handle <br> artifacts
  return line.split(/,/).map(s=>s.trim()).filter(s=>s&&s.length>2);
}

// v13.94 (G-32c) - potrivirea denumirii de antibiotic cu ATB_LIST pentru matricea locala: fara
// diacritice, fara semne, tolerant la forma feminina („Colistina"/„Colistin", „Cefotaxima"/„Cefotaxim").
// Doar egalitate normalizata, NU prefix: „Amoxicilina" nu trebuie sa prinda „Amoxicilina + acid clavulanic".
// Inainte se cerea egalitate exacta cu lista, deci „Ciprofloxacină" (cu diacritice, cum scrie LIS-ul
// real) nu avea coloana in antibiograma locala, in Word si in WHONET.
function _abgNorm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[ţț]/g,'t').replace(/[şș]/g,'s').replace(/[^a-z0-9]/g,'')}
function _abgSameName(a,b){var x=_abgNorm(a),y=_abgNorm(b);if(!x||!y)return false;return x===y||x.replace(/a$/,'')===y.replace(/a$/,'')}
// v0.17 - si denumirea englezeasca (DCI, ATB_NAMES_EN): un laborator din alt stat scrie „Erythromycin”, nu „Eritromicina”;
// fara ea izolatul pastra numele, dar nu primea codul ATC.
function _abgEnSame(it,lab){return typeof ATB_NAMES_EN!=='undefined'&&!!ATB_NAMES_EN[it.a]&&_abgSameName(ATB_NAMES_EN[it.a],lab)}
// 0.21 (R3) - denumirile scurte si comerciale (Augmentin, Amoxiclav, AMC, Tazocin, Biseptol, SXT ...) din ATB_SINONIME
// (data_atb.js), aceeasi lista pe care o citeste motorul XDR. Doar potrivire EXACTA dupa normalizare (fara diacritice, fara
// semne), niciodata prefix: un cod scurt ca „sam” nu are voie sa prinda altceva. Intoarce '' cand numele nu e in lista.
function _labAtcSyn(numeLab){
  if(typeof ATB_SINONIME==='undefined'||!numeLab)return '';
  var n=_abgNorm(numeLab);if(!n)return '';
  for(var atc in ATB_SINONIME){if(ATB_SINONIME[atc].some(function(x){return _abgNorm(x)===n}))return atc}
  return '';
}
// 0.19 (R1; din CPIAAM 14.1) - codul ATC al unei denumiri de laborator, la importul registrului LIS. Inainte castiga ULTIMA
// intrare care trecea testul de prefix (6 litere): „Amoxicilina/clavulanat” primea codul amoxicilinei simple sau invers,
// dupa ordinea din lista — AWaRe si categoria XDR gresite pe date reale. Acum: cod exact (10000), apoi nume egal fara
// diacritice (_abgSameName, sau DCI-ul englezesc, _abgEnSame: 9000), apoi prefix — dintre potrivirile de prefix castiga cea
// cu prefixul comun cel mai lung si, la egalitate, cu lungimea cea mai apropiata de denumirea laboratorului.
// 0.21: intre codul exact si numele egal sta sinonimul exact din ATB_SINONIME (_labAtcSyn, 9500).
// Testat in dev-tools/test_xdr_engine.js (sectiunea „Editia EU”). Intoarce '' cand nimic nu se potriveste.
function _labAtcBest(atbName){
  if(typeof ATB_LIST==='undefined'||!atbName)return '';
  let best=null,bestScore=-1,bestJ=null,bestJScore=-1;const ln=_abgNorm(atbName);
  // 0.21 (R3) - un sinonim exact (9500) bate prefixul: „Amoxiclav” primea prin prefix codul amoxicilinei simple (J01CA04)
  const syn=_labAtcSyn(atbName);
  // 0.24 - un cod de dinainte de 0.24 scris in fisier (J01DD62, J01XX05) primeste codul din lista (atcCanon, data_atb.js)
  const cod=atcCanon(String(atbName).trim().toUpperCase());
  (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(grp=>{grp.items.forEach(a=>{
    let sc=-1;
    if(a.a.toLowerCase()===atbName.toLowerCase()||a.a===cod)sc=10000;
    else if(syn&&a.a===syn)sc=9500;
    else if(_abgSameName(a.n,atbName)||_abgEnSame(a,atbName))sc=9000;
    else if(matchAtbName(a.n,atbName)){const an=_abgNorm(a.n);let p=0;while(p<an.length&&p<ln.length&&an[p]===ln[p])p++;sc=p*100-Math.abs(an.length-ln.length)}
    if(sc>bestScore){bestScore=sc;best=a}
    if(sc>=0&&/^J01/.test(a.a)&&(!bestJ||sc>bestJScore)){bestJScore=sc;bestJ=a}
  })});
  // 0.37 (F) - o substanta din lista cu cod si in A07 (anti-infectioase intestinale, forma orala) si in J01 (sistemic) primeste la
  // importul unei antibiograme codul J01: antibiograma testeaza agentul sistemic. Prin prefix, „Colistina” iesea A07AA10 „Colistina
  // (oral)” (numele mai scurt, deci mai aproape) in loc de J01XB01 „Colistina (Polimixina E)”. Regula: cand castiga un cod A07 fara sa
  // fie scris exact (scor sub 10000) si exista un candidat J01 care se potriveste numelui, castiga J01. O substanta doar in A07
  // (fidaxomicina, rifaximina, nistatina) ramane A07; codul A07 scris exact in fisier ramane al lui.
  // 1.0 D6: la fel P01 (metronidazolul oral, P01AB01): antibiograma ramane pe J01XD01
  if(best&&/^(A07|P01)/.test(best.a)&&bestScore<10000&&bestJ)best=bestJ;
  return (best&&bestScore>=0)?best.a:'';
}
function matchAtbName(listName,labName){
  const a=listName.toLowerCase().replace(/[^a-z]/g,'');
  const b=labName.toLowerCase().replace(/[^a-z]/g,'');
  return a===b||a.startsWith(b.substring(0,6))||b.startsWith(a.substring(0,6));
}

// ═══════════════════════════════════════════════════════════════
// CITIRE AUTOMATA — drumul principal de import (v13.90)
// ═══════════════════════════════════════════════════════════════
// Cerut de user: „nu putem face aplicatia doar pentru 2-3 programe". Pana aici erau sase drumuri
// de import, fiecare cu detectie si mapare proprii. Acum se incearca INTAI recunoasterea dupa
// continut (`labAutoDetect` din lab_formats.js), care nu se uita nici la extensie, nici la numele
// coloanelor, ci la ce contin ele. Maparea manuala ramane, dar ca portita.
//
// AUTOMATUL NU IMPORTA SINGUR. Arata intai ce a inteles, cerere cu cerere, si abia dupa
// confirmare scrie. Un parser care ghiceste bine in 95% din cazuri si gresit TACUT in 5% e mai
// periculos decat unul care cere mapare — de aici pleaca documente la DSP.

// Coloana de sectie se recunoaste comparand valorile cu sectiile configurate. Nu se poate ghici
// dintr-un dictionar general: numele sectiilor sunt ale fiecarui spital.
function _labGuessSecCol(matrice){
  const secs=(CFG.sections||[]).map(function(s){return String(s.name||'').toLowerCase().trim()}).filter(Boolean);
  if(!secs.length)return -1;
  const nc=matrice.reduce(function(m,r){return Math.max(m,(r||[]).length)},0);
  let best=-1,bv=0.5;
  for(let c=0;c<nc;c++){
    let n=0,ok=0;
    for(let i=0;i<matrice.length;i++){
      const v=String(((matrice[i]||[])[c])==null?'':(matrice[i]||[])[c]).trim().toLowerCase();
      if(!v||v.length>40)continue;
      n++;
      // v13.94 (G-32a) - o valoare de 1-2 litere („r", „s", „i") e continuta in aproape orice nume de
      // sectie, deci coloana S/I/R trecea drept coloana de sectie si selectorul disparea.
      if(secs.some(function(s){return v===s||(v.length>=3&&(v.indexOf(s)>=0||s.indexOf(v)>=0))}))ok++;
    }
    if(n>=2&&ok/n>bv){bv=ok/n;best=c}
  }
  return best;
}
// Cuvinte de produs patologic, RO si EN. Daca sustinem ca recunoasterea nu depinde de limba
// antetului, nici dictionarele nu au voie sa fie doar in romana — prins la testare pe un fisier
// cu antet englezesc, unde coloana „Specimen" cu „urine" nu era recunoscuta.
const LAB_PROBE_CUV=/urocultur|hemocultur|coprocultur|exsudat|secretie|sputa|aspirat|lichid|puroi|plaga|catete|urina|sange|urine|blood|sputum|wound|swab|stool|faec|feces|csf|catheter|pus|tissue|drain/i;
// v14.4 - coloana al carei ANTET (in primele 5 randuri) se potriveste expresiei; -1 daca nu exista
// 0.21 - aceeasi cautare ca _lfHdrCol (lab_formats.js), care o face si pentru calea narativa (40 de randuri)
function _labHdrCol(matrice,re){return _lfHdrCol(matrice,re,5)}
function _labSex(v){var s=String(v||'').trim().toLowerCase();if(/^(m|masc|masculin|male|b|barbat)/.test(s))return 'M';if(/^(f|fem|feminin|female)/.test(s))return 'F';return ''}
// Data nasterii dintr-o coloana dedicata: doar o data citita (AAAA-LL-ZZ), niciodata textul brut
function _labDob(v){var d=parseLabDate(String(v==null?'':v));return /^\d{4}-\d{2}-\d{2}$/.test(d)?d:''}
function _labGuessProbaCol(matrice){
  const nc=matrice.reduce(function(m,r){return Math.max(m,(r||[]).length)},0);
  let best=-1,bv=0.5;
  for(let c=0;c<nc;c++){
    let n=0,ok=0;
    for(let i=0;i<matrice.length;i++){
      const v=String(((matrice[i]||[])[c])==null?'':(matrice[i]||[])[c]).trim();
      if(!v||v.length>40)continue;
      n++;if(LAB_PROBE_CUV.test(v))ok++;
    }
    if(n>=2&&ok/n>bv){bv=ok/n;best=c}
  }
  return best;
}

// Din ce a detectat motorul, construieste lista de izolate GATA de import (fara sectie si lot,
// care vin din formular). Aceeasi functie pentru ambele moduri, deci si previzualizarea si
// importul arata acelasi lucru — nu se poate intampla ca ecranul sa spuna una si importul alta.
function labAutoIzolate(matrice,det){
  const out=[];
  if(!det)return out;
  if(det.mod==='text'){
    det.records.forEach(function(r){
      const probe=labNarrativeParse(r.text).filter(function(x){return x.organism});
      probe.forEach(function(x){
        out.push({cod:r.cod||'',data:r.data||'',initiale:labInitiale(r.nume||''),dob:r.dob||'',sex:r.sex||'',   // v14.4
          proba:(x.proba||'').trim(),organism:x.organism,rez:x.rez||[]});
      });
    });
    return out;
  }
  // tabelar: o linie per antibiotic, grupate pe (buletin|germen)
  const c=det.cols,cSec=_labGuessSecCol(matrice),cPro=_labGuessProbaCol(matrice);
  // v14.4 - data nasterii / sexul / CNP dupa ANTET (primele 5 randuri); CNP-ul se citeste doar pentru data si sex
  // 0.21 (R3) - DOAR din coloane dedicate; coloana CNP doar in editia RO (labIdDobSexOn), in editia EU nici nu se cauta.
  // 0.22 (R4) - initialele din coloana „Nume pacient” / „Patient name” (doar dupa antet, LAB_HDR_NUME), ca pe celelalte cai: cheia
  // primului izolat devine initiale + data nasterii + sex si aici. Fara acea coloana, initialele raman goale si cheia e buletinul
  // (ca in CPIAAM 14.12, unde calea tabelara nu citea deloc initialele). Numele se citeste in memorie si NU se pastreaza.
  const cDob=_labHdrCol(matrice,LAB_HDR_NAST),cSex=_labHdrCol(matrice,LAB_HDR_SEX),cCnp=labIdDobSexOn()?_labHdrCol(matrice,LAB_HDR_ID):-1;
  const cNume=_labHdrCol(matrice,LAB_HDR_NUME);
  det._cSec=cSec;det._cPro=cPro;
  const map={},ord=[];
  matrice.forEach(function(r,i){
    const cel=(r||[]).map(function(x){return String(x==null?'':x).trim()});
    const germ=cel[c.germen]||'';
    if(!germ||!_lfGasesteOrganism(germ))return;// sare antetul si randurile fara germen
    const bul=(c.buletin>=0?cel[c.buletin]:'')||('r'+i);
    const k=bul+'|'+germ.toLowerCase();
    if(!map[k]){
      var _cn=(cCnp>=0?labDobSexDinId(cel[cCnp]):null)||{};
      map[k]={cod:bul,data:c.date>=0?cel[c.date]:'',initiale:cNume>=0?labInitiale(cel[cNume]):'',   // 0.22 doar initialele
        dob:(cDob>=0?_labDob(cel[cDob]):'')||_cn.dob||'',sex:(cSex>=0?_labSex(cel[cSex]):'')||_cn.sex||'',   // v14.4
        proba:cPro>=0?cel[cPro]:'',organism:germ,rez:[],_sec:cSec>=0?cel[cSec]:''};
      ord.push(k);
    }
    const ab=cel[c.atb]||'',sir=(typeof micSIR==='function')?micSIR(cel[c.result]):null;
    if(ab&&sir&&!map[k].rez.some(function(x){return x.antibiotic.toLowerCase()===ab.toLowerCase()}))
      map[k].rez.push({antibiotic:ab,sir:sir});
  });
  ord.forEach(function(k){out.push(map[k])});
  return out;
}

// 0.22 (R4) - mesajul „Protectia datelor” al importului de laborator. O SINGURA sursa pentru previzualizarea automata si pentru
// registrul eSpital, dupa cheia de tara (labIdDobSexOn, COUNTRY.methods.labIdDobSex): editia RO spune ca din CNP se deduc doar
// data nasterii si sexul (textul din CPIAAM 14.12), editia EU ca acea coloana nu se citeste deloc. Inainte, previzualizarea
// automata spunea doar ca CNP-ul „nu se importa”, desi in editia RO calea automata deduce din el data nasterii si sexul.
// Cand se schimba ce citeste importul din fisier (labDobSexDinId, _labHdrCol), se schimba si textul de aici.
// 0.40 (M2b) - in romana, numele numarului vine din profil, ca in engleza (regula 0.20: afirmatia se scrie din functie): cu termenul
// editiei RO („CNP (personal numeric code)”) ramane textul vechi, byte cu byte; altfel „numarul national de identificare”, cu valoarea
// profilului in paranteza cand profilul o da (o valoare a profilului e in engleza si la nominativ).
function _labIdRo(){var o=profileOverride('termsEn.nationalId');return 'numarul national de identificare'+(o!==undefined?' ('+esc(o)+')':'')}
function labDataProtectionNote(isEN){
  var roCnp=_roTermOn('termsEn.nationalId','CNP (personal numeric code)');
  if(labIdDobSexOn())return isEN?'<div class="ib wrn"><span><strong>Data protection:</strong> patient names and the '+esc(cpv('termsEn.nationalId'))+' are <strong>NOT</strong> imported and not stored. Only the initials are kept from the name, together with the request code; from the '+esc(cpv('termsEn.nationalId'))+' only the date of birth and sex (for the “first isolate per patient”), never the number itself.</span></div>':roCnp?('<div class="ib wrn"><span><strong>Protectia datelor:</strong> numele pacientilor si CNP-ul <strong>NU</strong> se importa si nu se stocheaza. Din nume se pastreaza doar initialele, alaturi de codul cererii; din CNP doar data nasterii si sexul (pentru „primul izolat pe pacient”), CNP-ul insusi nu.</span></div>'):
      ('<div class="ib wrn"><span><strong>Protectia datelor:</strong> numele pacientilor si '+_labIdRo()+' <strong>NU</strong> se importa si nu se stocheaza. Din nume se pastreaza doar initialele, alaturi de codul cererii; din numar doar data nasterii si sexul (pentru „primul izolat pe pacient”), numarul insusi nu.</span></div>');
  return isEN?'<div class="ib wrn"><span><strong>Data protection:</strong> patient names and the '+esc(cpv('termsEn.nationalId'))+' are <strong>NOT</strong> imported and not stored; the '+esc(cpv('termsEn.nationalId'))+' column is not read. Only the initials are kept from the name, together with the request code.</span></div>':roCnp?('<div class="ib wrn"><span><strong>Protectia datelor:</strong> numele pacientilor si CNP-ul <strong>NU</strong> se importa si nu se stocheaza; coloana CNP nu se citeste. Din nume se pastreaza doar initialele, alaturi de codul cererii.</span></div>'):
    ('<div class="ib wrn"><span><strong>Protectia datelor:</strong> numele pacientilor si '+_labIdRo()+' <strong>NU</strong> se importa si nu se stocheaza; coloana lui nu se citeste. Din nume se pastreaza doar initialele, alaturi de codul cererii.</span></div>');
}
function previewLabAuto(matrice,det){
  var isEN=CFG.lang==='en';
  const izo=labAutoIzolate(matrice,det);
  window._labMatrix=matrice;window._labAuto={det:det,izolate:izo};window._labFormat='auto';
  const nrTeste=izo.reduce(function(s,x){return s+x.rez.length},0);
  const specii={};izo.forEach(function(x){specii[x.organism]=(specii[x.organism]||0)+1});
  const nrCereri=det.mod==='text'?det.records.length:new Set(izo.map(function(x){return x.cod})).size;
  const fara=det.mod==='text'?(det.records.length-new Set(izo.map(function(x){return x.cod||'?'})).size):0;

  let h=isEN?('<div class="ib suc"><span>File read: <strong>'+esc(window._labSursa||'')+'</strong><br>'+
    'Recognised: <strong>'+(det.mod==='text'
      ?'results written as text, grouped by request code'
      :'a table with one line per antibiotic (columns recognised by content, not by header)')+'</strong><br>'+
    '<strong>'+nrCereri+'</strong> requests &#8226; <strong>'+izo.length+'</strong> isolates &#8226; '+
    (fara>0?('<strong>'+fara+'</strong> no growth / negative &#8226; '):'')+
    '<strong>'+Object.keys(specii).length+'</strong> species, '+nrTeste+' antibiotic tests</span></div>'):(
    '<div class="ib suc"><span>Am citit fisierul: <strong>'+esc(window._labSursa||'')+'</strong><br>'+
    'Am recunoscut: <strong>'+(det.mod==='text'
      ?'rezultate scrise ca text, grupate pe cod de cerere'
      :'tabel cu o linie per antibiotic (coloanele recunoscute dupa continut, nu dupa antet)')+'</strong><br>'+
    '<strong>'+nrCereri+'</strong> cereri &#8226; <strong>'+izo.length+'</strong> izolate &#8226; '+
    (fara>0?('<strong>'+fara+'</strong> fara crestere / negative &#8226; '):'')+
    '<strong>'+Object.keys(specii).length+'</strong> specii, '+nrTeste+' teste antibiotic</span></div>');

  if(!izo.length){
    h+=(isEN?'<div class="ib wrn"><span>No isolate found. If the file really does contain results, press <strong>“Not right, I’ll choose the columns”</strong> and choose the columns by hand.</span></div>':'<div class="ib wrn"><span>Nu am gasit niciun izolat. Daca fisierul chiar contine rezultate, apasa <strong>„Nu e corect, aleg eu coloanele"</strong> si alege coloanele de mana.</span></div>');
  }else{
    h+=(isEN?'<div class="ib wrn"><span><strong>Look over the list below before importing.</strong> If something makes no sense — odd organisms, missing antibiotics — do not import; map manually.</span></div>':'<div class="ib wrn"><span><strong>Uita-te peste lista de mai jos inainte de a importa.</strong> Daca ceva nu are sens — germeni ciudati, antibiotice care lipsesc — nu importa; mapeaza manual.</span></div>');
    h+=labDataProtectionNote(isEN);   // 0.22 (R4) - mesajul de protectia datelor din aceeasi functie ca la eSpital
    h+='<div class="pn"><div class="pb labd-oxauto-xh280"><table class="dt"><thead><tr>'+
      (isEN?'<th>Code</th><th>Date</th><th>Initials</th><th>Sample</th><th>Organism</th><th>Antibiotics</th></tr></thead><tbody>':'<th>Cod</th><th>Data</th><th>Initiale</th><th>Proba</th><th>Germen</th><th>Antibiotice</th></tr></thead><tbody>');
    izo.slice(0,60).forEach(function(x){
      const s=x.rez.filter(function(y){return y.sir==='S'}).length;
      const r=x.rez.filter(function(y){return y.sir==='R'}).length;
      const i=x.rez.filter(function(y){return y.sir==='I'}).length;
      h+='<tr><td>'+esc(x.cod||'—')+'</td><td class="labd-fs11">'+esc(x.data||'—')+'</td>'+
        '<td>'+esc(x.initiale||'—')+'</td><td class="labd-fs11">'+esc(x.proba||'—')+'</td>'+
        '<td><i>'+esc(x.organism)+'</i></td>'+
        '<td>'+x.rez.length+(x.rez.length?' ('+[s?s+' S':'',i?i+' I':'',r?r+' R':''].filter(Boolean).join(', ')+')':'')+'</td></tr>';
    });
    h+='</tbody></table></div></div>';
    if(izo.length>60)h+=(isEN?'<p class="labd-fs11-ctxtL">Showing the first 60 of ':'<p class="labd-fs11-ctxtL">Se arata primele 60 din ')+izo.length+'.</p>';
  }
  // Sectia: doar daca nu a fost recunoscuta din fisier.
  const arataSec=!(det.mod==='tabelar'&&det._cSec>=0);
  h+='<div class="labd-dgrid-grid1fr_1fr-g8-m12_0">'+
    (arataSec?((isEN?'<div class="fg"><label>Ward (for the whole file)</label><select id="lab-auto-sec"><option value="">— unspecified —</option>':'<div class="fg"><label>Sectia (pentru tot fisierul)</label><select id="lab-auto-sec"><option value="">— nespecificata —</option>')+
      (typeof secOptsGrouped==='function'?secOptsGrouped(''):'')+'</select></div>'):
      (isEN?'<div class="fg"><label>Ward</label><input value="recognised from the file" disabled></div>':'<div class="fg"><label>Sectia</label><input value="recunoscuta din fisier" disabled></div>'))+
    (isEN?'<div class="fg"><label>Sample type, if not given in the file</label><input id="lab-auto-proba" placeholder="e.g. urine culture"></div>':'<div class="fg"><label>Tip proba, daca nu reiese din fisier</label><input id="lab-auto-proba" placeholder="ex: urocultura"></div>')+
    '</div>'+
    (isEN?'<button class="btn bo bsm" onclick="labManualFallback()">Not right, I’ll choose the columns</button>':'<button class="btn bo bsm" onclick="labManualFallback()">Nu e corect, aleg eu coloanele</button>');
  document.getElementById('lab-preview').innerHTML=h;
  document.getElementById('lab-import-btn').disabled=!izo.length;
  var _bs=document.getElementById('lab-prof-save');if(_bs)_bs.style.display='none';
}

// Portita: reia fisierul pe drumurile vechi (raport eSpital / tabelar cu mapare de coloane).
function labManualFallback(){
  const m=window._labMatrix;
  if(!m){_labResetState(CFG.lang==='en'?'Reload the file.':'Reincarca fisierul.');return}
  window._labAuto=null;
  const i=(typeof labIsESpital==='function')?labIsESpital(m):-1;
  if(i>=0)return previewLabESpital(m,i);
  return previewLabCSV(labMatrixToTSV(m));
}

async function processLabAuto(){
  const A0=window._labAuto;
  if(!A0||!A0.izolate.length){alert(_M('Niciun izolat de importat.'));return}
  const secGlob=(document.getElementById('lab-auto-sec')||{}).value||'';
  const probaMan=((document.getElementById('lab-auto-proba')||{}).value||'').trim().toLowerCase();
  const batch=document.getElementById('f-lab-batch')?.value||A.year;
  // 1.0 G2-a (K1): ordinea luna/zi opreste importul; datele necitite se numara in mesaj
  const _dVals=A0.izolate.map(function(x){return x.data||''});
  if(_labDateOrderStop(_dVals))return;
  const _dBad=labDateUnread(_dVals);

  const isolates=A0.izolate.map(function(x){
    const gm=_labMatchGerm(x.organism);
    let sec=secGlob;
    if(!sec&&x._sec)sec=_labSecId(x._sec);   // 0.21: aceeasi regula ca registrul LIS (_labSecId)
    var dIso=_labDataOk(x.data||'');   // 1.0 G2-a: doar o data citita, niciodata textul brut
    return {
      // ANUL vine din DATA izolatului, nu din bara de sus (regula din CLAUDE.md). Cu bara pe 2026
      // si un registru din decembrie 2025, toate izolatele primeau anul 2026 si intrau in raportul
      // gresit — tacut, pentru ca fisierul chiar are datele lui. Fallback pe A.year doar cand
      // inregistrarea nu are data deloc, ceea ce e legitim la unele formate.
      year:yearOfDate(dIso,A.year),nr_buletin:x.cod||'',patient_initials:x.initiale||'',patient_dob:x.dob||'',patient_sex:x.sex||'',   // v14.4
      date:dIso,section:sec,
      sample_type:_labNormSample((x.proba||'').trim().toLowerCase()||probaMan||'necunoscut'),
      organism:gm?gm.n:x.organism,organism_code:gm?gm.c:'',
      susceptibility:x.rez.map(function(y){
        var cod='';
        if(typeof ATB_LIST!=='undefined'){
          (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(function(grp){grp.items.forEach(function(a){
            if(_abgSameName(a.n,y.antibiotic)||a.a===atcCanon(y.antibiotic)||_abgEnSame(a,y.antibiotic))cod=a.a;
          })});
        }
        if(!cod)cod=_labAtcSyn(y.antibiotic);   // 0.21 (R3) rezerva: sinonimul exact din ATB_SINONIME
        return {atb_code:cod,atb_name:y.antibiotic,result:y.sir};
      }),
      source:'lab',iaam_case_id:null,_import_batch:batch
    };
  });

  const existing=await ga('lab_isolates');
  const existingSet=new Set(existing.map(r=>r.year+'|'+r.nr_buletin+'|'+r.organism));
  const iaamCases=await ga('iaam');
  const iaamBulMap={};
  iaamCases.forEach(c=>{
    (c.bulletins||[]).forEach(b=>{if(b.nr)iaamBulMap[b.nr.trim()]=c.id});
    if(c.bulletin_nr)c.bulletin_nr.split(',').forEach(n=>{const t=n.trim();if(t)iaamBulMap[t]=c.id});
  });
  let imported=0,skipped=0,matchedIAAM=0;
  for(const iso of isolates){
    const k=iso.year+'|'+iso.nr_buletin+'|'+iso.organism;
    if(existingSet.has(k)){skipped++;continue}
    existingSet.add(k);
    if(iaamBulMap[iso.nr_buletin]){iso.source='iaam';iso.iaam_case_id=iaamBulMap[iso.nr_buletin];matchedIAAM++}
    await pt('lab_isolates',iso);
    imported++;
  }
  closeM();render();
  await _labImportDone(imported,matchedIAAM,skipped,[...new Set(isolates.map(function(i){return i.year}))],_labDateUnreadNote(_dBad,CFG.lang==='en'));   // 1.0 G2-a: datele necitite
}

// ── FORMAT 4: registru de rezultate eSpital (RAPORT, nu tabel) ──
// Antet de firma pe primele randuri, apoi perechi rand-pacient / rand-rezultat. Vezi `labIsESpital`.
// NU are coloana de sectie — un registru de laborator e pe spital, nu pe sectie — deci sectia se
// alege o data pentru tot fisierul, din dialog.
function previewLabESpital(matrice,idxAntet){
  var isEN=CFG.lang==='en';
  const esp=labExtractESpital(matrice,idxAntet);
  window._labESpital=esp;window._labFormat='espital';
  window._labRows=null;window._labRowsAll=null;

  let cu=0,fara=0,atb=0;const specii={};
  esp.pacienti.forEach(function(p){
    const probe=labNarrativeParse(p.text).filter(function(x){return x.organism});
    if(!probe.length){fara++;return}
    cu++;
    probe.forEach(function(x){specii[x.organism]=(specii[x.organism]||0)+1;atb+=(x.rez||[]).length});
  });
  const nrSpecii=Object.keys(specii).length;

  let h=isEN?('<div class="ib suc"><span>File read: <strong>'+esc(window._labSursa||'Excel')+'</strong>. '+
    'Data layout: <strong>results register (laboratory report)</strong>.<br>'+
    '<strong>'+esp.pacienti.length+'</strong> requests &#8226; <strong>'+cu+'</strong> with an isolate &#8226; '+
    '<strong>'+fara+'</strong> no growth / negative (skipped) &#8226; <strong>'+nrSpecii+'</strong> species, '+
    atb+' antibiotic tests</span></div>'):(
    '<div class="ib suc"><span>Fisier citit: <strong>'+esc(window._labSursa||'Excel')+'</strong>. '+
    'Forma datelor: <strong>registru de rezultate (raport de laborator)</strong>.<br>'+
    '<strong>'+esp.pacienti.length+'</strong> cereri &#8226; <strong>'+cu+'</strong> cu izolat &#8226; '+
    '<strong>'+fara+'</strong> fara crestere / negative (se sar) &#8226; <strong>'+nrSpecii+'</strong> specii, '+
    atb+' teste antibiotic</span></div>');
  if(!cu){
    h+=(isEN?'<div class="ib wrn"><span>No isolate was found in this file. If you know there should be some, send the file to the developer — the results text may be written differently from what the application knows.</span></div>':'<div class="ib wrn"><span>Nu s-a gasit niciun izolat in acest fisier. Daca stii ca ar trebui sa existe, trimite fisierul dezvoltatorului — textul rezultatelor poate fi scris altfel decat stie aplicatia.</span></div>');
  }
  h+=labDataProtectionNote(isEN);   // 0.22 (R4) - acelasi mesaj ca in previzualizarea automata, dupa profilul de tara
  if(nrSpecii){
    h+='<div class="labd-m8_0">'+Object.keys(specii).sort(function(a,b){return specii[b]-specii[a]})
      .map(function(k){return '<span class="bdg bdg-b labd-m2_4_2_0">'+esc(k)+' &times;'+specii[k]+'</span>'}).join('')+'</div>';
  }
  h+='<div class="labd-dgrid-grid1fr_1fr-g8-m12_0">'+
    (isEN?'<div class="fg"><label>Ward (for the whole file)</label><select id="lab-esp-sec"><option value="">— unspecified —</option>':'<div class="fg"><label>Sectia (pentru tot fisierul)</label><select id="lab-esp-sec"><option value="">— nespecificata —</option>')+
      (typeof secOptsGrouped==='function'?secOptsGrouped(''):'')+'</select></div>'+
    (isEN?'<div class="fg"><label>Sample type, if not given in the text</label><input id="lab-esp-proba" placeholder="e.g. urine culture"></div>':'<div class="fg"><label>Tip proba, daca nu reiese din text</label><input id="lab-esp-proba" placeholder="ex: urocultura"></div>')+
    '</div>';
  document.getElementById('lab-preview').innerHTML=h;
  document.getElementById('lab-import-btn').disabled=false;
  var _bs=document.getElementById('lab-prof-save');if(_bs)_bs.style.display='none';
}

async function processLabESpital(){
  const esp=window._labESpital;
  if(!esp||!esp.pacienti.length){alert(_M('Niciun fisier incarcat.'));return}
  const sec=(document.getElementById('lab-esp-sec')||{}).value||'';
  const probaMan=((document.getElementById('lab-esp-proba')||{}).value||'').trim().toLowerCase();
  const batch=document.getElementById('f-lab-batch')?.value||A.year;

  // 1.0 G2-a (K1): ordinea luna/zi opreste importul; datele necitite se numara in mesaj
  const _dVals=esp.pacienti.map(function(p){return p.data||''});
  if(_labDateOrderStop(_dVals))return;
  const isolates=[];let fara=0,_dBadN=0,_dBadEx='';
  esp.pacienti.forEach(function(p){
    const probe=labNarrativeParse(p.text).filter(function(x){return x.organism});
    if(!probe.length){fara++;return}
    probe.forEach(function(x){
      const gm=_labMatchGerm(x.organism);
      var dE=_labDataOk(p.data||'');if(!dE&&String(p.data||'').trim()){_dBadN++;if(!_dBadEx)_dBadEx=String(p.data).trim()}   // 1.0 G2-a
      isolates.push({
        year:yearOfDate(dE,A.year),
        nr_buletin:p.cod||p.nr,
        // Initialele sunt singurul lucru care ramane din nume. Ele prefilleaza si registrul de
        // alerte XDR, unde DSP le cere — altfel ar fi retastate de mana pentru fiecare caz.
        patient_initials:p.initiale||'',
        patient_dob:p.dob||'',patient_sex:p.sex||'',   // v14.4 din CNP, care nu se stocheaza (doar editia RO)
        date:dE,
        section:sec,
        sample_type:_labNormSample((x.proba||'').trim().toLowerCase()||probaMan||'necunoscut'),
        organism:gm?gm.n:x.organism,
        organism_code:gm?gm.c:'',
        susceptibility:(x.rez||[]).map(function(y){
          var cod='';
          if(typeof ATB_LIST!=='undefined'){
            (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(function(grp){grp.items.forEach(function(a){
              if(_abgSameName(a.n,y.antibiotic)||a.a===atcCanon(y.antibiotic)||_abgEnSame(a,y.antibiotic))cod=a.a;
            })});
          }
          if(!cod)cod=_labAtcSyn(y.antibiotic);   // 0.21 (R3) rezerva: sinonimul exact din ATB_SINONIME
          return {atb_code:cod,atb_name:y.antibiotic,result:y.sir};
        }),
        source:'lab',iaam_case_id:null,_import_batch:batch
      });
    });
  });
  if(!isolates.length){alert(_M('Nu s-a gasit niciun izolat pozitiv in fisier.'));return}

  const existing=await ga('lab_isolates');
  const existingSet=new Set(existing.map(r=>r.year+'|'+r.nr_buletin+'|'+r.organism));
  const iaamCases=await ga('iaam');
  const iaamBulMap={};
  iaamCases.forEach(c=>{
    (c.bulletins||[]).forEach(b=>{if(b.nr)iaamBulMap[b.nr.trim()]=c.id});
    if(c.bulletin_nr)c.bulletin_nr.split(',').forEach(n=>{const t=n.trim();if(t)iaamBulMap[t]=c.id});
  });
  let imported=0,skipped=0,matchedIAAM=0;
  for(const iso of isolates){
    const k=iso.year+'|'+iso.nr_buletin+'|'+iso.organism;
    if(existingSet.has(k)){skipped++;continue}
    existingSet.add(k);
    if(iaamBulMap[iso.nr_buletin]){iso.source='iaam';iso.iaam_case_id=iaamBulMap[iso.nr_buletin];matchedIAAM++}
    await pt('lab_isolates',iso);
    imported++;
  }
  closeM();render();
  await _labImportDone(imported,matchedIAAM,skipped,[...new Set(isolates.map(function(i){return i.year}))],_labDateUnreadNote({n:_dBadN,ex:_dBadEx},CFG.lang==='en'));   // 1.0 G2-a: datele necitite
}

// ── FORMAT 2: CSV tabelar (o linie per antibiotic) ──
function previewLabCSV(txt){
  var isEN=CFG.lang==='en';
  const lines=(txt||'').split('\n').filter(l=>l.trim());
  if(lines.length<2||!lines[0]){_labResetState(isEN?'Empty file or too little data.':'Fisier gol sau prea putine date.');return}
  const sep=lines[0].includes('\t')?'\t':(lines[0].includes(';')?';':',');
  const header=lines[0].split(sep).map(c=>c.replace(/^["']|["']$/g,'').trim());
  // Doua liste, intentionat. `rows` (>=5 coloane) e ce foloseste importul TABELAR — filtrul acela
  // exista de mult si arunca randurile ciuntite. Dar un export NARATIV are adesea 3 coloane
  // (cod, data, rezultat), deci pe filtrul de 5 ar ramane zero randuri si fisierul ar parea gol.
  // De aceea calea narativa lucreaza pe `rowsAll`. Amandoua se pastreaza, ca sa nu depinda de ce
  // era selectat in momentul previzualizarii daca userul schimba selectorul dupa aceea.
  const rowsAll=lines.slice(1).map(l=>l.split(sep).map(c=>c.replace(/^["']|["']$/g,'').trim()))
    .filter(r=>r.some(c=>c&&c.trim()));
  const rows=rowsAll.filter(r=>r.length>=5);

  window._labRows=rows;window._labRowsAll=rowsAll;window._labHeader=header;window._labSep=sep;
  window._labFormat='csv';

  function findCol(hints){return header.findIndex(h=>hints.some(x=>h.toLowerCase().includes(x)))}
  const defaults={buletin:findCol(['buletin','bulletin','nr_bul','nr.','cod']),date:header.findIndex(h=>/data|date/i.test(String(h))&&!/nast|nasc|birth/i.test(String(h))),   /* v13.96 - nu „Data nasterii" */
    section:findCol(['sect','ward']),sample:findCol(['proba','sample','tip','specimen']),
    germen:findCol(['germen','organism','germ','pathogen']),atb:findCol(['antibiotic','atb','drug']),
    result:findCol(['rezultat','result','sir','s/i/r'])};

  // v13.62 - optiune „nemapat" explicita. Inainte, cand findCol nu recunostea antetul intorcea
  // -1, niciun <option> nu primea `selected` si browserul alegea tacit coloana 0. Un export cu
  // antetul „Substanta" in loc de „Antibiotic" trecea de import cu „480 izolate importate", dar
  // fiecare intrare primea numarul buletinului drept nume de antibiotic, atb_code ramanea gol si
  // antibiograma se afisa goala — fara nicio explicatie. Acum coloana nemapata se vede si
  // importul se opreste pana e aleasa.
  // A doua transa a aceleiasi greseli: JSON.stringify intr-un ATRIBUT. Aici in `id=`, deci iesea
  // id="lab-col-"buletin"" — parserul HTML taia la al doilea ghilimel si TOATE cele sapte
  // selectoare primeau acelasi id gol, `lab-col-`. processLabCSV le cauta dupa numele intreg
  // (`lab-col-buletin`), primea null si crapa cu „Cannot read properties of null" la apasarea
  // butonului Importa. Importul din CSV era mort de la v13.62, versiunea care a introdus exact
  // regula asta pentru onclick — dar a lasat-o in id. Cheile sunt literale fixe, nu au nevoie de
  // niciun fel de escapare.
  function selFor(id,def){return '<select id="lab-col-'+id+'"><option value="-1"'+(def<0?' selected':'')+(isEN?'>— choose column —</option>':'>— alege coloana —</option>')+header.map((h,i)=>'<option value="'+i+'"'+(i===def?' selected':'')+'>'+esc(h)+'</option>').join('')+'</select>'}

  // Coloana narativa: rezultatul intreg ca text liber intr-o singura celula. Cand exista, germenul
  // si antibiogramele se scot din text, iar coloanele Germen / Antibiotic / Rezultat nu mai au ce
  // mapa. Se detecteaza singura, dar ramane un selector, ca userul sa poata corecta.
  const nar=(typeof labGuessNarrativeCol==='function')?labGuessNarrativeCol(header,rowsAll):-1;
  const eNarativ=nar>=0;
  // Registrul de laborator (Cod cerere / Analiza / Valoare) venit ca FOAIE DE CALCUL, nu ca HTML.
  // Pana la v13.88, un asemenea .xlsx intra pe drumul tabelar, unde nu are ce cauta: nu exista o
  // linie per antibiotic, iar probele negative nu se recunosc. O colega a importat asa un fisier
  // si a obtinut 573 de „izolate", cate unul pe rand, inclusiv pentru probele fara crestere.
  const reg=_labGuessRegistru(header);
  const fmtInit=eNarativ?'narativ':(reg?'registru':'tabelar');

  const bi=defaults.buletin,gi=defaults.germen;
  const uniqBul=bi>=0?new Set(rows.map(r=>r[bi])).size:null;
  const uniqGerm=gi>=0?new Set(rows.map(r=>r[gi])).size:null;
  // Ce e obligatoriu depinde de FORMA datelor. Altfel importul cere coloane care nu exista in
  // fisier: un registru de laborator nu are coloana Antibiotic, iar unul narativ nu are Germen.
  // Registrul nu are nici Data, nici Sectie — `processLabRegistru` nici nu le citeste.
  const oblPerFmt={
    tabelar:[[(isEN?'Bulletin no.':'Nr. Buletin'),defaults.buletin],[(isEN?'Date':'Data'),defaults.date],[(isEN?'Ward':'Sectie'),defaults.section],
             [(isEN?'Organism':'Germen'),defaults.germen],['Antibiotic',defaults.atb],[(isEN?'Result S/I/R':'Rezultat S/I/R'),defaults.result]],
    narativ:[[(isEN?'Bulletin no.':'Nr. Buletin'),defaults.buletin],[(isEN?'Date':'Data'),defaults.date],[(isEN?'Ward':'Sectie'),defaults.section],
             [(isEN?'Free-text result':'Rezultat ca text liber'),nar]],
    registru:[[(isEN?'Request code':'Cod cerere'),reg?reg.cod:-1],[(isEN?'Test':'Analiza'),reg?reg.analiza:-1],[(isEN?'Value':'Valoare'),reg?reg.valoare:-1]]
  };
  const nemapate=oblPerFmt[fmtInit].filter(x=>x[1]<0).map(x=>x[0]);

  // Ce FISIER s-a citit si ce FORMA are continutul sunt doua lucruri diferite. Inainte scria doar
  // „Format detectat: CSV tabelar" — si userul, care tocmai incarcase un .xlsx, a intrebat pe buna
  // dreptate de ce zice CSV. Acum se spune si fisierul citit, si forma datelor.
  const sursa=window._labSursa||'CSV / text';
  const numeFmt={tabelar:(isEN?'table — one line per antibiotic':'tabelar — o linie per antibiotic'),
    registru:(isEN?'laboratory register — Request code / Test / Value':'registru de laborator — Cod cerere / Analiza / Valoare'),
    narativ:(isEN?'narrative result — free text in one column':'rezultat narativ — text liber intr-o coloana')};
  let h='<div class="ib '+(nemapate.length?'wrn':'suc')+(isEN?'"><span>File read: <strong>':'"><span>Fisier citit: <strong>')+esc(sursa)+'</strong>. '+
    (isEN?'Data layout: <strong>':'Forma datelor: <strong>')+numeFmt[fmtInit]+'</strong>.<br>'+
    (fmtInit==='tabelar'?rows.length:rowsAll.length)+(isEN?' lines.':' linii.')+
    (fmtInit==='narativ'?(isEN?' The result is read from column <strong>':' Rezultatul se citeste din coloana <strong>')+esc(header[nar])+'</strong>.':'')+
    (fmtInit==='registru'?(isEN?' Grouped by request code; negative samples are skipped.':' Se grupeaza pe cod de cerere; probele negative se sar.'):'')+
    (fmtInit==='tabelar'?((uniqBul!==null?' ~'+uniqBul+(isEN?' unique bulletins.':' buletine unice.'):'')+(uniqGerm!==null?' ~'+uniqGerm+(isEN?' organisms.':' germeni.'):'')):'')+
    (nemapate.length?(isEN?'<br><br><strong>Columns not recognised automatically:</strong> ':'<br><br><strong>Nu am recunoscut automat coloanele:</strong> ')+esc(nemapate.join(', '))+(isEN?'.<br>Choose them below before importing.':'.<br>Alege-le mai jos inainte de import.'):'')+'</span></div>'+
    '<div class="labd-dgrid-grid1fr_1fr-g8-m12_0">'+
    (isEN?'<div class="fg labd-grid11"><label>Data layout</label>':'<div class="fg labd-grid11"><label>Forma datelor</label>')+
      '<select id="lab-fmt" onchange="_labFmtToggle()">'+
      ['tabelar','registru','narativ'].map(function(k){return '<option value="'+k+'"'+(fmtInit===k?' selected':'')+'>'+numeFmt[k]+'</option>'}).join('')+
      '</select></div>'+
    (isEN?'<div class="fg" id="fgw-buletin"><label>Bulletin no. *</label>':'<div class="fg" id="fgw-buletin"><label>Nr. Buletin *</label>')+selFor('buletin',defaults.buletin)+'</div>'+
    (isEN?'<div class="fg" id="fgw-date"><label>Date *</label>':'<div class="fg" id="fgw-date"><label>Data *</label>')+selFor('date',defaults.date)+'</div>'+
    (isEN?'<div class="fg" id="fgw-section"><label>Ward *</label>':'<div class="fg" id="fgw-section"><label>Sectie *</label>')+selFor('section',defaults.section)+'</div>'+
    (isEN?'<div class="fg" id="fgw-sample"><label>Sample type</label>':'<div class="fg" id="fgw-sample"><label>Tip proba</label>')+selFor('sample',defaults.sample)+'</div>'+
    (isEN?'<div class="fg labd-grid11" id="fgw-narativ"><label>Free-text result *</label>':'<div class="fg labd-grid11" id="fgw-narativ"><label>Rezultat ca text liber *</label>')+selFor('narativ',nar)+
      (isEN?'<span class="labd-fs11-ctxtL">The organism and the antibiogram are read from this text.</span></div>':'<span class="labd-fs11-ctxtL">Germenul si antibiograma se citesc din acest text.</span></div>')+
    (isEN?'<div class="fg" id="fgw-cod"><label>Request code *</label>':'<div class="fg" id="fgw-cod"><label>Cod cerere *</label>')+selFor('cod',reg?reg.cod:-1)+'</div>'+
    (isEN?'<div class="fg" id="fgw-analiza"><label>Test *</label>':'<div class="fg" id="fgw-analiza"><label>Analiza *</label>')+selFor('analiza',reg?reg.analiza:-1)+'</div>'+
    (isEN?'<div class="fg" id="fgw-valoare"><label>Value *</label>':'<div class="fg" id="fgw-valoare"><label>Valoare *</label>')+selFor('valoare',reg?reg.valoare:-1)+'</div>'+
    (isEN?'<div class="fg" id="fgw-germen"><label>Organism *</label>':'<div class="fg" id="fgw-germen"><label>Germen *</label>')+selFor('germen',defaults.germen)+'</div>'+
    '<div class="fg" id="fgw-atb"><label>Antibiotic *</label>'+selFor('atb',defaults.atb)+'</div>'+
    (isEN?'<div class="fg" id="fgw-result"><label>Result S/I/R *</label>':'<div class="fg" id="fgw-result"><label>Rezultat S/I/R *</label>')+selFor('result',defaults.result)+'</div>'+
    '</div>';
  document.getElementById('lab-preview').innerHTML=h;
  _labFmtToggle();
  document.getElementById('lab-import-btn').disabled=false;
  var _bs=document.getElementById('lab-prof-save');if(_bs)_bs.style.display='';
}

// Arata doar coloanele care au sens pentru forma aleasa. Nu redeseneaza nimic — doar ascunde,
// deci nu se pierde nicio alegere facuta de user daca se razgandeste inainte si inapoi.
function _labFmtToggle(){
  var f=document.getElementById('lab-fmt');if(!f)return;
  var m={tabelar:['germen','atb','result'],registru:['cod','analiza','valoare'],narativ:['narativ']};
  Object.keys(m).forEach(function(k){
    m[k].forEach(function(id){
      var e=document.getElementById('fgw-'+id);
      if(e)e.style.display=(k===f.value)?'':'none';
    });
  });
}
// Semnatura registrului de laborator intr-o foaie de calcul. „Analiza" e discriminantul: un fisier
// tabelar are coloana Antibiotic, un registru are Analiza + Valoare. Daca exista o coloana de
// antibiotic, NU e registru — asa se evita o detectie falsa pe un export tabelar care are din
// intamplare o coloana numita „Rezultat".
function _labGuessRegistru(header){
  if(!header||!header.length)return null;
  var n=function(h){return String(h||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')};
  var find=function(pats){return header.findIndex(function(h){return pats.some(function(p){return n(h).indexOf(p)>=0})})};
  if(find(['antibiotic','substanta activa'])>=0)return null;
  var cod=find(['cod cerere','cod_cerere','cod proba','cod']);
  var analiza=find(['analiza','analiz','denumire test']);
  var valoare=find(['valoare','rezultat']);
  if(cod>=0&&analiza>=0&&valoare>=0&&analiza!==valoare&&cod!==analiza)return {cod:cod,analiza:analiza,valoare:valoare};
  return null;
}

// ── Unified import dispatcher ──
async function processLabImport(){
  // Calea HTML din LIS si registrul de rezultate eSpital isi au propria previzualizare si nu trec
  // prin selectorul de forma.
  if(window._labFormat==='auto')return processLabAuto();
  if(window._labFormat==='espital')return processLabESpital();
  if(window._labFormat==='registru')return processLabRegistru();
  // Dispecerul citeste selectorul IN MOMENTUL IMPORTULUI, nu ce s-a detectat la previzualizare —
  // userul poate sa fi corectat intre timp, in oricare directie.
  var f=document.getElementById('lab-fmt');
  var fmt=f?f.value:'tabelar';
  if(fmt==='narativ')return processLabNarrative();
  if(fmt==='registru'){
    var v=function(id){var e=document.getElementById(id);return e?+e.value:-1};
    // v14.6 - si Data / Sectie / Tip proba: dialogul le arata pentru toate formele, dar registrul le ignora
    var cols={cod:v('lab-col-cod'),analiza:v('lab-col-analiza'),valoare:v('lab-col-valoare'),date:v('lab-col-date'),section:v('lab-col-section'),sample:v('lab-col-sample')};
    var ob=[[(CFG.lang==='en'?'Request code':'Cod cerere'),cols.cod],[(CFG.lang==='en'?'Test':'Analiza'),cols.analiza],[(CFG.lang==='en'?'Value':'Valoare'),cols.valoare]].filter(function(x){return !(x[1]>=0)});
    if(ob.length){alert(_Mf('Alege coloana pentru: {c}.\n\nImportul nu poate continua fara ele.',{c:ob.map(function(x){return x[0]}).join(', ')}));return}
    // 0.21 (R3) - validare pe CONTINUT: o coloana de Data aleasa, cu valori dar fara nicio data, e aproape sigur coloana gresita.
    // Fara oprire, toate izolatele ar fi intrat fara data sau, mai rau, cu un text in loc de data.
    var _cd=_labColDate(window._labRowsAll||window._labRows||[],cols.date);
    if(cols.date>=0&&!_cd.ok){alert(_M('Coloana aleasa pentru Data nu contine nicio data.\n\nAlege coloana cu data recoltarii sau lasa „— alege coloana —” ca sa importi fara data.'));return}
    var parsed=parseLabRegistru(window._labRowsAll||window._labRows||[],cols);
    var poz=parsed.filter(function(p){return !p.negative}).length;
    if(!parsed.length){
      alert(_M('Nu s-a putut grupa niciun buletin dupa coloana „Cod cerere".\n\nVerifica daca ai ales coloana potrivita — ea trebuie sa contina numarul cererii, repetat pe toate randurile aceleiasi analize.'));
      return;
    }
    if(!poz){
      alert(_Mf('Toate cele {n} cereri au iesit negative (fara crestere / germen absent), deci nu exista niciun izolat de importat.\n\nDaca nu asa arata fisierul, verifica coloanele Analiza si Valoare.',{n:parsed.length}));
      return;
    }
    window._labParsed=parsed;
    return processLabRegistru();
  }
  return processLabCSV();
}

// ── FORMAT 3: rezultat narativ (text liber intr-o coloana) ──
// Fiecare rand e o cerere de laborator; germenii si antibiogramele se scot din text.
// O cerere poate contine MAI MULTE probe (urocultura + hemocultura in acelasi buletin), deci un
// rand poate produce mai multe izolate.
async function processLabNarrative(){
  const rows=window._labRowsAll||window._labRows;
  if(!rows||!rows.length){alert(_M('Niciun fisier incarcat.'));return}
  if(typeof labNarrativeParse!=='function'){alert(_M('Cititorul de rezultate narative nu s-a incarcat. Reincarca aplicatia.'));return}
  const v=function(id){var e=document.getElementById(id);return e?+e.value:-1};
  const ci={buletin:v('lab-col-buletin'),date:v('lab-col-date'),section:v('lab-col-section'),
    sample:v('lab-col-sample'),narativ:v('lab-col-narativ')};
  // Aceeasi garda ca la importul tabelar: o coloana obligatorie nerecunoscuta OPRESTE importul,
  // nu cade pe coloana 0.
  const oblig=[[(CFG.lang==='en'?'Bulletin no.':'Nr. Buletin'),ci.buletin],[(CFG.lang==='en'?'Date':'Data'),ci.date],[(CFG.lang==='en'?'Ward':'Sectie'),ci.section],
    [(CFG.lang==='en'?'Narrative result':'Rezultat narativ'),ci.narativ]].filter(x=>!(x[1]>=0));
  if(oblig.length){alert(_Mf('Alege coloana pentru: {c}.\n\nImportul nu poate continua fara ele.',{c:oblig.map(x=>x[0]).join(', ')}));return}
  const batch=document.getElementById('f-lab-batch')?.value||A.year;
  // 1.0 G2-a (K1): ordinea luna/zi opreste importul; datele necitite se numara in mesaj
  if(_labDateOrderStop(rows.map(function(r){return (r||[])[ci.date]})))return;

  const isolates=[];
  let faraIzolat=0,faraGermen=0,_dBadN=0,_dBadEx='';
  rows.forEach(function(r){
    const bul=(r[ci.buletin]||'').trim();
    if(!bul)return;
    const probe=labNarrativeParse(r[ci.narativ]||'');
    if(!probe.length){faraIzolat++;return}
    const secName=(r[ci.section]||'').trim();
    const secMatch=(CFG.sections||[]).find(s=>s.name.toLowerCase()===secName.toLowerCase())||
      (CFG.sections||[]).find(s=>secName.toLowerCase().includes(s.name.toLowerCase().substring(0,4)));
    probe.forEach(function(p){
      // Fara germen identificat nu se poate face nimic cu antibiograma — se numara si se
      // raporteaza, nu se importa un izolat fara nume.
      if(!p.organism){faraGermen++;return}
      const germMatch=_labMatchGerm(p.organism);
      var dN=_labDataOk(r[ci.date]||'');if(!dN&&String(r[ci.date]||'').trim()){_dBadN++;if(!_dBadEx)_dBadEx=String(r[ci.date]).trim()}   // 1.0 G2-a
      isolates.push({
        year:yearOfDate(dN,A.year),
        nr_buletin:bul,
        date:dN,
        section:secMatch?secMatch.id:secName,
        sample_type:_labNormSample(((ci.sample>=0?r[ci.sample]:'')||p.proba||'necunoscut').trim().toLowerCase()),
        organism:germMatch?germMatch.n:p.organism,
        organism_code:germMatch?germMatch.c:'',
        susceptibility:(p.rez||[]).map(function(x){
          var cod='';
          if(typeof ATB_LIST!=='undefined'){
            (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(function(grp){grp.items.forEach(function(a){
              if(a.n.toLowerCase()===String(x.antibiotic).toLowerCase()||a.a===atcCanon(x.antibiotic)||_abgEnSame(a,x.antibiotic))cod=a.a;
            })});
          }
          if(!cod)cod=_labAtcSyn(x.antibiotic);   // 0.21 (R3) rezerva: sinonimul exact din ATB_SINONIME
          return {atb_code:cod,atb_name:x.antibiotic,result:x.sir};
        }),
        source:'lab',iaam_case_id:null,_import_batch:batch
      });
    });
  });
  if(!isolates.length){
    alert(_Mf('Nu s-a putut extrage niciun izolat din textul rezultatelor.\n• {a} cereri fara izolat (proba negativa / fara crestere)\n• {b} rezultate cu antibiograma dar fara germen recunoscut',{a:faraIzolat,b:faraGermen}));
    return;
  }

  const existing=await ga('lab_isolates');
  const existingSet=new Set(existing.map(r=>r.year+'|'+r.nr_buletin+'|'+r.organism));
  const iaamCases=await ga('iaam');
  const iaamBulMap={};
  iaamCases.forEach(c=>{
    (c.bulletins||[]).forEach(b=>{if(b.nr)iaamBulMap[b.nr.trim()]=c.id});
    if(c.bulletin_nr)c.bulletin_nr.split(',').forEach(n=>{const t=n.trim();if(t)iaamBulMap[t]=c.id});
  });
  let imported=0,skipped=0,matchedIAAM=0;
  for(const iso of isolates){
    const k=iso.year+'|'+iso.nr_buletin+'|'+iso.organism;
    if(existingSet.has(k)){skipped++;continue}
    existingSet.add(k);
    if(iaamBulMap[iso.nr_buletin]){iso.source='iaam';iso.iaam_case_id=iaamBulMap[iso.nr_buletin];matchedIAAM++}
    await pt('lab_isolates',iso);
    imported++;
  }
  closeM();render();
  await _labImportDone(imported,matchedIAAM,skipped,[...new Set(isolates.map(function(i){return i.year}))],_labDateUnreadNote({n:_dBadN,ex:_dBadEx},CFG.lang==='en'));   // 1.0 G2-a: datele necitite
  // Ce nu s-a putut citi se SPUNE, nu se pierde tacit — un germen nerecunoscut iese din
  // numaratoare si poate schimba o incadrare fara nicio eroare.
  if(faraGermen){
    setTimeout(function(){alert(_Mf('Nota: {b} rezultate aveau antibiograma dar niciun germen recunoscut in text si nu au fost importate.',{b:faraGermen}))},400);
  }
}

async function processLabCSV(){
  const rows=window._labRows;if(!rows||rows.length===0){alert(_M('Niciun fisier incarcat.'));return}
  const ci={buletin:+document.getElementById('lab-col-buletin').value,
    date:+document.getElementById('lab-col-date').value,
    section:+document.getElementById('lab-col-section').value,
    sample:+document.getElementById('lab-col-sample').value,
    germen:+document.getElementById('lab-col-germen').value,
    atb:+document.getElementById('lab-col-atb').value,
    result:+document.getElementById('lab-col-result').value};
  // Garda pe coloanele obligatorii — acelasi model ca la importul de consum ATB, care blocheaza
  // importul cu mesaj explicit cand ATC sau Cantitatea raman nemapate.
  const oblig=[[(CFG.lang==='en'?'Bulletin no.':'Nr. Buletin'),ci.buletin],[(CFG.lang==='en'?'Date':'Data'),ci.date],[(CFG.lang==='en'?'Ward':'Sectie'),ci.section],
    [(CFG.lang==='en'?'Organism':'Germen'),ci.germen],['Antibiotic',ci.atb],[(CFG.lang==='en'?'Result S/I/R':'Rezultat S/I/R'),ci.result]].filter(x=>!(x[1]>=0));
  if(oblig.length){alert(_Mf('Alege coloana pentru: {c}.\n\nImportul nu poate continua fara ele.',{c:oblig.map(x=>x[0]).join(', ')}));return}

  // ═══ VERIFICARE DE PLAUZIBILITATE, INAINTE DE A SCRIE CEVA ═══
  // Garda de mai sus verifica doar ca s-a ALES o coloana, nu si ca e coloana potrivita. O colega
  // a mapat „Germen" pe o coloana de numerotare si a importat 573 de izolate cu 573 de „germeni"
  // diferiti, numiti 1, 2, 3... Nimic nu a semnalat nimic: importul a raportat succes, iar
  // antibiograma a iesit goala, cu sensibilitate medie 0%.
  // Verificarile de mai jos se uita la CONTINUTUL coloanelor alese. Doua opresc importul (o specie
  // nu e niciodata un numar, iar o coloana de rezultat fara niciun S/I/R nu e o coloana de
  // rezultat), a treia doar intreaba, pentru ca exista si cazuri legitime.
  const val=function(c){return rows.map(function(r){return String(r[c]||'').trim()}).filter(Boolean)};
  const gVals=val(ci.germen),rVals=val(ci.result);
  const numeric=gVals.filter(function(x){return /^\d+([.,]\d+)?$/.test(x)}).length;
  if(gVals.length&&numeric/gVals.length>0.5){
    alert(_Mf('Coloana aleasa pentru GERMEN contine numere ({n} din {t} valori), nu denumiri de germeni.\n\nProbabil ai ales coloana gresita — verifica si alege coloana cu numele microorganismului.\n\nImportul a fost oprit; nu s-a scris nimic.',
      {n:numeric,t:gVals.length}));
    return;
  }
  const sirOk=rVals.filter(function(x){return (typeof micSIR==='function'?micSIR(x):null)}).length;
  if(rVals.length&&sirOk===0){
    alert(_Mf('Coloana aleasa pentru REZULTAT nu contine niciun rezultat care sa poata fi citit ca S, I sau R (am verificat {t} valori; prima este „{p}").\n\nImportul a fost oprit; nu s-a scris nimic.',
      {t:rVals.length,p:rVals[0]}));
    return;
  }
  // 1.0 G2-a (K1): ordinea luna/zi a coloanei de data opreste importul, inainte de orice intrebare
  if(_labDateOrderStop(rows.map(function(r){return (r||[])[ci.date]})))return;
  // Intr-un spital real, cateva zeci de specii acopera aproape tot. Cate un germen distinct pe
  // fiecare rand inseamna aproape sigur coloana gresita — dar poate fi si un fisier mic, deci se
  // intreaba, nu se blocheaza.
  const distincte=new Set(gVals.map(function(x){return x.toLowerCase()})).size;
  if(gVals.length>=20&&distincte/gVals.length>0.6){
    if(!confirm(_Mf('Atentie: coloana GERMEN are {d} valori diferite in {t} randuri — aproape una pe rand.\n\nIntr-un laborator real, cateva zeci de specii acopera aproape tot, deci s-ar putea sa fie coloana gresita.\n\nContinui importul?',
      {d:distincte,t:gVals.length})))return;
  }

  const batch=document.getElementById('f-lab-batch')?.value||A.year;

  // Group rows by nr_buletin + germen → one record per isolate
  let _dBadN=0,_dBadEx='';   // 1.0 G2-a: izolatele cu data din fisier necitita
  const isoMap={};// key: "buletin|germen" → {fields, susceptibility:[]}
  rows.forEach(r=>{
    const bul=(r[ci.buletin]||'').trim();
    const germ=(r[ci.germen]||'').trim();
    if(!bul||!germ)return;
    const key=bul+'|'+germ;
    if(!isoMap[key]){
      // Match section to configured sections
      const secName=(r[ci.section]||'').trim();
      const secMatch=(CFG.sections||[]).find(s=>s.name.toLowerCase()===secName.toLowerCase())||
        (CFG.sections||[]).find(s=>secName.toLowerCase().includes(s.name.toLowerCase().substring(0,4)));
      // Match germen to GERMENI_LIST
      // v13.96 (G-62) - aceeasi potrivire ca pe celelalte cai (_labMatchGerm): cod exact → nume normalizat →
      // gen+specie; egalitatea stricta dadea „Klebsiella pneumoniae" si „… complex" pe doua randuri.
      const germMatch=(typeof _labMatchGerm==='function')?_labMatchGerm(germ):_germFind(function(g){return (g.n||'').toLowerCase()===germ.toLowerCase()||(g.c||'').toLowerCase()===germ.toLowerCase()});

      var dC=_labDataOk(r[ci.date]);if(!dC&&String(r[ci.date]==null?'':r[ci.date]).trim()){_dBadN++;if(!_dBadEx)_dBadEx=String(r[ci.date]).trim()}   // 1.0 G2-a
      isoMap[key]={
        year:yearOfDate(dC,A.year),
        nr_buletin:bul,
        date:dC,
        section:secMatch?secMatch.id:secName,
        sample_type:_labNormSample((r[ci.sample]||'').trim().toLowerCase()||'necunoscut'),
        organism:germMatch?germMatch.n:germ,
        organism_code:germMatch?germMatch.c:'',
        susceptibility:[],
        source:'lab',
        iaam_case_id:null,
        _import_batch:batch
      };
    }
    // Add susceptibility entry
    const atbName=(r[ci.atb]||'').trim();
    // Interpretare TOLERANTA: laboratoarele scriu „Sensibil", „Rezistent", „Sens", „Rez",
    // „Sensibil expunere crescuta" — nu doar S/I/R. Varianta veche cerea exact o litera si
    // ARUNCA TACIT tot restul: dintr-un fisier cu „Sensibil" pe fiecare rand se importa izolatul
    // fara nicio antibiograma, si nimeni nu afla de ce matricea e goala.
    const brut=(r[ci.result]||'').trim();
    const result=(typeof micSIR==='function')?micSIR(brut):brut.toUpperCase();
    if(atbName&&(result==='S'||result==='I'||result==='R')){
      // Try matching ATB to ATB_LIST
      let atbCode='';
      if(typeof ATB_LIST!=='undefined'){
        (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(grp=>{grp.items.forEach(a=>{
          if(a.n.toLowerCase()===atbName.toLowerCase()||a.a===atcCanon(atbName)||_abgEnSame(a,atbName))atbCode=a.a;
        })});
      }
      if(!atbCode)atbCode=_labAtcSyn(atbName);   // 0.21 (R3) rezerva: sinonimul exact din ATB_SINONIME
      // Avoid duplicate ATB entries per isolate
      const existing=isoMap[key].susceptibility.find(s=>s.atb_name.toLowerCase()===atbName.toLowerCase());
      if(!existing){
        isoMap[key].susceptibility.push({atb_code:atbCode,atb_name:atbName,result:result});
      }
    }
  });

  const isolates=Object.values(isoMap);
  if(isolates.length===0){alert(_M('Nu s-au putut grupa izolate din CSV.'));return}

  // Deduplication: check existing lab_isolates
  const existing=await ga('lab_isolates');
  // v13.62 - cheia include ANUL. Laboratoarele renumeroteaza buletinele de la 1 in fiecare
  // ianuarie, deci fara an al doilea an de importuri era respins integral ca duplicat:
  // „0 izolate importate • 380 duplicate (skip)", fara nicio cale de a trece peste.
  const existingBulSet=new Set(existing.map(r=>r.year+'|'+r.nr_buletin+'|'+r.organism));

  // Match with IAAM bulletins
  const iaamCases=await ga('iaam');
  const iaamBulMap={};// nr_buletin → iaam case id
  iaamCases.forEach(c=>{
    (c.bulletins||[]).forEach(b=>{if(b.nr)iaamBulMap[b.nr.trim()]=c.id});
    // Also check bulletin_nr (legacy field)
    if(c.bulletin_nr){c.bulletin_nr.split(',').forEach(n=>{const t=n.trim();if(t)iaamBulMap[t]=c.id})}
  });

  let imported=0,skipped=0,matchedIAAM=0;
  for(const iso of isolates){
    const dedupKey=iso.year+'|'+iso.nr_buletin+'|'+iso.organism;
    if(existingBulSet.has(dedupKey)){skipped++;continue}
    // Check IAAM match
    if(iaamBulMap[iso.nr_buletin]){
      iso.source='iaam';
      iso.iaam_case_id=iaamBulMap[iso.nr_buletin];
      matchedIAAM++;
    }
    await pt('lab_isolates',iso);
    imported++;
  }

  closeM();render();
  await _labImportDone(imported,matchedIAAM,skipped,[...new Set(isolates.map(function(i){return i.year}))],_labDateUnreadNote({n:_dBadN,ex:_dBadEx},CFG.lang==='en'));   // 1.0 G2-a: datele necitite
}

// ═══ CE SE INTAMPLA DUPA UN IMPORT REUSIT ═══
// Inainte era un `alert()` cu trei cifre: cate importate, cate legate de IAAM, cate duplicate.
// Corect, dar mut in privinta lucrului care conteaza: daca a intrat un XDR sau o C. auris, acela se
// raporteaza la DSP in aceeasi zi. Pana acum aflai doar daca te intamplai sa deschizi pagina de
// alerte. Acum se spune in secunda in care intra datele, cu buton direct catre ele.
// `alert()` nu poate avea buton, deci e modal — acelasi tipar ca restul dialogurilor.
// `ani` = anul (sau lista de ani) pe care au intrat izolatele. De cand anul se ia din DATA fiecarui
// izolat, un fisier poate produce inregistrari pe mai multi ani — de exemplu un registru care
// acopera decembrie–ianuarie. Daca nu se spune, userul importa si nu vede nimic pe pagina, pentru
// ca bara de sus e pe alt an.
async function _labImportDone(imported,matchedIAAM,skipped,ani,extraHtml){
  const isEN=CFG.lang==='en';
  const lista=(Array.isArray(ani)?ani:[ani]).filter(function(x){return x}).sort();
  let k=null;
  if(imported&&typeof xdrRun==='function'){
    // Daca motorul crapa dintr-un motiv oarecare, importul TOT trebuie confirmat — de aceea e in
    // try/catch si nu blocheaza raportul de import.
    try{
      k={raportabile:0,pdr:0,xdr:0,cauris:0,posibil:0,mdr:0,clasificate:0};
      for(const y of lista){
        const kk=(await xdrRun(y,0)).kpi;
        Object.keys(k).forEach(function(p){k[p]+=kk[p]||0});
      }
    }catch(e){console.log('XDR dupa import:',e);k=null}
  }
  const year=lista[0]||A.year;
  const altAn=lista.filter(function(y){return y!==A.year});
  // Pluralul romanesc: „1 izolate" e gresit, la fel „cele 1 izolate clasificabile". Aceeasi
  // atentie ca la v13.82 („1 tulpina", nu „1 tulpini").
  var pl=function(n,sg,plr){return n===1?sg:plr};
  var b='<div class="ib suc"><span><strong>'+(isEN?'Import finished.':'Import finalizat.')+'</strong><br>'+
    '&#8226; <strong>'+imported+'</strong> '+(isEN?pl(imported,'isolate imported','isolates imported'):pl(imported,'izolat importat','izolate importate'))+'<br>'+
    '&#8226; <strong>'+matchedIAAM+'</strong> '+(isEN?pl(matchedIAAM,'linked to a HAI record','linked to HAI records'):pl(matchedIAAM,'legat de un caz IAAM','legate de cazuri IAAM'))+'<br>'+
    '&#8226; <strong>'+skipped+'</strong> '+(isEN?pl(skipped,'duplicate, skipped','duplicates, skipped'):pl(skipped,'duplicat (sarit)','duplicate (sarite)'))+'</span></div>';
  if(extraHtml)b+=extraHtml;   // 0.21 - detalii proprii caii de import (registrul LIS: data si sectiile)

  // Anul in care au intrat efectiv, cand difera de cel din bara de sus. Fara randul asta, userul
  // importa cu succes si pagina ii ramane goala, fara nicio explicatie.
  if(imported&&altAn.length){
    b+='<div class="ib wrn"><span><strong>'+
      (isEN?'The isolates were recorded under '+(lista.length>1?'the years ':'the year ')+lista.join(', ')+'.'
           :'Izolatele au intrat pe '+(lista.length>1?'anii ':'anul ')+lista.join(', ')+'.')+
      '</strong> '+(isEN?'The year comes from each isolate’s own date, not from the year selector. Switch the year at the top to see them.'
                        :'Anul se ia din data fiecarui izolat, nu din selectorul de an. Comuta anul din bara de sus ca sa le vezi.')+
      '</span></div>';
  }

  if(k&&k.raportabile>0){
    b+='<div class="ib wrn"><span><strong>'+k.raportabile+' '+
      (isEN?pl(k.raportabile,'case to report to the public health authority','cases to report to the public health authority')
           :pl(k.raportabile,'caz de raportat la '+esc(phDir('n')),'cazuri de raportat la '+esc(phDir('n'))))+'</strong> — '+
      [k.xdr?(k.xdr+' XDR'):'',k.pdr?(k.pdr+(isEN?' suspected PDR':' suspiciune PDR')):'',
       k.cauris?(k.cauris+' C. auris'):''].filter(Boolean).join(', ')+'. '+
      (isEN?'XDR, suspected PDR and C. auris are reported on a single case, HAI or not.'
           :'XDR, suspiciunea de PDR si C. auris se raporteaza la un singur caz, IAAM sau non-IAAM.')+
      '</span></div>';
  }
  if(k&&k.posibil>0){
    b+='<div class="ib inf"><span><strong>'+k.posibil+' '+
      (isEN?pl(k.posibil,'isolate with an XDR-compatible profile that cannot be confirmed','isolates with an XDR-compatible profile that cannot be confirmed')
           :pl(k.posibil,'izolat cu profil compatibil XDR, neconfirmabil','izolate cu profil compatibil XDR, neconfirmabile'))+
      '</strong> — '+(isEN?'the antibiogram is incomplete. These go to the laboratory, not to '+esc(cpv('authorities.publicHealthDir'))+'.'
                          :'antibiograma e incompleta. Acestea se trimit la laborator, nu la '+esc(phDir('n'))+'.')+'</span></div>';
  }
  if(k&&!k.raportabile&&!k.posibil&&k.clasificate){
    b+='<div class="ib inf"><span>'+(isEN
      ?'No XDR, suspected PDR or C. auris '+(k.clasificate===1?'in the single classifiable isolate of ':'among the '+k.clasificate+' classifiable isolates of ')+year+'.'
      :'Niciun XDR, nicio suspiciune de PDR si niciun caz de C. auris '+(k.clasificate===1?'la singurul izolat clasificabil din ':'intre cele '+k.clasificate+' izolate clasificabile din ')+year+'.')+'</span></div>';
  }

  var vezi=(k&&(k.raportabile>0||k.posibil>0))
    ?'<button class="btn bp" onclick="closeM();nav(\'xdr\')">'+(isEN?'See the alerts':'Vezi alertele')+'</button>':'';
  openM(isEN?'Laboratory import':'Import date laborator',b,
    '<button class="btn bo" onclick="closeM()">'+(isEN?'Close':'Inchide')+'</button>'+vezi);
}

// ── Process registru lab format → lab_isolates ──
// 0.21 (R3) - O SINGURA regula pentru sectia citita din fisier, aceeasi la importul automat si la registrul LIS: numele egal
// (fara majuscule) cu o sectie din configurare da id-ul ei; altfel ramane TEXTUL din fisier — niciodata un id orfan sau
// inventat. Pagina il arata asa cum a venit, iar sectia se poate corecta pe izolat.
function _labSecId(nume){
  var n=String(nume||'').trim();if(!n)return '';
  var g=(CFG.sections||[]).find(function(s){return String(s.name||'').toLowerCase()===n.toLowerCase()});
  return g?g.id:n;
}
// Data citita din fisier, doar daca e o data reala (AAAA-LL-ZZ); parseLabDate intoarce textul brut cand nu o poate citi.
function _labDataOk(v){var d=parseLabDate(String(v==null?'':v));return /^\d{4}-\d{2}-\d{2}$/.test(d)?d:''}
// 0.21 (R3) - validare pe CONTINUT a coloanei alese pentru Data (regula din CLAUDE.md: nu e destul ca s-a ales o coloana).
// Intoarce cate valori nevide are coloana si cate dintre ele sunt date; o coloana cu valori, dar fara nicio data, opreste importul.
function _labColDate(rows,c){
  var n=0,ok=0;if(!(c>=0))return {n:0,ok:0};
  (rows||[]).forEach(function(r){var v=String((r||[])[c]==null?'':(r||[])[c]).trim();if(!v)return;n++;if(_labDataOk(v))ok++});
  return {n:n,ok:ok};
}
// 1.0 G2-a (K1) - ordinea luna/zi intr-o coloana de data scrisa ca TEXT (CSV, HTML, celule text, rezultatul narativ): o valoare a/b/an cu
// b > 12 si a <= 12 nu poate fi zi/luna, deci fisierul e scris luna/zi, iar la celelalte randuri (zilele pana la 12) ziua si luna s-ar
// inversa tacit. Intoarce {n: cate valori arata ordinea luna/zi, t: cate valori nevide, ex: prima, dm: cate valori dovedesc ordinea zi/luna
// (a > 12, b <= 12), exd: prima dintre ele}. Cu n > 0 si dm > 0 coloana are ordinile amestecate (de obicei o greseala de scriere intr-o coloana
// zi/luna): oprirea ramane, mesajul o spune altfel. O valoare cu a > 12 si b > 12 e doar imposibila (se numara la datele necitite).
// Celulele .xlsx de tip data nu ajung aici in forma a/b/an (xlsxIsoDates le scrie AAAA-LL-ZZ).
function labDateMonthFirst(values){
  var n=0,t=0,ex='',dm=0,exd='';
  (values||[]).forEach(function(v){
    var s=String(v==null?'':v).trim();if(!s)return;t++;
    var m=s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2}|\d{4})(?:[ T,].*)?$/);
    if(m&&+m[2]>12&&+m[1]>=1&&+m[1]<=12){n++;if(!ex)ex=s}
    if(m&&+m[1]>12&&+m[1]<=31&&+m[2]>=1&&+m[2]<=12){dm++;if(!exd)exd=s}
  });
  return {n:n,t:t,ex:ex,dm:dm,exd:exd};
}
// Opreste importul (mesaj, nimic scris) cand coloana de data e luna/zi; intoarce true daca l-a oprit.
function _labDateOrderStop(values){
  var o=labDateMonthFirst(values);if(!o.n)return false;
  // Fable (lectura timpurie G2-a): cu valori care dovedesc zi/luna, nu se afirma „ordinea luna/zi”, ci ca ordinile sunt amestecate
  if(o.dm){alert(_Mf('Coloana de data are ordinile amestecate: „{ex}” poate fi doar luna/zi ({n} din {t} valori), iar „{exd}” doar zi/luna ({dm} din {t} valori). Nu se poate sti cum sunt scrise celelalte date.\n\nCorecteaza valorile gresite in fisier (sau scrie data ca zz.ll.aaaa sau aaaa-ll-zz) si importa din nou.\n\nImportul a fost oprit; nu s-a scris nimic.',{ex:o.ex,n:o.n,t:o.t,exd:o.exd,dm:o.dm}));return true}
  alert(_Mf('Coloana de data are datele in ordinea luna/zi (de exemplu „{ex}”: {n} din {t} valori au al doilea numar peste 12, care nu poate fi luna). Citite zi/luna, la celelalte date ziua si luna s-ar inversa fara niciun semn.\n\nSalveaza fisierul cu data in forma zz.ll.aaaa sau aaaa-ll-zz si importa din nou.\n\nImportul a fost oprit; nu s-a scris nimic.',{ex:o.ex,n:o.n,t:o.t}));
  return true;
}
// Datele din fisier care nu s-au putut citi (imposibile sau fara forma de data): {n, ex}. Izolatele lor se salveaza fara data.
function labDateUnread(values){
  var n=0,ex='';
  (values||[]).forEach(function(v){var s=String(v==null?'':v).trim();if(s&&!_labDataOk(s)){n++;if(!ex)ex=s}});
  return {n:n,ex:ex};
}
// Randul din mesajul de la sfarsitul importului; '' cand toate datele s-au citit.
function _labDateUnreadNote(u,isEN){
  if(!u||!u.n)return '';
  return '<div class="ib wrn"><span>'+(isEN
    ?'<strong>'+u.n+'</strong> '+(u.n===1?'isolate':'isolates')+' without a readable date (for example “'+esc(u.ex)+'”: an impossible date or not a date): saved without a date.'
    :'<strong>'+u.n+'</strong> '+(u.n===1?'izolat':'izolate')+' fara data citita (de exemplu „'+esc(u.ex)+'”: data imposibila sau care nu e o data): '+(u.n===1?'salvat':'salvate')+' fara data.')+'</span></div>';
}
// 0.21 (R3; din CPIAAM 14.6) - izolatele din cererile pozitive ale registrului LIS, cu data, sectia si proba din coloanele
// alese. Functie pura (fara DOM), ca sa se poata testa; processLabRegistru o cheama si apoi deduplica si salveaza.
function _labRegistruIsolates(parsed,o){
  var out=[];
  (parsed||[]).forEach(function(p){
    if(p.negative)return;
    var dR=_labDataOk(p.data||'');
    p.organisms.forEach(function(org){
      var germMatch=_labMatchGerm(org.name);
      out.push({
        year:dR?yearOfDate(dR,o.year):o.year,nr_buletin:p.cod,date:dR,
        section:_labSecId(p.sec),sample_type:_labNormSample((p.proba||'').trim().toLowerCase()||o.sampleType),
        organism:germMatch?germMatch.n:org.name,
        organism_code:germMatch?germMatch.c:'',
        susceptibility:org.susceptibility,
        source:'lab',iaam_case_id:null,
        _import_batch:o.batch
      });
    });
  });
  return out;
}
async function processLabRegistru(){
  const parsed=window._labParsed;if(!parsed||parsed.length===0){alert(_M('Niciun fisier incarcat.'));return}
  // 1.0 G2-a (K1) - ordinea luna/zi, aici si nu in dispecer: registrul HTML din LIS (_labFormat 'registru', fixat la previzualizare) vine
  // direct aici, fara dispecer (gasit de Fable la lectura timpurie: „03/04/2026” intra 3 aprilie, tacit). Datele tuturor cererilor, si negative.
  if(_labDateOrderStop(parsed.map(function(p){return p.data||''})))return;
  const batch=document.getElementById('f-lab-batch')?.value||A.year;
  const sampleType=(document.getElementById('lab-sample-type')?.value||'necunoscut').trim().toLowerCase();
  const year=window._labYear||A.year;

  // Build isolates from parsed data
  // v14.6 - data si sectia veneau MEREU goale in forma „registru”, desi dialogul le cere: izolatele lipseau din
  // rapoartele trimestriale si din distributia pe sectii. Acum se iau din coloanele alese, cand exista.
  const isolates=_labRegistruIsolates(parsed,{year:year,sampleType:sampleType,batch:batch});
  if(isolates.length===0){alert(_M('Nu s-au gasit izolate pozitive.'));return}

  // Deduplication
  const existing=await ga('lab_isolates');
  const existingSet=new Set(existing.map(r=>r.year+'|'+r.nr_buletin+'|'+r.organism));

  // Match IAAM
  const iaamCases=await ga('iaam');
  const iaamBulMap={};
  iaamCases.forEach(c=>{
    (c.bulletins||[]).forEach(b=>{if(b.nr)iaamBulMap[b.nr.trim()]=c.id});
    if(c.bulletin_nr){c.bulletin_nr.split(',').forEach(n=>{const t=n.trim();if(t)iaamBulMap[t]=c.id})}
  });

  let imported=0,skipped=0,matchedIAAM=0;
  for(const iso of isolates){
    const dedupKey=iso.year+'|'+iso.nr_buletin+'|'+iso.organism;
    if(existingSet.has(dedupKey)){skipped++;continue}
    if(iaamBulMap[iso.nr_buletin]){iso.source='iaam';iso.iaam_case_id=iaamBulMap[iso.nr_buletin];matchedIAAM++}
    await pt('lab_isolates',iso);
    imported++;
  }

  closeM();render();
  // 0.21 (R3) - cate izolate au primit data si cate sectii din fisier nu s-au potrivit cu configurarea (raman ca text)
  var _cuData=isolates.filter(function(i){return i.date}).length,_secText=[...new Set(isolates.filter(function(i){return i.section&&!(CFG.sections||[]).some(function(s){return s.id===i.section})}).map(function(i){return i.section}))];
  var _isEN=CFG.lang==='en';
  var _extra='<div class="ib inf"><span>'+(_isEN?'Date from the file: <strong>'+_cuData+'</strong> of '+isolates.length+' isolates.':'Data din fisier: <strong>'+_cuData+'</strong> din '+isolates.length+' izolate.')+
    (_secText.length?(_isEN?' Wards not found in Settings, kept as text: ':' Sectii negasite in Configurare, pastrate ca text: ')+esc(_secText.join(', '))+'.':'')+'</span></div>'+
    _labDateUnreadNote(labDateUnread(isolates.length?parsed.filter(function(p){return !p.negative}).reduce(function(a,p){return a.concat(p.organisms.map(function(){return p.data||''}))},[]):[]),_isEN);   // 1.0 G2-a
  await _labImportDone(imported,matchedIAAM,skipped,[...new Set(isolates.map(function(i){return i.year}))],_extra);
}

function parseLabDate(val){
  if(!val)return '';
  val=String(val).trim();
  // 1.0 G2-a (K1) - o data imposibila (luna 13-31, 30.02, 29.02 intr-un an nebisect) intoarce '': nu se salveaza si se numara in mesaj.
  // Pana la 1.0 „2026-25-12” trecea neschimbat, iar „12/31/2026” iesea „2026-31-12” (luna 31), salvate ca date. Aceeasi regula ca
  // parseDate (helpers.js, _dateYMD). Un text care nu are forma unei date ramane intors brut (cititorii il opresc prin _labDataOk).
  // Serialul Excel („45000”, cand ajunge ca text) NU se citeste: iese brut, deci fara data (test in test_pure).
  // Try ISO format first
  var mI=val.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(mI)return _dateYMD(+mI[1],+mI[2],+mI[3])?val.substring(0,10):'';
  // 1.0 G2-a - an-luna-zi cu „/” sau „.” („2026/12/25”, „2026.12.25”), si cu ora dupa: ordinea e fara echivoc (an/zi/luna nu se foloseste)
  var mY=val.match(/^(\d{4})[\/.](\d{1,2})[\/.](\d{1,2})(?:[ T].*)?$/);
  if(mY)return _dateYMD(+mY[1],+mY[2],+mY[3])?mY[1]+'-'+mY[2].padStart(2,'0')+'-'+mY[3].padStart(2,'0'):'';
  // Try dd.mm.yyyy or dd/mm/yyyy or dd-mm-yyyy. v13.96 (G-62) - si cu ora dupa („03.08.2026 10:15",
  // cum exporta LIS-ul „Data cererii") si cu anul din doua cifre („8.3.26"); inainte sirul brut ajungea in `date` si izolatul
  // cadea in alt trimestru. (Pana la 1.0 comentariul spunea ca „8.3.26” e formatul Excel implicit afisat de SheetJS: era „3/8/26”,
  // luna/zi, citit gresit; de la 1.0 G2-a celulele de tip data ies AAAA-LL-ZZ, vezi dateNF la citirea .xlsx.)
  const m=val.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2}|\d{4})(?:[ T,].*)?$/);
  if(m){const yy=m[3].length===2?('20'+m[3]):m[3];return _dateYMD(+yy,+m[2],+m[1])?yy+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''}
  return val;
}

// ── WHONET CSV Export ──
async function genAntibiogramaWHONET(){
  const secFilter=document.getElementById('abg-sec-filter')?.value||'';
  const labData=await ga('lab_isolates');
  const useLab=labData.length>0;

  // Collect ATB codes and build rows
  const atbSet=new Set();
  const records=[];

  if(useLab){
    let data=labData.filter(r=>r.year===A.year);
    if(secFilter)data=data.filter(r=>r.section===secFilter);
    data.forEach(r=>{
      if(!r.susceptibility||r.susceptibility.length===0)return;
      r.susceptibility.forEach(s=>{if(s.atb_code)atbSet.add(atcCanon(s.atb_code,s.atb_name))});
      records.push({id:r.nr_buletin||'',date:r.date||'',organism:r.organism_code||r.organism,specType:r.sample_type||'',ward:rSec(r.section),susceptibility:r.susceptibility});
    });
  } else {
    const cases=await ga('iaam');
    const filtered=cases.filter(r=>r.year===A.year&&(!secFilter||r.section===secFilter));
    filtered.forEach(r=>{
      (r.germeni||[]).forEach(g=>{
        if(!g.susceptibility||g.susceptibility.length===0)return;
        g.susceptibility.forEach(s=>{if(s.atb_code)atbSet.add(atcCanon(s.atb_code,s.atb_name))});
        records.push({id:'P'+r.id,date:r.date_confirmed||r.date_admission||'',organism:g.code||g.name,specType:r.localization||'',ward:rSec(r.section),susceptibility:g.susceptibility});
      });
    });
  }

  const atbCodes=[];
  (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(grp=>{grp.items.forEach(atb=>{if(atbSet.has(atb.a))atbCodes.push(atb.a)})});
  if(atbCodes.length===0){alert(_M('Nu exista date de antibiograma.'));return}

  const header=['PATIENT_ID','SPEC_DATE','ORGANISM','SPEC_TYPE','WARD',...atbCodes];
  const rows=[header.join(',')];
  records.forEach(rec=>{
    const susMap={};rec.susceptibility.forEach(s=>{if(s.atb_code)susMap[atcCanon(s.atb_code,s.atb_name)]=s.result});
    const row=[rec.id,rec.date,rec.organism,rec.specType,rec.ward];
    atbCodes.forEach(ac=>{row.push(susMap[ac]||'')});
    rows.push(row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(','));
  });
  const csv=rows.join('\n');
  const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'});
  saveAs(blob,(CFG.lang==='en'?'WHONET_Antibiogram_':'WHONET_Antibiograma_')+A.year+'.csv');
}

