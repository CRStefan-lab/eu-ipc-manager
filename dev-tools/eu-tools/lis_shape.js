// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.37 (C15) - forma unui export de laborator (LIS), fara datele lui: ce ar intelege importul aplicatiei (antibiograma.js /
// lab_formats.js) dintr-un fisier, ca sa se poata trimite rezultatul cand importul nu merge, fara sa plece fisierul.
//
//   node dev-tools/eu-tools/lis_shape.js <export.xlsx|.xls|.ods|.csv|.txt|.html|.docx> [--ro] [--json]
//
// Ruleaza pe calculatorul spitalului (fisierul nu se copiaza nicaieri). Foloseste FUNCTIILE APLICATIEI (aceeasi detectie: labAutoDetect,
// labIsESpital, _labGuessRegistru, labGuessNarrativeCol, labProfileColumns; potrivirile _labMatchGerm, _labAtcBest, micSIR), deci spune
// ce ar face importul, nu ce ar face o alta implementare. --ro = editia cu profilul Romaniei (profiles/RO.json; acolo coloana CNP e
// citita pentru data nasterii si sex). 0.40 M7: editia RO a iesit, deci --ro incarca profilul, nu country/ro.js.
//
// Ce raporteaza: tipul fisierului, foaia, randuri x coloane; forma detectata (automat tabelar / text, registru eSpital, registru
// cod-analiza-valoare, coloana narativa); pentru fiecare coloana rolul si PROPORTIILE (cat arata a germen, antibiotic, S/I/R, data,
// cod; lungimea medie; cate valori distincte); antetele, doar cand randul e un antet recunoscut; VALORILE distincte numai pentru
// coloanele de germen, antibiotic, rezultat, sectie si tip de proba, cu ce recunoaste aplicatia si ce nu; randurile fara data si fara
// sectie. NU raporteaza niciodata: nume, CNP, numarul FO, data nasterii, medicul, codul cererii, textul rezultatelor. Plasa de la
// sfarsit: orice valoare dintr-o coloana personala (dupa antet: nume, CNP, FO, data nasterii, medic, sex) sau orice sir de 13 cifre gasit
// in fisier, daca apare in iesire, opreste unealta fara sa scrie nimic.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), FILE = args.find(a => !a.startsWith('--')), ED = args.includes('--ro') ? 'ro' : 'eu', JSON_OUT = args.includes('--json');
if (!FILE) { console.log('Utilizare: node dev-tools/eu-tools/lis_shape.js <fisier> [--ro] [--json]'); process.exit(2); }
const SRC = path.join(__dirname, '..', '..', 'src') + path.sep;

const ctx = { console: { log() {}, warn() {}, error() {} }, CFG: { lang: 'ro', sections: [], probe_types: [] }, A: { year: new Date().getFullYear() },
  TextDecoder, TextEncoder, Uint8Array, ArrayBuffer, DecompressionStream, Blob, Response, setTimeout };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
ctx.document = { getElementById() { return null }, addEventListener() {}, querySelector() { return null }, querySelectorAll() { return [] }, readyState: 'complete' };
vm.createContext(ctx);
['js/country/eu.js', 'js/data_atb.js', 'js/raport_micro.js', 'js/xdr.js', 'js/profile.js', 'js/data_iaam_cats.js', 'js/helpers.js', 'js/data_germeni.js',
 'js/lab_formats.js', 'js/antibiograma.js', 'lib/xlsx-0.20.3.full.min.js'].forEach(f => vm.runInContext(fs.readFileSync(SRC + f, 'utf8'), ctx, { filename: f }));
if (ED === 'ro') { ctx.CFG.country_profile = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'profiles', 'RO.json'), 'utf8')).profile; vm.runInContext('_profileRefresh()', ctx); }
vm.runInContext('globalThis.COUNTRY=COUNTRY;globalThis.LAB_HDR_NAST=LAB_HDR_NAST;globalThis.LAB_HDR_SEX=LAB_HDR_SEX;globalThis.LAB_HDR_ID=LAB_HDR_ID;globalThis.LAB_HDR_NUME=LAB_HDR_NUME', ctx);

const col = c => { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
const cell = v => String(v == null ? '' : v).trim();
// antetele cunoscute (doar cuvinte de antet; un rand cu date nu le are)
const HDR_WORD = /germen|organism|microorganism|pathogen|bacteri|antibiotic|antimicrob|drug|rezultat|result|interpret|sensib|data|date|sectie|sectia|ward|department|unit|proba|sample|specimen|produs|cod|buletin|nume|name|cnp|sex|gen\b|nastere|nasterii|birth|medic|doctor|analiza|valoare|value|varsta|age|\bnr\b|\bfo\b|foaia|prenume|observ/i;
// coloanele personale: nimic din ele nu iese (si sunt plasa de la sfarsit)
const PERSONAL = /nume|name|prenume|cnp|\bfo\b|foaia|f\.o\.|observatie|nast|nasc|birth|\bdob\b|medic|doctor|trimitator|\bsex\b|gen\b|gender|varsta|\bage\b|adresa|address|telefon|phone|cod\s*cerere|nr\.?\s*cerere|id\s*pacient|patient\s*id/i;

// ── citirea fisierului, ca importul (dupa continut, nu dupa extensie) ──
async function readMatrix(file) {
  const buf = fs.readFileSync(file), head = buf.subarray(0, 8), ext = path.extname(file).slice(1).toLowerCase();
  const zip = head[0] === 0x50 && head[1] === 0x4B, ole = head[0] === 0xD0 && head[1] === 0xCF && head[2] === 0x11 && head[3] === 0xE0;
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
  if (zip && ext === 'docx') return { kind: 'Word (.docx)', mat: await ctx.labReadDocx(ab) };
  if (zip || ole) {
    const wb = ctx.XLSX.read(new Uint8Array(ab), { type: 'array', cellDates: true });
    let best = null, bestN = -1, name = '';
    wb.SheetNames.forEach(n => { const ws = wb.Sheets[n]; if (!ws || !ws['!ref']) return; const nr = ctx.XLSX.utils.decode_range(ws['!ref']).e.r; if (nr > bestN) { bestN = nr; best = ws; name = n; } });
    if (!best) return { kind: ole ? 'Excel (.xls)' : 'Excel (.xlsx / .ods)', mat: [], sheets: wb.SheetNames.length };
    return { kind: ole ? 'Excel (.xls binar)' : 'Excel (.xlsx / .ods)', sheets: wb.SheetNames.length, sheet: wb.SheetNames.indexOf(name) + 1,
      mat: ctx.XLSX.utils.sheet_to_json(best, { header: 1, defval: '', raw: false, blankrows: true }) };
  }
  const txt = buf.toString('utf8');
  if (txt.trim().startsWith('<') || txt.includes('<table') || txt.includes('<!DOCTYPE')) {
    // HTML din LIS: aplicatia il citeste cu DOMParser (nu exista in node); aici tabelul cel mai mare, celula cu celula
    const tables = [...txt.matchAll(/<table[\s\S]*?<\/table>/gi)].map(m => [...m[0].matchAll(/<tr[\s\S]*?<\/tr>/gi)].map(r =>
      [...r[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c => c[1].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim())));
    tables.sort((a, b) => b.length - a.length);
    return { kind: 'HTML (registru LIS)', tables: tables.length, mat: tables[0] || [] };
  }
  const lin = txt.split('\n').filter(l => l.trim());
  const sp = lin.length && lin[0].indexOf('\t') >= 0 ? '\t' : (lin.length && lin[0].indexOf(';') >= 0 ? ';' : ',');
  return { kind: 'CSV / text (separator ' + (sp === '\t' ? 'TAB' : sp) + ')', mat: lin.map(l => ctx._csvSplit ? ctx._csvSplit(l.replace(/\r$/, ''), sp) : l.split(sp)).map(r => r.map(c => cell(c).replace(/^["']|["']$/g, ''))) };
}

(async () => {
  const R = await readMatrix(FILE);
  const mat = (R.mat || []).map(r => (r || []).map(cell));
  const nc = mat.reduce((m, r) => Math.max(m, r.length), 0);
  const out = { file: { type: R.kind, sheets: R.sheets, sheet: R.sheet, htmlTables: R.tables }, rows: mat.length, cols: nc, edition: ED, form: {}, columns: [], values: {}, rowsWithout: {} };
  // randul de antet: primul rand nevid din primele 40 cu cel putin doua cuvinte de antet
  let hdr = -1;
  for (let i = 0; i < Math.min(mat.length, 40); i++) { const k = mat[i].filter(c => c && c.length <= 40 && HDR_WORD.test(c)).length; if (k >= 2) { hdr = i; break; } }
  const H = hdr >= 0 ? mat[hdr] : [];
  out.headerRow = hdr >= 0 ? hdr + 1 : null;
  // formele, cu functiile aplicatiei
  const auto = ctx.labAutoDetect(mat);
  const esp = ctx.labIsESpital(mat);
  const reg = hdr >= 0 ? ctx._labGuessRegistru(H) : null;
  const nar = hdr >= 0 ? ctx.labGuessNarrativeCol(H, mat.slice(hdr + 1)) : -1;
  out.form = { automat: auto ? auto.mod : null, eSpital: esp >= 0 ? 'antet pe randul ' + (esp + 1) : null,
    registruCodAnalizaValoare: reg ? { cod: col(reg.cod), analiza: col(reg.analiza), valoare: col(reg.valoare) } : null, colonaNarativa: nar >= 0 ? col(nar) : null };
  const roles = {};
  if (auto && auto.mod === 'tabelar') Object.keys(auto.cols).forEach(k => { if (auto.cols[k] >= 0) roles[auto.cols[k]] = k; });
  const cSec = (function () { const i = H.findIndex(h => /sectie|sectia|ward|department|\bunit\b|clinica/i.test(h)); return i; })();
  const cProba = ctx._labGuessProbaCol(mat);
  if (cSec >= 0 && roles[cSec] === undefined) roles[cSec] = 'sectie';
  if (cProba >= 0 && roles[cProba] === undefined) roles[cProba] = 'proba';
  const personal = new Set();
  H.forEach((h, j) => { if (PERSONAL.test(h)) personal.add(j); });
  if (esp >= 0) { const e = ctx.labExtractESpital(mat, esp); ['nume', 'cnp', 'medic', 'nr'].forEach(k => { if (e.col[k] !== undefined) personal.add(e.col[k]); }); out.form.eSpitalCereri = e.pacienti.length; }
  // un rol de rezultat nu poate sta pe o coloana personala (ar insemna ca detectia a gresit; se spune, nu se arata)
  Object.keys(roles).forEach(c => { if (personal.has(+c)) { out.form.atentie = (out.form.atentie || []).concat(roles[c] + ' detectat pe o coloana personala (' + col(+c) + ')'); delete roles[c]; } });
  // un antet se afiseaza doar daca e un cuvant de antet cunoscut (un rand de date luat drept antet nu iese)
  const hdrText = c => { const h = cell(H[c]); if (!h || h.length > 40 || !HDR_WORD.test(h)) return '(antet nerecunoscut)'; return personal.has(c) ? h + ' (personal: valorile nu se citesc)' : h; };
  const prof = ctx.labProfileColumns(hdr >= 0 ? mat.slice(hdr + 1) : mat);
  const r2 = x => Math.round(x * 100) / 100;
  prof.forEach(p => out.columns.push({ col: col(p.c), header: hdr >= 0 ? hdrText(p.c) : undefined, rol: roles[p.c] || (personal.has(p.c) ? 'personal' : null),
    nevide: p.n, germen: r2(p.germ), antibiotic: r2(p.atb), sir: r2(p.sir), data: r2(p.data), cod: r2(p.cod), lungimeMedie: Math.round(p.medieLung), distincte: p.distincte }));
  // valorile distincte, doar pe coloanele cu rol
  const data = hdr >= 0 ? mat.slice(hdr + 1) : mat;
  const distinct = c => { const m = {}; data.forEach(r => { const v = cell(r[c]); if (v) m[v] = (m[v] || 0) + 1; }); return m; };
  Object.keys(roles).forEach(c => {
    const role = roles[c], d = distinct(+c);
    if (role === 'germen') out.values.germeni = Object.keys(d).map(v => ({ v, n: d[v], recunoscut: (function () { const g = ctx._labMatchGerm(v); return g ? (g.n || g.name || g.c || true) : null; })() }));
    else if (role === 'atb') out.values.antibiotice = Object.keys(d).map(v => ({ v, n: d[v], atc: ctx._labAtcBest(v) || null }));
    else if (role === 'result') out.values.rezultate = Object.keys(d).map(v => ({ v, n: d[v], sir: ctx.micSIR(v) || null }));
    else if (role === 'sectie' || role === 'proba') out.values[role === 'sectie' ? 'sectii' : 'tipuriProba'] = Object.keys(d).map(v => ({ v, n: d[v] }));
  });
  if (auto && auto.mod === 'text') {
    // textul rezultatelor nu iese; doar ce ar recunoaste parserul narativ
    const g = {}, a = {}; let fara = 0;
    auto.records.forEach(rec => { const pr = ctx.labNarrativeParse(rec.text); if (!pr.some(x => x.organism)) fara++;
      pr.forEach(x => { if (x.organism) g[x.organism] = (g[x.organism] || 0) + 1; (x.antibiotics || x.atb || []).forEach(z => { const n = z.name || z.antibiotic || z.atb_name; if (n) a[n] = (a[n] || 0) + 1; }); }); });
    out.text = { cereri: auto.records.length, faraGermenRecunoscut: fara, germeni: g, antibiotice: Object.keys(a).map(v => ({ v, n: a[v], atc: ctx._labAtcBest(v) || null })) };
  }
  // randurile fara data / fara sectie
  const cDate = auto && auto.mod === 'tabelar' && auto.cols.date >= 0 ? auto.cols.date : -1;
  const nonEmpty = data.filter(r => r.some(Boolean));
  out.rowsWithout = { randuriNevide: nonEmpty.length, faraData: cDate >= 0 ? nonEmpty.filter(r => !ctx._labDataOk(r[cDate])).length : 'coloana de data nedetectata',
    faraSectie: cSec >= 0 ? nonEmpty.filter(r => !cell(r[cSec])).length : 'coloana de sectie nedetectata' };
  // ── plasa: nicio valoare personala si niciun sir de 13 cifre in iesire ──
  const text = JSON.stringify(out, null, 1);
  const secret = new Set();
  data.forEach(r => personal.forEach(c => { const v = cell(r[c]); if (v.length >= 3) secret.add(v); }));
  mat.forEach(r => r.forEach(v => (v.match(/\d{13}/g) || []).forEach(x => secret.add(x))));
  const leak = [...secret].filter(v => text.indexOf(v) >= 0);
  if (leak.length) { console.log('OPRIT: iesirea ar contine ' + leak.length + ' valori din coloane personale; nu se scrie nimic.'); process.exit(3); }
  if (JSON_OUT) { process.stdout.write(text + '\n'); return; }
  console.log('Fisier: ' + out.file.type + (out.file.sheets ? ', ' + out.file.sheets + ' foi (citita: ' + out.file.sheet + ')' : '') + (out.file.htmlTables ? ', ' + out.file.htmlTables + ' tabele HTML' : '') + ' — ' + out.rows + ' randuri x ' + out.cols + ' coloane');
  console.log('Antet: ' + (out.headerRow ? 'randul ' + out.headerRow : 'nerecunoscut (antetele nu se afiseaza)'));
  console.log('Forma: ' + JSON.stringify(out.form));
  out.columns.forEach(c => console.log('  ' + c.col + (c.header !== undefined ? ' „' + c.header + '”' : '') + (c.rol ? ' [' + c.rol + ']' : '') + ' — nevide ' + c.nevide +
    ', germen ' + c.germen + ', antibiotic ' + c.antibiotic + ', S/I/R ' + c.sir + ', data ' + c.data + ', cod ' + c.cod + ', lungime ' + c.lungimeMedie + ', distincte ' + c.distincte));
  Object.keys(out.values).forEach(k => { console.log(k + ':'); out.values[k].forEach(x => console.log('  ' + x.v + ' (' + x.n + ')' + ('recunoscut' in x ? ' -> ' + (x.recunoscut || 'NERECUNOSCUT') : '') + ('atc' in x ? ' -> ' + (x.atc || 'NERECUNOSCUT') : '') + ('sir' in x ? ' -> ' + (x.sir || 'NERECUNOSCUT') : ''))); });
  if (out.text) console.log('Text: ' + JSON.stringify(out.text));
  console.log('Randuri: ' + JSON.stringify(out.rowsWithout));
})().catch(e => { console.log('EROARE ' + e.message); process.exit(1); });
