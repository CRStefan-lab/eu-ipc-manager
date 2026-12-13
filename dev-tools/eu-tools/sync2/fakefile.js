// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Fisierul de sincronizare comun, simulat: tinut in Node, vazut de fiecare pagina ca un FileSystemFileHandle (getFile, createWritable,
// write, close). Fiecare scriere intra in `log` ({who, t, len}). Optiuni:
//   attach(page, 'A', {delay})  - close() asteapta `delay` ms inainte sa publice continutul (fereastra dintre verificare si scriere);
//   F.writeAs(tag, fn)          - un alt calculator scrie fisierul: fn(json) -> json (de ex. o versiune veche, fara _cfg_ts);
//   F.injectAfter(tag, fn)      - imediat dupa urmatoarea scriere a lui `tag`, alt calculator scrie peste ea (intre close si getFile).
//   F.setRaw(tag, text)         - fisierul primeste exact `text` (de ex. un JSON adus pe jumatate de OneDrive / Drive).
// Limita: transferul prin exposeFunction face getFile/close mai lente decat un disc; duratele de scriere nu sunt ale discului.
module.exports=function(){
  const st={content:'',lastModified:0,log:[],t0:Date.now(),inject:null};
  const publish=(c,who)=>{st.content=c;st.lastModified=Math.max(Date.now(),st.lastModified+1);st.log.push({who,t:Date.now()-st.t0,len:c.length})};
  const F={st,
    async attach(p,tag,opt){opt=opt||{};
      await p.exposeFunction('__fsGet',()=>({content:st.content,lastModified:st.lastModified}));
      await p.exposeFunction('__fsPut',c=>{publish(c,tag);
        if(st.inject&&st.inject.tag===tag){const inj=st.inject;st.inject=null;publish(JSON.stringify(inj.fn(JSON.parse(st.content))),inj.as)}
        return true});
      await p.exposeFunction('__fsPutRaw',c=>{publish(c,'X');return true});   // un fisier pregatit de test (scenariul mixed)
      await p.evaluate(d=>{window.__wDelay=d||0;_fileHandle={name:'sync_test.json',kind:'file',
        getFile:async()=>{const s=await __fsGet();return new File([s.content||'{}'],'sync_test.json',{type:'application/json',lastModified:s.lastModified||1})},
        createWritable:async()=>{let b='';return {write:async x=>{b+=(typeof x==='string'?x:await new Blob([x]).text())},seek:async()=>{},truncate:async()=>{},
          close:async()=>{if(window.__wDelay)await new Promise(r=>setTimeout(r,window.__wDelay));await __fsPut(b)}}},
        queryPermission:async()=>'granted',requestPermission:async()=>'granted',isSameEntry:async()=>false}},opt.delay);
    },
    json(){return JSON.parse(st.content)},
    has(tag){return st.content.indexOf(tag)>=0},
    writeAs(tag,fn){publish(JSON.stringify(fn(JSON.parse(st.content))),tag)},
    setRaw(tag,c){publish(c,tag)},
    injectAfter(tag,fn,as){st.inject={tag,fn,as:as||'C'}},
    writesSince(n){return st.log.slice(n)}
  };
  return F;
};
