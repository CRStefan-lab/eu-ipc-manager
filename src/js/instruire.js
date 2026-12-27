// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Instruire Personal
// ═════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
var _instrFilters={sec:'',dateFrom:'',dateTo:'',search:''};
// 0.36 - filtrele de data asteapta anul intreg (ca la Autocontrol, ATP, UV); la iesirea din camp, anul scurt se corecteaza
// 1.0 G5-h (K6, Fable 0.36): dupa ultima cifra a anului, render() reconstruia filtrele si focusul se pierdea (si la Tab spre celalalt camp de data).
// Acum redesenarea pune focusul inapoi pe campul de data care il avea (gasit dupa campul filtrului din onchange; campurile nu au id, iar
// eticheta lor e sir romanesc neatins).
async function _instrRenderKeepDate(){
  var a=document.activeElement,f=null;
  if(a&&a.tagName==='INPUT'&&a.type==='date'){var m=/_instrDateInput\(this,'(dateFrom|dateTo)'\)/.exec(a.getAttribute('onchange')||'');if(m)f=m[1]}
  await render();
  if(f){var n=document.querySelector('input[type=date][onchange*="\''+f+'\'"]');if(n)n.focus()}
}
function _instrDateInput(input,field){
  var v=input.value||'';if(_dateIncomplete(v))return;
  if(_instrFilters[field]===v)return;
  _instrFilters[field]=v;_instrRenderKeepDate();
}
function _instrDateBlur(input,field){
  // un camp scos din pagina (redesenare, schimbarea paginii) primeste si el blur in Chrome: nu scrie filtrul vechi peste cel nou
  if(!input.isConnected)return;
  _autoFixYear(input);
  var v=input.value||'';if(_instrFilters[field]===v)return;
  // la blur focusul e deja pe elementul urmator; _instrRenderKeepDate il pune inapoi daca e celalalt camp de data
  _instrFilters[field]=v;setTimeout(function(){if(input.isConnected)_instrRenderKeepDate()},0);
}
var _instrParticipants=[];

function _trainerName(t){return typeof t==='string'?t:(t&&t.name)||''}
function _getTrainers(r){
  // Returns display string for trainers — supports new array format + old string fallback
  // v0.12 - si o lista de texte (fisiere importate / scrise de alte unelte), nu doar {name,title}
  if(Array.isArray(r.trainers)&&r.trainers.length)return r.trainers.map(_trainerName).filter(Boolean).join(', ')||r.trainer||'—';
  return r.trainer||'—';
}

// v0.5 - acoperirea instruirii (decizia userului, 30.09.2026): persoane DISTINCTE care au SEMNAT PV-ul in an,
// impartite la personalul care trebuie instruit in acel an. Numarul il introduce CPIAAM pe pagina Instruire
// (fara personalul fara atributii de ingrijire, ex. TESA) si sta in inregistrarea anuala de activitate a
// spitalului (hospital_activity, campul staff_to_train), ca om-zilele: e un total primit de la alt serviciu,
// diferit de la an la an. Inainte, dashboard-ul si obiectivul 17 imparteau la CFG.personnel (echipa CPIAAM,
// cativa oameni): 1960 % pe dashboard, mereu 100 % la obiectiv. Fara numar introdus: pct null ("—"), nu 0.
function _instrNameKey(n){return String(n||'').trim().replace(/\s+/g,' ').toLowerCase()}
async function trainingCoverage(year){
  var ha=await getHospitalActivity(year);
  var target=(ha&&+ha.staff_to_train>0)?Math.round(+ha.staff_to_train):null;
  var names=new Set();
  (await ga('trainings')).filter(function(t){return trainingYear(t)===year}).forEach(function(t){   // 0.43 (T3): anul datei
    (Array.isArray(t.participants)?t.participants:[]).forEach(function(p){var k=p&&p.signed?_instrNameKey(p.name):'';if(k)names.add(k)});
  });
  var trained=names.size;
  return {trained:trained,target:target,
    pct:target?Math.round(Math.min(trained,target)/target*1000)/10:null,
    over:(target&&trained>target)?trained-target:0};
}
function _instrCovHTML(c){
  var isEN=CFG.lang==='en';
  if(!c.target)return isEN?'<span class="in-mut">Enter the number to calculate the share of staff trained ('+c.trained+' signed the training record).</span>'
    :'<span class="in-mut">Introdu numarul ca sa se calculeze procentul de personal instruit (au semnat PV-ul: '+c.trained+').</span>';
  return (isEN?'Signed the training record: <strong>'+c.trained+'</strong> of '+c.target+' — <strong>'+indFmt(c.pct,' %')+'</strong>'
    :'Au semnat PV-ul: <strong>'+c.trained+'</strong> din '+c.target+' — <strong>'+indFmt(c.pct,' %')+'</strong>')+
    (c.over?(isEN?' <span class="in-mut">('+c.over+' more than the number entered, counted at 100 %)</span>'
      :' <span class="in-mut">('+c.over+' peste numarul introdus, socotit 100 %)</span>'):'');
}
async function _instrSetStaffTotal(inp){
  // valoarea se citeste INAINTE de primul await (regula v0.4, savePPSMeta)
  var y=A.year,raw=String(inp.value).trim();
  var val=raw===''?null:Math.round(+raw);
  if(val!==null&&!(val>0)){alert(_M('Numarul de persoane trebuie sa fie mai mare decat 0.'));render();return}   // render: campul revine la valoarea salvata
  try{
    var cur=await getHospitalActivity(y);
    if(!(await _editCheckConflict('hospital_activity',cur.id,{onReload:render})))return;
    var ha=await getHospitalActivity(y);   // dupa garda, care poate aduce modificarile colegei
    ha.staff_to_train=val;
    await pt('hospital_activity',ha);
    _editRemember('hospital_activity',ha);
    toastSaved();
    var el=document.getElementById('instr-cov');
    if(el&&A.year===y)el.innerHTML=_instrCovHTML(await trainingCoverage(y));
    // 1.2 (povestea pe pagini) - si povestea, care spune procentul (fara render: campul isi pastreaza focusul)
    var stEl=document.getElementById('instr-story');
    if(stEl&&A.year===y){var ad=(await ga('trainings')).filter(function(r){return trainingYear(r)===y});if(ad.length){stEl.outerHTML=await _instrStoryHTML(ad,await trainingCoverage(y),CFG.lang==='en');_cfAfter()}}
  }catch(e){errAlert(e,'Nu am putut salva numarul de persoane.','Could not save the number of staff.')}
}

// 1.0+ J6d (sistemul J) - pagina Instruire pe clase in-* (styles.css, „J6d”), aceleasi valori; cardul plin „Total instruiri” (aprobat de user
// la 04.12.2026). Dialogul instruirii (editTraining, participantii, testul) ramane pentru trecerea prin dialoguri.
// 1.2 (povestea pe pagini, 19.12.2026) - in locul cardurilor Total instruiri / Participanti / Sesiuni / Promovati: personalul instruit
// (trainingCoverage, ca Dashboard-ul si obiectivul 17), sesiunile si participantii fata de aceleasi luni din anul trecut (luna din data,
// trainingYear), minimul de doua sesiuni pe an, testul (_instrTestStats) si sectiile fara nicio instruire in an.
function _instrStaffFocus(){var i=document.getElementById('instr-staff');if(i){i.scrollIntoView({block:'center'});i.focus()}}
async function _instrStoryHTML(allData,cov,isEN){
  var E=isEN,y=A.year,MIN=2,mx=0,mo=function(r){return +(String(r.date||'').slice(5,7))||0};
  allData.forEach(function(r){var m=mo(r);if(m>mx)mx=m});mx=mx||12;
  var prevAll=(await ga('trainings')).filter(function(r){return trainingYear(r)===y-1}),prev=prevAll.filter(function(r){var m=mo(r);return m>=1&&m<=mx});
  var per=periodLabel(1,mx)+' '+y,perP=periodLabel(1,mx)+' '+(y-1);
  var parts=function(l){return l.reduce(function(s,r){return s+(Array.isArray(r.participants)?r.participants.length:(+r.participants||0))},0)};
  var tt=0,tp=0;allData.forEach(function(r){if(!Array.isArray(r.participants))return;var x=_instrTestStats(r.participants,r.test_pass);tt+=x.testati;tp+=x.promovati});
  var st=function(x,n){var k=kcState(x>=90?'ok':x>=70?'av':'al',x,n);return k===' k-ok'?'ok':k===' k-av'?'wn':k===' k-al'?'al':'b'};
  var pc=function(x){return fnd(x,Math.round(x*10)%10?1:0)+'%'};
  var ses=function(n){return E?n+' '+(n===1?'session':'sessions'):roNum(n,'sesiuni','sesiune')};
  var n=allData.length,np=parts(allData);
  var title=cov.target?(E?'Staff trained in '+y+': ':'Personalul instruit in '+y+': ')+stW('b',pc(cov.pct))+(E?' ('+cov.trained+' of '+cov.target+')':' ('+cov.trained+' din '+cov.target+')')
    :(E?'Training in '+y+': ':'Instruirea in '+y+': ')+ses(n)+(E?', '+np+' participants':', '+roNum(np,'participanti','participant'));
  var P=[];
  // (1) sesiunile si participantii, fata de aceleasi luni din anul trecut, si minimul pe an
  var minOk=n>=MIN,yrDone=y<new Date().getFullYear();
  P.push((E?'<b>'+ses(n)+'</b> held, with '+np+' participants':'S-au tinut <b>'+ses(n)+'</b>, cu '+roNum(np,'participanti','participant'))+
    (prevAll.length?' ('+ses(prev.length)+(E?' and '+parts(prev)+' participants':' si '+roNum(parts(prev),'participanti','participant'))+' in '+perP+')':'')+'; '+
    (minOk?stW('ok',E?'the minimum of '+MIN+' per year is met':'minimul de '+MIN+' pe an e atins'):stW(yrDone?'wn':'b',E?'below the minimum of '+MIN+' per year':'sub minimul de '+MIN+' pe an'))+'.');
  // (2) testul
  if(tt)P.push((E?'In the test, ':'La test, ')+stW(st(tp/tt*100,tt),(E?tp+' of '+tt+' passed':tp+' din '+tt+' au promovat'))+' ('+pc(tp/tt*100)+')'+
    (tt-tp?(E?'; '+(tt-tp)+' did not pass.':'; '+(tt-tp)+(tt-tp===1?' nu a promovat.':' nu au promovat.')):'.'));
  // (3) sectiile fara nicio instruire in an (doar cand anul are instruiri pe sectii)
  var withSec={};allData.forEach(function(r){if(r.section)withSec[r.section]=1});
  var none=(CFG.sections||[]).filter(function(s){return s.active!==false&&!withSec[s.id]});
  // 1.2: o sesiune fara sectie e pentru tot spitalul, deci atunci nicio sectie nu e „fara instruire”
  var gen=allData.filter(function(r){return !r.section}).length;
  if(gen)P.push(E?'<b>'+gen+'</b> '+(gen===1?'session was':'sessions were')+' held for the whole hospital, with no ward chosen'+(Object.keys(withSec).length?'; '+Object.keys(withSec).length+' of '+(CFG.sections||[]).filter(function(s){return s.active!==false}).length+' wards also had their own':'')+'.'
    :'<b>'+roNum(gen,'sesiuni','sesiune')+'</b> '+(gen===1?'a fost':'au fost')+' pentru tot spitalul, fara sectie aleasa'+(Object.keys(withSec).length?'; sesiuni proprii au avut '+Object.keys(withSec).length+' din '+roNum((CFG.sections||[]).filter(function(s){return s.active!==false}).length,'sectii','sectie'):'')+'.');
  else if(Object.keys(withSec).length)P.push(none.length?stList(none.map(function(s){return [rSec(s.id),'']}),'wn',E,E?['wards','ward']:['sectii','sectie'])+
    (E?' had no training in '+y+'.':(none.length===1?' nu a avut':' nu au avut')+' nicio instruire in '+y+'.')
    :stW('ok',E?'Every ward had at least one training.':'Toate sectiile au avut cel putin o instruire.'));
  // (4) fara numarul personalului de instruit, procentul nu se poate calcula: unde se scrie
  if(!cov.target)P.push(stW('wn',E?'The share of staff trained cannot be calculated':'Procentul personalului instruit nu se poate calcula')+(E?': ':': ')+
    stA('_instrStaffFocus()',E?'enter the number of staff to be trained':'scrie numarul personalului de instruit')+'.');
  // 1.4: lista care se deschide din fiecare cifra (cifra.js)
  var cnt=function(r){return Array.isArray(r.participants)?r.participants.length:(+r.participants||0)},lbl=function(r){return r.topic||'—'},ed=function(r){return 'editTraining('+_jsArg(r.id)+')'};
  var newest=allData.slice().sort(function(a,b){return String(b.date||'').localeCompare(String(a.date||''))}),sw=E?['sessions','session']:['sesiuni','sesiune'],tst=function(r){return Array.isArray(r.participants)?_instrTestStats(r.participants,r.test_pass):{testati:0,promovati:0}};
  var tb={js:"_instrFilters={sec:'',dateFrom:'',dateTo:'',search:''};render()",n:n};
  // procentul personalului instruit e neutru: pagina nu are un prag pentru el (pana acum doar text, fara culoare)
  return stBox({id:'instr-story',title:title,paras:P,figs:[
    {v:cov.target?pc(cov.pct):nd(),l:E?'staff trained':'personal instruit',sub:cov.target?(E?cov.trained+' of '+cov.target:cov.trained+' din '+cov.target):'',
      open:!!cov.target&&function(){return {t:cfHow(pc(cov.pct)),s:cov.over?(E?cov.over+' more than the number entered, counted at 100%':cov.over+' peste numarul introdus, socotit 100%'):(E?'each person is counted once, however many sessions they attended':'fiecare persoana e numarata o data, la oricate sesiuni a fost'),
        h:cfCalc([{v:fn(cov.trained),l:E?'signed the training record':cov.trained===1?'a semnat PV-ul':'au semnat PV-ul'},':',{v:fn(cov.target),l:E?'staff to be trained':'personal de instruit'},'=',{v:pc(cov.pct),l:E?'staff trained':'personal instruit'}])+
          '<p class="cf-n">'+(E?'The number of staff to be trained is entered on this page.':'Numarul personalului de instruit se scrie pe aceasta pagina.')+' '+stA(_cfJs('_instrStaffFocus()',1),E?'Change it':'Schimba-l')+'</p>'}}},
    {v:n,l:E?'sessions':'sesiuni',st:minOk?'ok':'',sub:prevAll.length?prev.length+' in '+perP:(E?'minimum '+MIN+' per year':'minim '+MIN+' pe an'),
      open:n>0&&function(){return {t:ses(n)+' in '+y,s:E?'the newest first':'cele mai noi primele',h:cfRows(newest.map(function(r){return {go:ed(r),id:r.id,a:r.date?fmtDate(r.date):'',b:lbl(r),s:_getTrainers(r)==='—'?'':_getTrainers(r),c:r.section?rSec(r.section):(E?'the whole hospital':'tot spitalul'),d:E?cnt(r)+' '+enPl(cnt(r),'participant','participants'):roNum(cnt(r),'participanti','participant')}}),tb)}}},
    {v:np,l:E?'participants':'participanti',sub:prevAll.length?parts(prev)+' in '+perP:'',
      open:np>0&&function(){return {t:E?np+' '+enPl(np,'participant','participants')+', by session':roNum(np,'participanti','participant')+', pe sesiuni',s:E?'someone who came to two sessions is counted twice':'cine a fost la doua sesiuni e numarat de doua ori',
        h:cfBars(newest.filter(cnt).sort(function(a,b){return cnt(b)-cnt(a)}).map(function(r){return {l:lbl(r),sub:r.date?fmtDate(r.date):'',n:cnt(r),go:ed(r)}}),{keep:1,w:sw,more:tb})}}},
    {v:tt?pc(tp/tt*100):nd(),l:E?'passed the test':'promovati la test',st:tt?st(tp/tt*100,tt):'',sub:tt?(E?tp+' of '+tt+' tested':tp+' din '+tt+' testati'):(E?'no test recorded':'fara test inregistrat'),
      open:tt>0&&function(){return {t:cfHow(pc(tp/tt*100)),s:E?'who passed, by session, the weakest first':'cati au promovat, pe sesiuni, cele mai slabe primele',
        h:cfBars(newest.map(function(r){return {r:r,x:tst(r)}}).filter(function(o){return o.x.testati}).sort(function(a,b){return a.x.promovati/a.x.testati-b.x.promovati/b.x.testati}).map(function(o){return {l:lbl(o.r),sub:o.r.date?fmtDate(o.r.date):'',k:o.x.promovati,d:o.x.testati,go:ed(o.r)}}),{keep:1,w:sw})}}}]});
}
async function rInstr(el){
  var isEN=CFG.lang==='en';
  const allData=(await ga('trainings')).filter(r=>trainingYear(r)===A.year);   // 0.43 (T3): anul datei
  const f=_instrFilters;
  const data=allData.filter(r=>{
    if(f.sec&&r.section!==f.sec)return false;
    if(f.dateFrom&&r.date<f.dateFrom)return false;
    if(f.dateTo&&r.date>f.dateTo)return false;
    if(f.search){const q=f.search.toLowerCase();
      const fields=[r.topic||'',rSec(r.section),_getTrainers(r),r.date||''];
      if(!fields.some(x=>x.toLowerCase().includes(q)))return false}
    return true;
  }).sort((a,b)=>(b.date||'').localeCompare(a.date||''));

  // 1.2 (povestea pe pagini) - povestea in locul cardurilor; fara nicio instruire in an, ecranul gol al listei
  const cov=await trainingCoverage(A.year);
  let h=allData.length?await _instrStoryHTML(allData,cov,isEN):'';

  // v0.5 - personalul care trebuie instruit in anul din bara de sus (numitorul acoperirii)
  const haY=await getHospitalActivity(A.year);if(haY&&haY.id)_editRemember('hospital_activity',haY);
  h+='<div class="in-bar10">'+
    '<label class="in-lbl" for="instr-staff">'+(isEN?'Staff who must be trained in ':'Personal care trebuie instruit in ')+A.year+'</label>'+
    '<input type="number" id="instr-staff" min="1" step="1" value="'+esc(cov.target||'')+'" onchange="_instrSetStaffTotal(this)" class="in-staff">'+
    '<span class="in-sm" id="instr-cov">'+_instrCovHTML(cov)+'</span>'+
    '<span class="in-sub">'+(isEN?'(without staff who have no care duties, e.g. administrative staff)':'(fara personalul fara atributii de ingrijire, ex. TESA)')+'</span>'+
  '</div>';

  // Filter bar
  h+='<div class="ac-filters in-bar14">'+
    (isEN?'<input type="text" placeholder="Search..." value="':'<input type="text" placeholder="Cauta..." value="')+esc(f.search)+'" id="instr-search" oninput="_instrFilters.search=this.value;_renderKeepFocus()" class="in-srch">'+
    '<select class="in-sel" onchange="_instrFilters.sec=this.value;render()">'+
      (isEN?'<option value="">All wards</option>':'<option value="">Toate sectiile</option>')+secOptsGrouped(f.sec)+'</select>'+
    '<span class="in-sub">'+(isEN?'From':'De la')+'</span>'+   /* v0.10 - eticheta vizibila, nu doar title */
    '<input type="date" value="'+esc(f.dateFrom)+(isEN?'" onchange="_instrDateInput(this,\'dateFrom\')" onblur="_instrDateBlur(this,\'dateFrom\')" title="From" class="in-fld">':'" onchange="_instrDateInput(this,\'dateFrom\')" onblur="_instrDateBlur(this,\'dateFrom\')" title="De la" class="in-fld">')+
    '<span class="in-sub">'+(isEN?'To':'Pana la')+'</span>'+
    '<input type="date" value="'+esc(f.dateTo)+(isEN?'" onchange="_instrDateInput(this,\'dateTo\')" onblur="_instrDateBlur(this,\'dateTo\')" title="To" class="in-fld">':'" onchange="_instrDateInput(this,\'dateTo\')" onblur="_instrDateBlur(this,\'dateTo\')" title="Pana la" class="in-fld">')+
    '<button class="btn bo bsm" onclick="_instrFilters={sec:\'\',dateFrom:\'\',dateTo:\'\',search:\'\'};render()">'+(isEN?'Clear filters':'Scoate filtrele')+'</button>'+
  '</div>';

  h+='<div class="in-acts">'+
    (isEN?'<button class="btn bp" onclick="editTraining()">+ Add training</button></div>':'<button class="btn bp" onclick="editTraining()">+ Adauga instruire</button></div>');

  h+='<div class="pn"><div class="pb in-scroll">';
  if(data.length===0){
    h+=(isEN?'<div class="es"><p>No training '+(f.sec||f.search?'found with the selected filters':'for '+A.year)+'.</p>':'<div class="es"><p>Nicio instruire '+(f.sec||f.search?'gasita cu filtrele selectate':'pentru '+A.year)+'.</p>')+
      (isEN?'<button class="btn bp" onclick="editTraining()">Add the first training</button></div>':'<button class="btn bp" onclick="editTraining()">Adauga prima instruire</button></div>');
    if(!(f.sec||f.search)){var _ei=h.lastIndexOf('<div class="es">');h=h.slice(0,_ei)+esAct(h.slice(_ei),null,'instruire')}   // 0.34 (54) - capitolul din manual
  } else {
    h+=(isEN?'<table class="dt"><thead><tr><th>#</th><th>Date</th><th>Topic</th><th>Ward</th><th>Trainer(s)</th><th>Participants</th><th>Duration</th><th>Actions</th></tr></thead><tbody>':'<table class="dt"><thead><tr><th>#</th><th>Data</th><th>Tema</th><th>Sectie</th><th>Formator(i)</th><th>Participanti</th><th>Durata</th><th>Actiuni</th></tr></thead><tbody>')+
    data.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(fmtDate(r.date))+'</td>'+
      '<td>'+esc(r.topic||'—')+'</td><td>'+esc(rSec(r.section))+'</td>'+
      '<td>'+esc(_getTrainers(r))+'</td><td>'+(Array.isArray(r.participants)?r.participants.length:(+r.participants||0))+'</td>'+
      '<td>'+esc(r.duration_hours||'—')+' h</td>'+
      '<td class="act"><button onclick="editTraining('+_jsArg(r.id)+(isEN?')" title="Edit">&#9998;</button>':')" title="Editeaza">&#9998;</button>')+
        (msFollow(r)?'<button onclick="msFrom('+_jsArg('t:'+r.id)+')" title="'+(isEN?'Evaluation of the measure':'Evaluarea masurii')+'">'+ico('trending-up','solo')+'</button>':'')+
        '<button onclick="genTrainingWord('+_jsArg(r.id)+(isEN?')" title="Training record (Word)">'+ico('file-text','solo')+'</button>':')" title="PV Word">'+ico('file-text','solo')+'</button>')+
        '<button onclick="delRec(\'trainings\','+_jsArg(r.id)+(isEN?')" title="Delete">'+ico('trash-2','solo')+'</button></td></tr>':')" title="Sterge">'+ico('trash-2','solo')+'</button></td></tr>')).join('')+
    '</tbody></table>';
  }
  h+='</div></div>';
  el.innerHTML=h;
}

// 23.12.2026 (cererea userului) - formatorii stau pe un singur rand: numele alese, iar lista cu bife se deschide la click (details.mdd: un singur
// meniu deschis, inchis la click in afara si la derulare). Pana acum lista intindea fereastra. Optiunile = personalul din Configurare, plus formatorii
// din inregistrare care nu mai sunt acolo (sau scrisi ca text, in inregistrarile vechi): fara ei, o salvare i-ar scoate tacut din instruire.
var _instrTrOpts=[];
// Ce e in inregistrare isi pastreaza ordinea si functia de la salvare (ord, t): deschis si salvat fara alegeri noi, randul ramane cum era. Potrivirea cu
// personalul: intai nume + functie, apoi doar numele (doi cu acelasi nume nu se bifeaza amandoi); un text vechi se desparte doar daca toti sunt la Personal.
function _instrTrBuild(r){
  var out=(CFG.personnel||[]).filter(function(p){return p&&p.name}).map(function(p){return {name:p.name,title:p.title||'',on:false,ord:-1}});
  var own=(Array.isArray(r.trainers)?r.trainers:[]).map(function(t){return {name:_trainerName(t),title:(t&&t.title)||''}}).filter(function(t){return t.name});
  if(!own.length&&r.trainer){
    var pts=String(r.trainer).split(/\s*,\s*/).map(function(n){return out.find(function(o){return o.name===n})});
    own=pts.every(Boolean)?pts.map(function(o){return {name:o.name,title:o.title}}):[{name:r.trainer,title:''}];
  }
  [true,false].forEach(function(exact){own.forEach(function(t,k){if(t.hit)return;
    var o=out.find(function(o){return !o.on&&o.name===t.name&&(!exact||o.title===t.title)});if(o){t.hit=o.on=true;o.ord=k;o.t=t.title}})});
  own.forEach(function(t,k){if(!t.hit)out.push({name:t.name,title:t.title,on:true,old:true,ord:k})});
  return out;
}
function _instrTrPicked(){
  var on=_instrTrOpts.filter(function(o){return o.on}),own=on.filter(function(o){return o.ord>=0}).sort(function(a,b){return a.ord-b.ord});
  return own.concat(on.filter(function(o){return o.ord<0})).map(function(o){return {name:o.name,title:o.t===undefined?o.title:o.t}});
}
function _instrTrSum(isEN){
  var n=_instrTrPicked().map(function(t){return t.name});
  if(!n.length)return '<span class="instd-dd-n instd-ctxtL">'+(isEN?'Choose the trainers':'Alege formatorii')+'</span>';
  return '<span class="instd-dd-n" title="'+esc(n.join(', '))+'">'+esc(n.join(', '))+'</span>'+(n.length>1?'<span class="tab-n instd-dd-c">'+n.length+'</span>':'');
}
function _instrTrField(isEN){
  if(!_instrTrOpts.length)return '<span class="instd-fs11-ctxtL">'+(isEN?'No staff in Settings → Staff.':'Niciun membru al echipei in Configurare → Personal.')+'</span>';
  return '<details class="mdd instd-dd" ontoggle="_instrTrPlace(this)" onkeydown="_instrTrKey(event,this)" onfocusout="if(event.relatedTarget&&!this.contains(event.relatedTarget))this.open=false"><summary aria-label="'+(isEN?'Trainer(s)':'Formator(i)')+'" aria-describedby="f-trsum"><span id="f-trsum" class="instd-dd-s">'+_instrTrSum(isEN)+'</span>'+ico('chevron-down','solo')+'</summary>'+
    '<div id="f-trainers" class="mdd-list instd-dd-l" role="group">'+_instrTrOpts.map(function(o,i){
      return '<label class="instd-dd-r"><input type="checkbox"'+(o.on?' checked':'')+' onchange="_instrTrPick('+i+',this.checked)"><span>'+esc(o.name)+
        (o.title||o.old?'<small>'+esc(o.title)+(o.old?(o.title?' · ':'')+(isEN?'not in Settings → Staff':'nu e in Configurare → Personal'):'')+'</small>':'')+'</span></label>'}).join('')+'</div></details>';
}
function _instrTrPick(i,on){_instrTrOpts[i].on=on;document.getElementById('f-trsum').innerHTML=_instrTrSum(CFG.lang==='en')}
// lista e cat campul de lata si nu iese din ecran: inaltimea = locul de sub camp sau de deasupra lui, cel mai mare
function _instrTrPlace(d){
  var l=d.querySelector('.mdd-list'),r=d.getBoundingClientRect();l.style.width=d.open?d.offsetWidth+'px':'';
  l.style.maxHeight=d.open?Math.max(96,Math.min(264,Math.max(innerHeight-r.bottom,r.top)-14))+'px':'';_mddPlace(d);
}
// Escape inchide lista, nu fereastra instruirii (autocontrol.js asculta pe document)
function _instrTrKey(e,d){if(e.key!=='Escape'||!d.open)return;e.preventDefault();e.stopPropagation();d.open=false;d.querySelector('summary').focus()}

async function editTraining(id){
  var isEN=CFG.lang==='en';
  let r=id?(await ga('trainings')).find(x=>x.id===id):null;if(r)_editRemember('trainings',r);   // v13.98
  if(!r)r={year:A.year,date:todayISO(),topic:'',section:'',
    trainers:[],trainer:'',participants:[],duration_hours:1,observations:''};
  _instrParticipants=Array.isArray(r.participants)&&r.participants.length?JSON.parse(JSON.stringify(r.participants)):[];

  // formatorii: bife intr-o lista care se deschide (_instrTrField); ce era in inregistrare si nu mai e la Personal ramane in lista, bifat
  _instrTrOpts=_instrTrBuild(r);

  openM(id?(isEN?'Edit Training':'Editare Instruire'):(isEN?'New Training':'Instruire Noua'),
    (isEN?'<div class="fr"><div class="fg"><label>Date</label><input type="date" id="f-tdate" value="':'<div class="fr"><div class="fg"><label>Data</label><input type="date" id="f-tdate" value="')+esc(r.date||'')+'"></div>'+
    (isEN?'<div class="fg"><label>Duration (hours)</label><input type="number" id="f-tdur" value="':'<div class="fg"><label>Durata (ore)</label><input type="number" id="f-tdur" value="')+esc(r.duration_hours||1)+'" min="0.5" step="0.5"></div></div>'+
    (isEN?'<div class="fg"><label>Topic / Subject</label><input id="f-ttopic" value="':'<div class="fg"><label>Tema / Subiect</label><input id="f-ttopic" value="')+esc(r.topic||'')+'" oninput="_msTopicInput(this)"></div>'+
    (isEN?'<div class="fr"><div class="fg"><label>Ward</label><select id="f-tsec"><option value="">— All / General —</option>':'<div class="fr"><div class="fg"><label>Sectie</label><select id="f-tsec"><option value="">— Toate / General —</option>')+secOptsGrouped(r.section)+'</select></div>'+
    (isEN?'<div class="fg"><label>Trainer(s)</label>':'<div class="fg"><label>Formator(i)</label>')+
    _instrTrField(isEN)+
    '</div></div>'+
    // ce se urmareste dupa instruire (masuri.js): prima optiune e propunerea dupa tema, care se schimba odata cu ea si nu se scrie in inregistrare
    '<div class="fg"><label>'+(isEN?'What to follow after this training':'Ce se urmareste dupa instruire')+' <span class="instd-b400-ctxtL-fs11">'+(isEN?'(Objectives → Evaluation of measures)':'(Obiective → Evaluarea masurilor)')+'</span></label><select id="f-tfollow">'+msFollowOpts(r,isEN)+'</select></div>'+
    // v13.56 - testarea cunostintelor (ceruta de noul ordin). Optionala: o instruire fara test
    // lasa campurile goale si nu intra in statistica de promovabilitate.
    (isEN?'<div class="fr instd-mt10"><div class="fg"><label>Maximum test score <span class="instd-b400-ctxtL-fs11">(optional)</span></label>':'<div class="fr instd-mt10"><div class="fg"><label>Punctaj maxim test <span class="instd-b400-ctxtL-fs11">(optional)</span></label>')+
      '<input type="number" id="f-tmax" min="1" step="1" value="'+esc(r.test_max||'')+(isEN?'" placeholder="e.g. 10" oninput="_instrRefreshTest()"></div>':'" placeholder="ex: 10" oninput="_instrRefreshTest()"></div>')+
    (isEN?'<div class="fg"><label>Pass mark</label>':'<div class="fg"><label>Prag de promovare</label>')+
      '<input type="number" id="f-tpass" min="0" step="0.5" value="'+esc(r.test_pass||'')+(isEN?'" placeholder="e.g. 6" oninput="_instrRefreshTest()"></div>':'" placeholder="ex: 6" oninput="_instrRefreshTest()"></div>')+
    (isEN?'<div class="fg"><label>Result</label><div id="f-tres" class="instd-p7_10-bgbg-r6-fs12-mh34"></div></div></div>':'<div class="fg"><label>Rezultat</label><div id="f-tres" class="instd-p7_10-bgbg-r6-fs12-mh34"></div></div></div>')+
    (isEN?'<div class="instd-m12_0"><h4 class="instd-cneutral-fs13-mb8">Participants</h4>':'<div class="instd-m12_0"><h4 class="instd-cneutral-fs13-mb8">Participanti</h4>')+
    '<div id="train-part-container">'+renderTrainParticipants()+'</div>'+
    (isEN?'<button class="btn bo bsm instd-mt6" onclick="addTrainParticipant()">+ Add participant</button></div>':'<button class="btn bo bsm instd-mt6" onclick="addTrainParticipant()">+ Adauga participant</button></div>')+
    (isEN?'<div class="fg"><label>Notes</label><textarea id="f-tobs" rows="2">':'<div class="fg"><label>Observatii</label><textarea id="f-tobs" rows="2">')+esc(r.observations||'')+'</textarea></div>',
  (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button><button class="btn bp" onclick="saveTraining(':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button><button class="btn bp" onclick="saveTraining(')+_jsArg(id||null)+(isEN?')">Save</button>':')">Salveaza</button>'));
  setTimeout(()=>{addDatePreview('f-tdate');attachDirtyTracking();_instrRefreshTest()},50);
}

function renderTrainParticipants(){
  var isEN=CFG.lang==='en';
  if(_instrParticipants.length===0)return (isEN?'<div class="instd-ctxtL-fs12-p6">No participant added.</div>':'<div class="instd-ctxtL-fs12-p6">Niciun participant adaugat.</div>');
  let h=(isEN?'<table class="dt instd-fs12"><thead><tr><th>Name</th><th>Position</th><th class="instd-w80">Score</th><th>Signature</th><th class="instd-w40"></th></tr></thead><tbody>':'<table class="dt instd-fs12"><thead><tr><th>Nume</th><th>Functie</th><th class="instd-w80">Punctaj</th><th>Semnatura</th><th class="instd-w40"></th></tr></thead><tbody>');
  _instrParticipants.forEach((p,i)=>{
    h+='<tr><td><input value="'+esc(p.name||'')+'" onchange="_instrParticipants['+i+'].name=this.value" class="instd-w100p-p3-bd1_solid_varbrd-r4-fs12"></td>'+
    '<td><input value="'+esc(p.title||'')+'" onchange="_instrParticipants['+i+'].title=this.value" class="instd-w100p-p3-bd1_solid_varbrd-r4-fs12"></td>'+
    '<td><input type="number" step="0.5" min="0" value="'+(p.score||p.score===0?esc(p.score):'')+'" oninput="_instrSetScore('+i+',this.value)" class="instd-w100p-p3-bd1_solid_varbrd-r4-fs12" placeholder="—"></td>'+
    '<td class="instd-tacenter"><input type="checkbox" '+(p.signed?'checked':'')+' onchange="_instrParticipants['+i+'].signed=this.checked"></td>'+
    '<td><button onclick="removeTrainParticipant('+i+')" class="btn bo bsm" aria-label="'+(CFG.lang==='en'?'Remove':'Elimina')+'">'+ico('x','solo')+'</button></td></tr>';
  });
  return h+'</tbody></table>';
}
function addTrainParticipant(){_instrParticipants.push({name:'',title:'',signed:false,score:null});document.getElementById('train-part-container').innerHTML=renderTrainParticipants();_instrRefreshTest()}
function removeTrainParticipant(i){_instrParticipants.splice(i,1);document.getElementById('train-part-container').innerHTML=renderTrainParticipants();_instrRefreshTest()}

async function saveTraining(id){
  const v=s=>document.getElementById(s)?document.getElementById(s).value:'';
  const topic=v('f-ttopic').trim();if(!topic){alert(_M('Completeaza tema instruirii.'));return}
  const participants=_instrParticipants.filter(p=>p.name);
  var trainers=_instrTrPicked();
  const rec={year:yearOfDate(v('f-tdate'),A.year),date:v('f-tdate'),topic,section:v('f-tsec'),
    trainers:trainers,trainer:trainers.map(function(t){return t.name}).join(', '),
    participants,duration_hours:parseFloat(v('f-tdur'))||1,observations:v('f-tobs').trim(),
    test_max:(v('f-tmax')===''?null:+v('f-tmax')),test_pass:(v('f-tpass')===''?null:+v('f-tpass')),follow:v('f-tfollow')};
  if(id)rec.id=id;if(id&&!(await _editCheckConflict('trainings',id)))return;await pt('trainings',rec);
  logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' training — '+topic:(id?'Editata':'Adaugata')+' instruire — '+topic);toastSaved();
  closeM();render();
}

async function genTrainingWord(id){
  var isEN=CFG.lang==='en';
  const r=(await ga('trainings')).find(x=>x.id===id);if(!r)return;
  showGen(isEN?'Generating the training record...':'Se genereaza PV Instruire...');
  try{
    const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,ShadingType,BorderStyle,VerticalAlign}=docx;
    const parts=Array.isArray(r.participants)?r.participants:[];
    // v13.56 - daca instruirea a avut test, coloana goala de observatii devine Punctaj/Rezultat
    const hasTest=parts.some(function(p){return p.score!==null&&p.score!==undefined&&p.score!==''});
    const st=_instrTestStats(parts,r.test_pass);
    const pW=hasTest?[500,3200,2600,1700,1500,1500]:[500,3500,3000,2000,2000];
    const rows=[wTblHead(isEN?(hasTest
      ?['No.','Full name','Position','Signature','Score','Result']
      :['No.','Full name','Position','Signature','Notes']):(hasTest
      ?['Nr.','Nume si prenume','Functia','Semnatura','Punctaj','Rezultat']
      :['Nr.','Nume si prenume','Functia','Semnatura','Observatii']),pW)];
    parts.forEach((p,i)=>{
      if(hasTest){
        var sc=(p.score===null||p.score===undefined||p.score==='')?null:parseFloat(p.score);
        var verdict=(sc===null||r.test_pass===null||r.test_pass===undefined||r.test_pass==='')
          ?'' : (sc>=+r.test_pass?(isEN?'Passed':'Promovat'):(isEN?'Failed':'Nepromovat'));
        rows.push(wTblRow([String(i+1),p.name||'',p.title||'',p.signed?(isEN?'Yes':'Da'):'',
          (sc===null?'—':String(sc)+(r.test_max?(' / '+r.test_max):'')),verdict],pW,i%2===1));
      }else{
        rows.push(wTblRow([String(i+1),p.name||'',p.title||'',p.signed?(isEN?'Yes':'Da'):'',''],pW,i%2===1));
      }
    });

    // Trainers display for Word
    var trainerStr=_getTrainers(r);

    const children=[
      ...wCover(isEN?'STAFF TRAINING\nRECORD':'PROCES-VERBAL\nINSTRUIRE PERSONAL',CFG.hospital_name+' — '+fmtDate(r.date),WC.navy,trainingYear(r)),
      wH1(isEN?'TRAINING DETAILS':'DETALII INSTRUIRE'),
      wP((isEN?'Date: ':'Data: ')+fmtDate(r.date)),
      wP((isEN?'Topic: ':'Tema: ')+(r.topic||'—'),{bold:true}),
      wP(r.section?secLabel(r.section):(CFG.lang==='en'?'Ward: general (all staff)':'Sectia: generala (tot personalul)')),   // v13.97 - fara „Sectia —"
      wP((isEN?'Trainers: ':'Formatori: ')+trainerStr),
      wP(isEN?'Duration: '+(r.duration_hours||'—')+' hours':'Durata: '+(r.duration_hours||'—')+' ore'),
      wH1(isEN?'LIST OF PARTICIPANTS':'LISTA PARTICIPANTI'),
      new Table({rows,width:{size:11000,type:WidthType.DXA}}),
      wSp(100),
      wP((isEN?'Total participants: ':'Total participanti: ')+parts.length,{bold:true}),
      wP((isEN?'Signed: ':'Au semnat: ')+parts.filter(p=>p.signed).length,{bold:true}),
      ...(hasTest?[wH2(isEN?'KNOWLEDGE ASSESSMENT':'EVALUAREA CUNOSTINTELOR'),
        wP(isEN?'Maximum score: '+(r.test_max||'—')+'   |   Pass mark: '+(r.test_pass===null||r.test_pass===undefined||r.test_pass===''?'—':r.test_pass):'Punctaj maxim: '+(r.test_max||'—')+'   |   Prag de promovare: '+(r.test_pass===null||r.test_pass===undefined||r.test_pass===''?'—':r.test_pass)),
        wP(isEN?'Participants tested: '+st.testati+'   |   Average score: '+(st.medie===null?'—':fnr(st.medie,2)):'Participanti testati: '+st.testati+'   |   Media punctajelor: '+(st.medie===null?'—':fnr(st.medie,2))),
        wP(isEN?'Passed: '+(st.pct===null?'— (pass mark not set)':st.promovati+' of '+st.testati+' ('+st.pct+'%)'):'Promovati: '+(st.pct===null?'— (prag nedefinit)':st.promovati+' din '+st.testati+' ('+st.pct+'%)'),{bold:true})
      ]:[]),
      ...(r.observations?[wH2(isEN?'NOTES':'OBSERVATII'),wP(r.observations)]:[]),
      ...wSigBlock()
    ];
    const doc=makeDoc(children,(isEN?'Training record — ':'PV Instruire — ')+rSec(r.section),(isEN?'Training_':'Instruire_')+r.date);
    await saveDocx(doc,(isEN?'Training_Record_':'PV_Instruire_')+r.date+'_'+(r.topic||'').replace(/[^a-zA-Z0-9]/g,'_').slice(0,30)+'.docx');
  }catch(e){console.error(e);errAlert(e,'Nu am putut genera documentul Word.','Could not generate the Word document.')}
  finally{hideGen()}
}


// ═══ v13.56 — Testarea cunostintelor la instruire (cerinta noului ordin) ═══
// Promovat = scor >= prag. Participantii fara scor NU sunt considerati picati: raman
// "netestati" si ies din numitor — la fel ca regula N/A din audituri.
function _instrSetScore(i,val){
  if(!_instrParticipants[i])return;
  _instrParticipants[i].score=(val===''?null:parseFloat(val));
  _instrRefreshTest();
}
function _instrTestStats(participants,pass){
  var testati=0,promovati=0,suma=0;
  (participants||[]).forEach(function(p){
    if(p.score===null||p.score===undefined||p.score==='')return;
    var s=parseFloat(p.score); if(isNaN(s))return;
    testati++; suma+=s;
    if(pass!==null&&pass!==undefined&&pass!==''&&s>=+pass)promovati++;
  });
  return {testati:testati,promovati:promovati,
    medie:testati?Math.round(suma/testati*100)/100:null,
    pct:(testati&&pass!==null&&pass!==undefined&&pass!=='')?Math.round(promovati/testati*1000)/10:null};
}
function _instrRefreshTest(){
  var isEN=CFG.lang==='en';
  var box=document.getElementById('f-tres'); if(!box)return;
  var pe=document.getElementById('f-tpass');
  var st=_instrTestStats(_instrParticipants,pe?pe.value:'');
  if(!st.testati){box.innerHTML=(isEN?'<span class="instd-ctxtL">No score entered.</span>':'<span class="instd-ctxtL">Niciun punctaj introdus.</span>');return}
  var col=st.pct===null?'var(--txtL)':(st.pct>=90?'var(--c-ok)':(st.pct>=70?'var(--c-warn-ink)':'var(--c-alarm)'));
  box.innerHTML=(isEN?'Tested: <b>':'Testati: <b>')+st.testati+(isEN?'</b> &middot; average <b>':'</b> &middot; media <b>')+st.medie+'</b>'+
    (st.pct===null?(isEN?' <span class="instd-ctxtL">(no pass mark)</span>':' <span class="instd-ctxtL">(fara prag)</span>')
      :(isEN?' &middot; passed <b style="color:':' &middot; promovati <b style="color:')+col+'">'+st.promovati+' ('+st.pct+'%)</b>');
}
