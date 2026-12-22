// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Statistici Spital — Hospital Activity Data
// ═════════════════════════════════════════════════════════════

// ═══ HELPER FUNCTIONS (global, used by rapoarte, deseuri, dashboard) ═══
// v13.53 - `internati` (numitor pentru rata de atac/100 internati) si `device_days` (numitor pentru
// ratele la 1000 zile-dispozitiv) sunt totaluri LUNARE, introduse ca om-zilele. Nu se urmareste niciun pacient.
function _emptyHAMonths(){return Array.from({length:12},function(){return {omzile:null,externati:null,internati:null,paturi_medii:null,device_days:{},sections:[]}})}

async function getHospitalActivity(year){
  var data=await ga('hospital_activity');
  var rec=data.find(function(r){return r.year===year});
  if(rec)return rec;
  // Return empty structure with paturi_medii fallback from CFG
  var empty={id:'ha_'+year,year:year,months:_emptyHAMonths()};
  // Fallback: calculate paturi_medii from CFG.sections weighted beds
  var totalBeds=getTotalWeightedBeds(year);
  if(totalBeds>0)empty.months.forEach(function(m){m.paturi_medii=totalBeds});
  return empty;
}

// 0.43 (T1, D8, D9) - gradul de ocupare al unei sectii pe lunile m1..m2: om-zilele sectiei (hospital_activity.months[].sections) / zilele-pat
// ale perioadei x 100. Zilele-pat = paturile sectiei pe fiecare zi a perioadei: fara perioade de paturi, `beds` x zilele (= getWeightedBeds x
// zilele); cu perioade de paturi (bed_periods), ponderarea lui getWeightedBeds facuta pe perioada, nu pe an (o sectie cu 20 de paturi in
// ianuarie–iunie si 40 in iulie–decembrie are 20 in T1, nu media anului 30); o zi fara perioada are 0 paturi, ca in getWeightedBeds.
// null fara paturi sau fara om-zile (o rata fara numitor e null, nu 0). Pragul de ocupare ridicata: BENCHMARKS.activity.occupancy_high.
// 0.43 (Z, limita de la T1) - `months` (optional) = lunile care intra: secOccupancy da doar lunile in care sectia are om-zile INTRODUSE
// (0 scris = masurat, intra; gol / null = iese), ca o luna necompletata sa nu coboare ocuparea.
function secBedDays(sec,year,m1,m2,months){
  if(!sec)return 0;
  if(months){var t=0;months.forEach(function(m){if(m>=m1&&m<=m2)t+=secBedDays(sec,year,m,m)});return t}
  var a=new Date(year,m1-1,1),b=new Date(year,m2,0),days=Math.round((b-a)/864e5)+1;
  var per=sec.bed_periods||[];if(per.length===0)return (+sec.beds||0)*days;
  var tot=0;per.forEach(function(p){var s=parseDM(p.start),e=parseDM(p.end);
    var ps=new Date(year,s.month-1,s.day),pe=new Date(year,e.month-1,e.day);
    var lo=ps>a?ps:a,hi=pe<b?pe:b,d=Math.round((hi-lo)/864e5)+1;if(d>0)tot+=d*(+p.beds||0)});
  return tot;
}
// secOccupancyDetail: {pct, n, of} — n = lunile cu om-zile introduse din cele `of` ale perioadei; pct null fara paturi sau fara nicio luna introdusa.
function _haEntered(v){return v!=null&&v!==''&&isFinite(+v)}
// 0.43 (N1) - valoarea unei casute din Statistici: un 0 scris se arata 0 (saveHA il salveaza 0, dar `v||''` il afisa gol); null / gol = casuta
// goala. Doar afisarea: cititorii (getOmZileForPeriod, ratele, deseuri.js, icd.js, aes.js) raman pe `if(v)` / > 0, deci 0 nu e numitor.
function _haVal(v){return _haEntered(v)?String(+v):''}
async function secOccupancyDetail(secId,year,m1,m2){
  var of=m2-m1+1,sec=(CFG.sections||[]).find(function(s){return s.id===secId});if(!sec)return {pct:null,n:0,of:of};
  var ha=await getHospitalActivity(year),omz=0,ms=[];
  for(var m=m1;m<=m2;m++){var mo=ha.months[m-1];var sd=mo&&(mo.sections||[]).find(function(x){return x.section_id===secId});if(sd&&_haEntered(sd.omzile)){omz+=+sd.omzile;ms.push(m)}}
  var bd=ms.length?secBedDays(sec,year,m1,m2,ms):0;
  return {pct:bd>0?omz/bd*100:null,n:ms.length,of:of};
}
async function secOccupancy(secId,year,m1,m2){return (await secOccupancyDetail(secId,year,m1,m2)).pct}
// 1.0 G3 (N2 ii; INVESTIGATIE_1.0.md §9 si §9.1, aprobate de user) - perioada ratei IAAM: lunile M(y) cu zile-pacient introduse (_haEntered: si un 0
// scris), in intervalul m1..m2, pana la luna de azi (yearLastMonth). Rata si comparatia cu anul anterior merg pe aceleasi luni M(y), in AMBII ani; o
// luna lipsa la mijloc iese din amandoi si se spune. Numarul de cazuri al anului ramane totalul, peste tot. Fara nicio luna introdusa: lunile
// m1..min(m2, luna de azi), ca pana la 1.0 (none = true; rata e oricum „—”).
// Intoarce {months, missing, none, label, end}: missing = lunile din interval fara zile-pacient (ale caror cazuri nu intra in rata).
async function haPeriod(y,m1,m2){
  m1=m1||1;m2=m2||12;var hi=Math.min(m2,yearLastMonth(y)),ha=await getHospitalActivity(y),months=[],missing=[];
  for(var m=m1;m<=hi;m++){var mo=ha.months[m-1];if(mo&&_haEntered(mo.omzile))months.push(m);else missing.push(m)}
  var none=!months.length;if(none){missing=[];for(var k=m1;k<=hi;k++)months.push(k)}
  return {months:months,missing:missing,none:none,label:haMonthsLabel(months),end:months.length?months[months.length-1]:hi};
}
// lunile ca intervale, prin periodLabel: [1..9] -> „ian–sep”; [1,2,4..9] -> „ian–feb, apr–sep”
function haMonthsLabel(ms){
  var out=[],a=null,b=null;(ms||[]).forEach(function(m){if(a!==null&&m===b+1){b=m;return}if(a!==null)out.push(periodLabel(a,b));a=b=m});
  if(a!==null)out.push(periodLabel(a,b));return out.join(', ');
}
// cazurile din lunile date (luna inregistrarii; un caz fara luna ramane in rata, ca pana acum)
function haInMonths(list,ms){var set={};(ms||[]).forEach(function(m){set[m]=1});return (list||[]).filter(function(r){var mm=+r.month;return !(mm>=1&&mm<=12)||!!set[mm]})}
// fraza cazurilor ramase in afara ratei si a comparatiei; '' cand nu sunt
function haOutsideNote(n,missing,y,isEN){
  if(!n||!missing||!missing.length)return '';var lb=haMonthsLabel(missing)+' '+y,one=missing.length===1;
  return isEN?(n===1?'1 case':n+' cases')+' in '+lb+(n===1?' is':' are')+' not in the rate or the comparison: patient-days are not entered for '+(one?'that month':'those months')+' yet.'
    :(n===1?'1 caz':n+' cazuri')+' din '+lb+' nu '+(n===1?'intra':'intra')+' in rata si in comparatie: zilele-pacient nu sunt introduse inca pentru '+(one?'acea luna':'acele luni')+'.';
}
async function getOmZileForPeriod(year,monthStart,monthEnd){
  var ha=await getHospitalActivity(year);
  var total=0;
  for(var m=monthStart;m<=monthEnd;m++){
    var mo=ha.months[m-1];
    if(mo&&mo.omzile)total+=+mo.omzile;
  }
  return total;
}

async function getExternatiForPeriod(year,monthStart,monthEnd){
  var ha=await getHospitalActivity(year);
  var total=0;
  for(var m=monthStart;m<=monthEnd;m++){
    var mo=ha.months[m-1];
    if(mo&&mo.externati)total+=+mo.externati;
  }
  return total;
}

// v13.53 - numitori noi ceruti de OMS: pacienti internati si zile-dispozitiv.
async function getInternatiForPeriod(year,monthStart,monthEnd){
  var ha=await getHospitalActivity(year);
  var total=0;
  for(var m=monthStart;m<=monthEnd;m++){
    var mo=ha.months[m-1];
    if(mo&&mo.internati)total+=+mo.internati;
  }
  return total;
}
// devId lipsa → suma pe TOATE dispozitivele configurate
async function getDeviceDaysForPeriod(year,monthStart,monthEnd,devId){
  var ha=await getHospitalActivity(year);
  var total=0;
  for(var m=monthStart;m<=monthEnd;m++){
    var mo=ha.months[m-1];if(!mo||!mo.device_days)continue;
    if(devId){if(mo.device_days[devId])total+=+mo.device_days[devId]}
    else Object.keys(mo.device_days).forEach(function(k){if(mo.device_days[k])total+=+mo.device_days[k]});
  }
  return total;
}
// Rata la 1000 zile-dispozitiv. Returneaza null cand numitorul lipseste (nu 0 — ar minti).
function rate1000(numarator,zileDispozitiv){
  if(!zileDispozitiv||zileDispozitiv<=0)return null;
  return Math.round((numarator/zileDispozitiv)*1000*100)/100;
}
// Incidenta la 100 externati (numitorul cerut explicit de noul OMS)
function ratePer100(numarator,numitor){
  if(!numitor||numitor<=0)return null;
  return Math.round((numarator/numitor)*100*100)/100;
}

// ═══ v13.53 — Setul de indicatori cerut de noul OMS ═══
// Toate ratele returneaza null cand numitorul lipseste — NU 0, care ar fi o afirmatie falsa.
// Data de referinta a cazului pentru incadrarea pe luna: confirmarea, altfel debutul, altfel luna raportarii.
function _indCaseMonth(r){
  var d=r.date_confirmed||r.date_symptom_onset||r.date_admission||'';
  if(d&&d.length>=7){var m=parseInt(d.substring(5,7),10);if(m>=1&&m<=12)return m}
  return r.month||null;
}
async function computeOMSIndicators(year,iaCases){
  var ia=(iaCases||[]).filter(function(r){return r.year===year});
  // cazurile infirmate NU intra in indicatorii de incidenta
  var conf=ia.filter(function(r){return r.classification!=='infirmat'});
  var devTypes=CFG.device_day_types||[];
  var out={year:year,total:conf.length,anual:{},trimestre:[],sectii:[],dispozitive:[],mrsa:{}};

  // ── ANUAL ──
  var extAn=await getExternatiForPeriod(year,1,12);
  var intAn=await getInternatiForPeriod(year,1,12);
  var omzAn=await getOmZileForPeriod(year,1,12);
  out.anual={
    cazuri:conf.length,
    externati:extAn,internati:intAn,omzile:omzAn,
    incidenta100Externati:ratePer100(conf.length,extAn),
    rata1000ZilePacient:null
  };
  // 1.0 G3 (N2 ii): rata anuala pe lunile cu zile-pacient (haPeriod), cu numarul ei; cazuri ramane totalul anului. haNote = fraza cazurilor in afara.
  var _hp=await haPeriod(year,1,12),_confR=_hp.none?conf:haInMonths(conf,_hp.months),_miss={};_hp.missing.forEach(function(m){_miss[m]=1});
  out.anual.rata1000ZilePacient=rate1000(_confR.length,omzAn);out.anual.cazuriRata=_confR.length;
  out.anual.perRata=(_hp.none||(!_hp.missing.length&&_hp.months.length===12))?'':_hp.label;
  out.anual.haNote=haOutsideNote(conf.filter(function(r){return !!_miss[+r.month]}).length,_hp.missing,year,CFG.lang==='en');
  // rata de atac MRSA / 100 internati
  var mrsaCases=conf.filter(function(r){
    return (r.germeni||[]).some(function(g){return g.mdr==='MRSA'})||String(r.mdr)==='MRSA';
  });
  out.mrsa={cazuri:mrsaCases.length,internati:intAn,rataAtac100Internati:ratePer100(mrsaCases.length,intAn)};

  // ── TRIMESTRIAL (cerut explicit: lunar, trimestrial, anual) ──
  for(var q=1;q<=4;q++){
    var m1=(q-1)*3+1,m2=q*3;
    var cq=conf.filter(function(r){var m=_indCaseMonth(r);return m&&m>=m1&&m<=m2});
    var extQ=await getExternatiForPeriod(year,m1,m2);
    var omzQ=await getOmZileForPeriod(year,m1,m2);
    out.trimestre.push({q:q,cazuri:cq.length,externati:extQ,
      incidenta100Externati:ratePer100(cq.length,extQ),
      rata1000ZilePacient:rate1000(cq.length,omzQ)});
  }

  // ── PER SECTIE (numitorii per sectie exista in ha.months[].sections) ──
  var ha=await getHospitalActivity(year);
  var bySec={};
  conf.forEach(function(r){var s=r.section_attribution||r.section;if(!s)return;bySec[s]=(bySec[s]||0)+1});
  (CFG.sections||[]).forEach(function(s){
    var extS=0,omzS=0;
    (ha.months||[]).forEach(function(mo){
      var sd=(mo&&mo.sections||[]).find(function(x){return x.section_id===s.id});
      if(sd){if(sd.externati)extS+=+sd.externati;if(sd.omzile)omzS+=+sd.omzile}
    });
    var c=bySec[s.id]||0;
    if(c===0&&extS===0&&omzS===0)return; // sectii fara nimic — nu le listez
    out.sectii.push({id:s.id,nume:rSec(s.id),cazuri:c,externati:extS,omzile:omzS,
      incidenta100Externati:ratePer100(c,extS),rata1000ZilePacient:rate1000(c,omzS)});
  });
  out.sectii.sort(function(a,b){return b.cazuri-a.cazuri});

  // ── RATE ASOCIATE DISPOZITIVULUI (1000 zile-dispozitiv) ──
  // Numaratorul: cazurile care au dispozitivul respectiv bifat la factori de risc SAU la dispozitive invazive.
  // v0.14 - si doar infectiile localizarii dispozitivului (ITU / pneumonie / bacteriemie pe CVC): iaamDeviceSiteOk.
  for(var di=0;di<devTypes.length;di++){
    var dev=devTypes[di];
    var zile=await getDeviceDaysForPeriod(year,1,12,dev.id);
    var needle=String(dev.name||'').toLowerCase().split('(')[0].trim();
    var nCaz=conf.filter(function(r){
      if(!iaamDeviceSiteOk(r,dev.id))return false;
      var pool=[].concat(r.invasive_devices||[],r.risk_factors||[]).map(function(x){return String(x||'').toLowerCase()});
      return pool.some(function(x){return needle&&x.indexOf(needle)>=0});
    }).length;
    out.dispozitive.push({id:dev.id,nume:dev.name,zileDispozitiv:zile,cazuri:nCaz,
      rata1000ZileDispozitiv:rate1000(nCaz,zile)});
  }
  return out;
}
// Formatare pentru afisare: null → "—" (numitor lipsa), altfel numarul cu virgula zecimala
function indFmt(v,suffix){
  if(v===null||v===undefined)return '—';
  // 1.0 G0-c (N9): separatorul de mii al limbii („1,355.97” / „1.355,97”), cu exact zecimalele valorii; pana la 1.0 String(v) („1355.97”)
  var _d=(String(v).split('.')[1]||'').length;
  return fnd(v,_d)+(suffix||'');
}

// ═══ MIGRATION FROM DESEURI ═══
async function _migrateDeseuriToHA(){
  var year=A.year;
  // Check if hospital_activity already has data for this year
  var existing=await ga('hospital_activity');
  var rec=existing.find(function(r){return r.year===year});
  if(rec)return; // already migrated
  // Check deseuri config for om-zile and stats data
  var hasData=false;
  var ha={id:'ha_'+year,year:year,months:_emptyHAMonths()};
  // om_zile_lunare from CFG
  if(CFG.om_zile_lunare&&Array.isArray(CFG.om_zile_lunare)){
    for(var i=0;i<12;i++){
      if(CFG.om_zile_lunare[i]){ha.months[i].omzile=+CFG.om_zile_lunare[i];hasData=true}
    }
  }
  // stats_lunare from CFG
  if(CFG.stats_lunare&&Array.isArray(CFG.stats_lunare)){
    for(var i=0;i<12;i++){
      var s=CFG.stats_lunare[i];
      if(s){
        if(s.zile_spit){ha.months[i].omzile=ha.months[i].omzile||+s.zile_spit;hasData=true}
        if(s.externati){ha.months[i].externati=+s.externati;hasData=true}
        if(s.paturi_medii){ha.months[i].paturi_medii=+s.paturi_medii;hasData=true}
      }
    }
  }
  if(hasData){
    await pt('hospital_activity',ha);
    // Clean up from CFG
    delete CFG.om_zile_lunare;
    delete CFG.stats_lunare;
    await saveCfg();
  }
}

// ═══ RENDER PAGE ═══
var _haSecOpen=false;
var _haDevOpen=false; // v13.53 - sectiunea zile-dispozitiv
var _haAmbSecOpen=false;

// v13.62 - colapsarea/expandarea unei sectiuni apela direct `render()`, care reconstruieste
// pagina din IndexedDB. Cum pagina NU salveaza la fiecare camp (persistenta se face doar prin
// butoanele „Salveaza"), tot ce tastase userul si nu apucase sa salveze disparea tacit — de
// exemplu cele 48 de casute de om-zile/internati/externati/paturi, completate si pierdute
// pentru ca a deschis sectiunea „Zile-dispozitiv" ca sa continue cu numitorii.
// Snapshot inainte, restaurare dupa: nu se pierde nimic si nu se salveaza nimic pe ascuns.
function _haInpKey(i){
  return (i.dataset.sid||'')+'|'+(i.dataset.m||'')+'|'+(i.dataset.f||'')+'|'+(i.dataset.dev||'');
}
function _haSnapshot(){
  var snap={};
  document.querySelectorAll('.ha-inp,.ha-dev,.ha-sec-inp').forEach(function(i){snap[_haInpKey(i)]=i.value});
  return snap;
}
function _haRestore(snap){
  if(!snap)return;
  document.querySelectorAll('.ha-inp,.ha-dev,.ha-sec-inp').forEach(function(i){
    var k=_haInpKey(i);
    if(snap[k]!==undefined&&snap[k]!==i.value)i.value=snap[k];
  });
}
async function _haToggle(which){
  var snap=_haSnapshot();
  if(which==='dev')_haDevOpen=!_haDevOpen;
  else if(which==='sec')_haSecOpen=!_haSecOpen;
  else if(which==='amb')_haAmbSecOpen=!_haAmbSecOpen;
  await renderPage(A.page);
  _haRestore(snap);
}
// 1.0+ J6c (sistemul J) - pagina Statistici pe clase st-* (styles.css, „J6c”), aceleasi valori; cardul plin „Total om-zile” (aprobat de user la
// 04.12.2026); grila Indicatori fara card plin (unul pe pagina).
async function rStatistici(el){
  var isEN=CFG.lang==='en';
  var year=A.year;
  var ha=await getHospitalActivity(year);
  if(ha&&ha.id)_editRemember('hospital_activity',ha);   // v13.98 - la randare, NU in getHospitalActivity (saveHA reincarca si ar masca conflictul)

  // ── Calculate indicators first (needed for display above tables) ──
  var totalOmZile=0,totalExternati=0,totalPaturi=0,cntPaturi=0;
  ha.months.forEach(function(mo){
    if(mo.omzile)totalOmZile+=+mo.omzile;
    if(mo.externati)totalExternati+=+mo.externati;
    if(mo.paturi_medii){totalPaturi+=+mo.paturi_medii;cntPaturi++}
  });
  var avgPaturi=cntPaturi>0?Math.round(totalPaturi/cntPaturi*10)/10:0;
  var iaamData=await ga('iaam');
  // v13.62 - cardul de sus numara TOATE cazurile anului, inclusiv cele cu classification
  // 'infirmat', in timp ce cardul „RATA / 1000 ZILE-PACIENT" de mai jos si „Export pentru site"
  // le exclud. Aceeasi pagina afisa deci doua rate IAAM diferite pentru acelasi an (20 cazuri,
  // 3 infirmate, 40.000 om-zile → 0,50 sus si 0,43 jos). Cazurile infirmate nu sunt IAAM.
  var iaamCount=iaamData.filter(function(r){return r.year===year&&r.classification!=='infirmat'}).length;
  var deseuri=await ga('deseuri');
  // Fara numitor rata e null si se afiseaza „—", niciodata 0: un zero fals nu se distinge de o
  // performanta reala si ajunge asa intr-un raport oficial. Regula e deja respectata in restul
  // fisierului prin rate1000/ratePer100/indFmt — doar aceste trei carduri o incalcau.
  // 1.0 G3 (N2 ii): numaratorul pe lunile cu zile-pacient (haPeriod), ca rata din tabelul de indicatori
  var _hpS=await haPeriod(year,1,12),iaamCountR=_hpS.none?iaamCount:haInMonths(iaamData.filter(function(r){return r.year===year&&r.classification!=='infirmat'}),_hpS.months).length;
  var iaamRate=rate1000(iaamCountR,totalOmZile);
  var _wr=wasteRates(deseuri,ha,year,null,true);   // 1.2: lunile cu cantitati si cu numitor
  var desKgOmZile=_wr.perDay===null?null:Math.round(_wr.perDay*1000*100)/100;
  // v13.94 (G-15) - cardul e „kg / PACIENT externat", nu la 100 de externati: ratePer100 dadea de 100
  // de ori valoarea de pe pagina Deseuri.
  var desKgExt=_wr.perExt===null?null:Math.round(_wr.perExt*100)/100;

  // v0.10 - titlul paginii e deja in bara de sus; repetat aici impingea continutul in jos (anul e in titlul panoului)
  var h='';

  // ── SECTION C (moved up): Indicatori Calculati ──
  // 0.34 (54) - anul fara om-zile si externati: pagina e chiar locul unde se introduc, deci caseta spune unde si de ce, fara buton
  // (paturile medii nu conteaza: fara inregistrare vin din configurare, getHospitalActivity)
  if(!ha.months.some(function(mo){return +mo.omzile||+mo.externati}))
    h+='<div class="pn"><div class="pb">'+emptyState((isEN?'No patient-days or discharges recorded for '+year+'. Enter them by month in the table below: the rates on every page are calculated from them.'
      :'Nu exista om-zile si externati pentru '+year+'. Completeaza-i pe luni in tabelul de mai jos: din ei se calculeaza ratele de pe toate paginile.'),null,'statistici',null,'es-sm')+'</div></div>';
  var _hEmpty=h;h='';
  h+='<div class="pn"><div class="ph"><h3>'+(isEN?'Calculated Indicators':'Indicatori Calculati')+' '+year+'</h3></div><div class="pb">';
  h+='<div class="kg">';
  h+=(isEN?'<div class="kc'+kcState('n')+' k-main">'+kcIco('bed')+'<div class="kl">TOTAL PATIENT-DAYS</div><div class="kv">':'<div class="kc'+kcState('n')+' k-main">'+kcIco('bed')+'<div class="kl">TOTAL OM-ZILE</div><div class="kv">')+fn(totalOmZile)+'</div></div>';
  h+=(isEN?'<div class="kc'+kcState('n')+'">'+kcIco('bed')+'<div class="kl">TOTAL DISCHARGES</div><div class="kv">':'<div class="kc'+kcState('n')+'">'+kcIco('bed')+'<div class="kl">TOTAL EXTERNATI</div><div class="kv">')+fn(totalExternati)+'</div></div>';
  h+=(isEN?'<div class="kc'+kcState('n')+'">'+kcIco('bed')+'<div class="kl">AVERAGE BEDS</div><div class="kv">':'<div class="kc'+kcState('n')+'">'+kcIco('bed')+'<div class="kl">PATURI MEDII</div><div class="kv">')+avgPaturi+'</div></div>';
  h+='<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">'+(isEN?'HAI / 1000 PATIENT-DAYS':'IAAM / 1000 ZILE-PAT')+'</div><div class="kv">'+indFmt(iaamRate)+'</div></div>';
  h+=(isEN?'<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">KG WASTE / 1000 PATIENT-DAYS</div><div class="kv">':'<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">KG DESEURI / 1000 ZILE-PAT</div><div class="kv">')+indFmt(desKgOmZile)+'</div></div>';
  h+=(isEN?'<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">KG WASTE / DISCHARGED PATIENT</div><div class="kv">':'<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">KG DESEURI / PACIENT EXTERNAT</div><div class="kv">')+indFmt(desKgExt)+'</div></div>';
  h+='</div>';
  h+='</div></div>';
  var _hInd1=h;h='';

  // ── SECTION A: Date Totale Spital ──
  h+='<div class="pn"><div class="ph"><h3>'+(isEN?'Hospital Total Data':'Date Totale Spital')+'</h3></div><div class="pb">';
  h+='<div class="st-scroll"><table class="dt st-sm"><thead><tr>';
  // v13.53 - coloana "Pacienti internati" (numitor pentru rata de atac/100 internati)
  // 0.43 (Z1 i) - om-zilele totale sunt ale spitalizarii continue, fara spitalizarea de zi (protocolul ECDC PPS v6.1, verbatim:
  //   „Hospital size. Total number of beds in the hospital. Include all beds that may generate (in)patient-days and admissions/discharges. Exclude
  //   beds which are exclusively used for day cases (e.g. day-care wards).”
  //   „Exclude day cases: • patients undergoing same day treatment or surgery; • patients seen at outpatient department; • patients in the emergency
  //   room; • dialysis patients (outpatients).”)
  // Totalul il scrie userul; aplicatia nu-l calculeaza si nu scade nimic din el (un comutator ar scadea de doua ori ce userul a lasat deja afara).
  // 1.2 (paginile incarcate) - suma sectiilor sta intr-o coloana langa om-zile (nu intr-un rand sub fiecare luna), iar un singur buton
  // „Preia suma sectiilor”, deasupra tabelului, o scrie in casutele lunilor unde difera (fara salvare). Coloana apare doar cand exista
  // date pe sectii.
  var _hsum=_haSumInfo(ha);
  h=h.replace(/<div class="st-scroll"><table class="dt st-sm"><thead><tr>$/,_haSumBar(_hsum,isEN)+'<div class="st-scroll"><table class="dt st-sm st-sumtbl"><thead><tr>');
  h+=(isEN?'<th>Month</th><th>Patient-days, inpatient stays (excluding day cases)</th>':'<th>Luna</th><th>Om-zile spitalizare continua (fara spitalizare de zi)</th>')+(_hsum.any?'<th>'+(isEN?'Ward sum':'Suma sectiilor')+'</th>':'')+(isEN?'<th>Admissions</th><th>Discharges</th><th>Average beds</th>':'<th>Pacienti internati</th><th>Pacienti externati</th><th>Paturi medii</th>');
  h+='</tr></thead><tbody>';
  for(var m=0;m<12;m++){
    var mo=ha.months[m]||{};
    h+='<tr><td class="st-name">'+MO[m]+'</td>';
    h+='<td><input type="number" class="ha-inp st-w100" data-m="'+m+'" data-f="omzile" value="'+_haVal(mo.omzile)+'" min="0"></td>';
    if(_hsum.any)h+=_haSumCell(_hsum.months[m],isEN);
    h+='<td><input type="number" class="ha-inp st-w100" data-m="'+m+'" data-f="internati" value="'+_haVal(mo.internati)+'" min="0"></td>';
    h+='<td><input type="number" class="ha-inp st-w100" data-m="'+m+'" data-f="externati" value="'+_haVal(mo.externati)+'" min="0"></td>';
    h+='<td><input type="number" class="ha-inp st-w100" data-m="'+m+'" data-f="paturi_medii" value="'+_haVal(mo.paturi_medii)+'" min="0" step="0.1"></td>';
    h+='</tr>';
  }
  h+='</tbody></table></div>';
  h+='<div class="st-acts">';
  h+=(isEN?'<button class="btn bp" onclick="saveHA()">Save</button>':'<button class="btn bp" onclick="saveHA()">Salveaza</button>');
  // v0.9 - stergerea in masa sta departe de „Salveaza” (la capatul randului), conturata, cu ce sterge scris intreg
  h+=(isEN?'<button class="btn btn-danger bsm st-mla" onclick="if(confirm(\'Delete the statistics data for ':'<button class="btn btn-danger bsm st-mla" onclick="if(confirm(\'Stergi datele statistice pentru ')+year+(isEN?'?\')){clearHA()}">Delete all statistics for '+year+'</button>':'?\')){clearHA()}">Sterge toate datele statistice din '+year+'</button>');
  h+='</div></div></div>';

  // ── v13.53 — ZILE-DISPOZITIV (sectiune proprie, colapsabila, ca sa nu incarce tabelul principal) ──
  var devTypes=CFG.device_day_types||[];
  if(devTypes.length>0){
    h+='<div class="pn st-mt14"><div class="ph st-ptr" onclick="_haToggle(\'dev\')"><h3>';
    h+='<span class="ac-arrow'+(_haDevOpen?' open':'')+'">'+ico('chevron-right','solo')+'</span> '+(isEN?'Device-days':'Zile-dispozitiv')+(isEN?' <span class="st-lbl">(denominator for rates per 1000 device-days)</span>':' <span class="st-lbl">(numitor pentru ratele la 1000 zile-dispozitiv)</span>');
    h+='</h3></div>';
    if(_haDevOpen){
      h+='<div class="pb">';
      h+=(isEN?'<div class="ib inf st-intro"><span>Monthly total of device presence days, summed over all exposed patients. Requested from the wards like patient-days — <strong>no patient is tracked in the application</strong>. Devices are configured under Settings &rarr; Data Entry.</span></div>':'<div class="ib inf st-intro"><span>Totalul lunar al zilelor de prezenta a dispozitivului, insumat pe toti pacientii expusi. Se cere de la sectii ca si om-zilele — <strong>nu se urmareste niciun pacient in aplicatie</strong>. Dispozitivele se configureaza din Configurare &rarr; Introducere date.</span></div>');
      h+=(isEN?'<div class="st-scroll"><table class="dt st-sm"><thead><tr><th>Month</th>':'<div class="st-scroll"><table class="dt st-sm"><thead><tr><th>Luna</th>');
      devTypes.forEach(function(d){h+='<th class="st-nw">'+esc(d.name)+'</th>'});
      h+='</tr></thead><tbody>';
      for(var dm=0;dm<12;dm++){
        var dmo=ha.months[dm]||{};var dd=dmo.device_days||{};
        h+='<tr><td class="st-name">'+MO[dm]+'</td>';
        devTypes.forEach(function(d){
          h+='<td><input type="number" class="ha-dev st-w100" data-m="'+dm+'" data-dev="'+esc(d.id)+'" value="'+_haVal(dd[d.id])+'" min="0"></td>';
        });
        h+='</tr>';
      }
      // rand de totaluri anuale
      h+=(isEN?'<tr class="st-sumrow"><td>Year TOTAL</td>':'<tr class="st-sumrow"><td>TOTAL an</td>');
      devTypes.forEach(function(d){
        var t=0,tn=0;for(var q=0;q<12;q++){var mm=ha.months[q]||{};if(mm.device_days&&mm.device_days[d.id])t+=+mm.device_days[d.id];if(mm.device_days&&_haEntered(mm.device_days[d.id]))tn++}
        h+='<td>'+(tn?t:'—')+'</td>';   // 0.43 (N1) - un total din zerouri scrise e 0, nu „—”
      });
      h+='</tr>';
      h+='</tbody></table></div>';
      h+=(isEN?'<div class="st-mt10"><button class="btn bp" onclick="saveHA()">Save</button></div>':'<div class="st-mt10"><button class="btn bp" onclick="saveHA()">Salveaza</button></div>');
      h+='</div>';
    }
    h+='</div>';
  }

  var _hDate1=h;h='';

  // ── v13.53 — INDICATORI (setul cerut de noul OMS) ──
  var iaAll=(await ga('iaam')).filter(function(r){return r.year===year});
  var ind=await computeOMSIndicators(year,iaAll);
  h+='<div class="pn st-mt14"><div class="ph"><h3>'+(isEN?'Indicators':'Indicatori')+
    (isEN?' <span class="st-lbl">(incidence per discharges, rates per 1000 device-days)</span></h3>':' <span class="st-lbl">(incidenta pe externati, rate la 1000 zile-dispozitiv)</span></h3>')+
    (isEN?'<button class="btn bw bsm" onclick="exportIndicatoriSite()" title="Export for publication on the hospital website">'+ico('file-text')+'Export for website</button></div><div class="pb">':'<button class="btn bw bsm" onclick="exportIndicatoriSite()" title="Export pentru publicare pe site-ul unitatii">'+ico('file-text')+'Export pentru site</button></div><div class="pb">');
  h+='<div class="kg st-mb12">'+
    (isEN?'<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">HAI CASES ':'<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">CAZURI IAAM ')+year+'</div><div class="kv">'+ind.total+(isEN?'</div><div class="ks">confirmed (excluding ruled-out)</div></div>':'</div><div class="ks">confirmate (fara infirmate)</div></div>')+
    (isEN?'<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">INCIDENCE / 100 DISCHARGES</div><div class="kv">':'<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">INCIDENTA / 100 EXTERNATI</div><div class="kv">')+indFmt(ind.anual.incidenta100Externati)+'</div><div class="ks">'+(isEN?(ind.anual.externati?fn(ind.anual.externati)+' discharges':'denominator missing'):(ind.anual.externati?fn(ind.anual.externati)+' externati':'lipseste numitorul'))+'</div></div>'+
    (isEN?'<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">RATE / 1000 PATIENT-DAYS</div><div class="kv">':'<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">RATA / 1000 ZILE-PACIENT</div><div class="kv">')+indFmt(ind.anual.rata1000ZilePacient)+'</div><div class="ks">'+(ind.anual.perRata?esc(ind.anual.perRata)+' ('+ind.anual.cazuriRata+(isEN?(ind.anual.cazuriRata===1?' case':' cases'):(ind.anual.cazuriRata===1?' caz':' cazuri'))+') · ':'')+(isEN?(ind.anual.omzile?fn(ind.anual.omzile)+' patient-days':'denominator missing'):(ind.anual.omzile?fn(ind.anual.omzile)+' om-zile':'lipseste numitorul'))+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('activity')+'<div class="kl">'+(isEN?'MRSA ATTACK RATE / 100 ADMISSIONS':'RATA ATAC MRSA / 100 INTERNATI')+'</div><div class="kv">'+indFmt(ind.mrsa.rataAtac100Internati)+'</div><div class="ks">'+ind.mrsa.cazuri+(isEN?(ind.mrsa.cazuri===1?' MRSA case</div></div>':' MRSA cases</div></div>'):' cazuri MRSA</div></div>')+
  '</div>';
  // trimestrial
  h+=(isEN?'<div class="st-scroll"><table class="dt st-sm"><thead><tr><th>Period</th><th>Cases</th><th>Discharges</th><th>Incidence/100 discharges</th><th>Rate/1000 patient-days</th></tr></thead><tbody>':'<div class="st-scroll"><table class="dt st-sm"><thead><tr><th>Perioada</th><th>Cazuri</th><th>Externati</th><th>Incidenta/100 externati</th><th>Rata/1000 zile-pacient</th></tr></thead><tbody>');
  ind.trimestre.forEach(function(t){
    h+=(isEN?'<tr><td class="st-b6">Q':'<tr><td class="st-b6">T')+t.q+'</td><td>'+t.cazuri+'</td><td>'+(t.externati?fn(t.externati):'—')+'</td><td>'+indFmt(t.incidenta100Externati)+'</td><td>'+indFmt(t.rata1000ZilePacient)+'</td></tr>';
  });
  h+=(isEN?'<tr class="st-sumrow"><td>ANNUAL</td><td>':'<tr class="st-sumrow"><td>ANUAL</td><td>')+ind.anual.cazuri+'</td><td>'+(ind.anual.externati?fn(ind.anual.externati):'—')+'</td><td>'+indFmt(ind.anual.incidenta100Externati)+'</td><td>'+indFmt(ind.anual.rata1000ZilePacient)+'</td></tr>';
  h+='</tbody></table></div>';
  if(ind.anual.haNote)h+='<div class="st-note">'+esc(ind.anual.haNote)+'</div>';   // 1.0 G3 (N2 ii)
  // rate asociate dispozitivului
  if(ind.dispozitive.length){
    h+=(isEN?'<div class="st-mt14"><strong class="st-sm">Device-associated rates</strong>':'<div class="st-mt14"><strong class="st-sm">Rate asociate dispozitivului</strong>');
    h+=(isEN?'<div class="st-scroll6"><table class="dt st-sm"><thead><tr><th>Device</th><th>Cases</th><th>Device-days</th><th>Rate / 1000 device-days</th></tr></thead><tbody>':'<div class="st-scroll6"><table class="dt st-sm"><thead><tr><th>Dispozitiv</th><th>Cazuri</th><th>Zile-dispozitiv</th><th>Rata / 1000 zile-dispozitiv</th></tr></thead><tbody>');
    ind.dispozitive.forEach(function(d){
      h+='<tr><td>'+esc(d.nume)+'</td><td>'+d.cazuri+'</td><td>'+(d.zileDispozitiv?fn(d.zileDispozitiv):'—')+'</td><td'+(d.rata1000ZileDispozitiv===null?' class="st-mut"':'')+'>'+indFmt(d.rata1000ZileDispozitiv)+'</td></tr>';
    });
    h+='</tbody></table></div>';
    // v0.14 - ce se numara, dupa Reg. (UE) 2026/2097, si ce nu se poate verifica
    h+=(isEN?'<div class="st-note">Only infections at the site of the device are counted (urinary catheter: UTI; ventilation: pneumonia; CVC: catheter-related BSI), as in Regulation (EU) 2026/2097. The 7-day / 48-hour windows before onset cannot be checked: the HAI form has no device date.</div>':'<div class="st-note">Se numara doar infectiile localizarii dispozitivului (sonda urinara: ITU; ventilatie: pneumonie; CVC: bacteriemie pe cateter), ca in Regulamentul (UE) 2026/2097. Fereastra de 7 zile / 48 de ore dinaintea debutului nu se poate verifica: fisa IAAM nu are data dispozitivului.</div>');
    if(ind.dispozitive.every(function(d){return !d.zileDispozitiv}))
      h+=(isEN?'<div class="st-warn">Fill in the device-days in the section above to calculate these rates.</div>':'<div class="st-warn">Completeaza zilele-dispozitiv in sectiunea de mai sus pentru a calcula aceste rate.</div>');
    h+='</div>';
  }
  // per sectie
  if(ind.sectii.length){
    h+=(isEN?'<div class="st-mt14"><strong class="st-sm">Per ward</strong>':'<div class="st-mt14"><strong class="st-sm">Per sectie</strong>');
    // 0.43 (T1, D9) - gradul de ocupare pe sectie (secOccupancy), pe lunile incheiate ale anului (anul in curs: pana la luna trecuta, ca sa nu
    // imparta o luna inceputa la toate zilele ei); peste pragul activity.occupancy_high, avertisment cu cuvantul scris, nu doar culoarea.
    var _occN=monthsComplete(year),_occB=bmVal('activity','occupancy_high'),_occH=_occB?_occB.value:null;
    var _occTh=(isEN?'Bed occupancy':'Grad ocupare paturi')+(_occN>0&&_occN<12?' ('+periodLabel(1,_occN)+')':'');
    h+=(isEN?'<div class="st-scroll6"><table class="dt st-xs"><thead><tr><th>Ward</th><th>Cases</th><th>Discharges</th><th>Incidence/100 disch.</th><th>Rate/1000 pt-days</th><th>'+esc(_occTh)+'</th></tr></thead><tbody>':'<div class="st-scroll6"><table class="dt st-xs"><thead><tr><th>Sectia</th><th>Cazuri</th><th>Externati</th><th>Incidenta/100 ext.</th><th>Rata/1000 zile-pac.</th><th>'+esc(_occTh)+'</th></tr></thead><tbody>');
    for(var _oi=0;_oi<ind.sectii.length;_oi++){var _os=ind.sectii[_oi];
      var _od=_occN>0?await secOccupancyDetail(_os.id,year,1,_occN):{pct:null,n:0,of:0},_oc=_od.pct,_hi=_oc!==null&&_occH!==null&&_oc>_occH;
      // 0.43 (Z) - lunile fara om-zile introduse ies din calcul si se spun
      var _ocTd=_oc===null?nd():fnd(_oc,1)+' %'+(_od.n<_od.of?' <span class="st-mut">('+_od.n+(isEN?' of ':' din ')+_od.of+(isEN?' months)':' luni)')+'</span>':'')+(_hi?' <span class="st-nwwarn" title="'+esc((isEN?'above the threshold of ':'peste pragul de ')+fnd(_occH,0)+' %')+'">'+icoDot('warn')+(isEN?' high':' ridicat')+'</span>':'');
      h+='<tr><td>'+esc(_os.nume)+'</td><td>'+_os.cazuri+'</td><td>'+(_os.externati?fn(_os.externati):'—')+'</td><td>'+indFmt(_os.incidenta100Externati)+'</td><td>'+indFmt(_os.rata1000ZilePacient)+'</td><td>'+_ocTd+'</td></tr>';
    }
    h+='</tbody></table></div></div>';
  }
  h+='</div></div>';
  var _hInd2=h;h='';

  // ── SECTION B: Date per Sectie (colapsabil) — doar sectii si compartimente ──
  var allSecs=CFG.sections||[];
  // v13.23 - spitalizare_zi inclusa in internare (are paturi/om-zile/externati ca sectie/compartiment)
  var internareSecs=allSecs.filter(function(s){return s.type==='sectie'||s.type==='compartiment'||s.type==='spitalizare_zi'});
  var ambulSecs=allSecs.filter(function(s){return s.type==='cabinet'});

  if(internareSecs.length>0){
    h+='<div class="pn"><div class="ph st-ptr" onclick="_haToggle(\'sec\')"><h3>';
    h+='<span class="ac-arrow'+(_haSecOpen?' open':'')+'">'+ico('chevron-right','solo')+'</span> '+(isEN?'Details per ward (hospital)':'Detalii per sectie (spital)')+(isEN?' <span class="st-lbl">(optional — inpatient wards only)</span>':' <span class="st-lbl">(optional — doar sectii cu internare)</span>');
    h+='</h3></div>';
    if(_haSecOpen){
      h+=(isEN?'<div class="pb st-scroll"><table class="dt st-xs"><thead><tr><th>Month</th>':'<div class="pb st-scroll"><table class="dt st-xs"><thead><tr><th>Luna</th>');
      internareSecs.forEach(function(s){h+='<th class="st-cnb" colspan="2">'+_secDisplayName(s)+'</th>'});
      h+='</tr><tr><th></th>';
      internareSecs.forEach(function(){h+=(isEN?'<th class="st-xs">Pt-days</th><th class="st-xs">Disch.</th>':'<th class="st-xs">Om-zile</th><th class="st-xs">Ext.</th>')});
      h+='</tr></thead><tbody>';
      for(var m=0;m<12;m++){
        var mo=ha.months[m]||{};
        var secData={};(mo.sections||[]).forEach(function(sd){secData[sd.section_id]=sd});
        h+='<tr><td class="st-namexs">'+MO[m].slice(0,3)+'</td>';
        internareSecs.forEach(function(s){
          var sd=secData[s.id]||{};
          h+='<td><input type="number" class="ha-sec-inp st-w60" data-m="'+m+'" data-sid="'+s.id+'" data-f="omzile" value="'+_haVal(sd.omzile)+'" min="0"></td>';
          h+='<td><input type="number" class="ha-sec-inp st-w60" data-m="'+m+'" data-sid="'+s.id+'" data-f="externati" value="'+_haVal(sd.externati)+'" min="0"></td>';
        });
        h+='</tr>';
      }
      h+='</tbody></table>';
      h+=(isEN?'<div class="st-mt8"><button class="btn bp bsm" onclick="saveHA()">Save</button></div>':'<div class="st-mt8"><button class="btn bp bsm" onclick="saveHA()">Salveaza</button></div>');
      h+='</div>';
    }
    h+='</div>';
  }

  var _hDate2=h;h='';

  // ── SECTION D: Ambulatoriu — total + per cabinet (colapsabil) ──
  h+='<div class="pn"><div class="ph"><h3>'+(isEN?'Outpatient — Total Consultations':'Ambulatoriu — Total Consultatii/Luna')+'</h3></div><div class="pb">';
  h+=(isEN?'<div class="ib inf st-intro">Used for reporting to '+cpv('authorities.publicHealthDir')+': total number of outpatients/consultations per month.</div>':'<div class="ib inf st-intro">Folosit pentru raportarea '+esc(phDir('a'))+': nr. total pacienti/consultatii pe luna pentru ambulatoriu.</div>');
  h+='<div class="st-scroll"><table class="dt st-sm"><thead><tr>';
  h+=(isEN?'<th>Month</th><th>Total consultations</th>':'<th>Luna</th><th>Total consultatii</th>');
  h+='</tr></thead><tbody>';
  for(var m=0;m<12;m++){
    var mo=ha.months[m]||{};
    h+='<tr><td class="st-name">'+MO[m]+'</td>';
    h+='<td><input type="number" class="ha-inp st-w120" data-m="'+m+'" data-f="ambul_total" value="'+_haVal(mo.ambul_total)+'" min="0"></td>';
    h+='</tr>';
  }
  h+='</tbody></table></div>';
  h+=(isEN?'<div class="st-mt10"><button class="btn bp" onclick="saveHA()">Save</button></div>':'<div class="st-mt10"><button class="btn bp" onclick="saveHA()">Salveaza</button></div>');
  h+='</div></div>';

  // ── SECTION E: Ambulatoriu per cabinet (colapsabil) ──
  if(ambulSecs.length>0){
    h+='<div class="pn"><div class="ph st-ptr" onclick="_haToggle(\'amb\')"><h3>';
    h+='<span class="ac-arrow'+(_haAmbSecOpen?' open':'')+'">'+ico('chevron-right','solo')+'</span> '+(isEN?'Outpatient — per cabinet (optional)':'Ambulatoriu — Defalcat per cabinet')+' <span class="st-lbl">(optional)</span>';
    h+='</h3></div>';
    if(_haAmbSecOpen){
      h+=(isEN?'<div class="pb st-scroll"><table class="dt st-xs"><thead><tr><th>Month</th>':'<div class="pb st-scroll"><table class="dt st-xs"><thead><tr><th>Luna</th>');
      ambulSecs.forEach(function(s){h+='<th class="st-c">'+_secDisplayName(s)+'</th>'});
      h+='</tr></thead><tbody>';
      for(var m=0;m<12;m++){
        var mo=ha.months[m]||{};
        var secData={};(mo.sections||[]).forEach(function(sd){secData[sd.section_id]=sd});
        h+='<tr><td class="st-namexs">'+MO[m].slice(0,3)+'</td>';
        ambulSecs.forEach(function(s){
          var sd=secData[s.id]||{};
          h+='<td><input type="number" class="ha-sec-inp st-w70" data-m="'+m+'" data-sid="'+s.id+'" data-f="consultatii" value="'+_haVal(sd.consultatii)+'" min="0"></td>';
        });
        h+='</tr>';
      }
      h+='</tbody></table>';
      h+=(isEN?'<div class="st-mt8"><button class="btn bp bsm" onclick="saveHA()">Save</button></div>':'<div class="st-mt8"><button class="btn bp bsm" onclick="saveHA()">Salveaza</button></div>');
      h+='</div>';
    }
    h+='</div>';
  }
  var _hAmb=h;

  // 1.2 (paginile incarcate) - trei file: datele lunare ale spitalului (ce se introduce), indicatorii (ce se calculeaza din ele) si
  // ambulatoriul. Filele doar ascund panourile (setHaTab, fara render): casutele raman in pagina, deci ce s-a scris si nu s-a salvat
  // nu se pierde la schimbarea filei, iar saveHA le gaseste pe toate.
  var _pane=function(id,x){return '<div class="st-pane" data-hatab="'+id+'"'+(_haTab===id?'':' hidden')+'>'+x+'</div>'};
  h=_haTabsHTML(isEN)+_pane('date',_hEmpty+_hDate1+_hDate2)+_pane('ind',_hInd1+_hInd2)+_pane('amb',_hAmb);
  el.innerHTML=h;
}
var _haTab='date';
function _haTabsHTML(isEN){
  return tabBar([{id:'date',label:isEN?'Monthly data':'Date pe luni',onclick:"setHaTab('date')"},
    {id:'ind',label:isEN?'Indicators':'Indicatori',onclick:"setHaTab('ind')"},
    {id:'amb',label:isEN?'Outpatient':'Ambulatoriu',onclick:"setHaTab('amb')"}],_haTab,'main','st-tabs');
}
function setHaTab(t){
  _haTab=t;
  document.querySelectorAll('#app-mn .st-pane').forEach(function(p){p.hidden=p.getAttribute('data-hatab')!==t});
  var tb=document.querySelector('#app-mn .st-tabs');if(tb)tb.outerHTML=_haTabsHTML(CFG.lang==='en');
  var b=document.querySelector('#app-mn .st-tabs .tab.act');if(b)b.focus();
}

// 0.43 (Z1 ii) - sub luna cu date pe sectii (Detalii per sectie, salvate): suma sectiilor cu spitalizare continua (orice tip in afara de
// spitalizare_zi) propusa ca total, cu butonul care o scrie in casuta (fara salvare: userul apasa Salveaza); separat, informativ, om-zilele
// spitalizarii de zi. Nimic nu se scrie singur in total.
function _haSecSums(mo){
  var ty={};(CFG.sections||[]).forEach(function(s){ty[s.id]=s.type});
  var r={cont:0,contN:0,day:0,dayN:0,ids:[]};
  ((mo&&mo.sections)||[]).forEach(function(sd){if(!_haEntered(sd.omzile))return;
    if(ty[sd.section_id]==='spitalizare_zi'){r.day+=+sd.omzile;r.dayN++}else if(Object.prototype.hasOwnProperty.call(ty,sd.section_id)){r.cont+=+sd.omzile;r.contN++;r.ids.push(sd.section_id)}});   // o sectie stearsa din configurare nu intra
  return r;
}
// 1.2 (paginile incarcate) - sumele pe luni (din _haSecSums) si cate luni difera de totalul scris; spitalizarea de zi adunata pe an.
function _haSumInfo(ha){
  var r={any:false,months:[],diff:0,day:0,dayN:0};
  for(var m=0;m<12;m++){var mo=(ha&&ha.months&&ha.months[m])||{},x=_haSecSums(mo),tot=_haEntered(mo.omzile)?+mo.omzile:null;
    x.m=m;x.tot=tot;x.eq=x.contN>0&&tot===x.cont;r.months.push(x);
    if(x.contN){r.any=true;if(!x.eq)r.diff++}
    if(x.dayN){r.day+=x.day;r.dayN++}}
  // 1.2: sectiile cu om-zile in alte luni ale anului, dar nu in luna asta: suma lunii e doar o parte, deci nu se propune ca total
  var all={};r.months.forEach(function(x){x.ids.forEach(function(i){all[i]=1})});r.part=0;
  r.months.forEach(function(x){x.miss=x.contN?Object.keys(all).filter(function(i){return x.ids.indexOf(i)<0}):[];if(x.miss.length)r.part++});
  r.take=r.months.filter(function(x){return x.contN&&!x.eq&&!x.miss.length}).length;
  return r;
}
function _haSumCell(x,isEN){
  if(!x||!x.contN)return '<td class="st-mut">—</td>';
  if(x.miss&&x.miss.length)return '<td class="st-part" title="'+esc((isEN?'partial sum, wards without data in this month: ':'suma partiala, sectii fara date in luna asta: ')+x.miss.map(function(i){return rSec(i)}).join(', '))+'">'+fn(x.cont)+' *</td>';
  return '<td title="'+(x.eq?(isEN?'equal to the total entered':'egala cu totalul scris'):(isEN?'differs from the total entered':'difera de totalul scris'))+'"'+(x.eq?' class="st-mut"':'')+'>'+fn(x.cont)+'</td>';
}
function _haSumBar(s,isEN){
  if(!s.any&&!s.dayN)return '';
  var h='<div class="st-sumbar"><span>';
  if(s.any)h+=(isEN?'Column “Ward sum”: the sum of the inpatient wards (per-ward detail). ':'Coloana „Suma sectiilor”: suma sectiilor cu spitalizare continua (detalii per sectie). ')+
    (s.diff?(isEN?'It differs from the total entered in '+s.diff+' '+enPl(s.diff,'month','months')+'.':'Difera de totalul scris in '+(s.diff===1?'o luna':roNum(s.diff,'luni'))+'.')
      :(isEN?'It equals the total entered in every month with ward data.':'E egala cu totalul scris in toate lunile cu date pe sectii.'));
  if(s.part)h+=' '+(isEN?'* = partial sum: some wards have no data in that month (their names on hover); it is not copied into the total.':'* = suma partiala: unele sectii nu au date in luna aceea (numele lor la mouse); nu se scrie in total.');
  if(s.dayN)h+=(s.any?' ':'')+(isEN?'Day hospital: ':'Spitalizare de zi: ')+fn(s.day)+(isEN?' patient-days (for information, not part of the total)':' om-zile (informativ, nu intra in total)');
  h+='</span>';
  if(s.take)h+='<button class="btn bo bsm" onclick="_haTakeSumAll()">'+(isEN?'Use the ward sum':'Preia suma sectiilor')+'</button>';
  return h+'</div>';
}
// Scrie suma sectiilor in casutele lunilor unde difera de ce e scris acum in casuta (fara salvare: userul apasa Salveaza).
async function _haTakeSumAll(){
  var E=CFG.lang==='en',s=_haSumInfo(await getHospitalActivity(A.year)),n=0,first=null,ms=[];
  s.months.forEach(function(x){if(!x.contN||x.miss.length)return;var inp=document.querySelector('.ha-inp[data-m="'+x.m+'"][data-f="omzile"]');if(!inp)return;
    if(inp.value!==String(x.cont)){ms.push(MO[x.m]+' '+(inp.value===''?'—':fn(+inp.value))+' → '+fn(x.cont));inp.value=x.cont;n++;if(!first)first=inp}});
  var _ch=ms.length?' ('+ms.slice(0,4).join('; ')+(ms.length>4?(E?'; and '+(ms.length-4)+' more':'; si inca '+(ms.length-4)):'')+')':'';   // 1.2: ce s-a schimbat, pe luni
  if(first)first.focus();
  showToast(n?(CFG.lang==='en'?'Ward sum copied into '+n+' '+enPl(n,'box','boxes')+_ch+'. Press Save to keep it.':'Suma sectiilor a fost scrisa in '+(n===1?'o casuta':roNum(n,'casute'))+_ch+'. Apasa Salveaza ca s-o pastrezi.')
    :(CFG.lang==='en'?'The boxes already hold the ward sum.':'Casutele au deja suma sectiilor.'));
}

// ═══ SAVE / CLEAR ═══
async function saveHA(){
  var year=A.year;
  var ha=await getHospitalActivity(year);
  // Collect total inputs
  document.querySelectorAll('.ha-inp').forEach(function(inp){
    var m=+inp.dataset.m;var f=inp.dataset.f;
    if(!ha.months[m])ha.months[m]={omzile:null,externati:null,internati:null,paturi_medii:null,device_days:{},sections:[]};
    ha.months[m][f]=inp.value?+inp.value:null;
  });
  // v13.53 - zile-dispozitiv (sectiunea e colapsabila: daca e inchisa, inputurile nu exista in DOM
  // si valorile salvate NU trebuie sterse — de aceea scriu doar cand gasesc inputuri)
  var devInputs=document.querySelectorAll('.ha-dev');
  if(devInputs.length){
    for(var dz=0;dz<12;dz++){if(!ha.months[dz])ha.months[dz]={omzile:null,externati:null,internati:null,paturi_medii:null,device_days:{},sections:[]};ha.months[dz].device_days={}}
    devInputs.forEach(function(inp){
      var m=+inp.dataset.m;var dev=inp.dataset.dev;
      if(!ha.months[m].device_days)ha.months[m].device_days={};
      if(inp.value)ha.months[m].device_days[dev]=+inp.value;
    });
  }
  // Collect per-section inputs
  document.querySelectorAll('.ha-sec-inp').forEach(function(inp){
    var m=+inp.dataset.m;var sid=inp.dataset.sid;var f=inp.dataset.f;
    if(!ha.months[m].sections)ha.months[m].sections=[];
    var sd=ha.months[m].sections.find(function(x){return x.section_id===sid});
    if(!sd){sd={section_id:sid};ha.months[m].sections.push(sd)}
    sd[f]=inp.value?+inp.value:null;
  });
  ha.id='ha_'+year;ha.year=year;
  if(!(await _editCheckConflict('hospital_activity',ha.id,{onReload:render})))return;   // v13.98
  await pt('hospital_activity',ha);
  showToast(CFG.lang==='en'?'Saved!':'Salvat!');render();
}

async function clearHA(){
  var year=A.year;
  var data=await ga('hospital_activity');
  var rec=data.find(function(r){return r.year===year});
  if(rec)await dl('hospital_activity',rec.id);
  showToast(CFG.lang==='en'?'Deleted!':'Sters!');render();
}

// ═══ v13.53 — Export pentru publicare pe site-ul unitatii ═══
// Noul OMS cere publicarea indicatorilor de incidenta si a consumului de antibiotice clasificat
// AWaRe pe site-ul unitatii. Genereaza o pagina HTML curata, fara date individuale de pacient.
// 1.0 G3-d (F1) - impartirea AWaRe a paginii pentru site, din buildConsumMatrix (ca pagina Consum): total = toate codurile (randul
// „Consum total”), procentele pe J01 fara dozele cu cale necunoscuta, nota lor. Pura: consumul anului dat, limba.
// 1.0 G0-c (N9): procentele cu separatoarele limbii (fnd), o zecimala.
function siteAware(cons,year,isEN){
  var t=buildConsumMatrix((cons||[]).filter(function(r){return r.year===year}),year,null,null,null,null).totals;
  var p=function(v){return t.j01DDD>0?fnd(Math.round(v*10)/10,1)+' %':'—'};
  return {total:t.totalDDD,A:p(t.pctAccess),W:p(t.pctWatch),R:p(t.pctReserve),note:awareUnknownNote(t.unkRouteDDD,isEN,t.unkDoseByAtc,t.muLegacyN)};   // 1.0 D3
}
async function exportIndicatoriSite(){
  var isEN=CFG.lang==='en';
  var year=A.year;
  var iaAll=(await ga('iaam')).filter(function(r){return r.year===year});
  var ind=await computeOMSIndicators(year,iaAll);
  // consum antibiotice pe clase AWaRe
  // 1.0 G3-d (F1, verificarea Fable): aceeasi functie ca pagina Consum (buildConsumMatrix): procentele pe J01, clasa dupa calea de
  // administrare (fosfomicina / minociclina), dozele cu cale necunoscuta in afara procentelor si spuse (awareUnknownNote). Pana aici
  // pagina isi facea singura impartirea, fara cale si pe toate codurile (J02 / J04 / J05 in numitor), deci dadea alte procente decat Consum.
  var sa={total:null,A:'—',W:'—',R:'—',note:''};
  try{sa=siteAware((await ga('atb_consum')),year,isEN)}catch(e){}
  var totDDD=sa.total||0,pAw=function(k){return sa[k]},awUnk=sa.note;
  var esc2=function(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};
  var row=function(a,b){return '<tr><td>'+a+'</td><td class="v">'+b+'</td></tr>'};

  var html=(isEN?'<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">':'<!DOCTYPE html><html lang="ro"><head><meta charset="UTF-8">')+
  (isEN?'<title>HAI indicators ':'<title>Indicatori IAAM ')+year+' — '+esc2(CFG.hospital_name)+'</title><style>'+
  'body{font-family:Segoe UI,Arial,sans-serif;max-width:900px;margin:24px auto;padding:0 18px;color:#0E2636;line-height:1.6}'+
  'h1{font-size:22px;color:#12354E;margin-bottom:4px}h2{font-size:16px;color:#12354E;margin-top:26px;border-bottom:2px solid #A5C8D1;padding-bottom:4px}'+
  '.sub{color:#64748B;font-size:13px;margin-bottom:18px}'+
  'table{width:100%;border-collapse:collapse;margin-top:10px;font-size:14px}'+
  'th,td{border:1px solid #CBD5E1;padding:7px 10px;text-align:left}th{background:#12354E;color:#fff;font-weight:600}'+
  'td.v{text-align:right;font-weight:600;width:180px}tr:nth-child(even) td{background:#F8FAFC}'+
  '.note{font-size:12px;color:#64748B;margin-top:8px;font-style:italic}'+
  'footer{margin-top:30px;padding-top:12px;border-top:1px solid #CBD5E1;font-size:12px;color:#64748B}'+
  '@media print{body{margin:0}}</style></head><body>'+
  (isEN?'<h1>Healthcare-associated infection indicators</h1>':'<h1>Indicatori privind infecțiile asociate asistenței medicale</h1>')+
  '<div class="sub">'+esc2(CFG.hospital_name)+(isEN?' &middot; year ':' &middot; anul ')+year+(isEN?' &middot; published on ':' &middot; publicat la ')+fmtDateNow()+'</div>'+
  (isEN?'<h2>HAI incidence</h2><table>':'<h2>Incidența IAAM</h2><table>')+
  row(isEN?'Confirmed HAI cases':'Cazuri IAAM confirmate',ind.total)+
  row(isEN?'Discharged patients':'Pacienți externați',ind.anual.externati||'—')+
  row(isEN?'Incidence per 100 discharged patients':'Incidența la 100 pacienți externați',indFmt(ind.anual.incidenta100Externati))+
  row(isEN?'Rate per 1000 patient-days':'Rata la 1000 zile-pacient',indFmt(ind.anual.rata1000ZilePacient))+
  row(isEN?'MRSA attack rate per 100 admitted patients':'Rata de atac MRSA la 100 pacienți internați',indFmt(ind.mrsa.rataAtac100Internati))+
  '</table>'+
  (isEN?'<h2>Quarterly trend</h2><table><tr><th>Quarter</th><th>Cases</th><th>Incidence / 100 discharges</th></tr>':'<h2>Evoluție trimestrială</h2><table><tr><th>Trimestru</th><th>Cazuri</th><th>Incidența / 100 externați</th></tr>')+
  ind.trimestre.map(function(t){return (isEN?'<tr><td>Q':'<tr><td>T')+t.q+'</td><td class="v">'+t.cazuri+'</td><td class="v">'+indFmt(t.incidenta100Externati)+'</td></tr>'}).join('')+
  '</table>';
  if(ind.dispozitive.some(function(d){return d.rata1000ZileDispozitiv!==null})){
    html+=(isEN?'<h2>Device-associated infections</h2><table><tr><th>Device</th><th>Cases</th><th>Rate / 1000 device-days</th></tr>':'<h2>Infecții asociate dispozitivelor medicale</h2><table><tr><th>Dispozitiv</th><th>Cazuri</th><th>Rata / 1000 zile-dispozitiv</th></tr>')+
    ind.dispozitive.map(function(d){return '<tr><td>'+esc2(d.nume)+'</td><td class="v">'+d.cazuri+'</td><td class="v">'+indFmt(d.rata1000ZileDispozitiv)+'</td></tr>'}).join('')+'</table>';
  }
  html+=(isEN?'<h2>Antibiotic consumption — AWaRe classification (WHO)</h2><table>':'<h2>Consumul de antibiotice — clasificare AWaRe (OMS)</h2><table>')+
  row(isEN?'Total consumption':'Consum total',totDDD>0?fnd(Math.round(totDDD*10)/10,1)+' DDD':'—')+
  row(isEN?'Access (A) — first-choice antibiotics':'Access (A) — antibiotice de primă intenție',pAw('A'))+
  row(isEN?'Watch (W) — monitored use':'Watch (W) — utilizare monitorizată',pAw('W'))+
  row(isEN?'Reserve (R) — last resort':'Reserve (R) — ultimă linie',pAw('R'))+
  '</table>'+(awUnk?'<div class="note">'+esc2(awUnk)+'</div>':'')+
  (isEN?'<div class="note">The AWaRe classification is set by the World Health Organization. A high share of the Access group reflects judicious use of antibiotics.</div>':'<div class="note">Clasificarea AWaRe este stabilită de Organizația Mondială a Sănătății. O pondere mare a grupei Access reflectă o utilizare judicioasă a antibioticelor.</div>')+
  (isEN?'<footer>Aggregated data, with no information that would allow patients to be identified. ':'<footer>Date agregate, fără informații care să permită identificarea pacienților. ')+
  (isEN?'Infection Prevention and Control Team &middot; ':'Compartimentul de Prevenire a Infecțiilor Asociate Asistenței Medicale &middot; ')+esc2(CFG.hospital_name)+'</footer>'+
  '</body></html>';

  var w=window.open('','_blank');
  if(!w){alert(_M('Browser-ul a blocat fereastra noua. Permite pop-up-uri pentru aceasta aplicatie.'));return}
  w.document.write(html);w.document.close();
  if(typeof showToast==='function')showToast(isEN?'Indicator page generated — it can be saved as PDF or published on the website':'Pagina de indicatori generata — se poate salva ca PDF sau publica pe site');
  if(typeof logActivity==='function')logActivity((isEN?'Indicators exported for the website — ':'Export indicatori pentru site — ')+year);
}
