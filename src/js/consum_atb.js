// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Consum Antibiotice — DDD / AWaRe
// ═════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════

// ATB_LIST lookup helpers for DDD/AWaRe (cached)
// v13.45 - foloseste getAtbList() (static + custom). Cache invalidat prin _invalidateAtbCache() la modificarea antibioticelor custom.
var _atbFlatCache=null;
function _invalidateAtbCache(){_atbFlatCache=null}
function _atbFlat(){if(_atbFlatCache)return _atbFlatCache;const m={};(typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(g=>g.items.forEach(it=>{m[it.a]=it}));_atbFlatCache=m;return m}
// 0.24 - cautarea dupa cod trece prin atcCanon (data_atb.js): o inregistrare cu codul de dinainte de 0.24 (J01DD62, J01XX05) are
// aceeasi denumire, DDD si clasa AWaRe ca una migrata. `nume` (optional) = denumirea salvata langa cod, pentru garda pe nume.
function _atbItem(atc,nume){const f=_atbFlat();return f[atcCanon(atc,nume)]||f[atc]}
// 1.0 G3-d (b1): cu `cale` data, la un cod cu dddRoute (fosfomicina) DDD-ul caii (O / P); cale necunoscuta = null, DDD necalculabil (nu 0 si
// nu cel parenteral). Fara `cale`: ca pana acum (ddd, cel parenteral la fosfomicina).
// 1.0 D4: `forma` (optional) la codurile cu dddForm (amfotericina B): 'conv' / 'lipid'; data dar necunoscuta = null (DDD necalculabil)
// 1.0 D5: la codurile cu dddInhRef calea inhalatorie = null (forma inhalatorie, DDD necalculabil si spus)
function atbDDD(atc,nume,cale,forma){var it=_atbItem(atc,nume);if(it&&it.oralCode&&cale!==undefined&&atbRouteKind(cale)==='O')return atbDDD(it.oralCode,undefined,cale,forma);if(it&&it.dddForm&&forma!==undefined)return it.dddForm[forma]||null;if(it&&it.dddInhRef&&cale!==undefined&&atbRouteKind(cale)==='I')return null;if(it&&it.dddRoute&&cale!==undefined){var k=atbRouteKind(cale);return k&&it.dddRoute[k]?it.dddRoute[k]:null}return it?.ddd||0}
// 1.0 G3-d - clasa AWaRe dupa lista OMS 2025 (data_atb.js). `cale` (optional): pentru codurile cu awRoute (fosfomicina, minociclina) clasa depinde
// de cale; cu `cale` data dar necunoscuta (gol, INH, TOP, R, I) intoarce 'U' = in afara procentelor AWaRe, numarata si spusa (decizia userului:
// cand datele nu ajung pentru o clasificare, nu se ghiceste). Fara `cale` (undefined): clasa de afisare (`aw`, cea parenterala), ca pana acum.
function atbRouteKind(c){var s=String(c==null?'':c).trim().toUpperCase();if(s==='IV'||s==='IM'||s==='P')return 'P';if(s==='PO'||s==='O')return 'O';if(s==='INH'||s==='I')return 'I';return null}   // 1.0 D3: 'I' inhalator (colistina 3 MU)
function atbAWaRe(atc,nume,cale){var it=_atbItem(atc,nume);if(!it)return 'X';if(it.awRoute&&cale!==undefined){var k=atbRouteKind(cale);return k&&it.awRoute[k]?it.awRoute[k]:'U'}return it.aw||'X'}   // 1.0 D3: o cale fara clasa in awRoute (inhalator) = U
// 1.0 D6 (a): codul dupa care se calculeaza si se afiseaza o inregistrare — codul din lista (atcCanon), iar la J01XD01 cu calea orala P01AB01
// (`oralCode`, data_atb.js). Datele salvate nu se schimba.
function atcRouteCanon(atc,nume,cale){var c=atcCanon(atc,nume),it=_atbItem(c);return (it&&it.oralCode&&atbRouteKind(cale)==='O')?it.oralCode:c}
// 1.0 D6 (b; constatarea 2 a lui Fable, decizia userului din 02.12.2026) - ce intra in numitorul procentelor AWaRe. ECDC, raportul ESAC-Net 2025
// (ESAC-Net-AER-2025.pdf, md5 29a56e4a…), Table 2, verbatim: „Measured as the percentage of DID in the WHO AWaRe Access group out of all
// antibacterials for systemic use (ATC J01) and non-J01 AWaRe antimicrobials (A07AA01, A07AA04-06, A07AA08-13, J04AB02-04 and P01AB01-08), as
// listed in the 2025 WHO AWaRe classification.” Pana la 1.0 aplicatia lua doar J01. O singura functie, pentru toate locurile care calculeaza procentele.
var AWARE_NON_J01=['A07AA01','A07AA04','A07AA05','A07AA06','A07AA08','A07AA09','A07AA10','A07AA11','A07AA12','A07AA13','J04AB02','J04AB03','J04AB04',
  'P01AB01','P01AB02','P01AB03','P01AB04','P01AB05','P01AB06','P01AB07','P01AB08'];
function awareInScope(atc){var a=String(atc||'').toUpperCase();return a.indexOf('J01')===0||AWARE_NON_J01.indexOf(a)>=0}
// 1.0 G3-d (b2): eticheta liniei de referinta a tintei globale Access (BENCHMARKS atb.access_global, 70 %)
function accessTargetWhat(isEN){return isEN?'global target for Access (all human antibiotic use)':'tinta globala pentru Access (tot consumul uman de antibiotice)'}
// randul „fara cale cunoscuta” de langa procentele AWaRe; '' cand nu sunt astfel de doze
// 1.0 G3-d (b1): `g` = gramele de fosfomicina fara cale, al caror DDD nu se poate calcula (OMS: 3 g oral, 8 g parenteral); fraza lor vine prima.
var _dddRouteTouched=false;   // 1.0 D1: dialogul de consum — utilizatorul a ales calea (atunci dddUpdatePreview nu o mai schimba)
// 1.0 D1: dozele OMS pe cale ale unui cod cu `dddRoute` („3 g oral, 8 g parenteral”), din lista, nu scrise de mana
// 1.0 D4: formele amfotericinei B. atbFormLabel(f, isEN, scurt): eticheta formei ('' = nealeasa); dddFormDoses: dozele OMS pe forma, din lista
var DDD_FORMS=['conv','lipid'];
function atbFormLabel(f,isEN,scurt){if(f==='conv')return isEN?(scurt?'conventional':'Conventional (deoxycholate)'):(scurt?'conventionala':'Conventionala (deoxicolat)');
  if(f==='lipid')return isEN?(scurt?'lipid formulation':'Lipid formulation (liposomal, lipid complex)'):(scurt?'forma lipidica':'Lipidica (lipozomala, complex lipidic)');
  return isEN?'formulation not chosen':'forma nealeasa'}
function dddFormDoses(atc,isEN){var it=_atbItem(atc),d=it&&it.dddForm;if(!d)return '';return DDD_FORMS.filter(function(k){return d[k]}).map(function(k){return fnr(d[k],3)+' g '+(k==='conv'?(isEN?'conventional':'conventionala'):(isEN?'lipid formulations':'formele lipidice'))}).join(', ')}
function dddRouteDoses(atc,isEN){var it=_atbItem(atc),d=it&&it.dddRoute;if(!d)return '';var u=it.unit==='MU'?' MU':' g',p=[];if(d.O)p.push(fnr(d.O,3)+u+' oral');if(d.P)p.push(fnr(d.P,3)+u+' parenteral');if(d.I)p.push(fnr(d.I,3)+u+(isEN?' inhaled':' inhalator'));return p.join(', ')}   // 1.0 D3: unitatea si calea inhalatorie
// 1.0 D1: `g` = gramele fara cale pe cod ({atc: grame}); un numar singur = fosfomicina (forma de pana la D1). O singura substanta: fraza de la b1
// („8,0 g de fosfomicina … (OMS: 3 g oral, 8 g parenteral) …”); mai multe: lista, cu dozele fiecareia.
// 1.0 D3: denumirea in mijlocul frazei, cu litere mici, in afara literelor singure („polimixina E”, „amfotericina B”)
function _atbLow(s){return String(s).replace(/\S+/g,function(w){return w.replace(/[^A-Za-z]/g,'').length>1?w.toLowerCase():w})}
function dddUnknownNote(g,isEN){
  var m=(typeof g==='number')?{J01XX01:g}:(g||{}),all=Object.keys(m).filter(function(k){return m[k]>0});if(!all.length)return '';
  // 1.0 D4: codurile cu DDD dupa forma (amfotericina B) au fraza lor (forma, nu calea); restul ca pana acum
  var fk=all.filter(function(k){var it=_atbItem(k);return it&&it.dddForm}),ik=all.filter(function(k){var it=_atbItem(k);return it&&it.dddInhRef}),ks=all.filter(function(k){return fk.indexOf(k)<0&&ik.indexOf(k)<0});
  var fz=fk.map(function(a){return dddFormNote(m[a],a,isEN)}).join(' ');var iz=ik.length?dddInhNote(m,ik,isEN):'';   // 1.0 D5: formele inhalatorii
  return [ks.length?_dddUnknownRoute(m,ks,isEN):'',iz,fz].filter(Boolean).join(' ')}
// 1.0 D5: gramele pe calea inhalatorie la codurile cu dddInhRef (aztreonam, tobramicina, amikacina, levofloxacina), cu dozele indexului pe forma
function dddInhDoses(atc,isEN){var d=(_atbItem(atc)||{}).dddInhRef||{},p=[];if(d.powder)p.push(fnr(d.powder,3)+' g '+(isEN?'inhalation powder':'pulbere de inhalat'));if(d.solution)p.push(fnr(d.solution,3)+' g '+(isEN?'inhalation solution':'solutie de inhalat'));return p.join(', ')}
function dddInhNote(m,ks,isEN){var nm=function(a){return _atbLow(atbLabel(a)||a)};
  var lst=ks.map(function(a){return fnd(m[a],1)+(isEN?' g of ':' g de ')+nm(a)}).join(', ');
  var who=ks.length===1?dddInhDoses(ks[0],isEN):ks.map(function(a){return nm(a)+' '+dddInhDoses(a,isEN)}).join('; ');
  return isEN?lst+' by inhalation: the application does not calculate the DDD of the inhaled forms (WHO: '+who+'); not in the total DDD or the AWaRe percentages.'
    :lst+' pe cale inhalatorie: aplicatia nu calculeaza DDD-ul formelor inhalatorii (OMS: '+who+'); nu intra in DDD total si nici in procentele AWaRe.'}
function dddFormNote(g,a,isEN){var nm=_atbLow(atbLabel(a)||a);
  return isEN?fnd(g,1)+' g of '+nm+' without the formulation (conventional or lipid): the DDD cannot be calculated (WHO: '+dddFormDoses(a,true)+'); not in the total DDD.'
    :fnd(g,1)+' g de '+nm+' fara forma (conventionala sau lipidica): DDD-ul nu se poate calcula (OMS: '+dddFormDoses(a,false)+'); nu intra in DDD total.'}
function _dddUnknownRoute(m,ks,isEN){
  var nm=function(a){return _atbLow(atbLabel(a)||a)};
  var lst=ks.map(function(a){var u=atbUnit(a)==='MU'?' MU':' g';return fnd(m[a],1)+u+(isEN?' of ':' de ')+nm(a)}).join(', ');   // 1.0 D3: MU la colistina
  var who=ks.length===1?dddRouteDoses(ks[0],isEN):ks.map(function(a){return nm(a)+' '+dddRouteDoses(a,isEN)}).join('; ');
  return isEN?lst+' without a known route of administration: the DDD cannot be calculated (WHO: '+who+'); not in the total DDD or the AWaRe percentages.'
    :lst+' fara calea de administrare cunoscuta: DDD-ul nu se poate calcula (OMS: '+who+'); nu intra in DDD total si nici in procentele AWaRe.'}
// 1.0 D1: mesajul din previzualizarea importului pentru randurile fara cale la substantele cu DDD pe cale (lista de randuri {atc, route})
function dddImportNoRouteNote(rows,isEN){var n=(rows||[]).length;if(!n)return '';var nm={};rows.forEach(function(r){nm[_atbLow(atbLabel(r.atc)||r.atc)]=1});var l=Object.keys(nm).join(', ');
  var u=n===1;   // 1.0 D4: singularul („1 rand … DDD-ul lui … randul”)
  return isEN?(u?'1 row':n+' rows')+' without a route of administration for substances whose DDD depends on the route ('+l+'): '+(u?'its DDD is not calculated until you choose the route column or edit the row.':'their DDD is not calculated until you choose the route column or edit the rows.')
    :(u?'1 rand':roNum(n,'randuri'))+' fara cale de administrare la substante cu DDD diferit pe cale ('+l+'): '+(u?'DDD-ul lui nu se calculeaza pana nu alegi coloana de cale sau editezi randul.':'DDD-ul lor nu se calculeaza pana nu alegi coloana de cale sau editezi randurile.')}
// 1.0 D3 (planul §14): la import, cantitatea unui rand e in MU cand antetul coloanei de cantitate spune MU / MUI / „milioane” / „million”, sau cand
// fisierul are o coloana de unitate (antetul „UM”, „U.M.”, „Unitate”, „Unitate de masura”, „Unit”, „Unit of measure”) si valoarea ei pe rand spune MU.
// Altfel cantitatea e in grame (la colistina: DDD necalculabil, numarat in dddImportMuNote). Pure: randul de antet, randul, coloanele.
var DDD_MU_RE=/\bMUI?\b|milioane|million/i;
function dddUnitCol(hdr){return (hdr||[]).findIndex(function(h){return /^\s*(u\.?\s?m\.?|unitate(\s+de\s+masura)?|unit(\s+of\s+measure)?)\s*$/i.test(String(h==null?'':h))})}
function dddRowMu(hdr,row,iQty,iUnit){if(iQty>=0&&DDD_MU_RE.test(String((hdr||[])[iQty]||'')))return true;return iUnit>=0&&DDD_MU_RE.test(String((row||[])[iUnit]||''))}
// 1.0 D4: mesajul importului pentru amfotericina B (fisierul nu are forma)
function dddImportNoFormNote(n,isEN){if(!(n>0))return '';var u=n===1;return isEN?(u?'1 amphotericin B row':n+' amphotericin B rows')+' without the formulation (the WHO DDD is 35 mg conventional, 210 mg for lipid formulations): '+(u?'its DDD is not calculated until you edit the row':'their DDD is not calculated until you edit the rows')+' and choose the formulation.'
  :(u?'1 rand':roNum(n,'randuri'))+' de amfotericina B fara forma (DDD-ul OMS e 35 mg conventionala, 210 mg formele lipidice): '+(u?'DDD-ul lui nu se calculeaza pana nu editezi randul':'DDD-ul lor nu se calculeaza pana nu editezi randurile')+' si alegi forma.'}
// 1.0 D3: mesajul importului pentru colistina citita in grame
function dddImportMuNote(n,isEN){if(!(n>0))return '';var u=n===1;   // 1.0 D4: singularul
  return isEN?(u?'1 colistin row':n+' colistin rows')+' with the quantity read in grams (the header of the quantity column does not say MU): the WHO gives the DDD of colistin in million units, so '+(u?'its':'their')+' DDD is not calculated. If the values are in million units, write “MU” in the column header.'
  :(u?'1 rand':roNum(n,'randuri'))+' de colistina cu cantitatea citita in grame (antetul coloanei de cantitate nu spune MU): OMS da DDD-ul colistinei in milioane de unitati, deci DDD-ul '+(u?'lui':'lor')+' nu se calculeaza. Daca valorile sunt in milioane de unitati, scrie „MU” in antetul coloanei.'}
// 1.0 D1: gramele fara cale (DDD necalculabil) pe cod, dintr-o lista de inregistrari de consum
function dddUnkMap(recs){var m={};(recs||[]).forEach(function(r){var g=(typeof _dddUnkG==='function')?_dddUnkG(r):0;if(g>0){var a=atcRouteCanon(r.atc,r.atb_name,r.route);m[a]=(m[a]||0)+g}});return m}
function awareUnknownNote(ddd,isEN,g,leg){var a=dddUnknownNote(g,isEN);var b=_awareUnknownDdd(ddd,isEN);var c=dddMuLegacyNote(leg,isEN);return [a,b,c].filter(Boolean).join(' ')}   // 1.0 D3: + inregistrarile vechi de colistina in grame
function _awareUnknownDdd(ddd,isEN){if(!(ddd>0))return '';// 1.0 G5 (punctul 2b Fable): dupa b1 fosfomicina fara cale nu mai are DDD (dddUnknownNote o spune pe grame), deci aici e doar minociclina
  return isEN?fnd(ddd,1)+' DDD of minocycline without a known route of administration are not in the AWaRe percentages: the WHO AWaRe 2025 list classifies it by route (IV Reserve, oral Watch).'
  :fnd(ddd,1)+' DDD de minociclina fara calea de administrare cunoscuta nu intra in procentele AWaRe: lista OMS AWaRe 2025 o clasifica dupa cale (IV Reserve, oral Watch).'}
// 1.0 G3-d (F2, verificarea Fable) - clasa AWaRe afisata: codul intern 'U' (cale necunoscuta) nu ajunge pe ecran sau in Word: „—”, cu
// explicatia in title (ecran) si sub tabel (Word, awareDocKey). Aceeasi celula in tabelul paginii, in previzualizarea importului si a dialogului.
function awareCell(aw,isEN){var u=aw==='U';return '<span class="ddd-aw-'+(u?'x':(aw||'x').toLowerCase())+'"'+(u?' title="'+(isEN?'route unknown: not in the AWaRe percentages':'cale necunoscuta: nu intra in procentele AWaRe')+'"':'')+'>'+(u?'—':aw)+'</span>'}
// 1.0 G3-d (F2) - randul unei inregistrari de consum: codul din lista, clasa dupa cale si cheia de grupare. La codurile clasificate dupa
// cale (fosfomicina / minociclina) cheia si eticheta poarta clasa caii („ (oral)”, „ (IV)”, „ (cale necunoscuta)”), ca un tabel pe substante
// sa nu dea randului clasa primei inregistrari. Folosit de buildConsumMatrix si de tabelele pe substante din rapoarte.
function atbConsumRow(r){
  var c=atcRouteCanon(r.atc,r.atb_name,r.route),it=_atbItem(c),aw=atbAWaRe(c,r.atb_name,r.route==null?'':r.route),byR=!!(it&&it.awRoute);   // 1.0 D6: J01XD01 oral = P01AB01
  var rl=byR?(aw==='U'?(CFG.lang==='en'?' (route unknown)':' (cale necunoscuta)'):(atbRouteKind(r.route)==='O'?(CFG.lang==='en'?' (oral)':' (oral)'):' (IV)')):'';
  // 1.0 D5: formele inhalatorii (dddInhRef) au randul lor, fara DDD; celelalte cai ale codului raman pe un rand, cu `ddd`
  if(it&&it.dddInhRef&&atbRouteKind(r.route)==='I')return {atc:c,aw:aw,key:c+'|I',label:(atbLabel(c)||r.name||r.atc)+(CFG.lang==='en'?' (inhaled)':' (inhalator)'),cale:'I'};
  // 1.0 D4: amfotericina B — un rand pe forma (conventionala, lipidica, forma nealeasa); `form` = forma randului pentru DDD ('' = necalculabil)
  if(it&&it.dddForm){var _f=it.dddForm[r.formulation]?r.formulation:'';return {atc:c,aw:aw,key:c+'|f'+(_f||'U'),label:(atbLabel(c)||r.name||r.atc)+' ('+atbFormLabel(_f,CFG.lang==='en',true)+')',cale:undefined,form:_f}}
  // 1.0 D3: o inregistrare veche de colistina in grame are randul ei („(grams)”), cu DDD necalculabil
  if(atbQtyLegacyMu(r))return {atc:c,aw:aw,key:c+'|g',label:(atbLabel(c)||r.name||r.atc)+(CFG.lang==='en'?' (grams)':' (grame)'),cale:undefined,legacy:true};
  // 1.0 D1: si codurile cu DDD pe cale (dddRoute) au randuri pe cale: fara asta toate inregistrarile codului primeau DDD-ul caii primei inregistrari
  // (masurat pe demo 2026: 31 608 DDD in loc de 28 192). Clasa AWaRe ramane a codului.
  if(!byR&&it&&it.dddRoute){var _rk=atbRouteKind(r.route);rl=_rk==='O'?' (oral)':_rk==='P'?' (IV)':_rk==='I'?(CFG.lang==='en'?' (inhaled)':' (inhalator)'):(CFG.lang==='en'?' (route unknown)':' (cale necunoscuta)');   // 1.0 D3: + inhalator
    return {atc:c,aw:aw,key:c+'|'+(_rk||'U'),label:(atbLabel(c)||r.name||r.atc)+rl,cale:_rk||''}}
  // 1.0 G3-d (b1): `cale` = calea randului pentru DDD-ul dupa cale (dddRoute; '' = necunoscuta -> DDD necalculabil), undefined la celelalte coduri.
  // Un cod cu dddRoute are si awRoute (fosfomicina), deci cheia imparte deja randurile dupa cale.
  return {atc:c,aw:aw,key:c?(byR?c+'|'+aw:c):(r.name||'?'),label:(c?atbLabel(c)+rl:'')||r.name||r.atc,cale:it&&it.dddRoute?(atbRouteKind(r.route)||''):undefined}}
function awareDocText(aw){return aw==='U'?'—':aw}
function awareDocKey(isEN){return isEN?'— in the AWaRe column: route of administration unknown; these DDD are not in the AWaRe percentages.':'— in coloana AWaRe: cale de administrare necunoscuta; aceste DDD nu intra in procentele AWaRe.'}
function atbName(atc,nume){return _atbItem(atc,nume)?.n||atc}
function calcDDD(atc,qty_g,nume,cale,forma){const d=atbDDD(atc,nume,cale,forma);if(d===null)return null;return d>0?qty_g/d:0}   // 1.0 G3-d (b1): null = DDD necalculabil (cale necunoscuta)
// 1.0 D3 (planul §14): unitatea cantitatii unui cod ('MU' la colistina, altfel 'g') si cantitatea unei inregistrari in unitatea codului. La codurile in MU
// cantitatea e `quantity_mu`; o inregistrare veche, cu `quantity_g` si fara `quantity_mu`, nu are cantitate in MU (null): DDD-ul ei nu se calculeaza si se
// spune (fara conversie automata — gramele depind de sarea cantarita). recDDD = DDD-ul unei inregistrari (null = necalculabil).
function atbUnit(atc,nume){var it=_atbItem(atc,nume);return it&&it.unit==='MU'?'MU':'g'}
function atbQty(r){if(!r)return 0;if(atbUnit(r.atc,r.atb_name)==='MU'){var q=r.quantity_mu;return (q===undefined||q===null||q==='')?null:(+q||0)}return +r.quantity_g||0}
function atbQtyLegacyMu(r){var q=r&&r.quantity_mu;return !!r&&atbUnit(r.atc,r.atb_name)==='MU'&&(q===undefined||q===null||q==='')&&(+r.quantity_g>0)}
function recDDD(r){var q=atbQty(r);if(q===null)return null;return calcDDD(r.atc,q,r.atb_name,r.route==null?'':r.route,r.formulation==null?'':r.formulation)}   // 1.0 D4: + forma
function atbQtyText(r){return atbQtyLegacyMu(r)?fnd(+r.quantity_g||0,1)+'g':fnd(atbQty(r)||0,1)+(atbUnit(r.atc,r.atb_name)==='MU'?' MU':'g')}
// fraza pentru inregistrarile vechi de colistina in grame (n = cate inregistrari); '' la 0
function dddMuLegacyNote(n,isEN){if(!(n>0))return '';return isEN?(n===1?'1 colistin record':n+' colistin records')+' in grams: the WHO gives the DDD of colistin in million units (MU); re-enter the quantity in MU (until then the DDD is not calculated).'
  :(n===1?'1 inregistrare':roNum(n,'inregistrari'))+' de colistina in grame: OMS da DDD-ul colistinei in milioane de unitati (MU); reintroduceti cantitatea in MU (pana atunci DDD-ul nu se calculeaza).'}
// v13.95 (G-65) - fara numitor rata e null si se afiseaza „—", nu 0 (regula „Rate si numitori").
function calcDDDper100(totalDDD,bedDays){return bedDays>0?(totalDDD/bedDays)*100:null}
// 1.0 G0-c (N9): separatoarele limbii (fnd); pana la 1.0 toFixed. DDD / 100 zile-pacient se scrie peste tot cu 2 zecimale (pagina avea 1, Word 2).
function _dddFmt(v,dec){return (v===null||v===undefined||isNaN(v))?'—':fnd(+v,dec)}
// v13.95 (G-65) - decizia userului, aliniata la OMS/ECDC: numitorul DDD/100 sunt OM-ZILELE (zile-pacient)
// din Statistici Spital, ca in Raportul Anual, Statistici si Obiective — nu paturile x zile (care
// presupun ocupare 100% si dadeau o rata sistematic mai mica). Pe sectie se iau om-zilele sectiei
// din aceeasi sursa. Fara om-zile pe perioada → null → „—", cu indicatie unde se completeaza.
async function _atbPatientDays(year,secId,monthsList){
  var ha=await getHospitalActivity(year);
  var months=(monthsList&&monthsList.length)?monthsList:[1,2,3,4,5,6,7,8,9,10,11,12];
  var total=0,any=false;
  months.forEach(function(m){
    var mo=ha.months[m-1];if(!mo)return;
    if(secId){var sd=(mo.sections||[]).find(function(x){return x.section_id===secId});if(sd&&+sd.omzile>0){total+=+sd.omzile;any=true}}
    else if(+mo.omzile>0){total+=+mo.omzile;any=true}
  });
  return any?total:null;
}
// 1.2 (verificarea de ansamblu) - lunile ratei DDD / 100 zile-pacient: cele in care exista SI consum (al spitalului), SI zile-pacient (ale sectiei, cand
// e aleasa una). Pana acum consumul unei luni fara zile-pacient intra la numarator si umfla rata (oct cu consum, fara zile-pacient: 94,89 in loc de
// 62,99), iar o luna cu zile-pacient, dar cu consumul neintrodus, o cobora. recs = consumul intregului spital (orice an); ms = perioada (implicit
// anul). Intoarce {pd, months, out}: pd = zilele-pacient ale lunilor ratei (null = rata „—”), out = lunile cu consum, dar fara zile-pacient.
function dddPeriodFrom(recs,ha,y,secId,ms){
  var any={},own={},P={pd:null,months:[],out:[]};
  (recs||[]).forEach(function(r){if(+r.year!==+y)return;any[+r.month]=1;if(!secId||r.section===secId)own[+r.month]=1});
  (ms||[1,2,3,4,5,6,7,8,9,10,11,12]).forEach(function(m){m=+m;if(!any[m])return;
    var mo=((ha&&ha.months)||[])[m-1]||{},sd=secId?(mo.sections||[]).find(function(x){return x.section_id===secId}):null,d=secId?(sd?+sd.omzile:0):+mo.omzile;
    if(d>0){P.months.push(m);P.pd=(P.pd||0)+d}else if(own[m])P.out.push(m)});
  return P;
}
async function dddPeriod(recs,y,secId,ms){return dddPeriodFrom(recs,await getHospitalActivity(y),y,secId||'',ms)}
// rata unei liste de inregistrari pe o perioada (aceleasi luni la numarator si la numitor); null fara zile-pacient
function dddRateOn(recs,P){
  if(!P||!(P.pd>0))return null;var set={},t=0;P.months.forEach(function(m){set[m]=1});
  (recs||[]).forEach(function(r){if(set[+r.month])t+=recDDD(r)||0});return calcDDDper100(t,P.pd);
}
// aceleasi luni in anul trecut: {months = lunile comune, same = toate lunile perioadei, cur, prev} (cur, prev = ratele pe lunile comune)
async function dddYoY(recs,y,secId,P){
  var of=function(yy){return (recs||[]).filter(function(r){return +r.year===yy&&(!secId||r.section===secId)})};
  var PP=await dddPeriod(recs,y-1,secId,P.months),PC=PP.months.length===P.months.length?P:await dddPeriod(recs,y,secId,PP.months);
  return {months:PP.months,same:PP.months.length>0&&PP.months.length===P.months.length,cur:dddRateOn(of(y),PC),prev:dddRateOn(of(y-1),PP)};
}
// fraza lunilor cu consum ramase in afara ratei; '' cand nu sunt (sau cand rata nu exista deloc: atunci avertismentul paginii spune unde se scriu)
function dddOutsideNote(P,y,isEN){
  if(!P||!P.months.length||!P.out.length)return '';var lb=haMonthsLabel(P.out)+' '+y,one=P.out.length===1;
  return isEN?'The consumption of '+lb+' is not in the rate per 100 patient-days: patient-days are not entered for '+(one?'that month':'those months')+' yet.'
    :'Consumul din '+lb+' nu intra in rata la 100 de zile-pacient: zilele-pacient nu sunt introduse inca pentru '+(one?'acea luna':'acele luni')+'.';
}
// lunile cu consum ale unui an, in perioada; % Access fata de anul trecut pe lunile cu consum in ambii ani
function _dddMonths(recs,y,ms){var h={};(recs||[]).forEach(function(r){if(+r.year===y)h[+r.month]=1});return (ms||[1,2,3,4,5,6,7,8,9,10,11,12]).filter(function(m){return h[m]})}
function dddAccessYoY(recs,y,ms){
  var C=_dddMonths(recs,y,ms),B=_dddMonths(recs,y-1,C),on=function(yy){return buildConsumMatrix((recs||[]).filter(function(r){return B.indexOf(+r.month)>=0}),yy,null,null,null,null).totals};
  var c=on(y),p=on(y-1),ok=B.length>0&&c.j01DDD>0&&p.j01DDD>0;
  return {months:B,all:C,same:ok&&B.length===C.length,cur:ok?c.pctAccess:null,prev:ok?p.pctAccess:null,curT:c,prevT:p};
}
// eticheta unei liste de luni: „ian–sep 2026”; anul intreg = „2026”
function monthsYearLabel(ms,y){return ms.length===12?String(y):haMonthsLabel(ms)+' '+y}

// 0.42 (E1, D7) - ESAC_REF a iesit: media UE/SEE e in BENCHMARKS (atb.esac_eu_ddd1000, atb.esac_eu_access, cu sursa si anul; benchmarks.js).
// Valorile de pana la 0.41 (19,4 DDD si j01c…j01m, „2022 published”) nu aveau sursa scrisa; j01c…j01m nu le citea nimic.
// 0.35 (A3) - media tarii nu mai e scrisa aici: vine din BENCHMARKS (atb.esac_country_*), deci editia RO o are din benchmarks.js, iar
// editia EU doar din profilul de tara (fara profil, doar media UE/SEE). null = fara linia tarii (grafic, nota, coloana din Word).
// 0.42 (E1) - si anul datelor (dddYear: total; awrYear: sectorul spitalicesc), scris langa valoare; null = fara an.
function _esacCountry(){
  var d=bmVal('atb','esac_country_ddd1000'),a=bmVal('atb','esac_country_access'),w=bmVal('atb','esac_country_watch'),r=bmVal('atb','esac_country_reserve');
  if(!d&&!(a&&w&&r))return null;
  return {ddd:d?d.value:null,awr:(a&&w&&r)?[a.value,w.value,r.value]:null,dddYear:(d&&d.year)||null,awrYear:(a&&w&&r&&a.year)||null};
}
// 0.42 (E1, D6–D7) - media UE/SEE (valori europene, BM_EU_ONLY): DDD/1000 locuitori/zi si % Access pe total; fara medie pe sectorul spitalicesc.
function _esacEu(){
  var d=bmVal('atb','esac_eu_ddd1000'),a=bmVal('atb','esac_eu_access');
  return {ddd:d?d.value:null,dddYear:(d&&d.year)||null,access:a?a.value:null,accessYear:(a&&a.year)||null};
}
// „ (2025)” langa o valoare, cand anul e cunoscut
function _esacYr(y){return y?' ('+y+')':''}
// 0.42 (E1, D6) - tinta UE pentru Access (Recomandarea Consiliului, 2030: 65 % din consumul total, ref/README.md) e o TINTA, nu media;
// se scrie separat de tinta globala ONU (BENCHMARKS atb.access_global, ≥ 70 %, 1.0 G3-d b2; pana atunci „tinta OMS ≥ 60 %”, fara document).
var ESAC_EU_ACCESS_TARGET=65;
// Codul tarii din eticheta: codul ISO al profilului (0.41 P6: „RO” scris direct al fostei editii RO a iesit).
function _esacCC(){return cpv('meta.country')||(CFG.lang==='en'?'Country':'Tara')}

function buildConsumMatrix(data,year,secFilter,monthFilter,monthsList,patientDays){
  let filtered=data.filter(r=>r.year===year);
  if(secFilter)filtered=filtered.filter(r=>r.section===secFilter);
  if(monthFilter)filtered=filtered.filter(r=>r.month===+monthFilter);

  // Bed-days calculation. v13.94 (G-33a) - numitorul urmeaza perioada filtrata: o luna sau lunile
  // unui trimestru/semestru (`monthsList`), nu intregul an; altfel consumul unei luni se impartea
  // la zilele-pat ale anului si DDD/100 iesea de ~12x mai mic pe ecran decat in Word.
  // v13.95 (G-65) - `patientDays` = om-zilele perioadei (din _atbPatientDays); null = lipsesc → rata „—".
  // Estimarea pe paturi x zile ramane DOAR pentru apelantii care nu trimit parametrul (niciunul azi).
  // 1.2: `patientDays` poate fi perioada ratei (dddPeriod: {pd, months, out}); atunci DDD / 100 se calculeaza din consumul acelor luni, iar DDD-urile,
  // gramele si procentele raman pe toata selectia.
  const _rp=patientDays&&typeof patientDays==='object'?patientDays:null;
  let bedDays=0;
  if(_rp){bedDays=_rp.pd>0?_rp.pd:0}
  else if(patientDays!==undefined){bedDays=patientDays>0?+patientDays:0}
  else{
    const _diy=((year%4===0&&year%100!==0)||year%400===0)?366:365;
    const _mList=monthFilter?[+monthFilter]:(Array.isArray(monthsList)&&monthsList.length?monthsList:null);
    const _days=_mList?_mList.reduce((s,m)=>s+new Date(year,+m,0).getDate(),0):_diy;
    bedDays=(secFilter?getWeightedBeds(secFilter,year):getTotalWeightedBeds(year))*_days;
  }

  // Group by ATC
  const byAtc={};
  filtered.forEach(r=>{
    // 0.24: o inregistrare nemigrata intra in randul codului din lista (atcCanon); 1.0 G3-d: fosfomicina / minociclina pe randuri dupa
    // clasa caii (IV, oral, cale necunoscuta), ca procentele sa se adune — cheia si eticheta din atbConsumRow
    const cr=atbConsumRow(r),c=cr.atc,k=cr.key;
    // 1.0 D3: totalG = cantitatea in unitatea randului (MU la colistina; grame la inregistrarile ei vechi si la restul)
    if(!byAtc[k])byAtc[k]={atc:c,name:cr.label,aw:cr.aw,cale:cr.cale,form:cr.form,totalG:0,byMonth:{},unit:cr.legacy?'g':atbUnit(c),legacy:!!cr.legacy,nRec:0};
    var _q=cr.legacy?(+r.quantity_g||0):(atbQty(r)||0);byAtc[k].nRec++;
    byAtc[k].totalG+=_q;
    const mk=r.month||0;
    if(!byAtc[k].byMonth[mk])byAtc[k].byMonth[mk]=0;
    byAtc[k].byMonth[mk]+=_q;
  });

  // 1.0 G3-d (b1): DDD-ul randului dupa cale (fosfomicina orala 3 g, IV 8 g); cale necunoscuta -> totalDDD null, DDD/100 null („—”), gramele
  // in unkDoseG, in afara DDD-ului total si a procentelor
  const rows=Object.values(byAtc).map(r=>{
    r.totalDDD=r.legacy?null:calcDDD(r.atc,r.totalG,undefined,r.cale,r.form);   // 1.0 D4: forma randului (amfotericina B)   // 1.0 D3: colistina in grame = necalculabil
    r.rateDDD=(r.totalDDD===null||!_rp)?r.totalDDD:calcDDD(r.atc,_rp.months.reduce((s,m)=>s+(r.byMonth[m]||0),0),undefined,r.cale,r.form)||0;
    r.dddPer100=r.totalDDD===null?null:calcDDDper100(r.rateDDD,bedDays);
    return r;
  }).sort((a,b)=>(b.totalDDD||0)-(a.totalDDD||0)||b.totalG-a.totalG);

  // Totals
  const unkDoseG=rows.filter(r=>r.totalDDD===null&&!r.legacy).reduce((s,r)=>s+r.totalG,0);
  const unkDoseByAtc={};rows.filter(r=>r.totalDDD===null&&!r.legacy&&r.totalG>0).forEach(r=>{unkDoseByAtc[r.atc]=(unkDoseByAtc[r.atc]||0)+r.totalG});
  const muLegacyN=rows.filter(r=>r.legacy).reduce((s,r)=>s+r.nRec,0);   // 1.0 D3   // 1.0 D1: pe cod
  const totalDDD=rows.reduce((s,r)=>s+(r.totalDDD||0),0);
  const dddPer100=calcDDDper100(rows.reduce((s,r)=>s+(r.rateDDD||0),0),bedDays);

  // AWaRe breakdown — J01 + non-J01 AWaRe antimicrobials (1.0 D6 b, definitia ECDC); nu J02 / J05 / restul J04
  // v13.94 (G-25) - o inregistrare fara `atc` (backup vechi, date straine) omora toata pagina.
  // 1.0 G3-d: dozele cu cale necunoscuta ale codurilor clasificate dupa cale ('U') ies din numitorul procentelor si se numara (unkRouteDDD)
  // 1.0 D6 (b): numitorul procentelor AWaRe = definitia ECDC (awareInScope: J01 + antimicrobienele AWaRe non-J01); numele j01* raman (istorice)
  const j01all=rows.filter(r=>awareInScope(r.atc)),j01rows=j01all.filter(r=>r.aw!=='U');
  const unkRouteDDD=j01all.filter(r=>r.aw==='U').reduce((s,r)=>s+(r.totalDDD||0),0);
  const j01DDD=j01rows.reduce((s,r)=>s+r.totalDDD,0);
  const accessDDD=j01rows.filter(r=>r.aw==='A').reduce((s,r)=>s+r.totalDDD,0);
  const watchDDD=j01rows.filter(r=>r.aw==='W').reduce((s,r)=>s+r.totalDDD,0);
  const reserveDDD=j01rows.filter(r=>r.aw==='R').reduce((s,r)=>s+r.totalDDD,0);
  const pctAccess=j01DDD>0?(accessDDD/j01DDD*100):0;
  const pctWatch=j01DDD>0?(watchDDD/j01DDD*100):0;
  const pctReserve=j01DDD>0?(reserveDDD/j01DDD*100):0;

  return {rows,bedDays,ratePeriod:_rp,totals:{totalDDD,dddPer100,pctAccess,pctWatch,pctReserve,j01DDD,accessDDD,watchDDD,reserveDDD,unkRouteDDD,unkDoseG,unkDoseByAtc,muLegacyN}};
}

var _dddChartMo=null;

// 1.0+ J5c (sistemul J) - pagina Consum pe clase (styles.css, „Consum (J5)”), cu aceleasi valori; asezarea ramane cea de azi. Cardul plin:
// „DDD / 100 zile-pacient” (aprobat de user la 03.12.2026); grila duratei tratamentului fara card plin. Dialogul de import ramane.
// 1.2 (povestea pe pagini, 19.12.2026) - in locul cardurilor DDD / Access / Watch / Reserve / Substante: lunile anului pana la ultima luna cu
// consum, fata de ACELEASI luni din anul trecut (regula 0.7; nu yearLastMonth, care in decembrie ar compara ian–sep cu un an intreg), cu
// buildConsumMatrix ca Sumarul si concluzia Word: densitatea, AWaRe cu tinta, substantele cele mai folosite, sectiile cu cel mai mare consum.
function _dddGoRows(){_dddView='inreg';_dddPage=0;_dddAvzPage=0;return render()}
function _dddGoSec(id){_dddF.sec=id;return render()}
async function _dddStoryHTML(y,E){
  var lm=yearLastMonth(y),all=(await ga('atb_consum')).filter(function(r){return +r.year===y||+r.year===y-1}),ms=[];
  for(var m=1;m<=lm;m++)ms.push(m);
  var C=_dddMonths(all,y,ms);if(!C.length)return '';
  // 1.2 (verificarea de ansamblu): rata si comparatia pe lunile cu consum SI zile-pacient (dddPeriod, dddYoY); procentele pe lunile cu consum
  var R=await dddPeriod(all,y,'',ms),Y=await dddYoY(all,y,'',R),X=dddAccessYoY(all,y,ms);
  var inP=all.filter(function(r){return C.indexOf(+r.month)>=0}),cur=buildConsumMatrix(inP,y,null,null,null,R),c=cur.totals,p=X.prevT;
  var per=monthsYearLabel(R.months.length?R.months:C,y),perP=monthsYearLabel(R.months,y-1),perA=monthsYearLabel(C,y),perAP=monthsYearLabel(C,y-1),diffP=perA!==per;
  var tr=Y.same?stTrend(c.dddPer100,Y.prev,'rel','down',E,2):null,trA=X.same?stTrend(c.pctAccess,X.prev,'pp','up',E,1):null;
  var pc=function(x){return fnd(x,1)+'%'};
  var title=(E?'Antibiotic consumption in '+per+': ':'Consumul de antibiotice in '+per+': ')+
    (c.dddPer100!=null?stW(tr?tr.cls:'b',fnd(c.dddPer100,2))+(E?' DDD per 100 patient-days':' DDD la 100 zile-pacient')+(tr?', '+tr.word+(tr.d?' ('+fnd(Y.prev,2)+')':''):'')
      :stW('b',fnd(c.totalDDD,1)+' DDD')+(E?' (patient-days missing)':' (lipsesc zilele-pacient)'));
  var P=[];
  // (1) AWaRe, pe numitorul ECDC (awareInScope), cu Access fata de anul trecut si tinta
  if(c.j01DDD>0){
    var tg=_accessTargetShort(E);
    P.push((E?'Of the DDDs of AWaRe antibiotics'+(diffP?' in '+perA:'')+', ':'Din DDD-urile antibioticelor din lista AWaRe'+(diffP?' din '+perA:'')+', ')+stW(trA&&trA.cls==='wn'?'wn':'ok',pc(c.pctAccess)+' Access')+
      (trA&&trA.d?' ('+pc(X.prev)+' in '+perAP+')':'')+', '+stW('wn',pc(c.pctWatch)+' Watch')+(E?' and ':' si ')+stW(c.reserveDDD>0?'al':'b',pc(c.pctReserve)+' Reserve')+'.'+
      (tg?' '+stW('m',(E?'Reference: ':'Reper: ')+tg+'.'):''));
  }
  // (2) substantele cele mai folosite, adunate pe substanta (orice cale; partea din toate DDD-urile perioadei); restul in Inregistrari
  var bs={},used=[];
  cur.rows.forEach(function(r){if(!(r.totalDDD>0))return;var n=r.atc?atbLabel(r.atc,r.name):r.name;if(!bs[n]){bs[n]={n:n,d:0};used.push(bs[n])}bs[n].d+=r.totalDDD});
  used.sort(function(a,b){return b.d-a.d});
  if(used.length&&c.totalDDD>0)P.push((E?'The most used: ':'Cele mai folosite: ')+
    stList(used.map(function(r){return [r.n,fnd(r.d/c.totalDDD*100,1)+'%']}),'b',E,E?['substances','substance']:['substante','substanta'],'_dddGoRows()')+'.');
  // (3) sectiile cu cea mai mare densitate (DDD la 100 zile-pacient ale sectiei; fara zilele-pacient ale sectiei, sectia nu intra)
  var secR=[];
  for(var i=0;i<(CFG.sections||[]).length;i++){var s=CFG.sections[i],sr=inP.filter(function(r){return +r.year===y&&r.section===s.id});if(!sr.length)continue;
    var sx=dddRateOn(sr,await dddPeriod(all,y,s.id,ms));if(sx!=null&&sx>0)secR.push([s.id,sx])}
  secR.sort(function(a,b){return b[1]-a[1]});
  if(secR.length)P.push((E?'The highest consumption per 100 patient-days: ':'Cel mai mare consum la 100 zile-pacient: ')+
    stList(secR.map(function(x){return [rSec(x[0]),fnd(x[1],1)+' DDD','_dddGoSec('+_jsArg(x[0])+')']}),'b',E,E?['wards','ward']:['sectii','sectie'])+'.');
  // (4) lunile din afara ratei; comparatia pe lunile comune, cand anul trecut nu are toate lunile perioadei
  P.push([dddOutsideNote(R,y,E),Y.same||!Y.months.length?'':yoyPartNote(Y.months,y,fnd(Y.cur,2),fnd(Y.prev,2),E)].filter(Boolean).join(' '));
  var sub=function(v){return X.same?pc(v)+' in '+perAP:''};
  // 1.4: lista care se deschide din fiecare cifra (cifra.js); rata: consumul lunilor cu zile-pacient; clasele: substantele lor, pe numitorul ECDC
  var d1=function(x){return fnd(x,1)},rows={js:'_dddGoRows()',l:E?'Show the records':'Arata inregistrarile'};
  var aw=function(k,n,p){return p>0&&function(){
    var g={},L=[];cur.rows.forEach(function(r){if(r.aw!==k||!awareInScope(r.atc)||!(r.totalDDD>0))return;var s=r.atc?atbLabel(r.atc,r.name):r.name;if(!g[s]){g[s]={l:s,n:0};L.push(g[s])}g[s].n+=r.totalDDD});
    return {t:(E?'What is in ':'Ce intra in ')+n+', '+pc(p/c.j01DDD*100),s:E?'by substance, in DDD':'pe substante, in DDD',
      h:cfCalc([{v:d1(p),l:'DDD '+n},':',{v:d1(c.j01DDD),l:E?'DDD of AWaRe antibiotics':'DDD din lista AWaRe'},'=',{v:pc(p/c.j01DDD*100),l:n}])+
        cfBars(L.sort(function(a,b){return b.n-a.n}),{fmt:d1,w:E?['substances','substance']:['substante','substanta'],more:rows})}}};
  return stBox({title:title,paras:P,figs:[
    {v:c.dddPer100!=null?fnd(c.dddPer100,2):nd(),l:E?'DDD per 100 patient-days':'DDD la 100 zile-pacient',st:tr?tr.cls:'',sub:Y.same?fnd(Y.prev,2)+' in '+perP:'',
      open:c.dddPer100!=null&&function(){return {t:cfHow(fnd(c.dddPer100,2)),s:(E?'the rate in ':'rata pe ')+per+(secR.length?(E?', then by ward':', apoi pe sectii'):''),
        h:cfCalc([{v:d1(cur.rows.reduce(function(s,r){return s+(r.rateDDD||0)},0)),l:'DDD'},':',{v:fn(cur.bedDays),l:E?'patient-days':'zile-pacient'},'× 100 =',{v:fnd(c.dddPer100,2),l:E?'DDD per 100 patient-days':'DDD la 100 zile-pacient'}])+
          (secR.length?cfBars(secR.map(function(x){return {l:rSec(x[0]),n:x[1],go:'_dddGoSec('+_jsArg(x[0])+')'}}),{cap:99,fmt:d1}):'')}}},
    {v:c.j01DDD>0?pc(c.pctAccess):nd(),l:'Access',st:trA?trA.cls:'',sub:sub(p.pctAccess),open:aw('A','Access',c.accessDDD)},
    {v:c.j01DDD>0?pc(c.pctWatch):nd(),l:'Watch',sub:sub(p.pctWatch),open:aw('W','Watch',c.watchDDD)},
    {v:c.j01DDD>0?pc(c.pctReserve):nd(),l:'Reserve',sub:sub(p.pctReserve),open:aw('R','Reserve',c.reserveDDD)}]});
}
async function rConsumATB(el){
  const y=A.year;
  if(_dddYear!==y){_dddYear=y;_dddPage=0;_dddAvzPage=0}   // 1.2: alt an = prima pagina a listelor
  const data=(await ga('atb_consum')).filter(r=>r.year===y);
  const rp=await dddPeriod(data,y);   // 1.2: lunile ratei (consum si zile-pacient)
  const mx=buildConsumMatrix(data,y,null,null,null,rp);
  const t=mx.totals;

  // 1.2 (povestea pe pagini) - povestea, in locul cardurilor, deasupra textului despre metoda
  let head=await _dddStoryHTML(y,CFG.lang==='en');
  head+=(CFG.lang==='en'?'<div class="ib inf">Continuous monitoring of antibiotic consumption based on pharmacy data. WHO methodology: DDD/100 patient-days (patient-days from Hospital Statistics), AWaRe classification (Access / Watch / Reserve).</div>':'<div class="ib inf">Monitorizare continua a consumului de antibiotice pe baza datelor din farmacie. Metodologie OMS: DDD/100 zile-pacient (om-zilele din Statistici Spital), clasificare AWaRe (Access / Watch / Reserve).</div>');
  // v13.95 (G-65) - fara om-zile pe an, rata nu se poate calcula si se spune unde se completeaza.
  if(!(mx.bedDays>0))head+='<div class="ib wrn"><span>'+(CFG.lang==='en'?'DDD/100 patient-days cannot be calculated: no patient-days recorded for '+y+' in <a href="#" onclick="nav(\'statistici\');return false">Hospital Statistics</a>.':'DDD/100 zile-pacient nu se poate calcula: nu exista om-zile pe '+y+' in <a href="#" onclick="nav(\'statistici\');return false">Statistici Spital</a>.')+'</span></div>';
  if(t.unkRouteDDD>0||t.unkDoseG>0||t.muLegacyN>0)head+='<div class="ib wrn"><span>'+esc(awareUnknownNote(t.unkRouteDDD,CFG.lang==='en',t.unkDoseByAtc,t.muLegacyN))+'</span></div>';   // 1.0 G3-d (b1: si gramele fara DDD)

  // 1.2 (pagini incarcate) - cinci file in locul unei singure pagini de 25 de ecrane: Sumar (graficele si tabelul pe substante), Inregistrari
  // (lista, cu cautare si paginata), apoi cele trei panouri de la v13.55, care stateau pliate sub lista (acelasi continut, deschise in fila lor).
  const isEN=CFG.lang==='en';
  const therapy=await _dddTherapyStats(y);
  const approvals=(await ga('atb_approvals')).filter(r=>r.year===y);
  let h=tabBar([
    {id:'sumar',label:isEN?'Summary':'Sumar',onclick:"setDddTab('sumar')"},
    {id:'inreg',label:isEN?'Records':'Inregistrari',n:data.length,onclick:"setDddTab('inreg')"},
    {id:'medic',label:isEN?'By attending physician':'Pe medic curant',onclick:"setDddTab('medic')"},
    {id:'durata',label:isEN?'Therapy duration':'Durata terapiei',onclick:"setDddTab('durata')"},
    {id:'avz',label:isEN?'Approvals':'Avizari',n:approvals.length,onclick:"setDddTab('avz')"}
  ],_dddView,'main','ddd-tabs');
  // Sumar: textul, cardurile anului si avertismentele, deasupra filtrelor (cardurile nu urmeaza filtrele, ca pana la 1.1)
  if(_dddView==='sumar')h+=head;
  // Filters row
  // 1.2 (pagini incarcate, 14.12.2026) - filtrele si actiunile stau sub file; listele de sectie / luna / perioada au sens doar pe filele
  // Sumar si Inregistrari (Pe medic, Durata si Avizari citesc tot anul, ca inainte), deci pe celelalte nu apar. Valorile se pastreaza (_dddF).
  const _fOn=_dddView==='sumar'||_dddView==='inreg';
  h+='<div class="ddd-bar">';
  if(_fOn){
  h+='<select class="ddd-sel" id="ddd-sec" onchange="dddRefresh()"><option value="">'+T('ddd_section')+': '+(CFG.lang==='en'?'All wards':T('ddd_all_months').replace('lunile','sectiile'))+'</option>'+secOptsGrouped(_dddF.sec)+'</select>';
  h+='<select class="ddd-sel" id="ddd-mo" onchange="dddRefresh()"><option value="">'+T('ddd_month')+': '+T('ddd_all_months')+'</option>';
  const mo=getMO();for(let i=0;i<12;i++)h+='<option value="'+(i+1)+'"'+(String(i+1)===_dddF.mo?' selected':'')+'>'+mo[i]+'</option>';
  h+='</select>';
  h+=('<select class="ddd-sel" id="ddd-period" onchange="dddRefresh()">'+
    (CFG.lang==='en'?'<option value="">Period: Full year</option>':'<option value="">Perioada: Anul complet</option>')+
    (CFG.lang==='en'?'<option value="T1">Q1 (Jan-Mar)</option><option value="T2">Q2 (Apr-Jun)</option>':'<option value="T1">T1 (Ian-Mar)</option><option value="T2">T2 (Apr-Iun)</option>')+
    (CFG.lang==='en'?'<option value="T3">Q3 (Jul-Sep)</option><option value="T4">Q4 (Oct-Dec)</option>':'<option value="T3">T3 (Iul-Sep)</option><option value="T4">T4 (Oct-Dec)</option>')+
    (CFG.lang==='en'?'<option value="S1">H1 (Jan-Jun)</option><option value="S2">H2 (Jul-Dec)</option></select>':'<option value="S1">S1 (Ian-Iun)</option><option value="S2">S2 (Iul-Dec)</option></select>')).replace('value="'+_dddF.period+'"','value="'+_dddF.period+'" selected');
  }
  h+='<div class="ddd-f1"></div>';
  // v0.13 - ordinea de pe toate paginile: import, export, apoi actiunea principala
  h+='<button class="btn bs" onclick="dddBulkImport()">'+T('ddd_bulk')+'</button>';
  h+='<button class="btn bw" onclick="genConsumATBWord()">'+T('ddd_export_word')+'</button>';
  h+='<button class="btn bp" onclick="editConsumATB()">'+T('ddd_add')+'</button>';
  h+='</div>';


  if(_fOn){
    const f=await _dddFilteredMx(y);
    h+='<div id="ddd-table-wrap">';
    // 0.34 (54) - anul fara niciun consum: caseta goala comuna cu importul (fara filtru aici: data = anul intreg)
    h+=(!data.length&&_dddView==='sumar')?esAct(_dddViewHTML(f.data,f.mx,f.cmp),{label:T('ddd_bulk'),onclick:'dddBulkImport()',ico:'folder-open'},'consum'):_dddViewHTML(f.data,f.mx,f.cmp);
    h+='</div>';
    el.innerHTML=h;
    if(_dddView==='sumar')_dddRenderCharts(f.cmp);
    return;
  }
  // v13.55 - trei panouri cerute de noul OMS; de la 1.2 fiecare in fila lui (inainte pliate sub lista de inregistrari)
  if(_dddView==='medic')h+='<div class="pn" id="ddd-p-doc"><div class="ph"><h3>'+
    (isEN?'Consumption by attending physician':'Consum pe medic curant')+'</h3></div>'+
    '<div class="pb">'+_dddDoctorHTML(data)+'</div></div>';
  if(_dddView==='durata')h+='<div class="pn" id="ddd-p-dur"><div class="ph"><h3>'+
    (isEN?'Mean duration of antibiotic therapy':'Durata medie a terapiei antibiotice')+
    (therapy.n?' <span class="ddd-lbl">('+fnd(therapy.mean,1)+' '+(isEN?'days':'zile')+')</span>':'')+
    '</h3></div><div class="pb">'+_dddTherapyHTML(therapy)+'</div></div>';
  if(_dddView==='avz')h+='<div class="pn" id="ddd-p-avz"><div class="ph"><h3>'+
    (isEN?'Restricted antibiotics — approval register':'Antibiotice cu avizare — registrul avizarilor')+
    ' <span class="ddd-lbl">('+approvals.length+')</span>'+
    '</h3></div><div class="pb">'+_dddApprovalsHTML(approvals,data)+'</div></div>';

  el.innerHTML=h;
}

// 1.2 (pagini incarcate) - starea filelor: fila, filtrele (pastrate intre file), pagina listei si cautarea. Intrarea din meniu duce pe Sumar.
var _dddView='sumar',_dddF={sec:'',mo:'',period:''},_dddPage=0,_dddQ='',_dddAvzPage=0,_dddYear=null;
var _dddNavV='sumar';
function _dddGo(v){_dddNavV=v;nav('consum_atb');_dddNavV='sumar'}   // intrarea din alta pagina direct pe o fila („De cand ai lipsit”)
function _dddOnNav(){_dddView=_dddNavV;_dddPage=0;_dddQ='';_dddAvzPage=0}
function setDddTab(v){_dddView=v;_dddPage=0;_dddAvzPage=0;return render()}
function setDddAvzPage(p){_dddAvzPage=p;render()}
function setDddPage(p){_dddPage=p;_dddRecRefresh()}
// Cautarea in lista de inregistrari: redeseneaza doar lista (campul isi pastreaza focusul), prima pagina.
function dddSearch(v){_dddQ=v;_dddPage=0;_dddRecRefresh()}
function _dddNorm(s){return String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()}
// Datele si matricea pe filtrele alese: aceeasi selectie ca dddRefresh de pana la 1.1 (fara filtre = anul intreg, ca la randarea paginii).
async function _dddFilteredMx(y){
  const sec=_dddF.sec,mo=_dddF.mo,period=_dddF.period;
  const allR=await ga('atb_consum');let data=allR.filter(r=>r.year===y);
  const _all=data;
  if(sec)data=data.filter(r=>r.section===sec);
  var _mlist=null;
  if(mo){data=data.filter(r=>r.month===+mo)}
  else if(period){
    var pm={T1:[1,2,3],T2:[4,5,6],T3:[7,8,9],T4:[10,11,12],S1:[1,2,3,4,5,6],S2:[7,8,9,10,11,12]};
    if(pm[period]){data=data.filter(r=>pm[period].includes(r.month));_mlist=pm[period]}
  }
  const moFilter=mo||null;
  // v13.94 (G-33a) - `moFilter` se calcula dar se trimitea `null`: consumul unei luni se impartea la
  // zilele-pat ale intregului an, deci DDD/100 iesea de ~12x mai mic decat in tabelul lunar din Word.
  const mx=buildConsumMatrix(data,y,sec||null,moFilter,_mlist,await dddPeriod(_all,y,sec||'',moFilter?[+moFilter]:_mlist));
  // 1.2+ (graficele): aceeasi selectie in anul trecut (aceleasi luni) si rata pe fiecare luna, in amandoi anii
  const E=CFG.lang==='en',sel=moFilter?[+moFilter]:(_mlist||[1,2,3,4,5,6,7,8,9,10,11,12]),own=allR.filter(r=>!sec||r.section===sec);
  const X=dddAccessYoY(own,y,sel),R=mx.ratePeriod,PP=await dddPeriod(allR,y-1,sec||'',R?R.months:[]),same=!!R&&PP.months.length>0&&PP.months.length===R.months.length;
  const pmx=same?buildConsumMatrix(own.filter(r=>R.months.indexOf(+r.month)>=0),y-1,null,null,null,PP):null;
  const ha=[await getHospitalActivity(y),await getHospitalActivity(y-1)];
  const line=(yy,h)=>[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>dddRateOn(own.filter(r=>+r.year===yy),dddPeriodFrom(allR,h,yy,sec||'',[m])));
  const cmp={y,X,pmx,cur:line(y,ha[0]),prev:line(y-1,ha[1]),per:R&&R.months.length?monthsYearLabel(R.months,y-1):'',now:R&&R.months.length?monthsYearLabel(R.months,y):''};
  return {data,mx,cmp};
}
// Continutul filelor Sumar si Inregistrari (dddRefresh il rescrie la schimbarea unui filtru)
function _dddViewHTML(data,mx,cmp){
  if(_dddView==='inreg')return _dddRecHTML(data);
  return _dddChartsHTML(mx,cmp)+_dddBuildTable(data,mx,cmp);
}
// 1.2+ (graficele, 23.12.2026) - doua grafice in locul inelului AWaRe si al graficului ESAC-Net, care aratau aceleasi trei procente ca povestea:
// (1) AWaRe pe aceeasi scara de 100 %: perioada aleasa, aceleasi luni din anul trecut si sectorul spitalicesc al tarii (cand profilul il are);
// (2) DDD la 100 zile-pacient pe luni, cu anul trecut pe acelasi grafic. Titlul spune constatarea.
function _dddChartsHTML(mx,cmp){
  const E=CFG.lang==='en',t=mx.totals,y=cmp.y;if(!(t.totalDDD>0))return '';
  const X=cmp.X,pc=x=>fnd(x,1)+'%',seg=v=>[{n:v[0],c:'ok',t:pc(v[0]),l:'Access '+pc(v[0])},{n:v[1],c:'warn',t:pc(v[1]),l:'Watch '+pc(v[1])},{n:v[2],c:'alarm',l:'Reserve '+pc(v[2])}];
  const row=(l,sub,v)=>({l,sub,segs:seg(v),v:'<small>Reserve </small>'+pc(v[2])});
  let h='<div class="ch-grid">',a='';
  if(t.j01DDD>0){
    const p=X.prevT,ec=_esacCountry(),d=X.same?t.pctAccess-p.pctAccess:null,rows=[row(monthsYearLabel(X.all,y),'',[t.pctAccess,t.pctWatch,t.pctReserve])];
    if(X.same)rows.push(row(monthsYearLabel(X.months,y-1),'',[p.pctAccess,p.pctWatch,p.pctReserve]));
    if(ec&&ec.awr)rows.push(row(_esacCC()+(E?', hospital sector':', sector spitalicesc'),'ESAC-Net'+_esacYr(ec.awrYear),ec.awr));
    const pp=x=>fnd(Math.abs(x),1)+(E?' percentage points ':' puncte procentuale ');
    const title='Access '+pc(t.pctAccess)+(d==null?'':fnd(Math.abs(d),1)===fnd(0,1)?(E?', as last year':', ca anul trecut'):(E?', '+pp(d)+(d>0?'above':'below')+' last year':', cu '+pp(d)+(d>0?'peste':'sub')+' anul trecut'));
    a=chHead(title,E?'Share of AWaRe DDDs':'Partea din DDD-urile AWaRe',[{c:'ok',l:'Access'},{c:'warn',l:'Watch'},{c:'alarm',l:'Reserve'}])+barList(rows,{max:100,h:32,cls:'chl-tall'});
  }else a='<div class="es es-sm"><p>'+T('ddd_no_data')+'</p></div>';
  h+='<div class="ch-card">'+a+'</div>';
  const both=cmp.cur.map((v,i)=>v!=null&&cmp.prev[i]!=null?[v,cmp.prev[i]]:null).filter(Boolean),up=both.filter(x=>x[0]>x[1]).length,n=both.length;
  let mxI=-1;cmp.cur.forEach((v,i)=>{if(v!=null&&(mxI<0||v>cmp.cur[mxI]))mxI=i});
  const t2=n?(up===0?(E?'Below last year in every month':'Sub anul trecut in fiecare luna'):up===n?(E?'Above last year in every month':'Peste anul trecut in fiecare luna'):(E?'Above last year in '+up+' of '+n+' months':'Peste anul trecut in '+up+' din '+n+' luni'))
    :(mxI>=0?(E?'The highest month: ':'Luna cea mai mare: ')+MO[mxI]:(E?'No monthly rate':'Fara rata pe luni'));
  h+='<div class="ch-card">'+chHead(t2+(n&&mxI>=0?(E?'; the highest in ':'; cel mai mult in ')+MO[mxI].toLowerCase()+' ('+fnd(cmp.cur[mxI],1)+')':''),E?'DDD per 100 patient-days, by month':'DDD la 100 zile-pacient, pe luni',
    [{c:'now',l:String(y)}].concat(cmp.prev.some(v=>v!=null)?[{c:'past',l:String(y-1)}]:[]))+'<div class="ch-h220"><canvas id="ddd-chart-mo"></canvas></div></div>';
  return h+'</div>';
}

// 1.4 (tabelele) - schimbarea fata de aceleasi luni din anul trecut, in DDD la 100 de zile-pacient. Pe rand: diferenta dintre cele doua coloane (un
// antibiotic fara consum anul trecut porneste de la 0; un DDD necalculabil in oricare an = null, „—”). up = substantele Watch si Reserve in crestere:
// cel putin 25 % SI cel putin 0,25 DDD la 100, pe SUBSTANTA, cu toate caile adunate (ciprofloxacina IV poate creste in timp ce totalul scade).
// Pragul spune la ce sa te uiti; nu e o regula din vreo norma. O cale fara DDD calculabil in vreunul dintre ani = substanta nu se marcheaza.
const DDD_UP_PCT=25,DDD_UP_MIN=0.25;
const _dddKey=r=>(r.atc||'')+'|'+r.name;   // randul: codul si numele cu calea (doua coduri pot avea acelasi nume)
function dddChange(rows,prevRows){
  const pv={},sum={},d={},up={};prevRows.forEach(r=>{pv[_dddKey(r)]=r.dddPer100});
  const r2=x=>Math.round(x*100)/100;   // diferenta celor doua cifre asa cum se vad pe rand (doua zecimale), ca scaderea sa iasa si pe hartie
  const add=(r,i)=>{const k=r.atc||r.name,s=sum[k]=sum[k]||[0,0,false];if(r.dddPer100==null)s[2]=true;else s[i]+=r.dddPer100};
  rows.forEach(r=>add(r,0));prevRows.forEach(r=>add(r,1));
  rows.forEach(r=>{
    // rand nou: porneste de la 0, in afara de cazul in care anul trecut substanta are un rand fara DDD calculabil (alta cale sau grame): atunci nu se stie
    const k=_dddKey(r),s=sum[r.atc||r.name],p=pv[k]===undefined?(s[2]?null:0):pv[k];
    d[k]=r.dddPer100==null||p==null?null:r2(r.dddPer100)-r2(p);
    if((r.aw==='W'||r.aw==='R')&&!s[2]&&s[0]-s[1]>=DDD_UP_MIN-1e-9&&s[0]>=s[1]*(1+DDD_UP_PCT/100)-1e-9)up[k]=true;
  });
  const now={},unk={};rows.forEach(r=>{now[_dddKey(r)]=1;if(r.dddPer100==null)unk[r.atc||r.name]=1});   // pe rand (cu calea), ca randurile si nota sa dea impreuna schimbarea din TOTAL
  const gone=prevRows.filter(r=>r.dddPer100>0&&!now[_dddKey(r)]&&!unk[r.atc||r.name]);   // folosita anul acesta fara DDD calculabil (cale necunoscuta, grame): nu se spune ca lipseste
  return {d:d,up:up,gone:gone};
}
function _dddSigned(v,dec){return v==null?'—':Math.abs(v)<0.5/Math.pow(10,dec)?_dddFmt(0,dec):(v>0?'+':'−')+_dddFmt(Math.abs(v),dec)}
var _dddAw='';   // pastila aleasa deasupra tabelului pe substante: '' (toate), W, R, up
function dddAwPick(k){_dddAw=k;return dddRefresh()}
function _dddBuildTable(data,mx,cmp){
  if(mx.rows.length===0)return '<div class="es"><p>'+T('ddd_no_data')+'</p></div>';
  const E=CFG.lang==='en',tot=mx.totals.totalDDD,P=cmp&&cmp.pmx,pv={};if(P)P.rows.forEach(r=>{pv[_dddKey(r)]=r.dddPer100});
  const C=P?dddChange(mx.rows,P.rows):null,hit={'':()=>true,W:r=>r.aw==='W',R:r=>r.aw==='R',up:r=>!!C&&!!C.up[_dddKey(r)]};
  const sel=_dddAw==='up'&&!C?'':_dddAw,shown=mx.rows.filter(hit[sel]);
  const pills=[['',E?'All':'Toate'],['W','Watch'],['R','Reserve']].concat(C?[['up',E?'Watch and Reserve, rising':'Watch si Reserve in crestere',
    E?'At least '+DDD_UP_PCT+'% and at least '+fnd(DDD_UP_MIN,2)+' DDD per 100 patient-days more than in the same months last year, per substance, all routes added up'
     :'Cu cel putin '+DDD_UP_PCT+'% si cel putin '+fnd(DDD_UP_MIN,2)+' DDD la 100 zile-pacient mai mult decat in aceleasi luni din anul trecut, pe substanta, cu toate caile adunate']]:[]);
  const top=mx.rows.reduce((m,r)=>Math.max(m,r.totalDDD||0),0);
  let h='<div class="ddd-pills">'+tabBar(pills.map(x=>({id:x[0],label:x[1],title:x[2],n:mx.rows.filter(hit[x[0]]).length,onclick:'dddAwPick('+_jsArg(x[0])+')'})),sel,'pill','tb-inline')+'</div>';
  if(!shown.length)return h+'<div class="es es-sm"><p>'+(sel==='up'?(E?'No Watch or Reserve antibiotic is rising.':'Niciun antibiotic Watch sau Reserve in crestere.'):(E?'No antibiotic in this class.':'Niciun antibiotic din aceasta clasa.'))+'</p></div>';
  h+='<div class="ddd-wrap"><table class="dt ddd-dt"><thead><tr><th>'+T('ddd_substance')+'</th><th>ATC</th><th>'+T('ddd_aware_label')+'</th><th>'+T('ddd_quantity')+'</th><th>'+T('ddd_ddds')+'</th><th class="num">'+(E?'Share of DDDs':'Parte din DDD')+'</th><th>'+T('ddd_per_100')+'</th>'+(P?'<th>'+esc(cmp.per)+'</th><th class="num">'+(E?'Change':'Schimbare')+'</th>':'')+'</tr></thead><tbody>';
  shown.forEach(r=>{
    const k=_dddKey(r),up=C&&C.up[k];
    h+='<tr'+(up?' class="row-warn"':'')+'><td>'+esc(r.name)+'</td><td class="ddd-sub">'+esc(r.atc)+'</td>';
    h+='<td>'+awareCell(r.aw,E)+'</td>';   // 1.0 G3-d (F2)
    h+='<td class="num">'+fnd(r.totalG,1)+(r.unit==='MU'?' MU':'g')+'</td>';   // 1.0 G0-c (N9): fnd, separatorul de mii al limbii; 1.0 D3: MU la colistina
    h+='<td class="num">'+fnd(r.totalDDD,1)+'</td>'+(r.totalDDD===null?'<td class="num">'+nd()+'</td>':barCell(r.totalDDD,top,fnd(tot>0?r.totalDDD/tot*100:null,1)+'%'));
    h+='<td class="num">'+_dddFmt(r.dddPer100,2)+'</td>'+(P?'<td class="num ddd-mut">'+_dddFmt(pv[k]===undefined?null:pv[k],2)+'</td><td class="num '+(up?'ddd-up':'ddd-mut')+'">'+(up&&C.d[k]>0?'▲ ':'')+_dddSigned(C.d[k],2)+'</td>':'')+'</tr>';
  });
  if(sel)return h+'</tbody></table></div>';   // totalul e al tuturor substantelor, deci sub o clasa aleasa nu se scrie
  // Totals row
  h+='<tr class="ddd-total"><td>TOTAL</td><td></td><td></td>';
  h+='<td class="num">'+fnd(mx.rows.filter(r=>r.unit!=='MU').reduce((s,r)=>s+r.totalG,0),1)+'g</td>';   // 1.0 D3: totalul de grame nu aduna MU
  h+='<td class="num">'+fnd(tot,1)+'</td><td></td>';
  h+='<td class="num">'+_dddFmt(mx.totals.dddPer100,2)+'</td>'+(P?'<td class="num">'+_dddFmt(P.totals.dddPer100,2)+'</td><td class="num">'+_dddSigned(mx.totals.dddPer100==null||P.totals.dddPer100==null?null:Math.round(mx.totals.dddPer100*100)/100-Math.round(P.totals.dddPer100*100)/100,2)+'</td>':'')+'</tr>';
  h+='</tbody></table></div>';
  if(C&&C.gone.length)h+='<div class="ddd-sub ddd-mt6">'+(E?'Used in '+esc(cmp.per)+', not in '+esc(cmp.now)+': ':'Folosite in '+esc(cmp.per)+', nu si in '+esc(cmp.now)+': ')+C.gone.map(r=>esc(r.name)+' ('+_dddFmt(r.dddPer100,2)+')').join(', ')+'.</div>';
  const _on=dddOutsideNote(mx.ratePeriod,A.year,E);if(_on)h+='<div class="ddd-sub ddd-mt6">'+esc(_on)+'</div>';   // 1.2: lunile din afara ratei
  // 0.42 (E1, D5) - DDD/1000 locuitori/zi (ESAC-Net, total) e alta unitate: ramane scris sub tabel, cu anul datelor, nu pe grafic
  const ec=_esacCountry(),eu=_esacEu(),pt=[];if(ec&&ec.ddd!=null)pt.push(esc(_esacCC())+' '+fnd(ec.ddd,1)+_esacYr(ec.dddYear));if(eu.ddd!=null)pt.push((E?'EU/EEA ':'UE/SEE ')+fnd(eu.ddd,1)+_esacYr(eu.dddYear));
  if(pt.length)h+='<div class="ddd-sub ddd-mt6">ESAC-Net ('+(E?'total care: community + hospital':'total: comunitar + spital')+'): '+pt.join(' · ')+' DDD/1000 '+(E?'inhabitants/day — a different unit, not directly comparable':'locuitori/zi — alta unitate, nu se compara direct')+'</div>';
  return h;
}

// 1.2 (pagini incarcate) - lista inregistrarilor (fila Inregistrari): campul de cautare, apoi lista paginata ca la Autocontrol (_acPagHTML, sus si
// jos). Cautarea si pagina schimba doar lista (#ddd-rec-list); filtrele de deasupra rescriu fila si duc la pagina 1.
function _dddRecHTML(data){
  const isEN=CFG.lang==='en';
  if(!data.length)return '<div class="es"><p>'+T('ddd_no_data')+'</p></div>';
  let h='<h4 class="ddd-h2">'+T('ddd_computed')+' ('+data.length+(isEN?' records)</h4>':' inregistrari)</h4>');
  h+='<div class="ddd-q"><input type="search" id="ddd-q" value="'+esc(_dddQ)+'" placeholder="'+(isEN?'Search substance, ATC, ward…':'Cauta substanta, ATC, sectie…')+'" oninput="dddSearch(this.value)" aria-label="'+(isEN?'Search records':'Cauta in inregistrari')+'"></div>';
  window._dddRecData=data;
  return h+'<div id="ddd-rec-list">'+_dddRecList(data)+'</div>';
}
function _dddRecRefresh(){var el=document.getElementById('ddd-rec-list');if(el&&window._dddRecData)el.innerHTML=_dddRecList(window._dddRecData)}
function _dddRecList(data){
  const isEN=CFG.lang==='en',mo=getMO();
  let recs=data.slice().sort((a,b)=>(a.month-b.month)||(a.atc||'').localeCompare(b.atc||''));
  const lbl=r=>{var _rc=atcRouteCanon(r.atc,r.atb_name,r.route);return {rc:_rc,name:_rc!==atcCanon(r.atc,r.atb_name)?atbLabel(_rc):atbLabel(r.atc,r.atb_name)}};
  if(_dddQ.trim()){const q=_dddNorm(_dddQ.trim());recs=recs.filter(r=>{var l=lbl(r);return [l.name,l.rc,r.atc,rSec(r.section),mo[(r.month||1)-1],r.route,r.doctor].some(v=>_dddNorm(v).indexOf(q)>=0)})}
  if(!recs.length)return '<div class="es"><p>'+(isEN?'No record matches the search.':'Nicio inregistrare nu corespunde cautarii.')+'</p></div>';
  const pages=Math.max(1,Math.ceil(recs.length/AC_PAGE_SIZE));if(_dddPage>pages-1)_dddPage=pages-1;
  const pag=_acPagHTML(recs.length,pages,isEN,_dddPage,'setDddPage','inregistrari','records');
  let h=pag+'<div class="ddd-wrap"><table class="dt"><thead><tr><th>'+T('ddd_month')+'</th><th>'+T('ddd_section')+'</th><th>'+T('ddd_substance')+'</th><th>ATC</th><th>'+T('ddd_quantity')+'</th><th>'+T('ddd_route')+'</th><th>'+T('ddd_ddds')+(isEN?'</th><th>Actions</th></tr></thead><tbody>':'</th><th>Actiuni</th></tr></thead><tbody>');
  recs.slice(_dddPage*AC_PAGE_SIZE,(_dddPage+1)*AC_PAGE_SIZE).forEach(r=>{
    const ddds=recDDD(r);   // 1.0 G3-d (b1): dupa cale; null -> „—”; 1.0 D3: cantitatea in unitatea codului
    var l=lbl(r);   // 1.0 D6: J01XD01 oral se afiseaza ca P01AB01
    h+='<tr><td>'+mo[(r.month||1)-1]+'</td><td>'+esc(rSec(r.section))+'</td><td>'+esc(l.name)+'</td>';
    h+='<td class="ddd-sub">'+esc(l.rc)+'</td>';
    h+='<td class="num">'+atbQtyText(r)+'</td>';   // 1.0 D3
    h+='<td>'+esc(r.route||'—')+'</td>';
    h+='<td class="num">'+fnd(ddds,1)+'</td>';
    h+='<td class="act"><button onclick="editConsumATB('+_jsArg(r.id)+')">&#9998;</button><button onclick="delRec(\'atb_consum\','+_jsArg(r.id)+')">'+ico('trash-2','solo')+'</button></td></tr>';
  });
  h+='</tbody></table></div>';
  return h+pag;
}

function _dddRenderCharts(cmp){
  if(_dddChartMo){try{_dddChartMo.destroy()}catch(e){}_dddChartMo=null}   // poate fi deja distrus de _chartsGc (ui.js)
  if(!document.getElementById('ddd-chart-mo'))return;
  const S=[];if(cmp.prev.some(v=>v!=null))S.push({label:String(cmp.y-1),data:cmp.prev,c:pal('nodata'),w:2});
  S.push({label:String(cmp.y),data:cmp.cur,c:pal('neutral'),w:3});
  _dddChartMo=chLines('ddd-chart-mo',S,{unit:CFG.lang==='en'?'DDD/100 patient-days':'DDD/100 zile-pacient'});
}

// 1.2 (pagini incarcate) - la schimbarea unui filtru: filtrele se retin (_dddF), lista revine la pagina 1, fila curenta se rescrie
async function dddRefresh(){
  _dddF={sec:document.getElementById('ddd-sec')?.value||'',mo:document.getElementById('ddd-mo')?.value||'',period:document.getElementById('ddd-period')?.value||''};
  _dddPage=0;
  const f=await _dddFilteredMx(A.year);
  const wrap=document.getElementById('ddd-table-wrap');
  if(wrap)wrap.innerHTML=_dddViewHTML(f.data,f.mx,f.cmp);
  if(_dddView==='sumar')_dddRenderCharts(f.cmp);
}

async function editConsumATB(id){
  const allData=await ga('atb_consum');
  let r=id?allData.find(x=>x.id===id):{year:A.year,month:new Date().getMonth()+1,section:'',atc:'',atb_name:'',quantity_g:'',route:'',notes:''};   // 1.0 D1 (2a Fable): fara cale implicita; o pune dddUpdatePreview dupa cod
  if(id&&r)_editRemember('atb_consum',r);   // v13.98
  if(!r)r={year:A.year,month:new Date().getMonth()+1};

  const mo=getMO();
  let moH='';for(let i=1;i<=12;i++)moH+='<option value="'+i+'" '+(i===r.month?'selected':'')+'>'+mo[i-1]+'</option>';

  let atbH='<option value="">— '+T('ddd_substance')+' —</option>';
  (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(g=>{
    // Only J01 antibacterials for consumption tracking (skip J02 antifungals, J04 TB, J05 antivirals)
    atbH+='<optgroup label="'+esc(g.g)+'">';
    g.items.forEach(it=>{
      const awBadge=it.aw?(' ['+esc(it.aw)+']'):'';
      atbH+='<option value="'+esc(it.a)+'" '+(it.a===atcCanon(r.atc,r.atb_name)?'selected':'')+'>'+esc(atbLabel(it.a,it.n))+' ('+esc(it.a)+')'+awBadge+'</option>';
    });
    atbH+='</optgroup>';
  });

  // 1.0 D1 (2a Fable): optiunea goala „—” (cale nealeasa); la codurile cu DDD pe cale dialogul nu propune nicio cale
  const routeH='<option value="" '+(!r.route?'selected':'')+'>—</option>'+ATB_ROUTES.map(rt=>'<option value="'+rt.v+'" '+(rt.v===r.route?'selected':'')+'>'+rt.n+'</option>').join('');
  _dddRouteTouched=!!id;
  // v13.55 - medicul curant e text liber (ca in IAAM), cu sugestii din ce s-a introdus deja.
  // Nu vine din CFG.personnel: acolo e echipa CPIAAM, nu medicii prescriptori din sectii.
  const docsSeen=Array.from(new Set(allData.map(x=>(x.doctor||'').trim()).filter(Boolean))).sort();
  const docList='<datalist id="ddd-doc-list">'+docsSeen.map(d=>'<option value="'+esc(d)+'"></option>').join('')+'</datalist>';

  var isEN=CFG.lang==='en';
  openM(id?(isEN?'Edit consumption':'Editare Consum'):(isEN?'Add antibiotic consumption':'Adauga Consum Antibiotic'),
    '<div class="fr"><div class="fg"><label>'+T('ddd_section')+'</label><select id="f-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div>'+
    '<div class="fg"><label>'+T('ddd_month')+'</label><select id="f-mo">'+moH+'</select></div></div>'+
    '<div class="fg"><label>'+T('ddd_substance')+'</label><select id="f-atc" onchange="dddUpdatePreview()">'+atbH+'</select></div>'+
    '<div class="fr"><div class="fg"><label>'+T('ddd_quantity')+'<span id="f-qty-unit">'+(isEN?' (grams)':' (grame)')+'</span></label><input type="number" id="f-qty" value="'+(atbUnit(r.atc,r.atb_name)==='MU'?(r.quantity_mu!=null?esc(r.quantity_mu):''):esc(r.quantity_g||''))+'" min="0" step="0.1" oninput="dddUpdatePreview()"></div>'+
    '<div class="fg"><label>'+T('ddd_route')+'</label><select id="f-route" onchange="_dddRouteTouched=true;dddUpdatePreview()">'+routeH+'</select></div></div>'+
    // 1.0 D4: forma, doar cand codul ales are DDD dupa forma (amfotericina B); fara alegere implicita
    '<div class="fg" id="f-form-fg" style="display:none"><label>'+(isEN?'Formulation':'Forma')+'</label><select id="f-form" onchange="dddUpdatePreview()"><option value="">—</option>'+DDD_FORMS.map(function(f){return '<option value="'+f+'" '+(f===r.formulation?'selected':'')+'>'+atbFormLabel(f,isEN)+'</option>'}).join('')+'</select></div>'+
    (isEN?'<div class="fg"><label>Attending physician <span class="cnsd-b400-ctxtL-fs11">(optional)</span></label>':'<div class="fg"><label>Medic curant <span class="cnsd-b400-ctxtL-fs11">(optional)</span></label>')+
      '<input id="f-doc" list="ddd-doc-list" value="'+esc(r.doctor||'')+(isEN?'" placeholder="e.g. Dr. John Smith" autocomplete="off">':'" placeholder="ex: Dr. Popescu Ion" autocomplete="off">')+docList+'</div>'+
    '<div id="ddd-preview" class="cnsd-p8_12-bgbg-r6-fs12-mt6"></div>'+
    (isEN?'<div class="fg cnsd-mt8"><label>Notes</label><textarea id="f-n" rows="2">':'<div class="fg cnsd-mt8"><label>Observatii</label><textarea id="f-n" rows="2">')+esc(r.notes||'')+'</textarea></div>',
  '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button><button class="btn bp" onclick="saveConsumATB('+_jsArg(id||null)+')">'+T('btn_save')+'</button>');
  setTimeout(()=>{dddUpdatePreview();attachDirtyTracking()},50);
}

function dddUpdatePreview(){
  const atc=document.getElementById('f-atc')?.value||'';
  const qty=parseFloat(document.getElementById('f-qty')?.value)||0;
  const prev=document.getElementById('ddd-preview');
  if(!prev)return;
  // 1.0 D1 (2a Fable): la o inregistrare noua, cat timp calea n-a fost atinsa: „IV” la codurile cu un singur DDD (ca pana acum), nimic la cele cu DDD
  // pe cale — utilizatorul o alege; salvarea fara cale e permisa, cu DDD-ul spus ca necalculabil
  var _rtEl=document.getElementById('f-route');if(_rtEl&&!_dddRouteTouched&&atc){var _itR=_atbItem(atc);_rtEl.value=(_itR&&_itR.dddRoute)?'':'IV'}
  // 1.0 D3: eticheta unitatii dupa cod (MU la colistina)
  var _qu=document.getElementById('f-qty-unit');if(_qu)_qu.textContent=atbUnit(atc)==='MU'?(CFG.lang==='en'?' (MU, million units)':' (MU, milioane de unitati)'):(CFG.lang==='en'?' (grams)':' (grame)');
  // 1.0 D4: campul formei se vede doar la codurile cu DDD dupa forma
  var _ffg=document.getElementById('f-form-fg'),_itF=_atbItem(atc);if(_ffg)_ffg.style.display=(_itF&&_itF.dddForm)?'':'none';
  if(!atc||!qty){prev.innerHTML=(CFG.lang==='en'?'<span class="cnsd-ctxtL">Select the antibiotic and enter the quantity to see the calculated DDDs.</span>':'<span class="cnsd-ctxtL">Selecteaza antibioticul si introdu cantitatea pentru a vedea DDD-urile calculate.</span>');return}
  const _rt=document.getElementById('f-route')?.value||'';const _fm=document.getElementById('f-form')?.value||'';const ddd=atbDDD(atc,undefined,_rt,_fm);const aw=atbAWaRe(atc,undefined,_rt);const ddds=calcDDD(atc,qty,undefined,_rt,_fm);   // 1.0 D4: + forma   // 1.0 G3-d: clasa si (b1) DDD-ul dupa calea aleasa
  // 1.0 G3-d (b1): fara cale aleasa, la fosfomicina DDD-ul unitar si DDD-urile sunt „—” (OMS: 3 g oral, 8 g parenteral)
  prev.innerHTML=(CFG.lang==='en'?'Unit DDD: <b>':'DDD unitar: <b>')+(ddd===null?'—':ddd+(atbUnit(atc)==='MU'?' MU':'g'))+'</b> | AWaRe: '+awareCell(aw,CFG.lang==='en')+' | '+T('ddd_ddds')+': <b>'+(ddds===null?'—':ddds.toFixed(2))+'</b>'+
    (ddd===null?' <span class="cnsd-ctxtL">'+((_itF&&_itF.dddInhRef&&atbRouteKind(_rt)==='I')?(CFG.lang==='en'?'(inhaled form: the application does not calculate its DDD; WHO '+dddInhDoses(atc,true)+')':'(forma inhalatorie: aplicatia nu ii calculeaza DDD-ul; OMS '+dddInhDoses(atc,false)+')'):(_itF&&_itF.dddForm)?(CFG.lang==='en'?'(choose the formulation: WHO DDD '+dddFormDoses(atc,true)+')':'(alege forma: DDD OMS '+dddFormDoses(atc,false)+')'):(CFG.lang==='en'?'(choose the route: WHO DDD '+dddRouteDoses(atc,true)+')':'(alege calea: DDD OMS '+dddRouteDoses(atc,false)+')'))+'</span>':'');   // 1.0 D4: forma; 1.0 D5: forma inhalatorie   // 1.0 D1: dozele codului ales
}

async function saveConsumATB(id){
  const mc=document.getElementById('mdc');
  const v=s=>{const el=mc.querySelector('#'+s)||document.getElementById(s);return el?el.value:''};
  const sec=v('f-sec'),mo=+v('f-mo'),atc=v('f-atc'),qty=parseFloat(v('f-qty'))||0,route=v('f-route'),notes=v('f-n').trim();
  if(needSection(sec))return;
  if(!atc){alert(_M('Selecteaza antibioticul.'));return}
  if(qty<=0){alert(atbUnit(atc)==='MU'?_M('Introdu cantitatea in MU (milioane de unitati).'):_M('Introdu cantitatea in grame.'));return}
  // 1.0 D3: la colistina cantitatea se salveaza in quantity_mu (fara quantity_g); editarea unei inregistrari vechi in grame o trece pe MU
  const rec={year:A.year,month:mo,section:sec,atc:atc,atb_name:atbName(atc),route:route,doctor:v('f-doc').trim(),notes:notes};
  if(atbUnit(atc)==='MU')rec.quantity_mu=qty;else rec.quantity_g=qty;
  {const _itS=_atbItem(atc);if(_itS&&_itS.dddForm)rec.formulation=v('f-form');}   // 1.0 D4: forma, doar la amfotericina B ('' = nealeasa)
  if(id)rec.id=id;
  if(id&&!(await _editCheckConflict('atb_consum',id)))return;   // v13.98
  await pt('atb_consum',rec);
  logActivity((CFG.lang==='en'?(id?'Edited':'Added')+' ATB consumption — ':(id?'Editat':'Adaugat')+' consum ATB — ')+(CFG.lang==='en'?atbLabel(atc):atbName(atc))+' '+qty+(atbUnit(atc)==='MU'?' MU ':'g ')+rSec(sec));toastSaved();
  closeM();render();
}

var _dddImportRows=[];
function dddBulkImport(){
  _dddImportRows=[];
  var isEN=CFG.lang==='en';
  openM((isEN?'Import Data — Antibiotic Consumption':'Import Date — Consum Antibiotice'),
    (isEN?'<div class="ib inf">Upload a CSV/Excel file with antibiotic consumption data from the pharmacy. The application detects the columns automatically and matches wards by name.</div>':'<div class="ib inf">Incarca un fisier CSV/Excel cu datele de consum antibiotice din farmacie. Aplicatia detecteaza automat coloanele si potriveste sectiile dupa nume.</div>')+
    '<div class="cnsd-dflex-g10-aicenter-m12_0">'+
      (isEN?'<label class="btn bp cnsd-curpointer"><input type="file" accept=".csv,.txt,.xls,.xlsx,.html,.htm" onchange="dddParseFile(this.files[0])" class="cnsd-dnone">'+ico('folder-open')+'Select file (CSV / Excel)</label>':'<label class="btn bp cnsd-curpointer"><input type="file" accept=".csv,.txt,.xls,.xlsx,.html,.htm" onchange="dddParseFile(this.files[0])" class="cnsd-dnone">'+ico('folder-open')+'Selecteaza fisier (CSV / Excel)</label>')+
      (isEN?'<span id="ddd-imp-fname" class="cnsd-fs12-ctxtL">No file selected</span></div>':'<span id="ddd-imp-fname" class="cnsd-fs12-ctxtL">Niciun fisier selectat</span></div>')+
    '<div id="ddd-imp-mapping" class="cnsd-m12_0-p12-bgbg-r8" style="display:none"></div>'+
    '<div id="ddd-imp-preview"></div>'+
    '<div id="ddd-imp-stats" class="cnsd-mt10" style="display:none"></div>','');
}

function _dddDetectSep(line){
  var tab=line.split('\t').length,semi=line.split(';').length,comma=line.split(',').length;
  if(tab>=semi&&tab>=comma&&tab>1)return '\t';
  if(semi>=comma&&semi>1)return ';';
  return ',';
}

function _dddMatchSection(name){
  if(!name)return null;
  var nl=name.trim().toLowerCase();
  // Try exact ID match first
  var byId=CFG.sections.find(function(s){return s.id===name.trim()});
  if(byId)return byId.id;
  // Try exact name match
  var byName=CFG.sections.find(function(s){return(s.name||'').toLowerCase()===nl});
  if(byName)return byName.id;
  // Try code match
  var byCode=CFG.sections.find(function(s){return(s.code||'').toLowerCase()===nl});
  if(byCode)return byCode.id;
  // Fuzzy: contains
  var byContains=CFG.sections.find(function(s){return(s.name||'').toLowerCase().includes(nl)||nl.includes((s.name||'').toLowerCase())});
  if(byContains)return byContains.id;
  return null;
}

function _dddMatchATC(val){
  if(!val)return null;
  var v=val.trim().toUpperCase();
  // Direct ATC code
  var flat=_atbFlat();
  if(flat[v])return v;
  // 0.24 - un cod de dinainte de 0.24 (J01DD62, J01XX05) primeste codul din lista (atcCanon, data_atb.js)
  var vc=atcCanon(v);
  if(vc!==v&&flat[vc])return vc;
  // Try by name
  var vl=val.trim().toLowerCase();
  var found=null;
  var _al=(typeof getAtbList==='function'?getAtbList():ATB_LIST);
  _al.forEach(function(g){g.items.forEach(function(it){
    if(!found&&it.n.toLowerCase()===vl)found=it.a;
  })});
  if(found)return found;
  // Fuzzy name match (first 6 chars)
  _al.forEach(function(g){g.items.forEach(function(it){
    if(!found&&vl.length>=4&&it.n.toLowerCase().startsWith(vl.substring(0,6)))found=it.a;
  })});
  return found;
}

function _dddDetectColumns(headers){
  var map={section:-1,month:-1,atc:-1,quantity:-1,route:-1,doctor:-1};
  headers.forEach(function(h,i){
    var hl=h.toLowerCase().trim();
    if(map.section<0&&(/sect|departm|ward|clinica|compartiment/.test(hl)))map.section=i;
    if(map.month<0&&(/luna|month|perioada|period/.test(hl)))map.month=i;
    if(map.atc<0&&(/atc|cod.*atc|antibiotic|substant|medicam/.test(hl)))map.atc=i;
    if(map.quantity<0&&(/cantit|quantit|grame|gram|qty|consum|amount/.test(hl)))map.quantity=i;
    if(map.route<0&&(/cale|route|admin/.test(hl)))map.route=i;
    // v13.55 - medicul curant, cerut de noul OMS pentru defalcarea consumului
    if(map.doctor<0&&(/medic|doctor|prescri|curant/.test(hl)))map.doctor=i;
  });
  return map;
}

function _dddParseMonth(val){
  if(!val)return 0;
  var v=String(val).trim();
  // 1.0 G2-a (K1b) - o celula de tip data din .xlsx iese acum AAAA-LL-ZZ (dateNF): luna e a doua parte. Pana la 1.0 iesea „3/1/26”, iar
  // parseInt lua prima cifra (luna, din intamplare corect); „2026-03-01” ar fi dat 2026, deci luna necunoscuta. La fel „2026-03”.
  var mI=v.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?(?:[ T].*)?$/);
  if(mI){var mo=+mI[2];return (mo>=1&&mo<=12&&(!mI[3]||(typeof _dateYMD==='function'?!!_dateYMD(+mI[1],mo,+mI[3]):true)))?mo:0}
  var n=parseInt(v);if(n>=1&&n<=12)return n;
  var moNames=['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','nov','dec',
               'jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  var vl=v.toLowerCase().substring(0,3);
  var idx=moNames.indexOf(vl);
  if(idx>=0)return(idx%12)+1;
  return 0;
}

async function dddParseFile(file){
  if(!file)return;
  document.getElementById('ddd-imp-fname').textContent=file.name+' ('+Math.round(file.size/1024)+' KB)';
  var rows=[];
  // v13.96 (G-33c) - butonul spunea „CSV / Excel" si accepta .xlsx, dar citea fisierul ca TEXT: un .xlsx
  // (arhiva ZIP) dadea antete gunoi si „Nu s-au gasit randuri valide". Un Excel adevarat (ZIP sau OLE)
  // se citeste cu SheetJS, deja incarcat, si intra pe acelasi drum ca un CSV.
  if(/\.xlsx?$/i.test(file.name)&&typeof XLSX!=='undefined'){
    try{
      var _buf=await file.arrayBuffer();var _u8=new Uint8Array(_buf);
      var _isZip=_u8[0]===0x50&&_u8[1]===0x4B,_isOle=_u8[0]===0xD0&&_u8[1]===0xCF;
      if(_isZip||_isOle){
        // 1.0 G2-a (K1b) - o luna scrisa ca data Excel iese AAAA-LL-ZZ (cellDates + xlsxIsoDates; dateNF acopera doar numFmt 14), nu „m/d/yy”;
        // _dddParseMonth o citeste
        var _wb=XLSX.read(_buf,{type:'array',cellDates:true,dateNF:'yyyy-mm-dd'});var _ws=_wb.Sheets[_wb.SheetNames[0]];xlsxIsoDates(_ws);
        rows=XLSX.utils.sheet_to_json(_ws,{header:1,raw:false,defval:'',dateNF:'yyyy-mm-dd'}).map(function(r){return r.map(function(c){return String(c==null?'':c).trim()})}).filter(function(r){return r.some(function(c){return c!==''})});
        if(rows.length<2){alert(_M('Fisierul trebuie sa aiba cel putin un header + un rand de date.'));return}
        _dddBuildMapping(rows);return;
      }
    }catch(e){errAlert(e,'Nu am putut citi fisierul Excel.','Could not read the Excel file.');return}
  }
  var txt=await file.text();
  // Auto-detect HTML (Excel saves as HTML)
  if(txt.trim().startsWith('<')||file.name.match(/\.xls$/i)){
    var parser=new DOMParser();
    var doc=parser.parseFromString(txt,'text/html');
    var tables=doc.querySelectorAll('table');
    if(tables.length===0){alert(_M('Nu s-au gasit tabele in fisier.'));return}
    var table=tables[0];
    table.querySelectorAll('tr').forEach(function(tr){
      var cells=[];tr.querySelectorAll('td,th').forEach(function(td){cells.push(td.textContent.trim())});
      if(cells.length>0&&cells.some(function(c){return c!==''}))rows.push(cells);
    });
  }else{
    // CSV/TSV
    var lines=txt.split(/\r?\n/).filter(function(l){return l.trim()});
    if(lines.length===0){alert(_M('Fisierul e gol.'));return}
    var sep=_dddDetectSep(lines[0]);
    rows=lines.map(function(l){return l.split(sep).map(function(c){return c.trim().replace(/^"|"$/g,'')})});
  }
  if(rows.length<2){alert(_M('Fisierul trebuie sa aiba cel putin un header + un rand de date.'));return}
  _dddBuildMapping(rows);
}

function _dddBuildMapping(rows){
  var headers=rows[0];
  var auto=_dddDetectColumns(headers);
  var isEN=CFG.lang==='en';
  var colOpts=(isEN?'<option value="-1">— ignore —</option>':'<option value="-1">— ignora —</option>');
  headers.forEach(function(h,i){colOpts+='<option value="'+i+'">'+esc(h||(isEN?'Column ':'Coloana ')+(i+1))+'</option>'});

  var mapDiv=document.getElementById('ddd-imp-mapping');
  mapDiv.style.display='';
  mapDiv.innerHTML=
    (isEN?'<div class="cnsd-b600-mb8-fs13">Column mapping</div>':'<div class="cnsd-b600-mb8-fs13">Potrivire coloane</div>')+
    '<div class="cnsd-dflex-fwwrap-g10">'+
    (isEN?'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Ward</label><select id="ddd-map-sec" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">':'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Sectie</label><select id="ddd-map-sec" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">')+colOpts.replace('value="'+auto.section+'"','value="'+auto.section+'" selected')+'</select></div>'+
    (isEN?'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Month</label><select id="ddd-map-mo" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">':'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Luna</label><select id="ddd-map-mo" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">')+colOpts.replace('value="'+auto.month+'"','value="'+auto.month+'" selected')+'</select></div>'+
    '<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Antibiotic / ATC</label><select id="ddd-map-atc" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">'+colOpts.replace('value="'+auto.atc+'"','value="'+auto.atc+'" selected')+'</select></div>'+
    (isEN?'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Quantity (g)</label><select id="ddd-map-qty" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">':'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Cantitate (g)</label><select id="ddd-map-qty" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">')+colOpts.replace('value="'+auto.quantity+'"','value="'+auto.quantity+'" selected')+'</select></div>'+
    (isEN?'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Route of administration</label><select id="ddd-map-route" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">':'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Cale administrare</label><select id="ddd-map-route" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">')+colOpts.replace('value="'+auto.route+'"','value="'+auto.route+'" selected')+'</select></div>'+
    (isEN?'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Attending physician (optional)</label><select id="ddd-map-doc" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">':'<div class="fg cnsd-f1-mw140"><label class="cnsd-fs11">Medic curant (optional)</label><select id="ddd-map-doc" onchange="_dddRefreshPreview()" class="cnsd-fs12-p4">')+colOpts.replace('value="'+auto.doctor+'"','value="'+auto.doctor+'" selected')+'</select></div>'+
    '</div>';
  // Store raw rows for preview
  window._dddRawRows=rows;
  _dddRefreshPreview();
}

function _dddRefreshPreview(){
  var rows=window._dddRawRows;if(!rows||rows.length<2)return;
  var iSec=+document.getElementById('ddd-map-sec').value;
  var iMo=+document.getElementById('ddd-map-mo').value;
  var iAtc=+document.getElementById('ddd-map-atc').value;
  var iQty=+document.getElementById('ddd-map-qty').value;
  // 1.0 D3: antetul coloanei de cantitate sau o coloana de unitate spune MU (milioane de unitati)? Doar atunci colistina intra in MU (dddRowMu)
  var iUnit=dddUnitCol(rows[0]);
  var iRoute=+document.getElementById('ddd-map-route').value;
  var iDoc=(document.getElementById('ddd-map-doc')?+document.getElementById('ddd-map-doc').value:-1);
  var isEN=CFG.lang==='en';

  if(iAtc<0||iQty<0){
    document.getElementById('ddd-imp-preview').innerHTML=(isEN?'<div class="ib wrn">Select at least the Antibiotic/ATC and Quantity columns.</div>':'<div class="ib wrn">Selecteaza cel putin coloanele Antibiotic/ATC si Cantitate.</div>');
    return;
  }

  _dddImportRows=[];
  var errors=0,warnings=0;
  for(var i=1;i<rows.length;i++){
    var r=rows[i];
    var rawSec=iSec>=0?r[iSec]||'':'';
    var rawMo=iMo>=0?r[iMo]||'':'';
    var rawAtc=iAtc>=0?r[iAtc]||'':'';
    var rawQty=iQty>=0?r[iQty]||'':'';
    var rawRoute=iRoute>=0?r[iRoute]||'':'';
    var rawDoc=iDoc>=0?String(r[iDoc]||'').trim():'';
    // v13.62 - parseLocalNum (vezi helpers.js): „1.250,5 g" devenea 1,25 g cu parserul vechi,
    // deci DDD/100 zile-pacient pleca la DSP de o mie de ori mai mic.
    var qty=parseLocalNum(rawQty);
    if(!(qty>0)){errors++;continue}
    var matchedSec=_dddMatchSection(rawSec);
    var matchedAtc=_dddMatchATC(rawAtc);
    var month=_dddParseMonth(rawMo);
    if(!matchedAtc){errors++;continue}
    if(!matchedSec&&rawSec)warnings++;
    _dddImportRows.push({
      rawSec:rawSec,section:matchedSec||'',month:month||new Date().getMonth()+1,
      atc:matchedAtc,atb_name:atbName(matchedAtc),qty:qty,
      // 1.0 G3-d: la fosfomicina / minociclina (clasa dupa cale) calea lipsa din fisier ramane goala (cale necunoscuta, in afara procentelor),
      // nu „IV” presupus; previzualizarea arata clasa „U”. Restul codurilor: „IV” implicit, ca pana acum.
      // 1.0 D1: la fel la codurile cu DDD pe cale (dddRoute): calea lipsa ramane goala (DDD necalculabil, spus), nu „IV” presupus
      route:rawRoute||(((_atbItem(matchedAtc)||{}).awRoute||(_atbItem(matchedAtc)||{}).dddRoute)?'':'IV'),mu:dddRowMu(rows[0],r,iQty,iUnit)&&atbUnit(matchedAtc)==='MU',doctor:rawDoc,secWarn:!matchedSec&&!!rawSec,moWarn:!month
    });
  }

  // Build preview table
  var mo=getMO();
  var h=(isEN?'<div class="cnsd-b600-m12_0_8-fs13">Import preview ('+_dddImportRows.length+' valid rows'+(errors>0?', '+errors+' skipped':'')+'):</div>':'<div class="cnsd-b600-m12_0_8-fs13">Preview import ('+_dddImportRows.length+' randuri valide'+(errors>0?', '+errors+' ignorate':'')+'):</div>');
  if(_dddImportRows.length===0){
    h+=(isEN?'<div class="ib wrn">No valid rows found. Check the column mapping.</div>':'<div class="ib wrn">Nu s-au gasit randuri valide. Verifica mapping-ul coloanelor.</div>');
  }else{
    h+=(isEN?'<div class="cnsd-xh300-overauto"><table class="dt cnsd-fs12"><thead><tr><th>Ward</th><th>Month</th><th>Antibiotic</th><th>ATC</th><th>Quantity (g)</th><th>AWaRe</th><th>Physician</th></tr></thead><tbody>':'<div class="cnsd-xh300-overauto"><table class="dt cnsd-fs12"><thead><tr><th>Sectie</th><th>Luna</th><th>Antibiotic</th><th>ATC</th><th>Cantitate (g)</th><th>AWaRe</th><th>Medic</th></tr></thead><tbody>');
    _dddImportRows.slice(0,50).forEach(function(row){
      var secDisplay=row.section?esc(rSec(row.section)):(row.rawSec?(isEN?'<span class="cnsd-calarm" title="Ward not found">'+ico('triangle-alert'):'<span class="cnsd-calarm" title="Sectia nu a fost gasita">'+ico('triangle-alert'))+esc(row.rawSec)+'</span>':'<em class="cnsd-ctxtL">—</em>');
      var aw=atbAWaRe(row.atc,undefined,row.route||'');   // 1.0 G3-d: dupa cale; U = cale necunoscuta
      h+='<tr><td>'+secDisplay+'</td><td>'+mo[(row.month||1)-1]+(row.moWarn?' '+ico('triangle-alert','solo'):'')+'</td>';
      h+='<td>'+esc(row.atb_name)+'</td><td class="cnsd-fs11-ctxtL">'+esc(row.atc)+'</td>';
      h+='<td class="cnsd-taright">'+fnd(row.qty,1)+(row.mu?' MU':'')+'</td>';   // 1.0 D3
      h+='<td>'+awareCell(aw,isEN)+'</td>';
      h+='<td class="cnsd-fs11">'+(row.doctor?esc(row.doctor):'<em class="cnsd-ctxtL">—</em>')+'</td></tr>';
    });
    if(_dddImportRows.length>50)h+=(isEN?'<tr><td colspan="7" class="cnsd-tacenter-ctxtL">... and '+(_dddImportRows.length-50)+' more rows</td></tr>':'<tr><td colspan="7" class="cnsd-tacenter-ctxtL">... si inca '+(_dddImportRows.length-50)+' randuri</td></tr>');
    h+='</tbody></table></div>';
  }
  document.getElementById('ddd-imp-preview').innerHTML=h;

  // Stats + unmatched sections dropdown
  var unmatched=_dddImportRows.filter(function(r){return!r.section});
  var statsDiv=document.getElementById('ddd-imp-stats');
  if(_dddImportRows.length>0){
    statsDiv.style.display='';
    var sh='';
    // 1.0 D1: randurile fara cale la substantele cu DDD pe cale — DDD-ul lor nu se calculeaza; spus inainte de import, cu substantele
    var _noRt=_dddImportRows.filter(function(r){var it=_atbItem(r.atc);return it&&it.dddRoute&&!(it.unit==='MU'&&!r.mu)&&!atbRouteKind(r.route)});   // 1.0 D3: colistina citita in grame o spune dddImportMuNote
    // 1.0 D3: colistina citita in grame (antetul nu spune MU): DDD-ul nu se calculeaza; spus inainte de import
    var _muG=_dddImportRows.filter(function(r){return atbUnit(r.atc)==='MU'&&!r.mu}).length;
    if(_muG)sh+='<div class="ib wrn cnsd-mb10"><span>'+esc(dddImportMuNote(_muG,isEN))+'</span></div>';
    if(_noRt.length)sh+='<div class="ib wrn cnsd-mb10"><span>'+esc(dddImportNoRouteNote(_noRt,isEN))+'</span></div>';
    // 1.0 D4: fisierul nu spune forma amfotericinei B: randurile ei intra fara forma (DDD necalculabil), spus inainte de import
    var _noF=_dddImportRows.filter(function(r){var it=_atbItem(r.atc);return it&&it.dddForm}).length;
    if(_noF)sh+='<div class="ib wrn cnsd-mb10"><span>'+esc(dddImportNoFormNote(_noF,isEN))+'</span></div>';
    if(unmatched.length>0){
      sh+='<div class="ib wrn cnsd-mb10"><span><strong>'+unmatched.length+(isEN?' rows without a matching ward.</strong> Select a default ward or correct the names in the file:<br>':' randuri fara sectie potrivita.</strong> Selecteaza o sectie implicita sau corecteaza numele in fisier:<br>')+
        (isEN?'<select id="ddd-imp-fallback-sec" class="cnsd-mt6-p4-fs12"><option value="">— Leave without ward —</option>':'<select id="ddd-imp-fallback-sec" class="cnsd-mt6-p4-fs12"><option value="">— Lasa fara sectie —</option>')+secOptsGrouped('')+'</select>'+
        (isEN?' <button class="btn bo bsm" onclick="_dddApplyFallbackSec()">Apply</button></span></div>':' <button class="btn bo bsm" onclick="_dddApplyFallbackSec()">Aplica</button></span></div>');
    }
    sh+='<div class="cnsd-dflex-g8-jcflexend">'+
      (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button>':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button>')+
      (isEN?'<button class="btn bp" onclick="dddDoImport()">&#10003; Import '+_dddImportRows.length+' records</button></div>':'<button class="btn bp" onclick="dddDoImport()">&#10003; Importa '+_dddImportRows.length+' inregistrari</button></div>');
    statsDiv.innerHTML=sh;
  }else{
    statsDiv.style.display='none';
  }
}

function _dddApplyFallbackSec(){
  var fb=document.getElementById('ddd-imp-fallback-sec')?.value||'';
  _dddImportRows.forEach(function(r){if(!r.section){r.section=fb;r.secWarn=!fb&&!!r.rawSec}});
  // Re-render preview
  var mo=getMO();
  var tbody=document.querySelector('#ddd-imp-preview tbody');
  if(tbody){
    var trs=tbody.querySelectorAll('tr');
    _dddImportRows.slice(0,50).forEach(function(row,i){
      if(trs[i]){
        var td=trs[i].querySelector('td');
        if(td)td.innerHTML=row.section?esc(rSec(row.section)):(row.rawSec?'<span class="cnsd-calarm">'+ico('triangle-alert')+esc(row.rawSec)+'</span>':'<em class="cnsd-ctxtL">—</em>');
      }
    });
  }
  showToast(CFG.lang==='en'?'Default ward applied to '+_dddImportRows.filter(function(r){return r.section===fb}).length+' rows':'Sectie implicita aplicata pentru '+_dddImportRows.filter(function(r){return r.section===fb}).length+' randuri');
}

async function dddDoImport(){
  if(_dddImportRows.length===0){alert(_M('Nu exista randuri de importat.'));return}
  var noSec=_dddImportRows.filter(function(r){return!r.section});
  if(noSec.length>0&&!confirm(_Mf('{n} randuri nu au sectie atribuita. Continui importul?',{n:noSec.length})))return;
  // v13.62 - avertisment la suprapunere. `pt` fara id creeaza mereu o inregistrare noua
  // (store autoIncrement), deci un al doilea import al aceluiasi fisier dubla tacit cantitatile
  // pe lunile respective — si odata cu ele DDD/100 zile-pacient din Raportul Anual, fara niciun
  // semn vizual. Nu stergem nimic automat, doar spunem exact ce exista deja.
  var luni={};_dddImportRows.forEach(function(r){if(r.month)luni[r.month]=true});
  var existente=(await ga('atb_consum')).filter(function(r){return r.year===A.year&&luni[r.month]});
  if(existente.length){
    var lstr=Object.keys(luni).map(Number).sort(function(a,b){return a-b}).map(function(m){return MO[m-1]||m}).join(', ');
    if(!confirm(_Mf('Exista deja {n} inregistrari de consum pe {y}, in lunile: {l}.',{n:existente.length,y:A.year,l:lstr})+'\n\n'+
      (CFG.lang==='en'?'The import ADDS them — it does not replace them. If you have already imported this file, the quantities will double.\n\n':'Importul le ADAUGA — nu le inlocuieste. Daca ai importat deja acest fisier, cantitatile se vor dubla.\n\n')+
      (CFG.lang==='en'?'Continue?':'Continui?')))return;
  }
  var ok=0;
  for(var i=0;i<_dddImportRows.length;i++){
    var r=_dddImportRows[i];
    // 1.0 D3: la colistina cantitatea intra in MU doar cand antetul coloanei de cantitate spune MU; altfel ramane in grame (DDD necalculabil, spus)
    var _rec={year:A.year,month:r.month,section:r.section,atc:r.atc,atb_name:r.atb_name,route:r.route,doctor:r.doctor||'',notes:'Import fisier'};
    if(atbUnit(r.atc)==='MU'&&r.mu)_rec.quantity_mu=r.qty;else _rec.quantity_g=r.qty;
    await pt('atb_consum',_rec);
    ok++;
  }
  logActivity(CFG.lang==='en'?'ATB consumption import: '+ok+' records from file':'Import consum ATB: '+ok+' inregistrari din fisier');
  closeM();render();
  showToast(CFG.lang==='en'?'Imported '+ok+' antibiotic consumption records':'Importate '+ok+' inregistrari consum antibiotice');
}

// 1.2 (comparatia cu CPIAAM 14.27, grupul 4) - randul de sub „% Access”: tinta si anul ei, scurt; textul intreg al referintei (bmRefText) in title.
// Neutru: fara prag si fara culoare (regula 1.0 G3-d b2), si text, nu pastila (cardul KPI din sistemul J).
function _accessTargetKs(isEN){
  var t=_accessTargetShort(isEN);if(!t)return '';
  return '<div class="ks" title="'+esc(bmRefText('atb','access_global',isEN,accessTargetWhat(isEN)))+'">'+t+'</div>';
}
// 1.2 (povestea pe pagini) - textul scurt al tintei, si pentru povestea paginii („tinta globala ≥ 70% pana in 2030”); '' fara valoare de referinta
function _accessTargetShort(isEN){
  var b=bmVal('atb','access_global');if(!b)return '';
  var v=(b.op?b.op+' ':'')+fnd(b.value,b.value%1?1:0)+'%';
  return isEN?'global target '+v+(b.year?' by '+b.year:''):'tinta globala '+v+(b.year?' pana in '+b.year:'');
}
// 1.2 (comparatia cu CPIAAM 14.27, grupul 4) - concluzia raportului Word, din cifre si fara praguri (G5-f a scos „Recomandari”, care veneau din praguri
// fara sursa): procentul Access si DDD/100 zile-pacient pe lunile anului pana la luna curenta (yearLastMonth), fata de ACEEASI perioada din anul
// trecut (regula 0.7), apoi primele trei substante Watch dupa DDD, cu partea lor din acelasi numitor. Intoarce frazele (text simplu); o cifra fara
// numitor nu apare. Aceeasi functie pentru orice cititor viitor.
async function consumConclusion(data,y,E){
  var lm=yearLastMonth(y),ms=[],out=[];for(var m=1;m<=lm;m++)ms.push(m);
  var C=_dddMonths(data,y,ms);if(!C.length)return [];   // fara consum in perioada: nicio fraza (nu „0,00 DDD”)
  // 1.2 (verificarea de ansamblu): aceleasi luni ca povestea paginii (dddPeriod / dddYoY / dddAccessYoY); numitorul procentelor spus intreg (awareInScope)
  var R=await dddPeriod(data,y,'',ms),Y=await dddYoY(data,y,'',R),X=dddAccessYoY(data,y,ms);
  var all=buildConsumMatrix(data.filter(function(r){return C.indexOf(+r.month)>=0}),y,null,null,null,R),cur=all.totals,perA=monthsYearLabel(C,y),perAP=monthsYearLabel(C,y-1);
  var den=E?'the DDDs of J01 and non-J01 AWaRe antibiotics':'DDD-urile antibioticelor J01 si AWaRe non-J01';
  if(cur.j01DDD>0)out.push((E?'Access was '+fnd(cur.pctAccess,1)+' % of '+den+' in '+perA:'Access a reprezentat '+fnd(cur.pctAccess,1)+' % din '+den+' in '+perA)+
    (X.same?(E?', compared with '+fnd(X.prev,1)+' % in '+perAP:', fata de '+fnd(X.prev,1)+' % in '+perAP):!X.months.length?(E?'; no consumption recorded for '+perAP:'; fara consum inregistrat in '+perAP):'')+'.'+
    (X.same||X.cur==null?'':' '+yoyPartNote(X.months,y,fnd(X.cur,1)+' %',fnd(X.prev,1)+' %',E)));
  if(cur.dddPer100!=null)out.push((E?'Consumption was '+fnd(cur.dddPer100,2)+' DDD/100 patient-days in '+monthsYearLabel(R.months,y):'Consumul a fost de '+fnd(cur.dddPer100,2)+' DDD/100 zile-pacient in '+monthsYearLabel(R.months,y))+
    (Y.same?(E?', compared with '+fnd(Y.prev,2)+' in '+monthsYearLabel(R.months,y-1):', fata de '+fnd(Y.prev,2)+' in '+monthsYearLabel(R.months,y-1)):'')+'.'+
    (Y.same||!Y.months.length?'':' '+yoyPartNote(Y.months,y,fnd(Y.cur,2),fnd(Y.prev,2),E))+(R.out.length?' '+dddOutsideNote(R,y,E):''));
  var w={};
  all.rows.forEach(function(r){if(r.aw!=='W'||!(r.totalDDD>0))return;var k=r.atc||r.name;if(!w[k])w[k]={atc:r.atc,name:r.name,ddd:0};w[k].ddd+=r.totalDDD});
  var top=Object.keys(w).map(function(k){return w[k]}).sort(function(a,b){return b.ddd-a.ddd}).slice(0,3);
  if(top.length&&cur.j01DDD>0)out.push((E?'Most used Watch antibiotics in '+perA+': ':'Cele mai folosite antibiotice Watch in '+perA+': ')+
    top.map(function(x){return (x.atc?atbLabel(x.atc):x.name)+' ('+fnd(x.ddd/cur.j01DDD*100,1)+' %)'}).join(', ')+(E?' of the same DDDs.':' din aceleasi DDD-uri.'));
  return out;
}
async function genConsumATBWord(aiText){
  const data=await ga('atb_consum');
  const y=A.year;
  const mx=buildConsumMatrix(data,y,null,null,null,await dddPeriod(data,y));   // 1.2: rata pe lunile cu consum si zile-pacient
  if(mx.rows.length===0){alert(_M('Nu exista date de consum antibiotice.'));return}
  const t=mx.totals;
  const E=CFG.lang==='en';
  const title=E?'ANTIBIOTIC CONSUMPTION REPORT':'RAPORT CONSUM ANTIBIOTICE';
  const subtitle=CFG.hospital_name+' — '+y;
  const children=[...wCover(title,subtitle,WC.navy),wH1(title),wSp(40)];

  // Summary info box
  children.push(wInfoBox(E?
    'Analysis of antibiotic consumption for '+y+' using WHO DDD/100 patient-days methodology and AWaRe classification.':
    'Analiza consumului de antibiotice pentru anul '+y+' utilizand metodologia OMS DDD/100 zile-pat si clasificarea AWaRe.',WC.bgBlue,WC.blue));
  children.push(wSp(60));

  // KPI summary table
  children.push(wH2(E?'Key Indicators':'Indicatori Cheie'));
  const kpiW=[4500,4526];
  const kpiRows=[
    wTblHead([E?'Indicator':'Indicator',E?'Value':'Valoare'],kpiW),
    wTblRow([E?'Total DDD/100 patient-days':'Total DDD/100 zile-pacient',_dddFmt(t.dddPer100,2)],kpiW,false),
    wTblRow(['% Access (AWaRe)',fnd(t.pctAccess,1)+'%'],kpiW,true),   // 1.0 G3-d (b2): fara „(tinta OMS atinsa / sub tinta OMS)” — 60 % fara document
    wTblRow(['% Watch (AWaRe)',fnd(t.pctWatch,1)+'%'],kpiW,false),
    wTblRow(['% Reserve (AWaRe)',fnd(t.pctReserve,1)+'%'],kpiW,true),
    wTblRow([E?'Total DDDs':'Total DDD-uri',fnd(t.totalDDD,1)],kpiW,false),
    wTblRow([E?'Substances used':'Substante utilizate',String(mx.rows.length)],kpiW,true),
    wTblRow([E?'Patient-days (denominator, from Hospital Statistics)':'Om-zile / zile-pacient (numitor, din Statistici Spital)',mx.bedDays>0?fn(Math.round(mx.bedDays)):'—'],kpiW,false)
  ];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},rows:kpiRows}));
  children.push(wSp(80));

  // 1.0 G3-d (b2): caseta „tinta OMS de >=60% … ATINSA / NU este atinsa” a iesit (60 % fara document); in locul ei, linia de referinta a tintei
  // globale ONU (70 %), fara prag si fara culoare
  if(t.j01DDD>0)children.push(...bmRefParas('atb','access_global',E,accessTargetWhat(E)));
  children.push(wSp(80));

  // v12.83: Grafice Chart.js embedded — AWaRe donut + top 10 DDD bar + benchmarks panel
  try{
    if(typeof wChartImage==='function'){
      var accessDdd=t.totalDDD*t.pctAccess/100;
      var watchDdd=t.totalDDD*t.pctWatch/100;
      var reserveDdd=t.totalDDD*t.pctReserve/100;
      var unclDdd=Math.max(0,t.totalDDD-accessDdd-watchDdd-reserveDdd);
      children.push(wH2(E?'AWaRe Distribution':'Distributie AWaRe'));
      var awareChart=await wChartImage('doughnut',{labels:['Access','Watch','Reserve',(E?'Unclassified':'Neclasificat')],
        datasets:[{data:[accessDdd,watchDdd,reserveDdd,unclDdd],backgroundColor:[pal('ok',true),pal('warn',true),pal('alarm',true),pal('nodata',true)]}]},
        {width:500,height:280,title:(E?'DDD Distribution — AWaRe (WHO)':'Distributie DDD pe clasele AWaRe (WHO)')});
      children.push(awareChart);
      // Top 10 bar orizontal
      if(mx.rows.length>0){
        var top10c=mx.rows.slice(0,10);
        var topChart=await wChartImage('bar',{labels:top10c.map(function(r){return(r.name||r.atc||'').substring(0,24)}),
          datasets:[{label:'DDD total',data:top10c.map(function(r){return Math.round(r.totalDDD*10)/10}),backgroundColor:top10c.map(function(r){return (r.aw==='A'||r.aw==='Access')?pal('ok',true):(r.aw==='W'||r.aw==='Watch')?pal('warn',true):(r.aw==='R'||r.aw==='Reserve')?pal('alarm',true):pal('nodata',true)})}]},
          {width:600,height:320,title:(E?'Top 10 antibiotics by DDD':'Top 10 antibiotice dupa DDD'),unit:'DDD',chartOptions:{indexAxis:'y',plugins:{legend:{display:false}}}});
        children.push(topChart);
      }
      // Benchmarks inline
      // 1.0 G0-e (A20): doar cu macar o valoare de referinta
      var _unkW=awareUnknownNote(t.unkRouteDDD,E,t.unkDoseByAtc,t.muLegacyN);if(_unkW)children.push(wP(_unkW,{size:18,italics:true}));   // 1.0 G3-d
      // 1.0 G3-d (b2): panoul „Benchmarks (WHO AWaRe targets)” avea un singur rand, „% Access” fata de 60 % cu Status; a iesit (tinta globala de 70 %
      // e doar rand de referinta, fara Status, mai sus)
    }
  }catch(e){console.warn('Grafice ATB esuate:',e)}
  children.push(wSp(80));

  // Top 10 table
  children.push(wH2(E?'Top 10 Antibiotics by DDD Consumption':'Top 10 Antibiotice dupa Consum DDD'));
  const top10=mx.rows.slice(0,10);
  const t10w=[600,2600,1200,800,1200,1200,1426];
  const t10rows=[wTblHead(['#',E?'Substance':'Substanta','ATC','AWaRe',E?'Quantity (g)':'Cantitate (g)','DDD','DDD/100'],t10w)];
  top10.forEach((r,i)=>{
    t10rows.push(wTblRow([String(i+1),r.name,r.atc,awareDocText(r.aw),fnd(r.totalG,1)+(r.unit==='MU'?' MU':''),_dddFmt(r.totalDDD,1),_dddFmt(r.dddPer100,2)],t10w,i%2===1));   // 1.0 D3: MU; DDD necalculabil „—”
  });
  children.push(new Table({width:{size:9026,type:WidthType.DXA},rows:t10rows}));
  if(top10.some(r=>r.aw==='U'))children.push(wP(awareDocKey(E),{size:18,italics:true}));   // 1.0 G3-d (F2)
  children.push(wSp(80));

  // Monthly evolution table
  children.push(wH2(E?'Monthly Evolution':'Evolutie Lunara'));
  const moNames=E?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'];
  const mow=[1500,...Array(12).fill(627)];
  const moHead=wTblHead([E?'Indicator':'Indicator',...moNames],mow);
  // Monthly DDD/100
  const monthlyDDD=[];const monthlyAccess=[];
  for(let m=1;m<=12;m++){
    const mdata=data.filter(r=>r.year===y&&r.month===m);
    const mmx=buildConsumMatrix(data,y,null,String(m),null,await _atbPatientDays(y,null,[m]));
    monthlyDDD.push(_dddFmt(mmx.totals.dddPer100,2));
    monthlyAccess.push(mmx.totals.j01DDD>0?fnd(mmx.totals.pctAccess,0)+'%':'—');   // 1.0 G0-e (A2): luna fara consum J01 = „—”, nu „0%” (ca randul DDD/100)
  }
  const moRows=[moHead,
    wTblRow(['DDD/100',...monthlyDDD],mow,false),
    wTblRow(['%Access',...monthlyAccess],mow,true)
  ];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},rows:moRows}));
  children.push(wSp(80));

  // ESAC-Net comparison
  children.push(wH2(E?'ESAC-Net Comparison (Indicative)':'Comparatie ESAC-Net (Orientativa)'));
  // 0.42 (E1, D4–D6) - nota spune ce compara fiecare coloana: AWaRe al tarii = sectorul spitalicesc; DDD = total (alta unitate); UE/SEE fara
  // medie pe sectorul spitalicesc, deci doar DDD si Access pe total. Sirul romanesc de pana la 0.41 („consumul comunitar”) iese, declarat.
  children.push(wP(E?'Note: the country AWaRe percentages are those of the hospital sector (the comparator for a hospital); DDD per 1000 inhabitants per day is total consumption (community + hospital), a different unit from DDD per 100 patient-days, so it is indicative only. There is no published EU/EEA mean for the hospital sector: the EU/EEA column gives DDD and the Access share for total care.':
    'Nota: procentele AWaRe ale tarii sunt cele ale sectorului spitalicesc (comparatorul unui spital); DDD la 1000 de locuitori pe zi e consumul total (comunitar + spital), alta unitate decat DDD la 100 de zile-pacient, deci doar orientativ. Pentru UE/SEE nu exista o medie publicata pe sectorul spitalicesc: coloana UE/SEE da DDD si procentul Access pe total.',{size:18,italic:true}));
  // 0.35 (A3) - coloana tarii doar cand exista media ei: editia RO (benchmarks.js) sau editia EU cu profilul tarii. Fara ea, doar UE/SEE.
  const _ec=_esacCountry();
  const _ecCol=function(cells,c){if(_ec)cells.splice(2,0,c);return cells};
  const _ecDdd=_ec&&_ec.ddd!=null?fnd(_ec.ddd,1)+_esacYr(_ec.dddYear):'—',_ecP=function(k){return _ec&&_ec.awr?fnd(_ec.awr[k],1)+'%'+_esacYr(_ec.awrYear):'—'};
  const _eu=_esacEu(),_euDdd=_eu.ddd!=null?fnd(_eu.ddd,1)+_esacYr(_eu.dddYear):'—',_euAcc=_eu.access!=null?fnd(_eu.access,1)+'%'+_esacYr(_eu.accessYear):'—';
  const ecW=_ec?[3000,2013,2013,2000]:[3000,3013,3013];
  const ecRows=[
    wTblHead(_ecCol([E?'Parameter':'Parametru',E?'Hospital':'Spital','EU/EEA'],(profileOverride('meta.countryName')||_esacCC())+(E?' avg':' media')),ecW),
    // v0.7 - referinta ESAC-Net in unitatea ei (DDD/1000 locuitori/zi), nu inmultita cu 0,4 / 0,35
    // 0.40 M7a (N4, din CPIAAM 14.4) - cate un rand pe unitate: spitalul pe DDD/100 zile-pacient, ESAC-Net pe DDD/1000 locuitori/zi (regula 0.22:
    // unitati diferite nu stau pe acelasi rand); cifrele cu separatoarele limbii (fnd), nu cu punctul din toFixed.
    wTblRow(_ecCol(['DDD/100 '+(!E?'zile-pacient (spital)':'patient-days (hospital)'),fnd(t.dddPer100,2),'—'],_ec?'—':null),ecW,false),
    wTblRow(_ecCol(['DDD/1000 '+(!E?'locuitori/zi (ESAC-Net, total)':'inhabitants/day (ESAC-Net, total care)'),'—',_euDdd],_ecDdd),ecW,true),
    wTblRow(_ecCol(['% Access',fnd(t.pctAccess,1)+'%',_euAcc],_ecP(0)),ecW,true),
    wTblRow(_ecCol(['% Watch',fnd(t.pctWatch,1)+'%','—'],_ecP(1)),ecW,false),
    wTblRow(_ecCol(['% Reserve',fnd(t.pctReserve,1)+'%','—'],_ecP(2)),ecW,true)
  ];
  children.push(new Table({width:{size:9026,type:WidthType.DXA},rows:ecRows}));
  // 0.42 (E1, D6) - tintele, scrise ca tinte si separat, nu ca „media UE/SEE”. 1.0 G3-d (b2): tinta globala ONU (BENCHMARKS atb.access_global, 70 %,
  // tot consumul uman) in locul „tintei OMS ≥ 60 %” (fara document); tinta UE (Consiliu, 2030) ramane
  var _glb=bmVal('atb','access_global');
  children.push(wP((E?'Targets for the Access share: ':'Tinte pentru procentul Access: ')+(_glb?(E?'global target ≥ ':'tinta globala ≥ ')+fnd(_glb.value,0)+(E?' % of all human antibiotic use (UN, 2024); ':' % din tot consumul uman de antibiotice (ONU, 2024); '):'')+
    (E?'EU target '+ESAC_EU_ACCESS_TARGET+' % (Council, 2030).':'tinta UE '+ESAC_EU_ACCESS_TARGET+' % (Consiliu, 2030).'),{size:18,italic:true}));
  children.push(wSp(80));

  // 1.2 (comparatia cu CPIAAM 14.27, grupul 4) - concluzia din cifre (consumConclusion), fara praguri si fara judecata
  var _concl=await consumConclusion(data,y,E);
  if(_concl.length){children.push(wH2(E?'Conclusion':'Concluzie'));_concl.forEach(function(x){children.push(wP(x))});children.push(wSp(80))}

  // 1.0 G5-f: sectiunea „Recomandari” a iesit. Toate cele trei recomandari automate veneau din praguri fara sursa — tinta OMS de 60 % Access
  // (G3-d b2), „Reserve > 10 %” si „> 80 DDD/100 zile-pacient” (regula userului: o tinta fara sursa iese) —, iar fara ele sectiunea scria
  // „Indicatorii … sunt in limite acceptabile”, o judecata fara temei (corectia b2). Analiza AI, daca e ceruta, ramane mai jos.

  if(aiText)children.push(...wAISection(aiText));
  children.push(...wSigBlock());
  const sfx=aiText?'_AI':'';
  const doc=makeDoc(children,title+(aiText?' + AI':''),(E?'Antibiotic Consumption':'Consum Antibiotice'));
  await saveDocx(doc,(E?'Antibiotic_Consumption_Report':'Raport_Consum_ATB')+sfx+'_'+y+'.docx');
  if(aiText)logActivity((E?'Generated Antibiotic Consumption Report AI ':'Generat Raport Consum ATB AI ')+y);
}

// ═══════════════════════════════════════════════════════════════
// v13.55 — DEFALCARE PE MEDIC CURANT / DURATA TERAPIEI / ANTIBIOTICE CU AVIZARE
// Cerinte ale noului OMS. Toate trei sunt panouri colapsabile sub tabelul principal —
// pagina isi pastreaza aspectul, iar cine nu foloseste campurile nu vede nimic in plus.
// ═══════════════════════════════════════════════════════════════

// Colapsare pe pattern-ul deja folosit in Configurare (.pn-collapsed + .pn-chev),
// ca sa nu introduc CSS nou. Starea traieste in sesiune, ca in config_page.js.
// 1.2 (pagini incarcate): panourile pliate (_dddSetupCollapse, _dddTogglePanel) au iesit; fiecare panou are fila lui (setDddTab).

// ── 1. Consum defalcat pe medic curant ─────────────────────────
function _dddDoctorHTML(data){
  var isEN=CFG.lang==='en';
  var by={};
  data.forEach(function(r){
    var d=(r.doctor||'').trim();
    var k=d||'__none__';
    if(!by[k])by[k]={name:d,n:0,g:0,ddd:0,a:0,w:0,rz:0};
    by[k].n++;if(atbUnit(r.atc,r.atb_name)!=='MU'||atbQtyLegacyMu(r))by[k].g+=(+r.quantity_g||0);   // 1.0 D3: grame doar din grame
    var dd=recDDD(r)||0;   // 1.0 G3-d (b1): fara cale cunoscuta (fosfomicina) 0; 1.0 D3
    by[k].ddd+=dd;
    if(awareInScope(atcRouteCanon(r.atc,r.atb_name,r.route))){   // 1.0 D6 (b)
      var aw=atbAWaRe(r.atc,r.atb_name,r.route==null?'':r.route);   // 1.0 G3-d
      if(aw==='A')by[k].a+=dd;else if(aw==='W')by[k].w+=dd;else if(aw==='R')by[k].rz+=dd;
    }
  });
  var rows=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return b.ddd-a.ddd});
  var named=rows.filter(function(r){return r.name});
  if(!named.length){
    return '<div class="ib inf">'+(isEN
      ?'No prescriber recorded yet. Fill in "Attending physician" when adding consumption, or map that column on file import.'
      :'Nu exista inca niciun medic curant inregistrat. Completeaza campul „Medic curant" cand adaugi consum, sau potriveste coloana respectiva la importul din fisier.')+'</div>';
  }
  var totalDDD=rows.reduce(function(s,r){return s+r.ddd},0);
  var h='<div class="ddd-scroll"><table class="dt"><thead><tr>'+
    '<th>'+(isEN?'Attending physician':'Medic curant')+'</th>'+
    '<th class="ddd-w80">'+(isEN?'Records':'Inregistrari')+'</th>'+
    '<th class="ddd-w100">'+(isEN?'Quantity (g)':'Cantitate (g)')+'</th>'+
    '<th class="ddd-w90">DDD</th><th class="ddd-w90">% '+(isEN?'of total':'din total')+'</th>'+
    '<th class="ddd-w150">AWaRe (A / W / R)</th></tr></thead><tbody>';
  rows.forEach(function(r){
    var j01=r.a+r.w+r.rz;
    var pa=j01>0?Math.round(r.a/j01*100):null;
    var pw=j01>0?Math.round(r.w/j01*100):null;
    var pr=j01>0?Math.round(r.rz/j01*100):null;
    var share=totalDDD>0?(r.ddd/totalDDD*100).toFixed(1):'—';
    var nm=r.name?esc(r.name):'<em class="ddd-mut">'+(isEN?'Not specified':'Nespecificat')+'</em>';
    h+='<tr><td>'+nm+'</td><td class="num">'+r.n+'</td>'+
      '<td class="num">'+fnd(r.g,1)+'</td>'+
      '<td class="num ddd-b">'+fnd(r.ddd,1)+'</td>'+
      '<td class="num">'+share+'%</td>'+
      '<td class="ddd-sm">'+(j01>0
        ?('<span class="ddd-aw-a">'+pa+'%</span> / <span class="ddd-aw-w">'+pw+'%</span> / <span class="ddd-aw-r">'+pr+'%</span>')
        :'<span class="ddd-mut">—</span>')+'</td></tr>';
  });
  h+='</tbody></table></div>';
  h+='<div class="ddd-sub ddd-mt8">'+(isEN
    ?'AWaRe percentages are computed on J01 antibacterials and the non-J01 AWaRe antimicrobials (ECDC definition), as in the main table.'
    :'Procentele AWaRe sunt calculate pe antibacterienele J01 si pe antimicrobienele AWaRe din afara J01 (definitia ECDC), la fel ca in tabelul principal.')+'</div>';
  return h;
}

// ── 2. Durata medie a terapiei ─────────────────────────────────
// Sursa: antibioticele din fisele IAAM (au date de start/stop). Sunt singurele prescrieri
// cu durata pe care CPIAAM le detine — datele din farmacie sunt cantitati lunare agregate,
// din ele NU se poate deduce durata. Etichetat explicit ca atare, ca sa nu fie citit ca
// durata medie pe tot spitalul.
async function _dddTherapyStats(year){
  var cases=(await ga('iaam')).filter(function(r){return r.year===year});
  var durations=[],bySub={},nCases=0;
  cases.forEach(function(c){
    var list=Array.isArray(c.antibiotics)?c.antibiotics:[];
    var used=false;
    list.forEach(function(a){
      var d=calcDays(a.date_start,a.date_stop);
      if(d===''||d===null||isNaN(+d))return;
      var days=+d+1;   // v13.97 - zile de terapie INCLUSIV ziua de start (conventia DOT): o cura de o zi nu mai e exclusa, iar media nu mai e cu o zi mai scurta
      if(days<=0)return;
      used=true;
      durations.push(days);
      var k=atcCanon(a.atc,a.name)||a.name||'?';   // 0.24: codul din lista si pentru o inregistrare nemigrata
      if(!bySub[k])bySub[k]={name:atbLabel(a.atc||'',a.name),atc:atcCanon(a.atc,a.name)||'',n:0,sum:0};
      bySub[k].n++;bySub[k].sum+=days;
    });
    if(used)nCases++;
  });
  durations.sort(function(a,b){return a-b});
  var mean=durations.length?durations.reduce(function(s,x){return s+x},0)/durations.length:null;
  var median=null;
  if(durations.length){
    var m=Math.floor(durations.length/2);
    median=(durations.length%2)?durations[m]:(durations[m-1]+durations[m])/2;
  }
  return {n:durations.length,nCases:nCases,mean:mean,median:median,
    min:durations.length?durations[0]:null,max:durations.length?durations[durations.length-1]:null,
    bySub:Object.keys(bySub).map(function(k){var s=bySub[k];s.avg=s.sum/s.n;return s}).sort(function(a,b){return b.n-a.n})};
}

function _dddTherapyHTML(st){
  var isEN=CFG.lang==='en';
  if(!st.n){
    return '<div class="ib inf">'+(isEN
      ?'No antibiotic with both start and stop dates found in this year’s HAI case forms. Duration is calculated from step 5 "Antibiotic treatment" of the case form.'
      :'Nicio prescriere cu data de start SI de stop in fisele IAAM din anul curent. Durata se calculeaza din pasul 5 „Tratament ATB" al fisei de caz.')+'</div>';
  }
  var h='<div class="kg ddd-mb12">'+
    '<div class="kc'+kcState('n')+'">'+kcIco('clock')+'<div class="kl">'+(isEN?'Mean duration':'Durata medie')+'</div><div class="kv">'+fnd(st.mean,1)+'</div><div class="ks">'+(isEN?'days':'zile')+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('clock')+'<div class="kl">'+(isEN?'Median':'Mediana')+'</div><div class="kv">'+fnd(st.median,1)+'</div><div class="ks">'+(isEN?'days':'zile')+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('hash')+'<div class="kl">'+(isEN?'Prescriptions':'Prescrieri')+'</div><div class="kv">'+st.n+'</div><div class="ks">'+st.nCases+' '+(isEN?'cases':'cazuri')+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('clock')+'<div class="kl">'+(isEN?'Range':'Interval')+'</div><div class="kv ddd-big">'+st.min+'–'+st.max+'</div><div class="ks">'+(isEN?'days':'zile')+'</div></div>'+
    '</div>';
  h+='<div class="ddd-scroll"><table class="dt"><thead><tr><th>'+(isEN?'Substance':'Substanta')+'</th><th class="ddd-w80">ATC</th>'+
    '<th class="ddd-w100">'+(isEN?'Prescriptions':'Prescrieri')+'</th><th class="ddd-w120">'+(isEN?'Mean days':'Durata medie (zile)')+'</th></tr></thead><tbody>';
  var _mxA=st.bySub.reduce(function(m,s){return Math.max(m,s.avg)},0);
  st.bySub.forEach(function(s){
    h+='<tr><td>'+esc(s.name)+'</td><td class="ddd-sub">'+esc(s.atc)+'</td>'+
      '<td class="num">'+s.n+'</td>'+barCell(s.avg,_mxA,fnd(s.avg,1))+'</tr>';
  });
  h+='</tbody></table></div>';
  h+='<div class="ddd-sub ddd-mt8">'+(isEN
    ?'Source: antibiotics recorded in HAI case forms (step 5) — the only prescriptions with start/stop dates held by the IPC team. NOT a hospital-wide average; pharmacy consumption is an aggregated monthly quantity, from which duration cannot be derived.'
    :'Sursa: antibioticele din fisele IAAM (pasul 5) — singurele prescrieri cu date de start/stop pe care le detine '+esc(_team('n'))+'. NU este media pe tot spitalul; consumul din farmacie e cantitate lunara agregata, din care durata nu se poate deduce.')+'</div>';
  return h;
}

// ── 3. Antibiotice cu regim restrictionat + evidenta avizarilor ─
// 0.24 - comparatia pe cod trece prin atcCanon pe ambele parti (lista din Configurare si inregistrarea), cu numele fiecareia.
function _atbIsRestricted(atc,nume){
  if(!atc||!Array.isArray(CFG.atb_restricted))return false;
  var c=atcCanon(atc,nume);
  return CFG.atb_restricted.some(function(x){return atcCanon(x.atc||'',x.name)===c});
}
function _atbRestrictedName(atc){
  var c=atcCanon(atc);
  var x=(CFG.atb_restricted||[]).find(function(y){return atcCanon(y.atc||'',y.name)===c});
  return atbLabel(atc,x?x.name:'');
}

function _dddApprovalsHTML(approvals,data){
  var isEN=CFG.lang==='en';
  var list=CFG.atb_restricted||[];
  var h='';
  if(!list.length){
    h+='<div class="ib wrn">'+(isEN
      ?'No restricted antibiotic list defined yet. Set it in Settings → Data entry → Restricted antibiotics.'
      :'Lista antibioticelor cu regim restrictionat nu e definita inca. Se configureaza in Configurare → Introducere date → Antibiotice cu avizare.')+
      ' <button class="btn bo bsm" onclick="nav(\'config\');setTimeout(function(){location.hash=\'#cfg-atb-restricted\'},300)">'+(isEN?'Go to Settings':'Mergi la Configurare')+'</button></div>';
  }else{
    // Consum din anul curent pe antibioticele restrictionate — cu cate avizari exista
    var byAtc={};
    data.forEach(function(r){
      if(!_atbIsRestricted(r.atc,r.atb_name))return;
      var k=atcCanon(r.atc,r.atb_name);   // 0.24: cheia = codul din lista
      if(!byAtc[k])byAtc[k]={atc:k,g:0,ddd:0};
      byAtc[k].g+=(r.quantity_g||0);
      byAtc[k].ddd+=recDDD(r)||0;   // 1.0 G3-d (b1); 1.0 D3
    });
    var nApr={};
    approvals.forEach(function(a){var k=atcCanon(a.atc,a.atb_name);nApr[k]=(nApr[k]||0)+1});
    h+='<div class="ddd-scroll"><table class="dt ddd-mb14"><thead><tr>'+
      '<th>'+(isEN?'Restricted antibiotic':'Antibiotic cu avizare')+'</th><th class="ddd-w80">ATC</th>'+
      '<th class="ddd-w110">'+(isEN?'Approver':'Avizeaza')+'</th>'+
      '<th class="ddd-w100">'+(isEN?'Consumption (DDD)':'Consum (DDD)')+'</th>'+
      '<th class="ddd-w100">'+(isEN?'Approvals':'Avizari')+'</th></tr></thead><tbody>';
    list.forEach(function(x){
      var xk=atcCanon(x.atc||'',x.name);
      var c=byAtc[xk];
      var na=nApr[xk]||0;
      var warn=(c&&c.ddd>0&&na===0);
      h+='<tr><td>'+esc(atbLabel(x.atc,x.name))+'</td><td class="ddd-sub">'+esc(x.atc||'')+'</td>'+
        '<td class="ddd-sm">'+(x.approver?esc(x.approver):'<span class="ddd-mut">—</span>')+'</td>'+
        '<td class="num">'+(c?c.ddd.toFixed(1):'<span class="ddd-mut">—</span>')+'</td>'+
        '<td class="num'+(warn?' ddd-warn':'')+'">'+na+(warn?' '+ico('triangle-alert','solo'):'')+'</td></tr>';
    });
    h+='</tbody></table></div>';
    // Semnal invers: se consuma antibiotice WHO Reserve care NU sunt in lista cu avizare.
    // Inseamna ca lista din Configurare a ramas in urma fata de practica reala.
    var resNoAviz={};
    data.forEach(function(r){
      if(_atbIsRestricted(r.atc,r.atb_name))return;
      if(atbAWaRe(r.atc,r.atb_name,r.route==null?'':r.route)!=='R')return;   // 1.0 G3-d
      resNoAviz[atcCanon(r.atc,r.atb_name)]=true;
    });
    var names=Object.keys(resNoAviz).map(function(a){return atbLabel(a)});
    if(names.length){
      h+='<div class="ib wrn ddd-mb12">'+(isEN
        ?'Reserve-group antibiotics consumed without being on the restricted list: '
        :'Se consuma antibiotice din grupa Reserve care nu sunt in lista cu avizare: ')+
        esc(names.join(', '))+'.</div>';
    }
  }
  // Registrul avizarilor
  h+='<div class="ddd-hbar">'+
    '<div class="ddd-h">'+(isEN?'Approval register':'Registrul avizarilor')+' ('+approvals.length+')</div>'+
    '<button class="btn bo bsm" onclick="editAtbApproval()">+ '+(isEN?'Add approval':'Adauga avizare')+'</button></div>';
  if(!approvals.length){
    h+='<div class="es"><p>'+(isEN?'No approvals recorded for this year.':'Nicio avizare inregistrata in anul curent.')+'</p></div>';
  }else{
    h+='<div class="ddd-scroll"><table class="dt"><thead><tr><th class="ddd-w95">'+(isEN?'Date':'Data')+'</th>'+
      (dpUseFo()?'<th class="ddd-w80">'+(isEN?'Record no.':'Nr. FO')+'</th>':'')+'<th>'+(isEN?'Antibiotic':'Antibiotic')+'</th><th>'+(isEN?'Section':'Sectia')+'</th>'+
      '<th>'+(isEN?'Requested by':'Solicitat de')+'</th><th>'+(isEN?'Approved by':'Avizat de')+'</th>'+
      '<th class="ddd-w80">'+(isEN?'Decision':'Decizie')+'</th><th class="ddd-w60"></th></tr></thead><tbody>';
    // 1.2 (pagini incarcate) - registrul paginat ca listele Autocontrolului (162 de avizari in demo = 12 ecrane), sus si jos
    var _apAll=approvals.slice().sort(function(a,b){return (b.date||'').localeCompare(a.date||'')});
    var _apPages=Math.max(1,Math.ceil(_apAll.length/AC_PAGE_SIZE));if(_dddAvzPage>_apPages-1)_dddAvzPage=_apPages-1;
    var _apPag=_acPagHTML(_apAll.length,_apPages,isEN,_dddAvzPage,'setDddAvzPage','avizari','approvals');
    h=h.replace('<div class="ddd-scroll"><table class="dt"><thead><tr><th class="ddd-w95">',_apPag+'<div class="ddd-scroll"><table class="dt"><thead><tr><th class="ddd-w95">');
    _apAll.slice(_dddAvzPage*AC_PAGE_SIZE,(_dddAvzPage+1)*AC_PAGE_SIZE).forEach(function(a){
      var dec=a.decision==='respins'
        ?'<span class="bdg bdg-r">'+(isEN?'Rejected':'Respins')+'</span>'
        :'<span class="bdg bdg-g">'+(isEN?'Approved':'Avizat')+'</span>';
      h+='<tr><td>'+esc(fmtDate(a.date))+'</td>'+(dpUseFo()?'<td>'+esc(a.fo||'')+'</td>':'')+
        '<td>'+esc(atbLabel(a.atc||'',a.atb_name))+'</td><td>'+(a.section?esc(rSec(a.section)):'—')+'</td>'+
        '<td>'+esc(a.requested_by||'')+'</td><td>'+esc(a.approved_by||'')+'</td><td>'+dec+'</td>'+
        '<td class="act"><button onclick="editAtbApproval('+_jsArg(a.id)+(isEN?')" title="Edit">&#9998;</button>':')" title="Editeaza">&#9998;</button>')+
        '<button onclick="delAtbApproval('+_jsArg(a.id)+(isEN?')" title="Delete">'+ico('trash-2','solo')+'</button></td></tr>':')" title="Sterge">'+ico('trash-2','solo')+'</button></td></tr>');
    });
    h+='</tbody></table></div>'+_apPag;
  }
  return h;
}

async function editAtbApproval(id){
  var isEN=CFG.lang==='en';
  var all=await ga('atb_approvals');
  var r=id?all.find(function(x){return x.id===id}):null;if(r)_editRemember('atb_approvals',r);   // v13.98
  if(!r)r={date:todayISO(),fo:'',atc:'',section:'',requested_by:'',approved_by:'',decision:'avizat',indication:'',duration_days:'',notes:''};
  // In lista intra antibioticele marcate cu avizare; daca lista e goala, oferim toate.
  var restricted=CFG.atb_restricted||[];
  var opts='<option value="">—</option>';
  if(restricted.length){
    restricted.forEach(function(x){opts+='<option value="'+esc(x.atc||'')+'"'+(atcCanon(x.atc||'',x.name)===atcCanon(r.atc,r.atb_name)?' selected':'')+'>'+esc(atbLabel(x.atc||'',x.name))+'</option>'});
  }else{
    (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(function(g){
      opts+='<optgroup label="'+esc(g.g)+'">';
      g.items.forEach(function(it){opts+='<option value="'+esc(it.a)+'"'+(it.a===atcCanon(r.atc,r.atb_name)?' selected':'')+'>'+esc(atbLabel(it.a,it.n))+'</option>'});
      opts+='</optgroup>';
    });
  }
  openM(id?(isEN?'Edit approval':'Editare avizare'):(isEN?'New approval':'Avizare antibiotic'),
    '<div class="fr"><div class="fg"><label>'+(isEN?'Date':'Data')+'</label><input type="date" id="f-av-date" value="'+esc(r.date||'')+'"></div>'+
    // 0.26 (3) - fara FO campul lipseste, iar la salvare ramane valoarea veche
    (dpUseFo()?(isEN?'<div class="fg"><label>Record no.</label><input id="f-av-fo" value="':'<div class="fg"><label>Nr. FO</label><input id="f-av-fo" value="')+esc(r.fo||'')+(isEN?'" placeholder="e.g. 12345"></div>':'" placeholder="ex: 12345"></div>'):'')+
    '<div class="fg"><label>'+(isEN?'Section':'Sectia')+'</label><select id="f-av-sec"><option value="">—</option>'+secOptsGrouped(r.section)+'</select></div></div>'+
    '<div class="fg"><label>'+(isEN?'Antibiotic':'Antibiotic')+'</label><select id="f-av-atc">'+opts+'</select></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Requested by':'Solicitat de (medic curant)')+'</label><input id="f-av-req" value="'+esc(r.requested_by||'')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Approved by':'Avizat de')+'</label><input id="f-av-apr" value="'+esc(r.approved_by||'')+'"></div></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Decision':'Decizie')+'</label><select id="f-av-dec">'+
      '<option value="avizat"'+(r.decision!=='respins'?' selected':'')+'>'+(isEN?'Approved':'Avizat')+'</option>'+
      '<option value="respins"'+(r.decision==='respins'?' selected':'')+'>'+(isEN?'Rejected':'Respins')+'</option></select></div>'+
    '<div class="fg"><label>'+(isEN?'Approved duration (days)':'Durata avizata (zile)')+'</label><input type="number" id="f-av-dur" min="0" value="'+esc(r.duration_days||'')+'"></div></div>'+
    '<div class="fg"><label>'+(isEN?'Indication':'Indicatia')+'</label><input id="f-av-ind" value="'+esc(r.indication||'')+'" placeholder="'+(isEN?'e.g. sepsis with MDR Klebsiella':'ex: sepsis cu Klebsiella MDR')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Notes':'Observatii')+'</label><textarea id="f-av-n" rows="2">'+esc(r.notes||'')+'</textarea></div>',
    '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'+
    '<button class="btn bp" onclick="saveAtbApproval('+_jsArg(id||null)+')">'+T('btn_save')+'</button>');
  setTimeout(function(){if(typeof attachDirtyTracking==='function')attachDirtyTracking()},50);
}

async function saveAtbApproval(id){
  var mc=document.getElementById('mdc');
  var v=function(s){var el=(mc?mc.querySelector('#'+s):null)||document.getElementById(s);return el?el.value:''};
  var date=v('f-av-date');if(!date){alert(_M('Selectati data.'));return}
  var atc=v('f-av-atc');if(!atc){alert(_M('Selectati antibioticul.'));return}
  var rec={year:yearOfDate(date),date:date,fo:v('f-av-fo').trim(),atc:atc,atb_name:atbName(atc),
    section:v('f-av-sec'),requested_by:v('f-av-req').trim(),approved_by:v('f-av-apr').trim(),
    decision:v('f-av-dec')||'avizat',duration_days:(v('f-av-dur')===''?null:+v('f-av-dur')),
    indication:v('f-av-ind').trim(),notes:v('f-av-n').trim()};
  var foEl=(mc?mc.querySelector('#f-av-fo'):null)||document.getElementById('f-av-fo');
  if(id)rec.id=id;
  if(id&&!(await _editCheckConflict('atb_approvals',id)))return;   // v13.98
  if(!foEl&&id){var old=(await ga('atb_approvals')).find(function(x){return x.id===id});rec.fo=old&&old.fo||''}   // 0.26 (3)
  await pt('atb_approvals',rec);
  logActivity((CFG.lang==='en'?(id?'Edited':'Added')+' antibiotic approval — ':(id?'Editata':'Adaugata')+' avizare antibiotic — ')+(CFG.lang==='en'?atbLabel(atc):atbName(atc)));toastSaved();
  closeM();render();
}

async function delAtbApproval(id){
  if(!confirm(CFG.lang==='en'?'Delete this approval?':'Stergi aceasta avizare?'))return;
  const u=[];await dl('atb_approvals',id,u);
  logActivity(CFG.lang==='en'?'Deleted antibiotic approval':'Stearsa avizare antibiotic');
  await delDone(u);
}
