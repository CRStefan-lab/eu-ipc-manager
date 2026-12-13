// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: biocides — product catalogue (CFG.biocide_products), budget, stock movements 2025 and 2026.
// Config keys: biocide_products, biocide_budget. Store: biocide.
//
// Product: the object the app builds when a product is created and edited (biocide.js
// bioQuickAddProductSave + bioSaveProduct; config_page.js adds in_stock):
//   {id, name, code, product_type (TP1/TP2/TP4/TP14/TP18/TP22), unit (buc/flacon/bidon/cutie/tablete/
//    L/mL/kg/g), manufacturer, distributor, in_stock, avize:[{nr,date_issued,date_expiry}],
//    documents:{aviz:[],fisa_tehnica:[],sds:[],alte_doc:[]}, active_substances, validity_opened:{value,
//    conditions}, water_req, warnings:[ids], usage_profiles:[{use,level,concentration,dose,
//    contact_time,technique,protocol}]}
// Protocol fields are copied from the generic template exactly as _applyBioTemplate() does when a
// product is created (only empty fields), except where a product-specific value is set below.
// Empty protocol fields are omitted: bioSaveProduct deletes them rather than storing ''.
// The soap does NOT take its template profile: that template still claims a chlorhexidine soap is
// sporicidal (open content issue, see CLAUDE.md); it gets its own profile instead.
// Documents stay empty: they are files on disk, which a backup cannot bring.
//
// Movement: saveBio() in biocide.js:
//   {id, year, month, type ('stoc_initial'|'intrare'|'iesire'), product_id, product_name, product_type,
//    unit, lot, quantity, value_lei, manufacturer, distributor} (+ notes, kept but not displayed)
// value_lei is the value of the whole line; the app has no unit-price field, so here value =
// quantity x a fixed price per product. Consumption = 'iesire'. Stock = opening + receipts - issues,
// summed over the year (biocide.js); the 2026 opening stock is the 2025 closing stock.
// Receipts: in any month whose opening stock is below the reorder point, before that month's issues.
// Issues never exceed the stock. Lots are tracked first-in first-out.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const C = require('./common');

// Generic protocol templates, read from the app (Romanian texts: the demo config has lang 'ro').
const TPL = (() => {
  const box = { COUNTRY: { app: { defaultLang: 'ro' } } };
  vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'js', 'data_biocide_templates.js'), 'utf8') + '\nthis.T = BIO_USAGE_TEMPLATES;', box);
  return box.T;
})();
function applyTemplate(p, key) {   // same rules as _applyBioTemplate (biocide.js)
  const t = TPL[key];
  if (!t) throw new Error('biocide template ' + key + ' not found');
  if (!p.active_substances && t.active_substances) p.active_substances = t.active_substances;
  if (!p.validity_opened && t.validity_opened) p.validity_opened = JSON.parse(JSON.stringify(t.validity_opened));
  if ((!p.warnings || !p.warnings.length) && t.warnings && t.warnings.length) p.warnings = t.warnings.slice();
  if (!p.water_req && t.water_req) p.water_req = t.water_req;
  if (!p.product_type && t.tp_hint) p.product_type = t.tp_hint;
  if (!p.unit && t.default_um) p.unit = t.default_um;
  if ((!p.usage_profiles || !p.usage_profiles.length) && t.usage_profiles && t.usage_profiles.length) p.usage_profiles = JSON.parse(JSON.stringify(t.usage_profiles));
  return p;
}

// Authorisation dates relative to DEMO_TODAY (2026-09-30): the soap's expired a month before, the skin
// antiseptic's expires within 30 days, the others are valid.
// [key, name (contains the template keywords, so the usage guide groups it), code, TP, unit,
//  manufacturer, distributor, aviz, template key or null, product-specific fields]
const PRODUCTS = [
  ['gel', 'Manisept Gel hidroalcoolic maini 1L', 'BIO-01', 'TP1', 'flacon', 'Demochim Pharma SRL', 'MedDistrib Exemplu SRL',
    { nr: 'DEMO-0412/BIO/2024', date_issued: '2024-03-11', date_expiry: '2027-03-10' }, 'tp1_gel_maini',
    { active_substances: 'Etanol 70% + propan-2-ol 10% + glicerina', validity_opened: { value: '12 luni de la deschidere', conditions: '5-30°C, ferit de foc' } }],
  ['sap', 'Dermasan Sapun lichid antiseptic 5L', 'BIO-02', 'TP1', 'bidon', 'Demochim Pharma SRL', 'MedDistrib Exemplu SRL',
    { nr: 'DEMO-0187/BIO/2021', date_issued: '2021-09-01', date_expiry: '2026-08-31' }, null,
    { active_substances: 'Clorhexidina digluconat 4%', validity_opened: { value: 'conform eticheta', conditions: '5-30°C' },
      usage_profiles: [{ use: 'maini', level: 'maini_spalare', concentration: 'nediluat', dose: '3-5 ml', contact_time: '60 sec',
        technique: 'spalare cu apa, frecare, clatire, uscare cu prosop de unica folosinta',
        protocol: 'Maini vizibil murdare, dupa contact cu lichide biologice, inainte de proceduri aseptice. In focar de C. difficile spalarea cu apa si sapun indeparteaza mecanic sporii; sapunul nu este sporicid.' }] }],
  ['teg', 'Tegusept Antiseptic tegument alcool 70 1L', 'BIO-03', 'TP1', 'flacon', 'Farmades Demo SRL', 'MedDistrib Exemplu SRL',
    { nr: 'DEMO-0955/BIO/2021', date_issued: '2021-10-21', date_expiry: '2026-10-20' }, 'tp1_antiseptic_tegument',
    { active_substances: 'Etanol 70% + clorhexidina digluconat 0,5%' }],
  ['clor', 'Clorotab Tablete clor 2,5 g (cutie 300 tbl)', 'BIO-04', 'TP2', 'cutie', 'Clorind Exemplu SA', 'Igienmed Demo SRL',
    { nr: 'DEMO-0233/BIO/2023', date_issued: '2023-05-15', date_expiry: '2028-05-14' }, 'tp2_supr_clor', {}],
  ['qac', 'Quatersan DDAC concentrat suprafete 1L', 'BIO-05', 'TP2', 'flacon', 'Farmades Demo SRL', 'Igienmed Demo SRL',
    { nr: 'DEMO-0671/BIO/2025', date_issued: '2025-02-03', date_expiry: '2030-02-02' }, 'tp2_supr_qac',
    { active_substances: 'DDAC 17% + clorura de benzalconiu 4,5%' }],
  ['serv', 'Medwipe Servetele dezinfectante echipamente (cutie 100)', 'BIO-06', 'TP2', 'cutie', 'Wipex Demo GmbH', 'MedDistrib Exemplu SRL',
    { nr: 'DEMO-0718/BIO/2024', date_issued: '2024-06-20', date_expiry: '2029-06-19' }, 'tp2_echip_servetele', {}],
  ['instr', 'Instrusept Solutie instrumentar 5L', 'BIO-07', 'TP2', 'bidon', 'Demochim Pharma SRL', 'Igienmed Demo SRL',
    { nr: 'DEMO-0340/BIO/2023', date_issued: '2023-09-12', date_expiry: '2028-09-11' }, 'tp2_instr_imersie', {}],
  ['alim', 'Alimsan Dezinfectant bucatarie QAC 5L', 'BIO-08', 'TP4', 'bidon', 'Clorind Exemplu SA', 'Igienmed Demo SRL',
    { nr: 'DEMO-0502/BIO/2025', date_issued: '2025-04-01', date_expiry: '2030-03-31' }, 'tp4_alim_qac', {}]
];

// [price lei per unit, issued per month 2025 [min,max], 2026 [min,max], opening stock 01.2025,
//  order quantity, reorder point, winter uplift (Dec-Feb)]
// About 75 L of hand rub a month (~15 L per 1000 patient-days), slightly lower in 2025.
const PLAN = {
  gel:   [26.5,  [60, 78], [65, 85], 140, 240, 100, 1.10],
  sap:   [84,    [8, 12],  [8, 12],  22,  36,  14,  1.00],
  teg:   [21.8,  [25, 35], [25, 35], 55,  90,  40,  1.00],
  clor:  [86,    [9, 14],  [9, 14],  24,  36,  16,  1.10],
  qac:   [57.5,  [16, 24], [16, 24], 38,  60,  26,  1.05],
  serv:  [31.9,  [26, 38], [28, 40], 66,  110, 45,  1.00],
  instr: [238,   [3, 5],   [3, 5],   9,   15,  6,   1.00],
  alim:  [139,   [1, 3],   [1, 3],   5,   9,   4,   1.00]
};
const BUDGET = 110000;   // lei/year; a full year of consumption is about 85-90 % of it

const r2 = v => Math.round(v * 100) / 100;

function buildProducts() {
  return PRODUCTS.map(([key, name, code, tp, unit, mfr, dist, aviz, tpl, extra]) => {
    const p = {
      id: 'bio_demo_' + key, name: name, code: code, product_type: tp, unit: unit,
      manufacturer: mfr, distributor: dist, in_stock: true,
      avize: [Object.assign({}, aviz)],
      documents: { aviz: [], fisa_tehnica: [], sds: [], alte_doc: [] }
    };
    Object.assign(p, JSON.parse(JSON.stringify(extra)));
    if (tpl) applyTemplate(p, tpl);
    return p;
  });
}

function buildMovements(products) {
  const out = [];
  products.forEach((p, pi) => {
    const key = p.id.replace('bio_demo_', '');
    const [price, r25, r26, open25, orderQ, rop, winter] = PLAN[key];
    const rng = C.mkRng(6100 + pi);
    const base = { product_id: p.id, product_name: p.name, product_type: p.product_type, unit: p.unit, manufacturer: p.manufacturer, distributor: p.distributor };
    let batches = [];       // FIFO: [{lot, q}]
    let lotN = 0;
    const newLot = y => 'L' + String(y).slice(2) + '-' + key.toUpperCase() + '-' + C.pad(++lotN);
    const stock = () => batches.reduce((t, b) => t + b.q, 0);
    const mv = (year, m, type, suffix, fields) => out.push(Object.assign({ id: 'bio_demo_mv_' + year + '_' + C.pad(m) + '_' + key + '_' + suffix, year: year, month: m, type: type }, base, fields));
    C.YEARS.forEach(year => {
      // opening stock: fixed for 2025, previous year's closing stock for 2026 (same lots carried over)
      if (year === 2025) batches = [{ lot: newLot(2024), q: open25 }];
      const q0 = stock();
      mv(year, 1, 'stoc_initial', 'si', { lot: batches.map(b => b.lot).join(', '), quantity: q0, value_lei: r2(q0 * price), notes: 'Stoc la 01.01.' + year });
      const range = year === 2025 ? r25 : r26;
      C.months(year).forEach(m => {
        if (stock() < rop) {
          const lot = newLot(year);
          batches.push({ lot: lot, q: orderQ });
          mv(year, m, 'intrare', 'in', { lot: lot, quantity: orderQ, value_lei: r2(orderQ * price) });
        }
        const f = (m === 12 || m <= 2) ? winter : 1;
        let q = Math.min(Math.round(rng.int(range[0], range[1]) * f), stock());
        const lots = [];
        let left = q;
        while (left > 0) {
          const b = batches[0];
          const take = Math.min(b.q, left);
          b.q -= take; left -= take;
          if (lots.indexOf(b.lot) < 0) lots.push(b.lot);
          if (b.q === 0) batches.shift();
        }
        mv(year, m, 'iesire', 'ie', { lot: lots.join(', '), quantity: q, value_lei: r2(q * price) });
      });
    });
  });
  return out;
}

module.exports = function build(ctx) {
  const products = buildProducts();
  return {
    stores: { biocide: buildMovements(products) },
    config: { biocide_products: products, biocide_budget: BUDGET }
  };
};
module.exports.PLAN = PLAN;
