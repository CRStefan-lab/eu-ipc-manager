// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ===================================================================
//  FILA „PLANUL <AN>” DIN PAGINA OBIECTIVE (macheta „varianta 3”, aprobata de user la 23.12.2026)
//  Cinci pasi, fiecare cu propunerea facuta din registre: analiza anului, zone si riscuri, obiective si activitati, programul pe luni, aprobarea.
//  Spitalul pastreaza, schimba sau scoate; in inregistrare se scriu doar schimbarile (rec.ov, rec.add), prin _planEdit, peste copia proaspat citita.
//  Un plan aprobat nu se mai schimba decat dupa „Deschide o revizie”. Documentul din dreapta (capitole, anexe) se alege aici: plan_doc.js.
//  Textele modelului au diacritice (sunt ale documentului); pagina le arata prin plNoDia, iar campurile dialogului asa cum intra in document.
// ===================================================================
var _planY=null,_planStep=3,_planOpen={},_planFold={},_planHi='',_planForm=null;
// cifrele anului se strang din toate registrele (o secunda pe un an plin); o bifa, un pas sau o lista deschisa in plan nu le schimba, deci raman aceleasi.
// Orice alta redesenare (alta pagina, sincronizarea, un rand salvat in alt registru) le citeste din nou
var _planFc=null,_planKeep=false;
async function _planPageModel(rec,isEN){
  var keep=_planKeep&&_planFc&&_planFc.base===rec.base;_planKeep=false;
  if(rec.status==='approved'&&rec.facts)return planBuild(rec,rec.facts,isEN);
  if(!keep)_planFc=await planFacts(rec.base);
  return planBuild(rec,_planFc,isEN);
}
async function _planRender(){_planKeep=true;await render()}
// culoarea unui nivel de risc, dupa planLevel(): clasele sunt scrise intregi, ca regula din styles.css sa se gaseasca
var PLAN_LVC={'alarm-cell':'lv-alarm-cell','warn-cell':'lv-warn-cell','warn-bg':'lv-warn-bg','ok-bg':'lv-ok-bg'};
function planYear(){return _planY||planDefaultYear()}
function planGo(n){_planStep=n;_planRender()}
// din Calendar: planul unui an, direct la pasul aprobarii (stadiul lui)
function planOpen(y){_objMode='plan';_planY=+y;_planStep=5;nav('obiective')}
function planPickYear(y){_planY=+y;_planOpen={};render()}
// Harta de risc sta in pagina Autocontrol (setAutoTab)
async function planRiskMap(){await nav('autocontrol');_acOpenRiskMap()}
function planFlip(m,k){var o=m==='o'?_planOpen:_planFold;o[k]=!o[k];_planRender()}
function _planT(ro,en){return CFG.lang==='en'?en:ro}

// anii care se pot alege: anul planului care se pregateste, cel dinainte si orice an cu plan salvat
async function _planYears(){
  var d=planDefaultYear(),L=(await ga('ipc_registry')).filter(function(x){return x.kind==='plan_ipc'}).map(function(x){return +x.year}).concat([d,d-1,planYear()]);
  return L.filter(function(y,i){return L.indexOf(y)===i}).sort(function(a,b){return b-a});
}

async function planPageHTML(){
  var isEN=CFG.lang==='en',Y=planYear(),rec=await planLoad(Y),M=await _planPageModel(rec,isEN),ok=rec.status==='approved',c={isEN:isEN,rec:rec,M:M,F:M.F,Y:Y,B:M.base,ok:ok,rid:svRid([rec])};
  var nR=M.on('risk').length,steps=[
    [isEN?'Review of '+M.base:'Analiza anului '+M.base,M.measured?(isEN?'from your data':'din datele tale'):(isEN?'no data yet':'fara date inca')],
    [isEN?'Areas and risks':'Zone si riscuri',isEN?nR+(nR===1?' risk':' risks')+(M.measured?', from the data':', proposed'):roNum(nR,'riscuri','risc')+(M.measured?', din date':', propuse')],
    [isEN?'Objectives and actions':'Obiective si activitati',isEN?'keep, change, remove':'pastrezi, schimbi, scoti'],
    [isEN?'Monthly schedule':'Programul pe luni',isEN?'audits, training, sampling':'audituri, instruiri, autocontrol'],
    [isEN?'Approval':'Aprobare',ok?(isEN?'approved':'aprobat'):plNoDia(isEN?planBoard(1).replace(/^the /,''):planBoard())]];
  var ys=await _planYears(),h='<div class="plan">';
  h+='<div class="plan-top"><label class="plan-yr">'+(isEN?'Plan for ':'Planul pentru ')+'<select onchange="planPickYear(this.value)">'+ys.map(function(y){return '<option'+(y===Y?' selected':'')+'>'+y+'</option>'}).join('')+'</select></label>'+
    (ok?'<span class="plan-state">'+icoDot('ok')+(isEN?'Approved':'Aprobat')+(rec.approved_date?' '+(isEN?'on ':'la ')+esc(fmtDate(rec.approved_date)):'')+(rec.number?', '+(isEN?'no. ':'nr. ')+esc(rec.number):'')+'</span><button class="btn bo bsm" onclick="planRevise()">'+ico('pencil')+(isEN?'Open a revision':'Deschide o revizie')+'</button>':
      '<span class="plan-state">'+icoDot('nodata')+(isEN?'Draft: the figures are read from the registers until approval':'Proiect: cifrele se citesc din registre pana la aprobare')+'</span>')+'</div>';
  h+='<div class="plan-steps">'+steps.map(function(s,i){var on=i+1===_planStep,done=ok||i+1<_planStep;
    return '<button type="button" class="plan-st'+(on?' on':done?' ok':'')+'"'+(on?' aria-current="step"':'')+' onclick="planGo('+(i+1)+')"><i>'+(done&&!on?ico('check','solo'):i+1)+'</i><span><b>'+esc(s[0])+'</b><small>'+esc(s[1])+'</small></span></button>'}).join('')+'</div>';
  h+='<div class="plan-g"><div>'+[_planStepData,_planStepRisk,_planStepObj,_planStepCal,_planStepOk][_planStep-1](c)+'</div><div>'+_planSide(c)+'</div></div></div>';
  if(_planStep===5&&ok){var sg=await _planStageHTML(c);h=h.replace('<!--stage-->',function(){return sg})}
  _planHi='';if(h.indexOf(c.rid)<0)_svQ=_svQ.filter(function(x){return x.id!==rec.id});   // schimbarea nu are un rand pe pagina (capitol, rand scos): fara „e in anul ...” dupa „Salvat”
  return h;
}

// ── piese comune
function _planBox(title,text,body){return '<div class="plan-box">'+(title?'<h3>'+title+'</h3>':'')+(text?'<p>'+text+'</p>':'')+(body||'')+'</div>'}
function _planChk(c,kind,r,label){return '<input type="checkbox"'+(r.on?' checked':'')+(c.ok?' disabled':'')+' aria-label="'+esc((c.isEN?'In the plan: ':'In plan: ')+plNoDia(label||r.t))+'" onchange="planToggle(\''+kind+'\','+_jsArg(r.k)+',this.checked)">'}
function _planPen(c,kind,r){return c.ok?'<span></span>':'<button type="button" class="plan-ic" title="'+(c.isEN?'Change':'Schimba')+'" aria-label="'+esc((c.isEN?'Change: ':'Schimba: ')+plNoDia(r.t))+'" onclick="planEdit(\''+kind+'\','+_jsArg(r.k)+')">'+ico('pencil','solo')+'</button>'}
function _planLk(label,js,ic){return '<button type="button" class="plan-lk" onclick="'+js+'">'+(ic?ico(ic):'')+label+'</button>'}
function _planHl(c,kind,k){return _planHi===kind+'|'+k?c.rid:''}
function _planFoldBox(c,k,title,sub,body){var on=!!_planFold[k];
  return '<div class="plan-box"><div class="plan-fold"><div><b>'+title+'</b><small>'+sub+'</small></div>'+_planLk(on?(c.isEN?'Hide the list':'Ascunde lista'):(c.isEN?'Show the list':'Arata lista'),"planFlip('f','"+k+"')")+'</div>'+(on?body():'')+'</div>'}
function _planNames(L,max){var n=L.map(function(x){return plNoDia(x.t).split(',')[0]}),r=n.slice(0,max).join('; ');return esc(r)+(n.length>max?(CFG.lang==='en'?' and '+(n.length-max)+' more':' si inca '+(n.length-max)):'')}

// ── pasul 1: tintele anului analizat, cu rezultatul lor
function _planPer(c){return PLAN_MON_L[c.isEN?1:0][0]+(c.F.lm>1?'–'+PLAN_MON_L[c.isEN?1:0][c.F.lm-1]:'')+' '+c.B}
function _planStepData(c){
  var isEN=c.isEN,M=c.M,F=c.F,L=M.obj.filter(function(o){return !o.foc&&!o.own}),st={conform:['ok',isEN?'met':'atinsa'],atentie:['warn',isEN?'close, not met':'aproape, neatinsa'],neconform:['alarm',isEN?'not met':'neatinsa'],neinregistrat:['nodata',isEN?'no data':'fara date']};
  var ia=F.iaam,t=M.measured?plNoDia(planMetText(M,_planPer(c),isEN)):
    (isEN?'The registers of '+c.B+' have no data yet from which the targets can be measured. The plan starts from the usual targets.':'Registrele anului '+c.B+' nu au inca date din care sa se masoare tintele. Planul porneste de la tintele obisnuite.');
  if(ia.rate!=null)t+=' '+(isEN?'HAI rate: '+fnd(ia.rate,2)+' per 1000 patient-days, '+ia.n+(ia.n===1?' case':' cases'):'Rata IAAM: '+fnd(ia.rate,2)+' la 1000 zile-pacient, '+roNum(ia.n,'cazuri','caz'))+(ia.rateP!=null?(isEN?' (same months of ':' (aceleasi luni din ')+(c.B-1)+': '+fnd(ia.rateP,2)+')':'')+'.';
  if(F.miss&&F.miss.length)t+=' '+(isEN?'Patient-days are missing for '+haMonthsLabel(F.miss)+', so the rate covers the other months.':'Zilele-pacient lipsesc pentru '+haMonthsLabel(F.miss)+', deci rata e pe celelalte luni.');
  var rows=L.map(function(o){var f=F.obj[o.k]||{},s=st[o.st]||st.neinregistrat,nx=o.v==null&&planNoData(o.k,F);
    return '<div class="plan-r plan-r4"><div><b>'+esc(plNoDia(o.t))+'</b>'+(nx?'<small>'+(isEN?'Missing: ':'Lipseste: ')+esc(plNoDia(plL(nx,isEN)))+'</small>':'')+'</div><div class="plan-n">'+(o.v==null?nd():esc(planVal(o.v,o.u,isEN)))+'</div><div class="plan-n">'+esc(planTarget(Object.assign({},o,{target:f.target,op:f.op}),isEN))+'</div><div>'+icoDot(s[0])+s[1]+'</div></div>'}).join('');
  return _planBox(isEN?'What '+c.B+' shows':'Ce arata anul '+c.B,t)+
    '<div class="plan-box"><div class="plan-r plan-r4 plan-hd"><span>'+(isEN?'Indicator':'Indicator')+'</span><span class="plan-n">'+c.B+'</span><span class="plan-n">'+(isEN?'Target ':'Tinta ')+c.B+'</span><span>'+(isEN?'Status':'Stare')+'</span></div>'+rows+'</div>';
}

// ── pasul 2: zonele din harta de risc si riscurile anului
function _planStepRisk(c){
  var isEN=c.isEN,F=c.F,M=c.M,n={inalt:0,mediu:0,scazut:0};F.risk.forEach(function(r){if(n[r.lv]!=null)n[r.lv]++});
  var z=F.risk.length?(isEN?'The '+F.riskY+' risk map has '+n.inalt+' high-risk, '+n.mediu+' medium-risk and '+n.scazut+' low-risk areas. It decides how often each area is checked.':
      'Harta de risc din '+F.riskY+' are '+roNum(n.inalt,'zone','zona')+' cu risc inalt, '+n.mediu+' cu risc mediu si '+n.scazut+' cu risc scazut. Dupa ea se hotaraste cat de des se verifica fiecare zona.'):
    (isEN?'The risk map is not filled in yet. Without it the plan has no areas by risk level.':'Harta de risc nu este completata inca. Fara ea, planul nu are zonele pe niveluri de risc.');
  var rows=M.risk.map(function(r){var s=r.p*r.i,lv=planLevel(s);
    return '<div class="plan-r plan-r5"'+_planHl(c,'risk',r.k)+'>'+_planChk(c,'risk',r)+'<div><b>'+(r.id?esc(r.id)+'. ':'')+esc(plNoDia(r.t))+'</b><small>'+esc(plNoDia(r.where||''))+'</small></div><div>'+esc(plNoDia(r.add||'—'))+'</div>'+
      '<div><span class="bdg plan-lv '+PLAN_LVC[lv.r]+'" title="'+(isEN?'likelihood ':'probabilitate ')+r.p+' × '+(isEN?'impact ':'impact ')+r.i+'">'+s+' · '+esc(plNoDia(plL(lv.t,isEN)))+'</span></div>'+_planPen(c,'risk',r)+'</div>'}).join('');
  return _planBox(isEN?'Areas':'Zonele',z,'<div class="plan-add">'+_planLk(isEN?'Open the risk map':'Deschide Harta de risc','planRiskMap()','map-pin')+'</div>')+
    '<div class="plan-box"><h3>'+(isEN?'Risks for ':'Riscurile pentru ')+c.Y+'</h3><p>'+(isEN?'Proposed from the targets not met, from open outbreaks and from non-compliant samples. The score is likelihood times impact, each from 1 to 5.':'Propuse din tintele neatinse, din focarele deschise si din probele neconforme. Scorul e probabilitatea inmultita cu impactul, fiecare de la 1 la 5.')+(M.measured?'':isEN?' Without data, the likelihood is set to 3 (possible); change it to what you know about your hospital.':' Fara date, probabilitatea e pusa 3 (posibil); schimb-o dupa ce stii despre spitalul tau.')+'</p>'+
    (rows?'<div class="plan-r plan-r5 plan-hd"><span></span><span>'+(isEN?'Risk':'Risc')+'</span><span>'+(isEN?'What is added':'Ce se adauga')+'</span><span>'+(isEN?'Score':'Scor')+'</span><span></span></div>'+rows:'<p class="plan-mut">'+(isEN?'The data show no risk that needs a separate action.':'Datele nu arata niciun risc care sa ceara o masura separata.')+'</p>')+
    (c.ok?'':'<div class="plan-add">'+_planLk(isEN?'Add a risk':'Adauga un risc',"planEdit('risk',null)",'plus')+'</div>')+'</div>';
}

// ── pasul 3: obiectivele cu activitatile lor, activitatile permanente, resursele
function _planActs(c,L,k){
  return '<div class="plan-acts">'+L.map(function(a){return '<div class="plan-a"'+_planHl(c,'act',a.k)+'>'+_planChk(c,'act',a)+'<span>'+esc(plNoDia(a.t))+'</span><span>'+esc(plNoDia(planWho(a.resp,c.isEN)))+'</span><span>'+esc(plNoDia(planDue(a.due,c.Y,c.isEN)))+'</span><span>'+(a.ev?(c.isEN?'evidence: ':'dovada: ')+esc(plNoDia(a.ev)):'')+'</span>'+_planPen(c,'act',a)+'</div>'}).join('')+
    (c.ok||k===null?'':'<div class="plan-add">'+_planLk(c.isEN?'Add an action':'Adauga o activitate',"planEdit('act',null,"+_jsArg(k)+")",'plus')+'</div>')+'</div>';
}
function _planObjRow(c,o){
  var isEN=c.isEN,A=c.M.act.filter(function(a){return a.obj.indexOf(o.k)>=0}),n=A.filter(function(a){return a.on}).length,open=!!_planOpen[o.k],B=c.B;
  var why=o.own?(isEN?'added by you':'adaugat de tine'):o.foc?(isEN?'open outbreak':'focar deschis'):o.v==null?(isEN?'no data: ':'fara date: ')+plNoDia(plL(planNoData(o.k,c.F)||(isEN?'no value in '+B:'nicio valoare in '+B),isEN)):o.met?(isEN?'met in ':'atinsa in ')+B:(isEN?'not met in ':'neatinsa in ')+B;
  var due=A.length?planDue(A[0].due,c.Y,isEN):plL(PLAN_FREQ[o.freq]||o.freq,isEN);
  return '<div class="plan-r plan-r7'+(open?' open':'')+'"'+_planHl(c,'obj',o.k)+'>'+_planChk(c,'obj',o)+'<div><b>'+esc(plNoDia(o.t))+'</b><small>'+esc(why)+'</small></div>'+
    '<div>'+(o.foc?(isEN?'open':'deschis'):o.v==null?nd():esc(planVal(o.v,o.u,isEN)))+'<span class="plan-ar" aria-hidden="true">'+ico('arrow-right','solo')+'</span><b>'+esc(plNoDia(planTarget(o,isEN)))+'</b></div>'+
    '<div>'+esc(plNoDia(planWho(o.resp,isEN)))+'</div><div>'+esc(plNoDia(due))+'</div>'+
    '<div>'+(o.on?_planLk(isEN?n+(n===1?' action':' actions'):n?roNum(n,'activitati','activitate'):'activitati',"planFlip('o',"+_jsArg(o.k)+')'):'')+'</div>'+_planPen(c,'obj',o)+'</div>'+(open&&o.on?_planActs(c,A,o.k):'');
}
function _planHead7(c,t){var isEN=c.isEN;return '<div class="plan-r plan-r7 plan-hd"><span></span><span>'+t+'</span><span>'+(isEN?'From '+c.B+' to the '+c.Y+' target':'De la '+c.B+' la tinta '+c.Y)+'</span><span>'+(isEN?'Responsible':'Responsabil')+'</span><span>'+(isEN?'When':'Cand')+'</span><span></span><span></span></div>'}
function _planStepObj(c){
  var isEN=c.isEN,M=c.M,P=M.prio,K=M.keep,O=M.obj.filter(function(o){return !o.on}),B=c.B;
  var miss=P.filter(function(o){return !o.foc&&o.v!=null&&!o.met}).length,none=P.filter(function(o){return !o.foc&&o.v==null}).length,foc=P.filter(function(o){return o.foc}),why=[];
  if(miss)why.push(isEN?miss+(miss===1?' target not met':' targets not met'):roNum(miss,'tinte neatinse','tinta neatinsa'));
  if(none)why.push(isEN?none+' without data':none===1?'una fara date':roNum(none,'obiective','obiectiv')+' fara date');
  if(foc.length)why.push(isEN?(foc.length===1?'one open outbreak':foc.length+' open outbreaks'):foc.length===1?'un focar deschis':roNum(foc.length,'focare deschise','focar deschis'));
  var t=(M.measured?plNoDia(planMetText(M,B,isEN))+' ':'')+(why.length?(isEN?'The priorities come from: ':'Prioritatile vin din: ')+why.join(', ')+'.':'');
  var h=_planBox(isEN?'For '+c.Y+': '+P.length+(P.length===1?' priority':' priorities')+', '+K.length+' to be kept':'Pentru '+c.Y+': '+roNum(P.length,'obiective prioritare','obiectiv prioritar')+', '+K.length+' care se mentin',t);
  h+='<div class="plan-box">'+(P.length?_planHead7(c,isEN?'Priorities':'Prioritare')+P.map(function(o){return _planObjRow(c,o)}).join(''):'<p>'+(isEN?'No priority objective. All measured targets were met.':'Niciun obiectiv prioritar. Toate tintele masurate au fost atinse.')+'</p>')+
    (c.ok?'':'<div class="plan-add">'+_planLk(isEN?'Add an objective':'Adauga un obiectiv',"planEdit('obj',null)",'plus')+'</div>')+'</div>';
  var free=M.act.filter(function(a){return !a.obj.length});
  if(free.length)h+='<div class="plan-box"><h3>'+(isEN?'Actions linked to a risk only':'Activitati legate doar de un risc')+'</h3>'+_planActs(c,free,null)+'</div>';
  if(K.length)h+=_planFoldBox(c,'keep',isEN?K.length+(K.length===1?' objective':' objectives')+' to be kept':roNum(K.length,'obiective','obiectiv')+(K.length===1?' care se mentine':' care se mentin'),_planNames(K,5),function(){return _planHead7(c,isEN?'To be kept':'Se mentin')+K.map(function(o){return _planObjRow(c,o)}).join('')});
  if(O.length)h+=_planFoldBox(c,'off',isEN?O.length+(O.length===1?' objective':' objectives')+' not in the plan':roNum(O.length,'obiective scoase din plan','obiectiv scos din plan'),_planNames(O,5),function(){return O.map(function(o){return _planObjRow(c,o)}).join('')});
  var p=M.on('perm').length;
  h+=_planFoldBox(c,'perm',isEN?p+' permanent activities':roNum(p,'activitati permanente','activitate permanenta'),_planNames(M.on('perm'),4),function(){
    return '<div class="plan-r plan-r6 plan-hd"><span></span><span>'+(isEN?'Activity':'Activitate')+'</span><span>'+(isEN?'Result expected':'Rezultat asteptat')+'</span><span>'+(isEN?'Responsible':'Responsabil')+'</span><span>'+(isEN?'When':'Cand')+'</span><span></span></div>'+M.perm.map(function(r){
      return '<div class="plan-r plan-r6"'+_planHl(c,'perm',r.k)+'>'+_planChk(c,'perm',r)+'<div><b>'+esc(plNoDia(r.t))+'</b><small>'+esc(plNoDia(r.ev))+'</small></div><div>'+esc(plNoDia(r.tg))+'</div><div>'+esc(plNoDia(planWho(r.resp,isEN)))+'</div><div>'+esc(plNoDia(planDue(r.due,c.Y,isEN)))+'</div>'+_planPen(c,'perm',r)+'</div>'}).join('')});
  var rs=M.on('res'),bl=rs.filter(function(r){return !r.qty||!r.sum}).length;
  h+=_planFoldBox(c,'res',isEN?rs.length+' resources':roNum(rs.length,'resurse','resursa'),bl?(isEN?bl+' without quantity or amount':roNum(bl,'randuri fara cantitate sau suma','rand fara cantitate sau suma')):(isEN?'all filled in':'toate completate'),function(){
    return '<div class="plan-r plan-r5 plan-hd"><span></span><span>'+(isEN?'Resource':'Resursa')+'</span><span>'+(isEN?'Quantity':'Cantitate')+'</span><span>'+(isEN?'Amount (':'Suma (')+esc(CUR)+')</span><span></span></div>'+M.res.map(function(r){
      return '<div class="plan-r plan-r5"'+_planHl(c,'res',r.k)+'>'+_planChk(c,'res',r)+'<div><b>'+esc(plNoDia(r.t))+'</b></div><div>'+(r.qty?esc(r.qty):nd())+'</div><div>'+(r.sum?esc(r.sum):nd())+'</div>'+_planPen(c,'res',r)+'</div>'}).join('')});
  return h;
}

// ── pasul 4: programul pe luni; lunile auditurilor si ale instruirilor se schimba prin click pe casuta
function _planStepCal(c){
  var isEN=c.isEN,M=c.M,S=planSampling(c.F),mon=PLAN_MON[isEN?1:0],full=PLAN_MON_L[isEN?1:0];
  var cells=function(kind,r,ms){return PLAN_ALL.map(function(m){var on=ms.indexOf(m)>=0;
    return '<td>'+(kind&&!c.ok&&r.on?'<button type="button" class="plan-m'+(on?' on':'')+'" aria-pressed="'+on+'" aria-label="'+esc(plNoDia(r.t)+', '+full[m-1])+'" onclick="planMonth(\''+kind+'\','+_jsArg(r.k)+','+m+')"></button>':'<span class="plan-m'+(on?' on':'')+'"'+(on?' role="img" aria-label="'+full[m-1]+'"':'')+'></span>')+'</td>'}).join('')};
  var row=function(kind,r,sub){return '<tr'+(r.on?'':' class="off"')+(kind?_planHl(c,kind,r.k):'')+'><td>'+(kind?_planChk(c,kind,r):'')+'</td><td><b>'+esc(plNoDia(r.t))+'</b><small>'+sub+'</small></td>'+cells(kind,r,r.ms||[])+'<td>'+(kind?_planPen(c,kind,r):'')+'</td></tr>'};
  var grp=function(t){return '<tr class="grp"><td></td><td colspan="14">'+t+'</td></tr>'};
  var nA=M.on('aud').reduce(function(a,r){return a+r.ms.length},0),nT=M.on('trn').length,h='';
  h+=_planBox(isEN?'The schedule of '+c.Y:'Programul anului '+c.Y,isEN?nA+' audits, '+nT+' training topics and '+S.total+' environmental samples. Click a month to add or remove it.':roNum(nA,'audituri','audit')+', '+roNum(nT,'teme de instruire','tema de instruire')+' si '+roNum(S.total,'probe de autocontrol','proba de autocontrol')+'.'+(c.ok?'':' Apasa pe o luna ca sa o adaugi sau sa o scoti.'));
  h+='<div class="plan-box plan-scroll"><table class="plan-cal"><thead><tr><th></th><th>'+(isEN?'Activity':'Activitate')+'</th>'+mon.map(function(m){return '<th>'+m+'</th>'}).join('')+'<th></th></tr></thead><tbody>'+
    grp(isEN?'Audits (lowest score first)':'Audituri (intai cele cu scorul mic)')+M.aud.map(function(r){return row('aud',r,(r.avg!=null?planPct(r.avg,isEN)+(isEN?' in ':' in ')+c.B:r.nA?(isEN?'audited without a percentage in ':'auditat fara procent in ')+c.B:(isEN?'not audited in ':'neauditat in ')+c.B)+' · '+esc(plNoDia(r.where)))}).join('')+
    grp(isEN?'Training':'Instruiri')+M.trn.map(function(r){return row('trn',r,esc(plNoDia(r.forw))+(r.ms.length?'':(isEN?' · any time in the year':' · oricand in an')))}).join('')+
    grp(isEN?'With a fixed month':'Cu luna fixa')+M.perm.filter(function(p){return p.on&&p.due&&p.due.ms&&p.due.ms.length<12}).map(function(p){return row(null,{t:p.t,ms:p.due.ms,on:true},esc(plNoDia(planWho(p.resp,isEN))))}).join('')+
      PLAN_CALX.map(function(x){return row(null,{t:plL(x.t,isEN),ms:x.ms,on:true},esc(plNoDia(planWho(x.who,isEN))))}).join('')+
    '</tbody></table></div>';
  if(!c.ok)h+='<div class="plan-box plan-adds">'+_planLk(isEN?'Add an audit':'Adauga un audit',"planEdit('aud',null)",'plus')+_planLk(isEN?'Add a training topic':'Adauga o tema de instruire',"planEdit('trn',null)",'plus')+'</div>';
  var lv={inalt:isEN?'high risk':'risc inalt',mediu:isEN?'medium risk':'risc mediu',scazut:isEN?'low risk':'risc scazut'};
  h+=_planFoldBox(c,'samp',isEN?S.total+' environmental samples':roNum(S.total,'probe de autocontrol','proba de autocontrol'),isEN?'by ward, from the risk map and the results of '+c.B:'pe sectii, dupa harta de risc si rezultatele din '+c.B,function(){
    return '<div class="plan-r plan-r4 plan-hd"><span>'+(isEN?'Ward':'Sectia')+'</span><span class="plan-n">'+(isEN?'Samples':'Probe')+'</span><span>'+(isEN?'How often':'Cat de des')+'</span><span>'+(isEN?'Level':'Nivel')+'</span></div>'+S.rows.map(function(z){
      return '<div class="plan-r plan-r4"><div><b>'+esc(rSec(z.sec))+'</b></div><div class="plan-n">'+z.year+'</div><div>'+esc(riskFreqLabel(z.freq,isEN))+'</div><div>'+(lv[z.lv]||nd())+'</div></div>'}).join('')+
      '<div class="plan-add">'+_planLk(isEN?'Change it in the risk map':'Se schimba din Harta de risc','planRiskMap()','map-pin')+'</div>'});
  return h;
}

// ── pasul 5: aprobarea si ce urmeaza dupa ea
function _planStepOk(c){
  var isEN=c.isEN,rec=c.rec,M=c.M,rev=rec.rev||[],DA=planDeadlines(M,isEN),D=planDeadlinesFrom(DA,todayISO()).length,nO=M.obj.reduce(function(a,o){return a+(o.on&&!o.foc?Math.max(1,(o.codes||[]).length):0)},0),bl=M.on('res').filter(function(r){return !r.qty||!r.sum}).length,h='';
  if(c.ok)h+='<!--stage-->';
  else h+=_planBox(rev.length?(isEN?'Approve the revision':'Aproba revizia'):(isEN?'Approve the plan':'Aproba planul'),isEN?'After the board has signed the document, record the approval here. Then:':'Dupa ce conducerea a semnat documentul, scrie aici aprobarea. Apoi:',
    '<ul class="plan-ul"><li>'+(isEN?nO+' objectives with their targets appear on the Objectives page of '+c.Y+';':roNum(nO,'obiective','obiectiv')+(nO===1?' apare':' apar')+', cu tintele lor, in pagina Obiective a anului '+c.Y+';')+'</li><li>'+(rev.length?(isEN?'the deadlines in the Calendar are updated: new ones go in, those no longer in the plan come out; those done, and those you changed there, stay as they are;':'termenele din Calendar se actualizeaza: cele noi intra, cele scoase din plan ies; cele facute si cele schimbate de voi acolo raman cum sunt;'):
      isEN?D+(D===1?' deadline goes':' deadlines go')+' into the Calendar, each with the person responsible'+(D<DA.length?', if the plan is approved today (deadlines before the approval date are left out)':'')+';':roNum(D,'termene intra','termen intra')+' in Calendar, fiecare cu responsabilul lui'+(D<DA.length?', daca planul e aprobat azi (cele dinaintea datei aprobarii nu se mai pun)':'')+';')+'</li><li>'+
    (isEN?'the figures of '+c.B+' stay as they are now, even if a register is corrected later.':'cifrele din '+c.B+' raman cele de acum, chiar daca un registru se corecteaza mai tarziu.')+'</li></ul>'+
    (bl?'<p class="plan-mut">'+(isEN?'Not filled in yet: '+bl+(bl===1?' resource':' resources')+' without quantity or amount (step 3).':'Necompletate inca: '+roNum(bl,'resurse','resursa')+' fara cantitate sau suma (pasul 3).')+'</p>':'')+
    '<button class="btn bp" onclick="planApproveDlg()">'+ico('check')+(isEN?'Record the approval':'Scrie aprobarea')+'</button>');
  if(rev.length)h+='<div class="plan-box"><h3>'+(isEN?'Approvals':'Aprobari')+'</h3>'+rev.map(function(r){return '<div class="plan-r plan-r4"><div><b>'+(r.n?(isEN?'Revision ':'Revizia ')+r.n:(isEN?'First edition':'Prima editie'))+'</b></div><div>'+(r.date?esc(fmtDate(r.date)):nd())+'</div><div>'+esc(r.by||'')+'</div><div>'+esc(r.what||'')+'</div></div>'}).join('')+'</div>';
  return h;
}
async function _planStageHTML(c){
  var isEN=c.isEN,s=await planStage(c.Y,1,12);if(!s)return '';
  return _planBox(isEN?'Progress of the plan':'Stadiul planului',s.total?(isEN?s.done+' of '+s.total+' deadlines done, '+s.late.length+' late.':s.done+' din '+roNum(s.total,'termene facute','termen facut')+', '+s.late.length+(s.late.length===1?' intarziat':' intarziate')+'.'):(isEN?'No deadlines in the Calendar.':'Niciun termen in Calendar.'),
    s.late.slice(0,5).map(function(d){return '<div class="plan-r plan-r4"><div><b>'+esc(d.name)+'</b></div><div>'+esc(fmtDate(d.due_date))+'</div><div>'+esc(d.recipient||'')+'</div><div>'+icoDot('alarm')+(isEN?'late':'intarziat')+'</div></div>'}).join('')+
    '<div class="plan-add">'+_planLk(isEN?'Open the Calendar':'Deschide Calendarul',"nav('calendar')",'calendar')+'</div>');
}

// ── coloana din dreapta: ce intra in document
function _planSide(c){
  var isEN=c.isEN,o=c.rec.opts||{},off=o.off||{},full=o.full!==false,ph=phDir('a');
  var ck=function(k,t,on){return '<label class="plan-ch"><input type="checkbox"'+(on?' checked':'')+' onchange="planOpt('+_jsArg(k)+',this.checked)"><span>'+esc(plNoDia(t))+'</span></label>'};
  var h='<div class="plan-box"><h3>'+(isEN?'The document':'Documentul')+'</h3>'+tabBar([{id:'s',label:isEN?'Short':'Scurt',onclick:"planOpt('full',false)"},{id:'f',label:isEN?'Complete':'Complet',onclick:"planOpt('full',true)"}],full?'f':'s','pill')+
    '<p class="plan-mut">'+(full?(isEN?'The chapters and the annexes.':'Capitolele si anexele.'):(isEN?'Only the chapters, without annexes.':'Doar capitolele, fara anexe.'))+'</p><div class="plan-sep">'+(isEN?'Chapters':'Capitole')+'</div>'+
    PLAN_CH.map(function(x){return ck(x[0],x[isEN?2:1]+(x[0]==='data'?' '+c.B:''),!off[x[0]])}).join('');
  if(full)h+='<div class="plan-sep">'+(isEN?'Annexes':'Anexe')+'</div>'+PLAN_ANX.map(function(x,i){return ck('a_'+x[0],(i+1)+'. '+x[isEN?2:1],!off['a_'+x[0]])}).join('');
  h+='<div class="plan-sep">'+(isEN?'On the first page':'Pe prima pagina')+'</div>'+ck('visa',isEN?'Endorsement by '+planPh(1):'Viza '+ph,planVisaOn(c.rec));
  h+='<button class="btn '+(_planStep===5&&!c.ok?'bo':'bp')+' plan-w" onclick="planWord()">'+ico('download')+(isEN?'Download plan (Word)':'Descarca planul (Word)')+'</button><button class="btn bo plan-w" onclick="planDosar()">'+ico('download')+(isEN?'Download protocols (Word)':'Descarca protocoalele (Word)')+'</button></div>';
  return h+_planBox(isEN?'After approval':'Dupa aprobare',isEN?'The actions go into the Calendar, where they are marked as done. Their progress appears in the quarterly report, the annual report and the minutes.':'Activitatile intra in Calendar, unde se bifeaza cand sunt facute. Stadiul lor apare in raportul trimestrial, in cel anual si in procesul-verbal.');
}
async function planWord(){await genPlanWord(await planLoad(planYear()))}
async function planDosar(){await genDosarWord(await planLoad(planYear()))}

// ===================================================================
//  SCRIEREA: o schimbare = copia proaspat citita din baza + schimbarea. Un plan aprobat se schimba doar dupa redeschidere
// ===================================================================
async function _planEdit(fn,hi,opts){
  var rec=await planLoad(planYear());
  if(rec.status==='approved'&&!(opts&&opts.doc)){alert(_planT('Planul este aprobat. Deschide intai o revizie.','The plan is approved. Open a revision first.'));await render();return}
  fn(rec);delete rec._new;await pt('ipc_registry',rec);_planHi=hi||'';toastSaved();await _planRender();
}
function _planOv(rec,kind,k){var o=rec.ov[kind]||(rec.ov[kind]={});return o[k]||(o[k]={})}
async function planToggle(kind,k,on){await _planEdit(function(rec){_planOv(rec,kind,k).on=on},kind+'|'+k)}
async function planMonth(kind,k,m){
  var M=await planModel(await planLoad(planYear()),CFG.lang==='en'),r=M[kind].find(function(x){return x.k===k});if(!r)return;
  var ms=(r.ms||[]).indexOf(m)>=0?r.ms.filter(function(x){return x!==m}):(r.ms||[]).concat([m]).sort(function(a,b){return a-b});
  await _planEdit(function(rec){_planOv(rec,kind,k).ms=ms},kind+'|'+k)}
// capitolele, anexele si viza tin de document, nu de plan: se pot alege si dupa aprobare
async function planOpt(k,on){await _planEdit(function(rec){var o=rec.opts||(rec.opts={});if(k==='full')o.full=on;else if(k==='visa')o.visa=on;else{o.off=o.off||{};if(on)delete o.off[k];else o.off[k]=1}},'',{doc:true})}

// ── dialogul unui rand. Campurile: [cheia, tipul, eticheta]; se salveaza doar ce s-a schimbat fata de propunere
function _planFields(kind,r){
  var t=_planT,own=r.own||r._add,who=['resp','who',t('Responsabil','Responsible')];
  if(kind==='obj')return (own?[['t','area',t('Obiectivul','Objective')]]:[]).concat(r.foc?[]:[['op','op',t('Tinta','Target')],['target','num',t('Valoarea tintei','Target value')]],own?[['u','text',t('Unitatea (% sau text)','Unit (% or text)')]]:[],[who,['freq','freq',t('Cat de des se masoara','How often it is measured')],['prio','bool',t('Prioritar in acest an','Priority this year')]]);
  if(kind==='act')return [['t','area',t('Activitatea','Action')],who,['due','due',t('Pana cand','By when')],['ev','text',t('Dovada','Evidence')],['tg','text',t('Rezultatul asteptat','Result expected')]];
  if(kind==='risk')return [['t','area',t('Riscul','Risk')],['where','text',t('Unde','Where')],['p','n5',t('Probabilitate (1-5)','Likelihood (1-5)')],['i','n5',t('Impact (1-5)','Impact (1-5)')],['cause','area',t('Cauza','Cause')],['exist','area',t('Masuri existente','Existing measures')],['add','area',t('Ce se adauga','What is added')]];
  if(kind==='perm')return [['t','area',t('Activitatea','Activity')],who].concat(r.due&&r.due.ms?[['due','due',t('Cand','When')]]:[],[['tg','text',t('Rezultatul asteptat','Result expected')],['ev','text',t('Dovada','Evidence')]]);
  if(kind==='aud')return (r._add?[['k','cat',t('Ce se auditeaza','What is audited')]]:[]).concat([['where','text',t('Unde','Where')],who,['ms','ms',t('Lunile','Months')]]);
  if(kind==='trn')return [['t','area',t('Tema','Topic')],['forw','text',t('Pentru cine','For whom')],who,['ms','ms',t('Lunile','Months')],['ck','text',t('Cum se verifica','How it is checked')]];
  return [['t','area',t('Resursa','Resource')],['qty','text',t('Cantitate','Quantity')],['sum','text',t('Suma estimata (','Estimated amount (')+CUR+')']];
}
var PLAN_TITLES={obj:['Obiectiv','Objective'],act:['Activitate','Action'],risk:['Risc','Risk'],perm:['Activitate permanenta','Permanent activity'],aud:['Audit','Audit'],trn:['Instruire','Training'],res:['Resursa','Resource']};
function _planMsHTML(ms){var isEN=CFG.lang==='en';return '<div class="plan-ms">'+PLAN_ALL.map(function(m){return '<label><input type="checkbox" class="pl-ms" value="'+m+'"'+(ms.indexOf(m)>=0?' checked':'')+'>'+PLAN_MON[isEN?1:0][m-1]+'</label>'}).join('')+'</div>'}
function _planDueISO(due,Y){return !due?'':due.date||(due.d?(due.d==='02-28'?_planEnd(Y,2):Y+'-'+due.d):'')}
async function planEdit(kind,k,objK){
  var isEN=CFG.lang==='en',Y=planYear(),rec=await planLoad(Y);if(rec.status==='approved')return;
  if(!rec._new)_editRemember('ipc_registry',rec);
  var M=await planModel(rec,isEN),r=k===null?{_add:true,t:'',resp:'@coord',on:true,prio:true,op:'gte',target:'',u:'%',freq:'q',p:3,i:3,ms:[],due:{d:'03-31'},obj:objK?[objK]:[]}:M[kind].find(function(x){return x.k===k});if(!r)return;
  var ov=k===null?null:(rec.ov[kind]||{})[k],F=_planFields(kind,r),v0={},body='',lbl=function(f){return '<label for="pl-'+f[0]+'">'+esc(f[2])+'</label>'};
  if(kind!=='obj'||r.own||r._add)body+='';else body+='<p class="plan-dt"><b>'+esc(plNoDia(r.t))+'</b></p>';
  if(kind==='aud'&&!r._add)body+='<p class="plan-dt"><b>'+esc(plNoDia(r.t))+'</b></p>';
  F.forEach(function(f){var n=f[0],y=f[1],v=r[n]==null?'':r[n],x='';
    if(y==='who')v=planWho(v,isEN);
    if(n==='u')v=v==='p'?'%':v==='n'?'':v;
    if(y==='area')x='<textarea id="pl-'+n+'" rows="2">'+esc(v)+'</textarea>';
    else if(y==='text')x='<input id="pl-'+n+'" value="'+esc(v)+'">';
    else if(y==='who')x='<input id="pl-'+n+'" list="pl-people" value="'+esc(v)+'">';
    else if(y==='num')x='<input type="number" step="any" id="pl-'+n+'" value="'+esc(v)+'">';
    else if(y==='op')x='<select id="pl-'+n+'"><option value="gte"'+(v==='gte'?' selected':'')+'>'+(isEN?'at least':'cel putin')+'</option><option value="lte"'+(v==='lte'?' selected':'')+'>'+(isEN?'at most':'cel mult')+'</option></select>';
    else if(y==='freq')x='<select id="pl-'+n+'">'+Object.keys(PLAN_FREQ).map(function(q){return '<option value="'+q+'"'+(q===v?' selected':'')+'>'+esc(plNoDia(plL(PLAN_FREQ[q],isEN)))+'</option>'}).join('')+'</select>';
    else if(y==='n5')x='<select id="pl-'+n+'">'+[1,2,3,4,5].map(function(q){return '<option'+(q===+v?' selected':'')+'>'+q+'</option>'}).join('')+'</select>';
    else if(y==='cat')x='<select id="pl-'+n+'">'+activeIpcCats().filter(function(q){return q.audit_type!=='agregat'&&!M.aud.some(function(a){return a.k===q.id})}).map(function(q){return '<option value="'+esc(q.id)+'">'+esc(isEN?(q.name_en||q.name_ro):q.name_ro)+'</option>'}).join('')+'</select>';
    else if(y==='ms')x=_planMsHTML(v||[]);
    else if(y==='due'){var ms=!!v.ms;x='<select id="pl-duek" onchange="_planDueKind()"><option value="d"'+(ms?'':' selected')+'>'+(isEN?'by a date':'pana la o data')+'</option><option value="m"'+(ms?' selected':'')+'>'+(isEN?'in certain months':'in anumite luni')+'</option></select><div id="pl-dued"'+(ms?' hidden':'')+'><input type="date" id="pl-due" value="'+_planDueISO(v,Y)+'"></div><div id="pl-duem"'+(ms?'':' hidden')+'>'+_planMsHTML(v.ms||[])+'</div>'}
    if(y==='bool'){body+='<label class="plan-ch"><input type="checkbox" id="pl-'+n+'"'+(v?' checked':'')+'><span>'+f[2]+'</span></label>';v0[n]=!!v;return}
    v0[n]=y==='due'?JSON.stringify(_planNormDue(v,Y)):y==='ms'?JSON.stringify(v||[]):String(v);
    body+='<div class="fg">'+(y==='ms'||y==='due'?'<label>'+f[2]+'</label>':lbl(f))+x+'</div>'});
  var P=[];(CFG.personnel||[]).forEach(function(p){if(p&&p.name&&P.indexOf(p.name)<0)P.push(p.name)});Object.keys(PLAN_ROLES).forEach(function(q){var n=planWho('@'+q,isEN);if(P.indexOf(n)<0)P.push(n)});
  body+='<datalist id="pl-people">'+P.map(function(n){return '<option value="'+esc(n)+'"></option>'}).join('')+'</datalist>';
  if(!isEN&&['act','risk','perm','trn','res'].indexOf(kind)>=0)body+='<p class="plan-mut">Textul intra in document asa cum e scris aici.</p>';
  _planForm={kind:kind,k:k,F:F,v0:v0,obj:r.obj||[]};
  var chg=ov&&Object.keys(ov).some(function(q){return q!=='on'});
  openM((k===null?(isEN?'Add: ':'Adauga: '):'')+plL(PLAN_TITLES[kind],isEN),body,
    (r.own?'<button class="btn btn-danger" onclick="planDrop()">'+(isEN?'Delete the row':'Sterge randul')+'</button><span class="act-sp"></span>':chg?'<button class="btn bo" onclick="planReset()">'+(isEN?'Back to the proposal':'Inapoi la propunere')+'</button><span class="act-sp"></span>':'')+
    '<button class="btn bo" onclick="safeCloseM()">'+(isEN?'Cancel':'Anuleaza')+'</button><button class="btn bp" onclick="planSave()">'+(isEN?'Save':'Salveaza')+'</button>');
  attachDirtyTracking();
}
function _planNormDue(d,Y){return d&&d.ms?{ms:d.ms}:{date:_planDueISO(d,Y)}}
function _planDueKind(){var m=document.getElementById('pl-duek').value==='m';document.getElementById('pl-dued').hidden=m;document.getElementById('pl-duem').hidden=!m}
function _planMsRead(root){return Array.from(root.querySelectorAll('.pl-ms:checked')).map(function(x){return +x.value})}
// citeste dialogul; null = ceva de completat (mesajul s-a dat). Se intoarce doar ce difera de propunere (la un rand nou, tot)
function _planRead(){
  var f=_planForm,Y=planYear(),out={},t=_planT,E=function(n){return document.getElementById('pl-'+n)};
  for(var x of f.F){var n=x[0],y=x[1],v;
    if(y==='bool')v=E(n).checked;
    else if(y==='ms'){v=_planMsRead(document.getElementById('mdc'));if(!v.length&&f.kind==='aud'){alert(t('Alege cel putin o luna.','Choose at least one month.'));return null}}
    else if(y==='due'){
      if(E('duek').value==='m'){v={ms:_planMsRead(E('duem'))};if(!v.ms.length){alert(t('Alege cel putin o luna.','Choose at least one month.'));return null}}
      else{v={date:E('due').value};if(!parseDate(v.date)||yearOfDate(v.date)!==Y){alert(t('Alege o data din anul ','Choose a date in ')+Y+'.');return null}}}
    else if(y==='num'){v=E(n).value.trim();if(v===''||isNaN(+v)){alert(t('Scrie valoarea tintei.','Enter the target value.'));return null}v=+v}
    else if(y==='n5')v=+E(n).value;
    else{v=E(n).value.trim();if(!v&&(n==='t'||n==='k')){alert(t('Scrie textul.','Enter the text.'));return null}}
    var same=y==='due'||y==='ms'?JSON.stringify(v)===f.v0[n]:y==='bool'?v===f.v0[n]:String(v)===f.v0[n];
    if(f.k===null||!same)out[n]=v}
  if(f.kind==='obj'&&out.u!==undefined)out.u=out.u==='%'?'p':out.u||'n';
  return out;
}
async function planSave(){
  var f=_planForm,v=_planRead();if(!v)return;
  if(!(await _editCheckConflict('ipc_registry','plan_'+planYear(),{onReload:render})))return;
  var k=f.k===null&&f.kind!=='aud'?genId('u'):f.k===null?v.k:f.k;closeM();
  if(f.k===null&&f.kind==='act'&&f.obj[0])_planOpen[f.obj[0]]=true;
  await _planEdit(function(rec){
    if(f.k===null){var L=rec.add[f.kind]||(rec.add[f.kind]=[]),row=Object.assign({},v,{k:k});if(f.kind==='act')row.obj=f.obj;L.push(row)}
    else Object.assign(_planOv(rec,f.kind,k),v)},f.kind+'|'+k);
}
async function planReset(){var f=_planForm;closeM();await _planEdit(function(rec){var o=_planOv(rec,f.kind,f.k),on=o.on;rec.ov[f.kind][f.k]=on===undefined?{}:{on:on}},f.kind+'|'+f.k)}
async function planDrop(){var f=_planForm;if(!confirm(_planT('Stergi randul din plan?','Delete the row from the plan?')))return;closeM();
  await _planEdit(function(rec){rec.add[f.kind]=(rec.add[f.kind]||[]).filter(function(x){return x.k!==f.k});if(rec.ov[f.kind])delete rec.ov[f.kind][f.k];
    if(f.kind==='obj'&&rec.add.act)rec.add.act=rec.add.act.filter(function(x){return (x.obj||[]).indexOf(f.k)<0})})}

// ── aprobarea
async function planApproveDlg(){
  var isEN=CFG.lang==='en',rec=await planLoad(planYear()),n=(rec.rev||[]).length;if(!rec._new)_editRemember('ipc_registry',rec);
  openM(n?(isEN?'Approve revision '+n:'Aproba revizia '+n):(isEN?'Approve the plan for '+rec.year:'Aproba planul pentru '+rec.year),
    '<div class="fr"><div class="fg"><label for="pl-nr">'+(isEN?'Number':'Numarul')+'</label><input id="pl-nr" value="'+esc(n?'':rec.number||'')+'"></div><div class="fg"><label for="pl-ad">'+(isEN?'Date':'Data')+'</label><input type="date" id="pl-ad" value="'+todayISO()+'"></div></div>'+
    '<div class="fg"><label for="pl-by">'+(isEN?'Approved by':'Aprobat de')+'</label><input id="pl-by" value="'+esc(plNoDia(planBoard(isEN)))+'"></div>'+
    (n?'<div class="fg"><label for="pl-what">'+(isEN?'What changed':'Ce s-a schimbat')+'</label><textarea id="pl-what" rows="2"></textarea></div>':''),
    '<button class="btn bo" onclick="safeCloseM()">'+(isEN?'Cancel':'Anuleaza')+'</button><button class="btn bp" onclick="planApproveSave()">'+(isEN?'Save the approval':'Salveaza aprobarea')+'</button>');
  attachDirtyTracking();
}
async function planApproveSave(){
  var isEN=CFG.lang==='en',g=function(i){var e=document.getElementById(i);return e?e.value.trim():''},info={number:g('pl-nr'),date:g('pl-ad'),by:g('pl-by'),what:g('pl-what')};
  if(!parseDate(info.date)||yearOfDate(info.date)<2000){alert(isEN?'Enter the date of approval.':'Scrie data aprobarii.');return}
  if(!(await _editCheckConflict('ipc_registry','plan_'+planYear(),{onReload:render})))return;
  closeM();var r=null;
  showGen(isEN?'Recording the approval...':'Se scrie aprobarea...');
  try{r=await planApprove(await planLoad(planYear()),info,isEN)}
  catch(e){errAlert(e,'Aprobarea nu s-a putut salva.','The approval could not be saved.')}
  finally{hideGen()}
  await render();
  if(r)showToast(isEN?'The plan for '+r.rec.year+' is approved. Objectives updated: '+r.obj+'. Deadlines written in the Calendar: '+r.dl+'.':'Planul pentru '+r.rec.year+' este aprobat. Obiective actualizate: '+r.obj+'. Termene scrise in Calendar: '+r.dl+'.',8000);
}
async function planRevise(){
  if(!confirm(_planT('Deschizi planul pentru o revizie? Cifrele se citesc din nou din registre. Obiectivele si termenele din Calendar raman pana la noua aprobare.','Open the plan for a revision? The figures are read again from the registers. The objectives and the Calendar deadlines stay until the new approval.')))return;
  await planReopen(await planLoad(planYear()));toastSaved();await render();
}
