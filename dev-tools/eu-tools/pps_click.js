// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.31 (3) - verificarea prin click a demo-ului englezesc: PPS 2026 importat (IR sintetic, dev-tools/demo/pps_ir.js) — bannerul de import,
// „Detalii ECDC”, raportul PPS Word (tabelul II.6 si concluzia), previzualizarea AI cu codurile de sectie (Anuleaza: nimic nu pleaca).
// In ambele limbi. Pune in browserul de test o cheie AI falsa (reteaua spre furnizori e blocata de boot.js).
// Utilizare: node dev-tools/eu-tools/pps_click.js <dist> <port>   (asteptat la 0.31: MRSA 1/3, VRSA 0/3, VRE 1/2, 3GC-NS 3/5, CAR-NS 1/5, 1/2, 1/1)
const boot=require('./sync2/boot.js');const cp=require('child_process');
(async()=>{const A=await boot(process.argv[2],+process.argv[3],require('path').join(__dirname,'..','demo_data_en.json'));const p=A.p,out={};
p.on('console',m=>{if(m.type()==='error')A.errors.push('console: '+m.text())});
for(const lang of ['en','ro']){const o=out[lang]={};
 await p.evaluate(async l=>{CFG.lang=l;await saveCfg(true,true);A.year=2026;nav('pps')},lang);await p.waitForTimeout(1500);
 o.banner=await p.evaluate(()=>{const b=[...document.querySelectorAll('#app-mn .ib')].find(x=>/HelicsWin/.test(x.textContent)&&/HAI/.test(x.textContent));return b?b.textContent.replace(/\s+/g,' ').trim().slice(0,220):null});
 o.kpi=await p.evaluate(()=>[...document.querySelectorAll('#app-mn .kc')].slice(0,6).map(k=>k.textContent.replace(/\s+/g,' ').trim()).join(' | '));
 await p.click('[onclick*="ppsShowIRDetails"]');await p.waitForTimeout(800);
 o.chips=await p.evaluate(()=>[...document.querySelectorAll('#mov .kpi')].map(x=>x.textContent).join(' | '));
 o.panelKpi=await p.evaluate(()=>[...document.querySelectorAll('#mov .kc')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' | '));
 await p.evaluate(()=>closeM());await p.waitForTimeout(300);
 const ev=p.waitForEvent('download',{timeout:60000});ev.catch(()=>{});await p.click('[onclick*="exportPPSWord"]');
 for(let i=0;i<6;i++){await p.waitForTimeout(700);const c=await p.evaluate(()=>{const m=document.getElementById('mov');if(m&&m.classList.contains('sh')){const b=m.querySelector('.btn.bp');if(b){b.click();return 1}}return 0});if(!c&&i>1)break}
 const d=await ev;const f=await d.path();const xml=cp.execSync('unzip -p "'+f+'" word/document.xml').toString();
 const txt=xml.replace(/<\/w:tr>/g,'\n').replace(/<\/w:p>/g,' ').replace(/<[^>]+>/g,'');const i=txt.search(/Table II\.6|Tabel II\.6/);
 o.word=d.suggestedFilename();o.ii6=txt.slice(i).split('\n').slice(1,8).map(x=>x.replace(/\s+/g,' ').trim());
 const cc=txt.match(/(Markeri ECDC detectati|ECDC markers detected)[^\n]*/);o.concl=cc&&cc[0].slice(0,190);
 // 1.0 G3-b (S3): pragul indicatiei documentate e al aplicatiei, nu „ECDC target”: [aparitii „application target / tinta aplicatiei”, aparitii „ECDC target / tinta ECDC”]
 o.docTarget=[(txt.match(/[Aa]pplication target|[Tt]inta aplicatiei/g)||[]).length,(txt.match(/ECDC target|[Tt]inta ECDC/g)||[]).length];
 // AI: butonul din Rapoarte, previzualizarea, Anuleaza
 await p.evaluate(async()=>{aiKeySet('test-key-not-real');CFG.ai_provider=CFG.ai_provider||'gemini';await saveCfg(true,true);nav('rapoarte')});await p.waitForTimeout(1200);
 await p.click('[onclick*="genAnalizaIAAMWordAI"]');
 for(let i=0;i<40;i++){await p.waitForTimeout(500);const st=await p.evaluate(()=>{if(document.getElementById('ai-pv-text'))return 'pv';const m=document.getElementById('mov');if(m&&m.classList.contains('sh')){const b=m.querySelector('.btn.bp');if(b){b.click();return 'clicked:'+m.textContent.slice(0,60)}}return 'wait'});if(st==='pv')break;if(i===39)throw new Error('no preview: '+st)}
 o.aiRows=await p.evaluate(()=>[...document.querySelectorAll('#mov table tr')].map(r=>[...r.cells].map(c=>c.textContent.trim()).join(' ')).filter(x=>x).join(' | '));
 o.aiPromptHasNames=await p.evaluate(()=>{const t=document.getElementById('ai-pv-text').value;return CFG.sections.filter(s=>t.indexOf(s.name)>=0).map(s=>s.name)});
 o.aiCodesInPrompt=await p.evaluate(()=>(document.getElementById('ai-pv-text').value.match(/\b(MED|SUR|ICU|PED|GO|OTH|MIX|GER|PSY|RHB|LTC|NEO)-\d+\b/g)||[]).filter((v,i,a)=>a.indexOf(v)===i).sort().join(' '));
 await p.evaluate(()=>{const b=[...document.querySelectorAll('#mov .btn')].find(x=>/Cancel|Anuleaza|Anulează/.test(x.textContent));b&&b.click()});await p.waitForTimeout(600);
 o.afterCancel=await p.evaluate(()=>({modal:document.getElementById('mov').classList.contains('sh'),gen:!!document.querySelector('.gen-ov.sh,#gen-ov.sh')}));
}
// 0.37 (C16): importul unui export cu doua studii (tabelele citite sunt inlocuite in pagina cu tabele sintetice, forma 4.8.1) si o arhiva
// .zip fara .mdb (cititorul real). Se alege studiul 2025; se verifica lista, anul importului, pacientii, sursa din „Detalii ECDC”.
// 0.42 (H3): exportul sintetic are id-uri numerice in TOATE campurile codificate, ca exportul real (ReferencePPS.mdb, schema 12):
// i_mo, i_site, w_spec, w_conspec, h_type, i_id, i_currentward, i_vasopressor, i_adm, i_ori, i_b_ori, ir_sir1/2, ir_pdr, p_sex, p_mccabe,
// p_surg, p_cl / p_pl / p_uc / p_mv / p_has_hai / p_has_amu, amu_atc / amu_ind / amu_dia / amu_rou (ir_ab1 / ir_ab2 raman text: forma lor se
// confirma la primul export cu HAI). Nu e un fisier .mdb (mdb-reader nu scrie): sunt tabelele pe care readHelicWinTables le-ar intoarce.
// Studiul 2025 are 5 IAAM si 7 antibiograme, cu un IR la MRSA (avertisment) si un IR la CAR-NS (numarat), un U (in afara).
// Se verifica bannerul, „Detalii ECDC” (siturile ca coduri, markerii, avertismentul IR) si tabelul II.6 din Word (numarat, nu gol).
{const o=out.studies={};
 await p.evaluate(async()=>{CFG.lang='ro';await saveCfg(true,true);A.year=2026;nav('pps')});await p.waitForTimeout(1200);
 const zip=(()=>{const nm=Buffer.from('citeste.txt'),raw=Buffer.from('x');const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt32LE(1,18);h.writeUInt32LE(1,22);h.writeUInt16LE(nm.length,26);
  const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt32LE(1,20);c.writeUInt32LE(1,24);c.writeUInt16LE(nm.length,28);const cb=Buffer.concat([c,nm]);
  const e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(cb.length,12);e.writeUInt32LE(31+nm.length-1+1,16);
  return Buffer.concat([h,nm,raw,cb,e])})();
 await p.evaluate(()=>importHelicsWinMDB());await p.waitForTimeout(400);
 await p.setInputFiles('#f-hw-mdb',{name:'export.zip',mimeType:'application/zip',buffer:zip});await p.waitForTimeout(1200);
 o.zipNoMdb=await p.evaluate(()=>document.getElementById('hw-mdb-status').textContent.trim());
 await p.evaluate(()=>closeM());
 await p.evaluate(()=>{window.readHelicWinTables=async function(){const T={
   tbl_hosp:[{h_code:'HOSPX9',h_name:''}],
   tbl_hosp_data:[{s_dt_st:'2025-05-12',s_dt_end:'2025-05-30',h_beds:300,h_type:17},{s_dt_st:'2026-05-11',s_dt_end:'2026-05-29',h_beds:310,h_type:17}],
   tbl_ward:[{w_code:'WMED',w_name:'Interne'},{w_code:'WICU',w_name:'ATI'}],
   tbl_ward_den1:[{w_code:'WMED',s_dt:'2025-05-13',w_spec:5,w_pats:3},{w_code:'WICU',s_dt:'2025-05-14',w_spec:4,w_pats:2},{w_code:'WMED',s_dt:'2026-05-12',w_spec:5,w_pats:4}],
   tbl_ward_den2:[],settings:[{version:12}],
   // pacientii 1-5 in 2025 (1-3 Interne, 4-5 ATI), 6-9 in 2026; IAAM la 1-5 si 6
   tbl_pats:[1,2,3,4,5,6,7,8,9].map(function(i){var hai=i<=6,icu=i===4||i===5;return {p_id:i,w_code:i<=3||i>=6?'WMED':'WICU',s_dt:i<=3?'2025-05-13':i<=5?'2025-05-14':'2026-05-12',
     p_sex:i%2?2:3,p_age_p1:50+i,w_conspec:icu?40:23,p_mccabe:icu?3:2,p_surg:2,p_cl:icu?4:2,p_pl:4,p_uc:icu?4:2,p_mv:i===4?4:2,p_has_hai:hai?4:2,p_has_amu:hai?4:2}}),
   // situri: 6 PN1, 18 BSI, 15 UTI-A, 3 SSI-D; i_ori 2 CURR; i_b_ori 3 C-CVC; i_adm 2 N; i_id 4 Y / 5 NA; i_currentward 4 Y; i_vasopressor 2 N / 4 Y
   tbl_hai:[{p_id:1,i_site:15,i_ori:2,i_adm:2,i_id:4,i_currentward:4,i_vasopressor:2},{p_id:2,i_site:3,i_ori:2,i_adm:2,i_id:5,i_currentward:4,i_vasopressor:2},
     {p_id:3,i_site:15,i_ori:2,i_adm:2,i_id:2,i_currentward:4,i_vasopressor:2},{p_id:4,i_site:6,i_ori:2,i_adm:2,i_id:4,i_currentward:4,i_vasopressor:4},
     {p_id:5,i_site:18,i_ori:2,i_b_ori:3,i_adm:2,i_id:4,i_currentward:4,i_vasopressor:2},{p_id:6,i_site:6,i_ori:2,i_adm:2,i_id:4,i_currentward:4,i_vasopressor:2}],
   // i_mo: 116 STAAUR, 79 KLEPNE, 55 ESCCOL, 103 PSEAER, 7 ACIBAU, 51 ENCFAE; ir_sir: 2 S, 3 I, 4 R, 5 U, 6 IR; ir_pdr: 2 N
   tbl_hai_res:[{p_id:1,i_site:15,i_mo:116,ir_ab1:'OXA',ir_sir1:4,ir_ab2:'GLY',ir_sir2:2,ir_pdr:2},{p_id:2,i_site:3,i_mo:116,ir_ab1:'OXA',ir_sir1:6,ir_pdr:2},
     {p_id:3,i_site:15,i_mo:79,ir_ab1:'C3G',ir_sir1:4,ir_ab2:'CAR',ir_sir2:6,ir_pdr:2},{p_id:3,i_site:15,i_mo:55,ir_ab1:'C3G',ir_sir1:2,ir_ab2:'CAR',ir_sir2:2,ir_pdr:2},
     {p_id:4,i_site:6,i_mo:103,ir_ab1:'CAR',ir_sir1:3,ir_pdr:2},{p_id:4,i_site:6,i_mo:7,ir_ab1:'CAR',ir_sir1:5,ir_pdr:2},{p_id:5,i_site:18,i_mo:51,ir_ab1:'GLY',ir_sir1:4,ir_pdr:2},
     {p_id:6,i_site:6,i_mo:116,ir_ab1:'OXA',ir_sir1:2,ir_pdr:2}],
   // amu_atc: 69 J01DD04, 4 J01CR02, 139 J01DH02, 270 J01XA01; amu_ind 4 HI; amu_rou 4 P; amu_dia 18 PYE, 17 PNEU, 8 CVS ...
   tbl_amu:[{p_id:1,amu_atc:69,amu_ind:4,amu_dia:18,amu_rou:4},{p_id:2,amu_atc:4,amu_ind:4,amu_dia:25,amu_rou:4},{p_id:3,amu_atc:139,amu_ind:4,amu_dia:18,amu_rou:4},
     {p_id:4,amu_atc:139,amu_ind:4,amu_dia:17,amu_rou:4},{p_id:5,amu_atc:270,amu_ind:4,amu_dia:7,amu_rou:4},{p_id:6,amu_atc:4,amu_ind:4,amu_dia:17,amu_rou:4}]};
   return {tables:T,archived:null}}});
 await p.evaluate(()=>importHelicsWinMDB());await p.waitForTimeout(400);
 await p.setInputFiles('#f-hw-mdb',{name:'export_2studii.mdb',mimeType:'application/octet-stream',buffer:Buffer.from('stub')});await p.waitForTimeout(800);
 o.choices=await p.evaluate(()=>[...document.querySelectorAll('input[name="hw-study"]')].map(r=>r.parentElement.textContent.trim()+(r.checked?' [x]':'')));
 o.nothingYet=await p.evaluate(async()=>(await ga('pps')).filter(r=>r.type==='pps_ir'&&r.year===2025).length);
 await p.evaluate(()=>{document.querySelector('input[name="hw-study"][value="0"]').checked=true});
 const dl=p.waitForEvent('download',{timeout:8000}).catch(()=>null);
 await p.click('[onclick="_ppsMdbImportStudy()"]');await dl;await p.waitForTimeout(1500);
 o.saved=await p.evaluate(async()=>{const r=(await ga('pps')).find(x=>x.type==='pps_ir'&&x.year===2025);return r?{year:r.year,patients:r.ir.patients.length,wards:r.ir.wards.length,study:r.ir._source.study,schema:r.ir._source.schemaVersion,file:r._sourceFile}:null});
 o.aggs2025=await p.evaluate(async()=>(await ga('pps')).filter(x=>x.year===2025&&x._fromIR&&x.type!=='pps_ir').map(x=>x.patients).sort().join(','));
 o.yearAfter=await p.evaluate(()=>A.year);o.modalOpen=await p.evaluate(()=>document.getElementById('mov').classList.contains('sh'));
 // 0.42 (H3): campurile rezolvate in IR-ul salvat (codurile, nu id-urile)
 o.irFields=await p.evaluate(async()=>{const r=(await ga('pps')).find(x=>x.type==='pps_ir'&&x.year===2025);if(!r)return null;const ir=r.ir;
   return {hospitalType:ir.hospital.type,specialties:ir.wards.map(w=>w.specialty).join(','),conspec:[...new Set(ir.patients.map(p=>p.consultingSpecialty))].join(','),
     sites:ir.hais.map(h=>h.site).join(','),origins:[...new Set(ir.hais.map(h=>h.origin))].join(','),bsiOrigin:ir.hais.map(h=>h.bsiOrigin).filter(Boolean).join(','),
     relevantDevice:ir.hais.map(h=>h.relevantDevice).join(','),associatedCurrentWard:[...new Set(ir.hais.map(h=>h.associatedCurrentWard))].join(','),vasopressor:ir.hais.map(h=>h.vasopressor).join(','),
     presentOnAdmission:[...new Set(ir.hais.map(h=>h.presentOnAdmission))].join(','),microorganisms:ir.resistance.map(x=>x.microorganism).join(','),
     sir:ir.resistance.map(x=>[x.marker1,x.marker2].filter(Boolean).map(m=>m.antibiotic+':'+m.sir).join('+')).join(' '),pdr:[...new Set(ir.resistance.map(x=>x.pdr))].join(','),
     atc:ir.amu.map(a=>a.atc).join(','),indication:[...new Set(ir.amu.map(a=>a.indication))].join(','),route:[...new Set(ir.amu.map(a=>a.route))].join(','),
     unresolved:ir._source.warnings.filter(w=>/unresolved|HW:/.test(w))}});
 o.banner=await p.evaluate(()=>{const b=[...document.querySelectorAll('#app-mn .ib')].find(x=>/HelicsWin/.test(x.textContent)&&/HAI/.test(x.textContent));return b?b.textContent.replace(/\s+/g,' ').trim().slice(0,220):null});
 await p.click('[onclick*="ppsShowIRDetails"]');await p.waitForTimeout(600);
 o.detailsSource=await p.evaluate(()=>{const m=document.getElementById('mov').textContent.match(/Sursa: [^·]*·[^·]*·?[^(]*\(adapter [^)]*\)/);return m&&m[0].replace(/\s+/g,' ')});
 o.detailsSites=await p.evaluate(()=>{const h=[...document.querySelectorAll('#mov h4')].find(x=>/situri ECDC|ECDC site/.test(x.textContent));const t=h&&h.nextElementSibling;return t?[...t.querySelectorAll('tbody tr')].map(r=>[...r.cells].map(c=>c.textContent.trim()).join(' ')).join(' | '):null});
 o.detailsChips=await p.evaluate(()=>[...document.querySelectorAll('#mov .kpi')].map(x=>x.textContent).join(' | '));
 o.detailsIrNote=await p.evaluate(()=>[...document.querySelectorAll('#mov .pps-ir-note')].map(x=>x.textContent).join(' | '));
 await p.evaluate(()=>closeM());await p.waitForTimeout(300);
 const ev2=p.waitForEvent('download',{timeout:60000});ev2.catch(()=>{});await p.click('[onclick*="exportPPSWord"]');
 for(let i=0;i<6;i++){await p.waitForTimeout(700);const c=await p.evaluate(()=>{const m=document.getElementById('mov');if(m&&m.classList.contains('sh')){const b=m.querySelector('.btn.bp');if(b){b.click();return 1}}return 0});if(!c&&i>1)break}
 const d2=await ev2;const f2=await d2.path();const xml2=cp.execSync('unzip -p "'+f2+'" word/document.xml').toString();
 const txt2=xml2.replace(/<\/w:tr>/g,'\n').replace(/<\/w:p>/g,' ').replace(/<[^>]+>/g,'');const j2=txt2.search(/Table II\.6|Tabel II\.6/);
 o.word=d2.suggestedFilename();o.ii6=txt2.slice(j2).split('\n').slice(1,8).map(x=>x.replace(/\s+/g,' ').trim());
 o.ii6IrNote=(txt2.slice(j2).match(/\d+ izolat[e]? cu IR la [^.]*\./)||[null])[0];
}
out.errors=A.errors.filter(e=>!/ERR_TUNNEL|ERR_FAILED|net::|The archive holds no \.mdb file/.test(e));console.log(JSON.stringify(out,null,1));await A.close()})();
