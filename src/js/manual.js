// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═══════════════════════════════════════════════════════════════
// MANUAL DE UTILIZARE (v14.12 - refacut)
// Continutul sta in MAN_SECTIONS (cate o intrare pe modul, RO + EN), randarea in rManual.
// Grupele si ordinea urmeaza meniul lateral, iar iconita fiecarui modul se ia din meniu, deci
// manualul si meniul nu pot ajunge sa arate diferit. Cand adaugi un modul in meniu, adauga-i
// si sectiunea aici — verificarea de la final a manualului (v14.12) a gasit trei module
// (Expuneri accidentale, Alerte XDR, Raportul microbiologic) care nu aveau niciun rand.
// ═══════════════════════════════════════════════════════════════
var MAN_GROUPS=[
  {id:'start',ro:'Primii pasi',en:'Getting started'},
  {id:'sup',t:'sb_g_supraveghere',ro:'Supraveghere',en:'Surveillance'},
  {id:'igi',t:'sb_g_igiena',ro:'Igiena si mediu',en:'Hygiene & environment'},
  {id:'atb',t:'sb_g_atb',ro:'Antibiotice',en:'Antibiotics'},
  {id:'cal',t:'sb_g_calitate',ro:'Calitate',en:'Quality'},
  {id:'doc',t:'sb_g_doc',ro:'Documente si raportari',en:'Documents & reporting'},
  {id:'sys',ro:'Sistem si date',en:'System & data'}
];
// Mici constructori de continut, ca sectiunile sa ramana lizibile in sursa.
function _mUi(s){return '<span class="man-ui">'+s+'</span>'}
function _mTip(s){return '<div class="man-tip"><i>&#128161;</i><div>'+s+'</div></div>'}
function _mWarn(s){return '<div class="man-warn"><i>&#9888;&#65039;</i><div>'+s+'</div></div>'}
function _mWhy(s){return '<div class="man-why"><i>&#10067;</i><div>'+s+'</div></div>'}
function _mSteps(a){return a.map(function(s,i){return '<div class="man-step"><span class="step-n">'+(i+1)+'</span><span class="step-t">'+s+'</span></div>'}).join('')}
function _mUl(a){return '<ul>'+a.map(function(s){return '<li>'+s+'</li>'}).join('')+'</ul>'}
function _mTbl(head,rows){return '<table class="man-tbl">'+(head?'<thead><tr>'+head.map(function(h){return '<th>'+h+'</th>'}).join('')+'</tr></thead>':'')+'<tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table>'}
function _mBoxes(a){return '<div class="man-grid">'+a.map(function(b){return '<div class="man-box'+(b[2]?' go" onclick="nav('+_jsArg(b[2])+')':'')+'"><b>'+b[0]+'</b>'+b[1]+'</div>'}).join('')+'</div>'}

var _manObs=null;
function _manIcon(s,i){
  if(s.page){var sv=document.querySelector('.ni[data-p="'+s.page+'"] svg, .sb-hl[data-p="'+s.page+'"] svg');if(sv)return sv.outerHTML}
  return s.ico?'<span>'+s.ico+'</span>':'<span>'+(i+1)+'</span>';
}
function rManual(el){
  var E=CFG.lang==='en',L=E?'en':'ro';
  if(_manObs){try{_manObs.disconnect()}catch(e){}_manObs=null}
  var secs=MAN_SECTIONS.filter(function(s){return s.ro});
  var gName=function(g){return g[L]};
  var nr={};secs.forEach(function(s,i){nr[s.id]=i+1});
  var jump=function(id){return 'href="#man-'+id+'" onclick="_manGo('+_jsArg(id)+');return false"'};

  var h='<div class="man-hero">'+
    '<div class="man-hero-t"><h2>&#128214; '+(E?'User manual':'Manual de utilizare')+'</h2>'+
      '<p>'+(E?'How each module works, what to enter, what it produces and where the numbers come from. Version ':'Cum functioneaza fiecare modul, ce introduci, ce obtii si de unde vin cifrele. Versiunea ')+esc(APP_VERSION)+'.</p></div>'+
    '<div class="man-hero-a">'+
      '<button class="btn bo bsm" onclick="nav(\'ajutor\')">&#10067; '+(E?'Help / FAQ':'Ajutor / Intrebari')+'</button>'+
      '<button class="btn bo bsm" onclick="nav(\'changelog\')">&#10024; '+(E?'What\'s new':'Ce e nou')+'</button>'+
      '<button class="btn bo bsm" onclick="window.print()">&#128424; '+(E?'Print':'Printeaza')+'</button></div>'+
    '<div class="man-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>'+
      '<input id="man-q" type="text" autocomplete="off" placeholder="'+(E?'Search the manual (e.g. patient-days, import, XDR, backup)...':'Cauta in manual (ex: om-zile, import, XDR, backup)...')+'" oninput="_manFilter(this.value)">'+
      '<div class="man-search-n" id="man-q-n"></div></div>'+
  '</div>';

  // cuprinsul pe grupe: lateral pe ecran lat, carduri deasupra pe ecran ingust si la printare
  var nav='',toc='';
  MAN_GROUPS.forEach(function(g){
    var lst=secs.filter(function(s){return s.grp===g.id});if(!lst.length)return;
    nav+='<div class="man-nav-grp man-g-'+g.id+'"><div class="man-nav-g">'+esc(gName(g))+'</div>'+
      lst.map(function(s){return '<a id="man-nav-'+s.id+'" data-sec="'+s.id+'" '+jump(s.id)+'><span class="n">'+nr[s.id]+'</span><span>'+s[L].t+'</span></a>'}).join('')+'</div>';
    toc+='<div class="man-toc2-g man-g-'+g.id+'"><b>'+esc(gName(g))+'</b>'+
      lst.map(function(s){return '<a '+jump(s.id)+'>'+nr[s.id]+'. '+s[L].t+'</a>'}).join('')+'</div>';
  });

  var body='';
  secs.forEach(function(s,i){
    var g=MAN_GROUPS.filter(function(x){return x.id===s.grp})[0]||MAN_GROUPS[0];
    var c=s[L];
    body+='<section class="man-card man-g-'+s.grp+'" id="man-'+s.id+'" data-sec="'+s.id+'">'+
      '<div class="man-card-h"><div class="man-ico">'+_manIcon(s,i)+'</div>'+
        '<div class="man-card-tt"><div class="man-chip">'+esc(gName(g))+' &middot; '+(i+1)+'</div><h3>'+c.t+'</h3></div>'+
        (s.page?'<button class="man-go" onclick="nav('+_jsArg(s.page)+')">'+(E?'Open':'Deschide')+' &#8594;</button>':'')+
      '</div>'+
      '<div class="man-card-b">'+(c.lead?'<div class="man-lead">'+c.lead+'</div>':'')+c.b+'</div>'+
      '<div class="man-card-f"><span></span><a class="man-top" href="#" onclick="window.scrollTo({top:0,behavior:\'smooth\'});return false">&#9650; '+(E?'Back to top':'Inapoi sus')+'</a></div>'+
    '</section>';
  });

  el.innerHTML=h+'<div class="man-toc2"><div class="man-toc2-grid">'+toc+'</div></div>'+
    '<div class="man-layout"><nav class="man-nav">'+nav+'</nav><div class="man-main">'+body+
    '<div class="man-none" id="man-none">'+(E?'Nothing in the manual matches. Try a shorter word, or look in Help / FAQ.':'Nimic din manual nu corespunde. Incearca un cuvant mai scurt sau cauta in Ajutor / Intrebari.')+'</div></div></div>';

  // cuprinsul lateral marcheaza sectiunea pe care o citesti
  if('IntersectionObserver' in window){
    _manObs=new IntersectionObserver(function(ent){
      ent.forEach(function(e){if(!e.isIntersecting)return;
        document.querySelectorAll('.man-nav a.act').forEach(function(a){a.classList.remove('act')});
        var a=document.getElementById('man-nav-'+e.target.getAttribute('data-sec'));if(!a)return;a.classList.add('act');
        // tine elementul activ vizibil in cuprinsul lateral, fara sa miste pagina
        var nv=a.parentNode&&a.parentNode.parentNode;if(nv&&nv.scrollHeight>nv.clientHeight){var t=a.getBoundingClientRect().top-nv.getBoundingClientRect().top+nv.scrollTop;if(t<nv.scrollTop+20||t>nv.scrollTop+nv.clientHeight-40)nv.scrollTop=Math.max(0,t-nv.clientHeight/3)}
      });
    },{rootMargin:'-80px 0px -65% 0px'});
    el.querySelectorAll('.man-card').forEach(function(c){_manObs.observe(c)});
  }
}
function _manGo(id){var c=document.getElementById('man-'+id);if(c)c.scrollIntoView({behavior:'smooth',block:'start'})}
// Cautarea filtreaza cardurile direct in DOM (fara render, deci focusul ramane in camp), la fel ca intrebarile din Ajutor.
function _manFilter(q){
  var t=_faqNorm(q).split(' ').filter(Boolean),viz=0,tot=0;
  document.querySelectorAll('.man-card').forEach(function(c){
    tot++;var ok=!t.length||(function(x){return t.every(function(w){return x.indexOf(w)>=0})})(_faqNorm(c.textContent));
    c.style.display=ok?'':'none';if(ok)viz++;
    var a=document.getElementById('man-nav-'+c.getAttribute('data-sec'));if(a)a.style.display=ok?'':'none';
  });
  document.querySelectorAll('.man-nav-grp').forEach(function(g){var v=[].some.call(g.querySelectorAll('a'),function(a){return a.style.display!=='none'});g.style.display=v?'':'none'});
  var n=document.getElementById('man-q-n');
  if(n)n.textContent=t.length?(CFG.lang==='en'?viz+' of '+tot+' sections':viz+' din '+tot+' sectiuni'):'';
  var no=document.getElementById('man-none');if(no)no.style.display=viz?'none':'block';
}

// ── Continutul manualului. Fiecare afirmatie a fost verificata pe cod la v14.12 (verificarea manualului). ──
var MAN_SECTIONS=[
// ═══ PRIMII PASI ═══
{id:'intro',grp:'start',ico:'&#128075;',
 ro:{t:'Ce este aplicatia si ce nu este',
  lead:'Un asistent pentru <strong>Compartimentul de Prevenire a Infectiilor Asociate Asistentei Medicale</strong> (CPIAAM): supraveghere, analiza, audituri, instruire si rapoartele pe care le semneaza CPIAAM. Gratuita, open-source (CC BY-NC-SA 4.0), functioneaza fara internet.',
  b:'<h4>Pentru cine</h4>'+_mUl(['Medicul epidemiolog si coordonatorul CPIAAM','Asistentii de prevenire si control al infectiilor','Colegii care primesc rapoarte (manager, director medical) — prin documentele Word generate'])+
  '<h4>Ce acopera</h4>'+_mBoxes([
   ['Supraveghere','Cazuri IAAM si ancheta epidemiologica, focare, Registrul ICD, expuneri accidentale, statistici de spital (numitorul ratelor).'],
   ['Igiena si mediu','Autocontrol microbiologic (plus ATP, UV, harta de risc), biocide cu stocuri si avize, deseuri medicale.'],
   ['Antibiotice','Studiul PPS, consum DDD/AWaRe cu avizari, antibiograma locala, alerte XDR/PDR, raport microbiologic.'],
   ['Calitate','30 de grile de audit IPC, obiective SMART calculate automat, instruirea personalului.'],
   ['Documente si raportari','Documente cu expirare, calendar cu termenele de raportare, analiza pe mai multi ani, rapoarte Word.']])+
  '<h4>Ce NU face — intentionat</h4>'+
  _mWhy('Aplicatia e un <strong>asistent pentru CPIAAM</strong>, nu sistemul informatic al spitalului. Intra ce produce un document semnat sau un indicator calculat de CPIAAM. Evidentele tinute de alte servicii raman la ele; cel mult aplicatia primeste de la ele un total.')+
  _mUl(['<strong>Nu stocheaza identitatea pacientului</strong>: fara nume, CNP sau adresa — doar initiale, data nasterii si sex.',
   'Nu tine registrul electronic al sectiei, registrul unic al unitatii, screeningul MDR repetat sau evidenta sterilizarii pe sarje.',
   'Nu tine registrul medicinei muncii pentru expuneri, nici triajul sau vaccinarea personalului — doar partea CPIAAM (vezi Expuneri accidentale).'])+
  '<h4>De ce ai nevoie</h4>'+
  _mUl(['<strong>Google Chrome</strong> sau <strong>Microsoft Edge</strong> pe Windows, macOS sau Linux. Sincronizarea prin fisier merge doar in aceste doua browsere.',
   'Internet doar pentru instalare, actualizari si analiza AI (optionala). In rest, totul merge offline.',
   'Datele stau in browserul calculatorului (IndexedDB). Pentru siguranta si lucrul pe mai multe calculatoare, leaga-le de un fisier de sincronizare — vezi „Sincronizare si backup”.'])},
 en:{t:'What the application is — and is not',
  lead:'An assistant for the hospital <strong>infection prevention and control team</strong> (CPIAAM): surveillance, analysis, audits, training and the reports the team signs. Free, open source (CC BY-NC-SA 4.0), works offline.',
  b:'<h4>Who it is for</h4>'+_mUl(['The hospital epidemiologist and the IPC coordinator','Infection prevention and control nurses','Colleagues who receive reports (manager, medical director) — through the generated Word documents'])+
  '<h4>What it covers</h4>'+_mBoxes([
   ['Surveillance','HAI cases and epidemiological investigation, outbreaks, C. difficile register, occupational exposures, hospital statistics (the denominator of every rate).'],
   ['Hygiene &amp; environment','Microbiological quality control (with ATP, UV, risk map), biocides with stock and permits, medical waste.'],
   ['Antibiotics','PPS survey, DDD/AWaRe consumption with approvals, local antibiogram, XDR/PDR alerts, microbiology report.'],
   ['Quality','30 IPC audit grids, automatically computed SMART objectives, staff training.'],
   ['Documents &amp; reporting','Documents with expiry, calendar with reporting deadlines, multi-year analysis, Word reports.']])+
  '<h4>What it deliberately does NOT do</h4>'+
  _mWhy('The application is an <strong>assistant for the IPC team</strong>, not the hospital information system. It covers what produces a document signed by the team or an indicator computed by it. Records kept by other services stay with them; at most the application receives a total from them.')+
  _mUl(['<strong>It does not store patient identity</strong>: no name, national ID or address — only initials, date of birth and sex.',
   'It does not keep the ward electronic register, the hospital single register, repeated MDR screening or sterilisation batch records.',
   'It does not keep the occupational health exposure register, staff triage or vaccination — only the IPC part (see Occupational exposures).'])+
  '<h4>What you need</h4>'+
  _mUl(['<strong>Google Chrome</strong> or <strong>Microsoft Edge</strong> on Windows, macOS or Linux. File synchronisation works only in these two browsers.',
   'Internet only for installation, updates and AI analysis (optional). Everything else works offline.',
   'Data lives in the browser of the computer (IndexedDB). For safety and for several computers, link it to a sync file — see “Synchronisation and backup”.'])}},

{id:'instalare',grp:'start',ico:'&#128229;',
 ro:{t:'Instalare si actualizari',
  lead:'Doua feluri de a folosi aplicatia: <strong>online, instalata din browser</strong> (recomandat — se actualizeaza singura) sau ca <strong>fisier HTML descarcat</strong>.',
  b:'<h4>Varianta recomandata: aplicatia instalata</h4>'+
  _mSteps(['Deschide in Chrome sau Edge adresa <strong>crstefan-lab.github.io/cpiaam-management</strong>.',
   'Apasa '+_mUi('&#128229; Instaleaza')+' din bara de sus (apare cand browserul permite instalarea) sau '+_mUi('&#128228; Instaleaza aplicatia pe calculator')+' din primul pas al configurarii.',
   'Aplicatia primeste iconita proprie si se deschide in fereastra ei. Merge si fara internet.'])+
  '<h4>Varianta fisier HTML</h4>'+
  '<p>Din pagina Ajutor, '+_mUi('&#128190; Descarca aplicatia pe calculator')+', sau din configurare, „descarca fisierul HTML”. Fisierul se deschide din disc, dar <strong>nu se actualizeaza singur</strong> si nu are memoria offline a variantei instalate.</p>'+
  _mWarn('<strong>Datele stau in browser, legate de adresa de la care deschizi aplicatia.</strong> Varianta online si un fisier descarcat sunt doua baze de date separate. Deschide aplicatia mereu de la aceeasi adresa (acelasi link, sau acelasi fisier din acelasi folder). Trecerea de la una la alta se face prin fisierul de sincronizare sau printr-un backup JSON.')+
  '<h4>Cum vin actualizarile</h4>'+
  _mTbl(['Varianta','Ce se intampla'],[
   ['Instalata / online','Se actualizeaza singura: apare „Se actualizeaza aplicatia...”, apoi pagina se reincarca. Daca nu, bannerul „Versiune noua disponibila” are butonul '+_mUi('Actualizeaza acum')+'.'],
   ['Fisier HTML','Bannerul are '+_mUi('Descarca acum')+'. Inlocuiesti fisierul vechi cu cel nou, in acelasi folder si cu acelasi nume.'],
   ['Verificare manuala','Pagina Despre &rarr; '+_mUi('&#128260; Verifica update-uri')+'.']])+
  _mTip('<strong>Inainte de fiecare actualizare, aplicatia face singura un backup complet</strong>, iar dupa aceea afiseaza „Upgrade reusit: vX &rarr; vY”. Ultimele backup-uri automate se pastreaza si se pot descarca din Configurare &rarr; Date &amp; Backup.')+
  _mWhy('Daca vezi un mesaj ca ruleaza o versiune <strong>mai veche</strong> decat ultima folosita, browserul a servit o copie din memoria lui. Reincarca pagina; datele nu sunt afectate.')},
 en:{t:'Installation and updates',
  lead:'Two ways to use the application: <strong>online, installed from the browser</strong> (recommended — it updates itself) or as a <strong>downloaded HTML file</strong>.',
  b:'<h4>Recommended: the installed application</h4>'+
  _mSteps(['Open <strong>crstefan-lab.github.io/cpiaam-management</strong> in Chrome or Edge.',
   'Press '+_mUi('&#128229; Install')+' in the top bar (shown when the browser allows installation) or '+_mUi('&#128228; Install the application')+' in the first setup step.',
   'The application gets its own icon and window. It also works without internet.'])+
  '<h4>The HTML file option</h4>'+
  '<p>From the Help page, '+_mUi('&#128190; Download application to computer')+', or from setup, “download the HTML file”. The file opens from disk but <strong>does not update itself</strong> and has no offline cache.</p>'+
  _mWarn('<strong>Data lives in the browser, tied to the address you open the application from.</strong> The online version and a downloaded file are two separate databases. Always open the application from the same address (the same link, or the same file in the same folder). Moving between them is done through the sync file or a JSON backup.')+
  '<h4>How updates arrive</h4>'+
  _mTbl(['Option','What happens'],[
   ['Installed / online','Updates itself: “Updating the application...” appears, then the page reloads. Otherwise the “New version available” banner has '+_mUi('Update now')+'.'],
   ['HTML file','The banner has '+_mUi('Download now')+'. Replace the old file with the new one, same folder and same name.'],
   ['Manual check','About page &rarr; '+_mUi('&#128260; Check for updates')+'.']])+
  _mTip('<strong>Before every update the application makes a full backup on its own</strong>, then shows “Upgrade successful: vX &rarr; vY”. The latest automatic backups are kept and can be downloaded from Settings &rarr; Data &amp; Backup.')+
  _mWhy('If you see a notice that an <strong>older</strong> version is running than the last one used, the browser served a cached copy. Reload the page; data is not affected.')}},

{id:'setup',grp:'start',ico:'&#9881;',page:null,
 ro:{t:'Prima configurare',
  lead:'La prima deschidere porneste un asistent in 7 pasi. Dupa el, cateva liste din Configurare trebuie completate <strong>inainte</strong> de primele date — altfel ratele si rapoartele raman goale.',
  b:'<h4>Asistentul de configurare</h4>'+
  _mSteps(['<strong>Spital</strong> — denumirea spitalului si a compartimentului (apar pe toate documentele). Tot aici: instalarea aplicatiei si '+_mUi('&#128193; Sari peste wizard — Incarca datele salvate')+', daca ai deja un fisier de date.',
   '<strong>Sectii</strong> — manual sau din sablon („Spital municipal tip” / „Spital judetean tip”): denumire, cod, tip, paturi.',
   '<strong>Personal</strong> — echipa CPIAAM si semnatarii documentelor: nume, titlu, functie, rol, daca semneaza.',
   '<strong>Cine esti tu?</strong> — utilizatorul curent; la sincronizare se vede cine ce a modificat.',
   '<strong>Unde salvezi datele</strong> — doar in browser, fisier pe acest calculator sau fisier in OneDrive / Google Drive (recomandat).',
   '<strong>Folderul de atasamente</strong> (optional) — unde se pastreaza documentele scanate si fisele biocidelor.',
   '<strong>Gata</strong> — urmeaza Termenii de utilizare si cateva sfaturi.'])+
  _mTip('Asistentul se poate rula din nou din Configurare &rarr; Date &amp; Backup &rarr; '+_mUi('&#128260; Ruleaza din nou setup-ul')+'.')+
  '<h4>Ce completezi inainte de primele date</h4>'+
  _mBoxes([
   ['Om-zilele lunare','Statistici Spital. Fara ele, toate ratele apar „—”.','statistici'],
   ['Spitalizare de zi si cabinete','Configurare &rarr; Spital, panourile II si III. Conteaza la autocontrol si ambulatoriu.','config'],
   ['Personalul de instruit','Instruire Personal, randul „Personal care trebuie instruit”. Numitorul acoperirii.','instruire'],
   ['Antibiotice cu avizare','Configurare &rarr; Introducere date. Lista e decizia spitalului.','config'],
   ['Tipuri de probe aplicabile','Configurare &rarr; Introducere date, „Probe aplicabile per sectie”.','config'],
   ['Coduri deseuri active','Configurare &rarr; Introducere date. Cele standard se dezactiveaza, nu se sterg.','config']])},
 en:{t:'First setup',
  lead:'On first launch a 7-step setup assistant starts. After it, a few lists in Settings must be filled in <strong>before</strong> the first data — otherwise rates and reports stay empty.',
  b:'<h4>The setup assistant</h4>'+
  _mSteps(['<strong>Hospital</strong> — hospital and team name (they appear on every document). Here too: installing the application and '+_mUi('&#128193; Skip wizard — Load saved data')+', if you already have a data file.',
   '<strong>Wards</strong> — manually or from a template (municipal / county hospital): name, code, type, beds.',
   '<strong>Staff</strong> — the IPC team and document signers: name, title, position, role, whether they sign.',
   '<strong>Who are you?</strong> — the current user; synchronisation shows who changed what.',
   '<strong>Where to save data</strong> — browser only, a file on this computer, or a file in OneDrive / Google Drive (recommended).',
   '<strong>Attachments folder</strong> (optional) — where scanned documents and biocide sheets are kept.',
   '<strong>Done</strong> — the Terms of use and a few tips follow.'])+
  _mTip('The assistant can be run again from Settings &rarr; Data &amp; Backup &rarr; '+_mUi('&#128260; Run setup again')+'.')+
  '<h4>Fill in before the first data</h4>'+
  _mBoxes([
   ['Monthly patient-days','Hospital Statistics. Without them every rate shows “—”.','statistici'],
   ['Day hospital and clinics','Settings &rarr; Hospital, panels II and III. They matter for quality control and outpatients.','config'],
   ['Staff to be trained','Staff Training, row “Staff to be trained”. The coverage denominator.','instruire'],
   ['Antibiotics requiring approval','Settings &rarr; Data entry. The list is a hospital decision.','config'],
   ['Applicable sample types','Settings &rarr; Data entry, “Applicable samples per ward”.','config'],
   ['Active waste codes','Settings &rarr; Data entry. Standard codes are deactivated, not deleted.','config']])}},

{id:'interfata',grp:'start',ico:'&#128433;',
 ro:{t:'Interfata si conventii',
  lead:'Meniul din stanga urmeaza activitatile CPIAAM, bara de sus tine anul de lucru si starea datelor. Cateva conventii se aplica peste tot — merita citite o data.',
  b:'<h4>Meniul lateral</h4>'+
  _mTbl(null,[
   ['Dashboard','Imaginea de ansamblu'],
   ['Supraveghere','IAAM / Anchete, Focare, Registrul ICD, Expuneri accidentale, Statistici Spital'],
   ['Igiena si mediu','Autocontrol, Biocide, Deseuri'],
   ['Antibiotice','PPS / Antibiotice, Consum Antibiotice, Antibiograma Locala, Alerte XDR / PDR'],
   ['Calitate','Audituri IPC, Obiective SMART, Instruire Personal'],
   ['Documente si raportari','Documente, Calendar, Analiza Multi-An, Generare Rapoarte'],
   ['Jos','Configurare; Ajutor, Manual, Versiuni, Despre']])+
  '<p>Grupele se pliaza din titlu (starea se tine minte pe calculator), iar butonul &#9776; minimizeaza meniul.</p>'+
  '<h4>Bara de sus, de la stanga la dreapta</h4>'+
  _mUl(['<strong>Utilizatorul</strong> — „Cine lucreaza acum?”; conteaza la sincronizare.',
   '<strong>Pastila de sincronizare</strong> — rosu / galben / verde; click pentru optiuni.',
   '<strong>&#128276; Notificari</strong> — documente si avize care expira, termene depasite, posibile focare, folderul de atasamente deconectat, sincronizari. '+_mUi('Marcheaza citite')+' le ascunde 4 ore.',
   '<strong>RO / EN</strong>, <strong>&#9728;/&#127769;</strong> mod zi/noapte, <strong>&#128190;</strong> salveaza datele acum, <strong>&#9196;</strong> salvare back-up, <strong>&#128229;</strong> instaleaza.',
   '<strong>Anul de lucru</strong> &#9664; 2026 &#9654; — toate listele si rapoartele lucreaza pe anul ales aici.'])+
  '<h4>Conventii care se aplica peste tot</h4>'+
  _mTbl(['Vezi','Inseamna'],[
   ['„—” in loc de cifra','Lipseste numitorul (de obicei om-zilele), <strong>nu</strong> ca valoarea e zero. Un 0 fals ar arata ca o performanta buna intr-un raport oficial.'],
   ['„vs ian–sep 2025”','Anul in curs se compara cu <strong>aceeasi perioada</strong> din anul trecut, nu cu anul intreg.'],
   ['Inregistrarea „a disparut”','Anul ei vine din data ei. Daca anul din bara de sus e altul, nu apare in lista. Verifica si filtrele active.'],
   ['„Salvat” in coltul ecranului','Confirmarea ca inregistrarea a intrat in baza.'],
   ['„(sters din configurare)”','Sectia sau tipul de proba la care trimite inregistrarea a fost sters intre timp.']])},
 en:{t:'Interface and conventions',
  lead:'The left menu follows the IPC team activities, the top bar holds the working year and the data status. A few conventions apply everywhere — worth reading once.',
  b:'<h4>Side menu</h4>'+
  _mTbl(null,[
   ['Dashboard','The overview'],
   ['Surveillance','HAI / Investigations, Outbreaks, C. difficile register, Occupational exposures, Hospital Statistics'],
   ['Hygiene &amp; environment','Quality control, Biocides, Waste'],
   ['Antibiotics','PPS / Antibiotics, Antibiotic consumption, Local antibiogram, XDR / PDR alerts'],
   ['Quality','IPC audits, SMART objectives, Staff training'],
   ['Documents &amp; reporting','Documents, Calendar, Multi-year analysis, Generate reports'],
   ['Bottom','Settings; Help, Manual, Versions, About']])+
  '<p>Groups fold from their title (remembered per computer) and the &#9776; button minimises the menu.</p>'+
  '<h4>Top bar, left to right</h4>'+
  _mUl(['<strong>User</strong> — “Who is working now?”; matters for synchronisation.',
   '<strong>Sync pill</strong> — red / yellow / green; click for options.',
   '<strong>&#128276; Notifications</strong> — expiring documents and permits, overdue deadlines, possible outbreaks, attachments folder disconnected, synchronisations. '+_mUi('Mark as read')+' hides them for 4 hours.',
   '<strong>RO / EN</strong>, <strong>&#9728;/&#127769;</strong> day/night, <strong>&#128190;</strong> save data now, <strong>&#9196;</strong> backup, <strong>&#128229;</strong> install.',
   '<strong>Working year</strong> &#9664; 2026 &#9654; — every list and report uses the year chosen here.'])+
  '<h4>Conventions that apply everywhere</h4>'+
  _mTbl(['You see','It means'],[
   ['“—” instead of a number','The denominator is missing (usually patient-days), <strong>not</strong> that the value is zero. A false 0 would look like good performance in an official report.'],
   ['“vs Jan–Sep 2025”','The current year is compared with the <strong>same period</strong> of last year, not the whole year.'],
   ['A record “disappeared”','Its year comes from its own date. If the top-bar year is different, it is not listed. Check active filters too.'],
   ['“Saved” in the corner','Confirmation that the record reached the database.'],
   ['“(deleted from settings)”','The ward or sample type the record points to has since been deleted.']])}},

{id:'ritm',grp:'start',ico:'&#128197;',
 ro:{t:'Ritmul de lucru CPIAAM',
  lead:'Ce se face zilnic, lunar, trimestrial si anual, si in ce modul. Termenele exacte de raportare sunt in Calendar &rarr; '+_mUi('&#128203; Termene conform OMS')+'.',
  b:_mTbl(['Cand','Ce faci','Unde'],[
   ['Zilnic / la aparitie','Verifici clopotelul si alertele de pe Dashboard. Inregistrezi cazurile IAAM confirmate si expunerile accidentale.','Dashboard, IAAM, Expuneri accidentale'],
   ['La fiecare import de laborator','Importi rezultatele; verifici alertele XDR / C. auris si le treci in registrul DSP.','Antibiograma Locala, Alerte XDR / PDR'],
   ['Lunar','Om-zilele, externatii si zilele-dispozitiv; cantitatile de deseuri; consumul de antibiotice; probele de autocontrol; lista lunara a expunerilor.','Statistici Spital, Deseuri, Consum Antibiotice, Autocontrol, Expuneri accidentale'],
   ['Trimestrial','Raportul trimestrial; raportul microbiologic pe trimestru; matricea agregata a auditurilor; planificarea autocontrolului.','Generare Rapoarte, Audituri IPC, Autocontrol'],
   ['Anual','Raportul anual; fisa ICD a unitatii; tabelul de la medicina muncii si fisa de vaccinare; personalul de instruit si obiectivele SMART pe anul nou; analiza multi-an; PPS cand e programat studiul.','Generare Rapoarte, Registrul ICD, Expuneri accidentale, Instruire, Obiective, Analiza Multi-An, PPS']])+
  _mTip('<strong>Om-zilele sunt prima cifra de introdus in fiecare luna.</strong> Toate ratele — IAAM, ICD, AES, DDD, deseuri pe zi-pacient, ratele pe dispozitiv — se impart la ele.')},
 en:{t:'The IPC work rhythm',
  lead:'What is done daily, monthly, quarterly and yearly, and in which module. Exact reporting deadlines are in Calendar &rarr; '+_mUi('&#128203; Deadlines per the order')+'.',
  b:_mTbl(['When','What you do','Where'],[
   ['Daily / as they occur','Check the bell and the Dashboard alerts. Record confirmed HAI cases and occupational exposures.','Dashboard, HAI, Occupational exposures'],
   ['At every lab import','Import the results; check XDR / C. auris alerts and enter them in the public health register.','Local antibiogram, XDR / PDR alerts'],
   ['Monthly','Patient-days, discharges and device-days; waste quantities; antibiotic consumption; quality control samples; the monthly exposure list.','Hospital Statistics, Waste, Antibiotic consumption, Quality control, Occupational exposures'],
   ['Quarterly','Quarterly report; quarterly microbiology report; aggregated audit matrix; quality control planning.','Generate reports, IPC audits, Quality control'],
   ['Yearly','Annual report; C. difficile unit sheet; occupational health table and vaccination sheet; staff to train and SMART objectives for the new year; multi-year analysis; PPS when the survey is scheduled.','Generate reports, C. difficile register, Occupational exposures, Training, Objectives, Multi-year, PPS']])+
  _mTip('<strong>Patient-days are the first figure to enter each month.</strong> Every rate — HAI, C. difficile, exposures, DDD, waste per patient-day, device rates — is divided by them.')}},

{id:'dashboard',grp:'start',page:'dashboard',
 ro:{t:'Dashboard',
  lead:'Imaginea de ansamblu a anului: cifrele principale, ce urmeaza in calendar si ce cere atentie acum.',
  b:'<h4>Ce vezi</h4>'+
  _mUl(['Bannerul <strong>„Atentie! Actiuni necesare”</strong>, cand exista ceva urgent (documente expirate, termene depasite).',
   '<strong>Primul rand de carduri</strong>: Cazuri IAAM, IAAM/1000 zile spit., Probe autocontrol (cu conformitatea), Deseuri (kg), Consum biocide (lei), Paturi ponderate; plus kg deseuri/1000 zile spit. si kg/pacient externat cand Statistici Spital are date.',
   '<strong>Al doilea rand</strong>, cu fereastra '+_mUi('30 / 60 / 90 zile')+': documente valabile si expirate, termene, expirari, evenimente, instruiri si audituri planificate.',
   '<strong>Al treilea rand</strong>: conformitatea medie a auditurilor, personalul instruit, apoi ATP, testele de proteine si UV, daca exista date.',
   '<strong>Mini-calendarul</strong>, cu filele Azi / Maine / 7 / 30 / 90 zile.',
   '<strong>Graficele</strong>: IAAM lunar (cu media si limita superioara de control), conformitatea autocontrolului, deseurile lunare, IAAM pe sectii.'])+
  _mWhy('Sageata de tendinta de pe primele carduri compara cu <strong>aceeasi perioada</strong> din anul trecut („vs ian–sep 2025”). Comparat cu un an intreg, orice an in curs ar parea in scadere.')+
  _mTip(_mUi('&#9881; Personalizeaza dashboard')+' ascunde sau arata fiecare zona. Pe o baza goala apare panoul „Cum incepi”, cu primii pasi.')},
 en:{t:'Dashboard',
  lead:'The overview of the year: the main figures, what is coming in the calendar and what needs attention now.',
  b:'<h4>What you see</h4>'+
  _mUl(['The <strong>“Attention! Actions required”</strong> banner when something is urgent (expired documents, overdue deadlines).',
   '<strong>First row of cards</strong>: HAI cases, HAI/1000 patient-days, quality control samples (with compliance), Waste (kg), Biocide consumption (lei), Weighted beds; plus kg waste/1000 patient-days and kg/discharged patient when Hospital Statistics has data.',
   '<strong>Second row</strong>, with the '+_mUi('30 / 60 / 90 days')+' window: valid and expired documents, deadlines, expiries, events, planned trainings and audits.',
   '<strong>Third row</strong>: average audit compliance, trained staff, then ATP, protein tests and UV, if there is data.',
   '<strong>Mini-calendar</strong>, with tabs Today / Tomorrow / 7 / 30 / 90 days.',
   '<strong>Charts</strong>: monthly HAI (with mean and upper control limit), quality control compliance, monthly waste, HAI by ward.'])+
  _mWhy('The trend arrow on the first cards compares with the <strong>same period</strong> last year (“vs Jan–Sep 2025”). Compared with a whole year, any current year would look like a decrease.')+
  _mTip(_mUi('&#9881; Customise dashboard')+' hides or shows each area. On an empty database a “How to start” panel shows the first steps.')}},

// ═══ SUPRAVEGHERE ═══
{id:'iaam',grp:'sup',page:'iaam',
 ro:{t:'IAAM / Anchete epidemiologice',
  lead:'Fisa fiecarui caz de infectie asociata asistentei medicale, completata in 10 pasi. Din ea ies <strong>Fisa cazului de IAAM (Figura 2)</strong> si <strong>Ancheta epidemiologica</strong> in Word, iar cazurile alimenteaza ratele, focarele si rapoartele.',
  b:'<h4>Lista cazurilor</h4>'+
  _mUl(['<strong>Cronologie IAAM</strong> deasupra listei: cazurile pe luni sau pe an, cu grupari suspecte evidentiate.',
   'Carduri: Total cazuri, MDR, Completare medie.',
   'Filtre: cautare, sectie, luna (prinde si cazurile a caror internare se suprapune cu luna), MDR, completare.',
   'Pe fiecare rand: &#9998; Editeaza, &#128203; Fisa IAAM, &#128196; Ancheta epidemiologica, Duplica, &#128465; Sterge.',
   'Badge-ul de completare e verde doar la 100 %, galben intre 40 si 99 %, rosu sub 40 %.'])+
  '<h4>Cei 10 pasi ai fisei</h4>'+
  _mTbl(null,[
   ['1. Date pacient','Initiale, data nasterii, varsta (si luni sub 1 an), sex, mediu urban/rural, luna si anul raportarii. Daca initialele, data nasterii si sexul se potrivesc cu un caz anterior, apare „Pacient cu IAAM anterior identificat”.'],
   ['2. Spitalizare','Sectia raportoare si <strong>sectia de dobandire</strong> (atribuirea epidemiologica), nr. inregistrare, nr. FO, medic, internare/externare (zilele se calculeaza), diagnostice cu cod, internari in ultimele 6 luni. Numarul FO (si la contacti) se poate scoate din Configurare &rarr; Spital &rarr; Protectia datelor.'],
   ['3. Infectie','Categoria IAAM (Anexa 9 ECDC sau personalizata), debut, confirmare, raportare la CPIAAM, localizare, buletine, mod de depistare, colonizare / infectie activa, negativare.'],
   ['4. Etiologie','Pana la 3 germeni, cu tipul probei si antibiograma S/I/R. Daca antibiograma contrazice incadrarea MDR aleasa, apare „Antibiograma indica …” cu butonul '+_mUi('Aplica')+'.'],
   ['5. Factori de risc','Factorii fixati ca bife, ceilalti din lista (configurabili).'],
   ['6. Tratament ATB','Antibioticele, cu cale, date de start/stop si zile calculate, sau „Fara tratament antibiotic”.'],
   ['7. Istoric clinic','Antecedente, comorbiditati, proceduri cu data, dispozitive invazive si data aplicarii lor.'],
   ['8. Contacti si focar','Contactii sau „fara contacti”, atitudinea fata de contacti, daca face parte dintr-un focar.'],
   ['9. Masuri si cauzalitate','Izolare, precautiuni, echipamente, curatenie terminala, reinstruire, biocide (din configurare), sursa suspectata.'],
   ['10. Externare si clasificare','Status la externare, originea infectiei, <strong>clasificarea finala</strong> (colonizare / infectie confirmata / infirmat), concluzii cu '+_mUi('Compune o schita')+', validarea CPIAAM.']])+
  _mWhy('<strong>Cazurile clasificate „Infirmat” raman in total, dar nu intra in nicio rata.</strong> Rata IAAM la 1000 de zile-pacient se calculeaza doar pe cazurile neinfirmate.')+
  _mTip(_mUi('Duplica')+' pastreaza sectiile, categoria, modul de depistare, factorii de risc si masurile, si goleste datele pacientului, datele calendaristice, germenii si antibioticele. E util pentru cazuri din acelasi context.')+
  _mWarn('Inainte de raportul anual, trimestrial sau analiza IAAM, aplicatia anunta cazurile incomplete si ofera '+_mUi('Mergi la IAAM')+' sau '+_mUi('Continua oricum')+'.')},
 en:{t:'HAI / Epidemiological investigations',
  lead:'The record of each healthcare-associated infection case, filled in 10 steps. It produces the <strong>HAI case form (Figure 2)</strong> and the <strong>Epidemiological investigation</strong> in Word, and the cases feed the rates, outbreaks and reports.',
  b:'<h4>The case list</h4>'+
  _mUl(['<strong>HAI timeline</strong> above the list: cases by month or year, with suspected groupings highlighted.',
   'Cards: Total cases, MDR, Average completion.',
   'Filters: search, ward, month (also matches cases whose stay overlaps the month), MDR, completion.',
   'Per row: &#9998; Edit, &#128203; HAI form, &#128196; Investigation, Duplicate, &#128465; Delete.',
   'The completion badge is green only at 100 %, yellow from 40 to 99 %, red below 40 %.'])+
  '<h4>The 10 steps</h4>'+
  _mTbl(null,[
   ['1. Patient','Initials, date of birth, age (and months under 1 year), sex, urban/rural, reporting month and year. If initials, date of birth and sex match an earlier case, “Patient with a previous HAI” appears.'],
   ['2. Hospitalisation','Reporting ward and <strong>ward of acquisition</strong> (epidemiological attribution), register no., record no., physician, admission/discharge (days computed), coded diagnoses, admissions in the last 6 months. The record number (also for contacts) can be removed in Settings &rarr; Hospital &rarr; Data protection.'],
   ['3. Infection','HAI category (ECDC Annex 9 or custom), onset, confirmation, report to the team, site, lab reports, detection mode, colonisation / active infection, negative result.'],
   ['4. Aetiology','Up to 3 organisms, with sample type and S/I/R antibiogram. If the antibiogram contradicts the chosen MDR label, “The antibiogram indicates …” appears with '+_mUi('Apply')+'.'],
   ['5. Risk factors','Pinned factors as checkboxes, the rest from the list (configurable).'],
   ['6. Antibiotic treatment','Antibiotics with route, start/stop dates and computed days, or “No antibiotic treatment”.'],
   ['7. Clinical history','History, comorbidities, dated procedures, invasive devices and their insertion date.'],
   ['8. Contacts and outbreak','Contacts or “no contacts”, contact management, whether it belongs to an outbreak.'],
   ['9. Measures and causality','Isolation, precautions, equipment, terminal cleaning, retraining, biocides (from settings), suspected source.'],
   ['10. Discharge and classification','Status at discharge, origin, <strong>final classification</strong> (colonisation / confirmed infection / ruled out), conclusions with '+_mUi('Draft')+', team validation.']])+
  _mWhy('<strong>Cases classified “Ruled out” stay in the total but enter no rate.</strong> The HAI rate per 1000 patient-days uses only the cases not ruled out.')+
  _mTip(_mUi('Duplicate')+' keeps the wards, category, detection mode, risk factors and measures, and clears patient data, dates, organisms and antibiotics. Useful for cases from the same context.')+
  _mWarn('Before the annual, quarterly or HAI analysis report, the application lists incomplete cases and offers '+_mUi('Go to HAI')+' or '+_mUi('Continue anyway')+'.')}},

{id:'focare',grp:'sup',page:'focare',
 ro:{t:'Focare epidemice',
  lead:'Registrul focarelor: declarare, cazurile legate, curba epidemica, planul de masuri si raportul de focar in Word.',
  b:'<h4>Detectia automata</h4>'+
  '<p>Aplicatia cauta singura <strong>posibile focare nedeclarate</strong>: cel putin <strong>3 cazuri cu acelasi germen, in aceeasi sectie</strong>, fiecare la cel mult 30 de zile de precedentul. Data cazului e confirmarea, altfel debutul, altfel internarea. Cazurile infirmate nu intra.</p>'+
  _mWhy('Si sectia, nu doar germenul: doua cazuri cu acelasi germen in sectii fara legatura nu sunt un focar. Gruparea doar pe germen dadea alarme false. Pragul de 3 cazuri e cel cerut de ordin.')+
  '<h4>Declararea si urmarirea</h4>'+
  _mSteps(['Din alerta, '+_mUi('Declara focar')+' preia germenul, sectia, perioada si cazurile. Manual: '+_mUi('+ Focar nou')+'.',
   'Completezi denumirea, germenul, profilul de rezistenta, debutul, sectiile implicate, cazurile IAAM legate si descrierea.',
   'In planul de masuri, fiecare actiune are responsabil, termen si status (Neinceput / In lucru / Finalizat); cele trecute de termen apar „depasit”.',
   'Statusul focarului: Suspiciune &rarr; Confirmat — activ &rarr; Sub control &rarr; Inchis.',
   '&#128196; genereaza <strong>Raportul de focar</strong> in Word, in 5 capitole.'])+
  _mTip('Detaliul unui focar arata curba epidemica (pe zile, sau pe saptamani peste 42 de zile) si tabelul cazurilor. Cardul „Zile de la ultimul caz” — peste 14 zile inseamna doua perioade de incubatie fara caz nou, argumentul pentru inchidere.')},
 en:{t:'Outbreaks',
  lead:'The outbreak register: declaration, linked cases, epidemic curve, action plan and the outbreak report in Word.',
  b:'<h4>Automatic detection</h4>'+
  '<p>The application looks for <strong>possible undeclared outbreaks</strong>: at least <strong>3 cases with the same organism in the same ward</strong>, each within 30 days of the previous one. The case date is confirmation, otherwise onset, otherwise admission. Ruled-out cases are excluded.</p>'+
  _mWhy('The ward too, not only the organism: two cases with the same organism in unrelated wards are not an outbreak. Grouping by organism alone produced false alarms. The 3-case threshold is the one required by the order.')+
  '<h4>Declaring and following up</h4>'+
  _mSteps(['From the alert, '+_mUi('Declare outbreak')+' carries over the organism, ward, period and cases. Manually: '+_mUi('+ New outbreak')+'.',
   'Fill in name, organism, resistance profile, onset, wards involved, linked HAI cases and description.',
   'In the action plan each action has a person responsible, a deadline and a status (Not started / In progress / Done); overdue ones are marked.',
   'Outbreak status: Suspicion &rarr; Confirmed — active &rarr; Under control &rarr; Closed.',
   '&#128196; generates the <strong>Outbreak report</strong> in Word, in 5 chapters.'])+
  _mTip('The outbreak detail shows the epidemic curve (by day, or by week over 42 days) and the case table. The “Days since last case” card — over 14 days means two incubation periods with no new case, the argument for closing.')}},

{id:'icd',grp:'sup',page:'icd',
 ro:{t:'Registrul ICD (Clostridioides difficile)',
  lead:'<strong>Toate</strong> cazurile de infectie cu C. difficile cerute de ordin — nu doar cele nosocomiale — cu incadrarea calculata dupa metodologia nationala si fisa unitatii pentru DSP.',
  b:'<h4>Sursa cazului — primul camp</h4>'+
  '<p>Multe cazuri vin din UPU/CPU, spitalizare de zi, ambulatoriu sau de la un laborator extern, deci pacientul nu a fost internat. Sursa schimba eticheta numarului de inregistrare (FO, registru SZ, registru UPU, registru de consultatii, buletin de analiza).</p>'+
  '<h4>Incadrarea se calculeaza singura</h4>'+
  _mTbl(['Incadrare','Cand'],[
   ['Nosocomial','Debut in spital la 48 h sau mai mult de la internare; sau debut in primele 48 h la un pacient spitalizat in ultimele 4 saptamani; sau debut la domiciliu la mai putin de 4 saptamani de la externare.'],
   ['Comunitar','Debut in primele 48 h de la internare, fara spitalizare in ultimele 4 saptamani; sau debut la domiciliu la peste 12 saptamani de la externare (ori fara externare anterioara).'],
   ['Nedeterminat','Debut la domiciliu la 4–12 saptamani de la externare.'],
   ['Recidiva','Test pozitiv la 2–8 saptamani de la sfarsitul episodului anterior. Se numara separat.']])+
  _mWhy('Regulile sunt cele din fisa de caz a metodologiei nationale, care difera putin de ECDC: un debut in spital in primele 48 h fara spitalizare recenta e <strong>comunitar</strong>, nu nedeterminat. Clauzele sunt copiate textual in cod.')+
  _mWarn('Cand datele nu ajung — lipseste locul debutului, sau data internarii la un debut in spital, sau externarea e dupa debut — cazul ramane <strong>neincadrat</strong> si se vede ca atare. O eticheta ghicita ar ajunge in raport ca si cum ar fi verificata. Poti pune incadrarea manual (apare „pus manual”).')+
  '<h4>Ce mai contine</h4>'+
  _mUl(['Carduri: Nosocomiale (cu rata la 10.000 zile-pacient), Comunitare, Nedeterminate, Recurente; filtre pe incadrare (inclusiv „Neincadrate”) si sursa.',
   'Testul de confirmare (toxine A/B, PCR, ambele), factorii de risc din Figura 1.2, forma severa, legatura cu fisa IAAM.',
   _mUi('Probe de scaun testate')+' — total testate si pozitive, pe an, de la laborator. Putine teste cu pozitivitate mare inseamna subtestare, nu incidenta mica.',
   _mUi('Fisa unitatii (Word)')+' — tabelul din Figura 1.3; paturile, externarile si zilele-pacient vin din Statistici Spital. Fiecare caz are si fisa individuala in Word.'])},
 en:{t:'C. difficile register (CDI)',
  lead:'<strong>All</strong> Clostridioides difficile infection cases required by the order — not only healthcare-associated ones — with classification computed by the national methodology and the unit sheet for the public health authority.',
  b:'<h4>Case source — the first field</h4>'+
  '<p>Many cases come from the emergency department, day hospital, outpatient clinic or an external laboratory, so the patient was never admitted. The source changes the label of the registration number.</p>'+
  '<h4>Classification is computed</h4>'+
  _mTbl(['Class','When'],[
   ['Healthcare-associated','Onset in hospital 48 h or more after admission; or onset in the first 48 h in a patient hospitalised in the last 4 weeks; or onset at home less than 4 weeks after discharge.'],
   ['Community','Onset in the first 48 h after admission with no hospitalisation in the last 4 weeks; or onset at home more than 12 weeks after discharge (or with no previous discharge).'],
   ['Indeterminate','Onset at home 4–12 weeks after discharge.'],
   ['Recurrence','Positive test 2–8 weeks after the end of the previous episode. Counted separately.']])+
  _mWhy('The rules are those of the national case form, which differs slightly from ECDC: in-hospital onset within 48 h with no recent stay is <strong>community</strong>, not indeterminate. The clauses are copied verbatim into the code.')+
  _mWarn('When data is insufficient — onset place missing, admission date missing for in-hospital onset, or discharge after onset — the case stays <strong>unclassified</strong> and is shown as such. A guessed label would reach the report as if checked. You can set it manually (marked “set manually”).')+
  '<h4>What else it holds</h4>'+
  _mUl(['Cards: Healthcare-associated (with the rate per 10,000 patient-days), Community, Indeterminate, Recurrences; filters on class (including “Unclassified”) and source.',
   'Confirmation test (toxins A/B, PCR, both), risk factors from Figure 1.2, severe forms, link to the HAI record.',
   _mUi('Stool samples tested')+' — total tested and positive per year, from the laboratory. Few tests with high positivity means under-testing, not low incidence.',
   _mUi('Unit sheet (Word)')+' — the Figure 1.3 table; beds, discharges and patient-days come from Hospital Statistics. Each case also has an individual Word record.'])}},

{id:'aes',grp:'sup',page:'aes',
 ro:{t:'Expuneri accidentale la produse biologice',
  lead:'Partea CPIAAM din expunerile accidentale ale personalului: <strong>analiza circumstantelor, factorii de risc si masurile de prevenire</strong>, plus fisele si tabelele care se transmit.',
  b:_mWhy('Medicina muncii tine registrul propriu, evaluarea expunerii, profilaxia, monitorizarea si inchiderea cazului — nimic din toate acestea nu se pastreaza aici. Persoana e identificata printr-un <strong>cod intern</strong>, fara nume si fara CNP, deci aplicatia nu produce fisa oficiala completa. <strong>Statusul vaccinal HVB</strong> e singura data de sanatate individuala despre un angajat, legata doar de cod, pentru ca ordinul cere CPIAAM sa urmareasca finalizarea schemei.')+
  '<h4>Inregistrarea unei expuneri</h4>'+
  _mSteps([_mUi('+ Expunere noua')+': codul intern, data (si ora), categoria profesionala, sectia, statusul vaccinal HVB si datele schemei postexpunere, locul, vechimea.',
   '<strong>Natura expunerii</strong>: intepare, taiere, contact cu fluid (tip si loc), aerosoli, manevra. Tipul expunerii (percutanata, mucoasa, cutanata) se deduce din raspunsuri.',
   '<strong>Mecanismul si prevenirea</strong>: mecanismul, precautiunile standard, echipamentul de protectie.',
   '<strong>Analiza circumstantelor</strong>: instrumentul, momentul in proces, mecanismul de siguranta (exista / activat), cutia pentru intepatoare (supraincarcata?), masura de prevenire.',
   '<strong>Circuitul fisei</strong>: primita, validata, transmisa la DSP.'])+
  '<h4>Ce obtii</h4>'+
  _mUl(['Carduri: total expuneri, percutanate, mucoase/cutanate, rata la 1000 zile-pacient („—” fara om-zile), fise de transmis.',
   '<strong>„Ce spun cifrele — si unde se rezolva”</strong>: constatari automate (recapisonare, cutii supraincarcate, mecanism de siguranta neactivat, fara EPP, personal nou, personal neprotejat HVB, scheme nefinalizate, expuneri repetate pe acelasi cod), fiecare cu auditul sau modulul unde se corecteaza.',
   'Distributii pe sectii, categorii profesionale, mecanism si moment.',
   _mUi('Analiza anuala (Word)')+', '+_mUi('Lista lunara pentru DSP')+' (alegi luna), '+_mUi('Fisa vaccinare (Word)')+'.'])+
  '<h4>Cele doua tabele agregate</h4>'+
  _mTbl(null,[
   ['Tabelul anual de la medicina muncii (Figura 2)','Il primeste CPIAAM; se introduce pe categorii, cu numarul de expuneri din aplicatie alaturi, pentru comparatie.'],
   ['Fisa de vaccinare a personalului (Figura 3)','O intocmeste CPIAAM pentru tot personalul angajat; se exporta in Word cu total si semnaturi.']])},
 en:{t:'Occupational exposures to biological material',
  lead:'The IPC share of staff occupational exposures: <strong>analysis of circumstances, risk factors and prevention measures</strong>, plus the forms and tables to be submitted.',
  b:_mWhy('Occupational health keeps its own register, exposure assessment, prophylaxis, follow-up and case closure — none of this is stored here. The person is identified by an <strong>internal code</strong>, with no name or national ID, so the application does not produce the complete official form. <strong>Hepatitis B vaccination status</strong> is the only individual health data item about an employee, tied only to the code, because the order asks the team to follow the completion of the schedule.')+
  '<h4>Recording an exposure</h4>'+
  _mSteps([_mUi('+ New exposure')+': internal code, date (and time), professional category, ward, HBV vaccination status and post-exposure schedule dates, place, seniority.',
   '<strong>Nature of exposure</strong>: needlestick, cut, contact with fluid (type and site), aerosols, procedure. The exposure type (percutaneous, mucosal, cutaneous) is deduced from the answers.',
   '<strong>Mechanism and prevention</strong>: mechanism, standard precautions, protective equipment.',
   '<strong>Analysis of circumstances</strong>: device, moment in the process, safety mechanism (present / activated), sharps container (overfilled?), prevention measure.',
   '<strong>Form circuit</strong>: received, validated, sent to the public health authority.'])+
  '<h4>What you get</h4>'+
  _mUl(['Cards: total exposures, percutaneous, mucosal/cutaneous, rate per 1000 patient-days (“—” without patient-days), forms to submit.',
   '<strong>“What the figures say — and where it is fixed”</strong>: automatic findings (recapping, overfilled containers, safety mechanism not activated, no PPE, new staff, staff not protected against HBV, unfinished schedules, repeated exposures on the same code), each pointing to the audit or module where it is corrected.',
   'Distributions by ward, professional category, mechanism and moment.',
   _mUi('Annual analysis (Word)')+', '+_mUi('Monthly list for public health')+' (choose the month), '+_mUi('Vaccination sheet (Word)')+'.'])+
  '<h4>The two aggregate tables</h4>'+
  _mTbl(null,[
   ['Annual table from occupational health (Figure 2)','Received by the team; entered by category, with the application exposure count alongside for comparison.'],
   ['Staff vaccination sheet (Figure 3)','Drawn up by the team for all employed staff; exported to Word with totals and signatures.']])}},

{id:'statistici',grp:'sup',page:'statistici',
 ro:{t:'Statistici Spital',
  lead:'<strong>Citeste asta chiar daca sari peste rest.</strong> Aici se introduc om-zilele — numitorul tuturor ratelor din aplicatie. Fara ele, ratele apar „—” peste tot, inclusiv in Raportul Anual.',
  b:'<h4>Ce se introduce, lunar</h4>'+
  _mUl(['<strong>Date totale spital</strong>: om-zile de spitalizare, pacienti externati, pacienti internati, numarul mediu de paturi. Vin de la serviciul de statistica.',
   '<strong>Zile-dispozitiv</strong> (sectiune pliabila): implicit sonda urinara, cateter venos central, ventilatie mecanica — lista se schimba din Configurare &rarr; Introducere date.',
   '<strong>Detalii pe sectie</strong>: om-zile si externati pe luna, pentru sectii, compartimente si spitalizare de zi.',
   '<strong>Ambulatoriu</strong>: totalul consultatiilor pe luna si, optional, defalcarea pe cabinete.'])+
  _mWarn('Indicatorii se recalculeaza dupa '+_mUi('Salveaza')+'. Nu uita sa salvezi inainte sa pleci de pe pagina.')+
  '<h4>Ce se calculeaza</h4>'+
  _mUl(['Cazuri IAAM (fara infirmate), incidenta la 100 de externati, rata la 1000 de zile-pacient, rata de atac MRSA la 100 de internati — pe trimestre, anual si pe sectii (pe <strong>sectia de dobandire</strong>).',
   '<strong>Rate asociate dispozitivului</strong> (CAUTI, CLABSI, VAP), la 1000 de zile-dispozitiv.'])+
  _mWhy('La ratele pe dispozitiv se numara doar <strong>infectia de situs</strong> a dispozitivului (infectie urinara la sonda, bacteriemie la cateter, pneumonie la ventilatie), nu orice IAAM a unui pacient care avea dispozitivul.')+
  _mTip(_mUi('Export pentru site')+' pregateste indicatorii pentru publicare. '+_mUi('Sterge tot anul')+' goleste datele anului ales, cu confirmare.')},
 en:{t:'Hospital Statistics',
  lead:'<strong>Read this even if you skip the rest.</strong> Patient-days are entered here — the denominator of every rate in the application. Without them rates show “—” everywhere, including the Annual Report.',
  b:'<h4>What to enter, monthly</h4>'+
  _mUl(['<strong>Hospital totals</strong>: patient-days, discharges, admissions, average beds. They come from the statistics department.',
   '<strong>Device-days</strong> (collapsible): by default urinary catheter, central venous catheter, mechanical ventilation — the list is changed in Settings &rarr; Data entry.',
   '<strong>Per-ward detail</strong>: patient-days and discharges per month for wards, departments and day hospital.',
   '<strong>Outpatients</strong>: monthly consultations and, optionally, per clinic.'])+
  _mWarn('Indicators are recomputed after '+_mUi('Save')+'. Remember to save before leaving the page.')+
  '<h4>What is computed</h4>'+
  _mUl(['HAI cases (excluding ruled out), incidence per 100 discharges, rate per 1000 patient-days, MRSA attack rate per 100 admissions — by quarter, year and ward (the <strong>ward of acquisition</strong>).',
   '<strong>Device-associated rates</strong> (CAUTI, CLABSI, VAP) per 1000 device-days.'])+
  _mWhy('Device rates count only the device <strong>site infection</strong> (urinary infection with a catheter, bloodstream infection with a line, pneumonia with ventilation), not any HAI of a patient who had the device.')+
  _mTip(_mUi('Export for website')+' prepares the indicators for publication. '+_mUi('Delete whole year')+' clears the chosen year, with confirmation.')}},

// ═══ IGIENA SI MEDIU ═══
{id:'autocontrol',grp:'igi',page:'autocontrol',
 ro:{t:'Autocontrol microbiologic (cu ATP, UV si harta de risc)',
  lead:'Probele de autocontrol si unde lipsesc. Pagina are trei file de tip — '+_mUi('&#128300; Probe Microbiologice')+', '+_mUi('&#9889; ATP / Proteine')+', '+_mUi('&#128161; Testare UV')+' — iar deasupra filtrul de perioada: Anul complet, T1–T4.',
  b:'<h4>Probele microbiologice — patru file</h4>'+
  _mTbl(null,[
   ['Prezentare','Carduri (Total probe, Conformitate, Acoperire sectii, Acoperire tipuri, NC recurente), apoi <strong>graficul probelor microbiologice pe tip de proba</strong> (deschis; lista <strong>Structuri</strong> il restrange la Spital, Ambulatoriu sau Spitalizare de zi; ATP-ul si testele de proteine nu intra, sunt alt registru) si <strong>matricea de acoperire</strong>: sectiile pe randuri, tipurile de probe pe coloane, separat pentru Spital / Spitalizare de zi / Ambulatoriu.'],
   ['Planificare','Lista de facut pentru perioada aleasa: (1) neconformitati de re-testat, (2) combinatii nerecoltate in perioada, (3) combinatii nerecoltate de peste 6 luni sau niciodata. Fiecare cu data si '+_mUi('&#128197; Salveaza')+', sau '+_mUi('Salveaza planificarea in Calendar')+' pentru toate.'],
   ['Probe','Tabelul probelor, 50 pe pagina (butoanele de pagina sunt si deasupra, si sub tabel), sortabil, cu filtre (inclusiv „cu DSP / fara DSP”) si cautare dupa <strong>Nr. inregistrare</strong> — merge si o parte din numar, fara spatii sau majuscule. '+_mUi('+ Adauga Proba')+', '+_mUi('Import CSV')+', '+_mUi('Export CSV')+'.'],
   ['Harta de risc','Punctele de risc pe sectii: nivel (inalt / mediu / scazut), zona, puncte critice, frecventa de recoltare, masuri de control, data revizuirii. '+_mUi('+ Adauga punct de risc')+' si export Word.']])+
  '<h4>Culorile matricei</h4>'+
  _mUl(['<span class="man-dot" style="background:#0FA976"></span><strong>✓</strong> Toate conforme','<span class="man-dot" style="background:#F59E0B"></span><strong>!</strong> Cu neconformitati, pana la 25 %','<span class="man-dot" style="background:#EF4444"></span><strong>!!</strong> Peste 25 % neconforme','<span class="man-dot" style="background:#CBD5E1"></span>„—” Netestat — <strong>cea mai importanta celula</strong>: arata unde nu s-a recoltat','N/A — tipul de proba nu se aplica sectiei (setat in Configurare)'])+
  '<p>Langa cifra (numarul de probe) fiecare celula are si simbolul starii — ✓, ! sau !! —, ca starea sa se poata citi si fara culori (de exemplu de catre cineva care nu deosebeste verdele de rosu). Cu mouse-ul peste celula apare starea in cuvinte.</p>'+
  '<p>Pastilele de deasupra fiecarei matrice filtreaza celulele: Toate / Conforme / Cu neconformitati / NC &gt;25 % / Netestat. Click pe o celula arata probele, iar <strong>click pe o proba din fereastra</strong> te duce la ea in fila Probe (filtrata pe acea celula, cu randul evidentiat).</p>'+
  '<h4>Dialogul unei probe</h4>'+
  _mUl(['Nr. inregistrare, data, sectia, tipul, rezultatul; la neconforme UFC si germenul (lista sau „Altul”); daca proba e recoltata de DSP.',
   _mUi('Salveaza + Noua')+' pastreaza tipul, sectia, data, marcajul DSP si numarul — util cand introduci un buletin cu multe probe.'])+
  '<h4>ATP, teste de proteine si UV</h4>'+
  _mUl(['<strong>ATP</strong>: rezultatul e conform cand RLU e sub pragul suprafetei (praguri in '+_mUi('Configureaza suprafete')+'), cu citire repetata optionala.',
   '<strong>Teste rapide de proteine</strong> (colorimetric, de ex. Pro-Check): in aceeasi fila, cu '+_mUi('+ Adauga test')+' si „Tipul testului” = proteine. „Tip proba” se alege din aceeasi lista ca la probele microbiologice (Configurare → Tipuri probe), fara cele la care testul nu are sens: apa, aeromicroflora, testele biologice de sterilizare. Se alege culoarea citita pe tampon: <strong>curat</strong> = conform; <strong>atentie</strong> si <strong>proteine prezente</strong> = neconform. Optional: retestul dupa recuratare, lotul kitului si nr. de inregistrare. Ca la probele microbiologice, '+_mUi('Salveaza + Noua')+' salveaza testul si deschide imediat altul cu tipul, data, sectia, suprafata, nr. de inregistrare si lotul pastrate.',
   '<strong>UV</strong>: Pass / Fail ales de evaluator, fara prag.',
   'Listele ATP / Proteine si Testare UV au, ca tabelul de probe, cate 50 de randuri pe pagina, cu butoanele de pagina deasupra si sub tabel; cand schimbi un filtru, lista revine la prima pagina.'])+
  _mWhy('Testul de proteine arata <strong>reziduurile proteice</strong> ramase dupa curatare, deci <strong>curatenia, nu dezinfectia</strong>, si nu inlocuieste probele microbiologice. „Atentie” inseamna ca suprafata se recurata si se retesteaza: se numara la neconforme, dar apare si separat („din care atentie”). ATP-ul si proteinele au carduri si randuri separate in rapoarte — nu se aduna niciodata intr-o singura cifra.')+
  _mTip('Rapoartele (Word, Excel cu date brute si pivot pe tipuri si pe sectii, analiza AI) sunt in <strong>Generare Rapoarte &rarr; Analiza Autocontrol</strong>. Raportul Word cuprinde si ATP, si UV.')},
 en:{t:'Microbiological quality control (with ATP, UV and risk map)',
  lead:'Quality control samples and where they are missing. The page has three type tabs — '+_mUi('&#128300; Microbiological samples')+', '+_mUi('&#9889; ATP / Proteins')+', '+_mUi('&#128161; UV testing')+' — with the period filter above: Full year, Q1–Q4.',
  b:'<h4>Microbiological samples — four tabs</h4>'+
  _mTbl(null,[
   ['Overview','Cards (Total samples, Compliance, Ward coverage, Type coverage, Recurrent non-compliance), then the <strong>chart of microbiological samples by sample type</strong> (open; the <strong>Structures</strong> list narrows it to Hospital, Outpatient or Day hospital; ATP and protein tests are a separate register and are not counted) and the <strong>coverage matrix</strong>: wards in rows, sample types in columns, separately for Hospital / Day hospital / Outpatients.'],
   ['Planning','To-do list for the chosen period: (1) non-compliances to re-test, (2) combinations not sampled in the period, (3) combinations not sampled for over 6 months or never. Each with a date and '+_mUi('&#128197; Save')+', or '+_mUi('Save planning to Calendar')+' for all.'],
   ['Samples','The sample table, 50 per page (page buttons both above and below the table), sortable, with filters (including “with / without public health”) and a search by <strong>registration number</strong> — part of the number also works, ignoring spaces and case. '+_mUi('+ Add sample')+', '+_mUi('Import CSV')+', '+_mUi('Export CSV')+'.'],
   ['Risk map','Risk points per ward: level (high / medium / low), zone, critical points, sampling frequency, control measures, review date. '+_mUi('+ Add risk point')+' and Word export.']])+
  '<h4>Matrix colours</h4>'+
  _mUl(['<span class="man-dot" style="background:#0FA976"></span><strong>✓</strong> All compliant','<span class="man-dot" style="background:#F59E0B"></span><strong>!</strong> Non-compliant, up to 25 %','<span class="man-dot" style="background:#EF4444"></span><strong>!!</strong> Over 25 % non-compliant','<span class="man-dot" style="background:#CBD5E1"></span>“—” Not tested — <strong>the most important cell</strong>: shows where nothing was sampled','N/A — the sample type does not apply to the ward (set in Settings)'])+
  '<p>Next to the number (of samples) each cell also shows the status symbol — ✓, ! or !! — so the status can be read without colours (for example by someone who cannot tell green from red). Hovering over a cell shows the status in words.</p>'+
  '<p>The pills above each matrix filter the cells. Clicking a cell shows its samples, and <strong>clicking a sample in that window</strong> takes you to it in the Samples tab (filtered on that cell, with the row highlighted).</p>'+
  '<h4>The sample dialog</h4>'+
  _mUl(['Register no., date, ward, type, result; for non-compliant CFU and organism (list or “Other”); whether the sample was taken by public health.',
   _mUi('Save + New')+' keeps type, ward, date, public health flag and number — useful when entering a report with many samples.'])+
  '<h4>ATP, protein tests and UV</h4>'+
  _mUl(['<strong>ATP</strong>: compliant when RLU is below the surface threshold (thresholds in '+_mUi('Configure surfaces')+'), with an optional repeat reading.',
   '<strong>Rapid protein tests</strong> (colorimetric, e.g. Pro-Check): in the same tab, with '+_mUi('+ Add test')+' and “Test type” = protein. “Sample type” comes from the same list as microbiological samples (Settings → Sample types), without those where the test makes no sense: water, air sampling, biological sterilisation tests. Choose the colour read on the swab: <strong>clean</strong> = compliant; <strong>caution</strong> and <strong>protein present</strong> = non-compliant. Optional: the retest after re-cleaning, the kit lot and the registration number. As with microbiological samples, '+_mUi('Save + New')+' saves the test and opens another one keeping the type, date, ward, surface, registration number and lot.',
   '<strong>UV</strong>: Pass / Fail chosen by the evaluator, no threshold.',
   'The ATP / Proteins and UV testing lists have, like the sample table, 50 rows per page, with the page buttons above and below the table; changing a filter returns the list to the first page.'])+
  _mWhy('The protein test shows <strong>protein residues</strong> left after cleaning, so it checks <strong>cleaning, not disinfection</strong>, and does not replace microbiological samples. “Caution” means the surface is re-cleaned and retested: it counts as non-compliant but is also shown separately (“of which caution”). ATP and protein tests have separate cards and rows in reports — they are never added into one figure.')+
  _mTip('Reports (Word, Excel with raw data and pivots by type and ward, AI analysis) are in <strong>Generate reports &rarr; Quality control analysis</strong>. The Word report includes ATP and UV.')}},

{id:'biocide',grp:'igi',page:'biocide',
 ro:{t:'Biocide',
  lead:'Produsele biocide ale spitalului: stocuri si consum in lei, avizele cu data de expirare, documentele fiecarui produs si ghidul de utilizare.',
  b:'<h4>Miscari si stocuri</h4>'+
  _mUl([_mUi('+ Inregistrare')+': stoc initial, intrare sau iesire, pe luna, cu lot, cantitate si valoare in lei. '+_mUi('Import Excel')+' preia balanta de stocuri.',
   'Carduri: Stoc initial, Intrari, Consum, Stoc final (lei). Tabelul „Sumar stocuri” marcheaza produsele Epuizat / Scazut / OK.',
   'Fiecare produs are cardul lui, colorat dupa clasa TP, cu „Balanta detaliata” si miscarile lunare. Filtre: cautare, tip miscare, TP, luna.'])+
  '<h4>Avize si documente</h4>'+
  _mUl(['<strong>Avize produs</strong>: numar si valabilitate. Cele expirate sau care expira in 30 de zile apar in clopotel si pe Dashboard.',
   '<strong>Documente produs</strong>: aviz, fisa tehnica, fisa cu date de securitate, altele — cu &#128065; vezi, &#11015; descarca, &#128465; sterge.'])+
  _mWarn('Documentele se pastreaza in <strong>folderul de atasamente</strong> de pe disc. Fara el conectat (Configurare &rarr; Date &amp; Backup &rarr; Stocare atasamente), nu se pot incarca.')+
  '<h4>Produsul si ghidul</h4>'+
  _mUl(['In editorul produsului: protocolul, profilurile de utilizare, '+_mUi('Aplica template')+' din sabloanele predefinite si unirea cu alt produs (cand acelasi produs a fost introdus de doua ori).',
   _mUi('Genereaza Ghid')+' produce ghidul de utilizare a biocidelor, pentru printare sau PDF.'])},
 en:{t:'Biocides',
  lead:'The hospital biocide products: stock and consumption in lei, permits with expiry, product documents and the usage guide.',
  b:'<h4>Movements and stock</h4>'+
  _mUl([_mUi('+ Record')+': opening stock, entry or exit, per month, with lot, quantity and value. '+_mUi('Import Excel')+' loads the stock balance.',
   'Cards: Opening stock, Entries, Consumption, Closing stock. The “Stock summary” table marks products Out / Low / OK.',
   'Each product has its own card, coloured by TP class, with the detailed balance and monthly movements. Filters: search, movement type, TP, month.'])+
  '<h4>Permits and documents</h4>'+
  _mUl(['<strong>Product permits</strong>: number and validity. Expired ones, or those expiring within 30 days, appear in the bell and on the Dashboard.',
   '<strong>Product documents</strong>: permit, technical sheet, safety data sheet, other — with &#128065; view, &#11015; download, &#128465; delete.'])+
  _mWarn('Documents are kept in the <strong>attachments folder</strong> on disk. Without it connected (Settings &rarr; Data &amp; Backup &rarr; Attachment storage) they cannot be uploaded.')+
  '<h4>The product and the guide</h4>'+
  _mUl(['In the product editor: protocol, usage profiles, '+_mUi('Apply template')+' from the predefined templates and merging with another product (when the same product was entered twice).',
   _mUi('Generate guide')+' produces the biocide usage guide, for printing or PDF.'])}},

{id:'deseuri',grp:'igi',page:'deseuri',
 ro:{t:'Deseuri medicale',
  lead:'Cantitatile lunare pe coduri de deseu, indicatorii pe zi-pacient si necesarul de recipiente pana la sfarsitul anului.',
  b:'<h4>Introducerea</h4>'+
  _mUl(['Un singur tabel: codurile pe randuri, cele 12 luni pe coloane, plus TOTAL. Valoarea se salveaza la iesirea din celula.',
   'Unitatea e intotdeauna <strong>kg</strong>.',
   'Codurile implicite: 18 01 01 – 18 01 10 si codurile municipale 20 01 01, 20 01 08, 20 03 01. Fiecare are categoria lui (periculos / nepericulos / reciclabil); cele standard se pot dezactiva, cele adaugate de tine se pot sterge.'])+
  '<h4>Indicatori si prognoza</h4>'+
  _mUl(['kg deseuri la 1000 de zile de spitalizare si kg pe pacient externat — au nevoie de Statistici Spital.',
   '<strong>Necesar recipiente pentru lunile ramase</strong>, cu cost, din consumul de pana acum si catalogul de recipiente.',
   '<strong>Catalogul recipientelor</strong> (Ord. MS 1226/2012): '+_mUi('+ Adauga recipient')+' sau '+_mUi('&#128202; Pre-populeaza categorii standard')+'.'])+
  _mTip('Raportul Word si analiza AI sunt in <strong>Generare Rapoarte &rarr; Analiza Deseuri</strong>.')},
 en:{t:'Medical waste',
  lead:'Monthly quantities by waste code, per patient-day indicators and the container need until the end of the year.',
  b:'<h4>Data entry</h4>'+
  _mUl(['A single table: codes in rows, the 12 months in columns, plus TOTAL. A value is saved when you leave the cell.',
   'The unit is always <strong>kg</strong>.',
   'Default codes: 18 01 01 – 18 01 10 and municipal codes 20 01 01, 20 01 08, 20 03 01. Each has a category (hazardous / non-hazardous / recyclable); standard ones can be deactivated, your own can be deleted.'])+
  '<h4>Indicators and forecast</h4>'+
  _mUl(['kg waste per 1000 patient-days and kg per discharged patient — they need Hospital Statistics.',
   '<strong>Containers needed for the remaining months</strong>, with cost, from consumption so far and the container catalogue.',
   '<strong>Container catalogue</strong>: '+_mUi('+ Add container')+' or '+_mUi('&#128202; Pre-fill standard categories')+'.'])+
  _mTip('The Word report and AI analysis are in <strong>Generate reports &rarr; Waste analysis</strong>.')}},

// ═══ ANTIBIOTICE ═══
{id:'pps',grp:'atb',page:'pps',
 ro:{t:'PPS — studiul de prevalenta de moment',
  lead:'Rezultatele studiului PPS (IAAM si utilizarea antimicrobienelor), preluate din <strong>HelicsWin.Net</strong> sau introduse pe sectii, cu raportul Word pe tabelele ECDC.',
  b:'<h4>Calea recomandata: importul din HelicsWin.Net</h4>'+
  _mSteps(['In HelicsWin.Net: Export &rarr; <strong>Export in Microsoft Access format</strong> (fisier .mdb).',
   'In aplicatie: '+_mUi('&#128190; Import HelicsWin .mdb (ECDC)')+' si alegi fisierul.',
   'Sectiile se potrivesc automat dupa nume; una nepotrivita isi pastreaza codul HelicsWin (ex. SURGEN). Daca anul studiului difera de anul din bara, aplicatia intreaba.',
   'Dupa import apare banda verde cu '+_mUi('Detalii ECDC')+' (IAAM pe situri, markeri MRSA / C3G / carbapeneme, top 10 antibiotice, indicatii) si &#128465; pentru stergerea importului.'])+
  _mTip('Primul import descarca automat un backup JSON. Reimportul aceluiasi an inlocuieste randurile generate de importul anterior, nu le dubleaza. Un fisier .mdb gol e refuzat fara nicio modificare.')+
  '<h4>Introducerea manuala</h4>'+
  '<p>'+_mUi('+ Adauga Sectie manual')+': un rand agregat pe sectie — data PPS, pacienti evaluati, pacienti cu antibiotice, IAAM identificate, prescriptii, indicatie documentata. Nu se introduc pacienti individuali. Exista si '+_mUi('&#128194; Import CSV/XML')+' cu totaluri pe sectie.</p>'+
  '<h4>Ce obtii</h4>'+
  _mUl(['Carduri: pacienti evaluati, prevalenta antibioticelor (AU %), prevalenta IAAM, indicatie documentata (tinta 80 %).',
   'Antetul studiului (data, coordonator, observatii) si graficele „AU % per sectie” si „Comparatie multi-an PPS”.',
   _mUi('&#128196; Export Word')+': tabelele ECDC II.1, II.3, II.6, III.1, III.2, factorii de risc si concluziile. Fara import .mdb iese un raport simplificat, din randurile pe sectii.'])},
 en:{t:'PPS — point prevalence survey',
  lead:'The PPS results (HAI and antimicrobial use), taken from <strong>HelicsWin.Net</strong> or entered per ward, with the Word report on the ECDC tables.',
  b:'<h4>Recommended: import from HelicsWin.Net</h4>'+
  _mSteps(['In HelicsWin.Net: Export &rarr; <strong>Export in Microsoft Access format</strong> (.mdb file).',
   'In the application: '+_mUi('&#128190; Import HelicsWin .mdb (ECDC)')+' and choose the file.',
   'Wards are matched by name; an unmatched one keeps its HelicsWin code (e.g. SURGEN). If the survey year differs from the top-bar year, the application asks.',
   'After import a green band shows '+_mUi('ECDC details')+' (HAI by site, MRSA / C3G / carbapenem markers, top 10 antibiotics, indications) and &#128465; to delete the import.'])+
  _mTip('The first import downloads a JSON backup automatically. Re-importing the same year replaces the rows of the previous import instead of doubling them. An empty .mdb is refused with no change.')+
  '<h4>Manual entry</h4>'+
  '<p>'+_mUi('+ Add ward manually')+': one aggregate row per ward — PPS date, patients surveyed, patients on antibiotics, HAI found, prescriptions, documented indication. Individual patients are not entered. There is also '+_mUi('&#128194; Import CSV/XML')+' with per-ward totals.</p>'+
  '<h4>What you get</h4>'+
  _mUl(['Cards: patients surveyed, antibiotic prevalence (AU %), HAI prevalence, documented indication (target 80 %).',
   'Survey header (date, coordinator, notes) and the “AU % per ward” and “Multi-year PPS comparison” charts.',
   _mUi('&#128196; Export Word')+': ECDC tables II.1, II.3, II.6, III.1, III.2, risk factors and conclusions. Without a .mdb import a simplified report is built from the ward rows.'])}},

{id:'consum',grp:'atb',page:'consum_atb',
 ro:{t:'Consum antibiotice',
  lead:'Consumul de antibiotice in DDD si pe clasele AWaRe ale OMS, densitatea la 100 de zile-pacient si evidenta avizarilor pentru antibioticele restrictionate.',
  b:'<h4>Introducere si import</h4>'+
  _mUl([_mUi('+ Adauga Consum')+': luna, sectia, antibioticul (cod ATC), cantitatea in <strong>grame</strong>, calea; optional medicul curant.',
   _mUi('Import Date')+' recunoaste singur structura fisierului de la farmacie (.xlsx, .xls, HTML), inclusiv o coloana de medic.'])+
  _mTip('<strong>DDD si clasa AWaRe nu se introduc — se calculeaza</strong> din codul ATC si grame.')+
  _mWarn('Importul <strong>adauga</strong>, nu inlocuieste. Daca exista deja date pe lunile din fisier, aplicatia te avertizeaza — acelasi fisier importat de doua ori ar dubla consumul.')+
  '<h4>Ce obtii</h4>'+
  _mUl(['Perioada: an, T1–T4, S1/S2. Carduri AWaRe cu tinta OMS (cel putin 60 % Access) si graficul „Distributie AWaRe”.',
   'DDD la 100 de zile-pacient, cu numitorul din Statistici Spital („—” fara om-zile).',
   '„Comparatie ESAC-Net”: compara doar procentele AWaRe. Densitatea spitalului si referinta ESAC-Net (date comunitare) se afiseaza separat, fiecare in unitatea ei — nu se pot compara direct.',
   '„Consum pe medic curant” si „Durata medie a terapiei” — durata vine doar din fisele IAAM (pasul 6), nu e o medie pe tot spitalul.',
   _mUi('Raport Word')+' si analiza AI si din Generare Rapoarte.'])+
  '<h4>Avizarea antibioticelor restrictionate</h4>'+
  '<p>Lista celor care cer avizare e o <strong>decizie a spitalului</strong>: Configurare &rarr; Introducere date &rarr; Antibiotice cu avizare, cu butonul '+_mUi('Incarca sugestia WHO Reserve')+' ca punct de pornire. In panoul de avizari: '+_mUi('+ Adauga avizare')+' (data, nr. FO, sectia, solicitant, avizat de, decizie, durata, indicatie). Aplicatia semnaleaza antibioticele din lista consumate fara nicio avizare si antibioticele Reserve care nu sunt pe lista.</p>'},
 en:{t:'Antibiotic consumption',
  lead:'Antibiotic consumption in DDD and by WHO AWaRe class, density per 100 patient-days and the approval record for restricted antibiotics.',
  b:'<h4>Entry and import</h4>'+
  _mUl([_mUi('+ Add consumption')+': month, ward, antibiotic (ATC code), quantity in <strong>grams</strong>, route; optionally the physician.',
   _mUi('Import data')+' recognises the pharmacy file structure on its own (.xlsx, .xls, HTML), including a physician column.'])+
  _mTip('<strong>DDD and AWaRe class are not entered — they are computed</strong> from the ATC code and grams.')+
  _mWarn('The import <strong>adds</strong>, it does not replace. If data already exists for the months in the file, the application warns you — the same file imported twice would double consumption.')+
  '<h4>What you get</h4>'+
  _mUl(['Period: year, Q1–Q4, H1/H2. AWaRe cards with the WHO target (at least 60 % Access) and the “AWaRe distribution” chart.',
   'DDD per 100 patient-days, with the denominator from Hospital Statistics (“—” without patient-days).',
   '“ESAC-Net comparison”: compares only the AWaRe percentages. Hospital density and the ESAC-Net reference (community data) are shown separately, each in its own unit — they cannot be compared directly.',
   '“Consumption by physician” and “Average therapy duration” — duration comes only from HAI records (step 6), not a hospital-wide average.',
   _mUi('Word report')+' and AI analysis also from Generate reports.'])+
  '<h4>Restricted antibiotic approvals</h4>'+
  '<p>The list requiring approval is a <strong>hospital decision</strong>: Settings &rarr; Data entry &rarr; Antibiotics requiring approval, with '+_mUi('Load WHO Reserve suggestion')+' as a starting point. In the approvals panel: '+_mUi('+ Add approval')+' (date, record no., ward, requested by, approved by, decision, duration, indication). The application flags listed antibiotics consumed with no approval and Reserve antibiotics missing from the list.</p>'}},

{id:'antibiograma',grp:'atb',page:'antibiograma',
 ro:{t:'Antibiograma locala si importul de laborator',
  lead:'Profilul local de rezistenta, construit din rezultatele importate de la laborator. Tot aici intra datele folosite de Alertele XDR si de Raportul microbiologic.',
  b:'<h4>Importul</h4>'+
  _mSteps([_mUi('&#128194; Import Date Laborator')+' si alegi fisierul: .xlsx, .xls, .ods, .csv, .txt, .html sau .docx. Tipul se recunoaste dupa continut, nu dupa extensie; PDF, imagini sau arhive sunt refuzate cu explicatie.',
   'Coloanele se recunosc singure (inclusiv registrul de rezultate eSpital). Daca nu e corect: '+_mUi('Nu e corect — mapez manual')+'. Maparea se poate salva ca profil, pentru urmatoarele importuri.',
   'Alegi <strong>forma datelor</strong>: tabelar (un izolat pe rand), registru (probele negative sunt sarite) sau text narativ.',
   'Dai o eticheta importului si apesi '+_mUi('Importa')+'. La final vezi cate izolate au intrat, cate s-au sarit si eventualele alerte XDR.'])+
  _mWarn('<strong>Verificarile de continut opresc importul</strong> daca o coloana obligatorie lipseste, daca „germenul” e plin de numere, daca rezultatul nu contine S/I/R, sau daca pare un germen diferit pe fiecare rand. Altfel ai avea „480 izolate importate” si o matrice goala.')+
  _mWhy('<strong>Din buletin se pastreaza doar initialele, data nasterii si sexul.</strong> Daca fisierul are CNP, data nasterii si sexul se calculeaza din el in memorie, iar CNP-ul nu se salveaza.')+
  '<h4>Matricea de sensibilitate</h4>'+
  _mUl(['Germeni pe randuri, antibiotice pe coloane, procentul de sensibilitate: verde de la 80 %, galben 50–79 %, rosu sub 50 %; „*” = sub 10 izolate.',
   'Filtre: an, perioada (T1–T4), sectie, tip de proba, sursa (toate / doar IAAM / doar non-IAAM).',
   '<strong>Primul izolat/pacient</strong> (recomandat): pacientul e recunoscut dupa initiale + data nasterii + sex, iar specia separat — un pacient testat repetat nu se numara de mai multe ori.'])+
  '<h4>Corecturi si export</h4>'+
  _mUl([_mUi('Denumiri nerecunoscute')+': potrivesti denumirile de antibiotice ale laboratorului cu cele din aplicatie.',
   'Un izolat gresit nu se editeaza: in <strong>Istoric Importuri Laborator</strong>, &#128465; sterge tot lotul (si de pe celelalte calculatoare, la sincronizare), apoi reimporti fisierul corectat.',
   'Duplicatele (an + buletin + germen) sunt sarite; izolatele se leaga de cazurile IAAM prin numarul buletinului.',
   _mUi('Export Word')+' si '+_mUi('Export WHONET (CSV)')+' — un CSV in stilul WHONET, cu codurile ATC pe coloane, de prelucrat mai departe.'])},
 en:{t:'Local antibiogram and laboratory import',
  lead:'The local resistance profile, built from results imported from the laboratory. The data used by the XDR alerts and the Microbiology report comes in here too.',
  b:'<h4>The import</h4>'+
  _mSteps([_mUi('&#128194; Import laboratory data')+' and choose the file: .xlsx, .xls, .ods, .csv, .txt, .html or .docx. The type is recognised from content, not extension; PDF, images or archives are refused with an explanation.',
   'Columns are recognised automatically (including the eSpital results register). If wrong: '+_mUi('Not correct — map manually')+'. The mapping can be saved as a profile for later imports.',
   'Choose the <strong>data shape</strong>: tabular (one isolate per row), register (negative samples skipped) or narrative text.',
   'Label the import and press '+_mUi('Import')+'. At the end you see how many isolates went in, how many were skipped and any XDR alerts.'])+
  _mWarn('<strong>Content checks stop the import</strong> if a required column is missing, the “organism” column is full of numbers, the result has no S/I/R, or there seems to be a different organism on every row. Otherwise you would get “480 isolates imported” and an empty matrix.')+
  _mWhy('<strong>Only initials, date of birth and sex are kept from the report.</strong> If the file has a national ID, date of birth and sex are derived from it in memory and the ID is not saved.')+
  '<h4>The susceptibility matrix</h4>'+
  _mUl(['Organisms in rows, antibiotics in columns, susceptibility %: green from 80 %, yellow 50–79 %, red below 50 %; “*” = fewer than 10 isolates.',
   'Filters: year, period (Q1–Q4), ward, sample type, source (all / HAI only / non-HAI only).',
   '<strong>First isolate per patient</strong> (recommended): the patient is recognised by initials + date of birth + sex, and the species separately — a repeatedly tested patient is not counted several times.'])+
  '<h4>Corrections and export</h4>'+
  _mUl([_mUi('Unrecognised names')+': match the laboratory antibiotic names to the application ones.',
   'A wrong isolate is not edited: in <strong>Laboratory import history</strong>, &#128465; deletes the whole batch (on other computers too, at sync), then re-import the corrected file.',
   'Duplicates (year + report + organism) are skipped; isolates link to HAI cases by report number.',
   _mUi('Export Word')+' and '+_mUi('Export WHONET (CSV)')+' — a WHONET-style CSV with ATC codes as columns, for further processing.'])}},

{id:'xdr',grp:'atb',page:'xdr',
 ro:{t:'Alerte XDR / PDR si C. auris',
  lead:'Clasificarea MDR / XDR / PDR a izolatelor importate (Magiorakos et al., ECDC/CDC 2012) si <strong>ce trebuie raportat la DSP</strong>: XDR confirmat, suspiciunea de PDR si orice <em>Candida (Candidozyma) auris</em>, chiar un singur caz.',
  b:'<h4>Pasii</h4>'+
  _mSteps(['Importi rezultatele ('+_mUi('&#128194; Import date laborator')+' — acelasi dialog ca la Antibiograma) si alegi perioada: anul intreg sau T1–T4.',
   'In fila <strong>De raportat la DSP</strong>, '+_mUi('+')+' trece cazul in registru, precompletat; &#9998; daca e deja trecut.',
   _mUi('Export registrul DSP (Excel)')+' pentru transmitere.',
   'Lista „Posibil XDR” merge la <strong>laborator</strong>, cu '+_mUi('Export solicitarea (Excel)')+': acolo lipsesc categorii testate.',
   'In <strong>Registrul de alerte</strong> urmaresti statusul (initial / in monitorizare / inchis) si datele de raportare si inchidere.'])+
  '<h4>Ce inseamna fiecare incadrare</h4>'+
  _mTbl(null,[
   ['MDR','Nesensibil la cel putin un agent din 3 sau mai multe categorii. Un MRSA e intotdeauna MDR. MDR <strong>nu</strong> se raporteaza aici — doar un focar, din modulul Focare.'],
   ['XDR','Nesensibil in toate categoriile, cu exceptia a cel mult doua. Confirmat cand cel putin 70 % din categorii si toate categoriile-cheie au fost testate; „confirmat partial” sub 90 %.'],
   ['Posibil XDR','Profil compatibil, dar antibiograma incompleta — se cere laboratorului testarea categoriilor lipsa.'],
   ['Suspiciune PDR','Nesensibil la toti agentii testati, cu acoperire de cel putin 90 %. Se raporteaza la DSP.'],
   ['&#9873; PDR 2028','Marcheaza izolatele care ar fi „possibly PDR” dupa Reg. (UE) 2026/2097, aplicabil de la 1.07.2028.']])+
  _mWhy('„I” (sensibil la expunere crescuta) se numara ca <strong>nesensibil</strong> la clasificare, cum cer Magiorakos si regulamentul UE. Rezistentele naturale ale speciei (EUCAST v1.2) nu se numara.')+
  _mWarn('<strong>Clasificarea depinde de laborator.</strong> Pe exporturile care marcheaza doar rezistentele (fara S), XDR si PDR nu se pot confirma, iar izolatele raman „posibil XDR”; MDR ramane valid. Solutia e un export cu S/I/R complet de la laborator. Pagina spune pe ecran cand lotul e incomplet.')+
  _mTip('Filele <strong>Multirezistenta (MDR)</strong> (cel putin MDR vs MDR ca clasa exclusiva, pe germeni, sectii si probe), <strong>Toate izolatele</strong>, <strong>Diagnostic potrivire</strong> (denumirile de antibiotice nerecunoscute) si <strong>Tabele de referinta</strong> completeaza pagina.')},
 en:{t:'XDR / PDR and C. auris alerts',
  lead:'MDR / XDR / PDR classification of imported isolates (Magiorakos et al., ECDC/CDC 2012) and <strong>what must be reported to public health</strong>: confirmed XDR, suspected PDR and any <em>Candida (Candidozyma) auris</em>, even a single case.',
  b:'<h4>Steps</h4>'+
  _mSteps(['Import results ('+_mUi('&#128194; Import laboratory data')+' — the same dialog as the Antibiogram) and choose the period: full year or Q1–Q4.',
   'In the <strong>To report</strong> tab, '+_mUi('+')+' enters the case in the register, pre-filled; &#9998; if already entered.',
   _mUi('Export public health register (Excel)')+' for submission.',
   'The “Possible XDR” list goes to the <strong>laboratory</strong>, with '+_mUi('Export request (Excel)')+': categories are missing there.',
   'In the <strong>Alert register</strong> follow status (initial / monitoring / closed) and reporting and closing dates.'])+
  '<h4>What each class means</h4>'+
  _mTbl(null,[
   ['MDR','Non-susceptible to at least one agent in 3 or more categories. An MRSA is always MDR. MDR is <strong>not</strong> reported here — only an outbreak, from Outbreaks.'],
   ['XDR','Non-susceptible in all categories but at most two. Confirmed when at least 70 % of categories and all key categories were tested; “partially confirmed” below 90 %.'],
   ['Possible XDR','Compatible profile, incomplete antibiogram — the laboratory is asked to test the missing categories.'],
   ['Suspected PDR','Non-susceptible to all agents tested, with at least 90 % coverage. Reported to public health.'],
   ['&#9873; PDR 2028','Marks isolates that would be “possibly PDR” under Reg. (EU) 2026/2097, applicable from 1.07.2028.']])+
  _mWhy('“I” (susceptible, increased exposure) counts as <strong>non-susceptible</strong> for classification, as Magiorakos and the EU regulation require. Intrinsic resistances of the species (EUCAST v1.2) are not counted.')+
  _mWarn('<strong>Classification depends on the laboratory.</strong> On exports that mark only resistance (no S), XDR and PDR cannot be confirmed and isolates stay “possible XDR”; MDR remains valid. The fix is a full S/I/R export from the laboratory. The page says so when a batch is incomplete.')+
  _mTip('The <strong>MDR</strong> tab (at least MDR vs MDR as an exclusive class, by organism, ward and sample), <strong>All isolates</strong>, <strong>Matching diagnostics</strong> (unrecognised antibiotic names) and <strong>Reference tables</strong> complete the page.')}},

{id:'micro',grp:'atb',page:'rapoarte',ico:'&#129440;',
 ro:{t:'Raportul microbiologic',
  lead:'Raportul Word al germenilor izolati in perioada si al rezistentei lor, construit din datele de laborator deja importate. Se genereaza din <strong>Generare Rapoarte &rarr; Raport Microbiologic</strong>: '+_mUi('T1')+' … '+_mUi('T4')+' sau '+_mUi('Anual')+'.',
  b:'<h4>Ce contine</h4>'+
  _mUl(['Germenii pe probe si sectii, cu text narativ.',
   'Rezistenta la antibiotice pe categorii, cu nota de metoda; evolutia fata de perioada anterioara, doar pentru germenii cu cel putin 10 izolate in ambele perioade.',
   '<strong>Fenotipuri de rezistenta</strong>: MRSA si MR-CoNS (numarate separat); C3G-NS, CAR-NS, VAN-NS deduse din antibiograma; DTR; ESBL, VRE, CRE/CPE ca etichete ale laboratorului.',
   'Multirezistenta MDR / XDR / PDR — acelasi motor ca pagina Alerte XDR.',
   'Antibioticele care au ramas eficiente (rezistenta sub 20 %), distributia pe sectii, concluzii de completat si glosarul termenilor de rezistenta.'])+
  _mWhy('<strong>Fenotipurile deduse, DTR si antibioticele eficiente cer loturi cu S/I/R complet.</strong> Pe un export „doar R”, absenta unui R nu dovedeste sensibilitatea, deci aceste numaratori se fac doar pe loturile complete, iar raportul spune pe ce numitor.')+
  _mTip('<strong>DTR</strong> (rezistenta greu de tratat, Kadri 2018): bacterie gram-negativa nesensibila la <em>toate</em> antibioticele de prima linie raportate — carbapeneme, celelalte beta-lactamice si fluorochinolone. Spune mai mult clinicianului decat XDR, care pe panelurile obisnuite ramane adesea „posibil”.')+
  _mTip('Standardul de interpretare al laboratorului (EUCAST sau CLSI) se alege in Configurare si schimba doar procentele de rezistenta pe antibiotic. La clasificare, „I” se numara mereu ca nesensibil.')},
 en:{t:'Microbiology report',
  lead:'The Word report on organisms isolated in the period and their resistance, built from laboratory data already imported. Generated from <strong>Generate reports &rarr; Microbiology report</strong>: '+_mUi('Q1')+' … '+_mUi('Q4')+' or '+_mUi('Annual')+'.',
  b:'<h4>Contents</h4>'+
  _mUl(['Organisms by sample and ward, with narrative text.',
   'Resistance by antibiotic category, with a method note; change from the previous period, only for organisms with at least 10 isolates in both.',
   '<strong>Resistance phenotypes</strong>: MRSA and MR-CoNS (counted separately); C3G-NS, CAR-NS, VAN-NS deduced from the antibiogram; DTR; ESBL, VRE, CRE/CPE as laboratory labels.',
   'MDR / XDR / PDR — the same engine as the XDR alerts page.',
   'Antibiotics still effective (resistance under 20 %), distribution by ward, conclusions to complete and the glossary of resistance terms.'])+
  _mWhy('<strong>Deduced phenotypes, DTR and effective antibiotics need batches with full S/I/R.</strong> On an “R only” export the absence of R does not prove susceptibility, so these counts use only complete batches, and the report states the denominator.')+
  _mTip('<strong>DTR</strong> (difficult-to-treat resistance, Kadri 2018): a gram-negative bacterium non-susceptible to <em>all</em> first-line antibiotics reported — carbapenems, other beta-lactams and fluoroquinolones. It tells the clinician more than XDR, which on usual panels often stays “possible”.')+
  _mTip('The laboratory interpretation standard (EUCAST or CLSI) is chosen in Settings and changes only the per-antibiotic resistance percentages. For classification “I” always counts as non-susceptible.')}},

// ═══ CALITATE ═══
{id:'audituri',grp:'cal',page:'audituri',
 ro:{t:'Audituri IPC',
  lead:'30 de grile de audit, fiecare un card pe pagina: igiena mainilor (5 momente OMS), dotarea punctelor de igiena, curatenie, sterilizare, deseuri, precautii de izolare, EPP, stewardship, foaia de observatie, IPCAF, cele 7 grile HII si altele. Plus grilele proprii ale spitalului.',
  b:'<h4>Cum se face un audit</h4>'+
  _mSteps(['Click pe <strong>cardul categoriei</strong>. Formularul se deschide pe pagina, nu intr-o fereastra.',
   'Completezi antetul: data, sectia, auditorul (din personalul configurat).',
   'Raspunzi la fiecare intrebare cu <strong>C</strong> (conform), <strong>NC</strong> (neconform) sau <strong>N/A</strong>.',
   'Treci constatarile, masurile corective, termenul si responsabilul.',
   _mUi('Salveaza audit')+'. Raportul Word al auditului e iconita &#128196; din lista.'])+
  '<h4>Cum se calculeaza conformitatea</h4>'+
  _mTbl(['Grila','Calcul'],[
   ['Grilele generale','C / (C + NC). N/A nu intra in calcul.'],
   ['Igiena mainilor','Observatii pe sectii ('+_mUi('+ Adauga sectie')+', 10 randuri fiecare): DA (frecare / spalare) sau NU (cu / fara manusi) pe fiecare moment OMS. Conformitate = DA / (DA + NU). Plus checklistul de cunostinte si proces.'],
   ['Dotare puncte de igiena','Toate sectiile odata, coloanele Prezent / Functional / Curat / Accesibil / Lipseste. Un punct e conform doar cu toate patru bifate; „Lipseste” e neconform.'],
   ['Foaia de observatie','D / N / – pe 7 indicatori de prescriere a antibioticelor.'],
   ['Agregat IPC','Matricea trimestriala sectii × tipuri de audit, completata singura din auditurile facute; o celula se poate corecta manual.']])+
  _mWarn('Un audit fara niciun raspuns <strong>nu se poate salva</strong> — ar aparea cu 0 % conformitate si ar trage in jos media fara sa fi fost facut.')+
  '<h4>Unelte utile</h4>'+
  _mUl([_mUi('Printeaza fisa goala')+' — formularul pe hartie, pentru teren.',
   _mUi('Salveaza ca sablon al spitalului')+' — versiunea proprie a unei grile standard ('+_mUi('+ Adauga intrebare')+', stergere); '+_mUi('Revino la grila standard')+' o anuleaza.',
   _mUi('Raport Complianta Igiena Mainilor')+' — pe perioada, sectie, categorie profesionala si moment OMS.',
   'Categorii noi de audit: Configurare &rarr; Introducere date &rarr; Categorii IPC.',
   'Carduri: Total audituri, Conformitate medie, Neconformitati, Sectii auditate. Verde de la 80 %, galben de la 60 %.'])},
 en:{t:'IPC audits',
  lead:'30 audit grids, each a card on the page: hand hygiene (WHO 5 moments), hand hygiene stations, cleaning, sterilisation, waste, isolation precautions, PPE, stewardship, medical record, IPCAF, the 7 HII grids and more. Plus the hospital own grids.',
  b:'<h4>How an audit is done</h4>'+
  _mSteps(['Click the <strong>category card</strong>. The form opens on the page, not in a window.',
   'Fill in the header: date, ward, auditor (from configured staff).',
   'Answer each question with <strong>C</strong> (compliant), <strong>NC</strong> (non-compliant) or <strong>N/A</strong>.',
   'Enter findings, corrective measures, deadline and person responsible.',
   _mUi('Save audit')+'. The Word report of the audit is the &#128196; icon in the list.'])+
  '<h4>How compliance is computed</h4>'+
  _mTbl(['Grid','Calculation'],[
   ['General grids','C / (C + NC). N/A is excluded.'],
   ['Hand hygiene','Observations per ward ('+_mUi('+ Add ward')+', 10 rows each): YES (rub / wash) or NO (with / without gloves) for each WHO moment. Compliance = YES / (YES + NO). Plus the knowledge and process checklist.'],
   ['Hand hygiene stations','All wards at once, columns Present / Working / Clean / Accessible / Missing. A station complies only with all four ticked; “Missing” is non-compliant.'],
   ['Medical record','Y / N / – on 7 antibiotic prescribing indicators.'],
   ['IPC aggregate','Quarterly matrix wards × audit types, filled from completed audits; a cell can be corrected manually.']])+
  _mWarn('An audit with no answers <strong>cannot be saved</strong> — it would show 0 % compliance and pull the average down without having been done.')+
  '<h4>Useful tools</h4>'+
  _mUl([_mUi('Print blank form')+' — the paper form for field work.',
   _mUi('Save as hospital template')+' — your own version of a standard grid ('+_mUi('+ Add question')+', deletion); '+_mUi('Back to standard grid')+' undoes it.',
   _mUi('Hand hygiene compliance report')+' — by period, ward, professional category and WHO moment.',
   'New audit categories: Settings &rarr; Data entry &rarr; IPC categories.',
   'Cards: Total audits, Average compliance, Non-compliances, Wards audited. Green from 80 %, yellow from 60 %.'])}},

{id:'obiective',grp:'cal',page:'obiective',
 ro:{t:'Obiective SMART IPC',
  lead:'Obiectivele anuale ale programului, cu tinta si sens (cel putin / cel mult). 18 din cele 20 standard <strong>se calculeaza singure</strong> din datele din aplicatie.',
  b:'<h4>Pornirea, in fiecare an</h4>'+
  '<p>'+_mUi('Incarca template standard (20 obiective)')+' sau '+_mUi('Copiaza configuratia din anul anterior')+'. In modul '+_mUi('&#9881; Configurare')+' modifici tintele (&#8634; revine la standard), activezi sau dezactivezi obiective si adaugi obiective proprii.</p>'+
  '<h4>De unde vin valorile</h4>'+
  _mUl(['Automat: conformitatea auditurilor, rata IAAM, procentul raportat in 24 h, DDD la 100 zile-pacient, procentul Access, CAUTI / CLABSI / VAP, personalul instruit si altele.',
   'Manual: timpul de reactie la focar si timpul de control al focarului — cu '+_mUi('Inregistreaza valoare')+', pastrate in '+_mUi('Istoric valori')+'.',
   'Cand un obiectiv automat nu are din ce sa se calculeze (ex. rata SSI fara numarul de interventii), apare campul de introducere manuala.'])+
  '<h4>Statusul</h4>'+
  _mTbl(null,[
   ['Conform','Tinta e atinsa.'],
   ['Atentie','La „cel putin”: valoarea e de cel putin 80 % din tinta. La „cel mult”: depaseste tinta cu cel mult 30 %.'],
   ['Neconform','In afara acestor limite.'],
   ['Neinregistrat','Nu exista valoare — de obicei lipseste numitorul.']])+
  _mWhy('Ratele pe dispozitiv (CAUTI, CLABSI, VAP) au nevoie de zilele-dispozitiv din Statistici Spital. Fara ele raman „neinregistrat”, pentru ca un 0 fals ar arata conform intr-un spital cu infectii reale.')+
  _mTip(_mUi('&#128196; Export Raport Word')+' scoate situatia obiectivelor; capitolul de obiective apare si in Raportul Anual.')},
 en:{t:'SMART IPC objectives',
  lead:'The annual programme objectives, with target and direction (at least / at most). 18 of the 20 standard ones <strong>are computed automatically</strong> from application data.',
  b:'<h4>Starting each year</h4>'+
  '<p>'+_mUi('Load standard template (20 objectives)')+' or '+_mUi('Copy configuration from previous year')+'. In '+_mUi('&#9881; Configure')+' mode you change targets (&#8634; back to standard), activate or deactivate objectives and add your own.</p>'+
  '<h4>Where values come from</h4>'+
  _mUl(['Automatic: audit compliance, HAI rate, percentage reported within 24 h, DDD per 100 patient-days, Access share, CAUTI / CLABSI / VAP, trained staff and more.',
   'Manual: outbreak reaction time and outbreak control time — with '+_mUi('Record value')+', kept in '+_mUi('Value history')+'.',
   'When an automatic objective has nothing to compute from (e.g. SSI rate without the number of procedures), the manual entry field appears.'])+
  '<h4>Status</h4>'+
  _mTbl(null,[
   ['Compliant','The target is met.'],
   ['Warning','For “at least”: the value is at least 80 % of the target. For “at most”: it exceeds the target by at most 30 %.'],
   ['Non-compliant','Outside these limits.'],
   ['Not recorded','No value — usually the denominator is missing.']])+
  _mWhy('Device rates (CAUTI, CLABSI, VAP) need device-days from Hospital Statistics. Without them they stay “not recorded”, because a false 0 would look compliant in a hospital with real infections.')+
  _mTip(_mUi('&#128196; Export Word report')+' gives the objectives status; the objectives chapter also appears in the Annual Report.')}},

{id:'instruire',grp:'cal',page:'instruire',
 ro:{t:'Instruire personal',
  lead:'Sesiunile de instruire, participantii, testul de cunostinte si procesul-verbal in Word — plus <strong>acoperirea</strong>: cat din personalul de instruit a fost instruit in anul respectiv.',
  b:'<h4>O sesiune noua</h4>'+
  _mSteps([_mUi('+ Instruire Noua')+': tema, data, durata, sectia (sau „Toate / General”), formatorii (din personalul configurat), punctajul maxim si pragul de promovare, daca exista test.',
   _mUi('+ Adauga participant')+': nume, functie, punctaj, semnatura.',
   _mUi('Salveaza')+'. Iconita &#128196; genereaza procesul-verbal de instruire.'])+
  '<h4>Acoperirea instruirii</h4>'+
  '<p>Pe randul <strong>„Personal care trebuie instruit in &lt;an&gt;”</strong> introduci numarul de angajati de instruit. Acoperirea = participantii distincti care au <strong>semnat</strong> in acel an &#247; acest numar. Fara numar, apare „—”. Cifra alimenteaza Obiectivele SMART si Dashboard-ul.</p>'+
  _mWhy('Numitorul nu e lista „Personal / Semnatari” din Configurare: aceea e echipa CPIAAM. Folosita ca numitor, dadea acoperiri de peste 1000 %.')+
  '<h4>Ce mai vezi</h4>'+
  _mUl(['Carduri: total instruiri, total participanti, sesiunile anului (minimum 2 pe an), promovati la test.',
   'Un participant fara punctaj e „netestat”, nu respins.',
   'Procesul-verbal are coloanele de punctaj si rezultat si capitolul „Evaluarea cunostintelor” doar cand s-a dat test.'])},
 en:{t:'Staff training',
  lead:'Training sessions, participants, the knowledge test and the Word minutes — plus <strong>coverage</strong>: how much of the staff to be trained was trained that year.',
  b:'<h4>A new session</h4>'+
  _mSteps([_mUi('+ New training')+': topic, date, duration, ward (or “All / General”), trainers (from configured staff), maximum score and pass mark if there is a test.',
   _mUi('+ Add participant')+': name, position, score, signature.',
   _mUi('Save')+'. The &#128196; icon generates the training minutes.'])+
  '<h4>Training coverage</h4>'+
  '<p>On the <strong>“Staff to be trained in &lt;year&gt;”</strong> row enter the number of employees to train. Coverage = distinct participants who <strong>signed</strong> that year &#247; this number. Without it, “—”. The figure feeds the SMART objectives and the Dashboard.</p>'+
  _mWhy('The denominator is not the “Staff / Signers” list in Settings: that is the IPC team. Used as a denominator it gave coverage above 1000 %.')+
  '<h4>What else you see</h4>'+
  _mUl(['Cards: total trainings, total participants, sessions this year (minimum 2 per year), passed the test.',
   'A participant without a score is “not tested”, not failed.',
   'The minutes get score and result columns and the “Knowledge assessment” chapter only when a test was given.'])}},

// ═══ DOCUMENTE SI RAPORTARI ═══
{id:'documente',grp:'doc',page:'documente',
 ro:{t:'Documente si autorizatii',
  lead:'Dosarul spitalului pentru inspectii: autorizatii si documente cu data de expirare, cu alerte inainte sa expire.',
  b:'<h4>Categorii</h4>'+
  '<p>Implicit: autorizatie sanitara de functionare, aviz DSP, aviz ISU, autorizatie de mediu, plan de conformare, proces-verbal de control DSP, acreditare ANMCS, alte documente. Se modifica din Configurare.</p>'+
  '<h4>Statusul</h4>'+
  _mTbl(null,[
   ['<span class="man-dot" style="background:#0FA976"></span>Valabil','Peste 30 de zile pana la expirare'],
   ['<span class="man-dot" style="background:#F59E0B"></span>Expira curand','In cel mult 30 de zile'],
   ['<span class="man-dot" style="background:#EF4444"></span>Urgent / Expirat','In cel mult 7 zile; dupa expirare apare „Expirat (N zile)”'],
   ['<span class="man-dot" style="background:#3B82F6"></span>Permanent','Fara data de expirare']])+
  _mUl([_mUi('+ Adauga Document')+'; filtre pe categorie si status; cardurile Valabile / Expira curand / Expirate.',
   '<strong>Un fisier pe document</strong> (maximum 10 MB); o incarcare noua il inlocuieste. E nevoie de folderul de atasamente conectat.',
   'Tot aici: registrul rapoartelor de la responsabilii IPC pe sectii si registrul propunerilor de sanctiuni.'])},
 en:{t:'Documents and authorisations',
  lead:'The hospital dossier for inspections: authorisations and documents with an expiry date, with alerts before they expire.',
  b:'<h4>Categories</h4>'+
  '<p>By default: operating authorisation, public health permit, fire safety permit, environmental authorisation, compliance plan, inspection report, accreditation, other documents. Changed in Settings.</p>'+
  '<h4>Status</h4>'+
  _mTbl(null,[
   ['<span class="man-dot" style="background:#0FA976"></span>Valid','More than 30 days to expiry'],
   ['<span class="man-dot" style="background:#F59E0B"></span>Expiring soon','Within 30 days'],
   ['<span class="man-dot" style="background:#EF4444"></span>Urgent / Expired','Within 7 days; after expiry “Expired (N days)”'],
   ['<span class="man-dot" style="background:#3B82F6"></span>Permanent','No expiry date']])+
  _mUl([_mUi('+ Add document')+'; filters by category and status; the Valid / Expiring soon / Expired cards.',
   '<strong>One file per document</strong> (maximum 10 MB); a new upload replaces it. The attachments folder must be connected.',
   'Also here: the register of reports from ward IPC leads and the register of proposed sanctions.'])}},

{id:'calendar',grp:'doc',page:'calendar',
 ro:{t:'Calendar si termene de raportare',
  lead:'Calendarul lunar sau anual al tuturor termenelor, expirarilor si evenimentelor, plus evidenta raportarilor recurente.',
  b:'<h4>Fila Calendar</h4>'+
  _mUl(['Vederile '+_mUi('Luna')+' si '+_mUi('An')+', butonul '+_mUi('Astazi')+'. Click pe o zi pentru evenimentele ei; '+_mUi('+ Adauga Eveniment')+' (si pe mai multe zile).',
   'Culori: termenele de raportare rosu (verde dupa finalizare), expirarile de documente si avize galben, evenimentele proprii in culoarea categoriei lor.'])+
  '<h4>Fila Raportari / Termene</h4>'+
  _mSteps([_mUi('+ Adauga Raportare')+': denumirea, destinatarul, frecventa — singulara, zilnic (optional doar zile lucratoare), saptamanal, lunar („pana pe data de”), trimestrial, anual sau perioada definita — lunile active si un link optional.',
   'Raportarile recurente se grupeaza, cu progresul facut / total; fiecare aparitie are statusul ei, schimbat direct din rand: Neinceput &rarr; In lucru &rarr; Finalizat.',
   'Filtrul implicit e „Doar nefinalizate”. Termenele depasite apar in clopotel si pe Dashboard.'])+
  _mTip(_mUi('&#128203; Termene conform OMS')+' incarca termenele de raportare din anexa ordinului. Aparitiile pentru un an nou se creeaza prima data cand deschizi acel an.')},
 en:{t:'Calendar and reporting deadlines',
  lead:'Monthly or yearly calendar of every deadline, expiry and event, plus the record of recurring reports.',
  b:'<h4>Calendar tab</h4>'+
  _mUl([_mUi('Month')+' and '+_mUi('Year')+' views, the '+_mUi('Today')+' button. Click a day for its events; '+_mUi('+ Add event')+' (multi-day too).',
   'Colours: reporting deadlines red (green once done), document and permit expiries yellow, your own events in their category colour.'])+
  '<h4>Reports / Deadlines tab</h4>'+
  _mSteps([_mUi('+ Add report')+': name, recipient, frequency — one-off, daily (optionally workdays only), weekly, monthly (“by day”), quarterly, yearly or defined period — active months and an optional link.',
   'Recurring reports are grouped, with done / total progress; each occurrence has its own status, changed from the row: Not started &rarr; In progress &rarr; Done.',
   'The default filter is “Not finished only”. Overdue deadlines appear in the bell and on the Dashboard.'])+
  _mTip(_mUi('&#128203; Deadlines per the order')+' loads the reporting deadlines from the order annex. Occurrences for a new year are created the first time you open that year.')}},

{id:'multian',grp:'doc',page:'multian',
 ro:{t:'Analiza multi-an',
  lead:'Compararea mai multor ani, pentru raportul anual si evaluarea programului. Are nevoie de date din cel putin doi ani.',
  b:_mUl(['Alegi anii din butoanele „Ani:” (toti selectati la inceput, minimum doi).',
   'Patru grafice: cazuri IAAM pe luni, conformitatea autocontrolului pe trimestre, deseuri pe luni, DDD la 100 zile-pacient pe luni.',
   'Tabelul „Sumar comparativ”: total cazuri IAAM, % MDR, conformitatea si totalul de teste pentru <strong>fiecare metoda de autocontrol</strong> (microbiologic, ATP, teste de proteine, UV — cate un rand pe metoda, fara un total intre metode, pentru ca masoara lucruri diferite), total deseuri — cu tendinta intre ultimii doi ani. Un an fara teste la o metoda arata „—” la conformitate, nu 0 %. Acelasi tabel e si in documentul Word, la „1. Sumar”.',
   _mUi('Export Word')+': tabelul sumar si cazurile IAAM pe luni (graficele raman in aplicatie).'])+
  _mWhy('Anul in curs apare ca „2026 (ian–oct)”, lunile viitoare raman goale, iar tendinta se calculeaza pe aceeasi perioada. O luna fara om-zile nu are punct pe graficul DDD, in loc sa apara cu zero.')},
 en:{t:'Multi-year analysis',
  lead:'Comparing several years, for the annual report and programme evaluation. Needs data from at least two years.',
  b:_mUl(['Choose years from the “Years:” chips (all selected at first, minimum two).',
   'Four charts: HAI cases by month, quality control compliance by quarter, waste by month, DDD per 100 patient-days by month.',
   'The “Comparative summary” table: total HAI cases, % MDR, compliance and number of tests for <strong>each quality control method</strong> (microbiological, ATP, protein tests, UV — one row per method, with no total across methods, because they measure different things), total waste — with the trend between the last two years. A year without tests for a method shows “—” for compliance, not 0 %. The same table is in the Word document, under “1. Summary”.',
   _mUi('Export Word')+': the summary table and HAI cases by month (charts stay in the application).'])+
  _mWhy('The current year appears as “2026 (Jan–Oct)”, future months stay empty and the trend uses the same period. A month without patient-days has no point on the DDD chart instead of showing zero.')}},

{id:'rapoarte',grp:'doc',page:'rapoarte',
 ro:{t:'Generare rapoarte',
  lead:'Toate documentele Word ale CPIAAM intr-un singur loc. Se deschid in Word, LibreOffice sau Google Docs.',
  b:'<h4>Ce poti genera</h4>'+
  _mTbl(['Card','Butoane si continut'],[
   ['Raport Anual CPIAAM',_mUi('Word Anual')+': miscarea bolnavilor; capitolele IAAM, autocontrol (cu ATP/UV), deseuri, biocide, consum ATB, audituri, instruire; obiective (daca exista); analize grafice; insight-uri corelate; recomandari; concluzii; glosarul de abrevieri; semnaturi. '+_mUi('&#129302; Word + Analiza AI')+' e un raport mai scurt (IAAM, autocontrol, deseuri, biocide) cu un capitol de analiza AI.'],
   ['Rapoarte trimestriale',_mUi('T1')+'–'+_mUi('T4')+', cu comparatia fata de trimestrul anterior (T1 fata de T4 din anul trecut).'],
   ['PV Sedinta CPIAAM',_mUi('PV Anual')+' — procesul-verbal al sedintei, cu ordinea de zi.'],
   ['Analiza IAAM','Word, Word + AI, '+_mUi('Registru Electronic IAAM (Excel)')+'.'],
   ['Raport Microbiologic','T1–T4 si Anual — vezi capitolul dedicat.'],
   ['Analiza Autocontrol','Word, AI, Excel (date brute, pivot pe tipuri, pivot pe sectii).'],
   ['Analiza Deseuri / Consum Antibiotice','Word si AI.'],
   ['Ghid Utilizare Biocide',_mUi('Genereaza Ghid')+' — pentru printare sau PDF.'],
   ['Anchete Epidemiologice',_mUi('Mergi la IAAM')+' — ancheta se genereaza din fiecare caz.']])+
  '<h4>Inainte de generare</h4>'+
  _mUl(['Dialogul <strong>„Confirma semnatarii”</strong> alege cine semneaza ('+_mUi('Doar eu')+', '+_mUi('Bifeaza toti')+'…); '+_mUi('Salveaza si ca default')+' il retine.',
   'Daca exista cazuri IAAM incomplete, aplicatia le arata inainte de raportul anual, trimestrial si analiza IAAM.',
   'Browserul poate cere unde sa salveze fisierul.'])+
  _mWhy('Cand anul nu s-a incheiat, raportul anual compara cu <strong>aceeasi perioada</strong> din anul anterior. Altfel un raport generat in septembrie ar fi scris „scadere cu 35 %”, comparand 9 luni cu 12.')+
  _mTip('Format A4, Arial; antet cu spitalul, subsol „Confidential — Uz intern” cu numarul paginii. Butoanele AI sunt gri pana configurezi un furnizor (Configurare &rarr; AI); la AI pleaca doar date anonimizate — vezi „Date personale si AI”. Inainte de trimitere apare textul exact care pleaca, cu furnizorul si adresa lui: '+_mUi('Trimite')+' il trimite, '+_mUi('Anuleaza')+' (sau X, Escape, click in afara ferestrei) opreste totul, fara document. Spitalul nu e numit, iar sectiile pleaca sub cod (specialitatea de salon ECDC PPS si un numar, ex. ICU-1); numele lor se pun inapoi in raportul Word, pe calculator.')},
 en:{t:'Generate reports',
  lead:'All the IPC team Word documents in one place. They open in Word, LibreOffice or Google Docs.',
  b:'<h4>What you can generate</h4>'+
  _mTbl(['Card','Buttons and contents'],[
   ['Annual IPC report',_mUi('Annual Word')+': patient movement; chapters HAI, quality control (with ATP/UV), waste, biocides, antibiotic consumption, audits, training; objectives (if any); chart analyses; correlated insights; recommendations; conclusions; abbreviation glossary; signatures. '+_mUi('&#129302; Word + AI analysis')+' is a shorter report (HAI, quality control, waste, biocides) with an AI analysis chapter.'],
   ['Quarterly reports',_mUi('Q1')+'–'+_mUi('Q4')+', compared with the previous quarter (Q1 with last year Q4).'],
   ['IPC meeting minutes',_mUi('Annual minutes')+' — the meeting minutes, with the agenda.'],
   ['HAI analysis','Word, Word + AI, '+_mUi('HAI electronic register (Excel)')+'.'],
   ['Microbiology report','Q1–Q4 and Annual — see its own chapter.'],
   ['Quality control analysis','Word, AI, Excel (raw data, pivot by type, pivot by ward).'],
   ['Waste / Antibiotic consumption analysis','Word and AI.'],
   ['Biocide usage guide',_mUi('Generate guide')+' — for printing or PDF.'],
   ['Epidemiological investigations',_mUi('Go to HAI')+' — the investigation is generated from each case.']])+
  '<h4>Before generating</h4>'+
  _mUl(['The <strong>“Confirm signers”</strong> dialog chooses who signs ('+_mUi('Only me')+', '+_mUi('Tick all')+'…); '+_mUi('Save as default')+' remembers it.',
   'If there are incomplete HAI cases, the application lists them before the annual, quarterly and HAI analysis reports.',
   'The browser may ask where to save the file.'])+
  _mWhy('When the year is not over, the annual report compares with the <strong>same period</strong> of the previous year. Otherwise a report generated in September would say “35 % decrease”, comparing 9 months with 12.')+
  _mTip('A4, Arial; hospital header, “Confidential — Internal use” footer with page number. AI buttons are grey until you configure a provider (Settings &rarr; AI); only anonymised data goes to AI — see “Personal data and AI”. Before anything is sent, the exact text that will leave is shown, with the provider and its address: '+_mUi('Send')+' sends it, '+_mUi('Cancel')+' (or X, Escape, a click outside the window) stops everything, with no document. The hospital is not named, and wards leave as codes (the ECDC PPS ward specialty and a number, e.g. ICU-1); their names are put back into the Word report, on this computer.')}},

// ═══ SISTEM SI DATE ═══
{id:'config',grp:'sys',page:'config',
 ro:{t:'Configurare',
  lead:'Patru file: '+_mUi('&#127973; Spital')+', '+_mUi('&#128203; Introducere date')+', '+_mUi('&#128190; Date &amp; Backup')+', '+_mUi('&#129302; AI')+'.',
  b:'<h4>Spital</h4>'+
  _mUl(['Denumirea spitalului si a compartimentului, codul PPS, limita bugetara pentru biocide, utilizatorul curent.',
   '<strong>Personal / Semnatari</strong> — echipa CPIAAM si cine semneaza documentele (nu tot personalul spitalului).',
   '<strong>I. Sectii si structuri</strong>, <strong>II. Spitalizare de zi</strong>, <strong>III. Ambulatoriu — cabinete</strong>: denumire, cod, tip, paturi. &#128197; defineste perioade cu numar diferit de paturi in acelasi an (renovari, extinderi); media ponderata se calculeaza singura.'])+
  '<h4>Protectia datelor</h4><p>Doua bife, fiecare cu efectul scris langa ea: '+_mUi('Folosim numărul foii de observație')+' (implicit bifata) si '+_mUi('Înregistrăm statusul vaccinal HVB la expuneri')+' (implicit bifata). Se salveaza cu butonul cardului si ajung pe toate calculatoarele care folosesc acelasi fisier de sincronizare: sunt alegerea spitalului, nu a fiecarui utilizator. Cu o bifa oprita, campul dispare din formulare si din documente, dar valorile deja introduse raman in baza si reapar daca bifa se reporneste.</p>'+
  '<h4>Introducere date — listele folosite in formulare</h4>'+
  _mTbl(null,[
   ['Supraveghere','Categorii IAAM, factori de risc, comorbiditati, dispozitive invazive, zile-dispozitiv'],
   ['Autocontrol si laborator','Tipuri de probe, probe aplicabile per sectie, suprafete ATP/UV, tipuri de probe de laborator, standardul EUCAST / CLSI'],
   ['Antibiotice','Antibiotice personalizate, antibiotice cu avizare'],
   ['Calitate si audituri','Categorii IPC (grilele de audit), categorii profesionale, responsabili IPC pe sectii'],
   ['Operational','Produse biocide, coduri deseuri']])+
  _mWhy('Stergerea unui element din configurare iti spune intai cate inregistrari il folosesc. Inregistrarile vechi raman, cu eticheta „(sters din configurare)”.')+
  '<h4>Date &amp; Backup</h4>'+
  _mUl(['Formatul datei si limba.',
   'Sincronizarea cu fisierul JSON: intervalul de citire (15 s – 2 min sau dezactivat) si istoricul sincronizarilor.',
   _mUi('&#128190; Descarca Backup JSON')+', '+_mUi('&#128193; Incarca Backup din fisier')+' si lista backup-urilor automate facute la actualizari.',
   'Reamintirea de backup (implicit la 7 zile), stocarea atasamentelor pe disc, '+_mUi('&#128260; Ruleaza din nou setup-ul')+'.',
   '<strong>Stergere date</strong> pe module (IAAM, autocontrol, deseuri, biocide), cu confirmare.'])+
  '<h4>AI</h4>'+
  '<p>Furnizorul (fara AI, Google Gemini — gratuit, Claude, ChatGPT, Ollama — local, sau compatibil OpenAI), cheia API, '+_mUi('Testeaza Conexiunea')+'. Fiecare furnizor are pasii pentru obtinerea cheii.</p>'},
 en:{t:'Settings',
  lead:'Four tabs: '+_mUi('&#127973; Hospital')+', '+_mUi('&#128203; Data entry')+', '+_mUi('&#128190; Data &amp; Backup')+', '+_mUi('&#129302; AI')+'.',
  b:'<h4>Hospital</h4>'+
  _mUl(['Hospital and team name, PPS code, biocide budget limit, current user.',
   '<strong>Staff / Signers</strong> — the IPC team and who signs documents (not the whole hospital staff).',
   '<strong>I. Wards and structures</strong>, <strong>II. Day hospital</strong>, <strong>III. Outpatient clinics</strong>: name, code, type, beds. &#128197; defines periods with a different bed count in the same year; the weighted mean is computed.'])+
  '<h4>Data protection</h4><p>Two boxes, each with its effect written next to it: '+_mUi('We use the medical record number')+' (default: ticked) and '+_mUi('We record the HBV vaccination status at exposures')+' (default: ticked). They are saved with the button of the card and reach every computer that uses the same synchronisation file: they are the hospital’s choice, not each user’s. With a box off, the field disappears from the forms and the documents, but the values already entered stay in the database and come back if the box is turned on again.</p>'+
  '<h4>Data entry — the lists used in forms</h4>'+
  _mTbl(null,[
   ['Surveillance','HAI categories, risk factors, comorbidities, invasive devices, device-days'],
   ['Quality control and laboratory','Sample types, applicable samples per ward, ATP/UV surfaces, laboratory sample types, EUCAST / CLSI standard'],
   ['Antibiotics','Custom antibiotics, antibiotics requiring approval'],
   ['Quality and audits','IPC categories (audit grids), professional categories, ward IPC leads'],
   ['Operational','Biocide products, waste codes']])+
  _mWhy('Deleting a settings item first tells you how many records use it. Old records stay, labelled “(deleted from settings)”.')+
  '<h4>Data &amp; Backup</h4>'+
  _mUl(['Date format and language.',
   'JSON file synchronisation: read interval (15 s – 2 min or off) and sync history.',
   _mUi('&#128190; Download JSON backup')+', '+_mUi('&#128193; Load backup from file')+' and the list of automatic backups made at updates.',
   'Backup reminder (default 7 days), attachment storage on disk, '+_mUi('&#128260; Run setup again')+'.',
   '<strong>Delete data</strong> per module (HAI, quality control, waste, biocides), with confirmation.'])+
  '<h4>AI</h4>'+
  '<p>Provider (no AI, Google Gemini — free, Claude, ChatGPT, Ollama — local, or OpenAI-compatible), API key, '+_mUi('Test connection')+'. Each provider has the steps to get a key.</p>'}},

{id:'sync',grp:'sys',ico:'&#128260;',
 ro:{t:'Sincronizare si backup',
  lead:'Datele stau in browser. Legate de un <strong>fisier de sincronizare</strong> (ideal in OneDrive sau Google Drive), sunt protejate si se pot folosi de pe mai multe calculatoare.',
  b:'<h4>Pastila de sincronizare</h4>'+
  _mTbl(null,[
   ['<span class="man-dot" style="background:#EF4444"></span>Nesincronizat','Datele sunt doar in acest browser. Daca stergi datele browserului, se pierd. Leaga un fisier sau descarca un backup.'],
   ['<span class="man-dot" style="background:#F59E0B"></span>Click pentru reconectare','Fisierul e cunoscut, dar browserul a pierdut permisiunea dupa repornire. Un click il reconecteaza.'],
   ['<span class="man-dot" style="background:#0FA976"></span>Sincronizat','Fisierul e conectat si se scrie automat. Verdele nu spune ca fisierul e in cloud — asta depinde de folderul ales.']])+
  '<h4>Conectarea fisierului</h4>'+
  _mSteps(['Click pe pastila de sincronizare.',
   _mUi('Creeaza fisier nou de sincronizare')+' (prima data) sau '+_mUi('Reconecteaza la fisierul existent')+' (al doilea calculator).',
   'Alege un folder din OneDrive sau Google Drive.'])+
  '<h4>Cum functioneaza</h4>'+
  _mUl(['Fiecare modificare se scrie in fisier dupa aproximativ 2 secunde; modificarile colegilor se citesc la 30 de secunde (configurabil). Pe fiecare inregistrare castiga versiunea cea mai noua.',
   '<strong>Doi oameni pe aceeasi inregistrare:</strong> la salvare, aplicatia observa ca intre timp a modificat-o altcineva si intreaba — OK suprascrie, Anuleaza pastreaza varianta colegului.',
   _mUi('Istoric sincronizari')+' arata ultimele 50 de sincronizari si cine ce a modificat.'])+
  '<h4>Backup</h4>'+
  _mTbl(['','Fisierul de sincronizare','Backup-ul JSON'],[
   ['Ce e','Sursa de date, mereu la zi','O copie la un moment dat'],
   ['Cand se scrie','Automat, la orice modificare','Cand apesi &#9196; sau '+_mUi('Descarca Backup JSON')],
   ['La ce foloseste','Lucrul pe mai multe calculatoare','Plasa de siguranta, recuperare']])+
  _mTip('OneDrive si Google Drive pastreaza istoricul versiunilor fisierului de sincronizare (click dreapta pe fisier &rarr; versiuni) — poti recupera starea de acum cateva zile. Detalii pe pagina Ajutor.')+
  _mWarn('Restaurarea dintr-un backup inlocuieste datele categoriilor din fisier. Daca baza e goala la pornire, aplicatia ofera singura: '+_mUi('Importa Backup')+', '+_mUi('Incarca Fisier Sincronizare')+' sau '+_mUi('Configurare Noua')+'.')},
 en:{t:'Synchronisation and backup',
  lead:'Data lives in the browser. Linked to a <strong>sync file</strong> (ideally in OneDrive or Google Drive), it is protected and usable from several computers.',
  b:'<h4>The sync pill</h4>'+
  _mTbl(null,[
   ['<span class="man-dot" style="background:#EF4444"></span>Not synced','Data is only in this browser. Clearing browser data loses it. Link a file or download a backup.'],
   ['<span class="man-dot" style="background:#F59E0B"></span>Click to reconnect','The file is known but the browser lost permission after a restart. One click reconnects it.'],
   ['<span class="man-dot" style="background:#0FA976"></span>Synced','The file is connected and written automatically. Green does not mean the file is in the cloud — that depends on the folder chosen.']])+
  '<h4>Connecting the file</h4>'+
  _mSteps(['Click the sync pill.',
   _mUi('Create new sync file')+' (first time) or '+_mUi('Reconnect to existing file')+' (second computer).',
   'Choose a folder in OneDrive or Google Drive.'])+
  '<h4>How it works</h4>'+
  _mUl(['Each change is written to the file after about 2 seconds; colleagues changes are read every 30 seconds (configurable). Per record, the newest version wins.',
   '<strong>Two people on the same record:</strong> on save the application notices someone else changed it meanwhile and asks — OK overwrites, Cancel keeps the colleague version.',
   _mUi('Sync history')+' shows the last 50 synchronisations and who changed what.'])+
  '<h4>Backup</h4>'+
  _mTbl(['','Sync file','JSON backup'],[
   ['What','The data source, always current','A copy at one moment'],
   ['When written','Automatically, on every change','When you press &#9196; or '+_mUi('Download JSON backup')],
   ['Purpose','Working on several computers','Safety net, recovery']])+
  _mTip('OneDrive and Google Drive keep the version history of the sync file (right-click the file &rarr; versions) — you can recover the state of a few days ago. Details on the Help page.')+
  _mWarn('Restoring from a backup replaces the data of the categories in the file. If the database is empty at startup, the application offers: '+_mUi('Import backup')+', '+_mUi('Load sync file')+' or '+_mUi('New setup')+'.')}},

{id:'gdpr',grp:'sys',ico:'&#128274;',
 ro:{t:'Date personale si AI',
  lead:'Ce date personale tine aplicatia, ce nu tine si ce pleaca la un serviciu AI, daca il folosesti.',
  b:'<h4>Ce se pastreaza</h4>'+
  _mTbl(null,[
   ['Pacienti','Doar <strong>initiale, data nasterii, sex</strong> (si mediul urban/rural in fisa IAAM). Fara nume, CNP sau adresa.'],
   ['CNP din fisierele de laborator','Se citeste <strong>doar in memorie</strong>, ca sa se afle data nasterii si sexul, si nu se salveaza.'],
   ['Personal expus (AES)','Un cod intern, fara nume. Statusul vaccinal HVB e singura data de sanatate individuala.'],
   ['Echipa CPIAAM','Numele si functiile semnatarilor, pentru documente.']])+
  '<h4>Ce pleaca la AI</h4>'+
  '<p>'+aiDataNote(false)+'</p>'+   // portat din IPC Manager 0.20/0.25: din anonymizeForAI (ai.js se incarca inaintea manualului)
  _mTip('<strong>Ollama</strong> ruleaza modelul pe calculatorul tau, deci nimic nu pleaca din spital.')+
  _mWarn(aiKeyWhere(false)+' Tine aceste fisiere doar in foldere la care au acces colegii din CPIAAM.')+
  '<h4>In documentele generate</h4>'+
  '<p>Rapoartele au subsolul „Confidential — Uz intern” si nota de protectie a datelor. Fisa IAAM si ancheta contin initialele si data nasterii, ca in formularul oficial — trateaza-le ca documente medicale.</p>'},
 en:{t:'Personal data and AI',
  lead:'What personal data the application keeps, what it does not, and what goes to an AI service if you use one.',
  b:'<h4>What is kept</h4>'+
  _mTbl(null,[
   ['Patients','Only <strong>initials, date of birth, sex</strong> (and urban/rural in the HAI record). No name, national ID or address.'],
   ['National ID in lab files','Read <strong>only in memory</strong>, to derive date of birth and sex, and not saved.'],
   ['Exposed staff','An internal code, no name. HBV vaccination status is the only individual health data item.'],
   ['IPC team','Names and positions of signers, for documents.']])+
  '<h4>What goes to AI</h4>'+
  '<p>'+aiDataNote(true)+'</p>'+
  _mTip('<strong>Ollama</strong> runs the model on your computer, so nothing leaves the hospital.')+
  _mWarn(aiKeyWhere(true)+' Keep these files only in folders the IPC team can access.')+
  '<h4>In generated documents</h4>'+
  '<p>Reports carry the “Confidential — Internal use” footer and the data protection note. The HAI form and investigation contain initials and date of birth, as in the official form — treat them as medical documents.</p>'}},

{id:'ajutor',grp:'sys',page:'ajutor',
 ro:{t:'Cand ceva nu merge',
  lead:'Unde gasesti raspunsuri si cum raportezi o problema.',
  b:_mBoxes([
   ['Ajutor / Intrebari','Intrebarile frecvente, cu cautare, si glosarul de abrevieri folosit in rapoarte.','ajutor'],
   ['Versiuni','Ce s-a schimbat in fiecare versiune, explicat pentru utilizator.','changelog'],
   ['Despre','Versiunea, licenta, '+_mUi('Verifica update-uri')+'.','about']])+
  '<h4>Securitate si date</h4><p>Butonul '+_mUi('&#128274; Securitate si date')+' din capul paginii Ajutor (si legatura din Despre si din cardul „Protectia datelor” din Configurare) deschide pagina care spune, scrisa din codul versiunii si din setarile spitalului: ce date stocheaza aplicatia, unde stau si cine le vede, ce pleaca de pe calculator si ce nu pleaca niciodata, ce contin fisierul de sincronizare si copiile, rolurile GDPR, cum se sterg datele si cum se verifica totul in browser. Alaturi, '+_mUi('&#9993; Scrie autorului')+' deschide programul de e-mail cu adresa autorului si subiectul completat (numele aplicatiei si versiunea); nu se trimite nimic singur.</p>'+
  '<h4>Raporteaza o problema</h4>'+
  _mSteps(['Pagina Ajutor &rarr; „Raporteaza o problema”: descrie ce ai facut si ce s-a intamplat.',
   _mUi('&#128269; Ruleaza Diagnostic')+' adauga versiunea, browserul, numarul de inregistrari pe module si erorile recente — nu si continutul inregistrarilor.',
   'Trimite pe email, copiaza sau descarca raportul.'])+
  _mTip('Inainte de orice operatie mare (import masiv, restaurare, stergere pe module), descarca un backup JSON. E cea mai simpla cale de intoarcere.')},
 en:{t:'When something does not work',
  lead:'Where to find answers and how to report a problem.',
  b:_mBoxes([
   ['Help / FAQ','Frequently asked questions, with search, and the abbreviation glossary used in reports.','ajutor'],
   ['Versions','What changed in each version, explained for the user.','changelog'],
   ['About','Version, licence, '+_mUi('Check for updates')+'.','about']])+
  '<h4>Security and data</h4><p>The '+_mUi('&#128274; Security and data')+' button at the top of the Help page (and the link in About and in the “Data protection” card in Settings) opens the page that states, written from the code of the version and from the hospital settings: what data the application stores, where it is and who can see it, what leaves the computer and what never leaves, what the synchronisation file and the copies contain, the GDPR roles, how data is deleted and how to check everything in the browser. Next to it, '+_mUi('&#9993; Write to the author')+' opens your e-mail program with the author’s address and the subject filled in (the application name and version); nothing is sent by itself.</p>'+
  '<h4>Report a problem</h4>'+
  _mSteps(['Help page &rarr; “Report a problem”: describe what you did and what happened.',
   _mUi('&#128269; Run diagnostic')+' adds the version, browser, record counts per module and recent errors — not the record contents.',
   'Send by email, copy or download the report.'])+
  _mTip('Before any large operation (bulk import, restore, per-module deletion), download a JSON backup. It is the simplest way back.')}}
];
