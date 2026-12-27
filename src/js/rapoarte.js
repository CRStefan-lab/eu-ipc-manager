// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Rapoarte & Word Generation
// ═════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// v0.9 - butonul AI neconfigurat duce la Configurare → AI (inainte era dezactivat, deci nu facea nimic)
function _goCfgAI(){_cfgTab='ai';nav('config')}
// 1.0+ J7f (sistemul J) - pagina Rapoarte pe clase rap-* (styles.css, „J7f”), aceleasi valori; fara carduri KPI. Generatoarele Word nu se ating.
async function rRap(el){var isEN=CFG.lang==='en';
  // v13.94 (G-31) - Ollama (100% local) nu are cheie; butoanele AI ramaneau gri exact pentru
  // providerul care nu trimite nimic pe internet.
  const hasAI=!!CFG.ai_provider&&(!!aiKey()||!!(typeof AI_PROVIDERS!=='undefined'&&AI_PROVIDERS[CFG.ai_provider]&&AI_PROVIDERS[CFG.ai_provider].needsKey===false));
  const aiBtn=(fn)=>hasAI?'<button class="btn bo bsm" onclick="'+fn+'" title="'+T('ai_report_btn')+'">'+ico('sparkles')+T('ai_report_btn')+'</button>':'<button class="btn bo bsm rap-op55" onclick="_goCfgAI()" title="'+T('ai_not_configured')+'">'+ico('sparkles')+(isEN?'Set up AI':'Configureaza AI')+'</button>';   /* v0.9 - nu mai e mort: duce la Configurare → AI, iar title spune de ce */
  // v13.37 - butoanele Word foloseste genWord(fn, label) care arata dialog confirmare semnatari inainte de generare.
  el.innerHTML=(isEN?'<div class="ib inf">Reports are generated locally, in professional Word (.docx) format — cover page, tables, KPIs, configurable signatures. Before each Word report, you confirm who signs it.</div>':'<div class="ib inf">Rapoartele sunt generate local, format Word (.docx) profesionist — cover, tabele, KPI, semnaturi configurabile. Înainte de fiecare raport Word, confirmi cine semnează.</div>')+
  '<div class="rg">'+
    (isEN?'<div class="rc"><h3>Annual IPC Report</h3><p><strong>Detailed technical document</strong>: analyses, tables, indicators. Includes HAI + Quality Control + Waste + Biocides + Antibiotics + Audits + Training + Objectives. For archiving, '+esc(cpv('authorities.accreditation'))+', '+esc(cpv('authorities.publicHealthDir'))+'.</p>':'<div class="rc"><h3>Raport Anual'+esc(_teamTag())+'</h3><p><strong>Document tehnic detaliat</strong>: analize, tabele, indicatori. Include IAAM + Autocontrol + Deseuri + Biocide + ATB + Audituri + Instruire + Obiective. Pentru arhivare, '+esc(cpv('authorities.accreditation'))+', '+esc(phDir('n'))+'.</p>')+
      (isEN?'<div class="bg"><button class="btn bp" onclick="genWord(genRaportAnualWord,\'Annual Report\')">Download report (Word)</button>':'<div class="bg"><button class="btn bp" onclick="genWord(genRaportAnualWord,\'Raport Anual\')">Descarca raportul (Word)</button>')+aiBtn(isEN?'genWord(genRaportAnualWordAI,\'Annual Report (AI)\')':'genWord(genRaportAnualWordAI,\'Raport Anual (AI)\')')+'</div></div>'+
    (isEN?'<div class="rc"><h3>Quarterly Reports</h3><p><strong>Quarterly technical document</strong>: hospital activity and bed occupancy by ward, HAI, quality control, waste, biocides, antibiotics, audits, training; comparison with the previous quarter and with the same quarter of the previous year; measures and numbered conclusions.</p>':'<div class="rc"><h3>Rapoarte Trimestriale</h3><p><strong>Document tehnic trimestrial</strong>: activitatea spitalului si ocuparea pe sectie, IAAM, autocontrol, deseuri, biocide, antibiotice, audituri, instruire; comparatie cu trimestrul anterior si cu acelasi trimestru al anului trecut; masuri si concluzii numerotate.</p>')+
      '<label class="rap-dflex-aicenter-g6-fs12-m0_0_8"><input type="checkbox" id="rap-trim-pv">'+(isEN?'as meeting minutes (agenda, participants, signatures)':'ca proces-verbal de sedinta (ordine de zi, participanti, semnaturi)')+'</label>'+
      (isEN?'<div class="bg seg"><button class="btn bo" onclick="genWord(genTrimestrial,\'Report Q1\',[1])">Q1</button><button class="btn bo" onclick="genWord(genTrimestrial,\'Report Q2\',[2])">Q2</button><button class="btn bo" onclick="genWord(genTrimestrial,\'Report Q3\',[3])">Q3</button><button class="btn bo" onclick="genWord(genTrimestrial,\'Report Q4\',[4])">Q4</button></div></div>':'<div class="bg seg"><button class="btn bo" onclick="genWord(genTrimestrial,\'Raport T1\',[1])">T1</button><button class="btn bo" onclick="genWord(genTrimestrial,\'Raport T2\',[2])">T2</button><button class="btn bo" onclick="genWord(genTrimestrial,\'Raport T3\',[3])">T3</button><button class="btn bo" onclick="genWord(genTrimestrial,\'Raport T4\',[4])">T4</button></div></div>')+
    (isEN?'<div class="rc"><h3>IPC Committee Meeting Minutes</h3><p><strong>Official record of the committee</strong> (different from the Report): agenda, attendance table with signatures, short summaries referring to the Report as an annex, <strong>decision table with Responsible person and Deadline</strong>, signatures. According to '+esc(cpv('regulations.mainOrder'))+' — HAI Prevention Committee.</p>':'<div class="rc"><h3>PV Sedinta'+esc(_teamTag())+'</h3><p><strong>Act oficial al comitetului</strong> (diferit de Raport): ordine de zi, tabel participanti cu semnaturi, rezumate scurte cu trimitere la Raport ca anexa, <strong>tabel decizii cu Responsabil si Termen</strong>, semnaturi. '+(_roTermOn('regulations.mainOrder','OMS 1101/2016')?'Conform Ord. 1101/2016':'In conformitate cu '+esc(cpv('regulations.mainOrder')))+' — Comitetul de Prevenire IAAM.</p>')+
      '<label class="rap-dflex-aicenter-g6-fs12-m0_0_8"><input type="checkbox" id="rap-pv-full">'+(isEN?'with the full content of the Annual Report (sections 1–9 and charts)':'cu continutul integral al Raportului Anual (sectiunile 1–9 si graficele)')+'</label>'+
      (isEN?'<button class="btn bp" onclick="genWord(genPVCPIAAM,\'Annual IPC Committee Minutes\')">Download minutes (Word)</button></div>':'<button class="btn bp" onclick="genWord(genPVCPIAAM,'+_jsArg('PV Anual'+_teamTag())+')">Descarca procesul-verbal (Word)</button></div>')+
    (isEN?'<div class="rc"><h3>HAI Analysis</h3><p>Detailed analysis: wards, organisms, origin, MDR.</p>':'<div class="rc"><h3>Analiza IAAM</h3><p>Analiza detaliata: sectii, germeni, origine, MDR.</p>')+
      (isEN?'<div class="bg"><button class="btn bp" onclick="genWord(genAnalizaIAAMWord,\'HAI Analysis\')">Download analysis (Word)</button>':'<div class="bg"><button class="btn bp" onclick="genWord(genAnalizaIAAMWord,\'Analiza IAAM\')">Descarca analiza (Word)</button>')+aiBtn(isEN?'genWord(genAnalizaIAAMWordAI,\'HAI Analysis (AI)\')':'genWord(genAnalizaIAAMWordAI,\'Analiza IAAM (AI)\')')+'<button class="btn bs" onclick="genRegistruIAAMExcel()">'+T('rap_registru_iaam_excel')+'</button></div></div>'+
    (isEN?'<div class="rc"><h3>Microbiology Report</h3><p>Organisms isolated in the laboratory per quarter or per year, broken down by specimen and ward, with the resistance table by antibiotic category. Reproduces the report compiled manually by the laboratory. Reads the imported antibiogram data.</p>':'<div class="rc"><h3>Raport Microbiologic</h3><p>Germenii izolati in laborator pe trimestru sau pe an, cu defalcare pe produs si sectie, si tabelul de rezistenta pe categorii de antibiotice. Reproduce raportul intocmit manual de laborator. Citeste din datele de antibiograma importate.</p>')+
      (isEN?'<div class="bg seg"><button class="btn bo" onclick="genRaportMicroWord(1)">Q1</button><button class="btn bo" onclick="genRaportMicroWord(2)">Q2</button><button class="btn bo" onclick="genRaportMicroWord(3)">Q3</button><button class="btn bo" onclick="genRaportMicroWord(4)">Q4</button><button class="btn bo" onclick="genRaportMicroWord(0)">Annual</button></div></div>':'<div class="bg seg"><button class="btn bo" onclick="genRaportMicroWord(1)">T1</button><button class="btn bo" onclick="genRaportMicroWord(2)">T2</button><button class="btn bo" onclick="genRaportMicroWord(3)">T3</button><button class="btn bo" onclick="genRaportMicroWord(4)">T4</button><button class="btn bo" onclick="genRaportMicroWord(0)">Anual</button></div></div>')+
    (isEN?'<div class="rc"><h3>Quality Control Analysis</h3><p>Microbiological samples by type and ward, detailed non-compliances; ATP, protein residue tests, UV.</p>':'<div class="rc"><h3>Analiza Autocontrol</h3><p>Probe microbiologice pe tipuri si sectii, neconformitati detaliate; ATP, teste de proteine, UV.</p>')+
      (isEN?'<div class="bg"><button class="btn bp" onclick="genWord(genAnalizaAutoWord,\'Quality Control Analysis\')">Download analysis (Word)</button>':'<div class="bg"><button class="btn bp" onclick="genWord(genAnalizaAutoWord,\'Analiza Autocontrol\')">Descarca analiza (Word)</button>')+aiBtn(isEN?'genWord(genAnalizaAutoWordAI,\'Quality Control Analysis (AI)\')':'genWord(genAnalizaAutoWordAI,\'Analiza Autocontrol (AI)\')')+'<button class="btn bs" onclick="genAutoExcel()">'+(isEN?'Download samples (Excel)':'Descarca probele (Excel)')+'</button></div></div>'+
    (isEN?'<div class="rc"><h3>Waste Analysis</h3><p>Monthly trend, codes, kg/patient-day indicator.</p>':'<div class="rc"><h3>Analiza Deseuri</h3><p>Evolutie lunara, coduri, indicator kg/om-zi.</p>')+
      (isEN?'<div class="bg"><button class="btn bp" onclick="genWord(genAnalizaDesWord,\'Waste Analysis\')">Download analysis (Word)</button>':'<div class="bg"><button class="btn bp" onclick="genWord(genAnalizaDesWord,\'Analiza Deseuri\')">Descarca analiza (Word)</button>')+aiBtn(isEN?'genWord(genAnalizaDesWordAI,\'Waste Analysis (AI)\')':'genWord(genAnalizaDesWordAI,\'Analiza Deseuri (AI)\')')+'</div></div>'+
    (isEN?'<div class="rc"><h3>Antibiotic Consumption DDD/AWaRe</h3><p>DDD/100 patient-days, AWaRe classification, ESAC-Net comparison.</p>':'<div class="rc"><h3>Consum Antibiotice DDD/AWaRe</h3><p>DDD/100 zile-pat, clasificare AWaRe, comparatie ESAC-Net.</p>')+
      (isEN?'<div class="bg"><button class="btn bp" onclick="genWord(genConsumATBWord,\'Antibiotic Consumption\')">Download analysis (Word)</button>':'<div class="bg"><button class="btn bp" onclick="genWord(genConsumATBWord,\'Consum ATB\')">Descarca analiza (Word)</button>')+aiBtn(isEN?'genWord(genConsumATBWordAI,\'Antibiotic Consumption (AI)\')':'genWord(genConsumATBWordAI,\'Consum ATB (AI)\')')+'</div></div>'+
    // v0.15 EU - ghidul de biocide (Ord. 1761/2021) ascuns in editia EU (decizia userului b5)
    ((methodOf('biocideGuide')===false)?'':(isEN?'<div class="rc"><h3>Biocide Use Guide</h3><p><strong>Printable A4 landscape HTML</strong> according to '+esc(cpv('termsEn.disinfectionOrder'))+'. Wizard for selecting PTs and layout options (risk score, legend, precautions, references). Opens in a new window and can be saved as PDF from the browser.</p>':'<div class="rc"><h3>Ghid Utilizare Biocide</h3><p><strong>HTML imprimabil A4 landscape</strong> conform Ord. MS 1761/2021. Wizard de selectie TP-uri si optiuni layout (risk score, legenda, precautii, referinte). Output deschide in fereastra noua, salvabil ca PDF din browser.</p>')+
      (isEN?'<div class="bg"><button class="btn bp" onclick="genGhidBiocideOpenWizard()">Biocide guide</button></div></div>':'<div class="bg"><button class="btn bp" onclick="genGhidBiocideOpenWizard()">Ghidul de biocide</button></div></div>'))+
    (isEN?'<div class="rc"><h3>Epidemiological Investigations</h3><p>From the HAI module — the button on each case.</p>':'<div class="rc"><h3>Anchete Epidemiologice</h3><p>Din modulul IAAM — butonul pe fiecare caz.</p>')+
      (isEN?'<button class="btn bo" onclick="nav(\'iaam\')">Go to HAI</button></div>':'<button class="btn bo" onclick="nav(\'iaam\')">Mergi la IAAM</button></div>')+
    (isEN?'<div class="rc"><h3>Backup / Transfer</h3><p>JSON export/import — backup or transfer to colleagues.</p>':'<div class="rc"><h3>Backup / Transfer</h3><p>Export/import JSON — backup sau transfer la colegi.</p>')+
      '<div class="bg"><button class="btn bw" onclick="expAll()">'+(isEN?'Download a backup':'Descarca un backup')+'</button><button class="btn bo" onclick="impAll()">'+(isEN?'Load a backup':'Incarca un backup')+'</button></div></div>'+
  '</div>';
  await _rapEmptyNotes(el);
}
// 0.34 (54, D3) - pe fiecare card, cand sursa lui e goala in an, o linie „documentul ar iesi gol” cu legatura spre modul;
// butonul ramane activ. Cardul se recunoaste dupa generatorul pe care il cheama (ordinea cardurilor difera intre editii).
var RAP_SOURCES=[
  {fn:'genRaportAnualWord',src:'*'},{fn:'genTrimestrial',src:'*'},{fn:'genPVCPIAAM',src:'*'},
  {fn:'genAnalizaIAAMWord',src:'iaam'},{fn:'genRaportMicroWord',src:'lab_isolates',page:'antibiograma'},
  {fn:'genAnalizaAutoWord',src:'autocontrol'},{fn:'genAnalizaDesWord',src:'deseuri'},{fn:'genConsumATBWord',src:'atb_consum',page:'consum_atb'},
  {fn:"nav('iaam')",src:'iaam'}];
var RAP_ALL_STORES=['iaam','autocontrol','deseuri','biocide','atb_consum','audits','trainings','lab_isolates','pps','outbreaks'];
async function _rapEmptyNotes(el){
  var isEN=CFG.lang==='en',y=A.year,n={};
  for(var i=0;i<RAP_ALL_STORES.length;i++){var st=RAP_ALL_STORES[i];n[st]=(await ga(st)).filter(function(r){return r.year===y}).length}
  var all=RAP_ALL_STORES.some(function(st){return n[st]>0});
  el.querySelectorAll('.rc').forEach(function(card){
    var s=RAP_SOURCES.filter(function(x){return card.querySelector('[onclick*="'+x.fn+'"]')})[0];
    if(!s||(s.src==='*'?all:n[s.src]>0))return;
    var pg=s.src==='*'?null:(s.page||s.src);
    var p=document.createElement('p');p.className='rc-empty';
    p.innerHTML=ico('info')+'<span>'+(isEN?'No data for '+y+' — the document would be empty.':'Nu exista date pentru '+y+' — documentul ar iesi gol.')+
      (pg?' <a href="#" onclick="nav('+_jsArg(pg)+');return false">'+esc(getPageTitle(pg))+'</a>':'')+'</span>';
    var b=card.querySelector('.bg')||card.querySelector('button');
    card.insertBefore(p,b);
  });
}


// ═══════════════════════════════════════════════════════════════
const D=window.docx;
const{Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,Header,Footer,AlignmentType,HeadingLevel,BorderStyle,WidthType,ShadingType,VerticalAlign,PageNumber,PageBreak,LevelFormat}=D;
// 1.0 G5-e (K12; G1 b de la 0.43): paleta de titluri a documentelor pe rolurile PAL_DOC (palette.js), aceleasi chei ca pana acum, deci niciun
// cititor nu se schimba; culorile da: titlurile navy / teal -> neutral (verdele inchis al paletei), amber (text) -> warn-ink, gray -> chart-text, dark -> ink.
// Pana la 1.0 WC era o exceptie declarata in colors.js; acum nu mai e nicio culoare de Word scrisa direct.
const WC={navy:palDoc('neutral'),teal:palDoc('neutral'),amber:palDoc('warn-ink'),red:palDoc('alarm'),blue:palDoc('info'),green:palDoc('ok'),gray:palDoc('chart-text'),
  dark:palDoc('ink'),white:palDoc('paper'),light:palDoc('nodata-bg'),bgBlue:palDoc('info-bg'),bgAmber:palDoc('warn-bg'),bgGreen:palDoc('ok-bg')};
const BDR={style:BorderStyle.SINGLE,size:1,color:palDoc('rule')};const BRDS={top:BDR,bottom:BDR,left:BDR,right:BDR};const MARG={top:60,bottom:60,left:100,right:100};

function wTR(text,opts={}){return new TextRun({text,font:'Arial',size:opts.size||20,bold:opts.bold,italic:opts.italic,color:opts.color||WC.dark,...opts})}
function wP(children,opts={}){if(typeof children==='string')children=[wTR(children,opts)];return new Paragraph({children,spacing:{before:opts.before||0,after:opts.after||80},alignment:opts.align||AlignmentType.LEFT,...(opts.pOpts||{})})}
// titlul ramane pe pagina cu ce urmeaza (keepNext, si pe randul mic de spatiu de dupa el): altfel un capitol isi lasa titlul singur la capatul paginii
function wH1(text,color){color=color||WC.navy;return new Paragraph({keepNext:true,children:[wTR(text,{bold:true,size:26,color:WC.white})],spacing:{before:200,after:120},shading:{type:ShadingType.CLEAR,fill:color},indent:{left:120,right:120}})}
function wH2(text,color){color=color||WC.navy;return new Paragraph({keepNext:true,children:[wTR(text,{bold:true,size:22,color})],spacing:{before:160,after:80},border:{bottom:{style:BorderStyle.SINGLE,size:2,color,space:4}}})}
function wH3(text){return new Paragraph({keepNext:true,children:[wTR(text,{bold:true,size:20,color:WC.dark})],spacing:{before:120,after:60}})}
function wBul(text,opts={}){const ch=typeof text==='string'?[wTR(text,opts)]:text;return new Paragraph({children:ch,spacing:{before:40,after:40},indent:{left:480,hanging:240},bullet:{level:0}})}
function wSp(h){return new Paragraph({spacing:{before:h||80},...(h<=40?{keepNext:true}:{}),children:[]})}
// 1.0 G5-e (K13): saltul de pagina e proprietatea paragrafului (pageBreakBefore), nu un rand cu PageBreak: cand pagina de dinainte e plina
// exact (o concluzie pe ultimul rand), paragraful cu PageBreak trecea pe pagina urmatoare si saltul lui deschidea inca una, deci o pagina goala.
function wPB(){return new Paragraph({pageBreakBefore:true,children:[]})}
function wInfoBox(text,bg,bc){bg=bg||WC.bgBlue;bc=bc||WC.blue;return new Table({width:{size:9026,type:WidthType.DXA},columnWidths:[9026],rows:[new TableRow({children:[new TableCell({borders:{top:{style:BorderStyle.SINGLE,size:1,color:bc},bottom:{style:BorderStyle.SINGLE,size:1,color:bc},left:{style:BorderStyle.SINGLE,size:6,color:bc},right:{style:BorderStyle.SINGLE,size:1,color:bc}},shading:{type:ShadingType.CLEAR,fill:bg},margins:{top:80,bottom:80,left:140,right:140},width:{size:9026,type:WidthType.DXA},children:[wP(text,{size:18,italic:true,color:palDoc('info')})]})]})]});}
function wAlertBox(text){return wInfoBox(text,WC.bgAmber,WC.amber)}
function wTblHead(cells,widths){return new TableRow({tableHeader:true,children:cells.map((c,i)=>new TableCell({borders:BRDS,width:{size:widths[i],type:WidthType.DXA},shading:{type:ShadingType.CLEAR,fill:WC.navy},margins:MARG,verticalAlign:VerticalAlign.CENTER,children:[wP(c,{bold:true,size:18,color:WC.white,align:AlignmentType.CENTER})]}))})}
// 1.0 G5-e (K13): `keep` = paragrafele randului au keepNext, deci randul ramane pe pagina paragrafului de dupa tabel (concluzia); randul isi
// tine argumentele (_wArgs), ca _rpT sa-l poata reface cu `keep` pe ultimul rand.
function wTblRow(cells,widths,alt,warn,keep,cant){var r=new TableRow({cantSplit:!!cant,children:cells.map((c,i)=>new TableCell({borders:BRDS,width:{size:widths[i],type:WidthType.DXA},shading:{type:ShadingType.CLEAR,fill:warn?palDoc('warn-bg'):alt?WC.light:WC.white},margins:MARG,children:[wP(typeof c==='object'?c.children||[wTR('',Object.assign({},c,{text:c.text==null?'':String(c.text)}))]:[wTR(String(c),{size:18})],{size:18,pOpts:keep?{keepNext:true}:undefined})]}))});r._wArgs=[cells,widths,alt,warn];return r}   // 1.0 G5 (3b): `cant` = randul nu se rupe intre pagini (antibiograma)

// 1.0 G0-e (A9): `year` = anul documentului (o instruire are anul datei ei); fara el, anul din bara, ca pana acum
function wCover(title,subtitle,color,year){var isEN=CFG.lang==='en';color=color||WC.navy;return[wSp(400),new Paragraph({children:[],spacing:{before:0,after:0},border:{bottom:{style:BorderStyle.SINGLE,size:16,color,space:8}}}),wSp(200),
  new Paragraph({children:[wTR(title,{bold:true,size:44,color})],alignment:AlignmentType.CENTER}),wSp(60),
  new Paragraph({children:[wTR(subtitle,{size:24,color:WC.gray})],alignment:AlignmentType.CENTER}),wSp(200),
  new Paragraph({children:[wTR(CFG.hospital_name,{size:22,color:WC.gray})],alignment:AlignmentType.CENTER}),
  new Paragraph({children:[wTR((isEN?'Year ':'Anul ')+(year||A.year),{size:20,color:WC.gray})],alignment:AlignmentType.CENTER}),wSp(200),
  new Paragraph({children:[wTR(isEN?'Coordinator: ':'Coordonator: ',{size:18,color:WC.gray}),wTR(getCoord().name,{size:18,bold:true,color:WC.dark})],alignment:AlignmentType.CENTER}),
  new Paragraph({children:[wTR('Manager: ',{size:18,color:WC.gray}),wTR(getMgr().name,{size:18,bold:true,color:WC.dark})],alignment:AlignmentType.CENTER}),wPB()]}

// v13.37 - wSigBlock foloseste window._reportSignersOverride (Set de nume) daca e setat (per-raport).
// Altfel fallback la CFG.personnel.filter(p=>p.sign) (comportament istoric).
// Override-ul e setat de _pickSignersAndRun() inainte sa apeleze functia de generare si resetat dupa.
// v13.48 - eticheta lizibila pentru clasificarea finala (enum colonizare|infectie|infirmat).
// Fallback: text liber din versiuni vechi. 1.4 - o clasificare finala nealeasa e „—”: pana la 1.3 se scria „Infectie confirmata” din raspunsul
// de la pasul 3, adica o concluzie pe care nu o trasese nimeni.
function classifLabel(r){var isEN=CFG.lang==='en';
  var L=isEN?{colonizare:'Colonisation',infectie:'Confirmed infection (HAI)',infirmat:'Ruled out (not a HAI)'}:{colonizare:'Colonizare',infectie:'Infectie confirmata (IAAM)',infirmat:'Infirmat (nu este IAAM)'};
  if(r.classification&&L[r.classification])return L[r.classification];
  if(r.classification&&String(r.classification).trim())return String(r.classification).trim();
  return '—';
}
function wSigBlock(){const items=[wSp(200),new Paragraph({children:[],border:{bottom:{style:BorderStyle.SINGLE,size:2,color:WC.navy,space:4}}}),wSp(100)];
  var signers;
  if(window._reportSignersOverride instanceof Set){
    signers=(CFG.personnel||[]).filter(p=>window._reportSignersOverride.has(p.name));
  }else{
    signers=(CFG.personnel||[]).filter(p=>p.sign);
  }
  signers.forEach(p=>{items.push(wP([wTR(p.title||p.role,{bold:true,size:20,color:WC.navy})]));items.push(wP(p.name,{size:20}));items.push(wSp(80))});return items}

// v13.37 - wrapper pre-generare Word: dialog confirmare semnatari, apoi apeleaza functia de generare.
// `fnOrName` poate fi o functie sau un nume de functie globala (string). `label` apare in titlul dialogului.
// `args` (opțional) = array de argumente pentru functia de generare (ex: pentru genTrimestrial(q) → args=[q]).
function genWord(fnOrName,label,args){
  var fn=(typeof fnOrName==='function')?fnOrName:window[fnOrName];
  if(typeof fn!=='function'){alert((CFG.lang==='en'?'Invalid report generator: ':'Functie de generare invalida: ')+fnOrName);return}
  args=args||[];
  var isEN=CFG.lang==='en';
  var personnel=CFG.personnel||[];
  if(personnel.length===0){
    // Nici un personal configurat - genereaza fara semnatari
    // v13.96 - o exceptie inainte de saveDocx lasa overlay-ul pe watchdog-ul de 90 s, fara niciun mesaj.
    return Promise.resolve().then(function(){return fn.apply(null,args)}).catch(function(e){hideGen();errAlert(e,'Nu am putut genera documentul.','Could not generate the document.')});
  }
  // Dialog: checkbox pe fiecare persoana, default=p.sign
  var rows=personnel.map(function(p,i){
    var checked=p.sign?'checked':'';
    var titleStr=p.title?' — '+esc(p.title):'';
    return '<label class="rapd-dflex-aicenter-g8-p6_8-bb1_solid_va">'+
      '<input type="checkbox" id="gws-'+i+'" data-name="'+esc(p.name)+'" '+checked+' class="rapd-acceinfo-w16-h16">'+
      '<span class="rapd-f1-fs13"><strong>'+esc(p.name||'—')+'</strong><span class="rapd-ctxtL-b400">'+titleStr+'</span></span>'+
      '</label>';
  }).join('');
  openM(
    (isEN?'Confirm signers for ':'Confirmă semnatarii pentru ')+(label||(isEN?'this report':'acest raport')),
    '<p class="rapd-fs12-ctxtL-mb8">'+(isEN
      ?'Choose who will sign THIS report. Default = persons marked “Sign” in Settings → Hospital → Personnel.'
      :'Alege cine semnează ACEST raport. Default = persoanele cu „Semnează" bifat din Configurare → Spital → Personal.')+'</p>'+
    '<div id="gws-quick" class="rapd-dflex-g6-mb8">'+
      '<button class="btn bo bsm" onclick="_genWordToggleAll(true)">'+(isEN?'Check all':'Bifeaza toti')+'</button>'+
      '<button class="btn bo bsm" onclick="_genWordToggleAll(false)">'+(isEN?'Uncheck all':'Debifeaza toti')+'</button>'+
      (CFG.current_user?'<button class="btn bo bsm" onclick="_genWordOnlyMe()">'+(isEN?'Only me':'Doar eu')+' ('+esc(CFG.current_user)+')</button>':'')+
    '</div>'+
    '<div class="rapd-xh300-overauto-bd1_solid_varbrd-r6">'+rows+'</div>'+
    '<label class="rapd-dflex-aicenter-g6-mt10-fs12-ctxtL-c">'+
      '<input type="checkbox" id="gws-savedefault" class="rapd-acceinfo"> '+
      (isEN?'Also save as default (modifies “Sign” flags in Settings)':'Salvează și ca default (modifică „Semnează" în Configurare)')+
    '</label>',
    '<button class="btn bo" onclick="safeCloseM()">'+(isEN?'Cancel':'Anuleaza')+'</button>'+
    '<button class="btn bp" onclick="_genWordConfirm()">'+(isEN?'Download document':'Descarca documentul')+'</button>'
  );
  // Atasam datele in variabile globale temporare pentru handler-ul confirm
  window._genWordFn=fn;
  window._genWordArgs=args;
}
function _genWordToggleAll(state){
  document.querySelectorAll('#mdc input[type="checkbox"][id^="gws-"]').forEach(function(cb){
    if(cb.id==='gws-savedefault')return;
    cb.checked=!!state;
  });
}
function _genWordOnlyMe(){
  var me=CFG.current_user;if(!me)return;
  document.querySelectorAll('#mdc input[type="checkbox"][id^="gws-"]').forEach(function(cb){
    if(cb.id==='gws-savedefault')return;
    cb.checked=(cb.dataset.name===me);
  });
}
function _genWordConfirm(){
  var selected=new Set();
  document.querySelectorAll('#mdc input[type="checkbox"][id^="gws-"]').forEach(function(cb){
    if(cb.id==='gws-savedefault')return;
    if(cb.checked && cb.dataset.name)selected.add(cb.dataset.name);
  });
  var saveDefault=document.getElementById('gws-savedefault')?.checked;
  if(saveDefault){
    (CFG.personnel||[]).forEach(function(p){p.sign=selected.has(p.name)});
    saveCfg();
  }
  window._reportSignersOverride=selected;
  var fn=window._genWordFn;
  var args=window._genWordArgs||[];
  safeCloseM();
  // Apel async, apoi reset override (chiar daca esueaza)
  Promise.resolve().then(function(){return fn.apply(null,args)}).catch(function(e){hideGen();errAlert(e,'Nu am putut genera documentul.','Could not generate the document.')}).finally(function(){
    window._reportSignersOverride=null;
    window._genWordFn=null;window._genWordArgs=null;
  });
}

function wHeader(title){return new Header({children:[new Paragraph({children:[wTR(CFG.cpiaam_name+' — '+CFG.hospital_name,{size:16,color:WC.gray}),wTR('    |    '+title,{size:16,color:WC.gray,italic:true})],border:{bottom:{style:BorderStyle.SINGLE,size:2,color:WC.navy,space:4}}})]})}

function wFooter(docName){var isEN=CFG.lang==='en';
  return new Footer({children:[
    new Paragraph({children:[wTR(isEN?'Generated with '+COUNTRY.app.name+' \u00B7 Developed by Dr. Chitu Robert Stefan with the assistance of Claude AI (Anthropic)':'Generat cu '+COUNTRY.app.name+' \u00B7 Dezvoltat de Dr. Chitu Robert Stefan cu asistenta Claude AI (Anthropic)',{size:11,color:WC.gray,italic:true})],alignment:AlignmentType.CENTER}),
    new Paragraph({children:[wTR(gdprNote(),{size:8,color:WC.gray,italic:true})],alignment:AlignmentType.CENTER,spacing:{before:20,after:40}}),
    new Paragraph({children:[wTR(isEN?'Confidential — Internal use  |  '+docName+'  |  Page ':'Confidential — Uz intern  |  '+docName+'  |  Pag. ',{size:14,color:WC.gray}),
      new TextRun({children:[PageNumber.CURRENT],font:'Arial',size:14,color:WC.gray}),wTR(' / ',{size:14,color:WC.gray}),
      new TextRun({children:[PageNumber.TOTAL_PAGES],font:'Arial',size:14,color:WC.gray})],
    alignment:AlignmentType.CENTER,border:{top:{style:BorderStyle.SINGLE,size:1,color:WC.gray,space:4}}})
  ]})}

function makeDoc(children,title,docName,opts){
  // v12.57: opts.landscape=true flips dimensions for wide tables (ex: fisa observatie OMS 5 momente)
  var landscape=opts&&opts.landscape;
  var pageSize=landscape?{width:16838,height:11906,orientation:'landscape'}:{width:11906,height:16838};
  return new Document({
    styles:{default:{document:{run:{font:'Arial',size:20}}},paragraphStyles:[{id:'Heading1',name:'Heading 1',basedOn:'Normal',next:'Normal',quickFormat:true,run:{size:32,bold:true,font:'Arial'},paragraph:{spacing:{before:240,after:240}}}]},
    numbering:{config:[{reference:'bullets',levels:[{level:0,format:LevelFormat.BULLET,text:'\u2022',alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:720,hanging:360}}}}]}]},
    sections:[{properties:{page:{size:pageSize,margin:{top:1134,right:1134,bottom:1134,left:1134}}},headers:{default:wHeader(title)},footers:{default:wFooter(docName)},children}]})}

var _docDirHandle=null;
async function saveDocx(doc,filename){var isEN=CFG.lang==='en';showGen((isEN?'Generating ':'Se genereaza ')+filename+'...');
  try{
    const blob=await Packer.toBlob(doc);
    if(window.showSaveFilePicker){
      try{
        var opts={suggestedName:filename,types:[{description:'Word Document',accept:{'application/vnd.openxmlformats-officedocument.wordprocessingml.document':['.docx']}}]};
        if(_docDirHandle)opts.startIn=_docDirHandle;
        var fh=await window.showSaveFilePicker(opts);
        _docDirHandle=fh;
        var wr=await fh.createWritable();await wr.write(blob);await wr.close();
        hideGen();return;
      }catch(fsErr){
        if(fsErr.name==='AbortError'){hideGen();return}
        console.warn('File save failed, using fallback:',fsErr);
      }
    }
    saveAs(blob,filename);
  }catch(e){errAlert(e,'Nu am putut salva documentul pe disc.','Could not save the document to disk.')}hideGen()}

function addNarrative(ch,an){an.narrative.forEach(p=>{ch.push(wP(p,{size:20,before:40}))});
  if(an.alerts.length>0){ch.push(wSp(60));an.alerts.forEach(a=>{ch.push(a.level==='red'?wAlertBox(a.text):wInfoBox(a.text));ch.push(wSp(20))})}
  if(an.insights.length>0){ch.push(wSp(40));an.insights.forEach(i=>{ch.push(wBul(i))})}}
function addRecs(ch,an,title){if(an.recommendations.length===0)return;ch.push(wSp(80));if(title)ch.push(wH2(title));ch.push(wSp(20));an.recommendations.forEach(r=>{ch.push(wBul(r))})}

// ═══════════════════════════════════════════════════════════════
// WORD REPORTS
// ═══════════════════════════════════════════════════════════════

// ── Ancheta Epidemiologica (cu data externarii) ──
async function genAnchetaWord(id){var isEN=CFG.lang==='en';
  const r=(await ga('iaam')).find(x=>x.id===id);if(!r){alert(_M('Caz negasit.'));return}
  // ═══ v13.49 — rescriere completa: 12 capitole fara lacune (III/XI/XII lipseau), toate
  // datele salvate ajung in raport, fallback '—' peste tot, fara afirmatii false tip 'Nu'. ═══
  const W1=[3600,5426];function kvRow(k,v){return wTblRow([{text:k,bold:true},{text:(v===0?'0':(v||'—'))}],W1)}
  const T1=rows=>new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W1,rows:rows});
  const TW=(widths,rows)=>new Table({width:{size:9026,type:WidthType.DXA},columnWidths:widths,rows:rows});
  const dsh=v=>{const s=(v==null?'':String(v)).trim();return s||'—'};
  // lista numerotata cu fallback explicit (inainte capitolele goale rămâneau complet albe)
  const numbered=arr=>(arr&&arr.length)?arr.map((x,i)=>wP((i+1)+'. '+x,{size:20,before:40})):[wP('—',{size:20,before:40})];

  const ch=[];

  // ── Header ──
  ch.push(wP([wTR(CFG.cpiaam_name,{bold:true,size:22,color:WC.navy})],{align:AlignmentType.CENTER}),wSp(40));
  ch.push(wP([wTR(isEN?'EPIDEMIOLOGICAL INVESTIGATION REPORT':'RAPORT ANCHETA EPIDEMIOLOGICA',{bold:true,size:28,color:WC.navy})],{align:AlignmentType.CENTER}));
  ch.push(wP([wTR(isEN?'HEALTHCARE-ASSOCIATED INFECTION':'INFECTIE ASOCIATA ASISTENTEI MEDICALE',{bold:true,size:22,color:WC.navy})],{align:AlignmentType.CENTER}),wSp(30));
  // v13.49 - numarul anchetei pe paragraf PROPRIU, mai mic si gri — nu mai concureaza cu titlul
  if(r.reg_number)ch.push(wP([wTR(isEN?'Investigation no. '+r.reg_number+', '+(LANG.en.months_full[(r.month||1)-1]||'')+' '+r.year:'Ancheta nr. '+r.reg_number+' din '+(LANG.ro.months_full_ro[(r.month||1)-1]||'')+' '+r.year,{size:18,color:WC.gray,italic:true})],{align:AlignmentType.CENTER}));
  ch.push(wSp(60));
  // v13.49 - data INCEPERII anchetei (data notificarii CPIAAM) lipsea complet din raport
  ch.push(T1([
    kvRow(isEN?'Investigation start date':'Data inceperii anchetei',r.date_reported?fmtDate(r.date_reported):'—'),
    kvRow(isEN?'Completion date':'Data finalizarii',r.validated_date?fmtDate(r.validated_date):'____.____.________'),   // data validarii din fisa; fara ea se completeaza de mana (pana la 1.3: ziua in care se genera documentul)
    kvRow(isEN?'Reporting ward':'Sectia raportoare',rSec(r.section)),
    kvRow(isEN?'Ward where acquired':'Sectia de dobandire',r.section_attribution?rSec(r.section_attribution):(isEN?'Same as the reporting ward':'Identica cu sectia raportoare'))
  ]),wSp(80));

  // ── I. DATE PACIENT ──
  ch.push(wH1(isEN?'I. PATIENT DATA':'I. DATE PACIENT'),wSp(40));
  ch.push(T1([
    kvRow(isEN?'Patient (initials)':'Pacient (initiale)',dsh(r.patient)),kvRow(isEN?'Date of birth':'Data nasterii',r.date_of_birth?fmtDate(r.date_of_birth):'—'),
    kvRow(isEN?'Age':'Varsta',(typeof ageLabel==='function'?ageLabel(r):(r.age?r.age+(isEN?' years':' ani'):'—'))),kvRow('Sex',dsh(r.sex)),
    kvRow(isEN?'Residence (urban/rural)':'Mediu',dsh(r.mediu)),
    kvRow(isEN?'Registration no. (register)':'Nr. inregistrare (registru)',dsh(r.reg_number)),...(dpUseFo()?[kvRow(isEN?'Medical record no.':'Nr. foaie observatie (FO)',dsh(r.fo_number))]:[]),   // 0.26 (3)
    kvRow(isEN?'Attending physician':'Medic curant',dsh(r.doctor)),   // v13.95 (G-64) „Domiciliu" scos: ramane doar „Mediu" (urban/rural)
    kvRow(isEN?'Admission date':'Data internarii',r.date_admission?fmtDate(r.date_admission):'—'),
    kvRow(isEN?'Discharge date':'Data externarii',r.date_discharge?fmtDate(r.date_discharge):(isEN?'Patient still in hospital':'Pacient inca internat')),
    kvRow(isEN?'Length of stay':'Nr. zile internare',r.days?r.days+(isEN?' days':' zile'):'—'),
    kvRow(isEN?'Admission diagnosis':'Dg. internare',dsh((r.diag_admission||'')+(r.diag_admission_code?' ('+r.diag_admission_code+')':''))),
    kvRow(isEN?'Main discharge diagnosis':'Dg. externare principal',dsh((r.diag_discharge||'')+(r.diag_discharge_code?' ('+r.diag_discharge_code+')':''))),
    kvRow(isEN?'Secondary diagnoses':'Dg. secundare',(Array.isArray(r.diag_secondary)&&r.diag_secondary.length?r.diag_secondary.map(s=>(s.diag||'')+(s.code?' ('+s.code+')':'')).join('; '):'—'))
  ]));
  (()=>{
    const pa=r.prev_admissions;
    if(typeof pa==='string'&&pa.trim()){ch.push(wSp(20),T1([kvRow(isEN?'Previous admissions':'Internari anterioare',pa)]));return}
    if(!Array.isArray(pa)||pa.length===0){ch.push(wSp(20),T1([kvRow(isEN?'Previous admissions (last 6 months)':'Internari anterioare (ultimele 6 luni)',isEN?'None declared':'Nu au fost declarate')]));return}
    const W3=[3400,2600,3026];
    ch.push(wSp(20),wP(isEN?'Previous admissions (last 6 months):':'Internari anterioare (ultimele 6 luni):',{size:20,bold:true,before:80}),
      TW(W3,[wTblHead(isEN?['Hospital','Ward','Period']:['Spital','Sectie','Perioada'],W3),
        ...pa.map((a,i)=>wTblRow([dsh(a.hospital),dsh(a.section),dsh(a.interval)],W3,i%2===1))]));
  })();
  ch.push(wSp(80));

  // ── II. ISTORIC MEDICAL SI CLINIC ──
  ch.push(wH1(isEN?'II. MEDICAL AND CLINICAL HISTORY':'II. ISTORIC MEDICAL SI CLINIC'),wSp(40),wP(dsh(r.clinical_history||(r.no_history?(isEN?'No relevant medical history.':'Fara antecedente relevante.'):'')),{size:20}),wSp(40));
  ch.push(T1([
    kvRow(isEN?'Comorbidities':'Comorbiditati',Array.isArray(r.comorbidities)?(r.comorbidities.length?r.comorbidities.join(', '):'—'):dsh(r.comorbidities)),
    // v13.49 FIX - fallback '—' in loc de 'Nu' (o afirmatie falsa pentru un camp doar necompletat)
    kvRow(isEN?'Invasive medical devices':'Dispozitive medicale invazive',(Array.isArray(r.invasive_devices)?(r.invasive_devices.length?r.invasive_devices.join(', '):'—'):dsh(r.invasive_devices)))
  ]));
  // v13.49 - procedurile au acum data interventiei (procedures_list), afisate ca tabel
  (()=>{
    const pl=Array.isArray(r.procedures_list)?r.procedures_list.filter(p=>p&&((p.proc||'').trim()||p.date)):[];
    if(pl.length){
      const WP2=[6400,2626];
      ch.push(wSp(40),wP(isEN?'Invasive procedures / Surgical interventions:':'Proceduri invazive / Interventii chirurgicale:',{size:20,bold:true,before:60}),
        TW(WP2,[wTblHead(isEN?['Procedure / intervention','Date']:['Procedura / interventie','Data'],WP2),
          ...pl.map((p,i)=>wTblRow([dsh(p.proc),p.date?fmtDate(p.date):'—'],WP2,i%2===1))]));
    }else{
      ch.push(wSp(20),T1([kvRow(isEN?'Invasive procedures / Surgical interventions':'Proceduri invazive / Interventii chirurgicale',dsh(r.procedures))]));
    }
  })();
  ch.push(wSp(80));

  // ── III. ETIOLOGIE (capitol care LIPSEA complet din raport) ──
  ch.push(wH1(isEN?'III. AETIOLOGY':'III. ETIOLOGIE'),wSp(40));
  (()=>{
    const gl=(r.germeni&&r.germeni.length)?r.germeni:(r.organism?[{name:r.organism,mdr:r.mdr?'DA':'Nu'}]:[]);
    if(!gl.length){ch.push(wP(isEN?'No organism isolated / not specified.':'Niciun germen izolat / neprecizat.',{size:20}));return}
    const WG=[4600,2200,2226];
    ch.push(TW(WG,[wTblHead(isEN?['Organism identified','ECDC code','Resistance profile (MDR)']:['Germen identificat','Cod ECDC','Profil rezistenta (MDR)'],WG),
      ...gl.map((g,i)=>wTblRow([dsh(g.name),dsh(g.code==='MANUAL'?'manual':g.code),
        (g.mdr&&g.mdr!=='Nu')?(isEN&&g.mdr==='DA'?'YES':g.mdr):(isEN?'No':'Nu')],WG,i%2===1,!!(g.mdr&&g.mdr!=='Nu')))]));
    const mdrList=gl.filter(g=>g.mdr&&g.mdr!=='Nu');
    ch.push(wSp(40),T1([kvRow(isEN?'Multidrug-resistant organism (MDR)':'Germen multirezistent (MDR)',mdrList.length?((isEN?'YES — ':'DA — ')+mdrList.map(g=>(g.name||'?')+': '+g.mdr).join('; ')):(r.mdr?(isEN?'YES':'DA'):(isEN?'NO':'NU')))]));
  })();
  ch.push(wSp(80));

  // ── IV. FACTORI DE RISC (cu detaliile introduse in v13.48) ──
  ch.push(wH1(isEN?'IV. RISK FACTORS IDENTIFIED':'IV. FACTORI DE RISC IDENTIFICATI'),wSp(40));
  (()=>{
    const rf=r.risk_factors||[];
    if(!rf.length){ch.push(wP(iaamNoRisk(r)?(isEN?'No risk factors identified.':'Fara factori de risc identificati.'):'—',{size:20}));return}
    const det=r.risk_factor_details||{};
    const anyDet=rf.some(n=>det[n]&&((det[n].date_start||'')||(det[n].date_stop||'')||(det[n].detail||'').trim()));
    if(!anyDet){ch.push(...numbered(rf.map(n=>rfLabel(n,isEN))));return}   // 0.40 M4: cheia factorului in limba documentului
    const WR=[3500,1500,1500,900,1626];
    ch.push(TW(WR,[wTblHead(isEN?['Risk factor','From','To','Days','Details']:['Factor de risc','De la','Pana la','Zile','Detalii'],WR),
      ...rf.map((n,i)=>{const d=det[n]||{};
        return wTblRow([dsh(rfLabel(n,isEN)),d.date_start?fmtDate(d.date_start):'—',d.date_stop?fmtDate(d.date_stop):'—',
          (d.date_start&&d.date_stop)?String(calcDays(d.date_start,d.date_stop)||'—'):'—',dsh(d.detail)],WR,i%2===1)})]));
  })();
  ch.push(wSp(80));

  // ── V. DETALII INFECTIE (+ simptomatologie, buletine negative, negativare) ──
  ch.push(wH1(isEN?'V. INFECTION DETAILS':'V. DETALII INFECTIE'),wSp(40));
  ch.push(T1([
    kvRow(isEN?'HAI category (ECDC case definitions)':'Categorie IAAM (Anexa 9 ECDC)',typeof iaamCatLabel==='function'?dsh(iaamCatLabel(r.iaam_category||r.infection_type)):dsh(rInf(r.infection_type))),
    kvRow(isEN?'Site':'Localizare',dsh(r.localization)),
    // v13.49 - simptomatologia (v13.47) apare acum in raport
    kvRow(isEN?'Symptom onset date':'Data debut simptomatologie',r.date_symptom_onset?fmtDate(r.date_symptom_onset):'—'),
    kvRow(isEN?'Symptom description':'Descriere simptomatologie',dsh(r.symptoms)),
    kvRow(isEN?'Confirmation date (laboratory)':'Data confirmarii (laborator)',r.date_confirmed?fmtDate(r.date_confirmed):'—'),
    kvRow(isEN?'Date reported to the IPC team':'Data raportarii la '+_team('n'),r.date_reported?fmtDate(r.date_reported):'—'),
    kvRow(isEN?'Detection method':'Mod depistare',detLabel(r.detection)),
    kvRow(isEN?'Colonisation / Active infection':'Colonizare / Infectie activa',dsh(iaamTypeLabel(r)))
  ]));
  // v13.49 - buletinele POZITIVE (toate) + cele NEGATIVE (lipseau complet) + data negativarii
  (()=>{
    const WB=[4513,4513];
    const pos=(r.bulletins||[]).filter(b=>b&&(b.nr||b.date));
    const neg=(r.bulletins_neg||[]).filter(b=>b&&(b.nr||b.date));
    ch.push(wSp(40),wP(isEN?'Laboratory reports:':'Buletine de analiza:',{size:20,bold:true,before:60}));
    const rows=[wTblHead(isEN?['Positive reports','Negative (clearance) reports']:['Buletine pozitive','Buletine de negativare'],WB)];
    const n=Math.max(pos.length,neg.length,1);
    for(let i=0;i<n;i++){
      const p=pos[i],g=neg[i];
      rows.push(wTblRow([
        p?((p.nr||'?')+(p.date?' ('+fmtDate(p.date)+')':'')):(i===0?dsh(r.bulletin_nr):''),
        g?((g.nr||'?')+(g.date?' ('+fmtDate(g.date)+')':'')):(i===0?'—':'')
      ],WB,i%2===1));
    }
    ch.push(TW(WB,rows));
    ch.push(wSp(40),T1([kvRow(isEN?'Date of first negative result':'Data negativarii',r.date_negativare?fmtDate(r.date_negativare):'—')]));
  })();
  ch.push(wSp(80));

  // ── VI. CONTACTI ──
  ch.push(wH1(isEN?'VI. ROOM CONTACTS':'VI. CONTACTI DE SALON'),wSp(40));
  (()=>{
    const cArr=Array.isArray(r.contacts)?r.contacts.filter(c=>c&&(c.initials||(c.fo&&dpUseFo()))):[];   // 0.26 (3) - fara FO, un contact doar cu FO nu are ce arata
    if(r.no_contacts||!cArr.length){
      const legacy=(!Array.isArray(r.contacts)&&typeof r.contacts==='string')?r.contacts.trim():'';
      ch.push(T1([kvRow(isEN?'Room contacts':'Contacti de salon',r.no_contacts?(isEN?'No room contacts / Not applicable':'Nu sunt contacti de salon / Nu se aplica'):(legacy&&legacy!=='Fara contacti de salon'?legacy:(legacy?(isEN?'No contacts identified':'Fara contacti identificati'):
        (iaamContactsAnswer(r)==='da'?(isEN?'Yes, the list was not filled in':'Da, lista nu a fost completata'):'—'))))]));return;   // 1.4: fara raspuns = „—”
    }
    // v13.49 - coloane separate pentru datele de contact (v13.47), esentiale pentru corelarea cazurilor
    const WC2=dpFoWidths([1700,1500,1500,1500,2826],1);
    ch.push(TW(WC2,[wTblHead(dpFoCols(isEN?['Initials','Record no.','Contact from','To','Room / Ward']:['Initiale','Nr. FO','Contact de la','Pana la','Salon / Sectie'],1),WC2),
      ...cArr.map((c,i)=>wTblRow(dpFoCols([dsh(c.initials),dsh(c.fo),
        c.date_start?fmtDate(c.date_start):dsh(c.interval),c.date_stop?fmtDate(c.date_stop):'—',dsh(c.room)],1),WC2,i%2===1))]));
  })();
  ch.push(wSp(80));

  // ── VII. EVALUARE FOCAR ──
  ch.push(wH1(isEN?'VII. OUTBREAK ASSESSMENT':'VII. EVALUARE FOCAR'),wSp(40));
  ch.push(T1([
    kvRow(isEN?'Part of an outbreak?':'Face parte din focar?',r.outbreak==='da'?(isEN?'YES':'DA'):(r.outbreak==='nu'?(isEN?'NO':'NU'):'—')),
    kvRow(isEN?'Outbreak details':'Detalii focar',dsh(r.outbreak_details))
  ]),wSp(80));

  // ── VIII. MASURI DE CONTROL — BUG CRITIC REPARAT ──
  // Inainte capitolul citea EXCLUSIV textarea 'Alte masuri', deci toate bifele
  // (izolare, EPP, curatenie terminala, precautii, biocide, reinstruire) nu apareau niciodata.
  ch.push(wH1(isEN?'VIII. CONTROL MEASURES APPLIED':'VIII. MASURI DE CONTROL APLICATE'),wSp(40));
  (()=>{
    const YN=v=>v===true||v==='da'?(isEN?'YES':'DA'):(v===false||v==='nu'?(isEN?'NO':'NU'):'—');   // 1.4: o intrebare fara raspuns nu e „NU”
    const bio=(()=>{
      const parts=[];
      if(r.biocide_conform_po)parts.push((isEN?'According to internal SOP':'Conform PO intern')+(r.biocide_po_name?' ('+r.biocide_po_name+')':''));
      if(Array.isArray(r.biocides_used)&&r.biocides_used.length)parts.push(r.biocides_used.join('; '));
      if(!parts.length&&r.biocide_used)parts.push(r.biocide_used);
      return parts.join('; ');
    })();
    ch.push(T1([
      kvRow(isEN?'Patient isolation':'Izolare pacient',YN(r.isolation)),
      kvRow(isEN?'Precautions implemented':'Precautii implementate',dsh(iaamValLabel(r.precautions))),
      kvRow(isEN?'PPE used':'Echipamente de protectie utilizate',YN(r.ppe_used)),
      kvRow(isEN?'Terminal cleaning performed':'Curatenie terminala efectuata',YN(r.terminal_cleaning)),
      kvRow(isEN?'Biocides used':'Biocide utilizate',dsh(bio)),
      kvRow(isEN?'Staff retraining':'Reinstruire personal',dsh(iaamValLabel(r.retraining)))
    ]));
    const ms=(r.measures||[]).filter(m=>String(m||'').trim());
    ch.push(wSp(40),wP(isEN?'Other control measures:':'Alte masuri de control:',{size:20,bold:true,before:60}));
    ch.push(...numbered(ms));
  })();
  ch.push(wSp(80));

  // ── IX. TRATAMENT ANTIBIOTIC (array complet cu date, cale si durata) ──
  ch.push(wH1(isEN?'IX. ANTIBIOTIC TREATMENT':'IX. TRATAMENT ANTIBIOTIC'),wSp(40));
  (()=>{
    if(r.no_antibiotic){ch.push(wP(isEN?'No antibiotic treatment.':'Fara tratament antibiotic.',{size:20}));}
    else{
      const al=(r.antibiotics||[]).filter(a=>a&&(a.name||a.atc));
      if(!al.length){ch.push(wP(dsh(r.prev_antibiotics),{size:20}));}
      else{
        const WA=[2900,1300,1400,1400,1100,926];
        ch.push(wP(isEN?'Current antibiotic therapy:':'Antibioterapie curenta:',{size:20,bold:true}),
          TW(WA,[wTblHead(isEN?['Antibiotic','ATC code','From','To','Days','Route']:['Antibiotic','Cod ATC','De la','Pana la','Zile','Cale'],WA),
            ...al.map((a,i)=>wTblRow([dsh(atbLabel(a.atc,a.name)),dsh(atcCanon(a.atc,a.name)),
              a.date_start?fmtDate(a.date_start):'—',a.date_stop?fmtDate(a.date_stop):'—',
              (a.date_start&&a.date_stop)?String(calcDays(a.date_start,a.date_stop)||'—'):'—',
              dsh(a.route)],WA,i%2===1))]));
      }
    }
    // antibioterapia ANTERIOARA e un factor de risc — o aduc aici cu detaliile lui
    const rfd=r.risk_factor_details||{};
    const prevKey=Object.keys(rfd).find(k=>/antibioterapie|antibiotic therapy/i.test(k));   // v0.16 - si numele englezesc al listei
    const prevDet=prevKey?rfd[prevKey]:null;
    const prevTxt=prevDet?[atbNameShow(prevDet.detail),   /* 1.0 G0-e (B13) */(prevDet.date_start?(isEN?'from ':'de la ')+fmtDate(prevDet.date_start):''),(prevDet.date_stop?(isEN?'to ':'pana la ')+fmtDate(prevDet.date_stop):''),((prevDet.date_start&&prevDet.date_stop)?(calcDays(prevDet.date_start,prevDet.date_stop)+(isEN?' days':' zile')):'')].filter(x=>String(x||'').trim()).join(', '):'';
    ch.push(wSp(40),T1([kvRow(isEN?'Previous antibiotic therapy (>48h)':'Antibioterapie anterioara (>48h)',dsh(prevTxt||atbNameShow(r.prev_antibiotics)))]));   // 1.0 G0-f (F4): si rezerva trece prin atbNameShow
  })();
  ch.push(wSp(80));

  // ── X. ANCHETA CAUZEI PROBABILE ──
  ch.push(wH1(isEN?'X. INVESTIGATION OF THE PROBABLE CAUSE':'X. ANCHETA CAUZEI PROBABILE'),wSp(40));
  ch.push(T1([kvRow(isEN?'Suspected source':'Sursa suspectata',dsh(r.suspected_source))]),wSp(80));

  // ── XI. EVOLUTIE, VALIDARE SI CLASIFICARE FINALA ──
  ch.push(wH1(isEN?'XI. OUTCOME, VALIDATION AND FINAL CLASSIFICATION':'XI. EVOLUTIE, VALIDARE SI CLASIFICARE FINALA'),wSp(40));
  ch.push(T1([
    kvRow(isEN?'Status at discharge':'Status la externare',dsh(iaamValLabel(r.status_externare))),
    ...(r.status_externare==='Decedat'?[
      kvRow(isEN?'Date of death':'Data decesului',r.date_deces?fmtDate(r.date_deces):'—'),
      kvRow(isEN?'Cause of death in relation to the HAI':'Cauza decesului in raport cu IAAM',dsh(iaamValLabel(r.cauza_deces)))
    ]:[]),
    kvRow(isEN?'Origin of infection':'Originea infectiei',r.origin?originLabel(r.origin,isEN):'—'),
    kvRow(isEN?'Final classification':'Clasificare finala',classifLabel(r)),
    kvRow(isEN?'Classification notes':'Observatii clasificare',dsh(r.classification_note))
  ]),wSp(80));

  // ── XII. CONCLUZII SI RECOMANDARI (capitol care LIPSEA — cerinta directa) ──
  ch.push(wH1(isEN?'XII. CONCLUSIONS AND RECOMMENDATIONS':'XII. CONCLUZII SI RECOMANDARI'),wSp(40));
  ch.push(wP(dsh(r.conclusions),{size:20}),wSp(80));

  // ── Semnatura ──
  ch.push(wSp(200));
  ch.push(wP([wTR(isEN?'Investigation lead: ':'Responsabil ancheta: ',{size:20,color:WC.gray}),wTR(getCoord().name,{size:20,bold:true})]));
  ch.push(wP(getCoord().title,{size:18,color:WC.gray}));
  const children=ch;
  await saveDocx(makeDoc(children,isEN?'Epidemiological Investigation':'Ancheta Epidemiologica',isEN?'Epidemiological investigation':'Ancheta_IAAM'),(isEN?'Epi_Investigation_'+(r.patient||'case'):'Ancheta_Epid_'+(r.patient||'caz'))+'_'+_secFileName(r.section)+'_'+iaamCaseYear(r)+'.docx');
}

// ── Fisa IAAM (conform Ordinul 1101/2016 — Fisa de inregistrare a IAAM) ──
async function genFisaIAAM(id){var isEN=CFG.lang==='en';
  const r=(await ga('iaam')).find(x=>x.id===id);if(!r){alert(_M('Caz negasit.'));return}
  // v0.15 EU - editia europeana nu are Figura 2 a ordinului romanesc: fisa pe campurile ECDC (decizia userului, b1)
  if(methodOf('haiCaseForm')==='ecdc')return genFisaIAAM_ECDC(r);
  // ═══ FORMAT OFICIAL — Ordinul MS 1101/2016, Figura 2 ═══
  // Courier New 9pt monospace, chenare ASCII box-drawing
  const CN='Courier New',SZ=18,LH=220;// 9pt = 18 half-pt
  const LN=76;// chars per line inside box
  function cR(t,o={}){return new TextRun({text:t,font:CN,size:o.sz||SZ,bold:o.b,color:palDoc('ink')})}
  function cP(t,o={}){const runs=typeof t==='string'?[cR(t,o)]:(Array.isArray(t)?t:[cR(t,o)]);
    return new Paragraph({children:runs,spacing:{before:0,after:0,line:LH},alignment:o.center?AlignmentType.CENTER:AlignmentType.LEFT})}
  function pad(s,n){s=s||'';return s.length>=n?s.substring(0,n):s+'.'.repeat(n-s.length)}
  function padS(s,n){s=s||'';return s.length>=n?s.substring(0,n):s+' '.repeat(n-s.length)}
  function dots(n){return '.'.repeat(n)}
  function box(t){return '\u250C'+'\u2500'.repeat(LN)+'\u2510'}
  function boxB(){return '\u2514'+'\u2500'.repeat(LN)+'\u2518'}
  function boxL(t){t=t||'';if(t.length>LN)t=t.substring(0,LN);return '\u2502'+padS(t,LN)+'\u2502'}
  function boxE(){return '\u2502'+' '.repeat(LN)+'\u2502'}
  // Data helpers
  // Calc age from DOB if not stored
  let ageVal=r.age;
  if(!ageVal&&r.date_of_birth){const bd=new Date(r.date_of_birth);const ref=r.date_admission?new Date(r.date_admission):new Date();ageVal=Math.floor((ref-bd)/(365.25*86400000))}
  const dob=r.date_of_birth?r.date_of_birth.split('-'):null;
  const dobStr=dob?(dob[2]+'/'+dob[1]+'/'+dob[0]):'__/__/____';
  const admD=r.date_admission?r.date_admission.split('-'):null;
  const admStr=admD?(admD[2]+'/'+admD[1]+'/'+admD[0]):'__/__/____';
  const extD=r.date_discharge?r.date_discharge.split('-'):null;
  const extStr=extD?(extD[2]+'/'+extD[1]+'/'+extD[0]):'___/___/____';
  const _devDate=iaamDeviceDate(r);   // 0.21 (R3; CPIAAM 14.12) date_device, altfel prima procedura datata
  const devD=_devDate?_devDate.split('-'):null;
  const devStr=devD?(devD[2]+'/'+devD[1]+'/'+devD[0]):'__/__/____';
  // v13.94 (G-10) - blocul „Validare CPIAAM" din fisa (validated_by / validated_date) promitea ca
  // apare pe fisa Word, dar nu era citit de nimeni: ieseau puncte si numele coordonatorului.
  const valD=r.validated_date?String(r.validated_date).split('-'):null;
  const valStr=(valD&&valD.length===3)?(valD[2]+'/'+valD[1]+'/'+valD[0]):'.../.../.....';
  const decD=r.date_deces?r.date_deces.split('-'):null;
  const decStr=decD?(decD[2]+'/'+decD[1]+'/'+decD[0]):'___/___/____';
  const sex=r.sex||'';
  const sexM=sex==='M'||sex==='Masculin'?'X':' ';
  const sexF=sex==='F'||sex==='Feminin'?'X':' ';
  const mediu=r.mediu||'';   // 1.4: fara raspuns, nicio casuta (era „urban”)
  const medU=mediu==='Urban'?'X':' ';
  const medR=mediu==='Rural'?'X':' ';
  const secName=rSec(r.section);
  const gList=r.germeni&&r.germeni.length?r.germeni:(r.organism?[{name:r.organism,mdr:r.mdr?'DA':'Nu'}]:[]);
  const aList=r.antibiotics&&r.antibiotics.length?r.antibiotics:[];
  const riskStr=(r.risk_factors&&r.risk_factors.length)?r.risk_factors.map(n=>rfLabel(n,isEN)).join(', '):(iaamNoRisk(r)?(isEN?'No risk factors identified':'Fara factori de risc identificati'):'');
  const pName=r.patient_initials||r.patient||'';
  const statusExt=(r.status_externare||'').toLowerCase();
  const stVind=statusExt==='vindecat'?'X':' ';
  const stAmel=statusExt==='ameliorat'?'X':' ';
  const stTrans=statusExt==='transferat'?'X':' ';
  const stDec=statusExt==='decedat'?'X':' ';
  const isDec=statusExt==='decedat';
  const cauzaDec=r.cauza_deces||'';
  const cdIaam=cauzaDec==='IAAM'?'X':' ';
  const cdPos=cauzaDec==='Posibil IAAM'||cauzaDec.indexOf('posibil')>=0?'X':' ';
  const cdFara=cauzaDec==='Fara legatura'||cauzaDec.indexOf('legatur')>=0?'X':' ';
  const cdNec=cauzaDec==='Necunoscut'||cauzaDec.indexOf('necunoscut')>=0?'X':' ';
  // Origine
  // v13.43 - mapare chei origine (dropdown) → 4 casute oficiale Figura 2. Pastreaza compat cu chei vechi.
  const orig=r.origin||'';
  const origSR=(orig==='internare_curenta'||orig==='acelasi_spital'||orig==='spital_raportor'||orig.indexOf('raportor')>=0||orig.indexOf('acest spital')>=0)?'X':' ';
  const origAS=(orig==='alt_spital'||orig.indexOf('alt spital')>=0||orig.indexOf('alt ')>=0)?'X':' ';
  const origCr=(orig==='ltcf'||orig.indexOf('cronici')>=0||orig.indexOf('vârstnici')>=0||orig.indexOf('LTCF')>=0||orig.indexOf('termen lung')>=0)?'X':' ';
  const origAlt=(orig==='comunitara'||orig==='nespecificat'||orig.indexOf('comunitar')>=0||orig.indexOf('necunoscut')>=0||orig.indexOf('alte')>=0)?'X':' ';
  // ATB info
  const atbStr=aList.length>0?aList.map(a=>{
    const routeObj=ATB_ROUTES.find(x=>x.v===a.route);
    const routeN=routeObj?routeObj.n:(a.route||'');
    const period=(a.date_start?fmtDate(a.date_start):'')+(a.date_stop?(' - '+fmtDate(a.date_stop)):'');
    return (atbLabel(a.atc,a.name)||'')+(routeN?', '+routeN:'')+(period?', '+period:'');
  }).join('; '):(r.no_antibiotic?(isEN?'No antibiotic treatment':'Fara tratament antibiotic'):'');
  // Izolat / Contacti
  // v13.94 (G-09) - wizardul salveaza `isolation` (bifa „pacient izolat"), nu `isolated`; „Izolat"
  // iesea mereu gol, inclusiv la pacientii MDR izolati.
  const izolat=(r.isolation===true||r.isolation==='da')?'da':((r.isolation===false||r.isolation==='nu')?'nu':(r.isolated||''));
  const izoStr=izolat==='da'?(isEN?'yes':'da'):(izolat==='nu'?(isEN?'no':'nu'):'......');
  // v13.46 FIX - r.contacts e ARRAY de obiecte {initials,fo,interval,room}; concatenarea veche
  // producea "[object Object]" in Fisa cazului. Acum se formateaza corect fiecare contact.
  const _foOn=dpUseFo();   // 0.26 (3)
  const _ctcArr=Array.isArray(r.contacts)?r.contacts.filter(function(c){return c&&(c.initials||(c.fo&&_foOn))}):[];
  const _ctcLegacy=(!Array.isArray(r.contacts)&&typeof r.contacts==='string')?r.contacts.trim():'';
  const contStr=r.no_contacts?(isEN?'no':'nu'):(_ctcArr.length
    ?(isEN?'yes: ':'da: ')+_ctcArr.map(function(c){return (c.initials||'?')+(c.fo&&_foOn?(isEN?' (MR ':' (FO ')+c.fo+')':'')+(c.interval?', '+c.interval:'')}).join('; ')
    :(_ctcLegacy&&_ctcLegacy!=='Fara contacti de salon'?(isEN?'yes: ':'da: ')+_ctcLegacy:({da:isEN?'yes':'da',nu:isEN?'no':'nu'}[iaamContactsAnswer(r)]||'......')));   // 1.4
  const atitudine=r.attitude||r.measures_text||'';

  // Diagnistic IAAM
  const diagIaam=r.iaam_category?iaamCatLabel(r.iaam_category):(r.infection_type?rInf(r.infection_type):'');
  const diagAdm=(r.diag_admission||'')+(r.diag_admission_code?' ('+r.diag_admission_code+')':'');
  // v13.40 - diagnostic externare principal + cod + diagnostice secundare
  const diagDisch=(r.diag_discharge||'')+(r.diag_discharge_code?' ('+r.diag_discharge_code+')':'');
  const diagSecStr=(Array.isArray(r.diag_secondary)&&r.diag_secondary.length)?r.diag_secondary.map(function(s){return (s.diag||'')+(s.code?' ('+s.code+')':'')}).join('; '):'';
  const tipInterventie=r.intervention_type||r.procedures||'';
  // Germeni + rezistenta
  const germStr=gList.map(g=>g.name||'').join(', ')||'';
  const rezStr=gList.filter(g=>g.mdr&&g.mdr!=='Nu').map(g=>(g.name||'')+': '+g.mdr).join(', ')||'';
  // Now date
  const nowD=new Date();
  const nowStr=(nowD.getDate()<10?'0':'')+nowD.getDate()+'/'+((nowD.getMonth()+1)<10?'0':'')+(nowD.getMonth()+1)+'/'+nowD.getFullYear();

  const children=[
    // Figura 2
    cP(isEN?'Figure 2':'Figura 2',{center:true}),
    cP(isEN?'Healthcare-associated infection case form':'Fi\u0219a cazului de infec\u021Bie asociat\u0103 asisten\u021Bei medicale',{center:true}),
    cP(' '),
    cP(isEN?' HEALTHCARE-ASSOCIATED INFECTION (HAI) CASE FORM    Patient code/':' FI\u0218A cazului de infec\u021Bie asociat\u0103 asisten\u021Bei medicale (IAAM) Codul pacient/'),
    // fara FO randul lipseste cu totul (nu o linie punctata fara eticheta)
    ...(_foOn?[cP((isEN?' Medical record no. ':' FO ')+(r.fo_number||dots(9)))]:[]),
    cP(' '),
    cP(isEN?' '+padS('Region'+dots(10),20)+' '+padS('Hospital '+pad(CFG.hospital_name||'',15),30)+'  '+padS('Ward '+pad(secName,8),18)+'  Specialty'+dots(8):' '+padS('Jude\u021Bul'+dots(10),20)+' '+padS('Spitalul '+pad(CFG.hospital_name||'',15),30)+'  '+padS('Sec\u021Bia '+pad(secName,8),18)+'  Specialitatea'+dots(8)),
    cP(' '),
    cP(isEN?' To be completed and signed by the attending physician of the reporting':' Se completeaz\u0103 \u0219i se semneaz\u0103 de medicul curant din unitatea sanitar\u0103'),
    cP(isEN?' healthcare facility:':' raportoare:'),
    cP(' '),
    // DATE DE IDENTITATE
    cP(isEN?' IDENTIFICATION DATA':' DATE DE IDENTITATE'),
    cP(' '+box()),
    cP(' '+boxL(isEN?'Surname'+dots(9)+' First name '+dots(9)+' Date of birth '+dobStr+' Age: '+(ageVal||'...')+' yrs;':'Nume'+dots(11)+' Prenume '+dots(10)+' Data nasterii '+dobStr+' Varsta :'+(ageVal||'...')+' ani;')),
    cP(' '+boxL(isEN?'if age < 1 year'+dots(4)+' months  Sex:['+sexM+'] M ['+sexF+']F Residence ['+medU+'] urban ['+medR+'] rural':'dac\u0103 v\u00E2rsta < 1 an'+dots(4)+' luni    Sex:['+sexM+'] M ['+sexF+']F Domiciliu ['+medU+'] urban ['+medR+'] rural')),
    cP(' '+boxB()),
    cP(' '),
    // DATE CLINICE
    cP(isEN?' CLINICAL DATA:':' DATE CLINICE:'),
    cP(' '+box()),
    cP(' '+boxL(isEN?'Admission date '+admStr+'  Discharge date '+extStr:'Data intern\u0103rii '+admStr+'  Data extern\u0103rii '+extStr)),
    cP(' '+boxL(isEN?'Admission diagnosis '+pad(diagAdm,53):'Diagnosticul la internare '+pad(diagAdm,47))),
    cP(' '+boxL(isEN?'Discharge diagnosis '+pad(diagDisch,53):'Diagnosticul la externare '+pad(diagDisch,47))),
    cP(' '+boxL(isEN?'Secondary diagnoses: '+padS(diagSecStr||dots(40),LN-21):'Diagnostice secundare: '+padS(diagSecStr||dots(40),LN-23))),
    cP(' '+boxL(isEN?'Diagnosis of the healthcare-associated infection (HAI)':'Diagnosticul infec\u021Biei asociate asisten\u021Bei medicale (IAAM)')),
    cP(' '+boxL(padS(diagIaam,LN))),
    cP(' '+boxL(isEN?'Date of medical device insertion / surgical intervention '+devStr:'Data aplic\u0103rii dispozitivului medical/interven\u021Biei chirurgicale '+devStr)),
    cP(' '+boxL(isEN?'Type of intervention '+padS(tipInterventie,LN-21):'Tipul interven\u021Biei '+padS(tipInterventie,LN-19))),
    cP(' '+boxL(isEN?'Antibiotic treatment: (antibiotic, route of administration, period)':'Tratamentul antibiotic: (antibiotic, cale de administrare, perioad\u0103)')),
    cP(' '+boxL(padS(atbStr,LN))),
    cP(' '+boxL(isEN?'Isolated '+padS(izoStr,8)+'Contacts:'+padS(contStr,15)+'  Management: '+padS(atitudine,20):'Izolat '+padS(izoStr,10)+'Contac\u021Bi:'+padS(contStr,15)+'  Atitudine: '+padS(atitudine,20))),
    cP(' '+boxL(isEN?'Status at discharge:':'Statusul la externare:')),
    cP(' '+boxL(isEN?'['+stVind+'] cured ['+stAmel+'] improved ['+stTrans+'] transferred ['+stDec+'] died, if YES:':'['+stVind+'] vindecat ['+stAmel+'] ameliorat ['+stTrans+'] transferat ['+stDec+'] decedat, dac\u0103 DA:')),
    cP(' '+boxL((isEN?'Date of death ':'Data decesului ')+(isDec?decStr:'___/___/____'))),
    cP(' '+boxL(isEN?'Cause of death ['+cdIaam+'] HAI ['+cdPos+'] possibly caused by the HAI ['+cdFara+'] not related':'Cauza decesului ['+cdIaam+'] IAAM ['+cdPos+'] posibil cauzata de infectia IAAM ['+cdFara+'] fara legatura')),
    cP(' '+boxL(isEN?'to the HAI ['+cdNec+'] unknown':'cu IAAM ['+cdNec+'] necunoscut')),
    cP(' '+boxB()),
    cP(' '),
    // FACTORI DE RISC ASOCIATI
    cP(isEN?'  ASSOCIATED RISK FACTORS':'  FACTORI DE RISC ASOCIA\u021AI'),
    cP(' '+box()),
    cP(' '+boxL(padS(riskStr.substring(0,LN),LN))),
  ];
  // If risk factors text is longer, add more lines
  if(riskStr.length>LN){
    let rem=riskStr.substring(LN);
    while(rem.length>0){
      children.push(cP(' '+boxL(padS(rem.substring(0,LN),LN))));
      rem=rem.substring(LN);
    }
  }else if(!riskStr){
    children.push(cP(' '+boxE()));
  }
  children.push(
    cP(' '+boxB()),
    cP(' '),
    // DATE DE LABORATOR
    cP(isEN?' LABORATORY DATA:':' DATE DE LABORATOR:'),
    cP(' '+box()),
    cP(' '+boxL(isEN?'Aetiology: organism / organisms in polymicrobial infections':'Etiologia: Germene / germeni \u00EEn situa\u021Bia infec\u021Biilor cu etiologie multipl\u0103')),
    cP(' '+boxL(padS(germStr,LN))),
    cP(' '+boxL(isEN?'Antimicrobial resistance':'Rezisten\u021Ba microbian\u0103')),
    cP(' '+boxL(padS(rezStr,LN))),
    cP(' '+boxB()),
    cP(' '),
    // CLASIFICAREA CAZULUI - originea
    cP(isEN?' CASE CLASSIFICATION - origin:':' CLASIFICAREA CAZULUI - originea:'),
    cP(' '+box()),
    cP(' '+boxL(isEN?' ['+origSR+'] From the reporting hospital            ['+origAS+'] From another hospital':' ['+origSR+'] Din spitalul raportor                  ['+origAS+'] Din alt spital')),
    cP(' '+boxL(isEN?' ['+origCr+'] Chronic/elderly care facilities        ['+origAlt+'] Other types of':' ['+origCr+'] Unit\u0103\u021Bi de \u00EEngrijire cronici/v\u00E2rstnici ['+origAlt+'] Alte tipuri de \u00EEngrijiri')),
    cP(' '+boxL(isEN?'                                                healthcare':'                                            medicale')),
    cP(' '+boxB()),
    cP(' '),
    cP(isEN?' Signature and stamp of the attending physician:   Date completed:':' Semn\u0103tura \u0219i parafa medicului curant:              Data complet\u0103rii:'),
    cP('  '+dots(36)+'              '+nowStr),
    cP(' '),
    cP(isEN?' Date the form was validated by the head of the healthcare-associated infection':' Data valid\u0103rii Fi\u0219ei de \u0219eful serviciului de prevenire a infec\u021Biilor asociate'),
    cP(isEN?' prevention service '+valStr+' Signature and stamp: '+(r.validated_by||getCoord().name||dots(20)):' asisten\u021Bei '+valStr+' Semn\u0103tura \u0219i parafa: '+(r.validated_by||getCoord().name||dots(20))),
  );

  // Build document with Courier New defaults, US Letter page (same as original)
  const fn=(isEN?'HAI_Case_Form_':'Fisa_IAAM_')+(pName||(isEN?'case':'caz')).replace(/[^a-zA-Z0-9]/g,'_')+'_'+_secFileName(r.section)+'_'+iaamCaseYear(r)+'.docx';   // 0.22 anul cazului
  const doc=new Document({
    styles:{default:{document:{run:{font:CN,size:SZ}}}},
    sections:[{properties:{page:{size:{width:12240,height:15840},margin:{top:1440,right:1440,bottom:1440,left:1440}}},children}]
  });
  await saveDocx(doc,fn);
}

// ═══ FISA DE CAZ IAAM, EDITIA EU (v0.15, decizia userului b1) ═══
// Pe campurile cazului de IAAM din protocolul ECDC PPS 6.1 si din Reg. (UE) 2026/2097 (anexa II, 4.2): codul localizarii,
// ziua debutului fata de internare (internarea = ziua 1), prezenta la internare, asocierea cu spitalizarea curenta sau cu
// una anterioara, dispozitivul relevant, sursa bacteriemiei, germenii cu markerii de rezistenta ECDC. Fara identificatori:
// codul pacientului = initialele, ca peste tot in aplicatie. Totul vine din fisa IAAM existenta; nimic nou de completat.
// Ce fisa nu are (data dispozitivului, varsta in zile la nou-nascut) se scrie „neinregistrat”, nu se ghiceste.
// v0.17 - fereastra de timp a dispozitivului, din datele de montare / scoatere ale factorului de risc (risk_factor_details,
// pasul 4 al fisei). Reg. (UE) 2026/2097, anexa II, 4.2, verbatim:
//   IAP: „Pneumonia este definită ca fiind asociată intubării (IAP) în cazul în care un dispozitiv respirator invaziv a fost
//   prezent (chiar și intermitent) în cele 48 de ore care precedă debutul infecției.”
//   UTI: „O infecție la nivelul tractului urinar este definită ca fiind asociată unui cateter dacă un cateter urinar permanent a
//   fost prezent (chiar și intermitent) în cele 7 zile care precedă debutul infecției.”
//   CRI3-CVC: „BSI apărută în 48 de ore înainte sau după îndepărtarea cateterului”.
// Zilele sunt calendaristice (fisa nu tine ora): 48 h = scos cel mult cu 2 zile inainte de debut. Fara date ramane textul vechi
// („momentul fata de debut nu e inregistrat”) — nu se deduce nimic.
function _fisaEcdcDeviceRelevant(r){
  var code=iaamCatCode(r),pool=[].concat(r.invasive_devices||[],r.risk_factors||[]).map(function(x){return String(x||'').toLowerCase()});
  var has=function(re){return pool.some(function(x){return re.test(x)})};
  var d=function(dev,re,days){return {dev:dev,re:re,days:days,ok:has(re)}};
  if(/^UTI-/.test(code))return d('UC',/sonda urin|cateter urin|\bsuv\b|urinary|bladder/,7);
  if(/^(PN[1-5]|IAP|NEO-PNEU)$/.test(code))return d('INT',/\biot\b|intubat|ventila|tracheo|traheo/,2);
  if(/^(BSI|S-|CRI|BSI-CRI|NEO-LCBI|NEO-CNSB)/.test(code))return d('CVC/PVC',/\bcvc\b|\bcvp\b|\bpvc\b|cateter venos|venous catheter|central line|catheter/,2);   // 0.19 + NEO-CNSB (e BSI)
  return null;
}
// {state:'in'|'out'|'after'|'nodates', start, stop} pentru primul factor de risc al dispozitivului care are date
function _fisaEcdcDeviceWindow(r,re,days,onset){
  var det=r.risk_factor_details||{},hit=null;
  Object.keys(det).forEach(function(k){if(!hit&&re.test(String(k).toLowerCase())&&det[k]&&(det[k].date_start||det[k].date_stop))hit=det[k]});
  if(!hit||!onset)return {state:'nodates'};
  var st=parseDate(hit.date_start),sp=parseDate(hit.date_stop);
  if(st&&Math.round((st-onset)/864e5)>0)return {state:'after',start:hit.date_start,stop:hit.date_stop};
  if(sp&&Math.round((onset-sp)/864e5)>days)return {state:'out',start:hit.date_start,stop:hit.date_stop};
  return {state:'in',start:hit.date_start,stop:hit.date_stop};
}
function _fisaEcdcBsiSource(code){
  if(/^S-(PUL|UTI|DIG|SSI|SST|OTH)$/.test(code))return code;
  if(code==='CRI3-CVC'||code==='BSI-CRI')return 'C-CVC';
  if(code==='CRI3-CVP')return 'C-PVC';
  if(code==='BSI')return 'UO';
  return null;
}
// Markerii de rezistenta ai protocolului ECDC PPS: S. aureus — oxacilina (MRSA); enterococi — glicopeptide; Enterobacterales —
// cefalosporine G3 si carbapeneme; P. aeruginosa si Acinetobacter — carbapeneme. Se citesc din antibiograma germenului, cu
// aceleasi grupuri de agenti ca indicatorii EARS-Net din raportul microbiologic (raport_micro.js, MIC_EARS_*).
function _fisaEcdcAmr(g,isEN){
  if(typeof micEarsSp!=='function'||typeof _micEarsRes!=='function')return '';
  var rec={organism:g.name||'',organism_code:g.code||'',susceptibility:g.susceptibility||[]};
  var sp=micEarsSp(rec),n=_micNorm(g.name||'');
  var ent=/escherichia|klebsiella|enterobacter|proteus|serratia|citrobacter|morganella|providencia|salmonella|shigella|hafnia/.test(n);
  var lbl=function(grp,et){var x=_micEarsRes(rec,grp);return et+': '+(x||(isEN?'not tested':'netestat'))};
  if(sp==='SAU')return lbl('METI',isEN?'meticillin (MRSA)':'meticilina (MRSA)');
  if(sp==='EFA'||sp==='EFM'||/enterococ/.test(n))return lbl('GLY',isEN?'glycopeptides':'glicopeptide');
  if(sp==='PAE'||sp==='ACI')return lbl('CARB_NF',isEN?'carbapenems':'carbapeneme');
  if(sp==='ECO'||sp==='KPN'||ent)return lbl('C3G',isEN?'3rd-gen. cephalosporins':'cefalosporine G3')+'; '+lbl('CARB',isEN?'carbapenems':'carbapeneme');
  return '';
}
async function genFisaIAAM_ECDC(r){
  var isEN=CFG.lang==='en';
  var nr=isEN?'not recorded':'neinregistrat';
  var D=function(s){return s?fmtDate(s):nr};
  var code=iaamCatCode(r);
  var adm=parseDate(r.date_admission),onsetS=r.date_symptom_onset||r.date_confirmed||'';
  var onset=parseDate(onsetS);
  var zi=(adm&&onset)?Math.round((onset-adm)/864e5)+1:null;
  var ageStr=(r.age||r.age===0)?(String(r.age)+(isEN?' years':' ani')+((r.age===0&&r.age_months!=null)?' ('+r.age_months+(isEN?' months)':' luni)'):'')):nr;
  var origMap={internare_curenta:isEN?'current stay, this hospital':'spitalizarea curenta, acest spital',
    acelasi_spital:isEN?'previous stay, this hospital':'spitalizare anterioara, acest spital',
    alt_spital:isEN?'other acute care hospital':'alt spital de acuti',ltcf:isEN?'long-term care facility':'unitate de ingrijire pe termen lung',
    comunitara:isEN?'community (not healthcare-associated)':'comunitara (nu e IAAM)',nespecificat:isEN?'unknown':'necunoscuta'};
  var orig=origMap[r.origin]||(r.origin?String(r.origin):nr);
  var assoc=r.origin==='internare_curenta'?(isEN?'Yes — current stay':'Da — spitalizarea curenta')
    :(r.origin==='acelasi_spital'||r.origin==='alt_spital')?(isEN?'No — previous stay (see origin)':'Nu — spitalizare anterioara (vezi originea)')
    :r.origin==='comunitara'?(isEN?'No':'Nu'):nr;
  var dev=_fisaEcdcDeviceRelevant(r);
  var devStr=dev?((dev.ok?(isEN?'Yes':'Da'):(isEN?'No / not recorded':'Nu / neinregistrat'))+' ('+dev.dev+')'+(dev.ok?(isEN?' — recorded in the case form; time before onset not recorded':' — bifat in fisa; momentul fata de debut nu e inregistrat'):'')):(isEN?'not applicable for this site':'nu se aplica localizarii');
  // v0.17 - cu datele de montare / scoatere, fereastra regulamentului (7 zile la UTI, 48 de ore la pneumonie si BSI)
  var devW=(dev&&dev.ok)?_fisaEcdcDeviceWindow(r,dev.re,dev.days,onset):null;
  if(devW&&devW.state!=='nodates'){
    var span=dev.days===7?(isEN?'7 days':'7 zile'):(isEN?'48 hours':'48 de ore');
    var rng=' ('+(devW.start?(isEN?'placed ':'montat ')+fmtDate(devW.start):'')+(devW.start&&devW.stop?', ':'')+(devW.stop?(isEN?'removed ':'scos ')+fmtDate(devW.stop):'')+')';
    devStr=devW.state==='in'?(isEN?'Yes':'Da')+' ('+dev.dev+') — '+(isEN?'present within the '+span+' before onset':'prezent in cele '+span+' dinaintea debutului')+rng
      :devW.state==='out'?(isEN?'No':'Nu')+' ('+dev.dev+') — '+(isEN?'removed more than '+span+' before onset':'scos cu mai mult de '+span+' inainte de debut')+rng
      :(isEN?'No':'Nu')+' ('+dev.dev+') — '+(isEN?'placed after onset':'montat dupa debut')+rng;
  }
  // 0.21 (R3, decizia 7) - data aplicarii din fisa (iaamDeviceDate) apare la rubrica dispozitivului doar ca informatie, cand
  // fereastra nu se poate evalua din factorii de risc: nu spune care dispozitiv e, deci nu schimba Da/Nu si nu intra in fereastra.
  var _dd=iaamDeviceDate(r);
  if(dev&&dev.ok&&(!devW||devW.state==='nodates')&&_dd)devStr+=(isEN?'; insertion / surgery date recorded in the case: '+fmtDate(_dd)+' (not linked to a specific device, time window not evaluated)'
    :'; data aplicarii dispozitivului / interventiei din fisa: '+fmtDate(_dd)+' (nelegata de un anumit dispozitiv, fereastra nu se evalueaza)');
  var bsi=_fisaEcdcBsiSource(code);
  var W2=[3400,5626];
  var tbl=function(rows){return new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W2,rows:rows.map(function(x,i){return wTblRow([{text:x[0],bold:true},x[1]==null||x[1]===''?'—':String(x[1])],W2,i%2===1)})})};
  var children=[];
  var title=isEN?'Healthcare-associated infection — case report':'Infectie asociata asistentei medicale — fisa de caz';
  children.push(wH1(title));
  children.push(wP((isEN?'Case definitions: Commission Implementing Regulation (EU) 2026/2097, Annex II, 4.2; codes as in the ECDC point prevalence survey protocol (version 6.1).'
    :'Definitii de caz: Regulamentul de punere in aplicare (UE) 2026/2097, anexa II, 4.2; coduri ca in protocolul ECDC al studiului de prevalenta de moment (versiunea 6.1).'),{size:16,italics:true}));
  children.push(wSp(80));
  children.push(wH2(isEN?'1. Hospital and patient':'1. Spitalul si pacientul'));
  children.push(tbl([
    [isEN?'Hospital':'Spitalul',CFG.hospital_name||''],
    [isEN?'Ward (reporting)':'Sectia raportoare',rSec(r.section)],
    [isEN?'Ward where acquired':'Sectia de dobandire',r.section_attribution?rSec(r.section_attribution):(isEN?'same as reporting':'aceeasi cu raportoarea')],
    ...(dpUseFo()?[[isEN?'Medical record no.':'Nr. foaie de observatie',r.fo_number||'']]:[]),   // 0.26 (3)
    [isEN?'Patient code (initials)':'Codul pacientului (initiale)',r.patient_initials||''],
    [isEN?'Age':'Varsta',ageStr],
    [isEN?'Sex':'Sex',r.sex||nr]
  ]));
  children.push(wSp(80));
  children.push(wH2(isEN?'2. Hospital stay':'2. Spitalizarea'));
  children.push(tbl([
    [isEN?'Date of admission (day 1)':'Data internarii (ziua 1)',D(r.date_admission)],
    [isEN?'Date of discharge':'Data externarii',r.date_discharge?fmtDate(r.date_discharge):(isEN?'still in hospital / not recorded':'internat / neinregistrat')],
    [isEN?'Admission diagnosis':'Diagnostic la internare',(r.diag_admission||'')+(r.diag_admission_code?' ('+r.diag_admission_code+')':'')]
  ]));
  children.push(wSp(80));
  children.push(wH2(isEN?'3. Infection':'3. Infectia'));
  children.push(tbl([
    [isEN?'Case definition code':'Codul definitiei de caz',code?iaamCatLabel(code):nr],
    [isEN?'Infection or colonisation':'Infectie sau colonizare',r.active_type==='colonizare'?(isEN?'colonisation':'colonizare'):(r.active_type==='infectie'?(isEN?'infection':'infectie'):nr)],
    [isEN?'Date of onset':'Data debutului',r.date_symptom_onset?fmtDate(r.date_symptom_onset):(r.date_confirmed?fmtDate(r.date_confirmed)+(isEN?' (laboratory confirmation; symptom onset not recorded)':' (confirmare de laborator; debutul nu e inregistrat)'):nr)],
    [isEN?'Day of onset (admission = day 1)':'Ziua debutului (internarea = ziua 1)',zi===null?nr:(zi<1?(isEN?'before admission':'inainte de internare'):String(zi))],
    [isEN?'Present at admission':'Prezenta la internare',zi===null?nr:(zi<=2?(isEN?'Yes (onset on day 1 or 2)':'Da (debut in ziua 1 sau 2)'):(isEN?'No':'Nu'))],
    [isEN?'Origin':'Originea',orig],
    [isEN?'Associated with the current stay':'Asociata spitalizarii curente',assoc],
    [isEN?'Relevant invasive device before onset':'Dispozitiv invaziv relevant inainte de debut',devStr],
    [isEN?'Source of bloodstream infection':'Sursa bacteriemiei',bsi||(isEN?'not applicable':'nu se aplica')],
    [isEN?'Date of laboratory confirmation':'Data confirmarii de laborator',r.date_confirmed?fmtDate(r.date_confirmed):nr],
    [isEN?'Date reported to the IPC team':'Data raportarii catre echipa IPC',r.date_reported?fmtDate(r.date_reported):nr]
  ]));
  children.push(wSp(80));
  children.push(wH2(isEN?'4. Microorganisms and resistance markers':'4. Germeni si markerii de rezistenta'));
  var gl=(r.germeni||[]).filter(function(g){return g&&(g.name||g.code)});
  if(!gl.length)children.push(wP(isEN?'No microorganism recorded.':'Niciun germen inregistrat.',{italics:true}));
  else{
    var W3=[2700,1100,1500,3726];   // 0.21 + coloana probei (probe_type, decizia 7)
    var rows=[wTblHead(isEN?['Microorganism','Code','Specimen','ECDC resistance markers (S / I / R)']:['Germen','Cod','Proba','Markeri de rezistenta ECDC (S / I / R)'],W3)];
    gl.forEach(function(g,i){
      var mk=_fisaEcdcAmr(g,isEN);
      if(g.mdr&&g.mdr!=='Nu')mk=(mk?mk+'; ':'')+(isEN?'laboratory label: ':'eticheta laboratorului: ')+g.mdr;
      rows.push(wTblRow([g.name||'',g.code||'',g.probe_type||'—',mk||(isEN?'no marker for this organism':'fara marker pentru acest germen')],W3,i%2===1));
    });
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W3,rows:rows}));
  }
  children.push(wSp(80));
  children.push(wH2(isEN?'5. Antimicrobial treatment':'5. Tratamentul antimicrobian'));
  var al=(r.antibiotics||[]).filter(function(a){return a&&(a.name||a.atc)});
  if(!al.length)children.push(wP(r.no_antibiotic?(isEN?'No antimicrobial treatment.':'Fara tratament antimicrobian.'):(isEN?'Not recorded.':'Neinregistrat.'),{italics:true}));
  else{
    var W4=[3400,1400,1400,1413,1413];
    var rws=[wTblHead(isEN?['Antimicrobial','ATC','Route','Start','Stop']:['Antimicrobian','ATC','Cale','Start','Stop'],W4)];
    al.forEach(function(a,i){
      var ro=ATB_ROUTES.find(function(x){return x.v===a.route});
      rws.push(wTblRow([(typeof atbLabel==='function'?atbLabel(a.atc,a.name):a.name)||'',atcCanon(a.atc,a.name)||'',ro?ro.n:(a.route||''),a.date_start?fmtDate(a.date_start):'',a.date_stop?fmtDate(a.date_stop):''],W4,i%2===1));
    });
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W4,rows:rws}));
  }
  children.push(wSp(80));
  children.push(wH2(isEN?'6. Measures and outcome':'6. Masuri si evolutie'));
  var st=String(r.status_externare||'');
  var stMap={Vindecat:isEN?'cured':'vindecat',Ameliorat:isEN?'improved':'ameliorat',Transferat:isEN?'transferred':'transferat',Decedat:isEN?'died':'decedat'};
  var cdMap={'IAAM':isEN?'caused by the HAI':'cauzat de IAAM','Posibil IAAM':isEN?'possibly caused by the HAI':'posibil cauzat de IAAM','Fara legatura':isEN?'not related to the HAI':'fara legatura cu IAAM','Necunoscut':isEN?'unknown':'necunoscut'};
  children.push(tbl([
    [isEN?'Patient isolated':'Pacient izolat',r.isolation===true?(isEN?'yes':'da'):(r.isolation===false?(isEN?'no':'nu'):nr)],
    [isEN?'Action taken for contacts':'Atitudine fata de contacti',r.no_contacts?(isEN?'no contacts':'fara contacti'):(r.attitude||nr)],   // 0.21 (decizia 7)
    [isEN?'Status at discharge':'Statusul la externare',stMap[st]||st||nr],
    [isEN?'Death':'Deces',st==='Decedat'?((r.date_deces?fmtDate(r.date_deces)+' — ':'')+(cdMap[r.cauza_deces]||r.cauza_deces||nr)):(st?(isEN?'no':'nu'):nr)],
    [isEN?'Classification':'Clasificare',r.classification==='infirmat'?(isEN?'ruled out (not a HAI)':'infirmat (nu e IAAM)'):(r.classification==='colonizare'?(isEN?'colonisation':'colonizare'):(r.classification==='infectie'?(isEN?'confirmed infection':'infectie confirmata'):nr))]
  ]));
  children.push(wSp(120));
  children.push(wP((isEN?'Validated by the IPC team: ':'Validat de echipa IPC: ')+(r.validated_by||'..........................')+(r.validated_date?' — '+fmtDate(r.validated_date):''),{bold:true}));
  children.push(wSp(60));
  children.push(wP(isEN?'No direct patient identifiers are recorded: the patient code is the initials, as in the rest of the application.'
    :'Nu se inregistreaza identificatori directi ai pacientului: codul pacientului sunt initialele, ca in restul aplicatiei.',{size:16,italics:true}));
  var fn=(isEN?'HAI_Case_Report_':'Fisa_Caz_IAAM_')+String(r.patient_initials||(isEN?'case':'caz')).replace(/[^a-zA-Z0-9]/g,'_')+'_'+_secFileName(r.section)+'_'+iaamCaseYear(r)+'.docx';   // 0.22 aceeasi regula ca Figura 2 si Ancheta
  await saveDocx(makeDoc(children,title,fn.replace(/\.docx$/,'')),fn);
}

// ── Check incomplete IAAM cases before report ──
async function checkIncompleteIaam(){
  const ia=(await ga('iaam')).filter(r=>r.year===A.year);
  ia.forEach(r=>{if(r.completion===undefined)r.completion=calcIaamCompletion(r).total});
  const incomplete=ia.filter(r=>r.completion<100);
  if(incomplete.length===0)return true;
  return new Promise(resolve=>{
    const isEN=CFG.lang==='en';
    openM(isEN?'Incomplete Cases':'Cazuri Incomplete',
      '<div class="ib wrn rapd-bordwarn-mb12"><span><strong>'+incomplete.length+' '+(isEN?enPl(incomplete.length,'HAI case is incomplete','HAI cases are incomplete'):'caz(uri) IAAM sunt incomplete')+'</strong><br>'+
      '<span class="rapd-fs12-ctxtL">'+(isEN?'Reports may contain missing data. You can continue or go to HAI to complete them.':'Rapoartele pot contine date lipsa. Poti continua sau mergi la IAAM sa le completezi.')+'</span></span></div>'+
      '<div class="rapd-xh200-overauto-mb8">'+
      incomplete.map(r=>'<div class="rapd-fs12-p4_8-bgbg-r4-mb4">'+
        '<strong>'+(MO[r.month-1]||'?')+'</strong> — '+esc(rSec(r.section))+' — '+esc(r.patient_initials||r.patient||'?')+' — <span class="compl-badge compl-30">'+esc(r.completion)+'%</span></div>').join('')+
      '</div>',
      '<button class="btn bo" onclick="closeM();document.getElementById(\'iaam-alert-resolve\')&&document.getElementById(\'iaam-alert-resolve\').click()">'+(isEN?'Go to HAI':'Mergi la IAAM')+'</button>'+
      '<button class="btn bp" onclick="closeM();document.getElementById(\'iaam-alert-continue\')&&document.getElementById(\'iaam-alert-continue\').click()">'+(isEN?'Continue anyway':'Continua oricum')+'</button>');
    // Hidden buttons for resolve
    const mc=document.getElementById('mdc');
    if(mc){
      let extra=document.createElement('div');extra.style.display='none';
      extra.innerHTML='<button id="iaam-alert-resolve"></button><button id="iaam-alert-continue"></button>';
      mc.appendChild(extra);
      // A1-06: promisiunea trebuie rezolvata pe ORICE iesire din dialog. Inainte, inchiderea
      // cu X sau click in afara lasa generarea blocata la infinit — utilizatorul apasa
      // „Genereaza", inchide avertismentul si nu se intampla nimic, fara niciun mesaj.
      let _iaamAlertDone=false;
      const _fin=v=>{if(_iaamAlertDone)return;_iaamAlertDone=true;if(_obs)_obs.disconnect();resolve(v)};
      const _ov=document.getElementById('mov');
      let _obs=null;
      if(_ov&&window.MutationObserver){
        _obs=new MutationObserver(()=>{if(!_ov.classList.contains('sh'))_fin(false)});
        _obs.observe(_ov,{attributes:true,attributeFilter:['class']});
      }
      document.getElementById('iaam-alert-resolve').onclick=()=>{_fin(false);nav('iaam')};
      document.getElementById('iaam-alert-continue').onclick=()=>{_fin(true)};
    }
  });
}

// ── Raport Anual ──
// v12.78 — Raport Anual completely reworked: grafice Chart.js embedded, benchmarks inline,
// executive summary, cross-module correlations, data-driven recommendations, glosar abrevieri.
// v14.15 (CPIAAM, portat la 0.37) - testele rapide de proteine pe tipuri de probe (Raportul Anual §2.2 si Analiza Autocontrol §3.2).
// Numaratoarea vine din atpStats / atpVerdict (atp.js): „atentie” e neconform si se spune separat sub tabel.
function _wProtSurfTable(prot,W,isEN){
  // v14.18 - testele de proteine se grupeaza pe TIPUL PROBEI (lista microbiologica), cu cadere pe suprafata ATP la testele vechi
  var by={};prot.list.forEach(function(r){var sn=(typeof atpSampleName==='function')?atpSampleName(r):(r.surface_type||'—');if(!by[sn])by[sn]={t:0,nc:0};by[sn].t++;if(atpVerdict(r)==='neconform')by[sn].nc++});
  return new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:[wTblHead((isEN?['Sample type','Total','Compliant','Non-compl.','Compliance']:['Tip proba','Total','Conforme','Neconf.','Conformitate']),W),
    ...Object.entries(by).sort(function(a,b){return b[1].t-a[1].t}).map(function(e,i){var t=e[0],d=e[1];return wTblRow([t,String(d.t),String(d.t-d.nc),String(d.nc),fp(d.t-d.nc,d.t)],W,i%2===1,d.nc>0)}),
    wTblRow([{text:'TOTAL',bold:true},{text:String(prot.n),bold:true},{text:String(prot.conf),bold:true},{text:String(prot.nc),bold:true},{text:fp(prot.conf,prot.n),bold:true}],W)]});
}
// Nota de sub tabel: „din care atentie” (doar cand exista) si, cu full, retestul. Fara nimic de spus → null (nu se scrie).
function _wProtNote(prot,full,isEN){
  var p=[];
  // 0.37 (E) - dupa setarea spitalului (atpCautionNc): neconforme (implicit, 14.19) sau conforme cu avertisment
  if(prot.caution)p.push((typeof atpCautionNc!=='function'||atpCautionNc())?(isEN?'of which trace (borderline) '+prot.caution+' (counted as non-compliant; the surface is re-cleaned and retested)':'din care atentie '+prot.caution+' (numarate la neconforme; suprafata se recurata si se retesteaza)'):(isEN?'of which trace (borderline) '+prot.caution+' (counted as compliant with a warning; the surface is re-cleaned and retested)':'din care atentie '+prot.caution+' (numarate la conforme, cu avertisment; suprafata se recurata si se retesteaza)'));
  // 0.37 (D) - editia EU: citirile kitului (treapta producatorului), numarate, doar cand exista
  var kr={};prot.list.forEach(function(r){var k=String(r.kit_reading||'').trim();if(k)kr[k]=(kr[k]||0)+1});
  var kk=Object.keys(kr).sort();if(kk.length)p.push((isEN?'kit readings: ':'citirile kitului: ')+kk.map(function(k){return k+' '+kr[k]}).join(', '));
  if(full&&prot.rep.n)p.push(isEN?'retested after re-cleaning: '+prot.rep.n+', compliant at retest '+prot.rep.conf+' ('+fp(prot.rep.conf,prot.rep.n)+')':'retestate dupa recuratare: '+prot.rep.n+', conforme la retest '+prot.rep.conf+' ('+fp(prot.rep.conf,prot.rep.n)+')');
  return p.length?(isEN?'Protein residue tests: ':'Teste rapide de proteine: ')+p.join('; ')+'.':null;
}
function _protTeste(n,isEN){return isEN?(n===1?'1 test':n+' tests'):roNum(n,'teste','test')}
function _wProtPush(children,txt,opt){if(txt)children.push(wP(txt,opt))}
function _wProtRow(label,prot,W,shade){return wTblRow([label,String(prot.n),String(prot.conf),String(prot.nc),prot.n>0?fp(prot.conf,prot.n):'—'],W,shade,prot.nc>0)}
// Fraza scurta din concluzii: „Teste rapide de proteine: N teste, conformitate X (din care atentie K).”
function _protConcl(prot,isEN){return (isEN?'Protein residue tests: ':'Teste rapide de proteine: ')+_protTeste(prot.n,isEN)+(isEN?', compliance ':', conformitate ')+fp(prot.conf,prot.n)+(prot.caution?(isEN?' (of which trace (borderline) ':' (din care atentie ')+prot.caution+')':'')+'.'}
async function genRaportAnualWord(){var isEN=CFG.lang==='en';
  if(!await checkIncompleteIaam())return;
  showGen(isEN?'1/9 Collecting data...':'1/9 Colectez datele...');const y=A.year,data=await collectAllData(y);const{ia,au,de,bi,audits,trainings,atb,objectives}=data;
  // v12.78: include ATP + UV in rich analysis
  data.atp=(await ga('atp')).filter(function(r){return r.year===y});
  data.uv=(await ga('uvcheck')).filter(function(r){return r.year===y});
  const AN=runAllAnalysis(data);const conf=au.filter(p=>p.result==='conform').length;
  const totD=de.reduce((s,r)=>s+CFG.waste_codes.reduce((a,w)=>a+(+r[w.id]||0),0),0);
  const consBio=bi.filter(b=>b.type==='iesire').reduce((s,b)=>s+(+b.value_lei||0),0);
  // Hospital activity data
  const ha=await getHospitalActivity(y);
  const totalOmZile=await getOmZileForPeriod(y,1,12);
  const totalExt=await getExternatiForPeriod(y,1,12);
  const iaamRate=totalOmZile>0?(iaamRateCases(ia).length/totalOmZile*1000):null; /* v0.7 - fara infirmate, ca in Statistici */
  // 0.43 (T3) - sectiunile noi (ocuparea, IAAM pe luni / sectii cu germenii / origine / focare, autocontrolul pe sectii cu marcaj si NC recurente,
  // deseurile pe luni, produsele biocide, planul de masuri, concluziile numerotate) din aceleasi functii ca raportul trimestrial, pe an (_rpData)
  const RY=await _rpData(y,1,12);

  const children=[...wCover(isEN?'Activity Report':'Raport de Activitate',CFG.cpiaam_name+' — '+y)];

  // 0. Miscarea Bolnavilor
  children.push(wH1((isEN?'Hospital Activity ':'Miscarea Bolnavilor ')+y));children.push(wSp(40));
  if(totalOmZile>0||totalExt>0){
    var totalPaturi=0,cntP=0;ha.months.forEach(function(m){if(m.paturi_medii){totalPaturi+=+m.paturi_medii;cntP++}});
    var avgPaturi=cntP>0?Math.round(totalPaturi/cntP*10)/10:getTotalWeightedBeds(y);
    // 0.43 (T3b) - patru coloane (pana la T3 sapte, trei cu antet gol), numerele cu separatoarele limbii (fn / fnd), ca in restul documentului
    const WMB=[3000,2000,2000,2026];
    const _pm=function(v){return fnd(+v,(+v)%1?1:0)};
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WMB,rows:[
      wTblHead(isEN?['Month','Patient-days','Discharges','Average beds']:['Luna','Om-zile','Externati','Paturi medii'],WMB),
      ...MO.map(function(m,mi){var mo=ha.months[mi]||{};return wTblRow([m,mo.omzile?fn(+mo.omzile):'—',mo.externati?fn(+mo.externati):'—',mo.paturi_medii?_pm(mo.paturi_medii):'—'],WMB,mi%2===1)}),
      wTblRow([{text:'TOTAL',bold:true},{text:fn(totalOmZile),bold:true},{text:fn(totalExt),bold:true},{text:_pm(avgPaturi),bold:true}],WMB)
    ]}));
  } else {
    children.push(wP(isEN?'Monthly statistics have not been entered. Open the Hospital Statistics module to complete them.':'Date statistice lunare neintroduse. Accesati modulul Statistici Spital pentru completare.',{size:20,color:palDoc('warn-ink'),italics:true}));
  }
  var _occT=await _rpOccupancy(RY,children,isEN?'Bed occupancy by ward':'Gradul de ocupare pe sectie');
  if(_occT)children.push(_rpConcl(isEN,_occT));
  children.push(wSp(60));

  // 1. IAAM
  children.push(wPB());children.push(wH1(isEN?'1. Healthcare-Associated Infections':'1. Infectii Asociate Asistentei Medicale'));children.push(wSp(40));addNarrative(children,AN.iaam);children.push(wSp(60));
  if(ia.length>0){const WK=[1800,1800,1800,1800,1826];
    const rateStr=iaamRate!==null?fnd(iaamRate,2)+'‰':'—';
    // 0.43 (T3b) - pe iaamRateCases, ca textul si tabelele noi (pana la T3 numara si cazurile infirmate: 39 fata de 38 pe demo); cele infirmate se spun
    const _iaC=RY.iaC,_msC=iaamMdrStats(_iaC),_nInf=ia.length-iaamRateCases(ia).length;
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WK,rows:[wTblHead((isEN?['Total HAI','Can be MDR','MDR','% MDR','Rate/1000 patient-days']:['Total IAAM','Pot fi MDR','MDR','% MDR','Rata/1000 zile-pac.']),WK),wTblRow([String(_iaC.length),String(_msC.elig),String(_msC.mdr),fp(_msC.mdr,_msC.elig),rateStr],WK)]}));
    children.push(wP(iaamMdrNote(_msC,isEN),{size:18,italics:true}));   // 1.2
    if(_nInf>0)children.push(wP(isEN?_nInf+enPl(_nInf,' ruled-out case recorded in the year is not counted.',' ruled-out cases recorded in the year are not counted.'):(_nInf===1?'1 caz infirmat inregistrat in an nu se numara.':roNum(_nInf,'cazuri infirmate')+' inregistrate in an nu se numara.'),{size:18,italics:true,color:WC.gray}));
    _rpIaamBySec(RY,children,isEN?'1.1. Distribution by ward, with organisms':'1.1. Distributia pe sectii, cu germenii');
    _rpIaamSpectrum(RY,children,isEN?'1.2. Aetiological spectrum':'1.2. Spectru etiologic');
    _rpIaamMonths(RY,children,isEN?'1.3. Distribution by month':'1.3. Distributia pe luni');
    _rpIaamOrigin(RY,children,isEN?'1.4. Origin of infection':'1.4. Originea infectiei');}
  // 0.43 (T0, T-8; T3) - subcapitolele se numara: cu cazuri 1.1–1.4, apoi focarele si recomandarile
  var _s1=ia.length>0?4:0;
  _rpOutbreaks(RY,children,'1.'+(++_s1)+(isEN?'. Outbreaks':'. Focare'));
  addRecs(children,AN.iaam,'1.'+(++_s1)+'.'+(isEN?' HAI recommendations':' Recomandari IAAM'));

  // 2. Autocontrol (v12.66: Microbiologic + ATP + UV in Raportul Anual)
  children.push(wPB());children.push(wH1(isEN?'2. Quality Control (microbiological, ATP, protein residue, UV)':'2. Autocontrol (microbiologic, ATP, proteine, UV)'));children.push(wSp(40));
  // Fetch ATP + UV pentru anul curent
  var _rpAtpAll=(await ga('atp')).filter(function(r){return r.year===y});   // v14.15 (CPIAAM, 0.37) ATP + proteine, separate mai jos
  var _rpAtp=_rpAtpAll.filter(function(r){return atpTestType(r)==='atp'});
  var _rpUv=(await ga('uvcheck')).filter(function(r){return r.year===y});
  var _rpAtpC=_rpAtp.filter(function(r){return atpVerdict(r)==='conform'}).length;
  var _rpProt=atpStats(_rpAtpAll,'protein');   // v14.15 testele rapide de proteine, separat
  var _rpUvP=_rpUv.filter(function(r){return r.result==='pass'}).length;
  // 2.0 Sumar general cu toate 3 metodele
  var WAS=[3800,1100,1100,1100,1326];
  children.push(new Table({width:{size:8426,type:WidthType.DXA},columnWidths:WAS,rows:[
    wTblHead((isEN?['QC method','Total','Compliant','Non-compl.','Compliance']:['Metoda autocontrol','Total','Conforme','Neconf.','Conformitate']),WAS),
    wTblRow([isEN?'Microbiological':'Microbiologic',String(au.length),String(conf),String(au.length-conf),au.length>0?fp(conf,au.length):'—'],WAS,false,au.length-conf>0),
    wTblRow([isEN?'ATP (bioluminescence)':'ATP (bioluminescenta)',String(_rpAtp.length),String(_rpAtpC),String(_rpAtp.length-_rpAtpC),_rpAtp.length>0?fp(_rpAtpC,_rpAtp.length):'—'],WAS,true,_rpAtp.length-_rpAtpC>0),
    _wProtRow(isEN?'Protein residue tests':'Teste rapide de proteine',_rpProt,WAS,false),
    wTblRow([isEN?'UV Check (fluorescent marker)':'UV Check (marker fluorescent)',String(_rpUv.length),String(_rpUvP),String(_rpUv.length-_rpUvP),_rpUv.length>0?fp(_rpUvP,_rpUv.length):'—'],WAS,false,_rpUv.length-_rpUvP>0)
    // 0.38 (P8) / 0.39 R (CPIAAM 14.26) - fara rand TOTAL in ambele editii: metodele masoara lucruri diferite (UFC, RLU, treapta kitului,
    // marker UV) si nu se aduna intr-o conformitate; totalul repeta cifra probelor microbiologice si ascundea ATP-ul si UV-ul
  ]}));
  _wProtPush(children,_wProtNote(_rpProt,false,isEN),{size:18,italics:true});
  children.push(wSp(60));
  // 2.1 Microbiologic detaliat
  children.push(wH2(isEN?'2.1. Microbiological Quality Control':'2.1. Autocontrol Microbiologic'));children.push(wSp(40));
  addNarrative(children,AN.auto);children.push(wSp(40));
  const WA=[3500,1400,1400,1400,1326];   // latimile tabelelor ATP / UV de mai jos (pana la T3 pe randul tabelului pe tipuri)
  var _sa=1,_Za={t:[],s:[],r:[]};
  if(au.length>0){
    _rpAutoTypes(RY,children,null,_Za);
    _rpAutoSecs(RY,children,'2.'+(++_sa)+(isEN?'. Microbiological — by ward':'. Microbiologic — pe sectii'),_Za);
    _rpAutoRecur(RY,children,'2.'+(++_sa)+(isEN?'. Recurrent non-compliances':'. Neconformitati recurente'),_Za);
    _rpAutoZones(RY,children,'2.'+(++_sa)+(isEN?'. Priority areas for intervention':'. Zone prioritare de interventie'),_Za);
  }
  // 2.2 ATP
  children.push(wSp(60));children.push(wH2('2.'+(++_sa)+(isEN?'. ATP Quality Control and Protein Residue Tests':'. Autocontrol ATP si teste de proteine')));children.push(wSp(40));
  if(_rpAtp.length===0){
    children.push(wP(isEN?'No ATP measurements were performed in '+y+'. Recommendation: introduce them in critical areas (operating theatre, ICU, food service) for rapid validation of cleaning effectiveness.':'Nu au fost efectuate masuratori ATP in '+y+'. Recomandare: introducerea in zonele critice (Bloc Operator, ATI, Alimentar) pentru validare rapida a eficientei curatarii.',{size:20,italics:true}));
  } else {
    var _rpBySurf={};_rpAtp.forEach(function(r){var sn2=(typeof getAtpSurfaceName==='function')?getAtpSurfaceName(r.surface_type):(r.surface_type||'—');if(!_rpBySurf[sn2])_rpBySurf[sn2]={t:0,nc:0};_rpBySurf[sn2].t++;if(atpVerdict(r)==='neconform')_rpBySurf[sn2].nc++});
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WA,rows:[wTblHead((isEN?['Surface type','Total','Compliant','Non-compl.','Compliance']:['Tip suprafata','Total','Conforme','Neconf.','Conformitate']),WA),
      ...Object.entries(_rpBySurf).sort(function(a,b){return b[1].t-a[1].t}).map(function(e,i){var t=e[0],d=e[1];return wTblRow([t,String(d.t),String(d.t-d.nc),String(d.nc),fp(d.t-d.nc,d.t)],WA,i%2===1,d.nc>0)}),
      wTblRow([{text:'TOTAL',bold:true},{text:String(_rpAtp.length),bold:true},{text:String(_rpAtpC),bold:true},{text:String(_rpAtp.length-_rpAtpC),bold:true},{text:fp(_rpAtpC,_rpAtp.length),bold:true}],WA)
    ]}));
  }
  // v14.15 - testele rapide de proteine, dupa ATP, cu tabelul lor
  children.push(wSp(40));
  if(_rpProt.n){children.push(wP(isEN?'Protein residue tests (colorimetric) — by sample type:':'Teste rapide de proteine (colorimetric) — pe tipuri de probe:',{bold:true,size:20}));children.push(_wProtSurfTable(_rpProt,WA,isEN));_wProtPush(children,_wProtNote(_rpProt,true,isEN),{size:18,italics:true})}
  else children.push(wP(isEN?'Protein residue tests: none performed in '+y+'.':'Teste rapide de proteine: nu au fost efectuate in '+y+'.',{size:20,italics:true}));
  // 2.3 UV
  children.push(wSp(60));children.push(wH2('2.'+(++_sa)+(isEN?'. UV Check (Cleaning Effectiveness)':'. Verificare UV (Eficacitate Curatenie)')));children.push(wSp(40));
  if(_rpUv.length===0){
    children.push(wP(isEN?'No UV checks were performed in '+y+'. Recommendation: assess the effectiveness of manual cleaning with fluorescent markers in risk areas (operating theatre, post-operative rooms).':'Nu au fost efectuate verificari UV in '+y+'. Recomandare: evaluarea eficacitatii curatarii manuale prin markeri fluorescenti, in zone cu risc (Bloc Operator, saloane post-operatorii).',{size:20,italics:true}));
  } else {
    var _rpBySec={};_rpUv.forEach(function(r){var sName=rSec(r.section)||'—';if(!_rpBySec[sName])_rpBySec[sName]={t:0,f:0};_rpBySec[sName].t++;if(r.result==='fail')_rpBySec[sName].f++});
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WA,rows:[wTblHead((isEN?['Ward','Total','Pass','Fail','Pass rate']:['Sectia','Total','Conforme','Neconforme','% conforme']),WA),
      ...Object.entries(_rpBySec).sort(function(a,b){return b[1].t-a[1].t}).map(function(e,i){var s=e[0],d=e[1];return wTblRow([s,String(d.t),String(d.t-d.f),String(d.f),fp(d.t-d.f,d.t)],WA,i%2===1,d.f>0)}),
      wTblRow([{text:'TOTAL',bold:true},{text:String(_rpUv.length),bold:true},{text:String(_rpUvP),bold:true},{text:String(_rpUv.length-_rpUvP),bold:true},{text:fp(_rpUvP,_rpUv.length),bold:true}],WA)
    ]}));
  }
  addRecs(children,AN.auto,'2.'+(++_sa)+'.'+(isEN?' Quality control recommendations':' Recomandari Autocontrol'));

  // 3. Deseuri
  children.push(wPB());children.push(wH1(isEN?'3. Medical Waste':'3. Deseuri Medicale'));children.push(wSp(40));addNarrative(children,AN.deseuri);children.push(wSp(60));
  _rpWasteCodes(RY,children);
  // Deseuri KPIs from hospital_activity
  // 1.2: lunile cu cantitati si cu numitor (wasteRates)
  const _wr=data.wasteR;if(_wr&&_wr.perDay!==null){children.push(wSp(40));children.push(wP(isEN?'Indicators: '+fn(Math.round(_wr.perDay*1000*100)/100)+' kg waste/1000 patient-days'+_wr.part+' | '+(_wr.perExt!==null?fn(Math.round(_wr.perExt*100)/100)+' kg/discharged patient':''):'Indicatori: '+fn(Math.round(_wr.perDay*1000*100)/100)+' kg deseuri/1000 zile-pat'+_wr.part+' | '+(_wr.perExt!==null?fn(Math.round(_wr.perExt*100)/100)+' kg/pacient externat':''),{size:20}))}
  var _s3=0;if(de.length>0){_rpWasteMonths(RY,children,'3.'+(++_s3)+(isEN?'. Monthly trend':'. Dinamica lunara'))}
  addRecs(children,AN.deseuri,'3.'+(++_s3)+'.'+(isEN?' Waste recommendations':' Recomandari Deseuri'));

  // 4. Biocide
  children.push(wPB());children.push(wH1(isEN?'4. Biocide Consumption':'4. Consumul de Biocide'));children.push(wSp(40));addNarrative(children,AN.biocide);children.push(wSp(60));
  const si=bi.filter(b=>b.type==='stoc_initial').reduce((s,b)=>s+(+b.value_lei||0),0);
  const intr=bi.filter(b=>b.type==='intrare').reduce((s,b)=>s+(+b.value_lei||0),0);const WB=[3500,2763,2763];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WB,rows:[wTblHead(isEN?['Indicator','Quantity','Value ('+CUR+')']:['Indicator','Cantitate','Valoare ('+CUR+')'],WB),
    wTblRow([(isEN?'Opening stock 01.01.':'Stoc initial 01.01.')+y,'—',fn(Math.round(si))+' '+CUR],WB),wTblRow([(isEN?'Receipts ':'Intrari ')+y,'—',fn(Math.round(intr))+' '+CUR],WB,true),
    wTblRow([isEN?'Consumption (issues)':'Consum (iesiri)','—',fn(Math.round(consBio))+' '+CUR],WB),wTblRow([{text:(yearLastMonth(y)<12?(isEN?'Closing stock to date':'Stoc final la zi'):(isEN?'Closing stock 31.12.':'Stoc final 31.12.')+y),bold:true},'—',{text:fn(Math.round(si+intr-consBio))+' '+CUR,bold:true}],WB,true)]}));
  var _s4=0;if(_rpBioProducts(RY,children,'4.'+(_s4+1)+(isEN?'. Main products consumed':'. Principalele produse consumate')))_s4++;
  addRecs(children,AN.biocide,'4.'+(++_s4)+'.'+(isEN?' Biocide recommendations':' Recomandari Biocide'));

  // 5. Consum Antibiotice DDD/AWaRe
  var _rn5='5.1.';   // 0.43 (T0, T-8) - recomandarile: 5.2 dupa „Top 10”, altfel 5.1
  children.push(wPB());children.push(wH1(isEN?'5. Antibiotic Consumption — DDD/AWaRe':'5. Consumul de Antibiotice — DDD/AWaRe'));children.push(wSp(40));
  if(atb&&atb.length>0){
    // DDD si AWaRe se deduc din ATC + grame; r.ddd / r.aware nu exista in inregistrari (A1-05).
    const totalDDD=atb.reduce((s,r)=>s+_dddRec(r),0);
    const _j01=atb.filter(function(x){return awareInScope(atcRouteCanon(x.atc,x.atb_name,x.route))&&_awareRec(x)!=='U'});   // 1.0 D6 (b): numitorul ECDC   // 1.0 G3-d: fara cale necunoscuta
    const j01DDD=_j01.reduce((s,x)=>s+_dddRec(x),0);
    const ddd100=data.dddR.rate!==null?fnd(data.dddR.rate,2):'—';   // 1.2: lunile cu consum si zile-pacient (dddR)
    const access=_j01.filter(x=>_awareRec(x)==='A').reduce((s,x)=>s+_dddRec(x),0);
    const watch=_j01.filter(x=>_awareRec(x)==='W').reduce((s,x)=>s+_dddRec(x),0);
    const reserve=_j01.filter(x=>_awareRec(x)==='R').reduce((s,x)=>s+_dddRec(x),0);
    // 1.0 G3-d: dozele cu cale necunoscuta (fosfomicina / minociclina) ies din numitorul procentelor si se spun sub tabel
    const _unkA=atb.filter(x=>_awareRec(x)==='U').reduce((s,x)=>s+_dddRec(x),0),_totA=j01DDD;   // 1.2: acelasi numitor ca tabelul de dedesubt si pagina (awareInScope); era tot consumul
    const pctAccess=_totA>0?(access/_totA*100):0;
    // KPI paragraph
    children.push(wP((isEN?'DDD/100 patient-days: ':'DDD/100 zile-pat: ')+ddd100+data.dddR.part+' | Access: '+fnd(pctAccess,1)+'% | Watch: '+(_totA>0?fnd(watch/_totA*100,1):'0')+'% | Reserve: '+(_totA>0?fnd(reserve/_totA*100,1):'0')+'%',{size:20,bold:true}));   // 1.0: separatoarele limbii (fnd), ca restul sectiunii
    children.push(wSp(40));
    // AWaRe distribution table
    // 1.0 G3-d (b2): coloana „Status OMS” (Conform / Sub tinta fata de 60 %, fara document) a iesit; latimile reimpartite pe 9 026
    const W5=[3500,1800,1863,1863],_nS=k=>String(new Set(_j01.filter(x=>_awareRec(x)===k).map(x=>atcRouteCanon(x.atc,x.atb_name,x.route))).size);   // 1.2: substante, nu inregistrari
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W5,rows:[wTblHead(isEN?['AWaRe classification','No. of substances','Total DDD','% Total']:['Clasificare AWaRe','Nr. substante','DDD total','% Total'],W5),
      wTblRow(['Access',_nS('A'),fnd(access,1),j01DDD>0?fp(access,j01DDD):'—'],W5),
      wTblRow(['Watch',_nS('W'),fnd(watch,1),j01DDD>0?fp(watch,j01DDD):'—'],W5,true),
      wTblRow(['Reserve',_nS('R'),fnd(reserve,1),j01DDD>0?fp(reserve,j01DDD):'—'],W5),
      wTblRow([{text:'TOTAL',bold:true},{text:String(new Set(_j01.map(x=>atcRouteCanon(x.atc,x.atb_name,x.route))).size),bold:true},{text:fnd(j01DDD,1),bold:true},{text:j01DDD>0?'100%':'—',bold:true}],W5,true)]}));
    if(totalDDD-j01DDD>=0.05)children.push(wP(isEN?'Total consumption is '+fnd(totalDDD,1)+' DDD; '+fnd(totalDDD-j01DDD,1)+' DDD are outside the AWaRe percentages.':'Consumul total este de '+fnd(totalDDD,1)+' DDD; '+fnd(totalDDD-j01DDD,1)+' DDD nu intra in procentele AWaRe.',{size:18,italics:true}));
    var _unkG=atb.reduce(function(s,x){return s+_dddUnkG(x)},0);   // 1.0 G3-d (b1): gramele de fosfomicina fara cale (DDD necalculabil)
    var _legN=atb.filter(atbQtyLegacyMu).length;   // 1.0 D3: colistina veche in grame
    if(_unkA>0||_unkG>0||_legN>0)children.push(wP(awareUnknownNote(_unkA,isEN,dddUnkMap(atb),_legN),{size:18,italics:true}));   // 1.0 D1: gramele pe cod   // 1.0 G3-d
    children.push(wSp(60));
    // Top 10 substances
    var bySubst={};atb.forEach(function(r){var cr=atbConsumRow(r),k=cr.key;if(!bySubst[k])bySubst[k]={ddd:0,g:0,aware:cr.aw,name:cr.label};bySubst[k].ddd+=_dddRec(r);bySubst[k].g+=_dddUnkG(r)+(atbQtyLegacyMu(r)?1:0)});   // 1.0 G3-d (F2): rand pe clasa caii
    var top10=Object.values(bySubst).sort(function(a,b){return b.ddd-a.ddd}).slice(0,10);
    if(top10.length>0){_rn5='5.2.';
      children.push(wH2(isEN?'5.1. Top 10 substances':'5.1. Top 10 substante'));children.push(wSp(40));
      const WT=[3500,1500,2000,2026];
      children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WT,rows:[wTblHead((isEN?['Substance','Total DDD','DDD/100 patient-days','AWaRe']:['Substanta','DDD total','DDD/100 zile-pat','AWaRe']),WT),
        ...top10.map(function(s,i){var nd0=s.g>0&&!s.ddd;return wTblRow([s.name,nd0?'—':fnd(s.ddd,1),!nd0&&totalOmZile>0?fnd(s.ddd/totalOmZile*100,2):'—',   /* 1.0 D6 (f): separatoarele limbii, ca trimestrialul */awareDocText(s.aware)],WT,i%2===1)})]}));
      if(top10.some(function(s){return s.aware==='U'}))children.push(wP(awareDocKey(isEN),{size:18,italics:true}));   // 1.0 G3-d (F2)
    }
    children.push(wSp(40));
    // Interpretation
    // 1.0 G3-d (b2): fraza „conform tintei OMS (≥60% Access)” / „sub tinta OMS de ≥60%” a iesit (60 % fara document): linia de referinta a tintei globale
    if(j01DDD>0)children.push(...bmRefParas('atb','access_global',isEN,accessTargetWhat(isEN)));
  } else {
    children.push(wP(isEN?'No antibiotic consumption data were recorded for the reference period.':'Nu exista date inregistrate pentru consumul de antibiotice in perioada de referinta.',{size:20,italics:true}));
  }
  addRecs(children,AN.atb,_rn5+(isEN?' Antibiotic recommendations':' Recomandari Antibiotice'));

  // 6. Audituri IPC
  children.push(wPB());children.push(wH1(isEN?'6. IPC Audits':'6. Audituri IPC'));children.push(wSp(40));
  if(audits&&audits.length>0){
    // 1.4: media pe auditurile cu procent (audAvg, helpers.js); cele fara se numara si se spun, iar fara niciunul media e „—”.
    var _avA=audAvg(audits),avgCompl=fnd(_avA,1),_pS=_avA===null?'':'%';   // 1.0 G0-c (N9): o zecimala, ca pe pagina si in concluzie (pana la 1.0 rotunjit: „92%” langa „92.3%”)
    children.push(wP(isEN?'Total audits: '+audits.length+' | Mean compliance: '+avgCompl+_pS:'Total audituri: '+audits.length+' | Conformitate medie: '+avgCompl+_pS,{size:20,bold:true}));
    if(audNoPct(audits))children.push(wP(audNoPctNote(audits,isEN),{size:20}));
    children.push(wSp(40));
    const byType={};audits.forEach(function(a){var t=(typeof _audCatName==='function'&&/^(ipc|hii)_/.test(a.audit_type))?_audCatName(a.audit_type):(a.audit_type||a.type||'General');/* v0.4 - si hii_* */if(!byType[t])byType[t]={n:0,sum:0,min:100,max:0};byType[t].n++;var c=audPct(a);if(c===null)return;byType[t].k=(byType[t].k||0)+1;byType[t].sum+=c;if(c<byType[t].min)byType[t].min=c;if(c>byType[t].max)byType[t].max=c});
    const W6=[3000,1200,1500,1200,1200,926];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W6,rows:[wTblHead(isEN?['Audit type','No. of audits','Mean compliance','Min %','Max %','Target']:['Tip audit','Nr. audituri','Conformitate medie','Min %','Max %','Target'],W6),
      ...Object.entries(byType).map(function(e,i){var t=e[0],d=e[1];return wTblRow([t,String(d.n)].concat(d.k?[Math.round(d.sum/d.k)+' %',fn(d.min)+' %',fn(d.max)+' %']:['—','—','—'],['>80%']),W6,i%2===1)}),   /* 1.0: min / max cu separatoarele limbii (fn) */
      wTblRow([{text:'TOTAL',bold:true},{text:String(audits.length),bold:true},{text:avgCompl+(_pS&&' %'),bold:true},'','',''],W6)]}));
  } else {
    children.push(wP(isEN?'No IPC audits were recorded for the reference period.':'Nu au fost inregistrate audituri IPC pentru perioada de referinta.',{size:20,italics:true}));
  }
  addRecs(children,AN.audituri,isEN?'6.1. Audit recommendations':'6.1. Recomandari Audituri');

  // 7. Instruire Personal
  children.push(wPB());children.push(wH1(isEN?'7. Staff Training':'7. Instruire Personal'));children.push(wSp(40));
  if(trainings&&trainings.length>0){
    var totalP=trainings.reduce(function(s,t){return s+(t.participants?.length||+t.participant_count||0)},0);
    children.push(wP(isEN?'Training sessions: '+trainings.length+' | Total participants: '+totalP:'Sesiuni de instruire: '+trainings.length+' | Total participanti: '+totalP,{size:20,bold:true}));
    children.push(wSp(40));
    const W7=[2000,3500,2000,1526];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W7,rows:[wTblHead((isEN?['Date','Topic','Trainer','No. of participants']:['Data','Tema','Formator','Nr. participanti']),W7),
      ...trainings.sort(function(a,b){return (a.date||'').localeCompare(b.date||'')}).map(function(t,i){
        // v13.94 (G-12) - `trainers` e lista de obiecte {name,title}; `join` dadea „[object Object]".
        var trainers=_getTrainers(t);
        var nrP=t.participants?.length||+t.participant_count||0;
        return wTblRow([fmtDate(t.date)||'—',t.topic||'—',trainers,String(nrP)],W7,i%2===1)})]}));
  } else {
    children.push(wP(isEN?'No training sessions were recorded for the reference period.':'Nu au fost inregistrate sesiuni de instruire in perioada de referinta.',{size:20,italics:true}));
  }
  addRecs(children,AN.instruiri,isEN?'7.1. Training recommendations':'7.1. Recomandari Instruire');

  // v0.12 - capitolele de la 8 incolo sunt conditionate (obiective, grafice, corelatii), deci se numeroteaza cu un
  // contor: numerele scrise de mana ieseau decalate („9. Analize Grafice IAAM” cu subcapitolele „7.1”, „7.3”).
  var _ch=7;
  // 0.43 (T0, T-8) - si subcapitolele conditionate ale capitolelor de grafice se numara: pana la 0.42 „9.1”, „9.3” fara 9.2 cand lipseau observatiile.
  var _sb=0;function _sbN(){return _ch+'.'+(++_sb)+'. '}
  // 8. Obiective SMART (conditional — doar daca exista date)
  if(objectives&&objectives.length>0){
    children.push(wPB());children.push(wH1((++_ch)+(isEN?'. IPC SMART Objectives':'. Obiective SMART IPC')));children.push(wSp(40));
    const _obC=classifyObjectives(objectives);
    var achieved=_obC.achieved;
    var partial=_obC.partial;
    const W8=[3500,1200,1200,1200,1926];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W8,rows:[wTblHead(isEN?['Objective','Target','Achieved','Status','Deadline']:['Obiectiv','Tinta','Realizat','Status','Termen'],W8),
      ...objectives.map(function(o,i){
        // v13.94 (G-06) - titlul, tinta, valoarea si starea vin din forma reala a obiectivelor
        // (title_ro / target+operator+unit / _currentValue / _status), nu din campuri inexistente.
        var nm=(_objLabel(o)||(isEN?'Objective ':'Obiectiv ')+(i+1))+(o._autoNote?' ('+o._autoNote+')':'');
        var tinta=_objTargetStr(o);
        var realizat=_objValueStr(o);
        var st=isObjectiveAchieved(o)?(isEN?'✓ Achieved':'✓ Realizat'):isObjectivePartial(o)?'Partial':isObjectiveUnregistered(o)?(isEN?'— Not recorded':'— Neinregistrat'):(isEN?'✗ Not achieved':'✗ Nerealizat');
        return wTblRow([nm,tinta,realizat,st,o.deadline||(typeof _objFreqLabel==='function'?_objFreqLabel(o.frequency):o.frequency)||'—'],W8,i%2===1)}),
      wTblRow([{text:isEN?achieved+' achieved out of '+objectives.length+' total':achieved+' realizate din '+objectives.length+' total',bold:true},'','','',''],W8)]}));
    addRecs(children,AN.obiective,isEN?'8.1. Objective recommendations':'8.1. Recomandari Obiective');
  }

  // ═══════════════════════════════════════════════════════════════════
  // v12.78: Grafice embedded, insights cross-module, recomandari data-driven, glosar
  // ═══════════════════════════════════════════════════════════════════
  showGen(isEN?'7/9 HAI charts...':'7/9 Grafice IAAM...');
  // Rich analyses
  var iaamR=analyzeIAAMRich(data,totalOmZile);
  var autoR=analyzeAutocontrolRich(data);
  var correlations=findCorrelations(data);
  var failItems=rankFailingAuditItems(audits||[],10);

  // ─── Grafice IAAM (trend lunar + top sectii + top germens) ───
  if(ia.length>0){
    children.push(wPB());
    children.push(wH1((++_ch)+(isEN?'. HAI Chart Analysis ':'. Analize Grafice IAAM ')+y,WC.blue));_sb=0;children.push(wSp(40));
    try{
      var iaamTrendChart=await wChartImage('line',{labels:MO,datasets:[
        {label:y+(isEN?' — HAI cases':' — Cazuri IAAM'),data:iaamR.trends.monthly,borderColor:pal('neutral',true),backgroundColor:palA(pal('neutral',true),.12),fill:true,tension:0,pointRadius:3},
        {label:y+' — MDR',data:iaamR.trends.monthlyMdr,borderColor:pal('alarm',true),backgroundColor:palA(pal('alarm',true),.08),fill:false,tension:0,pointRadius:3},
        {label:(y-1)+(isEN?' — Cases (reference)':' — Cazuri (referinta)'),data:iaamR.trends.prevMonthly,borderColor:pal('nodata',true),borderDash:[5,5],fill:false,tension:0,pointRadius:2}
      ]},{width:600,height:280,title:(isEN?'Monthly HAI trend ':'Trend lunar IAAM ')+y+' vs '+(y-1),unit:isEN?'Cases':'Cazuri',count:true});
      children.push(iaamTrendChart);
      children.push(wChartCaption(isEN?'Monthly distribution of HAI cases and of those with multidrug-resistant organisms (MDR) — comparison with the previous year':'Distributia lunara a cazurilor IAAM si a celor cu germeni multirezistenti (MDR) — comparatie cu anul anterior'));
    }catch(e){console.warn('Grafic IAAM trend esuat:',e)}
    // Top sectii bar
    if(iaamR.bySection.length>0){
      try{
        var iaamSecChart=await wChartImage('bar',{labels:iaamR.bySection.slice(0,8).map(function(s){return s.key}),
          datasets:[{label:isEN?'HAI cases':'Cazuri IAAM',data:iaamR.bySection.slice(0,8).map(function(s){return s.val}),backgroundColor:pal('neutral',true)}]},
          {width:600,height:280,title:isEN?'HAI distribution by ward (top 8)':'Distributie IAAM pe sectii (top 8)',unit:isEN?'Cases':'Cazuri',count:true,chartOptions:{indexAxis:'y',plugins:{legend:{display:false}}}});
        children.push(iaamSecChart);
      }catch(e){console.warn('Grafic IAAM sectii esuat:',e)}
    }
    // Top germens pie
    if(iaamR.byOrganism.length>0){
      try{
        var germensChart=await wChartImage('doughnut',{labels:iaamR.byOrganism.slice(0,7).map(function(o){return o.key}),
          datasets:[{data:iaamR.byOrganism.slice(0,7).map(function(o){return o.val}),backgroundColor:palSeriesN(7,true)}]},
          {width:500,height:280,title:isEN?'HAI aetiological spectrum — top organisms':'Spectru etiologic IAAM — top germeni'});
        children.push(germensChart);
      }catch(e){console.warn('Grafic germens esuat:',e)}
    }
    // Benchmarks IAAM
    if(bmHasAny(iaamR.benchmarks)){children.push(wH2(_sbN()+(isEN?'Comparison with reference values':'Comparatie cu Referinte Publice'),WC.blue));children.push(wSp(40));children.push(wBenchmarkPanel(iaamR.benchmarks),...(iaamR.benchmarkNote?[wP(iaamR.benchmarkNote,{before:80,size:18,italics:true})]:[]))}
    // Insights locale
    if(iaamR.insights.length>0){
      children.push(wSp(60));children.push(wH2(_sbN()+(isEN?'Key HAI Observations':'Observatii-cheie IAAM'),WC.blue));children.push(wSp(40));
      iaamR.insights.forEach(function(ins){children.push(wCorrelationInsight(ins.title,ins.text,ins.sev))});
    }
    // Factori risc
    if(iaamR.riskFactors.length>0){
      children.push(wSp(60));children.push(wH2(_sbN()+(isEN?'Dominant Risk Factors':'Factori de Risc Dominanti'),WC.blue));children.push(wSp(40));
      children.push(wP(isEN?'Risk factors present in HAI cases (N='+iaamRateCases(ia).length+'), prevalence in the cohort:':'Factorii de risc prezenti in cazurile IAAM (N='+iaamRateCases(ia).length+'), prevalenta in cohorta:',{size:18,italic:true,color:WC.gray}));
      var WRF=[5000,1500,2526];
      children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WRF,rows:[wTblHead(isEN?['Risk factor','No. of cases','% of cohort']:['Factor de risc','Nr. cazuri','% din cohorta'],WRF),
        ...iaamR.riskFactors.slice(0,8).map(function(rf,i){return wTblRow([rfLabel(rf.name,isEN),String(rf.count),rf.pct+'%'],WRF,i%2===1,rf.pct>=50)})]}));
    }
  }

  // ─── Grafice Autocontrol ───
  showGen(isEN?'8/9 Quality control charts...':'8/9 Grafice Autocontrol...');
  if(au.length>0||(data.atp&&data.atp.length>0)||(data.uv&&data.uv.length>0)){
    children.push(wPB());children.push(wH1((++_ch)+(isEN?'. Quality Control Chart Analysis ':'. Analize Grafice Autocontrol ')+y,WC.teal));_sb=0;children.push(wSp(40));
    // Trend lunar
    if(au.length>0){
      try{
        var autoTrendChart=await wChartImage('line',{labels:MO,datasets:[
          {label:isEN?'Total samples':'Total probe',data:monthsEntered(autoR.trends.monthly,function(){return false}),borderColor:pal('neutral',true),backgroundColor:palA(pal('neutral',true),.1),fill:true,tension:0,pointRadius:3},
          {label:isEN?'Non-compliant':'Neconforme',data:autoR.trends.monthlyNc.map(function(v,i){return autoR.trends.monthly[i]>0?v:null}),borderColor:pal('alarm',true),backgroundColor:palA(pal('alarm',true),.08),fill:false,tension:0,pointRadius:3}
        ]},{width:600,height:280,title:isEN?'Monthly trend of microbiological QC samples':'Trend lunar probe autocontrol microbiologic',unit:isEN?'Samples':'Probe',count:true});
        children.push(autoTrendChart);
      }catch(e){console.warn('Grafic autocontrol trend esuat:',e)}
    }
    // Bar pe tipuri probe (conform/neconform)
    if(autoR.byType.length>0){
      try{
        var typesChart=await wChartImage('bar',{labels:autoR.byType.slice(0,10).map(function(t){return t.key.length>18?t.key.substring(0,18)+'...':t.key}),
          datasets:[
            {label:isEN?'Compliant':'Conforme',data:autoR.byType.slice(0,10).map(function(t){return t.conf}),backgroundColor:pal('ok',true)},
            {label:isEN?'Non-compliant':'Neconforme',data:autoR.byType.slice(0,10).map(function(t){return t.nc}),backgroundColor:pal('alarm',true)}
          ]},{width:600,height:280,title:isEN?'Compliance by sample type':'Conformitate pe tipuri de probe',unit:isEN?'Samples':'Probe',count:true,chartOptions:{scales:{x:{stacked:true},y:{stacked:true,beginAtZero:true}}}});
        children.push(typesChart);
      }catch(e){console.warn('Grafic autocontrol tipuri esuat:',e)}
    }
    if(bmHasAny(autoR.benchmarks)){children.push(wH2(_sbN()+(isEN?'Comparison with reference values':'Comparatie cu Referinte Publice'),WC.teal));children.push(wSp(40));children.push(wBenchmarkPanel(autoR.benchmarks))}
    if(autoR.insights.length>0){
      children.push(wSp(60));children.push(wH2(_sbN()+(isEN?'Key Quality Control Observations':'Observatii-cheie Autocontrol'),WC.teal));children.push(wSp(40));
      autoR.insights.forEach(function(ins){children.push(wCorrelationInsight(ins.title,ins.text,ins.sev))});
    }
  }

  // ─── Grafice ATB (AWaRe doughnut + top DDD) ───
  showGen(isEN?'8/9 Antibiotic charts...':'8/9 Grafice ATB...');
  if(atb&&atb.length>0){
    children.push(wPB());children.push(wH1((++_ch)+(isEN?'. Antibiotic Consumption Chart Analysis ':'. Analize Grafice Consum Antibiotice ')+y,WC.navy));children.push(wSp(40));
    // v13.62 - graficele foloseau r.ddd si r.aware, campuri care nu exista in inregistrari
    // (A1-05 le-a reparat in tabele, dar nu si aici, in aceeasi functie). Rezultatul:
    // inelul AWaRe iesea integral gri „Neclasificat" si graficul Top 10 avea toate barele 0,
    // in Raportul Anual trimis la DSP, langa tabele care afisau cifrele corecte.
    var totalDdd=atb.reduce(function(s,r){return s+_dddRec(r)},0);
    var accessDdd=atb.filter(function(r){return _awareRec(r)==='A'}).reduce(function(s,r){return s+_dddRec(r)},0);
    var watchDdd=atb.filter(function(r){return _awareRec(r)==='W'}).reduce(function(s,r){return s+_dddRec(r)},0);
    var reserveDdd=atb.filter(function(r){return _awareRec(r)==='R'}).reduce(function(s,r){return s+_dddRec(r)},0);
    var unclDdd=totalDdd-accessDdd-watchDdd-reserveDdd;
    // AWaRe donut
    try{
      var awareChart=await wChartImage('doughnut',{labels:['Access','Watch','Reserve',isEN?'Unclassified':'Neclasificat'],
        datasets:[{data:[accessDdd,watchDdd,reserveDdd,Math.max(0,unclDdd)],backgroundColor:[pal('ok',true),pal('warn',true),pal('alarm',true),pal('nodata',true)]}]},
        {width:500,height:280,title:isEN?'DDD distribution by AWaRe class (WHO)':'Distributie DDD pe clasele AWaRe (WHO)'});
      children.push(awareChart);
    }catch(e){console.warn('Grafic AWaRe esuat:',e)}
    // Top 10 substance bar
    // 1.0 D6: cheia dupa atcRouteCanon (metronidazolul oral separat)
    var bySubst={};atb.forEach(function(r){var k=atcRouteCanon(r.atc,r.atb_name,r.route)||r.name||'?';if(!bySubst[k])bySubst[k]={ddd:0,name:(typeof atbLabel==='function'?atbLabel(k):null)||r.name||r.atc};bySubst[k].ddd+=_dddRec(r)});
    var top10=Object.values(bySubst).sort(function(a,b){return b.ddd-a.ddd}).slice(0,10);
    if(top10.length>0){
      try{
        var topChart=await wChartImage('bar',{labels:top10.map(function(s){return s.name.length>18?s.name.substring(0,18):s.name}),
          datasets:[{label:'DDD',data:top10.map(function(s){return Math.round(s.ddd*10)/10}),backgroundColor:pal('neutral',true)}]},
          {width:600,height:300,title:isEN?'Top 10 antibiotics by DDD':'Top 10 antibiotice dupa DDD',unit:'DDD',chartOptions:{indexAxis:'y',plugins:{legend:{display:false}}}});
        children.push(topChart);
      }catch(e){console.warn('Grafic top ATB esuat:',e)}
    }
    // 1.0 G3-d (b2): sectiunea „.1. Comparatie cu tintele WHO AWaRe” avea un singur rand, „% Access” fata de 60 % cu Status (fara document); a iesit.
    // Tinta globala de 70 % e doar linie de referinta (sectiunea consumului, mai sus).
  }

  // ─── Grafic Audituri ───
  showGen(isEN?'8/9 Audit charts...':'8/9 Grafice Audituri...');
  if(audPctList(audits).length){   // 1.4: fara niciun procent nu e nimic de desenat
    children.push(wPB());children.push(wH1((++_ch)+(isEN?'. IPC Audit Chart Analysis ':'. Analize Grafice Audituri IPC ')+y,WC.teal));children.push(wSp(40));
    var byType={};audits.forEach(function(a){var t=a.audit_type||'General',p=audPct(a);if(p===null)return;if(!byType[t])byType[t]={n:0,sum:0};byType[t].n++;byType[t].sum+=p});   // 1.4: o categorie fara niciun procent nu are bara
    var typeLabels=[],typeAvgs=[];Object.keys(byType).forEach(function(k){typeLabels.push((typeof _audCatName==='function'?_audCatName(k):k).substring(0,22));typeAvgs.push(Math.round(byType[k].sum/byType[k].n))});
    if(typeLabels.length>0){
      try{
        var audChart=await wChartImage('bar',{labels:typeLabels,datasets:[{label:isEN?'Compliance %':'Conformitate %',data:typeAvgs,backgroundColor:typeAvgs.map(function(v){return v>=80?pal('ok',true):v>=60?pal('warn',true):pal('alarm',true)})}]},
          {width:600,height:300,title:isEN?'Mean IPC audit compliance by type':'Conformitate medie audituri IPC pe tip',unit:isEN?'Compliance (%)':'Conformitate (%)',chartOptions:{indexAxis:'y',plugins:{legend:{display:false}},scales:{x:{min:0,max:100,ticks:{callback:function(v){return v+'%'}}}}}});
        children.push(audChart);
      }catch(e){console.warn('Grafic audituri esuat:',e)}
    }
    // Top failing items
    if(failItems.length>0){
      children.push(wSp(60));children.push(wH2(_ch+(isEN?'.1. Audit Items Most Often Non-compliant':'.1. Itemi Audit cu Cea Mai Frecventa Neconformitate'),WC.teal));children.push(wSp(40));
      children.push(wP(isEN?'Checklist items most often marked non-compliant in the audits performed (at least 2 assessments). Useful for prioritising training topics.':'Itemii checklist care au fost marcati ca neconformi cel mai des in auditurile efectuate (minim 2 evaluari). Utile pentru a prioriza temele de instruire.',{size:18,italic:true,color:WC.gray}));
      var WFI=[5500,1200,1200,1126];
      children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WFI,rows:[wTblHead(isEN?['Audit item','NC','Total','% NC']:['Element audit','NC','Total','% NC'],WFI),
        ...failItems.slice(0,8).map(function(f,i){return wTblRow([f.item,String(f.nc),String(f.total),f.pct+'%'],WFI,i%2===1,f.pct>=50)})]}));
    }
  }

  // ─── Insight-uri Corelate (cross-module) ───
  showGen(isEN?'9/9 Correlated insights...':'9/9 Corelatii intre module...');
  if(correlations&&correlations.length>0){
    children.push(wPB());children.push(wH1((++_ch)+(isEN?'. Correlated Insights (cross-module)':'. Corelatii intre module'),WC.red));children.push(wSp(40));
    children.push(wP(isEN?'Observations obtained by overlaying data across modules — they reveal patterns that are not visible when each module is analysed separately.':'Observatii rezultate din suprapunerea datelor intre module — identifica tipare care nu sunt vizibile analizand fiecare modul separat.',{size:18,italic:true,color:WC.gray}));
    children.push(wSp(40));
    correlations.forEach(function(c){children.push(wCorrelationInsight(c.title,c.text,c.sev));children.push(wSp(40))});
  }

  // ─── Recomandari Data-Driven ───
  children.push(wPB());children.push(wH1((++_ch)+(isEN?'. Data-Driven Recommendations for ':'. Recomandari pe baza datelor pentru ')+(y+1),WC.amber));children.push(wSp(40));
  // Generam recomandari specifice din datele analizate
  var recs=[];
  if(iaamR.bySection[0]&&iaamR.bySection[0].val>=3){
    recs.push({target:iaamR.bySection[0].key,actions:[
      isEN?'MRSA screening on admission for patients with a recent hospital stay (>30 days)':'Screening MRSA la internare pentru pacienti cu antecedente de spitalizare recenta (>30 zile)',
      isEN?'Monthly hand hygiene audit dedicated to this ward':'Audit igiena maini lunar dedicat acestei sectii',
      isEN?'Review of cleaning/disinfection protocols — increased frequency in rooms with HAI':'Revizuire protocoale curatenie/dezinfectie — frecventa suplimentata in saloane cu IAAM',
      isEN?'Liaise with the hospital management board to allocate targeted IPC resources':'Comunicare cu Comitetul Director pentru alocare resurse IPC tinta'
    ]});
  }
  autoR.bySection.slice(0,2).forEach(function(s){
    if(s.pct<80&&s.total>=3){
      recs.push({target:isEN?'Ward '+s.key+' — quality control '+s.pct+'%':'Sectia '+s.key+' — autocontrol '+s.pct+'%',actions:[
        isEN?'Retraining of cleaning and disinfection staff (every six months)':'Re-instruire personal curatenie si dezinfectie (semestrial)',
        isEN?'Check biocide stock and application technique (correct concentration and contact times)':'Verificare stocul si tehnica aplicarii biocidelor (respectarea concentratiei si timpilor de contact)',
        isEN?'Increased frequency of QC samples to validate the corrective action (next quarter)':'Frecventa crescuta a probelor autocontrol pentru validare corectie (T+1 trimestru)'
      ]});
    }
  });
  if(failItems.length>0&&failItems[0].pct>=40){
    recs.push({target:(isEN?'Training — priority topic: ':'Instruire — tema prioritara: ')+(failItems[0].item.length>60?failItems[0].item.substring(0,60)+'...':failItems[0].item),actions:[
      isEN?'Dedicated sessions in the first quarter of '+(y+1)+' on the topics with the highest NC rate':'Sesiuni dedicate in primul trimestru '+(y+1)+' pe temele cu cea mai mare rata NC',
      isEN?'Re-audit 3 months after training to measure the impact':'Re-audit la 3 luni dupa instruire pentru masurarea impactului'
    ]});
  }
  if(recs.length===0){
    recs.push({target:isEN?'Maintain the current programme':'Mentinere program actual',actions:isEN?['Continued active HAI surveillance, quarterly quality control and monthly audits according to '+cpv('regulations.mainOrder'),'Participation in ECDC PPS rounds for external benchmarking','Update of the annual IPC plan with measurable SMART objectives']:['Continuarea supravegherii active IAAM, autocontrol trimestrial, audituri lunare '+(_roTermOn('regulations.mainOrder','OMS 1101/2016')?'conform ':'in conformitate cu ')+cpv('regulations.mainOrder'),'Participare la runduri PPS ECDC pentru benchmarking extern','Actualizare Plan Anual IPC cu obiective SMART masurabile']});
  }
  recs.forEach(function(r){var kids=wDataRecommendation(r.target,r.actions);kids.forEach(function(k){children.push(k)})});

  // ─── Planul de masuri (0.43 T3, D2): din recomandarile analizelor, responsabilul si termenul goale ───
  children.push(wPB());children.push(wH1((++_ch)+(isEN?'. Action Plan for ':'. Plan de masuri pentru ')+(y+1)));children.push(wSp(40));
  children.push(..._rpMeasures(RY));

  // ─── Concluzii Finale (sintetizate) ───
  children.push(wPB());children.push(wH1((++_ch)+(isEN?'. Final Conclusions':'. Concluzii Finale')));children.push(wSp(40));
  // 0.43 (T3) - concluziile numerotate, din aceeasi functie ca trimestrialul si PV-ul (o afirmatie pe sectiune, cu cifra si sensul ei)
  var _cl=_rpConclusions(RY,_occT||'');
  if(correlations&&correlations.length>0)_cl.push(wP((_cl.length+1)+'. '+(isEN?'The cross-module analysis identified '+correlations.length+enPl(correlations.length,' correlated finding',' correlated findings')+' — to be reviewed at the '+(y+1)+' IPC committee meeting.':'Analiza intre module a identificat '+roNum(correlations.length,'corelatii','corelatie')+' — de discutat la sedinta comitetului IPC din '+(y+1)+'.'),{size:20,before:40}));
  children.push(..._cl);

  // ─── Glosar Abrevieri ───
  if(typeof wAbbreviationsGlossary==='function'&&typeof ABBREVIATIONS!=='undefined'){
    children.push(wPB());
    var glossaryKids=wAbbreviationsGlossary();
    glossaryKids.forEach(function(k){children.push(k)});
  }

  children.push(...wSigBlock());
  // R5 (0d) - in romana, eticheta din numele fisierului vine din profilul de tara (cpv('team.fileTag'))
  await saveDocx(makeDoc(children,(isEN?'Annual Report ':'Raport Anual ')+y,(isEN?'IPC_Report_':'Raport_'+(cpv('team.fileTag')?cpv('team.fileTag')+'_':''))+y),(isEN?'Annual_Report_':'Raport_Anual_'+(cpv('team.fileTag')?cpv('team.fileTag')+'_':''))+y+'.docx');logActivity((isEN?'Generated Annual Report ':'Generat Raport Anual ')+y);
}

// ── Analiza IAAM ──
// v12.80 — Analiza IAAM cu grafice: trend lunar, sectii, germens, origini + benchmarks + insights
async function genAnalizaIAAMWord(){var isEN=CFG.lang==='en';
  if(!await checkIncompleteIaam())return;
  showGen(isEN?'1/5 Collecting HAI data...':'1/5 Colectez date IAAM...');const y=A.year,data=await collectAllData(y);const{ia}=data;const AN=runAllAnalysis(data);
  const totalOmZile=await getOmZileForPeriod(y,1,12);
  var iaamR=analyzeIAAMRich(data,totalOmZile);
  const children=[...wCover(isEN?'HAI Analysis':'Analiza IAAM',(isEN?'Healthcare-Associated Infections — ':'Infectii Asociate Asistentei Medicale — ')+y,WC.blue)];
  children.push(wH1(isEN?'1. Overview':'1. Situatia Generala',WC.blue));children.push(wSp(40));addNarrative(children,AN.iaam);
  // v12.80: grafice
  if(ia.length>0){
    showGen(isEN?'2/5 Trend and ward charts...':'2/5 Grafice trend si sectii...');
    try{
      var trendChart=await wChartImage('line',{labels:MO,datasets:[
        {label:y+(isEN?' — Cases':' — Cazuri'),data:iaamR.trends.monthly,borderColor:pal('neutral',true),backgroundColor:palA(pal('neutral',true),.12),fill:true,tension:0,pointRadius:3},
        {label:y+' — MDR',data:iaamR.trends.monthlyMdr,borderColor:pal('alarm',true),fill:false,tension:0,pointRadius:3},
        {label:(y-1)+(isEN?' — Reference':' — Referinta'),data:iaamR.trends.prevMonthly,borderColor:pal('nodata',true),borderDash:[5,5],fill:false,tension:0}
      ]},{width:600,height:280,title:(isEN?'Monthly HAI case trend ':'Trend lunar cazuri IAAM ')+y+' vs '+(y-1),unit:isEN?'Cases':'Cazuri',count:true});
      children.push(trendChart);
    }catch(e){console.warn(e)}
    if(iaamR.bySection.length>0){try{
      var secChart=await wChartImage('bar',{labels:iaamR.bySection.slice(0,8).map(function(s){return s.key}),
        datasets:[{label:isEN?'Cases':'Cazuri',data:iaamR.bySection.slice(0,8).map(function(s){return s.val}),backgroundColor:pal('neutral',true)}]},
        {width:600,height:280,title:isEN?'HAI by ward (top 8)':'IAAM pe sectii (top 8)',unit:isEN?'Cases':'Cazuri',count:true,chartOptions:{indexAxis:'y',plugins:{legend:{display:false}}}});
      children.push(secChart);
    }catch(e){console.warn(e)}}
    showGen(isEN?'3/5 Organism and origin charts...':'3/5 Grafice germens si origini...');
    if(iaamR.byOrganism.length>0){try{
      var orgChart=await wChartImage('doughnut',{labels:iaamR.byOrganism.slice(0,7).map(function(o){return o.key}),
        datasets:[{data:iaamR.byOrganism.slice(0,7).map(function(o){return o.val}),backgroundColor:palSeriesN(7,true)}]},
        {width:500,height:280,title:isEN?'Aetiological spectrum (organisms)':'Spectru etiologic germeni'});
      children.push(orgChart);
    }catch(e){console.warn(e)}}
    if(iaamR.byOrigin.length>0){try{
      var origChart=await wChartImage('pie',{labels:iaamR.byOrigin.map(function(o){return o.key}),
        datasets:[{data:iaamR.byOrigin.map(function(o){return o.val}),backgroundColor:palSeriesN(iaamR.byOrigin.length,true)}]},
        {width:500,height:260,title:isEN?'Origin of infections':'Originea infectiilor'});
      children.push(origChart);
    }catch(e){console.warn(e)}}
    // Lista cazurilor
    children.push(wSp(80));children.push(wH2(isEN?'2. List of Cases':'2. Lista Cazurilor',WC.blue));children.push(wSp(40));
    const W=[500,800,1200,1800,1800,1400,1526];children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:[wTblHead(isEN?['#','Month','Patient','Ward','Infection type','Organism','MDR']:['#','Luna','Pacient','Sectie','Tip infectie','Germen','MDR'],W),
      ...ia.sort((a,b)=>a.month-b.month).map((r,i)=>wTblRow([String(i+1),MO[r.month-1]||'?',(r.patient||'—')+(r.classification==='infirmat'?(isEN?' (ruled out)':' (infirmat)'):''),rSec(r.section),rInf(r.iaam_category||r.infection_type),r.organism||'—',r.mdr?(isEN?'Yes':'DA'):(isEN?'No':'Nu')],W,i%2===1,r.mdr))]}));
  }
  // Benchmarks + insights
  showGen(isEN?'4/5 Benchmarks and insights...':'4/5 Benchmarks si insights...');
  // 1.0 G0-e (A20): sectiunea 3 doar cu macar o valoare de referinta; fara ea, „Observatii-cheie” devine 3
  var _bmOn=bmHasAny(iaamR.benchmarks);
  if(_bmOn){children.push(wSp(80));children.push(wH2(isEN?'3. Comparison with reference values':'3. Comparatie cu Referinte Publice',WC.blue));children.push(wSp(40));children.push(wBenchmarkPanel(iaamR.benchmarks),...(iaamR.benchmarkNote?[wP(iaamR.benchmarkNote,{before:80,size:18,italics:true})]:[]))}
  if(iaamR.insights.length>0){
    children.push(wSp(80));children.push(wH2((isEN?'4. Key Observations':'4. Observatii-cheie').replace(/^4/,_bmOn?'4':'3'),WC.blue));children.push(wSp(40));
    iaamR.insights.forEach(function(ins){children.push(wCorrelationInsight(ins.title,ins.text,ins.sev))});
  }
  showGen(isEN?'5/5 Conclusions...':'5/5 Concluzii...');
  children.push(wSp(100));children.push(wH1(isEN?'Conclusions and Recommendations':'Concluzii si Recomandari',WC.blue));children.push(wSp(40));addRecs(children,AN.iaam);
  children.push(...wSigBlock());await saveDocx(makeDoc(children,(isEN?'HAI Analysis ':'Analiza IAAM ')+y,(isEN?'HAI_Analysis_':'Analiza_IAAM_')+y),(isEN?'HAI_Analysis_':'Analiza_IAAM_')+y+'.docx');
}

// ── Registru Electronic IAAM (Excel) — Ordinul 1101/2016 ──
async function genRegistruIAAMExcel(){var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the electronic HAI register...':'Se genereaza Registrul Electronic IAAM...');
  const y=A.year,ia=(await ga('iaam')).filter(r=>r.year===y).sort((a,b)=>a.month-b.month||a.id-b.id);
  const headers=dpFoCols(isEN?['No.','Ward','Medical record no.','Age','Sex','Admission date','Detection date','Detection method','Organism identified (Yes/No)','Organism(s)','MDR resistance (Yes/No)','Resistance type','Specimen type','Infection type / Site','Origin of infection','Final classification']:['Nr. crt.','Sectia','Nr. FOCG','Varsta','Sex','Data internarii','Data depistarii',
    'Mod depistare','Germen identificat (Da/Nu)','Care germene','Rezistenta MDR (Da/Nu)','Tip rezistenta',
    'Tipul probei','Tipul infectiei / Localizarea','Originea infectiei','Clasificare finala'],2);   // 0.26 (3) - fara FO, fara coloana „Nr. FOCG”
  const rows=[headers];
  ia.forEach((r,i)=>{
    const hasGerm=r.germeni&&r.germeni.length>0;
    const germNames=hasGerm?r.germeni.map(g=>g.name).join(', '):'';
    const mdrTypes=hasGerm?r.germeni.filter(g=>g.mdr&&g.mdr!=='Nu').map(g=>g.mdr).join(', '):'';
    const probeTypes=(r.germeni||[]).map(g=>g.probe_type||'').filter(Boolean).join(', ');
    rows.push(dpFoCols([
      i+1,rSec(r.section),r.fo_number||'',(typeof ageLabel==='function'?ageLabel(r):(r.age||'')),r.sex||'',
      r.date_admission?fmtDate(r.date_admission):'',r.date_confirmed?fmtDate(r.date_confirmed):'',
      detLabel(r.detection),hasGerm?(isEN?'Yes':'Da'):(isEN?'No':'Nu'),germNames,
      r.mdr?(isEN?'Yes':'Da'):(isEN?'No':'Nu'),mdrTypes,probeTypes,
      iaamCatLabel(r.iaam_category||r.infection_type),
      r.origin?originLabel(r.origin,isEN):'',
      // v13.48 - eticheta lizibila in loc de valoarea enum bruta
      classifLabel(r)
    ],2));
  });
  const ws=XLSX.utils.aoa_to_sheet(rows);
  // Auto-width
  ws['!cols']=headers.map((_,ci)=>{let mx=10;rows.forEach(r=>{const v=String(r[ci]||'');if(v.length>mx)mx=v.length});return{wch:Math.min(mx+2,40)}});
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,isEN?'HAI Register':'Registru IAAM');
  XLSX.writeFile(wb,(isEN?'HAI_Register_':'Registru_Electronic_IAAM_')+y+'.xlsx');
  hideGen();
}

// 0.38 (P8) - editia EU: tabelul de acoperire sectie × familie din pagina principala a Autocontrolului, pe anul raportului (tot anul, toate
// structurile). 1.2 (A4): teste · NC (% conforme), ca pe pagina; ✓ toate conforme / ! cel putin un neconform / — netestat; sectiile in ordine alfabetica.
// Aceleasi functii ca pagina (_acHomeFams, _acSecCount).
async function _wAcCoverage(children,y,isEN){
  const secs=CFG.sections||[];if(!secs.length)return;
  const fams=await _acHomeFams(secs,{year:y,whole:true});
  const hdr={micro:isEN?'Microbiological Samples':'Probe Microbiologice',atp:'ATP',prot:isEN?'Protein residue':'Proteine',uv:isEN?'UV Check':'Testare UV'};
  const W=[3026,1500,1500,1500,1500];
  const grps=[['spital',isEN?'Hospital':'Spital'],['spzi',isEN?'Day Hospital':'Spitalizare de Zi'],['ambul',isEN?'Outpatient':'Ambulatoriu']];
  const rows=[wTblHead([isEN?'Section':'Sectie'].concat(fams.map(function(f){return hdr[f.k]})),W)];
  grps.forEach(function(g){
    const gl=secs.filter(function(s){return secGroupOf(s)===g[0]}).sort(function(a,b){return sn(a).localeCompare(sn(b))});if(!gl.length)return;
    rows.push(wTblRow([{text:g[1],bold:true},'','','',''],W,true));
    gl.forEach(function(s){rows.push(wTblRow([sn(s)].concat(fams.map(function(f){var c=_acSecCount(f,s.id);return c?(c.bad?'! ':c.ok?'✓ ':'')+_acCountTxt(c)+(c.n?' ('+fnd(c.pct,1)+'%)':''):'—'})),W,false))});
  });
  children.push(wSp(60));children.push(wH2(isEN?'1.1 Coverage by family — tests and non-compliant in '+y:'1.1 Acoperirea pe familii — teste si neconforme in '+y,WC.teal));children.push(wSp(40));
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:rows}));
  children.push(wP(isEN?'In the cell: tests · non-compliant (NC), with the share of compliant tests. ✓ all tests compliant · ! at least one non-compliant test · — not tested in '+y:'In celula: teste · neconforme (NC), cu procentul testelor conforme. ✓ toate testele conforme · ! cel putin un test neconform · — netestat in '+y,{size:18,italics:true}));
}
// ── Analiza Autocontrol (v12.59: extins cu ATP si UV Check) ──
async function genAnalizaAutoWord(){var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the quality control analysis...':'Se genereaza analiza autocontrol...');
  const y=A.year;
  const data=await collectAllData(y);
  const{au}=data;
  // v12.59: inclusi ATP + UV check pe langa probe microbiologice
  const atpAll=(await ga('atp')).filter(function(r){return r.year===y});   // v14.15 (CPIAAM, 0.37) ATP + proteine, separate
  const atp=atpAll.filter(function(r){return atpTestType(r)==='atp'});
  const uv=(await ga('uvcheck')).filter(function(r){return r.year===y});
  const AN=runAllAnalysis(data);
  const c=au.filter(function(p){return p.result==='conform'}).length;
  const atpC=atp.filter(function(r){return atpVerdict(r)==='conform'}).length;
  const prot=atpStats(atpAll,'protein');   // v14.15 testele rapide de proteine, separat
  const uvP=uv.filter(function(r){return r.result==='pass'}).length;
  const children=[...wCover(isEN?'Quality Control Analysis':'Analiza Autocontrol',(isEN?'Microbiological, ATP, protein residue, UV — ':'Microbiologic, ATP, proteine, UV — ')+y,WC.teal)];

  // 1. Sumar general (toate cele 3 tipuri)
  children.push(wH1(isEN?'1. General Summary — All Types of Quality Control':'1. Sumar General — Toate Tipurile de Autocontrol',WC.teal));children.push(wSp(40));
  var WS=[3800,1100,1100,1100,2226];
  children.push(new Table({width:{size:9326,type:WidthType.DXA},columnWidths:WS,rows:[
    wTblHead(isEN?['QC type','Total','Compliant','Non-compl.','Compliance']:['Tip autocontrol','Total','Conforme','Neconf.','Conformitate'],WS),
    wTblRow([isEN?'Microbiological':'Microbiologic',String(au.length),String(c),String(au.length-c),au.length>0?fp(c,au.length):'—'],WS,false,au.length-c>0),
    wTblRow([isEN?'ATP (bioluminescence)':'ATP (bioluminescenta)',String(atp.length),String(atpC),String(atp.length-atpC),atp.length>0?fp(atpC,atp.length):'—'],WS,true,atp.length-atpC>0),
    _wProtRow(isEN?'Protein residue tests':'Teste rapide de proteine',prot,WS,false),
    wTblRow([isEN?'UV Check (fluorescent marker)':'UV Check (marker fluorescent)',String(uv.length),String(uvP),String(uv.length-uvP),uv.length>0?fp(uvP,uv.length):'—'],WS,false,uv.length-uvP>0)
    // 0.38 (P8) / 0.39 R (CPIAAM 14.26) - fara rand TOTAL in ambele editii: metodele masoara lucruri diferite (UFC, RLU, treapta kitului,
    // marker UV) si nu se aduna intr-o conformitate; totalul repeta cifra probelor microbiologice si ascundea ATP-ul si UV-ul
  ]}));
  await _wAcCoverage(children,y,isEN);   // 0.38 (P8) - acoperirea pe familii, tabelul paginii principale

  // 2. Autocontrol Microbiologic (structura existenta)
  children.push(wSp(80));children.push(wH1(isEN?'2. Microbiological Quality Control':'2. Autocontrol Microbiologic',WC.teal));children.push(wSp(40));
  var _appCombos=getApplicableCombinations(CFG.probe_types||[],CFG.sections||[]);
  var _totalCombos=(CFG.probe_types||[]).length*(CFG.sections||[]).length;
  if(_appCombos<_totalCombos){children.push(wP(isEN?'Monitored combinations: '+_appCombos+' of '+_totalCombos+' possible (according to the applicable samples configured per ward).':'Combinatii monitorizate: '+_appCombos+' din '+_totalCombos+' posibile (conform configurarii probelor aplicabile per sectie).'))}
  addNarrative(children,AN.auto);
  children.push(wSp(60));children.push(wH2(isEN?'2.1 By Sample Type':'2.1 Pe Tipuri de Probe',WC.teal));children.push(wSp(40));
  const abt={};au.forEach(function(r){const pn=rProbe(r.probe_type);if(!abt[pn])abt[pn]={t:0,nc:0};abt[pn].t++;if(r.result==='neconform')abt[pn].nc++});
  const W=[3200,1200,1200,1200,2226];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:[
    wTblHead((isEN?['Sample type','Total','Compliant','Non-compl.','Compliance']:['Tip proba','Total','Conforme','Neconf.','Conformitate']),W),
    ...Object.entries(abt).sort(function(a,b){return b[1].t-a[1].t}).map(function(e,i){var t=e[0],d=e[1];return wTblRow([t,String(d.t),String(d.t-d.nc),String(d.nc),fp(d.t-d.nc,d.t)],W,i%2===1,d.nc>0)}),
    wTblRow([{text:'TOTAL',bold:true},{text:String(au.length),bold:true},{text:String(c),bold:true},{text:String(au.length-c),bold:true},{text:fp(c,au.length),bold:true}],W)
  ]}));

  // 3. ATP (bioluminescenta) — v12.59
  children.push(wSp(80));children.push(wH1(isEN?'3. ATP Quality Control and Protein Residue Tests':'3. Autocontrol ATP si teste rapide de proteine',WC.teal));children.push(wSp(40));
  if(atp.length===0){
    children.push(wP(isEN?'No ATP measurements were performed in '+y+'. ATP (adenosine triphosphate) testing assesses biological residues on surfaces after cleaning, measured in RLU (Relative Light Units). The method complements microbiological quality control with instant results, useful for rapid checks in critical areas (operating theatre, ICU, food service).':'In anul '+y+' nu au fost efectuate masuratori ATP. ATP (Adenozin Trifosfat) evalueaza reziduurile biologice pe suprafete dupa curatare, masurat in RLU (Relative Light Units). Metoda completeaza autocontrolul microbiologic prin rezultate instant, utile pentru verificare rapida in zone critice (Bloc Operator, ATI, Alimentar).'));
    children.push(wP(isEN?'Recommendation: gradually introduce ATP measurements in critical areas.':'Recomandare: introducerea progresiva a masuratorilor ATP in zonele critice.',{italic:true}));
  } else {
    children.push(wP(isEN?'The ATP method quantifies biological residues on surfaces (RLU). Result: compliant if RLU ≤ the threshold configured for the surface type.':'Metoda ATP cuantifica reziduurile biologice pe suprafete (RLU). Rezultat: conform daca RLU ≤ prag configurat pentru tipul de suprafata.'));
    var bySurf={};
    atp.forEach(function(r){var sName=(typeof getAtpSurfaceName==='function')?getAtpSurfaceName(r.surface_type):(r.surface_type||'—');if(!bySurf[sName])bySurf[sName]={t:0,nc:0};bySurf[sName].t++;if(atpVerdict(r)==='neconform')bySurf[sName].nc++});
    children.push(wH2(isEN?'3.1 By Surface Type':'3.1 Pe Tipuri de Suprafete',WC.teal));
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:[
      wTblHead((isEN?['Surface type','Total','Compliant','Non-compl.','Compliance']:['Tip suprafata','Total','Conforme','Neconf.','Conformitate']),W),
      ...Object.entries(bySurf).sort(function(a,b){return b[1].t-a[1].t}).map(function(e,i){var s=e[0],d=e[1];return wTblRow([s,String(d.t),String(d.t-d.nc),String(d.nc),fp(d.t-d.nc,d.t)],W,i%2===1,d.nc>0)}),
      wTblRow([{text:'TOTAL',bold:true},{text:String(atp.length),bold:true},{text:String(atpC),bold:true},{text:String(atp.length-atpC),bold:true},{text:fp(atpC,atp.length),bold:true}],W)
    ]}));
    // Repetitii (daca exista)
    var withRepeat=atp.filter(atpHasRepeat);
    if(withRepeat.length>0){
      var repConf=withRepeat.filter(function(r){return atpVerdict(r,true)==='conform'}).length;
      children.push(wSp(40));
      children.push(wP(isEN?'Samples re-measured after re-cleaning: '+withRepeat.length+' ('+repConf+' compliant on repeat, recovery rate: '+fp(repConf,withRepeat.length)+')':'Probe cu re-masurare dupa re-curatare: '+withRepeat.length+' ('+repConf+' conforme la repetitie, rata recuperare: '+fp(repConf,withRepeat.length)+')'));
    }
  }

  // 3.2 Teste rapide de proteine — v14.15 (CPIAAM, 0.37)
  children.push(wSp(60));children.push(wH2(isEN?'3.2 Protein residue tests (colorimetric)':'3.2 Teste rapide de proteine (colorimetric)',WC.teal));children.push(wSp(40));
  if(prot.n===0){
    children.push(wP(isEN?'No protein residue tests were performed in '+y+'.':'In anul '+y+' nu au fost efectuate teste rapide de proteine.',{italic:true}));
  } else {
    children.push(wP(isEN?'The protein residue test (colorimetric swab) shows the protein residues left on the surface after cleaning. '+atpProtScaleText(true)+' It checks cleaning, not disinfection, and does not replace microbiological samples.':'Testul de proteine (colorimetric, pe tampon) arata reziduurile proteice ramase pe suprafata dupa curatare. '+atpProtScaleText(false)+' Masoara curatenia, nu dezinfectia, si nu inlocuieste probele microbiologice.'));   // 0.37 (E): editia EU, dupa setare
    children.push(_wProtSurfTable(prot,W,isEN));
    children.push(wSp(40));_wProtPush(children,_wProtNote(prot,true,isEN));
  }

  // 4. UV Check — v12.59
  children.push(wSp(80));children.push(wH1(isEN?'4. UV Check (Cleaning Effectiveness)':'4. Verificare UV (Eficacitate Curatenie)',WC.teal));children.push(wSp(40));
  if(uv.length===0){
    children.push(wP(isEN?'No UV checks were performed in '+y+'. The UV check uses invisible fluorescent markers that are applied before cleaning and inspected afterwards under UV light. Pass = the marker was removed (effective cleaning); Fail = the marker is still visible (inadequate cleaning).':'In anul '+y+' nu au fost efectuate verificari UV. Verificarea UV utilizeaza markeri fluorescenti invizibili care se aplica inainte de curatenie si se inspecteaza ulterior sub lumina UV. Pass = markerul a fost indepartat (curatenie eficace); Fail = marker inca vizibil (curatenie deficitara).'));
    children.push(wP(isEN?'Recommendation: gradually introduce UV checks to assess the quality of manual cleaning, especially in risk areas (operating theatre, post-operative rooms).':'Recomandare: introducerea progresiva a verificarilor UV pentru evaluarea calitatii curatarii manuale, in special in zone cu risc (Bloc Operator, saloane post-operatorii).',{italic:true}));
  } else {
    children.push(wP(isEN?'The UV check assesses the effectiveness of manual cleaning with fluorescent markers: Pass = marker removed, Fail = marker still visible.':'Verificarea UV evalueaza eficacitatea curatarii manuale prin markeri fluorescenti: Pass = marker indepartat, Fail = marker inca vizibil.'));
    var bySec={};
    uv.forEach(function(r){var sName=rSec(r.section)||'—';if(!bySec[sName])bySec[sName]={t:0,f:0};bySec[sName].t++;if(r.result==='fail')bySec[sName].f++});
    children.push(wH2(isEN?'4.1 By Ward':'4.1 Pe Sectii',WC.teal));
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:[
      wTblHead((isEN?['Ward','Total','Pass','Fail','Pass rate']:['Sectia','Total','Conforme','Neconforme','% conforme']),W),
      ...Object.entries(bySec).sort(function(a,b){return b[1].t-a[1].t}).map(function(e,i){var s=e[0],d=e[1];return wTblRow([s,String(d.t),String(d.t-d.f),String(d.f),fp(d.t-d.f,d.t)],W,i%2===1,d.f>0)}),
      wTblRow([{text:'TOTAL',bold:true},{text:String(uv.length),bold:true},{text:String(uvP),bold:true},{text:String(uv.length-uvP),bold:true},{text:fp(uvP,uv.length),bold:true}],W)
    ]}));
  }

  // 5. Concluzii si Recomandari
  children.push(wSp(100));children.push(wH1(isEN?'5. Conclusions and Recommendations':'5. Concluzii si Recomandari',WC.teal));children.push(wSp(40));
  addRecs(children,AN.auto);
  if(atp.length>0)children.push(wP(isEN?'ATP quality control: overall compliance '+fp(atpC,atp.length)+'. Maintain the current frequency to validate the effectiveness of cleaning procedures in critical areas.':'Autocontrol ATP: conformitate globala '+fp(atpC,atp.length)+'. Mentinerea frecventei actuale pentru validarea eficientei procedurilor de curatare in zonele critice.'));
  if(prot.n>0)children.push(wP(isEN?'Protein residue tests: compliance '+fp(prot.conf,prot.n)+(prot.caution?' (of which trace (borderline) '+prot.caution+')':'')+'. Surfaces with a non-compliant result are re-cleaned and retested.':'Teste rapide de proteine: conformitate '+fp(prot.conf,prot.n)+(prot.caution?' (din care atentie '+prot.caution+')':'')+'. Suprafetele cu rezultat neconform se recurata si se retesteaza.'));
  if(uv.length>0)children.push(wP(isEN?'UV checks: pass rate '+fp(uvP,uv.length)+'. Continue testing to monitor adherence to cleaning protocols.':'Verificari UV: rata trecere '+fp(uvP,uv.length)+'. Continuarea testarilor pentru monitorizarea aderarii la protocoale de curatenie.'));

  children.push(...wSigBlock());
  await saveDocx(makeDoc(children,(isEN?'Quality Control Analysis ':'Analiza Autocontrol ')+y,(isEN?'QC_Analysis_':'Analiza_Autocontrol_')+y),(isEN?'QC_Analysis_':'Analiza_Autocontrol_')+y+'.docx');
}

// ── Analiza Deseuri ──
// v12.80 — Analiza Deseuri cu grafice (stacked bar coduri + line indicator + benchmark)
async function genAnalizaDesWord(){var isEN=CFG.lang==='en';
  showGen(isEN?'1/3 Collecting waste data...':'1/3 Colectez deseuri...');const y=A.year,data=await collectAllData(y);const{de}=data;const AN=runAllAnalysis(data);const byM={};de.forEach(r=>{byM[r.month]=r});
  const children=[...wCover(isEN?'Medical Waste Analysis':'Analiza Deseuri Medicale',(isEN?'Waste Management — ':'Managementul Deseurilor — ')+y,WC.amber)];
  children.push(wH1(isEN?'1. Overview':'1. Situatia Generala',WC.amber));children.push(wSp(40));addNarrative(children,AN.deseuri);
  // v12.80: grafice
  showGen(isEN?'2/3 Charts...':'2/3 Grafice...');
  if(de.length>0){
    // Stacked bar monthly per cod
    try{
      var datasets=[];
      // v0.12 - si codurile dezactivate, cand au cantitati in perioada (graficul pastreaza doar seriile cu tot>0)
      (CFG.waste_codes||[]).forEach(function(w,wi){
        var data=[];var tot=0;
        MO.forEach(function(_,mi){var v=+(byM[mi+1]&&byM[mi+1][w.id])||0;data.push(Math.round(v*10)/10);tot+=v});
        if(tot>0)datasets.push({label:w.code,data:data,backgroundColor:palSeriesN(wi+1,true)[wi]});
      });
      if(datasets.length>0){
        var stackChart=await wChartImage('bar',{labels:MO,datasets:datasets},
          {width:620,height:300,title:isEN?'Monthly waste by code (stacked)':'Distributie lunara deseuri pe coduri (stacked)',unit:'kg',chartOptions:{scales:{x:{stacked:true},y:{stacked:true,beginAtZero:true}},plugins:{legend:{labels:{font:{size:PAL_FONT.small}}}}}});
        children.push(stackChart);
      }
    }catch(e){console.warn(e)}
    // Line indicator kg/om-zi lunar (daca avem om-zile)
    try{
      var ha=await getHospitalActivity(y);
      var indicatorSeries=MO.map(function(_,mi){
        var omZ=ha.months[mi]&&ha.months[mi].omzile?+ha.months[mi].omzile:0;
        if(!omZ)return null;
        var kg=0;(CFG.waste_codes||[]).forEach(function(w){kg+=+(byM[mi+1]&&byM[mi+1][w.id])||0});
        return Math.round(kg/omZ*1000*100)/100;   // 1.0 G0-c (N9): kg / 1000 zile-pacient, ca in rest
      }).filter(function(v){return v!=null});
      if(indicatorSeries.length>=3){
        var indChart=await wChartImage('line',{labels:MO.slice(0,indicatorSeries.length),
          datasets:[{label:isEN?'kg/1000 patient-days':'kg/1000 zile-pat',data:indicatorSeries,borderColor:pal('neutral',true),backgroundColor:palA(pal('neutral',true),.15),fill:true,tension:0,pointRadius:3}]},
          {width:620,height:260,title:isEN?'Efficiency indicator: kg waste / 1000 patient-days (monthly)':'Indicator eficienta: kg deseuri / 1000 zile-pat (lunar)',unit:isEN?'kg/1000 patient-days':'kg/1000 zile-pat'});
        children.push(indChart);
      }
    }catch(e){console.warn(e)}
  }
  // Tabel lunar detaliat (existent)
  children.push(wSp(80));children.push(wH2(isEN?'2. Monthly Trend (detail)':'2. Evolutie Lunara (detaliu)',WC.amber));children.push(wSp(40));
  const WD=[2400];MO.forEach(()=>WD.push(480));WD.push(826);const desRows=[];
  CFG.waste_codes.forEach((w,wi)=>{const cells=[w.code];let tot=0;MO.forEach((_,mi)=>{const v=+(byM[mi+1]?.[w.id])||0;tot+=v;cells.push(v>0?fnr(v,1):'')});cells.push(fnr(tot,1));   /* 1.0 G0-c (N9): fnr, separatorul de mii */if(w.active===false&&!(tot>0))return;/* 0.20 (R2 §1.10; CPIAAM 14.1) cod inactiv fara date: fara rand gol */desRows.push(wTblRow(cells,WD,wi%2===1))});
  children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WD,rows:[wTblHead([isEN?'Code':'Cod',...MO,'TOTAL'],WD),...desRows]}));
  // Benchmark kg/om-zi
  try{
    // 1.0 G0-e (A20, C21): sectiunea doar cu o valoare de referinta; eticheta e indicatorul, fara „Indicator:” in coloana Indicator
    var _wbR=wasteRates(de,await getHospitalActivity(y),y);   // 1.2: lunile cu cantitati si zile-pacient
    var _wbm=_wbR.perDay!==null?[{label:isEN?'kg waste / patient-day':'Indicator kg deseuri / om-zi',userValue:Math.round(_wbR.perDay*100)/100,userUnit:isEN?'kg/patient-day':'kg/om-zi',bmKey:['deseuri','kg_per_patient_day']}]:[];
    if(bmHasAny(_wbm)){
      children.push(wSp(60));children.push(wH2(isEN?'3. Comparison with reference values':'3. Comparatie cu Referinte',WC.amber));children.push(wSp(40));
      children.push(wBenchmarkPanel(_wbm));
    }
  }catch(e){}
  showGen(isEN?'3/3 Conclusions...':'3/3 Concluzii...');
  children.push(wSp(100));children.push(wH1(isEN?'Conclusions and Recommendations':'Concluzii si Recomandari',WC.amber));children.push(wSp(40));addRecs(children,AN.deseuri);
  children.push(...wSigBlock());await saveDocx(makeDoc(children,(isEN?'Waste Analysis ':'Analiza Deseuri ')+y,(isEN?'Waste_Analysis_':'Analiza_Deseuri_')+y),(isEN?'Waste_Analysis_':'Analiza_Deseuri_')+y+'.docx');
}

// ── Raport Trimestrial ──
// 0.43 (T2, D1–D3 ale userului; INVESTIGATIE_0.43.md §2.3) - raportul trimestrial pe structura PV-ului anual: fiecare sectiune context → tabel →
// concluzie (fraza din runAllAnalysis pe perioada), comparatia pe doua axe (trimestrul anterior, acelasi trimestru al anului trecut), masurile
// din recomandarile analizelor cu responsabilul si termenul goale (D2), concluziile numerotate, graficele inainte de semnaturi (D3). Cu bifa
// „ca proces-verbal de sedinta” (D1) acelasi continut intra in scheletul PV (_pvSkeleton), cel al PV-ului anual. Datele: collectAllData(an,{m1,m2}).
// 0.43 (T3) - o functie pe sectiune, parametrizata pe perioada (trimestru sau an, _rpData): aceleasi functii scriu raportul trimestrial, PV-ul
// anual (_rpBody + _rpMeasures + _rpConclusions + _rpAgenda + _rpCharts) si sectiunile noi ale Raportului Anual. Textul trimestrial ramane cel de la T2.
function _tqTrend(isEN,curr,prev,inverse){if(prev===null||prev===undefined||prev==='—'||curr==='—'||curr===null||curr===undefined)return '—';var d=curr-prev;var pct=prev>0?Math.abs(d/prev*100):(d!==0?100:0);if(pct<2)return isEN?'unchanged':'neschimbat';   /* v13.96 (G-59) de la 0 la N nu e „=" */if(inverse)return d>0?(isEN?'increasing — unfavourable':'in crestere — nefavorabil'):(isEN?'decreasing — favourable':'in scadere — favorabil');return d>0?(isEN?'increasing':'in crestere'):(isEN?'decreasing':'in scadere')}
function _tqDelta(c,p,dec){if(p===null||p===undefined||c===null||c===undefined)return '—';dec=dec||0;var k=Math.pow(10,dec);var d=Math.round((c-p)*k)/k;if(d===0)return '0';return (d>0?'+':'')+fnd(d,dec)}   /* v0.7 - rotunjit: 0,47-0,54 dadea -0.07000000000000006 */
// Comparatia a doua perioade (dupa 1.3; pana la 1.3 cazurile tuturor lunilor se imparteau la zilele-pacient ale lunilor introduse, iar totalurile
// comparau noua luni cu douasprezece). Fiecare indicator se compara pe lunile in care AMBELE perioade au datele lui, iar lunile se spun sub tabel:
// om-zilele si rata IAAM pe lunile cu zile-pacient, DDD / 100 pe lunile cu consum si zile-pacient, deseurile pe lunile cu cantitati, cazurile IAAM pe
// lunile cu zile-pacient ale perioadei raportului (fara ele, pana la ultima luna cu cazuri), ca fraza din capitolul 2 (_iaCmp, analysis.js), iar probele,
// auditurile si instruirile pe lunile in care registrul lor e folosit: o luna fara niciun audit in mijloc e un 0, nu o lipsa. Un registru incepe in
// trimestrul primei lui inregistrari (regStart, helpers.js).
// cur, ref = {y, ms}: anul si lunile; trimestrul anterior are alte luni, deci acolo fiecare perioada ramane pe lunile ei, iar totalurile se compara doar
// pe acelasi numar de luni (n = false: Delta si Tendinta „—”). Intoarce {rows: {cheie: {c, p, n, cm, pm}}, has: perioada ref are date}; null = „—”.
async function _tqCompare(cur,ref){
  var same=cur.ms.join()===ref.ms.join(),S={},st=['iaam','autocontrol','deseuri','atb_consum','audits','trainings'],now=new Date(),lim=now.getFullYear()*12+now.getMonth()+1,first={},last={};
  // luna unei inregistrari; un audit are luna datei lui (_cadMonths ii da tot trimestrul, deci intr-un trimestru neterminat n-ar intra deloc)
  var mon=function(s,r){var d=s==='audits'&&r.date?parseDate(r.date):null;return d?[d.getMonth()+1]:_cadMonths(s,r)};
  for(var s of st){S[s]=await ga(s);last[s]=0;
    first[s]=regStart(S[s],function(r){var ms=mon(s,r);return ms&&ms.length?[+_cadYear(s,r),ms[0]]:null});
    S[s].forEach(function(r){var ms=mon(s,r),y=+_cadYear(s,r);if(!ms||!ms.length||!y||y*12+ms[0]>lim)return;   // o inregistrare cu data in viitor nu deschide luni
      var b=Math.min(y*12+ms[ms.length-1],lim);if(b>last[s])last[s]=b})}
  var P=[cur,ref],H=[await getHospitalActivity(cur.y),await getHospitalActivity(ref.y)],
    pdm=function(i,m){return ((H[i].months||[])[m-1]||{}).omzile},pd=function(i,m){return +pdm(i,m)||0},hasPd=function(i,m){return _haEntered(pdm(i,m))},kgR=function(r){return (CFG.waste_codes||[]).reduce(function(a,w){return a+(+r[w.id]||0)},0)},
    sum=function(L,f){return L.reduce(function(a,x){return a+f(x)},0)},pick=function(s,i,ms){return S[s].filter(function(r){var L=+_cadYear(s,r)===P[i].y?mon(s,r):null;return !!L&&L.length>0&&L.every(function(m){return ms.indexOf(m)>=0})})},
    W=P.map(function(x){var o={};S.deseuri.forEach(function(r){if(+r.year===x.y)o[+r.month]=(o[+r.month]||0)+kgR(r)});return o}),
    D=[await dddPeriod(S.atb_consum,cur.y,'',cur.ms),await dddPeriod(S.atb_consum,ref.y,'',ref.ms)];
  // lunile unui indicator pe cele doua parti; in acelasi trimestru / an doar cele comune
  var months=function(ok){var L=P.map(function(x,i){return x.ms.filter(function(m){return ok(i,m)})}),both=L[0].filter(function(m){return L[1].indexOf(m)>=0});
    return {own:L[0],m:same?(both.length?[both,both]:L[0].length?[L[0],[]]:[[],L[1]]):L}};   // nicio luna comuna: cifra raportului (sau, fara ea, a anului trecut), fara diferenta
  var R={},put=function(k,M,f,rate){var c=M[0].length?f(0,M[0]):null,p=M[1].length?f(1,M[1]):null;R[k]={c:c,p:p,cm:M[0],pm:M[1],n:c!==null&&p!==null&&(!!rate||M[0].length===M[1].length)}};
  var mP=months(hasPd),mW=months(function(i,m){return W[i][m]>0}),mD=months(function(i,m){return D[i].months.indexOf(m)>=0}),
    dense=Math.max.apply(null,['iaam','autocontrol','deseuri','atb_consum'].map(function(s){return last[s]}).concat(P.map(function(x,i){return x.ms.reduce(function(a,m){return hasPd(i,m)?Math.max(a,Math.min(x.y*12+m,lim)):a},0)}))),
    // auditurile si instruirile sunt rare: o luna fara ele e un 0 cat timp registrele lunare merg; probele, pana la ultima luna cu probe
    use=function(s){var e=s==='autocontrol'?last[s]:Math.max(last[s],dense);return months(function(i,m){var k=P[i].y*12+m;return first[s]!==null&&k>=first[s]&&k<=e}).m},ia=function(i,ms){return iaamRateCases(pick('iaam',i,ms)).length},
    kept=S.iaam.some(function(r){return +r.year===ref.y});   // un registru IAAM gol in anul de comparatie nu inseamna 0 cazuri
  put('omz',mP.m,function(i,ms){return sum(ms,function(m){return pd(i,m)})});
  var inIa=function(i,m){var k=P[i].y*12+m;return first.iaam!==null&&k>=first.iaam&&(hasP[same?0:i]?hasPd(same?0:i,m):k<=last.iaam)},hasP=P.map(function(x,i){return x.ms.some(function(m){return hasPd(i,m)})});
  var mI=months(inIa).m,mR=months(function(i,m){return inIa(i,m)&&hasPd(i,m)}).m;
  put('cases',[mI[0],kept?mI[1]:[]],ia);
  put('rate',[mR[0],kept?mR[1]:[]],function(i,ms){var z=sum(ms,function(m){return pd(i,m)});return z>0?ia(i,ms)/z*1000:null},true);
  var mA=use('autocontrol'),au=function(i,ms){return pick('autocontrol',i,ms)};
  put('au',mA,function(i,ms){return au(i,ms).length});
  put('conf',mA,function(i,ms){var L=au(i,ms);return L.length?L.filter(function(r){return r.result==='conform'}).length/L.length*100:null},true);
  put('des',mW.m,function(i,ms){return sum(ms,function(m){return W[i][m]})});
  put('dddRate',mD.m,function(i,ms){var o={pd:sum(ms,function(m){return pd(i,m)}),months:ms};return dddRateOn(S.atb_consum.filter(function(r){return +r.year===P[i].y}),o)},true);
  put('audits',use('audits'),function(i,ms){return pick('audits',i,ms).length});
  put('trainings',use('trainings'),function(i,ms){return pick('trainings',i,ms).length});
  return {rows:R,same:same,cur:cur,ref:ref,has:ref.ms.some(function(m){return pd(1,m)>0})||st.some(function(s){return pick(s,1,ref.ms).length>0})};
}
// randurile tabelului de comparatie: cheia, eticheta, zecimalele, inverse (in crestere = nefavorabil), formatul
function _tqCmpRows(isEN){
  var I=function(v){return fn(Math.round(v))},D2=function(v){return fnd(v,2)},P0=function(v){return fnd(v,0)+' %'};
  return [['omz',isEN?'Patient-days':'Om-zile spitalizare',0,false,I],['cases',isEN?'HAI cases':'Cazuri IAAM',0,true,I],['rate',isEN?'HAI rate ‰':'Rata IAAM ‰',2,true,D2],
    ['au',isEN?'QC samples':'Probe autocontrol',0,false,I],['conf',isEN?'% QC compliance':'% conformitate auto',0,false,P0],['des',isEN?'Total waste (kg)':'Deseuri totale (kg)',0,true,I],
    ['dddRate',isEN?'DDD/100 patient-days':'DDD/100 zile-pat',2,true,D2],['audits',isEN?'Audits performed':'Audituri efectuate',0,false,I],['trainings',isEN?'Training sessions':'Sesiuni instruire',0,false,I]];
}
// tabelul de comparatie pe o axa: Indicator | perioada de comparatie | perioada raportului | Delta | Tendinta
function _tqCmpTable(isEN,X,labRef,labCur){
  var W=[3000,1500,1500,1000,2026];
  return new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:[wTblHead(['Indicator',labRef,labCur,'Delta',isEN?'Trend':'Tendinta'],W)].concat(_tqCmpRows(isEN).map(function(q,i){
    var x=X.rows[q[0]],k=Math.pow(10,q[2]),r=function(v){return Math.round(v*k)/k},f=function(v){return v===null?'—':q[4](v)};   // delta pe valorile afisate (rotunjite), ca la 0.7
    return wTblRow([q[1],f(x.p),f(x.c),x.n&&x.c!==null&&x.p!==null?_tqDelta(r(x.c),r(x.p),q[2]):'—',x.n?_tqTrend(isEN,x.c,x.p,q[3]):'—'],W,i%2===1)}))});
}
// lunile comparate: {labR, labC: ' (ian–sep)' cand toate randurile sunt pe aceleasi luni, altele decat perioada intreaga (intra in antetul coloanei), notes: frazele de sub
// tabel cand randurile au luni diferite}. full = lunile perioadei raportului, labRef / labCur = etichetele fara luni.
function _tqCmpMonths(X,isEN,fullC,fullR,labRef,labCur){
  var Q=_tqCmpRows(isEN),nm=function(k){return Q.find(function(q){return q[0]===k})[1]},notes=[],join=function(L){return L.join(', ')};
  var grp=function(side,full,keys){var o=[],by={};keys.forEach(function(k){var ms=X.rows[k][side];if(!ms.length||ms.length===full.length)return;var l=haMonthsLabel(ms);if(!by[l]){by[l]=[];o.push(l)}by[l].push(nm(k))});
    return o.map(function(l){return join(by[l])+' — '+l}).join('; ')};
  var all=Q.map(function(q){return q[0]}),cmp=all.filter(function(k){return X.rows[k].c!==null&&X.rows[k].p!==null}),no=all.filter(function(k){return X.rows[k].c!==null&&X.rows[k].p===null}),nc=all.filter(function(k){return X.rows[k].c===null&&X.rows[k].p!==null});
  // o parte fara nicio data: spusa sub tabel, pe ambele axe
  var miss=function(){if(no.length&&X.has)notes.push((isEN?'No data to compare with in '+labRef+': ':'Fara date de comparatie in '+labRef+': ')+join(no.map(nm))+'.');
    if(nc.length)notes.push((isEN?'No data in '+labCur+', so not compared: ':'Fara date in '+labCur+', deci fara comparatie: ')+join(nc.map(nm))+'.')};
  if(X.same){
    var ls=cmp.map(function(k){return haMonthsLabel(X.rows[k].cm)}),one=ls.length&&ls.every(function(l){return l===ls[0]})&&X.rows[cmp[0]].cm.length<fullC.length&&!no.length&&!nc.length;
    if(one)return {labR:' ('+ls[0]+')',labC:' ('+ls[0]+')',notes:notes};
    var g=grp('cm',fullC,cmp);
    if(g)notes.push((isEN?'Months with data in both years, the only ones compared: ':'Lunile cu date in ambii ani, singurele comparate: ')+g+'.');
    miss();
    return {labR:'',labC:'',notes:notes};
  }
  var labs=[['pm','p',fullR,labRef],['cm','c',fullC,labCur]].map(function(z){var keys=all.filter(function(k){return X.rows[k][z[1]]!==null}),ls=keys.map(function(k){return haMonthsLabel(X.rows[k][z[0]])});
    if(ls.length&&X.rows[keys[0]][z[0]].length<z[2].length&&ls.every(function(l){return l===ls[0]}))return ' ('+ls[0]+')';
    var g=grp(z[0],z[2],keys);if(g)notes.push((isEN?'Months with data in '+z[3]+': ':'Lunile cu date din '+z[3]+': ')+g+'.');return ''});
  if(all.some(function(k){var x=X.rows[k];return x.c!==null&&x.p!==null&&!x.n}))notes.push(isEN?'Totals over a different number of months are not compared (“—”); rates are.':'Totalurile pe un numar diferit de luni nu se compara („—”); ratele da.');
  miss();
  return {labR:labs[0],labC:labs[1],notes:notes};
}
// ── datele unei perioade (trimestru q sau anul intreg) si etichetele ei ──
async function _rpData(y,m1,m2){var isEN=CFG.lang==='en';
  var R={isEN:isEN,y:y,m1:m1,m2:m2,year:m1===1&&m2===12};
  var qL={1:'I',2:'II',3:'III',4:'IV'};
  R.q=R.year?0:(m2-m1===2&&m1%3===1?(m1+2)/3:0);R.qR=qL[R.q]||'';
  R.months=[];for(var m=m1;m<=m2;m++)R.months.push(m);
  R.d=await collectAllData(y,{m1:m1,m2:m2});
  R.plan=await planStage(y,m1,m2);R.planNext=m2===12&&(await ga('ipc_registry')).some(function(x){return x.kind==='plan_ipc'&&+x.year===y+1});   // planul anual (plan_date.js): stadiul si planul urmator
  R.AN=runAllAnalysis(R.d);
  var lm=yearLastMonth(y);R.lm=lm;R.meC=lm>=m1?Math.min(m2,lm):m2;
  R.pp=R.d.pPrev;
  R.ia=R.d.ia;R.iaC=iaamRateCases(R.ia);R.au=R.d.au;R.de=R.d.de;R.bi=R.d.bi;R.atb=R.d.atb;R.audits=R.d.audits;R.trainings=R.d.trainings;
  // etichetele: trimestru „TII 2026” / „Q2 2026”; an „2026”
  R.QL=R.year?String(y):(isEN?'Q'+R.q:'T'+R.qR);R.QLY=R.year?String(y):R.QL+' '+y;
  R.inPer=R.year?(isEN?'in '+y:'in anul '+y):(isEN?'in Q'+R.q:'in trimestrul '+R.qR);
  R.forPer=R.year?(isEN?'for '+y:'pentru anul '+y):(isEN?'for Q'+R.q:'pentru trimestrul '+R.qR);
  var prevQ=R.q>1?R.q-1:4,prevY=R.q>1?y:y-1;R.prevQ=prevQ;R.prevY=prevY;
  R.labPrev=R.year?String(y-1):(isEN?'Q'+prevQ:'T'+qL[prevQ])+' '+prevY;
  R.labLY=R.year?String(y-1)+(R.meC<m2?' ('+periodLabel(m1,R.meC)+')':''):(isEN?'Q'+R.q:'T'+R.qR)+' '+(y-1)+(R.meC<m2?' ('+periodLabel(m1,R.meC)+')':'');
  // activitatea
  R.omZ=R.d.omZile;R.ext=await getExternatiForPeriod(y,m1,m2);R.ha=await getHospitalActivity(y);
  var ps=0,pc=0;for(var mi=m1-1;mi<m2;mi++){var mo=R.ha.months[mi];if(mo&&mo.paturi_medii){ps+=+mo.paturi_medii;pc++}}
  R.pc=pc;R.avgPaturi=pc>0?Math.round(ps/pc*10)/10:getTotalWeightedBeds(y);
  // 1.4 - ocuparea: om-zilele / paturile acelorasi luni (luna fara paturi introduse = media perioadei), doar lunile cu om-zile introduse, la an si la
  // trimestru; pana atunci trimestrul se impartea mereu la trei luni, deci unul inceput iesea cu ocuparea la o treime
  var _mZ=R.months.map(function(m){return R.ha.months[m-1]}).filter(function(mo){return mo&&_haEntered(mo.omzile)});
  var _bd=_mZ.reduce(function(a,mo){return a+(+mo.paturi_medii||R.avgPaturi||0)*30.44},0);
  R.gradUtil=_bd>0&&R.omZ>0?Math.round(R.omZ/_bd*100):null;   // v13.96 (G-59) fara numitor „—"
  // durata medie: doar lunile cu amandoua cifrele (externarile introduse inaintea om-zilelor scurtau sederea)
  var _mS=_mZ.filter(function(mo){return _haEntered(mo.externati)}),_sm=function(k){return _mS.reduce(function(a,mo){return a+(+mo[k]||0)},0)};
  // cand lunile nu au toate cifrele, randurile tabelului nu se impart unul la altul: documentul spune pe ce luni s-a calculat
  var _has=function(k){return R.months.filter(function(m){var mo=R.ha.months[m-1];return mo&&(k==='paturi_medii'?+mo[k]>0:_haEntered(mo[k]))})},_kz=_has('omzile').join(),_kb=_has('paturi_medii').join();
  R.actMix=_has('externati').join()!==_kz||(_kb!==''&&_kb!==_kz)?{occ:_has('omzile'),los:_has('omzile').filter(function(m){return _haEntered(R.ha.months[m-1].externati)})}:null;
  R.dms=_sm('externati')>0&&_sm('omzile')>0?Math.round(_sm('omzile')/_sm('externati')*10)/10:null;
  R.iaamRate=R.omZ>0?(iaamRateCases(R.d.iaR||R.ia).length/R.omZ*1000):null;   // cazurile lunilor cu zile-pacient (haPeriod), ca in capitolul 2 si in comparatie
  // lunile afisate: trimestrul intreg; anul pana la luna curenta (anul in curs nu e un an intreg, regula 0.7)
  R.showMonths=R.year?R.months.filter(function(m){return !(m>lm)}):R.months;
  // ocuparea: trimestrul; anul pe lunile incheiate (T3)
  R.oc1=m1;R.oc2=R.year?(y<new Date().getFullYear()?12:monthsComplete(y)):m2;
  if(R.year&&R.d.haP&&!R.d.haP.none)R.oc2=Math.min(R.oc2,Math.max(R.d.haP.end,R.ha.months.reduce(function(a,mo,i){return ((mo&&mo.sections)||[]).some(function(x){return _haEntered(x.omzile)})?i+1:a},0)));   // pana la ultima luna cu om-zile: oct si nov neintroduse nu sunt luni masurate
  // ATP / UV pe data citita de parseDate (T1)
  var inM=function(r){if(r.year!==y||!r.date)return false;var dd=parseDate(r.date);return !!dd&&R.months.includes(dd.getMonth()+1)};
  R.atpAll=(await ga('atp')).filter(inM);R.atp=R.atpAll.filter(function(r){return atpTestType(r)==='atp'});
  R.uv=(await ga('uvcheck')).filter(inM);R.atpC=R.atp.filter(function(r){return atpVerdict(r)==='conform'}).length;
  R.prot=atpStats(R.atpAll,'protein');R.uvP=R.uv.filter(function(r){return r.result==='pass'}).length;
  R.confAu=R.au.filter(function(r){return r.result==='conform'}).length;
  R.totDes=R.de.reduce(function(s,r){return s+CFG.waste_codes.reduce(function(a,w){return a+(+r[w.id]||0)},0)},0);
  R.mdrS=iaamMdrStats(R.iaC);R.mdr=R.mdrS.mdr;
  R.totalDDD=R.atb.reduce(function(s,r){return s+_dddRec(r)},0);
  R.ddd100=R.d.dddR.rate!==null?fnd(R.d.dddR.rate,2):'—';   // 1.2: lunile cu consum si zile-pacient
  R.biY=(await ga('biocide')).filter(function(r){return r.year===y});
  R.dtStart='01.'+String(m1).padStart(2,'0')+'.'+y;R.dtEnd=new Date(y,m2,0).getDate()+'.'+String(m2).padStart(2,'0')+'.'+y;
  return R;
}
// ── bucatile de text comune ──
function _rpCtx(t){return wP(t,{size:20,after:80})}
function _rpConcl(isEN,t){return wP([wTR(isEN?'Conclusion: ':'Concluzie: ',{bold:true,size:20}),wTR(t,{size:20})],{before:60,after:80})}
function _rpNone(t){return wP(t,{size:20,italics:true})}
// 1.0 G5-e (K13): keepLast — ultimul rand pastrat cu paragraful de dupa tabel (o concluzie nu mai ramane singura pe pagina urmatoare)
function _rpT(W,head,rows,keepLast){rows=(rows||[]).slice();var L=rows.length-1;if(keepLast&&L>=0&&rows[L]&&rows[L]._wArgs)rows[L]=wTblRow.apply(null,rows[L]._wArgs.concat([true]));
  return new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:[wTblHead(head,W)].concat(rows)})}
function _rpH2(c,t){c.push(wSp(60));c.push(wH2(t));c.push(wSp(40))}
function _rpMoName(m){return MO[m-1]}
// ── 1. activitatea si ocuparea pe sectie ──
function _rpActivity(R,c){var isEN=R.isEN,WS=[5000,4026];
  c.push(_rpCtx(isEN?'Activity data for '+R.QLY+' come from Hospital Statistics (patient-days of inpatient stays, excluding day cases; discharges; average operational beds).':'Datele de activitate pentru '+R.QLY+' provin din Statistici Spital (om-zile de spitalizare continua, fara spitalizarea de zi; pacienti externati; paturi medii functionale).'));
  if(R.omZ>0||R.ext>0){
    c.push(_rpT(WS,isEN?['Indicator','Value']:['Indicator','Valoare'],[
      wTblRow([isEN?'Patient-days':'Om-zile spitalizare',fn(R.omZ)],WS),
      wTblRow([isEN?'Discharged patients':'Pacienti externati',fn(R.ext)],WS,true),
      wTblRow([isEN?'Average operational beds':'Paturi medii functionale',fnd(R.avgPaturi,R.avgPaturi%1?1:0)+(R.pc>0?'':(isEN?' (from settings)':' (din configurare)'))],WS),
      wTblRow([isEN?'Bed occupancy rate':'Grad utilizare paturi',R.gradUtil===null?'—':R.gradUtil+'%'],WS,true),
      wTblRow([isEN?'ALOS (days)':'DMS (zile)',R.dms===null?'—':fnd(R.dms,1)],WS)]));
    if(R.actMix){var _mt=function(l){return l.length?l.map(function(m){return periodLabel(m,m)}).join(', '):'—'};
      c.push(wP(isEN?'Not all months have every figure entered. Months used: bed occupancy '+_mt(R.actMix.occ)+'; ALOS '+_mt(R.actMix.los)+'.':'Nu toate lunile au toate cifrele introduse. Lunile folosite: gradul de utilizare a paturilor '+_mt(R.actMix.occ)+'; DMS '+_mt(R.actMix.los)+'.',{size:18,italics:true,color:WC.gray}))}
    return isEN?'In '+R.QLY+': '+fn(R.omZ)+' patient-days, '+fn(R.ext)+' discharges, bed occupancy '+(R.gradUtil===null?'—':R.gradUtil+' %')+', ALOS '+(R.dms===null?'—':fnd(R.dms,1)+' days')+'.':'In '+R.QLY+': '+fn(R.omZ)+' om-zile, '+fn(R.ext)+' externari, grad de utilizare a paturilor '+(R.gradUtil===null?'—':R.gradUtil+' %')+', DMS '+(R.dms===null?'—':fnd(R.dms,1)+' zile')+'.';
  }
  c.push(wP(isEN?'Monthly statistics have not been entered. Open the Hospital Statistics module to complete them.':'Date statistice lunare neintroduse. Accesati modulul Statistici Spital pentru completare.',{size:20,italics:true,color:palDoc('warn-ink')}));
  return '';
}
// ocuparea pe sectie (secOccupancyDetail): sectiile cu paturi, fara spitalizarea de zi; peste activity.occupancy_high = zona cu risc. Intoarce fraza.
async function _rpOccupancy(R,c,h2){var isEN=R.isEN;
  if(h2)_rpH2(c,h2);
  var a=R.oc1,b=R.oc2;
  var _occB=bmVal('activity','occupancy_high'),occH=_occB?_occB.value:null,occRows=[],occM={};
  if(b>=a)for(const s of (CFG.sections||[])){
    if(s.type==='spitalizare_zi'||s.type==='cabinet')continue;
    var od=await secOccupancyDetail(s.id,R.y,a,b);if(od.pct===null)continue;
    var bd=secBedDays(s,R.y,a,b),days=Math.round((new Date(R.y,b,0)-new Date(R.y,a-1,1))/864e5)+1;
    var omzS=0;for(var m=a;m<=b;m++){var mo2=R.ha.months[m-1];var sd=mo2&&(mo2.sections||[]).find(function(x){return x.section_id===s.id});if(sd&&_haEntered(sd.omzile)){omzS+=+sd.omzile;occM[m]=1}}
    occRows.push({name:rSec(s.id),beds:bd/days,omz:omzS,pct:od.pct,n:od.n,of:od.of,hi:occH!==null&&od.pct>occH});
  }
  occRows.sort(function(x,y2){return y2.pct-x.pct});
  var occHi=occRows.filter(function(r){return r.hi});
  if(!occRows.length){c.push(_rpNone(isEN?'No ward has beds and patient-days entered for '+R.QLY+' (Settings → Hospital; Hospital Statistics, per-ward detail).':'Nicio sectie nu are paturi si om-zile introduse pentru '+R.QLY+' (Configurare → Spital; Statistici Spital, detalii per sectie).'));return ''}
  var lbM=haMonthsLabel(Object.keys(occM).map(Number));   // lunile tabelului: om-zilele pe sectii, nu totalul pe spital
  if(R.year&&lbM!==periodLabel(1,12))c.push(wP(isEN?'Completed months with patient-days entered per ward: '+lbM+' '+R.y+'.':'Lunile incheiate cu om-zile introduse pe sectii: '+lbM+' '+R.y+'.',{size:18,italics:true,color:WC.gray}));
  var WO=[3200,1400,1500,1400,1526];
  c.push(_rpT(WO,isEN?['Ward','Beds (weighted)','Patient-days','Occupancy','Note']:['Sectie','Paturi (ponderat)','Om-zile','Grad ocupare','Observatii'],occRows.map(function(r,i){
    return wTblRow([r.name,fnd(r.beds,1),fn(r.omz),fnd(r.pct,1)+' %'+(r.n<r.of?' ('+r.n+(isEN?' of ':' din ')+r.of+(isEN?' months)':' luni)'):''),r.hi?(isEN?'risk area (above '+fnd(occH,0)+' %)':'zona cu risc (peste '+fnd(occH,0)+' %)'):''],WO,i%2===1,r.hi)}),true));
  return occHi.length?(isEN?'Wards above the high-occupancy threshold of '+fnd(occH,0)+' % (risk areas: crowding, staff workload): ':'Sectiile peste pragul de ocupare ridicata de '+fnd(occH,0)+' % (zone cu risc: aglomerare, incarcarea personalului): ')+occHi.map(function(r){return r.name+' ('+fnd(r.pct,1)+' %)'}).join(', ')+'.':(isEN?'No ward is above the high-occupancy threshold'+(occH!==null?' of '+fnd(occH,0)+' %':'')+'.':'Nicio sectie nu depaseste pragul de ocupare ridicata'+(occH!==null?' de '+fnd(occH,0)+' %':'')+'.');
}
// ── 2. IAAM ──
function _rpIaamMonths(R,c,h2){var isEN=R.isEN,iaC=R.iaC;_rpH2(c,h2);
  var WMo=[1300,1100,1100,2700,2826],cnt=Array(12).fill(0),miss=0;iaC.forEach(function(r){if(r.month>=1&&r.month<=12)cnt[r.month-1]++});
  cnt=iaamMonthsEntered(cnt,R.d.haP);   // o luna fara zile-pacient si fara cazuri nu e un 0 (ca pe graficele aplicatiei)
  c.push(_rpT(WMo,isEN?['Month','Cases','MDR','Wards','Organisms']:['Luna','Cazuri','MDR','Sectii','Germeni'],R.showMonths.map(function(m,i){
    if(cnt[m-1]===null){miss++;return wTblRow([_rpMoName(m),'—','—','—','—'],WMo,i%2===1)}
    var L=iaC.filter(function(r){return r.month===m});var sc={},oc={};L.forEach(function(r){var k=rSec(r.section);sc[k]=(sc[k]||0)+1;if(r.organism)oc[r.organism]=(oc[r.organism]||0)+1});
    var j=function(o){return Object.keys(o).sort(function(a,b){return o[b]-o[a]}).map(function(k){return k+(o[k]>1?' ('+o[k]+')':'')}).join(', ')||'—'};
    return wTblRow([_rpMoName(m),String(L.length),String(L.filter(function(r){return r.mdr}).length),j(sc),j(oc)],WMo,i%2===1)})));
  if(miss)c.push(wP(isEN?'— = month with no patient-days and no cases entered.':'— = luna fara zile-pacient si fara cazuri introduse.',{size:18,before:80,italics:true,color:WC.gray}));
}
function _rpIaamBySec(R,c,h2){var isEN=R.isEN,iaC=R.iaC;_rpH2(c,h2);
  var bySec={};iaC.forEach(function(r){var k=rSec(r.section);if(!bySec[k])bySec[k]={n:0,o:{}};bySec[k].n++;if(r.organism)bySec[k].o[r.organism]=(bySec[k].o[r.organism]||0)+1});
  var W2=[3000,1100,1100,3826];
  c.push(_rpT(W2,isEN?['Ward','Cases','%','Organisms']:['Sectie','Cazuri','%','Germeni'],Object.keys(bySec).sort(function(a,b){return bySec[b].n-bySec[a].n||a.localeCompare(b)}).map(function(k,i){var o=bySec[k].o;
    return wTblRow([k,String(bySec[k].n),fp(bySec[k].n,iaC.length),Object.keys(o).sort(function(a,b){return o[b]-o[a]}).map(function(g){return g+(o[g]>1?' ('+o[g]+')':'')}).join(', ')||'—'],W2,i%2===1)})));
}
function _rpIaamSpectrum(R,c,h2){var isEN=R.isEN,iaC=R.iaC;_rpH2(c,h2);
  var oc={};iaC.forEach(function(r){var g=r.organism||(isEN?'(not identified)':'(neidentificat)');if(!oc[g])oc[g]={n:0,m:0};oc[g].n++;if(r.mdr)oc[g].m++});
  var W3=[4000,1500,1500,2026];
  c.push(_rpT(W3,isEN?['Aetiological agent','Cases','%','of which MDR']:['Agent etiologic','Cazuri','%','din care MDR'],Object.keys(oc).sort(function(a,b){return oc[b].n-oc[a].n||a.localeCompare(b)}).map(function(k,i){return wTblRow([k,String(oc[k].n),fp(oc[k].n,iaC.length),String(oc[k].m)],W3,i%2===1)})));
}
// originea infectiei, cu concluzia scrisa din cifre
function _rpIaamOrigin(R,c,h2){var isEN=R.isEN,iaC=R.iaC;_rpH2(c,h2);
  var orC={};iaC.forEach(function(r){var k=r.origin||'';orC[k]=(orC[k]||0)+1});
  var orLbl=function(k){return k?originLabel(k,isEN):(isEN?'(not filled in)':'(necompletat)')};
  c.push(_rpT([5500,1763,1763],isEN?['Origin','Cases','%']:['Origine','Cazuri','%'],Object.keys(orC).sort(function(a,b){return orC[b]-orC[a]}).map(function(k,i){return wTblRow([orLbl(k),String(orC[k]),fp(orC[k],iaC.length)],[5500,1763,1763],i%2===1)}),true));
  var nCur=orC.internare_curenta||0,nImp=(orC.acelasi_spital||0)+(orC.alt_spital||0)+(orC.ltcf||0),nCom=orC.comunitara||0,nUnk=(orC.nespecificat||0)+(orC['']||0);
  var oParts=[];
  if(nCur)oParts.push(isEN?nCur+' ('+fp(nCur,iaC.length)+') acquired during the current admission':nCur+' ('+fp(nCur,iaC.length)+') dobandite in internarea curenta');
  if(nImp)oParts.push(isEN?nImp+' ('+fp(nImp,iaC.length)+') associated with a previous admission or another facility':nImp+' ('+fp(nImp,iaC.length)+') asociate unei internari anterioare sau altei unitati');
  if(nCom)oParts.push(isEN?nCom+' community-acquired':nCom+' comunitare');
  if(nUnk)oParts.push(isEN?nUnk+' with unknown or unrecorded origin':nUnk+' cu originea necunoscuta sau necompletata');
  c.push(_rpConcl(isEN,(isEN?'Of '+iaC.length+' cases: ':'Din '+roNum(iaC.length,'cazuri','caz')+': ')+oParts.join('; ')+'.'+(nImp>nCur?(isEN?' Imported risk predominates, not active transmission in the hospital.':' Predomina importul de risc, nu transmiterea activa in spital.'):nCur>0?(isEN?' Infections acquired during the current admission predominate: the measures target transmission in the wards.':' Predomina infectiile dobandite in internarea curenta: masurile vizeaza transmiterea in sectii.'):'')));
}
function _rpOutbreaks(R,c,h2){var isEN=R.isEN;_rpH2(c,h2);
  if(R.d.outbreaks.length){
    var WF=[2800,2200,1200,1200,1626];
    c.push(_rpT(WF,isEN?['Outbreak','Wards','Start','End','Cases']:['Focar','Sectii','Debut','Sfarsit','Cazuri'],R.d.outbreaks.map(function(f,i){return wTblRow([f.name||f.pathogen||'—',(f.sections||[]).map(rSec).join(', ')||'—',fmtDate(f.date_start)||'—',f.date_stop?fmtDate(f.date_stop):(isEN?'ongoing':'in desfasurare'),String((f.case_ids||[]).length)],WF,i%2===1)})));
  } else c.push(_rpNone(isEN?'No outbreaks were recorded in the Outbreaks module for '+R.QLY+'.':'Nu au fost inregistrate focare in modulul Focare pentru '+R.QLY+'.'));
}
// ── 3. autocontrolul microbiologic: pe tipuri (marcaj sub prag), pe sectii, NC recurente, zone prioritare ──
// pragul marcajului = regula analizei (analyzeAutocontrol): neconformitate peste 15 % = tip „cu neconformitate ridicata”
function _rpNcHi(nc,t){return t>0&&nc>0&&nc/t*100>15}
function _rpAutoTypes(R,c,h2,Z){var isEN=R.isEN,au=R.au;if(h2)_rpH2(c,h2);else c.push(wSp(40));
  var abt={};au.forEach(function(r){var pn=rProbe(r.probe_type);if(!abt[pn])abt[pn]={t:0,nc:0};abt[pn].t++;if(r.result==='neconform')abt[pn].nc++});
  var WT6=[3100,1100,1100,1100,1300,1326];
  c.push(_rpT(WT6,isEN?['Sample type','Total','Compliant','Non-compl.','Compliance','Status']:['Tip proba','Total','Conforme','Neconf.','Conformitate','Stare'],
    Object.keys(abt).sort(function(a,b){return abt[b].t-abt[a].t}).map(function(k,i){var x=abt[k],hi=_rpNcHi(x.nc,x.t);if(hi)Z.t.push(k+' ('+x.nc+'/'+x.t+')');
      return wTblRow([k,String(x.t),String(x.t-x.nc),String(x.nc),fp(x.t-x.nc,x.t),hi?(isEN?'below threshold':'sub prag'):'✓'],WT6,i%2===1,hi)}).concat([
    wTblRow([{text:'TOTAL',bold:true},{text:String(au.length),bold:true},{text:String(R.confAu),bold:true},{text:String(au.length-R.confAu),bold:true},{text:fp(R.confAu,au.length),bold:true},''],WT6)])));
  c.push(wP(isEN?'Below threshold: non-compliance above 15 % of the samples of that type.':'Sub prag: neconformitate peste 15 % din probele tipului.',{size:16,italics:true,color:WC.gray}));
}
function _rpAutoSecs(R,c,h2,Z){var isEN=R.isEN,au=R.au;_rpH2(c,h2);
  var abs={};au.forEach(function(r){var k=rSec(r.section);if(!abs[k])abs[k]={t:0,nc:0};abs[k].t++;if(r.result==='neconform')abs[k].nc++});
  var WS4=[4000,1600,1600,1826];
  c.push(_rpT(WS4,isEN?['Ward','Samples','Non-compl.','Compliance']:['Sectie','Probe','Neconforme','Conformitate'],Object.keys(abs).sort(function(a,b){return abs[b].nc-abs[a].nc||abs[b].t-abs[a].t||a.localeCompare(b)}).map(function(k,i){var x=abs[k],hi=_rpNcHi(x.nc,x.t);if(hi)Z.s.push(k+' ('+x.nc+'/'+x.t+')');
    return wTblRow([k,String(x.t),String(x.nc),fp(x.t-x.nc,x.t)],WS4,i%2===1,hi)})));
}
// NC recurente (_acRecurKeys, 0.38): trimestrul — aceeasi sectie si acelasi tip neconforme si in trimestrul anterior; anul — in mai mult de un trimestru
function _rpAutoRecur(R,c,h2,Z){var isEN=R.isEN;_rpH2(c,h2);
  var _q=function(r){return +(r.quarter||Math.ceil(r.month/3))};
  var _rl=R.year?R.au.map(function(r){return {s:r.section,p:r.probe_type,res:r.result,t:_q(r)}}):R.au.map(function(r){return {s:r.section,p:r.probe_type,res:r.result,t:'c'}}).concat((R.pp.au||[]).map(function(r){return {s:r.section,p:r.probe_type,res:r.result,t:'p'}}));
  _acRecurKeys(_rl,function(x){return x.s+'|'+x.p},function(x){return x.res==='neconform'},function(x){return x.t}).forEach(function(k){var a=k.split('|');Z.r.push(rSec(a[0])+' — '+rProbe(a[1]))});
  if(R.year)c.push(Z.r.length?wP((isEN?'Non-compliant in more than one quarter of '+R.y+' (same ward, same sample type): ':'Neconforme in mai mult de un trimestru al anului '+R.y+' (aceeasi sectie, acelasi tip de proba): ')+Z.r.join('; ')+'.',{size:20}):_rpNone(isEN?'No ward and sample type was non-compliant in more than one quarter of '+R.y+'.':'Nicio sectie si niciun tip de proba nu au fost neconforme in mai mult de un trimestru al anului '+R.y+'.'));
  else c.push(Z.r.length?wP((isEN?'Non-compliant in '+R.QL+' and in '+R.labPrev+' (same ward, same sample type): ':'Neconforme si in '+R.QL+', si in '+R.labPrev+' (aceeasi sectie, acelasi tip de proba): ')+Z.r.join('; ')+'.',{size:20}):_rpNone(isEN?'No ward and sample type was non-compliant in both '+R.labPrev+' and '+R.QL+'.':'Nicio sectie si niciun tip de proba nu au fost neconforme si in '+R.labPrev+', si in '+R.QL+'.'));
}
function _rpAutoZones(R,c,h2,Z){var isEN=R.isEN;_rpH2(c,h2);
  var zp=[];if(Z.t.length)zp.push((isEN?'sample types: ':'tipuri de probe: ')+Z.t.join(', '));if(Z.s.length)zp.push((isEN?'wards: ':'sectii: ')+Z.s.join(', '));if(Z.r.length)zp.push((isEN?'recurrent non-compliances: ':'neconformitati recurente: ')+Z.r.join(', '));
  c.push(zp.length?wP((isEN?'Above 15 % non-compliance or recurrent — ':'Peste 15 % neconformitate sau recurente — ')+zp.join('; ')+'.',{size:20}):_rpNone(isEN?'No sample type or ward is above 15 % non-compliance and there are no recurrent non-compliances.':'Niciun tip de proba si nicio sectie nu depasesc 15 % neconformitate si nu exista neconformitati recurente.'));
}
// ── 4. deseurile: codurile cu cantitati, cu procentul; dinamica lunara cu ocuparea lunii; luna maxima / minima ──
function _rpWasteCodes(R,c){var isEN=R.isEN,de=R.de;
  var byMD={};de.forEach(function(r){byMD[r.month]=r});
  if(R.year)return _rpWasteCodesYear(R,c,byMD);
  var WD=[2300];R.showMonths.forEach(function(){WD.push(1300)});WD.push(1400,1426);
  var rows=[];CFG.waste_codes.forEach(function(w){var cells=[w.code];var tot=0;R.showMonths.forEach(function(m){var v=+(byMD[m]?.[w.id])||0;tot+=v;cells.push(v>0?fnd(v,1):'')});if(!(tot>0))return;cells.push(fnd(tot,1));cells.push(fp(tot,R.totDes));rows.push(wTblRow(cells,WD,rows.length%2===1))});
  if(!rows.length)return false;
  c.push(_rpT(WD,[isEN?'Code':'Cod'].concat(R.showMonths.map(_rpMoName),['TOTAL',isEN?'% of total':'% din total']),rows));
  return true;
}
// pe an: cate sase luni intr-un tabel (douasprezece coloane rupeau cifrele pe doua randuri), pana la ultima luna cu cantitati; totalul anului in ultimul
function _rpWasteCodesYear(R,c,byMD){var isEN=R.isEN,q=function(w,m){return +(byMD[m]||{})[w.id]||0};
  var kg=function(m){return CFG.waste_codes.reduce(function(a,w){return a+q(w,m)},0)},has=R.showMonths.filter(function(m){return kg(m)>0});if(!has.length)return false;
  var ms=R.showMonths.filter(function(m){return m<=has[has.length-1]}),codes=CFG.waste_codes.filter(function(w){return ms.some(function(m){return q(w,m)>0})});
  for(var a=0;a<ms.length;a+=6){(function(part,last){
    var W=[1500];part.forEach(function(){W.push(960)});if(last)W.push(1000,766);
    var used=W.reduce(function(s,x){return s+x},0);W[0]+=9026-used;
    var rows=codes.map(function(w,i){var tot=ms.reduce(function(s,m){return s+q(w,m)},0);
      return wTblRow([w.code].concat(part.map(function(m){return q(w,m)>0?fnr(q(w,m),1):(kg(m)>0?'':'—')}),last?[fnr(tot,1),fp(tot,R.totDes)]:[]),W,i%2===1)});
    if(a)c.push(wSp(80));
    c.push(_rpT(W,[isEN?'Code (kg)':'Cod (kg)'].concat(part.map(_rpMoName),last?[isEN?'TOTAL year':'TOTAL an','%']:[]),rows));
  })(ms.slice(a,a+6),a+6>=ms.length)}
  return true;
}
function _rpWasteMonths(R,c,h2){var isEN=R.isEN,de=R.de;_rpH2(c,h2);
  var byMD={};de.forEach(function(r){byMD[r.month]=r});
  var WL=[1800,1800,1800,1800,1826],dyn=[];
  R.showMonths.forEach(function(m){var kg=CFG.waste_codes.reduce(function(a,w){return a+(+(byMD[m]?.[w.id])||0)},0);var mo3=R.ha.months[m-1]||{};var omz=_haEntered(mo3.omzile)?+mo3.omzile:0;
    var pat=+mo3.paturi_medii||getTotalWeightedBeds(R.y),dim=new Date(R.y,m,0).getDate();dyn.push({m:m,kg:kg,omz:omz,kgz:omz>0&&kg>0?kg/omz:null,occ:omz>0&&pat>0?omz/(pat*dim)*100:null})});
  c.push(_rpT(WL,isEN?['Month','Total (kg)','Patient-days','kg / patient-day','Bed occupancy']:['Luna','Total (kg)','Om-zile','kg / om-zi','Grad ocupare'],dyn.map(function(x,i){return wTblRow([_rpMoName(x.m),x.kg>0?fnd(x.kg,1):'—',x.omz?fn(x.omz):'—',x.kgz===null?'—':fnd(x.kgz,2),x.occ===null?'—':fnd(x.occ,1)+' %'],WL,i%2===1)})));
  var dk=dyn.filter(function(x){return x.kg>0});
  if(dk.length>1){var mHi=dk.reduce(function(a,b){return b.kg>a.kg?b:a}),mLo=dk.reduce(function(a,b){return b.kg<a.kg?b:a});
    c.push(wP((isEN?'Highest month: ':'Luna maxima: ')+_rpMoName(mHi.m)+' ('+fnd(mHi.kg,1)+' kg'+(mHi.occ!==null?(isEN?', occupancy ':', ocupare ')+fnd(mHi.occ,1)+' %':'')+')'+(isEN?'; lowest month: ':'; luna minima: ')+_rpMoName(mLo.m)+' ('+fnd(mLo.kg,1)+' kg'+(mLo.occ!==null?(isEN?', occupancy ':', ocupare ')+fnd(mLo.occ,1)+' %':'')+').',{size:20}));}
}
// ── 5. biocidele: balanta perioadei din inregistrarile anului; primele produse consumate, cu TP ──
function _rpBioBalance(R,c){var isEN=R.isEN,bi=R.bi,ms=R.m1,me=R.m2,biY=R.biY;
  var _v=function(L,t,f){return L.filter(function(b){return b.type===t&&f(b)}).reduce(function(s,b){return s+(+b.value_lei||0)},0)};
  var hasSI=biY.some(function(b){return b.type==='stoc_initial'&&(+b.month||1)<=me});
  var sQ=hasSI?_v(biY,'stoc_initial',function(b){return (+b.month||1)<=me})+_v(biY,'intrare',function(b){return +b.month<ms})-_v(biY,'iesire',function(b){return +b.month<ms}):null;
  var bIn=bi.filter(function(b){return b.type==='intrare'}),bOut=bi.filter(function(b){return b.type==='iesire'});
  var inQ=bIn.reduce(function(s,b){return s+(+b.value_lei||0)},0),outQ=bOut.reduce(function(s,b){return s+(+b.value_lei||0)},0);
  if(!(bi.length>0||hasSI))return false;
  var WB=[5000,4026];
  c.push(_rpT(WB,isEN?['Indicator','Value']:['Indicator','Valoare'],[
    wTblRow([R.year?(isEN?'Stock at the start of the year':'Stoc la inceputul anului'):(isEN?'Stock at the start of the quarter':'Stoc la inceputul trimestrului'),sQ===null?'—':fn(Math.round(sQ))+' '+CUR],WB),
    wTblRow([R.year?(isEN?'Receipts this year':'Intrari an'):(isEN?'Receipts this quarter':'Intrari trimestru'),bIn.length>0?fn(Math.round(inQ))+' '+CUR:(R.year?(isEN?'no receipts this year':'fara intrari in an'):(isEN?'no receipts this quarter':'fara intrari in trimestru'))],WB,true),
    wTblRow([R.year?(isEN?'Consumption (issues) this year':'Consum (iesiri) an'):(isEN?'Consumption (issues) this quarter':'Consum (iesiri) trimestru'),bOut.length>0?fn(Math.round(outQ))+' '+CUR:(R.year?(isEN?'no consumption this year':'fara consum in an'):(isEN?'no consumption this quarter':'fara consum in trimestru'))],WB),
    wTblRow([{text:R.year?(isEN?'Stock at the end of the year':'Stoc la sfarsitul anului'):(isEN?'Stock at the end of the quarter':'Stoc la sfarsitul trimestrului'),bold:true},{text:sQ===null?'—':fn(Math.round(sQ+inQ-outQ))+' '+CUR,bold:true}],WB,true)]));
  if(sQ===null)c.push(wP(isEN?'No opening stock is recorded for '+R.y+': the stock cannot be calculated.':'Nu exista stoc initial inregistrat pentru '+R.y+': stocul nu se poate calcula.',{size:18,italics:true,color:WC.gray}));
  return true;
}
function _rpBioProducts(R,c,h2){var isEN=R.isEN;
  var bOut=R.bi.filter(function(b){return b.type==='iesire'});if(!bOut.length)return false;
  _rpH2(c,h2);
  var bp={};bOut.forEach(function(b){var k=b.product_id||b.product_name||'?';if(!bp[k])bp[k]={n:b.product_name||rBioProd(b.product_id),tp:b.product_type||((CFG.biocide_products||[]).find(function(x){return x.id===b.product_id})||{}).product_type||'—',q:0,u:b.unit||'',v:0};bp[k].q+=+b.quantity||0;bp[k].v+=+b.value_lei||0});
  var WP5=[4000,1000,2000,2026];
  c.push(_rpT(WP5,isEN?['Product','PT','Quantity','Value']:['Produs','TP','Cantitate','Valoare'],Object.keys(bp).sort(function(a,b){return bp[b].v-bp[a].v}).slice(0,5).map(function(k,i){var x=bp[k];return wTblRow([x.n,(typeof bioTpShow==='function'?bioTpShow(x.tp):x.tp),fn(x.q)+(x.u?' '+(isEN&&typeof bioUnitLabel==='function'?bioUnitLabel(x.u):x.u):''),fn(Math.round(x.v))+' '+CUR],WP5,i%2===1)})));
  return true;
}
// ── 9. comparatia: trimestrul — doua axe (anterior, acelasi trimestru anul trecut); anul — anul anterior, pe aceeasi perioada (regula 0.7) ──
async function _rpCompare(R,c){var isEN=R.isEN;
  var ms=R.months.filter(function(m){return m<=R.meC}),refY=String(R.y-1),lab=R.year?refY:(isEN?'Q'+R.q:'T'+R.qR)+' '+refY;
  var one=async function(X,fullR,labRef,no){var M=_tqCmpMonths(X,isEN,R.months,fullR,labRef,R.QLY),gray=function(t){c.push(wP(t,{size:18,italics:true,color:WC.gray}))};
    c.push(_tqCmpTable(isEN,X,labRef+M.labR,R.QLY+M.labC));M.notes.forEach(gray);if(no&&!X.has)gray(isEN?'No data for '+no+'.':'Nu exista date pentru '+no+'.')};
  if(R.year){await one(await _tqCompare({y:R.y,ms:ms},{y:R.y-1,ms:ms}),R.months,lab,R.labLY);return}
  var sg=R.pp.segs[0],pm=_cadRange(sg.m1,sg.m2);
  c.push(wH2(isEN?'9.1. Previous quarter ('+R.labPrev+')':'9.1. Trimestrul anterior ('+R.labPrev+')'));c.push(wSp(40));
  await one(await _tqCompare({y:R.y,ms:ms},{y:sg.year,ms:pm}),pm,R.labPrev,R.labPrev);
  c.push(wSp(60));c.push(wH2(isEN?'9.2. Same quarter of the previous year ('+lab+')':'9.2. Acelasi trimestru al anului trecut ('+lab+')'));c.push(wSp(40));
  await one(await _tqCompare({y:R.y,ms:ms},{y:R.y-1,ms:ms}),R.months,lab,R.labLY);
}
// ── corpul raportului / PV-ului (sectiunile 0–9), pe perioada R; intoarce fraza activitatii pentru concluzii ──
// 1.2 (comparatia cu CPIAAM 14.27) - tabelul „Sumar executiv”, scos din _rpBody ca sa-l foloseasca si PV-ul anual scurt; textul neschimbat.
function _rpSummaryTable(R){var isEN=R.isEN,y=R.y,q=R.q,qR=R.qR,iaC=R.iaC,au=R.au,audits=R.audits,trainings=R.trainings;
  var WS=[5000,4026];
  return _rpT(WS,R.year?(isEN?['Indicator','Value '+y]:['Indicator','Valoare '+y]):(isEN?['Indicator','Value Q'+q]:['Indicator','Valoare T'+qR]),[
    wTblRow([isEN?'HAI cases':'Cazuri IAAM',String(iaC.length)],WS),
    wTblRow([isEN?'HAI rate ‰':'Rata IAAM ‰',R.iaamRate!==null?fnd(R.iaamRate,2)+'‰':'—'],WS,true),
    wTblRow([isEN?'QC samples':'Probe autocontrol',au.length+' ('+fp(R.confAu,au.length)+(isEN?' compliance)':' conformitate)')],WS),
    wTblRow([isEN?'Total waste':'Deseuri totale',fnr(R.totDes,1)+' kg'+(R.d.wasteR&&R.d.wasteR.perDay!==null?' ('+fnd(R.d.wasteR.perDay*1000,2)+(isEN?'/1000 patient-days':'/1000 zile-pat')+R.d.wasteR.part.replace(/^ \((.*)\)$/,', $1')+')':'')],WS,true),
    wTblRow([isEN?'DDD/100 patient-days':'DDD/100 zile-pat',R.ddd100+R.d.dddR.part],WS),
    wTblRow([isEN?'Audits performed':'Audituri efectuate',String(audits.length)],WS,true),
    wTblRow([isEN?'Training sessions':'Sesiuni instruire',String(trainings.length)],WS)]);
}
async function _rpBody(R,body,pv){var isEN=R.isEN,y=R.y,q=R.q,qR=R.qR;
  const iaC=R.iaC,au=R.au,de=R.de,bi=R.bi,atb=R.atb,audits=R.audits,trainings=R.trainings,AN=R.AN;
  // 0. SUMAR EXECUTIV
  body.push(wH1(R.year?(isEN?'Executive Summary — '+y:'Sumar Executiv — '+y):(isEN?'Executive Summary — Q'+q+' '+y:'Sumar Executiv — T'+qR+' '+y)));body.push(wSp(40));
  body.push(_rpSummaryTable(R));

  // 1. ACTIVITATEA SPITALULUI + OCUPAREA PE SECTIE
  body.push(wPB());body.push(wH1(R.year?(isEN?'1. Hospital Activity '+y:'1. Miscarea Bolnavilor '+y):(isEN?'1. Hospital Activity — Q'+q:'1. Miscarea Bolnavilor — T'+qR)));body.push(wSp(40));
  var actConcl=_rpActivity(R,body);
  var occTxt=await _rpOccupancy(R,body,isEN?'1.1. Bed occupancy by ward':'1.1. Gradul de ocupare pe sectie');
  if(occTxt)actConcl+=(actConcl?' ':'')+occTxt;
  if(actConcl)body.push(_rpConcl(isEN,actConcl));

  // 2. IAAM
  body.push(wPB());body.push(wH1(isEN?'2. Healthcare-Associated Infections':'2. Infectii Asociate Asistentei Medicale'));body.push(wSp(40));
  body.push(_rpCtx(isEN?'HAI cases with month of reporting in '+R.QLY+', from the HAI register (ruled-out cases are not counted).':'Cazurile IAAM cu luna raportarii in '+R.QLY+', din registrul IAAM (cazurile infirmate nu se numara).'));
  var nInf=R.ia.length-iaC.length;
  if(iaC.length>0){
    var rateStr=R.iaamRate!==null?fnd(R.iaamRate,2)+'‰':'—';
    var WK=[1800,1800,1800,1800,1826];
    body.push(_rpT(WK,isEN?['Total HAI','Can be MDR','MDR','% MDR','Rate/1000 patient-days']:['Total IAAM','Pot fi MDR','MDR','% MDR','Rata/1000 zile-pac.'],[wTblRow([String(iaC.length),String(R.mdrS.elig),String(R.mdr),fp(R.mdr,R.mdrS.elig),rateStr],WK)]));
    body.push(wP(iaamMdrNote(R.mdrS,isEN),{size:18,italics:true}));   // 1.2
    if(nInf>0)body.push(wP(isEN?nInf+enPl(nInf,' ruled-out case',' ruled-out cases')+' recorded in the '+(R.year?'year':'quarter')+enPl(nInf,' is not counted.',' are not counted.'):(nInf===1?'1 caz infirmat inregistrat in ':roNum(nInf,'cazuri infirmate')+' inregistrate in ')+(R.year?'an':'trimestru')+' nu se numara.',{size:18,italics:true,color:WC.gray}));
    _rpIaamMonths(R,body,isEN?'2.1. Distribution by month':'2.1. Distributia pe luni');
    _rpIaamBySec(R,body,isEN?'2.2. Distribution by ward, with organisms':'2.2. Distributia pe sectii, cu germenii');
    _rpIaamSpectrum(R,body,isEN?'2.3. Aetiological spectrum':'2.3. Spectru etiologic');
    _rpIaamOrigin(R,body,isEN?'2.4. Origin of infection':'2.4. Originea infectiei');
  } else {
    body.push(_rpNone(isEN?'No HAI cases were recorded '+R.inPer+'.':'Nu au fost inregistrate cazuri IAAM '+R.inPer+'.'));
  }
  _rpOutbreaks(R,body,isEN?'2.5. Outbreaks':'2.5. Focare');
  if(iaC.length>0)body.push(_rpConcl(isEN,AN.iaam.narrative.filter(function(t){return !/^(Spectrul etiologic|Aetiological spectrum)/.test(t)}).join(' ')));

  // 3. AUTOCONTROL
  body.push(wPB());body.push(wH1(isEN?'3. Quality Control':'3. Autocontrol'));body.push(wSp(40));
  body.push(_rpCtx(isEN?'Quality control in '+R.QLY+' by method: microbiological samples, ATP bioluminescence, protein residue tests and UV checks. The methods are not added into one figure.':'Autocontrolul din '+R.QLY+' pe metode: probe microbiologice, ATP (bioluminescenta), teste de proteine si verificari UV. Metodele nu se aduna intr-o singura cifra.'));
  var WA=[3500,1400,1400,1400,1326];
  body.push(_rpT(WA,isEN?['QC method','Total','Compliant','Non-compl.','Compliance']:['Metoda autocontrol','Total','Conforme','Neconf.','Conformitate'],[
    wTblRow([isEN?'Microbiological':'Microbiologic',String(au.length),String(R.confAu),String(au.length-R.confAu),au.length>0?fp(R.confAu,au.length):'—'],WA,false,au.length-R.confAu>0),
    wTblRow([isEN?'ATP (bioluminescence)':'ATP (bioluminescenta)',String(R.atp.length),String(R.atpC),String(R.atp.length-R.atpC),R.atp.length>0?fp(R.atpC,R.atp.length):'—'],WA,true,R.atp.length-R.atpC>0),
    _wProtRow(isEN?'Protein residue tests':'Teste rapide de proteine',R.prot,WA,false),
    wTblRow(['UV Check',String(R.uv.length),String(R.uvP),String(R.uv.length-R.uvP),R.uv.length>0?fp(R.uvP,R.uv.length):'—'],WA,false,R.uv.length-R.uvP>0)]));
  _wProtPush(body,_wProtNote(R.prot,true,isEN),{size:18,italics:true});
  if(au.length>0){
    var Z={t:[],s:[],r:[]};
    _rpAutoTypes(R,body,isEN?'3.1. Microbiological — by sample type':'3.1. Microbiologic — pe tipuri de probe',Z);
    _rpAutoSecs(R,body,isEN?'3.2. Microbiological — by ward':'3.2. Microbiologic — pe sectii',Z);
    _rpAutoRecur(R,body,isEN?'3.3. Recurrent non-compliances':'3.3. Neconformitati recurente',Z);
    _rpAutoZones(R,body,isEN?'3.4. Priority areas for intervention':'3.4. Zone prioritare de interventie',Z);
  } else {
    body.push(_rpNone(isEN?'No microbiological samples were taken '+R.inPer+'.':'Nu au fost efectuate probe microbiologice '+R.inPer+'.'));
  }
  if(R.atp.length===0&&R.uv.length===0&&R.prot.n===0){
    body.push(wSp(40));body.push(wP(R.year?(isEN?'ATP, protein residue tests and UV Check — no records this year.':'ATP, teste rapide de proteine si UV Check — fara inregistrari in acest an.'):(isEN?'ATP, protein residue tests and UV Check — no records this quarter.':'ATP, teste rapide de proteine si UV Check — fara inregistrari in acest trimestru.'),{size:18,italics:true,color:WC.gray}));
  }
  if(au.length>0)body.push(_rpConcl(isEN,AN.auto.narrative.join(' ')));

  // 4. DESEURI
  body.push(wPB());body.push(wH1(isEN?'4. Medical Waste':'4. Deseuri Medicale'));body.push(wSp(40));
  body.push(_rpCtx(isEN?'Medical waste in '+R.QLY+' by waste code (only the codes with quantities), from the Waste module; the indicator is per patient-day.':'Deseurile medicale din '+R.QLY+' pe coduri (doar codurile cu cantitati), din modulul Deseuri; indicatorul se raporteaza la om-zile.'));
  if(de.length>0&&_rpWasteCodes(R,body)){
    _rpWasteMonths(R,body,isEN?'4.1. Monthly trend':'4.1. Dinamica lunara');
    body.push(_rpConcl(isEN,AN.deseuri.narrative.join(' ')));
  } else body.push(_rpNone(isEN?'No waste data '+R.forPer+'.':'Nu exista date de deseuri '+R.forPer+'.'));

  // 5. BIOCIDE — balanta perioadei din inregistrarile anului
  body.push(wPB());body.push(wH1(isEN?'5. Biocide Consumption':'5. Consumul de Biocide'));body.push(wSp(40));
  body.push(_rpCtx(R.year?(isEN?'Biocide movements in '+y+', from the Biocides register: opening stock, receipts, issues and closing stock of the year.':'Miscarile de biocide din '+y+', din registrul Biocide: stocul initial, intrarile, iesirile si stocul final al anului.'):(isEN?'Biocide movements in '+R.QLY+', from the Biocides register: the opening stock of the quarter is the opening stock of the year plus the receipts and minus the issues of the months before it.':'Miscarile de biocide din '+R.QLY+', din registrul Biocide: stocul la inceputul trimestrului = stocul initial al anului plus intrarile si minus iesirile lunilor dinainte.')));
  if(_rpBioBalance(R,body)){
    _rpBioProducts(R,body,isEN?'5.1. Main products consumed':'5.1. Principalele produse consumate');
    body.push(_rpConcl(isEN,AN.biocide.narrative.join(' ')));
  } else {
    body.push(_rpNone(isEN?'No biocide data '+R.forPer+'.':'Nu exista date de biocide '+R.forPer+'.'));
  }
  if(pv){body.push(wSp(40));body.push(wP(R.year?(isEN?'Budget limit: ____________________ '+CUR+'      Requirements for '+(y+1)+': ____________________ '+CUR:'Limita bugetara: ____________________ '+CUR+'      Necesar pentru '+(y+1)+': ____________________ '+CUR):(isEN?'Budget limit: ____________________ '+CUR+'      Requirements for the next quarter: ____________________ '+CUR:'Limita bugetara: ____________________ '+CUR+'      Necesar pentru trimestrul urmator: ____________________ '+CUR),{size:20}))}

  // 6. CONSUM ANTIBIOTICE
  body.push(wPB());body.push(wH1(isEN?'6. Antibiotic Consumption — DDD/AWaRe':'6. Consumul de Antibiotice — DDD/AWaRe'));body.push(wSp(40));
  R.access=0;R.watch=0;R.reserve=0;
  if(atb.length>0){
    body.push(_rpCtx(isEN?'Antibiotic consumption in '+R.QLY+' from the Antibiotic consumption module: DDD from the ATC code and the grams, AWaRe classification of the WHO.':'Consumul de antibiotice din '+R.QLY+', din modulul Consum antibiotice: DDD din codul ATC si grame, clasificarea AWaRe a OMS.'));
    // 1.2 (verificarea de ansamblu): numitorul ECDC (awareInScope), ca pagina si Raportul Anual; era tot consumul fara dozele cu cale necunoscuta
    var _aw=function(k){return atb.filter(function(r){return _awareRec(r)===k&&awareInScope(atcRouteCanon(r.atc,r.atb_name,r.route))}).reduce(function(s,r){return s+_dddRec(r)},0)};
    R.access=_aw('A');R.watch=_aw('W');R.reserve=_aw('R');R.awDDD=atb.filter(function(r){return _awareRec(r)!=='U'&&awareInScope(atcRouteCanon(r.atc,r.atb_name,r.route))}).reduce(function(s,r){return s+_dddRec(r)},0);
    // 1.0 G3-d: dozele cu cale necunoscuta ies din numitor si se spun
    R.unkRoute=atb.filter(function(r){return _awareRec(r)==='U'}).reduce(function(s,r){return s+_dddRec(r)},0);
    var pctAccess=R.awDDD>0?(R.access/R.awDDD*100):0;
    body.push(wP((isEN?'DDD/100 patient-days: ':'DDD/100 zile-pat: ')+R.ddd100+R.d.dddR.part+' | Access: '+fnd(pctAccess,1)+'%',{size:20,bold:true}));body.push(wSp(40));
    R.unkG=atb.reduce(function(s,r){return s+_dddUnkG(r)},0);   // 1.0 G3-d (b1)
    var _legN2=atb.filter(atbQtyLegacyMu).length;   // 1.0 D3
    if(R.unkRoute>0||R.unkG>0||_legN2>0)body.push(wP(awareUnknownNote(R.unkRoute,isEN,dddUnkMap(atb),_legN2),{size:18,italics:true}));   // 1.0 D1: gramele pe cod   // 1.0 G3-d
    var bySubst={};atb.forEach(function(r){var cr=atbConsumRow(r),k=cr.key;if(!bySubst[k])bySubst[k]={ddd:0,g:0,aware:cr.aw,name:cr.label};bySubst[k].ddd+=_dddRec(r);bySubst[k].g+=_dddUnkG(r)+(atbQtyLegacyMu(r)?1:0)});   // 1.0 G3-d (F2): rand pe clasa caii
    var top5=Object.values(bySubst).sort(function(a,b){return b.ddd-a.ddd}).slice(0,5);
    if(top5.length>0){
      var WTA=[3500,1500,2000,2026];
      body.push(_rpT(WTA,isEN?['Substance','Total DDD','DDD/100 patient-days','AWaRe']:['Substanta','DDD total','DDD/100 zile-pat','AWaRe'],top5.map(function(s,i){var nd0=s.g>0&&!s.ddd;return wTblRow([s.name,nd0?'—':fnd(s.ddd,1),!nd0&&R.omZ>0?fnd(s.ddd/R.omZ*100,2):'—',awareDocText(s.aware)],WTA,i%2===1)}),true));
      if(top5.some(function(s){return s.aware==='U'}))body.push(wP(awareDocKey(isEN),{size:18,italics:true}));   // 1.0 G3-d (F2)
    }
    body.push(_rpConcl(isEN,AN.atb.narrative.join(' ')));
  } else {
    body.push(_rpNone(isEN?'No antibiotic consumption data '+R.forPer+'.':'Nu exista date de consum antibiotice '+R.forPer+'.'));
  }

  // 7. AUDITURI
  body.push(wPB());body.push(wH1(isEN?'7. IPC Audits':'7. Audituri IPC'));body.push(wSp(40));
  if(audits.length>0){
    var _pR=function(L){var v=audAvg(L);return v===null?'—':Math.round(v)+' %'};   // 1.4: fara auditurile fara procent (audAvg); concluzia spune cate
    var byType={};audits.forEach(function(a){var t=a.audit_type||a.type||'General';(byType[t]=byType[t]||[]).push(a)});
    var W6=[4000,1500,1500,2026];
    body.push(_rpT(W6,isEN?['Audit type','No. of audits','Mean compliance','Target']:['Tip audit','Nr. audituri','Conformitate medie','Target'],Object.entries(byType).map(function(e,i){return wTblRow([_audCatName(e[0]),String(e[1].length),_pR(e[1]),'>80%'],W6,i%2===1)}).concat([
      wTblRow([{text:'TOTAL',bold:true},{text:String(audits.length),bold:true},{text:_pR(audits),bold:true},''],W6)]),true));
    body.push(_rpConcl(isEN,AN.audituri.narrative[0]));
  } else {
    body.push(_rpNone(isEN?'No IPC audits were recorded '+R.inPer+'.':'Nu au fost inregistrate audituri IPC '+R.inPer+'.'));
  }

  // 8. INSTRUIRE
  body.push(wPB());body.push(wH1(isEN?'8. Staff Training':'8. Instruire Personal'));body.push(wSp(40));
  if(trainings.length>0){
    var W7=[2000,3500,2000,1526];
    body.push(_rpT(W7,isEN?['Date','Topic','Trainer','No. of participants']:['Data','Tema','Formator','Nr. participanti'],trainings.slice().sort(function(a,b){return (a.date||'').localeCompare(b.date||'')}).map(function(t,i){
      return wTblRow([fmtDate(t.date)||'—',t.topic||'—',_getTrainers(t),String(t.participants?.length||+t.participant_count||0)],W7,i%2===1)}),true));
    body.push(_rpConcl(isEN,AN.instruiri.narrative[0]));
  } else {
    body.push(_rpNone(isEN?'No training sessions were recorded '+R.inPer+'.':'Nu au fost inregistrate sesiuni de instruire '+R.inPer+'.'));
  }

  // 9. COMPARATIA
  body.push(wPB());body.push(wH1(R.year?(isEN?'9. Comparison with the Previous Year':'9. Comparatie cu anul anterior'):(isEN?'9. Comparison with the Previous Quarter and the Same Quarter of the Previous Year':'9. Comparatie cu trimestrul anterior si cu acelasi trimestru al anului trecut')));body.push(wSp(40));
  await _rpCompare(R,body);
  return actConcl;
}
// masurile (D2): din recomandarile analizelor perioadei, fara dubluri; responsabilul si termenul le completeaza comisia
function _rpMeasures(R){var isEN=R.isEN,AN=R.AN;
  var recs=[];['iaam','auto','deseuri','biocide','atb','audituri','instruiri'].forEach(function(k){(AN[k].recommendations||[]).forEach(function(r){if(recs.indexOf(r)<0)recs.push(r)})});
  var WM=[500,5100,1900,1526];
  return [_rpT(WM,isEN?['No.','Measure / Recommendation','Responsible','Deadline']:['Nr.','Masura / Recomandare','Responsabil','Termen'],recs.map(function(r,i){return wTblRow([String(i+1),r,'',''],WM,i%2===1)})),wSp(40),
    wP(R.year?(isEN?'The measures come from the analysis of the year; the committee fills in the responsible person and the deadline.':'Masurile rezulta din analiza anului; responsabilul si termenul le completeaza comisia.'):(isEN?'The measures come from the analysis of the quarter; the committee fills in the responsible person and the deadline.':'Masurile rezulta din analiza trimestrului; responsabilul si termenul le completeaza comisia.'),{size:16,italics:true,color:WC.gray})].concat(_rpPlanStage(R));
}
// stadiul planului anual aprobat, din termenele lui din Calendar cu scadenta in perioada; fara plan aprobat nu apare nimic
function _rpPlanStage(R){var s=R.plan,isEN=R.isEN;if(!s||!s.total)return [];
  var nr=s.number?(isEN?' no. ':' nr. ')+s.number:'',W=[5400,2300,1326],late=s.late.slice(0,15),more=s.late.length-late.length,n=s.late.length,
    t=isEN?'Annual plan '+R.y+nr+': '+s.done+' of the '+s.total+enPl(s.total,' deadline',' deadlines')+' due in the period '+(s.done===1?'is':'are')+' done'+(n?', '+n+(n===1?' is':' are')+' late':'')+(s.open?', '+s.open+(s.open===1?' is':' are')+' not due yet':'')+'.':
      'Planul anual '+R.y+nr+': '+s.done+' din '+roNum(s.total,'termene ale perioadei sunt facute','termen al perioadei este facut')+(n?', '+n+(n===1?' este intarziat':' sunt intarziate'):'')+(s.open?', '+s.open+(s.open===1?' nu a ajuns':' nu au ajuns')+' la scadenta':'')+'.';
  var out=[wSp(80),wH2(isEN?'Progress of the annual plan':'Stadiul planului anual'),wP(t,{size:20})];
  if(n)out.push(_rpT(W,isEN?['Late deadline','Responsible','Due']:['Termen intarziat','Responsabil','Scadenta'],late.map(function(d,i){return wTblRow([d.name,d.recipient||'—',fmtDate(d.due_date)],W,i%2===1)})));
  if(more>0)out.push(wP(isEN?'The other '+more+' are in the Calendar.':roNum(more,'termene intarziate raman','termen intarziat ramane')+' in Calendar.',{size:16,italics:true,color:WC.gray}));
  return out;
}
// concluziile numerotate: o afirmatie pe sectiune, cu cifra si sensul ei (din narrative)
function _rpConclusions(R,actConcl){var AN=R.AN,cl=[];
  if(actConcl)cl.push(actConcl);
  cl.push(AN.iaam.narrative.slice(0,2).filter(function(t){return /^(In |Fata de|Compared|Numarul|The number)/.test(t)}).join(' ')||AN.iaam.narrative[0]);
  if(R.au.length)cl.push(AN.auto.narrative[0]);
  if(R.totDes>0)cl.push(AN.deseuri.narrative.join(' '));
  if(R.bi.length)cl.push(AN.biocide.narrative[0]);
  cl.push(AN.atb.narrative.join(' '));
  cl.push(AN.audituri.narrative[0]);
  cl.push(AN.instruiri.narrative[0]);
  return cl.filter(Boolean).map(function(c,i){return wP(String(i+1)+'. '+c,{size:20,before:40})});
}
// ordinea de zi a PV-ului; la PV-ul anual intai aprobarea Raportului Anual (Anexa 2)
function _rpAgenda(R){var isEN=R.isEN,y=R.y,P=R.QLY,first=[];
  if(R.year)first.push(isEN?'Presentation and approval of the IPC Annual Activity Report — '+y+' (attached document — Annex 2)':'Prezentarea si aprobarea Raportului Anual de Activitate '+_teamAl()+' — '+y+' (document atasat — Anexa 2)');
  var L=first.concat([isEN?'Hospital activity and bed occupancy by ward — '+P:'Activitatea spitalului si gradul de ocupare pe sectie — '+P,
    isEN?'HAI indicators '+P+': cases, wards, organisms, origin, outbreaks':'Indicatorii IAAM '+P+': cazuri, sectii, germeni, origine, focare',
    isEN?'Quality control results '+P:'Rezultatele autocontrolului '+P,
    isEN?'Medical waste and biocides '+P:'Deseurile medicale si biocidele '+P,
    isEN?'Antibiotic consumption, IPC audits and staff training '+P:'Consumul de antibiotice, auditurile IPC si instruirea '+P,
    R.year?(isEN?'Measures for '+(y+1):'Masurile pentru '+(y+1)):(isEN?'Measures for the next quarter':'Masurile pentru trimestrul urmator')]).concat(
    R.plan&&R.plan.total?[isEN?'Progress of the annual plan '+y:'Stadiul planului anual '+y]:[],R.planNext?[isEN?'The annual plan for '+(y+1)+': presentation':'Planul anual pentru '+(y+1)+': prezentare']:[],[
    isEN?'Any other business':'Diverse']);
  return L.map(function(t,i){return (i+1)+'. '+t});
}
// graficele (D3): IAAM pe luni fata de perioada anterioara, AWaRe, auditurile, deseurile pe coduri
async function _rpCharts(R){var isEN=R.isEN,y=R.y,q=R.q,qR=R.qR,charts=[];
  try{
    var iaM=R.showMonths.map(function(m){return R.iaC.filter(function(r){return r.month===m}).length});
    var refMonths=R.year?R.showMonths:{1:[1,2,3],2:[4,5,6],3:[7,8,9],4:[10,11,12]}[R.prevQ];
    var prevIaM=refMonths.map(function(m){return iaamRateCases(R.pp.ia||[]).filter(function(r){return r.month===m}).length});
    charts.push(await wChartImage('bar',{labels:R.showMonths.map(_rpMoName),datasets:[
      {label:R.QLY,data:iaM,backgroundColor:pal('neutral',true)},
      {label:isEN?R.labPrev+' (reference)':R.labPrev+' (referinta)',data:prevIaM,backgroundColor:palA(pal('nodata',true),.6)}
    ]},{width:550,height:250,title:R.year?(isEN?'HAI per month: '+y+' vs '+(y-1):'IAAM per luna: '+y+' vs '+(y-1)):(isEN?'HAI per month: Q'+q+' '+y+' vs previous quarter':'IAAM per luna: T'+qR+' '+y+' vs T anterior'),unit:isEN?'Cases':'Cazuri',count:true}));
    if(R.atb.length>0&&R.totalDDD>0)charts.push(await wChartImage('doughnut',{labels:['Access','Watch','Reserve'],datasets:[{data:[R.access,R.watch,R.reserve],backgroundColor:[pal('ok',true),pal('warn',true),pal('alarm',true)]}]},
      {width:450,height:250,title:R.year?(isEN?'AWaRe '+y+' — DDD distribution':'AWaRe '+y+' — distributie DDD'):(isEN?'AWaRe Q'+q+' — DDD distribution':'AWaRe T'+qR+' — distributie DDD')}));
    if(R.audits.length>0){
      var audByType={};R.audits.forEach(function(a){var t=a.audit_type||'General',p=audPct(a);if(p===null)return;if(!audByType[t])audByType[t]={n:0,sum:0};audByType[t].n++;audByType[t].sum+=p});
      var labels=[],avgs=[];Object.keys(audByType).forEach(function(k){labels.push((typeof _audCatName==='function'?_audCatName(k):k).substring(0,20));avgs.push(Math.round(audByType[k].sum/audByType[k].n))});
      if(labels.length>0)charts.push(await wChartImage('bar',{labels:labels,datasets:[{label:isEN?'Compliance %':'Conformitate %',data:avgs,backgroundColor:avgs.map(function(v){return v>=80?pal('ok',true):v>=60?pal('warn',true):pal('alarm',true)})}]},
        {width:600,height:260,title:R.year?(isEN?'IPC audits '+y+' — compliance by type':'Audituri IPC '+y+' — conformitate pe tip'):(isEN?'IPC audits Q'+q+' — compliance by type':'Audituri IPC T'+qR+' — conformitate pe tip'),unit:isEN?'Compliance (%)':'Conformitate (%)',chartOptions:{indexAxis:'y',plugins:{legend:{display:false}},scales:{x:{min:0,max:100}}}}));
    }
    if(R.de.length>0){
      var dsets=[];var byMDq={};R.de.forEach(function(r){byMDq[r.month]=r});
      (CFG.waste_codes||[]).forEach(function(w,wi){var dd2=[];var tot=0;R.showMonths.forEach(function(m){var v=+(byMDq[m]&&byMDq[m][w.id])||0;dd2.push(Math.round(v*10)/10);tot+=v});if(tot>0)dsets.push({label:w.code,data:dd2,backgroundColor:palSeriesN(wi+1,true)[wi]})});
      if(dsets.length>0)charts.push(await wChartImage('bar',{labels:R.showMonths.map(_rpMoName),datasets:dsets},
        {width:600,height:260,title:R.year?(isEN?'Waste '+y+' — distribution by code':'Deseuri '+y+' — distributie pe coduri'):(isEN?'Waste Q'+q+' — distribution by code':'Deseuri T'+qR+' — distributie pe coduri'),unit:'kg',chartOptions:{scales:{x:{stacked:true},y:{stacked:true,beginAtZero:true}},plugins:{legend:{labels:{font:{size:PAL_FONT.small}}}}}}));
    }
  }catch(e){console.warn(R.year?'Grafice PV anual esuate:':'Grafice trimestrial esuate:',e)}
  return charts;
}
async function genTrimestrial(q,opts){var isEN=CFG.lang==='en';
  // bifa de pe pagina Rapoarte se citeste inainte de primul await (pagina poate fi alta dupa el)
  var _pvEl=(typeof document!=='undefined'&&document.getElementById)?document.getElementById('rap-trim-pv'):null;
  var pv=opts&&opts.pv!=null?!!opts.pv:!!(_pvEl&&_pvEl.checked);
  if(!await checkIncompleteIaam())return;
  showGen(isEN?'Generating quarterly report Q'+q+'...':'Se genereaza raportul trimestrial T'+q+'...');
  try{
  const y=A.year;
  const qM={1:[1,2,3],2:[4,5,6],3:[7,8,9],4:[10,11,12]};
  const qLabels={1:'I',2:'II',3:'III',4:'IV'};
  const ms=qM[q][0],me=qM[q][2];
  const R=await _rpData(y,ms,me);
  const QLY=R.QLY;
  const body=[];
  const actConcl=await _rpBody(R,body,pv);
  const measures=_rpMeasures(R);
  const conclusions=_rpConclusions(R,actConcl);
  const charts=await _rpCharts(R);
  var children;
  if(!pv){
    children=[...wCover(isEN?'Quarterly Activity Report\nQ'+q+' — '+y:'Raport Trimestrial de Activitate\nTrimestrul '+qLabels[q]+' — '+y,CFG.cpiaam_name+(isEN?'\nPeriod: ':'\nPerioada: ')+R.dtStart+' – '+R.dtEnd)];
    children.push(...body);
    children.push(wPB());children.push(wH1(isEN?'10. Measures and Recommendations':'10. Masuri si Recomandari'));children.push(wSp(40));children.push(...measures);
    children.push(wPB());children.push(wH1(isEN?'11. Conclusions':'11. Concluzii'));children.push(wSp(40));children.push(...conclusions);
    if(charts.length){children.push(wPB());children.push(wH1(isEN?'12. Chart Analysis Q'+q:'12. Analize Grafice T'+qLabels[q]));children.push(wSp(40));children.push(...charts)}
    children.push(...wSigBlock());
  } else {
    // D1: acelasi continut in scheletul PV-ului (antet, ordinea de zi, participantii, diverse, semnaturi, anexe), ca PV-ul anual
    var coordN=(getCoord()||{}).name;
    children=await _pvSkeleton({y:y,reviewEn:'QUARTERLY REVIEW — Q'+q+' '+y,reviewRo:'ANALIZA TRIMESTRIALA — TRIMESTRUL '+qLabels[q]+' '+y,nrYear:q===4?y+1:y,footerEn:'Quarterly minutes Q'+q+' '+y,footerRo:'PV Trimestrial T'+q+' '+y},{
      agenda:_rpAgenda(R),
      iii:async function(c){c.push(wH1(isEN?'III. PROCEEDINGS OF THE MEETING':'III. DESFASURAREA SEDINTEI',WC.navy));c.push(wSp(40));
        c.push(wP(isEN?(coordN||'The IPC coordinator')+' presented the activity of '+QLY+' (period '+R.dtStart+' – '+R.dtEnd+'), by agenda item:':(coordN||'Coordonatorul '+_team('g'))+' a prezentat activitatea din '+QLY+' (perioada '+R.dtStart+' – '+R.dtEnd+'), pe punctele ordinii de zi:',{size:20}));c.push(wSp(60));
        c.push(...body)},
      iv:async function(c){c.push(wPB());c.push(wH1(isEN?'IV. MEASURES AND RECOMMENDATIONS FOR THE NEXT QUARTER':'IV. MASURI SI RECOMANDARI PENTRU TRIMESTRUL URMATOR',WC.navy));c.push(wSp(40));
        c.push(wP(isEN?'Following the discussion, the Committee agreed on the following measures, with responsible persons and deadlines:':'In urma dezbaterilor, Comisia a stabilit urmatoarele masuri, cu responsabili si termene:',{size:20}));c.push(wSp(40));c.push(...measures);c.push(wSp(100))},
      vi:async function(c){c.push(wH1(isEN?'VI. CONCLUSIONS':'VI. CONCLUZII',WC.navy));c.push(wSp(40));
        c.push(wP(isEN?'Following the review of '+QLY+', the Committee noted:':'In urma analizei activitatii din '+QLY+', Comisia a retinut:',{size:20}));c.push(wSp(20));c.push(...conclusions)},
      charts:async function(c){if(charts.length){c.push(wPB());c.push(wH1((isEN?'SUMMARY CHARTS ':'GRAFICE SINTEZA ')+QLY,WC.navy));c.push(wSp(40));c.push(...charts);c.push(wSp(80))}},
      annexes:[isEN?['Attendance list — members of the IPC Committee','Signed in original']:['Lista de prezenta — membrii Comisiei de Monitorizare IAAM','Semnata in original'],
        isEN?['HAI Analysis '+y,'IPC team internal document']:['Analiza IAAM '+y,'Document intern '+_teamAl()],
        isEN?['Microbiology report '+QLY,'Generated from the laboratory data']:['Raportul microbiologic '+QLY,'Generat din datele de laborator'],
        isEN?['Quality control analysis '+y,'IPC team internal document']:['Analiza autocontrolului '+y,'Document intern '+_teamAl()],
        isEN?['Medical waste analysis '+y,'IPC team internal document']:['Analiza deseurilor medicale '+y,'Document intern '+_teamAl()],
        isEN?['Patient activity statistics '+QLY,'Hospital statistician']:['Situatia miscarii bolnavilor '+QLY,'Statistician spital']]
    });
  }
  var _pvTag=cpv('team.fileTag')?cpv('team.fileTag')+'_':'';
  await saveDocx(makeDoc(children,pv?(isEN?'IPC Committee Minutes Q'+q+' '+y:'PV Sedinta'+_teamTag()+' T'+qLabels[q]+' '+y):(isEN?'Quarterly Report Q'+q+' '+y:'Raport Trimestrial T'+qLabels[q]+' '+y),
    pv?(isEN?'IPC_Committee_Minutes_Q'+q+'_'+y:'PV_Sedinta_'+_pvTag+'T'+q+'_'+y):(isEN?'Quarterly_Report_Q'+q+'_'+y:'Raport_T'+q+'_'+y)),
    pv?(isEN?'IPC_Committee_Minutes_Q'+q+'_'+y+'.docx':'PV_Sedinta_'+_pvTag+'T'+q+'_'+y+'.docx'):((isEN?'Quarterly_Report_Q':'Raport_Trimestrial_T')+q+'_'+y+'.docx'));
  logActivity(isEN?'Generated Quarterly Report Q'+q+' '+y:'Generat Raport Trimestrial T'+q+' '+y);
  }finally{hideGen()}
}

// ── PV Sedinta CPIAAM ──
// v12.60: PV Sedinta CPIAAM — rescris ca act oficial al comitetului (decizii + responsabili + termene),
// diferentiat clar de Raportul Anual (care ramane documentul tehnic detaliat).
// Structura urmeaza Ord. 1101/2016 art. privind Comitetul de Prevenire IAAM + practica standard PV.
// 0.43 (T2, D1) - scheletul procesului-verbal de sedinta, scos din genPVCPIAAM si folosit de PV-ul anual si de varianta PV a raportului trimestrial:
// antetul (nr. / data, loc, ora, prezidat de, baza legala), I. ordinea de zi, II. participantii (cu randuri libere), III–IV si VI de la apelant,
// V. diverse, fraza de inchidere, graficele apelantului, VII. semnaturile, VIII. anexele. Ce se completeaza de mana ramane cu linii goale.
// P = {y, reviewEn, reviewRo, nrYear, footerEn, footerRo}; S = {agenda:[...], iii, iv, vi, charts: async function(children), annexes:[[denumire, status]]}.
async function _pvSkeleton(P,S){var isEN=CFG.lang==='en';
    const y=P.y;
    const coord=getCoord();
    const mgr=getMgr();
    const dirMed=getP('director_medical');
    const asPr=getP('asistent_igiena');
    const children=[];

    // ── HEADER FORMAL ──
    children.push(wP([wTR((CFG.hospital_name||(isEN?'HOSPITAL':'SPITAL')).toUpperCase(),{bold:true,size:24,color:WC.navy})],{align:AlignmentType.CENTER}));
    children.push(wP([wTR(isEN?'Infection Prevention and Control (IPC) Team':(_teamIsCpiaam()?'Compartimentul de Prevenire a Infectiilor Asociate Asistentei Medicale (CPIAAM)':_team('n','cap')),{size:20,color:WC.gray})],{align:AlignmentType.CENTER}));
    children.push(wSp(200));
    children.push(wP([wTR(isEN?'MINUTES':'PROCES-VERBAL',{bold:true,size:36,color:WC.navy})],{align:AlignmentType.CENTER}));
    children.push(wP([wTR(isEN?'of the Meeting of the Infection Prevention and Control (IPC) Committee':'al Sedintei Comisiei de Prevenire a Infectiilor Asociate Asistentei Medicale',{size:22,color:WC.dark})],{align:AlignmentType.CENTER}));
    children.push(wP([wTR(isEN?P.reviewEn:P.reviewRo,{bold:true,size:26,color:WC.dark})],{align:AlignmentType.CENTER}));
    children.push(wSp(120));

    // Identificare sedinta
    const WI=[3000,6026];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WI,rows:[
      new TableRow({children:[
        new TableCell({borders:BRDS,width:{size:WI[0],type:WidthType.DXA},margins:MARG,children:[wP([wTR(isEN?'Minutes no. / date:':'Nr. / Data PV:',{bold:true,size:18})])]}),
        new TableCell({borders:BRDS,width:{size:WI[1],type:WidthType.DXA},margins:MARG,children:[wP([wTR((isEN?'No. ___________ of _____._____.':'Nr. ___________ din _____._____.')+P.nrYear,{size:18})])]})
      ]}),
      new TableRow({children:[
        new TableCell({borders:BRDS,width:{size:WI[0],type:WidthType.DXA},margins:MARG,children:[wP([wTR(isEN?'Venue:':'Loc:',{bold:true,size:18})])]}),
        new TableCell({borders:BRDS,width:{size:WI[1],type:WidthType.DXA},margins:MARG,children:[wP([wTR(isEN?'Meeting room, '+(CFG.hospital_name||'Hospital'):'Sala de sedinte, '+(CFG.hospital_name||'Spital'),{size:18})])]})
      ]}),
      new TableRow({children:[
        new TableCell({borders:BRDS,width:{size:WI[0],type:WidthType.DXA},margins:MARG,children:[wP([wTR(isEN?'Time:':'Ora:',{bold:true,size:18})])]}),
        new TableCell({borders:BRDS,width:{size:WI[1],type:WidthType.DXA},margins:MARG,children:[wP([wTR('___________',{size:18})])]})
      ]}),
      new TableRow({children:[
        new TableCell({borders:BRDS,width:{size:WI[0],type:WidthType.DXA},margins:MARG,children:[wP([wTR(isEN?'Chaired by:':'Prezidat de:',{bold:true,size:18})])]}),
        new TableCell({borders:BRDS,width:{size:WI[1],type:WidthType.DXA},margins:MARG,children:[wP([wTR((coord.name||'___________')+(isEN?' — IPC Coordinator':' — Coordonator '+_team('s')),{size:18})])]})
      ]}),
      new TableRow({children:[
        new TableCell({borders:BRDS,width:{size:WI[0],type:WidthType.DXA},margins:MARG,children:[wP([wTR(isEN?'Legal basis:':'Baza legala:',{bold:true,size:18})])]}),
        new TableCell({borders:BRDS,width:{size:WI[1],type:WidthType.DXA},margins:MARG,children:[wP([wTR(!_roTermOn('regulations.mainOrder','OMS 1101/2016')?cpv('regulations.mainOrderLong')+'; '+cpv('regulations.surveillanceBasis')+'; '+cpv('regulations.wasteOrder'):cpv('regulations.mainOrder')+'; '+cpv('regulations.wasteOrder')+'; '+_roTerm('regulations.surveillanceBasis','Legea nr. 95/2006; ECDC Technical Guidance on HCAI Surveillance',isEN?'Law no. 95/2006; ECDC Technical Guidance on HCAI Surveillance':'Legea nr. 95/2006; ECDC Technical Guidance on HCAI Surveillance'),{size:18})])]})
      ]})
    ]}));
    children.push(wSp(120));

    // ── I. ORDINEA DE ZI ──
    children.push(wH1(isEN?'I. AGENDA':'I. ORDINEA DE ZI',WC.navy));children.push(wSp(40));
    S.agenda.forEach(function(t){children.push(wP(t,{size:20}))});
    children.push(wSp(80));

    // ── II. LISTA PARTICIPANTILOR ──
    children.push(wH1(isEN?'II. LIST OF PARTICIPANTS':'II. LISTA PARTICIPANTILOR',WC.navy));children.push(wSp(40));
    const WP_=[500,3200,3200,2126];
    var partRows=[wTblHead(isEN?['No.','Full name','Department / Position','Signature']:['Nr.','Nume si prenume','Structura / Functie','Semnatura'],WP_)];
    (CFG.personnel||[]).forEach(function(p,i){
      var role=(typeof roleName==='function')?roleName(p.role):(p.role||'');
      var functie=p.title||role||'—';
      partRows.push(wTblRow([String(i+1),p.name||'—',functie,''],WP_,i%2===1));
    });
    // 3 randuri libere pentru membri neinregistrati in aplicatie
    for(var k=(CFG.personnel||[]).length;k<(CFG.personnel||[]).length+3;k++){
      partRows.push(wTblRow([String(k+1),'','',''],WP_,k%2===1));
    }
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WP_,rows:partRows}));
    children.push(wSp(120));

    await S.iii(children);

    await S.iv(children);

    // ── V. DIVERSE ──
    children.push(wH1(isEN?'V. ANY OTHER BUSINESS':'V. DIVERSE',WC.navy));children.push(wSp(40));
    children.push(wP(isEN?'Under "Any other business", comments were made by:':'La punctul „Diverse" au intervenit cu observatii:',{size:20}));
    for(var di=0;di<3;di++){
      children.push(wP('Dr. _______________________________ : __________________________________________________________',{size:18}));
      children.push(wSp(20));
    }
    children.push(wSp(40));
    children.push(wP(isEN?'No proposals were made other than those recorded above. The meeting closed at _________.':'Nu au fost inregistrate alte propuneri fata de cele consemnate. Sedinta s-a incheiat la ora _________.',{size:20}));
    children.push(wSp(100));

    await S.vi(children);
    children.push(wP(isEN?'These minutes were drawn up in ___ original copies, signed by all Committee members present, and will be archived by the IPC team, with one copy sent to the hospital manager and to the Medical Council.':'Prezentul Proces-Verbal a fost intocmit in ___ exemplare originale, semnat de toti membrii Comisiei prezenti, si va fi arhivat la nivelul '+_team('g')+' cu transmiterea unui exemplar la Managerul unitatii si la Consiliul Medical.',{size:18,italic:true}));
    children.push(wSp(100));


    await S.charts(children);

    // ── VII. SEMNATURI structurate pe roluri-cheie ──
    children.push(wH1(isEN?'VII. SIGNATURES':'VII. SEMNATURI',WC.navy));children.push(wSp(60));
    var sigs=[
      {titlu:isEN?'HOSPITAL MANAGER':'MANAGER SPITAL',persoana:mgr&&mgr.name!=='—'?mgr:{name:''}},   // fara manager in Configurare: linie goala de completat, nu semnatura lipsa
      {titlu:isEN?'IPC COORDINATOR':'COORDONATOR '+_team('s','up'),persoana:coord&&coord.name!=='—'?coord:null},
      {titlu:isEN?'MEDICAL DIRECTOR':'DIRECTOR MEDICAL',persoana:dirMed&&dirMed.name!=='—'?dirMed:null},
      {titlu:isEN?'IPC LEAD NURSE':'ASISTENT PRINCIPAL '+_team('s','up'),persoana:asPr&&asPr.name!=='—'?asPr:null}
    ];
    sigs.forEach(function(s){
      if(!s.persoana)return;
      children.push(wP([wTR(s.titlu,{bold:true,size:20,color:WC.navy})]));
      children.push(wP(s.persoana.name||'__________________________',{size:20}));
      children.push(wP([wTR(isEN?'Signature: ___________________________':'Semnatura: ___________________________',{size:18,color:WC.gray})]));
      children.push(wSp(60));
    });
    children.push(wSp(80));

    // ── VIII. LISTA ANEXELOR ──
    children.push(wH1(isEN?'VIII. LIST OF ANNEXES':'VIII. LISTA ANEXELOR',WC.navy));children.push(wSp(40));
    const WA=[500,5500,3026];
    var anxRows=[wTblHead(isEN?['No.','Annex title','Status']:['Nr.','Denumire anexa','Status'],WA)];
    var anexe=S.annexes;
    anexe.forEach(function(a,i){anxRows.push(wTblRow([String(i+1),a[0],a[1]],WA,i%2===1))});
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WA,rows:anxRows}));
    children.push(wSp(80));
    children.push(wP([wTR(isEN?(CFG.hospital_name||'Hospital')+' • '+(CFG.cpiaam_name||'IPC team')+' • '+P.footerEn+' • Internal document • Retained for 5 years':(CFG.hospital_name||'Spital')+' • '+(CFG.cpiaam_name||_team('s'))+' • '+P.footerRo+' • Document intern • Arhivare 5 ani',{size:14,color:WC.gray,italic:true})],{align:AlignmentType.CENTER}));

    return children;
}

async function genPVCPIAAM(opts){var isEN=CFG.lang==='en';
  // 1.2 (comparatia cu CPIAAM 14.27) - PV-ul anual e scurt implicit, ca in CPIAAM (cardul promite „rezumate scurte cu trimitere la Raport ca anexa”):
  // la III doar tabelul „Sumar executiv”, cu trimitere la Raportul Anual (Anexa 2), fara graficele de sinteza; masurile (IV) si concluziile
  // numerotate (VI) raman, din aceleasi cifre. Bifa „cu continutul integral” (rap-pv-full) da documentul de la 0.43 T3, neschimbat.
  // Bifa se citeste inainte de primul await (pagina poate fi alta dupa el).
  var _fullEl=(typeof document!=='undefined'&&document.getElementById)?document.getElementById('rap-pv-full'):null;
  var full=opts&&opts.full!=null?!!opts.full:!!(_fullEl&&_fullEl.checked);
  showGen(isEN?'Generating the IPC committee meeting minutes...':'Se genereaza PV Sedinta'+_teamTag()+'...');
  try{
    // 0.43 (T3) - PV-ul anual = _pvSkeleton + acelasi continut ca raportul trimestrial, pe an (_rpData(an,1,12)): sectiunile 0–9 (_rpBody), masurile
    // din recomandarile analizelor (_rpMeasures, D2), concluziile numerotate (_rpConclusions), ordinea de zi (_rpAgenda) si graficele (_rpCharts).
    // Pana la 0.43 T2: rezumate scurte, o lista fixa de masuri si concluzii scrise de mana.
    const y=A.year;
    const R=await _rpData(y,1,12);
    const au=R.au,totD=R.totDes;
    const coord=getCoord();
    const ny=y+1;
    const body=[];
    const actConcl=await _rpBody(R,body,true);
    const measures=_rpMeasures(R),conclusions=_rpConclusions(R,actConcl),charts=full?await _rpCharts(R):[];
    const children=await _pvSkeleton({y:y,reviewEn:'ANNUAL REVIEW — YEAR '+y,reviewRo:'ANALIZA ANUALA — ANUL '+y,nrYear:y+1,footerEn:'Annual minutes '+y,footerRo:'PV Anual '+y},{
    agenda:_rpAgenda(R),
    iii:async function(children){
    children.push(wH1(isEN?'III. PROCEEDINGS OF THE MEETING':'III. DESFASURAREA SEDINTEI',WC.navy));children.push(wSp(40));
    children.push(wP(isEN?(coord.name||'The IPC coordinator')+' presented the summary of the IPC team activity in '+y+', referring to the attached Annual Report (Annex 2) for the technical and analytical details.':(coord.name||'Coordonatorul '+_team('g'))+' a prezentat rezumatul activitatii '+_team('g')+' in anul '+y+', cu trimitere la Raportul Anual atasat (Anexa 2) pentru detaliile tehnice si analitice.',{size:20}));
    children.push(wSp(60));
    if(full)children.push(...body);
    else{children.push(_rpSummaryTable(R));children.push(wSp(40));
      children.push(wP(isEN?'The analysis by section (hospital activity, HAI, quality control, waste, biocides, antibiotics, audits, training, comparison with the previous year) is in the Annual Report, Annex 2; the conclusions below are drawn from it.':'Analiza pe sectiuni (miscarea bolnavilor, IAAM, autocontrol, deseuri, biocide, antibiotice, audituri, instruire, comparatia cu anul anterior) este in Raportul Anual, Anexa 2; concluziile de mai jos sunt trase din ea.',{size:20,italics:true}));}
    },
    iv:async function(children){
    children.push(wPB());
    children.push(wH1((isEN?'IV. MEASURES AND RECOMMENDATIONS FOR ':'IV. MASURI SI RECOMANDARI PENTRU ')+ny,WC.navy));children.push(wSp(40));
    children.push(wP(isEN?'Measures proposed for discussion. The Committee decides in the meeting which ones it adopts and fills in the responsible person and the deadline:':'Masuri propuse spre dezbatere. Comisia hotaraste in sedinta pe care le adopta si completeaza responsabilul si termenul:',{size:20}));
    children.push(wSp(40));
    children.push(...measures);
    children.push(wSp(100));
    },
    vi:async function(children){
    children.push(wH1(isEN?'VI. CONCLUSIONS':'VI. CONCLUZII',WC.navy));children.push(wSp(40));
    children.push(wP(isEN?'Following the comprehensive review of the IPC team activity for '+y+', the Committee noted:':'In urma analizei comprehensive a activitatii '+_team('g')+' pentru anul '+y+', Comisia a retinut:',{size:20}));
    children.push(wSp(20));
    children.push(...conclusions);
    children.push(wSp(80));
    },
    charts:async function(c){if(!charts.length)return;c.push(wPB());c.push(wH1((isEN?'SUMMARY CHARTS ':'GRAFICE SINTEZA ')+y,WC.navy));c.push(wSp(40));c.push(...charts);
      c.push(wP(isEN?'(For the detailed analysis, see the Annual Report attached as Annex 2)':'(Pentru analiza detaliata, a se vedea Raportul Anual atasat ca Anexa 2)',{size:16,italic:true,color:WC.gray}));c.push(wSp(80));},
    annexes:[
      isEN?['Attendance list — members of the IPC Committee','Signed in original']:['Lista de prezenta — membrii Comisiei de Monitorizare IAAM','Semnata in original'],
      isEN?['IPC Annual Activity Report '+y+' (detailed technical document)','Prepared by the IPC team — '+(coord.name||'Coordinator')]:['Raport Anual de Activitate '+_teamAl()+' '+y+' (document tehnic detaliat)','Elaborat '+_teamBy()+' — '+(coord.name||'Coordonator')],
      isEN?['HAI Analysis '+y,'IPC team internal document']:['Analiza IAAM '+y,'Document intern '+_teamAl()],
      isEN?['Microbiological quality control analysis '+y+' ('+au.length+' samples)','IPC team internal document']:['Analiza autocontrolului microbiologic '+y+' ('+roNum(au.length,'probe','proba')+')','Document intern '+_teamAl()],
      isEN?['Medical waste analysis '+y+' ('+fn(Math.round(totD*100)/100)+' kg)','IPC team internal document']:['Analiza deseurilor medicale '+y+' ('+fn(Math.round(totD*100)/100)+' kg)','Document intern '+_teamAl()],
      isEN?['Biocide balance '+y+' and requirements '+ny,'Prepared by the IPC team + Finance Office']:['Balanta biocide '+y+' si necesar '+ny,'Elaborat '+_teamBy()+' + Birou Financiar'],
      isEN?['Operational beds '+y,'Attached (the figures reported to '+cpv('authorities.publicHealthDir')+')']:['Situatia paturilor functionale '+y,'Anexat — '+phDir('n')],
      isEN?['Patient activity statistics '+y,'Hospital statistician']:['Situatia miscarii bolnavilor '+y,'Statistician spital'],
      isEN?['Pharmacovigilance Committee minutes '+y,'Separate document — cross-reference']:['PV Comisia Farmacovigilenta '+y,'Document separat — referinta incrucisata']
    ]});

    await saveDocx(makeDoc(children,(isEN?'IPC Committee Minutes ':'PV Sedinta'+_teamTag()+' ')+y,(isEN?'IPC_Committee_Minutes_':'PV_Sedinta_'+(cpv('team.fileTag')?cpv('team.fileTag')+'_':''))+y),(isEN?'IPC_Committee_Minutes_':'PV_Sedinta_'+(cpv('team.fileTag')?cpv('team.fileTag')+'_':''))+y+'.docx');
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera procesul-verbal.','Could not generate the minutes document.')}
  finally{hideGen()}
}

// ═════════════════════════════════════════════════════════════
// v12.75 — Helpers pentru rapoarte profesionale (foundation)
// ═════════════════════════════════════════════════════════════

// wChartImage — randeaza un grafic Chart.js pe canvas ascuns → PNG → ImageRun in docx
// chartType: 'line'|'bar'|'pie'|'doughnut'|'horizontalBar'
// data: Chart.js data object
// opts: {width:550,height:280,chartOptions:{...Chart.js options...}, title:'...', caption:'...'}
// fundalul alb al graficelor din Word, desenat sub grafic (fundalul pus inainte de `new Chart` se pierdea cand Chart.js redimensiona canvasul; un PNG
// transparent iese negru in unele programe)
var W_CHART_PAPER={id:'wPaper',beforeDraw:function(ch){var x=ch.ctx;x.save();x.globalCompositeOperation='destination-over';x.fillStyle=pal('paper',true);x.fillRect(0,0,ch.width,ch.height);x.restore()}};
async function wChartImage(chartType,data,opts){var isEN=CFG.lang==='en';
  opts=opts||{};var width=opts.width||550,height=opts.height||280;var dpi=2; // HiDPI
  var {ImageRun}=docx;
  if(typeof Chart==='undefined')return wP(isEN?'(chart unavailable — Chart.js is not loaded)':'(grafic indisponibil — Chart.js nu e incarcat)',{italic:true,color:WC.gray});
  var canvas=document.createElement('canvas');
  // canvasul are marimea de pe hartie: Chart.js il mareste singur cu devicePixelRatio. Pana la 1.3 era marit si aici, deci desenul iesea de doua ori
  // mai mare, iar pe hartie textul graficelor cadea la jumatate (6 pt in loc de 11 px)
  canvas.width=width;canvas.height=height;
  canvas.style.cssText='position:absolute;left:-10000px;top:-10000px;width:'+width+'px;height:'+height+'px';
  document.body.appendChild(canvas);
  // 0.32 (40) - un grafic pentru Word e pe hartie alba: textul si grila pe paleta documentelor, si cand ecranul e intunecat
  var _cdC=Chart.defaults.color,_cdB=Chart.defaults.borderColor;palChartDefaults(true);
  try{
    var chartType_=chartType==='horizontalBar'?'bar':chartType;
    // 0.32 (43) - fontul, marimile si legenda (sus) vin din palChartDefaults, ca pe ecran. Pluginurile din chartOptions se
    // adauga peste cele de baza: inainte le inlocuiau, deci graficele cu legenda ascunsa pierdeau si titlul.
    var co=opts.chartOptions||{};
    var basePlugins={title:opts.title?{display:true,text:opts.title}:{display:false}};
    var baseOpts={responsive:false,animation:false,devicePixelRatio:dpi,maintainAspectRatio:false};
    if(chartType==='horizontalBar')baseOpts.indexAxis='y';
    var o=Object.assign(baseOpts,co);o.plugins=Object.assign(basePlugins,co.plugins||{});
    // unitatea pe axa valorilor (opts.unit) si tick-uri intregi la numarari (opts.count); la barele orizontale axa valorilor e x
    if(opts.unit||opts.count){var vk=o.indexAxis==='y'?'x':'y';o.scales=Object.assign({},o.scales);var ax=o.scales[vk]=Object.assign({beginAtZero:true},o.scales[vk]);
      if(opts.unit)ax.title=palAxis(opts.unit);if(opts.count)ax.ticks=Object.assign({},ax.ticks,{precision:0})}
    var chart=new Chart(canvas,{type:chartType_,data:data,options:o,plugins:[W_CHART_PAPER]});
    await new Promise(function(r){setTimeout(r,80)}); // ensure render
    var dataUrl=canvas.toDataURL('image/png');
    chart.destroy();
    var bin=atob(dataUrl.split(',')[1]);
    var bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    var para=new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:120,after:60},
      children:[new ImageRun({data:bytes,transformation:{width:width,height:height}})]});
    return para;
  }catch(e){
    console.warn('wChartImage failed:',e);
    return wP((isEN?'(chart unavailable: ':'(grafic nedisponibil: ')+e.message+')',{italic:true,color:WC.gray});
  }finally{canvas.remove();Chart.defaults.color=_cdC;Chart.defaults.borderColor=_cdB}
}
// wChartCaption — legenda sub grafic
function wChartCaption(text){return wP([wTR(text,{size:16,italic:true,color:WC.gray})],{align:AlignmentType.CENTER,before:0,after:100})}

// wSparkline — mini-grafic Unicode (8 nivele: ▁▂▃▄▅▆▇█) dintr-o serie numerica
function wSparkline(series){
  if(!series||!series.length)return '';
  var max=Math.max.apply(null,series),min=Math.min.apply(null,series);
  var chars=['\u2581','\u2582','\u2583','\u2584','\u2585','\u2586','\u2587','\u2588'];
  var range=max-min;
  return series.map(function(v){
    if(range===0)return chars[0];
    var idx=Math.min(7,Math.max(0,Math.round((v-min)/range*7)));
    return chars[idx];
  }).join('');
}

// wKpiCard — card KPI color-coded (paragraph cu bordura colorata)
function wKpiCard(label,value,status,subtitle){
  // status: 'good'|'warn'|'bad'|null
  var bg=status==='good'?WC.bgGreen:status==='warn'?WC.bgAmber:status==='bad'?palDoc('alarm-bg'):WC.bgBlue;
  var border=status==='good'?WC.green:status==='warn'?WC.amber:status==='bad'?WC.red:WC.blue;
  var txt=status==='good'?palDoc('ok'):status==='warn'?palDoc('warn-ink'):status==='bad'?palDoc('alarm'):palDoc('info');
  return new Table({width:{size:9026,type:WidthType.DXA},columnWidths:[9026],rows:[new TableRow({children:[
    new TableCell({borders:{top:{style:BorderStyle.SINGLE,size:1,color:border},bottom:{style:BorderStyle.SINGLE,size:1,color:border},left:{style:BorderStyle.SINGLE,size:12,color:border},right:{style:BorderStyle.SINGLE,size:1,color:border}},
      shading:{type:ShadingType.CLEAR,fill:bg},margins:{top:100,bottom:100,left:200,right:140},
      children:[
        new Paragraph({children:[wTR(label,{size:18,color:txt,bold:false})]}),
        new Paragraph({children:[wTR(value,{size:28,color:txt,bold:true})],spacing:{before:40,after:40}}),
        subtitle?new Paragraph({children:[wTR(subtitle,{size:15,color:txt,italic:true})]}):new Paragraph({children:[]})
      ]})
  ]})]});
}

// wBenchmarkPanel — tabel cu comparatii vs referinte
// items: [{label, userValue, userUnit, bmKey:{cat,key}, statusText?}]
// 1.0 G0-e (A20) - o sectiune „Comparatie cu referinte” apare doar daca macar un indicator are o valoare de referinta de comparat
// (fara profil, in editia europeana, multe sunt scoase: tabelul iesea numai cu „—”).
function bmHasAny(items){return (items||[]).some(function(it){return !!(it&&it.bmKey&&bm_compare(it.bmKey[0],it.bmKey[1],it.userValue))})}
// 1.0 G0-e (A1) - cifrele din tabel cu separatoarele limbii si cel mult 2 zecimale (pana la 1.0 String(v): „56.35858335745995 %”)
function wBenchmarkPanel(items){var isEN=CFG.lang==='en';
  var rows=[];
  var W=[3200,1400,1400,1400,1626];
  rows.push(wTblHead(isEN?['Indicator','Hospital value','Reference','Delta','Status']:['Indicator','Valoare unitate','Referinta','Delta','Status'],W));
  items.forEach(function(it,i){
    var c=bm_compare(it.bmKey[0],it.bmKey[1],it.userValue);
    if(!c){
      rows.push(wTblRow([it.label,(it.userValue==null?'—':fnr(it.userValue,2))+' '+(it.userUnit||''),'—','—','—'],W,i%2===1));
    }else{
      var b=c.benchmark;
      // 1.0 G0-e (A5): diferenta dintre doua procente e in puncte procentuale („+13.1 pp”), nu in % (pana la 1.0 „+13.1%”)
      var deltaStr=(c.delta>=0?'+':'')+fnr(c.delta,2)+(b.unit==='%'?' pp':b.unit)+' ('+(c.pctDelta>=0?'+':'')+fnd(c.pctDelta,1)+'%)';   // 1.0 G0-f: o zecimala si la diferenta relativa („-6.0%” langa „+43.7%”)
      rows.push(wTblRow([
        it.label,
        fnr(it.userValue,2)+' '+(it.userUnit||b.unit),
        fnr(b.value,2)+b.unit+' ('+b.source.split('—')[0].trim()+')',
        deltaStr,
        {text:(c.statusIcon?c.statusIcon+' ':'')+c.interpret,bold:true,color:c.statusColor}
      ],W,i%2===1,!c.better));
    }
  });
  return new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:rows});
}

// wCorrelationInsight — box evidentiat cu insight cross-module
function wCorrelationInsight(title,text,severity){
  var bg=severity==='high'?palDoc('alarm-bg'):severity==='medium'?WC.bgAmber:WC.bgBlue;
  var border=severity==='high'?WC.red:severity==='medium'?WC.amber:WC.blue;
  return new Table({width:{size:9026,type:WidthType.DXA},columnWidths:[9026],rows:[new TableRow({children:[
    new TableCell({borders:{top:{style:BorderStyle.SINGLE,size:1,color:border},bottom:{style:BorderStyle.SINGLE,size:1,color:border},left:{style:BorderStyle.SINGLE,size:16,color:border},right:{style:BorderStyle.SINGLE,size:1,color:border}},
      shading:{type:ShadingType.CLEAR,fill:bg},margins:{top:100,bottom:100,left:200,right:140},
      children:[
        new Paragraph({children:[wTR(title,{size:20,bold:true,color:WC.dark})]}),
        new Paragraph({children:[wTR(text,{size:18,color:WC.dark})],spacing:{before:40}})
      ]})
  ]})]});
}

// wDataRecommendation — recomandare data-driven targetata
// target: ex "Sectia Chirurgie" | actions: [string]
function wDataRecommendation(target,actions){
  var kids=[new Paragraph({children:[wTR('\u27A4 '+target,{bold:true,size:20,color:WC.navy})],spacing:{before:80,after:40}})];
  (actions||[]).forEach(function(a,i){
    kids.push(new Paragraph({children:[wTR((i+1)+'. '+a,{size:18})],indent:{left:360},spacing:{after:40}}));
  });
  return kids;
}

// wExecutiveSummary — prima pagina cu highlights
// highlights: [{label, value, status, trend?}]
function wExecutiveSummary(title,subtitle,highlights,intro){var isEN=CFG.lang==='en';
  var kids=[];
  kids.push(wP([wTR(title,{bold:true,size:36,color:WC.navy})],{align:AlignmentType.CENTER,before:200,after:60}));
  if(subtitle)kids.push(wP([wTR(subtitle,{size:22,color:WC.gray,italic:true})],{align:AlignmentType.CENTER,after:200}));
  if(intro)kids.push(wP(intro,{size:20,after:200}));
  kids.push(wH2(isEN?'Key indicators':'Indicatori cheie',WC.teal));kids.push(wSp(40));
  // 2-column grid of KPI cards
  var W=[4513,4513];
  var pairs=[];
  for(var i=0;i<highlights.length;i+=2){
    pairs.push([highlights[i],highlights[i+1]||null]);
  }
  pairs.forEach(function(pair){
    var cells=pair.map(function(h){
      if(!h)return new TableCell({borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE}},width:{size:4513,type:WidthType.DXA},children:[new Paragraph({children:[]})]});
      var bg=h.status==='good'?WC.bgGreen:h.status==='warn'?WC.bgAmber:h.status==='bad'?palDoc('alarm-bg'):WC.bgBlue;
      var border=h.status==='good'?WC.green:h.status==='warn'?WC.amber:h.status==='bad'?WC.red:WC.blue;
      var txt=h.status==='good'?palDoc('ok'):h.status==='warn'?palDoc('warn-ink'):h.status==='bad'?palDoc('alarm'):palDoc('info');
      return new TableCell({
        borders:{top:{style:BorderStyle.SINGLE,size:1,color:border},bottom:{style:BorderStyle.SINGLE,size:1,color:border},left:{style:BorderStyle.SINGLE,size:12,color:border},right:{style:BorderStyle.SINGLE,size:1,color:border}},
        shading:{type:ShadingType.CLEAR,fill:bg},margins:{top:120,bottom:120,left:200,right:140},width:{size:4513,type:WidthType.DXA},
        children:[
          new Paragraph({children:[wTR(h.label,{size:16,color:txt})]}),
          new Paragraph({children:[wTR(String(h.value),{size:32,color:txt,bold:true})],spacing:{before:40,after:40}}),
          new Paragraph({children:[wTR((h.trend||'')+(h.subtitle||''),{size:15,color:txt,italic:true})]})
        ]
      });
    });
    kids.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:[new TableRow({children:cells})]}));
    kids.push(wSp(60));
  });
  return kids;
}

// wAbbreviationsGlossary — tabel de abrevieri, organizat pe categorii. Optional filter: array de cat.
function wAbbreviationsGlossary(filterCats){var isEN=CFG.lang==='en';
  var kids=[wH1(isEN?'Glossary of Abbreviations':'Glosar Abrevieri',WC.gray),wSp(40)];
  kids.push(wP(isEN?'Terms and abbreviations used in this report, according to international references (WHO, ECDC) and the applicable legislation and guidance ('+cpv('regulations.mainOrder')+'; '+cpv('termsEn.disinfectionOrder')+'; '+cpv('regulations.wasteOrder')+').':'Termenii si abrevierile utilizate in acest raport, conform referintelor internationale (WHO, ECDC) si legislatiei nationale ('+glossaryLaws()+').',{size:16,italic:true,color:WC.gray}));
  kids.push(wSp(80));
  var cats={};ABBREVIATIONS.forEach(function(a){if(!cats[a.cat])cats[a.cat]=[];cats[a.cat].push(a)});
  var order=['IPC','Germeni','Infectii','Dispozitive','ATB','Metodologie','Organizatii','Sectii'];
  var W=[1800,7226];
  order.forEach(function(catName){
    if(!cats[catName])return;
    if(filterCats&&filterCats.indexOf(catName)<0)return;
    kids.push(wH3(isEN?((typeof _GLOSAR_CAT!=='undefined'&&_GLOSAR_CAT[catName])?_GLOSAR_CAT[catName][1]:catName):catName));   // 0.22 aceeasi harta ca in Ajutor; in romana cheia, ca in CPIAAM 14.12
    var rows=[wTblHead(isEN?['Abbreviation','Full meaning']:['Abreviere','Sensul complet'],W)];
    cats[catName].forEach(function(a,i){
      rows.push(wTblRow([{text:a.abbr,bold:true},(isEN&&a.fullEn)||a.full],W,i%2===1));
    });
    kids.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:rows}));
    kids.push(wSp(40));
  });
  return kids;
}

// 0.32 (35) - CHART_PALETTE / CHART_PALETTE_SOFT (14 culori proprii) au trecut pe paleta unica: pal(rol,true) si palSeriesN(n,true)
// din palette.js, cu valorile fixe pentru documente (graficele din Word nu urmeaza tema ecranului).


