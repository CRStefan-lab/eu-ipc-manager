// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// boot(distDir, port, demo) -> {b, ctx, p, srv, errors, dialogs, close}: o pagina a aplicatiei cu datele demo incarcate prin wizard,
// bibliotecile CDN servite local (aceeasi incarcare ca ../capture.js). Folosit de sync2.js.
const http=require('http'),fs=require('fs'),path=require('path');
const EUT=path.join(__dirname,'..');
// G4-b (3): Playwright se cere abia in boot(), nu la incarcarea fisierului. Suita citeste functii pure din uneltele care il folosesc
// (dlg_mouse.pageErrVerdict), iar runner-ul GitHub al instantaneului public nu are Playwright: cerut la incarcare, oprea suita (repetitia, 10.12.2026).
function _chromium(){try{return require(path.join(EUT,'node_modules','playwright')).chromium}catch(e){return require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright').chromium}}
const NM=path.join(EUT,'node_modules');
const CDN={'Chart.js/4.4.1/chart.umd.min.js':'chart.js/dist/chart.umd.js','chartjs-plugin-annotation.min.js':'chartjs-plugin-annotation/dist/chartjs-plugin-annotation.min.js','FileSaver.min.js':'file-saver/dist/FileSaver.min.js','docx@8.5.0/build/index.umd.js':'docx/build/index.umd.js','xlsx.full.min.js':'xlsx/dist/xlsx.full.min.js'};
// J8b / K3: al patrulea parametru optional {deviceScaleFactor} (imaginile pentru oameni, la scara 2); fara el, ca pana acum
module.exports=async function boot(distDir,port,demo,opts){
  const dir=path.resolve(distDir);
  const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const f=path.join(dir,u);
    if(!f.startsWith(dir)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
    r.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html;charset=utf-8':f.endsWith('.js')?'text/javascript':'application/octet-stream'});
    let body=fs.readFileSync(f);if(f.endsWith('.html'))body=body.toString('utf8').replace(/ integrity="[^"]+"/g,'');r.end(body)}).listen(+port);
  const b=await _chromium().launch();
  const ctx=await b.newContext(Object.assign({viewport:{width:1400,height:900},locale:'ro-RO',timezoneId:'Europe/Bucharest'},opts&&opts.deviceScaleFactor?{deviceScaleFactor:opts.deviceScaleFactor}:{}));
  await ctx.route(/^https:\/\/(cdnjs\.cloudflare\.com|unpkg\.com|cdn\.sheetjs\.com)\//,route=>{const u=route.request().url();const k=Object.keys(CDN).find(k=>u.endsWith(k));if(!k)return route.abort();route.fulfill({status:200,contentType:'text/javascript',body:fs.readFileSync(path.join(NM,CDN[k]))})});
  await ctx.route(/^https:\/\/(generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.openai\.com)\//,route=>route.abort());
  await ctx.addInitScript(()=>{try{delete window.showOpenFilePicker;delete window.showSaveFilePicker}catch(e){}window.showOpenFilePicker=undefined});
  const p=await ctx.newPage();const errors=[],dialogs=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>{dialogs.push(d.type()+': '+d.message());d.type()==='prompt'?d.accept(d.defaultValue()):d.accept()});
  await p.goto(`http://localhost:${port}/`);await p.waitForTimeout(2500);
  const fc=p.waitForEvent('filechooser');await p.evaluate(()=>{wizSkipImport()});await (await fc).setFiles(demo);
  await p.waitForLoadState('load');await p.waitForTimeout(1500);
  await p.waitForFunction(()=>typeof nav==='function'&&document.getElementById('app-mn')&&document.getElementById('app-mn').style.display!=='none',null,{timeout:20000});
  await p.waitForTimeout(1200);
  // 1.3: mesajele cu drum (showGoNotice, ui.js) sunt o fereastra a aplicatiei, nu un alert(): intra in aceeasi lista, ca „notice: ...”
  await p.exposeFunction('__noticeLog',t=>{dialogs.push('notice: '+t)});
  await p.evaluate(()=>{if(typeof showGoNotice!=='function')return;const f=showGoNotice;window.showGoNotice=function(o){window.__noticeLog(o.text||'');return f.apply(this,arguments)}});
  return {b,ctx,p,srv,errors,dialogs,close:async()=>{await b.close();srv.close()}};
};
