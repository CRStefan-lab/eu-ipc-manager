// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ===================================================================
//  STILUL PLANULUI ANUAL SI AL DOSARULUI DE PROTOCOALE (Word)
//  Macheta aprobata de user la 23.12.2026 („varianta 3”): titluri fara banda, tabele cu linii orizontale, tabele si figuri numerotate,
//  antet si subsol pe fiecare pagina. planLib({isEN}) strange sectiunile si le da lui build(). Culorile vin din PAL_DOC (palDoc / pal).
//  Textele acestor documente au diacritice (acte tiparite), spre deosebire de textele paginilor.
// ===================================================================

// textul „**asa**” devine ingrosat; spatiul dintre cifra si unitate nu se rupe la capat de rand
function _plNb(s){
  return String(s==null?'':s).replace(/([≥≤]) /g,'$1\u00a0').replace(/(\d) (%|‰|DDD|L|kg)/g,'$1\u00a0$2').replace(/\b(Dr\.|As\.|Ec\.|Ing\.|nr\.|art\.|ob\.|obj\.) /gi,'$1\u00a0');
}

// Graficul unui document: canvasul are marimea de pe hartie, iar Chart.js il mareste singur (devicePixelRatio). Un canvas dublat de mana
// SI devicePixelRatio 2 dadeau text la jumatate din marime (wChartImage pana la 1.3). Pluginul scrie valoarea langa bara.
var PLAN_LABELS={id:'planLabels',afterDatasetsDraw:function(ch,_a,opt){
  if(!opt||!opt.on)return;
  var x=ch.ctx,hz=ch.options.indexAxis==='y';x.save();x.font='bold 11px Arial';x.fillStyle=pal('neutral',true);
  ch.data.datasets.forEach(function(d,i){ch.getDatasetMeta(i).data.forEach(function(b,k){
    var v=d.lbl?d.lbl[k]:(d.data[k]==null?null:(opt.fmt?opt.fmt(d.data[k]):d.data[k]));if(v==null)return;
    if(hz){x.textAlign='left';x.textBaseline='middle';x.fillText(v,b.x+5,b.y)}
    else{x.textAlign='center';x.textBaseline='bottom';x.fillText(v,b.x,b.y-3)}
  })});x.restore();
}};

function planLib(o){
  var isEN=!!(o&&o.isEN),X=window.docx,W=9638,LW=14570,NV=WC.navy,GR=WC.gray,RU=palDoc('rule'),FL=palDoc('neutral-bg');
  var none={style:BorderStyle.NONE,size:0,color:WC.white},hl={style:BorderStyle.SINGLE,size:4,color:RU},nl={style:BorderStyle.SINGLE,size:8,color:NV};
  var R=function(s,p){return wTR(_plNb(s),Object.assign({size:20},p||{}))};
  var rich=function(s,p){return String(s==null?'':s).split('**').map(function(x,i){return x?R(x,Object.assign({},p,i%2?{bold:true}:{})):null}).filter(Boolean)};
  var sum=function(a){return a.reduce(function(x,y){return x+y},0)};
  var secs=[],c=null,nt=0,nf=0,L;
  L={X:X,W:W,LW:LW,R:R,rich:rich,isEN:isEN,
    // o sectiune noua: {name: titlul din antet, cover, land: pagina orizontala}
    sec:function(p){c=[];secs.push(Object.assign({children:c},p))},
    add:function(x){c.push(x)},
    P:function(s,p){p=p||{};c.push(new Paragraph({children:rich(s,{size:p.size||20,color:p.color}),alignment:p.align,keepNext:!!p.keep,keepLines:true,spacing:{before:p.before||0,after:p.after==null?120:p.after,line:264}}))},
    sp:function(h){c.push(new Paragraph({children:[],spacing:{before:0,after:0,line:h||120,lineRule:'exact'}}))},
    H1:function(s,id){var run=[R(s,{bold:true,size:30,color:NV})];
      c.push(new Paragraph({heading:X.HeadingLevel.HEADING_1,keepNext:true,spacing:{before:c.length?360:0,after:140},border:{bottom:{style:BorderStyle.SINGLE,size:8,color:NV,space:5}},children:id?[new X.Bookmark({id:id,children:run})]:run}))},
    H2:function(s){c.push(new Paragraph({heading:X.HeadingLevel.HEADING_2,keepNext:true,spacing:{before:240,after:90},children:[R(s,{bold:true,size:23,color:NV})]}))},
    B:function(s){c.push(new Paragraph({bullet:{level:0},keepLines:true,spacing:{before:0,after:70,line:259},indent:{left:340,hanging:240},children:rich(s,{size:20})}))},
    // randul de sub titlul unei anexe: ce riscuri, obiective si activitati serveste
    lead:function(s){c.push(new Paragraph({spacing:{before:0,after:140},border:{left:{style:BorderStyle.SINGLE,size:18,color:palDoc('neutral'),space:8}},indent:{left:120},children:rich(s,{size:18})}))},
    note:function(s){c.push(new Paragraph({children:rich(s,{size:16,color:GR}),keepLines:true,spacing:{before:70,after:160}}))},
    cap:function(s){nt++;c.push(new Paragraph({keepNext:true,spacing:{before:160,after:70},children:[R((isEN?'Table ':'Tabelul ')+nt+'. ',{bold:true,size:18,color:NV}),R(s,{size:18,color:GR})]}));return nt},
    fig:function(s){nf++;c.push(new Paragraph({keepLines:true,alignment:AlignmentType.CENTER,spacing:{before:40,after:180},children:[R((isEN?'Figure ':'Figura ')+nf+'. ',{bold:true,size:18,color:NV}),R(s,{size:18,color:GR})]}));return nf},
    link:function(id,s){return new X.InternalHyperlink({anchor:id,children:[R(s,{size:19})]})},
    // celula: text sau {s: text ori lista de randuri, b: ingrosat, f: rol de fundal, c: rol de culoare, a: 'c' | 'r' | 'l', sp: coloane unite}
    cell:function(x,w,al,p){p=p||{};
      var q=(x&&typeof x==='object')?x:{s:x},a=q.a||al||'l',lines=Array.isArray(q.s)?q.s:[q.s==null?'':q.s],fill=q.f?palDoc(q.f):p.fill;
      return new TableCell({width:{size:w,type:WidthType.DXA},columnSpan:q.sp,verticalAlign:VerticalAlign.CENTER,margins:{top:p.pad||50,bottom:p.pad||50,left:80,right:80},
        borders:p.grid?{top:hl,bottom:hl,left:hl,right:hl}:{top:p.t||none,bottom:p.bt||hl,left:none,right:none},
        shading:fill?{type:ShadingType.CLEAR,fill:fill}:undefined,
        children:lines.map(function(l){return new Paragraph({keepNext:!!p.keep,alignment:a==='c'?AlignmentType.CENTER:a==='r'?AlignmentType.RIGHT:AlignmentType.LEFT,spacing:{before:0,after:0,line:240},
          children:rich(l,{size:p.size||17,bold:q.b||p.b,color:q.c?palDoc(q.c):p.color})})})})},
    // T(latimi, antet sau null, randuri, alinierea coloanelor 'llrc', {keep, grid, pad, size, h, tight}); un rand care e text = rand de grup
    T:function(ws,h,rows,al,p){p=p||{};al=al||'';
      var tot=sum(ws),n=rows.length,rr=[];
      if(h)rr.push(new TableRow({tableHeader:true,cantSplit:true,children:h.map(function(x,i){return L.cell(x,ws[i],al[i],{b:true,color:NV,fill:FL,t:nl,bt:nl,keep:true,size:p.size,grid:p.grid})})}));
      rows.forEach(function(r,k){
        var kp=p.keep?k<n-1:(k<1||k===n-2);
        if(typeof r==='string'){rr.push(new TableRow({cantSplit:true,children:[L.cell({s:r,b:true,c:'neutral',sp:ws.length},tot,'l',{keep:true,fill:palDoc('nodata-bg'),size:p.size,pad:60,grid:p.grid})]}));return}
        var i0=0;
        rr.push(new TableRow({cantSplit:true,height:p.h?{value:p.h,rule:X.HeightRule.ATLEAST}:undefined,children:r.map(function(x){
          var s=(x&&x.sp)||1,w=sum(ws.slice(i0,i0+s)),a=al[i0];i0+=s;return L.cell(x,w,a,{keep:kp,grid:p.grid,size:p.size,pad:p.pad})})}))});
      c.push(new Table({width:{size:tot,type:WidthType.DXA},columnWidths:ws,layout:X.TableLayoutType.FIXED,rows:rr}));
      if(!p.tight)L.sp(140)},
    // tabel mic, pus intr-o celula a lui row()
    mini:function(ws,rows,p){p=p||{};
      return new Table({width:{size:sum(ws),type:WidthType.DXA},columnWidths:ws,layout:X.TableLayoutType.FIXED,rows:rows.map(function(r,k){
        return new TableRow({cantSplit:true,height:p.h&&k?{value:p.h,rule:X.HeightRule.ATLEAST}:undefined,children:r.map(function(x,i){return L.cell(x,ws[i],null,Object.assign({keep:true,fill:k===0?FL:undefined},p))})})})})},
    // casete alaturate, fara chenar (cifre mari, grafice doua cate doua); cells = liste de paragrafe sau {role, k: lista}
    row:function(cells,ws,p){p=p||{};
      c.push(new Table({width:{size:sum(ws),type:WidthType.DXA},columnWidths:ws,layout:X.TableLayoutType.FIXED,rows:[new TableRow({cantSplit:true,children:cells.map(function(ch,i){
        return new TableCell({width:{size:ws[i],type:WidthType.DXA},margins:p.m||{top:90,bottom:90,left:130,right:130},verticalAlign:VerticalAlign.TOP,
          borders:{top:p.top?{style:BorderStyle.SINGLE,size:12,color:palDoc(ch.role||'neutral')}:none,bottom:none,left:none,right:none},
          shading:p.fill&&ch.k?{type:ShadingType.CLEAR,fill:palDoc('nodata-bg')}:undefined,children:ch.k||ch})})})]}))},
    // [{l: eticheta, v: cifra, t: tinta, role: dunga de sus, ink: culoarea tintei}]
    // trei randuri (eticheta, cifra, tinta), ca cifrele sa stea pe aceeasi linie si cand o eticheta are doua randuri
    kpi:function(list){var g=120,w=Math.floor((W-g*(list.length-1))/list.length),ws=[];
      list.forEach(function(k,i){if(i)ws.push(g);ws.push(w)});
      var line=function(n,f){return new TableRow({cantSplit:true,children:[].concat.apply([],list.map(function(k,i){
        var gap=new TableCell({width:{size:g,type:WidthType.DXA},borders:{top:none,bottom:none,left:none,right:none},children:[new Paragraph({children:[]})]});
        var c1=new TableCell({width:{size:w,type:WidthType.DXA},margins:{top:n?10:90,bottom:n===2?90:10,left:130,right:100},borders:{top:n?none:{style:BorderStyle.SINGLE,size:12,color:palDoc(k.role||'neutral')},bottom:none,left:none,right:none},
          shading:{type:ShadingType.CLEAR,fill:palDoc('nodata-bg')},children:[new Paragraph({keepNext:n<2,spacing:{after:0},children:[f(k)]})]});return i?[gap,c1]:[c1]}))})};
      c.push(new Table({width:{size:sum(ws),type:WidthType.DXA},columnWidths:ws,layout:X.TableLayoutType.FIXED,rows:[line(0,function(k){return R(k.l,{size:16,color:GR})}),line(1,function(k){return R(k.v,{size:36,bold:true,color:NV})}),
        line(2,function(k){return R(k.t,{size:16,color:palDoc(k.ink||'chart-text'),bold:!!k.ink})})]}));L.sp(60)},
    // rubricile de semnat: [[calitatea, numele]]
    sign:function(rows){L.T([3000,3638,1500,1500],['',isEN?'Name and position':'Nume și funcție',isEN?'Date':'Data',isEN?'Signature':'Semnătura'],rows.map(function(r){return [{s:r[0],b:true},r[1]||'','','']}),'llll',{h:480,keep:true})},
    // graficul ca paragraf; type 'bar' | 'horizontalBar'; p = {width, height, unit, count, fmt, max, chartOptions}. Fara Chart.js: o fraza, documentul iese oricum.
    chart:async function(type,data,p){
      var w=p.width,h=p.height,hz=type==='horizontalBar',c0,b0,cv=null;
      try{
        if(typeof Chart==='undefined')throw new Error('Chart.js');
        cv=document.createElement('canvas');cv.width=w;cv.height=h;
        c0=Chart.defaults.color;b0=Chart.defaults.borderColor;palChartDefaults(true);
        var co=p.chartOptions||{},sc=Object.assign({},co.scales),vk=hz?'x':'y',ck=hz?'y':'x',tk={font:{size:11.5},color:pal('chart-text',true)};
        sc[vk]=Object.assign({beginAtZero:true},p.max?{suggestedMax:p.max}:{},sc[vk]);sc[vk].ticks=Object.assign({},tk,p.count?{precision:0}:{},sc[vk].ticks);
        sc[ck]=Object.assign({grid:{display:false}},sc[ck]);sc[ck].ticks=Object.assign({},tk,sc[ck].ticks);
        if(p.unit)sc[vk].title={display:true,text:p.unit,font:{size:11.5}};
        var op=Object.assign({responsive:false,animation:false,devicePixelRatio:3,maintainAspectRatio:false},co,{scales:sc,plugins:Object.assign({planLabels:{on:true,fmt:p.fmt},title:{display:false},
          legend:{display:data.datasets.length>1,position:'top',align:'start',labels:{font:{size:12},boxWidth:12,boxHeight:12}}},co.plugins)});
        if(hz)op.indexAxis='y';
        var ch=new Chart(cv,{type:'bar',data:data,options:op,plugins:[PLAN_LABELS,W_CHART_PAPER]});
        await new Promise(function(r){setTimeout(r,60)});
        var bin=atob(cv.toDataURL('image/png').split(',')[1]),by=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)by[i]=bin.charCodeAt(i);
        ch.destroy();
        return new Paragraph({keepNext:true,alignment:AlignmentType.CENTER,spacing:{before:100,after:40},children:[new X.ImageRun({data:by,transformation:{width:w,height:h}})]});
      }catch(e){
        console.warn('plan chart:',e);
        return new Paragraph({keepNext:true,alignment:AlignmentType.CENTER,children:[R(isEN?'(chart unavailable)':'(grafic indisponibil)',{size:16,color:GR,italics:true})]});
      }finally{if(cv&&cv.remove)cv.remove();if(c0!==undefined){Chart.defaults.color=c0;Chart.defaults.borderColor=b0}}
    },
    build:function(p){
      var g={size:16,color:GR};
      return new Document({creator:COUNTRY.app.name,title:p.title,
        styles:{default:{document:{run:{font:'Arial',size:20}},heading1:{run:{font:'Arial',size:30,bold:true}},heading2:{run:{font:'Arial',size:23,bold:true}}},
          paragraphStyles:[{id:'Foot',name:'Foot',basedOn:'Normal',run:{font:'Arial',size:16,color:GR}}]},
        sections:secs.map(function(s){
          var tb=[{type:X.TabStopType.RIGHT,position:s.land?LW:W}],num=function(x){return new TextRun({children:[x],font:'Arial',size:16,color:GR})};
          return {properties:{type:X.SectionType.NEXT_PAGE,page:{size:s.land?{width:11906,height:16838,orientation:X.PageOrientation.LANDSCAPE}:{width:11906,height:16838},margin:{top:s.cover?1134:1360,right:1134,bottom:1100,left:1134,header:620,footer:520}}},
            headers:{default:new Header({children:[s.cover?new Paragraph({children:[]}):new Paragraph({tabStops:tb,spacing:{after:0},border:{bottom:{style:BorderStyle.SINGLE,size:4,color:RU,space:5}},children:[R(CFG.hospital_name||'',g),R('\t'+s.name,{size:16,bold:true,color:NV})]})]})},
            footers:{default:new Footer({children:[s.cover?new Paragraph({children:[]}):new Paragraph({style:'Foot',tabStops:tb,border:{top:{style:BorderStyle.SINGLE,size:4,color:RU,space:5}},children:[R(p.foot+(isEN?'\tPage ':'\tPagina '),g),num(PageNumber.CURRENT),R(isEN?' of ':' din ',g),num(PageNumber.TOTAL_PAGES)]})]})},
            children:s.children}})});
    }
  };
  return L;
}
