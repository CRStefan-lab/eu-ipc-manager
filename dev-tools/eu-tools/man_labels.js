// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Etichetele citate de manual (_mUi) exista in interfata editiei si limbii respective? (R5, 0.23 — pragul de acceptare)
//
//   node dev-tools/eu-tools/man_labels.js <eu|ro> <captura.json> [--all]
//
// Manualul afisat se construieste ca in aplicatie: manual.js + suprapunerile din manual_eu.js, cu profilul editiei si pe limba
// afisata. Fiecare eticheta se cauta in textul capturat de capture.js pe ACEEASI editie, in aceeasi limba, pe toate paginile in
// afara de Manual. Ce nu e in captura (dialoguri, formulare, butoane din alte stari ale paginii) se cauta in sursa editiei
// (src/, fara manual.js si manual_eu.js, cu profilul editiei); acolo cautarea nu stie limba ramurii, deci se listeaza separat,
// de verificat cu ochiul.
// Comparatia ignora emoji-urile, entitatile, semnul „+ ” din fata si spatiile; diferentele doar de majuscule se raporteaza aparte.
// Iesire: 0 daca fiecare eticheta e gasita (in captura sau in sursa), 1 altfel.
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path');
const [ED,CAP]=process.argv.slice(2);const ALL=process.argv.includes('--all');
if(!/^(eu|ro)$/.test(ED||'')||!CAP){console.log('node man_labels.js <eu|ro> <captura.json> [--all] [--profile <profil.json>]');process.exit(2)}
// 1.0 G5 (nota Fable, 1.12.2026): o captura facuta cu un profil (capture.js --profile profiles/RO.json) se verifica pe manualul asa cum il
// scrie acel profil: etichetele citate cu valoarea din profil (_manLbl xdr: „Export the <autoritate> register (Excel)”) altfel ies LIPSA.
const _pi=process.argv.indexOf('--profile');
const PROFILE=_pi>=0?JSON.parse(fs.readFileSync(path.resolve(process.argv[_pi+1]),'utf8')).profile:null;
const ROOT=path.join(__dirname,'..','..'),SRC=path.join(ROOT,'src','js')+path.sep;

const ctx={console,CFG:Object.assign({lang:'ro',sections:[]},PROFILE?{country_profile:PROFILE}:{}),A:{year:2026}};ctx.window=ctx;
ctx.document={getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []}};
vm.createContext(ctx);
['country/'+ED+'.js','profile.js','data_atb.js','raport_micro.js','xdr.js','helpers.js','focare.js','calendar.js','ai.js','../lib/lucide-1.48.0-icons.js','icons.js','manual.js','manual_eu.js']   // 1.0+ J3: calendar.js (CAL_EVT_EXP_SOON in fraza casetei de pe dashboard)
  .forEach(f=>vm.runInContext(fs.readFileSync(SRC+f,'utf8'),ctx,{filename:f}));
vm.runInContext('var CUR=COUNTRY.currency',ctx);
// 0.26 - bifele „Protectia datelor” (config.js nu e incarcat): functiile copiate din sursa, cu implicitul editiei
(function(){const cf=fs.readFileSync(SRC+'config.js','utf8');['_dpDefault','dpUseFo','dpHbv','dpFoCols','dpFoWidths'].forEach(n=>{
  const i=cf.indexOf('function '+n+'(');if(i<0)throw new Error('config.js: lipseste '+n);vm.runInContext(cf.slice(i,cf.indexOf('\nfunction ',i+1)),ctx)})})();

const ENT={rarr:'→',larr:'←',amp:'&',mdash:'—',ndash:'–',nbsp:' ',middot:'·',quot:'"',lt:'<',gt:'>'};
const dec=s=>s.replace(/&#(\d+);/g,(m,n)=>String.fromCodePoint(+n)).replace(/&([a-z]+);/g,(m,n)=>ENT[n]!=null?ENT[n]:m);
// fara emoji/simboluri si selectoare de varianta; „+ ” din fata nu conteaza (e in eticheta butonului sau nu, dupa modul)
// diacriticele nu conteaza (sursa le are pe unele butoane, manualul nu)
const norm=s=>dec(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/<[^>]+>/g,' ').replace(/[\u{1F000}-\u{1FFFF}\u{2190}-\u{2BFF}\u{FE0F}\u{200D}]/gu,' ')
  .replace(/\s+/g,' ').trim().replace(/^\+\s*/,'');
// O eticheta compusa in cod din bucati (T('cheie')+' (20 obiective)', '30 / 60 / 90 '+...): fiecare bucata de cel putin 4 litere
// intre semnele de punctuatie trebuie sa existe in sursa. Se raporteaza separat — e cea mai slaba dintre potriviri.
const parts=k=>k.split(/\s*[()\/—–+:,]\s*|\s\d+\s/).map(x=>x.trim()).filter(x=>/[A-Za-z]{4}/.test(x));

// Etichete care contin o valoare calculata (anul), citate in manual cu descrierea valorii. Verificate in cod, cu locul lor.
const VERIFICAT={
  'Copiaza obiectivele din anul anterior':"obiective.js: T('obj_copiaza_an')+' '+(y-1) — „Copiaza obiectivele din 2025”",
  'Copy the objectives from the previous year':"obiective.js: T('obj_copiaza_an')+' '+(y-1) — “Copy the objectives from 2025”",
  // trei taburi separate pe Dashboard; in captura apar „30 zile”, „60 zile”, „90 zile” (si „7 zile”)
  '30 / 60 / 90 zile':'dashboard.js: taburile ferestrei, cate unul pe numar de zile',
  '30 / 60 / 90 days':'dashboard.js: the window tabs, one per number of days'
};
const cap=JSON.parse(fs.readFileSync(CAP,'utf8'));
// Sursa aplicatiei FARA manual (altfel orice eticheta s-ar gasi in propriul ei text): index.html + toate fisierele din src/js.
const _lsJs=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?_lsJs(path.join(d,e.name)):/\.js$/.test(e.name)?[path.join(d,e.name)]:[]);
// in sursa nu se scot „etichetele HTML”: in cod, un `<` si urmatorul `>` pot cuprinde sute de linii, cu tot cu siruri
const normSrc=s=>dec(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
const srcTxt=normSrc([path.join(ROOT,'src','index.html')].concat(_lsJs(SRC).filter(f=>!/manual(_eu)?\.js$/.test(f)&&!/[\\/]country[\\/]/.test(f)||f.indexOf(path.sep+'country'+path.sep+ED+'.js')>=0))
  .map(f=>fs.readFileSync(f,'utf8')).join('\n').replace(/\\'/g,"'").replace(/\\u([0-9a-fA-F]{4})/g,(m,h)=>String.fromCharCode(parseInt(h,16))));
let rau=0;
['ro','en'].forEach(L=>{
  ctx.CFG.lang=L;
  const secs=vm.runInContext('manApply(MAN_SECTIONS,'+JSON.stringify(L)+')',ctx);
  const lab=new Map();
  secs.forEach(s=>{const c=s[L];((c.t||'')+(c.lead||'')+(c.b||'')).replace(/<span class="man-ui">([\s\S]*?)<\/span>/g,(m,x)=>{
    const k=norm(x);if(k&&!lab.has(k))lab.set(k,s.id);return m})});
  const flat=v=>v&&typeof v==='object'?Object.keys(v).map(k=>flat(v[k])).join(' \u0000 '):String(v==null?'':v);
  const ui=norm(Object.keys(cap.text[L]).filter(k=>k!=='manual').map(k=>flat(cap.text[L][k])).join(' \u0000 '));
  const uiLow=ui.toLowerCase(),srcLow=srcTxt.toLowerCase();
  const g={captura:[],majuscule:[],sursa:[],bucati:[],lipsa:[]};
  lab.forEach((id,k)=>{
    // ordinea conteaza: o potrivire fara majuscule prinde usor un cuvant din alt text („Duplicate” in „duplicate products”)
    if(ui.indexOf(k)>=0)g.captura.push(k);
    else if(srcTxt.indexOf(k)>=0)g.sursa.push(id+': '+k);
    else if(uiLow.indexOf(k.toLowerCase())>=0||srcLow.indexOf(k.toLowerCase())>=0)g.majuscule.push(id+': '+k);
    else if(VERIFICAT[k])g.bucati.push(id+': '+k+'  [verificat: '+VERIFICAT[k]+']');
    else if(parts(k).length&&parts(k).every(x=>srcLow.indexOf(x.toLowerCase())>=0))g.bucati.push(id+': '+k);
    else g.lipsa.push(id+': '+k);
  });
  rau+=g.lipsa.length;
  console.log('\n== editia '+ED.toUpperCase()+', limba '+L+': '+lab.size+' etichete distincte — in captura '+g.captura.length+
    ', doar majuscule diferite '+g.majuscule.length+', doar in sursa '+g.sursa.length+', compusa din bucati '+g.bucati.length+', LIPSA '+g.lipsa.length);
  if(g.lipsa.length)console.log('  LIPSA:\n    '+g.lipsa.join('\n    '));
  if(g.majuscule.length)console.log('  majuscule diferite:\n    '+g.majuscule.join('\n    '));
  if(ALL&&g.sursa.length)console.log('  doar in sursa (dialoguri, formulare):\n    '+g.sursa.join('\n    '));
  if(g.bucati.length)console.log('  compusa din bucati (de verificat in cod):\n    '+g.bucati.join('\n    '));
});
process.exit(rau?1:0);
