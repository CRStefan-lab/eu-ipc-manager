// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════
// CPIAAM — Formate de import laborator: .docx si rezultat narativ
// ═════════════════════════════════════════════════════════════
// Portat din motorul propriu al userului (Motor_XDR_PDR_Cauris_LOCAL, v6.0), care citea si Word,
// si fisiere tabelare in care rezultatul e text liber intr-o coloana. Aplicatia stia doar tabelar
// (o linie per antibiotic) si registrul LIS in HTML.
//
// DE CE SE FAC AMANDOUA, desi nu stim daca vreun laborator trimite exact asa: userul a spus-o
// direct — „nu am de unde sa stiu toate laboratoarele care lucreaza cu aplicatia mea, mai ales
// daca o fac la nivel mondial in timp". Aplicatia se distribuie unor spitale necunoscute, deci
// aici „ca sa fie" e justificat: un format lipsa nu se manifesta ca eroare, ci ca un utilizator
// care renunta in tacere.
//
// Nimic din fisierul asta nu are nevoie de vreo biblioteca: .docx se dezarhiveaza cu
// DecompressionStream, nativ in Chrome si Edge.

// ═══ 1. CITIREA UNUI .DOCX ═══
// Un .docx e o arhiva ZIP; ne trebuie doar `word/document.xml`. Se citeste directorul central
// (End Of Central Directory), apoi fiecare intrare.
async function _lfDezarhiveaza(buf){
  const dv=new DataView(buf),u8=new Uint8Array(buf),n=buf.byteLength;
  let eocd=-1;
  for(let i=n-22;i>=Math.max(0,n-66000);i--){if(dv.getUint32(i,true)===0x06054b50){eocd=i;break}}
  if(eocd===-1)throw new Error('Arhiva ZIP invalida (lipseste EOCD)');
  const nrIntrari=dv.getUint16(eocd+10,true);
  let off=dv.getUint32(eocd+16,true);
  const fisiere=new Map();
  for(let i=0;i<nrIntrari;i++){
    if(dv.getUint32(off,true)!==0x02014b50)break;
    const metoda=dv.getUint16(off+10,true);
    const dimComp=dv.getUint32(off+20,true);
    const lenNume=dv.getUint16(off+28,true);
    const lenExtra=dv.getUint16(off+30,true);
    const lenCom=dv.getUint16(off+32,true);
    const offLocal=dv.getUint32(off+42,true);
    const nume=new TextDecoder().decode(u8.subarray(off+46,off+46+lenNume));
    // Antetul LOCAL are propriile lungimi pentru nume si extra — nu se pot refolosi cele de sus.
    const lnNume=dv.getUint16(offLocal+26,true);
    const lnExtra=dv.getUint16(offLocal+28,true);
    const start=offLocal+30+lnNume+lnExtra;
    fisiere.set(nume,{metoda:metoda,date:u8.subarray(start,start+dimComp)});
    off+=46+lenNume+lenExtra+lenCom;
  }
  return fisiere;
}
async function _lfInflate(intrare){
  if(!intrare)return null;
  if(intrare.metoda===0)return intrare.date;// stocat necomprimat
  if(typeof DecompressionStream==='undefined')throw new Error('NO_DECOMPRESSION');
  const ds=new DecompressionStream('deflate-raw');
  const stream=new Blob([intrare.date]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
// Intoarce o MATRICE (randuri x coloane), la fel ca o foaie de calcul, ca sa poata fi procesata
// pe acelasi drum ca restul formatelor. Tabelele devin randuri de celule; paragrafele devin
// randuri cu o singura celula.
async function labReadDocx(buf){
  const fisiere=await _lfDezarhiveaza(buf);
  let intrare=fisiere.get('word/document.xml');
  if(!intrare){
    for(const kv of fisiere){if(/^word\/document\d*\.xml$/.test(kv[0])){intrare=kv[1];break}}
  }
  if(!intrare)throw new Error('Fisierul .docx nu contine word/document.xml');
  const xml=new TextDecoder('utf-8').decode(await _lfInflate(intrare));
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.querySelector('parsererror'))throw new Error('XML invalid in .docx');
  const NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const body=doc.getElementsByTagNameNS(NS,'body')[0];
  if(!body)throw new Error('Documentul .docx nu are corp (body)');
  const textDin=function(el){
    let s='';
    const t=el.getElementsByTagNameNS(NS,'t');
    for(let i=0;i<t.length;i++)s+=t[i].textContent;
    if(el.getElementsByTagNameNS(NS,'tab').length)s=s.replace(/\s+/g,' ');
    return s.trim();
  };
  const matrice=[];
  const copii=Array.prototype.slice.call(body.childNodes);
  for(let i=0;i<copii.length;i++){
    const nod=copii[i];
    if(nod.nodeType!==1)continue;
    if(nod.localName==='tbl'){
      const randuri=nod.getElementsByTagNameNS(NS,'tr');
      for(let j=0;j<randuri.length;j++){
        // Doar celulele de nivel 1 — altfel un tabel imbricat s-ar numara de doua ori.
        const celule=Array.prototype.slice.call(randuri[j].childNodes)
          .filter(function(c){return c.nodeType===1&&c.localName==='tc'});
        matrice.push(celule.map(textDin));
      }
    }else if(nod.localName==='p'){
      matrice.push([textDin(nod)]);
    }
  }
  return matrice;
}
// Matrice -> text cu TAB, ca sa intre pe acelasi drum ca fisierele tabelare.
// TAB, nu „;": previzualizarea imparte randul cu split() simplu, deci un „;" dintr-o celula ar
// deplasa toate coloanele de dupa el. Tabul nu apare in continutul celulelor.
function labMatrixToTSV(matrice){
  return (matrice||[]).filter(function(r){return r&&r.some(function(c){return String(c||'').trim()})})
    .map(function(r){return r.map(function(c){return String(c==null?'':c).replace(/[\t\r\n]+/g,' ')}).join('\t')})
    .join('\n');
}

// ═══ 2. REZULTAT NARATIV — text liber intr-o coloana ═══
// Multe programe de laborator nu dau un tabel cu o linie per antibiotic, ci o singura celula de
// text: „Urocultura/Identificare bacteriana = Escherichia coli; Urocultura/Antibiograma sensibil =
// Meropenem, Colistin; Urocultura/Antibiograma rezistent = Ampicilina, Ciprofloxacina".
// Sau, la alte laboratoare: „Sensibil = ... , ,Rezistent = ...".
// Parserul de mai jos le acopera pe amandoua, exact ca in motorul userului.
function _lfNorm(s){
  if(s===null||s===undefined)return '';
  return String(s).toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g,'')
    .replace(/[ţț]/g,'t').replace(/[şș]/g,'s')
    .replace(/[^a-z0-9]+/g,' ').trim();
}
function _lfSIR(v){
  if(typeof micSIR==='function')return micSIR(v);
  const s=_lfNorm(v);if(!s)return null;
  if(/expunere crescuta|increased exposure/.test(s))return 'I';
  if(/^(i|int|intermediar)/.test(s))return 'I';
  if(/^(r|rez|resist)/.test(s))return 'R';
  if(/^(s|sen|suscept)/.test(s))return 'S';
  return null;
}
// Denumirile de organisme cautate in textul liber. Cea mai LUNGA potrivire castiga, ca
// „klebsiella pneumoniae" sa nu fie redusa la „klebsiella".
const LF_ORGANISME=['escherichia coli','e coli','klebsiella pneumoniae','klebsiella oxytoca','klebsiella',
 'enterobacter cloacae','enterobacter aerogenes','enterobacter','proteus mirabilis','proteus vulgaris','proteus',
 'serratia marcescens','serratia','citrobacter freundii','citrobacter','morganella morganii','morganella',
 'providencia','salmonella','shigella','hafnia','raoultella','pantoea',
 'staphylococcus aureus','stafilococ auriu','s aureus',
 'staphylococcus epidermidis','staphylococcus haemolyticus','staphylococcus saprophyticus',
 'staphylococcus hominis',
 // v13.94 (G-32b) - stafilococii coagulazo-negativi, asa cum ii scrie LIS-ul („Stafilococ
 // coagulazo-negativ - prezent"); inainte se reduceau la „Stafilococ", nerecunoscut de grupari.
 'stafilococ coagulazo-negativ','stafilococ coagulazo negativ','stafilococi coagulazo-negativi','stafilococi coagulazo negativi',
 'staphylococcus coagulazo-negativ','staphylococcus coagulazo negativ','staphylococcus coagulase-negative','staphylococcus coagulase negative',
 // v0.17 - forma englezeasca obisnuita (textul e normalizat, deci fara cratima)
 'coagulase negative staphylococci','coagulase negative staphylococcus',
 'staphylococcus','stafilococ',
 'enterococcus faecalis','enterococcus faecium','enterococcus','enterococ',
 'pseudomonas aeruginosa','pseudomonas','acinetobacter baumannii','acinetobacter',
 'streptococcus agalactiae','streptococcus pyogenes','streptococcus pneumoniae','streptococcus','streptococ',
 'candidozyma auris','candida auris','candida albicans','candida glabrata','candida parapsilosis',
 'candida tropicalis','candida krusei','candida',
 'haemophilus influenzae','haemophilus','moraxella catarrhalis','moraxella',
 'stenotrophomonas maltophilia','stenotrophomonas','burkholderia cepacia','burkholderia',
 'clostridioides difficile','clostridium difficile'];
// Rezultate care NU sunt izolate. Fara ele, „fara crestere" ar fi luat drept text de analizat.
// „flora polimorfa (posibil contaminare)" apare in fisierul real al userului si NU e un izolat —
// e o proba de repetat. Nu contine oricum un nume de specie, deci nu ar fi produs un izolat, dar
// e mai bine numarata explicit ca proba fara crestere decat lasata sa cada din intamplare.
// v13.94 (G-32b) - „negativ" NU inseamna proba negativa cand e din „coagulazo-negativ": stafilococii
// coagulazo-negativi (formulare reala din LIS-ul userului) erau numarati ca „fara crestere".
// v0.17 - si formularile englezesti ale unui buletin fara crestere (no growth, normal flora, CFU)
const LF_RE_FARA_CRESTERE=/(lipsa proba|proba nu|steril|absent|(?<!coagulaz[oa][- ]?)(?<!coagulase[- ]?)negativ|fara crestere|flora normal|flora polimorf|1000\s*ufc|<\s*1000|nu s a izolat|nu se izoleaza|cultura negativ|no growth|no bacterial growth|normal flora|mixed flora|1000\s*cfu)/i;
function _lfGasesteOrganism(text){
  const t=_lfNorm(text);
  let gasit=null,lung=-1;
  for(let i=0;i<LF_ORGANISME.length;i++){
    const o=LF_ORGANISME[i];
    if(t.indexOf(o)!==-1&&o.length>lung){gasit=o;lung=o.length}
  }
  if(!gasit)return null;
  return gasit.replace(/\b\w/g,function(c){return c.toUpperCase()});
}
// Unele laboratoare listeaza TOTI germenii cautati, marcati Prezent/Absent:
//   „Absent Pseudomonas aeruginosa, Prezent Staphylococcus aureus"
// Fara verificarea asta s-ar raporta un germen ABSENT ca izolat.
function _lfOrganismPrezent(s){
  if(!s)return null;
  if(/\b(prezent|absent|pozitiv|negativ|present|positive)\b|(?<!coagulase[- ])\bnegative\b/i.test(s)){
    // v13.94 (G-32b) - dialectul „Escherichia coli-prezent" / „X - prezent" (cuvantul la SFARSIT): inainte
    // se cerea „prezent" la inceputul segmentului si germenul se pierdea.
    const suf=String(s).match(/^(.+?)[\s-]+(prezent|pozitiv|present|positive)\s*$/i);
    if(suf){const o2=_lfGasesteOrganism(suf[1]);if(o2)return o2}
    // v0.17 - si „X prezent, Y absent” (cuvantul la sfarsitul FIECARUI segment): inainte se verifica doar pe tot textul
    const seg=String(s).split(/[,;]/).filter(function(x){return /^\s*(prezent|pozitiv|present|positive)\b/i.test(x)||/[\s-](prezent|pozitiv|present|positive)\s*$/i.test(x)});
    for(let i=0;i<seg.length;i++){
      const o=_lfGasesteOrganism(seg[i].replace(/^\s*(prezent|pozitiv|present|positive)\s*/i,'').replace(/[\s-]+(prezent|pozitiv|present|positive)\s*$/i,''));
      if(o)return o;
    }
    return null;// toti germenii cautati sunt absenti
  }
  return _lfGasesteOrganism(s);
}
// Marcheaza inceputul unei analize noi lipite de lista de antibiotice (apare cand lipseste „;").
// v0.17 - plus cuvintele englezesti (urine/blood/stool culture, swab, sputum, antibiogram, CFU/ml)
const LF_RE_STOP_AB=/(urocultur|hemocultur|coprocultur|exsudat|secretie|sputa|aspirat|lichid|examen microscopic|identificare bacteriana|identificare fungica|antibiograma|cultura|ufc\/ml|urine culture|blood culture|stool culture|wound swab|throat swab|nasal swab|culture|swab|sputum|antibiogram|susceptibility testing|cfu\/ml)/i;
function _lfSpargeAB(s){
  if(!s)return [];
  const out=[];
  const bucati=String(s).replace(/\([^)]*\)/g,' ').split(/[,;\n\r]+/)
    .map(function(x){return x.replace(/\s+/g,' ').trim()});
  for(let i=0;i<bucati.length;i++){
    const b=bucati[i];
    if(!b)continue;
    const m=b.match(LF_RE_STOP_AB);
    if(m){
      const cap=b.slice(0,m.index).replace(/[\s\/:=-]+$/,'').trim();
      if(cap.length>=3&&/[a-zA-Z]/.test(cap))out.push(cap);
      break;// restul apartine analizei urmatoare
    }
    if(b.length>=3&&/[a-zA-Zăâîșț]/.test(b))out.push(b);
  }
  return out;
}
// Gramatica B: „Sensibil = ... , ,Rezistent = ...". Fiecare antibiotic poate fi urmat de un bloc
// „Obs. rezultat: <text liber>" care contine ALTE denumiri („a se evita cefotaxim") — acelea nu
// sunt rezultate testate si nu trebuie numarate.
function _lfExtrageAB_B(s){
  if(!s)return [];
  const out=[];
  String(s).split(/,(?=\s*[^,:]{2,40}\s*:\s*Obs)/i).forEach(function(part){
    const m=part.match(/^\s*([^:]{2,40}?)\s*:\s*Obs/i);
    if(m){out.push(m[1].trim());return}
    part.split(/,/).forEach(function(tok){
      const t=tok.replace(/\([^)]*\)/g,' ').replace(/\s+/g,' ').trim();
      if(!t||t.length<3||t.length>45)return;
      if(t.indexOf(':')!==-1)return;
      if(/obs|observatii|rezultat|mentionam|comentarii|metoda|standard|prezent|absent/i.test(t))return;
      out.push(t);
    });
  });
  return out;
}
function _lfCurataProba(s){
  return String(s||'').replace(/\([^)]*\)/g,' ')
    .replace(/\b(identificare|antibiograma|examen microscopic|cultura|antibiogr)\b/gi,' ')
    .replace(/[^\wăâîșț ]/g,' ').replace(/\s+/g,' ').trim()||'';
}
function _lfEsteGramaticaB(text){
  // v0.17 - si cuvintele englezesti (susceptible / sensitive / resistant / intermediate, antibiogram)
  if(/antibiogram\w*\s+[a-z ]*(sensibil|rezistent|susceptible|sensitive|resistant)/i.test(text))return false;
  if(/(^|[,;])\s*(sensibil|rezistent|intermediar|susceptible|sensitive|resistant|intermediate)[^=,;]{0,32}=/i.test(text))return true;
  return /\b(prezent|absent)\b/i.test(text)&&text.indexOf('=')!==-1;
}
function _lfParseB(text){
  const blocuri=String(text).split(/,\s*,|;\s*;/);
  let organism=null,proba='';
  const rez=[];
  blocuri.forEach(function(bl,idx){
    const iEg=bl.indexOf('=');
    const etich=_lfNorm(iEg===-1?bl:bl.slice(0,iEg));
    const cont=iEg===-1?'':bl.slice(iEg+1);
    if(idx===0&&iEg!==-1){
      const m=bl.slice(0,iEg).match(/^\s*([^:]{3,80})\s*:/);
      proba=_lfCurataProba(m?m[1]:bl.slice(0,iEg));
    }
    const adauga=function(sir){_lfExtrageAB_B(cont).forEach(function(ab){rez.push({antibiotic:ab,sir:sir})})};
    if(/sensibil|susceptible|sensitive/.test(etich)&&/expunere crescuta|increased exposure/.test(etich))adauga('I');
    else if(/rezistent|resistant/.test(etich))adauga('R');
    else if(/intermediar|intermediate/.test(etich))adauga('I');
    else if(/sensibil|susceptible|sensitive/.test(etich))adauga('S');
    else if(/comentarii|observatii|metoda|standard/.test(etich))return;
    else if(!organism)organism=_lfOrganismPrezent(cont||bl);
  });
  if(!organism&&rez.length)organism=_lfOrganismPrezent(text);
  return (organism||rez.length)?[{proba:proba,organism:organism,rez:rez}]:[];
}
// Parseaza textul complet al rezultatelor unei cereri.
// Intoarce [{proba, organism, rez:[{antibiotic,sir}]}].
function labNarrativeParse(txt){
  if(!txt)return [];
  const text=String(txt).replace(/ /g,' ');
  if(_lfEsteGramaticaB(text))return _lfParseB(text);

  // SEGMENTAREA. Textul e o insiruire de campuri „<prefix> = <valoare>" despartite prin „;".
  // PROBLEMA, gasita pe fisierul real al userului: acelasi laborator separa si ANTIBIOTICELE tot
  // cu „;" — „Antibiograma sensibil = Norfloxacină;Ciprofloxacină;Gentamicină;...". Spart naiv pe
  // „;", din sase antibiotice se pastra UNUL: primul ramanea lipit de „= ", iar restul deveneau
  // segmente proprii, fara „=", pe care bucla le trata ca segmente de identificare si le arunca.
  // Antibiograma se pierdea aproape integral, tacut — exact tiparul care schimba un procent de
  // rezistenta fara nicio eroare.
  // REGULA: o bucata incepe un camp NOU doar daca are „=". Cele fara „=" sunt continuarea listei
  // precedente si se lipesc inapoi de ea, cu virgula, ca `_lfSpargeAB` sa le poata separa.
  const brute=text.split(/;/);
  const segmente=[];
  brute.forEach(function(b){
    if(!segmente.length||b.indexOf('=')>=0)segmente.push(b);
    else segmente[segmente.length-1]+=','+b;
  });
  const probe=new Map();
  const iaProba=function(seg){
    let m=seg.match(/^\s*([^=]*?)\s*Antibiograma/i);
    if(m)return m[1].trim();
    m=seg.match(/^\s*([^/=:]+?)\s*[/:]/);
    if(m)return m[1].trim();
    m=seg.match(/^\s*([^=]{2,60}?)\s*=/);
    return m?m[1].trim():'';
  };
  const getProba=function(nume){
    const k=_lfNorm(nume).replace(/examen microscopic.*/,'').trim()||'_';
    if(!probe.has(k))probe.set(k,{proba:nume,organism:null,rez:[]});
    return probe.get(k);
  };
  for(let i=0;i<segmente.length;i++){
    const seg=segmente[i];
    if(!seg.trim())continue;
    const dupaEgal=seg.indexOf('=')>=0?seg.slice(seg.indexOf('=')+1):'';
    const p=getProba(iaProba(seg));
    if(/antibiogram\w*\s*[a-z ]*(sensibil|susceptible|sensitive)/i.test(seg)){
      _lfSpargeAB(dupaEgal).forEach(function(ab){p.rez.push({antibiotic:ab,sir:'S'})});
    }else if(/antibiogram\w*\s*[a-z ]*(rezistent|resistant)/i.test(seg)){
      _lfSpargeAB(dupaEgal).forEach(function(ab){p.rez.push({antibiotic:ab,sir:'R'})});
    }else if(/antibiogram\w*\s*[a-z ]*(intermediar|intermediate)/i.test(seg)){
      _lfSpargeAB(dupaEgal).forEach(function(ab){p.rez.push({antibiotic:ab,sir:'I'})});
    }else if(!LF_RE_FARA_CRESTERE.test(dupaEgal||seg)){
      const org=_lfOrganismPrezent(dupaEgal||seg);
      if(org&&!p.organism)p.organism=org;
    }
  }
  const out=[];
  probe.forEach(function(p){
    // O proba cu antibiograma dar fara germen identificat: se cauta germenul in tot textul.
    if(!p.organism&&p.rez.length)p.organism=_lfOrganismPrezent(text);
    if(p.organism||p.rez.length)out.push(p);
  });
  // Al treilea dialect, cu DOUA PUNCTE in loc de „=": „Identificare: Escherichia coli-prezent
  // Sensibil la: Meropenem, Colistin Rezistent la: Ampicilina". Asa scrie registrul LIS, care pana
  // acum avea drum separat. Se incearca numai daca parsarea de mai sus nu a scos niciun antibiotic
  // — altfel ar dubla rezultatele deja gasite.
  const areRez=out.some(function(p){return p.rez&&p.rez.length});
  if(!areRez&&/(sensibil|rezistent|intermediar|susceptible|sensitive|resistant|intermediate)[a-zăâîșț ]{0,12}:/i.test(text)){
    const rez=[];
    const re=/(sensibil|rezistent|intermediar|susceptible|sensitive|resistant|intermediate)[a-zăâîșț ]{0,12}:\s*([\s\S]*?)(?=(?:sensibil|rezistent|intermediar|susceptible|sensitive|resistant|intermediate)[a-zăâîșț ]{0,12}:|$)/gi;
    let m;
    while((m=re.exec(text))){
      const et=_lfNorm(m[1]);
      const sir=/rezistent|resistant/.test(et)?'R':(/intermediar|intermediate/.test(et)?'I':'S');
      _lfSpargeAB(m[2]).forEach(function(ab){rez.push({antibiotic:ab,sir:sir})});
    }
    if(rez.length){
      const org=(out[0]&&out[0].organism)||_lfOrganismPrezent(text);
      if(out.length)out[0].rez=rez;
      else if(org)out.push({proba:'',organism:org,rez:rez});
    }
  }
  return out;
}

// ═══ 3. REGISTRUL DE REZULTATE eSPITAL — raport, nu tabel ═══
// Verificat pe fisierul real adus de user (`RegistruRezultateReport.xlsx`, 177 randuri). 0.44 P0: valorile reale
// (numele spitalului, pacientul, CNP-ul, medicul) sunt inlocuite cu marcaje <…>; un fisier real nu se citeaza in cod.
//   R1   „<NUMELE SPITALULUI>"                <- antet de raport, celule imbinate
//   R3   „Laborator de analize medicale"
//   R5   „REGISTRU REZULTATE"
//   R8   „(03.08.2026 - 09.08.2026)"
//   R11  „Nr. | Nume pacient (cod cerere) | CNP | Data Cererii | Medic trimitator"   <- ANTETUL REAL
//   R13  „1 | NUME PRENUME (cod cerere) | <CNP> | 03.08.2026 | <medic trimitator> ..."   <- rand pacient
//   R14  „Urocultura /... = < 1000 UFC/ml"                                            <- rand rezultat
// Fisierul are 422 de celule imbinate, deci multe coloane goale intre valori.
//
// DE CE NU MERGEA: previzualizarea lua PRIMA linie drept antet — adica „<NUMELE SPITALULUI>"
// — si cerea maparea unor coloane care nu existau. Exact ce a raportat userul: „scrie <numele spitalului>
// si multe pauze". Motorul lui original citea corect fisierul pentru ca avea detectia de mai jos;
// eu portasem parserul de text, dar nu si extragerea din raport.
//
// Antetul real se recunoaste dupa „nume pacient" + („cnp" sau „data cererii"), in primele 40 de
// randuri. Randul de pacient are Nr. numeric si nume nevid; orice alt rand e continuare de text.
function labIsESpital(matrice){
  if(!matrice||!matrice.length)return -1;
  for(let i=0;i<Math.min(matrice.length,40);i++){
    const linie=(matrice[i]||[]).map(function(c){return String(c==null?'':c)}).join(' ').toLowerCase();
    if(linie.indexOf('nume pacient')>=0&&(linie.indexOf('cnp')>=0||linie.indexOf('data cererii')>=0))return i;
  }
  return -1;
}
// Initialele din nume. In aplicatie NU intra niciodata numele si nici CNP-ul — doar initialele si
// codul cererii. Regula GDPR din CLAUDE.md, si e si motivul pentru care extragerea se face aici,
// nu la import: numele nu ajunge niciodata intr-o inregistrare.
function labInitiale(nume){
  if(!nume)return '';
  return String(nume).replace(/\([^)]*\)/g,' ').split(/\s+/)
    .filter(function(w){return /[a-zA-Zăâîșț]/.test(w)})
    .map(function(w){return w[0].toUpperCase()+'.'}).join('');
}
// 0.21 (R3) - antetele coloanelor dedicate (data nasterii, sex, numarul national), aceleasi in toate caile de import, si
// cautarea lor: coloana al carei ANTET (in primele `maxR` randuri) se potriveste expresiei; -1 daca nu exista.
const LAB_HDR_NAST=/nast|nasc|birth|\bdob\b/i,LAB_HDR_SEX=/^\s*(sex|gen|gender)\s*$/i,LAB_HDR_ID=/^\s*cnp\s*$/i;
// 0.22 (R4, cererea userului) - coloana cu numele pacientului pe calea tabelara automata, recunoscuta DOAR dupa antetul exact
// „Nume pacient” / „Patient name” (fara „Nume” sau „Pacient” singure, ca sa nu prinda „Nume medic”). Din ea se iau doar
// initialele (labInitiale), in memorie; numele nu ajunge in nicio inregistrare.
const LAB_HDR_NUME=/^\s*(nume\s+pacient|patient\s+name)\s*:?\s*$/i;
function _lfHdrCol(matrice,re,maxR){
  for(var i=0;i<Math.min(maxR||5,matrice.length);i++){var r=matrice[i]||[];for(var j=0;j<r.length;j++){var v=String(r[j]==null?'':r[j]).trim();if(v&&v.length<40&&re.test(v))return j}}
  return -1;
}
// v14.4 - data nasterii si sexul, pentru cheia „primul izolat pe pacient” (CLSI M39 / EARS-Net). Sunt in regula de scop
// (initiale, data nasterii, sex); CNP-ul NU: se citeste aici, in memorie, si se arunca — nu ajunge in nicio inregistrare.
// Prima cifra: 1/2 = 1900-1999, 3/4 = 1800-1899, 5/6 = 2000-2099 (impar = M, par = F); 7/8 = rezidenti straini si
// 9 = straini, unde secolul NU e codat — data nasterii nu se deduce, doar sexul (7/8). Cifra de control se verifica,
// altfel un numar de 13 cifre oarecare (cod de cerere, telefon) ar produce o data falsa.
// [comentariul v14.4 copiat din CPIAAM 14.12]
// 0.21 (R3) - REGULA DE SECOL, testata in dev-tools/test_xdr_engine.js: 1/2 -> 19xx, 3/4 -> 18xx, 5/6 -> 20xx; 7 -> barbat si
// 8 -> femeie, FARA data (secolul nu e codat, deci orice an ar fi o ghicire); 9 -> nici data, nici sex. Doua abateri fata de
// CPIAAM 14.12, ca decodorul sa intoarca gol pe ORICE text care nu e un CNP valid: prima cifra 0 si data imposibila la 1-6
// (ex. 29 februarie intr-un an nebisect, luna 13) dau null, nu „doar sexul”; la 7/8/9 luna si ziua trebuie sa fie posibile.
// Nu arunca niciodata: orice intrare (numar, null, obiect, text) trece prin try. Se cheama DOAR prin labDobSexDinId.
function labDinCNP(cnp){
  try{
    var s=String(cnp==null?'':cnp).replace(/\D/g,'');
    if(s.length!==13)return null;
    var w='279146358279',sum=0;for(var i=0;i<12;i++)sum+=(+s[i])*(+w[i]);
    var ctrl=sum%11;if(ctrl===10)ctrl=1;
    if(ctrl!==+s[12])return null;
    var c=+s[0];if(c===0)return null;
    var sex=(c===1||c===3||c===5||c===7)?'M':((c===2||c===4||c===6||c===8)?'F':'');
    var sec={1:1900,2:1900,3:1800,4:1800,5:2000,6:2000}[c];
    var m=+s.slice(3,5),d=+s.slice(5,7);
    if(!sec){var dt0=new Date(2000,m-1,d);return (dt0.getMonth()===m-1&&dt0.getDate()===d)?{dob:'',sex:sex}:null}   // 7/8/9: an bisect, ca 29.02 sa fie posibil
    var y=sec+(+s.slice(1,3)),dt=new Date(y,m-1,d);
    if(dt.getFullYear()!==y||dt.getMonth()!==m-1||dt.getDate()!==d)return null;
    return {dob:(typeof dateISO==='function')?dateISO(dt):'',sex:sex};
  }catch(e){return null}
}
// Singura intrare in decodare: doar in editia in care profilul de tara o cere (methodOf('labIdDobSex')==='cnp', Romania; 0.40 M1).
// In editia EU intoarce mereu null, deci coloana numarului national nu se citeste.
function labIdDobSexOn(){return methodOf('labIdDobSex')==='cnp'}
function labDobSexDinId(v){return labIdDobSexOn()?labDinCNP(v):null}
// „IONESCU STELA (3064)" -> „3064"
function labCodCerere(nume){
  const m=String(nume||'').match(/\((\d+)\)/);
  return m?m[1]:'';
}
function labExtractESpital(matrice,idxAntet){
  const antet=(matrice[idxAntet]||[]).map(function(c){return String(c==null?'':c).trim()});
  const col={};
  antet.forEach(function(h,j){
    const n=_lfNorm(h);
    if(!n)return;
    if(n.indexOf('nr')===0&&col.nr===undefined)col.nr=j;
    else if(n.indexOf('nume pacient')>=0&&col.nume===undefined)col.nume=j;
    else if(n==='cnp'&&col.cnp===undefined)col.cnp=j;
    else if(n.indexOf('data cererii')>=0&&col.data===undefined)col.data=j;
    else if(n.indexOf('medic')>=0&&col.medic===undefined)col.medic=j;
  });
  const pacienti=[];
  let curent=null;
  for(let i=idxAntet+1;i<matrice.length;i++){
    const r=(matrice[i]||[]).map(function(c){return c==null?'':String(c).trim()});
    if(r.every(function(c){return c===''}))continue;
    const valNr=col.nr!==undefined?r[col.nr]:'';
    const valNume=col.nume!==undefined?r[col.nume]:'';
    if(/^\d+$/.test(valNr)&&valNume){
      var _cn=col.cnp!==undefined?labDobSexDinId(r[col.cnp]):null;   // v14.4 doar data nasterii si sexul; CNP-ul nu se pastreaza
      curent={nr:valNr,initiale:labInitiale(valNume),cod:labCodCerere(valNume),
        data:col.data!==undefined?r[col.data]:'',text:'',dob:_cn?_cn.dob:'',sex:_cn?_cn.sex:''};
      pacienti.push(curent);
    }else if(curent){
      const t=r.filter(function(c){return c!==''}).join(' ');
      // Pe paginile urmatoare antetul si titlurile raportului se repeta — nu sunt rezultate.
      if(/nume pacient|data cererii|medic trimitator/i.test(t))continue;
      if(/registru rezultate|spitalul|laborator de analize|^analize\s*:/i.test(t))continue;
      curent.text+=(curent.text?' ':'')+t;
    }
  }
  return {pacienti:pacienti,col:col};
}

// ═══════════════════════════════════════════════════════════════
// 4. CITIRE AUTOMATA — dupa CONTINUT, nu dupa forma fisierului
// ═══════════════════════════════════════════════════════════════
// Observatia userului, si e corecta ca arhitectura: „nu putem face aplicatia doar pentru 2-3
// programe". Se ajunsese la sase drumuri de import (tabelar, registru HTML, registru din foaie,
// raport eSpital, coloana narativa, Word), fiecare cu detectie si mapare proprii. La 50 de spitale
// sunt 50 de programe de laborator; drumul al saptelea nu rezolva nimic.
//
// SCHIMBAREA DE PRINCIPIU: nu se mai intreaba „ce format e fisierul?", ci „ce scrie in el?".
// Aplicatia are deja dictionarele — germeni (LF_ORGANISME), antibiotice (`micCategorie`, cu
// aliasurile invatate de user) si interpretarea S/I/R (`micSIR`). Ele pot recunoaste o coloana
// dupa CONTINUTUL ei, indiferent cum se cheama antetul si in ce limba e scris.
//
// CE NU SE SCHIMBA, si e important: extragerea automata NU importa singura. Arata intai CE A
// INTELES, cerere cu cerere, si abia dupa confirmare scrie ceva. Un parser care ghiceste bine in
// 95% din cazuri si gresit tacut in 5% e mai periculos decat unul care cere mapare, pentru ca
// aplicatia produce documente trimise la DSP. Maparea manuala ramane, ca portita.

// E o denumire de antibiotic? Se foloseste dictionarul aplicatiei, deci si aliasurile invatate.
function _lfEsteAtb(v){
  const s=String(v||'').trim();
  if(!s||s.length<3||s.length>45)return false;
  if(typeof micCategorie==='function'&&micCategorie(s))return true;
  // A DOUA SANSA: tabelele Magiorakos din xdr.js, care contin si denumirile ENGLEZESTI si
  // codurile EUCAST. Expresiile lui `micCategorie` sunt scrise pentru romana, deci „Ampicillin"
  // — cu doi de L, ca in engleza — NU se potriveste cu „ampicilin". Prins la testare pe un fisier
  // cu antet englezesc: coloana de antibiotic iesea la jumatate recunoscuta si detectia cadea.
  // Daca sustinem ca recunoasterea nu depinde de limba, nici dictionarul nu are voie sa depinda.
  if(typeof xdrFindCat==='function'&&typeof XDR_CAT!=='undefined'){
    for(var g in XDR_CAT){if(xdrFindCat(g,s)!==null)return true}
  }
  return false;
}
function _lfEsteData(v){
  const s=String(v||'').trim();
  if(!s)return false;
  return /^\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}/.test(s)||/^\d{4}-\d{2}-\d{2}/.test(s);
}
function _lfEsteCod(v){
  const s=String(v||'').trim();
  return /^[A-Za-z]{0,3}[-\/]?\d{1,10}$/.test(s);
}
// Profilul fiecarei coloane: ce PROPORTIE din valorile ei nevide arata a germen, a antibiotic,
// a rezultat S/I/R, a data, a cod. Din proportiile astea se deduce rolul coloanei.
function labProfileColumns(matrice){
  const nc=matrice.reduce(function(m,r){return Math.max(m,(r||[]).length)},0);
  const prof=[];
  for(let c=0;c<nc;c++){
    let n=0,germ=0,atb=0,sir=0,dat=0,cod=0,lung=0,mark=0,distincte={};
    for(let i=0;i<matrice.length;i++){
      const v=String(((matrice[i]||[])[c])==null?'':(matrice[i]||[])[c]).trim();
      if(!v)continue;
      n++;lung+=v.length;distincte[v.toLowerCase()]=1;
      if(v.length<60&&_lfGasesteOrganism(v))germ++;
      if(_lfEsteAtb(v))atb++;
      if(v.length<=30&&(typeof micSIR==='function'?micSIR(v):null))sir++;
      if(_lfEsteData(v))dat++;
      if(_lfEsteCod(v))cod++;
      if(/sensibil|rezistent|antibiograma|intermediar|susceptible|resistant|antibiogram|intermediate/i.test(v))mark++;
    }
    prof.push({c:c,n:n,germ:n?germ/n:0,atb:n?atb/n:0,sir:n?sir/n:0,data:n?dat/n:0,cod:n?cod/n:0,
      medieLung:n?lung/n:0,markeri:n?mark/n:0,distincte:Object.keys(distincte).length});
  }
  return prof;
}
// Randurile care contin un rezultat scris ca text (lung + markeri de antibiograma).
function _lfEsteRandText(r){
  const cel=(r||[]).map(function(x){return String(x==null?'':x).trim()}).filter(Boolean);
  if(!cel.length)return false;
  const t=cel.join(' ');
  return t.length>60&&/sensibil|rezistent|antibiograma|ufc|identificare|cultura|susceptible|resistant|antibiogram|cfu|identification|culture/i.test(t);
}
// Gruparea in CERERI, indiferent daca textul e pe acelasi rand cu codul (fisier tabelar cu coloana
// narativa) sau pe randurile de dedesubt (raport). Un rand care nu e text si are un cod incepe o
// cerere noua; randurile de text se adauga la cererea curenta.
function labAutoRecords(matrice){
  // Profilul pentru gasirea ANCOREI se face NUMAI pe randurile care nu sunt text. Altfel, intr-un
  // raport unde rezultatul e scris in aceeasi coloana cu numerotarea (cazul real al userului:
  // „1", „2", „3" si textul rezultatului, toate in coloana A), lungimea medie a coloanei sare la
  // sute de caractere si coloana de cod nu mai e recunoscuta — iar tot fisierul devine o singura
  // cerere anonima. Prins la testare pe fisierul lui.
  // In plus, se pastreaza doar randurile cu CEL PUTIN DOUA celule nevide. Un rand de cerere poarta
  // mai multe campuri (nr, nume, cnp, data); un titlu de raport („REGISTRU REZULTATE", „Analize:
  // ...") e o celula singura, dar sta in ACEEASI coloana cu numerotarea si ii strica proportia.
  // Pe fisierul real, cu 82 de cereri fata de 5 randuri de titlu, nu se vedea; pe unul mic, da.
  const _nev=function(r){return (r||[]).filter(function(c){return String(c==null?'':c).trim()}).length};
  const randuriAncora=matrice.filter(function(r){return !_lfEsteRandText(r)&&_nev(r)>=2});
  const prof=labProfileColumns(randuriAncora.length>1?randuriAncora:matrice);
  // coloana de cod: multe valori de tip cod, multe distincte, si NU e coloana de text
  let cCod=-1,best=0;
  prof.forEach(function(p){
    if(p.n<2||p.medieLung>40)return;
    const sc=p.cod*(p.distincte/Math.max(1,p.n));
    if(sc>best&&p.cod>0.5){best=sc;cCod=p.c}
  });
  let cData=-1,bd=0;
  prof.forEach(function(p){if(p.data>bd&&p.data>0.5){bd=p.data;cData=p.c}});

  // 0.21 (R3) - data nasterii si sexul DOAR din coloane recunoscute dupa antet, cautat in primele 40 de randuri (antetul
  // registrului eSpital sta pe la randul 11, ca in labIsESpital); coloana CNP doar in editia RO (labIdDobSexOn). CPIAAM 14.12
  // cauta aici un CNP in ORICE celula a randului-ancora; aici nu: regula userului e „doar din coloane dedicate”, iar o celula
  // oarecare cu 13 cifre si cifra de control buna ar da o data de nastere falsa. Diferenta intentionata, in ghidul de portare.
  const cNastA=_lfHdrCol(matrice,LAB_HDR_NAST,40),cSexA=_lfHdrCol(matrice,LAB_HDR_SEX,40),cIdA=labIdDobSexOn()?_lfHdrCol(matrice,LAB_HDR_ID,40):-1;
  const recs=[];let cur=null;
  for(let i=0;i<matrice.length;i++){
    const r=matrice[i]||[];
    const cel=r.map(function(x){return String(x==null?'':x).trim()});
    if(cel.every(function(x){return !x}))continue;
    const eText=_lfEsteRandText(r);
    const codVal=cCod>=0?cel[cCod]:'';
    // ANCORA = rand care incepe o cerere noua. Orice alt rand, dupa o ancora, e continuarea ei —
    // NU doar randurile lungi. Prima varianta cerea peste 60 de caractere ca sa considere un rand
    // drept rezultat, si atunci un rezultat scurt („Urocultura = < 1000 UFC/ml") se pierdea cu
    // totul, impreuna cu cererea lui: nu aparea nici macar la „fara crestere". Pe fisierul real
    // nu se vedea, pentru ca acolo textele sunt lungi — a iesit abia pe un fixture sintetic.
    if(!eText&&codVal&&_lfEsteCod(codVal)&&_nev(r)>=2){
      cur={cod:codVal,data:cData>=0?(cel[cData]||''):'',text:'',nume:'',
        dob:(cNastA>=0&&typeof _labDob==='function')?_labDob(cel[cNastA]):'',sex:(cSexA>=0&&typeof _labSex==='function')?_labSex(cel[cSexA]):''};
      var _cnA=cIdA>=0?labDobSexDinId(cel[cIdA]):null;if(_cnA){cur.dob=cur.dob||_cnA.dob;cur.sex=cur.sex||_cnA.sex}   // CNP-ul se arunca
      // Codul CERERII, cand exista, e mai bun decat numarul de ordine: laboratorul il scrie de
      // obicei in paranteza, langa nume („IONESCU ANA (4780)"). Numele in sine NU se pastreaza —
      // din el se iau doar initialele, mai jos, la construirea izolatului.
      cel.forEach(function(v,j){
        if(j===cCod||j===cData)return;
        if(/\(\d+\)/.test(v)&&/[A-Za-zĂÂÎȘȚ]{3,}/.test(v)&&!cur.nume){
          cur.nume=v;
          const cc=labCodCerere(v);
          if(cc)cur.cod=cc;
        }
      });
      recs.push(cur);
      // textul poate fi si pe ACELASI rand (fisier tabelar cu coloana narativa)
      const peRand=cel.filter(function(v,j){return j!==cCod&&j!==cData&&v.length>60});
      if(peRand.length)cur.text=peRand.join(' ');
    }else if(cur){
      const tc=cel.filter(Boolean).join(' ');
      // Antetul si titlurile raportului se repeta pe paginile urmatoare — nu sunt rezultate.
      if(/nume pacient|data cererii|medic trimitator|registru rezultate|spitalul|laborator de analize|^\s*analize\s*:/i.test(tc))continue;
      cur.text+=(cur.text?' ':'')+tc;
    }else if(eText&&!cur){
      const t=cel.filter(Boolean).join(' ');
      // Antetul raportului („Analize: Antibiograma/metoda difuzimetrica; Urocultura /...") arata
      // ca un rand de text — e lung si contine „antibiograma" — dar e enumerarea analizelor
      // cerute, nu un rezultat. Aparea ca o cerere in plus, fara izolat. Aceeasi lista de
      // exceptii ca la calea specializata.
      if(/^\s*analize\s*:|registru rezultate|spitalul|laborator de analize/i.test(t))continue;
      // text fara cod inainte — cerere anonima, tot se citeste
      cur={cod:'',data:'',text:t,nume:''};
      recs.push(cur);
    }
  }
  return recs.filter(function(r){return r.text});
}
// Decizia finala. Intoarce {mod, ...} sau null cand nu recunoaste nimic.
//   'tabelar' — exista coloane distincte de germen / antibiotic / rezultat
//   'text'    — rezultatul e scris ca text, pe rand sau pe randurile urmatoare
function labAutoDetect(matrice){
  if(!matrice||matrice.length<2)return null;
  // Randul de antet nu se potriveste niciodata cu nimic („Pathogen", „Drug"), deci trage in jos
  // proportia fiecarei coloane — cu atat mai mult intr-un fisier mic. De aceea se profileaza SI
  // fara primul rand, si se ia proportia mai buna. Fara asta, un fisier cu 3 randuri de date
  // pica exact la limita: 2 din 4 valori inseamna 0,50, adica sub prag.
  const prof=labProfileColumns(matrice);
  const profF=labProfileColumns(matrice.slice(1));
  const pick=function(camp,prag,exclus){
    let b=-1,v=prag;
    prof.forEach(function(p,i){
      if(exclus!==undefined&&p.c===exclus)return;
      const val=Math.max(p[camp],(profF[i]&&profF[i].n>=2)?profF[i][camp]:0);
      if(p.n>=2&&val>v){v=val;b=p.c}
    });
    return b;
  };
  // 0.21 (R3) - o coloana cu antet de data nasterii nu e data probei, desi e plina de date: asezata inaintea datei recoltarii,
  // castiga la egalitate (prima coloana) si toate izolatele primesc ziua si ANUL nasterii pacientului.
  const cNast=_lfHdrCol(matrice,LAB_HDR_NAST,5);
  const cGerm=pick('germ',0.4),cAtb=pick('atb',0.5),cSir=pick('sir',0.6);
  if(cGerm>=0&&cAtb>=0&&cSir>=0&&cGerm!==cAtb&&cAtb!==cSir&&cGerm!==cSir){
    return {mod:'tabelar',cols:{germen:cGerm,atb:cAtb,result:cSir,
      buletin:pick('cod',0.5),date:pick('data',0.5,cNast>=0?cNast:undefined)},prof:prof};
  }
  const recs=labAutoRecords(matrice);
  if(recs.length)return {mod:'text',records:recs,prof:prof};
  return null;
}

// ═══ 5. DETECTIA COLOANEI NARATIVE ═══
// O coloana narativa are doua semne: text LUNG in medie, si markeri de antibiograma in destule
// randuri. Pragurile sunt cele din motorul userului (medie > 100 caractere, peste 20% din randuri
// cu markeri) — verificate de el pe exporturi reale.
// Intoarce indexul coloanei sau -1.
function labGuessNarrativeCol(header,rows){
  if(!header||!rows||!rows.length)return -1;
  let best=-1,scor=0;
  for(let c=0;c<header.length;c++){
    let lung=0,cuMarkeri=0,n=0;
    for(let i=0;i<rows.length;i++){
      const v=rows[i]&&rows[i][c]?String(rows[i][c]):'';
      if(!v)continue;
      n++;lung+=v.length;
      if(/sensibil|rezistent|antibiograma|intermediar|susceptible|resistant|antibiogram|intermediate/i.test(v))cuMarkeri++;
    }
    if(!n)continue;
    const medie=lung/n,procent=cuMarkeri/n;
    if(medie>100&&procent>0.2){
      const sc=medie*procent;
      if(sc>scor){scor=sc;best=c}
    }
  }
  return best;
}
