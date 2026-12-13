// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.31 (3), 0.37 (C16, point 6) - ruleaza adaptorul HelicsWin (pps_adapters/helicwin_mdb.js) pe un export .mdb (sau pe arhiva .zip
// cu el) si raporteaza DOAR forma datelor si codurile:
//   - tabelele, cu numarul de randuri si numele coloanelor (tabelul `settings` doar ca existenta si numarul lui de randuri; din el
//     iese numai versiunea schemei, cum o citeste adaptorul);
//   - studiile din tbl_hosp_data (interval, an) cu numaratorile fiecaruia (pacienti, sectii, HAI, antibiograme, prescriptii), pe
//     _irFromTables, adica exact ce ar importa aplicatia la alegerea studiului;
//   - distributia valorilor brute (id-uri) pe campurile codificate, cu codul rezolvat prin harta langa fiecare id („79=KLEPNE”; un id
//     care nu e in lista: „99=?”; 0.42 H3): i_mo, i_site, i_ori, i_b_ori, i_adm, i_id, i_currentward, i_vasopressor, w_spec, w_conspec,
//     h_type, p_sex, p_mccabe, p_surg, p_cl / p_pl / p_uc / p_mv / p_has_hai / p_has_amu, amu_atc / amu_ind / amu_dia / amu_rou,
//     ir_ab1 / ir_sir1 / ir_ab2 / ir_sir2 / ir_pdr (ir_ab1 / ir_ab2 fara harta: forma lor se confirma la primul export cu HAI);
//   - din IR: codurile de microorganism si grupa lor de markeri (ppsMoGroup), markerii, PDR, siturile, indicatiile, ppsMarkerCounts
//     (pe ultimul studiu) si, pe fiecare studiu, ppsMarkerCounts si avertismentele IR.
// NU afiseaza numele sau codul spitalului, numele sau codurile sectiilor, continutul tabelului settings, codul intern al pacientului,
// p_id sau date de pacient. Plasa de la sfarsit: daca in iesire ar aparea numele / codul spitalului, numele / codurile sectiilor,
// o valoare text din settings (de la 5 caractere), din p_int_pat_code sau dintr-o coloana cu nume / CNP / data nasterii, unealta se opreste (cod 3) fara sa scrie nimic.
// Utilizare: node dev-tools/eu-tools/mdb_shape.js <export.mdb|.zip>   (fisierul nu se copiaza nicaieri)
// Ca modul (testul din suita): require('./mdb_shape.js').shapeReport(ctx, tabele) -> {text} sau {leak}.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const R = path.join(__dirname, '..', '..', 'src') + '/';

function loadCtx() {
  const ctx = { console, performance, setTimeout, TextDecoder, TextEncoder, Uint8Array, ArrayBuffer, DecompressionStream, Blob, Response };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  ['lib/mdb-reader.bundle.js', 'js/pps_adapters/helicwin_code_map.js', 'js/pps_adapters/helicwin_mdb.js'].forEach(f => vm.runInContext(fs.readFileSync(R + f, 'utf8'), ctx, { filename: f }));
  const lf = fs.readFileSync(R + 'js/lab_formats.js', 'utf8');
  vm.runInContext(lf.match(/async function _lfDezarhiveaza\([\s\S]*?\n\}\n/)[0] + lf.match(/async function _lfInflate\([\s\S]*?\n\}\n/)[0], ctx);
  const src = fs.readFileSync(R + 'js/pps.js', 'utf8');
  vm.runInContext(src.match(/var PPS_MO_GROUPS[\s\S]*?\nfunction ppsMarkerIrNotes[\s\S]*?\n\}\n/)[0], ctx);
  return ctx;
}

const CODED = { tbl_hai_res: ['i_mo', 'i_site', 'ir_ab1', 'ir_sir1', 'ir_ab2', 'ir_sir2', 'ir_pdr'],
  tbl_hai: ['i_site', 'i_ori', 'i_b_ori', 'i_adm', 'i_id', 'i_currentward', 'i_vasopressor'],
  tbl_ward_den1: ['w_spec'], tbl_pats: ['w_conspec', 'p_sex', 'p_mccabe', 'p_surg', 'p_cl', 'p_pl', 'p_uc', 'p_mv', 'p_has_hai', 'p_has_amu'],
  tbl_hosp_data: ['h_type'], tbl_amu: ['amu_atc', 'amu_ind', 'amu_dia', 'amu_rou'] };
// 0.42 H3: campul -> cum se rezolva prin harta (helicwin_code_map.js); fara intrare = fara harta (ir_ab1 / ir_ab2)
const RESOLVE = { 'i_mo': 'resolveHaiMo', 'i_site': 'resolveHaiSite', 'ir_sir1': 'resolveIrSir1', 'ir_sir2': 'resolveIrSir2', 'ir_pdr': 'resolveIrPdr',
  'i_ori': 'HWN_HAI_ORI', 'i_b_ori': 'HWN_HAI_B_ORI', 'i_adm': 'resolveHaiAdm', 'i_id': 'resolveHaiDevice', 'i_currentward': 'resolveHaiCurWard',
  'i_vasopressor': 'resolveHaiVaso', 'w_spec': 'resolveWSpec', 'w_conspec': 'resolveWConspec', 'h_type': 'resolveHType', 'p_sex': 'resolveGender',
  'p_mccabe': 'resolvePMcCabe', 'p_surg': 'resolvePSurg', 'p_cl': 'resolveYesNo', 'p_pl': 'resolveYesNo', 'p_uc': 'resolveYesNo', 'p_mv': 'resolveYesNo',
  'p_has_hai': 'resolveYesNo', 'p_has_amu': 'resolveYesNo', 'amu_atc': 'resolveAmuAtc', 'amu_ind': 'resolveAmuInd', 'amu_dia': 'resolveAmuDia', 'amu_rou': 'resolveAmuRou' };
function withCode(ctx, col, v) {
  if (v === null || v === undefined || v === '') return '(empty)';
  if (typeof v !== 'number') return String(v);
  const CM = ctx.HelicWinCodeMap, k = RESOLVE[col];
  if (!CM || !k) return String(v);
  let c = typeof CM[k] === 'function' ? CM[k](v) : (CM[k] && CM[k][v]);
  if (c === undefined || (typeof c === 'string' && c.indexOf('HW:') === 0)) c = '?';
  return v + '=' + (c === null ? 'null' : c);
}
const SECRET_COL = /name|nume|cnp|birth|dob|nast|nasc|int_pat_code|adresa|address|phone|telefon/i;

function shapeReport(ctx, tables) {
  const isSettings = n => /^(tbl_)?settings$/i.test(n);
  const cnt = a => { const o = {}; a.forEach(x => { const k = String(x); o[k] = (o[k] || 0) + 1; }); return o; };
  const out = { tables: {}, schemaVersion: null, studies: [], codedFields: {}, ir: null };
  Object.keys(tables).sort().forEach(n => {
    const rows = tables[n] || [];
    out.tables[n] = isSettings(n) ? { rows: rows.length, note: 'contents not shown' } : { rows: rows.length, columns: rows.length ? Object.keys(rows[0]) : [] };
  });
  const st = ctx.helicwinStudies(tables);
  out.studies = st.map(s => {
    let x = null, err = null;
    try { x = ctx.helicwinIR(tables, s.index, {}); } catch (e) { err = e.message; }
    const mk = x ? ctx.ppsMarkerCounts(x) : null;
    return { study: s.index + 1, start: s.start, end: s.end, year: s.year, patients: s.patients,
      ir: x ? { wards: x.wards.length, patients: x.patients.length, hais: x.hais.length, resistance: x.resistance.length, amu: x.amu.length, warnings: x._source.warnings,
        markerCounts: mk, irNotes: typeof ctx.ppsMarkerIrNotes === 'function' ? ctx.ppsMarkerIrNotes(mk, true) : [] } : { error: err } };
  });
  Object.keys(CODED).forEach(t => { if (!tables[t]) return; CODED[t].forEach(c => {
    const vals = tables[t].map(r => r[c]).filter(v => v !== undefined);
    if (vals.length) out.codedFields[t + '.' + c] = cnt(vals.map(v => withCode(ctx, c, v)));
  }); });
  // IR pe ultimul studiu (sau pe singurul): codurile, markerii, PDR
  if (st.length) {
    const ir = ctx.helicwinIR(tables, st[st.length - 1].index, {});
    out.schemaVersion = ir._source.schemaVersion;
    out.ir = { study: ir._source.study, schema: ir._schema, adapter: ir._source.adapter, hospitalFields: Object.keys(ir.hospital),
      wardSpecialties: cnt(ir.wards.map(w => w.specialty)), microorganisms: cnt(ir.resistance.map(r => r.microorganism)),
      groups: cnt(ir.resistance.map(r => ctx.ppsMoGroup(r.microorganism))),
      markers: cnt(ir.resistance.flatMap(r => [r.marker1, r.marker2]).filter(Boolean).map(m => m.antibiotic + ':' + m.sir)),
      pdr: cnt(ir.resistance.map(r => String(r.pdr))), sites: cnt(ir.hais.map(h => h.site)), indications: cnt(ir.amu.map(a => a.indication)),
      unresolvedAtc: ir.amu.filter(a => /^HW:/.test(a.atc || '')).length, atcName: ir.amu.filter(a => a.atcName).length,
      markerCounts: ctx.ppsMarkerCounts(ir) };
  }
  const text = JSON.stringify(out, null, 1);
  // plasa: valorile text care nu au voie sa iasa
  const secret = new Set(), add = v => { if (typeof v === 'string' && v.trim().length >= 3 && !/^\d+([.,]\d+)?$/.test(v.trim())) secret.add(v.trim()); };
  Object.keys(tables).forEach(n => (tables[n] || []).forEach(r => Object.keys(r).forEach(c => {
    if (isSettings(n)) { if (typeof r[c] === 'string' && r[c].trim().length >= 5) add(r[c]); return; }
    if ((n === 'tbl_hosp' && /^h_(name|code)$/.test(c)) || (n === 'tbl_ward' && /^w_(name|code)$/.test(c)) || SECRET_COL.test(c)) add(r[c]);
  })));
  if (out.schemaVersion) secret.delete(String(out.schemaVersion).trim());
  const leak = [...secret].filter(v => text.indexOf(v) >= 0);
  return leak.length ? { leak: leak.length } : { text };
}

module.exports = { shapeReport, loadCtx };

if (require.main === module) {
  (async () => {
    if (!process.argv[2]) { console.log('Utilizare: node dev-tools/eu-tools/mdb_shape.js <export.mdb|.zip>'); process.exit(2); }
    const ctx = loadCtx();
    const b = fs.readFileSync(process.argv[2]);
    const tb = await ctx.readHelicWinTables(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    const r = shapeReport(ctx, tb.tables);
    if (r.leak) { console.log('OPRIT: iesirea ar contine ' + r.leak + ' valori care nu au voie sa iasa; nu se scrie nimic.'); process.exit(3); }
    console.log(r.text);
  })().catch(e => { console.log('ERROR', e.message); process.exit(1); });
}
