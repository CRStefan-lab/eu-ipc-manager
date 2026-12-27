// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Calendar & Termene
// ═════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// 0.20 (R2 §1.12; din CPIAAM 14.12) - O SINGURA definitie a „zilelor pana la termen”: zile intregi intre miezuri de noapte
// LOCALE (parseDate + todayStart, Math.round), folosita si de badge (deadlineStatus), si de cardurile de sus, si de randurile
// „depasit”. Inainte badge-ul folosea new Date('AAAA-LL-ZZ') (miezul noptii UTC) + Math.ceil si dadea alta zi decat cardurile
// intre 00:00 si 03:00, iar o data neinterpretabila era numarata la carduri ca scadenta azi. null = fara data / neinterpretabila.
// Testat in dev-tools/test_xdr_engine.js (sectiunea „Editia EU”): 00:30, 23:30, trecerea la ora de iarna/vara, acordul cu cardurile.
function _dlDaysLeft(dueDate){var d=parseDate(dueDate);return d?Math.round((d-todayStart())/864e5):null}
function deadlineStatus(d){
  var isEN=CFG.lang==='en';
  // v13.46 - statusuri consolidate: 'trimis' (legacy) se afiseaza ca 'Finalizat'
  if(d.status==='finalizat'||d.status==='trimis')return{cls:'bdg-g',text:(isEN?'Completed':'Finalizat'),icon:icoDot('ok')};
  if(!d.due_date)return{cls:'bdg-b',text:d.status||'—',icon:''};
  const diff=_dlDaysLeft(d.due_date);if(diff===null)return{cls:'bdg-b',text:d.status||'—',icon:''};
  if(diff<0)return{cls:'bdg-r',text:(isEN?'Overdue ('+Math.abs(diff)+' days)':'Depasit ('+Math.abs(diff)+' zile)'),icon:icoDot('alarm')};
  if(diff<=7)return{cls:'bdg-a',text:diff+(isEN?' days':' zile'),icon:icoDot('warn')};
  if(diff<=30)return{cls:'bdg-a',text:diff+(isEN?' days':' zile'),icon:icoDot('warn')};
  return{cls:'bdg-g',text:diff+(isEN?' days':' zile'),icon:icoDot('ok')};
}
var _termFilters={search:'',dest:'',status:'active'};  // default: show only non-finalized
// Group expanded state: { parentName: true/false }
var _termExpanded=window._termExpanded||{};window._termExpanded=_termExpanded;
async function rTerm(el){
  const isEN=CFG.lang==='en';
  const allData=(await ga('deadlines')).sort((a,b)=>{if(!a.due_date)return 1;if(!b.due_date)return-1;return new Date(a.due_date)-new Date(b.due_date)});
  const tf=_termFilters;

  // Filter predicate (used for both templates and instances)
  function matchesFilters(d){
    if(tf.dest){const q=tf.dest.toLowerCase();if(!(d.recipient||'').toLowerCase().includes(q))return false}
    // Status filter: 'active' means neinceput+in_lucru (pending work), '' means all, specific value = exact match
    if(tf.status==='active'){if(d.status==='finalizat'||d.status==='trimis')return false}
    else if(tf.status&&d.status!==tf.status)return false;
    if(tf.search){const q=tf.search.toLowerCase();
      const fields=[d.name||'',d.recipient||'',d.due_date||'',d.observations||''];
      if(!fields.some(x=>x.toLowerCase().includes(q)))return false}
    return true;
  }

  // v13.51 - auto-reparare inregistrari clasificate greşit inainte de fix: o raportare
  // 'singulara'/'perioada' salvata ca template nu apărea in KPI-uri, nu genera notificari
  // si stătea inutil in secţiunea Repetitive. Nu poate avea instante (nu se genereaza pentru
  // aceste frecvente), deci reclasificarea e sigura. Scrie in DB doar daca exista ce reparat.
  const misclassified=allData.filter(d=>d._isTemplate&&(d.frequency==='singulara'||d.frequency==='perioada'));
  if(misclassified.length>0){
    for(const d of misclassified){d._isTemplate=false;await pt('deadlines',d)}
    if(typeof showToast==='function')showToast(isEN?misclassified.length+' one-time report(s) moved to "One-time Reports" and included in deadlines':misclassified.length+' raportare/raportari unice mutate la „Raportari Singulare" si incluse in termene');
  }

  // Split: templates (parents), instances (children with _parentName), standalone (no parent)
  const templates=allData.filter(d=>d._isTemplate);
  const instancesByParent={};
  const standalone=[];
  allData.forEach(d=>{
    if(d._isTemplate)return;
    if(d._parentName){
      if(!instancesByParent[d._parentName])instancesByParent[d._parentName]=[];
      instancesByParent[d._parentName].push(d);
    } else {
      standalone.push(d);
    }
  });

  // KPIs (always from full dataset, not filtered — user wants total picture)
  const upcoming=allData.filter(d=>{if(!d.due_date||d.status==='trimis'||d.status==='finalizat'||d._isTemplate)return false;const diff=_dlDaysLeft(d.due_date);return diff!==null&&diff>=0&&diff<=30}).length;
  const overdue=allData.filter(d=>{if(!d.due_date||d.status==='trimis'||d.status==='finalizat'||d._isTemplate)return false;return _dlDaysLeft(d.due_date)<0}).length;   // v13.94 (G-38) depasit = ziua de dupa scadenta
  const totalReports=templates.length+standalone.length;

  let h='<div class="kg">'+
    '<div class="kc'+kcState('n')+'">'+kcIco('clock')+'<div class="kl">'+(isEN?'Next 30 days':'Urmatoarele 30 Zile')+'</div><div class="kv">'+upcoming+'</div></div>'+
    '<div class="kc'+kcState('al',overdue)+'">'+kcIco('clock')+'<div class="kl">'+(isEN?'Overdue':'Depasite')+'</div><div class="kv">'+overdue+'</div></div>'+
    '<div class="kc'+kcState('n')+'">'+kcIco('file-text')+'<div class="kl">'+(isEN?'Total Reports':'Total Raportari')+'</div><div class="kv">'+totalReports+'</div><div class="ks">'+templates.length+' '+(isEN?'recurring':'repetitive')+' · '+standalone.length+' '+(isEN?'one-time':'singulare')+'</div></div></div>';

  // Filter bar
  // 1.0+ J3c (sistemul J, grupul D4) - pagina „Raportari / Termene” pe clasele din styles.css („Calendar (J3)”); asezarea ramane cea de azi
  h+='<div class="ac-filters term-filters">'+
    '<input type="text" placeholder="'+(isEN?'Search...':'Cauta...')+'" value="'+esc(tf.search)+'" id="term-search" oninput="_termFilters.search=this.value;_renderKeepFocus()" class="term-search">'+
    '<select onchange="_termFilters.status=this.value;render()">'+
      '<option value="active"'+(tf.status==='active'?' selected':'')+'>'+(isEN?'Only pending (default)':'Doar nefinalizate')+'</option>'+
      '<option value=""'+(tf.status===''?' selected':'')+'>'+(isEN?'All statuses':'Toate statusurile')+'</option>'+
      '<option value="neinceput"'+(tf.status==='neinceput'?' selected':'')+'>'+(isEN?'Not started':'Neinceput')+'</option>'+
      '<option value="in_lucru"'+(tf.status==='in_lucru'?' selected':'')+'>'+(isEN?'In progress':'In lucru')+'</option>'+
      '<option value="finalizat"'+(tf.status==='finalizat'||tf.status==='trimis'?' selected':'')+'>'+(isEN?'Completed':'Finalizat')+'</option></select>'+
    '<button class="btn bo bsm" onclick="_termFilters={search:\'\',dest:\'\',status:\'active\'};render()">'+(isEN?'Clear filters':'Scoate filtrele')+'</button>'+
    '<button class="btn bo bsm" onclick="_termExpandAll(true)">'+(isEN?'Expand all':'Deschide toate')+'</button>'+
    '<button class="btn bo bsm" onclick="_termExpandAll(false)">'+(isEN?'Collapse all':'Inchide toate')+'</button>'+
  '</div>';

  h+='<div class="act-row"><span class="act-sp"></span>'+
    // v0.15 EU - memento-uri pentru datele europene + zilele de constientizare. 0.40 M7: butonul „Termene conform OMS” al editiei RO nu mai exista
    // (raportarile nationale vin din profilul tarii, D1).
    '<button class="btn bo" onclick="creeazaRaportariEU()" title="'+(isEN?'Annual reminders for the European surveillance data (CDI, hospital antimicrobial consumption, EARS-Net, annual report) and the awareness days (5 May, 18 November)':'Memento-uri anuale pentru datele europene de supraveghere (ICD, consumul de antimicrobiene, EARS-Net, raportul anual) si zilele de constientizare (5 mai, 18 noiembrie)')+'">'+ico('clipboard-list')+(isEN?'Add European dates':'Adauga termenele europene')+'</button>'+
    '<button class="btn bp" onclick="editDeadline()">+ '+(isEN?'Add report':'Adauga raportare')+'</button></div>'+
    _calNatNote(isEN);

  // ── Section: Recurring reports (grouped by template) ──
  // 23.12.2026 - termenele planului anual aprobat (plan_date.js, planDeadlines) sunt un grup pe an, fara sablon: planul se schimba in pagina Obiective
  const planGroups=allData.filter(d=>d._planYear).map(d=>+d._planYear).filter((y,i,l)=>l.indexOf(y)===i).sort((x,y)=>y-x).map(y=>({id:'plan_'+y,name:'Plan '+y,_plan:y,recipient:'',frequency:''}));
  [[isEN?'Annual plan':'Planul anual',planGroups],[isEN?'Recurring Reports':'Raportari Repetitive',templates]].forEach(([secTitle,groups])=>{
  if(!groups.length)return;
    _termHiddenCompletedCount=0; // v13.39 - reset counter pentru hint
    h+='<div class="pn"><div class="ph"><h3>'+secTitle+'</h3></div><div class="pb term-list">';
    groups.forEach(t=>{
      // Filter template by search/recipient (but NOT by status — template itself has no status)
      if(tf.search||tf.dest){
        const tCheck=Object.assign({},t,{status:''}); // bypass status filter
        const sf={search:tf.search,dest:tf.dest,status:''};
        const origStatus=tf.status;tf.status='';
        const tm=matchesFilters(t);tf.status=origStatus;
        if(!tm&&!(instancesByParent[t.name]||[]).some(matchesFilters))return; // hide entirely if no match
      }
      const instances=(instancesByParent[t.name]||[]).filter(matchesFilters);
      const allInstances=instancesByParent[t.name]||[];
      const done=allInstances.filter(i=>i.status==='finalizat'||i.status==='trimis').length;
      const pending=allInstances.length-done;
      // v13.39 - ascunde template-ul daca filtrul "Doar nefinalizate" e activ SI toate instantele sunt done (100%).
      // Pastreaza templates fara instante (ex: singulara cu 0/0) pentru ca user-ul poate vrea sa le vada.
      if(tf.status==='active' && allInstances.length>0 && pending===0){
        _termHiddenCompletedCount=(_termHiddenCompletedCount||0)+1;
        return; // skip — toate done
      }
      const overdueCnt=allInstances.filter(i=>i.status!=='finalizat'&&i.status!=='trimis'&&i.due_date&&_dlDaysLeft(i.due_date)<0).length;
      const expanded=_termExpanded[t.name]===true;
      const freqLabel=t.frequency==='zilnic'?(isEN?'Daily':'Zilnic'):t.frequency==='saptamanal'?(isEN?'Weekly':'Saptamanal'):t.frequency==='lunar'?(isEN?'Monthly':'Lunar'):t.frequency==='trimestrial'?(isEN?'Quarterly':'Trimestrial'):t.frequency==='anual'?(isEN?'Yearly':'Anual'):esc(t.frequency);
      const pctDone=allInstances.length?Math.round(done/allInstances.length*100):0;
      // 1.0+ J3c - aceeasi regula ca pana acum (100 % = ok, >= 50 % = avertisment, altfel alarma), ca clasa: bara pe --c-*, textul pe cerneala starii
      const badgeSt=pctDone===100?'ok':pctDone>=50?'av':'al';

      h+='<div id="dl-tpl-'+esc(t.id)+'" class="term-group'+(expanded?' open':'')+'">'+
        '<div class="term-h"'+(expanded?'':svRid(allInstances))+' onclick="_termToggle('+_jsArg(t.name)+')">'+
          '<span class="term-chev">'+ico('chevron-right','solo')+'</span>'+
          '<div class="term-main">'+
            '<div class="term-name">'+(t._plan?(isEN?'Plan ':'Planul ')+t._plan:esc(t.name))+'</div>'+
            '<div class="term-meta">'+
              (t._plan?'':'<span class="bdg bdg-b">'+freqLabel+'</span> ')+
              (t.recipient?ico('map-pin')+esc(t.recipient)+' · ':'')+
              '<span class="term-done st-'+badgeSt+'">'+done+'/'+allInstances.length+' '+(isEN?'done':'finalizate')+'</span>'+
              // 1.0+ J3c - „ramase” in cerneala avertismentului (--c-warn-ink; --c-warn e pentru bare, 3,3:1 pe card)
              (pending>0?' · <span class="term-rem">'+pending+' '+(isEN?'remaining':'ramase')+'</span>':'')+   // 0.40 M7a (N6, din CPIAAM 14.7)
              (overdueCnt>0?' · <span class="term-late-n">'+overdueCnt+' '+(isEN?'overdue':'depasite')+'</span>':'')+
            '</div>'+
          '</div>'+
          '<div class="term-prog"><div class="term-pct">'+pctDone+'%</div><div class="term-bar"><div class="term-fill st-'+badgeSt+'" style="width:'+pctDone+'%"></div></div></div>'+
          '<div onclick="event.stopPropagation()" class="term-acts">'+
            (t._plan?'<button class="btn bo bsm" onclick="planOpen('+t._plan+')">'+(isEN?'Open the plan':'Deschide planul')+'</button>':
            '<button class="btn bo bsm" onclick="editDeadline('+_jsArg(t.id)+')" title="'+(isEN?'Edit template':'Editeaza sablonul')+'">&#9998;</button>'+
            // 1.0+ J4-0 (retusul lui Fable la J3): stergerea sablonului e gri, rosie doar la hover si la focus (ca .act-del); rosu = alarma
            '<button class="btn bo bsm term-del" onclick="if(confirm(\''+(isEN?'Delete template AND all its instances?':'Sterge sablonul + toate instantele?')+'\'))_termDeleteTemplate('+_jsArg(t.id)+','+_jsArg(t.name)+')" title="'+(isEN?'Delete':'Sterge')+'">'+ico('trash-2','solo')+'</button>')+
          '</div>'+
        '</div>';
      if(expanded){
        h+='<div class="term-body">';
        if(instances.length===0){
          h+='<div class="term-empty">'+
            (allInstances.length===0?(isEN?'No instances yet. Save template to auto-generate.':'Nicio instanta. Salveaza sablonul pentru generare.'):(isEN?'No instances match current filters.':'Nicio instanta cu filtrele curente.'))+
          '</div>';
        } else {
          h+='<table class="dt term-inst"><thead><tr><th>'+(isEN?'Instance':'Instanta')+'</th><th>'+(isEN?'Due date':'Termen')+'</th><th>'+(isEN?'Status':'Status')+'</th><th>'+(isEN?'Actions':'Actiuni')+'</th></tr></thead><tbody>';
          instances.forEach(d=>{
            const isOverdue=d.status!=='finalizat'&&d.status!=='trimis'&&d.due_date&&_dlDaysLeft(d.due_date)<0;
            h+='<tr id="dl-row-'+esc(d.id)+'"'+(isOverdue?' class="term-late"':'')+'><td>'+esc(d.name)+'</td><td>'+esc(fmtDate(d.due_date))+'</td>'+
              '<td><select onchange="updateDeadlineStatus('+_jsArg(d.id)+',this.value)" class="term-st">'+
                '<option value="neinceput"'+(d.status==='neinceput'?' selected':'')+'>'+(isEN?'Not started':'Neinceput')+'</option>'+
                '<option value="in_lucru"'+(d.status==='in_lucru'?' selected':'')+'>'+(isEN?'In progress':'In lucru')+'</option>'+
                '<option value="finalizat"'+(d.status==='finalizat'||d.status==='trimis'?' selected':'')+'>'+(isEN?'Completed':'Finalizat')+'</option></select></td>'+
              '<td class="act"><button onclick="editDeadline('+_jsArg(d.id)+')">&#9998;</button><button onclick="delRec(\'deadlines\','+_jsArg(d.id)+')">'+ico('trash-2','solo')+'</button></td></tr>';
          });
          h+='</tbody></table>';
        }
        h+='</div>';
      }
      h+='</div>';
    });
    // v13.39 - hint la final daca filtrul a ascuns template-uri 100% finalizate
    if(_termHiddenCompletedCount>0){
      h+='<div class="term-hint">'+
        '&#10003; '+_termHiddenCompletedCount+' '+(isEN?'completed report(s) hidden by filter':'raportari complet finalizate (ascunse de filtru)')+
        ' · <a href="#" onclick="event.preventDefault();_termFilters.status=\'\';render()">'+(isEN?'show all':'arata toate')+'</a>'+
        '</div>';
    }
    h+='</div></div>';
  });

  // ── Section: Orphan instances (parent template was deleted) ──
  const templateNames=new Set(templates.concat(planGroups).map(t=>t.name));
  const orphansByParent={};
  Object.keys(instancesByParent).forEach(pn=>{
    if(!templateNames.has(pn))orphansByParent[pn]=instancesByParent[pn];
  });
  const orphanParentNames=Object.keys(orphansByParent);
  if(orphanParentNames.length>0){
    const totalOrphans=orphanParentNames.reduce((s,pn)=>s+orphansByParent[pn].length,0);
    h+='<div class="pn term-sec term-orph"><div class="ph"><h3>'+ico('triangle-alert')+
      (isEN?'Orphan Instances':'Raportari orfane')+' ('+totalOrphans+')</h3></div><div class="pb">'+
      '<div class="ib wrn term-orph-ib">'+
        (isEN?'These instances have no parent template (template was deleted or renamed). Recreate the template to group them, or delete them all.':'Aceste instante nu au sablon-parinte (sablonul a fost sters sau redenumit). Recreeaza sablonul pentru a le grupa, sau sterge-le pe toate.')+
      '</div>';
    orphanParentNames.forEach(pn=>{
      const insts=orphansByParent[pn];
      const done=insts.filter(i=>i.status==='finalizat'||i.status==='trimis').length;
      const sampleRecipient=insts[0]&&insts[0].recipient||'—';
      h+='<div class="term-orph-r">'+
        '<div class="term-orph-row">'+
          '<div class="term-main"><strong>'+esc(pn)+'</strong>'+
            ' <span class="term-meta-i">'+insts.length+' '+(isEN?'instances':'instante')+' · '+done+' '+(isEN?'done':'finalizate')+'</span>'+
            '<div class="term-meta">'+(isEN?'Sample recipient':'Destinatar')+': '+esc(sampleRecipient)+'</div>'+
          '</div>'+
          '<button class="btn bo bsm" onclick="_termRestoreOrphanTemplate('+_jsArg(pn)+','+_jsArg(sampleRecipient)+')">'+(isEN?'Recreate template':'Recreeaza sablonul')+'</button>'+
          '<button class="btn btn-danger bsm" onclick="_termDeleteOrphans('+_jsArg(pn)+')">'+(isEN?'Delete all':'Sterge toate')+'</button>'+
        '</div></div>';
    });
    h+='</div></div>';
  }

  // ── Section: Standalone (one-time) reports ──
  const standaloneFiltered=standalone.filter(matchesFilters);
  if(standalone.length>0 || templates.length===0){
    h+='<div class="pn term-sec"><div class="ph"><h3>'+(isEN?'One-time Reports':'Raportari Singulare')+'</h3></div><div class="pb term-scroll">';
    if(standaloneFiltered.length===0){
      // 0.34 (54) - fara nicio raportare singulara mesajul nu e „filtre” (filtrul implicit „Doar nefinalizate” e mereu activ)
      h+=!standalone.length?emptyState((isEN?'No one-time reports defined.':'Nicio raportare singulara definita.'),{label:(isEN?'Add report':'Adauga raportare'),onclick:'editDeadline()'},'calendar')
        :'<div class="es"><p>'+(tf.search||tf.status?(isEN?'No match with current filters.':'Nicio raportare gasita.'):(isEN?'No one-time reports defined.':'Nicio raportare singulara definita.'))+'</p></div>';
    } else {
      h+='<table class="dt"><thead><tr><th>'+(isEN?'Name':'Denumire')+'</th><th>'+(isEN?'Recipient':'Destinatar')+'</th><th>'+(isEN?'Due date':'Termen')+'</th><th>'+(isEN?'Status':'Status')+'</th><th>'+(isEN?'Actions':'Actiuni')+'</th></tr></thead><tbody>';
      standaloneFiltered.forEach(d=>{
        const isOverdue=d.status!=='finalizat'&&d.status!=='trimis'&&d.due_date&&_dlDaysLeft(d.due_date)<0;
        h+='<tr id="dl-row-'+esc(d.id)+'"'+(isOverdue?' class="term-late"':'')+'><td><strong>'+esc(d.name)+'</strong></td><td>'+esc(d.recipient||'—')+'</td>'+
          // v13.51 - arata FEREASTRA cand exista data de inceput (raportare care trebuie facuta intr-un interval)
          '<td class="term-date">'+(d.start_date?esc(fmtDate(d.start_date))+' — '+esc(fmtDate(d.due_date)):esc(fmtDate(d.due_date)))+
            (d.start_date&&d.status!=='finalizat'&&d.status!=='trimis'&&new Date(d.start_date+'T00:00:00')>new Date()?'<div class="term-meta">'+(isEN?'opens ':'se deschide ')+esc(fmtDate(d.start_date))+'</div>':'')+'</td>'+
          '<td><select onchange="updateDeadlineStatus('+_jsArg(d.id)+',this.value)" class="term-st">'+
            '<option value="neinceput"'+(d.status==='neinceput'?' selected':'')+'>'+(isEN?'Not started':'Neinceput')+'</option>'+
            '<option value="in_lucru"'+(d.status==='in_lucru'?' selected':'')+'>'+(isEN?'In progress':'In lucru')+'</option>'+
            '<option value="finalizat"'+(d.status==='finalizat'||d.status==='trimis'?' selected':'')+'>'+(isEN?'Completed':'Finalizat')+'</option></select></td>'+
          '<td class="act"><button onclick="editDeadline('+_jsArg(d.id)+')">&#9998;</button><button onclick="delRec(\'deadlines\','+_jsArg(d.id)+')">'+ico('trash-2','solo')+'</button></td></tr>';
      });
      h+='</tbody></table>';
    }
    h+='</div></div>';
  }

  el.innerHTML=h;

  // Scroll + highlight if navigated from calendar popup or dashboard alert
  setTimeout(()=>_termApplyHighlight(),100);
}

// Toggle expand/collapse for a template group + auto-expand parent when navigating to instance
function _termToggle(parentName){
  _termExpanded[parentName]=!_termExpanded[parentName];
  render();
}
function _termExpandAll(expand){
  // Populate based on known templates
  ga('deadlines').then(all=>{
    all.filter(d=>d._isTemplate).forEach(t=>{_termExpanded[t.name]=expand});
    all.filter(d=>d._planYear).forEach(d=>{_termExpanded['Plan '+d._planYear]=expand});
    render();
  });
}
async function _termDeleteTemplate(tId,tName){
  const all=await ga('deadlines'),u=[];
  for(const d of all){
    if(d.id===tId||(d._parentName===tName&&!d._isTemplate))await dl('deadlines',d.id,u);
  }
  await delDone(u);
}

// Orphan recovery: recreate missing parent template from orphan instances
async function _termRestoreOrphanTemplate(parentName,recipient){
  const isEN=CFG.lang==='en';
  // Infer frequency from instances (check names like "— S15 2026" for weekly, month name for monthly)
  const all=await ga('deadlines');
  const insts=all.filter(d=>d._parentName===parentName&&!d._isTemplate);
  if(!insts.length){alert(isEN?'No orphan instances found.':'Nicio instanta orfana.');return}
  // Guess frequency from name pattern
  var freq='singulara';
  if(insts.some(i=>/— S\d+ /.test(i.name||'')))freq='saptamanal';
  else if(insts.some(i=>/— (Ianuarie|Februarie|Martie|Aprilie|Mai|Iunie|Iulie|August|Septembrie|Octombrie|Noiembrie|Decembrie) /.test(i.name||'')))freq='lunar';
  if(!confirm((isEN?'Recreate parent template ':'Recreez sablonul ')+'"'+parentName+'"'+(isEN?' with frequency ':' cu frecventa ')+freq+'?'))return;
  await pt('deadlines',{_isTemplate:true,name:parentName,recipient:recipient||'',frequency:freq,day_of_week:0,active_months:[],status:'neinceput'});
  render();
}
async function _termDeleteOrphans(parentName){
  const isEN=CFG.lang==='en';
  if(!confirm((isEN?'Delete all orphan instances of ':'Sterg toate instantele orfane ale "')+parentName+'"?'))return;
  const all=await ga('deadlines'),u=[];
  for(const d of all){
    if(d._parentName===parentName&&!d._isTemplate)await dl('deadlines',d.id,u);
  }
  await delDone(u);
}

// Scroll-to + flash highlight when navigated from calendar/dashboard
async function _termApplyHighlight(){
  const nh=window._navHighlight;
  if(!nh||nh.id==null)return;
  // If this deadline is an instance with a parent, auto-expand the parent first
  try{
    const all=await ga('deadlines');
    const rec=all.find(d=>d.id===nh.id);
    if(rec&&rec._parentName&&!_termExpanded[rec._parentName]){
      _termExpanded[rec._parentName]=true;
      window._navHighlight=nh; // preserve for next render
      render();
      return;
    }
  }catch(e){}

  const row=document.getElementById('dl-row-'+nh.id);
  if(row){
    row.scrollIntoView({behavior:'smooth',block:'center'});
    const origBg=row.style.background;
    row.style.transition='background .6s';row.style.background='var(--c-warn-bg)';
    setTimeout(()=>{row.style.background=origBg},1800);
  }
  window._navHighlight=null;
}
var _DL_DAYS=['Luni','Marti','Miercuri','Joi','Vineri','Sambata','Duminica'];
var _DL_DAYS_EN=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
function _dlFreqExtra(r){
  // Conditional fields based on frequency
  var isEN=CFG.lang==='en';
  var f=r.frequency||'singulara';
  var h='<div id="freq-extra" class="cald-mt8">';
  if(f==='zilnic'){
    // Zilnic genereaza pana la 365 de termene pe an, deci are nevoie de doua limitari care la
    // celelalte frecvente nu conteaza: zilele lucratoare (multe raportari zilnice de spital nu se
    // fac sambata si duminica) si lunile active. Fara ele, un singur sablon zilnic ar umple
    // calendarul si lista „urmatoarele 30 de zile" ar avea 30 de randuri numai de la el.
    h+='<div class="fg"><label class="cald-dflex-aicenter-g6-b400">'+
      '<input type="checkbox" id="f-lucr"'+((r.workdays_only!==false)?' checked':'')+(isEN?'> Working days only (Monday–Friday)</label></div>':'> Doar in zilele lucratoare (Luni–Vineri)</label></div>');
    h+=(isEN?'<div class="fg"><label>Active months</label><div id="f-months" class="cald-dflex-fwwrap-g3">':'<div class="fg"><label>Lunile active</label><div id="f-months" class="cald-dflex-fwwrap-g3">');
    var amZ=r.active_months||[];
    for(var mz=1;mz<=12;mz++){var chZ=amZ.includes(mz);h+='<label style="font-size:11px;cursor:pointer;padding:2px 5px;border:1px solid var(--brd);border-radius:4px;background:'+(chZ?'var(--c-info)':'var(--bg)')+';color:'+(chZ?'var(--onAccent)':'inherit')+'"><input type="checkbox" value="'+mz+'" '+(chZ?'checked':'')+' onchange="this.parentElement.style.background=this.checked?\'var(--c-info)\':\'var(--bg)\';this.parentElement.style.color=this.checked?\'var(--onAccent)\':\'inherit\'" class="cald-dnone">'+MO[mz-1].slice(0,3)+'</label>';}
    h+=(isEN?'</div><div class="cald-fs11-ctxtL">Unticked = all year. Without a "Start date", deadlines are generated <strong>from today onwards</strong>, not retroactively from 1 January.</div></div>':'</div><div class="cald-fs11-ctxtL">Nebifat = tot anul. Fara „Data inceput", termenele se genereaza <strong>de azi inainte</strong>, nu retroactiv de la 1 ianuarie.</div></div>');
  } else if(f==='saptamanal'){
    h+=(isEN?'<div class="fr"><div class="fg"><label>Day of the week</label><select id="f-dow">':'<div class="fr"><div class="fg"><label>Ziua din saptamana</label><select id="f-dow">');
    for(var i=0;i<7;i++)h+='<option value="'+i+'"'+((r.day_of_week||0)==i?' selected':'')+'>'+(isEN?_DL_DAYS_EN:_DL_DAYS)[i]+'</option>';
    h+='</select></div>';
    h+=(isEN?'<div class="fg"><label>Active months</label><div id="f-months" class="cald-dflex-fwwrap-g3">':'<div class="fg"><label>Lunile active</label><div id="f-months" class="cald-dflex-fwwrap-g3">');
    var am=r.active_months||[];
    for(var m=1;m<=12;m++){var ch=am.includes(m);h+='<label style="font-size:11px;cursor:pointer;padding:2px 5px;border:1px solid var(--brd);border-radius:4px;background:'+(ch?'var(--c-info)':'var(--bg)')+';color:'+(ch?'var(--onAccent)':'inherit')+'"><input type="checkbox" value="'+m+'" '+(ch?'checked':'')+' onchange="this.parentElement.style.background=this.checked?\'var(--c-info)\':\'var(--bg)\';this.parentElement.style.color=this.checked?\'var(--onAccent)\':\'inherit\'" class="cald-dnone">'+MO[m-1].slice(0,3)+'</label>';}
    h+=(isEN?'</div><div class="cald-fs11-ctxtL">Tick the months in which you report. Unticked = all year.</div></div></div>':'</div><div class="cald-fs11-ctxtL">Bifeaza lunile in care raportezi. Nebifat = tot anul.</div></div></div>');
  } else if(f==='lunar'){
    h+=(isEN?'<div class="fg cald-xw200"><label>Due by day</label><input type="number" id="f-dom" min="1" max="28" value="'+esc(r.day_of_month||15)+'" class="cald-w60"><span class="cald-fs11-ctxtL-ml4">of each month</span></div>':'<div class="fg cald-xw200"><label>Pana pe data de</label><input type="number" id="f-dom" min="1" max="28" value="'+esc(r.day_of_month||15)+'" class="cald-w60"><span class="cald-fs11-ctxtL-ml4">a fiecarei luni</span></div>');
  }
  h+='</div>';
  return h;
}
async function editDeadline(id){
  var isEN=CFG.lang==='en';
  let r=id?(await ga('deadlines')).find(x=>x.id===id):{frequency:'singulara',status:'neinceput'};if(!r)r={frequency:'singulara',status:'neinceput'};
  if(id&&r.id!==undefined)_editRemember('deadlines',r);   // v13.98
  openM(id?(isEN?'Edit Report':'Editare Raportare'):(isEN?'New Report':'Raportare Noua'),
    (isEN?'<div class="fg"><label>Report name</label><input id="f-name" value="':'<div class="fg"><label>Denumire raportare</label><input id="f-name" value="')+esc(r.name||'')+'"></div>'+   // v13.96 (G-52) esc: un ghilimel in nume trunchia campul si orfaniza instantele
    (isEN?'<div class="fr"><div class="fg"><label>Recipient</label><input id="f-dest" value="':'<div class="fr"><div class="fg"><label>Destinatar</label><input id="f-dest" value="')+esc(r.recipient||'')+'" placeholder="'+esc(cpv('authorities.publicHealthDir'))+', '+esc(cpv('authorities.environment'))+', '+esc(cpv('authorities.accreditation'))+', Manager..."></div>'+
    (isEN?'<div class="fg"><label>Frequency</label><select id="f-freq" onchange="_dlFreqChange()">':'<div class="fg"><label>Frecventa</label><select id="f-freq" onchange="_dlFreqChange()">')+
      '<option value="singulara"'+(r.frequency==='singulara'?' selected':'')+(isEN?'>One-time</option>':'>Singulara</option>')+
      '<option value="zilnic"'+(r.frequency==='zilnic'?' selected':'')+(isEN?'>Daily</option>':'>Zilnic</option>')+
      '<option value="saptamanal"'+(r.frequency==='saptamanal'?' selected':'')+(isEN?'>Weekly</option>':'>Saptamanal</option>')+
      '<option value="lunar"'+(r.frequency==='lunar'?' selected':'')+(isEN?'>Monthly</option>':'>Lunar</option>')+
      '<option value="trimestrial"'+(r.frequency==='trimestrial'?' selected':'')+(isEN?'>Quarterly</option>':'>Trimestrial</option>')+
      '<option value="anual"'+(r.frequency==='anual'?' selected':'')+(isEN?'>Yearly</option>':'>Anual</option>')+
      '<option value="perioada"'+(r.frequency==='perioada'?' selected':'')+(isEN?'>Defined period</option></select>':'>Perioada definita</option></select>')+
      (isEN?'<div class="cald-fs11-ctxtL-mt2">Defined period = one-time deadline with custom dates</div></div></div>':'<div class="cald-fs11-ctxtL-mt2">Perioada definita = termen unic cu date personalizate</div></div></div>')+
    _dlFreqExtra(r)+
    // v13.46 - data de inceput a perioadei de raportare. Fara ea generarea pornea mereu de la 1 ianuarie
    // si producea termene inainte de perioada reala (ex: raportare 15.06-11.11 genera si S1-S2 din iunie).
    (isEN?'<div class="fr3"><div class="fg"><label>Start date</label><input type="date" id="f-start" value="':'<div class="fr3"><div class="fg"><label>Data inceput</label><input type="date" id="f-start" value="')+esc(r.start_date||'')+'">'+
      (isEN?'<div class="cald-fs11-ctxtL-mt2">Optional — no deadlines are generated before this date</div></div>':'<div class="cald-fs11-ctxtL-mt2">Optional — nu se genereaza termene inainte de aceasta data</div></div>')+
    (isEN?'<div class="fg"><label>Deadline</label><input type="date" id="f-due" value="':'<div class="fg"><label>Termen limita</label><input type="date" id="f-due" value="')+esc(r.due_date||'')+'">'+
      (isEN?'<div class="cald-fs11-ctxtL-mt2">No deadlines are generated after this date</div></div>':'<div class="cald-fs11-ctxtL-mt2">Nu se genereaza termene dupa aceasta data</div></div>')+
    '<div class="fg"><label>Status</label><select id="f-st">'+
      '<option value="neinceput"'+(r.status==='neinceput'?' selected':'')+(isEN?'>Not started</option>':'>Neinceput</option>')+
      '<option value="in_lucru"'+(r.status==='in_lucru'?' selected':'')+(isEN?'>In progress</option>':'>In lucru</option>')+
      '<option value="finalizat"'+(r.status==='finalizat'||r.status==='trimis'?' selected':'')+(isEN?'>Completed</option></select></div></div>':'>Finalizat</option></select></div></div>')+
    (isEN?'<div class="fg"><label>External link / URL (optional)</label><input id="f-url" value="':'<div class="fg"><label>Link / URL extern (optional)</label><input id="f-url" value="')+esc(r.url||'')+'"></div>'+
    (isEN?'<div class="fg"><label>Notes</label><textarea id="f-obs" rows="2">':'<div class="fg"><label>Observatii</label><textarea id="f-obs" rows="2">')+esc(r.observations||'')+'</textarea></div>',
  (isEN?'<button class="btn bo" onclick="safeCloseM()">Cancel</button><button class="btn bp" onclick="saveDeadline(':'<button class="btn bo" onclick="safeCloseM()">Anuleaza</button><button class="btn bp" onclick="saveDeadline(')+_jsArg(id||null)+(isEN?')">Save</button>':')">Salveaza</button>'));
  setTimeout(()=>{addDatePreview('f-start');addDatePreview('f-due');attachDirtyTracking()},50);
}
function _dlFreqChange(){
  var fe=document.getElementById('freq-extra');if(!fe)return;
  var f=document.getElementById('f-freq').value;
  fe.innerHTML=_dlFreqExtra({frequency:f}).replace(/<div id="freq-extra"[^>]*>/,'').replace(/<\/div>$/,'');
}
async function saveDeadline(id){
  const v=s=>{var e=document.getElementById(s);return e?e.value:''};
  const rec={name:v('f-name').trim(),recipient:v('f-dest').trim(),frequency:v('f-freq'),start_date:v('f-start'),due_date:v('f-due'),status:v('f-st'),url:v('f-url').trim(),observations:v('f-obs').trim()};
  if(!rec.name){alert(_M('Completeaza denumirea.'));return}
  // v13.46 - validare interval: data de inceput nu poate fi dupa termenul limita
  if(rec.start_date&&rec.due_date&&rec.start_date>rec.due_date){alert(_M('Data de inceput este dupa termenul limita. Corecteaza intervalul.'));return}
  // Save frequency-specific fields
  if(rec.frequency==='zilnic'){
    var elLucr=document.getElementById('f-lucr');
    rec.workdays_only=elLucr?!!elLucr.checked:true;
    var mCbsZ=document.querySelectorAll('#f-months input[type=checkbox]:checked');
    var amZ=Array.from(mCbsZ).map(cb=>+cb.value);
    rec.active_months=amZ.length===12?[]:amZ;
  }
  if(rec.frequency==='saptamanal'){
    rec.day_of_week=+(v('f-dow'))||0;
    var mCbs=document.querySelectorAll('#f-months input[type=checkbox]:checked');
    var am=Array.from(mCbs).map(cb=>+cb.value);
    rec.active_months=am.length===12?[]:am; // [] = all months
  }
  if(rec.frequency==='lunar'){
    rec.day_of_month=+(v('f-dom'))||15;
  }
  if(id){
    rec.id=id;
    // v13.62 - saveDeadline reconstruia inregistrarea de la zero, deci editarea unei INSTANTE
    // generate dintr-un template ii stergea _parentName. Instanta se desprindea din grup, disparea
    // din contorul lui, iar la urmatoarea salvare a template-ului _genInstancesForTemplate n-o mai
    // vedea si genera inca una pentru aceeasi luna — doua termene pentru acelasi raport.
    // Pastram campurile interne ale inregistrarii existente, nu doar acesta.
    if(!(await _editCheckConflict('deadlines',id)))return;   // v13.98
    var _ex=(await gaAll('deadlines')).find(function(x){return x.id===id});
    if(_ex)Object.keys(_ex).forEach(function(k){if(k.charAt(0)==='_'&&k!=='_isTemplate'&&!(k in rec))rec[k]=_ex[k]});
    // 0.28 (4) - trimestrial / anual nu au camp de zi (si de luna) in dialog: ziua si luna sablonului raman (raportarile europene si cele din
    // profilul de tara au ziua 31 sau o luna anume; fara asta, o editare le muta pe 15 decembrie).
    if(_ex&&_ex.frequency===rec.frequency&&(rec.frequency==='trimestrial'||rec.frequency==='anual')){['day_of_month','month_of_year'].forEach(function(k){if(_ex[k]!=null&&!(k in rec))rec[k]=_ex[k]})}
  }
  // v13.51 FIX - inainte ORICE raportare salvata primea _isTemplate=true, inclusiv cele
  // 'singulara' / 'perioada'. Consecinte: ajungeau in secţiunea "Raportari Repetitive" cu 0/0
  // instante, NU apareau in "Raportari Singulare", si — cel mai grav — erau excluse din
  // KPI-urile "Urmatoarele 30 zile" / "Depasite" si din notificarile din clopotel
  // (toate filtreaza pe !_isTemplate). Deci o raportare unica devenea invizibila pentru alertare.
  // Template = doar frecventele care genereaza efectiv instante.
  rec._isTemplate=!!(rec.frequency&&rec.frequency!=='singulara'&&rec.frequency!=='perioada');
  await pt('deadlines',rec);
  // Auto-generate instances for recurring deadlines
  if(rec.frequency&&rec.frequency!=='singulara'&&rec.frequency!=='perioada'){
    // MASURAT, nu presupus: generarea a 103 instante zilnice dureaza 64 ms, iar randarea paginii
    // cu ele e instantanee. Pusesem aici un ecran de asteptare crezand ca dureaza secunde — dar
    // cele „9 secunde" pe care le masurasem erau propriul sleep din test, nu aplicatia. Un overlay
    // care apare si dispare in 50 ms e un clipit, adica mai rau decat nimic.
    var genCnt=await _genInstancesForTemplate(rec);
    if(_calGenLast.keptRemoved&&typeof showToast==='function')showToast(calKeptRemovedNote(_calGenLast.keptRemoved));   // 1.0 G3-a (K5)
    else toastSaved();   // 1.3 (2): sablonul repetitiv se salva fara confirmare
    logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' deadline — '+rec.name+(genCnt?' (+'+genCnt+' instances)':''):(id?'Editat':'Adaugat')+' termen — '+rec.name+(genCnt?' (+'+genCnt+' instante)':''));
  } else {
    logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' deadline — '+rec.name:(id?'Editat':'Adaugat')+' termen — '+rec.name);toastSaved();
  }
  closeM();render();
}
async function updateDeadlineStatus(id,status){
  const data=await ga('deadlines');const rec=data.find(x=>x.id===id);if(!rec)return;
  rec.status=status;await pt('deadlines',rec);
}
// Format date as YYYY-MM-DD using local timezone (not UTC)
// 0.28 (5) - id-ul unei instante generate = id-ul sablonului + data termenului. La trecerea anului, _calEnsureInstancesForYear ruleaza
// pe fiecare calculator; cu id aleator, doua calculatoare pe acelasi fisier generau fiecare instantele anului nou, iar sincronizarea
// (care uneste pe id) le pastra pe amandoua: fiecare termen de doua ori. Cu acelasi id, ele sunt aceeasi inregistrare. Verificarea pe
// _parentName + data ramane, deci instantele vechi (cu id aleator) nu se dubleaza nici ele. Sablon fara id: id aleator, ca inainte.
function _calInstId(t,due){return (t&&t.id!=null&&t.id!=='')?'dli_'+String(t.id)+'_'+due:undefined}
// 1.0 G3-a (K5) - fraza „termenele sterse raman sterse” (salvarea sablonului, „Genereaza”); '' la 0
function calKeptRemovedNote(n){return !n?'':n===1?_M('Un termen sters inainte ramane sters (nu se genereaza din nou).'):_Mf('{n} termene sterse inainte raman sterse (nu se genereaza din nou).',{n:n})}
function _localDateStr(dt){return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0')}

// 1.0 G3-a (K5) - rezultatul ultimului apel: cate instante noi si cate sterse au ramas sterse (mesajele celor care cheama)
var _calGenLast={added:0,keptRemoved:0};
// 1.0 G5-j: `yr` = anul pentru care se genereaza (implicit A.year); pornirea il cere si pentru anul calendaristic curent (init.js).
async function _genInstancesForTemplate(t,yr){
  var y=yr||A.year;var existing=await ga('deadlines');var cnt=0,deleted=0,dedupedDup=0,keptRemoved=0;
  // 1.0 G3-a (K5) - o instanta are id din continut (dli_ + sablon + data, 0.28), deci una stearsa de spital are tombstone cu ACELASI id.
  // ga() nu-l vede, iar pt() fara preserveMeta scoate marcajul de stergere (0.27): fara verificarea pe gaAll, fiecare salvare a sablonului,
  // „Genereaza” sau sincronizarea profilului ar reinvia tacut termenul sters, pe orice calculator. Regula e cea a sabloanelor dlp_
  // (calSyncProfileTemplates, 0.28). Instantele vechi cu id aleator (dinainte de 0.28) nu se pot recunoaste dupa stergere (tombstone-ul
  // nu pastreaza data): pentru ele ramane comportamentul de pana acum.
  var delIds={};(await gaAll('deadlines')).forEach(function(d){if(d&&d._deleted&&String(d.id).indexOf('dli_')===0)delIds[d.id]=1});
  var _keptDel=function(due){var iid=_calInstId(t,due);if(iid&&delIds[iid]){keptRemoved++;return true}return false};
  // v13.18 - termen limita HARD pe template: t.due_date opreste generarea cand instantele depasesc
  // v13.21 - FIX: dedup pe _parentName (nu name - care difera prin sufix S19/Mai/etc), plus stergere duplicate existente
  var hardLimit=t.due_date?new Date(t.due_date+'T23:59:59'):null;
  // v13.46 - limita INFERIOARA (simetrica cu hardLimit): nu genereaza termene inainte de start_date
  var softStart=t.start_date?new Date(t.start_date+'T00:00:00'):null;
  // ZILNIC, fara data de inceput: se genereaza DE AZI INAINTE, nu de la 1 ianuarie.
  // La saptamanal, generarea retroactiva pe tot anul inseamna vreo 30 de termene depasite —
  // suparator, dar suportabil. La zilnic inseamna 159, care ineaca lista de „Depasite" si o fac
  // inutila: adevaratele intarzieri se pierd printre ele. Nimeni nu vrea sa raporteze retroactiv
  // triajul de acum sapte luni. Cine chiar vrea istoricul, pune explicit data de inceput.
  if(!softStart&&t.frequency==='zilnic'){
    var azi=new Date();azi.setHours(0,0,0,0);
    if(azi.getFullYear()===y)softStart=azi;
  }
  // Index instante existente ale acestui template, dupa due_date. Daca exista mai multe pentru acelasi due_date, pastram prima si stergem restul (cleanup duplicate generate de bug v13.18)
  var ownInsts=existing.filter(function(d){return d._parentName===t.name});
  var byDue={};
  for(var oi=0;oi<ownInsts.length;oi++){
    var inst=ownInsts[oi];var due=inst.due_date||'';
    if(!byDue[due])byDue[due]=inst;
    else{await dl('deadlines',inst.id);dedupedDup++}
  }
  if(t.frequency==='zilnic'){
    // Un termen pe zi. Numele instantei poarta data, nu numarul saptamanii — la o raportare
    // zilnica „S32" nu ar spune nimic.
    var amD=t.active_months||[];var toateD=!amD.length;
    var lucr=(t.workdays_only!==false);
    var dz=new Date(y,0,1);
    while(dz.getFullYear()===y){
      if(hardLimit&&dz>hardLimit)break;
      if(softStart&&dz<softStart){dz.setDate(dz.getDate()+1);continue}
      var jd=dz.getDay();// 0=Duminica, 6=Sambata
      var okZi=!lucr||(jd>=1&&jd<=5);
      var moD=dz.getMonth()+1;
      if(okZi&&(toateD||amD.includes(moD))){
        var dueD=_localDateStr(dz);
        if(!byDue[dueD]&&!_keptDel(dueD)){
          await pt('deadlines',{id:_calInstId(t,dueD),name:t.name+' — '+fmtDate(dueD),recipient:t.recipient,
            frequency:'singulara',due_date:dueD,status:'neinceput',_parentName:t.name},true);
          cnt++;
        }
      }
      dz.setDate(dz.getDate()+1);
    }
  } else if(t.frequency==='saptamanal'){
    var targetDow=t.day_of_week||0;
    var jsDow=(targetDow+1)%7; // 0=Luni→JS1, ..., 6=Duminica→JS0
    var am=t.active_months||[];var allMonths=!am.length;
    var dt=new Date(y,0,1);
    while(dt.getDay()!==jsDow)dt.setDate(dt.getDate()+1);
    while(dt.getFullYear()===y){
      // v13.18 - oprire la termen limita
      if(hardLimit&&dt>hardLimit)break;
      // v13.46 - sar peste saptamanile dinaintea datei de inceput (continue, nu break — inca urmeaza cele valide)
      if(softStart&&dt<softStart){dt.setDate(dt.getDate()+7);continue}
      var mo=dt.getMonth()+1;
      if(allMonths||am.includes(mo)){
        var dueW=_localDateStr(dt);
        var wk=Math.ceil((Math.round((dt-new Date(y,0,1))/86400000)+1)/7);   // v13.97 zile intregi, imun la ora de vara
        // v13.21 dedup pe _parentName (corect)
        if(!byDue[dueW]&&!_keptDel(dueW)){
          // v0.16 - in engleza „W” (week); in romana ramane „S” (saptamana)
          await pt('deadlines',{id:_calInstId(t,dueW),name:t.name+(CFG.lang==='en'?' — W':' — S')+wk+' '+y,recipient:t.recipient,frequency:'singulara',due_date:dueW,status:'neinceput',_parentName:t.name},true);
          cnt++;
        }
      }
      dt.setDate(dt.getDate()+7);
    }
  } else {
    // 0.28 (4) - anual: luna din sablon (month_of_year, 1-12); fara ea, decembrie, ca pana acum
    var moy=parseInt(t.month_of_year,10);if(!(moy>=1&&moy<=12))moy=12;
    var months=t.frequency==='lunar'?[1,2,3,4,5,6,7,8,9,10,11,12]:t.frequency==='trimestrial'?[3,6,9,12]:t.frequency==='anual'?[moy]:[];
    var dom=t.day_of_month||15;
    for(var mi=0;mi<months.length;mi++){
      var m=months[mi];
      var maxDay=new Date(y,m,0).getDate();var clampedDom=Math.min(dom,maxDay);
      var dueM=y+'-'+String(m).padStart(2,'0')+'-'+String(clampedDom).padStart(2,'0');
      // v13.18 - oprire la termen limita
      if(hardLimit&&new Date(dueM+'T00:00:00')>hardLimit)continue;
      // v13.46 - sar peste lunile dinaintea datei de inceput
      if(softStart&&new Date(dueM+'T00:00:00')<softStart)continue;
      // v13.21 dedup pe _parentName (corect)
      if(!byDue[dueM]&&!_keptDel(dueM)){
        // 1.0 G5-d (gasit la sonda alarmelor): luna din numele instantei, in limba de acum (getMO), nu din globala MO, care porneste romaneasca si
        // se actualizeaza abia in init (updateMO): o instanta generata inainte iesea „Ian 2027” in engleza. Numele salvat ramane al generarii.
        // Garda: contextele care incarca calendar.js fara config.js (suita) au doar MO.
        await pt('deadlines',{id:_calInstId(t,dueM),name:t.name+' — '+((typeof getMO==='function'?getMO():MO)[m-1]||'')+' '+y,recipient:t.recipient,frequency:'singulara',due_date:dueM,status:'neinceput',_parentName:t.name},true);
        cnt++;
      }
    }
  }
  // v13.18 - cleanup: sterg instante deja generate (parent=t.name) care depasesc termenul curent
  if(hardLimit){
    var stale=existing.filter(function(d){return d._parentName===t.name&&d.due_date&&new Date(d.due_date+'T00:00:00')>hardLimit});
    for(var si=0;si<stale.length;si++){await dl('deadlines',stale[si].id);deleted++}
  }
  // v13.46 - cleanup simetric: sterg instantele generate INAINTE de data de inceput.
  // Asa se curata automat termenele gresite deja create (cazul raportarii 15.06 care generase si S1-S2 din iunie).
  if(softStart){
    var early=existing.filter(function(d){return d._parentName===t.name&&d.due_date&&new Date(d.due_date+'T00:00:00')<softStart});
    for(var ei=0;ei<early.length;ei++){await dl('deadlines',early[ei].id);deleted++}
  }
  // v13.22 - cleanup luni inactive: cand user editeaza template si elimina luni din active_months,
  // instantele din lunile excluse trebuie sterse. Re-iau lista existing dupa cleanup-uri anterioare.
  var fresh=await ga('deadlines');
  var ownAfter=fresh.filter(function(d){return d._parentName===t.name&&d.due_date});
  if(t.frequency==='saptamanal'||t.frequency==='zilnic'){
    // Acelasi cleanup se aplica si la „zilnic": lunile sunt bifate de user in ambele cazuri.
    var amSat=t.active_months||[];
    if(amSat.length>0){ // doar daca user a bifat luni specific (nu toate)
      for(var ai=0;ai<ownAfter.length;ai++){
        var inst=ownAfter[ai];
        var month=parseInt(inst.due_date.substring(5,7));
        if(amSat.indexOf(month)<0){await dl('deadlines',inst.id);deleted++}
      }
    }
  }
  // Pentru lunar/trimestrial/anual: lunile sunt fixe (nu user-bifate), deci nu aplic.
  _calGenLast={added:cnt,keptRemoved:keptRemoved};
  if(dedupedDup>0&&typeof showToast==='function')showToast(CFG.lang==='en'?'Automatic clean-up: '+dedupedDup+' duplicates, '+deleted+' from inactive months/past the end date deleted for '+t.name:'Curatare automata: '+dedupedDup+' duplicate, '+deleted+' din luni inactive/peste termen sterse pentru '+t.name);
  return cnt;
}

// v13.97 (G-51) - instantele unui sablon se generau doar la salvarea lui: in ianuarie KPI-ul „Urmatoarele
// 30 zile" era 0 si clopotelul tacea pana redeschideai si salvai fiecare sablon. Acum, o data pe an si pe
// sesiune (la pornire si la deschiderea calendarului), sabloanele fara nicio instanta pe anul curent
// primesc instantele — aceeasi functie, acelasi dedup pe _parentName + data.
var _calEnsuredYears={};
async function _calEnsureInstancesForYear(yr){
  var y=yr||A.year;if(_calEnsuredYears[y])return 0;_calEnsuredYears[y]=true;
  var all=await ga('deadlines');
  var templates=all.filter(function(d){return d._isTemplate&&d.frequency&&d.frequency!=='singulara'&&d.frequency!=='perioada'});
  var cnt=0;
  for(var i=0;i<templates.length;i++){var t=templates[i];
    var hasInst=all.some(function(d){return d._parentName===t.name&&String(d.due_date||'').indexOf(y+'-')===0});
    if(hasInst)continue;
    if(t.due_date&&String(t.due_date)<y+'-01-01')continue;   // termen limita in trecut: sablonul e incheiat
    try{cnt+=await _genInstancesForTemplate(t,y)}catch(e){console.warn('[CPIAAM] instante sablon',t.name,e)}
  }
  return cnt;
}
async function genRecurringDeadlines(){
  var y=A.year;var existing=await ga('deadlines');
  var templates=existing.filter(d=>d._isTemplate&&d.frequency&&d.frequency!=='singulara'&&d.frequency!=='perioada');
  if(templates.length===0){alert(_M('Nu exista raportari repetitive.'));return}
  var cnt=0,kept=0;
  for(var i=0;i<templates.length;i++){cnt+=await _genInstancesForTemplate(templates[i]);kept+=_calGenLast.keptRemoved}
  alert(_Mf('{c} instante generate pentru {y}.',{c:cnt,y:y})+(kept?'\n'+calKeptRemovedNote(kept):''));render();   // 1.0 G3-a (K5)
}


// ═══════════════════════════════════════════════════════════════
// 0.32 (auditul vizual 2, punctul 37, decizia D5) - culoarea unui eveniment din calendar. Categoria = o culoare de serie sigura
// pentru daltonism in ambele teme (Okabe–Ito: albastru, roz, verde) sau un rol neutru; rosul (--c-alarm) doar pentru ce e depasit
// (termen nefinalizat trecut, document / aviz expirat), chihlimbarul (--c-warn) pentru ce expira in cel mult 30 de zile. Termenul
// finalizat ramane cu instruirile (verde), ca in legenda de dinainte. Clasele (cal-dot / cal-evt-label) sunt in styles.css; legenda,
// una singura: calLegendHTML (pagina Calendar si dashboard-ul).
var CAL_EVT_EXP_SOON=30;
function calEvtClass(kind,dateStr,done){
  var days=_dlDaysLeft(dateStr);
  if(kind==='dl'){if(done)return 'c-trn';return days!==null&&days<0?'s-late':'c-dl'}
  if(kind==='exp'){if(days!==null&&days<0)return 's-late';if(days!==null&&days<=CAL_EVT_EXP_SOON)return 's-soon';return 'c-exp'}
  return {evt:'c-evt',trn:'c-trn',aud:'c-aud',dl0:'c-dl'}[kind]||'c-evt';
}
// 0.32 (45) - aceeasi legenda si sub calendarul mic de pe dashboard (dash=true: sub ambele carduri, pe toata latimea, pentru ca
// si lista „Evenimente” foloseste aceleasi puncte)
function calLegendHTML(isEN,dash){
  // 1.0+ J3c - legenda pe clase (styles.css, „Calendar (J3)”); dash = sub calendarul mic de pe dashboard
  var dot=function(k){return '<span class="cal-dot '+k+'"></span>'};
  return '<div class="cal-legend'+(dash?' dash':'')+'">'+
    '<span>'+dot('c-dl')+(isEN?'Deadlines':'Termene/Raportari')+'</span>'+
    '<span>'+dot('c-exp')+(isEN?'Document expiry':'Expirare documente')+'</span>'+
    '<span>'+dot('c-evt')+(isEN?'Events / Meetings':'Evenimente/Sedinte')+'</span>'+
    '<span>'+dot('c-trn')+(isEN?'Training / completed deadlines':'Instruiri / termene finalizate')+'</span>'+
    '<span>'+dot('c-aud')+(isEN?'Audits':'Audituri')+'</span>'+
    '<span>'+dot('s-late')+(isEN?'Overdue / expired':'Depasite / expirate')+'</span>'+
    '<span>'+dot('s-soon')+(isEN?'Expiring within 30 days':'Expira in 30 de zile')+'</span>'+
  '</div>';
}
var _calMonth=new Date().getMonth(),_calYear=new Date().getFullYear();
async function getCalendarEvents(year,month){
  // v13.12 - parseDate robust + ISO normalizat in event.date (era bug pentru records vechi cu format ISO/RO/timestamp)
  const events=[];
  // Deadlines (red dots)
  const dls=await ga('deadlines');
  dls.forEach(d=>{if(!d.due_date)return;var dt=parseDate(d.due_date);if(!dt)return;
    if(dt.getFullYear()===year&&dt.getMonth()===month){
      var isDone=(d.status==='finalizat'||d.status==='trimis');
      events.push({date:parseDateISO(d.due_date),color:calEvtClass('dl',d.due_date,isDone),label:d.name,type:'deadline',link:'termene',_dlId:d.id,_status:d.status||'neinceput',_recipient:d.recipient||''});
    }});
  // Document expiry (yellow dots)
  const docs=await ga('documents');
  docs.forEach(d=>{if(!d.date_expiry)return;var dt=parseDate(d.date_expiry);if(!dt)return;
    if(dt.getFullYear()===year&&dt.getMonth()===month)
      events.push({date:parseDateISO(d.date_expiry),color:calEvtClass('exp',d.date_expiry),label:d.name,type:'doc_expiry',link:'documente'})});
  // Biocide aviz expiry (orange dots)
  (CFG.biocide_products||[]).forEach(p=>{
    (p.avize||[]).forEach(a=>{if(!a.date_expiry)return;var dt=parseDate(a.date_expiry);if(!dt)return;
      if(dt.getFullYear()===year&&dt.getMonth()===month)
        events.push({date:parseDateISO(a.date_expiry),color:calEvtClass('exp',a.date_expiry),label:(CFG.lang==='en'?(p.name||'Biocide')+' — Authorisation '+(a.nr||''):(p.name||'Biocid')+' — Aviz '+(a.nr||'')),type:'bio_expiry',link:'biocide'})});
  });
  // Manual events (blue dots) — support multi-day via date_end
  const evts=await ga('events');
  const CAT_COLORS={general:'c-evt',meeting:'c-evt',training:'c-trn',audit:'c-aud',deadline:'c-dl',inspection:'c-aud',other:'c-evt'};
  evts.forEach(e=>{if(!e.date)return;
    var start=parseDate(e.date);if(!start)return;
    var end=e.date_end?(parseDate(e.date_end)||start):start;
    for(var d=new Date(start.getTime());d<=end;d.setDate(d.getDate()+1)){
      if(d.getFullYear()===year&&d.getMonth()===month){
        var ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
        events.push({date:ds,color:CAT_COLORS[e.category]||'c-evt',label:e.title,type:'manual',id:e.id,description:e.description||'',category:e.category||'general'});
      }
    }
  });
  return events;
}
var _calView='month',_calTab='calendar';// 'calendar' or 'termene'
function getMonthNames(){return CFG.lang==='en'?LANG.en.months_full:T('months_full_ro')}
function buildMonthGrid(y,m,events,compact){
  // v13.12 - getCalendarEvents normalizeaza ev.date la ISO YYYY-MM-DD, deci slice(-2) functioneaza acum corect
  const dayNames=T('cal_days');
  const evMap={};events.forEach(ev=>{var iso=ev.date&&/^\d{4}-\d{2}-\d{2}$/.test(ev.date)?ev.date:parseDateISO(ev.date);if(!iso)return;var day=parseInt(iso.slice(-2));if(!evMap[day])evMap[day]=[];evMap[day].push(ev)});
  const firstDay=new Date(y,m,1).getDay();const startOff=(firstDay+6)%7;
  const daysInMonth=new Date(y,m+1,0).getDate();const prevDays=new Date(y,m,0).getDate();
  const today=new Date();const isCurrentMonth=today.getFullYear()===y&&today.getMonth()===m;const todayDate=today.getDate();
  let grid='';
  for(let i=0;i<7;i++)grid+='<div class="cal-hdr">'+dayNames[i]+'</div>';
  const totalCells=Math.ceil((startOff+daysInMonth)/7)*7;
  for(let i=0;i<totalCells;i++){
    const dayNum=i-startOff+1;let cls='cal-day',num='',dayEvts=[];
    if(dayNum<1){cls+=' other';num=prevDays+dayNum}
    else if(dayNum>daysInMonth){cls+=' other';num=dayNum-daysInMonth}
    else{
      num=dayNum;if(isCurrentMonth&&dayNum===todayDate)cls+=' today';dayEvts=evMap[dayNum]||[];
      // Highlight future days with events
      if(dayEvts.length){
        var cellDate=new Date(y,m,dayNum);
        if(cellDate>=new Date(today.getFullYear(),today.getMonth(),today.getDate()))cls+=' cal-has-evt';
        else cls+=' cal-has-evt-past';
      }
    }
    const dateStr=dayNum>=1&&dayNum<=daysInMonth?y+'-'+String(m+1).padStart(2,'0')+'-'+String(dayNum).padStart(2,'0'):'';
    // Count badge (v13.15 - aratam count si in compact / mini-cal pentru ca dot-urile mici de 7px sunt greu de numarat)
    var countBadge=dayEvts.length>1?'<span class="cal-count">'+dayEvts.length+'</span>':'';
    grid+='<div class="'+cls+'"'+(dateStr&&!compact?' onclick="calDayClick(\''+dateStr+'\')"':'')+'>'+
      '<div class="day-num">'+num+countBadge+'</div>'+
      (dayEvts.length?'<div class="cal-dots">'+dayEvts.map(e=>'<div class="cal-dot '+esc(e.color)+'" title="'+esc(e.label)+'"></div>').join('')+'</div>'+
        (!compact?dayEvts.slice(0,2).map(e=>'<div class="cal-evt-label '+esc(e.color)+'">'+esc(e.label)+'</div>').join('')+
        (dayEvts.length>2?'<div class="cal-evt-label cal-evt-more">+'+(dayEvts.length-2)+'</div>':''):'')
      :'')+
    '</div>';
  }
  return grid;
}
async function rCalendar(el){
  try{await _calEnsureInstancesForYear()}catch(e){}   // v13.97 (G-51)
  const isEN=CFG.lang==='en';
  // Tab bar: Calendar | Raportari
  // 0.33 (60): taburile subliniate (tabBar), handlerul de azi
  let tabs_h=tabBar([{id:'calendar',label:ico('calendar')+(isEN?'Calendar':'Calendar'),onclick:"_calTab='calendar';render()"},
    {id:'termene',label:ico('clipboard-list')+(isEN?'Reporting Deadlines':'Raportari / Termene'),onclick:"_calTab='termene';render()"}],_calTab,'main');
  if(_calTab==='termene'){el.innerHTML=tabs_h;const termDiv=document.createElement('div');el.appendChild(termDiv);return rTerm(termDiv)}
  const y=_calYear,m=_calMonth;
  const mNames=getMonthNames();
  // Month selector options
  let mOpts='';for(let i=0;i<12;i++)mOpts+='<option value="'+i+'"'+(i===m?' selected':'')+'>'+mNames[i]+'</option>';
  // Nav bar
  let nav_h='<div class="cal-nav">'+
    '<button onclick="calNav(-1)">'+ico('chevron-left','solo')+'</button>'+
    '<select onchange="_calMonth=+this.value;render()">'+mOpts+'</select>'+
    '<input type="number" value="'+y+'" onchange="_calYear=+this.value;render()" class="cal-year-in">'+
    '<button onclick="calNav(1)">'+ico('chevron-right','solo')+'</button>'+
    '<button onclick="calToday()" class="btn bo bsm" style="margin-left:4px">'+T('cal_today')+'</button>'+
    tabBar([{id:'month',label:T('cal_month_view'),onclick:"_calView='month';render()"},{id:'year',label:T('cal_year_view'),onclick:"_calView='year';render()"}],_calView,'pill','tb-inline')+
    '<button onclick="editCalEvent()" class="btn bp bsm" style="margin-left:auto">+ '+T('cal_add_event')+'</button>'+
  '</div>';
  if(_calView==='year'){
    // Year view: 12 small months
    let yg='<div class="cal-year-grid">';
    for(let mi=0;mi<12;mi++){
      const evts=await getCalendarEvents(y,mi);
      yg+='<div class="cal-year-month" onclick="_calMonth='+mi+';_calView=\'month\';render()">'+
        '<h5>'+mNames[mi]+'</h5><div class="cal-grid">'+buildMonthGrid(y,mi,evts,true)+'</div></div>';
    }
    yg+='</div>';
    el.innerHTML=tabs_h+nav_h+yg+
      '<div class="cal-popup-ov" id="cal-pop-ov" onclick="closeCalPopup()"></div>'+
      '<div class="cal-popup" id="cal-pop" style="display:none"></div>';
  } else {
    const events=await getCalendarEvents(y,m);
    var calLegend=calLegendHTML(isEN);
    el.innerHTML=tabs_h+nav_h+'<div class="cal-grid">'+buildMonthGrid(y,m,events,false)+'</div>'+calLegend+
      '<div class="cal-popup-ov" id="cal-pop-ov" onclick="closeCalPopup()"></div>'+
      '<div class="cal-popup" id="cal-pop" style="display:none"></div>';
  }
}
function calNav(dir){_calMonth+=dir;if(_calMonth>11){_calMonth=0;_calYear++}if(_calMonth<0){_calMonth=11;_calYear--}render()}
function calToday(){_calMonth=new Date().getMonth();_calYear=new Date().getFullYear();_calView='month';render()}
async function calDayClick(dateStr){
  const events=await getCalendarEvents(_calYear,_calMonth);
  const day=parseInt(dateStr.slice(-2));
  const dayEvts=events.filter(e=>e.date===dateStr);
  const isEN=CFG.lang==='en';
  const mNames=isEN?LANG.en.months:MO;
  const pop=document.getElementById('cal-pop'),ov=document.getElementById('cal-pop-ov');
  let h='<div class="cal-popup-h"><span>'+day+' '+mNames[parseInt(dateStr.slice(5,7))-1]+' '+dateStr.slice(0,4)+'</span>'+
    '<button class="btn bo bsm" onclick="closeCalPopup()" aria-label="'+(isEN?'Close':'Inchide')+'">'+ico('x','solo')+'</button></div>'+
    '<div class="cal-popup-body">';
  if(!dayEvts.length){h+='<p class="calp-ctxtL-tacenter-p16">'+T('cal_no_events')+'</p>'}
  else{dayEvts.forEach(ev=>{
    const catNames={general:'General',meeting:isEN?'Meeting':'Sedinta',training:isEN?'Training':'Instruire',audit:'Audit',deadline:isEN?'Deadline':'Termen',inspection:isEN?'Inspection':'Inspectie',other:isEN?'Other':'Altele'};
    const typeLabel=ev.type==='deadline'?T('cal_deadline'):ev.type==='doc_expiry'?T('cal_doc_expiry'):ev.type==='bio_expiry'?(isEN?'Biocide expiry':'Expirare aviz biocid'):(ev.category?catNames[ev.category]||T('cal_manual'):T('cal_manual'));
    h+='<div class="cal-popup-ev"><div class="dot cal-dot '+esc(ev.color||'c-evt')+'"></div>'+
      '<div class="calp-f1"><strong>'+esc(ev.label)+'</strong><br><span class="calp-fs11-ctxtL">'+typeLabel+'</span>'+
      (ev.description?'<br><span class="calp-fs11">'+esc(ev.description)+'</span>':'')+
      (ev.link?'<br><a href="#" onclick="event.preventDefault();_calNavToEvent('+_jsArg(ev.link)+','+_jsArg(ev._dlId!=null?ev._dlId:null)+')" class="calp-fs11-cneutral">'+(isEN?'Go to module':'Mergi la modul')+' →</a>':'')+
      (ev.type==='manual'?'<br><button onclick="closeCalPopup();editCalEvent('+_jsArg(ev.id)+')" class="calp-fs11-cneutral-bgnone-bdnone-curpoin">&#9998; '+(isEN?'Edit':'Editeaza')+'</button>'+
      '<button onclick="deleteCalEvent('+_jsArg(ev.id)+')" class="calp-fs11-calarm-bgnone-bdnone-curpointe">'+T('cal_delete')+'</button>':'')+
    '</div></div>'})}
  h+='<div class="calp-tacenter-pt8"><button class="btn bp bsm" onclick="closeCalPopup();editCalEvent(null,\''+dateStr+'\')">+ '+T('cal_add_event')+'</button></div></div>';
  pop.innerHTML=h;pop.style.display='block';ov.classList.add('sh');
}
function closeCalPopup(){var p=document.getElementById('cal-pop');if(p)p.style.display='none';var o=document.getElementById('cal-pop-ov');if(o)o.classList.remove('sh')}

// Navigate from calendar popup to source module with optional scroll+highlight.
// link = 'termene' | 'documente' | 'biocide' | ...  dlId = deadline id (number) or null
function _calNavToEvent(link,dlId){
  closeCalPopup();
  if(link==='termene'){
    // 'termene' is a tab within Calendar page, not a standalone page
    nav('calendar',{calTab:'termene',highlightId:dlId});
  } else if(dlId!=null){
    nav(link,{highlightId:dlId});
  } else {
    nav(link);
  }
}
async function editCalEvent(id,prefillDate){
  const isEN=CFG.lang==='en';
  let r={title:'',date:prefillDate||todayISO(),date_end:'',category:'general',description:'',notes:''};
  if(id){const rec=(await ga('events')).find(x=>x.id===id);if(rec){r=rec;_editRemember('events',rec)}}   // v13.98
  const catOpts=[{v:'general',n:isEN?'General':'General'},{v:'meeting',n:isEN?'Meeting':'Sedinta'},{v:'training',n:isEN?'Training':'Instruire'},{v:'audit',n:isEN?'Audit':'Audit'},{v:'deadline',n:isEN?'Deadline':'Termen'},{v:'inspection',n:isEN?'Inspection':'Inspectie'},{v:'other',n:isEN?'Other':'Altele'}];
  const catSel=catOpts.map(c=>'<option value="'+c.v+'"'+(r.category===c.v?' selected':'')+'>'+c.n+'</option>').join('');
  openM(id?(isEN?'Edit Event':'Editare Eveniment'):(isEN?'New Event':'Eveniment Nou'),
    '<div class="fr"><div class="fg"><label>'+(isEN?'Title':'Titlu')+' *</label><input id="f-evt-title" value="'+esc(r.title||'')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'Category':'Categorie')+'</label><select id="f-evt-cat">'+catSel+'</select></div></div>'+
    '<div class="fr"><div class="fg"><label>'+(isEN?'Start date':'Data inceput')+' *</label><input type="date" id="f-evt-date" value="'+esc(r.date||'')+'"></div>'+
    '<div class="fg"><label>'+(isEN?'End date':'Data sfarsit')+' <span class="cald-ctxtL-fs11">(optional)</span></label><input type="date" id="f-evt-date-end" value="'+esc(r.date_end||'')+'"></div></div>'+
    '<div class="fg"><label>'+(isEN?'Description':'Descriere')+'</label><textarea id="f-evt-desc" rows="3">'+esc(r.description||'')+'</textarea></div>'+
    '<div class="fg"><label>'+(isEN?'Notes':'Observatii')+'</label><textarea id="f-evt-notes" rows="2">'+esc(r.notes||'')+'</textarea></div>',
    '<button class="btn bo" onclick="safeCloseM()">'+(isEN?'Cancel':'Anuleaza')+'</button>'+
    (id?'<button class="btn btn-danger" onclick="deleteCalEvent('+_jsArg(id)+');closeM()">'+(isEN?'Delete':'Sterge')+'</button>':'')+
    '<button class="btn bp" onclick="saveCalEvent('+_jsArg(id||null)+')">'+(isEN?'Save':'Salveaza')+'</button>');
  setTimeout(()=>{addDatePreview('f-evt-date');addDatePreview('f-evt-date-end');attachDirtyTracking()},50);
}
async function saveCalEvent(id){
  const title=document.getElementById('f-evt-title').value.trim();
  const date=document.getElementById('f-evt-date').value;
  const dateEnd=document.getElementById('f-evt-date-end').value;
  const cat=document.getElementById('f-evt-cat').value;
  const desc=document.getElementById('f-evt-desc').value.trim();
  const notes=document.getElementById('f-evt-notes').value.trim();
  if(!title){alert(CFG.lang==='en'?'Title is required':'Titlul este obligatoriu');return}
  if(!date){alert(CFG.lang==='en'?'Date is required':'Data este obligatorie');return}
  const rec={title:title,date:date,date_end:dateEnd,category:cat,description:desc,notes:notes};
  if(id)rec.id=id;
  if(id&&!(await _editCheckConflict('events',id)))return;   // v13.98
  await pt('events',rec);
  logActivity(CFG.lang==='en'?(id?'Edited':'Added')+' event — '+title:(id?'Editat':'Adaugat')+' eveniment — '+title);toastSaved();closeM();render();
}
async function deleteCalEvent(id){if(!confirm(CFG.lang==='en'?'Delete this event?':'Stergi acest eveniment?'))return;const u=[];await dl('events',id,u);await delDone(u)}
// Mini-calendar + upcoming 7 days for dashboard
// 0.34 (R6) - perioada listei „Upcoming”: redeseneaza doar calendarul mic
function dashCalPeriod(k){window._dashCalPeriod=k;renderDashCalendar().then(function(h){var mc=document.getElementById('dash-mini-cal');if(mc)mc.innerHTML=h})}
async function renderDashCalendar(){
  const now=new Date(),y=now.getFullYear(),m=now.getMonth();
  const isEN=CFG.lang==='en';
  const mNames=isEN?LANG.en.months:MO;
  const events=await getCalendarEvents(y,m);
  const grid=buildMonthGrid(y,m,events,true);
  // Gather ALL upcoming events
  const todayStart=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const allDls=await ga('deadlines'),allDocs=await ga('documents'),allEvts=await ga('events'),allTr=await ga('trainings'),allAud=await ga('audits');
  // v13.12 - parseDate robust pentru toate formate (records vechi cu ISO complet, RO, timestamp ms etc.)
  // v13.16 - multi-day events ongoing: daca date_end >= today, include in Upcoming chiar daca date (start) < today.
  // Display date e start daca-i in viitor, altfel today (apare ca "Azi - in desfasurare").
  var allUpcoming=[];
  allDls.forEach(d=>{if(!d.due_date||d.status==='trimis'||d.status==='finalizat'||d._isTemplate)return;var dt=parseDate(d.due_date);if(dt&&dt>=todayStart)allUpcoming.push({date:parseDateISO(d.due_date),color:calEvtClass('dl',d.due_date,false),label:d.name,link:'termene',_dlId:d.id})});
  allDocs.forEach(d=>{if(!d.date_expiry)return;var dt=parseDate(d.date_expiry);if(dt&&dt>=todayStart)allUpcoming.push({date:parseDateISO(d.date_expiry),color:calEvtClass('exp',d.date_expiry),label:d.name,link:'documente'})});
  allEvts.forEach(e=>{
    if(!e.date)return;
    var start=parseDate(e.date);if(!start)return;
    var end=e.date_end?(parseDate(e.date_end)||start):start;
    var ongoing=start<todayStart && end>=todayStart;
    if(start>=todayStart||ongoing){
      var displayISO=ongoing?(now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0')):parseDateISO(e.date);
      allUpcoming.push({date:displayISO,color:'c-evt',label:e.title+(ongoing?' '+(isEN?'(ongoing)':'(în desfășurare)'):''),link:'calendar',_ongoing:ongoing});
    }
  });
  allTr.forEach(t=>{if(!t.date)return;var dt=parseDate(t.date);if(dt&&dt>=todayStart)allUpcoming.push({date:parseDateISO(t.date),color:'c-trn',label:t.topic||(isEN?'Training':'Instruire'),link:'instruire'})});
  allAud.forEach(a=>{if(!a.date)return;var dt=parseDate(a.date);if(dt&&dt>=todayStart)allUpcoming.push({date:parseDateISO(a.date),color:'c-aud',label:a.type||'Audit',link:'audituri'})});
  (CFG.biocide_products||[]).forEach(p=>{(p.avize||[]).forEach(a=>{if(!a.date_expiry)return;var dt=parseDate(a.date_expiry);if(dt&&dt>=todayStart)allUpcoming.push({date:parseDateISO(a.date_expiry),color:calEvtClass('exp',a.date_expiry),label:(isEN?(p.name||'Biocide')+' — Authorisation '+(a.nr||''):(p.name||'Biocid')+' — Aviz '+(a.nr||'')),link:'biocide'})})});
  allUpcoming.sort((a,b)=>a.date.localeCompare(b.date));

  // Data locala, nu UTC: altfel intre 00:00 si 03:00 evenimentul de azi se eticheta „Maine".
  var todayStr=dateISO(now);
  var tomorrowD=new Date(now);tomorrowD.setDate(tomorrowD.getDate()+1);var tomorrowStr=dateISO(tomorrowD);
  var dotTitles={'c-dl':isEN?'Deadline':'Termen','c-exp':isEN?'Document expiry':'Expirare document','s-soon':isEN?'Document expiry':'Expirare document','c-evt':isEN?'Event':'Eveniment','c-trn':isEN?'Training':'Instruire','c-aud':isEN?'Audit':'Audit'};

  // Filter by period (ev.date este deja ISO YYYY-MM-DD normalizat)
  function filterByDays(days){
    var end=new Date(todayStart.getTime()+(days+1)*864e5);
    return allUpcoming.filter(function(ev){var dt=parseDate(ev.date);return dt&&dt<end});
  }
  // Period tabs: Azi, Maine, 7, 30, 90
  var periods=[
    {key:'azi',label:isEN?'Today':'Azi',days:1},
    {key:'maine',label:isEN?'Tomorrow':'Maine',days:2},
    {key:'7z',label:'7 '+T('cal_zile'),days:7},
    {key:'30z',label:'30 '+T('cal_zile'),days:30},
    {key:'90z',label:'90 '+T('cal_zile'),days:90}
  ];
  // 0.34 (50, D6) - „Upcoming” porneste pe Azi; cand azi nu e nimic, lista spune care e urmatorul (renderUpList)
  var _dashCalPeriod=window._dashCalPeriod||'azi';

  // Render event list
  function renderUpList(items){
    // 0.34 (50, D6) - pe Azi, fara nimic azi: „Nimic programat azi · urmatorul: <data>, <ce>”, cu legatura lui (nu o caseta goala)
    if(!items.length&&_dashCalPeriod==='azi'&&allUpcoming.length){
      var nx=allUpcoming[0],dn=parseDate(nx.date)||todayStart,nxNav=nx._dlId!=null?'_calNavToEvent('+_jsArg(nx.link)+','+_jsArg(nx._dlId)+')':'nav('+_jsArg(nx.link)+')';
      return '<div class="dash-up-next">'+(isEN?'Nothing scheduled today · next: ':'Nimic programat azi · următorul: ')+
        '<a href="#" onclick="'+nxNav+';return false">'+dn.getDate()+' '+mNames[dn.getMonth()]+', '+esc(nx.label)+'</a></div>';
    }
    if(!items.length)return '<div style="padding:12px;text-align:center;color:var(--txtL);font-size:12px">'+T('cal_no_upcoming')+'</div>';
    var h='',lastGrp='';
    items.forEach(function(ev){
      var grp=ev.date===todayStr?(isEN?'Today':'Astazi'):ev.date===tomorrowStr?(isEN?'Tomorrow':'Maine'):'';
      if(!grp){var d2=parseDate(ev.date)||todayStart;var dz=Math.ceil((d2-todayStart)/864e5);grp=dz<=7?(isEN?'This week':'Saptamana aceasta'):dz<=30?(isEN?'This month':'Luna aceasta'):(isEN?'Later':'Mai tarziu')}
      if(grp!==lastGrp){
        var bg=grp===(isEN?'Today':'Astazi')?'background:var(--c-info-bg);border-radius:8px;padding:4px 8px;margin:2px -8px':'padding:4px 8px;margin:2px -8px';
        h+='<div style="font-size:11px;font-weight:700;color:var(--c-neutral);text-transform:uppercase;letter-spacing:.5px;margin-top:'+(lastGrp?'8':'0')+'px;'+bg+'">'+grp+'</div>';
        lastGrp=grp;
      }
      var d3=parseDate(ev.date)||new Date();var dayStr=d3.getDate()+' '+mNames[d3.getMonth()];
      var isToday=ev.date===todayStr;
      var dashNav=ev._dlId!=null?'_calNavToEvent('+_jsArg(ev.link)+','+_jsArg(ev._dlId)+')':'nav('+_jsArg(ev.link)+')';
      h+='<div class="dash-up-item" onclick="'+dashNav+'" style="'+(isToday?'font-weight:600':'')+'">'+
        '<div class="cal-dot '+esc(ev.color)+'" style="width:8px;height:8px;border-radius:50%;flex-shrink:0" title="'+(dotTitles[ev.color]||'')+'"></div>'+
        '<span style="color:var(--txtL);min-width:50px">'+dayStr+'</span>'+
        '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(ev.label)+'</span></div>';
    });
    return h;
  }

  var selItems=_dashCalPeriod==='azi'?filterByDays(1):_dashCalPeriod==='maine'?filterByDays(2):_dashCalPeriod==='30z'?filterByDays(30):_dashCalPeriod==='90z'?filterByDays(90):filterByDays(7);
  // 0.34 (R6) - pastilele trec prin tabBar (0.33, punctul 60): acelasi stil si aceeasi tastatura ca restul; numarul doar cand e > 0.
  // Handlerul are nume propriu (dashCalPeriod), nu mai e codul scris in atribut.
  var tabsHtml='<div class="dash-up-tabs">'+tabBar(periods.map(function(p){var cnt=filterByDays(p.days).length;
    return {id:p.key,label:p.label,n:cnt?cnt:null,onclick:'dashCalPeriod('+_jsArg(p.key)+')'}}),_dashCalPeriod,'pill','tb-inline')+'</div>';

  return '<div class="dash-cal-row" style="margin-bottom:10px">'+
    '<div class="mini-cal" onclick="nav(\'calendar\')" style="cursor:pointer"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">'+
      '<strong style="font-size:13px;color:var(--c-neutral)">'+mNames[m]+' '+y+'</strong>'+
      '</div>'+
      '<div class="cal-grid">'+grid+'</div></div>'+
    '<div class="dash-cal-upcoming"><h4>'+(isEN?'Upcoming':'Evenimente')+'</h4>'+tabsHtml+
      '<div style="max-height:280px;overflow-y:auto">'+renderUpList(selItems)+'</div></div></div>'+calLegendHTML(isEN,true);
}


// 0.40 M7: OMS_RAPORTARI (termenele ordinului romanesc, butonul editiei RO) a iesit; ele sunt in profiles/RO.json (reports).
// ═══ v0.15 EU — termenele editiei europene (decizia userului b4) ═══
// Editia EU nu are termenele ordinului romanesc (registrul la DSP marti, fisele pana in 5 ...). Spitalul raporteaza datele
// europene prin coordonatorul national, care fixeaza termenele; aplicatia pune doar memento-uri anuale, cu data de ajustat,
// plus cele doua zile europene/mondiale cu data fixa. Restul il adauga spitalul cu „+ Adauga raportare”.
// Limba de pornire = limba implicita a editiei (engleza): denumirile sunt cheia de deduplicare.
const EU_RAPORTARI=[
  {name:'CDI surveillance data (ECDC protocol) → national coordinator',recipient:'National surveillance coordinator',frequency:'anual',day_of_month:31,
   obs:'Cases by origin, patient-days, discharges and tests performed: CDI register > hospital summary. The national coordinator sets the actual deadline; adjust the date.'},
  {name:'Hospital antimicrobial consumption (ATC/DDD) → national ESAC-Net focal point',recipient:'National surveillance coordinator',frequency:'anual',day_of_month:31,
   obs:'Hospital-sector consumption in DDD, from Antibiotic consumption; reported separately from the community sector (Regulation (EU) 2026/2097, Annex II, 4.1.3). Adjust the date to the national deadline.'},
  {name:'Invasive isolates (EARS-Net) — check the laboratory submission',recipient:'Laboratory',frequency:'anual',day_of_month:31,
   obs:'Blood and CSF isolates are reported by the laboratory to the national EARS-Net coordinator (Regulation (EU) 2026/2097, Annex II, 4.1.1). The microbiology report has the same indicators.'},
  {name:'Annual IPC activity report → hospital management',recipient:'Hospital management',frequency:'anual',day_of_month:31,
   obs:'Reports > Annual report. Adjust the date to the hospital rules.'}
];
const EU_ZILE=[
  {name:'World Hand Hygiene Day (WHO)',recipient:'Internal (IPC team)',mmdd:'05-05',obs:'WHO campaign, 5 May every year.'},
  {name:'European Antibiotic Awareness Day (ECDC)',recipient:'Internal (IPC team)',mmdd:'11-18',obs:'ECDC campaign, 18 November every year, at the start of World AMR Awareness Week.'}
];
// ═══ 0.28 (4) — raportarile din profilul de tara (Configurare → Tara) ═══
// La salvarea profilului (si la scoaterea lui), fiecare rand din „Raportari nationale” devine un sablon de termen cu id stabil
// (profileReportId: tara + denumire), cu instantele anului din bara de sus. Un sablon din profil al carui rand nu mai e in profil se
// sterge, cu instantele lui viitoare nefinalizate; termenele trecute sau finalizate raman, ca istoric. Un sablon al spitalului cu
// aceeasi denumire are prioritate: cel din profil nu se creeaza. La o schimbare, ce a pus spitalul pe sablon (stare, data de inceput,
// termen limita, link) ramane; restul vine din profil. Un sablon din profil sters de spital ramane sters (verificat pe gaAll).
var CAL_PROFILE_FIELDS=['name','recipient','frequency','day_of_week','active_months','day_of_month','month_of_year','observations'];
// 1.2 (comparatia cu CPIAAM 14.27, grupul 4) - fraza de sub randul de butoane: de unde vin raportarile nationale. In CPIAAM butonul „Termene
// conform OMS” le adauga; aici vin din profilul tarii (0.40 M7, D1), iar un utilizator roman vedea doar termenele europene.
function _calNatNote(isEN){
  var p=profileActive(),n=p?profileList('reports').length:0,go='<a href="#" class="cal-natnote-a" onclick="event.preventDefault();_goCfgTara()">'+(isEN?'Settings, Country tab':'Configurare, fila Tara')+'</a>';
  return '<p class="cal-natnote">'+(n
    ?(isEN?'The '+n+' national '+(n===1?'report comes':'reports come')+' from the country profile ('+esc(p['meta.countryName']||p['meta.country']||'')+') and '+(n===1?'appears':'appear')+' in the list on '+(n===1?'its':'their')+' own. “Add European dates” adds only the European dates.'
         :(n===1?'Raportarea nationala vine':'Cele '+roNum(n,'raportari nationale')+' vin')+' din profilul tarii ('+esc(p['meta.countryName']||p['meta.country']||'')+') si '+(n===1?'apare singura':'apar singure')+' in lista. Butonul „Adauga termenele europene” adauga doar datele europene.')
    :(isEN?'National reports come from the country profile: '+go+'. “Add European dates” adds only the European dates.'
         :'Raportarile nationale vin din profilul tarii: '+go+'. Butonul „Adauga termenele europene” adauga doar datele europene.'))+'</p>';
}
async function calSyncProfileTemplates(){
  var p=profileActive(),rows=profileList('reports'),country=p?p['meta.country']:'';
  var all=await ga('deadlines'),want={},o={added:0,updated:0,skipped:0,removed:0,keptRemoved:0};
  // Id-ul vine din continut, deci un sablon din profil sters de spital are tombstone cu ACELASI id. ga() nu-l vede, iar pt() fara
  // preserveMeta scoate marcajul de stergere (0.27): fara verificarea pe gaAll, fiecare Salveaza / Import al profilului ar reinvia
  // tacut ce a sters spitalul, pe orice calculator. Un id dlp_ marcat sters se sare: fara scriere, fara instante.
  var deleted={};(await gaAll('deadlines')).forEach(function(d){if(d&&d._deleted&&String(d.id).indexOf('dlp_')===0)deleted[d.id]=1});
  for(var i=0;i<rows.length;i++){
    var t=profileReportTemplate(rows[i],country),nm=t.name.toLowerCase();
    if(all.some(function(d){return d._isTemplate&&String(d.id).indexOf('dlp_')!==0&&(d.name||'').trim().toLowerCase()===nm})){o.skipped++;continue}
    want[t.id]=1;
    if(deleted[t.id]){o.keptRemoved++;continue}
    var old=all.filter(function(d){return d.id===t.id})[0];
    if(old){
      if(CAL_PROFILE_FIELDS.every(function(k){return JSON.stringify(old[k])===JSON.stringify(t[k])}))continue;
      ['status','start_date','due_date','url'].forEach(function(k){if(old[k]!=null)t[k]=old[k]});
      Object.keys(old).forEach(function(k){if(k.charAt(0)==='_'&&!(k in t))t[k]=old[k]});
      o.updated++;
    } else{o.added++;t.start_date=todayISO()}   // 0.40 M5b (O1): un sablon nou din profil incepe la salvarea profilului, fara instante trecute
    await pt('deadlines',t);
    await _genInstancesForTemplate(t);
    if(_calGenLast.keptRemoved)o.instKeptRemoved=(o.instKeptRemoved||0)+_calGenLast.keptRemoved;   // 1.0 G3-a (K5): cheia apare doar cand e > 0
  }
  var today=todayISO();
  var gone=all.filter(function(d){return d._isTemplate&&String(d.id).indexOf('dlp_')===0&&!want[d.id]});
  for(var g=0;g<gone.length;g++){
    var gt=gone[g];await dl('deadlines',gt.id);o.removed++;
    var fut=all.filter(function(d){return !d._isTemplate&&d._parentName===gt.name&&d.due_date&&d.due_date>=today&&d.status!=='finalizat'&&d.status!=='trimis'});
    for(var f=0;f<fut.length;f++)await dl('deadlines',fut[f].id);
  }
  return o;
}
// Mesajul de dupa salvare (gol cand nu s-a schimbat nimic in Calendar). Numele actului: termsEn.currentOrder din profil, apoi editia.
function calProfileNote(o,isEN){
  if(!o||!(o.added||o.updated||o.removed||o.skipped||o.keptRemoved||o.instKeptRemoved))return '';
  var ord=cpv('termsEn.currentOrder'),parts=[];
  if(o.added)parts.push(o.added+(isEN?' added':' adaugate'));if(o.updated)parts.push(o.updated+(isEN?' updated':' actualizate'));
  if(o.removed)parts.push(o.removed+(isEN?' removed':' scoase'));if(o.skipped)parts.push(o.skipped+(isEN?' already defined by the hospital (kept)':' definite deja de spital (pastrate)'));
  if(o.keptRemoved)parts.push(o.keptRemoved+(isEN?' removed by the hospital (kept removed)':' scoase de spital, pastrate sterse'));
  if(o.instKeptRemoved)parts.push(o.instKeptRemoved+(isEN?' deadlines removed by the hospital (kept removed)':' termene scoase de spital, pastrate sterse'));   // 1.0 G3-a (K5)
  return (isEN?'Calendar, reports from '+ord+': ':'Calendar, raportari din '+ord+': ')+parts.join(', ')+'.';
}
async function creeazaRaportariEU(){
  var isEN=CFG.lang==='en';
  if(!confirm(isEN?'Creates '+EU_RAPORTARI.length+' annual reminders for the European surveillance data (deadlines are set by the national coordinator, so adjust the dates) and the '+EU_ZILE.length+' awareness days of '+A.year+'.\n\nThose that already exist are NOT duplicated. Continue?'
    :'Se creeaza '+EU_RAPORTARI.length+' memento-uri anuale pentru datele de supraveghere europene (termenele le fixeaza coordonatorul national, deci ajusteaza datele) si cele '+EU_ZILE.length+' zile de constientizare din '+A.year+'.\n\nCele care exista deja NU se dubleaza. Continui?'))return;
  var existing=await ga('deadlines');
  var created=0,skipped=0;
  for(const t of EU_RAPORTARI){
    if(existing.some(function(d){return d._isTemplate&&(d.name||'').trim().toLowerCase()===t.name.toLowerCase()})){skipped++;continue}
    var rec={name:t.name,recipient:t.recipient,frequency:t.frequency,status:'neinceput',observations:t.obs,_isTemplate:true,url:'',due_date:'',day_of_month:t.day_of_month};
    await pt('deadlines',rec);
    await _genInstancesForTemplate(rec);
    created++;
  }
  for(const z of EU_ZILE){
    var due=A.year+'-'+z.mmdd;
    if(existing.some(function(d){return !d._isTemplate&&(d.name||'').trim().toLowerCase()===z.name.toLowerCase()&&d.due_date===due})){skipped++;continue}
    await pt('deadlines',{name:z.name,recipient:z.recipient,frequency:'singulara',status:'neinceput',observations:z.obs,_isTemplate:false,url:'',start_date:'',due_date:due});
    created++;
  }
  if(typeof logActivity==='function')logActivity(isEN?'European dates added: '+created:'Termene europene adaugate: '+created);
  showToast(isEN?created+' added'+(skipped?', '+skipped+' already existed':'')+'. Adjust the dates to the national deadlines.':created+' adaugate'+(skipped?', '+skipped+' existau deja':'')+'. Ajusteaza datele dupa termenele nationale.');
  render();
}
