// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — AI Integration
// ═════════════════════════════════════════════════════════════

// ── AI Call Function (cerinta 2 — protectie date) ──
async function callAI(prompt){
  const prov=CFG.ai_provider,key=aiKey(),model=CFG.ai_model;   // 0.25 (4) - cheia e locala
  if(!prov)throw new Error(_M('Niciun provider AI configurat'));

  if(prov==='gemini'){
    // 0.25 (6) - cheia pleaca in antet, nu in adresa (o adresa ajunge in jurnalele proxy-urilor si in mesajele de eroare).
    // Gemini API reference (ai.google.dev/api), sectiunea Authentication: „All requests to the Gemini API must include
    // an x-goog-api-key header with your API key.” (varianta indoneziana a aceleiasi pagini: „Semua permintaan ke Gemini API
    // harus menyertakan header x-goog-api-key dengan kunci API Anda”); exemplul curl: -H "x-goog-api-key: $GEMINI_API_KEY".
    // Pagina nu se poate deschide din sesiunile cloud (DNS blocat); textul a fost confirmat prin cautare pe 08.10.2026.
    const url=AI_PROVIDERS.gemini.endpoint.replace('{model}',model);
    const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},
      body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})});
    if(!r.ok)throw new Error('Gemini: '+r.status+' '+await r.text());
    const d=await r.json();return d.candidates?.[0]?.content?.parts?.[0]?.text||'';
  }
  if(prov==='anthropic'){
    const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',
      headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model,max_tokens:4096,messages:[{role:'user',content:prompt}]})});
    if(!r.ok)throw new Error('Anthropic: '+r.status+' '+await r.text());
    const d=await r.json();return d.content?.[0]?.text||'';
  }
  if(prov==='openai'||prov==='custom'){
    const endpoint=prov==='custom'?CFG.ai_endpoint:AI_PROVIDERS.openai.endpoint;
    const headers={'Content-Type':'application/json'};if(key)headers['Authorization']='Bearer '+key;
    const r=await fetch(endpoint,{method:'POST',headers,
      body:JSON.stringify({model,messages:[{role:'user',content:prompt}],max_tokens:4096})});
    if(!r.ok)throw new Error('OpenAI: '+r.status+' '+await r.text());
    const d=await r.json();return d.choices?.[0]?.message?.content||'';
  }
  if(prov==='ollama'){
    const r=await fetch('http://localhost:11434/api/chat',{method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model,messages:[{role:'user',content:prompt}],stream:false})});
    if(!r.ok)throw new Error('Ollama: '+r.status+' '+await r.text());
    const d=await r.json();return d.message?.content||'';
  }
  throw new Error((CFG.lang==='en'?'Unknown provider: ':'Provider necunoscut: ')+prov);
}

// ── Anonymize data for AI (cerinta 2 — GDPR) ──
// 0.20 (R2 §1.16) - CE PLEACA la serviciul AI, pe fiecare store, exact campurile pe care anonymizeForAI le pune in obiect.
// Nota „Protectia datelor” (aiDataNote, folosita in Configurare, FAQ si Manual, in ambele limbi) se scrie DIN LISTA ASTA, nu
// e o rescriere a ei; testul din dev-tools/test_xdr_engine.js verifica ca anonymizeForAI trimite exact aceste campuri si ca
// fiecare are eticheta in ambele limbi. De la 0.25: numele spitalului nu pleaca, sectiile pleaca sub cod, cheia API e locala
// (CFG_LOCAL_ONLY, config.js) — fraza despre cheie se scrie din lista aceea. Un camp nou aici = o eticheta noua.
const AI_SENT_FIELDS={
  iaam:['month','section','infection_type','organism','mdr','origin','age','sex','active_type','detection','outbreak'],
  autocontrol:['month','quarter','probe_type','section','result','organism'],
  deseuri:['month','om_zile','waste_code_kg'],
  biocide:['month','type','product_name','quantity','value_lei'],
  atb:['month','substance','atc','aware','section','quantity_g','ddd_value','route'],
  general:['om_zile_total_an','sections','year','total_weighted_beds']
};
// 0.25 (1) - numele spitalului nu pleaca niciodata (decizia 7 a userului, 06.10.2026): in prompt spitalul e numit asa, iar
// nota „Protectia datelor” citeaza acelasi cuvant. hospital_name, hospital_short si hospital_code nu intra in niciun prompt (test).
const AI_HOSPITAL_WORD={ro:'spitalul',en:'the hospital'};
const AI_FIELD_LABELS={
  ro:{month:'luna',section:'sectia (sub cod, ex. ICU-1)',infection_type:'tipul infectiei',organism:'germenul',mdr:'marcajul MDR',origin:'originea',
      age:'varsta',sex:'sexul',active_type:'tipul de caz',detection:'modul de depistare',outbreak:'legatura cu un focar',quarter:'trimestrul',
      probe_type:'tipul probei',result:'rezultatul',om_zile:'om-zilele',waste_code_kg:'kilogramele pe cod de deseu',type:'tipul',
      product_name:'produsul',quantity:'cantitatea',value_lei:'valoarea',substance:'substanta',atc:'codul ATC',aware:'clasa AWaRe',quantity_g:'cantitatea in grame',ddd_value:'DDD-urile',route:'calea de administrare',om_zile_total_an:'om-zilele anului',
      sections:'sectiile sub cod, cu numarul de paturi',year:'anul',total_weighted_beds:'paturile ponderate'},
  en:{month:'month',section:'ward (as a code, e.g. ICU-1)',infection_type:'infection type',organism:'organism',mdr:'MDR flag',origin:'origin',
      age:'age',sex:'sex',active_type:'case type',detection:'detection mode',outbreak:'outbreak link',quarter:'quarter',
      probe_type:'sample type',result:'result',om_zile:'patient-days',waste_code_kg:'kilograms per waste code',type:'type',
      product_name:'product',quantity:'quantity',value_lei:'value',substance:'substance',atc:'ATC code',aware:'AWaRe class',quantity_g:'quantity in grams',ddd_value:'DDDs',route:'route of administration',om_zile_total_an:'patient-days of the year',
      sections:'wards as codes, with their number of beds',year:'year',total_weighted_beds:'weighted beds'}
};
// Unde sta cheia API, din lista CFG_LOCAL_ONLY (config.js): nota AI, Configurare, FAQ si manualul o citesc de aici
function aiKeyWhere(isEN){
  var loc=typeof CFG_LOCAL_ONLY!=='undefined'&&CFG_LOCAL_ONLY.indexOf('ai_api_key')>=0;
  return isEN
    ?(loc?'The API key is kept only on this computer (in this browser): it is not part of the synchronisation file or of backups.':'The API key is kept in the configuration, so it is part of the synchronisation file and of backups.')
    :(loc?'Cheia API sta doar pe acest calculator (in acest browser): nu intra in fisierul de sincronizare si nici in backup.':'Cheia API sta in configurare, deci ajunge in fisierul de sincronizare si in backup.');
}
function aiDataNote(isEN){
  var L=AI_FIELD_LABELS[isEN?'en':'ro'],F=AI_SENT_FIELDS,j=function(k){return F[k].map(function(f){return L[f]}).join(', ')};
  return isEN
    ?'Data leaves the computer only when you press an AI analysis button, and only these fields: for each HAI case: '+j('iaam')+'; for each quality-control sample: '+j('autocontrol')+'; for each month of waste: '+j('deseuri')+'; for each biocide entry: '+j('biocide')+'; for each antibiotic consumption entry (only in the antibiotic consumption analysis): '+j('atb')+'; and '+j('general')+'. NOT sent: the hospital name (the text says “'+AI_HOSPITAL_WORD.en+'”), patient initials, date of birth, physician names, address, lab report numbers, free text. Wards are sent as codes (the ECDC PPS ward specialty and a number, e.g. ICU-1, SUR-2): the specialty comes from the last HelicsWin import when the ward is in it, otherwise from the ward name; the application puts the ward names back into the Word report, on this computer. '+aiKeyWhere(true)
    :'Datele pleaca de pe calculator doar cand apesi un buton de analiza AI, si doar ce trimite anonymizeForAI: pe fiecare caz IAAM '+j('iaam')+'; pe fiecare proba de autocontrol '+j('autocontrol')+'; pe fiecare luna de deseuri '+j('deseuri')+'; pe fiecare inregistrare de biocid '+j('biocide')+'; pe fiecare inregistrare de consum de antibiotice (doar la analiza consumului de antibiotice) '+j('atb')+'; si '+j('general')+'. NU pleaca: numele spitalului (in text apare „'+AI_HOSPITAL_WORD.ro+'”), initialele pacientului, data nasterii, numele medicilor, domiciliul, numerele de buletin, textele libere. Sectiile pleaca sub cod (specialitatea de salon din protocolul ECDC PPS si un numar, ex. ICU-1, SUR-2): specialitatea vine din ultimul import HelicsWin cand sectia e in el, altfel din numele sectiei; aplicatia pune numele sectiilor inapoi in raportul Word, pe acest calculator. '+aiKeyWhere(false);
}
// ═══ SECTIILE SUB COD (0.25, punctul 2) ═══
// Decizia 7 a userului (06.10.2026): sectiile pleaca la AI sub cod cu tipul lor, iar aplicatia pune numele inapoi in raportul
// Word dupa raspuns, din tabelul ei local. Conditiile userului (08.10.2026): daca sectia are deja o specialitate PPS, codul vine
// de acolo, nu din nume; acelasi cod pentru aceeasi sectie in toate blocurile unei cereri; inlocuirea inapoi doar pe cod intreg.
// Configurarea nu are un camp „specialitate PPS” pe sectie; specialitatea PPS pe care o are aplicatia e cea a salonului din
// ultimul import HelicsWin (ir.wards[].specialty), legat de sectie cu regula lui _ppsMapSec (pps.js): nume egal, altfel numele
// salonului contine primele 5 litere ale sectiei — aici pe lista primita, nu pe CFG.sections.
// Lista codurilor, din protocolul ECDC PPS v6.1, verbatim (sectiunea „Ward data”):
//   „Ward specialty. Main ward specialty (≥ 80% of patients requiring this specialty). If fewer than 80%, report ‘mixed ward’
//    (MIX). PED=Paediatrics, NEO=Neonatal, ICU=Intensive Care, MED=Medicine, SUR=Surgery, GO=Gynaecology/Obstetrics,
//    GER=Geriatrics, PSY=Psychiatry, RHB=Rehabilitation, LTC=Long-term care, OTH=Other, MIX=Mixed.”
//   si, la lista de specialitati: „code ICUNEO (NICU) as ward specialty NEO and ICUPED (PICU) as ward specialty PED”.
// Din nume (cand nu exista specialitate PPS): cuvintele-cheie de mai jos, in romana si engleza, dupa tabelul de specialitati al
// protocolului (ORL, oftalmologie, urologie, ortopedie, arsi = SUR; cardiologie, neurologie, boli infectioase, oncologie = MED).
// MIX nu se deduce din nume (cere procentul de pacienti); ce nu se recunoaste e OTH. Numarul = ordinea alfabetica in specialitate.
const AI_WARD_SPEC=['PED','NEO','ICU','MED','SUR','GO','GER','PSY','RHB','LTC','OTH','MIX'];
function aiWardSpecFromName(name){
  var n=String(name||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  if(/neonat|nou[- ]?nascut|newborn/.test(n))return 'NEO';
  if(/\bati\b|terapie intensiva|terapia intensiva|intensive care|\bicu\b|\bpicu\b|reanimare/.test(n))return /pediatr|paediatr|copii|\bpicu\b/.test(n)?'PED':'ICU';
  if(/obstetric|ginecolog|gyn(a)?ecolog|maternit|\bobg\b/.test(n))return 'GO';
  if(/chirurg|surg|ortoped|orthop|traumatolog|\borl\b|\bent\b|oftalmolog|ophthalm|\burolog|\barsi\b|burn|plastic|maxil+o|bloc operator|operating theat|stomatolog|dentist/.test(n))return 'SUR';
  if(/pediatr|paediatr|\bcopii\b|children/.test(n))return 'PED';
  if(/geriatr/.test(n))return 'GER';
  if(/psihiatr|psychiatr/.test(n))return 'PSY';
  if(/recuperare|reabilitare|rehab|balneo/.test(n))return 'RHB';
  if(/\bcronic|long[- ]term/.test(n))return 'LTC';
  if(/medicin|\binterne\b|internal|cardiolog|neurolog|dermato|gastro|hepato|nefrolog|nephrolog|pneumo|pulmon|reumato|rheumat|boli infectioase|infectious|oncolog|h(a)?ematolog|endocrin|diabet/.test(n))return 'MED';
  return 'OTH';
}
// sectiuni -> {byId:{id:cod}, byName:{nume mic:cod}, byCode:{cod:nume}, rows:[{code,name,spec,src}]}; irWards = ultimul import PPS
function aiSectionMap(sections,ir){
  var spec={},src={};
  (sections||[]).forEach(function(s){
    var w=null,ok=function(x){return AI_WARD_SPEC.indexOf(String(x.specialty||'').toUpperCase())>=0},sn=String(s.name||'').toLowerCase();
    if(ir&&ir.wards&&sn){
      // salonul se leaga de sectia la care l-ar lega _ppsMapSec: prima sectie cu acelasi nume, altfel prima al carei inceput apare in nume
      var owner=function(x){var wn=String(x.name||'').toLowerCase();
        var m=(sections||[]).find(function(t){return String(t.name||'').toLowerCase()===wn})||(sections||[]).find(function(t){return t.name&&wn.indexOf(String(t.name).toLowerCase().substring(0,5))>=0});
        return m?m.id:null};
      w=ir.wards.find(function(x){return ok(x)&&owner(x)===s.id})||null;
    }
    spec[s.id]=w?String(w.specialty).toUpperCase():aiWardSpecFromName(s.name);src[s.id]=w?'pps':'nume';
  });
  var m={byId:{},byName:{},byCode:{},rows:[]},grp={};
  (sections||[]).slice().sort(function(a,b){return String(a.name||'').localeCompare(String(b.name||''))}).forEach(function(s){
    var k=spec[s.id];grp[k]=(grp[k]||0)+1;var c=k+'-'+grp[k];
    m.byId[s.id]=c;m.byName[String(s.name||'').trim().toLowerCase()]=c;m.byCode[c]=s.name;m.rows.push({code:c,name:s.name,spec:k,src:src[s.id]});
  });
  return m;
}
// codul unei valori de sectie din inregistrare: id din configurare, sau nume egal cu al unei sectii; altfel „?” (o sectie
// stearsa sau un text liber nu pleaca cu numele lui)
function aiSecCode(map,v){
  if(v==null||v==='')return '';
  if(map.byId[v])return map.byId[v];
  var c=map.byName[String(v).trim().toLowerCase()];
  return c||'?';
}
// numele inapoi in raspuns, doar pe cod intreg: „ICU-1” da, „ICU-12” sau „XICU-1” nu; cratima poate fi -, ‐, ‑ sau –
function aiRestoreSections(text,map){
  if(!text||!map||!map.rows.length)return text;
  var codes=map.rows.map(function(r){return r.code}).sort(function(a,b){return b.length-a.length});
  var re=new RegExp('(^|[^A-Za-z0-9\\-\\u2010\\u2011\\u2013])('+codes.map(function(c){return c.replace('-','[-\\u2010\\u2011\\u2013]')}).join('|')+')(?![A-Za-z0-9]|[-\\u2010\\u2011\\u2013][0-9])','g');
  return String(text).replace(re,function(all,pre,code){var k=code.replace(/[‐‑–]/,'-');return pre+(map.byCode[k]!=null?map.byCode[k]:code)});
}
function anonymizeForAI(data,secMap){
  const safe={};
  const sm=secMap||aiSectionMap(CFG.sections||[],null),sc=function(v){return aiSecCode(sm,v)};
  if(data.ia){safe.iaam=data.ia.map(r=>({month:r.month,section:sc(r.section),infection_type:rInf(r.iaam_category||r.infection_type),organism:r.organism,mdr:r.mdr,origin:r.origin,age:r.age,sex:r.sex,active_type:r.active_type,detection:r.detection,outbreak:r.outbreak}));}
  if(data.au){safe.autocontrol=data.au.map(r=>({month:r.month,quarter:r.quarter,probe_type:rProbe(r.probe_type),section:sc(r.section),result:r.result,organism:r.organism}));}
  if(data.de){safe.deseuri=data.de.map(r=>{const o={month:r.month,om_zile:r.om_zile};CFG.waste_codes.forEach(w=>{o[w.code]=r[w.id]||0});return o});}
  // 0.25 (0) - consumul de antibiotice: pana la 0.24 genConsumATBWordAI trimitea un obiect gata facut („consumuri”), pe care
  // functia asta il arunca (pastra doar ia/au/de/bi), deci analiza AI a consumului nu primea nicio substanta. Cheia proprie
  // (`consumuri`, nu `atb`) ca Raportul Anual, al carui collectAllData are si `atb`, sa nu inceapa sa trimita consumul.
  if(data.consumuri){safe.atb=data.consumuri.map(r=>({month:r.month,substance:(typeof atbLabel==='function'?atbLabel(r.atc,r.atb_name):r.atb_name)||r.substance_name||r.substance||'',atc:r.atc||r.atc_code||'',aware:({A:'Access',W:'Watch',R:'Reserve'})[_awareRec(r)]||r.aware_class||'',section:sc(r.section),quantity_g:(typeof atbUnit==='function'&&atbUnit(r.atc,r.atb_name)==='MU')?null:r.quantity_g,ddd_value:_dddRecOrNull(r),route:r.route}));}
  if(data.bi){safe.biocide=data.bi.map(r=>({month:r.month,type:r.type,product_name:r.product_id?rBioProd(r.product_id):r.product_name,quantity:r.quantity,value_lei:r.value_lei}));}
  // v13.94 (G-35) - om-zilele vin din Statistici Spital (campul vechi din deseuri e mereu 0).
  if(data.omZile)safe.om_zile_total_an=data.omZile;
  safe.sections=(CFG.sections||[]).map(s=>({code:sc(s.id),beds:s.beds}));
  safe.year=A.year;safe.total_weighted_beds=getTotalWeightedBeds(A.year);
  return safe;
}


// AI-ENHANCED WORD REPORTS (Cerinta 2 — v7.6)
// ═══════════════════════════════════════════════════════════════
function buildAIPrompt(type,safeData){
  const lang=CFG.lang==='en'?'English':'Romanian';
  const isEN=lang==='English';
  // v0.15 - reperele nationale romanesti (INSP, ANMCS, OMS 1226/2012) doar in editia RO; editia EU da reperele europene
  // 0.28 - alese dupa COUNTRY.methods.aiNationalContext, nu dupa codul tarii; in editia EU reperele nationale vin din profilul
  // de tara (cpv('ai.nationalContext'), o fraza scrisa de spital), adaugate dupa cele europene.
  // 0.40 M7: o singura editie — reperele nationale vin doar din profil (ai.nationalContext, D2); ramurile editiei RO au iesit.
  const natCtx=String(cpv('ai.nationalContext')||'').trim();
  const natLine=natCtx?((isEN?'\n\nNATIONAL CONTEXT (country profile): ':'\n\nCONTEXT NATIONAL (profilul de tara): ')+natCtx):'';
  // ── Role + audience + tone + framework (shared base) ──
  const base = isEN
    ? 'ROLE: You are a senior hospital epidemiologist with 15+ years of experience in infection prevention and control (IPC), working at a tertiary acute care hospital. You follow ECDC PPS methodology and WHO guidelines.\n\n'
      + 'AUDIENCE: This report is for the Hospital Manager, Medical Director, and the Quality/Accreditation Committee. Not for public distribution.\n\n'
      + 'CONTEXT: '+AI_HOSPITAL_WORD.en.charAt(0).toUpperCase()+AI_HOSPITAL_WORD.en.slice(1)+' — reporting year '+A.year+'.\n\n'
      + 'WARDS: wards are given as codes (ECDC PPS ward specialty + number, e.g. ICU-1). Use the codes exactly as given.\n\n'
      + 'TONE: Formal, clinical, objective. No alarmism. State findings as facts, frame recommendations as prioritized actions.\n\n'
      + 'FRAMEWORK: Structure your analysis as (1) Key findings from data, (2) Root cause analysis where relevant, (3) Prioritized recommendations (high-impact first, with effort estimate), (4) Indicators to monitor going forward.\n\n'
      + 'RULES: Do NOT invent data. If data are insufficient for a conclusion, say so explicitly. Use rates/proportions where relevant (per 1000 patient-days, %). Respond in '+lang+'.'
    : 'ROL: Esti medic epidemiolog senior cu peste 15 ani experienta in controlul infectiilor asociate asistentei medicale (IAAM / IPC), intr-un spital tertiar de acuti. Urmezi metodologia ECDC PPS si ghidurile OMS.\n\n'
      + 'AUDIENTA: Raportul e destinat Managerului Spitalului, Directorului Medical si Comitetului de Calitate / Acreditare. Nu distributie publica.\n\n'
      + 'CONTEXT: '+AI_HOSPITAL_WORD.ro.charAt(0).toUpperCase()+AI_HOSPITAL_WORD.ro.slice(1)+' — anul raportat '+A.year+'.\n\n'
      + 'SECTII: sectiile sunt date sub cod (specialitatea de salon ECDC PPS + numar, ex. ICU-1). Foloseste codurile exact asa.\n\n'
      + 'TON: Formal, clinic, obiectiv. Evita alarmism. Prezinta rezultatele ca fapte, incadreaza recomandarile ca actiuni prioritizate.\n\n'
      + 'CADRU: Structureaza analiza astfel: (1) Constatari cheie din date, (2) Analiza cauzala unde e relevanta, (3) Recomandari prioritizate (mare impact primul, cu estimare efort), (4) Indicatori de monitorizat ulterior.\n\n'
      + 'REGULI: NU inventa date. Daca datele sunt insuficiente pentru o concluzie, spune explicit. Foloseste rate / proportii (la 1000 zile-pac., %). Raspunde in '+lang+'.';

  const footer = isEN
    ? '\n\nOUTPUT: Plain text with clear paragraphs (no markdown headers, no bullet lists over 5 items). End with a 2-3 sentence executive summary.'
    : '\n\nFORMAT: Text simplu cu paragrafe clare (fara titluri markdown, fara liste mai lungi de 5 elemente). Termina cu un rezumat executiv de 2-3 propozitii.';

  if(type==='annual'){
    // 1.0 G3-d (b2): „Access ≥60% (tinta OMS)” -> tinta globala ONU (2024), ≥70 % din tot consumul uman de antibiotice (o tinta globala, nu a spitalului)
    const bench = (isEN?'\n\nBENCHMARKS (ECDC PPS 2022-2023, EU/EEA acute care hospitals): HAI prevalence 7.1%, antimicrobial use prevalence 35.5%. Global target (UN political declaration on AMR, 2024): at least 70% of all human antibiotic use from the Access group — a global target, not a hospital threshold.'
             :'\n\nREPERE (ECDC PPS 2022-2023, spitale de acuti UE/SEE): prevalenta IAAM 7,1%, prevalenta consumului de antimicrobiene 35,5%. Tinta globala (declaratia politica ONU privind RAM, 2024): cel putin 70% din tot consumul uman de antibiotice din grupa Access — o tinta globala, nu un prag al spitalului.');
    return base+(isEN?'\n\nDATA (HAI + Quality control + Waste + Biocides):\n':'\n\nDATA (IAAM + Autocontrol + Deseuri + Biocide):\n')+JSON.stringify(safeData,null,0)
      +bench+footer+'\n\n'+(isEN?'LIMIT: 600 words max.':'LIMITA: maxim 600 cuvinte.');
  }
  if(type==='iaam'){
    const bench = (isEN?'\n\nBENCHMARKS: EARS-Net 2023, EU/EEA population-weighted means for invasive isolates: MRSA 15.8% of S. aureus, carbapenem-resistant K. pneumoniae 13.3%. National values vary widely between countries; compare with the national EARS-Net figures.'
             :'\n\nREPERE: EARS-Net 2023, media UE/SEE ponderata pe populatie, izolate invazive: MRSA 15,8% din S. aureus, K. pneumoniae rezistenta la carbapeneme 13,3%. Valorile nationale variaza mult intre tari; compara cu cifrele nationale EARS-Net.');
    return base+(isEN?'\n\nDATA (HAI):\n':'\n\nDATA (IAAM):\n')+JSON.stringify(safeData.iaam||[],null,0)+'\nSections: '+JSON.stringify(safeData.sections||[])
      +bench+natLine+footer+'\n\n'+(isEN
        ? 'FOCUS: Identify high-risk sections, analyze etiological spectrum, MDR rate, infection origins, temporal trends. Propose ward-specific interventions.\nLIMIT: 400 words.'
        : 'FOCUS: Identifica sectiile cu risc crescut, analizeaza spectrul etiologic, rata MDR, originile, tendintele. Propune interventii specifice pe sectii.\nLIMITA: 400 cuvinte.');
  }
  if(type==='auto'){
    const bench = isEN
      ? '\n\nBENCHMARKS: Overall conformity target >95% (set by the '+cpv('authorities.accreditation')+'). Environmental surfaces typically 90-97%, hand hygiene samples may drop to 70-85% under poor technique.'
      : '\n\nREPERE: conformitate globala tinta >95% (stabilita de '+cpv('authorities.accreditation')+'). Suprafete de mediu de obicei 90-97%; probe maini personal scad uneori la 70-85% cu tehnica incorecta.';
    return base+(isEN?'\n\nDATA (microbiological quality control):\n':'\n\nDATA (autocontrol microbiologic):\n')+JSON.stringify(safeData.autocontrol||[],null,0)
      +bench+footer+'\n\n'+(isEN
        ? 'FOCUS: Conformity rate per probe type and ward, recurrent non-conformities, trends. Propose specific corrective actions (training, biocide rotation, procedure change).\nLIMIT: 400 words.'
        : 'FOCUS: Rata conformitate per tip proba si sectie, neconformitati recurente, tendinte. Propune actiuni corective specifice (instruire, rotatie biocide, schimbare procedura).\nLIMITA: 400 cuvinte.');
  }
  if(type==='deseuri'){
    // 1.0 G3-b (S2, aprobat de user la 13.11.2026) - reperul „~0,5–1,5 kg/zi-pacient” a iesit: fara sursa in Resurse (regula 0.43 D5, ca reperele
    // de consum). Promptul nu mai da un interval de comparatie.
    const bench = '';
    return base+(isEN?'\n\nDATA (medical waste):\n':'\n\nDATA (deseuri medicale):\n')+JSON.stringify(safeData.deseuri||[],null,0)
      +bench+footer+'\n\n'+(isEN
        ? 'FOCUS: Monthly evolution, kg/patient-day indicator, dominant categories, segregation quality. Propose optimizations aligned with '+cpv('regulations.wasteOrder')+'.\nLIMIT: 300 words.'
        : 'FOCUS: Evolutie lunara, indicator kg/zi-pac, categorii dominante, calitate segregare. Propune optimizari aliniate cu '+cpv('regulations.wasteOrder')+'.\nLIMITA: 300 cuvinte.');
  }
  if(type==='atb'){
    const bench = isEN
      ? '\n\nBENCHMARKS: global target (UN political declaration on AMR, 2024): at least 70% of all human antibiotic use from the WHO Access group — a global target, not a hospital threshold.'
      : '\n\nREPERE: tinta globala (declaratia politica ONU privind RAM, 2024): cel putin 70% din tot consumul uman de antibiotice din grupa Access a OMS — o tinta globala, nu un prag al spitalului.';   // 1.0 G3-d (b2)
    // 0.43 S (D5): „ESAC-Net EU hospital mean DDD/1000 patient-days ~360” si „Reserve <5 %” au iesit: fara sursa, iar ESAC-Net spune ca
    // nu publica pe zile-pacient („We also report hospital consumption as ‘DDD per 1 000 inhabitants per day’ because the recommended
    // denominator ‘patient-days’ [13] is not currently available for all EU/EEA countries”, AER pentru 2022, Resurse).
    return base+(isEN?'\n\nDATA (antibiotic consumption):\n':'\n\nDATA (consum antibiotice):\n')+JSON.stringify(safeData,null,0)
      +bench+footer+'\n\n'+(isEN
        ? 'FOCUS: AWaRe distribution vs the global target, top prescribed substances, trends, potential stewardship gaps (Reserve overuse, Watch creep). Propose stewardship interventions.\nLIMIT: 400 words.'
        : 'FOCUS: Distributie AWaRe fata de tinta globala, top substante, tendinte, eventuale deficiente de stewardship (abuz Reserve, crestere Watch). Propune interventii de stewardship.\nLIMITA: 400 cuvinte.');
  }
  return base+'\n\nDATA:\n'+JSON.stringify(safeData,null,0)+footer+'\n\n'+(isEN?'LIMIT: 300 words.':'LIMITA: 300 cuvinte.');
}
function wAISection(aiText){
  var isEN=CFG.lang==='en';
  const children=[];
  children.push(wPB());
  children.push(wH1(isEN?'Artificial Intelligence Analysis':'Analiza Inteligenta Artificiala'));children.push(wSp(20));
  children.push(wAlertBox(T('ai_disclaimer')));children.push(wSp(40));
  const paragraphs=aiText.split(/\n\n|\n/).filter(p=>p.trim());
  paragraphs.forEach(p=>{children.push(wP(p.trim()));children.push(wSp(20))});
  return children;
}
// ═══ PREVIZUALIZAREA AI (0.25, punctul 5) ═══
// Inainte de orice trimitere apare textul EXACT care pleaca (acelasi sir pe care il primeste callAI), furnizorul si adresa,
// numarul de inregistrari pe bloc si tabelul cod -> sectie (ramane pe calculator). Decizia 5 a userului (08.10.2026): apare
// mereu, fara „nu mai arata”; Anuleaza opreste tot (niciun document). Promisiunea se rezolva pe ORICE iesire: X, click in
// afara si Escape (toate trec prin safeCloseM -> closeM) dau false; doar „Trimite” da true (regula „Promisiuni legate de dialoguri”).
function _aiHost(){
  var prov=CFG.ai_provider,u='';
  if(prov==='ollama')u='http://localhost:11434';
  else if(prov==='custom')u=CFG.ai_endpoint||'';
  else if(typeof AI_PROVIDERS!=='undefined'&&AI_PROVIDERS[prov])u=AI_PROVIDERS[prov].endpoint||'';
  try{return new URL(String(u).replace('{model}','m')).host}catch(e){return String(u||'—')}
}
// blocurile pe care le pune buildAIPrompt in textul fiecarui tip (Raportul Anual si consumul: tot obiectul; restul: un bloc)
const AI_PROMPT_BLOCKS={iaam:['iaam'],auto:['autocontrol'],deseuri:['deseuri']};
function aiPreviewCounts(safe,type){
  var ks=AI_PROMPT_BLOCKS[type]||['iaam','autocontrol','deseuri','biocide','atb'],o={};
  ks.forEach(function(k){if(Array.isArray(safe[k]))o[k]=safe[k].length});return o;
}
function aiPreview(prompt,safe,secMap,type){
  return new Promise(function(resolve){
    var isEN=CFG.lang==='en',done=false,obs=null;
    var fin=function(v){if(done)return;done=true;if(obs)obs.disconnect();resolve(v)};
    var prov=(typeof AI_PROVIDERS!=='undefined'&&AI_PROVIDERS[CFG.ai_provider])?AI_PROVIDERS[CFG.ai_provider].name:String(CFG.ai_provider||'');
    var L={iaam:isEN?'HAI cases':'cazuri IAAM',autocontrol:isEN?'quality-control samples':'probe de autocontrol',deseuri:isEN?'months of waste':'luni de deseuri',biocide:isEN?'biocide entries':'inregistrari de biocide',atb:isEN?'antibiotic consumption entries':'inregistrari de consum de antibiotice'};
    var c=aiPreviewCounts(safe||{},type),cnt=Object.keys(c).map(function(k){return c[k]+' '+L[k]}).join(', ');
    var rows=(secMap&&secMap.rows||[]).map(function(r){return '<tr><td><code>'+esc(r.code)+'</code></td><td>'+esc(r.name)+'</td><td>'+(r.src==='pps'?(isEN?'HelicsWin import':'import HelicsWin'):(isEN?'ward name':'numele sectiei'))+'</td></tr>'}).join('');
    var body=
      '<div class="ib inf"><span>'+(isEN?'This is exactly what will be sent to ':'Asta e exact ce se trimite la ')+'<strong>'+esc(prov)+'</strong> (<code>'+esc(_aiHost())+'</code>)'+
        (cnt?(isEN?': ':': ')+esc(cnt)+'.':'.')+' '+(isEN?'Nothing leaves before you press Send.':'Nimic nu pleaca inainte sa apesi Trimite.')+'</span></div>'+
      '<div class="fg"><label>'+(isEN?'Text sent':'Textul trimis')+' ('+prompt.length+(isEN?' characters':' caractere')+')</label>'+
        '<textarea id="ai-pv-text" readonly rows="12" class="aid-w100p-ffmonospace-fs12">'+esc(prompt)+'</textarea></div>'+
      (rows?'<details class="expl"><summary>'+(isEN?'Ward codes (this table stays on this computer; the names are put back into the Word report)':'Codurile sectiilor (tabelul ramane pe acest calculator; numele se pun inapoi in raportul Word)')+'</summary>'+
        '<table class="dt"><thead><tr><th>'+(isEN?'Code':'Cod')+'</th><th>'+(isEN?'Ward':'Sectie')+'</th><th>'+(isEN?'Specialty from':'Specialitatea din')+'</th></tr></thead><tbody>'+rows+'</tbody></table></details>':'');
    openM(isEN?'AI analysis — check what is sent':'Analiza AI — verifica ce se trimite',body,
      '<button class="btn bo" id="ai-pv-cancel" onclick="closeM()">'+(isEN?'Cancel':'Anuleaza')+'</button>'+
      '<button class="btn bp" id="ai-pv-send">'+(isEN?'Send':'Trimite')+'</button>');
    var ov=document.getElementById('mov');
    if(ov&&window.MutationObserver){obs=new MutationObserver(function(){if(!ov.classList.contains('sh'))fin(false)});obs.observe(ov,{attributes:true,attributeFilter:['class']})}
    var sb=document.getElementById('ai-pv-send');if(sb)sb.onclick=function(){fin(true);closeM()};
  });
}
function _aiCancelErr(){var e=new Error('AI cancelled');e.aiCancel=true;return e}
// 0.25 (2) - ultimul import PPS (HelicsWin), pentru specialitatea salonului; null fara import
async function _aiPpsIR(){
  try{var l=(await ga('pps')).filter(function(r){return r.type==='pps_ir'&&r.ir&&r.ir.wards});
    l.sort(function(a,b){return String(b._importedAt||'').localeCompare(String(a._importedAt||''))||(b.year||0)-(a.year||0)});
    return l.length?l[0].ir:null}catch(e){return null}
}
async function callAIForReport(type,data){
  // un singur tabel de coduri pe cerere: acelasi cod in toate blocurile si la inlocuirea inapoi
  const secMap=aiSectionMap(CFG.sections||[],await _aiPpsIR());
  const safeData=anonymizeForAI(data,secMap);
  const prompt=buildAIPrompt(type,safeData);
  // 0.25 (5) - previzualizarea: acelasi `prompt` se afiseaza si se trimite; fara „Trimite” nu pleaca nimic
  if(typeof hideGen==='function')hideGen();
  if(!await aiPreview(prompt,safeData,secMap,type))throw _aiCancelErr();
  if(typeof showGen==='function')showGen(CFG.lang==='en'?'2/3 Calling AI for analysis (may take 10-30s)...':'2/3 Apelez AI pentru analiza (10-30s)...');
  return aiRestoreSections(await callAI(prompt),secMap);
}
async function genRaportAnualWordAI(){
  if(!await checkIncompleteIaam())return;
  var _aiEN=CFG.lang==='en';
  showGen(_aiEN?'1/3 Collecting data...':'1/3 Colectez datele...');
  try{
    const y=A.year,data=await collectAllData(y);
    showGen(_aiEN?'2/3 Calling AI for analysis (may take 10-30s)...':'2/3 Apelez AI pentru analiza (10-30s)...');
    let aiText='';try{aiText=await callAIForReport('annual',data)}catch(e){if(e&&e.aiCancel){if(typeof hideGen==='function')hideGen();return}console.error('AI error:',e);showToast(T('ai_error_fallback'));aiText=''}
    showGen(_aiEN?'3/3 Generating Word document...':'3/3 Generez documentul Word...');
    const{au,de,bi}=data,ia=iaamRateCases(data.ia);const AN=runAllAnalysis(data);const conf=au.filter(p=>p.result==='conform').length;
    const totD=de.reduce((s,r)=>s+CFG.waste_codes.reduce((a,w)=>a+(+r[w.id]||0),0),0);
    const consBio=bi.filter(b=>b.type==='iesire').reduce((s,b)=>s+(+b.value_lei||0),0);
    const _mS=iaamMdrStats(ia);
    const children=[...wCover(_aiEN?'Activity Report + AI Analysis':'Raport de Activitate + Analiza AI',CFG.cpiaam_name+' — '+y)];
    children.push(wH1(_aiEN?'1. Healthcare-Associated Infections':'1. Infectii Asociate Asistentei Medicale'));children.push(wSp(40));addNarrative(children,AN.iaam);children.push(wSp(60));
    if(ia.length>0){const WK=[2256,2256,2256,2256];children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WK,rows:[wTblHead(_aiEN?['Total HAI','Can be MDR','MDR','% MDR']:['Total IAAM','Pot fi MDR','MDR','% MDR'],WK),wTblRow([String(ia.length),String(_mS.elig),String(_mS.mdr),fp(_mS.mdr,_mS.elig)],WK)]}));
      children.push(wP(iaamMdrNote(_mS,_aiEN),{size:18,italics:true}));   // 1.2
      children.push(wSp(100));children.push(wH2(_aiEN?'1.1. Distribution by ward':'1.1. Distributie pe sectii'));children.push(wSp(40));
      const sc={};ia.forEach(r=>{const sn=rSec(r.section);sc[sn]=(sc[sn]||0)+1});const WS=[4500,2263,2263];
      children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WS,rows:[wTblHead(_aiEN?['Ward','No. of cases','%']:['Sectie','Nr. cazuri','%'],WS),...Object.entries(sc).sort((a,b)=>b[1]-a[1]).map(([s,n],i)=>wTblRow([s,String(n),fp(n,ia.length)],WS,i%2===1)),wTblRow([{text:'TOTAL',bold:true},{text:String(ia.length),bold:true},{text:'100%',bold:true}],WS)]}));
      children.push(wSp(100));children.push(wH2(_aiEN?'1.2. Aetiological spectrum':'1.2. Spectru etiologic'));children.push(wSp(40));
      const oc={};ia.forEach(r=>{if(r.organism)oc[r.organism]=(oc[r.organism]||0)+1});
      children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WS,rows:[wTblHead(_aiEN?['Aetiological agent','Cases','%']:['Agent etiologic','Cazuri','%'],WS),...Object.entries(oc).sort((a,b)=>b[1]-a[1]).map(([o,n],i)=>wTblRow([o,String(n),fp(n,ia.length)],WS,i%2===1))]}));}
    addRecs(children,AN.iaam,_aiEN?'1.4. HAI recommendations':'1.4. Recomandari IAAM');
    children.push(wPB());children.push(wH1(_aiEN?'2. Microbiological Quality Control':'2. Autocontrol Microbiologic'));children.push(wSp(40));addNarrative(children,AN.auto);children.push(wSp(60));
    const abt={};au.forEach(r=>{const pn=rProbe(r.probe_type);if(!abt[pn])abt[pn]={t:0,nc:0};abt[pn].t++;if(r.result==='neconform')abt[pn].nc++});const WA=[3500,1400,1400,1400,1326];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WA,rows:[wTblHead(_aiEN?['Sample type','Total','Compliant','Non-compl.','Compliance']:['Tip proba','Total','Conforme','Neconf.','Conformitate'],WA),...Object.entries(abt).sort((a,b)=>b[1].t-a[1].t).map(([t,d],i)=>wTblRow([t,String(d.t),String(d.t-d.nc),d.nc>0?d.nc:'0',fp(d.t-d.nc,d.t)],WA,i%2===1,d.nc>0)),wTblRow([{text:'TOTAL',bold:true},{text:String(au.length),bold:true},{text:String(conf),bold:true},{text:String(au.length-conf),bold:true},{text:fp(conf,au.length),bold:true}],WA)]}));
    addRecs(children,AN.auto,_aiEN?'2.2. Quality control recommendations':'2.2. Recomandari Autocontrol');
    children.push(wPB());children.push(wH1(_aiEN?'3. Medical Waste':'3. Deseuri Medicale'));children.push(wSp(40));addNarrative(children,AN.deseuri);children.push(wSp(60));
    const WD=[2400];MO.forEach(()=>WD.push(480));WD.push(826);const byMD={};de.forEach(r=>{byMD[r.month]=r});
    const desRows=[];CFG.waste_codes.forEach((w,wi)=>{const cells=[w.code];let tot=0;MO.forEach((_,mi)=>{const v=+(byMD[mi+1]?.[w.id])||0;tot+=v;cells.push(v>0?String(Math.round(v*10)/10):'')});if(w.active===false&&!tot)return;/* v0.12 - cod inactiv fara cantitati: fara rand gol */cells.push(String(Math.round(tot*10)/10));desRows.push(wTblRow(cells,WD,desRows.length%2===1))});
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WD,rows:[wTblHead([_aiEN?'Code':'Cod',...MO,'TOTAL'],WD),...desRows]}));addRecs(children,AN.deseuri,_aiEN?'3.1. Waste recommendations':'3.1. Recomandari Deseuri');
    children.push(wPB());children.push(wH1(_aiEN?'4. Biocide Consumption':'4. Consumul de Biocide'));children.push(wSp(40));addNarrative(children,AN.biocide);children.push(wSp(60));
    const si=bi.filter(b=>b.type==='stoc_initial').reduce((s,b)=>s+(+b.value_lei||0),0);
    const intr=bi.filter(b=>b.type==='intrare').reduce((s,b)=>s+(+b.value_lei||0),0);const WB=[3500,2763,2763];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WB,rows:[wTblHead(_aiEN?['Indicator','Quantity','Value ('+CUR+')']:['Indicator','Cantitate','Valoare ('+CUR+')'],WB),
      wTblRow([(_aiEN?'Opening stock 01.01.':'Stoc initial 01.01.')+y,'—',fn(Math.round(si))+' '+CUR],WB),wTblRow([(_aiEN?'Receipts ':'Intrari ')+y,'—',fn(Math.round(intr))+' '+CUR],WB,true),
      wTblRow([_aiEN?'Consumption (issues)':'Consum (iesiri)','—',fn(Math.round(consBio))+' '+CUR],WB),wTblRow([{text:(_aiEN?'Closing stock 31.12.':'Stoc final 31.12.')+y,bold:true},'—',{text:fn(Math.round(si+intr-consBio))+' '+CUR,bold:true}],WB,true)]}));
    addRecs(children,AN.biocide,_aiEN?'4.1. Biocide recommendations':'4.1. Recomandari Biocide');
    if(aiText)children.push(...wAISection(aiText));
    children.push(...wSigBlock());
    await saveDocx(makeDoc(children,(_aiEN?'Annual Report + AI ':'Raport Anual + AI ')+y,(_aiEN?'Annual_Report_AI_':'Raport_'+(cpv('team.fileTag')?cpv('team.fileTag')+'_':'')+'AI_')+y),(_aiEN?'Annual_Report_AI_':'Raport_Anual_'+(cpv('team.fileTag')?cpv('team.fileTag')+'_':'')+'AI_')+y+'.docx');logActivity((_aiEN?'Generated Annual Report AI ':'Generat Raport Anual AI ')+y);
  }catch(e){errAlert(e,'Analiza AI nu a reusit.','The AI analysis failed.')}finally{hideGen()}
}
async function genAnalizaIAAMWordAI(){
  if(!await checkIncompleteIaam())return;
  var _aiEN=CFG.lang==='en';
  showGen(_aiEN?'1/3 Collecting data...':'1/3 Colectez datele...');
  try{
    const y=A.year,data=await collectAllData(y);const{ia}=data;const AN=runAllAnalysis(data);
    showGen(_aiEN?'2/3 Calling AI for analysis (may take 10-30s)...':'2/3 Apelez AI pentru analiza (10-30s)...');
    let aiText='';try{aiText=await callAIForReport('iaam',data)}catch(e){if(e&&e.aiCancel){if(typeof hideGen==='function')hideGen();return}console.error('AI error:',e);showToast(T('ai_error_fallback'));aiText=''}
    showGen(_aiEN?'3/3 Generating Word document...':'3/3 Generez documentul Word...');
    const children=[...wCover(_aiEN?'HAI Analysis + AI':'Analiza IAAM + AI',(_aiEN?'Healthcare-Associated Infections — ':'Infectii Asociate Asistentei Medicale — ')+y,WC.blue)];
    children.push(wH1(_aiEN?'1. General situation':'1. Situatia Generala',WC.blue));children.push(wSp(40));addNarrative(children,AN.iaam);
    if(ia.length>0){children.push(wSp(80));children.push(wH2(_aiEN?'2. List of Cases':'2. Lista Cazurilor',WC.blue));children.push(wSp(40));
      const W=[500,800,1200,1800,1800,1400,1526];children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W,rows:[wTblHead(_aiEN?['#','Month','Patient','Ward','Infection type','Organism','MDR']:['#','Luna','Pacient','Sectie','Tip infectie','Germen','MDR'],W),
        ...ia.sort((a,b)=>a.month-b.month).map((r,i)=>wTblRow([String(i+1),MO[r.month-1]||'?',r.patient||'—',rSec(r.section),rInf(r.iaam_category||r.infection_type),r.organism||'—',_aiEN?(r.mdr?'YES':'No'):(r.mdr?'DA':'Nu')],W,i%2===1,r.mdr))]}));
      const W2=[4500,2263,2263];children.push(wSp(100));children.push(wH2(_aiEN?'3. Distribution by Ward':'3. Distributie pe Sectii',WC.blue));children.push(wSp(40));
      const sc={};ia.forEach(r=>{const sn=rSec(r.section);sc[sn]=(sc[sn]||0)+1});
      children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:W2,rows:[wTblHead(_aiEN?['Ward','Cases','%']:['Sectie','Cazuri','%'],W2),...Object.entries(sc).sort((a,b)=>b[1]-a[1]).map(([s,n],i)=>wTblRow([s,String(n),fp(n,ia.length)],W2,i%2===1))]}));}
    children.push(wSp(100));children.push(wH1(_aiEN?'Conclusions and Recommendations':'Concluzii si Recomandari',WC.blue));children.push(wSp(40));addRecs(children,AN.iaam);
    if(aiText)children.push(...wAISection(aiText));
    children.push(...wSigBlock());await saveDocx(makeDoc(children,(_aiEN?'HAI Analysis AI ':'Analiza IAAM AI ')+y,(_aiEN?'HAI_Analysis_AI_':'Analiza_IAAM_AI_')+y),(_aiEN?'HAI_Analysis_AI_':'Analiza_IAAM_AI_')+y+'.docx');logActivity((_aiEN?'Generated HAI Analysis AI ':'Generat Analiza IAAM AI ')+y);
  }catch(e){errAlert(e,'Analiza AI nu a reusit.','The AI analysis failed.')}finally{hideGen()}
}
async function genAnalizaAutoWordAI(){
  var _aiEN=CFG.lang==='en';
  showGen(_aiEN?'1/3 Collecting data...':'1/3 Colectez datele...');
  try{
    const y=A.year,data=await collectAllData(y);const{au}=data;const AN=runAllAnalysis(data);
    showGen(_aiEN?'2/3 Calling AI for analysis (may take 10-30s)...':'2/3 Apelez AI pentru analiza (10-30s)...');
    let aiText='';try{aiText=await callAIForReport('auto',data)}catch(e){if(e&&e.aiCancel){if(typeof hideGen==='function')hideGen();return}console.error('AI error:',e);showToast(T('ai_error_fallback'));aiText=''}
    showGen(_aiEN?'3/3 Generating Word document...':'3/3 Generez documentul Word...');
    const conf=au.filter(p=>p.result==='conform').length;
    const children=[...wCover(_aiEN?'Quality Control Analysis + AI':'Analiza Autocontrol + AI',CFG.cpiaam_name+' — '+y,WC.teal)];
    children.push(wH1(_aiEN?'1. General situation':'1. Situatia Generala',WC.teal));children.push(wSp(40));addNarrative(children,AN.auto);children.push(wSp(60));
    const abt={};au.forEach(r=>{const pn=rProbe(r.probe_type);if(!abt[pn])abt[pn]={t:0,nc:0};abt[pn].t++;if(r.result==='neconform')abt[pn].nc++});
    const WA=[3500,1400,1400,1400,1326];
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WA,rows:[wTblHead(_aiEN?['Sample type','Total','Compliant','Non-compl.','Compliance']:['Tip proba','Total','Conforme','Neconf.','Conformitate'],WA),...Object.entries(abt).sort((a,b)=>b[1].t-a[1].t).map(([t,d],i)=>wTblRow([t,String(d.t),String(d.t-d.nc),d.nc>0?d.nc:'0',fp(d.t-d.nc,d.t)],WA,i%2===1,d.nc>0)),wTblRow([{text:'TOTAL',bold:true},{text:String(au.length),bold:true},{text:String(conf),bold:true},{text:String(au.length-conf),bold:true},{text:fp(conf,au.length),bold:true}],WA)]}));
    addRecs(children,AN.auto,_aiEN?'Quality control recommendations':'Recomandari Autocontrol');
    if(aiText)children.push(...wAISection(aiText));
    children.push(...wSigBlock());await saveDocx(makeDoc(children,(_aiEN?'Quality Control Analysis AI ':'Analiza Autocontrol AI ')+y,(_aiEN?'QC_Analysis_AI_':'Analiza_Auto_AI_')+y),(_aiEN?'QC_Analysis_AI_':'Analiza_Autocontrol_AI_')+y+'.docx');logActivity((_aiEN?'Generated Quality Control Analysis AI ':'Generat Analiza Autocontrol AI ')+y);
  }catch(e){errAlert(e,'Analiza AI nu a reusit.','The AI analysis failed.')}finally{hideGen()}
}
async function genAnalizaDesWordAI(){
  var _aiEN=CFG.lang==='en';
  showGen(_aiEN?'1/3 Collecting data...':'1/3 Colectez datele...');
  try{
    const y=A.year,data=await collectAllData(y);const{de}=data;const AN=runAllAnalysis(data);
    showGen(_aiEN?'2/3 Calling AI for analysis (may take 10-30s)...':'2/3 Apelez AI pentru analiza (10-30s)...');
    let aiText='';try{aiText=await callAIForReport('deseuri',data)}catch(e){if(e&&e.aiCancel){if(typeof hideGen==='function')hideGen();return}console.error('AI error:',e);showToast(T('ai_error_fallback'));aiText=''}
    showGen(_aiEN?'3/3 Generating Word document...':'3/3 Generez documentul Word...');
    const children=[...wCover(_aiEN?'Waste Analysis + AI':'Analiza Deseuri + AI',CFG.cpiaam_name+' — '+y,WC.amber)];
    children.push(wH1(_aiEN?'1. General situation':'1. Situatia Generala',WC.amber));children.push(wSp(40));addNarrative(children,AN.deseuri);children.push(wSp(60));
    const WD=[2400];MO.forEach(()=>WD.push(480));WD.push(826);const byMD={};de.forEach(r=>{byMD[r.month]=r});
    const desRows=[];CFG.waste_codes.forEach((w,wi)=>{const cells=[w.code];let tot=0;MO.forEach((_,mi)=>{const v=+(byMD[mi+1]?.[w.id])||0;tot+=v;cells.push(v>0?String(Math.round(v*10)/10):'')});if(w.active===false&&!tot)return;/* v0.12 - cod inactiv fara cantitati: fara rand gol */cells.push(String(Math.round(tot*10)/10));desRows.push(wTblRow(cells,WD,desRows.length%2===1))});
    children.push(new Table({width:{size:9026,type:WidthType.DXA},columnWidths:WD,rows:[wTblHead([_aiEN?'Code':'Cod',...MO,'TOTAL'],WD),...desRows]}));
    addRecs(children,AN.deseuri,_aiEN?'Waste recommendations':'Recomandari Deseuri');
    if(aiText)children.push(...wAISection(aiText));
    children.push(...wSigBlock());await saveDocx(makeDoc(children,(_aiEN?'Waste Analysis AI ':'Analiza Deseuri AI ')+y,(_aiEN?'Waste_Analysis_AI_':'Analiza_Des_AI_')+y),(_aiEN?'Waste_Analysis_AI_':'Analiza_Deseuri_AI_')+y+'.docx');logActivity((_aiEN?'Generated Waste Analysis AI ':'Generat Analiza Deseuri AI ')+y);
  }catch(e){errAlert(e,'Analiza AI nu a reusit.','The AI analysis failed.')}finally{hideGen()}
}
async function genConsumATBWordAI(){
  var _aiEN=CFG.lang==='en';
  showGen(_aiEN?'1/3 Collecting data...':'1/3 Colectez datele...');
  try{
    const y=A.year;
    const atbData=(await ga('atb_consum')).filter(r=>r.year===y);
    // 0.25 (0) - inregistrarile brute: ce pleaca din ele decide anonymizeForAI (AI_SENT_FIELDS.atb), nu generatorul
    showGen(_aiEN?'2/3 Calling AI for analysis (may take 10-30s)...':'2/3 Apelez AI pentru analiza (10-30s)...');
    let aiText='';try{aiText=await callAIForReport('atb',{consumuri:atbData})}catch(e){if(e&&e.aiCancel){if(typeof hideGen==='function')hideGen();return}console.error('AI error:',e);showToast(T('ai_error_fallback'));aiText=''}
    showGen(_aiEN?'3/3 Generating Word document...':'3/3 Generez documentul Word...');
    hideGen();
    await genConsumATBWord(aiText);
  }catch(e){errAlert(e,'Analiza AI nu a reusit.','The AI analysis failed.');hideGen()}
}

