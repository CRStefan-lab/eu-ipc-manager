// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// crossnum.js (1.0 G0-a) — cifrele care trebuie sa se lege intre pagini si rapoarte, pe o captura (capture.js + normcap.py) a demo-ului
// englezesc. Fiecare indicator are o numaratoare „bruta” din fisierul demo (fara functiile aplicatiei) si extractoare pe unitati (pagina /
// tab / document Word), fiecare cu eticheta din text. Raporteaza, pe indicator: valorile gasite, unitatile care nu se potrivesc cu numaratoarea
// bruta (sau, unde aplicatia calculeaza singura — DDD, AWaRe —, intre ele), formatele diferite si extractoarele care n-au gasit nimic
// (eticheta schimbata = de actualizat unealta). Iesirea: JSON pe stdout, rezumatul pe stderr; cod 1 daca un indicator nu se leaga.
// Uz: node crossnum.js <captura.json> <demo.json> [an=2026] [trimestru=3]
'use strict';
const fs = require('fs');
const [capF, demoF, yArg, qArg] = process.argv.slice(2);
const cap = JSON.parse(fs.readFileSync(capF, 'utf8'));
const D = JSON.parse(fs.readFileSync(demoF, 'utf8'));
const Y = +(yArg || 2026), Q = +(qArg || 3);
const T = cap.text.en, DOC = cap.docs.en;
const unit = (p, tab) => { const v = T[p]; if (!v) return ''; if (typeof v === 'string') return v; if (!tab) return v.main || ''; const k = Object.keys(v.tabs || {}).find(x => x.includes(tab)); return k ? v.tabs[k] : ''; };
const doc = k => { const v = DOC[k]; return !v ? '' : typeof v === 'string' ? v : (v.text || ''); };
const num = s => s == null ? null : +String(s).replace(/,/g, '');
// ── numaratorile brute, din demo ──
const ha = (D.hospital_activity || []).find(h => h.year === Y) || { months: [] };
const sumM = (k, m1, m2) => ha.months.slice(m1 - 1, m2).reduce((a, m) => a + (+m[k] || 0), 0);
const lastData = ha.months.reduce((a, m, i) => (+m.omzile > 0 ? i + 1 : a), 0);
const iaY = (D.iaam || []).filter(r => r.year === Y && r.classification !== 'infirmat');
const iaQ = iaY.filter(r => Math.ceil(r.month / 3) === Q);
const pd = sumM('omzile', 1, 12), disch = sumM('externati', 1, 12);
const pdQ = sumM('omzile', 3 * Q - 2, 3 * Q), dischQ = sumM('externati', 3 * Q - 2, 3 * Q);
const au = (D.autocontrol || []).filter(r => r.year === Y);
const wKeys = Object.keys((D.deseuri || [])[0] || {}).filter(k => /^w\d+$/.test(k));
const waste = (D.deseuri || []).filter(r => r.year === Y).reduce((a, r) => a + wKeys.reduce((b, k) => b + (+r[k] || 0), 0), 0);
const audY = (D.audits || []).filter(r => r.year === Y);
const audPct = audY.filter(r => r.compliance_pct != null && r.compliance_pct !== '');
const trY = (D.trainings || []).filter(r => r.year === Y);
const r2 = x => Math.round(x * 100) / 100;
const RAW = {
  hai_cases: iaY.length, hai_rate: r2(iaY.length / pd * 1000), pd, disch,
  hai_cases_q: iaQ.length, hai_rate_q: r2(iaQ.length / pdQ * 1000), pd_q: pdQ, disch_q: dischQ,
  qc_n: au.length, qc_pct: Math.round(au.filter(r => r.result === 'conform').length / au.length * 1000) / 10,
  waste_kg: Math.round(waste * 10) / 10, waste_per1000: r2(waste / pd * 1000),
  audits_n: audY.length, audits_pct: Math.round(audPct.reduce((a, r) => a + +r.compliance_pct, 0) / audPct.length * 10) / 10,
  trainings_n: trY.length,
  hai_mdr: iaY.filter(r => r.mdr === true || r.mdr === 'da' || r.mdr === 'yes').length,
  outbreaks_n: (D.outbreaks || []).filter(r => r.year === Y).length,
  ddd100: null, access_pct: null,   // DDD si AWaRe se calculeaza din ATC + grame (calcDDD); fara a doua implementare aici: doar consistenta
  waste_q_kg: Math.round((D.deseuri || []).filter(r => r.year === Y && Math.ceil(r.month / 3) === Q).reduce((a, r) => a + wKeys.reduce((b, k) => b + (+r[k] || 0), 0), 0) * 10) / 10
};
// ── extractoarele: [indicator, unitate, regex (grupul 1 = valoarea)] ──
const X = [
  // 1.3: randurile „dashboard” se citesc din povestea si din tabelul vederii „Situatia” (dash_situatia.js); numarul instruirilor nu mai e acolo
  ['hai_cases', 'dashboard', unit('dashboard'), /(\d+) cases of HAI recorded/],
  ['hai_cases', 'statistici KPI', unit('statistici'), /HAI CASES \d{4}\n(\d+)/],
  ['hai_cases', 'statistici ANNUAL', unit('statistici'), /\nANNUAL\t(\d+)\t/],
  ['hai_cases', 'DOC Raport Anual', doc('genRaportAnualWord'), /In \d{4}(?: \([^)]*\))?, ([\d,]+) healthcare-associated infection/],   // 1.0 F3: cu sau fara „(Jan–Nov)”
  ['hai_cases', 'DOC Analiza IAAM', doc('genAnalizaIAAMWord'), /In \d{4}(?: \([^)]*\))?, ([\d,]+) healthcare-associated infection/],   // 1.0 F3
  ['hai_cases', 'DOC PV', doc('genPVCPIAAM'), /In \d{4}, ([\d,]+) healthcare-associated infection/],
  ['hai_cases', 'DOC Raport Anual origine', doc('genRaportAnualWord'), /Of ([\d,]+) cases: /],
  ['hai_cases', 'multian', unit('multian'), /\nTotal HAI cases\t[\d,]+\t([\d,]+)\t/],
  ['hai_cases', 'focare (numitorul „of N HAI cases”)', unit('focare'), /of ([\d,]+) HAI cases/],
  ['outbreaks_n', 'focare', unit('focare'), /TOTAL OUTBREAKS\n(\d+)/],
  ['outbreaks_n', 'DOC Raport Anual', doc('genRaportAnualWord'), /(\d+) outbreaks recorded/],
  ['ddd100', 'consum', unit('consum_atb'), /TOTAL DDD\/100 PATIENT-DAYS\n([\d.]+)/],
  ['ddd100', 'consum ESAC', unit('consum_atb'), /Hospital: ([\d.]+) DDD\/100/],
  ['ddd100', 'DOC Consum', doc('genConsumATBWord'), /Total DDD\/100 patient-days\n([\d.]+)/],
  ['ddd100', 'DOC Raport Anual', doc('genRaportAnualWord'), /DDD\/100 patient-days: ([\d.]+)/],
  ['ddd100', 'DOC PV', doc('genPVCPIAAM'), /DDD\/100 patient-days: ([\d.]+)/],
  ['access_pct', 'consum', unit('consum_atb'), /% ACCESS\n([\d.]+)%/],
  ['access_pct', 'DOC Consum', doc('genConsumATBWord'), /% Access \(AWaRe\)\n([\d.]+)%/],
  ['access_pct', 'DOC Raport Anual', doc('genRaportAnualWord'), /DDD\/100 patient-days: [\d.]+ \| Access: ([\d.]+)%/],
  ['access_pct', 'DOC PV', doc('genPVCPIAAM'), /DDD\/100 patient-days: [\d.]+ \| Access: ([\d.]+)%/],
  ['audits_n', 'audituri', unit('audituri'), /TOTAL AUDITS\n(\d+)/],
  ['audits_pct', 'audituri', unit('audituri'), /AVERAGE COMPLIANCE\n([\d.]+)%/],
  ['trainings_n', 'instruire', unit('instruire'), /TOTAL TRAININGS\n(\d+)/],
  ['trainings_n', 'DOC Raport Anual', doc('genRaportAnualWord'), /(\d+) training sessions/],
  ['waste_per1000', 'DOC Analiza Deseuri', doc('genAnalizaDesWord'), /Indicator: ([\d,.]+) kg waste\/1000 patient-days/],   // 1.0 G0-c: aceeasi unitate ca restul
  ['waste_q_kg', 'DOC Trimestrial', doc('genTrimestrial'), /\n([\d,.]+) kg \(/],
  ['hai_rate', 'dashboard', unit('dashboard'), /HAI per 1000 patient-days\s+([\d.]+)/],
  ['hai_rate', 'statistici KPI', unit('statistici'), /HAI \/ 1000 PATIENT-DAYS\n([\d.]+)/],
  ['hai_rate', 'statistici rata', unit('statistici'), /RATE \/ 1000 PATIENT-DAYS\n([\d.]+)/],
  ['hai_rate', 'statistici ANNUAL', unit('statistici'), /\nANNUAL\t\d+\t[\d,]+\t[\d.]+\t([\d.]+)/],
  ['hai_rate', 'DOC Raport Anual', doc('genRaportAnualWord'), /incidence rate is ([\d.]+)/],
  ['hai_rate', 'DOC Analiza IAAM', doc('genAnalizaIAAMWord'), /incidence rate is ([\d.]+)/],
  ['hai_rate', 'DOC PV', doc('genPVCPIAAM'), /incidence rate is ([\d.]+)/],
  ['pd', 'statistici', unit('statistici'), /TOTAL PATIENT-DAYS\n([\d,]+)/],
  ['pd', 'statistici rata', unit('statistici'), /(?:\n|· )([\d,]+) patient-days\n/],   // 1.0 G3 N2 (ii): sub cifra poate sta „Jan–Sep (38 cases) · ” inaintea zilelor
  ['pd', 'DOC PV', doc('genPVCPIAAM'), /In \d{4}: ([\d,]+) patient-days/],
  ['pd', 'DOC Raport Anual (suma lunilor din tabelul 1)', (doc('genRaportAnualWord').split('Hospital Activity')[1] || '').split('\n\n\n')[0]
    .split('\n').reduce((a, l, i, L) => /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(l) && /^[\d,]+$/.test(L[i + 1] || '') ? a + num(L[i + 1]) : a, 0).toLocaleString('en-GB') + '\n', /^([\d,]+)\n/],   // suma o face unealta: scrisa ca in engleza, ca sa nu apara ca „format diferit”
  ['disch', 'statistici', unit('statistici'), /TOTAL DISCHARGES\n([\d,]+)/],
  ['disch', 'statistici rata', unit('statistici'), /\n([\d,]+) discharges\n/],
  ['disch', 'DOC PV', doc('genPVCPIAAM'), /patient-days, ([\d,]+) discharges/],
  ['hai_cases_q', 'statistici Q', unit('statistici'), new RegExp('\\nQ' + Q + '\\t(\\d+)\\t')],
  ['hai_cases_q', 'DOC Trimestrial', doc('genTrimestrial'), /In Q\d \d{4}, ([\d,]+) healthcare-associated/],
  ['hai_cases_q', 'DOC Trimestrial origine', doc('genTrimestrial'), /Of ([\d,]+) cases: /],
  ['hai_rate_q', 'statistici Q', unit('statistici'), new RegExp('\\nQ' + Q + '\\t\\d+\\t[\\d,]+\\t[\\d.]+\\t([\\d.]+)')],
  ['hai_rate_q', 'DOC Trimestrial', doc('genTrimestrial'), /incidence rate is ([\d.]+)/],
  ['pd_q', 'DOC Trimestrial', doc('genTrimestrial'), /In Q\d \d{4}: ([\d,]+) patient-days/],
  ['disch_q', 'statistici Q', unit('statistici'), new RegExp('\\nQ' + Q + '\\t\\d+\\t([\\d,]+)\\t')],
  ['disch_q', 'DOC Trimestrial', doc('genTrimestrial'), /patient-days, ([\d,]+) discharges/],
  ['qc_n', 'dashboard', unit('dashboard'), /Microbiological samples, compliant\s+([\d,]+) samples/],
  ['qc_n', 'autocontrol home', unit('autocontrol', 'home'), /MICROBIOLOGICAL SAMPLES\n[\d.]+%\n([\d,]+) samples/],
  ['qc_n', 'autocontrol micro', unit('autocontrol', 'micro'), /TOTAL SAMPLES \(FULL YEAR\)\n([\d,]+)/],
  ['qc_n', 'DOC Raport Anual', doc('genRaportAnualWord'), /In \d{4}, ([\d,]+) microbiological samples/],
  ['qc_n', 'DOC Analiza Auto', doc('genAnalizaAutoWord'), /In \d{4}, ([\d,]+) microbiological samples/],
  ['qc_pct', 'dashboard', unit('dashboard'), /Microbiological samples, compliant\s+[\d,]+ samples(?:, \d+ non-compliant)?\s+([\d.]+)%/],
  ['qc_pct', 'autocontrol home', unit('autocontrol', 'home'), /MICROBIOLOGICAL SAMPLES\n([\d.]+)%/],
  ['qc_pct', 'autocontrol micro', unit('autocontrol', 'micro'), /COMPLIANCE\n([\d.]+)%/],   // 1.0 F3: eticheta de la G5-a
  ['qc_pct', 'DOC Raport Anual', doc('genRaportAnualWord'), /Overall compliance rate: ([\d.]+)%/],
  ['qc_pct', 'DOC Analiza Auto', doc('genAnalizaAutoWord'), /Overall compliance rate: ([\d.]+)%/],
  ['waste_kg', 'dashboard', unit('dashboard'), /Waste, kg\s+([\d,.]+)/],
  ['waste_kg', 'deseuri', unit('deseuri'), /TOTAL WASTE\n([\d,.]+) kg/],
  ['waste_kg', 'DOC PV', doc('genPVCPIAAM'), /\n([\d,.]+) kg \(/],
  ['waste_kg', 'DOC Analiza Deseuri', doc('genAnalizaDesWord'), /Total medical waste \d{4}: ([\d,.]+) kg/],
  ['waste_per1000', 'dashboard', unit('dashboard'), /Waste, kg per 1000 patient-days\s+([\d,.]+)/],
  ['waste_per1000', 'statistici', unit('statistici'), /KG WASTE \/ 1000 PATIENT-DAYS\n([\d,.]+)/],
  ['waste_per1000', 'DOC PV', doc('genPVCPIAAM'), /kg \(([\d,.]+)\/1000 patient-days\)/],
  ['waste_per1000', 'DOC Raport Anual', doc('genRaportAnualWord'), /Indicators: ([\d,.]+) kg waste\/1000 patient-days/],
  ['audits_n', 'dashboard', unit('dashboard'), /Average audit compliance\s+(\d+) audits/],
  ['audits_n', 'DOC Raport Anual tabel', doc('genRaportAnualWord'), /Total audits: (\d+)/],
  ['audits_n', 'DOC Raport Anual concluzie', doc('genRaportAnualWord'), /In \d{4}, (\d+) IPC audits/],
  ['audits_pct', 'dashboard', unit('dashboard'), /Average audit compliance\s+\d+ audits\s+([\d.]+)%/],
  ['audits_pct', 'DOC Raport Anual tabel', doc('genRaportAnualWord'), /Total audits: \d+ \| Mean compliance: ([\d.]+)%/],
  ['audits_pct', 'DOC Raport Anual concluzie', doc('genRaportAnualWord'), /IPC audits were carried out\. Mean compliance: ([\d.]+)%/],
  ['hai_mdr', 'DOC Raport Anual', doc('genRaportAnualWord'), /Multidrug-resistant organisms \(MDR\): (\d+) cases?/],
  ['hai_mdr', 'DOC Analiza IAAM', doc('genAnalizaIAAMWord'), /Multidrug-resistant organisms \(MDR\): (\d+) cases?/],
];
const out = { capture: capF, year: Y, quarter: Q, lastMonthWithData: lastData, raw: RAW, indicators: {} };
let bad = 0, miss = 0;
for (const [k, u, txt, re] of X) {
  const m = txt && txt.match(re);
  const o = out.indicators[k] || (out.indicators[k] = { raw: RAW[k], units: {} });
  if (!m) { o.units[u] = 'NEGASIT'; miss++; continue; }
  o.units[u] = { shown: m[1], value: num(m[1]) };
}
for (const k in out.indicators) {
  const o = out.indicators[k], vals = Object.values(o.units).filter(v => v !== 'NEGASIT');
  const tol = v => Math.abs(v.value - o.raw) <= (Number.isInteger(o.raw) && Number.isInteger(v.value) ? 0 : Math.max(0.051, Math.abs(o.raw) * 0.0005));
  // fara numaratoare bruta (DDD, AWaRe): unitatile se compara cu prima unitate gasita, cu aceeasi toleranta
  const ref = o.raw != null && !isNaN(o.raw) ? null : vals[0];
  const tolRef = v => Math.abs(v.value - ref.value) <= Math.max(0.051, Math.abs(ref.value) * 0.0005);
  o.mismatch = ref ? vals.filter(v => !tolRef(v)).map(v => v.shown) : vals.filter(v => !tol(v)).map(v => v.shown);
  const shown = [...new Set(vals.map(v => v.shown))];
  o.formats = shown.length > 1 ? shown : [];
  if (o.mismatch.length) bad++;
}
console.log(JSON.stringify(out, null, 1));
process.exitCode = bad ? 1 : 0;
console.error('indicatori: ' + Object.keys(out.indicators).length + ', extractoare: ' + X.length + ', fara potrivire: ' + miss + ', indicatori cu valori diferite de numaratoarea bruta: ' + bad);
