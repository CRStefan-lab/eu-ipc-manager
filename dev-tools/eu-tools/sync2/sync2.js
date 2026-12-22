// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Doi calculatori pe acelasi fisier de sincronizare (0.29). Fiecare scenariu are un criteriu PASS/FAIL; pe o versiune dinainte de
// reparatie scenariul lui pica (controlul), pe cea reparata trece. Se ruleaza la fiecare etapa care atinge sincronizarea.
//
//   node dev-tools/eu-tools/sync2/sync2.js <dist> [scenariu ...|all] [--port 4800] [--old <dist-vechi>] [--poll 3]
//
// Scenarii (README.md din eu-tools, sectiunea „Doi calculatori”):
//   s1 s2 s3 s3legacy  campurile simple de configurare (0.29, 1)
//   m7 mergetime mixed salvarea in timpul merge-ului, durata pe 7 merge-uri, acelasi rezultat ca merge-ul vechi (--old) (0.29, 2)
//   inject pollstart   scriere straina intre close si getFile; pornirea sondajului cu fisierul schimbat (0.29, 4)
//   pingpong idle m2   o editare = o scriere; 0 scrieri fara editari; cursa recuperata la primul sondaj (0.29, 3)
//   odb                1 000 de scrieri in IndexedDB, de cinci ori, fara crestere (0.29, 5)
//   nobase             fisierul ilizibil la pornire, o editare locala: nicio scriere pana la un merge reusit (verificarea 0.29)
//   devdays            acelasi tip de zile-dispozitiv creat pe ambele calculatoare (id-uri diferite): zilele introduse pe fiecare intra in
//                      rata celuilalt (1.0 G5-c, K7)
//   secdays            aceeasi sectie creata pe ambele calculatoare: zilele-pacient pe sectie introduse pe fiecare intra in totalul
//                      sectiei pe celalalt (1.0 G5, verificarea Fable a lui G5-c)
//   foreign            fisierul scris de cealalta aplicatie (CPIAAM Management) e refuzat; cel al acestei aplicatii, cu sau fara camp, trece (G0)
const path=require('path'),boot=require('./boot.js'),fakefile=require('./fakefile.js');
const DEMO=path.join(__dirname,'..','..','demo_data.json');
const argv=process.argv.slice(2),opt=(k,d)=>{const i=argv.indexOf('--'+k);if(i<0)return d;const v=argv[i+1];argv.splice(i,2);return v};
let PORT=+opt('port',4800);const OLD=opt('old',null),POLL=+opt('poll',3);
const DIST=argv.shift();let names=argv.length&&argv[0]!=='all'?argv:['s1','s2','s3','s3legacy','m7','mergetime','inject','pollstart','pingpong','idle','m2','odb','nobase','devdays','secdays','foreign'].concat(OLD?['mixed']:[]);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const nextPort=()=>{PORT+=2;return PORT-2};
// asteapta pana nu mai scrie nimeni in fisier `ms` milisecunde (cel mult 60 s)
async function quiet(F,ms){const t0=Date.now();let n=F.st.log.length,tl=Date.now();while(Date.now()-t0<60000){await sleep(250);if(F.st.log.length!==n){n=F.st.log.length;tl=Date.now()}else if(Date.now()-tl>=ms)return true}return false}

// A si B pornite pe acelasi fisier: A scrie, B citeste, amandoua cu sondajul pornit (POLL s), apoi se asteapta linistea.
async function pair(o){o=o||{};const F=fakefile(),port=nextPort();
  const A=await boot(DIST,port,DEMO),B=await boot(DIST,port+1,DEMO);
  await F.attach(A.p,'A',{delay:o.delay});await F.attach(B.p,'B',{delay:o.delay});
  if(o.before)await o.before(A,B);
  await A.p.evaluate(async()=>{clearTimeout(_syncTimer);await syncWrite()});await B.p.evaluate(()=>_importFromHandle(_fileHandle,true));
  // pornirea sondajului doar dupa ce fisierul s-a linistit (scrierea lui B de dupa import, pe versiunile care o fac): altfel scenariul
  // incepe in mijlocul unui du-te-vino si rezultatul depinde de el
  await quiet(F,5000);
  if(o.poll!==false)for(const c of [A,B])await c.p.evaluate(p=>{CFG.sync_poll_interval=p;startSyncPoll()},POLL);
  await sleep(6500);
  return {A,B,F,close:async()=>{await A.close();await B.close()}};
}
const cfg=(c,k)=>c.p.evaluate(k=>CFG[k]===undefined?'(lipsa)':CFG[k],k);
// Configurare → Spital: campul completat si butonul Salveaza APASAT (elementul din pagina, deci atributul onclick trece prin parser)
async function hospitalForm(c,vals){await c.p.evaluate(()=>{_cfgTab='spital';nav('config')});await sleep(400);
  await c.p.evaluate(v=>{Object.keys(v).forEach(id=>{const e=document.getElementById(id);if(!e)throw new Error('lipseste #'+id);if(e.type==='checkbox')e.checked=!!v[id];else e.value=v[id]})},vals);
  await c.p.evaluate(sel=>document.querySelector(sel).click(),Object.keys(vals).some(k=>/^c-dp-/.test(k))?'button[onclick^="saveCfgDP"]':'button[onclick^="saveCfgForm"]');await sleep(300)}
async function editRec(c,store,i,val){return c.p.evaluate(async([s,i,v])=>{const l=(await ga(s)).sort((a,b)=>String(a.id)<String(b.id)?-1:1);const r=l[i];r.observations=v;await pt(s,r);return r.id},[store,i,val])}
async function recVal(c,store,id){return c.p.evaluate(async([s,id])=>((await gaAll(s)).find(x=>x.id===id)||{}).observations,[store,id])}

const SC={
  // G0 (13.12.2026): fisierul de sincronizare scris de cealalta aplicatie (CPIAAM Management). A (demo RO) e legat la un fisier care tine alte
  // inregistrari (demo-ul englezesc, id-uri cu prefixul cp_, `_demo` scos), in patru forme: (1) `version` 14.27 fara camp de aplicatie (un fisier
  // CPIAAM real), (2) campul `app` al lui CPIAAM, (3) campul `app` al acestei aplicatii, (4) fara camp, `version` 1.1 (un fisier al acestei
  // aplicatii scris inainte de G0). Pe fiecare: citirea pe care o face sondajul / reconectarea (`_importFromHandle`), apoi o scriere (`syncWrite`).
  // PASS: (1) si (2) refuzate — nimic intrat in baza, nimic scris in fisier, legatura scoasa —, (3) si (4) imbinate ca pana acum.
  // Pe build-ul de dinainte de G0 (1) si (2) se imbina tacut si fisierul CPIAAM primeste inregistrarile spitalului.
  async foreign(){const fs=require('fs'),EN=JSON.parse(fs.readFileSync(path.join(__dirname,'..','..','demo_data_en.json'),'utf8'));
    const mk=(app,ver)=>{const j=JSON.parse(JSON.stringify(EN));delete j._demo;delete j._generated;delete j._disclaimer;
      for(const k of Object.keys(j))if(Array.isArray(j[k]))j[k].forEach(r=>{if(r&&r.id!=null)r.id='cp_'+r.id});
      j.version=ver;if(app)j.app=app;j.exported=new Date().toISOString();j.exportedBy='Colega';j._writeId='wX';return JSON.stringify(j,null,2)};
    const cases=[['cpiaam_fara_camp',null,'14.27',false],['cpiaam_cu_camp',{id:'cpiaam-management',name:'CPIAAM Management'},'14.27',false],
      ['ipcm_cu_camp',{id:'ipc-manager',name:'IPC Manager',version:'1.1',format:1},'1.1',true],['ipcm_fara_camp',null,'1.1',true],
      ['ipcm_format_nou',{id:'ipc-manager',name:'IPC Manager',version:'9.9',format:99},'9.9','newer']];
    const out=[];let ok=true;
    for(const [tag,app,ver,accept] of cases){const F=fakefile(),A=await boot(DIST,nextPort(),DEMO);try{await F.attach(A.p,'A');
      F.setRaw('X',mk(app,ver));const n0=F.st.log.length;
      const r=await A.p.evaluate(async()=>{const cnt=async()=>{let n=0,cp=0;for(const s of ST){if(s==='config')continue;const l=await gaAll(s);n+=l.length;cp+=l.filter(x=>String(x.id).indexOf('cp_')===0).length}return [n,cp]};
        const before=await cnt();let err=null;_lastSyncRead=0;_lastSyncSize=0;CFG.sync_file_name=_fileHandle.name;
        try{await _importFromHandle(_fileHandle,true)}catch(e){err=e&&(e.code||e.message)||'?'}
        try{clearTimeout(_syncTimer);await syncWrite()}catch(e){}
        const after=await cnt();return {before,after,err,linked:!!_fileHandle,name:CFG.sync_file_name||''}});
      const w=F.writesSince(n0).filter(x=>x.who==='A').length,j=F.json(),fv=j.version,fRecs=Object.keys(j).filter(k=>Array.isArray(j[k])).reduce((a,k)=>a+j[k].filter(x=>x&&String(x.id).indexOf('cp_')!==0).length,0);
      const imported=r.after[1]-r.before[1];
      // acceptat: imbinat, iar fisierul rescris poarta eticheta acestei aplicatii; 'newer': refuzat, dar numele fisierului ramane (reconectare dupa
      // actualizare); refuzat: nimic intrat, nimic scris, legatura uitata. Mesajul refuzului: o data, cu numele aplicatiei care a scris fisierul.
      const msg=A.dialogs.filter(x=>/scris de|written by/.test(x));
      const pass=accept===true?(imported>0&&j.app&&j.app.id==='ipc-manager'&&j.app.format===1&&j._writeId!=='wX')
        :accept==='newer'?(imported===0&&w===0&&!r.linked&&r.name==='sync_test.json'&&msg.length===1)
        :(imported===0&&w===0&&!r.linked&&r.name===''&&msg.length===1&&msg[0].indexOf('CPIAAM Management 14.27')>=0);
      if(!pass)ok=false;
      out.push(tag+': '+(pass?'ok':'NU')+' — intrate in baza '+imported+', scrieri A '+w+', fisierul dupa: version '+fv+(j.app?' app '+j.app.id+'/'+j.app.format:'')+', inregistrari ale spitalului in el '+fRecs+', legat '+r.linked+(r.name?' ('+r.name+')':'')+(r.err?', refuz '+r.err:'')+', mesaje '+msg.length)}
      finally{await A.close()}}
    // fisierul legat, rescris de CPIAAM in timpul lucrului: sondajul il refuza, scoate legatura, nu mai scrie; mesajul o singura data
    {const F=fakefile(),A=await boot(DIST,nextPort(),DEMO);try{await F.attach(A.p,'A');
      await A.p.evaluate(async p=>{CFG.sync_file_name=_fileHandle.name;clearTimeout(_syncTimer);await syncWrite();CFG.sync_poll_interval=p;startSyncPoll()},POLL);await sleep(6500);
      F.writeAs('CPIAAM',j=>{delete j.app;j.version='14.27';j.iaam.push({id:'cp_NOU',year:2026,observations:'DIN_CPIAAM'});j.exported=new Date().toISOString();return j});
      const n0=F.st.log.length;await sleep(POLL*2000+6000);
      await editRec(A,'iaam',0,'EDIT_DUPA_REFUZ');await sleep(POLL*2000+6000);
      const r=await A.p.evaluate(async()=>({cp:!!(await gaAll('iaam')).find(x=>x.id==='cp_NOU'),linked:!!_fileHandle,name:CFG.sync_file_name||''}));
      const w=F.writesSince(n0).filter(x=>x.who==='A').length,msg=A.dialogs.filter(x=>/scris de|written by/.test(x)).length;
      const pass=!r.cp&&!r.linked&&r.name===''&&w===0&&msg===1&&!F.has('EDIT_DUPA_REFUZ');if(!pass)ok=false;
      out.push('rescris_de_cpiaam: '+(pass?'ok':'NU')+' — inregistrarea CPIAAM in baza '+r.cp+', legat '+r.linked+', scrieri A dupa '+w+', mesaje '+msg)}
    finally{await A.close()}}
    return {ok,info:out.join(' | ')}},
  // 1.0 G5: ca devdays, pentru sectii. A si B creeaza fiecare „Sectie X” (id-uri diferite); A introduce 300 de zile-pacient pe sectie in ianuarie,
  // B (dupa ce a primit inregistrarea) 200 in februarie. Pe fiecare calculator, sectia lui locala are 500 de zile ian–feb, intr-un singur rand pe
  // luna, si exista o singura „Sectie X”. Inainte: `months[].sections[].section_id` nu se remapa (B 200, A 300).
  async secdays(){const mk=async(c,id)=>c.p.evaluate(async id=>{CFG.sections.push({id:id,name:'Sectie X',beds:10,code:'SX',type:'sectie',bed_periods:[]});await saveCfg()},id);
    const P=await pair({before:async(A,B)=>{await mk(A,'s_A1');await mk(B,'s_B1')}});const {A,B}=P;try{
    const put=(c,m,id,v)=>c.p.evaluate(async([m,id,v])=>{const ha=(await ga('hospital_activity')).find(r=>r.year===2026);const mo=ha.months[m];mo.sections=mo.sections||[];
      let sd=mo.sections.find(x=>x.section_id===id);if(!sd){sd={section_id:id};mo.sections.push(sd)}sd.omzile=v;await pt('hospital_activity',ha)},[m,id,v]);
    await put(A,0,'s_A1',300);await sleep(POLL*3000+7000);
    await put(B,1,'s_B1',200);await sleep(POLL*3000+7000);
    const st=c=>c.p.evaluate(async()=>{const t=CFG.sections.filter(x=>x.name==='Sectie X'),id=t[0]&&t[0].id;const ha=(await ga('hospital_activity')).find(r=>r.year===2026);
      let z=0,rows=0;for(const m of [0,1])(ha.months[m].sections||[]).forEach(sd=>{if(sd.section_id===id){z+=+sd.omzile||0;rows++}});return [t.length,id,z,rows]});
    const a=await st(A),b=await st(B);
    return {ok:a[0]===1&&b[0]===1&&a[2]===500&&b[2]===500&&a[3]===2&&b[3]===2,info:'A: '+a[0]+' sectie, '+a[1]+' = '+a[2]+' zile-pacient in '+a[3]+' randuri; B: '+b[0]+' sectie, '+b[1]+' = '+b[2]+' in '+b[3]+' (asteptat 500 in 2 randuri pe ambele)'}}finally{await P.close()}},
  // 1.0 G5-c (K7): A si B creeaza fiecare tipul „Cateter X” (id-uri diferite); A introduce 100 de zile in ianuarie, B (dupa ce a primit
  // inregistrarea lui A) 50 in februarie. Pe fiecare calculator zilele ian–feb ale tipului lui local trebuie sa fie 150 si sa existe un
  // singur „Cateter X”. Inainte: cheile din device_days nu se remapau, deci B vedea 50 si A 100.
  async devdays(){const mk=async(c,id)=>c.p.evaluate(async id=>{CFG.device_day_types.push({id:id,name:'Cateter X',short:'CX'});await saveCfg()},id);
    const P=await pair({before:async(A,B)=>{await mk(A,'dd_A1');await mk(B,'dd_B1')}});const {A,B}=P;try{
    const put=(c,m,id,v)=>c.p.evaluate(async([m,id,v])=>{const ha=(await ga('hospital_activity')).find(r=>r.year===2026);const mo=ha.months[m];mo.device_days=mo.device_days||{};
      mo.device_days[id]=v;await pt('hospital_activity',ha)},[m,id,v]);
    await put(A,0,'dd_A1',100);await sleep(POLL*3000+7000);
    await put(B,1,'dd_B1',50);await sleep(POLL*3000+7000);
    const st=c=>c.p.evaluate(async()=>{const t=CFG.device_day_types.filter(x=>x.name==='Cateter X');return [t.length,t[0]&&t[0].id,await getDeviceDaysForPeriod(2026,1,2,t[0]&&t[0].id)]});
    const a=await st(A),b=await st(B);
    return {ok:a[0]===1&&b[0]===1&&a[2]===150&&b[2]===150,info:'A: '+a[0]+' tip(uri), '+a[1]+' = '+a[2]+' zile; B: '+b[0]+' tip(uri), '+b[1]+' = '+b[2]+' zile (asteptat 150 pe ambele)'}}finally{await P.close()}},
  // golirea pragului de focar se propaga si ramane golita (inainte: pragul revenea pe A in ~18 s)
  async s1(){const P=await pair();const {A,B,F}=P;try{
    await hospitalForm(A,{'c-foc':'5'});await sleep(POLL*1000+6000);
    const pre=[await cfg(A,'foc_min_cazuri'),await cfg(B,'foc_min_cazuri')].join('/');
    await hospitalForm(A,{'c-foc':''});await sleep(POLL*5000+6000);
    const st=[await cfg(A,'foc_min_cazuri'),await cfg(B,'foc_min_cazuri'),F.json().config.foc_min_cazuri===undefined?'(lipsa)':F.json().config.foc_min_cazuri];
    return {ok:pre==='5/5'&&st.every(x=>x==='(lipsa)'),info:'inainte A/B '+pre+'; dupa golire A / B / fisier: '+st.join(' / ')}}finally{await P.close()}},
  // schimbarea facuta pe A cat B a scris intre timp (fereastra de 2 s) ramane, pe A, in fisier si ajunge la B
  async s2(){const P=await pair();const {A,B,F}=P;try{
    // valori explicite pe ambele calculatoare (fara ele, Object.assign nu are ce suprascrie si scenariul nu arata nimic)
    await hospitalForm(A,{'c-cur':'EUR'});await hospitalForm(A,{'c-dp-fo':false,'c-dp-hbv':false});await sleep(POLL*2000+6000);
    const pre=[await cfg(B,'currency'),await cfg(B,'dp_use_fo')].join('/');
    for(const c of [A,B])await c.p.evaluate(()=>stopSyncPoll());
    await editRec(B,'iaam',0,'EDIT_B');await B.p.evaluate(async()=>{clearTimeout(_syncTimer);await syncWrite()});
    await hospitalForm(A,{'c-cur':'USD'});await hospitalForm(A,{'c-dp-fo':true,'c-dp-hbv':false});
    await sleep(4000);for(const c of [A,B])await c.p.evaluate(p=>{CFG.sync_poll_interval=p;startSyncPoll()},POLL);await sleep(POLL*3000+7000);
    const j=F.json().config,v=[await cfg(A,'currency'),await cfg(A,'dp_use_fo'),j.currency,j.dp_use_fo,await cfg(B,'currency'),await cfg(B,'dp_use_fo'),F.has('EDIT_B')];
    return {ok:pre==='EUR/false'&&v.join()==='USD,true,USD,true,USD,true,true',info:'B inainte '+pre+'; A '+v[0]+'/'+v[1]+', fisier '+v[2]+'/'+v[3]+', B '+v[4]+'/'+v[5]+', EDIT_B in fisier '+v[6]}}finally{await P.close()}},
  // un calculator pe versiunea veche scrie fisierul: fara _cfg_ts, apoi cu _cfg_ts copiat si valoarea lui veche — valoarea marcata ramane
  async s3(){const P=await pair();const {A,B,F}=P;try{
    await hospitalForm(A,{'c-cur':'GBP'});await sleep(POLL*2000+6000);
    F.writeAs('VECHI',j=>{j.config.currency='VECHE1';delete j.config._cfg_ts;j.exported=new Date().toISOString();return j});await sleep(POLL*2000+6000);
    const a1=await cfg(A,'currency');
    F.writeAs('VECHI',j=>{j.config.currency='VECHE2';j.exported=new Date().toISOString();return j});await sleep(POLL*2000+6000);
    const a2=await cfg(A,'currency'),b2=await cfg(B,'currency');
    return {ok:a1==='GBP'&&a2==='GBP'&&b2==='GBP',info:'A dupa fisierul fara marcaje '+a1+', dupa cel cu marcajul copiat '+a2+', B '+b2}}finally{await P.close()}},
  // control: nimeni n-a schimbat campul pe versiunea noua (nicio marca) -> regula veche, fisierul castiga (trece si inainte de reparatie)
  async s3legacy(){const P=await pair();const {A,F}=P;try{
    F.writeAs('VECHI',j=>{j.config.currency='VECHE';delete j.config._cfg_ts;j.exported=new Date().toISOString();return j});await sleep(POLL*2000+6000);
    const a=await cfg(A,'currency');return {ok:a==='VECHE',info:'fara marcaje pe nicio parte, A ia valoarea din fisier: '+a}}finally{await P.close()}},
  // salvari facute de utilizator cat merge-ul scrie store-ul lor raman (inainte: pierdute): (a) o inregistrare pe care fisierul nu o
  // schimba; (b) chiar inregistrarea pe care fisierul o aduce, salvata acum, deci mai noua decat versiunea din fisier
  async m7(){const F=fakefile(),A=await boot(DIST,nextPort(),DEMO);try{await F.attach(A.p,'A');await A.p.evaluate(()=>syncWrite());
    const ids=await A.p.evaluate(async()=>{const r=(await ga('iaam')).sort((a,b)=>String(a.id)<String(b.id)?-1:1);return [r[0].id,r[r.length-1].id]});
    F.writeAs('B',j=>{const x=j.iaam.find(r=>r.id===ids[0]);x.observations='DIN_FISIER';x._modifiedAt=new Date(Date.now()-60000).toISOString();j.exported=new Date().toISOString();return j});
    const r=await A.p.evaluate(async(ids)=>{let fired=false;const orig=window.pt,origCl=window.cl,origW=window._mergeWriteStore;
      const user=async()=>{if(fired)return;fired=true;for(const id of ids){const u=JSON.parse(JSON.stringify((await gaAll('iaam')).find(x=>x.id===id)));u.observations='EDIT_IN_TIMPUL_MERGE';await orig('iaam',u)}};
      // salvarea utilizatorului cade dupa ce merge-ul a citit store-ul iaam si inainte sa-l scrie (pe 0.28: cl + pt; de la 0.29: _mergeWriteStore)
      window.pt=async function(s,o,pm){if(s==='iaam'&&pm)await user();return orig(s,o,pm)};
      window.cl=async function(s){if(s==='iaam')await user();return origCl(s)};
      if(origW)window._mergeWriteStore=async function(s,l){if(s==='iaam')await user();return origW(s,l)};
      try{await _importFromHandle(_fileHandle,true)}finally{window.pt=orig;window.cl=origCl;if(origW)window._mergeWriteStore=origW}
      const all=await gaAll('iaam');return {fired,kept:ids.map(id=>(all.find(x=>x.id===id)||{}).observations)}},ids);
    const ok=r.fired&&r.kept.every(v=>v==='EDIT_IN_TIMPUL_MERGE');
    return {ok,info:'salvarea a cazut in merge: '+r.fired+'; dupa merge (a) neatinsa de fisier: '+r.kept[1]+', (b) adusa de fisier, salvata mai nou: '+r.kept[0]}}finally{await A.close()}},
  // 7 merge-uri fara schimbari la rand: durata nu creste (inainte: 2,8 -> 17,4 s)
  async mergetime(){const F=fakefile(),A=await boot(DIST,nextPort(),DEMO);try{await F.attach(A.p,'A');await A.p.evaluate(()=>syncWrite());const out=[];
    for(let i=0;i<7;i++)out.push(await A.p.evaluate(async()=>{const t=performance.now();await _importFromHandle(_fileHandle,true);return Math.round(performance.now()-t)}));
    return {ok:out[6]<=out[0]*1.5+300,info:'ms: '+out.join(' ')}}finally{await A.close()}},
  // un alt calculator scrie intre close si getFile-ul care fixeaza referinta: scrierea lui se imbina (inainte: ramanea necitita)
  async inject(){const P=await pair();const {A,B,F}=P;try{
    // sondajul oprit pe ambele: scrierea straina poate fi vazuta doar de scrierea lui A insasi (recitirea dupa close)
    for(const c of [A,B])await c.p.evaluate(()=>stopSyncPoll());await quiet(F,6000);
    F.injectAfter('A',j=>{j.iaam.push({id:'INJ_C',year:j.iaam[0].year,observations:'SCRIS_DE_C',_modifiedAt:new Date(Date.now()+500).toISOString()});j.exported=new Date().toISOString();return j});
    await editRec(A,'iaam',0,'EDIT_A');await sleep(14000);
    const a=await recVal(A,'iaam','INJ_C'),f=F.has('SCRIS_DE_C')&&F.has('EDIT_A');
    return {ok:a==='SCRIS_DE_C'&&f,info:'A are scrierea lui C: '+(a==='SCRIS_DE_C')+'; fisierul are si EDIT_A si scrierea lui C: '+f+(process.env.SYNC2_DEBUG?' | '+F.st.log.map(x=>x.who+'@'+x.t).join(' '):'')}}finally{await P.close()}},
  // fisierul se schimba cat sondajul e oprit; la pornirea sondajului se imbina (inainte: referinta se muta peste el)
  async pollstart(){const P=await pair();const {A,B}=P;try{
    await A.p.evaluate(()=>stopSyncPoll());const id=await editRec(B,'iaam',1,'EDIT_B_OPRIT');await B.p.evaluate(async()=>{clearTimeout(_syncTimer);await syncWrite()});
    await A.p.evaluate(p=>{CFG.sync_poll_interval=p;startSyncPoll()},POLL);await sleep(8000);
    const a=await recVal(A,'iaam',id);return {ok:a==='EDIT_B_OPRIT',info:'A dupa pornirea sondajului: '+a}}finally{await P.close()}},
  // o singura editare pe A = o singura scriere a fisierului (inainte: du-te-vino A, B, A, B ... la fiecare sondaj)
  async pingpong(){const P=await pair();const {A,B,F}=P;try{const n0=F.st.log.length;
    const id=await editRec(A,'iaam',2,'EDIT_UNIC');await sleep(POLL*6000+8000);const w=F.writesSince(n0);const b=await recVal(B,'iaam',id);
    return {ok:w.length===1&&b==='EDIT_UNIC',info:w.length+' scrieri ('+w.map(x=>x.who).join(' ')+'), B are editarea: '+(b==='EDIT_UNIC')}}finally{await P.close()}},
  async idle(){const P=await pair();const {F}=P;try{const n0=F.st.log.length;await sleep(POLL*6000+8000);const w=F.writesSince(n0);
    return {ok:w.length===0,info:w.length+' scrieri fara nicio editare'}}finally{await P.close()}},
  // A si B scriu in acelasi timp (fereastra de scriere 1 500 ms): editarea pierduta ajunge in fisier la primul sondaj al celui care a pierdut
  async m2(){const P=await pair({delay:1500});const {A,B,F}=P;try{
    for(const c of [A,B])await c.p.evaluate(()=>clearTimeout(_syncTimer));
    const ia=await editRec(A,'iaam',3,'EDIT_A');const ib=await editRec(B,'iaam',4,'EDIT_B');for(const c of [A,B])await c.p.evaluate(()=>clearTimeout(_syncTimer));
    const t0=Date.now();await Promise.all([A.p.evaluate(()=>syncWrite()),B.p.evaluate(()=>syncWrite())]);
    const lost=F.has('EDIT_A')&&F.has('EDIT_B')?'niciuna':F.has('EDIT_A')?'EDIT_B':'EDIT_A';let tRec=null,recWho=null;
    while(Date.now()-t0<(POLL*8+20)*1000){await sleep(300);if(tRec===null&&F.has('EDIT_A')&&F.has('EDIT_B')){tRec=(Date.now()-t0)/1000;recWho=F.st.log[F.st.log.length-1].who}
      if(tRec!==null&&await A.p.evaluate(async i=>((await ga('iaam')).find(x=>x.id===i)||{}).observations,ib)==='EDIT_B'&&await B.p.evaluate(async i=>((await ga('iaam')).find(x=>x.id===i)||{}).observations,ia)==='EDIT_A')break}
    // limita legata de mecanism, cu marja: cel mult un sondaj al celui care a pierdut (POLL), apoi debounce 2 s + jitter pana la 3 s, doua
    // scrieri de 1,5 s si merge-ul (~0,5 s) = POLL + 8,5 s; marja pentru masini lente si un sondaj ratat la limita: POLL*2 + 10 s.
    // (Limita veche, POLL + 9 s, trecea la limita: 13,2 s la verificare, pe alt calculator.) Se scrie si cine a facut scrierea de recuperare.
    const lim=POLL*2+10;
    return {ok:tRec!==null&&tRec<=lim,info:'pierduta la scriere: '+lost+'; ambele in fisier dupa '+(tRec===null?'—':tRec.toFixed(1))+' s (limita '+lim+' s)'+(recWho?', scrierea de recuperare: '+recWho:'')}}finally{await P.close()}},
  // 5 loturi a cate 1 000 de scrieri prin pt(): costul nu creste (inainte: conexiunile ramase deschise il cresteau)
  async odb(){const A=await boot(DIST,nextPort(),DEMO);try{const out=await A.p.evaluate(async()=>{const out=[];const rec=(await ga('iaam'))[0];
      for(let b=0;b<5;b++){const t=performance.now();for(let i=0;i<1000;i++)await pt('iaam',rec,true);out.push(Math.round(performance.now()-t))}return out});
    return {ok:out[4]<=out[0]*1.3,info:'ms pe lot: '+out.join(' ')}}finally{await A.close()}},
  // merge-ul de la pornire esueaza (fisierul adus pe jumatate de OneDrive / Drive: JSON taiat), apoi o editare locala inainte ca sondajul
  // sa reuseasca: nicio scriere a lui A cat fisierul e ilizibil (inainte: fisierul era suprascris cu baza locala, fara inregistrarea lui B);
  // cand fisierul devine lizibil, A il imbina, apoi scrie, iar inregistrarea lui B ramane si in baza lui A, si in fisier
  async nobase(){const F=fakefile(),A=await boot(DIST,nextPort(),DEMO);try{await F.attach(A.p,'A');
    await A.p.evaluate(async()=>{clearTimeout(_syncTimer);await syncWrite()});
    const j=F.json(),yr=j.iaam[0].year;j.iaam.push({id:'REC_B',year:yr,observations:'SCRIS_DE_B',_modifiedAt:new Date(Date.now()+1000).toISOString()});j.exported=new Date().toISOString();
    const good=JSON.stringify(j,null,2);F.setRaw('B',good.slice(0,Math.floor(good.length/2)));
    // A porneste din nou: fara referinta, merge-ul de la pornire esueaza (ca in init.js: prins, doar console.warn), sondajul porneste
    const startup=await A.p.evaluate(async p=>{_lastSyncRead=0;_lastSyncSize=0;var ok=true;try{await _importFromHandle(_fileHandle,true)}catch(e){ok=false}
      CFG.sync_poll_interval=p;startSyncPoll();return ok},POLL);
    const n0=F.st.log.length;await editRec(A,'iaam',0,'EDIT_A_FARA_REFERINTA');await sleep(POLL*2000+6000);
    const wBad=F.writesSince(n0).filter(x=>x.who==='A').length;
    const n1=F.st.log.length;F.setRaw('B',good);await sleep(POLL*2000+9000);
    const wA=F.writesSince(n1+1).filter(x=>x.who==='A').length,a=await recVal(A,'iaam','REC_B'),f=F.has('SCRIS_DE_B')&&F.has('EDIT_A_FARA_REFERINTA');
    let parsed=true;try{F.json()}catch(e){parsed=false}
    return {ok:!startup&&wBad===0&&wA>=1&&a==='SCRIS_DE_B'&&f&&parsed,info:'merge la pornire esuat: '+!startup+'; scrieri A cat fisierul e ilizibil: '+wBad+
      '; dupa ce devine lizibil: scrieri A '+wA+', A are inregistrarea lui B: '+(a==='SCRIS_DE_B')+', fisierul are B si editarea lui A: '+f}}finally{await A.close()}},
  // acelasi merge pe acelasi set mixt, versiunea veche (--old) si cea curenta: store-urile ies identice
  async mixed(){const res=[];for(const d of [OLD,DIST]){const F=fakefile(),A=await boot(d,nextPort(),DEMO);try{await F.attach(A.p,'A');
      res.push(await A.p.evaluate(async()=>{const T=n=>new Date(Date.UTC(2030,0,1,0,0,n)).toISOString(),T0=new Date(Date.UTC(2020,0,1)).toISOString();
        const S=['iaam','autocontrol','audits','deadlines'];const pick={};for(const s of S)pick[s]=(await gaAll(s)).sort((a,b)=>String(a.id)<String(b.id)?-1:1).slice(0,8);
        for(const s of S)for(const r of pick[s]){r._modifiedAt=T(0);await pt(s,r,true)}
        await syncWrite();const f=JSON.parse(await (await _fileHandle.getFile()).text());
        for(const s of S){const l=pick[s],fr=f[s],fi=id=>fr.findIndex(x=>x.id===id);if(l.length<8)continue;
          // fisierul: mai nou (0), sters mai nou (1), mai vechi (2), aceeasi marca alt continut (3), inregistrare noua; localul: mai nou (4), doar local, sters local mai nou (5), sters in ambele (6), fisier mai nou peste stergere locala (7)
          Object.assign(fr[fi(l[0].id)],{observations:'F0',_modifiedAt:T(5)});
          fr[fi(l[1].id)]={id:l[1].id,year:l[1].year,_deleted:true,_deletedAt:T(6),_modifiedAt:T(6)};
          Object.assign(fr[fi(l[2].id)],{observations:'F2',_modifiedAt:T0});
          Object.assign(fr[fi(l[3].id)],{observations:'F3'});
          fr.push({id:s+'_FILE_ONLY',year:l[0].year,observations:'FN',_modifiedAt:T(3)});
          fr[fi(l[6].id)]={id:l[6].id,year:l[6].year,_deleted:true,_modifiedAt:T(2)};
          Object.assign(fr[fi(l[7].id)],{observations:'F7',_modifiedAt:T(9)});
          await pt(s,Object.assign({},l[4],{observations:'L4',_modifiedAt:T(7)}),true);
          await pt(s,{id:s+'_LOCAL_ONLY',year:l[0].year,observations:'LN',_modifiedAt:T(4)},true);
          await pt(s,{id:l[5].id,year:l[5].year,_deleted:true,_modifiedAt:T(8)},true);
          await pt(s,{id:l[6].id,year:l[6].year,_deleted:true,_modifiedAt:T(1)},true);
          await pt(s,{id:l[7].id,year:l[7].year,_deleted:true,_modifiedAt:T(1)},true)}
        f.exported=new Date().toISOString();const txt=JSON.stringify(f);
        await new Promise(r=>setTimeout(r,2500));clearTimeout(_syncTimer);await __fsPutRaw(txt);
        await _importFromHandle(_fileHandle,true);clearTimeout(_syncTimer);
        // marcile puse la incarcarea demo-ului (azi) difera intre cele doua sesiuni; ale setului mixt sunt fixe (2020, 2030)
        // la fel `_appVersion`, pus la incarcarea demo-ului: versiunea build-ului, deci difera intre --old si cel curent fara legatura cu merge-ul
        const today=new Date().toISOString().slice(0,10),norm=(k,v)=>k==='_appVersion'?'VERSIUNE':(/^_(created|modified|deleted)At$/.test(k)&&typeof v==='string'&&v.slice(0,10)===today)?'SESIUNE':v;
        const o={};for(const s of ST){if(s==='config')continue;o[s]=(await gaAll(s)).sort((a,b)=>String(a.id)<String(b.id)?-1:1)}return JSON.stringify(o,norm)}));
    }finally{await A.close()}}
    if(process.env.SYNC2_DUMP){require('fs').writeFileSync(process.env.SYNC2_DUMP+'_old.json',res[0]);require('fs').writeFileSync(process.env.SYNC2_DUMP+'_new.json',res[1])}
    return {ok:res[0]===res[1],info:'store-uri identice cu merge-ul vechi: '+(res[0]===res[1])+' ('+res[0].length+' / '+res[1].length+' octeti)'}}
};

(async()=>{if(!DIST){console.log('folosire: node sync2.js <dist> [scenariu ...|all] [--old <dist>] [--poll 3] [--port 4800]');process.exit(2)}
  let fail=0;for(const n of names){if(!SC[n]){console.log('?? scenariu necunoscut: '+n);fail++;continue}
    const t=Date.now();let r;try{r=await SC[n]()}catch(e){r={ok:false,info:'eroare: '+e.message.split('\n')[0]}}
    if(!r.ok)fail++;console.log((r.ok?'PASS':'FAIL')+'  '+n.padEnd(10)+' '+r.info+'  ('+((Date.now()-t)/1000).toFixed(0)+' s)')}
  console.log(fail?fail+' scenarii au picat':'toate scenariile au trecut');process.exit(fail?1:0)})();
