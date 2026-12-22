// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// G0 (13.12.2026) - imaginile pentru user, inainte / dupa: pagina Securitate (sectiunea 5, sincronizarea), capitolul de sincronizare din manual,
// previzualizarea unui fisier de sincronizare (dialogul „Doar vizualizare”) si, doar dupa G0, refuzul la alegerea unui fisier CPIAAM (mesajul e un
// alert() al browserului, deci se scrie intr-o caseta a paginii ca sa se vada in imagine; textul e exact cel din alert).
//   node dev-tools/eu-tools/g0_shots.js <dist> <dir-iesire> <port> [ro|en]
const path=require('path'),fs=require('fs'),boot=require('./sync2/boot.js');
const [DIST,OUT,PORT,LANG]=process.argv.slice(2);
const DEMO=path.join(__dirname,'..','demo_data.json');
(async()=>{fs.mkdirSync(OUT,{recursive:true});
  const A=await boot(DIST,+PORT,DEMO,{deviceScaleFactor:2});const p=A.p;
  try{
    await p.evaluate(async l=>{CFG.lang=l;await saveCfg()},LANG||'ro');await p.waitForTimeout(300);
    // 1. Securitate, sectiunea 5
    await p.evaluate(()=>nav('securitate'));await p.waitForTimeout(800);
    const s5=await p.$('#sec-5');if(s5){await s5.scrollIntoViewIfNeeded();await s5.screenshot({path:path.join(OUT,'1_securitate_sectiunea5.png')})}
    // 2. manualul, capitolul de sincronizare
    await p.evaluate(()=>_goManual('sync'));await p.waitForTimeout(1200);
    const m=await p.$('#man-sync');if(m){await m.scrollIntoViewIfNeeded();await m.screenshot({path:path.join(OUT,'2_manual_sincronizare.png')})}
    // 3. previzualizarea unui fisier al acestei aplicatii (versiunea 1.1, scris inainte de G0: fara camp)
    const mkH=(name,obj)=>({name,kind:'file',getFile:async()=>new File([JSON.stringify(obj)],name,{type:'application/json',lastModified:Date.now()}),isSameEntry:async()=>false});
    await p.evaluate(async()=>{_pendingFileHandle={name:'IPCM_Spital.json',kind:'file',getFile:async()=>new File([JSON.stringify({version:'1.1',exported:'2026-12-13T19:10:00.000Z',exportedBy:'Robert',iaam:[{id:1},{id:2}],config:{}})],'IPCM_Spital.json'),isSameEntry:async()=>false};await _fileActionPreview()});
    await p.waitForTimeout(600);
    const md=await p.$('#mdc');if(md)await md.screenshot({path:path.join(OUT,'3_previzualizare_fisier.png')});
    await p.evaluate(()=>{try{closeM()}catch(e){}});
    // 4. dupa G0: alegerea unui fisier CPIAAM (versiunea 14.27) -> refuzul, ca text
    const has=await p.evaluate(()=>typeof syncRefuseText==='function');
    if(has){
      await p.evaluate(()=>{const t=syncRefuseText({version:'14.27'},'CPIAAM_Spital.json','other',CFG.lang==='en',false);
        openM(CFG.lang==='en'?'Message shown (browser dialog)':'Mesajul afisat (fereastra browserului)','<div class="ib wrn"><span>'+esc(t)+'</span></div>','<button class="btn bp" onclick="closeM()">OK</button>')});
      await p.waitForTimeout(500);const md2=await p.$('#mdc');if(md2)await md2.screenshot({path:path.join(OUT,'4_refuz_fisier_cpiaam.png')});
    }
    console.log('imagini in '+OUT+(A.errors.length?' | erori de pagina: '+A.errors.join(' / '):''));
  }finally{await A.close()}
})().catch(e=>{console.error(e);process.exit(1)});
