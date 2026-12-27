// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Analysis Engine — Heuristic
// ═════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// A1-05 (v13.61) — om-zilele s-au mutat in Statistici Spital la v12.35, dar analizele au ramas
// pe campul vechi din inregistrarile de deseuri. Rezultat: numitor 0, deci rata IAAM si
// densitatea consumului de antibiotice lipseau din Raportul Anual, tacut, de 25 de versiuni.
// Acum sursa e hospital_activity (adusa in collectAllData), iar campul vechi ramane doar
// cadere de siguranta pentru bazele care inca il au completat.
function getTotalOmZile(deseuri){return (deseuri||[]).reduce((s,r)=>s+(+r.om_zile||0),0)}
function getTotalZileSpit(deseuri){return (deseuri||[]).reduce((s,r)=>s+(+r.zile_spit||0),0)}
function _zilePacient(omZile,deseuri){
  if(omZile>0)return omZile;
  return getTotalZileSpit(deseuri)||getTotalOmZile(deseuri)||0;
}
function ratePer1000(cases,days){return days>0?(cases/days*1000):null}
function pct(n,d){return d>0?((n/d)*100):0}

// 0.43 (T2) - P (optional) = perioada raportului, {ro:'trimestrul II 2026', en:'Q2 2026'}: o da runAllAnalysis doar cand collectAllData a primit o
// perioada (raportul trimestrial). Fara P textele raman cele de pana acum (Raportul Anual, analizele Word), byte cu byte; cu P fraza spune perioada
// in locul anului si nu mai spune „anul nu este incheiat”.
function _anPeriod(y,m1,m2){var q=(m2-m1===2&&m1%3===1)?(m1+2)/3:0;
  if(m1===1&&m2===12)return {ro:'anul '+y,en:String(y),q:0};   // 0.43 (T3): PV-ul anual pe aceleasi functii
  return q?{ro:'trimestrul '+['I','II','III','IV'][q-1]+' '+y,en:'Q'+q+' '+y,q:q}:{ro:periodLabel(m1,m2)+' '+y,en:periodLabel(m1,m2)+' '+y,q:0}}
function analyzeIAAM(ia,prevIa,deseuri,omZile,outbreaks,per,P,hd){
  var isEN=CFG.lang==='en';
  const R={narrative:[],alerts:[],recommendations:[],insights:[]};
  // v0.7 - cazurile infirmate nu sunt IAAM (nici in numar, nici in rata), ca in Statistici si Obiective.
  // per = perioada anului in curs („ian–sep”); atunci prevIa e ACEEASI perioada din anul anterior.
  const _cp=(hd&&hd.iaCmp)||null;if(_cp)prevIa=_cp.prev;   // dupa 1.3: doar lunile cu date in ambii ani
  ia=iaamRateCases(ia);if(prevIa)prevIa=iaamRateCases(prevIa);var pl=per?per+' '+(A.year-1):'';
  const n=ia.length,mdr=ia.filter(r=>r.mdr).length,zileSpit=_zilePacient(omZile,deseuri);
  // 1.0 G3 (N2 ii, §9.1): numarul anului ramane totalul (n); rata si comparatia merg pe lunile cu zile-pacient (hd.iaR, hd.iaPer), cu numarul lor
  // in aceeasi propozitie. Fara hd (apelurile vechi), ca pana acum.
  const hR=(hd&&hd.iaR)?iaamRateCases(hd.iaR).length:n,hPer=(hd&&hd.iaPer)||'';if(hPer)pl=hPer+' '+(A.year-1);
  const hC=_cp?iaamRateCases(_cp.cur).length:hR;if(_cp)pl=_cp.label+' '+(A.year-1);   // numarul din anul raportului pe lunile comparate
  const rate=ratePer1000(hR,zileSpit);const prevN=prevIa?prevIa.length:null;
  R.rate=rate;R.zileSpit=zileSpit; // expose for reports
  // 1.0 G5 (punctul 2a Fable): fraza de singular la un singur caz (verb si acord), in ambele limbi; pluralul ramane textul de pana acum
  // cate au un germen inregistrat; pana la 1.3 fraza spunea despre toate ca sunt „confirmate clinic si microbiologic”, fara sa verifice
  const _g=ia.filter(iaamHasOrganism).length,
    _gEn=!n?'':n===1?(_g?', with an identified organism':', with no identified organism'):_g===n?', all with an identified organism':', '+(_g||'none')+' with an identified organism',
    _gRo=!n?'':n===1?(_g?', cu germen identificat':', fara germen identificat'):_g===n?', toate cu germen identificat':', '+(_g||'niciunul')+' cu germen identificat';
  const _iaEn=n===1?'1 healthcare-associated infection (HAI) case was identified and reported at '+CFG.hospital_name+_gEn+'.'
      :n+' healthcare-associated infection (HAI) cases were identified and reported at '+CFG.hospital_name+_gEn+'.',
    _iaRo=n===1?'la nivelul '+CFG.hospital_name+' a fost identificat si raportat 1 caz de infectie asociata asistentei medicale (IAAM)'+_gRo+'.'
      :'la nivelul '+CFG.hospital_name+' au fost identificate si raportate '+n+(_roDe(n)?' de':'')+' cazuri de infectii asociate asistentei medicale (IAAM)'+_gRo+'.';
  let intro=P?(isEN?'In '+P.en+', '+_iaEn:'In '+P.ro+', '+_iaRo):(isEN?'In '+A.year+(per?' ('+per+')':'')+', '+_iaEn:'In anul '+A.year+(per?' ('+per+')':'')+', '+_iaRo);
  if(rate!==null)intro+=(hPer&&hR!==n
    ?(isEN?' The calculated incidence rate is '+rate.toFixed(2)+'\u2030 (cases/1000 patient-days) on '+hPer+' ('+hR+' cases, the months with patient-days).':' Rata de incidenta calculata este de '+rate.toFixed(2).replace('.',',')+'\u2030 (cazuri/1000 zile-pacient) pe '+hPer+' ('+roNum(hR,'cazuri','caz')+', lunile cu zile-pacient).')
    :(isEN?' The calculated incidence rate is '+rate.toFixed(2)+'\u2030 (cases/1000 patient-days).':' Rata de incidenta calculata este de '+rate.toFixed(2).replace('.',',')+'\u2030 (cazuri/1000 zile-pacient).'));
  var _hOut=(hd&&hd.iaOut&&typeof haOutsideNote==='function')?haOutsideNote(hd.iaOut.n,hd.iaOut.missing,hd.iaOut.y,isEN):'';if(_hOut)intro+=' '+_hOut;
  R.narrative.push(intro);
  // 1.0 G5-f: (a) singularul la 1 („1 case”, „1 caz”; pana aici „1 cases”, „1 cazuri”); (b) punctul 2 al verificarii Fable: cand rata si comparatia
  // merg pe lunile cu zile-pacient (hPer), fraza nu mai spune „aceeasi perioada a anului anterior” (cititorul o intelege ca ian–nov), ci lunile si
  // motivul: „Fata de ian–sep 2025 (lunile din 2026 cu zile-pacient; 37 de cazuri)”; (c) alerta de crestere compara hR cu prevN (aceleasi luni),
  // nu totalul anului (pana aici „de la 37 la 45” cand comparatia era 37 fata de 38)
  if(pl&&prevN!==null&&prevN>0){const ch=hC-prevN;const pc=((ch/prevN)*100).toFixed(0);
    // varianta cu lunile doar cand chiar lipsesc luni fara zile-pacient (haP.missing); un trimestru intreg (iaPer = „Jul–Sep”) ramane „aceeasi perioada”
    const _hMiss=!!(hd&&hd.haP&&hd.haP.missing&&hd.haP.missing.length);
    const _y=A.year,_lead=_cp?(isEN?'Compared with '+pl+' (the months with data in both years; '+_cas(prevN,true)+', compared with '+hC+' in '+_y+')':'Fata de '+pl+' (lunile cu date in ambii ani; '+_cas(prevN,false)+', fata de '+hC+' in '+_y+')'):_hMiss?(isEN?'Compared with '+pl+' (the months of '+_y+' with patient-days; '+_cas(prevN,true)+')':'Fata de '+pl+' (lunile din '+_y+' cu zile-pacient; '+_cas(prevN,false)+')')
      :(isEN?'Compared with the same period of the previous year ('+pl+': '+_cas(prevN,true)+')':'Fata de aceeasi perioada a anului anterior ('+pl+': '+_cas(prevN,false)+')');
    const _open=yearLastMonth(_y)<12||_y===new Date().getFullYear();   // 1.2: raportul unui an incheiat (facut in ianuarie) nu mai spune ca anul nu e incheiat
    if(ch>0){R.narrative.push(isEN?_lead+', there is an increase of '+_cas(ch,true)+' (+'+pc+'%).':_lead+', se constata o crestere cu '+_cas(ch,false)+' (+'+pc+'%).');R.alerts.push({level:'amber',text:isEN?'HAI increase vs '+pl+': from '+prevN+' to '+_cas(hC,true)+' (+'+pc+'%).':'Crestere IAAM fata de '+pl+': de la '+prevN+' la '+_cas(hC,false)+' (+'+pc+'%).'});}
    else if(ch<0&&P){R.narrative.push(isEN?_lead+', there is a decrease of '+_cas(Math.abs(ch),true)+' ('+pc+'%).':_lead+', se constata o scadere cu '+_cas(Math.abs(ch),false)+' ('+pc+'%).');}
    else if(ch<0){R.narrative.push(isEN?_lead+', there is a decrease of '+_cas(Math.abs(ch),true)+' ('+pc+'%)'+(_open?'; the year is not over':'')+'.':_lead+', se constata o scadere cu '+_cas(Math.abs(ch),false)+' ('+pc+'%)'+(_open?'; anul nu este incheiat':'')+'.');}   // 0.40 M7a (N5, din CPIAAM 14.4)
    else{R.narrative.push(_cp?(isEN?'The number of cases is the same as in '+pl+' (the months with data in both years).':'Numarul de cazuri este identic cu '+pl+' (lunile cu date in ambii ani).'):_hMiss?(isEN?'The number of cases is the same as in '+pl+' (the months of '+_y+' with patient-days).':'Numarul de cazuri este identic cu '+pl+' (lunile din '+_y+' cu zile-pacient).')
      :(isEN?'The number of cases is the same as in the same period of the previous year ('+pl+').':'Numarul de cazuri este identic cu aceeasi perioada a anului anterior ('+pl+').'));}}
  else if(prevN!==null&&prevN>0){const ch=hR-prevN;const pc=((ch/prevN)*100).toFixed(0);
    if(ch>0){R.narrative.push(isEN?'Compared with the previous year ('+_cas(prevN,true)+'), there is an increase of '+_cas(ch,true)+' (+'+pc+'%).':'Fata de anul anterior ('+_cas(prevN,false)+'), se constata o crestere cu '+_cas(ch,false)+' (+'+pc+'%).');R.alerts.push({level:'amber',text:isEN?'HAI increase: from '+prevN+' to '+_cas(hR,true)+' (+'+pc+'%).':'Crestere IAAM: de la '+prevN+' la '+_cas(hR,false)+' (+'+pc+'%).'});}
    else if(ch<0){R.narrative.push(isEN?'Compared with the previous year ('+_cas(prevN,true)+'), there is a decrease of '+_cas(Math.abs(ch),true)+' ('+pc+'%), reflecting the effectiveness of the measures.':'Fata de anul anterior ('+_cas(prevN,false)+'), se constata o scadere cu '+_cas(Math.abs(ch),false)+' ('+pc+'%), reflectand eficienta masurilor.');}
    else{R.narrative.push(isEN?'The number of cases is the same as in the previous year.':'Numarul de cazuri este identic cu anul anterior.');}}
  if(n>0){const _ms=iaamMdrStats(ia),mdrPct=_ms.pct||0;   // 1.2: din cazurile cu germeni care pot fi MDR
    if(mdr>0){R.narrative.push(isEN?'Multidrug-resistant organisms (MDR): '+_cas(mdr,true)+', '+mdrPct.toFixed(1)+'% of the '+_ms.elig+' with organisms that can be MDR.':'Germeni multirezistenti (MDR): '+_cas(mdr,false)+', '+mdrPct.toFixed(1).replace('.',',')+' % din cele '+_ms.elig+' cu germeni care pot fi MDR.');
      if(mdrPct>50)R.alerts.push({level:'red',text:mdrPct.toFixed(0)+(isEN?'% of the HAI with organisms that can be MDR are MDR.':'% din IAAM cu germeni care pot fi MDR sunt MDR.')});}
    const sc={};ia.forEach(r=>{const sn=rSec(r.section);sc[sn]=(sc[sn]||0)+1});
    const sorted=Object.entries(sc).sort((a,b)=>b[1]-a[1]);const topSec=sorted[0];
    if(topSec&&topSec[1]>1){const tp=pct(topSec[1],n);R.narrative.push(isEN?'Ward with the highest number of cases: '+topSec[0]+' ('+topSec[1]+' cases, '+tp.toFixed(1)+'% of total).':'Sectia cu cel mai mare numar de cazuri: '+topSec[0]+' ('+roNum(topSec[1],'cazuri','caz')+', '+tp.toFixed(1).replace('.',',')+' % din total).');}
    // v13.43 - import = dobandit in afara internarii curente, EXCLUDE comunitara + necunoscut/nespecificat (nu sunt import confirmat)
    const importN=ia.filter(r=>r.origin&&r.origin!=='internare_curenta'&&r.origin!=='comunitara'&&r.origin!=='nespecificat').length;
    const importPct=pct(importN,n);
    if(importPct>50){R.narrative.push(isEN?importPct.toFixed(1)+'% of cases are associated with previous admissions — imported risk.':importPct.toFixed(1).replace('.',',')+' % din cazuri sunt asociate internarilor anterioare — import de risc.');R.insights.push(isEN?'Most HAI = imported risk.':'Majoritatea IAAM = import de risc.');}
    const oc={};ia.forEach(r=>{if(r.organism)oc[r.organism]=(oc[r.organism]||0)+1});
    const topOrg=Object.entries(oc).sort((a,b)=>b[1]-a[1]);
    if(topOrg.length>0)R.narrative.push((isEN?'Aetiological spectrum: ':'Spectrul etiologic: ')+topOrg.map(([o,c])=>o+' ('+c+')').join(', ')+'.');
    // v13.94 (G-13) - focarele se tin in modulul Focare (store `outbreaks`), nu doar in bifa de pe fisa.
    var _nOut=(outbreaks||[]).length;
    if(_nOut>0)R.insights.push(_nOut+(isEN?' outbreaks recorded in the Outbreaks module.':' focare inregistrate in modulul Focare.'));
    else if(!ia.some(r=>r.outbreak==='da'))R.insights.push(isEN?'No epidemiological outbreaks were identified.':'Nu s-au identificat focare epidemiologice.');
  }else{R.narrative.push(isEN?'No HAI cases were reported in this period.':'Nu au fost raportate cazuri IAAM in aceasta perioada.');}
  if(mdr>0)R.recommendations.push(isEN?'Strengthen the Antibiotic Stewardship programme.':'Consolidarea programului de utilizare judicioasa a antibioticelor.');
  if(n>0)R.recommendations.push(isEN?'Continue active HAI surveillance.':'Continuarea supravegherii active a IAAM.');
  R.recommendations.push(isEN?'Periodic staff training on HAI prevention.':'Instruirea periodica a personalului privind prevenirea IAAM.');
  return R;
}

function analyzeAutocontrol(au,prevAu,P){
  var isEN=CFG.lang==='en';
  const R={narrative:[],alerts:[],recommendations:[],insights:[]};
  const n=au.length,c=au.filter(p=>p.result==='conform').length,nc=n-c;const confRate=pct(c,n);
  // 1.0 G5 (2a): singularul (o proba, o conforma / neconforma), in ambele limbi
  const _auEn=(n===1?'1 microbiological sample was collected':n+' microbiological samples were collected'),_auRo=(n===1?'a fost recoltata 1 proba microbiologica':'au fost recoltate '+roNum(n,'probe microbiologice')),
    _auCnt=function(E){return E?c+' compliant, '+nc+' non-compliant':(c===1?'1 conforma':c+' conforme')+', '+(nc===1?'1 neconforma':nc+' neconforme')};   // 1.0 G5 (2a Fable): fara „de” la adjectivele din paranteza; singularul ramane
  if(P)R.narrative.push(isEN?'In '+P.en+', '+_auEn+'. Overall compliance rate: '+(n?confRate.toFixed(1)+'%':'—')+' ('+_auCnt(true)+').':'In '+P.ro+' '+_auRo+'. Rata globala de conformitate: '+(n?confRate.toFixed(1).replace('.',',')+' %':'—')+' ('+_auCnt(false)+').');
  // 1.0 G5 (2b Fable): fara probe, „—”, ca ramura cu perioada (era „0,0 %”)
  else R.narrative.push(isEN?'In '+A.year+', '+_auEn+'. Overall compliance rate: '+(n?confRate.toFixed(1)+'%':'—')+' ('+_auCnt(true)+').':'In anul '+A.year+', '+_auRo+'. Rata globala de conformitate: '+(n?confRate.toFixed(1).replace('.',',')+' %':'—')+' ('+_auCnt(false)+').');
  if(confRate>=90)R.insights.push(isEN?'Compliance >90% — optimal level.':'Conformitate >90% — nivel optim.');
  // 1.0 G5-f (9): cifrele cu zecimale din alertele romanesti cu virgula (fnd); pana aici „Conformitate 87.5%” si in romana
  else if(confRate>=80)R.alerts.push({level:'amber',text:isEN?'Compliance '+fnd(confRate,1)+'% — below the 90% threshold.':'Conformitate '+fnd(confRate,1)+'% — sub pragul de 90%.'});
  else if(n>0)R.alerts.push({level:'red',text:isEN?'Compliance '+fnd(confRate,1)+'% — below 80%!':'Conformitate '+fnd(confRate,1)+'% — sub 80%!'});
  const byType={};au.forEach(r=>{const pn=rProbe(r.probe_type);if(!byType[pn])byType[pn]={t:0,nc:0};byType[pn].t++;if(r.result==='neconform')byType[pn].nc++});
  const problemTypes=Object.entries(byType).filter(([,d])=>d.nc>0&&pct(d.nc,d.t)>15).sort((a,b)=>pct(b[1].nc,b[1].t)-pct(a[1].nc,a[1].t));
  if(problemTypes.length>0){R.narrative.push((isEN?'Sample types with high non-compliance: ':'Tipuri cu neconformitate ridicata: ')+problemTypes.map(([t,d])=>t+' ('+d.nc+'/'+d.t+')').join('; ')+'.');
    problemTypes.forEach(([t,d])=>{R.alerts.push({level:pct(d.nc,d.t)>25?'red':'amber',text:t+': '+pct(d.nc,d.t).toFixed(0)+(isEN?'% non-compliance.':'% neconformitate.')});});}
  const handHygieneType=CFG.probe_types.find(p=>/maini|hand/.test(sn(p).toLowerCase()));   // v0.2 EU: 'Staff hands' in editia EU
  if(handHygieneType&&byType[sn(handHygieneType)]?.nc>0)R.recommendations.push(isEN?'Retrain staff on hand hygiene.':'Re-instruirea personalului privind igiena mainilor.');
  R.recommendations.push(isEN?'Maintain the quarterly microbiological quality control programme.':'Mentinerea programului de autocontrol trimestrial.');
  return R;
}

function analyzeDeseuri(de,prevDe,omZile,P,wR){
  var isEN=CFG.lang==='en';
  const R={narrative:[],alerts:[],recommendations:[],insights:[]};
  const totD=de.reduce((s,r)=>s+CFG.waste_codes.reduce((a,w)=>a+(+r[w.id]||0),0),0);
  const omZ=_zilePacient(omZile,de);const indicator=(wR&&omZile>0)?wR.perDay:(omZ>0?(totD/omZ):null);   // 1.2: wR (collectAllData.wasteR)
  // 1.0 G0-c (N9): indicatorul se scrie in aceeasi unitate ca Statistici, Deseuri, dashboard-ul, PV-ul si Raportul Anual, kg / 1000 zile-pacient
  // (pana la 1.0 aici era kg / zi-pacient: „1.36” langa „1,355.97” in alte documente). Pragul alertei (1,5 kg / zi-pacient, fara sursa) a iesit la 1.0 G5-f.
  var ind1000=indicator!==null?indicator*1000:null;
  if(P)R.narrative.push(isEN?'Total medical waste, '+P.en+': '+fnd(totD,1)+' kg.'+(ind1000!==null?' Indicator: '+fnd(ind1000,2)+' kg waste/1000 patient-days'+((wR&&wR.part)||'')+'.':''):'Total deseuri medicale, '+P.ro+': '+fnd(totD,1)+' kg.'+(ind1000!==null?' Indicator: '+fnd(ind1000,2)+' kg deseuri/1000 zile-pat'+((wR&&wR.part)||'')+'.':''));
  else R.narrative.push(isEN?'Total medical waste '+A.year+': '+fnr(totD,2)+' kg.'+(ind1000!==null?' Indicator: '+fnd(ind1000,2)+' kg waste/1000 patient-days'+((wR&&wR.part)||'')+'.':''):'Total deseuri medicale '+A.year+': '+fnr(totD,2)+' kg.'+(ind1000!==null?' Indicator: '+fnd(ind1000,2)+' kg deseuri/1000 zile-pat'+((wR&&wR.part)||'')+'.':''));
  // 1.0 G5-f: alerta „Indicator deseuri … depaseste 1.500” (1,5 kg / zi-pacient, fara sursa) a iesit — decizia userului (o tinta fara sursa iese, ca S2 / S4)
  // v0.4 - codurile standard au category:'periculos', nu dangerous:true (acelasi test ca pagina Deseuri),
  // deci procentul iesea mereu 0,0 %.
  const dangerous=de.reduce((s,r)=>s+CFG.waste_codes.filter(w=>w.category==='periculos'||w.dangerous).reduce((a,w)=>a+(+r[w.id]||0),0),0);
  if(totD>0)R.narrative.push(isEN?'Hazardous waste: '+pct(dangerous,totD).toFixed(1)+'% of total.':'Deseuri periculoase: '+pct(dangerous,totD).toFixed(1).replace('.',',')+' % din total.');
  R.recommendations.push(isEN?'Maintain monthly monitoring by waste code.':'Mentinerea monitorizarii lunare pe coduri.');
  R.recommendations.push(isEN?'Annual correlation with activity indicators.':'Corelarea anuala cu indicatorii de activitate.');
  return R;
}

function analyzeBiocide(bi,P){
  var isEN=CFG.lang==='en';
  const R={narrative:[],alerts:[],recommendations:[],insights:[]};
  const si=bi.filter(b=>b.type==='stoc_initial').reduce((s,b)=>s+(+b.value_lei||0),0);
  const intr=bi.filter(b=>b.type==='intrare').reduce((s,b)=>s+(+b.value_lei||0),0);
  const ies=bi.filter(b=>b.type==='iesire').reduce((s,b)=>s+(+b.value_lei||0),0);
  const stocF=si+intr-ies;const budget=CFG.biocide_budget||0;
  // cu P: doar fluxurile perioadei (stocul la inceputul perioadei il socoteste raportul, din inregistrarile anului)
  if(P)R.narrative.push(isEN?'Biocides, '+P.en+': receipts '+fn(Math.round(intr))+' '+CUR+', consumption '+fn(Math.round(ies))+' '+CUR+'.':'Biocide, '+P.ro+': intrari '+fn(Math.round(intr))+' '+CUR+', consum '+fn(Math.round(ies))+' '+CUR+'.');
  else R.narrative.push(isEN?'Biocide balance '+A.year+': opening stock '+Math.round(si).toLocaleString('en-GB')+' '+CUR+', receipts '+Math.round(intr).toLocaleString('en-GB')+' '+CUR+', consumption '+Math.round(ies).toLocaleString('en-GB')+' '+CUR+', closing stock '+Math.round(stocF).toLocaleString('en-GB')+' '+CUR+'.':'Balanta biocide '+A.year+': stoc initial '+Math.round(si).toLocaleString('ro-RO')+' '+CUR+', intrari '+Math.round(intr).toLocaleString('ro-RO')+' '+CUR+', consum '+Math.round(ies).toLocaleString('ro-RO')+' '+CUR+', stoc final '+Math.round(stocF).toLocaleString('ro-RO')+' '+CUR+'.');
  if(budget>0&&!(P&&P.q)){const ut=pct(ies,budget);   // 0.43 (T2): bugetul e anual, deci nu se compara cu consumul unui trimestru
    R.narrative.push(isEN?'Of the budget of '+budget.toLocaleString('en-GB')+' '+CUR+', '+ut.toFixed(1)+'% was used.':'Din bugetul de '+budget.toLocaleString('ro-RO')+' '+CUR+', s-au utilizat '+ut.toFixed(1).replace('.',',')+' %.');
    if(ut>100)R.alerts.push({level:'red',text:(isEN?'Biocide consumption exceeds the budget by ':'Consum biocide depaseste bugetul cu ')+(ut-100).toFixed(0)+'%.'});}
  if(P&&P.q)R.recommendations.push(isEN?'Estimate the biocide requirements for the next quarter from this quarter’s consumption.':'Fundamentarea necesarului de biocide pentru trimestrul urmator, pe baza consumului din acest trimestru.');
  else R.recommendations.push((isEN?'Estimate the requirements for ':'Fundamentarea necesarului pentru anul ')+(A.year+1)+'.');
  return R;
}

// 0.43 (T1, D8) - luna (lunile) din care face parte o inregistrare, pe store, pentru filtrul pe perioada al lui collectAllData:
// luna salvata (IAAM, deseuri, biocide, consum ATB); la autocontrol luna, altfel trimestrul (ca genTrimestrial si rAuto); la audituri
// trimestrul salvat (auditurile agregate pe trimestru), altfel data; instruirile dupa data, focarele dupa data debutului (parseDate,
// data locala). Un trimestru = cele trei luni ale lui: intra intr-o perioada doar daca toate trei sunt in ea. null = fara luna (nu intra).
var _CAD_DATE={trainings:'date',outbreaks:'date_start'};
function _cadMonths(store,r){
  var q=function(x){x=+x;return x>=1&&x<=4?[3*x-2,3*x-1,3*x]:null};
  var dm=function(v){var d=v?parseDate(v):null;return d?[d.getMonth()+1]:null};
  if(store==='audits')return r.quarter?q(r.quarter):dm(r.date);
  if(_CAD_DATE[store])return dm(r[_CAD_DATE[store]]);
  if(+r.month>=1&&+r.month<=12)return [+r.month];
  return store==='autocontrol'&&r.quarter?q(r.quarter):null;
}
// lista de (an, luni) a unei perioade si filtrul ei; o perioada care incepe inainte de ianuarie trece in anul anterior
function _cadYear(store,r){return store==='trainings'?trainingYear(r):r.year}   // 0.43 (T3): instruirile pe anul datei
function _cadPick(list,store,yr,months){var set={};months.forEach(function(m){set[m]=1});
  return list.filter(function(r){if(_cadYear(store,r)!==yr)return false;var ms=_cadMonths(store,r);return !!ms&&ms.every(function(m){return set[m]})})}
function _cadRange(m1,m2){var a=[];for(var m=m1;m<=m2;m++)a.push(m);return a}
// collectAllData(an) - tot anul (ca pana la 0.42; testul pe egalitate profunda in test_pure.js).
// collectAllData(an, {m1, m2}) - 0.43 (T1, D8): aceleasi chei, cu ia / au / de / bi / atb / audits / trainings / outbreaks pe lunile m1..m2 si
// omZile pe aceeasi perioada; pps si obiectivele raman pe an (nu au luna). In plus m1, m2 si:
//   pPrev = perioada anterioara de aceeasi lungime (T1 2026 -> T4 2025, peste an), cu aceleasi chei si omZile, plus segs [{year, m1, m2}] si label;
//   pIaP / pAuP / pDeP = aceeasi perioada din anul trecut (regula 0.7: in anul in curs pana la luna curenta, yearLastMonth), period / prevLabel la fel.
// pIa / pAu / pDe raman anul trecut intreg (linia de referinta din graficele lunare), ca fara perioada.
async function collectAllData(year,opts){
  var P=null;
  if(opts){var m1=+opts.m1,m2=+opts.m2;
    if(!(m1>=1&&m2<=12&&m1<=m2&&m1===Math.floor(m1)&&m2===Math.floor(m2)))throw new Error('collectAllData: perioada invalida '+JSON.stringify(opts));
    P={m1:m1,m2:m2}}
  const all={};for(const s of ['iaam','autocontrol','deseuri','biocide','audits','trainings','atb_consum','outbreaks'])all[s]=await ga(s);
  const _yr=(s)=>P?_cadPick(all[s],s,year,_cadRange(P.m1,P.m2)):all[s].filter(r=>_cadYear(s,r)===year);
  const ia=_yr('iaam'),au=_yr('autocontrol'),
    de=_yr('deseuri'),bi=_yr('biocide'),
    pps=(await ga('pps')).filter(r=>r.year===year);
  const audits=_yr('audits'),
    trainings=_yr('trainings'),
    atb=_yr('atb_consum'),
    objectives=(await ga('objectives')).filter(r=>r.year===year&&r.active!==false),
    outbreaks=_yr('outbreaks');
  // v13.94 (G-06) - starea obiectivelor se calculeaza la randare in obiective.js si nu se persista;
  // raportul citea `progress`/`status`, campuri inexistente, deci toate ieseau „0% Nerealizat".
  // Se calculeaza aici, o data, cu aceiasi helperi ca pagina Obiective.
  for(const o of objectives){
    try{
      // v0.12 - aceeasi valoare ca pagina Obiective (Auto, cu valoarea manuala cand calculul n-are date)
      if((o.source_type==='auto'||o.source_type==='manual')&&typeof _objCurrentValue==='function')o._currentValue=await _objCurrentValue(o,year);
      if(o.source_type&&typeof _getObjStatus==='function')o._status=_getObjStatus(o._currentValue,o.target,o.operator);
    }catch(e){o._status='neinregistrat'}
  }
  const pIa=all.iaam.filter(r=>r.year===year-1),pAu=all.autocontrol.filter(r=>r.year===year-1),
    pDe=all.deseuri.filter(r=>r.year===year-1);
  // v0.7 - anul in curs e incomplet: comparatiile cu anul anterior se fac pe ACEEASI perioada (pIaP/pAuP/pDeP);
  // pIa/pAu/pDe raman anul intreg, pentru linia de referinta din graficele lunare.
  const lm=yearLastMonth(year);
  // 1.2 (verificarea de ansamblu): autocontrolul si deseurile se compara cu aceleasi luni din anul trecut pana la ultima luna CU DATE a anului (nu pana
  // la luna de azi, 12 in decembrie si intr-un an incheiat): ian–sep fata de un an intreg arata o scadere care nu exista. dddR = perioada ratei
  // DDD / 100 (dddPeriod: luni cu consum si zile-pacient) si rata ei; o singura sursa pentru analize, rapoarte si comparatii.
  const _wasteQ=r=>(CFG.waste_codes||[]).some(w=>+r[w.id]>0);
  const _ddd=async segs=>{const D={pd:null,months:[],out:[],rate:null};if(typeof dddPeriod!=='function')return D;let t=0;
    for(const s of segs){const p=await dddPeriod(all.atb_consum,s.year,'',_cadRange(s.m1,s.m2)),q=dddRateOn(all.atb_consum.filter(r=>r.year===s.year),p);
      if(p.pd){D.pd=(D.pd||0)+p.pd;t+=q*p.pd/100}D.months=D.months.concat(p.months);D.out=D.out.concat(p.out)}
    D.rate=D.pd>0?t/D.pd*100:null;return D};
  const _was=async(a,b)=>typeof wasteRates==='function'?wasteRates(all.deseuri,await getHospitalActivity(year),year,_cadRange(a,b)):null;   // 1.2: lunile cu cantitati si zile-pacient
  // eticheta perioadei unei rate cand nu acopera toate lunile cu zile-pacient ale perioadei: ' (ian–sep)', altfel ''
  const _part=(R,h)=>{if(R)R.part=(h&&!h.none&&R.months.length&&R.months.length<h.months.length)?' ('+haMonthsLabel(R.months)+')':'';return R};
  const _omz=async(y,a,b)=>{try{if(typeof getOmZileForPeriod==='function')return await getOmZileForPeriod(y,a,b)||0}catch(e){}return 0};
  if(P){
    // aceeasi perioada din anul trecut, pana la luna curenta in anul in curs (o perioada care n-a inceput inca: intreaga)
    const me=lm>=P.m1?Math.min(P.m2,lm):P.m2,same=_cadRange(P.m1,me);
    const period=periodLabel(P.m1,me),prevLabel=period+' '+(year-1);
    // 1.0 G3 (N2 ii): IAAM pe lunile cu zile-pacient ale perioadei, in ambii ani (haPeriod); celelalte module pe perioada, ca pana acum
    const haP=(typeof haPeriod==='function')?await haPeriod(year,P.m1,P.m2):null;
    const pIaP=_cadPick(all.iaam,'iaam',year-1,haP&&!haP.none?haP.months:same),_upTo=(L,h)=>{const e=dataLastMonth(L,year,h);return e?_cadRange(P.m1,Math.min(me,e)):same},_ma=_upTo(au),_md=_upTo(de,_wasteQ),
      pAuP=_cadPick(all.autocontrol,'autocontrol',year-1,_ma),pDeP=_cadPick(all.deseuri,'deseuri',year-1,_md);
    // perioada anterioara de aceeasi lungime: lunile de dinainte de m1, cu trecere in anul anterior
    const L=P.m2-P.m1+1,segs=[];
    for(let k=L;k>=1;k--){let m=P.m1-k,y=year;if(m<1){m+=12;y=year-1}
      const s=segs[segs.length-1];if(s&&s.year===y&&s.m2===m-1)s.m2=m;else segs.push({year:y,m1:m,m2:m})}
    const pPrev={segs:segs,m1:segs[0].m1,m2:segs[segs.length-1].m2,label:segs.map(s=>periodLabel(s.m1,s.m2)+' '+s.year).join(' + '),omZile:0};
    const PK={ia:'iaam',au:'autocontrol',de:'deseuri',bi:'biocide',atb:'atb_consum',audits:'audits',trainings:'trainings',outbreaks:'outbreaks'};
    Object.keys(PK).forEach(k=>{pPrev[k]=[]});
    for(const s of segs){
      Object.keys(PK).forEach(k=>{pPrev[k]=pPrev[k].concat(_cadPick(all[PK[k]],PK[k],s.year,_cadRange(s.m1,s.m2)))});
      pPrev.omZile+=await _omz(s.year,s.m1,s.m2);
    }
    pPrev.dddR=await _ddd(segs);
    const omZile=await _omz(year,P.m1,P.m2);
    return Object.assign({ia,au,de,bi,pps,audits,trainings,atb,objectives,outbreaks,pIa,pAu,pDe,omZile,lm,period,prevLabel,pIaP,pAuP,pDeP,pAuLabel:haMonthsLabel(_ma)+' '+(year-1),dddR:_part(await _ddd([{year,m1:P.m1,m2:P.m2}]),haP),wasteR:_part(await _was(P.m1,P.m2),haP),m1:P.m1,m2:P.m2,pPrev,year},_haKeys(haP,ia,year),_iaCmp(haP,same,ia,pIaP,all.iaam,year),_auCmp(_ma,au,pAuP,all.autocontrol,year));
  }
  const _inP=r=>!(r.month>lm),period=lm<12?periodLabel(1,Math.max(lm,1)):'';
  // 1.0 G3 (N2 ii): comparatia IAAM pe lunile M(y) cu zile-pacient, in ambii ani (haPeriod); autocontrolul si deseurile ca pana acum
  const haP=(typeof haPeriod==='function')?await haPeriod(year,1,12):null;
  const pIaP=(haP&&!haP.none)?haInMonths(pIa,haP.months).filter(_inP):(lm<12?pIa.filter(_inP):pIa),_eA=dataLastMonth(au,year)||lm,_eD=dataLastMonth(de,year,_wasteQ)||lm,
    _to=(store,L,e)=>e<12?_cadPick(L,store,year-1,_cadRange(1,Math.max(e,1))):L,pAuP=_to('autocontrol',pAu,_eA),pDeP=_to('deseuri',pDe,_eD),_lab=e=>e<12?periodLabel(1,Math.max(e,1))+' '+(year-1):'';
  const prevLabel=period?period+' '+(year-1):'';
  // Numitorul comun al tuturor ratelor, din sursa unica (Statistici Spital).
  const omZile=await _omz(year,1,12);
  return Object.assign({ia,au,de,bi,pps,audits,trainings,atb,objectives,outbreaks,pIa,pAu,pDe,omZile,lm,period,prevLabel,pIaP,pAuP,pDeP,pAuLabel:_lab(_eA),dddR:_part(await _ddd([{year,m1:1,m2:12}]),haP),wasteR:_part(await _was(1,12),haP)},_haKeys(haP,ia,year),_iaCmp(haP,_cadRange(1,Math.max(lm,1)),ia,pIaP,all.iaam,year),_auCmp(_cadRange(1,Math.max(_eA,1)),au,pAuP,all.autocontrol,year));
}
// 1.0 G3 (N2 ii) - cheile perioadei ratei IAAM in collectAllData: haP (haPeriod), iaR = cazurile din lunile M (numaratorul ratei; ia ramane totalul),
// iaPer = eticheta lunilor M cand nu sunt toate lunile anului / perioadei, iaOut = {n, missing, y} cazurile din lunile fara zile-pacient.
function _haKeys(haP,ia,year){
  if(!haP)return {};
  var iaR=haP.none?ia:haInMonths(ia,haP.months),miss={};haP.missing.forEach(function(m){miss[m]=1});
  var nOut=iaamRateCases(ia).filter(function(r){return !!miss[+r.month]}).length;
  return {haP:haP,iaR:iaR,iaPer:(haP.none||(!haP.missing.length&&haP.months.length===12))?'':haP.label,iaOut:{n:nOut,missing:haP.missing,y:year}};   // an intreg introdus: fara eticheta, ca pana acum
}
// dupa 1.3 - comparatia cazurilor cu anul trecut cand lunile de mai sus nu au toate date in ambii ani: registrul IAAM a inceput mai tarziu decat ele
// (regStart; cele de dinainte nu sunt „0 cazuri”), sau anul raportului nu are nicio zi-pacient (atunci pana la ultima luna cu cazuri). iaCmp =
// {cur, prev, label}: cazurile celor doi ani pe lunile comune; lipseste cand toate lunile raman (comparatia de pana acum). Aceleasi luni ca in
// tabelul de comparatie al rapoartelor (_tqCompare).
function _iaCmp(haP,same,ia,pIaP,allIa,year){
  if(!haP)return {};
  var e=haP.none?dataLastMonth(allIa,year):12,base=haP.none?same:haP.months,ms=regMonths(base.filter(function(m){return m<=e}),year-1,regStart(allIa,function(r){return [r.year,r.month]}));
  if(ms.length===base.length)return {};
  return {iaCmp:{cur:ms.length?haInMonths(ia,ms):[],prev:ms.length?haInMonths(pIaP,ms):[],label:haMonthsLabel(ms),y:year-1}};
}
// la fel pentru probele microbiologice (registrul lor inceput in cursul anului trecut): auCmp = {cur, prev, label}, aceleasi luni in ambii ani
function _auCmp(months,au,pAuP,allAu,year){
  var ms=regMonths(months,year-1,regStart(allAu,function(r){var m=_cadMonths('autocontrol',r);return m&&m.length?[r.year,m[0]]:null}));
  if(!ms.length||ms.length===months.length)return {};
  return {auCmp:{cur:_cadPick(au,'autocontrol',year,ms),prev:_cadPick(pAuP,'autocontrol',year-1,ms),label:haMonthsLabel(ms)+' '+(year-1)}};
}
// 0.43 (T2) - cu perioada (collectAllData(an, {m1, m2})) analizele primesc P si scriu perioada; fara ea, apelurile de pana acum, neschimbate.
function runAllAnalysis(d){var P=d.m1?_anPeriod(d.year||A.year,d.m1,d.m2):undefined;
  return{iaam:analyzeIAAM(d.ia,d.pIaP||d.pIa,d.de,d.omZile,d.outbreaks,d.period,P,d),auto:analyzeAutocontrol(d.au,d.pAuP||d.pAu,P),deseuri:analyzeDeseuri(d.de,d.pDeP||d.pDe,d.omZile,P,d.wasteR),biocide:analyzeBiocide(d.bi,P),audituri:analyzeAudituri(d.audits,P),instruiri:analyzeInstruiri(d.trainings,P),atb:analyzeATB(d.atb,d.de,d.omZile,P,d.dddR),obiective:analyzeObiective(d.objectives)}}

// ═══ Analiza Audituri IPC ═══
function analyzeAudituri(audits,P){
  var isEN=CFG.lang==='en';
  const R={narrative:[],alerts:[],recommendations:[],insights:[]};
  if((!audits||!audits.length)&&P&&P.q){R.narrative.push(isEN?'No IPC audits were carried out in '+P.en+'.':'Nu au fost realizate audituri IPC in '+P.ro+'.');R.recommendations.push(isEN?'Schedule the IPC audits of the next quarter.':'Programarea auditurilor IPC din trimestrul urmator.');return R}
  if(!audits||!audits.length){R.narrative.push((isEN?'No IPC audits were carried out in ':'Nu au fost realizate audituri IPC in ')+A.year+'.');R.recommendations.push(isEN?'Schedule an audit calendar for next year.':'Programarea unui calendar de audituri pentru anul urmator.');return R}
  // 1.4: media pe auditurile cu procent (audAvg); cele fara se numara si se spun, nu intra ca 0 si nu declanseaza alerta. Fara niciunul, nicio medie.
  const avg=audAvg(audits),_noV=isEN?', without a compliance percentage.':', fara procent de conformitate.';
  // 1.0 G5 (2a): singularul, in ambele limbi
  const _naud=audits.length,_audEn=_naud===1?'1 IPC audit was carried out':_naud+' IPC audits were carried out',_audRo=_naud===1?'a fost realizat 1 audit IPC':'au fost realizate '+roNum(_naud,'audituri IPC');
  R.narrative.push((isEN?'In '+(P?P.en:A.year)+', '+_audEn:'In '+(P?P.ro:A.year)+' '+_audRo)+(avg===null?_noV:(isEN?'. Mean compliance: '+avg.toFixed(1)+'%.':'. Complianta medie: '+avg.toFixed(1).replace('.',',')+' %.')+
    (audNoPct(audits)?' '+audNoPctNote(audits,isEN):'')));
  // audit_type e ID de categorie IPC din v12.x; afisat brut dadea „- ipc_d908acacf8274ef1: ..."
  // v0.4 - si categoriile „Interventii impact major” (id fix hii_*), altfel iesea „hii_cvc” in raport.
  const _tn=t=>(typeof _audCatName==='function'&&/^(ipc|hii)_/.test(t))?_audCatName(t):t;
  const byType={};audits.forEach(a=>{const t=a.audit_type||a.type||'general';(byType[t]=byType[t]||[]).push(a)});
  Object.entries(byType).forEach(([t,L])=>{const n=L.length,v=audAvg(L);R.narrative.push('- '+_tn(t)+': '+(isEN?n+(n===1?' audit':' audits'):roNum(n,'audituri','audit'))+(v===null?_noV:isEN?', mean compliance '+Math.round(v)+'%.':', complianta medie '+Math.round(v)+' %.'))});
  if(avg!==null&&avg<80)R.alerts.push({level:'red',text:(isEN?'Mean audit compliance below 80%: ':'Complianta medie audituri sub 80%: ')+fnd(avg,1)+'%.'});   // 1.0 G5-f (9): fnd
  else if(avg!==null&&avg<90)R.alerts.push({level:'amber',text:(isEN?'Mean audit compliance below 90%: ':'Complianta medie audituri sub 90%: ')+fnd(avg,1)+'%.'});
  R.recommendations.push(isEN?'Continue the audit programme on a quarterly basis.':'Continuarea programului de audituri cu frecventa trimestriala.');
  return R;
}

// ═══ Analiza Instruire Personal ═══
function analyzeInstruiri(trainings,P){
  var isEN=CFG.lang==='en';
  const R={narrative:[],alerts:[],recommendations:[],insights:[]};
  if((!trainings||!trainings.length)&&P){R.narrative.push(isEN?'No training sessions were recorded in '+P.en+'.':'Nu au fost inregistrate instruiri in '+P.ro+'.');R.recommendations.push(isEN?'Plan the mandatory training sessions.':'Planificarea instruirilor obligatorii.');return R}
  if(!trainings||!trainings.length){R.narrative.push((isEN?'No training sessions were recorded in ':'Nu au fost inregistrate instruiri in ')+A.year+'.');R.recommendations.push(isEN?'Plan the mandatory training sessions.':'Planificarea instruirilor obligatorii.');return R}
  const totalParticipanti=trainings.reduce((s,t)=>s+(t.participants?.length||+t.participant_count||0),0);
  // 1.0 G5 (2a, 2b): singularul si „de” la numarul sesiunilor, in ambele limbi
  const _nt=trainings.length,_trEn=(_nt===1?'1 training session was held':_nt+' training sessions were held')+', with '+totalParticipanti+(totalParticipanti===1?' participant':' participants'),
    _trRo=(_nt===1?'a fost realizata 1 sesiune de instruire':'au fost realizate '+roNum(_nt,'sesiuni de instruire'))+', cu '+roNum(totalParticipanti,'participanti','participant');
  if(P)R.narrative.push(isEN?'In '+P.en+', '+_trEn+'.':'In '+P.ro+' '+_trRo+'.');
  else R.narrative.push(isEN?'In '+A.year+', '+_trEn+'.':'In '+A.year+' '+_trRo+'.');
  const byTopic={};trainings.forEach(t=>{const topic=t.topic||t.title||'General';byTopic[topic]=(byTopic[topic]||0)+1});
  if(Object.keys(byTopic).length>1){R.narrative.push((isEN?'Topics covered: ':'Tematici abordate: ')+Object.entries(byTopic).map(([t,n])=>t+' ('+n+')').join(', ')+'.')}
  R.recommendations.push(isEN?'Maintain the training programme according to the annual plan.':'Mentinerea programului de instruire conform planului anual.');
  return R;
}

// ═══ Analiza Consum Antibiotice ═══
// Inregistrarile de consum stocheaza cantitatea in grame si codul ATC; DDD si clasa AWaRe se
// DEDUC (calcDDD/atbAWaRe), nu sunt campuri salvate. Analiza citea r.ddd si r.aware, care nu
// au existat niciodata — de aici „Consum total: 0,0 DDD" pe date complete.
// 1.0 G3-d (b1): DDD-ul dupa calea inregistrarii (fosfomicina orala 3 g, IV 8 g); cale necunoscuta la fosfomicina = DDD necalculabil -> 0 aici
// (nu intra in nicio suma), iar gramele lui le da _dddUnkG, ca rapoartele sa le spuna.
// 1.0 G5-f: „1 case” / „1 caz”, altfel „N cases” / „N cazuri” (naratiunea IAAM; pana aici „1 cases”, „1 cazuri”)
// 1.0 G5 (punctul 2d Fable): in romana „de” intre numeral si substantiv cand ultimele doua cifre sunt 00 (dar nu la 0) sau 20–99 („37 de cazuri”,
// „100 de cazuri”, „101 cazuri”, „11 cazuri”).
function _cas(k,isEN){if(isEN)return k+' '+(k===1?'case':'cases');return roNum(k,'cazuri','caz')}   // 1.0 G5 (3): prin roNum (helpers.js)
function _dddRec(r){
  if(r.ddd!==undefined&&r.ddd!==null&&r.ddd!=='')return +r.ddd||0;
  if(typeof recDDD!=='function')return 0;
  var d=recDDD(r);return d===null?0:d;   // 1.0 D3: cantitatea in unitatea codului (MU la colistina)
}
// 1.0 G5 (punctul 2c Fable): DDD-ul unei inregistrari sau null cand nu se poate calcula (fosfomicina fara cale) — pentru ce pleaca la AI, unde
// ce nu se poate calcula lipseste, nu e 0. _dddRec ramane cu 0 pentru sume.
function _dddRecOrNull(r){
  if(r.ddd!==undefined&&r.ddd!==null&&r.ddd!=='')return +r.ddd||0;
  if(typeof recDDD!=='function')return null;
  return recDDD(r);   // 1.0 D3
}
function _dddUnkG(r){
  if(r.ddd!==undefined&&r.ddd!==null&&r.ddd!=='')return 0;
  // 1.0 D3: doar cantitatile fara cale (o inregistrare veche de colistina in grame nu e „fara cale”: o numara dddMuLegacyNote)
  if(typeof recDDD!=='function'||(typeof atbQtyLegacyMu==='function'&&atbQtyLegacyMu(r)))return 0;
  return recDDD(r)===null?(atbQty(r)||0):0;
}
function _awareRec(r){
  if(r.aware)return String(r.aware).charAt(0).toUpperCase();
  // 1.0 G3-d: calea inregistrarii (consumul are `route`); o inregistrare fara cale e „cale necunoscuta” la codurile clasificate dupa cale ('U')
  return (typeof atbAWaRe==='function')?atbAWaRe(r.atc,r.atb_name||r.name,r.route==null?'':r.route):'X';
}
function analyzeATB(atb,deseuri,omZile,P,dR){
  var isEN=CFG.lang==='en';
  const R={narrative:[],alerts:[],recommendations:[],insights:[]};
  if((!atb||!atb.length)&&P){R.narrative.push(isEN?'No antibiotic consumption data were recorded in '+P.en+'.':'Nu au fost inregistrate date de consum antibiotice in '+P.ro+'.');return R}
  if(!atb||!atb.length){R.narrative.push((isEN?'No antibiotic consumption data were recorded in ':'Nu au fost inregistrate date de consum antibiotice in ')+A.year+'.');return R}
  const totalDDD=atb.reduce((s,r)=>s+_dddRec(r),0);
  const zileSpit=_zilePacient(omZile,deseuri);
  // 1.2: dR (collectAllData.dddR) = rata pe lunile cu consum si zile-pacient; fara el (apelurile vechi) sau fara zile-pacient in Statistici, ca inainte
  const ddd100=(dR&&omZile>0)?dR.rate:(zileSpit>0?(totalDDD/zileSpit*100):null);
  R.narrative.push(isEN?'Total consumption: '+fnd(totalDDD,1)+' DDD.'+(ddd100!==null?' Consumption density: '+fnd(ddd100,2)+' DDD/100 patient-days'+((dR&&dR.part)||'')+'.':''):'Consum total: '+fnd(totalDDD,1)+' DDD.'+(ddd100!==null?' Densitatea consumului: '+fnd(ddd100,2)+' DDD/100 zile-pacient'+((dR&&dR.part)||'')+'.':''));   // 1.0 G0-c (N9): fnd
  const _do=(dR&&dR.rate!==null&&typeof dddOutsideNote==='function')?dddOutsideNote(dR,A.year,isEN):'';if(_do)R.narrative.push(_do);
  // AWaRe classification
  // AWaRe se deduce din ATC (atbAWaRe), la fel ca DDD-ul; r.aware nu exista in inregistrari.
  // Procentele se calculeaza pe numitorul ECDC (awareInScope: J01 + antimicrobienele AWaRe non-J01; 1.0 D6 b), ca in modulul Consum Antibiotice.
  const j01all=atb.filter(r=>awareInScope(atcRouteCanon(r.atc,r.atb_name,r.route))),j01=j01all.filter(r=>_awareRec(r)!=='U');   // 1.0 G3-d: 'U' in afara
  const j01DDD=j01.reduce((s,r)=>s+_dddRec(r),0),unkDDD=j01all.filter(r=>_awareRec(r)==='U').reduce((s,r)=>s+_dddRec(r),0);
  const access=j01.filter(r=>_awareRec(r)==='A').reduce((s,r)=>s+_dddRec(r),0);
  const watch=j01.filter(r=>_awareRec(r)==='W').reduce((s,r)=>s+_dddRec(r),0);
  const reserve=j01.filter(r=>_awareRec(r)==='R').reduce((s,r)=>s+_dddRec(r),0);
  if(j01DDD>0){
    const accessPct=pct(access,j01DDD);
    // 1.0 G3-d (b1): Watch si Reserve pe acelasi numitor ca Access (DDD J01 cu clasa cunoscuta), ca procentele sa se adune la 100; pana la b1
    // erau pe DDD-ul total (toate codurile si dozele fara cale), deci suma iesea sub 100 (sonda: 19,7 + 48,7 + 25,5 = 93,9)
    R.narrative.push(isEN?'AWaRe classification (WHO): Access '+accessPct.toFixed(1)+'%, Watch '+pct(watch,j01DDD).toFixed(1)+'%, Reserve '+pct(reserve,j01DDD).toFixed(1)+'%.':'Clasificare AWaRe (OMS): Access '+accessPct.toFixed(1).replace('.',',')+' %, Watch '+pct(watch,j01DDD).toFixed(1).replace('.',',')+' %, Reserve '+pct(reserve,j01DDD).toFixed(1).replace('.',',')+' %.');
    var _unk=(typeof awareUnknownNote==='function')?awareUnknownNote(unkDDD,isEN,(typeof dddUnkMap==='function')?dddUnkMap(atb):atb.reduce((s,r)=>s+_dddUnkG(r),0),(typeof atbQtyLegacyMu==='function')?atb.filter(atbQtyLegacyMu).length:0):'';if(_unk)R.narrative.push(_unk);   // 1.0 G3-d (b1: si gramele fara DDD)
    // 1.0 G3-d (b2): alerta rosie „Ponderea Access sub 60% (OMS recomanda >60%)” a iesit (60 % fara document); naratiunea are linia de referinta
    var _ref=(typeof bmRefText==='function'&&typeof accessTargetWhat==='function')?bmRefText('atb','access_global',isEN,accessTargetWhat(isEN)):'';if(_ref)R.narrative.push(_ref+'.');
  }
  R.recommendations.push(isEN?'Continue monitoring antibiotic consumption and promote rational prescribing.':'Continuarea monitorizarii consumului de antibiotice si promovarea prescrierii rationale.');
  return R;
}

// ═══ Analiza Obiective SMART ═══
// Shared objective classification — used by analysis, dashboard, rapoarte Word generators
// Single source of truth: achieved = status='achieved' OR progress>=100 (inclusive)
// partial = NOT achieved AND progress>=50 AND progress<100
// unmet = NOT achieved AND progress<50 (or 0)
// v13.94 (G-06) - obiectivele curente au `_status` (conform/atentie/neconform/neinregistrat), calculat
// in collectAllData cu helperii din obiective.js; `status`/`progress` raman doar pentru forma veche.
function isObjectiveAchieved(o){return !!o&&(o._status==='conform'||o.status==='achieved'||(+o.progress||0)>=100)}
function isObjectivePartial(o){if(!o||isObjectiveAchieved(o))return false;if(o._status)return o._status==='atentie';var p=+o.progress||0;return p>=50&&p<100}
function isObjectiveUnregistered(o){return !!o&&o._status==='neinregistrat'}
function _objLabel(o){if(!o)return '';return (CFG.lang==='en'?(o.title_en||o.title_ro):(o.title_ro||o.title_en))||o.name||o.title||''}
function _objTargetStr(o){if(!o||o.target===null||o.target===undefined||o.target==='')return '—';var op=o.operator==='gte'?'≥ ':(o.operator==='lte'?'≤ ':'');return op+o.target+((typeof _objUnit==='function'?_objUnit(o):o.unit)?' '+(typeof _objUnitLabel==='function'?_objUnitLabel(_objUnit(o)):o.unit):'')}
// 1.0 D6 (e): valoarea cu formatul paginii Obiective (fn: separatoarele limbii, zecimalele valorii — 63,04, nu 63 / 63.1)
function _objValueStr(o){if(!o)return '—';if(o._currentValue!==null&&o._currentValue!==undefined&&o._currentValue!=='')return fn(+o._currentValue)+((typeof _objUnit==='function'?_objUnit(o):o.unit)?' '+(typeof _objUnitLabel==='function'?_objUnitLabel(_objUnit(o)):o.unit):'');if(o.progress!==null&&o.progress!==undefined)return (+o.progress||0)+'%';return '—'}
function classifyObjectives(objectives){
  const arr=objectives||[];
  const achieved=arr.filter(isObjectiveAchieved).length;
  const partial=arr.filter(isObjectivePartial).length;
  const unregistered=arr.filter(o=>!isObjectiveAchieved(o)&&!isObjectivePartial(o)&&isObjectiveUnregistered(o)).length;
  const unmet=arr.length-achieved-partial-unregistered;
  return{total:arr.length,achieved,partial,unmet,unregistered};
}

function analyzeObiective(objectives){
  var isEN=CFG.lang==='en';
  const R={narrative:[],alerts:[],recommendations:[],insights:[]};
  if(!objectives||!objectives.length){R.narrative.push((isEN?'No IPC SMART objectives were defined for ':'Nu au fost definite obiective SMART IPC in ')+A.year+'.');R.recommendations.push(isEN?'Define SMART objectives for next year.':'Definirea obiectivelor SMART pentru anul urmator.');return R}
  const c=classifyObjectives(objectives);
  const atinse=c.achieved,partial=c.partial,neatinse=c.unmet;
  R.narrative.push(isEN?'SMART objectives '+A.year+': '+objectives.length+' defined. '+atinse+' achieved, '+partial+' partially achieved, '+neatinse+' not achieved'+(c.unregistered?', '+c.unregistered+' with no recorded value':'')+'.':'Obiective SMART '+A.year+': '+objectives.length+' definite. '+atinse+' atinse, '+partial+' partial realizate, '+neatinse+' neatinse'+(c.unregistered?', '+c.unregistered+' fara valoare inregistrata':'')+'.');
  if(atinse===objectives.length)R.insights.push(isEN?'All SMART objectives were achieved.':'Toate obiectivele SMART au fost atinse.');
  else if(neatinse>0)R.alerts.push({level:'amber',text:neatinse+(isEN?' objectives not achieved.':' obiective neatinse.')});
  objectives.forEach(o=>{const nm=_objLabel(o)||(isEN?'Objective':'Obiectiv');const tg=_objTargetStr(o);R.narrative.push('- '+nm+': '+_objValueStr(o)+(o._autoNote?' ('+o._autoNote+')':'')+(tg!=='—'?(isEN?' (target '+tg+')':' (tinta '+tg+')'):'')+(isEN?(isObjectiveAchieved(o)?' — ACHIEVED':isObjectivePartial(o)?' — partial':isObjectiveUnregistered(o)?' — no recorded value':' — not achieved'):(isObjectiveAchieved(o)?' — ATINS':isObjectivePartial(o)?' — partial':isObjectiveUnregistered(o)?' — fara valoare inregistrata':' — neatins'))+'.')});
  R.recommendations.push((isEN?'Redefine unmet objectives and set new ones for ':'Redefinirea obiectivelor neatinse si stabilirea celor noi pentru ')+(A.year+1)+'.');
  return R;
}

// ═════════════════════════════════════════════════════════════
// v12.75 — Rich analysis v2 — date pentru grafice + benchmarks + corelatii + top issues
// ═════════════════════════════════════════════════════════════

// monthlyTrend — returneaza array[12] cu valori per luna (0-based, 0=Ianuarie)
function monthlyTrend(recs,getMonthFn,aggregateFn){
  var s=[0,0,0,0,0,0,0,0,0,0,0,0];
  (recs||[]).forEach(function(r){
    var m=getMonthFn(r);if(!m||m<1||m>12)return;
    s[m-1]+=aggregateFn?aggregateFn(r):1;
  });
  return s;
}
function _getM(r){return r.month||(r.date?(new Date(r.date).getMonth()+1):null)}

// topByField — ranking top N items dupa field
function topByField(recs,getKey,getVal,N){
  var agg={};(recs||[]).forEach(function(r){
    var k=getKey(r);if(!k)return;
    agg[k]=(agg[k]||0)+(getVal?getVal(r):1);
  });
  var arr=Object.keys(agg).map(function(k){return{key:k,val:agg[k]}}).sort(function(a,b){return b.val-a.val});
  return N?arr.slice(0,N):arr;
}

// IAAM rich — date pentru toate graficele + benchmarks + insights
function analyzeIAAMRich(data,totalOmZile){
  var isEN=CFG.lang==='en';
  // v0.7 - fara cazurile infirmate; comparatia anuala pe aceeasi perioada (pIaP), linia de referinta pe tot anul (pIa)
  var ia=iaamRateCases(data.ia),_cp=data.iaCmp||null,prevIa=iaamRateCases(_cp?_cp.prev:data.pIaP||data.pIa),prevIaAll=iaamRateCases(data.pIa),pl=_cp?_cp.label+' '+_cp.y:data.haP&&!data.haP.none&&data.haP.months.length<12?data.haP.label+' '+(data.iaOut.y-1):data.prevLabel||'';   // lunile comparate
  var R={kpis:{},trends:{},bySection:[],byOrganism:[],byOrigin:[],byInfType:[],benchmarks:[],riskFactors:[],insights:[]};
  R.kpis.total=ia.length;
  R.kpis.prevTotal=prevIa.length;
  var _nC=iaamRateCases(_cp?_cp.cur:data.iaR||data.ia).length;R.kpis.yoyDelta=_nC-prevIa.length;   // 1.0 G3 (N2 ii): aceleasi luni in ambii ani
  R.kpis.mdr=ia.filter(function(r){return r.mdr}).length;
  var _ms=iaamMdrStats(ia);R.kpis.mdrElig=_ms.elig;R.kpis.mdrPct=_ms.pct===null?0:Math.round(_ms.pct*10)/10;   // 1.2: din cazurile cu germeni care pot fi MDR
  R.kpis.rate=totalOmZile>0?((data.iaR?iaamRateCases(data.iaR).length:ia.length)/totalOmZile*1000):null;   // 1.0 G3 (N2 ii): numaratorul pe lunile cu zile-pacient
  R.trends.monthly=monthlyTrend(ia,_getM);
  R.trends.prevMonthly=monthlyTrend(prevIaAll,_getM);
  R.trends.monthlyMdr=monthlyTrend(ia,_getM,function(r){return r.mdr?1:0});
  // v0.7 - lunile care n-au venit inca: null (linia se opreste), nu 0
  if(data.lm!=null&&data.lm<12)[R.trends.monthly,R.trends.monthlyMdr].forEach(function(a){for(var i=data.lm;i<12;i++)if(!a[i])a[i]=null});
  // 1.3 - lunile fara zile-pacient si fara cazuri: null, nu 0 (iaamMonthsEntered); la MDR, lunile cu cazuri raman masurate (0 MDR din N)
  if(data.haP){var _cs=R.trends.monthly;R.trends.monthly=iaamMonthsEntered(_cs,data.haP);R.trends.monthlyMdr=R.trends.monthlyMdr.map(function(v,i){return R.trends.monthly[i]===null?null:v})}
  R.bySection=topByField(ia,function(r){return rSec(r.section)});
  R.byOrganism=topByField(ia,function(r){return r.organism});
  R.byInfType=topByField(ia,function(r){return typeof rInf==='function'?rInf(r.iaam_category||r.infection_type):(r.iaam_category||r.infection_type)});
  R.byOrigin=topByField(ia,function(r){return r.origin||(isEN?'Unspecified':'Nespecificat')});
  var rfAgg={};ia.forEach(function(r){(r.risk_factors||r.factors||[]).forEach(function(f){var n=typeof f==='string'?f:(f.name||f.id);if(!n)return;if(rfIsPrevAdm(n))n=RF_PREV_ADMISSION;rfAgg[n]=(rfAgg[n]||0)+1})});   // 0.40 M4: valoarea veche si cheia, un singur rand
  R.riskFactors=Object.keys(rfAgg).map(function(k){return{name:k,count:rfAgg[k],pct:ia.length?Math.round(rfAgg[k]/ia.length*100):0}}).sort(function(a,b){return b.count-a.count}).slice(0,10);
  if(R.kpis.rate!=null)R.benchmarks.push({label:isEN?'HAI rate /1000 patient-days':'Rata IAAM /1000 zile-pacient',userValue:Math.round(R.kpis.rate*100)/100,userUnit:'\u2030',bmKey:['iaam','rate_per_1000']});
  // valoarea de referinta MDR e definita pe totalul IAAM: cu ea se compara aceeasi impartire, spusa pe rand (11 din 38), iar sub tabel sta procentul
  // folosit in restul documentului (iaamMdrStats, din cazurile care pot fi MDR). Fara referinta, randul e direct procentul documentului.
  var _bmM=typeof bmVal==='function'?bmVal('iaam','mdr_percent'):null;
  if(ia.length&&_bmM){R.benchmarks.push({label:(isEN?'% MDR of all HAI':'% MDR din total IAAM')+' ('+R.kpis.mdr+(isEN?' of ':' din ')+ia.length+')',userValue:Math.round(R.kpis.mdr/ia.length*1000)/10,userUnit:'%',bmKey:['iaam','mdr_percent']});
    if(_ms.elig)R.benchmarkNote=isEN?'The MDR reference is set on all HAI cases. Of the cases with organisms that can be MDR, '+R.kpis.mdr+' of '+_ms.elig+' are MDR ('+fnd(_ms.pct,1)+' %), the percentage used in the rest of the document.'
      :'Referinta MDR e stabilita pe toate cazurile IAAM. Din cazurile cu germeni care pot fi MDR, '+R.kpis.mdr+' din '+_ms.elig+' sunt MDR ('+fnd(_ms.pct,1)+' %), procentul folosit in restul documentului.'}
  else if(_ms.elig)R.benchmarks.push({label:isEN?'% MDR (of cases that can be MDR)':'% MDR (din cazurile care pot fi MDR)',userValue:R.kpis.mdrPct,userUnit:'%',bmKey:['iaam','mdr_percent']});
  if(R.kpis.yoyDelta>2&&pl)R.insights.push({sev:'high',title:isEN?'Significant YoY increase':'Crestere semnificativa fata de anul anterior',text:isEN?'The number of HAI cases increased by '+R.kpis.yoyDelta+' compared with the same period of the previous year ('+pl+': '+prevIa.length+' \u2192 '+_nC+'). Assess whether this reflects improved active case finding or deteriorating conditions.':'Numarul cazurilor IAAM a crescut cu '+R.kpis.yoyDelta+' fata de aceeasi perioada a anului anterior ('+pl+': '+prevIa.length+' \u2192 '+_nC+'). Evaluati daca reflecta imbunatatirea depistarii active sau deteriorarea conditiilor.'});
  else if(R.kpis.yoyDelta>2)R.insights.push({sev:'high',title:isEN?'Significant YoY increase':'Crestere semnificativa fata de anul anterior',text:isEN?'The number of HAI cases increased by '+R.kpis.yoyDelta+' compared with the previous year ('+prevIa.length+' \u2192 '+_nC+'). Assess whether this reflects improved active case finding or deteriorating conditions.':'Numarul cazurilor IAAM a crescut cu '+R.kpis.yoyDelta+' fata de anul anterior ('+prevIa.length+' \u2192 '+_nC+'). Evaluati daca reflecta imbunatatirea depistarii active sau deteriorarea conditiilor.'});
  if(R.kpis.mdrPct>50)R.insights.push({sev:'high',title:'MDR dominant',text:R.kpis.mdrPct+(isEN?'% of the HAI cases with organisms that can be MDR are multidrug-resistant — priority: Antibiotic Stewardship + screening on admission.':'% din cazurile IAAM cu germeni care pot fi MDR sunt multirezistente — prioritar: utilizarea judicioasa a antibioticelor si screening la internare.')});
  if(R.bySection[0]&&R.bySection[0].val>=Math.max(1,ia.length*0.5))R.insights.push({sev:'medium',title:isEN?'Concentration in one ward':'Concentrare pe o sectie',text:isEN?R.bySection[0].val+'/'+ia.length+' cases in '+R.bySection[0].key+' — potential outbreak or local operational risk.':R.bySection[0].val+'/'+roNum(ia.length,'cazuri','caz')+' in '+R.bySection[0].key+' — focar potential sau risc operational local.'});
  return R;
}

// Autocontrol rich
function analyzeAutocontrolRich(data){
  var isEN=CFG.lang==='en';
  var au=data.au||[],_ac=data.auCmp||null,prevAu=_ac?_ac.prev:data.pAuP||data.pAu||[];var atpAll=data.atp||[],uv=data.uv||[];var pl=_ac?_ac.label:data.pAuLabel!==undefined?data.pAuLabel:(data.prevLabel||''); // v0.7 - aceeasi perioada; 1.2: pana la ultima luna cu probe
  // v14.15 (CPIAAM, 0.37) - store-ul `atp` tine si testele de proteine: kpi-urile ATP raman DOAR ale ATP-ului (si referinta atp_conformity)
  var atp=atpAll.filter(function(r){return typeof atpTestType!=='function'||atpTestType(r)==='atp'});
  var R={kpis:{},trends:{},byType:[],bySection:[],benchmarks:[],insights:[]};
  var conf=au.filter(function(p){return p.result==='conform'}).length;
  R.kpis.total=au.length;R.kpis.conform=conf;R.kpis.confPct=au.length?Math.round(conf/au.length*1000)/10:0;
  R.kpis.prevTotal=prevAu.length;var prevConf=prevAu.filter(function(p){return p.result==='conform'}).length;
  R.kpis.prevConfPct=prevAu.length?Math.round(prevConf/prevAu.length*1000)/10:null;
  var _cC=_ac?(_ac.cur.length?Math.round(_ac.cur.filter(function(p){return p.result==='conform'}).length/_ac.cur.length*1000)/10:null):au.length?R.kpis.confPct:null;   // pe lunile comparate; fara nicio proba, fara comparatie
  R.kpis.yoyConfDelta=R.kpis.prevConfPct!=null&&_cC!=null?Math.round((_cC-R.kpis.prevConfPct)*10)/10:null;
  R.kpis.atpTotal=atp.length;
  R.kpis.atpConf=atp.filter(function(r){return typeof atpVerdict==='function'&&atpVerdict(r)==='conform'}).length;
  R.kpis.atpPct=atp.length?Math.round(R.kpis.atpConf/atp.length*1000)/10:null;
  // v14.15 (CPIAAM, 0.37) - testele rapide de proteine: kpi-uri proprii, fara prag de referinta (decizia D5 a CPIAAM); null fara date, nu 0
  var prot=atpAll.filter(function(r){return typeof atpTestType==='function'&&atpTestType(r)==='protein'});
  R.kpis.protTotal=prot.length;
  R.kpis.protConf=prot.filter(function(r){return atpVerdict(r)==='conform'}).length;
  R.kpis.protCaution=prot.filter(function(r){return atpIsCaution(r)}).length;
  R.kpis.protPct=prot.length?Math.round(R.kpis.protConf/prot.length*1000)/10:null;
  R.kpis.uvTotal=uv.length;R.kpis.uvPass=uv.filter(function(r){return r.result==='pass'}).length;
  R.kpis.uvPct=uv.length?Math.round(R.kpis.uvPass/uv.length*1000)/10:null;
  R.trends.monthly=monthlyTrend(au,_getM);
  R.trends.monthlyNc=monthlyTrend(au,_getM,function(r){return r.result==='neconform'?1:0});
  var byT={};au.forEach(function(r){var n=rProbe(r.probe_type);if(!byT[n])byT[n]={t:0,nc:0};byT[n].t++;if(r.result==='neconform')byT[n].nc++});
  R.byType=Object.keys(byT).map(function(k){var d=byT[k];return{key:k,total:d.t,nc:d.nc,conf:d.t-d.nc,pct:d.t?Math.round((d.t-d.nc)/d.t*1000)/10:0}}).sort(function(a,b){return b.total-a.total});
  var byS={};au.forEach(function(r){var n=rSec(r.section);if(!byS[n])byS[n]={t:0,nc:0};byS[n].t++;if(r.result==='neconform')byS[n].nc++});
  R.bySection=Object.keys(byS).map(function(k){var d=byS[k];return{key:k,total:d.t,nc:d.nc,pct:d.t?Math.round((d.t-d.nc)/d.t*1000)/10:0}}).sort(function(a,b){return b.nc-a.nc});
  if(au.length)R.benchmarks.push({label:isEN?'Microbiological QC compliance':'Conformitate autocontrol microbiologic',userValue:R.kpis.confPct,userUnit:'%',bmKey:['autocontrol','overall_conformity']});
  if(R.kpis.atpPct!=null)R.benchmarks.push({label:isEN?'ATP compliance':'Conformitate ATP',userValue:R.kpis.atpPct,userUnit:'%',bmKey:['autocontrol','atp_conformity']});
  if(R.kpis.uvPct!=null)R.benchmarks.push({label:isEN?'UV pass rate':'Rata trecere UV',userValue:R.kpis.uvPct,userUnit:'%',bmKey:['autocontrol','uv_pass_rate']});
  R.bySection.slice(0,3).filter(function(s){return s.pct<80&&s.total>=3}).forEach(function(s){
    R.insights.push({sev:s.pct<70?'high':'medium',title:(isEN?'Problem ward: ':'Sectie problematica: ')+s.key,text:isEN?'Compliance '+s.pct+'% ('+s.nc+' non-compliant out of '+s.total+'). Cleaning/disinfection processes need re-evaluation, possibly with staff retraining.':'Conformitate '+s.pct+'% ('+s.nc+' neconforme din '+s.total+'). Necesita re-evaluare procese curatenie/dezinfectie si eventual re-instruire personal.'});
  });
  if(R.kpis.yoyConfDelta!=null&&R.kpis.yoyConfDelta<-3&&pl)R.insights.push({sev:'medium',title:isEN?'Deterioration vs previous year':'Deteriorare vs anul anterior',text:isEN?'Compliance down by '+fnd(Math.abs(R.kpis.yoyConfDelta),1)+' pp compared with the same period of the previous year ('+pl+') — assess the causes.':'Conformitate scazuta cu '+fnd(Math.abs(R.kpis.yoyConfDelta),1)+' pp fata de aceeasi perioada a anului anterior ('+pl+') — evaluati cauzele.'});
  else if(R.kpis.yoyConfDelta!=null&&R.kpis.yoyConfDelta<-3)R.insights.push({sev:'medium',title:isEN?'Deterioration vs previous year':'Deteriorare vs anul anterior',text:isEN?'Compliance down by '+fnd(Math.abs(R.kpis.yoyConfDelta),1)+' pp compared with the previous year — assess the causes.':'Conformitate scazuta cu '+fnd(Math.abs(R.kpis.yoyConfDelta),1)+' pp fata de anul anterior — evaluati cauzele.'});
  return R;
}

// Cross-module correlations
function findCorrelations(data){
  var isEN=CFG.lang==='en';
  var insights=[];
  var ia=data.ia||[],au=data.au||[],audits=data.audits||[],atb=data.atb||[];
  var iaSec={};ia.forEach(function(r){iaSec[r.section]=(iaSec[r.section]||0)+1});
  var auSec={};au.forEach(function(r){if(!auSec[r.section])auSec[r.section]={t:0,c:0};auSec[r.section].t++;if(r.result==='conform')auSec[r.section].c++});
  var overlapping=[];
  Object.keys(iaSec).forEach(function(secId){
    if(iaSec[secId]>=1&&auSec[secId]&&auSec[secId].t>=3){
      var pct=Math.round(auSec[secId].c/auSec[secId].t*100);
      if(pct<80)overlapping.push({sec:rSec(secId),iaam:iaSec[secId],autoConf:pct});
    }
  });
  if(overlapping.length>0){insights.push({sev:'high',title:isEN?'HAI \u00D7 QC correlation':'Corelatie IAAM \u00D7 Autocontrol',text:isEN?'Wards with active HAI and QC compliance below 80%: '+overlapping.map(function(o){return o.sec+' ('+o.iaam+' HAI, '+o.autoConf+'% QC)'}).join('; ')+'. Priority investigation — possible deficit in cleaning/disinfection processes.':'Sectiile cu IAAM activ si autocontrol sub 80% conformitate: '+overlapping.map(function(o){return o.sec+' ('+o.iaam+' IAAM, '+o.autoConf+'% autocontrol)'}).join('; ')+'. Investigare prioritara — posibil deficit procese curatenie/dezinfectie.'})}
  var iaM=monthlyTrend(ia,_getM);var auNcM=monthlyTrend(au,_getM,function(r){return r.result==='neconform'?1:0});
  var coincidence=[];for(var i=0;i<12;i++){if(iaM[i]>=2&&auNcM[i]>=3)coincidence.push(i+1)}
  if(coincidence.length>=1){insights.push({sev:'medium',title:isEN?'Temporal overlap HAI \u00D7 non-compliances':'Suprapunere temporala IAAM \u00D7 Neconformitati',text:isEN?enPl(coincidence.length,'Month ','Months ')+(function(a){return a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a.join('')})(coincidence.map(function(m){return MO[m-1]}))+' — HAI peak and QC non-compliance peak. Check for common causes (staff turnover, biocide shortage).':'Luna '+coincidence.map(function(m){return MO[m-1]}).join(', ')+' — varf IAAM si varf neconformitati autocontrol. Verificati cauze comune (rulaj personal, deficit biocide).'})}
  var mdr=ia.filter(function(r){return r.mdr}).length;
  var totalDdd=atb.reduce(function(s,r){return s+_dddRec(r)},0);
  var watchReserve=atb.filter(function(r){var a=_awareRec(r);return a==='W'||a==='R'}).reduce(function(s,r){return s+_dddRec(r)},0);
  var wrPct=totalDdd>0?Math.round(watchReserve/totalDdd*100):0;
  if(mdr>=3&&wrPct>=50)insights.push({sev:'high',title:isEN?'MDR \u00D7 antibiotic consumption correlation':'Corelatie MDR \u00D7 Consum antibiotice',text:isEN?mdr+' MDR cases + Watch+Reserve consumption '+wrPct+'% of total DDD — high selection pressure. Priority: Antibiotic Stewardship with J01D restriction and documented indication.':roNum(mdr,'cazuri MDR','caz MDR')+' + consum Watch+Reserve '+wrPct+'% din total DDD — presiune de selectie ridicata. Prioritar: utilizarea judicioasa a antibioticelor, cu restrictie J01D si documentarea indicatiei.'});
  var audSec={};audits.forEach(function(a){var s=a.section||'',p=audPct(a);if(!s||p===null)return;if(!audSec[s])audSec[s]={sum:0,n:0};audSec[s].sum+=p;audSec[s].n++});
  var probSec=[];Object.keys(audSec).forEach(function(s){var avg=audSec[s].n?Math.round(audSec[s].sum/audSec[s].n):0;if(avg<75&&iaSec[s])probSec.push({sec:rSec(s),avgAudit:avg,iaam:iaSec[s]})});
  if(probSec.length>0)insights.push({sev:'medium',title:isEN?'IPC audits \u00D7 HAI correlation':'Corelatie Audituri IPC \u00D7 IAAM',text:isEN?'Wards with IPC audits below 75% and active HAI: '+probSec.map(function(p){return p.sec+' ('+p.avgAudit+'% audit, '+p.iaam+' HAI)'}).join('; ')+'. Suggests the need for a targeted IPC intervention.':'Sectii cu audituri IPC sub 75% si IAAM activ: '+probSec.map(function(p){return p.sec+' ('+p.avgAudit+'% audit, '+p.iaam+' IAAM)'}).join('; ')+'. Sugereaza necesitatea interventiei IPC tinta.'});
  return insights;
}

// Rank top failing audit items
function rankFailingAuditItems(audits,topN){
  var agg={};(audits||[]).forEach(function(a){
    (a.items||[]).forEach(function(it){
      var k=it.text_ro||it.text||it.id||'?';
      if(!agg[k])agg[k]={nc:0,total:0,lbl:(CFG.lang==='en'&&it.text_en)||(typeof _audItemText==='function'?_audItemText({text_ro:k},false):k)};   // v0.16 - gruparea pe textul romanesc, eticheta in limba raportului; 0.39 T4b - termenii prin _audItemText
      if(it.result==='C'||it.result==='NC')agg[k].total++;
      if(it.result==='NC')agg[k].nc++;
    });
  });
  return Object.keys(agg).map(function(k){return{item:agg[k].lbl,nc:agg[k].nc,total:agg[k].total,pct:agg[k].total?Math.round(agg[k].nc/agg[k].total*100):0}}).filter(function(x){return x.total>=2&&x.nc>0}).sort(function(a,b){return b.pct-a.pct}).slice(0,topN||10);
}

