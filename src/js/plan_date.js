// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ===================================================================
//  PLANUL ANUAL DE PREVENIRE A INFECTIILOR: datele (cererea userului, 23.12.2026; macheta „varianta 3”)
//  Firul: ce arata registrele -> ce risc e -> ce ne propunem -> ce facem -> cine, pana cand, cu ce dovada.
//
//  planFacts(an)      cifrele anului analizat, din registre, prin functiile paginilor (nimic recalculat altfel aici)
//  planBuild(rec, f)  planul propus din cifre + schimbarile spitalului; functie pura (fara baza de date)
//  inregistrarea      ipc_registry, kind 'plan_ipc', id 'plan_<an>': tine DOAR schimbarile spitalului (ov), randurile adaugate (add), optiunile
//                     documentului si starea. Cat e ciorna, propunerea se reface din cifre la fiecare deschidere; la aprobare cifrele se
//                     ingheata in `facts`, ca planul semnat sa nu se schimbe cand se corecteaza un registru.
//  dupa aprobare      obiectivele ajung in `objectives` (anul planului), activitatile in Calendar (`deadlines`), cu id-uri stabile; starea unei
//                     activitati se tine doar acolo.
//
//  Textele bibliotecilor sunt [romana, engleza]; romana are diacritice (document tiparit), pagina le afiseaza prin plNoDia. Cadrul e cel OMS
//  (componentele de baza ale programului de prevenire); ce cere o tara vine din profil: baza legala (`plan.basis`), viza autoritatii (`plan.visa`).
// ===================================================================

var PLAN_MON=[['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','noi','dec'],['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']];
var PLAN_MON_L=[['ianuarie','februarie','martie','aprilie','mai','iunie','iulie','august','septembrie','octombrie','noiembrie','decembrie'],
  ['January','February','March','April','May','June','July','August','September','October','November','December']];
var PLAN_ALL=[1,2,3,4,5,6,7,8,9,10,11,12],PLAN_Q=[3,6,9,12],PLAN_EVEN=[2,4,6,8,10,12],PLAN_ODD=[1,3,5,7,9,11],PLAN_Q1=[1,4,7,10];
function plNoDia(s){return CFG.lang==='en'?s:plNoDiaRo(s)}
function plNoDiaRo(s){return String(s==null?'':s).replace(/[ăâ]/g,'a').replace(/[ĂÂ]/g,'A').replace(/î/g,'i').replace(/Î/g,'I').replace(/[șş]/g,'s').replace(/[ȘŞ]/g,'S').replace(/[țţ]/g,'t').replace(/[ȚŢ]/g,'T')}
function plL(x,isEN){return Array.isArray(x)?x[isEN?1:0]:(x==null?'':x)}
function planMonths(ms,isEN){
  ms=(ms||[]).slice().sort(function(a,b){return a-b});
  if(ms.length===12)return isEN?'monthly':'lunar';
  var M=PLAN_MON[isEN?1:0];
  if(ms.length>3&&ms[ms.length-1]-ms[0]===ms.length-1)return M[ms[0]-1]+'–'+M[ms[ms.length-1]-1];
  return ms.map(function(m){return M[m-1]}).join(', ');
}

// ── Cine raspunde: un rol („@asist”) sau un nume scris de spital. Rolul da numele persoanei din Configurare cand exista, altfel denumirea lui.
var PLAN_ROLES={
  coord:{r:'coordinator',t:['coordonatorul echipei de prevenire','the IPC lead']},
  asist:{r:'asistent_igiena',t:['asistentul de prevenire a infecțiilor','the IPC nurse']},
  meddir:{r:'director_medical',t:['directorul medical','the medical director']},
  manager:{r:'manager',t:['managerul spitalului','the hospital manager']},
  waste:{r:'responsabil_deseuri',t:['responsabilul de deșeuri','the waste officer']},
  adm:{r:'administrator',t:['serviciul administrativ','facility management']},
  id:{r:'medic_bi',t:['medicul infecționist','the infectious diseases physician']},
  icu:{s:'icu',t:['asistentul-șef ATI','the ICU head nurse']},
  surg:{s:'surg',t:['asistentul-șef Chirurgie','the surgery head nurse']},
  or:{s:'or',t:['asistentul-șef de bloc operator','the theatre head nurse']},
  cssd:{t:['responsabilul de sterilizare','the sterilisation lead']},
  heads:{t:['șefii de secție','the heads of ward']},
  nurses:{t:['asistenții-șefi','the head nurses']},
  lab:{t:['laboratorul','the laboratory']},
  pharm:{t:['farmacia','the pharmacy']},
  occ:{t:['medicina muncii','occupational health']},
  treat:{t:['medicul curant','the treating physician']},
  spec:{t:['comisia de specialitate','the assigned specialist']}
};
function planWho(x,isEN){
  x=String(x||'');if(x.charAt(0)!=='@')return x;
  var r=PLAN_ROLES[x.slice(1)];if(!r)return x.slice(1);
  if(r.r){var p=(CFG.personnel||[]).find(function(q){return q&&q.role===r.r&&q.name});if(p)return p.name}
  if(r.s){var id=planSecs(r.s)[0],s=id&&(CFG.sections||[]).find(function(q){return q.id===id});if(s&&s.ipc_responsible)return s.ipc_responsible}
  return plL(r.t,isEN);
}

// ── Sectiile de un fel (id-uri): dupa tip, apoi dupa nume, in ambele limbi
var _PLAN_SEC_RE={
  icu:/\bati\b|terapie intensiv|anestezie|\bicu\b|\bitu\b|intensive care|critical care/,
  surg:/chirurg|ortoped|\burolog|ginecolog|obstetric|\borl\b|oftalmolog|neurochirurg|surg|orthop|gyn/,
  kids:/pediatr|neonat|nou-nascut|maternit|obstetric|paediatr|newborn/
};
function planSecs(kind){
  var bedT={sectie:1,compartiment:1};
  return (CFG.sections||[]).filter(function(s){if(!s||s.active===false)return false;var n=_seedNorm(s.name).toLowerCase();
    if(kind==='bed')return !!bedT[s.type]&&(+s.beds>0||(s.bed_periods||[]).length>0);
    if(kind==='or')return s.type==='bloc_operator';
    return !!bedT[s.type]&&_PLAN_SEC_RE[kind].test(n)}).map(function(s){return s.id});
}
function planSecNames(ids,max){
  var n=(ids||[]).map(function(id){return rSec(id)}),E=CFG.lang==='en';
  if(max&&n.length>max)return n.slice(0,max).join(', ')+(E?' and '+(n.length-max)+' more':' și încă '+(n.length-max));
  return n.join(', ');
}

// ── Biblioteca obiectivelor. codes = codurile din pagina Obiective (OBJ_TEMPLATES); un obiectiv fara cod (testele biologice, autocontrolul) se
// calculeaza din registrul lui. u: 'p' procent, 'n' numar; f: cat de des se masoara
var PLAN_GR=[['sup','Supravegherea infecțiilor','Surveillance of infections'],['hh','Igiena mâinilor','Hand hygiene'],['dev','Dispozitive invazive','Invasive devices'],['surg','Chirurgie','Surgery'],
  ['env','Curățenie, biocide, sterilizare, autocontrol','Cleaning, biocides, sterilisation, environmental sampling'],['atb','Antibiotice','Antibiotics'],['org','Oameni, audit, focare','People, audit, outbreaks'],['x','Obiective adăugate de spital','Objectives added by the hospital']];
var PLAN_OBJ=[
  {k:'rate',codes:['3'],g:'sup',t:['Rata IAAM la 1000 zile-pacient','HAI rate per 1000 patient-days'],u:'n',who:'@coord',f:'m'},
  {k:'rep',codes:['4'],g:'sup',t:['Cazuri raportate în 24 de ore','Cases reported within 24 hours'],u:'p',who:'@coord',f:'m'},
  {k:'hands',codes:['1'],g:'hh',t:['Respectarea celor 5 momente','Compliance with the 5 moments'],u:'p',who:'@asist',f:'q'},
  {k:'equip',codes:['2'],g:'hh',t:['Puncte de îngrijire dotate complet','Fully equipped points of care'],u:'p',who:'@manager',f:'s'},
  {k:'cauti',codes:['6'],g:'dev',t:['Infecții urinare pe sondă, la 1000 zile-sondă','Catheter-associated urinary infections per 1000 catheter-days'],u:'n',who:'@icu',f:'m',rel:'bed'},
  {k:'clabsi',codes:['7'],g:'dev',t:['Infecții pe cateter central, la 1000 zile-cateter','Central line infections per 1000 line-days'],u:'n',who:'@icu',f:'m',rel:'icu'},
  {k:'vap',codes:['8'],g:'dev',t:['Pneumonii la pacienții ventilați, la 1000 zile-ventilator','Ventilator-associated pneumonia per 1000 ventilator-days'],u:'n',who:'@icu',f:'m',rel:'icu'},
  {k:'ssi',codes:['9'],g:'surg',t:['Infecții de plagă operatorie, din intervenții','Surgical site infections, % of procedures'],u:'p',who:'@surg',f:'q',rel:'surg'},
  {k:'preop',codes:['10','20'],g:'surg',t:['Pregătirea preoperatorie, la audit','Preoperative preparation, at audit'],u:'p',who:'@surg',f:'q',rel:'surg'},
  {k:'clean',codes:['11'],g:'env',t:['Curățenie și dezinfecție, la audit','Cleaning and disinfection, at audit'],u:'p',who:'@asist',f:'b'},
  {k:'rot',codes:['12'],g:'env',t:['Rotația biocidelor, la audit','Biocide rotation, at audit'],u:'p',who:'@asist',f:'q'},
  {k:'ster',codes:['13','14'],g:'env',t:['Sterilizarea, la audit','Sterilisation, at audit'],u:'p',who:'@cssd',f:'t'},
  {k:'bio',codes:[],g:'env',t:['Teste biologice de sterilizare conforme','Compliant biological sterilisation tests'],u:'p',who:'@cssd',f:'c',tgt:100,op:'gte'},
  {k:'ac',codes:[],g:'env',t:['Probe de autocontrol conforme','Compliant environmental samples'],u:'p',who:'@asist',f:'m',tgt:95,op:'gte'},
  {k:'ddd',codes:['15'],g:'atb',t:['Consum, DDD la 100 zile-pacient','Consumption, DDD per 100 patient-days'],u:'n',who:'@meddir',f:'q'},
  {k:'access',codes:['16'],g:'atb',t:['Antibiotice din grupa Access','Antibiotics from the Access group'],u:'p',who:'@meddir',f:'q'},
  {k:'train',codes:['17'],g:'org',t:['Personal instruit în an','Staff trained in the year'],u:'p',who:'@asist',f:'q'},
  {k:'score',codes:['18'],g:'org',t:['Scorul mediu la audit','Mean audit score'],u:'p',who:'@coord',f:'q'},
  {k:'react',codes:['5'],g:'org',t:['Ore de la suspiciune la măsuri, ultimul focar','Hours from suspicion to measures, last outbreak'],u:'n',who:'@coord',f:'e',ev:true},
  {k:'ctrl',codes:['19'],g:'org',t:['Ore până la control, ultimul focar închis','Hours to control, last closed outbreak'],u:'n',who:'@coord',f:'e',ev:true}
];
var PLAN_FREQ={m:['lunar','monthly'],q:['trimestrial','quarterly'],s:['semestrial','every 6 months'],t:['de 3 ori pe an','3 times a year'],b:['la 2 luni','every 2 months'],c:['permanent','continuously'],e:['la focar','at each outbreak'],w:['săptămânal','weekly'],d:['zilnic','daily'],y:['anual','yearly']};

// ── Cifrele anului analizat. Obiect simplu (se poate salva), fara texte in vreo limba: id-uri de sectii, tipuri de proba si categorii de audit.
async function planFacts(base){
  base=+base;
  var lim=monthsComplete(base),ha=await getHospitalActivity(base),lm=0,m;
  for(m=1;m<=lim;m++)if(_haEntered((ha.months[m-1]||{}).omzile))lm=m;
  if(!lm){for(var st of ['iaam','autocontrol','atb_consum']){var e=dataLastMonth(await ga(st),base);if(e>lm)lm=Math.min(e,Math.max(lim,1))}}
  if(!lm)lm=Math.max(lim,1);
  var F={base:base,lm:lm,made:todayISO()},D=await collectAllData(base,{m1:1,m2:lm});
  // activitatea si infectiile: lunile cu zile-pacient, aceleasi in amandoi anii (haPeriod). O luna in care anul trecut (sau, la externari, si anul
  // analizat) nu are numarul scris face raportul fals: atunci cifra anului trecut lipseste si documentul spune lunile (F.missP), nu o scadere inventata
  var hm=D.haP&&!D.haP.none?D.haP.months:[],haPv=await getHospitalActivity(base-1),omzP=0,ext=0,extP=0,
    gap=function(h,k){return hm.filter(function(x){return !_haEntered(((h.months||[])[x-1]||{})[k])})};
  for(m of hm){omzP+=await getOmZileForPeriod(base-1,m,m)||0;ext+=await getExternatiForPeriod(base,m,m)||0;extP+=await getExternatiForPeriod(base-1,m,m)||0}
  var ia=iaamRateCases(hm.length?D.iaR:D.ia),iaP=iaamRateCases(D.pIaP),mdr=iaamMdrStats(ia),mdrP=iaamMdrStats(iaP);
  F.missP=gap(haPv,'omzile');if(F.missP.length||!hm.length)omzP=null;if(gap(haPv,'externati').length||!hm.length)extP=null;if(gap(ha,'externati').length)ext=null;
  if(F.missP.length===hm.length)F.missP=[];   // anul trecut fara nicio zi-pacient: nu e o lipsa partiala, coloana lui e „—”
  F.missE=gap(ha,'externati');F.missEP=gap(haPv,'externati');[F.missE,F.missEP].forEach(function(x){if(x.length===hm.length)x.length=0});
  F.miss=hm.length?PLAN_ALL.slice(0,lm).filter(function(x){return hm.indexOf(x)<0}):[];
  F.months=hm;F.omz=D.omZile||0;F.omzP=omzP;F.ext=ext;F.extP=extP;
  var bySec={},add=function(L,i){L.forEach(function(r){var k=r.section||'';(bySec[k]=bySec[k]||[0,0])[i]++})};add(ia,0);add(iaP,1);
  F.iaam={n:ia.length,nP:iaP.length,rate:rate1000(ia.length,F.omz),rateP:iaP.length?rate1000(iaP.length,omzP):null,r100:ratePer100(ia.length,ext),r100P:iaP.length?ratePer100(iaP.length,extP):null,
    mdr:mdr.mdr,elig:mdr.elig,mdrP:mdrP.mdr,eligP:mdrP.elig,out:(D.iaOut&&D.iaOut.n)||0,
    sec:Object.keys(bySec).filter(Boolean).map(function(k){return [k,bySec[k][0],bySec[k][1]]}).sort(function(a,b){return b[1]-a[1]||b[2]-a[2]})};
  // ocuparea pe sectiile cu paturi (secOccupancyDetail), si pe spital, ponderat cu zilele-pat
  var occ=async function(y){var s=0,w=0,hi=0,n=0,T=(bmVal('activity','occupancy_high')||{}).value;
    for(var id of planSecs('bed')){var sec=(CFG.sections||[]).find(function(x){return x.id===id}),d=await secOccupancyDetail(id,y,1,lm);if(d.pct===null)continue;
      var bd=secBedDays(sec,y,1,lm)*d.n/d.of;s+=d.pct*bd;w+=bd;n++;if(T&&d.pct>T)hi++}
    return {pct:w>0?s/w:null,n:n,hi:hi}};
  F.occ=await occ(base);F.occP=(await occ(base-1)).pct;
  // autocontrolul microbiologic: acelasi verdict ca pagina (acFamCount); pe tip de proba si pe sectie x tip
  var au=D.au,cA=acFamCount('micro',au),cP=acFamCount('micro',D.pAuP),T={},S={};
  au.forEach(function(r){var bad=r.result!=='conform'?1:0,t=T[r.probe_type]||(T[r.probe_type]=[0,0]);t[0]++;t[1]+=bad;
    var s=S[r.section]||(S[r.section]={}),q=s[r.probe_type]||(s[r.probe_type]=[0,0]);q[0]++;q[1]+=bad});
  F.ac={n:cA.n,conf:cA.conf,pct:cA.n?cA.pct:null,nP:cP.n,confP:cP.conf,pctP:cP.n?cP.pct:null,lm:dataLastMonth(au,base)||lm,
    types:Object.keys(T).map(function(k){return [k,T[k][0],T[k][1]]}).sort(function(a,b){return b[2]-a[2]||b[1]-a[1]}),sec:S};
  var inP=function(r){var d=parseDate(r.date);return +r.year===base&&d&&d.getMonth()<lm};
  var uv=acFamCount('uv',(await ga('uvcheck')).filter(inP)),at=(await ga('atp')).filter(inP),aA=acFamCount('atp',at),aP=acFamCount('prot',at);
  F.uv={n:uv.n,conf:uv.conf};F.atp={n:aA.n,conf:aA.conf};F.prot={n:aP.n,conf:aP.conf};
  // auditurile: scorul mediu pe categorie; igiena mainilor si pe luni
  var ad=D.audits,A={};ad.forEach(function(a){if(a.audit_type)(A[a.audit_type]=A[a.audit_type]||[]).push(a)});
  F.aud=Object.keys(A).map(function(k){return {at:k,n:A[k].length,np:audNoPct(A[k]),avg:_avg1(audPctList(A[k]))}});F.audN=ad.length;
  var igm=(activeIpcCats().find(function(c){return c.audit_type==='igm'})||{}).id,HM={};
  (A[igm]||[]).forEach(function(a){var d=parseDate(a.date);if(d)(HM[d.getMonth()+1]=HM[d.getMonth()+1]||[]).push(a)});
  F.hh=Object.keys(HM).map(Number).sort(function(a,b){return a-b}).map(function(x){return [x,_avg1(audPctList(HM[x]))]}).filter(function(x){return x[1]!==null});
  F.trn=await trainingCoverage(base);F.trnN=D.trainings.length;
  F.trnY=(await ga('trainings')).filter(function(t){return trainingYear(t)===base}).length;if(!F.trnY)F.trn.pct=null;   // niciun proces-verbal in tot anul (ca procentul): lipsa datelor, nu 0 % instruiti
  // antibioticele: DDD la 100 zile-pacient pe lunile cu ambele cifre (dddPeriod), pe sectii; grupele OMS pe aceleasi luni in amandoi anii
  var atb=(await ga('atb_consum')).filter(function(r){return +r.month<=lm||+r.year!==base}),rng=PLAN_ALL.slice(0,lm),PD=await dddPeriod(atb,base,'',rng);
  if(atb.some(function(r){return +r.year===base})){
    var own=atb.filter(function(r){return +r.year===base}),yy=await dddYoY(atb,base,'',PD),aw=dddAccessYoY(atb,base,PD.months),mx=buildConsumMatrix(own,base),sr=[];
    for(var id of Object.keys(own.reduce(function(o,r){if(r.section)o[r.section]=1;return o},{}))){var L=own.filter(function(r){return r.section===id}),p=await dddPeriod(L,base,id,rng),q=dddRateOn(L,p);if(q!==null)sr.push([id,Math.round(q*10)/10])}
    F.atb={ddd:dddRateOn(own,PD),dddP:yy.same?yy.prev:null,months:PD.months,sec:sr.sort(function(a,b){return b[1]-a[1]}),aw:[mx.totals.pctAccess,mx.totals.pctWatch,mx.totals.pctReserve],
      awP:aw.same?[aw.prevT.pctAccess,aw.prevT.pctWatch,aw.prevT.pctReserve]:null,top:mx.totals.totalDDD>0?mx.rows.reduce(function(L,r){var c=atcCanon(r.atc,r.name),x=L.find(function(q){return q[0]===c});if(x)x[2]+=r.totalDDD||0;else L.push([c,r.name,r.totalDDD||0]);return L},[]).sort(function(a,b){return b[2]-a[2]}).slice(0,3).map(function(r){return [r[0],r[1],r[2]/mx.totals.totalDDD*100]}):[]};
  }
  F.restr=(CFG.atb_restricted||[]).map(function(x){return typeof x==='string'?x:(x&&x.atc)||''}).filter(Boolean);
  var ap=(await ga('atb_approvals')).filter(inP);F.appr={n:ap.length,ok:ap.filter(function(r){return r.decision==='avizat'}).length};
  // deseurile: kilograme pe cod, aceleasi luni in amandoi anii
  // msR = lunile cu cantitati ale fiecarui an: un an fara registru e „—” in tabel, iar lunile care lipsesc se spun
  var wl=dataLastMonth(D.de,base)||lm,wP=D.pDeP,msR=function(L){return PLAN_ALL.slice(0,wl).filter(function(x){return L.some(function(r){return +r.month===x&&(CFG.waste_codes||[]).some(function(w){return +r[w.id]>0})})})};
  F.waste={lm:wl,ms:msR(D.de),msP:msR(wP),rows:(CFG.waste_codes||[]).map(function(w){var s=function(L){return L.reduce(function(a,r){return a+(+r[w.id]||0)},0)};return [w.id,s(D.de),s(wP)]}).filter(function(r){return r[1]>0||r[2]>0})};
  var haz=(CFG.waste_codes||[]).filter(function(w){return w.category==='periculos'}),hz=function(L,ms){return L.reduce(function(a,r){return ms.indexOf(+r.month)<0?a:a+haz.reduce(function(b,w){return b+(+r[w.id]||0)},0)},0)};
  var wm=(D.wasteR&&D.wasteR.months)||[],wo=0,wOk=wm.every(function(x){return F.waste.msP.indexOf(x)>=0&&_haEntered((haPv.months[x-1]||{}).omzile)});for(m of wm)wo+=await getOmZileForPeriod(base-1,m,m)||0;
  F.waste.haz=D.wasteR&&D.wasteR.omz>0?hz(D.de,wm)/D.wasteR.omz:null;F.waste.hazP=wo>0&&wOk?hz(wP,wm)/wo:null;
  // focarele: deschise (din orice an) si inchise in anul analizat
  F.foc=(await ga('outbreaks')).filter(function(o){return o.status!=='inchis'||+o.year===base||yearOfDate(o.date_stop)===base}).map(function(o){
    return {id:o.id,name:o.name||'',path:o.pathogen||'',mdr:!!o.mdr,sec:o.sections||[],n:(o.case_ids||[]).length,open:o.status!=='inchis',start:o.date_start||'',stop:o.date_stop||'',todo:(o.actions||[]).filter(function(a){return a.status!=='finalizat'&&a.status!=='realizat'}).length}});
  F.icd=(await ga('icd_cases')).filter(function(r){return r.kind==='case'&&+r.year===base}).length;
  // expunerile accidentale si vaccinarea antihepatita B: doar totaluri pe categorii (Figura 3), niciodata un angajat
  var ae=await ga('aes_events');F.aes=ae.filter(function(r){return r.kind==='event'&&+r.year===base}).length;
  var vx=ae.filter(function(r){return r.kind==='fig3'&&+r.year<=base}).sort(function(a,b){return b.year-a.year})[0];
  F.vac=vx?{year:+vx.year,rows:_planStaffCats().map(function(k){var d=(vx.date||{})[k]||{};return [k,+d.angajat||0,(+d.vacc_inain||0)+(+d.vacc_anul||0),(+d.ac_prezenti||0)]}).filter(function(r){return r[1]>0})}:null;
  // harta de risc: ultimul an completat
  var rk=(await ga('ipc_registry')).filter(function(r){return r.kind==='risc'&&+r.year<=base+1}),ry=rk.reduce(function(a,r){return Math.max(a,+r.year||0)},0);
  F.risk=rk.filter(function(r){return +r.year===ry}).map(function(r){var f=riskFreqOf(r);return {sec:r.section,zone:r.zone||'',lv:r.level||'scazut',freq:f?f.v:'',rev:r.reviewed_date||''}});F.riskY=ry||null;
  // documentele si avizele produselor, cu data de expirare
  F.docs=(await ga('documents')).filter(function(d){return !!parseDate(d.date_expiry)}).map(function(d){return {n:d.name||'',e:d.date_expiry}}).sort(function(a,b){return a.e<b.e?-1:1});
  F.bio=(CFG.biocide_products||[]).filter(function(p){return p.active!==false}).map(function(p){var v=bioAvizLatest(p.avize);return {n:p.name||'',tp:p.product_type||'',use:Array.from(new Set((p.usage_profiles||[]).map(function(u){return u.use}).filter(Boolean))),e:(v&&v.date_expiry)||''}});
  F.abhrX={};F.abhr=_planAbhr(await ga('biocide'),base,hm,F.omz,omzP,F.abhrX);
  F.dd=['dd_urinar','dd_cvc','dd_ventil'].map(function(k){return (ha.months||[]).slice(0,lm).reduce(function(a,mo){return a+(+((mo.device_days||{})[k])||0)},0)});
  F.obj=await _planObjFacts(base,F);
  return F;
}
// Solutia alcoolica pentru maini, litri la 1000 zile-pacient (reperul OMS: 20): iesirile din registrul de biocide ale produselor TP1 cu alcool pentru maini,
// inmultite cu volumul scris in denumire („… 1L”, „… 500 ml”). Un produs iesit fara volum in denumire = nu se poate calcula (null), nu mai putin.
// La fel un an in care registrul nu acopera lunile zilelor-pacient: o luna fara nicio miscare, ori solutia inscrisa mai tarziu decat prima luna; litrii ar
// parea mai putini decat au fost. X = lunile fara miscari ale celor doi ani (c, p) si inceputul inscrierii solutiei (s), ca documentul sa spuna de ce.
function _planAbhr(mv,base,hm,omz,omzP,X){
  var P={};(CFG.biocide_products||[]).forEach(function(p){var n=_seedNorm((p.name||'')+' '+(p.active_substances||'')).toLowerCase(),h=_seedNorm(p.name||'').toLowerCase();
    if(p.product_type!=='TP1'||!/alcool|alcohol|etanol|ethanol|propan/.test(n)||!(/\bmaini|\bhand/.test(h)||(p.usage_profiles||[]).some(function(u){return u.use==='maini'})))return;
    var m=/(\d+(?:[.,]\d+)?)\s*(ml|l)\b/i.exec(p.name||'');P[p.id]=m?+m[1].replace(',','.')/(m[2].toLowerCase()==='ml'?1000:1):null});
  var at={},t0=1/0;mv.forEach(function(r){var x=+r.year*12+ +r.month;if(!(x>0))return;at[x]=1;if(P[r.product_id]!==undefined&&x<t0)t0=x});
  var miss=function(y){return hm.filter(function(m){return !at[y*12+m]||t0>y*12+m})},cov=function(y){return hm.length>0&&!miss(y).length};
  if(X&&t0<1/0){X.c=miss(base);X.p=omzP>0?miss(base-1):[]}
  var per=function(y,z){if(!cov(y))return null;var L=mv.filter(function(r){return r.type==='iesire'&&+r.year===y&&hm.indexOf(+r.month)>=0&&P[r.product_id]!==undefined});
    if(!L.length||!(z>0)||L.some(function(r){return P[r.product_id]===null}))return null;
    return L.reduce(function(a,r){return a+(+r.quantity||0)*P[r.product_id]},0)/z*1000};
  var a=per(base,omz),b=per(base-1,omzP);return a===null?null:{l:a,lP:b};
}
// categoriile de personal ale tabelului anual de vaccinare (aes.js, fig2:true = randurile oficiale)
function _planStaffCats(){return AES_CATEG.filter(function(c){return c.fig2}).map(function(c){return c.v})}
// testele biologice de sterilizare conforme, dintre probele de autocontrol pe tipuri ([tip, probe, neconforme])
function _planBioPct(types){var b=types.filter(function(t){return _PLAN_RE_BIO.test(_planProbeN(t[0]))}).reduce(function(a,t){return [a[0]+t[1],a[1]+t[2]]},[0,0]);return b[0]?Math.round((b[0]-b[1])/b[0]*1000)/10:null}
// cele doua obiective ale planului fara sablon in pagina Obiective (_calcAutoValue): probele de autocontrol si testele biologice ale anului
async function planObjValue(key,year){
  var L=(await ga('autocontrol')).filter(function(r){return +r.year===+year});
  if(key==='ac'){var c=acFamCount('micro',L);return c.n?c.pct:null}
  var T={};L.forEach(function(r){var t=T[r.probe_type]||(T[r.probe_type]=[r.probe_type,0,0]);t[1]++;if(r.result!=='conform')t[2]++});
  return _planBioPct(Object.keys(T).map(function(k){return T[k]}));
}
// valoarea, tinta si starea fiecarui obiectiv al bibliotecii, din pagina Obiective a anului analizat (aceleasi functii); un obiectiv care nu exista acolo
// se calculeaza dupa sablonul lui. Obiectivele adaugate de spital intra cu cheia x<cod>.
async function _planObjFacts(base,F){
  var all=(await ga('objectives')).filter(function(o){return +o.year===base}),out={},used={};
  for(var L of PLAN_OBJ){
    if(!L.codes.length){
      var v=L.k==='ac'?F.ac.pct:_planBioPct(F.ac.types);
      var tg=L.k==='ac'&&bmVal('autocontrol','overall_conformity')?bmVal('autocontrol','overall_conformity').value:L.tgt;
      var ow=all.filter(function(q){return q.plan_key===L.k});ow.forEach(function(q){used[q.id]=1});ow=ow[0];   // scris de planul anului trecut: tinta lui, o singura data
      if(ow&&ow.target!==''&&ow.target!=null)tg=+ow.target;var oo=(ow&&ow.operator)||L.op;
      out[L.k]={v:v,target:tg,op:oo,on:!ow||ow.active!==false,st:_getObjStatus(v,tg,oo)};continue}
    var o=null;for(var c of L.codes){var x=all.find(function(q){return String(q.code)===c&&q.standard!==false});if(x){used[x.id]=1;if(!o)o=x}}
    if(!o){var t=OBJ_TEMPLATES.find(function(q){return q.code===L.codes[0]});o=Object.assign({year:base,ipc_category_id:_resolveIpcCatId(t.ipc_cat_name),target:t.target_default,active:true,recorded_values:[]},t)}
    var val=await _objCurrentValue(o,base);if(val===undefined||val==='')val=null;
    if(L.k==='train'&&!F.trnY&&o.source_type==='auto'){var rv=o.recorded_values||[];val=rv.length?rv[rv.length-1].value:null}
    out[L.k]={v:val,target:o.target,op:o.operator,on:o.active!==false,st:_getObjStatus(val,o.target,o.operator)};
  }
  for(var q of all){if(used[q.id]||q.active===false||PLAN_OBJ.some(function(L){return L.codes.indexOf(String(q.code))>=0&&q.standard!==false}))continue;
    var vv=await _objCurrentValue(q,base);if(vv===undefined||vv==='')vv=null;
    out['x'+q.code]={v:vv,target:q.target,op:q.operator,on:true,st:_getObjStatus(vv,q.target,q.operator),ext:{t:[q.title_ro||q.title_en||'',q.title_en||q.title_ro||''],u:q.unit||'',f:q.frequency||'',src:q.id}}}
  return out;
}

// ── Biblioteca activitatilor prioritare: una pentru fiecare obiectiv sau risc. due: {d:'LL-ZZ'} data, {ms:[luni]} programul, {s:[ro,en]} text
var PLAN_ACT={
  foc:{t:['Măsurile rămase din focar: probe de mediu, audit de igiena mâinilor, revizuirea antibioticelor folosite','Remaining outbreak measures: environmental samples, hand hygiene audit, review of the antibiotics used'],who:'@coord',due:{d:'01-31'},ev:['raport de focar','outbreak report']},
  rate:{t:['Analiza cazurilor în secțiile cu cele mai multe infecții, cu măsuri stabilite pe fiecare secție','Review of cases in the wards with the most infections, with measures agreed per ward'],who:'@coord',due:{ms:PLAN_Q},ev:['proces-verbal','minutes']},
  rep:{t:['Anunțarea cazului în ziua confirmării, de către un responsabil numit în fiecare secție','Reporting of each case on the day of confirmation, by a named person in every ward'],who:'@coord',due:{d:'01-31'},ev:['data raportării, în fișă','reporting date on the case form']},
  hands:{t:['Observarea directă a celor 5 momente, cu rezultatul spus pe loc','Direct observation of the 5 moments, with feedback on the spot'],who:'@asist',due:{ms:PLAN_Q},ev:['fișa de observare','observation form']},
  equip:{t:['Inventarul punctelor de igienă; dozatoarele lipsă, înlocuite','Inventory of hand hygiene points; missing dispensers replaced'],who:'@manager',due:{d:'03-31'},ev:['audit de dotare','equipment audit']},
  cauti:{t:['Întrebarea „mai e necesară sonda?”, pusă zilnic la vizită; sonda scoasă în aceeași zi când nu mai e','The question “is the catheter still needed?” asked at every round; removal the same day when it is not'],who:'@icu',due:{d:'02-28'},ev:['fișa sondei, audit','catheter form, audit']},
  clabsi:{t:['Lista de verificare la montarea cateterului central; necesitatea lui, reevaluată zilnic','Checklist at central line insertion; daily review of the need for the line'],who:'@icu',due:{d:'02-28'},ev:['fișa cateterului, audit','line form, audit']},
  vap:{t:['Pachetul de măsuri la pacientul ventilat, verificat la pat','Ventilator care bundle, checked at the bedside'],who:'@icu',due:{d:'02-28'},ev:['audit lunar','monthly audit']},
  ssi:{t:['Urmărirea plăgii după externare; fiecare infecție de plagă, analizată cu echipa operatorie','Post-discharge wound follow-up; every wound infection reviewed with the surgical team'],who:'@surg',due:{d:'03-31'},ev:['fișa de urmărire','follow-up form']},
  preop:{t:['Lista de verificare preoperatorie la toate intervențiile programate','Preoperative checklist for all elective procedures'],who:'@surg',due:{d:'03-31'},ev:['audit trimestrial','quarterly audit']},
  clean:{t:['Curățenia zonelor cu scor mic, refăcută cu demonstrație practică și verificată cu marcaj UV','Cleaning of low-scoring areas repeated with a practical demonstration and checked with UV markers'],who:'@asist',due:{d:'03-31'},ev:['audit, probe UV','audit, UV checks']},
  rot:{t:['Graficul de rotație a biocidelor, afișat și verificat la fiecare schimbare','Biocide rotation schedule displayed and checked at every change'],who:'@asist',due:{ms:PLAN_Q1},ev:['registrul de biocide','biocide register']},
  ster:{t:['Neconformitățile de la auditul sterilizării, corectate și reverificate în 30 de zile','Findings of the sterilisation audit corrected and checked again within 30 days'],who:'@cssd',due:{d:'02-28'},ev:['audit repetat','repeat audit']},
  bio:{t:['Aparatul cu test biologic neconform, oprit și verificat; șarjele de la ultimul test bun, rechemate','Steriliser with a failed biological test stopped and checked; loads since the last good test recalled'],who:'@cssd',due:{d:'01-31'},ev:['buletine, registru','lab reports, register']},
  ac:{t:['Curățenia și dezinfecția refăcute în aceeași zi; probă de control la 7 zile după orice neconformitate','Cleaning and disinfection repeated the same day; control sample 7 days after any non-conformity'],who:'@asist',due:{d:'01-31'},ev:['buletine','lab reports']},
  o2:{t:['Barbotoare: apă sterilă schimbată zilnic; probă de control la 7 zile după orice neconformitate','Oxygen humidifiers: sterile water changed daily; control sample 7 days after any non-conformity'],who:'@asist',due:{d:'01-31'},ev:['buletine','lab reports']},
  cdi:{t:['Clostridioides difficile: izolare din prima zi, spălare cu apă și săpun, produs sporicid','Clostridioides difficile: isolation from day one, washing with soap and water, sporicidal product'],who:'@coord',due:{d:'02-28'},tg:['toate cazurile izolate în ziua suspiciunii','all cases isolated on the day of suspicion'],ev:['registrul ICD','CDI register']},
  ddd:{t:['Reevaluarea scrisă a tuturor antibioticelor la 48–72 de ore','Written review of all antibiotics at 48–72 hours'],who:'@meddir',due:{d:'03-31'},ev:['raport trimestrial','quarterly report']},
  access:{t:['Ghidul spitalului pune grupa Access pe primul loc acolo unde se potrivește; grupele, discutate cu secțiile','Hospital guideline puts the Access group first wherever suitable; groups discussed with the wards'],who:'@meddir',due:{d:'02-28'},ev:['ghid aprobat','approved guideline']},
  train:{t:['Instruire pe secții, cu recuperare pentru absenți','Training by ward, with catch-up sessions for those absent'],who:'@asist',due:{s:['ian.–nov.','Jan.–Nov.'],d:'11-30'},ev:['proces-verbal, test','minutes, test']},
  score:{t:['Secțiile cu scor mic la două audituri la rând: măsuri scrise, audit repetat în 30 de zile','Wards scoring low at two audits in a row: written measures, repeat audit within 30 days'],who:'@coord',due:{ms:PLAN_Q},ev:['rapoarte de audit','audit reports']},
  react:{t:['Lista de verificare pentru prima zi de focar, exersată cu fiecare secție','Checklist for day one of an outbreak, practised with every ward'],who:'@coord',due:{d:'03-31'},ev:['raportul exercițiului','exercise report']},
  ctrl:{t:['Planul de măsuri al focarului, urmărit zilnic până la control','Outbreak action plan followed daily until control'],who:'@coord',due:{d:'03-31'},ev:['raport de focar','outbreak report']},
  x:{t:['Măsurile prin care se atinge ținta, stabilite cu responsabilul','Measures to reach the target, agreed with the person responsible'],who:'@coord',due:{d:'03-31'},ev:['raport','report']}
};
// ce lipseste cand un obiectiv nu are valoare: activitatea devine strangerea datelor
var PLAN_NODATA={
  rate:['zilele-pacient și cazurile, introduse lunar','patient-days and cases, entered monthly'],rep:['data confirmării și data raportării, pe fiecare fișă','confirmation and reporting dates on every case form'],
  hands:['auditul de igienă a mâinilor','the hand hygiene audit'],equip:['auditul de dotare a punctelor de igienă','the audit of hand hygiene points'],
  cauti:['zilele-sondă, introduse lunar','catheter-days, entered monthly'],clabsi:['zilele-cateter, introduse lunar','line-days, entered monthly'],vap:['zilele-ventilator, introduse lunar','ventilator-days, entered monthly'],
  ssi:['procentul infecțiilor de plagă din operații, scris pe pagina Obiective','the percentage of operations with a wound infection, entered on the Objectives page'],preop:['auditul preoperator','the preoperative audit'],clean:['auditul de curățenie','the cleaning audit'],rot:['auditul de rotație a biocidelor','the biocide rotation audit'],
  ster:['auditul sterilizării','the sterilisation audit'],bio:['rezultatele testelor biologice','the results of biological tests'],ac:['probele de autocontrol','the environmental samples'],ddd:['consumul de antibiotice și zilele-pacient, lunar','antibiotic consumption and patient-days, monthly'],
  access:['consumul de antibiotice, lunar','antibiotic consumption, monthly'],train:['numărul de angajați de instruit și procesele-verbale','the number of staff to train and the training minutes'],score:['auditurile din program','the scheduled audits']
};
// ce lipseste cu adevarat: rata si consumul au doua surse, iar una poate fi deja introdusa
function planNoData(k,F){
  if(k==='rate'&&F.iaam&&F.iaam.n>0)return ['zilele-pacient, introduse lunar','patient-days, entered monthly'];
  if(k==='ddd'&&F.omz>0&&!F.atb)return PLAN_NODATA.access;
  if(k==='ddd'&&F.atb)return ['zilele-pacient, introduse lunar','patient-days, entered monthly'];
  return PLAN_NODATA[k];
}
// „ai atins 12 din cele 19 tinte masurate”; cu o singura tinta masurata, propozitia o spune in cuvinte
function planMetText(M,per,isEN){
  if(M.measured===1)return isEN?'In '+per+' the only measured target was '+(M.met?'met.':'not met.'):'În '+per+' singura țintă măsurată '+(M.met?'a fost atinsă.':'nu a fost atinsă.');
  return isEN?'In '+per+' you met '+M.met+' of the '+M.measured+' measured targets.':'În '+per+' ai atins '+M.met+' din cele '+roNum(M.measured,'ținte măsurate','țintă măsurată')+'.';
}
// datele care nu se introduc lunar: auditurile au lunile programului (PLAN_AUD), personalul de instruit se introduce la inceputul anului
var PLAN_ND_DUE={hands:{ms:PLAN_Q},equip:{ms:[3,9]},preop:{ms:PLAN_Q},clean:{ms:PLAN_ODD},rot:{ms:PLAN_Q1},ster:{ms:[2,6,10]},score:{ms:PLAN_Q},train:{d:'01-31'}};

// ── Biblioteca riscurilor. obj = obiectivele care il dovedesc; i = impactul; act = activitatea cand riscul nu are obiectiv
var PLAN_RISK={
  vap:{obj:['vap'],i:4,t:['Pneumonie la pacientul ventilat','Pneumonia in ventilated patients'],w:'icu',cause:['ventilație prelungită, sedare, igienă orală neregulată','prolonged ventilation, sedation, irregular oral care'],ex:'hii_iap',add:['pachet de măsuri verificat la pat, audit lunar','care bundle checked at the bedside, monthly audit']},
  hands:{obj:['hands','equip'],i:4,t:['Transmitere prin mâini','Transmission by hands'],w:'all',cause:['dozatoare lipsă, timp puțin între pacienți','missing dispensers, little time between patients'],ex:'igm',add:['dozatoare completate, rezultat spus pe loc, consum urmărit','dispensers filled in, feedback on the spot, consumption followed']},
  rate:{obj:['rate'],i:4,t:['Infecții peste nivelul propus','Infections above the target'],w:'top',cause:['măsuri aplicate inegal între secții','measures applied unevenly across wards'],add:['analiza cazurilor pe secții, măsuri țintite','case review by ward, targeted measures']},
  cauti:{obj:['cauti'],i:3,t:['Infecție urinară pe sondă','Catheter-associated urinary infection'],w:'bed',cause:['sonde păstrate mai mult decât e nevoie','catheters kept longer than needed'],ex:'hii_itu',add:['reevaluare zilnică, scoatere la timp','daily review, timely removal']},
  clabsi:{obj:['clabsi'],i:4,t:['Infecție pe cateter central','Central line infection'],w:'icu',cause:['montare fără toate barierele sterile, pansament întreținut inegal','insertion without full sterile barriers, uneven dressing care'],ex:'hii_cvc',add:['listă de verificare la montare, reevaluare zilnică','insertion checklist, daily review']},
  ssi:{obj:['ssi','preop'],i:4,t:['Infecție de plagă operatorie','Surgical site infection'],w:'surg',cause:['pregătire incompletă, urmărire oprită la externare','incomplete preparation, follow-up ending at discharge'],ex:'preoperator',add:['listă de verificare, urmărire după externare','checklist, follow-up after discharge']},
  cdi:{obj:[],i:4,t:['Clostridioides difficile','Clostridioides difficile'],w:'bed',cause:['suspiciune târzie, spori rezistenți la alcool','late suspicion, spores resistant to alcohol'],add:['izolare din prima zi, produs sporicid, spălare cu apă și săpun','isolation from day one, sporicidal product, washing with soap and water']},
  probe:{obj:['ac'],i:3,w:'probe',cause:['curățenie sau dezinfecție incompletă','incomplete cleaning or disinfection'],add:['refacere în aceeași zi, probă de control la 7 zile','repeat the same day, control sample at 7 days']},
  ster:{obj:['ster','bio'],i:5,t:['Instrumentar insuficient sterilizat','Inadequately sterilised instruments'],w:'cssd',cause:['etape sărite, teste neefectuate','skipped steps, tests not done'],ex:'sterilizare',add:['corectare și reverificare în 30 de zile','correction and re-check within 30 days']},
  clean:{obj:['clean','rot'],i:4,t:['Curățenie și dezinfecție insuficiente','Insufficient cleaning and disinfection'],w:'all',cause:['timp puțin între pacienți, soluții preparate greșit','little time between patients, wrongly prepared solutions'],ex:'curatenie',add:['demonstrație practică, marcaj UV','practical demonstration, UV markers']},
  ddd:{obj:['ddd','access'],i:5,t:['Rezistență din consumul de antibiotice','Resistance driven by antibiotic use'],w:'ddd',cause:['tratamente continuate fără reevaluare','treatments continued without review'],add:['reevaluare la 48–72 de ore, raport pe secții','review at 48–72 hours, report by ward']},
  train:{obj:['train'],i:3,t:['Personal neinstruit','Untrained staff'],w:'all',cause:['ture, absențe, personal nou','shifts, absences, new staff'],add:['sesiuni de recuperare, instruire înainte de prima zi','catch-up sessions, training before the first day']},
  late:{obj:['rep'],i:3,t:['Cazuri găsite târziu','Cases found late'],w:'all',cause:['cazul anunțat după externare sau după buletin','case reported after discharge or after the lab report'],add:['responsabil de raportare în fiecare secție','person responsible for reporting in every ward']},
  score:{obj:['score'],i:3,t:['Practici aplicate inegal','Practices applied unevenly'],w:'all',cause:['neconformități care se repetă la audit','findings repeated at audit'],add:['măsuri scrise, audit repetat','written measures, repeat audit']},
  outb:{obj:['react','ctrl'],i:4,t:['Răspuns întârziat la focar','Delayed outbreak response'],w:'all',cause:['pași nestabiliți dinainte','steps not agreed in advance'],add:['listă de verificare, exercițiu','checklist, exercise']}
};
var _PLAN_RE_BIO=/biologi/,_PLAN_RE_STAFF=/exsud|exud|nazal|nazo|nasal|nasoph|throat|portaj|carrier/,_PLAN_RE_HANDS=/\bmaini|\bmainilor|hand/,_PLAN_RE_O2=/barbot|umidific|humidif/;
function _planProbeN(id){return _seedNorm(rProbe(id)).toLowerCase()}
// tipul de proba cu cea mai mare parte neconforma (cel putin 2 probe si 10 %), in afara mainilor si a personalului, care au masurile lor
function planWorstProbe(F){
  return (F.ac.types||[]).filter(function(t){var n=_planProbeN(t[0]);return t[2]>=2&&t[2]/t[1]>=.1&&!_PLAN_RE_BIO.test(n)&&!_PLAN_RE_STAFF.test(n)&&!_PLAN_RE_HANDS.test(n)}).sort(function(a,b){return b[2]/b[1]-a[2]/a[1]})[0]||null;
}

// ── Activitatile permanente. cal = lunile in care intra in Calendar (cele zilnice nu intra)
var PLAN_PG=[['sup','Supraveghere și raportare','Surveillance and reporting'],['env','Mediu, sterilizare, deșeuri, apă','Environment, sterilisation, waste, water'],['org','Audit, oameni, conducere','Audit, people, management']];
var PLAN_PERM=[
  {k:'find',g:'sup',t:['Căutarea activă a cazurilor în secții','Active case finding on the wards'],who:'@coord',due:{s:['zilnic','daily']},tg:['raportate în 24 h ≥ 95 %','reported within 24 h ≥ 95%'],ev:['fișe, registru','forms, register']},
  {k:'send',g:'sup',nat:1,who:'@coord',tg:['la termen 100 %','100% on time'],ev:['dovada transmiterii','proof of submission']},
  {k:'dev',g:'sup',t:['Zile-dispozitiv și infecții pe dispozitive','Device-days and device-associated infections'],who:'@icu',due:{ms:PLAN_ALL},tg:['12 luni complete','12 complete months'],ev:['fișe, statistici','forms, statistics'],w:'bed'},
  {k:'mdr',g:'sup',t:['Germeni multirezistenți și alerte','Multidrug-resistant organisms and alerts'],who:'@coord',due:{ms:PLAN_ALL},tg:['fiecare caz analizat','every case reviewed'],ev:['registrul de alerte','alert register']},
  {k:'pps',g:'sup',t:['Studiul de prevalență de moment','Point prevalence survey'],who:'@coord',due:{ms:[5]},cal:1,tg:['toate secțiile','all wards'],ev:['raportul studiului','survey report'],w:'bed'},
  {k:'env',g:'env',an:2,t:['Autocontrolul microbiologic și testele rapide','Environmental sampling and rapid tests'],who:'@asist',due:{ms:PLAN_ALL},tg:['probe conforme ≥ 95 %','compliant samples ≥ 95%'],ev:['buletine','lab reports']},
  {k:'cln',g:'env',an:3,t:['Curățenia și dezinfecția pe niveluri de risc','Cleaning and disinfection by risk level'],who:'@nurses',due:{s:['zilnic','daily']},tg:['≥ 95 % la audit','≥ 95% at audit'],ev:['grafice, audit','schedules, audit']},
  {k:'bioc',g:'env',t:['Rotația biocidelor','Biocide rotation'],who:'@asist',due:{ms:PLAN_Q1},cal:1,tg:['100 %','100%'],ev:['registrul de biocide','biocide register']},
  {k:'stest',g:'env',t:['Testele aparatelor de sterilizare','Steriliser tests'],who:'@cssd',due:{s:['zilnic','daily']},tg:['100 %','100%'],ev:['registrul de sterilizare','sterilisation register']},
  {k:'wst',g:'env',an:8,t:['Colectarea și predarea deșeurilor','Collection and handover of waste'],who:'@waste',due:{ms:PLAN_ALL},tg:['100 %','100%'],ev:['fișa internă','internal record']},
  {k:'wat',g:'env',an:9,t:['Apa și dăunătorii','Water and pest control'],who:'@adm',due:{s:['conform anexei','as in the annex']},tg:['toate acțiunile făcute','all actions done'],ev:['buletine, procese-verbale','lab reports, minutes']},
  {k:'aud',g:'org',an:5,t:['Programul de audit','Audit programme'],who:'@coord',due:{s:['conform anexei','as in the annex']},tg:['scor mediu ≥ 90 %','mean score ≥ 90%'],ev:['rapoarte de audit','audit reports']},
  {k:'vac',g:'org',an:10,t:['Vaccinarea personalului','Staff vaccination'],who:'@occ',due:{s:['conform anexei','as in the annex']},tg:['oferită tuturor','offered to all'],ev:['evidența agregată','aggregate record']},
  {k:'exe',g:'org',t:['Exercițiu de răspuns la focar','Outbreak response exercise'],who:'@coord',due:{ms:[10]},cal:1,tg:['cel puțin unul pe an','at least one per year'],ev:['raportul exercițiului','exercise report']},
  {k:'com',g:'org',nat:1,who:'@coord',due:{ms:[4,7,10,12]},cal:1,tg:['4 analize','4 reviews'],ev:['proces-verbal','minutes']},
  {k:'map',g:'org',an:1,t:['Revizuirea hărții de risc și a registrului riscurilor','Review of the risk map and the risk register'],who:'@coord',due:{ms:PLAN_Q1},cal:1,tg:['prima până la 31.01','the first by 31 January'],ev:['harta semnată','signed map']},
  {k:'rep',g:'org',nat:1,who:'@coord',due:{ms:[12]},cal:1,tg:['aprobate','approved'],ev:['raport, plan','report, plan']}
];
// partile care tin de tara: termenul raportarii si numele comitetelor vin din profil, altfel forma generala
function planCommittee(isEN){return _roTermOn('regulations.mainOrder','OMS 1101/2016')?(isEN?'the HAI prevention committee':'Comitetul de prevenire a IAAM'):(isEN?'the infection prevention committee':'comitetul de prevenire a infecțiilor')}
function planBoard(isEN){return isEN?'the management board':(_roTermOn('regulations.mainOrder','OMS 1101/2016')?'Comitetul director':'conducerea spitalului')}
function _planNat(k,Y,isEN){
  if(k==='send'){var ro=_roTermOn('regulations.mainOrder','OMS 1101/2016');
    return {t:(isEN?'Validation of cases and reporting to ':'Validarea cazurilor și raportarea către ')+planPh(isEN),due:{s:isEN?(ro?'by the 5th of the month':'monthly'):(ro?'până la 5 ale lunii':'lunar')}}}
  if(k==='com')return {t:isEN?'Progress of the plan, reviewed by '+planCommittee(1)+' and '+planBoard(1):'Stadiul planului, în '+planCommittee()+' și în '+planBoard()};
  return {t:isEN?'Annual report and the plan for '+(Y+1):'Raportul anual și planul pentru '+(Y+1)};
}

// ── Programul de audit si temele de instruire. at = cheia categoriei din Configurare; w = unde (fel de sectie sau text)
var PLAN_AUD=[
  {at:'hii_iap',t:['Îngrijirea pacientului ventilat','Care of the ventilated patient'],w:'icu',ms:PLAN_ALL,who:'@icu'},
  {at:'igm',t:['Igiena mâinilor','Hand hygiene'],w:'all',ms:PLAN_Q,who:'@asist'},
  {at:'circuit_lenjerie',t:['Circuitul lenjeriei','Linen circuit'],w:'rot',ms:[5,11],who:'@adm'},
  {at:'precautiuni_izolare',t:['Izolare și echipament de protecție','Isolation and protective equipment'],w:'bed',ms:PLAN_Q,who:'@asist'},
  {at:'hii_cvc',t:['Îngrijirea cateterului central','Central line care'],w:'icu',ms:PLAN_EVEN,who:'@icu'},
  {at:'hii_itu',t:['Îngrijirea sondei urinare','Urinary catheter care'],w:'bed',ms:PLAN_EVEN,who:'@icu'},
  {at:'dotare_igiena',t:['Dotarea punctelor de igienă','Equipment of hand hygiene points'],w:'all',ms:[3,9],who:'@manager'},
  {at:'deseuri',t:['Gestionarea deșeurilor','Waste management'],w:'rot',ms:PLAN_Q1,who:'@waste'},
  {at:'preoperator',t:['Pregătirea preoperatorie','Preoperative preparation'],w:'surg',ms:PLAN_Q,who:'@surg'},
  {at:'curatenie',t:['Curățenie și dezinfecție','Cleaning and disinfection'],w:'rot',ms:PLAN_ODD,who:'@asist'},
  {at:'sterilizare',t:['Sterilizare','Sterilisation'],w:'cssd',ms:[2,6,10],who:'@coord'},
  {at:'rotatie_biocide',t:['Rotația biocidelor','Biocide rotation'],w:'rot',ms:PLAN_Q1,who:'@asist'},
  {at:'stewardship',t:['Reevaluarea antibioticelor la 48–72 de ore','Antibiotic review at 48–72 hours'],w:'ddd',ms:PLAN_Q,who:'@meddir'},
  {at:'circuite_functionale',t:['Circuite funcționale','Functional circuits'],w:'or',ms:[4,10],who:'@coord'}
];
var _PT_TST=['test grilă','written test'],_PT_PRC=['probă practică','practical test'],_PT_ALL=['tot personalul medical și auxiliar','all clinical and support staff'];
var PLAN_TRN=[
  {k:'std',t:['Planul anului, precauțiuni standard, igiena mâinilor','The annual plan, standard precautions, hand hygiene'],p:_PT_ALL,who:'@coord',ms:[1,2],ck:_PT_TST},
  {k:'vent',t:['Pachetul de măsuri la pacientul ventilat','The ventilator care bundle'],w:'icu',who:'@icu',ms:[2],ck:_PT_PRC},
  {k:'preop',t:['Pregătirea preoperatorie, infecția de plagă','Preoperative preparation, wound infection'],w:'surg',who:'@coord',ms:[3],ck:_PT_TST},
  {k:'atb',t:['Antibioticele: reevaluare la 48–72 de ore','Antibiotics: review at 48–72 hours'],p:['medici','physicians'],who:'@meddir',ms:[3],ck:['studiu de caz','case study']},
  {k:'waste',t:['Deșeuri medicale','Healthcare waste'],p:_PT_ALL,who:'@waste',ms:[4],ck:_PT_TST},
  {k:'hands',t:['Igiena mâinilor, atelier practic (5 mai)','Hand hygiene, practical workshop (5 May)'],p:_PT_ALL,who:'@asist',ms:[5],ck:_PT_PRC},
  {k:'clean',t:['Curățenie și dezinfecție, prepararea soluțiilor','Cleaning and disinfection, preparing solutions'],p:['infirmiere, îngrijitoare, asistenți','care assistants, cleaners, nurses'],who:'@asist',ms:[6],ck:_PT_PRC},
  {k:'iso',t:['Izolare, germeni multirezistenți, C. difficile','Isolation, multidrug-resistant organisms, C. difficile'],p:['secțiile cu paturi','inpatient wards'],who:'@coord',ms:[9],ck:_PT_TST},
  {k:'ster',t:['Sterilizare și circuitul instrumentarului','Sterilisation and the instrument circuit'],p:['sterilizare, bloc operator','sterilisation, operating theatre'],who:'@cssd',ms:[10],ck:_PT_TST},
  {k:'aes',t:['Expunerea accidentală la sânge','Accidental exposure to blood'],p:_PT_ALL,who:'@coord',ms:[11],ck:_PT_TST},
  {k:'new',t:['Personal nou, studenți, practicanți','New staff, students, trainees'],p:['înainte de prima zi în secție','before the first day on the ward'],who:'@asist',ms:[],ck:_PT_TST}
];
var PLAN_RES=[
  {k:'hand',t:['Dozatoare și soluție alcoolică pentru mâini','Dispensers and alcohol-based hand rub'],obj:['hands','equip']},
  {k:'lab',t:['Analize de laborator: autocontrol, screening','Laboratory tests: environmental samples, screening'],obj:['ac','foc']},
  {k:'bioc',t:['Biocide și echipament de protecție','Biocides and protective equipment'],obj:['clean','rot']},
  {k:'quick',t:['Teste rapide (ATP, marcaj UV), indicatori de sterilizare','Rapid tests (ATP, UV markers), sterilisation indicators'],obj:['clean','bio']},
  {k:'trn',t:['Instruire: materiale, lectori','Training: materials, trainers'],obj:['train']},
  {k:'staff',t:['Personalul echipei de prevenire, față de normativ','IPC team staffing against the norm'],obj:[]}
];

// ── Unde: numele sectiilor pentru un fel (resolved la afisare, ca o sectie redenumita sa apara cu numele ei)
function planWhere(w,F,isEN){
  if(w==='all')return isEN?'all wards':'toate secțiile';
  if(w==='bed')return isEN?'inpatient wards':'secțiile cu paturi';
  if(w==='rot')return isEN?'all wards, in rotation':'toate secțiile, prin rotație';
  if(w==='cssd')return isEN?'central sterilisation unit':'stația de sterilizare';
  if(w==='or'){var o=planSecs('or');return o.length?planSecNames(o,2):(isEN?'operating theatre':'blocul operator')}
  if(w==='top')return planSecNames((F.iaam.sec||[]).filter(function(x){return x[1]>0}).slice(0,3).map(function(x){return x[0]}))||planWhere('bed',F,isEN);
  if(w==='ddd'){var tg=F.obj.ddd?+F.obj.ddd.target:50;return planSecNames(((F.atb&&F.atb.sec)||[]).filter(function(x){return x[1]>tg}).slice(0,3).map(function(x){return x[0]}))||planWhere('bed',F,isEN)}
  if(w==='probe'){var p=planWorstProbe(F);if(!p)return planWhere('all',F,isEN);
    return planSecNames(Object.keys(F.ac.sec).filter(function(id){return F.ac.sec[id][p[0]]&&F.ac.sec[id][p[0]][1]>0}).sort(function(a,b){return F.ac.sec[b][p[0]][1]-F.ac.sec[a][p[0]][1]}).slice(0,3))||planWhere('all',F,isEN)}
  var s=planSecs(w);return s.length?planSecNames(s,4):'';
}
function _planHas(w){return w==='bed'||w==='icu'||w==='surg'||w==='or'?planSecs(w).length>0:true}
// un numar in limba aplicatiei, cu unitatea; null = „fara date”
function planVal(v,u,isEN){return v==null||v===''||isNaN(v)?(isEN?'no data':'fără date'):fnr(+v,2)+(u==='p'?(isEN?'%':' %'):u&&u!=='n'?' '+u:'')}
function planTarget(o,isEN){
  if(o.foc)return isEN?'closed':'închis';
  if(o.target===''||o.target==null)return '—';
  return (o.u==='p'&&+o.target===100&&o.op==='gte'?'':(o.op==='lte'?'≤ ':'≥ '))+planVal(o.target,o.u,isEN);
}
function planPct(v,isEN,d){return v==null||isNaN(v)?'—':fnd(+v,d==null?1:d)+(isEN?'%':' %')}
function planLevel(s){return s>=17?{r:'alarm-cell',t:['foarte înalt','very high'],k:'k-al'}:s>=10?{r:'warn-cell',t:['înalt','high'],k:'k-av'}:s>=5?{r:'warn-bg',t:['mediu','medium'],k:'k-av'}:{r:'ok-bg',t:['scăzut','low'],k:'k-ok'}}
// termenul scris: data, lunile sau textul
function planDue(due,Y,isEN){
  if(!due)return '—';
  if(due.date)return fmtDate(due.date);
  if(due.s)return plL(due.s,isEN);   // poate avea si o data (d), pentru Calendar
  if(due.d)return fmtDate(Y+'-'+(due.d==='02-28'&&new Date(Y,1,29).getMonth()===1?'02-29':due.d));
  if(due.ms)return due.ms.length===4&&due.ms.every(function(m,i){return i===0||m-due.ms[i-1]===3})?(isEN?'quarterly':'trimestrial'):planMonths(due.ms,isEN);
  return '—';
}

// ── Planul: propunerea din cifre, cu schimbarile spitalului deasupra. rec = inregistrarea (sau null), F = planFacts
function planBuild(rec,F,isEN){
  // un plan aprobat cu o versiune care nu avea inca aceste cifre (sunt inghetate cu el): lipsa lor nu opreste documentul
  F=Object.assign({miss:[],missP:[],missE:[],missEP:[],abhrX:{}},F);if(!F.waste.ms)F.waste=Object.assign({ms:PLAN_ALL.slice(0,F.waste.lm),msP:PLAN_ALL.slice(0,F.waste.lm)},F.waste);
  rec=rec||{};var Y=+rec.year||F.base+1,ov=rec.ov||{},add=rec.add||{},L=function(x){return plL(x,isEN)};
  var put=function(kind,k,row){var o=(ov[kind]||{})[k];if(o)Object.keys(o).forEach(function(f){if(o[f]!==undefined)row[f]=o[f]});return row};
  var M={year:Y,base:F.base,F:F,obj:[],risk:[],act:[],perm:[],aud:[],trn:[],res:[]};
  // 1. obiectivele: biblioteca, apoi cele adaugate de spital in anul analizat, focarele deschise si cele adaugate in plan
  PLAN_OBJ.forEach(function(d){var f=F.obj[d.k]||{v:null,st:'neinregistrat',on:true},rel=d.rel?_planHas(d.rel):true;
    M.obj.push(put('obj',d.k,{k:d.k,g:d.g,t:L(d.t),v:f.v,st:f.st,target:f.target,op:f.op,u:d.u,resp:d.who,freq:d.f,on:f.on!==false&&(rel||f.v!=null),prio:f.st!=='conform'&&!(d.ev&&f.v==null),codes:d.codes}))});
  Object.keys(F.obj).filter(function(k){return F.obj[k].ext}).forEach(function(k){var f=F.obj[k];
    M.obj.push(put('obj',k,{k:k,g:'x',t:L(f.ext.t),v:f.v,st:f.st,target:f.target,op:f.op,u:/%/.test(f.ext.u)?'p':_objUnitLabel(f.ext.u)||'n',resp:'@coord',freq:'q',on:true,prio:f.st!=='conform',ext:f.ext.src}))});
  (F.foc||[]).filter(function(x){return x.open}).forEach(function(x){
    M.obj.push(put('obj','foc:'+x.id,{k:'foc:'+x.id,g:'org',foc:x.id,t:x.name||((isEN?'Outbreak: ':'Focar: ')+x.path),v:null,st:'neconform',target:'',op:'lte',u:'n',resp:'@coord',freq:'w',on:true,prio:true}))});
  (add.obj||[]).forEach(function(x){M.obj.push(put('obj',x.k,Object.assign({g:'x',v:null,st:'neinregistrat',op:'gte',u:'n',resp:'@coord',freq:'q',on:true,prio:true},x,{own:true})))});
  var ord={};PLAN_GR.forEach(function(g,i){ord[g[0]]=i});
  M.obj=M.obj.map(function(o,i){o._i=i;return o}).sort(function(a,b){return ord[a.g]-ord[b.g]||a._i-b._i});
  var n=0;M.obj.forEach(function(o){delete o._i;o.nr=o.on?++n:0;o.met=o.st==='conform'});
  var by={};M.obj.forEach(function(o){by[o.k]=o});
  var pri=function(k){var o=by[k];return !!(o&&o.on&&o.prio)};
  // 2. riscurile: cele dovedite de un obiectiv neatins sau fara date, focarele deschise, infectia cu C. difficile cand exista cazuri
  var W=planWorstProbe(F),R=[];
  (F.foc||[]).filter(function(x){return x.open&&by['foc:'+x.id].on}).forEach(function(x){
    R.push({k:'foc:'+x.id,t:(isEN?'Spread of ':'Răspândirea ')+(x.path||x.name),where:planSecNames(x.sec,3),p:4,i:5,obj:['foc:'+x.id],cause:isEN?'contact between patients, through hands and surfaces':'contact între pacienți, prin mâini și suprafețe',
      exist:isEN?'outbreak register, '+x.n+' linked cases':'registrul focarului, '+roNum(x.n,'cazuri legate','caz legat'),add:L(PLAN_ACT.foc.t),st:isEN?'in progress':'în curs'})});
  Object.keys(PLAN_RISK).forEach(function(k){var d=PLAN_RISK[k],on=d.obj.filter(pri),p,t=d.t;
    if(k==='cdi'){if(!F.icd)return;p=3}
    else if(k==='probe'){if(!on.length&&!W)return;p=on.length&&!W?4:3;t=W?['Probe neconforme: '+rProbe(W[0]),'Non-compliant samples: '+rProbe(W[0])]:['Suprafețe și obiecte contaminate','Contaminated surfaces and objects']}
    else{if(!on.length)return;p=on.some(function(q){return by[q].v!=null&&(by[q].st==='neconform'||q==='hands')})?4:3}
    if(!_planHas(d.w)&&!on.length)return;
    var au=d.ex&&F.aud.find(function(a){var c=ipcCatById(a.at);return c&&c.audit_type===d.ex});
    R.push({k:k,t:L(t),where:planWhere(d.w,F,isEN)||(isEN?'all wards':'toate secțiile'),p:p,i:d.i,obj:on.length?on:[],cause:L(d.cause),
      exist:au&&au.avg!=null?(isEN?au.n+(au.n===1?' audit':' audits')+' in '+F.base+(au.np?' ('+au.np+' without a percentage)':'')+', mean score '+planPct(au.avg,1):roNum(au.n,'audituri','audit')+' în '+F.base+(au.np?' ('+au.np+' fără procent)':'')+', scor mediu '+planPct(au.avg)):
        (k==='ddd'&&F.restr.length?(isEN?'approval for '+F.restr.length+' antibiotics':'avizare pentru '+roNum(F.restr.length,'antibiotice','antibiotic')):k==='cdi'?(isEN?'CDI register, '+F.icd+(F.icd===1?' case':' cases'):'registrul ICD, '+roNum(F.icd,'cazuri','caz')):k==='train'?(isEN?F.trnN+' training sessions':roNum(F.trnN,'instruiri','instruire')):(isEN?'hospital procedure':'procedura spitalului')),
      add:L(d.add),st:isEN?'open':'deschis'})});
  (add.risk||[]).forEach(function(x){R.push(Object.assign({where:'',p:3,i:3,obj:[],cause:'',exist:'',add:'',st:isEN?'open':'deschis'},x,{own:true}))});
  R.forEach(function(r){r.on=true;put('risk',r.k,r)});
  R=R.map(function(r,i){r._i=i;return r}).sort(function(a,b){return b.p*b.i-a.p*a.i||a._i-b._i});
  n=0;R.forEach(function(r){delete r._i;r.id=r.on?'R'+(++n):''});M.risk=R;
  // 3. activitatile: cate una pentru fiecare obiectiv prioritar si pentru riscurile fara obiectiv, in ordinea riscurilor
  var A=[],mk=function(k,d,o,r,x){A.push(Object.assign({k:k,t:L(d.t),resp:d.who,due:d.due,ev:L(d.ev),tg:d.tg?L(d.tg):'',obj:o?[o]:[],risk:r?r.k:''},x||{}))};
  var actOf=function(o,r){var b=o.k.split(':')[0],d=PLAN_ACT[b];
    if(o.foc)return mk('foc:'+o.foc,PLAN_ACT.foc,o.k,r,{tg:isEN?'outbreak closed':'focar închis'});
    if(!d)return mk(o.k,PLAN_ACT.x,o.k,r,{resp:o.resp,tg:planTarget(o,isEN)});
    var ndT=o.v==null&&planNoData(b,F);if(ndT)return mk(b+'_nd',{t:[ndT[0].charAt(0).toUpperCase()+ndT[0].slice(1)+', ca indicatorul să se poată calcula',ndT[1].charAt(0).toUpperCase()+ndT[1].slice(1)+', so that the indicator can be calculated'],who:o.resp,due:PLAN_ND_DUE[b]?PLAN_ND_DUE[b]:{ms:PLAN_ALL},ev:['registru','register']},o.k,r,{tg:PLAN_ND_DUE[b]?(isEN?'recorded in the application':'înregistrat în aplicație'):(isEN?'12 complete months':'12 luni complete')});
    if(b==='ac'&&W&&_PLAN_RE_O2.test(_planProbeN(W[0])))d=PLAN_ACT.o2;
    mk(b,d,o.k,r,{tg:planTarget(o,isEN)})};
  var done={};
  M.risk.filter(function(r){return r.on}).forEach(function(r){
    r.obj.forEach(function(k){var o=by[k];if(o&&o.on&&!done[k]){done[k]=1;actOf(o,r)}});
    if(r.k==='cdi')mk('cdi',PLAN_ACT.cdi,null,r);
    if(r.k==='probe'&&!r.obj.length)mk('ac',W&&_PLAN_RE_O2.test(_planProbeN(W[0]))?PLAN_ACT.o2:PLAN_ACT.ac,null,r,{tg:isEN?'control sample compliant':'proba de control conformă'})});
  M.obj.forEach(function(o){if(o.on&&o.prio&&!done[o.k]){done[o.k]=1;actOf(o,null)}});
  (add.act||[]).forEach(function(x){A.push(Object.assign({resp:'@coord',due:{d:'03-31'},ev:'',tg:'',obj:[],risk:''},x,{own:true}))});
  A.forEach(function(a){a.on=true;put('act',a.k,a)});
  n=0;A.forEach(function(a){a.id=a.on?'P'+(++n):''});M.act=A;
  // 4. activitatile permanente, auditurile, instruirile, resursele
  n=0;PLAN_PERM.forEach(function(d){if(d.w&&!_planHas(d.w))return;var x=d.nat?_planNat(d.k,Y,isEN):null;
    var r=put('perm',d.k,{k:d.k,g:d.g,an:d.an||0,cal:!!d.cal,t:x?x.t:L(d.t),resp:d.who,due:(x&&x.due)||d.due,tg:L(d.tg),ev:L(d.ev),on:true});r.id=r.on?String(++n):'';M.perm.push(r)});
  var sc={},cid={};F.aud.forEach(function(a){sc[a.at]=a});activeIpcCats().forEach(function(c){if(c.audit_type&&!cid[c.audit_type])cid[c.audit_type]=c.id});
  var seen={};PLAN_AUD.forEach(function(d){if(!_planHas(d.w))return;var id=cid[d.at];if(!id)return;seen[id]=1;
    M.aud.push(put('aud',id,{k:id,t:L(d.t),where:planWhere(d.w,F,isEN),ms:d.ms,resp:d.who,on:true}))});
  F.aud.forEach(function(a){if(seen[a.at]||!ipcCatById(a.at))return;var c=ipcCatById(a.at);if(c.audit_type==='agregat')return;
    M.aud.push(put('aud',a.at,{k:a.at,t:isEN?(c.name_en||c.name_ro):c.name_ro,where:planWhere('rot',F,isEN),ms:[6,12],resp:'@coord',on:true}))});
  (add.aud||[]).forEach(function(x){var c=ipcCatById(x.k);if(!c||M.aud.some(function(a){return a.k===x.k}))return;
    M.aud.push(put('aud',x.k,Object.assign({t:isEN?(c.name_en||c.name_ro):c.name_ro,where:planWhere('rot',F,isEN),ms:[6],resp:'@coord',on:true},x,{own:true})))});
  M.aud.forEach(function(a){a.avg=sc[a.k]?sc[a.k].avg:null;a.nA=sc[a.k]?sc[a.k].n:0});
  M.aud.sort(function(a,b){return (a.avg==null)-(b.avg==null)||(a.avg-b.avg)});
  PLAN_TRN.forEach(function(d){if(d.w&&!_planHas(d.w))return;M.trn.push(put('trn',d.k,{k:d.k,t:L(d.t),forw:d.w?planWhere(d.w,F,isEN):L(d.p),resp:d.who,ms:d.ms,ck:L(d.ck),on:true}))});
  (add.trn||[]).forEach(function(x){M.trn.push(put('trn',x.k,Object.assign({forw:'',resp:'@coord',ms:[],ck:'',on:true},x,{own:true})))});
  PLAN_RES.forEach(function(d){M.res.push(put('res',d.k,{k:d.k,t:L(d.t),obj:d.obj,qty:'',sum:'',on:true}))});
  M.on=function(k){return M[k].filter(function(x){return x.on})};
  M.prio=M.obj.filter(function(o){return o.on&&o.prio});M.keep=M.obj.filter(function(o){return o.on&&!o.prio});
  var ms=M.obj.filter(function(o){return !o.foc&&!o.own&&o.on&&o.v!=null});M.measured=ms.length;M.met=ms.filter(function(o){return o.met}).length;
  M.nr=function(ks){return (ks||[]).map(function(k){return by[k]&&by[k].nr}).filter(Boolean).sort(function(a,b){return a-b}).join(', ')};
  M.riskId=function(k){var r=M.risk.find(function(x){return x.k===k&&x.on});return r?r.id:''};
  M.actIds=function(rk,oks){return M.act.filter(function(a){return a.on&&((rk&&a.risk===rk)||(oks&&a.obj.some(function(o){return oks.indexOf(o)>=0})))}).map(function(a){return a.id})};
  return M;
}

// ── Autocontrolul planului: cate probe pe an, pe loc si pe tip. Baza = probele anului analizat, duse la 12 luni; pentru fiecare neconformitate, o proba de
// control in plus; la locurile cu neconformitati tipul se recolteaza la fiecare verificare. Cat de des se verifica un loc vine din harta de risc; un loc cu
// probe, dar fara zona in harta, se verifica trimestrial. Laboratorul nu intra (pacientii nu au acces acolo), nici testele biologice si probele personalului.
var PLAN_TIMES={lunar:12,trimestrial:4,semestrial:2,anual:1,eveniment:0};
// autoritatea de sanatate publica intr-o fraza: valoarea profilului; in engleza, fara profil, eticheta „Public Health” primeste forma de fraza
function planPh(isEN){var v=phDir('n');return isEN&&v==='Public Health'?'the public health authority':v}
function planSampling(F){
  var Z={},rank={inalt:3,mediu:2,scazut:1},secOf=function(id){return (CFG.sections||[]).find(function(s){return s.id===id})};
  (F.risk||[]).forEach(function(r){if(!secOf(r.sec))return;
    var z=Z[r.sec]||(Z[r.sec]={sec:r.sec,lv:r.lv,times:0,freq:'',zones:[]});if((rank[r.lv]||0)>(rank[z.lv]||0))z.lv=r.lv;if(r.zone)z.zones.push(r.zone);
    if((PLAN_TIMES[r.freq]||0)>=z.times&&r.freq){z.times=PLAN_TIMES[r.freq]||0;z.freq=r.freq}});
  Object.keys(F.ac.sec||{}).forEach(function(id){if(!Z[id]&&secOf(id))Z[id]={sec:id,lv:'',times:4,freq:'trimestrial',zones:[]}});
  var skip=function(id){var n=_planProbeN(id);return _PLAN_RE_BIO.test(n)||_PLAN_RE_STAFF.test(n)},cols={},rows=[],base=0,plan=0;
  Object.keys(Z).forEach(function(id){var z=Z[id],s=secOf(id),had=F.ac.sec[id]||{},ty=Object.keys(had);if(s.type==='laborator')return;
    (s.applicable_probes||[]).forEach(function(p){if(ty.indexOf(p)<0)ty.push(p)});
    ty=ty.filter(function(t){return !skip(t)&&(_planProbe(t)||had[t])});if(!z.times||!ty.length)return;
    z.n={};z.year=0;
    ty.forEach(function(t){var h=had[t]||[0,0],y=Math.round(h[0]*12/Math.max(1,F.lm)),q=h[1]>0?Math.max(y+h[1],z.times):Math.max(y,1);z.n[t]=q;z.year+=q;cols[t]=(cols[t]||0)+q});
    plan+=z.year;rows.push(z)});
  Object.keys(F.ac.sec||{}).forEach(function(id){var s=secOf(id);if(s&&s.type==='laborator')return;var h=F.ac.sec[id];Object.keys(h).forEach(function(t){if(!skip(t))base+=h[t][0]})});   // aceleasi locuri ca planul: fara laborator
  rows.sort(function(a,b){return (rank[b.lv]||0)-(rank[a.lv]||0)||b.times-a.times||(rSec(a.sec)<rSec(b.sec)?-1:1)});
  return {rows:rows,cols:Object.keys(cols).sort(function(a,b){return cols[b]-cols[a]}),perYear:cols,total:plan,base:base,baseYear:Math.round(base*12/Math.max(1,F.lm))};
}
function _planProbe(id){return (CFG.probe_types||[]).find(function(p){return p.id===id})||null}

// ===================================================================
//  INREGISTRAREA, APROBAREA SI LEGATURA CU OBIECTIVELE SI CALENDARUL
// ===================================================================
// planul anului urmator se pregateste din octombrie; pana atunci pagina arata planul anului in curs
function planDefaultYear(){var d=new Date();return d.getFullYear()+(d.getMonth()>=9?1:0)}
function planEmpty(y){return {id:'plan_'+y,kind:'plan_ipc',year:+y,base:+y-1,status:'draft',ov:{},add:{},opts:{full:true,off:{}}}}
async function planLoad(y){
  var r=(await ga('ipc_registry')).find(function(x){return x.kind==='plan_ipc'&&+x.year===+y});
  if(!r)return Object.assign(planEmpty(y),{_new:true});
  return Object.assign(planEmpty(y),JSON.parse(JSON.stringify(r)));
}
async function planModel(rec,isEN){return planBuild(rec,rec.status==='approved'&&rec.facts?rec.facts:await planFacts(rec.base),isEN)}
// actiunile cu luna fixa care nu sunt activitati numerotate; in program (cap. 6) si in Calendar
var PLAN_CALX=[
  {k:'water',ms:[4,10],who:'@adm',t:['Apa potabilă: recoltarea probelor','Drinking water: sampling']},
  {k:'pest',ms:PLAN_Q,who:'@adm',t:['Dezinsecție','Insect control']},
  {k:'rats',ms:[4,10],who:'@adm',t:['Deratizare','Rodent control']},
  {k:'hhsaf',ms:[1,7],who:'@coord',t:['Autoevaluarea OMS a igienei mâinilor','WHO hand hygiene self-assessment']},
  {k:'abg',ms:[2],who:'@meddir',t:['Antibiograma locală și ghidul de antibiotice, actualizate','Local antibiogram and antibiotic guideline updated']}
];
function _planEnd(y,m){return y+'-'+String(m).padStart(2,'0')+'-'+String(new Date(y,m,0).getDate()).padStart(2,'0')}
// termenele planului aprobat, pentru Calendar: id stabil (plan_<an>_<cheie>_<LL>), deci doua calculatoare scriu aceeasi inregistrare
function planDeadlines(M,isEN){
  var Y=M.year,out=[],push=function(k,m,name,who,ev,date){out.push({id:'plan_'+Y+'_'+k+'_'+(m?String(m).padStart(2,'0'):'d'),name:plNoDia(name),recipient:plNoDia(planWho(who,isEN)),frequency:'singulara',start_date:'',due_date:date||_planEnd(Y,m),
    url:'',observations:ev?(isEN?'Evidence: ':'Dovada: ')+plNoDia(ev):'',_parentName:'Plan '+Y,_planYear:Y,_planKey:k})};
  // datele care se introduc lunar: un singur termen pe luna, cu toate; auditurile care lipsesc sunt deja in termenul lunar al auditurilor
  var nd=[];
  M.on('act').forEach(function(a){var t=a.id+'. '+a.t,b=/_nd$/.test(a.k)?a.k.slice(0,-3):'';
    if(b&&PLAN_ND_DUE[b]&&PLAN_ND_DUE[b].ms)return;
    if(b&&a.due&&a.due.ms&&a.due.ms.length===12){nd.push(a);return}
    if(a.due&&a.due.ms)a.due.ms.forEach(function(m){push('a-'+a.k,m,t+' ('+PLAN_MON[isEN?1:0][m-1]+')',a.resp,a.ev)});
    else if(a.due&&(a.due.d||a.due.date))push('a-'+a.k,0,t,a.resp,a.ev,a.due.date||(a.due.d==='02-28'?_planEnd(Y,2):Y+'-'+a.due.d))});
  // „consumul de antibiotice si zilele-pacient; zilele-pacient si cazurile”: fiecare registru o singura data
  var what=[];nd.forEach(function(a){plL(planNoData(a.k.slice(0,-3),M.F),isEN).replace(/, (introdus|entered|lunar|monthly|scris).*$/,'').split(isEN?' and ':/ (?:și|si) /).forEach(function(x){if(what.indexOf(x)<0)what.push(x)})});
  if(nd.length)PLAN_ALL.forEach(function(m){push('nd',m,(isEN?'Data to enter for ':'Date de introdus pentru ')+PLAN_MON_L[isEN?1:0][m-1]+': '+what.join('; '),'@coord',isEN?'register':'registru')});
  M.on('perm').forEach(function(p){if(p.cal&&p.due.ms)p.due.ms.forEach(function(m){push('p-'+p.k,m,p.t,p.resp,p.ev)})});
  PLAN_CALX.forEach(function(x){x.ms.forEach(function(m){push('x-'+x.k,m,plL(x.t,isEN),x.who,'')})});
  PLAN_ALL.forEach(function(m){var au=M.on('aud').filter(function(a){return a.ms.indexOf(m)>=0});
    if(au.length)push('aud',m,(isEN?'Audits: ':'Audituri: ')+au.map(function(a){return a.t}).join('; '),'@coord',isEN?'audit reports':'rapoarte de audit')});
  M.on('trn').forEach(function(t){(t.ms||[]).forEach(function(m){push('t-'+t.k,m,(isEN?'Training: ':'Instruire: ')+t.t,t.resp,isEN?'minutes, attendance list':'proces-verbal, lista participantilor')})});
  return out;
}
// Obiectivele planului in pagina Obiective a anului: tinta si activ dupa plan; valorile inregistrate raman. Un obiectiv sters de spital ramane sters.
// ids = ce inregistrare are fiecare obiectiv dupa aprobare (pe plan, `obj_ids`): marcajul unei stergeri nu mai are codul, deci doar asa se stie ce a sters.
async function _planPushObjectives(M,ids){
  ids=ids||{};var Y=M.year,all=await gaAll('objectives'),n=0,cat=_resolveIpcCatId('Supraveghere epidemiologica')||(activeIpcCats()[0]||{}).id||'';
  var save=async function(find,mk,o,key){
    var ex=all.find(function(r){return +r.year===Y&&!r._deleted&&find(r)});
    if(!ex){if(!o.on||all.some(function(r){return r._deleted&&r.id===ids[key]}))return;var nw=mk();if(all.some(function(r){return r.id===nw.id}))return;await pt('objectives',nw);ids[key]=nw.id;n++;return}
    ids[key]=ex.id;
    var tg=o.target===''||o.target==null?ex.target:+o.target;
    if(ex.target===tg&&ex.operator===o.op&&(ex.active!==false)===o.on)return;
    ex.target=tg;ex.operator=o.op;ex.active=o.on;await pt('objectives',ex);n++};
  for(let o of M.obj){
    if(o.foc)continue;
    if(o.codes&&o.codes.length){for(let c of o.codes){
      let t=OBJ_TEMPLATES.find(function(x){return x.code===c});
      await save(function(r){return r.standard!==false&&!r.plan_key&&String(r.code)===c},function(){return {id:'obj_'+Y+'_'+c,year:Y,code:c,ipc_category_id:_resolveIpcCatId(t.ipc_cat_name),title_ro:t.title_ro,title_en:t.title_en,
        indicator_ro:t.indicator_ro,indicator_en:t.indicator_en,target:+o.target,target_default:t.target_default,operator:o.op,unit:t.unit,frequency:t.frequency,active:true,standard:true,source_type:t.source_type,recorded_values:[]}},o,c)}
      continue}
    let key=o.k,d=PLAN_OBJ.find(function(x){return x.k===key}),src=o.ext?(await ga('objectives')).find(function(r){return r.id===o.ext}):null;
    // un obiectiv al spitalului copiat cu butonul din pagina Obiective e acelasi, dupa titlu
    await save(function(r){return r.plan_key===key||(src&&r.standard===false&&r.plan_key!=='ac'&&r.plan_key!=='bio'&&r.title_ro===src.title_ro)},function(){
      var base={id:'obj_'+Y+'_'+key,plan_key:key,year:Y,code:_planNextCode(all,Y),active:true,standard:false,recorded_values:[],target:+o.target||0,target_default:+o.target||0,operator:o.op};
      if(src)return Object.assign({},src,base,{_modifiedAt:undefined,_modifiedBy:undefined,source_type:src.source_type});
      return Object.assign(base,{ipc_category_id:cat,title_ro:d?plNoDiaRo(d.t[0]):o.t,title_en:d?d.t[1]:o.t,indicator_ro:d?plNoDiaRo(d.t[0]):o.t,indicator_en:d?d.t[1]:o.t,unit:o.u==='p'?'%':(o.u==='n'?'':o.u),frequency:'Trimestrial',source_type:d?'auto':'manual'})},o,key);
    all=await gaAll('objectives');
  }
  return n;
}
function _planNextCode(all,Y){var m=20;all.forEach(function(r){if(+r.year===Y&&!r._deleted){var c=parseInt(r.code,10);if(c>m)m=c}});return String(m+1)}
// Calendarul: scrie ce lipseste, schimba termenele neincepute care s-au modificat in plan, scoate termenele neincepute care nu mai sunt in plan.
// from = data aprobarii: un termen nou de dinainte de ea nu se mai scrie (planul nu era in vigoare). Un termen scos de plan (`_planOut`) revine cand
// activitatea revine in plan; unul sters de spital ramane sters.
// `_planSig` = suma fiecarui camp scris de plan (_PLAN_DLF). La o revizie, un camp care nu mai e cum l-a lasat planul a fost schimbat de spital in Calendar si
// ramane; celelalte urmeaza planul (si numarul activitatii din nume, care se muta cand o alta activitate iese din plan).
var _PLAN_DLF=['name','due_date','recipient','observations'];
function _planSig(w){return _PLAN_DLF.map(function(k){return _pfHash(w[k]||'')})}
function planDeadlinesFrom(L,from){return from?L.filter(function(w){return w.due_date>=from}):L}
async function _planPushDeadlines(M,isEN,from){
  var want=planDeadlines(M,isEN),all=await gaAll('deadlines'),by={},ids={},n=0;all.forEach(function(r){by[r.id]=r});
  for(var w of want){ids[w.id]=1;var ex=by[w.id],sg=_planSig(w);w._planSig=sg;
    if(!ex||(ex._deleted&&ex._planOut)){if(from&&w.due_date<from)continue;await pt('deadlines',Object.assign({status:'neinceput'},w),!ex);n++;continue}
    if(ex._deleted||ex.status!=='neinceput')continue;
    var old=ex._planSig||_planSig(ex),now=_planSig(ex),up={};if(old.join()===sg.join())continue;
    _PLAN_DLF.forEach(function(k,i){if(now[i]===old[i])up[k]=w[k]});
    await pt('deadlines',Object.assign({},ex,up,{_planSig:sg}));n++}
  for(var r of all)if(+r._planYear===M.year&&!r._deleted&&!ids[r.id]&&r.status==='neinceput'){await pt('deadlines',Object.assign({},r,{_planOut:1}),true);await dl('deadlines',r.id)}
  return n;
}
async function planApprove(rec,info,isEN){
  var F=await planFacts(rec.base);
  var r=Object.assign({},rec,{status:'approved',number:info.number||'',approved_date:info.date||'',approved_by:info.by||'',facts:F});delete r._new;
  r.rev=(rec.rev||[]).concat([{n:(rec.rev||[]).length,date:info.date||'',what:info.what||'',by:info.by||''}]);
  var M=planBuild(r,F,isEN);
  // intai obiectivele si termenele (id-uri stabile, se pot relua), la urma planul: o eroare pe drum nu lasa un plan aprobat fara ele
  r.obj_ids=Object.assign({},r.obj_ids);
  var nO=await _planPushObjectives(M,r.obj_ids),nD=await _planPushDeadlines(M,isEN,parseDate(info.date)?dateISO(parseDate(info.date)):'');
  await pt('ipc_registry',r);
  return {obj:nO,dl:nD,rec:r};
}
// redeschis pentru o revizie: cifrele se citesc din nou din registre; obiectivele si termenele raman pana la noua aprobare
async function planReopen(rec){var r=Object.assign({},rec,{status:'draft'});delete r.facts;await pt('ipc_registry',r);return r}

// Stadiul planului aprobat, pentru rapoarte si procesul-verbal: termenele din Calendar cu scadenta in perioada (starea lor sta doar acolo). Un termen
// amanat in anul urmator ramane al planului: intra la ultima perioada a anului, ca neterminat
async function planStage(year,m1,m2){
  var rec=(await ga('ipc_registry')).find(function(x){return x.kind==='plan_ipc'&&+x.year===+year&&(x.rev||[]).length});if(!rec)return null;   // si cat e deschis pentru o revizie: termenele sunt ale planului aprobat
  var a=year+'-'+String(m1||1).padStart(2,'0')+'-01',b=(m2||12)===12?'9999':_planEnd(+year,m2),L=(await ga('deadlines')).filter(function(d){return +d._planYear===+year&&d.due_date>=a&&d.due_date<=b});
  var done=function(d){return d.status==='finalizat'||d.status==='trimis'},late=L.filter(function(d){return !done(d)&&_dlDaysLeft(d.due_date)<0}).sort(function(x,y){return x.due_date<y.due_date?-1:1});
  return {number:rec.number||'',date:rec.approved_date||'',total:L.length,done:L.filter(done).length,late:late,open:L.length-L.filter(done).length-late.length};
}
