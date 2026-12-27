// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Obiective SMART IPC
// ═════════════════════════════════════════════════════════════

// ═══ TEMPLATES ═══
const OBJ_TEMPLATES=[
  {code:'1',ipc_cat_name:'Igiena mainilor',title_ro:'Conformitate audit igiena mainilor',title_en:'Hand hygiene audit compliance',indicator_ro:'% conformitate OMS 5 momente',indicator_en:'% WHO 5 moments compliance',target_default:90,operator:'gte',unit:'%',frequency:'Lunar',source_type:'auto'},
  {code:'2',ipc_cat_name:'Dotare puncte igiena',title_ro:'Dotare puncte de ingrijire',title_en:'Point-of-care equipment',indicator_ro:'% puncte dotate complet',indicator_en:'% fully equipped points',target_default:100,operator:'gte',unit:'%',frequency:'Trimestrial',source_type:'auto'},
  {code:'3',ipc_cat_name:'Supraveghere epidemiologica',title_ro:'Rata IAAM',title_en:'HAI rate',indicator_ro:'Rata IAAM \u2030',indicator_en:'HAI rate \u2030',target_default:5,operator:'lte',unit:'\u2030',frequency:'Lunar',source_type:'auto'},
  {code:'4',ipc_cat_name:'Supraveghere epidemiologica',title_ro:'Cazuri IAAM raportate in \u226424h',title_en:'HAI cases reported within \u226424h',indicator_ro:'% cazuri raportate la timp',indicator_en:'% cases reported on time',target_default:95,operator:'gte',unit:'%',frequency:'Lunar',source_type:'auto'},
  {code:'5',ipc_cat_name:'Supraveghere epidemiologica',title_ro:'Timp reactie suspiciune focar',title_en:'Outbreak suspicion reaction time',indicator_ro:'Ore pana la masuri',indicator_en:'Hours until measures',target_default:24,operator:'lte',unit:'ore',frequency:'La fiecare eveniment',source_type:'manual'},
  {code:'6',ipc_cat_name:'Dispozitive invazive',title_ro:'CAUTI',title_en:'CAUTI',indicator_ro:'CAUTI / 1000 zile-sonda',indicator_en:'CAUTI / 1000 catheter-days',target_default:2,operator:'lte',unit:'\u2030',frequency:'Lunar',source_type:'auto'},
  {code:'7',ipc_cat_name:'Dispozitive invazive',title_ro:'CLABSI',title_en:'CLABSI',indicator_ro:'CLABSI / 1000 zile-cateter',indicator_en:'CLABSI / 1000 catheter-days',target_default:1,operator:'lte',unit:'\u2030',frequency:'Lunar',source_type:'auto'},
  {code:'8',ipc_cat_name:'Dispozitive invazive',title_ro:'VAP',title_en:'VAP',indicator_ro:'VAP / 1000 zile-ventilator',indicator_en:'VAP / 1000 ventilator-days',target_default:2,operator:'lte',unit:'\u2030',frequency:'Lunar',source_type:'auto'},
  {code:'9',ipc_cat_name:'Infectii chirurgicale',title_ro:'Rata SSI postoperatorie',title_en:'Postoperative SSI rate',indicator_ro:'% SSI / total interventii',indicator_en:'% SSI / total procedures',target_default:1,operator:'lte',unit:'%',frequency:'Trimestrial',source_type:'auto'},
  {code:'10',ipc_cat_name:'Pregatire preoperatorie',title_ro:'Respectare protocol preoperator',title_en:'Preoperative protocol compliance',indicator_ro:'% pacienti pregatiti conform protocol',indicator_en:'% patients prepared per protocol',target_default:100,operator:'gte',unit:'%',frequency:'Trimestrial',source_type:'auto'},
  {code:'11',ipc_cat_name:'Curatenie si dezinfectie',title_ro:'Conformitate curatenie si dezinfectie',title_en:'Cleaning & disinfection compliance',indicator_ro:'% spatii conforme la audit',indicator_en:'% compliant spaces',target_default:95,operator:'gte',unit:'%',frequency:'Lunar',source_type:'auto'},
  {code:'12',ipc_cat_name:'Rotatie biocide',title_ro:'Rotatia biocidelor',title_en:'Biocide rotation',indicator_ro:'Conformitate rotatie biocide',indicator_en:'Biocide rotation compliance',target_default:100,operator:'gte',unit:'%',frequency:'Trimestrial',source_type:'auto'},
  {code:'13',ipc_cat_name:'Sterilizare si reprocesare',title_ro:'Trasabilitate sterilizare',title_en:'Sterilisation traceability',indicator_ro:'% cicluri validate complet',indicator_en:'% fully validated cycles',target_default:100,operator:'gte',unit:'%',frequency:'Permanent',source_type:'auto'},
  {code:'14',ipc_cat_name:'Sterilizare si reprocesare',title_ro:'Performanta echipamente sterilizare',title_en:'Sterilisation equipment performance',indicator_ro:'% teste conforme',indicator_en:'% compliant tests',target_default:100,operator:'gte',unit:'%',frequency:'Zilnic/Saptamanal',source_type:'auto'},
  {code:'15',ipc_cat_name:'Antibiotic Stewardship',title_ro:'Consum antibiotice DDD',title_en:'Antibiotic consumption DDD',indicator_ro:'DDD/100 zile-pat',indicator_en:'DDD/100 patient-days',target_default:50,operator:'lte',unit:'nr.',frequency:'Trimestrial',source_type:'auto'},
  {code:'16',ipc_cat_name:'Antibiotic Stewardship',title_ro:'Clasificare AWaRe \u2014 Access \u226560%',title_en:'AWaRe classification \u2014 Access \u226560%',indicator_ro:'% Access din total consum',indicator_en:'% Access of total consumption',target_default:60,operator:'gte',unit:'%',frequency:'Trimestrial',source_type:'auto'},
  {code:'17',ipc_cat_name:'Educatie si formare',title_ro:'Instruire personal IPC',title_en:'IPC staff training',indicator_ro:'% personal instruit anual',indicator_en:'% staff trained annually',target_default:95,operator:'gte',unit:'%',frequency:'Trimestrial',source_type:'auto'},
  {code:'18',ipc_cat_name:'Audit si conformitate',title_ro:'Scor mediu audit IPC',title_en:'Average IPC audit score',indicator_ro:'Scor mediu audit pe sectii',indicator_en:'Average audit score per ward',target_default:90,operator:'gte',unit:'%',frequency:'Trimestrial',source_type:'auto'},
  {code:'19',ipc_cat_name:'Focare epidemice',title_ro:'Timp control focar epidemic',title_en:'Outbreak control time',indicator_ro:'Ore de la confirmare la control',indicator_en:'Hours from confirmation to control',target_default:72,operator:'lte',unit:'ore',frequency:'La fiecare eveniment',source_type:'manual'},
  {code:'20',ipc_cat_name:'Pregatire preoperatorie',title_ro:'Audit pregatire preoperatorie',title_en:'Preoperative preparation audit',indicator_ro:'% pacienti conformi',indicator_en:'% compliant patients',target_default:100,operator:'gte',unit:'%',frequency:'Trimestrial',source_type:'auto'}
];

// Frequency and unit are saved as the Romanian template text (they work as codes); in English
// they are shown translated. Unknown values (typed by the user) are shown as saved.
var _OBJ_FREQ_EN={'Lunar':'Monthly','Trimestrial':'Quarterly','Permanent':'Continuous','La fiecare eveniment':'Each event','Zilnic/Saptamanal':'Daily/Weekly'};
function _objFreqLabel(f){return (CFG.lang==='en'&&_OBJ_FREQ_EN[f])||f}
function _objUnitLabel(u){return CFG.lang==='en'?(u==='ore'?'hours':u==='nr.'?'no.':u):u}   // v0.16 - si „nr.”
// 1.0 G0-e (B14) - obiectivul de consum (DDD/100 zile-pacient) avea unitatea „nr.” din sablon: „≤ 50 nr.”, „57,11 no.”. Unitatea lui e chiar
// indicatorul, scris langa titlu, deci la afisare nu se mai pune „nr.”; inregistrarea nu se schimba (fara migrare).
function _objUnit(o){return o&&o.unit==='nr.'&&/DDD/.test(String(o.indicator_ro||'')+String(o.indicator_en||'')+String(o.indicator||''))?'':(o?o.unit:'')}

// ═══ STATE ═══
var _objMode='monitor'; // 'monitor' | 'masuri' (masuri.js) | 'config'
var _objFilter='toate';
var _objExpanded={};
var _objCodeCounter=0;

// ═══ HELPERS ═══
function _resolveIpcCatId(name_ro){
  if(!name_ro)return null;
  var cats=CFG.ipc_categories||[];
  // Exact match
  var c=cats.find(function(x){return x.name_ro===name_ro});
  if(c)return c.id;
  // Case-insensitive match
  var lower=name_ro.toLowerCase();
  c=cats.find(function(x){return (x.name_ro||'').toLowerCase()===lower});
  if(c)return c.id;
  // Partial match (name contains search or search contains name)
  c=cats.find(function(x){var n=(x.name_ro||'').toLowerCase();return n.indexOf(lower)>=0||lower.indexOf(n)>=0});
  if(c)return c.id;
  // Match on name_en
  c=cats.find(function(x){return (x.name_en||'').toLowerCase()===lower});
  return c?c.id:null;
}
function _getObjStatus(value,target,operator){
  if(value===null||value===undefined||value==='')return 'neinregistrat';
  var v=+value,t=+target;
  if(isNaN(v))return 'neinregistrat';
  if(operator==='gte'){
    if(v>=t)return 'conform';
    if(v>=t*0.8)return 'atentie';
    return 'neconform';
  } else {
    if(v<=t)return 'conform';
    if(v<=t*1.3)return 'atentie';
    return 'neconform';
  }
}
function _statusBadge(status){
  // 0.32 - culorile de rol (styles.css, PALETA) urmeaza singure tema, deci nu mai e nevoie de perechea deschis / intunecat
  var colors={
    conform:{bg:'var(--c-ok-bg)',text:'var(--c-ok)'},
    atentie:{bg:'var(--c-warn-bg)',text:'var(--c-warn-ink)'},
    neconform:{bg:'var(--c-alarm-bg)',text:'var(--c-alarm)'},
    neinregistrat:{bg:'var(--c-nodata-bg)',text:'var(--c-nodata)'}
  };
  var c=colors[status]||colors.neinregistrat;
  var label=T('obj_badge_'+status);
  return '<span class="bdg obj-badge" style="background:'+esc(c.bg)+';color:'+c.text+'">'+label+'</span>';
}
function _progressBar(value,target,operator,status,unit){
  if(value===null||value===undefined||value==='')return '<div class="obj-h8-bgbrd-r4-w100p"></div>';
  var v=+value,t=+target;if(isNaN(v)||!t)return '';
  // 1.2+ (graficele): bara valorii cu tinta marcata pe aceeasi scara, deci se vede si cat s-a depasit o tinta de tip „cel mult” (pana la 1.2 bara
  // era mereu plina la „cel mult”, deci 3,66 peste tinta 2 arata ca 0,97 sub ea, in afara de culoare); culoarea spune starea, ca insigna
  var c={conform:'okf',atentie:'warnf',neconform:'alarm'}[status]||'past';
  return '<div>'+bullet(v,t,c,unit==='%'?100:0)+'</div>';
}

// Rata infectiei asociate unui dispozitiv, la 1000 zile-dispozitiv.
// v13.62 - inainte se citea r.devices, camp care nu exista in fisele IAAM (salvarea scrie
// invasive_devices si risk_factors). Filtrul intorcea mereu lista goala, deci obiectivele
// CAUTI/CLABSI/VAP raportau 0 cazuri si — cum tinta lor e de tip "cel mult" — se afisau
// CONFORME (verde) intr-un spital cu infectii reale. Acelasi pool de campuri ca in
// computeOMSIndicators (statistici.js), ca cele doua pagini sa nu se contrazica.
async function _objDeviceRate(iaamAll,year,devId){
  var conf=iaamAll.filter(function(r){return r.classification!=='infirmat'});
  var n=conf.filter(function(r){
    if(!iaamDeviceSiteOk(r,devId))return false;   // v0.14 - doar infectia localizarii dispozitivului (Reg. UE 2026/2097)
    return iaamHasDevice(r,devId);
  }).length;
  var zile=await getDeviceDaysForPeriod(year,1,12,devId);
  // Fara zile-dispozitiv nu exista rata. null → "neinregistrat", niciodata 0.
  return rate1000(n,zile);
}

// ═══ AUTO-CALCULATION ═══
// v0.12 - valoarea curenta a unui obiectiv: calculata (Auto) sau ultima inregistrata manual. La un obiectiv Auto al
// carui calcul nu are date (ex. rata SSI, fara numarul de interventii), valoarea inregistrata manual tine locul
// calculului; inainte formularul de inregistrare aparea, dar valoarea salvata era ignorata, deci obiectivul ramanea
// „Neinregistrat”. `_autoNull` spune paginii ca formularul trebuie sa ramana (se pot adauga si alte perioade).
async function _objCurrentValue(o,y){
  var rv=o.recorded_values||[],last=rv.length?rv[rv.length-1].value:null;
  delete o._autoNote;
  if(o.source_type==='auto'){
    var v=await _calcAutoValue(o,y);
    o._autoNull=(v===null||v===undefined);
    return o._autoNull?last:v;
  }
  return last;
}
function _avg1(arr){return arr.length?Math.round(arr.reduce(function(s,x){return s+x},0)/arr.length*10)/10:null}
async function _calcAutoValue(obj,year){
  // planul anual: obiectivele fara sablon (testele biologice, probele de autocontrol) se calculeaza ca in plan (planObjValue, plan_date.js), nu dupa cod
  if(obj.plan_key==='ac'||obj.plan_key==='bio')return planObjValue(obj.plan_key,year);
  var cat=ipcCatById(obj.ipc_category_id);
  if(!cat||!cat.source_module)return null;
  var sm=cat.source_module;
  var at=cat.audit_type;

  if(sm==='audit'){
    var audits=(await ga('audits')).filter(function(a){return a.year===year});
    if(at==='agregat'){
      // Check for agregat audits first; fallback to average of all audits
      var agregAudits=audits.filter(function(a){return a.audit_type===obj.ipc_category_id});
      var _pa=audPctList(agregAudits);
      if(_pa.length)return _avg1(_pa);
      return _avg1(audPctList(audits));
    }
    var filtered=audits.filter(function(a){return a.audit_type===obj.ipc_category_id});
    return _avg1(audPctList(filtered));
  }

  if(sm==='iaam'){
    var iaamAll=(await ga('iaam')).filter(function(r){return r.year===year});
    // Determine which metric based on objective title
    var title=(obj.title_ro||'').toLowerCase();
    // EU edition: devices_config / risk_factors_config are seeded in English (config.js), so the
    // English names are matched next to the Romanian ones ('IUC (Indwelling urinary catheter)',
    // 'Urinary catheter', 'CVC (Central venous catheter)', 'ETI (Endotracheal intubation)',
    // 'Endotracheal intubation / mechanical ventilation').
    if(title.includes('cauti'))return await _objDeviceRate(iaamAll,year,'dd_urinar');
    if(title.includes('clabsi'))return await _objDeviceRate(iaamAll,year,'dd_cvc');
    // v13.94 (G-34) - `'iot'` ca subsir se potrivea cu „Antib-iot-erapie anterioara" si „chim-iot-erapie",
    // deci VAP numara ca ventilat orice caz cu antibioterapie anterioara. Cuvant intreg.
    if(title.includes('vap'))return await _objDeviceRate(iaamAll,year,'dd_ventil');
    if(title.includes('ssi')||title.includes('rata ssi')){
      // Tinta e "% SSI din total interventii", iar numarul de interventii chirurgicale nu
      // exista in aplicatie (nu e o evidenta CPIAAM). Inainte se intorcea numarul brut de
      // cazuri, comparat apoi cu o tinta de 1%: 3 cazuri deveneau "3 %" si neconform.
      // Fara numitor nu exista rata — se intoarce null si valoarea se inregistreaza manual.
      return null;
    }
    if((title.includes('raportate')||title.includes('reported'))&&title.includes('24')){   // 'reported': objectives added with an English title
      // % cazuri raportate in ≤24h: compare date_confirmed vs date_reported
      var withDates=iaamAll.filter(function(r){return r.date_confirmed&&r.date_reported});
      var noRep=iaamAll.filter(function(r){return r.date_confirmed&&!r.date_reported}).length;   // 1.4: spus langa valoare, nu lasat tacut in afara
      if(noRep)obj._autoNote=CFG.lang==='en'?noRep+(noRep===1?' confirmed case without a reporting date is':' confirmed cases without a reporting date are')+' not in the percentage':
        roNum(noRep,'cazuri confirmate','caz confirmat')+' fara data raportarii, in afara procentului';
      if(!withDates.length)return null;
      var onTime=withDates.filter(function(r){
        var dc=new Date(r.date_confirmed+'T00:00:00'),dr=new Date(r.date_reported+'T00:00:00');
        var diffH=(dr-dc)/(1000*60*60);
        return diffH>=0&&diffH<=24;
      });
      return Math.round(onTime.length/withDates.length*1000)/10;
    }
    // Rata IAAM la 1000 zile-pacient. v13.62 - numitorul e om-zilele REALE din Statistici
    // Spital, nu paturi×365. Paturile inmultite cu 365 presupun ocupare 100%, deci dadeau o
    // rata sistematic mai mica decat cea din pagina Statistici si din Raportul Anual, care
    // trecusera pe getOmZileForPeriod inca de la v12.35. Doua pagini, aceeasi rata, cifre diferite.
    var omZile=await getOmZileForPeriod(year,1,12);
    var confIa=iaamAll.filter(function(r){return r.classification!=='infirmat'});
    // 1.0 G3 (N2 ii): numaratorul pe lunile cu zile-pacient (haPeriod), ca Statistici si Raportul Anual
    if(typeof haPeriod==='function'){var _hpO=await haPeriod(year,1,12);if(!_hpO.none)confIa=haInMonths(confIa,_hpO.months)}
    return rate1000(confIa.length,omZile);
  }

  if(sm==='atb_consum'){
    var atbAll=(await ga('atb_consum')).filter(function(r){return r.year===year});
    if(!atbAll.length)return null;
    var title2=(obj.title_ro||'').toLowerCase();
    if(title2.includes('aware')||title2.includes('access')){
      // Calculate % Access from AWaRe classification
      var totalDDD=0,accessDDD=0;
      atbAll.forEach(function(r){
        // A1-05: DDD si AWaRe se deduc din ATC + grame, nu sunt campuri salvate.
        var d=_dddRec(r),aw=_awareRec(r);if(aw==='U'||!awareInScope(atcRouteCanon(r.atc,r.atb_name,r.route)))return;totalDDD+=d;   // 1.0 D6 (b): numitorul ECDC (pana la 1.0 toate codurile)   // 1.0 G3-d: cale necunoscuta, in afara procentului
        if(aw==='A')accessDDD+=d;
      });
      return totalDDD>0?Math.round(accessDDD/totalDDD*1000)/10:null;
    }
    // DDD/100 zile-pacient — acelasi numitor ca in Consum ATB si Raportul Anual (v13.62).
    // 1.2: pe lunile cu consum si zile-pacient (dddPeriod), ca pagina Consum si rapoartele
    const dr=dddRateOn(atbAll,await dddPeriod(atbAll,year));return dr==null?null:+dr.toFixed(2);
  }

  if(sm==='trainings'){
    // v0.5 - acelasi calcul ca dashboard-ul (trainingCoverage, instruire.js): au semnat PV-ul / personalul care
    // trebuie instruit in an. Inainte numitorul era CFG.personnel (echipa CPIAAM), deci obiectivul iesea mereu
    // 100 %. Fara numar introdus pe pagina Instruire: null (Neinregistrat).
    return (typeof trainingCoverage==='function')?(await trainingCoverage(year)).pct:null;
  }

  return null;
}

// ═══ DATA FUNCTIONS ═══
async function _loadObjectives(year){
  var all=await ga('objectives');
  var res=all.filter(function(o){return o.year===year});
  res.forEach(function(o){_editRemember('objectives',o)});   // v13.98 garda de conflict la inregistrarea valorilor
  return res;
}

async function _initYearFromTemplate(year){
  var cats=CFG.ipc_categories||[];
  var maxCode=0;
  for(var i=0;i<OBJ_TEMPLATES.length;i++){
    var t=OBJ_TEMPLATES[i];
    var catId=_resolveIpcCatId(t.ipc_cat_name);
    if(!catId)continue;
    var obj={
      id:genId('obj'),year:year,code:t.code,
      ipc_category_id:catId,
      title_ro:t.title_ro,title_en:t.title_en,
      indicator_ro:t.indicator_ro,indicator_en:t.indicator_en,
      target:t.target_default,target_default:t.target_default,
      operator:t.operator,unit:t.unit,frequency:t.frequency,
      active:true,standard:true,source_type:t.source_type,
      recorded_values:[]
    };
    await pt('objectives',obj);
    var cn=parseInt(t.code);if(cn>maxCode)maxCode=cn;
  }
  _objCodeCounter=maxCode;
}

async function _initYearFromPrev(year){
  var prev=await _loadObjectives(year-1);
  if(!prev.length)return false;
  for(var i=0;i<prev.length;i++){
    var p=prev[i];
    var obj={
      id:genId('obj'),year:year,code:p.code,
      ipc_category_id:p.ipc_category_id,
      title_ro:p.title_ro,title_en:p.title_en,
      indicator_ro:p.indicator_ro,indicator_en:p.indicator_en,
      target:p.target,target_default:p.target_default,
      operator:p.operator,unit:p.unit,frequency:p.frequency,
      active:p.active,standard:p.standard,source_type:p.source_type,
      recorded_values:[]
    };
    if(p.plan_key)obj.plan_key=p.plan_key;   // planul anual: fara cheie, valoarea s-ar calcula dupa alt indicator, iar aprobarea l-ar adauga inca o data
    await pt('objectives',obj);
  }
  return true;
}

async function _recordManualValue(objId,period,value,note){
  var all=await ga('objectives');
  var obj=all.find(function(o){return o.id===objId});
  if(!obj)return;
  if(!(await _editCheckConflict('objectives',objId,{onReload:render})))return;   // v13.98
  if(!obj.recorded_values)obj.recorded_values=[];
  obj.recorded_values.push({period:period,value:+value,date:todayISO(),note:note||''});
  await pt('objectives',obj);
  render();
}

// ═══ PAGE RENDERER ═══
// 1.0+ J7b (sistemul J) - pagina Obiective pe clase obj-* (styles.css, „J7b”), aceleasi valori; cardul plin „Grad conformitate” (aprobat de
// user la 04.12.2026). Raman pe element culorile calculate (categoria, starea, sursa, latimea barei). Dialogul obiectivului nou ramane.
// 1.2 (povestea pe pagini, 19.12.2026) - in locul cardurilor Active / Conforme / Atentie / Gradul de conformitate: cate obiective evaluate sunt
// atinse (acelasi grad, conforme / evaluate), apoi cele neatinse, cele aproape de tinta si cele fara valoare, cate doua cu „si inca N”, legatura =
// filtrul starii. Fara comparatie cu anul trecut: obiectivele si tintele unui an nu sunt ale celuilalt.
function _objSetFilter(f){_objFilter=f;render()}
// 1.4: un obiectiv in lista care se deschide din cifra (cifra.js), aici si pe „Situatia”: valoarea fata de tinta, starea
function objCfRow(o,isEN,go){
  var u=_objUnitLabel(_objUnit(o)),n=function(v){return fn(v)+(u?' '+u:'')},N={conform:['atins','met','ok'],atentie:['aproape de tinta','close to the target','wn'],neconform:['neatins','not met','al'],neinregistrat:['fara valoare','no value','']}[o._status]||['','',''];
  return {go:go,id:o.id,a:o.code||'',b:isEN?(o.title_en||o.title_ro):o.title_ro,cl:isEN?'Value / target':'Valoare / tinta',c:(o._currentValue!=null?n(o._currentValue):'—')+' / '+(o.operator==='gte'?'≥ ':'≤ ')+n(o.target),d:N[isEN?1:0],st:N[2]};
}
function _objStoryHTML(act,isEN){
  var E=isEN,y=A.year,by=function(k){return act.filter(function(o){return o._status===k})};
  var ok=by('conform'),at=by('atentie'),nc=by('neconform'),nr=by('neinregistrat'),ev=act.length-nr.length;
  var nm=function(o){return (o.code?o.code+' ':'')+(E?(o.title_en||o.title_ro):o.title_ro)};
  var val=function(o){var u=esc(_objUnitLabel(_objUnit(o)));return o._currentValue!=null?fn(o._currentValue)+(u?' '+u:'')+' / '+(o.operator==='gte'?'≥ ':'≤ ')+fn(o.target)+(u?' '+u:''):''};
  var lst=function(l,cls,f){return stList(l.map(function(o){return [nm(o),val(o)]}),cls,E,E?['objectives','objective']:['obiective','obiectiv'],'_objSetFilter(\''+f+'\')')};
  var title=ev?(E?'Objectives '+y+': ':'Obiectivele '+y+': ')+stW(ok.length?'ok':'b',E?ok.length+' of '+ev+' evaluated are met':ok.length+' din '+ev+' evaluate sunt atinse')+' ('+stPct(ok.length,ev)+')'
    :(E?'Objectives '+y+': none has a value yet':'Obiectivele '+y+': niciunul nu are inca o valoare');
  var P=[];
  // (1) toate starile dintr-o privire
  P.push((E?'Of '+act.length+' active '+(act.length===1?'objective':'objectives')+': ':'Din '+roNum(act.length,'obiective active','obiectiv activ')+': ')+[
    ok.length?stW('ok',E?ok.length+' met':ok.length+' atinse'):'',
    at.length?stW('wn',E?at.length+' close to the target':at.length+' aproape de tinta'):'',
    nc.length?stW('al',E?nc.length+' not met':nc.length+(nc.length===1?' neatins':' neatinse')):'',
    nr.length?stW('m',E?nr.length+' without a value':nr.length+' fara valoare'):''].filter(Boolean).join(', ')+'.');
  // (2) neatinse, (3) aproape de tinta, (4) fara valoare
  if(nc.length)P.push((E?'Not met: ':'Neatinse: ')+lst(nc,'al','neconform')+'.');
  if(at.length)P.push((E?'Close to the target: ':'Aproape de tinta: ')+lst(at,'wn','atentie')+'.');
  if(nr.length)P.push((E?'Without a value (usually the denominator is missing): ':'Fara valoare (de obicei lipseste numitorul): ')+lst(nr,'b','neinregistrat')+'.');
  // 1.4: lista care se deschide din fiecare cifra (cifra.js); un obiectiv apasat se deschide in lista paginii
  var opn=function(l,k,t){return l.length>0&&function(){return {t:t,s:E?'tap one to see its details':'apasa pe unul ca sa-i vezi detaliile',
    h:cfRows(l.map(function(o){return objCfRow(o,E,_cfJs('_objExpanded['+_jsArg(o.id)+']=true;_objSetFilter(\''+k+'\')'))}),{js:'_objSetFilter(\''+k+'\')',n:l.length,l:l.length>CF_ROWS?(E?'See all '+l.length+' in the list':'Vezi toate cele '+l.length+' in lista'):(E?'Show in the list':'Arata in lista')})}}};
  var obs=function(k){return E?k+' '+(k===1?'objective':'objectives'):roNum(k,'obiective','obiectiv')},sts=[[ok,E?'met':'atinse','okf','conform'],[at,E?'close to the target':'aproape de tinta','warnf','atentie'],[nc,E?'not met':'neatinse','alarm','neconform']].filter(function(x){return x[0].length});
  return stBox({title:title,paras:P,figs:[
    // gradul de conformitate ramane neutru (pagina nu are prag pe el, KPI_CARDS_0.32.md)
    {v:ev?stPct(ok.length,ev):nd(),l:E?'compliance level':'grad de conformitate',sub:E?ev+' evaluated':ev+' evaluate',
      open:ev>0&&function(){return {t:cfHow(stPct(ok.length,ev)),s:nr.length?(E?'without the '+obs(nr.length)+' that '+(nr.length===1?'has':'have')+' no value':'fara '+(nr.length===1?'obiectivul':'cele '+obs(nr.length))+' care nu '+(nr.length===1?'are':'au')+' inca o valoare'):'',
        h:cfCalc([{v:fn(ok.length),l:E?'met':'atinse'},':',{v:fn(ev),l:E?'evaluated':'evaluate'},'=',{v:stPct(ok.length,ev),l:E?'compliance level':'grad de conformitate'}])+cfBars(sts.map(function(x){return {l:x[1],n:x[0].length,c:x[2],go:'_objSetFilter(\''+x[3]+'\')'}}))}}},
    {v:ok.length,l:E?'met':'atinse',st:ok.length?'ok':'',open:opn(ok,'conform',obs(ok.length)+(E?' met':ok.length===1?' atins':' atinse'))},
    {v:at.length,l:E?'close to the target':'aproape de tinta',st:at.length?'wn':'',open:opn(at,'atentie',obs(at.length)+(E?' close to the target':' aproape de tinta'))},
    {v:nc.length,l:E?'not met':'neatinse',st:nc.length?'al':'',open:opn(nc,'neconform',obs(nc.length)+(E?' not met':nc.length===1?' neatins':' neatinse'))}]});
}
// 0.33 (60, D10): Monitorizare / Configurare ca taburi subliniate (inainte: un buton care isi schimba eticheta); handlerele de azi. Intre ele, din
// 23.12.2026: planul anual (plan_pagina.js), care se deschide si intr-un an fara obiective, si „Evaluarea masurilor” (masuri.js)
function _objTabs(isEN){
  return tabBar([{id:'monitor',label:ico('activity')+T('obj_monitorizare'),onclick:"_objMode='monitor';render()"},
    {id:'plan',label:ico('clipboard-list')+(isEN?'Plan ':'Planul ')+planYear(),onclick:"_objMode='plan';render()"},
    {id:'masuri',label:ico('trending-up')+(isEN?'Evaluation of measures':'Evaluarea masurilor'),onclick:"_objMode='masuri';_msGo('')"},
    {id:'config',label:ico('settings')+T('obj_configurare'),onclick:"_objMode='config';render()"}],_objMode,'main');
}
async function rObiective(el){
  var y=A.year,tabs=_objTabs(CFG.lang==='en');
  if(_objMode==='masuri')return rMasuri(el,tabs);
  var objs=await _loadObjectives(y);
  if(_objMode==='masuri')return;   // fila schimbata cat se citea: pagina o scrie randarea ei
  var cats=activeIpcCats();
  var isEN=CFG.lang==='en';
  if(_objMode==='plan'){var ph=await planPageHTML();if(_objMode==='plan')el.innerHTML=tabs+ph;return}

  // Empty state
  if(!objs.length){
    var prevObjs=await _loadObjectives(y-1);
    el.innerHTML=tabs+
      '<div class="pn obj-tacenter-p40">'+
        '<h2>'+T('pt_obiective')+' \u2014 '+y+'</h2>'+
        '<p class="obj-ctxtL-m20_0">'+T('obj_no_data')+'</p>'+
        '<div class="obj-dflex-g12-jccenter-fwwrap">'+
          '<button class="btn bp" onclick="_initYearFromTemplate('+y+').then(function(){render()})">'+T('obj_template_standard')+'</button>'+
          (prevObjs.length?'<button class="btn bo" onclick="_initYearFromPrev('+y+').then(function(){render()})">'+T('obj_copiaza_an')+' '+(y-1)+'</button>':'')+
        '</div>'+_esTail(null,'obiective')+   // 0.34 (54)
      '</div>';
    return;
  }

  // Calculate auto values
  for(var i=0;i<objs.length;i++){
    if((objs[i].source_type==='auto'&&objs[i].active)||objs[i].source_type==='manual'){
      objs[i]._currentValue=await _objCurrentValue(objs[i],y);   // v0.12
    }
    objs[i]._status=_getObjStatus(objs[i]._currentValue,objs[i].target,objs[i].operator);
  }

  // Group by IPC category
  var groups={};
  objs.forEach(function(o){
    if(!o.active&&_objMode==='monitor')return;
    var cid=o.ipc_category_id;
    if(!groups[cid])groups[cid]={cat:ipcCatById(cid),objs:[]};
    groups[cid].objs.push(o);
  });

  // KPI calculations
  var activeObjs=objs.filter(function(o){return o.active});

  // Filter
  var filterMap={toate:null,conform:'conform',atentie:'atentie',neconform:'neconform',neinregistrat:'neinregistrat'};
  var activeFilter=filterMap[_objFilter];

  var h=tabs;

  if(_objMode==='monitor'){
    // ── HEADER ──
    h+='<div class="obj-dflex-jcspacebetween-aicenter-fwwrap">'+
      '<div class="obj-fs14-b600-ctxtL">'+(isEN?'Year ':'Anul ')+y+'</div>'+   /* v0.10 - titlul e in bara de sus; aici doar anul */
      '<div class="obj-dflex-g8-fwwrap">'+
        '<button class="btn bw" onclick="genObiectiveWord()">'+ico('file-text')+T('obj_export_word')+'</button>'+   /* v0.13 - exporturile sunt chihlimbarii peste tot */
      '</div></div>';

    // ── Povestea (1.2, in locul celor patru carduri) ──
    h+=_objStoryHTML(activeObjs,isEN);

    // ── FILTER TABS ──
    var filters=['toate','conform','atentie','neconform','neinregistrat'];
    h+=tabBar(filters.map(function(f){return {id:f,label:T(f==='toate'?'obj_toate':'obj_filtru_'+f),onclick:"_objFilter='"+f+"';render()"}}),_objFilter,'pill');   // 0.33 (60): filtrul = pastile mici
    h+='<div data-cf-list></div>';   // 1.4: aici se ajunge din lista cifrei (cfGo)

    // ── GROUPED CARDS ──
    var catIds=Object.keys(groups);
    catIds.forEach(function(cid){
      var g=groups[cid];
      var cat=g.cat||{name_ro:'Necategorizat',name_en:'Uncategorized',color:'var(--c-nodata)'};
      var catName=isEN?(cat.name_en||cat.name_ro):cat.name_ro;
      var filteredObjs=activeFilter?g.objs.filter(function(o){return o._status===activeFilter}):g.objs;
      if(!filteredObjs.length)return;

      h+='<div class="pn obj-catpn" style="border-left:4px solid '+esc(cat.color||'var(--c-nodata)')+'">'+
        '<div class="ph obj-curpointer" onclick="var c=this.nextElementSibling;c.style.display=c.style.display===\'none\'?\'block\':\'none\'">'+
          '<h3 class="obj-dflex-aicenter-g8"><span class="obj-catdot" style="background:'+esc(cat.color||'var(--c-nodata)')+'"></span>'+esc(catName)+' <span class="bdg bdg-b obj-fs11">'+filteredObjs.length+'</span></h3>'+
        '</div>'+
        '<div class="pb obj-p0">';

      filteredObjs.forEach(function(o){
        var title=isEN?(o.title_en||o.title_ro):o.title_ro;
        var indicator=isEN?(o.indicator_en||o.indicator_ro):o.indicator_ro;
        var curVal=o._currentValue;
        var valStr=curVal!==null&&curVal!==undefined?fn(curVal)+' '+esc(_objUnitLabel(_objUnit(o))):'\u2014';
        var targetStr=fn(o.target)+' '+esc(_objUnitLabel(_objUnit(o)));
        var opSymbol=o.operator==='gte'?'\u2265':'\u2264';
        var isExpanded=_objExpanded[o.id];

        h+='<div class="obj-p12_16-bb1_solid_varbrd-curpointer"'+svRid([o])+' onclick="_objExpanded['+_jsArg(o.id)+']=!_objExpanded['+_jsArg(o.id)+'];render()">'+
          '<div class="obj-dgrid-grid1fr_200_auto-g12-aicenter">'+
            '<div><span class="obj-b700-cneutral-mr6">'+esc(o.code)+'</span>'+esc(title)+'<div class="obj-fs11-ctxtL-mt2">'+esc(indicator)+'</div>'+(o._autoNote?'<div class="obj-fs11-ctxtL-mt2">'+esc(o._autoNote)+'</div>':'')+'</div>'+
            '<div class="obj-tacenter"><div class="obj-fs13-mb4">'+valStr+' / '+opSymbol+' '+targetStr+'</div>'+_progressBar(curVal,o.target,o.operator,o._status,o.unit)+'</div>'+
            '<div class="obj-dflex-g6-aicenter obj-bdgs">'+_statusBadge(o._status)+
              '<span class="bdg obj-fs11-bgbrd-p2_6-r8">'+esc(_objFreqLabel(o.frequency))+'</span>'+
              '<span class="bdg obj-srcbdg" style="background:'+(o.source_type==='auto'?'var(--c-info-bg)':'var(--c-neutral-bg)')+';color:'+(o.source_type==='auto'?'var(--c-info)':'var(--c-neutral)')+'">'+(o.source_type==='auto'?T('obj_auto'):T('obj_manual'))+'</span>'+
            '</div>'+
          '</div>';

        // Expanded section
        if(isExpanded){
          h+='<div class="obj-mt12-pt12-bt1_dashed_varbr" onclick="event.stopPropagation()">';
          // Value history
          var rv=o.recorded_values||[];
          if(rv.length){
            h+='<h4 class="obj-fs12-mb6">'+T('obj_istoric')+'</h4>'+
              '<table class="dt obj-fs11-mb12"><thead><tr><th>'+T('obj_perioada')+'</th><th>'+T('obj_valoare')+'</th><th>'+T('data')+'</th><th>'+T('obj_nota')+'</th></tr></thead><tbody>'+
              rv.slice(-6).reverse().map(function(v){return '<tr><td>'+esc(v.period||'')+'</td><td><strong>'+fn(v.value)+' '+esc(_objUnitLabel(_objUnit(o)))+'</strong></td><td>'+esc(fmtDate(v.date))+'</td><td>'+esc(v.note||'')+'</td></tr>'}).join('')+
              '</tbody></table>';
          }
          // Manual recording form
          // v13.62 - si cand obiectivul e "auto" dar calculul nu are de unde sa iasa (numitor
          // lipsa, categorie fara source_module, SSI fara numarul de interventii). Inainte
          // ramanea permanent "neinregistrat", fara nicio cale de a introduce valoarea.
          if(o.source_type==='manual'||o._autoNull||curVal===null||curVal===undefined){
            h+='<div class="obj-bgcolorbackgroundsecondary-p10-r8">'+
              '<h4 class="obj-fs12-mb6">'+T('obj_inregistreaza')+'</h4>'+
              '<div class="obj-dflex-g8-fwwrap-aiflexend">'+
                '<div class="fg obj-f1-mw100"><label>'+T('obj_perioada')+'</label><input id="obj-rv-per-'+esc(o.id)+(isEN?'" placeholder="e.g. Q1 2025, Jan 2025"></div>':'" placeholder="ex: T1 2025, Ian 2025"></div>')+
                '<div class="fg obj-w100"><label>'+T('obj_valoare')+' ('+esc(_objUnitLabel(_objUnit(o)))+')</label><input type="number" id="obj-rv-val-'+esc(o.id)+'" step="0.1"></div>'+
                '<div class="fg obj-f1-mw100"><label>'+T('obj_nota')+'</label><input id="obj-rv-note-'+esc(o.id)+'"></div>'+
                '<button class="btn bp bsm" onclick="var p=document.getElementById('+_jsArg('obj-rv-per-'+o.id)+').value.trim(),v=document.getElementById('+_jsArg('obj-rv-val-'+o.id)+').value;if(p&&v!==\'\'){_recordManualValue('+_jsArg(o.id)+',p,v,document.getElementById('+_jsArg('obj-rv-note-'+o.id)+(isEN?').value)}else{alert(\'Fill in the period and the value\')}">':').value)}else{alert(\'Completeaza perioada si valoarea\')}">')+T('btn_save')+'</button>'+
              '</div></div>';
          }
          h+='</div>';
        }

        h+='</div>';
      });

      h+='</div></div>';
    });

  } else {
    // ══ CONFIG MODE ══
    h+='<div class="obj-dflex-jcspacebetween-aicenter-fwwrap">'+
      '<h2 class="obj-m0">'+T('obj_configurare')+' \u2014 '+y+'</h2>'+
      '<div class="obj-dflex-g8-fwwrap">'+
        '<button class="btn bo" onclick="_resetAllTargets('+y+')">\u21BA '+T('obj_reseteaza_tinte')+'</button>'+
        '<button class="btn bp" onclick="_showAddObjModal('+y+')">'+T('obj_adauga')+'</button>'+
      '</div></div>';

    var catIds2=Object.keys(groups);
    catIds2.forEach(function(cid){
      var g=groups[cid];
      var cat=g.cat||{name_ro:'?',name_en:'?',color:'var(--c-nodata)'};
      var catName=isEN?(cat.name_en||cat.name_ro):cat.name_ro;

      h+='<div class="pn obj-catpn" style="border-left:4px solid '+esc(cat.color||'var(--c-nodata)')+'">'+
        '<div class="ph"><h3><span class="obj-catdot" style="background:'+esc(cat.color||'var(--c-nodata)')+'"></span> '+esc(catName)+'</h3></div>'+
        '<div class="pb obj-p0">';

      g.objs.forEach(function(o){
        var title=isEN?(o.title_en||o.title_ro):o.title_ro;
        var diffTarget=o.target!==o.target_default;
        h+='<div class="obj-p10_16-bb1_solid_varbrd-dflex-aicent"'+svRid([o])+'>'+
          '<div class="obj-w60"><input value="'+esc(o.code)+'" onchange="_updateObj('+_jsArg(o.id)+',\'code\',this.value)" class="obj-w50-tacenter-bd1_solid_varbrd-r4-p3"></div>'+
          '<div class="obj-f1-mw200"><strong>'+esc(title)+'</strong>'+
            '<div class="obj-fs11-ctxtL">'+esc(isEN?(o.indicator_en||o.indicator_ro):o.indicator_ro)+'</div></div>'+
          '<div class="obj-w120-tacenter">'+
            '<label class="obj-fs11-ctxtL">'+T('obj_tinta')+' ('+(o.operator==='gte'?'\u2265':o.operator==='lte'?'\u2264':'=')+') '+(esc(_objUnitLabel(_objUnit(o)))||'')+'</label>'+
            '<input type="number" value="'+esc(o.target||0)+'" onchange="_updateObj('+_jsArg(o.id)+',\'target\',+this.value)" class="obj-w80-tacenter-bd1_solid_varbrd-r4-p3">'+
            (diffTarget?'<div class="obj-fs11-ctxtL">Standard: '+esc(o.target_default||'—')+' '+(esc(_objUnitLabel(_objUnit(o)))||'')+'</div>':'')+
          '</div>'+
          '<div class="obj-dflex-g6-aicenter">'+
            '<span class="bdg '+(o.standard?'bdg-b':'bdg-g')+' obj-fs11">'+(o.standard?T('obj_standard'):T('obj_personalizat'))+'</span>'+
            '<label class="obj-fs11-curpointer"><input type="checkbox" '+(o.active?'checked':'')+' onchange="_updateObj('+_jsArg(o.id)+',\'active\',this.checked)" class="obj-acceneutral"> '+T('obj_activ')+'</label>'+
            (diffTarget?'<button class="btn bo bsm" onclick="_updateObj('+_jsArg(o.id)+',\'target\','+_jsArg(o.target_default)+')" title="'+T('obj_reseteaza_obj')+'">\u21BA</button>':'')+
            (!o.standard?'<button class="btn btn-danger bsm" onclick="_deleteObj('+_jsArg(o.id)+')" title="'+T('btn_delete')+'">'+ico('trash-2','solo')+'</button>':'')+
          '</div>'+
        '</div>';
      });

      h+='</div></div>';
    });
  }

  el.innerHTML=h;
}

// ═══ CONFIG ACTIONS ═══
async function _updateObj(id,field,value){
  var all=await ga('objectives');
  var obj=all.find(function(o){return o.id===id});
  if(!obj)return;
  if(!(await _editCheckConflict('objectives',id,{onReload:render})))return;   // v13.98
  obj[field]=value;
  await pt('objectives',obj);
  render();
}

async function _deleteObj(id){
  if(!confirm(T('confirma_stergere')))return;
  const u=[];await dl('objectives',id,u);
  await delDone(u);
}

async function _resetAllTargets(year){
  if(!confirm(T('obj_reseteaza_tinte')+'?'))return;
  var all=await _loadObjectives(year);
  for(var i=0;i<all.length;i++){
    if(all[i].target_default!==undefined){
      all[i].target=all[i].target_default;
      await pt('objectives',all[i]);
    }
  }
  render();
}

function _showAddObjModal(year){
  var isEN=CFG.lang==='en';
  var cats=activeIpcCats();
  var catOpts=cats.map(function(c){var nm=CFG.lang==='en'?(c.name_en||c.name_ro):c.name_ro;return '<option value="'+esc(c.id)+'">'+esc(nm)+'</option>'}).join('');
  openM(T('obj_adauga'),
    '<div class="fr"><div class="fg"><label>'+T('obj_ipc_categorii')+'</label><select id="obj-new-cat">'+catOpts+'</select></div></div>'+
    '<div class="fr"><div class="fg"><label>'+T('obj_titlu')+' RO</label><input id="obj-new-tro"></div>'+
    '<div class="fg"><label>'+T('obj_titlu')+' EN</label><input id="obj-new-ten"></div></div>'+
    '<div class="fr"><div class="fg"><label>'+T('obj_indicator')+' RO</label><input id="obj-new-iro"></div>'+
    '<div class="fg"><label>'+T('obj_indicator')+' EN</label><input id="obj-new-ien"></div></div>'+
    '<div class="fr"><div class="fg"><label>'+T('obj_tinta')+'</label><input type="number" id="obj-new-target" value="90"></div>'+
    (isEN?'<div class="fg"><label>Operator</label><select id="obj-new-op"><option value="gte">\u2265 (greater)</option><option value="lte">\u2264 (less)</option></select></div>':'<div class="fg"><label>Operator</label><select id="obj-new-op"><option value="gte">\u2265 (mai mare)</option><option value="lte">\u2264 (mai mic)</option></select></div>')+
    (isEN?'<div class="fg"><label>Unit</label><input id="obj-new-unit" value="%" class="objd-w60"></div></div>':'<div class="fg"><label>Unitate</label><input id="obj-new-unit" value="%" class="objd-w60"></div></div>')+
    '<div class="fr"><div class="fg"><label>'+T('obj_frecventa')+(isEN?'</label><select id="obj-new-freq"><option value="Lunar">Monthly</option><option value="Trimestrial">Quarterly</option><option value="Permanent">Continuous</option><option value="La fiecare eveniment">Each event</option></select></div>':'</label><select id="obj-new-freq"><option>Lunar</option><option>Trimestrial</option><option>Permanent</option><option>La fiecare eveniment</option></select></div>')+
    '<div class="fg"><label>'+T('obj_sursa')+'</label><select id="obj-new-src"><option value="auto">'+T('obj_auto')+'</option><option value="manual">'+T('obj_manual')+'</option></select></div></div>',
    '<button class="btn bp" onclick="_saveNewObj('+year+')">'+T('btn_save')+'</button> <button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'
  );
  attachDirtyTracking();
}

async function _saveNewObj(year){
  var tro=document.getElementById('obj-new-tro').value.trim();
  if(!tro){alert(_M('Titlul RO este obligatoriu.'));return}
  var target=+(document.getElementById('obj-new-target').value)||0;
  // Auto-increment code
  var existing=await _loadObjectives(year);
  var maxCode=0;existing.forEach(function(o){var n=parseInt(o.code);if(n>maxCode)maxCode=n});
  var obj={
    id:genId('obj'),year:year,code:''+(maxCode+1),
    ipc_category_id:document.getElementById('obj-new-cat').value,
    title_ro:tro,title_en:document.getElementById('obj-new-ten').value.trim()||tro,
    indicator_ro:document.getElementById('obj-new-iro').value.trim(),
    indicator_en:document.getElementById('obj-new-ien').value.trim(),
    target:target,target_default:target,
    operator:document.getElementById('obj-new-op').value,
    unit:document.getElementById('obj-new-unit').value.trim()||'%',
    frequency:document.getElementById('obj-new-freq').value,
    active:true,standard:false,
    source_type:document.getElementById('obj-new-src').value,
    recorded_values:[]
  };
  await pt('objectives',obj);
  toastSaved();closeM();render();
}

// ═══ WORD EXPORT ═══
async function genObiectiveWord(){
  showGen(T('gen_se_genereaza'));
  try{
    var y=A.year;
    var objs=await _loadObjectives(y);
    var isEN=CFG.lang==='en';

    // Calculate values
    for(var i=0;i<objs.length;i++){
      objs[i]._currentValue=await _objCurrentValue(objs[i],y);   // v0.12 - Auto cu valoare manuala cand calculul n-are date
      objs[i]._status=_getObjStatus(objs[i]._currentValue,objs[i].target,objs[i].operator);
    }

    var activeObjs=objs.filter(function(o){return o.active});
    var conforme=activeObjs.filter(function(o){return o._status==='conform'}).length;
    var atentie=activeObjs.filter(function(o){return o._status==='atentie'}).length;
    var neconf=activeObjs.filter(function(o){return o._status==='neconform'}).length;
    var evaluated=activeObjs.filter(function(o){return o._status!=='neinregistrat'}).length;
    var gradConf=evaluated>0?Math.round(conforme/evaluated*1000)/10:null;   // 0.20 (R2 §1.13; CPIAAM 14.12) null = „—”, nu un 0 % fals

    var title=T('obj_word_titlu')+' \u2014 '+y;
    var docName=(isEN?'SMART_IPC_Objectives_':'Obiective_SMART_IPC_')+y;

    var children=[...wCover(title,'',WC.navy)];
    children.push(wSp(200));

    // Summary table
    children.push(wH1(T('obj_word_sumar')));
    var sumWidths=[3000,1500,1500,1500,1526];
    // randurile stau in Table: puse direct in corpul documentului, Word nu deschide fisierul
    children.push(_rpT(sumWidths,[isEN?'Indicator':'Indicator',isEN?'Total':'Total',isEN?'Compliant':'Conforme',isEN?'Warning/Non-c.':'Atentie/Neconf.',isEN?'Rate':'Grad'],[wTblRow([isEN?'Active objectives':'Obiective active',''+activeObjs.length,''+conforme,''+(atentie+neconf),gradConf===null?'—':fnr(gradConf,1)+' %'],sumWidths)]));
    children.push(wSp(100));

    // Group by category
    var groups={};
    activeObjs.forEach(function(o){
      var cid=o.ipc_category_id;
      if(!groups[cid])groups[cid]={cat:ipcCatById(cid),objs:[]};
      groups[cid].objs.push(o);
    });

    var catIds=Object.keys(groups);
    catIds.forEach(function(cid){
      var g=groups[cid];
      var cat=g.cat||{name_ro:'?',name_en:'?',color:''};
      var catName=isEN?(cat.name_en||cat.name_ro):cat.name_ro;

      children.push(wH2(catName,cat.color?cat.color.replace('#',''):WC.navy));
      var colWidths=[600,2550,2250,1126,1200,1300],rows=[];
      var head=[T('obj_cod'),T('obj_titlu'),T('obj_indicator'),T('obj_tinta'),T('obj_valoare'),T('obj_status')];

      g.objs.forEach(function(o,idx){
        var title2=isEN?(o.title_en||o.title_ro):o.title_ro;
        var ind=(isEN?(o.indicator_en||o.indicator_ro):o.indicator_ro)+(o._autoNote?' ('+o._autoNote+')':'');
        var op=o.operator==='gte'?'\u2265':'\u2264';
        var valStr=o._currentValue!==null&&o._currentValue!==undefined?fn(o._currentValue)+' '+_objUnitLabel(_objUnit(o)):'\u2014';
        var statusLabel=T('obj_status_'+o._status);
        var isWarn=o._status==='atentie'||o._status==='neconform';
        rows.push(wTblRow([o.code,title2,ind,op+' '+fn(o.target)+' '+_objUnitLabel(_objUnit(o)),valStr,statusLabel],colWidths,idx%2===1,isWarn));
      });
      children.push(_rpT(colWidths,head,rows));

      children.push(wSp(80));
    });

    children.push(wPB());
    children.push(...wSigBlock());

    var doc=makeDoc(children,title,docName);
    var blob=await docx.Packer.toBlob(doc);
    saveAs(blob,docName+'.docx');
    hideGen();
  }catch(e){
    hideGen();
    console.error('Word export error:',e);
    errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.');
  }
}
