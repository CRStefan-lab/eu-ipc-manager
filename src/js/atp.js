// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — ATP Probes
// ═════════════════════════════════════════════════════════════

// ATP PROBES MODULE
// ═══════════════════════════════════════════════════════════════
// ATP surface types with RLU thresholds (configurable via CFG.atp_surface_types)
function getAtpSurfaces(){
  if(CFG.atp_surface_types&&CFG.atp_surface_types.length)return CFG.atp_surface_types;
  // Also support legacy CFG.atp_surfaces format
  if(CFG.atp_surfaces&&CFG.atp_surfaces.length)return CFG.atp_surfaces.map(s=>({id:s.id,name:s.name,threshold:s.rlu_ok||150}));
  return[{id:'atp_017',name:(typeof _seedEn==='function'?_seedEn():COUNTRY.app.defaultLang==='en')?'Other surface':'Alta suprafata',threshold:150}];   // saved when the surfaces are configured: seed language = interface language at creation (0.40 M4)
}
function getAtpSurfaceName(id){
  return id?_cfgItemName(getAtpSurfaces(),id):'—';   // 0.38 (P5, regula CPIAAM 14.21) - id gasit = numele; nume vechi = ramane; id disparut = eticheta orfana
}
function atpThreshold(surface){
  const s=getAtpSurfaces().find(x=>x.id===surface);
  return s?s.threshold:150;
}
function atpResult(rlu,surface){
  const thr=atpThreshold(surface);
  return rlu<=thr?'conform':'neconform';
}

// ═══ v14.15 - TESTE RAPIDE DE PROTEINE (Pro-Check E-W, colorimetric) ═══ (portat din CPIAAM 14.19 la IPC Manager 0.37)
// Stau in ACELASI store `atp`, deosebite prin `test_type`: 'atp' | 'protein'. Lipsa campului = 'atp', deci toate
// inregistrarile de dinainte raman ATP fara nicio migrare. Proteinele NU au rlu_value / rlu_repeat; rezultatul e o
// culoare: protein_result 'clean' | 'caution' | 'fail' (codul se salveaza, eticheta se traduce), protein_repeat dupa
// recuratare (aceleasi trei valori), kit_lot optional.
// Decizia userului D1: „atentie” e NECONFORM (curatenia nu e dovedita), dar se numara si separat („din care atentie”).
// REGULA: orice cititor al store-ului `atp` trece prin atpTestType + atpVerdict. Un test de proteine citit ca ATP
// n-are RLU, deci atpResult l-ar da „neconform” — fara nicio eroare, direct in raportul catre DSP.
const ATP_PROTEIN_CODES=['clean','caution','fail'];
// 0.37 (D, E) - atpProtScaleText / atpCautionNc stau in helpers.js (le citesc si Ajutorul si manualul); fara helpers.js
// (contextele de test ale CPIAAM incarca doar atp.js) „atentie” ramane neconform, ca in 14.19.
function _atpCautNc(){return typeof atpCautionNc==='function'?atpCautionNc():true}
function atpTestType(r){return r&&r.test_type==='protein'?'protein':'atp'}
function atpProteinLabel(code,isEN){
  if(isEN===undefined)isEN=(typeof CFG!=='undefined'&&CFG.lang==='en');
  var L={clean:['curat','No detectable protein'],caution:['atentie','Trace (borderline)'],fail:['proteine prezente','Protein detected']}[code];
  return L?L[isEN?1:0]:'—';
}
// Verdictul unic: 'conform' | 'neconform'. repeat=true → verdictul retestului (null daca nu exista retest).
// ATP: exact atpResult de azi. Proteine: clean = conform; caution si fail = neconform; cod necunoscut = null.
function atpVerdict(r,repeat){
  if(!r)return null;
  if(atpTestType(r)==='protein'){
    var c=repeat?r.protein_repeat:r.protein_result;
    if(!c)return null;
    if(c==='clean')return 'conform';
    // 0.37 (E) - „atentie” dupa setarea spitalului (atpCautionNc, helpers.js; editia RO: mereu neconform, ca 14.19)
    if(c==='caution')return _atpCautNc()?'neconform':'conform';
    return c==='fail'?'neconform':null;
  }
  if(repeat){if(r.rlu_repeat==null||r.rlu_repeat==='')return null;return atpResult(r.rlu_repeat,r.surface_type)}
  return atpResult(r.rlu_value,r.surface_type);
}
function atpIsCaution(r,repeat){return atpTestType(r)==='protein'&&(repeat?r.protein_repeat:r.protein_result)==='caution'}
function atpHasRepeat(r){return atpTestType(r)==='protein'?!!r.protein_repeat:(r.rlu_repeat!=null&&r.rlu_repeat!=='')}
// v14.18 - cerut de user: testele de proteine aleg TIPUL PROBEI din aceeasi lista ca autocontrolul microbiologic
// (Configurare → Tipuri probe), salvat in `probe_type`; ATP-ul ramane pe suprafetele ATP (`surface_type`, cu prag RLU).
// Se scot tipurile pe care un test de proteine nu le are sens (spusa userului: apa sterila, aeromicroflora, teste biologice
// de sterilizare): orice apa, aerul / aeromicroflora, testele biologice. Pe NUME, fiindca listele difera de la spital la spital.
// 0.37 (D3): aceeasi expresie si pentru denumirile englezesti (lista implicita a editiei EU, config.js): water, air / airborne,
// biological indicator / test. Un tip de proba adaugat de spital cu alt nume intra la proteine, ca in CPIAAM (comportament mostenit).
const ATP_PROT_EXCLUDE=/aeromicroflor|^\s*aer\b|(^|[^a-z])apa([^a-z]|$)|teste?\s+biologic|airborne|^\s*air\b|(^|[^a-z])water([^a-z]|$)|biological\s+(indicator|test)/;
function _atpNameNorm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')}
function atpProtProbeTypes(){
  // v14.19 - alfabetic, ca lista probelor microbiologice (optsId)
  return (CFG.probe_types||[]).filter(function(p){var n=typeof p==='string'?p:(p&&p.name)||'';return n&&!ATP_PROT_EXCLUDE.test(_atpNameNorm(n))})
    .slice().sort(function(a,b){return String((a&&a.name)||a||'').localeCompare(String((b&&b.name)||b||''))});
}
// Ce s-a testat: la proteine tipul probei (cu cadere pe suprafata ATP la testele salvate in 14.15-14.17), la ATP suprafata.
function atpSampleName(r){
  if(atpTestType(r)==='protein'){
    if(r.probe_type)return typeof rProbe==='function'?rProbe(r.probe_type):r.probe_type;
    return r.surface_type?getAtpSurfaceName(r.surface_type):'—';
  }
  return getAtpSurfaceName(r.surface_type);
}
// Numaratoarea pe un tip: {n, conf, nc, caution, pct (null fara date), rep:{n, conf, pct}}. Fara date → pct null → „—”.
function atpStats(list,type){
  var l=(list||[]).filter(function(r){return atpTestType(r)===type});
  var conf=l.filter(function(r){return atpVerdict(r)==='conform'}).length;
  var rep=l.filter(atpHasRepeat),repConf=rep.filter(function(r){return atpVerdict(r,true)==='conform'}).length;
  return {list:l,n:l.length,conf:conf,nc:l.length-conf,caution:l.filter(function(r){return atpIsCaution(r)}).length,
    pct:l.length?Math.round(conf/l.length*1000)/10:null,
    rep:{n:rep.length,conf:repConf,pct:rep.length?Math.round(repConf/rep.length*1000)/10:null}};
}

// v13.34 - state filtre ATP (sec, surface, result, dateFrom, dateTo); v14.15 + type (ATP / proteine)
var _atpFilters={reg:'',type:'',sec:'',surface:'',result:'',dateFrom:'',dateTo:'',rec:false};   // v14.17 + reg; 0.38 (P3) + rec, doar editia EU
function _handleAtpDateInput(input,field){
  var v=input.value||'';
  if(v){var p=v.split('-');if(p.length===3 && parseInt(p[0],10)<1000) return}
  if(_atpFilters[field]===v)return;
  _atpFilters[field]=v;render();
}
function _handleAtpDateBlur(input,field){
  if(typeof _autoFixYear==='function')_autoFixYear(input);
  var v=input.value||'';
  if(_atpFilters[field]===v)return;
  _atpFilters[field]=v;render();
}
function _clearAtpDateFilter(field){if(!_atpFilters[field])return;_atpFilters[field]='';render()}

// v14.15 - insigna rezultatului: C / NC, iar la proteine culoarea (atentie = chihlimbar, numarata separat)
function _atpBadge(r,repeat){
  var v=atpVerdict(r,repeat);if(!v)return '—';
  if(atpIsCaution(r,repeat))return '<span class="bdg bdg-a" title="'+esc(atpProteinLabel('caution'))+'">'+(v==='conform'?'C !':'NC !')+'</span>';
  return v==='conform'?'<span class="bdg bdg-g">C</span>':'<span class="bdg bdg-r">NC</span>';
}
// 0.37 (D4): culoarea spune starea, din paleta (curat = ok, atentie = warn, proteine prezente = alarm); in CPIAAM e violet
const ATP_PROT_ROLE={clean:'--c-ok',caution:'--c-warn',fail:'--c-alarm'};
function _atpProtChip(code){
  if(!code)return '—';
  var col=ATP_PROT_ROLE[code]?'var('+ATP_PROT_ROLE[code]+')':'var(--txtL)';
  return '<span class="acs-chip"><span class="acs-chipdot" style="background:'+col+'"></span>'+esc(atpProteinLabel(code))+'</span>';
}
function _atpRepKpi(isEN,label,rep){
  return '<div class="kc'+kcState(rep.pct>=80?'ok':'av',rep.pct,rep.n)+'">'+kcIco('circle-check')+'<div class="kl">'+label+'</div><div class="kv">'+rep.pct+'%</div><div class="ks">'+rep.conf+'/'+rep.n+' '+(isEN?'compliant':'conforme')+'</div></div>';
}

// v13.34 / v14.15 / 0.38 (P3) - campurile de filtrare ATP / proteine (only: '' = ambele, ca 14.19; 'atp' = modulul ATP; 'protein' = fila proteinelor)
function _atpFilterFieldsHTML(isEN,only){
  const surfaces=getAtpSurfaces();
  let h='';
  h+='<div class="fg"><label>'+(isEN?'Registration No.':'Nr. inregistrare')+'</label><input id="atp-f-reg" type="search" value="'+esc(_atpFilters.reg||'')+'" placeholder="'+(isEN?'e.g. 1234':'ex: 1234')+'" oninput="_atpFilters.reg=this.value;_renderKeepFocus()"></div>';
  if(!only)h+='<div class="fg"><label>'+(isEN?'Type':'Tip')+'</label><select onchange="_atpFilters.type=this.value;render()"><option value="">'+(isEN?'All':'Toate')+'</option>'+
    '<option value="atp"'+(_atpFilters.type==='atp'?' selected':'')+'>ATP</option><option value="protein"'+(_atpFilters.type==='protein'?' selected':'')+'>'+(isEN?'Protein residue tests':'Proteine')+'</option></select></div>';
  h+='<div class="fg"><label>'+(isEN?'Ward':'Sectie')+'</label><select onchange="_atpFilters.sec=this.value;render()"><option value="">'+(isEN?'All':'Toate')+'</option>'+_acSecOpts(_atpFilters.sec)+'</select></div>';
  // v14.18 - ATP: suprafetele; proteine: tipurile de proba (aceeasi lista ca la microbiologic)
  var surfOpts=only==='atp'?surfaces.map(s=>'<option value="'+esc(s.id)+'"'+(_atpFilters.surface===s.id?' selected':'')+'>'+esc(s.name)+'</option>').join(''):
    only==='protein'?atpProtProbeTypes().map(p=>'<option value="'+esc(p.id)+'"'+(_atpFilters.surface===p.id?' selected':'')+'>'+esc(p.name)+'</option>').join(''):'<optgroup label="'+(isEN?'ATP surfaces':'Suprafete ATP')+'">'+surfaces.map(s=>'<option value="'+esc(s.id)+'"'+(_atpFilters.surface===s.id?' selected':'')+'>'+esc(s.name)+'</option>').join('')+'</optgroup>'+
    '<optgroup label="'+(isEN?'Protein residue — sample types':'Proteine — tipuri de proba')+'">'+atpProtProbeTypes().map(p=>'<option value="'+esc(p.id)+'"'+(_atpFilters.surface===p.id?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</optgroup>';
  h+='<div class="fg"><label>'+(only==='atp'?(isEN?'Surface':'Suprafata'):only==='protein'?(isEN?'Sample type':'Tip proba'):(isEN?'Surface / sample':'Suprafata / proba'))+'</label><select onchange="_atpFilters.surface=this.value;render()"><option value="">'+(isEN?'All':'Toate')+'</option>'+surfOpts+'</select></div>';
  h+='<div class="fg"><label>'+(isEN?'Result':'Rezultat')+'</label><select onchange="_atpFilters.result=this.value;render()"><option value="">'+(isEN?'All':'Toate')+'</option><option value="conform"'+(_atpFilters.result==='conform'?' selected':'')+(isEN?'>Compliant</option><option value="neconform"':'>Conform</option><option value="neconform"')+(_atpFilters.result==='neconform'?' selected':'')+(isEN?'>Non-compliant</option></select></div>':'>Neconform</option></select></div>');
  function _atpDt(field,label){
    var val=_atpFilters[field]||'';
    var clr=val?'<button class="ac-dclr" onclick="_clearAtpDateFilter(\''+field+'\')" title="'+(isEN?'Clear':'Sterge')+'">&times;</button>':'';
    return '<div class="fg"><label>'+label+'</label><div class="acs-dwrap"><input class="acs-f1" type="date" min="2000-01-01" max="2099-12-31" value="'+val+'" oninput="_handleAtpDateInput(this,\''+field+'\')" onblur="_handleAtpDateBlur(this,\''+field+'\')">'+clr+'</div></div>';
  }
  h+=_atpDt('dateFrom',isEN?'From':'De la');
  h+=_atpDt('dateTo',isEN?'To':'Pana la');
  return h;
}

// ═══ 0.38 (P3, P4) — EDITIA EU: MODULELE ATP SI PROTEINE PE SCHELET ═══
// Aceeasi asezare ca probele microbiologice (renderAutoSkel, ordinea D4): cardurile-buton, perioada si filtrele cu etichetele lor, graficul,
// matricea sectie × suprafata (ATP) / tip de proba (proteine), tabelul paginat sus si jos. O singura functie pentru ambele tipuri; ce difera
// (coloana, graficul, randul din tabel) e in _ATP_SK. Cifrele sunt cele din 0.37 (atpStats, atpVerdict — la proteine si setarea „atentie”,
// atpCautionNc), pe perioada aleasa (_autoQ, aceeasi ca la probele microbiologice); „Anul complet” = 0.37.
// Calculele comune: _acRecurKeys (NC recurente: aceeasi coloana si sectie, neconforme in doua trimestre), _acCellClass, _acSecMatch.
var _atpMxFilt='all';
// coloana unui test: ATP = suprafata (prag RLU); proteine = tipul probei (testele 14.15-14.17 au doar suprafata, ca atpSampleName)
function _atpKey(r){return atpTestType(r)==='protein'?(r.probe_type||r.surface_type||''):(r.surface_type||'')}
function _atpQ(r){var m=+(String(r.date||'').slice(5,7));return m?Math.ceil(m/3):0}
function _atpInPeriod(r){return _autoQ==='all'||_autoQ==='year'||_atpQ(r)===+_autoQ}
function _atpRecKeys(year){return _acRecurKeys(year,r=>_atpKey(r)+'|||'+r.section,r=>atpVerdict(r)==='neconform',_atpQ)}
function _atpFiltAny(){var f=_atpFilters;return !!(f.reg||f.sec||f.surface||f.result||f.dateFrom||f.dateTo||f.rec)}
function _atpFiltClear(){_atpFilters={reg:'',type:'',sec:'',surface:'',result:'',dateFrom:'',dateTo:'',rec:false}}
function _atpCard(a){
  if(a==='all'){_atpFiltClear();_acCovOpen=false}
  else if(a==='nc'){_atpFilters.rec=false;_atpFilters.result=_atpFilters.result==='neconform'?'':'neconform'}
  else if(a==='rec'){_atpFilters.result='';_atpFilters.rec=!_atpFilters.rec}
  else if(a==='cov'){_acCovOpen=!_acCovOpen}
  _autoPage=0;render();
}
function _atpClr(k){if(k==='all')_atpFiltClear();else _atpFilters[k]=k==='rec'?false:'';_autoPage=0;render()}
async function _atpCellFilter(col,sec){
  _atpFilters.sec=sec;_atpFilters.surface=col;_autoPage=0;
  await render();
  var t=document.getElementById('ac-tbl');if(t&&t.scrollIntoView)t.scrollIntoView({block:'start'});
}
// filtrele modulului pe testele perioadei (rec = neconformele combinatiilor recurente din an)
function _atpSkFilter(data,year){
  var f=_atpFilters,l=data.slice();
  if(f.reg){var q=_regNorm(f.reg);l=l.filter(r=>_regNorm(r.reg_number).indexOf(q)>=0)}
  if(f.sec)l=l.filter(r=>r.section===f.sec);
  if(f.surface)l=l.filter(r=>_atpKey(r)===f.surface);
  if(f.result)l=l.filter(r=>atpVerdict(r)===f.result);
  if(f.dateFrom)l=l.filter(r=>r.date&&r.date>=f.dateFrom);
  if(f.dateTo)l=l.filter(r=>r.date&&r.date<=f.dateTo);
  if(f.rec){var k=_atpRecKeys(year);l=l.filter(r=>atpVerdict(r)==='neconform'&&k.has(_atpKey(r)+'|||'+r.section))}
  return l;
}
// ce difera intre cele doua module (textele, coloana, graficul, randul din tabel)
const _ATP_SK={
  atp:{
    tests:function(E){return E?'ATP tests':'Probe ATP'},
    comp:function(E){return E?'ATP compliance (initial)':'Conformitate ATP (inițial)'},
    rep:function(E){return E?'ATP after repeat':'ATP după repetiție'},
    colCov:function(E){return E?'Surface coverage':'Acoperire suprafete'},
    recWhat:function(E){return E?'same ward and surface, two quarters or more':'aceeasi sectie si aceeasi suprafata, doua trimestre sau mai multe'},
    covNone:function(E){return [E?'Wards with no ATP test in the period':'Sectii fara niciun test ATP in perioada',E?'Every ward has at least one ATP test.':'Fiecare sectie are cel putin un test ATP.',E?'Surfaces never tested in the period':'Suprafete netestate in perioada']},
    none:function(E){return E?'No filter — all ATP tests in the period.':'Fara filtru — toate testele ATP din perioada.'},
    colChip:function(E){return E?'Surface: ':'Suprafata: '},
    mxTitle:function(E){return E?'Ward × surface':'Sectie × suprafata'},
    empty:function(E){return E?'No ATP tests for':'Niciun test ATP pentru'},
    cols:function(){return getAtpSurfaces()},
    add:'editAtp()',tools:function(E){return '<button class="btn bo bsm" onclick="editAtpSurfaces()">'+(E?'Configure surfaces':'Configureaza suprafete')+'</button>'}
  },
  protein:{
    tests:function(E){return E?'Protein residue tests':'Teste de proteine'},
    comp:function(E){return E?'Protein residue compliance (initial)':'Conformitate proteine (inițial)'},
    rep:function(E){return E?'Protein residue after retest':'Proteine după retest'},
    colCov:function(E){return E?'Sample type coverage':'Acoperire tipuri de proba'},
    recWhat:function(E){return E?'same ward and sample type, two quarters or more':'aceeasi sectie si acelasi tip de proba, doua trimestre sau mai multe'},
    covNone:function(E){return [E?'Wards with no protein residue test in the period':'Sectii fara niciun test de proteine in perioada',E?'Every ward has at least one protein residue test.':'Fiecare sectie are cel putin un test de proteine.',E?'Sample types never tested in the period':'Tipuri de proba netestate in perioada']},
    none:function(E){return E?'No filter — all protein residue tests in the period.':'Fara filtru — toate testele de proteine din perioada.'},
    colChip:function(E){return E?'Sample type: ':'Tip proba: '},
    mxTitle:function(E){return E?'Ward × sample type':'Sectie × tip de proba'},
    empty:function(E){return E?'No protein residue tests for':'Niciun test de proteine pentru'},
    cols:function(){return atpProtProbeTypes()},
    add:"editAtp(null,'protein')",tools:function(){return ''}
  }
};
async function renderAtpSkel(isEN,type){
  type=type==='protein'?'protein':'atp';
  const K=_ATP_SK[type],prot=type==='protein';
  // 0.38 (P6): structurile paginii (D3) restrang sectiile si testele
  const sections=_acGrpSecs(CFG.sections||[]);
  const year=_acGrpRecs((await ga('atp')).filter(r=>r.year===A.year&&atpTestType(r)===type).sort((a,b)=>(b.date||'').localeCompare(a.date||'')),sections);
  const data=year.filter(_atpInPeriod),f=_atpFilters;
  // coloanele: lista configurata, plus orice coloana folosita de un test al anului si iesita intre timp din lista (un tip de proba scos,
  // o suprafata stearsa, testele de proteine 14.15-14.17 pe suprafete ATP) — altfel testul ar lipsi din matrice
  const cols=K.cols().slice();
  year.forEach(r=>{var k=_atpKey(r);if(k&&!cols.some(c=>c.id===k))cols.push({id:k,name:atpSampleName(r)})});
  const qLabels={'all':isEN?'Full Year':'Anul complet','1':isEN?'Q1':'T1','2':isEN?'Q2':'T2','3':isEN?'Q3':'T3','4':isEN?'Q4':'T4','year':isEN?'Full Year':'Anul complet'};
  const st=atpStats(data,type),press=function(on){return on?' aria-pressed="true"':' aria-pressed="false"'};
  const tSec=new Set(data.map(r=>r.section)),tCol=new Set(data.map(_atpKey));
  const nCol=K.cols().length,cCol=K.cols().filter(c=>tCol.has(c.id)).length;
  const secCov=sections.filter(s=>tSec.has(s.id)).length,secPct=sections.length?Math.round(secCov/sections.length*100):0;
  const colPct=nCol?Math.round(cCol/nCol*100):0,rec=_atpRecKeys(year).size;
  const bar=function(p){return '<div class="ac-kpi-bar"><div class="ac-kpi-fill" style="width:'+p+'%;background:'+(p>=80?'var(--c-ok)':p>=50?'var(--c-warn)':'var(--c-alarm)')+'"></div></div>'};
  let h='';
  // ── 1. carduri ──
  h+='<div class="kg">'+
    '<button type="button" class="kc'+kcState('n')+'" onclick="_atpCard(\'all\')"'+press(!_atpFiltAny()&&!_acCovOpen)+'>'+kcIco('hash')+'<div class="kl">'+K.tests(isEN)+' ('+(qLabels[_autoQ]||qLabels.all)+')</div><div class="kv">'+st.n+'</div><div class="kgo">'+(isEN?'Show all':'Arata tot')+'</div></button>'+
    '<button type="button" class="kc'+kcState(st.pct>=80?'ok':st.pct>=60?'av':'al',st.pct,st.n)+'" onclick="_atpCard(\'nc\')"'+press(f.result==='neconform'&&!f.rec)+'>'+kcIco('circle-check')+'<div class="kl">'+K.comp(isEN)+'</div><div class="kv">'+pctOrDash(st.pct,st.n,st.pct+'%')+'</div>'+
      '<div class="ks">'+(st.n?st.conf+' C / '+st.nc+' NC'+(st.caution?' · '+(isEN?'of which trace (borderline)':'din care atenție')+': '+st.caution:''):(isEN?'no tests':'fără teste'))+'</div><div class="kgo">'+(st.nc?(isEN?'Show the '+st.nc+' non-compliant':'Arata cele '+st.nc+' neconforme'):(isEN?'No non-compliant test':'Niciun test neconform'))+'</div></button>'+
    '<button type="button" class="kc'+kcState('n')+'" onclick="_atpCard(\'cov\')"'+press(_acCovOpen)+'>'+kcIco('building')+'<div class="kl">'+(isEN?'Ward Coverage':'Acoperire Sectii')+'</div><div class="kv">'+secCov+'/'+sections.length+'</div>'+bar(secPct)+'<div class="kgo">'+(_acCovOpen?(isEN?'Hide untested wards':'Ascunde sectiile netestate'):(isEN?'Show untested wards':'Arata sectiile netestate'))+'</div></button>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('percent')+'<div class="kl">'+K.colCov(isEN)+'</div><div class="kv">'+cCol+'/'+nCol+'</div>'+bar(colPct)+'</div>'+
    '<button type="button" class="kc'+kcState('al',rec)+'" onclick="_atpCard(\'rec\')"'+press(!!f.rec)+'>'+kcIco('bell')+'<div class="kl">'+(isEN?'Recurring NC':'NC Recurente')+'</div><div class="kv">'+rec+'</div><div class="ks">'+K.recWhat(isEN)+'</div><div class="kgo">'+(rec?(isEN?'Show them':'Arata-le'):(isEN?'None this year':'Niciuna anul acesta'))+'</div></button>'+
    (st.rep.n?_atpRepKpi(isEN,K.rep(isEN),st.rep):'')+
  '</div>';
  if(_acCovOpen){
    const un=sections.filter(s=>!tSec.has(s.id)),unC=K.cols().filter(c=>!tCol.has(c.id)),T=K.covNone(isEN);
    const grpL={spital:isEN?'Hospital':'Spital',spzi:isEN?'Day Hospital':'Spitalizare de Zi',ambul:isEN?'Outpatient':'Ambulatoriu'};
    h+='<div class="pn ac-cov"><div class="pb"><h4>'+T[0]+' ('+un.length+')</h4>';
    if(!un.length)h+='<p>'+T[1]+'</p>';
    ['spital','spzi','ambul'].forEach(function(g){var l=un.filter(function(s){return secGroupOf(s)===g});if(!l.length)return;
      h+='<div class="ac-cov-g"><span class="ac-row-lbl">'+grpL[g]+'</span>'+l.map(function(s){return '<span class="ac-cov-s">'+esc(sn(s))+'</span>'}).join('')+'</div>'});
    if(unC.length)h+='<h4>'+T[2]+' ('+unC.length+')</h4><div class="ac-cov-g">'+unC.map(function(c){return '<span class="ac-cov-s">'+esc(sn(c))+'</span>'}).join('')+'</div>';
    h+='</div></div>';
  }
  // ── 2. perioada si filtrele ──
  h+='<div class="ac-filters ac-f-row">'+_acPeriodFg(isEN)+_atpFilterFieldsHTML(isEN,type)+'</div>';   // 0.38 (P6): perioada si structurile paginii (D3)
  const chips=[];
  if(f.sec)chips.push(['sec',(isEN?'Ward: ':'Sectie: ')+rSec(f.sec)]);
  if(f.surface){const c=cols.find(x=>x.id===f.surface);chips.push(['surface',K.colChip(isEN)+(c?sn(c):_orphanLabel())])}
  if(f.result)chips.push(['result',(isEN?'Result: ':'Rezultat: ')+(f.result==='conform'?(isEN?'compliant':'conforme'):(isEN?'non-compliant':'neconforme'))]);
  if(f.rec)chips.push(['rec',isEN?'Recurring NC':'NC Recurente']);
  if(f.reg)chips.push(['reg',(isEN?'Reg. No.: ':'Nr. inreg.: ')+f.reg]);
  if(f.dateFrom)chips.push(['dateFrom',(isEN?'From ':'De la ')+fmtDate(f.dateFrom)]);
  if(f.dateTo)chips.push(['dateTo',(isEN?'To ':'Pana la ')+fmtDate(f.dateTo)]);
  h+=_acChipsRow(chips,'_atpClr',K.none(isEN),K.tools(isEN)+'<button class="btn bp" onclick="'+K.add+'">+ '+(isEN?'Add test':'Adauga test')+'</button>',isEN);
  // ── 3. graficul: ATP — conforme / neconforme la prima citire; proteine — cele trei stari citite pe kit (nu verdictul: „atentie”
  //    ramane vizibila oricum e setarea) ──
  const mx={};cols.forEach(c=>{mx[c.id]={};sections.forEach(x=>{mx[c.id][x.id]={total:0,nc:0}})});
  data.forEach(r=>{const c=mx[_atpKey(r)]&&mx[_atpKey(r)][r.section];if(c){c.total++;if(atpVerdict(r)==='neconform')c.nc++}});
  if(cols.length){
    h+='<div class="acs-mb14"><div class="ac-collapse-hdr ac-chart-hdr acs-cdef"><span class="acs-b7">'+(prot?(isEN?'Protein residue tests by sample type (initial reading)':'Teste de proteine pe tip de proba (citirea inițială)'):(isEN?'ATP tests by surface (initial reading)':'Teste ATP pe suprafete (citirea inițială)'))+'</span></div>'+
      '<div class="ac-collapse-body open"><div class="acs-chartpb">'+
      '<div class="ac-type-chart-box acs-chart220"><canvas id="ac-atp-chart"></canvas></div></div></div></div>';
    const labels=cols.map(c=>sn(c)),of=function(c,fn){return data.filter(r=>_atpKey(r)===c.id&&fn(r)).length};
    const sets=prot?[[isEN?'No detectable protein':'Curat',cols.map(c=>of(c,r=>r.protein_result==='clean')),'ok'],[isEN?'Trace (borderline)':'Atenție',cols.map(c=>of(c,r=>r.protein_result==='caution')),'warn'],[isEN?'Protein detected':'Proteine prezente',cols.map(c=>of(c,r=>r.protein_result==='fail')),'alarm']]:
      [[isEN?'Compliant':'Conforme',cols.map(c=>of(c,r=>atpVerdict(r)==='conform')),'ok'],[isEN?'Non-compliant':'Neconforme',cols.map(c=>of(c,r=>atpVerdict(r)==='neconform')),'alarm']];
    setTimeout(function(){_atpRenderChart(labels,sets,isEN)},50);
  }
  // ── 4. matricea sectie × coloana ──
  if(sections.length&&cols.length)h+=_acMatrixBlock({isEN:isEN,title:K.mxTitle(isEN),cols:cols,sections:sections,matrix:mx,
    filt:_atpMxFilt,filtVar:'_atpMxFilt',cell:function(c,x){const m=mx[c.id][x.id];return _acCellClass(m.total,m.nc,true,isEN)},click:'_atpCellFilter',sel:[f.sec,f.surface],na:false});
  // ── 5. tabelul ──
  const rows=_atpSkFilter(data,year),pages=Math.max(1,Math.ceil(rows.length/AC_PAGE_SIZE));
  if(_autoPage>=pages)_autoPage=pages-1;
  const unit=isEN?'tests':'teste',det=function(r){return '<td class="ac-det acs-xs">'+esc(r.location||r.notes||'—')+(r.location&&r.notes?'<br><span class="acs-mut">'+esc(r.notes)+'</span>':'')+'</td>'};
  h+='<div id="ac-tbl">'+_acPagHTML(rows.length,pages,isEN,null,null,unit,unit)+'<div class="acs-scroll">';
  if(!rows.length){
    var _aes='<div class="es"><p>'+(year.length?(isEN?'No test matches the filters.':'Niciun test nu corespunde filtrelor.'):K.empty(isEN)+' '+A.year+'.')+'</p></div>';
    h+=year.length?_aes:esAct(_aes,{label:(isEN?'Add test':'Adauga test'),onclick:K.add},'autocontrol');
  }else{
    const act=function(r){return '<td class="act"><button onclick="editAtp('+_jsArg(r.id)+')" title="'+T('btn_edit')+'">&#9998;</button><button onclick="delRec(\'atp\','+_jsArg(r.id)+')" title="'+T('btn_delete')+'">'+ico('trash-2','solo')+'</button></td>'};
    if(prot)h+='<table class="dt"><thead><tr><th>#</th><th>'+(isEN?'Date':'Data')+'</th><th>'+(isEN?'Reg. No.':'Nr. Inreg.')+'</th><th>Kit</th><th>'+(isEN?'Ward':'Secția')+'</th><th>'+(isEN?'Sample type':'Tip probă')+'</th><th class="ac-det">'+(isEN?'Details':'Detalii')+'</th>'+
      '<th>'+(isEN?'Reading':'Citire')+'</th><th>'+(isEN?'Result':'Rezultat')+'</th><th>'+(isEN?'Retest':'Retest')+'</th><th>'+(isEN?'Actions':'Acțiuni')+'</th></tr></thead><tbody>';
    else h+='<table class="dt"><thead><tr><th>#</th><th>'+(isEN?'Date':'Data')+'</th><th>'+(isEN?'Reg. No.':'Nr. Inreg.')+'</th><th>'+(isEN?'Ward':'Secția')+'</th><th>'+(isEN?'Surface':'Suprafață')+'</th><th class="ac-det">'+(isEN?'Details':'Detalii')+'</th>'+
      '<th>RLU</th><th>'+(isEN?'Result':'Rezultat')+'</th><th>'+(isEN?'Repeat':'Repetiție')+'</th><th>'+(isEN?'After repeat':'După rep.')+'</th><th>'+(isEN?'Actions':'Acțiuni')+'</th></tr></thead><tbody>';
    rows.slice(_autoPage*AC_PAGE_SIZE,(_autoPage+1)*AC_PAGE_SIZE).forEach((r,i)=>{
      const n=_autoPage*AC_PAGE_SIZE+i+1;
      // proteine: coloana „Kit” = lotul si citirea kitului (campul editiei EU, 0.37 D), cate un rand fiecare; in fila proteinelor cuvantul
      // „Protein residue” de pe fiecare rand (coloana „Test” din vederea comuna) nu spune nimic, deci lipseste
      if(prot)h+='<tr><td>'+n+'</td><td>'+fmtDate(r.date)+'</td><td class="acs-xs">'+esc(r.reg_number||'—')+'</td>'+
        '<td class="acs-xsnw">'+(r.kit_lot?(isEN?'lot ':'lot ')+esc(r.kit_lot):'—')+(r.kit_reading?'<div class="acs-mut">'+(isEN?'reading ':'citire ')+esc(r.kit_reading)+'</div>':'')+'</td>'+
        '<td>'+rSec(r.section)+'</td><td>'+esc(atpSampleName(r))+'</td>'+det(r)+
        '<td>'+_atpProtChip(r.protein_result)+'</td><td>'+_atpBadge(r)+'</td>'+
        // retestul: starea kitului si verdictul ei in aceeasi celula (doua coloane ar lati tabelul peste pagina la 1366 px)
        '<td>'+(r.protein_repeat?_atpProtChip(r.protein_repeat)+' '+_atpBadge(r,true):'—')+'</td>'+act(r)+'</tr>';
      else h+='<tr><td>'+n+'</td><td>'+fmtDate(r.date)+'</td><td class="acs-xs">'+esc(r.reg_number||'—')+'</td><td>'+rSec(r.section)+'</td>'+
        '<td>'+esc(atpSampleName(r))+' <span class="acs-sub">(≤'+atpThreshold(r.surface_type)+')</span></td>'+det(r)+
        '<td><strong>'+esc(r.rlu_value)+'</strong></td><td>'+_atpBadge(r)+'</td><td>'+(r.rlu_repeat!=null&&r.rlu_repeat!==''?'<strong>'+esc(r.rlu_repeat)+'</strong>':'—')+'</td><td>'+(atpHasRepeat(r)?_atpBadge(r,true):'—')+'</td>'+act(r)+'</tr>';
    });
    h+='</tbody></table>';
  }
  h+='</div>'+_acPagHTML(rows.length,pages,isEN,null,null,unit,unit)+'</div>';
  // proteine: cele trei stari ale kitului si ce inseamna „atentie” in spitalul acesta (setarea, atpCautionNc)
  if(prot)h+='<div class="ac-legend acs-mt12">'+
    '<span><span class="ac-legend-dot" style="background:var('+ATP_PROT_ROLE.clean+')"></span>'+(isEN?'No detectable protein (compliant)':'Curat (conform)')+'</span>'+
    '<span><span class="ac-legend-dot" style="background:var('+ATP_PROT_ROLE.caution+')"></span>'+(_atpCautNc()?(isEN?'Trace (borderline) — non-compliant, re-clean and retest':'Atenție — neconform, se recurăță și se retestează'):(isEN?'Trace (borderline) — compliant with a warning, re-clean and retest':'Atenție — conform cu avertisment, se recurăță și se retestează'))+'</span>'+
    '<span><span class="ac-legend-dot" style="background:var('+ATP_PROT_ROLE.fail+')"></span>'+(isEN?'Protein detected (non-compliant)':'Proteine prezente (neconform)')+'</span>'+
  '</div>';
  return h;
}
function _atpRenderChart(labels,sets,isEN){
  const canvas=document.getElementById('ac-atp-chart');if(!canvas)return;
  if(window._acAtpChart){try{window._acAtpChart.destroy()}catch(e){}window._acAtpChart=null}
  const box=canvas.parentNode;
  if(!chartOrEmpty(canvas,chartHasData([].concat.apply([],sets.map(s=>s[1]))))){box.style.height='auto';return}
  box.style.height=Math.max(220,labels.length*24+80)+'px';
  window._acAtpChart=new Chart(canvas,{type:'bar',data:{labels,datasets:sets.map(s=>({label:s[0],data:s[1],backgroundColor:palA(pal(s[2]),.45)}))},
    options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,scales:{x:{stacked:true,title:palAxis(isEN?'Tests':'Teste'),ticks:{precision:0},grid:{display:false}},y:{stacked:true,grid:{display:false},ticks:{autoSkip:false}}}}});
}

async function editAtp(id,typ){
  const isEN=CFG.lang==='en';
  const blank={year:A.year,date:todayISO(),test_type:typ==='protein'?'protein':'atp',   // 0.38 (P3) - din fila proteinelor (editia EU) testul nou e de proteine
    reg_number:'',rlu_value:'',rlu_repeat:'',protein_result:'',protein_repeat:'',kit_lot:'',kit_reading:'',surface_type:'',probe_type:'',section:'',location:'',notes:''};
  let r=id?(await ga('atp')).find(x=>x.id===id):blank;
  if(id&&r)_editRemember('atp',r);   // v13.98
  if(!r)r=blank;
  const type=atpTestType(r);
  const surfaces=getAtpSurfaces();
  // v13.62 - optiune goala + validare la salvare (vezi istoricul: o suprafata aleasa tacit dadea alt prag).
  // v14.18 - suprafetele (cu prag RLU) sunt doar ale ATP-ului; proteinele aleg tipul probei (lista microbiologica, fara
  // apa / aer / teste biologice). Un tip deja salvat pe test ramane in lista la editare, chiar daca intre timp a iesit din ea.
  const surfOpts='<option value="">—</option>'+surfaces.map(s=>'<option value="'+esc(s.id)+'"'+(r.surface_type===s.id?' selected':'')+'>'+esc(s.name)+(isEN?' (threshold ≤':' (prag ≤')+s.threshold+' RLU)</option>').join('');
  const ptList=atpProtProbeTypes().slice();
  if(r.probe_type&&!ptList.some(p=>p.id===r.probe_type))ptList.push({id:r.probe_type,name:rProbe(r.probe_type)});
  const ptOpts='<option value="">—</option>'+ptList.map(p=>'<option value="'+esc(p.id)+'"'+(r.probe_type===p.id?' selected':'')+'>'+esc(p.name)+'</option>').join('');
  const pOpts=function(cur,withEmpty){return (withEmpty?'<option value="">—</option>':'')+ATP_PROTEIN_CODES.map(c=>'<option value="'+c+'"'+(cur===c?' selected':'')+'>'+esc(atpProteinLabel(c,isEN))+'</option>').join('')};
  const opt=' <span class="atpd-ctxtL-fs11">('+(isEN?'optional':'opțional')+')</span>';
  openM(id?(isEN?'Edit test':'Editare test'):(isEN?'New test':'Test nou'),
    '<div class="fr"><div class="fg"><label>'+(isEN?'Test type':'Tipul testului')+'</label><select id="f-atp-type" onchange="_atpTypeToggle()">'+
      '<option value="atp"'+(type==='atp'?' selected':'')+'>ATP ('+(isEN?'bioluminescence, RLU':'bioluminescență, RLU')+')</option>'+
      '<option value="protein"'+(type==='protein'?' selected':'')+'>'+(isEN?'Protein residue test (colorimetric)':'Test rapid de proteine (culoare)')+'</option></select></div>'+
    '<div class="fg"><label>'+(isEN?'Date':'Data')+'</label><input type="date" id="f-atp-date" value="'+(r.date||'')+'"></div></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Ward':'Secția')+'</label><select id="f-atp-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div>'+
    '<div class="fg" id="f-atp-surf-box"'+(type==='atp'?'':' style="display:none"')+'><label>'+(isEN?'Surface type':'Tip suprafață')+'</label><select id="f-atp-surf" onchange="updateAtpResult()">'+surfOpts+'</select></div>'+
    '<div class="fg" id="f-atp-ptype-box"'+(type==='protein'?'':' style="display:none"')+'><label>'+(isEN?'Sample type':'Tip probă')+'</label><select id="f-atp-ptype">'+ptOpts+'</select></div></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Registration No.':'Nr. inregistrare')+'</label><input id="f-atp-reg" value="'+esc(r.reg_number||'')+'" placeholder="'+(isEN?'e.g. 1234/2026':'ex: 1234/2026')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Location detail':'Locatie detaliu')+'</label><input id="f-atp-loc" value="'+esc(r.location||'')+'" placeholder="'+(isEN?'e.g. Room 3, bed 2':'ex. Salon 3, pat 2')+'"></div></div>'+
    // ATP: citirile RLU
    '<div id="f-atp-rlu-box" class="fr"'+(type==='atp'?'':' style="display:none"')+'><div class="fg"><label>RLU '+(isEN?'(initial reading)':'(citire inițială)')+' *</label><input type="number" id="f-atp-rlu" value="'+((r.rlu_value===0||r.rlu_value)?esc(r.rlu_value):'')+'" min="0" step="1" oninput="updateAtpResult()"></div>'+
    '<div class="fg"><label>RLU '+(isEN?'(repeat reading)':'(repetiție)')+opt+'</label><input type="number" id="f-atp-rlu2" value="'+(r.rlu_repeat!=null&&r.rlu_repeat!==''?esc(r.rlu_repeat):'')+'" min="0" step="1" oninput="updateAtpResult()"></div></div>'+
    // Proteine: culoarea, retestul si lotul
    '<div id="f-atp-prot-box"'+(type==='protein'?'':' style="display:none"')+'><div class="fr"><div class="fg"><label>'+(isEN?'Result (reading)':'Rezultat (culoare)')+' *</label><select id="f-atp-pres" onchange="updateAtpResult()">'+pOpts(r.protein_result,true)+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Retest after re-cleaning':'Retest după recurățare')+opt+'</label><select id="f-atp-prep" onchange="updateAtpResult()">'+pOpts(r.protein_repeat,true)+'</select></div></div>'+
    ('<div class="fr"><div class="fg"><label>'+(isEN?'Kit lot':'Lot kit')+opt+'</label><input id="f-atp-lot" value="'+esc(r.kit_lot||'')+'"></div>'+
      '<div class="fg"><label>'+(isEN?'Kit reading':'Citirea kitului')+opt+'</label><input id="f-atp-kitr" maxlength="20" value="'+esc(r.kit_reading||'')+'" placeholder="'+(isEN?'e.g. XX':'ex. XX')+'"></div></div></div>')+
    '<div id="f-atp-result-preview" class="atpd-m8_0"></div>'+
    '<div class="fg"><label>'+(isEN?'Notes':'Observații')+'</label><textarea id="f-atp-notes" rows="2">'+esc(r.notes||'')+'</textarea></div>',
    // 0.37: „Salveaza + Noua” conturat, ca la probele microbiologice (un singur buton plin; stilul butonului fara culori, regula 0.33 D9)
    '<button class="btn bo" onclick="safeCloseM()">'+(isEN?'Cancel':'Anulează')+'</button>'+(!id?'<button class="btn bo" onclick="saveAtpAndNew()">'+(isEN?'Save + New':'Salvează + Nouă')+'</button>':'')+'<button class="btn bp" onclick="saveAtp('+_jsArg(id||null)+')">'+(isEN?'Save':'Salvează')+'</button>');
  setTimeout(()=>{updateAtpResult();addDatePreview('f-atp-date');attachDirtyTracking()},50);
}
// v14.15 - schimbarea tipului arata/ascunde campurile, fara render() global (formularul ramane cum l-a completat userul)
function _atpTypeToggle(){
  var t=(document.getElementById('f-atp-type')||{}).value||'atp';
  var rb=document.getElementById('f-atp-rlu-box'),pb=document.getElementById('f-atp-prot-box');
  if(rb)rb.style.display=t==='atp'?'':'none';
  if(pb)pb.style.display=t==='protein'?'':'none';
  // v14.18 - ATP: tipul suprafetei (prag RLU); proteine: tipul probei
  var sb=document.getElementById('f-atp-surf-box'),qb=document.getElementById('f-atp-ptype-box');
  if(sb)sb.style.display=t==='atp'?'':'none';
  if(qb)qb.style.display=t==='protein'?'':'none';
  updateAtpResult();
}
// Caseta rezultatului din dialog: culorile din paleta (0.32), ca pana acum la ATP; atentie = warn
function _atpPreviewBox(ok,caution,title,detail,first){
  var st=caution?'var(--c-warn-bg);border:1px solid var(--c-warn)':(ok?'var(--c-ok-bg);border:1px solid var(--c-ok)':'var(--c-alarm-bg);border:1px solid var(--c-alarm)');
  var col=caution?'var(--c-warn-ink)':(ok?'var(--c-ok)':'var(--c-alarm)');
  return '<div style="display:flex;gap:12px;align-items:center;padding:8px 12px;border-radius:8px;'+(first?'':'margin-top:4px;')+'background:'+st+'"><strong style="color:'+col+'">'+title+'</strong><span class="atpd-fs11-ctxtL">'+detail+'</span></div>';
}
function updateAtpResult(){
  var isEN=CFG.lang==='en';
  const el=document.getElementById('f-atp-result-preview');if(!el)return;
  const type=(document.getElementById('f-atp-type')||{}).value||'atp';
  const surf=document.getElementById('f-atp-surf')?.value||'';
  let html='';
  if(type==='protein'){
    // acelasi verdict ca la salvare si in rapoarte: atpVerdict pe o inregistrare de proba
    const p1=document.getElementById('f-atp-pres')?.value||'',p2=document.getElementById('f-atp-prep')?.value||'';
    const rec={test_type:'protein',protein_result:p1,protein_repeat:p2};
    const L=function(v,c){return isEN?(v==='conform'?(c?'COMPLIANT (trace, with a warning)':'COMPLIANT'):(c?'NON-COMPLIANT (trace)':'NON-COMPLIANT')):(v==='conform'?(c?'CONFORM (atenție, cu avertisment)':'CONFORM'):(c?'NECONFORM (atenție)':'NECONFORM'))};
    if(p1){const v=atpVerdict(rec),c=atpIsCaution(rec);html=_atpPreviewBox(v==='conform',c,(isEN?'Initial result: ':'Rezultat inițial: ')+L(v,c),esc(atpProteinLabel(p1,isEN))+(c?(isEN?' — re-clean and retest':' — se recurăță și se retestează'):''),true)}
    if(p2){const v=atpVerdict(rec,true),c=atpIsCaution(rec,true);html+=_atpPreviewBox(v==='conform',c,(isEN?'Retest: ':'Retest: ')+L(v,c),esc(atpProteinLabel(p2,isEN)),!html)}
    if(!html)html='<span class="atpd-fs11-ctxtL">'+((isEN?'Choose the reading on the swab. ':'Alege citirea de pe tampon. ')+esc(atpProtScaleText(isEN)))+'</span>';   // 0.42 (K1): scara kitului e text scris de spital
    el.innerHTML=html;return;
  }
  const rlu=+(document.getElementById('f-atp-rlu')?.value||'');
  const rlu2=document.getElementById('f-atp-rlu2')?.value||'';
  const thr=atpThreshold(surf);
  if(rlu>=0&&!isNaN(rlu)&&String((document.getElementById('f-atp-rlu')||{}).value||'').trim()!==''){   // v13.96 - RLU 0 e o citire valida
    const res=atpResult(rlu,surf);
    html=_atpPreviewBox(res==='conform',false,(isEN?'Initial result: ':'Rezultat initial: ')+(isEN?(res==='conform'?'COMPLIANT':'NON-COMPLIANT'):(res==='conform'?'CONFORM':'NECONFORM')),
      rlu+' RLU '+(res==='conform'?'≤':'>')+' '+thr+(isEN?' (threshold)':' (prag)'),true);
  }
  if(rlu2!==''){
    const r2=+rlu2;const res2=atpResult(r2,surf);
    html+=_atpPreviewBox(res2==='conform',false,(isEN?'Repeat: ':'Repetitie: ')+(isEN?(res2==='conform'?'COMPLIANT':'NON-COMPLIANT'):(res2==='conform'?'CONFORM':'NECONFORM')),
      r2+' RLU '+(res2==='conform'?'≤':'>')+' '+thr+(isEN?' (threshold)':' (prag)'));
  }
  if(!html)html=(isEN?'<span class="atpd-fs11-ctxtL">Enter the RLU value to see the result automatically (threshold: ≤':'<span class="atpd-fs11-ctxtL">Introdu valoarea RLU pentru a vedea rezultatul automat (prag: ≤')+thr+' RLU)</span>';
  el.innerHTML=html;
}
function _atpLog(id,rec){
  var p=rec.test_type==='protein';
  logActivity(CFG.lang==='en'?(id?'Edited':'Added')+(p?' protein residue test — ':' ATP sample — ')+rSec(rec.section):(id?'Editat':'Adaugat')+' '+(p?'test proteine':'proba ATP')+' — '+rSec(rec.section));
}
async function saveAtp(id){
  const rec=await _collectAtpRec(id);if(!rec)return;
  if(id&&!(await _editCheckConflict('atp',id)))return;
  await pt('atp',rec);_atpLog(id,rec);toastSaved();closeM();render();
}
// v14.17 - ca la probele microbiologice: se salveaza testul si se deschide imediat unul nou cu campurile comune unei serii
// (tipul testului, data, sectia, suprafata, nr. de inregistrare, lotul kitului); se golesc citirea / culoarea si retestul.
async function saveAtpAndNew(){
  const rec=await _collectAtpRec(null);if(!rec)return;
  await pt('atp',rec);_atpLog(null,rec);toastSaved();
  const keep={type:rec.test_type,date:rec.date,sec:rec.section,surf:rec.surface_type||'',ptype:rec.probe_type||'',reg:rec.reg_number||'',lot:rec.kit_lot||''};
  closeM();render();
  setTimeout(()=>{editAtp(null);setTimeout(()=>{const s=(i,val)=>{const el=document.getElementById(i);if(el)el.value=val};
    s('f-atp-type',keep.type);_atpTypeToggle();s('f-atp-date',keep.date);s('f-atp-sec',keep.sec);s('f-atp-surf',keep.surf);s('f-atp-ptype',keep.ptype);s('f-atp-reg',keep.reg);s('f-atp-lot',keep.lot);updateAtpResult()},100)},100);
}
// Citeste dialogul INAINTE de primul await (regula v0.4), apoi pastreaza campurile interne ale inregistrarii existente.
async function _collectAtpRec(id){
  const v=s=>document.getElementById(s)?document.getElementById(s).value:'';
  const type=v('f-atp-type')==='protein'?'protein':'atp';
  const sec=v('f-atp-sec');if(needSection(sec))return null;
  // v14.18 - ATP: suprafata (pragul RLU); proteine: tipul probei din lista microbiologica. Se scrie DOAR campul tipului.
  const rec={year:yearOfDate(v('f-atp-date'),A.year),date:v('f-atp-date'),test_type:type,section:sec,reg_number:v('f-atp-reg').trim(),location:v('f-atp-loc').trim(),notes:v('f-atp-notes').trim()};
  if(type==='atp'){const surf=v('f-atp-surf');if(!surf){alert(_M('Selecteaza tipul de suprafata — el stabileste pragul RLU.'));return null}rec.surface_type=surf}
  else{const ptype=v('f-atp-ptype');if(!ptype){alert(_M('Selecteaza tipul probei testate.'));return null}rec.probe_type=ptype}
  if(type==='atp'){
    // v13.62 - garda veche `if(!rlu&&rlu!==0)` nu se declansa niciodata: pe camp gol +'' === 0, deci proba se salva cu
    // RLU 0 si iesea CONFORMA. O proba la care userul a uitat sa treaca citirea nu se distingea de una curata.
    const rluRaw=v('f-atp-rlu').trim();
    if(rluRaw===''){alert(_M('Introdu valoarea RLU.'));return null}
    const rlu=+rluRaw;
    if(!isFinite(rlu)||rlu<0){alert(_M('Valoarea RLU trebuie sa fie un numar pozitiv.'));return null}
    const rlu2=v('f-atp-rlu2');
    rec.rlu_value=rlu;rec.rlu_repeat=rlu2!==''?+rlu2:null;
  }else{
    // v14.15 - la proteine NU se scriu rlu_value / rlu_repeat: un test fara culoare nu se salveaza (ar intra „neconform” in
    // rapoarte fara sa fi fost citit), iar retestul si lotul sunt optionale (D2, D4).
    const p1=v('f-atp-pres');if(ATP_PROTEIN_CODES.indexOf(p1)<0){alert(_M('Alege rezultatul testului de proteine (culoarea citita).'));return null}
    const p2=v('f-atp-prep');
    rec.protein_result=p1;rec.protein_repeat=ATP_PROTEIN_CODES.indexOf(p2)>=0?p2:null;rec.kit_lot=v('f-atp-lot').trim();
    // 0.37 (D) - citirea kitului (treapta producatorului, ex. Medi-Check ✓ / ! / XX), doar in editia EU; fara camp in pagina (editia RO) nu se scrie
    if(document.getElementById('f-atp-kitr'))rec.kit_reading=v('f-atp-kitr').trim();
  }
  if(id){
    rec.id=id;
    // salvarea reconstruieste inregistrarea: campurile interne (_...) ale celei existente se pastreaza
    const old=(await ga('atp')).find(x=>x.id===id);
    if(old)Object.keys(old).forEach(function(k){if(k.charAt(0)==='_'&&!(k in rec))rec[k]=old[k]});
    // citirea kitului nu are camp in editia RO: o valoare deja salvata (din editia EU, prin sincronizare) ramane
    if(old&&old.kit_reading&&!('kit_reading' in rec)&&rec.test_type==='protein')rec.kit_reading=old.kit_reading;
  }
  return rec;
}

function editAtpSurfaces(){
  const isEN=CFG.lang==='en';
  const surfaces=getAtpSurfaces();
  // v13.62 - id-ul suprafetei calatoreste pe rand (data-sid). Inainte identitatea se refacea
  // din nume la salvare, deci o simpla redenumire genera un id nou si orfaniza toate probele
  // istorice: pragul lor cadea inapoi pe 150, iar o proba de 90 RLU neconforma la pragul 60
  // devenea retroactiv conforma, in tabel, in KPI si in raport.
  let rows=surfaces.map((s,i)=>
    '<tr data-sid="'+esc(s.id)+'"><td><input value="'+esc(s.name)+'" id="ats-n-'+i+'" class="atpd-w100p"></td>'+
    '<td><input type="number" value="'+s.threshold+'" id="ats-t-'+i+'" class="atpd-w80" min="0"></td>'+
    '<td><button onclick="this.closest(\'tr\').remove()" title="'+T('btn_delete')+'" class="atpd-calarm-bgnone-bdnone-curpointer-fs1">'+ico('trash-2','solo')+'</button></td></tr>'
  ).join('');
  openM(isEN?'Configure ATP Surfaces':'Configurare Suprafete ATP',
    '<p class="atpd-fs12-ctxtL-mb10">'+(isEN?'Set RLU threshold per surface type. RLU ≤ threshold = Conform, RLU > threshold = Non-conform.':'Seteaza pragul RLU per tip suprafata. RLU \u2264 prag = Conform, RLU > prag = Neconform.')+'</p>'+
    '<table class="dt" id="ats-tbl"><thead><tr><th>'+(isEN?'Surface name':'Nume suprafata')+'</th><th>'+(isEN?'RLU Threshold (≤)':'Prag RLU (Conform \u2264)')+'</th><th></th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<button class="btn bo bsm atpd-mt8" onclick="addAtpSurfaceRow()">+ '+(isEN?'Add surface':'Adauga tip suprafata ATP')+'</button>',
    '<button class="btn bo" onclick="closeM()">'+(isEN?'Cancel':'Anuleaza')+'</button><button class="btn bp" onclick="saveAtpSurfaces()">'+(isEN?'Save':'Salveaza')+'</button>');
}
function addAtpSurfaceRow(){
  const tbody=document.querySelector('#ats-tbl tbody');if(!tbody)return;
  const i=tbody.rows.length;
  const tr=document.createElement('tr');
  tr.innerHTML='<td><input value="" id="ats-n-'+i+'" class="atpd-w100p"></td>'+
    '<td><input type="number" value="150" id="ats-t-'+i+'" class="atpd-w80" min="0"></td>'+
    '<td><button onclick="this.closest(\'tr\').remove()" title="'+T('btn_delete')+'" class="atpd-calarm-bgnone-bdnone-curpointer-fs1">'+ico('trash-2','solo')+'</button></td>';
  tbody.appendChild(tr);
}
async function saveAtpSurfaces(){
  const tbody=document.querySelector('#ats-tbl tbody');if(!tbody)return;
  const before=getAtpSurfaces();
  const surfaces=[];
  for(let i=0;i<tbody.rows.length;i++){
    const tr=tbody.rows[i];
    const inputs=tr.querySelectorAll('input');if(inputs.length<2)continue;
    const name=inputs[0].value.trim();if(!name)continue;
    const sid=tr.getAttribute('data-sid');
    const existing=sid?before.find(s=>s.id===sid):before.find(s=>s.name===name);
    surfaces.push({id:existing?existing.id:genId('atp'),name:name,threshold:+inputs[1].value||150});
  }
  // Randurile sterse cu cosul de gunoi ocoleau cfgDelete, deci se pierdeau fara sa se spuna
  // cate probe raman fara prag. Numaram referintele reale inainte, ca peste tot in Configurare.
  const kept={};surfaces.forEach(s=>kept[s.id]=true);
  const removed=before.filter(s=>!kept[s.id]);
  if(removed.length){
    const atpRecs=await ga('atp');
    const withRefs=removed.map(s=>({s:s,n:atpRecs.filter(r=>r.surface_type===s.id).length})).filter(x=>x.n>0);
    const msg=removed.map(s=>{const f=withRefs.find(x=>x.s.id===s.id);return '• '+s.name+(f?' — '+f.n+(CFG.lang==='en'?' samples recorded':' probe inregistrate'):'')}).join('\n');
    if(!confirm((CFG.lang==='en'?'These surface types will be removed:\n':'Se sterg urmatoarele tipuri de suprafata:\n')+msg+
      (withRefs.length?(CFG.lang==='en'?'\n\nExisting samples keep their data but will show a code instead of the name, and fall back to the default threshold.':'\n\nProbele existente isi pastreaza datele, dar vor afisa un cod in loc de denumire si vor reveni la pragul implicit.'):'')+
      (CFG.lang==='en'?'\n\nContinue?':'\n\nContinua?')))return;
  }
  CFG.atp_surface_types=surfaces;await saveCfg();closeM();render();
}

