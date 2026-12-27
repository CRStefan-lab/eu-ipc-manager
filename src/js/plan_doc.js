// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ===================================================================
//  PLANUL ANUAL IN WORD (macheta „varianta 3”, aprobata de user la 23.12.2026)
//  Scris din planBuild (plan_date.js): fiecare cifra vine din F (registrele anului analizat), fiecare rand din M (planul cu schimbarile spitalului).
//  Optiunile din inregistrare: opts.full = cu anexe; opts.off = capitolele si anexele scoase; opts.visa = rubrica de viza a autoritatii.
//  Capitolele si anexele se numeroteaza dupa ce e pastrat, iar trimiterile din text urmeaza numerotarea.
//  Ce tine de o tara apare doar cand profilul numeste acel act (_roTermOn): textele despre Ordinele 1101, 1761 si 1226.
// ===================================================================
var PLAN_CH=[['basis','Scop și bază','Purpose and basis'],['data','Analiza anului','Review of the year'],['zones','Zone și riscuri','Areas and risks'],['obj','Obiective','Objectives'],
  ['act','Planul de activități','Action plan'],['cal','Programul pe luni','Monthly schedule'],['res','Resurse','Resources'],['follow','Urmărire și revizuire','Monitoring and review']];
var PLAN_ANX=[['risk','Registrul riscurilor','Risk register'],['samp','Planul de autocontrol','Environmental sampling plan'],['clean','Curățenie și dezinfecție','Cleaning and disinfection'],['hands','Igiena mâinilor','Hand hygiene'],
  ['audit','Programul de audit','Audit programme'],['train','Planul de instruire','Training plan'],['atb','Utilizarea antibioticelor','Use of antibiotics'],['waste','Deșeurile medicale','Healthcare waste'],
  ['water','Apa și dăunătorii','Water and pest control'],['vacc','Vaccinarea personalului','Staff vaccination'],['ind','Indicatorii: definiții și formule','Indicators: definitions and formulas'],['term','Termene și documente','Deadlines and documents']];
// PLAN_PERM.an = numarul anexei in PLAN_ANX (1 = prima)
function planAnnexKey(n){return n>0&&PLAN_ANX[n-1]?PLAN_ANX[n-1][0]:''}
// numele echipei si al autoritatii vin fara diacritice din valorile de tara; documentul planului are diacritice
function _plDia(s,isEN){return isEN?s:String(s).replace(/infectiilor/g,'infecțiilor').replace(/autoritatea de sanatate publica/gi,'autoritatea de sănătate publică').replace(/autoritatii de sanatate publica/gi,'autorității de sănătate publică').replace(/Sanatate publica/g,'Sănătate publică').replace(/sanatate/g,'sănătate')}
// baza legala: randurile profilului (plan.basis), altfel cadrul general; cadrul OMS e mereu ultimul
function planBasis(isEN){
  var L=profileList('plan.basis').filter(function(r){return r&&r.name&&r.text}).map(function(r){return isEN?[r.name,r.text]:[r.nameRo||r.name,r.textRo||r.text]});
  if(!L.length)L=isEN?[['National rules','the national guidelines on infection prevention, disinfection and healthcare waste, as in force'],['Council Recommendation 2009/C 151/01','infection prevention programmes, surveillance and trained staff in every healthcare institution']]:
    [['Regulile naționale','ghidurile naționale de prevenire a infecțiilor, de dezinfecție și de gestionare a deșeurilor medicale, în vigoare'],['Recomandarea Consiliului 2009/C 151/01','programe de prevenire a infecțiilor, supraveghere și personal instruit în fiecare unitate']];
  return L.concat([isEN?['WHO framework','the eight core components of an infection prevention and control programme']:['Cadrul OMS','cele opt componente de bază ale programului de prevenire a infecțiilor']]);
}
function planVisaOn(rec){var o=rec&&rec.opts;return o&&o.visa!=null?!!o.visa:cpv('plan.visa')===true}

async function genPlanWord(rec){
  var isEN=CFG.lang==='en';
  showGen(isEN?'Generating the annual plan...':'Se genereaza planul anual...');
  try{
    rec=rec||await planLoad(planDefaultYear());
    var M=await planModel(rec,isEN),L=await planDoc(rec,M,isEN),Y=M.year;
    await saveDocx(L,(isEN?'Annual_Plan_':'Plan_Anual_')+Y+'.docx');
  }catch(e){errAlert(e,'Planul nu s-a putut genera.','The plan could not be generated.')}
  finally{hideGen()}
}

async function planDoc(rec,M,isEN){
  var tt=function(ro,en){return isEN?en:ro},L=planLib({isEN:isEN}),W=L.W,F=M.F,Y=M.year,B0=M.base,P=L.P,H1=L.H1,H2=L.H2,B=L.B,T=L.T,R=L.R,cap=L.cap,fig=L.fig,note=L.note;
  var off=(rec.opts&&rec.opts.off)||{},full=!rec.opts||rec.opts.full!==false,CH=PLAN_CH.filter(function(c){return !off[c[0]]}),AN=full?PLAN_ANX.filter(function(a){return !off['a_'+a[0]]}):[];
  var nm=function(a){return a[isEN?2:1]},chNo=function(k){return CH.findIndex(function(c){return c[0]===k})+1},anNo=function(k){return AN.findIndex(function(a){return a[0]===k})+1};
  var anx=function(k,pre){var n=anNo(k);return n?(pre||'')+tt('Anexa ','Annex ')+n:''},anxP=function(k){var a=anx(k);return a?' ('+a+')':''};
  var ro1=_roTermOn('regulations.mainOrder','OMS 1101/2016'),ro2=_roTermOn('termsEn.disinfectionOrder','MoH Order 1761/2021'),ro3=_roTermOn('regulations.wasteOrder','OMS 1226/2012');
  var team=_plDia(_team('n'),isEN),teamS=_plDia(_team('s'),isEN),ph=_plDia(planPh(isEN),isEN),comm=_plDia(planCommittee(isEN),isEN),board=planBoard(isEN),up=function(s){s=String(s||'');return s.charAt(0).toUpperCase()+s.slice(1)};
  var who=function(x){return planWho(x,isEN)},due=function(d){return planDue(d,Y,isEN)},b=function(s){return {s:s,b:true}},ce=function(s,o){return Object.assign({s:s,a:'c'},o||{})},ri=function(s){return {s:s,a:'r'}};
  var pc=function(v,d){return planPct(v,isEN,d)},PL=function(n,ro,ro1x,en,en1){return isEN?n+' '+(n===1?en1:en):roNum(n,ro,ro1x)},from=function(L0){return L0.join(', ')};
  var nv=pal('neutral',true),lt=palA(nv,.32),per=periodLabel(1,F.lm),perL=PLAN_MON_L[isEN?1:0][0]+(F.lm>1?'–'+PLAN_MON_L[isEN?1:0][F.lm-1]:'');
  var PR=ce(tt('prioritar','priority'),{b:true,f:'warn-bg',c:'warn-ink'}),MN=ce(tt('se menține','keep'),{c:'chart-text'}),mk=[0,1,2,3,4,5,6,7,8,9,10,11];
  var tgt=function(o){return planTarget(o,isEN)},val=function(o){return o.foc?tt('deschis','open'):planVal(o.v,o.u,isEN)},O=function(k){return M.obj.find(function(o){return o.k===k&&o.on})};
  var ob=function(ks,pre){var n=M.nr(ks);return n?(pre===undefined?tt('ob. ','obj. '):pre)+n:''},hasP=F.iaam.nP>0,anyP=F.omzP>0||hasP||F.ac.nP>0;
  var refs=function(a){return [a.risk&&M.riskId(a.risk),ob(a.obj)].filter(Boolean).join(', ')};
  var frq=function(f){return plL(PLAN_FREQ[f]||f,isEN)},lvT={inalt:tt('înalt','high'),mediu:tt('mediu','medium'),scazut:tt('scăzut','low')},lvF={inalt:'warn-cell',mediu:'warn-bg',scazut:'ok-bg'};
  var fqT={lunar:tt('lunar','monthly'),trimestrial:tt('trimestrial','quarterly'),semestrial:tt('la 6 luni','every 6 months'),anual:tt('anual','yearly'),eveniment:tt('după eveniment','after an event')};
  var serve=function(risks,objs,acts,perms,tail){ // randul de sub titlul anexei: ce riscuri, obiective si activitati serveste, dupa numerele lor din plan
    var r=risks.map(M.riskId).filter(Boolean),o=M.nr(objs),a=[];risks.forEach(function(k){a=a.concat(M.actIds(k))});a=a.concat(M.actIds(null,objs));a=a.filter(function(x,i){return a.indexOf(x)===i}).sort(function(x,y){return x.slice(1)-y.slice(1)});
    var pm=(perms||[]).map(function(k){var p=M.perm.find(function(x){return x.k===k});return p&&p.id}).filter(Boolean),z=[];
    if(r.length)z.push(tt(r.length>1?'riscurile ':'riscul ',r.length>1?'risks ':'risk ')+r.join(', '));if(o)z.push(tt(o.indexOf(',')>0?'obiectivele ':'obiectivul ',o.indexOf(',')>0?'objectives ':'objective ')+o);
    if(a.length)z.push(tt(a.length>1?'activitățile ':'activitatea ',a.length>1?'activities ':'activity ')+a.join(', '));if(pm.length)z.push(tt(pm.length>1?'activitățile permanente ':'activitatea permanentă ',pm.length>1?'ongoing activities ':'ongoing activity ')+pm.join(', '));
    L.lead((z.length?tt('Servește ','Supports ')+z.join('; ')+'.':'')+(tail?(z.length?' ':'')+tail:''))};

  // ───────── coperta
  L.sec({cover:true,name:''});
  L.sp(700);L.add(new Paragraph({spacing:{after:40},children:[R(CFG.hospital_name||tt('Spitalul','Hospital'),{bold:true,size:26,color:WC.navy})]}));
  L.add(new Paragraph({spacing:{after:0},children:[R(_teamIsCpiaam()?tt('Compartimentul de Prevenire a Infecțiilor Asociate Asistenței Medicale (CPIAAM)','Healthcare-associated infection prevention department (CPIAAM)'):up(team),{size:20,color:WC.gray})]}));
  L.sp(1700);L.add(new Paragraph({spacing:{after:160},border:{top:{style:BorderStyle.SINGLE,size:24,color:WC.navy,space:18}},children:[R(tt('Planul anual de supraveghere, prevenire și limitare a infecțiilor asociate asistenței medicale','Annual plan for the surveillance, prevention and control of healthcare-associated infections'),{bold:true,size:46,color:WC.navy})]}));
  L.add(new Paragraph({spacing:{before:120,after:500},children:[R(String(Y),{bold:true,size:72,color:WC.navy})]}));
  var revN=(rec.rev||[]).length,appr=rec.status==='approved';
  T([2400,2419,2400,2419],null,[
    [b(tt('Număr și dată','Number and date')),(appr&&rec.number||'________')+' / '+(appr&&rec.approved_date?fmtDate(rec.approved_date):'___.___.______'),b(tt('Ediția','Edition')),tt('1, revizia ','1, revision ')+(appr?revN-1:revN)],
    [b(tt('Valabil','Valid')),fmtDate(Y+'-01-01')+' – '+fmtDate(Y+'-12-31'),b(tt('Date folosite','Data used')),perL+' '+B0],
    [b(tt('Se revizuiește','Reviewed')),tt('anual sau după un focar','yearly or after an outbreak'),b(tt('Anexe','Annexes')),String(AN.length)]],'llll');
  if(!appr)note(tt('**Proiect.** Cifrele se citesc din registre până la aprobare, apoi rămân fixe.','**Draft.** Figures are read from the registers until approval, then they stay fixed.'));
  L.sp(400);
  var pos=function(role,t){var p=(CFG.personnel||[]).find(function(x){return x&&x.role===role&&x.name});return [p?p.name:'',t]};
  var sg=function(h,ls){var k=[new Paragraph({spacing:{after:130},children:[R(h,{bold:true,size:18,color:WC.navy})]})];
    ls.forEach(function(x){k.push(new Paragraph({spacing:{after:0},children:[R(x[0],{size:18,bold:true})]}),new Paragraph({spacing:{after:300},children:[R(x[1],{size:17,color:WC.gray})]}),new Paragraph({spacing:{after:180},children:[R('..........................................',{size:17,color:WC.gray})]}))});return k};
  var sc=[sg(tt('Aprobat, ','Approved, ')+board,[pos('manager',tt('manager','hospital manager')),pos('director_medical',tt('director medical','medical director'))]),
    sg(tt('Întocmit, ','Prepared by, ')+teamS,[pos('coordinator',tt('coordonator','lead')),pos('asistent_igiena',tt('asistent de prevenire a infecțiilor','infection prevention nurse'))])];
  if(planVisaOn(rec))sc.splice(1,0,sg(tt('Avizat, ','Endorsed, ')+ph,[['',tt('director executiv','director')],['',tt('medic epidemiolog','epidemiologist')]]));
  L.row(sc,sc.length===3?[3213,3212,3213]:[4819,4819],{top:true});

  // ───────── pe scurt
  L.sec({name:tt('Planul pe scurt','The plan in brief')});
  H1(tt('Planul pe scurt','The plan in brief'),'c0');
  var nO=M.obj.filter(function(o){return o.on}).length,nP=M.prio.length,nK=M.keep.length;
  if(!M.measured)P(tt('Registrele anului '+B0+' nu au date din care să se măsoare țintele, deci planul pornește de la țintele obișnuite. Pentru '+Y+' are **'+roNum(nO,'obiective','obiectiv')+'**; primul pas e strângerea datelor care lipsesc.',
    'The '+B0+' registers have no data from which targets can be measured, so the plan starts from the usual targets. For '+Y+' it has **'+PL(nO,'','','objectives','objective')+'**; the first step is to collect the missing data.'));
  else P(tt((M.measured===1?planMetText(M,perL+' '+B0,false):'În '+perL+' '+B0+' spitalul a atins **'+M.met+' din '+M.measured+(_roDe(M.measured)?' de':'')+' ținte măsurate**.')+' Pentru '+Y+' planul are **'+roNum(nO,'obiective','obiectiv')+': '+nP+' prioritare**, la care rezultatul din '+B0+' e sub țintă, lipsește sau cere închiderea unui focar, și '+nK+' care se mențin.',
    (M.measured===1?planMetText(M,perL+' '+B0,true):'In '+perL+' '+B0+' the hospital met **'+M.met+' of '+M.measured+' measured targets**.')+' For '+Y+' the plan has **'+PL(nO,'','','objectives','objective')+': '+nP+' priorities**, where the '+B0+' result is below target, missing or requires an outbreak to be closed, and '+nK+' to be kept.'));
  var stRole={conform:['ok','ok',tt('atinsă','met')],atentie:['warn','warn-ink',tt('neatinsă','not met')],neconform:['alarm','alarm',tt('neatinsă','not met')],neinregistrat:['neutral',null,'']};
  var pref=['rate','hands','ac','ddd','train','preop','equip'],kp=M.prio.filter(function(o){return !o.foc&&o.v!=null&&o.k!=='rate'}).sort(function(x,y){var s=function(o){return o.st==='neconform'?0:1},q=function(o){var i=pref.indexOf(o.k);return i<0?99:i};return s(x)-s(y)||q(x)-q(y)});
  if(O('rate'))kp.unshift(O('rate'));
  M.keep.forEach(function(o){if(kp.length<4&&o.v!=null&&kp.indexOf(o)<0)kp.push(o)});
  if(kp.length)L.kpi(kp.slice(0,4).map(function(o){var s=stRole[o.st]||stRole.neinregistrat;return {l:o.t,v:planVal(o.v,o.u,isEN),t:tt('ținta ','target ')+tgt(o)+(s[2]?': '+s[2]:''),role:s[0],ink:s[1]}}));
  var RK=M.risk.filter(function(r){return r.on}),W0=planWorstProbe(F);
  var riskData=function(r){
    if(r.own)return r.exist||r.cause||'—';
    if(r.k.indexOf('foc:')===0){var f=F.foc.find(function(x){return 'foc:'+x.id===r.k});return f?tt('Focar deschis: ','Open outbreak: ')+f.path+tt(', '+roNum(f.n,'cazuri','caz'),', '+f.n+(f.n===1?' case':' cases')):r.t}
    if(r.k==='cdi')return tt(roNum(F.icd,'cazuri','caz')+' în registrul ICD',F.icd+(F.icd===1?' case':' cases')+' in the CDI register');
    if(r.k==='probe'&&W0)return rProbe(W0[0])+': '+tt(W0[2]+' din '+roNum(W0[1],'probe','probă')+' neconforme; în total '+pc(F.ac.pct)+' conforme',W0[2]+' of '+W0[1]+' samples non-compliant; '+pc(F.ac.pct)+' compliant overall');
    var x=r.obj.map(function(k){return M.obj.find(function(o){return o.k===k})}).filter(Boolean).map(function(o){return o.t+': '+val(o)});return x.length?x.join('; '):r.exist};
  if(RK.length){
    cap(tt('Firul planului: ce arată datele, ce risc e, ce ne propunem și ce facem','The thread of the plan: what the data show, the risk, the aim and the action'));
    T([2950,560,2400,3168,560],[tt('Ce arată datele din ','What the data show, ')+B0,tt('Risc','Risk'),tt('Obiectivul pentru ','Aim for ')+Y,tt('Ce facem','What we do'),tt('Act.','Act.')],RK.map(function(r){
      var os=r.obj.map(function(k){return M.obj.find(function(o){return o.k===k&&o.on})}).filter(Boolean);
      return [riskData(r),b(r.id),os.length?os.map(function(o){return tgt(o)+' ('+tt('ob. ','obj. ')+o.nr+')'}).join('; '):tt('cazuri găsite la timp, sub control','cases found early, under control'),r.add||'—',b(M.actIds(r.k).join(', ')||'—')]}),'lcllc',{pad:42});
  }
  H2(tt('Cuprins','Contents'));
  var col=function(a){return a.length?a.map(function(x){return new Paragraph({spacing:{after:60},children:[L.link(x[0],x[1])]})}):[new Paragraph({children:[]})]},cA=CH.map(function(c,i){return ['c_'+c[0],(i+1)+'. '+nm(c)+(c[0]==='data'?' '+B0:'')]}),aA=AN.map(function(a,i){return ['a_'+a[0],tt('Anexa ','Annex ')+(i+1)+'. '+nm(a)]}),hf=Math.ceil(aA.length/2);
  L.row([col(cA),col(aA.slice(0,hf)),col(aA.slice(hf))],[2900,3369,3369],{m:{top:0,bottom:0,left:0,right:100}});

  if(CH.length)L.sec({name:tt('Planul ','Plan ')+Y});
  var chap=function(k){var n=chNo(k);if(!n)return false;var c=PLAN_CH.find(function(x){return x[0]===k});H1(n+'. '+nm(c)+(k==='data'?' '+B0:''),'c_'+k);return true};
  // ───────── scop si baza
  if(chap('basis')){
    P(tt('Planul spune ce face spitalul în '+Y+' ca infecțiile asociate asistenței medicale (IAAM) să fie găsite devreme, prevenite și ținute sub control. Se aplică în toate secțiile, compartimentele și serviciile, pentru tot personalul, inclusiv studenți, practicanți și firme contractate. Devine obligatoriu după aprobare.',
      'The plan sets out what the hospital does in '+Y+' so that healthcare-associated infections (HAI) are found early, prevented and kept under control. It applies to all wards, units and services and to all staff, including students, trainees and contractors. It is binding once approved.'));
    cap(tt('Pe ce se sprijină planul','What the plan is based on'));
    T([2700,6938],[tt('Baza','Basis'),tt('Ce cere','What it requires')],planBasis(isEN).map(function(r){return [b(r[0]),r[1]]}),'ll',{pad:30});
    cap(tt('Cine răspunde','Who is responsible'));
    T([3400,6238],[tt('Cine','Who'),tt('De ce răspunde în acest plan','Responsibility in this plan')],[
      [b(up(board)),tt('aprobă planul și resursele, analizează stadiul în fiecare trimestru și la final de an','approves the plan and the resources, reviews progress every quarter and at year end')],
      [b(up(comm)),tt('șefii de secție, farmacia, laboratorul și '+team+'; se întâlnește trimestrial, urmărește planul','heads of ward, pharmacy, laboratory and the '+team.replace(/^the /,'')+'; meets quarterly, follows the plan')],
      [b(up(teamS)),tt('coordonează, măsoară, verifică, raportează, propune corecții','coordinates, measures, checks, reports, proposes corrections')],
      [b(tt('Șefii de secție și asistenții-șefi','Heads of ward and head nurses')),tt('aplică măsurile în secție, semnalează cazurile în 24 de ore, asigură participarea la instruire','apply the measures on the ward, report cases within 24 hours, ensure staff attend training')],
      [b(tt('Laborator, farmacie, sterilizare, administrativ','Laboratory, pharmacy, sterilisation, facilities')),tt('dau datele lunare și duc la capăt activitățile care îi numesc','provide monthly data and complete the activities assigned to them')],
      [b(tt('Tot personalul','All staff')),tt('respectă precauțiunile standard și procedurile, anunță neconformitățile','follow standard precautions and procedures, report non-conformities')]],'ll',{pad:30});
  }
  // ───────── analiza anului
  if(chap('data')){
    var any=F.omz>0||F.iaam.n>0||F.ac.n>0||F.audN>0||!!F.atb||F.trnN>0||F.waste.ms.length>0;
    if(!any)P(tt('În registre nu sunt date din '+B0+'. Tabelul se completează după ce sunt introduse.','The registers have no data for '+B0+'. The table fills in once they are entered.'));
    else P(tt('Cifrele acoperă '+perL+' '+B0+(F.lm<12?', lunile cu date la întocmire':'')+'.'+(anyP?' Comparația se face cu aceleași luni din '+(B0-1)+'.':''),'Figures cover '+perL+' '+B0+(F.lm<12?', the months with data at the time of writing':'')+'.'+(anyP?' They are compared with the same months of '+(B0-1)+'.':'')));
    var chg=function(a,p){if(!(p>0)||!(a>0))return '';var d=(a-p)/p*100;return Math.abs(d)<3?tt('aproape neschimbat','almost unchanged'):(d>0?tt('mai mult cu ','up by '):tt('mai puțin cu ','down by '))+pc(Math.abs(d))},n0=function(x){return x>0?fn(x):'—'};
    var up1=(F.iaam.sec||[]).filter(function(x){return x[1]>x[2]}).sort(function(x,y){return (y[1]-y[2])-(x[1]-x[2])})[0],dn1=(F.iaam.sec||[]).filter(function(x){return x[1]<x[2]}).sort(function(x,y){return (y[2]-y[1])-(x[2]-x[1])})[0],OT=(bmVal('activity','occupancy_high')||{}).value,oR=O('rate');
    cap(tt('Indicatorii principali, ','Main indicators, ')+perL);
    T([3000,1300,1300,4038],[tt('Indicator','Indicator'),String(B0-1),String(B0),tt('Ce înseamnă pentru ','What it means for ')+Y],[
      tt('Activitate','Activity'),
      [tt('Zile de spitalizare','Patient-days'),n0(F.omzP),n0(F.omz),chg(F.omz,F.omzP)||'—'],
      [tt('Pacienți externați','Discharges'),n0(F.extP),n0(F.ext),F.ext>0&&F.omz>0?tt('durata medie '+fnr(F.omz/F.ext,2)+' zile','average stay '+fnr(F.omz/F.ext,2)+' days'):'—'],
      [tt('Ocuparea paturilor','Bed occupancy'),pc(F.occP),pc(F.occ.pct),F.occ.pct!=null&&OT?tt(F.occ.hi+' din '+roNum(F.occ.n,'secții cu paturi','secție cu paturi')+(F.occ.hi===1?' trece de ':' trec de ')+pc(OT,0)+(F.occ.hi?': mai puțin timp pentru curățenie între pacienți':''),F.occ.hi+' of '+F.occ.n+' inpatient wards above '+pc(OT,0)+(F.occ.hi?': less time for cleaning between patients':'')):'—'],
      tt('Infecții asociate asistenței medicale','Healthcare-associated infections'),
      [tt('Cazuri','Cases'),hasP?String(F.iaam.nP):'—',F.iaam.n||F.omz>0?String(F.iaam.n):'—',!hasP||!(F.iaam.n||F.omz>0)?'—':up1?tt('creștere în ','increase in ')+rSec(up1[0])+tt(': de la ',': from ')+up1[2]+tt(' la ',' to ')+up1[1]:F.iaam.n?tt('nicio secție în creștere','no ward increasing'):tt('niciun caz înregistrat: de verificat dacă toate cazurile sunt semnalate','no case recorded: check that every case is reported')],
      [tt('Rata la 1000 zile-pacient','Rate per 1000 patient-days'),fnd(F.iaam.rateP,2),fnd(F.iaam.rate,2),oR&&oR.v!=null?(oR.met?tt('ținta de ','target of ')+planVal(oR.target,'n',isEN)+tt(' atinsă',' met'):tt('peste ținta de ','above the target of ')+planVal(oR.target,'n',isEN)):'—'],
      [tt('Rata la 100 de externări','Rate per 100 discharges'),fnd(F.iaam.r100P,2),fnd(F.iaam.r100,2),F.iaam.r100!=null?tt('aceleași cazuri, raportate la externări','the same cases, per discharges'):'—'],
      [tt('Germeni multirezistenți','Multidrug-resistant organisms'),F.iaam.eligP?F.iaam.mdrP+tt(' din ',' of ')+F.iaam.eligP:'—',F.iaam.elig?F.iaam.mdr+tt(' din ',' of ')+F.iaam.elig:'—',F.iaam.elig?tt('din cazurile cu germeni care pot fi multirezistenți','of cases with organisms that can be multidrug-resistant'):'—'],
      tt('Autocontrol microbiologic','Environmental sampling'),
      [tt('Probe conforme','Compliant samples'),pc(F.ac.pctP),pc(F.ac.pct),F.ac.n?tt(F.ac.conf+' din '+roNum(F.ac.n,'probe','probă')+' în '+B0+(F.ac.nP?', '+F.ac.confP+' din '+F.ac.nP+' în '+(B0-1):''),F.ac.conf+' of '+F.ac.n+' samples in '+B0+(F.ac.nP?', '+F.ac.confP+' of '+F.ac.nP+' in '+(B0-1):'')):tt('nicio probă înregistrată','no sample recorded')]],'lrrl',{pad:30});
    if(F.miss.length)note(tt('Zilele-pacient lipsesc pentru '+haMonthsLabel(F.miss)+' '+B0+': zilele de spitalizare, cazurile și ratele de mai sus sunt pe celelalte luni'+(F.missP.length?'':', în ambii ani')+'.','Patient-days are missing for '+haMonthsLabel(F.miss)+' '+B0+': patient-days, cases and rates above cover the other months'+(F.missP.length?'':', in both years')+'.'));
    if(F.missP.length)note(tt('Pentru '+haMonthsLabel(F.missP)+' '+(B0-1)+' zilele-pacient nu sunt introduse, deci ratele din '+(B0-1)+' nu se calculează.','Patient-days for '+haMonthsLabel(F.missP)+' '+(B0-1)+' are not entered, so the '+(B0-1)+' rates are not calculated.'));
    [[F.missEP,B0-1],[F.missE,B0]].forEach(function(x){if(!x[0].length||(x[1]<B0&&F.missP.length))return;var q=haMonthsLabel(x[0])+' '+x[1];
      note(tt('Externările nu sunt introduse pentru '+q+', deci rata la 100 de externări din '+x[1]+' nu se calculează.','Discharges are not entered for '+q+', so the '+x[1]+' rate per 100 discharges is not calculated.'))});
    if(F.iaam.out)note(tt(roNum(F.iaam.out,'cazuri','caz')+' din lunile fără zile-pacient introduse nu '+(F.iaam.out===1?'intră':'intră')+' în rată.',F.iaam.out+(F.iaam.out===1?' case':' cases')+' from months without patient-days are not in the rate.'));
    var S=F.iaam.sec.slice(0,10);
    if(S.length&&(F.iaam.n||F.omz>0)){var ds=[{label:String(B0),data:S.map(function(x){return x[1]}),backgroundColor:nv,barThickness:hasP?9:14}];if(hasP)ds.unshift({label:String(B0-1),data:S.map(function(x){return x[2]}),backgroundColor:lt,barThickness:9});
      L.add(await L.chart('horizontalBar',{labels:S.map(function(x){return rSec(x[0])}),datasets:ds},{width:620,height:70+S.length*25,count:true,max:Math.max.apply(null,S.map(function(x){return Math.max(x[1],x[2])}))+1,unit:tt('cazuri','cases')}));
      fig(tt('Cazurile IAAM pe secții, ','HAI cases by ward, ')+perL+' ('+(hasP?F.iaam.nP+tt(' în ',' in ')+(B0-1)+', ':'')+F.iaam.n+tt(' în ',' in ')+B0+')');
      var t1=S[0],tie=S.filter(function(x){return x[1]===t1[1]}),nT=tie.length,lst=function(f,j){var a=tie.map(f);return nT>1?a.slice(0,-1).join(', ')+j+a[nT-1]:a[0]};
      var lead=!t1[1]?'':nT>3?tt(roNum(nT,'secții','secție')+' au câte '+roNum(t1[1],'cazuri','caz')+', cele mai multe. ',nT+' wards have '+t1[1]+(t1[1]===1?' case':' cases')+' each, the most. '):
        nT>1?tt(lst(function(x){return rSec(x[0])},' și ')+' au cele mai multe cazuri, câte '+t1[1]+(hasP?' (în '+(B0-1)+': '+lst(function(x){return x[2]},' și ')+')':'')+'. ',lst(function(x){return rSec(x[0])},' and ')+' have the most cases, '+t1[1]+' each'+(hasP?' (in '+(B0-1)+': '+lst(function(x){return x[2]},' and ')+')':'')+'. '):
        tt(rSec(t1[0])+' are cele mai multe cazuri: '+t1[1]+(hasP?', față de '+t1[2]+' în '+(B0-1):'')+'. ',rSec(t1[0])+' has the most cases: '+t1[1]+(hasP?', against '+t1[2]+' in '+(B0-1):'')+'. ');
      var fo=up1&&(F.foc||[]).find(function(f){return f.sec.indexOf(up1[0])>=0&&String(f.start).slice(0,4)===String(B0)});
      P(tt('**Unde s-a mutat problema.** '+lead+(hasP&&up1&&up1[1]-up1[2]>1?'Cea mai mare creștere e în '+rSec(up1[0])+', de la '+up1[2]+' la '+up1[1]+(fo?'; focarul din secție, „'+fo.name+'”, '+(fo.open?'este încă deschis':'a fost închis la '+fmtDate(fo.stop)):'')+'. ':'')+(hasP&&dn1&&dn1[2]-dn1[1]>1?rSec(dn1[0])+' a scăzut de la '+dn1[2]+' la '+dn1[1]+'.':''),
        '**Where the problem moved.** '+lead+(hasP&&up1&&up1[1]-up1[2]>1?'The largest increase is in '+rSec(up1[0])+', from '+up1[2]+' to '+up1[1]+(fo?'; that ward had the outbreak “'+fo.name+'”, '+(fo.open?'still open':'closed on '+fmtDate(fo.stop)):'')+'. ':'')+(hasP&&dn1&&dn1[2]-dn1[1]>1?rSec(dn1[0])+' fell from '+dn1[2]+' to '+dn1[1]+'.':'')))}
    var bad=F.ac.types.filter(function(t){return t[2]>0}),okT=F.ac.types.filter(function(t){return !t[2]});
    if(bad.length){var bt=bad.slice(0,8);
      L.add(await L.chart('horizontalBar',{labels:bt.map(function(x){return rProbe(x[0])}),datasets:[{label:tt('Probe neconforme','Non-compliant samples'),data:bt.map(function(x){return x[2]}),lbl:bt.map(function(x){return x[2]+tt(' din ',' of ')+x[1]}),backgroundColor:nv,barThickness:13}]},{width:620,height:60+bt.length*24,count:true,max:bt[0][2]+2,unit:tt('probe neconforme','non-compliant samples')}));
      fig(tt('Probele neconforme pe tipuri, ','Non-compliant samples by type, ')+perL+' '+B0+' ('+(F.ac.n-F.ac.conf)+tt(' din ',' of ')+F.ac.n+(okT.length?tt('; celelalte '+roNum(okT.length,'tipuri','tip')+', toate conforme','; the other '+okT.length+(okT.length===1?' type':' types')+', all compliant'):'')+')');
      var wa=W0&&M.actIds('probe').join(', ');
      P(tt('**Ce reiese.** Cele mai multe neconformități: '+bad.slice(0,2).map(function(x){return rProbe(x[0])+' ('+x[2]+')'}).join(' și ')+'.'+(W0?' Raportat la câte probe s-au făcut, cel mai slab stă tipul „'+rProbe(W0[0])+'”: '+W0[2]+' din '+W0[1]+'.':'')+(wa?' De aici vine activitatea '+wa+'.':''),
        '**What it shows.** Most non-conformities: '+bad.slice(0,2).map(function(x){return rProbe(x[0])+' ('+x[2]+')'}).join(' and ')+'.'+(W0?' Relative to the number of samples, the weakest type is “'+rProbe(W0[0])+'”: '+W0[2]+' of '+W0[1]+'.':'')+(wa?' This is the reason for activity '+wa+'.':'')))}
  }
  // ───────── zone si riscuri
  if(chap('zones')){
    var zl=['inalt','mediu','scazut'].map(function(lv){var z=F.risk.filter(function(r){return r.lv===lv}),fq={};z.forEach(function(r){if(r.freq)fq[r.freq]=(fq[r.freq]||0)+1});
      var nms=z.map(function(r){var s=rSec(r.sec);return r.zone?(s&&_seedNorm(r.zone).toLowerCase().indexOf(_seedNorm(s).toLowerCase())<0?r.zone+' ('+s+')':r.zone):s});
      return {lv:lv,z:nms,f:Object.keys(fq).sort(function(x,y){return fq[y]-fq[x]})[0]||{inalt:'lunar',mediu:'trimestrial',scazut:'semestrial'}[lv]}});
    if(F.risk.length){
      P(tt('Zonele spitalului sunt împărțite pe trei niveluri, după harta de risc din '+F.riskY+'. Nivelul hotărăște cât de des se curăță, se dezinfectează și se verifică'+[anx('samp'),anx('clean')].filter(Boolean).reduce(function(a,x,i,A){return a+(i?' și ':' (')+(i?x.toLowerCase().replace('anexa','anexa'):x)+(i===A.length-1?')':'')},'')+'.',
        'The hospital areas are divided into three levels, after the '+F.riskY+' risk map. The level decides how often they are cleaned, disinfected and checked'+[anx('samp'),anx('clean')].filter(Boolean).reduce(function(a,x,i,A){return a+(i?' and ':' (')+x+(i===A.length-1?')':'')},'')+'.'),{keep:true});
      cap(tt('Zonele pe niveluri de risc','Areas by risk level'));
      T([1500,5938,2200],[tt('Nivel','Level'),tt('Zone','Areas'),tt('Se verifică','Checked')],zl.filter(function(z){return z.z.length}).map(function(z){return [ce(lvT[z.lv],{b:true,f:lvF[z.lv]}),z.z.join('; '),fqT[z.f]]}),'cll');
    }else P(tt('Harta de risc nu este completată. Se face în ianuarie '+Y+', iar planul de autocontrol se actualizează după ea.','The risk map is not filled in. It is done in January '+Y+' and the sampling plan is updated from it.'));
    if(RK.length){
      H2(tt('Riscurile anului','Risks of the year'));
      P(tt('Fiecare risc primește o notă de la 1 la 5 pentru probabilitate și una pentru impact. Scorul e produsul lor.'+(M.measured?'':' Fără date din '+B0+', probabilitatea e pusă 3 (posibil).')+(anx('risk')?' Cauzele, măsurile existente și termenele sunt în '+anx('risk')+'.':''),'Each risk is rated from 1 to 5 for likelihood and for impact. The score is their product.'+(M.measured?'':' Without data for '+B0+', the likelihood is set to 3 (possible).')+(anx('risk')?' Causes, existing measures and deadlines are in '+anx('risk')+'.':'')),{keep:true});
      var mx=[[ce(tt('P \\ I','L \\ I'),{b:true})].concat([1,2,3,4,5].map(function(i){return ce(String(i),{b:true})}))];
      for(let p=5;p>=1;p--)mx.push([ce(String(p),{b:true})].concat([1,2,3,4,5].map(function(i){var x=RK.filter(function(r){return +r.p===p&&+r.i===i}).map(function(r){return r.id});return ce(x.length?x.join(', '):String(p*i),{b:!!x.length,f:planLevel(p*i).r,c:x.length?'neutral':'nodata'})})));
      var emp=function(){return new Paragraph({children:[]})};
      L.row([[L.mini([620,760,760,760,760,760],mx,{grid:true,h:560,size:17}),emp()],[L.mini([560,2960,900],[[b(''),b(tt('Risc','Risk')),ce(tt('Scor','Score'),{b:true})]].concat(RK.map(function(r){return [b(r.id),r.t,ce(String(r.p*r.i),{b:true,f:planLevel(r.p*r.i).r})]})),{pad:38}),emp()]],[4900,4738],{m:{top:0,bottom:0,left:0,right:0}});
      fig(tt('Harta riscurilor: probabilitatea (P) pe verticală, impactul (I) pe orizontală','Risk matrix: likelihood (L) vertically, impact (I) horizontally'));
      note(tt('1–4 scăzut: se urmărește. 5–9 mediu: măsuri planificate. 10–16 înalt: intervenție imediată. 17–25 foarte înalt: măsuri urgente și raportare către conducere.','1–4 low: watch. 5–9 medium: planned measures. 10–16 high: immediate action. 17–25 very high: urgent measures and report to management.'));
    }
  }
  // ───────── obiective
  if(chap('obj')){
    var kept=M.keep;
    P(tt('Obiectivele prioritare au fost sub țintă, fără date sau țin de un focar deschis. '+(!kept.length?'':kept.every(function(o){return o.v==null})?'Celelalte se mențin.':kept.some(function(o){return o.v==null})?'Celelalte se mențin: au fost atinse sau anul nu a avut ce să măsoare.':'Celelalte au fost atinse și se mențin.')+(anx('ind')?' Formulele sunt în '+anx('ind')+'.':''),'Priority objectives were below target, had no data or concern an open outbreak. '+(!kept.length?'':kept.every(function(o){return o.v==null})?'The others are kept.':kept.some(function(o){return o.v==null})?'The others are kept: they were met or the year had nothing to measure.':'The others were met and are kept.')+(anx('ind')?' The formulas are in '+anx('ind')+'.':'')));
    cap(tt('Obiectivele anului ','Objectives for ')+Y);
    var or=[];PLAN_GR.forEach(function(g){var l=M.obj.filter(function(o){return o.on&&o.g===g[0]});if(!l.length)return;or.push(g[isEN?2:1]);
      l.forEach(function(o){or.push([String(o.nr),o.t,ce(val(o)),ce(tgt(o)),who(o.resp),frq(o.freq),o.prio?PR:MN])})});
    T([440,3248,1000,1000,1700,1200,1050],[tt('Nr.','No.'),tt('Obiectiv','Objective'),ce(String(B0)),ce(tt('Ținta ','Target ')+Y),tt('Răspunde','Responsible'),tt('Măsurat','Measured'),ce(tt('Tip','Type'))],or,'clccllc',{pad:38});
  }
  // ───────── activitati
  if(chap('act')){
    P(tt('Activitățile prioritare răspund fiecare la un risc și la un obiectiv. Cele permanente țin programul în mișcare tot anul.','Each priority activity answers a risk and an objective. Ongoing activities keep the programme running all year.'));
    var w5=[560,3428,1550,1250,1550,1300],h5=[tt('Nr.','No.'),tt('Activitate','Activity'),tt('Răspunde','Responsible'),tt('Termen','Deadline'),tt('Țintă','Target'),tt('Dovadă','Evidence')],aL=M.on('act');
    if(aL.length){cap(tt('Prioritățile anului','Priorities of the year'));T(w5,h5,aL.map(function(a){var x=refs(a);return [b(a.id),a.t+(x?' ('+x+')':''),who(a.resp),due(a.due),a.tg||'—',a.ev||'—']}),'clllll')}
    cap(tt('Activitățile permanente','Ongoing activities'));
    var pr=[];PLAN_PG.forEach(function(g){var l=M.perm.filter(function(p){return p.on&&p.g===g[0]});if(!l.length)return;pr.push(g[isEN?2:1]);l.forEach(function(p){var a=anxP(planAnnexKey(p.an));pr.push([p.id,_plDia(p.t,isEN)+a,who(p.resp),p.due&&p.due.s&&p.due.s[0]==='conform anexei'&&!a?tt('după program','as scheduled'):due(p.due),p.tg||'—',p.ev||'—'])})});
    T(w5,h5,pr,'clllll',{pad:38});
  }
  // ───────── programul pe luni
  if(chap('cal')){
    var gr=function(n,ms){return [n].concat(mk.map(function(i){return ms.indexOf(i+1)>=0?ce('●',{f:'neutral-bg',c:'neutral',b:true}):''}))},pm=function(k){return M.perm.find(function(p){return p.k===k&&p.on})},gp=function(k){var p=pm(k);return p&&p.due&&p.due.ms?[gr(_plDia(p.t,isEN),p.due.ms)]:[]};
    var SM=planSampling(F),tm={12:PLAN_ALL,4:PLAN_Q,2:[6,12],1:[6]},sr=[],sk={};SM.rows.forEach(function(r){var k=r.lv+'|'+r.times;if(!sk[k]&&tm[r.times]){sk[k]=1;sr.push(gr((r.lv?tt('Zone cu risc ','Areas at ')+lvT[r.lv]+tt('',' risk'):tt('Celelalte secții','Other wards')),tm[r.times]))}});
    var ag={},ak=[];M.on('aud').forEach(function(a){if(!a.ms.length)return;var k=a.ms.join();if(!ag[k]){ag[k]=[a.ms,[]];ak.push(k)}ag[k][1].push(a.t)});
    var tu=[];M.on('trn').forEach(function(t){(t.ms||[]).forEach(function(m){if(tu.indexOf(m)<0)tu.push(m)})});
    var cx=function(k){var x=PLAN_CALX.find(function(q){return q.k===k});return gr(plL(x.t,isEN),x.ms)},add=function(h,rows){return rows.length?[h].concat(rows):[]};
    cap(tt('Când se fac activitățile principale','When the main activities take place'));
    T([3038].concat(mk.map(function(){return 550})),[tt('Activitate','Activity')].concat(PLAN_MON[isEN?1:0].map(function(m){return ce(m)})),
      add(tt('Supraveghere','Surveillance'),[gr(tt('Raportarea lunară a cazurilor','Monthly case reporting'),PLAN_ALL)].concat(gp('pps')))
      .concat(add(tt('Autocontrol','Environmental sampling'),sr))
      .concat(add('Audit',ak.map(function(k){var n=ag[k][1];return gr(n.slice(0,4).join('; ')+(n.length>4?tt(' și încă ',' and ')+(n.length-4)+tt('',' more'):''),ag[k][0])})))
      .concat(add(tt('Curățenie, apă, dăunători','Cleaning, water, pest control'),gp('bioc').concat([cx('pest'),cx('rats'),cx('water')])))
      .concat(add(tt('Oameni și conducere','People and management'),[gr(tt('Instruire','Training'),tu),gr(tt('Vaccinarea personalului (gripă: oct.–dec.)','Staff vaccination (influenza: Oct.–Dec.)'),[1,2,3,4,5,6,10,11,12]),cx('hhsaf'),cx('abg')].concat(gp('exe'),gp('map'),gp('com'),gp('rep')))),'l',{pad:34});
  }
  // ───────── resurse, urmarire
  if(chap('res')){
    var rs=M.on('res'),miss=rs.some(function(r){return !r.qty||!r.sum});
    P(miss?tt('Cantitățile și sumele necompletate se scriu înainte de aprobare. Fără resurse, obiectivele numite în tabel nu pot fi atinse.','Blank quantities and amounts are filled in before approval. Without the resources, the objectives named in the table cannot be met.'):tt('Resursele de care depind obiectivele numite în tabel.','Resources on which the objectives named in the table depend.'),{keep:true});
    cap(tt('Ce este nevoie','What is needed'));
    T([4438,1500,1700,2000],[tt('Resursa','Resource'),tt('Pentru','For'),tt('Cantitate','Quantity'),ri(tt('Sumă estimată (','Estimated amount (')+CUR+')')],rs.map(function(r){var o=(r.obj||[]);if(o.indexOf('foc')>=0)o=o.filter(function(x){return x!=='foc'}).concat(M.obj.filter(function(x){return x.foc}).map(function(x){return x.k}));return [r.t,ob(o)||tt('tot planul','the whole plan'),r.qty||'',r.sum||'']}),'llcr',{keep:true,h:320,pad:24});
  }
  if(chap('follow')){
    var mc=focMinCazuri();
    cap(tt('Cine află, ce și când','Who is told, what and when'));
    T([1900,4938,2800],[tt('Când','When'),tt('Ce','What'),tt('Cui','To whom')],[
      [b(tt('lunar','monthly')),tt('indicatorii, neconformitățile, stadiul activităților','indicators, non-conformities, progress of activities'),teamS+tt(', șefii de secție',', heads of ward')],
      [b(tt('lunar','monthly')),tt('raportarea cazurilor','case reporting'),ph],
      [b(tt('trimestrial','quarterly')),tt('stadiul obiectivelor și măsurile corective','progress of objectives and corrective measures'),comm+tt(' și ',' and ')+board],
      [b(tt('imediat','immediately')),tt('cel puțin '+roNum(mc,'cazuri','caz')+' cu același germen, focar, neconformitate gravă','at least '+mc+' cases with the same organism, an outbreak, a serious non-conformity'),board+', '+ph],
      [b(tt('decembrie','December')),tt('raportul anual și planul pentru ','the annual report and the plan for ')+(Y+1),board]],'lll',{keep:true});
    P(tt('**O activitate se închide** când a fost făcută, există dovada ei și indicatorul arată că a dat rezultat. Ce întârzie peste 30 de zile ajunge la '+board.replace(/^Comitetul/,'Comitetul')+'.','**An activity is closed** when it has been done, there is evidence and the indicator shows that it worked. Anything more than 30 days late goes to '+board+'.'));
    if(M.prio.length){cap(tt('Fișa de urmărire a obiectivelor prioritare, completată trimestrial','Tracking sheet for the priority objectives, filled in quarterly'));
      T([600,3438,1200,1100,1100,1100,1100],[tt('Ob.','Obj.'),tt('Indicatorul','Indicator'),ce(tt('Ținta ','Target ')+Y)].concat(['I','II','III','IV'].map(function(x,i){return ce(tt('Trim. '+x,'Q'+(i+1)))})),M.prio.map(function(o){return [String(o.nr),o.t,ce(tgt(o)),'','','','']}),'clccccc',{h:270,pad:18,keep:M.prio.length<14})}
    P(tt('**Planul se revizuiește** după un focar, la o schimbare de lege sau de structură a spitalului. Modificările se aprobă la fel ca planul.','**The plan is reviewed** after an outbreak or when the law or the structure of the hospital changes. Changes are approved in the same way as the plan.'),{keep:true});
    cap(tt('Istoricul reviziilor','Revision history'));
    var rv=(rec.rev||[]).map(function(r){return [String(r.n),r.date?fmtDate(r.date):'',r.what||(r.n?'':tt('prima ediție','first edition')),r.by||'']});if(!rv.length)rv.push(['0','',tt('prima ediție','first edition'),'']);rv.push(['','','','']);
    T([1100,1700,4438,2400],[tt('Revizia','Revision'),tt('Data','Date'),tt('Ce s-a schimbat','What changed'),tt('Aprobat de','Approved by')],rv,'llll',{h:300,pad:20,keep:true});
  }

  // ═════════ anexele
  var ctx={rec:rec,M:M,F:F,L:L,Y:Y,B0:B0,isEN:isEN,tt:tt,b:b,ce:ce,ri:ri,pc:pc,who:who,due:due,ob:ob,O:O,tgt:tgt,val:val,serve:serve,anx:anx,ro1:ro1,ro2:ro2,ro3:ro3,ph:ph,team:team,teamS:teamS,board:board,comm:comm,up:up,PL:PL,nv:nv,lt:lt,per:per,perL:perL,hasP:hasP,lvT:lvT,lvF:lvF,fqT:fqT,mk:mk,RK:RK,PR:PR};
  for(var i=0;i<AN.length;i++){var a=AN[i],h=tt('Anexa ','Annex ')+(i+1);
    L.sec({name:h+' · '+nm(a),land:a[0]==='risk'});H1(h+'. '+nm(a),'a_'+a[0]);await PLAN_ANX_FN[a[0]](ctx)}
  note(tt('Generat cu ','Generated with ')+COUNTRY.app.name+' v'+APP_VERSION+'.');
  return L.build({title:tt('Planul anual ','Annual plan ')+Y,foot:tt('Plan anual IAAM ','Annual HAI plan ')+Y+(appr?'':tt(' · proiect',' · draft'))});
}

// ═════════ Anexele: cate o functie, pe acelasi context
var PLAN_ANX_FN={
  risk:async function(c){var L=c.L,tt=c.tt,M=c.M;
    L.lead(tt('Detaliază capitolul „Zone și riscuri”. Se reevaluează trimestrial și după orice focar.','Details the chapter “Areas and risks”. Reviewed quarterly and after every outbreak.'));
    L.cap(tt('Registrul riscurilor pentru ','Risk register for ')+c.Y);
    if(c.RK.length)L.T([560,1900,1350,420,420,620,1900,1900,2200,1450,1080,770],[tt('Nr.','No.'),tt('Risc','Risk'),tt('Unde','Where'),c.ce(tt('P','L')),c.ce('I'),c.ce(tt('Scor','Score')),tt('Cauza','Cause'),tt('Ce există','In place'),tt('Ce adăugăm','To add'),tt('Răspunde','Responsible'),tt('Termen','Deadline'),tt('Stadiu','Status')],
      c.RK.map(function(r){var a=M.act.find(function(x){return x.on&&x.risk===r.k}),s=r.p*r.i;return [c.b(r.id),c.b(r.t),r.where||'—',String(r.p),String(r.i),c.ce(String(s),{b:true,f:planLevel(s).r}),r.cause||'—',r.exist||'—',r.add||'—',a?c.who(a.resp):c.who('@coord'),a?c.due(a.due):'—',r.st||'']}),'lllccclllllc',{size:16,pad:26});
    else L.P(tt('Niciun risc nu reiese din datele anului analizat.','No risk emerges from the data of the year reviewed.'));
    var sc=function(h,l){return '**'+h+':** '+l.map(function(x,i){return (i+1)+' '+x}).join('; ')+'.'};
    L.note(sc(tt('P, probabilitatea','L, likelihood'),tt(['foarte rar, eveniment izolat','rar, apare ocazional','posibil, apare periodic','probabil, apare frecvent','foarte probabil, apare constant'],['very rare, isolated event','rare, occasional','possible, periodic','likely, frequent','very likely, constant']))+' '+
      sc(tt('I, impactul','I, impact'),tt(['neglijabil, fără efect clinic','minor, simptome ușoare','moderat, prelungește spitalizarea','major, complicații severe','critic, deces sau focar mare'],['negligible, no clinical effect','minor, mild symptoms','moderate, prolongs the stay','major, severe complications','critical, death or large outbreak'])))},

  samp:async function(c){var L=c.L,tt=c.tt,F=c.F,S=planSampling(F),b=c.b,ce=c.ce;
    c.serve(['probe'],['ac'],null,['env'],tt('Locurile și frecvența vin din harta de risc.','Locations and frequency come from the risk map.'));
    if(S.rows.length){
      var wOf=function(k){return Math.max(760,200+Math.max.apply(null,rProbe(k).split(/[\s—\/-]+/).map(function(x){return x.length}))*98)},nt=0,tw=0;
      while(nt<S.cols.length&&nt<7&&tw+wOf(S.cols[nt])<=L.W-4360)tw+=wOf(S.cols[nt++]);
      var top=S.cols.slice(0,nt),rest=S.cols.slice(nt),q=function(r,k){return r.n[k]?String(r.n[k]):ce('–',{c:'nodata'})},rows=[],last=null;
      S.rows.forEach(function(r){if(r.lv!==last){last=r.lv;rows.push(r.lv?tt('Risc ','Risk: ')+c.lvT[r.lv]:tt('Fără nivel în harta de risc','No level in the risk map'))}
        var o=rest.reduce(function(a,k){return a+(r.n[k]||0)},0);rows.push([rSec(r.sec),c.fqT[r.freq]||'—'].concat(top.map(function(k){return q(r,k)}),rest.length?[o?String(o):ce('–',{c:'nodata'})]:[],[b(String(r.year))]))});
      // latimea coloanei dupa cel mai lung cuvant al tipului de proba, ca antetul sa nu rupa cuvinte
      var rs=rest.reduce(function(a,k){return a+S.perYear[k]},0),n=top.length+(rest.length?1:0),w=[1750,1150].concat(top.map(wOf),rest.length?[760]:[],[700]),sm=w.reduce(function(a,x){return a+x},0);
      w=w.map(function(x){return Math.floor(x*L.W/sm)});w[0]+=L.W-w.reduce(function(a,x){return a+x},0);
      rows.push([b(tt('Probe pe an','Samples per year')),''].concat(top.map(function(k){return b(String(S.perYear[k]))}),rest.length?[b(String(rs))]:[],[ce(String(S.total),{b:true,f:'neutral-bg'})]));
      L.cap(tt('Probe microbiologice planificate pe an, pe locuri și tipuri','Microbiological samples planned per year, by location and type'));
      L.T(w,[tt('Loc','Location'),tt('Se verifică','Checked')].concat(top.map(function(k){return ce(rProbe(k))}),rest.length?[ce(tt('Altele','Other'))]:[],[ce('Total')]),rows,'ll'+'c'.repeat(n+1),{pad:34,size:16});
      var df=S.baseYear?Math.round((S.total/S.baseYear-1)*100):0;
      if(S.base)L.P(tt('La aceleași tipuri de probe și în aceleași locuri, în '+c.perL+' '+c.B0+' s-au făcut '+roNum(S.base,'probe','probă')+(F.lm<12?', adică în jur de '+S.baseYear+' pe an':'')+'. Planul are **'+roNum(S.total,'probe','probă')+'**'+(df?', cu '+Math.abs(df)+' % mai '+(df>0?'multe':'puține'):'')+': pentru fiecare neconformitate din '+c.B0+' s-a adăugat o probă de control, iar tipul neconform se recoltează la fiecare verificare a secției.',
        'For the same types and locations, '+S.base+' samples were taken in '+c.perL+' '+c.B0+(F.lm<12?', about '+S.baseYear+' per year':'')+'. The plan has **'+S.total+' samples**'+(df?', '+Math.abs(df)+'% '+(df>0?'more':'fewer'):'')+': one control sample was added for every '+c.B0+' non-conformity, and the non-compliant type is taken at every check of the ward.'));
      if(rest.length)L.note(tt('Altele: ','Other: ')+rest.map(function(k){return rProbe(k)+' '+S.perYear[k]}).join(', ')+'.');
    }else L.P(tt('Nu există probe și nici zone în harta de risc din care să se propună un program. Se completează după harta de risc.','There are no samples and no areas in the risk map to propose a schedule from. To be completed from the risk map.'));
    var cl=c.O('clean'),r3=[[tt('Observare cu listă de verificare','Observation with a checklist'),tt('toate zonele de risc înalt și mediu','all high and medium risk areas'),tt('la 2 luni','every 2 months'),cl&&cl.v!=null?planVal(cl.v,'p',c.isEN):'—'],
      [tt('Marcaj UV','UV markers'),c.ro2?tt('10–15 % din încăperile medicale, cât recomandă ordinul','10–15% of clinical rooms, as the order recommends'):tt('10–15 % din încăperile medicale','10–15% of clinical rooms'),tt('lunar','monthly'),F.uv.n?F.uv.conf+tt(' din ',' of ')+F.uv.n+' ('+c.pc(F.uv.conf/F.uv.n*100)+')':'—'],
      [tt('Test ATP','ATP test'),tt('suprafețe atinse des, înainte de pacient','high-touch surfaces, before the patient'),tt('lunar','monthly'),F.atp.n?F.atp.conf+tt(' din ',' of ')+F.atp.n+' ('+c.pc(F.atp.conf/F.atp.n*100)+')':'—']];
    if(F.prot.n)r3.push([tt('Test de proteine reziduale','Protein residue test'),tt('suprafețe și instrumentar curățat','surfaces and cleaned instruments'),tt('lunar','monthly'),F.prot.conf+tt(' din ',' of ')+F.prot.n+' ('+c.pc(F.prot.conf/F.prot.n*100)+')']);
    L.cap(tt('Verificări rapide ale curățeniei, fără laborator','Rapid cleaning checks, without a laboratory'));
    L.T([2600,3838,1600,1600],[tt('Metoda','Method'),tt('Unde și cât','Where and how much'),tt('Cât de des','How often'),c.B0+tt(': conforme',': compliant')],r3,'lllc',{keep:true});
    L.B(tt('**Limite:** cele aprobate în procedura spitalului și în buletinul laboratorului.','**Limits:** those approved in the hospital procedure and on the laboratory report.'));
    L.B(tt('**La o probă neconformă:** curățenia și dezinfecția se refac în aceeași zi, proba se repetă la 7 zile, cauza se notează.','**When a sample is non-compliant:** cleaning and disinfection are repeated the same day, the sample is repeated after 7 days and the cause is recorded.'));
    if(c.ro2)L.B(tt('**Zonele de risc** au probe programate, nu doar la nevoie: autocontrolul lor se cuprinde în planul anual (Ordinul 1761/2021, Anexa 2, art. 2).','**Risk areas** have scheduled samples, not only on demand: their sampling is part of the annual plan (Order 1761/2021, Annex 2, art. 2).'));
    if(c.ro2)L.B(tt('**Laboratorul** rămâne în program la curățenie și audit, dar acolo nu se recoltează probe: pacienții nu au acces (Ordinul 1761/2021, Anexa 2, art. 2).','**The laboratory** stays in the cleaning and audit schedule, but no samples are taken there: patients have no access (Order 1761/2021, Annex 2, art. 2).'));
    L.B(tt('**Testele biologice** de sterilizare se țin în registrul de sterilizare. Exsudatele nazale și faringiene ale personalului se recoltează doar la indicația medicului epidemiolog.','**Biological sterilisation tests** are kept in the sterilisation register. Nose and throat swabs from staff are taken only when the epidemiologist asks for them.'))},

  clean:async function(c){var L=c.L,tt=c.tt,F=c.F,b=c.b,ce=c.ce,z=function(lv,alt){var n=F.risk.filter(function(r){return r.lv===lv}).map(function(r){return r.zone||rSec(r.sec)});return (n.length?n.slice(0,7).join('; ')+(n.length>7?'; …':''):alt)};
    c.serve(['clean','cdi'],['clean','rot'],null,['cln','bioc']);
    var lvl=function(t,sc,f){return ce(c.ro2?[t,sc]:t,{b:true,f:f})};
    L.cap(tt('Ce se face pe fiecare nivel de risc','What is done at each risk level'));
    L.T([1450,2900,2988,2300],[c.ro2?tt('Scorul suprafeței','Surface score'):tt('Nivelul de risc','Risk level'),tt('Ce se face','What is done'),tt('Unde','Where'),tt('Cine verifică','Who checks')],[
      [lvl(c.lvT.inalt,'7','warn-cell'),tt('dezinfecție de nivel înalt după fiecare procedură sau pacient ori de cel puțin 2 ori pe zi','high-level disinfection after every procedure or patient, or at least twice a day'),z('inalt',tt('bloc operator, terapie intensivă, sterilizare, saloane de izolare','operating theatre, intensive care, sterilisation, isolation rooms'))+tt('; zona unde a apărut o IAAM','; any area where a HAI occurred'),tt('asistentul-șef, zilnic; '+c.teamS+', la 2 luni','head nurse, daily; '+c.teamS+', every 2 months')],
      [lvl(c.lvT.mediu,'4–6','warn-bg'),tt('dezinfecție de nivel cel puțin mediu, cel puțin o dată pe zi','at least intermediate-level disinfection, at least once a day'),z('mediu',tt('saloane, săli de tratament și pansamente, grupuri sanitare','patient rooms, treatment and dressing rooms, toilets')),tt('asistentul-șef, zilnic; '+c.teamS+', la 2 luni','head nurse, daily; '+c.teamS+', every 2 months')],
      [lvl(c.lvT.scazut,'2–3','ok-bg'),tt('curățenie la frecvența din procedură','cleaning at the frequency set in the procedure'),z('scazut',tt('cabinete, birouri, arhivă, spații tehnice','offices, archive, technical rooms')),tt('responsabilul de curățenie, lunar','cleaning supervisor, monthly')]],'clll');
    if(c.ro2)L.note(tt('Scorul suprafeței adună probabilitatea contaminării (1–3), cât de des e atinsă (1 sau 3) și cât de vulnerabil e pacientul (0 sau 1): Ordinul 1761/2021, art. 15.','The surface score adds the likelihood of contamination (1–3), how often it is touched (1 or 3) and how vulnerable the patient is (0 or 1): Order 1761/2021, art. 15.'));
    L.cap(tt('Felurile de curățenie','Types of cleaning'));
    L.T([2300,3938,3400],[tt('Felul','Type'),tt('Când','When'),tt('Ce cuprinde','What it covers')],[
      [b(tt('Curentă','Routine')),tt('zilnic, pe niveluri de risc','daily, by risk level'),tt('suprafețe atinse des, pavimente, grupuri sanitare','high-touch surfaces, floors, toilets')],
      [b(tt('Ciclică','Periodic')),tt('săptămânal sau lunar, după graficul secției','weekly or monthly, by the ward schedule'),tt('pereți, corpuri de iluminat, mobilier mutat, grile de ventilație','walls, light fittings, moved furniture, ventilation grilles')],
      [b(tt('Terminală','Terminal')),tt('la externare, transfer, deces, după izolare și la închiderea unui focar','at discharge, transfer, death, after isolation and when an outbreak is closed'),tt('tot salonul, patul, salteaua, echipamentele; produs sporicid după C. difficile','the whole room, bed, mattress, equipment; sporicidal product after C. difficile')]],'lll',{keep:true});
    var use={maini:tt('mâini','hands'),tegument:tt('piele','skin'),suprafete:tt('suprafețe','surfaces'),echipamente:tt('echipamente','equipment'),instrumentar:tt('instrumentar','instruments'),alimente:tt('bucătărie','kitchen')},ord=F.bio.slice().sort(function(x,y){return x.tp<y.tp?-1:x.tp>y.tp?1:0}),ex=ord.filter(function(p){return p.e&&p.e<F.made});
    if(ord.length){L.cap(tt('Biocidele folosite și valabilitatea avizelor','Biocides in use and validity of their authorisations'));
      L.T([3900,900,2738,2100],[tt('Produs','Product'),ce(tt('Tip','Type')),tt('Pentru','For'),tt('Aviz valabil până la','Authorisation valid until')],ord.map(function(p){return [p.n,p.tp||'—',p.use.map(function(u){return use[u]||u}).join(', ')||'—',!p.e?{s:tt('fără aviz înregistrat','no authorisation recorded'),c:'nodata'}:p.e<F.made?{s:tt('expirat ','expired ')+fmtDate(p.e),f:'alarm-cell',b:true}:p.e<=c.Y+'-12-31'?{s:fmtDate(p.e),f:'warn-bg'}:fmtDate(p.e)]}),'lcll',{pad:36,keep:ord.length<16});
      if(ex.length)L.P(tt('**Înainte de 1 ianuarie:** pentru '+(ex.length===1?'produsul':'cele '+roNum(ex.length,'produse'))+' cu aviz expirat se cere avizul nou sau se schimbă produsul.','**Before 1 January:** for the '+(ex.length===1?'product':ex.length+' products')+' with an expired authorisation, a new one is requested or the product is changed.'))}
    L.P(tt('**Ustensilele** (lavete, mopuri plate) au cod de culoare pe zone'+(c.ro2?', iar un mop acoperă cel mult 30 m²':'')+'.','**Tools** (cloths, flat mops) are colour-coded by area'+(c.ro2?', and one mop covers at most 30 m²':'')+'.'))},

  hands:async function(c){var L=c.L,tt=c.tt,F=c.F,b=c.b,ce=c.ce,o=c.O('hands'),tg=o?+o.target:90,A=F.abhr,H=F.hh,b1=PLAN_MON[c.isEN?1:0];
    c.serve(['hands'],['hands','equip'],null,null,tt('Urmează strategia OMS pe cinci componente.','Follows the five-component WHO strategy.'));
    var cell=function(p,t){return [p,new Paragraph({alignment:AlignmentType.CENTER,children:[R0(t)]})]},R0=function(t){return L.R(t,{size:16,color:WC.gray})},cs=[];
    if(A)cs.push(cell(await L.chart('bar',{labels:(A.lP!=null?[String(c.B0-1)]:[]).concat(String(c.B0)),datasets:[{label:'L',data:(A.lP!=null?[+A.lP.toFixed(1)]:[]).concat(+A.l.toFixed(1)),backgroundColor:A.lP!=null?[c.lt,c.nv]:c.nv,barThickness:52}]},{width:290,height:215,fmt:function(v){return fnd(v,1)},max:Math.max(25,A.l*1.15,(A.lP||0)*1.15),unit:tt('litri','litres')}),tt('Soluție alcoolică la 1000 zile-pacient (reper OMS: 20 L)','Alcohol-based hand rub per 1000 patient-days (WHO benchmark: 20 L)')));
    if(H.length)cs.push(cell(await L.chart('bar',{labels:H.map(function(x){return b1[x[0]-1]}),datasets:[{label:'%',data:H.map(function(x){return x[1]}),backgroundColor:c.nv,barThickness:Math.min(34,200/H.length)}]},{width:290,height:215,fmt:function(v){return planVal(v,'p',c.isEN)},max:100,unit:'%'}),tt('Conformitatea la auditurile din '+c.B0+' (ținta: '+planVal(tg,'p',0)+')','Compliance at the '+c.B0+' audits (target: '+planVal(tg,'p',1)+')')));
    if(cs.length){L.row(cs,cs.length===2?[4819,4819]:[9638],{m:{top:0,bottom:0,left:0,right:0}});
      L.fig([A?tt('Consumul de soluție alcoolică ('+c.per+')','Hand rub consumption ('+c.per+')'):'',H.length?(A?tt('conformitatea la audit','compliance at audit'):tt('Conformitatea la audit','Compliance at audit')):''].filter(Boolean).join(tt(' și ',' and ')));
      var mn=Math.min.apply(null,H.map(function(x){return x[1]})),mxx=Math.max.apply(null,H.map(function(x){return x[1]}));
      L.P((A?(A.lP!=null?tt('Consumul '+(A.l>=A.lP?'a crescut':'a scăzut')+' de la '+fnd(A.lP,1)+' la '+fnd(A.l,1)+' litri','Consumption '+(A.l>=A.lP?'rose':'fell')+' from '+fnd(A.lP,1)+' to '+fnd(A.l,1)+' litres'):tt('Consumul a fost de '+fnd(A.l,1)+' litri','Consumption was '+fnd(A.l,1)+' litres'))+tt(' la 1000 zile-pacient, ',' per 1000 patient-days, ')+(A.l<20?tt('sub reperul OMS de 20. ','below the WHO benchmark of 20. '):tt('peste reperul OMS de 20. ','above the WHO benchmark of 20. ')):'')+
        (H.length?(H.length>1?tt('Conformitatea a fost între '+planVal(mn,'p',0)+' și '+planVal(mxx,'p',0),'Compliance ranged between '+planVal(mn,'p',1)+' and '+planVal(mxx,'p',1)):tt('Conformitatea a fost de '+planVal(mn,'p',0),'Compliance was '+planVal(mn,'p',1)))+(mxx<tg?tt(', fără să ajungă la ținta de ',', without reaching the target of ')+planVal(tg,'p',c.isEN):'')+'.':''));
      if(A)L.note(tt('Litrii vin din ieșirile registrului de biocide, cu volumul scris în denumirea produsului.','Litres come from the issues in the biocide register, with the volume written in the product name.'))}
    var ax=F.abhrX||{},axT=function(ms,y){L.note(tt('Consumul de soluție alcoolică din '+y+' nu se calculează: registrul de biocide nu îl acoperă pentru '+haMonthsLabel(ms)+'.','Hand rub consumption for '+y+' is not calculated: the biocide register does not cover it for '+haMonthsLabel(ms)+'.'))};
    if((ax.c||[]).length)axT(ax.c,c.B0);else if(A&&(ax.p||[]).length)axT(ax.p,c.B0-1);
    var cr=c.M.act.find(function(x){return x.on&&x.k==='equip'});
    L.cap(tt('Programul pe cele cinci componente OMS','Programme on the five WHO components'));
    L.T([2300,3738,1650,1950],[tt('Componenta','Component'),tt('Ce facem în ','What we do in ')+c.Y,tt('Răspunde','Responsible'),tt('Când','When')],[
      [b(tt('Dotare','System change')),tt('inventarul punctelor; soluție alcoolică la fiecare pat; stoc verificat săptămânal','inventory of points of care; hand rub at every bed; stock checked weekly'),c.who('@manager'),cr?tt('până la ','by ')+c.due(cr.due):tt('tot anul','all year')],
      [b(tt('Instruire','Training')),tt('instruire la angajare și anual; atelier practic cu lampă UV','training on hiring and every year; practical workshop with a UV lamp'),{s:[c.who('@coord'),c.who('@asist')]},tt('ian.–feb.; 5 mai','Jan.–Feb.; 5 May')],
      [b(tt('Observare și rezultat','Observation and feedback')),tt('câte 200 de momente pe secție la fiecare rundă, reperul OMS, cu rezultatul spus pe loc și afișat pe secție','200 opportunities per ward in each round, the WHO benchmark, with feedback on the spot and results shown on the ward'),c.who('@asist'),planMonths(PLAN_Q,c.isEN)],
      [b(tt('Amintire la locul de muncă','Reminders in the workplace')),tt('afișe cu cele 5 momente la fiecare punct, înlocuite la 6 luni','posters with the 5 moments at every point, replaced every 6 months'),c.who('@nurses'),planMonths([2,8],c.isEN)],
      [b(tt('Sprijinul conducerii','Safety climate')),tt('rezultatele discutate cu conducerea; secția cu cel mai bun progres, anunțată','results discussed with management; the most improved ward announced'),c.who('@coord'),tt('trimestrial','quarterly')]],'llll');
    L.cap(tt('Autoevaluarea OMS a programului (HHSAF), de completat de două ori pe an','WHO self-assessment of the programme (HHSAF), to be filled in twice a year'));
    L.T([3638,1500,1500,1500,1500],[tt('Componenta','Component'),ce(tt('Maxim','Maximum')),ce(tt('Ianuarie','January')),ce(tt('Iulie','July')),ce(tt('Diferență','Difference'))],tt(['Dotare','Instruire','Evaluare și feedback','Amintire la locul de muncă','Climat de siguranță'],['System change','Training and education','Evaluation and feedback','Reminders in the workplace','Institutional safety climate']).map(function(x){return [x,'100','','','']}).concat([[b('Total'),b('500'),'','','']]),'lcccc',{keep:true,h:300});
    L.note(tt('Nivelul după total: 0–125 insuficient, 126–250 de bază, 251–375 intermediar, 376–500 avansat.','Level by total: 0–125 inadequate, 126–250 basic, 251–375 intermediate, 376–500 advanced.'))},

  audit:async function(c){var L=c.L,tt=c.tt,ce=c.ce,A=c.M.on('aud'),n=A.reduce(function(s,a){return s+a.ms.length},0),o=c.O('score'),tg=o?planVal(o.target,'p',c.isEN):planVal(90,'p',c.isEN),tv=o?+o.target:90;
    c.serve([],['score'],null,['aud'],tt('Frecvența ține cont de risc și de scorul din '+c.B0+'.','Frequency takes the risk and the '+c.B0+' score into account.'));
    L.cap(tt('Programul de audit '+c.Y+': '+roNum(n,'audituri','audit'),'Audit programme '+c.Y+': '+n+(n===1?' audit':' audits')));
    L.T([2400,1900,840,1238].concat(c.mk.map(function(){return 305})).map(function(w,i,a){return i===1?w-(a.reduce(function(s,x){return s+x},0)-L.W):w}),['Audit',tt('Unde','Where'),ce(String(c.B0)),tt('Răspunde','Responsible')].concat(tt(['I','F','M','A','M','I','I','A','S','O','N','D'],['J','F','M','A','M','J','J','A','S','O','N','D']).map(function(m){return ce(m)})),
      A.map(function(a){return [c.b(a.t),a.where,ce(a.avg==null?(a.nA?'—':tt('nou','new')):planVal(a.avg,'p',c.isEN),a.avg!=null&&a.avg<tv?{f:'warn-bg'}:{}),c.who(a.resp)].concat(c.mk.map(function(i){return a.ms.indexOf(i+1)>=0?ce('●',{f:'neutral-bg',c:'neutral'}):''}))}),'llcl',{size:15,pad:40});
    L.note(tt(c.B0+' = scorul mediu din '+c.perL+'. Fundal galben: sub '+tg+'.',c.B0+' = mean score for '+c.perL+'. Yellow background: below '+tg+'.')+(A.some(function(a){return a.avg==null&&a.nA})?tt(' „—” = auditat, dar fără procent.',' “—” = audited, but without a percentage.'):''));
    L.P(tt('**Cine face auditul:** responsabilul din tabel, împreună cu asistentul-șef al secției. Dacă responsabilul lucrează chiar în zona verificată, auditul îl face '+c.teamS+'.','**Who carries out the audit:** the person in the table together with the head nurse of the ward. If that person works in the area being checked, the audit is done by the '+c.teamS+'.'));
    L.P(tt('**După audit:** rezultatul se spune secției în aceeași zi. Sub '+tg+' se scrie o măsură cu responsabil și termen, iar auditul se repetă în cel mult 30 de zile.','**After the audit:** the ward is told the result the same day. Below '+tg+' a measure is written with a responsible person and a deadline, and the audit is repeated within 30 days.'));
    L.P(tt('**Bilanțul:** scorurile intră trimestrial în raportul către conducere, cu secțiile aflate sub țintă de două ori la rând.','**Summary:** scores go into the quarterly report to management, with the wards below target twice in a row.'))},

  train:async function(c){var L=c.L,tt=c.tt,F=c.F;
    var k=F.trn&&F.trn.pct!=null?tt('În '+c.B0+' au fost instruiți '+F.trn.trained+' din '+roNum(F.trn.target,'angajați prevăzuți','angajat prevăzut')+' ('+c.pc(F.trn.pct)+').','In '+c.B0+', '+F.trn.trained+' of the '+F.trn.target+' planned staff were trained ('+c.pc(F.trn.pct)+').'):'';
    c.serve(['train'],['train'],null,null,k);
    L.cap(tt('Temele de instruire ','Training topics ')+c.Y);
    L.T([3300,2538,1500,1050,1250],[tt('Tema','Topic'),tt('Pentru cine','For whom'),tt('Lector','Trainer'),tt('Când','When'),tt('Verificare','Check')],c.M.on('trn').map(function(t){return [t.t,t.forw||'—',c.who(t.resp),(t.ms||[]).length?planMonths(t.ms,c.isEN):tt('permanent','continuously'),t.ck||'—']}),'lllll');
    L.B(tt('**Se trece testul** cu cel puțin 80 % răspunsuri corecte. Cine nu trece reia instruirea în 30 de zile.','**The test is passed** with at least 80% correct answers. Those who fail repeat the training within 30 days.'));
    L.B(tt('**Absenții** au o sesiune de recuperare în luna următoare. Cei fără instruire la 30 noiembrie sunt anunțați șefului de secție.','**Absent staff** have a catch-up session the following month. Those still untrained on 30 November are reported to the head of ward.'));
    L.B(tt('**Rezultatul se vede** în audit: tema se repetă în secțiile cu scor mic la auditul pe aceeași temă.','**The result shows** in the audit: the topic is repeated in wards with a low score at the audit on the same topic.'));
    L.B(tt('**Dovada:** proces-verbal semnat, tematică, lista participanților, rezultatul testului.','**Evidence:** signed minutes, topics, attendance list, test results.'))},

  atb:async function(c){var L=c.L,tt=c.tt,F=c.F,A=F.atb,o=c.O('ddd'),tg=o?+o.target:50,ac=c.O('access'),dd=function(v){return fnd(v,2)};
    c.serve(['ddd'],['ddd','access']);
    if(A&&A.sec.length){var S=A.sec.slice(0,12);
      L.add(await L.chart('horizontalBar',{labels:S.map(function(x){return rSec(x[0])}),datasets:[{label:tt('DDD la 100 zile-pacient','DDD per 100 patient-days'),data:S.map(function(x){return x[1]}),backgroundColor:S.map(function(x){return x[1]>tg?c.nv:c.lt}),barThickness:13}]},{width:620,height:60+S.length*24,fmt:function(v){return fnd(v,1)},max:S[0][1]*1.12,unit:tt('DDD la 100 zile-pacient','DDD per 100 patient-days')}));
      L.fig(tt('Consumul de antibiotice pe secții, '+c.perL+' '+c.B0+' (barele închise trec de '+fnr(tg,1)+')','Antibiotic use by ward, '+c.perL+' '+c.B0+' (dark bars are above '+fnr(tg,1)+')'))}
    if(A&&A.ddd!=null){var tp=A.top.reduce(function(s,x){return s+x[2]},0);
      L.P((A.dddP!=null?tt('Spitalul '+(A.ddd<A.dddP?'a scăzut':'a crescut')+' de la '+dd(A.dddP)+' la '+dd(A.ddd),'The hospital '+(A.ddd<A.dddP?'fell':'rose')+' from '+dd(A.dddP)+' to '+dd(A.ddd)):tt('Consumul spitalului a fost de '+dd(A.ddd),'Hospital consumption was '+dd(A.ddd)))+tt(' DDD la 100 zile-pacient; ținta e '+fnr(tg,1)+'.',' DDD per 100 patient-days; the target is '+fnr(tg,1)+'.')+
        (A.top.length?tt(' '+(A.top.length===1?'Un antibiotic face ':roNum(A.top.length,'antibiotice')+' fac ')+c.pc(tp,0)+' din consum: ',' '+(A.top.length===1?'One antibiotic accounts for ':A.top.length+' antibiotics account for ')+c.pc(tp,0)+' of the consumption: ')+A.top.map(function(x){return atbLabel(x[0],x[1])+' ('+c.pc(x[2],0)+')'}).join(', ')+'.':''));
      L.cap(tt('Consumul pe grupele OMS (AWaRe)','Consumption by WHO group (AWaRe)'));
      var p=A.awP||[null,null,null];
      L.T([3638,2000,2000,2000],[tt('Grupa','Group'),c.ri(String(c.B0-1)),c.ri(String(c.B0)),c.ri(tt('Ținta ','Target ')+c.Y)],[
        [tt('Access, prima alegere','Access, first choice'),c.pc(p[0]),c.pc(A.aw[0]),ac?c.tgt(ac):'—'],[tt('Watch, cu risc de rezistență','Watch, at risk of resistance'),c.pc(p[1]),c.pc(A.aw[1]),tt('se urmărește','followed')],[tt('Reserve, ultima soluție','Reserve, last resort'),c.pc(p[2]),c.pc(A.aw[2]),tt('doar cu avizare','with approval only')]],'lrrr',{keep:true});
    }else L.P(tt('Nu există consum de antibiotice înregistrat în '+c.B0+'. Primul pas e introducerea lui lunară.','No antibiotic consumption is recorded for '+c.B0+'. The first step is to enter it monthly.'));
    var hi=planWhere('ddd',F,c.isEN),su=planSecs('surg').length>0;
    L.cap(tt('Ce facem','What we do'));
    L.T([3900,2338,1700,1700],[tt('Măsura','Measure'),tt('Unde','Where'),tt('Răspunde','Responsible'),tt('Când','When')],[
      [tt('Reevaluare scrisă la 48–72 de ore: oprim, schimbăm, trecem pe oral sau continuăm','Written review at 48–72 hours: stop, change, switch to oral or continue'),hi+tt(', apoi toate',', then all'),c.who('@treat'),tt('de la ','from ')+c.due({d:'03-31'})],
      F.restr.length?[tt('Avizul pentru antibioticele cu regim special: ','Approval for restricted antibiotics: ')+F.restr.map(function(a){return atbLabel(a,atbName(a))}).join(', '),tt('toate secțiile','all wards'),c.who('@id'),tt('permanent','continuously')]:[tt('Lista antibioticelor care cer aviz, stabilită și aprobată','List of antibiotics requiring approval, agreed and approved'),tt('toate secțiile','all wards'),c.who('@id'),tt('ianuarie','January')],
      su?[tt('Profilaxia chirurgicală oprită la sfârșitul operației','Surgical prophylaxis stopped at the end of the operation'),planWhere('surg',F,c.isEN),c.who('@surg'),tt('de la ','from ')+c.due({d:'03-31'})]:null,
      [tt('Raport de consum pe secții, discutat cu șeful secției','Consumption report by ward, discussed with the head of ward'),tt('toate secțiile','all wards'),c.who('@meddir'),tt('trimestrial','quarterly')],
      [tt('Antibiograma locală și ghidul spitalului, actualizate','Local antibiogram and hospital guideline updated'),tt('toate secțiile','all wards'),c.who('@lab')+', '+c.who('@meddir'),tt('februarie','February')],
      [tt('Audit pe foi de observație: indicație, doză, durată, reevaluare','Audit of medical records: indication, dose, duration, review'),tt('câte 10 foi pe secție','10 records per ward'),c.who('@meddir'),tt('trimestrial','quarterly')]].filter(Boolean),'llll');
    if(F.appr.n)L.note(tt('În '+c.perL+' '+c.B0+' au fost cerute '+roNum(F.appr.n,'avizări','avizare')+': '+F.appr.ok+' acordate, '+(F.appr.n-F.appr.ok)+' respinse sau în lucru.','In '+c.perL+' '+c.B0+' '+F.appr.n+(F.appr.n===1?' approval was':' approvals were')+' requested: '+F.appr.ok+' granted, '+(F.appr.n-F.appr.ok)+' refused or pending.'))},

  waste:async function(c){var L=c.L,tt=c.tt,F=c.F,WC0=CFG.waste_codes||[],b=c.b,ce=c.ce;
    c.serve([],[],null,['wst'],c.ro3?tt('Conținutul urmează Ordinul 1226/2012; părțile fixe (circuite, spații) sunt în procedura spitalului.','The content follows Order 1226/2012; the fixed parts (circuits, rooms) are in the hospital procedure.'):tt('Părțile fixe (circuite, spații) sunt în procedura spitalului.','The fixed parts (circuits, rooms) are in the hospital procedure.'));
    var box=function(w){var k=String(w.code||'').replace(/[^\d]/g,'').replace(/(\d\d)(?=\d)/g,'$1 '),Z=c.ro3,m=tt('recipient închis, marcat','closed, marked container');
      return ({'18 01 01':Z?tt('cutie rigidă galbenă','yellow rigid box'):tt('cutie rigidă pentru înțepătoare','rigid sharps box'),'18 01 02':Z?tt('cutie sau sac galben, la rece','yellow box or bag, kept cold'):tt('recipient marcat, la rece','marked container, kept cold'),'18 01 03':Z?tt('sac sau cutie galbenă','yellow bag or box'):tt('sac sau cutie marcată „infecțios”','bag or box marked “infectious”'),
        '18 01 04':Z?tt('sac negru','black bag'):tt('sac pentru deșeuri nepericuloase','non-hazardous waste bag'),'20 03 01':Z?tt('sac negru','black bag'):tt('sac pentru deșeuri menajere','household waste bag'),'18 01 06':m,'18 01 07':m,'18 01 08':tt('recipient rigid marcat','marked rigid container'),'18 01 09':tt('predate farmaciei','handed to the pharmacy'),'20 01 01':tt('reciclare','recycling'),'20 01 08':tt('recipient închis','closed container')})[k]||m};
    var W0=function(r){return WC0.find(function(w){return w.id===r[0]})||{code:'',name:r[0]}},kg=function(v){return fnd(v,0)},k1=function(v){return F.waste.ms.length?kg(v):'—'},k0=function(v){return F.waste.msP.length?kg(v):'—'},sm=function(a,i){return a.reduce(function(s,x){return s+x[i]},0)};
    var hz=F.waste.rows.filter(function(r){return W0(r).category==='periculos'}),nh=F.waste.rows.filter(function(r){return W0(r).category!=='periculos'}),ln=function(r){var w=W0(r);return [w.code||'',w.name||'',k0(r[2]),k1(r[1]),box(w)]},pw=periodLabel(1,F.waste.lm);
    if(F.waste.rows.length){
      L.cap(tt('Cantitățile din ','Quantities, ')+pw+tt(', în kilograme',', in kilograms'));
      var rows=[];if(hz.length){rows.push(tt('Periculoase','Hazardous'));hz.forEach(function(r){rows.push(ln(r))});rows.push([b(''),b(tt('Total periculoase','Total hazardous')),b(k0(sm(hz,2))),b(k1(sm(hz,1))),''])}
      if(nh.length){rows.push(tt('Nepericuloase','Non-hazardous'));nh.forEach(function(r){rows.push(ln(r))});rows.push([b(''),b(tt('Total nepericuloase','Total non-hazardous')),b(k0(sm(nh,2))),b(k1(sm(nh,1))),''])}
      L.T([1150,3488,1150,1150,2700],[tt('Cod','Code'),tt('Categorie','Category'),c.ri(String(c.B0-1)),c.ri(String(c.B0)),tt('Unde se colectează','Collected in')],rows,'llrrl',{pad:32});
      var gapW=function(y,ms){if(!ms.length)L.note(tt('Registrul de deșeuri nu are cantități în '+pw+' '+y+'.','The waste register has no quantities for '+pw+' '+y+'.'));
        else if(ms.length<F.waste.lm)L.note(tt('Cantitățile din '+y+' sunt numai pentru '+haMonthsLabel(ms)+': totalurile celor doi ani nu se compară direct.','The '+y+' quantities cover only '+haMonthsLabel(ms)+': the totals of the two years are not directly comparable.'))};
      if(F.waste.ms.length&&F.waste.ms.length<F.waste.lm&&F.waste.ms.join()===F.waste.msP.join())L.note(tt('În ambii ani, cantitățile sunt pentru '+haMonthsLabel(F.waste.ms)+'.','In both years, the quantities cover '+haMonthsLabel(F.waste.ms)+'.'));
      else{gapW(c.B0-1,F.waste.msP);gapW(c.B0,F.waste.ms)}
      var inf=hz.find(function(r){return /18\s*01\s*03/.test(W0(r).code)}),q=inf&&sm(hz,1)>0?inf[1]/sm(hz,1)*100:null;
      if(F.waste.haz!=null)L.P((F.waste.hazP!=null?tt('Deșeurile periculoase '+(F.waste.haz<F.waste.hazP?'au scăzut':'au crescut')+' de la '+fnd(F.waste.hazP,2)+' la '+fnd(F.waste.haz,2),'Hazardous waste '+(F.waste.haz<F.waste.hazP?'fell':'rose')+' from '+fnd(F.waste.hazP,2)+' to '+fnd(F.waste.haz,2)):tt('Deșeurile periculoase au fost '+fnd(F.waste.haz,2),'Hazardous waste was '+fnd(F.waste.haz,2)))+tt(' kg pe zi de spitalizare.',' kg per patient-day.')+(q!=null&&q>=50?tt(' Infecțioasele sunt '+c.pc(q,0)+' din ele, deci acolo contează sortarea corectă.',' Infectious waste is '+c.pc(q,0)+' of it, so correct sorting matters most there.'):''))}
    var st=hz.filter(function(r){return String(W0(r).code).indexOf('*')>=0});
    if(st.length&&st.length<hz.length&&F.waste.ms.length)L.note(tt('Aici intră tot ce se colectează separat ca periculos. Codurile cu asterisc, cele periculoase din lista europeană a deșeurilor, au '+kg(sm(st,1))+' kg; pe ele le numără pagina Deșeuri.','This includes everything collected separately as hazardous. The codes with an asterisk, hazardous in the European list of waste, come to '+kg(sm(st,1))+' kg; the Waste page counts those.'));
    var ct=F.docs.find(function(d){return /deseu|deșeu|waste/i.test(d.n)&&d.e<=c.Y+'-12-31'}),rw=[];
    if(ct)rw.push([ct.n+(ct.e<F.made?tt(', expirat la ',', expired on '):tt(', valabil până la ',', valid until '))+fmtDate(ct.e)+tt(': contract reînnoit',': contract renewed'),c.who('@manager'),ct.e<c.Y+'-01-01'?ce(tt('înainte de ','before ')+fmtDate(c.Y+'-01-01'),{b:true,f:'alarm-cell',a:'l'}):tt('înainte de expirare','before expiry'),tt('contract valabil','valid contract')]);
    L.cap(tt('Ce facem în ','What we do in ')+c.Y);
    L.T([4100,1800,1638,2100],[tt('Acțiunea','Action'),tt('Răspunde','Responsible'),tt('Când','When'),tt('Dovada','Evidence')],rw.concat([
      [tt('Verificarea sortării în secții, prin rotație','Check of sorting on the wards, in rotation'),c.who('@waste'),planMonths(PLAN_Q1,c.isEN),tt('fișa de audit','audit form')],
      [tt('Cutiile de înțepătoare închise la linia de umplere','Sharps boxes closed at the fill line'),c.who('@nurses'),tt('permanent','continuously'),'audit'],
      c.ro3?[tt('Depozitare de cel mult 48 de ore; mai mult, până la 7 zile, doar sub 4 °C','Storage for at most 48 hours; longer, up to 7 days, only below 4 °C'),c.who('@waste'),tt('zilnic','daily'),tt('registrul de temperatură','temperature register')]:[tt('Depozitarea temporară în limitele de timp și de temperatură ale regulilor naționale','Temporary storage within the time and temperature limits of the national rules'),c.who('@waste'),tt('zilnic','daily'),tt('registrul de temperatură','temperature register')],
      [tt('Instruirea personalului','Staff training'),c.who('@waste'),tt('aprilie','April'),tt('proces-verbal','minutes')],
      [tt('Raportarea cantităților','Reporting of quantities'),c.who('@waste'),tt('lunar','monthly'),tt('dovada transmiterii','proof of submission')],
      [tt('Kit și pași în caz de vărsare sau ruptură de sac','Kit and steps for a spill or a torn bag'),c.who('@nurses'),tt('verificat la 6 luni','checked every 6 months'),tt('listă semnată','signed list')]]),'llll');
    L.note(tt('Costurile de colectare, transport și eliminare pentru '+c.Y+': ____________ '+CUR+' (se completează după contract).','Collection, transport and disposal costs for '+c.Y+': ____________ '+CUR+' (filled in after the contract).'))},

  water:async function(c){var L=c.L,tt=c.tt,em=['','',''],mo=PLAN_MON_L[c.isEN?1:0],ms=function(k){return PLAN_CALX.find(function(x){return x.k===k}).ms},rows=[];
    c.serve([],[],null,['wat'],tt('Coloanele goale se completează pe parcursul anului.','Blank columns are filled in during the year.'));
    rows.push(tt('Apa potabilă','Drinking water'));ms('water').forEach(function(m,i){rows.push([tt('Recoltarea ','Sampling ')+(i+1),mo[m-1]].concat(em))});
    rows.push(tt('Dezinsecție','Insect control'));ms('pest').forEach(function(m,i){rows.push([tt('Trimestrul ','Quarter ')+['I','II','III','IV'][i],mo[m-1]].concat(em))});
    rows.push(tt('Deratizare','Rodent control'));ms('rats').forEach(function(m,i){rows.push([i?tt('Toamna','Autumn'):tt('Primăvara','Spring'),mo[m-1]].concat(em))});
    L.cap(tt('Acțiuni planificate și efectuate','Actions planned and carried out'));
    L.T([2900,1500,1500,1738,2000],[tt('Acțiunea','Action'),tt('Planificat','Planned'),tt('Efectuat la','Done on'),tt('Firma sau laboratorul','Company or laboratory'),tt('Semnătura','Signature')],rows,'lllll',{h:380,pad:30});
    var pt0=planSecs('icu').concat(planSecs('or'),planSecs('kids')).filter(function(x,i,a){return a.indexOf(x)===i}).slice(0,4).map(function(id){return rSec(id)}).concat(tt(['bucătăria spitalului','punctul cel mai îndepărtat de rezervor'],['hospital kitchen','the point furthest from the tank']));
    L.cap(tt('Punctele de recoltare a apei','Water sampling points'));
    L.T([800,3838,2500,2500],[c.ce(tt('Nr.','No.')),tt('Punctul','Point')].concat(ms('water').map(function(m){return c.up(mo[m-1])+tt(': rezultat',': result')})),pt0.map(function(p,i){return [String(i+1),p,'','']}),'clll',{h:340,keep:true});
    L.B(tt('**La o probă de apă neconformă:** punctul se închide sau primește filtru, instalația se spală și se dezinfectează, proba se repetă, iar '+c.ph+' e anunțată.','**When a water sample is non-compliant:** the point is closed or fitted with a filter, the system is flushed and disinfected, the sample is repeated and '+c.ph+' is informed.'));
    L.B(tt('**Legionella:** temperatura apei calde se măsoară lunar la punctele cele mai îndepărtate; ținta e cel puțin 50 °C după un minut de curgere.','**Legionella:** hot water temperature is measured monthly at the furthest points; the target is at least 50 °C after one minute of flow.'));
    L.B(tt('**Puncte nefolosite** peste 7 zile: apa se lasă să curgă înainte de utilizare, iar data se notează.','**Points unused** for more than 7 days: water is run before use and the date is recorded.'))},

  vacc:async function(c){var L=c.L,tt=c.tt,F=c.F,b=c.b,V=F.vac,ca=function(k){var x=AES_CATEG.find(function(q){return q.v===k});return c.isEN?({Physician:'Physicians',Nurse:'Nurses'}[x.en]||x.en):({medic:'Medici',asistent:'Asistenți medicali',ingrijire:'Personal de îngrijire',auxiliar:'Personal auxiliar'}[k]||x.ro)};
    c.serve([],[],null,['vac'],tt('Datele sunt doar totaluri pe categorii: planul nu conține numele sau starea de sănătate a unui angajat.','Data are totals by category only: the plan contains no name or health data of any employee.'));
    if(V&&V.rows.length){var cov=function(r){return r[1]?(r[2]+(r[3]||0))/r[1]*100:null},s=function(i){return V.rows.reduce(function(a,r){return a+(r[i]||0)},0)},im=s(3)>0;
      L.cap(tt('Acoperirea cu vaccin antihepatitic B în ','Hepatitis B vaccination coverage in ')+V.year);
      var wd=im?[3038,1300,1300,1400,1300,1300]:[3638,1500,1500,1500,1500],row=function(n,e,v,a,p,f){return [n,e,v].concat(im?[a]:[],[f?{s:p,a:'r',f:f}:p]).concat([null])};
      L.T(wd,[tt('Categorie','Category'),c.ri(tt('Angajați','Employees')),c.ri(tt('Vaccinați','Vaccinated'))].concat(im?[c.ri(tt('Imuni după boală','Immune after illness'))]:[],[c.ri(tt('Acoperire','Coverage')),c.ri(tt('De chemat','To invite'))]),
        V.rows.map(function(r){var x=row(ca(r[0]),String(r[1]),String(r[2]),String(r[3]||0),c.pc(cov(r)),cov(r)<80?'warn-bg':null);x[x.length-1]=String(Math.max(0,r[1]-r[2]-(r[3]||0)));return x}).concat([[b('Total'),b(String(s(1))),b(String(s(2)))].concat(im?[b(String(s(3)))]:[],[b(c.pc((s(2)+s(3))/s(1)*100)),b(String(Math.max(0,s(1)-s(2)-s(3))))])]),'lrrrrr',{keep:true});
      var lo=V.rows.slice().sort(function(x,y){return cov(x)-cov(y)})[0];
      if(cov(lo)<100)L.P(tt('Cea mai mică acoperire: '+ca(lo[0]).toLowerCase()+' ('+c.pc(cov(lo))+'). De aici începe chemarea.','Lowest coverage: '+ca(lo[0]).toLowerCase()+' ('+c.pc(cov(lo))+'). Invitations start there.'))}
    var om=c.who('@occ'),kid=planSecs('kids').length?planSecNames(planSecs('kids'),2):tt('secțiile cu pacienți vulnerabili','wards with vulnerable patients');
    L.cap(tt('Programul ','Programme ')+c.Y);
    L.T([2300,3438,1900,2000],['Vaccin'+tt('','e'),tt('Pentru cine','For whom'),tt('Când','When'),tt('Răspunde','Responsible')],[
      [b(tt('Hepatita B','Hepatitis B')),tt('angajați expuși la sânge, fără schemă completă','staff exposed to blood without a complete course'),tt('ian.–iun.','Jan.–June'),om],
      [b(tt('Gripă','Influenza')),tt('tot personalul, întâi secțiile cu pacienți vulnerabili','all staff, first the wards with vulnerable patients'),tt('oct.–dec.','Oct.–Dec.'),om],
      [b('COVID-19'),tt('după recomandarea în vigoare','by the recommendation in force'),tt('oct.–dec.','Oct.–Dec.'),om],
      [b(tt('Rujeolă, rubeolă, oreion','Measles, mumps, rubella')),tt('personal fără dovada imunității, întâi ','staff without proof of immunity, first ')+kid,tt('la angajare; mar.–mai','on hiring; Mar.–May'),om],
      [b(tt('Difterie, tetanos, pertussis','Diphtheria, tetanus, pertussis')),tt('rapel la 10 ani, întâi ','booster every 10 years, first ')+kid,tt('după scadență','when due'),om],
      [b(tt('Varicelă','Varicella')),tt('personal fără imunitate, din secțiile cu risc','staff without immunity in wards at risk'),tt('la angajare','on hiring'),om]],'llll');
    L.B(tt('**Vaccinarea se oferă, nu se impune.** Angajatorul pune la dispoziție vaccinurile pentru cei neimunizați ('+(c.ro1?'HG 1092/2006, art. 24 alin. (4)':'Directiva 2000/54/CE')+'); refuzul se consemnează la medicina muncii.','**Vaccination is offered, not imposed.** The employer makes vaccines available to those not immune ('+(c.ro1?'Government Decision 1092/2006, art. 24 (4)':'Directive 2000/54/EC')+'); a refusal is recorded by occupational health.'));
    L.B(tt('**După o expunere accidentală** la sânge se urmează procedura spitalului: spălare, anunțare imediată, evaluare cât mai repede'+(c.ro1?', cel târziu în 24 de ore':'')+'.'+(F.aes?' În '+c.B0+' '+(F.aes===1?'a fost înregistrată o expunere':'au fost înregistrate '+roNum(F.aes,'expuneri'))+'.':''),'**After an accidental exposure** to blood the hospital procedure is followed: washing, immediate reporting, assessment as soon as possible'+(c.ro1?', within 24 hours at the latest':'')+'.'+(F.aes?' '+F.aes+(F.aes===1?' exposure was':' exposures were')+' recorded in '+c.B0+'.':'')))},

  ind:async function(c){var L=c.L,tt=c.tt,M=c.M,rows=[];
    L.lead(tt('Definește obiectivele planului. Cifrele vin din aplicație, calculate după formulele de mai jos.','Defines the objectives of the plan. The figures come from the application, calculated with the formulas below.'));
    var aud=[tt('suma scorurilor la audit','sum of audit scores'),tt('numărul de audituri','number of audits'),'–'],D={
      rate:[tt('cazuri IAAM, fără cele infirmate','HAI cases, excluding those ruled out'),tt('zile-pacient','patient-days'),'1000'],rep:[tt('cazuri raportate în 24 de ore','cases reported within 24 hours'),tt('cazuri raportate','cases reported'),'100'],
      hands:[tt('suma scorurilor la audit (momente respectate din cele observate)','sum of audit scores (moments complied with of those observed)'),tt('numărul de audituri','number of audits'),'–'],equip:aud,preop:aud,clean:aud,rot:aud,ster:aud,score:[tt('suma scorurilor la toate auditurile','sum of scores of all audits'),tt('numărul de audituri','number of audits'),'–'],
      cauti:[tt('infecții urinare la pacienți cu sondă','urinary infections in catheterised patients'),tt('zile-sondă','catheter-days'),'1000'],clabsi:[tt('infecții sanguine la pacienți cu cateter central','bloodstream infections in patients with a central line'),tt('zile-cateter','line-days'),'1000'],vap:[tt('pneumonii la pacienți ventilați','pneumonia in ventilated patients'),tt('zile-ventilator','ventilator-days'),'1000'],
      ssi:[tt('infecții de plagă operatorie','surgical site infections'),tt('intervenții chirurgicale','surgical procedures'),'100'],bio:[tt('teste biologice conforme','compliant biological tests'),tt('teste efectuate','tests done'),'100'],ac:[tt('probe conforme','compliant samples'),tt('probe efectuate','samples taken'),'100'],
      ddd:[tt('doze zilnice definite (DDD)','defined daily doses (DDD)'),tt('zile-pacient','patient-days'),'100'],access:[tt('DDD din grupa Access','DDD in the Access group'),tt('DDD al antibioticelor clasificate de OMS','DDD of antibiotics classified by WHO'),'100'],train:[tt('persoane care au semnat instruirea','people who signed the training record'),tt('personal de instruit în an','staff to be trained in the year'),'100'],
      react:[tt('ore de la suspiciune la măsuri','hours from suspicion to measures'),'–','–'],ctrl:[tt('ore de la confirmare la control','hours from confirmation to control'),'–','–']};
    PLAN_GR.forEach(function(g){var l=M.obj.filter(function(o){return o.on&&o.g===g[0]});if(!l.length)return;rows.push(g[isNaN(c.isEN)?1:c.isEN?2:1]);
      l.forEach(function(o){var d=o.foc?[tt('două perioade de incubație fără caz nou, cu probele de control negative','two incubation periods without a new case, control samples negative'),'–','–']:D[o.k]||[tt('stabilit de spital','set by the hospital'),'–','–'];rows.push([String(o.nr),o.t].concat(d))})});
    rows.push(tt('Urmărit în analiza anului','Followed in the review of the year'));rows.push(['–',tt('Germeni multirezistenți','Multidrug-resistant organisms'),tt('cazuri cu germene multirezistent','cases with a multidrug-resistant organism'),tt('cazuri cu germene care poate fi multirezistent','cases with an organism that can be multidrug-resistant'),'100']);
    L.cap(tt('Cum se calculează indicatorii','How the indicators are calculated'));
    L.T([600,2738,2900,2300,1100],[c.ce(tt('Ob.','Obj.')),tt('Indicator','Indicator'),tt('Se numără','Counted'),tt('Se împarte la','Divided by'),c.ce(tt('Înmulțit cu','Multiplied by'))],rows,'clllc',{size:16,pad:20});
    L.note(tt('La validarea unui caz se verifică și timpul: sonda în cele 7 zile dinaintea debutului, cateterul central sau ventilația în cele 48 de ore (definițiile de caz ale Uniunii Europene). Un indicator fără numitor nu se raportează ca zero, ci ca „fără date”.','When a case is validated, timing is checked too: urinary catheter within the 7 days before onset, central line or ventilation within the 48 hours before (EU case definitions). An indicator without a denominator is reported as “no data”, not as zero.'))},

  term:async function(c){var L=c.L,tt=c.tt,F=c.F,ce=c.ce,E=c.Y+'-12-31';
    L.lead(tt('Ce trebuie reînnoit ca planul să poată fi aplicat și unde se găsește fiecare document.','What must be renewed for the plan to be applied, and where each document is kept.'));
    var it=F.docs.map(function(d){return {n:d.n,e:d.e,w:/deseu|deșeu|waste/i.test(d.n)?'@manager':'@adm'}}).concat(F.bio.filter(function(p){return p.e}).map(function(p){return {n:tt('Avizul produsului ','Authorisation of ')+p.n,e:p.e,w:'@asist',bio:1}})).filter(function(x){return x.e<=E}).sort(function(x,y){return x.e<y.e?-1:1});
    L.cap(tt('Termene administrative până la ','Administrative deadlines until ')+fmtDate(E));
    if(it.length)L.T([3738,1400,1050,2050,1400],[tt('Document','Document'),tt('Valabil până la','Valid until'),ce(tt('Stare','Status')),tt('Ce urmează','Next step'),tt('Răspunde','Responsible')],it.map(function(x){var d=parseDate(x.e),q=new Date(d.getFullYear(),d.getMonth()-2,d.getDate()),qs=dateISO(q)<F.made?F.made:dateISO(q),ex=x.e<F.made;
      return [x.n,fmtDate(x.e),ex?ce(tt('expirat','expired'),{b:true,f:'alarm-cell'}):ce(tt('expiră','expires'),{f:'warn-bg'}),ex?(x.bio?tt('aviz nou sau alt produs','new authorisation or another product'):tt('reînnoire înainte de ','renewal before ')+fmtDate(c.Y+'-01-01')):tt('cerere până la ','application by ')+fmtDate(qs),c.who(x.w)]}),'llcll',{pad:36});
    else L.P(tt('Niciun document înregistrat nu expiră până la sfârșitul anului.','No recorded document expires by the end of the year.'));
    L.cap(tt('Documentele care însoțesc planul','Documents that accompany the plan'));
    var ds=tt('dosarul de protocoale','protocol file');
    L.T([4938,2200,2500],[tt('Document','Document'),tt('Număr, revizie','Number, revision'),tt('Unde se găsește','Where it is kept')],[
      [tt('Protocoale: sondă urinară, cateter central, pacient ventilat, plagă operatorie','Protocols: urinary catheter, central line, ventilated patient, surgical wound'),'',ds],
      [tt('Protocoale: igiena mâinilor, echipament de protecție și izolare, curățenie, sterilizare, focar, antibiotice, deșeuri','Protocols: hand hygiene, protective equipment and isolation, cleaning, sterilisation, outbreak, antibiotics, waste'),'',ds],
      [tt('Fișele F1–F9: dispozitive, plagă, bloc operator, competențe, curățenie, sterilizare','Forms F1–F9: devices, wound, operating theatre, competencies, cleaning, sterilisation'),'',ds],
      [tt('Fișa de caz, ancheta, registrul IAAM, raportul anual','Case form, investigation, HAI register, annual report'),'',tt('aplicație','application')],
      [tt('Procedurile de prevenire a infecțiilor, lista completă','Infection prevention procedures, full list'),'',tt('managementul calității','quality management')],
      [tt('Decizia de numire a echipei: ','Decision appointing the team: ')+c.teamS,'',tt('secretariat','secretariat')]],'lll',{h:340,keep:true})}
};
