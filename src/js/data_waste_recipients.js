// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM - Catalog tipuri RECIPIENTE deseuri (v12.98)
// Conform Ord. MS 1226/2012 + HG 856/2002 (codificare HEW 18 01 xx)
// 5 categorii standard + 12 dimensiuni pre-populate.
// User extinde / editeaza in catalog. Forecast automatic in raport.
// ═════════════════════════════════════════════════════════════

// Categorii deseuri medicale conform Ord. MS 1226/2012
var WASTE_CATEGORIES=[
  {id:'taietoare',label:'Taietoare-intepatoare',labelEn:'Sharps',color:'#7C0A0A',codes:['18 01 01','18 01 03'],desc:'Ace, lame, sticla cioburi, alte obiecte ascutite'},
  {id:'infectioase',label:'Infectioase',labelEn:'Infectious',color:'#B45309',codes:['18 01 03'],desc:'Materiale contaminate cu lichide biologice'},
  {id:'anatomopat',label:'Anatomo-patologice',labelEn:'Anatomical / pathological',color:'#9333EA',codes:['18 01 02','18 01 03'],desc:'Fragmente, organe, tesuturi umane'},
  {id:'chimice',label:'Chimice / farmaceutice',labelEn:'Chemical / pharmaceutical',color:'#0891B2',codes:['18 01 06','18 01 08','18 01 09'],desc:'Substante chimice, citostatice, medicamente expirate'},
  {id:'menajere',label:'Asimilabile menajer',labelEn:'Household-type (non-hazardous)',color:'#475467',codes:['18 01 04'],desc:'Deseuri ne-periculoase din activitati medicale'}
];

// Tipuri recipiente conform ord. 1226/2012
var WASTE_CONTAINER_TYPES=[
  {id:'cutie_rigida',label:'Cutie rigida (carton intarit / plastic)',labelEn:'Rigid box (reinforced cardboard / plastic)',colorReq:'galben',innerBag:false},
  {id:'sac',label:'Sac (polietilena)',labelEn:'Bag (polyethylene)',colorReq:'galben_negru',innerBag:false},
  {id:'container_etans',label:'Container etans (plastic rigid)',labelEn:'Leak-proof container (rigid plastic)',colorReq:'galben',innerBag:false},
  {id:'container_cu_sac',label:'Container cu sac interior',labelEn:'Container with inner bag',colorReq:'galben',innerBag:true}
];

// Culori standard
var WASTE_COLORS=[
  {id:'galben',label:'Galben (deseuri periculoase)',labelEn:'Yellow (hazardous waste)',hex:'#FCD34D'},
  {id:'negru',label:'Negru (asimilabile menajere)',labelEn:'Black (household-type waste)',hex:'#374151'},
  {id:'transparent',label:'Transparent (asimilabile menajere)',labelEn:'Transparent (household-type waste)',hex:'#E5E7EB'},
  {id:'rosu',label:'Rosu (anatomopatologice - optional)',labelEn:'Red (anatomical - optional)',hex:'#DC2626'}
];

// Default-uri pre-populate (12 tipuri reprezentative). Greutati estimative spital.
// Seeded into the configuration on request (names are saved and matched): seed language = the interface language when the button is
// pressed (0.40 M4, D6; the Romanian edition keeps its own language until M7). Both lists are kept; defaultWasteRecipients() picks one.
var _DWR_EN=[
  // Sharps (rigid boxes, no inner bag)
  {name:'1L sharps box',category:'taietoare',waste_codes:['18 01 01','18 01 03'],container_type:'cutie_rigida',color:'galben',capacity_L:1,capacity_kg:0.4,needs_inner_bag:false},
  {name:'3L sharps box',category:'taietoare',waste_codes:['18 01 01','18 01 03'],container_type:'cutie_rigida',color:'galben',capacity_L:3,capacity_kg:1.2,needs_inner_bag:false},
  {name:'5L sharps box',category:'taietoare',waste_codes:['18 01 01','18 01 03'],container_type:'cutie_rigida',color:'galben',capacity_L:5,capacity_kg:2,needs_inner_bag:false},
  {name:'10L sharps box',category:'taietoare',waste_codes:['18 01 01','18 01 03'],container_type:'cutie_rigida',color:'galben',capacity_L:10,capacity_kg:4,needs_inner_bag:false},
  // Infectious (yellow bags)
  {name:'30L yellow bag, infectious',category:'infectioase',waste_codes:['18 01 03'],container_type:'sac',color:'galben',capacity_L:30,capacity_kg:4.5,needs_inner_bag:false},
  {name:'60L yellow bag, infectious',category:'infectioase',waste_codes:['18 01 03'],container_type:'sac',color:'galben',capacity_L:60,capacity_kg:9,needs_inner_bag:false},
  {name:'120L yellow bag, infectious',category:'infectioase',waste_codes:['18 01 03'],container_type:'sac',color:'galben',capacity_L:120,capacity_kg:18,needs_inner_bag:false},
  // Anatomical / pathological (heavy-duty yellow bags)
  {name:'30L yellow bag, anatomical',category:'anatomopat',waste_codes:['18 01 02'],container_type:'sac',color:'galben',capacity_L:30,capacity_kg:6,needs_inner_bag:false},
  {name:'60L yellow bag, anatomical',category:'anatomopat',waste_codes:['18 01 02'],container_type:'sac',color:'galben',capacity_L:60,capacity_kg:12,needs_inner_bag:false},
  // Chemical (leak-proof containers, max 5L)
  {name:'5L leak-proof container, chemical',category:'chimice',waste_codes:['18 01 06','18 01 08','18 01 09'],container_type:'container_etans',color:'galben',capacity_L:5,capacity_kg:5,needs_inner_bag:false},
  // Household-type (black/transparent bag)
  {name:'60L black bag, household-type',category:'menajere',waste_codes:['18 01 04'],container_type:'sac',color:'negru',capacity_L:60,capacity_kg:8,needs_inner_bag:false},
  {name:'120L black bag, household-type',category:'menajere',waste_codes:['18 01 04'],container_type:'sac',color:'negru',capacity_L:120,capacity_kg:16,needs_inner_bag:false}
],_DWR_RO=[
  // Taietoare-intepatoare (cutii rigide, fara sac interior)
  {name:'Cutie 1L taietoare-intepatoare',category:'taietoare',waste_codes:['18 01 01','18 01 03'],container_type:'cutie_rigida',color:'galben',capacity_L:1,capacity_kg:0.4,needs_inner_bag:false},
  {name:'Cutie 3L taietoare-intepatoare',category:'taietoare',waste_codes:['18 01 01','18 01 03'],container_type:'cutie_rigida',color:'galben',capacity_L:3,capacity_kg:1.2,needs_inner_bag:false},
  {name:'Cutie 5L taietoare-intepatoare',category:'taietoare',waste_codes:['18 01 01','18 01 03'],container_type:'cutie_rigida',color:'galben',capacity_L:5,capacity_kg:2,needs_inner_bag:false},
  {name:'Cutie 10L taietoare-intepatoare',category:'taietoare',waste_codes:['18 01 01','18 01 03'],container_type:'cutie_rigida',color:'galben',capacity_L:10,capacity_kg:4,needs_inner_bag:false},
  // Infectioase (saci galbeni)
  {name:'Sac galben 30L infectioase',category:'infectioase',waste_codes:['18 01 03'],container_type:'sac',color:'galben',capacity_L:30,capacity_kg:4.5,needs_inner_bag:false},
  {name:'Sac galben 60L infectioase',category:'infectioase',waste_codes:['18 01 03'],container_type:'sac',color:'galben',capacity_L:60,capacity_kg:9,needs_inner_bag:false},
  {name:'Sac galben 120L infectioase',category:'infectioase',waste_codes:['18 01 03'],container_type:'sac',color:'galben',capacity_L:120,capacity_kg:18,needs_inner_bag:false},
  // Anatomo-patologice (saci galbeni rezistenti)
  {name:'Sac galben 30L anatomo-patologic',category:'anatomopat',waste_codes:['18 01 02'],container_type:'sac',color:'galben',capacity_L:30,capacity_kg:6,needs_inner_bag:false},
  {name:'Sac galben 60L anatomo-patologic',category:'anatomopat',waste_codes:['18 01 02'],container_type:'sac',color:'galben',capacity_L:60,capacity_kg:12,needs_inner_bag:false},
  // Chimice (containere etanse, max 5L Ord. 1226)
  {name:'Container etans 5L chimic',category:'chimice',waste_codes:['18 01 06','18 01 08','18 01 09'],container_type:'container_etans',color:'galben',capacity_L:5,capacity_kg:5,needs_inner_bag:false},
  // Asimilabile menajere (sac negru/transparent)
  {name:'Sac negru 60L menajer',category:'menajere',waste_codes:['18 01 04'],container_type:'sac',color:'negru',capacity_L:60,capacity_kg:8,needs_inner_bag:false},
  {name:'Sac negru 120L menajer',category:'menajere',waste_codes:['18 01 04'],container_type:'sac',color:'negru',capacity_L:120,capacity_kg:16,needs_inner_bag:false}
];
function defaultWasteRecipients(){return (typeof _seedEn==='function'?_seedEn():COUNTRY.app.defaultLang==='en')?_DWR_EN:_DWR_RO}

// Helpers
function _wasteCatLabel(id){var c=WASTE_CATEGORIES.find(function(x){return x.id===id});return c?((CFG.lang==='en'&&c.labelEn)||c.label):id}
function _wasteCatColor(id){var c=WASTE_CATEGORIES.find(function(x){return x.id===id});return c?c.color:'#6B7280'}
function _wasteCtypeLabel(id){var t=WASTE_CONTAINER_TYPES.find(function(x){return x.id===id});return t?((CFG.lang==='en'&&t.labelEn)||t.label):id}
function _wasteColorHex(id){var c=WASTE_COLORS.find(function(x){return x.id===id});return c?c.hex:'#6B7280'}

// Genereaza ID unic pentru recipient
function _wasteRecipId(){return 'wr_'+Date.now()+'_'+Math.random().toString(36).substr(2,5)}

// v13.62 - normalizare inainte de comparatie: CFG.waste_codes foloseste codurile OFICIALE, cu
// asterisc pentru periculoase („18 01 03*", „18 01 06*", „18 01 08*"), in timp ce catalogul de
// recipiente le declara fara. Comparatia era exacta, deci tocmai codurile periculoase — cel mai
// mare volum din spital — nu se mapau NICIODATA la un recipient: in forecast aparea „Niciun
// recipient mapat la acest cod", chiar imediat dupa ce userul apasase „Pre-populeaza categorii
// standard". Normalizarea repara si configurarile deja salvate, in ambele sensuri.
function _wcNorm(code){return String(code==null?'':code).replace(/\*/g,'').replace(/\s+/g,' ').trim().toUpperCase()}
function _wcHas(list,code){var t=_wcNorm(code);return (list||[]).some(function(c){return _wcNorm(c)===t})}

// Returneaza primul recipient potrivit pentru un cod deseu (cel mai mic capacity_kg pentru utilizare flexibila)
function getRecipientForWasteCode(code){
  if(!CFG.waste_recipients)return null;
  var matches=CFG.waste_recipients.filter(function(r){return _wcHas(r.waste_codes,code)});
  if(matches.length===0)return null;
  // v0.12 - intai recipientele categoriei PROPRII a codului (categoria care il are primul in lista: 18 01 03 →
  // infectioase, 18 01 01 → taietoare), abia apoi celelalte. Setul standard pune 18 01 03 si pe cutiile de
  // intepatoare, iar alegerea doar dupa cea mai mica capacitate prognoza deseurile infectioase in cutii de 1 L.
  var prim=function(r){var c=(typeof WASTE_CATEGORIES!=='undefined')?WASTE_CATEGORIES.find(function(x){return x.id===r.category}):null;return c&&c.codes&&c.codes.length&&_wcNorm(c.codes[0])===_wcNorm(code)?0:1};
  matches.sort(function(a,b){return (prim(a)-prim(b))||((a.capacity_kg||0)-(b.capacity_kg||0))});
  return matches[0];
}

// Returneaza toate recipientele potrivite pentru un cod deseu (sortate dupa capacitate ascendent)
function getAllRecipientsForCode(code){
  if(!CFG.waste_recipients)return [];
  return (CFG.waste_recipients||[]).filter(function(r){return _wcHas(r.waste_codes,code)})
    .sort(function(a,b){return (a.capacity_kg||0)-(b.capacity_kg||0)});
}
