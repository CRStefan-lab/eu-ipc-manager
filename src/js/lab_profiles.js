// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Profiluri de import laborator + aliasuri de denumiri
// ═════════════════════════════════════════════════════════════
// DE CE EXISTA. La 50 de spitale sunt 50 de programe de laborator, iar exporturile sunt de obicei
// xlsx cu introducere libera manuala. Nu se pot scrie 50 de parsere, si nici nu trebuie: formele
// in care poti aseza o antibiograma intr-un tabel sunt trei (o coloana per antibiotic, un rand per
// antibiotic, sau rezultatul ca text liber), iar restul e MAPARE. Ce lipsea ca sa fie utilizabil
// nu era inca un format, ci MEMORIA:
//   1. profilul de import — spitalul mapeaza coloanele o data si le salveaza sub un nume;
//   2. aliasurile — ce nu s-a potrivit se mapeaza o data si ramane mapat.
// Fara ele, maparea se reface la fiecare import si se renunta la ea dupa a doua luna.
//
// NU incercam sa ghicim mai bine. Ghicitul merge la primul spital si esueaza la al treilea, iar
// esecul e TACUT: iese un procent gresit, nu o eroare.

// ═══ PROFILURI DE IMPORT ═══
// Campurile mapate sunt exact cele din dialogul de import existent din antibiograma.js.
const LAB_PROF_CAMPURI=['buletin','date','section','sample','narativ','cod','analiza','valoare','germen','atb','result'];

function labProfiles(){if(!CFG.lab_profiles)CFG.lab_profiles=[];return CFG.lab_profiles}

function labProfileOptions(){
  var p=labProfiles();
  if(!p.length)return '';
  var isEN=CFG.lang==='en';
  return '<div class="fg lpd-mb10"><label>'+(isEN?'Saved import profile':'Profil de import salvat')+'</label>'+
    '<select id="lab-profil" onchange="labProfileApply(this.value)">'+
    '<option value="">'+(isEN?'— choose a profile —':'— alege un profil —')+'</option>'+
    p.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.nume)+'</option>'}).join('')+
    '</select></div>';
}

// Citeste maparea curenta din selectoarele dialogului de import.
function _labCitesteMaparea(){
  var col={},gasit=false;
  LAB_PROF_CAMPURI.forEach(function(k){
    var el=document.getElementById('lab-col-'+JSON.stringify(k))||document.getElementById('lab-col-'+k);
    if(el){col[k]=el.value;gasit=true}
  });
  return gasit?col:null;
}

async function labProfileSave(){
  var isEN=CFG.lang==='en';
  var col=_labCitesteMaparea();
  if(!col){alert(_M('Nu am gasit maparea de coloane. Incarca intai un fisier.'));return}
  var nume=prompt(isEN?'Name for this profile (e.g. the laboratory program):'
                      :'Numele profilului (de ex. programul laboratorului):','');
  if(nume===null)return;
  nume=nume.trim();
  if(!nume){alert(_M('Profilul are nevoie de un nume.'));return}
  var p=labProfiles();
  // Acelasi nume => se suprascrie, nu se creeaza al doilea. Altfel dupa cateva luni lista are
  // cinci profiluri „laborator" si nimeni nu stie care e cel bun.
  var vechi=p.find(function(x){return x.nume.toLowerCase()===nume.toLowerCase()});
  if(vechi){
    if(!confirm(_Mf('Exista deja un profil numit „{n}". Il inlocuiesti?',{n:vechi.nume})))return;
    vechi.col=col;vechi.format=window._labFormat||'csv';
  } else {
    p.push({id:genId('prof'),nume:nume,format:window._labFormat||'csv',col:col});
  }
  await saveCfg();
  toastSaved();
  var box=document.getElementById('lab-profil-box');
  if(box)box.innerHTML=labProfileOptions();
}

function labProfileApply(id){
  if(!id)return;
  var p=labProfiles().find(function(x){return x.id===id});
  if(!p)return;
  var lipsa=[];
  LAB_PROF_CAMPURI.forEach(function(k){
    var el=document.getElementById('lab-col-'+JSON.stringify(k))||document.getElementById('lab-col-'+k);
    if(!el)return;
    var v=p.col[k];
    // Profilul poate trimite la o coloana care nu exista in fisierul de acum (antetul s-a
    // schimbat, sau e alt export). Nu o punem tacit pe 0 — o lasam nemapata si o spunem.
    var exista=[].slice.call(el.options).some(function(o){return o.value===String(v)});
    if(v!==undefined&&exista)el.value=v; else lipsa.push(k);
  });
  if(lipsa.length){
    alert(_Mf('Profilul „{n}" s-a aplicat partial. Coloanele urmatoare nu exista in fisierul de acum si au ramas nemapate: {c}.',
      {n:p.nume,c:lipsa.join(', ')}));
  }
}

async function labProfileDelete(id){
  var p=labProfiles();var i=p.findIndex(function(x){return x.id===id});
  if(i<0)return;
  if(!confirm(_Mf('Stergi profilul de import „{n}"?',{n:p[i].nume})))return;
  p.splice(i,1);await saveCfg();render();
}

// ═══ ALIASURI DE DENUMIRI ═══
// Ce nu se potriveste se mapeaza O DATA si ramane mapat. Asta e raspunsul la „introducere libera
// manuala": nu anticipam greselile posibile, le invatam pe cele care apar efectiv la ei.
function labAtbAliases(){if(!CFG.atb_aliases)CFG.atb_aliases={};return CFG.atb_aliases}
function labGermAliases(){if(!CFG.germ_aliases)CFG.germ_aliases={};return CFG.germ_aliases}

// Scaneaza TOATE izolatele si intoarce denumirile care nu se potrivesc nicaieri, cu numarul de
// aparitii. Scaneaza tot, nu doar ultimul raport generat: altfel o denumire dintr-un trimestru
// vechi ramane nemapata si strica retroactiv orice raport pe acea perioada.
async function labNepotrivite(){
  var toate=await ga('lab_isolates');
  var atb={},germ={};
  toate.forEach(function(r){
    if(!micGrupGermen(r.organism)){var g=(r.organism||'').trim();if(g)germ[g]=(germ[g]||0)+1}
    (r.susceptibility||[]).forEach(function(s){
      if(!micCategorie(s.atb_name||s.atb_code)){
        var n=(s.atb_name||'').trim();if(n)atb[n]=(atb[n]||0)+1;
      }
    });
  });
  return {atb:atb,germ:germ};
}

async function labAliasDialog(){
  const isEN=CFG.lang==='en';
  const nep=await labNepotrivite();
  const aA=labAtbAliases(),aG=labGermAliases();
  const chAtb=Object.keys(nep.atb).sort(function(a,b){return nep.atb[b]-nep.atb[a]});
  const chGerm=Object.keys(nep.germ).sort(function(a,b){return nep.germ[b]-nep.germ[a]});

  let h='<div class="ib inf"><span>'+
    (isEN?'Names the app could not match. Map each one once and it stays mapped — for this import and for every one after it. What stays unmapped is <strong>left out of the counts</strong>, which changes a percentage without producing any error, so it is worth clearing this list.'
         :'Denumiri pe care aplicatia nu le-a putut potrivi. Mapeaza-le o data si raman mapate — si la importul asta, si la toate cele viitoare. Ce ramane nemapat <strong>iese din numaratori</strong>, deci schimba un procent fara sa dea vreo eroare; merita golita lista.')+
    '</span></div>';

  if(!chAtb.length&&!chGerm.length){
    h+='<div class="ib suc"><span>'+(isEN?'Everything in the imported data is recognised. Nothing to map.'
      :'Tot ce e in datele importate e recunoscut. Nimic de mapat.')+'</span></div>';
  }
  if(chAtb.length){
    h+='<div class="pn"><div class="ph"><h3>'+(isEN?'Antimicrobials':'Antibiotice')+' ('+chAtb.length+')</h3></div><div class="pb">'+
      '<table class="dt"><thead><tr><th>'+(isEN?'Name in the file':'Denumirea din fisier')+'</th><th class="lpd-w80">'+
      (isEN?'Times':'Apariti')+'</th><th class="lpd-w280">'+(isEN?'Maps to':'Se potriveste cu')+'</th></tr></thead><tbody>';
    chAtb.forEach(function(n,i){
      h+='<tr><td>'+esc(n)+'</td><td class="lpd-taright">'+nep.atb[n]+'</td>'+
        '<td><select id="al-atb-'+i+'" data-nume="'+esc(n)+'"><option value="">— '+(isEN?'not mapped':'nemapat')+' —</option>'+
        MIC_CAT.map(function(c){return '<option value="'+c.k+'"'+(aA[_micNorm(n)]===c.k?' selected':'')+'>'+esc(_micL(c))+'</option>'}).join('')+
        '<option value="_ignora"'+(aA[_micNorm(n)]==='_ignora'?' selected':'')+'>— '+(isEN?'ignore (not an antimicrobial)':'ignora (nu e antibiotic)')+' —</option>'+
        '</select></td></tr>';
    });
    h+='</tbody></table></div></div>';
  }
  if(chGerm.length){
    h+='<div class="pn"><div class="ph"><h3>'+(isEN?'Organisms':'Germeni')+' ('+chGerm.length+')</h3></div><div class="pb">'+
      '<table class="dt"><thead><tr><th>'+(isEN?'Name in the file':'Denumirea din fisier')+'</th><th class="lpd-w80">'+
      (isEN?'Times':'Aparitii')+'</th><th class="lpd-w280">'+(isEN?'Maps to':'Se potriveste cu')+'</th></tr></thead><tbody>';
    chGerm.forEach(function(n,i){
      h+='<tr><td>'+esc(n)+'</td><td class="lpd-taright">'+nep.germ[n]+'</td>'+
        '<td><select id="al-germ-'+i+'" data-nume="'+esc(n)+'"><option value="">— '+(isEN?'not mapped':'nemapat')+' —</option>'+
        MIC_GERM.map(function(g){return '<option value="'+g.k+'"'+(aG[_micNorm(n)]===g.k?' selected':'')+'>'+esc(_micL(g))+'</option>'}).join('')+
        '</select></td></tr>';
    });
    h+='</tbody></table></div></div>';
  }
  openM(isEN?'Unrecognised names':'Denumiri nerecunoscute',h,
    '<button class="btn bo" onclick="safeCloseM()">'+T('btn_cancel')+'</button>'+
    ((chAtb.length||chGerm.length)?'<button class="btn bp" onclick="labAliasSave()">'+T('btn_save')+'</button>':''));
  attachDirtyTracking();
}

async function labAliasSave(){
  var aA=labAtbAliases(),aG=labGermAliases(),n=0;
  document.querySelectorAll('[id^="al-atb-"]').forEach(function(el){
    var nume=el.getAttribute('data-nume');if(!nume)return;
    var k=_micNorm(nume);
    if(el.value){aA[k]=el.value;n++} else delete aA[k];
  });
  document.querySelectorAll('[id^="al-germ-"]').forEach(function(el){
    var nume=el.getAttribute('data-nume');if(!nume)return;
    var k=_micNorm(nume);
    if(el.value){aG[k]=el.value;n++} else delete aG[k];
  });
  await saveCfg();
  closeM();
  showToast(_Mf('{n} denumiri mapate.',{n:n}));
  render();
}
