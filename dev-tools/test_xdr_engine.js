// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Testele motorului MDR/XDR/PDR, adoptate din CPIAAM 14.12 (`dev-tools/test_xdr_engine.js`, 119 teste); de la R5 (07.10.2026,
// decizia 2 a userului) corpul e cel din CPIAAM 14.13 (128 de teste: 14.12 + cele noua din semnalarea IPC Manager din 07.10.2026);
// de la 0.37 (D1, 19.10.2026) e cel din CPIAAM 14.19 (neschimbat din 14.14), in dev-tools/ro_suite/, copiat VERBATIM: se
// actualizeaza prin copiere, nu prin editare, si il ruleaza dev-tools/ro_suite/run.js. Ce e doar al editiei EU sta in
// sectiunea de la final („Editia EU”).
//
// Rulare:  node dev-tools/test_xdr_engine.js
// 0.40 M7: o singura editie (country/eu.js se incarca primul, ca in index.html). Modul `ro` al suitei a iesit odata cu editia RO;
// Romania se testeaza ca profil de tara (profiles/RO.json), cu contextele `mkRO` de mai jos.
// Numele campurilor din rezultatul lui xdrClassify sunt cele RO (intrinsec, excluseIntrinsec, pdrUE2028, esteMRSA);
// aliasurile EU din 0.14 (specieNaturala, naturale, pdrPosibil) sunt tranzitorii si se verifica mai jos, pereche cu pereche.
//
// Stare la adoptare (0.18, inainte de R1), masurata pe motorul EU fara niciun adaptor, in ambele editii:
//   94 OK, 3 esuate, apoi oprire la `c.excluseIntrinsec.length` (campul nu exista in 0.18). Esecurile asteptate,
//   cu punctul din R1 care le inchide:
//   - „procente EUCAST: „I” nu intra la rezistenta”  — micNesensibil nu citeste CFG.ast_standard        -> R1 (6)
//   - „ESBL pe panel mic -> MDR”                     — EU dadea posibil_XDR (regula 4B.14 neportata)     -> R1 (4)
//   - „regula aplicata -> Enterobacter cloacae complex (1.3)” — campul `intrinsec` si numarul randului EUCAST -> R1 (3)
//   Dupa campul lipsa ar mai fi cazut (masurat cu un adaptor temporar de nume): „K. pneumoniae: ticarcilina + ampicilina
//   asteptate -> 2” (ticarcilina nu era in tabelul EU) -> R1 (3); „esteMRSA -> true” -> R1 (3); DTR (micDtrCat) -> R1 (7).
//   Tinta R1: 119/119 in ambele editii.
process.env.TZ='Europe/Bucharest';   // testele pe ora si pe schimbarea orei presupun fusul Romaniei
const fs=require('fs'),vm=require('vm'),path=require('path');
if(process.argv[2]&&process.argv[2].toLowerCase()!=='eu'){console.log('Din 0.40 suita are o singura editie: node dev-tools/test_xdr_engine.js (Romania = profiles/RO.json)');process.exit(2)}
const ED='eu';
// 0.40 M7: country/ro.js a iesit. Un context „ro” din testele de dinainte (mk4b('ro',…), _t3('ro',…) …) = editia EU cu profiles/RO.json
// salvat ca in card (CFG.country_profile + _profileRefresh): Romania ca profil de tara. Ce dadea editia RO si nu da profilul e listat in
// testele respective, cu motivul (METODE_0.40.md §8).
const RO_PROFILE=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;
const SRC=path.join(__dirname,'..','src','js')+path.sep;
const ctx={console,CFG:{lang:'ro',sections:[]},A:{year:2026}};
vm.createContext(ctx);
// 0.21 (R3): data_atb.js se incarca inaintea motorului, ca in index.html — XDR_CAT si XDR_INTRINSIC_AG citesc ATB_SINONIME.
['country/'+ED+'.js','data_atb.js','raport_micro.js','xdr.js'].forEach(f=>{
  try{vm.runInContext(fs.readFileSync(SRC+f,'utf8'),ctx,{filename:f})}
  catch(e){console.log('LOAD ERROR in '+f+': '+e.message);process.exit(1)}
});
// Pentru sectiunea „Editia EU” (CLABSI, codurile ATC la import, prognoza deseurilor, termenele, focarele, obiectivele) se
// incarca si helpers.js, data_atb.js, importul de laborator si modulele respective, DUPA motor, cu un `document` gol: fisierele
// ating DOM-ul doar din functii, nu la incarcare. `withDate(iso, fn)` ruleaza fn cu ceasul contextului fixat la momentul dat
// (ora locala a procesului; pentru teste pe ora se ruleaza cu TZ=Europe/Bucharest).
ctx.window=ctx;ctx.document={getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},readyState:'complete'};
['profile.js','data_iaam_cats.js','helpers.js','lab_formats.js','antibiograma.js','deseuri.js','calendar.js','foc_derulat.js','focare.js','obiective.js','ai.js','benchmarks.js','pps.js','../lib/lucide-1.48.0-icons.js','icons.js','manual.js','manual_eu.js'].forEach(f=>{
  try{vm.runInContext(fs.readFileSync(SRC+f,'utf8'),ctx,{filename:f})}
  catch(e){console.log('LOAD ERROR in '+f+': '+e.message);process.exit(1)}
});
vm.runInContext('globalThis.AI_SENT_FIELDS=AI_SENT_FIELDS;globalThis.AI_FIELD_LABELS=AI_FIELD_LABELS',ctx);   // const-uri din ai.js
// `const` in vm nu devine proprietate a contextului — le exportam explicit.
vm.runInContext('globalThis.COUNTRY=COUNTRY;globalThis.XDR_CAT=XDR_CAT;globalThis.XDR_KEY_CAT=XDR_KEY_CAT;globalThis.XDR_LAST_RESORT=XDR_LAST_RESORT;globalThis.MIC_CAT=MIC_CAT',ctx);
console.log('Editia '+ED.toUpperCase()+' ('+ctx.COUNTRY.app.name+'): country/'+ED+'.js, raport_micro.js, xdr.js se incarca OK.\n');
vm.runInContext(`var _RealDate=Date;
function withDate(iso,fn){var fixed=new _RealDate(iso).getTime();
  Date=class extends _RealDate{constructor(...a){super(...(a.length?a:[fixed]))}static now(){return fixed}};
  try{return fn()}finally{Date=_RealDate}}`,ctx);
// O functie lipsa sau un camp lipsa ar opri rularea fara bilant: spunem unde s-a oprit si cat a trecut pana acolo.
process.on('uncaughtException',e=>{console.log('\nOPRIT: '+e.message+'\n'+pass+' OK, '+fail+' esuate pana aici (restul nu a rulat).');process.exit(2)});

// ───────────── corpul RO: dev-tools/ro_suite/ (CPIAAM 14.19, copiat VERBATIM), rulat de ro_suite/run.js ─────────────
// 0.37 (D1): corpul nu mai sta lipit aici. CPIAAM 14.14 i-a adaugat teste care incarca din nou fisiere si se termina cu un bloc
// async cu process.exit, deci nu mai poate rula in acelasi fisier cu sectiunea EU fara sa fie editat. Fisierul RO sta neatins in
// dev-tools/ro_suite/ (md5 verificat); adaptoarele si diferentele declarate sunt in ro_suite/run.js, fiecare cu motivul.
let pass=0,fail=0;
function t(name,got,want){
  const ok=String(got)===String(want);
  if(ok)pass++;else fail++;
  console.log((ok?'  OK  ':'FAIL  ')+name+'  ->  '+got+(ok?'':'   (asteptat: '+want+')'));
}
(function(){
  let res;
  // 0.44 (P4): instantaneul public nu contine dev-tools/ro_suite/ (copia RO verbatim are cai din Drive-ul autorului si nu se editeaza);
  // acolo corpul RO e SARIT, tiparit, nenumarat. In repo-ul privat ruleaza ca pana acum.
  if(!fs.existsSync(path.join(__dirname,'ro_suite','run.js'))){console.log('\n══ Corpul RO: SARIT (dev-tools/ro_suite/ nu e in instantaneul public; ruleaza in repo-ul privat) ══');return}
  try{res=JSON.parse(require('child_process').execFileSync(process.execPath,[path.join(__dirname,'ro_suite','run.js'),ED,'--json'],{encoding:'utf8',maxBuffer:64*1024*1024}))}
  catch(e){console.log('OPRIT: dev-tools/ro_suite/run.js nu a rulat: '+e.message);process.exit(2)}
  res.forEach(function(r){
    console.log('\n══ Corpul RO: '+r.f+(r.from?' ('+r.from+')':'')+' ══');
    if(r.err){console.log('FAIL  '+r.err);fail++;return}
    r.lines.forEach(function(l){console.log(l)});
    pass+=r.ok;fail+=r.fail.length;
    console.log('-> corpul RO: '+r.ok+' OK, '+r.diff.length+' diferente declarate (ro_suite/run.js, RO_DIFF), '+r.fail.length+' esuate'+(r.fail.length?':\n   '+r.fail.join('\n   '):''));
  });
})();
// Fixturile corpului RO pe care le citeste sectiunea EU (aceleasi valori ca in fisierul RO, copiate de acolo).
const R=n=>({antibiotic:n,sir:'R'}), S=n=>({antibiotic:n,sir:'S'});
const cat=n=>{const i=ctx.xdrFindCat('ENTEROBACTERALES',n);return i===null?'(nepotrivit)':ctx.XDR_CAT.ENTEROBACTERALES[i][0]};
let c;
const xdr=[R('Ceftazidima'),R('Cefuroxima'),R('Gentamicina'),R('Ciprofloxacina'),R('Biseptol'),
  R('Meropenem'),R('Ertapenem'),R('Ampicilina'),R('Augmentin'),R('Piperacilina tazobactam'),
  R('Aztreonam'),R('Cefoxitin'),R('Cloramfenicol'),R('Tetraciclina'),
  S('Colistin'),S('Tigeciclina')];
const ecl=[R('Ampicilina'),R('Augmentin'),R('Ampicilina sulbactam'),R('Cefazolina'),R('Cefoxitin'),R('Ciprofloxacina'),
  S('Ceftriaxona'),S('Gentamicina'),S('Meropenem'),S('Colistin'),S('Biseptol')];
// ───────────── sfarsitul corpului RO ─────────────

// ── Editia EU: ce e doar al acestui repo ──
console.log('\n── Editia EU: aliasurile tranzitorii din 0.14 = campurile RO (aceeasi valoare, calculata o data) ──');
// Fiecare pereche se verifica pe un izolat la care campul chiar are continut, nu doar pe null/[].
[['E. cloacae (rezistente asteptate)',ecl,'Enterobacter cloacae'],
 ['K. pneumoniae ticarcilina + ampicilina',[R('Ticarcilina'),R('Ampicilina')],'Klebsiella pneumoniae'],
 ['fara specie',xdr,null]].forEach(function(cz){
  c=ctx.xdrClassify('ENTEROBACTERALES',cz[1],true,cz[2]);
  t(cz[0]+': specieNaturala = intrinsec', c.specieNaturala, c.intrinsec);
  t(cz[0]+': naturale (nume) = excluseIntrinsec', JSON.stringify(c.naturale.map(function(x){return x.ab})), JSON.stringify(c.excluseIntrinsec));
});
// ticarcilina simpla e exclusa pe denumire INAINTE de potrivirea pe categorie; ticarcilina-clavulanat ramane
c=ctx.xdrClassify('ENTEROBACTERALES',[R('TIC'),R('Ticarcilina acid clavulanic'),R('Ampicilina')],true,'Klebsiella pneumoniae');
t('K. pneumoniae: codul TIC e exclus, nu nepotrivit', c.excluseIntrinsec.join(','),'TIC,Ampicilina');
t('  ticarcilina-clavulanat ramane in numaratoare', c.nrTestate,1);
t('  nimic nepotrivit', c.nepotrivite.length,0);
c=ctx.xdrClassify('ENTEROBACTERALES',[R('Ticarcilina'),R('Ampicilina')],true,'Escherichia coli');
t('E. coli: ticarcilina conteaza (nu e asteptata)', c.excluseIntrinsec.length,0);
// 0.19 (decizia 2): „posibil PDR” e marcaj (pdrUE2028), nu clasa; clasa ramane cea Magiorakos
c=ctx.xdrClassify('ENTEROBACTERALES',[R('Ceftazidima'),R('Gentamicina'),{antibiotic:'Ciprofloxacina',sir:'I'}],true);
t('marcaj posibil PDR: pdrPosibil = pdrUE2028', c.pdrPosibil, c.pdrUE2028);
t('  marcat', c.pdrUE2028, true);
// 1.0 G3-c (D-I3): cu EUCAST „I” nu se numara la MDR / XDR, deci 2 categorii nesensibile + 1 „sensibila” = non_MDR; marcajul ramane (R sau I).
// Cu CLSI („I” = intermediar) clasa e cea de pana la 1.0: nicio categorie sensibila -> posibil XDR (4B.14). Clasa nu devine niciodata PDR_posibil.
t('  clasa cu EUCAST (1.0 G3-c): non_MDR, cu marcajul „posibil PDR”; nu PDR_posibil', c.clasa, 'non_MDR');
ctx.CFG.ast_standard='CLSI';
t('  clasa cu CLSI: cea Magiorakos (nicio categorie sensibila -> posibil XDR, 4B.14), nu PDR_posibil', ctx.xdrClassify('ENTEROBACTERALES',[R('Ceftazidima'),R('Gentamicina'),{antibiotic:'Ciprofloxacina',sir:'I'}],true).clasa, 'posibil_XDR');
delete ctx.CFG.ast_standard;
// cele trei nume, in ambele limbi
t('clasa PDR (ro)', ctx.xdrClassLabel('PDR'), 'suspiciune PDR');
t('marcaj (ro)', ctx.xdrPdrNames(false).pos.et, 'posibil PDR');
t('bifa (ro)', ctx.xdrPdrNames(false).conf.et, 'PDR confirmat de laboratorul de referinta');
ctx.CFG.lang='en';
t('clasa PDR (en)', ctx.xdrClassLabel('PDR'), 'suspected PDR');
t('marcaj (en)', ctx.xdrPdrNames(true).pos.et, 'possible PDR');
t('bifa (en)', ctx.xdrPdrNames(true).conf.et, 'PDR confirmed by the reference laboratory');
ctx.CFG.lang='ro';

console.log('\n── Editia EU: rata pe CVC (CLABSI) numara BSI, BSI-CRI, CRI3-CVC, NEO-LCBI, NEO-CNSB (decizia 1, 06.10.2026) ──');
const dso=(code,dev)=>ctx.iaamDeviceSiteOk({iaam_category:code},dev);
['BSI','BSI-CRI','CRI3-CVC','NEO-LCBI','NEO-CNSB'].forEach(cd=>t('CVC: '+cd+' intra', dso(cd,'dd_cvc'), true));
['CRI1-CVC','CRI2-CVC','NEO-CSEP','CRI3-CVP','UTI-A','PN2'].forEach(cd=>t('CVC: '+cd+' nu intra', dso(cd,'dd_cvc'), false));
t('cod vechi C-CVC (LEGACY_CODE_MAP) intra', dso('C-CVC','dd_cvc'), true);
t('sonda: UTI-A intra, UTI-C nu', dso('UTI-A','dd_urinar')&&!dso('UTI-C','dd_urinar'), true);
t('ventilatie: NEO-PNEU intra, BSI nu', dso('NEO-PNEU','dd_ventil')&&!dso('BSI','dd_ventil'), true);

console.log('\n── Editia EU: codul ATC la importul registrului LIS (_labAtcBest; CPIAAM 14.1) ──');
t('Amoxicilina -> amoxicilina simpla', ctx._labAtcBest('Amoxicilina'), 'J01CA04');
t('Amoxicilina/clavulanat -> amoxicilina-clavulanat', ctx._labAtcBest('Amoxicilina/clavulanat'), 'J01CR02');
t('Amoxicilina + Acid clavulanic -> amoxicilina-clavulanat', ctx._labAtcBest('Amoxicilina + Acid clavulanic'), 'J01CR02');
// „Amoxiclav” / „Augmentin” (denumiri scurte, fara „acid clavulanic”) nu se rezolvau prin prefix (la fel in CPIAAM 14.12):
// de la 0.21 (R3) le rezolva ATB_SINONIME, testat mai jos, in sectiunea sinonimelor.
t('codul exact J01CR02 bate orice prefix', ctx._labAtcBest('J01CR02'), 'J01CR02');
t('codul exact J01CA04', ctx._labAtcBest('j01ca04'), 'J01CA04');
// 0.37 (F) - substanta cu cod si in A07 si in J01: la import castiga J01; control pe substantele doar in A07 si pe codul A07 scris exact
t('0.37 (F): Colistina / COLISTIN / Colistin -> J01XB01 (nu A07AA10, colistina orala)', ['Colistina','COLISTIN','Colistin'].map(function(n){return ctx._labAtcBest(n)}).join(','), 'J01XB01,J01XB01,J01XB01');
t('0.37 (F): control — fidaxomicina, rifaximina si nistatina raman A07; codul A07AA10 scris exact ramane A07AA10; vancomicina J01XA01',
  [ctx._labAtcBest('Fidaxomicina'),ctx._labAtcBest('Rifaximina'),ctx._labAtcBest('Nistatina'),ctx._labAtcBest('A07AA10'),ctx._labAtcBest('Vancomicina')].join(','), 'A07AA12,A07AA11,A07AA02,A07AA10,J01XA01');
t('DCI englezesc: Amoxicillin/clavulanic acid', ctx._labAtcBest('Amoxicillin/clavulanic acid'), 'J01CR02');
t('Ampicilina -> ampicilina, nu ampicilina-sulbactam', ctx._labAtcBest('Ampicilina'), 'J01CA01');
t('Ampicilina/sulbactam', ctx._labAtcBest('Ampicilina/sulbactam'), 'J01CR01');
t('denumire necunoscuta -> fara cod', ctx._labAtcBest('Xyzomicina'), '');

console.log('\n── Editia EU: o singura lista de sinonime (ATB_SINONIME), citita de motorul XDR si de import (R3) ──');
vm.runInContext('globalThis.ATB_SINONIME=ATB_SINONIME;globalThis.XDR_INTRINSIC_AG=XDR_INTRINSIC_AG;globalThis.XDR_SIN_ANCORA=XDR_SIN_ANCORA;globalThis.XDR_ABREV=XDR_ABREV',ctx);
t('import: Amoxiclav -> J01CR02 (inainte J01CA04, prin prefix)', ctx._labAtcBest('Amoxiclav'), 'J01CR02');
t('import: AUGMENTIN -> J01CR02 (inainte fara cod)', ctx._labAtcBest('AUGMENTIN'), 'J01CR02');
t('import: AMC -> J01CR02', ctx._labAtcBest('AMC'), 'J01CR02');
t('import: Amoxicilina ramane J01CA04', ctx._labAtcBest('Amoxicilina'), 'J01CA04');
t('import: Biseptol -> J01EE01', ctx._labAtcBest('Biseptol'), 'J01EE01');
t('import: Tazocin -> J01CR05', ctx._labAtcBest('Tazocin'), 'J01CR05');
t('import: TMP-SMX -> J01EE01 (normalizare fara semne)', ctx._labAtcSyn('TMP-SMX'), 'J01EE01');
t('sinonimul se potriveste doar exact: „Augmentinx” -> nimic', ctx._labAtcSyn('Augmentinx'), '');
t('sinonimul se potriveste doar exact: „Sama” -> nimic (fara prefix)', ctx._labAtcSyn('Sama'), '');
t('rezerva nu schimba un nume exact din lista: „Sulfametoxazol+Trimetoprim (Co-trimoxazol)”', ctx._labAtcBest('Sulfametoxazol+Trimetoprim (Co-trimoxazol)'), 'J01EE01');
// Motorul: fiecare sinonim intra in categoria agentului-ancora, in fiecare grup care are ancora — deci o singura sursa.
var _sinOk=true,_sinMiss=[];
Object.keys(ctx.XDR_SIN_ANCORA).forEach(function(atc){
  Object.keys(ctx.XDR_CAT).forEach(function(g){
    var ci=ctx.XDR_CAT[g].findIndex(function(c){return c[1].indexOf(ctx.XDR_SIN_ANCORA[atc])>=0});
    if(ci<0)return;
    ctx.ATB_SINONIME[atc].forEach(function(sn){if(ctx.xdrFindCat(g,sn)!==ci){_sinOk=false;_sinMiss.push(g+':'+sn)}});
  });
});
t('motor: fiecare sinonim cade in categoria ancorei lui, in toate grupurile'+(_sinMiss.length?' ('+_sinMiss.join(', ')+')':''), _sinOk, true);
t('motor: Acinetobacter + „AMC” -> nicio categorie (amoxicilina-clavulanat nu e agent Magiorakos acolo)', ctx.xdrFindCat('ACINETOBACTER','AMC'), null);
t('motor: Acinetobacter + „SAM” -> ampicilina-sulbactam', ctx.XDR_CAT.ACINETOBACTER[ctx.xdrFindCat('ACINETOBACTER','SAM')][0], 'Peniciline + IBL');
t('motor: rezistentele naturale AMC si SAM contin toate sinonimele', ctx.ATB_SINONIME.J01CR02.every(function(x){return ctx.XDR_INTRINSIC_AG.AMC.ag.indexOf(x)>=0})&&ctx.ATB_SINONIME.J01CR01.every(function(x){return ctx.XDR_INTRINSIC_AG.SAM.ag.indexOf(x)>=0}), true);
t('motor: E. cloacae + „Augmentin: R” -> rezistenta naturala, nu se numara', (function(){var c=ctx.xdrClassify('ENTEROBACTERALES',[{antibiotic:'Augmentin',sir:'R'},{antibiotic:'Gentamicina',sir:'S'}],true,'Enterobacter cloacae');return c&&c.excluseIntrinsec.join(',')}()), 'Augmentin');
// Nicio copie scrisa de mana: numele din lista nu mai apar ca siruri in modulele care o citesc (comentariile nu conteaza).
var _fara=function(f){var src=fs.readFileSync(SRC+f,'utf8').split('\n').map(function(l){return l.replace(/\/\/.*$/,'')}).join('\n');
  return [].concat.apply([],Object.keys(ctx.ATB_SINONIME).map(function(a){return ctx.ATB_SINONIME[a]})).filter(function(x){return x.length>4&&new RegExp("['\"]"+x+"['\"]",'i').test(src)})};
t('xdr.js nu mai are copii ale numelor lungi din lista', _fara('xdr.js').join(','), '');
t('antibiograma.js nu are copii ale numelor din lista', _fara('antibiograma.js').join(','), '');
t('XDR_ABREV nu mai poarta codurile din lista (amc, aug, sam, ams, tzp, sxt, tsu)', ctx.XDR_ABREV.some(function(p){return p[1].some(function(c){return ['amc','aug','sam','ams','tzp','sxt','tsu'].indexOf(c)>=0})}), false);

console.log('\n── Editia EU: raportul microbiologic citeste aceeasi lista (R3, 3b); pragul = cele 30 de denumiri din demo ──');
// Instantaneul categoriilor din 0.20 (micCategorie, micDtrCat) pentru toate denumirile de antibiotic din demo-ul RO si EN.
// Decizia userului (07.10.2026): o singura categorie schimbata aici = oprire si raport, nu ajustare.
const _mic020={"Amikacina":"aminogliz","Amoxicilina+Acid clavulanic":"amoxiclav","Ampicilina":"ampicilina","Ampicilina+Sulbactam":"ampicilina","Cefotaxima":"ceph23","Ceftazidima":"ceph23","Ceftriaxona":"ceph23","Cefuroxima":"ceph23","Ciprofloxacina":"fluoroq","Clindamicina":"clindamicina","Colistina (Polimixina E)":"colistin","Doxiciclina":"tetracicline","Eritromicina":"macrolide","Ertapenem":"carbapeneme","Fosfomicina":"fosfomicina","Gentamicina":"gentamicina","Imipenem+Cilastatina":"carbapeneme","Levofloxacina":"fluoroq","Linezolid":"linezolid","Meropenem":"carbapeneme","Minociclina":"tetracicline","Nitrofurantoina":"nitrofur","Oxacilina":"oxacilina","Piperacilina+Tazobactam":"piptazo","Rifampicina":"rifampicina","Sulfametoxazol+Trimetoprim (Co-trimoxazol)":"sxt","Teicoplanina":"glicopept","Tigeciclina":"tetracicline","Tobramicina":"aminogliz","Vancomicina":"glicopept"};
const _dtr020={"Amikacina":null,"Amoxicilina+Acid clavulanic":null,"Ampicilina":null,"Ampicilina+Sulbactam":null,"Cefotaxima":"b","Ceftazidima":"b","Ceftriaxona":"b","Cefuroxima":null,"Ciprofloxacina":"f","Clindamicina":null,"Colistina (Polimixina E)":null,"Doxiciclina":null,"Eritromicina":null,"Ertapenem":"c","Fosfomicina":null,"Gentamicina":null,"Imipenem+Cilastatina":"c","Levofloxacina":"f","Linezolid":null,"Meropenem":"c","Minociclina":null,"Nitrofurantoina":null,"Oxacilina":null,"Piperacilina+Tazobactam":"b","Rifampicina":null,"Sulfametoxazol+Trimetoprim (Co-trimoxazol)":null,"Teicoplanina":null,"Tigeciclina":null,"Tobramicina":null,"Vancomicina":null};
var _micDif=Object.keys(_mic020).filter(function(n){var c=ctx.micCategorie(n);return (c?c.k:null)!==_mic020[n]||ctx.micDtrCat(n)!==_dtr020[n]});
t('cele '+Object.keys(_mic020).length+' denumiri din demo raman in aceleasi categorii (si DTR)'+(_micDif.length?': '+_micDif.join(', '):''), _micDif.length, 0);
t('raport: „Augmentin 1 g” -> amoxiclav (nume lung, cautat in denumire)', ctx.micCategorie('Augmentin 1 g').k, 'amoxiclav');
t('raport: „TMP/SXT” -> sxt (cod scurt, cuvant intreg)', ctx.micCategorie('TMP/SXT').k, 'sxt');
t('raport: „Tazocin” -> piptazo (inainte: nicio categorie)', ctx.micCategorie('Tazocin').k, 'piptazo');
t('raport: „TZP” e prima linie la DTR (b)', ctx.micDtrCat('TZP'), 'b');
t('raport: „SAM” ramane fara categorie (nu exista categoria ampicilina-sulbactam)', ctx.micCategorie('SAM'), null);
var _faraMic=(function(){var src=fs.readFileSync(SRC+'raport_micro.js','utf8').split('\n').map(function(l){return l.replace(/\/\/.*$/,'')}).join('\n').replace(/k:'amoxiclav'/g,'');
  return [].concat.apply([],Object.keys(ctx.ATB_SINONIME).map(function(a){return ctx.ATB_SINONIME[a]})).filter(function(x){return x.length>4&&new RegExp('\\b'+x+'\\b','i').test(src)})})();
t('raport_micro.js nu mai are copii ale numelor lungi din lista (in afara cheii de categorie „amoxiclav”)', _faraMic.join(','), '');

console.log('\n── Editia EU: primul izolat pe pacient = initiale + data nasterii + sex, fara sectie (R3; CPIAAM 14.4) ──');
t('cheia: initiale (doar litere) + data nasterii + sex', ctx.labPatientKey({patient_initials:'a.b.',patient_dob:'1950-01-02',patient_sex:'f'}), 'p:AB|1950-01-02|F');
t('cheia, regula de rezerva: fara data si sex raman doar initialele', ctx.labPatientKey({patient_initials:'A.B.',section:'s1'}), 'p:AB||');
t('cheia: fara initiale -> numarul buletinului', ctx.labPatientKey({nr_buletin:'4780'}), 'b:4780');
t('regula de rezerva recunoscuta doar fara data SI fara sex', [ctx.labPatientKeyFallback({patient_initials:'AB'}),ctx.labPatientKeyFallback({patient_initials:'AB',patient_sex:'F'}),ctx.labPatientKeyFallback({nr_buletin:'1'})].join(','), 'true,false,false');
const _iz=(id,d,ini,sec,extra)=>Object.assign({id:id,date:d,patient_initials:ini,section:sec,organism:'Escherichia coli',organism_code:'ESCCOL',nr_buletin:'B'+id},extra||{});
var _fi=ctx.labFirstIsolates([_iz('2','2026-03-05','A.B.','s2'),_iz('1','2026-03-01','AB','s1')],function(r){return r.organism_code});
t('rezerva: aceleasi initiale, aceeasi specie, alta sectie -> un singur izolat, cel mai vechi', _fi.izolate.map(function(r){return r.id}).join(','), '1');
t('  ... si e numarat ca legat prin regula de rezerva', _fi.legateRezerva, 1);
_fi=ctx.labFirstIsolates([_iz('1','2026-03-01','AB','s1',{patient_dob:'1950-01-01',patient_sex:'F'}),_iz('2','2026-03-05','AB','s2',{patient_dob:'1961-07-07',patient_sex:'M'})],function(r){return r.organism_code});
t('cu data nasterii si sex diferite -> doi pacienti', _fi.izolate.length+'/'+_fi.legateRezerva, '2/0');
_fi=ctx.labFirstIsolates([_iz('1','2026-03-01','AB','s1',{patient_dob:'1950-01-01',patient_sex:'F'}),_iz('2','2026-03-05','AB','s2',{patient_dob:'1950-01-01',patient_sex:'F'})],function(r){return r.organism_code});
t('aceeasi data si sex, alta sectie -> un pacient, dar NU prin regula de rezerva', _fi.izolate.length+'/'+_fi.legateRezerva, '1/0');
_fi=ctx.labFirstIsolates([_iz('1','2026-03-01','','s1'),_iz('2','2026-03-05','','s1')],function(r){return r.organism_code});
t('fara initiale -> pe buletin: doua buletine = doua izolate', _fi.izolate.length, 2);
t('alta specie la acelasi pacient -> izolat separat', ctx.labFirstIsolates([_iz('1','2026-03-01','AB','s1'),_iz('2','2026-03-02','AB','s1',{organism:'Klebsiella pneumoniae',organism_code:'KLEPNE'})],function(r){return r.organism_code}).izolate.length, 2);
var _abgM=ctx.buildAntibiogramMatrixFromLab([_iz('1','2026-03-01','AB','s1',{year:2026,susceptibility:[{atb_code:'J01MA02',atb_name:'Ciprofloxacina',result:'R'}]}),_iz('2','2026-03-05','AB','s2',{year:2026,susceptibility:[{atb_code:'J01MA02',atb_name:'Ciprofloxacina',result:'S'}]})],{year:2026,firstIsolateOnly:true});
t('Antibiograma locala foloseste aceeasi cheie (un izolat din doua)', _abgM.germeni.map(function(g){return g.count}).join(',')+' / '+_abgM.totalIsolates, '1 / 1');
var _ea=ctx.micEarsNet([_iz('1','2026-03-01','AB','s1',{_import_batch:'L',sample_type:'hemocultura',susceptibility:[{atb_code:'J01DD04',atb_name:'Ceftriaxona',result:'R'}]}),_iz('2','2026-03-05','AB','s2',{_import_batch:'L',sample_type:'hemocultura',susceptibility:[{atb_code:'J01DD04',atb_name:'Ceftriaxona',result:'S'}]})],{L:true});
t('EARS-Net: acelasi prim izolat, iar legatura pe rezerva e numarata (toate / invazive)', _ea.nToate+'|'+_ea.rezerva+'|'+_ea.rezervaInv, '1|1|1');

console.log('\n── Editia EU: data nasterii si sexul la import, doar din coloane dedicate; CNP doar in editia RO (R3) ──');
// CNP-uri SINTETICE (cifra de control calculata), nu ale unor persoane.
const _cnp=v=>{var r=ctx.labDinCNP(v);return r===null?'null':(r.dob||'-')+'/'+(r.sex||'-')};
t('CNP 1…: 1900-1999, barbat', _cnp('1500101400121'), '1950-01-01/M');
t('CNP 2…: 1900-1999, femeie', _cnp('2851231400343'), '1985-12-31/F');
t('CNP 3…: 1800-1899, barbat', _cnp('3130215400239'), '1813-02-15/M');
t('CNP 5…: 2000-2099, barbat', _cnp('5030228410050'), '2003-02-28/M');
t('CNP 6…: 2000-2099, femeie', _cnp('6120310400674'), '2012-03-10/F');
t('CNP 7…: rezident strain, barbat, FARA data (secolul nu e codat)', _cnp('7701014000891'), '-/M');
t('CNP 8…: rezident strain, femeie, FARA data', _cnp('8800615400099'), '-/F');
t('CNP 8… cu luna 61 (imposibila) -> null', _cnp('8806154000900'), 'null');
t('CNP 9…: strain, nici data, nici sex', _cnp('9901014000116'), '-/-');
t('cifra de control gresita -> null', _cnp('1500101400122'), 'null');
t('prima cifra 0 -> null', _cnp('0500101400121'), 'null');
t('data imposibila (29.02.2003, cifra de control buna) -> null, nu doar sexul', _cnp('5030229410053'), 'null');
t('orice alt text -> null, fara eroare', [_cnp('Popescu Ion'),_cnp('150010140012'),_cnp(null),_cnp(undefined),_cnp({a:1}),_cnp(1500101400121)].join(','), 'null,null,null,null,null,1950-01-01/M');
t('decodarea doar cu profilul care o cere (methods.labIdDobSex); fara profil nu', JSON.stringify(ctx.labDobSexDinId('1500101400121')), ('null'));
const _CNP='2851231400343';
const _mat=(cap)=>[cap].concat([['B1','2026-03-01','x','Escherichia coli','Ciprofloxacina','R'],['B1','2026-03-01','x','Escherichia coli','Gentamicina','S'],['B2','2026-03-04','x','Klebsiella pneumoniae','Ciprofloxacina','R'],['B2','2026-03-04','x','Klebsiella pneumoniae','Gentamicina','R']]);
var _mCnp=_mat(['Buletin','Data recoltare','CNP','Germen','Antibiotic','Rezultat']);_mCnp.slice(1).forEach(function(r){r[2]=_CNP});
var _dCnp=ctx.labAutoDetect(_mCnp),_iCnp=ctx.labAutoIzolate(_mCnp,_dCnp);
t('coloana CNP: '+(('editia EU o ignora')), _iCnp.map(function(x){return (x.dob||'-')+'/'+(x.sex||'-')}).join(','), ('-/-,-/-'));
t('cifrele CNP-ului nu apar nicaieri in izolatele extrase', JSON.stringify(_iCnp).indexOf(_CNP)<0&&!/cnp/i.test(JSON.stringify(_iCnp)), true);
var _mDed=[['Buletin','Data nasterii','Data recoltare','Sex','Germen','Antibiotic','Rezultat'],['B1','12.05.1950','2026-03-01','F','Escherichia coli','Ciprofloxacina','R'],['B1','12.05.1950','2026-03-01','F','Escherichia coli','Gentamicina','S'],['B2','03.11.1961','2026-03-04','masculin','Klebsiella pneumoniae','Ciprofloxacina','R'],['B2','03.11.1961','2026-03-04','masculin','Klebsiella pneumoniae','Gentamicina','R']];
var _dDed=ctx.labAutoDetect(_mDed),_iDed=ctx.labAutoIzolate(_mDed,_dDed);
t('coloane dedicate (ambele editii): data nasterii si sexul', _iDed.map(function(x){return x.dob+'/'+x.sex}).join(','), '1950-05-12/F,1961-11-03/M');
t('data probei NU e luata din coloana de data nasterii asezata inaintea ei', _dDed.cols.date, 2);
t('data nasterii de necitit nu se salveaza ca text', ctx._labDob('nu stiu'), '');
var _esp=[['REGISTRU REZULTATE'],['Nr.','Nume pacient (cod cerere)','CNP','Data cererii','Medic trimitator'],['1','IONESCU STELA (3064)',_CNP,'03.08.2026','Dr X'],['','Urocultura: Escherichia coli prezent; Sensibil la: Gentamicina'],['2','POPA ION (3065)','150010140012','03.08.2026','Dr Y']];
var _e=ctx.labExtractESpital(_esp,1);
t('eSpital: '+(('coloana CNP ignorata')), _e.pacienti.map(function(p){return (p.dob||'-')+'/'+(p.sex||'-')}).join(','), ('-/-,-/-'));
t('eSpital: cifrele CNP-ului nu apar in pacientii extrasi', JSON.stringify(_e.pacienti).indexOf(_CNP)<0, true);
// Calea narativa automata (pe unde intra de fapt registrul eSpital): antetul cautat in primele 40 de randuri.
const _narMat=function(cap,val){return [['REGISTRU REZULTATE'],['Spitalul Test'],['Analize: culturi'],['Laborator'],['Pagina 1'],cap,['1','IONESCU STELA (3064)',val,'03.08.2026','Dr X'],['','Urocultura: Escherichia coli prezent; Sensibil la: Gentamicina, Ciprofloxacina'],['2','POPA ION (3065)','','04.08.2026','Dr Y'],['','Hemocultura: Staphylococcus aureus prezent; Sensibil la: Oxacilina']]};
var _nm=_narMat(['Nr.','Nume pacient (cod cerere)','CNP','Data cererii','Medic trimitator'],_CNP),_nd=ctx.labAutoDetect(_nm),_ni=ctx.labAutoIzolate(_nm,_nd);
t('narativ (antet pe randul 6): '+(('coloana CNP ignorata')), _nd.mod+' '+_ni.map(function(x){return (x.dob||'-')+'/'+(x.sex||'-')}).join(','), ('text -/-,-/-'));
t('narativ: cifrele CNP-ului nu apar in izolatele extrase', JSON.stringify(_ni).indexOf(_CNP)<0, true);
_nm=_narMat(['Nr.','Nume pacient (cod cerere)','Observatii','Data cererii','Medic trimitator'],_CNP);_ni=ctx.labAutoIzolate(_nm,ctx.labAutoDetect(_nm));
t('narativ: un CNP valid intr-o coloana fara antet CNP NU se decodeaza (fara cautare in orice celula)', _ni.map(function(x){return (x.dob||'-')+'/'+(x.sex||'-')}).join(','), '-/-,-/-');
_nm=_narMat(['Nr.','Nume pacient (cod cerere)','Data nasterii','Data cererii','Sex'],'12.05.1950');_nm[6][4]='F';_ni=ctx.labAutoIzolate(_nm,ctx.labAutoDetect(_nm));
t('narativ: coloane dedicate data nasterii + sex (ambele editii)', _ni.map(function(x){return (x.dob||'-')+'/'+(x.sex||'-')}).join(','), '1950-05-12/F,-/-');

console.log('\n── Editia EU: registrul LIS pastreaza data, sectia si proba din coloanele alese (R3; CPIAAM 14.6) ──');
const _reg=[['101','x','x','Urocultura','Escherichia coli-prezent','03.08.2026','ATI','Urocultura'],['101','','','Sensibil la:','Gentamicina, Ciprofloxacina','','',''],['101','','','Rezistent la:','Augmentin','','',''],
  ['102','x','x','Hemocultura','Staphylococcus aureus-prezent','04.08.2026','Chirurgie Noua','hemocultura'],['102','','','Sensibil la:','Oxacilina','','',''],
  ['103','x','x','Hemocultura','absent','05.08.2026','ATI','hemocultura'],
  ['104','x','x','Coprocultura','Escherichia coli-prezent','ieri','','']];
const _regC={cod:0,analiza:3,valoare:4,date:5,section:6,sample:7};
var _rp=ctx.parseLabRegistru(_reg,_regC);
t('parser: data, sectia si proba de pe primul rand al cererii', _rp.map(function(p){return p.cod+':'+p.data+'/'+p.sec+'/'+p.proba}).join(' '), '101:03.08.2026/ATI/Urocultura 102:04.08.2026/Chirurgie Noua/hemocultura 103:05.08.2026/ATI/hemocultura 104:ieri//');
t('parser: fara coloanele noi, campurile raman goale (ca inainte)', ctx.parseLabRegistru(_reg,{cod:0,analiza:3,valoare:4}).map(function(p){return p.data+p.sec+p.proba}).join(''), '');
ctx.CFG.sections=[{id:'s_ati',name:'ATI'}];
var _ri=ctx._labRegistruIsolates(_rp,{year:2026,sampleType:'necunoscut',batch:'L'});
t('izolate: doar cererile pozitive', _ri.map(function(i){return i.nr_buletin}).join(','), '101,102,104');
t('izolate: data citita (AAAA-LL-ZZ); „ieri” nu se salveaza ca data', _ri.map(function(i){return i.date||'-'}).join(','), '2026-08-03,2026-08-04,-');
t('izolate: sectia potrivita pe configurare -> id; nepotrivita -> textul din fisier, nu id orfan', _ri.map(function(i){return i.section||'-'}).join(','), 's_ati,Chirurgie Noua,-');
t('izolate: proba din fisier, altfel tipul ales in dialog', _ri.map(function(i){return i.sample_type}).join(','), 'urocultura,hemocultura,necunoscut');
t('izolate: anul din data, nu din bara de sus', ctx._labRegistruIsolates(ctx.parseLabRegistru([['201','x','x','Urocultura','Escherichia coli-prezent','30.12.2025','','']],_regC),{year:2026,sampleType:'x',batch:'L'})[0].year, 2025);
t('izolate: Augmentin primeste codul prin lista de sinonime', _ri[0].susceptibility.filter(function(x){return x.atb_name==='Augmentin'}).map(function(x){return x.atb_code+'/'+x.result}).join(''), 'J01CR02/R');
t('validare: coloana de data cu date -> se poate importa', JSON.stringify(ctx._labColDate(_reg,5)), '{"n":4,"ok":3}');
t('validare: coloana aleasa pentru Data fara nicio data -> oprire', ctx._labColDate(_reg,6).ok, 0);
t('validare: coloana goala -> fara date (oprire)', ctx._labColDate([['1',''],['2','']],1).ok, 0);
t('aceeasi regula de sectie la importul automat: _labSecId', [ctx._labSecId('ati'),ctx._labSecId('Chirurgie Noua'),ctx._labSecId('')].join('|'), 's_ati|Chirurgie Noua|');
ctx.CFG.sections=[];

console.log('\n── Editia EU: campurile deciziei 7 in fisa IAAM — data dispozitivului, lista de probe (R3; CPIAAM 14.12) ──');
t('data dispozitivului: campul din fisa, cand e completat', ctx.iaamDeviceDate({date_device:'2026-03-04',procedures_list:[{proc:'x',date:'2026-03-01'}]}), '2026-03-04');
t('data dispozitivului: altfel prima procedura datata (ca in CPIAAM 14.12)', ctx.iaamDeviceDate({procedures_list:[{proc:'b',date:'2026-03-09'},{proc:'a',date:''},{proc:'c',date:'2026-03-02'}]}), '2026-03-02');
t('data dispozitivului: inregistrare veche fara campuri -> gol, fara eroare', ctx.iaamDeviceDate({})+'|'+ctx.iaamDeviceDate(null), '|');
delete ctx.CFG.lab_sample_types;
t('lista de probe implicita a editiei', ctx.labSampleTypes()[0], ('Blood culture'));
ctx.CFG.lab_sample_types=['hemocultura',{name:'LCR'},''];
t('lista de probe din Configurare (text sau {name}), fara elemente goale', ctx.labSampleTypes().join(','), 'hemocultura,LCR');
delete ctx.CFG.lab_sample_types;

console.log('\n── Editia EU: prognoza recipientelor de deseuri numara doar lunile pana la yearLastMonth (R2 §1.9) ──');
// 06.10.2026: luna curenta = 10, deci 10 luni YTD si 2 ramase. Zece luni a cate 10 kg -> 100 kg YTD, 10 kg/luna, 20 kg prognoza.
// O luna viitoare (12) completata din greseala cu 500 kg nu intra nici in suma, nici in numarul de luni: cifrele nu se misca.
ctx.CFG.waste_codes=[{id:'w1',code:'18 01 03*',name:'Infectioase',active:true}];
ctx.CFG.waste_recipients=[{id:'r1',name:'Cutie',capacity_kg:10}];   // catalog nevid, dar fara mapare pe cod: randul arata kg YTD si prognoza
const _byM=function(extra){var o={};for(var m=1;m<=10;m++)o[m]={w1:10};if(extra)o[12]={w1:500};return o};
const _kg=function(html){return (html.match(/(?:text-align:right"|class="des-r")>([\d.,]+) kg<\/td>/g)||[]).map(function(x){return x.replace(/.*">|\s*kg.*/g,'')})};
const _fc=function(extra){return ctx.withDate('2026-10-06T12:00:00',function(){ctx.A.year=2026;return ctx._wRecipForecastHtml(_byM(extra),ctx.CFG.waste_codes)})};
t('fara luna viitoare: YTD 100 kg, prognoza 20 kg', _kg(_fc(false)).join('/'), '100/20');
t('cu luna 12 completata din greseala: aceleasi cifre', _kg(_fc(true)).join('/'), '100/20');
t('  numarul de luni YTD e yearLastMonth (10)', /10 luni/.test(_fc(true)), true);
t('  pentru un an viitor nu se calculeaza prognoza', ctx.withDate('2026-10-06T12:00:00',function(){ctx.A.year=2027;return /Niciun cod deseu cu cantitati YTD/.test(ctx._wRecipForecastHtml(_byM(true),ctx.CFG.waste_codes))}), true);
ctx.A.year=2026;delete ctx.CFG.waste_codes;delete ctx.CFG.waste_recipients;

console.log('\n── Editia EU: termenele — zile intregi intre miezuri de noapte locale (R2 §1.12) ──');
const dsAt=(clock,due)=>ctx.withDate(clock,()=>ctx.deadlineStatus({due_date:due,status:'planificat'}).text);
t('scadent azi, ora 00:30 -> nu e depasit', dsAt('2026-10-06T00:30:00','2026-10-06'), '0 zile');
t('scadent azi, ora 23:30 -> nu e depasit', dsAt('2026-10-06T23:30:00','2026-10-06'), '0 zile');
t('scadent maine, ora 23:30 -> 1 zile', dsAt('2026-10-06T23:30:00','2026-10-07'), '1 zile');
t('scadent ieri, ora 00:30 -> Depasit (1 zile)', dsAt('2026-10-06T00:30:00','2026-10-05'), 'Depasit (1 zile)');
// schimbarea orei: vineri 23.10.2026 -> luni 26.10.2026 traverseaza ultima duminica din octombrie (25.10) = 3 zile, nu 2 (Math.round)
t('peste trecerea la ora de iarna: 23.10 -> 26.10.2026 = 3 zile', ctx.withDate('2026-10-23T12:00:00',()=>ctx._dlDaysLeft('2026-10-26')), 3);
t('peste trecerea la ora de vara: 27.03 -> 30.03.2026 = 3 zile', ctx.withDate('2026-03-27T12:00:00',()=>ctx._dlDaysLeft('2026-03-30')), 3);
t('fara data -> null, nu „azi”', ctx._dlDaysLeft(''), null);
// acord: badge-ul (deadlineStatus) si cardurile de sus folosesc acelasi _dlDaysLeft, deci dau acelasi raspuns pentru acelasi termen
[['2026-10-05',true],['2026-10-06',false],['2026-10-07',false],['2026-10-26',false]].forEach(function(cz){
  ctx.withDate('2026-10-06T00:30:00',function(){var s=ctx.deadlineStatus({due_date:cz[0],status:'planificat'}),n=ctx._dlDaysLeft(cz[0]);
    t('acord '+cz[0]+': badge depasit = card depasit', /Depasit/.test(s.text), n<0);
    t('  zilele din badge = zilele cardului', (s.text.match(/\d+/)||[])[0], String(Math.abs(n)))})});

console.log('\n── Editia EU: detectia focarelor nu numara cazurile infirmate (R2 §1.14) ──');
// iaamRateCases exclude DOAR classification==='infirmat'; un caz fara incadrare (inca neverificat) ramane
const mk=(id,cls,day)=>({id:id,classification:cls,section:'s1',organism:'Klebsiella pneumoniae',date_confirmed:'2026-05-'+day});
const trei=[mk('a','confirmat','01'),mk('b','','05'),mk('c',undefined,'09')];
t('iaamRateCases pastreaza cazul cu incadrarea goala si pe cel fara camp', ctx.iaamRateCases(trei.concat([mk('d','infirmat','12')])).length, 3);
t('iaamRateCases exclude doar infirmatul', ctx.iaamRateCases([mk('d','infirmat','12')]).length, 0);
t('3 cazuri (unul neverificat) in 30 de zile -> un cluster', ctx.focDetectClusters(ctx.iaamRateCases(trei),new Set()).length, 1);
t('al treilea caz infirmat -> fara cluster (pragul de 3)', ctx.focDetectClusters(ctx.iaamRateCases([trei[0],trei[1],mk('c','infirmat','09')]),new Set()).length, 0);
t('  fara filtru, infirmatul ar fi facut cluster (defectul vechi)', ctx.focDetectClusters([trei[0],trei[1],mk('c','infirmat','09')],new Set()).length, 1);

console.log('\n── Editia EU: masurile din planul de focar sunt depasite abia a doua zi dupa termen (R3) ──');
const _late=(clock,a)=>ctx.withDate(clock,()=>ctx.focActionLate(a));
t('termen azi, la 00:30 -> nu e depasita', _late('2026-10-07T00:30:00',{deadline:'2026-10-07',status:'neinceput'}), false);
t('termen azi, la 23:30 -> nu e depasita', _late('2026-10-07T23:30:00',{deadline:'2026-10-07',status:'in_lucru'}), false);
t('termen ieri, la 00:30 -> depasita', _late('2026-10-07T00:30:00',{deadline:'2026-10-06',status:'neinceput'}), true);
t('termen ieri, finalizata -> niciodata depasita', _late('2026-10-07T12:00:00',{deadline:'2026-10-06',status:'finalizat'}), false);
t('fara termen -> nu e depasita', _late('2026-10-07T12:00:00',{deadline:'',status:'neinceput'}), false);
t('data care nu se poate citi -> nu e depasita', _late('2026-10-07T12:00:00',{deadline:'curand',status:'neinceput'}), false);
t('acord cu Calendarul: depasita <=> _dlDaysLeft < 0', ['2026-10-05','2026-10-06','2026-10-07','2026-10-08'].every(function(d){return ctx.withDate('2026-10-07T01:00:00',function(){return ctx.focActionLate({deadline:d,status:'neinceput'})===(ctx._dlDaysLeft(d)<0)})}), true);

console.log('\n── Editia EU: nota „Protectia datelor” la AI e scrisa din ce trimite anonymizeForAI (R2 §1.16) ──');
ctx.CFG.hospital_name='Spital Test';ctx.CFG.sections=[{id:'s1',name:'ATI',beds:10}];ctx.CFG.waste_codes=[{id:'w1',code:'18 01 03*'}];ctx.getTotalWeightedBeds=function(){return 10};
const safe=ctx.anonymizeForAI({ia:[{month:1,section:'s1',iaam_category:'UTI-A',organism:'E. coli',mdr:true,origin:'x',age:70,sex:'F',active_type:'a',detection:'d',outbreak:false,patient_initials:'Q.Z.',patient_dob:'1950-01-01',doctor:'Dr Zeta',nr_buletin:'B-77',notes:'text liber'}],
  au:[{month:1,quarter:1,probe_type:'p1',section:'s1',result:'neg',organism:''}],de:[{month:1,om_zile:100,w1:5}],bi:[{month:1,type:'intrare',product_name:'P',quantity:1,value_lei:2}],omZile:1000});
t('caz IAAM: campurile trimise = AI_SENT_FIELDS.iaam', Object.keys(safe.iaam[0]).join(','), ctx.AI_SENT_FIELDS.iaam.join(','));
t('autocontrol: campurile trimise = AI_SENT_FIELDS.autocontrol', Object.keys(safe.autocontrol[0]).join(','), ctx.AI_SENT_FIELDS.autocontrol.join(','));
t('biocide: campurile trimise = AI_SENT_FIELDS.biocide', Object.keys(safe.biocide[0]).join(','), ctx.AI_SENT_FIELDS.biocide.join(','));
t('deseuri: luna, om-zilele si cate un camp pe cod', Object.keys(safe.deseuri[0]).join(','), 'month,om_zile,18 01 03*');
t('nivelul general = AI_SENT_FIELDS.general', Object.keys(safe).filter(function(k){return ['iaam','autocontrol','deseuri','biocide'].indexOf(k)<0}).sort().join(','), ctx.AI_SENT_FIELDS.general.slice().sort().join(','));
t('initialele, data nasterii, medicul, buletinul, textul liber NU pleaca', /Q\.Z\.|1950-01-01|Dr Zeta|B-77|text liber/.test(JSON.stringify(safe)), false);
t('numele spitalului NU pleaca (0.25, punctul 1); sectia pleaca sub cod (punctul 2)', !('hospital' in safe)&&!/Spital Test|ATI/.test(JSON.stringify(safe))&&safe.sections[0].code==='ICU-1'&&safe.iaam[0].section==='ICU-1', true);
const toateF=[].concat.apply([],Object.keys(ctx.AI_SENT_FIELDS).map(function(k){return ctx.AI_SENT_FIELDS[k]}));
t('fiecare camp trimis are eticheta in romana si in engleza', toateF.every(function(f){return ctx.AI_FIELD_LABELS.ro[f]&&ctx.AI_FIELD_LABELS.en[f]}), true);
t('nota RO contine etichetele tuturor campurilor', toateF.every(function(f){return ctx.aiDataNote(false).indexOf(ctx.AI_FIELD_LABELS.ro[f])>=0}), true);
t('nota EN contine etichetele tuturor campurilor', toateF.every(function(f){return ctx.aiDataNote(true).indexOf(ctx.AI_FIELD_LABELS.en[f])>=0}), true);
t('nota spune ca numele spitalului NU pleaca (cu cuvantul din prompt) si ca cheia API ajunge in backup', /NU pleaca: numele spitalului \(in text apare „spitalul”\)/.test(ctx.aiDataNote(false))&&/NOT sent: the hospital name \(the text says “the hospital”\)/.test(ctx.aiDataNote(true))&&/backup/.test(ctx.aiDataNote(false)), true);
delete ctx.CFG.hospital_name;ctx.CFG.sections=[];delete ctx.CFG.waste_codes;

console.log('\n── Editia EU: anul cazului in numele fisierelor Figura 2 / Ancheta / fisa ECDC (R4, decizia userului) ──');
// iaamCaseYear(r) = r.year (anul inregistrarii), apoi anul confirmarii, apoi al internarii, apoi bara de sus
ctx.A.year=2025;   // bara de sus pe 2025
const _cz={year:2026,date_admission:'2025-12-20',date_confirmed:'2026-01-05'};
t('internat dec. 2025, confirmat ian. 2026, inregistrat pe 2026, bara pe 2025 -> 2026', ctx.iaamCaseYear(_cz), 2026);
t('fara anul inregistrarii -> anul confirmarii (2026)', ctx.iaamCaseYear({date_admission:'2025-12-20',date_confirmed:'2026-01-05'}), 2026);
t('fara an si fara confirmare -> anul internarii (2024)', ctx.iaamCaseYear({date_admission:'2024-12-20'}), 2024);
t('fara nicio data -> bara de sus', ctx.iaamCaseYear({}), 2025);
t('anul inregistrarii salvat ca text („2026”) -> 2026', ctx.iaamCaseYear({year:'2026',date_confirmed:'2027-01-02'}), 2026);
ctx.A.year=2026;
const _rapSrc=fs.readFileSync(SRC+'rapoarte.js','utf8');
const _fnLinii=_rapSrc.split('\n').filter(function(l){return /'Ancheta_Epid_'|'Fisa_IAAM_'|'Fisa_Caz_IAAM_'/.test(l)&&/\.docx'/.test(l)});
t('cele trei nume de fisier (Ancheta, Figura 2, fisa ECDC) folosesc iaamCaseYear(r)', _fnLinii.length===3&&_fnLinii.every(function(l){return l.indexOf("iaamCaseYear(r)+'.docx'")>=0}), true);
t('niciunul nu mai ia anul din bara de sus sau din data internarii', _fnLinii.some(function(l){return /A\.year\+'\.docx'|yearOfDate\(r\.date_admission\)/.test(l)}), false);

console.log('\n── Editia EU: mesajul „Protectia datelor” la importul de laborator, dupa cheia de tara (R4) ──');
const _pn=[ctx.labDataProtectionNote(false),ctx.labDataProtectionNote(true)];
{
  // 0.40 M2b: in romana numele numarului vine din profil (fara profil: „numarul national de identificare”, fara „CNP”)
  t('editia EU: coloana numarului national nu se citeste (romana), fara „CNP”', [_pn[0].indexOf('numarul national de identificare <strong>NU</strong> se importa si nu se stocheaza; coloana lui nu se citeste')>=0,/CNP/.test(_pn[0])].join(' '), 'true false');
  t('editia EU: the national ID column is not read (engleza)', _pn[1].indexOf('column is not read')>=0, true);
  t('editia EU: nu promite data nasterii din numarul national', /data nasterii si sexul|date of birth and sex/.test(_pn.join(' ')), false);
}
const _abSrc=fs.readFileSync(SRC+'antibiograma.js','utf8');
t('previzualizarea automata si registrul eSpital iau mesajul din aceeasi functie', (_abSrc.match(/h\+=labDataProtectionNote\(isEN\)/g)||[]).length, 2);
t('fraza veche din previzualizarea automata nu mai exista', /numele complet si CNP-ul nu se importa/.test(_abSrc), false);

console.log('\n── Editia EU: initialele pe calea tabelara automata, din coloana „Nume pacient” / „Patient name” (R4) ──');
const _tabNume=function(antet,nume1,nume2){return [['Buletin',antet,'Data nasterii','Sex','Data recoltare','Germen','Antibiotic','Rezultat'],
  ['T401',nume1,'12.05.1950','M','2026-03-01','Escherichia coli','Ciprofloxacina','R'],['T401',nume1,'12.05.1950','M','2026-03-01','Escherichia coli','Gentamicina','S'],
  ['T402',nume1,'12.05.1950','M','2026-04-02','Escherichia coli','Ciprofloxacina','R'],['T402',nume1,'12.05.1950','M','2026-04-02','Escherichia coli','Gentamicina','S'],
  ['T403',nume2,'01.02.1960','F','2026-03-04','Klebsiella pneumoniae','Gentamicina','R'],['T403',nume2,'01.02.1960','F','2026-03-04','Klebsiella pneumoniae','Meropenem','S']]};
const _mN=_tabNume('Nume pacient','ZAMFIRESCU OCTAVIAN','Vladutescu Ileana Maria');
const _dN=ctx.labAutoDetect(_mN);
t('fisierul de test e recunoscut ca tabel', _dN&&_dN.mod, 'tabelar');
const _iN=ctx.labAutoIzolate(_mN,_dN);
t('initialele din „Nume pacient”', _iN.map(function(x){return x.initiale}).join(','), 'Z.O.,Z.O.,V.I.M.');
t('numele complet nu apare nicaieri in izolatele citite', /ZAMFIRESCU|OCTAVIAN|Vladutescu|Ileana/i.test(JSON.stringify(_iN)), false);
const _recN=_iN.map(function(x){return {nr_buletin:x.cod,organism:x.organism,date:x.data,patient_initials:x.initiale,patient_dob:x.dob,patient_sex:x.sex}});
t('cheia primului izolat = initiale + data nasterii + sex, ca pe celelalte cai', ctx.labPatientKey(_recN[0]), 'p:ZO|1950-05-12|M');
t('acelasi pacient, aceeasi specie, alt buletin -> un singur prim izolat', ctx.labFirstIsolates(_recN,function(r){return r.organism}).izolate.map(function(r){return r.nr_buletin}).join(','), 'T401,T403');
t('antetul englezesc „Patient name” e recunoscut', ctx.labAutoIzolate(_tabNume('Patient name','SMITH JOHN','DOE JANE'),ctx.labAutoDetect(_tabNume('Patient name','SMITH JOHN','DOE JANE'))).map(function(x){return x.initiale}).join(','), 'S.J.,S.J.,D.J.');
const _mM=_tabNume('Nume medic','DR CIOBANESCU TRAIAN','DR CIOBANESCU TRAIAN');
t('„Nume medic” nu e luat drept numele pacientului', ctx.labAutoIzolate(_mM,ctx.labAutoDetect(_mM)).map(function(x){return x.initiale}).join(','), ',,');
const _mF=_tabNume('Observatii','',''),_iF=ctx.labAutoIzolate(_mF,ctx.labAutoDetect(_mF));
t('fara coloana de nume -> initiale goale, cheia ramane buletinul', ctx.labPatientKey({nr_buletin:_iF[0].cod,patient_initials:_iF[0].initiale}), 'b:T401');

console.log('\n── Editia EU: glosarul de abrevieri (R4, §1.19; lista din CPIAAM 14.12, fullEn din surse) ──');
const AB=ctx.ABBREVIATIONS,_ab=function(k){return AB.find(function(a){return a.abbr===k})||{}};
t('fiecare intrare are o categorie din _GLOSAR_CAT (aceeasi harta in Ajutor si in Word)', AB.filter(function(a){return !ctx._GLOSAR_CAT[a.cat]}).map(function(a){return a.abbr}).join(','), '');
t('nicio abreviere dubla', new Set(AB.map(function(a){return a.abbr})).size===AB.length, true);
// 0.22 (R4, commit separat): sursele DTR (Kadri 2018) si ale markerilor „-NS” (protocolul ECDC PPS v6.1) au sosit in Resurse;
// cele patru exceptii „pending source” din commit-ul glosarului s-au inchis. Orice abreviere fara fullEn pica testul.
t('fiecare abreviere ramasa are full si fullEn, fara exceptii', AB.filter(function(a){return !a.full||!a.fullEn}).map(function(a){return a.abbr}).join(','), '');
t('nicio intrare nu mai poarta marcajul pendingSource', AB.filter(function(a){return 'pendingSource' in a}).map(function(a){return a.abbr}).join(','), '');
t('DTR (engleza): definitia din Kadri 2018, Tabelul 1 + nota d, cu sursa', ['intermediate or resistant to all reported agents in the carbapenem, β-lactam and fluoroquinolone categories','≥1 carbapenem, ≥1 extended-spectrum cephalosporin and ≥1 fluoroquinolone','Kadri et al., Clin Infect Dis 2018;67:1803-1814'].every(function(x){return _ab('DTR').fullEn.indexOf(x)>=0}), true);
t('C3G-NS (engleza): Enterobacterales, cele trei cefalosporine ale markerului C3G, sursele', ['Enterobacterales','cefotaxime, ceftriaxone or ceftazidime','ECDC PPS protocol v6.1','Magiorakos'].every(function(x){return _ab('C3G-NS').fullEn.indexOf(x)>=0}), true);
t('CAR-NS (engleza): cele trei grupe de germeni si carbapenemele markerului CAR, sursele', ['Enterobacterales, Pseudomonas aeruginosa or Acinetobacter spp.','imipenem, meropenem or doripenem','ECDC PPS protocol v6.1','Magiorakos'].every(function(x){return _ab('CAR-NS').fullEn.indexOf(x)>=0}), true);
t('VAN-NS (engleza): enterococi si vancomicina; markerul ECDC e grupa GLY, sursele', ['Enterococcus spp.','vancomycin','GLY: vancomycin or teicoplanin','ECDC PPS protocol v6.1','Magiorakos'].every(function(x){return _ab('VAN-NS').fullEn.indexOf(x)>=0}), true);
t('markerii „-NS”: nesensibil = R sau I, in toate trei', ['C3G-NS','CAR-NS','VAN-NS'].every(function(k){return _ab(k).fullEn.indexOf('R or I')>=0&&_ab(k).fullEn.indexOf('non-susceptible = R or I')>=0}), true);
// Citatele stau langa definitii, in comentariul glosarului din benchmarks.js (randurile de comentariu unite).
const _glCom=fs.readFileSync(SRC+'benchmarks.js','utf8').split('\n').filter(function(l){return /^\s*\/\//.test(l)}).map(function(l){return l.replace(/^\s*\/\/\s*/,'')}).join(' ').replace(/\s+/g,' ');
t('citatele verbatim din Kadri 2018, protocolul ECDC PPS v6.1 si Magiorakos 2012 stau in comentariul glosarului', [
  'Intermediate or resistant to all reported agents in carbapenem, β-lactam, and fluoroquinolone categories (including additional agents when results available)',
  'DTR assessment requires in vitro testing against ≥1 carbapenem, ≥1 extended-spectrum cephalosporin, and ≥1 fluoroquinolone.',
  'report the least susceptible result for the group (e.g. meropenem R and imipenem I, then CAR R)',
  'Third-generation cephalosporins (C3G): cefotaxime (CTX), ceftriaxone (CRO), ceftazidime (CAZ)',
  'Carbapenems (CAR): imipenem (IPM), meropenem (MEM), doripenem (DOR)',
  'VRE: Resistant to glycopeptides (GLY): vancomycin (VAN) or teicoplanin (TEC)',
  'non-susceptibility refers to either a resistant, intermediate or non-susceptible result obtained from in vitro antimicrobial susceptibility testing.'
].filter(function(x){return _glCom.indexOf(x)<0}).join(' | '), '');
// 1.0 G0-f (F3): lista editiei e din nou cea de dinainte de G0-c (lista englezeasca se aplica dupa limba, in _bmApply; test_pure „G0-c”)
t('IAP si PAV / VAP sunt intrari separate; „IAP / VAP” nu mai exista', !!_ab('IAP').abbr&&!!_ab('PAV / VAP').abbr&&!_ab('IAP / VAP').abbr, true);
// 0.39 T3: editia EU scoate APCI din glosar la incarcare (glossaryRemove), deci definitia se verifica pe randul din benchmarks.js
// (aceeasi pentru ambele editii; profilul RO o readuce din RO.json, generat din editia RO)
var _apL=(fs.readFileSync(SRC+'benchmarks.js','utf8').match(/\{abbr:'APCI',[^\n]*/)||[''])[0];
t('APCI = asociatia romaneasca (apci.ro), nu o agentie din UK', /apci\.ro/.test(_apL)&&!/UK|Authoris|Autorizare/.test(_apL), true);
t('MDR (engleza): definitia si MRSA din Magiorakos 2012, cu sursa', _ab('MDR').fullEn.indexOf('acquired non-susceptibility to at least one agent in three or more antimicrobial categories')>=0&&_ab('MDR').fullEn.indexOf('an MRSA is always considered MDR')>=0&&/Magiorakos/.test(_ab('MDR').fullEn), true);
t('MDR (romana): categorii antimicrobiene, nu „clase antibiotice”', /categorii/.test(_ab('MDR').full)&&!/clase/.test(_ab('MDR').full), true);
t('XDR (engleza): definitia din Magiorakos 2012', _ab('XDR').fullEn.indexOf('non-susceptibility to at least one agent in all but two or fewer antimicrobial categories')>=0, true);
t('PDR (engleza): definitia din Magiorakos 2012', _ab('PDR').fullEn.indexOf('non-susceptibility to all agents in all antimicrobial categories')>=0, true);
t('PDR (romana): prima fraza e cea din CPIAAM 14.12', _ab('PDR').full.indexOf('Pandrug-Resistant (panrezistent): nesensibil la toti agentii din toate categoriile (Magiorakos 2012).')===0, true);
t('PDR: cele trei nume din xdrPdrNames, in ambele limbi', ['susp','pos','conf'].every(function(k){return _ab('PDR').full.indexOf(ctx.xdrPdrNames(false)[k].et)>=0&&_ab('PDR').fullEn.indexOf(ctx.xdrPdrNames(true)[k].et)>=0}), true);
t('PDR: fiecare treapta cu criteriul ei din xdrPdrNames', ['susp','pos','conf'].every(function(k){return _ab('PDR').full.indexOf(ctx.xdrPdrNames(false)[k].crit)>=0&&_ab('PDR').fullEn.indexOf(ctx.xdrPdrNames(true)[k].crit)>=0}), true);
const _rem=ctx.COUNTRY.methods.glossaryRemove||[];
t('nicio abreviere scoasa de profilul de tara nu mai apare in glosar', AB.filter(function(a){return _rem.indexOf(a.abbr)>=0}).map(function(a){return a.abbr}).join(','), '');
{
  t('editia EU: INSP, ANMCS, DSP, MS scoase din glosar (nu apar in textele ei englezesti)', ['INSP','ANMCS','DSP','MS'].every(function(k){return _rem.indexOf(k)>=0&&!_ab(k).abbr}), true);
  // 1.0 G0-f (F3): IAAM si WHO depind de limba (GLOSSARY_EN): glosarul englezesc se citeste dupa _bmApply cu CFG.lang='en', ca in aplicatie
  var _abEn=(function(){var l=ctx.CFG.lang;ctx.CFG.lang='en';ctx._bmApply([],[],[]);var r=ctx.ABBREVIATIONS.slice();ctx.CFG.lang='ro';ctx._bmApply([],[],[]);var rr=ctx.ABBREVIATIONS.slice();ctx.CFG.lang=l;ctx._bmApply([],[],[]);return {en:r,ro:rr}})();
  var _abL=function(L,k){return _abEn[L].find(function(a){return a.abbr===k})||{}};
  t('editia EU (0.35, A4): CPIAAM scoasa din glosar; IAAM scoasa in engleza, pastrata in romana (G0-f, F3: interfata romaneasca o foloseste); HAI ramane',
    [!_ab('CPIAAM').abbr,!_abL('en','IAAM').abbr,!!_abL('ro','IAAM').abbr,!!_ab('HAI').abbr].join(), 'true,true,true,true');
  t('editia EU: EARS-Net, EU / EEA adaugate, toate cu fullEn; WHO in engleza (in romana „WHO / OMS”)', ['EARS-Net','EU / EEA'].every(function(k){return !!_ab(k).fullEn})&&!!_abL('en','WHO').fullEn&&!!_abL('ro','WHO / OMS').abbr&&!_abL('ro','WHO').abbr, true);
}
const _srcFn=function(f,fn){var x=fs.readFileSync(SRC+f,'utf8'),i=x.indexOf('function '+fn+'(');return i<0?'':x.slice(i,x.indexOf('\n}\n',i))};
t('Ajutor (_glosarHTML) citeste ABBREVIATIONS si _GLOSAR_CAT', /ABBREVIATIONS/.test(_srcFn('ajutor.js','_glosarHTML'))&&/_GLOSAR_CAT/.test(_srcFn('ajutor.js','_glosarHTML')), true);
t('Word (wAbbreviationsGlossary) citeste ABBREVIATIONS si _GLOSAR_CAT', /ABBREVIATIONS/.test(_srcFn('rapoarte.js','wAbbreviationsGlossary'))&&/_GLOSAR_CAT/.test(_srcFn('rapoarte.js','wAbbreviationsGlossary')), true);
const _mcSrc=fs.readFileSync(SRC+'raport_micro.js','utf8');
t('raportul microbiologic pune glosarul „Germeni” in ambele limbi', /wAbbreviationsGlossary\(\['Germeni'\]\)/.test(_mcSrc)&&!/!isEN&&typeof wAbbreviationsGlossary/.test(_mcSrc), true);

console.log('\n── Editia EU: autoritatea de raportare din profilul de tara in textele XDR din R1 (R4, punctul 6) ──');
const _lang0=ctx.CFG.lang;ctx.CFG.lang='ro';
const _suspRo=ctx.xdrPdrNames(false).susp.crit,_pdrRo=_ab('PDR').full,_xdrSrc=fs.readFileSync(SRC+'xdr.js','utf8');
{
  t('editia EU, in romana: criteriul „suspiciune PDR” nu contine „DSP”', /DSP/.test(_suspRo), false);
  t('editia EU, in romana: intrarea PDR din glosar nu contine „DSP”', /DSP/.test(_pdrRo), false);
}
// povestea pe XDR (23.12.2026): cardul a devenit titlul povestii, cu aceeasi regula (asteptare schimbata, declarat)
t('povestea XDR ia autoritatea din profilul de tara (phDir / cpv), nu literalul „DSP”', [/raportat la DSP/i.test(_xdrSrc),/auth=E\?esc\(cpv\('authorities\.publicHealthDir'\)\):esc\(phDir\('n'\)\)/.test(_xdrSrc)].join(), 'false,true');
ctx.CFG.lang=_lang0;

console.log('\n── Editia EU: grafiile romanesti scurte fara „-a” in motorul XDR (R4, punctul 7) — ce nu e in corpul RO ──');
// Din 14.13, corpul RO are testul generic „-a”, cazul Pseudomonas „Cefepim: R” -> XDR, „Oxacilin: R” -> MDR si „Cefixim”.
// Aici raman doar verificarile pe care corpul RO nu le face.
const _psePanel=function(ceph){return [['Gentamicina','R'],['Amikacina','R'],['Imipenem','R'],['Meropenem','R'],['Ceftazidim','S'],[ceph,'R'],['Ciprofloxacina','R'],['Piperacilina/Tazobactam','R'],['Aztreonam','S'],['Fosfomicina','S'],['Colistina','R']].map(function(x){return {antibiotic:x[0],sir:x[1]}})};
const _pse=ctx.xdrClassify('PSEUDOMONAS',_psePanel('Cefepim'),true,'Pseudomonas aeruginosa');
t('Pseudomonas „Cefepim: R”: nu mai e la nepotrivite, iar categoriile sensibile sunt 2', (_pse.nepotrivite||[]).join(',')+'|'+_pse.catSensibile, '|2');
t('  aceeasi clasa ca cu „Cefepima: R”', _pse.clasa===ctx.xdrClassify('PSEUDOMONAS',_psePanel('Cefepima'),true,'Pseudomonas aeruginosa').clasa, true);
const _sau=ctx.xdrClassify('SAUREUS',[['Oxacilin','R'],['Gentamicina','S'],['Ciprofloxacina','S'],['Eritromicina','S'],['Clindamicina','S'],['Vancomicina','S']].map(function(x){return {antibiotic:x[0],sir:x[1]}}),true,'Staphylococcus aureus');
t('S. aureus „Oxacilin: R” -> esteMRSA (regula MRSA = MDR se aplica)', _sau.esteMRSA, true);

console.log('\n── Editia EU: codurile de cefalosporine doar la cefalosporine (R4, punctul 8) — ce nu e in corpul RO ──');
// Din 14.13, corpul RO are testul „niciun nume si niciun cod in doua categorii”, CAZ/FEP la Pseudomonas, CAZ la Acinetobacter
// si cazul GEN R, IMP R, CAZ R (cod) -> MDR. Aici raman FEP la Acinetobacter si egalitatea nume = coduri.
const _catDe=function(g,n){var m=ctx._xdrMatch(g,n);return m?ctx.XDR_CAT[g][m.i][0]:null};
t('Acinetobacter: FEP -> cefalosporine cu spectru extins (nu carbapeneme)', _catDe('ACINETOBACTER','FEP'), 'Cefalosporine cu spectru extins');
const _psc=function(caz,fep){return [['Gentamicina','R'],['Amikacina','S'],['Imipenem','R'],['Meropenem','S'],[caz,'R'],[fep,'S'],['Ciprofloxacina','S'],['Piperacilina/Tazobactam','S'],['Aztreonam','S'],['Colistina','S']].map(function(x){return {antibiotic:x[0],sir:x[1]}})};
const _pNume=ctx.xdrClassify('PSEUDOMONAS',_psc('Ceftazidima','Cefepima'),true,'Pseudomonas aeruginosa'),_pCod=ctx.xdrClassify('PSEUDOMONAS',_psc('CAZ','FEP'),true,'Pseudomonas aeruginosa');
t('Pseudomonas GEN R, IMP R, CAZ R, restul S: aceeasi clasa cu numele si cu codurile', _pNume.clasa+' / '+_pCod.clasa, 'MDR / MDR');

console.log('\n── Editia EU: markerii ECDC din tabelul II.6 PPS — randurile protocolului, codurile din sase litere (R5 0a, 0.31 punctul 1; 0.42 H2: fara codurile scurte) ──');
// Aici harta HelicsWin nu e inca incarcata in context: ppsMoGroup cade pe prefixele din sase litere (rezerva). Grupa din ASTGroupCode
// (harta incarcata) e verificata in sectiunea 0.42 H2, pe aceleasi coduri si pe toate cele 152 ale listei.
// Protocolul ECDC PPS v6.1: coduri de microorganism din sase litere („STAAUR=Staphylococcus aureus”); markerii OXA si GLY la S. aureus,
// GLY la enterococi, C3G si CAR la Enterobacterales (selectia: E. coli, Klebsiella, Enterobacter, Proteus, Citrobacter, Serratia,
// Morganella), CAR la P. aeruginosa si Acinetobacter. MRSA / VRSA / VRE = R; „-NS” = R sau I. Rezultatul grupei = cel mai putin sensibil.
const _grp=function(l){return l.map(function(c){return c+'='+ctx.ppsMoGroup(c)}).join(' ')};
t('grupele: S. aureus (cod din sase litere, fara majuscule si cu spatii)', _grp(['STAAUR','staaur ']), 'STAAUR=sau staaur =sau');
t('grupele: enterococii (ENC*)', _grp(['ENCFAE','ENCFAI','ENCNSP']), 'ENCFAE=enc ENCFAI=enc ENCNSP=enc');
t('grupele: Enterobacterales din selectia protocolului, sase litere', _grp(['ESCCOL','KLEPNE','KLEAER','ENBCLO','PRTMIR','PRTVUL','CITFRE','SERMAR','MOGSPP']), 'ESCCOL=ebl KLEPNE=ebl KLEAER=ebl ENBCLO=ebl PRTMIR=ebl PRTVUL=ebl CITFRE=ebl SERMAR=ebl MOGSPP=ebl');
t('D13: codurile scurte citite pana la 0.41 (din fisierul sintetic, nu din HelicsWin) nu mai au grupa', _grp(['SAU','ENF','ENM','ECO','KPN','ENB','EBC','ENTSPP','PAE','ACI']), 'SAU=null ENF=null ENM=null ECO=null KPN=null ENB=null EBC=null ENTSPP=null PAE=null ACI=null');
t('grupele: P. aeruginosa si Acinetobacter', _grp(['PSEAER','ACIBAU','ACINSP']), 'PSEAER=pae ACIBAU=aci ACINSP=aci');
t('pps.js: PPS_MO_GROUPS fara liste de coduri scurte (D13)', /short\s*:/.test(fs.readFileSync(SRC+'pps.js','utf8').match(/var PPS_MO_GROUPS=\{[\s\S]*?\n\};/)[0]), false);
t('grupele: Moraxella (MOR*), Propionibacterium (PRO*), Enterobacteriaceae nespecificat, alte pseudomonade si gol -> fara markeri', _grp(['MORCAT','PROSPP','ETBNSP','PSEOTH','STAEPI','']), 'MORCAT=null PROSPP=null ETBNSP=null PSEOTH=null STAEPI=null =null');
const _gctx={CFG:{lang:'ro'}};vm.createContext(_gctx);vm.runInContext(fs.readFileSync(SRC+'data_germeni.js','utf8')+';globalThis.GERMENI_LIST=GERMENI_LIST',_gctx);
t('fiecare cod din lista aplicatiei cu grupa nenula (38: 1 S. aureus, 4 enterococi, 26 Enterobacterales, 1 P. aeruginosa, 6 Acinetobacter) e intr-un gen din selectia protocolului', (function(){var bad=[],nr=0;_gctx.GERMENI_LIST.forEach(function(g){g.items.forEach(function(i){var gr=ctx.ppsMoGroup(i.c);var ok={sau:/^Staphylococcus aureus/,enc:/^Enterococcus/,ebl:/^(Escherichia|Klebsiella|Enterobacter |Proteus|Citrobacter|Serratia|Morganella)/,pae:/^Pseudomonas aeruginosa/,aci:/^Acinetobacter/};if(gr){nr++;if(!ok[gr].test(i.n))bad.push(i.c)}})});return nr+' / '+bad.join(',')})(), '38 / ');
const _irM=function(mo,ab,sir,ab2,sir2){return {microorganism:mo,marker1:{antibiotic:ab,sir:sir},marker2:ab2?{antibiotic:ab2,sir:sir2}:null}};
const _irSix=[_irM('STAAUR','OXA','R','GLY','S'),_irM('STAAUR','OXA','I','GLY','R'),_irM('STAAUR','GLY','S'),_irM('STAAUR','OXA','UNK'),
  _irM('ENCFAI','GLY','R'),_irM('ENCFAE','GLY','S'),
  _irM('ESCCOL','C3G','I','CAR','S'),_irM('KLEPNE','C3G','R','CAR','R'),_irM('ENBCLO','C3G','S','CAR','I'),_irM('ESCCOL','C3G','S','CAR','S'),_irM('PRTMIR','C3G','R'),
  _irM('PSEAER','CAR','I'),_irM('PSEAER','CAR','S'),_irM('ACIBAU','CAR','R'),_irM('MORCAT','C3G','R')];
const _mk=ctx.ppsMarkerCounts({resistance:_irSix});
const _mkS=function(m){return ['mrsa','vrsa','vre','c3g','carEbl','carPae','carAci'].map(function(k){return k+' '+m[k].pos+'/'+m[k].n}).join(', ')};
t('cifrele pe codurile din sase litere (numitor = izolatele cu markerul raportat S, I sau R)', _mkS(_mk), 'mrsa 1/2, vrsa 1/3, vre 1/2, c3g 3/5, carEbl 2/4, carPae 1/2, carAci 1/1');
const _sh={STAAUR:'SAU',ENCFAI:'ENF',ENCFAE:'ENF',ESCCOL:'ECO',KLEPNE:'KPN',ENBCLO:'ENB',PRTMIR:'EBC',PSEAER:'PAE',ACIBAU:'ACI',MORCAT:'MOR'};
t('D13: aceleasi izolate scrise cu codurile scurte nu se mai numara (0.31-0.41: aceleasi cifre ca pe sase litere)', _mkS(ctx.ppsMarkerCounts({resistance:_irSix.map(function(r){return Object.assign({},r,{microorganism:_sh[r.microorganism]})})})), 'mrsa 0/0, vrsa 0/0, vre 0/0, c3g 0/0, carEbl 0/0, carPae 0/0, carAci 0/0');
t('MRSA: un „I” la oxacilina nu e MRSA, un UNK nu intra in numitor', _mk.mrsa.pos+'/'+_mk.mrsa.n, '1/2');
t('al doilea marker conteaza la fel ca primul (ENBCLO: C3G S, CAR I)', ctx.ppsMarkerCounts({resistance:[_irM('ENBCLO','C3G','S','CAR','I')]}).carEbl.pos, 1);
t('doua rezultate pentru aceeasi grupa -> cel mai putin sensibil (CAR S si CAR R = R)', ctx.ppsMarkerCounts({resistance:[_irM('KLEPNE','CAR','S','CAR','R')]}).carEbl.pos+'/'+ctx.ppsMarkerCounts({resistance:[_irM('KLEPNE','CAR','S','CAR','R')]}).carEbl.n, '1/1');
t('fara antibiograma -> zero pe fiecare rand, fara eroare', JSON.stringify(ctx.ppsMarkerCounts({})), '{"mrsa":{"n":0,"pos":0},"vrsa":{"n":0,"pos":0},"vre":{"n":0,"pos":0},"c3g":{"n":0,"pos":0},"carEbl":{"n":0,"pos":0},"carPae":{"n":0,"pos":0},"carAci":{"n":0,"pos":0}}');
t('randurile tabelului II.6 sunt markerii protocolului, in ordine', ctx.PPS_MARKERS.map(function(m){return m.k+':'+m.g+':'+m.ab+':'+(m.ns?'RI':'R')}).join(' '), 'mrsa:sau:OXA:R vrsa:sau:GLY:R vre:enc:GLY:R c3g:ebl:C3G:RI carEbl:ebl:CAR:RI carPae:pae:CAR:RI carAci:aci:CAR:RI');
const _ppsSrc=fs.readFileSync(SRC+'pps.js','utf8');
var _irEn2=null;   // IR-ul demo-ului englezesc, recitit in sectiunea 0.42 H2 cu harta incarcata
{ // 0.31 (4) - adaptorul HelicsWin pastreaza valoarea PDR a protocolului (N / P / C / UNK) in resistance[].pdr
  const _hw=fs.readFileSync(SRC+'pps_adapters/helicwin_mdb.js','utf8'),_hc={};vm.createContext(_hc);
  vm.runInContext(_hw.match(/function _pdrCode\([\s\S]*?\n\}\n/)[0]+_hw.match(/function _pdrBool\([^\n]*\n/)[0],_hc);
  t('adaptor: PDR N / P / C / U / UNK / gol -> codul protocolului', ['N','p',' C ','U','UNK','',null].map(function(v){return String(_hc._pdrCode(v))}).join(' '), 'N P C UNK UNK null null');
  t('adaptor: o valoare in afara protocolului ramane vizibila, cu prefixul HW: (contractul adaptorului)', [_hc._pdrCode('Y'),_hc._pdrCode(4)].join(' '), 'HW:Y HW:4');
  t('adaptor: panDrugResistant (IR 1.0) = true doar la C, false la N, altfel null', ['C','P','N','UNK',null].map(function(c){return String(_hc._pdrBool(c))}).join(' '), 'true null false null null');
  t('adaptor: IR v1.3 (0.42: relevantDevice, associatedCurrentWard, vasopressor), campul pdr pe fiecare rand de antibiograma', /IR_SCHEMA = 'ECDC-PPS-IR-v1\.3'/.test(_hw)&&/pdr: pdr,/.test(_hw), true);
}
{ // 0.31 (2) - demo-ul englezesc are PPS 2026 ca import HelicsWin sintetic (dev-tools/demo/pps_ir.js); cel romanesc ramane fara
  const _dEn=JSON.parse(fs.readFileSync(path.join(SRC,'..','..','dev-tools','demo_data_en.json'),'utf8')),_dRo=JSON.parse(fs.readFileSync(path.join(SRC,'..','..','dev-tools','demo_data.json'),'utf8'));
  const _irEn=_dEn.pps.find(function(r){return r.type==='pps_ir'});_irEn2=_irEn;
  t('demo-ul englezesc: PPS 2026 e un import HelicsWin sintetic, cu markerii planificati', _irEn?_irEn.year+' '+_mkS(ctx.ppsMarkerCounts(_irEn.ir)):'lipseste', '2026 mrsa 1/3, vrsa 0/3, vre 1/2, c3g 3/5, carEbl 1/5, carPae 1/2, carAci 1/1');
  const _sum=function(d){var o={};d.pps.filter(function(r){return r.year===2026&&r.type!=='study_meta'&&r.type!=='pps_ir'}).forEach(function(r){o[r.section]=[r.patients,r.patients_au,r.iaam_found,r.prescriptions,r.documented].join('/')});return JSON.stringify(o)};
  t('demo-ul englezesc: randurile 2026 din import au cifrele randurilor manuale din demo-ul romanesc', _sum(_dEn), _sum(_dRo));
  t('demo-ul romanesc nu are import HelicsWin (baza de regresie)', _dRo.pps.some(function(r){return r.type==='pps_ir'||r._fromIR}), false);
}
t('tabelul II.6 din Word, panoul „Detalii ECDC” si povestea paginii (23.12.2026) citesc ppsMarkerCounts (nicio alta numaratoare de markeri pe „R”)', (_ppsSrc.match(/ppsMarkerCounts\(ir\)/g)||[]).length+' / '+((_ppsSrc.match(/marker[12]\?\.sir==='R'/g)||[]).length), '4 / 0');
t('raportul Word nu mai citeste numaratorile vechi (mrsaR, c3gR, carR): concluziile vin din aceleasi randuri', /\b(mrsaR|c3gR|carR|mrsaN|c3gN|carN)\b/.test(_ppsSrc), false);
t('tabelul II.6 si panoul au cate un rand pe marker din PPS_MARKERS (nu randuri scrise de mana)', (_ppsSrc.match(/PPS_MARKERS\.map\(/g)||[]).length+' / '+/MRSA: <b>'\+mrsa/.test(_ppsSrc), '2 / false');

console.log('\n── Editia EU: poarta DTR dupa Kadri 2018, nota d — cel putin o cefalosporina cu spectru extins (R5, punctul 0b) ──');
const _sx=function(l){return l.map(function(x){return {atb_name:x[0],result:x[1]}})};
t('cefalosporinele cu spectru extins din Tabelul 1 (ceftazidima, cefepima, „Cefepim”, ceftriaxona, cefotaxima)', ['Ceftazidima','Cefepima','Cefepim','Ceftriaxona','Cefotaxima'].every(function(n){return ctx.micDtrEsc(n)}), true);
t('piperacilina-tazobactam, aztreonamul, ceftazidim-avibactam si cefuroxima nu sunt cefalosporine cu spectru extins pentru poarta', ['Piperacilina/tazobactam','Aztreonam','Ceftazidima/avibactam','Cefuroxima','Meropenem'].some(function(n){return ctx.micDtrEsc(n)}), false);
t('carbapenem + piperacilina-tazobactam + fluorochinolona, toate R -> NU e evaluabil (nota d)', JSON.stringify(ctx.micDtrEval(_sx([['Meropenem','R'],['Piperacilina/tazobactam','R'],['Ciprofloxacina','R']]))), '{"evaluabil":false,"dtr":false}');
t('  la fel cu aztreonamul in locul piperacilinei-tazobactam', ctx.micDtrEval(_sx([['Imipenem','R'],['Aztreonam','R'],['Levofloxacina','R']])).evaluabil, false);
t('carbapenem + ceftazidima + fluorochinolona, toate R -> evaluabil, DTR', JSON.stringify(ctx.micDtrEval(_sx([['Meropenem','R'],['Ceftazidima','R'],['Ciprofloxacina','R']]))), '{"evaluabil":true,"dtr":true}');
t('  un S la piperacilina-tazobactam (nota e) -> evaluabil, dar nu DTR', JSON.stringify(ctx.micDtrEval(_sx([['Meropenem','R'],['Ceftazidima','R'],['Piperacilina/tazobactam','S'],['Ciprofloxacina','R']]))), '{"evaluabil":true,"dtr":false}');
t('  „I” la tot -> DTR (intermediate or resistant)', ctx.micDtrEval(_sx([['Meropenem','I'],['Cefepima','I'],['Ciprofloxacina','I']])).dtr, true);
t('fara fluorochinolona -> nu e evaluabil', ctx.micDtrEval(_sx([['Meropenem','R'],['Ceftazidima','R'],['Gentamicina','R']])).evaluabil, false);
const _rmSrc=fs.readFileSync(SRC+'raport_micro.js','utf8');
t('micAggregate decide DTR prin micDtrEval (nicio poarta veche pe dtrT.b); 0.24: cu grupul germenului', /micDtrEval\(r\.susceptibility,g&&g\.k\)/.test(_rmSrc)&&!/dtrT/.test(_rmSrc), true);
t('nota de metoda (RO si EN) spune poarta si cei cinci taxoni ai studiului', ['cel putin un carbapenem, o cefalosporina cu spectru extins','Studiul a validat definitia pe cinci taxoni','at least one carbapenem, one extended-spectrum cephalosporin','The study validated the definition on five taxa'].every(function(x){return _rmSrc.indexOf(x)>=0}), true);

console.log('\n── Editia EU: actele din introducerea glosarului vin din profilul de tara (R5, punctul 0c) ──');
const _lang0c=ctx.CFG.lang;ctx.CFG.lang='ro';
const _gl=ctx.COUNTRY.regulations.glossaryLaws;
t('editia EU in romana: niciun ordin romanesc (aceleasi trei acte ca textul englezesc)', !/1101|1761|1226|Ord\./.test(_gl)&&/Directiva 2008\/98\/CE/.test(_gl), true);
ctx.CFG.lang=_lang0c;
t('rapoarte.js nu mai scrie ordinele direct in introducerea glosarului', !/legislatiei nationale \(Ord\. 1101/.test(_rapSrc)&&/legislatiei nationale \('\+glossaryLaws\(\)\+'\)/.test(_rapSrc), true);

console.log('\n── Editia EU: numele Raportului Anual in romana, cu eticheta din profilul de tara (R5, punctul 0d) ──');
// Expresiile se citesc din sursa (ramura romaneasca) si se evalueaza cu profilul editiei, pentru anul 2026.
const _aiSrc=fs.readFileSync(SRC+'ai.js','utf8');
// 0.40 M3: eticheta prin cpv('team.fileTag') (profilul, altfel COUNTRY.app.reportFileTag)
const _fnRap=(_rapSrc.match(/'Raport_Anual_'\+\(cpv\('team\.fileTag'\)\?cpv\('team\.fileTag'\)\+'_':''\)\)\+y\+'\.docx'/)||[''])[0].replace(/\)\)\+y/,')+y');
const _fnAi=(_aiSrc.match(/'Raport_Anual_'\+\(cpv\('team\.fileTag'\)\?cpv\('team\.fileTag'\)\+'_':''\)\+'AI_'\)\+y\+'\.docx'/)||[''])[0].replace(/\)\+y/,'+y');
const _evFn=function(e){return e?vm.runInContext('(function(y){return '+e+'})(2026)',ctx):'(expresia lipseste)'};
t('Raport Anual: '+(('Raport_Anual_2026.docx, fara CPIAAM')), _evFn(_fnRap), ('Raport_Anual_2026.docx'));
t('Raport Anual + AI: '+(('Raport_Anual_AI_2026.docx')), _evFn(_fnAi), ('Raport_Anual_AI_2026.docx'));
t('niciun „Raport_Anual_CPIAAM” sau „Raport_CPIAAM” scris direct in rapoarte.js si ai.js', /Raport_(Anual_)?CPIAAM/.test(_rapSrc+_aiSrc), false);
t('linia salvarii Raportului Anual inregistreaza in continuare activitatea (logActivity nu e intr-un comentariu)', (_rapSrc.split('\n').find(function(l){return l.indexOf("'Generated Annual Report '")>=0})||'//').split('logActivity')[0].indexOf('//')<0, true);

// 0.26 - bifele din cardul „Protectia datelor” (config.js nu e in loader): functiile, copiate din sursa, cu implicitul editiei
(function(){var cf=fs.readFileSync(SRC+'config.js','utf8');['_dpDefault','dpUseFo','dpHbv','dpFoCols','dpFoWidths'].forEach(function(n){
  var i=cf.indexOf('function '+n+'(');if(i<0)throw new Error('config.js: lipseste '+n);var j=cf.indexOf('\nfunction ',i+1);vm.runInContext(cf.slice(i,j),ctx)})})();
console.log('\n── Manualul: manual.js e copia din CPIAAM, diferentele editiei stau in manual_eu.js (R5, pasul 2) ──');
if(typeof ctx.CUR==='undefined')ctx.CUR=ctx.COUNTRY.currency;   // core.js (moneda afisata) nu e in loader; manualul o citeste la afisare
t('manual.js are cele 30 de sectiuni ale manualului RO 14.13', ctx.MAN_SECTIONS.length, 30);
t('suprapunerile se potrivesc pe manual.js (id-uri existente, fiecare text de gasit exact o data)', JSON.stringify(ctx.manOverlayCheck()), '[]');
// 0.33 (D3): la afisare emoji-urile din manual.js devin iconite (manTok, apoi manUntok), deci comparatia se face cu manual.js trecut prin
// aceeasi transformare si nimic altceva
const _manJ=function(L){return JSON.stringify(ctx.MAN_SECTIONS.map(function(s){var c=s[L],f=function(v){return ctx.manUntok(ctx.manTok(v))};return {t:f(c.t),lead:f(c.lead||''),b:f(c.b)}}))};
// Adaugirile (MAN_ADD) intra in ambele editii (decizia 3); in editia RO, in afara lor, manualul afisat e exact manual.js.
const _manA=function(L){var ad=vm.runInContext('MAN_ADD',ctx);vm.runInContext('MAN_ADD=[]',ctx);try{return JSON.stringify(ctx.manApply(ctx.MAN_SECTIONS,L).map(function(s){return s[L]}))}finally{ctx.__ad=ad;vm.runInContext('MAN_ADD=__ad',ctx)}};
;
t('manApply nu modifica MAN_SECTIONS (intoarce o copie)', (function(){var b=JSON.stringify(ctx.MAN_SECTIONS);ctx.manApply(ctx.MAN_SECTIONS,'ro');ctx.manApply(ctx.MAN_SECTIONS,'en');return JSON.stringify(ctx.MAN_SECTIONS)===b})(), true);
t('rManual e invelit de manual_eu.js (pagina Manual citeste varianta cu suprapuneri)', /manApply\(saved,L\)/.test(String(ctx.rManual)), true);

console.log('\n── Manualul: fiecare pagina din meniu are sectiunea ei (R5, pasul 5) ──');
// Paginile din meniul lateral (data-p din index.html). Manual e chiar pagina asta; Versiuni si Despre sunt descrise in „Cand ceva nu
// merge” (sectiunea ajutor), sub numele lor din meniu.
const _manPages=Array.from(new Set((fs.readFileSync(path.join(SRC,'..','index.html'),'utf8').match(/data-p="[a-z_]+"/g)||[]).map(function(x){return x.slice(8,-1)})));
const _manPe={manual:'(pagina manualului)',changelog:'ajutor',about:'ajutor'};
const _manFara=_manPages.filter(function(p){
  if(p==='manual')return false;
  if(_manPe[p])return !['ro','en'].every(function(L){var c=ctx.MAN_SECTIONS.find(function(s){return s.id===_manPe[p]})[L].b;return (p==='changelog'?(L==='ro'?/Versiuni/:/Versions/):(L==='ro'?/Despre/:/About/)).test(c)});
  return !ctx.MAN_SECTIONS.some(function(s){return s.page===p});
});
t('cele '+_manPages.length+' pagini din meniu au o sectiune (Versiuni si Despre in „ajutor”, Manualul e pagina insasi)', JSON.stringify(_manFara), '[]');

console.log('\n── Manualul, in ambele editii: ce are aplicatia si manualul CPIAAM 14.13 nu descrie (R5, pasul 4) ──');
const _manSec=function(L,id){var l0=ctx.CFG.lang;ctx.CFG.lang=L;try{var x=ctx.manApply(ctx.MAN_SECTIONS,L).find(function(s){return s.id===id})[L];return x.t+' '+(x.lead||'')+' '+x.b}finally{ctx.CFG.lang=l0}};
['ro','en'].forEach(function(L){
  var E=L==='en',l0=ctx.CFG.lang;ctx.CFG.lang=L;var pn=ctx.xdrPdrNames(E),nota=ctx.aiDataNote(E);ctx.CFG.lang=l0;
  var xdr=_manSec(L,'xdr'),cap=function(x){return x.charAt(0).toUpperCase()+x.slice(1)};
  t(L+': tabelul XDR are cele trei trepte PDR din xdrPdrNames, cu criteriile lor, si nu mai are „PDR 2028”', [pn.susp,pn.pos,pn.conf].every(function(n){return xdr.indexOf(cap(n.et))>=0&&xdr.indexOf(cap(n.crit))>=0})&&xdr.indexOf('PDR 2028')<0, true);
  t(L+': „ce pleaca la AI” e nota din aiDataNote, nu textul scris de mana', _manSec(L,'gdpr').indexOf('<p>'+nota+'</p>')>=0&&_manSec(L,'gdpr').indexOf(E?'Anonymised data is sent':'Se trimit date anonimizate')<0, true);
  t(L+': raportul microbiologic descrie indicatorii EARS-Net si poarta DTR', /EARS-Net/.test(_manSec(L,'micro'))&&(E?/extended-spectrum cephalosporin/:/cefalosporina cu spectru extins/).test(_manSec(L,'micro')), true);
  t(L+': fisa IAAM — codurile COVID-19, avertismentul de debut si anul cazului in numele fisierelor', /COV-ASY/.test(_manSec(L,'iaam'))&&(E?/day 1 or 2 of the admission/:/ziua 1 sau 2 a internarii/).test(_manSec(L,'iaam'))&&(E?/case year/:/anul cazului/).test(_manSec(L,'iaam')), true);
  t(L+': importul — initialele din coloana „Nume pacient” / „Patient name”; PPS II.6 pe R sau I', (E?/“Patient name”/:/„Nume pacient”/).test(_manSec(L,'antibiograma'))&&(E?/count R or I results/:/numara rezultatele R sau I/).test(_manSec(L,'pps')), true);
});

console.log('\n── Manualul in editia '+ED.toUpperCase()+': suprapunerile alese dupa profilul de tara (R5, pasul 3) ──');
// Termenii romanesti care nu au ce cauta in manualul editiei EU, in niciuna dintre limbi (pragul de acceptare al userului, 07.10.2026).
const MAN_INTERZIS=/\bDSP\b|\bCNP\b|CPIAAM|cpiaam-management|Figur[ae] [0-9]|eSpital|\blei\b|ANMCS|\bINSP\b|1101\/2016|1761\/2021|1226\/2012|Ord\. |conform OMS|\bjudetean|county hospital|\bordin(ul|ului)?\b|\bthe order\b/g;
const _manTxt=function(L){var l0=ctx.CFG.lang;ctx.CFG.lang=L;try{return ctx.manApply(ctx.MAN_SECTIONS,L).map(function(s){return s.id+': '+s[L].t+' '+(s[L].lead||'')+' '+s[L].b})}finally{ctx.CFG.lang=l0}};
// 0.33 (D3): manual.js pastreaza emoji-urile (copie exacta din CPIAAM); manualul AFISAT le are ca iconite, fara niciun jeton ramas
const _emoDef=require(path.join(__dirname,'eu-tools','emoji_def.js'));
const _manEmo=function(L){var o=[];_manTxt(L).forEach(function(x){var m=[];for(var ch of x)if(_emoDef.isEmoji(ch.codePointAt(0)))m.push(ch);var t2=x.match(/\{\{(ico|dot):/g);if(t2)m=m.concat(t2);if(m.length)o.push(x.split(':')[0]+' ['+m.join(' ')+']')});return o};
t('manualul afisat, romana: niciun emoji si niciun jeton {{ico:}} ramas (0.33, D3)', JSON.stringify(_manEmo('ro')), '[]');
t('manualul afisat, engleza: niciun emoji si niciun jeton ramas', JSON.stringify(_manEmo('en')), '[]');
t('manual.js are inca emoji-uri (copia exacta; iconitele le pune afisarea), deci testul de mai sus chiar verifica ceva', (_emoDef.count(JSON.stringify(ctx.MAN_SECTIONS))>0||/&#1[0-9]{5};/.test(JSON.stringify(ctx.MAN_SECTIONS))), true);
const _manBad=function(L){var o=[];_manTxt(L).forEach(function(x){var m=x.match(MAN_INTERZIS);if(m)o.push(x.split(':')[0]+' ['+m.join(', ')+']')});return o};
{
  t('editia EU, romana: niciun termen romanesc in manual (DSP, CNP, CPIAAM, Figura 2, eSpital, lei, ordinele ...)', JSON.stringify(_manBad('ro')), '[]');
  t('editia EU, engleza: niciun termen romanesc in manual', JSON.stringify(_manBad('en')), '[]');
  const _mx=function(L,id){return _manTxt(L).find(function(x){return x.indexOf(id+': ')===0})};
  t('fisa IAAM pe campurile ECDC (haiCaseForm), in ambele limbi', /Fisa de caz IAAM pe campurile ECDC/.test(_mx('ro','iaam'))&&/HAI case report on the ECDC fields/.test(_mx('en','iaam')), true);
  t('ICD dupa protocolul ECDC (cdi): externare cu 4–12 saptamani inainte = nedeterminat, si la debut in ziua 1–2', /Debut la domiciliu ori in ziua 1–2 a internarii, la 4–12 saptamani/.test(_mx('ro','icd'))&&/on day 1–2 of the admission, 4–12 weeks after a discharge/.test(_mx('en','icd')), true);
  t('expunerile pe Directiva 2010/32/UE (aes)', /Directiva 2010\/32\/UE/.test(_mx('ro','aes'))&&/Directive 2010\/32\/EU/.test(_mx('en','aes')), true);
  t('termenele europene in Calendar (reportingTemplates)', /Adauga termenele europene/.test(_mx('ro','calendar'))&&/Add European dates/.test(_mx('en','calendar')), true);
  t('ghidul de biocide nu apare (biocideGuide=false)', /Ghidul de biocide|Genereaza Ghid|ghidul de utilizare/.test(_mx('ro','biocide'))||/Biocide guide|Generate guide|usage guide/.test(_mx('en','biocide')), false);
  t('adresa de instalare e cea din profil', _mx('en','instalare').indexOf(ctx.COUNTRY.app.homeUrl.replace(/^https?:\/\//,'').replace(/\/$/,''))>=0, true);
}

console.log('\n── Codurile ATC corectate (0.24, a1): ATB_LIST pe codurile ECDC, atcCanon la cautare si la import ──');
// Sursa: protocolul ECDC PPS v6.1, Anexa 2, „Antimicrobial ATC codes (2021)”: „Ceftolozane and beta-lactamase inhibitor” J01DI54,
// „Nitrofurantoin” J01XE01, „Cefoperazone, combinations” J01DD62, „Methenamine” J01XX05 (citatul si in data_atb.js, ATC_RENAMED).
['consum_atb.js','analysis.js','iaam.js','pps_adapters/helicwin_code_map.js','pps_adapters/helicwin_mdb.js'].forEach(f=>{
  try{vm.runInContext(fs.readFileSync(SRC+f,'utf8'),ctx,{filename:f})}
  catch(e){console.log('LOAD ERROR in '+f+': '+e.message);process.exit(1)}
});
const _flatA=vm.runInContext('(function(){var m={};ATB_LIST.forEach(function(g){g.items.forEach(function(i){m[i.a]=i})});return m})()',ctx);
const _hwn=vm.runInContext('HWN_ATC_NAMES',ctx);
t('ATB_LIST: ceftolozan-tazobactam pe J01DI54 (DDD 3, Reserve), nitrofurantoina pe J01XE01 (DDD 0,2, Access)',
  JSON.stringify([_flatA.J01DI54,_flatA.J01XE01].map(function(i){return i&&[i.n,i.ddd,i.aw]})), JSON.stringify([['Ceftolozana+Tazobactam',3,'R'],['Nitrofurantoina',0.2,'A']]));
t('ATB_LIST nu mai are J01DD62 si J01XX05', !!(_flatA.J01DD62||_flatA.J01XX05), false);
t('tabelul ECDC din repo (ReferencePPS.mdb) da aceleasi perechi: J01DI54 ceftolozan, J01XE01 nitrofurantoina, J01DD62 cefoperazona, J01XX05 metenamina',
  /ceftoloz/i.test(_hwn.J01DI54)&&/nitrofur/i.test(_hwn.J01XE01)&&/cefoperazon/i.test(_hwn.J01DD62)&&/methenamin/i.test(_hwn.J01XX05), true);
t('ATB_NAMES_EN e pe codurile noi', vm.runInContext("[ATB_NAMES_EN.J01DI54,ATB_NAMES_EN.J01XE01,!!ATB_NAMES_EN.J01DD62,!!ATB_NAMES_EN.J01XX05].join('|')",ctx), 'Ceftolozane/tazobactam|Nitrofurantoin|false|false');
// atcCanon: garda pe nume (decizia 1 a userului)
const _cc=function(a,n){return ctx.atcCanon(a,n)};
t('atcCanon: codul vechi cu numele din lista -> codul nou', [_cc('J01DD62','Ceftolozana+Tazobactam'),_cc('J01XX05','Nitrofurantoina'),_cc('J01XX05','Nitrofurantoină'),_cc('J01DD62','Ceftolozane/tazobactam')].join(','), 'J01DI54,J01XE01,J01XE01,J01DI54');
t('atcCanon: fara nume (sau cu un cod in loc de nume) -> codul nou', [_cc('J01DD62'),_cc('J01XX05',''),_cc(' j01xx05 ','J01XX05')].join(','), 'J01DI54,J01XE01,J01XE01');
t('atcCanon: numele spune alt medicament -> codul ramane (cefoperazona, metenamina, sau un nume necunoscut)', [_cc('J01DD62','Cefoperazona/sulbactam'),_cc('J01XX05','Metenamina'),_cc('J01XX05','Methenamine hippurate'),_cc('J01XX05','NIT')].join(','), 'J01DD62,J01XX05,J01XX05,J01XX05');
t('atcCanon: orice alt cod trece neschimbat', [_cc('J01DI54'),_cc('J01XE01'),_cc('J01MA02','Ciprofloxacina'),_cc(''),String(_cc(undefined))].join(','), 'J01DI54,J01XE01,J01MA02,,undefined');
ctx.CFG.custom_antibiotics=[{a:'J01DD62',n:'Cefoperazona+Sulbactam',ddd:4,aw:'W'}];vm.runInContext('_invalidateAtbCache()',ctx);
t('atcCanon: codul vechi definit de spital ca antibiotic personalizat ramane al lui fara nume; cu numele ceftolozanului se traduce',
  [_cc('J01DD62'),_cc('J01DD62','Ceftolozana+Tazobactam'),ctx.atbName('J01DD62'),ctx.atbAWaRe('J01DD62','Cefoperazona+Sulbactam')].join(','), 'J01DD62,J01DI54,Cefoperazona+Sulbactam,W');
ctx.CFG.custom_antibiotics=[];vm.runInContext('_invalidateAtbCache()',ctx);
// Conditia userului: o inregistrare cu codul vechi, fara migrare, da acelasi nume si DDD ca una migrata
[['J01DD62','J01DI54','Ceftolozana+Tazobactam'],['J01XX05','J01XE01','Nitrofurantoina']].forEach(function(p){
  var vechi={atc:p[0],atb_name:p[2],quantity_g:12},nou={atc:p[1],atb_name:p[2],quantity_g:12};
  var f=function(r){var l0=ctx.CFG.lang,o=[];
    ['ro','en'].forEach(function(L){ctx.CFG.lang=L;o.push(ctx.atbLabel(r.atc,r.atb_name),ctx.atbLabel(r.atc))});ctx.CFG.lang=l0;
    return o.concat([ctx.atbName(r.atc,r.atb_name),ctx.atbName(r.atc),ctx.atbDDD(r.atc,r.atb_name),ctx.atbDDD(r.atc),ctx.atbAWaRe(r.atc,r.atb_name),
      ctx.atbAWaRe(r.atc),ctx.calcDDD(r.atc,12,r.atb_name),ctx.calcDDD(r.atc,12),ctx._dddRec(r),ctx._awareRec(r)]).join('|')};
  t(p[0]+' nemigrat = '+p[1]+' migrat: denumire (RO, EN), DDD, AWaRe, DDD calculat — '+f(nou), f(vechi), f(nou));
});
t('o inregistrare pastrata de garda (J01DD62, „Cefoperazona/sulbactam”) nu primeste DDD-ul si clasa ceftolozanului; in engleza, numele ECDC al codului',
  (function(){var l0=ctx.CFG.lang;ctx.CFG.lang='en';try{return [ctx.atbDDD('J01DD62','Cefoperazona/sulbactam'),ctx.atbAWaRe('J01DD62','Cefoperazona/sulbactam'),ctx.atbLabel('J01DD62','Cefoperazona/sulbactam')].join('|')}finally{ctx.CFG.lang=l0}})(),
  '0|X|Cefoperazone, combinations');
// Conditia userului: PPS — un import HelicsWin cu J01DD62 pastreaza J01DD62 (acolo e cefoperazona)
const _amu=ctx._buildAmu([{p_id:1,amu_atc:49},{p_id:2,amu_atc:142},{p_id:3,amu_atc:286},{p_id:4,amu_atc:161}],[]);
t('PPS: adaptorul HelicsWin pastreaza codurile ECDC (49 -> J01DD62 cefoperazona, 142 -> J01XX05 metenamina, 286 -> J01DI54, 161 -> J01XE01)',
  _amu.map(function(a){return a.atc+' '+a.atcName}).join('; '), 'J01DD62 Cefoperazone, combinations; J01XX05 Methenamine; J01DI54 Ceftolozane and beta-lactamase inhibitor; J01XE01 Nitrofurantoin');
t('PPS: in raportul Word, J01DD62 din HelicsWin nu devine ceftolozan (clasa AWaRe cu numele HelicsWin drept garda: X, nu R)',
  _amu.map(function(a){return ctx.atbAWaRe(a.atc,a.atcName)}).join(','), 'X,X,R,A');
// 1.0 G3-d: clasa AWaRe se calculeaza o data, inainte, cu acelasi nume HelicsWin ca garda si cu calea din IR (_aw)
t('PPS: raportul Word da numele HelicsWin ca garda (pps.js, tabelul III.1)', /const _aw=atbAWaRe\(a\.atc,a\.atcName\|\|\(typeof HWN_ATC_NAMES!=='undefined'&&HWN_ATC_NAMES\[a\.atc\]\)\|\|'',a\.route\|\|''\)/.test(_ppsSrc)&&/_nm=a\.atcName\|\|\(typeof HWN_ATC_NAMES[^;]*;\s*if\(!byAtc\[k\]\) byAtc\[k\]=\{atc:a\.atc,name:a\.atcName\|\|atbLabel\(a\.atc,_nm\|\|undefined\)\|\|a\.atc,aware:_aw,/.test(_ppsSrc), true);
// Importurile: codul vechi din fisier primeste codul din lista
t('import laborator (_labAtcBest): J01XX05 / J01DD62 scrise ca cod -> J01XE01 / J01DI54; numele -> la fel', ['J01XX05','j01dd62','Nitrofurantoina','Nitrofurantoin','Ceftolozan/tazobactam'].map(ctx._labAtcBest).join(','), 'J01XE01,J01DI54,J01XE01,J01XE01,J01DI54');
t('import consum ATB (_dddMatchATC): J01XX05 / J01DD62 -> J01XE01 / J01DI54', ['J01XX05','j01dd62','J01XE01','Nitrofurantoina'].map(ctx._dddMatchATC).join(','), 'J01XE01,J01DI54,J01XE01,J01XE01');
const _abSrc24=fs.readFileSync(SRC+'antibiograma.js','utf8');
t('celelalte patru cai de import de laborator compara codul prin atcCanon (si niciuna direct)', [(_abSrc24.match(/a\.a===atcCanon\((y\.antibiotic|x\.antibiotic|atbName)\)/g)||[]).length,/a\.a===(y\.antibiotic|x\.antibiotic|atbName)\b/.test(_abSrc24)].join(','), '4,false');
// Antibiograma locala, WHONET, EARS-Net, sugestia MDR, lista cu avizare: codul vechi ajunge la codul din lista
const _iso=function(c,n,r){return {atb_code:c,atb_name:n,result:r}};
const _mx24=ctx.buildAntibiogramMatrix([{year:2026,section:'s1',germeni:[{code:'ESCCOL',name:'E. coli',susceptibility:[_iso('J01XX05','Nitrofurantoina','S')]},{code:'ESCCOL',name:'E. coli',susceptibility:[_iso('J01XE01','Nitrofurantoina','R')]}]}],2026);
t('antibiograma locala (din fise): o tulpina nemigrata si una migrata intra in aceeasi coloana J01XE01', JSON.stringify(_mx24.atbCols.map(function(c){return c.code}))+' '+JSON.stringify(_mx24.germeni[0].atbs.map(function(a){return [a.tested,a.susceptible]})), '["J01XE01"] [[2,1]]');
const _ml24=ctx.buildAntibiogramMatrixFromLab([{year:2026,organism:'Escherichia coli',organism_code:'ESCCOL',susceptibility:[_iso('J01DD62','Ceftolozana+Tazobactam','S')]},{year:2026,organism:'Escherichia coli',organism_code:'ESCCOL',susceptibility:[_iso('J01DI54','Ceftolozana+Tazobactam','S')]}],{year:2026});
t('antibiograma locala (din laborator): J01DD62 nemigrat si J01DI54 in aceeasi coloana', JSON.stringify(_ml24.atbCols.map(function(c){return c.code}))+' '+_ml24.germeni[0].atbs[0].tested, '["J01DI54"] 2');
t('EARS-Net (_micEarsIn): ceftolozanul nemigrat ramane „agent nou”; J01DD62 cu numele cefoperazonei nu', [ctx._micEarsIn(_iso('J01DD62','Ceftolozan/tazobactam','R'),'NEW'),ctx._micEarsIn(_iso('J01DI54','Ceftolozan/tazobactam','R'),'NEW'),ctx._micEarsIn(_iso('J01DD62','Cefoperazona/sulbactam','R'),'NEW')].join(','), 'true,true,false');
t('MIC_EARS_ATC.NEW nu mai are J01DD62 (e cefoperazona-combinatii)', vm.runInContext("MIC_EARS_ATC.NEW.indexOf('J01DD62')<0&&MIC_EARS_ATC.NEW.indexOf('J01DI54')>=0",ctx), true);
const _gS=function(codNit){return {code:'ESCCOL',name:'Escherichia coli',susceptibility:[_iso('J01CA01','Ampicilina','R'),_iso('J01MA02','Ciprofloxacina','R'),_iso('J01XX01','Fosfomicina','R'),_iso(codNit,'Nitrofurantoina','R'),_iso('J01DH02','Meropenem','S')]}};
t('sugestia MDR din fisa: nitrofurantoina nemigrata cade in aceeasi categorie („nitrofurani”) ca una migrata', JSON.stringify(ctx.mdrSuggest(_gS('J01XX05'))), JSON.stringify(ctx.mdrSuggest(_gS('J01XE01'))));
ctx.CFG.atb_restricted=[{atc:'J01DI54',name:'Ceftolozan/tazobactam'}];
t('lista cu avizare: un consum nemigrat de ceftolozan (J01DD62) e recunoscut ca restrictionat', [ctx._atbIsRestricted('J01DD62','Ceftolozana+Tazobactam'),ctx._atbIsRestricted('J01DD62'),ctx._atbIsRestricted('J01DD62','Cefoperazona/sulbactam')].join(','), 'true,true,false');
ctx.CFG.atb_restricted=[];

console.log('\n── Migrarea codurilor ATC (0.24, a2): pura, pe fiecare store, idempotenta, dupa copia de siguranta ──');
ctx.addEventListener=ctx.addEventListener||function(){};
const _ls24={};ctx.localStorage={getItem:function(k){return Object.prototype.hasOwnProperty.call(_ls24,k)?_ls24[k]:null},setItem:function(k,v){_ls24[k]=String(v)},removeItem:function(k){delete _ls24[k]}};
['core.js','backup.js'].forEach(f=>{
  try{vm.runInContext(fs.readFileSync(SRC+f,'utf8'),ctx,{filename:f})}
  catch(e){console.log('LOAD ERROR in '+f+': '+e.message);process.exit(1)}
});
// O baza mica, cate o inregistrare veche, noua si mixta pe fiecare store care poarta coduri, plus cele pe care garda le pastreaza.
const _db24=function(){return {
  atb_consum:[{id:'c1',atc:'J01XX05',atb_name:'Nitrofurantoina',quantity_g:10,_modifiedAt:'2026-01-01T00:00:00.000Z'},{id:'c2',atc:'J01XE01',atb_name:'Nitrofurantoina',quantity_g:5},{id:'c3',atc:'J01DD62',atb_name:'Ceftolozana+Tazobactam',quantity_g:9}],
  atb_approvals:[{id:'a1',atc:'J01DD62',atb_name:'Ceftolozana+Tazobactam'},{id:'a2',atc:'J01DH02',atb_name:'Meropenem'}],
  lab_isolates:[{id:'l1',susceptibility:[_iso('J01XX05','Nitrofurantoina','S'),_iso('J01MA02','Ciprofloxacina','R')]},{id:'l2',susceptibility:[_iso('J01XE01','Nitrofurantoina','S')]},
    {id:'l3',susceptibility:[_iso('J01XX05','Metenamina','S'),_iso('J01DD62','Cefoperazona/sulbactam','R')]},{id:'l4',susceptibility:[_iso('J01XX05','','R')]}],
  iaam:[{id:'i1',antibiotics:[{atc:'J01DD62',name:'Ceftolozana+Tazobactam'},{atc:'J01DD04',name:'Ceftriaxona'}],germeni:[{code:'ESCCOL',susceptibility:[_iso('J01XX05','Nitrofurantoina','R'),_iso('J01XE01','Nitrofurantoina','R')]}]},
    {id:'i2',antibiotics:[],germeni:[{code:'KLEPNE',susceptibility:[_iso('J01DH02','Meropenem','S')]}]}],
  audits:[{id:'f1',rows:[{atc:'J01XX05',atb:'Nitrofurantoina'},{atc:'',atb:''}]},{id:'f2',items:[{id:'x'}]}],
  pps:[{id:'p1',amu:[{atc:'J01DD62',atcName:'Cefoperazone, combinations'}],atc:'J01XX05'}]
}};
const _d24=_db24(),_st24=ctx.migrateAtcCodes(_d24);
t('migrare: inregistrari schimbate pe store (consum 2, avizari 1, laborator 2, fise IAAM 1, audit FO 1)', JSON.stringify(_st24.peStore), JSON.stringify({atb_consum:2,atb_approvals:1,lab_isolates:2,iaam:1,audits:1}));
t('migrare: 7 inregistrari, 8 coduri rescrise, 2 pastrate de garda (metenamina, cefoperazona)', [_st24.n,_st24.coduri,_st24.pastrate].join(','), '7,8,2');
t('migrare: perechile numarate', JSON.stringify(_st24.perechi), JSON.stringify({'J01XX05>J01XE01':5,'J01DD62>J01DI54':3}));
t('migrare: consumul vechi rescris, cel nou neatins, marca de timp neatinsa', [_d24.atb_consum[0].atc,_d24.atb_consum[2].atc,_d24.atb_consum[0]._modifiedAt].join(','), 'J01XE01,J01DI54,2026-01-01T00:00:00.000Z');
t('migrare: laborator — codul vechi rescris, ciprofloxacina neatinsa, metenamina si cefoperazona pastrate, fara nume -> codul nou', [_d24.lab_isolates[0].susceptibility.map(function(x){return x.atb_code}).join('+'),_d24.lab_isolates[2].susceptibility.map(function(x){return x.atb_code}).join('+'),_d24.lab_isolates[3].susceptibility[0].atb_code].join(','), 'J01XE01+J01MA02,J01XX05+J01DD62,J01XE01');
t('migrare: fisa IAAM — tratamentul si antibiograma germenului, inregistrarea mixta ajunge toata pe codul nou', JSON.stringify([_d24.iaam[0].antibiotics.map(function(x){return x.atc}),_d24.iaam[0].germeni[0].susceptibility.map(function(x){return x.atb_code})]), JSON.stringify([['J01DI54','J01DD04'],['J01XE01','J01XE01']]));
t('migrare: auditul FO (rows[].atc); un audit fara randuri de antibiotic nu e atins', [_d24.audits[0].rows[0].atc,_st24.recs.some(function(x){return x[1].id==='f2'})].join(','), 'J01XE01,false');
t('migrare: store-ul PPS (HelicsWin) nu se atinge — J01DD62 si J01XX05 raman', [_d24.pps[0].amu[0].atc,_d24.pps[0].atc].join(','), 'J01DD62,J01XX05');
const _st24b=ctx.migrateAtcCodes(_d24);
t('migrare idempotenta: a doua rulare nu schimba nimic (pastratele raman numarate)', [_st24b.n,_st24b.coduri,_st24b.pastrate].join(','), '0,0,2');
t('migrare: un backup / fisier fara store-urile cu coduri nu da eroare', JSON.stringify(ctx.migrateAtcCodes({iaam:'x',deseuri:[{id:1}]}).n)+JSON.stringify(ctx.migrateAtcCodes(null).n), '00');
// Restaurarea (decizia 2): migrateBackupData mapeaza, fara mesaj
const _bk24=ctx.migrateBackupData(Object.assign({version:'0.23'},_db24()));
t('restaurarea unui backup vechi (migrateBackupData) mapeaza codurile, PPS neatins', [_bk24.atb_consum[0].atc,_bk24.lab_isolates[0].susceptibility[0].atb_code,_bk24.lab_isolates[2].susceptibility[0].atb_code,_bk24.pps[0].amu[0].atc].join(','), 'J01XE01,J01XE01,J01XX05,J01DD62');
// Sincronizarea (decizia 2): fisierul se mapeaza inainte de merge, fara mesaj
const _syncSrc=fs.readFileSync(SRC+'sync.js','utf8'),_iMig=_syncSrc.indexOf('migrateAtcCodes(d)'),_iSm=_syncSrc.indexOf('// ── Smart Merge ──'),_iFh=_syncSrc.indexOf('async function _importFromHandle(');
t('merge-ul cu fisierul de sincronizare mapeaza codurile din fisier INAINTE de Smart Merge (in _importFromHandle)', _iFh>0&&_iMig>_iFh&&_iMig<_iSm, true);
// Pornirea: atcMigrateStartup cu o baza falsa
const _fake24={db:_db24(),scrieri:[]};
vm.runInContext('gaAll=async function(s){return (__fake24.db[s]||[]).map(function(r){return JSON.parse(JSON.stringify(r))})};pt=async function(s,r,pm){__fake24.scrieri.push([s,r.id,!!pm]);var a=__fake24.db[s],i=a.findIndex(function(x){return x.id===r.id});a[i]=JSON.parse(JSON.stringify(r))};',Object.assign(ctx,{__fake24:_fake24}));
(async function(){
  const _k=ctx.LSP||vm.runInContext('LSP',ctx);
  const r0=await ctx.atcMigrateStartup();
  t('pornire: fara starea „pending” (nicio copie de siguranta) migrarea nu ruleaza', [String(r0),_fake24.scrieri.length].join(','), 'null,0');
  _ls24[_k+'atc_codes_024']='pending';vm.runInContext('_atcMigRan=false',ctx);
  const r1=await ctx.atcMigrateStartup();
  t('pornire: prima rulare scrie doar inregistrarile schimbate, cu pt(...,true) (marca de timp veche)', [r1.n,_fake24.scrieri.length,_fake24.scrieri.every(function(w){return w[2]}),_fake24.db.atb_consum[0]._modifiedAt].join(','), '7,7,true,2026-01-01T00:00:00.000Z');
  t('pornire: dupa o rulare care a schimbat ceva, starea ramane „pending” (se reincearca)', _ls24[_k+'atc_codes_024'], 'pending');
  const r2=await ctx.atcMigrateStartup();
  t('pornire: a doua rulare nu mai schimba nimic si inchide migrarea („done”)', [r2.n,_fake24.scrieri.length,_ls24[_k+'atc_codes_024']].join(','), '0,7,done|J01DD62,J01DI04,J01XX05,J05AX09');   // 1.0 D2: starea poarta lista codurilor acoperite (asteptare schimbata, declarat)
  t('pornire: dupa „done” nu mai ruleaza', String(await ctx.atcMigrateStartup()), 'null');
  t('pornire: mesajul (o singura data, la actualizare) numara codurile, inregistrarile si perechile; pastratele separat', ctx.atcMigNote(r1,false), 'Coduri ATC corectate dupa protocolul ECDC si indexul ATC/DDD al OMS: 8 coduri in 7 inregistrari (J01XX05 → J01XE01 (Nitrofurantoina), J01DD62 → J01DI54 (Ceftolozana+Tazobactam)). 2 coduri vechi pastrate: numele salvat arata alt medicament.');
  t('pornire: fara schimbari si fara pastrate, nicio fraza', ctx.atcMigNote({n:0,pastrate:0,perechi:{}},false), '');
  // checkUpgradeBackup: migrarea vine DUPA copia automata, si nu ruleaza daca copia esueaza
  const _cubSrc=fs.readFileSync(SRC+'init.js','utf8'),_ci=_cubSrc.indexOf('async function checkUpgradeBackup(');
  const _cub=_cubSrc.slice(_ci,_cubSrc.indexOf('\n}\n',_ci)+2);
  const _runCub=async function(copiaEsueaza){
    _fake24.db=_db24();_fake24.scrieri=[];delete _ls24[_k+'atc_codes_024'];_ls24[_k+'last_version']='0.23';
    vm.runInContext('_atcMigRan=false;var APP_VERSION="0.24";var __notice=null;function vCmp(a,b){var x=String(a).split(".").map(Number),y=String(b).split(".").map(Number);for(var i=0;i<Math.max(x.length,y.length);i++){var d=(x[i]||0)-(y[i]||0);if(d)return d}return 0}'+
      'async function _pruneAutoBackups(){return 0};function showOlderVersionNotice(){};function cfgForExport(){return Object.assign({},CFG)};   /* 0.25: config.js nu e in contextul principal */'+
      'function showUpgradeNotice(v,m){__notice=[v,m]};'+
      'var __pt0=pt;pt=async function(s,r,pm){if(s==="config"){if(__copiaEsueaza)throw new Error("disc plin");__fake24.scrieri.push(["config",r.id,true]);return}return __pt0(s,r,pm)};'+_cub,Object.assign(ctx,{__copiaEsueaza:copiaEsueaza}));
    await vm.runInContext('checkUpgradeBackup()',ctx);
    vm.runInContext('pt=__pt0',ctx);
    return {scrieri:_fake24.scrieri.map(function(w){return w[0]}),stare:_ls24[_k+'atc_codes_024']||null,notice:vm.runInContext('__notice',ctx)};
  };
  const u1=await _runCub(false);
  t('actualizare 0.23 -> 0.24: intai copia automata, apoi migrarea; numarul ajunge in mesajul de actualizare', [u1.scrieri[0],u1.scrieri.length,u1.notice&&u1.notice[1]&&u1.notice[1].n,u1.stare].join(','), 'config,8,7,pending');
  const u2=await _runCub(true);
  t('actualizare cu copia automata esuata: migrarea nu ruleaza, nimic scris, starea nu devine „pending”', [u2.scrieri.length,String(u2.stare),String(u2.notice)].join(','), '0,null,null');
  console.log('\n── Ceftarolina in lista cu avizare (0.24, a3): J01DI04 -> J01DI02, cu garda pe nume ──');
  // Protocolul ECDC PPS v6.1, Anexa 2: „Ceftaroline fosamil” J01DI02, „Cefiderocol” J01DI04.
  const _cfgSrc=fs.readFileSync(SRC+'config.js','utf8'),_sug=_cfgSrc.slice(_cfgSrc.indexOf('const _ATB_RESTRICTED_SUGGESTED='),_cfgSrc.indexOf('];',_cfgSrc.indexOf('const _ATB_RESTRICTED_SUGGESTED='))+2);
  t('lista sugerata: ceftarolina pe J01DI02, niciun J01DI04; tabelul ECDC din repo da J01DI02 ceftarolina si J01DI04 cefiderocol',
    [/\{atc:'J01DI02',name:'Ceftarolina'\}/.test(_sug),/J01DI04/.test(_sug),/ceftarol/i.test(_hwn.J01DI02),/cefideroc/i.test(_hwn.J01DI04)].join(','), 'true,false,true,true');
  t('atcCanon J01DI04: ceftarolina -> J01DI02; fara nume, „Cefiderocol” sau alt cod -> ramane; numele = codul vechi (avizare din lista) -> J01DI02',
    [_cc('J01DI04','Ceftarolina'),_cc('J01DI04','Ceftaroline fosamil'),_cc('J01DI04'),_cc('J01DI04','Cefiderocol'),_cc('J01DI04','J01DD01'),_cc('J01DI04','J01DI04')].join(','), 'J01DI02,J01DI02,J01DI04,J01DI04,J01DI04,J01DI02');
  ctx.CFG.custom_antibiotics=[{a:'J01DI04',n:'Cefiderocol',ddd:6,aw:'R'}];
  t('atcCanon J01DI04: cu cefiderocolul definit de spital ca antibiotic personalizat, numele = codul ramane al lui', _cc('J01DI04','J01DI04'), 'J01DI04');
  ctx.CFG.custom_antibiotics=[];vm.runInContext('_invalidateAtbCache()',ctx);
  t('importurile: J01DI04 dintr-un fisier ramane cefiderocol (nu primeste codul ceftarolinei)', [ctx._labAtcBest('J01DI04'),String(ctx._dddMatchATC('J01DI04')),ctx._labAtcBest('Ceftarolina')].join(','), ',null,J01DI02');
  ctx.CFG.atb_restricted=[{atc:'J01DI04',name:'Ceftarolina',approver:''}];
  t('lista cu avizare nemigrata: consumul de ceftarolina (J01DI02) e recunoscut ca restrictionat; avizarea salvata cu J01DI04 se numara la ea',
    [ctx._atbIsRestricted('J01DI02','Ceftarolina'),ctx.atcCanon('J01DI04','J01DI04')===ctx.atcCanon('J01DI02','Ceftarolina')].join(','), 'true,true');
  ctx.CFG.atb_restricted=[];
  const _dr=function(){return {config:{atb_restricted:[{atc:'J01DH02',name:'Meropenem',approver:'Dr A'},{atc:'J01DI04',name:'Ceftarolina',approver:''},{atc:'J01DI02',name:'Ceftarolina',approver:'Dr B'},{atc:'J01DI04',name:'Cefiderocol',approver:'Dr C'},{atc:'J01DH02',name:'Meropenem',approver:''}]},
    atb_approvals:[{id:'v1',atc:'J01DI04',atb_name:'J01DI04'},{id:'v2',atc:'J01DI04',atb_name:'Cefiderocol'}]}};
  const _d3=_dr(),_s3=ctx.migrateAtcCodes(_d3);
  t('migrare: lista cu avizare — ceftarolina J01DI04 unita cu cea de pe J01DI02 (avizantul pastrat), cefiderocolul ramane, dublura meropenemului nu se atinge',
    JSON.stringify(_d3.config.atb_restricted.map(function(x){return x.atc+' '+x.name+' '+x.approver})), JSON.stringify(['J01DH02 Meropenem Dr A','J01DI02 Ceftarolina Dr B','J01DI04 Cefiderocol Dr C','J01DH02 Meropenem ']));
  t('migrare: avizarea facuta din lista (atc si nume = J01DI04) trece pe J01DI02 cu numele din lista; cea cu numele cefiderocolului ramane',
    _d3.atb_approvals.map(function(x){return x.atc+' '+x.atb_name}).join('; '), 'J01DI02 Ceftarolina; J01DI04 Cefiderocol');
  t('migrare: numaratoarea (1 intrare rescrisa, 1 unita, 1 avizare; 2 pastrate) si mesajul', [_s3.cfg,_s3.cfgDup,_s3.n,_s3.pastrate].join(',')+' | '+ctx.atcMigNote(_s3,false),
    '1,1,1,2 | Coduri ATC corectate dupa protocolul ECDC si indexul ATC/DDD al OMS: 1 coduri in 1 inregistrari; 1 intrari in lista antibioticelor cu avizare, 1 unite cu o intrare existenta (J01DI04 → J01DI02 (Ceftarolina)). 2 coduri vechi pastrate: numele salvat arata alt medicament.');
  const _s3b=ctx.migrateAtcCodes(_d3);
  t('migrare idempotenta si pe lista cu avizare', [_s3b.n,_s3b.cfg,_s3b.cfgDup].join(','), '0,0,0');
  // pornirea: CFG.atb_restricted migrat si salvat; restaurarea si fisierul de sincronizare mapeaza si configurarea
  _ls24[_k+'atc_codes_024']='pending';vm.runInContext('_atcMigRan=false;var __saveCfg=0;saveCfg=async function(){__saveCfg++}',ctx);
  _fake24.db={};_fake24.scrieri=[];ctx.CFG.atb_restricted=[{atc:'J01DI04',name:'Ceftarolina',approver:'Dr X'}];
  const r5=await ctx.atcMigrateStartup();
  t('pornire: lista cu avizare din CFG migrata si salvata (saveCfg), starea ramane „pending” pana la o rulare fara schimbari',
    [ctx.CFG.atb_restricted[0].atc,vm.runInContext('__saveCfg',ctx),r5.cfg,_ls24[_k+'atc_codes_024']].join(','), 'J01DI02,1,1,pending');
  const r6=await ctx.atcMigrateStartup();
  t('pornire: a doua rulare inchide migrarea', [r6.cfg,_ls24[_k+'atc_codes_024']].join(','), '0,done|J01DD62,J01DI04,J01XX05,J05AX09');   // 1.0 D2 (declarat)
  ctx.CFG.atb_restricted=[];
  const _bk3=ctx.migrateBackupData({version:'0.23',config:[{hospital_name:'H',atb_restricted:[{atc:'J01DI04',name:'Ceftarolina',approver:''}]}]});
  t('restaurarea unui backup vechi mapeaza si lista cu avizare din configurare', _bk3.config[0].atb_restricted[0].atc, 'J01DI02');
  const _iMig3=_syncSrc.indexOf('migrateAtcCodes(d)'),_iCfg3=_syncSrc.indexOf('if(d.config){const cfg=_extractCfg(d.config)');
  t('sincronizarea mapeaza fisierul INAINTE de imbinarea configurarii (lista cu avizare se inlocuieste in bloc la merge)', _iMig3>_iFh&&_iMig3<_iCfg3&&_iCfg3>0, true);
  console.log('\n── DTR dupa notele b, c, e ale lui Kadri 2018 si moxifloxacina (0.24, b) ──');
  const _ev=function(l,g){var e=ctx.micDtrEval(_sx(l),g);return (e.evaluabil?'evaluabil':'neevaluabil')+(e.dtr?', DTR':'')};
  // Nota b, la ertapenem (Tabelul 1, randul „Carbapenems”): „Applicable for Enterobacteriaceae only.”
  t('nota b: ertapenemul e carbapenem doar la Enterobacterales (E. coli, Klebsiella ... Morganella), nu la Pseudomonas si Acinetobacter',
    ['ecoli','klebsiella','proteus','enterobact','citrobacter','serratia','morganella','pseudomonas','acinetobact'].map(function(g){return String(ctx.micDtrCat('Ertapenem',g))}).join(','), 'c,c,c,c,c,c,c,null,null');
  t('nota b: Pseudomonas cu ertapenem, ceftazidima, ciprofloxacina, toate R -> neevaluabil (niciun carbapenem aplicabil); la Klebsiella -> DTR',
    _ev([['Ertapenem','R'],['Ceftazidima','R'],['Ciprofloxacina','R']],'pseudomonas')+' | '+_ev([['Ertapenem','R'],['Ceftazidima','R'],['Ciprofloxacina','R']],'klebsiella'), 'neevaluabil | evaluabil, DTR');
  t('nota b: la Acinetobacter un S la ertapenem nu impiedica DTR', _ev([['Meropenem','R'],['Ertapenem','S'],['Cefepima','R'],['Levofloxacina','R']],'acinetobact'), 'evaluabil, DTR');
  // Nota c, la ceftriaxona, cefotaxima (randul „β-lactams”) si moxifloxacina (randul „Fluoroquinolones”): „Not applicable for P. aeruginosa.”
  t('nota c: ceftriaxona si cefotaxima nu conteaza la Pseudomonas, nici la poarta (Pseudomonas cu meropenem, ceftriaxona, ciprofloxacina -> neevaluabil)',
    [String(ctx.micDtrCat('Ceftriaxona','pseudomonas')),String(ctx.micDtrCat('Cefotaxima','pseudomonas')),String(ctx.micDtrCat('Ceftriaxona','ecoli'))].join(',')+' | '+_ev([['Meropenem','R'],['Ceftriaxona','R'],['Ciprofloxacina','R']],'pseudomonas'), 'null,null,b | neevaluabil');
  t('nota c: un S la cefotaxima nu impiedica DTR la Pseudomonas; la E. coli il impiedica', _ev([['Meropenem','R'],['Ceftazidima','R'],['Ciprofloxacina','R'],['Cefotaxima','S']],'pseudomonas')+' | '+_ev([['Meropenem','R'],['Ceftazidima','R'],['Ciprofloxacina','R'],['Cefotaxima','S']],'ecoli'), 'evaluabil, DTR | evaluabil');
  // Tabelul 1, randul „Fluoroquinolones”: „Ciprofloxacin, levofloxacin, moxifloxacin^c” (decizia 3: moxifloxacina, fara Pseudomonas)
  t('moxifloxacina e fluorochinolona (si „Moxifloxacin”), in afara de Pseudomonas', [String(ctx.micDtrCat('Moxifloxacina','klebsiella')),String(ctx.micDtrCat('Moxifloxacin','acinetobact')),String(ctx.micDtrCat('Moxifloxacina','pseudomonas'))].join(','), 'f,f,null');
  t('moxifloxacina: Klebsiella cu meropenem, ceftazidima, moxifloxacina R -> DTR; Pseudomonas -> neevaluabil (fara fluorochinolona aplicabila)', _ev([['Meropenem','R'],['Ceftazidima','R'],['Moxifloxacina','R']],'klebsiella')+' | '+_ev([['Meropenem','R'],['Ceftazidima','R'],['Moxifloxacina','R']],'pseudomonas'), 'evaluabil, DTR | neevaluabil');
  t('moxifloxacina: un S la ea impiedica DTR la Klebsiella, nu si la Pseudomonas', _ev([['Meropenem','R'],['Ceftazidima','R'],['Ciprofloxacina','R'],['Moxifloxacina','S']],'klebsiella')+' | '+_ev([['Meropenem','R'],['Ceftazidima','R'],['Ciprofloxacina','R'],['Moxifloxacina','S']],'pseudomonas'), 'evaluabil | evaluabil, DTR');
  // Nota e: „Intermediate or resistant to piperacillin-tazobactam and ampicillin-sulbactam (A. baumannii only) and intermediate or
  // resistant to aztreonam (not applicable for A. baumannii).”
  t('nota e: ampicilina-sulbactam (si „SAM”) e beta-lactamic de prima linie doar la Acinetobacter', [String(ctx.micDtrCat('Ampicilina+Sulbactam','acinetobact')),String(ctx.micDtrCat('Ampicillin/sulbactam','acinetobact')),String(ctx.micDtrCat('SAM','acinetobact')),String(ctx.micDtrCat('Ampicilina+Sulbactam','ecoli')),String(ctx.micDtrCat('Cefoperazona/sulbactam','acinetobact'))].join(','), 'b,b,b,null,null');
  t('nota e: un S la ampicilina-sulbactam impiedica DTR la Acinetobacter, nu si la E. coli', _ev([['Imipenem','R'],['Cefepima','R'],['Ciprofloxacina','R'],['Ampicilina+Sulbactam','S']],'acinetobact')+' | '+_ev([['Imipenem','R'],['Cefepima','R'],['Ciprofloxacina','R'],['Ampicilina+Sulbactam','S']],'ecoli'), 'evaluabil | evaluabil, DTR');
  t('nota e: aztreonamul nu se aplica la Acinetobacter (un S la el nu impiedica DTR); la Pseudomonas se aplica', [String(ctx.micDtrCat('Aztreonam','acinetobact')),String(ctx.micDtrCat('Aztreonam','pseudomonas'))].join(',')+' | '+_ev([['Imipenem','R'],['Ceftazidima','R'],['Levofloxacina','R'],['Aztreonam','S']],'acinetobact')+' | '+_ev([['Imipenem','R'],['Ceftazidima','R'],['Levofloxacina','R'],['Aztreonam','S']],'pseudomonas'), 'null,b | evaluabil, DTR | evaluabil');
  t('fara grup, micDtrCat ramane cea de dinainte de 0.24 (testele RO din 14.13): ertapenem c, ceftriaxona b, aztreonam b, moxifloxacina si ampicilina-sulbactam null',
    ['Ertapenem','Ceftriaxona','Aztreonam','Moxifloxacina','Ampicilina+Sulbactam'].map(function(n){return String(ctx.micDtrCat(n))}).join(','), 'c,b,b,null,null');
  // micAggregate trimite grupul: aceeasi tulpina Pseudomonas e DTR doar cu notele aplicate
  vm.runInContext('var __ga0=ga;ga=async function(s){return s==="lab_isolates"?__labDtr:[]}',Object.assign(ctx,{__labDtr:[
    {year:2026,organism:'Pseudomonas aeruginosa',_import_batch:'L1',susceptibility:[{atb_name:'Meropenem',result:'R'},{atb_name:'Ceftazidima',result:'R'},{atb_name:'Ciprofloxacina',result:'R'},{atb_name:'Cefotaxima',result:'S'}]},
    {year:2026,organism:'Pseudomonas aeruginosa',_import_batch:'L1',susceptibility:[{atb_name:'Ertapenem',result:'R'},{atb_name:'Ceftazidima',result:'R'},{atb_name:'Ciprofloxacina',result:'R'}]},
    {year:2026,organism:'Acinetobacter baumannii',_import_batch:'L1',susceptibility:[{atb_name:'Imipenem',result:'R'},{atb_name:'Cefepima',result:'R'},{atb_name:'Ciprofloxacina',result:'R'},{atb_name:'Ampicilina+Sulbactam',result:'S'}]}]}));
  const _ag=await ctx.micAggregate(2026);vm.runInContext('ga=__ga0',ctx);
  const _gG=function(k){var G=_ag.germeni.find(function(x){return x.cheie===k});return G?(G.dtr||0)+'/'+(G.dtrEval||0):'-'};
  t('raportul (micAggregate): Pseudomonas 1 DTR din 1 evaluabila (cefotaxima S nu conteaza; tulpina doar cu ertapenem nu se evalueaza); Acinetobacter 0 din 1 (ampicilina-sulbactam S)',
    _gG('pseudomonas')+' '+_gG('acinetobact'), '1/1 0/1');
  t('nota de metoda (RO si EN) spune notele b, c, e', ['ertapenemul conteaza doar la Enterobacterales','ampicilina-sulbactam e agent de prima linie doar la Acinetobacter','ertapenem counts only for Enterobacterales','ampicillin-sulbactam is a first-line agent only for Acinetobacter'].every(function(x){return _rmSrc.indexOf(x)>=0}), true);
  console.log('\n── Protectia datelor (0.25, punctul 0): analiza AI a consumului de antibiotice primeste consumul ──');
  {
    ctx.CFG.sections=[{id:'s1',name:'ATI',beds:10}];ctx.getTotalWeightedBeds=function(){return 10};
    if(typeof ctx._awareRec!=='function')ctx._awareRec=function(r){return ctx.atbAWaRe(r.atc)};
    if(typeof ctx._dddRec!=='function')ctx._dddRec=function(r){return 12.5};
    var _c={year:2026,month:3,atc:'J01DD04',atb_name:'Ceftriaxona',section:'s1',quantity_g:50,route:'P'};
    var _sa=ctx.anonymizeForAI({consumuri:[_c]});
    t('consum: campurile trimise = AI_SENT_FIELDS.atb', _sa.atb?Object.keys(_sa.atb[0]).join(','):'(lipsa)', ctx.AI_SENT_FIELDS.atb.join(','));
    var _pa=ctx.buildAIPrompt('atb',_sa);
    t('promptul analizei consumului contine substanta, codul ATC si gramele (pana la 0.24: nicio substanta)', /J01DD04/.test(_pa)&&/"quantity_g":50/.test(_pa)&&/Ceftriax/i.test(_pa), true);
    var _sr=ctx.anonymizeForAI({ia:[],au:[],de:[],bi:[],atb:[_c]});
    t('Raportul Anual (collectAllData are si `atb`) NU trimite consumul: cheia e doar `consumuri`', 'atb' in _sr, false);
    t('nota spune ce pleaca la consumul de antibiotice, in ambele limbi', ctx.aiDataNote(false).indexOf('consum de antibiotice')>=0&&ctx.aiDataNote(true).indexOf('antibiotic consumption')>=0, true);
    ctx.CFG.sections=[];
  }
  console.log('\n── Protectia datelor (0.25, punctul 1): numele spitalului nu pleaca la AI ──');
  {
    var _l0=ctx.CFG.lang;
    ctx.CFG.hospital_name='Spitalul Judetean Zeta';ctx.CFG.hospital_short='SJZ-77';ctx.CFG.hospital_code='RO-ZZ-991';
    ctx.CFG.sections=[{id:'s1',name:'ATI',beds:10}];ctx.CFG.waste_codes=[{id:'w1',code:'18 01 03*'}];ctx.getTotalWeightedBeds=function(){return 10};
    var _in={ia:[{month:1,section:'s1',iaam_category:'UTI-A',organism:'E. coli'}],au:[{month:1,section:'s1',probe_type:'p1',result:'neg'}],de:[{month:1,w1:3}],bi:[{month:1,type:'intrare',product_name:'P'}],omZile:1000,
      consumuri:[{month:1,atc:'J01DD04',atb_name:'Ceftriaxona',section:'s1',quantity_g:5}]};
    var _bad=[];
    ['ro','en'].forEach(function(L){ctx.CFG.lang=L;['annual','iaam','auto','deseuri','atb'].forEach(function(ty){
      var pr=ctx.buildAIPrompt(ty,ctx.anonymizeForAI(_in));
      if(/Zeta|SJZ-77|RO-ZZ-991/.test(pr))_bad.push(L+':'+ty);
      if(pr.indexOf(L==='en'?'CONTEXT: The hospital — ':'CONTEXT: Spitalul — ')<0)_bad.push(L+':'+ty+' (fara „'+(L==='en'?'The hospital':'Spitalul')+'”)');
    })});
    t('in cele cinci prompturi, in ambele limbi: nici numele, nici prescurtarea, nici codul spitalului; spitalul e numit „spitalul” / „the hospital”', _bad.join(' ')||'curat', 'curat');
    ctx.CFG.lang=_l0;delete ctx.CFG.hospital_name;delete ctx.CFG.hospital_short;delete ctx.CFG.hospital_code;ctx.CFG.sections=[];delete ctx.CFG.waste_codes;
  }
  console.log('\n── Protectia datelor (0.25, punctul 2): sectiile pleaca sub cod (specialitatea de salon ECDC PPS), numele se pun inapoi ──');
  {
    var _secs=[{id:'a',name:'ATI',beds:6},{id:'b',name:'Chirurgie generala',beds:30},{id:'c',name:'Ortopedie',beds:20},{id:'d',name:'Medicina interna',beds:40},
      {id:'e',name:'Cardiologie',beds:25},{id:'f',name:'Neonatologie',beds:10},{id:'g',name:'Pediatrie',beds:15},{id:'h',name:'Obstetrica-Ginecologie',beds:20},
      {id:'i',name:'UPU',beds:0},{id:'j',name:'Sectia A',beds:12},{id:'k',name:'Intensive Care Unit',beds:8},{id:'l',name:'ENT',beds:9}];
    var _m=ctx.aiSectionMap(_secs,null);
    t('din nume (RO si EN): ATI/ICU -> ICU, chirurgie/ortopedie/ENT -> SUR, medicina/cardiologie -> MED, neonatologie -> NEO, pediatrie -> PED, obstetrica -> GO, UPU si nerecunoscut -> OTH; numarul = ordinea alfabetica',
      ['a','k','b','l','c','e','d','f','g','h','i','j'].map(function(x){return _m.byId[x]}).join(','), 'ICU-1,ICU-2,SUR-1,SUR-2,SUR-3,MED-1,MED-2,NEO-1,PED-1,GO-1,OTH-2,OTH-1');
    var _ir={wards:[{code:'W9',name:'Sectia A',specialty:'GER'},{code:'W1',name:'Cardiologie',specialty:'ICU'}]};
    var _m2=ctx.aiSectionMap(_secs,_ir);
    t('specialitatea PPS (ultimul import HelicsWin) bate numele: „Sectia A” GER, „Cardiologie” ICU (a doua dupa ATI); sursa scrisa in tabel', [_m2.byId.j,_m2.byId.e,_m2.rows.find(function(r){return r.name==='Sectia A'}).src].join(','), 'GER-1,ICU-2,pps');
    t('o specialitate PPS care nu e in lista ECDC nu se foloseste (cade pe nume)', ctx.aiSectionMap([{id:'z',name:'Neurologie'}],{wards:[{code:'Z',name:'Neurologie',specialty:'FOO'}]}).byId.z, 'MED-1');
    ctx.CFG.sections=_secs;ctx.CFG.waste_codes=[];ctx.getTotalWeightedBeds=function(){return 1};
    var _sa2=ctx.anonymizeForAI({ia:[{month:1,section:'a'},{month:2,section:'Sectie stearsa'}],au:[{month:1,section:'a'}],consumuri:[{month:1,atc:'J01DD04',atb_name:'Ceftriaxona',section:'a',quantity_g:1}]},_m);
    t('acelasi cod pentru aceeasi sectie in toate blocurile unei cereri (IAAM, autocontrol, consum, lista sectiilor)',
      [_sa2.iaam[0].section,_sa2.autocontrol[0].section,_sa2.atb[0].section,_sa2.sections.find(function(x){return x.code==='ICU-1'})?'ICU-1':'-'].join(','), 'ICU-1,ICU-1,ICU-1,ICU-1');
    t('o sectie stearsa sau un text care nu e sectie nu pleaca cu numele: „?”', _sa2.iaam[1].section, '?');
    var _bad2=[],_l0=ctx.CFG.lang;
    ['ro','en'].forEach(function(L){ctx.CFG.lang=L;['annual','iaam','auto','deseuri','atb'].forEach(function(ty){
      var pr=ctx.buildAIPrompt(ty,ctx.anonymizeForAI({ia:[{month:1,section:'b'}],au:[{month:1,section:'c'}],de:[],bi:[],consumuri:[{month:1,atc:'J01DD04',section:'d'}]},_m));
      if(_secs.some(function(x){return new RegExp('(^|[^A-Za-z])'+x.name.replace(/[-]/g,'\\-')+'($|[^A-Za-z])').test(pr)}))_bad2.push(L+':'+ty)})});
    ctx.CFG.lang=_l0;
    t('niciun nume de sectie in cele cinci prompturi, in ambele limbi', _bad2.join(' ')||'curat', 'curat');
    t('numele inapoi doar pe cod intreg: ICU-1 da; ICU-12, XICU-1, ICU-1a nu; cratima ‑ si – acceptate; un cod pe care aplicatia nu l-a dat ramane',
      ctx.aiRestoreSections('ICU-1 are cele mai multe cazuri; ICU-12, XICU-1 si ICU-1a nu sunt coduri; ICU‑2 si SUR–1 da; MED-9 ramane. (ICU-1)',_m),
      'ATI are cele mai multe cazuri; ICU-12, XICU-1 si ICU-1a nu sunt coduri; Intensive Care Unit si Chirurgie generala da; MED-9 ramane. (ATI)');
    t('ICU-1 nu prinde inceputul lui ICU-10 cand exista ambele', ctx.aiRestoreSections('ICU-10 si ICU-1',{rows:[{code:'ICU-1'},{code:'ICU-10'}],byCode:{'ICU-1':'Unu','ICU-10':'Zece'}}), 'Zece si Unu');
    // callAIForReport: acelasi tabel pentru prompt si pentru raspuns; raspunsul vine cu numele puse inapoi
    var _sent=null,_aiPv0=ctx.aiPreview,_cA0=ctx.callAI;ctx.callAI=async function(pr){_sent=pr;return 'MED-1 si SUR-1'};ctx.aiPreview=async function(){return true};   // previzualizarea (punctul 5) are testul ei
    vm.runInContext('var __ga1=ga;ga=async function(s){return s==="pps"?[{type:"pps_ir",year:2025,_importedAt:"2025-05-01",ir:{wards:[{code:"W2",name:"ATI",specialty:"MED"}]}}]:[]}',ctx);
    var _ans=await ctx.callAIForReport('iaam',{ia:[{month:1,section:'a'}]});
    vm.runInContext('ga=__ga1',ctx);ctx.aiPreview=_aiPv0;ctx.callAI=_cA0;
    t('callAIForReport: specialitatea din ultimul import PPS ajunge in prompt (ATI = MED in HelicsWin -> MED-1), raspunsul vine cu numele', [/"section":"MED-1"/.test(_sent),/ATI/.test(_sent),_ans].join(' | '), 'true | false | ATI si Chirurgie generala');
    t('nota spune ca sectiile pleaca sub cod si ca numele se pun inapoi pe calculator, in ambele limbi', /Sectiile pleaca sub cod/.test(ctx.aiDataNote(false))&&/Wards are sent as codes/.test(ctx.aiDataNote(true)), true);
    ctx.CFG.sections=[];delete ctx.CFG.waste_codes;
  }
  console.log('\n── Protectia datelor (0.25, punctul 4): cheia API ramane pe calculator ──');
  {
    // config.js redefineste CFG, deci se incarca intr-un context separat (country + core.js + config.js), cu localStorage in memorie
    var _ls={};var c4={console,localStorage:{getItem:function(k){return k in _ls?_ls[k]:null},setItem:function(k,v){_ls[k]=String(v)},removeItem:function(k){delete _ls[k]}},
      document:{getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []}},navigator:{},crypto:require('crypto').webcrypto};
    c4.window=c4;vm.createContext(c4);
    ['country/'+ED+'.js','core.js','config.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c4,{filename:f})});
    var _lsp=vm.runInContext('LSP',c4);
    t('CFG implicit nu mai are cheia; CFG_LOCAL_ONLY = [ai_api_key]', ['ai_api_key' in vm.runInContext('CFG',c4),vm.runInContext('CFG_LOCAL_ONLY.join()',c4)].join(','), 'false,ai_api_key');
    vm.runInContext('CFG.ai_api_key="SK-TEST-123";CFG.ai_provider="gemini"',c4);
    var _ex=vm.runInContext('cfgForExport()',c4);
    t('cfgForExport (cei patru scriitori) nu contine cheia, dar contine restul (furnizorul)', ['ai_api_key' in _ex,_ex.ai_provider].join(','), 'false,gemini');
    var _m1=vm.runInContext('aiKeyMigrateFromCfg()',c4);
    t('pornire: cheia din CFG trece pe calculator si iese din CFG; a doua pornire nu mai face nimic', [JSON.stringify(_m1),_ls[_lsp+'ai_key'],'ai_api_key' in vm.runInContext('CFG',c4),String(vm.runInContext('aiKeyMigrateFromCfg()',c4))].join(' | '), '{"kept":false} | SK-TEST-123 | false | null');
    vm.runInContext('CFG.ai_api_key="SK-ALTA"',c4);
    t('o cheie deja locala nu se suprascrie (e a calculatorului); se spune in mesaj', [JSON.stringify(vm.runInContext('aiKeyMigrateFromCfg()',c4)),vm.runInContext('aiKey()',c4),/s-a pastrat cheia deja salvata aici/.test(vm.runInContext('aiKeyMovedNote({kept:true},false)',c4))].join(' | '), '{"kept":true} | SK-TEST-123 | true');
    vm.runInContext('CFG.ai_api_key=""',c4);
    t('o cheie goala doar dispare din CFG, fara mesaj', [JSON.stringify(vm.runInContext('aiKeyMigrateFromCfg()',c4)),vm.runInContext('aiKeyMovedNote({empty:true},false)',c4)===''].join(' | '), '{"empty":true} | true');
    var _imp=vm.runInContext('(function(){var a={hospital_name:"H",sections:[],ai_api_key:"SK-DIN-BACKUP"},b=[{hospital_name:"H",ai_api_key:"SK-X"}];var x=_extractCfg(a),y=_extractCfg(b);return [("ai_api_key" in x),("ai_api_key" in y),x.hospital_name].join(",")})()',c4);
    t('orice configurare importata (merge, restaurare, schimbarea fisierului, wizard: toate trec prin _extractCfg) pierde cheia', _imp, 'false,false,H');
    t('restaurarea vede cheia INAINTE de _extractCfg (cfgLocalOnlyIn pe _extractCfg0) si spune o data ca nu a preluat-o', [vm.runInContext('cfgLocalOnlyIn(_extractCfg0({hospital_name:"H",ai_api_key:"k"})).join()',c4),/nu a fost preluata/.test(vm.runInContext('aiKeyIgnoredNote(false)',c4)),/was not taken/.test(vm.runInContext('aiKeyIgnoredNote(true)',c4))].join(','), 'ai_api_key,true,true');
    t('mesajul mutarii spune ca copiile vechi o contin si ce e de facut (RO si EN)', /backup-urile exportate.*istoricul OneDrive.*cheie noua/.test(vm.runInContext('aiKeyMovedNote({kept:false},false)',c4))&&/exported backups.*history.*new key/.test(vm.runInContext('aiKeyMovedNote({kept:false},true)',c4)), true);
    // static: cei patru scriitori folosesc cfgForExport; nimic nu mai scrie config:CFG intr-un export; merge-ul protejeaza cheia
    var _src=fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).map(function(f){return fs.readFileSync(SRC+f,'utf8')}).join('\n');
    t('niciun export nu mai scrie config:CFG; cfgForExport apare in exact patru scriitori', [/config:CFG\s*,\s*\.\.\./.test(_src),(_src.match(/config:cfgForExport\(\)/g)||[]).length].join(','), 'false,4');
    t('merge-ul (sync.js) scoate cheia din configurarea venita din fisier', /protectedKeys=\['ai_api_key',/.test(fs.readFileSync(SRC+'sync.js','utf8')), true);
    t('cheia nu se mai citeste din CFG nicaieri (doar aiKey)', /CFG\.ai_api_key/.test(_src.replace(/function aiKeyMigrateFromCfg[\s\S]*?\n\}/,'')), false);
    var _l0=ctx.CFG_LOCAL_ONLY;ctx.CFG_LOCAL_ONLY=['ai_api_key'];
    t('nota AI (Configurare, FAQ, manual) spune ca cheia sta doar pe calculator, in ambele limbi', /Cheia API sta doar pe acest calculator/.test(ctx.aiDataNote(false))&&/kept only on this computer/.test(ctx.aiDataNote(true))&&!/ajunge in fisierul de sincronizare/.test(ctx.aiDataNote(false)), true);
    ctx.CFG_LOCAL_ONLY=_l0;
  }
  console.log('\n── Protectia datelor (0.25, punctul 5): previzualizarea inainte de trimitere ──');
  {
    var _cA=ctx.callAI,_pv=ctx.aiPreview,_sent5=[],_shown5=null;
    ctx.CFG.sections=[{id:'a',name:'ATI',beds:6}];ctx.CFG.waste_codes=[];ctx.getTotalWeightedBeds=function(){return 1};
    ctx.callAI=async function(pr){_sent5.push(pr);return 'ICU-1'};
    vm.runInContext('var __ga5=ga;ga=async function(){return []}',ctx);
    ctx.aiPreview=async function(pr,safe,map){_shown5={pr:pr,safe:safe,map:map};return false};
    var _err=null;try{await ctx.callAIForReport('iaam',{ia:[{month:1,section:'a'}]})}catch(e){_err=e}
    t('Anuleaza (sau X / Escape / click in afara): nimic nu pleaca, generatorul primeste aiCancel', [_sent5.length,!!(_err&&_err.aiCancel)].join(','), '0,true');
    ctx.aiPreview=async function(pr,safe,map){_shown5={pr:pr,safe:safe,map:map};return true};
    var _a5=await ctx.callAIForReport('iaam',{ia:[{month:1,section:'a'}]});
    t('Trimite: textul afisat e exact textul trimis; previzualizarea primeste si tabelul de coduri', [_sent5.length,_sent5[0]===_shown5.pr,_shown5.map.byCode['ICU-1'],_a5].join(','), '1,true,ATI,ATI');
    t('previzualizarea numara doar blocurile din textul trimis: Raportul Anual toate, analiza IAAM doar cazurile', JSON.stringify(ctx.aiPreviewCounts({iaam:[1,2],autocontrol:[],atb:[1]},'annual'))+' '+JSON.stringify(ctx.aiPreviewCounts({iaam:[1,2],autocontrol:[5]},'iaam')), '{"iaam":2,"autocontrol":0,"atb":1} {"iaam":2}');
    // controlul: textul fiecarui tip contine exact blocurile numarate (buildAIPrompt + AI_PROMPT_BLOCKS)
    var _sb=ctx.anonymizeForAI({ia:[{month:1,section:'a'}],au:[{month:1,section:'a'}],de:[{month:1}],bi:[{month:1}]});
    t('blocurile numarate = blocurile din prompt, pe fiecare tip', ['iaam','auto','deseuri','annual'].map(function(ty){var pr=ctx.buildAIPrompt(ty,_sb),k=Object.keys(ctx.aiPreviewCounts(_sb,ty));
      return ty+':'+['iaam','autocontrol','deseuri','biocide'].every(function(b){var inPr=pr.indexOf('"'+b+'"')>=0||(ty===({iaam:'iaam',autocontrol:'auto',deseuri:'deseuri'})[b]);return inPr===(k.indexOf(b)>=0)})}).join(','), 'iaam:true,auto:true,deseuri:true,annual:true');
    ctx.URL=URL;var _cps=fs.readFileSync(SRC+'config_page.js','utf8'),_api=_cps.indexOf('const AI_PROVIDERS={');vm.runInContext('var AI_PROVIDERS='+_cps.slice(_api+'const AI_PROVIDERS='.length,_cps.indexOf('\n};',_api)+2),ctx);
    var _h=[];['gemini','anthropic','openai','ollama','custom'].forEach(function(pv){ctx.CFG.ai_provider=pv;ctx.CFG.ai_endpoint='https://llm.spital.example/v1/chat';_h.push(ctx._aiHost())});
    t('adresa afisata e a furnizorului ales (Gemini, Anthropic, OpenAI, Ollama local, URL propriu)', _h.join(','), 'generativelanguage.googleapis.com,api.anthropic.com,api.openai.com,localhost:11434,llm.spital.example');
    t('cele cinci generatoare se opresc la Anuleaza (fara document), nu cad pe raportul fara AI', (fs.readFileSync(SRC+'ai.js','utf8').match(/catch\(e\)\{if\(e&&e\.aiCancel\)\{if\(typeof hideGen==='function'\)hideGen\(\);return\}/g)||[]).length, 5);
    delete ctx.CFG.ai_provider;delete ctx.CFG.ai_endpoint;ctx.callAI=_cA;ctx.aiPreview=_pv;vm.runInContext('ga=__ga5',ctx);ctx.CFG.sections=[];delete ctx.CFG.waste_codes;
  }
  console.log('\n── Protectia datelor (0.25, punctul 6): cheia Gemini in antet, nu in adresa ──');
  {
    var _fe=ctx.fetch,_ak=ctx.aiKey,_req6=[];
    ctx.aiKey=function(){return 'CHEIE-TEST-123'};
    ctx.fetch=async function(u,o){_req6.push({u:u,o:o});return {ok:true,json:async function(){return {candidates:[{content:{parts:[{text:'ok'}]}}]}},text:async function(){return ''}}};
    ctx.CFG.ai_provider='gemini';ctx.CFG.ai_model='gemini-2.0-flash';
    var _r6=await ctx.callAI('text');
    t('Gemini: adresa fara cheie, cheia in antetul x-goog-api-key (documentatia Gemini API, Authentication)', [_r6,_req6.length,_req6[0].u.indexOf('CHEIE-TEST-123')<0&&_req6[0].u.indexOf('key=')<0,_req6[0].o.headers['x-goog-api-key']].join(','), 'ok,1,true,CHEIE-TEST-123');
    t('adresa Gemini e endpoint-ul modelului, neschimbat', _req6[0].u, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent');
    ctx.fetch=_fe;ctx.aiKey=_ak;delete ctx.CFG.ai_provider;delete ctx.CFG.ai_model;
  }
  console.log('\n── Protectia datelor (0.26, punctul 1): FO si statusul HVB, implicitele din profilul de tara ──');
  {
    var _ls1={};var c1={console,localStorage:{getItem:function(k){return k in _ls1?_ls1[k]:null},setItem:function(k,v){_ls1[k]=String(v)},removeItem:function(k){delete _ls1[k]}},
      document:{getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []}},navigator:{},crypto:require('crypto').webcrypto};
    c1.window=c1;vm.createContext(c1);
    ['country/'+ED+'.js','core.js','config.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c1,{filename:f})});
    var _dpExp=('false,false');
    t('profilul de tara: COUNTRY.dataProtection (RO pornit/pornit, EU oprit/oprit)', vm.runInContext('[COUNTRY.dataProtection.useFoNumber,COUNTRY.dataProtection.recordHbvStatus].join()',c1), _dpExp);
    t('CFG implicit nu are dp_use_fo / dp_hbv (nimic nu se scrie la pornire)', vm.runInContext('["dp_use_fo" in CFG,"dp_hbv" in CFG].join()',c1), 'false,false');
    t('configurare fara cheile noi = implicitul editiei', vm.runInContext('[dpUseFo(),dpHbv()].join()',c1), _dpExp);
    // o configurare salvata de o versiune veche (Object.assign ca in loadCfg) nu aduce cheile, deci comportamentul ramane
    vm.runInContext('Object.assign(CFG,{hospital_name:"X",sections:[]})',c1);
    t('dupa loadCfg cu o configurare veche: tot implicitul', vm.runInContext('[dpUseFo(),dpHbv()].join()',c1), _dpExp);
    vm.runInContext('CFG.dp_use_fo=false;CFG.dp_hbv=true',c1);
    t('alegerea spitalului bate implicitul (FO oprit, HVB pornit)', vm.runInContext('[dpUseFo(),dpHbv()].join()',c1), 'false,true');
    vm.runInContext('CFG.dp_use_fo=true;CFG.dp_hbv=false',c1);
    t('si invers (FO pornit, HVB oprit)', vm.runInContext('[dpUseFo(),dpHbv()].join()',c1), 'true,false');
    vm.runInContext('CFG.dp_use_fo="";delete CFG.dp_hbv',c1);
    t('o valoare care nu e bool nu conteaza: implicitul', vm.runInContext('[dpUseFo(),dpHbv()].join()',c1), _dpExp);
    t('cheile pleaca la sincronizare: nu sunt in CFG_LOCAL_ONLY', vm.runInContext('CFG_LOCAL_ONLY.some(function(k){return /^dp_/.test(k)})',c1), false);
    var _syn=fs.readFileSync(SRC+'sync.js','utf8'),_pk=_syn.slice(_syn.indexOf('const protectedKeys='),_syn.indexOf('];',_syn.indexOf('const protectedKeys=')));
    t('cheile se sincronizeaza: nu sunt in protectedKeys', /dp_/.test(_pk), false);
    // profilul fara cheia dataProtection (un profil de tara vechi): comportamentul v14.0
    vm.runInContext('delete COUNTRY.dataProtection;delete CFG.dp_use_fo;delete CFG.dp_hbv',c1);
    t('profil fara dataProtection: pornit / pornit (ca v14.0)', vm.runInContext('[dpUseFo(),dpHbv()].join()',c1), 'true,true');
  }
  console.log('\n── Numarul FO dupa bifa (0.26, punctul 3): fisa, contactii, lista, focarele, documentele, registrul Excel, avizarile ──');
  {
    // coloanele (c1 = contextul de la punctul 1: profil + core + config)
    vm.runInContext('CFG.dp_use_fo=true',c1);
    t('FO pornit: dpFoCols si dpFoWidths nu schimba nimic', vm.runInContext('dpFoCols(["a","FO","b"],1).join()+"|"+dpFoWidths([1500,1100,2000],1).join()',c1), 'a,FO,b|1500,1100,2000');
    vm.runInContext('CFG.dp_use_fo=false',c1);
    t('FO oprit: coloana iese din antet si din rand', vm.runInContext('dpFoCols(["a","FO","b"],1).join()+"|"+dpFoCols(["Nr.","Sectia","Nr. FOCG","Varsta"],2).join()',c1), 'a,b|Nr.,Sectia,Varsta');
    t('FO oprit: latimile Word ramase acopera aceeasi latime de pagina', vm.runInContext('[dpFoWidths([1500,1100,2000,1300,2126,1000],1),dpFoWidths([1700,1500,1500,1500,2826],1)].map(function(w){return w.length+":"+w.reduce(function(s,v){return s+v},0)}).join()',c1), '5:9026,4:9026');
    delete c1.CFG.dp_use_fo;
    // fiecare loc care ARATA numarul FO e conditionat de bifa; exceptii: salvarea (pastreaza valoarea veche) si duplicarea (o goleste)
    var _foSrc={'iaam.js':0,'focare.js':0,'rapoarte.js':0,'consum_atb.js':0},_foBad=[];
    Object.keys(_foSrc).forEach(function(f){var L=fs.readFileSync(SRC+f,'utf8').split('\n');L.forEach(function(l,i){
      if(!/fo_number|\bc\.fo\b|\ba\.fo\b|\br\.fo\b|f-av-fo|f-fon|class="cfo"/.test(l))return;_foSrc[f]++;
      if(/dpUseFo\(\)|_foOn|dpFoCols/.test(l+(L[i-1]||'')))return;
      if(/d\.fo_number=v\('f-fon'\)|fo:v\('f-av-fo'\)|_iaamDraft\.fo_number=''|foEl=|rec\.fo=/.test(l))return;
      _foBad.push(f+':'+(i+1))})});
    t('fiecare afisare a numarului FO trece prin dpUseFo (iaam, focare, rapoarte, avizari)', JSON.stringify(_foBad), '[]');
    t('si scanarea chiar le vede (locurile cu FO din cele patru fisiere)', Object.keys(_foSrc).map(function(f){return _foSrc[f]>0}).join(), 'true,true,true,true');
    t('salvarea fisei: FO se citeste doar cand campul exista (altfel ramane valoarea veche)', /if\(_el\('f-fon'\)\)d\.fo_number=v\('f-fon'\)/.test(fs.readFileSync(SRC+'iaam.js','utf8')), true);
    // focarele, randate in contextul principal
    var _dpU0=ctx.dpUseFo,_fc=[{id:'c1',patient:'AB',fo_number:'98765',section:'',germeni:[]}];
    ctx.dpUseFo=function(){return true};
    var _fOn=ctx._focDetail({id:'f1',name:'x',actions:[]},_fc);
    ctx.dpUseFo=function(){return false};
    var _fOff=ctx._focDetail({id:'f1',name:'x',actions:[]},_fc);
    t('focar, FO pornit: coloana si valoarea', /<th>Nr\. FO<\/th>/.test(_fOn)&&_fOn.indexOf('98765')>=0, true);
    t('focar, FO oprit: nici coloana, nici valoarea; acelasi numar de celule in antet si pe rand', [/Nr\. FO/.test(_fOff),_fOff.indexOf('98765')>=0,(_fOff.match(/<thead>.*?<\/thead>/)[0].match(/<th>/g)||[]).length===(_fOff.match(/<tbody><tr>.*?<\/tr>/)[0].match(/<td/g)||[]).length].join(), 'false,false,true');
    // manualul: cu FO oprit nu mai numeste numarul FO la fisa si la avizari; cu FO pornit spune unde se opreste
    var _mt=function(L,id){var l0=ctx.CFG.lang;ctx.CFG.lang=L;try{var x=ctx.manApply(ctx.MAN_SECTIONS,L).find(function(s){return s.id===id})[L];return x.lead+' '+x.b}finally{ctx.CFG.lang=l0}};
    [true,false].forEach(function(on){
      ctx.dpUseFo=function(){return on};
      t('manual, FO '+(on?'pornit':'oprit')+': suprapunerile se aplica toate', JSON.stringify(ctx.manOverlayCheck()), '[]');
      t('manual, FO '+(on?'pornit':'oprit')+': fisa IAAM si avizarile '+(on?'numesc':'nu numesc')+' numarul FO', [/nr\. FO/.test(_mt('ro','iaam')),/record no\./.test(_mt('en','iaam')),/nr\. FO/.test(_mt('ro','consum')),/record no\./.test(_mt('en','consum'))].join(), [on,on,on,on].join());
      t('manual, FO '+(on?'pornit':'oprit')+': trimiterea la cardul Protectia datelor '+(on?'apare':'lipseste'), [/Protectia datelor/.test(_mt('ro','iaam')),/Data protection/.test(_mt('en','iaam'))].join(), [on,on].join());
    });
    ctx.dpUseFo=_dpU0;
  }
  console.log('\n── Statusul vaccinal HVB dupa bifa (0.26, punctul 4): formularul expunerii, contoarele si constatarile, manualul ──');
  {
    vm.runInContext(fs.readFileSync(SRC+'aes.js','utf8'),ctx,{filename:'aes.js'});
    var _ga0=ctx.ga,_dpH0=ctx.dpHbv,_aesEv=[{kind:'event',year:2026,cod:'A1',status_vacc:'nevaccinat',vacc_initiata:'2026-03-01',vacc_finalizata:''},
      {kind:'event',year:2026,cod:'A2',status_vacc:'completa'},{kind:'fig2',year:2026}];
    ctx.ga=async function(st){return st==='aes_events'?_aesEv:[]};
    var _gha0=ctx.getHospitalActivity,_goz0=ctx.getOmZileForPeriod;ctx.getHospitalActivity=async function(){return {months:[]}};ctx.getOmZileForPeriod=async function(){return null};
    var _hap0=ctx.haPeriod;ctx.haPeriod=async function(){return {none:true,months:[],missing:[],label:''}};   // rata pe lunile cu zile-pacient (23.12.2026)
    ctx.dpHbv=function(){return true};
    var _uOn=await ctx.aesUnitSheet(2026),_cOn=ctx._aesConstatari(_uOn).map(function(x){return x.t+' '+x.f}).join(' | ');
    ctx.dpHbv=function(){return false};
    var _uOff=await ctx.aesUnitSheet(2026),_cOff=ctx._aesConstatari(_uOff).map(function(x){return x.t+' '+x.f}).join(' | ');
    t('HVB pornit: contoarele numara (neprotejati 1, schema nefinalizata 1)', [_uOn.neprotejati,_uOn.schemaNeterminata].join(), '1,1');
    t('HVB pornit: constatarile despre personalul neprotejat si schema apar', /nevaccinat|not vaccinated/.test(_cOn)&&/schema de vaccinare|vaccination scheme/.test(_cOn), true);
    t('HVB oprit: contoarele LIPSESC (nu sunt 0)', ['neprotejati' in _uOff,'schemaNeterminata' in _uOff].join(), 'false,false');
    t('HVB oprit: restul contoarelor e acelasi', JSON.stringify(Object.assign({},_uOn,{neprotejati:undefined,schemaNeterminata:undefined}))===JSON.stringify(_uOff), true);
    t('HVB oprit: nicio constatare despre HVB sau schema', /HVB|HBV|nevaccinat|not vaccinated|schema de vaccinare|vaccination scheme/.test(_cOff), false);
    var _aesSrc=fs.readFileSync(SRC+'aes.js','utf8');
    t('formularul: randul HVB si explicatia sunt sub dpHbv()', /\(dpHbv\(\)\?'<div class="fr"><div class="fg"><label>'\+\(isEN\?'HBV vaccination status'/.test(_aesSrc)&&/'<\/span><\/div>':''\)\+/.test(_aesSrc), true);
    t('salvarea: fara campul HVB in formular raman valorile vechi (citit inainte de primul await)', _aesSrc.indexOf("var hbvForm=!!document.getElementById('f-aes-statvacc')")>=0&&_aesSrc.indexOf("var hbvForm")<_aesSrc.indexOf("_editCheckConflict('aes_events',id)")&&/if\(!hbvForm\)\{\['status_vacc','vacc_initiata','vacc_finalizata'\]/.test(_aesSrc), true);
    // manualul, in ambele stari
    var _mt4=function(L,id){var l0=ctx.CFG.lang;ctx.CFG.lang=L;try{var x=ctx.manApply(ctx.MAN_SECTIONS,L).find(function(s){return s.id===id})[L];return x.lead+' '+x.b}finally{ctx.CFG.lang=l0}};
    [true,false].forEach(function(on){
      ctx.dpHbv=function(){return on};
      t('manual, HVB '+(on?'pornit':'oprit')+': suprapunerile se aplica toate', JSON.stringify(ctx.manOverlayCheck()), '[]');
      var ro=_mt4('ro','aes')+' '+_mt4('ro','gdpr'),en=_mt4('en','aes')+' '+_mt4('en','gdpr');
      t('manual, HVB '+(on?'pornit':'oprit')+': AES si „Date personale” '+(on?'descriu':'nu mai descriu')+' statusul HVB', [/statusul vaccinal HVB|Statusul vaccinal HVB|neprotejat HVB/.test(ro),/HBV vaccination status|Hepatitis B vaccination status|against HBV/.test(en)].join(), [on,on].join());
      if(!on)t('manual, HVB oprit: spune ca nu se tine nicio data de sanatate despre angajati', /nicio data de sanatate despre angajati/.test(_mt4('ro','aes'))&&/no health data about employees/.test(_mt4('en','aes')), true);
    });
    ctx.ga=_ga0;ctx.dpHbv=_dpH0;ctx.getHospitalActivity=_gha0;ctx.getOmZileForPeriod=_goz0;ctx.haPeriod=_hap0;
  }
  console.log('\n── Pagina „Securitate si date” (0.26, punctul 5): scrisa la afisare din functii, in ambele limbi si in ambele stari ──');
  {
    vm.runInContext(fs.readFileSync(SRC+'ajutor.js','utf8'),ctx,{filename:'ajutor.js'});
    // 0.30 - pagina citeste setarea verificarii versiunii (init.js) si textele de licenta (licenses.js)
    vm.runInContext(fs.readFileSync(SRC+'licenses.js','utf8').replace(/^const LIB_LICENSES=/m,'var LIB_LICENSES=').replace(/^const MDB_BUNDLE_LICENSES=/m,'var MDB_BUNDLE_LICENSES='),ctx,{filename:'licenses.js'});
    vm.runInContext(fs.readFileSync(SRC+'init.js','utf8').match(/function updateCheckAuto\(\)\{[^}]*\}/)[0],ctx);
    var _cf5=fs.readFileSync(SRC+'config.js','utf8');
    var _ap0=ctx.APP_VERSION,_lo0=ctx.CFG_LOCAL_ONLY;
    vm.runInContext(_cf5.match(/(?:const|var) APP_VERSION=[^;]+;/)[0].replace(/^const /,'var '),ctx);
    vm.runInContext(_cf5.match(/(?:const|var) CFG_LOCAL_ONLY=[^;]+;/)[0].replace(/^const /,'var '),ctx);
    // bibliotecile: din adresele scripturilor din index.html, aceleasi pe care le citeste pagina la afisare. Din 0.30 sunt in fisier
    // (src/lib, build.js), deci lista din retea e goala; functiile raman, ca un script din retea pus la loc sa apara pe pagina.
    var _srcs=(fs.readFileSync(path.join(SRC,'..','index.html'),'utf8').match(/<script src="(https?:[^"]+)"/g)||[]).map(function(x){return x.slice(13,-1)});
    var _libs=ctx.secCdnLibs(_srcs);
    t('0.30: index.html nu mai incarca niciun script din retea, iar secCdnLibs da lista goala', _srcs.length+' '+JSON.stringify(_libs), '0 []');
    t('0.30: fiecare <script src> din index.html e un fisier din src/ (lib/ sau js/)', (fs.readFileSync(path.join(SRC,'..','index.html'),'utf8').match(/<script src="([^"]+)"/g)||[]).every(function(x){var f=x.slice(13,-1);return /^(lib|js)\//.test(f)&&fs.existsSync(path.join(SRC,'..',f))}), true);
    // filtrul de gazda, pe adresele CDN folosite pana la 0.29: din fisierul descarcat (file://, gazda goala) si de pe un server local
    // raman toate cinci (asa ar aparea pe pagina un script din retea adaugat din greseala)
    var _cdn029=['https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/chartjs-plugin-annotation/3.0.1/chartjs-plugin-annotation.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/FileSaver.js/2.0.5/FileSaver.min.js','https://unpkg.com/docx@8.5.0/build/index.umd.js','https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'];
    var _five='Chart.js 4.4.1, chartjs-plugin-annotation 3.0.1, FileSaver.js 2.0.5, docx 8.5.0, SheetJS (xlsx) 0.20.3';
    t('secCdnLibs recunoaste adresele CDN de pana la 0.29, cu versiuni', ctx.secCdnLibs(_cdn029).map(function(l){return l.n+' '+l.v}).join(', '), _five);
    var _mix=_cdn029.concat(['http://localhost:3456/sw.js','file:///C:/spital/index.html','blob:null/1']);
    ['','localhost:3456'].forEach(function(h){
      t('secExternalSrcs, gazda '+JSON.stringify(h)+': cele cinci biblioteci, fara adresele paginii', ctx.secCdnLibs(ctx.secExternalSrcs(_mix,h)).map(function(l){return l.n+' '+l.v}).join(', '), _five);
    });
    t('secExternalSrcs: un script de pe gazda paginii nu e biblioteca din retea', JSON.stringify(ctx.secExternalSrcs(['https://cdnjs.cloudflare.com/ajax/libs/x/1.0/x.js','https://cdnjs.cloudflare.com/y.js'],'cdnjs.cloudflare.com')), '[]');
    var _pg=function(L,fo,hbv,prov){var l0=ctx.CFG.lang,p0=ctx.CFG.ai_provider,u0=ctx.dpUseFo,h0=ctx.dpHbv;ctx.CFG.lang=L;ctx.CFG.ai_provider=prov||'';
      ctx.dpUseFo=function(){return fo};ctx.dpHbv=function(){return hbv};var el={innerHTML:''};
      try{ctx.rSecuritate(el);return el.innerHTML}finally{ctx.CFG.lang=l0;ctx.CFG.ai_provider=p0;ctx.dpUseFo=u0;ctx.dpHbv=h0}};
    ['ro','en'].forEach(function(L){
      var on=_pg(L,true,true),off=_pg(L,false,false),E=L==='en';
      t(L+': noua sectiuni, numerotate 1-9 (0.30: a noua, Licente)', (on.match(/<div class="pn" id="sec-\d"/g)||[]).length+' '+[1,2,3,4,5,6,7,8,9].every(function(n){return on.indexOf('id="sec-'+n+'"')>=0}), '9 true');
      t(L+': nota AI e chiar aiDataNote, iar fraza despre cheie e aiKeyWhere', on.indexOf(ctx.aiDataNote(E))>=0&&on.indexOf(ctx.aiKeyWhere(E))>=0, true);
      t(L+': fiecare camp trimis la AI (AI_SENT_FIELDS) apare cu eticheta lui', Object.keys(ctx.AI_SENT_FIELDS).every(function(k){return ctx.AI_SENT_FIELDS[k].every(function(f){return on.indexOf(ctx.AI_FIELD_LABELS[L][f])>=0})}), true);
      t(L+': nota importului de laborator e labDataProtectionNote', on.indexOf(ctx.labDataProtectionNote(E))>=0, true);
      t(L+': FO pornit / oprit — textul urmeaza bifa', [E?/the medical record number \(of the case/.test(on):/numarul foii de observatie \(al cazului/.test(on), E?/no medical record number \(the box is off/.test(off):/fara numarul foii de observatie \(bifa e oprita/.test(off)].join(), 'true,true');
      t(L+': HVB pornit / oprit — textul urmeaza bifa', [E?/hepatitis B vaccination status of the exposed person/.test(on):/statusul vaccinal HVB al persoanei expuse/.test(on), E?/no hepatitis B vaccination status \(the box is off/.test(off):/fara statusul vaccinal HVB \(bifa e oprita/.test(off), /persoanei expuse si datele|exposed person and the start/.test(off)].join(), 'true,true,false');
      t(L+': temeiul HVB dupa editie (Directiva 2010/32/UE in EU, Ord. 1101/2016 in RO)', (/2010\/32\/(UE|EU)/.test(on)), true);
      t(L+': ICD si auditul FO numite explicit, independente de bifa', (E?/CDI register<\/strong>: initials, age, sex and the registration number/:/Registrul ICD<\/strong>: initiale, varsta, sex si numarul de inregistrare/).test(off)&&(E?/Medical record audit/:/Auditul FO/).test(off), true);
      t(L+': stergerea spune ce ramane (0.27 punctul 1: doar identificatorul, felul, anul si campurile interne; copiile pastreaza continutul); resetul (0.27 punctul 4) sterge si cheia AI, jurnalul, legaturile', (E?/only its identifier, kind and year and the internal fields stay/:/raman doar identificatorul, felul si anul ei si campurile interne/).test(on)&&(E?/Copies made before the deletion keep the content until they are replaced/:/Copiile facute inainte de stergere pastreaza continutul pana sunt inlocuite/).test(on)&&!(E?/stays whole in the database/:/ramane intreaga in baza/).test(on)&&(E?/deletes everything the application keeps in this browser: the database, the AI key, the local activity log/:/sterge tot ce tine aplicatia in acest browser: baza, cheia AI, jurnalul local/).test(on)&&!(E?/but not the AI key/:/dar nu si cheia AI/).test(on), true);
      t(L+': fara furnizor AI — „nu pleaca nimic”; cu furnizor — numele si adresa lui', (E?/no provider is set/:/nu e setat niciun furnizor/).test(on)&&(function(){var g=_pg(L,true,true,'gemini');return /generativelanguage\.googleapis\.com/.test(g)&&/Google Gemini/.test(g)})(), true);
      t(L+': sursa — legatura spre repo-ul public (0.44 P3, sourceUrl completat; pana la 0.43 „se publica la 1.0”)', ((E?/source code: <a href="https:\/\/github\.com\/crstefan-lab\/eu-ipc-manager"/:/codul sursa: <a href="https:\/\/github\.com\/crstefan-lab\/eu-ipc-manager"/).test(on)), true);
      t(L+': trimitere la cardul Protectia datelor prin _goCfgDP (nu onclick cu „tab”)', /onclick="_goCfgDP\(\);return false"/.test(on)&&!/onclick="[^"]*tab/i.test(on), true);
      t(L+': versiunea si baza din profil', on.indexOf(ctx.APP_VERSION)>=0&&on.indexOf(ctx.COUNTRY.app.dbName)>=0, true);
    });
    var _ajS=fs.readFileSync(SRC+'ajutor.js','utf8'),_uiS=fs.readFileSync(SRC+'ui.js','utf8'),_cpS=fs.readFileSync(SRC+'config_page.js','utf8');
    t('ruta si titlul paginii (ui.js), fara intrare in meniu', /case'securitate':return rSecuritate\(el\)/.test(_uiS)&&/securitate:'pt_securitate'/.test(_uiS)&&!/data-p(age)?="securitate"/.test(fs.readFileSync(path.join(SRC,'..','index.html'),'utf8')), true);
    t('legaturi: butonul din Ajutor, Despre si cardul cfg-dp, toate prin _goSecuritate', (_ajS.match(/onclick="_goSecuritate\(\)/g)||[]).length>=2&&/onclick="_goSecuritate\(\);return false"/.test(_cpS), true);
    ctx.APP_VERSION=_ap0;ctx.CFG_LOCAL_ONLY=_lo0;
  }
  console.log('\n── „Scrie autorului” (0.26, punctul 6): un mailto din profil, nimic automat ──');
  {
    var _ap6=ctx.APP_VERSION;vm.runInContext(fs.readFileSync(SRC+'config.js','utf8').match(/(?:const|var) APP_VERSION=[^;]+;/)[0].replace(/^const /,'var '),ctx);
    var _m6=ctx.authorMailto();
    t('adresa e COUNTRY.app.contactEmail, subiectul = numele aplicatiei + versiunea', _m6, 'mailto:'+ctx.COUNTRY.app.contactEmail+'?subject='+encodeURIComponent(ctx.COUNTRY.app.name+' '+ctx.APP_VERSION));
    t('contactEmail exista in country/eu.js (0.40 M7: singura editie)', /contactEmail:\s*'[^']+@[^']+'/.test(fs.readFileSync(SRC+'country/eu.js','utf8')), true);
    var _aj6=fs.readFileSync(SRC+'ajutor.js','utf8');
    t('butonul din Ajutor e un link mailto (fara cerere de retea, fara trimitere automata)', /<a class="btn bo(?: ajt-tdnone)?" href="'\+esc\(authorMailto\(\)\)\+'"/.test(_aj6)&&!/authorMailto\(\)[^\n]*(fetch|sendBeacon|XMLHttpRequest)/.test(_aj6), true);
    t('pagina Securitate il numeste la „Ce nu pleaca niciodata”', /Scrie autorului”\) doar deschid programul de e-mail/.test(_aj6)&&/Write to the author”\) only open your email program/.test(_aj6), true);   // 1.0 G0-e (M-D 19): „email” in engleza
    ctx.APP_VERSION=_ap6;
  }
  console.log('\n── Restaurarea si migrarile scriu cu marcile pastrate (0.27, punctul 0) ──');
  {
    // corpul unei functii, de la declaratie pana la urmatoarea declaratie de nivel superior
    var _fnBody=function(src,name){var i=src.indexOf(name);if(i<0)return '';var j=src.slice(i+1).search(/\n(async )?function /);return j<0?src.slice(i):src.slice(i,i+1+j)};
    var _ptFara=function(b){return (b.replace(/^\s*\/\/.*$/mg,'').match(/\bpt\((?:[^()\n]|\([^()\n]*\))*\)/g)||[]).filter(function(x){return !/,true\)$/.test(x)})};
    [['backup.js','function impAll('],['wizard.js','async function wizSkipImport('],['sync.js','async function migrateAttachmentsToDisk(']].forEach(function(f){
      var b=_fnBody(fs.readFileSync(SRC+f[0],'utf8'),f[1]);
      var _n=(b.replace(/^\s*\/\/.*$/mg,'').match(/\bpt\(/g)||[]).length;
      t(f[0]+' '+f[1].replace(/^(async )?function /,'').replace('(','')+': fiecare pt() ('+_n+') scrie cu marcile pastrate (pt(...,true))', b.length>0&&_n>0?JSON.stringify(_ptFara(b)):'functia sau apelurile lipsesc', '[]');
    });
  }
  console.log('\n── Inregistrarea stearsa isi pierde continutul (0.27, punctul 1) ──');
  {
    var _core1=fs.readFileSync(SRC+'core.js','utf8');
    vm.runInContext(_core1.match(/function tombstone\(rec\)\{[\s\S]*?\n\}\n/)[0],ctx);
    var _r1={id:'iaa_1',kind:'event',year:2026,patient_initials:'AB',fo_number:'123',germeni:[{name:'K. pneumoniae'}],_createdAt:'t0',_createdBy:'A',_modifiedAt:'t1',_modifiedBy:'B',_import_batch:'lot',_parentName:'Raport',_isTemplate:false,_fromIR:true,_appVersion:'0.26'};
    var _c1=JSON.stringify(_r1),_t1=ctx.tombstone(_r1);
    t('tombstone: pastreaza id, kind, year si toate campurile „_”', Object.keys(_t1).sort().join(','), '_appVersion,_createdAt,_createdBy,_fromIR,_import_batch,_isTemplate,_modifiedAt,_modifiedBy,_parentName,id,kind,year');
    t('tombstone: continutul dispare (initiale, FO, germeni)', ['patient_initials','fo_number','germeni'].some(function(k){return k in _t1}), false);
    t('tombstone: functie pura (nu modifica inregistrarea primita)', JSON.stringify(_r1)===_c1, true);
    t('tombstone: fara kind/year (store fara ele) — doar id si „_”', JSON.stringify(ctx.tombstone({id:'x',name:'Y',_modifiedAt:'t'})), '{"id":"x","_modifiedAt":"t"}');
    t('tombstone: intrare invalida -> {}', JSON.stringify([ctx.tombstone(null),ctx.tombstone('x')]), '[{},{}]');
    var _dl1=(_core1.match(/async function dl\(s,id,undo\)\{[\s\S]*?\n\}/)||[''])[0];
    t('dl(): goleste inregistrarea INAINTE de marcaj (toate stergerile trec pe aici: delRec, _cfgWipeStore, labDeleteBatch, PPS la reimport)', /if\(rec\)\{rec=tombstone\(rec\);rec\._deleted=true;/.test(_dl1), true);
    var _setDel=[];['src/js/'].forEach(function(){fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).forEach(function(f){if(/\._deleted\s*=\s*true/.test(fs.readFileSync(SRC+f,'utf8')))_setDel.push(f)})});
    t('marcajul de stergere se pune intr-un singur loc (core.js, dl)', _setDel.join(','), 'core.js');
    // inventarul campurilor interne pe datele demo: un camp intern nou cade testul si se adauga constient,
    // dupa ce se verifica ca nu poarta continut (decizia A a userului, 09.10.2026)
    var _inv={};['demo_data.json','demo_data_en.json'].forEach(function(f){var d=JSON.parse(fs.readFileSync(path.join(SRC,'..','..','dev-tools',f),'utf8'));
      Object.keys(d).forEach(function(st){if(!Array.isArray(d[st]))return;d[st].forEach(function(r){if(r&&typeof r==='object')Object.keys(r).forEach(function(k){if(k.charAt(0)==='_')_inv[k]=1})})})});
    t('campurile „_” din datele demo (ro si en) sunt exact cele cunoscute', Object.keys(_inv).sort().join(','), '_createdAt,_fromIR,_import_batch,_importedAt,_isTemplate,_parentName,_sourceFile');
    // 0.31 - _fromIR, _importedAt, _sourceFile: importul HelicsWin din demo-ul englezesc (IR sintetic, dev-tools/demo/pps_ir.js), scrise ca de
    // processPpsMdb; nu poarta continut: un marcaj, o marca de timp si numele fisierului importat (in demo „PPS_2026_synthetic_demo”).
  }
  console.log('\n── O salvare a utilizatorului nu poarta marcajul de stergere (0.27, punctul 2) ──');
  {
    var _pt2=(fs.readFileSync(SRC+'core.js','utf8').match(/async function pt\(s,i,preserveMeta\)\{[\s\S]*?\n\}/)||[''])[0];
    t('pt() fara preserveMeta scoate _deleted, _deletedAt, _deletedBy (inainte de marcile noi)', /if\(!preserveMeta\)\{[\s\S]*?delete i\._deleted;delete i\._deletedAt;delete i\._deletedBy;[\s\S]*?i\._modifiedAt=/.test(_pt2), true);
    t('pt() cu preserveMeta nu atinge marcajul (dl, merge, migrari, restaurari)', (_pt2.match(/delete i\._deleted;/g)||[]).length===1&&/if\(!preserveMeta\)\{[^}]*delete i\._deleted/.test(_pt2), true);
    // cele patru dialoguri care copiaza campurile „_” din inregistrarea veche (gaAll) — de aici venea defectul
    var _cp2=[['calendar.js',/gaAll\('deadlines'\)/],['icd.js',/gaAll\('icd_cases'\)/],['pps.js',/gaAll\('pps'\)/],['aes.js',/gaAll\('aes_events'\)/]].filter(function(x){return x[1].test(fs.readFileSync(SRC+x[0],'utf8'))}).map(function(x){return x[0]});
    t('dialogurile care copiaza „_” din inregistrarea veche sunt cele cunoscute (termene, ICD, PPS, AES Figura 2/3)', _cp2.join(','), 'calendar.js,icd.js,pps.js,aes.js');
  }
  console.log('\n── Golirea inregistrarilor sterse inainte de 0.27 (0.27, punctul 3): pornire, fisier, backup ──');
  {
    var TZ3='2026-01-02T10:00:00.000Z';
    var _dz3=function(){return {version:'0.26',config:{_deleted:true,hospital_name:'X'},
      iaam:[{id:'i1',year:2026,patient_initials:'AB',fo_number:'1',_deleted:true,_deletedAt:TZ3,_deletedBy:'B',_modifiedAt:TZ3,_modifiedBy:'B',_createdAt:'t0'},
            {id:'i2',year:2026,patient_initials:'CD',_modifiedAt:TZ3},
            {id:'i3',year:2026,_deleted:true,_modifiedAt:TZ3}],
      bi:[{id:'b1',product_name:'P',attachments:{f:[{name:'a.pdf'}]},_deleted:true,_modifiedAt:TZ3}],
      lab_isolates:[{id:'l1',organism:'E. coli',_import_batch:'lot',_deleted:true,_modifiedAt:TZ3},null,'x']}};
    var _xz3=_dz3(),_sz3=ctx.emptyDeletedRecords(_xz3);
    t('emptyDeletedRecords: golite doar cele sterse care mai au continut, pe store (si cheile scurte ale backup-urilor vechi)', JSON.stringify({n:_sz3.n,pe:_sz3.peStore}), JSON.stringify({n:3,pe:{iaam:1,bi:1,lab_isolates:1}}));
    t('… inregistrarea golita: id, year si „_” (marcile de timp neschimbate)', JSON.stringify(_xz3.iaam[0]), JSON.stringify({id:'i1',year:2026,_deleted:true,_deletedAt:TZ3,_deletedBy:'B',_modifiedAt:TZ3,_modifiedBy:'B',_createdAt:'t0'}));
    t('… inregistrarile active, cele deja goale, configurarea si elementele care nu sunt obiecte raman neatinse', JSON.stringify([_xz3.iaam[1],_xz3.iaam[2],_xz3.config,_xz3.lab_isolates[1],_xz3.lab_isolates[2]]), JSON.stringify([_dz3().iaam[1],_dz3().iaam[2],_dz3().config,null,'x']));
    t('… lotul de import ramane pe izolatul golit', JSON.stringify(_xz3.lab_isolates[0]), JSON.stringify({id:'l1',_import_batch:'lot',_deleted:true,_modifiedAt:TZ3}));
    t('… idempotenta: a doua rulare nu mai gaseste nimic', ctx.emptyDeletedRecords(_xz3).n, 0);
    t('… intoarce inregistrarile de scris (store, inregistrare)', JSON.stringify(_sz3.recs.map(function(x){return x[0]+':'+x[1].id})), '["iaam:i1","bi:b1","lab_isolates:l1"]');
    var _bdz3=_dz3();_bdz3.lab_isolates=_bdz3.lab_isolates.slice(0,1);var _mz3=ctx.migrateBackupData(_bdz3);
    t('restaurarea (migrateBackupData) goleste inregistrarile sterse din backup', [Object.keys(_mz3.iaam[0]).indexOf('patient_initials'),Object.keys(_mz3.bi[0]).indexOf('attachments')].join(), '-1,-1');
    t('nota din mesajul de actualizare: nimic la 0, singular si plural, RO si EN', JSON.stringify([ctx.tombMigNote({n:0},false),ctx.tombMigNote(null,true),ctx.tombMigNote({n:1},false),ctx.tombMigNote({n:7},false),ctx.tombMigNote({n:1},true),ctx.tombMigNote({n:7},true)]),
      JSON.stringify(['','','1 inregistrare stearsa mai demult nu mai pastreaza continutul.','7 inregistrari sterse mai demult nu mai pastreaza continutul.','1 record deleted earlier no longer keeps its content.','7 records deleted earlier no longer keep their content.']));
    var _bkz3=fs.readFileSync(SRC+'backup.js','utf8'),_inz3=fs.readFileSync(SRC+'init.js','utf8'),_syz3=fs.readFileSync(SRC+'sync.js','utf8');
    var _tmz3=(_bkz3.match(/async function tombMigrateStartup\(\)\{[\s\S]*?\n\}/)||[''])[0];
    t('pornire: scrie cu pt(...,true), fara marca noua; „done” doar cand nu mai gaseste nimic', /await pt\(st\.recs\[i\]\[0\],st\.recs\[i\]\[1\],true\)/.test(_tmz3)&&/if\(!st\.n\)_tombMigState\('done'\)/.test(_tmz3), true);
    var _cuz3=(_inz3.match(/async function checkUpgradeBackup\(\)\{[\s\S]*?\n\}/)||[''])[0];
    t('pornire: „pending” DUPA ce copia automata s-a salvat, iar numarul ajunge in mesajul de actualizare', _cuz3.indexOf("_tombMigState('pending')")>_cuz3.indexOf("await pt('config',{id:'_auto_backup_'")&&_cuz3.indexOf("_auto_backup_")>0&&/showUpgradeNotice\(lastVer,_atc,_tomb(,_seed(,_ddd)?)?\)/.test(_cuz3), true);   // 0.40 M4: + _seed; 1.0 D1: + _ddd (declarat)
    t('pornire: reincercarea la fiecare pornire, INAINTE de prima randare', _inz3.indexOf('var _tombR=await tombMigrateStartup()')>0&&_inz3.indexOf('var _tombR=await tombMigrateStartup()')<_inz3.indexOf("try{await render()}catch(e){console.error('Prima randare"), true);
    var _ihz3=(_syz3.match(/async function _importFromHandle\([\s\S]*?\/\/ ── Smart Merge ──/)||[''])[0];
    t('fisierul de sincronizare: golit la citire, inainte de merge', /emptyDeletedRecords\(d\)/.test(_ihz3), true);
    var _pgz3=function(L){var l0=ctx.CFG.lang;ctx.CFG.lang=L;var el={innerHTML:''};try{ctx.rSecuritate(el);return el.innerHTML}finally{ctx.CFG.lang=l0}};
    ['ro','en'].forEach(function(L){var h=_pgz3(L),E=L==='en';
      t(L+': pagina spune golirea de la pornire si la citire, versiunea veche care pune la loc copia, copiile pana sunt inlocuite', [
        (E?/are emptied the same way at the first start of version 0\.27, after the automatic copy made at the update/:/se golesc la fel la prima pornire a versiunii 0\.27, dupa copia automata de la actualizare/).test(h),
        (E?/emptied when it is read/:/se goleste la citire/).test(h),
        (E?/still runs a version older than 0\.27, it can put the full copy/:/ruleaza inca o versiune mai veche decat 0\.27, el poate pune la loc/).test(h),
        (E?/older synchronisation files/:/fisierele de sincronizare mai vechi/).test(h)&&(E?/including the one made at the update to 0\.27/:/inclusiv cea facuta la actualizarea la 0\.27/).test(h),
        !(E?/still keep their content/:/isi pastreaza inca continutul/).test(h)].join(), 'true,true,true,true,true');
    });
  }
  console.log('\n── Resetul complet (0.27, punctul 4): tot ce tine aplicatia in browser, nimic din afara lui ──');
  {
    var _cp4=fs.readFileSync(SRC+'config_page.js','utf8'),_co4=fs.readFileSync(SRC+'core.js','utf8'),_sy4=fs.readFileSync(SRC+'sync.js','utf8');
    var _fr4=(_cp4.match(/async function fullReset\(\)\{[\s\S]*?\n\}/)||[''])[0];
    t('opreste sondajul si scrierea amanata si uita legaturile INAINTE de stergere', _fr4.indexOf('stopSyncPoll()')>0&&_fr4.indexOf('clearTimeout(_syncTimer)')>0&&_fr4.indexOf('_fileHandle=null')>0&&_fr4.indexOf('_fileHandle=null')<_fr4.indexOf('_idbDelete('), true);
    t('asteapta stergerea ambelor baze: datele si legaturile spre fisier/folder (COUNTRY.app.fileHandleDbName)', /await Promise\.all\(\[_idbDelete\(DB,blocat\),_idbDelete\(COUNTRY\.app\.fileHandleDbName,blocat\)\]\)/.test(_fr4)&&_fr4.indexOf('location.reload()')>_fr4.indexOf('await Promise.all'), true);
    t('sterge toate cheile editiei (prefixul LSP) din localStorage si sessionStorage, nu o lista de mana', /_lsWipe\(localStorage\);_lsWipe\(sessionStorage\)/.test(_fr4)&&/k\.indexOf\(LSP\)===0/.test(_cp4), true);
    t('o fereastra mai veche care blocheaza: se spune, se asteapta (onblocked)', /r\.onblocked=function\(\)\{if\(onBlocked\)onBlocked\(name\)\}/.test(_cp4)&&/Close it; the reset finishes as soon as it is closed/.test(_fr4), true);
    t('conexiunile la baza si la legaturi se inchid singure la o cerere de stergere (doar newVersion===null)', /function _dbCloseOnDelete\(d\)\{d\.onversionchange=function\(e\)\{if\(e\.newVersion===null\)\{try\{d\.close\(\)\}/.test(_co4)&&/r\.onsuccess=\(\)=>\{_dbCloseOnDelete\(r\.result\);ok\(r\.result\)\}/.test(_co4)&&/_dbCloseOnDelete\(r\.result\);ok\(r\.result\)/.test(_sy4), true);
    // _lsWipe pe un Storage simulat: sterge doar prefixul editiei
    vm.runInContext(_cp4.match(/var LS_LEGACY_KEYS=[^\n]*/)[0]+'\n'+_cp4.match(/function _lsWipe\(st\)\{[^\n]*/)[0],ctx);
    // orice acces la localStorage / sessionStorage foloseste prefixul editiei (altfel resetul nu-l sterge si editiile isi citesc cheile)
    var _fara4=[];fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).forEach(function(f){fs.readFileSync(SRC+f,'utf8').split('\n').forEach(function(l,i){
      var m=l.match(/(localStorage|sessionStorage)\.(getItem|setItem|removeItem)\(([^,)]*)/g);if(!m)return;
      m.forEach(function(x){var arg=x.replace(/^[^(]*\(/,'');if(!/^LSP\+|^_SB_GRP_KEY$|^k$/.test(arg.trim()))_fara4.push(f+':'+(i+1)+' '+arg)})})});
    t('fiecare cheie de localStorage/sessionStorage e sub prefixul editiei (LSP+...)', JSON.stringify(_fara4), '[]');
    var _P4=vm.runInContext('LSP',ctx),_Q4=_P4==='ipcm_'?'cpiaam_':'ipcm_';
    var _st4=(function(){var o={};o[_P4+'ai_key']='k';o[_P4+'activity']='[]';o[_P4+'expl_x']='1';o[_Q4+'ai_key']='alta editie';o['altceva']='z';o['iaam_last_section']='s_1';var ks=function(){return Object.keys(o)};
      return {get length(){return ks().length},key:function(i){return ks()[i]},removeItem:function(k){delete o[k]},_o:o}})();
    var _n4=ctx._lsWipe(_st4);
    t('_lsWipe: sterge cheile cu prefixul editiei (3) si cheia veche fara prefix (iaam_last_section), lasa alta editie si alte chei', _n4+' '+Object.keys(_st4._o).sort().join(','), '4 '+['altceva',_Q4+'ai_key'].sort().join(','));
    // pagina „Securitate si date” citeaza butonul cu eticheta de pe ecran, in ambele limbi (verificarea 0.27)
    var _bt4=_cp4.match(/onclick="fullReset\(\)"[^>]*>'\+ico\('refresh-cw'\)\+'([^<]+)<\/button>':'<button[^>]*onclick="fullReset\(\)"[^>]*>'\+ico\('refresh-cw'\)\+'([^<]+)<\/button>/)||[];
    var _aj4=fs.readFileSync(SRC+'ajutor.js','utf8');
    t('Securitate si date: resetul citat cu eticheta butonului (EN / RO)', [_bt4[1],_bt4[2],_aj4.indexOf('E(\'“'+_bt4[1]+'” deletes everything')>0,_aj4.indexOf('\',\'„'+_bt4[2]+'” sterge tot ce')>0].join(' | '), 'Delete all application data | Sterge toate datele aplicatiei | true | true');
  }
  console.log('\n── Profilul de tara (0.28, punctul 1): schema, citirea (cpv), validarea, fisierul ──');
  {
    var c8={console};c8.window=c8;vm.createContext(c8);
    ['country/'+ED+'.js','profile.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c8,{filename:f})});
    vm.runInContext('globalThis.COUNTRY=COUNTRY;var CFG={lang:"en"}',c8);
    var R8=function(x){return vm.runInContext(x,c8)};
    // 0.41 (P8): testul „profileOn() e mereu adevarat” a iesit cu functia (o singura editie, cu profil)
    t('fara profil: cpv = COUNTRY (getter-ele EU dau limba interfetei)', R8('cpv("authorities.publicHealthDir")===COUNTRY.authorities.publicHealthDir&&cpv("regulations.mainOrder")===COUNTRY.regulations.mainOrder'), true);
    t('fara profil: listele sunt goale', R8('profileList("reports").length+profileList("benchmarks").length'), 0);
    R8('CFG.country_profile={"authorities.publicHealthDir":"  RPHA  ","regulations.mainOrder":"","reports":[{name:"X",frequency:"annual"}]}');
    t('cu profil: valoarea completata bate COUNTRY (taiata la capete); un camp gol cade pe COUNTRY',
      R8('[cpv("authorities.publicHealthDir")==="RPHA",cpv("regulations.mainOrder")===COUNTRY.regulations.mainOrder,profileList("reports").length].join()'), 'true,true,'+((1)));
    R8('CFG.country_profile=["nu e obiect"]');
    t('un profil stricat in CFG (lista) e ignorat', R8('profileActive()===null&&cpv("authorities.publicHealthDir")===COUNTRY.authorities.publicHealthDir'), true);
    R8('delete CFG.country_profile');
    // schema: fiecare camp are eticheta si locul in ambele limbi; cheile sunt unice; campurile scalare din COUNTRY exista acolo
    var _sch8=JSON.parse(R8('JSON.stringify(PROFILE_SCHEMA.map(function(g){return g.fields.map(function(f){return {k:f.key,t:f.type,l:f.label,w:f.where,it:(f.item||[]).map(function(x){return x.label})}})}).reduce(function(a,b){return a.concat(b)},[]))'));
    var _bad8=_sch8.filter(function(f){return !(f.l&&f.l.length===2&&f.l[0]&&f.l[1]&&f.w&&f.w.length===2&&f.w[0]&&f.w[1])||f.it.some(function(l){return !(l&&l.length===2&&l[0]&&l[1])})}).map(function(f){return f.k});
    t('schema: eticheta si „unde apare” in ambele limbi la fiecare camp (si la coloanele listelor)', JSON.stringify(_bad8), '[]');
    var _k8=_sch8.map(function(f){return f.k});
    t('schema: cheile sunt unice', _k8.length===new Set(_k8).size, true);
    // Campurile scalare care nu sunt meta.* se citesc din COUNTRY cand profilul nu le da: trebuie sa existe acolo.
    var _lips8=_k8.filter(function(k){var f=_sch8.filter(function(x){return x.k===k})[0];return !/^meta\./.test(k)&&['list','strlist'].indexOf(f.t)<0&&vm.runInContext('_countryPath('+JSON.stringify(k)+')',c8)===undefined});
    t('schema: campurile scalare exista in COUNTRY (fara profil se citeste de acolo)', JSON.stringify(_lips8), '[]');
    // Indicatorii profilului = exact cei cu cititor (bmKey in rapoartele Word) si exista in BENCHMARKS-ul de baza (editia EU scoate
    // patru dintre ei, ca sa nu compare cu o cifra romaneasca: tocmai pe aceia ii poate da profilul).
    var _bmr8={};fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).forEach(function(f){(fs.readFileSync(SRC+f,'utf8').match(/(?:bmKey:\[|bmVal\(|bmRef(?:Line|Text|Paras)\()'[a-z_]+','[a-z_0-9]+'/g)||[]).forEach(function(m){var x=m.match(/'([a-z_]+)','([a-z_0-9]+)'/);_bmr8[x[1]+'.'+x[2]]=1})});
    // 0.42 (E1, D7): media UE/SEE ESAC-Net are cititor, dar nu e nationala: BM_EU_ONLY (profile.js), in afara profilului
    t('schema: indicatorii de referinta = cei cititi in rapoarte (bmKey), plus valorile europene declarate (BM_EU_ONLY)', JSON.stringify(Object.keys(_bmr8).sort()), JSON.stringify(R8('PROFILE_BM_KEYS').concat(R8('BM_EU_ONLY')).slice().sort()));
    t('schema: valorile europene (BM_EU_ONLY) nu sunt in profil', R8('BM_EU_ONLY').filter(function(k){return R8('PROFILE_BM_KEYS').indexOf(k)>=0}).length, 0);
    var c8b={console};c8b.window=c8b;vm.createContext(c8b);
    // 0.40 M7: country/ro.js a iesit; BENCHMARKS-ul de baza = benchmarks.js inainte sa scoata editia ce nu are (methods.benchmarks gol)
    vm.runInContext(fs.readFileSync(SRC+'country/eu.js','utf8')+';COUNTRY.methods=Object.assign({},COUNTRY.methods,{benchmarks:[]})',c8b,{filename:'country/eu.js'});
    vm.runInContext(fs.readFileSync(SRC+'benchmarks.js','utf8'),c8b,{filename:'benchmarks.js'});
    t('schema: cei 9 indicatori exista in BENCHMARKS-ul de baza', JSON.stringify(R8('PROFILE_BM_KEYS').filter(function(k){var p=k.split('.');return !vm.runInContext('!!(BENCHMARKS['+JSON.stringify(p[0])+']&&BENCHMARKS['+JSON.stringify(p[0])+']['+JSON.stringify(p[1])+'])',c8b)})), '[]');
    t('schema: frecventele profilului au cheie in Calendar', R8('Object.keys(PROFILE_FREQ).map(function(k){return PROFILE_FREQ[k]}).join()'), 'saptamanal,lunar,trimestrial,anual');
    // validarea
    var _ok8={'meta.country':'SK','meta.name':'Slovakia (test)','meta.date':'2026-10-10','authorities.publicHealthDir':'RÚVZ','authorities.publicHealth':'ÚVZ SR',
      'regulations.mainOrder':'Decree 553/2007','outbreak.minCases':4,'dataProtection.useFoNumber':true,'currency':'EUR','glossaryRemove':[' X ',''],
      'reports':[{name:'Monthly HAI report',recipient:'RÚVZ',frequency:'monthly',day:5},{name:'Annual report',frequency:'annual',day:31,month:1,notes:'a\r\nb'}],
      'benchmarks':[{indicator:'iaam.rate_per_1000',value:2.5,unit:'‰',source:'ÚVZ 2024',comparator:'max'}],
      'glossaryAdd':[{abbr:'ÚVZ',name:'Public Health Authority of the Slovak Republic',category:'Organizatii'}],_modifiedAt:'2026-10-10T08:00:00.000Z'};
    c8._p8=_ok8;
    var _v8=R8('profileValidate(_p8,true)');
    t('validare: un profil corect trece; textele taiate, randurile goale din liste scoase, CRLF -> LF, marca pastrata',
      [_v8.ok,_v8.errors.length,JSON.stringify(_v8.profile.glossaryRemove),JSON.stringify(_v8.profile.reports[1].notes),_v8.profile._modifiedAt].join(' | '), 'true | 0 | ["X"] | "a\\nb" | 2026-10-10T08:00:00.000Z');
    var _e8=function(patch){var o=JSON.parse(JSON.stringify(_ok8));Object.keys(patch).forEach(function(k){if(patch[k]===undefined)delete o[k];else o[k]=patch[k]});c8._p8=o;var v=R8('profileValidate(_p8,true)');return v.ok?'ok':v.errors.join(' / ')};
    t('validare: cheie necunoscuta (importul se refuza intreg)', _e8({'authorities.ministry':'MoH'}), 'Unknown key: authorities.ministry');
    t('validare: tip gresit (numar in loc de text)', _e8({'regulations.mainOrder':553}), 'Main regulation (short): wrong type');
    t('validare: text prea lung', _e8({'meta.name':'x'.repeat(81)}), 'Profile name: too long');
    t('validare: codul tarii (2 majuscule)', _e8({'meta.country':'sk'}), 'Country (ISO code, 2 letters): wrong format');
    t('validare: data AAAA-LL-ZZ', _e8({'meta.date':'10.10.2026'}), 'Date: wrong format');
    t('validare: pragul de focar 2-10, intreg', [_e8({'outbreak.minCases':11}),_e8({'outbreak.minCases':3.5}),_e8({'outbreak.minCases':'4'})].join(' / '), 'Outbreak threshold (cases): out of range / Outbreak threshold (cases): wrong type / Outbreak threshold (cases): wrong type');
    t('validare: bifa e boolean', _e8({'dataProtection.recordHbvStatus':'da'}), 'Hepatitis B vaccination status at exposures (default): wrong type');
    t('validare: frecventa necunoscuta', _e8({reports:[{name:'A',frequency:'daily'}]}), 'Reports, row 1 (frequency): unknown value');
    t('validare: camp obligatoriu gol', _e8({reports:[{name:' ',frequency:'monthly'}]}), 'Reports, row 1 (name): required field empty');
    t('validare: coloana necunoscuta intr-un rand', _e8({reports:[{name:'A',frequency:'monthly',deadline:'5'}]}), 'Reports, row 1 (deadline): unknown field');
    t('validare: ziua saptamanii 1-7 la raportarile saptamanale', _e8({reports:[{name:'A',frequency:'weekly',day:8}]}), 'Reports, row 1 (day): the weekday is 1-7');
    t('validare: luna doar la raportarile anuale', _e8({reports:[{name:'A',frequency:'quarterly',month:3}]}), 'Reports, row 1 (month): the month is given only for annual reports');
    t('validare: aceeasi raportare de doua ori (nume, fara majuscule)', _e8({reports:[{name:'A',frequency:'monthly'},{name:'a',frequency:'annual'}]}), 'Reports, row 2 (name): duplicate value');
    t('validare: acelasi indicator de doua ori', _e8({benchmarks:[{indicator:'iaam.mdr_percent',value:60},{indicator:'iaam.mdr_percent',value:65}]}), 'Reference values, row 2 (indicator): duplicate value');
    t('validare: indicator fara cititor (in afara PROFILE_BM_KEYS)', _e8({benchmarks:[{indicator:'iaam.focare_per_year',value:7}]}), 'Reference values, row 1 (indicator): unknown value');
    t('validare: valoarea de referinta e numar', _e8({benchmarks:[{indicator:'iaam.mdr_percent',value:'60%'}]}), 'Reference values, row 1 (value): wrong type');
    t('validare: categoria glosarului din lista aplicatiei', _e8({glossaryAdd:[{abbr:'A',name:'B',category:'Legi'}]}), 'Abbreviations to add, row 1 (category): unknown value');
    t('validare: mesajele in romana', (function(){c8._p8={'meta.country':'sk',x:1};return R8('profileValidate(_p8,false).errors.join(" / ")')})(), 'Tara (cod ISO, 2 litere): format gresit / Cheie necunoscuta: x');
    t('validare: nu e obiect', R8('[profileValidate(null,true).ok,profileValidate([],true).ok,profileValidate("x",true).ok].join()'), 'false,false,false');
    // fisierul: export -> text -> citire da acelasi profil (fara marca de sincronizare, care e a calculatorului)
    c8._p8=_v8.profile;
    var _f8=R8('JSON.stringify(profileExportObj(_p8),null,2)'),_x8=JSON.parse(_f8);
    t('export: format, schema, profilul fara _modifiedAt', [_x8.format,_x8.schema,'_modifiedAt' in _x8.profile,Object.keys(_x8).join()].join(' | '), 'IPCM-country-profile | 2 | false | format,schema,profile');   // 0.40 M2: schema 2 (sectiunea methods)
    c8._f8=_f8;var _r8=R8('profileParseFile(_f8,true)');
    var _exp8=JSON.parse(JSON.stringify(_v8.profile));delete _exp8._modifiedAt;
    t('export -> citire: acelasi profil', _r8.ok&&JSON.stringify(_r8.profile)===JSON.stringify(_exp8), true);
    var _pf8=function(txt){c8._f8=txt;var v=R8('profileParseFile(_f8,true)');return v.ok?'ok':v.errors.join(' / ')};
    t('citire: nu e JSON', _pf8('{nu'), 'The file is not valid JSON.');
    t('citire: alt fel de fisier (un backup)', _pf8(JSON.stringify({version:'0.27',data:{}})), 'This is not a country profile file.');
    t('citire: schema mai noua decat aplicatia', _pf8(JSON.stringify({format:'IPCM-country-profile',schema:3,profile:{}})), 'The profile was written by a newer version of the application (schema 3).');
    t('citire: un fisier cu schema 1 (inainte de 0.40) se citeste in continuare', _pf8(JSON.stringify({format:'IPCM-country-profile',schema:1,profile:{'meta.country':'XX'}})), 'ok');
    t('citire: cheie in plus langa profil', _pf8(JSON.stringify({format:'IPCM-country-profile',schema:1,profile:{},config:{}})), 'Unknown key: config');
    t('citire: profilul din fisier trece prin aceeasi validare', _pf8(JSON.stringify({format:'IPCM-country-profile',schema:1,profile:{'outbreak.minCases':1}})), 'Outbreak threshold (cases): out of range');
    t('numele fisierului: prefixul editiei + tara (XX fara cod)', R8('profileFileName({"meta.country":"SK"})+" "+profileFileName({})'), (('IPCM'))+'_profile_SK.json '+(('IPCM'))+'_profile_XX.json');
  }
  console.log('\n── Profilul de tara (0.28, punctul 2): cititorii trec prin cpv; ce aplica profilul; fara profil nimic nu se schimba ──');
  {
    // Nimeni nu mai citeste direct din COUNTRY o cheie din schema. Raman, numarate: semintele de configurare (config.js), CUR la
    // incarcare si rezerva lui _curRefresh (core.js), sursele de la incarcare din benchmarks.js (peste ele, _bmApply), referintele
    // itemilor de audit scrise la incarcare (audituri.js; la afisare _audRef). Sabloanele RO din calendar.js au iesit la 0.40 M7.
    var _re9=/COUNTRY\.(authorities\.(publicHealthDir|publicHealth|accreditation|environment)|regulations\.(mainOrderLong|mainOrder|wasteOrderFull|wasteOrder|surveillanceBasis|ppsMethodology)|reporting\.ppsDestination|termsEn\.(regional|currentOrder|disinfectionOrder|nationalId|outbreakThreshold)|currency|dataProtection|outbreak|ai)\b/g;
    var _dir9={};fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='profile.js'}).forEach(function(f){var n=(fs.readFileSync(SRC+f,'utf8').replace(/^\s*\/\/.*$/mg,'').replace(/^\s*\{version:'.*$/mg,'').match(_re9)||[]).length;if(n)_dir9[f]=n});
    // 0.40 M1: config.js 8 -> 6 (nota codurilor de deseuri nu se mai scrie la incarcare: wasteNatNote, la afisare)
    t('citiri directe ramase (fisier: numar), doar cele de la incarcare si rezervele', JSON.stringify(_dir9), '{"audituri.js":78,"benchmarks.js":5,"config.js":6,"core.js":2}');   // 1.0 G3-b (S4): benchmarks.js 8 -> 5 (focare_per_year, documented_indication, avg_compliance au iesit)
    t('ai.js nu alege dupa COUNTRY.code si nici dupa o cheie de editie (0.40 M7: methods.aiNationalContext a iesit)', /COUNTRY\.code/.test(fs.readFileSync(SRC+'ai.js','utf8'))+' '+/aiNationalContext|roEd/.test(fs.readFileSync(SRC+'ai.js','utf8').replace(/^\s*\/\/.*$/mg,'')), 'false false');
    var _aj9=fs.readFileSync(SRC+'ajutor.js','utf8');
    t('Ajutor (Cum declar un focar?) citeste pragul, nu „3” scris de mana (RO si EN)', [/cel putin 3 cazuri|Pragul de 3 cazuri|at least 3 cases|The 3-case/.test(_aj9),(_aj9.match(/focMinCazuri\(\)/g)||[]).length,(_aj9.match(/focCountryMin\(\)/g)||[]).length].join(), 'false,2,2');
    var c9={console,A:{year:2026},localStorage:{getItem(){return null},setItem(){},removeItem(){}},sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},
      document:{getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},readyState:'complete'},navigator:{},crypto:require('crypto').webcrypto,location:{host:'',href:''},setTimeout,clearTimeout,setInterval(){},addEventListener(){}};
    c9.window=c9;vm.createContext(c9);
    // 1.0+ J3: + calendar.js (manualul citeste CAL_EVT_EXP_SOON la afisare, in fraza casetei „Atentie! Actiuni necesare”), ca in contextul de mai jos
    ['country/'+ED+'.js','core.js','sync.js','palette.js','benchmarks.js','config.js','profile.js','data_lang.js','helpers.js','data_atb.js','raport_micro.js','xdr.js','focare.js','calendar.js','ai.js','audituri.js','../lib/lucide-1.48.0-icons.js','icons.js','manual.js','manual_eu.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c9,{filename:f})});
    var R9=function(x){return vm.runInContext(x,c9)};
    R9('CFG.lang="en";globalThis._snap=function(){return JSON.stringify({b:BENCHMARKS,a:ABBREVIATIONS.map(function(x){return x.abbr+"|"+x.fullEn+"|"+x.cat})})}');
    // 1.0 G0-f (F3): glosarul depinde de limba si il pune _profileRefresh (ca in aplicatie, la incarcare); starea „editiei” = dupa prima reimprospatare
    R9('_profileRefresh()');var _s0=R9('_snap()');R9('_profileRefresh()');
    t('fara profil: _profileRefresh lasa valorile de referinta si glosarul exact ca editia', R9('_snap()')===_s0, true);
    var EU9=ED==='eu';
    R9('CFG.country_profile={"meta.name":"Slovakia (test)","authorities.publicHealth":"ÚVZ SR","authorities.publicHealthDir":"RÚVZ","regulations.mainOrder":"Decree 553/2007",'+
      '"termsEn.outbreakThreshold":"is set by Decree 553/2007","outbreak.minCases":4,"dataProtection.useFoNumber":true,"currency":"CZK",'+
      '"ai.nationalContext":"Slovak EARS-Net 2023: MRSA 4%.","benchmarks":[{indicator:"iaam.rate_per_1000",value:2.5},{indicator:"iaam.mdr_percent",value:58,unit:"% DDD",source:"NCZI 2024",comparator:"min"}],'+
      '"glossaryAdd":[{abbr:"ÚVZ",name:"Public Health Authority of the Slovak Republic",category:"Organizatii"}],"glossaryRemove":["esac-net"]};_profileRefresh()');
    t('profil: valoarea de referinta noua, scrisa ca atare; sursa lipsa = institutul national din profil (EU)',
      R9('JSON.stringify([BENCHMARKS.iaam.rate_per_1000&&[BENCHMARKS.iaam.rate_per_1000.value,BENCHMARKS.iaam.rate_per_1000.sourceEn,!!BENCHMARKS.iaam.rate_per_1000.interpret],[BENCHMARKS.iaam.mdr_percent.value,BENCHMARKS.iaam.mdr_percent.unit,BENCHMARKS.iaam.mdr_percent.unitEn,BENCHMARKS.iaam.mdr_percent.source,BENCHMARKS.iaam.mdr_percent.comparator]])'),
      ('[[2.5,"ÚVZ SR",false],[58,"% DDD","% DDD","NCZI 2024","min"]]'));
    t('profil: bm_compare foloseste valoarea profilului (EU)', R9('var c=bm_compare("iaam","rate_per_1000",3);c?[c.benchmark.value,c.better].join():"null"'), ('2.5,false'));
    t('profil: glosarul (adaugata, scoasa fara majuscule)', R9('[ABBREVIATIONS.some(function(a){return a.abbr==="ÚVZ"&&a.full===a.fullEn&&a.cat==="Organizatii"}),ABBREVIATIONS.some(function(a){return a.abbr==="ESAC-Net"})].join()'), ('true,false'));
    t('profil: antetul registrului XDR in engleza (functie, citita la export)', R9('xdrRegHeaderEn()[1]+" | "+xdrRegHeaderEn().length+" | "+XDR_REG_HEADER.length'), (('Date first reported to RÚVZ'))+' | 37 | 37');
    t('profil: referinta unui item de audit scrisa la incarcare (in ambele limbi) ia valoarea profilului', R9('[_audRef("national IPC guidelines"),_audRef("ghidurile nationale de prevenire a infectiilor"),_audRef("OMS 1101/2016")].join(" | ")'),
      ('Decree 553/2007 | Decree 553/2007 | Decree 553/2007'));
    t('profil: actele din introducerea glosarului (RO), din profil sau din editie', R9('glossaryLaws()'), ('Decree 553/2007; national disinfection guidelines; Directive 2008/98/EC'));
    t('profil: pragul de focar = spitalul, apoi profilul, apoi COUNTRY', R9('var a=[focMinCazuri(),focCountryMin()];CFG.foc_min_cazuri=5;a.push(focMinCazuri());CFG.foc_min_cazuri=11;a.push(focMinCazuri());delete CFG.foc_min_cazuri;a.join()'), ('4,4,5,4'));
    t('profil: implicitul FO (cardul „Protectia datelor”); alegerea spitalului bate', R9('var a=[dpUseFo(),dpHbv()];CFG.dp_use_fo=false;a.push(dpUseFo());delete CFG.dp_use_fo;a.join()'), ('true,false,false'));
    t('profil: moneda implicita; moneda aleasa de spital bate (EU)', R9('_curRefresh();var a=[CUR];CFG.currency="PLN";_curRefresh();a.push(CUR);delete CFG.currency;_curRefresh();a.join()'), ('CZK,PLN'));
    var _ai9=R9('buildAIPrompt("iaam",{iaam:[],sections:[]})');
    t('profil: promptul AI (IAAM) = reperele europene + fraza profilului (EU); reperele romanesti doar prin profil',
      [/EARS-Net 2023, EU\/EEA/.test(_ai9),_ai9.indexOf('NATIONAL CONTEXT (country profile): Slovak EARS-Net 2023: MRSA 4%.')>0,/For Romania: INSP/.test(_ai9)].join(), ('true,true,false'));
    var _man9=function(L){var s=R9('manApply(MAN_SECTIONS,'+JSON.stringify(L)+').filter(function(x){return x.id==="focare"})[0]')[L].b;return s};
    t('profil: manualul (Focare, EN) citeste pragul spitalului si al tarii', [_man9('en').indexOf('at least <strong>'+((4))+' cases')>0,_man9('en').indexOf(('The 4-case threshold is set by Decree 553/2007.'))>0].join(), 'true,true');
    t('profil: manualul (Focare, RO) citeste pragul si fraza profilului', [_man9('ro').indexOf('cel putin <strong>'+((4))+' cazuri')>0,_man9('ro').indexOf(('Pragul de 4 cazuri is set by Decree 553/2007.'))>0].join(), 'true,true');
    var _miss9=[];R9('manApply(MAN_SECTIONS,"en",globalThis._m9=[]);manApply(MAN_SECTIONS,"ro",globalThis._m9);_m9.length');
    t('profil: nicio suprapunere a manualului nu ramane fara potrivire', R9('_m9.join(" / ")'), '');
    R9('delete CFG.country_profile;_profileRefresh();_curRefresh()');
    t('profilul scos: valorile de referinta, glosarul si moneda revin exact la editie', R9('_snap()')===_s0&&R9('CUR')===R9('COUNTRY.currency'), true);
  }
  console.log('\n── Profilul de tara (0.28, punctul 3): sincronizarea (cel mai nou castiga) si cardul ──');
  {
    var c10={console,addEventListener(){},localStorage:{getItem(){return null},setItem(){},removeItem(){}},document:{getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},readyState:'complete'},navigator:{},crypto:require('crypto').webcrypto,setTimeout,clearTimeout};
    c10.window=c10;vm.createContext(c10);
    ['country/'+ED+'.js','core.js','sync.js','benchmarks.js','config.js','profile.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c10,{filename:f})});
    var M10=function(lp,rp,extra){c10._a=JSON.stringify({l:lp,r:rp,x:extra||{}});return vm.runInContext('(function(){var o=JSON.parse(_a),L={hospital_name:"H"},R=Object.assign({},o.x);if(o.l!==null)L.country_profile=o.l;if(o.r!==null)R.country_profile=o.r;_smartMergeCfg(L,R);return JSON.stringify(L.country_profile===undefined?null:L.country_profile)+(o.x.biocide_budget!=null?" "+L.biocide_budget:"")})()',c10)};
    var A10={'meta.name':'A',_modifiedAt:'2026-10-10T08:00:00.000Z'},B10={'meta.name':'B',_modifiedAt:'2026-10-10T09:00:00.000Z'};
    t('merge: profilul venit, mai nou, castiga', M10(A10,B10), JSON.stringify(B10));
    t('merge: profilul venit, mai vechi, nu castiga', M10(B10,A10), JSON.stringify(B10));
    t('merge: la egalitate ramane cel local', M10(A10,{'meta.name':'A2',_modifiedAt:A10._modifiedAt}), JSON.stringify(A10));
    t('merge: un profil venit care nu trece validarea nu castiga, chiar daca e mai nou', M10(A10,{'meta.name':'C','authorities.ministry':'x',_modifiedAt:'2026-10-11T00:00:00.000Z'}), JSON.stringify(A10));
    t('merge: fara profil local, cel venit se ia', M10(null,B10), JSON.stringify(B10));
    t('merge: fisier fara profil: ramane cel local; restul campurilor se imbina ca inainte', M10(A10,null,{biocide_budget:500}), JSON.stringify(A10)+' 500');
    t('merge: profilul scos (doar marca), mai nou, ajunge si aici', M10(A10,{_modifiedAt:'2026-10-10T10:00:00.000Z'}), JSON.stringify({_modifiedAt:'2026-10-10T10:00:00.000Z'}));
    var _cp10=fs.readFileSync(SRC+'config_page.js','utf8');
    var _fn10=function(n){return (_cp10.match(new RegExp('function '+n+'\\([^)]*\\)\\{[^\\n]*(\\n  [^\\n]*)*'))||[''])[0]};
    t('cardul: scrierea in campuri si randurile listelor nu redeseneaza pagina (fara render)', ['_cpSet','_cpCell','_cpRowAdd','_cpRowDel','_cpRedrawList'].filter(function(n){var b=_fn10(n);return !b||/render\(/.test(b)}).join(), '');
    t('cardul: salvarea citeste si valideaza ciorna inainte de primul await', (function(){var b=_fn10('saveCountryProfile');return b.indexOf('profileValidate(_cpDraft')>0&&b.indexOf('profileValidate(_cpDraft')<b.indexOf('await ')})(), true);
    // 0.41 (P4): o singura editie, cu profil: fila Tara si campul pragului de focar sunt mereu in Configurare (fara profileOn)
    t('fila Tara si campul pragului de focar, fara conditie', /\['spital',[^\n]*\],\['tara',ico\('globe'\)/.test(_cp10)&&/\} else if\(_cfgTab==='tara'\)\{/.test(_cp10)&&/\('<div class="fr"><div class="fg"><label>'\+\(isEN\?'Outbreak threshold/.test(_cp10)&&!/profileOn|_euEd|ipc-new-ro/.test(_cp10), true);
  }
  console.log('\n── Profilul de tara (0.28, punctul 4): raportarile din profil devin sabloane in Calendar, cu id stabil ──');
  {
    var _ga4=ctx.ga,_gaA4=ctx.gaAll,_pt4=ctx.pt,_dl4=ctx.dl,_la4=ctx.logActivity,_st4=ctx.showToast,_cp4b=ctx.CFG.country_profile,_y4=ctx.A.year;
    var DB4={},n4=0,cp4=function(o){return JSON.parse(JSON.stringify(o))};
    ctx.ga=async function(st){return Object.keys(DB4[st]||{}).map(function(k){return DB4[st][k]}).filter(function(r){return !r._deleted}).map(cp4)};
    ctx.gaAll=async function(st){return Object.keys(DB4[st]||{}).map(function(k){return cp4(DB4[st][k])})};
    ctx.pt=async function(st,r){if(r.id===undefined)r.id='gen_'+(++n4);(DB4[st]=DB4[st]||{})[r.id]=cp4(r)};
    ctx.dl=async function(st,id){if(DB4[st]&&DB4[st][id])DB4[st][id]={id:id,_deleted:true}};
    ctx.logActivity=function(){};ctx.showToast=function(){};ctx.A.year=2026;if(!ctx.MO)ctx.MO=['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'];
    vm.runInContext('globalThis._D4=Date;Date=class extends _RealDate{constructor(...a){super(...(a.length?a:[new _RealDate("2026-10-09T12:00:00").getTime()]))}static now(){return new _RealDate("2026-10-09T12:00:00").getTime()}}',ctx);
    var R4=function(x){return vm.runInContext(x,ctx)};
    t('id stabil: aceeasi tara + aceeasi denumire (fara majuscule si spatii in plus) = acelasi id; alta tara sau alt nume = alt id',
      R4('[profileReportId("SK"," Weekly  HAI register ")===profileReportId("sk","weekly hai register"),profileReportId("SK","A")!==profileReportId("CZ","A"),profileReportId("SK","A")!==profileReportId("SK","B"),/^dlp_[0-9a-f]{16}$/.test(profileReportId("SK","A"))].join()'), 'true,true,true,true');
    t('sablonul: saptamanal ziua 2 = marti (day_of_week 1); lunar fara zi = 15; anual luna 3 ziua 31; anual fara luna = decembrie',
      R4('var a=profileReportTemplate({name:"W",frequency:"weekly",day:2},"SK"),b=profileReportTemplate({name:"M",frequency:"monthly"},"SK"),c=profileReportTemplate({name:"Y",frequency:"annual",day:31,month:3,notes:"n",recipient:"R"},"SK"),d=profileReportTemplate({name:"Z",frequency:"annual"},"SK");'+
         '[a.frequency,a.day_of_week,JSON.stringify(a.active_months),b.frequency,b.day_of_month,c.frequency,c.day_of_month,c.month_of_year,c.observations,c.recipient,d.month_of_year,d.day_of_month,c._isTemplate].join()'),
      'saptamanal,1,[],lunar,15,anual,31,3,n,R,12,15,true');
    // generatorul: luna anuala din sablon; fara ea, decembrie (sabloanele existente nu se schimba)
    await ctx._genInstancesForTemplate({id:'tA',name:'Anual martie',frequency:'anual',day_of_month:31,month_of_year:3});
    await ctx._genInstancesForTemplate({id:'tB',name:'Anual vechi',frequency:'anual'});
    await ctx._genInstancesForTemplate({id:'tC',name:'Anual feb',frequency:'anual',day_of_month:31,month_of_year:2});
    var _due4=function(nm){return Object.keys(DB4.deadlines).map(function(k){return DB4.deadlines[k]}).filter(function(d){return d._parentName===nm}).map(function(d){return d.due_date}).join()};
    t('generatorul: anual cu month_of_year 3 -> 31.03; fara luna -> 15.12 (ca pana acum); februarie 31 -> 28.02', [_due4('Anual martie'),_due4('Anual vechi'),_due4('Anual feb')].join(' | '), '2026-03-31 | 2026-12-15 | 2026-02-28');
    DB4={};
    {
      ctx.CFG.country_profile={'meta.country':'SK',reports:[{name:'Weekly HAI register',frequency:'weekly',day:2,recipient:'RÚVZ'},{name:'Annual report',frequency:'annual',day:31,month:3},{name:'Quarterly AMR',frequency:'quarterly',day:10}],_modifiedAt:'x'};
      var o1=await ctx.calSyncProfileTemplates();
      var tpl4=function(){return Object.keys(DB4.deadlines||{}).map(function(k){return DB4.deadlines[k]}).filter(function(d){return d._isTemplate&&!d._deleted})};
      var inst4=function(nm){return Object.keys(DB4.deadlines||{}).map(function(k){return DB4.deadlines[k]}).filter(function(d){return !d._deleted&&!d._isTemplate&&d._parentName===nm})};
      // 0.40 M5b (O1): instantele unui sablon nou din profil incep la salvarea profilului (aici 09.10.2026): 12 marti, niciun 31.03, un trimestru (10.10)
      t('salvarea profilului: trei sabloane cu id stabil, cu instantele de la salvarea profilului', [JSON.stringify(o1),tpl4().map(function(d){return d.id===R4('profileReportId("SK",'+JSON.stringify(d.name)+')')}).join(),inst4('Weekly HAI register').length,inst4('Annual report').map(function(d){return d.due_date}).join(),inst4('Quarterly AMR').length].join(' | '),
        '{"added":3,"updated":0,"skipped":0,"removed":0,"keptRemoved":0} | true,true,true | 12 |  | 1');
      t('mesajul din Calendar (EN / RO)', R4('calProfileNote({added:3,updated:0,skipped:0,removed:0},true)')+' / '+R4('calProfileNote({added:0,updated:0,skipped:0,removed:0},false)'), 'Calendar, reports from national regulations: 3 added. / ');
      var o2=await ctx.calSyncProfileTemplates();
      t('a doua salvare a aceluiasi profil: nimic schimbat, nimic dublat', [JSON.stringify(o2),tpl4().length,inst4('Weekly HAI register').length].join(' | '), '{"added":0,"updated":0,"skipped":0,"removed":0,"keptRemoved":0} | 3 | 12');
      // al doilea calculator, aceeasi baza goala, acelasi profil: aceleasi id-uri de sablon
      var ids1=tpl4().map(function(d){return d.id}).sort().join();var keep4=DB4;DB4={};await ctx.calSyncProfileTemplates();
      t('alt calculator, acelasi profil: aceleasi id-uri de sablon', tpl4().map(function(d){return d.id}).sort().join()===ids1, true);
      DB4=keep4;
      // schimbare de zi: acelasi sablon, actualizat; starea pusa de spital ramane
      var idA=R4('profileReportId("SK","Annual report")');DB4.deadlines[idA].status='in_lucru';DB4.deadlines[idA].url='http://x';
      ctx.CFG.country_profile.reports[1]={name:'Annual report',frequency:'annual',day:15,month:4};
      var o3=await ctx.calSyncProfileTemplates();
      t('o zi schimbata in profil: acelasi sablon actualizat, starea si linkul spitalului raman', [JSON.stringify(o3),DB4.deadlines[idA].day_of_month,DB4.deadlines[idA].month_of_year,DB4.deadlines[idA].status,DB4.deadlines[idA].url].join(' | '), '{"added":0,"updated":1,"skipped":0,"removed":0,"keptRemoved":0} | 15 | 4 | in_lucru | http://x');
      // un sablon al spitalului cu aceeasi denumire are prioritate
      await ctx.pt('deadlines',{name:'monthly ipc report',frequency:'lunar',day_of_month:5,_isTemplate:true});
      ctx.CFG.country_profile.reports.push({name:'Monthly IPC report',frequency:'monthly',day:7});
      var o4=await ctx.calSyncProfileTemplates();
      t('un sablon al spitalului cu aceeasi denumire: cel din profil nu se creeaza', [o4.skipped,tpl4().filter(function(d){return /monthly ipc report/i.test(d.name)}).length].join(), '1,1');
      // rand scos: sablonul si instantele viitoare nefinalizate se sterg; cele trecute si cele finalizate raman
      var wk=inst4('Weekly HAI register');wk.forEach(function(d){if(d.due_date==='2026-12-01')DB4.deadlines[d.id].status='finalizat'});
      ctx.CFG.country_profile.reports.shift();
      var o5=await ctx.calSyncProfileTemplates(),left=inst4('Weekly HAI register');
      t('rand scos: sablonul sters; termenele trecute raman (0.40 M5b: niciunul, sablonul a inceput la 09.10) si cel viitor finalizat (01.12)', [o5.removed,tpl4().some(function(d){return d.name==='Weekly HAI register'}),left.filter(function(d){return d.due_date<'2026-10-09'}).length,left.filter(function(d){return d.due_date>='2026-10-09'}).map(function(d){return d.due_date}).join()].join(' | '), '1 | false | 0 | 2026-12-01');
      // profilul scos: toate sabloanele din profil ies
      ctx.CFG.country_profile={_modifiedAt:'y'};var o6=await ctx.calSyncProfileTemplates();
      t('profilul scos: sabloanele din profil ies, al spitalului ramane', [o6.removed,tpl4().map(function(d){return d.name}).join()].join(' | '), '2 | monthly ipc report');
    }
    var _cal4=fs.readFileSync(SRC+'calendar.js','utf8');
    t('editarea unui sablon trimestrial / anual pastreaza ziua si luna (dialogul nu are campurile)', /if\(_ex&&_ex\.frequency===rec\.frequency&&\(rec\.frequency==='trimestrial'\|\|rec\.frequency==='anual'\)\)\{\['day_of_month','month_of_year'\]/.test(_cal4), true);
    vm.runInContext('Date=_D4',ctx);
    ctx.ga=_ga4;ctx.gaAll=_gaA4;ctx.pt=_pt4;ctx.dl=_dl4;ctx.logActivity=_la4;ctx.showToast=_st4;ctx.A.year=_y4;if(_cp4b===undefined)delete ctx.CFG.country_profile;else ctx.CFG.country_profile=_cp4b;
  }
  console.log('\n── Un sablon din profil sters de spital ramane sters (0.28, reparatia de dupa verificare) ──');
  {
    var _g7=ctx.ga,_gA7=ctx.gaAll,_p7=ctx.pt,_d7=ctx.dl,_l7=ctx.logActivity,_s7=ctx.showToast,_y7=ctx.A.year,_cp7=ctx.CFG.country_profile;
    if(!ctx.MO)ctx.MO=['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'];
    var cp7=function(o){return JSON.parse(JSON.stringify(o))},T7=0,DB7=null;
    // pt() ca in core.js: marca noua si, fara preserveMeta, scoate marcajul de stergere; dl() lasa tombstone-ul (id + campurile „_”)
    ctx.ga=async function(st){return Object.keys(DB7[st]||{}).map(function(k){return DB7[st][k]}).filter(function(r){return !r._deleted}).map(cp7)};
    ctx.gaAll=async function(st){return Object.keys(DB7[st]||{}).map(function(k){return cp7(DB7[st][k])})};
    ctx.pt=async function(st,r,pm){if(r.id===undefined)r.id='rnd_'+(++T7);if(!pm){delete r._deleted;r._modifiedAt=String(++T7).padStart(6,'0')}(DB7[st]=DB7[st]||{})[r.id]=cp7(r)};
    ctx.dl=async function(st,id){var r=DB7[st]&&DB7[st][id];if(r){var o={id:id};Object.keys(r).forEach(function(k){if(k.charAt(0)==='_')o[k]=r[k]});o._deleted=true;o._modifiedAt=String(++T7).padStart(6,'0');DB7[st][id]=o}};
    ctx.delDone=async function(){};   // 1.3 (4): sfarsitul unei stergeri din ui.js (mesajul cu „Anuleaza”), fara rol aici
    var _r7=ctx.render;ctx.render=function(){};ctx.logActivity=function(){};ctx.showToast=function(){};ctx.A.year=2026;
    var live7=function(db,nm){return Object.keys(db.deadlines).map(function(k){return db.deadlines[k]}).filter(function(d){return !d._deleted&&(nm===undefined||d.name===nm||d._parentName===nm)})};
    {
      var P7={'meta.country':'SK',reports:[{name:'Weekly HAI register',frequency:'weekly',day:2},{name:'Monthly AMR report',frequency:'monthly',day:10}],_modifiedAt:'a'};
      ctx.CFG.country_profile=cp7(P7);DB7={deadlines:{}};await ctx.calSyncProfileTemplates();
      var idW=vm.runInContext('profileReportId("SK","Weekly HAI register")',ctx);
      var base7=cp7(DB7);
      // (1) spitalul sterge sablonul (butonul din Termene: sablonul si instantele lui), apoi salveaza profilul din nou
      await ctx._termDeleteTemplate(idW,'Weekly HAI register');
      var o71=await ctx.calSyncProfileTemplates();
      t('(1) sablon sters de spital, profilul salvat din nou: ramane sters, fara instante noi; mesajul il numara',
        [JSON.stringify(o71),DB7.deadlines[idW]._deleted===true,live7(DB7,'Weekly HAI register').length,ctx.calProfileNote(o71,true),ctx.calProfileNote(o71,false)].join(' | '),
        '{"added":0,"updated":0,"skipped":0,"removed":0,"keptRemoved":1} | true | 0 | Calendar, reports from national regulations: 1 removed by the hospital (kept removed). | Calendar, raportari din national regulations: 1 scoase de spital, pastrate sterse.');
      // (2) al doilea calculator, fara stergerea primita inca, salveaza acelasi profil: nu rescrie sablonul neschimbat; dupa sincronizare
      //     (merge pe id, cea mai noua marca) stergerea castiga
      var dbA=cp7(DB7);DB7=cp7(base7);var stB=DB7.deadlines[idW]._modifiedAt;
      var o72=await ctx.calSyncProfileTemplates();
      // 1.0 G5-j: marca lipsa = '' ca in sync.js (instantele generate n-au marca); simularea imbinarii schimbata, declarat
      var dbB=DB7,m7={deadlines:{}};[dbA,dbB].forEach(function(db){Object.keys(db.deadlines).forEach(function(k){var r=db.deadlines[k];if(!m7.deadlines[k]||String(r._modifiedAt||'')>String(m7.deadlines[k]._modifiedAt||''))m7.deadlines[k]=cp7(r)})});
      t('(2) alt calculator, acelasi profil, fara stergerea primita: sablonul neschimbat nu se rescrie; dupa sincronizare stergerea castiga',
        [JSON.stringify(o72),dbB.deadlines[idW]._modifiedAt===stB,m7.deadlines[idW]._deleted===true,live7(m7,'Weekly HAI register').length].join(' | '),
        '{"added":0,"updated":0,"skipped":0,"removed":0,"keptRemoved":0} | true | true | 0');
      // … si dupa sincronizare, a doua salvare pe calculatorul B nu-l mai reinvie
      DB7=m7;var o72b=await ctx.calSyncProfileTemplates();
      t('(2) … iar dupa sincronizare, o noua salvare pe al doilea calculator il pastreaza sters', [o72b.keptRemoved,DB7.deadlines[idW]._deleted===true,live7(DB7,'Weekly HAI register').length].join(), '1,true,0');
      // (3) importul aceluiasi fisier (citit, apoi salvat cu marca noua) pe calculatorul care a sters
      DB7=cp7(dbA);ctx._f7=JSON.stringify(vm.runInContext('profileExportObj',ctx)(cp7(P7)));
      var imp7=vm.runInContext('profileParseFile(_f7,true)',ctx);imp7.profile._modifiedAt='b';ctx.CFG.country_profile=imp7.profile;
      var o73=await ctx.calSyncProfileTemplates();
      t('(3) importul aceluiasi fisier: ramane sters, fara instante noi', [imp7.ok,o73.keptRemoved,o73.added,DB7.deadlines[idW]._deleted===true,live7(DB7,'Weekly HAI register').length].join(), 'true,1,0,true,0');
      t('… celalalt sablon din profil e neatins', live7(DB7,'Monthly AMR report').filter(function(d){return d._isTemplate}).length, 1);
    }
    var _cal7=fs.readFileSync(SRC+'calendar.js','utf8');
    t('calSyncProfileTemplates verifica id-urile sterse pe gaAll inainte de orice pt', /var deleted=\{\};\(await gaAll\('deadlines'\)\)/.test(_cal7)&&/if\(deleted\[t\.id\]\)\{o\.keptRemoved\+\+;continue\}/.test(_cal7), true);
    if(_r7===undefined)delete ctx.render;else ctx.render=_r7;ctx.ga=_g7;ctx.gaAll=_gA7;ctx.pt=_p7;ctx.dl=_d7;ctx.logActivity=_l7;ctx.showToast=_s7;ctx.A.year=_y7;if(_cp7===undefined)delete ctx.CFG.country_profile;else ctx.CFG.country_profile=_cp7;
  }
  console.log('\n── Instantele unui sablon (0.28, punctul 5): id = sablonul + data, deci doua calculatoare nu le mai dubleaza ──');
  {
    var _g5=ctx.ga,_gA5=ctx.gaAll,_p5=ctx.pt,_d5=ctx.dl,_l5=ctx.logActivity,_s5=ctx.showToast,_y5=ctx.A.year,_e5=vm.runInContext('_calEnsuredYears',ctx);
    if(!ctx.MO)ctx.MO=['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'];
    var cp5=function(o){return JSON.parse(JSON.stringify(o))},n5=0,T5=0;
    // un calculator = o baza; pt() pune marca de timp (crescatoare), ca la merge sa se poata alege „cel mai nou”
    var mk5=function(){return {}},DB5=null;
    ctx.ga=async function(st){return Object.keys(DB5[st]||{}).map(function(k){return DB5[st][k]}).filter(function(r){return !r._deleted}).map(cp5)};
    ctx.gaAll=async function(st){return Object.keys(DB5[st]||{}).map(function(k){return cp5(DB5[st][k])})};
    ctx.pt=async function(st,r){if(r.id===undefined)r.id='rnd_'+(++n5);r._modifiedAt=String(++T5).padStart(6,'0');(DB5[st]=DB5[st]||{})[r.id]=cp5(r)};
    ctx.dl=async function(st,id){if(DB5[st]&&DB5[st][id])DB5[st][id]={id:id,_deleted:true,_modifiedAt:String(++T5).padStart(6,'0')}};
    ctx.logActivity=function(){};ctx.showToast=function(){};
    // merge ca in sync.js: pe id, ultima scriere castiga
    var merge5=function(a,b){var o={};[a,b].forEach(function(db){Object.keys(db.deadlines||{}).forEach(function(k){var r=db.deadlines[k];if(!o[k]||String(r._modifiedAt)>String(o[k]._modifiedAt))o[k]=cp5(r)})});return {deadlines:o}};
    var live5=function(db){return Object.keys(db.deadlines).map(function(k){return db.deadlines[k]}).filter(function(r){return !r._deleted&&!r._isTemplate})};
    var tpl5=[{id:'dl_lunar',name:'Raport lunar',frequency:'lunar',day_of_month:5,_isTemplate:true,_modifiedAt:'000000'},
              {id:'dl_sapt',name:'Registru saptamanal',frequency:'saptamanal',day_of_week:1,active_months:[],_isTemplate:true,_modifiedAt:'000000'},
              {id:'dl_zi',name:'Triaj zilnic',frequency:'zilnic',start_date:'2027-03-01',due_date:'2027-03-31',_isTemplate:true,_modifiedAt:'000000'}];
    var base5={deadlines:{}};tpl5.forEach(function(t){base5.deadlines[t.id]=cp5(t)});
    ctx.A.year=2027;
    var runPC=async function(){DB5=cp5(base5);vm.runInContext('_calEnsuredYears={}',ctx);await ctx._calEnsureInstancesForYear();return DB5};
    var pcA=await runPC(),pcB=await runPC();
    var nA=live5(pcA).length,m5=merge5(pcA,pcB);
    t('anul nou generat pe doua calculatoare: dupa sincronizare fiecare termen o data (lunar 12, saptamanal 52, zilnic 23 lucratoare in martie 2027)', [nA,live5(m5).length,live5(m5).filter(function(r){return r._parentName==='Raport lunar'}).length,live5(m5).filter(function(r){return r._parentName==='Registru saptamanal'}).length,live5(m5).filter(function(r){return r._parentName==='Triaj zilnic'}).length].join(), '87,87,12,52,23');
    t('id-ul instantei = dli_ + id-ul sablonului + data', live5(pcA).filter(function(r){return r._parentName==='Raport lunar'}).map(function(r){return r.id}).slice(0,2).join(), 'dli_dl_lunar_2027-01-05,dli_dl_lunar_2027-02-05');
    // inainte (id aleator): aceeasi situatie dadea fiecare termen de doua ori — verificam ca testul vede defectul
    var _ci5=vm.runInContext('_calInstId',ctx);vm.runInContext('_calInstId=function(){return undefined}',ctx);
    var oA=await runPC(),oB=await runPC();
    t('control: cu id aleator (ca in 0.27 si in CPIAAM 14.13) aceeasi situatie dubla termenele', live5(merge5(oA,oB)).length, 174);
    ctx._calInstId=_ci5;vm.runInContext('_calInstId=globalThis._calInstId',ctx);
    // instantele vechi (id aleator) nu se dubleaza: verificarea pe _parentName + data ramane
    DB5=cp5(base5);DB5.deadlines.rnd_old={id:'rnd_old',name:'Raport lunar — Ian 2027',frequency:'singulara',due_date:'2027-01-05',status:'finalizat',_parentName:'Raport lunar',_modifiedAt:'000001'};
    await ctx._genInstancesForTemplate(tpl5[0]);
    t('o instanta veche cu id aleator pe aceeasi data nu se dubleaza (si isi pastreaza starea)', live5(DB5).filter(function(r){return r.due_date==='2027-01-05'}).map(function(r){return r.id+':'+r.status}).join(), 'rnd_old:finalizat');
    t('un sablon fara id: instantele primesc id aleator, ca inainte', vm.runInContext('_calInstId({name:"x"},"2027-01-05")===undefined&&_calInstId({id:"",name:"x"},"2027-01-05")===undefined',ctx), true);
    ctx.ga=_g5;ctx.gaAll=_gA5;ctx.pt=_p5;ctx.dl=_d5;ctx.logActivity=_l5;ctx.showToast=_s5;ctx.A.year=_y5;vm.runInContext('_calEnsuredYears={}',ctx);
  }
  console.log('\n── profiles/RO.json, date de referinta (0.40 M7: generatorul si comparatia cu editia RO au iesit; starea finala in METODE_0.40.md §8) ──');
  {
    var _pf6=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8'));
    var mk6=function(ed){var c={console,A:{year:2026},localStorage:{getItem(){return null},setItem(){},removeItem(){}},sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},
      document:{getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},readyState:'complete'},navigator:{},crypto:require('crypto').webcrypto,location:{host:'',href:''},setTimeout,clearTimeout,setInterval(){},addEventListener(){}};
      c.window=c;vm.createContext(c);
      ['country/'+ed+'.js','core.js','sync.js','benchmarks.js','config.js','profile.js','data_lang.js','helpers.js','data_atb.js','raport_micro.js','xdr.js','focare.js','calendar.js','ai.js','audituri.js','../lib/lucide-1.48.0-icons.js','icons.js','manual.js','manual_eu.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      vm.runInContext('globalThis.COUNTRY=COUNTRY;CFG.lang="en"',c);return c};
    var eu6=mk6('eu');eu6._p=_pf6.profile;
    var E6=function(x){return vm.runInContext(x,eu6)};
    t('fisierul trece validarea si citirea ca fisier', E6('profileParseFile(JSON.stringify({format:"IPCM-country-profile",schema:2,profile:_p}),true).ok'), true);
    t('fisierul: formatul, schema 2, 15 sectiuni, 42 de chei (starea de la M5b, md5 in METODE_0.40.md §8)', [_pf6.format,_pf6.schema,Object.keys(_pf6.profile).length].join(' | '), 'IPCM-country-profile | 2 | 42');   // 1.0 G3-c: + methods.amrClassI; planul anual: + plan.approver, plan.legalBasis
    E6('CFG.country_profile=_p;_profileRefresh();_curRefresh()');
    t('implicitele: FO, HVB, moneda, pragul de focar, actele din glosar (engleza)', E6('[dpUseFo(),dpHbv(),CUR,focCountryMin(),cpv("regulations.mainOrder")+"; "+cpv("termsEn.disinfectionOrder")+"; "+cpv("regulations.wasteOrder")].join()'), 'true,true,lei,3,OMS 1101/2016; MoH Order 1761/2021; OMS 1226/2012');
    t('raportarile din profil (5), cu numele romanesti intregi', E6('profileList("reports").map(function(r){return r.name}).join(" | ")'),
      'Registru IAAM sectii → CPIAAM | Registru IAAM unitate → DSP | Registru IAAM → manager si Comitetul de prevenire | Fise de caz IAAM → DSP | Verificare sectii — cazuri nediagnosticate/neinregistrate');
    // 0.40 M3 (D2b, b): reperele romanesti ale fostei editii RO (masurate la M3, ultima data la M6, §8) sunt in prompturile cu RO.json, in ambele limbi
    var _REP6={iaam:['INSP','MRSA ~50%','3GC-NS Enterobacterales ~60%','CAR-NS Klebsiella ~40%'],auto:['ANMCS'],deseuri:['OMS 1226/2012']},_miss6=[];
    ['en','ro'].forEach(function(L){E6('CFG.lang='+JSON.stringify(L));Object.keys(_REP6).forEach(function(x){var pe=E6('buildAIPrompt('+JSON.stringify(x)+',{iaam:[],sections:[],autocontrol:[],deseuri:[]})');
      _REP6[x].forEach(function(r){if(pe.indexOf(r)<0)_miss6.push(L+'/'+x+':'+r)})})});E6('CFG.lang="en"');
    t('prompturile AI cu RO.json: cele 12 repere romanesti (INSP si valorile lui, ANMCS, OMS 1226/2012), in ambele limbi', _miss6.join(' ')||'toate (12)', 'toate (12)');
    t('… regulile de metoda din profil: Figura 2, ICD national, AES pe ordin, ghidul de biocide, notele de deseuri, CNP, XDR la un caz',
      E6('["haiCaseForm","cdi","aes","biocideGuide","wasteNationalNotes","labIdDobSex","xdrReportSingleCase"].map(function(k){return methodOf(k)}).join(" ")'), 'fig2 national ro true true cnp true');
  }
  console.log('\n── Sincronizarea configurarii (0.29, punctul 1): campurile simple si listele fara id, „cel mai nou castiga” ──');
  {
    var c29={console,addEventListener(){},localStorage:{getItem(){return null},setItem(){},removeItem(){}},document:{getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},readyState:'complete'},navigator:{},crypto:require('crypto').webcrypto,setTimeout,clearTimeout};
    c29.window=c29;vm.createContext(c29);
    ['country/'+ED+'.js','core.js','sync.js','benchmarks.js','config.js','profile.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c29,{filename:f})});
    var R29=function(x){return vm.runInContext(x,c29)};
    // marcile: doar pe ce s-a schimbat fata de instantaneu, si pe o cheie golita
    R29('CFG.currency="EUR";CFG.foc_min_cazuri=5;delete CFG.lab_profiles;delete CFG.atb_aliases;delete CFG._cfg_ts;_cfgSnap=null;_cfgStampChanged()');
    t('instantaneul initial nu pune marci', R29('JSON.stringify(CFG._cfg_ts||null)'), 'null');
    R29('CFG.currency="USD";_cfgStampChanged()');
    t('o valoare schimbata primeste marca, doar ea', R29('Object.keys(CFG._cfg_ts).join()'), 'currency');
    R29('delete CFG.foc_min_cazuri;_cfgStampChanged()');
    t('un camp golit (cheia stearsa) primeste marca: golirea se propaga', R29('Object.keys(CFG._cfg_ts).sort().join()'), 'currency,foc_min_cazuri');
    R29('CFG.lab_profiles=[];CFG.atb_aliases={};CFG.hospital_code="";_cfgStampChanged()');   // hospital_code: implicit ''
    t('lipsa, [], {} si "" sunt aceeasi valoare goala: o lista creata goala nu e o editare', R29('Object.keys(CFG._cfg_ts).sort().join()'), 'currency,foc_min_cazuri');
    R29('CFG.lab_profiles.push({id:"prof_1",nume:"LIS",col:{}});CFG.risk_factors_config=[{name:"X",pinned:true}];_cfgStampChanged()');
    t('o lista fara id (profilurile de import, factorii de risc) primeste marca pe valoarea intreaga', R29('["lab_profiles","risk_factors_config"].every(function(k){return !!CFG._cfg_ts[k]})'), true);
    R29('CFG._cfg_ts={};_cfgSnap=null;CFG.currency="RON";_cfgStampChanged()');
    t('saveCfg(true) (merge, restaurare, migrare) nu pune marci: instantaneul se reface', R29('Object.keys(CFG._cfg_ts).length'), 0);
    R29('CFG.device_day_types=[{id:"dd_a",name:"A"}];_cfgStampChanged();CFG.device_day_types[0].name="A2";_cfgStampChanged()');
    t('tipurile de zile-dispozitiv: marca pe element (ca sectiile)', R29('!!CFG.device_day_types[0]._modifiedAt'), true);
    // regula de merge
    var T1='2026-10-10T08:00:00.000Z',T2='2026-10-10T09:00:00.000Z',T3='2026-10-10T10:00:00.000Z';
    var M29=function(l,r,keys){c29._a=JSON.stringify({l:l,r:r,k:keys});return R29('(function(){var o=JSON.parse(_a),L=Object.assign({hospital_name:"H"},o.l),R=Object.assign({},o.r);_smartMergeCfg(L,R);var out={};o.k.forEach(function(k){out[k]=L[k]===undefined?"(lipsa)":L[k]});return JSON.stringify(out)})()')};
    t('fisierul mai nou: valoarea din fisier', M29({currency:'EUR',_cfg_ts:{currency:T1}},{currency:'USD',_cfg_ts:{currency:T2}},['currency','_cfg_ts']), JSON.stringify({currency:'USD',_cfg_ts:{currency:T2}}));
    t('fisierul mai nou si cheia lipsa in fisier: golirea ajunge si aici', M29({foc_min_cazuri:5,_cfg_ts:{foc_min_cazuri:T1}},{_cfg_ts:{foc_min_cazuri:T2}},['foc_min_cazuri']), JSON.stringify({foc_min_cazuri:'(lipsa)'}));
    t('localul mai nou: ramane cel local (aici se pierdea pana la 0.28)', M29({currency:'EUR',_cfg_ts:{currency:T2}},{currency:'USD',_cfg_ts:{currency:T1}},['currency']), JSON.stringify({currency:'EUR'}));
    t('golirea locala mai noua nu e anulata de valoarea veche din fisier', M29({_cfg_ts:{foc_min_cazuri:T2}},{foc_min_cazuri:5,_cfg_ts:{foc_min_cazuri:T1}},['foc_min_cazuri']), JSON.stringify({foc_min_cazuri:'(lipsa)'}));
    t('la egalitate ramane cel local', M29({currency:'EUR',_cfg_ts:{currency:T1}},{currency:'USD',_cfg_ts:{currency:T1}},['currency']), JSON.stringify({currency:'EUR'}));
    t('doar localul are marca (fisier de la o versiune veche, fara _cfg_ts): ramane cel local', M29({currency:'EUR',_cfg_ts:{currency:T1}},{currency:'VECHE'},['currency']), JSON.stringify({currency:'EUR'}));
    t('versiune veche care a copiat _cfg_ts si a scris valoarea ei: marca egala, ramane cel local', M29({currency:'EUR',_cfg_ts:{currency:T2}},{currency:'VECHE',_cfg_ts:{currency:T2}},['currency']), JSON.stringify({currency:'EUR'}));
    t('doar fisierul are marca: valoarea din fisier', M29({currency:'EUR'},{currency:'USD',_cfg_ts:{currency:T1}},['currency']), JSON.stringify({currency:'USD'}));
    t('fara marca pe nicio parte: regula veche (fisierul castiga; o cheie lipsa din fisier nu sterge)', M29({currency:'EUR',foc_min_cazuri:5},{currency:'USD'},['currency','foc_min_cazuri']), JSON.stringify({currency:'USD',foc_min_cazuri:5}));
    t('_cfg_ts rezultat: cea mai noua marca pe fiecare cheie, si pentru chei necunoscute', M29({_cfg_ts:{currency:T2,dp_hbv:T1}},{_cfg_ts:{currency:T1,dp_hbv:T2,cheie_noua:T3}},['_cfg_ts']), JSON.stringify({_cfg_ts:{currency:T2,dp_hbv:T2,cheie_noua:T3}}));
    t('o lista fara id se ia intreaga dupa marca (nu se imbina pe nume)', M29({risk_factors_config:[{name:'A'},{name:'B'}],_cfg_ts:{risk_factors_config:T1}},{risk_factors_config:[{name:'A'}],_cfg_ts:{risk_factors_config:T2}},['risk_factors_config']), JSON.stringify({risk_factors_config:[{name:'A'}]}));
    t('perechile (aliasurile) la fel: localul mai nou ramane intreg', M29({atb_aliases:{amx:'J01CA04'},_cfg_ts:{atb_aliases:T2}},{atb_aliases:{},_cfg_ts:{atb_aliases:T1}},['atb_aliases']), JSON.stringify({atb_aliases:{amx:'J01CA04'}}));
    t('backup_interval_days se sincronizeaza (decizia D1)', M29({backup_interval_days:7,_cfg_ts:{backup_interval_days:T1}},{backup_interval_days:14,_cfg_ts:{backup_interval_days:T2}},['backup_interval_days']), JSON.stringify({backup_interval_days:14}));
    t('protejate (D1): setarile AI, perioada si cardurile dashboard-ului, tutorialul, marcajul PPS raman locale',
      M29({ai_provider:'gemini',ai_model:'m1',ai_endpoint:'e1',dash_period:30,dash_widgets:{kpi:true},tutorial_shown:false,_ppsPreS4BackupDone:false},
          {ai_provider:'openai',ai_model:'m2',ai_endpoint:'e2',dash_period:90,dash_widgets:{kpi:false},tutorial_shown:true,_ppsPreS4BackupDone:true},
          ['ai_provider','ai_model','ai_endpoint','dash_period','dash_widgets','tutorial_shown','_ppsPreS4BackupDone']),
      JSON.stringify({ai_provider:'gemini',ai_model:'m1',ai_endpoint:'e1',dash_period:30,dash_widgets:{kpi:true},tutorial_shown:false,_ppsPreS4BackupDone:false}));
    t('tipurile de zile-dispozitiv se imbina pe nume, cu id-ul local (pana la 0.28 lista locala era inlocuita)', M29({device_day_types:[{id:'dd_l',name:'A'}]},{device_day_types:[{id:'dd_r',name:'A'},{id:'dd_b',name:'B'}]},['device_day_types']), JSON.stringify({device_day_types:[{id:'dd_l',name:'A'},{id:'dd_b',name:'B'}]}));
    // clasificarea: fiecare cheie de configurare scrisa undeva are o regula, una singura
    var _sy29=fs.readFileSync(SRC+'sync.js','utf8');
    var _lst=function(src,name){var i=src.indexOf(name+'=['),j=src.indexOf(']',i);return src.slice(i+name.length+2,j).match(/'[^']+'/g).map(function(x){return x.slice(1,-1)})};
    var _ak=_lst(_sy29,'const arrayKeys'),_pk=_lst(_sy29,'const protectedKeys'),_sk=R29('CFG_SYNC_KEYS.slice()'),_lo=R29('CFG_LOCAL_ONLY.slice()'),_stk=R29('_CFG_STAMP_KEYS.slice()');
    t('arrayKeys (sync.js) = _CFG_STAMP_KEYS (config.js)', _ak.join(), _stk.join());
    var _all29=[_ak,_pk,_sk,_lo],_dup=[];_all29.forEach(function(a,i){a.forEach(function(k){_all29.forEach(function(b,j){if(j>i&&b.indexOf(k)>=0)_dup.push(k)})})});
    // ai_api_key e si in CFG_LOCAL_ONLY, si in protectedKeys, intentionat din 0.25 (nu pleaca; daca totusi vine, nu se ia)
    t('nicio cheie in doua liste (arrayKeys, protectedKeys, CFG_SYNC_KEYS, CFG_LOCAL_ONLY), in afara de ai_api_key', _dup.join(), 'ai_api_key');
    var _scr=[];fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).forEach(function(f){(fs.readFileSync(SRC+f,'utf8').match(/CFG\.[A-Za-z_][A-Za-z0-9_]*\s*=[^=]/g)||[]).forEach(function(m){var k=m.match(/CFG\.([A-Za-z0-9_]+)/)[1];if(_scr.indexOf(k)<0)_scr.push(k)})});
    var _def29=R29('Object.keys(CFG)').filter(function(k){return _scr.indexOf(k)<0});
    // regula proprie: id (constant), _cfg_del (reuniune), _cfg_ts (marcile), country_profile (0.28); 1.0 G5-c (K8): changelog (nu-l scria
    // si nu-l citea nimic) a iesit din configurarea implicita, deci si de aici
    var _spec=['id','_cfg_del','_cfg_ts','country_profile'];
    var _nec=_scr.concat(_def29).filter(function(k){return _ak.concat(_pk,_sk,_lo,_spec).indexOf(k)<0});
    t('fiecare cheie de configurare (implicita sau scrisa in cod) are o regula de sincronizare', _nec.join(), '');
    var _bk29=fs.readFileSync(SRC+'backup.js','utf8'),_wz29=fs.readFileSync(SRC+'wizard.js','utf8');
    t('restaurarea, importul din wizard si schimbarea fisierului: fara marcaje noi, cu marcile venite sau niciuna (ajustarea 1)',
      [/Object\.assign\(CFG,savedId\);if\(!cfg\._cfg_ts\)delete CFG\._cfg_ts\}await saveCfg\(true\)/.test(_bk29),(_wz29.match(/if\(!cfg\._cfg_ts\)delete CFG\._cfg_ts\}CFG\.setup_complete=true;await saveCfg\(true\)/g)||[]).length,
       /Object\.assign\(CFG,cfg\);Object\.assign\(CFG,savedUser\);if\(!cfg\._cfg_ts\)delete CFG\._cfg_ts;/.test(_sy29)].join(), 'true,2,true');
    // aceeasi secventa, rulata: marcile vechi ale calculatorului nu raman langa valorile restaurate
    R29('CFG.currency="GBP";CFG._cfg_ts={currency:"2026-10-10T08:00:00.000Z"};var _bk={currency:"RESTAURAT"};Object.assign(CFG,_bk);if(!_bk._cfg_ts)delete CFG._cfg_ts');
    t('restaurarea unui backup fara _cfg_ts: valorile lui, nicio marca (regula veche la urmatorul merge)', R29('CFG.currency+" "+JSON.stringify(CFG._cfg_ts||null)'), 'RESTAURAT null');
    t('migrarea codurilor ATC salveaza lista cu avizare fara marca', /if\(st\.cfg\|\|st\.cfgDup\)await saveCfg\(true\);/.test(_bk29), true);
  }
  console.log('\n── Merge-ul scrie doar ce aduce fisierul (0.29, punctul 2) ──');
  {
    var _sy2=fs.readFileSync(SRC+'sync.js','utf8'),_ifh2=_sy2.slice(_sy2.indexOf('async function _importFromHandle('),_sy2.indexOf('function _mergeTrack('));
    var _mw2=_sy2.slice(_sy2.indexOf('async function _mergeWriteStore('),_sy2.indexOf('function _mergeTrack('));
    t('merge-ul nu mai goleste store-urile (fara cl) si nu rescrie ce castiga localul', [/await cl\(/.test(_ifh2.slice(0,_ifh2.indexOf('async function _mergeWriteStore('))),/\bmerged\b/.test(_ifh2),/await _mergeWriteStore\(s,fromFile,_gen\)/.test(_ifh2)].join(), 'false,false,true');
    t('scrierea merge-ului: o tranzactie pe store, inregistrarea recitita in ea, pusa doar daca nu e una mai noua in baza', [/d\.transaction\(s,'readwrite'\)/.test(_mw2),/os\.get\(rec\.id\)/.test(_mw2),/if\(cur&&ct>ft\)return;/.test(_mw2),/\bpt\(/.test(_mw2)].join(), 'true,true,true,false');
  }
  console.log('\n── Scrierea fisierului (0.29, punctul 4): o singura scriere odata, recitirea, sondajul fara adoptare ──');
  {
    var _sy4=fs.readFileSync(SRC+'sync.js','utf8'),_f4=function(n){var i=_sy4.indexOf('function '+n+'(');return i<0?'':_sy4.slice(i,_sy4.indexOf('\n}\n',i)+2)};
    var _sw4=_f4('syncWrite'),_so4=_f4('_syncWriteOnce'),_sb4=_f4('_syncBuild'),_sp4=_f4('_syncPoll'),_st4=_f4('startSyncPoll');
    t('syncWrite: un apel in timpul unei scrieri nu porneste a doua, cere o rulare in plus si primeste aceeasi promisiune', [/if\(_syncWriteP\)\{_syncWriteAgain=true;return _syncWriteP\}/.test(_sw4),/while\(_syncWriteAgain&&_fileHandle\)/.test(_sw4)].join(), 'true,true');
    t('marcajul scrierii e prima cheie din fisier', /JSON\.stringify\(\{_writeId:id,/.test(_sb4), true);
    var _iB=_so4.indexOf('_syncBuild(id)'),_iG=_so4.indexOf('_fileHandle.getFile()'),_iC=_so4.indexOf('wr.close()');
    t('continutul se construieste inainte de verificare; intre verificare si scriere doar createWritable/write/close', _iB>0&&_iB<_iG&&_iG<_iC&&!/gaAll|JSON\.stringify/.test(_so4.slice(_so4.indexOf('var wr='),_iC)), true);
    var _ref4=_so4.slice(_iC);
    t('referinta se ia doar dupa recitire, daca e scrierea noastra; altfel merge si o singura rescriere', [/head\.indexOf\('"_writeId": "'\+id\+'"'\)>=0\)\{_lastSyncRead=f\.lastModified;_lastSyncSize=f\.size/.test(_ref4),/if\(!retry\)\{[\s\S]*?await _importFromHandle\(_fileHandle,true[^)]*\);\s*return _syncWriteOnce\(true\)/.test(_ref4),(_ref4.match(/_lastSyncRead=/g)||[]).length].join(), 'true,true,1');
    t('startSyncPoll nu muta referinta pe fisierul de acum (fara merge)', /_lastSyncRead=0|_lastSyncRead=f\.lastModified/.test(_st4), false);
    t('sondajul fara referinta imbina, nu adopta; nu dubleaza o scriere in curs', [/_lastSyncRead===0&&_lastSyncSize===0\)\{_lastSyncRead=modified/.test(_sp4),/if\(_syncWriteP\)return;/.test(_sp4)].join(), 'false,true');
    // verificarea 0.29, corectia 2: fara referinta nu se scrie peste un fisier necitit (sync2 nobase)
    t('sondajul nu pune referinta inainte de import (o pune doar importul reusit)', /_lastSyncRead=/.test(_sp4), false);
    var _pre4=_so4.slice(_iG,_so4.indexOf('var wr='));
    t('fara referinta, un fisier cu continut se imbina inainte de prima scriere; esecul cade in catch (scriere anulata); fisierul gol se scrie direct',
      [/if\(!_hadBaseline&&\(await _preFile\.text\(\)\)\.trim\(\)\)\{[\s\S]*?await _importFromHandle\(_fileHandle,true,undefined,true\);\s*text=await _syncBuild\(id\)/.test(_pre4),
       /catch\(preErr\)\{[\s\S]*?return;/.test(_so4)].join(), 'true,true');
  }
  console.log('\n── Rescrierea dupa merge doar cand trebuie (0.29, punctul 3) ──');
  {
    var c3={console,addEventListener(){},localStorage:{getItem(){return null},setItem(){},removeItem(){}},document:{getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},readyState:'complete'},navigator:{},crypto:require('crypto').webcrypto,setTimeout,clearTimeout};
    c3.window=c3;vm.createContext(c3);
    ['country/'+ED+'.js','core.js','sync.js','benchmarks.js','config.js','profile.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c3,{filename:f})});
    var D3=function(a,b){c3._a=JSON.stringify([a,b]);return vm.runInContext('(function(){var x=JSON.parse(_a);return _cfgDigest(x[0])===_cfgDigest(x[1])})()',c3)};
    t('amprenta configurarii: cheile protejate si locale, id-ul si marcile de inregistrare nu conteaza', D3({id:1,hospital_name:'A',current_user:'X',ai_provider:'g',_modifiedAt:'1',currency:'EUR'},{id:1,hospital_name:'B',current_user:'Y',ai_provider:'o',_modifiedAt:'2',currency:'EUR'}), true);
    t('amprenta: elementele listelor pe nume si marca, fara id (acelasi element cu id-uri diferite pe doua calculatoare)', D3({sections:[{id:'s1',name:'ATI',beds:5}]},{sections:[{id:'s9',name:'ATI',beds:5}]}), true);
    t('amprenta: un camp nemarcat diferit pe un element vechi nu cere rescriere (nu trece oricum la celalalt)', D3({sections:[{id:'s1',name:'ATI',beds:5}]},{sections:[{id:'s1',name:'ATI',beds:7}]}), true);
    t('amprenta: un element nou, o marca mai noua pe element, o valoare marcata diferita cer rescriere', [D3({sections:[{name:'ATI'}]},{sections:[{name:'ATI'},{name:'Chir'}]}),D3({sections:[{name:'ATI',_modifiedAt:'1'}]},{sections:[{name:'ATI',_modifiedAt:'2'}]}),D3({currency:'EUR',_cfg_ts:{currency:'1'}},{currency:'USD',_cfg_ts:{currency:'2'}})].join(), 'false,false,false');
    var _sy3=fs.readFileSync(SRC+'sync.js','utf8'),_co3=fs.readFileSync(SRC+'core.js','utf8'),_cf3=fs.readFileSync(SRC+'config.js','utf8');
    var _ifh3=_sy3.slice(_sy3.indexOf('async function _importFromHandle('),_sy3.indexOf('async function _mergeWriteStore('));
    t('merge-ul numara ce are localul in plus: doar local, mai nou strict, stergere mai noua; marci egale = nimic', (_ifh3.match(/_ahead\+\+/g)||[]).length+','+/else\{report\.kept\+\+;if\(locT>filT\)_ahead\+\+;/.test(_ifh3), '6,true');
    // maparea de la citire cere rescriere doar daca rescrierea chiar curata fisierul (localul e deja forma mapata). Pe un calculator nemigrat
    // (demo-ul cu J01XX05, o versiune veche in retea) fiecare merge ar fi „mapat” si ar fi rescris la nesfarsit: masurat in sync2 pingpong.
    t('maparea de la citire (coduri ATC, sterse cu continut) cere rescriere doar cand copia locala e deja cea mapata', [/_mapRec\(migrateAtcCodes\(d\)\)/.test(_ifh3),/_mapRec\(emptyDeletedRecords\(d\)\)/.test(_ifh3),/else if\(_mapped\[s\+'\|'\+id\]&&JSON\.stringify\(loc\)===JSON\.stringify\(fil\)\)_ahead\+\+/.test(_ifh3)].join(), 'true,true,true');
    var _iRd=_ifh3.indexOf('_rDig=_cfgDigest('),_iMa=_ifh3.indexOf('migrateAtcCodes(d)');
    t('amprenta configurarii din fisier se ia inainte de mapare', _iRd>0&&_iRd<_iMa, true);
    t('rescrie doar daca are ce (nu in modul replace, nu cand merge-ul e al lui syncWrite)', /if\(_ahead&&mode!=='replace'&&!noWriteBack\)_syncAfterMerge\(\);/.test(_ifh3), true);
    t('configurarea imbinata se scrie fara _syncDebounce', /await saveCfg\(true,true\);/.test(_ifh3)&&/if\(quiet\)await _idbPut\('config',CFG\);else await pt\('config',CFG\)/.test(_cf3), true);
    t('istoricul sincronizarilor (sync_log, protejat) se salveaza fara sa rescrie fisierul', /CFG\.sync_log\.length=50;[\s\S]{0,400}?saveCfg\(false,true\);/.test(_sy3), true);
    // 3 de la corectia 2 din verificare: fara referinta, fisierul schimbat, recitirea
    t('merge-urile din syncWrite (fara referinta, inainte de scriere, la recitire) nu programeaza alta scriere', (_sy3.match(/_importFromHandle\(_fileHandle,true,undefined,true\)/g)||[]).length, 3);
    var _sam3=_sy3.slice(_sy3.indexOf('function _syncAfterMerge('),_sy3.indexOf('\n}\n',_sy3.indexOf('function _syncAfterMerge('))+2);
    t('intarziere 2 s + 0-3 s la intamplare; cel mult 3 rescrieri la rand; o salvare locala reseteaza numaratoarea', [/2000\+Math\.floor\(Math\.random\(\)\*3000\)/.test(_sam3),/if\(_mergeWriteRun>=3\)/.test(_sam3),/function _syncDebounce\(\)\{if\(!_fileHandle\)return;if\(typeof _mergeWriteRun!=='undefined'\)_mergeWriteRun=0;/.test(_co3)].join(), 'true,true,true');
  }
  console.log('\n── Conexiunile IndexedDB se inchid dupa tranzactie (0.29, punctul 5) ──');
  {
    var _all5='';fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).forEach(function(f){_all5+=fs.readFileSync(SRC+f,'utf8')});
    var _tx5=_all5.match(/\.transaction\(/g)||[],_ok5=_all5.match(/_txClose\((d|db),\1\.transaction\(/g)||[];
    t('orice tranzactie (baza aplicatiei si baza handle-urilor de fisier) trece prin _txClose', _tx5.length+'/'+_ok5.length, '15/15');   // 1.0 G0-f (F1): + forgetFileHandle (sync.js)
    t('_txClose inchide conexiunea la complete, abort si error', /function _txClose\(d,t\)\{var c=function\(\)\{try\{d\.close\(\)\}catch\(e\)\{\}\};t\.addEventListener\('complete',c\);t\.addEventListener\('abort',c\);t\.addEventListener\('error',c\);return t\}/.test(_all5), true);
    t('diagnosticul din Ajutor nu lasa conexiunea deschisa', /Array\.from\(db\.objectStoreNames\);try\{db\.close\(\)\}catch\(e\)\{\}/.test(_all5), true);
    // santinela: o singura conexiune deschisa pe fereastra, ca stergerea bazei din alta fereastra (resetul, 0.27) sa ajunga la ea (testul prin click
    // al resetului cu doua ferestre a picat fara ea: cealalta fereastra nu se mai reincarca)
    t('o singura conexiune ramane deschisa, santinela ferestrei (onversionchange la stergerea bazei)', [/window\._dbSentinel=await odb\(\)/.test(_all5),/r\.onsuccess=\(\)=>\{_dbCloseOnDelete\(r\.result\);ok\(r\.result\)\}/.test(_all5)].join(), 'true,true');
  }
  console.log('\n── Textele despre sincronizare (0.29, punctul 6): pagina Securitate si manualul spun ce face codul ──');
  {
    var _aj6=fs.readFileSync(SRC+'ajutor.js','utf8'),_sy6=fs.readFileSync(SRC+'sync.js','utf8'),_cf6=fs.readFileSync(SRC+'config.js','utf8');
    var _pk6=_sy6.slice(_sy6.indexOf('const protectedKeys=['),_sy6.indexOf('];',_sy6.indexOf('const protectedKeys=[')));
    // „ce tine fiecare calculator”: utilizatorul, limba, modul de afisare, setarile AI, perioada si cardurile dashboard-ului, legatura cu fisierul
    t('pagina Securitate: ce tine fiecare calculator e in protectedKeys', ['current_user','lang','dark_mode','ai_provider','ai_model','ai_endpoint','dash_period','dash_widgets','sync_file_name'].filter(function(k){return _pk6.indexOf("'"+k+"'")<0}).join(), '');
    t('pagina Securitate: bifele de protectia datelor se combina dupa marca (CFG_SYNC_KEYS), golirea se propaga', /'dp_use_fo','dp_hbv'/.test(_cf6)&&/How the computers combine their data/.test(_aj6)&&/Cum se combina datele calculatoarelor/.test(_aj6), true);
  }
  console.log('\n── Pagina Securitate, licentele si verificarea versiunii (0.30, punctul 3) ──');
  {
    var _SB3=vm.runInContext('SEC_BUNDLED_LIBS',ctx);
    var _lc3=require(path.join(__dirname,'eu-tools','libs_check.js')).check(),_rows3={};_lc3.rows.forEach(function(r){_rows3[r.file]=r});
    var _js3=_lc3.rows.filter(function(r){return /\.js$/.test(r.file)});
    t('SEC_BUNDLED_LIBS = bibliotecile din LIBRARIES.md: acelasi pachet, aceeasi suma SHA-256, aceeasi licenta', JSON.stringify(_SB3.map(function(l){return [l.pkg,l.sha,l.lic]})),
      JSON.stringify(_js3.map(function(r){return [r.pkg.split(' ')[0],r.sha,r.lic]})));
    t('LIB_LICENSES: textul fiecarei licente e exact fisierul din src/lib/licenses (verbatim)', _lc3.rows.filter(function(r){return /^licenses\//.test(r.file)&&!/^licenses\/mdb-reader-bundle\//.test(r.file)}).every(function(r){return ctx.LIB_LICENSES[r.pkg]===fs.readFileSync(path.join(require(path.join(__dirname,'eu-tools','libs_check.js')).LIB,r.file),'utf8')})&&Object.keys(ctx.LIB_LICENSES).length===6, true);   // 0.33: + Lucide (ISC + MIT Feather)
    var _pg3=function(L,upd){var l0=ctx.CFG.lang,u0=ctx.CFG.update_check_auto;ctx.CFG.lang=L;if(upd===undefined)delete ctx.CFG.update_check_auto;else ctx.CFG.update_check_auto=upd;var el={innerHTML:''};
      try{ctx.rSecuritate(el);return el.innerHTML}finally{ctx.CFG.lang=l0;if(u0===undefined)delete ctx.CFG.update_check_auto;else ctx.CFG.update_check_auto=u0}};
    ['ro','en'].forEach(function(L){
      var E=L==='en',d=_pg3(L),on=_pg3(L,true),off=_pg3(L,false);
      var s9=d.slice(d.indexOf('id="sec-9"')),s8=d.slice(d.indexOf('id="sec-8"'),d.indexOf('id="sec-9"')),s4=d.slice(d.indexOf('id="sec-4"'),d.indexOf('id="sec-5"'));
      t(L+': sectiunea 9 (Licente) are fiecare biblioteca, cu licenta ei, iar textele MIT (4 + cele din mdb-reader) si Apache-2.0 apar intregi', [_SB3.every(function(l){return s9.indexOf(ctx.esc(l.n)+'</strong> '+l.v+' — '+l.lic)>=0}),
        (s9.match(/Permission is hereby granted, free of charge/g)||[]).length,/Apache License\s+Version 2\.0, January 2004/.test(s9),/Copyright \(C\) 2012-present   SheetJS LLC/.test(s9)].join(),
        // 4 = cele patru biblioteci MIT de pe CDN, + 1 = partea MIT (Feather) din licenta Lucide (0.33); restul = textele din
        // mdb-reader.bundle.js care contin aceeasi fraza (0.30, 5)
        'true,'+(5+vm.runInContext('MDB_BUNDLE_LICENSES',ctx).reduce(function(a,p){return a+p.texts.reduce(function(b,x){return b+(x.text.match(/Permission is hereby granted, free of charge/g)||[]).length},0)},0))+',true,true');
      // 0.30 (5) - mdb-reader: fiecare pachet din bundle, cu textele; nicio fraza „nu sunt inca reproduse”
      var _mb=vm.runInContext('MDB_BUNDLE_LICENSES',ctx);
      t(L+': mdb-reader: toate pachetele din bundle apar cu licenta si textele lor (inclusiv nota zlib), fara mentiunea ca lipsesc',
        [_mb.every(function(p){return s9.indexOf('<strong>'+ctx.esc(p.pkg)+'</strong> — '+ctx.esc(p.lic))>=0&&p.texts.every(function(x){return s9.indexOf(ctx.esc(x.text))>=0})}),
         /not reproduced here yet|nu sunt inca reproduse/.test(d),/This notice may not be removed or altered from any source distribution/.test(s9),(E?/55 npm packages \(58 package versions\)/:/55 pachete npm \(58 versiuni de pachet\)/).test(s9)].join(), 'true,false,true,true');
      t(L+': SheetJS are nota de atribuire (fara fisier NOTICE in pachet)', s9.indexOf('xlsx.js (C) 2013-present SheetJS')>=0&&(E?/package has no NOTICE file/:/pachetul nu are fisier NOTICE/).test(s9), true);
      t(L+': sectiunea 8 da versiunea si suma SHA-256 a fiecarei biblioteci', _SB3.every(function(l){return s8.indexOf('SHA-256 '+l.sha)>=0&&s8.indexOf(l.v)>=0}), true);
      t(L+': sectiunea 4: bibliotecile sunt incluse in fisier, nimic din retea', [(E?/included in the file, nothing is downloaded/:/incluse in fisier, nu se descarca nimic/).test(s4),(E?/loaded from the network/:/incarcate din retea/).test(d),/downloaded when the application is first opened|Se descarca la prima deschidere/.test(d)].join(), 'true,false,false');
      t(L+': verificarea versiunii: implicit pornita (bifa bifata), oprita = doar la buton, si F12 nu mai promite version.json', [d===on,/id="sec-upd-auto" checked/.test(on),/id="sec-upd-auto" onchange/.test(off),
        (E?/only when you press “Check for a new version”/:/doar cand apasati „Cauta o versiune noua”/).test(off),(E?/at start-up and when you press/:/la pornire si cand apasati/).test(off),/and version\.json|si version\.json/.test(off),/and version\.json|si version\.json/.test(on)].join(), 'true,true,true,true,false,false,true');
    });
    var _in3=fs.readFileSync(SRC+'init.js','utf8'),_sy3=fs.readFileSync(SRC+'sync.js','utf8');
    t('updateCheckAuto: pornita implicit (lipsa / true), oprita doar cu false', [vm.runInContext('(function(){var c=CFG.update_check_auto,r=[];delete CFG.update_check_auto;r.push(updateCheckAuto());CFG.update_check_auto=true;r.push(updateCheckAuto());CFG.update_check_auto=false;r.push(updateCheckAuto());if(c===undefined)delete CFG.update_check_auto;else CFG.update_check_auto=c;return r.join()})()',ctx)].join(), 'true,true,false');
    t('setarea e pe calculator (protectedKeys), iar pornirea verifica doar prin _updateCheckStartup (si cererea catre service worker)', [/'update_check_auto'\]/.test(_sy3.slice(_sy3.indexOf('const protectedKeys=['),_sy3.indexOf('const protectedKeys=[')+600)),
      /setTimeout\(_updateCheckStartup,4000\)/.test(_in3),!/setTimeout\(checkForUpdate,/.test(_in3),!/Force SW update check on page load/.test(_in3)&&(_in3.match(/reg\.update\(\)/g)||[]).length,/function _updateCheckStartup\(\)\{\s*if\(!updateCheckAuto\(\)\)return;/.test(_in3)].join(), 'true,true,true,3,true');   // 3 = checkForUpdate (versiune noua), _updateCheckStartup, butonul „Actualizeaza acum” din banner
    t('index.html incarca licenses.js inaintea paginii de securitate (ajutor.js)', (function(h){return h.indexOf('js/licenses.js')>0&&h.indexOf('js/licenses.js')<h.indexOf('js/ajutor.js')})(fs.readFileSync(path.join(SRC,'..','index.html'),'utf8')), true);
  }
  console.log('\n── Bibliotecile din fisier (0.30, punctul 1): src/lib fata de LIBRARIES.md ──');
  {
    var _lc1=require(path.join(__dirname,'eu-tools','libs_check.js')).check();
    t('fiecare fisier din src/lib e in LIBRARIES.md, cu suma SHA-256 de acolo (nimic editat, nimic in plus)', _lc1.ok?'ok':_lc1.errors.join(' | '), 'ok');
    t('cele cinci biblioteci de pe CDN + mdb-reader + iconitele Lucide (0.33), cu pachetul si licenta', _lc1.rows.filter(function(r){return /\.js$/.test(r.file)}).map(function(r){return r.pkg.split(' ')[0]+' '+r.lic}).join(', '),
      'chart.js@4.4.1 MIT, chartjs-plugin-annotation@3.0.1 MIT, file-saver@2.0.5 MIT, docx@8.5.0 MIT, @e965/xlsx@0.20.3 Apache-2.0, mdb-reader@3.2.0 MIT, lucide-static@1.48.0 ISC');
    t('fiecare biblioteca din npm are licenta ei in src/lib/licenses', _lc1.rows.filter(function(r){return /\.js$/.test(r.file)&&!/bundle/.test(r.pkg)}).every(function(r){return _lc1.rows.some(function(l){return /^licenses\//.test(l.file)&&l.pkg===r.pkg})}), true);
    // 0.30 (5) - continutul lui mdb-reader.bundle.js (inventarul reconstituit): fiecare pachet are randul de licenta si integritatea lui
    var _inv1=JSON.parse(fs.readFileSync(path.join(__dirname,'eu-tools','mdb_bundle_inventory.json'),'utf8')).packages;
    var _bRows1=_lc1.rows.filter(function(r){return /^licenses\/mdb-reader-bundle\//.test(r.file)});
    t('mdb-reader.bundle.js: fiecare pachet din inventar ('+_inv1.length+' versiuni) are licenta in src/lib/licenses si rand in LIBRARIES.md, si nimic in plus',
      [_inv1.every(function(p){return p.files.length>0&&p.files.every(function(f){return _bRows1.some(function(r){return r.file===f.file&&r.pkg===p.id&&r.sha===f.sha&&r.lic===p.licence})})}),
       _bRows1.every(function(r){return _inv1.some(function(p){return p.id===r.pkg})}),_inv1.every(function(p){return !!_lc1.integ[p.id]})].join(), 'true,true,true');
    t('mdb-reader.bundle.js: pachetele cu licenta speciala (ISC, BSD-3-Clause, MIT AND Zlib cu nota zlib, MIT AND BSD-3-Clause)',
      _inv1.filter(function(p){return p.licence!=='MIT'}).map(function(p){return p.id+'='+p.licence+'('+p.files.length+')'}).join(' '),
      'ieee754@1.2.1=BSD-3-Clause(1) inherits@2.0.4=ISC(1) pako@2.1.0=(MIT AND Zlib)(2) sha.js@2.4.12=(MIT AND BSD-3-Clause)(1)');
    t('src/js/licenses.js e exact ce scrie licenses_js.js din LIBRARIES.md (textele verbatim)', require(path.join(__dirname,'eu-tools','licenses_js.js')).build()===fs.readFileSync(SRC+'licenses.js','utf8'), true);
  }
  console.log('\n── 0.42 (H1, C16 punctul 2): harta HelicsWin generata din ReferencePPS.mdb (helicwin_code_map_gen.js) ──');
  // 0.44 (P4): ref/ReferencePPS.mdb nu e in instantaneul public (D4); acolo blocul e SARIT, tiparit, nenumarat
  if(!fs.existsSync(path.join(__dirname,'eu-tools','ref','ReferencePPS.mdb')))console.log('  SARIT: ref/ReferencePPS.mdb nu e in instantaneul public (D4); verificarea generatorului ruleaza in repo-ul privat');
  else {
    var _hg=require(path.join(__dirname,'eu-tools','helicwin_code_map_gen.js')),_hgS=_hg.build();
    t('helicwin_code_map.js e exact ce scrie generatorul din ref/ReferencePPS.mdb (--check)', _hgS===fs.readFileSync(SRC+'pps_adapters/helicwin_code_map.js','utf8'), true);
    t('antetul: GENERATED — DO NOT EDIT, schema 12 si md5-ul fisierului sursa', /GENERATED — DO NOT EDIT[\s\S]*schema 12, md5 2d0bce97d1efab4b1cbdfd95a964dc3f/.test(_hgS.slice(0,600)), true);
    // valorile de pana la 0.41 (scrise atunci cu un script PowerShell, fisierul de la fe1c771) fata de cele generate: lista cu lista
    var _hgN='HWN_AMU_IND,HWN_AMU_ROU,HWN_AMU_DIA,HWN_AMU_CHANGE,HWN_AMU_REA,HWN_GENDER,HWN_P_MC,HWN_YESNO,HWN_P_SURG,HWN_AMU_ATC,HWN_ATC_NAMES,HWN_HAI_ORI,HWN_HAI_B_ORI,HWN_HAI_ADM,HWN_IR_SIR,HWN_IR_PDR'.split(',');
    var _hgLd=function(src){var c={};c.window=c;vm.createContext(c);vm.runInContext(src+';globalThis.__C={'+_hgN.map(function(n){return n+':'+n}).join(',')+'}',c);return c};
    var _hgOld=null;try{_hgOld=require('child_process').execFileSync('git',['show','fe1c771:src/js/pps_adapters/helicwin_code_map.js'],{cwd:path.join(__dirname,'..'),encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){}
    if(_hgOld){var _hgA=_hgLd(_hgOld),_hgB=_hgLd(_hgS);
      t('valorile de la fe1c771 = cele generate, pe toate cele 16 constante (cele 15 liste, HWN_YESNO, HWN_ATC_NAMES): diferite', _hgN.filter(function(n){return JSON.stringify(_hgA.__C[n])!==JSON.stringify(_hgB.__C[n])}).join(' ')||'niciuna', 'niciuna');
      // H2 adauga liste si rezolvitori dupa cele vechi: cheile vechi raman primele, in aceeasi ordine; codul vechi ramane byte cu byte
      t('exportul window.HelicWinCodeMap: cheile de pana la 0.41 raman primele, in aceeasi ordine (H2 adauga dupa ele)', (function(){var a=Object.keys(_hgA.window.HelicWinCodeMap),b=Object.keys(_hgB.window.HelicWinCodeMap);return JSON.stringify(b.slice(0,a.length))===JSON.stringify(a)&&b.length>a.length})(), true);
      t('partea de cod de pana la 0.41 (rezolvitorii pana la atcName) neschimbata', (function(){var e='function atcName(code) { return (code && HWN_ATC_NAMES[code]) || null; }\n';return _hgOld.slice(_hgOld.indexOf('// -- Helper'),_hgOld.indexOf(e)+e.length)===_hgS.slice(_hgS.indexOf('// -- Helper'),_hgS.indexOf(e)+e.length)})(), true);
    }else t('valorile de la fe1c771: commitul nu e in clona (git show fe1c771)', false, true);
    t('fara randul cu codul gol (ID 1) si fara chei care nu sunt id-uri sortate numeric', _hgN.filter(function(n){return n!=='HWN_ATC_NAMES'}).filter(function(n){var k=Object.keys(_hgLd(_hgS).__C[n]);return k.indexOf('1')>=0||k.join()!==k.slice().sort(function(a,b){return a-b}).join()}).join(' ')||'toate', 'toate');
    var _hgE=_hg.etalon();
    t('etalonul (--etalon): 132 de tabele, 1 529 de randuri, schema 12, fara tbl_amu_brand si settings', [_hgE.tableCount,_hgE.rowCount,_hgE.source.schemaVersion,'tbl_amu_brand' in _hgE.tables,'settings' in _hgE.tables].join(' '), '132 1529 12 false false');
    t('listele da / nu ale adaptorului (p_cl, p_pl, p_uc, p_mv, p_has_hai, p_has_amu) au aceleasi id-uri: o singura harta HWN_YESNO', JSON.stringify(_hgLd(_hgS).__C.HWN_YESNO), '{"2":false,"3":null,"4":true}');
  }
  console.log('\n── 0.42 (H2, C16 punctul 3): listele noi, adaptorul helicwin_mdb@1.4, IR v1.3, ppsMoGroup pe ASTGroupCode (D12, D13) ──');
  {
    var _hgP=path.join(__dirname,'eu-tools','ref','ReferencePPS.mdb'),_M2=ctx.HelicWinCodeMap,_R2=fs.existsSync(_hgP)?require(path.join(__dirname,'eu-tools','helicwin_code_map_gen.js')).readTables(_hgP).T:null,_k2=function(o){return Object.keys(o).length};   // 0.44 (P4): null in instantaneul public (D4)
    t('harta: listele noi si marimile lor (fara randul cu codul gol)', ['HWN_HAI_MO','HWN_HAI_MO_AST','HWN_HAI_MO_MIN','HWN_HAI_SITE','HWN_HAI_SITE_GROUP','HWN_W_SPEC','HWN_W_CONSPEC','HWN_H_TYPE','HWN_HAI_I_ID','HWN_HAI_CURWARD','HWN_HAI_VASO','HWN_IR_SIR2'].map(function(n){return n+' '+_k2(_M2[n])}).join(', '),
      'HWN_HAI_MO 152, HWN_HAI_MO_AST 152, HWN_HAI_MO_MIN 152, HWN_HAI_SITE 71, HWN_HAI_SITE_GROUP 71, HWN_W_SPEC 13, HWN_W_CONSPEC 60, HWN_H_TYPE 5, HWN_HAI_I_ID 4, HWN_HAI_CURWARD 3, HWN_HAI_VASO 3, HWN_IR_SIR2 5');
    t('microorganismele: id-urile exportului real (C16) -> codul din sase litere', [7,51,52,55,79,103,116,153].map(function(i){return i+'='+_M2.HWN_HAI_MO[i]}).join(' '), '7=ACIBAU 51=ENCFAE 52=ENCFAI 55=ESCCOL 79=KLEPNE 103=PSEAER 116=STAAUR 153=CANAUR');
    t('grupa de markeri (ASTGroupCode) si MinGroupCode pe cod; CANAUR fara grupa', ['STAAUR','ENCFAE','ESCCOL','KLEPNE','PSEAER','ACIBAU','CANAUR'].map(function(c){return c+':'+_M2.HWN_HAI_MO_AST[c]+'/'+_M2.HWN_HAI_MO_MIN[c]}).join(' '), 'STAAUR:STAAUR/STAAUR ENCFAE:ENC/ENCSPP ESCCOL:NE/ESCCOL KLEPNE:NE/KLESPP PSEAER:PSEAER/PSEAER ACIBAU:ACI/ACISPP CANAUR:null/null');
    t('specialitatea sectiei (tbl_ward_den1_w_spec): 2..14', JSON.stringify(_M2.HWN_W_SPEC), '{"2":"PED","3":"NEO","4":"ICU","5":"MED","6":"SUR","7":"GO","8":"GER","9":"PSY","10":"RHB","11":"OTH","12":"MIX","13":"UNK","14":"LTC"}');
    if(!_R2)console.log('  SARIT: tbl_pats_w_conspec / tbl_ward_den2_w_conspec din ref/ReferencePPS.mdb (nu e in instantaneul public, D4)');
    else t('specialitatea pacientului din tbl_pats_w_conspec (61 de randuri), nu din tbl_ward_den2_w_conspec (59)', [_R2.tbl_pats_w_conspec.length,_R2.tbl_ward_den2_w_conspec.length,_M2.HWN_W_CONSPEC[2],_M2.HWN_W_CONSPEC[52],_M2.HWN_W_CONSPEC[60],_M2.HWN_W_CONSPEC[61]].join(' '), '61 59 SURGEN O MEDCOV ICUCOV');
    t('tipul spitalului: id-urile 15-19', JSON.stringify(_M2.HWN_H_TYPE), '{"15":"PRIM","16":"SEC","17":"TERT","18":"SPEC","19":"UNK"}');
    t('i_id / i_currentward / i_vasopressor / ir_sir2', [JSON.stringify(_M2.HWN_HAI_I_ID),JSON.stringify(_M2.HWN_HAI_CURWARD),JSON.stringify(_M2.HWN_HAI_VASO),JSON.stringify(_M2.HWN_IR_SIR2)===JSON.stringify(_M2.HWN_IR_SIR)].join(' '), '{"2":"N","3":"UNK","4":"Y","5":"NA"} {"2":"N","3":"UNK","4":"Y"} {"2":"N","3":"UNK","4":"Y"} true');
    t('siturile: id -> cod, cu SiteGroupCode', [6,18,15].map(function(i){var c=_M2.HWN_HAI_SITE[i];return i+'='+c+'/'+_M2.HWN_HAI_SITE_GROUP[c]}).join(' '), '6=PN1/PN 18=BSI/BSI 15=UTI-A/UTI');
    // dovada D13: pe toate codurile listei, grupa din ASTGroupCode = grupa dedusa pana acum din prefixele din sase litere
    var _ast2={STAAUR:'sau',ENC:'enc',NE:'ebl',PSEAER:'pae',ACI:'aci'},_dif2=[],_n2=0,_cnt2={};
    Object.keys(_M2.HWN_HAI_MO).forEach(function(id){var c=_M2.HWN_HAI_MO[id],a=_M2.HWN_HAI_MO_AST[c],g1=a?_ast2[a]:null,g2=ctx._ppsMoGroupPrefix(c);_n2++;_cnt2[g1]=(_cnt2[g1]||0)+1;if(g1!==g2||(a&&!g1))_dif2.push(c+' AST '+a+' prefix '+g2)});
    t('pe toate cele 152 de microorganisme cu cod: grupa din ASTGroupCode = grupa din prefix (diferente)', _n2+' coduri, '+(_dif2.join(', ')||'0 diferente'), '152 coduri, 0 diferente');
    t('aceleasi 152: cate pe grupa (null = fara markeri, intre ele CANAUR)', JSON.stringify(_cnt2), '{"null":114,"aci":6,"ebl":26,"enc":4,"pae":1,"sau":1}');
    t('ASTGroupCode are doar cele cinci grupe ale markerilor', Object.keys(_M2.HWN_HAI_MO_AST).map(function(c){return _M2.HWN_HAI_MO_AST[c]}).filter(function(a,i,l){return a&&l.indexOf(a)===i}).sort().join(','), 'ACI,ENC,NE,PSEAER,STAAUR');
    t('ppsMoGroup cu harta: codurile listei pe grupa lor, codurile scurte tot null', _grp(['STAAUR','ENCFAE','ESCCOL','KLEPNE','PRTMIR','PSEAER','ACIBAU','CANAUR','MORCAT','SAU','ECO','KPN','PAE']), 'STAAUR=sau ENCFAE=enc ESCCOL=ebl KLEPNE=ebl PRTMIR=ebl PSEAER=pae ACIBAU=aci CANAUR=null MORCAT=null SAU=null ECO=null KPN=null PAE=null');
    // grupa o decide ASTGroupCode, nu prefixul: o harta falsa care pune ESCCOL la ACI
    var _f2={};_f2.window=_f2;vm.createContext(_f2);vm.runInContext(fs.readFileSync(SRC+'pps.js','utf8').match(/var PPS_MO_GROUPS[\s\S]*?\nfunction ppsMarkerCounts[\s\S]*?\n\}\n/)[0],_f2);
    _f2.HelicWinCodeMap={moAstGroup:function(c){return c==='ESCCOL'?'ACI':c==='STAAUR'?null:undefined}};
    t('grupa din harta bate prefixul; un cod in afara listei cade pe prefix (rezerva)', ['ESCCOL','STAAUR','KLEPNE'].map(function(c){return c+'='+_f2.ppsMoGroup(c)}).join(' '), 'ESCCOL=aci STAAUR=null KLEPNE=ebl');
    // un IR din tabele cu id-uri, ca exportul real: inainte de H2 microorganism ramanea '116', deci II.6 iesea 0 / 0
    var _tb2=function(res){return {tbl_hosp:[{h_code:'H'}],tbl_hosp_data:[{s_dt_st:'2026-05-11',s_dt_end:'2026-05-29',h_type:16}],tbl_ward:[{w_code:'W1'}],tbl_ward_den1:[{w_code:'W1',s_dt:'2026-05-12',w_spec:4,w_pats:9}],
      tbl_pats:[1,2,3,4,5,6,7,8,9].map(function(i){return {p_id:i,w_code:'W1',s_dt:'2026-05-12',p_sex:2,p_has_hai:4,p_has_amu:2}}),
      tbl_hai:[1,2,3,4,5,6,7,8,9].map(function(i){return {p_id:i,i_site:18,i_ori:2,i_adm:2,i_id:4,i_currentward:4,i_vasopressor:2}}),tbl_hai_res:res,tbl_amu:[]}};
    var _res2=[[1,116,'OXA',4,'GLY',2],[2,116,'OXA',2],[3,51,'GLY',4],[4,55,'C3G',3,'CAR',2],[5,79,'C3G',4,'CAR',4],[6,103,'CAR',3],[7,7,'CAR',4],[8,153,'CAR',4],[9,116,'OXA',5]];
    var _ids2=_res2.map(function(r){return {p_id:r[0],i_site:18,i_mo:r[1],ir_ab1:r[2],ir_sir1:r[3],ir_ab2:r[4]||null,ir_sir2:r[5]||null,ir_pdr:2}});
    var _ir2=ctx.helicwinIR(_tb2(_ids2),null,{});
    t('IR cu id-uri: microorganismele si S/I/R rezolvate (5 = U nu intra in numitor)', _ir2.resistance.map(function(r){return r.microorganism+':'+r.marker1.sir}).join(' '), 'STAAUR:R STAAUR:S ENCFAE:R ESCCOL:I KLEPNE:R PSEAER:I ACIBAU:R CANAUR:R STAAUR:U');
    t('IR cu id-uri: ppsMarkerCounts numara (II.6 nu mai iese gol)', _mkS(ctx.ppsMarkerCounts(_ir2)), 'mrsa 1/2, vrsa 0/1, vre 1/1, c3g 2/2, carEbl 1/2, carPae 1/1, carAci 1/1');
    var _cod2=_res2.map(function(r){return {p_id:r[0],i_site:'BSI',i_mo:_M2.HWN_HAI_MO[r[1]],ir_ab1:r[2],ir_sir1:_M2.HWN_IR_SIR[r[3]],ir_ab2:r[4]||null,ir_sir2:r[5]?_M2.HWN_IR_SIR2[r[5]]:null,ir_pdr:'N'}});
    t('aceleasi izolate scrise cu coduri (rezerva): aceleasi cifre', _mkS(ctx.ppsMarkerCounts(ctx.helicwinIR(_tb2(_cod2),null,{}))), _mkS(ctx.ppsMarkerCounts(_ir2)));
    t('demo-ul englezesc (IR scris cu coduri): aceleasi cifre ca pana la H2', _mkS(ctx.ppsMarkerCounts(_irEn2.ir)), 'mrsa 1/3, vrsa 0/3, vre 1/2, c3g 3/5, carEbl 1/5, carPae 1/2, carAci 1/1');
    // campurile rezolvate
    var _h2=_ir2.hais[0],_p2=_ir2.patients[0];
    t('spitalul / sectia / pacientul: tipul, specialitatea, specialitatea pacientului ca coduri', [_ir2.hospital.type,_ir2.wards[0].specialty,String(_p2.consultingSpecialty)].join(' '), 'SEC ICU null');
    t('IAAM: situl, prezenta la internare din HWN_HAI_ADM, relevantDevice / associatedCurrentWard / vasopressor', [_h2.site,_h2.presentOnAdmission,_h2.relevantDevice,_h2.associatedCurrentWard,_h2.vasopressor,_h2.onVasopressor,_h2.haiId,_h2.currentWardCode].join(' '), 'BSI false Y Y N false Y Y');
    var _adm2=function(v){var t3=_tb2([]);t3.tbl_hai=[{p_id:1,i_site:18,i_adm:v}];return String(ctx.helicwinIR(t3,null,{}).hais[0].presentOnAdmission)};
    t('i_adm prin HWN_HAI_ADM: 4 (Y) si „Y” = prezenta la internare; 2, 3 (UNK), gol nu', [4,'Y','y',2,3,null].map(_adm2).join(' '), 'true true true false false false');
    t('adaptorul nu mai compara i_adm cu 4', /admRaw === 4|i_adm === 4/.test(fs.readFileSync(SRC+'pps_adapters/helicwin_mdb.js','utf8')), false);
    var _na2=_tb2([]);_na2.tbl_hai=[{p_id:1,i_site:6,i_id:5,i_currentward:3,i_vasopressor:3}];var _hna2=ctx.helicwinIR(_na2,null,{}).hais[0];
    t('NA la dispozitiv (alte situri), UNK la sectie si vasopresor; onVasopressor null', [_hna2.relevantDevice,_hna2.associatedCurrentWard,_hna2.vasopressor,String(_hna2.onVasopressor)].join(' '), 'NA UNK UNK null');
    // id-uri care nu sunt in liste: HW:<CAMP>-<id> + avertisment, ca la AMU
    var _bad2=_tb2([{p_id:1,i_site:999,i_mo:999,ir_ab1:'OXA',ir_sir1:99,ir_pdr:99}]);_bad2.tbl_hosp_data[0].h_type=3;_bad2.tbl_ward_den1[0].w_spec=99;_bad2.tbl_pats[0].w_conspec=999;_bad2.tbl_hai=[{p_id:1,i_site:999,i_adm:9,i_id:9,i_currentward:9,i_vasopressor:9}];
    var _ib2=ctx.helicwinIR(_bad2,null,{}),_rb2=_ib2.resistance[0],_hb2=_ib2.hais[0];
    t('id necunoscut -> HW:<CAMP>-<id>', [_ib2.hospital.type,_ib2.wards[0].specialty,_ib2.patients[0].consultingSpecialty,_hb2.site,_hb2.relevantDevice,_hb2.associatedCurrentWard,_hb2.vasopressor,_rb2.site,_rb2.microorganism,_rb2.marker1.sir,_rb2.pdr].join(' '),
      'HW:HTYPE-3 HW:SPEC-99 HW:CONSPEC-999 HW:SITE-999 HW:ID-9 HW:CURWARD-9 HW:VASO-9 HW:SITE-999 HW:MO-999 HW:SIR1-99 HW:PDR-99');
    t('si avertismentele lor', _ib2._source.warnings.filter(function(w){return /unresolved|PDR value/.test(w)}).join(' | '),
      'hospital type has an unresolved code (HW:HTYPE-3) | 1 wards have an unresolved specialty code (HW:-prefixed) | 1 patients have an unresolved consultant specialty code (HW:-prefixed) | 1 HAI records have unresolved codes (HW:-prefixed) | 1 resistance records have a PDR value outside N/P/C/UNK (HW:-prefixed) | 1 resistance records have unresolved codes (HW:-prefixed)');
    t('IR-ul cu id-uri cunoscute nu are avertismente de coduri', _ir2._source.warnings.filter(function(w){return /unresolved|PDR value/.test(w)}).length, 0);
    // fara harta incarcata: orice numar = HW:<CAMP>-<id>
    var _nm2={console:console};_nm2.window=_nm2;vm.createContext(_nm2);vm.runInContext(fs.readFileSync(SRC+'pps_adapters/helicwin_mdb.js','utf8'),_nm2);
    var _inm2=_nm2.helicwinIR(_tb2(_ids2.slice(0,1)),null,{});
    t('fara helicwin_code_map.js: id-urile raman HW:<CAMP>-<id>, nu se ghiceste', [_inm2.wards[0].specialty,_inm2.resistance[0].microorganism,_inm2.resistance[0].marker1.sir,_inm2.hais[0].relevantDevice].join(' '), 'HW:SPEC-4 HW:MO-116 HW:SIR1-4 HW:ID-4');
    // D12: cele trei clauze ale protocolului v6.1, verbatim in comentariul adaptorului
    var _hw2=fs.readFileSync(SRC+'pps_adapters/helicwin_mdb.js','utf8').replace(/\n\/\/ +/g,' ');
    t('D12: clauzele relevant device / associated to current ward / vasopressor, verbatim', ['Relevant device in situ: yes/no/unknown. To be specified for PN, BSI, NEO-LCBI, NEO-CNSB and UTI only.','used to apply CDC definition of device-associated infection','An HAI is associated with the current ward if the infection started on day 3 or later after admission to the current ward','fewer than 48 hours (two calendar days) after discharge for other HAIs.','was initiated for the treatment of the consequences of the HAI (marker of septic shock).'].filter(function(x){return _hw2.indexOf(x)<0}).length, 0);
    var _doc2=fs.readFileSync(path.join(__dirname,'..','docs','PPS_IR_SCHEMA.md'),'utf8');
    // „9 = unknown” ramane doar in frazele care spun ca era gresit; nicio regula si niciun rand din tabele nu il mai afirma
    var _doc9=_doc2.split('\n').filter(function(l){return /9 ?= ?unknown/i.test(l)&&!/until 0\.42|up to v1\.2|was wrong/i.test(l)});
    t('docs/PPS_IR_SCHEMA.md: v1.3 in antet si in istoric, haiId / currentWardCode deprecated, conventia da / nu cu 3 = UNK (nu „9 = unknown”)', [/\*\*Schema ID\*\*: `ECDC-PPS-IR-v1\.3`/.test(_doc2),/- \*\*v1\.3\*\* \(IPC Manager 0\.42, adapter `helicwin_mdb@1\.4`/.test(_doc2),/\| `haiId` \|[^\n]*Deprecated/.test(_doc2),/\| `currentWardCode` \|[^\n]*Deprecated/.test(_doc2),/\*\*Boolean derivation convention\*\*:[^\n]*`2 = N`, `3 = UNK`, `4 = Y`/.test(_doc2),_doc9.length].join(','), 'true,true,true,true,true,0');
  }
  console.log('\n── O singura paleta (0.32, punctul 35): styles.css si palette.js ──');
  {
    var _css1=fs.readFileSync(path.join(SRC,'..','styles.css'),'utf8'),_pc={};vm.createContext(_pc);
    vm.runInContext(fs.readFileSync(SRC+'palette.js','utf8')+';globalThis.PAL_DOC=PAL_DOC;globalThis.PAL_ROLES=PAL_ROLES',_pc);
    var _pb1=_css1.slice(_css1.indexOf('/* PALETA'),_css1.indexOf('/* /PALETA */')),_pRoot1=(_pb1.match(/:root\{([^}]*)\}/)||[])[1]||'',_pDark1=(_pb1.match(/\.dark\{([^}]*)\}/)||[])[1]||'';
    var _vars1=function(b){var o={};b.replace(/--c-([\w-]+):([^;]+)/g,function(m,k,v){o[k]=v.trim()});return o},_lv1=_vars1(_pRoot1),_dv1=_vars1(_pDark1);
    t('blocul PALETA e la inceputul lui styles.css (dupa antetul SPDX, 0.44), cu :root si .dark', [_css1.replace(/^\/\* SPDX-[\s\S]*?\*\/\n/,'').indexOf('/* PALETA')===0, !!_pRoot1, !!_pDark1].join(), 'true,true,true');
    t('fiecare rol are valoare in ambele teme (PAL_ROLES)', _pc.PAL_ROLES.filter(function(r){return !_lv1[r]||!_dv1[r]}).join(' ')||'toate', 'toate');
    // 1.0+ J9a (decizia D-4 a userului, 02.12.2026; aplicata la J9, 08.12.2026) - documentele Word si graficele lor iau valorile modului deschis:
    // PAL_DOC = :root din styles.css pe fiecare rol (in afara de surface, care pe ecran e var(--card)). Intre J1a si J9 difereau neutral,
    // neutral-bg, chart-text si chart-grid; orice diferenta noua pica.
    t('paleta documentelor (PAL_DOC) = valorile modului deschis din styles.css (in afara de surface)', _pc.PAL_ROLES.filter(function(r){return r!=='surface'&&_pc.PAL_DOC[r].toLowerCase()!==_lv1[r].toLowerCase()}).join(' ')||'aceleasi', 'aceleasi');
    // 1.0+ J9b (conditia 4 a lui Fable, 08.12.2026) - pornirea aplicatiei instalate e fara cusatura: patratul iconitei (src/icon.svg) =
    // background_color din manifest; bara browserului: theme-color din index.html = theme_color din manifest = --sb din modul deschis.
    // Iconita e „maskable”, deci patratul e plin (fara colturi rotunjite, adica fara pixeli transparenti) si fara text; zona sigura o
    // masoara dev-tools/eu-tools/app_icon.js --check (pe imagine).
    var _mf9=JSON.parse(fs.readFileSync(SRC+'../manifest.json','utf8')),_ix9=fs.readFileSync(SRC+'../index.html','utf8'),_sv9=fs.readFileSync(SRC+'../icon.svg','utf8');
    var _sb9=((_css1.match(/:root\{[^}]*?--sb:(#[0-9A-Fa-f]{6})/)||_css1.match(/--bg:#[0-9A-Fa-f]{6};--card:#[0-9A-Fa-f]{6};--sb:(#[0-9A-Fa-f]{6})/)||[])[1])||'?';
    var _sq9=((_sv9.match(/<rect width="512" height="512" fill="(#[0-9A-Fa-f]{6})"\/>/)||[])[1])||'?';
    var _tc9=((_ix9.match(/<meta name="theme-color" content="(#[0-9A-Fa-f]{6})">/)||[])[1])||'?';
    t('patratul iconitei = background_color din manifest; theme-color (index.html) = theme_color (manifest) = --sb (modul deschis)',
      [_sq9===_mf9.background_color, _tc9===_mf9.theme_color, _mf9.theme_color===_sb9], [true, true, true]);
    t('iconita: patrat plin, fara colturi rotunjite si fara text; icon-512 e „any maskable”', [/<rect width="512" height="512" fill="#[0-9A-Fa-f]{6}"\/>/.test(_sv9), /<text\b/.test(_sv9),
      (_mf9.icons.find(function(i){return i.src==='icon-512.png'})||{}).purpose], [true, false, 'any maskable']);
    var _L1=function(h){h=h.replace('#','');return [0,2,4].map(function(i){var v=parseInt(h.substr(i,2),16)/255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce(function(a,v,i){return a+v*[.2126,.7152,.0722][i]},0)};
    var _cr1=function(a,b){var x=_L1(a),y=_L1(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    var _txt1=['neutral','ok','warn-ink','alarm','info','nodata'];
    // 1.0+ J1a - fundalul cardului se citeste din styles.css (baza :root / .dark din afara PALETEI), nu se mai scrie aici (#1E293B pana la J)
    var _cardL1=((_css1.match(/:root\{--onAccent[\s\S]*?--card:(#[0-9A-Fa-f]{6})/)||[])[1])||'?',_cardD1=((_css1.match(/\.dark\{--bg:#[0-9A-Fa-f]{6};--card:(#[0-9A-Fa-f]{6})/)||[])[1])||'?';
    t('fundalul cardului citit din styles.css (deschis / intunecat)', _cardL1+' / '+_cardD1, '#FFFFFF / #132533');
    t('text pe card: >= 4,5:1 in modul deschis, >= 6,35:1 in cel intunecat (--card din styles.css)',
      _txt1.filter(function(r){return _cr1(_lv1[r],_cardL1)<4.5||_cr1(_dv1[r],_cardD1)<6.35}).join(' ')||'toate trec', 'toate trec');
    t('text pe nuanta lui (-bg): >= 4,5:1 deschis, >= 6,35:1 intunecat',
      ['neutral','ok','alarm','info','nodata'].concat(['warn']).filter(function(r){var ink=r==='warn'?'warn-ink':r;return _cr1(_lv1[ink],_lv1[r+'-bg'])<4.5||_cr1(_dv1[ink],_dv1[r+'-bg'])<6.35}).join(' ')||'toate trec', 'toate trec');
    t('seriile: sase culori diferite pe fiecare tema', [1,2,3,4,5,6].map(function(i){return _lv1['s'+i]}).filter(function(v,i,a){return a.indexOf(v)===i}).length+' / '+[1,2,3,4,5,6].map(function(i){return _dv1['s'+i]}).filter(function(v,i,a){return a.indexOf(v)===i}).length, '6 / 6');
    vm.runInContext(fs.readFileSync(SRC+'palette.js','utf8')+';globalThis.palA=palA;globalThis.pal=pal;globalThis.palSeriesN=palSeriesN',_pc);
    t('palA: hex scurt, hex lung, rgb()', [_pc.palA('#fff',.5),_pc.palA('#C2410C',.2),_pc.palA('rgb(1, 2, 3)',1)].join(' '), 'rgba(255,255,255,0.5) rgba(194,65,12,0.2) rgba(1,2,3,1)');
    t('pal(rol,true) da paleta documentelor si fara pagina (graficele din Word nu urmeaza tema)', _pc.pal('alarm',true)+' '+_pc.pal('paper',true), '#C2410C #FFFFFF');
    t('palSeriesN: cele sase serii, apoi gri pentru rest', _pc.palSeriesN(8,true).slice(5).join(' '), '#56B4E9 #6B7673 #0072B2');
    // 0.32 (39) - numele vechi raman doar ca aliasuri (o versiune); codul foloseste rolurile
    var _al1=['navy','teal','blue','red','amber','green','warnTxt','urgTxt'],_reAl1=new RegExp('var\\(--('+_al1.join('|')+')(?![\\w-])','g'),_alUse1=[];
    [path.join(SRC,'..','styles.css'),path.join(SRC,'..','index.html')].concat(fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'}).map(function(f){return SRC+f}))
      .forEach(function(f){var m=fs.readFileSync(f,'utf8').match(_reAl1);if(m)_alUse1.push(path.basename(f)+' '+m.length)});
    t('niciun var(--navy / --teal / --blue / --red / --amber / --green / --warnTxt / --urgTxt) in afara aliasurilor (manual.js e copie RO)', _alUse1.join(', ')||'zero', 'zero');
    t('aliasurile sunt definite pe :root si pe .dark, catre roluri', (/^:root,\.dark\{--navy:var\(--c-neutral\);--teal:var\(--c-info\);--blue:var\(--c-neutral\);--red:var\(--c-alarm\);--amber:var\(--c-warn\);--green:var\(--c-ok\);--warnTxt:var\(--c-warn-ink\);--urgTxt:var\(--c-alarm\)\}/m).test(_css1), true);
    // 0.32 (35b) - nicio culoare scrisa direct in src/js in afara exceptiilor declarate (date, documente tiparibile, paleta)
    var _col1='';try{_col1=require('child_process').execFileSync(process.execPath,[path.join(__dirname,'eu-tools','colors.js'),path.join(SRC,'..'),'--check'],{encoding:'utf8'})}catch(e){_col1='ESEC '+(e.stdout||e.message)}
    t('src/js: zero culori scrise direct in afara exceptiilor (colors.js --check)', (_col1.match(/src\/js: (\d+) culori/)||[])[1]+(/^ESEC/.test(_col1)&&!/DIFERA DE PRAG/.test(_col1)?' ESEC':''), '0');
    // K0 (culorile vechi, 06.12.2026): styles.css pe grupuri, fiecare egal cu pragul din css_colors_limits.json (pragurile doar scad; tinta G1-G6 = 0)
    t('styles.css: fiecare grup de culori scrise direct e egal cu pragul lui (colors.js, css_colors_limits.json)', (_col1.match(/DIFERA DE PRAG: ([^\n]*)/)||[])[1]||(/toate egale cu pragul/.test(_col1)?'egale':'lipsa'), 'egale');
    var _ccl=JSON.parse(fs.readFileSync(path.join(__dirname,'eu-tools','css_colors_limits.json'),'utf8')).limits;
    // K7 (cererea lui Fable, nota 9ee4d9a): colors.js numara fiecare forma de culoare scrisa direct (hex, rgb / rgba, nume, hsl / hsla, hwb, lab, lch,
    // oklab, oklch, color()) si lasa in afara transparent / currentColor / inherit si color-mix() din jetoane; pe o foaie de stil temporara, o forma
    // pe regula, numaratoarea G4 (grupul in care cade o regula noua)
    var _cft=require('os').tmpdir()+'/k7col_'+process.pid;try{fs.mkdirSync(_cft+'/js',{recursive:true})}catch(e){}
    var _cfForms=['#123456','rgb(1,2,3)','rgba(1,2,3,.5)','red','RebeccaPurple','hsl(10 50% 50%)','hsla(10,50%,50%,.5)','hwb(10 20% 30%)','lab(50% 20 30)','lch(50% 30 120)','oklab(0.5 0.1 0.1)','oklch(0.5 0.1 200)','color(display-p3 1 0 0)'];
    var _cfAllowed=['transparent','currentColor','inherit','initial','unset','color-mix(in srgb,var(--card) 90%,var(--c-neutral))'];
    var _cfOut=function(rules){fs.writeFileSync(_cft+'/styles.css','/* PALETA */\n:root{--x:#000}\n/* /PALETA */\n'+rules);try{return require('child_process').execFileSync(process.execPath,[path.join(__dirname,'eu-tools','colors.js'),_cft],{encoding:'utf8'})}catch(e){return e.stdout||''}};
    var _cfG4=function(o){return +((o.match(/G4 (\d+)\//)||[])[1])};
    var _cfEach=_cfForms.map(function(c,i){return _cfG4(_cfOut('.k7f'+i+'{color:'+c+'}'))});
    t('colors.js: fiecare forma de culoare scrisa direct e numarata (hex, rgb, rgba, nume, nume cu majuscule, hsl, hsla, hwb, lab, lch, oklab, oklch, color())',
      _cfEach.join(','), _cfForms.map(function(){return 1}).join(','));
    t('colors.js: transparent / currentColor / inherit / initial / unset si color-mix() din jetoane nu sunt numarate; „white-space” nu e culoarea white',
      _cfG4(_cfOut(_cfAllowed.map(function(c,i){return '.k7a'+i+'{color:'+c+'}'}).join('\n')+'\n.k7w{white-space:nowrap}')), 0);
    try{fs.rmSync(_cft,{recursive:true,force:true})}catch(e){}
    t('css_colors_limits.json: pragurile G1-G6 nu cresc peste numaratoarea de pornire a lui K0 (14 / 10 / 19 / 75 / 110 / 19)', ['G1','G2','G3','G4','G5','G6'].every(function(k,i){return _ccl[k]<=[14,10,19,75,110,19][i]}), true);
    // 1.3 - un text din date pus in marcaj fara esc() (esc_static.js; dovada in pagina: esc_probe.js, in afara suitei)
    var _eS=require(path.join(__dirname,'eu-tools','esc_static.js'));
    t('textul din date (nume, date, note, setari, profilul de tara) trece prin esc() in fiecare sir HTML din src/js (esc_static.js)', _eS.run().join('; ')||'0', '0');
    t('esc_static: prinde un camp, o functie de nume si o setare fara esc(); nu prinde textul scapat, textul fara marcaj si conditiile',
      [_eS.scan("x='<td>'+r.notes+'</td>'").length,_eS.scan("x='<b>'+(a?rSec(r.section):'')+'</b>'").length,_eS.scan("x=`<i>${CFG.hospital_name}</i>`").length,
       _eS.scan("x='<td>'+esc(r.notes)+'</td>'").length,_eS.scan("x='Sectia '+rSec(r.section)").length,_eS.scan("x='<td>'+(r.notes?'da':'')+'</td>'").length].join(), '1,1,1,0,0,0');
    t('esc_static: urmareste si o functie din acelasi fisier care intoarce text din date',_eS.scan("function f(a){var due=function(x){return 'termen '+fmtDate(x.due)};return '<td>'+due(a)+'</td>'}").length,1);
    t('esc_static: urmareste variabilele locale (map / join, push), esc() in codul unui handler si esc() intr-un mesaj care nu e marcaj',
      [_eS.scan("function f(m){var g=m.germeni.map(function(x){return x.name}).join(', ');return '<b>'+g+'</b>'}").length,_eS.scan("function f(m){var h='<td>';h+=m.notes;return h}").length,
       _eS.scan("x='<a onclick=\"f('+esc(r.name)+')\">'").length,_eS.scan("x='<a onclick=\"f('+_jsArg(r.name)+')\" title=\"'+esc(r.name)+'\">'").length,
       _eS.scan("confirm('Stergi '+esc(r.name)+'?')").length,_eS.scan("showToast('Gata: '+r.name)").length].join(), '1,1,1,0,1,0');
    // D0 (trecerea prin dialoguri, 07.12.2026; conditiile 1, 7 si 8 ale lui Fable, nota f77fdfa): dialogurile din cod sunt toate in registrul uneltei
    // dlg_geo.js (deschise sau declarate cu motiv), style= pe fisier e egal cu pragul (pragurile doar scad), clasele generate si cele scrise in cod
    // se corespund; pe o copie temporara a lui src, un dialog nou nescris in registru, o clasa scrisa gresit si o regula fara loc in cod sunt prinse
    var _dS=require(path.join(__dirname,'eu-tools','dlg_static.js')),_dR=require(path.join(__dirname,'eu-tools','dlg_registry.js'));
    var _dScan=_dS.scanDialogs(),_dReg=_dR.checkRegistry(_dScan);
    t('dialogurile: fiecare functie din cod care deschide un dialog e in registru (deschisa sau declarata cu motiv), nimic din registru lipsa din cod (dlg_registry.js)',
      [_dReg.missing.join(' ')||'-',_dReg.stale.join(' ')||'-',_dReg.both.join(' ')||'-',_dReg.noReason.join(' ')||'-'].join(' | '), '- | - | - | -');
    var _dIa=_dR.REG.find(function(e){return e.fn==='editIAAM'}).states.map(function(x){return x[0]});
    t('dialogurile: registrul are starile cerute (cei 10 pasi ai fisei IAAM, nou si editare, plus starile de acoperire ale lui D0b; >= 140 de stari in total)',
      [[0,1,2,3,4,5,6,7,8,9].every(function(i){return _dIa.indexOf('nou pas '+i)>=0&&_dIa.indexOf('editare pas '+i)>=0}), _dIa.length>=29, _dReg.states>=140], [true,true,true]);
    var _dLim=JSON.parse(fs.readFileSync(path.join(__dirname,'eu-tools','dlg_style_limits.json'),'utf8')).files,_dCnt=_dS.styleCounts(),_dDiff=[];
    Object.keys(_dCnt).concat(Object.keys(_dLim)).filter(function(k,i,a){return a.indexOf(k)===i}).sort().forEach(function(k){var l=_dLim[k]?_dLim[k].limit:0;if((_dCnt[k]||0)!==l)_dDiff.push(k+' '+(_dCnt[k]||0)+' (prag '+l+')')});
    t('style= pe fisier e egal cu pragul din dlg_style_limits.json (o crestere pica; o scadere coboara pragul in acelasi commit)', _dDiff.join('; ')||'egale', 'egale');
    // numaratoarea de pornire a lui D0 (8a1e7ac): pragurile nu cresc peste ea; fiecare fisier are grupul si motivul a ce ramane
    var _dStart={'js/aes.js':16,'js/ai.js':1,'js/ajutor.js':5,'js/antibiograma.js':29,'js/atp.js':25,'js/audituri.js':13,'js/autocontrol.js':15,'js/biocide.js':273,'js/biocide_ghid.js':110,
      'js/calendar.js':51,'js/config_page.js':19,'js/consum_atb.js':79,'js/dashboard.js':4,'js/deseuri.js':33,'js/documente.js':2,'js/focare.js':19,'js/helpers.js':2,'js/iaam.js':239,
      'js/icd.js':10,'js/init.js':35,'js/instruire.js':35,'js/lab_profiles.js':7,'js/manual.js':22,'js/multian.js':2,'js/obiective.js':9,'js/pps.js':26,'js/rapoarte.js':14,'js/sync.js':5,
      'js/ui.js':17,'js/uvcheck.js':1,'js/wizard.js':4,'js/xdr.js':4,'index.html':16};
    t('dlg_style_limits.json: niciun prag peste numaratoarea de pornire a lui D0 (1142 in 33 de fisiere); fiecare fisier are grup si motiv',
      Object.keys(_dLim).filter(function(k){return !(k in _dStart)||_dLim[k].limit>_dStart[k]||!_dLim[k].group||!(_dLim[k].keep||'').length}).join(' ')||'toate', 'toate');
    var _dCc=_dS.classCheck();
    t('clasele generate (sub #mov, #app-mn, wizard, banner) au loc in cod; clasele din cod din aceleasi familii au regula in styles.css; marcajele declarate inca exista (dlg_static.js)',
      [_dCc.unusedGen.join(' ')||'-',_dCc.missing.join(' ')||'-',_dCc.staleMarker.join(' ')||'-'].join(' | '), '- | - | -');
    var _dTmp=require('os').tmpdir()+'/d0src_'+process.pid;
    try{fs.cpSync(path.join(SRC,'..'),_dTmp,{recursive:true});
      fs.appendFileSync(_dTmp+'/js/aes.js','\nfunction d0DialogNou(){openM(\'x\',\'<div class="syn-d0greseala">y</div>\')}\n');
      fs.appendFileSync(_dTmp+'/styles.css','\n#mov .syn-d0faraloc{color:inherit}\n');
      var _dScanT=_dS.scanDialogs(_dTmp),_dCcT=_dS.classCheck(_dTmp);
      t('dlg_static: pe o copie a lui src, un dialog nou in afara registrului, o clasa scrisa fara regula si o regula fara loc in cod sunt prinse',
        [_dR.checkRegistry(_dScanT).missing.join(' '),_dCcT.missing.map(function(x){return x.split(' ')[0]}).join(' '),_dCcT.unusedGen.join(' ')], ['aes.js:d0DialogNou','syn-d0greseala','syn-d0faraloc']);
    }finally{try{fs.rmSync(_dTmp,{recursive:true,force:true})}catch(e){}}
    // dlg_geo --diff pe doua rulari sintetice: identice = 0; o zi diferita = avertisment (3); un element mutat sau un text schimbat = 1
    var _dG=require(path.join(__dirname,'eu-tools','dlg_geo.js')),_dF=require('os').tmpdir()+'/d0geo_'+process.pid;
    var _dRun=function(date,x,txt){return {date:date,ranAt:date+' 10:00:00',pageToday:date,distMd5:'x',states:{'a | s | en | 1280 | light':{text:txt||'T',els:[{id:'div.md',x:x,y:0,w:10,h:10,fs:'14px',fw:'400',c:'c',bg:'b',ex:_dG.FULL.map(function(){return 'v'}).join('|')}]}}}};
    var _dDf=function(a,b){fs.writeFileSync(_dF+'a.json',JSON.stringify(a));fs.writeFileSync(_dF+'b.json',JSON.stringify(b));var l=console.log;console.log=function(){};try{return _dG.diff(_dF+'a.json',_dF+'b.json')}finally{console.log=l;try{fs.unlinkSync(_dF+'a.json');fs.unlinkSync(_dF+'b.json')}catch(e){}}};
    t('dlg_geo --diff: identice 0, zile diferite 3 (avertisment), un element mutat 1, un text schimbat 1',
      [_dDf(_dRun('2026-12-07',0),_dRun('2026-12-07',0)),_dDf(_dRun('2026-12-07',0),_dRun('2026-12-08',0)),_dDf(_dRun('2026-12-07',0),_dRun('2026-12-07',1)),_dDf(_dRun('2026-12-07',0),_dRun('2026-12-07',0,'U'))], [0,3,1,1]);
    // D0b (cererile 1, 3 si 4 ale lui Fable, nota 8a8bc83): clasele nu sunt diferenta (identitatea = eticheta + id), proprietatile da, si pe un element
    // ascuns; fiecare proprietate CSS scrisa inline in src/js e citita de unealta
    var _dRun2=function(cl,w,hidCol){var P=_dG.ALLP,ex=P.map(function(k){return k==='accentColor'?(hidCol||'auto'):'v'}).join('|');
      return {date:'2026-12-07',ranAt:'2026-12-07 10:00:00',pageToday:'2026-12-07',distMd5:'x',format:2,props:P,exTable:[ex],states:{'a | s | en | 1280 | light':{text:'T',els:[
        {t:'div',cl:cl,x:0,y:0,w:w,h:10,fs:'14px',fw:'400',c:'c',bg:'b',ex:0},{t:'input#f',cl:'',hid:1,fs:'14px',fw:'400',c:'c',bg:'b',ex:0}]}}}};
    t('dlg_geo --diff (D0b): o clasa adaugata nu e diferenta (0); o latime schimbata pe elementul cu clasa noua da 1; o proprietate schimbata pe un element ascuns da 1; rularile din D0 (format 1) se citesc',
      [_dDf(_dRun2('',10),_dRun2('iaamd-x',10)),_dDf(_dRun2('',10),_dRun2('iaamd-x',11)),_dDf(_dRun2('',10),_dRun2('',10,'red')),_dDf(_dRun('2026-12-07',0),_dRun('2026-12-07',0))], [0,1,1,0]);
    var _dProps=_dS.inlineProps();
    t('fiecare proprietate CSS scrisa inline in src/js (style=, cssText, .style.x =) e citita de dlg_geo (FULL, tranzitiile, cutia; COVERS)',
      Object.keys(_dProps).filter(function(k){return !_dG.covered(k)}).join(' ')||'toate ('+Object.keys(_dProps).length+')', 'toate ('+Object.keys(_dProps).length+')');
    t('dlg_geo citeste si accent-color, resize, border-collapse, pointer-events, min/max-width, min/max-height', ['accentColor','resize','borderCollapse','pointerEvents','minWidth','maxWidth','minHeight','maxHeight'].every(function(k){return _dG.ALLP.indexOf(k)>=0}), true);
    // dlg_cov: fiecare motiv din COVERAGE_REASONS / COVERAGE_EXCEPT_FN inca are aparitia (functia) lui in cod — un motiv nu ramane dupa stilul lui
    var _dCvM=require(path.join(__dirname,'eu-tools','dlg_cov.js')),_dKeys=new Set(),_dFns=new Set();
    fs.readdirSync(SRC,{recursive:true}).filter(function(f){return /\.js$/.test(f)}).forEach(function(f){f=f.split(path.sep).join('/');
      _dCvM.instrumentFile('js/'+f,fs.readFileSync(SRC+f,'utf8')).occ.forEach(function(o){_dKeys.add(_dCvM.reasonKey(o));_dFns.add(o.file+'|'+o.fn)})});
    _dCvM.instrumentIndex(fs.readFileSync(path.join(SRC,'..','index.html'),'utf8')).occ.forEach(function(o){_dKeys.add(_dCvM.reasonKey(o))});   // D5-0: si src/index.html
    t('dlg_cov: motivele din COVERAGE_REASONS si exceptiile pe functie au aparitia lor in cod',
      Object.keys(_dR.COVERAGE_REASONS).filter(function(k){return !_dKeys.has(k)}).concat(Object.keys(_dR.COVERAGE_EXCEPT_FN).filter(function(k){return !_dFns.has(k)})).join(' ; ')||'toate', 'toate');
    // G4-b (3), repetitia de release (10.12.2026): pe runner-ul GitHub al instantaneului public nu exista Playwright, iar suita se oprea la
    // require-ul lui dlg_mouse.js (sync2/boot.js cerea Playwright la incarcare). Aici Playwright e instalat, deci fara testul asta defectul nu
    // se vede decat la release. Un proces copil blocheaza orice cerere „playwright” si incarca fiecare unealta pe care o citesc in proces suita
    // si test_pure.js (lista se scrie din sursa lor, deci o unealta noua intra singura); uneltele pornite ca proces copil de suita nu au voie
    // sa pomeneasca Playwright deloc. Trece si unde Playwright lipseste.
    var _g4bSrc=[fs.readFileSync(path.join(__dirname,'test_xdr_engine.js'),'utf8'),fs.readFileSync(path.join(__dirname,'test_pure.js'),'utf8')].join('\n');
    var _g4bMods={};
    (_g4bSrc.match(/require\(\s*path\.join\(\s*__dirname\s*,\s*'eu-tools'\s*,\s*'[^']+\.js'\s*\)/g)||[]).forEach(function(m){_g4bMods[m.match(/'([^']+\.js)'/)[1]]=1});
    (_g4bSrc.match(/require\(\s*'\.\/eu-tools\/[^']+\.js'\s*\)/g)||[]).forEach(function(m){_g4bMods[m.match(/eu-tools\/([^']+\.js)/)[1]]=1});
    _g4bMods=Object.keys(_g4bMods).sort();
    var _g4bChild="const M=require('module'),p=require('path'),o=M._resolveFilename;M._resolveFilename=function(r){if(/(^|[\\/\\\\])playwright([\\/\\\\]|$)/.test(r))"+
      "{const e=new Error('IPCM_NO_PLAYWRIGHT '+r);e.code='IPCM_NO_PLAYWRIGHT';throw e}return o.apply(this,arguments)};"+
      "const out={probe:'',blocked:[]};try{require('playwright');out.probe='vazut'}catch(e){out.probe=/IPCM_NO_PLAYWRIGHT/.test(e.message)?'blocat':'altceva: '+e.message}"+
      "JSON.parse(process.argv[1]).forEach(function(f){try{require(p.join(process.cwd(),'eu-tools',f))}catch(e){if(/IPCM_NO_PLAYWRIGHT/.test(String(e&&e.stack||e)))out.blocked.push(f)}});"+
      "process.stdout.write(JSON.stringify(out))";
    var _g4bRes;try{_g4bRes=JSON.parse(require('child_process').execFileSync(process.execPath,['-e',_g4bChild,JSON.stringify(_g4bMods)],{cwd:__dirname,encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:16*1024*1024}))}
    catch(e){_g4bRes={probe:'ESEC '+e.message.slice(0,200),blocked:[]}}
    t('fara Playwright: fiecare unealta citita in proces de suita si de test_pure se incarca (blocarea e verificata pe require(\'playwright\'); '+_g4bMods.length+' unelte, intre ele dlg_mouse.js)',
      [_g4bRes.probe,_g4bRes.blocked.join(' ')||'niciuna',_g4bMods.indexOf('dlg_mouse.js')>=0&&_g4bMods.indexOf('app_ctx.js')>=0], ['blocat','niciuna',true]);
    var _g4bSpawn={};
    (_g4bSrc.match(/(?:execFileSync|spawnSync)\([^;]{0,240}/g)||[]).concat(_g4bSrc.match(/_a37tool=path\.join\([^)]*\)/g)||[]).forEach(function(m){
      (m.match(/'eu-tools'\s*,\s*'[^']+\.js'/g)||[]).forEach(function(x){_g4bSpawn[x.match(/'([^']+\.js)'$/)[1]]=1})});
    _g4bSpawn=Object.keys(_g4bSpawn).sort();
    t('fara Playwright: uneltele pornite ca proces copil de suita si de test_pure nu pomenesc Playwright ('+_g4bSpawn.join(', ')+')',
      [_g4bSpawn.length>=4,_g4bSpawn.filter(function(f){return /playwright/.test(fs.readFileSync(path.join(__dirname,'eu-tools',f),'utf8'))}).join(' ')||'niciuna'], [true,'niciuna']);
    // D1c (nota 417c713 a lui Fable): dlg_mouse.js nu socoteste diferenta o eroare de pagina aparuta la fel in ambele build-uri
    var _dMv=require(path.join(__dirname,'eu-tools','dlg_mouse.js')).pageErrVerdict;
    t('dlg_mouse: erorile de pagina — niciuna / aceleasi in A si B (nu e diferenta) / doar intr-un build / de alt numar de ori',
      [_dMv([],[]),_dMv(['e1','e2'],['e2','e1']),_dMv(['e1'],[]),_dMv(['e1','e1'],['e1'])].join(','), 'niciuna,identice,diferite,diferite');
    // dlg_cov: marcarea pastreaza JS valid si sare comentariile
    var _dCv=require(path.join(__dirname,'eu-tools','dlg_cov.js')).instrumentFile('js/x.js',"function f(){var a='<div style=\"color:red\">';var b=\"<i style=\\\"x:1\\\">\";el.style.cssText='top:0';// style=\"z\"\n}");
    t('dlg_cov: style= din siruri si cssText marcate cu data-sc, cu ghilimelele sirului; comentariul nu; copia ramane JS valid',
      [_dCv.occ.map(function(o){return o.kind}).join(','),/data-sc="js\/x\.js:1:\d+" style="color:red"/.test(_dCv.out),/data-sc=\\"js\/x\.js:1:\d+\\" style=\\"x:1\\"/.test(_dCv.out),/\(el\.setAttribute\('data-sc','js\/x\.js:1:\d+'\),el\)\.style\.cssText=/.test(_dCv.out)],
      ['sir,sir,comentariu,cssText',true,true,true]);
    var _fb1=[];fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'}).forEach(function(f){fs.readFileSync(SRC+f,'utf8').split('\n').forEach(function(L,i){if(/^\s*\{version:'/.test(L))return;if(/var\(--[\w-]+,\s*(#|rgba?\()/.test(L))_fb1.push(f+':'+(i+1))})});
    t('nicio rezerva de culoare in var(--x,#...) in src/js (variabilele sunt definite in ambele teme)', _fb1.join(' ')||'niciuna', 'niciuna');
    // 0.32 (36) - cardurile KPI: starea din kcState (dev-tools/eu-tools/KPI_CARDS_0.32.md)
    var _hs4=fs.readFileSync(SRC+'helpers.js','utf8'),_kc4={};vm.createContext(_kc4);
    vm.runInContext(_hs4.slice(_hs4.indexOf('function kcState('),_hs4.indexOf('\n}\n',_hs4.indexOf('function kcState('))+2)+';globalThis.kcState=kcState',_kc4);
    var _k4=_kc4.kcState;
    t('kcState: un zero nu e rosu / chihlimbar; > 0 da', [_k4('al',0),_k4('av',0),_k4('al',3),_k4('av','2')].join('|'), '|| k-al| k-av');
    t('kcState: fara numitor nimic nu e colorat; valoare lipsa = neutru', [_k4('ok',95,0),_k4('al',5,0),_k4('ok',null,1),_k4('ok',95,4)].join('|'), '||| k-ok');
    t('kcState: „in regula” poate fi si la zero (0 neconformitati din audituri); neutru = gol', [_k4('ok',0,3),_k4('n',7),_k4('rd',7)].join('|'), ' k-ok||');
    var _cls4=[],_raw4=[];fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).forEach(function(f){var x=fs.readFileSync(SRC+f,'utf8');
      (x.match(/class="kc[^']*'\+[^(+]*/g)||[]).forEach(function(m){if(!/^class="kc'\+(kcState|sesCls|_foKcState)/.test(m))_raw4.push(f+': '+m.slice(0,40))});
      (x.match(/class="kc(?!'\+)/g)||[]).forEach(function(){_raw4.push(f+': class="kc fara kcState')});
      if(/\bkc (rd|bl|am|tl|gn)\b/.test(x))_cls4.push(f)});
    t('clasele vechi de card (rd / bl / am / tl / gn) nu mai sunt in src/js', _cls4.join(' ')||'niciuna', 'niciuna');
    t('fiecare class="kc trece prin kcState', _raw4.join(' ; ')||'toate', 'toate');
    t('styles.css: starile k-ok / k-av / k-al, fara .kc.rd ...', [/\.kc\.k-ok\{/.test(_css1),/\.kc\.k-av \.kv\{color:var\(--c-warn-ink\)\}/.test(_css1),/\.kc\.k-al\{/.test(_css1),/\.kc\.(rd|bl|am|tl|gn)\b/.test(_css1)].join(), 'true,true,true,false');
    // „niciun zero rosu” pe capturile proaspete (node dev-tools/eu-tools/redzero.js <dist>). 0.38 (P9): verificarea NU intra in numaratoarea
    // suitei (depinde de varsta capturilor, deci numarul ar diferi intre sesiuni); se tipareste mereu pe randul ei, iar un zero rosu pe capturi
    // proaspete pica suita (esec numarat).
    var _rz4=require(path.join(__dirname,'eu-tools','redzero.js')),_srcT4=0;
    [SRC].concat([path.join(SRC,'..','styles.css'),path.join(SRC,'..','index.html')]).forEach(function(q){(fs.statSync(q).isDirectory()?fs.readdirSync(q).map(function(f){return path.join(q,f)}):[q]).forEach(function(f){if(fs.statSync(f).isFile())_srcT4=Math.max(_srcT4,fs.statSync(f).mtimeMs)})});
    var _fr4=['empty','demo'].map(function(n){return path.join(_rz4.SHOTS,n,'shots.json')}).filter(function(f){return fs.existsSync(f)&&fs.statSync(f).mtimeMs>_srcT4});
    var _rzN4=_fr4.map(function(f){return _rz4.check(f).found.length});
    if(!_fr4.length)console.log('  --  niciun zero rosu: SARIT — fara capturi proaspete (node dev-tools/eu-tools/redzero.js dist); in afara numaratorii');
    else if(_rzN4.every(function(n){return n===0}))console.log('  --  niciun zero rosu pe capturi ('+_fr4.map(function(f){return path.basename(path.dirname(f))}).join(' + ')+', ambele teme): 0 — in afara numaratorii');
    else{fail++;console.log('FAIL  niciun zero rosu pe capturi: '+_rzN4.join(',')+' (node dev-tools/eu-tools/redzero.js dist)')}
    // 0.32 (37, D5) - calendarul: categoria in culoare de serie, rosu doar depasit / expirat, chihlimbar expira in 30 de zile
    var _ce5=ctx.withDate('2026-10-11T12:00:00',function(){return [ctx.calEvtClass('dl','2026-10-10',false),ctx.calEvtClass('dl','2026-10-11',false),ctx.calEvtClass('dl','2026-10-01',true),
      ctx.calEvtClass('exp','2026-10-10'),ctx.calEvtClass('exp','2026-11-10'),ctx.calEvtClass('exp','2026-11-11'),ctx.calEvtClass('evt'),ctx.calEvtClass('aud')].join(' ')});
    t('calEvtClass: termen trecut rosu, azi si finalizat nu; expirare: trecuta rosu, <= 30 zile chihlimbar, 31 categoria', _ce5, 's-late c-dl c-trn s-late s-soon c-exp c-evt c-aud');
    var _cl5=['c-dl','c-exp','c-evt','c-trn','c-aud','s-late','s-soon'].filter(function(k){return _css1.indexOf('.cal-dot.'+k+'{')<0});
    t('fiecare clasa de eveniment are culoarea in styles.css; legenda una singura (calLegendHTML)', (_cl5.join(' ')||'toate')+' / '+((fs.readFileSync(SRC+'calendar.js','utf8').match(/class="cal-legend["']/g)||[]).length), 'toate / 1');   // 1.0+ J3c: clasa poate primi „ dash”
    t('calendarul nu mai foloseste cheile vechi de culoare (red / yellow / blue / green / teal)', /color:'(red|yellow|blue|green|teal)'|\.cal-dot\.(red|yellow|blue|green|teal)/.test(fs.readFileSync(SRC+'calendar.js','utf8')+_css1), false);
    // 0.32 (40) - graficele urmeaza tema: recolorarea pe loc la schimbarea temei, graficele Word pe paleta documentelor
    vm.runInContext(fs.readFileSync(SRC+'palette.js','utf8')+';globalThis.palRecolor=palRecolor',_pc);
    var _fr6={alarm:'#C2410C',neutral:'#115E59','chart-grid':'rgba(15,23,42,.08)'},_to6={alarm:'#FDA47A',neutral:'#7DD3C8','chart-grid':'rgba(148,163,184,.18)'};
    var _o6=_pc.palRecolor({datasets:[{backgroundColor:['#C2410C','rgba(194,65,12,0.53)','#123456'],borderColor:'#115e59',data:[1,2]}],options:{scales:{y:{grid:{color:'rgba(15, 23, 42, .08)'}}}}},_fr6,_to6);
    t('palRecolor: rolul identic -> rolul nou, cu transparenta -> aceeasi transparenta, culoarea de date ramane, grila (rgba) intreaga',
      JSON.stringify([_o6.datasets[0].backgroundColor,_o6.datasets[0].borderColor,_o6.options.scales.y.grid.color,_o6.datasets[0].data]),
      JSON.stringify([['#FDA47A','rgba(253,164,122,0.53)','#123456'],'#7DD3C8','rgba(148,163,184,.18)',[1,2]]));
    var _o7=_pc.palRecolor({scales:{y:{ticks:{color:'#A8B4C4'}}},datasets:[{backgroundColor:'#A8B4C4'}]},{nodata:'#A8B4C4','chart-text':'#A8B4C4'},{nodata:'#6B7673','chart-text':'#475569'});
    t('palRecolor: doua roluri cu aceeasi valoare (intunecat: text si „fara date”) — sub ticks castiga textul, in date primul rol', _o7.scales.y.ticks.color+' '+_o7.datasets[0].backgroundColor, '#475569 #6B7673');
    var _ui6=fs.readFileSync(SRC+'ui.js','utf8'),_rp6=fs.readFileSync(SRC+'rapoarte.js','utf8');
    t('applyDark: culorile implicite + toate graficele deschise (Chart.instances) recolorate pe loc, fara render()',
      [/palChartDefaults\(\)/.test(_ui6),/Chart\.instances/.test(_ui6),/palRecolor\(ch\.data/.test(_ui6),/function applyDark\(\)\{[\s\S]{0,900}?render\(\)/.test(_ui6)].join(), 'true,true,true,false');
    t('wChartImage: paleta documentelor pe durata desenului, culorile implicite puse la loc in finally',
      [/palChartDefaults\(true\)/.test(_rp6),/finally\{canvas\.remove\(\);Chart\.defaults\.color=_cdC;Chart\.defaults\.borderColor=_cdB\}/.test(_rp6)].join(), 'true,true');
    // 0.32 (41) - luna in curs, pe o serie sintetica (ceasul fixat la 11.10.2026: septembrie e ultima luna incheiata)
    var _sr8=[5,11,8,3,3,0,0,0,5,2,0,0];
    var _mi8=ctx.withDate('2026-10-11T12:00:00',function(){return [ctx.monthsComplete(2026),ctx.monthsComplete(2025),ctx.monthsComplete(2027),
      JSON.stringify(ctx.monthInProgress(_sr8,2026)),JSON.stringify(ctx.monthInProgress([5,11,8,3,3,0,0,0,5,0,0,0],2026).cur),
      JSON.stringify(ctx.monthInProgress(_sr8,2025).data),JSON.stringify(ctx.monthInProgress(_sr8,2027).data.filter(function(v){return v!==null}).length)]});
    t('monthsComplete: incheiate 9 (an in curs), 12 (trecut), 0 (viitor)', _mi8.slice(0,3).join(' '), '9 12 0');
    t('monthInProgress: octombrie cu date ramane, marcat (cur=9); noiembrie-decembrie null; lunile cu 0 incheiate raman 0', _mi8[3], JSON.stringify({data:[5,11,8,3,3,0,0,0,5,2,null,null],cur:9,complete:9}));
    t('monthInProgress: luna in curs fara date = null (nu o prabusire la 0), cur=-1; anul trecut intreg; anul viitor gol', [_mi8[4],_mi8[5],_mi8[6]].join(' | '), '-1 | '+JSON.stringify(_sr8)+' | 0');
    t('monthInProgressLabels: eticheta lunii in curs, in ambele limbi', ctx.monthInProgressLabels(['Sep','Oct','Nov'],1,true)[1]+' / '+ctx.monthInProgressLabels(['sep','oct','noi'],1,false)[1]+' / '+ctx.monthInProgressLabels(['a'],-1,true)[0], 'Oct (in progress) / oct (în curs) / a');
    var _ds8=fs.readFileSync(SRC+'dashboard.js','utf8'),_spc8={};vm.createContext(_spc8);
    vm.runInContext(_ds8.slice(_ds8.indexOf('function calcSPC('),_ds8.indexOf('\n}\n',_ds8.indexOf('function calcSPC('))+2)+';globalThis.calcSPC=calcSPC',_spc8);
    var _c8=_spc8.calcSPC(_sr8.slice(0,10),9),_cAll8=_spc8.calcSPC([5,11,8,3,3,0,0,0,5,2,4,1]);
    t('calcSPC (D8): lunile incheiate cu zerourile lor, fara luna in curs: n=9, media 35/9 = 3,89 (cu v>0, cum era, ieseau 7 luni si 5,29)', [_c8.n,_c8.mean].join(' '), '9 3.89');
    t('calcSPC: an incheiat (fara nComplete) = toate cele 12 luni; sub 3 luni -> null', [_cAll8.n,_spc8.calcSPC([1,2],2)].join(' '), '12 ');
    // 1.3: graficul deseurilor de pe dashboard a iesit (randul din tabelul „Situatiei”); in multian seriile trec intai prin monthsEntered (luna fara date = null)
    t('graficele lunare folosesc monthInProgress (dashboard IAAM, multian IAAM + deseuri), pe lunile cu date', (_ds8.match(/monthInProgress\(d\.ibm,d\.y\)/g)||[]).length+' + '+(fs.readFileSync(SRC+'multian.js','utf8').match(/monthInProgress\((iaamMonthsEntered\(ibm,_hpY\[y\]\)|monthsEntered\(dbm,\(\)=>false\)),y\)/g)||[]).length, '1 + 2');
    // 0.32 (42) - fara linii netezite: o curba Bezier intre luni sugereaza valori intre puncte si depaseste varfurile
    var _tn42=[];fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'}).forEach(function(f){(fs.readFileSync(SRC+f,'utf8').match(/tension\s*:\s*[0-9.]+/g)||[]).forEach(function(m){if(+m.split(':')[1]!==0)_tn42.push(f+': '+m)})});
    t('nicio serie netezita in src/js (tension 0 peste tot: ecran si Word)', _tn42.join(', '), '');
    // 0.32 (43) - fontul, scara si legenda din palChartDefaults; unitatea pe axa valorilor; tick-uri intregi la numarari
    var _c43={Chart:{defaults:{font:{},plugins:{legend:{},title:{}}}},document:{body:{}},getComputedStyle:function(){return {getPropertyValue:function(k){return k==='--f'?" 'Segoe UI',system-ui,sans-serif":''}}}};vm.createContext(_c43);
    vm.runInContext(fs.readFileSync(SRC+'palette.js','utf8')+';palChartDefaults();globalThis.PAL_FONT=PAL_FONT;globalThis.palAxis=palAxis',_c43);
    var _d43=_c43.Chart.defaults;
    t('palChartDefaults: fontul aplicatiei (--f), text 12, titlu 13 aldin, legenda sus', [_d43.font.family,_d43.font.size,_d43.plugins.title.font.size,_d43.plugins.title.font.weight,_d43.plugins.legend.position].join('|'), "'Segoe UI',system-ui,sans-serif|12|13|bold|top");
    t('PAL_FONT pe treptele scarii de la 0.13 (11 · 12 · 13 · 14 · 16 · 20 · 28)', [_c43.PAL_FONT.small,_c43.PAL_FONT.text,_c43.PAL_FONT.title].every(function(v){return [11,12,13,14,16,20,28].indexOf(v)>=0})+' '+JSON.stringify(_c43.palAxis('kg')), 'true {"display":true,"text":"kg","font":{"size":12}}');
    var _js43=fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'}).map(function(f){return [f,fs.readFileSync(SRC+f,'utf8')]});
    var _bad43=[];_js43.forEach(function(x){(x[1].match(/position:'bottom'|stepSize:1|labels:\{font:\{size:(?:9|10)\}|font:\{size:(?:9|10)\}\}/g)||[]).forEach(function(m){_bad43.push(x[0]+': '+m)})});
    t('graficele nu-si mai pun legenda jos, marimi sub 11 px sau stepSize:1 (tick-urile intregi: precision:0)', _bad43.join(', '), '');
    // 1.2+ (graficele, 23.12.2026): multian si consum trec prin chLines (charts.js); PPS si autocontrolul au bare din HTML (barList), fara axa
    var _scr43={'dashboard.js':1,'charts.js':1};
    t('fiecare apel chLines are unitatea axei (unit:)',_js43.filter(function(x){return x[0]!=='charts.js'}).map(function(x){var a=x[1].split('\n').filter(function(l){return /\b(?:chLines|_maLines)\('/.test(l)});return a.length?x[0]+' '+a.length+'/'+a.filter(function(l){return /\bunit:/.test(l)}).length:''}).filter(Boolean).join(', '),'consum_atb.js 1/1, multian.js 4/4');
    t('fiecare grafic de pe ecran cu axa de valori are unitatea (palAxis): dashboard 1 (1.3), chLines 1', Object.keys(_scr43).map(function(f){return f+' '+(fs.readFileSync(SRC+f,'utf8').match(/title:palAxis\(/g)||[]).length}).join(', '), Object.keys(_scr43).map(function(f){return f+' '+_scr43[f]}).join(', '));
    var _w43=[];_js43.forEach(function(x){var re=/wChartImage\('(bar|line)'[\s\S]*?\}\)\);/g,m;while((m=re.exec(x[1]))){if(!/\bunit:/.test(m[0]))_w43.push(x[0]+':'+x[1].slice(0,m.index).split('\n').length)}});
    t('fiecare grafic Word cu axe (bar, line) are unit:', _w43.join(', '), '');
    // wChartImage: optiunile construite (pluginurile se adauga peste titlu; unitatea pe axa valorilor, x la barele orizontale)
    var _rp43=fs.readFileSync(SRC+'rapoarte.js','utf8'),_cfg43=[];
    var _cw={CFG:{lang:'en'},docx:{ImageRun:function(){}},Paragraph:function(){},AlignmentType:{},atob:function(){return ''},setTimeout:function(f){f()},console:console,
      document:{createElement:function(){return {style:{},getContext:function(){return {fillRect:function(){}}},toDataURL:function(){return 'data:image/png;base64,'},remove:function(){}}},body:{appendChild:function(){}}},
      Chart:function(c,cfg){_cfg43.push(cfg.options);this.destroy=function(){}},pal:function(){return '#000'},palChartDefaults:function(){},palAxis:_c43.palAxis,wP:function(){}};
    _cw.Chart.defaults={};_cw.W_CHART_PAPER={id:'wPaper'};vm.createContext(_cw);
    vm.runInContext(_rp43.slice(_rp43.indexOf('async function wChartImage('),_rp43.indexOf('\n}\n',_rp43.indexOf('async function wChartImage('))+2)+';globalThis.wChartImage=wChartImage',_cw);
    await _cw.wChartImage('bar',{labels:[],datasets:[]},{title:'T',unit:'Cases',count:true,chartOptions:{indexAxis:'y',plugins:{legend:{display:false}}}});
    await _cw.wChartImage('line',{labels:[],datasets:[]},{title:'T2',unit:'kg'});
    var _o1=_cfg43[0],_o2=_cfg43[1];
    t('wChartImage: titlul ramane cand chartOptions are pluginuri; bare orizontale -> unitatea si tick-urile intregi pe x', [_o1.plugins.title.text,_o1.plugins.legend.display,_o1.scales.x.title.text,_o1.scales.x.ticks.precision,_o1.scales.x.beginAtZero,!!(_o1.scales.y&&_o1.scales.y.title)].join('|'), 'T|false|Cases|0|true|false');
    t('wChartImage: grafic vertical -> unitatea pe y, fara precision cand nu e numarare', [_o2.plugins.title.text,_o2.scales.y.title.text,_o2.scales.y.ticks&&_o2.scales.y.ticks.precision].join('|'), 'T2|kg|');
    // 0.32 (44) - acelasi tip de grafic pentru aceeasi intrebare (decizia D6)
    var _k44=fs.readFileSync(SRC+'consum_atb.js','utf8');
    // 0.42 (E1, D6): marcajul „media UE/SEE” 65 / 30 / 5 a iesit (tinta UE, nu media; fara medie UE/SEE pe sectorul spitalicesc); ramane marcajul tarii
    // 1.2+ (graficele): AWaRe pe trei randuri (anul, aceleasi luni din anul trecut, tara), fiecare cu cifrele scrise; tara doar cu valoarea ei din profil
    var _aw44=_k44.slice(_k44.indexOf('function _dddChartsHTML('),_k44.indexOf('\nfunction _dddBuildTable('));
    t('AWaRe / ESAC-Net: randul tarii doar cu valori (ec.awr), numit sectorul spitalicesc, cu anul lui; fara marcaj UE/SEE',
      [/if\(ec&&ec\.awr\)rows\.push\(/.test(_aw44),/', sector spitalicesc'/.test(_aw44),/'ESAC-Net'\+_esacYr\(ec\.awrYear\)/.test(_aw44),/\[65,30,5\]/.test(_k44)].join(), 'true,true,true,false');
    // 0.32 (45) - calendarul mic de pe dashboard are aceeasi legenda ca pagina Calendar
    var _cal45=fs.readFileSync(SRC+'calendar.js','utf8'),_rd45=_cal45.slice(_cal45.indexOf('async function renderDashCalendar('),_cal45.indexOf('\n}\n',_cal45.indexOf('async function renderDashCalendar(')));
    t('dashboard: calendarul mic se termina cu calLegendHTML(isEN,true); pagina Calendar cu calLegendHTML(isEN)', [/\+calLegendHTML\(isEN,true\);$/.test(_rd45.trim()),/var calLegend=calLegendHTML\(isEN\);/.test(_cal45)].join(), 'true,true');
    // 0.32 (38) - al doilea semn langa culoare: simbolul din CSS si cuvantul in title
    var _css38=fs.readFileSync(path.join(SRC,'..','styles.css'),'utf8'),_d38=fs.readFileSync(SRC+'dashboard.js','utf8'),_a38=fs.readFileSync(SRC+'autocontrol.js','utf8'),_p38=fs.readFileSync(SRC+'pps.js','utf8');
    t('CSS: ✓ / ! pe sageata de tendinta (bine / rau) si ✓ / ! / !! pe celulele matricei autocontrolului si in legenda ei',
      [/\.sig-ok::before\{content:'\\2713'/.test(_css38),/\.sig-bad::before\{content:'!'/.test(_css38),
       /\.ac-matrix td\.ac-cell-gn::before\{content:'\\2713/.test(_css38),/\.ac-matrix td\.ac-cell-yl::before\{content:'!/.test(_css38),/\.ac-matrix td\.ac-cell-rd::before\{content:'!!/.test(_css38),/\.ac-legend-sym \.ac-cell-rd::before\{content:'!!'\}/.test(_css38)].join(), 'true,true,true,true,true,true');
    // 0.41 (P1): celulele matricei au title-ul in _acMatrixBlock (scheletul); matricea filei Prezentare 14.24 a iesit
    // dashboard 14.12.2026 (PLAN_DASH): kpiTrendPct (sageata cardului „Probe autocontrol”, iesit) a plecat, deci o singura sageata cu title pe dashboard
    // 1.3: sagetile de pe dashboard au iesit cu cardurile „Situatiei”; tinta din tabel are title cu starea in cuvinte
    t('title cu cuvantul: tinta din tabelul Situatiei, sageata PPS, celulele matricei; legenda matricei are ac-legend-sym',
      [/title="'\+TC\[2\]\+'">/.test(fs.readFileSync(SRC+'dash_situatia.js','utf8')),/class="'\+\(good\?'sig-ok':'sig-bad'\)\+'" title=/.test(_p38),/\(c\.tt\?' title="'\+c\.tt\+'"':''\)/.test(_a38),/class="ac-legend ac-legend-sym"/.test(_a38)].join(), 'true,true,true,true');
    // 0.32 (verificare, corectia 1) - separatoarele numerelor de pe axe urmeaza limba aplicatiei, ca fn() de pe carduri
    var _lc={Chart:{defaults:{font:{},plugins:{legend:{},title:{}}}},CFG:{lang:'en'},document:{body:{}},getComputedStyle:function(){return {getPropertyValue:function(){return ''}}}};vm.createContext(_lc);
    vm.runInContext(fs.readFileSync(SRC+'palette.js','utf8'),_lc);
    vm.runInContext('palChartDefaults()',_lc);var _lc1=_lc.Chart.defaults.locale;
    _lc.CFG.lang='ro';vm.runInContext('palChartLocale()',_lc);var _lc2=_lc.Chart.defaults.locale;
    _lc.CFG.lang='en';vm.runInContext('palChartDefaults(true)',_lc);var _lc3=_lc.Chart.defaults.locale;
    t('Chart.defaults.locale urmeaza CFG.lang: en -> en-GB, ro -> ro-RO; si pentru graficele Word', [_lc1,_lc2,_lc3].join(' '), 'en-GB ro-RO en-GB');
    var _hl=fs.readFileSync(SRC+'helpers.js','utf8'),_cf=fs.readFileSync(SRC+'config.js','utf8');
    t('aceleasi separatoare ca fn() / fnd() (en-GB / ro-RO); _cfgRefresh pune limba la fiecare salvare a configurarii (deci la schimbarea limbii)',
      [/function fn\(n\)\{if\(typeof n==='string'&&isNaN\(\+n\)\)return '—';return n!=null\?n\.toLocaleString\(CFG\.lang==='en'\?'en-GB':'ro-RO'\)/.test(_hl),/function _cfgRefresh\(\)\{[^}]*palChartLocale\(\)/.test(_cf),new Intl.NumberFormat('en-GB').format(7000)+' '+new Intl.NumberFormat('ro-RO').format(7000)].join(), 'true,true,7,000 7.000');
    var _old1=['YEAR_COLORS','CHART_PALETTE'];
    t('cele trei palete vechi de grafice nu mai exista (YEAR_COLORS, CHART_PALETTE)', ['multian.js','rapoarte.js'].filter(function(f){var x=fs.readFileSync(SRC+f,'utf8').replace(/\/\/[^\n]*/g,'');return _old1.some(function(n){return x.indexOf(n)>=0})}).join(' ')||'niciuna', 'niciuna');
  }
  console.log('\n── Textele englezesti (0.33, punctul 0) ──');
  {
    // un sir englezesc (dupa cuvinte) nu poarta ghilimele romanesti „...”; sirurile romanesti nu se ating
    var _q0=[],_lit0=/(["'`])((?:\\.|(?!\1).)*?)\1/g;
    fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'}).forEach(function(f){
      fs.readFileSync(SRC+f,'utf8').split('\n').forEach(function(l,i){
        if(/^\s*\/\//.test(l)||(f==='ajutor.js'&&/^\s*\{version:/.test(l)))return;var m;_lit0.lastIndex=0;
        while((m=_lit0.exec(l))){var x=m[2];if(x.indexOf('„')<0)continue;
          // 0.39 T1: fara majuscule si cu mai multe cuvinte („The sample type …”, „Merge … into …”, „… already exists” scapau la 0.33)
          var en=(x.match(/\b(the|and|is|are|with|not|from|this|will|for|of|to|into|already|exists|a|an|by|on)\b/gi)||[]).length,ro=(x.match(/\b(si|de|in|nu|cu|la|pe|este|sunt|din|sau|care|un|o|exista|deja)\b|[ăâîșțşţ]/gi)||[]).length;
          if(en>ro)_q0.push(f+':'+(i+1))}});});
    t('niciun sir englezesc cu ghilimele romanesti „…” (src/js, fara manual.js si istoricul versiunilor)', _q0.join(' ')||'niciunul', 'niciunul');
    // 0.39 T1: valorile din MSG_EN sunt englezesti prin definitie, deci nicio euristica de cuvinte: niciuna nu poarta „
    var _mc0={};vm.createContext(_mc0);vm.runInContext(fs.readFileSync(SRC+'data_lang.js','utf8')+';globalThis.__M=MSG_EN',_mc0);
    t('nicio valoare din MSG_EN cu ghilimele romanesti „ (0.39 T1)', Object.keys(_mc0.__M).filter(function(k){return String(_mc0.__M[k]).indexOf('„')>=0}).map(function(k){return _mc0.__M[k]}).join(' | ')||'niciuna', 'niciuna');
    var _dl0=fs.readFileSync(SRC+'data_lang.js','utf8'),_ae0=fs.readFileSync(SRC+'aes.js','utf8');
    t('titlul cronologiei in engleza: „HAI timeline”', (_dl0.match(/tl_title:'([^']*)'/g)||[]).join(' | '), "tl_title:'Cronologie IAAM' | tl_title:'HAI timeline'");
    t('AES: „with the selected filters” doar cu un filtru activ (in romana de la 0.39 T6)',
      [/var _fa=!!\(_aesFilters\.q\|\|_aesFilters\.mecanism\|\|_aesFilters\.moment\|\|_aesFilters\.stare\)/.test(_ae0),/isEN\?\(_fa\?'No exposure recorded with the selected filters\.':'No exposure recorded\.'\):\(_fa\?'Nicio expunere inregistrata cu filtrele selectate\.':'Nicio expunere inregistrata\.'\)\)/.test(_ae0)].join(), 'true,true');   // 0.39 T6: si in romana doar cu filtru
  }
  console.log('\n── Iconitele (0.33, punctul 47): Lucide, ICO_LIST, zero emoji ──');
  {
    var _ic={console:{warn:function(){}}};vm.createContext(_ic);
    vm.runInContext(fs.readFileSync(path.join(SRC,'..','lib','lucide-1.48.0-icons.js'),'utf8')+fs.readFileSync(SRC+'icons.js','utf8')+
      ';globalThis.X={LUCIDE,ICO_LIST,ico,icoText,icoDisc,icoDot,EMOJI_ICO,EMOJI_DOT,AUD_CAT_ICO,audCatIco}',_ic);
    var X=_ic.X,_L=Object.keys(X.LUCIDE);
    t('LUCIDE (src/lib, scris de icons_js.js) are exact numele din ICO_LIST, in aceeasi ordine', JSON.stringify(_L)===JSON.stringify(X.ICO_LIST.slice()), true);
    t('ICO_LIST fara dubluri', X.ICO_LIST.length===new Set(X.ICO_LIST).size, true);
    // fiecare nume folosit in cod e in ICO_LIST; fiecare nume din ICO_LIST e folosit undeva (in afara listei)
    var _icSrc=fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'}).map(function(f){return fs.readFileSync(SRC+f,'utf8')}).join('\n'),
        _icTxt=fs.readFileSync(SRC+'icons.js','utf8'),_icNoList=_icSrc.replace(_icTxt.slice(_icTxt.indexOf('const ICO_LIST=['),_icTxt.indexOf('];',_icTxt.indexOf('const ICO_LIST=['))),'');
    var _calls=[],_m,_rc=/\bico(?:Disc)?\('([a-z0-9-]+)'/g;while((_m=_rc.exec(_icSrc)))_calls.push(_m[1]);
    // iconitele statice din index.html (bara de sus, meniul de sincronizare): <span data-icon="nume">, umplute de icoFill la incarcare
    var _icHtml=fs.readFileSync(SRC+'../index.html','utf8'),_rh=/data-icon="([a-z0-9-]+)"/g;while((_m=_rh.exec(_icHtml)))_calls.push(_m[1]);
    // jetoanele din manual_eu.js ({{ico:nume}}, 0.33 D3)
    var _rt=/\{\{ico:([a-z0-9-]+)\}\}/g;while((_m=_rt.exec(_icSrc)))_calls.push(_m[1]);
    // cardurile KPI (47g): kcIco('glifa'), glifa dupa notiune
    var _rk=/\bkcIco\('([a-z0-9-]+)'\)/g,_kcG=[];while((_m=_rk.exec(_icSrc))){_calls.push(_m[1]);_kcG.push(_m[1])}
    var KC_GLYPHS=['hash','activity','percent','circle-check','bell','banknote','weight','clock','file-text','users','bed','building','microscope','gauge'];
    t('47g: cardurile KPI folosesc doar cele 14 glife dupa notiune (KPI_CARDS_0.32.md, „Glifa”; de actionat = bell)',
      _kcG.filter(function(g){return KC_GLYPHS.indexOf(g)<0}).join(' ')||'ok', 'ok');
    t('47g: fiecare card KPI (class="kc" prin kcState) are discul lui, inainte de eticheta (aceeasi numaratoare pe fiecare fisier)',
      fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).map(function(f){var x=fs.readFileSync(SRC+f,'utf8'),a=(x.match(/class="kc'\+kcState/g)||[]).length,b=(x.match(/\bkcIco\('/g)||[]).length,c=(x.match(/'\+kcIco\('[a-z0-9-]+'\)\+'<div class="kl"/g)||[]).length;return a===b&&b===c?'':f+' '+a+'/'+b+'/'+c}).filter(Boolean).join(' ')||'ok', 'ok');
    var _mapv=[].concat(Object.values(X.EMOJI_ICO),Object.values(X.AUD_CAT_ICO));
    t('fiecare iconita ceruta in cod (ico / icoDisc / EMOJI_ICO / AUD_CAT_ICO) exista in ICO_LIST', _calls.concat(_mapv).filter(function(n){return X.ICO_LIST.indexOf(n)<0}).join(' ')||'toate', 'toate');
    t('fiecare nume din ICO_LIST e folosit in cod (nicio iconita moarta in fisier)', X.ICO_LIST.filter(function(n){return _icNoList.indexOf("'"+n+"'")<0}).join(' ')||'toate', 'toate');
    var _svg=X.ico('trash-2'),_solo=X.ico('trash-2','solo');
    t('ico(): <svg> cu viewBox 24, contur currentColor 2 px, ascuns cititoarelor de ecran; „solo” fara margine; nume necunoscut = gol',
      [/^<svg class="ico" data-i="trash-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path /.test(_svg),/^<svg class="ico solo"/.test(_solo),X.ico('nu-exista')].join('|'), 'true|true|');
    var _cp=function(n){return String.fromCodePoint(n)},_fe=String.fromCharCode(0xFE0F);
    var _it=X.icoText('A '+_cp(0x1F5D1)+' B '+_cp(0x26A0)+_fe+' C '+_cp(0x1F534)+'D '+_cp(0x1F389)+'!');
    t('icoText: emoji-ul si spatiul de dupa el devin iconita; FE0F se scoate; cercurile devin puncte de stare; decoratiile dispar',
      [(_it.match(/<svg class="ico"/g)||[]).length,/<span class="dot d-alarm"/.test(_it),_it.replace(/<[^>]+>/g,'')].join('|'), '2|true|A B C D !');
    var _cfgS=fs.readFileSync(SRC+'config.js','utf8'),_std=[],_ra=/audit_type:'([a-z_]+)'/g;while((_m=_ra.exec(_cfgS)))if(_std.indexOf(_m[1])<0)_std.push(_m[1]);
    t('fiecare categorie de audit standard (audit_type din config.js) are iconita ei; o categorie a spitalului primeste clipboard-list',
      [_std.length,_std.filter(function(k){return !X.AUD_CAT_ICO[k]}).join(' ')||'toate',X.audCatIco('ipc_custom_xyz')].join('|'), '30|toate|clipboard-list');
    t('icoDisc: discul nuantat in culoarea starii; icoDot: punctul de stare', [/^<span class="disc d-warn" aria-hidden="true"><svg class="ico solo"/.test(X.icoDisc('trash-2','warn')),/^<span class="disc" /.test(X.icoDisc('trash-2')),X.icoDot('ok')].join('|'),
      'true|true|<span class="dot d-ok" aria-hidden="true"></span>');
    // zero emoji (decizia userului: lista de exceptii goala la sfarsit). Se numara caracterele din emoji_ranges.json (fara (c), (R) si simbolurile tipografice pastrate)
    // in sirurile si comentariile din src/js (fara manual.js, copie exacta din CPIAAM, afisat prin icoText), in index.html si styles.css,
    // dupa decodarea entitatilor HTML si a escape-urilor CSS. EMOJI_PENDING = fisierele inca neconvertite in 0.33, cu numarul
    // exact: fiecare grup 47b-47f scoate iconitele fisierelor lui (raman punctele de stare si avertismentele, ale punctului 48), punctul 48
    // le scoate pe acelea; la sfarsit lista e goala si testul cere zero peste tot.
    var EMOJI_PENDING={};
    var _acorn=require(path.join(__dirname,'eu-tools','node_modules','acorn')),_ok=function(c){return c!==String.fromCharCode(169)&&c!==String.fromCharCode(174)};
    // definitia emoji-ului e una singura, explicita: dev-tools/eu-tools/emoji_ranges.json (fix-ul 47a), nu \p{Extended_Pictographic},
    // care depinde de tabelele Unicode ale motorului (pe acelasi Node 22.22 rezultatele difereau)
    var _cnt=require(path.join(__dirname,'eu-tools','emoji_def.js')).count;
    var _dh=function(x){return x.replace(/&#x([0-9a-f]+);/gi,function(m,h){return String.fromCodePoint(parseInt(h,16))}).replace(/&#(\d+);/g,function(m,d){return String.fromCodePoint(+d)})};
    var _dc=function(x){return x.replace(/\\([0-9a-f]{1,6}) ?/gi,function(m,h){return String.fromCodePoint(parseInt(h,16))})};
    var _emo={},_walkE=function(d,rel){fs.readdirSync(d,{withFileTypes:true}).forEach(function(e){var p2=path.join(d,e.name),r=rel+e.name;
      if(e.isDirectory())return _walkE(p2,r+'/');if(!/\.js$/.test(e.name)||e.name==='manual.js')return;
      var src=fs.readFileSync(p2,'utf8').replace(/\n<\/script>\s*(<\/body>\s*)?$/,'\n'),n=0,com=[];
      for(var tk of _acorn.tokenizer(src,{ecmaVersion:'latest',onComment:com}))if(tk.type.label==='string'||tk.type.label==='template')n+=_cnt(_dh(String(tk.value)));
      com.forEach(function(c){n+=_cnt(c.value)});if(n)_emo[r]=n})};
    _walkE(SRC,'js/');
    ['index.html','styles.css'].forEach(function(f){var raw=fs.readFileSync(path.join(SRC,'..',f),'utf8'),n=_cnt(f==='styles.css'?_dc(raw):_dh(raw));if(n)_emo[f]=n});
    var _ED=require(path.join(__dirname,'eu-tools','emoji_def.js'));
    // punctul 48: punctele de stare sunt .dot pe culorile rolurilor; D6: „expira in <= 7 zile” e chihlimbar (rosu doar depasit / expirat)
    t('48: icoText (notificarile vechi din istoricul sincronizarii) face din emoji iconita sau punct, dupa harti', [/data-i="refresh-cw"/.test(X.icoText(String.fromCodePoint(0x1F504)+' Sync')),/dot d-alarm/.test(X.icoText(String.fromCodePoint(0x1F534))),X.icoText('A ✓ B')].join('|'), 'true|true|A ✓ B');
    var _cal48=fs.readFileSync(SRC+'calendar.js','utf8'),_doc48=fs.readFileSync(SRC+'documente.js','utf8');
    t('48 / D6: in deadlineStatus si docStatus, „<= 7 zile” e chihlimbar (bdg-a, icoDot warn), depasit / expirat e alarma',
      [/diff<=7\)return\{cls:'bdg-a',[^}]*icon:icoDot\('warn'\)/.test(_cal48),/diff<0\)return\{cls:'bdg-r',[^}]*icon:icoDot\('alarm'\)/.test(_cal48),
       /diff<=7\)return\{cls:'bdg-a',[^}]*icon:icoDot\('warn'\)/.test(_doc48),/diff<0\)return\{cls:'bdg-r',[^}]*icon:icoDot\('alarm'\)/.test(_doc48)].join(), 'true,true,true,true');
    // punctul 49 (D7-A): cardurile de audit au discul starii cu glifa categoriei; culoarea salvata a categoriei nu mai coloreaza cardul,
    // titlul lui, discul sau pastila de filtru (ramane punctul din coloana „Tip” si coloana din Configurare)
    var _aud49=fs.readFileSync(SRC+'audituri.js','utf8'),_cards49=_aud49.split('class="aud-type-card"').slice(1).map(function(x){return x.slice(0,400)});
    t('49: cardurile de audit (pagina si fereastra „Adauga audit”) = icoDisc(audCatIco(audit_type)), fara c.color; pastila de filtru fara culoarea categoriei',
      [_cards49.length,_cards49.filter(function(x){return /icoDisc\(audCatIco\(c\.audit_type\)/.test(x)&&!/c\.color/.test(x)}).length,/_auditFilter=[^\n]*c\.color|background:'\+c\.color\+';border-color/.test(_aud49)].join('|'), '2|2|false');
    // punctul 58 (D8 + D9 alternativa): fiecare buton din familia btn = btn + exact o varianta (bp / bo / bs / bw / btn-danger) + optional bsm;
    // in style= nu mai stau proprietati de stil (font, padding, culori, bordura, cursor) — doar asezarea (margin, width, white-space ...)
    var _b58={bad:[],sty:[],n:0},_V58=['bp','bo','bs','bw','btn-danger'],_OK58=_V58.concat(['btn','bsm','act-del']),_F58=/^(font(-[a-z]+)?|line-height|padding(-[a-z]+)?|color|background(-[a-z]+)?|border(-[a-z]+)?|cursor|box-shadow)$/;
    fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'}).map(function(f){return [f,fs.readFileSync(SRC+f,'utf8')]}).concat([['index.html',fs.readFileSync(path.join(SRC,'..','index.html'),'utf8')]]).forEach(function(fx){
      var re=/<button\b(?:[^>'"]|'\+[^>]*?\+'|"[^"]*")*>/g,m;while((m=re.exec(fx[1]))){var tag=m[0],cm=tag.match(/class=\\?"([^"\\]*(?:'\+[^"]*?\+'[^"\\]*)*)/);if(!cm)continue;
        var tk=cm[1].replace(/'\+|\+'/g,' ').match(/[A-Za-z][\w-]*/g)||[];if(!tk.some(function(x){return /^(btn|btn-x|btn-dl|bd)$/.test(x)}))continue;_b58.n++;
        var dyn=/'\+/.test(cm[1]),cls=tk.filter(function(x){return /^(btn|bp|bo|bs|bw|bd|bsm|btn-x|btn-dl|btn-danger|act-del)$/.test(x)}),vv=cls.filter(function(x){return _V58.indexOf(x)>=0}).length;
        if(cls.some(function(x){return _OK58.indexOf(x)<0})||cls.indexOf('btn')<0||(dyn?vv<1:vv!==1))_b58.bad.push(fx[0]+':'+fx[1].slice(0,m.index).split('\n').length+' '+cls.join(' '));
        var sm=tag.match(/style=\\?"((?:[^"\\]|'\+[^']*?\+')*)/);if(sm)sm[1].split(';').forEach(function(d){var k=d.split(':')[0].trim();if(_F58.test(k))_b58.sty.push(fx[0]+':'+fx[1].slice(0,m.index).split('\n').length+' '+k)})}});
    var _css58=fs.readFileSync(path.join(SRC,'..','styles.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
    t('58: butoanele btn = o varianta + optional bsm; fara proprietati de stil in style=; .bd / .btn-x / .btn-dl nu mai exista in styles.css',
      [_b58.n>500,_b58.bad.join(', ')||'ok',_b58.sty.join(', ')||'ok',/\.bd\b|\.btn-x\b|\.btn-dl\b/.test(_css58)].join('|'), 'true|ok|ok|false');
    // punctul 59: pe pagina Rapoarte, fiecare card (.rc) are cel mult un buton plin (.bp); trimestrele (si „Anual” la raportul
    // microbiologic) sunt un control segmentat (.bg.seg) de butoane conturate
    var _rap59=fs.readFileSync(SRC+'rapoarte.js','utf8'),_rr59=_rap59.slice(_rap59.indexOf('async function rRap('),_rap59.indexOf('\n}\n',_rap59.indexOf('async function rRap(')));
    var _cards59=_rr59.split(/\(isEN\?'<div class="rc">|'<div class="rc">/).slice(1);
    var _segs59=(_rr59.match(/<div class="bg seg">(?:<button class="btn bo" onclick="[^"]*">[^<]*<\/button>)+<\/div>/g)||[]).map(function(x){return (x.match(/<button/g)||[]).length});
    t('59: Rapoarte — cel mult un .bp pe card (pe limba), trimestrele ca control segmentat (4 + 4, 5 + 5 cu „Anual”)',
      [_cards59.length>=20,_cards59.filter(function(c){var h=c.split(/':'/);return h.some(function(x){return (x.match(/class="btn bp"/g)||[]).length>1})}).length,_segs59.join(',')].join('|'), 'true|0|4,4,5,5');
    // punctul 60: o singura bara de taburi (tabBar, helpers.js); fiecare tab isi pastreaza handlerul de azi (capture.js le apasa dupa onclick)
    var _hs60=fs.readFileSync(SRC+'helpers.js','utf8'),_c60={};vm.createContext(_c60);
    vm.runInContext(_hs60.slice(_hs60.indexOf('function tabBar('),_hs60.indexOf('function todayStart('))+';function esc(s){return String(s)};globalThis.X={tabBar:tabBar}',_c60);
    var _tb60=_c60.X.tabBar([{id:'a',label:'A',onclick:"setXdrTab('a')"},{id:'b',label:'B',onclick:"setXdrTab('b')",n:3}],'b','pill','tb-inline');
    t('60: tabBar = role tablist / tab, aria-selected si tabindex dupa tabul activ, onclick-ul dat neschimbat, numarul in .tab-n; clasa .tab, nu .tb (bara de sus)',
      [/^<div class="tabbar tb-pill tb-inline" role="tablist">/.test(_tb60),(_tb60.match(/role="tab" /g)||[]).length,/class="tab" aria-selected="false" tabindex="-1" onclick="setXdrTab\('a'\)"/.test(_tb60),/class="tab act" aria-selected="true" tabindex="0" onclick="setXdrTab\('b'\)"[^>]*>B<span class="tab-n">3<\/span>/.test(_tb60),/class="tb[" ]/.test(_tb60)].join('|'), 'true|2|true|true|false');
    var _all60=fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'}).map(function(f){return fs.readFileSync(SRC+f,'utf8')}).join('\n'),_css60=fs.readFileSync(path.join(SRC,'..','styles.css'),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
    var _code60=_all60.replace(/\/\/[^\n]*/g,'').replace(/\{version:'[^']*',date:[^\n]*/g,'');
    t('60: clasele vechi de taburi (.ac-ttab, .ac-mtab, .ac-type-tabs, .ac-main-tabs, .cal-view-btns, .dash-period-tab) nu mai exista in cod si in styles.css; tabBar e chemat in 24 de locuri (dashboard 14.12.2026: -1, fereastra 30/60/90 a iesit) (0.34: +1 comutatorul vederilor de pe dashboard, punctul 50; +1 pastilele „Upcoming”, R6; 0.41 P1: −1, randul de vederi al paginii Autocontrol 14.24; 1.0+ J2b: +1, filtrele rapide pe tip de pe pagina Biocide, W1; 1.0+ J4a: +1, grupurile Completare / MDR de pe lista IAAM, W2 — un apel, chemat pe grup; 1.2: +1, limba in primul pas al wizard-ului; +1, perioada ca pastile pe pagina Autocontrol; +1, perioada ca pastile pe pagina XDR; 1.2 (paginile incarcate): +2, filele paginilor Consum si Statistici; Probe P2: +1, vederile Situatia / Lista ale modulelor Autocontrolului, _acViewBar; 1.2 PLAN_TEME: +2, meniul si modul din cardul „Aspect”; 1.2+ Play: +1, grupurile de pe Registrul de alerte XDR; planul anual: +1, Scurt / Complet; povestea unei masuri, 23.12.2026: +1, filtrele listei „Evaluarea masurilor”; 1.4 (tabelele): +2, pe Gram la antibiograma si Watch / Reserve la consum) — 29',
      [/ac-ttab|ac-mtab|ac-type-tabs|ac-main-tabs|cal-view-btns|dash-period-tab[^s]|dpt-cnt/.test(_code60+_css60),(_code60.match(/\btabBar\(/g)||[]).length-1].join('|'), 'false|29');
    // 0.41 (P1): filele Autocontrolului trec prin _acFamTab (0.38 P6); setAutoType / setAutoTab erau pe randurile de file ale paginii 14.24, iesite
    // dashboard 14.12.2026 (PLAN_DASH): setDashPeriod a iesit odata cu fereastra 30/60/90 a panoului „Perioada aceasta”
    t('60: handlerele de azi ale taburilor raman (_acFamTab, setXdrTab, _cfgTab, _calTab, _calView, _objMode, _objFilter, _auditFilter, _tlMode, _tlSecField)',
      ["_acFamTab('","setXdrTab('","_cfgTab='","_calTab='","_calView='","_objMode='","_objFilter='","_auditFilter=","_tlMode='","window._tlSecField='"].filter(function(k){return _code60.indexOf('onclick:"'+k)<0&&_code60.indexOf("onclick:'"+k)<0}).join(' ')||'toate', 'toate');
    // contrastul (randurile 1-5 din CONTRAST_0.32.md): textul pe o culoare de date il alege palOnData; --c-ondata nu mai exista
    var _pj=fs.readFileSync(SRC+'palette.js','utf8'),_cp={};vm.createContext(_cp);vm.runInContext(_pj+';globalThis.X={palOnData:palOnData,palLum:palLum}',_cp);
    t('contrast: palOnData = alb pe culorile inchise, #0F172A pe cele deschise (WCAG); o valoare necunoscuta = alb',
      ['#1565C0','#FFEB3B','#2E7D32','#FBBF24','#E65100','#FFF','rgb(250,250,250)','var(--x)'].map(function(c){return _cp.X.palOnData(c)}).join(' '),
      '#FFFFFF #0F172A #FFFFFF #0F172A #0F172A #0F172A #0F172A #FFFFFF');
    var _cssC=fs.readFileSync(path.join(SRC,'..','styles.css'),'utf8');
    // 1.0+ J1a - --txtL intunecat trece la #A9B9C4 (sistemul J, 2.1; 8,67:1 pe pagina, 7,78:1 pe card)
    // K2 (culorile vechi): .dark .abg-na a iesit (baza are deja --bg / --txtL, jetoane pe tema); testul cere ca .abg-na sa aiba --txtL si nicio
    // suprascriere .dark cu alta culoare
    t('contrast: --txtL intunecat #A9B9C4; .dark .abg-na pe --txtL; insigna notificarilor pe --c-alarm / --onAccent; antetul matricei fara suprascrierea .dark; --c-ondata scos',
      [/\.dark\{[^}]*--txtL:#A9B9C4/.test(_cssC),(/\.abg-na\{[^}]*color:var\(--txtL\)/.test(_cssC)&&!/\.dark \.abg-na\{[^}]*color:(?!var\(--txtL\))/.test(_cssC)),/\.notif-badge\{[^}]*background:var\(--c-alarm\);color:var\(--onAccent\)/.test(_cssC),
       /\.dark \.abg-matrix thead th\{/.test(_cssC),/--c-ondata/.test(_cssC.replace(/\/\*[\s\S]*?\*\//g,'')+_code60)].join('|'), 'true|true|true|false|false');
    t('emoji_ranges.json: simbolurile tipografice raman text (✎ ⚑ ★ ▲ ▼ ✓ ✕, (c), (R)); ☰ 🗐 ⚠ ▶ ◀ 🔴 sunt emoji (fix-ul 47a)',
      [0x270E,0x2691,0x2605,0x25B2,0x25BC,0x2713,0x2715,0xA9,0xAE].filter(_ED.isEmoji).length+' / '+[0x2630,0x1F5D0,0x26A0,0x25B6,0x25C0,0x1F534].filter(_ED.isEmoji).length, '0 / 6');
    t('definitia emoji-ului e una singura: testul, check_translation.js si normcap.py citesc emoji_ranges.json, nu proprietatea Unicode a motorului',
      ['check_translation.js','normcap.py','emoji_def.js'].map(function(f){var x=fs.readFileSync(path.join(__dirname,'eu-tools',f),'utf8');return f+':'+(/emoji_ranges.json|emoji_def.js/.test(x)?'json':'-')+(/\\p\{Extended_Pictographic\}/.test(x.replace(/^\s*(#|\/\/).*$/gm,''))?'+p':'')}).join(' '),
      'check_translation.js:json normcap.py:json emoji_def.js:json');
    var _ek=Object.keys(_emo).concat(Object.keys(EMOJI_PENDING)).filter(function(k,i,a){return a.indexOf(k)===i}).sort();
    t('zero emoji in src (fara fisierele din EMOJI_PENDING, care au exact numarul scris acolo); de la punctul 48 lista e goala',
      _ek.filter(function(k){return (_emo[k]||0)!==(EMOJI_PENDING[k]||0)}).map(function(k){return k+' '+(_emo[k]||0)+'/'+(EMOJI_PENDING[k]||0)}).join(' ')||'ok', 'ok');
  }
  {
    console.log('\n── 0.34: dashboard si ecranele goale (auditul vizual 2, punctele 50–57) ──');
    var _hs34=fs.readFileSync(SRC+'helpers.js','utf8'),_c34={CFG:{lang:'en'}};vm.createContext(_c34);
    var _cut34=function(name){var i=_hs34.indexOf('function '+name+'(');return _hs34.slice(i,_hs34.indexOf('\n',i)+1)};
    vm.runInContext(_cut34('fnd')+_cut34('nd')+_cut34('pctOrDash')+';globalThis.X={nd:nd,pctOrDash:pctOrDash}',_c34);
    t('53: pctOrDash — fara numitor „—” gri (nu „0 %”); cu numitor textul dat al locului, altfel procentul cu o zecimala si separatoarele limbii',
      [_c34.X.pctOrDash(0,0),_c34.X.pctOrDash(0,undefined,'0%'),_c34.X.pctOrDash(3,4,'75%'),_c34.X.pctOrDash(1,3)].join(' | '),
      '<span class="nd">—</span> | <span class="nd">—</span> | 75% | 33.3%');
    var _src34={};['dashboard','iaam','autocontrol','atp','uvcheck','pps','consum_atb','deseuri','biocide','instruire'].forEach(function(f){_src34[f]=fs.readFileSync(SRC+f+'.js','utf8')});
    // 1.0 G3-d (b2): insigna Consum („tinta OMS atinsa / sub tinta”) a devenit linia de referinta a tintei globale, tot doar cu numitor (asteptare schimbata, declarat)
    // Probe 2026-12-13 (P3): cardurile probelor, ATP / proteinelor si UV au devenit povestea (_acStoryHTML, autocontrol.js), care pune „—” prin nd() fara
    // nicio inregistrare; cele trei locuri sunt acum unul singur, citit de toate trei modulele (asteptare schimbata, declarat)
    // povestea pe pagini (19.12.2026): cardurile IAAM, Consum si Deseuri au devenit povestea paginii (stBox, helpers.js); „—” fara numitor tot prin nd()
    // (IAAM: rata si procentul MDR prin stPct; Consum: Access / Watch / Reserve doar cu DDD AWaRe, tinta doar cu ele; Deseuri: kg pe zi-pacient)
    // povestea pe PPS (23.12.2026): procentele trec prin p1 (nd() fara numitor), iar pragul de 80 % se scrie doar cu prescriptii
    // (asteptare schimbata, declarat)
    t('53: cele 13 locuri trec prin pctOrDash / nd (dashboard 4, HAI, autocontrol + ATP + UV prin povestea comuna, PPS 3, Consum 3, Deseuri 1 (1.2: cardurile pe cod au iesit), Biocide 1 (1.3: povestea, doar cu date)); insigna PPS si linia de referinta Consum doar cu numitor (1.2: randul scurt _accessTargetKs, referinta intreaga in title)',
      [(_src34.dashboard.match(/pctOrDash\(|nd\(\)/g)||[]).length>=3,/rate!=null\?fnd\(rate,2\):nd\(\)/.test(_src34.iaam)&&/stPct\(mdr,ms_\.elig\)/.test(_src34.iaam),/\{v:c\.n\?_acStPct\(c\.pct\)\+'%':nd\(\)/.test(_src34.autocontrol),
       /_acStoryHTML\(/.test(_src34.atp),/_acStoryHTML\(/.test(_src34.uvcheck),/p1=function\(v\)\{return v==null\?nd\(\)/.test(_src34.pps),/if\(t\.rx\)\{\s*var low=/.test(_src34.pps)&&/st:doc==null\?''/.test(_src34.pps),
       (_src34.consum_atb.match(/c\.j01DDD>0\?pc\(/g)||[]).length,/if\(c\.j01DDD>0\)\{\s*var tg=_accessTargetShort\(E\)/.test(_src34.consum_atb),(_src34.deseuri.match(/kd!=null\?fnd\(kd,2\):nd\(\)/g)||[]).length,
       (_src34.biocide.match(/allData\.length\?await _bioStoryHTML\(/g)||[]).length].join('|'), 'true|true|true|true|true|true|true|3|true|1|1');
    // 1.3: comparatiile „Situatiei” stau in tabel; o cifra de anul trecut apare doar cu date pe toate lunile comparate
    t('53: randurile de deseuri si biocide nu compara un an fara date',
      (function(x){return [/p:wSame\?wSum\(w0,wM\):null/.test(x),/p:bE&&bP\?bT\(y-1\):null/.test(x)].join('|')})(fs.readFileSync(SRC+'dash_situatia.js','utf8')),'true|true');
    // povestea pe pagini (19.12.2026): insigna a devenit propozitia din poveste, cu aceeasi regula (declarat)
    t('53 (D2): instruire — „minimul de 2 pe an” verde cand e atins, chihlimbar doar la an incheiat; anul in curs sub minim fara culoare',
      /minOk\?stW\('ok'[\s\S]{0,120}:stW\(yrDone\?'wn':'b'/.test(_src34.instruire)&&/yrDone=y<new Date\(\)\.getFullYear\(\)/.test(_src34.instruire), true);
    // 54 - caseta goala comuna: un buton plin, legatura spre capitolul din manual (titlul din MAN_SECTIONS, in limba afisata)
    var _c54={CFG:{lang:'en'},MAN_SECTIONS:[{id:'focare',ro:{t:'Focare'},en:{t:'Outbreaks'}}],ico:function(n){return '<i data-i="'+n+'"></i>'},
      _jsArg:function(v){return JSON.stringify(v).replace(/"/g,'&quot;')}};vm.createContext(_c54);
    var _cutF=function(src,name){var i=src.indexOf('function '+name+'(');var j=src.indexOf('\n}\n',i);return src.slice(i,j+3)};
    vm.runInContext(_cutF(_hs34,'emptyState')+_cutF(_hs34,'esAct')+_cutF(_hs34,'_esTail')+_cutF(_hs34,'_manTitle')+';globalThis.X={emptyState:emptyState,esAct:esAct}',_c54);
    var _es54=_c54.X.emptyState('No outbreaks.',{label:'New outbreak',onclick:'editFocar()'},'focare');
    t('54: emptyState — fraza, un singur buton plin, legatura „Manual: <capitol>” in limba afisata',
      [(_es54.match(/class="btn bp"/g)||[]).length,/onclick="_goManual\(&quot;focare&quot;\);return false"/.test(_es54),/Manual: Outbreaks<\/a>/.test(_es54)].join('|'),'1|true|true');
    _c54.CFG.lang='ro';
    t('54: esAct pune actiunea in caseta existenta (textul ei ramane), inaintea primului </div> de dupa class="es"; RO: titlul romanesc',
      _c54.X.esAct('<div class="pn"><div class="pb"><div class="es"><p>Nimic.</p></div></div></div>',null,'focare'),
      '<div class="pn"><div class="pb"><div class="es"><p>Nimic.</p><div class="es-man"><a href="#" onclick="_goManual(&quot;focare&quot;);return false"><i data-i="book-open"></i>Manual: Focare</a></div></div></div></div>');
    var _f54={};['focare','aes','atp','uvcheck','pps','consum_atb','antibiograma','documente','calendar','statistici','biocide','iaam','icd','xdr','instruire','obiective','rapoarte'].forEach(function(f){_f54[f]=fs.readFileSync(SRC+f+'.js','utf8')});
    t('54: fiecare pagina din tabelul DASH_0.34.md §3 trece prin emptyState / esAct / _esTail (capitolul ei din manual)',
      Object.keys(_f54).filter(function(f){return f!=='rapoarte'&&!/(emptyState|esAct|_esTail)\(/.test(_f54[f])}).join(',')||'toate', 'toate');
    var _man54=fs.readFileSync(SRC+'manual.js','utf8');
    t('54: capitolele citate de casetele goale exista in manual',
      Object.keys(_f54).map(function(f){return (_f54[f].match(/(?:emptyState|esAct|_esTail)\([\s\S]{0,400}?,'([a-z_]+)'(?:,null,'es-sm')?\)/g)||[]).map(function(m){return m.match(/,'([a-z_]+)'(?:,null,'es-sm')?\)$/)[1]})})
        .reduce(function(a,b){return a.concat(b)},[]).filter(function(id){return _man54.indexOf("{id:'"+id+"',")<0}).join(',')||'toate', 'toate');
    t('54 (D3): Rapoarte — linia „documentul ar iesi gol” pe card, recunoscut dupa generator; butonul ramane (nu se dezactiveaza)',
      [/await _rapEmptyNotes\(el\)/.test(_f54.rapoarte),/fn:'genAnalizaIAAMWord',src:'iaam'/.test(_f54.rapoarte),/card\.insertBefore\(p,b\)/.test(_f54.rapoarte),/disabled/.test(_f54.rapoarte.slice(_f54.rapoarte.indexOf('async function _rapEmptyNotes'),_f54.rapoarte.indexOf('async function _rapEmptyNotes')+1500))].join('|'),'true|true|true|false');
    // 56 - fara canvas gol
    var _c56={};vm.createContext(_c56);vm.runInContext(_cutF(_hs34,'chartHasData')+';globalThis.X=chartHasData',_c56);
    t('56: chartHasData — o serie doar cu 0 / null / goala nu are date; o singura valoare nenula are',
      [_c56.X([0,0,null]),_c56.X([]),_c56.X(null),_c56.X([0,null,2]),_c56.X(['0','1'])].join('|'),'false|false|false|true|true');
    var _d56=fs.readFileSync(SRC+'dashboard.js','utf8'),_k56=fs.readFileSync(SRC+'consum_atb.js','utf8'),_a56=fs.readFileSync(SRC+'autocontrol.js','utf8');
    t('56: graficul dashboard-ului (c1; 1.3) si chLines trec prin chartOrEmpty; AWaRe doar cu DDD J01; graficul pe tip de proba e barList',
      [['c1','c2','c3','c4'].filter(function(c){return _d56.indexOf("chartOrEmpty('"+c+"'")>=0}).length,!/chartOrEmpty\('c[234]'/.test(_d56),
       /chartOrEmpty\(canvas,series\.some\(/.test(fs.readFileSync(SRC+'charts.js','utf8')),/if\(t\.j01DDD>0\)\{/.test(_k56),/barList\(/.test(_a56)&&!/new Chart\(/.test(_a56)].join('|'),'1|true|true|true|true');
    // 55 - „Primii pasi”
    var _c55={CFG:{lang:'en'},ico:function(n){return '['+n+']'},_jsArg:function(v){return JSON.stringify(v)},_esTail:function(){return ''}};vm.createContext(_c55);
    vm.runInContext(_cutF(_d56,'dashStartDone')+_cutF(_d56,'dashStartHTML')+';globalThis.X={done:dashStartDone,html:dashStartHTML}',_c55);
    var _st55={secs:true,stats:true,iaam:false,lab:false,cal:true},_h55=_c55.X.html(_st55,true);
    t('55: panoul are 4 pasi (sectiile doar cand lipsesc), cei facuti cu bifa si fara buton, contorul „facuti / total”',
      [(_h55.match(/<li/g)||[]).length,(_h55.match(/class="ok"/g)||[]).length,(_h55.match(/dashStartGo\(/g)||[]).length,/2 \/ 4/.test(_h55),(_c55.X.html({secs:false,stats:false,iaam:false,lab:false,cal:false},false).match(/<li/g)||[]).length].join('|'),'4|2|2|true|5');
    // 0.41 (P6): varianta fara profil a pasului 4 (Calendar › Termene) a iesit; contextul nu mai are profileOn
    var _sc55={secs:true,stats:true,iaam:true,lab:true,cal:false},_hp55=_c55.X.html(_sc55,true);
    t('55 (D4): pasul 4 — Configurare › Tara (termenele vin din profilul de tara); panoul dispare doar cu toti pasii facuti',
      [!/dashStartGo\("cal"\)|Calendar → Deadlines|profileOn/.test(_hp55+_cutF(_d56,'dashStartHTML')),/dashStartGo\("tara"\)/.test(_hp55)&&/Settings → Country/.test(_hp55),_c55.X.done(_st55),_c55.X.done({secs:true,stats:true,iaam:true,lab:true,cal:true})].join('|'),'true|true|false|true');
    t('55: „Ascunde” e alegerea calculatorului (protectedKeys); panoul vechi A2-07 („Cum incepi”, doar fara sectii) nu mai exista',
      [/'dash_start_hidden'/.test(fs.readFileSync(SRC+'sync.js','utf8')),/Doi pasi sunt de ajuns/.test(_d56),/!CFG\.dash_start_hidden/.test(_d56)].join('|'),'true|false|true');
    // 50 - doua vederi
    var _c50={CFG:{},ico:function(n){return n}};vm.createContext(_c50);vm.runInContext(_cutF(_d56,'dashView')+_cutF(_d56,'dashSectionOrder')+_cutF(_d56,'dashWidgetGroups')+';globalThis.X={v:dashView,o:dashSectionOrder,g:dashWidgetGroups}',_c50);
    // dashboard 14.12.2026 (PLAN_DASH): nicio sectiune in ambele vederi; „Astazi” = ce e de facut, „Situatia” = indicatorii si graficele (cererea userului)
    t('50: ordinea sectiunilor — „Astazi”: alertele, calendarul, activitatea; „Situatia”: povestea, graficele si tabelul (1.3, o singura sectiune); nicio sectiune in ambele; implicit „Astazi”',
      [_c50.X.o('azi').join(','),_c50.X.o('situatia').join(','),_c50.X.o('azi').filter(function(k){return _c50.X.o('situatia').indexOf(k)>=0}).length,_c50.X.v(),(_c50.CFG.dash_view='situatia',_c50.X.v()),(_c50.CFG.dash_view='altceva',_c50.X.v()),
       _c50.X.o('sectie').join(','),(_c50.CFG.dash_view='sectie',_c50.X.v())].join('|'),
      'azHero,absent,alerts,todo,miniCal,activity|sit|0|azi|situatia|azi|sectie|sectie');   // 15.12.2026: „De lucru” (todo) pe Astazi, a treia vedere „Pe sectie"
    var _wk50=function(v){return [].concat.apply([],_c50.X.g(v,false).map(function(g){return g.items.map(function(i){return i[0]})})).join(',')};
    t('50 (dashboard 14.12.2026 (PLAN_DASH)): „Personalizeaza” arata doar cheile vederii deschise; nicio cheie in ambele; atpKpi a iesit',
      [_wk50('azi'),_wk50('situatia'),_wk50('sectie'),/_dwGroups=dashWidgetGroups\(dashView\(\),isEN\)/.test(_d56),/\(!_totalWidgets\?'':'<button id="dash-cfg-btn"/.test(_d56)].join('|'),'azHero,absent,todo,miniCal,activity|sitStory,kpi,acMethods,audKpi,docsKpi,charts,desChart||true|true');   // 1.3: cheile vechi raman (randurile tabelului), plus povestea
        // 15.12.2026: „Pe sectie” fara chei, deci fara buton
    var _ui50=fs.readFileSync(SRC+'ui.js','utf8'),_cal50=fs.readFileSync(SRC+'calendar.js','utf8'),_pps50=fs.readFileSync(SRC+'pps.js','utf8');
    t('50 (D5): comutatorul cheama dashOrder (captura apasa onclick-urile cu „tab” / „view”), vederea in protectedKeys; datele „Situatiei” se citesc doar in vederea ei',
      [/onclick:"dashOrder\('azi'\)"/.test(_d56)&&/onclick:"dashOrder\('situatia'\)"/.test(_d56)&&/onclick:"dashOrder\('sectie'\)"/.test(_d56),/dashView\(\)==='situatia'\)S\.sit=await dashSitHTML/.test(_d56),/'dash_view'/.test(fs.readFileSync(SRC+'sync.js','utf8'))&&/'dash_sec'/.test(fs.readFileSync(SRC+'sync.js','utf8'))].join('|'),'true|true|true');
    t('50: „Personalizeaza” — cheile vechi ascund randurile tabelului (toggleWidget pe toate elementele cu cheia)',
      [/'<tr data-dw="'\+r\.dw\+'"/.test(fs.readFileSync(SRC+'dash_situatia.js','utf8')),/querySelectorAll\('\[data-dw="'\+key\+'"\]'\)/.test(_ui50)].join('|'),'true|true');
    t('50 (D6): „Upcoming” porneste pe Azi; fara nimic azi, linia „Nimic programat azi · următorul” cu legatura (RO si EN)',
      [/window\._dashCalPeriod\|\|'azi'/.test(_cal50),/Nimic programat azi · următorul: /.test(_cal50),/Nothing scheduled today · next: /.test(_cal50)].join('|'),'true|true|true');
    var _c50p={};vm.createContext(_c50p);vm.runInContext(_cutF(_pps50,'ppsTotals')+';globalThis.X=ppsTotals',_c50p);
    t('50: ppsTotals — o singura formula (pagina PPS, raportul manual, dashboard); study_meta si pps_ir nu intra',
      JSON.stringify(_c50p.X([{patients:10,iaam_found:1,patients_au:4},{patients:'5',iaam_found:'1'},{type:'study_meta',patients:99},{type:'pps_ir',patients:99}])),
      '{"pat":15,"au":4,"hai":2,"rx":0,"doc":0}');
    // 51 - gruparea
    var _ui51=fs.readFileSync(SRC+'ui.js','utf8'),_d51=fs.readFileSync(SRC+'dashboard.js','utf8')+fs.readFileSync(SRC+'dash_situatia.js','utf8');
    // dashboard 14.12.2026 (PLAN_DASH): panoul „Documente si capacitate” pastreaza doua randuri (documentele valabile, docsKpi; paturile, kpi); fereastra, documentele expirate
    // si ATP / proteine / UV au iesit (aceleasi ca lista „Evenimente”, caseta de alerte si „Autocontrol pe metode”)
    // 1.3: panoul „Documente si capacitate” a devenit randuri in tabelul „Situatiei”, pe aceleasi chei
    t('51 (D8): fara carduri de paturi / ATP / UV / fereastra; randurile tabelului cu cheile vechi (docsKpi x1, atpKpi x0, paturile pe kpi)',
      [/kcIco\('bed'\)/.test(_d51),/data-dw="atpKpi"><div class="kg">/.test(_d51),(_d51.match(/R\.push\(\{dw:'docsKpi'/g)||[]).length,(_d51.match(/dw:'atpKpi'/g)||[]).length,(_d51.match(/R\.push\(\{dw:'kpi',k:'beds'/g)||[]).length].join('|'),'false|false|1|0|1');
    t('51: tabelul se ascunde doar cu toate randurile ascunse (dashPanelRefresh, si dupa toggleWidget); setDashPeriod a iesit (dashboard 14.12.2026 (PLAN_DASH))',
      [/function dashPanelRefresh\(\)/.test(_d51),/dashPanelRefresh\(\)/.test(_ui51),/function setDashPeriod/.test(_ui51)].join('|'),'true|true|false');
    t('51: redzero vede si randurile panoului (shots.js le captureaza, un zero cu punct = defect)',
      [/\.dp-row/.test(fs.readFileSync(path.join(__dirname,'eu-tools','shots.js'),'utf8')),/dp-\(al\|av\)/.test(fs.readFileSync(path.join(__dirname,'eu-tools','redzero.js'),'utf8'))].join('|'),'true|true');
    // 57 - audituri fara date
    var _a57=fs.readFileSync(SRC+'audituri.js','utf8'),_c57={};vm.createContext(_c57);
    vm.runInContext(_a57.match(/var AUD_COMMON_TYPES=\[[^\]]*\];/)[0]+';globalThis.X=AUD_COMMON_TYPES',_c57);
    var _cfg57=fs.readFileSync(SRC+'config.js','utf8');
    t('57 (D10): 12 categorii obisnuite, toate definite in configurarea implicita, cu rotatia biocidelor in locul IPCAF',
      [_c57.X.length,_c57.X.filter(function(k){return _cfg57.indexOf("audit_type:'"+k+"'")<0}).join(',')||'toate',_c57.X.indexOf('rotatie_biocide')>=0,_c57.X.indexOf('ipcaf')<0].join('|'),'12|toate|true|true');
    t('57: fara niciun audit in an — categoriile obisnuite vizibile, restul sub „+N alte categorii” (pliate implicit, cheie proprie aud_more)',
      [/if\(_noAud\)\{_catsFull=cats\.filter\(c=>AUD_COMMON_TYPES\.indexOf\(c\.audit_type\)>=0\)/.test(_a57),/explOpen\(_noAud\?'aud_more':'aud_empty',!_noAud&&!_catsFull\.length\)/.test(_a57)].join('|'),'true|true');
    // R2 - .tb e bara de sus (0.33): niciun tabel din src/js nu o mai poarta
    t('R2: niciun element din src/js nu foloseste clasa .tb (bara de sus, sticky); tabelul previzualizarii LIS e .dt',
      fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&/class="tb"/.test(fs.readFileSync(SRC+f,'utf8'))}).join(',')||'niciunul','niciunul');
    // R3 - graficele paginilor parasite
    var _ui3=fs.readFileSync(SRC+'ui.js','utf8');
    t('R3: dupa fiecare randare se distrug graficele al caror canvas nu mai e in document (Consum, Multi-an); destroy-urile modulelor tolereaza un grafic deja distrus',
      [/function render\(\)\{return Promise\.resolve\(renderPage\(A\.page\)\)\.then\(function\(r\)\{_chartsGc\(\)/.test(_ui3),/!c\.canvas\.isConnected\)c\.destroy\(\)/.test(_ui3),
       /try\{_dddChartMo\.destroy\(\)\}catch/.test(fs.readFileSync(SRC+'consum_atb.js','utf8')),/try\{c\.destroy\(\)\}catch/.test(fs.readFileSync(SRC+'multian.js','utf8'))].join('|'),'true|true|true|true');
    // R5 - defectul scapat la 0.33: glifa pusa doar in ramura engleza. Testul lexical vede AMBELE ramuri (isEN true / false):
    // fiecare eticheta .kl din src/js are glifa cardului chiar inaintea ei, in sursa
    t('R5: fiecare eticheta de card (<div class="kl") din src/js are glifa chiar inainte, in ambele ramuri de limba',
      fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).map(function(f){var x=fs.readFileSync(SRC+f,'utf8'),re=/<div class="kl"/g,m,bad=[];
        while((m=re.exec(x))){if(!/kcIco\('[a-z0-9-]+'\)\+'$/.test(x.slice(Math.max(0,m.index-40),m.index)))bad.push(x.slice(0,m.index).split('\n').length)}
        return bad.length?f+':'+bad.join(','):''}).filter(Boolean).join(' ')||'toate','toate');
    var _cal6=fs.readFileSync(SRC+'calendar.js','utf8');
    t('R6: pastilele „Upcoming” trec prin tabBar (pill), handlerul dashCalPeriod; nicio pastila cu stil inline in renderDashCalendar',
      [/tabBar\(periods\.map\(/.test(_cal6),/onclick:'dashCalPeriod\('\+_jsArg\(p\.key\)\+'\)'/.test(_cal6),/border-radius:12px;border:1px solid '\+\(act\?/.test(_cal6)].join('|'),'true|true|false');
    // 1.3: sparkTrend / sparkSVG (52, D9) au iesit cu cardurile „Situatiei”; barele pe luni ale tabelului sunt sitBars (test_pure.js)
    // R1 - Obiective in familia .kc (randurile din KPI_CARDS_0.32.md, verificate de Fable)
    var _o1=fs.readFileSync(SRC+'obiective.js','utf8');
    // povestea pe pagini (19.12.2026): cele patru carduri au devenit povestea (_objStoryHTML), cu aceleasi stari: atinse verde > 0, aproape de tinta
    // chihlimbar > 0, neatinse rosu > 0 (un zero fara culoare), gradul de conformitate neutru (asteptare schimbata, declarat)
    t('R1: Obiective — povestea: atinse ok > 0, aproape de tinta wn > 0, neatinse al > 0, gradul neutru; niciun kpi-card ramas',
      [/kpi-card/.test(_o1.replace(/\/\/[^\n]*/g,'')),/st:ok\.length\?'ok':''/.test(_o1),/st:at\.length\?'wn':''/.test(_o1),
       /st:nc\.length\?'al':''/.test(_o1),/\{v:ev\?stPct\(ok\.length,ev\):nd\(\),l:[^}]*\}/.test(_o1)&&!/\{v:ev\?stPct\(ok\.length,ev\):nd\(\),[^}]*st:/.test(_o1)].join('|'),'false|true|true|true|true');
    // regula 0.9 pe ecranele goale
    var _ui09=fs.readFileSync(SRC+'ui.js','utf8');
    t('0.9 pe ecranele goale: dupa randare, cand pagina arata o actiune de ecran gol (.es .btn.bp), celelalte butoane pline ale paginii trec pe contur',
      [/_chartsGc\(\);_esOneFilled\(\);_cfAfter\(\);_svShow\(\);return r/.test(_ui09),/var keep=mn\.querySelector\('\.es \.btn\.bp'\)/.test(_ui09),/b\.classList\.remove\('bp'\);b\.classList\.add\('bo'\)/.test(_ui09)].join('|'),'true|true|true');
  }
  {
    console.log('\n── 0.35: textele si valorile nationale ramase in editia EU ──');
    // B9 - denumirea AFISATA a unui antibiotic trece prin atbLabel (regula 0.15); atbName da denumirea romaneasca din lista si
    // ramane doar unde valoarea se SALVEAZA (atb_name, importurile potrivesc pe ea) sau in ramura romaneasca. Fiecare apel
    // atbName( din src/js e trecut aici cu motivul lui; un apel nou pica testul pana e clasificat.
    var ATBNAME_OK={
      'consum_atb.js':[
        ["atb_name:atbName(atc),quantity_g", 'salvat: inregistrarea de consum'],
        ["(CFG.lang==='en'?atbLabel(atc):atbName(atc))+' '+qty", 'ramura romaneasca a jurnalului (consum)'],
        ["atb_name:atbName(matchedAtc)", 'salvat: importul de consum'],
        ["atb_name:atbName(atc),", 'salvat: avizarea'],
        ["(CFG.lang==='en'?atbLabel(atc):atbName(atc)));", 'ramura romaneasca a jurnalului (avizare)']],
      'iaam.js':[["name:CFG.lang==='en'?atbName(sel.value)", 'salvat: in engleza optiunea arata eticheta englezeasca, numele salvat ramane cel romanesc din lista']],
      'audituri.js':[["_foRows[idx].atb=atc?((typeof atbName==='function')?atbName(atc):atc)", 'salvat: randul auditului FO']],
      'backup.js':[["o[f]=atbName(nou)", 'salvat: migrarea codurilor ATC']],
      'config_page.js':[["CFG.atb_restricted.push({atc:atc,name:atbName(atc)", 'salvat: lista cu avizare']],
      'helpers.js':[["fallback||(typeof atbName==='function'?atbName(atc):atc)", 'atbLabel: rezerva, in romana si fara denumire englezeasca']],
      'data_atb.js':[["(atb_name:atbName(atc)", 'comentariu']],
      'plan_doc.js':[["atbLabel(a,atbName(a))", 'rezerva lui atbLabel: lista cu avizare a planului anual']],
      'ajutor.js':[["atbName(", 'nota de versiune (CHANGELOG)']]};
    var _b9=[];
    fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).forEach(function(f){
      fs.readFileSync(SRC+f,'utf8').split('\n').forEach(function(l,i){
        var n=(l.match(/atbName\(/g)||[]).length-(l.match(/function atbName\(/g)||[]).length;if(n<=0)return;
        var ok=(ATBNAME_OK[f]||[]).filter(function(e){return l.indexOf(e[0])>=0}).length;
        if(ok<1)_b9.push(f+':'+(i+1))});
    });
    t('B9: fiecare atbName( din src/js e un nume salvat, ramura romaneasca sau rezerva lui atbLabel (lista ATBNAME_OK)', _b9.join(' ')||'ok', 'ok');
    var _cs9=fs.readFileSync(SRC+'consum_atb.js','utf8');
    t('B9: atbName( in ramura engleza a unui ternar de limba (isEN / E / CFG.lang): doar iaam.js, unde e numele salvat',
      fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).map(function(f){return (fs.readFileSync(SRC+f,'utf8').match(/(?:isEN|\bE|_E|CFG\.lang==='en')\?atbName\(/g)||[]).length?f:''}).filter(Boolean).join(' ')||'niciunul',
      'iaam.js');
    t('B9: jurnalul consumului si al avizarilor scrie in engleza denumirea din atbLabel', (_cs9.match(/\(CFG\.lang==='en'\?atbLabel\(atc\):atbName\(atc\)\)/g)||[]).length, 2);
    // A3 - media ESAC-Net a tarii: din BENCHMARKS (atb.esac_country_*), in editia RO din benchmarks.js, in editia EU doar din profil
    var _ca3=fs.readFileSync(SRC+'consum_atb.js','utf8');
    t('A3: consum_atb.js nu mai scrie media tarii (fara [45,42,13], fara ro_avg_ddd1000, fara ~45%)', [/\[45,42,13\]/.test(_ca3),/ro_avg_ddd1000/.test(_ca3),/'~45%'/.test(_ca3)].join(), 'false,false,false');
    var _a3=function(ed,prof){var c={console:console,CFG:{lang:'en',sections:[]},A:{year:2026},window:null,document:{addEventListener:function(){},getElementById:function(){return null},querySelector:function(){return null},querySelectorAll:function(){return []}},localStorage:{getItem:function(){return null},setItem:function(){}},navigator:{},setTimeout:setTimeout,clearTimeout:clearTimeout,addEventListener:function(){}};c.window=c;vm.createContext(c);
      ['country/'+ed+'.js','core.js','sync.js','benchmarks.js','config.js','profile.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      vm.runInContext(_cutF(_ca3,'_esacCountry')+';'+_cutF(_ca3,'_esacCC')+';globalThis.X=function(){return JSON.stringify([_esacCountry(),_esacCC()])}',c);
      if(prof){c.CFG.country_profile=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;vm.runInContext('_profileRefresh()',c)}
      return c.X()};
    t('A3: editia EU fara profil — fara media tarii (doar UE/SEE)', _a3('eu',0), '[null,"Country"]');
    // 0.42 (E1, D4–D5): DDD total care 2025, AWaRe pe sectorul spitalicesc 2025, cu anul (ref/ECDC_AMC_AWaRe_2025_*.xlsx)
    // 1.0 G4-a: DDD total din raportul ESAC-Net 2025 (24,2); AWaRe ramane din exportul preliminar (asteptare schimbata, declarat)
    t('A3: editia EU cu profiles/RO.json — media romaneasca (DDD total 24,2, AWaRe sector spitalicesc 27,5 / 67,9 / 3,8, anul 2025), cu codul tarii din profil', _a3('eu',1), '[{"ddd":24.2,"awr":[27.5,67.9,3.8],"dddYear":2025,"awrYear":2025},"RO"]');
    // B5 - liniile de referinta: doar in editia cu methods.bmRefLines; valorile din BENCHMARKS (editie sau profil)
    var _b5=function(ed,prof,lang){var c={console:console,CFG:{lang:lang||'en',sections:[]},A:{year:2026},window:null,document:{addEventListener:function(){},getElementById:function(){return null},querySelector:function(){return null},querySelectorAll:function(){return []}},localStorage:{getItem:function(){return null},setItem:function(){}},navigator:{},setTimeout:setTimeout,clearTimeout:clearTimeout,addEventListener:function(){}};c.window=c;vm.createContext(c);
      ['country/'+ed+'.js','core.js','sync.js','benchmarks.js','config.js','profile.js','helpers.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      if(prof){c.CFG.country_profile=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;vm.runInContext('_profileRefresh()',c)}
      vm.runInContext('CFG.lang='+JSON.stringify(lang||'en'),c);var E=(lang||'en')==='en';return vm.runInContext('['+["'pps','hai_prevalence'","'pps','amu_prevalence'","'iaam','mrsa_percent'","'iaam','car_ns_kpn_percent'","'audituri','hand_hygiene_target'"].map(function(k){return 'bmRefText('+k+','+E+')'}).join(',')+'].join("\\n")',c)};
    t('B5: editia EU — valorile europene si tinta aplicatiei, „Reference: … (source)”', _b5('eu',0),
      'Reference: 7.1% (ECDC PPS 2022-2023 — EU/EEA)\nReference: 35.5% (ECDC PPS 2022-2023 — EU/EEA)\nReference: 14.1% — ECDC, EARS-Net AER 2025 (2025 data), EU/EEA population-weighted mean (invasive isolates)\nReference: 12% — ECDC, EARS-Net AER 2025 (2025 data), carbapenem-resistant K. pneumoniae, EU/EEA population-weighted mean (invasive isolates)\nReference: 80% — application target (WHO sets no universal figure)');   // 0.43 S (D1); 1.0 G4-a: EARS-Net 2025 (asteptare schimbata, declarat)
    t('0.43 S: BENCHMARKS fara ddd_per_1000 / ddd_per_100 / j01d_c3g; amu_prevalence de baza = 35,5 (aceeasi sursa ca eu.js); eu.js fara randurile lor null',
      (function(){var c={CFG:{lang:'en'},window:null};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync(SRC+'country/eu.js','utf8')+';globalThis.COUNTRY=COUNTRY',c);var src=fs.readFileSync(SRC+'benchmarks.js','utf8');
        return [/^\s*(ddd_per_1000|ddd_per_100|j01d_c3g):\{/m.test(src),/amu_prevalence:\{value:35\.5,unit:'%',source:'ECDC PPS 2022-2023 — UE\/SEE'/.test(src),c.COUNTRY.methods.benchmarks.some(function(r){return /ddd_per_|j01d_c3g/.test(r[1])})].join()})(), 'false,true,false');
    t('0.43 S / 1.0 G4-a: EARS-Net 2025 in eu.js (14,1 / 12,0, year 2025), RO.json pe EARS-Net 2025 Romania (34,0 / 49,7) si fisa PPS (3,1); S7 marcate fara an',
      (function(){var c={CFG:{lang:'en'},window:null};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync(SRC+'country/eu.js','utf8')+';globalThis.COUNTRY=COUNTRY',c);
        var eu=function(k){var r=c.COUNTRY.methods.benchmarks.filter(function(x){return x[1]===k})[0][2];return r.value+'/'+r.year};
        var ro=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile.benchmarks,rv=function(k){var r=ro.filter(function(x){return x.indicator===k})[0];return r.value+'/'+(r.year||'-')};
        var s7=ro.filter(function(x){return ['iaam.rate_per_1000','iaam.mdr_percent','autocontrol.overall_conformity','deseuri.kg_per_patient_day'].indexOf(x.indicator)>=0});
        return [eu('mrsa_percent'),eu('car_ns_kpn_percent'),rv('iaam.mrsa_percent'),rv('iaam.car_ns_kpn_percent'),rv('pps.hai_prevalence'),
          s7.filter(function(x){return /; national source — document not in Resurse$/.test(x.source)&&/; sursa nationala — document neadus in Resurse$/.test(x.sourceRo)&&!x.year}).length].join(' ')})(),
      '14.1/2025 12/2025 34/2025 49.7/2025 3.1/- 4');
    // 1.0 G3-d (b2): „tinta OMS ≥60%” (fara document) a iesit; promptul spune tinta globala ONU de 70 % ca tinta globala (asteptare schimbata, declarat)
    t('0.43 S: promptul AI al consumului fara „~360 DDD/1000” si fara „Reserve <5 %”, in ambele limbi; fara 60 %, cu tinta globala de 70 % (1.0 G3-d b2)',
      (function(){var a=fs.readFileSync(SRC+'ai.js','utf8');return [/~360|<5%/.test(a.replace(/\/\/[^\n]*/g,'')),/≥60%/.test(a.replace(/\/\/[^\n]*/g,'')),/BENCHMARKS: global target \(UN political declaration on AMR, 2024\): at least 70%/.test(a),/REPERE: tinta globala \(declaratia politica ONU privind RAM, 2024\): cel putin 70%/.test(a)].join()})(), 'false,false,true,true');
    t('0.43 S: clauzele 6, 9, 10 ale Directivei 2010/32/UE verbatim in aes.js, EN si RO; „finalizarea schemei” = regula aplicatiei',
      (function(){var a=fs.readFileSync(SRC+'aes.js','utf8').replace(/\n\/\/ +/g,' ');return ['workers shall be offered vaccination','Workers shall immediately report any accident or incident involving sharps','the employer investigates the causes and circumstances and records the accident/incident',
        'lucrătorilor ar trebui li se ofere posibilitatea vaccinării','Lucrătorii trebuie să semnaleze imediat superiorului lor','angajatorul investighează cauzele și circumstanțele și înregistrează accidentul/incidentul',
        '„Urmareste finalizarea schemei de vaccinare” NU e in clauza 6'].filter(function(x){return a.indexOf(x)<0}).length})(), 0);
    t('B5: editia EU in romana — „Referinta”, separatorul zecimal romanesc, tinta aplicatiei in romana', _b5('eu',0,'ro').split('\n')[0]+' | '+_b5('eu',0,'ro').split('\n')[4],
      'Referinta: 7,1% (ECDC PPS 2022-2023 — UE/SEE) | Referinta: 80% — tinta aplicatiei (OMS nu stabileste o cifra universala)');
    t('B5: editia EU cu profiles/RO.json — valorile nationale (MRSA, CRKP, prevalenta IAAM); media AU si tinta raman implicite', _b5('eu',1),
      'Reference: 3.1% — ECDC PPS 2022-2023, Romania country summary sheet (53 hospitals, 21 866 patients): HAI prevalence, % patients with HAI\nReference: 35.5% (ECDC PPS 2022-2023 — EU/EEA)\nReference: 34% — ECDC, EARS-Net AER 2025, country summaries — Romania, 2025: MRSA, % of invasive S. aureus isolates (n = 1 025)\nReference: 49.7% — ECDC, EARS-Net AER 2025, country summaries — Romania, 2025: carbapenem (imipenem/meropenem) resistance, % of invasive K. pneumoniae isolates (n = 1 216)\nReference: 80% — application target (WHO sets no universal figure)');   // 0.43 S (D2, D3)
    t('B5: cititorii — povestea PPS (23.12.2026; pana atunci cardurile) si nota graficului AU, tabelul EARS-Net invaziv, cele doua Word-uri IGM',
      [(fs.readFileSync(SRC+'pps.js','utf8').match(/bmRefText\('pps','(?:hai|amu)_prevalence',E\)/g)||[]).length,(fs.readFileSync(SRC+'raport_micro.js','utf8').match(/bmRefParas\('iaam','(?:mrsa_percent|car_ns_kpn_percent)'/g)||[]).length,/ea\.nInv,ea\.invazive,refEars\)/.test(fs.readFileSync(SRC+'raport_micro.js','utf8')),(fs.readFileSync(SRC+'audituri.js','utf8').match(/bmRefParas\('audituri','hand_hygiene_target',isEN\)/g)||[]).length].join(), '3,2,true,2');
    t('B5: editia EU scoate DDD/100, C3G, DDD/1000 si cele doua „tinte OMS” vechi; igm_compliance iese', (function(){var c={CFG:{lang:'en'},window:null};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync(SRC+'country/eu.js','utf8')+';globalThis.COUNTRY=COUNTRY',c);vm.runInContext(fs.readFileSync(SRC+'benchmarks.js','utf8'),c);
      return [!!c.BENCHMARKS.atb.ddd_per_100,!!c.BENCHMARKS.atb.j01d_c3g,!!c.BENCHMARKS.atb.ddd_per_1000,!!c.BENCHMARKS.autocontrol.hand_hygiene_compliance,!!c.BENCHMARKS.audituri.igm_compliance,!!c.BENCHMARKS.audituri.hand_hygiene_target].join()})(), 'false,false,false,false,false,true');
    ['eu'].forEach(function(ed6){   // 0.40 M7: editia RO a iesit
      var c6={console:console,CFG:{lang:'en',sections:[]},A:{year:2026},window:null,document:{getElementById:function(){return null},querySelector:function(){return null},querySelectorAll:function(){return []}}};c6.window=c6;vm.createContext(c6);
      ['country/'+ed6+'.js','profile.js','xdr.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c6,{filename:f})});
      var R6=function(x){return vm.runInContext(x,c6)};
      R6('globalThis.COUNTRY=COUNTRY;globalThis._rp=function(cls){var r=xdrReportable("ENT",{clasa:cls});return (r.da?"da":"nu")+": "+r.motiv}');
      t('B6 ('+ed6+'): cheia exista in COUNTRY.methods, implicit true; XDR si suspiciunea de PDR raportabile', [R6('COUNTRY.methods.xdrReportSingleCase'),R6('xdrSingleCase()'),R6('_rp("XDR").slice(0,2)'),R6('_rp("PDR").slice(0,2)')].join(), 'true,true,da,da');
      {
        t('B6 (eu): textul leaga regula de profil', R6('_rp("XDR")'), 'da: XDR confirmed — report immediately (1 case, HAI or non-HAI), as required by the country profile');
        R6('CFG.country_profile={"methods.xdrReportSingleCase":false}');
        t('B6 (eu): profilul cu false — XDR si suspiciunea de PDR nu mai sunt de raportat (focar); C. auris ramane; legenda spune focar',
          [R6('_rp("XDR")'),R6('_rp("PDR").slice(0,2)'),R6('xdrReportable("CAURIS",null).da'),R6('_xdrUndeSingle(true)'),R6('CFG.lang="ro";_xdrUndeSingle(false)')].join(' | '),
          'nu: XDR confirmed — the country profile does not require reporting a single case; reported as an outbreak (Outbreaks module) | nu | true | Not on a single case (country profile): reported as an outbreak, from the Outbreaks module. | Nu la un singur caz (profilul de tara): se raporteaza ca focar, din modulul Focare.');
        t('B6 (eu): campul de profil e bool, in grupul „XDR alerts”, si trece validarea', [R6('PROFILE_SCHEMA.filter(function(g){return g.id==="xdr"})[0].fields[0].type'),R6('profileValidate({"methods.xdrReportSingleCase":false},true).ok')].join(), 'bool,true');
      }
    });
  }
  {
    console.log('\n── 0.36: campurile de data — nimic nu se salveaza, nu se redeseneaza si nu se rescrie cat timp anul e incomplet ──');
    // Chrome trimite „change” / „input” la fiecare cifra a anului: „2026” trece prin 0002, 0020, 0202. Pentru fiecare <input type="date">
    // din src/js, handlerele oninput / onchange scrise in sir si functiile pe care le cheama (un nivel) nu ajung la render(), saveCfg(),
    // _autoFixYear, _bioKeepAndRerender sau la o scriere in valoarea CAMPULUI (this.value= in sir; in functie, parametrul care primeste
    // `this`) inainte de garda anului (_dateIncomplete(...) sau parseInt(...)<1000) return). Scrierea in alte campuri (varsta, zilele de
    // internare din fisa IAAM, luna si trimestrul la Autocontrol dupa garda) e libera.
    // onblur e liber (acolo se corecteaza anul scurt). Testul e plasa; dovada e tastarea: dev-tools/eu-tools/date_typing.js, in ambele editii.
    // Exceptiile (campuri vechi, nereparate) stau in DATE_TYPING_OK cu motivul; fiecare trebuie sa se potriveasca exact o data.
    // 0.36 (1b): cele 4 avize din dialogul miscarii si din editBioAvize sunt reparate, deci lista e goala; mecanismul ramane.
    var DATE_TYPING_OK={};
    // 0.38 R: si pt( — un camp care salveaza direct in baza (data studiului PPS, al 12-lea camp, gasit de CPIAAM la 14.20) scria la fiecare cifra
    var DT_BAD=/\brender\(|\bsaveCfg\(|_autoFixYear\(|_bioKeepAndRerender\(|\bpt\(/,DT_GUARD=/_dateIncomplete\(|parseInt\([^)]*\)\s*<\s*1000\)\s*return/;
    var _dtFn={},_dtFiles=fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&!/^manual/.test(f)}).map(function(f){return [f,fs.readFileSync(SRC+f,'utf8')]});
    _dtFiles.forEach(function(fx){var src=fx[1].replace(/\n<\/script>\s*(<\/body>\s*)?$/,'\n');
      _acorn.parse(src,{ecmaVersion:'latest'}).body.forEach(function(n){if(n.type==='FunctionDeclaration')_dtFn[n.id.name]=src.slice(n.start,n.end).replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1')})});
    // problema dintr-un fragment de cod: tokenul interzis aflat inaintea garzii; apoi functiile chemate inaintea garzii (un nivel)
    // self = numele sub care fragmentul vede campul (this in sir, parametrul in functie)
    var _dtBad=function(code,depth,self){
      var g=code.search(DT_GUARD),pre=g<0?code:code.slice(0,g),m=pre.match(DT_BAD);if(m)return m[0];
      if(self&&new RegExp('\\b'+self+'\\.value\\s*=(?!=)').test(pre))return self+'.value=';
      if(depth)return '';
      var re=/(^|[^.\w$])([A-Za-z_$][\w$]*)\(([^()]*)/g,x;
      while((x=re.exec(pre))){var fn=x[2];if(!_dtFn[fn])continue;
        var args=x[3].split(','),pi=args.map(function(a){return a.trim()}).indexOf('this'),body=_dtFn[fn],
          par=(body.slice(body.indexOf('(')+1,body.indexOf(')')).split(',')[pi]||'').trim();
        var b=_dtBad(body.slice(body.indexOf('{')),1,pi>=0?par:'');if(b)return fn+' -> '+b}
      return '';
    };
    var _dtSeen=0,_dtHits=[],_dtUsed={},_dtCalls={};
    _dtFiles.forEach(function(fx){var f=fx[0];fx[1].split('\n').forEach(function(L,i){
      L=L.replace(/_iwDate\(/g,'type="date" ');   // 1.4: campurile de data ale fisei IAAM se scriu prin _iwDate(id, valoare, atribute)
      var k=L.indexOf('type="date"');while(k>=0){var nx=L.slice(k+1).search(/type="date"|<input|<select|<textarea|<button/),seg=nx<0?L.slice(k):L.slice(k,k+1+nx);
        (seg.match(/\bon(?:input|change)="[^"]*"/g)||[]).forEach(function(h){h=h.slice(h.indexOf('"')+1,-1);_dtSeen++;
          var c=h.match(/^[A-Za-z_$][\w$]*(?=\()/);if(c)_dtCalls[c[0]]=1;
          var bad=_dtBad(h,0,'this');if(!bad)return;
          var ok=(DATE_TYPING_OK[f]||[]).filter(function(e){return h===e[0]});
          if(ok.length){_dtUsed[f+'|'+h]=(_dtUsed[f+'|'+h]||0)+1;return}
          _dtHits.push(f+':'+(i+1)+' ['+bad+'] '+h.slice(0,70))});
        k=L.indexOf('type="date"',k+1)}})});
    t('0.36: handlerele oninput / onchange ale campurilor de data asteapta anul intreg (in afara exceptiilor declarate)', _dtHits.join(' | ')||'ok', 'ok');
    t('0.36: fiecare exceptie din DATE_TYPING_OK se potriveste exact o data (una veche reparata iese din lista)',
      Object.keys(DATE_TYPING_OK).map(function(f){return DATE_TYPING_OK[f].filter(function(e){return _dtUsed[f+'|'+e[0]]!==1}).map(function(e){return f+': '+e[0]}).join(' | ')}).filter(Boolean).join(' | ')||'ok', 'ok');
    t('0.36: scanarea vede campurile reparate (Autocontrol, Instruire, Biocide) si filtrele vechi (ATP, UV, Autocontrol)',
      ['autoDateChanged','_instrDateInput','_bioAvizDate','_handleAtpDateInput','_handleUvDateInput','_handleAutoDateInput'].filter(function(n){return !_dtCalls[n]}).join(',')||'toate', 'toate');
    t('0.36: cate handlere oninput / onchange de camp de data verifica scanarea (cel putin 40)', _dtSeen>=40, true);
    // control: handlerele din 0.35 ar fi picat testul
    t('0.36 (control): handlerul vechi din panoul de avize', _dtBad("CFG.biocide_products['+pidx+'].avize['+ai+'].date_issued=this.value;saveCfg();render()",0,'this'), 'saveCfg(');
    t('0.36 (control): filtrul vechi din Instruire', _dtBad('_instrFilters.dateFrom=this.value;render()',0,'this'), 'render(');
    t('0.38 R (control): data studiului PPS din 0.37 (savePPSMeta salva la fiecare cifra); acum savePPSMeta asteapta anul intreg',
      [_dtBad("savePPSMeta()",0,'this'),_dtBad(_dtFn.savePPSMeta.replace("if(vDate!==null&&_dateIncomplete(vDate))return;",""),1,'')].join(' | '), ' | pt(');
    _dtFn.__old035=_cutF(fs.readFileSync(SRC+'autocontrol.js','utf8'),'autoDateChanged').replace(/var inp=document\.getElementById\('f-auto-dt'\);\n/,"var inp=document.getElementById('f-auto-dt');if(inp)_autoFixYear(inp);\n").replace(/if\(!dt\|\|_dateIncomplete\(dt\)\)return;/,'if(!dt)return;');
    t('0.36 (control): autoDateChanged din 0.35 (_autoFixYear la fiecare cifra)', _dtBad('__old035()',0,'this'), '__old035 -> _autoFixYear(');
    _dtFn.__wr='function __wr(inp,f){inp.value=f}';
    t('0.36 (control): o functie care rescrie campul primit ca this, inainte de garda', _dtBad("__wr(this,'x')",0,'this'), '__wr -> inp.value=');
    delete _dtFn.__old035;delete _dtFn.__wr;
    t('0.36: _dateIncomplete — an sub 1000 = inca se tasteaza; gol / an intreg = nu',
      ['0002-07-13','0202-07-13','0999-12-31','1000-01-01','2026-07-13','',null].map(function(v){return vm.runInContext('_dateIncomplete('+JSON.stringify(v)+')',ctx)}).join(), 'true,true,true,false,false,false,false');
    var _c36={};vm.createContext(_c36);vm.runInContext(_cutF(fs.readFileSync(SRC+'autocontrol.js','utf8'),'_autoFixYear')+';globalThis.F=function(v){var i={value:v};_autoFixYear(i);return i.value}',_c36);
    t('0.36: la iesirea din camp anul scurt se corecteaza (_autoFixYear): 26 -> 2026, 0002 -> 2002, 202 -> 1202, 2026 ramane',
      ['0026-07-13','0002-07-13','0202-07-13','2026-07-13'].map(_c36.F).join(), '2026-07-13,2002-07-13,1202-07-13,2026-07-13');
  }
  // ── 0.36 (C14): ICD dupa protocolul ECDC CDI v2.4 — originea (icdClassifyECDC), editia RO neschimbata ──
  {
    console.log('\n── Editia EU: ICD, originea dupa protocolul ECDC CDI v2.4 (C14-1, D4) ──');
    vm.runInContext(fs.readFileSync(SRC+'icd.js','utf8'),ctx,{filename:'icd.js'});
    // cazurile-limita: ziua 2 / 3 (si peste ora de vara), 27 / 28 si 84 / 85 de zile, cele trei raspunsuri + camp lipsa, date incoerente
    var ICD_T=[{"n": "spital ziua 2, fara externare, fara raspuns", "date_onset": "2026-04-10", "onset_place": "spital", "date_admission": "2026-04-09"}, {"n": "spital ziua 2, fara externare, Nu", "date_onset": "2026-04-10", "onset_place": "spital", "date_admission": "2026-04-09", "prev_stay_12w": "nu"}, {"n": "spital ziua 3", "date_onset": "2026-04-10", "onset_place": "spital", "date_admission": "2026-04-08"}, {"n": "spital ziua 3 peste ora de vara (28.03 -> 30.03)", "date_onset": "2026-03-30", "onset_place": "spital", "date_admission": "2026-03-28"}, {"n": "spital fara data internarii", "date_onset": "2026-04-10", "onset_place": "spital"}, {"n": "spital ziua 1, externat acum 27 zile", "date_onset": "2026-04-10", "onset_place": "spital", "date_admission": "2026-04-10", "date_last_discharge": "2026-03-14"}, {"n": "spital ziua 2, externat acum 42 zile", "date_onset": "2026-04-10", "onset_place": "spital", "date_admission": "2026-04-09", "date_last_discharge": "2026-02-27"}, {"n": "domiciliu, 27 zile", "date_onset": "2026-04-10", "onset_place": "domiciliu", "date_last_discharge": "2026-03-14"}, {"n": "domiciliu, 28 zile", "date_onset": "2026-04-10", "onset_place": "domiciliu", "date_last_discharge": "2026-03-13"}, {"n": "domiciliu, 28 zile peste ora de vara (20.03 -> 17.04)", "date_onset": "2026-04-17", "onset_place": "domiciliu", "date_last_discharge": "2026-03-20"}, {"n": "domiciliu, 84 zile", "date_onset": "2026-04-10", "onset_place": "domiciliu", "date_last_discharge": "2026-01-16"}, {"n": "domiciliu, 85 zile", "date_onset": "2026-04-10", "onset_place": "domiciliu", "date_last_discharge": "2026-01-15"}, {"n": "domiciliu, fara externare, Nu", "date_onset": "2026-04-10", "onset_place": "domiciliu", "prev_stay_12w": "nu"}, {"n": "domiciliu, fara externare, Da", "date_onset": "2026-04-10", "onset_place": "domiciliu", "prev_stay_12w": "da"}, {"n": "domiciliu, fara externare, Necunoscut", "date_onset": "2026-04-10", "onset_place": "domiciliu", "prev_stay_12w": "necunoscut"}, {"n": "domiciliu, fara externare, camp lipsa", "date_onset": "2026-04-10", "onset_place": "domiciliu"}, {"n": "domiciliu, externare dupa debut", "date_onset": "2026-04-10", "onset_place": "domiciliu", "date_last_discharge": "2026-04-12"}, {"n": "loc necompletat", "date_onset": "2026-04-10", "onset_place": ""}, {"n": "Nu, dar externat acum 40 zile (contradictie)", "date_onset": "2026-04-10", "onset_place": "domiciliu", "date_last_discharge": "2026-03-01", "prev_stay_12w": "nu"}, {"n": "Da, dar ultima externare acum 100 zile (contradictie)", "date_onset": "2026-04-10", "onset_place": "domiciliu", "date_last_discharge": "2025-12-31", "prev_stay_12w": "da"}, {"n": "Nu si externat acum 100 zile", "date_onset": "2026-04-10", "onset_place": "domiciliu", "date_last_discharge": "2025-12-31", "prev_stay_12w": "nu"}, {"n": "Da si externat acum 40 zile", "date_onset": "2026-04-10", "onset_place": "domiciliu", "date_last_discharge": "2026-03-01", "prev_stay_12w": "da"}];
    var _icdRun=function(fn){return ICD_T.map(function(r){var x=Object.assign({},r);delete x.n;return String(vm.runInContext(fn+'('+JSON.stringify(x)+')',ctx))}).join(',')};
    t('ICD ECDC: originea pe cele 22 de cazuri-limita (ambele editii, functia direct)', _icdRun('icdClassifyECDC'),
      'null,comunitar,nosocomial,nosocomial,null,nosocomial,nedeterminat,nosocomial,nedeterminat,nedeterminat,nedeterminat,comunitar,comunitar,null,null,null,null,null,nedeterminat,comunitar,comunitar,nedeterminat');
    // pe editia RO aceleasi cazuri dau exact rezultatul din 0.35 (masurat pe icd.js din 45cd6ca); pe EU icdClassify = icdClassifyECDC
    t('ICD: editia EU — icdClassify trimite la icdClassifyECDC', _icdRun('icdClassify')===_icdRun('icdClassifyECDC'), true);
    t('ICD ECDC: contradictia data / raspuns (Nu cu externare sub 12 saptamani, Da cu ultima externare mai veche): cazurile 18 si 19; 20 si 21 sunt controlul',
      ICD_T.map(function(r,i){return vm.runInContext('icdStayConflict('+JSON.stringify(r)+')',ctx)?i:null}).filter(function(x){return x!==null}).join(','), '18,19');
    t('ICD ECDC: cheile salvate nu / da / necunoscut afisate prin mapper (EN / RO)', (function(){var o=ctx.CFG.lang,r=[];
      ['en','ro'].forEach(function(L){ctx.CFG.lang=L;r.push(['nu','da','necunoscut',null].map(function(v){return vm.runInContext('icdStayLabel('+JSON.stringify(v)+')',ctx)}).join('/'))});
      ctx.CFG.lang=o;return r.join(' | ')})(), 'No/Yes/Unknown/ | Nu/Da/Necunoscut/');
    t('ICD: eticheta clasei `nedeterminat` — EU „asociere necunoscuta”, RO „nedeterminat” (EN / RO)', (function(){var o=ctx.CFG.lang,r=[];
      ['en','ro'].forEach(function(L){ctx.CFG.lang=L;r.push(vm.runInContext("icdClassName('nedeterminat')",ctx))});ctx.CFG.lang=o;return r.join(' | ')})(),
      ('Unknown association | Asociere necunoscuta'));
    t('ICD ECDC: clauzele protocolului verbatim in comentariu, fara „DE VERIFICAT”', (function(){var src=fs.readFileSync(SRC+'icd.js','utf8'),i=src.indexOf('INCADRAREA DUPA ECDC'),c=src.slice(i,src.indexOf('function icdClassifyECDC',i));
      return ['on day three or later, following admission to a healthcare facility on day one','within four weeks of discharge from a healthcare facility',
        'without discharge from a healthcare facility within the previous 12 weeks','discharged from a healthcare facility within the previous 4–12 weeks',
        'only consider healthcare facility contacts with overnight stay'].every(function(q){return c.indexOf(q)>=0})&&!/DE VERIFICAT/.test(c)})(), true);
  }
  // ── 0.36 (C14-2): recidiva dupa protocolul ECDC (Form C, D5 / D5b / D6) ──
  {
    console.log('\n── Editia EU: ICD, recidiva dupa protocolul ECDC CDI v2.4 (C14-2, D5 / D5b / D6) ──');
    var REC_T=[{"n": "debut anterior acum 14 zile", "date_onset": "2026-04-10", "prev_episode_onset": "2026-03-27"}, {"n": "15 zile (peste ora de vara)", "date_onset": "2026-04-10", "prev_episode_onset": "2026-03-26"}, {"n": "41 zile", "date_onset": "2026-04-10", "prev_episode_onset": "2026-02-28"}, {"n": "55 zile", "date_onset": "2026-04-10", "prev_episode_onset": "2026-02-14"}, {"n": "56 zile", "date_onset": "2026-04-10", "prev_episode_onset": "2026-02-13"}, {"n": "10 zile", "date_onset": "2026-04-10", "prev_episode_onset": "2026-03-31"}, {"n": "debut anterior dupa debut", "date_onset": "2026-04-10", "prev_episode_onset": "2026-04-15"}, {"n": "doar sfarsitul episodului, acum 21 zile", "date_onset": "2026-04-10", "prev_episode_end": "2026-03-20"}, {"n": "sfarsit acum 21 zile + debut anterior acum 70 zile", "date_onset": "2026-04-10", "prev_episode_end": "2026-03-20", "prev_episode_onset": "2026-01-30"}, {"n": "sfarsit acum 10 zile + debut anterior acum 30 zile", "date_onset": "2026-04-10", "prev_episode_end": "2026-03-31", "prev_episode_onset": "2026-03-11"}, {"n": "nimic", "date_onset": "2026-04-10"}];
    var _recRun=function(fn){return REC_T.map(function(r){var x=Object.assign({},r);delete x.n;return String(vm.runInContext(fn+'('+JSON.stringify(x)+')',ctx))}).join(',')};
    t('ICD ECDC: recidiva strict peste 14 si sub 56 de zile de la debutul anterior (14 / 15 / 41 / 55 / 56, peste ora de vara); sfarsitul episodului nu conteaza',
      _recRun('icdIsRecurrenceECDC'), 'false,true,true,true,false,false,false,false,false,true,false');
    t('ICD ECDC: avertismentul D5b (sub 14 zile, sau debutul anterior dupa debut) — doar cazurile 5 si 6',
      REC_T.map(function(r,i){return vm.runInContext('icdRepeatPositive('+JSON.stringify(r)+')',ctx)?i:null}).filter(function(x){return x!==null}).join(','), '5,6');
    {
      t('ICD: editia EU — icdIsRecurrence = icdIsRecurrenceECDC (D6: fara regula pe sfarsitul episodului)', _recRun('icdIsRecurrence')===_recRun('icdIsRecurrenceECDC'), true);
      t('ICD: editia EU — `is_recurrence` salvat (regula veche) nu se citeste', vm.runInContext("icdRecOf({date_onset:'2026-04-10',is_recurrence:true})",ctx), false);
    }
    t('ICD ECDC: clauzele recidivei verbatim in comentariu (Form C, definitii, Form H)', (function(){var src=fs.readFileSync(SRC+'icd.js','utf8'),i=src.indexOf('RECIDIVA DUPA ECDC'),c=src.slice(i,src.indexOf('function _icdPrevOnsetDays',i));
      return ['more than two weeks and less than eight weeks following the onset of','a previous episode','are considered duplicate episodes, and are not reported as separate cases',
        'number of CDI episodes with onset within two and eight weeks of a previous'].every(function(q){return c.replace(/\n\/\/\s+/g,' ').indexOf(q)>=0})})(), true);
    t('ICD: numaratoarea, tabelul si fisa de caz trec prin icdRecOf (nimic nu mai citeste `r.is_recurrence||` direct)',
      (fs.readFileSync(SRC+'icd.js','utf8').match(/r\.is_recurrence\|\|/g)||[]).length, 1);
  }
  // ── 0.36 (C14-3): sinteza dupa Form H ECDC — numaratorul (D10), randurile (D9), totalul de control ──
  {
    console.log('\n── Editia EU: ICD, sinteza dupa Form H ECDC (C14-3, D9 / D10) ──');
    var O='2026-04-10',L=[
      {kind:'case',source:'sectie',date_onset:O,onset_place:'spital',date_admission:'2026-04-01'},                       // HA
      {kind:'case',source:'sectie',date_onset:O,onset_place:'domiciliu',prev_stay_12w:'nu'},                              // CA
      {kind:'case',source:'sectie',date_onset:O,onset_place:'domiciliu',date_last_discharge:'2026-03-01'},                // UA
      {kind:'case',source:'sectie',date_onset:O,onset_place:'domiciliu'},                                                 // neincadrat
      {kind:'case',source:'sectie',date_onset:O,onset_place:'spital',date_admission:'2026-04-01',prev_episode_onset:'2026-02-28'},   // recidiva (HA)
      {kind:'case',source:'sectie',date_onset:O,onset_place:'',classification_manual:'nosocomial'},                       // HA pus manual
      {kind:'case',source:'upu',date_onset:O,onset_place:'domiciliu',prev_stay_12w:'nu'},
      {kind:'case',source:'spitalizare_zi',date_onset:O,onset_place:'spital',date_admission:'2026-04-01'},
      {kind:'case',source:'laborator_extern',date_onset:O,onset_place:''},
      {kind:'lab',year:2026,tested:10,positive:2}];
    var fh=vm.runInContext('icdFormH('+JSON.stringify(L)+')',ctx);
    {
      t('Form H: numaratorul = doar sursa „Sectie cu paturi” (D10); UPU, spitalizarea de zi si laboratorul extern in afara, pe sursa',
        [fh.total,fh.outside,JSON.stringify(fh.outsideBySrc)].join(' | '), '6 | 3 | {"upu":1,"spitalizare_zi":1,"laborator_extern":1}');
      t('Form H: HA fara recidive (incadrarea manuala castiga), CA + origine necunoscuta (CA / UA / neincadrat), recidivele (D9)',
        [fh.ha,fh.caUnk,fh.ca,fh.ua,fh.unk,fh.rec].join(','), '2,3,1,1,1,1');
      t('Form H: totalul de control = HA + CA/necunoscut + recidive = cazurile spitalizate', [fh.sum,fh.total].join('='), '6=6');
      // pe demo: anii 2025 si 2026 din demo-ul englezesc (cu campurile editiei EU, icd_en.js) si din cel romanesc; in cel romanesc
      // recidiva 2026_05 nu are debutul episodului anterior, deci in editia EU iese HA (D6), iar totalul ramane 6
      [['demo_data_en.json','2025: 4 = 4+0+0 | in afara 2 · 2026: 6 = 5+0+1 | in afara 3'],['demo_data.json','2025: 4 = 4+0+0 | in afara 2 · 2026: 6 = 6+0+0 | in afara 3']].forEach(function(dx){
        var D=JSON.parse(fs.readFileSync(path.join(__dirname,dx[0]),'utf8')).icd_cases;
        t('Form H pe '+dx[0]+': TOTAL = suma celor trei randuri, pe fiecare an (2026 da 6 in loc de 9: cazurile UPU si laboratorul extern ies)',
          [2025,2026].map(function(y){var f=vm.runInContext('icdFormH('+JSON.stringify(D.filter(function(r){return r.year===y}))+')',ctx);
            return y+': '+f.total+(f.total===f.sum?' = ':' != ')+f.ha+'+'+f.caUnk+'+'+f.rec+' | in afara '+f.outside}).join(' · '), dx[1]);
      });
      t('Form H: clauzele verbatim in comentariu (numaratorul, excluderile, randurile, totalul de control)', (function(){var src=fs.readFileSync(SRC+'icd.js','utf8'),i=src.indexOf('NUMARATORUL FORM H'),c=src.slice(i,src.indexOf('function icdFormH',i)).replace(/\n\/\/\s+/g,' ');
        return ['Numerator data are collected for all hospitalised patients','day cases, e.g. one day surgery; patients in the emergency room; dialysis patients (outpatients)',
          'Exclude recurrent cases. Do include cases that have an unknown recurrence status','this new variable is an internal consistency check'].every(function(q){return c.indexOf(q)>=0})})(), true);
      t('Fraza A2 (ecranul gol): „pacientii spitalizati”, nu „toate cazurile diagnosticate in spital”, cu clauza in comentariu', (function(){var src=fs.readFileSync(SRC+'icd.js','utf8');
        return /counts the CDI cases of <strong>hospitalised<\/strong> patients/.test(src)&&/numara cazurile de ICD ale pacientilor <strong>spitalizati<\/strong>/.test(src)&&!/counts <strong>all<\/strong> CDI cases diagnosed in the hospital/.test(src)&&/verificata pe protocolul ECDC v2\.4 la 0\.36/.test(src)})(), true);
    }
  }
  {
    console.log('\n── 0.37 (1): testele rapide de proteine (CPIAAM 14.19) — verdictul unic, tipurile de proba, cardurile, cititorii store-ului ──');
    // Corpul RO (dev-tools/ro_suite/test_atp.js, 14.19) verifica logica; aici ce e doar al editiei EU: D3, D4 si regula
    // „orice cititor al store-ului atp trece prin atpTestType + atpVerdict”.
    vm.runInContext(fs.readFileSync(SRC+'atp.js','utf8'),ctx,{filename:'atp.js'});
    var _a37_cfgSrc=fs.readFileSync(SRC+'config.js','utf8'),_a37_seed=_a37_cfgSrc.match(/probe_types:_seedEn\(\)\?(\[[\s\S]*?\]):(\[[\s\S]*?\]),\n/);
    var _a37_enList=eval(_a37_seed[1]),_a37_roList=eval(_a37_seed[2]);
    var _a37_pt=function(list){ctx.CFG.probe_types=list.map(function(n,i){return {id:'q'+i,name:n}});return vm.runInContext('atpProtProbeTypes()',ctx).map(function(p){return p.name})};
    var _a37_savedPT=ctx.CFG.probe_types;
    t('D3: lista implicita RO (config.js) la proteine = rezultatul CPIAAM 14.19 (fara apa, aeromicroflora, testul biologic; alfabetic)', _a37_pt(_a37_roList).join(' | '),
      ['Barbotoare','Biberoane/tetine','Exsudate nazo-faringiene personal','Filtre','Lenjerie','Maini personal','Sterile — instrumentar','Sterile — material moale','Suprafete — altele','Vesela'].join(' | '));
    t('D3: lista implicita EN (config.js): aceleasi patru tipuri scoase (airborne, sterile water, dialysis water, biological indicator), restul alfabetic', _a37_pt(_a37_enList).join(' | '),
      ['Baby bottles/teats','Filters','Humidifiers (bubblers)','Linen','Staff hands','Staff nasopharyngeal swabs','Sterile — instruments','Sterile — soft materials','Surfaces — other','Tableware'].join(' | '));
    t('D3: aceeasi expresie pe grafiile englezesti scurte; un tip adaugat de spital cu alt nume intra (comportament mostenit)', _a37_pt(['Air','Water bath','Tap water','Biological test','Airborne','Floor','Hand swab','Waterproof apron']).join(' | '),
      'Floor | Hand swab | Waterproof apron');
    ctx.CFG.probe_types=_a37_savedPT;
    // D4: cardurile prin kcState / pctOrDash; culorile din paleta
    // 0.41 (P2): cardul de conformitate e al scheletului (renderAtpSkel, fila Proteine); _atpKpi era al filei comune 14.19, iesita.
    // Contextul: cel al modulelor (ca c39), cu ga() pe testele date; se citeste al doilea card (Conformitate), aceleasi reguli.
    var _a37_doc={getElementById:function(){return null},querySelector:function(){return null},querySelectorAll:function(){return []},addEventListener:function(){}};
    var _a37_kpi=async function(list){var c={console,CFG:{lang:'ro',sections:[{id:'s1',name:'ATI',type:'sectie'}],probe_types:[{id:'q1',name:'Suprafete'}],atp_surface_types:[],uv_surface_types:[]},A:{year:2026},
        ga:function(st){return Promise.resolve(st==='atp'?list.map(function(r,i){return Object.assign({id:'t'+i,year:2026,date:'2026-03-0'+(i+1),section:'s1'},r)}):[])},render:function(){return Promise.resolve()},setTimeout:function(){},T:function(k){return k}};
      vm.createContext(c);c.window=c;c.document=_a37_doc;
      ['country/'+ED+'.js','../lib/lucide-1.48.0-icons.js','icons.js','helpers.js','charts.js','play_charts.js','atp.js','uvcheck.js','autocontrol.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      // Probe 2026-12-13 (P3): cardurile au devenit povestea; se citeste povestea (titlul, frazele) si prima cifra (procentul), aceleasi reguli
      var h=await vm.runInContext("_autoQ='all';_autoChartGrp='all';_acView='sit';renderAtpSkel(false,'protein')",c);var st=h.split(/<div class="ac-st"[^>]*>/)[1].split('<div class="ac-st-big">');
      return {txt:st[0],fig:st[1].split(/<\/(?:div|button)>/)[0]}};   // 1.4: prima cifra poate fi buton (cifra.js)
    var _a37_P=function(c){return {test_type:'protein',probe_type:'q1',protein_result:c}};
    var _a37_st=function(x){var m=x.fig.match(/ac-st-f-(ok|wn|al)/);return m?{wn:'av'}[m[1]]||m[1]:'n'};
    t('D4: povestea proteinelor fara teste -> procentul „—”, neutru, titlul „niciun test inregistrat”', (function(x){return _a37_st(x)==='n'&&x.fig.indexOf('class="nd"')>=0&&/niciun test inregistrat/.test(x.txt)})(await _a37_kpi([])), true);
    t('D4: proteine 0 % cu teste -> nu e rosu (un zero nu e niciodata alarma)', _a37_st(await _a37_kpi([_a37_P('fail'),_a37_P('caution')])), 'n');
    t('D4: proteine 50 % -> alarma; 75 % -> avertisment; 100 % -> ok (pragurile ATP)', [await _a37_kpi([_a37_P('clean'),_a37_P('fail')]),await _a37_kpi([_a37_P('clean'),_a37_P('clean'),_a37_P('clean'),_a37_P('fail')]),await _a37_kpi([_a37_P('clean')])].map(_a37_st).join(','), 'al,av,ok');
    t('D4: „din care N cu atentie” in fraza povestii, doar cand exista', [/din care 1 cu atentie/.test((await _a37_kpi([_a37_P('clean'),_a37_P('caution')])).txt),/din care/.test((await _a37_kpi([_a37_P('clean'),_a37_P('fail')])).txt)].join(','), 'true,false');
    t('D4: rezultatul proteinei pe rolurile paletei (curat ok, atentie warn, proteine prezente alarm), fara hex in atp.js',
      JSON.stringify(vm.runInContext('ATP_PROT_ROLE',ctx))+' '+!/(^|[^&])#[0-9a-fA-F]{3,6}\b/.test(fs.readFileSync(SRC+'atp.js','utf8')), '{"clean":"--c-ok","caution":"--c-warn","fail":"--c-alarm"} true');
    // CPIAAM 14.15: o proba ATP pe o suprafata stearsa din lista iese neconforma la pragul implicit (150), si pe dashboard
    t('o proba ATP pe o suprafata stearsa iese dupa pragul implicit (150), ca in rapoarte (CPIAAM 14.15)', [vm.runInContext('atpVerdict({surface_type:"s_sters",rlu_value:200})',ctx),vm.runInContext('atpVerdict({surface_type:"s_sters",rlu_value:120})',ctx)].join(','), 'neconform,conform');
    // Cititorii: orice ga('atp') din afara atp.js separa tipurile (atpTestType / atpStats), iar verdictul vine doar din atpVerdict
    var _a37_rd=[];fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='atp.js'}).forEach(function(f){var s=fs.readFileSync(SRC+f,'utf8');
      s.split('\n').forEach(function(l,i){if(l.indexOf("ga('atp')")<0)return;var ctxL=s.split('\n').slice(i,i+3).join('\n');
        if(!/atpTestType|atpStats|data\.atp=|_acSrc=\{|acFamCount\('atp',at\),aP=acFamCount\('prot',at\)/.test(ctxL))_a37_rd.push(f+':'+(i+1))})});   // 0.39 R: _acSrc (multian) -> _maAcStat -> acFamCount -> atpStats; planul anual (plan_date.js): la fel, prin acFamCount
    t('cititorii store-ului atp separa ATP de proteine (atpTestType / atpStats; data.atp merge in analyzeAutocontrolRich, care filtreaza)', _a37_rd.join(' ; '), '');
    var _a37_rv=[];fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='atp.js'}).forEach(function(f){var s=fs.readFileSync(SRC+f,'utf8');
      if(/atpResult\(|\.rlu_value\b|\.rlu_repeat\b/.test(s))_a37_rv.push(f)});
    t('verdictul vine doar din atpVerdict: niciun atpResult / rlu_value citit in afara atp.js', _a37_rv.join(','), '');
    t('analyzeAutocontrolRich: kpi-urile ATP numara doar ATP (un test de proteine nu intra la „ATP compliance”)', (function(){
      var R=vm.runInContext('analyzeAutocontrolRich({au:[],atp:[{rlu_value:10,surface_type:"x"},{test_type:"protein",protein_result:"fail"}],uv:[]})',ctx);return R.kpis.atpTotal+'/'+R.kpis.atpConf})(), '1/1');
    t('stergerea unui tip de proba numara si testele de proteine (CFG_DEL_REFS: atp.probe_type, CPIAAM 14.18)', /probe_types:\[\['autocontrol','probe_type'\],\['atp','probe_type'\]\]/.test(fs.readFileSync(SRC+'config_page.js','utf8')), true);
  }
  {
    console.log('\n── 0.37 (2): proteinele in rapoarte, in analiza si in panoul „Perioada aceasta” (CPIAAM 14.15–14.18, bilingv) ──');
    var _a37r=fs.readFileSync(SRC+'rapoarte.js','utf8');
    var _a37cut=function(src,name){var i=src.indexOf('function '+name+'(');var j=src.indexOf('\n}\n',i);var k=src.indexOf('}\n',i);return src.slice(i,(src.slice(i,k+2).split('\n').length===1?k+2:j+3))};
    var _a37c={fp:ctx.fp||function(n,d){return d>0?(Math.round(n/d*1000)/10).toFixed(1).replace('.',',')+'%':'—'}};vm.createContext(_a37c);
    ['_wProtNote','_protTeste','_protConcl'].forEach(function(n){vm.runInContext(_a37cut(_a37r,n),_a37c)});
    // 1.0 G5 (punctul 3): _protTeste scrie numeralul prin roNum (helpers.js); felia le ia si pe ele
    var _a37h=fs.readFileSync(SRC+'helpers.js','utf8');['_roDe','roNum'].forEach(function(n){vm.runInContext(_a37cut(_a37h,n),_a37c)});
    // 0.41 (P2): forma lui atpStats si pe `list` (citirile kitului se numara mereu de la P2; contextul acesta n-are helpers.js, deci pana la P2 sarea blocul)
    var _a37s=function(n,conf,caution,rn,rc){return {list:[],n:n,conf:conf,nc:n-conf,caution:caution,rep:{n:rn||0,conf:rc||0}}};
    t('nota de sub tabel: fara atentie si fara retest -> nimic (null)', vm.runInContext('_wProtNote('+JSON.stringify(_a37s(3,3,0))+',true,false)',_a37c), null);
    t('nota de sub tabel (RO, textul 14.15): „din care atentie” si retestul', vm.runInContext('_wProtNote('+JSON.stringify(_a37s(4,2,1,2,1))+',true,false)',_a37c),
      'Teste rapide de proteine: din care atentie 1 (numarate la neconforme; suprafata se recurata si se retesteaza); retestate dupa recuratare: 2, conforme la retest 1 ('+_a37c.fp(1,2)+').');
    t('nota de sub tabel (EN)', vm.runInContext('_wProtNote('+JSON.stringify(_a37s(4,2,1))+',false,true)',_a37c),
      'Protein residue tests: of which trace (borderline) 1 (counted as non-compliant; the surface is re-cleaned and retested).');
    t('fraza din concluzii (RO = 14.15; EN), cu „din care atentie” doar cand exista', [vm.runInContext('_protConcl('+JSON.stringify(_a37s(1,1,0))+',false)',_a37c),vm.runInContext('_protConcl('+JSON.stringify(_a37s(4,2,1))+',true)',_a37c)].join(' | '),
      'Teste rapide de proteine: 1 test, conformitate '+_a37c.fp(1,1)+'. | Protein residue tests: 4 tests, compliance '+_a37c.fp(2,4)+' (of which trace (borderline) 1).');
    // 0.43 (T3): PV-ul anual e pe corpul comun (_rpBody, pe an), deci randul de proteine e al tabelului pe metode, ca la trimestrial; propozitia lui
    // proprie („_protConcl(_pvProt…)”, „… nu au fost efectuate in …”) a iesit
    t('cele 4 rapoarte au randul „Teste rapide de proteine” / „Protein residue tests” (0.37 D) (Anual, Analiza, corpul comun: Trimestrial si PV-ul anual)', [
      (_a37r.match(/_wProtRow\(isEN\?'Protein residue tests':'Teste rapide de proteine'/g)||[]).length,/const actConcl=await _rpBody\(R,body,true\);/.test(_a37r.slice(_a37r.indexOf('async function genPVCPIAAM('))),
      /ATP, teste rapide de proteine si UV Check — fara inregistrari in acest trimestru\./.test(_a37r),/ATP, teste rapide de proteine si UV Check — fara inregistrari in acest an\./.test(_a37r)].join(','), '3,true,true,true');
    // 0.39 R (CPIAAM 14.26): tabelele de sumar nu mai au randul TOTAL, in nicio editie (metodele nu se aduna)
    t('fara randul TOTAL intre metode in tabelele de sumar (Anual, Analiza), in ambele editii (0.39 R, CPIAAM 14.26)', [/au\.length\+_rpAtp\.length\+_rpProt\.n\+_rpUv\.length/.test(_a37r),/au\.length\+atp\.length\+prot\.n\+uv\.length/.test(_a37r)].join(','), 'false,false');
    var _a37R=vm.runInContext('analyzeAutocontrolRich({au:[],atp:[{rlu_value:10,surface_type:"x"},{test_type:"protein",protein_result:"caution"},{test_type:"protein",protein_result:"clean"}],uv:[]})',ctx).kpis;
    t('analyzeAutocontrolRich: kpi-urile proteinelor (2 teste, 1 conform, 1 atentie, 50 %), separat de ATP', [_a37R.atpTotal,_a37R.protTotal,_a37R.protConf,_a37R.protCaution,_a37R.protPct].join(','), '1,2,1,1,50');
    t('analyzeAutocontrolRich: fara teste de proteine, procentul e null (nu 0)', vm.runInContext('analyzeAutocontrolRich({au:[],atp:[],uv:[]})',ctx).kpis.protPct, null);
    var _a37d=fs.readFileSync(SRC+'dashboard.js','utf8')+fs.readFileSync(SRC+'dash_situatia.js','utf8');
    // dashboard 14.12.2026 (PLAN_DASH): randurile ATP / proteine / UV au iesit din panou (le arata „Autocontrol pe metode”, in „Situatia”)
    t('dashboard: fara randuri ATP / proteine / UV in panou (cheia atpKpi a iesit); testele de proteine pe randul lor in tabelul „Situatiei” (1.3, AC_FAMS)', [/dw:'atpKpi'/.test(_a37d),/AC_FAMS\.forEach\(k=>/.test(_a37d)].join('|'), 'false|true');
  }
  {
    console.log('\n── 0.37 (3): realinierea cu CPIAAM 14.17–14.19 — cautarea dupa nr. de inregistrare, click din matrice, tipurile de proba alfabetic ──');
    var _a37ac=fs.readFileSync(SRC+'autocontrol.js','utf8'),_a37at=fs.readFileSync(SRC+'atp.js','utf8'),_a37cp=fs.readFileSync(SRC+'config_page.js','utf8');
    var _a37rn=new Function('return '+_a37ac.match(/function _regNorm\(s\)\{[^\n]*\}/)[0])();
    t('_regNorm: fara spatii si fara majuscule („1234 / 2026” = „1234/2026”)', [_a37rn(' 12 34 / 2026 '),_a37rn('AB-7/2026'),_a37rn(null)].join('|'), '1234/2026|ab-7/2026|');
    t('cautarea dupa nr. de inregistrare: in fila Probe si in ATP / Proteine, cu _renderKeepFocus (fara render() global)',
      [/id="ac-f-reg" type="search"[^\n]*oninput="_autoProbeFilters\.reg=this\.value;_autoPage=0;_renderKeepFocus\(\)"/.test(_a37ac),/id="atp-f-reg" type="search"[^\n]*oninput="_atpFilters\.reg=this\.value;_renderKeepFocus\(\)"/.test(_a37at)].join(','), 'true,true');
    // 0.41 (P1): testul „fereastra matricei” (_autoGoToSample) a iesit cu fereastra; click pe celula filtreaza tabelul (0.38 D8, ac_click)
    t('Configurare: tipurile de proba alfabetic, fiecare cu indexul real; lista salvata nu se sorteaza',
      [/CFG\.probe_types\.map\(\(p,i\)=>\(\{p:p,i:i,nm:[^\n]*\.sort\(\(a,b\)=>a\.nm\.localeCompare\(b\.nm\)\)\.map\(\(\{p,i,nm\}\)=>/.test(_a37cp),/CFG\.probe_types\.sort\(|CFG\.probe_types=CFG\.probe_types\.slice\(\)\.sort/.test(_a37cp)].join(','), 'true,false');
  }
  {
    console.log('\n── 0.37 (4): manualul din CPIAAM 14.19 — ordinea de incarcare din index.html ──');
    // manual.js 14.19 cheama aiDataNote / aiKeyWhere cand se incarca (CPIAAM incarca ai.js inaintea manualului); suita are ordinea
    // ei, deci ordinea din src/index.html se verifica aici: orice functie chemata la incarcarea manualului vine dintr-un script de dinainte.
    var _a37ix=fs.readFileSync(path.join(SRC,'..','index.html'),'utf8'),_a37ord=[..._a37ix.matchAll(/<script src="js\/([^"]+)"><\/script>/g)].map(function(m){return m[1]});
    var _a37man=fs.readFileSync(SRC+'manual.js','utf8');
    var _a37need=['aiDataNote','aiKeyWhere'].filter(function(n){return _a37man.indexOf(n+'(')>=0});
    var _a37bad=_a37need.filter(function(n){var def=_a37ord.find(function(f){return new RegExp('^function '+n+'\\(','m').test(fs.readFileSync(SRC+f,'utf8'))});return !def||_a37ord.indexOf(def)>_a37ord.indexOf('manual.js')});
    t('functiile chemate de manual.js la incarcare ('+_a37need.join(', ')+') sunt definite intr-un script incarcat inaintea lui', _a37bad.join(','), '');
    t('manual.js e copia CPIAAM 14.27 (md5 e460568…; 0.39 R; 14.27: paginarea listelor ATP / Proteine si UV, sumarul multianual pe metode)', require('crypto').createHash('md5').update(fs.readFileSync(SRC+'manual.js','utf8').replace(/^\/\/ SPDX-License-Identifier: EUPL-1\.2\n\/\/ SPDX-FileCopyrightText: [^\n]*\n/,'')).digest('hex'), 'e460568421cb7fda7dbb68ba597b8170');   // 0.44 (P2): fara antetul SPDX
  }
  {
    console.log('\n── 0.37 (A): paginarea tabelului de probe sus si jos ──');
    var _a37A=fs.readFileSync(SRC+'autocontrol.js','utf8'),_a37At=_a37A.slice(_a37A.indexOf('function _acFilterFieldsHTML('),_a37A.indexOf('function _acPagHTML('));   // 0.41 (P1): renderAutoTab3 a iesit
    t('tabelul de probe: acelasi bloc de paginare (_acPagHTML) deasupra si dedesubtul tabelului, butoanele pe setAutoPage',
      // 0.39 R (CPIAAM 14.27): functia de pagina e parametru (fn), implicit setAutoPage; cele patru butoane o cheama
      [(_a37At.match(/h\+=_acPagHTML\(filtered\.length,totalPages,isEN\);/g)||[]).length, _a37At.indexOf('_acPagHTML(')<_a37At.indexOf('<table class="dt">'), (_a37A.match(/onclick="'\+fn\+'\(/g)||[]).length+(/fn=setter\|\|'setAutoPage'/.test(_a37A)?0:-9)].join(','), '2,true,4');
  }
  {
    console.log('\n── 0.37 (D): testele de proteine in engleza — „Protein residue tests (colorimetric)”; ajutorul si citirea kitului in editia EU ──');
    t('starile: in engleza No detectable protein / Trace (borderline) / Protein detected; in romana neschimbate (14.19)',
      JSON.stringify([['clean','caution','fail'].map(function(c){return ctx.atpProteinLabel(c,true)}),['clean','caution','fail'].map(function(c){return ctx.atpProteinLabel(c,false)})]),
      JSON.stringify([['No detectable protein','Trace (borderline)','Protein detected'],['curat','atentie','proteine prezente']]));
    var _a37Dbad=[];['atp.js','rapoarte.js','dashboard.js','autocontrol.js','analysis.js','ajutor.js','helpers.js'].forEach(function(f){var x=fs.readFileSync(SRC+f,'utf8');if(f==='ajutor.js')x=x.slice(0,x.indexOf('const CHANGELOG'));
      (x.match(/[Rr]apid protein|protein present|of which caution|'Proteins'|ATP \/ Proteins'/g)||[]).forEach(function(m){_a37Dbad.push(f+': '+m)})});
    t('in sursa (fara manual.js, manual_eu.js — textele de gasit ale suprapunerilor — si CHANGELOG) nu mai e „rapid protein”, „protein present”, „of which caution”, „Proteins” ca nume', _a37Dbad.join(' | '), '');
    var _a37Dm=_manSec('en','autocontrol');
    t('manualul in engleza (dupa suprapuneri): „Protein residue tests”, starile noi, nimic „rapid protein” / „caution”', [/Protein residue tests/.test(_a37Dm),/Trace \(borderline\)/.test(_a37Dm),/[Rr]apid protein|[Cc]aution|protein present/.test(_a37Dm)].join(','), 'true,true,false');
    // 0.42 (K1, D10): maparea Medi-Check (scrisa fara IFU) a iesit din Ajutor si din manual; scara o da atpProtScaleText (scara spitalului sau fraza generala)
    t('editia '+ED+': explicatia (Clean Card PRO, Hygicult, „Citirea kitului”) in manual si in Ajutor, in ambele limbi; fara maparea Medi-Check (0.42 K1, D10)',
      [/Clean Card PRO[\s\S]*Hygicult[\s\S]*Kit reading/.test(_a37Dm),/Clean Card PRO[\s\S]*Hygicult[\s\S]*Citirea kitului/.test(_manSec('ro','autocontrol')),
       /Clean Card PRO[\s\S]*Hygicult[\s\S]*instructions for use[\s\S]*Kit reading/.test(ctx._faqProt(true)),/Clean Card PRO[\s\S]*Hygicult[\s\S]*instructiunile lui de utilizare[\s\S]*Citirea kitului/.test(ctx._faqProt(false)),
       /Medi-Check ✓|Medi-Check: ✓/.test(_a37Dm+_manSec('ro','autocontrol')+ctx._faqProt(true)+ctx._faqProt(false))].join(','), 'true,true,true,true,false');
    // 0.41 (P2): testul „textul 14.19 in fosta editie RO” a iesit (tautologie din 0.40 M7; raspunsul 14.19 din _faqProt a iesit)
    var _a37Da=fs.readFileSync(SRC+'atp.js','utf8');
    // 0.41 (P2): fara atpEuEd() — campul e mereu in dialog, coloana „Kit” a scheletului il arata, nota Word il numara mereu
    t('„Citirea kitului”: campul in dialog, salvat doar cand campul e in pagina, pastrat la editare, afisat in tabel si numarat in nota Word',
      [/\('<div class="fr"><div class="fg"><label>'\+\(isEN\?'Kit lot'[^\n]*\n[^\n]*id="f-atp-kitr"/.test(_a37Da),/if\(document\.getElementById\('f-atp-kitr'\)\)rec\.kit_reading=/.test(_a37Da),/old&&old\.kit_reading&&!\('kit_reading' in rec\)/.test(_a37Da),
       /\+\(r\.kit_reading\?'<div (?:style="color:var\(--txtL\)"|class="acs-mut")>'\+\(isEN\?'reading ':'citire '\)/.test(_a37Da),/\n  var kr=\{\};prot\.list\.forEach/.test(fs.readFileSync(SRC+'rapoarte.js','utf8'))].join(','), 'true,true,true,true,true');
  }
  {
    console.log('\n── 0.37 (E): treapta „atentie” la proteine = setarea spitalului (editia EU; implicit neconform, ca 14.19) ──');
    var _a37Eeu=ctx.COUNTRY.app.defaultLang==='en',_a37Ec=ctx.CFG.prot_attention_nc;
    var _a37Er={test_type:'protein',protein_result:'caution',protein_repeat:'clean'},_a37El=[_a37Er,{test_type:'protein',protein_result:'clean'},{test_type:'protein',protein_result:'fail'}];
    var _a37Ev=function(x){if(x===undefined)delete ctx.CFG.prot_attention_nc;else ctx.CFG.prot_attention_nc=x;var st=ctx.atpStats(_a37El,'protein');return ctx.atpVerdict(_a37Er)+'/'+st.conf+'C/'+st.nc+'NC/'+st.caution+'atentie'};
    t('editia '+ED+': „atentie” — setarea lipsa / true / false (verdictul calculat la afisare; fosta editie RO: mereu neconform); scara fixa, „curat” si „proteine prezente” neschimbate',
      [_a37Ev(undefined),_a37Ev(true),_a37Ev(false)].join(' | '), _a37Eeu?'neconform/1C/2NC/1atentie | neconform/1C/2NC/1atentie | conform/2C/1NC/1atentie':'neconform/1C/2NC/1atentie | neconform/1C/2NC/1atentie | neconform/1C/2NC/1atentie');
    ctx.CFG.prot_attention_nc=false;
    var _a37Ef=[ctx.atpProtScaleText(true),ctx._faqProt(true),_manSec('ro','autocontrol')].join(' ');
    t('editia '+ED+': cu „conforma cu avertisment”, scara, Ajutorul si manualul (RO) spun asta; fraza setarii in Ajutor si manual doar in editia EU',
      [/trace \(borderline\) = compliant with a warning/.test(_a37Ef),/hospital setting: Settings → Quality control and laboratory → ATP\/UV Surfaces/.test(_a37Ef),/se numara la conforme, cu avertisment/.test(_a37Ef)].join(','), [_a37Eeu,_a37Eeu,_a37Eeu].join(','));
    if(_a37Ec===undefined)delete ctx.CFG.prot_attention_nc;else ctx.CFG.prot_attention_nc=_a37Ec;
    var _a37Ecp=fs.readFileSync(SRC+'config_page.js','utf8'),_a37Ecf=fs.readFileSync(SRC+'config.js','utf8'),_a37Erp=fs.readFileSync(SRC+'rapoarte.js','utf8');
    t('cardul: bifa in Suprafete ATP/UV (0.41 P2: fara atpEuEd), salvata la alegere; cheia in CFG_SYNC_KEYS; nota Word dupa setare',
      [/\('<div (?:style="border-top|class="cfg-bt1_solid_varbrd)[\s\S]{0,400}id="cfg-prot-nc"[^\n]*onchange="saveProtAttention\(this\.checked\)"/.test(_a37Ecp),/async function saveProtAttention\(v\)\{\s*CFG\.prot_attention_nc=!!v;\s*await saveCfg\(\);toastSaved\(\);/.test(_a37Ecp),
       /const CFG_SYNC_KEYS=\[[^\]]*'prot_attention_nc'[,\]]/.test(_a37Ecf),/counted as compliant with a warning/.test(_a37Erp)].join(','), 'true,true,true,true');   // 0.42 (K1): dupa ea vine 'prot_kit_scale'
    t('verdictul „atentie” se decide intr-un singur loc (atpVerdict); niciun cititor nu numara „caution” ca neconform pe cont propriu',
      ['atp.js','rapoarte.js','analysis.js','dashboard.js'].map(function(f){return (fs.readFileSync(SRC+f,'utf8').match(/protein_result\s*===?\s*'caution'[^\n]{0,40}neconform|caution'\)\?'neconform'/g)||[]).length}).join(','), '0,0,0,0');
  }
  {
    console.log('\n── 0.37 (B): graficul pe tip de proba din Prezentare (primul, deschis, pe grupe de structuri; ambele editii de la 0.38 R) ──');
    var _a37Bs=fs.readFileSync(SRC+'autocontrol.js','utf8');
    // 0.41 (P1): fila Prezentare 14.24 (renderAutoTab1, graficul primul) a iesit; in schelet graficul vine dupa carduri si filtre, inaintea matricei si a tabelului (D4)
    var _a37Bk=_a37Bs.slice(_a37Bs.indexOf('function renderAutoSkel('),_a37Bs.indexOf('\n}\n',_a37Bs.indexOf('function renderAutoSkel(')));
    // Probe 2026-12-13 (P2): tabelul e in vederea Lista (_acSkelList), deci nu mai e in renderAutoSkel; graficul ramane inaintea matricei (asteptare schimbata, declarat)
    // 1.2+ (graficele, 23.12.2026): graficul e barList (_acTypeChart), mereu deschis, cu cifrele reale pe rand; un rand deschide lista tipului
    t('graficul pe tip de proba in modulul probelor: inaintea matricei, in Situatia (tabelul e in Lista), fara varianta 14.19; randul de sub titlu spune ce numara',
      [/h\+=_acTypeChart\(acTypeRows\(probeTypes,sections,matrix\)/.test(_a37Bk)&&_a37Bk.indexOf('_acTypeChart(')<_a37Bk.indexOf('_acMatrixBlock(')&&_a37Bk.indexOf('_acTableHTML(')<0&&/function _acSkelList\([\s\S]*?_acTableHTML\(rows/.test(_a37Bs),/_euFirst|Grafic per tip proba|Chart per sample type/.test(_a37Bs),
       !/_autoChartOpen/.test(_a37Bs),/'Microbiological samples by type, in the chosen period'/.test(_a37Bs)].join(','), 'true,false,true,true');
    t('grupele: Toate / Spital / Ambulatoriu / Spitalizare de zi, aceeasi impartire ca secOptsGrouped (secGroupOf)',
      [ctx.secGroupOf({type:'cabinet'}),ctx.secGroupOf({type:'spitalizare_zi'}),ctx.secGroupOf({type:'sectie'}),ctx.secGroupOf({type:'bloc_operator'}),ctx.secGroupOf(null)].join(','), 'ambul,spzi,spital,spital,spital');
    t('graficul: neconforme / conforme pe rolurile barelor (CH_BAR), fara panza Chart', [/segs:\[\{n:r\.nc,c:'alarm'/.test(_a37Bs),/new Chart\(/.test(_a37Bs)].join(','), 'true,false');
  }
  {
    console.log('\n── 0.38 (P5): numele suprafetei UV / ATP dupa regula CPIAAM 14.21 (_cfgItemName), UV pe schelet, A3, A12 ──');
    // Cele trei cazuri: un id gasit da numele; o valoare care nu arata ca un id (prefix_cod) e un nume vechi si ramane (cautat si dupa nume,
    // fara majuscule); un id disparut din configurare da eticheta orfana — niciodata id-ul brut. Aceeasi regula la ATP si la UV.
    var c38={console,CFG:{lang:'ro',sections:[],uv_surface_types:[{id:'uv_001',name:'Masa'},{id:'uv_002',name:'Noptiera'}],
      atp_surface_types:[{id:'s_apa',name:'Apa barbotor',threshold:60}]},A:{year:2026}};
    vm.createContext(c38);c38.window=c38;c38.document=ctx.document;
    ['country/'+ED+'.js','helpers.js','atp.js','uvcheck.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c38,{filename:f})});
    var _u=function(v){return c38._cfgItemName(c38.CFG.uv_surface_types,v)};
    t('UV: id gasit -> numele; nume vechi (si cu alte majuscule) -> numele din configurare; nume necunoscut -> ramane; id disparut -> eticheta orfana; gol -> gol',
      JSON.stringify([_u('uv_001'),_u('masa'),_u('Masa veche'),_u('uv_0123456789abcdef'),_u('')]), JSON.stringify(['Masa','Masa','Masa veche','(sters din configurare)','']));
    t('ATP (getAtpSurfaceName): aceleasi trei cazuri, gol -> „—”',
      JSON.stringify([c38.getAtpSurfaceName('s_apa'),c38.getAtpSurfaceName('apa barbotor'),c38.getAtpSurfaceName('Masa veche'),c38.getAtpSurfaceName('atp_0123456789abcdef'),c38.getAtpSurfaceName('')]),
      JSON.stringify(['Apa barbotor','Apa barbotor','Masa veche','(sters din configurare)','—']));
    c38.CFG.lang='en';t('in engleza, id disparut -> (deleted from settings)', _u('uv_0123456789abcdef'), '(deleted from settings)');c38.CFG.lang='ro';
    t('UV pe schelet: coloana matricei = id-ul suprafetei si pentru o inregistrare veche cu numele ei; un nume necunoscut e coloana proprie',
      [c38._uvKey({surface:'uv_002'}),c38._uvKey({surface:'NOPTIERA'}),c38._uvKey({surface:'Masa veche'}),c38._uvKey({})].join('|'), 'uv_002|uv_002|Masa veche|');
    var _uvs=fs.readFileSync(SRC+'uvcheck.js','utf8'),_acs=fs.readFileSync(SRC+'autocontrol.js','utf8');
    var _skb=_uvs.slice(_uvs.indexOf('async function renderUvSkel('),_uvs.indexOf('function _uvFilterFieldsHTML('));
    // 0.41 (P3): lista UV a fostei editii RO (renderUvModule) a iesit, rAuto trimite direct la schelet
    t('UV: modulul pe schelet; schimbarea modulului goleste filtrele UV',
      [/if\(_autoType==='uv'\)\{h\+=await renderUvSkel\(isEN\);/.test(_acs)&&!/renderUvModule|\bacSkel\(/.test(_acs+_uvs),/_uvFilters=\{sec:'',surface:'',result:'',dateFrom:'',dateTo:'',rec:false\};_acCovOpen=false;_acView='sit'\}/.test(_acs)].join(','), 'true,true');   // Probe P2: si vederea revine la Situatia
    // Probe 2026-12-13 (P3): cardul NC recurente e cifra „se repeta” a povestii (_acStoryHTML, act _uvCard), mereu
    t('UV pe schelet: paginarea sus si jos (A3, acelasi _acPagHTML), graficul prin _acTypeChart, matricea prin _acMatrixBlock, cifra „se repeta” a povestii mereu',
      [(_skb.match(/_acPagHTML\(rows\.length,pages,isEN,null,null,unit,unit\)/g)||[]).length,/_acMatrixBlock\(\{/.test(_skb),/act:'_uvCard'/.test(_skb)&&/\{v:o\.rec,l:/.test(_acs),/_acTypeChart\(acTypeRows\(cols,sections,mx\)/.test(_uvs)].join(','), '2,true,true,true');
    t('A12: saveUv pastreaza campurile „_” ale inregistrarii vechi (formularul nu le are) si nu le suprascrie pe cele din formular',
      /if\(id\)\{const old=\(await ga\('uvcheck'\)\)\.find\(x=>x\.id===id\);if\(old\)Object\.keys\(old\)\.forEach\(k=>\{if\(k\.charAt\(0\)==='_'&&!\(k in rec\)\)rec\[k\]=old\[k\]\}\)\}\s*await pt\('uvcheck',rec\)/.test(_uvs), true);
    t('_cfgItemName e copia din CPIAAM 14.21 (functia, byte cu byte)',
      (function(){var x=fs.readFileSync(SRC+'helpers.js','utf8');var i=x.indexOf('function _cfgItemName(');return x.slice(i,x.indexOf('\n}\n',i)+2)})(),
      "function _cfgItemName(list,v){\n  if(!v)return '';var l=list||[],k=String(v);\n  var s=l.find(function(x){return x&&x.id===k})||l.find(function(x){return x&&String(x.name||'').toLowerCase()===k.toLowerCase()});\n  if(s)return s.name;\n  return /^[a-z]+_[A-Za-z0-9]+$/.test(k)?_orphanLabel():k;\n}");
  }
  {
    console.log('\n── 0.38 (P6): pagina principala a Autocontrolului (editia EU), perioada si structurile o singura data (D3) ──');
    // Cardurile si matricea paginii principale folosesc calculele modulelor (conditia 1): conformitatea probelor din result, a ATP-ului si a
    // proteinelor din atpStats (citirea initiala, tipurile separate), a UV din pass / fail; perioada prin filterAutoByPeriod / _atpInPeriod /
    // _uvInPeriod; structurile prin _acGrpSecs / _acGrpRecs. Celula = ultimul test din perioada; la aceeasi zi un singur neconform o face „!”.
    var _S6=[{id:'s1',name:'Chirurgie',type:'sectie'},{id:'s2',name:'ATI',type:'compartiment'},{id:'s3',name:'Cab. Interne',type:'cabinet'}];
    var _DB6={autocontrol:[{id:'a1',year:2026,quarter:1,month:2,date:'2026-02-03',section:'s1',probe_type:'p1',result:'conform'},
        {id:'a2',year:2026,quarter:2,month:5,date:'2026-05-10',section:'s1',probe_type:'p1',result:'neconform'},
        {id:'a3',year:2026,quarter:2,month:5,date:'2026-05-10',section:'s1',probe_type:'p2',result:'conform'},
        {id:'a4',year:2026,quarter:2,month:4,date:'2026-04-01',section:'s3',probe_type:'p1',result:'conform'},
        {id:'a5',year:2025,quarter:2,month:4,date:'2025-04-01',section:'s2',probe_type:'p1',result:'neconform'}],
      atp:[{id:'t1',year:2026,date:'2026-03-01',section:'s2',surface_type:'s_x',rlu_value:50},{id:'t2',year:2026,date:'2026-05-02',section:'s2',surface_type:'s_x',rlu_value:500},
        {id:'t3',year:2026,date:'2026-05-03',section:'s1',test_type:'protein',probe_type:'p1',protein_result:'clean'}],
      uvcheck:[]};
    var c39={console,CFG:{lang:'en',sections:_S6,probe_types:[{id:'p1',name:'Suprafete'},{id:'p2',name:'Maini'}],atp_surface_types:[{id:'s_x',name:'Masa',threshold:150}],uv_surface_types:[]},
      A:{year:2026},ga:function(s){return Promise.resolve((_DB6[s]||[]).slice())},render:function(){c39._renders=(c39._renders||0)+1;return Promise.resolve()}};
    vm.createContext(c39);c39.window=c39;c39.document=ctx.document;
    ['country/'+ED+'.js','../lib/lucide-1.48.0-icons.js','icons.js','helpers.js','charts.js','play_charts.js','atp.js','uvcheck.js','autocontrol.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c39,{filename:f})});
    var _hf=async function(){var F=await vm.runInContext('_acHomeFams(_acGrpSecs(CFG.sections))',c39);return F.map(function(f){return [f.k,f.n,f.conf,f.nc,f.pct,f.cov,f.last].join(':')}).join(' ')};
    vm.runInContext("_autoQ='all';_autoChartGrp='all'",c39);
    t('anul intreg, toate structurile: n / conforme / NC / % / sectii acoperite / ultimul test, pe familie (ATP fara proteine, anul ales)',await _hf(),
      'micro:4:3:1:75:2:2026-05-10 atp:2:1:1:50:1:2026-05-02 prot:1:1:0:100:1:2026-05-03 uv:0:0:0:0:0:');
    vm.runInContext("_autoQ='1'",c39);
    t('perioada T1 (aceeasi stare ca modulele, _autoQ)',await _hf(),'micro:1:1:0:100:1:2026-02-03 atp:1:1:0:100:1:2026-03-01 prot:0:0:0::0: uv:0:0:0:0:0:');
    vm.runInContext("_autoQ='all';_autoChartGrp='ambul'",c39);
    t('structurile „Ambulatoriu”: doar sectiile si inregistrarile cabinetelor',await _hf(),'micro:1:1:0:100:1:2026-04-01 atp:0:0:0::0: prot:0:0:0::0: uv:0:0:0:0:0:');
    vm.runInContext("_autoChartGrp='all';_autoQ='all'",c39);
    var _F6=await vm.runInContext('_acHomeFams(CFG.sections)',c39);
    var _hm=c39._acHomeMatrix(_F6,_S6,true),_cell=function(k,x){var m=new RegExp('<td class="([^"]*) ac-cell-c"[^>]*onclick="_acHomeCell\\(&quot;'+k+'&quot;,&quot;'+x+'&quot;\\)">(.*?)</td>').exec(_hm);return m?m[1]+'='+m[2].replace(/<\/span><span[^>]*>/g,' | ').replace(/<[^>]*>/g,''):'?'};
    // 1.2 (A4, decizia userului din 13.12.2026: culoarea = perioada): celula = conforme / total · %, apoi neconformele si data ultimului test
    t('1.2 A4 matricea: conforme / total · % pe perioada (acFamCount pe sectie), NC si ultimul test; un neconform in perioada = „!” (yl); netestat = „—” (gr); randurile pe structuri',
      [_cell('micro','s1'),_cell('micro','s3'),_cell('atp','s2'),_cell('prot','s1'),_cell('uv','s1'),(_hm.match(/class="ac-mx-grp"/g)||[]).length].join(' ; '),
      'ac-cell-yl=3 · 1 NC ; ac-cell-gn=1 · 0 NC ; ac-cell-yl=2 · 1 NC ; ac-cell-gn=1 · 0 NC ; ac-cell-gr=— ; 2');
    // 1.2 (A4b, cererea userului din 13.12.2026): sectiile in ordine alfabetica in fiecare grup; filtrul de sectie arata un singur rand; un id disparut = toate
    var _rows=function(h){return (h.match(/<tr><td title="([^"]*)"/g)||[]).map(function(x){return x.slice(15,-1)}).join(',')};
    vm.runInContext("_acHomeSec=''",c39);var _hA=c39._acHomeMatrix(_F6,_S6,true);
    vm.runInContext("_acHomeSec='s1'",c39);var _hB=c39._acHomeMatrix(_F6,_S6,true);
    vm.runInContext("_acHomeSec='s_disparut'",c39);var _hC=c39._acHomeMatrix(_F6,_S6,true);vm.runInContext("_acHomeSec=''",c39);
    t('1.2 A4b matricea: sectiile in ordine alfabetica pe grupuri; filtrul pe o sectie = un rand; sectie disparuta = toate; lista are „Toate sectiile”',
      [_rows(_hA),_rows(_hB),_rows(_hC),/<select id="ac-home-sec"[^>]*onchange="setAcHomeSec\(this\.value\)"><option value="">All wards<\/option>/.test(_hA)].join(' | '),
      'ATI,Chirurgie,Cab. Interne | Chirurgie | ATI,Chirurgie,Cab. Interne | true');
    // 1.2 (A4c, cererea userului din 14.12.2026): ordonare pe orice coloana; familia dupa NC, apoi teste; netestatele la sfarsit in ambele sensuri
    var _srt=function(js){vm.runInContext(js,c39);return _rows(c39._acHomeMatrix(_F6,_S6,true))};
    var _sA=_srt("_acHomeSort={k:'sec',dir:'asc'}"),_sB=_srt("setAcHomeSort('sec')"),_sC=_srt("setAcHomeSort('micro')"),_sD=_srt("setAcHomeSort('micro')"),_sE=_srt("setAcHomeSort('atp')");
    var _hS=c39._acHomeMatrix(_F6,_S6,true);vm.runInContext("_acHomeSort={k:'sec',dir:'asc'}",c39);
    t('1.2 A4c ordonarea: Sectie A-Z / Z-A; micro crescator (NC, apoi teste) / descrescator; ATI fara probe ramane ultima; aria-sort si sageata pe coloana aleasa',
      [_sA,_sB,_sC,_sD,_sE,(_hS.match(/aria-sort="ascending"/g)||[]).length,/onclick="setAcHomeSort\(&quot;atp&quot;\)"[^>]*><span>ATP ▲<\/span>/.test(_hS)].join(' | '),
      'ATI,Chirurgie,Cab. Interne | Chirurgie,ATI,Cab. Interne | Chirurgie,ATI,Cab. Interne | Chirurgie,ATI,Cab. Interne | ATI,Chirurgie,Cab. Interne | 1 | true');
    var _mkA4c=function(sec,res){return res.map(function(x,i){return {section:sec,date:'2026-0'+(i+1)+'-01',result:x}})};
    var _fy={k:'micro',ok:function(r){return r.result==='conform'},bad:function(r){return r.result!=='conform'},bySec:{},
      data:[].concat(_mkA4c('a',['conform','neconform','neconform']),_mkA4c('b',['conform','conform','neconform']),_mkA4c('c',['neconform','conform']),_mkA4c('d',['conform']))};
    _fy.data.forEach(function(r){var b=_fy.bySec[r.section]||(_fy.bySec[r.section]={n:0,last:''});b.n++;if(r.date>b.last)b.last=r.date});
    var _Sy=[{id:'a',name:'Alfa'},{id:'b',name:'Beta'},{id:'c',name:'Gama'},{id:'d',name:'Delta'},{id:'e',name:'Epsilon'}];
    var _ord=function(dir){vm.runInContext("_acHomeSort={k:'micro',dir:'"+dir+"'}",c39);return c39._acHomeSorted(_Sy,[_fy]).map(function(x){return x.name}).join(',')};
    t('1.2 A4c _acHomeSorted pe familie: crescator = cele mai putine NC, la egalitate mai putine teste; descrescator invers; netestata (Epsilon) ultima in ambele',
      _ord('asc')+' | '+_ord('desc')+(vm.runInContext("_acHomeSort={k:'sec',dir:'asc'}",c39),''),'Delta,Gama,Beta,Alfa,Epsilon | Alfa,Beta,Gama,Delta,Epsilon');
    var _fx={k:'micro',ok:function(r){return r.result==='conform'},bad:function(r){return r.result!=='conform'},bySec:{s1:{n:3,last:'2026-05-10'}},
      data:[{section:'s1',date:'2026-02-01',result:'neconform'},{section:'s1',date:'2026-03-01',result:'conform'},{section:'s1',date:'2026-05-10',result:'conform'}]};
    t('1.2 A4 _acSecCount: ultimul test conform, dar un neconform mai vechi in perioada = starea perioadei „!” (bad), ultimul test pastrat separat (lastOk)',
      JSON.stringify(c39._acSecCount(_fx,'s1'))+' | '+c39._acSecCount(_fx,'s9'),
      JSON.stringify({n:3,conf:2,nc:1,pct:66.7,last:'2026-05-10',bad:true,ok:false,lastBad:false,lastOk:true})+' | null');
    t('1.2 A4 cardul si celulele dau aceeasi suma: conforme si NC pe sectii = cele ale cardului familiei (anul intreg, toate structurile)',
      _F6.map(function(f){var a=0,b=0;_S6.forEach(function(x){var c=c39._acSecCount(f,x.id);if(c){a+=c.conf;b+=c.nc}});return (a===f.conf&&b===f.nc)}).join(','),'true,true,true,true');
    // Probe P5: povestea in locul cardurilor; cifrele pastreaza legaturile si pragurile cardurilor de pana acum
    var _hs=c39._acHomeStoryHTML(_F6,_S6,true);
    t('povestea paginii principale: o familie fara nimic in an duce la prima inregistrare, altfel isi deschide lista, cu legatura spre fila (1.4, cifra.js); conformitatea pe pragurile modulelor (75 % = avertisment)',
      [/_acHomeFirst\('uv'\)/.test(_hs),typeof c39._cfReg['ac-home'][0],/class="ac-st-f ac-st-f-wn" data-i="0" aria-expanded="false" onclick="cfOpen\(this\)"/.test(_hs)].join(','),'true,function,true');
    vm.runInContext("_autoProbeFilters.sec='s1';_atpFilters.sec='s3';_uvFilters.sec='s3';setAutoChartGrp('ambul')",c39);
    t('structurile alese scot filtrul de sectie din afara lor',
      vm.runInContext("[_autoProbeFilters.sec,_atpFilters.sec,_uvFilters.sec].join('|')",c39), ('|s3|s3'));
    vm.runInContext("_autoChartGrp='all';_autoType='uv';_autoTab='risc';_acOnNav()",c39);
    t('intrarea din meniu (nav -> _acOnNav) duce la pagina principala doar in editia EU',vm.runInContext("_autoType+'/'+_autoTab",c39),('home/prezentare'));
    // 0.38 (P8): raportul Word ia tot anul si toate structurile (whole), oricare ar fi perioada si structurile paginii; „vezi” din „Perioada aceasta”
    // intra direct in fila familiei (_acGoFam -> _acOnNav, o singura randare)
    vm.runInContext("_autoQ='1';_autoChartGrp='ambul'",c39);
    var _Fw=await vm.runInContext('_acHomeFams(CFG.sections,{year:2026,whole:true})',c39);
    t('P8 _acHomeFams(..., {whole}): tot anul si toate structurile, independent de pagina (perioada T1, structuri Ambulatoriu)',
      _Fw.map(function(f){return f.k+':'+f.n+':'+Object.keys(f.bySec).sort().join(',')}).join(' '),'micro:4:s1,s3 atp:2:s2 prot:1:s1 uv:0:');
    t('P8 _acLastState: ultimul test pe sectie (acelasi rezultat ca celula paginii principale); netestat = null',
      JSON.stringify([c39._acLastState(_Fw[0],'s1'),c39._acLastState(_Fw[1],'s2'),c39._acLastState(_Fw[3],'s1')]),
      JSON.stringify([{n:3,last:'2026-05-10',bad:true,ok:false},{n:2,last:'2026-05-02',bad:true,ok:false},null]));
    vm.runInContext("_autoQ='all';_autoChartGrp='all';_autoType='home';_atpFilters.sec='s2';nav=function(p){if(p==='autocontrol')_acOnNav()};_acGoFam('atp')",c39);
    t('P8 _acGoFam: nav intra in fila familiei, cu filtrele ei golite',
      vm.runInContext("_autoType+'|'+_atpFilters.sec+'|'+_acNavFam",c39),('atp||null'));
    var _a6=fs.readFileSync(SRC+'autocontrol.js','utf8'),_ui6=fs.readFileSync(SRC+'ui.js','utf8');
    // 0.41 (P1): fara comutator (pagina 14.24 a iesit)
    t('rAuto: prima fila e pagina principala (_acFamTab, capturata); Planificarea / Harta de risc = unelte (setAutoTab -> home); titlul „Quality Control”',
      [/\.map\(\(\[k,lbl\]\)=>\(\{id:k,label:lbl,onclick:"_acFamTab\('"\+k\+"'\)"\}\)\)/.test(_a6),/if\(_autoType==='home'&&_autoTab!=='planificare'&&_autoTab!=='risc'\)\{h\+=await renderAutoHome\(isEN\)/.test(_a6),
       /function setAutoTab\(t\)\{_autoType='home';/.test(_a6),/if\(p==='autocontrol'&&typeof _acOnNav==='function'\)_acOnNav\(\)/.test(_ui6),
       /if\(p==='autocontrol'\)return CFG\.lang==='en'\?'Quality Control':'Autocontrol'/.test(_ui6),/acSkel|_skel|setAutoType\('"/.test(_a6.slice(_a6.indexOf('async function rAuto('),_a6.indexOf("if(_autoType==='prot'")))].join(','),'true,true,true,true,true,false');
    var _r6=fs.readFileSync(SRC+'rapoarte.js','utf8'),_d6=fs.readFileSync(SRC+'dash_situatia.js','utf8');
    // 0.39 R (CPIAAM 14.26): randul TOTAL a iesit si din editia RO, deci conditia acSkel() nu mai exista (0 locuri)
    t('P8 rapoartele: fara randul TOTAL in Raportul Anual §2.0 si in Analiza Autocontrol §1 (ambele editii de la 0.39 R); tabelul de acoperire din aceleasi functii ca pagina; „vezi” pe familii',
      [(_r6.match(/\]\.concat\(acSkel\(\)\?\[\]:\[[^\n]*\n\s*wTblRow\(\[\{text:'TOTAL'/g)||[]).length+(/fara rand TOTAL in ambele editii/.test(_r6)?0:9),/\n\s*await _wAcCoverage\(children,y,isEN\)/.test(_r6),
       /_acHomeFams\(secs,\{year:y,whole:true\}\)/.test(_r6)&&/_acSecCount\(f,s\.id\)/.test(_r6),(_d6.match(/go:'_acGoFam\('\+_jsArg\(k\)\+'\)'/g)||[]).length,
       /o\.fam\?'_acGoFam\('/.test(_d6)].join(','),'0,true,true,1,false');   // 0.41 (P1): fara acSkel(); dashboard 14.12.2026 (PLAN_DASH): „vezi” pe familii doar din „Autocontrol pe metode” (randurile din panou au iesit)
    // 0.39 R (CPIAAM 14.27): Analiza multianuala, un rand pe metoda, cifrele din acFamCount (aceeasi numaratoare ca a cardurilor)
    vm.runInContext(fs.readFileSync(SRC+'multian.js','utf8'),c39,{filename:'multian.js'});
    var _mS=vm.runInContext('({auto:'+JSON.stringify(_DB6.autocontrol)+',atp:'+JSON.stringify(_DB6.atp)+',uv:[{year:2026,date:"2026-02-10",result:"pass"},{year:2026,date:"2026-06-01",result:"fail"}]})',c39);
    c39.__mS=_mS;
    t('multian: MA_AC_METHODS = familiile din AC_FAMS (micro, atp, prot, uv), aceleasi etichete ca CPIAAM 14.27',
      vm.runInContext("MA_AC_METHODS.map(function(m){return m.k+'='+m.ro+'/'+m.en}).join(' ')+' | '+(MA_AC_METHODS.map(function(m){return m.k}).join()===AC_FAMS.join())",c39),
      'micro=microbiologic/microbiological atp=ATP/ATP prot=teste de proteine/protein tests uv=UV/UV | true');
    t('multian: _maAcStat pe an = acFamCount pe inregistrarile anului (n, % intreg; ATP fara proteine; o metoda fara teste: n 0, % null)',
      vm.runInContext("['micro','atp','prot','uv'].map(function(k){var s=_maAcStat(k,__mS,2026),c=acFamCount(k,(k==='micro'?__mS.auto:k==='uv'?__mS.uv:__mS.atp).filter(function(r){return r.year===2026}));return k+':'+s.n+':'+(s.p===null?'null':Math.round(s.p))+':'+(s.n===c.n)}).join(' ')+' | '+JSON.stringify(_maAcStat('uv',__mS,2025))",c39),
      'micro:4:75:true atp:2:50:true prot:1:100:true uv:2:50:true | {"n":0,"p":null}');
    t('multian: aceeasi perioada pe anul incomplet, luna din data cand lipseste campul (ATP / UV); doar lunile pana la a 5-a',
      vm.runInContext("['atp','uv'].map(function(k){var s=_maAcStat(k,__mS,2026,5);return k+':'+s.n+':'+(s.p===null?'null':Math.round(s.p))}).join(' ')",c39), 'atp:2:50 uv:1:100');
    t('cardurile si multian folosesc aceeasi functie (acFamCount in _acHomeFams si in _maAcStat); fara rand total intre metode in pagina si in Word',
      [/const c=acFamCount\(f\.k,f\.data\)/.test(_a6),/var c=acFamCount\(k,/.test(fs.readFileSync(SRC+'multian.js','utf8')),
       /'QC Compliance'|'Total QC samples'|'Conformitate AC',\.\.\./.test(fs.readFileSync(SRC+'multian.js','utf8'))].join(','),'true,true,false');
    // 0.39 R (CPIAAM 14.27): paginarea listelor ATP / Proteine si UV ale editiei RO (scheletul editiei EU are _autoPage)
    // 0.41 (P2, P3): testul listelor ATP si UV ale fostei editii RO (14.27) a iesit cu listele; semnatura 14.27 a lui _acPagHTML ramane (D2):
    // numele functiei de pagina e doar un parametru
    var _pg=vm.runInContext("_acPagHTML(120,3,false,1,'setUvPage','teste','tests')",c39);
    t('_acPagHTML cu pagina si functia date: „Pagina 2/3 (120 teste)”, butoanele pe setUvPage; fara argumente ramane pe setAutoPage',
      [/Pagina 2\/3 \(120 teste\)/.test(_pg),(_pg.match(/onclick="setUvPage\(/g)||[]).length,(vm.runInContext("_acPagHTML(60,2,true)",c39).match(/onclick="setAutoPage\(/g)||[]).length,vm.runInContext("_acPagHTML(50,1,true)",c39)].join(','),'true,4,4,');
    t('perioada si structurile o singura data (D3): cele trei module EU pun _acPeriodFg in randul de filtre si restrang sectiile prin _acGrpSecs',
      [_a6,fs.readFileSync(SRC+'atp.js','utf8'),fs.readFileSync(SRC+'uvcheck.js','utf8')].map(function(x){return [(x.match(/_acPeriodFg\(isEN\)\+(\(lst\?)?_(ac|atp|uv)FilterFieldsHTML/g)||[]).length,/_acGrpSecs\(CFG\.sections/.test(x)].join(':')}).join(' '),'1:true 1:true 1:true');
  }
  {
    console.log('\n── 0.38 (P8): await render() asteapta pagina noua (invelitoarea din iaam.js intoarce promisiunea) ──');
    // Din v14.0 iaam.js inlocuia window.render cu o functie care nu intorcea nimic, deci `await render()` se termina inainte de randare (si in
    // CPIAAM 14.24). Testul ruleaza render() din ui.js si invelitoarea din iaam.js, cu un renderPage care deseneaza dupa 30 ms.
    var c40={console:console,setTimeout:setTimeout,A:{page:'x',darkMode:false},_tlOpen:true,_tlPaintLegend:function(){},_chartsGc:function(){},_esOneFilled:function(){},_cfAfter:function(){},_svShow:function(){},drawn:false};
    c40.window=c40;vm.createContext(c40);
    c40.renderPage=function(){return new Promise(function(res){setTimeout(function(){c40.drawn=true;res('pagina')},30)})};
    var _u8=fs.readFileSync(SRC+'ui.js','utf8'),_i8=fs.readFileSync(SRC+'iaam.js','utf8'),_w8=_i8.indexOf('var _origRender=window.render');
    vm.runInContext(_u8.match(/function render\(\)\{[^\n]*\}/)[0],c40);
    vm.runInContext(_i8.slice(_i8.lastIndexOf('(function(){',_w8),_i8.indexOf('})()',_w8)+4),c40);
    var _r8=await vm.runInContext('render()',c40);
    t('await render(): pagina e desenata cand se termina asteptarea, iar rezultatul lui renderPage ajunge la apelant (invelitoarea e instalata)',
      [c40.drawn,_r8,c40.render!==undefined&&/_origRender\(\)/.test(c40.render.toString())].join('|'),'true|pagina|true');
  }
  {
    console.log('\n── 0.37 (7): lis_shape.js — forma unui export LIS, fara datele lui (C15) ──');
    // Fisier sintetic cu toate coloanele personale (nume, CNP, FO, data nasterii, sex, medic): nicio valoare din ele nu apare in
    // iesire, in nicio editie si in niciun format; plasa de la sfarsit opreste unealta (cod 3) cand o valoare personala ar iesi.
    var _a37os=require('os'),_a37cp7=require('child_process'),_a37tool=path.join(__dirname,'eu-tools','lis_shape.js');
    var _a37pers=['POPESCU MARIA','ENESCU ION','2850101123456','1790202234567','12345/2026','12399/2026','1985-01-01','1979-02-02','Dr. Ionescu Vlad','Dr. Marin Ana'];
    var _a37hdr=['Nr','Nume pacient','CNP','FO','Data nasterii','Sex','Sectie','Proba','Data recoltare','Germen','Antibiotic','Rezultat','Medic trimitator'];
    var _a37rows=[['1','POPESCU MARIA','2850101123456','12345/2026','1985-01-01','F','Medicina Interna','Urocultura','2026-03-02','Escherichia coli','Ampicilina','R','Dr. Ionescu Vlad'],
      ['1','POPESCU MARIA','2850101123456','12345/2026','1985-01-01','F','Medicina Interna','Urocultura','2026-03-02','Escherichia coli','Ciprofloxacina','S','Dr. Ionescu Vlad'],
      ['2','ENESCU ION','1790202234567','12399/2026','1979-02-02','M','ATI','Hemocultura','2026-03-05','Klebsiella pneumoniae','Meropenem','R','Dr. Marin Ana'],
      ['2','ENESCU ION','1790202234567','12399/2026','1979-02-02','M','ATI','Hemocultura','2026-03-05','Klebsiella pneumoniae','Ciprofloxacina','I','Dr. Marin Ana']];
    var _a37dir=fs.mkdtempSync(path.join(_a37os.tmpdir(),'lis_shape_'));
    var _a37csv=path.join(_a37dir,'sint.csv'),_a37htm=path.join(_a37dir,'sint.html'),_a37bad=path.join(_a37dir,'cnp_in_germen.csv');
    fs.writeFileSync(_a37csv,[_a37hdr].concat(_a37rows).map(function(r){return r.join(';')}).join('\n')+'\n');
    fs.writeFileSync(_a37htm,'<html><body><table>'+[_a37hdr].concat(_a37rows).map(function(r,i){return '<tr>'+r.map(function(c){return (i?'<td>':'<th>')+c+(i?'</td>':'</th>')}).join('')+'</tr>'}).join('')+'</table></body></html>');
    var _a37r2=_a37rows.map(function(r){return r.slice()});_a37r2[3][9]='1790202234567';
    fs.writeFileSync(_a37bad,[_a37hdr].concat(_a37r2).map(function(r){return r.join(';')}).join('\n')+'\n');
    var _a37run=function(f,extra){try{return {code:0,out:_a37cp7.execFileSync(process.execPath,[_a37tool,f].concat(extra||[]),{encoding:'utf8',stdio:['ignore','pipe','pipe']})}}
      catch(e){return {code:e.status,out:(e.stdout||'')+(e.stderr||'')}}};
    var _a37res=[];
    [[_a37csv,[]],[_a37csv,['--json']],[_a37csv,['--ro','--json']],[_a37htm,['--json']]].forEach(function(c){var r=_a37run(c[0],c[1]);
      var leak=_a37pers.filter(function(v){return r.out.indexOf(v)>=0});
      var germ='';try{if(c[1].indexOf('--json')>=0){var j=JSON.parse(r.out);germ=j.columns.filter(function(x){return x.rol==='germen'}).map(function(x){return x.col}).join('')}else germ=/„Germen” \[germen\]/.test(r.out)?'J':''}catch(e){germ='ESEC '+e.message}
      _a37res.push(path.extname(c[0])+(c[1].join(''))+': cod '+r.code+', germen '+germ+', valori personale '+leak.length)});
    t('fisier sintetic cu nume / CNP / FO / data nasterii / sex / medic: nicio valoare personala in iesire (CSV, JSON, --ro, HTML)', _a37res.join(' | '),
      '.csv: cod 0, germen J, valori personale 0 | .csv--json: cod 0, germen J, valori personale 0 | .csv--ro--json: cod 0, germen J, valori personale 0 | .html--json: cod 0, germen J, valori personale 0');
    var _a37b=_a37run(_a37bad,['--json']);
    t('plasa: un CNP scris in coloana Germen opreste unealta (cod 3) si nu iese', _a37b.code+','+(_a37b.out.indexOf('1790202234567')>=0)+','+/^OPRIT:/.test(_a37b.out), '3,false,true');
    try{fs.rmSync(_a37dir,{recursive:true,force:true})}catch(e){}
  }
  {
    console.log('\n── 0.37 (6): exportul HelicsWin cu mai multe studii, arhiva .zip, versiunea schemei, mdb_shape.js (C16, punctele 1, 4, 5, 6) ──');
    // Tabele sintetice cu forma exportului 4.8.1 (Fable, 13.10.2026): doua randuri in tbl_hosp_data, p_id unic in tot fisierul; de la
    // 0.42 H2 campurile codificate sunt id-uri numerice, ca in export (h_type 17 = TERT, w_spec 5 = MED / 4 = ICU, w_conspec 2 = SURGEN /
    // 20 = SURURO, i_site 6 = PN1 / 18 = BSI, i_ori 2 = CURR, i_adm 2 = N, i_id 4 = Y, i_currentward 4 = Y, i_vasopressor 2 = N,
    // i_mo 116 = STAAUR / 79 = KLEPNE, ir_sir1 4 = R / 2 = S, ir_pdr 2 = N; ir_ab1 ramane text: forma se confirma la primul export cu HAI).
    var _a6=function(){return {
      tbl_hosp:[{h_code:'HOSPX9',h_name:'Spitalul Secret'}],
      tbl_hosp_data:[{s_dt_st:'2025-05-12',s_dt_end:'2025-05-30',h_beds:300,h_type:17},{s_dt_st:'2026-05-11',s_dt_end:'2026-05-29',h_beds:310,h_type:17}],
      tbl_ward:[{w_code:'WMED',w_name:'Interne Secret'},{w_code:'WICU',w_name:'ATI Secret'},{w_code:'WOLD',w_name:'Sectia Veche'}],
      tbl_ward_den1:[{w_code:'WMED',s_dt:'2025-05-13',w_spec:5,w_pats:3},{w_code:'WICU',s_dt:'2025-05-14',w_spec:4,w_pats:2},{w_code:'WMED',s_dt:'2026-05-12',w_spec:5,w_pats:4}],
      tbl_ward_den2:[],
      tbl_pats:[1,2,3,4,5,6,7,8,9,10].map(function(i){return {p_id:i,p_int_pat_code:'PAT-SECRET-'+i,w_code:i<=3||i>=6?'WMED':'WICU',s_dt:i<=3?'2025-05-13':i<=5?'2025-05-14':i<=9?'2026-05-12':null,p_sex:i%2?2:3,p_age_p1:60+i,w_conspec:i%2?2:20,p_has_hai:i===2||i===7?4:2,p_has_amu:[1,2,6,7,8].indexOf(i)>=0?4:2}}),
      tbl_hai:[{p_id:2,i_site:6,i_ori:2,i_adm:2,i_id:4,i_currentward:4,i_vasopressor:2},{p_id:7,i_site:18,i_ori:2,i_adm:2,i_id:4,i_currentward:4,i_vasopressor:2}],
      tbl_hai_res:[{p_id:2,i_site:6,i_mo:116,ir_ab1:'OXA',ir_sir1:4,ir_pdr:2},{p_id:7,i_site:18,i_mo:79,ir_ab1:'CAR',ir_sir1:2,ir_pdr:2}],
      tbl_amu:[1,2,6,7,8].map(function(i){return {p_id:i,amu_atc:1,amu_ind:2,amu_rou:2}}),
      settings:[{version:12,db_path:'C:\\Users\\Secret\\HelicsWin\\db.mdb'}]}};
    var _a6n=function(x){return [x.wards.length,x.patients.length,x.hais.length,x.resistance.length,x.amu.length,x.hospital.studyYear,x.hospital.totalBeds].join('/')};
    t('studiile din tbl_hosp_data: interval, an, pacientii fiecaruia', JSON.stringify(ctx.helicwinStudies(_a6())),
      JSON.stringify([{index:0,start:'2025-05-12',end:'2025-05-30',year:2025,patients:5},{index:1,start:'2026-05-11',end:'2026-05-29',year:2026,patients:4}]));
    var _a6e='';try{ctx._irFromTables(_a6(),null)}catch(e){_a6e=e.code+':'+(e.studies||[]).length}
    t('doua studii fara alegere -> eroare needStudy cu lista (nu se imbina tacit)', _a6e, 'needStudy:2');
    var _a6s0=ctx._irFromTables(_a6(),0),_a6s1=ctx._irFromTables(_a6(),1);
    t('studiul 1 (2025): sectii / pacienti / HAI / antibiograme / prescriptii / an / paturi', _a6n(_a6s0), '2/5/1/1/2/2025/300');
    t('studiul 2 (2026): doar sectia cu numitor sau pacienti in studiu; anul si paturile studiului ales', _a6n(_a6s1), '1/4/1/1/3/2026/310');
    t('studiul ales: HAI / antibiograma / AMU urmeaza pacientul (p_id)', _a6s1.resistance.map(function(r){return r.microorganism}).join(',')+' '+_a6s0.resistance.map(function(r){return r.microorganism}).join(','), 'KLEPNE STAAUR');
    t('sectia din numitorul studiului ales (aceeasi sectie in doua studii nu se amesteca)', _a6s1.wards.map(function(w){return w.code+':'+w.patientsSurveyed+':'+w.surveyDate}).join(','), 'WMED:4:2026-05-12');
    t('pacientul fara data studiului: in afara oricarui studiu, cu avertisment', _a6s0.warnings.filter(function(w){return /without a survey date/.test(w)}).length, 1);
    var _a6o=_a6();_a6o.tbl_hosp_data[0].s_dt_end=null;_a6o.tbl_hosp_data[1].s_dt_end=null;
    t('studiu fara data de sfarsit: pana la inceputul studiului urmator', _a6n(ctx._irFromTables(_a6o,0))+' '+_a6n(ctx._irFromTables(_a6o,1)), '2/5/1/1/2/2025/300 1/4/1/1/3/2026/310');
    var _a6u=_a6();_a6u.tbl_hosp_data=[_a6u.tbl_hosp_data[1]];
    t('un singur studiu: nimic nu se filtreaza (ca pana la 0.36)', _a6n(ctx._irFromTables(_a6u,null)), '3/10/2/2/5/2026/310');
    var _a6ir=ctx.helicwinIR(_a6(),1,{sourceFileName:'x.zip',archivedFile:'export.mdb'});
    t('IR: schema v1.3, versiunea schemei din settings, versiunea aplicatiei necunoscuta (null, nu „4.7”), studiul ales',
      [_a6ir._schema,_a6ir._source.schemaVersion,String(_a6ir._source.version),JSON.stringify(_a6ir._source.study),_a6ir._source.adapter,_a6ir._source.archivedFile].join(' '), 'ECDC-PPS-IR-v1.3 12 null {"index":1,"count":2} helicwin_mdb@1.4 export.mdb');
    var _a6nv=_a6();delete _a6nv.settings;
    t('fara tabelul settings: schemaVersion null', String(ctx.helicwinIR(_a6nv,1,{})._source.schemaVersion), 'null');
    t('adaptorul nu mai scrie „4.7”', /SOURCE_VERSION|'4\.7'/.test(fs.readFileSync(SRC+'pps_adapters/helicwin_mdb.js','utf8')), false);
    // sursa afisata (Word „Sursa date”, Detalii ECDC)
    var _a6pps=fs.readFileSync(SRC+'pps.js','utf8'),_a6c={CFG:{lang:'ro'}};vm.createContext(_a6c);vm.runInContext(_a6pps.match(/function _ppsSrcText\(src\)\{[\s\S]*?\n\}\n/)[0],_a6c);
    t('sursa afisata: unealta, schema, studiul (doar cand sunt mai multe), fisierul din arhiva; fara „null”',
      _a6c._ppsSrcText(_a6ir._source)+' | '+_a6c._ppsSrcText({tool:'synthetic (IPC Manager demo)',version:null,adapter:'dev-tools/demo/pps_ir.js'}),
      'HelicsWin.Net (schema 12) · studiul 2/2 · export.mdb (adapter helicwin_mdb@1.4) | synthetic (IPC Manager demo) (adapter dev-tools/demo/pps_ir.js)');
    t('Word „Sursa date” si Detalii ECDC trec prin _ppsSrcText', (_a6pps.match(/_ppsSrcText\(ir\._source\)/g)||[]).length, 2);
    t('dialogul de import: .zip acceptat; mai multe studii -> alegerea in dialog, apoi acelasi drum (_ppsMdbFinish)',
      [/accept="\.mdb,\.accdb,\.zip"/.test(_a6pps),/st\.length>1\)\{\s*_ppsMdbPend=/.test(_a6pps),/window\.helicwinIR\(p\.tables,idx,/.test(_a6pps)].join(','), 'true,true,true');
    // arhiva .zip: intrarea .mdb cea mai mare, stocata sau comprimata (cititorul ZIP al importului de laborator)
    var _a6lf=fs.readFileSync(SRC+'lab_formats.js','utf8');
    ['TextDecoder','DecompressionStream','Blob','Response'].forEach(function(k){if(!ctx[k])ctx[k]=globalThis[k]});   // ce are browserul (contextul suitei nu le are)
    vm.runInContext(_a6lf.match(/async function _lfDezarhiveaza\([\s\S]*?\n\}\n/)[0]+_a6lf.match(/async function _lfInflate\([\s\S]*?\n\}\n/)[0],ctx);
    var _zl=require('zlib'),_a6zip=function(files){var loc=[],cen=[],off=0;files.forEach(function(f){var nm=Buffer.from(f[0]),raw=Buffer.from(f[1]),d=f[2]?_zl.deflateRawSync(raw):raw;
        var h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(f[2]?8:0,8);h.writeUInt32LE(d.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(nm.length,26);
        var c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(f[2]?8:0,10);c.writeUInt32LE(d.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(nm.length,28);c.writeUInt32LE(off,42);
        loc.push(h,nm,d);cen.push(c,nm);off+=30+nm.length+d.length});
      var cb=Buffer.concat(cen),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(cb.length,12);e.writeUInt32LE(off,16);
      var b=Buffer.concat(loc.concat([cb,e]));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
    var _a6dec=function(ab){return Buffer.from(ab).toString()};
    var _a6z1=await ctx._hwBuffer(_a6zip([['readme.txt','x',false],['HW/export_mic.mdb','MDB-mic',true],['HW/export_PPS.mdb','MDB-continut-mare',true]]));
    var _a6z2=await ctx._hwBuffer(_a6zip([['export.accdb','ACCDB-stocat',false]]));
    var _a6z3='';try{await ctx._hwBuffer(_a6zip([['readme.txt','x',false]]))}catch(e){_a6z3=e.code}
    // 0.41 (P1): un ArrayBuffer al lui, nu Buffer.from(...).buffer: la un sir scurt acela e toata rezerva comuna a lui Node (8 KB), care poate incepe cu
    // „PK” lasat de arhivele de mai sus; asa „fisierul fara ZIP” era citit ca arhiva fara .mdb (respingere netratata, suita oprita la 0.41 P1)
    var _a6z4=await ctx._hwBuffer(new Uint8Array(Buffer.from('nu e zip')).buffer);
    t('arhiva .zip: se citeste intrarea .mdb cea mai mare (comprimata), una .accdb stocata; fara .mdb -> zipNoMdb; un fisier fara ZIP trece neschimbat',
      [_a6dec(_a6z1.ab),_a6z1.archived,_a6dec(_a6z2.ab),_a6z3,String(_a6z4.archived)].join(' | '), 'MDB-continut-mare | export_PPS.mdb | ACCDB-stocat | zipNoMdb | null');
    // mdb_shape.js: forma, fara nume / coduri / settings / cod intern al pacientului; plasa opreste unealta
    var _a6ms=require(path.join(__dirname,'eu-tools','mdb_shape.js')),_a6r=_a6ms.shapeReport(ctx,_a6());
    var _a6bad=['Spitalul Secret','HOSPX9','Interne Secret','ATI Secret','Sectia Veche','WMED','WICU','PAT-SECRET','C:\\Users','db_path'].filter(function(v){return (_a6r.text||'').indexOf(v.replace(/\\/g,'\\\\'))>=0||(_a6r.text||'').indexOf(v)>=0});
    t('mdb_shape: nicio valoare din tbl_hosp, din numele / codurile sectiilor, din settings sau din p_int_pat_code in iesire', _a6r.text?_a6bad.join(','):'OPRIT '+_a6r.leak, '');
    var _a6j=_a6r.text?JSON.parse(_a6r.text):{};
    t('mdb_shape: numaratori pe studiu, distributia id-urilor pe campurile codificate, settings doar ca existenta, schema',
      JSON.stringify([(_a6j.studies||[]).map(function(s){return s.year+':'+s.ir.patients+'/'+s.ir.amu}),_a6j.codedFields&&_a6j.codedFields['tbl_hai_res.i_mo'],_a6j.codedFields&&_a6j.codedFields['tbl_ward_den1.w_spec'],_a6j.tables&&_a6j.tables.settings,_a6j.schemaVersion]),
      JSON.stringify([['2025:5/2','2026:4/3'],{'116=STAAUR':1,'79=KLEPNE':1},{'5=MED':2,'4=ICU':1},{rows:1,note:'contents not shown'},'12']));   // 0.42 H2: fixtura cu id-uri; H3: codul rezolvat langa id
    var _a6l=_a6();_a6l.tbl_hai_res[0].i_mo='Interne Secret';
    t('mdb_shape: un nume de sectie ajuns intr-un camp codificat opreste unealta (nu iese)', JSON.stringify(_a6ms.shapeReport(ctx,_a6l)), '{"leak":1}');
  }
  console.log('\n── 0.42 (H3): codul IR la markerii PPS, mdb_shape cu codul rezolvat, demo-ul cu origin CURR ──');
  {
    // IR = „Intermediate or Resistant (non-susceptible, old classification)” (tbl_hai_res_ir_sir1, 6): la -NS nesensibil (numarator si
    // numitor), la markerii pe R ambiguu (in afara amandurora, numarat in avertisment); U in afara peste tot
    var _ir3=[_irM('STAAUR','OXA','IR','GLY','IR'),_irM('ENCFAE','GLY','IR'),_irM('ESCCOL','C3G','IR','CAR','IR'),_irM('PSEAER','CAR','IR'),_irM('ACIBAU','CAR','IR'),
      _irM('STAAUR','OXA','U','GLY','U'),_irM('ENCFAI','GLY','U'),_irM('KLEPNE','C3G','U','CAR','U'),_irM('PSEAER','CAR','U'),_irM('ACIBAU','CAR','U')];
    var _mk3=ctx.ppsMarkerCounts({resistance:_ir3});
    t('IR la fiecare marker (si U la fiecare): -NS numara IR, markerii pe R il lasa in afara (irOut), U nu intra nicaieri',
      ['mrsa','vrsa','vre','c3g','carEbl','carPae','carAci'].map(function(k){return k+' '+_mk3[k].pos+'/'+_mk3[k].n+(_mk3[k].irOut?' irOut '+_mk3[k].irOut:'')}).join(', '),
      'mrsa 0/0 irOut 1, vrsa 0/0 irOut 1, vre 0/0 irOut 1, c3g 1/1, carEbl 1/1, carPae 1/1, carAci 1/1');
    t('avertismentele IR (en / ro), unul pe marker pe R', ctx.ppsMarkerIrNotes(_mk3,true).concat(ctx.ppsMarkerIrNotes(_mk3,false)).join(' | '),
      '1 isolate with IR at MRSA: IR (intermediate or resistant, old classification) cannot be read as R, so it is left out of the numerator and the denominator. | '+
      '1 isolate with IR at VRSA: IR (intermediate or resistant, old classification) cannot be read as R, so it is left out of the numerator and the denominator. | '+
      '1 isolate with IR at VRE: IR (intermediate or resistant, old classification) cannot be read as R, so it is left out of the numerator and the denominator. | '+
      '1 izolat cu IR la MRSA: IR (intermediar sau rezistent, clasificarea veche) nu se poate citi ca R, deci nu intra nici la numarator, nici la numitor. | '+
      '1 izolat cu IR la VRSA: IR (intermediar sau rezistent, clasificarea veche) nu se poate citi ca R, deci nu intra nici la numarator, nici la numitor. | '+
      '1 izolat cu IR la VRE: IR (intermediar sau rezistent, clasificarea veche) nu se poate citi ca R, deci nu intra nici la numarator, nici la numitor.');
    t('plural si fara IR: niciun avertisment, iar randul nu primeste irOut', [ctx.ppsMarkerIrNotes(ctx.ppsMarkerCounts({resistance:[_irM('STAAUR','OXA','IR'),_irM('STAAUR','OXA','IR')]}),true)[0].slice(0,26),ctx.ppsMarkerIrNotes(_mk,true).length,JSON.stringify(_mk.mrsa)].join(' | '), '2 isolates with IR at MRSA | 0 | {"n":2,"pos":1}');
    t('cel mai putin sensibil cu IR: I + IR = IR (la MRSA in afara), IR + R = R (MRSA), S + IR = IR (la CAR-NS pozitiv)',
      [JSON.stringify(ctx.ppsMarkerCounts({resistance:[_irM('STAAUR','OXA','I','OXA','IR')]}).mrsa),JSON.stringify(ctx.ppsMarkerCounts({resistance:[_irM('STAAUR','OXA','IR','OXA','R')]}).mrsa),JSON.stringify(ctx.ppsMarkerCounts({resistance:[_irM('KLEPNE','CAR','S','CAR','IR')]}).carEbl)].join(' '),
      '{"n":0,"pos":0,"irOut":1} {"n":1,"pos":1} {"n":1,"pos":1}');
    // prin adaptor: ir_sir1 = 6 (IR), 5 (U)
    var _ids3=[[1,116,'OXA',6],[2,79,'CAR',6],[3,103,'CAR',5]].map(function(r){return {p_id:r[0],i_site:18,i_mo:r[1],ir_ab1:r[2],ir_sir1:r[3],ir_pdr:2}});
    var _m3=ctx.ppsMarkerCounts(ctx.helicwinIR(_tb2(_ids3),null,{}));
    t('IR cu id-uri: 6 = IR, 5 = U, prin adaptor', [JSON.stringify(_m3.mrsa),JSON.stringify(_m3.carEbl),JSON.stringify(_m3.carPae)].join(' '), '{"n":0,"pos":0,"irOut":1} {"n":1,"pos":1} {"n":0,"pos":0}');
    var _p3=fs.readFileSync(SRC+'pps.js','utf8').replace(/\n\/\/ +/g,' ');
    t('Word II.6 si „Detalii ECDC” scriu avertismentele IR; clauzele protocolului si descrierea HelicsWin in comentariu',
      [(_p3.match(/ppsMarkerIrNotes\(_mk,isEN\)/g)||[]).length,_p3.indexOf('previously for ‘intermediate susceptibility’')>0,_p3.indexOf('SIR: S=susceptible, standard, I=susceptible, increased exp, R=resistant, U=unk')>0,_p3.indexOf('„Intermediate or Resistant (non-susceptible, old classification)”')>0].join(','), '2,true,true,true');
    // mdb_shape: pe fiecare studiu ppsMarkerCounts si avertismentele IR
    var _a3=_a6();_a3.tbl_hai_res[0].ir_sir1=6;var _r3=JSON.parse(require(path.join(__dirname,'eu-tools','mdb_shape.js')).shapeReport(ctx,_a3).text);
    t('mdb_shape: markerii si avertismentele IR pe fiecare studiu; codul rezolvat langa id (i_mo, ir_sir1, i_id, w_conspec, h_type)',
      JSON.stringify([_r3.studies.map(function(x){return x.year+':'+x.ir.markerCounts.mrsa.n+'/'+(x.ir.markerCounts.mrsa.irOut||0)+'/'+x.ir.irNotes.length}),_r3.codedFields['tbl_hai_res.ir_sir1'],_r3.codedFields['tbl_hai.i_id'],_r3.codedFields['tbl_pats.w_conspec'],_r3.codedFields['tbl_hosp_data.h_type']]),
      JSON.stringify([['2025:0/1/1','2026:0/0/0'],{'6=IR':1,'2=S':1},{'4=Y':2},{'2=SURGEN':5,'20=SURURO':5},{'17=TERT':2}]));
    var _a3b=_a6();_a3b.tbl_hai_res[0].i_mo=999;
    t('mdb_shape: un id care nu e in lista apare „id=?”', JSON.stringify(JSON.parse(require(path.join(__dirname,'eu-tools','mdb_shape.js')).shapeReport(ctx,_a3b).text).codedFields['tbl_hai_res.i_mo']), '{"999=?":1,"79=KLEPNE":1}');
    // demo-ul englezesc: originea pe codurile protocolului
    t('demo-ul englezesc: origin = CURR (codul protocolului; pana la H3 „HAI”), pe toate cele 9 IAAM', _irEn2.ir.hais.map(function(h){return h.origin}).filter(function(o,i,l){return l.indexOf(o)===i}).join(',')+' '+_irEn2.ir.hais.length, 'CURR 9');
    var _doc3=fs.readFileSync(path.join(__dirname,'..','docs','PPS_IR_SCHEMA.md'),'utf8');
    t('docs/PPS_IR_SCHEMA.md: regula IR la markeri', /IR at a -NS marker[^\n]*counts as non-susceptible/.test(_doc3)&&/R markers[^\n]*left out/.test(_doc3), true);
  }
  {
    console.log('\n── 0.39 T2: autoritatea de sanatate publica in textele romanesti (phDir; D1 „Sanatate publica”) ──');
    var _t2=function(lang,prof){var oL=ctx.CFG.lang,oP=ctx.CFG.country_profile;ctx.CFG.lang=lang;ctx.CFG.country_profile=prof||undefined;
      try{return ['n','a','l'].map(function(f){return vm.runInContext("phDir('"+f+"')",ctx)}).join(' | ')}finally{ctx.CFG.lang=oL;ctx.CFG.country_profile=oP}};
    t('phDir, cele trei forme in romana (baza / genitiv / eticheta), fara profil: formele editiei', _t2('ro'),
      ('autoritatea de sanatate publica | autoritatii de sanatate publica | Sanatate publica'));
    t('phDir in engleza: aceeasi forma ca publicHealthDir', _t2('en'), ('Public Health | Public Health | Public Health'));
    t('phDir cu profil completat: toate formele = valoarea profilului',
      _t2('ro',{'authorities.publicHealthDir':'GGD'}), ('GGD | GGD | GGD'));
    t('phDir cu profil fara autoritate: formele editiei', _t2('ro',{'meta.country':'NL'}), ('autoritatea de sanatate publica | autoritatii de sanatate publica | Sanatate publica'));
    // Niciun „DSP” literal in afara ramurilor englezesti, in afara locurilor declarate (cu motivul). Un loc nou pica testul.
    var _acn=require(path.join(__dirname,'eu-tools','node_modules','acorn')),_awk=require(path.join(__dirname,'eu-tools','node_modules','acorn-walk'));
    var _T2OK=[
      ['country/eu.js',/^DSP$/,'glossaryRemove'],['benchmarks.js',/^DSP$/,'intrarea de glosar (scoasa din editia EU)'],
      ['xdr.js',/^Data raportarii initiale la DSP$/,'XDR_REG_HEADER, forma oficiala; la export xdrRegHeaderRo() pune phDir pe pozitia 1'],
      ['autocontrol.js',/^DSP$/,'antetul CSV al probelor (impAutoCSV recunoaste coloana dupa „dsp”: format de date, nu interfata)'],
      ['aes.js',/Lista lunara pentru DSP|Transmisa la DSP la|transmite<\/strong> anual fisa asta la DSP/,'ramura cu regulile RO (_aesEu() fals)'],
      ['icd.js',/ce se trimite la DSP|medicul epidemiolog din DSP|Incadrarea se valideaza de catre medicul epidemiolog din DSP/,'ramura cu metodologia nationala (_icdEcdc() fals)'],
      ['ajutor.js',/./,'FAQ-ul ICD cu metodologia nationala (methods.cdi) si notele din istoricul versiunilor'],
      ['calendar.js',/./,'sabloanele romanesti (OMS_RAPORTARI) si butonul lor (methods.reportingTemplates)'],
      ['config.js',/Instructiunea 6\.226\/2024/,'nota codurilor de deseuri, ascunsa de methods.wasteNationalNotes'],
      ['audituri.js',/transmis la DSP\/autoritatea sanitara|Notificare DSP in max 24-48h|^DSP$/,'itemii de audit: textul salvat ramane, afisarea trece prin _audItemText (T4b); „DSP” = comparatia din mapper']
    ];
    var _t2left=[];
    fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'&&f!=='manual_eu.js'}).map(function(f){return f}).concat(['country/eu.js']).forEach(function(f){
      var src=fs.readFileSync(SRC+f,'utf8').replace(/<\/script>[\s\S]*$/,''),ast;   // init.js se termina cu </script></body> (din v14.0)
     try{ast=_acn.parse(src,{ecmaVersion:'latest',locations:true})}catch(e){_t2left.push(f+': parse');return}
      var en=[];_awk.full(ast,function(n){if(n.type==='ConditionalExpression'){var x=src.slice(n.test.start,n.test.end).trim();if(/^\(?\s*(isEN|E|_E|en|CFG\.lang\s*===?\s*'en')\s*\)?$/.test(x))en.push([n.consequent.start,n.consequent.end])}});
      _awk.full(ast,function(n){var v=null;if(n.type==='Literal'&&typeof n.value==='string')v=n.value;else if(n.type==='TemplateElement')v=n.value.cooked;
        if(v==null||!/\bDSP\b/.test(v)||en.some(function(r){return n.start>=r[0]&&n.start<r[1]}))return;
        if(_T2OK.some(function(o){return o[0]===f&&o[1].test(v)}))return;_t2left.push(f+':'+n.loc.start.line)})});
    t('niciun „DSP” literal in ramurile romanesti, in afara locurilor declarate (regulile RO, antetul CSV, sabloanele RO, XDR_REG_HEADER, itemii de audit prin _audItemText)', _t2left.join(' ')||'niciunul','niciunul');
    var _x2=fs.readFileSync(SRC+'xdr.js','utf8');
    t('registrul XDR in romana: antetul vine din xdrRegHeaderRo() la ambele exporturi', (_x2.match(/\[CFG\.lang==='en'\?xdrRegHeaderEn\(\):xdrRegHeaderRo\(\)\]/g)||[]).length+' '+/function xdrRegHeaderRo\(\)\{var h=XDR_REG_HEADER\.slice\(\);h\[1\]='Data raportarii initiale la '\+phDir\('n'\)/.test(_x2), '2 true');
  }
  {
    console.log('\n── 0.39 T3: APCI (D2-a) — scos din glosarul editiei EU, readus de profilul RO; HII si referintele dupa _apciOn() ──');
    var _au3=fs.readFileSync(SRC+'audituri.js','utf8');
    var _t3=function(ed,prof,lang){var c={console:console,CFG:{lang:lang||'en',sections:[]},A:{year:2026},window:null,document:{addEventListener:function(){},getElementById:function(){return null},querySelector:function(){return null},querySelectorAll:function(){return []}},localStorage:{getItem:function(){return null},setItem:function(){},removeItem:function(){}},navigator:{},setTimeout:setTimeout,clearTimeout:clearTimeout,addEventListener:function(){}};
      c.window=c;vm.createContext(c);
      ['country/eu.js','core.js','sync.js','benchmarks.js','config.js','profile.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      vm.runInContext('var _AUD_REF_EN={};'+_cutF(_au3,'_audRef'),c);
      if(prof||ed==='ro'){c.CFG.country_profile=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;vm.runInContext('_profileRefresh()',c)}
      return vm.runInContext("var h=ABBREVIATIONS.filter(function(a){return a.abbr==='HII'})[0];[_apciOn(),/APCI\\/Saving Lives/.test(h.full),/APCI\\/Saving Lives/.test(h.fullEn),/citeaza sursa „Saving Lives”/.test(h.full)&&/cite the source “Saving Lives”/.test(h.fullEn),_audRef('APCI/Saving Lives')].join('|')",c)};
    t('editia EU fara profil: APCI scos din glosar, HII cita „Saving Lives” (RO si EN), referinta itemilor HII „Saving Lives” (engleza)', _t3('eu',0,'en'), 'false|false|false|true|Saving Lives');
    t('… si in romana', _t3('eu',0,'ro'), 'false|false|false|true|Saving Lives');
    t('editia EU cu profiles/RO.json: APCI revine, HII si referintele revin la „APCI/Saving Lives”', _t3('eu',1,'ro')+' / '+_t3('eu',1,'en'), 'true|true|true|false|APCI/Saving Lives / true|true|true|false|APCI/Saving Lives');
        t('intrarea HII a editiei (_ABBR_EDITION) nu se atinge (copia o schimba), ca profilul s-o poata readuce', /'„APCI\/Saving Lives”'|„APCI\/Saving Lives”/.test(fs.readFileSync(SRC+'benchmarks.js','utf8'))+' '+/Object\.assign\(\{\},a,\{full:/.test(fs.readFileSync(SRC+'benchmarks.js','utf8')), 'true true');
  }
  {
    console.log('\n── 0.39 T4a: numele aplicatiei (COUNTRY.app.name / shortName / dataFileName), in ambele ramuri ──');
    var _r4=fs.readFileSync(SRC+'rapoarte.js','utf8'),_aj4=fs.readFileSync(SRC+'ajutor.js','utf8'),_wz4=fs.readFileSync(SRC+'wizard.js','utf8'),
        _hp4=fs.readFileSync(SRC+'helpers.js','utf8'),_sy4=fs.readFileSync(SRC+'sync.js','utf8');
    t('subsolul Word: ambele ramuri citesc COUNTRY.app.name',
      [/wTR\(isEN\?'Generated with '\+COUNTRY\.app\.name\+' \\u00B7 Developed by[^']*':'Generat cu '\+COUNTRY\.app\.name\+' \\u00B7 Dezvoltat de/.test(_r4),/CPIAAM Manager/.test(_r4)].join(','),'true,false');
    t('Ajutorul: fisierul de sincronizare din COUNTRY.app.dataFileName si in ramura romana; wizard-ul din COUNTRY.app.name',
      [(_aj4.match(/<strong>'\+esc\(COUNTRY\.app\.dataFileName\)\+' <span class="ghid-badge ghid-badge-live">live<\/span>/g)||[]).length,/CPIAAM_data/.test(_aj4),
       /lucrul cu '\+esc\(COUNTRY\.app\.name\)\+'\.<\/p>'/.test(_wz4),/CPIAAM Manager/.test(_wz4)].join(','),'2,false,true,false');
    var _bk4=function(lang){var o=ctx.CFG.lang;ctx.CFG.lang=lang;var msg='';var oa=ctx.alert;ctx.alert=function(m){msg=m};
      try{vm.runInContext("errAlert(new Error('Unexpected token < in JSON'),'Import esuat','Import failed')",ctx)}finally{ctx.CFG.lang=o;ctx.alert=oa}
      return (msg.match(/(backup [^ ]+( Manager)? valid|valid [^ ]+( Manager)? backup)/)||[''])[0]};
    t('mesajul unui backup invalid si eroarea fisierului de sincronizare: COUNTRY.app.shortName',
      [_bk4('ro'),_bk4('en'),/'nu este un obiect JSON '\+COUNTRY\.app\.shortName\+' valid'/.test(_sy4),/JSON CPIAAM|CPIAAM JSON|backup CPIAAM|CPIAAM backup/.test(_hp4+_sy4)].join(' | '),
      (('backup IPC Manager valid | valid IPC Manager backup'))+' | true | false');
  }
  {
    console.log('\n── 0.39 T4b: numele echipei (COUNTRY.app.teamName / teamNameGen / teamNameShort, D4-a) si itemii de audit prin _audItemText ──');
    var mk4b=function(ed,lang){var c={console,A:{year:2026},localStorage:{getItem(){return null},setItem(){},removeItem(){}},sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},
      document:{getElementById(){return null},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},readyState:'complete'},navigator:{},crypto:require('crypto').webcrypto,location:{host:'',href:''},setTimeout,clearTimeout,setInterval(){},addEventListener(){}};
      c.window=c;vm.createContext(c);
      ['country/eu.js','core.js','sync.js','benchmarks.js','config.js','profile.js','data_lang.js','helpers.js','data_atb.js','raport_micro.js','xdr.js','focare.js','calendar.js','ai.js','audituri.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      vm.runInContext('CFG.lang='+JSON.stringify(lang),c);if(ed==='ro'){c.CFG.country_profile=JSON.parse(JSON.stringify(RO_PROFILE));vm.runInContext('_profileRefresh();_curRefresh()',c)}return c};
    var _f4b="[COUNTRY.app.teamName,COUNTRY.app.teamNameGen,COUNTRY.app.teamNameShort,_team('s','up'),_team('n','cap'),_teamAl(),_teamBy(),roleName('coordinator')].join(' | ')";
    // 0.40 M7: editia RO a iesit; editia EU + RO.json citeste echipa din profil (cpv team.*), COUNTRY.app ramane al editiei
    var _f4p=_f4b.replace('COUNTRY.app.teamName,COUNTRY.app.teamNameGen,COUNTRY.app.teamNameShort',"cpv('team.name'),cpv('team.nameGen'),cpv('team.nameShort')");
    t('editia EU + RO.json: „CPIAAM” in toate formele (profilul, ca fosta editie RO), deci textul romanesc ramane byte cu byte',
      [vm.runInContext(_f4p,mk4b('ro','ro')),vm.runInContext(_f4p,mk4b('ro','en'))].join(' / '),
      'CPIAAM | CPIAAM | CPIAAM | CPIAAM | CPIAAM | CPIAAM | CPIAAM | Coordonator CPIAAM / CPIAAM | CPIAAM | CPIAAM | CPIAAM | CPIAAM | CPIAAM | CPIAAM | IPC lead');
    t('editia EU in romana: echipa de prevenire a infectiilor / echipei … / echipa PCI; ROLE_MAP prin forma scurta', vm.runInContext(_f4b,mk4b('eu','ro')),
      'echipa de prevenire a infectiilor | echipei de prevenire a infectiilor | echipa PCI | ECHIPA PCI | Echipa de prevenire a infectiilor | al echipei de prevenire a infectiilor | de echipa PCI | Coordonator echipa PCI');
    t('editia EU in engleza: „IPC team” in toate trei (rolul ramane „IPC lead”, ROLE_MAP_EN)', vm.runInContext("[COUNTRY.app.teamName,COUNTRY.app.teamNameGen,COUNTRY.app.teamNameShort,roleName('coordinator')].join(' | ')",mk4b('eu','en')),
      'IPC team | IPC team | IPC team | IPC lead');
    t('titlurile documentelor (_teamTag): cu RO.json „Raport Anual CPIAAM”, fara profil „Raport Anual” (ca manualul si numele fisierelor)',
      ['Raport Anual'+vm.runInContext('_teamTag()',mk4b('ro','ro')),'Raport Anual'+vm.runInContext('_teamTag()',mk4b('eu','ro')),/<h3>Raport Anual'\+esc\(_teamTag\(\)\)\+'<\/h3>/.test(fs.readFileSync(SRC+'rapoarte.js','utf8'))].join(' | '), 'Raport Anual CPIAAM | Raport Anual | true');
    // Itemii: text_ro din sabloane nu se schimba (rankFailingAuditItems grupeaza pe el; auditurile salvate il poarta). Suma de control a
    // tuturor text_ro din AUDIT_ITEMS / HII_ITEMS / IGM_KNOWLEDGE, pe fiecare editie, e cea dinainte de T4b (b824d54).
    var _txt4b="JSON.stringify([AUDIT_ITEMS,HII_ITEMS,IGM_KNOWLEDGE].map(function(o){var a=[];(Array.isArray(o)?[o]:Object.keys(o).map(function(k){return o[k]})).forEach(function(l){(l||[]).forEach(function(it){a.push(it.text_ro)})});return a}))";
    var _md4b=function(c){return require('crypto').createHash('md5').update(vm.runInContext(_txt4b,c)).digest('hex')};
    // 23.12.2026 (decizia userului): doua intrebari corectate dupa sursa (testul biologic, antibioticoprofilaxia). Cu ele puse la loc, suma e cea veche:
    // niciun alt text nu s-a schimbat.
    var _old4b=function(c){return require('crypto').createHash('md5').update(vm.runInContext(_txt4b,c).replace('Controlul biologic se efectueaza zilnic, la prima sarja','Controlul biologic se efectueaza saptamanal').replace('Antibioticoprofilaxia administrata in cele 120 de minute dinaintea inciziei','Antibioticoprofilaxia administrata in intervalul corect (30-60 min)')).digest('hex')};
    t('text_ro al sabloanelor de audit (suma de control, editia '+ED+'): doar cele doua intrebari corectate la 23.12.2026', _md4b(mk4b(ED,'ro'))+' '+_old4b(mk4b(ED,'ro')), '27f768905cb7506727e46364bbc35017 58693c77cfac99191d23e6810ca5b90c');
    t('cele doua intrebari corectate, si in engleza', vm.runInContext("[AUDIT_ITEMS.sterilizare,AUDIT_ITEMS.preoperator].map(function(l){return l.filter(function(i){return /first load|120 minutes/.test(i.text_en)}).map(function(i){return i.text_en}).join()}).join(' | ')",mk4b(ED,'en')), 'Biological control is performed daily, in the first load | Antibiotic prophylaxis given within the 120 minutes before incision');
    var _map4b="var o=[],n=0,cpd=0;[AUDIT_ITEMS,HII_ITEMS,IGM_KNOWLEDGE].forEach(function(x){(Array.isArray(x)?[x]:Object.keys(x).map(function(k){return x[k]})).forEach(function(l){(l||[]).forEach(function(it){n++;var m=_audItemText(it,CFG.lang==='en');"+
      "var base=CFG.lang==='en'?(it.text_en||it.text_ro):it.text_ro;if(m!==base)o.push(m);if(CFG.lang!=='en'&&/\\b(CPIAAM|DSP)\\b/.test(m))cpd++})})});[n>200,o.length,cpd].join(' ')+(o.length?'\\n'+o.join('\\n'):'')";
    t('_audItemText in editia EU + RO.json (romana): CPIAAM / DSP raman (8 itemi); un singur item schimbat, numele aplicatiei (fosta editie RO: 0 si 10)', vm.runInContext(_map4b,mk4b('ro','ro')),
      'true 1 8\nRegistru vaccinal personal exista (fizic sau electronic, separat de IPC Manager)');
    t('_audItemText in engleza: text_en, ca pana la T4b (cu RO.json si fara profil)', vm.runInContext(_map4b,mk4b('ro','en'))+' / '+vm.runInContext(_map4b,mk4b('eu','en')), 'true 0 0 / true 0 0');
    t('_audItemText in editia EU (romana): cele 9 itemi cu CPIAAM / DSP, forma dupa locul din fraza; niciun CPIAAM / DSP ramas', vm.runInContext(_map4b,mk4b('eu','ro')),
      'true 9 0\nComitetul echipei de prevenire a infectiilor se intruneste trimestrial sau la nevoie, cu PV semnat si arhivat\n'+
      'Coordonator echipa PCI cu fisa postului clara si timp alocat IPC documentat\nStructura echipei de prevenire a infectiilor este prevazuta in ROF si in organigrama unitatii\n'+
      'Raport Anual al echipei de prevenire a infectiilor aprobat de Comitetul Director si transmis la autoritatea de sanatate publica\n'+
      'Registru vaccinal personal exista (fizic sau electronic, separat de IPC Manager)\nRegistrul este tinut de medicina muncii, iar echipa de prevenire a infectiilor primeste doar date agregate\n'+
      'Notificare autoritatii de sanatate publica in max 24-48h prevazuta in procedura\nFisele ajung la echipa de prevenire a infectiilor in termenul stabilit\n'+
      'Indicatorii calculati sunt folositi in obiectivele anuale ale echipei de prevenire a infectiilor');
    var _c4p=mk4b('eu','ro');_c4p.CFG.country_profile=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;vm.runInContext('_profileRefresh()',_c4p);
    t('cu profiles/RO.json: autoritatea si echipa din profil („DSP”, „CPIAAM”; 0.40 M3), deci textul editiei RO', vm.runInContext("_audItemText({text_ro:'Notificare DSP in max 24-48h prevazuta in procedura'},false)+' | '+_audItemText({text_ro:'Raport Anual CPIAAM aprobat de Comitetul Director si transmis la DSP/autoritatea sanitara'},false)",_c4p),
      'Notificare DSP in max 24-48h prevazuta in procedura | Raport Anual CPIAAM aprobat de Comitetul Director si transmis la DSP/autoritatea sanitara');
    t('cuvant intreg: „SPIAAM/CPIAAMX” si „DSPX” nu se ating', vm.runInContext("_audItemText({text_ro:'CPIAAMX DSPX'},false)",mk4b('eu','ro')), 'CPIAAMX DSPX');
    var _au4b=fs.readFileSync(SRC+'audituri.js','utf8'),_an4b=fs.readFileSync(SRC+'analysis.js','utf8');
    t('cele 7 locuri de afisare trec prin _audItemText; nicio citire directa text_en||text_ro ramasa',
      [(_au4b.match(/_audItemText\(/g)||[]).length-(_au4b.match(/function _audItemText\(/g)||[]).length,(_au4b.match(/text_en\|\|(it|k)\.text_ro\):(it|k)\.text_ro/g)||[]).length].join(' '), '7 0');
    var _c4r=mk4b('eu','ro');vm.runInContext(_cutF(_an4b,'rankFailingAuditItems'),_c4r);
    t('rankFailingAuditItems: gruparea pe text_ro salvat, eticheta prin _audItemText (editia EU in romana)',
      vm.runInContext("var it={text_ro:'Fisele ajung la CPIAAM in termenul stabilit',result:'NC'};var r=rankFailingAuditItems([{items:[it]},{items:[Object.assign({},it)]}]);r.length+' | '+r[0].item+' | '+r[0].nc+'/'+r[0].total",_c4r),
      '1 | Fisele ajung la echipa de prevenire a infectiilor in termenul stabilit | 2/2');
    // Niciun „CPIAAM” literal in ramurile romanesti, in afara locurilor declarate (cu motivul). Un loc nou pica testul.
    var _T4OK=[
      ['country/eu.js',/^CPIAAM$/,'glossaryRemove'],['benchmarks.js',/^CPIAAM$/,'intrarea de glosar (scoasa din editia EU)'],
      ['aes.js',/./,'ramura cu regulile RO (_aesEu() fals), verificat pe AST la T4b'],
      ['ajutor.js',/./,'istoricul versiunilor si FAQ-ul AES cu regulile RO (_aesEu() fals)'],
      ['audituri.js',/^(Comitetul CPIAAM|Coordonator CPIAAM|Structura CPIAAM|Raport Anual CPIAAM|Registru vaccinal personal|Registrul este tinut de medicina muncii, iar CPIAAM|Fisele ajung la CPIAAM|Indicatorii calculati sunt folositi)|^CPIAAM Manage(r|ment)$/,'text_ro al itemilor (afisat prin _audItemText) si mapper-ul'],
      ['biocide_ghid.js',/./,'ghidul de biocide, ascuns in editia EU (B7, varianta BPR dupa 1.0)'],
      ['calendar.js',/^Registru IAAM sectii → CPIAAM$|^Intern CPIAAM$/,'sabloanele romanesti (OMS_RAPORTARI)'],
      ['data_lang.js',/^(PV CPIAAM|Generat cu CPIAAM Manager|Minutes CPIAAM|Generated with CPIAAM Manager)$/,'cheile rap_pv / w_generat_cu, necitite de niciun modul'],
      ['helpers.js',/^CPIAAM$/,'_teamIsCpiaam: comparatia cu termenul'],['iaam.js',/^SPIAAM\/CPIAAM$/,'ramura editiei RO a comparatiei'],
      ['rapoarte.js',/genPVCPIAAM|^Compartimentul de Prevenire a Infectiilor Asociate Asistentei Medicale \(CPIAAM\)$/,'numele functiei; ramura editiei RO a comparatiei'],
      // planul anual si dosarul: numele intreg al compartimentului, scris doar cu _teamIsCpiaam(); fara profil, test_pure.js verifica documentul intreg
      ['plan_doc.js',/^(Compartimentul de Prevenire a Infecțiilor Asociate Asistenței Medicale|Healthcare-associated infection prevention department) \(CPIAAM\)$/,'ramura _teamIsCpiaam()'],
      ['dosar_doc.js',/^(Compartimentul de Prevenire a Infecțiilor Asociate Asistenței Medicale|Healthcare-associated infection prevention department) \(CPIAAM\)$/,'ramura _teamIsCpiaam()']
    ];
    var _t4left=[];
    fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'&&f!=='manual_eu.js'}).concat(['country/eu.js']).forEach(function(f){
      var src=fs.readFileSync(SRC+f,'utf8').replace(/<\/script>[\s\S]*$/,''),ast;
      try{ast=_acn.parse(src,{ecmaVersion:'latest',locations:true})}catch(e){_t4left.push(f+': parse');return}
      var en=[];_awk.full(ast,function(n){if(n.type==='ConditionalExpression'){var x=src.slice(n.test.start,n.test.end).trim();if(/^\(?\s*(isEN|E|_E|en|CFG\.lang\s*===?\s*'en')\s*\)?$/.test(x))en.push([n.consequent.start,n.consequent.end])}});
      _awk.full(ast,function(n){var v=null;if(n.type==='Literal'&&typeof n.value==='string')v=n.value;else if(n.type==='TemplateElement')v=n.value.cooked;
        if(v==null||!/CPIAAM/.test(v)||en.some(function(r){return n.start>=r[0]&&n.start<r[1]}))return;
        if(/^\[CPIAAM( Sync)?\]/.test(v))return;   // mesajele din consola (prefixul de jurnal, nu interfata)
        if(_T4OK.some(function(o){return o[0]===f&&o[1].test(v)}))return;_t4left.push(f+':'+n.loc.start.line)})});
    t('niciun „CPIAAM” literal in ramurile romanesti, in afara locurilor declarate (regulile RO, sabloanele RO, itemii prin mapper, consola)', _t4left.join(' ')||'niciunul','niciunul');
    var _cp4b=fs.readFileSync(SRC+'config_page.js','utf8');
    t('Suprafete ATP/UV (editia EU): fara „ca in CPIAAM 14.19” in ambele limbi', /CPIAAM 14\.19/.test(_cp4b)+' '+/'Bifat \(implicit\): treapta „atentie” se numara la neconforme\./.test(_cp4b)+' '+/'Ticked \(default\): a trace counts as non-compliant\./.test(_cp4b), 'false true true');
  }
  {
    console.log('\n── 0.39 T5: ordinele si acreditarea in textul romanesc prin _roTerm (tiparul MAN_IF) ──');
    var _p5=function(c){c.CFG.country_profile=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;vm.runInContext('_profileRefresh()',c);return c};
    var _e5="[_roTerm('regulations.wasteOrder','OMS 1226/2012','Ord. MS 1226/2012'),_roTerm('regulations.mainOrder','OMS 1101/2016','Ord. 1101/2016'),cpv('authorities.accreditation'),_roTermOn('regulations.mainOrder','OMS 1101/2016')].join(' | ')";
    t('_roTerm in editia EU + RO.json: textul romanesc vechi, byte cu byte (ambele limbi)', vm.runInContext(_e5,mk4b('ro','ro'))+' / '+vm.runInContext(_e5,mk4b('ro','en')),
      'Ord. MS 1226/2012 | Ord. 1101/2016 | ANMCS | true / Ord. MS 1226/2012 | Ord. 1101/2016 | ANMCS | true');
    t('_roTerm in editia EU fara profil: getter-ul dupa limba', vm.runInContext(_e5,mk4b('eu','ro'))+' / '+vm.runInContext(_e5,mk4b('eu','en')),
      'Directiva 2008/98/CE | ghidurile nationale de prevenire a infectiilor | organismul de acreditare | false / Directive 2008/98/EC | national IPC guidelines | accreditation body | false');
    t('_roTerm cu un profil cu alta valoare: valoarea profilului', vm.runInContext("CFG.country_profile={'meta.country':'NL','regulations.wasteOrder':'Afvalbeheer WIP'};_profileRefresh();"+_e5,mk4b('eu','ro')),
      'Afvalbeheer WIP | ghidurile nationale de prevenire a infectiilor | organismul de acreditare | false');
    var _cf5="_Mf('Vor fi adaugate {n} tipuri standard de recipiente {wr}',{n:3,wo:cpv('regulations.wasteOrder'),wr:_roTermOn('regulations.wasteOrder','OMS 1226/2012')?'conform Ord. MS 1226/2012':'in conformitate cu '+cpv('regulations.wasteOrder')})";
    t('confirmarea catalogului de recipiente: cu RO.json textul vechi in ambele limbi (cheia MSG_EN mutata pe {wr}; T5b: legatura „in conformitate cu”), fara profil dupa limba',
      [vm.runInContext(_cf5,mk4b('ro','ro')),vm.runInContext(_cf5,mk4b('ro','en')),vm.runInContext(_cf5,mk4b('eu','ro')),vm.runInContext(_cf5,mk4b('eu','en'))].join(' | '),
      'Vor fi adaugate 3 tipuri standard de recipiente conform Ord. MS 1226/2012 | 3 standard container types will be added, per OMS 1226/2012 | '+
      'Vor fi adaugate 3 tipuri standard de recipiente in conformitate cu Directiva 2008/98/CE | 3 standard container types will be added, per Directive 2008/98/EC');
    var _de5=fs.readFileSync(SRC+'deseuri.js','utf8'),_ra5=fs.readFileSync(SRC+'rapoarte.js','utf8'),_au5=fs.readFileSync(SRC+'audituri.js','utf8'),_do5=fs.readFileSync(SRC+'documente.js','utf8');
    t('locurile E4: deseuri 5, rapoarte 2 (acreditarea prin cpv, ordinul prin _roTerm), Word IGM, „Anexa 4” doar cu termenul RO',
      [(_de5.match(/_roTerm\('regulations\.wasteOrder','OMS 1226\/2012',|_roTermOn\('regulations\.wasteOrder','OMS 1226\/2012'\)/g)||[]).length,
       /Pentru arhivare, '\+esc\(cpv\('authorities\.accreditation'\)\)\+', '\+esc\(phDir\('n'\)\)/.test(_ra5),
       /semnaturi\. '\+\(_roTermOn\('regulations\.mainOrder','OMS 1101\/2016'\)\?'Conform Ord\. 1101\/2016':'In conformitate cu '\+esc\(cpv\('regulations\.mainOrder'\)\)\)\+' — Comitetul de Prevenire IAAM/.test(_ra5),
       /'Referinte: '\+_roTerm\('regulations\.mainOrder','OMS 1101\/2016','Ord\. MS 1101\/2016'\)\+', WHO Hand Hygiene 5 Moments, ECDC, '\+cpv\('authorities\.accreditation'\)/.test(_au5),
       /_roTermOn\('regulations\.mainOrder','OMS 1101\/2016'\)\?' \(atributie prevazuta in Anexa 4\)':''/.test(_do5)].join(' '), '5 true true true true');
    // Niciun act sau institutie romaneasca (tiparul ORD din natterms + ANMCS) literal in ramurile romanesti, in afara locurilor declarate.
    var _T5RE=/\bOrd\.|\bOMS \d{3,}|\b1101\/2016\b|\b1226\/2012\b|\bOrdinul\b|\bANMCS\b/;
    var _T5OK=[
      ['country/eu.js',/^ANMCS$/,'glossaryRemove'],
      ['aes.js',/./,'ramura cu regulile RO (_aesEu() fals), verificat pe AST la T5'],
      ['ai.js',/acreditare ANMCS|Acreditare ANMCS|aliniate cu OMS 1226\/2012/,'prompturile cu reperele romanesti (methods.aiNationalContext===\'ro\')'],
      ['ajutor.js',/./,'istoricul versiunilor, FAQ-ul AES (_aesEu() fals) si FAQ-ul ICD (methods.cdi national)'],
      ['audituri.js',/^(OMS 1101\/2016|OMS 1226\/2012|ANMCS|OMS 2016|Ord\. MS 1101\/2016)$/,'campul ref al itemilor (afisat prin _audRef; „OMS 2016” = ghidul OMS / WHO, nu un ordin) si argumentele _roTerm'],
      ['benchmarks.js',/^(Ord\. 1101\/2016 — indicatie documentata in FO|ANMCS — tinta conformitate autocontrol|Prag ANMCS — audituri IPC|ANMCS)$/,'sursele valorilor RO, scoase in editia EU (benchmarks: null), si intrarea de glosar'],
      ['biocide.js',/^, conform Ord\. 1761\/2021$/,'caseta sabloanelor de protocol: doar cu ghidul de biocide (methods.biocideGuide), T5b'],
      ['biocide_ghid.js',/./,'ghidul de biocide, ascuns in editia EU (B7)'],
      ['deseuri.js',/^(OMS 1226\/2012|Ord\. MS 1226\/2012|Ord\. 1226\/2012|conform Ord\. MS 1226\/2012|conform ord\. 1226\/2012)$/,'argumentele _roTerm / _roTermOn si textul vechi al editiei RO'],
      ['documente.js',/^OMS 1101\/2016$/,'argumentul _roTermOn'],
      ['icd.js',/^Ordinul cere <strong>toate<\/strong>/,'ramura cu metodologia nationala (_icdEcdc() fals)'],
      ['profile.js',/^Romania — (circuitul fisei din Ord\. 1101\/2016, Anexa 3|the form circuit of Order 1101\/2016, Annex 3|ghidul tiparibil de biocide \(scris pe Ord\. 1761\/2021\))$/,'etichetele valorilor nationale din sectiunea methods a schemei (0.40 M2): numesc Romania'],
      ['rapoarte.js',/^(OMS 1101\/2016|Ord\. 1101\/2016|Conform Ord\. 1101\/2016)$|conform Ord\. MS 1761\/2021/,'argumentele _roTerm; cardul ghidului de biocide (methods.biocideGuide===false in editia EU)'],
      // planul anual si dosarul: textele cu actul romanesc stau pe ramura _roTermOn (ro1 / ro2 / ro3); fara profil, test_pure.js verifica documentul intreg
      ['plan_date.js',/^OMS 1101\/2016$/,'argumentul _roTermOn'],
      ['plan_doc.js',/^OMS (1101\/2016|1226\/2012)$|^\*\*Laboratorul\*\* rămâne în program|^\*\*Zonele de risc\*\* au probe programate|^Scorul suprafeței adună|^Conținutul urmează Ordinul 1226\/2012|^The content follows Order 1226\/2012/,'argumentele _roTermOn si ramurile lor'],
      ['dosar_doc.js',/^OMS (1101\/2016|1226\/2012)$|^(precauțiunile standard din Ordinul|the standard precautions in Order) 1101\/2016; $|^Ordinul 1761\/2021(, | cere ustensile)|^(Ordinul|Order) 1101\/2016; $|^(Ordinul|Order) 1226\/2012, art\. 14–18|^Managerul spitalului, având în vedere Ordinul|^The hospital manager, having regard to Order/,'argumentele _roTermOn si ramurile lor']
    ];
    var _t5left=[];
    fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'&&f!=='manual_eu.js'}).concat(['country/eu.js']).forEach(function(f){
      var src=fs.readFileSync(SRC+f,'utf8').replace(/<\/script>[\s\S]*$/,''),ast;
      try{ast=_acn.parse(src,{ecmaVersion:'latest',locations:true})}catch(e){_t5left.push(f+': parse');return}
      var en=[];_awk.full(ast,function(n){if(n.type==='ConditionalExpression'){var x=src.slice(n.test.start,n.test.end).trim();if(/^\(?\s*(isEN|E|_E|en|CFG\.lang\s*===?\s*'en')\s*\)?$/.test(x))en.push([n.consequent.start,n.consequent.end])}});
      _awk.full(ast,function(n){var v=null;if(n.type==='Literal'&&typeof n.value==='string')v=n.value;else if(n.type==='TemplateElement')v=n.value.cooked;
        if(v==null||!_T5RE.test(v)||en.some(function(r){return n.start>=r[0]&&n.start<r[1]}))return;
        if(/^\[CPIAAM( Sync)?\]/.test(v))return;
        if(_T5OK.some(function(o){return o[0]===f&&o[1].test(v)}))return;_t5left.push(f+':'+n.loc.start.line)})});
    t('niciun ordin romanesc sau „ANMCS” literal in ramurile romanesti, in afara locurilor declarate', _t5left.join(' ')||'niciunul','niciunul');
  }
  {
    console.log('\n── 0.39 T5b: valoarea de tara se leaga cu „in conformitate cu” / „din”, nu cu „conform”; nota sabloanelor de biocid ──');
    // Regula: o valoare de tara e la nominativ; in fraza romaneasca se leaga doar cu prepozitii care cer acuzativul („in conformitate cu”,
    // „dupa”, „din”, „cu”), niciodata cu „conform” / „potrivit” (dativ). Cu termenul editiei RO ramane textul vechi (_roTermOn).
    var _srcAll5b=fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=='manual.js'&&f!=='manual_eu.js'}).map(function(f){
      return (fs.readFileSync(SRC+f,'utf8').match(/(?:[Cc]onform|[Pp]otrivit) '\+(?:esc\()?(?:cpv|phDir|_roTerm|profileOverride)\(/g)||[]).map(function(){return f})}).reduce(function(a,b){return a.concat(b)},[]);
    t('niciun „conform” / „potrivit” urmat direct de o valoare de tara (cpv, phDir, _roTerm)', _srcAll5b.join(' ')||'niciunul','niciunul');
    var _l5b="[ (_roTermOn('regulations.wasteOrder','OMS 1226/2012')?'conform Ord. MS 1226/2012':'in conformitate cu '+cpv('regulations.wasteOrder')), (_roTermOn('regulations.wasteOrder','OMS 1226/2012')?'Ord. 1226/2012':'din '+cpv('regulations.wasteOrder')), (_roTermOn('regulations.mainOrder','OMS 1101/2016')?'conform ':'in conformitate cu ')+cpv('regulations.mainOrder') ].join(' | ')";
    t('legatura in editia EU + RO.json: textul vechi', vm.runInContext(_l5b,mk4b('ro','ro')), 'conform Ord. MS 1226/2012 | Ord. 1226/2012 | conform OMS 1101/2016');
    t('legatura in editia EU (romana): „in conformitate cu” / „din”', vm.runInContext(_l5b,mk4b('eu','ro')),
      'in conformitate cu Directiva 2008/98/CE | din Directiva 2008/98/CE | in conformitate cu ghidurile nationale de prevenire a infectiilor');
    t('legatura in editia EU cu profiles/RO.json: textul vechi', vm.runInContext(_l5b,_p5(mk4b('eu','ro'))), 'conform Ord. MS 1226/2012 | Ord. 1226/2012 | conform OMS 1101/2016');
    var _bi5b=fs.readFileSync(SRC+'biocide.js','utf8');
    var _bt5b=function(ed){return vm.runInContext("'(clasificare dupa substanta activa'+((methodOf('biocideGuide')===false)?'':', conform Ord. 1761/2021')+')'",mk4b(ed,'ro'))};   // 0.40 M1: prin methodOf
    t('nota sabloanelor de protocol (biocide.js): cu RO.json byte cu byte, fara profil fara paranteza cu ordinul (methods.biocideGuide)',
      [_bt5b('ro'),_bt5b('eu'),_bi5b.indexOf("(clasificare dupa substanta activa'+((methodOf('biocideGuide')===false)?'':', conform Ord. 1761/2021')+'). Nu sunt asociate cu un brand specific.")>0].join(' | '),
      '(clasificare dupa substanta activa, conform Ord. 1761/2021) | (clasificare dupa substanta activa) | true');
  }
  {
    console.log('\n── 0.39 T6: numele metodelor de autocontrol (D3-a, ambele limbi si editii), „media UE/SEE”, mesajul Expunerilor fara filtru ──');
    var _db6=fs.readFileSync(SRC+'dashboard.js','utf8')+fs.readFileSync(SRC+'dash_situatia.js','utf8'),_ra6=fs.readFileSync(SRC+'rapoarte.js','utf8'),_cs6=fs.readFileSync(SRC+'consum_atb.js','utf8'),_ae6=fs.readFileSync(SRC+'aes.js','utf8');
    // dashboard 14.12.2026 (PLAN_DASH): randurile din panou au iesit; numele familiilor pe dashboard vin din „Autocontrol pe metode” (_acFamName(r.k))
    t('numele metodelor de autocontrol pe dashboard vin din _acFamName, nu alte etichete',
      [(_db6.match(/_acFamName\(k,E\)/g)||[]).length,/Bioluminescen|Fluorescen|Teste proteine \(/.test(_db6)].join(' '), '1 false');
    var _fn6=mk4b(ED,'ro');vm.runInContext(fs.readFileSync(SRC+'autocontrol.js','utf8'),_fn6,{filename:'autocontrol.js'});
    t('… numele, in ambele limbi', ['atp','prot','uv'].map(function(k){return vm.runInContext("_acFamName('"+k+"',false)+' / '+_acFamName('"+k+"',true)",_fn6)}).join(' | '),
      'Bioluminescenta ATP / ATP bioluminescence | Teste de proteine / Protein residue tests (colorimetric) | Verificari UV / UV checks');
    // 0.43 (T3): PV-ul anual nu mai are §2 propriu (corpul comun, §3 „Autocontrol”, ca trimestrialul), deci titlul cu cele patru metode e doar al Raportului Anual
    t('titlurile Autocontrolului spun cele patru metode (Raport Anual §2, coperta Analizei); Trimestrialul si PV-ul anual §3 „Autocontrol” / „Quality Control”; cardul Analizei',
      [(_ra6.match(/'2\. Quality Control \(microbiological, ATP, protein residue, UV\) ?':'2\. Autocontrol \(microbiologic, ATP, proteine, UV\) ?'/g)||[]).length,
       /'Microbiological, ATP, protein residue, UV — ':'Microbiologic, ATP, proteine, UV — '/.test(_ra6),/wH1\(isEN\?'3\. Quality Control':'3\. Autocontrol'\)/.test(_ra6),
       /'[^'\n]*(Microbiologic|Microbiological) \+ ATP \+ UV|'3\. Autocontrol Microbiologic'/.test(_ra6),
       /neconformitati detaliate; ATP, teste de proteine, UV\.<\/p>'/.test(_ra6)&&/detailed non-compliances; ATP, protein residue tests, UV\.<\/p>'/.test(_ra6)].join(' '), '1 true true false true');
    // 0.42 (E1, D6): legenda „media UE/SEE” a iesit odata cu marcajul; legenda tarii spune sectorul (ramane neinversat „EU/EEA media”)
    t('Consum: fara legenda „media UE/SEE” (marcajul a iesit, E1); randul tarii „sector spitalicesc” / „hospital sector”', /'EU\/EEA mean':'media UE\/SEE'/.test(_cs6)+' '+/EU\/EEA media/.test(_cs6)+' '+/\(E\?', hospital sector':', sector spitalicesc'\)/.test(_cs6), 'false false true');
    t('Expuneri: „cu filtrele selectate” doar cu un filtru activ, si in romana', /\(_fa\?'Nicio expunere inregistrata cu filtrele selectate\.':'Nicio expunere inregistrata\.'\)/.test(_ae6), true);
  }
  {
    console.log('\n── 0.39 T7: auditul FO in Word — antibioticul in engleza prin atbLabel (regula 0.15), romana neschimbata ──');
    var _au7=fs.readFileSync(SRC+'audituri.js','utf8');
    var _ln7=(_au7.match(/var lbl=\(row\.fo\?[^\n]*_foIndLabel\(ind\);/)||[''])[0];
    t('randul Word al auditului FO: atbLabel(row.atc, row.atb) doar in ramura englezeasca', /\(row\.atb\?' — '\+\(isEN\?atbLabel\(row\.atc,row\.atb\):row\.atb\):''\)/.test(_ln7), true);
    var _r7=function(ed,lang){var c=mk4b(ed,lang);c._ln=_ln7;
      return vm.runInContext("var isEN=CFG.lang==='en',_foIndLabel=function(){return 'I1'},ind={};var out=[];[{fo:'123',atc:'J01DD04',atb:'Ceftriaxona'},{atc:'J01XE01',atb:'Nitrofurantoina'},{fo:'9',atb:'Ceftriaxona'}].forEach(function(row,ri){eval(_ln);out.push(lbl)});out.join(' | ')",c)};
    t('in engleza: DCI-ul englezesc din codul ATC (ambele editii); fara cod ramane numele salvat', _r7('eu','en')+' / '+_r7('ro','en'),
      'Chart 123 — Ceftriaxone · I1 | Prescription 2 — Nitrofurantoin · I1 | Chart 9 — Ceftriaxona · I1 / Chart 123 — Ceftriaxone · I1 | Prescription 2 — Nitrofurantoin · I1 | Chart 9 — Ceftriaxona · I1');
    t('in romana: numele salvat, neschimbat (ambele editii)', _r7('eu','ro')+' / '+_r7('ro','ro'),
      'FO 123 — Ceftriaxona · I1 | Prescriptia 2 — Nitrofurantoina · I1 | FO 9 — Ceftriaxona · I1 / FO 123 — Ceftriaxona · I1 | Prescriptia 2 — Nitrofurantoina · I1 | FO 9 — Ceftriaxona · I1');
  }
  {
    console.log('\n── 0.39 T8: termsEn.regional scos (D5-a) — fara cititor in editia cu profil ──');
    var _c8=mk4b(ED,'en');
    t('campul nu mai e in PROFILE_SCHEMA, in COUNTRY si in profiles/RO.json',
      [vm.runInContext("PROFILE_SCHEMA.some(function(g){return (g.fields||[]).some(function(f){return f.key==='termsEn.regional'})})",_c8),
       vm.runInContext("'regional' in COUNTRY.termsEn",_c8),'termsEn.regional' in JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile].join(' '), 'false false false');
    t('cititorul din ramura RO a Expunerilor ramane pe valoarea editiei RO („county”, in engleza); niciun cititor ramas in cod',
      /'Transmitted annually to the county public health authority \('\+cpv\('regulations\.mainOrder'\)/.test(fs.readFileSync(SRC+'aes.js','utf8'))+' '+
      /cpv\(['"]termsEn\.regional['"]\)|COUNTRY\.termsEn\.regional|COUNTRY\.termsEn\[/.test(fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).map(function(f){return fs.readFileSync(SRC+f,'utf8').split('\n').filter(function(l){return !/^\s*\/\//.test(l)}).join('\n')}).join('\n')), 'true false');
  }
  {
    console.log('\n── 0.40 M1: regulile de metoda prin methodOf (profilul, altfel COUNTRY.methods); nicio regula citita la incarcare ──');
    // Cheile care ies la M7 (D1-D4 + countryProfile) raman citite direct pana atunci; listele (benchmarks, glossary*) le citeste _bmApply.
    var _M1_LEAVE=['aiNationalContext','bmRefLines','countryProfile','currencySetting','reportingTemplates'];
    var _m1hits=[];
    fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).forEach(function(f){
      fs.readFileSync(SRC+f,'utf8').split('\n').forEach(function(l){
        if(/^\s*\/\//.test(l)||/^\s*\{version:'/.test(l))return;
        (l.match(/COUNTRY\.methods\.(\w+)/g)||[]).forEach(function(m){_m1hits.push(f+':'+m.slice(16))});
        if(/COUNTRY\.methods\)\|\|\{\}/.test(l))_m1hits.push(f+':(liste)');
      })});
    _m1hits=_m1hits.filter(function(x,i,a){return a.indexOf(x)===i}).sort();
    t('citiri directe ale lui COUNTRY.methods in src/js: doar listele lui _bmApply (0.40 M7: cheile de editie au iesit)', _m1hits.join(' '), 'benchmarks.js:(liste)');
    t('… cheile citite direct sunt toate in lista celor care ies', _m1hits.every(function(x){var k=x.split(':')[1];return k==='(liste)'||_M1_LEAVE.indexOf(k)>=0}), true);
    var _cfg1=fs.readFileSync(SRC+'config.js','utf8');
    t('config.js nu citeste nicio regula de metoda (samanta codurilor de deseuri fara wasteNationalNotes)', /COUNTRY\.methods|wasteNationalNotes|methodOf/.test(_cfg1), false);
    var _mk1=function(ed,lang){var c=mk4b(ed,lang);['icd.js','aes.js','lab_formats.js','deseuri.js','manual.js','manual_eu.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});return c};
    var _keys1=['haiCaseForm','cdi','biocideGuide','aes','wasteNationalNotes','benchmarks','glossaryRemove','glossaryAdd','labIdDobSex','xdrReportSingleCase','amrClassI'];   // 1.0 G3-c: + amrClassI   // 0.40 M7: 5 chei de editie au iesit
    ['eu'].forEach(function(ed){var c=_mk1(ed,'en');
      t('editia '+ed.toUpperCase()+' fara profil: methodOf(k) = COUNTRY.methods[k] pe toate cele 11 chei',
        _keys1.filter(function(k){return vm.runInContext('JSON.stringify(methodOf('+JSON.stringify(k)+'))===JSON.stringify(COUNTRY.methods['+JSON.stringify(k)+'])',c)}).length+' '+vm.runInContext('Object.keys(COUNTRY.methods).length',c), '11 11')});
    var _f1="[_icdEcdc(),_aesEu(),labIdDobSexOn(),xdrSingleCase(),MAN_IF.ecdcForm(),MAN_IF.ecdcCdi(),MAN_IF.euAes(),MAN_IF.noBioGuide(),MAN_IF.noWasteNat(),MAN_IF.noCnp()].join(' ')";
    var _p1="CFG.country_profile={'methods.haiCaseForm':'fig2','methods.cdi':'national','methods.aes':'ro','methods.labIdDobSex':'cnp','methods.biocideGuide':true,'methods.wasteNationalNotes':true,'methods.xdrReportSingleCase':false};";
    t('cititorii: editia EU fara profil / editia EU + RO.json (= fosta editie RO)', vm.runInContext(_f1,_mk1('eu','en'))+' / '+vm.runInContext(_f1,_mk1('ro','en')),
      'true true false true true true true true true true / false false true true false false false false false false');
    var _ce1=_mk1('eu','en');vm.runInContext(_p1,_ce1);
    t('cu metodele RO in profil (mecanismul): editia EU le urmeaza (0.40 M7: fosta editie RO, care nu folosea profilul, a iesit)',
      vm.runInContext(_f1,_ce1), 'false false true false false false false false false false');
    var _w1="[wasteNatNote({code:'18 01 08*',standard:true,note_populatie:''}),wasteNatNote({code:'18 01 09',standard:true}),wasteNatNote({code:'18 01 01',standard:true}),wasteNatNote({code:'18 01 08*',standard:true,note_populatie:'nota spitalului'})].join(' | ')";
    t('nota de deseuri, editia EU fara profil: niciuna (si nici nota salvata)', vm.runInContext(_w1,_mk1('eu','ro')), ' |  |  | ');
    t('… editia EU + RO.json: nota construita la afisare pe cele doua coduri, cu DSP, plus nota spitalului (fosta editie RO o scria in samanta, M1)', vm.runInContext(_w1,_mk1('ro','ro')),
      'Cantitatile de la populatie se raporteaza separat catre DSP (Instructiunea 6.226/2024) | Cantitatile de la populatie se raporteaza separat catre DSP (Instructiunea 6.226/2024) |  | nota spitalului');
    var _cw1=_mk1('eu','ro');vm.runInContext("CFG.country_profile={'methods.wasteNationalNotes':true,'authorities.publicHealthDir':'DSP'}",_cw1);
    t('… editia EU cu profil care o cere: codurile standard 18 01 08* / 18 01 09 o primesc la afisare, in limba interfetei, cu autoritatea din profil',
      vm.runInContext(_w1,_cw1)+' // '+vm.runInContext("CFG.lang='en';"+_w1,_cw1),
      'Cantitatile de la populatie se raporteaza separat catre DSP (Instructiunea 6.226/2024) | Cantitatile de la populatie se raporteaza separat catre DSP (Instructiunea 6.226/2024) |  | nota spitalului // '+
      'Quantities collected from the public are reported separately to DSP (Instruction 6.226/2024) | Quantities collected from the public are reported separately to DSP (Instruction 6.226/2024) |  | nota spitalului');
  }
  {
    console.log('\n── 0.40 M2: sectiunea methods in PROFILE_SCHEMA, validarea V1–V6, RO.json cu regulile ──');
    var _c2=mk4b(ED,'en'),R2=function(x){return vm.runInContext(x,_c2)};
    var _ro2=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8'));
    _c2._ro=_ro2.profile;
    t('schema 2; sectiunea methods are cele sase reguli, cu valorile listei inchise (regula XDR ramane in sectiunea ei, 0.35)',
      R2('PROFILE_SCHEMA_VERSION+" | "+PROFILE_SCHEMA.filter(function(g){return g.id==="methods"})[0].fields.map(function(f){return f.key.slice(8)+":"+(f.type==="bool"?"bool":f.values.join("/"))}).join(" ")'),
      '2 | haiCaseForm:ecdc/fig2 cdi:ecdc/national aes:eu/ro biocideGuide:bool wasteNationalNotes:bool labIdDobSex:cnp');
    t('valorile nationale au numele Romaniei in eticheta, in ambele limbi',
      R2('PROFILE_SCHEMA.filter(function(g){return g.id==="methods"})[0].fields.map(function(f){return f.type==="bool"?f.label:f.values.filter(function(v){return v!==f.values[0]||f.key==="methods.labIdDobSex"}).map(function(v){return f.vlabels[v]})}).every(function(x){x=[].concat.apply([],x.map?x:[x]);return x.every(function(l){return /^Romania — /.test(l)})})'), true);
    // schema: fiecare cheie methods.* are cititor (regula 0.28), adica methodOf('<cheie>') undeva in src/js
    var _all2=fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)}).map(function(f){return fs.readFileSync(SRC+f,'utf8')}).join('\n');
    t('fiecare cheie methods.* din schema are cititor (methodOf)', R2('profileKeys().filter(function(k){return /^methods\\./.test(k)})').filter(function(k){return _all2.indexOf("methodOf('"+k.slice(8)+"')")<0}).join()||'toate', 'toate');
    t('profiles/RO.json trece profileValidate (editia '+ED.toUpperCase()+'), cu regulile romanesti', R2('(function(v){return v.ok+" | "+["haiCaseForm","cdi","aes","biocideGuide","wasteNationalNotes","labIdDobSex","xdrReportSingleCase"].map(function(k){return v.profile["methods."+k]}).join(" ")})(profileValidate(_ro,true))'),
      'true | fig2 national ro true true cnp true');
    t('… si citirea ca fisier (schema 2)', R2('profileParseFile('+JSON.stringify(JSON.stringify(_ro2))+',true).ok'), true);
    var _V=R2('PROFILE_REQUIRES');
    t('combinatiile refuzate: V1–V6, exact cele din METODE_0.40.md §2.3', _V.map(function(r){return r.id+' '+r.key.slice(8)+'='+r.val+' -> '+r.needs.join('+')}).join(' ; '),
      'V1 haiCaseForm=fig2 -> authorities.publicHealthDir+regulations.mainOrder ; V2 cdi=national -> authorities.publicHealthDir ; V3 aes=ro -> authorities.publicHealthDir+regulations.mainOrder ; '+
      'V4 labIdDobSex=cnp -> termsEn.nationalId ; V5 biocideGuide=true -> termsEn.disinfectionOrder ; V6 wasteNationalNotes=true -> regulations.wasteOrder');
    _V.forEach(function(r){
      var base={};base[r.key]=r.val;_c2._b=base;
      var a=R2('profileValidate(_b,true)'),aro=R2('profileValidate(_b,false)');
      var lbl=r.needs.map(function(k){return R2('profileField('+JSON.stringify(k)+').label')});
      t(r.id+' (a): '+r.key+' = '+r.val+' fara '+r.needs.join(', ')+' -> refuzat, mesajul numeste campul (EN si RO)',
        [a.ok,aro.ok,r.needs.length===a.errors.length,lbl.every(function(l,i){return a.errors[i].indexOf('“'+l[1]+'”')>0&&aro.errors[i].indexOf('„'+l[0]+'”')>0})].join(' '), 'false false true true');
      // (a2): un singur camp lipsa din doua -> o singura eroare, pe el
      if(r.needs.length>1){var half=Object.assign({},base);half[r.needs[0]]='X';_c2._b=half;var h=R2('profileValidate(_b,true)');
        t(r.id+' (a2): doar '+r.needs[1]+' lipsa -> o eroare, pe el', [h.ok,h.errors.length,h.errors[0].indexOf(lbl[1][1])>0].join(' '), 'false 1 true')}
      var full=Object.assign({},base);r.needs.forEach(function(k){full[k]='X'});_c2._b=full;
      t(r.id+' (b): cu '+r.needs.join(', ')+' completat -> trece', R2('profileValidate(_b,true).ok'), true);
      _c2._b=Object.assign({},_ro2.profile);
      t(r.id+' (c): RO.json (care are regula) trece', [R2('_b['+JSON.stringify(r.key)+']')===r.val,R2('profileValidate(_b,true).ok')].join(' '), 'true true');
    });
    t('o valoare in afara listei inchise e refuzata (ex. methods.cdi = "us")', R2("profileValidate({'methods.cdi':'us'},true).errors.join()"), 'CDI case classification: unknown value');
    t('regulile europene (implicitele) nu cer nimic', R2("profileValidate({'methods.haiCaseForm':'ecdc','methods.cdi':'ecdc','methods.aes':'eu','methods.biocideGuide':false,'methods.wasteNationalNotes':false},true).ok"), true);
    // cu RO.json in editia EU, regulile si cititorii lor (in ambele limbi; prin click: dev-tools/eu-tools/methods_click.js)
    ['en','ro'].forEach(function(L){var c=mk4b('eu',L);['icd.js','aes.js','lab_formats.js','antibiograma.js','deseuri.js','manual.js','manual_eu.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      c._p=_ro2.profile;vm.runInContext('CFG.country_profile=_p;_profileRefresh()',c);
      t('editia EU + RO.json ('+L+'): ICD national, AES pe ordin, CNP la import, ghidul de biocide, notele de deseuri, fisa Figura 2 (MAN_IF)',
        vm.runInContext("[_icdEcdc(),_aesEu(),JSON.stringify(labDobSexDinId('1500101400121')),/data nasterii si sexul|date of birth and sex/.test(labDataProtectionNote(CFG.lang==='en')),methodOf('biocideGuide'),wasteNatNote({code:'18 01 09',standard:true}).indexOf('6.226/2024')>0,MAN_IF.ecdcForm()].join(' ')",c),
        'false false {"dob":"1950-01-01","sex":"M"} true true true false')});
  }
  {
    console.log('\n── 0.40 M2b: nota de protectia datelor a importului — numarul national din profil, in ambele limbi ──');
    var _ro2b=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;
    var _n2b=function(ed,L,prof){var c=mk4b(ed,L);['lab_formats.js','antibiograma.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      if(prof){c._p=prof;vm.runInContext('CFG.country_profile=_p;_profileRefresh()',c)}
      return vm.runInContext("labDataProtectionNote(CFG.lang==='en').replace(/<[^>]+>/g,'')",c)};
    var _old2b={dob:'Protectia datelor: numele pacientilor si CNP-ul NU se importa si nu se stocheaza. Din nume se pastreaza doar initialele, alaturi de codul cererii; din CNP doar data nasterii si sexul (pentru „primul izolat pe pacient”), CNP-ul insusi nu.'};
    t('editia EU + RO.json, romana: textul vechi, byte cu byte', _n2b('ro','ro'), _old2b.dob);
    t('editia EU + RO.json, engleza: din „CNP (personal numeric code)” doar data nasterii si sexul', /from the CNP \(personal numeric code\) only the date of birth and sex/.test(_n2b('ro','en')), true);
    {
      t('editia EU fara profil, romana: numarul national, coloana lui nu se citeste, fara „CNP”', _n2b('eu','ro'),
        'Protectia datelor: numele pacientilor si numarul national de identificare NU se importa si nu se stocheaza; coloana lui nu se citeste. Din nume se pastreaza doar initialele, alaturi de codul cererii.');
      t('editia EU fara profil, engleza: the national ID number column is not read', /national ID number column is not read/.test(_n2b('eu','en')), true);
      var _x2b={'meta.country':'XX','methods.labIdDobSex':'cnp','termsEn.nationalId':'PESEL'};
      t('alt profil care decodeaza (numarul „PESEL”), romana: numele din profil, in paranteza', _n2b('eu','ro',_x2b),
        'Protectia datelor: numele pacientilor si numarul national de identificare (PESEL) NU se importa si nu se stocheaza. Din nume se pastreaza doar initialele, alaturi de codul cererii; din numar doar data nasterii si sexul (pentru „primul izolat pe pacient”), numarul insusi nu.');
      t('… engleza: „the PESEL”', /names and the PESEL are NOT imported[\s\S]*from the PESEL only the date of birth and sex/.test(_n2b('eu','en',_x2b)), true);
      var _y2b={'meta.country':'XX','termsEn.nationalId':'PESEL'};
      t('profil fara decodare, cu numele numarului: coloana lui nu se citeste, cu numele din profil', /numarul national de identificare \(PESEL\) NU se importa si nu se stocheaza; coloana lui nu se citeste/.test(_n2b('eu','ro',_y2b)), true);
    }
  }
  {
    console.log('\n── 0.40 M3: numele echipei in profil (team.*, V7), eticheta fisierelor; fraza AI a Romaniei in RO.json ──');
    var _ro3=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;
    var _c3=mk4b(ED,'en'),R3=function(x){return vm.runInContext(x,_c3)};
    t('sectiunea team: name, nameGen, nameShort, fileTag; fara profil cardul arata valorile editiei (PROFILE_PATH_ALIAS)',
      R3('PROFILE_SCHEMA.filter(function(g){return g.id==="team"})[0].fields.map(function(f){return f.key}).join()+" | "+["team.name","team.nameGen","team.nameShort","team.fileTag"].map(function(k){return JSON.stringify(_countryPath(k))}).join(" ")'),
      'team.name,team.nameGen,team.nameShort,team.fileTag | '+(('"IPC team" "IPC team" "IPC team" ""')));
    t('RO.json: „CPIAAM” in toate patru', ['team.name','team.nameGen','team.nameShort','team.fileTag'].map(function(k){return _ro3[k]}).join(' '), 'CPIAAM CPIAAM CPIAAM CPIAAM');
    var _v3=function(p){_c3._b=p;var v=R3('profileValidate(_b,true)'),vr=R3('profileValidate(_b,false)');return [v.ok,v.errors.length,v.errors.join(' / '),vr.errors.join(' / ')].join(' | ')};
    t('V7 (a): doar numele, fara genitiv si forma scurta -> refuzat, cele doua campuri numite (EN si RO)', _v3({'team.name':'IPC Unit'}),
      'false | 2 | “Team name, genitive (“the meeting of …”)” is empty: the three team name forms are given together, or none. / “Team name, short (titles, labels, signatures)” is empty: the three team name forms are given together, or none. | '+
      '„Numele echipei, la genitiv („sedinta …”, „seful …”)” e gol: cele trei forme ale numelui echipei se dau impreuna, sau niciuna. / „Numele echipei, scurt (titluri, etichete, semnaturi)” e gol: cele trei forme ale numelui echipei se dau impreuna, sau niciuna.');
    t('V7 (a2): doua din trei -> o eroare, pe forma lipsa', _v3({'team.name':'IPC Unit','team.nameShort':'IPC'}).split(' | ').slice(0,2).join(' '), 'false 1');
    t('V7 (b): toate trei -> trece; eticheta singura (fara nume) -> trece; niciuna -> trece', [_v3({'team.name':'A','team.nameGen':'B','team.nameShort':'C'}),_v3({'team.fileTag':'IPC'}),_v3({})].map(function(x){return x.split(' | ')[0]}).join(' '), 'true true true');
    t('V7 (c): RO.json trece', R3('profileValidate('+JSON.stringify(_ro3)+',true).ok'), true);
    t('eticheta fisierelor: doar litere, cifre, - si _ (intra in numele fisierului)', _v3({'team.fileTag':'IPC/2026'}).split(' | ').slice(0,2).join(' '), 'false 1');
    // _team / _teamIsCpiaam prin cpv: editia EU + RO.json da formele editiei RO, in ambele limbi
    var _f3="[_team('n'),_team('g'),_team('s'),_team('s','up'),_team('n','cap'),_teamAl(),_teamBy(),_teamTag(),roleName('coordinator'),MAN_IF.team(),cpv('team.fileTag')].join(' | ')";
    var _m3=function(ed,L,prof){var c=mk4b(ed,L);['manual.js','manual_eu.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});if(prof){c._p=prof;vm.runInContext('CFG.country_profile=_p;_profileRefresh()',c)}return vm.runInContext(_f3,c)};
    {
      t('editia EU fara profil (romana): formele editiei EU, ca la 0.39', _m3('eu','ro'), 'echipa de prevenire a infectiilor | echipei de prevenire a infectiilor | echipa PCI | ECHIPA PCI | Echipa de prevenire a infectiilor | al echipei de prevenire a infectiilor | de echipa PCI |  | Coordonator echipa PCI | true | ');
      t('alt profil („IPC Unit” / „IPC Unit” / „IPC”), romana: formele lui, fara acordul „CPIAAM”', _m3('eu','ro',{'team.name':'IPC Unit','team.nameGen':'IPC Unit','team.nameShort':'IPC','team.fileTag':'IPCU'}),
        'IPC Unit | IPC Unit | IPC | IPC | IPC Unit | al IPC Unit | de IPC |  | Coordonator IPC | true | IPCU');
    }
    t('editia EU + RO.json: CPIAAM peste tot, eticheta CPIAAM (ca fosta editie RO)', _m3('ro','ro'), 'CPIAAM | CPIAAM | CPIAAM | CPIAAM | CPIAAM | CPIAAM | CPIAAM |  CPIAAM | Coordonator CPIAAM | false | CPIAAM');
    // nimeni nu citeste numele echipei sau eticheta ocolind profilul
    var _dm3=fs.readdirSync(SRC).filter(function(f){return /\.js$/.test(f)&&f!=="profile.js"}).filter(function(f){return /COUNTRY\.app\.(teamName|teamNameGen|teamNameShort|reportFileTag)\b/.test(fs.readFileSync(SRC+f,'utf8').replace(/^\s*\/\/.*$/mg,'').replace(/^\s*\{version:'.*$/mg,'').replace(/\/\/[^\n'"]*$/mg,''))});
    t('nicio citire directa COUNTRY.app.teamName* / reportFileTag in src/js (doar prin cpv)', _dm3.join()||"niciuna", "niciuna");
  }
  {
    console.log('\n── 0.40 M4: semintele in limba interfetei la creare; cheile „Internare anterioara” si „necunoscut” romanesti, cu mapper si migrare ──');
    var _ro4=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;
    var _m4=function(ed,L,prof){var c=mk4b(ed,L);['backup.js','data_biocide_templates.js','data_waste_recipients.js','atp.js','autocontrol.js','iaam.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      if(prof){c._p=prof;vm.runInContext('CFG.country_profile=_p;_profileRefresh()',c)}return c};
    // semintele: lista fiecarei familii, prima intrare
    var _s4="[_seedEn(),_DEFAULT_ATP_SURFACES()[0].name,_DEFAULT_UV_SURFACES()[0].name,_DEFAULT_DEVICE_DAYS()[0].name,labSampleTypesDefault()[0],autoGermeni()[3],defaultWasteRecipients()[1].name,BIO_USAGE_TEMPLATES.tp1_gel_maini.active_substances,getAtpSurfaces()[0].name].join(' | ')";
    var _e4='true | Humidifier (bubbler) water | Patient bed | Urinary catheter | Blood culture | Coliforms | ',_r4='false | Apa barbotor | Pat salon | Sonda urinara | hemocultura | Coliformi | ';
    var _x4=function(c){vm.runInContext('CFG.atp_surface_types=[];CFG.atp_surfaces=[]',c);return vm.runInContext(_s4,c)};
    {
      var _se=_x4(_m4('eu','en')),_sr=_x4(_m4('eu','ro'));
      t('editia EU, interfata in engleza: semintele in engleza', _se.indexOf(_e4)===0&&/Ethanol \/ propanol/.test(_se)&&/Other surface$/.test(_se), true);
      t('editia EU, interfata in romana: semintele in romana (limba interfetei la creare, nu a editiei)', _sr.indexOf(_r4)===0&&/Etanol \/ propanol/.test(_sr)&&/Alta suprafata$/.test(_sr), true);
    }
    var _cs4=fs.readFileSync(SRC+'config.js','utf8');
    // 1.2 - limba unei instalari noi = _bootLang() (limba aleasa in primul pas al wizard-ului, altfel implicitul editiei): COUNTRY.app.defaultLang o
    // singura data, in _bootLang; originile ies din numaratoarea _seedEn()? (21 -> 19), ORIGIN_LABELS le tine pe amandoua
    t('config.js: nicio samanta pe COUNTRY.app.defaultLang (doar limba implicita a unei instalari noi, prin _bootLang)', (_cs4.match(/COUNTRY\.app\.defaultLang/g)||[]).length+' '+/lang:_bootLang\(\)/.test(_cs4)+' '+(_cs4.match(/_seedEn\(\)\?/g)||[]).length, '1 true 19');
    // cheile: valoarea salvata romaneasca, afisata prin mapper
    var _k4="[RF_PREV_ADMISSION,rfLabel(RF_PREV_ADMISSION,true),rfLabel(RF_PREV_ADMISSION,false),rfLabel(RF_PREV_ADMISSION_EN,false),labSampleLabel('necunoscut',true),labSampleLabel('unknown',false),labSampleLabel('urocultura',true)].join(' | ')";
    t('editia EU: cheia romaneasca, afisata in limba interfetei (si valoarea veche englezeasca)', vm.runInContext(_k4,_m4('eu','en')),
      'Internare anterioara (ultimele 6 luni) | Previous admission (last 6 months) | Internare anterioara (ultimele 6 luni) | Internare anterioara (ultimele 6 luni) | unknown | necunoscut | urocultura');
    var _ab4=fs.readFileSync(SRC+'antibiograma.js','utf8');
    t('importul de laborator scrie mereu „necunoscut” (5 locuri), niciodata „unknown”', [(_ab4.match(/\|\|'necunoscut'/g)||[]).length,/'unknown'/.test(_ab4)].join(' '), '5 false');
    // o fisa CPIAAM cu factorul romanesc bifat, deschisa in editia EU in engleza
    {var _c4=_m4('eu','en');
      vm.runInContext("CFG.risk_factors_config=[{name:'Central venous catheter (CVC)',pinned:true},{name:RF_PREV_ADMISSION,pinned:true}];_iaamDraft={risk_factors:[RF_PREV_ADMISSION],prev_admissions:[{hospital:'Spital X'}],risk_factor_details:{}};",_c4);
      var _h4=vm.runInContext('renderRiskSection()',_c4);
      t('fisa CPIAAM in editia EU: factorul romanesc e bifat, eticheta in engleza, fara dublura la sincronizarea cu internarile anterioare',
        [/<input type="checkbox" checked onchange="toggleRiskFactor\(&quot;Internare anterioara \(ultimele 6 luni\)&quot;,this\.checked\)"> Previous admission \(last 6 months\)<\/label>/.test(_h4),vm.runInContext('_iaamDraft.risk_factors.length',_c4)].join(' '), 'true 1');
      vm.runInContext("_iaamDraft={risk_factors:[RF_PREV_ADMISSION_EN],prev_admissions:[{hospital:'X'}]};_rfSyncPrevAdmissions()",_c4);
      t('… o fisa nemigrata (valoarea englezeasca) e recunoscuta: nu se adauga a doua oara', vm.runInContext('_iaamDraft.risk_factors.join("|")',_c4), 'Previous admission (last 6 months)');
      t('config.js: completarea listei de factori recunoaste ambele valori (nu mai adauga a doua varianta)', /some\(function\(f\)\{return rfIsPrevAdm\(f&&f\.name\)\}\)/.test(_cs4), true);
    }
    // D6c: listele de valori recunosc ambele denumiri, normalizat
    var _c4b=_m4(ED,'en');
    t('D6c: factorii fara rand de detalii — ambele denumiri, fara majuscule si diacritice', vm.runInContext("[rfNeedsDetail('Obesity'),rfNeedsDetail('obezitate'),rfNeedsDetail('Varsta >65 ani'),rfNeedsDetail('Age >65 years'),rfNeedsDetail('Cateter urinar')].join(' ')",_c4b), 'false false false false true');
    t('D6c: germenii autocontrolului — ambele denumiri recunoscute; altceva = text liber', vm.runInContext("[autoGermKnown('Coliformi'),autoGermKnown('Coliforms'),autoGermKnown('mucegaiuri / fungi'),autoGermKnown('Serratia')].join(' ')",_c4b), 'true true true false');
    // migrarea: functie pura si idempotenta, pe fiecare store
    var _d4=function(){return {config:{risk_factors_config:[{name:'CVC',pinned:true},{name:'Previous admission (last 6 months)',pinned:true}]},
      iaam:[{id:'i1',_modifiedAt:'2026-01-01T00:00:00Z',risk_factors:['CVC','Previous admission (last 6 months)'],risk_factor_details:{'Previous admission (last 6 months)':{detail:'Spital X'}}},
            {id:'i2',risk_factors:['Internare anterioara (ultimele 6 luni)','Previous admission (last 6 months)','Diabet']},{id:'i3',risk_factors:['CVC']}],
      lab_isolates:[{id:'l1',sample_type:'unknown'},{id:'l2',sample_type:'Unknown '},{id:'l3',sample_type:'urocultura'}],
      ipc_registry:[{id:'r1',kind:'xdr',sample_type:'unknown'}]}};
    var _c4m=_m4(ED,'en');_c4m._d=_d4();
    var _st4=vm.runInContext('migrateSeedKeys(_d)',_c4m);
    t('migrarea: inregistrari pe store + configurarea', JSON.stringify(_st4.peStore)+' n='+_st4.n+' cfg='+_st4.cfg, '{"iaam":2,"lab_isolates":2,"ipc_registry":1} n=5 cfg=1');
    var _r4m=_c4m._d;
    t('… iaam: cheia romaneasca pe locul ei, fara dubluri, detaliile mutate; marca de timp neatinsa',
      [_r4m.iaam[0].risk_factors.join('|'),JSON.stringify(_r4m.iaam[0].risk_factor_details),_r4m.iaam[1].risk_factors.join('|'),_r4m.iaam[0]._modifiedAt].join(' ; '),
      'CVC|Internare anterioara (ultimele 6 luni) ; {"Internare anterioara (ultimele 6 luni)":{"detail":"Spital X"}} ; Internare anterioara (ultimele 6 luni)|Diabet ; 2026-01-01T00:00:00Z');
    t('… lab_isolates si ipc_registry: „unknown” (orice majuscule) -> „necunoscut”; restul neatins', [_r4m.lab_isolates.map(function(r){return r.sample_type}).join('|'),_r4m.ipc_registry[0].sample_type].join(' ; '), 'necunoscut|necunoscut|urocultura ; necunoscut');
    t('… configurarea: o singura intrare, romaneasca, cu bifa „fixat”', JSON.stringify(_r4m.config.risk_factors_config), '[{"name":"CVC","pinned":true},{"name":"Internare anterioara (ultimele 6 luni)","pinned":true}]');
    var _st4b=vm.runInContext('migrateSeedKeys(_d)',_c4m);
    t('… idempotenta: a doua rulare nu mai schimba nimic, pe niciun store', _st4b.n+' '+_st4b.cfg+' '+JSON.stringify(_st4b.peStore), '0 0 {}');
    _c4m._e={config:{risk_factors_config:[{name:'Previous admission (last 6 months)',pinned:false},{name:'Internare anterioara (ultimele 6 luni)',pinned:false}]}};
    t('… ambele intrari in configurare: ramane cea romaneasca', JSON.stringify(vm.runInContext('migrateSeedKeys(_e),_e.config.risk_factors_config',_c4m)), '[{"name":"Internare anterioara (ultimele 6 luni)","pinned":false}]');
    // dupa migrare, afisarea in engleza (editia EU)
    t('dupa migrare, editia EU in engleza afiseaza „unknown” si „Previous admission (last 6 months)”', vm.runInContext("labSampleLabel(_d.lab_isolates[0].sample_type,true)+' | '+rfLabel(_d.iaam[0].risk_factors[1],true)",_c4m), 'unknown | Previous admission (last 6 months)');
    // caile: pornire (dupa copia automata), restaurare, fisierul de sincronizare
    var _bk4=fs.readFileSync(SRC+'backup.js','utf8'),_in4=fs.readFileSync(SRC+'init.js','utf8'),_sy4=fs.readFileSync(SRC+'sync.js','utf8');
    var _sm4=(_bk4.match(/async function seedMigrateStartup\(\)\{[\s\S]*?\n\}/)||[''])[0],_cu4=(_in4.match(/async function checkUpgradeBackup\(\)\{[\s\S]*?\n\}/)||[''])[0];
    t('caile migrarii: restaurarea (migrateBackupData), fisierul de sincronizare (inainte de merge), pornirea (pt(...,true), saveCfg(true), „done” la zero, „pending” dupa copia automata, reincercarea)',
      [/if\(typeof migrateSeedKeys==='function'\)migrateSeedKeys\(d\);\n  return d;/.test(_bk4),/_mapRec\(migrateSeedKeys\(d\)\)/.test(_sy4),
       /await pt\(st\.recs\[i\]\[0\],st\.recs\[i\]\[1\],true\)/.test(_sm4)&&/if\(st\.cfg\)await saveCfg\(true\)/.test(_sm4)&&/if\(!st\.n&&!st\.cfg\)_seedMigState\('done'\)/.test(_sm4),
       _cu4.indexOf("_seedMigState('pending')")>_cu4.indexOf("await pt('config',{id:'_auto_backup_'"),/!_seedMigRan\)\{try\{var _seedR=await seedMigrateStartup\(\)/.test(_in4)].join(' '), 'true true true true true');
    t('mesajul de actualizare: fraza doar cand s-a schimbat ceva', vm.runInContext("[seedMigNote({n:0,cfg:0},true),seedMigNote({n:3,cfg:1},false)].join(' | ')",_c4m), ' | Valori salvate aduse la o singura cheie („Internare anterioara”, tipul de proba „necunoscut”): 3 inregistrari si lista factorilor de risc.');
    // demo-ul englezesc salveaza cheia ca aplicatia (regula 0.16)
    var _dm4=fs.readFileSync(path.join(__dirname,'demo_data_en.json'),'utf8');
    t('demo_data_en.json: cheia romaneasca, nicio valoare englezeasca a ei; niciun „unknown”', [(_dm4.match(/Internare anterioara \(ultimele 6 luni\)/g)||[]).length,/Previous admission \(last 6 months\)/.test(_dm4),/"sample_type": *"unknown"/.test(_dm4)].join(' '), '2 false false');
  }
  {
    console.log('\n── 0.40 M5: trecerea spitalului de la CPIAAM Management (D7) — mesajul restaurarii, pagina Securitate (sectiunea 10), manualul ──');
    var _ro5=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;
    var _m5=function(ed,L,prof){var c=mk4b(ed,L);['backup.js','licenses.js','ajutor.js','../lib/lucide-1.48.0-icons.js','icons.js','manual.js','manual_eu.js'].forEach(function(f){vm.runInContext(fs.readFileSync(SRC+f,'utf8'),c,{filename:f})});
      if(prof){c._p=prof;vm.runInContext('CFG.country_profile=_p;_profileRefresh()',c)}return c};
    var _c5=_m5(ED,'ro');
    // 0.40 M7: country/ro.js a iesit; numele de stocare ale CPIAAM Management (14.27) sunt literale aici, cum le avea country/ro.js
    t('MIG_FROM = numele de stocare ale CPIAAM Management (cele din fostul country/ro.js)', vm.runInContext('JSON.stringify(MIG_FROM)',_c5),
      '{"name":"CPIAAM Management","dbName":"CPIAAM4","fileHandleDbName":"CPIAAM_FH","storagePrefix":"cpiaam_","homeUrl":"https://crstefan-lab.github.io/cpiaam-management/"}');
    t('migFromVersion: liniile 11-14 da, 0.x si 1.x nu, necunoscut nu', vm.runInContext("['14.27','13.99','11.6','0.39','1.0','necunoscuta',''].map(migFromVersion).join(' ')",_c5), 'true true true false false false false');
    var _pk5=vm.runInContext('protectedKeys.slice()',_c5),_lp5=vm.runInContext('SEC_LOCAL_PREFS.reduce(function(a,x){return a.concat(x[0])},[]).concat(SEC_LOCAL_INTERNAL)',_c5);
    t('fiecare cheie din protectedKeys are o eticheta pe pagina sau e declarata interna; nimic in plus, nimic de doua ori',
      [_pk5.filter(function(k){return _lp5.indexOf(k)<0}).join(),_lp5.filter(function(k){return _pk5.indexOf(k)<0}).join(),_lp5.length===new Set(_lp5).size].join(' | '), ' |  | true');
    // 0.41 (P5): migOn a iesit; sectiunea 10 se citeste direct din rSecuritate (scrisa fara conditie), iar migManOn = _teamIsCpiaam
    var _on5="[String(rSecuritate).indexOf(\"sec(10,ST[9],\")>=0&&!/migOn\\(|profileOn\\(/.test(String(rSecuritate))&&migManOn()===_teamIsCpiaam(),manApply(MAN_SECTIONS,CFG.lang).filter(function(s){return s.id==='instalare'})[0][CFG.lang].b.indexOf('Trecerea de la CPIAAM Management')>=0||manApply(MAN_SECTIONS,CFG.lang).filter(function(s){return s.id==='instalare'})[0][CFG.lang].b.indexOf('Moving from CPIAAM Management')>=0].join(' ')";
    {
      // 0.40 M5b: sectiunea 10 mereu in editia EU (pasii se citesc inainte de import); paragraful din manual doar cu profilul RO (MAN_INTERZIS)
      t('editia EU fara profil: sectiunea 10 da, paragraful din manual nu', vm.runInContext(_on5,_m5('eu','ro'))+' / '+vm.runInContext(_on5,_m5('eu','en')), 'true false / true false');
      t('editia EU + RO.json: sectiunea 10 si paragraful din manual, in ambele limbi', vm.runInContext(_on5,_m5('eu','ro',_ro5))+' / '+vm.runInContext(_on5,_m5('eu','en',_ro5)), 'true true / true true');
      var _h5=function(L){var c=_m5('eu',L,_ro5);return vm.runInContext("migSectionHTML(CFG.lang==='en')",c)};
      var _hro=_h5('ro'),_hen=_h5('en'),_ce5=mk4b('eu','en');
      var _need5=vm.runInContext('[COUNTRY.app.dbName,COUNTRY.app.storagePrefix,COUNTRY.app.fileHandleDbName,COUNTRY.app.dataFileName,"crstefan-lab.github.io/eu-ipc-manager"]',_ce5).concat(['CPIAAM4','cpiaam_','CPIAAM_FH','crstefan-lab.github.io/cpiaam-management']);
      t('sectiunea 10, scrisa din functii: bazele, prefixele, fisierul nou si adresele ambelor aplicatii (RO si EN)', _need5.filter(function(x){return _hro.indexOf(x)<0||_hen.indexOf(x)<0}).join()||'toate', 'toate');
      t('… cei sase pasi (lista numerotata, cu cele doua situatii de la incarcarea backup-ului) si ce nu trece: cheia AI (CFG_LOCAL_ONLY), legaturile, copiile automate, cheile din browser, aplicatia instalata, alegerile calculatoarelor',
        [(_hro.match(/<ol[\s\S]*?<\/ol>/)||[''])[0].split('<li').length-1,/cheia AI: sta pe fiecare calculator/.test(_hro),/the AI key: it stays on each computer/.test(_hen),
         vm.runInContext('SEC_LOCAL_PREFS',_m5('eu','ro')).every(function(x){return _hro.indexOf(x[2])>=0&&_hen.indexOf(x[1])>=0})].join(' '), '8 true true true');
      t('… pasul 3 citeaza butoanele cu eticheta lor din editia EU (wizard, Configurare)', [/„Am deja date: incarca un backup”/.test(_hro),/„Incarca un backup”/.test(_hro),/“I already have data: load a backup”/.test(_hen),/“Load a backup”/.test(_hen)].join(' '), 'true true true true');
    }
    var _bk5=fs.readFileSync(SRC+'backup.js','utf8');
    // 0.41 (P6): fara profileOn (o singura editie, cu profil)
    t('mesajul restaurarii: „din CPIAAM Management” doar pentru un backup de pe liniile aplicatiei romanesti; textul vechi neschimbat altfel',
      [/var _mf=\(typeof migFromVersion==='function'&&migFromVersion\(fromVer\)\)\?' '\+\(CFG\.lang==='en'\?'from ':'din '\)\+MIG_FROM\.name:'';/.test(_bk5),
       /'Backup-ul este din versiunea '\+fromVer\+_mf\+' \(actuala: v'\+APP_VERSION\+'\)\.\\nDatele vor fi migrate automat\.\\n\\n'\+_here\+'Continua\?'/.test(_bk5)].join(' '), 'true true');
  }
  {
    console.log('\n── 0.40 M5b: sectiunea 10 mereu in editia EU; O1 instantele de la salvarea profilului; O2–O5 campurile romanesti ale profilului ──');
    var _ro5b=JSON.parse(fs.readFileSync(path.join(__dirname,'..','profiles','RO.json'),'utf8')).profile;
    var _c5b=mk4b(ED,'en'),R5b=function(x){return vm.runInContext(x,_c5b)};
    // validarea: profilul fara campurile noi si cu ele; RO.json
    t('profilul fara campurile noi trece; cu nameRo / unitRo / sourceRo / meta.countryName trece; o valoare prea lunga e refuzata',
      [R5b("profileValidate({glossaryAdd:[{abbr:'X',name:'Ex',category:'IPC'}],benchmarks:[{indicator:'iaam.rate_per_1000',value:2}]},true).ok"),
       R5b("profileValidate({'meta.countryName':'Slovakia',glossaryAdd:[{abbr:'X',name:'Ex',category:'IPC',nameRo:'Exemplu'}],benchmarks:[{indicator:'iaam.rate_per_1000',value:2,unitRo:'‰',sourceRo:'Sursa'}]},true).ok"),
       R5b("profileValidate({glossaryAdd:[{abbr:'X',name:'Ex',category:'IPC',nameRo:'a'.repeat(200)}]},true).ok")].join(' '), 'true true false');
    t('RO.json trece si are campurile romanesti (8 denumiri, unitati / surse, numele tarii, baza legala a PV-ului)',
      [R5b('profileValidate('+JSON.stringify(_ro5b)+',true).ok'),_ro5b.glossaryAdd.filter(function(a){return a.nameRo}).length,_ro5b.benchmarks.filter(function(b){return b.unitRo||b.sourceRo}).length,_ro5b['meta.countryName'],_ro5b['regulations.surveillanceBasis']].join(' | '),
      'true | 29 | 11 | Romania | Legea nr. 95/2006; ECDC Technical Guidance on HCAI Surveillance');   // 0.43 S: + sourceRo la prevalenta IAAM si la CRKP; 1.0 G0-c (N8): + 20 de abrevieri romanesti readuse de profil; 1.0 G0-e (B11): + FR / SP
    {
      // O2, O3: in romana denumirile / unitatile / sursele romanesti, in engleza cele englezesti; fara ele, engleza in ambele limbi
      var _g5=function(L,prof){var c=mk4b('eu',L);c._p=prof;vm.runInContext('CFG.country_profile=_p;_profileRefresh()',c);
        return vm.runInContext("(function(){var a=ABBREVIATIONS.filter(function(x){return x.abbr==='CPIAAM'})[0],b=BENCHMARKS.deseuri.kg_per_patient_day,isEN=CFG.lang==='en';return [isEN?a.fullEn:a.full,isEN?b.unitEn:b.unit,isEN?b.sourceEn:b.source].join(' | ')})()",c)};
      // 0.43 S (D4): sursa deseurilor poarta marcajul „sursa nationala — document neadus in Resurse” (CPIAAM 14.27 o scria fara el)
      t('O2/O3: editia EU + RO.json in romana = textul CPIAAM 14.27 (glosarul CPIAAM, unitatea si sursa deseurilor, cu marcajul 0.43)', _g5('ro',_ro5b),
        'Compartimentul de Prevenire a Infectiilor Asociate Asistentei Medicale | kg/om-zi | Medie nationala spitale municipale; sursa nationala — document neadus in Resurse');
      t('… in engleza: valorile englezesti', _g5('en',_ro5b), 'Department for the Prevention of Healthcare-Associated Infections (Romanian name of the IPC team) | kg/patient-day | National average, municipal hospitals; national source — document not in Resurse');
      var _np5=JSON.parse(JSON.stringify(_ro5b));_np5.glossaryAdd.forEach(function(a){delete a.nameRo});_np5.benchmarks.forEach(function(b){delete b.unitRo;delete b.sourceRo});
      t('… fara campurile romanesti: engleza in ambele limbi (regula 0.28)', _g5('ro',_np5)===_g5('en',_np5), true);
      // O4: randul de referinte al PV-ului
      var _pv5="(!_roTermOn('regulations.mainOrder','OMS 1101/2016')?cpv('regulations.mainOrderLong')+'; '+cpv('regulations.surveillanceBasis')+'; '+cpv('regulations.wasteOrder'):cpv('regulations.mainOrder')+'; '+cpv('regulations.wasteOrder')+'; '+_roTerm('regulations.surveillanceBasis','Legea nr. 95/2006; ECDC Technical Guidance on HCAI Surveillance',CFG.lang==='en'?'Law no. 95/2006; ECDC Technical Guidance on HCAI Surveillance':'Legea nr. 95/2006; ECDC Technical Guidance on HCAI Surveillance'))";
      t('O4: PV-ul citeste expresia din rapoarte.js', fs.readFileSync(SRC+'rapoarte.js','utf8').indexOf(_pv5.slice(1,-1).replace("CFG.lang==='en'?","isEN?"))>0, true);
      var _pvc=function(ed,L,prof){var c=mk4b(ed,L);if(prof){c._p=prof;vm.runInContext('CFG.country_profile=_p;_profileRefresh()',c)}return vm.runInContext(_pv5,c)};
      t('O4: editia EU + RO.json (romana / engleza) = randul din CPIAAM 14.27 (byte cu byte)', _pvc('ro','ro')+' / '+_pvc('ro','en'),
        'OMS 1101/2016; OMS 1226/2012; Legea nr. 95/2006; ECDC Technical Guidance on HCAI Surveillance / OMS 1101/2016; OMS 1226/2012; Law no. 95/2006; ECDC Technical Guidance on HCAI Surveillance');
      t('O4: editia EU fara profil neschimbata (forma europeana)', [/^Ordinul|Regulament/.test(_pvc('eu','ro'))].join(' '), 'true');
      // O5
      var _cs5=fs.readFileSync(SRC+'consum_atb.js','utf8');
      t('O5: eticheta mediei tarii in Word-ul consumului din meta.countryName („Romania media”), altfel codul tarii', /\(profileOverride\('meta\.countryName'\)\|\|_esacCC\(\)\)\+\(E\?' avg':' media'\)/.test(_cs5), true);
    }
    // sectiunea 10 si exceptia din natterms
    var _nt5=require(path.join(__dirname,'eu-tools','natterms.js'));
    t('natterms: exceptia „CPIAAM Management” doar pe pagina securitate, cu motivul', _nt5.EXCEPT.filter(function(e){return e.term==='CPIAAM'}).map(function(e){return e.page+' | '+!!e.why+' | '+e.re.test('Trecerea de la CPIAAM Management')}).join(), 'securitate | true | true');
    var _cal5=fs.readFileSync(SRC+'calendar.js','utf8');
    t('O1: un sablon nou din profil primeste start_date = ziua salvarii; un sablon existent isi pastreaza start_date', /\} else\{o\.added\+\+;t\.start_date=todayISO\(\)\}/.test(_cal5)&&/\['status','start_date','due_date','url'\]\.forEach/.test(_cal5), true);
  }
  console.log('\n── 0.40 M7a: restanta CPIAAM preluata (N1 dotare „Lipseste”, N2 markerii dedusi, N3 MR-CoNS, N4 ESAC-Net, N5, N6) ──');
  {
    // N1 - conformitatea dotarii: functia pura din audituri.js, scoasa din fisier
    var _auSrc=fs.readFileSync(SRC+'audituri.js','utf8');
    var _dcFn=_auSrc.slice(_auSrc.indexOf('function dotareCount('),_auSrc.indexOf('\n}\n',_auSrc.indexOf('function dotareCount('))+3);
    var _dc=vm.runInContext('('+_dcFn+')',vm.createContext({}));
    var _it3=[{},{},{}];
    var _cnt=function(sec){var o=_dc(sec,_it3);return o.total+'/'+o.conform};
    t('N1: element cu toate patru bifate = conform; cu „Lipseste” = evaluat, neconform (chiar cu alte bife); rand fara nicio bifa = nenumarat',
      _cnt({s1:{0:{p:true,f:true,c:true,a:true},1:{lipsa:true},2:{p:false,f:false,c:false,a:false,lipsa:false,obs:''}},s2:{0:{p:true,f:true,c:true,a:true,lipsa:true}}}), '3/1');
    t('N1: regula 0.12 nu mai exista — o sectie cu o singura bifa nu face din randurile goale „lipsa”', _cnt({s1:{0:{p:true}}})+' '+_cnt({s1:{}}), '1/0 0/0');
    t('N1: un audit nou salvat ia conformitatea din dotareCount (cu „Lipseste”); salvarea nu mai poarta regula „rand gol = lipsa”',
      /var cnt=dotareCount\(_dotareData\.sections,dotItems\),totalEval=cnt\.total,conform=cnt\.conform;/.test(_auSrc)&&!/var audited=dotItems\.some/.test(_auSrc), true);
    t('N1: auditurile vechi nu se recalculeaza — dotareCount are un singur apelant (salvarea); rapoartele citesc compliance_pct salvat',
      (_auSrc.match(/dotareCount\(/g)||[]).length+' '+/compliance_pct:pct,total_items:totalEval,conform_items:conform/.test(_auSrc), '2 true');
    t('N1: coloana „Lipseste” / „Missing” in formular, „L” / „M” si legenda in fisa Word goala; itemii raportului: „Lipseste” = NC',
      [/\(isEN\?'Missing':'Lipseste'\)/.test(_auSrc),/\['p','f','c','a','lipsa'\]/.test(_auSrc),/\['Nr','Element','P','F','C','A','L','Obs\.'\]/.test(_auSrc),/L = Lipseste \(verificat si absent — neconform\)/.test(_auSrc),/result:\(!d\.lipsa&&d\.p&&d\.f&&d\.c&&d\.a\)\?'C':'NC'/.test(_auSrc)].join(), 'true,true,true,true,true');
    // N2, N3 - raportul microbiologic pe un lot complet (L1, are S) si unul „doar R” (L2)
    vm.runInContext('var __ga1=ga;ga=async function(s){return s==="lab_isolates"?__labM7:[]}',Object.assign(ctx,{__labM7:[
      {year:2026,organism:'Escherichia coli',_import_batch:'L1',susceptibility:[{atb_name:'Ceftriaxona',result:'R'},{atb_name:'Meropenem',result:'S'}]},
      {year:2026,organism:'Escherichia coli',_import_batch:'L1',susceptibility:[{atb_name:'Ceftazidima+Avibactam',result:'R'},{atb_name:'Cefotaxima',result:'S'}]},
      {year:2026,organism:'Escherichia coli',_import_batch:'L1',susceptibility:[{atb_name:'Cefotaxima',result:'I'},{atb_name:'Ertapenem',result:'R'}]},
      {year:2026,organism:'Escherichia coli',_import_batch:'L2',susceptibility:[{atb_name:'Cefotaxima',result:'R'},{atb_name:'Meropenem',result:'R'}]},
      {year:2026,organism:'Pseudomonas aeruginosa',_import_batch:'L1',susceptibility:[{atb_name:'Meropenem',result:'R'},{atb_name:'Ceftazidima',result:'S'}]},
      {year:2026,organism:'Enterococcus faecium',_import_batch:'L1',susceptibility:[{atb_name:'Vancomicina',result:'R'},{atb_name:'Linezolid',result:'S'}]},
      {year:2026,organism:'Staphylococcus epidermidis',notes:'MRSA',_import_batch:'L1',susceptibility:[{atb_name:'Oxacilina',result:'R'},{atb_name:'Vancomicina',result:'S'}]}]}));
    var _agM=await ctx.micAggregate(2026);vm.runInContext('ga=__ga1',ctx);
    var _gm=function(k){var G=_agM.germeni.find(function(x){return x.cheie===k});return G?[G.c3gns,G.carns,G.vanns,G.nComplet,G.mrsa,G.mrcons].join(','):'-'};
    t('N2: E. coli — C3G-NS doar pe lotul complet (2 din 3: ceftriaxona R, cefotaxima I; ceftazidima-avibactam R nu e C3G), CAR-NS 1 (ertapenem); tulpina din lotul „doar R” iese si din numitor',
      _gm('ecoli'), '2,1,0,3,0,0');
    t('N2: Pseudomonas CAR-NS 1/1, enterococ VAN-NS 1/1', _gm('pseudomonas')+' | '+_gm('enterococ'), '0,1,0,1,0,0 | 0,0,1,1,0,0');
    t('N3: un CoNS cu eticheta „MRSA” si oxacilina R = 1 MR-CoNS, nu MRSA si nu doi', _gm('scn'), '0,0,0,1,0,1');
    vm.runInContext("CFG.lang='ro'",ctx);
    var _fenM=ctx.micFenotipuri(_agM);
    var _fen=function(nm){var F=_fenM.find(function(x){return /coli/.test(x.germen)&&nm==='e'||/Stafilococ|Staphyloc/.test(x.germen)&&nm==='s'});return F?F.fenotipuri.map(function(x){return x.cod+' '+x.n+'/'+x.din}).join('; '):'-'};
    t('N2: randurile de fenotip — „(dedus)” cu numitorul din loturile complete; N3: „MR-CoNS”', _fen('e')+' | '+_fen('s'), 'C3G-NS (dedus) 2/3; CAR-NS (dedus) 1/3 | MR-CoNS 1/1');
    var _ecoG=_agM.germeni.find(function(x){return x.cheie==='ecoli'});
    t('N2: fraza speciei (RO) numara markerii dedusi', /dintre care 2 nesensibile la C3G, 1 nesensibile la carbapeneme/.test(ctx.micFrazaGermen(_ecoG)), true);
    vm.runInContext("CFG.lang='en'",ctx);
    t('… in engleza: „(derived)”, „(lab label)”, fraza', ctx.micFenotipuri(_agM).filter(function(x){return /coli/.test(x.germen)})[0].fenotipuri[0].cod+' | '+/2 C3G non-susceptible, 1 carbapenem non-susceptible/.test(ctx.micFrazaGermen(_ecoG)), 'C3G-NS (derived) | true');
    vm.runInContext("CFG.lang='ro'",ctx);
    var _rm7=fs.readFileSync(SRC+'raport_micro.js','utf8');
    t('N2: etichetele laboratorului sunt numaratori separate, numite „(eticheta laborator)” / „(lab label)”: ESBL, VRE, CRE/CPE',
      ["'ESBL'+lab","'VRE'+lab","'CRE/CPE'+lab","' (lab label)':' (eticheta laborator)'"].every(function(x){return _rm7.indexOf(x)>=0}), true);
    t('N2: nota de metoda deosebeste markerii dedusi de indicatorii EARS-Net si de etichetele laboratorului, in ambele limbi',
      ['Nu sunt indicatorii de rezistenta EARS-Net','They are not the EARS-Net resistance indicators','sunt numaratori separate si nu se aduna cu cele deduse','they are separate counts and are not added to the derived ones'].every(function(x){return _rm7.indexOf(x)>=0}), true);
    // N4, N5, N6
    var _ca7=fs.readFileSync(SRC+'consum_atb.js','utf8');
    // 1.0 G0-c (N9): DDD / 100 zile-pacient cu 2 zecimale peste tot (fnd(t.dddPer100,2))
    t('N4: ESAC-Net pe doua randuri (spitalul pe DDD/100 zile-pacient, ESAC-Net pe DDD/1000 locuitori/zi), cifrele prin fnd, fara toFixed in tabel',
      [/'DDD\/100 '\+\(!E\?'zile-pacient \(spital\)':'patient-days \(hospital\)'\),fnd\(t\.dddPer100,2\),'—'\]/.test(_ca7),/'DDD\/1000 '\+\(!E\?'locuitori\/zi \(ESAC-Net, total\)':'inhabitants\/day \(ESAC-Net, total care\)'\),'—',_euDdd\]/.test(_ca7),
       !/eu_avg_ddd1000|ESAC_REF\.|_ec\.ddd\.toFixed|pct(Access|Watch|Reserve)\.toFixed\(1\)\+'%','~/.test(_ca7)].join(), 'true,true,true');   // 0.42 (E1): randul DDD/1000 pe total, UE/SEE din _esacEu, ESAC_REF iesit
    t('N4: fnd da separatoarele limbii (24,8 / 24.8)', vm.runInContext("(function(){var l=CFG.lang;CFG.lang='ro';var a=fnd(24.8,1);CFG.lang='en';var b=fnd(24.8,1);CFG.lang=l;return a+' '+b})()",ctx), '24,8 24.8');
    // 1.0 G5-f: fraza se construieste din _lead (lunile si motivul) si _cas (singularul); asteptare schimbata, declarat
    t('N5: „; anul nu este incheiat” / „; the year is not over” la o scadere pe aceeasi perioada (1.2: doar in anul in curs)', /\(_open\?'; the year is not over':''\)\+'\.':_lead\+', se constata o scadere cu '\+_cas\(Math\.abs\(ch\),false\)\+' \('\+pc\+'%\)'\+\(_open\?'; anul nu este incheiat':''\)\+'\.'/.test(fs.readFileSync(SRC+'analysis.js','utf8')), true);
    t('N6: Calendar → Termene „ramase” / „remaining”', /\(isEN\?'remaining':'ramase'\)/.test(fs.readFileSync(SRC+'calendar.js','utf8'))&&!/'pendinte'/.test(fs.readFileSync(SRC+'calendar.js','utf8')), true);
  }
  {
    // 0.44 (P2) - antetele SPDX (EUPL-1.2; D3d: manualul e cod, deci tot EUPL). Fara exceptii in afara celor de mai jos: src/lib (bibliotecile,
    // byte cu byte), dev-tools/**/node_modules, dev-tools/ro_suite/test_*.js (copiile RO verbatim, md5 in run.js). Fisierele generate
    // (licenses.js, helicwin_code_map.js) primesc antetul din generator.
    console.log('\n── 0.44 (P2): antetele SPDX si antetul fisierului compilat ──');
    var _sp=path.join(__dirname,'..'),_spH='// SPDX-License-Identifier: EUPL-1.2\n// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan\n';
    var _spWalk=function(d,out){fs.readdirSync(d,{withFileTypes:true}).forEach(function(e){var f=path.join(d,e.name);if(e.isDirectory()){if(e.name!=='node_modules'&&f!==path.join(_sp,'src','lib'))_spWalk(f,out)}else if(/\.js$/.test(e.name))out.push(f)});return out};
    var _spFiles=_spWalk(path.join(_sp,'src'),[]).concat(_spWalk(path.join(_sp,'dev-tools'),[]),[path.join(_sp,'build.js'),path.join(_sp,'serve.js')])
      .filter(function(f){return f.indexOf(path.join(_sp,'src','lib')+path.sep)!==0&&!/[\\/]node_modules[\\/]/.test(f)&&!/[\\/]ro_suite[\\/]test_[^\\/]*\.js$/.test(f)});
    var _spBad=_spFiles.filter(function(f){var x=fs.readFileSync(f,'utf8');if(x.slice(0,2)==='#!')x=x.slice(x.indexOf('\n')+1);return x.indexOf(_spH)!==0});
    t('fiecare fisier .js din src (fara src/lib), dev-tools (fara node_modules si copiile RO), build.js si serve.js incepe cu antetul SPDX ('+_spFiles.length+' fisiere)',
      _spFiles.length>120&&_spBad.map(function(f){return path.relative(_sp,f)}).join(', '), '');
    t('copiile RO verbatim (ro_suite/test_*.js) si bibliotecile (src/lib) nu au antet adaugat',
      (fs.existsSync(path.join(__dirname,'ro_suite'))?fs.readdirSync(path.join(__dirname,'ro_suite')):[]).filter(function(f){return /^test_.*\.js$/.test(f)}).concat(fs.readdirSync(path.join(_sp,'src','lib')).filter(function(f){return /\.js$/.test(f)}).map(function(f){return '../src/lib/'+f}))
        .filter(function(f){return fs.readFileSync(path.join(__dirname,f.indexOf('../')===0?'..':'ro_suite',f.replace('../','')),'utf8').indexOf('// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan')>=0}).join(', '), '');
    t('styles.css si src/index.html au antetul SPDX (EUPL-1.2 si titularul)',
      ['styles.css','index.html'].map(function(f){var x=fs.readFileSync(path.join(_sp,'src',f),'utf8').slice(0,400);return /SPDX-License-Identifier: EUPL-1\.2\b/.test(x)&&/SPDX-FileCopyrightText: 2025-2026 Dr\. Chitu Robert Stefan/.test(x)}).join(), 'true,true');
    // antetul din dist/index.html: construit de build.js; testul il compara cu inventarul (LIBRARIES.md, coloana Licenta) si cu APP_VERSION
    var _spDist=path.join(_sp,'dist','index.html');
    if(!fs.existsSync(_spDist)){t('dist/index.html exista (node build.js inaintea suitei)',false,true)}
    else{
      var _spD=fs.readFileSync(_spDist,'utf8'),_spHd=(_spD.match(/^<!DOCTYPE html>\n(<!--[\s\S]*?-->)/)||[])[1]||'';
      var _spIds={};fs.readFileSync(path.join(_sp,'src','lib','LIBRARIES.md'),'utf8').split('\n').filter(function(l){return /^\| `/.test(l)}).forEach(function(l){var c=l.split('|').map(function(x){return x.trim()});c[c.length-2].replace(/[()]/g,' ').split(/\s+(?:AND|OR|WITH)\s+|\s+/).filter(Boolean).forEach(function(x){_spIds[x]=1})});
      var _spApp=(fs.readFileSync(SRC+'config.js','utf8').match(/APP_VERSION='([^']+)'/)||[])[1];
      var _spCo=new Function(fs.readFileSync(SRC+'country/eu.js','utf8')+'\nreturn COUNTRY;')();
      t('antetul dist: numele si versiunea (APP_VERSION), copyright, „Licensed under the EUPL”, SPDX EUPL-1.2',
        [_spHd.indexOf('  '+_spCo.app.name+' v'+_spApp+'\n')>=0,/\n  Copyright \(c\) 2025-2026 Dr\. Chitu Robert Stefan\n/.test(_spHd),/Licensed under the EUPL/.test(_spHd),/\n  SPDX-License-Identifier: EUPL-1\.2\n/.test(_spHd),!/CC BY-NC-SA|by-nc-sa/.test(_spHd)].join(), 'true,true,true,true,true');
      t('antetul dist: licentele bibliotecilor = inventarul din src/lib/LIBRARIES.md ('+Object.keys(_spIds).sort().join(', ')+')',
        ((_spHd.match(/keep their own licences \(([^)]*)\)/)||[])[1]||''), Object.keys(_spIds).sort().join(', '));
      t('antetul dist: „Source code:” exact cand COUNTRY.app.sourceUrl e completat',
        _spCo.app.sourceUrl?_spHd.indexOf('\n  Source code: '+_spCo.app.sourceUrl+'\n')>=0:!/Source code:/.test(_spHd), true);
    }
  }
  {
    // 0.44 (P3) - licenta in aplicatie: textele verbatim (APP_LICENSES din LICENSE si LICENSES/), termenii aprobati (§D3c), sursa publica
    console.log('\n── 0.44 (P3): licenta in aplicatie ──');
    var _lr=path.join(__dirname,'..'),_lm=function(b){return require('crypto').createHash('md5').update(b).digest('hex')};
    var _lc=vm.createContext({});vm.runInContext(fs.readFileSync(SRC+'licenses.js','utf8')+';this.A=APP_LICENSES',_lc);var _la=_lc.A||{};
    t('APP_LICENSES: EUPL-1.2 EN = fisierul oficial (md5 c075d276…), RO cu BOM + CRLF puse la loc = fisierul oficial (d9cee60f…), CC BY-SA 4.0 = LICENSES (b296faaa…)',
      [_lm(_la.eupl_en||''),_lm(Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),Buffer.from((_la.eupl_ro||'').replace(/\n/g,'\r\n'))])),_lm(_la.cc_by_sa_en||'')].join(' '),
      'c075d2767167a2355b23392018a1cbbd d9cee60fd6e7c0f6a6778c7401546ce4 b296faaab9c17d5874fd17967df54736');
    var _lco=new Function(fs.readFileSync(SRC+'country/eu.js','utf8')+'\nreturn COUNTRY;')();
    t('COUNTRY.app.sourceUrl = repo-ul public (D1 = V3; EUPL art. 5, furnizarea codului sursa)', _lco.app.sourceUrl, 'https://github.com/crstefan-lab/eu-ipc-manager');
    // §D3c, ajustarea 1: aplicatia data mai departe neschimbata respecta licenta, pentru ca fisierul are mentiunile, textul licentei si adresa sursei
    var _lDist=path.join(_lr,'dist','index.html');
    if(!fs.existsSync(_lDist)){t('dist/index.html exista (node build.js inaintea suitei)',false,true)}
    else{
      var _lD=fs.readFileSync(_lDist,'utf8'),_lHd=(_lD.match(/^<!DOCTYPE html>\n(<!--[\s\S]*?-->)/)||[])[1]||'';
      var _lJs=function(x){return JSON.stringify(x).slice(1,-1)};
      t('dist: mentiunile (copyright, „Licensed under the EUPL”, SPDX), textul licentei (EUPL-1.2 EN si RO, CC BY-SA 4.0, intregi) si adresa codului sursa',
        [/Copyright \(c\) 2025-2026 Dr\. Chitu Robert Stefan/.test(_lHd),/Licensed under the EUPL/.test(_lHd),/SPDX-License-Identifier: EUPL-1\.2/.test(_lHd),
         _lD.indexOf(_lJs(_la.eupl_en))>=0,_lD.indexOf(_lJs(_la.eupl_ro))>=0,_lD.indexOf(_lJs(_la.cc_by_sa_en))>=0,
         _lHd.indexOf('Source code: '+_lco.app.sourceUrl)>=0].join(), 'true,true,true,true,true,true,true');
    }
    var _lcfg=fs.readFileSync(SRC+'config.js','utf8');
    t('termenii (RO + EN): EUPL-1.2, aplicatia data mai departe neschimbata respecta licenta, limitarea raspunderii in limitele art. 7 si 8',
      ['Codul aplicatiei este distribuit sub Licenta Publica a Uniunii Europene v. 1.2 (EUPL-1.2).','The application code is distributed under the European Union Public Licence v. 1.2 (EUPL-1.2).',
       'Aplicatia data mai departe neschimbata respecta licenta: fisierul contine mentiunile, textul licentei si adresa codului sursa.',
       'The application passed on unchanged complies with the licence: the file carries the notices, the licence text and the address of the source code.',
       'in limitele articolelor 7 si 8 din EUPL-1.2 si ale legii aplicabile.','within the limits of Articles 7 and 8 of the EUPL-1.2 and of the applicable law.',
       'sub alta licenta decat EUPL-1.2 sau o versiune ulterioara a ei','under a licence other than the EUPL-1.2 or a later version of it'].filter(function(x){return _lcfg.indexOf(x)<0}).join(' | '), '');
    // licenta veche (CC BY-NC-SA) nu mai apare nicaieri in afara copiei manual.js, unde fiecare aparitie e acoperita de o fraza din manual_eu.js
    var _lOld=/NC-SA|NonCommercial|NeComercial|necomercial|Non-commercial use/i,_lOldFiles=_spFiles.filter(function(f){var x=fs.readFileSync(f,'utf8');if(/[\\/]ajutor\.js$/.test(f)){var i=x.indexOf('const CHANGELOG=['),j=x.indexOf('];',i);if(i>=0&&j>i)x=x.slice(0,i)+x.slice(j)}return f.indexOf(path.join(_lr,'src'))===0&&!/manual(_eu)?\.js$/.test(f)&&_lOld.test(x)})
      .concat(['styles.css','index.html'].filter(function(f){return _lOld.test(fs.readFileSync(path.join(_lr,'src',f),'utf8'))}));
    t('CC BY-NC-SA nu mai apare in src (in afara de manual.js / manual_eu.js si de istoricul din CHANGELOG)', _lOldFiles.map(function(f){return path.relative(_lr,f)}).join(', '), '');
    var _lMan=(fs.readFileSync(SRC+'manual.js','utf8').match(/CC BY-NC-SA 4\.0/g)||[]).length,_lMe=fs.readFileSync(SRC+'manual_eu.js','utf8');
    t('manual.js: fiecare „CC BY-NC-SA 4.0” e inlocuit la afisare de o fraza fara conditie din manual_eu.js (EUPL-1.2)',
      [_lMan,(_lMe.match(/_manP\('intro','(?:ro|en)',null,'[^']*CC BY-NC-SA 4\.0[^']*','[^']*EUPL-1\.2[^']*'\)/g)||[]).length].join(), '2,2');
  }
  {
    // 0.44 (P4) - poarta instantaneului public (eu-tools/public_export.js): o fixtura pe fiecare fel de scapare. Valorile de test se construiesc
    // la rulare (un CNP valid, o cale din Drive, o cheie), ca acest fisier sa nu le contina scrise.
    console.log('\n── 0.44 (P4): poarta instantaneului public, pe fixturi ──');
    var _pe=require(path.join(__dirname,'eu-tools','public_export.js')),_H='// SPDX-License-Identifier: EUPL-1.2\n// SPDX-FileCopyrightText: 2025-2026 Test\n';
    var _mkCnp=function(b){var w=[2,7,9,1,4,6,3,5,8,2,7,9],t=0;for(var i=0;i<12;i++)t+=(+b[i])*w[i];var c=t%11;if(c===10)c=1;return b+c};
    var _cnp=_mkCnp('180010140012'),_cnp2=_mkCnp('290020240013');
    var _sh=function(x){return require('crypto').createHash('sha256').update(x).digest('hex')};
    var _fx={'src/js/ok.js':_H+'var a=1;\n','src/js/nohdr.js':'var a=1;\n','dev-tools/test_xdr_engine.js':_H+"var c='"+_cnp+"';\n",'src/js/cnp.js':_H+"var c='"+_cnp+"';\n",
      'src/js/drive.js':_H+"var p='"+'G:/My'+' Drive'+"/x';\n",'src/js/key.js':_H+"var k='AIza"+'x'.repeat(35)+"';\n",'src/js/mail.js':_H+"// a@b someone.private@example.org si contact@example.org\n",
      'src/js/name.js':_H+'// Testtoken scris in comentariu\n','src/js/name2.js':_H+'// spitalul Testtokenului, lipit de terminatie\n','CLAUDE.md':'note','dev-tools/eu-tools/INVESTIGATIE_9.md':'note','src/index.html':'<!DOCTYPE html>\n<!--\n  SPDX-License-Identifier: EUPL-1.2\n-->\n'};
    var _fr=_pe.gate({files:_fx,personal:['someone.private@example.org'],cnpDeclared:{'dev-tools/test_xdr_engine.js':[_sh(_cnp)]},terms:['G:/My'+' Drive'],tokenHashes:[{len:9,sha256:_sh('testtoken'),what:'nume de test'}]})
      .map(function(x){return x.file+':'+x.kind}).sort().join(' | ');
    t('poarta: exact constatarile fixturilor (CNP nedeclarat, adresa personala, cale din Drive, cheie, nume dupa suma — si in interiorul unui cuvant —, fara SPDX, in afara listei); CNP-ul declarat, adresa de contact si fisierele curate trec',
      _fr, ['CLAUDE.md:in afara listei','dev-tools/eu-tools/INVESTIGATIE_9.md:in afara listei','src/js/cnp.js:CNP','src/js/drive.js:termen','src/js/key.js:cheie','src/js/mail.js:adresa personala','src/js/name.js:nume','src/js/name2.js:nume','src/js/nohdr.js:SPDX'].sort().join(' | '));
    // 0.44 (P4 b): CNP-urile declarate sunt valori (SHA-256), nu un numar: acelasi CNP repetat trece, un CNP declarat inlocuit cu alt CNP valid opreste
    var _cd={'dev-tools/test_xdr_engine.js':[_sh(_cnp)]};
    t('poarta: CNP-ul declarat repetat trece; inlocuit cu alt CNP valid (acelasi numar de aparitii) e constatare',
      [_pe.gate({files:{'dev-tools/test_xdr_engine.js':_H+"'"+_cnp+"','"+_cnp+"'"},cnpDeclared:_cd}).length,_pe.gate({files:{'dev-tools/test_xdr_engine.js':_H+"'"+_cnp+"','"+_cnp2+"'"},cnpDeclared:_cd}).map(function(x){return x.kind}).join()].join(' '), '0 CNP');
    t('poarta: detaliile nu repeta valorile gasite (CNP-ul, adresa)', JSON.stringify(_pe.gate({files:_fx,personal:['someone.private@example.org'],cnpDeclared:{}})).indexOf(_cnp)<0&&JSON.stringify(_pe.gate({files:_fx,personal:['someone.private@example.org']})).indexOf('someone.private')<0, true);
    t('lista permisa: notele interne, portarea RO, ref/ si copiile RO raman afara; sursa, licentele, testele si uneltele intra',
      ['CLAUDE.md','dev-tools/eu-tools/INVESTIGATIE_0.44.md','dev-tools/eu-tools/VERIFICARE_0.44_2026-11-09.md','dev-tools/PORTARE_RO_R5.md','dev-tools/AUDIT_VIZUAL_2026-09-30.md','dev-tools/DEFECTE_DEMO_2026-09-30.md',
       'dev-tools/portare_ro_semnalari/x.patch','dev-tools/eu-tools/ref/ReferencePPS.mdb','dev-tools/eu-tools/ref/README.md','dev-tools/ro_suite/run.js','dev-tools/ro_suite/test_atp.js','dev-tools/audit_vizual_demo.html','dev-tools/eu-tools/KPI_CARDS_0.32.md']
        .filter(_pe.allowed).join(',')+' / '+
      ['src/js/core.js','src/lib/LIBRARIES.md','LICENSE','LICENSES/CC-BY-SA-4.0.txt','README.md','CITATION.cff','CONTRIBUTING.md','build.js','dev-tools/test_xdr_engine.js','dev-tools/test_pure.js','dev-tools/demo/iaam.js','dev-tools/eu-tools/public_export.js','dev-tools/eu-tools/sync2/boot.js','profiles/RO.json','docs/PPS_IR_SCHEMA.md','.github/workflows/build.yml']
        .filter(function(f){return !_pe.allowed(f)}).join(','), ' / ');
    // 0.44 (P4 c): termenii privati ai portii stau in eu-tools/public_gate.private.json (repo-ul privat), nu in unealta, care e publica
    var _pgF=path.join(__dirname,'eu-tools','public_gate.private.json'),_pgSrc=fs.readFileSync(path.join(__dirname,'eu-tools','public_export.js'),'utf8');
    t('fisierul privat al portii nu e pe lista permisa (nu intra in instantaneu), iar unealta nu contine sume de 64 hex in afara CNP-urilor declarate',
      [_pe.allowed('dev-tools/eu-tools/public_gate.private.json'),(_pgSrc.match(/[0-9a-f]{64}/g)||[]).filter(function(h){return !Object.keys(_pe.PUBLIC_CNP_DECLARED).some(function(f){return _pe.PUBLIC_CNP_DECLARED[f].indexOf(h)>=0})}).length].join(), 'false,0');
    if(fs.existsSync(_pgF)){
      var _pg=_pe.loadPrivate(_pgF);
      t('repo-ul privat: fisierul privat se citeste (o suma de 5 litere pentru numele spitalului, termenii de cale), iar termenii lui nu apar in unealta',
        [!!_pg,_pg&&_pg.tokenHashes.length,_pg&&_pg.tokenHashes[0].len,_pg&&_pg.terms.length>=3,_pg&&_pg.terms.every(function(x){return _pgSrc.indexOf(x)<0})].join(), 'true,1,5,true,true');
      var _pgR=require('child_process').spawnSync(process.execPath,[path.join(__dirname,'eu-tools','public_export.js'),path.join(require('os').tmpdir(),'ipcm-nogate-'+process.pid)],{encoding:'utf8',env:Object.assign({},process.env,{PUBLIC_GATE_PRIVATE:path.join(require('os').tmpdir(),'ipcm-nu-exista.json')})});
      t('repo-ul privat: fara fisierul privat exportul se opreste (cod 2), inainte sa copieze ceva', [_pgR.status,/lipseste fisierul privat al portii/.test(_pgR.stdout),fs.existsSync(path.join(require('os').tmpdir(),'ipcm-nogate-'+process.pid))].join(), '2,true,false');
      // P4 (d): un fisier privat golit ({"terms":[],"tokenHashes":[]}) nu e valid: exportul se opreste ca fara fisier
      var _pgE=path.join(require('os').tmpdir(),'ipcm-gate-empty-'+process.pid+'.json');fs.writeFileSync(_pgE,'{"terms":[],"tokenHashes":[]}');
      var _pgR2=require('child_process').spawnSync(process.execPath,[path.join(__dirname,'eu-tools','public_export.js'),path.join(require('os').tmpdir(),'ipcm-nogate2-'+process.pid)],{encoding:'utf8',env:Object.assign({},process.env,{PUBLIC_GATE_PRIVATE:_pgE})});
      try{fs.unlinkSync(_pgE)}catch(e){}
      t('repo-ul privat: un fisier privat cu liste goale e refuzat (loadPrivate null; exportul se opreste, cod 2, nimic copiat)',
        [_pe.loadPrivate===undefined?'?':(function(){var f=path.join(require('os').tmpdir(),'ipcm-gate-empty2-'+process.pid+'.json');fs.writeFileSync(f,'{"terms":[],"tokenHashes":[]}');var r=_pe.loadPrivate(f);fs.unlinkSync(f);return r})(),_pgR2.status,/lipseste fisierul privat al portii/.test(_pgR2.stdout),fs.existsSync(path.join(require('os').tmpdir(),'ipcm-nogate2-'+process.pid))].join(), ',2,true,false');
    } else console.log('  SARIT: public_gate.private.json nu e in instantaneul public (asa trebuie); verificarea lui ruleaza in repo-ul privat');
  }
  {
    // 0.44 (P5) - workflow-ul Actions al repo-ului public. In repo-ul privat sta in dev-tools/public/workflows/ (nu ruleaza; .github/ nu exista
    // aici), in instantaneu in .github/workflows/ (public_export.js, PUBLIC_MAP). Testul il citeste de unde e.
    console.log('\n── 0.44 (P5): workflow-ul build-release (repo-ul public) ──');
    var _wr=path.join(__dirname,'..'),_wPriv=path.join(_wr,'dev-tools','public','workflows','build-release.yml'),_wPub=path.join(_wr,'.github','workflows','build-release.yml');
    var _wF=fs.existsSync(_wPriv)?_wPriv:_wPub,_w=fs.existsSync(_wF)?fs.readFileSync(_wF,'utf8'):'';
    t('workflow-ul exista o singura data: in repo-ul privat doar in dev-tools/public/ (fara .github/workflows, deci nu ruleaza aici), in instantaneu doar in .github/workflows/',
      [!!_w,fs.existsSync(_wPriv)!==fs.existsSync(_wPub),!(fs.existsSync(_wPriv)&&fs.existsSync(path.join(_wr,'.github','workflows')))].join(), 'true,true,true');
    // 1.1 (G4-b, decizia userului, 10.12.2026): test_pure.js isi pune singur TZ=Europe/Bucharest (linia 15), deci bucla pe trei fusuri rula de trei ori
    // acelasi lucru; workflow-ul il ruleaza o data, cu numele pasului adevarat. Functiile de data pe fusuri reale le verifica tz_dates.js (browser, nu in CI).
    t('workflow: npm ci in eu-tools, build, suita, test_pure o data (fusul il pune el); la release build + comparatia md5 + Pages',
      [/npm ci --ignore-scripts/.test(_w)&&/working-directory: dev-tools\/eu-tools/.test(_w),/run: node build\.js/.test(_w),/run: node dev-tools\/test_xdr_engine\.js/.test(_w),
       /\n        run: node dev-tools\/test_pure\.js\n/.test(_w)&&!/for tz in/.test(_w),/if: github\.event_name == 'release'/.test(_w)&&/needs: test/.test(_w),
       /md5sum dist\/index\.html/.test(_w)&&/md5sum dist\/sw\.js/.test(_w),/cp version\.json dist\//.test(_w),/actions\/upload-pages-artifact@v3/.test(_w)&&/actions\/deploy-pages@v4/.test(_w)].join(), 'true,true,true,true,true,true,true,true');
    t('workflow: permisiuni minime (contents: read; pages / id-token doar la release), nota de release prin env (nu in script), fara secrete',
      [/^permissions:\n  contents: read/m.test(_w),(_w.match(/pages: write/g)||[]).length===1,/NOTES: \$\{\{ github\.event\.release\.body \}\}/.test(_w)&&!/run:[^\n]*github\.event\.release\.body/.test(_w)&&(_w.match(/github\.event\.release\.body/g)||[]).length===1,!/secrets\./.test(_w)].join(), 'true,true,true,true');
    // liniile din nota de release scrise de public_export.js sunt exact cele pe care le cauta workflow-ul
    var _wn=require(path.join(__dirname,'eu-tools','public_export.js')).releaseNote({'index.html':'0123456789abcdef0123456789abcdef','sw.js':'fedcba9876543210fedcba9876543210'});
    var _wg=function(re){var m=_wn.match(re);return m?m[0].split(' ')[2]:''};
    t('nota de release (public_export.releaseNote) se potriveste cu tiparele grep din workflow', [_wg(/dist\/index\.html md5: [0-9a-f]{32}/),_wg(/dist\/sw\.js md5: [0-9a-f]{32}/)].join(' ')+' | '+
      [/grep -oE 'dist\/index\\\.html md5: \[0-9a-f\]\{32\}'/.test(_w),/grep -oE 'dist\/sw\\\.js md5: \[0-9a-f\]\{32\}'/.test(_w)].join(), '0123456789abcdef0123456789abcdef fedcba9876543210fedcba9876543210 | true,true');
  }
  {
    // 0.44 (P6) - CITATION.cff face parte din bump: versiunea = APP_VERSION, data = data primei intrari din CHANGELOG
    var _cf=fs.readFileSync(path.join(__dirname,'..','CITATION.cff'),'utf8'),_cv=(_cf.match(/^version: "([^"]+)"/m)||[])[1],_cd=(_cf.match(/^date-released: "([^"]+)"/m)||[])[1];
    var _ca=fs.readFileSync(SRC+'ajutor.js','utf8'),_c0=_ca.match(/\{version:'([^']+)',date:'([^']+)'/);
    t('CITATION.cff: version = APP_VERSION si date-released = data versiunii din CHANGELOG (pasii de bump, 0.44)',
      [_cv,_cd].join(' '), [(fs.readFileSync(SRC+'config.js','utf8').match(/APP_VERSION='([^']+)'/)||[])[1],_c0&&_c0[1]===_cv?_c0[2]:'?'].join(' '));
    // G4-b (3), README-ul public (user si Fable, 10.12.2026): adresa din „Use it” e COUNTRY.app.homeUrl; randul „**Status:**” poarta versiunea
    // (APP_VERSION), deci ramane in urma la primul bump care il uita; README si CONTRIBUTING spun pasul de instalare a uneltelor de test
    // (`npm ci` in dev-tools/eu-tools) inaintea suitei: fara el o clona curata se oprea la 726 de teste („Cannot find module 'acorn'”).
    var _rmV=(fs.readFileSync(SRC+'config.js','utf8').match(/APP_VERSION='([^']+)'/)||[])[1],_rmH=(fs.readFileSync(SRC+'country/eu.js','utf8').match(/homeUrl:\s*'([^']+)'/)||[])[1];
    var _rmT=fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8'),_rmC=fs.readFileSync(path.join(__dirname,'..','CONTRIBUTING.md'),'utf8');
    var _rmS=(_rmT.match(/^\*\*Status:\*\*.*$/m)||[''])[0],_rmI=function(x){var i=x.search(/npm ci[^\n]*/),j=x.indexOf('dev-tools/test_xdr_engine.js');return i>=0&&/dev-tools\/eu-tools/.test(x.slice(Math.max(0,i-60),i+80))&&j>i};
    var _rmU=(_rmT.split(/^## /m).filter(function(x){return /^Use it\b/.test(x)})[0])||'';
    t('README public: adresa din „Use it” = COUNTRY.app.homeUrl; „**Status:**” poarta APP_VERSION; README si CONTRIBUTING: npm ci in dev-tools/eu-tools inaintea suitei',
      [!!_rmH&&_rmU.indexOf(_rmH)>=0, new RegExp('(^|[^0-9.])'+String(_rmV).replace(/\./g,'\\.')+'([^0-9]|\\.(?![0-9])|$)').test(_rmS), _rmI(_rmT), _rmI(_rmC)], [true,true,true,true]);
  }
  {
    // 1.0 G5-i1 (planul §12, punctele 4a–f Fable) - registrul surselor (src/js/sources.js): forma, versiunea la locul numit din cod, md5-ul copiilor
    // din ref/, si invers: fiecare citare gasita in src/js (acte UE, protocoale cu versiune, articole, rapoarte anuale) are o intrare
    var _sc=require(path.join(__dirname,'eu-tools','sources_check.js')),_sr=_sc.check();
    t('registrul surselor la zi cu codul (sources_check.js): '+_sr.sources.length+' de surse, '+Object.keys(_sr.keys).length+' de chei de citare',_sr.errors.join(' | '),'');
    if(_sr.skipped.length)console.log('  SARIT (ref/ nu e in instantaneul public): '+_sr.skipped.join('; '));
    // o citare noua fara intrare e gasita de scanare (nu e in cites, deci ar pica)
    var _cited={};_sr.sources.forEach(function(x){(x.cites||[]).forEach(function(k){_cited[k]=1})});
    var _nk=_sc.scanText('x.js','// Regulation (EU) 2099/7 si EUCAST Expected Resistant Phenotypes v9.9 si protocolul ECDC PPS v7.0').filter(function(k){return !_cited[k]});
    t('scanarea citarilor prinde un act, un document EUCAST si un protocol PPS noi (fara intrare)',_nk.join(', '),'act 2099/7, pps v7.0, eucast v9.9');
    // 1.0 G5 (punctul 3 Fable, 02.12.2026): prima verificare la editori — 12 surse verificate; actele UE si profile_ro raman null (asteptare schimbata, declarat)
    // 1.0 (punctul 3 Fable, 02.12.2026): si actele UE si profile_ro verificate (datele Oficiului pentru Publicatii + capturile userului); doar
    // articolele (cadenta none) raman null (asteptare schimbata, declarat)
    t('registrul: cadentele, Magiorakos si Kadri cu cadenta none si fara lastChecked; toate celelalte 22 verificate la 02.12.2026',
      [_sr.sources.filter(function(x){return x.cadence==='none'}).map(function(x){return x.id+'='+x.lastChecked}).sort().join(','),_sr.sources.filter(function(x){return x.cadence!=='none'&&x.lastChecked==='2026-12-02'}).length].join(' | '),
      'kadri=null,magiorakos=null | 22');
    if(fs.existsSync(path.join(__dirname,'eu-tools','ref','atc_ddd_2026.json'))){
      var _dd=require(path.join(__dirname,'eu-tools','atc_ddd_check.js')).compare(JSON.parse(fs.readFileSync(path.join(__dirname,'eu-tools','ref','atc_ddd_2026.json'),'utf8')));
      // 1.0 D5 (planul §14): referinta are randul fiecarui cod (100, din nota lui Fable); verificarea compara si dddRoute, unitatea, dddForm,
      // dddInhRef. Pana la D5 erau 5 coduri (J01XX) si restul neverificate (asteptare schimbata, declarat)
      // 1.0 D6: J01EE01 verificat (lista produselor combinate), P01AB01 adaugat (egal, cu limita rectala): 97 -> 99 egale, limitele (asteptare schimbata, declarat)
      t('DDD-urile din ATB_LIST fata de indexul ATC/DDD (ref/atc_ddd_2026.json): 0 diferente, 0 neverificate, 99 egale; limitele declarate (4: A07AA02 intreg, celelalte o doza); J05AX09 doar in referinta',
        [_dd.diff.length,_dd.unref.length,_dd.ok.length,_dd.limits.map(function(x){return x.atc}).join(','),_dd.notInApp.join(',')].join(' | '),'0 | 0 | 99 | A07AA02,J01CA01,J01FA01,P01AB01 | J05AX09');
      var _ref2=JSON.parse(fs.readFileSync(path.join(__dirname,'eu-tools','ref','atc_ddd_2026.json'),'utf8'));
      _ref2.ddd.J01GB01.doses[1].v=0.31;_ref2.ddd.J01CA01.doses[1].v=2;_ref2.ddd.J01XB01.doses[2].unit='g';_ref2.ddd.J02AA01.doses[1].v=200;_ref2.ddd.J01DB04.doses[0].v=2;delete _ref2.ddd.J01DD04;
      var _dd2=require(path.join(__dirname,'eu-tools','atc_ddd_check.js')).compare(_ref2);
      t('atc_ddd_check prinde o diferenta pe fiecare regula: forma inhalatorie, calea, unitatea, forma lipidica, doza simpla; un cod fara rand = neverificat',
        [_dd2.diff.map(function(x){return x.atc+':'+x.why.join('+')}).join(','),_dd2.unref.join(',')].join(' | '),'J01CA01:dddRoute.P,J01DB04:ddd,J01GB01:dddInhRef,J01XB01:unit MU / index g,J02AA01:dddForm.lipid | J01DD04');
    }else console.log('  SARIT: ref/atc_ddd_2026.json nu e in instantaneul public (D4)');
    var _due=require(path.join(__dirname,'eu-tools','sources_due.js')).due;
    t('sources_due: none niciodata; null = scadent; annual-jan dupa anul verificarii; biennial la 24 de luni; irregular la 6 luni',
      [_due({cadence:'none',lastChecked:null},'2027-01-05'),_due({cadence:'annual-jan',lastChecked:null},'2027-01-05'),_due({cadence:'annual-jan',lastChecked:'2026-12-01'},'2026-12-31'),
       _due({cadence:'annual-jan',lastChecked:'2026-12-01'},'2027-01-02'),_due({cadence:'annual-nov',lastChecked:'2026-11-20'},'2027-10-30'),_due({cadence:'annual-nov',lastChecked:'2026-11-20'},'2027-11-01'),
       _due({cadence:'biennial',lastChecked:'2026-11-30'},'2028-11-29'),_due({cadence:'biennial',lastChecked:'2026-11-30'},'2028-11-30'),_due({cadence:'irregular',lastChecked:'2026-12-01'},'2027-06-01')].join(),
      'false,true,false,true,false,true,false,true,true');
  }
  // 1.2 (PLAN_TEME_2026-12-13.md) - temele de culori: 9 teme x meniul (alb / nuantat / colorat in modul deschis, inchis / colorat in modul intunecat),
  // generate de dev-tools/eu-tools/teme_css.js din ref/teme/culori-teme.json; alegerea e a calculatorului.
  (function(){
    console.log('\n── 1.2 (PLAN_TEME): temele de culori ──');
    // sursa temelor (ref/) ramane privata (D4): in instantaneul public blocul e SARIT, ca la ReferencePPS.mdb
    if(!fs.existsSync(path.join(__dirname,'eu-tools','ref','teme','culori-teme.json'))){console.log('  SARIT: ref/teme/culori-teme.json nu e in instantaneul public (D4); generatorul temelor se verifica in repo-ul privat');return}
    var tm=require(path.join(__dirname,'eu-tools','teme_map.js')),css=fs.readFileSync(SRC+'../styles.css','utf8'),pj=fs.readFileSync(SRC+'palette.js','utf8');
    var gen='';try{gen=require('child_process').execFileSync(process.execPath,[path.join(__dirname,'eu-tools','teme_css.js'),'--check'],{encoding:'utf8'})}catch(e){gen='ESEC '+(e.stdout||e.message)}
    t('blocurile TEME (styles.css, palette.js) sunt la zi cu generatorul si nicio pereche nu e sub prag (teme_css.js --check)', /^teme_css: la zi/.test(gen), true);
    var jsn=JSON.parse(fs.readFileSync(path.join(__dirname,'eu-tools','ref','teme','culori-teme.json'),'utf8'));
    var ids=(jsn.teme||jsn.themes||[]).map(function(x){return x.id});
    var sb={THEMES:null};vm.createContext(sb);vm.runInContext(pj.slice(pj.indexOf('// TEME (generat'),pj.indexOf('// /TEME')),sb);
    t('THEMES (palette.js) = temele din culori-teme.json, in aceeasi ordine; implicita Bleumarin, meniul implicit colorat',
      [sb.THEMES.map(function(x){return x.id}).join(), sb.THEME_DEFAULT, sb.THEME_MENU_DEFAULT, sb.THEME_MENUS.join()], [tm.T.map(function(x){return x.id}).join(), 'bleumarin', 'colorat', 'alb,nuantat,colorat']);
    t('culori-teme.json are 9 teme', tm.T.length, 9);
    var bl=css.slice(css.indexOf('/* TEME (generat'),css.indexOf('/* /TEME */'));
    var miss=[];tm.T.forEach(function(x){var q='html[data-theme="'+x.id+'"]';
      [q+'{',q+'[data-menu="alb"]{',q+'[data-menu="nuantat"]{',q+'[data-menu="colorat"]{',q+' .dark{',q+'[data-menu="colorat"] .dark{','.th-dots[data-th="'+x.id+'"] i:nth-child(3){'].forEach(function(s){if(bl.indexOf(s)<0)miss.push(s)})});
    t('fiecare tema are cele sase reguli (baza, trei meniuri deschise, intunecat, meniul colorat intunecat) si mostrele cardului', miss.join(' ')||'toate', 'toate');
    // cernelurile starilor (--c-ok, --c-warn-ink, --c-alarm, --c-info) apar doar in temele unde au trebuit ridicate la 4,5:1; in rest raman cele din PALETA
    var opt=/^--c-(ok|warn-ink|alarm|info)$/,kb=function(x,d){return Object.keys(tm.base(x,d)).filter(function(k){return !opt.test(k)}).sort().join()};
    var k0=kb(tm.T[0],false),k1=kb(tm.T[0],true),km={};
    t('aceleasi jetoane in fiecare tema (baza deschisa / intunecata, fiecare meniu; cernelurile starilor doar unde au fost ridicate)', tm.T.filter(function(x){
      return kb(x,false)!==k0||kb(x,true)!==k1||
        ['alb','nuantat','colorat'].concat(['inchis','colorat']).some(function(m,i){var k=Object.keys(tm.menu(x,i>2,m)).sort().join(),id=(i>2?'d':'l')+m;if(km[id]===undefined)km[id]=k;return km[id]!==k})}).map(function(x){return x.id}).join()||'aceleasi', 'aceleasi');
    var bad=[];tm.T.forEach(function(x){tm.checks(x).forEach(function(c){if(!c.ok)bad.push(x.id+' '+c.mod+' '+c.n)})});
    t('contrastul fiecarei perechi verificate (text 4,5:1 deschis / 6,35:1 intunecat, chenare 3:1), in toate cele 45 de combinatii', bad.join('; ')||'0', '0');
    var pk=fs.readFileSync(SRC+'sync.js','utf8');pk=pk.slice(pk.indexOf('const protectedKeys=['),pk.indexOf('];',pk.indexOf('const protectedKeys=[')));
    t('tema si meniul sunt ale calculatorului (protectedKeys)', [/'theme'/.test(pk),/'theme_menu'/.test(pk)].join(), 'true,true');
    var ui=fs.readFileSync(SRC+'ui.js','utf8'),fx=function(n){var i=ui.indexOf('function '+n+'(');return ui.slice(i,ui.indexOf('\n',i))};
    vm.runInContext(fx('themeId')+'\n'+fx('themeMenu'),sb);
    t('o valoare necunoscuta (veche, stricata, goala) cade pe implicite', [sb.themeId('mare'),sb.themeId('xyz'),sb.themeId(''),sb.themeId(null),sb.themeMenu('alb'),sb.themeMenu('rosu'),sb.themeMenu(undefined)].join(),
      'mare,bleumarin,bleumarin,bleumarin,alb,colorat,colorat');
    t('applyDark pune tema si meniul pe <html>, inaintea clasei dark', (function(){var i=ui.indexOf('function applyDark('),b=ui.slice(i,ui.indexOf('\n}',i));
      return b.indexOf("setAttribute('data-theme'")>0&&b.indexOf("setAttribute('data-menu'")>0&&b.indexOf("setAttribute('data-theme'")<b.indexOf("classList.toggle('dark'")})(), true);
    t('fara tema (atributele lipsesc) raman valorile de pana la teme: blocul TEME e doar pe html[data-theme], la sfarsitul fisierului',
      [bl.replace(/\/\*[\s\S]*?\*\//g,'').split('\n').filter(function(l){return l&&!/^html\[data-theme="[a-z]+"\]/.test(l)&&!/^\.th-dots\[data-th="[a-z]+"\]/.test(l)}).length, css.indexOf('/* /TEME */')>css.lastIndexOf('}',css.indexOf('/* TEME (generat'))].join(), '0,true');
  })();
  // 0.42 (Q0, D1) - testele pe logica pura: dev-tools/test_pure.js, pe contextul complet al aplicatiei (eu-tools/app_ctx.js), ca proces
  // copil cu TZ=Europe/Bucharest in mediu; numarul lui intra in total, iar cele cunoscute (PURE_KNOWN, D2) se numara la OK ca in RO_DIFF.
  (function(){
    var pr;
    try{pr=JSON.parse(require('child_process').execFileSync(process.execPath,[path.join(__dirname,'test_pure.js'),'--json'],
      {encoding:'utf8',maxBuffer:64*1024*1024,env:Object.assign({},process.env,{TZ:'Europe/Bucharest'})}))}
    catch(e){console.log('\nFAIL  dev-tools/test_pure.js nu a rulat: '+e.message);fail++;return}
    console.log('\n══ Logica pura: dev-tools/test_pure.js ══');
    pr.lines.forEach(function(l){console.log(l)});
    pass+=pr.ok+pr.known;fail+=pr.fail.length;
    console.log('-> test_pure: '+pr.ok+' OK, '+pr.known+' cunoscute (PURE_KNOWN), '+pr.fail.length+' esuate'+(pr.fail.length?':\n   '+pr.fail.join('\n   '):''));
  })();
  console.log('\n'+pass+' OK, '+fail+' esuate.');
  process.exit(fail?1:0);
})();

