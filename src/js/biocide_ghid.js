// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM - Generator Ghid Utilizare Biocide (v12.96)
// HTML imprimabil A4 landscape cu wizard de selectie manuala TP-uri.
// Sectiuni fixe optionale: Risk Score (Ord. 1761/2021), Legenda, Precautii, Referinte.
// Output: fereastra noua cu HTML curat, printable, salvable ca PDF prin browser.
// ═════════════════════════════════════════════════════════════

// Grupeaza produsele din catalog pe template-key (auto-match)
function _genGhidGroupProducts(){
  var groups={};
  if(typeof BIO_USAGE_TEMPLATES==='undefined')return groups;
  Object.keys(BIO_USAGE_TEMPLATES).forEach(function(k){groups[k]={tplKey:k,tpl:BIO_USAGE_TEMPLATES[k],products:[]}});
  (CFG.biocide_products||[]).forEach(function(p){
    var tpl=_matchBioTemplate(p.name,p.product_type);
    if(tpl){
      var key=Object.keys(BIO_USAGE_TEMPLATES).find(function(k){return BIO_USAGE_TEMPLATES[k]===tpl});
      if(key&&groups[key])groups[key].products.push(p);
    }
  });
  return groups;
}
// Modal wizard pentru generare Ghid
function genGhidBiocideOpenWizard(){
  var isEN=CFG.lang==='en';
  var groups=_genGhidGroupProducts();
  var hospitalName=(CFG&&CFG.hospital_name)||(isEN?'Hospital':'Spital');
  var cpiaamHead=(CFG&&CFG.cpiaam_coordinator)||(CFG&&CFG.current_user)||'';
  var rows='';
  Object.keys(BIO_USAGE_TEMPLATES).forEach(function(k){
    var g=groups[k];var n=g.products.length;
    var prodNames=g.products.map(function(p){return p.name||p.id}).join(', ');
    var checked=n>0?' checked':'';
    var color=n>0?'var(--c-ok)':'var(--c-nodata)';
    var bg=n>0?'var(--c-ok-bg)':'transparent';
    rows+='<label style="display:flex;align-items:center;gap:8px;padding:6px 10px;border:1px solid var(--brd);border-radius:6px;background:'+bg+';cursor:pointer;font-size:12px">'+
      '<input type="checkbox" data-ghid-tpl="'+esc(k)+'"'+checked+' class="bgwd-m0">'+
      '<div class="bgwd-f1">'+
        '<div style="font-weight:600;color:'+color+'">'+esc((isEN&&g.tpl.label_en)||g.tpl.label||k)+'</div>'+
        (n>0?'<div class="bgwd-fs11-ctxtL-mt2">'+n+(isEN?(n>1?' products':' product'):' produs'+(n>1?'e':''))+': '+esc(prodNames)+'</div>':(isEN?'<div class="bgwd-fs11-cnodata-mt2-fstitalic">(no product in the catalogue)</div>':'<div class="bgwd-fs11-cnodata-mt2-fstitalic">(niciun produs in catalog)</div>'))+
      '</div>'+
    '</label>';
  });
  var h='<div class="bgwd-fs12">'+
    (isEN?'<div class="ib inf bgwd-mb10-fs11">Select the TPs / categories to include in the guide. Those with associated products are ticked automatically. You can also add categories without products (e.g. for completeness or staff training).</div>':'<div class="ib inf bgwd-mb10-fs11">Selecteaza TP-urile / categoriile pe care doresti sa le incluzi in ghid. Cele cu produse asociate sunt bifate automat. Poti adauga si categorii fara produse (ex: pentru completitudine sau formare personal).</div>')+
    (isEN?'<h4 class="bgwd-fs13-cneutral-m12_0_6">TP / use categories</h4>':'<h4 class="bgwd-fs13-cneutral-m12_0_6">Categorii TP / utilizare</h4>')+
    '<div class="bgwd-dflex-flexcolumn-g4-xh340-overauto">'+rows+'</div>'+
    (isEN?'<div class="bgwd-dflex-g6-mt6"><button class="btn bo bsm" onclick="document.querySelectorAll(\'[data-ghid-tpl]\').forEach(function(c){c.checked=true})">Select all</button><button class="btn bo bsm" onclick="document.querySelectorAll(\'[data-ghid-tpl]\').forEach(function(c){c.checked=false})">Deselect all</button></div>':'<div class="bgwd-dflex-g6-mt6"><button class="btn bo bsm" onclick="document.querySelectorAll(\'[data-ghid-tpl]\').forEach(function(c){c.checked=true})">Bifeaza tot</button><button class="btn bo bsm" onclick="document.querySelectorAll(\'[data-ghid-tpl]\').forEach(function(c){c.checked=false})">Debifeaza tot</button></div>')+
    (isEN?'<h4 class="bgwd-fs13-cneutral-m14_0_6">Fixed sections</h4>':'<h4 class="bgwd-fs13-cneutral-m14_0_6">Sectiuni fixe</h4>')+
    '<div class="bgwd-dgrid-grid1fr_1fr-g6">'+
      (isEN?'<label class="bgwd-dflex-aicenter-g6-p6-bd1_solid_varb"><input type="checkbox" id="ghid-opt-risk" checked> Risk score ('+esc(cpv('termsEn.disinfectionOrder'))+') - PC + FA + S</label>':'<label class="bgwd-dflex-aicenter-g6-p6-bd1_solid_varb"><input type="checkbox" id="ghid-opt-risk" checked> Risk Score (Ord. 1761/2021) - PC + FA + S</label>')+
      (isEN?'<label class="bgwd-dflex-aicenter-g6-p6-bd1_solid_varb"><input type="checkbox" id="ghid-opt-legend" checked> Disinfection levels legend</label>':'<label class="bgwd-dflex-aicenter-g6-p6-bd1_solid_varb"><input type="checkbox" id="ghid-opt-legend" checked> Legenda niveluri dezinfectie</label>')+
      (isEN?'<label class="bgwd-dflex-aicenter-g6-p6-bd1_solid_varb"><input type="checkbox" id="ghid-opt-precautii" checked> Mandatory general precautions</label>':'<label class="bgwd-dflex-aicenter-g6-p6-bd1_solid_varb"><input type="checkbox" id="ghid-opt-precautii" checked> Precautii generale obligatorii</label>')+
      (isEN?'<label class="bgwd-dflex-aicenter-g6-p6-bd1_solid_varb"><input type="checkbox" id="ghid-opt-referinte" checked> Legal references ('+esc(cpv('termsEn.disinfectionOrder'))+', BPR)</label>':'<label class="bgwd-dflex-aicenter-g6-p6-bd1_solid_varb"><input type="checkbox" id="ghid-opt-referinte" checked> Referinte legale (Ord. 1761, BPR)</label>')+
    '</div>'+
    (isEN?'<h4 class="bgwd-fs13-cneutral-m14_0_6">Custom header</h4>':'<h4 class="bgwd-fs13-cneutral-m14_0_6">Header personalizat</h4>')+
    (isEN?'<div class="fr"><div class="fg"><label>Facility name</label><input id="ghid-hosp" value="':'<div class="fr"><div class="fg"><label>Nume unitate</label><input id="ghid-hosp" value="')+esc(hospitalName)+'" class="bgwd-w100p-p6_10-bd1_solid_varbrd-r6"></div>'+
    (isEN?'<div class="fg"><label>IPC team coordinator</label><input id="ghid-head" value="':'<div class="fg"><label>Coordonator CPIAAM</label><input id="ghid-head" value="')+esc(cpiaamHead)+'" class="bgwd-w100p-p6_10-bd1_solid_varbrd-r6"></div></div>'+
    // v13.52 - instructiuni proprii, salvate in CFG ca sa nu fie rescrise la fiecare generare
    (isEN?'<h4 class="bgwd-fs13-cneutral-m14_0_6">Own instructions <span class="bgwd-fs11-b400-ctxtL">(saved and shown again at the next generation)</span></h4>':'<h4 class="bgwd-fs13-cneutral-m14_0_6">Instructiuni proprii <span class="bgwd-fs11-b400-ctxtL">(se salveaza si reapar la urmatoarea generare)</span></h4>')+
    (isEN?'<div class="fg"><label class="bgwd-fs11">Internal instructions / local notes</label>':'<div class="fg"><label class="bgwd-fs11">Instructiuni interne / observatii locale</label>')+
      (isEN?'<textarea id="ghid-notes" rows="4" placeholder="e.g. Dilutions are prepared daily, at the start of the morning shift. Containers are labelled with the date and time of preparation and the name of the person responsible." class="bgwd-w100p-p6_10-bd1_solid_varbrd-r6-fff">':'<textarea id="ghid-notes" rows="4" placeholder="ex: Dilutiile se prepara zilnic, la inceputul turei de dimineata. Recipientele se eticheteaza cu data si ora preparării si numele persoanei responsabile." class="bgwd-w100p-p6_10-bd1_solid_varbrd-r6-fff">')+esc((CFG&&CFG.biocide_guide_notes)||'')+'</textarea></div>'+
    (isEN?'<div class="fg"><label class="bgwd-fs11">Reference operating procedures (one per line)</label>':'<div class="fg"><label class="bgwd-fs11">Proceduri operationale de referinta (una pe linie)</label>')+
      (isEN?'<textarea id="ghid-po" rows="3" placeholder="e.g.:&#10;SOP-IPC-04 — Cleaning and disinfection&#10;SOP-IPC-12 — Biocide management" class="bgwd-w100p-p6_10-bd1_solid_varbrd-r6-fff">':'<textarea id="ghid-po" rows="3" placeholder="ex:&#10;PO-CPIAAM-04 — Curatenie si dezinfectie&#10;PO-CPIAAM-12 — Gestionarea biocidelor" class="bgwd-w100p-p6_10-bd1_solid_varbrd-r6-fff">')+esc((CFG&&CFG.biocide_guide_po)||'')+'</textarea></div>'+
  '</div>';
  openM(isEN?'Generate Biocide Usage Guide':'Genereaza Ghid Utilizare Biocide',h,
    (isEN?'<button class="btn bp" onclick="genGhidBiocideRun(\'view\')" title="Open in a new window (printable / can be saved as PDF)">'+ico('file-text')+'Open to print</button>':'<button class="btn bp" onclick="genGhidBiocideRun(\'view\')" title="Deschide in fereastra noua (printabil / salvabil ca PDF)">'+ico('file-text')+'Deschide pentru printare</button>')+
    (isEN?'<button class="btn bp" onclick="genGhidBiocideRun(\'word\')" title="Download an editable Word file">'+ico('notebook-pen')+'Download (Word)</button>':'<button class="btn bp" onclick="genGhidBiocideRun(\'word\')" title="Descarca fisier Word editabil">'+ico('notebook-pen')+'Descarca (Word)</button>')+
    (isEN?'<button class="btn bo" onclick="genGhidBiocideRun(\'html\')" title="Download the HTML file">'+ico('download')+'Download (HTML)</button>':'<button class="btn bo" onclick="genGhidBiocideRun(\'html\')" title="Descarca fisierul HTML">'+ico('download')+'Descarca (HTML)</button>')+
    (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button>':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button>'));
  attachDirtyTracking();
}
// Citeste optiunile din wizard si genereaza in formatul cerut.
// v13.52 - mode: 'view' (fereastra noua, printabil), 'html' (descarca fisier), 'word' (docx editabil)
async function genGhidBiocideRun(mode){
  var isEN=CFG.lang==='en';
  mode=mode||'view';
  var sel={};
  document.querySelectorAll('[data-ghid-tpl]').forEach(function(cb){
    if(cb.checked)sel[cb.getAttribute('data-ghid-tpl')]=true;
  });
  if(Object.keys(sel).length===0){alert(_M('Selecteaza cel putin o categorie.'));return}
  var v=function(id){var el=document.getElementById(id);return el?el.value.trim():''};
  var ck=function(id){var el=document.getElementById(id);return el?el.checked:false};
  var opts={
    selected:sel,
    incRisk:ck('ghid-opt-risk'),
    incLegend:ck('ghid-opt-legend'),
    incPrecautii:ck('ghid-opt-precautii'),
    incRef:ck('ghid-opt-referinte'),
    hospital:v('ghid-hosp')||(isEN?'Hospital':'Spital'),
    head:v('ghid-head')||'',
    notes:v('ghid-notes'),
    po:v('ghid-po')
  };
  // v13.52 - persist instructiunile proprii, ca sa nu fie retastate la fiecare generare
  if(typeof CFG==='object'){
    var changed=(CFG.biocide_guide_notes||'')!==opts.notes||(CFG.biocide_guide_po||'')!==opts.po;
    CFG.biocide_guide_notes=opts.notes;CFG.biocide_guide_po=opts.po;
    if(changed&&typeof saveCfg==='function')await saveCfg();
  }
  closeM();
  var nCat=Object.keys(sel).length;
  if(mode==='word'){
    await genGhidBiocideWord(opts);
    if(typeof logActivity==='function')logActivity(isEN?'Generated biocide guide Word ('+nCat+' categories)':'Generat Ghid Biocide Word ('+nCat+' categorii)');
    return;
  }
  var html=genGhidBiocideHTML(opts);
  if(mode==='html'){
    var fname=(isEN?'Biocide_Guide_':'Ghid_Biocide_')+String(opts.hospital).replace(/[^a-zA-Z0-9]/g,'_').slice(0,40)+'.html';
    try{
      saveAs(new Blob([html],{type:'text/html;charset=utf-8'}),fname);
      if(typeof showToast==='function')showToast(isEN?'HTML guide downloaded — it can be edited in Word or any editor':'Ghid HTML descarcat — se poate edita in Word sau orice editor');
    }catch(e){errAlert(e,'Nu am putut descarca fisierul.','Could not download the file.');return}
    if(typeof logActivity==='function')logActivity(isEN?'Downloaded biocide guide HTML ('+nCat+' categories)':'Descarcat Ghid Biocide HTML ('+nCat+' categorii)');
    return;
  }
  var w=window.open('','_blank');
  if(!w){alert(_M('Browser-ul a blocat fereastra noua. Permite pop-up-uri pentru aceasta aplicatie.'));return}
  w.document.write(html);w.document.close();
  if(typeof showToast==='function')showToast(isEN?'Guide generated with '+nCat+' categories':'Ghid generat cu '+nCat+' categorii');
  if(typeof logActivity==='function')logActivity(isEN?'Generated biocide usage guide ('+nCat+' categories)':'Generat Ghid Utilizare Biocide ('+nCat+' categorii)');
}

// ═══ v13.52 — Export Word (docx nativ, editabil) ═══
// Construit din aceleasi date ca HTML-ul (catalog + BIO_USAGE_TEMPLATES), nu prin conversie HTML.
async function genGhidBiocideWord(opts){
  var isEN=CFG.lang==='en';
  // Nota: biocide_ghid.js se incarca INAINTE de rapoarte.js, dar apelul are loc dupa load,
  // deci helperii docx sunt initializati. Verific prin declaratii de functie (hoisted, typeof sigur)
  // si NU prin `const Table` — un const in TDZ ar arunca ReferenceError la typeof.
  if(typeof saveDocx!=='function'||typeof makeDoc!=='function'||typeof wTblHead!=='function'){
    alert(_M('Generatorul Word nu este disponibil. Reincarca pagina si incearca din nou.'));return;
  }
  var groups=_genGhidGroupProducts();
  var levelLabel=function(id){var l=(BIO_USAGE_LEVELS||[]).find(function(x){return x.id===id});return l?(isEN&&l.label_en||l.label):id};
  var useLabel=function(id){var u=(BIO_USE_TYPES||[]).find(function(x){return x.id===id});return u?(isEN&&u.label_en||u.label):id};
  var warnLabels=function(arr){return (arr||[]).map(function(w){var b=(BIO_WARNINGS||[]).find(function(x){return x.id===w});return b?(isEN&&b.short_en||b.short):w}).join(' / ')};
  var dsh=function(x){var s=(x==null?'':String(x)).trim();return s||'—'};
  var ch=[];

  ch.push(wP([wTR(isEN?opts.hospital+' — IPC team':opts.hospital+' — C.P.I.A.A.M.',{bold:true,size:22,color:WC.navy})],{align:AlignmentType.CENTER}),wSp(40));
  ch.push(wP([wTR((isEN?'BIOCIDAL PRODUCTS USAGE GUIDE':'GHID DE UTILIZARE A PRODUSELOR BIOCIDE'),{bold:true,size:28,color:WC.navy})],{align:AlignmentType.CENTER}));
  ch.push(wP([wTR((isEN?'Internal use — healthcare staff':'Uz intern — personal sanitar'),{size:18,color:WC.gray,italic:true})],{align:AlignmentType.CENTER}),wSp(60));
  var W1=[3600,5426];
  ch.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W1,rows:[
    wTblRow([{text:(isEN?'Facility':'Unitate'),bold:true},{text:dsh(opts.hospital)}],W1),
    wTblRow([{text:(isEN?'IPC team coordinator':'Coordonator CPIAAM'),bold:true},{text:dsh(opts.head)}],W1),
    wTblRow([{text:(isEN?'Date generated':'Data generarii'),bold:true},{text:fmtDateNow()}],W1)
  ]}),wSp(80));

  // ── Instructiuni proprii (daca au fost completate) ──
  if(opts.notes){
    ch.push(wH1((isEN?'INTERNAL INSTRUCTIONS':'INSTRUCTIUNI INTERNE')),wSp(40));
    String(opts.notes).split(/\n+/).forEach(function(l){if(l.trim())ch.push(wP(l.trim(),{size:20,before:40}))});
    ch.push(wSp(80));
  }
  if(opts.po){
    ch.push(wH1((isEN?'REFERENCE OPERATING PROCEDURES':'PROCEDURI OPERATIONALE DE REFERINTA')),wSp(40));
    String(opts.po).split(/\n+/).forEach(function(l){if(l.trim())ch.push(wBul(l.trim(),{size:20}))});
    ch.push(wSp(80));
  }

  // ── Tabel produse + profile ──
  ch.push(wH1((isEN?'BIOCIDAL PRODUCTS — USAGE PROTOCOL':'PRODUSE BIOCIDE — PROTOCOL DE UTILIZARE')),wSp(40));
  var WT=[1700,1250,1150,1150,900,1200,1676];
  var rows=[wTblHead(isEN?['Product','Use','Level','Concentration','Time','Technique','Protocol / warnings']:['Produs','Utilizare','Nivel','Concentratie','Timp','Tehnica','Protocol / atentionari'],WT)];
  var selectedKeys=Object.keys(BIO_USAGE_TEMPLATES).filter(function(k){return opts.selected[k]});
  var alt=0;
  selectedKeys.forEach(function(k){
    var g=groups[k];var tplLabel=(isEN&&g.tpl.label_en)||g.tpl.label||k;
    // rand-titlu de categorie
    rows.push(new TableRow({children:[new TableCell({borders:BRDS,columnSpan:7,
      shading:{type:ShadingType.CLEAR,fill:palDoc('info-bg')},margins:MARG,
      children:[wP([wTR(tplLabel,{bold:true,size:18,color:WC.navy})])]})]}));
    if(g.products.length===0){
      (g.tpl.usage_profiles||[]).forEach(function(pr){
        rows.push(wTblRow([{text:(isEN?'(generic category)':'(categorie generica)'),italic:true},dsh(useLabel(pr.use)),dsh(levelLabel(pr.level)),
          dsh(pr.concentration),dsh(pr.contact_time),dsh(pr.technique),dsh(pr.protocol)],WT,(alt++)%2===1));
      });
      if(!(g.tpl.usage_profiles||[]).length)rows.push(wTblRow([{text:(isEN?'No product in the catalogue':'Niciun produs in catalog'),italic:true},'—','—','—','—','—','—'],WT,(alt++)%2===1));
    }else{
      g.products.forEach(function(p){
        var profs=p.usage_profiles||[];
        var pName=(p.name||'')+(p.product_type?' ('+p.product_type+')':'');
        if(!profs.length){
          rows.push(wTblRow([pName,{text:(isEN?'No usage profile defined':'Niciun profil de utilizare definit'),italic:true},'—','—','—','—','—'],WT,(alt++)%2===1));
        }else{
          profs.forEach(function(pr,pi){
            rows.push(wTblRow([pi===0?pName:'',dsh(useLabel(pr.use)),dsh(levelLabel(pr.level)),
              dsh(pr.concentration)+(pr.dose?' / '+pr.dose:''),dsh(pr.contact_time),dsh(pr.technique),
              dsh(pr.protocol)+((p.warnings&&p.warnings.length)?'  !'+warnLabels(p.warnings):'')],WT,(alt++)%2===1,
              !!(p.warnings&&p.warnings.length)));
          });
        }
      });
    }
  });
  ch.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WT,rows:rows}),wSp(80));

  // ── Sectiuni fixe optionale ──
  if(opts.incLegend){
    ch.push(wH1((isEN?'DISINFECTION LEVELS LEGEND':'LEGENDA NIVELURI DE DEZINFECTIE')),wSp(40));
    var WL=[2600,6426];
    ch.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WL,rows:[
      wTblHead(isEN?['Level','Description']:['Nivel','Descriere'],WL),
      ...(BIO_USAGE_LEVELS||[]).map(function(l,i){return wTblRow([dsh(isEN&&l.label_en||l.label),dsh(isEN&&l.desc_en||l.desc||l.description||l.label)],WL,i%2===1)})
    ]}),wSp(80));
  }
  if(opts.incPrecautii){
    ch.push(wH1((isEN?'MANDATORY GENERAL PRECAUTIONS':'PRECAUTII GENERALE OBLIGATORII')),wSp(40));
    (isEN?[
      'Never mix different biocidal products (risk of dangerous chemical reactions).',
      'Strictly follow the concentration and contact time indicated by the manufacturer — under-dosing does not disinfect, over-dosing damages surfaces and increases the toxic risk.',
      'Cleaning always precedes disinfection: organic matter inactivates most disinfectants.',
      'Dilutions are prepared at the time of use, in clean, labelled containers (product, concentration, date and time of preparation).',
      'Use the personal protective equipment indicated in the safety data sheet (gloves, goggles, mask, gown).',
      'Ensure room ventilation when using volatile products (aldehydes, peracetic acid, chlorine).',
      'Products are kept in their original packaging, closed, away from light and heat sources, at the indicated temperature.',
      'Do not exceed the expiry date, nor the shelf life after opening or after dilution.'
    ]:[
      'Nu se amesteca niciodata produse biocide diferite (risc de reactii chimice periculoase).',
      'Se respecta strict concentratia si timpul de contact indicat de producator — sub-dozarea nu dezinfecteaza, supra-dozarea deterioreaza suprafetele si creste riscul toxic.',
      'Curatarea precede intotdeauna dezinfectia: materia organica inactiveaza majoritatea dezinfectantilor.',
      'Dilutiile se prepara la momentul utilizarii, in recipiente curate si etichetate (produs, concentratie, data si ora preparării).',
      'Se utilizeaza echipamentul individual de protectie indicat in fisa cu date de securitate (manusi, ochelari, masca, halat).',
      'Se asigura ventilatia incaperii la utilizarea produselor volatile (aldehide, acid peracetic, clor).',
      'Produsele se pastreaza in ambalajul original, inchis, ferite de lumina si surse de caldura, la temperatura indicata.',
      'Nu se depaseste data de expirare, nici perioada de valabilitate dupa deschidere sau dupa diluare.'
    ]).forEach(function(t){ch.push(wBul(t,{size:20}))});
    ch.push(wSp(80));
  }
  if(opts.incRef){
    ch.push(wH1((isEN?'LEGAL REFERENCES':'REFERINTE LEGALE')),wSp(40));
    ch.push(wP([wTR((isEN?'National regulations:':'Reglementare nationala:'),{bold:true,size:20})]));
    (isEN?[cpv('termsEn.disinfectionOrder')+' — Technical rules on disinfection, sterilisation and medical waste management',
     cpv('regulations.wasteOrder')+' — Technical rules on medical waste management',
     'HG 856/2002 — List of waste (codes 18 01 xx)',
     cpv('regulations.mainOrder')+' — Rules for the surveillance, prevention and control of HAI']:['Ord. MS 1761/2021 — Norme tehnice privind dezinfectia, sterilizarea si gestionarea deseurilor medicale',
     'Ord. MS 1226/2012 — Norme tehnice privind gestionarea deseurilor medicale',
     'HG 856/2002 — Lista deseurilor (codificare 18 01 xx)',
     'Ord. MS 1101/2016 — Norme de supraveghere, prevenire si control IAAM']).forEach(function(t){ch.push(wBul(t,{size:20}))});
    ch.push(wSp(40),wP([wTR((isEN?'European regulations:':'Reglementare europeana:'),{bold:true,size:20})]));
    (isEN?['Reg. EU 528/2012 (BPR) — Making available on the market and use of biocidal products (TP1–TP22)',
     'EN 14885 — Chemical disinfectants: application',
     'EN 12791 — Surgical hand disinfection',
     'EN 1500 — Hygienic handrub']:['Reg. EU 528/2012 (BPR) — Punerea pe piata si utilizarea produselor biocide (TP1–TP22)',
     'EN 14885 — Dezinfectanti chimici: aplicare',
     'EN 12791 — Dezinfectie chirurgicala a mainilor',
     'EN 1500 — Dezinfectie igienica a mainilor prin frecare']).forEach(function(t){ch.push(wBul(t,{size:20}))});
    ch.push(wSp(80));
  }
  ch.push(...wSigBlock());
  await saveDocx(makeDoc(ch,isEN?'Biocide Usage Guide':'Ghid Utilizare Biocide',isEN?'Biocide_Guide':'Ghid_Biocide'),
    (isEN?'Biocide_Guide_':'Ghid_Biocide_')+String(opts.hospital).replace(/[^a-zA-Z0-9]/g,'_').slice(0,40)+'.docx');
}
// Helper escape HTML pentru output
function _ghidEsc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}

// Construieste HTML-ul ghidului
function genGhidBiocideHTML(opts){
  var isEN=CFG.lang==='en';
  var groups=_genGhidGroupProducts();
  var d=new Date();var dateStr=d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear();
  var levelLabel=function(id){var l=(BIO_USAGE_LEVELS||[]).find(function(x){return x.id===id});return l?(isEN&&l.label_en||l.label):id};
  var useLabel=function(id){var u=(BIO_USE_TYPES||[]).find(function(x){return x.id===id});return u?(isEN&&u.label_en||u.label):id};
  var levelColor=function(id){var l=(BIO_USAGE_LEVELS||[]).find(function(x){return x.id===id});return l&&l.color?l.color:'#6B7280'};
  var warnLabels=function(arr){return (arr||[]).map(function(w){var b=(BIO_WARNINGS||[]).find(function(x){return x.id===w});return b?(isEN&&b.short_en||b.short):w}).join(' / ')};

  // CSS imprimabil A4 landscape
  var css='@page{size:297mm 210mm;margin:8mm}'+
    '*{box-sizing:border-box;margin:0;padding:0}'+
    'body{font-family:Arial,sans-serif;font-size:9pt;color:#101828;line-height:1.4}'+
    '.page{width:281mm;min-height:194mm;page-break-after:always;padding:4mm 6mm}'+
    '.page:last-child{page-break-after:auto}'+
    '.hdr{display:flex;justify-content:space-between;border-bottom:2.5px solid #004E9A;padding-bottom:5px;margin-bottom:8px}'+
    '.hdr h1{font-size:12pt;color:#004E9A;font-weight:700}'+
    '.hdr .sub{font-size:7.5pt;color:#475467;margin-top:2px}'+
    '.hdr .right{font-size:7.5pt;color:#475467;text-align:right;line-height:1.5}'+
    '.tag{display:inline-block;background:#004E9A;color:#fff;padding:2px 8px;border-radius:3px;font-size:7.5pt;font-weight:600;margin-bottom:3px}'+
    '.section-title{font-size:9pt;font-weight:700;color:#fff;background:#004E9A;padding:4px 9px;border-radius:3px 3px 0 0;text-transform:uppercase;letter-spacing:.3px;margin:8px 0 0 0}'+
    'table{width:100%;border-collapse:collapse;font-size:8pt}'+
    'thead th{background:#E6EFF8;color:#004E9A;font-weight:600;padding:4px 6px;border:0.5px solid #D0D5E0;text-align:left}'+
    'tbody td{padding:4px 6px;border:0.5px solid #D0D5E0;vertical-align:top;line-height:1.45}'+
    'tbody tr:nth-child(even) td{background:#F8F9FA}'+
    '.pname{font-weight:700;font-size:9pt;color:#004E9A}'+
    '.psub{font-size:7.5pt;color:#475467;margin-top:1px}'+
    '.niv{display:inline-block;padding:2px 7px;border-radius:3px;font-size:7.5pt;font-weight:700}'+
    '.conc{font-family:monospace;font-weight:700;color:#004E9A}'+
    '.timp{font-family:monospace;color:#006B65;font-weight:700}'+
    '.warn{color:#B85C00;font-weight:700;font-size:7.5pt}'+
    '.scor-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:6px}'+
    '.scor-card{border:2px solid #ccc;border-radius:5px;overflow:hidden}'+
    '.scor-head{padding:5px 9px;font-weight:700;font-size:9pt;border-bottom:1.5px solid #ccc}'+
    '.scor-body{padding:5px 9px;font-size:8pt;line-height:1.55}'+
    '.scor-body ul{padding-left:16px;margin-top:3px}'+
    '.s7{border-color:#7C0A0A}.s7 .scor-head{background:#FCEAEA;color:#7C0A0A}'+
    '.s46{border-color:#B85C00}.s46 .scor-head{background:#FEF3E2;color:#7C4A0A}'+
    '.s23{border-color:#1A5C1A}.s23 .scor-head{background:#E6F4E6;color:#1A5C1A}'+
    '.formula-box{background:#E6EFF8;border:1px solid #004E9A;border-radius:4px;padding:6px 12px;margin:6px 0;display:flex;gap:18px;align-items:center;flex-wrap:wrap;font-size:8pt}'+
    '.formula-title{font-weight:700;color:#004E9A;font-size:9pt}'+
    '.legend{display:flex;gap:8px;flex-wrap:wrap;background:#F8F9FA;border:0.5px solid #D0D5E0;border-radius:3px;padding:5px 9px;margin-bottom:6px;font-size:8pt;align-items:center}'+
    '.lchip{padding:2px 8px;border-radius:3px;font-weight:700;font-size:7.5pt}'+
    '.l-inalt{background:#FCEAEA;color:#7C0A0A;border:1.5px solid #c88}'+
    '.l-inter{background:#FEF3E2;color:#7C4A0A;border:1.5px solid #e8a87c}'+
    '.l-scazut{background:#E6F4E6;color:#1A5C1A;border:1.5px solid #8c8}'+
    '.precautii-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px}'+
    '.precautii-card{border:1px solid #D0D5E0;border-radius:4px;padding:6px 9px;font-size:8pt;line-height:1.55}'+
    '.precautii-card h5{font-size:9pt;color:#004E9A;margin-bottom:4px;font-weight:700}'+
    '.footer{border-top:1px solid #D0D5E0;margin-top:6px;padding-top:4px;display:flex;justify-content:space-between;font-size:7pt;color:#475467}'+
    '@media print{.page{page-break-after:always}.page:last-child{page-break-after:auto}}';

  var hdrHtml=function(subtitle){
    return '<div class="hdr"><div>'+
      (isEN?'<h1>BIOCIDAL PRODUCTS USAGE GUIDE - Page __PN__ / __PT__</h1>':'<h1>GHID DE UTILIZARE A PRODUSELOR BIOCIDE - Pagina __PN__ / __PT__</h1>')+
      '<div class="sub">'+_ghidEsc(opts.hospital)+(subtitle?' - '+_ghidEsc(subtitle):'')+(isEN?' - generated on ':' - generat la ')+dateStr+'</div>'+
    '</div><div class="right">'+
      (isEN?'<span class="tag">IPC team - auto-generated</span><br>':'<span class="tag">CPIAAM Generat automat</span><br>')+_ghidEsc(opts.head||(isEN?'IPC team coordinator':'Coordonator CPIAAM'))+(isEN?'<br>Internal use - healthcare staff':'<br>Uz intern - personal sanitar')+
    '</div></div>';
  };
  var footerHtml=function(){
    return '<div class="footer"><div><strong>'+_ghidEsc(opts.hospital)+(isEN?'</strong> - IPC team':'</strong> - C.P.I.A.A.M.')+(opts.head?' - '+_ghidEsc(opts.head):'')+(opts.incRef?(isEN?' - '+esc(cpv('termsEn.disinfectionOrder'))+' - BPR EU 528/2012':' - Ord. MS 1761/2021 - BPR EU 528/2012'):'')+'</div>'+
      (isEN?'<div>Page __PN__ of __PT__ - A4 Landscape - Internal use</div></div>':'<div>Pagina __PN__ din __PT__ - A4 Landscape - Uz intern</div></div>');
  };

  // Construire randuri produse (selectate)
  var selectedKeys=Object.keys(BIO_USAGE_TEMPLATES).filter(function(k){return opts.selected[k]});
  var allRows=[];
  selectedKeys.forEach(function(k){
    var g=groups[k];var tplLabel=(isEN&&g.tpl.label_en)||g.tpl.label||k;
    if(g.products.length===0){
      allRows.push({type:'category-empty',title:tplLabel,profiles:g.tpl.usage_profiles||[],activeSubst:g.tpl.active_substances});
    } else {
      g.products.forEach(function(p){allRows.push({type:'product',title:tplLabel,product:p})});
    }
  });
  // Distribuie pe pagini (max 7 randuri/pagina pentru landscape)
  var rowsPerPage=7;var pageRows=[];
  for(var i=0;i<allRows.length;i+=rowsPerPage)pageRows.push(allRows.slice(i,i+rowsPerPage));
  if(pageRows.length===0)pageRows.push([]);

  var prodPages=pageRows.map(function(rows){
    var tableRows='';
    rows.forEach(function(r){
      if(r.type==='product'){
        var p=r.product;var profs=p.usage_profiles||[];
        if(profs.length===0){
          tableRows+='<tr><td><div class="pname">'+_ghidEsc(p.name||'')+'</div><div class="psub">'+_ghidEsc(p.product_type||'')+(p.unit?' - '+_ghidEsc(p.unit):'')+'</div></td>'+
            (isEN?'<td colspan="6" style="font-style:italic;color:#999">No usage profile defined. Edit the product to add profiles.</td></tr>':'<td colspan="6" style="font-style:italic;color:#999">Niciun profil de utilizare definit. Editeaza produsul pentru a adauga profile.</td></tr>');
        } else {
          profs.forEach(function(pr,pi){
            tableRows+='<tr>'+
              (pi===0?'<td rowspan="'+profs.length+'"><div class="pname">'+_ghidEsc(p.name||'')+'</div><div class="psub">'+_ghidEsc(p.product_type||'')+(p.unit?' - '+_ghidEsc(p.unit):'')+'</div>'+(p.active_substances?'<div class="psub" style="margin-top:3px">'+_ghidEsc(p.active_substances)+'</div>':'')+'</td>':'')+
              '<td>'+_ghidEsc(useLabel(pr.use))+'</td>'+
              '<td><span class="niv" style="background:'+levelColor(pr.level)+'22;color:'+levelColor(pr.level)+';border:1.5px solid '+levelColor(pr.level)+'">'+_ghidEsc(levelLabel(pr.level))+'</span></td>'+
              '<td><span class="conc">'+_ghidEsc(pr.concentration||'-')+'</span><br><span style="font-size:7pt;color:#475467">'+_ghidEsc(pr.dose||'')+'</span></td>'+
              '<td><span class="timp">'+_ghidEsc(pr.contact_time||'-')+'</span></td>'+
              '<td>'+_ghidEsc(pr.technique||'-')+'</td>'+
              '<td style="font-size:7.5pt">'+_ghidEsc(pr.protocol||'')+(p.warnings&&p.warnings.length?'<br><span class="warn">! '+_ghidEsc(warnLabels(p.warnings))+'</span>':'')+'</td>'+
            '</tr>';
          });
        }
      } else if(r.type==='category-empty'){
        tableRows+='<tr style="background:#FFFBEB"><td colspan="7" style="padding:6px 10px"><strong style="color:#7C4A0A">'+_ghidEsc(r.title)+(isEN?' (generic category - no product in your catalogue)</strong>':' (categorie generica - niciun produs in catalogul tau)</strong>')+
          (r.activeSubst?'<div class="psub" style="margin-top:3px">'+_ghidEsc(r.activeSubst)+'</div>':'')+'</td></tr>';
        (r.profiles||[]).forEach(function(pr){
          tableRows+='<tr style="background:#FFFEFB">'+
            '<td></td>'+
            '<td>'+_ghidEsc(useLabel(pr.use))+'</td>'+
            '<td><span class="niv" style="background:'+levelColor(pr.level)+'22;color:'+levelColor(pr.level)+';border:1.5px solid '+levelColor(pr.level)+'">'+_ghidEsc(levelLabel(pr.level))+'</span></td>'+
            '<td><span class="conc">'+_ghidEsc(pr.concentration||'-')+'</span><br><span style="font-size:7pt;color:#475467">'+_ghidEsc(pr.dose||'')+'</span></td>'+
            '<td><span class="timp">'+_ghidEsc(pr.contact_time||'-')+'</span></td>'+
            '<td>'+_ghidEsc(pr.technique||'-')+'</td>'+
            '<td style="font-size:7.5pt">'+_ghidEsc(pr.protocol||'')+'</td>'+
          '</tr>';
        });
      }
    });
    return '<div class="page">'+hdrHtml((isEN?'Products and usage profiles':'Produse si profile de utilizare'))+
      (isEN?'<div class="section-title">BIOCIDAL PRODUCTS - USAGE PROTOCOL</div>':'<div class="section-title">PRODUSE BIOCIDE - PROTOCOL DE UTILIZARE</div>')+
      '<table>'+
        (isEN?'<thead><tr><th style="width:13%">Product</th><th style="width:10%">Use</th><th style="width:11%">Level</th><th style="width:14%">Concentration / Dose</th><th style="width:8%">Time</th><th style="width:11%">Technique</th><th style="width:33%">Protocol / Warnings</th></tr></thead>':'<thead><tr><th style="width:13%">Produs</th><th style="width:10%">Utilizare</th><th style="width:11%">Nivel</th><th style="width:14%">Concentratie / Doza</th><th style="width:8%">Timp</th><th style="width:11%">Tehnica</th><th style="width:33%">Protocol / Avertismente</th></tr></thead>')+
        '<tbody>'+tableRows+'</tbody>'+
      '</table>'+
      footerHtml()+'</div>';
  });

  // Sectiuni fixe
  var fixedPages=[];
  // v13.52 - instructiunile proprii ale unitatii, pe pagina proprie, INAINTE de sectiunile standard
  if(opts.notes||opts.po){
    var np='<div class="page">'+hdrHtml((isEN?'Internal instructions':'Instructiuni interne'))+
      (opts.notes?(isEN?'<div class="section-title">INTERNAL INSTRUCTIONS</div>':'<div class="section-title">INSTRUCTIUNI INTERNE</div>')+
        '<div style="border:0.5px solid #D0D5E0;border-top:none;padding:12px;font-size:9.5pt;line-height:1.7;white-space:pre-line">'+_ghidEsc(opts.notes)+'</div>':'')+
      (opts.po?'<div class="section-title"'+(opts.notes?' style="margin-top:14px"':'')+(isEN?'>REFERENCE OPERATING PROCEDURES</div>':'>PROCEDURI OPERATIONALE DE REFERINTA</div>')+
        '<div style="border:0.5px solid #D0D5E0;border-top:none;padding:12px;font-size:9.5pt;line-height:1.8">'+
        '<ul style="padding-left:20px;margin:0">'+String(opts.po).split(/\n+/).filter(function(l){return l.trim()}).map(function(l){return '<li>'+_ghidEsc(l.trim())+'</li>'}).join('')+'</ul>'+
        '</div>':'')+
      footerHtml()+'</div>';
    fixedPages.push(np);
  }
  if(opts.incLegend||opts.incRisk){
    var p='<div class="page">'+hdrHtml((isEN?'General framework - disinfection levels + risk score':'Cadru general - niveluri dezinfectie + scor de risc'))+
      (opts.incLegend?
        (isEN?'<div class="section-title">DISINFECTION LEVELS LEGEND - '+esc(cpv('termsEn.disinfectionOrder'))+'</div>':'<div class="section-title">LEGENDA NIVELURI DEZINFECTIE - ORD. MS 1761/2021</div>')+
        '<div class="legend">'+
          (isEN?'<span class="lchip l-inalt">HIGH LEVEL</span><span style="font-size:7.5pt">veg. bacteria + fungi + viruses + mycobacteria + spores</span>':'<span class="lchip l-inalt">NIVEL INALT</span><span style="font-size:7.5pt">bacterii veg. + fungi + virusuri + micobacterii + spori</span>')+
          '<span style="color:#bbb">|</span>'+
          (isEN?'<span class="lchip l-inter">INTERMEDIATE LEVEL</span><span style="font-size:7.5pt">veg. bacteria + fungi + mycobacteria + viruses (no spores)</span>':'<span class="lchip l-inter">NIVEL INTERMEDIAR</span><span style="font-size:7.5pt">bacterii veg. + fungi + micobacterii + virusuri (fara spori)</span>')+
          '<span style="color:#bbb">|</span>'+
          (isEN?'<span class="lchip l-scazut">LOW LEVEL</span><span style="font-size:7.5pt">most veg. bacteria + some fungi + some viruses (no mycobacteria, spores)</span>':'<span class="lchip l-scazut">NIVEL SCAZUT</span><span style="font-size:7.5pt">majoritate bacterii veg. + unii fungi + unele virusuri (fara micobacterii, spori)</span>')+
        '</div>'
      :'')+
      (opts.incRisk?
        (isEN?'<div class="section-title">RISK SCORE CALCULATION AND DISINFECTION LEVEL - '+esc(cpv('termsEn.disinfectionOrder'))+'</div>':'<div class="section-title">CALCULUL SCORULUI DE RISC SI NIVELUL DE DEZINFECTIE - ORD. MS 1761/2021</div>')+
        '<div style="border:0.5px solid #D0D5E0;border-top:none;padding:8px 10px">'+
        '<div class="formula-box">'+
          (isEN?'<div class="formula-title">Total score =</div>':'<div class="formula-title">Scor total =</div>')+
          (isEN?'<div><strong>PC</strong> Probability of contamination (High=3, Medium=2, Low=1)</div>':'<div><strong>PC</strong> Probabilitatea contaminarii (Mare=3, Medie=2, Mica=1)</div>')+
          '<span style="font-size:14pt">+</span>'+
          (isEN?'<div><strong>FA</strong> Touch frequency (High=3, Low=1)</div>':'<div><strong>FA</strong> Frecventa atingerii (Mare=3, Mica=1)</div>')+
          '<span style="font-size:14pt">+</span>'+
          (isEN?'<div><strong>S</strong> Patient susceptibility (Increased=1, Low=0)</div>':'<div><strong>S</strong> Susceptibilitate pacienti (Crescuta=1, Scazuta=0)</div>')+
          '<span style="font-size:14pt">=</span>'+
          (isEN?'<div><strong>TOTAL SCORE</strong> (2-7) -&gt; mandatory level</div>':'<div><strong>SCOR TOTAL</strong> (2-7) -&gt; nivel obligatoriu</div>')+
        '</div>'+
        '<div class="scor-grid">'+
          (isEN?'<div class="scor-card s7"><div class="scor-head">SCORE = 7 - HIGH-LEVEL DISINFECTION</div><div class="scor-body"><strong>Minimum frequency:</strong> after each procedure/patient or min. 2 times/day.<br><strong>Areas:</strong><ul><li>Operating theatre, delivery rooms</li><li>MDRO isolation room, confirmed HAI, C. difficile</li><li>Laboratory, endoscopy, treatment unit</li><li>Ward waste storage (daily, after removal)</li></ul></div></div>':'<div class="scor-card s7"><div class="scor-head">SCOR = 7 - DEZINFECTIE NIVEL INALT</div><div class="scor-body"><strong>Frecventa minima:</strong> dupa fiecare procedura/pacient sau min. 2 ori/zi.<br><strong>Spatii:</strong><ul><li>Bloc operator, sali nasteri</li><li>Izolator BMR, IAAM confirmate, C. difficile</li><li>Laborator, endoscopie, baza tratament</li><li>Depozit deseuri sectii (zilnic dupa evacuare)</li></ul></div></div>')+
          (isEN?'<div class="scor-card s46"><div class="scor-head">SCORE = 4-6 - INTERMEDIATE LEVEL</div><div class="scor-body"><strong>Minimum frequency:</strong> at least once a day.<br><strong>Areas:</strong><ul><li>General wards, single rooms</li><li>Outpatient clinic, consulting rooms</li><li>Lift, high-traffic corridors</li><li>Radiology, diagnostic testing</li><li>Central waste storage (every 48 hours)</li></ul></div></div>':'<div class="scor-card s46"><div class="scor-head">SCOR = 4-6 - NIVEL INTERMEDIAR</div><div class="scor-body"><strong>Frecventa minima:</strong> cel putin 1 data/zi.<br><strong>Spatii:</strong><ul><li>Saloane generale, rezerve</li><li>Ambulatoriu, cabinete</li><li>Lift, holuri trafic ridicat</li><li>Radiologie, explorari</li><li>Depozit deseuri central (la 48 ore)</li></ul></div></div>')+
          (isEN?'<div class="scor-card s23"><div class="scor-head">SCORE = 2-3 - LOW LEVEL</div><div class="scor-body"><strong>Minimum frequency:</strong> once a day.<br><strong>Areas:</strong><ul><li>Main corridors, stairs</li><li>Administrative areas</li><li>Low-risk material stores</li><li>Technical areas</li></ul></div></div>':'<div class="scor-card s23"><div class="scor-head">SCOR = 2-3 - NIVEL SCAZUT</div><div class="scor-body"><strong>Frecventa minima:</strong> 1 data/zi.<br><strong>Spatii:</strong><ul><li>Holuri principale, scari</li><li>Spatii administrative</li><li>Depozite materiale risc scazut</li><li>Spatii tehnice</li></ul></div></div>')+
        '</div></div>'
      :'')+
      footerHtml()+'</div>';
    fixedPages.push(p);
  }
  if(opts.incPrecautii){
    var p='<div class="page">'+hdrHtml((isEN?'Mandatory general precautions':'Precautii generale obligatorii'))+
      (isEN?'<div class="section-title">MANDATORY GENERAL PRECAUTIONS</div>':'<div class="section-title">PRECAUTII GENERALE OBLIGATORII</div>')+
      '<div style="border:0.5px solid #D0D5E0;border-top:none;padding:8px 10px">'+
      '<div class="precautii-grid">'+
        (isEN?'<div class="precautii-card" style="border-color:#7C0A0A"><h5 style="color:#7C0A0A">HIGH LEVEL</h5>Operating theatre, delivery rooms, MDRO isolation room, confirmed HAI, C. difficile.<br><strong>Min. 2 times/day</strong> + after each procedure / discharge.</div>':'<div class="precautii-card" style="border-color:#7C0A0A"><h5 style="color:#7C0A0A">NIVEL INALT</h5>Bloc operator, sali nasteri, izolator BMR, IAAM confirmate, C. difficile.<br><strong>Min. 2 ori/zi</strong> + la fiecare procedura / externare.</div>')+
        (isEN?'<div class="precautii-card" style="border-color:#B85C00"><h5 style="color:#7C4A0A">INTERMEDIATE LEVEL</h5>General wards, laboratories, consulting rooms, outpatient clinic, lift.<br><strong>Min. once a day</strong> + whenever needed.</div>':'<div class="precautii-card" style="border-color:#B85C00"><h5 style="color:#7C4A0A">NIVEL INTERMEDIAR</h5>Saloane generale, laboratoare, cabinete, ambulatoriu, lift.<br><strong>Min. 1 data/zi</strong> + ori de cate ori este nevoie.</div>')+
        (isEN?'<div class="precautii-card" style="border-color:#1A5C1A"><h5 style="color:#1A5C1A">LOW LEVEL</h5>Corridors, administrative areas, low-risk stores.<br><strong>Once a day</strong> + whenever needed.</div>':'<div class="precautii-card" style="border-color:#1A5C1A"><h5 style="color:#1A5C1A">NIVEL SCAZUT</h5>Holuri, spatii administrative, depozite risc scazut.<br><strong>1 data/zi</strong> + ori de cate ori este nevoie.</div>')+
        (isEN?'<div class="precautii-card" style="border-color:#B85C00"><h5 style="color:#B85C00">GENERAL RULES</h5>':'<div class="precautii-card" style="border-color:#B85C00"><h5 style="color:#B85C00">REGULI GENERALE</h5>')+
          (isEN?'. <strong>Mechanical cleaning</strong> before any disinfection<br>':'. <strong>Curatare mecanica</strong> inainte de orice dezinfectie<br>')+
          (isEN?'. <strong>Observe the contact time</strong> in full<br>':'. <strong>Respectati timpul de contact</strong> integral<br>')+
          (isEN?'. <strong>PPE:</strong> gloves mandatory; goggles + mask for concentrates<br>':'. <strong>EIP:</strong> manusi obligatoriu; ochelari + masca la concentrati<br>')+
          (isEN?'. Solution <strong>fresh + labelled</strong> (concentration + date + expiry)<br>':'. Solutie <strong>proaspata + etichetata</strong> (concentratie + data + termen)<br>')+
          (isEN?'. <strong>Do not mix</strong> different biocidal products<br>':'. <strong>Nu amestecati</strong> produse biocide diferite<br>')+
          (isEN?'. Check <strong>water compatibility</strong> (cold/warm 35C)':'. Verificati <strong>compatibilitatea apei</strong> (rece/calda 35C)')+
        '</div>'+
      '</div></div>'+
      footerHtml()+'</div>';
    fixedPages.push(p);
  }
  if(opts.incRef){
    var refP='<div class="page">'+hdrHtml((isEN?'Legal references + abbreviations':'Referinte legale + abrevieri'))+
      (isEN?'<div class="section-title">LEGAL REFERENCES</div>':'<div class="section-title">REFERINTE LEGALE</div>')+
      '<div style="border:0.5px solid #D0D5E0;border-top:none;padding:10px;font-size:9pt;line-height:1.7">'+
        (isEN?'<p><strong>National regulations:</strong></p>':'<p><strong>Reglementare nationala:</strong></p>')+
        '<ul style="padding-left:20px;margin:6px 0">'+
          (isEN?'<li><strong>'+esc(cpv('termsEn.disinfectionOrder'))+'</strong> - Technical rules on disinfection, sterilisation and medical waste management (disinfection levels, risk score, frequencies)</li>':'<li><strong>Ord. MS 1761/2021</strong> - Norme tehnice privind dezinfectia, sterilizarea si gestionarea deseurilor medicale (niveluri dezinfectie, scor risc, frecvente)</li>')+
          (isEN?'<li><strong>'+esc(cpv('regulations.wasteOrder'))+'</strong> - Technical rules on medical waste management (categories, containers, labelling)</li>':'<li><strong>Ord. MS 1226/2012</strong> - Norme tehnice privind gestionarea deseurilor medicale (categorii, recipiente, marcare)</li>')+
          (isEN?'<li><strong>HG 856/2002</strong> - List of waste (HEW coding - 18 01 xx)</li>':'<li><strong>HG 856/2002</strong> - Lista deseurilor (codificare HEW - 18 01 xx)</li>')+
          (isEN?'<li><strong>'+esc(cpv('regulations.mainOrder'))+'</strong> - Approval of the rules for the surveillance, prevention and control of HAI</li>':'<li><strong>Ord. MS 1101/2016</strong> - Aprobarea normelor de supraveghere, prevenire si control IAAM</li>')+
        '</ul>'+
        (isEN?'<p style="margin-top:8px"><strong>European regulations:</strong></p>':'<p style="margin-top:8px"><strong>Reglementare europeana:</strong></p>')+
        '<ul style="padding-left:20px;margin:6px 0">'+
          (isEN?'<li><strong>Reg. EU 528/2012 (BPR)</strong> - Making available on the market and use of biocidal products. Product types (TP1-TP22)</li>':'<li><strong>Reg. EU 528/2012 (BPR)</strong> - Punerea pe piata si utilizarea produselor biocide. Tipuri de produse (TP1-TP22)</li>')+
          (isEN?'<li><strong>EN 14885</strong> - European standard for chemical disinfectants - application</li>':'<li><strong>EN 14885</strong> - Standard european dezinfectanti chimici - aplicare</li>')+
          (isEN?'<li><strong>EN 12791</strong> - Surgical hand disinfection</li>':'<li><strong>EN 12791</strong> - Dezinfectie chirurgicala maini</li>')+
          (isEN?'<li><strong>EN 1500</strong> - Hygienic handrub</li>':'<li><strong>EN 1500</strong> - Dezinfectie igienica maini prin frecare</li>')+
        '</ul>'+
        (isEN?'<p style="margin-top:8px"><strong>Abbreviations:</strong> IPC = Infection Prevention and Control; HAI = Healthcare-Associated Infections; MDRO = Multidrug-Resistant Organisms; TP = Product Types (BPR); PPE = Personal Protective Equipment; QAC = Quaternary Ammonium Compounds; DDAC = Didecyldimethylammonium chloride; PAA = Peracetic Acid; H2O2 = Hydrogen Peroxide; UVGI = Ultraviolet Germicidal Irradiation; DDD = Disinfection, Disinsection, Deratisation (pest control)</p>':'<p style="margin-top:8px"><strong>Abrevieri:</strong> CPIAAM = Compartiment Prevenire Infectii Asociate Asistentei Medicale; IAAM = Infectii Asociate Asistentei Medicale; BMR = Bacterii Multi-Rezistente; TP = Tipuri de Produs (BPR); EIP = Echipament Individual Protectie; QAC = Compusi de Amoniu Cuaternar; DDAC = Didecildimetilamoniu clorura; PAA = Acid Peracetic; H2O2 = Peroxid de Hidrogen; UVGI = Ultraviolet Germicidal Irradiation; DDD = Dezinfectie, Dezinsectie, Deratizare</p>')+
      '</div>'+
      footerHtml()+'</div>';
    fixedPages.push(refP);
  }

  var allPages=prodPages.concat(fixedPages);
  var totalPages=allPages.length;
  // Substituie placeholderii __PN__ si __PT__
  for(var pi=0;pi<allPages.length;pi++){
    allPages[pi]=allPages[pi].split('__PN__').join(String(pi+1)).split('__PT__').join(String(totalPages));
  }
  return (isEN?'<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Biocide Usage Guide - ':'<!DOCTYPE html><html lang="ro"><head><meta charset="UTF-8"><title>Ghid Utilizare Biocide - ')+_ghidEsc(opts.hospital)+'</title><style>'+css+'</style></head><body>'+allPages.join('')+'</body></html>';
}
