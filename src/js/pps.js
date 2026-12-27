// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — PPS — Point Prevalence Survey
// ═════════════════════════════════════════════════════════════

// ── HelicsWin.Net .mdb Import (S4: ECDC-PPS-IR-v1.0 pipeline) ──
// Uses parseHelicWinMDB() from pps_adapters/helicwin_mdb.js
// Stores full IR as a 'pps_ir' record per year; also generates per-section aggregates
// for backward compat with existing UI and Word report.

function importHelicsWinMDB(){
  if(typeof window.parseHelicWinMDB !== 'function'){
    alert(_M('Adapter HelicsWin neîncărcat. Rebuild dist/index.html.'));
    return;
  }
  var isEN=CFG.lang==='en';
  openM('Import HelicsWin.Net (.mdb) — ECDC PPS',
    (isEN?'<div class="ib inf"><span>Import the <strong>.mdb</strong> file exported from HelicsWin.Net (version 4.x) directly.<br>':'<div class="ib inf"><span>Importă direct fișierul <strong>.mdb</strong> exportat din HelicsWin.Net (versiune 4.x).<br>')+
    (isEN?'Data are imported at patient level (ECDC PPS v6.1): patients, wards, HAI, antibiogram, AMU.<br><br>':'Datele sunt preluate la nivel de pacient (ECDC PPS v6.1): pacienți, secții, HAI, antibiogramă, AMU.<br><br>')+
    (isEN?'<strong>How to get the file:</strong> In HelicsWin.Net → Export menu → Export in Microsoft Access format.</span></div>':'<strong>Cum obții fișierul:</strong> În HelicsWin.Net → Meniul Export → Export in Microsoft Access format.</span></div>')+
    (isEN?'<div class="fg"><label>HelicsWinNet PPS export <code>.mdb</code> file</label>':'<div class="fg"><label>Fișier <code>.mdb</code> HelicsWinNet PPS export</label>')+
    '<input type="file" id="f-hw-mdb" accept=".mdb,.accdb,.zip"></div>'+
    '<div id="hw-mdb-status" class="ppsd-fs12-ctxtL-mt8"></div>',
  (isEN?'<button class="btn bo" onclick="closeM()">Cancel</button>':'<button class="btn bo" onclick="closeM()">Anuleaza</button>'));
  document.getElementById('f-hw-mdb').onchange = processPpsMdb;
}

// 0.37 (C16) - un export cu mai multe studii PPS (tbl_hosp_data cu >1 rand): se alege studiul in dialog, apoi importul continua
// cu acelasi drum (anul = anul studiului ales). Tabelele citite stau in _ppsMdbPend pana la alegere; nimic nu se scrie inainte.
var _ppsMdbPend=null;
function _ppsStudyLabel(s,isEN){
  return (isEN?'Study ':'Studiul ')+(s.index+1)+': '+(s.start||'?')+' → '+(s.end||'?')+' · '+s.patients+(isEN?' patients':' pacienti');
}
function _ppsStudyChoiceHTML(st,isEN){
  return '<div class="ib wrn"><span>'+(isEN?'The file holds <b>'+st.length+' PPS studies</b>. Choose the one to import (one study per year in the app):':
    'Fisierul contine <b>'+st.length+' studii PPS</b>. Alege studiul de importat (in aplicatie, un studiu pe an):')+'</span></div>'+
    st.map(function(s,i){return '<label class="ppsd-dblock-m6_0"><input type="radio" name="hw-study" value="'+s.index+'"'+(i===st.length-1?' checked':'')+'> '+esc(_ppsStudyLabel(s,isEN))+'</label>'}).join('')+
    '<button class="btn bp bsm ppsd-mt6" onclick="_ppsMdbImportStudy()">'+(isEN?'Import the chosen study':'Importa studiul ales')+'</button>';
}
async function _ppsMdbImportStudy(){
  var isEN=CFG.lang==='en';
  const status=document.getElementById('hw-mdb-status');
  const sel=document.querySelector('input[name="hw-study"]:checked');
  const p=_ppsMdbPend;
  if(!p||!sel||!status)return;
  const idx=+sel.value;
  try{await _ppsMdbFinish(window.helicwinIR(p.tables,idx,{sourceFileName:p.name,archivedFile:p.archived}),p.name,status)}
  catch(err){console.error(err);status.innerHTML=ico('circle-x')+esc(err.message)}
}
async function processPpsMdb(e){
  const file = e.target.files[0]; if(!file) return;
  var isEN=CFG.lang==='en';
  const status = document.getElementById('hw-mdb-status');
  _ppsMdbPend=null;
  status.innerHTML = (isEN?ico('hourglass')+'Parsing <b>'+esc(file.name)+'</b> ('+Math.round(file.size/1024)+' KB)...':ico('hourglass')+'Se parsează <b>'+esc(file.name)+'</b> ('+Math.round(file.size/1024)+' KB)...');
  try{
    const tb = await window.readHelicWinTables(file);
    const st = window.helicwinStudies(tb.tables);
    if(st.length>1){
      _ppsMdbPend={tables:tb.tables,name:file.name,archived:tb.archived};
      status.innerHTML=_ppsStudyChoiceHTML(st,isEN);
      return;
    }
    await _ppsMdbFinish(window.helicwinIR(tb.tables,0,{sourceFileName:file.name,archivedFile:tb.archived}),file.name,status);
  }catch(err){
    console.error(err);
    status.innerHTML = ico('circle-x')+(err&&err.code==='zipNoMdb'?(isEN?'The archive holds no .mdb file. Unzip it and choose the .mdb exported from HelicsWin.Net.':'Arhiva nu contine niciun fisier .mdb. Dezarhiveaz-o si alege fisierul .mdb exportat din HelicsWin.Net.'):esc(err.message));
  }
}
async function _ppsMdbFinish(ir,fileName,status){
  var isEN=CFG.lang==='en';
  const file={name:fileName};
  {
    const yr = ir.hospital.studyYear || A.year;

    // v13.62 - o baza HelicsWin creata dar necompletata, sau un export intrerupt, trece de
    // validarea adapterului (tabelele exista) cu ZERO pacienti. Inainte se stergeau agregatele
    // studiului anterior si se afisa toast verde „Import OK: 0 pacienți" — adica importul
    // gol suprascria un studiu real, cu mesaj de succes. Ne oprim inainte de orice scriere.
    if(!ir.patients.length){
      status.innerHTML = (isEN?ico('triangle-alert')+'The file contains no patients. Check the HelicsWin.Net export — nothing was changed.':ico('triangle-alert')+'Fisierul nu contine niciun pacient. Verifica exportul din HelicsWin.Net — nimic nu a fost modificat.');
      return;
    }

    // Confirmarea de an trebuie sa fie INAINTEA backup-ului automat: altfel, la anulare,
    // userul ramanea cu un fisier pps_pre_IR_backup descarcat degeaba, plus dialogul blocat
    // pe „Se parseaza" (return fara sa curete statusul), fara niciun mesaj de abandon.
    if(yr !== A.year){
      if(!confirm(_Mf('Studiul PPS este din anul {y} (anul curent in aplicatie: {a}). Continui importul pentru {y}?',{y:yr,a:A.year}))){
        status.innerHTML = (isEN?'Import cancelled. Nothing was changed.':'Import anulat. Nu s-a modificat nimic.');
        return;
      }
    }

    // Auto-backup before first IR save
    await _ppsAutoBackup();

    // Store the full IR as a single 'pps_ir' record per year
    const allPps = await ga('pps');
    const existingIR = allPps.find(r => r.year === yr && r.type === 'pps_ir');
    const irRec = existingIR ? {...existingIR} : { year: yr, type: 'pps_ir' };
    irRec.ir = ir;
    irRec._importedAt = new Date().toISOString();
    irRec._sourceFile = file.name;
    await pt('pps', irRec);

    // Generate per-section aggregates (backward compat with table view + old Word report)
    const sectionAggs = _ppsAggregatesFromIR(ir);
    // Remove old auto-generated from-IR records for this year first
    for(const r of allPps){
      if(r.year === yr && r._fromIR && r.type !== 'pps_ir') await dl('pps', r.id);
    }
    // Insert new per-section records derived from IR
    for(const agg of sectionAggs){
      await pt('pps', { year: yr, _fromIR: true, date_pps: ir.hospital.studyEnd || '', ...agg });
    }

    closeM();
    showToast(isEN?'Import OK: '+ir.patients.length+' patients, '+ir.hais.length+' HAI, '+ir.amu.length+' AMU.':'Import OK: '+ir.patients.length+' pacienți, '+ir.hais.length+' HAI, '+ir.amu.length+' AMU.');
    A.year = yr;
    _ppsMdbPend = null;
    render();
  }
}

// 0.37 (C16, point 5) - sursa importului in Word si in „Detalii ECDC”: unealta, versiunea doar daca e in fisier (pana la 0.36 IR-ul
// spunea „4.7” oricare era fisierul, iar demo-ul scria „null”), schema bazei (settings.version), studiul ales cand fisierul are mai multe.
function _ppsSrcText(src){
  src=src||{};
  var t=String(src.tool||'HelicsWin.Net');
  if(src.version)t+=' '+src.version;
  if(src.schemaVersion)t+=' (schema '+src.schemaVersion+')';
  if(src.study&&src.study.count>1)t+=' · '+(CFG.lang==='en'?'study ':'studiul ')+(src.study.index+1)+'/'+src.study.count;
  if(src.archivedFile)t+=' · '+src.archivedFile;
  return t+' (adapter '+(src.adapter||'?')+')';
}
// Derive per-section aggregate records from IR (same shape as old manual records)
function _ppsAggregatesFromIR(ir){
  const patsBySec = {};
  for(const p of ir.patients){
    if(!p.wardCode) continue;
    const k = p.wardCode;
    if(!patsBySec[k]) patsBySec[k] = { section: _ppsMapSec(k, ir), patients: 0, patients_au: 0, iaam_found: 0 };
    patsBySec[k].patients++;
    if(p.hasAmu) patsBySec[k].patients_au++;
    if(p.hasHai) patsBySec[k].iaam_found++;
  }
  // Count AMU prescriptions + documented indication (indication != 'UNK' && != 'UI') per section
  const patToSec = {};
  for(const p of ir.patients) patToSec[p.patientId] = p.wardCode;
  for(const a of ir.amu){
    const sec = patToSec[a.patientId]; if(!sec || !patsBySec[sec]) continue;
    patsBySec[sec].prescriptions = (patsBySec[sec].prescriptions || 0) + 1;
    // v13.97 (G-60) - „indicatie documentata" e indicatorul ECDC „motivul notat in FO" (reasonInNotes), acelasi
    // ca in raportul Word; „indicatia nu e UNK" dadea ~100% pe orice export si un „✓ Conform" fals pe ecran.
    if(a.reasonInNotes){
      patsBySec[sec].documented = (patsBySec[sec].documented || 0) + 1;
    }
  }
  return Object.values(patsBySec).map(r => ({...r, prescriptions: r.prescriptions || 0, documented: r.documented || 0, notes: 'Import HelicsWin (IR)'}));
}

// Map IR ward code to CPIAAM section ID — try by name match, fallback to ward code
// v13.96 (G-60) - o sectie HelicsWin nepotrivita ramane cu codul ei (ex. SURGEN); rSec o afisa ca „(sters
// din configurare)", eticheta falsa pentru ceva ce n-a fost niciodata in configurare.
function _ppsSecLabel(v,raw){
  var known=(CFG.sections||[]).some(function(s){return s.id===v});
  var t=known?rSec(v):String(v||'—');return raw?t:esc(t);
}
function _ppsMapSec(wardCode, ir){
  if(!wardCode) return wardCode;
  const ward = ir.wards.find(w => w.code === wardCode);
  if(!ward) return wardCode;
  const match = (CFG.sections||[]).find(s => s.name.toLowerCase() === (ward.name||'').toLowerCase()) ||
                (CFG.sections||[]).find(s => (ward.name||'').toLowerCase().includes(s.name.toLowerCase().substring(0,5)));
  return match ? match.id : wardCode;
}

// Auto-backup pps store before first IR import (once, flag persisted in CFG)
async function _ppsAutoBackup(){
  if(CFG._ppsPreS4BackupDone) return;
  const all = await ga('pps');
  if(all.length === 0){ CFG._ppsPreS4BackupDone = true; await saveCfg(); return }
  try{
    const blob = new Blob([JSON.stringify(all, null, 2)], {type:'application/json'});
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const fname = 'pps_pre_IR_backup_'+stamp+'.json';
    if(window.saveAs) saveAs(blob, fname);
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = fname;
      document.body.appendChild(a); a.click(); a.remove();
    }
    CFG._ppsPreS4BackupDone = true;
    await saveCfg();
    showToast((CFG.lang==='en'?'PPS backup saved: ':'Backup PPS salvat: ')+fname);
  }catch(e){ console.warn('PPS auto-backup failed:', e) }
}

// ── Legacy HelicsWin CSV/XML import (pre-S4, kept for backward compat) ──
function importHelicsWin(){
  var isEN=CFG.lang==='en';
  openM((isEN?'Import from HelicsWin':'Import din HelicsWin'),
    (isEN?'<div class="ib inf"><span>Import the PPS data exported from the HelicsWin application (helicswin.net).<br><br>':'<div class="ib inf"><span>Importa datele PPS exportate din aplicatia HelicsWin (helicswin.net).<br><br>')+
    (isEN?'<strong>Steps:</strong><br>1. In HelicsWin, export the data as CSV or Excel<br>':'<strong>Pasi:</strong><br>1. In HelicsWin, exporta datele in format CSV sau Excel<br>')+
    (isEN?'2. The file must contain the columns: Ward, No. of patients, On antibiotics, HAI, No. of prescriptions<br>':'2. Fisierul trebuie sa contina coloane: Sectie, Nr. pacienti, Cu antibiotice, IAAM, Nr. prescriptii<br>')+
    (isEN?'3. If the ward names differ, you can map them after the import</span></div>':'3. Daca numele sectiilor difera, le poti mapa dupa import</span></div>')+
    (isEN?'<div class="fg"><label>CSV, Excel or XML file from HelicsWin</label><input type="file" id="f-hw" accept=".csv,.xlsx,.xls,.xml"></div>':'<div class="fg"><label>Fisier CSV, Excel sau XML din HelicsWin</label><input type="file" id="f-hw" accept=".csv,.xlsx,.xls,.xml"></div>')+
    '<div id="hw-preview"></div>',
  (isEN?'<button class="btn bo" onclick="closeM()">Cancel</button><button class="btn bp" onclick="processHelicsWin()">Import</button>':'<button class="btn bo" onclick="closeM()">Anuleaza</button><button class="btn bp" onclick="processHelicsWin()">Importa</button>'));
  document.getElementById('f-hw').onchange=previewHelicsWin;
}
async function previewHelicsWin(){
  const f=document.getElementById('f-hw').files[0];if(!f)return;
  var isEN=CFG.lang==='en';
  // v13.62 - functia e legata direct ca .onchange si e async, deci orice exceptie devenea
  // unhandled rejection: nu se afisa ABSOLUT NIMIC, div-ul de preview ramanea gol, iar userul
  // apasa apoi „Importa" si primea „Niciun fisier incarcat." desi tocmai incarcase unul.
  // Ramura .xml avea try/catch; cea pentru Excel, nu.
  window._hwRows=null;
  const pv=()=>document.getElementById('hw-preview');
  const fail=m=>{const p=pv();if(p)p.innerHTML='<div class="ib wrn">'+m+'</div>'};
  try{
  let rows=[];
  if(f.name.toLowerCase().endsWith('.csv')){
    const t=await f.text();
    const sep=(t.split('\n')[0]||'').indexOf(';')>=0?';':((t.split('\n')[0]||'').indexOf('\t')>=0?'\t':',');
    rows=t.split(/\r?\n/).filter(l=>l.trim()).map(l=>_csvSplit(l.replace(/^﻿/,''),sep));
  } else if(f.name.toLowerCase().endsWith('.xml')){
    const t=await f.text();const parser=new DOMParser();const doc=parser.parseFromString(t,'text/xml');
    // Try to extract tabular data from XML (HelicsWin format)
    const allRows=doc.querySelectorAll('Row,row,tr,record,Record');
    if(allRows.length>0){
      // Selectorul avea si `*`, care prinde TOTI descendentii — inclusiv cei deja prinsi de
      // selectorii dinainte si nodurile-parinte, deci randuri cu valori repetate/imbricate.
      allRows.forEach(r=>{const cells=r.querySelectorAll('Cell,cell,td,Data,data,field,Field');
        rows.push(Array.from(cells).map(c=>c.textContent.trim()))});
    } else {
      // Fallback: try spreadsheet XML format (Excel XML)
      if(typeof XLSX==='undefined'){fail(isEN?'The Excel reader library is not loaded. Reload the page and try again.':'Biblioteca de citire Excel nu este incarcata. Reincarca pagina si incearca din nou.');return}
      const ab=await f.arrayBuffer();const wb=XLSX.read(ab);const ws=wb.Sheets[wb.SheetNames[0]];
      if(!ws){fail(isEN?'The XML file contains no worksheet.':'Fisierul XML nu contine nicio foaie de calcul.');return}
      rows=XLSX.utils.sheet_to_json(ws,{header:1});
    }
  } else {
    if(typeof XLSX==='undefined'){fail(isEN?'The Excel reader library is not loaded. Reload the page and try again.':'Biblioteca de citire Excel nu este incarcata. Reincarca pagina si incearca din nou.');return}
    const ab=await f.arrayBuffer();const wb=XLSX.read(ab);const ws=wb.Sheets[wb.SheetNames[0]];
    if(!ws){fail(isEN?'The file contains no worksheet.':'Fisierul nu contine nicio foaie de calcul.');return}
    rows=XLSX.utils.sheet_to_json(ws,{header:1});
  }
  if(rows.length<2){fail(isEN?'Empty file or invalid format — no header and no data rows found.':'Fisier gol sau format invalid — nu am gasit nici antet, nici randuri de date.');return}
  window._hwRows=rows;
  const header=rows[0].map(h=>String(h==null?'':h));
  const opt=(id,...hints)=>'<select id="'+id+'">'+header.map((h,i)=>'<option value="'+i+'" '+(hints.some(x=>h.toLowerCase().includes(x))?'selected':'')+'>'+esc(h)+'</option>').join('')+'</select>';
  pv().innerHTML=
    '<div class="ib suc">'+rows.length+(isEN?' rows detected. Columns: ':' randuri detectate. Coloane: ')+esc(header.join(', '))+'</div>'+
    (isEN?'<div class="fg"><label>Ward column</label>':'<div class="fg"><label>Coloana Sectie</label>')+opt('hw-sec','sect','ward')+'</div>'+
    (isEN?'<div class="fg"><label>No. of patients column</label>':'<div class="fg"><label>Coloana Nr. Pacienti</label>')+opt('hw-pat','paci','patient')+'</div>'+
    (isEN?'<div class="fg"><label>On antibiotics column</label>':'<div class="fg"><label>Coloana Cu Antibiotice</label>')+opt('hw-au','anti','au')+'</div>'+
    (isEN?'<div class="fg"><label>HAI column</label>':'<div class="fg"><label>Coloana IAAM</label>')+opt('hw-ia','iaam','hai')+'</div>'+
    (isEN?'<div class="fg"><label>Prescriptions column</label>':'<div class="fg"><label>Coloana Prescriptii</label>')+opt('hw-rx','presc','rx')+'</div>';
  }catch(err){console.error(err);fail(isEN?'Cannot read the file: '+(err&&err.message?esc(err.message):err)+'<br>Export from HelicsWin as CSV or Excel.':'Nu pot citi fisierul: '+(err&&err.message?esc(err.message):err)+'<br>Exporta din HelicsWin in format CSV sau Excel.')}
}
async function processHelicsWin(){
  const rows=window._hwRows;if(!rows||rows.length<2){alert(_M('Niciun fisier incarcat.'));return}
  const ci={sec:+(document.getElementById('hw-sec')?.value||0),pat:+(document.getElementById('hw-pat')?.value||1),
    au:+(document.getElementById('hw-au')?.value||2),ia:+(document.getElementById('hw-ia')?.value||3),rx:+(document.getElementById('hw-rx')?.value||4)};
  // v13.62 - fara id, `pt` creeaza mereu inregistrari noi, iar rPPS le insumeaza pe sectie:
  // un re-import al aceluiasi fisier dubla prevalenta PPS, tacit. Calea .mdb face curatenie
  // corect inainte de scriere; aici cel putin spunem ce exista deja.
  const existPps=(await ga('pps')).filter(r=>r.year===A.year&&r.type!=='pps_ir');
  if(existPps.length&&!confirm(_Mf('Exista deja {n} inregistrari PPS pe anul {y}.',{n:existPps.length,y:A.year})+'\n\n'+
    (CFG.lang==='en'?'The import ADDS them — it does not replace them. If you have already imported this file, the PPS figures will double.\n\nContinue?':'Importul le ADAUGA — nu le inlocuieste. Daca ai importat deja acest fisier, cifrele PPS se vor dubla.\n\nContinui?')))return;
  let cnt=0;
  for(let i=1;i<rows.length;i++){
    const r=rows[i];if(!r||!r[ci.sec])continue;
    const secName=String(r[ci.sec]).trim();
    // Try matching to configured sections by name, return ID
    const secMatch=CFG.sections.find(s=>s.name.toLowerCase()===secName.toLowerCase())||CFG.sections.find(s=>secName.toLowerCase().includes(s.name.toLowerCase().substring(0,5)));
    const section=secMatch?secMatch.id:secName;
    await pt('pps',{year:A.year,section,patients:+r[ci.pat]||0,patients_au:+r[ci.au]||0,iaam_found:+r[ci.ia]||0,prescriptions:+r[ci.rx]||0,date_pps:'',documented:0,notes:'Import HelicsWin'});cnt++;
  }
  alert(_Mf('{c} sectii PPS importate din HelicsWin.',{c:cnt}));closeM();render();
}

// ═══════════════════════════════════════════════════════════════
// 0.34 (50) - totalurile PPS dintr-o lista de inregistrari ale anului (fara study_meta si pps_ir): pagina PPS, raportul Word
// manual si indicatorul „Prevalenta IAAM (PPS)” de pe dashboard citesc aceeasi functie.
function ppsTotals(rows){
  var data=(rows||[]).filter(function(r){return r.type!=='study_meta'&&r.type!=='pps_ir'});
  var sum=function(k){return data.reduce(function(s,r){return s+(+r[k]||0)},0)};
  return {pat:sum('patients'),au:sum('patients_au'),hai:sum('iaam_found'),rx:sum('prescriptions'),doc:sum('documented')};
}
// 1.2+ (povestea pe PPS, 23.12.2026) - in locul cardurilor: prevalenta IAAM fata de studiul anterior, unde sunt IAAM, pacientii cu antibiotice,
// indicatia documentata (pragul de 80 % al paginii) si markerii de rezistenta ai protocolului (doar cu importul HelicsWin). Cifrele: ppsTotals /
// ppsMarkerCounts. Referintele raman estompate, fara prag si fara culoare (regula bmRef*).
function _ppsStoryHTML(data,t,allPps,meta,ir,isEN){
  var E=isEN,y=A.year,pc=function(a,b){return b>0?a/b*100:null},p1=function(v){return v==null?nd():fnd(v,1)+'%'};
  var w=E?['wards','ward']:['sectii','sectie'],sl=function(r){return _ppsSecLabel(r.section,true)};
  var by=function(v){return data.filter(function(r){return v(r)!=null&&v(r)>0}).sort(function(a,b){return v(b)-v(a)})};
  // studiul anterior: cel mai recent an cu pacienti; „fata de anul trecut” doar cand e chiar anul trecut
  var py=allPps.map(function(r){return r.year}).filter(function(v){return v<y&&ppsTotals(allPps.filter(function(r){return r.year===v})).pat>0}).sort(function(a,b){return b-a})[0];
  var q=py?ppsTotals(allPps.filter(function(r){return r.year===py})):null;
  var hai=pc(t.hai,t.pat),au=pc(t.au,t.pat),doc=pc(t.doc,t.rx),haiP=q?pc(q.hai,q.pat):null,auP=q?pc(q.au,q.pat):null,docP=q?pc(q.doc,q.rx):null;
  var cmp=function(c,pv,good){
    if(c==null||pv==null)return {cls:'b',t:''};
    if(py!==y-1)return {cls:'b',t:' ('+fnd(pv,1)+'% in '+py+')'};
    var tr=stTrend(c,pv,'pp',good,E,1);return {cls:tr.cls,t:', '+tr.word+(tr.d?' ('+fnd(pv,1)+'%)':'')};
  };
  // referinta, scurta: valoarea si sursa pana la prima paranteza; textul intreg (bmRefText) cu mouse-ul pe ea
  var ref=function(b,full){if(!b)return '';var u=b.unit==='%'?'%':'',src=String((E?b.sourceEn:'')||b.source||'').split(' (')[0];
    return ' <span class="ac-st-m" title="'+esc(full)+'">'+(E?'Reference: ':'Referinta: ')+fnd(b.value,b.value%1?1:0)+u+(src?' ('+esc(src)+')':'')+'.</span>'};
  var cH=cmp(hai,haiP,'down'),cA=cmp(au,auP,'down'),okD=doc!=null&&doc>=80,P=[];
  var title=(E?'HAI prevalence in the '+y+' survey: ':'Prevalenta IAAM in studiul din '+y+': ')+stW(cH.cls,p1(hai))+cH.t;
  // (1) studiul
  P.push((E?'<b>'+t.pat+' '+enPl(t.pat,'patient','patients')+'</b> surveyed on '+data.length+' '+enPl(data.length,'ward','wards')
      :(t.pat===1?'S-a evaluat ':'S-au evaluat ')+'<b>'+roNum(t.pat,'pacienti','pacient')+'</b> in '+roNum(data.length,'sectii','sectie'))+
    (meta.study_date?(E?' on ':', pe ')+esc(fmtDate(meta.study_date)):'')+'; '+
    (t.hai?(E?t.hai+' HAI found':(t.hai===1?'s-a gasit 1 IAAM':'s-au gasit '+roNum(t.hai,'IAAM','IAAM'))):(E?'no HAI found':'nu s-a gasit nicio IAAM'))+'.');
  // (2) unde sunt IAAM, cu referinta
  var hs=by(function(r){return +r.iaam_found||0});
  if(hs.length)P.push((E?'HAI by ward: ':'IAAM pe sectii: ')+stList(hs.map(function(r){return [sl(r),r.iaam_found+(E?' of ':' din ')+(+r.patients||0)]}),'b',E,w)+'.'+ref(bmVal('pps','hai_prevalence'),bmRefText('pps','hai_prevalence',E)));
  // (3) pacientii cu antibiotice, sectiile cu procentul cel mai mare
  var as=by(function(r){return pc(+r.patients_au||0,+r.patients||0)});
  P.push((E?'On antibiotics: ':'Cu antibiotice: ')+stW(cA.cls,p1(au))+(E?' of patients':' din pacienti')+cA.t+
    (as.length>1?(E?'; highest in ':'; cel mai mult in ')+as.slice(0,2).map(function(r){return '<b>'+esc(sl(r))+'</b> ('+fnd(pc(+r.patients_au||0,+r.patients||0),1)+'%)'}).join(E?' and ':' si '):'')+'.'+ref(bmVal('pps','amu_prevalence'),bmRefText('pps','amu_prevalence',E)));
  // (4) indicatia documentata: pragul de 80 % al paginii
  if(t.rx){
    var low=data.filter(function(r){return +r.prescriptions>0&&(+r.documented||0)/r.prescriptions<0.8}).sort(function(a,b){return a.documented/a.prescriptions-b.documented/b.prescriptions});
    P.push((E?'The indication is documented in ':'Indicatia este documentata la ')+stW(okD?'ok':'wn',p1(doc))+(E?' of '+t.rx+' '+enPl(t.rx,'prescription','prescriptions'):' din '+roNum(t.rx,'prescriptii','prescriptie'))+
      (okD?(E?', above the 80% threshold':', peste pragul de 80%'):(E?', below the 80% threshold':', sub pragul de 80%'))+
      (low.length?(E?'; below 80%: ':'; sub 80%: ')+stList(low.map(function(r){return [sl(r),fnd((+r.documented||0)/r.prescriptions*100,0)+'%']}),'b',E,w):'')+'.');
  }
  // (5) markerii de rezistenta, din importul HelicsWin
  if(ir){
    var mk=ppsMarkerCounts(ir),ml=PPS_MARKERS.filter(function(m){return mk[m.k].pos}),tot=PPS_MARKERS.some(function(m){return mk[m.k].n});
    if(tot)P.push((ml.length?(E?'Resistance markers: ':'Markeri de rezistenta: ')+stList(ml.map(function(m){return [m.sh,mk[m.k].pos+(E?' of ':' din ')+mk[m.k].n]}),'al',E,E?['markers','marker']:['markeri','marker'],'ppsShowIRDetails()')
      :stW('ok',E?'No resistance marker of the ECDC protocol':'Niciun marker de rezistenta din protocolul ECDC'))+'. '+stA('ppsShowIRDetails()',E?'ECDC details':'Detalii ECDC')+'.');
  }
  // 1.4: lista care se deschide din fiecare cifra (cifra.js): sectiile studiului, fiecare cu partea ei; apasata, sectia isi deschide fisa
  var bars=function(k,d){return cfBars(data.filter(function(r){return +r[d]>0||+r[k]>0}).sort(function(a,b){var q=function(r){return +r[d]>0?(+r[k]||0)/r[d]:-1};return q(b)-q(a)||(+b[d]||0)-(+a[d]||0)}).map(function(r){return {l:sl(r),k:+r[k]||0,d:+r[d]||0,go:'editPPS('+_jsArg(r.id)+')'}}),{keep:1,w:w})};
  var opn=function(v,a,al,b,bl,k,d,l){return v!=null&&function(){return {t:cfHow(p1(v)),s:E?'by ward, the highest share first':'pe sectii, cu procentul cel mai mare intai',
    h:cfCalc([{v:fn(a),l:al},':',{v:fn(b),l:bl},'=',{v:p1(v),l:l}])+bars(k,d)}}},pl=cfW(t.pat,'patients surveyed','patient surveyed','pacienti evaluati','pacient evaluat');
  return stBox({title:title,paras:P,figs:[
    {v:p1(hai),l:E?'HAI prevalence':'prevalenta IAAM',st:cH.cls==='b'?'':cH.cls,sub:haiP!=null?fnd(haiP,1)+'% in '+py:'',
      open:opn(hai,t.hai,E?'HAI':'IAAM',t.pat,pl,'iaam_found','patients',E?'HAI prevalence':'prevalenta IAAM')},
    {v:p1(au),l:E?'on antibiotics':'cu antibiotice',st:cA.cls==='b'?'':cA.cls,sub:auP!=null?fnd(auP,1)+'% in '+py:'',
      open:opn(au,t.au,cfW(t.au,'patients on antibiotics','patient on antibiotics','pacienti cu antibiotice','pacient cu antibiotice'),t.pat,pl,'patients_au','patients',E?'on antibiotics':'cu antibiotice')},
    {v:p1(doc),l:E?'documented indication':'indicatie documentata',st:doc==null?'':okD?'ok':'wn',sub:docP!=null?fnd(docP,1)+'% in '+py:'',
      open:opn(doc,t.doc,E?'with the indication documented':'cu indicatia documentata',t.rx,cfW(t.rx,'prescriptions','prescription','prescriptii','prescriptie'),'documented','prescriptions',E?'documented indication':'indicatie documentata')},
    {v:t.pat,l:E?'patients surveyed':'pacienti evaluati',sub:q?q.pat+' in '+py:'',
      open:t.pat>0&&function(){return {t:E?'Where the '+t.pat+' '+enPl(t.pat,'patient','patients')+' '+enPl(t.pat,'was','were'):t.pat===1?'Unde era pacientul':'Unde erau cei '+roNum(t.pat,'pacienti'),s:E?'by ward, on the day of the survey':'pe sectii, in ziua studiului',
        h:cfBars(data.filter(function(r){return +r.patients>0}).sort(function(a,b){return b.patients-a.patients}).map(function(r){return {l:sl(r),n:+r.patients,go:'editPPS('+_jsArg(r.id)+')'}}),{keep:1,w:w})}}}]});
}
// 1.0+ J5d (sistemul J) - pagina PPS pe clase (styles.css, „PPS (J5)”), cu aceleasi valori; asezarea ramane. Dialogul „Detalii ECDC” (ppsShowIRDetails) fara card plin; dialogurile raman pentru trecerea prin dialoguri.
async function rPPS(el){
  const allPps=await ga('pps');
  const irRec=allPps.find(r=>r.year===A.year&&r.type==='pps_ir');
  const ir=irRec?irRec.ir:null;
  const data=allPps.filter(r=>r.year===A.year&&r.type!=='study_meta'&&r.type!=='pps_ir').sort((a,b)=>(a.section||'').localeCompare(b.section||''));
  const meta=allPps.find(r=>r.year===A.year&&r.type==='study_meta')||{};
  const _pt=ppsTotals(data),totPat=_pt.pat,totAU=_pt.au,totIAAM=_pt.hai,totRx=_pt.rx,totDoc=_pt.doc;   // 0.34 (50): aceeasi formula si pe dashboard
  var isEN=CFG.lang==='en';

  // ── Info box ──
  var h=(isEN?'<div class="ib inf"><span>Point Prevalence Survey (PPS) according to the ECDC protocol. Carried out 1-2 times a year. ':'<div class="ib inf"><span>Studiul de Prevalenta de Moment (PPS) conform protocolului ECDC. Se realizeaza 1-2 ori pe an. ')+
    (isEN?'For detailed patient-level data entry, use <strong>HelicsWin</strong> (helicswin.net) and import the .mdb file.</span></div>':'Pentru introducere detaliata la nivel de pacient, folositi <strong>HelicsWin</strong> (helicswin.net) si importati fisierul .mdb.</span></div>');

  // ── IR import banner ──
  if(ir){
    const iaamRate=ir.patients.length?((ir.hais.length/ir.patients.length)*100).toFixed(1):'0';
    const auRate=ir.patients.length?((ir.patients.filter(p=>p.hasAmu).length/ir.patients.length)*100).toFixed(1):'0';
    h+='<div class="ib suc pps-irbar">'+
      (isEN?'<div>'+ico('circle-check')+'<strong>ECDC data imported from HelicsWin</strong> — '+ir.patients.length+' patients, '+
      ir.hais.length+' HAI ('+iaamRate+'%), '+ir.amu.length+' AB prescriptions ('+auRate+'% AU). ':'<div>'+ico('circle-check')+'<strong>Date ECDC importate din HelicsWin</strong> — '+ir.patients.length+' pacienti, '+
      ir.hais.length+' HAI ('+iaamRate+'%), '+ir.amu.length+' prescriptii AB ('+auRate+'% AU). ')+
      (isEN?'File: <code>':'Fisier: <code>')+esc(irRec._sourceFile||'')+'</code> · '+
      (isEN?'Imported: '+new Date(irRec._importedAt).toLocaleDateString('en-GB'):'Importat: '+new Date(irRec._importedAt).toLocaleDateString('ro-RO'))+'</div>'+
      (isEN?'<div><button class="btn bo bsm" onclick="ppsShowIRDetails()">ECDC details</button> ':'<div><button class="btn bo bsm" onclick="ppsShowIRDetails()">Detalii ECDC</button> ')+
      (isEN?'<button class="btn btn-danger bsm" onclick="ppsDeleteIR()" title="Delete the HelicsWin import">'+ico('trash-2','solo')+'</button></div></div>':'<button class="btn btn-danger bsm" onclick="ppsDeleteIR()" title="Sterge importul HelicsWin">'+ico('trash-2','solo')+'</button></div></div>');
  }

  // ── Povestea (1.2+, in locul celor patru carduri) ──
  if(totPat>0)h+=_ppsStoryHTML(data,_pt,allPps,meta,ir,isEN);

  // ── Metadata studiu ──
  h+='<div class="pn pps-mb16"><div class="pb">'+
    '<div class="pps-meta">'+
    (isEN?'<div class="fg pps-mw160"><label>PPS survey date</label><input type="date" id="pps-meta-date" value="':'<div class="fg pps-mw160"><label>Data studiului PPS</label><input type="date" id="pps-meta-date" value="')+esc(meta.study_date||'')+'" onchange="savePPSMeta()" onblur="_autoFixYear(this);savePPSMeta()"></div>'+
    (isEN?'<div class="fg pps-mw200"><label>Survey coordinator</label><select id="pps-meta-coord" onchange="savePPSMeta()"><option value="">— select —</option>':'<div class="fg pps-mw200"><label>Coordonator studiu</label><select id="pps-meta-coord" onchange="savePPSMeta()"><option value="">— selecteaza —</option>')+
    // v0.4 - lista de personal e CFG.personnel (CFG.people nu exista, deci selectul era gol si orice salvare
    // a antetului sterge coordonatorul). Un nume salvat care nu mai e in lista ramane ales, ca sa nu se piarda.
    (function(){var ppl=(CFG.personnel||[]).filter(function(p){return p&&p.name});
      var h=ppl.map(function(p){return '<option value="'+esc(p.name)+'"'+(meta.coordinator===p.name?' selected':'')+'>'+esc(p.name)+'</option>'}).join('');
      if(meta.coordinator&&!ppl.some(function(p){return p.name===meta.coordinator}))h+='<option value="'+esc(meta.coordinator)+'" selected>'+esc(meta.coordinator)+'</option>';
      return h})()+'</select></div>'+
    (isEN?'<div class="fg pps-f1 pps-mw200"><label>Survey notes</label><textarea class="pps-sm" id="pps-meta-notes" rows="2" onchange="savePPSMeta()">':'<div class="fg pps-f1 pps-mw200"><label>Observatii studiu</label><textarea class="pps-sm" id="pps-meta-notes" rows="2" onchange="savePPSMeta()">')+esc(meta.study_notes||'')+'</textarea></div>'+
    '</div></div></div>';

  // ── Butoane actiuni ──
  // v0.13 - la dreapta, ca pe toate paginile: importurile (verzi), exportul (chihlimbariu), apoi actiunea principala.
  // Importul .mdb ramane primul, fiind drumul recomandat; nu mai e plin, ca sa ramana un singur buton plin pe pagina.
  h+='<div class="act-row"><span class="act-sp"></span>'+
    '<button class="btn bs bsm" onclick="importHelicsWinMDB()">'+ico('save')+(isEN?'Import from HelicsWin (.mdb)':'Importa din HelicsWin (.mdb)')+'</button>'+
    (isEN?'<button class="btn bs bsm" onclick="importHelicsWin()" title="Older route; the HelicsWin .mdb file is preferred">'+ico('folder-open')+'Import from CSV, Excel or XML</button>':'<button class="btn bs bsm" onclick="importHelicsWin()" title="Varianta veche; e de preferat fisierul .mdb din HelicsWin">'+ico('folder-open')+'Importa din CSV, Excel sau XML</button>')+
    '<button class="btn bw bsm" onclick="exportPPSWord()">'+ico('file-text')+(isEN?'Download report (Word)':'Descarca raportul (Word)')+'</button>'+
    (isEN?'<button class="btn bp" onclick="editPPS()">+ Add ward</button></div>':'<button class="btn bp" onclick="editPPS()">+ Adauga sectie</button></div>');

  // ── Pacientii cu antibiotice, pe sectii ──
  if(totPat>0)h+=_ppsAuChart(data,_pt,isEN);

  // ── Tabel date per sectie ──
  h+='<div class="pn"><div class="pb pps-scroll">';
  if(data.length===0){
    h+=esAct((isEN?'<div class="es"><p>No PPS records for '+A.year+'. Add manually or import from HelicsWin.</p></div>':'<div class="es"><p>Nicio inregistrare PPS pentru '+A.year+'. Adauga manual sau importa din HelicsWin.</p></div>'),
      {label:(isEN?'Import from HelicsWin (.mdb)':'Importa din HelicsWin (.mdb)'),onclick:'importHelicsWinMDB()',ico:'save'},'pps');   // 0.34 (54)
  } else {
    h+=(isEN?'<table class="dt" id="pps-sec-tbl"><thead><tr><th>Ward</th><th>PPS date</th><th>N patients</th><th>On AB</th><th>AU%</th><th>HAI</th><th>Prescriptions</th><th>Doc. ind.</th><th>Actions</th></tr></thead><tbody>':'<table class="dt" id="pps-sec-tbl"><thead><tr><th>Sectie</th><th>Data PPS</th><th>N pacienti</th><th>Cu AB</th><th>AU%</th><th>IAAM</th><th>Prescriptii</th><th>Ind. doc.</th><th>Actiuni</th></tr></thead><tbody>');
    data.forEach(r=>{
      const rAU=r.patients>0?stPct(r.patients_au,r.patients):'—';
      const rDoc=r.prescriptions>0?stPct(r.documented,r.prescriptions):'—';
      h+='<tr><td>'+_ppsSecLabel(r.section)+'</td><td>'+(r.date_pps?esc(fmtDate(r.date_pps)):'')+'</td><td>'+esc(r.patients||0)+'</td>'+
        '<td>'+esc(r.patients_au||0)+'</td><td>'+rAU+'</td><td>'+esc(r.iaam_found||0)+'</td>'+
        '<td>'+esc(r.prescriptions||0)+'</td><td>'+rDoc+'</td>'+
        '<td class="act"><button onclick="editPPS('+_jsArg(r.id)+')">&#9998;</button><button onclick="delRec(\'pps\','+_jsArg(r.id)+')">'+ico('trash-2','solo')+'</button></td></tr>';
    });
    h+='<tr class="pps-total"><td>TOTAL</td><td></td><td>'+totPat+'</td><td>'+totAU+'</td><td>'+stPct(totAU,totPat)+'</td>'+
      '<td>'+totIAAM+'</td><td>'+totRx+'</td><td>'+stPct(totDoc,totRx)+'</td><td></td></tr>';
    h+='</tbody></table>';
  }
  h+='</div></div>';

  // ── Comparatie multi-an ──
  var years=[];
  var allYears=[...new Set(allPps.filter(r=>r.type!=='study_meta').map(r=>r.year))].sort();
  if(allYears.length>=2){
    allYears.forEach(y=>{
      var yd=allPps.filter(r=>r.year===y&&r.type!=='study_meta');
      var yPat=yd.reduce((s,r)=>s+(+r.patients||0),0);
      var yAU=yd.reduce((s,r)=>s+(+r.patients_au||0),0);
      var yIAAM=yd.reduce((s,r)=>s+(+r.iaam_found||0),0);
      var yRx=yd.reduce((s,r)=>s+(+r.prescriptions||0),0);
      var yDoc=yd.reduce((s,r)=>s+(+r.documented||0),0);
      // v0.7 - fara numitor: null („—”), nu „0” (regula „Rate si numitori”)
      years.push({year:y,pat:yPat,auPct:yPat>0?yAU/yPat*100:null,iaamPct:yPat>0?yIAAM/yPat*100:null,docPct:yRx>0?yDoc/yRx*100:null});
    });
    h+=(isEN?'<div class="pn pps-mt16"><div class="ph"><h3>PPS Multi-Year Comparison</h3></div><div class="pb pps-scroll">':'<div class="pn pps-mt16"><div class="ph"><h3>Comparatie Multi-An PPS</h3></div><div class="pb pps-scroll">')+
      (isEN?'<table class="dt"><thead><tr><th>Year</th><th>Patients</th><th>AU%</th><th>HAI prevalence%</th><th>Documented ind.%</th></tr></thead><tbody>':'<table class="dt"><thead><tr><th>An</th><th>Pacienti</th><th>AU%</th><th>Prevalenta IAAM%</th><th>Ind. Documentata%</th></tr></thead><tbody>');
    years.forEach((y,i)=>{
      var prev=i>0?years[i-1]:null;
      // v0.7 - fiecare coloana stie ce e bine: consum AB si prevalenta IAAM in sus = rosu, indicatia documentata
      // in sus = verde (inainte orice crestere era rosie, deci si imbunatatirea documentarii parea o problema)
      var arrow=function(cur,prv,upGood){if(cur==null||prv==null)return '';var c=+cur.toFixed(1),p=+prv.toFixed(1);if(c===p)return ' <span class="pps-mut">'+ico('arrow-right','solo')+'</span>';var up=c>p,good=upGood?up:!up;return ' <span class="'+(good?'sig-ok':'sig-bad')+'" title="'+(CFG.lang==='en'?(good?'Favourable trend':'Unfavourable trend'):(good?'Evolutie favorabila':'Evolutie nefavorabila'))+'">'+(up?'&#9650;':'&#9660;')+'</span>'};
      var pv=function(v){return v==null?'—':fnd(v,1)+'%'};
      h+='<tr'+(y.year===A.year?' class="pps-cur"':'')+'><td>'+esc(y.year)+'</td><td>'+esc(y.pat)+'</td>'+
        '<td>'+pv(y.auPct)+arrow(y.auPct,prev?.auPct,false)+'</td>'+
        '<td>'+pv(y.iaamPct)+arrow(y.iaamPct,prev?.iaamPct,false)+'</td>'+
        '<td>'+pv(y.docPct)+arrow(y.docPct,prev?.docPct,true)+'</td></tr>';
    });
    h+='</tbody></table></div></div>';
  }

  el.innerHTML=h;
}

// 1.2+ (graficele, 23.12.2026) - pacientii cu antibiotice pe sectii, sortate, cu „6 din 9” pe rand; marcajul = spitalul (total pacienti cu antibiotice /
// total pacienti). Pana la 1.2 linia graficului era media procentelor sectiilor (35,9 %), nu procentul spitalului (33,5 %), iar barele se citeau din tabel.
function _ppsAuChart(data,t,E){
  var rows=data.filter(function(r){return +r.patients>0}).map(function(r){return {l:_ppsSecLabel(r.section,true),n:+r.patients_au||0,d:+r.patients}}).sort(function(a,b){return b.n/b.d-a.n/a.d||b.d-a.d});
  if(!rows.length)return '';
  var hp=t.au/t.pat*100,over=rows.filter(function(r){return r.n/r.d*100>hp}),top=rows[0],b=bmVal('pps','amu_prevalence');
  var title=esc(top.l)+': '+chOf(top.n,top.d,E)+(E?' on antibiotics':' cu antibiotice')+(over.length>1?(E?'; '+over.length+' wards above the hospital':'; '+roNum(over.length,'sectii','sectie')+' peste spital'):'');
  return '<div class="ch-card">'+chHead(title,E?'Patients on antibiotics on the survey day, by ward':'Pacienti cu antibiotice in ziua studiului, pe sectii',[{c:'ref',l:(E?'hospital ':'spitalul ')+stPct(t.au,t.pat)}])+
    barList(rows.map(function(r){return {l:r.l,segs:[{n:r.n/r.d*100,c:r.n/r.d*100>hp?'neutral':'soft'}],v:esc(r.n)+(E?' of ':' din ')+esc(r.d)+' <small>('+stPct(r.n,r.d)+')</small>'}}),{max:100,ref:{v:hp,l:(E?'Hospital ':'Spitalul ')+stPct(t.au,t.pat)}})+
    (b?'<p class="ch-note">'+esc(bmRefText('pps','amu_prevalence',E))+'</p>':'')+'</div>';
}

// ── Salvare metadata studiu PPS ──
async function savePPSMeta(){
  // v0.4 - campurile se citesc INAINTE de await. Scrii la observatii si apesi direct pe alt meniu: change
  // porneste salvarea, dar dupa ga() pagina era deja alta, deci data, coordonatorul si observatiile se
  // salvau goale. Un camp care nu mai e in pagina nu se atinge.
  var y=A.year,el=function(id){return document.getElementById(id)};
  var dEl=el('pps-meta-date'),cEl=el('pps-meta-coord'),nEl=el('pps-meta-notes');
  if(!dEl&&!cEl&&!nEl)return;
  var vDate=dEl?dEl.value||'':null,vCoord=cEl?cEl.value||'':null,vNotes=nEl?nEl.value||'':null;
  // 0.38 R (CPIAAM 14.20, al 12-lea camp de data, gasit de proiectul RO): data cu anul inca in tastare (0002, 0020, 0202) nu se salveaza;
  // un an scurt („26”) se corecteaza la iesirea din camp (onblur: _autoFixYear). Nici restul nu se rescrie atunci: handlerul a pornit din
  // campul de data, iar onblur salveaza tot imediat ce anul e intreg.
  if(vDate!==null&&_dateIncomplete(vDate))return;
  var allPps=await ga('pps');
  var existing=allPps.find(r=>r.year===y&&r.type==='study_meta');
  var rec=existing?{...existing}:{year:y,type:'study_meta'};
  if(vDate!==null)rec.study_date=vDate;
  if(vCoord!==null)rec.coordinator=vCoord;
  if(vNotes!==null)rec.study_notes=vNotes;
  // 0.38 R (14.20): onblur cheama salvarea si dupa un change deja salvat; fara nimic schimbat nu se rescrie (si nu pleaca prin sincronizare)
  if(existing&&rec.study_date===existing.study_date&&rec.coordinator===existing.coordinator&&rec.study_notes===existing.study_notes)return;
  await pt('pps',rec);
}

// ── Export Word PPS (S5 — IR-based ECDC tables) ──
async function exportPPSWord(){
  const all=await ga('pps');
  const irRec=all.find(r=>r.year===A.year&&r.type==='pps_ir');
  const manualRecs=all.filter(r=>r.year===A.year&&r.type!=='study_meta'&&r.type!=='pps_ir'&&!r._fromIR);
  const meta=all.find(r=>r.year===A.year&&r.type==='study_meta')||{};
  if(!irRec && manualRecs.length===0){
    alert(_Mf('Nu exista date PPS pentru anul {y}. Importa din HelicsWin sau adauga manual.',{y:A.year}));
    return;
  }
  if(!irRec){
    // Fallback: fara IR, export un raport simplificat bazat pe agregate manuale
    return _exportPPSWordLegacy(manualRecs,meta);
  }
  await _exportPPSWordFromIR(irRec,meta);
}

// 0.31 (1) - markerii ECDC din tabelul II.6 al raportului PPS si din panoul „Detalii ECDC”: o singura definitie, cu randurile
// protocolului. Protocolul ECDC PPS v6.1 (2022), „Microorganisms”: „Specify up to three isolated microorganisms using six-letter
// microorganism codes (e.g. STAAUR=Staphylococcus aureus); see codebook.” „Antimicrobial resistance phenotype. Specify
// susceptibility to selected antimicrobial resistance (AMR) marker depending on microorganism. Report S (susceptible, standard
// dosing regimen), I (susceptible, increased exposure), R (resistant) or UNK (unknown) for the antimicrobial group (preferred) or
// for tested antimicrobials within the group. Reporting group susceptibility requires that at least one antimicrobial belonging
// to the group is tested. If several antibiotics within the group were tested (e.g. carbapenems (CAR)), then report the least
// susceptible result for the group (e.g. meropenem R and imipenem I, then CAR R).”
// „Staphylococcus aureus: OXA, GLY • MRSA: Resistant to oxacillin (OXA) or other markers of meticillin-resistant S. aureus (MRSA),
// such as cefoxitin (FOX), cloxacillin (CLO), dicloxacillin (DIC), flucloxacillin (FLC), meticillin (MET) • VRSA: Resistant to
// glycopeptides (GLY): vancomycin (VAN) or teicoplanin (TEC)” „Enterococcus spp.: GLY • VRE: Resistant to glycopeptides (GLY):
// vancomycin (VAN) or teicoplanin (TEC)” „Enterobacterales (Selection: Escherichia coli, Klebsiella spp., Enterobacter spp.,
// Proteus spp., Citrobacter spp., Serratia spp., Morganella spp.): C3G, CAR” „Pseudomonas aeruginosa: CAR” „Acinetobacter spp.: CAR”
// Regulile de aici:
// - MRSA, VRSA, VRE = R (protocolul spune „Resistant”); 3GC-NS si CAR-NS = R sau I (sufixul „-NS” = nesensibil, Magiorakos 2012:
//   „non-susceptibility refers to either a resistant, intermediate or non-susceptible result”; R5, 0.23).
// - Numitorul e numarul de izolate din grupa cu markerul RAPORTAT (S, I sau R); UNK sau lipsa nu intra: un izolat fara markerul
//   raportat nu poate fi nici pozitiv, nici negativ (regula „Rate si numitori”). Rezultatul grupei e cel mai putin sensibil.
// - Codurile: cele din sase litere ale protocolului. 0.42 (H2, D13): exportul real HelicsWin 4.8.1 scrie in tbl_hai_res.i_mo id-ul
//   listei tbl_hai_res_i_mo (Fable, 13.10.2026), pe care adaptorul il rezolva la codul din sase litere; grupa de markeri o da coloana
//   ASTGroupCode a aceleiasi liste (HelicWinCodeMap.moAstGroup: STAAUR, ENC, NE = Enterobacterales, PSEAER, ACI; PPS_MO_AST). Un cod
//   care nu e in lista HelicsWin (sau fara harta incarcata) cade pe prefixele din sase litere de mai jos (lista aplicatiei,
//   data_germeni.js: STAAUR, ENC*, ESC*, KLE*, ENB*, PRT*, CIT*, SER*, MOG*, PSEAER, ACI*), rezerva pentru IR-urile scrise cu coduri
//   (demo-ul, importurile vechi). Pe cele 152 de coduri ale listei cele doua dau aceeasi grupa (test). Codurile scurte citite pana
//   la 0.41 (SAU, ECO, KPN, ENB, EBC, ENTSPP, PAE, ACI, ACIBAU, ENF, ENM) au iesit: veneau din fisierul sintetic, nu din HelicsWin.
//   Atentie: MOR* e Moraxella si PRO* e Propionibacterium (nu Morganella si Proteus); ETBNSP (Enterobacteriaceae nespecificat) nu
//   e in selectia protocolului.
// Pana la 0.30 (si in CPIAAM 14.13 cu semnalarea `_2`) se citeau doar codurile scurte, deci pe un export cu coduri din sase litere
// toate numitoarele ieseau 0; lipseau GLY (VRSA, VRE) si Proteus, Citrobacter, Serratia, Morganella; CAR-NS era un singur rand pe
// toti bacilii gram-negativi, iar numitorul era toata specia, cu sau fara markerul raportat.
var PPS_MO_GROUPS={
  sau:{six:['STAAUR']},
  enc:{six:['ENC']},
  ebl:{six:['ESC','KLE','ENB','PRT','CIT','SER','MOG']},
  pae:{six:['PSEAER']},
  aci:{six:['ACI']}
};
// ASTGroupCode (tbl_hai_res_i_mo) -> grupa de mai sus
var PPS_MO_AST={STAAUR:'sau',ENC:'enc',NE:'ebl',PSEAER:'pae',ACI:'aci'};
var PPS_MARKERS=[
  {k:'mrsa',g:'sau',ab:'OXA',ns:false,sh:'MRSA',ro:'MRSA (S. aureus, oxacilina R)',en:'MRSA (S. aureus, oxacillin R)'},
  {k:'vrsa',g:'sau',ab:'GLY',ns:false,sh:'VRSA',ro:'VRSA (S. aureus, glicopeptide R)',en:'VRSA (S. aureus, glycopeptides R)'},
  {k:'vre',g:'enc',ab:'GLY',ns:false,sh:'VRE',ro:'VRE (Enterococcus spp., glicopeptide R)',en:'VRE (Enterococcus spp., glycopeptides R)'},
  {k:'c3g',g:'ebl',ab:'C3G',ns:true,sh:'3GC-NS Enterobacterales',ro:'3GC-NS (Enterobacterales, cefalosporine gen. 3 R sau I)',en:'3GC-NS (Enterobacterales, 3rd-generation cephalosporins R or I)'},
  {k:'carEbl',g:'ebl',ab:'CAR',ns:true,sh:'CAR-NS Enterobacterales',ro:'CAR-NS (Enterobacterales, carbapeneme R sau I)',en:'CAR-NS (Enterobacterales, carbapenems R or I)'},
  {k:'carPae',g:'pae',ab:'CAR',ns:true,sh:'CAR-NS P. aeruginosa',ro:'CAR-NS (P. aeruginosa, carbapeneme R sau I)',en:'CAR-NS (P. aeruginosa, carbapenems R or I)'},
  {k:'carAci',g:'aci',ab:'CAR',ns:true,sh:'CAR-NS Acinetobacter',ro:'CAR-NS (Acinetobacter spp., carbapeneme R sau I)',en:'CAR-NS (Acinetobacter spp., carbapenems R or I)'}
];
// grupa de markeri a unui cod de microorganism (null = specie fara markeri in protocol)
function ppsMoGroup(code){
  var c=String(code||'').trim().toUpperCase();if(!c)return null;
  var CM=(typeof window!=='undefined'&&window.HelicWinCodeMap)||null;
  var ast=CM&&typeof CM.moAstGroup==='function'?CM.moAstGroup(c):undefined;
  if(ast!==undefined)return ast&&PPS_MO_AST[ast]||null;   // cod din lista HelicsWin: grupa lui (null = fara markeri)
  return _ppsMoGroupPrefix(c);
}
// rezerva: prefixele din sase litere (un cod in afara listei HelicsWin, harta neincarcata)
function _ppsMoGroupPrefix(c){
  c=String(c||'').trim().toUpperCase();if(c.length!==6)return null;
  for(var g in PPS_MO_GROUPS)if(PPS_MO_GROUPS[g].six.some(function(p){return c.indexOf(p)===0}))return g;
  return null;
}
// 0.42 (H3) - codul IR. Protocolul v6.1 cunoaste doar S / I / R / U: „Report S (susceptible, standard dosing regimen), I (susceptible,
// increased exposure), R (resistant) or UNK (unknown) for the antimicrobial group” si, in formular, „SIR: S=susceptible, standard,
// I=susceptible, increased exp, R=resistant, U=unk”; despre categoriile vechi: „The definition of the S/I/R categories were adapted to the
// 2019 EUCAST definitions [16]: S now stands for ‘susceptible, standard dosing regimen’, previously for ‘susceptible’; I now stands for
// ‘susceptible, increased exposure’, previously for ‘intermediate susceptibility’.” Lista HelicsWin (tbl_hai_res_ir_sir1 / _sir2,
// ReferencePPS.mdb, schema 12) are in plus 6 = IR: „Intermediate or Resistant (non-susceptible, old classification)”. Regula (decizia
// din verificarea H2, 03.11.2026):
// - la markerii -NS (3GC-NS, CAR-NS: nesensibil = R sau I) IR e nesensibil: intra la numarator si la numitor;
// - la markerii pe R (MRSA, VRSA, VRE) IR e ambiguu (poate fi I): nu intra nici la numarator, nici la numitor; se numara separat
//   (`irOut`) si se spune intr-un avertisment („N izolate cu IR la <marker>”, ppsMarkerIrNotes);
// - U (necunoscut) si UNK raman in afara peste tot.
// In ordinea „cel mai putin sensibil” IR sta intre I si R: I + IR = IR, IR + R = R.
// rezultatul grupei de antibiotice pe un rand de antibiograma: cel mai putin sensibil dintre S / I / IR / R raportate; null = neraportat
function _ppsMarkerSir(r,ab){
  var rank={S:1,I:2,IR:2.5,R:3},best=null;
  [r&&r.marker1,r&&r.marker2].forEach(function(x){
    if(!x||String(x.antibiotic||'').trim().toUpperCase()!==ab)return;
    var s=String(x.sir||'').trim().toUpperCase();
    if(rank[s]&&(!best||rank[s]>rank[best]))best=s});
  return best;
}
function ppsMarkerCounts(ir){
  var res=(ir&&ir.resistance)||[],out={};
  PPS_MARKERS.forEach(function(m){
    var n=0,pos=0;
    var irOut=0;
    res.forEach(function(r){if(ppsMoGroup(r.microorganism)!==m.g)return;var s=_ppsMarkerSir(r,m.ab);if(!s)return;
      if(s==='IR'&&!m.ns){irOut++;return}   // IR la un marker pe R: ambiguu, in afara (avertisment)
      n++;if(s==='R'||(m.ns&&(s==='I'||s==='IR')))pos++});
    out[m.k]={n:n,pos:pos};if(irOut)out[m.k].irOut=irOut});
  return out;
}
// avertismentele IR: o fraza pe marker pe R cu izolate IR lasate in afara; [] cand nu sunt
function ppsMarkerIrNotes(mk,isEN){
  return PPS_MARKERS.filter(function(m){return mk&&mk[m.k]&&mk[m.k].irOut}).map(function(m){var n=mk[m.k].irOut;
    return isEN?n+' isolate'+(n===1?'':'s')+' with IR at '+m.sh+': IR (intermediate or resistant, old classification) cannot be read as R, so '+(n===1?'it is':'they are')+' left out of the numerator and the denominator.'
      :n+(n===1?' izolat':' izolate')+' cu IR la '+m.sh+': IR (intermediar sau rezistent, clasificarea veche) nu se poate citi ca R, deci nu intra nici la numarator, nici la numitor.'});
}
async function _exportPPSWordFromIR(irRec,meta){
  const ir=irRec.ir;
  var isEN=CFG.lang==='en';
  const subtitle=(isEN?'Point prevalence survey — ':'Studiu de prevalenta de moment — ')+(ir.hospital.studyStart||'?')+' → '+(ir.hospital.studyEnd||'?');
  const children=[...wCover((isEN?'PPS Report — HAI and AMU Prevalence':'Raport PPS — Prevalenta IAAM si AMU'),subtitle)];

  // Helpers scoped
  const N=ir.patients.length;
  const nHai=ir.hais.length;
  const nAmu=ir.amu.length;
  const patsHai=ir.patients.filter(p=>p.hasHai).length;
  const patsAmu=ir.patients.filter(p=>p.hasAmu).length;
  const haiPrev=N?(patsHai/N*100):0;
  const auPrev=N?(patsAmu/N*100):0;
  const patById={}; ir.patients.forEach(p=>patById[p.patientId]=p);
  const wardByCode={}; ir.wards.forEach(w=>wardByCode[w.code]=w);

  // ── 0. Info / metadata ──
  children.push(wH1(isEN?'Survey information':'Informatii studiu'));
  children.push(wSp(40));
  const W0=[3000,6026];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W0,rows:[
    wTblRow([{text:(isEN?'Hospital':'Spital'),bold:true},ir.hospital.name||CFG.hospital_name||ir.hospital.code||'—'],W0),
    wTblRow([{text:(isEN?'Hospital code (HAI-Net)':'Cod spital (HAI-Net)'),bold:true},ir.hospital.code||'—'],W0,true),
    wTblRow([{text:(isEN?'Survey period':'Perioada studiu'),bold:true},(ir.hospital.studyStart||'?')+' → '+(ir.hospital.studyEnd||'?')],W0),
    wTblRow([{text:(isEN?'Coordinator':'Coordonator'),bold:true},meta.coordinator||getCoord().name||'—'],W0,true),
    wTblRow([{text:(isEN?'Notes':'Observatii'),bold:true},meta.study_notes||'—'],W0),
    wTblRow([{text:(isEN?'Data source':'Sursa date'),bold:true},_ppsSrcText(ir._source)],W0,true),
    wTblRow([{text:(isEN?'Source file':'Fisier sursa'),bold:true},irRec._sourceFile||'—'],W0),
    wTblRow([{text:(isEN?'IR schema':'Schema IR'),bold:true},ir._schema],W0,true)
  ]}));
  children.push(wSp(60));

  // ── 1. Sumar executiv ──
  children.push(wH1(isEN?'1. Executive summary':'1. Sumar executiv'));
  children.push(wSp(40));
  const W1=[2500,2263,2263,2000];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W1,rows:[
    wTblHead((isEN?['Indicator','Value','Denominator','%']:['Indicator','Valoare','Numitor','%']),W1),
    wTblRow([(isEN?'Patients surveyed':'Pacienti evaluati'),String(N),'—','100 %'],W1),
    wTblRow([(isEN?'Patients with ≥1 HAI':'Pacienti cu ≥1 HAI'),String(patsHai),String(N),fp(patsHai,N)],W1,true,patsHai>0),
    wTblRow([(isEN?'Patients with ≥1 AMU':'Pacienti cu ≥1 AMU'),String(patsAmu),String(N),fp(patsAmu,N)],W1),
    wTblRow([(isEN?'Total HAI episodes':'Total episoade HAI'),String(nHai),'—','—'],W1,true),
    wTblRow([(isEN?'Total AMU prescriptions':'Total prescriptii AMU'),String(nAmu),'—','—'],W1)
  ]}));
  children.push(wSp(40));
  children.push(wP(isEN?'HAI prevalence: '+haiPrev.toFixed(1)+' % · AMU prevalence: '+auPrev.toFixed(1)+' %':'Prevalenta IAAM: '+haiPrev.toFixed(1).replace('.',',')+' % · Prevalenta AMU: '+auPrev.toFixed(1).replace('.',',')+' %',{size:20,bold:true}));

  // ── 2. Table II.1 — Prevalenta per sectie ──
  children.push(wPB());
  children.push(wH1(isEN?'2. Table II.1 — Prevalence by ward':'2. Tabel II.1 — Prevalenta pe sectii'));
  children.push(wSp(40));
  const secStats={};
  ir.patients.forEach(p=>{
    const k=p.wardCode||'?';
    if(!secStats[k]){const w=wardByCode[k]||{}; secStats[k]={name:w.name||k,pats:0,pHai:0,pAmu:0,amus:0,hais:0}}
    secStats[k].pats++;
    if(p.hasHai) secStats[k].pHai++;
    if(p.hasAmu) secStats[k].pAmu++;
  });
  ir.hais.forEach(h=>{const p=patById[h.patientId]; if(p && secStats[p.wardCode]) secStats[p.wardCode].hais++});
  ir.amu.forEach(a=>{const p=patById[a.patientId]; if(p && secStats[p.wardCode]) secStats[p.wardCode].amus++});
  const W2=[2800,900,900,1300,900,1300,926];
  const secRows=Object.entries(secStats).sort((a,b)=>b[1].pats-a[1].pats).map(([k,d],i)=>wTblRow([
    d.name,String(d.pats),String(d.pHai),fp(d.pHai,d.pats),String(d.pAmu),fp(d.pAmu,d.pats),String(d.amus)
  ],W2,i%2===1,d.pHai>0));
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W2,rows:[
    wTblHead((isEN?['Ward','Patients','HAI pat.','HAI prev. %','AMU pat.','AMU prev. %','Prescriptions']:['Sectie','Pacienti','Pac. HAI','Prev. HAI %','Pac. AMU','Prev. AMU %','Prescriptii']),W2),
    ...secRows,
    wTblRow([{text:'TOTAL',bold:true},{text:String(N),bold:true},{text:String(patsHai),bold:true},{text:fp(patsHai,N),bold:true},{text:String(patsAmu),bold:true},{text:fp(patsAmu,N),bold:true},{text:String(nAmu),bold:true}],W2)
  ]}));

  // ── 3. Table II.3 — HAI pe situri ECDC ──
  children.push(wPB());
  children.push(wH1(isEN?'3. Table II.3 — HAI by ECDC site':'3. Tabel II.3 — HAI pe situri ECDC'));
  children.push(wSp(40));
  if(nHai===0){
    children.push(wP((isEN?'No HAI episode identified in this survey.':'Niciun episod de HAI identificat in acest studiu.'),{size:20,italics:true,color:palDoc('ok')}));
  }else{
    const siteGroups={COV:'COVID-19',PN:isEN?'Pneumonia':'Pneumonie',UTI:isEN?'Urinary tract infection':'Infectie tract urinar',BSI:isEN?'Bloodstream infection':'Infectie circulator',SSI:isEN?'Surgical site infection':'Infectie plaga chirurgicala',CRI:isEN?'Catheter-related infection':'Infectie asociata cateterului',SYS:isEN?'Systemic':'Sistemic',GI:isEN?'Gastrointestinal':'Gastrointestinal',CNS:isEN?'Central nervous system':'Sistem nervos central',CVS:isEN?'Cardiovascular':'Cardiovascular','LRI':isEN?'Lower respiratory tract':'Respirator inferior','SST':isEN?'Skin and soft tissue':'Piele si tesut moale','BJ':isEN?'Bone / joint':'Os / articulatie','EEN':isEN?'Eye, ear, nose, mouth':'Ochi, nas, ureche, gura','REP':isEN?'Reproductive tract':'Tract reproductiv','COV':isEN?'COVID-19':'COVID-19'};
    const siteMap={}; ir.hais.forEach(h=>{const s=h.site||'?'; siteMap[s]=(siteMap[s]||0)+1});
    const groupOf=code=>{
      if(!code) return '?';
      const m=code.match(/^([A-Z]+)/); if(!m) return code;
      const pfx=m[1]; return siteGroups[pfx]||pfx;
    };
    const W3=[2000,3000,1500,1526,1000];
    const sorted=Object.entries(siteMap).sort((a,b)=>b[1]-a[1]);
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W3,rows:[
      wTblHead((isEN?['ECDC code','Group','No. of cases','% of HAI','% of patients']:['Cod ECDC','Grup','Nr. cazuri','% din HAI','% din pacienti']),W3),
      ...sorted.map(([code,n],i)=>wTblRow([code,groupOf(code),String(n),fp(n,nHai),fp(n,N)],W3,i%2===1))
    ]}));
    // Origin breakdown
    children.push(wSp(60));
    children.push(wH2(isEN?'3.1. Origin of HAI episodes':'3.1. Originea episoadelor HAI'));
    const oriMap={}; ir.hais.forEach(h=>{const o=h.origin||'UNK'; oriMap[o]=(oriMap[o]||0)+1});
    const oriLabels={CURR:isEN?'Current hospital':'Spital actual',OHOSP:isEN?'Other acute-care hospital':'Alt spital acut',LTCF:isEN?'Long-term care':'Ingrijire pe termen lung',OTHUNK:isEN?'Other / unknown':'Alta / necunoscuta',HAI:isEN?'Current hospital':'Spital actual',UNK:isEN?'Unknown':'Necunoscuta'};
    const W31=[3500,3000,2526];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W31,rows:[
      wTblHead((isEN?['Origin','No. of cases','%']:['Origine','Nr. cazuri','%']),W31),
      ...Object.entries(oriMap).sort((a,b)=>b[1]-a[1]).map(([o,n],i)=>wTblRow([oriLabels[o]||o,String(n),fp(n,nHai)],W31,i%2===1))
    ]}));
  }

  // ── 4. Table II.6 — Rezistente selectate (markeri ECDC) ──
  children.push(wPB());
  children.push(wH1(isEN?'4. Table II.6 — Selected resistance (ECDC markers)':'4. Tabel II.6 — Rezistente selectate (markeri ECDC)'));
  children.push(wSp(40));
  children.push(wP((isEN?'Resistance markers of the ECDC PPS protocol v6.1, by microorganism: MRSA and VRSA (S. aureus), VRE (Enterococcus spp.), 3GC-NS and CAR-NS (Enterobacterales: E. coli, Klebsiella, Enterobacter, Proteus, Citrobacter, Serratia, Morganella), CAR-NS (P. aeruginosa, Acinetobacter spp.). MRSA, VRSA and VRE count R; 3GC-NS and CAR-NS count R or I. Isolates tested = isolates of the group with the marker reported (S, I or R).':'Markerii de rezistenta din protocolul ECDC PPS v6.1, pe microorganism: MRSA si VRSA (S. aureus), VRE (Enterococcus spp.), 3GC-NS si CAR-NS (Enterobacterales: E. coli, Klebsiella, Enterobacter, Proteus, Citrobacter, Serratia, Morganella), CAR-NS (P. aeruginosa, Acinetobacter spp.). MRSA, VRSA si VRE numara R; 3GC-NS si CAR-NS numara R sau I. Izolate testate = izolatele grupei cu markerul raportat (S, I sau R).'),{size:18,italics:true,color:WC.gray}));
  children.push(wSp(40));
  // 0.31 (1) - randurile protocolului, din ppsMarkerCounts (aceeasi functie ca panoul „Detalii ECDC”).
  const _mk=ppsMarkerCounts(ir);
  const W4=[4000,1800,1800,1426];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W4,rows:[
    wTblHead((isEN?['Marker','Isolates tested','Positive','%']:['Marker','Izolate testate','Pozitive','%']),W4),
    ...PPS_MARKERS.map((m,i)=>{const x=_mk[m.k];return wTblRow([isEN?m.en:m.ro,String(x.n),String(x.pos),fp(x.pos,x.n)],W4,i%2===1,x.pos>0)})
  ]}));
  ppsMarkerIrNotes(_mk,isEN).forEach(t=>{children.push(wSp(20));children.push(wP(t,{size:18,italics:true,color:WC.gray}))});   // 0.42 H3

  // Lista completa antibiograme
  if(ir.resistance.length>0){
    children.push(wSp(60));
    children.push(wH2(isEN?'4.1. Detailed antibiograms':'4.1. Antibiograme detaliate'));
    const W41=[1500,1500,1500,1800,1726,1000];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W41,rows:[
      wTblHead((isEN?['Patient','HAI site','Organism','Antibiotic 1','Antibiotic 2','Profile']:['Pacient','Site HAI','Germen','Antibiotic 1','Antibiotic 2','Profil']),W41),
      ...ir.resistance.map((r,i)=>{
        const m1=r.marker1?r.marker1.antibiotic+' ('+r.marker1.sir+')':'—';
        const m2=r.marker2?r.marker2.antibiotic+' ('+r.marker2.sir+')':'—';
        const hasR=[r.marker1?.sir,r.marker2?.sir].includes('R');
        const profil=hasR?'R':'S';
        return wTblRow([r.patientId,r.site,r.microorganism,m1,m2,profil],W41,i%2===1,hasR);
      })
    ]}));
  }

  // ── 5. Table III.1 — Top antibiotice + AWaRe ──
  children.push(wPB());
  children.push(wH1(isEN?'5. Table III.1 — Antibiotic use':'5. Tabel III.1 — Utilizarea antibioticelor'));
  children.push(wSp(40));
  if(nAmu===0){
    children.push(wP((isEN?'No antibiotic prescriptions were recorded.':'Nu au fost inregistrate prescriptii de antibiotice.'),{size:20,italics:true}));
  }else{
    // Distribution by ATC + AWaRe classification
    const byAtc={};
    ir.amu.forEach(a=>{
      const _aw=atbAWaRe(a.atc,a.atcName||(typeof HWN_ATC_NAMES!=='undefined'&&HWN_ATC_NAMES[a.atc])||'',a.route||''),_it=_atbItem(a.atc);
      const k=(a.atc||'?')+(_it&&_it.awRoute?'|'+_aw:'');   // 1.0 G3-d: fosfomicina / minociclina pe randuri dupa clasa caii
      // 0.24 - codurile din HelicsWin sunt cele ECDC: J01DD62 e cefoperazona-combinatii, nu ceftolozanul de dinainte de 0.24.
      // Numele HelicsWin intra ca garda la atcCanon (data_atb.js), deci codul nu se traduce.
      const _nm=a.atcName||(typeof HWN_ATC_NAMES!=='undefined'&&HWN_ATC_NAMES[a.atc])||'';
      if(!byAtc[k]) byAtc[k]={atc:a.atc,name:a.atcName||atbLabel(a.atc,_nm||undefined)||a.atc,aware:_aw,count:0};   // 1.0 G3-d: calea din IR (P / O); fosfomicina / minociclina dupa cale
      byAtc[k].count++;
    });
    // v0.3 - atbAWaRe() intoarce codul scurt (A/W/R/X), nu numele clasei. Numaratoarea se facea
    // direct pe cod, deci A/W/R nu ajungeau in Access/Watch/Reserve si procentele ieseau mereu 0.
    const aware={Access:0,Watch:0,Reserve:0,X:0};
    const awKey={A:'Access',W:'Watch',R:'Reserve'};
    Object.values(byAtc).forEach(x=>{aware[awKey[x.aware]||'X']+=x.count});
    const totalAware=aware.Access+aware.Watch+aware.Reserve+aware.X;
    const pctAccess=totalAware>0?(aware.Access/totalAware*100):0;
    children.push(wP(isEN?'AWaRe distribution (WHO): Access '+pctAccess.toFixed(1)+' % · Watch '+(totalAware>0?(aware.Watch/totalAware*100).toFixed(1):'0')+' % · Reserve '+(totalAware>0?(aware.Reserve/totalAware*100).toFixed(1):'0')+' %':'Distributie AWaRe (OMS): Access '+pctAccess.toFixed(1).replace('.',',')+' % · Watch '+(totalAware>0?(aware.Watch/totalAware*100).toFixed(1).replace('.',','):'0')+' % · Reserve '+(totalAware>0?(aware.Reserve/totalAware*100).toFixed(1).replace('.',','):'0')+' %',{size:20,bold:true}));
    children.push(wSp(40));
    // AWaRe table
    // 1.0 G3-d (b2): coloana „Status OMS” (✓ Conform / Sub tinta (≥60%), rosie sub 60 — fara document) a iesit; dedesubt, linia de referinta
    const W5aw=[4000,2513,2513];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W5aw,rows:[
      wTblHead((isEN?['AWaRe classification','No. of prescriptions','% total']:['Clasificare AWaRe','Nr. prescriptii','% total']),W5aw),
      wTblRow(['Access',String(aware.Access),fp(aware.Access,totalAware)],W5aw,false),
      wTblRow(['Watch',String(aware.Watch),fp(aware.Watch,totalAware)],W5aw,true),
      wTblRow(['Reserve',String(aware.Reserve),fp(aware.Reserve,totalAware)],W5aw),
      wTblRow([(isEN?'Unclassified':'Neclasificate'),String(aware.X),fp(aware.X,totalAware)],W5aw,true)
    ]}));
    if(totalAware>0&&typeof bmRefParas==='function')children.push(...bmRefParas('atb','access_global',isEN,accessTargetWhat(isEN)));   // 1.0 G3-d (b2)

    // Top antibiotics
    children.push(wSp(60));
    children.push(wH2(isEN?'5.1. Top 10 prescribed antibiotics':'5.1. Top 10 antibiotice prescrise'));
    const W5t=[2800,2200,1500,1500,1026];
    const top10=Object.values(byAtc).sort((a,b)=>b.count-a.count).slice(0,10);
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W5t,rows:[
      wTblHead((isEN?['Antibiotic','ATC','No. of prescriptions','% total','AWaRe']:['Antibiotic','ATC','Nr. prescriptii','% total','AWaRe']),W5t),
      ...top10.map((x,i)=>wTblRow([x.name,x.atc,String(x.count),fp(x.count,nAmu),x.aware],W5t,i%2===1))
    ]}));
  }

  // ── 6. Table III.2 — Indicatii ──
  children.push(wSp(100));
  children.push(wH1(isEN?'6. Table III.2 — Indications for AMU':'6. Tabel III.2 — Indicatii pentru AMU'));
  children.push(wSp(40));
  if(nAmu>0){
    const indLabels={CI:isEN?'Community-acquired infection (treatment)':'Infectie comunitara (tratament)',HI:isEN?'Hospital-acquired infection (treatment)':'Infectie nosocomiala (tratament)',LI:isEN?'Infection acquired in long-term care':'Infectie dobandita in ingrijire pe termen lung',MP:isEN?'Medical prophylaxis':'Profilaxie medicala',SP1:isEN?'Surgical prophylaxis (single dose)':'Profilaxie chirurgicala (doza unica)',SP2:isEN?'Surgical prophylaxis (1 day)':'Profilaxie chirurgicala (1 zi)',SP3:isEN?'Surgical prophylaxis (> 1 day)':'Profilaxie chirurgicala (> 1 zi)',O:isEN?'Other indication':'Alta indicatie',UI:isEN?'Unknown (verified)':'Necunoscuta (verificata)',UNK:isEN?'Unknown':'Necunoscuta',NA:isEN?'Not applicable':'Nu se aplica'};
    const indMap={}; ir.amu.forEach(a=>{indMap[a.indication||'UNK']=(indMap[a.indication||'UNK']||0)+1});
    const W6=[3500,3500,2026];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W6,rows:[
      wTblHead((isEN?['ECDC code','Description','No. of prescriptions (%)']:['Cod ECDC','Descriere','Nr. prescriptii (%)']),W6),
      ...Object.entries(indMap).sort((a,b)=>b[1]-a[1]).map(([c,n],i)=>wTblRow([c,indLabels[c]||c,String(n)+' ('+fp(n,nAmu)+')'],W6,i%2===1))
    ]}));

    // Documented reason
    const documented=ir.amu.filter(a=>a.reasonInNotes).length;
    const docPct=nAmu>0?(documented/nAmu*100):0;
    children.push(wSp(40));
    children.push(wP(isEN?'Indication documented in the medical record: '+documented+' / '+nAmu+' ('+docPct.toFixed(1)+' %) — application target ≥80 %.':'Indicatie documentata in foaia de observatie: '+documented+' / '+nAmu+' ('+docPct.toFixed(1).replace('.',',')+' %) — tinta aplicatiei ≥80 %.',{size:20,bold:true,color:docPct>=80?palDoc('ok'):palDoc('alarm')}));
  }

  // ── 7. Factori de risc ──
  children.push(wPB());
  children.push(wH1(isEN?'7. Risk factors':'7. Factori de risc'));
  children.push(wSp(40));
  const cvc=ir.patients.filter(p=>p.hasCvc).length;
  const pvc=ir.patients.filter(p=>p.hasPvc).length;
  const uc=ir.patients.filter(p=>p.hasUrinaryCatheter).length;
  const mv=ir.patients.filter(p=>p.hasMechanicalVentilation).length;
  const surg=ir.patients.filter(p=>p.hasSurgery).length;
  const W7=[3500,2000,1800,1726];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W7,rows:[
    wTblHead((isEN?['Risk factor','Patients','% total','ECDC name']:['Factor de risc','Pacienti','% total','Denumire ECDC']),W7),
    wTblRow([(isEN?'Central venous catheter (CVC)':'Cateter venos central (CVC)'),String(cvc),fp(cvc,N),'p_cl'],W7),
    wTblRow([(isEN?'Peripheral venous catheter (PVC)':'Cateter venos periferic (PVC)'),String(pvc),fp(pvc,N),'p_pl'],W7,true),
    wTblRow([(isEN?'Urinary catheter':'Cateter urinar'),String(uc),fp(uc,N),'p_uc'],W7),
    wTblRow([(isEN?'Mechanical ventilation':'Ventilatie mecanica'),String(mv),fp(mv,N),'p_mv'],W7,true),
    wTblRow([(isEN?'Surgery since admission':'Chirurgie de la internare'),String(surg),fp(surg,N),'p_surg'],W7)
  ]}));

  // McCabe distribution
  const mcCabe={1:0,2:0,3:0,null:0};
  ir.patients.forEach(p=>{const k=p.mccabeScore===null?'null':p.mccabeScore; mcCabe[k]=(mcCabe[k]||0)+1});
  children.push(wSp(60));
  children.push(wH2(isEN?'7.1. McCabe score — severity of underlying disease':'7.1. Scor McCabe — severitatea bolii de baza'));
  const W71=[4000,2000,1526,1500];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W71,rows:[
    wTblHead((isEN?['Score','Category','Patients','%']:['Scor','Categorie','Pacienti','%']),W71),
    wTblRow(['1',(isEN?'Non-fatal disease':'Boala ne-fatala'),String(mcCabe[1]||0),fp(mcCabe[1]||0,N)],W71),
    wTblRow(['2',(isEN?'Ultimately fatal':'Ulterior fatala'),String(mcCabe[2]||0),fp(mcCabe[2]||0,N)],W71,true),
    wTblRow(['3',(isEN?'Rapidly fatal':'Rapid fatala'),String(mcCabe[3]||0),fp(mcCabe[3]||0,N)],W71),
    wTblRow(['—',(isEN?'Unspecified':'Nespecificat'),String(mcCabe.null||0),fp(mcCabe.null||0,N)],W71,true)
  ]}));

  // ── 8. Concluzii ──
  children.push(wPB());
  children.push(wH1(isEN?'8. Conclusions and recommendations':'8. Concluzii si recomandari'));
  children.push(wSp(40));
  const concl=[];
  concl.push(isEN?'The PPS surveyed '+N+' inpatients in '+Object.keys(secStats).length+' wards, during the period '+(ir.hospital.studyStart||'?')+' → '+(ir.hospital.studyEnd||'?')+'.':'Studiul PPS a evaluat '+N+' pacienti internati in '+Object.keys(secStats).length+' sectii, pe parcursul perioadei '+(ir.hospital.studyStart||'?')+' → '+(ir.hospital.studyEnd||'?')+'.');
  if(N>0){
    concl.push(isEN?'Overall HAI prevalence: '+haiPrev.toFixed(1)+' % (ECDC mean '+(new Date(ir.hospital.studyStart).getFullYear()||'?')+': 6.5 %). AMU prevalence: '+auPrev.toFixed(1)+' % (ECDC mean: 30.8 %).':'Prevalenta globala IAAM: '+haiPrev.toFixed(1).replace('.',',')+' % (media ECDC '+(new Date(ir.hospital.studyStart).getFullYear()||'?')+': 6,5 %). Prevalenta AMU: '+auPrev.toFixed(1).replace('.',',')+' % (media ECDC: 30,8 %).');
  }
  if(nAmu>0){
    const docPct=nAmu>0?(ir.amu.filter(a=>a.reasonInNotes).length/nAmu*100):0;
    concl.push(isEN?'Antibiotic indication documented in the record: '+docPct.toFixed(1)+' %. Application target: ≥80 %.':'Indicatia antibioticelor documentata in foaie: '+docPct.toFixed(1).replace('.',',')+' %. Tinta aplicatiei: ≥80 %.');   // 1.0 G3-b (S3): „ECDC target” nu are sursa (niciun document ECDC in Resurse nu fixeaza 80 %); e pragul aplicatiei, ca la igiena mainilor
  }
  // 0.31 (1) - markerii pozitivi, pe randurile din tabelul II.6 (pana la 0.30: MRSA, 3GC-NS si CAR-NS pe toti bacilii gram-negativi)
  const _mkPos=PPS_MARKERS.filter(m=>_mk[m.k].pos>0).map(m=>m.sh+' '+_mk[m.k].pos).join(' · ');
  if(_mkPos){
    concl.push(isEN?'ECDC markers detected: '+_mkPos+'. Enhanced MDR surveillance and adherence to isolation measures are recommended.':'Markeri ECDC detectati: '+_mkPos+'. Se recomanda intensificarea supravegherii MDR si respectarea masurilor de izolare.');
  }
  concl.forEach(c=>children.push(wBul(c,{size:20})));
  children.push(wSp(120));
  children.push(wP(isEN?'The PPS should ideally be repeated annually, according to the ECDC PPS v6.1 methodology (and '+cpv('regulations.ppsMethodology')+'). Data are reported to '+cpv('reporting.ppsDestination')+' via '+COUNTRY.reporting.ppsSubmissionTool+'.':'Studiul PPS se repeta ideal anual, conform metodologiei ECDC PPS v6.1 (si '+cpv('regulations.ppsMethodology')+'). Datele sunt raportate catre '+cpv('reporting.ppsDestination')+' prin '+COUNTRY.reporting.ppsSubmissionTool+'.',{size:18,italics:true,color:WC.gray}));

  // Signatures
  wSigBlock().forEach(s=>children.push(s));

  const doc=makeDoc(children,(isEN?'PPS Report ':'Raport PPS ')+A.year,(isEN?'PPS_Report_':'Raport_PPS_')+A.year);
  await saveDocx(doc,(isEN?'PPS_Report_':'Raport_PPS_')+A.year+'.docx');
}

// Fallback legacy pentru inregistrari manuale fara IR
async function _exportPPSWordLegacy(data,meta){
  var isEN=CFG.lang==='en';
  const subtitle=(isEN?'Point prevalence survey — ':'Studiu de prevalenta de moment — ')+A.year;
  const children=[...wCover((isEN?'PPS Report — ':'Raport PPS — ')+A.year,subtitle)];
  const _pt=ppsTotals(data),totPat=_pt.pat,totAU=_pt.au,totIA=_pt.hai,totRx=_pt.rx,totDoc=_pt.doc;
  children.push(wH1(isEN?'Summary (aggregated manual data)':'Sumar (date manuale agregate)'));
  children.push(wSp(40));
  children.push(wInfoBox(isEN?'This report is generated from manual data aggregated by ward. For a complete report (HAI by site, antibiograms, AWaRe), import the .mdb file from HelicsWin.Net.':'Acest raport este generat din date manuale agregate pe sectii. Pentru raport complet (HAI pe situri, antibiograme, AWaRe), importati fisierul .mdb din HelicsWin.Net.'));
  children.push(wSp(60));
  // indicatorii studiului, ca in povestea paginii; fara numitor „—”
  const _pp=(a,b)=>b>0?fnd(a/b*100,1)+' % ('+a+(isEN?' of ':' din ')+b+')':'—',WI=[5000,4026];
  children.push(_rpT(WI,isEN?['Indicator','Value']:['Indicator','Valoare'],[
    wTblRow([isEN?'HAI prevalence (HAI identified / patients surveyed)':'Prevalenta IAAM (IAAM identificate / pacienti evaluati)',_pp(totIA,totPat)],WI),
    wTblRow([isEN?'Patients on antibiotics':'Pacienti cu antibiotice',_pp(totAU,totPat)],WI,true),
    wTblRow([isEN?'Prescriptions with documented indication':'Prescriptii cu indicatie documentata',_pp(totDoc,totRx)],WI)]));
  children.push(wSp(60));
  const WS=[3000,1500,1500,1500,1526];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WS,rows:[
    wTblHead((isEN?['Ward','Patients','On antibiotics','HAI','Prescriptions']:['Sectie','Pacienti','Cu antibiotice','IAAM','Prescriptii']),WS),
    ...data.map((r,i)=>wTblRow([_ppsSecLabel(r.section,true),String(r.patients||0),String(r.patients_au||0),String(r.iaam_found||0),String(r.prescriptions||0)],WS,i%2===1,+r.iaam_found>0)),
    wTblRow([{text:'TOTAL',bold:true},{text:String(totPat),bold:true},{text:String(totAU),bold:true},{text:String(totIA),bold:true},{text:String(totRx),bold:true}],WS)
  ]}));
  wSigBlock().forEach(s=>children.push(s));
  const doc=makeDoc(children,(isEN?'PPS Report ':'Raport PPS ')+A.year,(isEN?'PPS_Report_legacy_':'Raport_PPS_legacy_')+A.year);
  await saveDocx(doc,(isEN?'PPS_Report_':'Raport_PPS_')+A.year+'.docx');
}
async function editPPS(id){
  let r=id?(await ga('pps')).find(x=>x.id===id):{year:A.year};if(id&&r&&r.id!==undefined)_editRemember('pps',r);   // v13.98
  if(!r)r={year:A.year};
  var isEN=CFG.lang==='en';
  openM(id?(isEN?'Edit PPS':'Editare PPS'):(isEN?'New PPS ward':'Sectie PPS Noua'),
    (isEN?'<div class="fr"><div class="fg"><label>Ward</label><select id="f-sec"><option value="">—</option>':'<div class="fr"><div class="fg"><label>Sectie</label><select id="f-sec"><option value="">—</option>')+secOptsGrouped(r.section)+'</select></div>'+
    (isEN?'<div class="fg"><label>PPS date</label><input type="date" id="f-dt" value="':'<div class="fg"><label>Data PPS</label><input type="date" id="f-dt" value="')+esc(r.date_pps||'')+'"></div></div>'+
    (isEN?'<div class="fr3"><div class="fg"><label>No. of patients surveyed</label><input type="number" id="f-pat" value="':'<div class="fr3"><div class="fg"><label>Nr. pacienti evaluati</label><input type="number" id="f-pat" value="')+esc(r.patients||'')+'" min="0"></div>'+
    (isEN?'<div class="fg"><label>Patients on antibiotics</label><input type="number" id="f-au" value="':'<div class="fg"><label>Pacienti cu antibiotice</label><input type="number" id="f-au" value="')+esc(r.patients_au||'')+'" min="0"></div>'+
    (isEN?'<div class="fg"><label>HAI identified</label><input type="number" id="f-iaam" value="':'<div class="fg"><label>IAAM identificate</label><input type="number" id="f-iaam" value="')+esc(r.iaam_found||'')+'" min="0"></div></div>'+
    (isEN?'<div class="fr"><div class="fg"><label>Total no. of AB prescriptions</label><input type="number" id="f-rx" value="':'<div class="fr"><div class="fg"><label>Nr. total prescriptii AB</label><input type="number" id="f-rx" value="')+esc(r.prescriptions||'')+'" min="0"></div>'+
    (isEN?'<div class="fg"><label>Documented indication (no.)</label><input type="number" id="f-ddoc" value="':'<div class="fg"><label>Indicatie documentata (nr.)</label><input type="number" id="f-ddoc" value="')+esc(r.documented||'')+'" min="0"></div></div>'+
    (isEN?'<div class="fg"><label>Notes / frequent antibiotics</label><textarea id="f-n" rows="3">':'<div class="fg"><label>Observatii / antibiotice frecvente</label><textarea id="f-n" rows="3">')+esc(r.notes||'')+'</textarea></div>',
  (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button><button class="btn bp" onclick="savePPS(':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button><button class="btn bp" onclick="savePPS(')+_jsArg(id||null)+(isEN?')">Save</button>':')">Salveaza</button>'));
  setTimeout(()=>{addDatePreview('f-dt');attachDirtyTracking()},50);
}
async function savePPS(id){
  const v=s=>document.getElementById(s).value;
  // A1-32 - anul urmeaza DATA studiului, nu anul din bara de sus. Altfel, cu toolbar-ul comutat
  // pe alt an, inregistrarea de azi primea anul acela si disparea din lista (care filtreaza
  // pe A.year), desi era in baza cu data corecta. Acelasi tipar reparat la registre in v13.63.
  const rec={year:yearOfDate(v('f-dt')),section:v('f-sec'),date_pps:v('f-dt'),patients:+v('f-pat')||0,patients_au:+v('f-au')||0,
    iaam_found:+v('f-iaam')||0,prescriptions:+v('f-rx')||0,documented:+v('f-ddoc')||0,notes:v('f-n').trim()};
  if(needSection(rec.section))return;
  if(id){
    rec.id=id;
    // A1-33 - pastram campurile interne ale inregistrarii existente, in primul rand `_fromIR`.
    // Tabelul listeaza SI agregatele generate din importul .mdb, fiecare cu buton de editare.
    // savePPS reconstruia inregistrarea de la zero, deci o corectie manuala pe un rand importat
    // ii stergea marcajul. La urmatorul import, bucla de curatenie (care sterge doar `_fromIR`)
    // nu o mai gasea → sectia aparea de DOUA ori, iar rPPS insumeaza randurile, deci prevalenta
    // PPS iesea umflata. In plus, raportul Word numara ca „manuale" doar inregistrarile fara
    // `_fromIR`, deci randul editat era numarat si acolo, si in IR.
    const _ex=(await gaAll('pps')).find(x=>x.id===id);
    if(_ex)Object.keys(_ex).forEach(function(k){if(k.charAt(0)==='_'&&!(k in rec))rec[k]=_ex[k]});
  }
  if(id&&!(await _editCheckConflict('pps',id)))return;   // v13.98
  await pt('pps',rec);toastSaved();closeM();render();
}

// ── IR details modal + delete (S4) ──
async function ppsShowIRDetails(){
  const all=await ga('pps');
  const irRec=all.find(r=>r.year===A.year&&r.type==='pps_ir');
  if(!irRec){alert(_Mf('Nu exista import IR pentru anul {y}',{y:A.year}));return}
  const ir=irRec.ir;
  var isEN=CFG.lang==='en';

  // HAI by site
  const haiBySite={}; ir.hais.forEach(h=>{haiBySite[h.site]=(haiBySite[h.site]||0)+1});
  // Top antibiotics
  const atbCount={}; ir.amu.forEach(a=>{const k=a.atcName||a.atc||'?'; atbCount[k]=(atbCount[k]||0)+1});
  const topAtb=Object.entries(atbCount).sort((a,b)=>b[1]-a[1]).slice(0,10);
  // Indication distribution
  const indDist={}; ir.amu.forEach(a=>{indDist[a.indication]=(indDist[a.indication]||0)+1});
  // Resistance markers - 0.31 (1): randurile protocolului ECDC PPS v6.1, din ppsMarkerCounts (ca tabelul II.6 din Word): pozitive / izolate
  // cu markerul raportat. Grupa microorganismului: ppsMoGroup (ASTGroupCode, 0.42); IR la un marker pe R: avertismentul de sub randuri.
  const _mk=ppsMarkerCounts(ir);

  let html='<div class="ppsd-fs12-lh16">';
  html+='<div class="kg ppsd-mb12">'+
    (isEN?'<div class="kc'+kcState('n')+'">'+kcIco('building')+'<div class="kl">HOSPITAL</div><div class="kv ppsd-fs16">':'<div class="kc'+kcState('n')+'">'+kcIco('building')+'<div class="kl">SPITAL</div><div class="kv ppsd-fs16">')+esc(ir.hospital.code)+'</div><div class="ks">'+esc(ir.hospital.studyStart)+' → '+esc(ir.hospital.studyEnd)+'</div></div>'+
    (isEN?'<div class="kc'+kcState('n')+'">'+kcIco('users')+'<div class="kl">PATIENTS</div><div class="kv">':'<div class="kc'+kcState('n')+'">'+kcIco('users')+'<div class="kl">PACIENTI</div><div class="kv">')+ir.patients.length+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">HAI</div><div class="kv">'+ir.hais.length+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('users')+'<div class="kl">AMU</div><div class="kv">'+ir.amu.length+'</div></div></div>';

  html+=(isEN?'<h4 class="ppsd-m12_0_6">HAI by ECDC site</h4><table class="dt"><thead><tr><th>Site</th><th>No. of cases</th></tr></thead><tbody>':'<h4 class="ppsd-m12_0_6">HAI pe situri ECDC</h4><table class="dt"><thead><tr><th>Situl</th><th>Nr cazuri</th></tr></thead><tbody>');
  Object.entries(haiBySite).sort((a,b)=>b[1]-a[1]).forEach(([s,n])=>{html+='<tr><td>'+s+'</td><td>'+n+'</td></tr>'});
  if(!Object.keys(haiBySite).length) html+=(isEN?'<tr><td colspan="2" class="ppsd-ctxtL">No HAI in this survey</td></tr>':'<tr><td colspan="2" class="ppsd-ctxtL">Nu sunt HAI in acest studiu</td></tr>');
  html+='</tbody></table>';

  html+=(isEN?'<h4 class="ppsd-m12_0_6">Resistance markers (ECDC Table II.6)</h4><div class="flex ppsd-dflex-g8-fwwrap">':'<h4 class="ppsd-m12_0_6">Markere rezistenta (ECDC Table II.6)</h4><div class="flex ppsd-dflex-g8-fwwrap">')+
    PPS_MARKERS.map(function(m){var x=_mk[m.k];return '<div class="kpi" style="background:var(--bg);border:1px solid '+(x.pos>0?'var(--c-warn)':'var(--brd)')+';padding:6px 12px;border-radius:6px">'+m.sh+': <b>'+esc(x.pos)+'</b> / '+esc(x.n)+'</div>'}).join('')+'</div>'+
    ppsMarkerIrNotes(_mk,isEN).map(function(t){return '<p class="pps-ir-note ppsd-m6_0_0-fs12-ctxtL">'+esc(t)+'</p>'}).join('');   // 0.42 H3

  html+=(isEN?'<h4 class="ppsd-m12_0_6">Top 10 prescribed antibiotics</h4><table class="dt"><thead><tr><th>Antibiotic</th><th>N</th></tr></thead><tbody>':'<h4 class="ppsd-m12_0_6">Top 10 antibiotice prescrise</h4><table class="dt"><thead><tr><th>Antibiotic</th><th>N</th></tr></thead><tbody>');
  topAtb.forEach(([n,c])=>{html+='<tr><td>'+esc(n)+'</td><td>'+c+'</td></tr>'});
  html+='</tbody></table>';

  html+=(isEN?'<h4 class="ppsd-m12_0_6">Indications (ECDC)</h4><div class="flex ppsd-dflex-g6-fwwrap">':'<h4 class="ppsd-m12_0_6">Indicatii (ECDC)</h4><div class="flex ppsd-dflex-g6-fwwrap">');
  Object.entries(indDist).sort((a,b)=>b[1]-a[1]).forEach(([i,n])=>{html+='<div class="ppsd-p4_10-bgbg2-r4">'+i+': <b>'+n+'</b></div>'});
  html+='</div>';

  html+=(isEN?'<p class="ppsd-mt12-fs11-ctxtL">IR schema: <code>':'<p class="ppsd-mt12-fs11-ctxtL">Schema IR: <code>')+esc(ir._schema)+'</code> · '+(isEN?'Source':'Sursa')+': <code>'+esc(_ppsSrcText(ir._source))+(isEN?'</code> · File: ':'</code> · Fisier: ')+esc(irRec._sourceFile||'')+'</p>';
  html+='</div>';

  openM((isEN?'PPS survey details — ':'Detalii studiu PPS — ')+A.year, html, (isEN?'<button class="btn bp" onclick="closeM()">Close</button>':'<button class="btn bp" onclick="closeM()">Inchide</button>'));
}

async function ppsDeleteIR(){
  if(!confirm(CFG.lang==='en'?'Delete IR import for year '+A.year+'? Auto-generated per-section records will also be deleted. Manual records are not affected.':'Sterge importul IR pentru anul '+A.year+'? Inregistrarile pe sectii generate automat vor fi si ele sterse. Inregistrarile manuale nu sunt afectate.'))return;
  const all=await ga('pps'), u=[];
  for(const r of all){
    if(r.year===A.year && (r.type==='pps_ir' || r._fromIR)) await dl('pps', r.id, u);
  }
  await delDone(u);
}



