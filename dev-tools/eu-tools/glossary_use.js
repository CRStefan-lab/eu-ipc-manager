// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// glossary_use.js (1.0 G0-f, F3) — pe o captura (capture.js), pentru fiecare limba: fiecare abreviere din glosarul aplicatiei (toate intrarile
// posibile: editia, lista englezeasca GLOSSARY_EN, adaugirile profilului) care APARE in textul acelei limbi trebuie sa fie in glosarul acelei
// limbi (cel construit de aplicatie, app_ctx, cu aceeasi limba si acelasi profil). Textul cercetat: paginile si taburile (fara manual, pagina
// Versiuni si randurile glosarului insusi) si documentele Word (fara randurile glosarului). O intrare „A / B” acopera A si B.
// Iese cu 1 daca o abreviere folosita lipseste din glosarul limbii; listeaza si unde a gasit-o. Pe demo-ul englezesc in interfata
// romaneasca, textele salvate in engleza (numele dispozitivelor din configurarea demo) pot aparea ca folosite: datele, nu interfata.
// Uz: node dev-tools/eu-tools/glossary_use.js <captura.json> [--profile RO] [--lang ro|en] [--ignore A,B]
//   --ignore: nume care vin din DATE, nu din interfata (demo-ul romanesc are documente si termene salvate cu CPIAAM, DSP, ANMCS).
//   Recomandat: demo-ul englezesc pentru engleza (--lang en), demo-ul romanesc pentru romana, cu si fara profil.
'use strict';
const fs = require('fs');
const { appCtx } = require('./app_ctx.js');
const argv = process.argv.slice(2), pi = argv.indexOf('--profile');
const profile = pi >= 0 ? argv[pi + 1] : null; if (pi >= 0) argv.splice(pi, 2);
const li = argv.indexOf('--lang'), LANGS = li >= 0 ? [argv[li + 1]] : ['ro', 'en']; if (li >= 0) argv.splice(li, 2);
const ii = argv.indexOf('--ignore'), IGNORE = ii >= 0 ? argv[ii + 1].split(',') : []; if (ii >= 0) argv.splice(ii, 2);
const cap = JSON.parse(fs.readFileSync(argv[0], 'utf8'));
const SKIP_PAGES = /^(manual|changelog|versiuni|_sidebar)$/;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let missing = 0;
for (const L of LANGS) {
  const c = appCtx({ lang: L, profile });
  const have = new Set(c.$('ABBREVIATIONS.map(function(a){return a.abbr})'));
  // toate intrarile posibile: editia (inainte de liste), lista englezeasca, adaugirile editiei si ale profilului
  // candidatii: orice nume din glosarul editiei, din listele de adaugat si din cele de scos (editie, limba, profil) — ca sa se vada si o
  // abreviere pe care o versiune a scos-o din glosar desi interfata o foloseste
  const all = new Set(c.$('_ABBR_EDITION.concat(typeof GLOSSARY_EN!=="undefined"?GLOSSARY_EN.add:[],COUNTRY.methods.glossaryAdd||[]).map(function(a){return a.abbr})'
    + '.concat(typeof GLOSSARY_EN!=="undefined"?GLOSSARY_EN.remove:[],COUNTRY.methods.glossaryRemove||[])')
    .concat((c.$('profileList("glossaryAdd")') || []).map(a => a.abbr), c.$('profileList("glossaryRemove")') || []));
  const glossaryRow = l => [...all].some(a => l.startsWith(a + '\t') || l.startsWith(a + ' | '));
  const units = [];
  const T = cap.text[L] || {};
  for (const p in T) { if (SKIP_PAGES.test(p)) continue; const v = T[p]; if (typeof v === 'string') { units.push([p, v]); continue; }
    units.push([p, v.main || '']); for (const k in v.tabs || {}) units.push([p + ' / ' + k.slice(0, 30), v.tabs[k]]); }
  const D = (cap.docs || {})[L] || {};
  // documentele: fara capitolul glosarului (de la titlul lui pana la sfarsit; celulele tabelului sunt pe randuri separate)
  for (const d in D) { const t = typeof D[d] === 'string' ? D[d] : (D[d].text || ''); const L2 = t.split('\n');
    const gi = L2.findIndex(l => /^(\d+\.\s*)?(Glossary|Glosar)\b/i.test(l.trim())); units.push(['DOC ' + d, (gi >= 0 ? L2.slice(0, gi) : L2).join('\n')]); }
  // o parte („UTI” din „ITU / UTI”) e acoperita daca o intrare din glosarul limbii o contine
  const covered = new Set([...have].flatMap(e => e.split(' / ').map(x => x.trim())));
  const used = {};
  for (const entry of all) {
    const parts = entry.split(' / ').map(x => x.trim()).filter(Boolean);
    for (const part of parts) {
      if (used[part]) continue;
      const re = new RegExp('(^|[^A-Za-z0-9-])' + esc(part) + '($|[^A-Za-z0-9-])');
      for (const [u, txt] of units) {
        const hit = txt.split('\n').find(l => !glossaryRow(l) && re.test(l));
        if (hit) { used[part] = [u + ': ' + hit.trim().slice(0, 90)]; break; }
      }
    }
  }
  const miss = Object.keys(used).filter(e => !covered.has(e) && IGNORE.indexOf(e) < 0);
  missing += miss.length;
  console.log('== ' + L + (profile ? ' + ' + profile : '') + ': ' + Object.keys(used).length + ' abrevieri folosite, ' + have.size + ' in glosar, lipsa: ' + miss.length);
  miss.forEach(e => console.log('   LIPSA ' + e + '  <-  ' + used[e].slice(0, 2).join(' || ')));
}
process.exit(missing ? 1 : 0);
