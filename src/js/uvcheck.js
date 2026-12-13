// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — UV Check
// ═════════════════════════════════════════════════════════════

// UV CHECK MODULE
// ═══════════════════════════════════════════════════════════════
// v13.34 - state filtre UV (sec, surface, result, dateFrom, dateTo)
var _uvFilters={sec:'',surface:'',result:'',dateFrom:'',dateTo:'',rec:false};   // 0.38 (P5) + rec (NC recurente)
function _handleUvDateInput(input,field){
  var v=input.value||'';
  if(v){var p=v.split('-');if(p.length===3 && parseInt(p[0],10)<1000) return}
  if(_uvFilters[field]===v)return;
  _uvFilters[field]=v;render();
}
function _handleUvDateBlur(input,field){
  if(typeof _autoFixYear==='function')_autoFixYear(input);
  var v=input.value||'';
  if(_uvFilters[field]===v)return;
  _uvFilters[field]=v;render();
}
function _clearUvDateFilter(field){if(!_uvFilters[field])return;_uvFilters[field]='';render()}

async function editUv(id){
  const isEN=CFG.lang==='en';
  let r=id?(await ga('uvcheck')).find(x=>x.id===id):{year:A.year,date:todayISO(),section:'',surface:'',result:'pass',notes:''};
  if(id&&r)_editRemember('uvcheck',r);   // v13.98
  if(!r)r={year:A.year,date:todayISO(),section:'',surface:'',result:'pass',notes:''};
  const uvSurfaces=CFG.uv_surface_types||[];
  const uvSurfOpts=uvSurfaces.map(s=>'<option value="'+s.id+'"'+(r.surface===s.id||r.surface===s.name?' selected':'')+'>'+s.name+'</option>').join('');
  openM(id?(isEN?'Edit UV Check':'Editare Verificare UV'):(isEN?'New UV Check':'Verificare UV Nou\u0103'),
    '<div class="fr"><div class="fg"><label>'+(isEN?'Date':'Data')+'</label><input type="date" id="f-uv-date" value="'+(r.date||'')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Ward':'Sec\u021Bia')+'</label><select id="f-uv-sec"><option value="">\u2014</option>'+secOptsGrouped(r.section)+'</select></div></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Surface type':'Tip suprafa\u021B\u0103')+'</label><select id="f-uv-surf"><option value="">\u2014</option>'+uvSurfOpts+'</select></div>'+
    '<div class="fg"><label>'+(isEN?'Result':'Rezultat')+'</label><select id="f-uv-res"><option value="pass"'+(r.result==='pass'?' selected':'')+'>Pass (marker '+( isEN?'removed':'\u00EEndep\u0103rtat')+')</option><option value="fail"'+(r.result==='fail'?' selected':'')+'>Fail (marker '+(isEN?'visible':'vizibil')+')</option></select></div></div>'+
    '<div class="fg"><label>'+(isEN?'Notes':'Observa\u021Bii')+'</label><textarea id="f-uv-notes" rows="2">'+((r.notes||'').replace(/</g,'&lt;'))+'</textarea></div>',
    '<button class="btn bo" onclick="safeCloseM()">'+(isEN?'Cancel':'Anuleaz\u0103')+'</button><button class="btn bp" onclick="saveUv('+_jsArg(id||null)+')">'+(isEN?'Save':'Salveaz\u0103')+'</button>');
  setTimeout(()=>{addDatePreview('f-uv-date');attachDirtyTracking()},50);
}
async function saveUv(id){
  const v=s=>document.getElementById(s)?document.getElementById(s).value:'';
  const sec=v('f-uv-sec');if(needSection(sec))return;
  const rec={year:yearOfDate(v('f-uv-date'),A.year),date:v('f-uv-date'),section:sec,surface:v('f-uv-surf').trim(),result:v('f-uv-res'),notes:v('f-uv-notes').trim()};
  if(id)rec.id=id;if(id&&!(await _editCheckConflict('uvcheck',id)))return;
  // 0.38 (P5, A12) - inregistrarea se reconstruieste din formular, deci campurile interne ale celei vechi (cele care incep cu „_”, regula
  // „Salvarile care reconstruiesc obiectul”) se pastreaza; formularul nu le are. Valorile din formular raman cele noi.
  if(id){const old=(await ga('uvcheck')).find(x=>x.id===id);if(old)Object.keys(old).forEach(k=>{if(k.charAt(0)==='_'&&!(k in rec))rec[k]=old[k]})}
  await pt('uvcheck',rec);logActivity((id?'Editat':'Adaugat')+' verificare UV — '+rSec(rec.section));toastSaved();closeM();render();
}


// ═══ 0.38 (P5) — EDITIA EU: MODULUL UV PE SCHELET ═══
// Aceeasi asezare ca probele microbiologice si ATP (ordinea D4): cardurile-buton, perioada si filtrele cu etichetele lor, graficul pe suprafete,
// matricea sectie × suprafata, tabelul paginat sus si jos (A3, _acPagHTML). Verdictul: pass = conform, fail = neconform (ca la 0.37); cardurile
// pe perioada aleasa (_autoQ, aceeasi ca la celelalte module); „Anul complet” = cifrele 0.37. (0.41 P3: lista UV a fostei editii RO a iesit.)
var _uvMxFilt='all';
// coloana unei verificari = suprafata. Inregistrarile vechi tin NUMELE suprafetei (regula CPIAAM 14.21, _cfgItemName): un nume care se
// potriveste cu o suprafata configurata intra in coloana ei; altfel valoarea ramane coloana proprie (afisata prin _cfgItemName)
function _uvKey(r){
  var v=String(r.surface||'');if(!v)return '';var l=CFG.uv_surface_types||[];
  if(l.some(function(x){return x&&x.id===v}))return v;
  var s=l.find(function(x){return x&&String(x.name||'').toLowerCase()===v.toLowerCase()});return s?s.id:v;
}
function _uvNc(r){return r.result!=='pass'}
function _uvQ(r){var m=+(String(r.date||'').slice(5,7));return m?Math.ceil(m/3):0}
function _uvInPeriod(r){return _autoQ==='all'||_autoQ==='year'||_uvQ(r)===+_autoQ}
function _uvRecKeys(year){return _acRecurKeys(year,r=>_uvKey(r)+'|||'+r.section,_uvNc,_uvQ)}
function _uvFiltAny(){var f=_uvFilters;return !!(f.sec||f.surface||f.result||f.dateFrom||f.dateTo||f.rec)}
function _uvFiltClear(){_uvFilters={sec:'',surface:'',result:'',dateFrom:'',dateTo:'',rec:false}}
function _uvCard(a){
  if(a==='all'){_uvFiltClear();_acCovOpen=false}
  else if(a==='nc'){_uvFilters.rec=false;_uvFilters.result=_uvFilters.result==='fail'?'':'fail'}
  else if(a==='rec'){_uvFilters.result='';_uvFilters.rec=!_uvFilters.rec}
  else if(a==='cov'){_acCovOpen=!_acCovOpen}
  _autoPage=0;render();
}
function _uvClr(k){if(k==='all')_uvFiltClear();else _uvFilters[k]=k==='rec'?false:'';_autoPage=0;render()}
async function _uvCellFilter(col,sec){
  _uvFilters.sec=sec;_uvFilters.surface=col;_autoPage=0;
  await render();
  var t=document.getElementById('ac-tbl');if(t&&t.scrollIntoView)t.scrollIntoView({block:'start'});
}
function _uvSkFilter(data,year){
  var f=_uvFilters,l=data.slice();
  if(f.sec)l=l.filter(r=>r.section===f.sec);
  if(f.surface)l=l.filter(r=>_uvKey(r)===f.surface);
  if(f.result)l=l.filter(r=>f.result==='fail'?_uvNc(r):r.result==='pass');
  if(f.dateFrom)l=l.filter(r=>r.date&&r.date>=f.dateFrom);
  if(f.dateTo)l=l.filter(r=>r.date&&r.date<=f.dateTo);
  if(f.rec){var k=_uvRecKeys(year);l=l.filter(r=>_uvNc(r)&&k.has(_uvKey(r)+'|||'+r.section))}
  return l;
}
async function renderUvSkel(isEN){
  // 0.38 (P6): structurile paginii (D3) restrang sectiile si verificarile
  const sections=_acGrpSecs(CFG.sections||[]);
  const year=_acGrpRecs((await ga('uvcheck')).filter(r=>r.year===A.year).sort((a,b)=>(b.date||'').localeCompare(a.date||'')),sections);
  const data=year.filter(_uvInPeriod),f=_uvFilters,conf=CFG.uv_surface_types||[];
  // coloanele: suprafetele configurate, plus orice valoare din an care nu e una dintre ele (suprafata stearsa, nume vechi necunoscut)
  const cols=conf.slice();
  year.forEach(r=>{var k=_uvKey(r);if(k&&!cols.some(c=>c.id===k))cols.push({id:k,name:_cfgItemName(conf,k)})});
  const qLabels={'all':isEN?'Full Year':'Anul complet','1':isEN?'Q1':'T1','2':isEN?'Q2':'T2','3':isEN?'Q3':'T3','4':isEN?'Q4':'T4','year':isEN?'Full Year':'Anul complet'};
  const n=data.length,pass=data.filter(r=>r.result==='pass').length,fail=n-pass,pct=n?Math.round(pass/n*1000)/10:0;
  const press=function(on){return on?' aria-pressed="true"':' aria-pressed="false"'};
  const tSec=new Set(data.map(r=>r.section)),tCol=new Set(data.map(_uvKey));
  const nCol=conf.length,cCol=conf.filter(c=>tCol.has(c.id)).length;
  const secCov=sections.filter(s=>tSec.has(s.id)).length,secPct=sections.length?Math.round(secCov/sections.length*100):0;
  const colPct=nCol?Math.round(cCol/nCol*100):0,rec=_uvRecKeys(year).size;
  const bar=function(p){return '<div class="ac-kpi-bar"><div class="ac-kpi-fill" style="width:'+p+'%;background:'+(p>=80?'var(--c-ok)':p>=50?'var(--c-warn)':'var(--c-alarm)')+'"></div></div>'};
  let h='';
  // ── 1. carduri ──
  h+='<div class="kg">'+
    '<button type="button" class="kc'+kcState('n')+'" onclick="_uvCard(\'all\')"'+press(!_uvFiltAny()&&!_acCovOpen)+'>'+kcIco('hash')+'<div class="kl">'+(isEN?'UV checks':'Verificari UV')+' ('+(qLabels[_autoQ]||qLabels.all)+')</div><div class="kv">'+n+'</div><div class="kgo">'+(isEN?'Show all':'Arata tot')+'</div></button>'+
    '<button type="button" class="kc'+kcState(pct>=80?'ok':pct>=60?'av':'al',pct,n)+'" onclick="_uvCard(\'nc\')"'+press(f.result==='fail'&&!f.rec)+'>'+kcIco('circle-check')+'<div class="kl">'+(isEN?'Pass Rate':'Rata trecere')+'</div><div class="kv">'+pctOrDash(pct,n,pct+'%')+'</div>'+
      '<div class="ks">'+(n?pass+' Pass / '+fail+' Fail':(isEN?'no checks':'fara verificari'))+'</div><div class="kgo">'+(fail?(isEN?'Show the '+fail+' failed':'Arata cele '+fail+' esuate'):(isEN?'No failed check':'Nicio verificare esuata'))+'</div></button>'+
    '<button type="button" class="kc'+kcState('n')+'" onclick="_uvCard(\'cov\')"'+press(_acCovOpen)+'>'+kcIco('building')+'<div class="kl">'+(isEN?'Ward Coverage':'Acoperire Sectii')+'</div><div class="kv">'+secCov+'/'+sections.length+'</div>'+bar(secPct)+'<div class="kgo">'+(_acCovOpen?(isEN?'Hide untested wards':'Ascunde sectiile netestate'):(isEN?'Show untested wards':'Arata sectiile netestate'))+'</div></button>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('percent')+'<div class="kl">'+(isEN?'Surface coverage':'Acoperire suprafete')+'</div><div class="kv">'+cCol+'/'+nCol+'</div>'+bar(colPct)+'</div>'+
    '<button type="button" class="kc'+kcState('al',rec)+'" onclick="_uvCard(\'rec\')"'+press(!!f.rec)+'>'+kcIco('bell')+'<div class="kl">'+(isEN?'Recurring NC':'NC Recurente')+'</div><div class="kv">'+rec+'</div><div class="ks">'+(isEN?'same ward and surface, two quarters or more':'aceeasi sectie si aceeasi suprafata, doua trimestre sau mai multe')+'</div><div class="kgo">'+(rec?(isEN?'Show them':'Arata-le'):(isEN?'None this year':'Niciuna anul acesta'))+'</div></button>'+
  '</div>';
  if(_acCovOpen){
    const un=sections.filter(s=>!tSec.has(s.id)),unC=conf.filter(c=>!tCol.has(c.id));
    const grpL={spital:isEN?'Hospital':'Spital',spzi:isEN?'Day Hospital':'Spitalizare de Zi',ambul:isEN?'Outpatient':'Ambulatoriu'};
    h+='<div class="pn ac-cov"><div class="pb"><h4>'+(isEN?'Wards with no UV check in the period':'Sectii fara nicio verificare UV in perioada')+' ('+un.length+')</h4>';
    if(!un.length)h+='<p>'+(isEN?'Every ward has at least one UV check.':'Fiecare sectie are cel putin o verificare UV.')+'</p>';
    ['spital','spzi','ambul'].forEach(function(g){var l=un.filter(function(s){return secGroupOf(s)===g});if(!l.length)return;
      h+='<div class="ac-cov-g"><span class="ac-row-lbl">'+grpL[g]+'</span>'+l.map(function(s){return '<span class="ac-cov-s">'+esc(sn(s))+'</span>'}).join('')+'</div>'});
    if(unC.length)h+='<h4>'+(isEN?'Surfaces never checked in the period':'Suprafete neverificate in perioada')+' ('+unC.length+')</h4><div class="ac-cov-g">'+unC.map(function(c){return '<span class="ac-cov-s">'+esc(sn(c))+'</span>'}).join('')+'</div>';
    h+='</div></div>';
  }
  // ── 2. perioada si filtrele (aceleasi campuri ca in 14.19; datele cu garda anului, _handleUvDateInput) ──
  h+='<div class="ac-filters ac-f-row">'+_acPeriodFg(isEN)+_uvFilterFieldsHTML(isEN,cols)+'</div>';   // 0.38 (P6): perioada si structurile paginii (D3)
  const chips=[];
  if(f.sec)chips.push(['sec',(isEN?'Ward: ':'Sectie: ')+rSec(f.sec)]);
  if(f.surface){const c=cols.find(x=>x.id===f.surface);chips.push(['surface',(isEN?'Surface: ':'Suprafata: ')+(c?sn(c):_cfgItemName(conf,f.surface))])}
  if(f.result)chips.push(['result',(isEN?'Result: ':'Rezultat: ')+(f.result==='pass'?'Pass':'Fail')]);
  if(f.rec)chips.push(['rec',isEN?'Recurring NC':'NC Recurente']);
  if(f.dateFrom)chips.push(['dateFrom',(isEN?'From ':'De la ')+fmtDate(f.dateFrom)]);
  if(f.dateTo)chips.push(['dateTo',(isEN?'To ':'Pana la ')+fmtDate(f.dateTo)]);
  h+=_acChipsRow(chips,'_uvClr',isEN?'No filter — all UV checks in the period.':'Fara filtru — toate verificarile UV din perioada.','<button class="btn bp" onclick="editUv()">+ '+(isEN?'Add UV Check':'Adaug\u0103 Verificare UV')+'</button>',isEN);
  // ── 3. graficul pe suprafete: pass / fail ──
  const mx={};cols.forEach(c=>{mx[c.id]={};sections.forEach(x=>{mx[c.id][x.id]={total:0,nc:0}})});
  data.forEach(r=>{const c=mx[_uvKey(r)]&&mx[_uvKey(r)][r.section];if(c){c.total++;if(_uvNc(r))c.nc++}});
  if(cols.length){
    h+='<div class="acs-mb14"><div class="ac-collapse-hdr ac-chart-hdr acs-cdef"><span class="acs-b7">'+(isEN?'UV checks by surface':'Verificari UV pe suprafete')+'</span></div>'+
      '<div class="ac-collapse-body open"><div class="acs-chartpb">'+
      '<div class="ac-type-chart-box acs-chart220"><canvas id="ac-uv-chart"></canvas></div></div></div></div>';
    const labels=cols.map(c=>sn(c)),of=function(c,fn){return data.filter(r=>_uvKey(r)===c.id&&fn(r)).length};
    const sets=[['Pass',cols.map(c=>of(c,r=>r.result==='pass')),'ok'],['Fail',cols.map(c=>of(c,_uvNc)),'alarm']];
    setTimeout(function(){_uvRenderChart(labels,sets,isEN)},50);
  }
  // ── 4. matricea sectie × suprafata ──
  if(sections.length&&cols.length)h+=_acMatrixBlock({isEN:isEN,title:isEN?'Ward × surface':'Sectie × suprafata',cols:cols,sections:sections,matrix:mx,
    filt:_uvMxFilt,filtVar:'_uvMxFilt',cell:function(c,x){const m=mx[c.id][x.id];return _acCellClass(m.total,m.nc,true,isEN)},click:'_uvCellFilter',sel:[f.sec,f.surface],na:false});
  // ── 5. tabelul, paginat sus si jos (A3) ──
  const rows=_uvSkFilter(data,year),pages=Math.max(1,Math.ceil(rows.length/AC_PAGE_SIZE));
  if(_autoPage>=pages)_autoPage=pages-1;
  const unit=isEN?'checks':'verificari';
  h+='<div id="ac-tbl">'+_acPagHTML(rows.length,pages,isEN,null,null,unit,unit)+'<div class="acs-scroll">';
  if(!rows.length){
    var _ues='<div class="es"><p>'+(year.length?(isEN?'No UV checks match the filters.':'Nicio verificare UV nu corespunde filtrelor.'):(isEN?'No UV checks for':'Nicio verificare UV pentru')+' '+A.year+'.')+'</p></div>';
    h+=year.length?_ues:esAct(_ues,{label:(isEN?'Add UV Check':'Adaug\u0103 Verificare UV'),onclick:'editUv()'},'autocontrol');
  }else{
    h+='<table class="dt"><thead><tr><th>#</th><th>'+(isEN?'Date':'Data')+'</th><th>'+(isEN?'Ward':'Sec\u021Bia')+'</th><th>'+(isEN?'Surface / Location':'Suprafa\u021B\u0103 / Locatie')+'</th>'+
      '<th>'+(isEN?'Result':'Rezultat')+'</th><th class="ac-det">'+(isEN?'Notes':'Obs.')+'</th><th>'+(isEN?'Actions':'Ac\u021Biuni')+'</th></tr></thead><tbody>';
    rows.slice(_autoPage*AC_PAGE_SIZE,(_autoPage+1)*AC_PAGE_SIZE).forEach((r,i)=>{
      h+='<tr><td>'+(_autoPage*AC_PAGE_SIZE+i+1)+'</td><td>'+fmtDate(r.date)+'</td><td>'+rSec(r.section)+'</td>'+
        '<td>'+(r.surface?esc(_cfgItemName(conf,r.surface)):'\u2014')+'</td>'+
        '<td>'+(r.result==='pass'?'<span class="bdg bdg-g">Pass</span>':'<span class="bdg bdg-r">Fail</span>')+'</td>'+
        '<td class="ac-det acs-xs">'+esc(r.notes||'\u2014')+'</td>'+
        '<td class="act"><button onclick="editUv('+_jsArg(r.id)+')" title="'+T('btn_edit')+'">&#9998;</button><button onclick="delRec(\'uvcheck\','+_jsArg(r.id)+')" title="'+T('btn_delete')+'">'+ico('trash-2','solo')+'</button></td></tr>';
    });
    h+='</tbody></table>';
  }
  h+='</div>'+_acPagHTML(rows.length,pages,isEN,null,null,unit,unit)+'</div>';
  h+='<div class="ib inf acs-mt14">'+(isEN?'UV Check verifies the effectiveness of cleaning using fluorescent markers. Apply UV marker before cleaning, then check under UV light after. Pass = marker removed, Fail = marker still visible.':'Verificarea UV evalueaz\u0103 eficacitatea cur\u0103\u021Beniei folosind markeri fluorescen\u021Bi. Se aplic\u0103 markerul UV \u00EEnainte de cur\u0103\u021Benie, apoi se verific\u0103 sub lumin\u0103 UV dup\u0103. Pass = marker \u00EEndep\u0103rtat, Fail = marker \u00EEnc\u0103 vizibil.')+'</div>';
  return h;
}
// campurile de filtrare UV (aceleasi ca in 14.19: sectia, suprafata, rezultatul, de la / pana la); suprafetele = coloanele modulului
function _uvFilterFieldsHTML(isEN,cols){
  let h='';
  h+='<div class="fg"><label>'+(isEN?'Ward':'Sectie')+'</label><select onchange="_uvFilters.sec=this.value;_autoPage=0;render()"><option value="">'+(isEN?'All':'Toate')+'</option>'+_acSecOpts(_uvFilters.sec)+'</select></div>';
  h+='<div class="fg"><label>'+(isEN?'Surface':'Suprafata')+'</label><select onchange="_uvFilters.surface=this.value;_autoPage=0;render()"><option value="">'+(isEN?'All':'Toate')+'</option>'+
    cols.map(c=>'<option value="'+esc(c.id)+'"'+(_uvFilters.surface===c.id?' selected':'')+'>'+esc(sn(c))+'</option>').join('')+'</select></div>';
  h+='<div class="fg"><label>'+(isEN?'Result':'Rezultat')+'</label><select onchange="_uvFilters.result=this.value;_autoPage=0;render()"><option value="">'+(isEN?'All':'Toate')+'</option><option value="pass"'+(_uvFilters.result==='pass'?' selected':'')+'>Pass</option><option value="fail"'+(_uvFilters.result==='fail'?' selected':'')+'>Fail</option></select></div>';
  function _uvDt(field,label){
    var val=_uvFilters[field]||'';
    var clr=val?'<button class="ac-dclr" onclick="_clearUvDateFilter(\''+field+'\')" title="'+(isEN?'Clear':'Sterge')+'">&times;</button>':'';
    return '<div class="fg"><label>'+label+'</label><div class="acs-dwrap"><input class="acs-f1" type="date" min="2000-01-01" max="2099-12-31" value="'+val+'" oninput="_handleUvDateInput(this,\''+field+'\')" onblur="_handleUvDateBlur(this,\''+field+'\')">'+clr+'</div></div>';
  }
  h+=_uvDt('dateFrom',isEN?'From':'De la');
  h+=_uvDt('dateTo',isEN?'To':'Pana la');
  return h;
}
function _uvRenderChart(labels,sets,isEN){
  const canvas=document.getElementById('ac-uv-chart');if(!canvas)return;
  if(window._acUvChart){try{window._acUvChart.destroy()}catch(e){}window._acUvChart=null}
  const box=canvas.parentNode;
  if(!chartOrEmpty(canvas,chartHasData([].concat.apply([],sets.map(s=>s[1]))))){box.style.height='auto';return}
  box.style.height=Math.max(220,labels.length*24+80)+'px';
  window._acUvChart=new Chart(canvas,{type:'bar',data:{labels,datasets:sets.map(s=>({label:s[0],data:s[1],backgroundColor:palA(pal(s[2]),.45)}))},
    options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,scales:{x:{stacked:true,title:palAxis(isEN?'Checks':'Verificari'),ticks:{precision:0},grid:{display:false}},y:{stacked:true,grid:{display:false},ticks:{autoSkip:false}}}}});
}
