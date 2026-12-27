// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// Povestea unei masuri: ce a urmat dupa o instruire sau dupa masurile unui audit (cererea userului, 23.12.2026)
// ═════════════════════════════════════════════════════════════
// Pagina Obiective, fila „Evaluarea masurilor” (lista) si, la click pe un rand, povestea unei masuri. Nimic nou in baza in afara de campul
// `follow` al instruirii: ce se urmareste dupa ea (MS_METRICS, 'aud:' + id-ul unei categorii de audit, '-' = nimic). Fara camp, aplicatia
// propune dupa tema (msSuggest) si o spune; propunerea nu se scrie in inregistrare.
// Regulile comparatiei:
//  - acelasi numar de luni intregi inainte si dupa, cel mult MS_MAX; luna masurii nu intra in nicio parte, dar cazurile ei se spun;
//  - doar luni incheiate, cu zile-pacient introduse (regula 1.3: o luna fara date nu e 0); fara nicio luna introdusa in Statistici, lunile dintre
//    primul si ultimul caz IAAM;
//  - cazurile fara cele infirmate (iaamRateCases), in luna confirmarii, pe sectia de dobandire (cand e trecuta), ca in Statistici;
//  - o diferenta de un singur caz sau sub 10 % (la audit de un singur raspuns sau sub 2 puncte procentuale) nu e nici mai bine, nici mai rau;
//  - la audit se compara doua audituri de acelasi fel, din aceeasi sectie; auditul agregat al unui trimestru nu intra (msAudits);
//  - textul spune ce a urmat, niciodata ca masura e cauza; sub MS_FEW cazuri in total, spune si ca diferenta poate fi intamplatoare.
// Modelul (msModel) e pur: primeste inregistrarile si data de azi; paginile doar il scriu.
var MS_MAX=6,MS_FEW=10,MS_OTH=6;
// aud = auditurile care arata daca masura s-a aplicat (audit_type, primul cu doua audituri de comparat); f = substantiv feminin (infectie)
var MS_METRICS=[
  {k:'ssi',f:1,re:/^SSI-/,aud:['preoperator','hii_ssi'],ro:['Infectii de situs chirurgical','infectii de situs chirurgical','infectie de situs chirurgical'],en:['Surgical site infections','surgical site infections','surgical site infection']},
  {k:'cauti',f:1,dev:'dd_urinar',aud:['hii_itu'],ro:['Infectii urinare asociate sondei','infectii urinare asociate sondei','infectie urinara asociata sondei'],en:['Catheter-associated urinary tract infections','catheter-associated urinary tract infections','catheter-associated urinary tract infection']},
  {k:'clabsi',f:1,dev:'dd_cvc',aud:['hii_cvc'],ro:['Infectii pe cateter venos central','infectii pe cateter venos central','infectie pe cateter venos central'],en:['Central line-associated infections','central line-associated infections','central line-associated infection']},
  {k:'vap',f:1,dev:'dd_ventil',aud:['hii_iap'],ro:['Pneumonii asociate ventilatiei','pneumonii asociate ventilatiei','pneumonie asociata ventilatiei'],en:['Ventilator-associated pneumonia cases','ventilator-associated pneumonia cases','ventilator-associated pneumonia case']},
  {k:'cdi',f:1,re:/^GI-CDI$/,aud:['curatenie'],ro:['Infectii cu C. difficile','infectii cu C. difficile','infectie cu C. difficile'],en:['C. difficile infections','C. difficile infections','C. difficile infection']},
  {k:'gi',f:1,re:/^GI-(?!CDI$)/,aud:['precautiuni_izolare'],ro:['Infectii gastrointestinale, fara C. difficile','infectii gastrointestinale','infectie gastrointestinala'],en:['Gastrointestinal infections, without C. difficile','gastrointestinal infections','gastrointestinal infection']},
  {k:'mdr',f:0,mdr:1,aud:['precautiuni_izolare'],ro:['Cazuri cu germeni MDR','cazuri cu germeni MDR','caz cu germeni MDR'],en:['Cases with MDR organisms','cases with MDR organisms','case with MDR organisms']},
  {k:'all',f:0,aud:[],ro:['Toate cazurile IAAM','cazuri IAAM','caz IAAM'],en:['All HAI cases','HAI cases','HAI case']}
];
function msMetric(k){return MS_METRICS.find(function(m){return m.k===k})||null}
// tema -> ce s-ar putea urmari. Instruirea anuala obligatorie acopera totul, deci nu propune nimic. Ordinea conteaza: intai infectia numita in tema,
// apoi mainile, echipamentul, sterilizarea, deseurile si lenjeria, si abia la urma cuvantul „chirurgical” (masca, spalarea si instrumentarul tot asa se numesc). '' = tema recunoscuta care nu are ce urmari.
var MS_TOPICS=[
  [/clabsi|\bcvc\b|venos central|central (venous|line)|catheter-related blood/,'clabsi'],[/situs|\bssi\b|surgical site|\bplag(a|i|ii|ilor)\b|\bwounds?\b/,'ssi'],[/\bcauti\b|urinar|vezical/,'cauti'],
  [/clostridi|difficile|\bcdi\b|\bc\.? ?diff\b/,'cdi'],[/\bmdr\b|mrsa|\bvre\b|\bcre\b|\bcpe\b|carbapenemaz|carbapenemase|carbapenem-?\s?resist|rezisten\w* la carbapenem|klebsiella|acinetobacter|multi-?\s?rezisten|multi-?\s?drug/,'mdr'],
  [/\bvap\b|pneumoni.*\bventil|\bventil.*pneumoni|\bventilat(i|ul|ului|ilor|or)?\b|ventilati\w+ mecanic|mechanical ventilation/,'vap'],[/norovirus|rotavirus|gastroenterit|\bdiare(e|i)|diarrh/,'gi'],
  [/\bm[ai]ini|\bhand[- ]?(hygiene|wash|disinf|antisep|rub)|surgical hand/,'@igm'],[/echipament\w* (individual )?de protectie|\bepp\b|\bmasti(i|le|lor)?\b|\bmanusi|personal protective|\bppe\b|\b(surgical|face) mask|\bmasks\b|\bgloves?\b/,'@epp_ipc'],
  [/steriliz|sterilis|reproces\w* (instrument|endoscop|dispozitiv)|reprocessing of (surgical|medical|instrument|endoscop)/,'@sterilizare'],[/deseu|\bwaste/,'@deseuri'],[/lenjeri|\blinen/,'@circuit_lenjerie'],[/curateni\w* terminal|terminal cleaning/,'@curatenie'],
  [/\bizolar(?!\w* (tulpin|bacteri|germen|si identif))|precauti|isolation(?! (of|and) (the )?(bacteri|strain|organism|identif))|precaution/,'@precautiuni_izolare'],[/pneumoni/,''],[/preoperator|postoperator|campul\w* operator|pre-?operative|post-?operative|before surgery/,'ssi'],[/tegument|\bskin\b/,''],
[/curaten|dezinfec|cleaning|disinfec/,'@curatenie'],[/chirurgical|\bsurgical/,'ssi']
];
function _msAudCat(at){return activeIpcCats().find(function(c){return c.source_module==='audit'&&c.audit_type===at})||null}
function msSuggest(topic){
  var t=String(topic||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(!t.trim()||/\banual|\bannual/.test(t))return null;
  for(var i=0;i<MS_TOPICS.length;i++)if(MS_TOPICS[i][0].test(t)){
    var k=MS_TOPICS[i][1];if(k.charAt(0)!=='@')return k||null;
    var c=_msAudCat(k.slice(1));return c?'aud:'+c.id:null;
  }
  return null;
}
// ce urmareste o instruire: {k, auto}; null = nimic. Un audit de o categorie stearsa din Configurare nu mai are ce compara.
function msFollow(t){
  var k=t.follow||msSuggest(t.topic),auto=!t.follow;
  if(!k||k==='-')return null;
  if(k.indexOf('aud:')===0)return ipcCatById(k.slice(4))?{k:k,auto:auto}:null;
  return msMetric(k)?{k:k,auto:auto}:null;
}
function msLabel(k,isEN){return k.indexOf('aud:')===0?(isEN?'Audit: ':'Auditul: ')+_audCatName(k.slice(4)):msMetric(k)[isEN?'en':'ro'][0]}
// optiunile din dialogul instruirii; prima spune ce propune aplicatia pentru tema scrisa acum
function msFollowAuto(topic,isEN){var k=msSuggest(topic);return k?(isEN?'Suggested by the topic: ':'Propus dupa tema: ')+msLabel(k,isEN):(isEN?'Nothing suggested for this topic':'Nimic propus pentru tema asta')}
function msFollowOpts(t,isEN){
  var op=function(v,l){return '<option value="'+esc(v)+'"'+(v===(t.follow||'')?' selected':'')+'>'+esc(l)+'</option>'};
  var cats=_getAuditCats().filter(function(c){return c.audit_type!=='agregat'}),f=t.follow||'';
  // o categorie scoasa din folosinta ramane in lista cat timp e aleasa aici: altfel salvarea instruirii ar sterge alegerea
  var kept=f.indexOf('aud:')===0&&!cats.some(function(c){return 'aud:'+c.id===f})?op(f,_audCatName(f.slice(4))):'';
  return op('',msFollowAuto(t.topic,isEN))+op('-',isEN?'Do not follow anything':'Nu se urmareste nimic')+
    '<optgroup label="'+(isEN?'HAI cases, before and after':'Cazuri IAAM, inainte si dupa')+'">'+MS_METRICS.map(function(m){return op(m.k,m[isEN?'en':'ro'][0])}).join('')+'</optgroup>'+
    '<optgroup label="'+(isEN?'Compliance at an audit':'Conformitatea la un audit')+'">'+cats.map(function(c){return op('aud:'+c.id,_audCatName(c.id))}).join('')+kept+'</optgroup>';
}
function _msTopicInput(inp){var s=document.getElementById('f-tfollow');if(s&&s.options.length)s.options[0].textContent=msFollowAuto(inp.value,CFG.lang==='en')}

// ═══ MODELUL ═══
// luna ca numar intreg (an x 12 + luna), ca lunile sa se numere peste an
function _msMi(d){var m=/^(\d{4})-(\d{2})/.exec(String(d||''));return m?+m[1]*12+ +m[2]-1:null}
function _msCaseMi(r){var i=_msMi(r.date_confirmed);return i!=null?i:(+r.year&&+r.month?+r.year*12+ +r.month-1:null)}
function _msSec(r){return r.section_attribution||r.section||''}
// has(luna): luna e incheiata si are date. D = {iaam, audits, trainings, outbreaks, ha: inregistrarile hospital_activity, today}
function msHas(D){
  var H={},any=false,cur=_msMi(D.today);
  (D.ha||[]).forEach(function(h){(h.months||[]).forEach(function(m,k){
    if(m&&(_haEntered(m.omzile)||(m.sections||[]).some(function(s){return s&&_haEntered(s.omzile)}))){H[+h.year*12+k]=1;any=true}})});
  var out=function(f,ha){f.cur=cur;f.ha=ha;return f};
  if(any)return out(function(i){return i<cur&&!!H[i]},true);
  var c=iaamRateCases(D.iaam).map(_msCaseMi).filter(function(i){return i!=null}),lo=Math.min.apply(null,c),hi=Math.max.apply(null,c);
  return out(function(i){return c.length>0&&i<cur&&i>=lo&&i<=hi},false);
}
// short = de ce s-a oprit fereastra: 'time' (luna de dupa nu s-a incheiat), 'after' / 'before' (miss = luna fara date), '' = MS_MAX luni
function msWindow(date,has){
  var c=_msMi(date),n=0;while(n<MS_MAX&&has(c-n-1)&&has(c+n+1))n++;
  var why=n===MS_MAX?'':c+n+1>=has.cur?'time':!has(c+n+1)?'after':'before';
  return {c:c,n:n,b:[c-n,c-1],a:[c+1,c+n],short:why,miss:why==='after'?c+n+1:why==='before'?c-n-1:null,ha:has.ha};
}
function msCases(k,sec,iaam){
  var m=msMetric(k);
  return iaamRateCases(iaam).filter(function(r){
    if(_msCaseMi(r)==null||(sec&&_msSec(r)!==sec))return false;
    return m.re?m.re.test(iaamCatCode(r)):m.dev?iaamDeviceSiteOk(r,m.dev)&&iaamHasDevice(r,m.dev):m.mdr?!!r.mdr:true;
  });
}
function _msIn(L,w){return L.filter(function(r){var i=_msCaseMi(r);return i>=w[0]&&i<=w[1]})}
// zile-pacient pe lunile w (sectia sau tot spitalul); null cand lipseste vreo luna: fara numitor intreg nu e rata
function msDays(D,sec,w){
  var s=0;
  for(var i=w[0];i<=w[1];i++){
    var h=(D.ha||[]).find(function(x){return +x.year===Math.floor(i/12)}),m=h&&h.months&&h.months[i%12];
    var v=m?(sec?((m.sections||[]).find(function(q){return q.section_id===sec})||{}).omzile:m.omzile):null;
    if(!_haEntered(v))return null;s+=+v;
  }
  return s;
}
// mai bine / mai rau / la fel (near = aproape la fel, cu motivul: 'one' un singur caz, 'small' sub 10 %, 'rate' rata merge in alt sens decat cazurile)
function msVerdict(b,a,rb,ra){
  if(a===b)return {s:'eq'};
  var d=a-b,rel=rb!=null&&ra!=null?(rb>0?(ra-rb)/rb:1):(b>0?d/b:1);
  var near=rel*d<0?'rate':Math.abs(d)===1&&a+b<MS_FEW?'one':Math.abs(rel)<.1?'small':'';
  if(near)return {s:'eq',near:near};
  return {s:d<0?'ok':'al'};
}
// ── auditurile: sectiile unui audit; scorul (la igiena mainilor, doar al sectiei cerute); perechea inainte / dupa
// auditul de dotare tine sectiile in sections_data; agregatul unui trimestru e un calcul peste celelalte audituri, nu un audit (audit_type e id-ul categoriei)
function msAudits(L){return L.filter(function(a){return !a.matrix&&(ipcCatById(a.audit_type)||{}).audit_type!=='agregat'})}
function _msDot(a){return a.sections_data&&typeof a.sections_data==='object'&&!Array.isArray(a.sections_data)?a.sections_data:null}
function _msAudSecs(a){var d=_msDot(a);return Array.isArray(a.sections)?a.sections.map(function(s){return s&&s.id}).filter(Boolean).sort():d?Object.keys(d).filter(function(k){return dotareCount(_msOne(d,k),AUDIT_ITEMS.dotare_igiena).total}).sort():a.section?[a.section]:[]}
function _msOne(d,k){var o={};o[k]=d[k];return o}
function msScore(a,sec){
  if(sec&&Array.isArray(a.sections)){
    var s=a.sections.find(function(x){return x&&x.id===sec}),c=s&&Array.isArray(s.calups)?_igmCalcScore(s):null;
    return c&&c.tot>0?{c:c.da,n:c.tot,pct:c.da/c.tot*100}:null;
  }
  if(sec&&_msDot(a)){var t=dotareCount(_msOne(_msDot(a),sec),AUDIT_ITEMS.dotare_igiena);return t.total?{c:t.conform,n:t.total,pct:t.conform/t.total*100}:null}
  if(a.conform_items!=null&&+a.total_items>0)return {c:+a.conform_items,n:+a.total_items,pct:+a.conform_items/+a.total_items*100};
  var p=audPct(a);return p===null?null:{pct:p};   // niciun punct evaluat: 0 % salvat atunci nu e o conformitate
}
// primul audit de acelasi fel de dupa `date` (cel mult MS_MAX luni; fara limita la reaudit) care are si unul inainte, din aceleasi sectii
function msAuditPair(audits,cat,date,sec,today){
  var c=_msMi(date),L=audits.filter(function(a){return a.audit_type===cat&&a.date&&a.date<=today&&(!sec||_msAudSecs(a).indexOf(sec)>=0)&&msScore(a,sec)}).sort(function(x,y){return x.date<y.date?-1:x.date>y.date?1:0});
  var key=function(a){return sec&&(Array.isArray(a.sections)||_msDot(a))?sec:_msAudSecs(a).join('+')};
  var after=L.filter(function(a){return a.date>date&&_msMi(a.date)-c<=MS_MAX}),before=L.filter(function(a){return a.date<=date});
  for(var i=0;i<after.length;i++){var p=before.filter(function(a){return key(a)===key(after[i])}).pop();if(p)return _msPair(p,after[i],sec)}
  return null;
}
function _msPair(p,q,sec){
  // un singur raspuns nu decide nimic, ca un singur caz la infectii: cat trage unul din grila mai lunga, sau un singur punct neconform in plus ori in minus (1,2: si cand grila are un punct in plus)
  var P=msScore(p,sec),Q=msScore(q,sec),d=Math.abs(Q.pct-P.pct),one=P.n&&Q.n&&d<=100/(Math.abs((Q.n-Q.c)-(P.n-P.c))<=1?Math.min(P.n,Q.n)/1.2:Math.max(P.n,Q.n))+1e-9;
  return {p:p,q:q,P:P,Q:Q,sec:sec||'',v:d<1e-9?{s:'eq'}:d<2?{s:'eq',near:'small'}:one?{s:'eq',near:'one'}:{s:Q.pct>P.pct?'ok':'al'},items:_msItems(p,q)};
}
// punctele neconforme atunci, cu raspunsul de acum (ok / still / na = neaplicabil sau absent din grila noua), si cele neconforme noi
function _msItems(p,q){
  if(!Array.isArray(p.items)||!Array.isArray(q.items))return null;
  // doua puncte cu acelasi text se potrivesc in ordine: primul cu primul, al doilea cu al doilea
  var K=function(L){var n={};return L.map(function(x){var t=x.text_ro||'';n[t]=(n[t]||0)+1;return n[t]+'|'+t})},kp=K(p.items),kq=K(q.items),now={},was={};
  q.items.forEach(function(x,i){now[kq[i]]=x.result});p.items.forEach(function(x,i){was[kp[i]]=x.result});
  var old=[];p.items.forEach(function(x,i){if(x.result!=='NC')return;var r=now[kp[i]];old.push({it:x,s:r==='C'?'ok':r==='NC'?'still':'na'})});
  return {old:old,neu:q.items.filter(function(x,i){return x.result==='NC'&&was[kq[i]]!=='NC'})};
}
// ce s-a mai intamplat in sectiile S intre doua date: instruiri (si cele pentru tot spitalul), audituri, focare. S gol = tot spitalul: se arata ce a fost
// pentru tot spitalul si focarele, iar ce s-a facut doar pe unele sectii se numara (wt, wa). Cel mult MS_OTH: intai focarele, apoi ce tine doar de sectie,
// apoi ce a fost pentru tot spitalul; in fiecare grupa, cele mai apropiate de data masurii. sc = scorul auditului, la o sectie doar al ei.
function msOthers(D,S,d0,d1,skip,near){
  var R=[],wt=0,wa=0,all=!S.length,inR=function(d){return d&&d>=d0&&d<=d1&&d<=D.today},hit=function(ids){return ids.some(function(x){return S.indexOf(x)>=0})};
  D.trainings.forEach(function(t){if(skip[t.id]||!inR(t.date))return;if(all&&t.section)wt++;else if(!t.section||hit([t.section]))R.push({k:'t',d:t.date,r:t})});
  D.audits.forEach(function(a){
    if(skip[a.id]||!inR(a.date))return;var T=_msAudSecs(a);
    if(all&&T.length){wa++;return}
    if(!all&&!hit(T))return;
    var sc=S.length===1?msScore(a,S[0]):T.every(function(x){return S.indexOf(x)>=0})?msScore(a):null;
    if(sc||!(Array.isArray(a.sections)||_msDot(a)))R.push({k:'a',d:a.date,r:a,sc:sc});
  });
  D.outbreaks.forEach(function(f){if(inR(f.date_start)&&f.status!=='infirmat'&&(all||hit(f.sections||[])))R.push({k:'f',d:f.date_start,r:f})});
  var dist=function(o){return (o.k==='f'?0:!all&&o.k==='t'&&!o.r.section?2e6:1e6)+Math.abs(_tlDayN(o.d)-_tlDayN(near))},n=R.length;
  R=R.sort(function(a,b){return dist(a)-dist(b)}).slice(0,MS_OTH).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0});
  return {list:R,more:n-R.length,all:all,wt:wt,wa:wa};
}
function _msDay(i,last){return dateISO(new Date(Math.floor(i/12),i%12+(last?1:0),last?0:1))}
// key = 't:' + id (instruire) sau 'a:' + id (masurile unui audit); null = inregistrarea nu mai exista sau nu urmareste nimic
function msModel(key,D,has){
  var id=key.slice(2),r=(key.charAt(0)==='t'?D.trainings:D.audits).find(function(x){return String(x.id)===id});if(!r||!r.date)return null;
  has=has||msHas(D);
  if(key.charAt(0)==='a'){
    var K=_msAudSecs(r).join('+'),q=D.audits.filter(function(a){return a.audit_type===r.audit_type&&a.date>r.date&&a.date<=D.today&&_msAudSecs(a).join('+')===K&&msScore(a)}).sort(function(x,y){return x.date<y.date?-1:1})[0];
    var S=_msAudSecs(r),pr=q&&msScore(r)?_msPair(r,q,''):null;
    return Object.assign({key:key,kind:'a',r:r,date:r.date,sec:S.length===1?S[0]:'',secs:S,type:'audit',pair:pr,oth:pr?msOthers(D,S,r.date,q.date,_msSkip(r,q),r.date):null},pr?pr.v:{s:'nd',why:'noaudit'});
  }
  var f=msFollow(r);if(!f)return null;
  var sec=r.section||'',S=sec?[sec]:[],M={key:key,kind:'t',r:r,date:r.date,sec:sec,secs:S,k:f.k,auto:f.auto},W=msWindow(r.date,has);
  if(f.k.indexOf('aud:')===0){
    M.type='audit';M.pair=msAuditPair(D.audits,f.k.slice(4),r.date,sec,D.today);
    var P=M.pair;M.oth=msOthers(D,S,P?P.p.date:_msDay(W.c-MS_MAX),P?P.q.date:_msDay(W.c+MS_MAX,1),P?_msSkip(r,P.p,P.q):_msSkip(r),r.date);
    return Object.assign(M,P?P.v:{s:'nd',why:'noaudit'});
  }
  var L=msCases(f.k,sec,D.iaam),types=msMetric(f.k).aud;
  M.type='cases';M.W=W;M.cases=L;M.mid=_msIn(L,[W.c,W.c]);
  for(var i=0;i<types.length&&!M.pair;i++){var c=_msAudCat(types[i]);if(c)M.pair=msAuditPair(D.audits,c.id,r.date,sec,D.today)}
  var n=W.n||MS_MAX;M.oth=msOthers(D,S,_msDay(W.c-n),_msDay(W.c+n,1),M.pair?_msSkip(r,M.pair.p,M.pair.q):_msSkip(r),r.date);
  if(!W.n)return Object.assign(M,{s:'nd',why:W.short==='time'?'early':W.short});
  var B=_msIn(L,W.b),A=_msIn(L,W.a),ob=msDays(D,sec,W.b),oa=msDays(D,sec,W.a),rt=ob>0&&oa>0;
  Object.assign(M,{b:B.length,a:A.length,ob:ob,oa:oa,rb:rt?B.length/ob*1000:null,ra:rt?A.length/oa*1000:null,few:A.length+B.length<MS_FEW});
  // cele mai multe luni la rand fara caz, dupa masura; focarul din care vin cel putin jumatate din cazurile de dupa
  var run=null,s=null;for(var x=W.a[0];x<=W.a[1]+1;x++){var z=x<=W.a[1]&&!_msIn(L,[x,x]).length;if(z&&s==null)s=x;if(!z&&s!=null){if(!run||x-s>run[1]-run[0]+1)run=[s,x-1];s=null}}
  M.run=run&&run[1]>run[0]?run:null;
  D.outbreaks.forEach(function(o){var k=A.filter(function(c){return (o.case_ids||[]).indexOf(c.id)>=0}).length;if(k>=2&&k*2>=A.length&&(!M.out||k>M.out.n))M.out={n:k,f:o}});
  return Object.assign(M,msVerdict(M.b,M.a,M.rb,M.ra));
}
function _msSkip(){var o={};[].slice.call(arguments).forEach(function(r){o[r.id]=1});return o}
// Lista unui an: masurile luate in anul acela si cele mai vechi ale caror luni de dupa (sau reaudit) ajung in el. Un audit intra cu masurile scrise in
// el, dupa ce s-a facut si reauditul; cele fara reaudit, cele fara niciun punct evaluat si instruirile fara nimic de urmarit se numara doar.
function msList(D,y){
  var has=msHas(D),R=[],unset=0,wait=0,nosc=0,yr=function(d){return +String(d).slice(0,4)};
  D.trainings.forEach(function(t){
    if(!t.date||t.date>D.today||yr(t.date)>y)return;var own=yr(t.date)===y,M=msModel('t:'+t.id,D,has);
    if(!M){if(own&&t.follow!=='-')unset++;return}
    var to=M.type==='cases'?(M.W.n?Math.floor(M.W.a[1]/12):0):(M.pair?yr(M.pair.q.date):0);
    if(own||to>=y&&M.s!=='nd')R.push(M);
  });
  D.audits.forEach(function(a){
    if(!a.date||a.date>D.today||yr(a.date)>y||typeof a.measures!=='string'||!a.measures.trim())return;if(!msScore(a)){if(yr(a.date)===y)nosc++;return}var M=msModel('a:'+a.id,D,has);
    if(!M||!M.pair){if(yr(a.date)===y)wait++;return}
    if(yr(a.date)===y||yr(M.pair.q.date)===y)R.push(M);
  });
  R.sort(function(a,b){return (a.s==='nd')-(b.s==='nd')||(a.date<b.date?1:a.date>b.date?-1:0)});
  return {rows:R,unset:unset,wait:wait,nosc:nosc};
}
async function msData(){return {iaam:await ga('iaam'),audits:msAudits(await ga('audits')),trainings:await ga('trainings'),outbreaks:await ga('outbreaks'),ha:await ga('hospital_activity'),today:todayISO()}}

// ═══ TEXTELE ═══
function _msMon(i,isEN){var m=T('months_full')[i%12];return isEN?m:m.toLowerCase()}
function _msMonths(n,E){return E?n+(n===1?' month':' months'):roNum(n,'luni','luna')}
// „2 infectii de situs chirurgical”, „nicio infectie …”
function msCount(k,n,E){var m=msMetric(k),w=m[E?'en':'ro'];return n===0?(E?'no '+w[1]:(m.f?'nicio ':'niciun ')+w[2]):E?n+' '+(n===1?w[2]:w[1]):roNum(n,w[1],w[2])}
function _msN(n,E,sg,pl){return E?(n===1?sg[1]:n+' '+pl[1]):(n===1?sg[0]:roNum(n,pl[0],pl[0]))}
function _msPct(S){return stPct(S.pct,100)}
function _msArr(a,b){return a+'<span class="ms-ar">→</span>'+b}
function _msVLabel(M,E){
  return M.s==='ok'?(E?'Better':'Mai bine'):M.s==='al'?(E?'Worse':'Mai rau'):M.s==='eq'?(M.near?(E?'About the same':'Aproape la fel'):(E?'The same':'La fel'))
    :M.why==='early'?(E?'Too early':'Prea devreme'):(E?'No comparison yet':'Fara comparatie');
}
function _msTitle(M,E){return M.kind==='t'?(M.r.topic||'—'):(E?'Measures after the audit: ':'Masurile de dupa audit: ')+_audCatName(M.r.audit_type)}
function _msSecNames(S,E){return S.length>3?S.slice(0,2).map(rSec).join(', ')+(E?' and '+(S.length-2)+' more wards':' si inca '+roNum(S.length-2,'sectii')):S.map(function(x){return rSec(x)}).join(', ')}
function _msWhere(M,E){return M.secs.length?_msSecNames(M.secs,E):(E?'the whole hospital':'tot spitalul')}
// luna lipsa care a oprit fereastra: „martie 2026 nu are zile-pacient introduse in Statistici Spital”
function _msMiss(W,E,link){
  var m=_msMon(W.miss,E)+' '+Math.floor(W.miss/12),st=E?'Hospital Statistics':'Statistici Spital';if(!W.ha)return E?m+' has no data':m+' nu are date';
  return m+(E?' has no patient-days entered in ':' nu are zile-pacient introduse in ')+(link?stA("nav('statistici')",st):st);
}
function _msShort(W,E){
  return (E?'Each part has '+_msMonths(W.n,E)+', not '+MS_MAX+': ':'Fiecare parte are '+_msMonths(W.n,E)+', nu '+MS_MAX+': ')+(W.short==='time'?(E?'no more months have ended since the training':W.n===1?'doar una s-a incheiat de la instruire':'atatea luni s-au incheiat de la instruire'):_msMiss(W,E,true))+'.';
}
// de ce „aproape la fel”, cand cifrele nu sunt egale
function _msNear(M,E){
  if(M.near==='rate')return E?'The number of cases and the rate went in different directions, because the patient-days changed too, so this counts as neither better nor worse. ':'Numarul de cazuri si rata au mers in sensuri diferite, pentru ca s-au schimbat si zilele-pacient, deci nu se socoteste nici mai bine, nici mai rau. ';
  if(M.near==='one')return M.type==='cases'?(E?'The difference is a single case, so it may also be chance. ':'Diferenta e de un singur caz, deci poate fi si intamplatoare. '):(E?'The difference is about one answer, so this counts as neither better nor worse. ':'Diferenta e cat un singur raspuns, deci nu se socoteste nici mai bine, nici mai rau. ');
  return M.few&&M.a!==M.b?(E?'There are few cases, so the difference may also be chance. ':'Sunt putine cazuri, deci diferenta poate fi si intamplatoare. '):'';
}
function _msCause(E){return E?'This shows what followed the measure, not that the measure was the cause.':'Aici se vede ce a urmat dupa masura, nu ca masura e cauza.'}
// la infectiile de situs chirurgical si la cele de dispozitiv, indicatorul ECDC are alt numitor (operatii, zile-dispozitiv), deci rata de aici se numeste ce e
function _msRateNote(k,E){
  return k==='ssi'?(E?'The rate per 1000 patient-days only serves this comparison: the ECDC indicator is per 100 operations, and the number of operations is not in the application.':'Rata la 1000 zile-pacient foloseste doar la comparatia de aici: indicatorul ECDC se calculeaza la 100 de operatii, iar numarul de operatii nu este in aplicatie.')
    :(E?'The rate per 1000 patient-days only serves this comparison: the ECDC indicator is per 1000 device-days and is on Hospital Statistics.':'Rata la 1000 zile-pacient foloseste doar la comparatia de aici: indicatorul ECDC se calculeaza la 1000 zile-dispozitiv si este in Statistici Spital.');
}
// „a urcat de la 86,4% la 95,5%”
function _msMove(P,E){
  var a=_msPct(P.P),b=stW(P.v.s==='ok'?'ok':P.v.s==='al'?'al':'b',_msPct(P.Q));
  return P.v.s==='eq'&&Math.abs(P.Q.pct-P.P.pct)<2?(E?'stayed about the same: '+a+', then '+b:'a ramas cam la fel: '+a+', apoi '+b):P.Q.pct>P.P.pct?(E?'rose from ':'a urcat de la ')+a+(E?' to ':' la ')+b:(E?'fell from ':'a scazut de la ')+a+(E?' to ':' la ')+b;
}
function _msWhen(M,E){
  var r=M.r,tp=esc(r.topic||'—'),np=Array.isArray(r.participants)?r.participants.length:(+r.participants||0);
  return (E?'On ':'Pe ')+'<b>'+esc(fmtDate(M.date))+'</b>'+(E?' the training ':' s-a tinut instruirea ')+(E?'“'+tp+'” was held':'„'+tp+'”')+(M.sec?(E?' in ':', la ')+'<b>'+esc(rSec(M.sec))+'</b>':(E?' for the whole hospital':', pentru tot spitalul'))+
    (np?(E?', with '+np+(np===1?' participant':' participants'):', cu '+roNum(np,'participanti','participant')):'')+'.';
}
function msStoryBox(M,E){
  var P=M.pair,at=E?'At the audit':'La audit',title,ps=[],figs=[];
  if(M.type==='cases'){
    var g=msMetric(M.k),W=M.W;
    if(!W.n)title=M.why==='early'?(E?'It is still too early to see what followed the training':'E inca prea devreme ca sa se vada ce a urmat dupa instruire'):(E?'There is nothing to compare: ':'Nu e cu ce compara: ')+_msMiss(W,E);
    else title=(E?'After the training, ':'Dupa instruire, ')+stW(M.s==='ok'?'ok':M.s==='al'?'al':'b',msCount(M.k,M.a,E))+(E?' in ':' in ')+_msMonths(W.n,E)+'. '+
      (E?'Before it there '+(M.b===0?'were none':M.b===1?'was one':'were '+M.b)+', over as many months.':'Inainte '+(M.b===0?'nu a fost '+(g.f?'niciuna':'niciunul'):M.b===1?'a fost '+(g.f?'una':'unul'):'au fost '+M.b)+', in tot atatea luni.');
    ps.push(_msWhen(M,E)+(M.why==='early'?(E?' A comparison needs at least one whole month after it.':' Pentru comparatie trebuie cel putin o luna intreaga dupa ea.'):M.s==='nd'?(E?' A comparison needs at least one whole month with data on each side.':' Pentru comparatie trebuie cel putin o luna intreaga cu date de fiecare parte.')+(W.ha?(E?' The patient-days are entered in ':' Zilele-pacient se introduc in ')+stA("nav('statistici')",E?'Hospital Statistics':'Statistici Spital')+'.':''):''));
    var run=M.run&&M.s!=='al'&&M.a>0?(E?'From '+_msMon(M.run[0],E)+' to '+_msMon(M.run[1],E)+' there was '+stW('ok','no case')+', '+_msMonths(M.run[1]-M.run[0]+1,E)+' in a row. ':'Din '+_msMon(M.run[0],E)+' pana in '+_msMon(M.run[1],E)+' nu a fost '+stW('ok','niciun caz')+', '+_msMonths(M.run[1]-M.run[0]+1,E)+' la rand. '):'';
    ps.push(run+(P?at+(E?', “':', „')+esc(_audCatName(P.p.audit_type))+'” '+_msMove(P,E)+'.':''));
    if(M.out)ps.push((M.out.n===M.a?(E?(M.a===2?'Both':'All '+M.a)+' cases after the training are':'Toate cele '+roNum(M.a,'cazuri')+' de dupa instruire sunt'):(E?M.out.n+' of the '+M.a+' cases after the training are':M.out.n+' din cele '+roNum(M.a,'cazuri')+' de dupa instruire sunt'))+
      (E?' from the outbreak opened on ':' din focarul deschis pe ')+'<b>'+esc(fmtDate(M.out.f.date_start))+'</b>.');
    if(W.n&&W.short)ps.push(_msShort(W,E));
    if(W.n)ps.push('<span class="ac-st-m">'+_msNear(M,E)+_msCause(E)+(M.rb!=null&&(M.k==='ssi'||g.dev)?' '+_msRateNote(M.k,E):'')+'</span>');
    if(W.n)figs.push({v:_msArr(M.b,M.a),l:msMetric(M.k)[E?'en':'ro'][1],sub:E?_msMonths(W.n,E)+' before and after':_msMonths(W.n,E)+' inainte si dupa'},
      {v:M.rb!=null?_msArr(fnd(M.rb,2),fnd(M.ra,2)):nd(),l:E?'per 1000 patient-days':'la 1000 zile-pacient',sub:M.rb!=null?fn(M.ob)+(E?' and ':' si ')+fn(M.oa)+(E?' patient-days':' zile-pacient'):(E?'patient-days not entered for all months':'zile-pacient neintroduse pe toate lunile')});
  }else{
    if(!P)title=E?'No comparison yet: an audit of the same kind is needed before and after':'Inca nu e cu ce compara: trebuie un audit de acelasi fel inainte si unul dupa';
    else title=(E?'After the ':'Dupa ')+(M.kind==='t'?(E?'training, “':'instruire, „'):(E?'measures, “':'masuri, „'))+esc(_audCatName(P.p.audit_type))+'” '+_msMove(P,E);
    if(M.kind==='t'){ps.push(_msWhen(M,E));if(P&&!M.sec)ps.push((E?'Both audits were in ':'Ambele audituri au fost la ')+'<b>'+esc(_msSecNames(_msAudSecs(P.q),E)||(E?'the whole hospital':'nivelul spitalului'))+'</b>.')}
    else{
      var rs=String(M.r.measures||'').trim();
      ps.push((E?'At the audit of ':'La auditul din ')+'<b>'+esc(fmtDate(M.date))+'</b>'+(M.secs.length?(E?' in ':', la ')+'<b>'+esc(_msSecNames(M.secs,E))+'</b>':'')+(P&&P.P.n?', '+(E?P.P.c+' of '+P.P.n+(P.P.n===1?' point':' points')+(P.P.c===1||P.P.n===1?' was':' were')+' compliant':P.P.c+' din '+roNum(P.P.n,'puncte','punct')+(P.P.c===1||P.P.n===1?' a fost conform':' au fost conforme')):'')+'.'+(rs?(E?' Measures decided: ':' Masurile hotarate: ')+esc(rs.replace(/[.\s]+$/,''))+'.':''));
    }
    if(P&&P.items&&P.items.old.length){var k=P.items.old.filter(function(x){return x.s==='ok'}).length;ps.push((E?(P.items.old.length===1?'Of the one non-compliant point found then, ':'Of the '+P.items.old.length+' non-compliant points found then, '):'Din '+roNum(P.items.old.length,'puncte neconforme','punct neconform')+' de atunci, ')+stW(k?'ok':'b',E?k+(k===1?' is':' are')+' now compliant':k+(k===1?' e conform':' sunt conforme')+' acum')+
      (P.items.neu.length?(E?'; '+P.items.neu.length+(P.items.neu.length===1?' new one appeared':' new ones appeared'):'; '+(P.items.neu.length===1?'a aparut unul nou':'au aparut '+P.items.neu.length+' noi')):'')+'.')}
    if(P)ps.push('<span class="ac-st-m">'+_msNear(M,E)+_msCause(E)+'</span>');
  }
  if(P)figs.push({v:_msArr(_msPct(P.P),_msPct(P.Q)),l:E?'compliance at the audit':'conformitatea la audit',sub:esc(fmtDate(P.p.date))+(E?' and ':' si ')+esc(fmtDate(P.q.date))});
  if(M.type==='audit'&&P){
    if(P.P.n&&P.Q.n)figs.push({v:_msArr(P.P.c,P.Q.c),l:E?'compliant answers':'raspunsuri conforme',sub:E?'of '+P.P.n+' and '+P.Q.n:'din '+P.P.n+' si '+P.Q.n});
    var dz=_tlDayN(P.q.date)-_tlDayN(M.date);figs.push({v:dz,l:E?(dz===1?'day until the next audit':'days until the next audit'):(dz===1?'zi pana la auditul urmator':'zile pana la auditul urmator')});
  }
  if(M.kind==='t'){
    var st=_instrTestStats(Array.isArray(M.r.participants)?M.r.participants:[],M.r.test_pass);
    if(st.pct!=null)figs.push({v:st.promovati+(E?' of ':' din ')+st.testati,l:E?'passed the test':'au promovat testul',sub:E?'at the training':'la instruire'});
  }
  return stBox({title:title,paras:ps,figs:figs.slice(0,4)});
}

// ═══ POVESTEA UNEI MASURI ═══
var _msChart=null;   // modelul graficului de pe pagina, pentru derulare
// Un patrat = un caz, pe luni: jumatatea gri inainte, cea albastra dupa, linia masurii la ziua ei. Orizontal in procente, vertical in px.
function msChartHTML(M,E){
  var W=M.W,N=2*W.n+1,s0=W.b[0],g=msMetric(M.k),X=function(v){return (v/N*100).toFixed(3)+'%'};
  var px=function(d){var i=_msMi(d);return i-s0+(+d.slice(8,10)-.5)/new Date(Math.floor(i/12),i%12+1,0).getDate()};
  var L=M.cases.filter(function(r){var i=_msCaseMi(r)-s0;return i>=0&&i<N}).sort(function(a,b){return String(a.date_confirmed)<String(b.date_confirmed)?-1:1}),by={};
  L.forEach(function(r){var i=_msCaseMi(r)-s0;by[i]=(by[i]||0)+1});
  var mx=Math.max.apply(null,Object.keys(by).map(function(k){return by[k]}).concat([1])),bh=Math.max(5,Math.min(34,Math.floor(150/mx)-3)),base=Math.max(112,mx*(bh+3)+8),k={},sq='',ax='',oth='';
  L.forEach(function(r){var i=_msCaseMi(r)-s0;k[i]=(k[i]||0)+1;
    sq+='<svg class="ms-sq" data-c="'+i+'" x="'+X(i)+'" y="'+(base-3-k[i]*(bh+3))+'" width="'+X(1)+'" height="'+bh+'"><title>'+esc(iaamCodeShow(iaamCatCode(r))+', '+rSec(_msSec(r))+(E?', confirmed ':', confirmat ')+fmtDate(r.date_confirmed))+'</title>'+
      '<rect class="'+(i<W.n?'ms-kb':i>W.n?'ms-ka':'ms-km')+'" x="14%" y="1" width="72%" height="'+(bh-2)+'" rx="'+Math.min(6,bh/3)+'"/></svg>'});
  for(var c=0;c<N;c++){var m=(s0+c)%12,mn=MO[m];ax+='<text class="ms-mo" x="'+X(c+.5)+'" y="'+(base+22)+'">'+(E?mn:mn.toLowerCase())+'</text>';
    if(c===0||m===0)ax+='<text class="ms-yr" x="'+X(c+.5)+'" y="'+(base+40)+'">'+Math.floor((s0+c)/12)+'</text>'}
  M.oth.list.forEach(function(o){var p=px(o.d);if(p<0||p>N)return;oth+='<svg class="ms-ot" data-c="'+Math.floor(p)+'" x="'+X(p)+'" y="'+base+'" width="1" height="1"><title>'+esc(fmtDate(o.d)+': '+_msOthText(o,E))+'</title><rect class="ms-dia" x="-5" y="-5" width="10" height="10" transform="rotate(45)"/></svg>'});
  var tx=px(M.date),mid=M.mid.length,bf=M.mid.filter(function(r){return r.date_confirmed&&r.date_confirmed<M.date}).length,mon=_msMon(W.c,E),dd=+M.date.slice(8,10);
  _msChart={M:M,N:N,s0:s0,L:L,tx:tx};
  var cap=E?mon:mon.charAt(0).toUpperCase()+mon.slice(1);
  return '<div class="ms-p"><h3>'+esc(g[E?'en':'ro'][0])+', '+esc(_msWhere(M,E))+'</h3><p class="ms-sub">'+(E?'One square is one case, in the month it was confirmed.':'Un patrat este un caz, in luna confirmarii.')+'</p>'+
    '<div class="ms-w"><div class="ms-hd" id="ms-hd"><div class="ms-hb"><b id="ms-b">'+M.b+'</b><span>'+(E?(W.n===1?'in the month before':'in the '+_msMonths(W.n,E)+' before'):W.n===1?'in luna dinainte':'in cele '+_msMonths(W.n,E)+' dinainte')+'</span></div><div></div>'+
    '<div class="ms-ha"><b id="ms-a">'+M.a+'</b><span>'+(E?(W.n===1?'in the month after':'in the '+_msMonths(W.n,E)+' after'):W.n===1?'in luna de dupa':'in cele '+_msMonths(W.n,E)+' de dupa')+'</span></div></div>'+
    '<svg class="ms-svg" height="'+(base+46)+'" role="img" aria-label="'+esc((E?'Before: ':'Inainte: ')+M.b+(E?', after: ':', dupa: ')+M.a)+'"><rect class="ms-bgb" x="0" y="0" width="'+X(W.n)+'" height="'+base+'"/><rect class="ms-bga" x="'+X(W.n+1)+'" y="0" width="'+X(W.n)+'" height="'+base+'"/>'+
    '<line class="ms-ax" x1="0" x2="100%" y1="'+base+'" y2="'+base+'"/>'+sq+'<g class="ms-ev"><line x1="'+X(tx)+'" x2="'+X(tx)+'" y1="-60" y2="'+base+'"/></g>'+oth+ax+'</svg>'+
    '<div class="ms-pill" id="ms-pill">'+ico('users')+'<span>'+dd+' '+mon+(E?': training':': instruire')+'</span></div></div><div id="ms-play"></div>'+
    '<p class="ms-n">'+(mid?'<i></i>':'')+(E?cap+', the month of the training, is in neither part'+(mid?': '+mid+(mid===1?' case':' cases')+(M.mid.every(function(r){return r.date_confirmed})?', '+bf+' before the training and '+(mid-bf)+' after':'')+'.':'; it had no case.')
      :cap+', luna instruirii, nu intra in nicio parte'+(mid?': '+roNum(mid,'cazuri','caz')+(M.mid.every(function(r){return r.date_confirmed})?', '+bf+' inainte de instruire si '+(mid-bf)+' dupa':'')+'.':'; nu a avut niciun caz.'))+
      (oth?'<br><i class="ms-nd"></i>'+(E?'Other things done in the same period.':'Ce s-a mai facut in aceeasi perioada.'):'')+'</p></div>';
}
function _msOthText(o,E){
  if(o.k==='t')return (E?'Training: ':'Instruire: ')+(o.r.topic||'—')+(o.r.section?'':(E?' (the whole hospital)':' (tot spitalul)'));
  if(o.k==='f')return (E?'Outbreak: ':'Focar: ')+(o.r.pathogen||(E?'organism not stated':'germen netrecut'));
  var s=o.sc;return 'Audit: '+_audCatName(o.r.audit_type)+(s?', '+fnd(s.pct,Math.round(s.pct*10)%10?1:0)+'%':'');
}
function _msLi(c,i,t,s){return '<div class="ms-li '+c+'"><span class="ms-i">'+ico(i,'solo')+'</span><span class="ms-t">'+t+(s?'<small>'+s+'</small>':'')+'</span></div>'}
function _msAudHTML(M,E){
  var P=M.pair,I=P.items,row=function(a,S,c){return '<div class="ms-bar"><span>'+esc(fmtDate(a.date))+'</span>'+chBar([{n:S.pct,c:c}],100,null,14)+'<span><b>'+_msPct(S)+'</b>'+(S.n?' <small>'+S.c+(E?' of ':' din ')+S.n+'</small>':'')+'</span></div>'};
  var y0=fmtDate(P.p.date),k=I?I.old.filter(function(x){return x.s==='ok'}).length:0;
  var h='<div class="ms-p"><h3>'+(E?'The audit “':'Auditul „')+esc(_audCatName(P.p.audit_type))+'”'+(I&&I.old.length?(E?': '+k+' of '+I.old.length+(I.old.length===1?' problem solved':' problems solved'):': '+k+' din '+roNum(I.old.length,'probleme rezolvate','problema rezolvata')):'')+'</h3>'+
    row(P.p,P.P,'past')+row(P.q,P.Q,'neutral');
  if(I){
    var ord={ok:0,still:1,na:2};
    h+=I.old.slice().sort(function(a,b){return ord[a.s]-ord[b.s]}).map(function(x){return _msLi(x.s==='ok'?'ms-ok':x.s==='still'?'ms-wn':'ms-nd2',x.s==='ok'?'circle-check':x.s==='still'?'triangle-alert':'circle-help',esc(_audItemText(x.it,E)),
      (E?'non-compliant on ':'neconform pe ')+esc(y0)+(x.s==='ok'?(E?', compliant now':', conform acum'):x.s==='still'?(E?', still non-compliant':', tot neconform'):(E?', not assessed at the second audit':', neevaluat la al doilea audit')))}).join('')+
      I.neu.map(function(x){return _msLi('ms-wn','triangle-alert',esc(_audItemText(x,E)),E?'newly non-compliant':'neconform nou')}).join('');
  }else if(M.sec&&Array.isArray(P.p.sections))h+='<p class="ms-sub">'+(E?'Only the observations made in ':'Doar observatiile facute la ')+esc(rSec(M.sec))+'.</p>';
  return h+'</div>';
}
function _msOthHTML(M,E){
  var O=M.oth;if(!O)return '';
  var L=[];if(O.wt)L.push(E?O.wt+(O.wt===1?' training':' trainings'):roNum(O.wt,'instruiri','instruire'));if(O.wa)L.push(E?O.wa+(O.wa===1?' audit':' audits'):roNum(O.wa,'audituri','audit'));
  return '<div class="ms-p"><h3>'+(E?'What else happened '+(O.all?'in the hospital':'there')+' in the same period':'Ce s-a mai intamplat '+(O.all?'in spital':'acolo')+' in aceeasi perioada')+'</h3>'+
    (O.list.length?(M.s==='nd'?'':'<p class="ms-sub">'+(E?'These too may have had a part in what followed.':'Si acestea pot avea partea lor in ce a urmat.')+'</p>')+O.list.map(function(o){return _msLi('ms-nd2',o.k==='t'?'users':o.k==='f'?'triangle-alert':'clipboard-check',esc(_msOthText(o,E)),esc(fmtDate(o.d)))}).join('')+
      (O.more?'<p class="ms-sub">'+(E?'and '+O.more+' more in the same period':'si inca '+O.more+', in aceeasi perioada')+'</p>':'')
      :'<p class="ms-sub">'+(L.length?(E?'No outbreak and nothing done for the whole hospital.':'Niciun focar si nimic facut pentru tot spitalul.'):(E?'No other training, audit or outbreak recorded.':'Nicio alta instruire, niciun audit si niciun focar inregistrat.'))+'</p>')+
    (L.length?'<p class="ms-sub">'+(E?'Done in the wards: '+L.join(' and ')+'.':(O.wt+O.wa===1?'Pe sectii s-a mai facut ':'Pe sectii s-au mai facut ')+L.join(' si ')+'.')+'</p>':'')+'</div>';
}
function msStoryHTML(M,E){
  _msChart=null;
  var h='<button type="button" class="btn bo bsm ms-back" onclick="_msGo(\'\')">'+ico('chevron-left')+(E?'All measures':'Toate masurile')+'</button>'+msStoryBox(M,E);
  if(M.kind==='t')h+='<p class="ms-fol">'+(E?'Followed: ':'Se urmareste: ')+'<b>'+esc(msLabel(M.k,E))+'</b>'+(M.auto?(E?' (suggested by the topic)':' (propus dupa tema)'):'')+'. <a href="#" onclick="event.preventDefault();editTraining('+_jsArg(M.r.id)+')">'+(E?'Change':'Schimba')+'</a></p>';
  if(M.type==='cases'&&M.W.n)h+=msChartHTML(M,E);
  return h+'<div class="ms-2">'+(M.pair?_msAudHTML(M,E):'')+_msOthHTML(M,E)+'</div>';
}
// dupa ce pagina e scrisa: linia de timp si pozitiile calculate
function msMount(root){
  var C=_msChart,box=root.querySelector('#ms-play');if(!C||!box)return;
  var M=C.M,W=M.W,E=CFG.lang==='en',B=root.querySelector('#ms-b'),A=root.querySelector('#ms-a'),pill=root.querySelector('#ms-pill'),q=function(s){return [].slice.call(root.querySelectorAll(s))};
  root.querySelector('#ms-hd').style.gridTemplateColumns=W.n+'fr 1fr '+W.n+'fr';pill.style.left=(C.tx/C.N*100).toFixed(2)+'%';
  var n=function(w,i){return C.L.filter(function(r){var x=_msCaseMi(r);return x>=w[0]&&x<=w[1]&&x-C.s0<=i}).length};
  playMount(box,{n:C.N,ms:Math.max(3500,C.N*550),label:function(i){var x=C.s0+i,m=_msMon(x,E);return '<strong>'+m+' '+Math.floor(x/12)+'</strong>'+(i===W.n?(E?' · month of the training':' · luna instruirii'):'')},draw:function(i){
    q('.ms-sq,.ms-ot').forEach(function(e){e.classList.toggle('ms-off',+e.dataset.c>i)});
    q('.ms-ev,.ms-pill').forEach(function(e){e.classList.toggle('ms-off',i<W.n)});
    B.textContent=n(W.b,i);A.textContent=i>W.n?n(W.a,i):'–';
  }});
}

// ═══ LISTA ═══
var _msOpen='',_msFilter='',_msKeep=false;
function _msGo(k){_msOpen=k;render().then(function(){var m=document.getElementById('app-mn');if(m)m.scrollTop=0;window.scrollTo(0,0)})}
function _msSetFilter(f){_msFilter=f;render()}
// din alta pagina (randul unei instruiri) direct in povestea ei; orice alta intrare pe Obiective (meniul, dashboard-ul) deschide Monitorizarea, ca inainte
function msFrom(key){_objMode='masuri';_msOpen=key;_msKeep=true;nav('obiective')}
function _msOnNav(){if(_msKeep){_msKeep=false;return}_msOpen='';_msFilter='';if(_objMode==='masuri')_objMode='monitor'}
function _msRow(M,E){
  var V={ok:['circle-check','ms-ok'],al:['triangle-alert','ms-al'],eq:['arrow-right','ms-eq'],nd:['hourglass','ms-eq']}[M.s],P=M.pair,cs=M.type==='cases';
  var mx=cs?Math.max(M.b||0,M.a||0,4):100,bar=function(l,v,t,c){return '<span class="ms-l"><span>'+l+'</span>'+chBar([{n:v,c:c}],mx,null,9)+'<b>'+t+'</b></span>'};
  var one=function(n){return E?n+(n===1?' case':' cases'):roNum(n,'cazuri','caz')};
  var what=cs?msMetric(M.k)[E?'en':'ro'][0]:(E?'Compliance at the audit':'Conformitatea la audit')+(M.kind==='t'?': '+_audCatName(M.k.slice(4)):''),bars='';
  if(M.s!=='nd')bars=cs?bar(E?'before':'inainte',M.b,one(M.b),'past')+bar(E?'after':'dupa',M.a,one(M.a),'neutral'):bar(E?'before':'inainte',P.P.pct,_msPct(P.P),'past')+bar(E?'after':'dupa',P.Q.pct,_msPct(P.Q),'neutral');
  var note=M.s==='nd'?(M.why==='early'?(E?'no whole month after it yet':'nicio luna intreaga dupa ea'):M.why!=='noaudit'?_msMiss(M.W,E):(E?'needs an audit before and one after':'trebuie un audit inainte si unul dupa'))
    :cs?(E?_msMonths(M.W.n,E)+' before and after':_msMonths(M.W.n,E)+' inainte si dupa')+(M.few&&M.a!==M.b?(E?', few cases':', putine cazuri'):''):(E?'audit of ':'auditul din ')+fmtDate(P.q.date)+(M.secs.length?'':', '+(_msSecNames(_msAudSecs(P.q),E)||(E?'the whole hospital':'tot spitalul')))+(M.near==='one'?(E?', about one answer apart':', diferenta de un raspuns'):'');
  return '<button type="button" class="ms-row" onclick="_msGo('+_jsArg(M.key)+')"><span class="ms-ic">'+ico(M.kind==='t'?'users':'clipboard-check','solo')+'</span><span class="ms-h"><b>'+esc(_msTitle(M,E))+'</b><small>'+(M.kind==='t'?(E?'Training':'Instruire'):'Audit')+' · '+esc(_msWhere(M,E))+' · '+esc(fmtDate(M.date))+'</small></span>'+
    '<span class="ms-c"><span class="ms-cw">'+esc(what)+'</span>'+bars+'</span><span class="ms-v '+V[1]+'">'+ico(V[0],'solo')+'<span>'+_msVLabel(M,E)+'<small>'+esc(note)+'</small></span></span>'+ico('chevron-right','solo')+'</button>';
}
function msListBox(L,y,E){
  var R=L.rows,c=function(s){return R.filter(function(r){return r.s===s}).length},ok=c('ok'),al=c('al'),eq=c('eq'),nd_=c('nd'),cmp=ok+al+eq,ps=[],title;
  if(!cmp)title=E?'Measures in '+y+': nothing to compare yet':'Masurile din '+y+': inca nu e nimic de comparat';
  else{
    var n_=E?cmp+(cmp===1?' measure':' measures'):roNum(cmp,'masuri','masura'),wr=stW('al',E?'they are worse':'merg mai rau');
    title=ok?(E?'After '+ok+' of '+n_+' ':'Dupa '+ok+' din '+n_+' ')+stW('ok',E?'things are better':'lucrurile merg mai bine')+(al?(E?', after '+al+' ':', dupa '+(al===1?'una':al)+' ')+wr:'')
      :al?(E?'After '+al+' of '+n_+' ':'Dupa '+al+' din '+n_+' ')+stW('al',E?'things are worse':'lucrurile merg mai rau')
      :(E?'After '+n_+', things are about the same':'Dupa '+n_+', lucrurile sunt cam la fel');
  }
  var w=R.filter(function(r){return r.s==='al'})[0];
  if(w)ps.push((E?'To look at again: ':'De revazut: ')+stA('_msGo('+_jsArg(w.key)+')',esc(_msTitle(w,E)))+', '+esc(_msWhere(w,E))+'. '+(w.type==='cases'
    ?(E?(w.W.n===1?'In the month after it: ':'In the '+_msMonths(w.W.n,E)+' after it: ')+msCount(w.k,w.a,E)+'; before: '+w.b+'.':(w.W.n===1?'In luna de dupa: ':'In cele '+_msMonths(w.W.n,E)+' de dupa: ')+msCount(w.k,w.a,E)+'; inainte: '+w.b+'.')+(w.out?(E?' '+(w.out.n===w.a?'All':w.out.n)+' from the outbreak opened on ':' '+(w.out.n===w.a?'Toate':w.out.n)+' din focarul deschis pe ')+esc(fmtDate(w.out.f.date_start))+'.':'')
    :(E?'The audit ':'Auditul ')+_msMove(w.pair,E)+'.')+(al>1?' '+stA("_msSetFilter('al')",E?'See all '+al:'Vezi toate cele '+al)+'.':''));
  if(cmp)ps.push('<span class="ac-st-m">'+(E?'The same number of months is compared, before and after; audits, with the next one of the same kind. The list shows what followed, not that the measure was the cause.':'Se compara acelasi numar de luni, inainte si dupa; auditurile, cu urmatorul de acelasi fel. Lista arata ce a urmat, nu ca masura e cauza.')+'</span>');
  return stBox({title:title,paras:ps,figs:[{v:ok,l:E?'better':'mai bine',st:ok?'ok':'',on:"_msSetFilter('ok')"},{v:al,l:E?'worse':'mai rau',st:al?'al':'',on:"_msSetFilter('al')"},
    {v:eq,l:E?'about the same':'cam la fel',on:"_msSetFilter('eq')"},{v:nd_,l:E?'no comparison yet':'inca fara comparatie',on:"_msSetFilter('nd')"}]});
}
function msListHTML(L,y,E){
  if(!L.rows.length&&!L.unset&&!L.wait&&!L.nosc)return emptyState(E?'No training and no audit with measures recorded for '+y+'.':'Nicio instruire si niciun audit cu masuri inregistrat pentru '+y+'.',{label:E?'Add training':'Adauga instruire',ico:'plus',onclick:'editTraining()'},'obiective');
  var R=L.rows,n=function(s){return R.filter(function(r){return r.s===s}).length},S=R.filter(function(r){return !_msFilter||r.s===_msFilter});
  var h=R.length?msListBox(L,y,E)+tabBar([['',E?'All':'Toate',R.length],['ok',E?'Better':'Mai bine',n('ok')],['al',E?'Worse':'Mai rau',n('al')],['eq',E?'About the same':'Cam la fel',n('eq')],['nd',E?'No comparison yet':'Inca fara comparatie',n('nd')]]
    .map(function(f){return {id:f[0],label:f[1],n:f[2],onclick:'_msSetFilter(\''+f[0]+'\')'}}),_msFilter,'pill','tb-inline'):'';
  h+=S.map(function(M){return _msRow(M,E)}).join('')+(R.length&&!S.length?'<div class="es es-sm"><p>'+(E?'No measure with this result.':'Nicio masura cu acest rezultat.')+'</p></div>':'');
  var out=[];
  if(L.unset)out.push(E?L.unset+(L.unset===1?' training is':' trainings are')+' not listed: nothing is followed after '+(L.unset===1?'it':'them')+'. Choose it in the '+stA("nav('instruire')",'training')+' window.':roNum(L.unset,'instruiri nu apar','instruire nu apare')+' in lista: nu se urmareste nimic dupa '+(L.unset===1?'ea':'ele')+'. Se alege in fereastra '+stA("nav('instruire')",'instruirii')+'.');
  if(L.wait)out.push(E?L.wait+(L.wait===1?' audit with measures has':' audits with measures have')+' no later audit of the same kind yet. See '+stA("nav('audituri')",'Audits')+'.':roNum(L.wait,'audituri cu masuri nu au','audit cu masuri nu are')+' inca un audit de acelasi fel, facut mai tarziu. Vezi '+stA("nav('audituri')",'Audituri')+'.');
  if(L.nosc)out.push(E?L.nosc+(L.nosc===1?' audit with measures has':' audits with measures have')+' no point assessed, so there is nothing to compare.':roNum(L.nosc,'audituri cu masuri nu au','audit cu masuri nu are')+' niciun punct evaluat, deci nu e ce compara.');
  return h+(out.length?'<p class="ms-foot">'+out.join('<br>')+'</p>':'');
}
async function rMasuri(el,tabs){
  var E=CFG.lang==='en',D=await msData(),M=_msOpen?msModel(_msOpen,D):null;
  if(_objMode!=='masuri')return;   // fila schimbata cat se citea baza
  if(_msOpen&&!M)_msOpen='';   // stearsa intre timp sau fara nimic de urmarit: inapoi la lista
  el.innerHTML=tabs+(M?'<div class="ms ms-s">'+msStoryHTML(M,E):'<div class="ms">'+msListHTML(msList(D,A.year),A.year,E))+'</div>';
  if(M)msMount(el);
}
