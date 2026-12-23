// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — IAAM — Infectii Asociate Asistentei Medicale
// ═════════════════════════════════════════════════════════════


// ═══ DEDUCEREA MDR DIN ANTIBIOGRAMA (v13.76) ═══
// Problema reala semnalata de user: in fisa de ancheta aparea „nu e MDR" pentru o Klebsiella
// rezistenta la cefalosporine de generatia III — pentru ca dropdown-ul ramasese pe „Nu", valoarea
// implicita. Antibiograma spunea altceva, dar nimeni nu compara cele doua.
//
// Categoriile antimicrobiene, dupa Magiorakos et al. (ECDC/CDC, 2012) — definitia standard:
//   MDR = nesensibil la cel putin un agent din 3 sau mai multe categorii
//   XDR = sensibil DOAR in cel mult 2 categorii
//   PDR = nesensibil la tot ce s-a testat
// „Nesensibil" include SI intermediar (I), nu doar rezistent (R) — asa e definitia.
const MDR_CATEGORII=[
  {k:'tetracicline',      pre:['J01AA']},
  {k:'amfenicoli',        pre:['J01BA']},
  {k:'peniciline',        pre:['J01CA','J01CE','J01CF']},
  {k:'peniciline+inhib',  pre:['J01CR']},
  {k:'cefalosporine I-II',pre:['J01DB','J01DC']},
  {k:'cefalosporine III-IV',pre:['J01DD','J01DE']},
  {k:'monobactame',       pre:['J01DF']},
  {k:'carbapeneme',       pre:['J01DH']},
  {k:'sulfonamide/trimetoprim',pre:['J01EA','J01EE']},
  {k:'macrolide',         pre:['J01FA']},
  {k:'lincosamide',       pre:['J01FF']},
  {k:'aminoglicozide',    pre:['J01GA','J01GB']},
  {k:'fluorochinolone',   pre:['J01MA','J01MB']},
  {k:'glicopeptide',      pre:['J01XA']},
  {k:'polimixine',        pre:['J01XB']},
  {k:'nitrofurani',       pre:['J01XE']},
  {k:'oxazolidinone/altele',pre:['J01XX','J01XC','J01XD']}
];
function _mdrCat(atc){
  if(!atc)return null;
  for(var i=0;i<MDR_CATEGORII.length;i++){
    var c=MDR_CATEGORII[i];
    for(var j=0;j<c.pre.length;j++)if(atc.indexOf(c.pre[j])===0)return c.k;
  }
  return null;
}
// Familii de germeni pentru fenotipurile specifice. Prefixele urmeaza codurile ECDC din data_germeni.
function _mdrFamilie(code){
  code=String(code||'').toUpperCase();
  if(/^(KLE|ESC|ENB|PRT|SER|CIT|MOG|PRV|HAF|ETB|SAL|SHI|YER)/.test(code))return 'enterobacterale';
  if(code==='STAAUR')return 'saureus';
  if(/^STA/.test(code))return 'stafilococ_cns';
  if(/^ENC/.test(code))return 'enterococ';
  if(/^(PSE|ACI|STEMAL|BURCEP)/.test(code))return 'nefermentativ';
  return 'altul';
}
// v0.15 - rezistentele naturale nu se numara nici in sugestia din fisa (aceeasi regula ca motorul XDR, decizia userului
// din 01.10.2026). Randurile speciilor sunt cele din XDR_INTRINSIC (xdr.js) — un singur tabel, verificat o singura data;
// fisa tine antibiograma pe coduri ATC, deci codurile de agent de acolo se traduc aici in coduri ATC.
// v0.16 - dupa tabelul verificat pe EUCAST v1.2: tetraciclinele fara tigeciclina (J01AA12), plus FOS/CTX/TMP/TETD/MAC.
const MDR_INTRINSIC_ATC={AMP:['J01CA01','J01CA04'],AMC:['J01CR02'],SAM:['J01CR01'],CZO:['J01DB'],CXM:['J01DC02'],
  FOX:['J01DC01','J01DC05'],TET:['J01AA02','J01AA07','J01AA08'],COL:['J01XB'],FOS:['J01XX01'],CTX:['J01DD01','J01DD04'],
  TMP:['J01EA01'],TETD:['J01AA02','J01AA07'],MAC:['J01FA'],QD:['J01FG02'],VAN:['J01XA01']};
// {specie, pre:[prefixe ATC]} pentru germenul din fisa, sau null. Potrivire pe denumire, ca in xdr.js.
function _mdrIntrinsic(g){
  if(typeof XDR_INTRINSIC==='undefined'||typeof _xdrNorm!=='function')return null;
  var o=_xdrNorm(g.name_custom||g.name||'');
  if(!o)return null;
  for(var k=0;k<XDR_INTRINSIC.length;k++){
    var rd=XDR_INTRINSIC[k];
    if(!rd[1].test(o))continue;
    var pre=[];rd[3].forEach(function(cod){pre=pre.concat(MDR_INTRINSIC_ATC[cod]||[])});
    return {specie:rd[2],pre:pre};
  }
  return null;
}
// Intoarce {label, motiv, categoriiR, total} sau null cand nu se poate deduce nimic.
// NULL cand nu exista antibiograma — regula aplicatiei: fara date nu se ghiceste.
function mdrSuggest(g){
  if(!g)return null;
  var isEN=CFG.lang==='en';
  var sus=(g.susceptibility||[]).filter(function(x){return x&&x.atb_code&&x.result});
  // 0.24: categoriile se aleg dupa prefixul codului, deci codul trece prin atcCanon (nitrofurantoina nemigrata, J01XX05, ar cadea
  // la „oxazolidinone/altele” in loc de „nitrofurani”, ca una migrata)
  sus=sus.map(function(x){var c=atcCanon(x.atb_code,x.atb_name);return c===x.atb_code?x:Object.assign({},x,{atb_code:c})});
  if(!sus.length)return null;
  var _intr=_mdrIntrinsic(g),_nIntr=0;
  if(_intr){
    var _rest=sus.filter(function(x){return !_intr.pre.some(function(p){return x.atb_code.indexOf(p)===0})});
    _nIntr=sus.length-_rest.length;sus=_rest;
    if(!sus.length)return null;
  }
  var optiuni=getMdrOptions(g.code)||[];
  var fam=_mdrFamilie(g.code);
  // 1.0 G3-c - sugestia MDR urmeaza clasificarea (xdrNesensibil, xdr.js): EUCAST doar R, CLSI / profilul 'nonsusceptible' R sau I
  var _iNS=(typeof amrICounts==='function')?amrICounts():true;
  var nesens=function(x){return x.result==='R'||(x.result==='I'&&_iNS)};
  var areR=function(pre){return sus.some(function(x){return nesens(x)&&pre.some(function(p){return x.atb_code.indexOf(p)===0})})};
  var areS=function(pre){return sus.some(function(x){return x.result==='S'&&pre.some(function(p){return x.atb_code.indexOf(p)===0})})};

  // categorii cu cel putin un agent nesensibil / cu cel putin un agent testat
  var catR={},catT={};
  sus.forEach(function(x){var c=_mdrCat(x.atb_code);if(!c)return;catT[c]=true;if(nesens(x))catR[c]=true});
  var nR=Object.keys(catR).length, nT=Object.keys(catT).length;
  var catSensibile=Object.keys(catT).filter(function(c){return !catR[c]});

  var propune=function(l){return optiuni.indexOf(l)>=0?l:null};
  // nota despre agentii scosi, lipita la motiv: cine vede „nesensibil in 3 categorii” trebuie sa stie ca ampicilina nu e una
  var _nota=_nIntr?(isEN?' (natural resistance of '+_intr.specie+' not counted)':' (fara rezistentele naturale ale speciei '+_intr.specie+')'):'';
  var rez=function(label,motiv){return label?{label:label,motiv:motiv+_nota,categoriiR:nR,categoriiTestate:nT}:null};

  // 1. PDR — nesensibil la tot ce s-a testat (minim 3 categorii, altfel nu e concludent)
  if(nT>=3&&nR===nT){
    var p=propune('PDR');
    if(p)return rez(p,isEN?'non-susceptible to all '+nT+' categories tested':'nesensibil la toate cele '+nT+' categorii testate');
  }
  // 2. Fenotipuri specifice — mai informative decat eticheta generica
  if(fam==='enterobacterale'){
    // v0.12 - CPE / KPC (carbapenemaza confirmata de laborator) sunt incadrari mai precise decat CRE, pe care
    // antibiograma singura nu le poate stabili: cand sunt deja alese, sugestia nu le mai inlocuieste cu CRE.
    if(areR(['J01DH'])&&(g.mdr==='CPE'||g.mdr==='KPC'))return null;
    if(areR(['J01DH'])){
      var c=propune('CRE');
      if(c)return rez(c,isEN?'resistant to carbapenems':'rezistent la carbapeneme');
    }
    if(areR(['J01DD','J01DE'])&&!areR(['J01DH'])){
      var e=propune('ESBL');
      if(e)return rez(e,isEN?'resistant to 3rd/4th-generation cephalosporins, susceptible to carbapenems':'rezistent la cefalosporine de generatia III/IV, sensibil la carbapeneme');
    }
  }
  if(fam==='saureus'){
    if(areR(['J01XA01'])){var v=propune('VRSA');if(v)return rez(v,isEN?'resistant to vancomycin':'rezistent la vancomicina')}
    if(areR(['J01CF04','J01CF05','J01DC01'])){var m=propune('MRSA');if(m)return rez(m,isEN?'resistant to oxacillin / cefoxitin':'rezistent la oxacilina / cefoxitina')}
  }
  if(fam==='stafilococ_cns'&&areR(['J01CF04','J01CF05','J01DC01'])){
    var ms=propune('MRS');if(ms)return rez(ms,isEN?'resistant to oxacillin / cefoxitin':'rezistent la oxacilina / cefoxitina');
  }
  if(fam==='enterococ'&&areR(['J01XA01'])){
    var vr=propune('VRE');if(vr)return rez(vr,isEN?'resistant to vancomycin':'rezistent la vancomicina');
  }
  // 3. XDR — sensibil doar in cel mult 2 categorii (si s-au testat destule ca sa fie concludent)
  if(nT>=5&&catSensibile.length<=2&&nR>=3){
    var x=propune('XDR');
    if(x)return rez(x,isEN?'susceptible in only '+catSensibile.length+' of '+nT+' categories tested':'sensibil doar in '+catSensibile.length+' din '+nT+' categorii testate');
  }
  // 4. MDR generic — nesensibil in cel putin 3 categorii
  if(nR>=3){
    var md=propune('MDR');
    if(md)return rez(md,isEN?'non-susceptible in '+nR+' antimicrobial categories':'nesensibil in '+nR+' categorii antimicrobiene');
    // Pentru germenii care nu au eticheta generica „MDR" in lista (ex. enterobacterale, unde
    // se cere mecanismul), nu inventam una — dar semnalam ca antibiograma indica multirezistenta.
    return {label:null,motiv:(isEN?'non-susceptible in '+nR+' antimicrobial categories (multidrug-resistant)':'nesensibil in '+nR+' categorii antimicrobiene (multirezistent)')+_nota,categoriiR:nR,categoriiTestate:nT,doarAvertisment:true};
  }
  return null;
}
// Aplica sugestia pe germenul din formular. Redeseneaza DOAR cardurile, nu tot pasul —
// altfel s-ar pierde ce a tastat userul in alte campuri (regula A1-25).
function mdrAplicaSugestia(i){
  var g=_iaamGermeni[i];if(!g)return;
  var s=mdrSuggest(g);
  if(!s||!s.label)return;
  g.mdr=s.label;markFormDirty();
  var box=document.getElementById('f-germeni-cards');
  if(box)box.innerHTML=renderGermeniCards();
  showToast(_Mf('Incadrare aplicata: {x}',{x:s.label}));
}


// ═══ SCHITA DE CONCLUZII (v13.77) ═══
// Cerinta userului, dupa o observatie corecta: capitolele structurate ale anchetei raspund la
// „CE" (ce masuri, ce sursa, ce antibiotic), deci concluziile nu au voie sa le repete. Ele
// raspund la „ce rezulta din asta": rationamentul incadrarii, efectul masurilor, recomandarile.
// Schita compune DOAR rationamentul, din date deja introduse. Ce aplicatia nu are de unde sa stie
// — efectul masurilor si recomandarile — ramane marcat explicit, ca sa se vada ca e de completat.
// NU inventeaza fapte si NU enumera bifele din pasul 9.
function _zileDeLaInternare(d){
  var adm=parseDate(d.date_admission);
  var deb=parseDate(d.date_confirmed||d.date_symptom_onset||d.date_reported);
  if(!adm||!deb)return null;
  var z=Math.round((deb-adm)/864e5);
  return z>=0?z:null;
}
// ═══ ZIUA DEBUTULUI (v0.14) ═══
// Reg. (UE) 2026/2097, anexa II, 4.2, verbatim:
//   „O infecție asociată asistenței medicale care este asociată spitalizării actuale este definită ca o infecție care
//    corespunde uneia dintre definițiile de caz ȘI
//    — debutul simptomelor a fost în ziua 3 a spitalizării actuale (data internării = ziua 1) sau ulterior SAU
//    — pacientul a fost supus unei intervenții chirurgicale în ziua 1 sau ziua 2 și prezintă simptome de infecție la locul
//      intervenției chirurgicale înainte de ziua 3 SAU
//    — un dispozitiv invaziv a fost plasat în ziua 1 sau ziua 2 determinând o HAI înainte de ziua 3 SAU
//    — debutul simptomelor a fost în ziua 1 sau ziua 2 la un nou-născut SAU
//    — pacientul a fost diagnosticat cu COVID-19, iar debutul simptomelor (sau primul test pozitiv dacă este asimptomatic)
//      a fost în ziua 3 a internării actuale (ziua internării = ziua 1) sau ulterior.”
//   Asociata unei spitalizari anterioare: reinternare la < 48 h; ILIC in 30 de zile (90 cu implant, profunda sau de
//   organ/spatiu); ICD internata (sau cu simptome in primele 2 zile) la < 28 de zile de la o externare; COVID-19 la
//   internare (sau inainte de ziua 3) cu (re)internare la < 48 h dupa o spitalizare de peste sapte zile.
// Decizia userului (01.10.2026): AVERTISMENT, nu blocare. Formularul nu are data interventiei, a dispozitivului si nici
// varsta in zile, deci exceptiile nu se pot verifica; cine completeaza le stie. Ziua se numara cu internarea = ziua 1.
// Debutul = data debutului simptomatologiei; fara ea, data confirmarii (care nu poate fi inaintea debutului, deci o zi
// 1-2 la confirmare inseamna sigur debut in ziua 1-2). La COV-ASY, primul test pozitiv = data confirmarii.
function _iaamOnsetHTML(adm,simpt,conf,cat){
  var isEN=CFG.lang==='en';
  var a=parseDate(adm);if(!a)return '';
  var cov=/^COV-/.test(cat||''),dinConf=(cat==='COV-ASY'&&conf)||!simpt;
  var o=parseDate(dinConf?conf:simpt);if(!o)return '';
  var zi=Math.round((o-a)/864e5)+1;
  if(zi>=3)return '';
  var cap=(dinConf?(isEN?'Confirmation':'Confirmare'):(isEN?'Onset':'Debut'))+
    (zi<1?(isEN?' before admission':' inainte de internare'):(isEN?' on day '+zi+' of the stay (admission = day 1)':' in ziua '+zi+' a internarii (ziua internarii = ziua 1)'));
  var txt=cov
    ?(isEN?'. Under Regulation (EU) 2026/2097, COVID-19 is associated with the current stay only with onset (or first positive test) on day 3 or later; earlier, it is associated with a previous stay only after a (re)admission within 48 hours of a stay of more than seven days.'
          :'. Dupa Regulamentul (UE) 2026/2097, COVID-19 e asociat spitalizarii actuale doar cu debut (sau primul test pozitiv) in ziua 3 sau mai tarziu; mai devreme, e asociat unei spitalizari anterioare doar la (re)internare sub 48 de ore dupa o spitalizare de peste sapte zile.')
    :(isEN?'. Under Regulation (EU) 2026/2097, an infection starting before day 3 is associated with the current stay only after surgery on day 1-2 (surgical site infection), an invasive device placed on day 1-2, or in a newborn. Otherwise it is associated with a previous stay (readmission within 48 hours; SSI within 30 days, 90 with an implant; CDI within 28 days of a discharge) or it is not healthcare-associated.'
          :'. Dupa Regulamentul (UE) 2026/2097, o infectie cu debut inainte de ziua 3 e asociata spitalizarii actuale doar dupa o interventie chirurgicala in ziua 1-2 (infectie de situs chirurgical), un dispozitiv invaziv plasat in ziua 1-2 sau la un nou-nascut. Altfel e asociata unei spitalizari anterioare (reinternare sub 48 de ore; ILIC in 30 de zile, 90 cu implant; ICD in 28 de zile de la o externare) sau nu e IAAM.');
  return '<div class="ib wrn iaamd-fs12"><span>'+esc(cap+txt)+'</span></div>';
}
// Redeseneaza doar caseta, din campurile pasului 2 (fara render(): formularul e deschis)
function _iaamOnsetRefresh(){
  var box=document.getElementById('f-onset-warn');if(!box)return;
  var g=function(id){var e=document.getElementById(id);return e?e.value:''};
  box.innerHTML=_iaamOnsetHTML((_iaamDraft||{}).date_admission,g('f-dsimpt'),g('f-dconf'),g('f-iaam-cat'));
}
function schitaConcluzii(){
  var d=_iaamDraft||{};
  var isEN=CFG.lang==='en';
  var p=[];

  // 1. Rationamentul incadrarii — de ce e (sau nu e) IAAM
  var zile=_zileDeLaInternare(d);
  var cls=d.classification||'';
  if(cls==='infirmat'){
    p.push(isEN?'The investigation ruled out a healthcare-associated infection. The reasoning is recorded under classification notes.'
               :'Ancheta a infirmat incadrarea ca infectie asociata asistentei medicale. Motivarea este consemnata la observatiile de clasificare.');
  }else{
    var frazaA=[];
    if(zile!==null){
      // Pluralul romanesc: 1 zi / 2-19 zile / 20+ de zile.
      var _z=(zile===1)?'o zi':((zile<20)?(zile+' zile'):(zile+' de zile'));
      frazaA.push(isEN?('Onset '+zile+' day'+(zile===1?'':'s')+' after admission')
                      :('Debut la '+_z+' de la internare'));
    }
    var g0=(_iaamGermeni&&_iaamGermeni[0])?_iaamGermeni[0]:null;
    if(g0&&g0.name)frazaA.push((isEN?'with ':'cu ')+g0.name);
    if(frazaA.length){
      p.push(frazaA.join(', ')+(isEN
        ?'. The criteria for a healthcare-associated infection are met.'
        :'. Criteriile pentru infectie asociata asistentei medicale sunt indeplinite.'));
    }
  }

  // 2. Profilul de rezistenta — semnificatia lui, nu lista de antibiotice
  var gMdr=(_iaamGermeni||[]).filter(function(g){return g.mdr&&g.mdr!=='Nu'});
  if(gMdr.length){
    var et=gMdr.map(function(g){return g.name+' ('+g.mdr+')'}).join(', ');
    p.push((isEN?'Resistance profile with epidemiological significance: ':'Profil de rezistenta cu semnificatie epidemiologica: ')+et+'.');
  }

  // 3. Caracterul izolat sau de focar — din datele deja introduse
  if(d.outbreak==='da'){
    p.push(isEN?'The case is part of a declared outbreak; see the outbreak record for the common source analysis.'
               :'Cazul face parte dintr-un focar declarat; analiza sursei comune se afla la dosarul focarului.');
  }else{
    p.push(isEN?'No other cases with the same profile were identified in the ward during the reference period, which supports sporadic transmission rather than a common source.'
               :'Nu s-au identificat alte cazuri cu acelasi profil in sectie, in perioada de referinta, ceea ce sustine o transmitere sporadica si nu o sursa comuna.');
  }

  // 4. Ce aplicatia NU are de unde sa stie — marcat explicit, nu inventat
  p.push('');
  p.push(isEN?'[Effect of the measures: were there secondary cases? over what interval?]'
             :'[Efectul masurilor: au aparut cazuri secundare? in ce interval?]');
  p.push('');
  p.push(isEN?'Recommendations:':'Recomandari:');
  p.push(isEN?'- [action] ([responsible], [deadline])':'- [actiunea] ([responsabil], [termen])');

  return p.join('\n');
}
// Compune schita in campul de concluzii. Nu suprascrie ce ai scris deja fara sa intrebe.
function aplicaSchitaConcluzii(){
  var el=document.getElementById('f-concl');
  if(!el)return;
  var isEN=CFG.lang==='en';
  if(el.value.trim()&&!confirm(_M('Campul are deja text. Il inlocuiesti cu schita?')))return;
  el.value=schitaConcluzii();
  el.focus();
  markFormDirty();
  showToast(isEN?'Draft composed — review and complete it':'Schita compusa — verific-o si completeaz-o');
}

function renderGermeniCards(){var isEN=CFG.lang==='en';if(_iaamGermeni.length===0)return (isEN?'<div class="iaamd-ctxtL-fs12">No organism added.</div>':'<div class="iaamd-ctxtL-fs12">Niciun germen adaugat.</div>');return _iaamGermeni.map((g,i)=>{
  let h='<div class="germ-card">';
  h+='<div class="germ-card-top">';
  h+='<strong class="iaamd-fs12">'+esc(g.name)+' <span class="iaamd-ctxtL-fs11">('+esc(g.code)+')</span></strong>';
  if(needsMDRo(g.code)){var mdrOpts=getMdrOptions(g.code);if(mdrOpts.indexOf(g.mdr)<0)g.mdr='Nu';h+='<select onchange="_iaamGermeni['+i+'].mdr=this.value;markFormDirty()" class="iaamd-p2_4-bd1_solid_varbrd-r4-fs11">'+mdrOpts.map(function(o){return isEN?'<option value="'+o+'"'+(g.mdr===o?' selected':'')+'>'+(o==='Nu'?'No':o)+'</option>':'<option'+(g.mdr===o?' selected':'')+'>'+o+'</option>'}).join('')+'</select>'}
  // v14.1 (decizia 7) - tipul probei pe germen: coloana „Tipul probei” din Registrul Electronic IAAM (Ord. 1101/2016) era
  // citita din g.probe_type, pe care nu-l scria nimeni, deci ieșea mereu goala. [din CPIAAM 14.12]
  // 0.21 (R3) - lista din labSampleTypes() (Configurare sau lista implicita a editiei); handlerul doar scrie in ciorna, fara render().
  h+='<select onchange="_iaamGermeni['+i+'].probe_type=this.value;markFormDirty()" title="'+(isEN?'Sample type':'Tipul probei')+'" class="iaamd-p2_4-bd1_solid_varbrd-r4-fs11-xw13"><option value="">'+(isEN?'— sample —':'— proba —')+'</option>'+
    (function(){var L=labSampleTypes();if(g.probe_type&&L.indexOf(g.probe_type)<0)L.push(g.probe_type);return L.map(function(n){return '<option'+(g.probe_type===n?' selected':'')+'>'+esc(n)+'</option>'}).join('')})()+'</select>';
  if(needsCustomName(g.code)){h+=(isEN?'<input placeholder="Specify (optional)" value="':'<input placeholder="Specifica (optional)" value="')+esc(g.name_custom||'')+'" onchange="_iaamGermeni['+i+'].name_custom=this.value;markFormDirty()" class="iaamd-w140-p2_4-bd1_solid_varbrd-r4-fs11">'}
  h+='<button onclick="removeIaamGermen('+i+')" class="btn bo bsm" aria-label="'+(isEN?'Remove':'Elimina')+'">'+ico('x','solo')+'</button>';
  h+='</div>';
  const nAbg=(g.susceptibility||[]).length;
  if(nAbg>0){
    h+='<button onclick="openAbgModal('+i+')" class="abg-btn-new abg-btn-done"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg>'+(isEN?'Edit antibiogram ('+nAbg+' antibiotics)</button>':'Editeaza antibiograma ('+nAbg+' antibiotice)</button>');
    var sArr=(g.susceptibility||[]).filter(function(s){return s.result==='S'});
    var iArr=(g.susceptibility||[]).filter(function(s){return s.result==='I'});
    var rArr=(g.susceptibility||[]).filter(function(s){return s.result==='R'});
    if(sArr.length||iArr.length||rArr.length){
      h+='<div class="abg-results">';
      if(sArr.length){h+='<div class="iaamd-mb4"><span class="abg-line-label abg-s-label">S:</span>';sArr.forEach(function(s){h+='<span class="abg-pill abg-pill-s">'+esc(atbLabel(s.atb_code,s.atb_name))+'</span>'});h+='</div>'}
      if(iArr.length){h+='<div class="iaamd-mb4"><span class="abg-line-label abg-i-label">I:</span>';iArr.forEach(function(s){h+='<span class="abg-pill abg-pill-i">'+esc(atbLabel(s.atb_code,s.atb_name))+'</span>'});h+='</div>'}
      if(rArr.length){h+='<div><span class="abg-line-label abg-r-label">R:</span>';rArr.forEach(function(s){h+='<span class="abg-pill abg-pill-r">'+esc(atbLabel(s.atb_code,s.atb_name))+'</span>'});h+='</div>'}
      h+='</div>';
    // Avertisment cand antibiograma nu se potriveste cu incadrarea aleasa in dropdown.
    // NU suprascriem tacit ce a ales userul — doar semnalam si oferim aplicarea cu un click.
    var _sg=mdrSuggest(g);
    if(_sg&&(_sg.label?_sg.label!==g.mdr:(!g.mdr||g.mdr==='Nu'))){
      h+='<div class="abg-mdr-warn">'+
        '<span class="abg-mdr-warn-ico">'+ico('triangle-alert','solo')+'</span>'+
        '<span>'+(CFG.lang==='en'?'The antibiogram indicates ':'Antibiograma indica ')+
          (_sg.label?'<strong>'+esc(_sg.label)+'</strong>':(CFG.lang==='en'?'<strong>multidrug resistance</strong>':'<strong>multirezistenta</strong>'))+
          ' &mdash; '+esc(_sg.motiv)+'. '+
          (CFG.lang==='en'?'Currently set to ':'Acum e pus pe ')+'<strong>'+esc(isEN&&(g.mdr||'Nu')==='Nu'?'No':(g.mdr||'Nu'))+'</strong>.</span>'+
        (_sg.label?'<button type="button" class="abg-mdr-apply" onclick="mdrAplicaSugestia('+i+')">'+
          (CFG.lang==='en'?'Apply '+esc(_sg.label):'Aplica '+esc(_sg.label))+'</button>':'')+
      '</div>';
    }

    }
  } else {
    h+='<button onclick="openAbgModal('+i+')" class="abg-btn-new abg-btn-warn"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/></svg>'+(isEN?'Complete antibiogram</button>':'Completeaza antibiograma</button>');
    h+=(isEN?'<div class="abg-hint">Antibiogram not completed — click to enter the susceptibilities</div>':'<div class="abg-hint">Antibiograma nu a fost completata — click pentru a introduce sensibilitatile</div>');
  }
  h+='</div>';return h}).join('')}
function addIaamGermen(){const sel=document.getElementById('f-germ-sel');if(!sel||!sel.value)return;if(_iaamGermeni.length>=3){alert(_M('Maxim 3 germeni.'));return}if(_iaamGermeni.find(g=>g.code===sel.value))return;const name=germenName(sel.value);_iaamGermeni.push({code:sel.value,name,mdr:'Nu'});sel.value='';document.getElementById('f-germeni-cards').innerHTML=renderGermeniCards()}
function selectGermenFromDD(code){if(_iaamGermeni.length>=3){alert(_M('Maxim 3 germeni.'));return}if(_iaamGermeni.find(g=>g.code===code))return;const name=germenName(code);_iaamGermeni.push({code,name,mdr:needsMDRo(code)?'Nu':''});markFormDirty();const si=document.getElementById('f-germ-search');if(si)si.value='';hideGermeniDD();document.getElementById('f-germeni-cards').innerHTML=renderGermeniCards()}
function addGermenManual(){if(_iaamGermeni.length>=3){alert(_M('Maxim 3 germeni.'));return}const name=prompt(CFG.lang==='en'?'Organism name:':'Numele germenului:');if(!name||!name.trim())return;_iaamGermeni.push({code:'MANUAL',name:name.trim(),mdr:'Nu'});markFormDirty();document.getElementById('f-germeni-cards').innerHTML=renderGermeniCards()}
function showGermeniDD(){filterGermeniDropdown(document.getElementById('f-germ-search')?.value||'')}
function hideGermeniDD(){setTimeout(()=>{const dd=document.getElementById('f-germ-dd');if(dd)dd.style.display='none'},200)}
function filterGermeniDropdown(q){const dd=document.getElementById('f-germ-dd');if(!dd)return;
  const all=_allGermeniFlat();const ql=q.toLowerCase().trim();
  const filtered=ql?all.filter(it=>it.n.toLowerCase().includes(ql)||it.c.toLowerCase().includes(ql)):all;
  if(filtered.length===0){dd.innerHTML=(CFG.lang==='en'?'<div class="iaamd-p10-fs12-ctxtL">No results. Use the "Add manually" button.</div>':'<div class="iaamd-p10-fs12-ctxtL">Niciun rezultat. Foloseste butonul "Adauga manual".</div>');dd.style.display='block';return}
  let curG='',h='';filtered.slice(0,50).forEach(it=>{if(it.g!==curG){curG=it.g;h+='<div class="iaamd-p4_10-fs11-b700-cneutral-bgbg-text">'+esc(it.g)+'</div>'}
    h+='<div onclick="selectGermenFromDD(\''+it.c+'\')" class="iaamd-p5_10-fs12-curpointer-bb1_solid_va" onmouseenter="this.style.background=\'var(--bg)\'" onmouseleave="this.style.background=\'\'">'+esc(it.n)+' <span class="iaamd-ctxtL-fs11">('+it.c+')</span></div>'});
  dd.innerHTML=h;dd.style.display='block'}
function removeIaamGermen(i){_iaamGermeni.splice(i,1);document.getElementById('f-germeni-cards').innerHTML=renderGermeniCards()}

// ═══ MDR contextual per germen (by code) ═══
const MDR_BY_CODE={
  // Enterobacteriaceae — ESBL, CRE, CPE
  KLEPNE:['Nu','ESBL','CRE','CPE','KPC','XDR','PDR'],KLEOXY:['Nu','ESBL','CRE','CPE','XDR','PDR'],KLEAER:['Nu','ESBL','CRE','CPE','XDR','PDR'],KLEOTH:['Nu','ESBL','CRE','CPE','XDR','PDR'],KLENSP:['Nu','ESBL','CRE','CPE','XDR','PDR'],
  ESCCOL:['Nu','ESBL','CRE','CPE','XDR','PDR'],
  ENBCLO:['Nu','ESBL','CRE','CPE','AmpC','XDR','PDR'],ENBAER:['Nu','ESBL','CRE','CPE','AmpC','XDR','PDR'],ENBAGG:['Nu','ESBL','CRE','CPE','XDR','PDR'],ENBSAK:['Nu','ESBL','CRE','CPE','XDR','PDR'],ENBGER:['Nu','ESBL','CRE','CPE','XDR','PDR'],ENBOTH:['Nu','ESBL','CRE','CPE','XDR','PDR'],ENBNSP:['Nu','ESBL','CRE','CPE','XDR','PDR'],
  PRTMIR:['Nu','ESBL','CRE','CPE','XDR','PDR'],PRTVUL:['Nu','ESBL','CRE','CPE','XDR','PDR'],PRTOTH:['Nu','ESBL','CRE','CPE','XDR','PDR'],PRTNSP:['Nu','ESBL','CRE','CPE','XDR','PDR'],
  SERMAR:['Nu','ESBL','CRE','CPE','XDR','PDR'],SERLIQ:['Nu','ESBL','CRE','CPE','XDR','PDR'],SEROTH:['Nu','ESBL','CRE','CPE','XDR','PDR'],SERNSP:['Nu','ESBL','CRE','CPE','XDR','PDR'],
  CITFRE:['Nu','ESBL','CRE','CPE','AmpC','XDR','PDR'],CITDIV:['Nu','ESBL','CRE','CPE','XDR','PDR'],CITOTH:['Nu','ESBL','CRE','CPE','XDR','PDR'],CITNSP:['Nu','ESBL','CRE','CPE','XDR','PDR'],
  MOGSPP:['Nu','ESBL','CRE','CPE','XDR','PDR'],PRVSPP:['Nu','ESBL','CRE','CPE','XDR','PDR'],HAFSPP:['Nu','ESBL','CRE','CPE','XDR','PDR'],
  ETBOTH:['Nu','ESBL','CRE','CPE','XDR','PDR'],ETBNSP:['Nu','ESBL','CRE','CPE','XDR','PDR'],
  // Salmonella, Shigella, Yersinia
  SALENT:['Nu','ESBL','XDR','PDR'],SALTYP:['Nu','ESBL','XDR','PDR'],SALTYM:['Nu','ESBL','XDR','PDR'],SALNSP:['Nu','ESBL','XDR','PDR'],SALOTH:['Nu','ESBL','XDR','PDR'],
  SHISPP:['Nu','ESBL','XDR','PDR'],YERSPP:['Nu','XDR','PDR'],
  // Staphylococcus — MRSA / MRS
  STAAUR:['Nu','MRSA','VRSA','XDR','PDR'],
  STAEPI:['Nu','MRS','XDR','PDR'],STAHAE:['Nu','MRS','XDR','PDR'],STACNS:['Nu','MRS','XDR','PDR'],STAOTH:['Nu','MRS','XDR','PDR'],STANSP:['Nu','MRS','XDR','PDR'],
  // Enterococcus — VRE
  ENCFAE:['Nu','VRE','XDR','PDR'],ENCFAI:['Nu','VRE','XDR','PDR'],ENCOTH:['Nu','VRE','XDR','PDR'],ENCNSP:['Nu','VRE','XDR','PDR'],
  // Non-fermentativi — MDR
  PSEAER:['Nu','MDR','XDR','PDR'],ACIBAU:['Nu','MDR','XDR','PDR'],STEMAL:['Nu','MDR','XDR','PDR'],BURCEP:['Nu','MDR','XDR','PDR'],
  ACICAL:['Nu','MDR','XDR','PDR'],ACIHAE:['Nu','MDR','XDR','PDR'],ACILWO:['Nu','MDR','XDR','PDR'],ACIOTH:['Nu','MDR','XDR','PDR'],ACINSP:['Nu','MDR','XDR','PDR'],
  PSEOTH:['Nu','MDR','XDR','PDR'],PSENSP:['Nu','MDR','XDR','PDR'],
  HAEINF:['Nu','MDR','XDR','PDR'],HAEPAI:['Nu','MDR','XDR','PDR'],HAEOTH:['Nu','MDR','XDR','PDR'],HAENSP:['Nu','MDR','XDR','PDR'],
  // Streptococcus — minimal MDR
  STRPNE:['Nu','MDR','XDR','PDR'],STRAGA:['Nu','XDR','PDR'],STRPYO:['Nu','XDR','PDR'],STRHCG:['Nu','XDR','PDR'],STROTH:['Nu','XDR','PDR'],STRNSP:['Nu','XDR','PDR'],
  // Fungi — Candida
  CANALB:['Nu'],CANPAR:['Nu'],CANTRO:['Nu'],CANKRU:['Nu','MDR'],CANGLA:['Nu','MDR'],CANOTH:['Nu','MDR'],CANNSP:['Nu','MDR'],
  // C. difficile — no MDR
  CLODIF:['Nu'],CLOOTH:['Nu'],
  // Anaerobi — minimal
  BATFRA:['Nu','MDR'],BATOTH:['Nu','MDR'],PROSPP:['Nu'],PRESPP:['Nu'],ANANSP:['Nu'],ANAOTH:['Nu'],
  // Moraxella, Neisseria
  MORCAT:['Nu','MDR'],MOROTH:['Nu','MDR'],MORNSP:['Nu','MDR'],
  NEIMEN:['Nu','MDR'],NEIOTH:['Nu','MDR'],NEINSP:['Nu','MDR'],
  // Legionella, misc gram-neg
  LEGSPP:['Nu'],ACHSPP:['Nu','MDR'],AEMSPP:['Nu','MDR'],ALCSPP:['Nu','MDR'],CAMSPP:['Nu','MDR'],FLASPP:['Nu','MDR'],GARSPP:['Nu'],HELPYL:['Nu','MDR'],PASSPP:['Nu','MDR'],AGRSPP:['Nu'],
  GNBNSP:['Nu','MDR','XDR','PDR'],GNBOTH:['Nu','MDR','XDR','PDR'],GNCNSP:['Nu','MDR'],GNCOTH:['Nu','MDR'],
  // Bacili gram-pozitivi
  CORSPP:['Nu'],BACSPP:['Nu'],LACSPP:['Nu'],LISMON:['Nu','MDR'],GPBNSP:['Nu'],GPBOTH:['Nu'],GPCNSP:['Nu','MDR'],GPCOTH:['Nu','MDR'],
  // Mycobacterii
  MYCATY:['Nu','MDR','XDR'],MYCTUB:['Nu','MDR','XDR'],CHLSPP:['Nu'],MYPSPP:['Nu'],ACTSPP:['Nu'],NOCSPP:['Nu'],BCTOTH:['Nu','MDR'],
  // Fungi (Aspergillus etc)
  ASPFUM:['Nu'],ASPNIG:['Nu'],ASPOTH:['Nu'],ASPNSP:['Nu'],YEAOTH:['Nu'],FUNOTH:['Nu'],FILOTH:['Nu'],PAROTH:['Nu']
};
const MDR_DEFAULT=['Nu','ESBL','CRE','CPE','MRSA','VRE','MDR','XDR','PDR'];
function getMdrOptions(code){return MDR_BY_CODE[code]||MDR_DEFAULT}

// ═══ Antibiograma per germen ═══
const ABG_COMMON_GRAM_NEG=['J01CA01','J01CR02','J01CR05','J01DB04','J01DC02','J01DD01','J01DD02','J01DD04','J01DE01','J01DH02','J01DH51','J01DH03','J01GB03','J01GB06','J01MA02','J01MA12','J01EE01','J01XB01','J01DF01','J01AA12'];
const ABG_COMMON_GRAM_POZ=['J01CE01','J01CF05','J01CR02','J01DB04','J01DC02','J01DD04','J01FA10','J01FA09','J01FF01','J01GB03','J01MA12','J01XA01','J01XA02','J01XX08','J01XX09','J01EE01','J01AA02'];
var _abgIdx=-1;
function openAbgModal(gIdx){
  _abgIdx=gIdx;const g=_iaamGermeni[gIdx];
  if(!g.susceptibility)g.susceptibility=[];
  // 0.24: codul salvat trece prin atcCanon — o antibiograma nemigrata (J01XX05) apare bifata la J01XE01 si nu se pierde la salvare
  const sel=new Set(g.susceptibility.map(s=>atcCanon(s.atb_code,s.atb_name)));
  let h='<div class="abg-modal-body"><h4 class="abgd-mb10">'+T('abg_modal_title')+esc(g.name)+'</h4>';
  h+='<div class="abg-quick"><button onclick="abgQuickFill(\'neg\')">'+T('abg_quick_gram_neg')+'</button><button onclick="abgQuickFill(\'poz\')">'+T('abg_quick_gram_poz')+'</button><button onclick="abgQuickFill(\'clear\')">'+T('abg_quick_all')+'</button></div>';
  h+='<div class="abgd-m8_0"><input id="abg-search" placeholder="'+(CFG.lang==='en'?'Search antibiotic...':'Cauta antibiotic...')+'" oninput="abgFilterAtb(this.value)" class="abgd-w100p-p7_10-bd1_solid_varbrd-r6-fs1"></div>';
  h+='<div class="abg-atb-grid" id="abg-atb-grid"><span class="abg-hdr">Antibiotic</span><span class="abg-hdr abgd-tacenter">S</span><span class="abg-hdr abgd-tacenter">I</span><span class="abg-hdr abgd-tacenter">R</span>';
  (typeof getAtbList==='function'?getAtbList():ATB_LIST).forEach(grp=>{
    h+='<div class="abg-grp-hdr">'+esc(grp.g)+'</div>';
    grp.items.forEach(atb=>{
      const ex=g.susceptibility.find(s=>atcCanon(s.atb_code,s.atb_name)===atb.a);
      const chk=sel.has(atb.a);
      h+='<label class="abgd-fs11"><input type="checkbox" class="abg-chk" data-atc="'+esc(atb.a)+'" data-name="'+esc(atb.n)+'" '+(chk?'checked':'')+' onchange="abgToggleAtb(this)"> '+esc(atbLabel(atb.a,atb.n))+' <span class="abgd-ctxtL-fs11">('+esc(atb.a)+')</span></label>';
      const rv=ex?ex.result:'';
      h+='<div class="abg-radio"><label class="rs"><input type="radio" name="abg_'+esc(atb.a)+'" value="S" '+(rv==='S'?'checked':'')+' '+(chk?'':'disabled')+'>S</label></div>';
      h+='<div class="abg-radio"><label class="ri"><input type="radio" name="abg_'+esc(atb.a)+'" value="I" '+(rv==='I'?'checked':'')+' '+(chk?'':'disabled')+'>I</label></div>';
      h+='<div class="abg-radio"><label class="rr"><input type="radio" name="abg_'+esc(atb.a)+'" value="R" '+(rv==='R'?'checked':'')+' '+(chk?'':'disabled')+'>R</label></div>';
    });
  });
  h+='</div></div>';
  // Use a nested modal approach: create a floating div over the existing modal
  const ov=document.createElement('div');ov.id='abg-ov';
  // D1b: asezarea suprafetei e regula #abg-ov din styles.css (pana la D1b era scrisa din cod pe element)
  ov.innerHTML='<div class="abgd-bgcard-r12-w90p-xw700-xh85vh-dflex">'+
    '<div class="abgd-p12_16-bb1_solid_varbrd-dflex-jcspa"><strong>'+T('abg_btn_abg')+'</strong><button onclick="safeCloseAbg()" class="btn bo bsm" aria-label="'+(CFG.lang==='en'?'Close':'Inchide')+'">'+ico('x','solo')+'</button></div>'+
    '<div class="abgd-f1-overauto">'+h+'</div>'+
    '<div class="abgd-p10_16-bt1_solid_varbrd-dflex-jcfle"><button class="btn bo" onclick="safeCloseAbg()">'+T('btn_cancel')+'</button><button class="btn bp" onclick="saveAbgModal()">'+T('btn_save')+'</button></div>'+
  '</div>';
  _abgDirty=false;ov.addEventListener('change',function(e){if(e.target&&e.target.matches('.abg-chk,input[type=radio]'))_abgDirty=true});
  ov.addEventListener('click',function(e){if(e.target===ov)safeCloseAbg()});
  document.body.appendChild(ov);
}
function closeAbgModal(){const ov=document.getElementById('abg-ov');if(ov)ov.remove();_abgIdx=-1}
// 1.2: X, Anuleaza, Escape si click pe fundal intreaba cand s-a schimbat ceva (cautarea nu conteaza); pana acum o antibiograma scrisa se pierdea tacut
let _abgDirty=false;
function safeCloseAbg(){if(_abgDirty)showUnsavedWarning(closeAbgModal);else closeAbgModal()}
function abgToggleAtb(chk){
  const atc=chk.dataset.atc;const row=chk.closest('.abg-atb-grid');if(!row)return;
  row.querySelectorAll('input[name="abg_'+atc+'"]').forEach(r=>{r.disabled=!chk.checked;if(!chk.checked)r.checked=false});
}
function abgQuickFill(type){
  const ov=document.getElementById('abg-ov');if(!ov)return;
  _abgDirty=true;
  const codes=type==='neg'?ABG_COMMON_GRAM_NEG:type==='poz'?ABG_COMMON_GRAM_POZ:[];
  ov.querySelectorAll('.abg-chk').forEach(chk=>{
    const shouldCheck=type==='clear'?false:codes.includes(chk.dataset.atc);
    chk.checked=shouldCheck;
    const atc=chk.dataset.atc;
    ov.querySelectorAll('input[name="abg_'+atc+'"]').forEach(r=>{r.disabled=!shouldCheck;if(!shouldCheck)r.checked=false});
  });
}
function saveAbgModal(){
  if(_abgIdx<0)return;const g=_iaamGermeni[_abgIdx];
  const ov=document.getElementById('abg-ov');if(!ov)return;
  const sus=[];
  ov.querySelectorAll('.abg-chk:checked').forEach(chk=>{
    const atc=chk.dataset.atc,name=chk.dataset.name;
    const sel=ov.querySelector('input[name="abg_'+atc+'"]:checked');
    if(sel)sus.push({atb_code:atc,atb_name:name,result:sel.value});
  });
  g.susceptibility=sus;markFormDirty();
  closeAbgModal();
  document.getElementById('f-germeni-cards').innerHTML=renderGermeniCards();
}
function abgFilterAtb(q){
  var ov=document.getElementById('abg-ov');if(!ov)return;
  var ql=q.toLowerCase().trim();
  ov.querySelectorAll('.abg-atb-grid label:has(.abg-chk)').forEach(function(lbl){
    var txt=(lbl.textContent||'').toLowerCase();
    var show=(!ql||txt.includes(ql));
    var atc=lbl.querySelector('.abg-chk');
    if(!atc)return;
    var atcCode=atc.dataset.atc;
    lbl.style.display=show?'':'none';
    ov.querySelectorAll('.abg-radio input[name="abg_'+atcCode+'"]').forEach(function(r){
      r.closest('.abg-radio').style.display=show?'':'none';
    });
  });
  ov.querySelectorAll('.abg-grp-hdr').forEach(function(hdr){
    var next=hdr.nextElementSibling,hasVisible=false;
    while(next&&!next.classList.contains('abg-grp-hdr')){
      if(next.tagName==='LABEL'&&next.style.display!=='none')hasVisible=true;
      next=next.nextElementSibling;
    }
    hdr.style.display=(!ql||hasVisible)?'':'none';
  });
}

function renderAtbRows(){var isEN=CFG.lang==='en';if(_iaamAtb.length===0)return (isEN?'<div class="iaamd-ctxtL-fs12">No antibiotic added.</div>':'<div class="iaamd-ctxtL-fs12">Niciun antibiotic adaugat.</div>');let h=(isEN?'<table class="dt iaamd-fs12"><thead><tr><th>Antibiotic</th><th>Route</th><th>Start</th><th>Stop</th><th>Days</th><th class="iaamd-w30"></th></tr></thead><tbody>':'<table class="dt iaamd-fs12"><thead><tr><th>Antibiotic</th><th>Cale</th><th>Start</th><th>Stop</th><th>Zile</th><th class="iaamd-w30"></th></tr></thead><tbody>');_iaamAtb.forEach((a,i)=>{const days=calcDays(a.date_start,a.date_stop);h+='<tr><td><strong>'+esc(atbLabel(a.atc,a.name))+'</strong><br><span class="iaamd-fs11-ctxtL">'+esc(a.atc)+'</span></td><td>'+esc(a.route)+'</td><td><input type="date" value="'+esc(a.date_start||'')+'" onblur="if(_iaamAtb['+i+'])_iaamAtb['+i+'].date_start=this.value;_refreshAtbDays()" class="iaamd-fs11-p2-bd1_solid_varbrd-r4"></td><td><input type="date" value="'+esc(a.date_stop||'')+'" onblur="if(_iaamAtb['+i+'])_iaamAtb['+i+'].date_stop=this.value;_refreshAtbDays()" class="iaamd-fs11-p2-bd1_solid_varbrd-r4"></td><td class="atb-days-'+i+'">'+(days||'—')+'</td><td><button onclick="removeIaamAtb('+i+')" class="btn bo bsm" aria-label="'+(isEN?'Remove':'Elimina')+'">'+ico('x','solo')+'</button></td></tr>'});h+='</tbody></table>';return h}
function _refreshAtbDays(){_iaamAtb.forEach(function(a,i){var el=document.querySelector('.atb-days-'+i);if(el)el.textContent=calcDays(a.date_start,a.date_stop)||'\u2014'})}
function addIaamAtb(){const sel=document.getElementById('f-atb-sel'),route=document.getElementById('f-atb-route');if(!sel||!sel.value)return;const opt=sel.options[sel.selectedIndex];_iaamAtb.push({atc:sel.value,name:CFG.lang==='en'?atbName(sel.value):opt.text.split(' (')[0],route:route?route.value:'IV',date_start:'',date_stop:''});sel.value='';document.getElementById('f-atb-rows').innerHTML=renderAtbRows()}
function removeIaamAtb(i){_iaamAtb.splice(i,1);document.getElementById('f-atb-rows').innerHTML=renderAtbRows()}

// IAAM MODULE — wizard form cu 10 sectiuni
// ═══════════════════════════════════════════════════════════════
const IAAM_SECTIONS=[
  {key:'patient',name:'Date pacient',nameEN:'Patient data',req:true},
  {key:'hospital',name:'Spitalizare',nameEN:'Hospitalisation',req:true},
  {key:'infection',name:'Infectie',nameEN:'Infection',req:true},
  {key:'etiology',name:'Etiologie',nameEN:'Etiology',req:true},
  {key:'risk',name:'Factori de risc',nameEN:'Risk factors',req:false},
  {key:'antibiotics',name:'Tratament ATB',nameEN:'Antibiotic treatment',req:true},
  {key:'history',name:'Istoric clinic',nameEN:'Clinical history',req:false},
  {key:'contacts',name:'Contacti si focar',nameEN:'Contacts & outbreak',req:true},
  {key:'measures',name:'Masuri si cauzalitate',nameEN:'Measures & causality',req:true},
  {key:'discharge',name:'Externare si clasificare',nameEN:'Discharge & classification',req:true}
];
var _iaamFilters={search:'',sec:'',mdr:'',compl:'',month:''};
// 1.3 - cautarea din lista cazurilor, scoasa din rIAAM ca sa o citeasca si cautarea rapida (cauta.js): acelasi numar in caseta si in lista
function iaamSearchHit(r,s){
  const q=String(s||'').toLowerCase();
  const fields=[r.patient_initials||'',r.patient||'',rSec(r.section),rInf(r.iaam_category||r.infection_type),
    r.germeni&&r.germeni.length?r.germeni.map(g=>g.name).join(' '):'',r.organism||'',dpUseFo()?r.fo_number||'':'',r.reg_number||''];   // 0.26 (3) - fara FO, cautarea nu-l mai gaseste
  return fields.some(x=>String(x).toLowerCase().includes(q));
}
var _iaamGermeni=[];// [{code,name,mdr}]
var _iaamAtb=[];// [{atc,name,route,date_start,date_stop}]
var _iaamStep=0,_iaamDraft={},_iaamEditId=null;
// Timeline state
var _tlOpen=false,_tlChecked=new Set(),_tlShowOnly=false,_tlActiveCluster=null,_tlViewStart=1,_tlMode='month';

// 1.0+ J4a (W2) - o pastila Completare / MDR (fara „tab” / „view” in nume: capture.js apasa acele onclick-uri)
function _iaamSetF(k,v){_iaamFilters[k]=v;render()}
// 1.2 (verificarea de ansamblu) - legaturile povestii: cifrele ei sunt ale anului intreg, deci filtrele ramase se golesc intai (lista = cifra)
function _iaamStF(k,v){_iaamFilters={search:'',sec:'',mdr:'',compl:'',month:''};_iaamSetF(k,v)}
// J4f (hotararea userului, 03.12.2026, dupa verificarea J4): „Completare medie” cu o zecimala, TRUNCHIATA, nu rotunjita, ca 100 % sa apara
// doar cand toate cazurile sunt complete (pana acum Math.round la intreg: 36 complete + 3 incomplete dadeau „100%”; si rotunjita la o zecimala,
// 100 de cazuri cu unul la 95 % ar da 99,95 -> 100,0). Pragurile cardului (>= 80 ok, >= 50 avertisment) se aplica pe aceeasi valoare. Fara cazuri: null.
function iaamAvgCompletion(list){
  if(!list||!list.length)return null;
  var avg=list.reduce(function(a,r){return a+(+r.completion||0)},0)/list.length;
  return Math.floor(avg*10+1e-9)/10;
}
var _iaamSort={col:'month',dir:'asc'};
// 1.2 (paginile incarcate) - lista cazurilor pe pagini de AC_PAGE_SIZE (50, ca listele din Autocontrol, Consum si XDR), paginarea sus si jos
// (_acPagHTML); pagina revine la 1 cand se schimba anul, un filtru, sortarea sau numarul cazurilor.
var _iaamPage=0,_iaamPageSig='';
function setIaamPage(p){_iaamPage=p;render()}
function toggleIaamSort(col){if(_iaamSort.col===col){_iaamSort.dir=_iaamSort.dir==='asc'?'desc':'asc'}else{_iaamSort.col=col;_iaamSort.dir='asc'}render()}
// 1.2 (povestea pe pagini, 19.12.2026) - in locul cardurilor Total cazuri / MDR / Completare medie: rata pe lunile cu zile-pacient (haPeriod,
// aceleasi luni in ambii ani, ca Statistici si Dashboard), cazurile, unde au fost si ce infectii, MDR, fisele incomplete, cazurile din afara ratei.
function _iaamClearF(){_iaamFilters={search:'',sec:'',mdr:'',compl:'',month:''};render()}
async function _iaamStoryHTML(allData,isEN){
  var E=isEN,y=A.year,rc=iaamRateCases(allData),hp=await haPeriod(y,1,12),ms=hp.months;
  var haC=await getHospitalActivity(y),haP=await getHospitalActivity(y-1);
  // 1.2 (verificarea de ansamblu): rata anului trecut doar pe lunile in care si el are zile-pacient (cazurile altor luni i-ar umfla rata), si doar
  // cand anul trecut are cazuri inregistrate (un registru gol nu inseamna rata 0); toate lunile = in titlu, o parte = fraza yoyPartNote
  var omz=function(ha,L){var t=0,any=false;L.forEach(function(m){var mo=ha.months[m-1];if(mo&&_haEntered(mo.omzile)){t+=+mo.omzile;any=true}});return any?t:null};
  var msP=hp.none?[]:ms.filter(function(m){var mo=haP.months[m-1];return mo&&_haEntered(mo.omzile)});
  var omzC=hp.none?null:omz(haC,ms),omzP=omz(haP,msP);
  var cur=hp.none?rc:haInMonths(rc,ms);
  var prevAll=iaamRateCases((await ga('iaam')).filter(function(r){return r.year===y-1})),prev=haInMonths(prevAll,ms);
  var hasP=prevAll.length>0,same=msP.length===ms.length;
  var rate=omzC>0?cur.length/omzC*1000:null,rateP=hasP&&same&&omzP>0?prev.length/omzP*1000:null;
  var per=hp.label+' '+y,perP=hp.label+' '+(y-1),tr=stTrend(rate,rateP,'rel','down',E,2);
  var cases=function(n){return E?n+' '+(n===1?'case':'cases'):roNum(n,'cazuri','caz')};
  var title;
  if(rate!=null)title=(E?'HAI rate in '+per+': ':'Rata IAAM in '+per+': ')+stW(tr?tr.cls:'b',fnd(rate,2))+(E?' per 1000 patient-days':' la 1000 zile-pacient')+
    (tr?', '+tr.word+(tr.d?' ('+fnd(rateP,2)+')':''):'');
  else title=E?'HAI rate in '+y+': cannot be calculated':'Rata IAAM in '+y+': nu se poate calcula';
  var P=[];
  // (1) cate cazuri, fata de aceleasi luni din anul trecut; fara zile-pacient, unde se introduc
  var ruled=allData.length-rc.length;
  P.push((E?'<b>'+cases(cur.length)+'</b> recorded in '+esc(per):'S-au inregistrat <b>'+cases(cur.length)+'</b> in '+esc(per))+
    (hasP?' ('+prev.length+' in '+esc(perP)+')':'')+(omzC>0?(E?', over '+fn(omzC)+' patient-days':', la '+fn(omzC)+' zile-pacient'):'')+'.'+
    (rate==null?(E?' Patient-days are missing: enter them in ':' Lipsesc zilele-pacient: se introduc in ')+stA("nav('statistici')",E?'Hospital Statistics':'Statistici Spital')+'.':'')+
    (ruled?(E?' Ruled-out cases ('+ruled+') are not counted.':' Cazurile infirmate ('+ruled+') nu se numara.'):''));
  // (2) unde: sectiile (legatura = filtrul sectiei) si infectiile cele mai frecvente, cate doua
  var secs=stTop(rc,function(r){return r.section}),infs=stTop(rc,function(r){return iaamCatCode(r)});
  if(secs.length)P.push((E?'Most cases were in ':'Cele mai multe cazuri au fost in ')+
    stList(secs.map(function(s){return [rSec(s[0]),s[1],'_iaamStF(\'sec\','+_jsArg(s[0])+')']}),'b',E,E?['wards','ward']:['sectii','sectie'])+
    (infs.length?(E?'; the most frequent infections: ':'; cele mai frecvente infectii: ')+stList(infs.map(function(s){return [s[0],s[1]]}),'b',E,E?['types','type']:['tipuri','tip']):'')+'.');
  // (3) MDR, din cazurile cu germeni care pot fi MDR (iaamMdrStats, 1.2)
  var ms_=iaamMdrStats(rc),mdr=ms_.mdr;
  P.push(mdr?stW('al',cases(mdr))+(E?' had multidrug-resistant organisms (MDR), '+stPct(mdr,ms_.elig)+' of the '+ms_.elig+' with organisms that can be MDR. ':(mdr===1?' a avut':' au avut')+' germeni multirezistenti (MDR), '+stPct(mdr,ms_.elig)+' din '+(ms_.elig===1?'singurul':'cele '+ms_.elig)+' cu germeni care pot fi MDR. ')+
    stA('_iaamStF(\'mdr\',\'da\')',E?'Show them':'Arata-le')+'.'
    :stW('ok',E?'No case with multidrug-resistant organisms (MDR).':'Niciun caz cu germeni multirezistenti (MDR).'));
  // (4) fisele incomplete
  var inc=allData.filter(function(r){return r.completion<100}).length,avg=iaamAvgCompletion(allData);
  P.push(inc?stW('wn',E?inc+' '+(inc===1?'form is':'forms are')+' incomplete':roNum(inc,'fise','fisa')+(inc===1?' nu este completa':' nu sunt complete'))+
    (E?' (average completion '+fnd(avg,1)+'%). ':' (completarea medie '+fnd(avg,1)+'%). ')+stA('_iaamStF(\'compl\',\'incomplete\')',E?'Show them':'Arata-le')+'.'
    :stW('ok',E?'All forms are complete.':'Toate fisele sunt complete.'));
  // (5) cazurile din lunile fara zile-pacient (in afara ratei si a comparatiei)
  if(!hp.none&&hp.missing.length){var mm={};hp.missing.forEach(function(m){mm[m]=1});P.push(haOutsideNote(rc.filter(function(r){return !!mm[+r.month]}).length,hp.missing,y,E))}
  if(hasP&&!same&&msP.length&&omzP>0){var oc=omz(haC,msP),nt=yoyPartNote(msP,y,fnd(haInMonths(rc,msP).length/oc*1000,2),fnd(haInMonths(prevAll,msP).length/omzP*1000,2),E);
    if(oc>0){if(P[4])P[4]+=' '+nt;else P[4]=nt}}
  return stBox({title:title,paras:P,figs:[
    {v:rate!=null?fnd(rate,2):nd(),l:E?'per 1000 patient-days':'la 1000 zile-pacient',st:tr?tr.cls:'',sub:rateP!=null?fnd(rateP,2)+' in '+perP:''},
    {v:cur.length,l:E?'HAI cases':'cazuri IAAM',sub:hasP?prev.length+' in '+perP:'',on:'_iaamClearF()'},
    {v:mdr,l:E?'with MDR organisms':'cu germeni MDR',st:mdr?'al':'',sub:ms_.elig?stPct(mdr,ms_.elig)+(E?' of '+ms_.elig+' that can be MDR':' din '+ms_.elig+' care pot fi MDR'):'',on:'_iaamStF(\'mdr\',\'da\')'},
    {v:inc,l:E?'incomplete forms':'fise incomplete',st:inc?'wn':'',sub:allData.length?(E?'average completion ':'completare medie ')+fnd(avg,1)+'%':'',on:'_iaamStF(\'compl\',\'incomplete\')'}]});
}
async function _iaamPlaySpec(allData,isEN){
  const rc=iaamRateCases(allData),hp=await haPeriod(A.year,1,12),m=Math.max(dataLastMonth(rc,A.year),hp.none?0:Math.max.apply(null,hp.months));
  return m?iaamPlay(rc,A.year,m,isEN):null;
}
async function rIAAM(el){
  const isEN=CFG.lang==='en';
  const allData=(await ga('iaam')).filter(r=>r.year===A.year).sort((a,b)=>a.month-b.month);
  const f=_iaamFilters;
  // Compute completion for records that don't have it
  allData.forEach(r=>{if(r.completion===undefined)r.completion=calcIaamCompletion(r).total});
  // v0.8 - coloana „Atribuire” apare doar cand un caz din an e atribuit altei sectii (altfel era „—” pe toate randurile)
  const _iaShowAttr=allData.some(r=>r.section_attribution&&r.section_attribution!==r.section);
  // 1.0+ J4a (W2) - filtrul e o functie cu o cheie de sarit: numarul de pe o pastila = cazurile care ar ramane cu acea valoare si cu
  // celelalte filtre active (cautare, sectie, luna, celalalt grup de pastile). Regulile sunt cele de pana acum, neschimbate.
  const _iaPass=(r,f,skip)=>{
    if(f.sec&&r.section!==f.sec)return false;
    if(skip!=='mdr'&&f.mdr==='da'&&!r.mdr)return false;
    if(skip!=='mdr'&&f.mdr==='nu'&&r.mdr)return false;
    if(f.month){
      const sm=+f.month;
      if(r.month===sm){/* match reporting month */}
      else if(r.date_admission){
        const moS=new Date(A.year,sm-1,1),moE=new Date(A.year,sm,0);
        const adm=new Date(r.date_admission+'T00:00:00');
        const dis=r.date_discharge?new Date(r.date_discharge+'T00:00:00'):moE;
        if(!(adm<=moE&&dis>=moS))return false;
      } else return false;
    }
    if(skip!=='compl'&&f.compl==='complete'&&r.completion<100)return false;
    if(skip!=='compl'&&f.compl==='incomplete'&&r.completion>=100)return false;
    if(f.search&&!iaamSearchHit(r,f.search))return false;
    return true;
  };
  const data=allData.filter(r=>_iaPass(r,f));
  // Sort by selected column
  var _sc=_iaamSort.col,_sd=_iaamSort.dir==='asc'?1:-1;
  data.sort(function(a,b){
    var va,vb;
    if(_sc==='month'){va=a.month||0;vb=b.month||0}
    else if(_sc==='section'){va=rSec(a.section).toLowerCase();vb=rSec(b.section).toLowerCase();return va<vb?-_sd:va>vb?_sd:0}
    else if(_sc==='attribution'){va=rSec(a.section_attribution||a.section).toLowerCase();vb=rSec(b.section_attribution||b.section).toLowerCase();return va<vb?-_sd:va>vb?_sd:0}
    else if(_sc==='germen'){va=(a.germeni&&a.germeni.length?a.germeni[0].name:a.organism||'').toLowerCase();vb=(b.germeni&&b.germeni.length?b.germeni[0].name:b.organism||'').toLowerCase();return va<vb?-_sd:va>vb?_sd:0}
    else if(_sc==='patient'){va=(a.patient_initials||a.patient||'').toLowerCase();vb=(b.patient_initials||b.patient||'').toLowerCase();return va<vb?-_sd:va>vb?_sd:0}
    else if(_sc==='reg'){va=+(a.reg_number)||0;vb=+(b.reg_number)||0}
    else if(_sc==='completion'){va=a.completion||0;vb=b.completion||0}
    else{va=a.month||0;vb=b.month||0}
    return (va-vb)*_sd;
  });
  var _ipSig=A.year+'|'+JSON.stringify(f)+'|'+_iaamSort.col+_iaamSort.dir+'|'+data.length;
  if(_ipSig!==_iaamPageSig){_iaamPageSig=_ipSig;_iaamPage=0}
  var _ipN=Math.max(1,Math.ceil(data.length/AC_PAGE_SIZE));if(_iaamPage>=_ipN)_iaamPage=_ipN-1;
  var _ipRows=data.slice(_iaamPage*AC_PAGE_SIZE,(_iaamPage+1)*AC_PAGE_SIZE),_ipPag=_acPagHTML(data.length,_ipN,isEN,_iaamPage,'setIaamPage','cazuri','cases');
  let h='';
  // 1.2 (povestea pe pagini) - povestea in locul cardurilor, deasupra cronologiei; fara niciun caz in an, ecranul gol al listei spune ce e de facut
  if(allData.length)h+=await _iaamStoryHTML(allData,isEN);
  // 1.2+ (Play) - cazurile pe sectii de-a lungul anului, pana la ultima luna cu cazuri sau cu zile-pacient; se pliaza (starea ramane pe calculator)
  h+=plcHTML('iaam-play',await _iaamPlaySpec(allData,isEN));
  // Timeline collapsible
  if(allData.length>0){
    var _tlHdrLabel=_tlMode==='year'?A.year:(MO[_tlGetMonth()-1]+' '+A.year);
    // 1.0+ J4c - antetul cronologiei pe clasa (fondul neutru al sistemului J; era --c-info-bg, albastrul informatiei)
    h+='<div class="ac-collapse-hdr tl-toggle" onclick="_tlToggle()">'+
      '<span><strong>'+T('tl_title')+'</strong> \u2014 '+_tlHdrLabel+'</span>'+
      '<span class="ac-arrow'+(_tlOpen?' open':'')+'">'+ico('chevron-right','solo')+'</span></div>';
    h+='<div class="ac-collapse-body'+(_tlOpen?' open':'')+'" style="max-height:'+(_tlOpen?'5000px':'0')+'">';
    h+=_renderTimeline(allData,isEN);
    h+='</div>';
  }
  // Filter bar
  // 1.0+ J4a (W2, hotararea userului, DESIGN_SISTEM_J §12 punctul 1) - cautarea, sectia si luna raman campuri; Completare si MDR devin doua grupuri
  // de pastile, cu toate valorile de azi si numarul fiecareia (_iaPass cu filtrul propriu sarit), pe un rand cand incap.
  h+='<div class="ac-filters iaam-filters">'+
    '<input type="text" placeholder="'+(isEN?'Search...':'Cauta...')+'" value="'+esc(f.search)+'" id="iaam-search" oninput="_iaamFilters.search=this.value;_renderKeepFocus()" class="iaam-search">'+
    '<select onchange="_iaamFilters.sec=this.value;render()">'+
      '<option value="">'+(isEN?'All wards':'Toate sectiile')+'</option>'+secOptsGrouped(f.sec)+'</select>'+
    '<select onchange="_iaamFilters.month=this.value;render()">'+
      '<option value="">'+(isEN?'All months':'Toate lunile')+'</option>'+MO.map((m,i)=>'<option value="'+(i+1)+'"'+(f.month===''+(i+1)?' selected':'')+'>'+m+'</option>').join('')+'</select>'+
    '<button class="btn bo bsm" onclick="_iaamFilters={search:\'\',sec:\'\',mdr:\'\',compl:\'\',month:\'\'};render()">Reset</button>'+
  '</div>';
  (function(){
    var cnt=function(k,v){var g={};Object.keys(f).forEach(function(x){g[x]=f[x]});g[k]=v;return allData.filter(function(r){return _iaPass(r,g)}).length};
    var grp=function(k,lbl,vals){return '<div class="iaam-pg"><span class="iaam-pg-l">'+lbl+'</span>'+
      tabBar(vals.map(function(v){return {id:v[0],label:v[1],n:cnt(k,v[0]),onclick:'_iaamSetF('+_jsArg(k)+','+_jsArg(v[0])+')'}}),f[k]||'','pill','tb-inline')+'</div>'};
    h+='<div class="iaam-pills">'+
      grp('compl',isEN?'Completion':'Completare',[['',isEN?'All':'Toate'],['complete',isEN?'Complete (100%)':'Complete (100%)'],['incomplete',isEN?'Incomplete':'Incomplete']])+
      grp('mdr','MDR',[['',isEN?'All':'Toate'],['da',isEN?'MDR only':'Doar MDR'],['nu','Non-MDR']])+
    '</div>';
  })();
  // v0.13 - randul de actiuni, la fel pe toate paginile: la dreapta importurile, exporturile, apoi actiunea principala
  h+='<div class="act-row"><span class="act-sp"></span>'+
    '<button class="btn bw bsm" onclick="exportIAAM()">Export JSON</button>'+
    '<button class="btn bp" onclick="editIAAM()">+ '+(isEN?'New HAI Case':'Caz IAAM Nou')+'</button></div>'+
  '<div class="pn"><div class="pb iaam-tbl">'+
  (data.length===0?(f.search||f.sec||f.mdr||f.compl||f.month?function(x){return x}:function(x){return esAct(x,null,'iaam')})('<div class="es"><p>'+(isEN?'No HAI cases':'Niciun caz IAAM')+' '+(f.search||f.sec||f.mdr||f.compl||f.month?(isEN?'found with selected filters':'gasit cu filtrele selectate'):(isEN?'for ':'pentru ')+A.year)+'.</p><button class="btn bp" onclick="editIAAM()">'+(isEN?'Add first case':'Adauga primul caz')+'</button></div>'):
    _ipPag+'<table class="dt iaam-dt"><thead><tr><th class="iaam-c-dot"></th>'+
    (function(){var cols=[['month',isEN?'Month':'Luna'],['reg',isEN?'Reg. No.':'Nr. Inreg.'],['section',isEN?'Ward / Category':'Sectie / Categorie'],['attribution',isEN?'Attribution':'Atribuire'],['germen',isEN?'Pathogen':'Germen'],['patient',isEN?'Patient':'Pacient'],['completion',isEN?'Completion':'Completare']];if(!_iaShowAttr)cols=cols.filter(function(c){return c[0]!=='attribution'});return cols.map(function(c){var arrow=_iaamSort.col===c[0]?(_iaamSort.dir==='asc'?' &#9650;':' &#9660;'):'';return '<th onclick="toggleIaamSort(\''+c[0]+'\')" class="ac-sortable'+(_iaamSort.col===c[0]?' sorted':'')+'">'+c[1]+arrow+'</th>'}).join('')})()+'<th>'+(isEN?'Actions':'Actiuni')+'</th></tr></thead><tbody>'+
    _ipRows.map((r,i)=>{
      const comp=r.completion||0;
      const dotCls=comp>=100?'iw-dot-green':comp>=40?'iw-dot-yellow':'iw-dot-grey';
      const complCls=comp>=100?'compl-100':comp>=40?'compl-60':'compl-30';
      const germs=r.germeni&&r.germeni.length?r.germeni.map(g=>g.name).join(', '):(r.organism||'—');
      // 1.0+ J4a (W2) - luna se scrie o data pe serie (primul caz al fiecarei luni in ordinea afisata); seria noua incepe cu o linie.
      // J4e (F1, Fable b63f736): doar cand lista e sortata dupa luna; pe orice alta sortare luna se scrie pe fiecare rand, ca pana la J4a
      // (sortata dupa germen, „o data pe serie” lasa luna pe 24 de randuri din 39, la intamplare).
      const _bySeries=_iaamSort.col==='month';
      const moFirst=!_bySeries||i===0||_ipRows[i-1].month!==r.month;
      return '<tr'+(_bySeries&&moFirst&&i>0?' class="iaam-mo-first"':'')+'><td><span class="iw-nav-dot iaam-dot '+dotCls+'"></span></td>'+
        '<td class="iaam-mo">'+(moFirst?(MO[r.month-1]||'?'):'')+'</td>'+
        '<td class="iaam-reg">'+esc(r.reg_number||'—')+'</td>'+
        '<td><strong>'+esc(rSec(r.section))+'</strong><br><span class="iaam-sub iaam-cat" title="'+esc(rInf(r.iaam_category||r.infection_type))+'">'+esc(rInf(r.iaam_category||r.infection_type))+'</span></td>'+
        (_iaShowAttr?'<td class="iaam-attr'+(r.section_attribution&&r.section_attribution!==r.section?' on':'')+'">'+(r.section_attribution&&r.section_attribution!==r.section?esc(rSec(r.section_attribution)):'—')+'</td>':'')+
        '<td><strong>'+esc(germs)+'</strong>'+(r.mdr?' <span class="bdg bdg-r">MDR</span>':'')+'</td>'+
        '<td class="iaam-pat">'+esc(r.patient_initials||r.patient||'—')+(r.fo_number&&dpUseFo()?'<br><span class="iaam-sub">'+(r.fo_number.toUpperCase().startsWith('FO')?'':(isEN?'MR: ':'FO: '))+esc(r.fo_number)+'</span>':'')+'</td>'+
        '<td><span class="compl-badge '+complCls+'">'+esc(comp)+'%</span></td>'+
        // 1.0+ J4a (W2) - „Editeaza” cu text (actiunea de rand); fisa, ancheta, dublarea si stergerea raman iconite
        // 1.2 (paginile incarcate) - pe rand raman „Editeaza” si meniul „Mai mult”: fisa, ancheta, dublarea si stergerea, cu numele
        // scrise (inainte patru iconite fara text); handlerele neschimbate
        '<td class="act"><button class="btn bo bsm iaam-edit" onclick="editIAAM('+_jsArg(r.id)+')">'+(isEN?'Edit':'Editeaza')+'</button>'+
        menuDD(isEN?'More':'Mai mult',[
          {onclick:'genFisaIAAM('+_jsArg(r.id)+')',ico:'clipboard-list',label:(isEN?'HAI case form':'Fisa IAAM')},
          {onclick:'genAnchetaWord('+_jsArg(r.id)+')',ico:'file-text',label:(isEN?'Epidemiological Investigation':'Ancheta Epidemiologica')},
          {onclick:'duplicateIAAM('+_jsArg(r.id)+')',ico:'copy',label:(isEN?'Duplicate':'Duplica'),title:(isEN?'Duplicate — copies section, doctor, origin; clears patient data':'Duplica — copiaza sectia, doctorul, originea; sterge datele pacient')},
          {onclick:'delRec(\'iaam\','+_jsArg(r.id)+')',ico:'trash-2',label:(isEN?'Delete':'Sterge')}],{v:'bo'})+'</td></tr>';
    }).join('')+
    '</tbody></table>'+_ipPag)+
  '</div></div>';
  el.innerHTML=h;
  plcMount('iaam-play');
}

// ═══ IAAM WIZARD FUNCTIONS ═══
function _arrLen(v){return Array.isArray(v)&&v.length>0}
function calcIaamCompletion(d){
  const checks=[
    [!!(d.patient_initials&&d.date_of_birth&&d.sex&&d.month), !!(d.patient_initials||d.date_of_birth||d.sex)],
    [!!(d.section&&d.date_admission), !!(d.section||d.date_admission||d.doctor)],
    [!!(d.iaam_category&&d.detection), !!(d.iaam_category||d.detection||d.date_confirmed)],
    [!!((d.germeni&&d.germeni.length>0)||(d.organism)), !!((d.germeni&&d.germeni.length>0)||d.organism)],
    [!!(d.risk_factors&&d.risk_factors.length>0), !!(d.risk_factors&&d.risk_factors.length>0)],
    [!!(d.no_antibiotic||(d.antibiotics&&d.antibiotics.length>0)), !!(d.no_antibiotic||(d.antibiotics&&d.antibiotics.length>0))],
    [!!(d.clinical_history), !!(d.clinical_history||(d.comorbidities&&d.comorbidities.length>0)||d.procedures)],
    [!!(d.no_contacts||_arrLen(d.contacts)||(typeof d.contacts==='string'&&d.contacts&&d.contacts!=='Fara contacti de salon')), !!(d.no_contacts||_arrLen(d.contacts)||(typeof d.contacts==='string'&&d.contacts)||d.outbreak==='da')],
    [!!(d.isolation!==undefined&&d.precautions||(d.measures&&d.measures.length>0)), !!(d.isolation!==undefined||d.precautions||d.ppe_used||d.terminal_cleaning||d.biocide_used||d.retraining||d.measures&&d.measures.length>0||d.suspected_source)],
    [!!(d.status_externare&&d.origin), !!(d.status_externare||d.origin||d.classification||d.conclusions)]
  ];
  const sections=checks.map(([full,partial])=>full?'green':partial?'yellow':'grey');
  const filled=sections.filter(s=>s==='green').length;
  const partial=sections.filter(s=>s==='yellow').length;
  const total=Math.round(filled*10+partial*5);
  return {total:Math.min(total,100),sections};
}

function renderIaamNav(){
  const isEN=CFG.lang==='en';
  const comp=calcIaamCompletion(_iaamDraft);
  const nav=document.getElementById('iw-nav');if(!nav)return;
  let h='';
  // 1.0+ J4b (W4, hotararea userului 3, DESIGN_SISTEM_J §12) - lista pasilor cu starea de azi (calcIaamCompletion, neschimbata): forma spune
  // starea (complet = cerc plin cu bifa, partial = jumatate, necompletat = gol; title cu cuvantul), pasul curent e marcat (aria-current),
  // pasii fara req au „optional”.
  const _stW={green:isEN?'Complete':'Complet',yellow:isEN?'Partial':'Partial',grey:isEN?'Not filled in':'Necompletat'};
  IAAM_SECTIONS.forEach((sec,i)=>{
    const dot=comp.sections[i];
    const name=isEN?sec.nameEN:sec.name;
    h+='<div class="iw-nav-item'+(i===_iaamStep?' active':'')+'"'+(i===_iaamStep?' aria-current="step"':'')+' onclick="iaamNavTo('+i+')">'+
      '<span class="iw-nav-num">'+(i+1)+'</span>'+
      '<span class="iw-nav-txt">'+esc(name)+(sec.req?'':'<span class="iw-nav-opt">'+(isEN?'optional':'optional')+'</span>')+'</span>'+
      '<span class="iw-st iw-st-'+dot+'" title="'+_stW[dot]+'" aria-label="'+_stW[dot]+'"></span></div>';
  });
  h+='<div class="iw-nav-pct">'+
    (isEN?'Completion':'Completare')+': <strong>'+comp.total+'%</strong></div>';
  nav.innerHTML=h;
}

function renderIaamSection(step){
  const d=_iaamDraft,isEN=CFG.lang==='en';
  const sec=IAAM_SECTIONS[step];
  const hdr=document.getElementById('iw-hdr');
  const content=document.getElementById('iw-content');
  const footer=document.getElementById('iw-footer');
  if(hdr){
    hdr.innerHTML='<h4 class="iaamd-fs14-b700-cneutral-m0">'+(step+1)+'. '+(isEN?sec.nameEN:sec.name)+'</h4>'+
      (sec.req?'<span class="iw-badge-req">'+(isEN?'Required':'Obligatoriu')+'</span>':'<span class="iw-badge-opt">'+(isEN?'Optional':'Optional')+'</span>');
  }
  let h='';
  switch(step){
  case 0: // Patient data
    h='<div id="f-iaam-match-banner"></div>'+
      '<div class="fr"><div class="fg"><label>'+(isEN?'Patient initials</label><input id="f-pinit" value="':T('iaam_contact_initials')+' pacient</label><input id="f-pinit" value="')+esc(d.patient_initials||d.patient||'')+(isEN?'" placeholder="e.g. C.R." maxlength="10" oninput="checkIaamMatch(':'" placeholder="ex: C.R." maxlength="10" oninput="checkIaamMatch(')+_jsArg(_iaamEditId||null)+')"></div>'+
      (isEN?'<div class="fg"><label>Date of birth</label><input type="date" id="f-dob" value="':'<div class="fg"><label>Data nasterii</label><input type="date" id="f-dob" value="')+esc(d.date_of_birth||'')+'" onchange="_iaamSyncAge(this.value);checkIaamMatch('+_jsArg(_iaamEditId||null)+')"></div></div>'+
      // v13.54 - Figura 2 cere varsta in LUNI pentru sugarii sub 1 an. Campul de luni apare doar cand e cazul.
      (isEN?'<div class="fr4"><div class="fg"><label>Age</label><div class="iaamd-dflex-g5-aicenter">':'<div class="fr4"><div class="fg"><label>Varsta</label><div class="iaamd-dflex-g5-aicenter">')+
        '<input type="number" id="f-age" value="'+(d.age||d.age===0?esc(d.age):'')+'" min="0" max="120" class="iaamd-f1" oninput="_iaamToggleMonths()">'+
        (isEN?'<span class="iaamd-fs11-ctxtL">years</span></div>':'<span class="iaamd-fs11-ctxtL">ani</span></div>')+
        '<div id="f-age-mo-wrap" style="display:'+(_iaamNeedsMonths(d)?'flex':'none')+';gap:5px;align-items:center;margin-top:4px">'+
        '<input type="number" id="f-age-mo" value="'+(d.age_months||d.age_months===0?esc(d.age_months):'')+'" min="0" max="11" class="iaamd-f1" placeholder="0-11">'+
        (isEN?'<span class="iaamd-fs11-ctxtL">months</span></div></div>':'<span class="iaamd-fs11-ctxtL">luni</span></div></div>')+
      '<div class="fg"><label>Sex</label><select id="f-sex" onchange="checkIaamMatch('+_jsArg(_iaamEditId||null)+')"><option value="">—</option><option value="M" '+(d.sex==='M'?'selected':'')+'>M</option><option value="F" '+(d.sex==='F'?'selected':'')+'>F</option></select></div>'+
      '<div class="fg"><label>'+T('iaam_mediu')+'</label><select id="f-mediu"><option value="Urban" '+(d.mediu==='Urban'||!d.mediu?'selected':'')+'>'+T('iaam_urban')+'</option><option value="Rural" '+(d.mediu==='Rural'?'selected':'')+'>'+T('iaam_rural')+'</option></select></div>'+
      (isEN?'<div class="fg"><label>Reporting month</label><select id="f-mo">':'<div class="fg"><label>Luna raportarii</label><select id="f-mo">')+moOpts(d.month)+'</select></div>'+
      // v13.95 (G-66) - anul raportarii e editabil, precompletat cu anul din bara (sau al fisei, la editare).
      // Inainte se stampila tacit A.year si un caz din alt an nu se putea declara.
      // v13.95 (G-64) - campul „Domiciliu (oras, strada)" a fost scos: ramane doar mediul urban/rural (GDPR).
      '<div class="fg"><label>'+(CFG.lang==='en'?'Reporting year':'Anul raportarii')+'</label><input type="number" id="f-yr" value="'+(+d.year||A.year)+'" min="2000" max="2100" class="iaamd-w90"></div></div>';
    break;
  case 1: // Hospitalization
    h='<div class="fg"><label>'+(isEN?'Reporting ward':'Sectia raportoare')+'</label><select id="f-sec"><option value="">—</option>'+secOptsGrouped(d.section)+'</select></div>'+
      '<div class="fg"><label>'+(isEN?'Attribution ward (epidemiological)':'Sectia de dobandire (atribuire epidemiologica)')+'</label><select id="f-sec-attr"><option value="">'+(isEN?'— Same as reporting —':'— Identica cu raportoarea —')+'</option>'+secOptsGrouped(d.section_attribution||'')+'</select><small class="iaamd-ctxtL-fs11-dblock-mt2">'+(isEN?'Ward where the infection was acquired. Leave empty if it is the same as the reporting ward.':'Sectia unde s-a dobandit infectia. Lasati gol daca e aceeasi cu raportoarea.')+'</small></div>'+
      (isEN?'<div class="fr"><div class="fg"><label>Registration no. (register)</label><input id="f-regn" value="':'<div class="fr"><div class="fg"><label>Nr. inregistrare (registru)</label><input id="f-regn" value="')+esc(d.reg_number||'')+'" placeholder="optional"></div>'+
      // 0.26 (3) - fara FO campul lipseste; la salvare valoarea veche ramane (case 1 din salvare)
      (dpUseFo()?(isEN?'<div class="fg"><label>Medical record no.</label><input id="f-fon" value="':'<div class="fg"><label>Nr. foaie observatie (FO)</label><input id="f-fon" value="')+esc(d.fo_number||'')+'" placeholder="optional"></div>':'')+'</div>'+
      (isEN?'<div class="fg"><label>Attending physician</label><input id="f-doc" value="':'<div class="fg"><label>Medic curant</label><input id="f-doc" value="')+esc(d.doctor||'')+'"></div>'+
      (isEN?'<div class="fr3"><div class="fg"><label>Admission date</label><input type="date" id="f-dint" value="':'<div class="fr3"><div class="fg"><label>Data internarii</label><input type="date" id="f-dint" value="')+esc(d.date_admission||'')+'" onchange="autoCalcDays()" oninput="autoCalcDays()"></div>'+
      (isEN?'<div class="fg"><label>Discharge date</label><input type="date" id="f-dext" value="':'<div class="fg"><label>Data externarii</label><input type="date" id="f-dext" value="')+esc(d.date_discharge||'')+'" onchange="autoCalcDays()" oninput="autoCalcDays()"></div>'+
      (isEN?'<div class="fg"><label>Length of stay (days)</label><input type="number" id="f-nzi" value="':'<div class="fg"><label>Nr. zile internare</label><input type="number" id="f-nzi" value="')+esc(d.days||'')+'" min="0" class="iaamd-bgbg"><div id="f-days-info" class="iaamd-fs11-ctxtL-mt2">'+(d.date_admission&&d.date_discharge?(isEN?'Calculated automatically: '+calcDays(d.date_admission,d.date_discharge)+' days (editable)':'Calculat automat: '+calcDays(d.date_admission,d.date_discharge)+' zile (editabil)'):'')+'</div></div></div>'+
      // v13.40 - diagnostice structurate: internare (text+cod), externare principal (text+cod), secundare (lista cu cod)
      // v13.44 - textarea (nu input) ca textul lung de diagnostic sa se vada complet (wrap)
      (isEN?'<div class="fr iaamd-aiflexstart"><div class="fg iaamd-f4"><label>Admission diagnosis</label><textarea id="f-dgi" rows="2" class="iaamd-resivertical-ffinherit">':'<div class="fr iaamd-aiflexstart"><div class="fg iaamd-f4"><label>Diagnostic internare</label><textarea id="f-dgi" rows="2" class="iaamd-resivertical-ffinherit">')+esc(d.diag_admission||'')+'</textarea></div>'+
      (isEN?'<div class="fg iaamd-f1"><label>Code</label><input id="f-dgi-cod" value="':'<div class="fg iaamd-f1"><label>Cod</label><input id="f-dgi-cod" value="')+esc(d.diag_admission_code||'')+(isEN?'" placeholder="e.g. M66.5"></div></div>':'" placeholder="ex: M66.5"></div></div>')+
      (isEN?'<div class="fr iaamd-aiflexstart"><div class="fg iaamd-f4"><label>Discharge diagnosis — main</label><textarea id="f-dge" rows="2" class="iaamd-resivertical-ffinherit">':'<div class="fr iaamd-aiflexstart"><div class="fg iaamd-f4"><label>Diagnostic externare — principal</label><textarea id="f-dge" rows="2" class="iaamd-resivertical-ffinherit">')+esc(d.diag_discharge||'')+'</textarea></div>'+
      (isEN?'<div class="fg iaamd-f1"><label>Code</label><input id="f-dge-cod" value="':'<div class="fg iaamd-f1"><label>Cod</label><input id="f-dge-cod" value="')+esc(d.diag_discharge_code||'')+(isEN?'" placeholder="e.g. M66.5"></div></div>':'" placeholder="ex: M66.5"></div></div>')+
      (isEN?'<div class="fg"><label>Secondary diagnoses</label>':'<div class="fg"><label>Diagnostice secundare</label>')+
      (()=>{if(!Array.isArray(_iaamDraft.diag_secondary)){_iaamDraft.diag_secondary=[]}return ''})()+
      '<div id="f-dgsec-list">'+renderDiagSecRows()+'</div>'+
      (isEN?'<button class="btn bo bsm iaamd-mt6" onclick="addDiagSecRow()">+ Add secondary diagnosis</button></div>':'<button class="btn bo bsm iaamd-mt6" onclick="addDiagSecRow()">+ Adauga diagnostic secundar</button></div>')+
      '<div class="fg"><label>'+T('iaam_prev_admissions')+'</label>'+
      (()=>{let pa=d.prev_admissions;if(typeof pa==='string'&&pa){_iaamDraft.prev_admissions=[{hospital:pa,section:'',interval:''}]}else if(!Array.isArray(pa)){_iaamDraft.prev_admissions=[]}return ''})()+
      '<div id="f-prev-list">'+renderPrevAdmRows()+'</div>'+
      '<button class="btn bo bsm iaamd-mt6" onclick="addPrevAdmRow()">'+T('iaam_add_admission')+'</button></div>';
    break;
  case 2: // Infection
    h=(isEN?'<div class="fg"><label>HAI category (ECDC case definitions)</label><select id="f-iaam-cat" onchange="_iaamOnsetRefresh()">':'<div class="fg"><label>Categorie IAAM (Anexa 9 ECDC)</label><select id="f-iaam-cat" onchange="_iaamOnsetRefresh()">')+iaamCatOpts(d.iaam_category||d.infection_type||'')+'</select></div>'+
      // v13.47 - debutul simptomatologiei precede confirmarea de laborator, deci sta primul in rand
      (isEN?'<div class="fr3"><div class="fg"><label>Symptom onset date</label><input type="date" id="f-dsimpt" onchange="_iaamOnsetRefresh()" value="':'<div class="fr3"><div class="fg"><label>Data debut simptomatologie</label><input type="date" id="f-dsimpt" onchange="_iaamOnsetRefresh()" value="')+esc(d.date_symptom_onset||'')+(isEN?'"><small class="iaamd-ctxtL-fs11-dblock-mt2">First day with clinical signs</small></div>':'"><small class="iaamd-ctxtL-fs11-dblock-mt2">Prima zi cu semne clinice</small></div>')+
      (isEN?'<div class="fg"><label>Confirmation date</label><input type="date" id="f-dconf" onchange="_iaamOnsetRefresh()" value="':'<div class="fg"><label>Data confirmarii</label><input type="date" id="f-dconf" onchange="_iaamOnsetRefresh()" value="')+esc(d.date_confirmed||'')+(isEN?'"><small class="iaamd-ctxtL-fs11-dblock-mt2">Laboratory confirmation</small></div>':'"><small class="iaamd-ctxtL-fs11-dblock-mt2">Confirmare laborator</small></div>')+
      (isEN?'<div class="fg"><label>Date reported to IPC team</label><input type="date" id="f-drap" value="':'<div class="fg"><label>Data raportarii '+esc(_team('g'))+'</label><input type="date" id="f-drap" value="')+esc(d.date_reported||todayISO())+(isEN?'"><small class="iaamd-ctxtL-fs11-dblock-mt2">Date the IPC team was notified</small></div></div>':'"><small class="iaamd-ctxtL-fs11-dblock-mt2">Data la care '+esc(_team('n'))+' a fost notificat'+(_teamIsCpiaam()?'':'a')+'</small></div></div>')+
      '<div id="f-onset-warn">'+_iaamOnsetHTML(d.date_admission,d.date_symptom_onset,d.date_confirmed,d.iaam_category||d.infection_type||'')+'</div>'+
      (isEN?'<div class="fg"><label>Infection site</label><input id="f-loc" value="':'<div class="fg"><label>Localizare infectie</label><input id="f-loc" value="')+esc(d.localization||'')+'"></div>'+
      (isEN?'<div class="fg"><label>Description of symptoms</label><textarea id="f-simpt-desc" rows="3" placeholder="Observed signs and symptoms (e.g. fever 38.5C, watery diarrhoea 5 stools/day, purulent wound discharge)">':'<div class="fg"><label>Descriere simptomatologie</label><textarea id="f-simpt-desc" rows="3" placeholder="Semne si simptome observate (ex: febra 38.5C, diaree apoasa 5 scaune/zi, secretie purulenta plaga)">')+esc(d.symptoms||'')+'</textarea></div>'+
      '<div class="fg"><label>'+T('iaam_bulletins')+'</label>'+
      (()=>{if(d.bulletin_nr&&typeof d.bulletin_nr==='string'&&!d.bulletins){_iaamDraft.bulletins=[{nr:d.bulletin_nr,date:''}]}if(!Array.isArray(_iaamDraft.bulletins))_iaamDraft.bulletins=[];return ''})()+
      '<div id="f-bul-list">'+renderBulletinRows()+'</div>'+
      '<button class="btn bo bsm iaamd-mt6" onclick="addBulletinRow()">'+T('iaam_add_bulletin')+'</button></div>'+
      (isEN?'<div class="fr"><div class="fg"><label>Detection method</label><select id="f-dep"><option value="activa" ':'<div class="fr"><div class="fg"><label>Mod depistare</label><select id="f-dep"><option value="activa" ')+(d.detection==='activa'?'selected':'')+(isEN?'>Active (active surveillance)</option><option value="pasiva" ':'>Activa (supraveghere activa)</option><option value="pasiva" ')+(d.detection==='pasiva'?'selected':'')+(isEN?'>Passive (clinical symptoms)</option><option value="pps" ':'>Pasiva (simptomatologie clinica)</option><option value="pps" ')+(d.detection==='pps'?'selected':'')+(isEN?'>Point prevalence survey (PPS)</option><option value="screening" ':'>Studiu de prevalenta (PPS)</option><option value="screening" ')+(d.detection==='screening'?'selected':'')+'>Screening</option></select></div>'+
      (isEN?'<div class="fg"><label>Colonisation / Active infection</label><select id="f-act"><option value="infectie" ':'<div class="fg"><label>Colonizare / Infectie activa</label><select id="f-act"><option value="infectie" ')+(d.active_type!=='colonizare'?'selected':'')+(isEN?'>Active infection</option><option value="colonizare" ':'>Infectie activa</option><option value="colonizare" ')+(d.active_type==='colonizare'?'selected':'')+(isEN?'>Colonisation</option></select></div></div>':'>Colonizare</option></select></div></div>')+
      '<hr class="iaamd-bdnone-bt1_solid_varbrd-m18_0_14">'+
      (isEN?'<div class="fg"><label>Clearance date (negative result)</label><input type="date" id="f-dneg" value="':'<div class="fg"><label>Data negativare</label><input type="date" id="f-dneg" value="')+esc(d.date_negativare||'')+(isEN?'"><small class="iaamd-dblock-mt4-ctxtL-fs11">Optional — date of the negative result confirming microbiological clearance</small></div>':'"><small class="iaamd-dblock-mt4-ctxtL-fs11">Optional — data buletinului negativ care confirma vindecarea microbiologica</small></div>')+
      (isEN?'<div class="fg"><label>Clearance test results</label>':'<div class="fg"><label>Buletine analize negativare</label>')+
      (()=>{if(!Array.isArray(_iaamDraft.bulletins_neg))_iaamDraft.bulletins_neg=[];return ''})()+
      '<div id="f-bulneg-list">'+renderBulletinNegRows()+'</div>'+
      (isEN?'<button class="btn bo bsm iaamd-mt6" onclick="addBulletinNegRow()">+ Add clearance result</button></div>':'<button class="btn bo bsm iaamd-mt6" onclick="addBulletinNegRow()">+ Adauga buletin negativare</button></div>');
    break;
  case 3: // Etiology
    h=(isEN?'<div class="fg"><label>Add organism (ECDC Annex 11)</label>':'<div class="fg"><label>Adauga germen (Anexa 11 ECDC)</label>')+
      (isEN?'<div class="iaamd-posrelative"><input id="f-germ-search" placeholder="Search organism (name or code)..." autocomplete="off" class="iaamd-w100p-mb0" oninput="filterGermeniDropdown(this.value)" onfocus="showGermeniDD()" onblur="hideGermeniDD()">':'<div class="iaamd-posrelative"><input id="f-germ-search" placeholder="Cauta germen (nume sau cod)..." autocomplete="off" class="iaamd-w100p-mb0" oninput="filterGermeniDropdown(this.value)" onfocus="showGermeniDD()" onblur="hideGermeniDD()">')+
      '<div id="f-germ-dd" class="iaamd-posabsolute-left0-righ0-top100p-bg" style="display:none"></div></div>'+
      (isEN?'<div class="iaamd-mt6"><button class="btn bo bsm" onclick="addGermenManual()">+ Add manually (free text)</button></div></div>':'<div class="iaamd-mt6"><button class="btn bo bsm" onclick="addGermenManual()">+ Adauga manual (text liber)</button></div></div>')+
      '<div class="fg"><div id="f-germeni-cards" class="iaamd-dflex-fwwrap-g4">'+renderGermeniCards()+'</div></div>';
    break;
  case 4: // Risk factors
    h=renderRiskSection();
    break;
  case 5: // ATB Treatment
    h='<div class="fg iaamd-mb14"><label class="iaamd-dflex-aicenter-g8-curpointer"><input type="checkbox" id="f-no-atb" '+(d.no_antibiotic?'checked':'')+' onchange="toggleNoAtb(this.checked)" class="iaamd-acceneutral-w16-h16"> <span class="iaamd-fs13-b600">'+(isEN?'No antibiotic treatment':'Fara tratament antibiotic')+'</span></label></div>'+
      '<div id="f-atb-block" style="'+(d.no_antibiotic?'opacity:0.4;pointer-events:none':'')+'">'+
      '<div class="fg"><div class="iaamd-dflex-g6-mb8"><select id="f-atb-sel" class="iaamd-f1">'+atbOpts()+'</select><select id="f-atb-route" class="iaamd-w130">'+ATB_ROUTES.map(r=>'<option value="'+r.v+'">'+r.n+'</option>').join('')+(isEN?'</select><button class="btn bo bsm" onclick="addIaamAtb()">+ Add</button></div>':'</select><button class="btn bo bsm" onclick="addIaamAtb()">+ Adauga</button></div>')+
      '<div id="f-atb-rows">'+renderAtbRows()+'</div></div></div>';
    break;
  case 6: // Clinical history
    h=(isEN?'<div class="fg"><label>Clinical history (narrative)</label><textarea id="f-hist" rows="4">':'<div class="fg"><label>Istoric clinic (narativ)</label><textarea id="f-hist" rows="4">')+esc(d.clinical_history||'')+'</textarea></div>'+
      '<div class="fg"><label>'+T('iaam_comorbidities')+'</label>'+renderComorbSection()+'</div>'+
      // v13.41 - proceduri/interventii ca lista cu data interventiei + buton de adaugat mai multe
      '<div class="fg"><label>'+T('iaam_procedures_label')+'</label>'+
      (()=>{var pl=_iaamDraft.procedures_list;if(!Array.isArray(pl)){if(typeof d.procedures==='string'&&d.procedures.trim()){_iaamDraft.procedures_list=[{proc:d.procedures.trim(),date:''}]}else{_iaamDraft.procedures_list=[]}}return ''})()+
      '<div id="f-proc-list">'+renderProcRows()+'</div>'+
      '<button class="btn bo bsm iaamd-mt6" onclick="addProcRow()">+ '+(isEN?'Add procedure':'Adauga procedura / interventie')+'</button></div>'+
      '<div class="fg"><label>'+T('iaam_invasive_devices')+'</label>'+renderDevicesSection()+'</div>'+
      // v14.1 (decizia 7) - „Data aplicarii dispozitivului medical / interventiei chirurgicale” din Figura 2 era citita din
      // `date_device`, pe care nu-l scria nimeni. Goala: fisa ia data primei proceduri datate (iaamDeviceDate). [CPIAAM 14.12]
      '<div class="fg iaamd-xw260"><label>'+(isEN?'Device insertion / surgery date':'Data aplicarii dispozitivului / interventiei')+'</label><input type="date" id="f-dev-date" value="'+esc(d.date_device||'')+'"></div>';
    break;
  case 7: // Contacts & outbreak
    {let cArr=d.contacts;if(typeof cArr==='string')cArr=cArr&&cArr!=='Fara contacti de salon'?[{initials:cArr,fo:'',interval:'',room:''}]:[];
    if(!Array.isArray(cArr))cArr=[];_iaamDraft.contacts=cArr;
    h='<div class="fg"><label class="iaamd-dflex-aicenter-g8-curpointer-mb8"><input type="checkbox" id="f-no-contacts" '+(d.no_contacts?'checked':'')+(isEN?' onchange="toggleNoContacts(this.checked)" class="iaamd-acceinfo-w16-h16"> <span class="iaamd-fs13-b600">No room contacts / Not applicable</span></label></div>':' onchange="toggleNoContacts(this.checked)" class="iaamd-acceinfo-w16-h16"> <span class="iaamd-fs13-b600">Nu sunt contacti de salon / Nu se aplica</span></label></div>')+
      '<div id="f-contacts-block" style="'+(d.no_contacts?'opacity:0.4;pointer-events:none':'')+'">'+
      '<div class="fg"><label>'+T('iaam_contacts_add')+'</label><div id="f-contacts-list">'+renderContactRows()+'</div>'+
      '<button class="btn bo bsm iaamd-mt6" onclick="addContactRow()">+ '+T('iaam_contacts_add')+'</button></div>'+
      // v14.1 (decizia 7) - „Atitudine” fata de contacti, din Figura 2; era citita din `attitude`, nescris de nimeni. [CPIAAM 14.12]
      '<div class="fg"><label>'+(isEN?'Action taken for contacts':'Atitudine fata de contacti')+'</label><input id="f-attitude" value="'+esc(d.attitude||'')+'" placeholder="'+(isEN?'e.g. screening, cohorting, surveillance':'ex. screening, cohortare, supraveghere')+'"></div></div>'+
      (isEN?'<div class="fg"><label>Part of an outbreak?</label><select id="f-foc"><option value="nu" ':'<div class="fg"><label>Face parte din focar?</label><select id="f-foc"><option value="nu" ')+(d.outbreak!=='da'?'selected':'')+(isEN?'>NO</option><option value="da" ':'>NU</option><option value="da" ')+(d.outbreak==='da'?'selected':'')+(isEN?'>YES</option></select></div>':'>DA</option></select></div>')+
      (isEN?'<div class="fg"><label>Outbreak details (if YES)</label><textarea id="f-foc-det" rows="2">':'<div class="fg"><label>Detalii focar (daca DA)</label><textarea id="f-foc-det" rows="2">')+esc(d.outbreak_details||'')+'</textarea></div>';}
    break;
  case 8: // Measures & causality
    {var bioProds=(CFG.biocide_products||[]).map(function(p){return '<option value="'+esc(p.name||p.id)+'">'+esc(p.name||p.id)+'</option>'}).join('');
    // v13.42 - migration biocide_used (string vechi) -> biocides_used (array) + biocide_conform_po
    if(!Array.isArray(_iaamDraft.biocides_used)){
      var _bu=d.biocide_used;
      if(_bu==='Conform PO intern'){_iaamDraft.biocides_used=[];if(d.biocide_conform_po===undefined)_iaamDraft.biocide_conform_po=true}
      else if(_bu&&_bu!=='Altul'){_iaamDraft.biocides_used=[_bu]}
      else{_iaamDraft.biocides_used=[]}
    }
    h='<div class="iaamd-dgrid-grid1fr_1fr-g12">'+
      (isEN?'<div class="fg"><label>Patient isolation</label><div class="iaamd-mt4"><label class="iaamd-curpointer-dflex-aicenter-g6"><input type="checkbox" id="f-izolare" ':'<div class="fg"><label>Izolare pacient</label><div class="iaamd-mt4"><label class="iaamd-curpointer-dflex-aicenter-g6"><input type="checkbox" id="f-izolare" ')+(d.isolation?'checked':'')+(isEN?' class="iaamd-acceinfo-w16-h16"> YES — patient isolated</label></div></div>':' class="iaamd-acceinfo-w16-h16"> DA — pacient izolat</label></div></div>')+
      (isEN?'<div class="fg"><label>Precautions implemented</label><select id="f-precautiuni"><option value="">— select —</option><option value="Standard"':'<div class="fg"><label>Precautiuni implementate</label><select id="f-precautiuni"><option value="">— selecteaza —</option><option value="Standard"')+(d.precautions==='Standard'?' selected':'')+'>Standard</option><option value="Contact"'+((d.precautions==='Contact'||d.precautions==='Precautiuni de contact')?' selected':'')+(isEN?'>Contact precautions</option><option value="Aeriene"':'>Precautiuni de contact</option><option value="Aeriene"')+((d.precautions==='Aeriene'||d.precautions==='Precautiuni aeriene')?' selected':'')+(isEN?'>Airborne precautions</option><option value="Picatura"':'>Precautiuni aeriene</option><option value="Picatura"')+((d.precautions==='Picatura'||d.precautions==='Precautiuni de picatura')?' selected':'')+(isEN?'>Droplet precautions</option><option value="Contact+Aeriene"':'>Precautiuni de picatura</option><option value="Contact+Aeriene"')+((d.precautions==='Contact+Aeriene'||d.precautions==='Contact + Aeriene')?' selected':'')+(isEN?'>Contact + Airborne</option><option value="Contact+Picatura"':'>Contact + Aeriene</option><option value="Contact+Picatura"')+((d.precautions==='Contact+Picatura'||d.precautions==='Contact + Picatura')?' selected':'')+(isEN?'>Contact + Droplet</option></select></div>':'>Contact + Picatura</option></select></div>')+
      (isEN?'<div class="fg"><label>PPE used</label><div class="iaamd-mt4"><label class="iaamd-curpointer-dflex-aicenter-g6"><input type="checkbox" id="f-epp" ':'<div class="fg"><label>Echipamente protectie utilizate</label><div class="iaamd-mt4"><label class="iaamd-curpointer-dflex-aicenter-g6"><input type="checkbox" id="f-epp" ')+(d.ppe_used?'checked':'')+(isEN?' class="iaamd-acceinfo-w16-h16"> YES</label></div></div>':' class="iaamd-acceinfo-w16-h16"> DA</label></div></div>')+
      (isEN?'<div class="fg"><label>Terminal cleaning performed</label><div class="iaamd-mt4"><label class="iaamd-curpointer-dflex-aicenter-g6"><input type="checkbox" id="f-curatenie" ':'<div class="fg"><label>Curatenie terminala efectuata</label><div class="iaamd-mt4"><label class="iaamd-curpointer-dflex-aicenter-g6"><input type="checkbox" id="f-curatenie" ')+(d.terminal_cleaning?'checked':'')+(isEN?' class="iaamd-acceinfo-w16-h16"> YES</label></div></div>':' class="iaamd-acceinfo-w16-h16"> DA</label></div></div>')+
      (isEN?'<div class="fg"><label>Staff retraining</label><select id="f-reinstruire"><option value="">— select —</option><option value="Nu este necesara"'+(d.retraining==='Nu este necesara'?' selected':'')+'>Not required</option><option value="Da - efectuata"'+(d.retraining==='Da - efectuata'?' selected':'')+'>Yes - done</option><option value="Da - programata"'+(d.retraining==='Da - programata'?' selected':'')+'>Yes - scheduled</option></select></div>':'<div class="fg"><label>Reinstruire personal</label><select id="f-reinstruire"><option value="">— selecteaza —</option><option'+(d.retraining==='Nu este necesara'?' selected':'')+'>Nu este necesara</option><option'+(d.retraining==='Da - efectuata'?' selected':'')+'>Da - efectuata</option><option'+(d.retraining==='Da - programata'?' selected':'')+'>Da - programata</option></select></div>')+
    '</div>'+
    // v13.42 - Biocide utilizate: checkbox Conform PO (+ denumire PO) + lista de biocide (poti adauga mai multe)
    (isEN?'<div class="fg iaamd-mt12-p12-bgbg-bd1_solid_varbrd-r8"><label class="iaamd-b700">Biocides used</label>':'<div class="fg iaamd-mt12-p12-bgbg-bd1_solid_varbrd-r8"><label class="iaamd-b700">Biocide utilizate</label>')+
      '<label class="iaamd-dflex-aicenter-g8-curpointer-m8_0"><input type="checkbox" id="f-bio-po" '+(d.biocide_conform_po?'checked':'')+(isEN?' onchange="toggleBioPo(this.checked)" class="iaamd-acceinfo-w16-h16"> <span class="iaamd-b600">Per internal SOP</span> <span class="iaamd-fs11-ctxtL">(standard operating procedure — no need to select the biocide manually)</span></label>':' onchange="toggleBioPo(this.checked)" class="iaamd-acceinfo-w16-h16"> <span class="iaamd-b600">Conform PO intern</span> <span class="iaamd-fs11-ctxtL">(procedura operationala — nu mai e nevoie sa selectezi biocidul manual)</span></label>')+
      '<div id="f-bio-po-name-wrap" style="'+(d.biocide_conform_po?'':'display:none')+';margin-bottom:10px"><input id="f-bio-po-name" value="'+esc(d.biocide_po_name||'')+(isEN?'" placeholder="SOP name (e.g. SOP 1, SOP 2, SOP-IPC-04)"></div>':'" placeholder="Denumire PO (ex: PO 1, PO 2'+(cpv('team.fileTag')?', PO-'+esc(cpv('team.fileTag'))+'-04':'')+')"></div>')+
      (isEN?'<div class="iaamd-fs11-ctxtL-mb4">Specific biocides (optional — you can add several):</div>':'<div class="iaamd-fs11-ctxtL-mb4">Biocide specifice (optional — poti adauga mai multe):</div>')+
      (isEN?'<div class="iaamd-dflex-g6-mb8"><select id="f-bio-sel" class="iaamd-f1"><option value="">— select biocide —</option>':'<div class="iaamd-dflex-g6-mb8"><select id="f-bio-sel" class="iaamd-f1"><option value="">— selecteaza biocid —</option>')+bioProds+(isEN?'<option value="Altul">Other</option></select><button class="btn bo bsm" onclick="addBiocideUsed()">+ Add</button></div>':'<option value="Altul">Altul</option></select><button class="btn bo bsm" onclick="addBiocideUsed()">+ Adauga</button></div>')+
      '<div id="f-bio-list">'+renderBiocideUsedRows()+'</div>'+
    '</div>'+
    (isEN?'<div class="fg iaamd-mt12"><label>Suspected source</label><textarea id="f-src" rows="2">':'<div class="fg iaamd-mt12"><label>Sursa suspectata</label><textarea id="f-src" rows="2">')+esc(d.suspected_source||'')+'</textarea></div>'+
    (isEN?'<div class="fg"><label>Other control measures (optional)</label><textarea id="f-ms" rows="2">':'<div class="fg"><label>Alte masuri de control (optional)</label><textarea id="f-ms" rows="2">')+esc((d.measures||[]).join('\n'))+'</textarea></div>';}
    break;
  case 9: // Discharge & classification
    h=(isEN?'<div class="fg"><label>Status at discharge</label><select id="f-status-ext" onchange="toggleDecesFields()"><option value="">—</option><option value="Vindecat" '+(d.status_externare==='Vindecat'?'selected':'')+'>Cured</option><option value="Ameliorat" '+(d.status_externare==='Ameliorat'?'selected':'')+'>Improved</option><option value="Transferat" '+(d.status_externare==='Transferat'?'selected':'')+'>Transferred</option><option value="Decedat" '+(d.status_externare==='Decedat'?'selected':'')+'>Deceased</option></select></div>':'<div class="fg"><label>Status la externare</label><select id="f-status-ext" onchange="toggleDecesFields()"><option value="">—</option><option '+(d.status_externare==='Vindecat'?'selected':'')+'>Vindecat</option><option '+(d.status_externare==='Ameliorat'?'selected':'')+'>Ameliorat</option><option '+(d.status_externare==='Transferat'?'selected':'')+'>Transferat</option><option '+(d.status_externare==='Decedat'?'selected':'')+'>Decedat</option></select></div>')+
      '<div class="fr"><div class="fg" id="f-deces-wrap" style="'+(d.status_externare==='Decedat'?'':'display:none')+(isEN?'"><label>Date of death</label><input type="date" id="f-deces-date" value="':'"><label>Data decesului</label><input type="date" id="f-deces-date" value="')+esc(d.date_deces||'')+'"></div></div>'+
      '<div id="f-cauza-deces-wrap" style="'+(d.status_externare==='Decedat'?'':'display:none')+(isEN?'"><div class="fg"><label>Cause of death</label><div class="iaamd-dflex-fwwrap-g10-mt4">':'"><div class="fg"><label>Cauza decesului</label><div class="iaamd-dflex-fwwrap-g10-mt4">')+
      '<label><input type="radio" name="f-cauza-deces" value="IAAM" '+(d.cauza_deces==='IAAM'?'checked':'')+(isEN?' class="iaamd-accealarm"> HAI</label>':' class="iaamd-accealarm"> IAAM</label>')+
      '<label><input type="radio" name="f-cauza-deces" value="Posibil IAAM" '+(d.cauza_deces==='Posibil IAAM'?'checked':'')+(isEN?' class="iaamd-accewarn"> Possibly caused by HAI</label>':' class="iaamd-accewarn"> Posibil cauzata de IAAM</label>')+
      '<label><input type="radio" name="f-cauza-deces" value="Fara legatura" '+(!d.cauza_deces||d.cauza_deces==='Fara legatura'?'checked':'')+(isEN?' class="iaamd-acceok"> Unrelated to HAI</label>':' class="iaamd-acceok"> Fara legatura cu IAAM</label>')+
      '<label><input type="radio" name="f-cauza-deces" value="Necunoscut" '+(d.cauza_deces==='Necunoscut'?'checked':'')+(isEN?' class="iaamd-accetxtL"> Unknown</label></div></div></div>':' class="iaamd-accetxtL"> Necunoscut</label></div></div></div>')+
      (isEN?'<div class="fg"><label>Origin of infection</label><select id="f-orig"><option value="">—</option>':'<div class="fg"><label>Originea infectiei</label><select id="f-orig"><option value="">—</option>')+optsO(originLabels(isEN),d.origin)+'</select></div>'+
      // v13.48 - clasificarea finala devine dropdown (metodologia cere colonizare/infectie/INFIRMAT).
      // Pre-completata din "Colonizare / Infectie activa" (pas 3), dar modificabila — evaluarea se poate schimba.
      // Textul liber introdus in versiunile anterioare NU se pierde: migreaza in "Observatii clasificare".
      (()=>{
        var enums=['colonizare','infectie','infirmat'];
        var isEnum=enums.indexOf(d.classification)>=0;
        var cur=isEnum?d.classification:(d.active_type==='colonizare'?'colonizare':'infectie');
        var note=isEnum?(d.classification_note||''):((d.classification||'').trim()||d.classification_note||'');
        var lbl={colonizare:isEN?'Colonisation':'Colonizare',infectie:isEN?'Confirmed infection (HAI)':'Infectie confirmata (IAAM)',infirmat:isEN?'Ruled out (not HAI)':'Infirmat (nu este IAAM)'};
        var opts=enums.map(function(e){return '<option value="'+e+'"'+(cur===e?' selected':'')+'>'+lbl[e]+'</option>'}).join('');
        return (isEN?'<div class="fg"><label>Final classification</label><select id="f-class">':'<div class="fg"><label>Clasificare finala</label><select id="f-class">')+opts+'</select>'+
          (isEN?'<small class="iaamd-dblock-mt4-ctxtL-fs11">Pre-filled from step 3. Choose <strong>Ruled out</strong> if the investigation excluded HAI.</small></div>':'<small class="iaamd-dblock-mt4-ctxtL-fs11">Pre-completat din pasul 3. Alege <strong>Infirmat</strong> daca ancheta a exclus IAAM.</small></div>')+
          (isEN?'<div class="fg"><label>Classification notes</label><textarea id="f-class-note" rows="2" placeholder="Reasoning for the classification (especially for ruled-out cases)">':'<div class="fg"><label>Observatii clasificare</label><textarea id="f-class-note" rows="2" placeholder="Motivarea clasificarii (mai ales pentru cazurile infirmate)">')+esc(note)+'</textarea>'+
          (!isEnum&&note?(isEN?'<small class="iaamd-dblock-mt4-cwarnink-fs11">Text taken automatically from the old "Final classification" field — check it and choose the correct value from the list above.</small>':'<small class="iaamd-dblock-mt4-cwarnink-fs11">Text preluat automat din vechiul camp „Clasificare finala" — verifica si alege valoarea corecta din lista de sus.</small>'):'')+'</div>';
      })()+
      (isEN?'<div class="fg"><label>Conclusions and recommendations ':'<div class="fg"><label>Concluzii si recomandari ')+'<button type="button" class="btn bo bsm iaamd-ml8" onclick="aplicaSchitaConcluzii()">'+(isEN?'Compose draft':'Compune o schita')+'</button>'+'</label><textarea id="f-concl" rows="5" placeholder="'+(isEN?'Do not repeat the measures and the source (step 9). Write: why it is a healthcare-associated infection, what effect the measures had, what is recommended from now on — with a responsible person and a deadline.':'Nu relua masurile si sursa (sunt la pasul 9). Scrie: de ce e IAAM, ce efect au avut masurile, ce se recomanda de acum — cu responsabil si termen.')+'">'+esc(d.conclusions||'')+'</textarea></div>'+
      // v13.54 - Figura 2 din noul OMS cere validarea fisei de catre seful SPIAAM/CPIAAM (nume + data).
      // Fisa e completata de medicul curant; validarea e un act distinct, de aceea sta separat vizual.
      '<div class="fg iaamd-mt14-p12-bgbg-bd1_solid_varbrd-r8">'+
        (isEN?'<label class="iaamd-b700">IPC team validation</label>':'<label class="iaamd-b700">Validare '+esc(_team('s'))+'</label>')+
        (isEN?'<div class="iaamd-fs11-ctxtL-m4_0_8">The case form is completed by the attending physician and <strong>validated by the head of the IPC team</strong>. It appears on the form generated in Word.</div>':'<div class="iaamd-fs11-ctxtL-m4_0_8">Fisa de caz se completeaza de medicul curant si se <strong>valideaza de seful '+(_teamIsCpiaam()?'SPIAAM/CPIAAM':esc(_team('g')))+'</strong>. Apare pe fisa generata in Word.</div>')+
        (isEN?'<div class="fr"><div class="fg"><label>Validated by</label><select id="f-valid-by"><option value="">— not validated —</option>':'<div class="fr"><div class="fg"><label>Validat de</label><select id="f-valid-by"><option value="">— nevalidat —</option>')+
          (CFG.personnel||[]).map(function(p){return '<option value="'+esc(p.name)+'"'+(d.validated_by===p.name?' selected':'')+'>'+esc(p.name)+(p.title?' ('+esc(p.title)+')':'')+'</option>'}).join('')+
        '</select></div>'+
        (isEN?'<div class="fg"><label>Validation date</label><input type="date" id="f-valid-date" value="':'<div class="fg"><label>Data validarii</label><input type="date" id="f-valid-date" value="')+esc(d.validated_date||'')+'"></div></div>'+
      '</div>';
    break;
  }
  if(content)content.innerHTML=h;
  // Footer
  if(footer){
    const isEN=CFG.lang==='en';
    // 1.0+ J4b (W4) - bara de jos: „Inapoi: <pasul>”, „Salveaza si inchide”, „Urmatorul: <pasul>”. „Urmatorul” e singurul buton plin; la ultimul
    // pas „Salveaza si inchide” e cel plin. Fara logica noua: saveIAAM strange toate pasii, salveaza si inchide de la orice pas, ca pana acum.
    const _sn=function(k){var x=IAAM_SECTIONS[k];return x?esc(isEN?x.nameEN:x.name):''};
    let f='<div class="iw-f-l">';
    if(step>0)f+='<button class="btn bo" onclick="iaamNavTo('+(_iaamStep-1)+')">&larr; '+(isEN?'Previous':'Inapoi')+': '+_sn(_iaamStep-1)+'</button>';
    f+='</div><div class="iw-f-r">';
    if(_iaamEditId)f+='<button class="btn bo" onclick="genFisaIAAM('+_jsArg(_iaamEditId)+(isEN?')">'+ico('clipboard-list')+'Form</button><button class="btn bo" onclick="genAnchetaWord(':')">'+ico('clipboard-list')+'Fisa</button><button class="btn bo" onclick="genAnchetaWord(')+_jsArg(_iaamEditId)+(isEN?')">'+ico('file-text')+'Investigation</button>':')">'+ico('file-text')+'Ancheta</button>');
    f+='<button class="btn '+(step<9?'bo':'bp')+'" onclick="saveIAAM()">'+ico('save')+(isEN?'Save and close':'Salveaza si inchide')+'</button>';
    if(step<9)f+='<button class="btn bp" onclick="iaamNavTo('+(_iaamStep+1)+')">'+(isEN?'Next':'Urmatorul')+': '+_sn(_iaamStep+1)+' &rarr;</button>';
    f+='</div>';
    footer.innerHTML=f;
  }
  // Post-render hooks
  setTimeout(()=>{
    if(step===0){addDatePreview('f-dob');checkIaamMatch(_iaamEditId)}
    if(step===1){addDatePreview('f-dint');addDatePreview('f-dext');addDatePreview('f-deces-date')}
    if(step===2){addDatePreview('f-dsimpt');addDatePreview('f-dconf')}
    if(step===9)addDatePreview('f-deces-date');
    attachDirtyTracking();
  },50);
}

function collectIaamSection(step){
  const d=_iaamDraft;
  // v() reads from DOM only if element exists; returns null if not in DOM (step not visible)
  const _el=id=>document.getElementById(id);
  const v=id=>{const el=_el(id);return el?el.value:null};
  // vd() reads value or keeps existing draft value (safe for non-visible steps)
  const vd=(id,existing)=>{const val=v(id);return val!==null?val:existing};
  switch(step){
  case 0:
    if(!_el('f-pinit'))break;// step not visible, skip
    d.patient_initials=v('f-pinit').trim();d.patient=d.patient_initials;
    // v13.54 - age poate fi legitim 0 (sugar), deci NU folosesc ||null care l-ar sterge
    d.date_of_birth=v('f-dob');
    d.age=(v('f-age')===''?null:+v('f-age'));
    d.age_months=(_el('f-age-mo')&&v('f-age-mo')!==''&&String(d.age)==='0')?+v('f-age-mo'):null;
    d.sex=v('f-sex');
    d.mediu=v('f-mediu')||'Urban';
    d.month=+v('f-mo');
    d.year=+v('f-yr')||+d.year||A.year;   // v13.95 (G-66) anul raportarii din formular
    delete d.domiciliu;                    // v13.95 (G-64) adresa nu se mai stocheaza; doar urban/rural
    break;
  case 1:
    if(!_el('f-sec'))break;
    d.section=v('f-sec');d.section_attribution=v('f-sec-attr')||'';d.reg_number=v('f-regn').trim();if(_el('f-fon'))d.fo_number=v('f-fon').trim();
    d.doctor=v('f-doc').trim();d.date_admission=v('f-dint');d.date_discharge=v('f-dext');
    d.days=+v('f-nzi')||null;d.diag_admission=v('f-dgi').trim();d.diag_discharge=v('f-dge').trim();
    // v13.40 - coduri diagnostic + diagnostice secundare (array deja in _iaamDraft via oninput)
    d.diag_admission_code=(_el('f-dgi-cod')?v('f-dgi-cod').trim():(d.diag_admission_code||''));
    d.diag_discharge_code=(_el('f-dge-cod')?v('f-dge-cod').trim():(d.diag_discharge_code||''));
    if(Array.isArray(d.diag_secondary))d.diag_secondary=d.diag_secondary.filter(x=>x&&((x.diag||'').trim()||(x.code||'').trim()));
    break;
  case 2:
    if(!_el('f-iaam-cat'))break;
    d.iaam_category=v('f-iaam-cat');d.infection_type=v('f-iaam-cat');
    d.date_confirmed=v('f-dconf');d.date_reported=v('f-drap');d.localization=v('f-loc').trim();
    // v13.47 - simptomatologie
    d.date_symptom_onset=v('f-dsimpt');d.symptoms=(_el('f-simpt-desc')?v('f-simpt-desc').trim():(d.symptoms||''));
    d.bulletin_nr=(d.bulletins||[]).map(b=>b.nr).filter(Boolean).join(', ');
    d.detection=v('f-dep');d.active_type=v('f-act');
    d.date_negativare=v('f-dneg');
    break;
  case 3:
    // germeni/atb arrays are always synced from live arrays in saveIAAM
    d.germeni=JSON.parse(JSON.stringify(_iaamGermeni));
    d.organism=_iaamGermeni.length>0?_iaamGermeni.map(g=>g.name).join(', '):'';
    d.mdr=_iaamGermeni.some(g=>g.mdr&&g.mdr!=='Nu');
    break;
  case 4:
    // risk_factors collected via toggle/add/remove handlers — already in _iaamDraft
    break;
  case 5:
    if(_el('f-no-atb'))d.no_antibiotic=!!_el('f-no-atb').checked;
    d.antibiotics=JSON.parse(JSON.stringify(_iaamAtb));
    d.prev_antibiotics=_iaamAtb.map(a=>a.name).join(', ');
    break;
  case 6:
    if(!_el('f-hist'))break;
    d.clinical_history=v('f-hist').trim();
    // comorbidities collected via toggle/add/remove handlers — already in _iaamDraft
    // v13.41 - proceduri din lista (filtrate de randuri goale) + string backward-compat pentru rapoarte
    d.procedures_list=Array.isArray(_iaamDraft.procedures_list)?_iaamDraft.procedures_list.filter(p=>p&&((p.proc||'').trim()||(p.date||''))):[];
    d.procedures=d.procedures_list.map(p=>(p.proc||'').trim()+(p.date?' ('+fmtDate(p.date)+')':'')).filter(Boolean).join('; ');
    if(_el('f-dev-date'))d.date_device=v('f-dev-date');   // v14.1
    break;
  case 7:
    if(!_el('f-foc'))break;
    d.no_contacts=_el('f-no-contacts')?_el('f-no-contacts').checked:false;
    if(!d.no_contacts)collectContactRows();
    d.outbreak=v('f-foc');d.outbreak_details=v('f-foc-det').trim();
    if(_el('f-attitude'))d.attitude=v('f-attitude').trim();   // v14.1
    break;
  case 8:
    if(!_el('f-izolare'))break;
    d.isolation=_el('f-izolare').checked;d.precautions=v('f-precautiuni');d.ppe_used=_el('f-epp').checked;
    d.terminal_cleaning=_el('f-curatenie').checked;d.retraining=v('f-reinstruire');
    // v13.42 - biocide: conform PO (+denumire) + lista biocide; string backward-compat
    d.biocide_conform_po=_el('f-bio-po')?_el('f-bio-po').checked:false;
    d.biocide_po_name=(_el('f-bio-po-name')?v('f-bio-po-name').trim():'');
    d.biocides_used=Array.isArray(_iaamDraft.biocides_used)?_iaamDraft.biocides_used.slice():[];
    // v0.16 - textul de rezerva din rapoarte se scrie in limba interfetei (in romana, neschimbat)
    d.biocide_used=[(d.biocide_conform_po?((CFG.lang==='en'?'As per internal SOP':'Conform PO intern')+(d.biocide_po_name?' ('+d.biocide_po_name+')':'')):''),d.biocides_used.join('; ')].filter(Boolean).join('; ');
    d.suspected_source=v('f-src').trim();d.measures=v('f-ms').split('\n').map(s=>s.trim()).filter(Boolean);
    break;
  case 9:
    if(!_el('f-status-ext'))break;
    d.status_externare=v('f-status-ext');
    d.date_deces=v('f-status-ext')==='Decedat'?v('f-deces-date'):'';
    var cd=document.querySelector('input[name="f-cauza-deces"]:checked');
    d.cauza_deces=v('f-status-ext')==='Decedat'&&cd?cd.value:'';
    // v13.48 - classification e acum enum (colonizare|infectie|infirmat); textul liber trece in classification_note
    d.origin=v('f-orig');d.classification=v('f-class');d.conclusions=v('f-concl').trim();
    d.classification_note=(_el('f-class-note')?v('f-class-note').trim():(d.classification_note||''));
    // v13.54 - validarea fisei de seful SPIAAM/CPIAAM
    d.validated_by=(_el('f-valid-by')?v('f-valid-by'):(d.validated_by||''));
    d.validated_date=(_el('f-valid-date')?v('f-valid-date'):(d.validated_date||''));
    break;
  }
}

function iaamNavTo(step){
  collectIaamSection(_iaamStep);
  _iaamStep=step;
  renderIaamSection(step);
  renderIaamNav();
}

// ═══ Risk factor section ═══
// v13.48 - auto-bifare "Internare anterioara" cand pasul 2 are internari anterioare completate.
// Editabil: daca user-ul o debifeaza, se retine in _rfPrevAdmOff si nu se mai re-bifeaza.
function _rfSyncPrevAdmissions(){
  if(!Array.isArray(_iaamDraft.risk_factors))_iaamDraft.risk_factors=[];
  const pa=_iaamDraft.prev_admissions;
  const has=Array.isArray(pa)&&pa.some(function(a){return a&&((a.hospital||'').trim()||(a.section||'').trim()||(a.interval||'').trim())});
  const inList=_iaamDraft.risk_factors.some(rfIsPrevAdm);   // 0.40 M4: si valoarea englezeasca de dinainte de 0.40
  if(has&&!inList&&!_iaamDraft._rfPrevAdmOff)_iaamDraft.risk_factors.push(RF_PREV_ADMISSION);
}
// v13.48 - detalii per factor de risc, structura PARALELA cheiata pe numele factorului.
// risk_factors rămâne listă de nume (rapoartele si analizele nu se ating) → zero migrare.
function _rfDet(name){
  if(!_iaamDraft.risk_factor_details||typeof _iaamDraft.risk_factor_details!=='object')_iaamDraft.risk_factor_details={};
  if(!_iaamDraft.risk_factor_details[name])_iaamDraft.risk_factor_details[name]={date_start:'',date_stop:'',detail:''};
  return _iaamDraft.risk_factor_details[name];
}
function _rfSetDet(name,field,val){
  _rfDet(name)[field]=val;markFormDirty();
  if(field!=='detail'){
    const el=document.getElementById('rfd-days-'+_rfKey(name));
    if(el)el.textContent=_rfDaysLabel(name);
  }
}
function _rfKey(name){return String(name).replace(/[^a-zA-Z0-9]/g,'_')}
function _rfDaysLabel(name){
  const d=_rfDet(name);
  if(!d.date_start||!d.date_stop)return '';
  const n=calcDays(d.date_start,d.date_stop);
  return (n||n===0)?(n+(CFG.lang==='en'?' days':' zile')):'';
}
// Curata detaliile cand un factor nu mai e selectat (evita desincronizarea)
function _rfPruneDetails(){
  if(!_iaamDraft.risk_factor_details)return;
  const sel=_iaamDraft.risk_factors||[];
  Object.keys(_iaamDraft.risk_factor_details).forEach(function(k){
    if(sel.indexOf(k)<0)delete _iaamDraft.risk_factor_details[k];
  });
}
function _renderRiskDetails(){
  const sel=(_iaamDraft.risk_factors||[]).filter(function(n){return rfNeedsDetail(n)});
  if(sel.length===0)return '';
  var isEN=CFG.lang==='en';
  let h='<div class="iaamd-mt14-pt12-bt1_solid_varbrd">'+
    (isEN?'<label class="iaamd-b700">Risk factor details <span class="iaamd-fs11-b400-ctxtL">(optional — duration, device, molecule/dose/route)</span></label>':'<label class="iaamd-b700">Detalii factori de risc <span class="iaamd-fs11-b400-ctxtL">(optional — durata, dispozitiv, molecula/doza/cale)</span></label>')+
    '<div class="iaamd-mt8">';
  sel.forEach(function(name){
    const d=_rfDet(name);const k=_rfKey(name);
    const esn=_jsArg(name);
    h+='<div class="rfd-row">'+
      '<span class="rfd-name" title="'+esc(rfLabel(name,isEN))+'">'+esc(rfLabel(name,isEN))+'</span>'+   // 0.40 M4: cheia afisata in limba interfetei
      '<input type="date" class="rfd-dt" value="'+esc(d.date_start||'')+(isEN?'" title="Start / insertion date" oninput="_rfSetDet(':'" title="Data inceput / inserare" oninput="_rfSetDet(')+esn+',\'date_start\',this.value)">'+
      '<input type="date" class="rfd-dt" value="'+esc(d.date_stop||'')+(isEN?'" title="End / removal date" oninput="_rfSetDet(':'" title="Data sfarsit / suprimare" oninput="_rfSetDet(')+esn+',\'date_stop\',this.value)">'+
      '<span class="rfd-days" id="rfd-days-'+k+'">'+esc(_rfDaysLabel(name))+'</span>'+
      '<input class="rfd-txt" value="'+esc(d.detail||'')+'" placeholder="'+esc(_rfPlaceholder(name))+'" oninput="_rfSetDet('+esn+',\'detail\',this.value)">'+
    '</div>';
  });
  h+='</div></div>';
  return h;
}
function _rfPlaceholder(name){
  const n=String(name).toLowerCase();
  // v0.2 EU - denumirile din editia EU sunt in engleza (config.js); fiecare ramura accepta ambele.
  if(n.indexOf('antibioterapie')>=0||n.indexOf('antibiotic therapy')>=0)return (CFG.lang==='en'?'e.g. Ceftriaxone 2g IV':'ex: Ceftriaxona 2g IV');
  if(n.indexOf('cateter')>=0||n.indexOf('sonda')>=0||n.indexOf('drenaj')>=0||n.indexOf('catheter')>=0||n.indexOf('drain')>=0)return (CFG.lang==='en'?'e.g. right jugular':'ex: jugulara dreapta');
  if(n.indexOf('interventie')>=0||n.indexOf('chirurgical')>=0||n.indexOf('surgery')>=0)return (CFG.lang==='en'?'e.g. laparoscopic cholecystectomy':'ex: colecistectomie laparoscopica');
  if(n.indexOf('transfuzie')>=0||n.indexOf('transfusion')>=0)return (CFG.lang==='en'?'e.g. 2 units of packed red cells':'ex: 2 unitati masa eritrocitara');
  if(n.indexOf('imunodepresie')>=0||n.indexOf('imunosupresie')>=0||n.indexOf('immuno')>=0)return (CFG.lang==='en'?'e.g. long-term corticosteroid therapy':'ex: corticoterapie cronica');
  if(n.indexOf('neoplasm')>=0||n.indexOf('chimioterapie')>=0||n.indexOf('cancer')>=0||n.indexOf('chemotherapy')>=0)return (CFG.lang==='en'?'e.g. lung cancer, last cycle':'ex: neoplasm pulmonar, ultima cura');
  if(n.indexOf('intubatie')>=0||n.indexOf('ventilatie')>=0||n.indexOf('intubation')>=0||n.indexOf('ventilation')>=0)return (CFG.lang==='en'?'e.g. OTI + controlled ventilation':'ex: IOT + ventilatie controlata');
  if(n.indexOf('internare anterioara')>=0||n.indexOf('previous admission')>=0)return (CFG.lang==='en'?'e.g. same hospital, Surgery':'ex: acelasi spital, Chirurgie');
  return (CFG.lang==='en'?'details':'detalii');
}
function renderRiskSection(){
  const rfConfig=CFG.risk_factors_config||[];
  _rfSyncPrevAdmissions();
  _rfPruneDetails();
  const selected=_iaamDraft.risk_factors||[];
  const pinned=rfConfig.filter(f=>f.pinned);
  const unpinned=rfConfig.filter(f=>!f.pinned);
  let h='<div class="rf-checks">';
  pinned.forEach(f=>{
    const chk=selected.includes(f.name)?'checked':'';
    h+='<label><input type="checkbox" '+chk+' onchange="toggleRiskFactor('+_jsArg(f.name)+',this.checked)"> '+esc(rfLabel(f.name,CFG.lang==='en'))+'</label>';
  });
  h+='</div>';
  // Dropdown for unpinned
  const availUnpinned=unpinned.filter(f=>!selected.includes(f.name));
  if(availUnpinned.length>0){
    h+='<div class="iaamd-dflex-g6-aicenter-mb10">'+
      '<select id="f-rf-dd" class="iaamd-f1-p6-bd1_solid_varbrd-r6-fs12">'+
      (CFG.lang==='en'?'<option value="">— Add risk factor —</option>':'<option value="">— Adauga factor de risc —</option>')+
      availUnpinned.map(f=>'<option value="'+esc(f.name)+'">'+esc(rfLabel(f.name,CFG.lang==='en'))+'</option>').join('')+
      (CFG.lang==='en'?'</select><button class="btn bo bsm" onclick="addRiskFromDropdown()">+ Add</button></div>':'</select><button class="btn bo bsm" onclick="addRiskFromDropdown()">+ Adauga</button></div>');
  }
  // Custom factor input
  h+='<div class="iaamd-dflex-g6-aicenter-mb12">'+
    (CFG.lang==='en'?'<input id="f-rf-custom" placeholder="Custom risk factor..." class="iaamd-f1-p6-bd1_solid_varbrd-r6-fs12">':'<input id="f-rf-custom" placeholder="Factor de risc personalizat..." class="iaamd-f1-p6-bd1_solid_varbrd-r6-fs12">')+
    (CFG.lang==='en'?'<button class="btn bo bsm" onclick="addRiskCustom()">+ Add</button></div>':'<button class="btn bo bsm" onclick="addRiskCustom()">+ Adauga</button></div>');
  // Chips for selected non-pinned
  const chipItems=selected.filter(s=>!pinned.find(p=>p.name===s));
  if(chipItems.length>0){
    h+='<div class="rf-chips">';
    chipItems.forEach(name=>{
      h+='<span class="rf-chip">'+esc(rfLabel(name,CFG.lang==='en'))+'<button onclick="removeRiskChip('+_jsArg(name)+')">&times;</button></span>';
    });
    h+='</div>';
  }
  h+=_renderRiskDetails();
  return h;
}

function toggleRiskFactor(name,checked){
  if(!_iaamDraft.risk_factors)_iaamDraft.risk_factors=[];
  if(checked&&!_iaamDraft.risk_factors.includes(name))_iaamDraft.risk_factors.push(name);
  if(!checked)_iaamDraft.risk_factors=_iaamDraft.risk_factors.filter(n=>n!==name);
  // v13.48 - retine debifarea manuala a factorului auto-bifat din pas 2
  if(rfIsPrevAdm(name))_iaamDraft._rfPrevAdmOff=!checked;
  markFormDirty();
  const content=document.getElementById('iw-content');if(content)content.innerHTML=renderRiskSection();
}

function addRiskFromDropdown(){
  const sel=document.getElementById('f-rf-dd');if(!sel||!sel.value)return;
  if(!_iaamDraft.risk_factors)_iaamDraft.risk_factors=[];
  if(!_iaamDraft.risk_factors.includes(sel.value)){_iaamDraft.risk_factors.push(sel.value);markFormDirty()}
  const content=document.getElementById('iw-content');if(content)content.innerHTML=renderRiskSection();
}

function addRiskCustom(){
  const inp=document.getElementById('f-rf-custom');if(!inp||!inp.value.trim())return;
  if(!_iaamDraft.risk_factors)_iaamDraft.risk_factors=[];
  const val=inp.value.trim();
  if(!_iaamDraft.risk_factors.includes(val)){_iaamDraft.risk_factors.push(val);markFormDirty()}
  const content=document.getElementById('iw-content');if(content)content.innerHTML=renderRiskSection();
}

function removeRiskChip(name){
  if(!_iaamDraft.risk_factors)return;
  _iaamDraft.risk_factors=_iaamDraft.risk_factors.filter(n=>n!==name);
  // v13.48 - retine debifarea manuala a factorului auto-bifat din pas 2
  if(rfIsPrevAdm(name))_iaamDraft._rfPrevAdmOff=true;
  markFormDirty();
  const content=document.getElementById('iw-content');if(content)content.innerHTML=renderRiskSection();
}

// ═══ Comorbidity section (same pattern as risk factors) ═══
function renderComorbSection(){
  const cfg=CFG.comorbidities_config||[];
  let sel=_iaamDraft.comorbidities||[];
  if(typeof sel==='string')sel=sel?sel.split(/[,\n]+/).map(s=>s.trim()).filter(Boolean):[];
  _iaamDraft.comorbidities=sel;
  const pinned=cfg.filter(f=>f.pinned),unpinned=cfg.filter(f=>!f.pinned);
  let h='<div class="rf-checks">';
  pinned.forEach(f=>{
    const chk=sel.includes(f.name)?'checked':'';
    h+='<label><input type="checkbox" '+chk+' onchange="toggleComorb('+_jsArg(f.name)+',this.checked)"> '+esc(f.name)+'</label>';
  });
  h+='</div>';
  const avail=unpinned.filter(f=>!sel.includes(f.name));
  if(avail.length>0){
    h+='<div class="iaamd-dflex-g6-aicenter-mb10">'+
      '<select id="f-comorb-dd" class="iaamd-f1-p6-bd1_solid_varbrd-r6-fs12">'+
      '<option value="">— '+T('iaam_add_comorbidity')+' —</option>'+
      avail.map(f=>'<option value="'+esc(f.name)+'">'+esc(f.name)+'</option>').join('')+
      '</select><button class="btn bo bsm" onclick="addComorbFromDropdown()">+ '+T('btn_add')+'</button></div>';
  }
  h+='<div class="iaamd-dflex-g6-aicenter-mb12">'+
    (CFG.lang==='en'?'<input id="f-comorb-custom" placeholder="Custom comorbidity..." class="iaamd-f1-p6-bd1_solid_varbrd-r6-fs12">':'<input id="f-comorb-custom" placeholder="Comorbiditate personalizata..." class="iaamd-f1-p6-bd1_solid_varbrd-r6-fs12">')+
    '<button class="btn bo bsm" onclick="addComorbCustom()">+ '+T('btn_add')+'</button></div>';
  const chipItems=sel.filter(s=>!pinned.find(p=>p.name===s));
  if(chipItems.length>0){
    h+='<div class="rf-chips">';
    chipItems.forEach(name=>{h+='<span class="rf-chip">'+esc(name)+'<button onclick="removeComorbChip('+_jsArg(name)+')">&times;</button></span>'});
    h+='</div>';
  }
  return h;
}
function toggleComorb(name,checked){
  if(!_iaamDraft.comorbidities)_iaamDraft.comorbidities=[];
  if(typeof _iaamDraft.comorbidities==='string')_iaamDraft.comorbidities=_iaamDraft.comorbidities?_iaamDraft.comorbidities.split(/[,\n]+/).map(s=>s.trim()).filter(Boolean):[];
  if(checked&&!_iaamDraft.comorbidities.includes(name))_iaamDraft.comorbidities.push(name);
  if(!checked)_iaamDraft.comorbidities=_iaamDraft.comorbidities.filter(n=>n!==name);
  markFormDirty();
}
function addComorbFromDropdown(){
  const sel=document.getElementById('f-comorb-dd');if(!sel||!sel.value)return;
  if(!_iaamDraft.comorbidities)_iaamDraft.comorbidities=[];
  if(!_iaamDraft.comorbidities.includes(sel.value)){_iaamDraft.comorbidities.push(sel.value);markFormDirty()}
  const wrap=document.querySelector('#iw-content .fg:nth-child(2)');
  if(wrap)wrap.innerHTML='<label>'+T('iaam_comorbidities')+'</label>'+renderComorbSection();
}
function addComorbCustom(){
  const inp=document.getElementById('f-comorb-custom');if(!inp||!inp.value.trim())return;
  if(!_iaamDraft.comorbidities)_iaamDraft.comorbidities=[];
  const val=inp.value.trim();
  if(!_iaamDraft.comorbidities.includes(val)){_iaamDraft.comorbidities.push(val);markFormDirty()}
  const wrap=document.querySelector('#iw-content .fg:nth-child(2)');
  if(wrap)wrap.innerHTML='<label>'+T('iaam_comorbidities')+'</label>'+renderComorbSection();
}
function removeComorbChip(name){
  if(!_iaamDraft.comorbidities)return;
  _iaamDraft.comorbidities=_iaamDraft.comorbidities.filter(n=>n!==name);
  markFormDirty();
  const wrap=document.querySelector('#iw-content .fg:nth-child(2)');
  if(wrap)wrap.innerHTML='<label>'+T('iaam_comorbidities')+'</label>'+renderComorbSection();
}

// ═══ Invasive devices section (same pattern as risk factors) ═══
function renderDevicesSection(){
  const cfg=CFG.devices_config||[];
  let sel=_iaamDraft.invasive_devices||[];
  if(typeof sel==='string')sel=sel?sel.split(/[,;]+/).map(s=>s.trim()).filter(Boolean):[];
  _iaamDraft.invasive_devices=sel;
  const pinned=cfg.filter(f=>f.pinned),unpinned=cfg.filter(f=>!f.pinned);
  let h='<div class="rf-checks">';
  pinned.forEach(f=>{
    const chk=sel.includes(f.name)?'checked':'';
    h+='<label><input type="checkbox" '+chk+' onchange="toggleDevice('+_jsArg(f.name)+',this.checked)"> '+esc(f.name)+'</label>';
  });
  h+='</div>';
  const avail=unpinned.filter(f=>!sel.includes(f.name));
  if(avail.length>0){
    h+='<div class="iaamd-dflex-g6-aicenter-mb10">'+
      '<select id="f-dev-dd" class="iaamd-f1-p6-bd1_solid_varbrd-r6-fs12">'+
      (CFG.lang==='en'?'<option value="">— Add device —</option>':'<option value="">— Adauga dispozitiv —</option>')+
      avail.map(f=>'<option value="'+esc(f.name)+'">'+esc(f.name)+'</option>').join('')+
      (CFG.lang==='en'?'</select><button class="btn bo bsm" onclick="addDeviceFromDD()">+ Add</button></div>':'</select><button class="btn bo bsm" onclick="addDeviceFromDD()">+ Adauga</button></div>');
  }
  h+='<div class="iaamd-dflex-g6-aicenter-mb12">'+
    (CFG.lang==='en'?'<input id="f-dev-custom" placeholder="Custom device..." class="iaamd-f1-p6-bd1_solid_varbrd-r6-fs12">':'<input id="f-dev-custom" placeholder="Dispozitiv personalizat..." class="iaamd-f1-p6-bd1_solid_varbrd-r6-fs12">')+
    (CFG.lang==='en'?'<button class="btn bo bsm" onclick="addDeviceCustom()">+ Add</button></div>':'<button class="btn bo bsm" onclick="addDeviceCustom()">+ Adauga</button></div>');
  const chipItems=sel.filter(s=>!pinned.find(p=>p.name===s));
  if(chipItems.length>0){
    h+='<div class="rf-chips">';
    chipItems.forEach(name=>{h+='<span class="rf-chip">'+esc(name)+'<button onclick="removeDeviceChip('+_jsArg(name)+')">&times;</button></span>'});
    h+='</div>';
  }
  return h;
}
function toggleDevice(name,checked){
  if(!Array.isArray(_iaamDraft.invasive_devices))_iaamDraft.invasive_devices=[];
  if(checked&&!_iaamDraft.invasive_devices.includes(name))_iaamDraft.invasive_devices.push(name);
  if(!checked)_iaamDraft.invasive_devices=_iaamDraft.invasive_devices.filter(n=>n!==name);
  markFormDirty();
}
function addDeviceFromDD(){
  const sel=document.getElementById('f-dev-dd');if(!sel||!sel.value)return;
  if(!Array.isArray(_iaamDraft.invasive_devices))_iaamDraft.invasive_devices=[];
  if(!_iaamDraft.invasive_devices.includes(sel.value)){_iaamDraft.invasive_devices.push(sel.value);markFormDirty()}
  _rerenderDevices();
}
function addDeviceCustom(){
  const inp=document.getElementById('f-dev-custom');if(!inp||!inp.value.trim())return;
  if(!Array.isArray(_iaamDraft.invasive_devices))_iaamDraft.invasive_devices=[];
  const val=inp.value.trim();
  if(!_iaamDraft.invasive_devices.includes(val)){_iaamDraft.invasive_devices.push(val);markFormDirty()}
  _rerenderDevices();
}
function removeDeviceChip(name){
  if(!Array.isArray(_iaamDraft.invasive_devices))return;
  _iaamDraft.invasive_devices=_iaamDraft.invasive_devices.filter(n=>n!==name);
  markFormDirty();_rerenderDevices();
}
function _rerenderDevices(){
  const wrap=document.querySelector('#iw-content .fg:last-child');
  if(wrap)wrap.innerHTML='<label>'+T('iaam_invasive_devices')+'</label>'+renderDevicesSection();
}

// ═══ Structured contacts section ═══
// ═══ v13.54 — varsta in luni pentru sugari (cerinta Figura 2 din noul OMS) ═══
function _iaamNeedsMonths(d){
  if(!d)return false;
  if(d.age_months||d.age_months===0)return true;
  return (d.age===0||d.age==='0');
}
function _iaamToggleMonths(){
  var a=document.getElementById('f-age'),w=document.getElementById('f-age-mo-wrap');
  if(!a||!w)return;
  w.style.display=(a.value==='0')?'flex':'none';
  if(a.value!=='0'){var mo=document.getElementById('f-age-mo');if(mo)mo.value=''}
}
// Din data nasterii calculez si anii, si lunile cand pacientul are sub 1 an
// NU folosesc calcAge() aici: acela intoarce string-ul "4 luni" sub 1 an, iar un
// <input type="number"> refuza valoarea si ramane gol. Calculez direct anii si lunile.
function _iaamSyncAge(dob){
  var a=document.getElementById('f-age');if(!a)return;
  var mo=document.getElementById('f-age-mo');
  if(!dob){a.value='';if(mo)mo.value='';_iaamToggleMonths();return}
  var b=new Date(dob+'T00:00:00'),n=new Date();
  if(isNaN(b.getTime())){_iaamToggleMonths();return}
  var m=(n.getFullYear()-b.getFullYear())*12+(n.getMonth()-b.getMonth());
  if(n.getDate()<b.getDate())m--;
  if(m<0){a.value='';if(mo)mo.value='';_iaamToggleMonths();return}
  a.value=Math.floor(m/12);
  if(mo)mo.value=(m<12)?m:'';
  _iaamToggleMonths();
}
// Eticheta de varsta pentru rapoarte si registru: "8 luni" sub 1 an, altfel "68 ani"
function ageLabel(r){
  if(!r)return '—';
  if((r.age===0||r.age==='0')&&(r.age_months||r.age_months===0))return r.age_months+(CFG.lang==='en'?' months':' luni');
  if(r.age||r.age===0)return r.age+(CFG.lang==='en'?' years':' ani');
  return '—';
}

// v13.47 - intervalul de contact devine 2 date calendaristice (date_start/date_stop).
// `interval` (text) ramane populat automat din date pentru compatibilitate cu rapoartele existente
// si pastreaza textul vechi introdus manual in versiunile anterioare.
function _ctcInterval(c){
  if(c.date_start&&c.date_stop)return fmtDate(c.date_start)+' — '+fmtDate(c.date_stop);
  if(c.date_start)return (CFG.lang==='en'?'from ':'din ')+fmtDate(c.date_start);
  if(c.date_stop)return (CFG.lang==='en'?'until ':'pana la ')+fmtDate(c.date_stop);
  return c.interval||'';
}
function _ctcSetDate(i,field,val){
  const arr=_iaamDraft.contacts;if(!arr||!arr[i])return;
  arr[i][field]=val;
  arr[i].interval=_ctcInterval(arr[i]);
  markFormDirty();
}
function renderContactRows(){
  const arr=_iaamDraft.contacts||[];
  if(arr.length===0)return (CFG.lang==='en'?'<div class="iaamd-ctxtL-fs12">No contact added.</div>':'<div class="iaamd-ctxtL-fs12">Niciun contact adaugat.</div>');
  return arr.map((c,i)=>{
    // text vechi pastrat vizibil daca nu exista inca date calendaristice (nu se pierde nimic)
    const legacy=(!c.date_start&&!c.date_stop&&c.interval)
      ?(CFG.lang==='en'?'<span class="ctc-legacy" title="Interval entered as text in an earlier version. Fill in the dates alongside so that cases can be correlated.">':'<span class="ctc-legacy" title="Interval introdus ca text intr-o versiune anterioara. Completeaza datele alaturi pentru a putea corela cazurile.">')+esc(c.interval)+'</span>':'';
    return '<div class="contact-row"><input class="ci" value="'+esc(c.initials||'')+'" placeholder="'+T('iaam_contact_initials')+'" oninput="_iaamDraft.contacts['+i+'].initials=this.value">'+
    (dpUseFo()?'<input class="cfo" value="'+esc(c.fo||'')+'" placeholder="'+T('iaam_contact_fo')+'" oninput="_iaamDraft.contacts['+i+'].fo=this.value">':'')+
    '<input type="date" class="cdt" value="'+esc(c.date_start||'')+(CFG.lang==='en'?'" title="Contact from" oninput="_ctcSetDate(':'" title="Contact de la" oninput="_ctcSetDate(')+i+',\'date_start\',this.value)">'+
    '<input type="date" class="cdt" value="'+esc(c.date_stop||'')+(CFG.lang==='en'?'" title="Contact until" oninput="_ctcSetDate(':'" title="Contact pana la" oninput="_ctcSetDate(')+i+',\'date_stop\',this.value)">'+
    '<input class="crm" value="'+esc(c.room||'')+'" placeholder="'+T('iaam_contact_room')+'" oninput="_iaamDraft.contacts['+i+'].room=this.value">'+
    legacy+
    '<button class="contact-del" onclick="removeContactRow('+i+')">&times;</button></div>';
  }).join('');
}
function addContactRow(){
  if(!_iaamDraft.contacts)_iaamDraft.contacts=[];
  _iaamDraft.contacts.push({initials:'',fo:'',date_start:'',date_stop:'',interval:'',room:''});
  markFormDirty();
  const el=document.getElementById('f-contacts-list');if(el)el.innerHTML=renderContactRows();
}
function removeContactRow(i){
  if(!_iaamDraft.contacts)return;
  _iaamDraft.contacts.splice(i,1);markFormDirty();
  const el=document.getElementById('f-contacts-list');if(el)el.innerHTML=renderContactRows();
}
function collectContactRows(){
  // contacts are already kept in sync via oninput handlers
}

function toggleNoAtb(checked){
  _iaamDraft.no_antibiotic=checked;markFormDirty();
  const block=document.getElementById('f-atb-block');
  if(block){block.style.opacity=checked?'0.4':'';block.style.pointerEvents=checked?'none':''}
}
function toggleNoContacts(checked){
  _iaamDraft.no_contacts=checked;markFormDirty();
  const block=document.getElementById('f-contacts-block');
  if(block){block.style.opacity=checked?'0.4':'';block.style.pointerEvents=checked?'none':''}
}

// ═══ Previous admissions rows ═══
function renderPrevAdmRows(){
  const arr=_iaamDraft.prev_admissions;
  if(!Array.isArray(arr)||arr.length===0)return '<div class="iaamd-ctxtL-fs12">'+T('iaam_no_prev')+'</div>';
  return arr.map((a,i)=>
    '<div class="iaamd-dflex-g6-mb6-aicenter">'+
    '<input placeholder="'+T('iaam_prev_hosp')+'" value="'+esc(a.hospital||'')+'" oninput="_iaamDraft.prev_admissions['+i+'].hospital=this.value" class="iaamd-f2">'+
    '<input placeholder="'+T('iaam_prev_sec')+'" value="'+esc(a.section||'')+'" oninput="_iaamDraft.prev_admissions['+i+'].section=this.value" class="iaamd-f1">'+
    '<input placeholder="'+T('iaam_prev_period')+'" value="'+esc(a.interval||'')+'" oninput="_iaamDraft.prev_admissions['+i+'].interval=this.value" class="iaamd-f1">'+
    '<button class="contact-del" onclick="removePrevAdm('+i+')">&times;</button></div>'
  ).join('');
}
function addPrevAdmRow(){
  if(!Array.isArray(_iaamDraft.prev_admissions))_iaamDraft.prev_admissions=[];
  _iaamDraft.prev_admissions.push({hospital:'',section:'',interval:''});markFormDirty();
  const el=document.getElementById('f-prev-list');if(el)el.innerHTML=renderPrevAdmRows();
}
function removePrevAdm(i){
  if(!Array.isArray(_iaamDraft.prev_admissions))return;
  _iaamDraft.prev_admissions.splice(i,1);markFormDirty();
  const el=document.getElementById('f-prev-list');if(el)el.innerHTML=renderPrevAdmRows();
}
// v13.40 - diagnostice secundare (text + cod), buton de adaugat mai multe
function renderDiagSecRows(){
  const arr=_iaamDraft.diag_secondary;
  if(!Array.isArray(arr)||arr.length===0)return (CFG.lang==='en'?'<div class="iaamd-ctxtL-fs12">No secondary diagnosis</div>':'<div class="iaamd-ctxtL-fs12">Niciun diagnostic secundar</div>');
  // v13.44 - textarea pentru diagnostic (wrap text lung), input pentru cod
  return arr.map((a,i)=>
    '<div class="iaamd-dflex-g6-mb6-aiflexstart">'+
    (CFG.lang==='en'?'<textarea placeholder="Secondary diagnosis" rows="2" oninput="_iaamDraft.diag_secondary[':'<textarea placeholder="Diagnostic secundar" rows="2" oninput="_iaamDraft.diag_secondary[')+i+'].diag=this.value" class="iaamd-f4-resivertical-ffinherit">'+esc(a.diag||'')+'</textarea>'+
    (CFG.lang==='en'?'<input placeholder="Code (e.g. R52.0)" value="':'<input placeholder="Cod (ex: R52.0)" value="')+esc(a.code||'')+'" oninput="_iaamDraft.diag_secondary['+i+'].code=this.value" class="iaamd-f1">'+
    '<button class="contact-del" onclick="removeDiagSec('+i+')">&times;</button></div>'
  ).join('');
}
function addDiagSecRow(){
  if(!Array.isArray(_iaamDraft.diag_secondary))_iaamDraft.diag_secondary=[];
  _iaamDraft.diag_secondary.push({diag:'',code:''});markFormDirty();
  const el=document.getElementById('f-dgsec-list');if(el)el.innerHTML=renderDiagSecRows();
}
function removeDiagSec(i){
  if(!Array.isArray(_iaamDraft.diag_secondary))return;
  _iaamDraft.diag_secondary.splice(i,1);markFormDirty();
  const el=document.getElementById('f-dgsec-list');if(el)el.innerHTML=renderDiagSecRows();
}
// v13.41 - proceduri invazive / interventii chirurgicale (text + data), buton de adaugat mai multe
function renderProcRows(){
  const arr=_iaamDraft.procedures_list;
  if(!Array.isArray(arr)||arr.length===0)return (CFG.lang==='en'?'<div class="iaamd-ctxtL-fs12">No procedure / intervention</div>':'<div class="iaamd-ctxtL-fs12">Nicio procedura / interventie</div>');
  // v13.42 - textarea (nu input) ca textul lung sa se vada complet (wrap pe mai multe randuri)
  return arr.map((a,i)=>
    '<div class="iaamd-dflex-g6-mb6-aiflexstart">'+
    (CFG.lang==='en'?'<textarea placeholder="Procedure / surgical intervention" rows="2" oninput="_iaamDraft.procedures_list[':'<textarea placeholder="Procedura / interventie chirurgicala" rows="2" oninput="_iaamDraft.procedures_list[')+i+'].proc=this.value" class="iaamd-f4-resivertical-ffinherit">'+esc(a.proc||'')+'</textarea>'+
    '<input type="date" value="'+esc(a.date||'')+'" oninput="_iaamDraft.procedures_list['+i+(CFG.lang==='en'?'].date=this.value" title="Intervention date" class="iaamd-w150">':'].date=this.value" title="Data interventiei" class="iaamd-w150">')+
    '<button class="contact-del" onclick="removeProc('+i+')">&times;</button></div>'
  ).join('');
}
function addProcRow(){
  if(!Array.isArray(_iaamDraft.procedures_list))_iaamDraft.procedures_list=[];
  _iaamDraft.procedures_list.push({proc:'',date:''});markFormDirty();
  const el=document.getElementById('f-proc-list');if(el)el.innerHTML=renderProcRows();
}
function removeProc(i){
  if(!Array.isArray(_iaamDraft.procedures_list))return;
  _iaamDraft.procedures_list.splice(i,1);markFormDirty();
  const el=document.getElementById('f-proc-list');if(el)el.innerHTML=renderProcRows();
}
// v13.42 - biocide utilizate: checkbox Conform PO + lista de biocide (mai multe)
function toggleBioPo(checked){
  var w=document.getElementById('f-bio-po-name-wrap');if(w)w.style.display=checked?'':'none';
  markFormDirty();
}
function renderBiocideUsedRows(){
  var arr=_iaamDraft.biocides_used;
  if(!Array.isArray(arr)||arr.length===0)return (CFG.lang==='en'?'<div class="iaamd-ctxtL-fs12">No specific biocide added</div>':'<div class="iaamd-ctxtL-fs12">Niciun biocid specific adaugat</div>');
  return arr.map(function(b,i){return '<div class="iaamd-dflex-g6-mb4-aicenter"><span class="iaamd-f1-fs13-p5_8-bgcard-bd1_solid_varb">'+esc(b)+'</span><button class="contact-del" onclick="removeBiocideUsed('+i+')">&times;</button></div>'}).join('');
}
function addBiocideUsed(){
  var sel=document.getElementById('f-bio-sel');if(!sel||!sel.value)return;
  if(!Array.isArray(_iaamDraft.biocides_used))_iaamDraft.biocides_used=[];
  if(_iaamDraft.biocides_used.indexOf(sel.value)<0){_iaamDraft.biocides_used.push(sel.value);markFormDirty()}
  sel.value='';
  var el=document.getElementById('f-bio-list');if(el)el.innerHTML=renderBiocideUsedRows();
}
function removeBiocideUsed(i){
  if(!Array.isArray(_iaamDraft.biocides_used))return;
  _iaamDraft.biocides_used.splice(i,1);markFormDirty();
  var el=document.getElementById('f-bio-list');if(el)el.innerHTML=renderBiocideUsedRows();
}

// ═══ Bulletin rows ═══
function renderBulletinRows(){
  const arr=_iaamDraft.bulletins;
  if(!Array.isArray(arr)||arr.length===0)return '<div class="iaamd-ctxtL-fs12">'+T('iaam_no_bulletins')+'</div>';
  return arr.map((b,i)=>
    '<div class="iaamd-dflex-g6-mb6-aicenter">'+
    '<input placeholder="'+T('iaam_bulletin_nr')+'" value="'+esc(b.nr||'')+'" oninput="_iaamDraft.bulletins['+i+'].nr=this.value" class="iaamd-f1">'+
    '<input type="date" value="'+esc(b.date||'')+'" oninput="_iaamDraft.bulletins['+i+'].date=this.value" class="iaamd-f1">'+
    '<button class="contact-del" onclick="removeBulletin('+i+')">&times;</button></div>'
  ).join('');
}
function addBulletinRow(){
  if(!Array.isArray(_iaamDraft.bulletins))_iaamDraft.bulletins=[];
  _iaamDraft.bulletins.push({nr:'',date:''});markFormDirty();
  const el=document.getElementById('f-bul-list');if(el)el.innerHTML=renderBulletinRows();
}
function removeBulletin(i){
  if(!Array.isArray(_iaamDraft.bulletins))return;
  _iaamDraft.bulletins.splice(i,1);markFormDirty();
  const el=document.getElementById('f-bul-list');if(el)el.innerHTML=renderBulletinRows();
}

// ═══ Bulletin negativare rows ═══
function renderBulletinNegRows(){
  const arr=_iaamDraft.bulletins_neg;
  if(!Array.isArray(arr)||arr.length===0)return (CFG.lang==='en'?'<div class="iaamd-ctxtL-fs12">No clearance result</div>':'<div class="iaamd-ctxtL-fs12">Niciun buletin negativare</div>');
  return arr.map((b,i)=>
    '<div class="iaamd-dflex-g6-mb6-aicenter">'+
    (CFG.lang==='en'?'<input placeholder="Result no." value="':'<input placeholder="Nr. buletin" value="')+esc(b.nr||'')+'" oninput="_iaamDraft.bulletins_neg['+i+'].nr=this.value" class="iaamd-f1">'+
    '<input type="date" value="'+esc(b.date||'')+'" oninput="_iaamDraft.bulletins_neg['+i+'].date=this.value" class="iaamd-f1">'+
    '<button class="contact-del" onclick="removeBulletinNeg('+i+')">&times;</button></div>'
  ).join('');
}
function addBulletinNegRow(){
  if(!Array.isArray(_iaamDraft.bulletins_neg))_iaamDraft.bulletins_neg=[];
  _iaamDraft.bulletins_neg.push({nr:'',date:''});markFormDirty();
  const el=document.getElementById('f-bulneg-list');if(el)el.innerHTML=renderBulletinNegRows();
}
function removeBulletinNeg(i){
  if(!Array.isArray(_iaamDraft.bulletins_neg))return;
  _iaamDraft.bulletins_neg.splice(i,1);markFormDirty();
  const el=document.getElementById('f-bulneg-list');if(el)el.innerHTML=renderBulletinNegRows();
}

// v13.95 (G-64) - decizia userului: in fisa IAAM ramane doar mediul urban/rural. Adresa stocata de
// versiunile vechi se sterge o singura data pe fiecare calculator (preserveMeta: fara marca noua de
// timp, deci fara zgomot la sincronizare; celalalt calculator face acelasi lucru la pornirea lui).
async function _purgeIaamDomiciliu(){
  try{if(localStorage.getItem(LSP+'domiciliu_purged'))return}catch(e){}
  var all=await gaAll('iaam');var n=0;
  for(var i=0;i<all.length;i++){var r=all[i];if(r&&r.domiciliu!==undefined){delete r.domiciliu;await pt('iaam',r,true);n++}}
  try{localStorage.setItem(LSP+'domiciliu_purged','1')}catch(e){}
  if(n)console.info('[CPIAAM] Adresa (domiciliu) scoasa din '+n+' fise IAAM — ramane doar urban/rural (v13.95, G-64).');
}
async function calcRegNumber(year){
  const all=(await ga('iaam')).filter(r=>r.year===year);
  return String(all.length+1);
}

// ═══ IAAM Wizard — editIAAM (rewritten) ═══
async function editIAAM(id,step){   // 0.43 (L): step = pasul la deschidere (cronologia: 1 Spitalizare, 2 Infectie, 5 Tratament ATB)
  let r=id?(await ga('iaam')).find(x=>x.id===id):null;
  if(id&&!r)r=null;
  // Build draft
  if(r){
    _iaamDraft=JSON.parse(JSON.stringify(r));
    _iaamEditId=r.id;_editRemember('iaam',r);   // v13.98 garda de conflict la salvare
  } else {
    // Smart defaults — section blank for new cases (user must pick explicitly)
    _iaamDraft={year:A.year,month:new Date().getMonth()+1,section:'',mediu:'Urban',
      detection:'activa',active_type:'infectie',risk_factors:[],measures:[],
      germeni:[],antibiotics:[],contacts:'Fara contacti de salon',outbreak:'nu',
      prev_admissions:[],bulletins:[],bulletins_neg:[],comorbidities:[],diag_secondary:[],procedures_list:[],biocides_used:[]};
    _iaamEditId=null;
    _iaamDraft.reg_number=await calcRegNumber(A.year);
  }
  _iaamGermeni=_iaamDraft.germeni?JSON.parse(JSON.stringify(_iaamDraft.germeni)):[];
  _iaamAtb=_iaamDraft.antibiotics?JSON.parse(JSON.stringify(_iaamDraft.antibiotics)):[];
  // Backward compat: old organism field → convert to germeni
  if(_iaamGermeni.length===0&&_iaamDraft.organism){_iaamGermeni=[{code:'',name:_iaamDraft.organism,mdr:_iaamDraft.mdr?'MRSA':'Nu'}]}
  _iaamStep=0;
  // Open modal with wizard layout
  openM(id?(CFG.lang==='en'?'Edit HAI case':'Editare Caz IAAM'):(CFG.lang==='en'?'New HAI case':'Caz IAAM Nou'),
    '<div class="iw">'+
      '<div class="iw-nav" id="iw-nav"></div>'+
      '<div class="iw-body">'+
        '<div class="iw-hdr" id="iw-hdr"></div>'+
        '<div class="iw-content" id="iw-content"></div>'+
        '<div class="iw-footer" id="iw-footer"></div>'+
      '</div>'+
    '</div>','');
  // Add wizard modal class
  const md=document.querySelector('.md');if(md)md.classList.add('iw-modal');
  // Render
  if(step>0)_iaamStep=step;
  renderIaamNav();
  renderIaamSection(_iaamStep);
}

async function duplicateIAAM(id){
  const all=await ga('iaam');const r=all.find(x=>x.id===id);if(!r)return;
  _iaamDraft=JSON.parse(JSON.stringify(r));
  delete _iaamDraft.id;
  // Keep: section, doctor, month, origin, detection, measures
  // Clear patient-specific fields
  _iaamDraft.patient_initials='';_iaamDraft.patient='';_iaamDraft.date_of_birth='';
  _iaamDraft.age=null;_iaamDraft.sex='';_iaamDraft.fo_number='';_iaamDraft.reg_number='';
  _iaamDraft.germeni=[];_iaamDraft.antibiotics=[];_iaamDraft.organism='';_iaamDraft.mdr=false;
  _iaamDraft.diag_admission='';_iaamDraft.diag_discharge='';_iaamDraft.clinical_history='';
  _iaamDraft.diag_admission_code='';_iaamDraft.diag_discharge_code='';_iaamDraft.diag_secondary=[];
  _iaamDraft.comorbidities=[];_iaamDraft.procedures='';_iaamDraft.procedures_list=[];_iaamDraft.prev_admissions=[];
  _iaamDraft.biocides_used=[];_iaamDraft.biocide_conform_po=false;_iaamDraft.biocide_po_name='';
  _iaamDraft.invasive_devices='';_iaamDraft.domiciliu='';
  // v13.96 (G-55) - tooltip-ul promite „sterge datele pacient"; ramaneau contactii (initiale + FO ale ALTOR
  // pacienti), datele de internare/externare/raportare/debut, simptomele, validarea CPIAAM etc.
  ['contacts','no_contacts','date_admission','date_discharge','days','date_reported','date_symptom_onset','symptoms','localization','status_externare','validated_by','validated_date','classification_note','risk_factor_details','date_negativare','bulletins_neg','age_months','outbreak_details'].forEach(function(k){delete _iaamDraft[k]});
  _iaamDraft.contacts='Fara contacti de salon';_iaamDraft.bulletins_neg=[];
  _iaamDraft.classification='';_iaamDraft.conclusions='';_iaamDraft.date_deces='';_iaamDraft.cauza_deces='';
  _iaamDraft.date_confirmed='';_iaamDraft.bulletin_nr='';_iaamDraft.bulletins=[];
  _iaamEditId=null;
  _iaamGermeni=[];_iaamAtb=[];_iaamStep=0;
  openM((CFG.lang==='en'?'New HAI case (duplicate)':'Caz IAAM Nou (duplicat)'),
    '<div class="iw">'+
      '<div class="iw-nav" id="iw-nav"></div>'+
      '<div class="iw-body">'+
        '<div class="iw-hdr" id="iw-hdr"></div>'+
        '<div class="iw-content" id="iw-content"></div>'+
        '<div class="iw-footer" id="iw-footer"></div>'+
      '</div>'+
    '</div>','');
  const md=document.querySelector('.md');if(md)md.classList.add('iw-modal');
  renderIaamNav();renderIaamSection(0);
}
function autoCalcDays(){const d1=document.getElementById('f-dint').value,d2=document.getElementById('f-dext').value;const days=calcDays(d1,d2);if(days!==''&&days!==null){document.getElementById('f-nzi').value=days;document.getElementById('f-days-info').textContent=(CFG.lang==='en'?'Calculated automatically: '+days+' days (editable)':'Calculat automat: '+days+' zile (editabil)')}else{document.getElementById('f-days-info').textContent=''}
  // Auto-sync luna raportarii cu luna internarii
  if(d1){var admDate=new Date(d1+'T00:00:00');var moSel=document.getElementById('f-mo');var _fy=+(document.getElementById('f-yr')||{}).value||+_iaamDraft.year||A.year;if(moSel&&admDate.getFullYear()===_fy){moSel.value=''+(admDate.getMonth()+1);_iaamDraft.month=admDate.getMonth()+1}}}
function toggleDecesFields(){const s=document.getElementById('f-status-ext').value;document.getElementById('f-deces-wrap').style.display=s==='Decedat'?'':'none';document.getElementById('f-cauza-deces-wrap').style.display=s==='Decedat'?'':'none'}
var _iaamMatchTimer=null;
function checkIaamMatch(editId){
  clearTimeout(_iaamMatchTimer);
  _iaamMatchTimer=setTimeout(()=>_doIaamMatch(editId),500);
}
async function _doIaamMatch(editId){
  const banner=document.getElementById('f-iaam-match-banner');if(!banner)return;
  const initials=(document.getElementById('f-pinit')?.value||'').trim().toLowerCase();
  const dob=document.getElementById('f-dob')?.value||'';
  const sex=document.getElementById('f-sex')?.value||'';
  if(!initials||!dob||!sex){banner.innerHTML='';return}
  const all=await ga('iaam');
  const matches=all.filter(r=>{
    if(editId&&r.id===editId)return false;
    const ri=(r.patient_initials||r.patient||'').trim().toLowerCase();
    return ri===initials&&r.date_of_birth===dob&&r.sex===sex;
  });
  if(matches.length===0){banner.innerHTML='';return}
  var isEN=CFG.lang==='en';
  let html='<div class="ib wrn iaamd-bordwarn-bgwarnbg-mb12"><div class="iaamd-f1">'+
    (isEN?'<strong class="iaamd-cwarnink">'+ico('triangle-alert')+'Patient with a previous HAI identified</strong> (matching initials + date of birth + sex)<br>':'<strong class="iaamd-cwarnink">'+ico('triangle-alert')+'Pacient cu IAAM anterior identificat</strong> (potrivire initiale + data nasterii + sex)<br>');
  matches.forEach(m=>{
    const germs=m.germeni&&m.germeni.length?m.germeni.map(g=>{let s=g.name;if(g.mdr&&g.mdr!=='Nu')s+=' ('+g.mdr+')';return s}).join(', '):(m.organism||'—');
    html+='<div class="iaamd-fs12-mt4-p4_8-bgbg-r4">'+
      '<strong>'+esc(m.year)+'</strong>: '+esc(rInf(m.iaam_category||m.infection_type))+', '+esc(germs)+', '+esc(rSec(m.section))+
      (m.fo_number&&dpUseFo()?(isEN?', MR: ':', FO: ')+esc(m.fo_number):'')+
    '</div>';
  });
  html+=(isEN?'<div class="iaamd-fs11-cwarnink-mt6">Check whether this is the same patient.</div></div></div>':'<div class="iaamd-fs11-cwarnink-mt6">Verificati daca este acelasi pacient.</div></div></div>');
  banner.innerHTML=html;
}

async function saveIAAM(){
  try{
  // Collect ALL sections — current step from DOM, rest already in _iaamDraft
  for(var si=0;si<=9;si++)collectIaamSection(si);
  // Sync germeni/atb arrays (always from live arrays, overrides collectIaamSection)
  _iaamDraft.germeni=JSON.parse(JSON.stringify(_iaamGermeni));
  _iaamDraft.organism=_iaamGermeni.length>0?_iaamGermeni.map(g=>g.name).join(', '):'';
  _iaamDraft.mdr=_iaamGermeni.some(g=>g.mdr&&g.mdr!=='Nu');
  _iaamDraft.antibiotics=JSON.parse(JSON.stringify(_iaamAtb));
  _iaamDraft.prev_antibiotics=_iaamAtb.map(a=>a.name).join(', ');
  // Validate minimum
  if(!_iaamDraft.section){alert(_M('Completeaza sectia (sectiunea 2 — Spitalizare).'));return}
  // Calc completion
  const comp=calcIaamCompletion(_iaamDraft);
  // v13.95 (G-66) - anul vine din formular („Anul raportarii"), nu din bara de sus.
  const rec=Object.assign({},_iaamDraft,{year:+_iaamDraft.year||A.year,completion:comp.total});
  delete rec.domiciliu;   // v13.95 (G-64)
  if(_iaamEditId)rec.id=_iaamEditId;
  // Save last section for smart defaults
  if(rec.section)localStorage.setItem(LSP+'iaam_last_section',rec.section);   // 0.27 (4): sub prefixul editiei, ca resetul sa o stearga
  // v13.98 - daca altcineva a modificat fisa cat timp dialogul era deschis, intreaba inainte sa suprascrii.
  if(_iaamEditId&&!(await _editCheckConflict('iaam',_iaamEditId)))return;
  await pt('iaam',rec);
  logActivity((CFG.lang==='en'?(_iaamEditId?'Edited':'Added')+' HAI case — ':(_iaamEditId?'Editat':'Adaugat')+' caz IAAM — ')+rSec(rec.section)+' ('+comp.total+'%)');toastSaved();
  if(rec.year!==A.year)alert(_Mf('Cazul a fost salvat pe anul {y}. Comuta anul din bara de sus pe {y} ca sa-l vezi in lista.',{y:rec.year}));
  closeM();render();
  }catch(e){console.error('saveIAAM error:',e);errAlert(e,'Nu am putut salva inregistrarea.','Could not save the record.')}
}
function exportIAAM(){ga('iaam').then(d=>{const blob=new Blob([JSON.stringify(d.filter(r=>r.year===A.year),null,2)],{type:'application/json'});saveAs(blob,(CFG.lang==='en'?'HAI_':'IAAM_')+A.year+'.json')})}

// ═══════════════════════════════════════════════════════════════
// IAAM TIMELINE
// ═══════════════════════════════════════════════════════════════

function _tlToggle(){_tlOpen=!_tlOpen;render()}
function _tlGetMonth(){return _iaamFilters.month?+_iaamFilters.month:new Date().getMonth()+1}
function _tlDim(){return new Date(A.year,_tlGetMonth(),0).getDate()}
function _tlParseDay(iso,mo,yr){
  if(!iso)return null;var d=new Date(iso+'T00:00:00');if(isNaN(d.getTime()))return null;
  if(d.getFullYear()!==yr||d.getMonth()+1!==mo)return d<new Date(yr,mo-1,1)?1:(d>new Date(yr,mo-1,_tlDim())?_tlDim():null);
  return d.getDate();
}
function _tlStatus(r){
  if(r.status_externare==='Decedat')return 'd';
  if(r.status_externare==='Vindecat'||r.status_externare==='Ameliorat'||r.status_externare==='Transferat')return 'i';
  if(r.date_confirmed)return 'c';
  return 'n';
}
var _tlStMap={c:['tl-st-c'],i:['tl-st-i'],r:['tl-st-r'],d:['tl-st-d'],n:['tl-st-n']};
var _tlStLabel={c:'tl_in_curs',i:'tl_inchise',r:'tl_raportate',d:'tl_deces',n:'tl_nou'};

function _tlDetectClusters(rows){
  var pg={};
  rows.forEach(function(c){
    var germs=(c.r.germeni||[]);if(!germs.length)return;
    germs.forEach(function(g){
      var k=(g.name||'')+'|'+(g.mdr&&g.mdr!=='Nu'?g.mdr:'');
      if(!k||k==='|')return;
      if(!pg[k])pg[k]=[];pg[k].push(c);
    });
  });
  var out=[];
  Object.keys(pg).forEach(function(k){
    var arr=pg[k];if(arr.length<2)return;
    var mem=new Set();
    for(var x=0;x<arr.length;x++)for(var y=x+1;y<arr.length;y++){
      var a=arr[x],b=arr[y];
      if(a.iS!=null&&b.iS!=null&&a.iE!=null&&b.iE!=null){
        if(a.iS<=b.iE&&b.iS<=a.iE){mem.add(a.r.id);mem.add(b.r.id)}
      }
    }
    if(mem.size>0){
      var secs=new Set();mem.forEach(function(mid){var c=rows.find(function(f){return f.r.id===mid});if(c)secs.add(rSec(c.r.section))});
      var parts=k.split('|');
      // v13.50 - inainte gruparea se facea DOAR pe patogen, deci 2 cazuri fara nicio legatura
      // epidemiologica (sectii diferite) erau raportate ca focar → fals-pozitiv.
      // Acum marcam explicit clusterele care se intind peste mai multe sectii; cele din aceeasi
      // sectie sunt semnalul puternic, restul sunt doar "de verificat".
      var secIds=new Set();mem.forEach(function(mid){var c=rows.find(function(f){return f.r.id===mid});if(c&&c.r.section)secIds.add(c.r.section)});
      out.push({key:k,pathogen:parts[0]+(parts[1]?' '+parts[1]:''),ids:Array.from(mem),sections:Array.from(secs),
        crossSection:secIds.size>1,sameSection:secIds.size===1});
    }
  });
  return out;
}

function _tlBuildLegend(DK){
  var h='<div class="tl-legend">';
  h+='<div class="tl-lg"><canvas id="tlLgH" width="20" height="8" class="tl-lg-sw"></canvas>'+T('tl_spitalizare')+'</div>';
  h+='<div class="tl-lg"><canvas id="tlLgI" width="20" height="8" class="tl-lg-sw"></canvas>'+T('tl_infectie')+'</div>';
  h+='<div class="tl-lg"><canvas id="tlLgA" width="20" height="8" class="tl-lg-sw"></canvas>'+(CFG.lang==='en'?'Infection + antibiotics':'Infectie + antibiotice')+'</div>';
  h+='<div class="tl-lg"><canvas id="tlLgAbx" width="20" height="8" class="tl-lg-sw"></canvas>'+(CFG.lang==='en'?'Antibiotics only':'Doar antibiotice')+'</div>';
  h+='<div class="tl-lg"><div class="tl-cluster-dot"></div>'+T('tl_cluster')+'</div>';
  h+='</div>';
  return h;
}
function _tlPaintLegend(DK){
  var c1=document.getElementById('tlLgH');if(!c1)return;
  var ctx=c1.getContext('2d');ctx.globalAlpha=DK?0.30:0.18;ctx.fillStyle=pal('info');ctx.fillRect(0,0,20,8);
  ctx=document.getElementById('tlLgI').getContext('2d');ctx.fillStyle=pal('alarm');ctx.fillRect(0,0,20,8);
  var c3=document.getElementById('tlLgA');if(c3){
    ctx=c3.getContext('2d');
    ctx.fillStyle=pal('alarm');ctx.fillRect(0,0,20,8);
    ctx.strokeStyle=pal('ok');ctx.lineWidth=4;
    for(var x=-10;x<30;x+=8){ctx.beginPath();ctx.moveTo(x,8);ctx.lineTo(x+8,0);ctx.stroke()}
  }
  var c4=document.getElementById('tlLgAbx');if(c4){
    ctx=c4.getContext('2d');ctx.globalAlpha=DK?0.5:0.45;ctx.fillStyle=pal('ok');ctx.fillRect(0,0,20,8);
  }
}

function _tlCheck(id){if(_tlChecked.has(id))_tlChecked.delete(id);else _tlChecked.add(id);render()}
function _tlCheckAll(v){
  // Get visible cases from DOM checkboxes
  document.querySelectorAll('.tl-row-cb input').forEach(function(cb){
    var rid=+cb.dataset.id||cb.dataset.id;
    if(v)_tlChecked.add(rid);else _tlChecked.delete(rid);
  });
  render();
}
function _tlShowOnlySel(){
  if(_tlShowOnly){_tlClearAll();return}
  if(_tlChecked.size>0){_tlShowOnly=true;render()}
}
function _tlClickCluster(key,idsStr){
  var ids=idsStr.split(',').map(function(x){return+x||x});
  if(_tlActiveCluster&&_tlActiveCluster.key===key){_tlClearAll();return}
  _tlActiveCluster={key:key,ids:ids};
  _tlChecked=new Set(ids);
  _tlShowOnly=true;
  render();
}
function _tlClearAll(){_tlActiveCluster=null;_tlShowOnly=false;_tlChecked=new Set();render()}
function _tlPrevD(){
  if(_tlViewStart<=1){_tlPrevM();return}
  _tlViewStart--;render();
}
function _tlNextD(){
  var D=_tlDim();
  if(_tlViewStart>=D-30+2){_tlNextM();return}
  _tlViewStart++;render();
}
function _tlPrevM(){
  var m=_tlGetMonth()-1;if(m<1)m=12;
  _iaamFilters.month=''+m;_tlViewStart=1;_tlClearAll();
}
function _tlNextM(){
  var m=_tlGetMonth()+1;if(m>12)m=1;
  _iaamFilters.month=''+m;_tlViewStart=1;_tlClearAll();
}

// 0.43 (L1, L2; cele cinci schimbari aprobate de user) - cronologia pe zile in AMBELE moduri: o singura functie de geometrie, _tlPos(data, start,
// end) -> procentul inceputului zilei in perioada [start, end] (capetele incluse; in afara, 0 / 100; zile intregi in UTC, fara schimbarea orei).
// „An” = 1 ian – 31 dec, „Luna” = zilele afisate ale lunii. Barele (internare, infectie, antibiotice) au left / width in procente pe o singura
// pista (_tlLane), cu liniile de luna si de trimestru („An”), weekendul estompat („Luna”) si „azi” ca linie rosie (rolul alarm). Antetul
// imparte aceeasi latime pe zile (celula unei luni = zilele ei), deci pista si antetul au aceeasi geometrie. Pana la 0.42: celule de luna /
// zi cu max-width, in „An” barele umpleau luni intregi.
function _tlPos(date,start,end){var a=_tlDayN(start),b=_tlDayN(end),x=_tlDayN(date);if(a==null||b==null||x==null||b<a)return null;return Math.max(0,Math.min(100,(x-a)/(b-a+1)*100))}
// intervalele unui caz, ca date: internarea (fara externare: pana azi doar in anul cazului, altfel ziua internarii — regula v13.46), infectia
// (confirmarea → negativarea, altfel externarea, altfel o zi), antibioticele (primul start → ultimul stop; fara date: infectia → externarea)
function _tlRanges(r,today){
  today=today||new Date();
  var adm=r.date_admission?parseDate(r.date_admission):null,dis=r.date_discharge?parseDate(r.date_discharge):null;
  var hS=adm,hE=adm?(dis||(today>=adm&&today.getFullYear()===(r.year||adm.getFullYear())?today:adm)):null;
  var iS=(r.date_confirmed?parseDate(r.date_confirmed):null)||adm||(r.month?new Date(r.year||today.getFullYear(),r.month-1,1):null);
  var neg=r.date_negativare?parseDate(r.date_negativare):null;
  var iE=iS?(neg||dis||iS):null;if(iS&&iE&&iE<iS)iE=iS;
  var aS=null,aE=null;
  if(!r.no_antibiotic&&r.antibiotics&&r.antibiotics.length){
    var any=false;
    r.antibiotics.forEach(function(atb){var sd=atb.date_start?parseDate(atb.date_start):null,ed=atb.date_stop?parseDate(atb.date_stop):null;
      if(sd){any=true;if(!aS||sd<aS)aS=sd}if(ed){any=true;if(!aE||ed>aE)aE=ed}});
    if(!any){aS=iS;aE=hE||iE}else{if(aS&&!aE)aE=hE||iE;if(aE&&!aS)aS=iS}
    if(aS&&aE&&aE<aS)aE=aS;
  }
  return {hS:hS,hE:hE,iS:iS,iE:iE,aS:aS,aE:aE};
}
// textul de pe bara (title): internare → externare, debutul infectiei, perioada de antibiotice, sectia
function _tlTitle(r,R,isEN){var f=function(d){return d?fmtDate(dateISO(d)):'—'};var t=[];
  if(R.hS)t.push((isEN?'Admission: ':'Internare: ')+f(R.hS)+' → '+(r.date_discharge?f(R.hE):(isEN?'not discharged':'neexternat')));
  var on=r.date_symptom_onset?parseDate(r.date_symptom_onset):null;
  if(on||R.iS)t.push((isEN?'Infection onset: ':'Debutul infectiei: ')+f(on||R.iS));
  if(R.aS)t.push((isEN?'Antibiotics: ':'Antibiotice: ')+f(R.aS)+' → '+f(R.aE));
  t.push((isEN?'Ward: ':'Sectia: ')+rSec(r.section));
  return t.join(' · ');
}
// pista unui caz pe perioada [S, E]: barele cu left / width in procente si, la click, cazul la pasul potrivit
function _tlLane(c,S,E,o){
  var a=_tlDayN(S),T=_tlDayN(E)-a+1,id=_jsArg(c.r.id),title=esc(_tlTitle(c.r,c.R,o.isEN));
  var pc=function(n){return Math.max(0,Math.min(100,(n-a)/T*100))};
  var bar=function(cls,s,e,style,step){if(s==null||e==null)return '';s=Math.max(s,a);e=Math.min(e,a+T-1);if(e<s)return '';
    var l=pc(s),w=pc(e+1)-l;return '<div class="tl-bar '+cls+'" style="left:'+l.toFixed(3)+'%;width:'+w.toFixed(3)+'%;'+style+'" title="'+title+'" onclick="editIAAM('+id+','+step+')"></div>'};
  var h='<div class="tl-lane">'+o.grid;
  var R=c.R,hs=_tlDayN(R.hS),he=_tlDayN(R.hE),is=_tlDayN(R.iS),ie=_tlDayN(R.iE),as=_tlDayN(R.aS),ae=_tlDayN(R.aE);
  h+=bar('tl-bar-h',hs,he,'background:'+o.hospBg+';opacity:'+o.hospOp,1);
  // infectia si antibioticele: segmentele „doar infectie” / „infectie + antibiotice” (hasurat) / „doar antibiotice”
  var pts=[is,ie!=null?ie+1:null,as,ae!=null?ae+1:null].filter(function(x){return x!=null}).sort(function(x,y){return x-y});
  for(var k=0;k<pts.length-1;k++){var s0=pts[k],s1=pts[k+1]-1;if(s1<s0)continue;
    var inI=is!=null&&s0>=is&&s1<=ie,inA=as!=null&&s0>=as&&s1<=ae;
    if(inI&&inA)h+=bar('tl-bar-i',s0,s1,'background:'+o.hatchUrl,5);
    else if(inI)h+=bar('tl-bar-i',s0,s1,'background:'+o.infColor,2);
    else if(inA)h+=bar('tl-bar-i',s0,s1,'background:'+o.abxColor+';opacity:'+o.abxOp,5);
  }
  return h+o.now+'</div>';
}
// liniile perioadei (aceleasi pe fiecare rand): „An” — luna, cu trimestrul mai vizibil; „Luna” — weekendul; „azi” — linia rosie
function _tlGrid(S,E,year){var a=_tlDayN(S),b=_tlDayN(E),h='';
  if(year){for(var m=2;m<=12;m++){var d=new Date(S.getFullYear(),m-1,1);h+='<div class="tl-gl'+(m%3===1?' tl-gl-q':'')+'" style="left:'+_tlPos(d,S,E).toFixed(3)+'%"></div>'}}
  else{for(var n=a;n<=b;n++){var dd=new Date(n*864e5),dw=dd.getUTCDay();if(dw===0||dw===6)h+='<div class="tl-we" style="left:'+((n-a)/(b-a+1)*100).toFixed(3)+'%;width:'+(100/(b-a+1)).toFixed(3)+'%"></div>'}}
  return h;
}
function _tlNow(S,E){var t=new Date(),x=_tlDayN(t);if(x<_tlDayN(S)||x>_tlDayN(E))return '';return '<div class="tl-now" style="left:'+((_tlPos(t,S,E)+_tlPos(new Date(t.getFullYear(),t.getMonth(),t.getDate()+1),S,E))/2).toFixed(3)+'%"></div>'}

function _renderTimeline(allData,isEN){
  var DK=A.darkMode;
  var yr=A.year;
  // 0.32 - culorile din paleta temei (pal), aceleasi in legenda (canvas), in celule si in hasura SVG
  var infColor=pal('alarm');
  var hospBg=pal('info');var hospOp=DK?'0.30':'0.18';
  var hatchBg=encodeURIComponent(infColor);var hatchLine=encodeURIComponent(pal('ok'));
  var abxColor=pal('ok');var abxOp=DK?'0.5':'0.45';
  var hatchSvg='%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%278%27 height=%278%27%3E%3Crect width=%278%27 height=%278%27 fill=%27'+hatchBg+'%27/%3E%3Cline x1=%270%27 y1=%278%27 x2=%278%27 y2=%270%27 stroke=%27'+hatchLine+'%27 stroke-width=%273%27/%3E%3C/svg%3E';
  var hatchUrl="url('data:image/svg+xml,"+hatchSvg+"')";
  var isYearMode=_tlMode==='year';
  var MO_SHORT=isEN?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Ian','Feb','Mar','Apr','Mai','Iun','Iul','Aug','Sep','Oct','Nov','Dec'];

  if(isYearMode){
    // YEAR MODE: show all cases for the year, 12 month columns
    var cases=allData;
    var todayM=-1;var now=new Date();
    if(now.getFullYear()===yr)todayM=now.getMonth()+1;

    // Enrich with month ranges
    var _yS=new Date(yr,0,1),_yE=new Date(yr,11,31),_tod=new Date();
    var rows=cases.map(function(r){
      var admD=r.date_admission?new Date(r.date_admission+'T00:00:00'):null;
      var disD=r.date_discharge?new Date(r.date_discharge+'T00:00:00'):null;
      var confD=r.date_confirmed?new Date(r.date_confirmed+'T00:00:00'):null;
      var hS=admD&&admD.getFullYear()===yr?admD.getMonth()+1:(admD&&admD<new Date(yr,0,1)?1:null);
      // v13.46 FIX - fara data externarii NU mai intindem bara pana in decembrie (an trecut) — ramane la luna internarii.
      // Pentru anul curent pastram luna curenta (pacient inca internat), ceea ce e corect.
      var hE=disD&&disD.getFullYear()===yr?disD.getMonth()+1:(disD&&disD>new Date(yr,11,31)?12:(hS!=null?(todayM>0?todayM:hS):null));
      if(hS==null&&r.month)hS=r.month;
      if(hE==null&&hS!=null)hE=hS;
      // v13.46 FIX - fallback consistent cu tabelul: date_confirmed → r.month (luna raportarii) → luna internarii.
      // Inainte sarea peste r.month, deci tabelul si cronologia puteau arata luni diferite pentru acelasi caz.
      var iS=confD&&confD.getFullYear()===yr?confD.getMonth()+1:(confD&&confD<new Date(yr,0,1)?1:(r.month||hS||null));
      // v13.46 FIX - bara de infectie nu se mai intinde automat pana la externare/decembrie.
      // Capat: data negativarii daca exista, altfel externarea reala, altfel luna infectiei (eveniment punctual).
      var negD=r.date_negativare?new Date(r.date_negativare+'T00:00:00'):null;
      var iE=negD&&negD.getFullYear()===yr?negD.getMonth()+1:(disD?hE:iS);
      if(iE!=null&&iS!=null&&iE<iS)iE=iS;
      // Antibiotic month range
      var aS=null,aE=null;
      if(!r.no_antibiotic&&r.antibiotics&&r.antibiotics.length){
        var hasAnyDate=false;
        r.antibiotics.forEach(function(atb){
          if(atb.date_start){hasAnyDate=true;var sd=new Date(atb.date_start+'T00:00:00');if(sd.getFullYear()===yr){var sm=sd.getMonth()+1;if(aS==null||sm<aS)aS=sm}}
          if(atb.date_stop){hasAnyDate=true;var ed=new Date(atb.date_stop+'T00:00:00');if(ed.getFullYear()===yr){var em=ed.getMonth()+1;if(aE==null||em>aE)aE=em}}
        });
        // Fallback: antibiotics exist but no dates filled — use infection range
        if(!hasAnyDate){aS=iS;aE=hE}
        else{if(aS!=null&&aE==null)aE=hE;if(aE!=null&&aS==null)aS=iS}
      }
      var st=_tlStatus(r);
      var germs=(r.germeni&&r.germeni.length)?r.germeni.map(function(g){return g.name}).join(', '):(r.organism||'');
      var hasMDR=r.mdr||(r.germeni||[]).some(function(g){return g.mdr&&g.mdr!=='Nu'});
      return {r:r,hS:hS,hE:hE,iS:iS,iE:iE,aS:aS,aE:aE,st:st,germs:germs,hasMDR:hasMDR,R:_tlRanges(r,_tod)};   // hS…aE (luni) raman pentru clustere si ordine
    });
    var _tlSecField=window._tlSecField||'attribution';
    function _tlGetSec(r){if(_tlSecField==='attribution')return r.section_attribution||r.section;return r.section}
    rows.sort(function(a,b){return (rSec(_tlGetSec(a.r))||'').localeCompare(rSec(_tlGetSec(b.r))||'')||(a.hS||0)-(b.hS||0)});

    var clusters=_tlDetectClusters(rows);
    var cm={};clusters.forEach(function(cl){cl.ids.forEach(function(id){cm[id]=cl})});
    var secFilter=_iaamFilters.sec;
    var visRows=rows;
    if(secFilter)visRows=visRows.filter(function(c){return c.r.section===secFilter});
    if(_tlShowOnly)visRows=visRows.filter(function(c){return _tlChecked.has(c.r.id)});

    var h='<div class="tl-wrap">';
    // Nav (year mode: just year arrows + mode toggle)
    h+='<div class="tl-nav">';
    h+=(isEN?'<button class="tl-nav-btn" onclick="A.year--;_tlViewStart=1;render()" title="Previous year">'+ico('chevrons-left','solo')+'</button>':'<button class="tl-nav-btn" onclick="A.year--;_tlViewStart=1;render()" title="An anterior">'+ico('chevrons-left','solo')+'</button>');
    h+='<div class="tl-nav-label">'+yr+'</div>';
    h+=(isEN?'<button class="tl-nav-btn" onclick="A.year++;_tlViewStart=1;render()" title="Next year">'+ico('chevrons-right','solo')+'</button>':'<button class="tl-nav-btn" onclick="A.year++;_tlViewStart=1;render()" title="An urmator">'+ico('chevrons-right','solo')+'</button>');
    // 0.33 (60): Luna / An si „Grupeaza dupa” = pastile mici (tabBar), handlerele de azi
    h+='<div class="tl-mode">'+tabBar([{id:'month',label:T('tl_luna_btn'),onclick:"_tlMode='month';_tlViewStart=1;render()"},{id:'year',label:T('tl_an_btn'),onclick:"_tlMode='year';render()"}],'year','pill','tb-inline')+'</div>';
    // Toggle: Reporting section vs Attribution section
    h+='<div class="tl-grp">';
    h+='<span class="tl-grp-l">'+(isEN?'Group by:':'Grupeaza dupa:')+'</span>';
    h+=tabBar([{id:'section',label:(isEN?'Reporting':'Raportoare'),onclick:"window._tlSecField='section';render()"},{id:'attribution',label:(isEN?'Attribution':'Dobandire'),onclick:"window._tlSecField='attribution';render()"}],_tlSecField==='section'?'section':'attribution','pill','tb-inline');
    h+='</div>';
    h+='</div>';
    h+=_tlBuildLegend(DK);

    if(cases.length===0){
      h+='<div class="tl-empty">'+T('tl_no_cases')+'</div></div>';
      return h;
    }

    h+='<div class="tl-card">';
    // Clusters alert
    h+='<div class="tl-alert-box" id="tlAlert"'+(clusters.length>0?' style="display:block"':'')+'>';
    if(clusters.length>0){
      h+=ico('triangle-alert')+'<b>'+clusters.length+' '+T('tl_clustere_susp')+':</b> ';
      clusters.forEach(function(cl){
        var isA=_tlActiveCluster&&_tlActiveCluster.key===cl.key;
        h+='<span class="tl-cluster-link'+(isA?' active-cluster':'')+(cl.crossSection?' cross-sec':'')+'" title="'+esc((cl.sections||[]).join(', '))+(isEN?(cl.crossSection?' — DIFFERENT wards, check whether there is a real epidemiological link':' — same ward'):(cl.crossSection?' — sectii DIFERITE, verifica daca exista legatura epidemiologica reala':' — aceeasi sectie'))+'" onclick="_tlClickCluster('+_jsArg(cl.key)+','+_jsArg(cl.ids.join(','))+')">'+esc(cl.pathogen)+' ('+cl.ids.length+(cl.crossSection?', '+(cl.sections||[]).length+(isEN?' wards':' sectii'):'')+')</span> ';
      });
    }
    h+='</div>';
    // Filter banner
    h+='<div class="tl-filter-banner" id="tlFilterBanner"';
    if(!_tlActiveCluster&&!_tlShowOnly)h+='>';
    else if(_tlActiveCluster){
      var acl=clusters.find(function(c){return c.key===_tlActiveCluster.key});
      h+=' style="display:flex"><b>'+T('tl_filtru')+':</b> '+(acl?esc(acl.pathogen):'?')+' \u2014 '+(acl?acl.ids.length:'?')+' '+T('tl_cazuri_in')+' '+(acl?esc(acl.sections.join(', ')):'?');
      h+='<button class="tl-clear-btn" onclick="_tlClearAll()">&#10005; '+T('tl_arata_toate')+'</button>';
    } else if(_tlShowOnly){
      h+=' style="display:flex"><b>'+T('tl_filtru')+':</b> '+_tlChecked.size+' '+T('tl_selectate').toLowerCase();
      h+='<button class="tl-clear-btn" onclick="_tlClearAll()">&#10005; '+T('tl_arata_toate')+'</button>';
    }
    h+='</div>';
    // Toolbar
    h+='<div class="tl-toolbar">'+
      '<span class="tl-tb-label">'+T('tl_selectate')+':</span>'+
      '<span class="tl-tb-count">'+_tlChecked.size+'</span>'+
      '<div class="tl-tb-actions">'+
        '<button class="tl-tb-btn" onclick="_tlCheckAll(true)">'+T('tl_selecteaza_tot')+'</button>'+
        '<button class="tl-tb-btn" onclick="_tlCheckAll(false)">'+T('tl_deselecteaza')+'</button>'+
        '<button class="tl-tb-btn" onclick="_tlShowOnlySel()">'+(_tlShowOnly?T('tl_arata_toate'):T('tl_arata_selectate'))+'</button>'+
      '</div></div>';
    // Header — 12 luni, fiecare cu latimea zilelor ei (aceeasi geometrie ca pista)
    h+='<div class="tl-scroll"><div class="tl-hdr"><div class="tl-hdr-cb"><input type="checkbox" onchange="_tlCheckAll(this.checked)"></div>'+
      '<div class="tl-hdr-spacer">'+(isEN?'Patient':'Pacient')+'</div><div class="tl-hdr-days">';
    for(var mi=1;mi<=12;mi++){
      h+='<div class="tl-hdr-d'+(mi===todayM?' tl-today':'')+'" style="flex:'+new Date(yr,mi,0).getDate()+' 1 0">'+MO_SHORT[mi-1]+'</div>';
    }
    h+='</div><div class="tl-hdr-status">Status</div></div>';
    var _lo={isEN:isEN,hospBg:hospBg,hospOp:hospOp,infColor:infColor,abxColor:abxColor,abxOp:abxOp,hatchUrl:hatchUrl,grid:_tlGrid(_yS,_yE,true),now:_tlNow(_yS,_yE)};
    // Body
    h+='<div class="tl-body">';
    var lastS='',tA=0,tC=0,tD=0;
    visRows.forEach(function(c){
      var secName=rSec(_tlGetSec(c.r));
      if(secName!==lastS){h+='<div class="tl-sec-sep">'+esc(secName)+'</div>';lastS=secName}
      if(c.st==='c'||c.st==='n')tA++;
      if(c.st==='i')tC++;
      if(c.st==='d')tD++;
      var catLabel='';
      try{var cl2=iaamCatLabel(c.r.iaam_category||c.r.infection_type);catLabel=cl2?cl2.split(' \u2014 ')[0]||cl2:''}catch(e){}
      h+='<div class="tl-row"><div class="tl-row-cb"><input type="checkbox" data-id="'+esc(c.r.id)+'"'+(_tlChecked.has(c.r.id)?' checked':'')+' onchange="_tlCheck('+_jsArg(c.r.id)+')"></div>';
      h+='<div class="tl-row-info" onclick="editIAAM('+_jsArg(c.r.id)+')">';
      if(cm[c.r.id])h+='<div class="tl-cluster-dot"></div>';
      h+='<span class="tl-r-id">'+(esc(c.r.patient_initials)||esc(c.r.patient)||'P-'+esc(c.r.id))+'</span>';
      h+='<span class="tl-r-type">'+esc(catLabel)+'</span>';
      if(c.hasMDR)h+='<span class="tl-mdr">MDR</span>';
      h+='</div>';
      // Pista — pe zile (_tlLane)
      h+=_tlLane(c,_yS,_yE,_lo);
      var stCls=(_tlStMap[c.st]||['tl-st-n'])[0];
      h+='<div class="tl-row-st"><span class="tl-st '+stCls+'">'+T(_tlStLabel[c.st]||'tl_nou')+'</span></div>';
      h+='</div>';
    });
    h+='</div></div>';
    // Footer
    var mdrC=visRows.filter(function(c){return c.hasMDR}).length;
    var mdrP=visRows.length?Math.round(mdrC/visRows.length*100):0;
    h+='<div class="tl-footer">'+
      '<span>'+T('tl_afisate')+': <span class="tl-fv">'+visRows.length+'/'+rows.length+'</span></span>'+
      '<span>'+T('tl_active')+': <span class="tl-fv tl-fv-av">'+tA+'</span></span>'+
      '<span>'+T('tl_inchise')+': <span class="tl-fv tl-fv-ok">'+tC+'</span></span>'+
      (tD>0?'<span>'+T('tl_deces')+': <span class="tl-fv tl-fv-al">'+tD+'</span></span>':'')+
      '<span>MDR: <span class="tl-fv tl-fv-n">'+mdrP+'%</span></span>'+
      (clusters.length>0?'<span>Clusters: <span class="tl-fv tl-fv-al">'+clusters.length+'</span></span>':'')+
    '</div>';
    h+='</div></div>';
    return h;
  }

  // MONTH MODE
  var mo=_tlGetMonth(),D=new Date(yr,mo,0).getDate();
  var moStart=new Date(yr,mo-1,1),moEnd=new Date(yr,mo-1,D);
  var todayD=-1;var now2=new Date();
  if(now2.getFullYear()===yr&&now2.getMonth()+1===mo)todayD=now2.getDate();
  var vEnd=Math.min(_tlViewStart+30,D);

  // Filter cases overlapping this month
  var cases=allData.filter(function(r){
    if(r.month===mo)return true;
    var adm=r.date_admission?new Date(r.date_admission+'T00:00:00'):null;
    var dis=r.date_discharge?new Date(r.date_discharge+'T00:00:00'):null;
    if(!adm)return false;
    var end=dis||moEnd;
    return adm<=moEnd&&end>=moStart;
  });

  // Enrich with day positions
  var _mS=new Date(yr,mo-1,_tlViewStart),_mE=new Date(yr,mo-1,vEnd),_mTod=new Date();
  var rows=cases.map(function(r){
    var hS=_tlParseDay(r.date_admission,mo,yr);
    var hE=_tlParseDay(r.date_discharge,mo,yr)||D;
    var iS=_tlParseDay(r.date_confirmed,mo,yr)||hS;
    var iE=hE;
    // Antibiotic date range
    var aS=null,aE=null;
    if(!r.no_antibiotic&&r.antibiotics&&r.antibiotics.length){
      var hasAnyDate=false;
      r.antibiotics.forEach(function(atb){
        var s=_tlParseDay(atb.date_start,mo,yr);
        var e=_tlParseDay(atb.date_stop,mo,yr);
        if(s!=null){hasAnyDate=true;if(aS==null||s<aS)aS=s}
        if(e!=null){hasAnyDate=true;if(aE==null||e>aE)aE=e}
      });
      // Fallback: antibiotics exist but no dates filled — use infection range
      if(!hasAnyDate){aS=iS;aE=hE}
      else{if(aS!=null&&aE==null)aE=hE;if(aE!=null&&aS==null)aS=iS}
    }
    var st=_tlStatus(r);
    var germs=(r.germeni&&r.germeni.length)?r.germeni.map(function(g){return g.name}).join(', '):(r.organism||'');
    var hasMDR=r.mdr||(r.germeni||[]).some(function(g){return g.mdr&&g.mdr!=='Nu'});
    return {r:r,hS:hS,hE:hE,iS:iS,iE:iE,aS:aS,aE:aE,st:st,germs:germs,hasMDR:hasMDR,R:_tlRanges(r,_mTod)};   // hS…aE (zile) raman pentru clustere si ordine
  });
  var _tlSecField=window._tlSecField||'attribution';
  function _tlGetSec(r){if(_tlSecField==='attribution')return r.section_attribution||r.section;return r.section}
  rows.sort(function(a,b){return (rSec(_tlGetSec(a.r))||'').localeCompare(rSec(_tlGetSec(b.r))||'')||(a.iS||0)-(b.iS||0)});

  var clusters=_tlDetectClusters(rows);
  var cm={};clusters.forEach(function(cl){cl.ids.forEach(function(id){cm[id]=cl})});

  var secFilter=_iaamFilters.sec;
  var visRows=rows;
  if(secFilter)visRows=visRows.filter(function(c){var s=_tlGetSec(c.r);return s===secFilter||c.r.section===secFilter});
  if(_tlShowOnly)visRows=visRows.filter(function(c){return _tlChecked.has(c.r.id)});

  var h='<div class="tl-wrap">';

  // Nav
  h+='<div class="tl-nav">'+
    '<button class="tl-nav-btn" onclick="_tlPrevM()" title="'+(CFG.lang==='en'?'Previous month':'Luna anterioara')+'">'+ico('chevrons-left','solo')+'</button>'+
    '<button class="tl-nav-btn" onclick="_tlPrevD()" title="'+(CFG.lang==='en'?'Previous day':'Ziua anterioara')+'">'+ico('chevron-left','solo')+'</button>'+
    '<div class="tl-nav-label">'+MO[mo-1]+' '+yr+'</div>'+
    '<button class="tl-nav-btn" onclick="_tlNextD()" title="'+(CFG.lang==='en'?'Next day':'Ziua urmatoare')+'">'+ico('chevron-right','solo')+'</button>'+
    '<button class="tl-nav-btn" onclick="_tlNextM()" title="'+(CFG.lang==='en'?'Next month':'Luna urmatoare')+'">'+ico('chevrons-right','solo')+'</button>';
  // Mode toggle
  // 0.33 (60): Luna / An si „Grupeaza dupa” = pastile mici (tabBar), handlerele de azi
  h+='<div class="tl-mode">'+tabBar([{id:'month',label:T('tl_luna_btn'),onclick:"_tlMode='month';render()"},{id:'year',label:T('tl_an_btn'),onclick:"_tlMode='year';_tlViewStart=1;render()"}],'month','pill','tb-inline')+'</div>';
  // Toggle: Reporting section vs Attribution section
  h+='<div class="tl-grp">';
  h+='<span class="tl-grp-l">'+(isEN?'Group by:':'Grupeaza dupa:')+'</span>';
  h+=tabBar([{id:'section',label:(isEN?'Reporting':'Raportoare'),onclick:"window._tlSecField='section';render()"},{id:'attribution',label:(isEN?'Attribution':'Dobandire'),onclick:"window._tlSecField='attribution';render()"}],_tlSecField==='section'?'section':'attribution','pill','tb-inline');
  h+='</div>';
  h+='</div>';

  h+=_tlBuildLegend(DK);

  if(cases.length===0){
    h+='<div class="tl-empty">'+T('tl_no_cases')+'</div></div>';
    return h;
  }

  h+='<div class="tl-card">';

  // Alert box
  h+='<div class="tl-alert-box" id="tlAlert"'+(clusters.length>0?' style="display:block"':'')+'>';
  if(clusters.length>0){
    h+=ico('triangle-alert')+'<b>'+clusters.length+' '+T('tl_clustere_susp')+':</b> ';
    clusters.forEach(function(cl){
      var isA=_tlActiveCluster&&_tlActiveCluster.key===cl.key;
      h+='<span class="tl-cluster-link'+(isA?' active-cluster':'')+(cl.crossSection?' cross-sec':'')+'" title="'+esc((cl.sections||[]).join(', '))+(isEN?(cl.crossSection?' — DIFFERENT wards, check whether there is a real epidemiological link':' — same ward'):(cl.crossSection?' — sectii DIFERITE, verifica daca exista legatura epidemiologica reala':' — aceeasi sectie'))+'" onclick="_tlClickCluster('+_jsArg(cl.key)+','+_jsArg(cl.ids.join(','))+')">'+esc(cl.pathogen)+' ('+cl.ids.length+(cl.crossSection?', '+(cl.sections||[]).length+(isEN?' wards':' sectii'):'')+')</span> ';
    });
  }
  h+='</div>';

  // Filter banner
  h+='<div class="tl-filter-banner" id="tlFilterBanner"';
  if(!_tlActiveCluster&&!_tlShowOnly)h+='>';
  else if(_tlActiveCluster){
    var acl=clusters.find(function(c){return c.key===_tlActiveCluster.key});
    h+=' style="display:flex"><b>'+T('tl_filtru')+':</b> '+(acl?esc(acl.pathogen):'?')+' \u2014 '+(acl?acl.ids.length:'?')+' '+T('tl_cazuri_in')+' '+(acl?esc(acl.sections.join(', ')):'?');
    h+='<button class="tl-clear-btn" onclick="_tlClearAll()">&#10005; '+T('tl_arata_toate')+'</button>';
  } else if(_tlShowOnly){
    h+=' style="display:flex"><b>'+T('tl_filtru')+':</b> '+_tlChecked.size+' '+T('tl_selectate').toLowerCase();
    h+='<button class="tl-clear-btn" onclick="_tlClearAll()">&#10005; '+T('tl_arata_toate')+'</button>';
  }
  h+='</div>';

  // Toolbar
  h+='<div class="tl-toolbar">'+
    '<span class="tl-tb-label">'+T('tl_selectate')+':</span>'+
    '<span class="tl-tb-count">'+_tlChecked.size+'</span>'+
    '<div class="tl-tb-actions">'+
      '<button class="tl-tb-btn" onclick="_tlCheckAll(true)">'+T('tl_selecteaza_tot')+'</button>'+
      '<button class="tl-tb-btn" onclick="_tlCheckAll(false)">'+T('tl_deselecteaza')+'</button>'+
      '<button class="tl-tb-btn" onclick="_tlShowOnlySel()">'+(_tlShowOnly?T('tl_arata_toate'):T('tl_arata_selectate'))+'</button>'+
    '</div></div>';

  // Header — day cells
  h+='<div class="tl-scroll"><div class="tl-hdr"><div class="tl-hdr-cb"><input type="checkbox" onchange="_tlCheckAll(this.checked)"></div>'+
    '<div class="tl-hdr-spacer">'+(isEN?'Patient':'Pacient')+'</div><div class="tl-hdr-days">';
  for(var d=_tlViewStart;d<=vEnd;d++){
    var dow=new Date(yr,mo-1,d).getDay();var isT=d===todayD;
    h+='<div class="tl-hdr-d'+(isT?' tl-today':'')+(dow===0||dow===6?' tl-weekend':'')+'">'+
      (d%5===1||isT||d===1||d===D?d:'')+'</div>';
  }
  h+='</div><div class="tl-hdr-status">Status</div></div>';

  var _lo={isEN:isEN,hospBg:hospBg,hospOp:hospOp,infColor:infColor,abxColor:abxColor,abxOp:abxOp,hatchUrl:hatchUrl,grid:_tlGrid(_mS,_mE,false),now:_tlNow(_mS,_mE)};
  // Body rows
  h+='<div class="tl-body">';
  var lastS='',tA=0,tC=0,tD=0;
  visRows.forEach(function(c){
    var secName=rSec(_tlGetSec(c.r));
    if(secName!==lastS){h+='<div class="tl-sec-sep">'+esc(secName)+'</div>';lastS=secName}
    if(c.st==='c'||c.st==='n')tA++;
    if(c.st==='i')tC++;
    if(c.st==='d')tD++;

    var catLabel='';
    try{var cl2=iaamCatLabel(c.r.iaam_category||c.r.infection_type);catLabel=cl2?cl2.split(' \u2014 ')[0]||cl2:''}catch(e){}

    h+='<div class="tl-row"><div class="tl-row-cb"><input type="checkbox" data-id="'+esc(c.r.id)+'"'+(_tlChecked.has(c.r.id)?' checked':'')+' onchange="_tlCheck('+_jsArg(c.r.id)+')"></div>';
    h+='<div class="tl-row-info" onclick="editIAAM('+_jsArg(c.r.id)+')">';
    if(cm[c.r.id])h+='<div class="tl-cluster-dot"></div>';
    h+='<span class="tl-r-id">'+(esc(c.r.patient_initials)||esc(c.r.patient)||'P-'+esc(c.r.id))+'</span>';
    h+='<span class="tl-r-type">'+esc(catLabel)+'</span>';
    if(c.hasMDR)h+='<span class="tl-mdr">MDR</span>';
    h+='</div>';

    // Pista — pe zile (_tlLane)
    h+=_tlLane(c,_mS,_mE,_lo);

    // Status pill
    var stCls=(_tlStMap[c.st]||['tl-st-n'])[0];
    h+='<div class="tl-row-st"><span class="tl-st '+stCls+'">'+T(_tlStLabel[c.st]||'tl_nou')+'</span></div>';
    h+='</div>';
  });
  h+='</div></div>';

  // Footer
  var mdrC=visRows.filter(function(c){return c.hasMDR}).length;
  var mdrP=visRows.length?Math.round(mdrC/visRows.length*100):0;
  h+='<div class="tl-footer">'+
    '<span>'+T('tl_afisate')+': <span class="tl-fv">'+visRows.length+'/'+rows.length+'</span></span>'+
    '<span>'+T('tl_active')+': <span class="tl-fv tl-fv-av">'+tA+'</span></span>'+
    '<span>'+T('tl_inchise')+': <span class="tl-fv tl-fv-ok">'+tC+'</span></span>'+
    (tD>0?'<span>'+T('tl_deces')+': <span class="tl-fv tl-fv-al">'+tD+'</span></span>':'')+
    '<span>MDR: <span class="tl-fv tl-fv-n">'+mdrP+'%</span></span>'+
    (clusters.length>0?'<span>Clusters: <span class="tl-fv tl-fv-al">'+clusters.length+'</span></span>':'')+
  '</div>';

  h+='</div></div>';
  return h;
}

// Paint legend canvases after DOM render
(function(){
  var _origRender=window.render;
  if(_origRender){
    // 0.38 (P8): invelitoarea intoarce promisiunea lui render() (ui.js). Din v14.0 o pierdea, deci `await render()` nu astepta pagina noua:
    // cine cauta un element al paginii dupa await gasea pagina veche (masurat la 0.38 P6: click pe celula paginii principale, tabelul lipsea).
    window.render=function(){
      var r=_origRender();
      if(_tlOpen)setTimeout(function(){_tlPaintLegend(A.darkMode)},50);
      return r;
    };
  }
})()

