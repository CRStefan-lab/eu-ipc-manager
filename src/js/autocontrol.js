// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Autocontrol Microbiologic
// ═════════════════════════════════════════════════════════════

// AUTOCONTROL MODULE — Restructured: 3 tabs (Prezentare | Planificare | Probe)
// ═══════════════════════════════════════════════════════════════
var _autoQ='all'; // period: 'all','1','2','3','4','year'
var _autoType='micro'; // type tab: 'micro','atp','uv'
var _autoTab='prezentare'; // main tab: 'prezentare','planificare','probe'
var _autoSort={col:'date',dir:'desc'}; // probe table sort
var _autoPage=0; // probe table pagination
var _autoProbeFilters={reg:'',sec:'',type:'',result:'',dsp:'',dateFrom:'',dateTo:'',rec:false}; // probe filters (v14.17 + reg; 0.38 P2 + rec, doar editia EU)
// v14.17 - nr. de inregistrare comparat fara spatii si fara diferenta de majuscule („1234 / 2026” = „1234/2026”)
function _regNorm(s){return String(s||'').toLowerCase().replace(/\s+/g,'')}
// 0.37 (B) - editia EU: grupa de structuri a graficului pe tip de proba ('all' | 'spital' | 'ambul' | 'spzi', secGroupOf)
var _autoChartGrp='all';
var _acHomeSec='';   // 1.2 (A4b) - filtrul de sectie al matricei de pe Prezentare ('' = toate)
function setAcHomeSec(v){_acHomeSec=v||'';render()}
// 1.2 (A4c, cererea userului din 14.12.2026) - ordonarea matricei de pe Prezentare dupa orice coloana, crescator / descrescator (tiparul
// bioSortSumar): 'sec' = numele sectiei; o familie = numarul de neconforme, apoi numarul de teste. Netestatele raman la sfarsit in ambele sensuri.
var _acHomeSort={k:'sec',dir:'asc'};
function setAcHomeSort(k){if(_acHomeSort.k===k)_acHomeSort.dir=_acHomeSort.dir==='asc'?'desc':'asc';else _acHomeSort={k:k,dir:'asc'};render()}
function _acHomeSorted(secs,fams){
  const S=_acHomeSort,d=S.dir==='desc'?-1:1,f=S.k==='sec'?null:fams.find(function(x){return x.k===S.k}),byName=function(a,b){return sn(a).localeCompare(sn(b))};
  return secs.slice().sort(function(a,b){
    if(!f)return d*byName(a,b);
    const ca=_acSecCount(f,a.id),cb=_acSecCount(f,b.id);
    if(!ca||!cb)return ca?-1:cb?1:byName(a,b);
    return d*((ca.nc-cb.nc)||(ca.n-cb.n))||byName(a,b);
  });
}
// 0.38 (P6): in editia EU = structurile paginii (D3); un filtru de sectie din afara structurilor alese se scoate
function setAutoChartGrp(g){_autoChartGrp=g;
  _autoPage=0;var ids=new Set(_acGrpSecs(CFG.sections).map(function(s){return s.id}));
  [_autoProbeFilters,_atpFilters,_uvFilters].forEach(function(f){if(f&&f.sec&&!ids.has(f.sec))f.sec=''});
  render()}
function _autoChartSecs(sections){return _autoChartGrp==='all'?sections:sections.filter(function(s){return secGroupOf(s)===_autoChartGrp})}
var AC_PAGE_SIZE=50;
// 0.38 (P2) - probele microbiologice pe scheletul comun al modulelor (DESIGN_0.38.md §1.2, ordinea D4): carduri-buton, perioada si
// filtrele cu etichete, graficul, matricea, tabelul paginat sus si jos. 0.41 (P1): pagina 14.24 a fostei editii RO (filele Prezentare /
// Probe, fereastra celulei, cardurile vechi) a iesit; calculele sunt aceleasi (_acRecurringKeys, _acUntested, _acSecMatch, _acCell, _acFilterSort).
var _acCovOpen=false;   // cardul „Acoperire sectii”: panoul cu sectiile netestate
// Probe 2026-12-13 (P2, cererea userului): fiecare modul are doua vederi, „Situatia” (cifrele, graficul, matricea) si „Lista” (filtrele si
// tabelul), ca lista sa nu mai stea sub statistici. 'sit' | 'lst'; la schimbarea modulului si la intrarea din meniu vederea revine la Situatia.
// Handlerul are „Tab” in nume: capture.js apasa vederile (al doilea nivel, dupa fila modulului).
var _acView='sit';
function _acViewTab(v){_acView=v==='lst'?'lst':'sit';_autoPage=0;render()}
// ═══ Probe 2026-12-13 (P3): „POVESTEA” MODULULUI (forma C2, aleasa de user la 14.12.2026) ═══
// In locul cardurilor, in Situatia: in stanga titlul cu constatarea si cel mult patru fraze, mereu in aceeasi ordine — (1) cate s-au facut si
// cate au iesit conforme, fata de aceeasi perioada din anul trecut; (2) unde au fost neconformitatile; (3) ce se repeta; (4) acoperirea —; in
// dreapta patru cifre mari, care deschid Lista filtrata. Limita (cererea userului, 14.12): o insiruire numeste cel mult doua nume, apoi „si inca
// N”, ca link spre lista filtrata; o fraza fara continut nu se scrie. Cuvintele colorate dupa rol (verde: conform, toate testate; rosu: neconform,
// se repeta; chihlimbar: unde au fost neconformitatile, ce nu s-a testat; albastru: linkurile); un zero nu e niciodata rosu. Cifrele sunt ale
// modulelor (acFamCount / atpStats, _acRecurringKeys / _atpRecKeys / _uvRecKeys, acoperirea), comparatia e aceeasi numaratoare pe anul trecut,
// pe aceleasi luni: lunile perioadei pana la ultima luna cu date (decembrie fara date nu se compara cu decembrie 2025).
const _AC_ST={
  micro:{subj:['Conformitatea probelor','Sample compliance'],u:['probe','proba','samples','sample'],o:['o proba','one sample'],nici:['nicio proba','no sample'],
    made:['recoltat','taken'],ok:['conforme','conforma','compliant'],bad:['neconforme','neconforma','non-compliant'],
    col:['tipuri de proba','tip de proba','sample types','sample type'],rec:['aceeasi sectie si acelasi tip de proba','same ward and sample type'],
    recS:['aceeasi sectie si tip','same ward and type'],pctW:['conformitate','compliance']},
  atp:{subj:['Conformitatea ATP (citirea initiala)','ATP compliance (initial reading)'],u:['teste','test','tests','test'],o:['un test','one test'],nici:['niciun test','no test'],
    made:['facut','done'],ok:['conforme','conform','compliant'],bad:['neconforme','neconform','non-compliant'],
    col:['suprafete','suprafata','surfaces','surface'],rec:['aceeasi sectie si aceeasi suprafata','same ward and surface'],
    recS:['aceeasi sectie si suprafata','same ward and surface'],pctW:['conformitate','compliance']},
  prot:{subj:['Conformitatea la proteine (citirea initiala)','Protein residue compliance (initial reading)'],u:['teste','test','tests','test'],o:['un test','one test'],nici:['niciun test','no test'],
    made:['facut','done'],ok:['conforme','conform','compliant'],bad:['neconforme','neconform','non-compliant'],
    col:['tipuri de proba','tip de proba','sample types','sample type'],rec:['aceeasi sectie si acelasi tip de proba','same ward and sample type'],
    recS:['aceeasi sectie si tip','same ward and type'],pctW:['conformitate','compliance']},
  uv:{subj:['Rata de trecere UV','UV pass rate'],u:['verificari','verificare','checks','check'],o:['o verificare','one check'],nici:['nicio verificare','no check'],
    made:['facut','done'],ok:['trecute','trecuta','passed'],bad:['esuate','esuata','failed'],
    col:['suprafete','suprafata','surfaces','surface'],rec:['aceeasi sectie si aceeasi suprafata','same ward and surface'],
    recS:['aceeasi sectie si suprafata','same ward and surface'],pctW:['rata de trecere','pass rate']}
};
// lunile povestii: ale perioadei alese, taiate la ultima luna cu date din perioada; [m1, m2]
function _acStoryMonths(months){
  var q=_autoQ,m1=1,m2=12;
  if(q!=='all'&&q!=='year'){m1=3*(+q)-2;m2=3*(+q)}
  var mx=0;(months||[]).forEach(function(m){if(m>=m1&&m<=m2&&m>mx)mx=m});
  if(mx)m2=mx;
  return [m1,m2];
}
// neconformitatile pe o cheie (coloana sau sectie), cele mai multe primele: [[nume, n], ...]
function _acStoryTop(recs,keyFn,nameFn){
  var m={};recs.forEach(function(r){var k=keyFn(r);if(k==null||k==='')return;m[k]=(m[k]||0)+1});
  return Object.keys(m).map(function(k){return [nameFn(k),m[k]]}).sort(function(a,b){return b[1]-a[1]||String(a[0]).localeCompare(String(b[0]))});
}
// procentul afisat: intreg fara zecimale, altfel o zecimala (separatoarele limbii)
function _acStPct(x){return fnd(x,Math.round(x*10)%10?1:0)}
// o = {isEN, fam, act (functia cardurilor: _acCard / _atpCard / _uvCard), per, perP, cur:{n,conf,nc,pct,caution,rep}, prev (null fara date),
//   cols:[[nume,n]] (neconformitatile pe coloana), secs:[[nume,n]] (pe sectie), rec, cov:{sec,secT,col,colT}}
function _acStoryHTML(o){
  var E=o.isEN,L=E?1:0,W=_AC_ST[o.fam],c=o.cur,p=o.prev&&o.prev.n?o.prev:null,act=o.act;
  var a=function(k,txt){return '<a href="#" class="ac-st-a" onclick="event.preventDefault();'+act+'(\''+k+'\')">'+txt+'</a>'};
  // clasele scrise intregi (dlg_static cauta fiecare clasa in cod): cuvintele colorate si cifrele colorate
  var CW={ok:'ac-st-ok',wn:'ac-st-wn',al:'ac-st-al',b:'ac-st-b',m:'ac-st-m'};
  var sp=function(cls,txt){return '<span class="'+CW[cls]+'">'+txt+'</span>'};
  var unit=function(n){return E?n+' '+(n===1?W.u[3]:W.u[2]):roNum(n,W.u[0],W.u[1])};
  var okW=function(n){return E?n+' '+W.ok[2]:n+' '+(n===1?W.ok[1]:W.ok[0])};
  var badW=function(n){return E?n+' '+W.bad[2]:n+' '+(n===1?W.bad[1]:W.bad[0])};
  // starea procentului: pragurile cardurilor de pana acum (>= 80 ok, >= 60 avertisment, altfel alarma), prin kcState (fara numitor sau la 0 % nicio
  // culoare: „un zero nu e niciodata rosu”); 'b' = neutru
  var stCls=function(x){var k=kcState(x>=80?'ok':x>=60?'av':'al',x,c.n);return k===' k-ok'?'ok':k===' k-av'?'wn':k===' k-al'?'al':'b'};
  var d=p&&c.n?Math.round((c.pct-p.pct)*10)/10:null;
  var h='<div class="ac-st" data-cf="ac-'+o.fam+'"><div class="ac-st-txt">';   // ac-st-txt: coloana textului (min-width 0, ca grila sa nu se latesca)
  // titlul: constatarea
  if(!c.n)h+='<h3>'+(E?W.subj[1]+' in '+o.per+': '+W.nici[1]+' recorded':W.subj[0]+' in '+o.per+': '+W.nici[0]+' inregistrat'+(W.nici[0].indexOf('nicio ')===0?'a':''))+'</h3>';
  else h+='<h3>'+W.subj[L]+' in '+o.per+': '+sp(stCls(c.pct),_acStPct(c.pct)+'%')+
    (d==null?'':d>0?(E?', up on last year':', in crestere fata de anul trecut'):d<0?(E?', down on last year':', in scadere fata de anul trecut'):(E?', the same as last year':', la fel ca anul trecut'))+'</h3>';
  if(c.n){
    // (1) cate s-au facut si cum au iesit, fata de aceeasi perioada din anul trecut
    var cmp=p?(p.n===c.n?(E?' (as many as in '+o.perP+')':' (tot atatea cate in '+o.perP+')'):' ('+p.n+(E?' in ':' in ')+o.perP+')'):'';
    // la proteine, „atentie” e numarata cu neconformele sau cu conformele, dupa setarea spitalului (atpCautionNc): „din care N cu atentie” sta langa ele
    var cau=c.caution?(E?', of which '+c.caution+' trace':', din care '+c.caution+' cu atentie'):'',cauNc=c.caution&&atpCautionNc();
    var res=c.nc?sp('ok',okW(c.conf))+(cauNc?'':cau)+(E?' and ':' si ')+a('nc',badW(c.nc))+(cauNc?cau:''):sp('ok',E?'all '+W.ok[2]:'toate '+W.ok[0])+cau;
    var ext='',ext2='';
    if(c.rep&&c.rep.n)ext2=E?'; on retest, '+c.rep.conf+' of '+c.rep.n+' compliant':'; la repetitie, '+c.rep.conf+' din '+c.rep.n+' conforme';
    var tail=p?' '+sp('m','('+(E?'in '+o.perP+': '+badW(p.nc)+', '+_acStPct(p.pct)+'% '+W.pctW[1]:'in '+o.perP+': '+badW(p.nc)+', '+_acStPct(p.pct)+'% '+W.pctW[0])+')'):'';
    h+='<p>'+(E?unit(c.n).replace(/^/,'<b>')+'</b> '+(c.n===1?'was':'were')+' '+W.made[1]+cmp+': ':(c.n===1?'S-a ':'S-au ')+W.made[0]+' <b>'+unit(c.n)+'</b>'+cmp+': ')+res+ext+tail+ext2+'.</p>';
    // (2) unde au fost neconformitatile: cel mult doua nume pe coloana si doua pe sectie, restul „si inca N”
    if(c.nc){
      var lst=function(arr,cls,w){var t=arr.slice(0,2).map(function(x){return sp(cls,esc(x[0]))+' ('+x[1]+')'}),r=arr.length-2;
        if(r>0)return t.join(', ')+(E?' and ':' si ')+a('nc',E?r+' more '+(r===1?w[1]:w[0]):'inca '+roNum(r,w[0],w[1]));
        return t.join(E?' and ':' si ')};
      var cw=E?[W.col[2],W.col[3]]:[W.col[0],W.col[1]],sw=E?['wards','ward']:['sectii','sectie'];
      if(o.cols.length||o.secs.length)h+='<p>'+(E?'Most non-compliances came from ':'Cele mai multe neconformitati au venit de la ')+
        (o.cols.length?lst(o.cols,'wn',cw):'')+(o.cols.length&&o.secs.length?(E?', and by ward from ':', iar pe sectii de la '):'')+(o.secs.length?lst(o.secs,'b',sw):'')+'.</p>';
    }
  }
  // (3) ce se repeta (tot anul, ca matricea de recurente)
  if(o.rec)h+='<p>'+sp('al',E?'Non-compliance repeats in '+o.rec+' '+(o.rec===1?'place':'places'):'Neconformitatea se repeta in '+roNum(o.rec,'locuri','loc'))+
    ' ('+W.rec[L]+(E?', in two quarters or more of the year): the measure taken there has not worked. ':', in doua trimestre sau mai multe ale anului): acolo masura luata nu a ajuns. ')+a('rec',E?'Show them':'Arata-le')+'.</p>';
  // (4) acoperirea
  var cv=o.cov;
  if(c.n&&cv&&(cv.secT||cv.colT)){   // fara nicio inregistrare in perioada, acoperirea nu spune nimic
    var miss=[],cw2=E?[W.col[2],W.col[3]]:[W.col[0],W.col[1]];
    if(cv.secT&&cv.sec<cv.secT)miss.push([cv.secT-cv.sec,cv.secT,E?'wards':'sectii']);
    if(cv.colT&&cv.col<cv.colT)miss.push([cv.colT-cv.col,cv.colT,cw2[0]]);
    if(!miss.length){
      var all=[];
      if(cv.secT)all.push(sp('ok',E?'All '+cv.secT+' wards':'Toate cele '+roNum(cv.secT,'sectii')));
      if(cv.colT)all.push(sp('ok',E?(all.length?'all ':'All ')+cv.colT+' '+cw2[0]:(all.length?'toate cele ':'Toate cele ')+roNum(cv.colT,cw2[0])));
      h+='<p>'+all.join(E?' and ':' si ')+(E?' were tested at least once.':' au fost testate cel putin o data.')+'</p>';
    }else{
      var one=miss.length===1&&miss[0][0]===1;
      h+='<p>'+miss.map(function(m){return sp('wn',m[0]+(E?' of ':' din ')+(E?m[1]+' '+m[2]:roNum(m[1],m[2])))}).join(E?' and ':' si ')+
        (E?(one?' has ':' have ')+W.nici[1]+' in the period. ':(one?' nu are ':' nu au ')+W.nici[0]+' in perioada. ')+a('cov',_acCovOpen?(E?'Hide the list':'Ascunde lista'):(E?'Show what is missing':'Arata ce lipseste'))+'.</p>';
    }
  }
  // cele patru cifre: procentul (culoarea starii), cate s-au facut, neconformele, cele care se repeta; 1.4: fiecare isi deschide lista (cifra.js),
  // din aceleasi inregistrari (o.src = _acSrc), iar legatura de sub ea duce in Lista, filtrata
  var arw=function(x){return x>0?'▲ ':x<0?'▼ ':''};
  var dn=p?c.n-p.n:null,S=o.src,wd=E?W.u[2]+' '+W.made[1]:W.u[0]+' '+(W.made[0]==='recoltat'?'recoltate':'facute'),tl=function(n,k){return {js:act+'(\''+k+'\')',n:n,l:n>CF_ROWS?(E?'See all '+n+' in the list':'Vezi toate cele '+n+' in lista'):(E?'Show in the list':'Arata in lista')}};
  var bL=S.data.filter(S.bad).sort(function(x,y){return String(y.date||'').localeCompare(String(x.date||''))});
  return h+'</div>'+stFigs([
    {v:c.n?_acStPct(c.pct)+'%':nd(),l:W.pctW[L],st:c.n?stCls(c.pct):'',
      sub:d==null?'':d?arw(d)+_acStPct(Math.abs(d))+(E?' percentage points vs ':' puncte procentuale fata de ')+o.perP:(E?'same as ':'la fel ca ')+o.perP,
      open:c.n>0&&function(){return _acPctPanel(o.fam,S.data,S.bad,c,E)}},
    {v:c.n,l:wd,sub:dn==null?'':dn?arw(dn)+Math.abs(dn)+(E?' vs ':' fata de ')+o.perP:(E?'same as ':'la fel ca ')+o.perP,
      open:c.n>0&&function(){return {t:E?'What was tested: '+unit(c.n):'Ce s-a verificat: '+unit(c.n),s:E?'by '+W.col[3]:'pe '+W.col[0],
        h:cfBars(cfCount(S.data,S.key,S.name,null,E?'not filled in':'necompletat'),{w:E?[W.col[2],W.col[3]]:[W.col[0],W.col[1]],more:tl(c.n,'all')})}}},
    {v:c.nc,l:W.bad[E?2:0],st:c.nc?'al':'',sub:p?p.nc+' in '+o.perP:'',
      open:c.nc>0&&function(){return {t:E?c.nc+' '+W.bad[2]+' '+unit(c.nc).replace(/^\S+ /,''):unit(c.nc)+' '+(c.nc===1?W.bad[1]:W.bad[0]),s:E?'the newest first':'cele mai noi primele',
        h:cfRows(bL.map(function(r){return {go:S.edit+'('+_jsArg(r.id)+')',id:r.id,a:r.date?fmtDate(r.date):'',b:rSec(r.section),s:S.name(S.key(r)),c:S.det(r)||'—',d:r.reg_number||''}}),tl(c.nc,'nc'))}}},
    {v:o.rec,l:E?'repeating':'se repeta',st:o.rec?'al':'',sub:W.recS[L],
      open:o.rec>0&&function(){return {t:E?'Non-compliance repeats in '+o.rec+' '+(o.rec===1?'place':'places'):'Neconformitatea se repeta in '+roNum(o.rec,'locuri','loc'),s:E?'in two quarters or more of the year':'in doua trimestre sau mai multe ale anului',
        h:cfRows(_acRecRows(S,E),{js:act+'(\'rec\')',l:E?'Show their records in the list':'Arata inregistrarile lor in lista'})}}}],'ac-'+o.fam)+'</div>';
}
// 1.4 - inregistrarile din spatele povestii unei familii: data = ale perioadei, year = tot anul, bad = neconforma, key / name = coloana, q = trimestrul,
// rec = cheile care se repeta (_acRecurringKeys / _atpRecKeys / _uvRecKeys), edit = functia care deschide fisa, det = ce s-a gasit
// procentul: calculul si partea conforma a fiecarei sectii, cele mai slabe primele; aceeasi lista in fila familiei si pe pagina principala
function _acPctPanel(fam,data,bad,c,E,more){
  var W=_AC_ST[fam],g={};data.forEach(function(r){var k=r.section||'';if(!g[k])g[k]={k:0,d:0};g[k].d++;if(!bad(r))g[k].k++});
  return {t:cfHow(_acStPct(c.pct)+'%'),s:E?'by ward, the weakest first':'pe sectii, cele mai slabe primele',
    h:cfCalc([{v:fn(c.conf),l:E?W.ok[2]:c.conf===1?W.ok[1]:W.ok[0]},':',{v:fn(c.n),l:E?(c.n===1?W.u[3]:W.u[2]):c.n===1?W.u[1]:W.u[0]},'=',{v:_acStPct(c.pct)+'%',l:W.pctW[E?1:0]}])+
      cfBars(Object.keys(g).map(function(k){return {l:k?rSec(k):cfNoWard(E),k:g[k].k,d:g[k].d,none:!k}}).sort(function(x,y){return x.k/x.d-y.k/y.d||y.d-x.d}),{w:E?['wards','ward']:['sectii','sectie'],more:more})};
}
// locurile care se repeta: sectia, coloana si trimestrele cu neconformitati
function _acRecRows(S,E){
  return [...S.rec].map(function(k){
    var l=S.year.filter(function(r){return S.bad(r)&&S.key(r)+'|||'+r.section===k}),q={};l.forEach(function(r){var x=S.q(r);q[x]=(q[x]||0)+1});
    return {b:rSec(l[0].section),s:S.name(S.key(l[0])),n0:l.length,cl:E?'Non-compliant in':'Neconforme in',c:Object.keys(q).sort().map(function(x){return (E?'Q':'T')+x+' ('+q[x]+')'}).join(', '),d:l.length+' in total'};
  }).sort(function(x,y){return y.n0-x.n0||x.b.localeCompare(y.b)});
}
// randul vederilor: pastilele Situatia / Lista (cu numarul randurilor listei), la dreapta uneltele listei (doar in Lista) si „+ Adauga”
function _acViewBar(isEN,n,lst,tools,add){
  return '<div class="act-row ac-view">'+tabBar([{id:'sit',label:isEN?'Summary':'Situatia',onclick:"_acViewTab('sit')"},{id:'lst',label:lst,n:n,onclick:"_acViewTab('lst')"}],_acView,'pill','tb-inline')+
    '<span class="act-sp"></span>'+(_acView==='lst'?tools:'')+add+'</div>';
}

function setAutoQ(q){_autoQ=q;_autoPage=0;render()}
function setAutoType(t){
  // 0.38 (P3) - editia EU: ATP si proteinele au filtre separate de acelasi fel (_atpFilters), deci la schimbarea modulului se golesc
  if(t!==_autoType){_atpFilters={reg:'',type:'',sec:'',surface:'',result:'',dateFrom:'',dateTo:'',rec:false};_uvFilters={sec:'',surface:'',result:'',dateFrom:'',dateTo:'',rec:false};_acCovOpen=false;_acView='sit'}
  _autoType=t;_autoPage=0;render()}
// 0.38 (P6) - editia EU: vederile ramase (Planificarea, Harta de risc) sunt unelte ale paginii principale, deci setAutoTab duce acolo
function setAutoTab(t){_autoType='home';_autoTab=t;_autoPage=0;_acPlanOpen='';render()}
// 1.2 (comparatia cu CPIAAM 14.27) - panoul „De facut” deschide Planificarea cu lista apasata desfacuta (B re-testare, A nerecoltat in perioada,
// C nerecoltat de peste 6 luni); intrarea prin fila deschide Planificarea cu listele inchise, ca pana acum
var _acPlanOpen='';
function _acPlanDet(k){return '<details class="ac-plan-section acs-psec">'.replace('<details','<details'+(_acPlanOpen===k?' open':''))}
function _acGoPlan(k){_acPlanOpen=k||'';_autoType='home';_autoTab='planificare';_autoPage=0;render()}
function setAutoSort(col){if(_autoSort.col===col)_autoSort.dir=_autoSort.dir==='asc'?'desc':'asc';else{_autoSort.col=col;_autoSort.dir='asc'}_autoPage=0;render()}
function setAutoPage(p){_autoPage=p;render()}

// Build coverage matrix data structure
function buildAutoMatrix(data,probeTypes,sections){
  const mx={};
  probeTypes.forEach(pt=>{mx[pt.id]={};sections.forEach(s=>{mx[pt.id][s.id]={total:0,conf:0,nc:0,records:[]}})});
  data.forEach(r=>{if(mx[r.probe_type]&&mx[r.probe_type][r.section]){const c=mx[r.probe_type][r.section];c.total++;if(r.result==='conform')c.conf++;else c.nc++;c.records.push(r)}});
  return mx;
}

// Filter data by selected period
function filterAutoByPeriod(allData){
  if(_autoQ==='all')return allData;
  if(_autoQ==='year')return allData;
  const qi=+_autoQ;return allData.filter(r=>(r.quarter||Math.ceil(r.month/3))===qi);
}

// 0.38 (P2) - calculele comune ale vederilor (ambele editii); fiecare era scris in locul care il afisa
// NC recurente: combinatiile tip × sectie cu neconformitati in cel putin doua trimestre ale anului (pe tot anul, nu pe perioada aleasa)
function _acRecurringKeys(allData){
  return _acRecurKeys(allData,r=>r.probe_type+'|||'+r.section,r=>r.result==='neconform',r=>r.quarter||Math.ceil(r.month/3));
}
// 0.38 (P3) - aceeasi regula pentru orice familie: cheia combinatiei (tip / suprafata × sectie), ce e neconform, trimestrul
function _acRecurKeys(list,keyFn,ncFn,qFn){
  const m={};
  list.filter(ncFn).forEach(r=>{const k=keyFn(r);if(!m[k])m[k]=new Set();m[k].add(qFn(r))});
  return new Set(Object.keys(m).filter(k=>m[k].size>1));
}
// Zonele netestate (combinatiile aplicabile fara nicio proba in perioada): cate, din cate, tipurile netestate peste tot / partial
function _acUntested(matrix,probeTypes,sections){
  let count=0;const byType={};
  probeTypes.forEach(pt=>{sections.forEach(s=>{
    if(!isProbeApplicable(s.id,pt.id))return; // skip N/A
    const c=matrix[pt.id]&&matrix[pt.id][s.id];
    if(!c||c.total===0){count++;if(!byType[pt.id])byType[pt.id]=[];byType[pt.id].push(s)}
  })});
  const fully=[],partial=[];
  probeTypes.forEach(pt=>{
    const us=byType[pt.id];
    if(!us||us.length===0)return;
    var applicableSecs=sections.filter(s=>isProbeApplicable(s.id,pt.id)).length;
    if(us.length>=applicableSecs) fully.push(pt);
    else partial.push({pt,sections:us});
  });
  return {count,byType,total:getApplicableCombinations(probeTypes,sections),fully,partial};
}
// Filtrul „Arata” al matricei, pe sectie: conforme / cu NC / NC >25 % / netestat
function _acSecMatch(s,matrix,probeTypes,filtVal){
  if(filtVal==='all')return true;
  var hasData=false,hasNC=false,hasHighNC=false;
  probeTypes.forEach(function(pt){
    var cell=matrix[pt.id]&&matrix[pt.id][s.id];
    if(cell&&cell.total>0){hasData=true;if(cell.nc>0)hasNC=true;if(cell.nc/cell.total>0.25)hasHighNC=true}
  });
  if(filtVal==='conforme')return hasData&&!hasNC;
  if(filtVal==='nc')return hasNC;
  if(filtVal==='nc25')return hasHighNC;
  if(filtVal==='netestat')return !hasData;
  return true;
}
// O celula a matricei: clasa, textul, cuvantul din title, daca are probe
function _acCell(matrix,pt,s,isEN){
  var cell=matrix[pt.id]&&matrix[pt.id][s.id]?matrix[pt.id][s.id]:{total:0,conf:0,nc:0};
  return _acCellClass(cell.total,cell.nc,isProbeApplicable(s.id,pt.id),isEN);
}
// 0.38 (P3) - clasa unei celule dupa numarul de teste si de neconforme (ambele editii, toate familiile)
function _acCellClass(total,nc,applicable,isEN){
  var cls,txt,tt='';
  if(!applicable){cls='ac-cell-na';txt='N/A'}
  else if(total===0){cls='ac-cell-gr';txt='—'}
  else{
    var ncPct=nc/total*100;
    // 0.32 (38) - simbolul din CSS (✓ / ! / !!) si cuvantul in title, ca la legenda
    if(ncPct===0){cls='ac-cell-gn';txt=total;tt=isEN?'All conformant':'Toate conforme'}
    else if(ncPct<=25){cls='ac-cell-yl';txt=total;tt=isEN?'Non-conformities':'Cu neconformitati'}
    else{cls='ac-cell-rd';txt=total;tt='NC >25%'}
  }
  return {cls:cls,txt:txt,tt:tt,click:total>0};
}

// ═══ MAIN RENDER ═══
async function rAuto(el){
  const isEN=CFG.lang==='en';
  // ── Top-level type tabs ──
  // 0.33 (60): modulul = taburi subliniate, vederea = pastile mici (D10); handlerele de azi
  // 0.38 (P3) - ATP si testele de proteine sunt doua module (aceleasi date, store-ul `atp`, `test_type`)
  // 0.38 (P6) - subtitlul spune familia (D2, A8); prima fila e pagina principala; handlerul _acFamTab (capture.js apasa fiecare
  // fila, deci si modulele ATP / proteine / UV intra in captura)
  // Probe 2026-12-13 (P1, cererea userului): subtitlul ramane doar pe uneltele paginii principale (Planificarea, Harta de risc); pe cele patru
  // module fila subliniata spune deja familia, deci randul „Probe microbiologice · 2026” iese si pagina urca; P5: si pe Prezentare (povestea)
  let h=_autoType==='home'&&(_autoTab==='planificare'||_autoTab==='risc')?'<p class="ac-sub">'+_acSubtitle(isEN)+'</p>':'';
  // 1.2 (comparatia cu CPIAAM 14.27, 14.12.2026) - Planificarea si Harta de risc sunt din nou file (in 14.27 erau; de la 0.38 P6 erau doua
  // butoane mici pe pagina principala, iar pe ele fila subliniata ramanea „Prezentare”); fila activa e vederea deschisa
  // (numele local _acTabOn, nu _acView: _acView e vederea Situatia / Lista a modulelor, Probe P2)
  const _acTabOn=_autoType==='home'&&(_autoTab==='planificare'||_autoTab==='risc')?_autoTab:_autoType;
  h+=tabBar([['home',ico('layers')+(isEN?'Overview':'Prezentare')],['micro',ico('microscope')+(isEN?'Microbiological Samples':'Probe Microbiologice')],['atp',ico('zap')+'ATP'],['prot',ico('pipette')+(isEN?'Protein residue':'Proteine')],['uv',ico('lightbulb')+(isEN?'UV Check':'Testare UV')]].map(([k,lbl])=>({id:k,label:lbl,onclick:"_acFamTab('"+k+"')"}))
    .concat([{id:'planificare',label:ico('calendar')+(isEN?'Planning':'Planificare'),onclick:"setAutoTab('planificare')"},{id:'risc',label:ico('map-pin')+(isEN?'Risk map':'Harta de risc'),onclick:"setAutoTab('risc')"}]),_acTabOn,'main');
  if(_autoType==='home'&&_autoTab!=='planificare'&&_autoTab!=='risc'){h+=await renderAutoHome(isEN);el.innerHTML=h;return}

  if(_autoType==='atp'){h+=await renderAtpSkel(isEN,'atp');el.innerHTML=h;return}   // 0.38 (P3)
  if(_autoType==='prot'){h+=await renderAtpSkel(isEN,'protein');el.innerHTML=h;return}   // 0.38 (P4) - proteinele pe acelasi schelet
  if(_autoType==='uv'){h+=await renderUvSkel(isEN);el.innerHTML=h;return}   // 0.38 (P5): UV pe schelet

  // ── MICRO (existing logic) ──
  // 0.38 (P6) - editia EU: structurile alese o data (D3) restrang sectiile si probele modulului si ale Planificarii
  const sections=_acGrpSecs(CFG.sections);
  const _acAll=await ga('autocontrol');
  const allData=_acGrpRecs(_acAll.filter(r=>r.year===A.year).sort((a,b)=>a.month-b.month),sections);
  const prevYear=_acGrpRecs(_acAll.filter(r=>r.year===A.year-1),sections);   // Probe P3: comparatia povestii cu anul trecut
  const probeTypes=CFG.probe_types||[];
  const data=filterAutoByPeriod(allData);
  const matrix=buildAutoMatrix(data,probeTypes,sections);

  const qLabels={'all':isEN?'Full Year':'Anul complet','1':isEN?'Q1':'T1','2':isEN?'Q2':'T2','3':isEN?'Q3':'T3','4':isEN?'Q4':'T4','year':isEN?'Full Year':'Anul complet'};
  const qLabel=qLabels[_autoQ]||(isEN?'Full Year':'Anul complet');

  // ── Main tabs ──
  // v0.13 - doua niveluri (auditul vizual, punctul 27): modulul (randul de sus), imediat sub el vederea. Perioada si
  // filtrul matricei nu mai sunt randuri de taburi, ci filtre obisnuite (lista), ca la ATP si UV.
  // 0.38 (P2) - editia EU: Prezentare si Probe sunt o singura vedere, „Probe” (id-ul 'prezentare', vederea implicita)
  // 0.38 (P6) - editia EU: modulul are o singura vedere; Planificarea si Harta de risc sunt unelte ale paginii principale (_autoType 'home')
  if(_autoType==='micro')_autoTab='prezentare';
  h+=_autoTab==='planificare'?_acPeriodGrpHTML(isEN,true):'';

  // KPIs
  const totalProbe=data.length;
  const confProbe=data.filter(p=>p.result==='conform').length;
  const ncProbe=totalProbe-confProbe;
  const confPct=totalProbe>0?Math.round(confProbe/totalProbe*1000)/10:0;
  const testedSections=new Set(data.map(r=>r.section));
  const secCov=testedSections.size,secTotal=sections.length,secPct=secTotal>0?Math.round(secCov/secTotal*100):0;
  const testedTypes=new Set(data.map(r=>r.probe_type));
  // Count only probe types that have at least one applicable section
  const applicableTypes=probeTypes.filter(pt=>sections.some(s=>isProbeApplicable(s.id,pt.id)));
  const typCov=testedTypes.size,typTotal=applicableTypes.length,typPct=typTotal>0?Math.round(typCov/typTotal*100):0;
  const recurringNC=_acRecurringKeys(allData).size;

  // ── KPIs ──
  // v13.57 - pe tabul „Harta de risc" KPI-urile de probe si tab-urile de trimestru nu au ce
  // filtra: harta nu depinde de perioada. Conditia atinge DOAR tabul nou; celelalte trei raman
  // exact cum erau.
  // A2-07 - stare goala pentru primul contact. Modulul afisa „Total Probe 0 · Conformitate 0% ·
  // Acoperire Sectii 0/0" fara niciun indemn, iar cu 0 sectii configurate matricea de acoperire
  // nu are nici linii, nici coloane. Apare numai cand nu exista nicio proba in anul curent.
  if(_autoTab!=='risc'&&allData.length===0){
    var _fara=[];
    if(!sections.length)_fara.push(isEN?'wards / structures':'sectii / structuri');
    if(!probeTypes.length)_fara.push(isEN?'sample types':'tipuri de proba');
    h+='<div class="pn acs-info"><div class="pb">'+
      '<div class="ib inf" style="margin-bottom:'+(_fara.length?'10px':'0')+'"><span>'+
      (isEN?'No microbiological sample recorded for '+A.year+' yet.'
           :'Nicio proba microbiologica inregistrata pentru '+A.year+'.')+' '+
      (isEN?'Use <strong>Quarterly planning</strong> to lay out the year, then record results as the lab bulletins arrive.'
           :'Foloseste <strong>Planificarea trimestriala</strong> ca sa asezi anul, apoi inregistreaza rezultatele pe masura ce sosesc buletinele.')+
      '</span></div>'+
      (_fara.length?'<div class="ib wrn">'+
        (isEN?'First configure: ':'Configureaza mai intai: ')+esc(_fara.join(', '))+
        ' — <a class="acs-b6" href="#" onclick="event.preventDefault();nav(\'config\')">'+
        (isEN?'Settings':'Configurare')+'</a></div>':'')+
      '</div></div>';
  }
  // ── Render active tab ──
  if(_autoTab==='prezentare') h+=renderAutoSkel(data,allData,matrix,probeTypes,sections,isEN,qLabel,{totalProbe,confProbe,ncProbe,confPct,secCov,secTotal,secPct,typCov,typTotal,typPct,recurringNC,prevYear});
  else if(_autoTab==='planificare') h+=renderAutoTab2(data,allData,matrix,probeTypes,sections,isEN,qLabel,riskZones((await ga('ipc_registry')).filter(r=>r.kind==='risc'),await ga('autocontrol'),sections,todayStart()));
  else if(_autoTab==='risc') h+=await renderAutoTab4(isEN);

  el.innerHTML=h;
  if(_autoTab==='prezentare')plcMount('ac-play');

}

// 0.38 (P3) - piesele de randare comune ale scheletului (probe microbiologice, ATP; P4-P5: proteine, UV)
// Randul cu etichetele filtrelor active (× pe fiecare, „Sterge filtrele”) si actiunile modulului la dreapta. chips = [[cheie, eticheta]],
// clr = numele functiei care scoate un filtru (cheia sau 'all').
function _acChipsRow(chips,clr,none,actions,isEN){
  var h='<div class="act-row ac-chips">';
  if(chips.length){
    chips.forEach(function(c){h+='<span class="ac-chip">'+esc(c[1])+'<button type="button" class="btn bo bsm" onclick="'+clr+'(\''+c[0]+'\')" aria-label="'+esc((isEN?'Remove filter: ':'Scoate filtrul: ')+c[1])+'" title="'+(isEN?'Remove filter':'Scoate filtrul')+'">'+ico('x','solo')+'</button></span>'});
    h+='<button type="button" class="btn bo bsm" onclick="'+clr+'(\'all\')">'+(isEN?'Clear filters':'Scoate filtrele')+'</button>';
  }else h+='<span class="ac-chips-none">'+none+'</span>';
  return h+'<span class="act-sp"></span>'+actions+'</div>';
}
// Matricea sectie × coloana (tip de proba / suprafata), una singura, randurile grupate pe structuri (A5), cu lista „Arata” si legenda.
// o = {isEN, title, cols:[{id,name}], sections, matrix:{col:{sec:{total,nc}}}, filt, filtVar (variabila listei „Arata”), cell(col,sec)
// -> _acCellClass, click (functia (colId, secId) a celulei), sel:[secId, colId] (celula aleasa), na (legenda are „N/A”)}
function _acMatrixBlock(o){
  var isEN=o.isEN,h='',f=o.sel||[];
  const grps=[['spital',isEN?'Hospital':'Spital'],['spzi',isEN?'Day Hospital':'Spitalizare de Zi'],['ambul',isEN?'Outpatient':'Ambulatoriu']];
  const rows=o.sections.filter(function(s){return _acSecMatch(s,o.matrix,o.cols,o.filt)});
  h+='<div class="ac-mfilt"><h4 class="acs-h4">'+o.title+'</h4>'+
    '<label class="ac-row-lbl">'+(isEN?'Show':'Arata')+'</label><select onchange="'+o.filtVar+'=this.value;render()">';
  [['all',isEN?'All':'Toate'],['conforme',isEN?'Conformant':'Conforme'],['nc',isEN?'Non-conformities':'Cu neconformitati'],['nc25','NC >25%'],['netestat',isEN?'Not tested':'Netestat']].forEach(function(x){
    h+='<option value="'+x[0]+'"'+(o.filt===x[0]?' selected':'')+'>'+x[1]+'</option>';
  });
  h+='</select><span class="ac-mx-hint">'+(isEN?'Click a cell to open the list with its records only.':'Click pe o celula deschide lista doar cu inregistrarile ei.')+'</span></div>';
  if(!rows.length)h+='<div class="ib inf acs-mb8">'+(isEN?'No wards match this filter.':'Nicio structura nu corespunde filtrului.')+'</div>';
  else{
    h+='<div class="ac-matrix ac-mx2"><table style="min-width:'+(180+o.cols.length*50)+'px"><colgroup><col class="acs-w180">'+o.cols.map(function(){return '<col>'}).join('')+'</colgroup><thead><tr><th>'+(isEN?'Ward':'Sectie')+'</th>';
    o.cols.forEach(function(c){h+='<th title="'+esc(sn(c))+'"><span>'+esc(sn(c))+'</span></th>'});
    h+='</tr></thead><tbody>';
    grps.forEach(function(g){
      const gl=rows.filter(function(s){return secGroupOf(s)===g[0]});if(!gl.length)return;
      h+='<tr class="ac-mx-grp"><td colspan="'+(o.cols.length+1)+'">'+g[1]+'</td></tr>';
      gl.forEach(function(s){
        h+='<tr><td title="'+esc(sn(s))+'">'+esc(sn(s))+'</td>';
        o.cols.forEach(function(col){
          const c=o.cell(col,s),sel=f[0]===s.id&&f[1]===col.id;
          h+='<td class="'+c.cls+(c.click?' ac-cell-c':'')+(sel?' ac-cell-sel':'')+'"'+(c.tt?' title="'+c.tt+'"':'')+(c.click?' onclick="'+o.click+'('+_jsArg(col.id)+','+_jsArg(s.id)+')"':'')+'>'+c.txt+'</td>';
        });
        h+='</tr>';
      });
    });
    h+='</tbody></table></div>';
  }
  h+='<div class="ac-legend ac-legend-sym">';
  h+='<span><span class="ac-legend-dot ac-cell-gn"></span>'+(isEN?'All conformant':'Toate conforme')+'</span>';
  h+='<span><span class="ac-legend-dot ac-cell-yl"></span>'+(isEN?'Non-conformities':'Cu neconformitati')+'</span>';
  h+='<span><span class="ac-legend-dot ac-cell-rd"></span>'+(isEN?'NC >25%':'NC >25%')+'</span>';
  h+='<span><span class="ac-legend-dot ac-cell-gr"></span>'+(isEN?'Not sampled':'Netestat')+'</span>';   // 0.38 P5: clasa celulei + contur (CSS)
  if(o.na)h+='<span>N/A — '+(isEN?'sample type not applicable to the ward':'tipul de proba nu se aplica sectiei')+'</span>';
  h+='</div>';
  return h;
}
// ═══ 0.38 (P2) — EDITIA EU: SCHELETUL MODULULUI (probele microbiologice) ═══
// Ordinea D4: cardurile (butoane: tot / neconforme / sectiile netestate / NC recurente; acoperirea tipurilor fara actiune), perioada si
// filtrele pe un rand cu etichetele filtrelor active, graficul pe tip, matricea sectie × tip (o singura matrice, randuri grupate pe structuri,
// antete pe doua randuri cu numele intreg in title, A5), tabelul paginat sus si jos. Click pe o celula filtreaza tabelul si il aduce in vedere
// (D8; in editia RO ramane fereastra). „NC recurente” apare mereu (A10), 0 neutru.
var _acMxFilt='all';   // filtrul „Arata” al matricei (o singura matrice in editia EU)
function _acFiltClear(){_autoProbeFilters={reg:'',sec:'',type:'',result:'',dsp:'',dateFrom:'',dateTo:'',rec:false}}
function _acFiltAny(){var f=_autoProbeFilters;return !!(f.reg||f.sec||f.type||f.result||f.dsp||f.dateFrom||f.dateTo||f.rec)}
// P2: „Arata tot”, neconformele si NC recurente deschid Lista, filtrata; acoperirea ramane in Situatia (panoul). P3b: cifrele povestii sunt
// pe toata perioada, deci neconformele si recurentele golesc intai celelalte filtre si nu mai comuta (lista = cifra de pe care s-a venit)
function _acCard(a){
  if(a==='all'){_acFiltClear();_acCovOpen=false}
  else if(a==='nc'){_acFiltClear();_autoProbeFilters.result='neconform'}
  else if(a==='rec'){_acFiltClear();_autoProbeFilters.rec=true;_autoQ='all'}   // 1.2: „se repeta” se socoteste pe tot anul, deci si lista
  else if(a==='cov'){_acCovOpen=!_acCovOpen}
  if(a!=='cov')_acView='lst';
  _autoPage=0;render();
}
function _acClr(k){if(k==='all')_acFiltClear();else _autoProbeFilters[k]=k==='rec'?false:'';_autoPage=0;render()}
async function _acCellFilter(ptId,secId){
  _autoProbeFilters.sec=secId;_autoProbeFilters.type=ptId;_autoPage=0;_acView='lst';   // P2: celula deschide Lista, filtrata
  await render();
  var t=document.getElementById('ac-tbl');if(t&&t.scrollIntoView)t.scrollIntoView({block:'start'});
}
function renderAutoSkel(data,allData,matrix,probeTypes,sections,isEN,qLabel,k){
  let h='';const f=_autoProbeFilters;
  // ── 0. vederile (P2): Situatia / Lista probelor; importul si descarcarea CSV doar in Lista, „+ Adauga proba” in amandoua ──
  const rows=_acFilterSort(data,allData);
  h+=_acViewBar(isEN,rows.length,isEN?'Sample list':'Lista probelor',
    '<button class="btn bs bsm" onclick="impAutoCSV()">'+(isEN?'Import from CSV':'Importa din CSV')+'</button><button class="btn bw bsm" onclick="expAutoCSV()">'+(isEN?'Download list (CSV)':'Descarca lista (CSV)')+'</button>',
    '<button class="btn bp" onclick="editAuto()">+ '+(isEN?'Add sample':'Adauga proba')+'</button>');
  if(_acView==='lst')return h+_acSkelList(data,allData,rows,isEN);
  // ── 1. povestea (P3; in locul cardurilor): constatarea, cel mult patru fraze, patru cifre ──
  const mm=_acStoryMonths(data.map(r=>+r.month));
  const prev=(k.prevYear||[]).filter(r=>+r.month>=mm[0]&&+r.month<=mm[1]);
  const bad=data.filter(r=>r.result!=='conform');
  h+=_acStoryHTML({isEN:isEN,fam:'micro',act:'_acCard',per:periodLabel(mm[0],mm[1])+' '+A.year,perP:periodLabel(mm[0],mm[1])+' '+(A.year-1),
    cur:acFamCount('micro',data),prev:acFamCount('micro',prev),
    cols:_acStoryTop(bad,r=>r.probe_type,x=>rProbe(x)),secs:_acStoryTop(bad,r=>r.section,x=>rSec(x)),rec:k.recurringNC,
    src:{data:data,year:allData,bad:r=>r.result!=='conform',key:r=>r.probe_type,name:x=>rProbe(x),q:r=>r.quarter||Math.ceil(r.month/3),rec:_acRecurringKeys(allData),edit:'editAuto',det:r=>r.organism||r.details||r.notes},
    cov:{sec:k.secCov,secT:k.secTotal,col:Math.min(k.typCov,k.typTotal),colT:k.typTotal}});
  // panoul cardului „Acoperire sectii”: sectiile fara nicio proba in perioada, pe structuri, apoi zonele netestate (tip × sectie)
  if(_acCovOpen){
    const tested=new Set(data.map(r=>r.section)),un=sections.filter(s=>!tested.has(s.id));
    const grpL={spital:isEN?'Hospital':'Spital',spzi:isEN?'Day Hospital':'Spitalizare de Zi',ambul:isEN?'Outpatient':'Ambulatoriu'};
    h+='<div class="pn ac-cov"><div class="pb"><h4>'+(isEN?'Wards with no sample in the period':'Sectii fara nicio proba in perioada')+' ('+un.length+')</h4>';
    if(!un.length)h+='<p>'+(isEN?'Every ward has at least one sample.':'Fiecare sectie are cel putin o proba.')+'</p>';
    ['spital','spzi','ambul'].forEach(function(g){var l=un.filter(function(s){return secGroupOf(s)===g});if(!l.length)return;
      h+='<div class="ac-cov-g"><span class="ac-row-lbl">'+grpL[g]+'</span>'+l.map(function(s){return '<span class="ac-cov-s">'+esc(sn(s))+'</span>'}).join('')+'</div>'});
    const z=_acUntested(matrix,probeTypes,sections);
    if(z.count>0){
      h+='<h4>'+z.count+' '+(isEN?'untested zones':'zone netestate')+' '+(isEN?'out of '+z.total+' possible':'din '+z.total+' combinatii posibile')+'</h4>';
      if(z.fully.length)h+='<div class="ac-cov-g"><span class="ac-row-lbl">'+(isEN?'Completely untested — all wards':'Complet netestate — toate sectiile')+'</span>'+z.fully.map(function(pt){return '<span class="ac-cov-s ac-cov-al">'+esc(sn(pt))+'</span>'}).join('')+'</div>';
      z.partial.forEach(function(x){h+='<div class="ac-cov-g"><span class="ac-row-lbl">'+esc(sn(x.pt))+'</span>'+x.sections.map(function(s){return '<span class="ac-cov-s">'+esc(sn(s))+'</span>'}).join('')+'</div>'});
    }
    h+='</div></div>';
  }
  // ── 2. perioada si structurile (P2: filtrele listei sunt in Lista) ──
  h+='<div class="ac-filters ac-f-row">'+_acPeriodFg(isEN)+'</div>';   // 0.38 (P6): perioada si structurile paginii (D3)
  // ── 3. graficul pe tip (0.37 B; de la 0.38 P6 lista de structuri e in randul perioadei, una pentru toata pagina) ──
  h+=_acTypeChart(acTypeRows(probeTypes,sections,matrix),{sub:isEN?'Microbiological samples by type, in the chosen period':'Probe microbiologice pe tip, in perioada aleasa',w:['tipurile de proba','sample types'],go:'_acTypeGo'},isEN);
  // ── 4. unde revin neconformele (Play; 23.12.2026), pe perioada si structurile paginii; plcMount in rAuto ──
  h+=plcHTML('ac-play',acPlay(data,A.year,isEN));
  // ── 5. matricea sectie × tip ──
  if(sections.length>0&&probeTypes.length>0)h+=_acMatrixBlock({isEN:isEN,title:isEN?'Ward × sample type':'Sectie × tip de proba',cols:probeTypes,sections:sections,
    matrix:matrix,filt:_acMxFilt,filtVar:'_acMxFilt',cell:function(pt,s){return _acCell(matrix,pt,s,isEN)},click:'_acCellFilter',sel:[f.sec,f.type],na:true});
  return h;
}
// P2 - vederea Lista a probelor microbiologice: perioada si filtrele pe un rand, etichetele filtrelor active, tabelul paginat sus si jos
function _acSkelList(data,allData,rows,isEN){
  let h='';const f=_autoProbeFilters;
  h+='<div class="ac-filters ac-f-row">'+_acPeriodFg(isEN)+_acFilterFieldsHTML(isEN)+'</div>';
  // etichetele filtrelor active, fiecare cu ×; „Sterge filtrele”
  const chips=[];
  if(f.sec)chips.push(['sec',(isEN?'Ward: ':'Sectie: ')+rSec(f.sec)]);
  if(f.type)chips.push(['type',(isEN?'Sample type: ':'Tip proba: ')+rProbe(f.type)]);
  if(f.result)chips.push(['result',(isEN?'Result: ':'Rezultat: ')+(f.result==='conform'?(isEN?'compliant':'conforme'):(isEN?'non-compliant':'neconforme'))]);
  if(f.rec)chips.push(['rec',isEN?'Recurring NC':'NC Recurente']);
  if(f.reg)chips.push(['reg',(isEN?'Reg. No.: ':'Nr. inreg.: ')+f.reg]);
  if(f.dsp)chips.push(['dsp',(f.dsp==='yes'?(isEN?'Only with ':'Doar cu '):(isEN?'Only without ':'Doar fara '))+cpv('authorities.publicHealthDir')]);   // autoritatea din profil (regula 0.22), nu „DSP”
  if(f.dateFrom)chips.push(['dateFrom',(isEN?'From ':'De la ')+fmtDate(f.dateFrom)]);
  if(f.dateTo)chips.push(['dateTo',(isEN?'To ':'Pana la ')+fmtDate(f.dateTo)]);
  h+=_acChipsRow(chips,'_acClr',isEN?'No filter — all samples in the period.':'Fara filtru — toate probele din perioada.','',isEN);
  // tabelul, paginat sus si jos
  h+='<div id="ac-tbl">'+_acTableHTML(rows,allData,isEN)+'</div>';
  return h;
}
// ═══ 0.38 (P6) — EDITIA EU: PAGINA PRINCIPALA (DESIGN_0.38.md §1.2; A8, A9, D2, D3, D7) ═══
// Titlul „Quality Control” / „Autocontrol”, familia in subtitlu. Cardurile familiilor care exista in cod (patru pana la P7: AC_FAMS), matricea de
// acoperire sectie × familie (data ultimului test din perioada, ✓ ultimul test conform / ! neconform / — netestat), randurile pe structuri; un click
// pe card deschide modulul, un click pe celula il deschide filtrat pe sectie. Uneltele: Planificarea (doar probele microbiologice, D7), Harta de
// risc, raportul Word (A9). Perioada (_autoQ) si structurile (_autoChartGrp) sunt o singura stare, aleasa aici si pastrata in module (D3).
// Calculele sunt ale modulelor (conditia 1): conformitatea ca pe cardul fiecaruia (probe: result; ATP / proteine: atpStats si atpVerdict, deci
// citirea initiala si setarea „atentie”; UV: pass / fail), perioada prin filterAutoByPeriod / _atpInPeriod / _uvInPeriod. Glifa cardului e cea a
// notiunii (conformitatea, circle-check; regula 47g, KPI_CARDS_0.32.md), nu a familiei: familia o spun eticheta si fila.
const AC_FAMS=['micro','atp','prot','uv'];   // P7 adauga inspectia vizuala
function _acFamName(k,isEN){return ({micro:isEN?'Microbiological samples':'Probe microbiologice',atp:isEN?'ATP bioluminescence':'Bioluminescenta ATP',
  prot:isEN?'Protein residue tests (colorimetric)':'Teste de proteine',uv:isEN?'UV checks':'Verificari UV'})[k]||''}
function _acFamUnit(k,isEN){return k==='micro'?(isEN?'samples':'probe'):k==='uv'?(isEN?'checks':'verificari'):(isEN?'tests':'teste')}
function _acSubtitle(isEN){
  if(_autoType==='home'&&_autoTab==='planificare')return (isEN?'Quarterly planning — microbiological samples':'Planificarea trimestriala — probe microbiologice')+' · '+A.year;
  if(_autoType==='home'&&_autoTab==='risc')return isEN?'Risk map — risk zones and critical points per ward':'Harta de risc — zonele si punctele critice pe sectii';
  return '';   // P5: Prezentarea nu mai are subtitlu (filele spun familiile, bara de sus anul)
}
// intrarea in pagina din meniu (nav) duce la pagina principala; perioada si structurile raman (D3). 0.38 (P8): _acGoFam(k) intra direct in fila
// unei familii (randurile ATP / proteine / UV din „Perioada aceasta”), cu o singura randare, filtrele modulului golite ca la schimbarea filei
var _acNavFam=null,_acNavLst=false;   // _acGoFam(k,true): direct in Lista familiei („De cand ai lipsit”, dash_absent.js)
function _acOnNav(){var k=_acNavFam;_acNavFam=null;_autoType='home';_autoTab='prezentare';_autoPage=0;_acCovOpen=false;_acView='sit';
  if(k&&AC_FAMS.indexOf(k)>=0){_acFiltClear();_atpFiltClear();_uvFiltClear();_autoType=k;if(_acNavLst)_acView='lst'}}
function _acGoFam(k,lst){_acNavFam=k;_acNavLst=!!lst;nav('autocontrol');_acNavFam=null;_acNavLst=false}
function _acFamTab(t){_autoTab='prezentare';setAutoType(t)}
// structurile paginii: sectiile grupei alese (secGroupOf) si inregistrarile lor; „Toate” = tot, ca pana la P5
function _acGrpSecs(secs){secs=secs||[];return _autoChartGrp==='all'?secs:secs.filter(function(s){return secGroupOf(s)===_autoChartGrp})}
function _acGrpRecs(recs,secs){if(!secs||_autoChartGrp==='all')return recs;var ids=new Set(secs.map(function(s){return s.id}));return recs.filter(function(r){return ids.has(r.section)})}
// lista „Sectie” din filtrele modulelor: doar sectiile structurilor alese („Toate”: secOptsGrouped)
function _acSecOpts(sel){
  if(_autoChartGrp==='all')return secOptsGrouped(sel);
  return _acGrpSecs(CFG.sections).slice().sort(function(a,b){return sn(a).localeCompare(sn(b))}).map(function(s){return '<option value="'+esc(s.id)+'"'+(s.id===sel?' selected':'')+'>'+esc(_secDisplayName(s))+'</option>'}).join('');
}
function _acPeriodFg(isEN,pills){
  var Q=[['all',isEN?'Full Year':'Anul complet'],['1',isEN?'Q1':'T1'],['2',isEN?'Q2':'T2'],['3',isEN?'Q3':'T3'],['4',isEN?'Q4':'T4']],h;
  // 1.2 (comparatia cu CPIAAM 14.27) - pe Prezentare si Planificare perioada e un rand de pastile, un click si alegerea vizibila (in 14.27 erau
  // pastile; de la 0.13 o lista). In randul de filtre al modulelor ramane lista: acolo perioada sta langa sapte filtre, pe un singur rand la 1366 px.
  if(pills)h='<div class="fg ac-per"><label>'+(isEN?'Period':'Perioada')+'</label>'+
    tabBar(Q.map(function(x){return {id:x[0],label:x[1],onclick:"setAutoQ('"+x[0]+"')"}}),_autoQ==='year'?'all':_autoQ,'pill','tb-inline');
  else{h='<div class="fg"><label>'+(isEN?'Period':'Perioada')+'</label><select onchange="setAutoQ(this.value)">';
    Q.forEach(function(x){h+='<option value="'+x[0]+'"'+(x[0]===_autoQ||(x[0]==='all'&&_autoQ==='year')?' selected':'')+'>'+x[1]+'</option>'});
    h+='</select>'}
  h+='</div><div class="fg"><label>'+(isEN?'Structures':'Structuri')+'</label><select id="ac-grp" onchange="setAutoChartGrp(this.value)">'+
    [['all',isEN?'All':'Toate'],['spital',isEN?'Hospital':'Spital'],['ambul',isEN?'Outpatient':'Ambulatoriu'],['spzi',isEN?'Day hospital':'Spitalizare de zi']].map(function(o){return '<option value="'+o[0]+'"'+(_autoChartGrp===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></div>';
  return h;
}
// randul paginii principale (perioada, structurile, uneltele); plan = vederea Planificarii (fara unelte)
function _acPeriodGrpHTML(isEN,plan){
  return '<div class="ac-filters ac-home-row">'+_acPeriodFg(isEN,true)+(plan?'':'<span class="act-sp"></span>'+
    '<button class="btn bw bsm" onclick="genWord(genAnalizaAutoWord,'+(isEN?'\'Quality Control Analysis\'':'\'Analiza Autocontrol\'')+')">'+ico('file-text')+(isEN?'Download report (Word)':'Descarca raportul (Word)')+'</button>')+'</div>';
}
function _acShortDate(iso){var f=fmtDate(iso),y=String(iso||'').slice(0,4);return f.replace(new RegExp('^'+y+'[-./]|[-./]'+y+'$'),'')}
// o = {year, whole}: whole = tot anul si toate inregistrarile (raportul Word, anual), fara perioada si structurile paginii
// 0.39 R - numaratoarea unei familii de autocontrol pe o lista de inregistrari: {n, conf, nc, pct}. O singura definitie a verdictului pe
// familie (micro: result==='conform'; ATP si proteine: atpStats / atpVerdict, deci si setarea „atentie”; UV: result==='pass'), citita de
// cardurile paginii principale (_acHomeFams) si de Analiza multianuala (multian.js, MA_AC_METHODS). ATP si proteinele se aleg dupa tip in atpStats.
function acFamCount(k,data){
  if(k==='atp'||k==='prot'){const st=atpStats(data,k==='prot'?'protein':'atp');return {n:st.n,conf:st.conf,nc:st.nc,pct:st.pct}}
  const ok=k==='uv'?function(r){return r.result==='pass'}:function(r){return r.result==='conform'};
  const n=data.length,conf=data.filter(ok).length;
  return {n:n,conf:conf,nc:n-conf,pct:n?Math.round(conf/n*1000)/10:0};
}
async function _acHomeFams(secs,o){
  o=o||{};const yr=o.year||A.year,au=await ga('autocontrol'),uv=await ga('uvcheck'),at=await ga('atp'),atA=at.filter(r=>r.year===yr&&atpTestType(r)==='atp'),atP=at.filter(r=>r.year===yr&&atpTestType(r)==='protein');
  const F=[
    {k:'micro',year:au.filter(r=>r.year===yr),ok:r=>r.result==='conform',bad:r=>r.result!=='conform'},
    {k:'atp',year:atA,per:_atpInPeriod,ok:r=>atpVerdict(r)==='conform',bad:r=>atpVerdict(r)==='neconform'},
    {k:'prot',year:atP,per:_atpInPeriod,ok:r=>atpVerdict(r)==='conform',bad:r=>atpVerdict(r)==='neconform'},
    {k:'uv',year:uv.filter(r=>r.year===yr),per:_uvInPeriod,ok:r=>r.result==='pass',bad:_uvNc}
  ];
  F.forEach(function(f){
    if(!o.whole)f.year=_acGrpRecs(f.year,secs);
    f.data=o.whole?f.year:f.k==='micro'?filterAutoByPeriod(f.year):f.year.filter(f.per);
    const c=acFamCount(f.k,f.data);f.n=c.n;f.conf=c.conf;f.nc=c.nc;f.pct=c.pct;   // 0.39 R - aceeasi numaratoare ca Analiza multianuala
    f.bySec={};f.last='';
    f.data.forEach(function(r){const b=f.bySec[r.section]||(f.bySec[r.section]={n:0,last:''});b.n++;if((r.date||'')>b.last)b.last=r.date||'';if((r.date||'')>f.last)f.last=r.date||''});
    f.cov=secs.filter(function(s){return f.bySec[s.id]}).length;
  });
  return F;
}
// Probe P5 (alegerea userului, 15.12.2026): povestea pe pagina principala, in locul cardurilor pe familii; aceeasi forma si aceeasi limita ca in
// file (_acStoryHTML): titlul cu familia cea mai slaba, (1) toate familiile dintr-o privire, (2) sectiile cu cele mai multe neconformitati pe
// toate familiile (doua nume, „si inca N” = matricea de dedesubt), (3) ce se repeta, cu legatura spre lista fiecarei familii, (4) sectiile fara
// niciun test. Cifrele = cele patru familii (procentul, testele, NC); una fara nimic in an duce la prima inregistrare, ca vechiul card.
// Numaratorile sunt cele ale cardurilor de pana acum (_acHomeFams / acFamCount); nimic nu se aduna intre metode in afara totalului de teste.
var _AC_HOME_SN={micro:['probele microbiologice','microbiological samples'],atp:['ATP','ATP'],prot:['proteine','protein residue'],uv:['UV','UV']};
function _acHomeMonths(F){
  var ms=[];F.forEach(function(f){f.data.forEach(function(r){var m=f.k==='micro'?+r.month:+String(r.date||'').slice(5,7);if(m)ms.push(m)})});
  return _acStoryMonths(ms);
}
function _acHomeStoryHTML(F,secs,isEN){
  var E=isEN,L=E?1:0,mm=_acHomeMonths(F),per=periodLabel(mm[0],mm[1])+' '+A.year;
  var CW={ok:'ac-st-ok',wn:'ac-st-wn',al:'ac-st-al',b:'ac-st-b'};
  var sp=function(c,t){return '<span class="'+CW[c]+'">'+t+'</span>'};
  var a=function(oc,t){return '<a href="#" class="ac-st-a" onclick="event.preventDefault();'+oc+'">'+t+'</a>'};
  var stCls=function(f){var k=kcState(f.pct>=80?'ok':f.pct>=60?'av':'al',f.pct,f.n);return k===' k-ok'?'ok':k===' k-av'?'wn':k===' k-al'?'al':'b'};
  var withD=F.filter(function(f){return f.n}),none=F.filter(function(f){return !f.n});
  var SN=function(k){return _AC_HOME_SN[k][L]};
  var h='<div class="ac-st" data-cf="ac-home"><div class="ac-st-txt">';
  if(!withD.length)h+='<h3>'+(E?'Quality Control in '+per+': nothing recorded':'Autocontrolul in '+per+': nicio inregistrare')+(_autoChartGrp!=='all'?(E?' in these structures':' in aceste structuri'):'')+'</h3>';
  else{
    var w=withD.slice().sort(function(x,y){return x.pct-y.pct})[0],wp=_acStPct(w.pct)+'%',t;
    if(withD.length===1)t=E?'only '+SN(w.k)+' '+(w.k==='atp'||w.k==='uv'?'has':'have')+' records, '+wp+' '+_AC_ST[w.k].pctW[1]:'doar '+(w.k==='micro'?'probele microbiologice au':w.k==='prot'?'testele de proteine au':SN(w.k)+' are')+' inregistrari, '+wp+' '+_AC_ST[w.k].pctW[0];
    else if(E)t=(w.k==='micro'?'microbiological samples have the lowest compliance':w.k==='atp'?'ATP has the lowest compliance':w.k==='prot'?'protein residue tests have the lowest compliance':'UV checks have the lowest pass rate')+', '+wp;
    else t=(w.k==='micro'?'probele microbiologice au cea mai mica conformitate':w.k==='atp'?'ATP are cea mai mica conformitate':w.k==='prot'?'testele de proteine au cea mai mica conformitate':'testarea UV are cea mai mica rata de trecere')+', '+wp;
    // 1.2: toate familiile cu acelasi procent: „cea mai mica” nu exista
    if(withD.length>1&&withD.every(function(f){return f.pct===w.pct}))t=E?(withD.length===2?'both families are':'all '+withD.length+' families are')+' at '+wp:(withD.length===2?'ambele familii sunt':'toate cele '+withD.length+' familii sunt')+' la '+wp;
    h+='<h3>'+(E?'Quality Control in ':'Autocontrolul in ')+per+': '+sp(stCls(w),t)+'</h3>';
    // (1) toate familiile dintr-o privire
    var tot=0,nc=0;withD.forEach(function(f){tot+=f.n;nc+=f.nc});
    var fam=withD.map(function(f){return SN(f.k)+' '+sp(stCls(f),_acStPct(f.pct)+'%')+' ('+f.n+')'}).join(', ');
    var no=none.length?(E?'; '+none.map(function(f){return SN(f.k)}).join(', ')+': '+sp('wn','no test'):'; la '+none.map(function(f){return SN(f.k)}).join(', ')+' '+sp('wn','niciun test')):'';
    var fw=withD.length===1?(E?'1 family':'o familie'):(E?withD.length+' families':withD.length+' familii');
    h+='<p>'+(E?'<b>'+tot+' '+(tot===1?'test':'tests')+'</b> '+(tot===1?'was':'were')+' done in '+fw+', '+(nc?sp('al',nc+' non-compliant'):sp('ok','all compliant')):
      (tot===1?'S-a ':'S-au ')+'facut <b>'+roNum(tot,'teste','test')+'</b> in '+fw+', '+(nc?'dintre care '+sp('al',nc+(nc===1?' neconform':' neconforme')):sp('ok','toate conforme')))+': '+fam+no+'.</p>';
    // (2) sectiile cu cele mai multe neconformitati, pe toate familiile
    if(nc){
      var bySec={};withD.forEach(function(f){f.data.forEach(function(r){if(f.bad(r))bySec[r.section]=(bySec[r.section]||0)+1})});
      var top=Object.keys(bySec).map(function(k){return [k,bySec[k]]}).sort(function(x,y){return y[1]-x[1]||rSec(x[0]).localeCompare(rSec(y[0]))}),r=top.length-2;
      var nm=top.slice(0,2).map(function(x){return '<b>'+esc(rSec(x[0]))+'</b> ('+x[1]+')'});
      h+='<p>'+(E?'Most non-compliances, across all families, came from ':'Cele mai multe neconformitati, pe toate familiile, au venit de la ')+
        (r>0?nm.join(', ')+(E?' and ':' si ')+a('_acHomeGoMx()',E?r+' more '+(r===1?'ward':'wards'):'inca '+roNum(r,'sectii','sectie')):nm.join(E?' and ':' si '))+'.</p>';
    }
  }
  // (3) ce se repeta (tot anul, ca in file), cu legatura spre lista fiecarei familii
  var rk={micro:function(d){return _acRecurringKeys(d).size},atp:function(d){return _atpRecKeys(d).size},prot:function(d){return _atpRecKeys(d).size},uv:function(d){return _uvRecKeys(d).size}};
  var rec=F.map(function(f){return [f,f.year.length?rk[f.k](f.year):0]}).filter(function(x){return x[1]}),rt=0;rec.forEach(function(x){rt+=x[1]});
  if(rt)h+='<p>'+sp('al',E?'Non-compliance repeats in '+rt+' '+(rt===1?'place':'places'):'Neconformitatea se repeta in '+roNum(rt,'locuri','loc'))+' ('+
    rec.map(function(x){return a("_acHomeRec('"+x[0].k+"')",x[1]+(E?' in ':' la ')+SN(x[0].k))}).join(', ')+
    (E?', same ward and column, in two quarters or more): the measure taken there has not worked.':', aceeasi sectie si coloana, in doua trimestre sau mai multe): acolo masura luata nu a ajuns.')+'</p>';
  // (4) sectiile fara niciun test, din nicio familie
  if(withD.length&&secs.length){
    var un=secs.filter(function(x){return !withD.some(function(f){return f.bySec[x.id]})});
    if(!un.length)h+='<p>'+sp('ok',E?(secs.length===1?'The ward':'All '+secs.length+' wards'):(secs.length===1?'Sectia':'Toate cele '+roNum(secs.length,'sectii')))+(E?(secs.length===1?' has':' have'):(secs.length===1?' are':' au'))+(E?' at least one test in the period.':' cel putin un test in perioada.')+'</p>';
    else{
      var ur=un.length-2,un2=un.slice(0,2).map(function(x){return '<b>'+esc(sn(x))+'</b>'});
      h+='<p>'+sp('wn',un.length+(E?' of ':' din ')+(E?secs.length+' wards':roNum(secs.length,'sectii')))+(E?(un.length===1?' has':' have')+' no test at all in the period: ':(un.length===1?' nu are':' nu au')+' niciun test de autocontrol in perioada: ')+
        (ur>0?un2.join(', ')+(E?' and ':' si ')+a('_acHomeGoMx()',E?ur+' more':'inca '+ur):un2.join(E?' and ':' si '))+'.</p>';
    }
  }
  var hdr={micro:E?'Microbiological samples':'Probe microbiologice',atp:'ATP',prot:E?'Protein residue':'Proteine',uv:E?'UV check':'Testare UV'};
  return h+'</div>'+stFigs(F.map(function(f){
    var k="'"+f.k+"'";   // cheie fixa a familiei (AC_FAMS), ca handlerele filelor
    if(!f.year.length)return {v:nd(),l:hdr[f.k],sub:E?'nothing in '+A.year+' · record the first':'nimic in '+A.year+' · inregistreaza primul',on:'_acHomeFirst('+k+')'};
    // 1.4: procentul isi deschide sectiile (cifra.js); legatura de sub ele duce in fila familiei. Fara nimic in perioada, direct in fila
    return {v:f.n?_acStPct(f.pct)+'%':nd(),l:hdr[f.k],st:f.n?stCls(f):'',sub:f.n+' '+_acFamUnit(f.k,E)+' · '+f.nc+' NC',on:'_acFamTab('+k+')',
      open:f.n>0&&function(){return _acPctPanel(f.k,f.data,function(r){return !f.ok(r)},f,E,{js:'_acFamTab('+k+')',own:1,l:(E?'Open the page: ':'Deschide pagina: ')+hdr[f.k]})}};
  }),'ac-home')+'</div>';
}
// legaturile povestii de pe pagina principala: matricea de dedesubt; lista unei familii pe NC recurente
function _acHomeGoMx(){var m=document.querySelector('#app-mn .ac-home-mx');if(m&&m.scrollIntoView)m.scrollIntoView({block:'start'})}
function _acHomeRec(k){_acFiltClear();_atpFiltClear();_uvFiltClear();_autoQ='all';if(k==='micro')_autoProbeFilters.rec=true;else if(k==='uv')_uvFilters.rec=true;else _atpFilters.rec=true;
  _autoTab='prezentare';_autoPage=0;_acCovOpen=false;_acView='lst';_autoType=k;render()}
// ultimul test al unei familii intr-o sectie: {n, last, bad, ok} sau null (netestat); la aceeasi zi un singur neconform face starea „!”.
// O singura definitie pentru pagina principala si pentru tabelul din Analiza Autocontrol (Word, 0.38 P8).
function _acLastState(f,secId){
  const b=f.bySec[secId];if(!b)return null;
  const L=f.data.filter(function(r){return r.section===secId&&(r.date||'')===b.last}),bad=L.some(f.bad);
  return {n:b.n,last:b.last,bad:bad,ok:!bad&&L.every(f.ok)};
}
// 1.2 (A4, §4d / §4f, observatia 8 a userului) - celula matricei pe toata perioada: conforme / total si procentul, numarate cu functia familiei
// (acFamCount pe inregistrarile sectiei, aceeasi numaratoare ca a cardurilor), plus data ultimului test. Starea celulei e a perioadei (decizia
// userului, varianta (ii)): cel putin un test neconform = „!”, toate conforme = „✓”, altfel fara stare. Netestat = null.
// O singura definitie pentru pagina principala si pentru tabelul din Analiza Autocontrol (Word).
function _acSecCount(f,secId){
  const L=_acLastState(f,secId);if(!L)return null;
  const recs=f.data.filter(function(r){return r.section===secId}),c=acFamCount(f.k,recs),bad=recs.some(f.bad);
  return {n:c.n,conf:c.conf,nc:c.nc,pct:c.pct,last:L.last,bad:bad,ok:!bad&&recs.every(f.ok),lastBad:L.bad,lastOk:L.ok};
}
// textul celulei: cate teste si cate neconforme, „26 · 3 NC” (1.2 A4b, cererea userului: fara multe cifre; procentul si data ultimului test in title)
function _acCountTxt(c){return c.n+' · '+c.nc+' NC'}
// matricea de acoperire: o coloana pe familie; celula = teste si neconforme in perioada (1.2 A4; pana la 1.1 data ultimului test), restul in title;
// sectiile in ordine alfabetica in fiecare grup (sau dupa coloana aleasa, _acHomeSort), cu filtrul de sectie (_acHomeSec) deasupra
function _acHomeMatrix(fams,secs,isEN){
  const grps=[['spital',isEN?'Hospital':'Spital'],['spzi',isEN?'Day Hospital':'Spitalizare de Zi'],['ambul',isEN?'Outpatient':'Ambulatoriu']];
  const hdr={micro:isEN?'Microbiological Samples':'Probe Microbiologice',atp:'ATP',prot:isEN?'Protein residue':'Proteine',uv:isEN?'UV Check':'Testare UV'};
  const sorted=_acHomeSorted(secs,fams),selSec=secs.some(function(s){return s.id===_acHomeSec})?_acHomeSec:'';
  let h='<div class="ac-mfilt"><h4 class="acs-h4">'+(isEN?'Coverage by family — tests and non-compliant in the period':'Acoperirea pe familii — teste si neconforme in perioada')+'</h4>'+
    '<select id="ac-home-sec" aria-label="'+(isEN?'Ward':'Sectie')+'" onchange="setAcHomeSec(this.value)"><option value="">'+(isEN?'All wards':'Toate sectiile')+'</option>'+
    secs.slice().sort(function(a,b){return sn(a).localeCompare(sn(b))}).map(function(s){return '<option value="'+esc(s.id)+'"'+(s.id===selSec?' selected':'')+'>'+esc(_secDisplayName(s))+'</option>'}).join('')+'</select>'+
    '<span class="ac-mx-hint">'+(isEN?'Click a cell to open the family filtered on the ward.':'Click pe o celula deschide familia filtrata pe sectie.')+'</span></div>';
  h+='<div class="ac-matrix ac-mx2 ac-home-mx"><table style="min-width:'+(220+fams.length*120)+'px"><colgroup><col class="acs-w220">'+fams.map(function(){return '<col>'}).join('')+'</colgroup><thead><tr>';
  const arrow=function(k){return _acHomeSort.k===k?(_acHomeSort.dir==='asc'?' ▲':' ▼'):''},
    sth=function(k,label,tt){const on=_acHomeSort.k===k;return '<th class="ac-sortable" tabindex="0" title="'+esc(tt+' — '+(isEN?'click to sort':'click pentru ordonare'))+'" aria-sort="'+(on?(_acHomeSort.dir==='asc'?'ascending':'descending'):'none')+'" onclick="setAcHomeSort('+_jsArg(k)+')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();setAcHomeSort('+_jsArg(k)+')}"><span>'+esc(label)+arrow(k)+'</span></th>'};
  h+=sth('sec',isEN?'Ward':'Sectie',isEN?'Ward':'Sectie');
  fams.forEach(function(f){h+=sth(f.k,hdr[f.k],_acFamName(f.k,isEN)+' — '+(isEN?'by non-compliant, then tests':'dupa neconforme, apoi teste'))});
  h+='</tr></thead><tbody>';
  grps.forEach(function(g){
    const gl=sorted.filter(function(s){return secGroupOf(s)===g[0]&&(!selSec||s.id===selSec)});if(!gl.length)return;
    h+='<tr class="ac-mx-grp"><td colspan="'+(fams.length+1)+'">'+g[1]+'</td></tr>';
    gl.forEach(function(s){
      h+='<tr><td title="'+esc(sn(s))+'">'+esc(sn(s))+'</td>';
      fams.forEach(function(f){
        const c=_acSecCount(f,s.id),name=_acFamName(f.k,isEN),u=_acFamUnit(f.k,isEN);let cls='ac-cell-gr',txt='—',tt=name+' — '+sn(s)+': '+(isEN?'not tested in the period':'netestat in perioada');
        if(c){
          cls=c.bad?'ac-cell-yl':c.ok?'ac-cell-gn':'';
          txt=_acCountTxt(c);
          tt=name+' — '+sn(s)+': '+(isEN?c.conf+' of '+c.n+' '+u+' compliant ('+fnd(c.pct,1)+'%), '+c.nc+' non-compliant':c.conf+' din '+c.n+' '+u+' conforme ('+fnd(c.pct,1)+'%), '+c.nc+' neconforme')+
            (c.last?(isEN?'; last ':'; ultimul ')+fmtDate(c.last)+' — '+(c.lastBad?(isEN?'non-compliant':'neconform'):c.lastOk?(isEN?'compliant':'conform'):(isEN?'no verdict':'fara verdict')):'');
        }
        h+='<td class="'+cls+' ac-cell-c" title="'+esc(tt)+'" onclick="_acHomeCell('+_jsArg(f.k)+','+_jsArg(s.id)+')">'+txt+'</td>';
      });
      h+='</tr>';
    });
  });
  h+='</tbody></table></div><div class="ac-legend ac-legend-sym">'+
    '<span><span class="ac-legend-dot ac-cell-gn"></span>'+(isEN?'All tests compliant in the period':'Toate testele conforme in perioada')+'</span>'+
    '<span><span class="ac-legend-dot ac-cell-yl"></span>'+(isEN?'At least one non-compliant test in the period':'Cel putin un test neconform in perioada')+'</span>'+
    '<span><span class="ac-legend-dot ac-cell-gr"></span>'+(isEN?'Not tested in the period':'Netestat in perioada')+'</span>'+
    '<span>'+(isEN?'In the cell: tests · non-compliant (NC); the percentage and the last test when you point at the cell':'In celula: teste · neconforme (NC); procentul si ultimul test cand tii mouse-ul pe celula')+'</span></div>';
  return h;
}
async function renderAutoHome(isEN){
  const all=CFG.sections||[],secs=_acGrpSecs(all),fams=await _acHomeFams(secs);
  let h=_acPeriodGrpHTML(isEN);
  h+=_acHomeStoryHTML(fams,secs,isEN);   // Probe P5: povestea in locul cardurilor pe familii
  if(secs.length)h+=await _acTodoPanel(secs,isEN);
  if(!all.length)h+=emptyState(isEN?'No ward is configured yet, so coverage cannot be shown.':'Nicio sectie configurata inca, deci acoperirea nu se poate arata.',{label:isEN?'Settings':'Configurare',onclick:"nav('config')",ico:'settings'},'autocontrol');
  else if(!secs.length)h+='<div class="ib inf"><span>'+(isEN?'No ward in the chosen structures.':'Nicio sectie in structurile alese.')+'</span></div>';
  else h+=_acHomeMatrix(fams,secs,isEN);
  return h;
}
// 1.2 (comparatia cu CPIAAM 14.27, 14.12.2026) - panoul „De facut” al paginii principale: cele trei liste ale Planificarii (acPlanLists, aceleasi
// inregistrari ca fila Probe microbiologice: anul, structurile alese, perioada), cate un rand cu numarul; click pe rand = Planificarea cu lista
// lui desfacuta. Punctul de stare doar la un numar > 0 (un zero nu e niciodata colorat), cu culorile antetelor din Planificare.
async function _acTodoPanel(secs,isEN){
  const pts=CFG.probe_types||[],microAll=await ga('autocontrol'),allData=_acGrpRecs(microAll.filter(r=>r.year===A.year),secs),data=filterAutoByPeriod(allData);
  const pl=pts.length?acPlanLists(data,allData,pts,secs,isEN):{A:[],B:[],C:[]};
  // 1.2 (grupul 3) - zonele hartii de risc din structurile alese, cu starea de azi; randul lor e primul
  const zones=riskZones((await ga('ipc_registry')).filter(r=>r.kind==='risc'),microAll,secs,todayStart()),late=zones.filter(z=>z._st.state==='late');
  const lateHi=late.some(z=>z.level==='inalt');
  // ATP si UV pe aceeasi regula ca „Nerecoltat in perioada”: sectiile din structurile alese in care metoda se foloseste (cel putin un test anul
  // acesta sau anul trecut) si care nu au niciun test in perioada aleasa (anul complet = in tot anul)
  const at=(await ga('atp')).filter(r=>atpTestType(r)==='atp'),uv=await ga('uvcheck');
  function untested(list,per){
    const ids=new Set(secs.map(s=>s.id)),use=new Set(),done=new Set();
    list.forEach(r=>{if(!ids.has(r.section))return;if(r.year===A.year||r.year===A.year-1)use.add(r.section);if(r.year===A.year&&per(r))done.add(r.section)});
    return secs.filter(s=>use.has(s.id)&&!done.has(s.id));
  }
  const atU=untested(at,_atpInPeriod),uvU=untested(uv,_uvInPeriod);
  const comb=isEN?'combinations':'combinatii',wards=isEN?'wards':'sectii';
  const rows=[];
  if(zones.length)rows.push({go:"_acGoPlan('R')",n:late.length,st:lateHi?'al':'av',l:isEN?'Risk zones overdue':'Zone de risc intarziate',x:isEN?'zones':'zone'});
  if(pts.length)rows.push(
    {go:"_acGoPlan('B')",n:pl.B.length,st:'av',l:isEN?'Retest after NC':'Re-testare dupa NC',x:comb},
    {go:"_acGoPlan('A')",n:pl.A.length,st:'al',l:isEN?'Not sampled in the period':'Nerecoltat in perioada',x:comb},
    {go:"_acGoPlan('C')",n:pl.C.length,st:'av',l:isEN?'Not sampled for 6+ months':'Nerecoltat de peste 6 luni',x:comb});
  if(at.length)rows.push({go:"_acFamTab('atp')",n:atU.length,st:'av',l:isEN?'ATP: wards not tested in the period':'ATP: sectii netestate in perioada',x:wards,t:atU});
  if(uv.length)rows.push({go:"_acFamTab('uv')",n:uvU.length,st:'av',l:isEN?'UV: wards not checked in the period':'UV: sectii neverificate in perioada',x:wards,t:uvU});
  if(!rows.length)return '';
  const hi=riskLevelCount(zones,'inalt');
  return '<div class="pn ac-todo"><div class="ph"><h3>'+(isEN?'To do':'De facut')+'</h3><span class="ac-todo-sub">'+(isEN?'from Planning, the risk map, ATP and UV':'din Planificare, Harta de risc, ATP si UV')+'</span></div><div class="pb"><div class="dp-rows">'+
    rows.map(function(r){var st=r.n>0?r.st:'',tt=r.t&&r.t.length?' title="'+esc(r.t.map(sn).join(', '))+'"':'';
      return '<div class="dp-row acm-row'+(st?' dp-'+st:'')+'" onclick="'+r.go+'"'+tt+'><span class="dp-dot">'+(st?icoDot(st==='al'?'alarm':'warn'):'')+'</span><span class="dp-l">'+r.l+'</span><span class="dp-v">'+r.n+'</span><span class="dp-x">'+r.x+'</span></div>'}).join('')+
    '</div>'+(hi.n?'<div class="ac-todo-risk">'+(isEN?'High-risk zones: ':'Zone cu risc inalt: ')+_riskOkLateTxt(hi,isEN)+'</div>':'')+'</div></div>';
}
// card de familie fara date: modulul, apoi dialogul primei inregistrari
function _acHomeFirst(k){_acFamTab(k);var f={micro:function(){editAuto()},atp:function(){editAtp()},prot:function(){editAtp(null,'protein')},uv:function(){editUv()}}[k];if(f)f()}
// celula matricei: modulul familiei filtrat pe sectie, tabelul adus in vedere (ca la D8)
async function _acHomeCell(k,sec){
  _autoTab='prezentare';_autoPage=0;_acCovOpen=false;_acView='lst';   // P2: tabelul e in Lista
  _acFiltClear();_atpFiltClear();_uvFiltClear();
  if(k==='micro')_autoProbeFilters.sec=sec;else if(k==='uv')_uvFilters.sec=sec;else _atpFilters.sec=sec;
  _autoType=k;
  // render() e invelit in iaam.js (din v14.0, si in CPIAAM 14.24) fara sa-si intoarca promisiunea, deci `await render()` nu asteapta pagina
  // noua; pe pagina principala nu exista tabelul, asa ca se asteapta tabelul modulului (cel mult ~2 s)
  render();var t=await _acWhenEl('ac-tbl');if(t&&t.scrollIntoView)t.scrollIntoView({block:'start'});
  // 1.2 (A4b): graficul si matricea modulului se deseneaza dupa tabel si inalta pagina; la o sectie cu putine teste primul scroll ramanea deasupra
  // tabelului (gasit de ac_click cand ordinea alfabetica a ales alta sectie). Se reface o data, doar daca tabelul nu e in vedere.
  if(t)setTimeout(function(){var r=t.isConnected&&t.getBoundingClientRect();if(r&&(r.top<-5||r.top>window.innerHeight-40))t.scrollIntoView({block:'start'})},300);
}
function _acWhenEl(id){return new Promise(function(res){var n=0;(function f(){var e=document.getElementById(id);if(e||++n>120)return res(e);setTimeout(f,16)})()})}
// 1.2+ (graficele, 23.12.2026) - teste pe tip / pe suprafata, comun celor patru familii: cate un rand pentru fiecare coloana cu teste, cele cu mai
// multe neconforme primele, cu numarul REAL de neconforme din totalul ei. Inainte (graficul „NC ≤25%”, din v14.0) toate testele unei sectii intrau la
// neconforme cand una singura era neconforma, deci 9 neconforme din 108 aratau ca 69. Coloanele fara teste se spun intr-o fraza, nu ca randuri goale.
// matrix[coloana][sectie] = {total, nc}; go = functia care deschide lista filtrata pe coloana; o.caut = {col: n} (proteine: din care atentie)
function acTypeRows(cols,sections,matrix,caut){
  var rows=[],none=[];
  cols.forEach(function(c){
    var t=0,nc=0;sections.forEach(function(x){var m=matrix[c.id]&&matrix[c.id][x.id];if(m){t+=m.total;nc+=m.nc}});
    if(t)rows.push({id:c.id,n:sn(c),t:t,nc:nc,ca:(caut&&caut[c.id])||0});else none.push(sn(c));
  });
  rows.sort(function(a,b){return b.nc-a.nc||b.t-a.t||a.n.localeCompare(b.n)});
  return {rows:rows,none:none.filter(function(x,i){return none.indexOf(x)===i})};
}
function _acTypeChart(R,o,isEN){
  if(!R.rows.length)return '';
  var nc=R.rows.reduce(function(a,r){return a+r.nc},0),top=R.rows[0],bad=R.rows.filter(function(r){return r.nc>0}).length;
  var title=!nc?(isEN?'No non-compliant result in the period':'Niciun rezultat neconform in perioada')
    :esc(top.n)+': '+stW('al',chOf(top.nc,top.t,isEN))+' '+(isEN?'non-compliant':(top.nc===1?'neconforma':'neconforme'))+
      (bad>1?(isEN?', the most of all '+o.w[1]:', cele mai multe dintre '+o.w[0]):'');
  var h='<div class="ch-card">'+chHead(title,o.sub,[{c:'alarm',l:isEN?'non-compliant':'neconforme'},{c:'soft',l:isEN?'compliant':'conforme'}]);
  h+=barList(R.rows.map(function(r){return {l:r.n,segs:[{n:r.nc,c:'alarm',l:r.nc+' '+(isEN?'non-compliant':'neconforme')},{n:r.t-r.nc,c:'soft',l:(r.t-r.nc)+' '+(isEN?'compliant':'conforme')}],
    v:r.nc?stW('al',r.nc)+(isEN?' of ':' din ')+r.t+' <small>('+stPct(r.nc,r.t)+')</small>':'<small>'+(isEN?'0 of ':'0 din ')+r.t+'</small>',
    title:r.ca?(isEN?r.ca+' borderline':'din care '+r.ca+' la limita'):'',go:o.go?o.go+'('+_jsArg(r.id)+')':''}}));
  if(R.none.length)h+='<p class="ch-note">'+(isEN?'Without tests in the period: ':'Fara teste in perioada: ')+esc(R.none.slice(0,4).join(', '))+(R.none.length>4?(isEN?' and '+(R.none.length-4)+' more':' si inca '+(R.none.length-4)):'')+'.</p>';
  return h+'</div>';
}
function _acTypeGo(id){_acFiltClear();_autoProbeFilters.type=id;_autoPage=0;_acView='lst';return render()}

document.addEventListener('keydown',function(e){if(e.key==='Escape'){
  if(document.getElementById('go-notice')){closeGoNotice();e.preventDefault();return}   // 1.3: mesajul cu drum (ui.js), deasupra tuturor
  const w=document.getElementById('unsaved-warning');if(w){w.remove();return}
  // 1.2: antibiograma germenului (peste fisa) si fereastra zilei din Calendar se inchid si ele cu Escape
  if(document.getElementById('abg-ov')){safeCloseAbg();e.preventDefault();return}
  const cp=document.getElementById('cal-pop');if(cp&&cp.style.display!=='none'){closeCalPopup();e.preventDefault();return}
  if(document.getElementById('mov').classList.contains('sh')){safeCloseM();e.preventDefault()}
}});

// ═══ TAB 2 — PLANIFICARE ═══
// v13.31 - helper: grupeaza items planificare dupa categoria sectiei (Spital / Spitalizare zi / Ambulatoriu)
// v13.34 - cele 3 grupuri colapsabile (default: inchise) cu state persistent in window._autoPlanGroupOpen
function _renderPlanGroup(items,levelType,isEN){
  if(!items||items.length===0)return '';
  // Determin grupul fiecarui item dupa CFG.sections[].type
  function getGroup(secId){
    var s=(CFG.sections||[]).find(function(x){return x.id===secId});
    if(!s)return 'altele';
    if(s.type==='cabinet')return 'ambulatoriu';
    if(s.type==='spitalizare_zi')return 'spzi';
    return 'spital';
  }
  var grouped={spital:[],spzi:[],ambulatoriu:[],altele:[]};
  items.forEach(function(it){grouped[getGroup(it.secId)].push(it)});
  Object.keys(grouped).forEach(function(g){grouped[g].sort(function(a,b){var d=String(a.secName||'').localeCompare(b.secName||'');return d!==0?d:String(a.ptName||'').localeCompare(b.ptName||'')})});
  var groupLabels={
    spital:isEN?'Hospital — Wards / Structures':'Spital — Sectii / Structuri',
    spzi:isEN?'Day Hospital':'Spitalizare de Zi',
    ambulatoriu:isEN?'Outpatient — Cabinets':'Ambulatoriu — Cabinete',
    altele:isEN?'Others':'Altele'
  };
  var groupColors={spital:'var(--c-neutral)',spzi:'var(--c-neutral)',ambulatoriu:'var(--c-neutral)',altele:'var(--c-nodata)'};   // 0.32: gruparea nu e o stare, deci o singura culoare (titlul spune grupul)
  if(!window._autoPlanGroupOpen)window._autoPlanGroupOpen={};
  var out='';
  var idx=window._planItemIdx||0;
  ['spital','spzi','ambulatoriu','altele'].forEach(function(g){
    if(!grouped[g].length)return;
    var stateKey=levelType+'_'+g;
    var isOpen=window._autoPlanGroupOpen[stateKey]===true; // default inchis
    out+='<details '+(isOpen?'open':'')+' class="ac-plan-grp acs-pgrp" data-grp="'+stateKey+'">'+
      '<summary class="acs-pgsum" style="background:'+groupColors[g]+'">'+
      '<span class="ac-plan-grp-chev acs-gchev">'+ico('chevron-right','solo')+'</span>'+
      '<span class="acs-f1">'+groupLabels[g]+' <span class="acs-pgn">('+grouped[g].length+')</span></span>'+
      '</summary>'+
      '<div class="acs-pgbody">';
    grouped[g].forEach(function(p){
      var note;
      if(levelType==='neconformitate')note=(isEN?'NC ':'NC ')+p.ncPct+'% — '+(isEN?'retest recommended':'re-testare recomandata');
      else if(levelType==='nerecoltat')note=p._note||'';
      else if(levelType==='vechi')note=(isEN?'Last sampled: ':'Ultima recoltare: ')+p.last;
      else note='';
      out+=renderPlanItem(idx++,p.ptName,p.secName,levelType,note,isEN);
    });
    out+='</div></details>';
  });
  window._planItemIdx=idx;
  return out;
}
// v13.34 - persist state colaps grupuri planificare (delegated listener attached o singura data)
if(typeof window!=='undefined' && !window._autoPlanGroupListenerAdded){
  document.addEventListener('toggle',function(e){
    var d=e.target;
    if(d && d.classList && d.classList.contains('ac-plan-grp')){
      var k=d.getAttribute('data-grp');
      if(!window._autoPlanGroupOpen)window._autoPlanGroupOpen={};
      window._autoPlanGroupOpen[k]=d.open;
    }
  },true);
  window._autoPlanGroupListenerAdded=true;
}
// 1.2 (comparatia cu CPIAAM 14.27, 14.12.2026) - cele trei liste ale Planificarii intr-o singura functie, citita de Planificare si de
// panoul „De facut” al paginii principale (aceleasi cifre in ambele locuri). A = nerecoltat in perioada (anul complet: in tot anul), B = cu
// neconformitati in perioada (re-testare), C = nerecoltat de peste 6 luni, fara ce e deja in A. Combinatiile neaplicabile (isProbeApplicable) nu intra.
function acPlanLists(data,allData,probeTypes,sections,isEN){
  const matrix=buildAutoMatrix(data,probeTypes,sections);

  // A. Nerecoltat in perioada curenta
  const curQData=(_autoQ==='all'||_autoQ==='year')?allData:data;
  const curQTested=new Set(curQData.map(r=>r.probe_type+'|||'+r.section));
  const planA=[];
  probeTypes.forEach(pt=>{sections.forEach(s=>{
    if(!isProbeApplicable(s.id,pt.id))return; // skip N/A
    if(!curQTested.has(pt.id+'|||'+s.id)){planA.push({ptId:pt.id,secId:s.id,ptName:sn(pt),secName:sn(s)})}
  })});

  // B. Cu neconformitati -> re-testare
  const ncItems=new Map();
  curQData.filter(r=>r.result==='neconform').forEach(r=>{
    const k=r.probe_type+'|||'+r.section;
    if(!ncItems.has(k)){const cell=matrix[r.probe_type]&&matrix[r.probe_type][r.section];
      ncItems.set(k,{ptId:r.probe_type,secId:r.section,ptName:rProbe(r.probe_type),secName:rSec(r.section),ncPct:cell?Math.round(cell.nc/cell.total*100):0})}
  });
  const planB=[...ncItems.values()];

  // C. Nerecoltat de >6 luni
  const sixMonthsAgo=new Date();sixMonthsAgo.setMonth(sixMonthsAgo.getMonth()-6);
  const planC=[];
  probeTypes.forEach(pt=>{sections.forEach(s=>{
    if(!isProbeApplicable(s.id,pt.id))return; // skip N/A
    const recs=allData.filter(r=>r.probe_type===pt.id&&r.section===s.id);
    if(recs.length===0){planC.push({ptId:pt.id,secId:s.id,ptName:sn(pt),secName:sn(s),last:isEN?'never':'niciodata'});return}
    const lastRec=recs.sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0];
    if(lastRec.date){const ld=new Date(lastRec.date);if(ld<sixMonthsAgo)planC.push({ptId:pt.id,secId:s.id,ptName:sn(pt),secName:sn(s),last:lastRec.date})}
  })});

  // Remove from C items already in A (to avoid duplicates)
  const aKeys=new Set(planA.map(x=>x.ptId+'|||'+x.secId));
  const planCFiltered=planC.filter(x=>!aKeys.has(x.ptId+'|||'+x.secId));

  return {A:planA,B:planB,C:planCFiltered};
}
function renderAutoTab2(data,allData,matrix,probeTypes,sections,isEN,qLabel,zones){
  let h='';
  const _pl=acPlanLists(data,allData,probeTypes,sections,isEN),planA=_pl.A,planB=_pl.B,planCFiltered=_pl.C;
  let idx=0;

  // v13.10 - Sectiuni A/B/C ca <details> collapsible cu count in summary
  // v13.11 - default inchise + chevron rotativ ca indicator vizual
  // v13.12 - reordonare: NC (risc confirmat) sus, apoi Nerecoltat curent, apoi >6 luni. Plus subtitlu prioritate.
  // v0.7 - antetul unei sectiuni goale e gri, fara sageata si fara „click pentru detalii”: rosul ramane pentru
  // ce chiar trebuie facut (inainte „Nerecoltat in perioada curenta” era rosu si cu 0, iar clicul nu arata nimic)
  function _acSum(n,bg,fg,icon,title){
    return '<summary class="acs-psum" style="'+(n?'background:'+bg+';color:'+fg:'background:var(--bg);color:var(--txtL)')+'">'+
    '<span class="ac-plan-chev acs-pchev"'+(n?'':' style="visibility:hidden"')+'>'+ico('chevron-right','solo')+'</span>'+
    '<span class="acs-pico">'+(n?icon:'&#10003;')+'</span> '+title+
    '<span class="acs-pcnt" style="'+(n?'background:'+fg+';color:var(--onAccent)':'background:var(--brd);color:var(--txt)')+'">'+n+'</span>'+
    (n?'<span class="acs-phint">'+(isEN?'click to expand':'click pentru detalii')+'</span>':'')+
    '</summary>';
  }
  // 1.2 (grupul 3) - Section R - zonele hartii de risc intarziate fata de frecventa lor (prima: harta justifica planul), cu motivul scris
  // langa fiecare; apare doar cand harta are zone in structurile alese. Fara bife: o zona nu e o combinatie tip × sectie.
  if(zones&&zones.length){
    const late=zones.filter(z=>z._st.state==='late'),hiLate=late.some(z=>z.level==='inalt'),nof=zones.filter(z=>z._st.state==='none'&&z._st.freq!=='eveniment').length;
    h+=_acPlanDet('R')+
      _acSum(late.length,hiLate?'var(--c-alarm-bg)':'var(--c-warn-bg)',hiLate?'var(--c-alarm)':'var(--c-warn-ink)',icoDot(hiLate?'alarm':'warn'),'<span class="acs-f1">'+(isEN?'Risk zones overdue — from the risk map':'Zone de risc intarziate — dupa Harta de risc')+'<span class="acs-pprio">'+(isEN?'(sampling frequency passed)':'(frecventa de recoltare depasita)')+'</span></span>')+
      '<div class="acs-pbody">';
    if(!late.length)h+='<div class="acs-pnone">'+(isEN?'All zones with a sampling frequency are up to date':'Toate zonele cu frecventa de recoltare sunt la zi')+'</div>';
    else late.forEach(function(z){var lv=riskLevel(z.level);
      h+='<div class="ac-plan-item ac-risk-item"><strong>'+esc(z.zone||'')+' — '+esc(rSec(z.section))+'</strong> <span class="bdg '+lv.bdg+'">'+esc(riskLabel(z.level))+'</span><div class="ac-plan-sub">'+esc(riskReason(z,isEN))+'</div></div>'});
    if(nof)h+='<div class="acs-pnone">'+(isEN?nof+(nof===1?' zone has':' zones have')+' no sampling frequency chosen.':roNum(nof,'zone nu au','zona nu are')+' frecventa de recoltare aleasa.')+'</div>';
    h+='<div class="acs-pfoot"><button class="btn bo bsm" onclick="_acOpenRiskMap()">'+ico('map-pin')+(isEN?'Open the risk map':'Deschide Harta de risc')+'</button></div></div></details>';
  }
  // Section B - Cu neconformitati (PRIORITATE 1: risc confirmat, re-testare obligatorie)
  h+=_acPlanDet('B')+
    _acSum(planB.length,'var(--c-warn-bg)','var(--c-warn-ink)',icoDot('warn'),'<span class="acs-f1">'+(isEN?'Non-conformities — retest needed':'Cu neconformitati — re-testare necesara')+'<span class="acs-pprio">'+(isEN?'(priority — confirmed risk)':'(prioritate — risc confirmat)')+'</span></span>')+
    '<div class="acs-pbody">';
  if(planB.length===0) h+='<div class="acs-pnone">'+(isEN?'No non-conformities':'Fara neconformitati')+'</div>';
  else{window._planItemIdx=idx;h+=_renderPlanGroup(planB,'neconformitate',isEN);idx=window._planItemIdx}
  h+='</div></details>';

  // Section A - Nerecoltat in perioada curenta (PRIORITATE 2: risc potential, conform plan)
  h+=_acPlanDet('A')+
    _acSum(planA.length,'var(--c-alarm-bg)','var(--c-alarm)',icoDot('alarm'),'<span class="acs-f1">'+(isEN?'Not sampled in current period':'Nerecoltat in perioada curenta')+' ('+qLabel+')</span>')+
    '<div class="acs-pbody">';
  if(planA.length===0) h+='<div class="acs-pnone">'+(isEN?'All combinations tested!':'Toate combinatiile testate!')+'</div>';
  else{
    var noteA=isEN?'Not sampled in '+qLabel:'Nerecoltat in '+qLabel;
    planA.forEach(function(p){p._note=noteA});
    window._planItemIdx=idx;h+=_renderPlanGroup(planA,'nerecoltat',isEN);idx=window._planItemIdx;
  }
  h+='</div></details>';

  // Section C - Nerecoltat de >6 luni
  h+=_acPlanDet('C')+
    _acSum(planCFiltered.length,'var(--c-warn-bg)','var(--c-warn-ink)',icoDot('warn'),'<span class="acs-f1">'+(isEN?'Not sampled in >6 months':'Nerecoltat de >6 luni')+'</span>')+
    '<div class="acs-pbody">';
  if(planCFiltered.length===0) h+='<div class="acs-pnone">'+(isEN?'No old gaps':'Fara lacune vechi')+'</div>';
  else{window._planItemIdx=idx;h+=_renderPlanGroup(planCFiltered,'vechi',isEN);idx=window._planItemIdx}
  h+='</div></details>';

  const totalItems=planA.length+planB.length+planCFiltered.length;
  if(totalItems>0){
    h+='<div class="acs-pfoot">';
    h+='<button class="btn bp" onclick="saveAutoPlanning()">'+(isEN?'Add the plan to the Calendar':'Pune planificarea in Calendar')+'</button></div>';
  }
  return h;
}

function renderPlanItem(idx,ptName,secName,tagClass,subText,isEN){
  let h='<div class="ac-plan-item"><label><input type="checkbox" id="acp-'+idx+'" onchange="togglePlanDates('+idx+')"> <strong>'+esc(ptName)+' — '+esc(secName)+'</strong> <span class="ac-plan-tag '+tagClass+'">'+(isEN?({neconformitate:'non-compliance',nerecoltat:'not sampled',vechi:'overdue'}[tagClass]||tagClass):tagClass)+'</span></label>';
  h+='<span id="acpok-'+idx+'" '+(isEN?'class="acs-pok" style="display:none">&#10003; Planned</span></div>':'class="acs-pok" style="display:none">&#10003; Planificat</span></div>');
  h+='<div class="ac-plan-sub">'+subText+'</div>';
  h+='<div class="ac-plan-dates" id="acpd-'+idx+'" style="display:none">';
  h+='<div><label>'+(isEN?'Start date':'Data planificata')+'</label><br><input type="date" id="acps-'+idx+'"></div>';
  h+='<div><label>'+(isEN?'Deadline':'Termen')+'</label><br><input type="date" id="acpe-'+idx+'"></div>';
  h+='<div class="acs-psave"><button class="btn bs bsm" onclick="saveOnePlanItem('+idx+')" title="'+(isEN?'Save this to Calendar':'Salveaza in Calendar')+'">'+ico('calendar')+(isEN?'Save':'Salveaza')+'</button></div>';
  h+='</div>';
  h+='<input type="hidden" id="acpm-'+idx+'" value="'+esc(ptName)+' — '+esc(secName)+'">';
  return h;
}

function togglePlanDates(idx){
  const cb=document.getElementById('acp-'+idx);
  const dates=document.getElementById('acpd-'+idx);
  if(cb&&dates){dates.style.display=cb.checked?'flex':'none'}
}

async function saveAutoPlanning(){
  const isEN=CFG.lang==='en';
  let cnt=0;
  let idx=0;
  while(true){
    const cb=document.getElementById('acp-'+idx);
    if(!cb)break;
    if(cb.checked){
      const meta=document.getElementById('acpm-'+idx)?.value||'';
      const dateStart=document.getElementById('acps-'+idx)?.value||'';
      const dateEnd=document.getElementById('acpe-'+idx)?.value||'';
      if(meta){
        await pt('events',{
          title:(isEN?'Sampling: ':'Recoltare: ')+meta,
          date:dateStart||todayISO(),
          date_end:dateEnd||'',
          category:'autocontrol',
          all_day:true,
          notes:(isEN?'Auto-generated from sampling plan':'Generat automat din planificarea recoltarii')
        });
        cnt++;
      }
    }
    idx++;
  }
  if(cnt>0){alert((isEN?cnt+' events saved to Calendar.':cnt+' evenimente salvate in Calendar.'));render()}
  else alert(isEN?'Check at least one item.':'Bifeaza cel putin un element.');
}
async function saveOnePlanItem(idx){
  const isEN=CFG.lang==='en';
  const meta=document.getElementById('acpm-'+idx)?.value||'';
  const dateStart=document.getElementById('acps-'+idx)?.value||'';
  const dateEnd=document.getElementById('acpe-'+idx)?.value||'';
  if(!meta)return;
  if(!dateStart){alert(isEN?'Please set a date.':'Seteaza o data.');return}
  await pt('events',{
    title:(isEN?'Sampling: ':'Recoltare: ')+meta,
    date:dateStart,date_end:dateEnd||'',
    category:'autocontrol',all_day:true,
    notes:(isEN?'Auto-generated from sampling plan':'Generat automat din planificarea recoltarii')
  });
  // Visual feedback
  const ok=document.getElementById('acpok-'+idx);if(ok)ok.style.display='inline';
  const dates=document.getElementById('acpd-'+idx);if(dates)dates.style.opacity='0.5';
  showToast((isEN?'Event saved for ':'Eveniment salvat pentru ')+dateStart);
}

// 0.38 (P2) - campurile de filtrare ale tabelului de probe (in randul cu perioada)
function _acFilterFieldsHTML(isEN){
  let h='';
  h+='<div class="fg"><label>'+(isEN?'Registration No.':'Nr. inregistrare')+'</label><input id="ac-f-reg" type="search" value="'+esc(_autoProbeFilters.reg||'')+'" placeholder="'+(isEN?'e.g. 1234':'ex: 1234')+'" oninput="_autoProbeFilters.reg=this.value;_autoPage=0;_renderKeepFocus()"></div>';
  h+='<div class="fg"><label>'+(isEN?'Ward':'Sectie')+'</label><select onchange="_autoProbeFilters.sec=this.value;_autoPage=0;render()"><option value="">'+(isEN?'All':'Toate')+'</option>'+_acSecOpts(_autoProbeFilters.sec)+'</select></div>';
  h+='<div class="fg"><label>'+(isEN?'Sample Type':'Tip Proba')+'</label><select onchange="_autoProbeFilters.type=this.value;_autoPage=0;render()"><option value="">'+(isEN?'All':'Toate')+'</option>'+optsId(CFG.probe_types,_autoProbeFilters.type)+'</select></div>';
  h+='<div class="fg"><label>'+(isEN?'Result':'Rezultat')+'</label><select onchange="_autoProbeFilters.result=this.value;_autoPage=0;render()"><option value="">'+(isEN?'All':'Toate')+'</option><option value="conform"'+ (_autoProbeFilters.result==='conform'?' selected':'')+(isEN?'>Compliant</option><option value="neconform"':'>Conforme</option><option value="neconform"')+(_autoProbeFilters.result==='neconform'?' selected':'')+(isEN?'>Non-compliant</option></select></div>':'>Neconforme</option></select></div>');
  h+=(isEN?'<div class="fg"><label>'+esc(cpv('authorities.publicHealthDir'))+'</label><select onchange="_autoProbeFilters.dsp=this.value;_autoPage=0;render()">':'<div class="fg"><label>'+esc(phDir('l'))+'</label><select onchange="_autoProbeFilters.dsp=this.value;_autoPage=0;render()">')+
    '<option value="">'+(isEN?'All':'Toate')+'</option>'+   // 0.38 (P3) - eticheta campului spune deja ce e
    '<option value="yes"'+(_autoProbeFilters.dsp==='yes'?' selected':'')+'>'+(isEN?'Only with '+esc(cpv('authorities.publicHealthDir')):'Doar cu '+esc(phDir('n')))+'</option>'+
    '<option value="no"'+(_autoProbeFilters.dsp==='no'?' selected':'')+'>'+(isEN?'Only without '+esc(cpv('authorities.publicHealthDir')):'Doar fara '+esc(phDir('n')))+'</option>'+
  '</select></div>';
  // v13.33/34 - single type=date input + buton mic × pentru clear (vizibil doar cand are valoare).
  function _dtCell(field,label){
    var val=_autoProbeFilters[field]||'';
    var clr=val?'<button class="ac-dclr" onclick="_clearAutoDateFilter(\''+field+'\')" title="'+(isEN?'Clear':'Sterge')+'">&times;</button>':'';
    return '<div class="fg"><label>'+label+'</label><div class="acs-dwrap"><input class="acs-f1" type="date" min="2000-01-01" max="2099-12-31" value="'+val+'" oninput="_handleAutoDateInput(this,\''+field+'\')" onblur="_handleAutoDateBlur(this,\''+field+'\')">'+clr+'</div></div>';
  }
  h+=_dtCell('dateFrom',isEN?'From':'De la');
  h+=_dtCell('dateTo',isEN?'To':'Pana la');
  return h;
}
// 0.38 (P2) - filtrele si sortarea tabelului de probe; `rec` (doar editia EU, cardul „NC recurente”) = probele neconforme din combinatiile recurente
function _acFilterSort(data,allData){
  let filtered=data.slice();
  if(_autoProbeFilters.reg){var _rq=_regNorm(_autoProbeFilters.reg);filtered=filtered.filter(r=>_regNorm(r.reg_number).indexOf(_rq)>=0)}
  if(_autoProbeFilters.sec)filtered=filtered.filter(r=>r.section===_autoProbeFilters.sec);
  if(_autoProbeFilters.type)filtered=filtered.filter(r=>r.probe_type===_autoProbeFilters.type);
  if(_autoProbeFilters.result)filtered=filtered.filter(r=>r.result===_autoProbeFilters.result);
  if(_autoProbeFilters.dsp==='yes')filtered=filtered.filter(r=>r.dsp_parallel===true);
  else if(_autoProbeFilters.dsp==='no')filtered=filtered.filter(r=>!r.dsp_parallel);
  if(_autoProbeFilters.dateFrom)filtered=filtered.filter(r=>r.date&&r.date>=_autoProbeFilters.dateFrom);
  if(_autoProbeFilters.dateTo)filtered=filtered.filter(r=>r.date&&r.date<=_autoProbeFilters.dateTo);

  // Sort
  const sc=_autoSort.col,sd=_autoSort.dir==='asc'?1:-1;
  filtered.sort((a,b)=>{
    let va,vb;
    if(sc==='date'){va=a.date||'';vb=b.date||''}
    else if(sc==='type'){va=rProbe(a.probe_type);vb=rProbe(b.probe_type)}
    else if(sc==='section'){va=rSec(a.section);vb=rSec(b.section)}
    else if(sc==='result'){va=a.result;vb=b.result}
    else if(sc==='reg'){
      // v13.25 - sortare numerica nr inregistrare. Extrage prima secventa de cifre din "1234/2025" -> 1234. Fallback string daca egale/lipsa.
      var ea=String(a.reg_number||'').match(/\d+/),eb=String(b.reg_number||'').match(/\d+/);
      var na=ea?parseInt(ea[0]):-1,nb=eb?parseInt(eb[0]):-1;
      va=na;vb=nb;
      // tie-break alfabetic complet
      if(na===nb){va=a.reg_number||'';vb=b.reg_number||''}
    }
    else if(sc==='organism'){va=a.organism||'';vb=b.organism||''}
    else if(sc==='dsp'){va=a.dsp_parallel?1:0;vb=b.dsp_parallel?1:0}
    else{va=a.date||'';vb=b.date||''}
    return va<vb?-sd:va>vb?sd:0;
  });

  if(_autoProbeFilters.rec){var _rk=_acRecurringKeys(allData);filtered=filtered.filter(r=>r.result==='neconform'&&_rk.has(r.probe_type+'|||'+r.section))}
  return filtered;
}
// 0.38 (P2) - tabelul de probe, paginat sus si jos (0.37 A); ambele editii
function _acTableHTML(filtered,allData,isEN){
  let h='';
  const _acDspCol=(allData||[]).some(r=>r.dsp_parallel);
  const sc=_autoSort.col,sd=_autoSort.dir==='asc'?1:-1;
  // Pagination
  const totalPages=Math.max(1,Math.ceil(filtered.length/AC_PAGE_SIZE));
  if(_autoPage>=totalPages)_autoPage=totalPages-1;
  const pageData=filtered.slice(_autoPage*AC_PAGE_SIZE,(_autoPage+1)*AC_PAGE_SIZE);
  const sortArr=function(col){return '<span class="ac-sort-arrow">'+(sc===col?(sd===1?'&#9650;':'&#9660;'):'&#9670;')+'</span>'};

  // 0.37 (A) - aceeasi paginare si deasupra tabelului (cerut de user dupa testul cu colegele: cu 50 de randuri pe pagina, butoanele
  // de jos nu se vedeau fara derulare); acelasi bloc, aceeasi functie setAutoPage.
  h+=_acPagHTML(filtered.length,totalPages,isEN);
  h+='<div class="acs-scroll">';
  if(filtered.length===0){
    h+='<div class="es"><p>'+(_autoProbeFilters.reg?(isEN?'No sample has this registration number in the selected period.':'Nicio proba cu acest nr. de inregistrare in perioada aleasa.'):(isEN?'No samples match the filters.':'Nicio proba nu corespunde filtrelor.'))+'</p></div>';
  } else {
    h+='<table class="dt"><thead><tr>'+
      '<th>#</th>'+
      '<th class="ac-sortable" onclick="setAutoSort(\'date\')">'+(isEN?'Sample Date':'Data Recoltare')+sortArr('date')+'</th>'+
      '<th class="ac-sortable" onclick="setAutoSort(\'reg\')">'+(isEN?'Reg. No.':'Nr. Inreg.')+sortArr('reg')+'</th>'+
      '<th class="ac-sortable" onclick="setAutoSort(\'type\')">'+(isEN?'Sample Type':'Tip Proba')+sortArr('type')+'</th>'+
      '<th class="ac-sortable" onclick="setAutoSort(\'section\')">'+(isEN?'Ward':'Sectie')+sortArr('section')+'</th>'+
      '<th class="ac-sortable" onclick="setAutoSort(\'result\')">'+(isEN?'Result':'Rezultat')+sortArr('result')+'</th>'+
      // v0.8 - coloana DSP apare doar cand anul are probe prelucrate si cu DSP (filtrul ramane oricum)
      (!_acDspCol?'':(isEN?'<th class="ac-sortable" onclick="setAutoSort(\'dsp\')">'+esc(cpv('authorities.publicHealthDir')):'<th class="ac-sortable" onclick="setAutoSort(\'dsp\')">'+esc(phDir('l')))+sortArr('dsp')+'</th>')+
      '<th class="ac-sortable" onclick="setAutoSort(\'organism\')">'+(isEN?'Sample details':'Detalii proba')+sortArr('organism')+'</th>'+
      '<th>'+(isEN?'Actions':'Actiuni')+'</th>'+
    '</tr></thead><tbody>';
    pageData.forEach((r,i)=>{
      const rowNum=_autoPage*AC_PAGE_SIZE+i+1;
      // v14.17 - randul la care duce un click din matrice; culorile din paleta (0.32), nu fundalul cu rezerva hex din CPIAAM
      h+='<tr id="ac-row-'+esc(r.id)+'"><td>'+rowNum+'</td>'+
        '<td>'+esc(fmtDate(r.date))+'</td>'+
        '<td class="acs-xs">'+esc(r.reg_number||'—')+'</td>'+
        '<td>'+esc(rProbe(r.probe_type))+'</td>'+
        '<td>'+esc(rSec(r.section))+'</td>'+
        '<td>'+(r.result==='conform'?(isEN?'<span class="bdg bdg-g">Compliant</span>':'<span class="bdg bdg-g">Conform</span>'):(isEN?'<span class="bdg bdg-r">Non-compliant</span>':'<span class="bdg bdg-r">Neconform</span>'))+'</td>'+
        (!_acDspCol?'':'<td>'+(r.dsp_parallel?(isEN?'<span class="bdg bdg-b" title="Sample also processed in parallel by '+esc(cpv('authorities.publicHealthDir'))+'">&#10003; '+esc(cpv('authorities.publicHealthDir'))+'</span>':'<span class="bdg bdg-b" title="Proba prelucrata si cu '+esc(phDir('n'))+' in paralel">&#10003; '+esc(phDir('l'))+'</span>'):'<span class="acs-mut">—</span>')+'</td>')+
        '<td class="acs-xs">'+(r.organism?(esc(r.organism)+(r.ufc_count?' ('+esc(r.ufc_count)+' UFC)':'')):esc(r.details||r.notes||'—'))+(r.details&&r.organism?'<br><span class="acs-mut">'+esc(r.details)+'</span>':'')+(r.notes&&(r.organism||r.details)?'<br><span class="acs-mut">'+esc(r.notes)+'</span>':'')+'</td>'+   // 0.38 (P1, A13) - observatiile si cand proba are germen / detalii
        '<td class="act"><button onclick="editAuto('+_jsArg(r.id)+')">&#9998;</button><button onclick="delRec(\'autocontrol\','+_jsArg(r.id)+')">'+ico('trash-2','solo')+'</button></td></tr>';
    });
    h+='</tbody></table>';
  }
  h+='</div>';

  // Pagination controls
  h+=_acPagHTML(filtered.length,totalPages,isEN);

  return h;
}
// Butoanele de paginare ale tabelului de probe (sus si jos, 0.37 A); nimic sub o pagina.
// v14.27 (CPIAAM, 0.39 R) - acelasi pager si pentru listele ATP / Proteine si UV ale editiei RO: pagina curenta, functia care o schimba si
// unitatea sunt parametri (implicit tabelul de probe: _autoPage, setAutoPage, „probe”). Scheletul editiei EU (0.38 P3) da unitatea familiei.
function _acPagHTML(n,totalPages,isEN,page,setter,unitRo,unitEn){
  var h='',pg=page==null?_autoPage:page,fn=setter||'setAutoPage';
  if(n>AC_PAGE_SIZE){
    h+='<div class="ac-pag">';
    h+='<span>'+(isEN?'Page':'Pagina')+' '+(pg+1)+'/'+totalPages+' ('+n+' '+(isEN?(unitEn||'samples'):(unitRo||'probe'))+')</span>';
    h+='<div class="acs-pag">';
    h+='<button onclick="'+fn+'(0)"'+ (pg===0?' disabled':'')+'>&#171;</button>';
    h+='<button onclick="'+fn+'('+(pg-1)+')"'+(pg===0?' disabled':'')+'>&#8249;</button>';
    h+='<button onclick="'+fn+'('+(pg+1)+')"'+(pg>=totalPages-1?' disabled':'')+'>&#8250;</button>';
    h+='<button onclick="'+fn+'('+(totalPages-1)+')"'+(pg>=totalPages-1?' disabled':'')+'>&#187;</button>';
    h+='</div></div>';
  }
  return h;
}

// ═══ Edit / Save / CSV (logica neschimbata) ═══
// Autocontrol germeni predefiniti (pentru neconform)
// Values are saved into records (organism).
// 0.40 M4 (D6c) - lista oferita e in limba interfetei (_seedEn; editia RO ramane pe limba ei pana la M7), dar un germen salvat in
// cealalta limba e recunoscut (potrivire normalizata, ambele liste): apare ales in lista, nu ca „text liber”. Valoarea salvata ramane
// cea introdusa.
const AUTO_GERMENI_EN=['Staphylococcus spp.','Pseudomonas spp.','Enterobacter spp.','Coliforms','E. coli','Klebsiella spp.','Moulds / Fungi','Bacillus spp.'];
const AUTO_GERMENI_RO=['Staphylococcus spp.','Pseudomonas spp.','Enterobacter spp.','Coliformi','E. coli','Klebsiella spp.','Mucegaiuri / Fungi','Bacillus spp.'];
function autoGermeni(){return _seedEn()?AUTO_GERMENI_EN:AUTO_GERMENI_RO}
function autoGermKnown(o){if(!o)return false;var n=_seedNorm(o);return AUTO_GERMENI_EN.concat(AUTO_GERMENI_RO).some(function(g){return _seedNorm(g)===n})}
function autoDateChanged(){
  // 0.36 - la tastare, campul nu se mai rescrie (_autoFixYear trece in autoDateBlur); luna si trimestrul doar cu anul intreg
  var inp=document.getElementById('f-auto-dt');
  const dt=inp?.value;if(!dt||_dateIncomplete(dt))return;
  const d=new Date(dt);if(isNaN(d))return;
  const mo=d.getMonth()+1,q=Math.ceil(mo/3);
  const selMo=document.getElementById('f-auto-mo');if(selMo)selMo.value=mo;
  const selQ=document.getElementById('f-auto-q');if(selQ)selQ.value=q;
}
// 0.36 - la iesirea din camp: anul scurt se corecteaza (26 -> 2026, v13.28), apoi luna si trimestrul
function autoDateBlur(){
  var inp=document.getElementById('f-auto-dt');if(inp)_autoFixYear(inp);
  autoDateChanged();
}
// v13.33 - handler pentru input-urile date din filtru autocontrol probe.
// Aplica filtrul DOAR cand anul are >=4 cifre (parseInt >= 1000) pentru a evita re-render in mijlocul tastarii.
// Daca user inca scrie anul (ex 20 din 2026), nu intervenim.
function _handleAutoDateInput(input,field){
  var v=input.value||'';
  if(v){
    var p=v.split('-');
    if(p.length===3 && parseInt(p[0],10)<1000) return; // an incomplet, asteptam
  }
  if(_autoProbeFilters[field]===v) return;
  _autoProbeFilters[field]=v;
  _autoPage=0;
  render();
}
// onblur fallback - daca user iese cu an scurt (0026), aplica _autoFixYear si commit.
function _handleAutoDateBlur(input,field){
  _autoFixYear(input);
  var v=input.value||'';
  if(_autoProbeFilters[field]===v) return;
  _autoProbeFilters[field]=v;
  _autoPage=0;
  render();
}
// v13.34 - sterge filtrul data (DE LA / PANA LA) la click pe butonul ×
function _clearAutoDateFilter(field){
  if(!_autoProbeFilters[field])return;
  _autoProbeFilters[field]='';
  _autoPage=0;
  render();
}
// v13.28 - auto-fix year cu 2 cifre. Browser-ul accepta "12/05/0022" tasted manual fara a corecta.
// Detectam an < 100 si adaugam 2000 (0022 -> 2022).
function _autoFixYear(input){
  if(!input||!input.value)return;
  var parts=input.value.split('-');
  if(parts.length!==3)return;
  var y=parseInt(parts[0]);
  if(isNaN(y)||y>=1000)return;
  // Year cu 1-3 cifre - corectie automata la 2000+
  // 22 -> 2022, 0026 -> 2026, 100 -> 2100 (clamped la max 2099)
  var fixed=y<100?(y+2000):(y<1000?y+1000:y);
  if(fixed>2099)fixed=2099;
  parts[0]=String(fixed).padStart(4,'0');
  input.value=parts.join('-');
}
function autoResChanged(){
  const res=document.getElementById('f-auto-res')?.value;
  const wrap=document.getElementById('f-auto-nc-wrap');if(wrap)wrap.style.display=res==='neconform'?'block':'none';
}
async function editAuto(id){
  const isEN=CFG.lang==='en';
  let r=id?(await ga('autocontrol')).find(x=>x.id===id):{year:A.year,month:new Date().getMonth()+1,result:'conform',quarter:Math.ceil((new Date().getMonth()+1)/3)};
  if(id&&r)_editRemember('autocontrol',r);   // v13.98
  if(!r)r={year:A.year,month:new Date().getMonth()+1,result:'conform',quarter:1};
  // Germen dropdown options
  const _ag=autoGermeni(),_agKnown=autoGermKnown(r.organism),_agOther=_agKnown&&_ag.indexOf(r.organism)<0;
  const germOpts='<option value="">— '+(isEN?'Select pathogen':'Selecteaza germen')+' —</option>'+
    (_agOther?'<option value="'+esc(r.organism)+'" selected>'+esc(r.organism)+'</option>':'')+   // 0.40 M4: salvat in cealalta limba
    _ag.map(g=>'<option value="'+g+'"'+(r.organism===g?' selected':'')+'>'+g+'</option>').join('')+
    '<option value="__custom"'+(r.organism&&!_agKnown?' selected':'')+(isEN?'>Other (free text)</option>':'>Altul (text liber)</option>');
  const orgCustom=r.organism&&!_agKnown?r.organism:'';
  openM(id?(isEN?'Edit Sample':'Editare Proba'):(isEN?'New Sample':'Proba Noua'),
    '<div class="fr"><div class="fg"><label>'+(isEN?'Sample Type':'Tip proba')+'</label><select id="f-auto-tp">'+optsId(CFG.probe_types,r.probe_type)+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Ward':'Sectie')+'</label><select id="f-auto-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div></div>'+
    '<div class="fr3"><div class="fg"><label>'+(isEN?'Sample Date':'Data recoltare')+'</label><input type="date" id="f-auto-dt" value="'+esc(r.date||'')+'" onchange="autoDateChanged()" onblur="autoDateBlur()"></div>'+
    '<div class="fg"><label>'+(isEN?'Quarter':'Trimestru')+'</label><select id="f-auto-q">'+[1,2,3,4].map(q=>'<option value="'+q+'" '+(r.quarter===q?'selected':'')+(isEN?'>Q':'>T')+q+'</option>').join('')+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Month':'Luna')+'</label><select id="f-auto-mo">'+moOpts(r.month)+'</select></div></div>'+
    '<div class="fg"><label>'+(isEN?'Registration No.':'Nr. inregistrare')+'</label><input id="f-auto-reg" value="'+esc(r.reg_number||'')+'" placeholder="'+(isEN?'e.g. 1234/2025':'ex: 1234/2025')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Sample Details':'Detalii proba')+'</label><input id="f-auto-det" value="'+esc(r.details||'')+'" placeholder="'+(isEN?'e.g. bed room 3, faucet, left wall':'ex: pat salon 3, robinet chiuveta proceduri, perete stang')+'"></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Result':'Rezultat')+'</label><select id="f-auto-res" onchange="autoResChanged()"><option value="conform" '+(r.result==='conform'?'selected':'')+(isEN?'>Compliant</option><option value="neconform" ':'>Conform</option><option value="neconform" ')+(r.result==='neconform'?'selected':'')+(isEN?'>Non-compliant</option></select></div>':'>Neconform</option></select></div>')+
    (isEN?'<div class="fg"><label>'+esc(cpv('authorities.publicHealthDir'))+'</label><select id="f-auto-dsp"><option value="false" ':'<div class="fg"><label>'+esc(phDir('l'))+'</label><select id="f-auto-dsp"><option value="false" ')+(!r.dsp_parallel?'selected':'')+(isEN?'>No</option><option value="true" ':'>Nu</option><option value="true" ')+(r.dsp_parallel?'selected':'')+(isEN?'>Yes</option></select></div></div>':'>Da</option></select></div></div>')+
    '<div id="f-auto-nc-wrap" style="display:'+(r.result==='neconform'?'block':'none')+'">'+
      (isEN?'<div class="fr"><div class="fg"><label>CFU count</label><input type="number" id="f-auto-ufc" value="':'<div class="fr"><div class="fg"><label>Nr. UFC</label><input type="number" id="f-auto-ufc" value="')+esc(r.ufc_count||'')+(isEN?'" min="0" placeholder="Colony-forming units"></div>':'" min="0" placeholder="Unitati formatoare de colonii"></div>')+
      '<div class="fg"><label>'+(isEN?'Pathogen':'Germen identificat')+'</label><select id="f-auto-org" onchange="var c=document.getElementById(\'f-auto-org-custom\');if(c)c.style.display=this.value===\'__custom\'?\'block\':\'none\'">'+germOpts+'</select>'+
      '<input id="f-auto-org-custom" value="'+esc(orgCustom)+'" placeholder="'+(isEN?'Pathogen name...':'Nume germen...')+'" style="margin-top:4px;display:'+(r.organism&&!_agKnown?'block':'none')+'"></div></div>'+
      '<div class="fg"><label>'+(isEN?'Non-conformity details':'Neconformitati detaliate')+'</label><textarea id="f-auto-nc" rows="2" placeholder="'+(isEN?'Describe non-conformities...':'Descrie neconformitatile...')+'">'+esc(r.nc_details||'')+'</textarea></div>'+
    '</div>'+
    '<div class="fg"><label>'+(isEN?'Notes':'Observatii')+'</label><textarea id="f-auto-n" rows="2">'+esc(r.notes||'')+'</textarea></div>',
  '<button class="btn bo" onclick="safeCloseM()">'+(isEN?'Cancel':'Anuleaza')+'</button>'+(!id?'<button class="btn bo" onclick="saveAutoAndNew()">'+(isEN?'Save and add another':'Salveaza si adauga alta')+'</button>':'')+
  '<button class="btn bp" onclick="saveAuto('+_jsArg(id||null)+')">'+(isEN?'Save':'Salveaza')+'</button>');
  setTimeout(()=>{addDatePreview('f-auto-dt');attachDirtyTracking();
  },50);
}
async function _collectAutoRec(id){
  const mc=document.getElementById('mdc');
  const v=s=>{const el=mc.querySelector('#'+s);return el?el.value:''};
  const orgSel=v('f-auto-org');const orgCustom=v('f-auto-org-custom').trim();
  const organism=orgSel==='__custom'?orgCustom:(orgSel||'');
  const rec={year:yearOfDate(v('f-auto-dt'),A.year),quarter:+v('f-auto-q'),month:+v('f-auto-mo'),date:v('f-auto-dt'),probe_type:v('f-auto-tp'),section:v('f-auto-sec'),result:v('f-auto-res'),organism:organism,dsp_parallel:v('f-auto-dsp')==='true',notes:v('f-auto-n').trim(),details:v('f-auto-det').trim(),reg_number:v('f-auto-reg').trim()};
  if(rec.result==='neconform'){rec.nc_details=(mc.querySelector('#f-auto-nc')?.value||'').trim();rec.ufc_count=+v('f-auto-ufc')||null}
  if(!rec.probe_type||!rec.section){alert(_M('Completeaza tipul si sectia.'));return null}
  if(id)rec.id=id;return rec;
}
async function saveAuto(id){
  const rec=await _collectAutoRec(id);if(!rec)return;
  if(id&&!(await _editCheckConflict('autocontrol',id)))return;   // v13.98
  await pt('autocontrol',rec);logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' QC sample — '+rSec(rec.section):(id?'Editat':'Adaugat')+' proba autocontrol — '+rSec(rec.section));toastSaved();closeM();render();
}
async function saveAutoAndNew(){
  const rec=await _collectAutoRec(null);if(!rec)return;
  await pt('autocontrol',rec);logActivity(CFG.lang==='en'?'Added QC sample — '+rSec(rec.section):'Adaugat proba autocontrol — '+rSec(rec.section));
  toastSaved(true);   // 1.3 (2): lipsea confirmarea la „Salveaza si adauga alta”
  // v13.27 - pastreaza ACELASI nr inregistrare (cazul tipic: pe un buletin sunt 4-5 probe diferite cu acelasi nr).
  // Restul campurilor comune se pastreaza ca user-ul nu retasteaza la fiecare proba din serie.
  const keep={probe_type:rec.probe_type,section:rec.section,date:rec.date,quarter:rec.quarter,month:rec.month,dsp_parallel:rec.dsp_parallel,reg_number:rec.reg_number||''};
  closeM();render();
  setTimeout(()=>{editAuto(null);setTimeout(()=>{const mc=document.getElementById('mdc');if(!mc)return;const s=(id,val)=>{const el=mc.querySelector('#'+id);if(el)el.value=val};s('f-auto-tp',keep.probe_type);s('f-auto-sec',keep.section);s('f-auto-dt',keep.date);s('f-auto-q',keep.quarter);s('f-auto-mo',keep.month);s('f-auto-dsp',String(!!keep.dsp_parallel));s('f-auto-reg',keep.reg_number)},100)},100);
}
// v13.62 - exportul scrie acum si anul, nr. de inregistrare si neconformitatile detaliate, care
// lipseau din CSV si se pierdeau definitiv la un ciclu export\u2192import. Numele sectiei e cel din
// CONFIGURARE, nu cel afisat: rSec trece prin _secDisplayName, care prefixeaza \u201ECab." / \u201ESpZi",
// iar importul nu mai recunostea numele si scria textul afisat in campul `section` \u2014 proba
// disparea din matricea de acoperire si din filtre, desi in tabel arata la fel.
function expAutoCSV(){ga('autocontrol').then(d=>{const rows=d.filter(r=>r.year===A.year);if(!rows.length){alert(_M('Nimic de exportat.'));return}
  const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  const secName=id=>{const s=(CFG.sections||[]).find(x=>x.id===id);return s?sn(s):(id||'')};
  const ptName=id=>{const p=(CFG.probe_types||[]).find(x=>x.id===id);return p?sn(p):(id||'')};
  const head=['An','Trimestru','Luna','Data','Tip Proba','Sectie','Rezultat','Germen','UFC','Detalii','DSP','Nr. inregistrare','Neconformitati','Obs'];
  const csv='\uFEFF'+head.join(',')+'\n'+rows.map(r=>[r.year||A.year,r.quarter||'',r.month||'',r.date||'',
    ptName(r.probe_type),secName(r.section),r.result||'',r.organism||'',r.ufc_count==null?'':r.ufc_count,
    r.details||'',r.dsp_parallel?'Da':'Nu',r.reg_number||'',r.nc_details||'',r.notes||''].map(q).join(',')).join('\n');
  saveAs(new Blob([csv],{type:'text/csv;charset=utf-8'}),'Autocontrol_'+A.year+'.csv')})}

// Importul avea 7 linii si niciun `try`: un fisier strain trecea prin `cols.length<6` si iesea
// \u201E0 probe importate." \u2014 mesaj cu ton de succes; randurile sarite nu se numarau; anul se forta
// pe cel din toolbar; iar un re-import al aceluiasi fisier dubla tacit toate probele.
// 1.0 G5-a - luna unei probe din CSV: coloana „Luna” (1-12), altfel luna din data citita (AAAA-LL-ZZ), altfel 0
// (proba se salveaza pe luna 1, ca pana acum). O luna in afara 1-12 nu se citeste.
function acCsvMonth(luna,dataIso){
  const m=parseInt(luna,10);if(m>=1&&m<=12)return m;
  const d=/^\d{4}-(\d{2})-\d{2}$/.exec(dataIso||'');return d?parseInt(d[1],10):0}
// 1.0 G5-a - mesajul „alti ani” numara probele (pana la 1.0 numara anii: 2 probe din 2025 ieseau „1 probe”).
// counts = Map an -> numarul de probe.
function acCsvOtherYearsText(counts,isEN){
  if(!counts||!counts.size)return '';
  let n=0;counts.forEach(v=>{n+=v});const ani=[...counts.keys()].sort().join(', ');
  return isEN?'\n\nNote: '+n+' samples belong to other years ('+ani+'). Change the year in the top bar to see them.':'\n\nAtentie: '+n+' probe apartin altor ani ('+ani+'). Schimba anul din bara de sus ca sa le vezi.'}
function impAutoCSV(){const inp=document.createElement('input');inp.type='file';inp.accept='.csv,.txt';inp.onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  let t;try{t=await f.text()}catch(err){alert(_Mf('Nu pot citi fisierul: {e}',{e:(err&&err.message?err.message:err)}));return}
  const lines=t.split(/\r?\n/).filter(l=>l.trim());
  if(lines.length<2){alert(_M('Fisierul este gol sau contine doar antetul \u2014 nu am ce importa.'));return}
  const first=lines[0].replace(/^\uFEFF/,'');
  const sep=(first.split(';').length>first.split(',').length)?';':',';
  const hdr=_csvSplit(first,sep).map(h=>h.toLowerCase());
  const has=function(){for(var k=0;k<arguments.length;k++){var n=arguments[k];var i=hdr.findIndex(function(h){return h.indexOf(n)>=0});if(i>=0)return i}return -1};
  const ci={year:hdr.findIndex(h=>h==='an'||h==='anul'||h==='year'),
    q:has('trimestru'),mo:has('luna'),date:has('data'),pt:has('tip proba','tip_proba','proba'),
    sec:has('sectie','sec\u0163ie','sec\u021Bie'),res:has('rezultat'),org:has('germen'),ufc:has('ufc'),
    det:has('detalii'),dsp:has('dsp'),reg:has('inregistrare','nr. inreg'),nc:has('neconformit'),notes:has('obs')};
  if(ci.pt<0||ci.sec<0||ci.res<0){
    alert(_M('Antetul fisierului nu este recunoscut.\n\nColoane obligatorii: Tip Proba, Sectie, Rezultat.\n\nCel mai simplu: exporta intai din aplicatie, cu butonul „Descarca lista (CSV)”, si foloseste acel fisier ca model.'));
    return;
  }
  const existing=(await ga('autocontrol')).filter(r=>r.year===A.year).length;
  if(existing&&!confirm(_Mf('Exista deja {n} probe inregistrate pe anul {y}.',{n:existing,y:A.year})+(CFG.lang==='en'?'\n\nThe import ADDS them \u2014 it does not replace them and does not detect duplicates.\nIf you have already imported this file, the samples will be duplicated.\n\nContinue?':'\n\nImportul le ADAUGA \u2014 nu inlocuieste si nu detecteaza duplicate.\nDaca ai importat deja acest fisier, probele se vor dubla.\n\nContinui?')))return;
  // Potrivim si pe numele afisat, ca sa mearga si fisierele exportate cu versiunile vechi.
  const findBy=(arr,nm)=>(arr||[]).find(x=>sn(x)===nm)||(arr||[]).find(x=>_secDisplayName(x)===nm);
  let cnt=0,skip=0,dBad=0,dBadEx='';const otherYears=new Map();   // 1.0 G5-a: an -> numarul de probe   // 1.0 G2-b (K3): probele cu data din fisier necitita
  for(let i=1;i<lines.length;i++){
    const c=_csvSplit(lines[i],sep);
    const get=idx=>(idx>=0&&idx<c.length)?String(c[idx]||'').trim():'';
    const ptNm=get(ci.pt),secNm=get(ci.sec);
    if(!ptNm&&!secNm){skip++;continue}
    // v13.96 (G-58) - data se normalizeaza (un CSV re-salvat din Excel vine „05.03.2026"), iar anul vine
    // din data proprie cand fisierul nu are coloana „An", nu din bara de sus.
    const _dIso=(typeof parseDateISO==='function')?parseDateISO(get(ci.date)):null;
    const mo=acCsvMonth(get(ci.mo),_dIso);   // 1.0 G5-a: fara coloana „Luna” (sau goala), luna vine din data probei
    // 1.0 G2-b (K3) - o data necitita (imposibila, ambigua, text) nu se mai salveaza ca text brut: proba intra fara data si se numara in mesaj
    if(!_dIso&&get(ci.date)){dBad++;if(!dBadEx)dBadEx=get(ci.date)}
    const yr=ci.year>=0?(parseInt(get(ci.year),10)||yearOfDate(_dIso,A.year)):yearOfDate(_dIso,A.year);
    if(yr!==A.year)otherYears.set(yr,(otherYears.get(yr)||0)+1);
    const ufcRaw=get(ci.ufc);
    await pt('autocontrol',{year:yr,
      quarter:parseInt(get(ci.q),10)||(mo?Math.ceil(mo/3):1),month:mo||1,date:(_dIso||''),
      probe_type:(findBy(CFG.probe_types,ptNm)||{}).id||ptNm,
      section:(findBy(CFG.sections,secNm)||{}).id||secNm,
      result:get(ci.res).toLowerCase().indexOf('neconform')>=0?'neconform':'conform',
      organism:get(ci.org),ufc_count:ufcRaw===''?null:parseLocalNum(ufcRaw),
      details:get(ci.det),dsp_parallel:get(ci.dsp).toLowerCase()==='da',
      reg_number:get(ci.reg),nc_details:get(ci.nc),notes:get(ci.notes)});
    cnt++;
  }
  alert(_Mf('{c} probe importate.',{c:cnt})+
    (skip?'\n'+_Mf('{s} randuri sarite (fara tip de proba si fara sectie).',{s:skip}):'')+
    (dBad===1?'\n'+_Mf('O proba fara data citita („{ex}”: data imposibila sau care nu e o data), salvata fara data.',{ex:dBadEx}):dBad?'\n'+_Mf('{n} probe fara data citita (de exemplu „{ex}”: data imposibila sau care nu e o data), salvate fara data.',{n:dBad,ex:dBadEx}):'')+   // 1.0 G2-b (K3)
    acCsvOtherYearsText(otherYears,CFG.lang==='en'));
  render()};inp.click()}

// ── Autocontrol Excel (cerinta 3) ──
async function genAutoExcel(){
  var isEN=CFG.lang==='en';
  const y=A.year,au=(await ga('autocontrol')).filter(r=>r.year===y).sort((a,b)=>a.month-b.month);
  if(au.length===0){alert(_Mf('Nicio proba autocontrol pentru {y}.',{y:y}));return}
  const wb=XLSX.utils.book_new();
  // Sheet 1: Date brute
  const raw=isEN?[['Quarter','Month','Date','Sample Type','Ward','Result','Organism','CFU','Details',cpv('authorities.publicHealthDir'),'Notes']]:[['Trimestru','Luna','Data','Tip Proba','Sectie','Rezultat','Germen','UFC','Detalii',phDir('l'),'Observatii']];
  au.forEach(r=>raw.push([r.quarter||Math.ceil(r.month/3),MO[r.month-1]||r.month,r.date||'',rProbe(r.probe_type),rSec(r.section),r.result==='conform'?(isEN?'Compliant':'Conform'):(isEN?'Non-compliant':'Neconform'),r.organism||'',r.ufc_count||'',r.details||'',r.dsp_parallel?(isEN?'Yes':'Da'):(isEN?'No':'Nu'),r.notes||'']));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(raw),isEN?'Raw Data':'Date Brute');
  // Sheet 2: Pivot pe tipuri
  const byType={};au.forEach(r=>{const tn=rProbe(r.probe_type);if(!byType[tn])byType[tn]={t:0,c:0,nc:0};byType[tn].t++;r.result==='conform'?byType[tn].c++:byType[tn].nc++});
  const pivT=isEN?[['Sample Type','Total','Compliant','Non-compliant','% Compliance']]:[['Tip Proba','Total','Conforme','Neconforme','% Conformitate']];
  Object.entries(byType).sort((a,b)=>b[1].t-a[1].t).forEach(([t,d])=>pivT.push([t,d.t,d.c,d.nc,d.t>0?Math.round(d.c/d.t*1000)/10+'%':'—']));
  pivT.push(['TOTAL',au.length,au.filter(p=>p.result==='conform').length,au.filter(p=>p.result==='neconform').length,fp(au.filter(p=>p.result==='conform').length,au.length)]);
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(pivT),isEN?'Pivot by Type':'Pivot Tipuri');
  // Sheet 3: Pivot pe sectii
  const bySec={};au.forEach(r=>{const sn=rSec(r.section);if(!bySec[sn])bySec[sn]={t:0,c:0,nc:0};bySec[sn].t++;r.result==='conform'?bySec[sn].c++:bySec[sn].nc++});
  const pivS=isEN?[['Ward','Total','Compliant','Non-compliant','% Compliance']]:[['Sectie','Total','Conforme','Neconforme','% Conformitate']];
  Object.entries(bySec).sort((a,b)=>b[1].t-a[1].t).forEach(([s,d])=>pivS.push([s,d.t,d.c,d.nc,d.t>0?Math.round(d.c/d.t*1000)/10+'%':'—']));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(pivS),isEN?'Pivot by Ward':'Pivot Sectii');
  XLSX.writeFile(wb,(isEN?'Microbiological_QC_':'Autocontrol_')+y+'.xlsx');
}

// ═══════════════════════════════════════════════════════════════
// v13.57 — HARTA PUNCTELOR SI ZONELOR DE RISC
// Cerinta a noului ordin. Harta e documentul care JUSTIFICA planul de autocontrol:
// de aceea sta ca tab in modulul Autocontrol, nu intr-un modul separat — zona cu risc
// inalt cere frecventa mai mare de recoltare.
// Stocare: store-ul ipc_registry, kind='risc'.
// ═══════════════════════════════════════════════════════════════
const RISK_LEVELS=[
  {v:'inalt',  ro:'Inalt',  en:'High',   color:'var(--c-alarm)', bdg:'bdg-r'},
  {v:'mediu',  ro:'Mediu',  en:'Medium', color:'var(--c-warn-ink)', bdg:'bdg-a'},
  {v:'scazut', ro:'Scazut', en:'Low',    color:'var(--c-ok)', bdg:'bdg-g'}
];
function riskLevel(v){return RISK_LEVELS.find(function(x){return x.v===v})||RISK_LEVELS[2]}
function riskLabel(v){var l=riskLevel(v);return (CFG.lang==='en')?l.en:l.ro}
// 1.2 (comparatia cu CPIAAM 14.27, grupul 3, aprobat de user la 14.12.2026) - harta de risc legata de planificare. Frecventa de recoltare se
// alege dintr-o lista (`freq_code`); textul liber de pana acum (`frequency`) ramane, ca precizare. O inregistrare veche fara `freq_code` isi
// citeste frecventa din text, la afisare (primul cuvant recunoscut; nimic nu se scrie), si o spune („citit din text”); la prima editare
// lista vine aleasa cu ce s-a citit, iar Salveaza o scrie. Intervalele (zile): lunar 31, trimestrial 92, semestrial 183, anual 366;
// „dupa eveniment” nu are interval, deci nu intarzie niciodata.
const RISK_FREQ=[
  {v:'lunar',ro:'Lunar',en:'Monthly',days:31},
  {v:'trimestrial',ro:'Trimestrial',en:'Quarterly',days:92},
  {v:'semestrial',ro:'Semestrial',en:'Every 6 months',days:183},
  {v:'anual',ro:'Anual',en:'Yearly',days:366},
  {v:'eveniment',ro:'Dupa eveniment',en:'After an event',days:null}
];
// cuvintele recunoscute in textul vechi; castiga cel care apare primul (la aceeasi pozitie, primul din lista: „six-monthly” e semestrial)
const _RISK_FREQ_RE=[
  ['semestrial',/\b(semestrial\w*|six-?monthly|6-?monthly|half-?yearly|every 6 months|la 6 luni)/i],
  ['trimestrial',/\b(trimestrial\w*|quarterly|la 3 luni|every 3 months)/i],
  ['lunar',/\b(lunar\w*|monthly)/i],
  ['anual',/\b(anual\w*|annual\w*|yearly)/i],
  ['eveniment',/\b(dupa eveniment|after an event)/i]
];
function riskFreqOf(r){
  if(r&&r.freq_code&&RISK_FREQ.some(function(f){return f.v===r.freq_code}))return {v:r.freq_code,inferred:false};
  var t=String(r&&r.frequency||''),best=null;
  _RISK_FREQ_RE.forEach(function(p){var m=p[1].exec(t);if(m&&(!best||m.index<best.i))best={v:p[0],i:m.index}});
  return best?{v:best.v,inferred:true}:null;
}
function riskFreqLabel(v,isEN){var f=RISK_FREQ.find(function(x){return x.v===v});return f?(isEN?f.en:f.ro):''}
// textul frecventei in Word: frecventa aleasa si precizarea; o inregistrare veche, textul ei, ca pana acum
function riskFreqText(r,isEN){
  var fq=riskFreqOf(r);
  if(!fq||fq.inferred)return r.frequency||'—';
  return riskFreqLabel(fq.v,isEN)+(r.frequency?' — '+r.frequency:'');
}
// starea unei zone azi: ultima proba MICROBIOLOGICA din sectia zonei (orice tip de proba, orice an, fara date din viitor) fata de intervalul
// frecventei. 'late' = nicio proba sau mai veche decat intervalul; 'ok' = in interval; 'none' = fara frecventa sau „dupa eveniment”.
// micro = inregistrarile store-ului autocontrol, today = miezul noptii de azi (todayStart()). Pura.
function riskZoneState(r,micro,today){
  var fq=riskFreqOf(r),f=fq&&RISK_FREQ.find(function(x){return x.v===fq.v});
  var o={state:'none',freq:fq?fq.v:'',inferred:!!(fq&&fq.inferred),last:'',days:null,limit:f&&f.days||null};
  if(!f||!f.days)return o;
  var lastD=null;
  (micro||[]).forEach(function(x){if(x.section!==r.section||!x.date)return;var d=parseDate(x.date);if(d&&d<=today&&(!lastD||d>lastD))lastD=d});
  if(lastD){o.last=dateISO(lastD);o.days=Math.round((today-lastD)/864e5)}
  o.state=(!lastD||o.days>f.days)?'late':'ok';
  return o;
}
// zonele hartii din sectiile date (secs: lista de sectii; null = toate), cu starea lor; intarziatele primele, apoi dupa nivelul de risc
// si dupa cat au depasit intervalul (fara nicio proba = cel mai mult; fara frecventa = la urma)
function riskZones(zones,micro,secs,today){
  var ids=secs?new Set(secs.map(function(s){return s.id})):null,ord={inalt:0,mediu:1,scazut:2};
  return (zones||[]).filter(function(r){return r.kind==='risc'&&(!ids||ids.has(r.section))}).map(function(r){
    var st=riskZoneState(r,micro,today);return Object.assign({},r,{_st:st});
  }).sort(function(a,b){
    var sa=a._st.state==='late'?0:1,sb=b._st.state==='late'?0:1;if(sa!==sb)return sa-sb;
    var d=(ord[a.level]===undefined?3:ord[a.level])-(ord[b.level]===undefined?3:ord[b.level]);if(d)return d;
    var ov=function(z){return z._st.state==='none'?-1e9:z._st.days===null?1e9:z._st.days-(z._st.limit||0)};return ov(b)-ov(a);
  });
}
// motivul scris langa o zona: frecventa, ultima proba din sectie si intervalul
function riskReason(z,isEN){
  var s=z._st,fl=riskFreqLabel(s.freq,isEN);
  if(s.state==='none')return s.freq==='eveniment'?fl:(isEN?'No sampling frequency chosen':'Fara frecventa de recoltare aleasa');
  if(!s.last)return fl+(isEN?': no microbiological sample in the ward':': nicio proba microbiologica in sectie');
  return fl+(isEN?': last sample in the ward '+s.days+(s.days===1?' day':' days')+' ago, on '+fmtDate(s.last)+' (interval: '+s.limit+' days)'
    :': ultima proba in sectie acum '+roNum(s.days,'zile','zi')+', pe '+fmtDate(s.last)+' (intervalul: '+roNum(s.limit,'zile')+')');
}
// numaratoarea pe un nivel de risc: la zi, intarziate, fara frecventa (none, in afara de „dupa eveniment”)
function riskLevelCount(list,level){
  var o={n:0,ok:0,late:0,nofreq:0,event:0};
  list.forEach(function(z){if(z.level!==level)return;o.n++;if(z._st.state==='ok')o.ok++;else if(z._st.state==='late')o.late++;else if(z._st.freq==='eveniment')o.event++;else o.nofreq++});
  return o;
}
function _acOpenRiskMap(){_autoType='home';_autoTab='risc';render()}
var _riskFilterSec='';

// 1.0+ J6a (sistemul J) - Harta de risc: cardul plin „Risc inalt” (aprobat de user la 04.12.2026); stilurile paginii pe clase acs-* (styles.css, „J6a”)
async function renderAutoTab4(isEN){
  var all=(await ga('ipc_registry')).filter(function(r){return r.kind==='risc'});
  // 1.2 (grupul 3) - starea fiecarei zone azi (frecventa fata de ultima proba microbiologica din sectie)
  var micro=await ga('autocontrol'),stOf={};
  riskZones(all,micro,null,todayStart()).forEach(function(z){stOf[z.id]=z});
  var hiC=riskLevelCount(Object.keys(stOf).map(function(k){return stOf[k]}),'inalt');
  var rows=_riskFilterSec?all.filter(function(r){return r.section===_riskFilterSec}):all;
  rows=rows.slice().sort(function(a,b){
    var ord={inalt:0,mediu:1,scazut:2};
    var d=(ord[a.level]===undefined?3:ord[a.level])-(ord[b.level]===undefined?3:ord[b.level]);
    if(d)return d;
    return (rSec(a.section)||'').localeCompare(rSec(b.section)||'');
  });

  var byLevel={inalt:0,mediu:0,scazut:0};
  all.forEach(function(r){if(byLevel[r.level]!==undefined)byLevel[r.level]++});
  var secAcoperite=new Set(all.map(function(r){return r.section}).filter(Boolean)).size;

  var h='<div class="ib inf">'+(isEN
    ? 'The risk map lists the risk zones and critical points per ward, with the sampling frequency each one requires. It is the document that justifies the autocontrol plan.'
    : 'Harta punctelor si zonelor de risc listeaza zonele si punctele critice pe sectii, cu nivelul de risc si frecventa de recoltare pe care o cere fiecare. Este documentul care justifica planul de autocontrol.')+'</div>';

  h+='<div class="kg acs-kgm">'+
    '<div class="kc'+kcState('n')+' k-main">'+kcIco('gauge')+'<div class="kl">'+(isEN?'High risk':'Risc inalt')+'</div><div class="kv">'+byLevel.inalt+'</div>'+
      (hiC.n?'<div class="ks">'+_riskOkLateTxt(hiC,isEN)+'</div>':'')+'</div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('gauge')+'<div class="kl">'+(isEN?'Medium risk':'Risc mediu')+'</div><div class="kv">'+byLevel.mediu+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('gauge')+'<div class="kl">'+(isEN?'Low risk':'Risc scazut')+'</div><div class="kv">'+byLevel.scazut+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('building')+'<div class="kl">'+(isEN?'Wards covered':'Sectii acoperite')+'</div><div class="kv">'+secAcoperite+'</div>'+
      (isEN?'<div class="ks">of ':'<div class="ks">din ')+(CFG.sections||[]).length+'</div></div>'+
  '</div>';

  h+='<div class="ac-filters acs-rbar">'+
    '<select class="acs-sel" onchange="_riskFilterSec=this.value;render()">'+
      '<option value="">'+(isEN?'All wards':'Toate sectiile')+'</option>'+secOptsGrouped(_riskFilterSec)+'</select>'+
    (_riskFilterSec?'<button class="btn bo bsm" onclick="_riskFilterSec=\'\';render()">'+(isEN?'Clear filters':'Scoate filtrele')+'</button>':'')+
    '<div class="acs-f1"></div>'+
    '<button class="btn bw bsm" onclick="genRiskMapWord()">'+ico('file-text')+(isEN?'Download map (Word)':'Descarca harta (Word)')+'</button>'+
    '<button class="btn bp" onclick="editRiskPoint()">+ '+(isEN?'Add risk point':'Adauga punct de risc')+'</button>'+
  '</div>';

  h+='<div class="pn"><div class="pb acs-scroll">';
  if(!rows.length){
    h+='<div class="es"><p>'+(isEN?'No risk point recorded yet.':'Niciun punct de risc inregistrat'+(_riskFilterSec?' pentru sectia selectata':'')+'.')+'</p>'+
      '<button class="btn bp" onclick="editRiskPoint()">'+(isEN?'Add the first risk point':'Adauga primul punct de risc')+'</button></div>';
  }else{
    h+='<table class="dt"><thead><tr><th class="acs-w150">'+(isEN?'Ward / Structure':'Sectie / Structura')+'</th>'+
      '<th>'+(isEN?'Zone / critical point':'Zona / punct critic')+'</th>'+
      '<th class="acs-w90">'+(isEN?'Risk':'Risc')+'</th>'+
      '<th class="acs-w130">'+(isEN?'Sampling frequency':'Frecventa recoltare')+'</th>'+
      '<th>'+(isEN?'Control measures':'Masuri de control')+'</th>'+
      '<th class="acs-w95">'+(isEN?'Reviewed':'Revizuit')+'</th>'+
      '<th class="acs-w70"></th></tr></thead><tbody>';
    rows.forEach(function(r){
      var lv=riskLevel(r.level);
      h+='<tr><td>'+esc(rSec(r.section))+'</td>'+
        '<td><b>'+esc(r.zone||'')+'</b>'+(r.points?'<div class="acs-sub">'+esc(r.points)+'</div>':'')+'</td>'+
        '<td><span class="bdg '+lv.bdg+'">'+esc(riskLabel(r.level))+'</span></td>'+
        '<td class="acs-sm">'+_riskFreqCell(r,stOf[r.id],isEN)+'</td>'+
        '<td class="acs-sm">'+esc(r.measures||'—')+'</td>'+
        '<td class="acs-sm">'+(r.reviewed_date?esc(fmtDate(r.reviewed_date)):'<span class="acs-mut">—</span>')+'</td>'+
        '<td class="act"><button onclick="editRiskPoint('+_jsArg(r.id)+(isEN?')" title="Edit">&#9998;</button>':')" title="Editeaza">&#9998;</button>')+
        '<button onclick="delRiskPoint('+_jsArg(r.id)+(isEN?')" title="Delete">'+ico('trash-2','solo')+'</button></td></tr>':')" title="Sterge">'+ico('trash-2','solo')+'</button></td></tr>');
    });
    h+='</tbody></table>';
  }
  h+='</div></div>';
  return h;
}

// 1.2 (grupul 3) - celula „Frecventa” din tabelul hartii: frecventa aleasa (sau citita din text, spus), precizarea, apoi starea de azi
function _riskFreqCell(r,z,isEN){
  var fq=riskFreqOf(r),st=z&&z._st,h='';
  if(!fq)h=esc(r.frequency||'—');
  else{
    h='<b>'+esc(riskFreqLabel(fq.v,isEN))+'</b>'+(fq.inferred?' <span class="acs-mut">'+(isEN?'(read from the text)':'(citit din text)')+'</span>':'');
    if(r.frequency&&r.frequency.trim().toLowerCase()!==riskFreqLabel(fq.v,isEN).toLowerCase())h+='<div class="acs-sub">'+esc(r.frequency)+'</div>';
  }
  if(st&&st.state==='late')h+='<div class="acs-risk-late">'+icoDot('alarm')+(isEN?'Overdue':'Intarziat')+' — '+(st.last?(isEN?'last sample '+esc(fmtDate(st.last)):'ultima proba '+esc(fmtDate(st.last))):(isEN?'no sample in the ward':'nicio proba in sectie'))+'</div>';
  else if(st&&st.state==='ok')h+='<div class="acs-sub">'+(isEN?'Up to date — last sample ':'La zi — ultima proba ')+esc(fmtDate(st.last))+'</div>';
  return h;
}
// „3 la zi · 1 intarziata” (si „2 fara frecventa”) pentru un nivel de risc
function _riskOkLateTxt(c,isEN){
  var p=[isEN?c.ok+' up to date':c.ok+' la zi',isEN?c.late+' overdue':roNum(c.late,'intarziate','intarziata')];
  if(c.nofreq)p.push(isEN?c.nofreq+' without a frequency':c.nofreq+' fara frecventa');
  return p.join(' · ');
}
// precizarea din dialog: textul vechi, in afara de cazul in care spune exact frecventa citita din el („lunar”), care e acum in lista
function _riskDetail(r,fq,isEN){var t=String(r.frequency||'');return fq&&fq.inferred&&RISK_FREQ.some(function(f){return f.v===fq.v&&[f.ro,f.en].some(function(x){return x.toLowerCase()===t.trim().toLowerCase()})})?'':t}
async function editRiskPoint(id){
  var isEN=CFG.lang==='en';
  var all=await ga('ipc_registry');
  var r=id?all.find(function(x){return x.id===id}):null;if(r)_editRemember('ipc_registry',r);   // v13.98
  if(!r)r={kind:'risc',section:'',zone:'',points:'',level:'mediu',frequency:'',measures:'',reviewed_date:todayISO(),notes:''};
  var fq=riskFreqOf(r),fqOpts='<option value="">—</option>'+RISK_FREQ.map(function(f){return '<option value="'+f.v+'"'+(fq&&fq.v===f.v?' selected':'')+'>'+(isEN?f.en:f.ro)+'</option>'}).join('');
  var lvOpts=RISK_LEVELS.map(function(l){return '<option value="'+l.v+'"'+(l.v===r.level?' selected':'')+'>'+(isEN?l.en:l.ro)+'</option>'}).join('');
  openM(id?(isEN?'Edit risk point':'Editare punct de risc'):(isEN?'New risk point':'Punct de risc nou'),
    '<div class="fr"><div class="fg"><label>'+(isEN?'Ward / Structure':'Sectie / Structura')+'</label>'+
      '<select id="f-rk-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Risk level':'Nivel de risc')+'</label><select id="f-rk-lv">'+lvOpts+'</select></div></div>'+
    '<div class="fg"><label>'+(isEN?'Zone':'Zona')+'</label><input id="f-rk-zone" value="'+esc(r.zone||'')+'" placeholder="'+(isEN?'e.g. Operating theatre':'ex: Sala de operatie, Sala de pansamente, Camera de garda')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Critical points':'Puncte critice')+'</label>'+
      '<textarea id="f-rk-points" rows="2" placeholder="'+(isEN?'e.g. surgical table, ventilation filters':'ex: masa de operatie, filtre ventilatie, chiuveta de spalare chirurgicala')+'">'+esc(r.points||'')+'</textarea></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Sampling frequency':'Frecventa de recoltare')+'</label><select id="f-rk-fq">'+fqOpts+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Details (optional)':'Precizari (optional)')+'</label>'+
      '<input id="f-rk-freq" value="'+esc(_riskDetail(r,fq,isEN))+'" placeholder="'+(isEN?'e.g. air sampling after any work on the filters':'ex: aeromicroflora dupa fiecare interventie la filtre')+'"></div></div>'+
    '<div class="fg"><label>'+(isEN?'Control measures':'Masuri de control')+'</label>'+
      '<textarea id="f-rk-meas" rows="2" placeholder="'+(isEN?'e.g. terminal cleaning after each case':'ex: curatenie terminala dupa fiecare interventie, rotatie biocide, control ATP')+'">'+esc(r.measures||'')+'</textarea></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Reviewed on':'Data revizuirii')+'</label><input type="date" id="f-rk-rev" value="'+esc(r.reviewed_date||'')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Notes':'Observatii')+'</label><input id="f-rk-n" value="'+esc(r.notes||'')+'"></div></div>',
    '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'+
    '<button class="btn bp" onclick="saveRiskPoint('+_jsArg(id||null)+')">'+T('btn_save')+'</button>');
  setTimeout(function(){if(typeof attachDirtyTracking==='function')attachDirtyTracking()},50);
}

async function saveRiskPoint(id){
  var mc=document.getElementById('mdc');
  var v=function(s){var el=(mc?mc.querySelector('#'+s):null)||document.getElementById(s);return el?el.value:''};
  var sec=v('f-rk-sec'); if(needSection(sec))return;
  var zone=v('f-rk-zone').trim(); if(!zone){alert(CFG.lang==='en'?'Fill in the zone.':'Completeaza zona.');return}
  var rec={kind:'risc',section:sec,zone:zone,points:v('f-rk-points').trim(),
    level:v('f-rk-lv')||'mediu',frequency:v('f-rk-freq').trim(),measures:v('f-rk-meas').trim(),
    reviewed_date:v('f-rk-rev'),notes:v('f-rk-n').trim()};
  var fqv=v('f-rk-fq');if(fqv)rec.freq_code=fqv;   // 1.2 (grupul 3) - frecventa aleasa din lista; textul ramane precizare
  if(id&&!(await _editCheckConflict('ipc_registry',id)))return;   // v13.98
  // Anul vine din data revizuirii; fara ea, ramane al inregistrarii (la editare) sau anul de azi,
  // nu anul din bara de sus. Campurile interne (_) ale inregistrarii existente se pastreaza.
  var old=id?(await ga('ipc_registry')).find(function(x){return x.id===id}):null;
  if(old)Object.keys(old).forEach(function(k){if(k.charAt(0)==='_')rec[k]=old[k]});
  rec.year=yearOfDate(rec.reviewed_date,old&&old.year?old.year:yearOfDate(todayISO()));
  if(id)rec.id=id;
  await pt('ipc_registry',rec);
  logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' risk point — '+rSec(sec)+' / '+zone:(id?'Editat':'Adaugat')+' punct de risc — '+rSec(sec)+' / '+zone);toastSaved();
  closeM();render();
}

async function delRiskPoint(id){
  if(!confirm(CFG.lang==='en'?'Delete this risk point?':'Stergi acest punct de risc?'))return;
  const u=[];await dl('ipc_registry',id,u);
  logActivity(CFG.lang==='en'?'Deleted risk point':'Sters punct de risc');
  await delDone(u);
}

async function genRiskMapWord(){
  var isEN=CFG.lang==='en';
  var all=(await ga('ipc_registry')).filter(function(r){return r.kind==='risc'});
  if(!all.length){alert(CFG.lang==='en'?'Nothing to export.':'Nu exista puncte de risc de exportat.');return}
  showGen(isEN?'Generating the risk map...':'Se genereaza harta de risc...');
  try{
    var Table=docx.Table, WidthType=docx.WidthType;
    var ord={inalt:0,mediu:1,scazut:2};
    var rows=all.slice().sort(function(a,b){
      var d=(ord[a.level]===undefined?3:ord[a.level])-(ord[b.level]===undefined?3:ord[b.level]);
      if(d)return d; return (rSec(a.section)||'').localeCompare(rSec(b.section)||'');
    });
    var W=[2200,2600,1100,1600,3000];
    var tblRows=[wTblHead(isEN?['Ward / Structure','Zone / critical points','Risk','Frequency','Control measures']:['Sectie / Structura','Zona / puncte critice','Risc','Frecventa','Masuri de control'],W)];
    rows.forEach(function(r,i){
      tblRows.push(wTblRow([rSec(r.section),
        (r.zone||'')+(r.points?' — '+r.points:''),
        riskLabel(r.level), riskFreqText(r,isEN), r.measures||'—'],W,i%2===1));
    });
    var byLevel={inalt:0,mediu:0,scazut:0};
    all.forEach(function(r){if(byLevel[r.level]!==undefined)byLevel[r.level]++});
    var children=[].concat(
      wCover(isEN?'MAP OF RISK POINTS AND ZONES':'HARTA PUNCTELOR SI ZONELOR DE RISC',CFG.hospital_name+' — '+A.year,WC.navy),
      [wH1(isEN?'SUMMARY':'SINTEZA'),
       wP((isEN?'Total risk points recorded: ':'Total puncte de risc inventariate: ')+all.length,{bold:true}),
       wP(isEN?'High risk: '+byLevel.inalt+'   |   Medium risk: '+byLevel.mediu+'   |   Low risk: '+byLevel.scazut:'Risc inalt: '+byLevel.inalt+'   |   Risc mediu: '+byLevel.mediu+'   |   Risc scazut: '+byLevel.scazut),
       wP((isEN?'Wards/structures covered: ':'Sectii/structuri acoperite: ')+new Set(all.map(function(r){return r.section}).filter(Boolean)).size+
          (isEN?' of ':' din ')+(CFG.sections||[]).length),
       wSp(120),
       wH1(isEN?'RISK MAP':'HARTA DE RISC'),
       new Table({rows:tblRows,width:{size:10500,type:WidthType.DXA}}),
       wSp(120),
       wP(isEN?'The map is reviewed annually or whenever there are changes in structure, circuits or risk profile.':'Harta se revizuieste anual sau ori de cate ori apar modificari de structura, circuite sau profil de risc.',{italic:true})],
      wSigBlock()
    );
    var doc=makeDoc(children,isEN?'Map of risk points and zones':'Harta punctelor si zonelor de risc',isEN?'Risk map':'HartaRisc',{landscape:true});
    await saveDocx(doc,(isEN?'Risk_Map_':'Harta_Risc_')+A.year+'.docx');
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}
