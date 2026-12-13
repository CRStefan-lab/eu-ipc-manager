// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Verifica daca vreun sir `notes:"..."` din CHANGELOG se inchide prematur din cauza unui
// ghilimel neescapat. Rulat inainte de build, prinde greseala fara sa mai treaca prin blocuri.
const fs=require('fs');
const path=process.argv[2]||require('path').join(__dirname,'..','src','js','ajutor.js');
const lines=fs.readFileSync(path,'utf8').split('\n');
const BS='\\';
let probleme=0;
lines.forEach((l,i)=>{
  ['notes:"','summary:"'].forEach(marker=>{
    let k=l.indexOf(marker);
    while(k>=0){
      let j=k+marker.length;
      for(;j<l.length;j++){
        if(l[j]===BS){j++;continue}
        if(l[j]==='"')break;
      }
      const dupa=l.slice(j+1,j+3);
      if(dupa!=='},'&&dupa!=='}'&&dupa!==',n'&&dupa!==',d'&&dupa!==',s'){
        probleme++;
        console.log('linia '+(i+1)+' ['+marker.slice(0,-2)+'] se inchide prematur la offset '+j);
        console.log('   ...'+l.slice(Math.max(0,j-75),j+45)+'...');
      }
      k=l.indexOf(marker,k+1);
    }
  });
});
// 0.25 - build.js taie blocul CHANGELOG la primul `];` de dupa `const CHANGELOG=[`: un `];` in text (ex. „X=['a'];”)
// lasa notele tehnice ale intrarilor de pana acolo in dist/index.html, fara nicio eroare.
{const txt=lines.join('\n'),a=txt.indexOf('const CHANGELOG=['),e=txt.indexOf('];',a),fin=txt.indexOf('\n];',a);
  if(a>=0&&e>=0&&fin>=0&&e<fin){probleme++;console.log('linia '+txt.slice(0,e).split('\n').length+': „];” in text inchide blocul CHANGELOG pentru build.js (notele raman in dist)');console.log('   ...'+txt.slice(Math.max(0,e-75),e+20)+'...')}}
console.log(probleme?('\n'+probleme+' sir(uri) cu ghilimele neescapate'):'Toate sirurile din CHANGELOG sunt inchise corect.');
process.exit(probleme?1:0);
