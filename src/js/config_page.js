// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Pagina Configurare
// ═════════════════════════════════════════════════════════════

const SEC_TYPES=[
  {v:'sectie',n:'Sectie',en:'Ward'},
  {v:'compartiment',n:'Compartiment',en:'Unit'},
  {v:'spitalizare_zi',n:'Spitalizare de Zi',en:'Day hospital'}, // v13.23 - structura noua (intre internare si ambulatoriu)
  {v:'cpu_upu',n:'CPU / UPU',en:'ED'},
  {v:'bloc_operator',n:'Bloc Operator',en:'Operating theatre'},
  {v:'bloc_alimentar',n:'Bloc Alimentar',en:'Hospital kitchen'},
  {v:'spalatorie',n:'Spalatorie',en:'Laundry'},
  {v:'laborator',n:'Laborator',en:'Laboratory'},
  {v:'cabinet',n:'Cabinet Ambulatoriu',en:'Outpatient clinic'},
  {v:'explorari',n:'Explorari Functionale',en:'Functional diagnostics'},
  {v:'radiologie',n:'Radiologie / Imagistica',en:'Radiology / Imaging'},
  {v:'serviciu',n:'Serviciu Auxiliar',en:'Support service'},
  {v:'altul',n:'Altul',en:'Other'}
];
function _secTypeOpts(sel){return SEC_TYPES.map(function(t){return '<option value="'+t.v+'"'+(sel===t.v?' selected':'')+'>'+(CFG.lang==='en'?t.en:t.n)+'</option>'}).join('')}

// ── Probe Applicability Matrix ──
// v13.30 - grupare 3 categorii (Spital / Spitalizare de Zi / Ambulatoriu) ca in restul app-ului
function _renderProbeApplicabilityUI(){
  var isEN=CFG.lang==='en';
  var pts=(CFG.probe_types||[]).slice().sort(function(a,b){return (a.name||'').localeCompare(b.name||'')});
  if(!pts.length||!(CFG.sections||[]).length)return '<div class="cfg-ctxtL-fs12">'+(isEN?'Add sections and probe types first.':'Adauga mai intai sectii si tipuri de probe.')+'</div>';
  // 3 grupuri sortate alfabetic in fiecare
  var spitalSec=(CFG.sections||[]).filter(function(s){return s.type!=='cabinet'&&s.type!=='spitalizare_zi'}).slice().sort(function(a,b){return (a.name||'').localeCompare(b.name||'')});
  var spziSec=(CFG.sections||[]).filter(function(s){return s.type==='spitalizare_zi'}).slice().sort(function(a,b){return (a.name||'').localeCompare(b.name||'')});
  var ambulSec=(CFG.sections||[]).filter(function(s){return s.type==='cabinet'}).slice().sort(function(a,b){return (a.name||'').localeCompare(b.name||'')});
  var h='<div class="ib inf cfg-mb10-fs12">'+(isEN?'Check the sample types that apply to each section. Unchecked types will NOT appear as "untested" in QC analysis. Sections grouped: Hospital / Day Hospital / Outpatient.':'Bifeaza tipurile de probe microbiologice care se aplica fiecarei sectii. Probele nebifate NU vor aparea ca &quot;netestate&quot; in analiza autocontrol. Sectiile sunt grupate: Spital / Spitalizare de Zi / Ambulatoriu.')+'</div>';
  h+='<div class="cfg-oxauto-xh500-overauto"><table class="dt cfg-fs11"><thead class="cfg-possticky-top0-zind3"><tr><th class="cfg-possticky-left0-bgneutral-conAccent">'+(isEN?'Section':'Sectie')+'</th>';
  pts.forEach(function(pt){h+='<th class="cfg-writverticallr-tranrotate180deg-wsno">'+esc(sn(pt))+'</th>'});
  h+='<th class="cfg-fs11-bgneutral-conAccent">'+(isEN?'All':'Toate')+'</th></tr></thead><tbody>';
  // v13.34 - 3 grupuri colapsabile (default deschise) cu state persistent in window._cfgProbeAppOpen
  if(!window._cfgProbeAppOpen)window._cfgProbeAppOpen={spital:true,spzi:true,ambulatoriu:true};
  function renderGroupHeader(label,bg,groupKey,count){
    var isOpen=window._cfgProbeAppOpen[groupKey]!==false;
    var arrow=isOpen?'&#9660;':'&#9658;'; // triunghi jos vs dreapta
    return '<tr class="cfg-pa-hdr cfg-ptr" data-grp="'+groupKey+'" style="background:'+bg+'" onclick="_toggleProbeAppGroup(\''+groupKey+'\')"><td colspan="'+(pts.length+2)+'" class="cfg-pahd" style="background:'+bg+'"><span class="cfg-pa-arrow cfg-dinlineblock-w14">'+arrow+'</span> '+label+' <span class="cfg-b400-op85">('+count+')</span></td></tr>';
  }
  function renderSecRow(s,groupKey){
    var si=CFG.sections.indexOf(s);
    var ap=s.applicable_probes;var allChecked=!ap||!ap.length;
    var isOpen=window._cfgProbeAppOpen[groupKey]!==false;
    var hidden=isOpen?'':' style="display:none"';
    var row='<tr class="cfg-pa-row cfg-pa-grp-'+groupKey+'"'+hidden+'><td class="cfg-possticky-left0-bgbg-zind1-wsnowrap">'+esc(_secDisplayName(s))+'</td>';
    pts.forEach(function(pt){
      var checked=allChecked||ap.includes(pt.id);
      row+='<td class="cfg-tacenter"><input type="checkbox" data-sec="'+si+'" data-pt="'+esc(pt.id)+'" '+(checked?'checked':'')+' onchange="toggleProbeApplicability('+si+','+_jsArg(pt.id)+',this.checked)" class="cfg-acceinfo-w14-h14-curpointer"></td>';
    });
    row+='<td class="cfg-tacenter"><button class="btn bo bsm" onclick="toggleAllProbes('+si+')" title="'+(CFG.lang==='en'?'Tick or untick the whole row':'Bifeaza sau debifeaza tot randul')+'" aria-label="'+(CFG.lang==='en'?'Tick or untick the whole row':'Bifeaza sau debifeaza tot randul')+'">&#8645;</button></td></tr>';
    return row;
  }
  if(spitalSec.length>0){
    h+=renderGroupHeader((isEN?'I. Hospital — Sections / Structures':'I. Spital — Sectii / Structuri'),'var(--c-neutral)','spital',spitalSec.length);
    spitalSec.forEach(function(s){h+=renderSecRow(s,'spital')});
  }
  if(spziSec.length>0){
    h+=renderGroupHeader((isEN?'II. Day Hospital':'II. Spitalizare de Zi'),'var(--c-neutral)','spzi',spziSec.length);
    spziSec.forEach(function(s){h+=renderSecRow(s,'spzi')});
  }
  if(ambulSec.length>0){
    h+=renderGroupHeader((isEN?'III. Outpatient — Cabinets':'III. Ambulatoriu — Cabinete'),'var(--c-neutral)','ambulatoriu',ambulSec.length);
    ambulSec.forEach(function(s){h+=renderSecRow(s,'ambulatoriu')});
  }
  h+='</tbody></table></div>';
  h+='<div class="cfg-mt8-dflex-g8"><button class="btn bp" onclick="saveCfg();showToast(CFG.lang===\'en\'?\'Saved!\':\'Salvat!\')">'+(isEN?'Save':'Salveaza')+'</button>'+
    '<button class="btn bo bsm" onclick="resetAllProbeApplicability()">'+(isEN?'Tick all samples':'Bifeaza toate probele')+'</button></div>';
  return h;
}
// v13.34 - toggle vizibilitate grup in matricea Probe aplicabile per sectie. State persistent + DOM update direct (no full re-render).
function _toggleProbeAppGroup(g){
  if(!window._cfgProbeAppOpen)window._cfgProbeAppOpen={spital:true,spzi:true,ambulatoriu:true};
  window._cfgProbeAppOpen[g]=!window._cfgProbeAppOpen[g];
  var open=window._cfgProbeAppOpen[g];
  document.querySelectorAll('.cfg-pa-grp-'+g).forEach(function(r){r.style.display=open?'':'none'});
  var arr=document.querySelector('.cfg-pa-hdr[data-grp="'+g+'"] .cfg-pa-arrow');
  if(arr)arr.innerHTML=open?'&#9660;':'&#9658;';
}
function toggleProbeApplicability(secIdx,ptId,checked){
  var s=CFG.sections[secIdx];if(!s)return;
  var pts=CFG.probe_types||[];
  // If no applicable_probes yet, initialize with ALL probe IDs
  if(!s.applicable_probes||!s.applicable_probes.length){
    s.applicable_probes=pts.map(function(p){return p.id});
  }
  if(checked&&!s.applicable_probes.includes(ptId)){s.applicable_probes.push(ptId)}
  else if(!checked){s.applicable_probes=s.applicable_probes.filter(function(id){return id!==ptId})}
  // v13.96 (G-46) - placeholder-ul '__none__' nu se numara: dupa ⇅, bifarea a N-1 probe dadea N elemente
  // (>= total) si lista se golea, adica TOATE aplicabile. Iar debifarea tuturor ajungea la [], care
  // inseamna tot „toate" — deci bifele reveneau. Zero probe reale = '__none__' explicit.
  var reale=s.applicable_probes.filter(function(id){return id!=='__none__'});
  if(reale.length>=pts.length)s.applicable_probes=[];            // toate bifate = implicit (toate aplicabile)
  else if(reale.length===0)s.applicable_probes=['__none__'];     // niciuna bifata
  else s.applicable_probes=reale;
  saveCfg();
}
function toggleAllProbes(secIdx){
  var s=CFG.sections[secIdx];if(!s)return;
  var pts=CFG.probe_types||[];
  var ap=s.applicable_probes;var allChecked=!ap||!ap.length;
  if(allChecked){
    // Currently all checked → uncheck all
    s.applicable_probes=['__none__']; // placeholder = nothing applicable
  }else{
    // Not all checked → check all
    s.applicable_probes=[];
  }
  saveCfg();render();
}
function resetAllProbeApplicability(){
  CFG.sections.forEach(function(s){s.applicable_probes=[]});
  saveCfg();render();
}

// ═══════════════════════════════════════════════════════════════
var _cfgTab='spital';
async function rCfg(el){
  var isEN=CFG.lang==='en';
  var _cpWasOpen=!!document.getElementById('cfg-tara');
  // ── Tab navigation ──
  var h=tabBar(   // 0.33 (60): taburi subliniate, handlerul de azi
    [['spital',ico('hospital')+(isEN?'Hospital':'Spital')],['tara',ico('globe')+(isEN?'Country':'Tara')]].concat([['dateintro',ico('clipboard-list')+(isEN?'Data Entry':'Introducere date')],['date',ico('save')+(isEN?'Files & Backup':'Fisiere si backup')],['ai',ico('sparkles')+'AI'],['pref',ico('palette')+(isEN?'Preferences':'Preferinte')]]).map(t=>
      ({id:t[0],label:t[1],onclick:"_cfgTab='"+t[0]+"';render()"})),_cfgTab,'main');

  // Quick-jump navigation per tab
  var _qj={
    spital:[['cfg-info',isEN?'Information':'Informatii'],['cfg-dp',isEN?'Data protection':'Protectia datelor'],['cfg-pers',isEN?'Staff':'Personal'],['cfg-sec-sp',isEN?'Wards':'Sectii'],['cfg-sec-am',isEN?'Outpatient':'Ambulatoriu']],
    dateintro:_CFG_GROUPS(isEN).reduce(function(acc,g){
      // separator vizual intre grupuri in bara de quick-links
      acc.push(['__grp__',g.label]);
      g.items.forEach(function(it){acc.push(it)});
      return acc;
    },[]),
    pref:[['cfg-aspect',isEN?'Appearance':'Aspect'],['cfg-lang',isEN?'Format/Language':'Format/Limba']],   // 1.2: fila Preferinte (2 carduri, fara bara de salt)
    date:[['cfg-sync',isEN?'Sync':'Sincronizare'],['cfg-bkp','Backup'],['cfg-loc',isEN?'File Location':'Locatie fisier'],['cfg-att',isEN?'Attachments':'Atasamente']],
    ai:[['cfg-ai',isEN?'AI Configuration':'Configurare AI']],
    tara:PROFILE_SCHEMA.map(function(g){return ['cp-g-'+g.id,g.label[isEN?1:0]]})
  };
  if(_qj[_cfgTab]&&_qj[_cfgTab].length>2){
    h+='<div class="cfg-dflex-fwwrap-g6-mb14-p8_12-bgbg-r8-b">';
    _qj[_cfgTab].forEach(function(q){
      if(q[0]==='__grp__'){
        h+='<span class="cfg-w100p-fs11-b700-lett4-textuppercase">'+esc(q[1])+'</span>';
        return;
      }
      h+='<a href="#'+q[0]+'" class="cfg-qj" style="background:var(--card);color:var(--c-neutral)" onmouseover="this.style.background=\'var(--c-info)\';this.style.color=\'var(--onAccent)\'" onmouseout="this.style.background=\'var(--card)\';this.style.color=\'var(--c-neutral)\'">'+q[1]+'</a>';
    });
    h+='</div>';
  }

  if(_cfgTab==='spital'){
  h+=
  '<div class="pn" id="cfg-info"><div class="ph"><h3>'+(isEN?'Hospital Information':'Informatii Spital')+'</h3></div><div class="pb">'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Hospital name':'Denumire spital')+'</label><input id="c-name" value="'+esc(CFG.hospital_name)+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Short name':'Denumire scurta')+'</label><input id="c-short" value="'+esc(CFG.hospital_short||'')+'"></div></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Department name':'Nume compartiment')+'</label><input id="c-cpiaam" value="'+esc(CFG.cpiaam_name)+'"></div>'+
    '<div class="fg"><label>'+(isEN?'PPS Hospital Code':'Cod spital PPS')+'</label><input id="c-code" value="'+esc(CFG.hospital_code||'')+'"></div></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Biocide budget limit ('+esc(CUR)+'/year)':'Limita bugetara biocide ('+esc(CUR)+'/an)')+'</label><input type="number" id="c-bb" value="'+esc(CFG.biocide_budget||'')+'"></div>'+
    // v0.15 EU - moneda pe spital (statele din afara zonei euro); sumele salvate raman simple numere
    ('<div class="fg"><label>'+(isEN?'Currency':'Moneda')+' <span class="cfg-fs11-ctxtL">('+(isEN?'shown next to amounts':'afisata langa sume')+')</span></label><input id="c-cur" maxlength="8" value="'+esc(CFG.currency||'')+'" placeholder="'+esc(cpv('currency'))+'"></div></div>')+   // 0.40 M7: campul de moneda e mereu aici (D4; methods.currencySetting a iesit)
    // 0.28 (3) - pragul de focar al spitalului (CFG.foc_min_cazuri, 2-10); gol = pragul tarii (profilul, apoi editia), scris cu gri
    ('<div class="fr"><div class="fg"><label>'+(isEN?'Outbreak threshold (cases)':'Pragul de focar (cazuri)')+' <span class="cfg-fs11-ctxtL">('+(isEN?'automatic detection, 2-10; empty = the country threshold':'detectia automata, 2-10; gol = pragul tarii')+')</span></label><input type="number" id="c-foc" min="2" max="10" value="'+esc(CFG.foc_min_cazuri==null?'':String(CFG.foc_min_cazuri))+'" placeholder="'+focCountryMin()+'"></div><div class="fg"></div></div>')+
    '<div class="fr cfg-mt12-pt12-bt1_solid_varbrd"><div class="fg"><label>'+ico('user')+(isEN?'Current user':'Utilizator curent')+' <span class="cfg-fs11-ctxtL">('+(isEN?'who is working now on this computer':'cine lucreaza acum pe acest calculator')+')</span></label>'+
    // v13.37 - opțiune fallback generică (nu mai expune CFG.author_name în UI; era confuz când utilizatorul schimba fișiere cu colege).
    // Buton ✎ alături permite editare/ștergere CFG.author_name manual.
    '<div class="cfg-dflex-g6-aistretch">'+
    '<select class="cfg-f1" id="c-curuser" onchange="CFG.current_user=this.value;saveCfg()"><option value="">— '+(isEN?'Not selected':'Nu este selectat')+' —</option>'+
    (CFG.personnel||[]).map(function(p){return '<option value="'+esc(p.name)+'"'+(CFG.current_user===p.name?' selected':'')+'>'+esc(p.name)+(p.title?' ('+esc(p.title)+')':'')+'</option>'}).join('')+
    '</select>'+
    '<button class="btn bo bsm" onclick="editAuthorName()" title="'+(isEN?'Edit/clear stored author name (CFG.author_name = '+esc(CFG.author_name||'(empty)')+')':'Editează/șterge numele autorului salvat (CFG.author_name = '+esc(CFG.author_name||'(gol)')+')')+'">&#9998;</button>'+
    '</div>'+
    '<span class="cfg-fs11-ctxtL-dblock-mt4">'+(isEN?'Used for tracking who made changes in multi-user sync.':'Folosit pentru urmarirea modificarilor in sincronizarea multi-utilizator.')+'</span></div></div>'+
    '<button class="btn bp cfg-mt8" onclick="saveCfgForm()">'+T('btn_save')+'</button>'+
  '</div></div>'+
  _cfgDpCard(isEN)+

  '<div class="pn" id="cfg-pers"><div class="ph"><h3>'+(isEN?'Staff / Signatories':'Personal / Semnatari')+'</h3><button class="btn bo bsm" onclick="CFG.personnel.push({id:genId(\'pers\'),name:\'\',title:\'\',role:\'other\',sign:true});saveCfg();render()">+ '+(isEN?'Add person':'Adauga persoana')+'</button></div><div class="pb">'+
    '<div class="ib inf">'+(isEN?'Persons with "Sign" checked appear on generated Word documents.':'Persoanele cu „Semneaza" bifat apar pe documentele Word generate.')+'</div>'+
    '<table class="dt"><thead><tr><th>'+(isEN?'Name':'Nume')+'</th><th>'+(isEN?'Title / Position':'Titlu / Functie')+'</th><th class="cfg-w210">'+(isEN?'Role':'Rol')+'</th><th class="cfg-w60">'+(isEN?'Sign.':'Semn.')+'</th><th class="cfg-w50">&#215;</th></tr></thead>'+
    '<tbody>'+CFG.personnel.map((p,i)=>'<tr>'+
      '<td><input value="'+esc(p.name)+'" onchange="CFG.personnel['+i+'].name=this.value" class="cfg-bd1_solid_varbrd-r4-p4_6-w100p-fs12"></td>'+
      '<td><input value="'+esc(p.title||'')+'" onchange="CFG.personnel['+i+'].title=this.value" class="cfg-bd1_solid_varbrd-r4-p4_6-w100p-fs12"></td>'+
      /* v12.55: explicit padding-right + appearance:auto to guarantee the dropdown caret is visible (column widened to 210px for long labels like "Medic Boli Infectioase") */
      '<td><select onchange="CFG.personnel['+i+'].role=this.value" class="cfg-bd1_solid_varbrd-r4-p4_26_4_6-fs11-w">'+roleOpts(p.role)+'</select></td>'+
      '<td class="cfg-tacenter"><input type="checkbox" '+(p.sign?'checked':'')+' onchange="CFG.personnel['+i+'].sign=this.checked"></td>'+
      '<td class="act"><button onclick="cfgDelete(&quot;personnel&quot;,'+i+')">'+ico('trash-2','solo')+'</button></td></tr>').join('')+'</tbody></table>'+
    '<button class="btn bp cfg-mt8" onclick="saveCfg();toastSaved()">'+(isEN?'Save':'Salveaza')+'</button>'+
  '</div></div>';

  (function(){
    // v13.26 - 3 sectiuni vizuale separate (era 2: Spital + Ambulatoriu).
    var AMBUL_TYPES=['cabinet'];
    var SPZI_TYPES=['spitalizare_zi'];
    var spitalSec=[], spziSec=[], ambulSec=[];
    CFG.sections.forEach(function(s,i){
      s._idx=i;
      if(AMBUL_TYPES.indexOf(s.type)>=0)ambulSec.push(s);
      else if(SPZI_TYPES.indexOf(s.type)>=0)spziSec.push(s);
      else spitalSec.push(s);
    });
    function secRow(s,fixedType){
      var i=s._idx,nPer=(s.bed_periods||[]).length,wb=nPer>0?getWeightedBeds(s.name,A.year).toFixed(1):'';
      // fixedType: daca e setat (ex: 'cabinet' sau 'spitalizare_zi'), NU afisa dropdown tip (locked).
      // Pentru sectiuni Spital, dropdown afisat sa permita schimbare intre tipuri compatibile.
      return '<tr>'+
      '<td><input value="'+esc(s.name)+'" onchange="CFG.sections['+i+'].name=this.value;if(!CFG.sections['+i+'].code)autoGenCode('+i+')" class="cfg-bd1_solid_varbrd-r4-p4_6-w100p-fs12"></td>'+
      '<td><input value="'+esc(s.code||'')+'" onchange="CFG.sections['+i+'].code=this.value" placeholder="auto" class="cfg-bd1_solid_varbrd-r4-p4_6-w100p-fs122"></td>'+
      (fixedType?'':
      '<td><select onchange="CFG.sections['+i+'].type=this.value;saveCfg();render()" class="cfg-bd1_solid_varbrd-r4-p3-fs11-w100p">'+_secTypeOpts(s.type)+'</select></td>')+
      '<td><div class="cfg-dflex-aicenter-g4">'+
        '<input type="number" value="'+esc(s.beds||0)+'" min="0" onchange="CFG.sections['+i+'].beds=+this.value" class="cfg-w60-bd1_solid_varbrd-r4-p4_6-fs12-ta">'+
        '<button class="btn bo bsm" onclick="editBedPeriods('+i+(isEN?')" title="Bed periods">'+ico('calendar','solo')+'</button>':')" title="Perioade paturi">'+ico('calendar','solo')+'</button>')+
        (nPer>0?'<span class="bdg bdg-b cfg-fs11">'+nPer+' per.</span>':'')+
      '</div>'+(nPer>0?(isEN?'<div class="cfg-fs11-cinfo-mt2">Weighted: ':'<div class="cfg-fs11-cinfo-mt2">Ponderat: ')+wb+(isEN?' beds</div>':' paturi</div>'):'')+'</td>'+
      '<td class="act"><button onclick="cfgDelete(&quot;sections&quot;,'+i+')">'+ico('trash-2','solo')+'</button></td></tr>'
    }
    // I. SPITAL
    h+=
    (isEN?'<div class="pn" id="cfg-sec-sp"><div class="ph"><h3>I. Hospital — Wards and Units</h3><button class="btn bo bsm" onclick="addSection(\'spital\')">+ Add ward/unit</button></div><div class="pb">':'<div class="pn" id="cfg-sec-sp"><div class="ph"><h3>I. Spital — Sectii si Structuri</h3><button class="btn bo bsm" onclick="addSection(\'spital\')">+ Adauga sectie/structura</button></div><div class="pb">')+
      (isEN?'<div class="ib inf">Hospital wards, units and departments (ward, unit, ED, operating theatre, kitchen, laundry, laboratories, functional diagnostics, radiology, support services).</div>':'<div class="ib inf">Sectiile, compartimentele si structurile spitalului (sectie, compartiment, CPU/UPU, bloc operator, bloc alimentar, spalatorie, laboratoare, explorari, radiologie, servicii auxiliare).</div>')+
      (isEN?'<table class="dt"><thead><tr><th>Name</th><th class="cfg-w70">Code</th><th class="cfg-w120">Type</th><th class="cfg-w160">Beds</th><th class="cfg-w50">&#215;</th></tr></thead>':'<table class="dt"><thead><tr><th>Denumire</th><th class="cfg-w70">Cod</th><th class="cfg-w120">Tip</th><th class="cfg-w160">Paturi</th><th class="cfg-w50">&#215;</th></tr></thead>')+
      '<tbody>'+spitalSec.map(function(s){return secRow(s,null)}).join('')+'</tbody></table>'+
      '<div class="cfg-dflex-g8-mt8"><button class="btn bp" onclick="saveCfg();alert(\''+_M('Salvat!')+(isEN?'\')">Save</button><button class="btn bo bsm" onclick="addSection(\'spital\')">+ Add ward/unit</button></div>':'\')">Salveaza</button><button class="btn bo bsm" onclick="addSection(\'spital\')">+ Adauga sectie/structura</button></div>')+
    '</div></div>';
    // II. SPITALIZARE DE ZI (v13.26)
    h+=
    (isEN?'<div class="pn cfg-mt14" id="cfg-sec-spzi"><div class="ph"><h3>II. Day Hospital</h3><button class="btn bo bsm" onclick="addSection(\'spitalizare_zi\')">+ Add day-hospital unit</button></div><div class="pb">':'<div class="pn cfg-mt14" id="cfg-sec-spzi"><div class="ph"><h3>II. Spitalizare de Zi</h3><button class="btn bo bsm" onclick="addSection(\'spitalizare_zi\')">+ Adauga unitate spitalizare zi</button></div><div class="pb">')+
      (isEN?'<div class="ib inf">Day-hospital units. They can be separate per specialty (e.g. x surgical beds, y internal medicine beds) or shared. They are included in the inpatient indicators (patient-days, beds, discharges).</div>':'<div class="ib inf">Unitati de spitalizare de zi. Pot fi separate per specialitate (ex: x paturi chirurgie, y paturi medicina interna) sau comune. Sunt incluse in indicatori de internare (om-zile, paturi, externati).</div>')+
      (isEN?'<table class="dt"><thead><tr><th>Name</th><th class="cfg-w70">Code</th><th class="cfg-w160">Beds</th><th class="cfg-w50">&#215;</th></tr></thead>':'<table class="dt"><thead><tr><th>Denumire</th><th class="cfg-w70">Cod</th><th class="cfg-w160">Paturi</th><th class="cfg-w50">&#215;</th></tr></thead>')+
      '<tbody>'+spziSec.map(function(s){return secRow(s,'spitalizare_zi')}).join('')+'</tbody></table>'+
      (spziSec.length===0?(isEN?'<div class="cfg-fs11-ctxtL-fstitalic-p8_0">No day-hospital unit recorded. Click "+ Add day-hospital unit" to start.</div>':'<div class="cfg-fs11-ctxtL-fstitalic-p8_0">Nicio unitate de spitalizare de zi inregistrata. Click pe „+ Adauga unitate spitalizare zi" pentru a incepe.</div>'):'')+
      '<div class="cfg-dflex-g8-mt8"><button class="btn bp" onclick="saveCfg();alert(\''+_M('Salvat!')+(isEN?'\')">Save</button><button class="btn bo bsm" onclick="addSection(\'spitalizare_zi\')">+ Add day-hospital unit</button></div>':'\')">Salveaza</button><button class="btn bo bsm" onclick="addSection(\'spitalizare_zi\')">+ Adauga unitate spitalizare zi</button></div>')+
    '</div></div>';
    // III. AMBULATORIU
    h+=
    (isEN?'<div class="pn cfg-mt14" id="cfg-sec-am"><div class="ph"><h3>III. Outpatient — Clinics</h3><button class="btn bo bsm" onclick="addSection(\'ambulatoriu\')">+ Add clinic</button></div><div class="pb">':'<div class="pn cfg-mt14" id="cfg-sec-am"><div class="ph"><h3>III. Ambulatoriu — Cabinete</h3><button class="btn bo bsm" onclick="addSection(\'ambulatoriu\')">+ Adauga cabinet</button></div><div class="pb">')+
      (isEN?'<div class="ib inf"><span>Outpatient clinics of the hospital. Each clinic appears separately in quality control for monitoring microbiological samples.<br><strong>Important:</strong> Use the "Cab." prefix in the name (e.g. "Cab. Paediatrics") to tell clinics apart from wards with the same name.</span></div>':'<div class="ib inf"><span>Cabinetele din ambulatoriul spitalului. Fiecare cabinet apare separat in autocontrol pentru monitorizarea probelor microbiologice.<br><strong>Important:</strong> Foloseste prefixul "Cab." in denumire (ex: "Cab. Pediatrie") pentru a diferentia cabinetele de sectiile cu acelasi nume.</span></div>')+
      (isEN?'<table class="dt"><thead><tr><th>Clinic name</th><th class="cfg-w70">Code</th><th class="cfg-w160">Beds</th><th class="cfg-w50">&#215;</th></tr></thead>':'<table class="dt"><thead><tr><th>Denumire cabinet</th><th class="cfg-w70">Cod</th><th class="cfg-w160">Paturi</th><th class="cfg-w50">&#215;</th></tr></thead>')+
      '<tbody>'+ambulSec.map(function(s){return secRow(s,'cabinet')}).join('')+'</tbody></table>'+
      '<div class="cfg-dflex-g8-mt8"><button class="btn bp" onclick="saveCfg();alert(\''+_M('Salvat!')+(isEN?'\')">Save</button><button class="btn bo bsm" onclick="addSection(\'ambulatoriu\')">+ Add clinic</button></div>':'\')">Salveaza</button><button class="btn bo bsm" onclick="addSection(\'ambulatoriu\')">+ Adauga cabinet</button></div>')+
    '</div></div>';
  })();

  } else if(_cfgTab==='dateintro'){
  // ── IPC Categories Registry ──
  var _ipcSrcOpts=(isEN?'<option value="">— Manual —</option><option value="audit">Audit</option><option value="iaam">HAI</option><option value="autocontrol">Quality control</option><option value="atb_consum">ATB consumption</option><option value="trainings">Training</option>':'<option value="">— Manual —</option><option value="audit">Audit</option><option value="iaam">IAAM</option><option value="autocontrol">Autocontrol</option><option value="atb_consum">Consum ATB</option><option value="trainings">Instruire</option>');
  // v0.18 - categoriile IPC au o singura denumire (salvata in name_ro si name_en; 0.41 P4: coloanele RO + EN ale fostei editii RO au iesit);
  // modulul-sursa se afiseaza in engleza cu etichetele listei de mai sus, iar cheia interna (igm, dotare_igiena ...) doar la categoriile personalizate
  var _ipcSrcLbl={audit:'Audit',iaam:'HAI',autocontrol:'Quality control',atb_consum:'ATB consumption',trainings:'Training'};
  h+=
    // ═══ GRUPUL 1: IAAM ═══
  '<div class="pn" id="cfg-ecdc"><div class="ph"><h3>'+(isEN?'HAI categories (ECDC case definitions)':'Categorii IAAM (Anexa 9 ECDC)')+'</h3></div><div class="pb">'+
    (isEN?'<p class="cfg-fs12-ctxtL-mb10">ECDC categories are predefined and cannot be deleted. You can add custom categories.</p>':'<p class="cfg-fs12-ctxtL-mb10">Categoriile ECDC sunt predefinite si nu pot fi sterse. Poti adauga categorii personalizate.</p>')+
    '<div class="cfg-dflex-fwwrap-g4-mb12">'+IAAM_CATS.map(g=>g.items.map(it=>'<span class="tag cfg-bgneutralbg-bd1_solid_varbrd-cneutra">'+esc(iaamCodeShow(it.c))+' — '+it.n+' <span class="cfg-fs11-bgneutral-conAccent-p1_4-r3-ml3">ECDC</span></span>').join('')).join('')+'</div>'+
    (isEN?'<h4 class="cfg-fs12-cneutral-mb6">Custom categories</h4>':'<h4 class="cfg-fs12-cneutral-mb6">Categorii personalizate</h4>')+
    '<div class="tag-list">'+(CFG.iaam_custom_cats||[]).map((c,i)=>'<span class="tag">'+esc(c.name)+'<span class="tag-x cfg-cinfo-mr4" onclick="renameCfgItem(\'iaam_custom_cats\','+i+(isEN?',\'HAI category\')" title="Rename">&#9998;</span><span class="tag-x" onclick="cfgDelete(&quot;iaam_custom_cats&quot;,':',\'categoria IAAM\')" title="Redenumeste">&#9998;</span><span class="tag-x" onclick="cfgDelete(&quot;iaam_custom_cats&quot;,')+i+(isEN?')" title="Delete">&#215;</span></span>':')" title="Sterge">&#215;</span></span>')).join('')+'</div>'+
    (isEN?'<div class="fr cfg-mt10"><div class="fg"><input id="new-iaam-cat" placeholder="New custom category"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-iaam-cat\').value.trim();if(v){if(!CFG.iaam_custom_cats)CFG.iaam_custom_cats=[];CFG.iaam_custom_cats.push({id:genId(\'icat\'),name:v});saveCfg();render()}">+ Add</button></div></div>':'<div class="fr cfg-mt10"><div class="fg"><input id="new-iaam-cat" placeholder="Categorie personalizata noua"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-iaam-cat\').value.trim();if(v){if(!CFG.iaam_custom_cats)CFG.iaam_custom_cats=[];CFG.iaam_custom_cats.push({id:genId(\'icat\'),name:v});saveCfg();render()}">+ Adauga</button></div></div>')+
  '</div></div>'+

  '<div class="pn" id="cfg-risk"><div class="ph"><h3>'+(isEN?'HAI Risk Factors':'Factori de Risc IAAM')+'</h3></div><div class="pb">'+
    (isEN?'<p class="cfg-fs12-ctxtL-mb10">Factors marked as "Always shown" appear as checkboxes in the HAI form. The rest are available in the dropdown.</p>':'<p class="cfg-fs12-ctxtL-mb10">Factorii marcati ca "Afisat permanent" apar ca checkbox-uri in formularul IAAM. Restul sunt disponibili in dropdown.</p>')+
    (isEN?'<table class="dt cfg-fs12"><thead><tr><th>Risk factor name</th><th class="cfg-w130">Always shown</th><th class="cfg-w50">Actions</th></tr></thead>':'<table class="dt cfg-fs12"><thead><tr><th>Nume factor de risc</th><th class="cfg-w130">Afisat permanent</th><th class="cfg-w50">Actiuni</th></tr></thead>')+
    '<tbody>'+(CFG.risk_factors_config||[]).map((rf,i)=>
      '<tr><td>'+esc(rfLabel(rf.name,isEN))+'</td>'+   // 0.40 M4: cheia factorului in limba interfetei
      '<td class="cfg-tacenter"><input type="checkbox" '+(rf.pinned?'checked':'')+' onchange="CFG.risk_factors_config['+i+'].pinned=this.checked;saveCfg()" class="cfg-acceneutral"></td>'+
      '<td class="act"><button onclick="cfgDelete(&quot;risk_factors_config&quot;,'+i+')">'+ico('trash-2','solo')+'</button></td></tr>').join('')+
    '</tbody></table>'+
    (isEN?'<div class="fr cfg-mt10"><div class="fg"><input id="new-rf" placeholder="New risk factor"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-rf\').value.trim();if(v){if(!CFG.risk_factors_config)CFG.risk_factors_config=[];CFG.risk_factors_config.push({name:v,pinned:false});saveCfg();render()}">+ Add</button></div></div>':'<div class="fr cfg-mt10"><div class="fg"><input id="new-rf" placeholder="Factor de risc nou"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-rf\').value.trim();if(v){if(!CFG.risk_factors_config)CFG.risk_factors_config=[];CFG.risk_factors_config.push({name:v,pinned:false});saveCfg();render()}">+ Adauga</button></div></div>')+
  '</div></div>'+

  '<div class="pn" id="cfg-comorb"><div class="ph"><h3>'+(isEN?'HAI Comorbidities':'Comorbidități IAAM')+'</h3></div><div class="pb">'+
    (isEN?'<p class="cfg-fs12-ctxtL-mb10">Comorbidities marked as "Always shown" appear as checkboxes in the HAI form. The rest are available in the dropdown.</p>':'<p class="cfg-fs12-ctxtL-mb10">Comorbiditatile marcate ca "Afisat permanent" apar ca checkbox-uri in formularul IAAM. Restul sunt disponibile in dropdown.</p>')+
    (isEN?'<table class="dt cfg-fs12"><thead><tr><th>Comorbidity name</th><th class="cfg-w130">Always shown</th><th class="cfg-w50">Actions</th></tr></thead>':'<table class="dt cfg-fs12"><thead><tr><th>Nume comorbiditate</th><th class="cfg-w130">Afisat permanent</th><th class="cfg-w50">Actiuni</th></tr></thead>')+
    '<tbody>'+(CFG.comorbidities_config||[]).map((cm,i)=>
      '<tr><td>'+esc(cm.name)+'</td>'+
      '<td class="cfg-tacenter"><input type="checkbox" '+(cm.pinned?'checked':'')+' onchange="CFG.comorbidities_config['+i+'].pinned=this.checked;saveCfg()" class="cfg-acceneutral"></td>'+
      '<td class="act"><button onclick="cfgDelete(&quot;comorbidities_config&quot;,'+i+')">'+ico('trash-2','solo')+'</button></td></tr>').join('')+
    '</tbody></table>'+
    (isEN?'<div class="fr cfg-mt10"><div class="fg"><input id="new-comorb" placeholder="New comorbidity"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-comorb\').value.trim();if(v){if(!CFG.comorbidities_config)CFG.comorbidities_config=[];CFG.comorbidities_config.push({name:v,pinned:false});saveCfg();render()}">+ Add</button></div></div>':'<div class="fr cfg-mt10"><div class="fg"><input id="new-comorb" placeholder="Comorbiditate noua"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-comorb\').value.trim();if(v){if(!CFG.comorbidities_config)CFG.comorbidities_config=[];CFG.comorbidities_config.push({name:v,pinned:false});saveCfg();render()}">+ Adauga</button></div></div>')+
  '</div></div>'+

  '<div class="pn" id="cfg-disp"><div class="ph"><h3>'+(isEN?'HAI Invasive Devices':'Dispozitive Invazive IAAM')+'</h3></div><div class="pb">'+
    (isEN?'<p class="cfg-fs12-ctxtL-mb10">Devices marked as "Always shown" appear as checkboxes in the HAI form. The rest are available in the dropdown.</p>':'<p class="cfg-fs12-ctxtL-mb10">Dispozitivele marcate ca "Afisat permanent" apar ca checkbox-uri in formularul IAAM. Restul sunt disponibile in dropdown.</p>')+
    (isEN?'<table class="dt cfg-fs12"><thead><tr><th>Device name</th><th class="cfg-w130">Always shown</th><th class="cfg-w50">Actions</th></tr></thead>':'<table class="dt cfg-fs12"><thead><tr><th>Nume dispozitiv</th><th class="cfg-w130">Afisat permanent</th><th class="cfg-w50">Actiuni</th></tr></thead>')+
    '<tbody>'+(CFG.devices_config||[]).map((dv,i)=>
      '<tr><td>'+esc(dv.name)+'</td>'+
      '<td class="cfg-tacenter"><input type="checkbox" '+(dv.pinned?'checked':'')+' onchange="CFG.devices_config['+i+'].pinned=this.checked;saveCfg()" class="cfg-acceneutral"></td>'+
      '<td class="act"><button onclick="cfgDelete(&quot;devices_config&quot;,'+i+')">'+ico('trash-2','solo')+'</button></td></tr>').join('')+
    '</tbody></table>'+
    (isEN?'<div class="fr cfg-mt10"><div class="fg"><input id="new-dev" placeholder="New invasive device"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-dev\').value.trim();if(v){if(!CFG.devices_config)CFG.devices_config=[];CFG.devices_config.push({name:v,pinned:false});saveCfg();render()}">+ Add</button></div></div>':'<div class="fr cfg-mt10"><div class="fg"><input id="new-dev" placeholder="Dispozitiv invaziv nou"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-dev\').value.trim();if(v){if(!CFG.devices_config)CFG.devices_config=[];CFG.devices_config.push({name:v,pinned:false});saveCfg();render()}">+ Adauga</button></div></div>')+
  '</div></div>'+

  // v13.53 - dispozitive pentru care se colecteaza zile-dispozitiv (numitorul ratelor la 1000 zile-dispozitiv)
  '<div class="pn" id="cfg-devdays"><div class="ph"><h3>'+(isEN?'Device-days (denominators)':'Zile-dispozitiv (numitori)')+'</h3></div><div class="pb">'+
    '<div class="ib inf cfg-mb10">'+(isEN
      ?'Devices for which monthly device-days are collected in Hospital Statistics. These are the denominators for device-associated infection rates per 1000 device-days. Aggregate monthly totals only — no patient-level tracking.'
      :'Dispozitivele pentru care se introduc zile-dispozitiv lunar in Statistici Spital. Sunt numitorii pentru ratele de infectie asociata dispozitivului la 1000 zile-dispozitiv. Se introduc doar totaluri lunare agregate — nu se urmareste niciun pacient.')+'</div>'+
    '<div class="tag-list">'+(CFG.device_day_types||[]).map(function(d,i){
      return '<span class="tag">'+esc(d.name||d.id)+(d.short?' <span class="cfg-fs11-op7">('+esc(d.short)+')</span>':'')+
      '<span class="tag-x cfg-cinfo-mr4" onclick="renameCfgItem(\'device_day_types\','+i+(isEN?',\'device\')" title="Rename">&#9998;</span>':',\'dispozitivul\')" title="Redenumeste">&#9998;</span>')+
      '<span class="tag-x" onclick="cfgDelete(&quot;device_day_types&quot;,'+i+(isEN?')" title="Delete">&#215;</span></span>':')" title="Sterge">&#215;</span></span>');
    }).join('')+'</div>'+
    (isEN?'<div class="fr cfg-mt10"><div class="fg"><input id="new-devday" placeholder="e.g. Peripheral venous catheter (PVC)"></div>':'<div class="fr cfg-mt10"><div class="fg"><input id="new-devday" placeholder="ex: Cateter venos periferic (CVP)"></div>')+
    (isEN?'<div><button class="btn bp cfg-mt22" onclick="addDeviceDayType()">+ Add</button></div></div>':'<div><button class="btn bp cfg-mt22" onclick="addDeviceDayType()">+ Adauga</button></div></div>')+
  '</div></div>'+

    // ═══ GRUPUL 2: AUTOCONTROL ═══
  '<div class="pn" id="cfg-probe"><div class="ph"><h3>'+(isEN?'QC Sample Types':'Tipuri Probe Autocontrol')+'</h3></div><div class="pb">'+
    // v13.29 - editare in-place a numelui tipului de proba (click pe pencil ✎)
    // v14.19 (CPIAAM, 0.37) - afisate alfabetic; fiecare eticheta pastreaza indexul REAL (renameProbe / cfgDelete lucreaza pe pozitie),
    // iar lista salvata nu se reordoneaza (ar schimba fisierul comun fara ca nimeni sa fi modificat ceva)
    '<div class="tag-list">'+CFG.probe_types.map((p,i)=>({p:p,i:i,nm:typeof p==='string'?p:(p.name||p.id||'?')})).sort((a,b)=>a.nm.localeCompare(b.nm)).map(({p,i,nm})=>{return '<span class="tag">'+esc(nm)+'<span class="tag-x cfg-curpointer-cinfo-mr4" onclick="renameProbe('+i+(isEN?')" title="Rename">&#9998;</span><span class="tag-x" onclick="cfgDelete(&quot;probe_types&quot;,':')" title="Redenumeste">&#9998;</span><span class="tag-x" onclick="cfgDelete(&quot;probe_types&quot;,')+i+(isEN?')" title="Delete">&#215;</span></span>':')" title="Sterge">&#215;</span></span>')}).join('')+'</div>'+
    (isEN?'<div class="fr cfg-mt10"><div class="fg"><input id="new-probe" placeholder="New sample type"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-probe\').value.trim();if(v){CFG.probe_types.push({id:genId(\'probe\'),name:v});saveCfg();render()}">+ Add</button></div></div>':'<div class="fr cfg-mt10"><div class="fg"><input id="new-probe" placeholder="Tip proba nou"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-probe\').value.trim();if(v){CFG.probe_types.push({id:genId(\'probe\'),name:v});saveCfg();render()}">+ Adauga</button></div></div>')+
  '</div></div>'+

  '<div class="pn" id="cfg-probe-map"><div class="ph"><h3>'+(isEN?'Applicable Samples per Section':'Probe Aplicabile per Secție')+'</h3></div><div class="pb">'+
    '<div class="ib inf cfg-mb10">'+(isEN?'Check the microbiological probe types that apply to each section. Unchecked probes will NOT appear as "untested" in QC analysis.':'Bifeaza tipurile de probe microbiologice care se aplica fiecarei sectii. Probele nebifate NU vor aparea ca "netestate" in analiza autocontrol.')+'</div>'+
    _renderProbeApplicabilityUI()+
  '</div></div>'+

  '<div class="pn" id="cfg-atp"><div class="ph"><h3>'+(isEN?'ATP/UV Surfaces':'Suprafețe ATP/UV')+'</h3></div><div class="pb">'+

  // ATP Surface Types
  (isEN?'<h4 class="cfg-cinfo-mb10">ATP samples — RLU thresholds</h4>':'<h4 class="cfg-cinfo-mb10">Probe ATP — Praguri RLU</h4>')+
  (isEN?'<div class="ib inf cfg-mb10">RLU \u2264 threshold = Compliant (green), RLU > threshold = Non-compliant (red). The result is calculated automatically when the sample is added.</div>':'<div class="ib inf cfg-mb10">RLU \u2264 prag = Conform (verde), RLU > prag = Neconform (ro\u0219u). Rezultatul se calculeaz\u0103 automat la ad\u0103ugarea probei.</div>')+
  (isEN?'<table class="dt cfg-fs12"><thead><tr><th>Surface name</th><th class="cfg-w120">RLU threshold (Compliant \u2264)</th><th class="cfg-w50">&#215;</th></tr></thead>':'<table class="dt cfg-fs12"><thead><tr><th>Nume suprafa\u021B\u0103</th><th class="cfg-w120">Prag RLU (Conform \u2264)</th><th class="cfg-w50">&#215;</th></tr></thead>')+
  '<tbody>'+(CFG.atp_surface_types||[]).map((s,i)=>
    '<tr><td>'+esc(s.name)+'</td><td class="cfg-tacenter"><strong>'+esc(s.threshold)+'</strong> RLU</td>'+
    '<td class="act"><button onclick="cfgDelete(&quot;atp_surface_types&quot;,'+i+')">'+ico('trash-2','solo')+'</button></td></tr>').join('')+
  '</tbody></table>'+
  '<div class="cfg-dflex-g6-mt8-aiflexend">'+
    (isEN?'<div class="fg cfg-f1"><input id="new-atp-name" placeholder="ATP surface name"></div>':'<div class="fg cfg-f1"><input id="new-atp-name" placeholder="Nume suprafata ATP"></div>')+
    (isEN?'<div class="fg cfg-w100"><input type="number" id="new-atp-thr" placeholder="RLU threshold" value="150" min="0"></div>':'<div class="fg cfg-w100"><input type="number" id="new-atp-thr" placeholder="Prag RLU" value="150" min="0"></div>')+
    (isEN?'<button class="btn bo bsm cfg-mb0-wsnowrap" onclick="var n=document.getElementById(\'new-atp-name\').value.trim(),t=+(document.getElementById(\'new-atp-thr\').value)||150;if(n){if(!CFG.atp_surface_types)CFG.atp_surface_types=[];CFG.atp_surface_types.push({id:genId(\'atp\'),name:n,threshold:t});saveCfg();render()}">+ Add</button>':'<button class="btn bo bsm cfg-mb0-wsnowrap" onclick="var n=document.getElementById(\'new-atp-name\').value.trim(),t=+(document.getElementById(\'new-atp-thr\').value)||150;if(n){if(!CFG.atp_surface_types)CFG.atp_surface_types=[];CFG.atp_surface_types.push({id:genId(\'atp\'),name:n,threshold:t});saveCfg();render()}">+ Adauga</button>')+
  '</div>'+

  // 0.37 (E) - editia EU: treapta „atentie” la testele de proteine (setarea spitalului, salvata la alegere; verdictul in atpVerdict)
  ('<div class="cfg-bt1_solid_varbrd-m20_0-p0"></div>'+
    '<h4 class="cfg-cinfo-mb10">'+(isEN?'Protein residue tests — trace (borderline)':'Teste de proteine — treapta „atentie”')+'</h4>'+
    '<div class="fg"><label class="cfg-dflex-g8-aicenter"><input type="checkbox" id="cfg-prot-nc"'+(atpCautionNc()?' checked':'')+' onchange="saveProtAttention(this.checked)"> '+
      (isEN?'A trace (borderline) result is non-compliant':'Treapta „atentie” e neconforma')+'</label></div>'+
    '<div class="ib inf cfg-mb10"><span>'+(isEN?'Ticked (default): a trace counts as non-compliant. Unticked: compliant with a warning — counted as compliant, still shown separately (“of which trace”), and the surface is still re-cleaned and retested. The verdict is worked out when shown, for past tests too; nothing is stored on the test.':
      'Bifat (implicit): treapta „atentie” se numara la neconforme. Debifat: conforma cu avertisment — numarata la conforme, aratata in continuare separat („din care atentie”), iar suprafata se recurata si se retesteaza la fel. Verdictul se calculeaza la afisare, si pentru testele vechi; pe test nu se scrie nimic.')+'</span></div>')+
  // 0.42 (K1) - scara kitului de proteine (setarea spitalului, doar text; atpKitScale / atpKitScaleText, helpers.js)
  _cfgKitScaleCard(isEN)+

  '<div class="cfg-bt1_solid_varbrd-m20_0-p0"></div>'+

  // UV Surface Types
  (isEN?'<h4 class="cfg-cinfo-mb10">UV Check testing — Surface types</h4>':'<h4 class="cfg-cinfo-mb10">Testare UV Check — Tipuri Suprafete</h4>')+
  (isEN?'<div class="ib inf cfg-mb10">Surface types available in the UV Check form. The result is only Compliant/Non-compliant (no numeric value).</div>':'<div class="ib inf cfg-mb10">Tipurile de suprafe\u021Be disponibile \u00EEn formularul UV Check. Rezultatul este doar Conform/Neconform (f\u0103r\u0103 valoare numeric\u0103).</div>')+
  '<div class="tag-list">'+(CFG.uv_surface_types||[]).map((s,i)=>
    '<span class="tag">'+esc(s.name)+'<span class="tag-x cfg-cinfo-mr4" onclick="renameCfgItem(\'uv_surface_types\','+i+(isEN?',\'UV surface type\')" title="Rename">&#9998;</span><span class="tag-x" onclick="cfgDelete(&quot;uv_surface_types&quot;,':',\'tip suprafata UV\')" title="Redenumeste">&#9998;</span><span class="tag-x" onclick="cfgDelete(&quot;uv_surface_types&quot;,')+i+(isEN?')" title="Delete">&#215;</span></span>':')" title="Sterge">&#215;</span></span>')).join('')+
  '</div>'+
  (isEN?'<div class="fr cfg-mt10"><div class="fg"><input id="new-uv-name" placeholder="UV surface type"></div>':'<div class="fr cfg-mt10"><div class="fg"><input id="new-uv-name" placeholder="Tip suprafata UV"></div>')+
  (isEN?'<div><button class="btn bp cfg-mt22" onclick="var n=document.getElementById(\'new-uv-name\').value.trim();if(n){if(!CFG.uv_surface_types)CFG.uv_surface_types=[];CFG.uv_surface_types.push({id:genId(\'uv\'),name:n});saveCfg();render()}">+ Add</button></div></div>':'<div><button class="btn bp cfg-mt22" onclick="var n=document.getElementById(\'new-uv-name\').value.trim();if(n){if(!CFG.uv_surface_types)CFG.uv_surface_types=[];CFG.uv_surface_types.push({id:genId(\'uv\'),name:n});saveCfg();render()}">+ Adauga</button></div></div>')+

  '</div></div>'+

    // ═══ GRUPUL 3: LABORATOR ═══
  '<div class="pn" id="cfg-lab"><div class="ph"><h3>'+(isEN?'Lab Samples (Antibiogram)':'Tipuri Probe Laborator (Antibiograma)')+'</h3></div><div class="pb">'+
    // 0.19 (R1, decizia 3; din CPIAAM 14.1) - standardul dupa care laboratorul interpreteaza antibiograma; schimba sensul lui „I”
    // DOAR in procentele raportului microbiologic (micNesensibil). Se salveaza la alegere, ca listele de mai jos.
    '<div class="fg cfg-xw520-mb12"><label>'+(isEN?'Antibiogram interpretation standard used by the laboratory':'Standardul de interpretare a antibiogramei folosit de laborator')+'</label>'+
      '<select id="cfg-ast-std" onchange="CFG.ast_standard=this.value;saveCfg();toastSaved()">'+
      '<option value="EUCAST"'+(CFG.ast_standard!=='CLSI'?' selected':'')+'>EUCAST — '+(isEN?'I = susceptible, increased exposure':'I = sensibil la expunere crescuta')+'</option>'+
      '<option value="CLSI"'+(CFG.ast_standard==='CLSI'?' selected':'')+'>CLSI — '+(isEN?'I = intermediate (non-susceptible)':'I = intermediar (nesensibil)')+'</option></select>'+
      '<div class="cfg-fs11-ctxtL-mt4">'+(isEN?'Applies only to the resistance percentage per antibiotic in the microbiology report. MDR/XDR/PDR classification always counts “I” with R, as required by Magiorakos 2012 and Regulation (EU) 2026/2097.':'Se aplica doar procentului de rezistenta pe antibiotic din raportul microbiologic. Clasificarea MDR/XDR/PDR socoteste „I” mereu alaturi de R, cum cer Magiorakos 2012 si Reg. (UE) 2026/2097.')+'</div></div>'+
    (isEN?'<p class="cfg-fs12-ctxtL-mb10">Microbiological sample types used when importing CSV files from the laboratory.</p>':'<p class="cfg-fs12-ctxtL-mb10">Tipuri de probe microbiologice folosite la importul CSV din laborator.</p>')+
    // 0.21 (R3) - lista din labSampleTypesRaw() / labSampleTypesDefault() (helpers.js), aceeasi ca in fisa IAAM; inainte trei copii aici
    '<div class="tag-list">'+labSampleTypesRaw().map((t,i)=>{const nm=typeof t==='string'?t:t.name;return '<span class="tag">'+esc(nm)+'<span class="tag-x" onclick="if(!CFG.lab_sample_types)CFG.lab_sample_types=labSampleTypesDefault().slice();cfgDelete(&quot;lab_sample_types&quot;,'+i+')">&#215;</span></span>'}).join('')+'</div>'+
    '<div class="fr cfg-mt10"><div class="fg"><input id="new-lab-sample" placeholder="'+(isEN?'New lab sample type':'Tip proba laborator nou')+'"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-lab-sample\').value.trim();if(v){if(!CFG.lab_sample_types)CFG.lab_sample_types=labSampleTypesDefault().slice();CFG.lab_sample_types.push(v);saveCfg();render()}">+ '+(isEN?'Add':'Adauga')+'</button></div></div>'+
  '</div></div>'+

  // v13.45 - Antibiotice personalizate (extind lista statica ATB_LIST). Apar in IAAM + Consum ATB + Antibiograma.
  '<div class="pn" id="cfg-atb-custom"><div class="ph"><h3>'+(isEN?'Custom Antibiotics':'Antibiotice Personalizate')+'</h3></div><div class="pb">'+
    '<div class="ib inf cfg-mb10">'+(isEN?'Add antibiotics not in the standard WHO ATC list. They appear in IAAM treatment, ATB consumption (DDD/AWaRe) and Antibiogram. Fill name (required); ATC code, group, AWaRe class and DDD are optional but recommended for correct reports.':'Adauga antibiotice care nu sunt in lista standard WHO ATC (ex: Oxacilina exista deja, dar poti adauga orice altceva). Apar in Tratament IAAM, Consum ATB (DDD/AWaRe) si Antibiograma. Numele e obligatoriu; codul ATC, grupa, clasa AWaRe si DDD sunt optionale dar recomandate pentru rapoarte corecte.')+'</div>'+
    (isEN?'<table class="dt cfg-fs12"><thead><tr><th>Name</th><th class="cfg-w110">ATC code</th><th>Group</th><th class="cfg-w70">AWaRe</th><th class="cfg-w70">DDD (g)</th><th class="cfg-w40">&#215;</th></tr></thead><tbody>':'<table class="dt cfg-fs12"><thead><tr><th>Denumire</th><th class="cfg-w110">Cod ATC</th><th>Grupa</th><th class="cfg-w70">AWaRe</th><th class="cfg-w70">DDD (g)</th><th class="cfg-w40">&#215;</th></tr></thead><tbody>')+
    (CFG.custom_antibiotics||[]).map(function(c,i){
      return '<tr><td>'+esc(c.n||'')+'</td><td class="cfg-ffmonospace-fs11">'+esc(c.a||'—')+'</td><td class="cfg-fs11">'+esc(c.g||'—')+'</td>'+
      '<td class="cfg-tacenter"><span class="bdg '+(c.aw==='A'?'bdg-g':c.aw==='W'?'bdg-b':c.aw==='R'?'bdg-r':'')+' cfg-fs11">'+esc(c.aw||'X')+'</span></td>'+
      '<td class="cfg-tacenter">'+(c.ddd?esc(c.ddd):'—')+'</td>'+
      '<td class="act"><button onclick="cfgDelete(&quot;custom_antibiotics&quot;,'+i+')">'+ico('trash-2','solo')+'</button></td></tr>';
    }).join('')+
    '</tbody></table>'+
    '<div class="cfg-mt12-p12-bgbg-bd1_solid_varbrd-r8">'+
      (isEN?'<div class="cfg-fs13-b700-cneutral-mb8">'+ico('plus')+'New antibiotic</div>':'<div class="cfg-fs13-b700-cneutral-mb8">'+ico('plus')+'Antibiotic nou</div>')+
      (isEN?'<div class="fr"><div class="fg"><label>Name *</label><input id="new-atb-name" placeholder="e.g. Oxacillin"></div>':'<div class="fr"><div class="fg"><label>Denumire *</label><input id="new-atb-name" placeholder="ex: Oxacilina"></div>')+
      (isEN?'<div class="fg"><label>ATC code (optional)</label><input id="new-atb-atc" placeholder="e.g. J01CF04"></div></div>':'<div class="fg"><label>Cod ATC (optional)</label><input id="new-atb-atc" placeholder="ex: J01CF04"></div></div>')+
      (isEN?'<div class="fr"><div class="fg"><label>Group (optional)</label><input id="new-atb-grp" placeholder="e.g. Beta-lactams: Penicillins (J01C)"></div>':'<div class="fr"><div class="fg"><label>Grupa (optional)</label><input id="new-atb-grp" placeholder="ex: Beta-lactamice: Peniciline (J01C)"></div>')+
      (isEN?'<div class="fg cfg-xw130"><label>AWaRe class</label><select id="new-atb-aw"><option value="A">A (Access)</option><option value="W">W (Watch)</option><option value="R">R (Reserve)</option><option value="X" selected>X (Other/antifungal)</option></select></div>':'<div class="fg cfg-xw130"><label>Clasa AWaRe</label><select id="new-atb-aw"><option value="A">A (Access)</option><option value="W">W (Watch)</option><option value="R">R (Reserve)</option><option value="X" selected>X (Altul/antifungic)</option></select></div>')+
      (isEN?'<div class="fg cfg-xw110"><label>DDD (g, optional)</label><input type="number" id="new-atb-ddd" step="0.01" min="0" placeholder="e.g. 2"></div></div>':'<div class="fg cfg-xw110"><label>DDD (g, optional)</label><input type="number" id="new-atb-ddd" step="0.01" min="0" placeholder="ex: 2"></div></div>')+
      (isEN?'<button class="btn bp cfg-mt10" onclick="addCustomAtb()">+ Add antibiotic</button>':'<button class="btn bp cfg-mt10" onclick="addCustomAtb()">+ Adauga antibiotic</button>')+
    '</div>'+
  '</div></div>'+

  // v13.55 - antibiotice cu regim restrictionat (necesita avizare). Lista e o decizie a
  // spitalului, de aceea e goala implicit; butonul incarca sugestia WHO Reserve la cerere.
  '<div class="pn" id="cfg-atb-restricted"><div class="ph"><h3>'+(isEN?'Restricted Antibiotics':'Antibiotice cu Avizare')+'</h3></div><div class="pb">'+
    '<div class="ib inf cfg-mb10">'+(isEN?'Antibiotics that require prior approval before prescribing. They appear in Antibiotic Consumption with an approval register, and in the stewardship audit grid.':'Antibiotice care necesita avizare inainte de prescriere. Apar in modulul Consum Antibiotice cu registrul avizarilor si in grila de audit stewardship. Lista e o decizie a spitalului — o poti porni de la sugestia WHO Reserve si o ajustezi.')+'</div>'+
    ((CFG.atb_restricted||[]).length?('<table class="dt cfg-fs12"><thead><tr><th>'+(isEN?'Antibiotic':'Antibiotic')+(isEN?'</th><th class="cfg-w110">ATC code</th><th class="cfg-w80">AWaRe</th><th>':'</th><th class="cfg-w110">Cod ATC</th><th class="cfg-w80">AWaRe</th><th>')+(isEN?'Approved by':'Avizeaza')+'</th><th class="cfg-w40">&#215;</th></tr></thead><tbody>'+
      (CFG.atb_restricted||[]).map(function(x,i){
        var aw=(typeof atbAWaRe==='function'&&x.atc)?atbAWaRe(x.atc,x.name):'X';
        return '<tr><td>'+esc(x.name||'')+'</td><td class="cfg-ffmonospace-fs11">'+esc(x.atc||'—')+'</td>'+
          '<td class="cfg-tacenter"><span class="bdg '+(aw==='A'?'bdg-g':aw==='W'?'bdg-b':aw==='R'?'bdg-r':'')+' cfg-fs11">'+esc(aw)+'</span></td>'+
          '<td><input value="'+esc(x.approver||'')+'" placeholder="'+(isEN?'e.g. Infectious diseases specialist':'ex: Medic infectionist')+'" onchange="CFG.atb_restricted['+i+'].approver=this.value.trim();saveCfg()" class="cfg-w100p-p3-bd1_solid_varbrd-r4-fs11"></td>'+
          '<td class="act"><button onclick="cfgDelete(&quot;atb_restricted&quot;,'+i+')">'+ico('trash-2','solo')+'</button></td></tr>';
      }).join('')+'</tbody></table>')
      :'<div class="es"><p>'+(isEN?'No restricted antibiotics defined.':'Niciun antibiotic cu avizare definit.')+'</p></div>')+
    '<div class="cfg-mt12-p12-bgbg-bd1_solid_varbrd-r8">'+
      '<div class="cfg-fs13-b700-cneutral-mb8">'+ico('plus')+(isEN?'Add antibiotic':'Adauga antibiotic')+'</div>'+
      '<div class="fr"><div class="fg"><label>'+(isEN?'Antibiotic':'Antibiotic')+'</label><select id="new-restr-atc">'+atbOptsFlat('')+'</select></div>'+
      '<div class="fg"><label>'+(isEN?'Approved by':'Avizeaza')+'</label><input id="new-restr-apr" placeholder="'+(isEN?'e.g. Infectious diseases specialist':'ex: Medic infectionist')+'"></div></div>'+
      '<div class="cfg-dflex-g8-mt10-fwwrap">'+
        '<button class="btn bp" onclick="addRestrictedAtb()">+ '+(isEN?'Add':'Adauga')+'</button>'+
        '<button class="btn bo" onclick="loadSuggestedRestrictedAtb()" title="'+(isEN?'Load the WHO Reserve group + carbapenems as a starting point':'Incarca grupa WHO Reserve + carbapenemele ca punct de plecare')+'">'+(isEN?'Load WHO Reserve suggestion':'Incarca sugestia WHO Reserve')+'</button>'+
      '</div></div>'+
  '</div></div>'+

  // v13.57 - responsabilul IPC desemnat pe fiecare sectie (Anexa 4 din noul ordin).
  // Panou separat, NU o coloana noua in tabelul de sectii: tabelul acela are deja 5 coloane
  // si e aprobat vizual — nu il latesc pentru un camp folosit rar.
  '<div class="pn" id="cfg-ipc-resp"><div class="ph"><h3>'+(isEN?'Ward IPC Responsibles':'Responsabili IPC pe Secții')+'</h3></div><div class="pb">'+
    '<div class="ib inf cfg-mb10">'+(isEN?'The person designated in each ward to support IPC activity and to report to the IPC team. Used to pre-fill the ward report register in Documents.':'Persoana desemnata in fiecare sectie care sustine activitatea IPC si transmite rapoarte catre '+esc(_team('n'))+'. Numele completat aici pre-completeaza automat registrul de rapoarte din modulul Documente.')+'</div>'+
    ((CFG.sections||[]).length
      ?('<table class="dt cfg-fs12"><thead><tr><th>'+(isEN?'Ward / Structure':'Sectie / Structura')+'</th><th class="cfg-w230">'+(isEN?'Designated responsible':'Responsabil desemnat')+'</th><th class="cfg-w180">'+(isEN?'Role':'Functia')+'</th><th class="cfg-w150">'+(isEN?'Decision no.':'Nr. decizie')+'</th></tr></thead><tbody>'+
        (CFG.sections||[]).map(function(s,i){
          return '<tr><td>'+esc(s.name||'')+(s.code?' <span class="cfg-fs11-ctxtL">('+esc(s.code)+')</span>':'')+'</td>'+
            '<td><input value="'+esc(s.ipc_responsible||'')+'" placeholder="'+(isEN?'Name':'Nume si prenume')+'" onchange="_setSecResp('+i+',\'ipc_responsible\',this.value)" class="cfg-w100p-p3-bd1_solid_varbrd-r4-fs12"></td>'+
            '<td><input value="'+esc(s.ipc_responsible_role||'')+'" placeholder="'+(isEN?'e.g. head nurse':'ex: asistent sef')+'" onchange="_setSecResp('+i+',\'ipc_responsible_role\',this.value)" class="cfg-w100p-p3-bd1_solid_varbrd-r4-fs12"></td>'+
            '<td><input value="'+esc(s.ipc_responsible_decision||'')+'" placeholder="'+(isEN?'e.g. 45/2026':'ex: 45/2026')+'" onchange="_setSecResp('+i+',\'ipc_responsible_decision\',this.value)" class="cfg-w100p-p3-bd1_solid_varbrd-r4-fs12"></td></tr>';
        }).join('')+'</tbody></table>')
      :'<div class="es"><p>'+(isEN?'No ward defined yet.':'Nicio sectie definita inca.')+'</p></div>')+
  '</div></div>'+

    // ═══ GRUPUL 4: AUDITURI & CALITATE ═══
  '<div class="pn" id="cfg-ipc"><div class="ph"><h3>'+(isEN?'IPC Categories (Audits + SMART)':'Categorii IPC (Audituri + Obiective SMART)')+'</h3><button class="btn bo bsm" onclick="showAddIpcCat()">'+T('obj_ipc_add')+'</button></div><div class="pb">'+
    (isEN?'<div class="ib inf">IPC categories are shared between SMART Objectives and IPC Audits. Standard categories cannot be deleted, only deactivated.</div>':'<div class="ib inf">Categoriile IPC sunt partajate intre Obiective SMART si Audituri IPC. Categoriile standard nu pot fi sterse, doar dezactivate.</div>')+
    // v12.74: formular de adaugare mutat DEASUPRA tabelului (era sub, nu se vedea din cauza listei lungi)
    '<div id="ipc-cat-add-form" class="cfg-ipcadd" style="display:none">'+
      (isEN?'<div class="cfg-fs13-b700-cneutral-mb8">'+ico('plus')+'New IPC category</div>':'<div class="cfg-fs13-b700-cneutral-mb8">'+ico('plus')+'Categorie IPC noua</div>')+
      (isEN?'<div class="fr"><div class="fg"><label>Name</label><input id="ipc-new-en" placeholder="Category name"></div>':'<div class="fr"><div class="fg"><label>Denumire</label><input id="ipc-new-en" placeholder="Denumirea categoriei"></div>')+
      (isEN?'<div class="fg cfg-w80"><label>Colour</label><input class="cfg-w100p-h34-bd1_solid_varbrd-r4" type="color" id="ipc-new-color" value="#0D9488"></div></div>':'<div class="fg cfg-w80"><label>Culoare</label><input class="cfg-w100p-h34-bd1_solid_varbrd-r4" type="color" id="ipc-new-color" value="#0D9488"></div></div>')+
      '<div class="fr cfg-mt8"><div class="fg"><label>'+T('obj_ipc_sursa')+'</label><select id="ipc-new-src">'+_ipcSrcOpts+'</select></div>'+
      '<div class="fg"><label>'+T('obj_ipc_audit_type')+(isEN?'</label><input id="ipc-new-atype" placeholder="internal key of the audit grid, e.g. igm"></div></div>':'</label><input id="ipc-new-atype" placeholder="ex: igm, curatenie"></div></div>')+
      '<div class="cfg-mt10-dflex-g8">'+
        (isEN?'<button class="btn bp" onclick="saveNewIpcCat()">Save</button>':'<button class="btn bp" onclick="saveNewIpcCat()">Salveaza</button>')+
        (isEN?'<button class="btn bo" onclick="document.getElementById(\'ipc-cat-add-form\').style.display=\'none\'">Cancel</button>':'<button class="btn bo" onclick="document.getElementById(\'ipc-cat-add-form\').style.display=\'none\'">Anuleaza</button>')+
      '</div>'+
    '</div>'+
    (isEN?'<table class="dt cfg-fs12"><thead><tr><th class="cfg-w30" title="Colour">'+ico('palette','solo')+'</th><th>Name</th><th>':'<table class="dt cfg-fs12"><thead><tr><th class="cfg-w30" title="Culoare">'+ico('palette','solo')+'</th><th>Denumire</th><th>')+T('obj_ipc_sursa')+(isEN?'</th><th>Type</th><th class="cfg-w60">Active</th><th class="cfg-w50">&#215;</th></tr></thead>':'</th><th>Tip</th><th class="cfg-w60">Activ</th><th class="cfg-w50">&#215;</th></tr></thead>')+
    '<tbody>'+(CFG.ipc_categories||[]).map((c,i)=>{
      var isEN=CFG.lang==='en';var nm=isEN?(c.name_en||c.name_ro):c.name_ro;
      return '<tr>'+
      '<td><span class="cfg-catsw" style="background:'+esc(c.color||'var(--c-nodata)')+'" title="'+esc(c.color||'')+'"></span></td>'+
      ('<td>'+esc(nm||'')+'</td>')+
      '<td>'+(isEN?(_ipcSrcLbl[c.source_module]||esc(c.source_module)||'Manual'):esc(c.source_module||'Manual'))+((c.audit_type&&!c.standard)?' <span class="cfg-fs11-ctxtL">('+esc(c.audit_type)+')</span>':'')+'</td>'+
      '<td><span class="bdg '+(c.standard?'bdg-b':'bdg-g')+' cfg-fs11">'+(c.standard?T('obj_standard'):T('obj_personalizat'))+'</span></td>'+
      '<td class="cfg-tacenter"><input type="checkbox" '+(c.active!==false?'checked':'')+' onchange="CFG.ipc_categories['+i+'].active=this.checked;saveCfg();render()" style="accent-color:'+esc(c.color||'var(--c-neutral)')+'"></td>'+
      '<td class="act">'+(c.standard?'':'<button onclick="cfgDelete(&quot;ipc_categories&quot;,'+i+')">'+ico('trash-2','solo')+'</button>')+'</td></tr>'}).join('')+
    '</tbody></table>'+
  '</div></div>'+

  '<div class="pn" id="cfg-prof"><div class="ph"><h3>'+(isEN?'Professional Categories (Hand Hygiene)':'Categorii Profesionale (Audit Igien\u0103 M\u00e2ini)')+'</h3></div><div class="pb">'+
    (isEN?'<div class="ib inf">Professional categories used when filling in observation batches for the hand hygiene audit.</div>':'<div class="ib inf">Categorii profesionale folosite la completarea calupurilor de observatie pentru auditul igienei mainilor.</div>')+
    '<div class="tag-list">'+(CFG.audit_prof_categories||[]).map((c,i)=>'<span class="tag">'+esc(c)+'<span class="tag-x cfg-cinfo-mr4" onclick="renameCfgItem(\'audit_prof_categories\','+i+(isEN?',\'professional category\')" title="Rename">&#9998;</span><span class="tag-x" onclick="cfgDelete(&quot;audit_prof_categories&quot;,':',\'categoria profesionala\')" title="Redenumeste">&#9998;</span><span class="tag-x" onclick="cfgDelete(&quot;audit_prof_categories&quot;,')+i+(isEN?')" title="Delete">&#215;</span></span>':')" title="Sterge">&#215;</span></span>')).join('')+'</div>'+
    (isEN?'<div class="fr cfg-mt10"><div class="fg"><input id="new-prof-cat" placeholder="New professional category"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-prof-cat\').value.trim();if(v){if(!CFG.audit_prof_categories)CFG.audit_prof_categories=[];CFG.audit_prof_categories.push(v);saveCfg();render()}">+ Add</button></div></div>':'<div class="fr cfg-mt10"><div class="fg"><input id="new-prof-cat" placeholder="Categorie profesionala noua"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-prof-cat\').value.trim();if(v){if(!CFG.audit_prof_categories)CFG.audit_prof_categories=[];CFG.audit_prof_categories.push(v);saveCfg();render()}">+ Adauga</button></div></div>')+
  '</div></div>'+

    // ═══ GRUPUL 5: BIOCIDE ═══
  '<div class="pn" id="cfg-bio"><div class="ph"><h3>'+(isEN?'Biocide Products':'Produse Biocide')+'</h3></div><div class="pb">'+
    (isEN?'<table class="dt cfg-fs12"><thead><tr><th>Product</th><th>Manufacturer</th><th>Distributor</th><th>In stock</th><th class="cfg-w40">&#215;</th></tr></thead><tbody>':'<table class="dt cfg-fs12"><thead><tr><th>Produs</th><th>Producator</th><th>Distribuitor</th><th>In stoc</th><th class="cfg-w40">&#215;</th></tr></thead><tbody>')+
    CFG.biocide_products.map((p,i)=>{const nm=typeof p==='string'?p:(p.name||'?');
      return '<tr><td>'+esc(nm)+'</td>'+
      '<td><input value="'+esc(p.manufacturer||'')+'" onchange="CFG.biocide_products['+i+(isEN?'].manufacturer=this.value;saveCfg()" placeholder="Manufacturer" class="cfg-bd1_solid_varbrd-r4-p3_6-w100p-fs11"></td>':'].manufacturer=this.value;saveCfg()" placeholder="Producator" class="cfg-bd1_solid_varbrd-r4-p3_6-w100p-fs11"></td>')+
      '<td><input value="'+esc(p.distributor||'')+'" onchange="CFG.biocide_products['+i+(isEN?'].distributor=this.value;saveCfg()" placeholder="Distributor" class="cfg-bd1_solid_varbrd-r4-p3_6-w100p-fs11"></td>':'].distributor=this.value;saveCfg()" placeholder="Distribuitor" class="cfg-bd1_solid_varbrd-r4-p3_6-w100p-fs11"></td>')+
      '<td class="cfg-tacenter"><input type="checkbox" '+(p.in_stock?'checked':'')+' onchange="CFG.biocide_products['+i+(isEN?'].in_stock=this.checked;saveCfg()" title="Product in stock"></td>':'].in_stock=this.checked;saveCfg()" title="Produs in stoc"></td>')+
      '<td class="act"><button onclick="cfgDelete(&quot;biocide_products&quot;,'+i+')">'+ico('trash-2','solo')+'</button></td></tr>'}).join('')+
    '</tbody></table>'+
    (isEN?'<div class="fr cfg-mt10"><div class="fg"><input id="new-bio" placeholder="New biocidal product"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-bio\').value.trim();if(v){CFG.biocide_products.push({id:genId(\'bio\'),name:v,manufacturer:\'\',distributor:\'\',in_stock:true,avize:[]});saveCfg();render()}">+ Add</button></div></div>':'<div class="fr cfg-mt10"><div class="fg"><input id="new-bio" placeholder="Produs biocid nou"></div><div><button class="btn bp cfg-mt22" onclick="var v=document.getElementById(\'new-bio\').value.trim();if(v){CFG.biocide_products.push({id:genId(\'bio\'),name:v,manufacturer:\'\',distributor:\'\',in_stock:true,avize:[]});saveCfg();render()}">+ Adauga</button></div></div>')+
  '</div></div>'+

    // ═══ GRUPUL 6: DEȘEURI ═══
  '<div class="pn" id="cfg-des"><div class="ph"><h3>'+(isEN?'Waste Codes':'Coduri Deșeuri')+'</h3><span class="cfg-fs11-ctxtL-ml8">'+esc(cpv('regulations.wasteOrderFull'))+'</span></div><div class="pb">'+
    ((methodOf('wasteNationalNotes')===false)?(isEN?'<div class="ib inf cfg-mb10">Enable/disable the codes shown in the Waste module. The codes follow the European List of Waste (Decision 2000/532/EC, as amended by Decision 2014/955/EU); national rules on reporting separately collected waste are set by your competent authority.</div>':'<div class="ib inf cfg-mb10">Activeaza/dezactiveaza codurile care apar in modulul Deseuri. Codurile urmeaza Lista europeana a deseurilor (Decizia 2000/532/CE, modificata prin Decizia 2014/955/UE); regulile nationale de raportare a deseurilor colectate separat le stabileste autoritatea competenta.</div>'):
    (isEN?'<div class="ib inf cfg-mb10">Enable/disable the codes shown in the Waste module. Codes 18 01 08* and 18 01 09 — quantities of medicines collected from the public are reported separately to ':'<div class="ib inf cfg-mb10">Activeaza/dezactiveaza codurile care apar in modulul Deseuri. Codurile 18 01 08* si 18 01 09 — cantitatile de medicamente de la populatie se raporteaza separat catre ')+esc(cpv('authorities.publicHealthDir'))+(isEN?' under Instruction no. 6.226/2024 and Decision 2014/955/EU.</div>':' conform Instructiunii nr. 6.226/2024 si Deciziei 2014/955/UE.</div>'))+
    (isEN?'<table class="dt"><thead><tr><th class="cfg-w50">Active</th><th class="cfg-mw90">Code</th><th>Name</th><th class="cfg-mw100">Category</th><th class="cfg-mw60">Type</th><th class="cfg-mw50">&#215;</th></tr></thead>':'<table class="dt"><thead><tr><th class="cfg-w50">Activ</th><th class="cfg-mw90">Cod</th><th>Denumire</th><th class="cfg-mw100">Categorie</th><th class="cfg-mw60">Tip</th><th class="cfg-mw50">&#215;</th></tr></thead>')+
    '<tbody>'+CFG.waste_codes.map((w,i)=>{
      var catSt=w.category==='periculos'?'background:var(--c-warn-bg);color:var(--c-warn-ink)':'background:var(--c-neutral-bg);color:var(--c-neutral)';   // 0.32: o clasificare, nu o stare; periculosul ramane marcat
      var catLabel=isEN?(w.category==='periculos'?'Hazardous':w.category==='reciclabil'?'Recyclable':'Non-hazardous'):(w.category==='periculos'?'Periculos':w.category==='reciclabil'?'Reciclabil':'Nepericulos');
      return '<tr style="'+(w.active===false?'opacity:.5':'')+'">'+
      '<td class="cfg-tacenter"><input type="checkbox" '+(w.active!==false?'checked':'')+' onchange="CFG.waste_codes['+i+'].active=this.checked;saveCfg();render()" class="cfg-acceinfo-w16-h16"></td>'+
      '<td>'+(w.standard?'<strong>'+esc(w.code)+'</strong>':'<input value="'+esc(w.code)+'" onchange="CFG.waste_codes['+i+'].code=this.value;CFG.waste_codes['+i+'].dangerous=CFG.waste_codes['+i+'].category===\'periculos\'" class="cfg-bd1_solid_varbrd-r4-p4-w100p-fs12">')+'</td>'+
      '<td>'+(w.standard?'<span class="cfg-fs12">'+esc(w.name)+'</span>':'<input value="'+esc(w.name)+'" onchange="CFG.waste_codes['+i+'].name=this.value" class="cfg-bd1_solid_varbrd-r4-p4-w100p-fs12">')+'</td>'+
      '<td>'+(w.standard?'<span class="cfg-wcat" style="'+catSt+'">'+catLabel+'</span>':'<select onchange="CFG.waste_codes['+i+'].category=this.value;CFG.waste_codes['+i+'].dangerous=this.value===\'periculos\'" class="cfg-bd1_solid_varbrd-r4-p4-fs12"><option value="periculos"'+(w.category==='periculos'?' selected':'')+(isEN?'>Hazardous</option><option value="nepericulos"':'>Periculos</option><option value="nepericulos"')+(w.category==='nepericulos'?' selected':'')+(isEN?'>Non-hazardous</option><option value="reciclabil"':'>Nepericulos</option><option value="reciclabil"')+(w.category==='reciclabil'?' selected':'')+(isEN?'>Recyclable</option></select>':'>Reciclabil</option></select>'))+'</td>'+
      '<td>'+(w.standard?'<span class="cfg-dinlineblock-p2_6-r10-fs11-bgneutral">Standard</span>':'<span class="cfg-fs11-ctxtL">Custom</span>')+'</td>'+
      '<td class="act">'+(w.standard?'':'<button onclick="cfgDelete(&quot;waste_codes&quot;,'+i+')" title="'+T('btn_delete')+'">'+ico('trash-2','solo')+'</button>')+'</td></tr>'}).join('')+'</tbody></table>'+
    '<div class="fr cfg-mt10-g6-fwwrap-aiflexend">'+
      (isEN?'<div class="fg cfg-mw100-xw120"><label class="cfg-fs11">Code</label><input class="cfg-bd1_solid_varbrd-r4-p5-fs12-w100p" id="new-wc-code" placeholder="e.g. 18 01 99"></div>':'<div class="fg cfg-mw100-xw120"><label class="cfg-fs11">Cod</label><input class="cfg-bd1_solid_varbrd-r4-p5-fs12-w100p" id="new-wc-code" placeholder="ex: 18 01 99"></div>')+
      (isEN?'<div class="fg cfg-f1-mw200"><label class="cfg-fs11">Name</label><input class="cfg-bd1_solid_varbrd-r4-p5-fs12-w100p" id="new-wc-name" placeholder="Waste code name"></div>':'<div class="fg cfg-f1-mw200"><label class="cfg-fs11">Denumire</label><input class="cfg-bd1_solid_varbrd-r4-p5-fs12-w100p" id="new-wc-name" placeholder="Denumire cod deseu"></div>')+
      (isEN?'<div class="fg cfg-mw120-xw140"><label class="cfg-fs11">Category</label><select class="cfg-bd1_solid_varbrd-r4-p5-fs12-w100p" id="new-wc-cat"><option value="periculos">Hazardous</option><option value="nepericulos" selected>Non-hazardous</option><option value="reciclabil">Recyclable</option></select></div>':'<div class="fg cfg-mw120-xw140"><label class="cfg-fs11">Categorie</label><select class="cfg-bd1_solid_varbrd-r4-p5-fs12-w100p" id="new-wc-cat"><option value="periculos">Periculos</option><option value="nepericulos" selected>Nepericulos</option><option value="reciclabil">Reciclabil</option></select></div>')+
      (isEN?'<div><button class="btn bp cfg-wsnowrap" onclick="var c=document.getElementById(\'new-wc-code\').value.trim(),n=document.getElementById(\'new-wc-name\').value.trim(),cat=document.getElementById(\'new-wc-cat\').value;if(!c||!n){alert(\'Fill in the code and the name\');return}CFG.waste_codes.push({id:genId(\'waste\'),code:c,name:n,category:cat,dangerous:cat===\'periculos\',standard:false});saveCfg();render()">+ Add code</button></div>':'<div><button class="btn bp cfg-wsnowrap" onclick="var c=document.getElementById(\'new-wc-code\').value.trim(),n=document.getElementById(\'new-wc-name\').value.trim(),cat=document.getElementById(\'new-wc-cat\').value;if(!c||!n){alert(\'Completeaza codul si denumirea\');return}CFG.waste_codes.push({id:genId(\'waste\'),code:c,name:n,category:cat,dangerous:cat===\'periculos\',standard:false});saveCfg();render()">+ Adauga cod</button></div>')+
    '</div>'+
    '<button class="btn bp cfg-mt10" onclick="saveCfg();alert(\''+_M('Salvat!')+(isEN?'\')">Save</button>':'\')">Salveaza</button>')+
  '</div></div>';

  } else if(_cfgTab==='pref'){   // 1.2 (PLAN_TEME): fila Preferinte, despartita din „Date & Backup” la cererea userului (15.12.2026)
  h+=_cfgAspectCard(isEN)+   // 1.2 (PLAN_TEME): tema de culori, meniul, modul
  // ── Format Data & Limba ──
  (isEN?'<div class="pn" id="cfg-lang"><div class="ph"><h3>Date Format and Language</h3></div><div class="pb">':'<div class="pn" id="cfg-lang"><div class="ph"><h3>Format Data si Limba</h3></div><div class="pb">')+
    (isEN?'<div class="fr"><div class="fg"><label>Date format</label><select id="c-datefmt"><option value="dd.mm.yyyy"':'<div class="fr"><div class="fg"><label>Format data</label><select id="c-datefmt"><option value="dd.mm.yyyy"')+((CFG.dateFormat||'dd.mm.yyyy')==='dd.mm.yyyy'?' selected':'')+'>dd.mm.yyyy (RO)</option><option value="dd/mm/yyyy"'+((CFG.dateFormat)==='dd/mm/yyyy'?' selected':'')+'>dd/mm/yyyy</option><option value="mm/dd/yyyy"'+((CFG.dateFormat)==='mm/dd/yyyy'?' selected':'')+'>mm/dd/yyyy (US)</option><option value="yyyy-mm-dd"'+((CFG.dateFormat)==='yyyy-mm-dd'?' selected':'')+'>yyyy-mm-dd (ISO)</option></select></div>'+
    (isEN?'<div class="fg"><label>Interface language</label><select id="c-lang" onchange="CFG.lang=this.value;saveCfg();render()"><option value="ro"':'<div class="fg"><label>Limba interfata</label><select id="c-lang" onchange="CFG.lang=this.value;saveCfg();render()"><option value="ro"')+(CFG.lang!=='en'?' selected':'')+(isEN?'>Romanian (RO)</option><option value="en"':'>Romana (RO)</option><option value="en"')+(CFG.lang==='en'?' selected':'')+'>English (EN)</option></select></div></div>'+
    (isEN?'<button class="btn bp cfg-mt8" onclick="saveCfgForm()">Save</button>':'<button class="btn bp cfg-mt8" onclick="saveCfgForm()">Salveaza</button>')+
    (isEN?'<details class="cfg-mt12"><summary class="cfg-fs12-ctxtL-curpointer"><strong>About the date format in the calendar picker</strong></summary>':'<details class="cfg-mt12"><summary class="cfg-fs12-ctxtL-curpointer"><strong>Informatii despre formatul datelor in calendar picker</strong></summary>')+
    (isEN?'<div class="ib inf cfg-mt8-fs11"><span><strong>Where the format applies:</strong> tables, Word reports, the preview under date fields in forms.<br>':'<div class="ib inf cfg-mt8-fs11"><span><strong>Unde se aplica formatul:</strong> tabele, rapoarte Word, preview sub campurile de data din formulare.<br>')+
    (isEN?'<strong>Calendar fields</strong> (date picker) in forms show the format set by the browser/operating system — it cannot be controlled from the app.<br><br>':'<strong>Campurile de tip calendar</strong> (date picker) din formulare afiseaza formatul setat de browser/sistemul de operare — nu poate fi controlat din aplicatie.<br><br>')+
    (isEN?'<strong>Method 1 — Chrome:</strong> Settings \u2192 Languages \u2192 Add English (United Kingdom) for DD/MM/YYYY or English (United States) for MM/DD/YYYY \u2192 Display Google Chrome in this language.<br>':'<strong>Metoda 1 — Chrome:</strong> Setari \u2192 Limbi \u2192 Adauga English (United Kingdom) pentru DD/MM/YYYY sau English (United States) pentru MM/DD/YYYY \u2192 Afiseaza Chrome in aceasta limba.<br>')+
    (isEN?'<strong>Method 2 — Windows:</strong> Settings \u2192 Time &amp; Language \u2192 Region \u2192 Regional format \u2192 choose the format you want.</span></div></details>':'<strong>Metoda 2 — Windows:</strong> Settings \u2192 Time &amp; Language \u2192 Region \u2192 Regional format \u2192 alege formatul dorit.</span></div></details>')+
  '</div></div>';

  } else if(_cfgTab==='date'){   // Fisiere si backup: sincronizarea, backup-ul, locatia fisierului, atasamentele, stergerea
  h+=
  // ── Sincronizare ──
  (isEN?'<div class="pn" id="cfg-sync"><div class="ph"><h3>JSON File Sync</h3></div><div class="pb">':'<div class="pn" id="cfg-sync"><div class="ph"><h3>Sincronizare Fisier JSON</h3></div><div class="pb">')+
    '<div class="ib '+(_fileHandle?'suc':'wrn')+' cfg-mb12-fs13"><span>'+
    (_fileHandle?(isEN?icoDot('ok')+'<strong>Connected:</strong> ':icoDot('ok')+'<strong>Conectat:</strong> ')+esc(_fileHandle.name)+(isEN?' — saved automatically after every change':' — salvare automata la fiecare modificare'):
    CFG.sync_file_name?(isEN?icoDot('warn')+'<strong>Temporarily disconnected:</strong> ':icoDot('warn')+'<strong>Deconectat temporar:</strong> ')+esc(CFG.sync_file_name)+(isEN?' — press "Reconnect" or click the yellow pill in the toolbar':' — apasa "Reconecteaza" sau click pe pill-ul galben din toolbar'):
    (isEN?icoDot('alarm')+'<strong>Not connected</strong> — data is saved only in the browser (IndexedDB)':icoDot('alarm')+'<strong>Neconectat</strong> — datele se salveaza doar in browser (IndexedDB)'))+'</span></div>'+
    '<div class="cfg-dflex-g8-fwwrap">'+
      (isEN?'<button class="btn bp" onclick="syncReadFile()">'+ico('folder-open')+'Reconnect to an existing file</button>':'<button class="btn bp" onclick="syncReadFile()">'+ico('folder-open')+'Reconecteaza la fisier existent</button>')+
      (isEN?'<button class="btn bo" onclick="syncPickFile()">'+ico('save')+'Connect a new file</button>':'<button class="btn bo" onclick="syncPickFile()">'+ico('save')+'Conecteaza fisier nou</button>')+
      (_fileHandle?(isEN?'<button class="btn bo" onclick="disconnectSync()">'+ico('unlink')+'Disconnect</button>':'<button class="btn bo" onclick="disconnectSync()">'+ico('unlink')+'Deconecteaza</button>'):'')+
    '</div>'+
    (_fileHandle?(isEN?'<div class="fr cfg-mt12"><div class="fg"><label>Sync check interval</label><select id="c-sync-interval" onchange="CFG.sync_poll_interval=+this.value;saveCfg();startSyncPoll()">':'<div class="fr cfg-mt12"><div class="fg"><label>Interval verificare sincronizare</label><select id="c-sync-interval" onchange="CFG.sync_poll_interval=+this.value;saveCfg();startSyncPoll()">')+
      '<option value="15"'+((CFG.sync_poll_interval||30)===15?' selected':'')+(isEN?'>15 sec (fast)</option>':'>15 sec (rapid)</option>')+
      '<option value="30"'+((CFG.sync_poll_interval||30)===30?' selected':'')+(isEN?'>30 sec (recommended)</option>':'>30 sec (recomandat)</option>')+
      '<option value="60"'+((CFG.sync_poll_interval||30)===60?' selected':'')+(isEN?'>1 minute</option>':'>1 minut</option>')+
      '<option value="120"'+((CFG.sync_poll_interval||30)===120?' selected':'')+(isEN?'>2 minutes</option>':'>2 minute</option>')+
      '<option value="0"'+((CFG.sync_poll_interval||30)===0?' selected':'')+(isEN?'>Off (manual only)</option>':'>Dezactivat (doar manual)</option>')+
    (isEN?'</select><span class="cfg-fs11-ctxtL-ml6">How often to check whether a colleague has changed the file</span></div></div>':'</select><span class="cfg-fs11-ctxtL-ml6">Cat de des verifica daca colega a modificat fisierul</span></div></div>')+
    '<div class="cfg-mt12"><button class="btn bo" onclick="showSyncLog()">'+ico('clipboard-list')+(CFG.lang==='en'?'Sync History':'Istoric sincronizari')+' ('+(CFG.sync_log?CFG.sync_log.length:0)+')</button></div>':'')+
  '</div></div>'+
  // ── Backup ──
  (isEN?'<div class="pn" id="cfg-bkp"><div class="ph"><h3>Manual Backup</h3></div><div class="pb">':'<div class="pn" id="cfg-bkp"><div class="ph"><h3>Backup Manual</h3></div><div class="pb">')+
    (CFG.last_backup?(isEN?'<div class="cfg-fs12-ctxtL-mb10">Last backup: <strong>':'<div class="cfg-fs12-ctxtL-mb10">Ultimul backup: <strong>')+esc(fmtDate(CFG.last_backup.slice(0,10)))+' '+esc(CFG.last_backup.slice(11,16))+'</strong></div>':'')+
    '<div class="cfg-dflex-g8-mb12-fwwrap">'+
      (isEN?'<button class="btn bw" onclick="expAll()">'+ico('download')+'Download a backup</button>':'<button class="btn bw" onclick="expAll()">'+ico('download')+'Descarca un backup</button>')+
      (isEN?'<button class="btn bo" onclick="impAll()">'+ico('folder')+'Load a backup</button>':'<button class="btn bo" onclick="impAll()">'+ico('folder')+'Incarca un backup</button>')+
      '<div class="cfg-flex100p-mt6-fs12-ctxtL" id="cfg-autobk"></div>'+
    '</div>'+
    (isEN?'<div class="fr"><div class="fg"><label>Backup reminder (days)</label><input type="number" id="c-bkpint" value="':'<div class="fr"><div class="fg"><label>Reminder backup (zile)</label><input type="number" id="c-bkpint" value="')+esc(CFG.backup_interval_days||7)+(isEN?'" min="1" max="90" class="cfg-w80" onchange="CFG.backup_interval_days=+this.value||7;saveCfg()"><span class="cfg-fs11-ctxtL-ml6">You get a notification if you have not made a backup within this interval</span></div></div>':'" min="1" max="90" class="cfg-w80" onchange="CFG.backup_interval_days=+this.value||7;saveCfg()"><span class="cfg-fs11-ctxtL-ml6">Primesti notificare daca nu ai facut backup in acest interval</span></div></div>')+
  '</div></div>'+

  // ── File Location Config ──
  '<div class="pn" id="cfg-loc"><div class="ph"><h3>'+T('sync_locatie_fisier')+'</h3></div><div class="pb">'+
    '<div class="cfg-dflex-flexcolumn-g8">'+
    '<label class="cfg-dflex-aicenter-g8-curpointer-p10_12"><input type="radio" name="cfg-floc" value="local"'+(CFG.file_location==='local'?' checked':'')+' onchange="saveFileLocationCfg(this.value)" class="cfg-acceneutral"> '+T('sync_doar_pc')+'</label>'+
    '<label class="cfg-dflex-aicenter-g8-curpointer-p10_12"><input type="radio" name="cfg-floc" value="cloud"'+(CFG.file_location==='cloud'?' checked':'')+' onchange="saveFileLocationCfg(this.value)" class="cfg-acceneutral"> '+T('sync_cloud')+'</label>'+
    '<label class="cfg-dflex-aicenter-g8-curpointer-p10_12"><input type="radio" name="cfg-floc" value="unknown"'+(CFG.file_location==='unknown'?' checked':'')+' onchange="saveFileLocationCfg(this.value)" class="cfg-acceneutral"> '+T('sync_nu_stiu')+'</label>'+
    '</div>'+
    '<div class="cfg-mt12"><button class="btn bp" onclick="var v=document.querySelector(\'input[name=cfg-floc]:checked\');if(v){saveFileLocationCfg(v.value);showToast(\''+_M('Salvat!')+(isEN?'\')}">Save</button></div>':'\')}">Salveaza</button></div>')+
    '<p class="cfg-fs11-ctxtL-mt8">'+T('sync_nota_cloud')+'</p>'+
  '</div></div>'+

  // ── Attachment Storage Config ──
  (isEN?'<div class="pn" id="cfg-att"><div class="ph"><h3>Attachment Storage</h3></div><div class="pb">':'<div class="pn" id="cfg-att"><div class="ph"><h3>Stocare Atasamente</h3></div><div class="pb">')+
    (_attDirHandle?
      (isEN?'<div class="ib suc"><span>'+ico('folder')+'Attachments folder: <strong>':'<div class="ib suc"><span>'+ico('folder')+'Folder atasamente: <strong>')+esc(_attDirHandle.name||CFG.att_dir_name||'—')+'</strong></span></div>':
      (isEN?'<div class="ib wrn">'+ico('triangle-alert')+'No folder selected — attachments are saved in the database (slower for large files).</div>':'<div class="ib wrn">'+ico('triangle-alert')+'Niciun folder selectat — atasamentele se salveaza in baza de date (mai lent pentru fisiere mari).</div>'))+
    '<div class="cfg-dflex-g8-mt10-fwwrap">'+
      '<button class="btn bp" onclick="pickAttDir()">'+ico('folder')+ (_attDirHandle?(isEN?'Change folder':'Schimba folder'):(isEN?'Choose attachments folder':'Alege folder atasamente'))+'</button>'+
      (isEN?'<button class="btn bo" onclick="migrateAttachmentsToDisk()" id="btn-migrate-att">'+ico('refresh-cw')+'Move attachments to the folder</button>':'<button class="btn bo" onclick="migrateAttachmentsToDisk()" id="btn-migrate-att">'+ico('refresh-cw')+'Muta atasamentele in folder</button>')+
    '</div>'+
    (isEN?'<p class="cfg-fs11-ctxtL-mt8">Large attachments (PDF, images) are saved directly on disk for best performance. They are re-included automatically in the JSON backup.</p>':'<p class="cfg-fs11-ctxtL-mt8">Atasamentele mari (PDF, imagini) sunt salvate direct pe disc pentru performanta optima. La backup JSON, sunt reintegrate automat.</p>')+
  '</div></div>'+

  // ── Stergere Date ──
  (isEN?'<div class="pn"><div class="ph"><h3 onclick="if(event.ctrlKey){document.getElementById(\'cfg-reset-full\').style.display=\'block\'}" class="cfg-curdefault" title="Ctrl+click for advanced options">Delete Data</h3></div><div class="pb">':'<div class="pn"><div class="ph"><h3 onclick="if(event.ctrlKey){document.getElementById(\'cfg-reset-full\').style.display=\'block\'}" class="cfg-curdefault" title="Ctrl+click pentru optiuni avansate">Stergere Date</h3></div><div class="pb">')+
    (isEN?'<div class="ib wrn">These actions are irreversible. Make a backup first!</div>':'<div class="ib wrn">Actiunile sunt ireversibile. Fa backup inainte!</div>')+
    '<div class="bg">'+
      (isEN?'<button class="btn btn-danger" onclick="_cfgWipeStore(\'iaam\',\'Delete all HAI records?\')">Delete all HAI data</button>':'<button class="btn btn-danger" onclick="_cfgWipeStore(\'iaam\',\'Stergi toate IAAM?\')">Sterge toate datele IAAM</button>')+   /* v0.9 - eticheta spune ce face */
      (isEN?'<button class="btn btn-danger" onclick="_cfgWipeStore(\'autocontrol\',\'Delete all quality control records?\')">Delete all quality control data</button>':'<button class="btn btn-danger" onclick="_cfgWipeStore(\'autocontrol\',\'Stergi autocontrolul?\')">Sterge tot autocontrolul</button>')+
      (isEN?'<button class="btn btn-danger" onclick="_cfgWipeStore(\'deseuri\',\'Delete all waste records?\')">Delete all waste data</button>':'<button class="btn btn-danger" onclick="_cfgWipeStore(\'deseuri\',\'Stergi deseurile?\')">Sterge toate datele de deseuri</button>')+
      (isEN?'<button class="btn btn-danger" onclick="_cfgWipeStore(\'biocide\',\'Delete all biocide records?\')">Delete all biocide data</button>':'<button class="btn btn-danger" onclick="_cfgWipeStore(\'biocide\',\'Stergi biocidele?\')">Sterge toate datele de biocide</button>')+
    '</div>'+
    '<div id="cfg-reset-full" class="cfg-resetfull" style="display:none">'+
      (isEN?'<div class="ib wrn cfg-bordalarm-bgalarmbg">'+ico('triangle-alert')+'Test zone — destructive actions!</div>':'<div class="ib wrn cfg-bordalarm-bgalarmbg">'+ico('triangle-alert')+'Zona de testare — actiuni distructive!</div>')+
      (isEN?'<button class="btn btn-danger cfg-mt8" onclick="fullReset()">'+ico('refresh-cw')+'Delete all application data</button>':'<button class="btn btn-danger cfg-mt8" onclick="fullReset()">'+ico('refresh-cw')+'Sterge toate datele aplicatiei</button>')+
    '</div>'+
  '</div></div>'+

  // ── Setup & Rerun ──
  '<div class="pn"><div class="pb cfg-tacenter">'+
    (isEN?'<button class="btn bo" onclick="rerunWizard()">'+ico('refresh-cw')+'Run initial setup again</button>':'<button class="btn bo" onclick="rerunWizard()">'+ico('refresh-cw')+'Reia configurarea initiala</button>')+
  '</div></div>';

  } else if(_cfgTab==='tara'){
  // 0.28 (3) - ciorna se ia din profilul salvat la deschiderea cardului; o redesenare cu cardul deschis (sincronizare, import) o pastreaza
  if(!_cpDraft||!_cpWasOpen||(!_cpDirty&&(_cpSaved()._modifiedAt||'')!==(_cpBase||'')))_cpTakeDraft();
  h+=_cfgCpCard(isEN);
  } else if(_cfgTab==='ai'){
  h+=
  (isEN?'<div class="pn" id="cfg-ai"><div class="ph"><h3>AI Settings (Intelligent Analysis)</h3></div><div class="pb">':'<div class="pn" id="cfg-ai"><div class="ph"><h3>Configurare AI (Analiza Inteligenta)</h3></div><div class="pb">')+
    // 0.20 (R2 §1.16) - nota se scrie din anonymizeForAI (aiDataNote), nu de mana; inainte spunea ca pleaca initialele si data nasterii
    '<div class="ib suc">'+ico('lock')+(isEN?'DATA PROTECTION: ':'PROTECTIA DATELOR: ')+esc(aiDataNote(isEN))+'</div>'+
    (isEN?'<div class="fg"><label>AI provider</label><select id="c-aiprov" onchange="showAiFields()">':'<div class="fg"><label>Provider AI</label><select id="c-aiprov" onchange="showAiFields()">')+
      (isEN?'<option value="">— No AI (heuristic analysis only) —</option>':'<option value="">— Fara AI (doar analiza heuristica) —</option>')+
      '<option value="gemini"'+(CFG.ai_provider==='gemini'?' selected':'')+(isEN?'>Google Gemini (FREE — recommended)</option>':'>Google Gemini (GRATUIT — recomandat)</option>')+
      '<option value="anthropic"'+(CFG.ai_provider==='anthropic'?' selected':'')+'>Claude (Anthropic)</option>'+
      '<option value="openai"'+(CFG.ai_provider==='openai'?' selected':'')+'>ChatGPT (OpenAI)</option>'+
      '<option value="ollama"'+(CFG.ai_provider==='ollama'?' selected':'')+(isEN?'>Ollama (100% local, FREE)</option>':'>Ollama (100% local, GRATUIT)</option>')+
      '<option value="custom"'+(CFG.ai_provider==='custom'?' selected':'')+(isEN?'>OpenAI-compatible (custom URL)</option>':'>OpenAI-compatible (URL custom)</option>')+
    '</select></div>'+
    '<div id="ai-fields"></div>'+
    (isEN?'<div class="cfg-dflex-g8-mt10"><button class="btn bp" onclick="saveAiCfg()">Save</button>':'<div class="cfg-dflex-g8-mt10"><button class="btn bp" onclick="saveAiCfg()">Salveaza</button>')+
    (isEN?'<button class="btn bo" onclick="testAiConnection()">Test connection</button></div>':'<button class="btn bo" onclick="testAiConnection()">Testeaza conexiunea</button></div>')+
  '</div></div>';
  }

  el.innerHTML=h;
  setTimeout(function(){if(typeof _cfgListAutoBackups==='function')_cfgListAutoBackups()},0);   // v13.96 (G-42)
  if(_cfgTab==='ai')setTimeout(showAiFields,50);
  if(_cfgTab==='dateintro')setTimeout(function(){_setupCfgIntroGroups();_setupCfgIntroCollapse()},0);
}

// v13.35 - colaps runtime pentru toate sectiunile din tab-ul "Introducere date".
// Default toate inchise; state persist in window._cfgIntroOpen (sesiune).
// Click pe h3 (sau chevron) toggleaza. Click pe butoane din header NU toggleaza (sunt sibling cu h3, click pe ele nu propaga la h3).
// Quick-link <a href="#cfg-XYZ"> expandeaza tinta inainte de scroll.
function _setupCfgIntroCollapse(){
  if(!window._cfgIntroOpen)window._cfgIntroOpen={};
  var pns=document.querySelectorAll('.pn[id^="cfg-"]');
  pns.forEach(function(pn){
    var id=pn.id;
    // Skip cele din alt tab (cfg-info, cfg-pers, cfg-sec-* sunt in tab "spital", cfg-lang/sync/bkp/loc/att in "date", cfg-ai in "ai")
    if(['cfg-info','cfg-pers','cfg-sec-sp','cfg-sec-spzi','cfg-sec-am','cfg-aspect','cfg-lang','cfg-sync','cfg-bkp','cfg-loc','cfg-att','cfg-ai'].indexOf(id)>=0)return;
    if(!window._cfgIntroOpen[id])pn.classList.add('pn-collapsed');
    var h3=pn.querySelector(':scope > .ph > h3');
    if(h3 && !h3.dataset.collapseWired){
      h3.dataset.collapseWired='1';
      h3.style.cursor='pointer';
      h3.style.userSelect='none';
      // Adauga chevron daca nu exista
      if(!h3.querySelector('.pn-chev')){
        var chev=document.createElement('span');
        chev.className='pn-chev cfg-chev';   // D5b: asezarea si culoarea pe regula #app-mn .pn-chev.cfg-chev (in locul cssText)
        chev.innerHTML=ico('chevron-right','solo');
        h3.insertBefore(chev,h3.firstChild);
      }
      h3.addEventListener('click',function(){_toggleCfgPn(id)});
    }
  });
}
function _toggleCfgPn(id){
  var pn=document.getElementById(id);if(!pn)return;
  if(!window._cfgIntroOpen)window._cfgIntroOpen={};
  if(pn.classList.contains('pn-collapsed')){
    pn.classList.remove('pn-collapsed');
    window._cfgIntroOpen[id]=true;
  }else{
    pn.classList.add('pn-collapsed');
    window._cfgIntroOpen[id]=false;
  }
  _dtxSchedule();   // tabelul din card are marime abia acum
}
// Quick-link → expand target inainte de scroll
if(typeof window!=='undefined' && !window._cfgQuickLinkWired){
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[href^="#cfg-"]');if(!a)return;
    var id=a.getAttribute('href').slice(1);
    var pn=document.getElementById(id);
    if(pn && pn.classList.contains('pn-collapsed')){_toggleCfgPn(id)}
  },true);
  window._cfgQuickLinkWired=true;
}

function _autoCode(name,isCabinet){
  if(!name)return '';
  // Remove "Cab. " prefix for cabinet code generation
  var n=name.replace(/^Cab\.\s*/i,'').trim();
  if(!n)return isCabinet?'AMB':'';
  // Common abbreviations
  var abbr={'Medicina Interna':'INT','Chirurgie Generala':'CHIRGEN','Obstetrica-Ginecologie':'OG','Obstetrica Ginecologie':'OG',
    'Pediatrie':'PED','Ortopedie si Traumatologie':'ORTO','Neurologie':'NEURO','Oftalmologie':'OFT','Dermatovenerologie':'DER',
    'Neonatologie':'NN','Cardiologie':'CARD','Psihiatrie':'PSIH','Urologie':'URO','Gastroenterologie':'GASTRO',
    'Medicina Muncii':'MM','Chirurgie Pediatrica':'CHIRPED','Boli Cronice':'CRO','O.R.L.':'ORL','A.T.I.':'ATI',
    'R.M.F.B.':'RMFB','U.P.U./C.P.U.':'UPU','Bloc Operator':'BO','Bloc Alimentar':'BALIM','TESA':'TESA',
    'Laborator Analize Medicale':'LAB','Sterilizare':'STER','Farmacie':'FAR','Spalatorie':'SPAL'};
  var code=abbr[n];
  if(!code){
    // Generate from first letters of words, max 4 chars
    var words=n.replace(/[.\-\/()]/g,' ').split(/\s+/).filter(w=>w.length>1&&!['si','de','din','la','cu','sau'].includes(w.toLowerCase()));
    if(words.length===1)code=words[0].substring(0,3).toUpperCase();
    else code=words.map(w=>w[0]).join('').toUpperCase().substring(0,4);
  }
  return isCabinet?'AMB'+code:code;
}
function autoGenCode(secIdx){
  var s=CFG.sections[secIdx];if(!s)return;
  var isCab=s.type==='cabinet';
  var newCode=_autoCode(s.name,isCab);
  // Check uniqueness — append number if duplicate
  var existing=CFG.sections.filter((x,i)=>i!==secIdx&&x.code===newCode);
  if(existing.length>0){var n=2;while(CFG.sections.some((x,i)=>i!==secIdx&&x.code===newCode+n))n++;newCode=newCode+n}
  s.code=newCode;saveCfg();render();
}
function addSection(kind){
  if(kind==='ambulatoriu'){
    CFG.sections.push({id:genId('sec'),name:'Cab. ',beds:0,code:'AMB',type:'cabinet',bed_periods:[]});
  } else if(kind==='spitalizare_zi'){
    // v13.26 - tip explicit spitalizare_zi
    CFG.sections.push({id:genId('sec'),name:'',beds:0,code:'SPZ',type:'spitalizare_zi',bed_periods:[]});
  } else {
    CFG.sections.push({id:genId('sec'),name:'',beds:0,code:'',type:'sectie',bed_periods:[]});
  }
  saveCfg();render();
}
// 0.27 (4) - resetul complet sterge tot ce tine aplicatia in acest browser: baza, baza cu legaturile spre fisierul de sincronizare
// si spre folderul de atasamente (aplicatia le uita) si toate cheile ei din localStorage si sessionStorage (prefixul editiei, LSP:
// cheia AI, jurnalul local, preferintele, marcajele migrarilor). Nu atinge fisierul de sincronizare, calculatoarele colegilor,
// backup-urile descarcate, fisierele atasate de pe disc, cheile altei editii (alt prefix) si copia aplicatiei pentru lucru offline.
// Inainte: stergea doar baza (fara sa astepte) si cheia had_data; cu fisierul conectat, datele reveneau la prima sincronizare.
// chei scrise fara prefix de versiunile vechi (iaam_last_section, pana la 0.27): se sterg si ele
var LS_LEGACY_KEYS=['iaam_last_section'];
function _lsWipe(st){try{var ks=[];for(var i=0;i<st.length;i++){var k=st.key(i);if(k&&(k.indexOf(LSP)===0||LS_LEGACY_KEYS.indexOf(k)>=0))ks.push(k)}ks.forEach(function(k){st.removeItem(k)});return ks.length}catch(e){return 0}}
function _idbDelete(name,onBlocked){return new Promise(function(ok,no){var r=indexedDB.deleteDatabase(name);r.onsuccess=function(){ok(true)};r.onerror=function(){no(r.error)};r.onblocked=function(){if(onBlocked)onBlocked(name)}})}
var _resetting=false;
async function fullReset(){
  var isEN=CFG.lang==='en';
  if(!confirm(isEN?'Really delete ALL data in this browser? This action is IRREVERSIBLE.\n\nDeleted: the database, the AI key, the local activity log, the preferences and the link to the synchronisation file and to the attachments folder.\nKept: the synchronisation file itself, the data on colleagues\' computers, downloaded backups and the attachment files on disk.':'Sigur vrei sa stergi TOATE datele din acest browser? Actiunea este ireversibila.\n\nSe sterg: baza de date, cheia AI, jurnalul local, preferintele si legatura cu fisierul de sincronizare si cu folderul de atasamente.\nRaman: fisierul de sincronizare, datele de pe calculatoarele colegilor, backup-urile descarcate si fisierele atasate de pe disc.'))return;
  if(!confirm(isEN?'Confirm again — ALL data will be lost permanently!':'Confirma din nou — TOATE datele vor fi pierdute definitiv!'))return;
  _resetting=true;
  // nimic nu mai scrie dupa acest punct: fara sondaj, fara scriere amanata in fisier, fara legaturi
  try{if(typeof stopSyncPoll==='function')stopSyncPoll();if(typeof _syncTimer!=='undefined'&&_syncTimer){clearTimeout(_syncTimer);_syncTimer=null}}catch(e){}
  _fileHandle=null;try{_attDirHandle=null}catch(e){}
  _lsWipe(localStorage);_lsWipe(sessionStorage);
  var anuntat=false;
  var blocat=function(){if(anuntat)return;anuntat=true;
    alert(isEN?'Another window of the application (an older version) still has the data open. Close it; the reset finishes as soon as it is closed.':'O alta fereastra a aplicatiei (o versiune mai veche) tine inca datele deschise. Inchideti-o; resetul se termina imediat ce e inchisa.')};
  try{
    await Promise.all([_idbDelete(DB,blocat),_idbDelete(COUNTRY.app.fileHandleDbName,blocat)]);
  }catch(e){errAlert(e,'Stergerea datelor nu a reusit. Reincarcati pagina si incercati din nou.','Deleting the data failed. Reload the page and try again.');return}
  _lsWipe(localStorage);_lsWipe(sessionStorage);   // ce a mai scris pagina intre timp
  location.reload();
}
// alta fereastra a sters baza (resetul complet): aceasta fereastra nu mai are ce afisa si se reincarca
var _dbGoneDone=false;
function _dbGone(){if(_dbGoneDone||_resetting)return;_dbGoneDone=true;try{if(typeof stopSyncPoll==='function')stopSyncPoll()}catch(e){}_fileHandle=null;setTimeout(function(){location.reload()},300)}

// v13.53 - adauga un dispozitiv pentru care se colecteaza zile-dispozitiv
function addDeviceDayType(){
  var inp=document.getElementById('new-devday');if(!inp||!inp.value.trim())return;
  var v=inp.value.trim();
  if(!Array.isArray(CFG.device_day_types))CFG.device_day_types=[];
  if(CFG.device_day_types.some(function(d){return (d.name||'').toLowerCase()===v.toLowerCase()})){alert(_M('Exista deja acest dispozitiv.'));return}
  CFG.device_day_types.push({id:genId('dd'),name:v,short:''});
  saveCfg();
  if(typeof logActivity==='function')logActivity(CFG.lang==='en'?'Added device for device-days — '+v:'Adaugat dispozitiv pentru zile-dispozitiv — '+v);
  render();
}

// v13.45 - adauga antibiotic personalizat in CFG.custom_antibiotics. Apare in toate modulele ATB.
function addCustomAtb(){
  var isEN=CFG.lang==='en';
  var g=function(id){var e=document.getElementById(id);return e?e.value.trim():''};
  var name=g('new-atb-name');
  if(!name){alert(isEN?'Enter antibiotic name.':'Introdu denumirea antibioticului.');return}
  if(!Array.isArray(CFG.custom_antibiotics))CFG.custom_antibiotics=[];
  // Evita duplicate pe nume (case-insensitive) — inclusiv fata de lista standard
  var lc=name.toLowerCase();
  var dupStatic=(typeof ATB_LIST!=='undefined')&&ATB_LIST.some(function(grp){return grp.items.some(function(it){return it.n.toLowerCase()===lc})});
  var dupCustom=CFG.custom_antibiotics.some(function(c){return (c.n||'').toLowerCase()===lc});
  if(dupStatic){if(!confirm((isEN?'This antibiotic already exists in the standard list. Add anyway?':'Acest antibiotic exista deja in lista standard. Adaugi oricum?')))return}
  if(dupCustom){alert(isEN?'Already in custom list.':'Exista deja in lista personalizata.');return}
  var dddRaw=g('new-atb-ddd');
  CFG.custom_antibiotics.push({
    n:name,
    a:g('new-atb-atc')||('CUSTOM_'+name.replace(/\s+/g,'_')),
    g:g('new-atb-grp')||'',
    aw:(document.getElementById('new-atb-aw')?document.getElementById('new-atb-aw').value:'X'),
    ddd:dddRaw?parseFloat(dddRaw)||0:0
  });
  if(typeof _invalidateAtbCache==='function')_invalidateAtbCache();
  saveCfg();
  if(typeof logActivity==='function')logActivity(isEN?'Added custom antibiotic — '+name:'Adaugat antibiotic personalizat — '+name);
  render();
}

// v13.37 - editare manuala CFG.author_name (numele original setat in setup wizard).
// Util cand utilizatorul a schimbat fisiere cu un coleg si a ramas numele celuilalt salvat.
function editAuthorName(){
  var isEN=CFG.lang==='en';
  var current=CFG.author_name||'';
  var msg=isEN
    ? 'Author name (saved at setup, used as fallback identity in some places).\nLeave empty to clear.\nCurrent: '+(current||'(empty)')
    : 'Numele autorului (salvat la setup, folosit ca identitate fallback in unele locuri).\nLasă gol pentru a șterge.\nActual: '+(current||'(gol)');
  var v=prompt(msg, current);
  if(v===null)return; // cancel
  CFG.author_name=v.trim();
  saveCfg();
  showToast(isEN?'Author name updated':'Numele autorului actualizat');
  render();
}

// ═══ 1.2 (PLAN_TEME_2026-12-13.md) - CARDUL „ASPECT” (cfg-aspect) ═══
// Tema de culori (cele 9 din THEMES, palette.js), meniul (alb / nuantat / colorat) si modul (deschis / inchis). Alegerea e a calculatorului
// (localStorage + CFG.theme / CFG.theme_menu in protectedKeys, ca dark_mode) si se aplica pe loc (setTheme / setMenuStyle / setDarkMode, ui.js),
// fara buton de salvare si fara render(): applyDark redeseneaza doar corpul cardului (_themeCardRefresh). Mostrele sunt clase (blocul TEME din
// styles.css), nu culori scrise aici.
function _themeCardBody(isEN){
  var th=THEMES.map(function(t){var on=t.id===A.theme;
    return '<button type="button" class="th-sw'+(on?' on':'')+'" aria-pressed="'+on+'" onclick="setTheme('+_jsArg(t.id)+')">'+
      '<span class="th-dots" data-th="'+t.id+'" aria-hidden="true"><i></i><i></i><i></i></span><span>'+(isEN?t.en:t.ro)+'</span></button>'}).join('');
  var mn=[['alb',isEN?'White':'Alb'],['nuantat',isEN?'Tinted':'Nuantat'],['colorat',isEN?'Coloured':'Colorat']].map(function(m){
    return {id:m[0],label:m[1],onclick:'setMenuStyle('+_jsArg(m[0])+')'}});
  var md=[{id:'d',label:isEN?'Light':'Deschis',onclick:'setDarkMode(false)'},{id:'n',label:isEN?'Dark':'Inchis',onclick:'setDarkMode(true)'}];
  return '<div class="th-lbl">'+(isEN?'Colour theme':'Tema de culori')+'</div><div class="th-grid">'+th+'</div>'+
    '<div class="th-lbl">'+(isEN?'Menu':'Meniul')+'</div>'+tabBar(mn,A.menuTheme,'pill')+
    '<div class="th-lbl">'+(isEN?'Mode':'Modul')+'</div>'+tabBar(md,A.darkMode?'n':'d','pill')+
    '<div class="th-note">'+(isEN?'In Dark mode the white and the tinted menu become the dark menu.':'In modul Inchis, meniul alb si cel nuantat devin meniul inchis.')+'</div>';
}
function _themeCardRefresh(){var el=document.getElementById('cfg-aspect-body');if(el)el.innerHTML=_themeCardBody(CFG.lang==='en')}
function _cfgAspectCard(isEN){
  return '<div class="pn" id="cfg-aspect"><div class="ph"><h3>'+(isEN?'Appearance':'Aspect')+'</h3></div><div class="pb">'+
    '<div class="ib inf"><span>'+(isEN?'The colours of the application on this computer. Each colleague chooses their own theme. The colours that show a state (red, amber, green), the charts and the Word documents stay the same in every theme.'
      :'Culorile aplicatiei pe acest calculator. Fiecare coleg isi alege tema lui. Culorile care arata starea (rosu, galben, verde), graficele si documentele Word raman la fel in toate temele.')+'</span></div>'+
    '<div id="cfg-aspect-body">'+_themeCardBody(isEN)+'</div></div></div>';
}

// ═══ 0.26 (2) - CARDUL „PROTECTIA DATELOR” (cfg-dp) ═══
// Doua bife, fiecare cu efectul ei scris langa. Valorile vin din dpUseFo() / dpHbv() (config.js): alegerea salvata sau
// implicitul din profilul de tara. Bifele nu se salveaza singure: butonul cardului (saveCfgDP), deci _cfgDirtyInit marcheaza
// cardul „nesalvat” cand se schimba o bifa. Alegerea se sincronizeaza (politica spitalului).
function _cfgDpCard(isEN){
  var row=function(id,on,lbl,eff){
    return '<label class="cfg-dflex-g10-aiflexstart-m10_0-curpoint"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+' class="cfg-w16-h16-mt2-fnone">'+
      '<span><strong>'+lbl+'</strong><br><span class="cfg-fs12-ctxtL">'+eff+'</span></span></label>'};
  return '<div class="pn" id="cfg-dp"><div class="ph"><h3>'+(isEN?'Data protection':'Protecția datelor')+'</h3></div><div class="pb">'+
    '<div class="ib inf"><span>'+(isEN?'Which patient and staff data the application records. The choice belongs to the hospital and is shared with every computer that uses the same synchronisation file.'
      :'Ce date despre pacienți și personal înregistrează aplicația. Alegerea e a spitalului și ajunge pe toate calculatoarele care folosesc același fișier de sincronizare.')+
      // 0.26 (5) - tot ce stocheaza aplicatia si ce pleaca de pe calculator: pagina „Securitate si date”
      ' <a class="cfg-cneutral" href="#" onclick="_goSecuritate();return false">'+(isEN?'Security and data':'Securitate si date')+' &rarr;</a></span></div>'+
    row('c-dp-fo',dpUseFo(),isEN?'We use the medical record number':'Folosim numărul foii de observație',
      isEN?'Off: the field disappears from the HAI case form (also for contacts), from the case list and its search, from outbreaks, from the Word documents and from the Excel register; an antibiotic approval then has no patient reference left (the date, ward, antibiotic, who requested, who approved and the indication remain). Values already entered stay in the database. A patient with an earlier HAI is still recognised by initials, date of birth and sex. The CDI case record and the medical record audit do not depend on this box.'
          :'Oprită: câmpul dispare din fișa IAAM (și la contacți), din lista de cazuri și din căutarea ei, din focare, din documentele Word și din registrul Excel; la avizările de antibiotice, avizarea nu mai are niciun reper de pacient (rămân data, secția, antibioticul, cine a cerut, cine a avizat, indicația). Valorile deja introduse rămân în bază. Un pacient cu IAAM anterior se recunoaște în continuare după inițiale, data nașterii și sex. Fișa ICD și auditul FO nu depind de această bifă.')+
    row('c-dp-hbv',dpHbv(),isEN?'We record the HBV vaccination status at exposures':'Înregistrăm statusul vaccinal HVB la expuneri',
      isEN?'Off: the HBV vaccination status and the start and completion dates of the scheme disappear from the exposure form and from the reports, and the findings about unprotected staff and unfinished schemes are no longer computed; completion of the post-exposure scheme can no longer be followed in the application. Values already entered stay in the database. The annual staff vaccination table does not depend on this box.'
          :'Oprită: statusul vaccinal HVB și datele de inițiere și finalizare a schemei dispar din formularul expunerii și din rapoarte, iar constatările despre personalul neprotejat și schemele nefinalizate nu se mai calculează; finalizarea schemei postexpunere nu se mai poate urmări din aplicație. Valorile deja introduse rămân în bază. Tabelul anual al vaccinării personalului nu depinde de această bifă.')+
    '<button class="btn bp cfg-mt4" onclick="saveCfgDP()">'+T('btn_save')+'</button>'+
  '</div></div>';
}
// valorile se citesc INAINTE de primul await (regula „onchange inainte de await”, v0.4)
async function saveCfgDP(){
  var fo=document.getElementById('c-dp-fo'),hbv=document.getElementById('c-dp-hbv');if(!fo||!hbv)return;
  CFG.dp_use_fo=!!fo.checked;CFG.dp_hbv=!!hbv.checked;
  await saveCfg();toastSaved();render();
}
// cardul, dintr-un link (pagina „Securitate si date”): functie cu nume propriu, nu un onclick cu „tab” (capcana capturii, v0.9)
// 1.2 - fila Tara deschisa dintr-un link (fraza din Calendar); functie cu nume propriu, ca _goCfgDP
function _goCfgTara(){_cfgTab='tara';nav('config')}
function _goCfgBackup(){_cfgTab='date';nav('config');_goTo('cfg-bkp')}
function _goCfgDP(){_cfgTab='spital';nav('config');setTimeout(function(){var e=document.getElementById('cfg-dp');if(e&&e.scrollIntoView)e.scrollIntoView({block:'start'})},60)}

// ═══════════════════════════════════════════════════════════════
// 0.28 (3) - PROFILUL DE TARA: Configurare → Tara
// Cardul lucreaza pe o ciorna (_cpDraft). Campurile scriu in ea fara render() (regula formularelor inline: o redesenare din
// mijlocul formularului ar sterge ce s-a scris); adaugarea sau stergerea unui rand redeseneaza doar tabelul listei. Salvarea
// valideaza ciorna intreaga (profileValidate, profile.js) si o pune in CFG.country_profile cu marca ei de timp (_modifiedAt),
// dupa care castiga la sincronizare cel mai nou profil (_smartMergeCfg). Valorile se scriu in engleza si apar exact asa in ambele
// limbi ale interfetei; un camp gol pastreaza valoarea editiei (scrisa cu gri in camp).
var _cpDraft=null,_cpDirty=false,_cpBase=null;
function _cpSaved(){var p=CFG.country_profile;return (p&&typeof p==='object'&&!Array.isArray(p))?p:{}}
function _cpHas(p){return Object.keys(p||{}).some(function(k){return k!=='_modifiedAt'})}
function _cpTakeDraft(){var p=_cpSaved();_cpDraft=JSON.parse(JSON.stringify(p));delete _cpDraft._modifiedAt;_cpBase=p._modifiedAt||'';_cpDirty=false}
function _cpMarkDirty(){var pn=document.getElementById('cfg-tara');if(!pn||pn.classList.contains('cfg-dirty'))return;pn.classList.add('cfg-dirty');
  var ph=pn.querySelector('.ph');if(ph&&!ph.querySelector('.cfg-dirty-bdg'))ph.insertAdjacentHTML('beforeend','<span class="cfg-dirty-bdg">'+(CFG.lang==='en'?'unsaved':'nesalvat')+'</span>')}
// Valoarea unui camp, din ce s-a scris in pagina (text): gol = necompletat; numerele raman text daca nu sunt numere, ca validarea sa spuna.
function _cpConv(f,raw){
  if(f.type==='int'||f.type==='num'){var s=String(raw).trim();if(s==='')return undefined;var n=Number(s);return isFinite(n)?n:s}
  if(f.type==='bool')return raw==='true'?true:raw==='false'?false:undefined;
  if(f.type==='strlist'){var a=String(raw).split('\n').map(function(x){return x.trim()}).filter(Boolean);return a.length?a:undefined}
  if(f.type==='enum')return raw===''?undefined:raw;
  return String(raw).trim()===''?undefined:String(raw);
}
function _cpSet(key,raw){var f=profileField(key);if(!f||!_cpDraft)return;var v=_cpConv(f,raw);if(v===undefined)delete _cpDraft[key];else _cpDraft[key]=v;_cpDirty=true}
function _cpCell(key,r,sub,raw){var f=profileField(key);if(!f||!_cpDraft)return;var sf=f.item.filter(function(x){return x.key===sub})[0],rows=_cpDraft[key]||[];if(!sf||!rows[r])return;
  var v=_cpConv(sf,raw);if(v===undefined)delete rows[r][sub];else rows[r][sub]=v;_cpDirty=true}
function _cpRowAdd(key){var f=profileField(key);if(!f||!_cpDraft)return;var rows=_cpDraft[key]||(_cpDraft[key]=[]);if(rows.length>=f.max)return;rows.push({});_cpDirty=true;_cpRedrawList(key);_cpMarkDirty()}
function _cpRowDel(key,r){if(!_cpDraft)return;var rows=_cpDraft[key]||[];rows.splice(r,1);if(!rows.length)delete _cpDraft[key];_cpDirty=true;_cpRedrawList(key);_cpMarkDirty()}
function _cpRedrawList(key){var el=document.getElementById('cp-list-'+key);if(el)el.innerHTML=_cpListHTML(profileField(key),CFG.lang==='en')}
var _CP_ENUM={frequency:{weekly:['Saptamanal','Weekly'],monthly:['Lunar','Monthly'],quarterly:['Trimestrial','Quarterly'],annual:['Anual','Annual']},
  comparator:{max:['cel mult (mai mic e mai bine)','at most (lower is better)'],min:['cel putin (mai mare e mai bine)','at least (higher is better)'],near:['aproape (±10 %)','close to (±10%)']}};
function _cpEnumLabel(sub,x,L){
  if(sub==='indicator')return (PROFILE_BM_LABEL[x]||[x,x])[L];
  if(sub==='category')return (typeof _GLOSAR_CAT!=='undefined'&&_GLOSAR_CAT[x])?_GLOSAR_CAT[x][L]:x;
  return (_CP_ENUM[sub]&&_CP_ENUM[sub][x])?_CP_ENUM[sub][x][L]:x;
}
function _cpListHTML(f,isEN){
  var L=isEN?1:0,rows=(_cpDraft&&_cpDraft[f.key])||[],arg=_jsArg(f.key);
  var h='';
  if(rows.length){
    h+='<table class="dt cfg-mt6"><thead><tr>'+f.item.map(function(sf){return '<th>'+esc(sf.label[L])+(sf.req?' *':'')+'</th>'}).join('')+'<th></th></tr></thead><tbody>';
    rows.forEach(function(r,i){
      h+='<tr>'+f.item.map(function(sf){var v=r[sf.key],on='_cpCell('+arg+','+i+','+_jsArg(sf.key)+',this.value)';
        if(sf.type==='enum')return '<td><select onchange="'+on+'"><option value=""></option>'+sf.values.map(function(x){return '<option value="'+esc(x)+'"'+(v===x?' selected':'')+'>'+esc(_cpEnumLabel(sf.key,x,L))+'</option>'}).join('')+'</select></td>';
        if(sf.type==='int'||sf.type==='num')return '<td><input class="cfg-w84" type="number"'+(sf.min!=null?' min="'+sf.min+'"':'')+(sf.max!=null?' max="'+sf.max+'"':'')+(sf.type==='num'?' step="any"':'')+' value="'+esc(v==null?'':String(v))+'" oninput="'+on+'"></td>';
        return '<td><input'+(sf.max?' maxlength="'+sf.max+'"':'')+' value="'+esc(v==null?'':String(v))+'" oninput="'+on+'"></td>'}).join('')+
        '<td><button class="btn btn-danger bsm act-del" onclick="_cpRowDel('+arg+','+i+')" aria-label="'+(isEN?'Delete row':'Sterge randul')+'">'+ico('x','solo')+'</button></td></tr>';
    });
    h+='</tbody></table>';
  }
  h+='<button class="btn bo bsm cfg-mt6" onclick="_cpRowAdd('+arg+')"'+(rows.length>=f.max?' disabled':'')+'>+ '+(isEN?'Add row':'Adauga rand')+'</button>';
  return h;
}
function _cpFieldHTML(f,isEN){
  var L=isEN?1:0,v=_cpDraft[f.key],id='cp-'+f.key.replace(/\./g,'-'),arg=_jsArg(f.key);
  var where='<span class="cfg-fs11-ctxtL-dblock-mt3">'+esc(f.where[L])+'</span>';
  if(f.type==='list')return '<div class="fg cfg-f1_1_100p"><label>'+esc(f.label[L])+'</label>'+where+'<div id="cp-list-'+f.key+'">'+_cpListHTML(f,isEN)+'</div></div>';
  var ed=/^meta\./.test(f.key)?null:_countryPath(f.key),ph=(ed==null||typeof ed==='object')?'':String(ed);
  var inp;
  if(f.type==='text'||f.type==='strlist'){
    var tv=f.type==='strlist'?(Array.isArray(v)?v.join('\n'):''):(v||'');
    inp='<textarea id="'+id+'" rows="3" placeholder="'+esc(f.type==='strlist'?(isEN?'one per line':'cate una pe rand'):ph)+'" oninput="_cpSet('+arg+',this.value)">'+esc(tv)+'</textarea>';
  }else if(f.type==='bool'){
    inp='<select id="'+id+'" onchange="_cpSet('+arg+',this.value)"><option value="">'+(isEN?'Edition default: ':'Implicitul editiei: ')+(ed!==false?(isEN?'yes':'da'):(isEN?'no':'nu'))+'</option>'+
      '<option value="true"'+(v===true?' selected':'')+'>'+(isEN?'Yes':'Da')+'</option><option value="false"'+(v===false?' selected':'')+'>'+(isEN?'No':'Nu')+'</option></select>';
  }else if(f.type==='enum'){   // 0.40 M2: regulile de metoda (profile.js, sectiunea methods)
    inp='<select id="'+id+'" onchange="_cpSet('+arg+',this.value)"><option value="">'+(isEN?'Edition default: ':'Implicitul editiei: ')+esc(profileValueLabel(f,ed,L))+'</option>'+
      f.values.map(function(x){return '<option value="'+esc(x)+'"'+(v===x?' selected':'')+'>'+esc(profileValueLabel(f,x,L))+'</option>'}).join('')+'</select>';
  }else if(f.type==='int'||f.type==='num'){
    inp='<input type="number" id="'+id+'"'+(f.min!=null?' min="'+f.min+'"':'')+(f.max!=null?' max="'+f.max+'"':'')+' value="'+esc(v==null?'':String(v))+'" placeholder="'+esc(ph)+'" oninput="_cpSet('+arg+',this.value)">';
  }else if(f.type==='date'){
    inp='<input type="date" id="'+id+'" value="'+esc(v||'')+'" onchange="_cpSet('+arg+',this.value)">';
  }else{
    inp='<input id="'+id+'"'+(f.max?' maxlength="'+f.max+'"':'')+' value="'+esc(v==null?'':String(v))+'" placeholder="'+esc(ph)+'" oninput="_cpSet('+arg+',this.value)">';
  }
  return '<div class="fg"><label for="'+id+'">'+esc(f.label[L])+'</label>'+inp+where+'</div>';
}
function _cpErrHTML(errs,isEN,fromFile){
  return '<div class="ib wrn cfg-m10_0"><span><strong>'+(fromFile?(isEN?'The file was not imported (nothing changed):':'Fisierul nu a fost importat (nu s-a schimbat nimic):'):(isEN?'The profile was not saved:':'Profilul nu a fost salvat:'))+'</strong><br>'+
    errs.map(esc).join('<br>')+'</span></div>';
}
function _cfgCpCard(isEN){
  var L=isEN?1:0,sp=_cpSaved();
  var act=_cpHas(sp)
    ?(isEN?'Active profile: ':'Profil activ: ')+'<strong>'+esc(sp['meta.name']||(isEN?'(no name)':'(fara nume)'))+'</strong>'+(sp['meta.country']?' ('+esc(sp['meta.country'])+')':'')+
      (sp['meta.date']?', '+esc(fmtDate(sp['meta.date'])):'')+(sp._modifiedAt?' — '+(isEN?'saved ':'salvat ')+esc(fmtDate(dateISO(new Date(sp._modifiedAt)))):'')+'.'
    :(isEN?'No profile: the application uses the values of this edition (European defaults).':'Fara profil: aplicatia foloseste valorile acestei editii (implicitele europene).');
  var h='<div class="pn" id="cfg-tara"><div class="ph"><h3>'+(isEN?'Country profile':'Profilul de tara')+'</h3></div><div class="pb">'+
    '<div class="ib inf"><span>'+(isEN?'The values are written in English, with legal acts cited as officially published, and appear exactly as written in both languages of the interface; an empty field keeps the value of the edition, shown in grey.'
      :'Valorile se scriu in engleza, cu actele citate cum sunt publicate oficial, si apar exact cum sunt scrise in ambele limbi ale interfetei; un camp gol pastreaza valoarea editiei, scrisa cu gri.')+'</span></div>'+
    '<p class="cfg-m10_0">'+act+'</p><div id="cp-err"></div>';
  PROFILE_SCHEMA.forEach(function(g){
    h+='<h4 id="cp-g-'+g.id+'" class="cfg-m18_0_6-pt10-bt1_solid_varbrd">'+esc(g.label[L])+'</h4>';
    var row=[];
    var flush=function(){if(row.length){h+='<div class="fr">'+row.join('')+(row.length===1?'<div class="fg"></div>':'')+'</div>';row=[]}};
    g.fields.forEach(function(f){
      if(f.type==='list'){flush();h+='<div class="fr">'+_cpFieldHTML(f,isEN)+'</div>';return}
      row.push(_cpFieldHTML(f,isEN));if(row.length===2)flush();
    });
    flush();
  });
  h+='<div class="act-row cfg-mt16">'+
      '<button class="btn bs" onclick="cpImportFile()">'+(isEN?'Import file':'Importa fisier')+'</button>'+
      '<button class="btn bw" onclick="cpExportFile()">'+(isEN?'Download file':'Descarca fisierul')+'</button>'+
    '<span class="act-sp"></span>'+
      '<button class="btn btn-danger" onclick="cpRemove()">'+(isEN?'Remove profile':'Scoate profilul')+'</button>'+
      '<button class="btn bp" onclick="saveCountryProfile()">'+T('btn_save')+'</button>'+
    '</div></div></div>';
  return h;
}
// valorile se citesc INAINTE de primul await (regula „onchange inainte de await”, v0.4)
async function saveCountryProfile(){
  var isEN=CFG.lang==='en';if(!_cpDraft)return;
  var v=profileValidate(_cpDraft,isEN),box=document.getElementById('cp-err');
  if(!v.ok){if(box){box.innerHTML=_cpErrHTML(v.errors,isEN);if(box.scrollIntoView)box.scrollIntoView({block:'center'})}else alert(v.errors.join('\n'));setTimeout(_cpMarkDirty,10);return}
  if((_cpSaved()._modifiedAt||'')!==(_cpBase||'')&&!confirm(isEN?'The country profile was changed on another computer after you opened this card. Save yours over it?':'Profilul de tara a fost schimbat pe alt calculator dupa ce ai deschis cardul. Il salvezi pe al tau peste el?')){setTimeout(_cpMarkDirty,10);return}
  var p=v.profile;p._modifiedAt=new Date().toISOString();
  CFG.country_profile=p;_cpDraft=null;_cpDirty=false;
  await saveCfg();var _cn=await _cpCalendar(isEN);if(_cn)showToast(_cn);else toastSaved();render();
}
// 0.28 (4) - raportarile din profil devin sabloane in Calendar (calSyncProfileTemplates, calendar.js), cu mesajul lor
async function _cpCalendar(isEN){
  try{return calProfileNote(await calSyncProfileTemplates(),isEN)}
  catch(e){errAlert(e,'Profilul s-a salvat, dar raportarile lui nu au putut fi puse in Calendar.','The profile was saved, but its reports could not be added to the Calendar.');return ''}
}
async function cpRemove(){
  var isEN=CFG.lang==='en';
  if(!confirm(isEN?'Remove the country profile? The application goes back to the values of this edition (European defaults). Export it first if you want to keep it.':'Scoti profilul de tara? Aplicatia revine la valorile acestei editii (implicitele europene). Exporta-l intai daca vrei sa-l pastrezi.'))return;
  // ramane marca de timp: stergerea ajunge si pe celelalte calculatoare (la sincronizare castiga profilul cel mai nou)
  CFG.country_profile={_modifiedAt:new Date().toISOString()};_cpDraft=null;_cpDirty=false;
  await saveCfg();var _cn=await _cpCalendar(isEN);if(_cn)showToast(_cn);else toastSaved();render();
}
function cpExportFile(){
  var isEN=CFG.lang==='en',sp=_cpSaved();
  if(_cpDirty){alert(isEN?'Save the profile first: the file is written from the saved profile.':'Salveaza intai profilul: fisierul se scrie din profilul salvat.');return}
  if(!_cpHas(sp)){alert(isEN?'There is no saved profile to export.':'Nu exista un profil salvat de exportat.');return}
  var blob=new Blob([JSON.stringify(profileExportObj(sp),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
  var a=document.createElement('a');a.href=url;a.download=profileFileName(sp);document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(function(){URL.revokeObjectURL(url)},1000);
}
// Importul citeste fisierul in card (ciorna), nu il salveaza: se verifica pe ecran, apoi Salveaza. Un fisier cu o singura greseala
// se refuza intreg, cu lista greselilor.
function cpImportFile(){
  var inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';
  inp.onchange=async function(){
    var f=inp.files&&inp.files[0];if(!f)return;var isEN=CFG.lang==='en',txt;
    try{txt=await f.text()}catch(e){errAlert(e,'Fisierul nu se poate citi.','The file cannot be read.');return}
    var v=profileParseFile(txt,isEN),box=document.getElementById('cp-err');
    if(!v.ok){if(box)box.innerHTML=_cpErrHTML(v.errors,isEN,true);else alert(v.errors.join('\n'));return}
    if(_cpDirty&&!confirm(isEN?'The unsaved changes in the card are replaced by the file. Continue?':'Modificarile nesalvate din card se inlocuiesc cu fisierul. Continui?'))return;
    _cpDraft=v.profile;delete _cpDraft._modifiedAt;_cpDirty=true;render();setTimeout(_cpMarkDirty,30);
    alert(isEN?'Profile read from the file. Check it, then press Save.':'Profilul a fost citit din fisier. Verifica-l, apoi apasa Salveaza.');
  };
  inp.click();
}
async function saveCfgForm(){
  const v=s=>document.getElementById(s).value;
  var focEl=document.getElementById('c-foc'),focV=focEl?focEl.value.trim():null;
  if(focV){var focN=+focV;if(!(Math.round(focN)===focN&&focN>=2&&focN<=10)){alert(CFG.lang==='en'?'The outbreak threshold is a whole number from 2 to 10 (or empty, for the country threshold).':'Pragul de focar e un numar intreg intre 2 si 10 (sau gol, pentru pragul tarii).');return}}
  if(document.getElementById('c-name')){CFG.hospital_name=v('c-name');CFG.hospital_short=v('c-short');CFG.cpiaam_name=v('c-cpiaam');CFG.hospital_code=v('c-code');CFG.biocide_budget=+v('c-bb')||0}
  var curEl=document.getElementById('c-cur');if(curEl)CFG.currency=curEl.value.trim();
  if(focEl){if(focV)CFG.foc_min_cazuri=+focV;else delete CFG.foc_min_cazuri}
  var cuEl=document.getElementById('c-curuser');if(cuEl)CFG.current_user=cuEl.value;
  if(document.getElementById('c-datefmt'))CFG.dateFormat=v('c-datefmt');
  const bkpEl=document.getElementById('c-bkpint');if(bkpEl)CFG.backup_interval_days=+bkpEl.value||7;
  await saveCfg();alert(_M('Setari salvate!'));render();
}

// ── Bed Periods Modal (cerinta 6) ──
function editBedPeriods(si){
  const sec=CFG.sections[si];
  window._tmpBP=JSON.parse(JSON.stringify(sec.bed_periods||[]));
  renderBPModal(si);
}
function collectBPValues(){
  window._tmpBP.forEach((p,i)=>{const el=document.getElementById('bp-s-'+i);
    if(el){p.start=el.value.trim();p.end=document.getElementById('bp-e-'+i).value.trim();p.beds=+document.getElementById('bp-b-'+i).value||0}});
}
function renderBPModal(si){
  var isEN=CFG.lang==='en';
  const sec=CFG.sections[si];const periods=window._tmpBP;
  const body=(isEN?'<div class="ib inf">Define periods with a different number of beds. Date format: DD.MM (e.g. 01.01 = 1 January). If you add no periods, the simple bed count is used.</div>':'<div class="ib inf">Defineste perioadele cu numar diferit de paturi. Format date: ZZ.LL (ex: 01.01 = 1 ianuarie). Daca nu adaugi perioade, se foloseste valoarea simpla de paturi.</div>')+
    (isEN?'<table class="dt"><thead><tr><th>#</th><th>From (DD.MM)</th><th>To (DD.MM)</th><th>No. of beds</th><th>&#215;</th></tr></thead><tbody>':'<table class="dt"><thead><tr><th>#</th><th>De la (ZZ.LL)</th><th>Pana la (ZZ.LL)</th><th>Nr. paturi</th><th>&#215;</th></tr></thead><tbody>')+
    periods.map((p,i)=>'<tr><td>'+(i+1)+'</td>'+
      '<td><input id="bp-s-'+i+'" value="'+esc(p.start||'')+'" placeholder="01.01" class="bpd-w70-p4-bd1_solid_varbrd-r4-fs12-tace"></td>'+
      '<td><input id="bp-e-'+i+'" value="'+esc(p.end||'')+'" placeholder="31.12" class="bpd-w70-p4-bd1_solid_varbrd-r4-fs12-tace"></td>'+
      '<td><input type="number" id="bp-b-'+i+'" value="'+esc(p.beds||0)+'" min="0" class="bpd-w60-p4-bd1_solid_varbrd-r4-fs12-tari"></td>'+
      '<td><button onclick="collectBPValues();window._tmpBP.splice('+i+',1);renderBPModal('+si+');markFormDirty()" title="'+T('btn_delete')+'" class="bpd-bgnone-bdnone-curpointer-fs14">'+ico('trash-2','solo')+'</button></td></tr>').join('')+
    '</tbody></table>'+
    '<button class="btn bo bsm" onclick="collectBPValues();window._tmpBP.push({start:\'01.01\',end:\'31.12\',beds:0});renderBPModal('+si+(isEN?');markFormDirty()" style="margin-top:8px">+ Add period</button>':');markFormDirty()" style="margin-top:8px">+ Adauga perioada</button>');
  openM((isEN?'Bed periods — ':'Perioade Paturi — ')+esc(sec.name),body,
    (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button><button class="btn bp" onclick="saveBedPeriods(':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button><button class="btn bp" onclick="saveBedPeriods(')+si+(isEN?')">Save</button>':')">Salveaza</button>'));
  attachDirtyTracking();
}
function saveBedPeriods(si){
  collectBPValues();
  CFG.sections[si].bed_periods=window._tmpBP;
  saveCfg();closeM();render();
}
// ── AI Provider Configuration ──
const AI_PROVIDERS={
  gemini:{name:'Google Gemini',endpoint:'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
    defaultModel:'gemini-2.0-flash',
    tutorial:'Mergi pe aistudio.google.com → Sign in cu contul Google → Click "Get API key" → Copiaza cheia aici. GRATUIT, limita 15 request-uri/minut.',
    tutorialEn:'Go to aistudio.google.com → Sign in with your Google account → Click "Get API key" → Paste the key here. FREE, limit 15 requests/minute.',
    link:'https://aistudio.google.com/apikey',cost:'GRATUIT',costEn:'FREE',needsKey:true},
  anthropic:{name:'Claude (Anthropic)',endpoint:'https://api.anthropic.com/v1/messages',
    defaultModel:'claude-sonnet-4-20250514',
    tutorial:'Mergi pe console.anthropic.com → Creaza cont → API Keys → Generate. Necesita credit minim $5. Cost: ~0.01-0.03 lei/raport.',
    tutorialEn:'Go to console.anthropic.com → Create an account → API Keys → Generate. Requires a minimum credit of $5. Cost: ~$0.002-0.006/report.',
    link:'https://console.anthropic.com',cost:'~0.01-0.03 lei/raport',costEn:'~$0.002-0.006/report',needsKey:true},
  openai:{name:'ChatGPT (OpenAI)',endpoint:'https://api.openai.com/v1/chat/completions',
    defaultModel:'gpt-4o-mini',
    tutorial:'Mergi pe platform.openai.com → Creaza cont → API keys → Create. Necesita credit minim $5. Cost: ~0.01-0.03 lei/raport.',
    tutorialEn:'Go to platform.openai.com → Create an account → API keys → Create. Requires a minimum credit of $5. Cost: ~$0.002-0.006/report.',
    link:'https://platform.openai.com/api-keys',cost:'~0.01-0.03 lei/raport',costEn:'~$0.002-0.006/report',needsKey:true},
  ollama:{name:'Ollama (100% local)',endpoint:'http://localhost:11434/api/chat',
    defaultModel:'llama3',
    tutorial:'Instaleaza Ollama de pe ollama.com → In terminal ruleaza: ollama pull llama3 → Gata. Totul ruleaza pe calculatorul tau, ZERO date trimise pe internet. Necesita minim 8GB RAM.',
    tutorialEn:'Install Ollama from ollama.com → In a terminal run: ollama pull llama3 → Done. Everything runs on your computer, ZERO data sent over the internet. Requires at least 8GB RAM.',
    link:'https://ollama.com',cost:'GRATUIT (local)',costEn:'FREE (local)',needsKey:false},
  custom:{name:'OpenAI-compatible',endpoint:'',
    defaultModel:'',
    tutorial:'Pentru LM Studio, Groq, Mistral, sau orice alt serviciu compatibil OpenAI. Introdu URL-ul endpoint-ului si cheia API.',
    tutorialEn:'For LM Studio, Groq, Mistral or any other OpenAI-compatible service. Enter the endpoint URL and the API key.',
    link:'',cost:'Variabil',costEn:'Variable',needsKey:true}
};

function showAiFields(){
  var isEN=CFG.lang==='en';
  if(!document.getElementById('c-aiprov'))return;   // 1.2: chemata cu intarziere (setTimeout), pagina poate fi deja alta
  const prov=document.getElementById('c-aiprov').value;
  const el=document.getElementById('ai-fields');
  if(!prov){el.innerHTML='';return}
  const info=AI_PROVIDERS[prov];
  el.innerHTML=
    '<div class="ib inf cfg-mt10">'+
      '<div><strong>'+info.name+'</strong> — Cost: '+(isEN?info.costEn:info.cost)+'<br>'+(isEN?info.tutorialEn:info.tutorial)+
      (info.link?'<br><a href="'+info.link+'" target="_blank" class="cfg-cneutral">'+ico('link')+info.link+'</a>':'')+
    '</div></div>'+
    (info.needsKey?(isEN?'<div class="fg"><label>API key</label><input type="password" id="c-aikey" value="':'<div class="fg"><label>Cheie API</label><input type="password" id="c-aikey" value="')+esc(aiKey())+(isEN?'" placeholder="Enter the API key"></div>':'" placeholder="Introdu cheia API"></div>'):'')+
    // 0.25 (4) - unde sta cheia; pe calculatorul unei colege furnizorul vine prin sincronizare, cheia nu
    (info.needsKey?'<div class="ib '+(aiKey()?'inf':'wrn')+' cfg-fs12"><span>'+(aiKey()
      ?(isEN?'The API key is kept only on this computer (in this browser): it is not part of the synchronisation file or of backups.':'Cheia API sta doar pe acest calculator (in acest browser): nu intra in fisierul de sincronizare si nici in backup.')
      :(isEN?'No API key is saved on this computer. The key does not come through the synchronisation file: enter it here, on each computer that uses AI.':'Pe acest calculator nu e salvata nicio cheie API. Cheia nu vine prin fisierul de sincronizare: introdu-o aici, pe fiecare calculator care foloseste AI.'))+'</span></div>':'')+
    '<div class="fr">'+
      '<div class="fg"><label>Model</label><input id="c-aimodel" value="'+esc(CFG.ai_model||info.defaultModel)+'" placeholder="'+info.defaultModel+'"></div>'+
      (prov==='custom'?'<div class="fg"><label>Endpoint URL</label><input id="c-aiendpoint" value="'+esc(CFG.ai_endpoint||'')+'" placeholder="https://..."></div>':'<div></div>')+
    '</div>';
}
async function saveAiCfg(){
  const prov=document.getElementById('c-aiprov').value;
  CFG.ai_provider=prov;
  if(prov){
    const info=AI_PROVIDERS[prov];
    if(info.needsKey)aiKeySet(document.getElementById('c-aikey')?.value||'');   // 0.25 (4) - local, nu in CFG
    CFG.ai_model=document.getElementById('c-aimodel')?.value||info.defaultModel;
    CFG.ai_endpoint=prov==='custom'?(document.getElementById('c-aiendpoint')?.value||''):info.endpoint;
  } else {aiKeySet('');CFG.ai_model='';CFG.ai_endpoint=''}
  await saveCfg();alert(_M('Configurare AI salvata!'));
}
async function testAiConnection(){
  const prov=CFG.ai_provider;if(!prov){alert(_M('Selecteaza un provider AI mai intai.'));return}
  const info=AI_PROVIDERS[prov];
  showGen(CFG.lang==='en'?'Testing the connection...':'Se testeaza conexiunea...');
  try{
    const msg=CFG.lang==='en'?'Reply with a single word: OK':'Raspunde cu un singur cuvant: OK';
    const resp=await callAI(msg);
    hideGen();alert(_Mf('Conexiune reusita! Raspuns: {r}',{r:(resp||'(gol)').substring(0,100)}));
  }catch(e){hideGen();errAlert(e,'Nu am putut contacta serviciul AI.','Could not reach the AI service.')}
}

// ═══ IPC CATEGORIES HELPERS ═══
// v12.74: afisare formular cu scroll + focus pe primul input, previne impresia „nu face nimic" cand formularul apare
function showAddIpcCat(){
  var form=document.getElementById('ipc-cat-add-form');
  if(!form)return;
  form.style.display='block';
  form.scrollIntoView({behavior:'smooth',block:'center'});
  setTimeout(function(){var inp=document.getElementById('ipc-new-en');if(inp)inp.focus()},350);   // 0.41 P4 (D3): campul unic de denumire (campul „Denumire RO” nu mai exista din 0.18)
}
function saveNewIpcCat(){
  // v0.18 - o singura denumire, salvata in ambele campuri (0.41 P4: campul „Denumire RO” al fostei editii RO a iesit)
  var en=document.getElementById('ipc-new-en').value.trim();
  var ro=en;
  var color=document.getElementById('ipc-new-color').value;
  var src=document.getElementById('ipc-new-src').value||null;
  var atype=document.getElementById('ipc-new-atype').value.trim()||null;
  if(!ro){alert(_M('Denumirea este obligatorie.'));return}
  if(!CFG.ipc_categories)CFG.ipc_categories=[];
  CFG.ipc_categories.push({id:genId('ipc'),name_ro:ro,name_en:en||ro,color:color,source_module:src,audit_type:atype,standard:false,active:true});
  saveCfg();render();
}
function ipcCatName(id){
  var c=(CFG.ipc_categories||[]).find(function(x){return x.id===id});
  if(!c)return '—';
  return (CFG.lang==='en'&&c.name_en)?c.name_en:c.name_ro;
}

// v13.29 - rename inline pentru tipuri de probe (CFG.probe_types)
async function renameProbe(idx){
  var p=CFG.probe_types[idx];if(!p)return;
  var oldName=typeof p==='string'?p:(p.name||p.id||'');
  var newName=prompt(CFG.lang==='en'?'Rename the sample type:':'Redenumeste tipul de proba:',oldName);
  if(!newName||newName.trim()===''||newName===oldName)return;
  newName=newName.trim();
  // Verific duplicate
  if(CFG.probe_types.some(function(x,i){return i!==idx&&((typeof x==='string'?x:x.name)||'').toLowerCase()===newName.toLowerCase()})){
    alert(_Mf('Tipul de proba „{n}" exista deja.',{n:newName}));return;
  }
  if(typeof p==='string'){CFG.probe_types[idx]=newName} // legacy
  else{CFG.probe_types[idx].name=newName}
  await saveCfg();
  if(typeof showToast==='function')showToast(CFG.lang==='en'?'Renamed "'+oldName+'" -> "'+newName+'"':'Redenumit "'+oldName+'" -> "'+newName+'"');
  if(typeof logActivity==='function')logActivity(CFG.lang==='en'?'Renamed sample type: '+oldName+' -> '+newName:'Redenumit tip proba: '+oldName+' -> '+newName);
  render();
}

// v13.25 - generic rename pentru entitati simple (string sau obj.name) din CFG arrays
async function renameCfgItem(arrName,idx,labelFriendly){
  var arr=CFG[arrName];if(!arr||!arr[idx])return;
  var item=arr[idx];
  var oldName=typeof item==='string'?item:(item.name||item.id||'');
  var newName=prompt(CFG.lang==='en'?'Rename '+labelFriendly+':':'Redenumeste '+labelFriendly+':',oldName);
  if(!newName||newName.trim()===''||newName===oldName)return;
  newName=newName.trim();
  // Verific duplicate
  if(arr.some(function(x,i){return i!==idx&&((typeof x==='string'?x:x.name)||'').toLowerCase()===newName.toLowerCase()})){
    alert(_Mf('{l} „{n}" exista deja.',{l:labelFriendly,n:newName}));return;
  }
  if(typeof item==='string')arr[idx]=newName;
  else arr[idx].name=newName;
  await saveCfg();
  if(typeof showToast==='function')showToast(CFG.lang==='en'?'Renamed "'+oldName+'" -> "'+newName+'"':'Redenumit "'+oldName+'" -> "'+newName+'"');
  if(typeof logActivity==='function')logActivity(CFG.lang==='en'?'Renamed '+arrName+': '+oldName+' -> '+newName:'Redenumit '+arrName+': '+oldName+' -> '+newName);
  render();
}

// v13.55 - lista plata de antibiotice pentru select-uri simple (fara optgroup-uri)
function atbOptsFlat(sel){
  var h=(CFG.lang==='en'?'<option value="">— select —</option>':'<option value="">— selecteaza —</option>');
  (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(function(g){
    h+='<optgroup label="'+esc(g.g)+'">';
    g.items.forEach(function(it){h+='<option value="'+esc(it.a)+'"'+(it.a===sel?' selected':'')+'>'+esc(atbLabel(it.a,it.n))+'</option>'});
    h+='</optgroup>';
  });
  return h;
}
function addRestrictedAtb(){
  var sel=document.getElementById('new-restr-atc');
  var apr=document.getElementById('new-restr-apr');
  var atc=sel?sel.value:'';
  if(!atc){alert(CFG.lang==='en'?'Select an antibiotic.':'Selecteaza antibioticul.');return}
  if(!Array.isArray(CFG.atb_restricted))CFG.atb_restricted=[];
  if(CFG.atb_restricted.some(function(x){return atcCanon(x.atc,x.name)===atc})){   // 0.24: si o intrare cu codul vechi
    alert(CFG.lang==='en'?'Already in the list.':'Antibioticul este deja in lista.');return;
  }
  CFG.atb_restricted.push({atc:atc,name:atbName(atc),approver:apr?apr.value.trim():''});
  saveCfg();render();
}
function loadSuggestedRestrictedAtb(){
  var isEN=CFG.lang==='en';
  if(!confirm(isEN
    ?'Load the suggested list (WHO Reserve + carbapenems)? Existing entries are kept.'
    :'Incarci lista sugerata (grupa WHO Reserve + carbapeneme)? Ce ai deja in lista se pastreaza.'))return;
  if(!Array.isArray(CFG.atb_restricted))CFG.atb_restricted=[];
  var added=0;
  _ATB_RESTRICTED_SUGGESTED.forEach(function(s){
    if(CFG.atb_restricted.some(function(x){return atcCanon(x.atc,x.name)===s.atc}))return;
    CFG.atb_restricted.push({atc:s.atc,name:s.name,approver:''});added++;
  });
  saveCfg();render();
  if(typeof showToast==='function')showToast(added+(isEN?' antibiotics added. Set the approver for each.':' antibiotice adaugate. Completeaza cine avizeaza pentru fiecare.'));
}

// v13.57 - scrie responsabilul IPC pe sectie. Salvez imediat, fara render(): altfel s-ar
// pierde focusul cand userul trece cu Tab de la un camp la altul in tabelul de responsabili.
function _setSecResp(idx,field,val){
  if(!CFG.sections||!CFG.sections[idx])return;
  CFG.sections[idx][field]=(val||'').trim();
  saveCfg();
}

// ═══ v13.58 — GRUPAREA SECTIUNILOR DIN „INTRODUCERE DATE" ═══
// 16 sectiuni intr-o lista plata erau greu de parcurs. Le impart in 5 grupuri tematice,
// cu antet vizual in pagina si in bara de quick-links. Ordinea urmareste fluxul de lucru:
// mai intai ce alimenteaza supravegherea, apoi laboratorul, antibioticele, calitatea, operationalul.
// NU schimb continutul niciunei sectiuni — doar ordinea si incadrarea vizuala.
function _CFG_GROUPS(isEN){
  return [
    {key:'sv', label:isEN?'Surveillance (HAI)':'Supraveghere (IAAM)', color:'var(--c-neutral)', icon:ico('microscope','solo'), items:[
      ['cfg-ecdc',isEN?'HAI categories (ECDC case definitions)':'Categorii IAAM (Anexa 9 ECDC)'],
      ['cfg-risk',isEN?'HAI Risk Factors':'Factori de Risc IAAM'],
      ['cfg-comorb',isEN?'HAI Comorbidities':'Comorbidități IAAM'],
      ['cfg-disp',isEN?'HAI Invasive Devices':'Dispozitive Invazive IAAM'],
      ['cfg-devdays',isEN?'Device-days (denominators)':'Zile-dispozitiv (numitori)']
    ]},
    {key:'lab', label:isEN?'Quality control and laboratory':'Autocontrol și laborator', color:'var(--c-neutral)', icon:ico('flask-conical','solo'), items:[
      ['cfg-probe',isEN?'QC Sample Types':'Tipuri Probe Autocontrol'],
      ['cfg-probe-map',isEN?'Applicable Samples per Section':'Probe Aplicabile per Secție'],
      ['cfg-atp',isEN?'ATP/UV Surfaces':'Suprafețe ATP/UV'],
      ['cfg-lab',isEN?'Lab Samples (Antibiogram)':'Tipuri Probe Laborator (Antibiograma)']
    ]},
    {key:'atb', label:isEN?'Antibiotics':'Antibiotice', color:'var(--c-neutral)', icon:ico('pill','solo'), items:[
      ['cfg-atb-custom',isEN?'Custom Antibiotics':'Antibiotice Personalizate'],
      ['cfg-atb-restricted',isEN?'Restricted Antibiotics':'Antibiotice cu Avizare']
    ]},
    {key:'cal', label:isEN?'Quality and audits':'Calitate și audituri', color:'var(--c-neutral)', icon:ico('circle-check','solo'), items:[
      ['cfg-ipc',isEN?'IPC Categories (Audits + SMART)':'Categorii IPC (Audituri + Obiective SMART)'],
      ['cfg-prof',isEN?'Professional Categories (Hand Hygiene)':'Categorii Profesionale (Audit Igienă Mâini)'],
      ['cfg-ipc-resp',isEN?'Ward IPC Responsibles':'Responsabili IPC pe Secții']
    ]},
    {key:'op', label:isEN?'Operational':'Operațional', color:'var(--c-neutral)', icon:ico('settings','solo'), items:[
      ['cfg-bio',isEN?'Biocide Products':'Produse Biocide'],
      ['cfg-des',isEN?'Waste Codes':'Coduri Deșeuri']
    ]}
  ];
}

// Reordonez panourile in DOM dupa grupuri si le pun antet. Fac asta DUPA randare, in loc sa
// rescriu sirul urias de HTML din rDateIntro: acolo o mutare de bloc ar fi insemnat sa tai si
// sa lipesc sute de linii concatenate, cu risc mare de a strica un panou. Aici mut noduri intregi.
function _setupCfgIntroGroups(){
  var groups=_CFG_GROUPS(CFG.lang==='en');
  var first=document.getElementById(groups[0].items[0][0]);
  if(!first||!first.parentNode)return;
  var host=first.parentNode;
  if(host.querySelector('.cfg-grp-hdr'))return; // deja aranjat
  var anchor=first;
  groups.forEach(function(g){
    var hdr=document.createElement('div');
    hdr.className='cfg-grp-hdr cfg-grphdr';   // D5b: asezarea pe regula #app-mn .cfg-grphdr; pe element ramane doar chenarul in culoarea grupului
    hdr.style.borderLeft='4px solid '+g.color;
    hdr.innerHTML='<span class="cfg-fs16">'+g.icon+'</span>'+
      '<span class="cfg-grph" style="color:'+g.color+'">'+esc(g.label)+'</span>'+
      '<span class="cfg-fs11-ctxtL">'+g.items.length+(CFG.lang==='en'?' sections':' secțiuni')+'</span>';
    host.insertBefore(hdr,anchor);
    anchor=hdr.nextSibling;
    g.items.forEach(function(it){
      var pn=document.getElementById(it[0]);
      if(!pn)return;
      host.insertBefore(pn,anchor);
      anchor=pn.nextSibling;
    });
  });
}


// ═══ v13.60 — STERGERE SIGURA DIN LISTELE DE CONFIGURARE ═══
// Inainte, fiecare cos de gunoi din Configurare era un splice() direct: fara confirmare si fara
// sa verifice daca elementul e folosit. O sectie stearsa din greseala lasa in urma cazuri IAAM,
// probe, deseuri, audituri si instruiri care o refereau prin id — afisate ca UUID, nerecuperabile.
// Aici numar intai referintele reale din IndexedDB si spun exact cate sunt.
const CFG_DEL_REFS={
  sections:[['iaam','section'],['iaam','section_attribution'],['autocontrol','section'],['deseuri','section'],['audits','section'],
    ['trainings','section'],['atb_consum','section'],['atp','section'],['uvcheck','section'],
    ['ipc_registry','section'],['ipc_registry','section_adm'],['atb_approvals','section'],['outbreaks','sections'],   /* v0.12 - focarele salveaza lista `sections`, nu `section` */
    // v13.96 (G-45) - store-uri care salveaza `section` si lipseau: „Nicio inregistrare nu il foloseste" era fals.
    ['pps','section'],['lab_isolates','section'],['icd_cases','section'],['aes_events','section']],
  probe_types:[['autocontrol','probe_type'],['atp','probe_type']],   // v14.18 (CPIAAM, 0.37) + testele de proteine
  // v13.62 - trei mapari indicau nume de camp care nu exista in inregistrari, deci
  // _cfgCountRefs citea mereu `undefined` si raporta 0 referinte: `cfgDelete` sarea exact peste
  // avertismentul pentru care a fost scris si stergea fara frana.
  //   biocide → campul salvat de saveBio e `product_id`, nu `product`
  //   uvcheck → campul salvat de saveUv e `surface`, nu `surface_type` (acela e din modulul ATP)
  biocide_products:[['biocide','product_id']],
  ipc_categories:[['audits','audit_type'],['objectives','ipc_category_id'],['trainings','follow','aud:']],
  atp_surface_types:[['atp','surface_type']],
  uv_surface_types:[['uvcheck','surface']]
};
// La deseuri codurile NU sunt o valoare de camp, ci CHEI de obiect pe inregistrarea lunii
// (`rec[w.id] = cantitate`), deci nu pot fi numarate cu mecanismul generic de mai sus.
// Numaram lunile care au o cantitate diferita de zero pe codul respectiv.
const CFG_DEL_REFS_CUSTOM={
  waste_codes:async function(item){
    var id=item&&item.id;if(!id)return 0;
    try{var rows=await ga('deseuri');return rows.filter(function(r){return (+r[id]||0)!==0}).length}
    catch(e){return 0}
  }
};
const CFG_DEL_LABEL={
  personnel:'persoana',sections:'sectia/structura',iaam_custom_cats:'categoria IAAM',
  risk_factors_config:'factorul de risc',comorbidities_config:'comorbiditatea',
  devices_config:'dispozitivul',device_day_types:'tipul de zile-dispozitiv',
  probe_types:'tipul de proba',atp_surface_types:'suprafata ATP',uv_surface_types:'suprafata UV',
  lab_sample_types:'tipul de proba de laborator',custom_antibiotics:'antibioticul',
  atb_restricted:'antibioticul cu avizare',ipc_categories:'categoria IPC',
  audit_prof_categories:'categoria profesionala',biocide_products:'produsul biocid',
  waste_codes:'codul de deseu',
  // v0.1 EU - aceleasi etichete in engleza (cheia + '_en'), citite de cfgDelete cand interfata e in engleza
  personnel_en:'the person',sections_en:'the ward/unit',iaam_custom_cats_en:'the HAI category',
  risk_factors_config_en:'the risk factor',comorbidities_config_en:'the comorbidity',
  devices_config_en:'the device',device_day_types_en:'the device-day type',
  probe_types_en:'the sample type',atp_surface_types_en:'the ATP surface',uv_surface_types_en:'the UV surface',
  lab_sample_types_en:'the lab sample type',custom_antibiotics_en:'the antibiotic',
  atb_restricted_en:'the restricted antibiotic',ipc_categories_en:'the IPC category',
  audit_prof_categories_en:'the professional category',biocide_products_en:'the biocidal product',
  waste_codes_en:'the waste code'
};

async function _cfgCountRefs(key,item){
  if(CFG_DEL_REFS_CUSTOM[key])return await CFG_DEL_REFS_CUSTOM[key](item);
  var refs=CFG_DEL_REFS[key];
  if(!refs||!item)return 0;
  var id=item.id||item, name=item.name||(typeof item==='string'?item:null);
  var total=0;
  for(var i=0;i<refs.length;i++){
    var store=refs[i][0], field=refs[i][1], pre=refs[i][2]||'';   // pre: prefixul din fata id-ului in valoarea salvata
    if(ST.indexOf(store)<0)continue;
    try{
      var rows=await ga(store);
      total+=rows.filter(function(r){
        var v=r[field];
        // v0.12 - campurile-lista (focare: `sections`) se verifica element cu element
        if(Array.isArray(v))return v.some(function(x){return x===id||(name&&x===name)});
        return v!=null&&v!==''&&(v===(pre?pre+id:id)||(name&&v===name));
      }).length;
    }catch(e){}
  }
  return total;
}

// v13.94 (G-21) - „Stergere date" golea store-ul cu cl(), fara tombstone-uri, deci merge-ul readucea
// totul de pe celalalt calculator (pastreaza ce e doar local). Stergerea trece prin dl(), ca peste tot.
// v13.96 (G-20) - registru de stergeri din configurare (CFG._cfg_del[lista][id] = data). Merge-ul adauga
// orice element remote lipsa local, deci fara registru tot ce stergeai revenea de pe celalalt calculator
// la urmatoarea combinare. Registrul se sincronizeaza in CFG si se aplica in _smartMergeCfg.
function _cfgMarkDeleted(key,item){
  var id=(item&&typeof item==='object')?item.id:null;if(!id)return;
  if(!CFG._cfg_del||typeof CFG._cfg_del!=='object')CFG._cfg_del={};
  if(!CFG._cfg_del[key])CFG._cfg_del[key]={};
  CFG._cfg_del[key][id]=new Date().toISOString();
}
// v13.96 (G-42) - backup-urile automate de la actualizari erau scrise in IndexedDB, dar nu le putea vedea
// sau folosi nimeni. Se listeaza aici si se descarca ca JSON, de restaurat cu „Incarca un backup".
async function _cfgListAutoBackups(){
  var el=document.getElementById('cfg-autobk');if(!el)return;
  // v13.99 - pe chei + get() una cate una, doar meta: getAll() pe 'config' incarca TOATE backup-urile in memorie.
  var keys=(await _idbGetAllKeys('config')).filter(_isAutoBackupKey).sort(function(a,b){return vCmp(b.slice(13),a.slice(13))});
  var list=[];for(var i=0;i<keys.length;i++){try{var r=await _idbGet('config',keys[i]);if(r&&r.type==='auto_backup')list.push({id:r.id,version:r.version,date:r.date,mb:Math.round((r.data||'').length/1048576*10)/10})}catch(e){}}
  if(!list.length){el.textContent=CFG.lang==='en'?'No automatic pre-update backups stored on this computer.':'Niciun backup automat de la actualizari pe acest calculator.';return}
  el.innerHTML='<span>'+(CFG.lang==='en'?'Automatic backups made before updates, on this computer (restore with “Load a backup”): ':'Backup-uri automate facute inainte de actualizari, pe acest calculator (se restaureaza cu „Incarca un backup"): ')+'</span>'+
    list.map(function(r){return '<button class="btn bo bsm cfg-m2" onclick="_cfgDownloadAutoBackup('+_jsArg(r.id)+')">v'+esc(r.version)+' — '+esc(fmtDate(String(r.date).slice(0,10)))+(r.mb?' ('+r.mb+' MB)':'')+'</button>'}).join('');
}
async function _cfgDownloadAutoBackup(id){
  var r=null;try{r=await _idbGet('config',id)}catch(e){}   // v13.99 get(id), nu getAll
  if(!r||!r.data){alert(_M('Backup-ul nu mai exista.'));return}
  saveAs(new Blob([r.data],{type:'application/json'}),COUNTRY.app.filePrefix+'_AutoBackup_v'+r.version+'_'+String(r.date).slice(0,10)+'.json');
}
async function _cfgWipeStore(s,msg){
  if(!confirm(msg))return;
  var all=await ga(s);
  for(var i=0;i<all.length;i++)await dl(s,all[i].id);
  logActivity(CFG.lang==='en'?'Bulk delete: '+s+' ('+all.length+')':'Stergere in masa: '+s+' ('+all.length+')');
  alert(_Mf('{n} inregistrari sterse.',{n:all.length}));render();
}
async function cfgDelete(key,idx){
  var arr=CFG[key];
  if(!Array.isArray(arr)||idx<0||idx>=arr.length)return;
  var item=arr[idx];
  var nume=(item&&(item.name||item.n||item.text||item.cod||item.code))||(typeof item==='string'?item:'');
  var isEN=CFG.lang==='en';
  var eticheta=isEN?(CFG_DEL_LABEL[key+'_en']||'the item'):(CFG_DEL_LABEL[key]||'elementul');
  var nRef=await _cfgCountRefs(key,item);

  var msg;
  if(nRef>0){
    msg=(isEN?'"':'„')+nume+(isEN?'" is used by ':'" este folosit de ')+nRef+
      (isEN?' saved record(s).\n\nIf you delete it, those records keep pointing to something that no longer exists and will show a raw code instead of the name. The records themselves are NOT deleted.\n\nDelete anyway?'
          :' inregistrari salvate.\n\nDaca il stergi, acele inregistrari raman legate de ceva care nu mai exista si vor afisa un cod in loc de denumire. Inregistrarile NU se sterg.\n\nStergi oricum?');
  }else{
    msg=(isEN?'Delete ':'Stergi ')+eticheta+' „'+nume+'"?'+
      ((CFG_DEL_REFS[key]||CFG_DEL_REFS_CUSTOM[key])?(isEN?'\n\nNo saved record uses it.':'\n\nNicio inregistrare salvata nu il foloseste.'):'');
  }
  if(!confirm(msg))return;

  _cfgMarkDeleted(key,item);   // v13.96 (G-20) altfel merge-ul o readuce de pe celalalt calculator
  arr.splice(idx,1);
  if(key==='custom_antibiotics'&&typeof _invalidateAtbCache==='function')_invalidateAtbCache();
  await saveCfg();
  if(typeof logActivity==='function')logActivity(isEN?'Deleted from settings: '+eticheta+' — '+nume:'Sters din configurare: '+eticheta+' — '+nume);
  render();
}

// v0.10 - MODIFICARI NESALVATE IN CONFIGURARE
// Pagina are mai multe carduri, fiecare cu butonul lui „Salveaza”; ce se scria intr-un card si nu se salva se pierdea
// fara avertisment la plecarea din pagina. Un camp modificat marcheaza cardul („nesalvat”) daca handler-ul lui nu
// salveaza singur (cele cu saveCfg/_setSecResp in onchange se salveaza pe loc); butonul de salvare al cardului sterge
// marcajul. nav() si inchiderea ferestrei intreaba cand exista carduri marcate.
// 0.37 (E) - bifa treptei „atentie” (editia EU): CFG.prot_attention_nc, in CFG_SYNC_KEYS (politica spitalului, cel mai nou castiga)
async function saveProtAttention(v){
  CFG.prot_attention_nc=!!v;
  await saveCfg();toastSaved();
}
// 0.42 (K1, D9 a) - scara kitului de proteine: numele (<= 40) si treptele (eticheta <= 20, starea din lista; >= 2 trepte, etichete unice).
// Randurile se adauga / scot in container (fara render(), ca textul scris sa ramana); salvarea citeste formularul INAINTE de primul await.
// Un rand fara eticheta nu se salveaza. Validarea e atpKitScaleCheck (aceeasi si la citire).
function _cfgKitRowsHTML(steps,isEN){
  return steps.map(function(st,i){
    return '<div class="cfg-kit-row cfg-dflex-g6-aiflexend-mb6">'+
      '<div class="fg cfg-w140"><input class="cfg-kit-lbl" maxlength="20" value="'+esc(st.label||'')+'" placeholder="'+(isEN?'e.g. XX':'ex. XX')+'" aria-label="'+(isEN?'Step on the kit':'Treapta de pe kit')+'"></div>'+
      '<div class="fg cfg-f1"><select class="cfg-kit-st" aria-label="'+(isEN?'State':'Starea')+'">'+ATP_KIT_STATES.map(function(c){return '<option value="'+c+'"'+(st.state===c?' selected':'')+'>'+esc(atpProteinLabel(c,isEN))+'</option>'}).join('')+'</select></div>'+
      '<button class="btn bo bsm cfg-mb0" onclick="_cfgKitDel('+i+')" aria-label="'+(isEN?'Remove step':'Scoate treapta')+'">'+ico('x','solo')+'</button></div>';
  }).join('');
}
function _cfgKitScaleCard(isEN){
  var k=(CFG.prot_kit_scale&&typeof CFG.prot_kit_scale==='object')?CFG.prot_kit_scale:null;
  var steps=(k&&Array.isArray(k.steps)&&k.steps.length)?k.steps:[{label:'',state:'clean'},{label:'',state:'caution'},{label:'',state:'fail'}];
  return '<div class="cfg-bt1_solid_varbrd-m20_0-p0"></div>'+
    '<h4 class="cfg-cinfo-mb10">'+(isEN?'Protein residue tests — kit scale':'Teste de proteine — scara kitului')+'</h4>'+
    '<div class="ib inf cfg-mb10"><span>'+(isEN?'Optional. Write the steps of the kit the hospital uses (colours or symbols, as in its instructions for use) and the state each one means. The scale is shown in the test dialog, in Help, in the manual and in the Quality control analysis report; the verdict stays that of the state chosen on each test, so saved tests do not change.':
      'Optional. Scrie treptele kitului folosit de spital (culori sau simboluri, ca in instructiunile lui de utilizare) si starea pe care o inseamna fiecare. Scara apare in dialogul testului, in Ajutor, in manual si in raportul Analiza Autocontrol; verdictul ramane al starii alese pe fiecare test, deci testele salvate nu se schimba.')+'</span></div>'+
    '<div class="fg cfg-xw360"><label>'+(isEN?'Kit name':'Numele kitului')+'</label><input id="cfg-kit-name" maxlength="40" value="'+esc((k&&k.name)||'')+'"></div>'+
    '<div id="cfg-kit-steps">'+_cfgKitRowsHTML(steps,isEN)+'</div>'+
    '<div class="cfg-dflex-g6-fwwrap-mt4">'+
      '<button class="btn bo bsm" onclick="_cfgKitAdd()">'+(isEN?'+ Add step':'+ Adauga treapta')+'</button>'+
      '<button class="btn bp bsm" onclick="saveProtKitScale()">'+(isEN?'Save':'Salveaza')+'</button>'+
      (k?'<button class="btn btn-danger bsm" onclick="removeProtKitScale()">'+(isEN?'Remove kit scale':'Sterge scara')+'</button>':'')+
    '</div>';
}
function _cfgKitRead(){
  var nm=document.getElementById('cfg-kit-name');
  var steps=[].map.call(document.querySelectorAll('#cfg-kit-steps .cfg-kit-row'),function(r){var l=r.querySelector('.cfg-kit-lbl'),st=r.querySelector('.cfg-kit-st');return {label:l?l.value.trim():'',state:st?st.value:''}});
  return {name:nm?nm.value.trim():'',steps:steps};
}
function _cfgKitRedraw(steps){var el=document.getElementById('cfg-kit-steps');if(el)el.innerHTML=_cfgKitRowsHTML(steps,CFG.lang==='en')}
function _cfgKitAdd(){var o=_cfgKitRead();o.steps.push({label:'',state:'fail'});_cfgKitRedraw(o.steps)}
function _cfgKitDel(i){var o=_cfgKitRead();o.steps.splice(i,1);_cfgKitRedraw(o.steps)}
async function saveProtKitScale(){
  var o=_cfgKitRead();   // inainte de primul await (regula v0.4)
  o.steps=o.steps.filter(function(x){return x.label});
  var err=atpKitScaleCheck(o);if(err){alert(err);return}
  CFG.prot_kit_scale={name:o.name,steps:o.steps};
  await saveCfg();toastSaved();render();
}
async function removeProtKitScale(){
  if(!confirm(_M('Stergi scara kitului? Testele salvate nu se schimba.')))return;
  delete CFG.prot_kit_scale;   // cheie stearsa: marca ramane, golirea se propaga (CFG_SYNC_KEYS, 0.29)
  await saveCfg();toastSaved();render();
}
function _cfgDirtyInit(){
  var el=document.getElementById('app-mn');if(!el||el._cfgDirtyOn)return;el._cfgDirtyOn=1;
  var mark=function(e){
    if(A.page!=='config')return;var t=e.target;if(!t||!t.closest||!/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)||t.type==='file')return;
    var h=(t.getAttribute('onchange')||'')+(t.getAttribute('oninput')||'');
    if(/save|_setSecResp|toggleProbeApplicability|render\(|Filter|search/i.test(h))return;
    var pn=t.closest('.pn');if(!pn||!pn.querySelector('button[onclick*="ave"]')||pn.classList.contains('cfg-dirty'))return;
    pn.classList.add('cfg-dirty');var ph=pn.querySelector('.ph');
    if(ph&&!ph.querySelector('.cfg-dirty-bdg'))ph.insertAdjacentHTML('beforeend','<span class="cfg-dirty-bdg">'+(CFG.lang==='en'?'unsaved':'nesalvat')+'</span>');
  };
  el.addEventListener('input',mark);el.addEventListener('change',mark);
  el.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('button');if(!b||!/save/i.test(b.getAttribute('onclick')||''))return;
    var pn=b.closest('.pn');if(!pn)return;
    setTimeout(function(){pn.classList.remove('cfg-dirty');var x=pn.querySelector('.cfg-dirty-bdg');if(x)x.remove()},0);
  },true);
}
function _cfgHasDirty(){return A.page==='config'&&!!document.querySelector('#app-mn .pn.cfg-dirty')}
window.addEventListener('beforeunload',function(e){if(_cfgHasDirty()){e.preventDefault();e.returnValue='';return ''}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',_cfgDirtyInit);else _cfgDirtyInit();
