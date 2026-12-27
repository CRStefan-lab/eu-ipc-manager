// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// dlg_registry.js (trecerea prin dialoguri, D0, 07.12.2026) — registrul dialogurilor: pentru fiecare functie gasita de dlg_static.js (scanDialogs)
// fie starile in care o deschide dlg_geo.js, fie motivul pentru care nu o deschide (DECLARED). Conditiile 1 si 2 ale lui Fable (nota f77fdfa):
// fiecare dialog in fiecare stare care ii schimba continutul — nou, editare pe datele demo, fiecare pas al formularului IAAM, fiecare fila sau
// previzualizare din dialog. checkRegistry() pica pe o functie gasita in cod si absenta aici, si pe o intrare de aici care nu mai e in cod (suita).
//
// O intrare: { fn, file, group, root, page?, states: [[nume, js], ...], close? }
//   root  = radacina masurata (selector CSS); '#mov' pentru dialogurile din openM; '__last' = ultimul copil al lui <body> (toast-ul, fara id);
//   page  = pagina deschisa inainte (nav), cand dialogul depinde de ea (popup-ul calendarului);
//   js    = codul rulat in pagina, in interiorul unei functii async (are la dispozitie __file(selector, nume, text) — pune un fisier SINTETIC
//           intr-un <input type=file> si porneste change; __first(store, filtru) — prima inregistrare din demo care trece filtrul);
//   close = codul care il inchide (implicit: closeM() si scoaterea suprafetelor cunoscute).
// Fisierele folosite sunt sintetice, scrise aici (nimic dintr-un export real). Datele din editari sunt ale demo-ului englezesc (demo_data_en.json).
'use strict';
const CSV_LAB = 'Nr buletin;Data;Sectie;Tip proba;Germen;Antibiotic;Rezultat\nB1;08.03.2026;Interne;urocultura;Escherichia coli;Ciprofloxacina;R\nB1;08.03.2026;Interne;urocultura;Escherichia coli;Meropenem;S\nB2;09.03.2026;Chirurgie;secretie plaga;Staphylococcus aureus;Oxacilina;R\n';
const CSV_REG = 'Cod cerere;Data;Sectie;Analiza;Valoare\n1001;03/04/2026;Interne;Urocultura;Escherichia coli\n1001;03/04/2026;Interne;Sensibil la:;Ciprofloxacina\n';
const CSV_PPS = 'Sectie;Nr pacienti;Cu antibiotice;IAAM;Nr prescriptii\nInterne;20;8;1;10\nChirurgie;15;9;2;12\n';
const CSV_DDD = 'Sectie;Luna;ATC;Cantitate;Cale\nInterne;3;J01DD04;120;P\nChirurgie;3;J01CR02;80;O\nSectie necunoscuta;3;J01XX99;5;P\n';
const J = s => JSON.stringify(s);
const IAAM_EDIT = "(await __first('iaam',r=>r.year===A.year&&(r.germeni||[]).length&&(r.antibiotics||[]).length)).id";
const iaamSteps = (pref, idExpr) => Array.from({ length: 10 }, (_, i) => [pref + ' pas ' + i, 'await editIAAM(' + idExpr + ',' + i + ')' + (i ? '' : ';iaamNavTo(0)')]);
const REG = [
  // ── D1: formularul IAAM si antibiograma ──
  // D0b (acoperirea, cererea 2 a lui Fable): starile care arata stilurile din fisa ascunse sau nedeschise in pasii obisnuiti; valorile sunt puse in ciorna
  // (_iaamDraft / _iaamGermeni) si nu se salveaza; __iaam(pas, campuri) redeseneaza pasul
  { fn: 'editIAAM', file: 'iaam.js', group: 'D1', root: '#mov', states: iaamSteps('nou', 'null').concat(iaamSteps('editare', IAAM_EDIT)).concat([
    ['nou pas 0 sugar (varsta in luni)', 'await editIAAM(null,0);__iaam(0,{age:0,age_months:5})'],
    ['nou pas 0 pacient cu IAAM anterior', "await editIAAM(null,0);var r=await __first('iaam',r=>r.patient_initials&&r.date_of_birth&&r.sex);document.getElementById('f-pinit').value=r.patient_initials;document.getElementById('f-dob').value=r.date_of_birth;document.querySelector('#f-sex input[value='+r.sex+']').checked=true;await _doIaamMatch(null)"],
    ['nou pas 1 internari anterioare', "await editIAAM(null,1);__iaam(1,{prev_admissions:[{hospital:'Spital sintetic',section:'Interne',interval:'01.01-10.01.2026'}]})"],
    ['nou pas 2 debut in ziua 2, buletin de negativare', "await editIAAM(null,2);__iaam(2,{date_admission:'2026-03-01',date_symptom_onset:'2026-03-02',date_confirmed:'2026-03-03',iaam_category:(await __first('iaam',r=>r.iaam_category&&!/COV/.test(r.iaam_category))).iaam_category,bulletins_neg:[{nr:'N1',date:'2026-03-20'}]})"],
    ['nou pas 3 germen de precizat, S / I / R', "await editIAAM(null,3);_iaamGermeni=[{code:_allGermeniFlat().find(x=>needsCustomName(x.c)).c,name:'Alt germen',mdr:'Nu',probe_type:'',susceptibility:[{atb_code:'J01CR02',atb_name:'Amoxicilina-acid clavulanic',result:'S'},{atb_code:'J01DD04',atb_name:'Ceftriaxona',result:'I'},{atb_code:'J01MA02',atb_name:'Ciprofloxacina',result:'R'}]}];__iaam(3)"],
    ['nou pas 3 cautare de germen fara rezultat', "await editIAAM(null,3);await new Promise(r=>setTimeout(r,300));var i=document.getElementById('f-germ-search');i.focus();i.value='zzzz';filterGermeniDropdown('zzzz')"],
    ['nou pas 6 proceduri', "await editIAAM(null,6);__iaam(6,{procedures_list:[{proc:'Colecistectomie',date:'2026-03-02'}]})"],
    ['nou pas 8 biocide folosite', 'await editIAAM(null,8);__iaam(8,{biocides_used:[CFG.biocide_products[0].id]})'],
    ['nou pas 9 decedat, clasificare veche ca text', "await editIAAM(null,9);__iaam(9,{status_externare:'Decedat',cauza_deces:'IAAM',classification:'Infectie urinara (text din versiunea veche)'})"]]) },
  { fn: 'duplicateIAAM', file: 'iaam.js', group: 'D1', root: '#mov', states: [['duplicat', 'await duplicateIAAM(' + IAAM_EDIT + ')']] },
  { fn: 'openAbgModal', file: 'iaam.js', group: 'D1', root: '#abg-ov', states: [['antibiograma germenului 0', 'await editIAAM(' + IAAM_EDIT + ',3);openAbgModal(0)']],
    close: "var o=document.getElementById('abg-ov');if(o)o.remove();closeM()" },
  // ── D2: Biocide ──
  { fn: 'editBio', file: 'biocide.js', group: 'D2', root: '#mov', states: [['nou', 'await editBio(null)'], ['nou pe produs', 'await editBio(null,CFG.biocide_products[0].id)'],
    ['editare iesire', "await editBio((await __first('biocide',r=>r.type==='iesire')).id)"], ['editare intrare', "await editBio((await __first('biocide',r=>r.type==='intrare')).id)"],
    ['editare stoc initial', "await editBio((await __first('biocide',r=>r.type==='stoc_initial')).id)"],
    // D2 (acoperirea): produsul cu un aviz expirat si unul care expira curand (__bioP), miscarea cu documente vechi (legacy), produsul scris de mana
    ['nou pe produs cu avize expirat / expira curand', '__bioP();await editBio(null,\'dlg_p2\')'],
    ['nou pe produs fara avize', "if(!CFG.biocide_products.some(p=>p.id==='dlg_p'))CFG.biocide_products.push({id:'dlg_p',name:'Produs sintetic',avize:[]});await editBio(null,'dlg_p')"],
    ['editare miscare cu documente vechi', "await pt('biocide',{id:'dlg_leg',year:A.year,month:1,type:'intrare',product_id:CFG.biocide_products[0].id,quantity:1,attachments:{[BIO_ATT_TYPES[0].key]:[{name:'aviz_vechi.pdf',data:'data:application/pdf;base64,AA=='}]}},true);await editBio('dlg_leg')"],
    ['editare produs din afara catalogului', "await pt('biocide',{id:'dlg_cust',year:A.year,month:1,type:'iesire',product_name:'Produs scris de mana',quantity:2},true);await editBio('dlg_cust')"]],
    close: "closeM();CFG.biocide_products=CFG.biocide_products.filter(p=>p.id!=='dlg_p'&&p.id!=='dlg_p2');await __rm('biocide','dlg_leg');await __rm('biocide','dlg_cust')" },
  { fn: 'bioQuickAddProduct', file: 'biocide.js', group: 'D2', root: '#mov', states: [['nou', 'bioQuickAddProduct()']] },
  { fn: 'bioEditProduct', file: 'biocide.js', group: 'D2', root: '#mov', states: [['produs cu avize', 'bioEditProduct((CFG.biocide_products.find(p=>(p.avize||[]).length)||CFG.biocide_products[0]).id)'],
    ['produs fara avize', "CFG.biocide_products.push({id:'dlg_p',name:'Produs sintetic',avize:[]});bioEditProduct('dlg_p')"],
    ['produs cu aviz expirat / expira curand si documente', "__bioP();bioEditProduct('dlg_p2')"]],
    close: "closeM();CFG.biocide_products=CFG.biocide_products.filter(p=>p.id!=='dlg_p'&&p.id!=='dlg_p2')" },
  { fn: 'editBioAvize', file: 'biocide.js', group: 'D2', root: '#mov', states: [['avizele produsului', 'editBioAvize(Math.max(0,CFG.biocide_products.findIndex(p=>(p.avize||[]).length)))'],
    ['fara avize', "CFG.biocide_products.push({id:'dlg_p',name:'Produs sintetic',avize:[]});editBioAvize(CFG.biocide_products.length-1)"]],
    close: "closeM();CFG.biocide_products=CFG.biocide_products.filter(p=>p.id!=='dlg_p')" },
  { fn: '_showBioImportPreview', file: 'biocide.js', group: 'D2', root: '#mov', states: [['previzualizarea balantei',
    "var n=CFG.biocide_products[0].name;_bioImportData=_parseBioBalanceXlsx([['Data inceput: 01.01.2026 Data sfarsit: 31.03.2026'],['','','','Stoc initial','','Intrari','','Iesiri','','Stoc final',''],['Id','Cod','Nume','Cantitate','Valoare','Cantitate','Valoare','Cantitate','Valoare','Cantitate','Valoare'],['P1','C1',n,'10','100,00','5','50,00','3','30,00','12','120,00'],['P2','C2','Produs sintetic nou','0','0','4','40,00','1','10,00','3','30,00'],['P3','C3',n.slice(0,-1),'0','0','2','20,00','1','10,00','1','10,00'],['P4','C4',n.split(' ').slice(0,4).join(' '),'0','0','2','20,00','1','10,00','1','10,00']]);_showBioImportPreview()"]],
    close: '_bioImportData=null;closeM()' },
  { fn: 'showBioAttPopup', file: 'biocide.js', group: 'D2', root: '#bio-att-popup', states: [['atasamentele unei miscari',
    "await pt('biocide',{id:'dlg_att',year:A.year,month:1,type:'intrare',product_id:CFG.biocide_products[0].id,quantity:1,attachments:{[BIO_ATT_TYPES[0].key]:[{name:'fisa_sintetica.pdf',data:'data:application/pdf;base64,AA=='},{name:'a_doua_fisa.pdf',data:'data:application/pdf;base64,AA=='}]}},true);" +
    "var b=document.createElement('button');b.id='dlg-att-anchor';b.style.cssText='position:fixed;left:300px;top:200px';document.body.appendChild(b);showBioAttPopup({stopPropagation(){},target:b},'dlg_att',BIO_ATT_TYPES[0].key);await new Promise(r=>setTimeout(r,300))"]],
    close: "['bio-att-popup','dlg-att-anchor'].forEach(i=>{var e=document.getElementById(i);if(e)e.remove()});await __rm('biocide','dlg_att')" },
  { fn: 'genGhidBiocideOpenWizard', file: 'biocide_ghid.js', group: 'D2', root: '#mov', states: [['ghidul', 'genGhidBiocideOpenWizard()']] },
  // ── D3: importuri ──
  { fn: 'importLabCSV', file: 'antibiograma.js', group: 'D3', root: '#mov', states: [['gol', '__keep(\'lab_profiles\');importLabCSV()'],
    ['CSV tabelar', '__keep(\'lab_profiles\');importLabCSV();await __file("#f-lab","lab.csv",' + J(CSV_LAB) + ')'],
    ['registru LIS', '__keep(\'lab_profiles\');importLabCSV();await __file("#f-lab","registru.csv",' + J(CSV_REG) + ')'],
    ['format refuzat (PDF)', '__keep(\'lab_profiles\');importLabCSV();await __file("#f-lab","buletin.pdf","%PDF-1.4")'],
    // D3-0 (acoperirea): peste 60 de izolate pe calea automata, registrul LIS din HTML (peste 20 de izolate, un negativ), forma „text liber”
    // aleasa in dialog, registrul eSpital (matrice sintetica, fara CNP), profilul de import salvat
    ['CSV tabelar, peste 60 de izolate', "__keep('lab_profiles');importLabCSV();var L=['Nr buletin;Data;Sectie;Tip proba;Germen;Antibiotic;Rezultat'];for(var i=0;i<64;i++)L.push('B'+(100+i)+';08.03.2026;Interne;urocultura;Escherichia coli;Ciprofloxacina;'+(i%2?'R':'S'));await __file('#f-lab','mare.csv',L.join('\\n'))"],
    ['registru LIS din HTML', "__keep('lab_profiles');importLabCSV();var h='<html><body><table><tr><td>Cod</td><td>Pacient</td><td>Varsta</td><td>Analiza</td><td>Valoare</td></tr>';for(var i=0;i<22;i++){var c=1000+i;h+='<tr><td>'+c+'</td><td>X.Y.</td><td>60</td><td>Urocultura</td><td>Escherichia coli</td></tr><tr><td>'+c+'</td><td>X.Y.</td><td>60</td><td>Sensibil la:</td><td>Ciprofloxacina, Meropenem</td></tr><tr><td>'+c+'</td><td>X.Y.</td><td>60</td><td>Rezistent la:</td><td>Ampicilina</td></tr>'}h+='<tr><td>2000</td><td>Z.W.</td><td>70</td><td>Hemocultura</td><td>absent</td></tr></table></body></html>';await __file('#f-lab','registru.html',h)"],
    ['CSV, forma text liber', '__keep(\'lab_profiles\');importLabCSV();await __file("#f-lab","registru.csv",' + J(CSV_REG) + ");var f=document.getElementById('lab-fmt');if(!f)throw new Error('fara lab-fmt');f.value='narativ';_labFmtToggle()"],
    ['registru eSpital', "__keep('lab_profiles');importLabCSV();previewLabESpital([['Nr','Nume pacient','CNP','Data cererii','Medic trimitator'],['1','Pacient Sintetic (1001)','','01.03.2026','Dr. Sintetic'],['','Escherichia coli. Sensibil la: Ciprofloxacina, Meropenem. Rezistent la: Ampicilina','','',''],['2','Alt Pacient (1002)','','02.03.2026',''],['','Klebsiella pneumoniae. Sensibil la: Meropenem. Rezistent la: Ceftriaxona','','',''],['3','Al Treilea (1003)','','03.03.2026',''],['','Fara crestere','','','']],0)"],
    ['cu profil de import salvat', "__keep('lab_profiles');CFG.lab_profiles=(CFG.lab_profiles||[]).concat([{id:'dlg_prof',name:'Profil sintetic',map:{}}]);importLabCSV()"]],
    close: "closeM();CFG.lab_profiles=(CFG.lab_profiles||[]).filter(p=>p.id!=='dlg_prof')" },
  { fn: '_labImportDone', file: 'antibiograma.js', group: 'D3', root: '#mov', states: [['raportul importului', "await _labImportDone(12,3,2,[A.year],'')"], ['nimic importat', "await _labImportDone(0,0,5,[A.year],'')"]] },
  { fn: 'labAliasDialog', file: 'lab_profiles.js', group: 'D3', root: '#mov', states: [['denumiri nerecunoscute', '__keep(\'atb_aliases\',\'germ_aliases\',\'lab_profiles\');await labAliasDialog()'],
    ['cu antibiotic si germen nerecunoscute', "__keep('atb_aliases','germ_aliases','lab_profiles');await pt('lab_isolates',{id:'dlg_iso',year:A.year,organism:'Germen sintetic necunoscut',susceptibility:[{atb_name:'Antibioticum sinteticum',result:'R'}]},true);await labAliasDialog()"]], close: "closeM();await __rm('lab_isolates','dlg_iso')" },
  { fn: 'dddBulkImport', file: 'consum_atb.js', group: 'D3', root: '#mov', states: [['gol', 'dddBulkImport()'],
    ['previzualizarea', 'dddBulkImport();await dddParseFile(new File([' + J(CSV_DDD) + '],"consum.csv"));await new Promise(r=>setTimeout(r,600))'],
    // D3-0: peste 50 de randuri, colistina in grame, fosfomicina fara cale, amfotericina B fara forma, sectie necunoscuta si sectie goala; apoi
    // sectia implicita aplicata (goala)
    ['previzualizarea mare, cu avertismente', 'dddBulkImport();await dddParseFile(new File([__dddCsv()],"consum_mare.csv"));await new Promise(r=>setTimeout(r,600))'],
    ['sectia implicita aplicata', "dddBulkImport();await dddParseFile(new File([__dddCsv()],'consum_mare.csv'));await new Promise(r=>setTimeout(r,600));var fb=document.getElementById('ddd-imp-fallback-sec');if(!fb)throw new Error('fara sectie implicita');fb.value='';_dddApplyFallbackSec()"]] },
  { fn: 'editConsumATB', file: 'consum_atb.js', group: 'D3', root: '#mov', states: [['nou', 'await editConsumATB(null)'], ['editare', "await editConsumATB((await __first('atb_consum',r=>r.year===A.year)).id)"],
    ['nou amfotericina B (forma)', "await editConsumATB(null);document.getElementById('f-atc').value='J02AA01';document.getElementById('f-qty').value='2';dddUpdatePreview()"],
    ['nou fosfomicina fara cale', "await editConsumATB(null);document.getElementById('f-atc').value='J01XX01';document.getElementById('f-qty').value='6';document.getElementById('f-route').value='';dddUpdatePreview()"]] },
  { fn: 'editAtbApproval', file: 'consum_atb.js', group: 'D3', root: '#mov', states: [['nou', 'await editAtbApproval(null)'], ['editare', "await editAtbApproval((await __first('atb_approvals',r=>r.year===A.year)).id)"]] },
  { fn: 'importHelicsWin', file: 'pps.js', group: 'D3', root: '#mov', states: [['gol', 'importHelicsWin()'], ['previzualizarea', 'importHelicsWin();await __file("#f-hw","pps.csv",' + J(CSV_PPS) + ')']] },
  { fn: 'importHelicsWinMDB', file: 'pps.js', group: 'D3', root: '#mov', states: [['gol', 'importHelicsWinMDB()'],
    ['alegerea studiului', "importHelicsWinMDB();document.getElementById('hw-mdb-status').innerHTML=_ppsStudyChoiceHTML([{index:0,start:'2025-05-12',end:'2025-05-16',year:2025,patients:62},{index:1,start:'2026-05-11',end:'2026-05-15',year:2026,patients:71}],CFG.lang==='en')"]] },
  { fn: 'editPPS', file: 'pps.js', group: 'D3', root: '#mov', states: [['nou', 'await editPPS(null)'], ['editare', "await editPPS((await __first('pps',r=>!r.type)).id)"]] },
  { fn: 'ppsShowIRDetails', file: 'pps.js', group: 'D3', root: '#mov', states: [['detalii ECDC', "A.year=(await __first('pps',r=>r.type==='pps_ir')).year;await ppsShowIRDetails()"],
    // D3-0: un studiu sintetic (copia celui din demo, pe anul 2031) fara IAAM si cu un rezultat IR la marcherul MRSA
    ['studiu fara IAAM, cu IR la MRSA', "var rec=await __first('pps',r=>r.type==='pps_ir');var ir=JSON.parse(JSON.stringify(rec.ir));ir.hais=[];ir.resistance=(ir.resistance||[]).concat([{microorganism:'STAAUR',marker1:{antibiotic:'OXA',sir:'IR'}}]);await pt('pps',Object.assign({},rec,{id:'dlg_ir',year:2031,ir:ir}),true);A.__y=A.year;A.year=2031;await ppsShowIRDetails()"]],
    close: "closeM();if(A.__y){A.year=A.__y;delete A.__y}await __rm('pps','dlg_ir')" },
  // ── D4: celelalte module ──
  { fn: 'editDeadline', file: 'calendar.js', group: 'D4', root: '#mov', states: [['nou', 'await editDeadline(null)'],
    ['sablon', "await editDeadline((await __first('deadlines',r=>!r._parentName&&r.frequency&&r.frequency!=='singulara')).id)"],
    ['instanta', "await editDeadline((await __first('deadlines',r=>r._parentName)).id)"],
    // D4-0 (acoperirea): campurile fiecarei frecvente, alese in dialog (_dlFreqChange)
    ['nou zilnic', "await editDeadline(null);var f=document.getElementById('f-freq');f.value='zilnic';_dlFreqChange()"],
    ['nou saptamanal', "await editDeadline(null);var f=document.getElementById('f-freq');f.value='saptamanal';_dlFreqChange()"],
    ['nou lunar', "await editDeadline(null);var f=document.getElementById('f-freq');f.value='lunar';_dlFreqChange()"]] },
  { fn: 'editCalEvent', file: 'calendar.js', group: 'D4', root: '#mov', states: [['nou', 'await editCalEvent(null)'], ['nou pe o zi', "await editCalEvent(null,'2026-03-15')"],
    ['editare', "await editCalEvent((await __first('events',r=>1)).id)"]] },
  { fn: 'calDayClick', file: 'calendar.js', group: 'D4', root: '#cal-pop', overlay: '#cal-pop-ov', page: 'calendar', states: [
    ['ziua cu un eveniment', "var ev=await __first('events',r=>r.date);_calYear=+ev.date.slice(0,4);_calMonth=+ev.date.slice(5,7)-1;await calDayClick(ev.date)"],
    ['ziua cu un termen', "_calYear=A.year;_calMonth=2;var ev=(await getCalendarEvents(_calYear,_calMonth)).find(e=>e.type==='deadline');if(!ev)throw new Error('martie fara termene');await calDayClick(ev.date)"],
    ['zi goala', "_calYear=2026;_calMonth=1;await calDayClick('2026-02-01')"]],
    close: 'closeCalPopup()' },
  { fn: 'editTraining', file: 'instruire.js', group: 'D4', root: '#mov', states: [['nou', 'await editTraining(null)'], ['editare', "await editTraining((await __first('trainings',r=>r.year===A.year&&(r.participants||[]).length)).id)"],
    // D4-0: formatorul vechi scris ca text (fara formatori din lista), fara personal in Configurare, rezultatele testului fara punctaje / fara prag
    ['editare cu formator vechi (text)', "var r=await __first('trainings',r=>r.year===A.year);await pt('trainings',Object.assign({},r,{id:'dlg_tr',trainers:[],trainer:'Formator scris de mana'}),true);await editTraining('dlg_tr')"],
    ['lista de formatori deschisa', "await editTraining(null);document.querySelector('#mov .instd-dd').open=true;await new Promise(r=>setTimeout(r,120))"],
    ['nou fara personal configurat', 'window.__pers=CFG.personnel;CFG.personnel=[];await editTraining(null)'],
    ['editare, test fara punctaje', "await editTraining((await __first('trainings',r=>r.year===A.year&&(r.participants||[]).length)).id);_instrParticipants.forEach(p=>p.score='');_instrRefreshTest()"],
    ['editare, test fara prag', "await editTraining((await __first('trainings',r=>r.year===A.year&&(r.participants||[]).length)).id);_instrParticipants.forEach((p,i)=>p.score=60+i);document.getElementById('f-tpass').value='';_instrRefreshTest()"]],
    close: "closeM();if(window.__pers){CFG.personnel=window.__pers;delete window.__pers}await __rm('trainings','dlg_tr')" },
  { fn: 'wRecipEdit', file: 'deseuri.js', group: 'D4', root: '#mov', states: [['nou', '__keep(\'waste_recipients\');wRecipEdit(-1)'],
    ['editare', "__keep('waste_recipients');CFG.waste_recipients=(CFG.waste_recipients||[]).concat([{id:'dlg_r',name:'Recipient sintetic',category:WASTE_CATEGORIES[0].id,container_type:WASTE_CONTAINER_TYPES[0].id,color:WASTE_COLORS[0].id,volume:60}]);wRecipEdit(CFG.waste_recipients.length-1)"]],
    close: "closeM();CFG.waste_recipients=(CFG.waste_recipients||[]).filter(r=>r.id!=='dlg_r')" },
  { fn: 'editFocar', file: 'focare.js', group: 'D4', root: '#mov', states: [['nou', 'await editFocar(null)'], ['editare', "await editFocar((await __first('outbreaks',r=>1)).id)"],
    ['din detectie', "await editFocar(null,{name:'Cluster sintetic',pathogen:'Klebsiella pneumoniae',status:'suspiciune'})"],
    ['nou intr-un an fara cazuri', 'A.__y=A.year;A.year=2031;await editFocar(null)']],
    close: 'closeM();if(A.__y){A.year=A.__y;delete A.__y}' },
  { fn: 'editAES', file: 'aes.js', group: 'D4', root: '#mov', states: [['nou', 'await editAES(null)'], ['editare', "await editAES((await __first('aes_events',r=>r.kind==='event')).id)"],
    // D4-0: cu profilul Romaniei (metoda AES romaneasca), pus doar in memorie
    ['nou, profilul Romaniei', '__withRO();await editAES(null)']], close: 'closeM();__noRO()' },
  { fn: 'aesFindings', file: 'aes.js', group: 'D4', root: '#mov', states: [['constatarile anului', 'await aesFindings()']] },
  { fn: 'aesEditFig2', file: 'aes.js', group: 'D4', root: '#mov', states: [['situatia anuala', 'await aesEditFig2()']] },
  { fn: 'aesEditFig3', file: 'aes.js', group: 'D4', root: '#mov', states: [['vaccinarea personalului', 'await aesEditFig3()']] },
  { fn: 'editICD', file: 'icd.js', group: 'D4', root: '#mov', states: [['nou', 'await editICD(null)'], ['editare', "await editICD((await __first('icd_cases',r=>r.kind!=='lab')).id)"],
    // D4-0: data externarii si raspunsul despre internare in contradictie, debutul anterior sub 14 zile (avertismentele previzualizarii)
    ['nou, date in contradictie si debut anterior sub 14 zile', "await editICD(null);var s=(i,v)=>{var e=document.getElementById(i);if(!e)throw new Error('lipseste '+i);e.value=v};s('f-icd-onset','2026-03-20');s('f-icd-disch','2026-03-01');s('f-icd-stay','nu');s('f-icd-prevon','2026-03-12');_icdPreview()"]] },
  { fn: 'icdEditLab', file: 'icd.js', group: 'D4', root: '#mov', states: [['probele de scaun', 'await icdEditLab()']] },
  { fn: 'editAtp', file: 'atp.js', group: 'D4', root: '#mov', states: [['nou ATP', "await editAtp(null,'atp')"], ['nou proteine', "await editAtp(null,'protein')"],
    ['editare ATP', "await editAtp((await __first('atp',r=>atpTestType(r)==='atp')).id)"], ['editare proteine', "await editAtp((await __first('atp',r=>atpTestType(r)==='protein')).id)"]] },
  { fn: 'editAtpSurfaces', file: 'atp.js', group: 'D4', root: '#mov', states: [['suprafetele', 'editAtpSurfaces()'], ['suprafetele, rand nou', 'editAtpSurfaces();addAtpSurfaceRow()']] },
  { fn: 'editUv', file: 'uvcheck.js', group: 'D4', root: '#mov', states: [['nou', 'await editUv(null)'], ['editare', "await editUv((await __first('uvcheck',r=>1)).id)"]] },
  { fn: 'editAuto', file: 'autocontrol.js', group: 'D4', root: '#mov', states: [['nou', 'await editAuto(null)'], ['editare', "await editAuto((await __first('autocontrol',r=>r.year===A.year)).id)"],
    // D4-0: proba neconforma cu un germen din afara listei (campurile neconformitatii si germenul scris de mana)
    ['editare neconforma, germen din afara listei', "var r=await __first('autocontrol',r=>r.year===A.year&&r.result==='neconform');await pt('autocontrol',Object.assign({},r,{id:'dlg_auto',organism:'Germen sintetic din afara listei'}),true);await editAuto('dlg_auto')"]],
    close: "closeM();await __rm('autocontrol','dlg_auto')" },
  { fn: 'editRiskPoint', file: 'autocontrol.js', group: 'D4', root: '#mov', states: [['nou', 'await editRiskPoint(null)'], ['editare', "await editRiskPoint((await __first('ipc_registry',r=>r.kind==='risc')).id)"]] },
  { fn: '_showAuditTypeModal', file: 'audituri.js', group: 'D4', root: '#mov', states: [['tipul auditului', '_showAuditTypeModal()']] },
  { fn: '_showIgmReportDialog', file: 'audituri.js', group: 'D4', root: '#mov', states: [['raportul IGM', '_showIgmReportDialog()']] },
  // planul anual (plan_pagina.js): cate un dialog pe felul randului, nou si editare (starile cu campuri diferite), si aprobarea
  { fn: 'planEdit', file: 'plan_pagina.js', group: 'D4', root: '#mov', states: [['obiectiv nou', "await planEdit('obj',null)"], ['activitate noua', "await planEdit('act',null)"], ['risc nou', "await planEdit('risk',null)"],
    ['audit nou', "await planEdit('aud',null)"], ['instruire noua', "await planEdit('trn',null)"],
    ...['obj', 'act', 'risk', 'perm', 'aud', 'trn', 'res'].map(k => ['editare ' + k, "var M=await planModel(await planLoad(planYear()),CFG.lang==='en');await planEdit('" + k + "',M." + k + "[0].k)"])] },
  { fn: 'planApproveDlg', file: 'plan_pagina.js', group: 'D4', root: '#mov', states: [['aprobarea planului', 'await planApproveDlg()'],
    ['aprobarea unei revizii', "var r=await planLoad(planYear());r.rev=[{n:0,date:'2026-12-10',by:'Demo',what:''}];await pt('ipc_registry',r,true);await planApproveDlg()"]],
    close: "closeM();await __rm('ipc_registry','plan_'+planYear())" },
  { fn: '_showAddObjModal', file: 'obiective.js', group: 'D4', root: '#mov', states: [['obiectiv nou', '_showAddObjModal(A.year)']] },
  { fn: 'editDoc', file: 'documente.js', group: 'D4', root: '#mov', states: [['nou', 'await editDoc(null)'], ['editare', "await editDoc((await __first('documents',r=>1)).id)"]] },
  { fn: 'editIpcReport', file: 'documente.js', group: 'D4', root: '#mov', states: [['nou', 'await editIpcReport(null)'], ['editare', "await editIpcReport((await __first('ipc_registry',r=>r.kind==='raport_sectie')).id)"]] },
  { fn: 'editSanct', file: 'documente.js', group: 'D4', root: '#mov', states: [['nou', 'await editSanct(null)'], ['editare', "await editSanct((await __first('ipc_registry',r=>r.kind==='sanctiune')).id)"]] },
  { fn: 'xdrEditAlert', file: 'xdr.js', group: 'D4', root: '#mov', states: [['nou', 'await xdrEditAlert(null)'], ['editare', "await xdrEditAlert((await __first('ipc_registry',r=>r.kind==='amr_alert')).id)"],
    ['din detectie', "await xdrEditAlert(null,{iso_key:'dlg',nr_buletin:'B1',organism:'Klebsiella pneumoniae',patient_initials:'A.B.',clasa:'XDR',section:CFG.sections[0].id,sample_type:'hemocultura',date:'2026-03-08'})"]] },
  { fn: 'genWord', file: 'rapoarte.js', group: 'D4', root: '#mov', states: [['semnatarii', "genWord('genRaportAnualWord','Raport anual',[A.year])"]] },
  { fn: 'checkIncompleteIaam', file: 'rapoarte.js', group: 'D4', root: '#mov', states: [['cazuri incomplete', 'checkIncompleteIaam()']] },
  { fn: 'aiPreview', file: 'ai.js', group: 'D4', root: '#mov', states: [['previzualizarea AI',
    "aiPreview('Prompt sintetic pentru previzualizare.\\nHAI cases: 3 (MED-1, SUR-2).',{iaam:[{},{},{}],autocontrol:[{}]},{},'annual').catch(()=>{})"]],
    close: "var b=document.querySelector('#mov .mf .bo');if(b)b.click();closeM()" },
  // ── D5: aplicatia, bannerele, meniurile ──
  { fn: 'renderBPModal', file: 'config_page.js', group: 'D5', root: '#mov', states: [['fara perioade', 'editBedPeriods(0)'],
    ['cu perioade', "window._tmpBP=[{start:'01.01',end:'30.06',beds:30},{start:'01.07',end:'31.12',beds:25}];renderBPModal(0)"]] },
  { fn: 'showFileLocationModal', file: 'sync.js', group: 'D5', root: '#mov', states: [['locatia fisierului', 'showFileLocationModal()']] },
  { fn: '_showFileActionDialog', file: 'sync.js', group: 'D5', root: '#mov', states: [['deschide fisier', "_showFileActionDialog('nou.json','vechi.json')"]] },
  { fn: '_fileActionPreview', file: 'sync.js', group: 'D5', root: '#mov', states: [['previzualizarea fisierului',
    "_pendingFileHandle={name:'nou.json',getFile:async()=>({text:async()=>JSON.stringify({exportedBy:'Ana P.',exported:'2026-12-01T10:00:00.000Z',version:'1.0',data:{iaam:[{id:1}]}})})};await _fileActionPreview()"],
    // D5-0: fisierul care aduce si configurarea (randul cu spitalul, numele e sintetic)
    ['previzualizarea fisierului cu configurare', "_pendingFileHandle={name:'nou.json',getFile:async()=>({text:async()=>JSON.stringify({exportedBy:'Ana P.',exported:'2026-12-01T10:00:00.000Z',version:'1.0',config:{hospital_name:'Spital Sintetic'},data:{iaam:[{id:1}]}})})};await _fileActionPreview()"]] },
  { fn: 'showSyncDetails', file: 'sync.js', group: 'D5', root: '#mov', states: [['detaliile sincronizarii',
    "A.notifications.unshift({_mergeReport:{added:3,updated:2,deleted:1,kept:1,byUser:{'Ana P.':{added:2,updated:1,deleted:0,stores:{iaam:{added:2,updated:1,deleted:0}}}}},_time:Date.now()-3600000});showSyncDetails(0)"]],
    close: 'closeM();A.notifications.shift()' },
  { fn: 'showSyncLog', file: 'sync.js', group: 'D5', root: '#mov', states: [['istoricul gol', '__keep(\'sync_log\',\'__sl\');var k=CFG.sync_log;CFG.sync_log=[];showSyncLog();CFG.sync_log=k'],
    ['istoricul', "__keep('sync_log','__sl');CFG.__sl=CFG.sync_log;CFG.sync_log=[{time:'2026-12-05T10:15:00.000Z',report:{added:3,updated:2,deleted:1,kept:1,byUser:{'Ana P.':{added:2,updated:1,deleted:0,stores:{iaam:{added:2,updated:1,deleted:0}}}}}},{time:'2026-12-04T08:05:00.000Z',report:{added:1,updated:0,deleted:0,kept:0,byUser:{}}}];showSyncLog()"]],
    close: 'closeM();if(CFG.__sl!==undefined){CFG.sync_log=CFG.__sl;delete CFG.__sl}' },
  { fn: 'showSyncLogDetail', file: 'sync.js', group: 'D5', root: '#mov', states: [['o intrare din istoric',
    "__keep('sync_log','__sl');CFG.__sl=CFG.sync_log;CFG.sync_log=[{time:'2026-12-05T10:15:00.000Z',report:{added:3,updated:2,deleted:1,kept:1,byUser:{'Ana P.':{added:2,updated:1,deleted:0,stores:{iaam:{added:2,updated:1,deleted:0}}}}}}];showSyncLogDetail(0)"]],
    close: 'closeM();if(CFG.__sl!==undefined){CFG.sync_log=CFG.__sl;delete CFG.__sl}' },
  { fn: 'toggleUserMenu', file: 'sync.js', group: 'D5', root: '#user-menu', states: [['meniul utilizatorului', 'toggleUserMenu()']], close: "var m=document.getElementById('user-menu');if(m)m.remove()" },
  { fn: 'toggleSyncMenu', file: 'sync.js', group: 'D5', root: '#sync-menu', states: [['meniul sincronizarii', 'toggleSyncMenu()']], close: 'closeSyncMenu()' },
  { fn: 'showAttReconnectBanner', file: 'sync.js', group: 'D5', root: '#att-reconnect-banner', states: [['bannerul atasamentelor',
    "__keep('att_dir_name');sessionStorage.removeItem(LSP+'att_banner_dismissed');CFG.att_dir_name='Atasamente';showAttReconnectBanner()"]], close: "var b=document.getElementById('att-reconnect-banner');if(b)b.remove()" },
  { fn: 'toggleNotif', file: 'alarms.js', group: 'D5', root: '#notif-dd', states: [['alarmele', 'toggleNotif()'],
    // 1.4: lista se reface la deschidere, deci starile fara alarme si cu meniul „Amana” deschis se deseneaza dupa ea
    ['fara alarme', 'toggleNotif().then(function(){A.notifications=[];updateNotifBadge()})'],
    ['meniul Amana', "toggleNotif().then(function(){var b=document.querySelector('#notif-dd .am-z');if(b)b.click()})"],
    // D5-0: o notificare de sincronizare (link catre detalii, cu „acum N minute”), scoasa la inchidere
    ['cu o sincronizare', "A.notifications.unshift({link:'sync_details',icon:'refresh-cw',text:'Sincronizare: 3 noi',_time:Date.now()-120000,_dlgN:1});toggleNotif()"]],
    close: "document.getElementById('notif-dd').classList.remove('sh');A.notifications=A.notifications.filter(n=>!n._dlgN);buildNotifications()" },
  { fn: 'showUnsavedWarning', file: 'ui.js', group: 'D5', root: '#unsaved-warning', states: [['modificari nesalvate', 'showUnsavedWarning()']], close: "var d=document.getElementById('unsaved-warning');if(d)d.remove()" },
  { fn: 'showGoNotice', file: 'ui.js', group: 'D5', root: '#go-notice', states: [['refuzul unui fisier CPIAAM', "syncRefuseShow(syncRefuseText({version:'14.27'},'CPIAAM_Spital.json','other',CFG.lang==='en',false),CFG.lang==='en')"],
    ['mesaj fara drum', "showGoNotice({title:'Mesaj',text:'Text sintetic'})"]], close: 'closeGoNotice()' },
  { fn: 'anScurtOpen', file: 'an_scurt.js', group: 'D5', root: '#ys-ov', states: [['anul pe scurt', '__Y=A.year;A.year=2026;await anScurtOpen()'], ['ultimul ecran', '__Y=A.year;A.year=2026;await anScurtOpen();anScurtShow(99)']], close: 'anScurtClose();A.year=__Y' },
  { fn: 'showMigGuide', file: 'ajutor.js', group: 'D5', root: '#mov', states: [['nimic facut', "localStorage.removeItem(LSP+'mig_loaded');showMigGuide()"],
    ['backup incarcat', "localStorage.setItem(LSP+'mig_loaded','2026-01-01');showMigGuide()"]], close: "localStorage.removeItem(LSP+'mig_loaded');closeM()" },
  { fn: 'showGen', file: 'ui.js', group: 'D5', root: '#genov', states: [['se genereaza', "showGen(CFG.lang==='en'?'Generating the document...':'Se genereaza documentul...')"]], close: 'hideGen()' },
  { fn: 'showToast', file: 'helpers.js', group: 'D5', root: '__last', states: [['mesajul de confirmare', "showToast(CFG.lang==='en'?'Saved':'Salvat')"]], close: "var t=document.body.lastElementChild;if(t&&!t.id)t.remove()" },
  { fn: 'showUpdateBanner', file: 'init.js', group: 'D5', root: '#update-banner', states: [['versiune noua', "showUpdateBanner({version:'9.9',changelog:'Schimbari sintetice.',date:'2026-12-01'})"],
    ['versiune noua cu lista de schimbari', "showUpdateBanner({version:'9.9',changelog:['Schimbare sintetica 1','Schimbare sintetica 2'],date:'2026-12-01'})"]], close: "var b=document.getElementById('update-banner');if(b)b.remove()" },
  { fn: 'showUpdateSuccess', file: 'init.js', group: 'D5', root: '#update-success', states: [['actualizare descarcata', "showUpdateSuccess('9.9','ipc-manager.html')"]], close: "var b=document.getElementById('update-success');if(b)b.remove()" },
  { fn: 'showEmptyDBWarning', file: 'init.js', group: 'D5', root: '#empty-db-warning', states: [['baza goala', 'showEmptyDBWarning()']], close: "var b=document.getElementById('empty-db-warning');if(b)b.remove()" },
  { fn: 'showOlderVersionNotice', file: 'init.js', group: 'D5', root: '#upgrade-notice', states: [['versiune mai veche', "showOlderVersionNotice('9.9')"]], close: "var b=document.getElementById('upgrade-notice');if(b)b.remove()" },
  { fn: 'showAiKeyMovedNotice', file: 'init.js', group: 'D5', root: '#aikey-notice', states: [['cheia AI mutata', 'showAiKeyMovedNotice({kept:false})']], close: "var b=document.getElementById('aikey-notice');if(b)b.remove()" },
  { fn: 'showUpgradeNotice', file: 'init.js', group: 'D5', root: '#upgrade-notice', states: [['actualizare', "showUpgradeNotice('0.44')"],
    ['actualizare cu migrari', "showUpgradeNotice('0.44',null,{n:3},{n:2,cfg:true},{n:0})"]], close: "var b=document.getElementById('upgrade-notice');if(b)b.remove()" },
  { fn: 'showWizard', file: 'wizard.js', group: 'D5', root: '#wiz-ov', states: [1, 2, 3, 4, 5, 6, 7].map(n => ['pas ' + n, 'showWizard();' + (n > 1 ? 'renderWizStep(' + n + ')' : '')]), close: 'hideWizard()' },
  { fn: 'showPostWizard', file: 'wizard.js', group: 'D5', root: '#postwiz-ov', states: [['termenii', 'showPostWizard()'], ['sfaturile', "showPostWizard();renderPWStep('tutorial')"]], close: 'hidePW()' },
];
// functiile gasite in cod pe care unealta nu le deschide, cu motivul (azi niciuna: toate se deschid)
const DECLARED = [];
// D0b (cererea 2 a lui Fable): aparitiile style= / cssText pe care nicio stare nu le arata vizibil intr-un dialog, cu motivul (dlg_cov.js); cheia =
// fisier|functie|primele 40 de caractere ale stilului (dlg_cov.js le tipareste gata scrise). O aparitie a grupului urmator primeste o stare sau un motiv.
const PG_TL = 'pagina IAAM (cronologia), nu dialog: o masoara page_geo.js pe pagina iaam; vederea cu filtru (cluster activ / doar cazurile bifate) se deschide cu --after';
const COVERAGE_REASONS = {
  // D1 (iaam.js): bannerul de filtru al cronologiei, in cele doua desenari (_renderTimeline, ramura cluster si ramura „doar bifate”)
  'js/iaam.js|_renderTimeline|display:flex': PG_TL,
  // D4 (acoperirea, D4-0): pagini si elemente ascunse prin constructie
  "js/atp.js|editAtp|display:none": "ramura ascunsa a campurilor dupa tipul testului (ATP / proteine): pe ramura vizibila elementul nu are style; campul se comuta din cod (_atpTypeToggle)",
  "js/calendar.js|rCalendar|display:none": "popup-ul zilei din Calendar, ascuns pana il arata calDayClick (display scris din cod); pagina Calendar, nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_audCatDot|background:'+esc(_audCatColor(catId))+'": "pagina Audituri (punctul categoriei, culoare calculata); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_renderIgmAudit|display:'+(_igmSecOpen[sec.id]===false?'": "pagina Audituri, formularul auditului de igiena a mainilor (in pagina, nu dialog); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_renderIgmAudit|background:'+m.bg+';border-bottom:2px so": "pagina Audituri, formularul IGM (culorile momentelor OMS, calculate); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_renderIgmAudit|color:'+m.ink+'": "pagina Audituri, formularul IGM (culorile momentelor OMS, calculate); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_igmRowHTML|background:'+m.bg+'": "pagina Audituri, randul unei observatii IGM (culoare calculata); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_renderAgregatAudit|min-width:'+(300+displayCats.length*110)": "pagina Audituri, auditul agregat (latime calculata); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_renderAgregatAudit|background:'+esc(c.color)+';color:'+palO": "pagina Audituri, auditul agregat (culoarea categoriei, data); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_renderAgregatAudit|background:'+bg+'": "pagina Audituri, auditul agregat (celula, culoare calculata); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_renderAgregatAudit|'+fontStyle+'": "pagina Audituri, auditul agregat (stil calculat); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_renderAgregatAudit|font-weight:700;color:'+avgClr+'": "pagina Audituri, auditul agregat (media, culoare calculata); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/audituri.js|_foIndTableHTML|font-weight:700;color:'+col+'": "pagina Audituri, indicatorii auditului FO (culoare calculata); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/autocontrol.js|rAuto|margin-bottom:'+(_fara.length?'10px':'0'": "pagina Autocontrol (marja calculata); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/autocontrol.js|_renderPlanGroup|background:'+groupColors[g]+'": "pagina Autocontrol, planificarea (culoarea grupului, calculata); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/autocontrol.js|renderAutoTab2|'+(n?'background:'+bg+';color:'+fg:'back": "pagina Autocontrol, planificarea (celula, culori calculate); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/autocontrol.js|renderAutoTab2|visibility:hidden": "pagina Autocontrol, planificarea (celula goala de aliniere); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/autocontrol.js|renderAutoTab2|'+(n?'background:'+fg+';color:var(--onAc": "pagina Autocontrol, planificarea (insigna, culori calculate); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/autocontrol.js|renderPlanItem|display:none": "pagina Autocontrol, planificarea (detaliile unui punct, deschise din cod); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/calendar.js|renderDashCalendar|padding:12px;text-align:center;color:var": "dashboard, lista „Upcoming” (fara termene in fereastra aleasa); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/calendar.js|renderDashCalendar|font-size:11px;font-weight:700;color:var": "dashboard, lista „Upcoming” (antetul unei zile); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/calendar.js|renderDashCalendar|'+(isToday?'font-weight:600':'')+'": "dashboard, lista „Upcoming” (randul de azi, calculat); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/calendar.js|renderDashCalendar|width:8px;height:8px;border-radius:50%;f": "dashboard, lista „Upcoming” (punctul categoriei); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/calendar.js|renderDashCalendar|color:var(--txtL);min-width:50px": "dashboard, lista „Upcoming” (ora / ziua); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/calendar.js|renderDashCalendar|flex:1;overflow:hidden;text-overflow:ell": "dashboard, lista „Upcoming” (titlul); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/deseuri.js|_wRecipForecastHtml|background:'+_wasteCatColor(recip.catego": "pagina Deseuri, prognoza recipientelor (culoarea categoriei, data; demo-ul nu are recipiente); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/deseuri.js|_wRecipCatalogHtml|background:'+_wasteCatColor(r.category)+": "pagina Deseuri, catalogul recipientelor (culoarea categoriei, data; demo-ul nu are recipiente); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/focare.js|focCurveHTML|height:'+(v?Math.max(6,Math.round(v/max*": "pagina Focare, curba epidemica din detaliul focarului (inaltime calculata); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/obiective.js|rObiective|border-left:4px solid '+esc(cat.color||'": "pagina Obiective (culoarea categoriei, data); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/obiective.js|rObiective|background:'+esc(cat.color||'var(--c-nod": "pagina Obiective (culoarea categoriei, data); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/rapoarte.js|wChartImage|position:absolute;left:-10000px;top:-100": "panza graficului pentru Word, desenata in afara ecranului si scoasa dupa desen: nu e vizibila prin constructie",
  // D5-0 (acoperirea): pagini, ecranul de incarcare, butonul de instalare, textul din CHANGELOG
  "js/ajutor.js|rAjutor|display:none": "pagina Ajutor: mesajele „nicio intrebare / nicio abreviere”, ascunse pana la o cautare fara rezultat (display scris din cod); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/ajutor.js|downloadReportFile| pe butoane doar asezarea; check_transla": "text din CHANGELOG (o nota care pomeneste style=), nu un stil",
  "js/ajutor.js|rChangelog|display:none": "pagina Versiuni: nota tehnica a unei versiuni, deschisa din cod („Detalii tehnice”; in dist notele sunt scoase); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/ajutor.js|_glosarHTML|display:none": "pagina Ajutor, glosarul: „nicio abreviere”, ascuns pana la o cautare fara rezultat; nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/config_page.js|_renderProbeApplicabilityUI|background:'+bg+'": "pagina Configurare, aplicabilitatea probelor (antetul grupului, culoare calculata; grupurile pliate); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/config_page.js|_renderProbeApplicabilityUI|display:none": "pagina Configurare, aplicabilitatea probelor (randurile unui grup pliat, deschise din cod); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/config_page.js|rCfg|display:none": "pagina Configurare (carduri si campuri comutate din cod); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/config_page.js|rCfg|background:'+esc(c.color||'var(--c-nodat": "pagina Configurare, categoriile IPC (culoarea categoriei, data); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/config_page.js|rCfg|accent-color:'+esc(c.color||'var(--c-neu": "pagina Configurare, categoriile IPC (bifa in culoarea categoriei, data); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/config_page.js|rCfg|'+(w.active===false?'opacity:.5':'')+'": "pagina Configurare, codurile de deseuri (inactiv: estompat, calculat); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "js/config_page.js|rCfg|'+catSt+'": "pagina Configurare, categoriile (stil calculat); nu e dialog; ramane in trecerea dialogurilor, o masoara page_geo.js pe pagina",
  "index.html|(index.html)|text-align:center": "ecranul de incarcare (#app-loading), vizibil doar pana porneste aplicatia; nu se poate deschide intr-o stare",
  "index.html|(index.html)|border-color:color-mix(in srgb,var(--c-n": "ecranul de incarcare (#app-loading), rotita; vizibil doar pana porneste aplicatia",
  "index.html|btn-pwa-install|display:none": "butonul „Instaleaza aplicatia” din bara de sus, aratat din cod doar cand browserul ofera instalarea (beforeinstallprompt); display ramane pe element",
  // D2 (biocide.js): pagina Biocide (nu dialog, nu se muta in trecerea dialogurilor) si o functie fara apelant
  'js/biocide.js|rBio|margin-left:10px': 'pagina Biocide: butonul „toate / doar filtrate” din sumar, doar cu un filtru activ; nu e dialog (page_geo.js)',
  'js/biocide.js|rBio|white-space:nowrap': 'pagina Biocide: butonul „Migreaza la produs”, doar cand un produs are documente vechi pe miscari; nu e dialog (page_geo.js)',
  'js/biocide.js|rBio|margin-left:auto': 'pagina Biocide: butonul „+ Adauga” din panoul de documente al unui produs; nu e dialog (page_geo.js)',
  'js/biocide.js|bioAttIcons|display:flex;gap:3px;flex-wrap:wrap': 'bioAttIcons nu are niciun apelant (iconitele documentelor pe miscare, scoase la v12.82): cod mort, de scos pe lista urmatoare',
  'js/biocide.js|bioAttIcons|display:inline-flex;align-items:center;g': 'bioAttIcons nu are niciun apelant: cod mort, de scos pe lista urmatoare',
};
// exceptiile pe functie (toate aparitiile ei): documentele tiparibile si copiile verbatim, care raman pe stiluri scrise (dlg_style_limits.json)
const COVERAGE_EXCEPT_FN = {
  'js/biocide_ghid.js|genGhidBiocideHTML': 'exceptie: ghidul de biocide tiparibil (document cu scara lui, E4 in colors.js) ramane pe stiluri scrise',
};
// cheia unei stari in fisierul de iesire
const key = (e, s) => e.fn + ' | ' + s;
function checkRegistry(scan) {
  const inReg = new Map(REG.map(e => [e.fn + '@' + e.file, e])), decl = new Map(DECLARED.map(e => [e.fn + '@' + e.file, e]));
  const found = new Set(scan.map(x => x.fn + '@' + x.file));
  const missing = scan.filter(x => !inReg.has(x.fn + '@' + x.file) && !decl.has(x.fn + '@' + x.file)).map(x => x.file + ':' + x.fn);
  const stale = [...inReg.keys(), ...decl.keys()].filter(k => !found.has(k));
  const both = [...inReg.keys()].filter(k => decl.has(k));
  const noReason = DECLARED.filter(e => !e.reason || e.reason.length < 10).map(e => e.fn);
  const states = REG.reduce((n, e) => n + e.states.length, 0);
  return { opened: REG.length, declared: DECLARED.length, states, missing, stale, both, noReason };
}
module.exports = { REG, DECLARED, COVERAGE_REASONS, COVERAGE_EXCEPT_FN, checkRegistry, key };
if (require.main === module) {
  const r = checkRegistry(require('./dlg_static.js').scanDialogs());
  console.log('registrul dialogurilor: ' + r.opened + ' deschise (' + r.states + ' stari), ' + r.declared + ' declarate cu motiv; lipsa din registru: ' + r.missing.length +
    (r.missing.length ? ' ' + r.missing.join(' ') : '') + '; in registru, dar nu in cod: ' + r.stale.length + (r.stale.length ? ' ' + r.stale.join(' ') : '') +
    (r.both.length ? '; si deschise, si declarate: ' + r.both.join(' ') : '') + (r.noReason.length ? '; declarate fara motiv: ' + r.noReason.join(' ') : ''));
  process.exit(r.missing.length || r.stale.length || r.both.length || r.noReason.length ? 1 : 0);
}
