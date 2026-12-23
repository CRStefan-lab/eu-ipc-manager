// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// dev-tools/test_pure.js — testele pe logica pura (0.42, D1): functiile aplicatiei chemate pe contextul COMPLET (toate fisierele din
// src/index.html in ordinea lor, fara init.js; dev-tools/eu-tools/app_ctx.js), nu pe felii taiate din sursa si nu prin regex pe cod.
//
// Rulare:  node dev-tools/test_pure.js [--json]
// Il cheama test_xdr_engine.js ca proces copil, cu TZ=Europe/Bucharest in mediu (D1: testele pe schimbarea orei nu depind de
// calculator), iar numarul lui intra in totalul suitei. Singur, isi pune fusul daca lipseste.
//
// PURE_KNOWN (D2, tiparul RO_DIFF din ro_suite/run.js): un test scrie valoarea CORECTA; cand codul de azi da altceva si diferenta e
// cunoscuta, intrarea din lista spune valoarea de azi, motivul, data si cine a decis. Testul iese „cunoscut”, nu „esuat”, dar numai cu
// exact valoarea declarata: o valoare noua pica, o reparare (valoarea corecta) pica si ea pana se scoate intrarea, iar o intrare fara
// test pica. Asa o reparare se vede si se declara in commitul care o face.
'use strict';
if (process.env.TZ !== 'Europe/Bucharest') process.env.TZ = 'Europe/Bucharest';
const { appCtx } = require('./eu-tools/app_ctx.js');
const JSON_OUT = process.argv.indexOf('--json') >= 0;

const PURE_KNOWN = {
  // 0.42 (Q3): cele sase intrari parseDate (30.02 ISO, 31.02.2026, 00.00.2026, 12/31/2026, 1.3.26, serialul 46000) au iesit: D3 le-a reparat
  "parseLocalNum: '1,234' (virgula urmata de 3 cifre) -> 1234 in citirea englezeasca": { got: '1.234', date: '2026-11-02', by: 'Fable, VERIFICARE_0.42 D3',
    why: 'regula romaneasca, intentionata (v13.97): virgula singura = zecimale, punctul urmat de exact 3 cifre = mii; un fisier englezesc cu „1,234” se citeste 1,234. Ramane.' },
};

const lines = [], fails = [], known = [], usedKnown = {};
let ok = 0;
function t(name, got, want) {
  const g = String(got), w = String(want), k = PURE_KNOWN[name];
  if (k) {
    usedKnown[name] = 1;
    if (g === k.got) { known.push(name); lines.push('KNOWN ' + name + '  ->  ' + g + '   (corect: ' + (w || 'gol = null') + '; ' + k.why + ')'); return; }
    if (g === w) { fails.push(name); lines.push('FAIL  ' + name + '  ->  ' + g + '   (reparat: scoate intrarea din PURE_KNOWN)'); return; }
    fails.push(name); lines.push('FAIL  ' + name + '  ->  ' + g + '   (PURE_KNOWN spune ' + k.got + ', corect: ' + (w || 'gol = null') + ')'); return;
  }
  if (g === w) { ok++; lines.push('  OK  ' + name + '  ->  ' + g); }
  else { fails.push(name); lines.push('FAIL  ' + name + '  ->  ' + g + '   (asteptat: ' + w + ')'); }
}
const sec = s => lines.push('\n── ' + s + ' ──');

// ═════════════ Q0: helperii de date si de numere ═════════════
const en = appCtx({ lang: 'en' }), ro = appCtx({ lang: 'ro' });
const pd = (c, v) => c.$('dateISO(parseDate(' + JSON.stringify(v) + '))');

sec('parseDate / parseDateISO / dateISO (helpers.js)');
t('parseDate: ISO AAAA-LL-ZZ', pd(en, '2026-03-15'), '2026-03-15');
t('parseDate: romanesc Z.L.AAAA, Z/L/AAAA, Z-L-AAAA si fara zerouri', ['15.03.2026', '15/03/2026', '15-03-2026', '5.3.2026'].map(v => pd(en, v)).join(' '),
  '2026-03-15 2026-03-15 2026-03-15 2026-03-05');
t('parseDate: spatiile de la capete nu conteaza', pd(en, '  2026-01-02 '), '2026-01-02');
t('parseDate: ISO cu ora si Z = ziua LOCALA (22:30Z pe 28.03 = 00:30 pe 29.03 la Bucuresti)', pd(en, '2026-03-28T22:30:00Z'), '2026-03-29');
t('parseDate: un obiect Date -> miezul noptii aceleiasi zile', en.$('(function(){var d=parseDate(new Date(2026,4,7,18,45));return dateISO(d)+" "+d.getHours()+":"+d.getMinutes()})()'), '2026-05-07 0:0');
t('parseDate: marca de timp in ms (10+ cifre) -> ziua locala', pd(en, '1767225600000'), '2026-01-01');
t('parseDate: gol, null, undefined, Date invalid, text -> null', en.$('[parseDate(""),parseDate(null),parseDate(undefined),parseDate(new Date(NaN)),parseDate("abc")].map(String).join(" ")'),
  'null null null null null');
t('parseDate: luna 13 in ISO -> null', en.$('String(parseDate("2026-13-01"))'), 'null');
t('parseDate: 30 februarie (ISO) e o data imposibila -> null', pd(en, '2026-02-30'), '');
t('parseDate: 31.02.2026 e o data imposibila -> null', pd(en, '31.02.2026'), '');
t('parseDate: 00.00.2026 e o data imposibila -> null', pd(en, '00.00.2026'), '');
t('parseDate: 12/31/2026 (american, luna 31) nu se ghiceste -> null', pd(en, '12/31/2026'), '');
t('parseDate: 1.3.26 (Z.L.AA cu puncte) -> 2026-03-01', pd(en, '1.3.26'), '2026-03-01');
t('parseDate: un numar (serie Excel 46000) -> null', en.$('dateISO(parseDate(46000))'), '');
t('Q3: 29 februarie doar in an bisect (29.02.2028 da, 29.02.2027 null); 31 aprilie null, in ambele formate', ['29.02.2028', '29.02.2027', '2028-02-29', '2027-02-29', '31.04.2026', '2026-04-31', '30.04.2026']
  .map(v => pd(en, v) || 'null').join(' '), '2028-02-29 null 2028-02-29 null null null 2026-04-30');
t('Q3: „Z.L.AA” cu puncte = 20AA; cu „/” sau „-” nu se ghiceste (5/3/26 poate fi 5 martie sau 3 mai) -> null', ['5.3.26', '05.03.26', '5/3/26', '5-3-26', '31.12.99'].map(v => pd(en, v) || 'null').join(' '),
  '2026-03-05 2026-03-05 null null 2099-12-31');
t('Q3: luna 0 sau 13 si ziua 0 sau 32 -> null (ISO, romanesc, ISO cu ora)', ['2026-00-10', '2026-13-01', '32.01.2026', '10.13.2026', '0.5.2026', '2026-02-30T10:00:00Z'].map(v => pd(en, v) || 'null').join(' '),
  'null null null null null null');
t('Q3: orice numar care nu e marca de timp in ms -> null (serial Excel, an singur, zecimal, negativ); marca de timp ramane', [en.$('String(parseDate(46000))'), pd(en, '2026'), pd(en, '46000.5') || 'null',
  pd(en, '-3') || 'null', en.$('dateISO(parseDate(1767225600000))')].join(' '), 'null  null null 2026-01-01');
t('Q3: anul inca tastat (0002-05-01) ramane anul scris, nu 1902 (handlerele il ignora prin _dateIncomplete)', en.$('parseDate("0002-05-01").getFullYear()'), '2');
t('Q3: textul nativ ramane („March 1, 2026”)', pd(en, 'March 1, 2026'), '2026-03-01');
// apelantii, cate unul pe categorie din inventar (INVESTIGATIE_0.42.md §7): zile pana la termen, anul inregistrarii, starea documentului si a termenului
t('Q3 apelanti: _dlDaysLeft pe o data imposibila -> null (nu zilele pana la ziua „de dupa”)', en.at('2026-02-20T09:00:00Z', () => en.$('[String(_dlDaysLeft("2026-02-30")),String(_dlDaysLeft("12/31/2026")),_dlDaysLeft("2026-03-02")].join(" ")')),
  'null null 10');
t('Q3 apelanti: yearOfDate pe o data imposibila -> rezerva data (31.04.2025 nu mai iese 2025 prin 01.05.2025; 31.12.2025 ramane 2025)',
  en.$('[yearOfDate("31.04.2025",2030),yearOfDate("31.12.2025",2030),yearOfDate("31/12/2026",2030),yearOfDate("12/31/2026",2030)].join(" ")'), '2030 2025 2026 2030');
t('Q3 apelanti: docStatus pe o data de expirare imposibila sau americana -> starea neutra „—” (fara rezerva new Date care o ghicea)',
  en.at('2026-02-20T09:00:00Z', () => en.$('[docStatus({date_expiry:"2026-02-30"}),docStatus({date_expiry:"12/31/2026"}),docStatus({date_expiry:"2026-03-02"})].map(function(x){return x.cls+":"+x.textEn}).join(" | ")')),
  'bdg-b:— | bdg-b:— | bdg-a:10 days');
t('Q3 apelanti: deadlineStatus pe un termen imposibil -> starea neutra (statusul salvat), ca pe unul neparsabil', en.at('2026-02-20T09:00:00Z', () =>
  en.$('[deadlineStatus({due_date:"31.04.2026",status:"neinceput"}),deadlineStatus({due_date:"2026-03-02",status:"neinceput"})].map(function(x){return x.cls+":"+x.text}).join(" | ")')),
  'bdg-b:neinceput | bdg-a:10 days');
t('parseDateISO: orice format suportat -> AAAA-LL-ZZ; invalid -> null', en.$('[parseDateISO("29.02.2028"),parseDateISO("x")].map(String).join(" ")'), '2028-02-29 null');
t('dateISO: data LOCALA (nu UTC), cu zerouri; ce nu e Date valid -> gol', en.$('[dateISO(new Date(2026,0,5,23,59)),dateISO(null),dateISO("2026-01-05"),dateISO(new Date(NaN))].join("|")'),
  '2026-01-05|||');

sec('ziua de azi: todayISO / todayStart / _dlDaysLeft (ceasul fixat, Europe/Bucharest)');
t('todayISO la 00:30 ora Romaniei = ziua noua (toISOString ar da ziua precedenta)', en.at('2026-03-28T22:30:00Z', () => en.$('todayISO()')), '2026-03-29');
t('todayISO la 23:59 pe 31.12 = 31.12', en.at('2026-12-31T21:59:00Z', () => en.$('todayISO()')), '2026-12-31');
t('todayStart: miezul noptii local de azi', en.at('2026-07-15T13:20:00Z', () => en.$('(function(){var d=todayStart();return dateISO(d)+" "+d.getHours()+":"+d.getMinutes()+":"+d.getSeconds()})()')),
  '2026-07-15 0:0:0');
t('_dlDaysLeft: azi 0, maine 1, ieri -1, data neparsabila null', en.at('2026-06-10T09:00:00Z', () => en.$('[_dlDaysLeft("2026-06-10"),_dlDaysLeft("11.06.2026"),_dlDaysLeft("2026-06-09"),String(_dlDaysLeft("x"))].join(" ")')),
  '0 1 -1 null');
t('_dlDaysLeft peste trecerea la ora de vara (29.03.2026 are 23 h): 1 zi, nu 0', en.at('2026-03-28T22:30:00Z', () => en.$('_dlDaysLeft("2026-03-30")')), '1');
t('_dlDaysLeft peste trecerea la ora de iarna (25.10.2026 are 25 h): 1 zi, nu 2', en.at('2026-10-24T21:30:00Z', () => en.$('_dlDaysLeft("2026-10-26")')), '1');
t('_dlDaysLeft peste un an bisect: 28.02.2028 -> 01.03.2028 = 2 zile', en.at('2028-02-28T08:00:00Z', () => en.$('_dlDaysLeft("2028-03-01")')), '2');

sec('anul si lunile: yearOfDate / yearLastMonth / monthsComplete / periodLabel / _dateIncomplete');
t('yearOfDate: din data (ISO sau romanesc)', en.$('[yearOfDate("2025-12-31"),yearOfDate("31.12.2025")].join(" ")'), '2025 2025');
t('yearOfDate: fara data -> rezerva data, altfel anul din bara de sus (A.year)', en.$('(function(){var y=A.year;A.year=2024;var r=[yearOfDate("",2030),yearOfDate(null,null),yearOfDate("")];A.year=y;return r.map(String).join(" ")})()'),
  '2030 null 2024');
t('yearLastMonth / monthsComplete la 00:30 pe 1 ianuarie: anul nou are luna 1 inceputa si 0 incheiate; anul trecut 12 si 12; anul viitor 0',
  en.at('2025-12-31T22:30:00Z', () => en.$('[yearLastMonth(2026),monthsComplete(2026),yearLastMonth(2025),monthsComplete(2025),yearLastMonth(2027),monthsComplete(2027)].join(" ")')),
  '1 0 12 12 0 0');
t('yearLastMonth / monthsComplete pe 31 decembrie, 23:30: luna 12 inceputa, 11 incheiate', en.at('2026-12-31T21:30:00Z', () => en.$('[yearLastMonth(2026),monthsComplete(2026)].join(" ")')), '12 11');
t('periodLabel: o luna, un interval, in ambele limbi', en.$('[periodLabel(1,9),periodLabel(3,3)].join(" | ")') + ' / ' + ro.$('[periodLabel(1,9),periodLabel(12,12)].join(" | ")'),
  'Jan–Sep | Mar / ian–sep | dec');
t('_dateIncomplete: anul sub 1000 se tasteaza inca; gol si data intreaga nu', en.$('[_dateIncomplete("0202-05-01"),_dateIncomplete("0002-01-01"),_dateIncomplete("2026-05-01"),_dateIncomplete(""),_dateIncomplete(null)].join(" ")'),
  'true true false false false');

sec('numere din fisiere: parseLocalNum / _csvSplit (helpers.js)');
const pl = v => en.$('parseLocalNum(' + JSON.stringify(v) + ')');
t('parseLocalNum: formatul contabil romanesc si cel englezesc', ['12.500,00', '12,500.00', '1 234,5', '1.000.000', '1,000,000'].map(pl).join(' '), '12500 12500 1234.5 1000000 1000000');
t('parseLocalNum: zecimale cu virgula sau cu punct; negative', ['1,5', '1.5', '-3,2', '0,25'].map(pl).join(' '), '1.5 1.5 -3.2 0.25');
t('parseLocalNum: punct urmat de exact 3 cifre = separator de mii', pl('1.234'), '1234');
t("parseLocalNum: '1,234' (virgula urmata de 3 cifre) -> 1234 in citirea englezeasca", pl('1,234'), '1234');
t('parseLocalNum: gol, text, numar JS, Infinity', [pl(''), pl('abc'), en.$('parseLocalNum(7.5)'), en.$('parseLocalNum(Infinity)'), en.$('parseLocalNum(null)')].join(' '), '0 0 7.5 0 0');
t('parseLocalNum: unitatea si spatiile din celula se ignora', [pl('12,5 kg'), pl(' 1.250,75 lei ')].join(' '), '12.5 1250.75');
t('_csvSplit: campurile goale raman pe pozitie (inclusiv ultimul)', JSON.stringify(en.$('_csvSplit("a,,b,")')), '["a","","b",""]');
t('_csvSplit: virgula intre ghilimele ramane in camp; "" = ghilimele', JSON.stringify(en.$('_csvSplit(\'"a,b",c,"x ""y"" z"\')')), '["a,b","c","x \\"y\\" z"]');
t('_csvSplit: separatorul ales (;) — virgula ramane text', JSON.stringify(en.$('_csvSplit("a;1,5;;c",";")')), '["a","1,5","","c"]');

sec('numere afisate si rate: fnd / fp / rate1000 / ratePer100');
t('fnd: separatoarele limbii, zecimale fixe', en.$('fnd(1355.967,2)') + ' / ' + ro.$('fnd(1355.967,2)'), '1,355.97 / 1.355,97');
t('fnd: null, NaN, text nenumeric -> „—”; 0 ramane 0', en.$('[fnd(null,1),fnd(NaN,1),fnd("x",1),fnd(0,0)].join(" ")'), '— — — 0');
t('fp: procent cu o zecimala si separatorul limbii; fara numitor „—”', en.$('[fp(1,3),fp(0,0),fp(2,-1)].join(" | ")') + ' / ' + ro.$('fp(1,3)'), '33.3 % | — | — / 33,3 %');
t('rate1000 / ratePer100: fara numitor null (nu 0), altfel doua zecimale', en.$('[rate1000(3,0),rate1000(3,null),rate1000(3,1500),rate1000(1,3),ratePer100(0,0),ratePer100(1,3),ratePer100(0,50)].map(String).join(" ")'),
  'null null 2 333.33 null 33.33 0');

// ═════════════ Q1: functiile numite in investigatie (§1.2) ═════════════
const J = x => JSON.stringify(x);

sec('calcSPC (dashboard.js): media si limitele de control pe lunile incheiate, cu zerourile lor (D8 de la 0.32)');
t('calcSPC: 2,4,6,8 -> media 5, MR mediu 2, LSC 5 + 2,66 x 2 = 10,32, LIC taiata la 0', J(en.$('calcSPC([2,4,6,8],4)')), '{"mean":5,"ucl":10.32,"lcl":0,"degenerate":false,"n":4}');
t('calcSPC: o luna null la mijloc iese din serie (aceleasi limite ca 2,4,6,8)', J(en.$('calcSPC([2,null,4,6,8],5)')), '{"mean":5,"ucl":10.32,"lcl":0,"degenerate":false,"n":4}');
t('calcSPC: luna in curs (dupa nComplete) nu intra, oricat de mare', J(en.$('calcSPC([2,4,6,8,100,null],4)')), '{"mean":5,"ucl":10.32,"lcl":0,"degenerate":false,"n":4}');
t('calcSPC: zerourile lunilor incheiate raman masuratori (D8)', en.$('calcSPC([0,0,3,0,0,3],6).n+" "+calcSPC([0,0,3,0,0,3],6).mean'), '6 1');
t('calcSPC: fara nComplete = toata seria; text numeric citit ca numar', J(en.$('calcSPC(["2","4","6","8"])')), '{"mean":5,"ucl":10.32,"lcl":0,"degenerate":false,"n":4}');
t('calcSPC: sub 3 luni cu valoare -> null; serie lipsa -> null', en.$('[calcSPC([5,7],2),calcSPC([5,null,null,7],4),calcSPC(null,3)].map(String).join(" ")'), 'null null null');
t('calcSPC: toate lunile egale -> limitele degenerate (nu se deseneaza)', J(en.$('calcSPC([1,1,1,1],4)')), '{"mean":1,"ucl":1,"lcl":1,"degenerate":true,"n":4}');
t('calcSPC: LIC pozitiva cand media e departe de 0 (10,12,11,13: MR 2, 1, 2)', J(en.$('calcSPC([10,12,11,13],4)')), '{"mean":11.5,"ucl":15.93,"lcl":7.07,"degenerate":false,"n":4}');

sec('1.3: monthsEntered / iaamMonthsEntered (helpers.js) si sitBars, sitWards, sitWardState (dash_situatia.js)');
t('monthsEntered: 0 pe o luna fara date = null (nu un zero fals); 0 pe o luna introdusa ramane; o valoare > 0 ramane si fara date', J(en.$('monthsEntered([3,0,0,2],function(m){return m===2})')), '[3,0,null,2]');
t('iaamMonthsEntered: fara nicio luna cu zile-pacient seria se opreste la ultima luna cu cazuri; altfel lunile lipsa fara cazuri = null',
  J([en.$('iaamMonthsEntered([1,0,0],{none:true,months:[]})'), en.$('iaamMonthsEntered([1,0,0],{none:false,months:[1,2]})'), en.$('iaamMonthsEntered([1,0],null)')]), '[[1,null,null],[1,0,null],[1,0]]');
t('media IAAM pe lunile cu date: 38 de cazuri pe 9 luni = 4,22, nu 3,45 (pe 11)', J([en.$('calcSPC(iaamMonthsEntered([5,11,8,3,3,1,1,1,5,0,0],{none:false,months:[1,2,3,4,5,6,7,8,9]}),11).mean'), en.$('calcSPC([5,11,8,3,3,1,1,1,5,0,0],11).mean')]), '[4.22,3.45]');
const sb = (a, o) => en.$('sitBars(' + J(a) + ',' + J(o) + ',true)'), sbW = h => (h.match(/<small>(.*?)<\/small>/) || [])[1], sbH = h => [...h.matchAll(/class="sit-b(?: sit-b1)?" x="([\d.]+)" y="[\d.]+" width="9" height="([\d.]+)"/g)].map(m => m[1] + ':' + m[2]).join(' ');
t('sitBars: sub trei luni cu date nimic; o luna lipsa e un loc gol (nu o bara de 0), bara e pe locul lunii ei, masurata de la zero', J([sb([1, 2, null], { dec: 0 }), sbH(sb([1, null, 2, 4], { dec: 0, good: 'down' }))]), J(['', '1:6.5 25:13.0 37:26.0']));
t('sitBars: luna numita e maximul; la „mai mult e mai bine” minimul; un procent se masoara pana la 100 %, deci 90 si 95 raman aproape egale', J([sbW(sb([1.25, 2.1, 0.5], { dec: 2, good: 'down' })), sbW(sb([95, 90, 92], { dec: 1, u: '%', good: 'up' })), sbH(sb([95, 90, 92], { dec: 1, u: '%', good: 'up' })), sbW(sb([3, 3, 3], { dec: 0 }))]), J(['highest 2.10 in Feb', 'lowest 90.0% in Feb', '1:24.7 13:23.4 25:23.9', 'the same every month']));
t('sitWards: pe sectia fisei, cele mai multe cazuri anul acesta primele; o sectie doar cu cazuri anul trecut ramane', J(en.$('sitWards([{section:"b"},{section:"a"},{section:"a"},{}],[{section:"c"},{section:"a"}])')), '[{"id":"a","p":1,"c":2},{"id":"b","p":0,"c":1},{"id":"c","p":1,"c":0}]');
t('sitWardState: 2 -> 9 crestere; 5 -> 1 scadere; 12 -> 15 (3 cazuri, sub jumatate) si 0 -> 2 neutre', J(['{p:2,c:9}', '{p:5,c:1}', '{p:12,c:15}', '{p:0,c:2}'].map(x => en.$('sitWardState(' + x + ')'))), '["al","ok","",""]');

sec('kcState (helpers.js): regulile din KPI_CARDS_0.32.md');
const kc = a => en.$('kcState(' + a.map(J).join(',') + ')') || '∅';
t('regula 1: neutrul (n, rd sau orice alta stare) nu coloreaza, oricare ar fi cifra', ['n', 'rd', 'x'].map(s => kc([s, 7])).join(' '), '∅ ∅ ∅');
t('regula 2: un zero nu e niciodata rosu sau chihlimbar (0, „0”, negativ)', [kc(['al', 0]), kc(['av', 0]), kc(['al', '0']), kc(['al', -1]), kc(['av', '0'])].join(' '), '∅ ∅ ∅ ∅ ∅');
t('regula 3: alarma si avertisment cu valoare > 0', [kc(['al', 3]), kc(['av', '2'])].join(' '), ' k-al  k-av');
t('regula 4: ok / av / al pe un prag cer numitor (0 sau negativ = neutru); numitorul nedat nu opreste; numitorul text numeric merge',
  [kc(['ok', 95, 0]), kc(['al', 5, 0]), kc(['av', 5, -1]), kc(['ok', 95]), kc(['ok', 95, '4'])].join(' '), '∅ ∅ ∅  k-ok  k-ok');
t('regula 4: valoare lipsa (null, gol, text) = neutru, chiar cu numitor', [kc(['ok', null, 1]), kc(['ok', '', 1]), kc(['al', 'x', 1]), kc(['ok', undefined])].join(' '), '∅ ∅ ∅ ∅');
t('„in regula” poate fi si la zero (0 neconformitati din 3 audituri)', kc(['ok', 0, 3]), ' k-ok');
t('regula 7: MDR e o numaratoare: cardul ii da starea n, deci neutru', kc(['n', 12, 40]), '∅');
// regulile 5 (pragurile existente nu se schimba) si 6 (anul in curs nu e un an intreg) nu sunt ale lui kcState: le aplica locul care
// alege starea (cardul), iar kcState primeste starea gata aleasa. Se verifica pe carduri (redzero.js, capturile), nu aici.

sec('pctOrDash / nd (helpers.js): procentul doar cu numitor');
t('nd(): „—” gri', en.$('nd()'), '<span class="nd">—</span>');
t('pctOrDash: fara numitor (0, null, NaN, negativ) -> nd, oricare ar fi textul dat', en.$('[pctOrDash(0,0),pctOrDash(3,null,"75%"),pctOrDash(1,NaN),pctOrDash(1,-2)].join("|")'),
  Array(4).fill('<span class="nd">—</span>').join('|'));
t('pctOrDash: cu numitor, textul dat de loc ramane (si „0%”)', en.$('[pctOrDash(3,4,"75%"),pctOrDash(0,5,"0%")].join("|")'), '75%|0%');
t('pctOrDash: fara text, procentul cu o zecimala si separatorul limbii', en.$('pctOrDash(1,3)') + ' / ' + ro.$('pctOrDash(1,3)') + ' / ' + en.$('pctOrDash(0,4)'), '33.3% / 33,3% / 0.0%');
t('pctOrDash: un numarator care nu e numar, cu numitor -> „—” gri (nd), nu „—%”', en.$('pctOrDash(NaN,4)'), '<span class="nd">—</span>');
t('1.0 G2-b (K4): undefined si textul nenumeric dau si ele „—”; null si „” raman 0 (ca pana la 1.0)', en.$('[pctOrDash(undefined,4),pctOrDash("x",4),pctOrDash(null,4),pctOrDash("",4),pctOrDash("2",4)].join("|")'),
  '<span class="nd">—</span>|<span class="nd">—</span>|0.0%|0.0%|50.0%');
{
  const SRC = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
  // 1.0+ J2a: 8 -> 7 — avizul de biocid nu mai cheama parseDate direct, ci bioAvizState (biocide.js), care trece tot prin parseDate (_dlDaysLeft)
  // dashboard 14.12.2026 (PLAN_DASH): 7 -> 3 — numararile pe fereastra 30/60/90 (_isInDays, _docsExpSoonFor, documentele expirate din panou) au iesit
  // 1.3: documentele valabile au trecut in tabelul „Situatiei” (dash_situatia.js), deci 2 + 1
  t('1.0 G2-b (K2): dashboard.js nu mai are copia locala _parseDate; documentele si termenele se citesc cu parseDate (2 + 1 locuri; avizul prin bioAvizState)',
    J([/function _parseDate\(/.test(SRC('dashboard.js')), (SRC('dashboard.js').match(/[^_]parseDate\(/g) || []).length, (SRC('dash_situatia.js').match(/[^_]parseDate\(/g) || []).length]), J([false, 2, 1]));
  t('1.0 G2-b (K2): o data de expirare imposibila (30.02.2026) nu se mai muta pe 2 martie: parseDate -> null, documentul nu e nici valabil, nici expirat',
    en.$('parseDate("30.02.2026")'), 'null');
  t('1.0 G2-b (K3): importul CSV al probelor salveaza doar data citita (parseDateISO), altfel gol, si numara proba in mesaj (singular / plural)',
    J([/date:\(_dIso\|\|''\)/.test(SRC('autocontrol.js')), /date:\(_dIso\|\|get\(ci\.date\)\)/.test(SRC('autocontrol.js')),
      en.$('_Mf("O proba fara data citita („{ex}”: data imposibila sau care nu e o data), salvata fara data.",{ex:"30.02.2026"})'),
      ro.$('_Mf("{n} probe fara data citita (de exemplu „{ex}”: data imposibila sau care nu e o data), salvate fara data.",{n:3,ex:"x"})')]),
    J([true, false, 'One sample without a readable date (“30.02.2026”: an impossible date or not a date), saved without a date.',
      '3 probe fara data citita (de exemplu „x”: data imposibila sau care nu e o data), salvate fara data.']));
}

sec('atcCanon (data_atb.js): proprietatea pe fiecare intrare din ATC_RENAMED');
const renamed = J(en.$('Object.keys(ATC_RENAMED).map(function(k){var r=ATC_RENAMED[k];return [k,r.to,r.noName===false]})'));
JSON.parse(renamed).forEach(([k, to, needName]) => {
  const ac = (code, name) => en.$('String(atcCanon(' + J(code) + (name === undefined ? '' : ',' + J(name)) + '))');
  const listRo = en.$('atbName(' + J(to) + ')'), listEn = en.$('ATB_NAMES_EN[' + J(to) + ']');
  t(k + ' -> ' + to + ': cu numele din lista (romanesc ' + listRo + ', englezesc ' + listEn + ', fara diacritice si majuscule) -> tinta',
    [ac(k, listRo), ac(k, listEn), ac(k.toLowerCase(), listRo.toUpperCase()), ac(' ' + k + ' ', listRo)].join(' '), [to, to, to, to].join(' '));
  t(k + ': cu alt nume -> codul ramane', [ac(k, 'Amoxicilina'), ac(k, 'Cefoperazona/sulbactam')].join(' '), [k, k].join(' '));
  t(k + ': fara nume (lipsa sau gol) -> ' + (needName ? 'ramane (noName:false)' : 'tinta'), [ac(k), ac(k, '')].join(' '), needName ? k + ' ' + k : to + ' ' + to);
  t(k + ': numele = codul vechi (asa salveaza avizarile din lista) -> tinta', ac(k, k), to);
  t(k + ': codul definit de spital ca antibiotic personalizat ramane al lui fara nume; cu numele din lista se traduce',
    en.$('(function(){var c=CFG.custom_antibiotics;CFG.custom_antibiotics=[{a:' + J(k) + ',n:"x"}];var r=[atcCanon(' + J(k) + '),atcCanon(' + J(k) + ',' + J(listRo) + ')];CFG.custom_antibiotics=c;return r.join(" ")})()'),
    k + ' ' + to);
});
t('atcCanon: tintele si orice alt cod trec neschimbate (si valorile goale)', en.$('[atcCanon("J01DI54"),atcCanon("J01XE01","x"),atcCanon("J01MA02","Ciprofloxacina"),atcCanon(""),String(atcCanon(undefined)),String(atcCanon(null))].join(",")'),
  'J01DI54,J01XE01,J01MA02,,undefined,null');

sec('migrateSeedKeys (backup.js): cheile romanesti, idempotenta, fara marca de timp');
const RO_RF = 'Internare anterioara (ultimele 6 luni)', EN_RF = 'Previous admission (last 6 months)';
const seedData = () => ({
  config: { id: 1, risk_factors_config: [{ name: 'Diabet', pinned: false }, { name: EN_RF, pinned: true }, { name: RO_RF, pinned: false }] },
  iaam: [{ id: 'i1', _modifiedAt: '2026-01-01T00:00:00.000Z', risk_factors: [EN_RF, 'CVC', RO_RF], risk_factor_details: { [EN_RF]: 'en', [RO_RF]: 'ro' } },
    { id: 'i2', _modifiedAt: '2026-01-02T00:00:00.000Z', risk_factors: [EN_RF], risk_factor_details: { [EN_RF]: 'doar en' } },
    { id: 'i3', _modifiedAt: '2026-01-03T00:00:00.000Z', risk_factors: ['CVC'] }],
  lab_isolates: [{ id: 'l1', _modifiedAt: 'm1', sample_type: ' UNKNOWN ' }, { id: 'l2', sample_type: 'sange' }],
  ipc_registry: [{ id: 'r1', _modifiedAt: 'm2', sample_type: 'unknown' }],
  autocontrol: [{ id: 'a1', sample_type: 'unknown' }]
});
const seedRun = en.$('(function(d){var s1=migrateSeedKeys(d),s2=migrateSeedKeys(d);return JSON.stringify({s1:{n:s1.n,cfg:s1.cfg,pe:s1.peStore},s2:{n:s2.n,cfg:s2.cfg},d:d})})(' + J(seedData()) + ')');
const SR = JSON.parse(seedRun);
t('migrateSeedKeys: ce schimba prima rulare, pe store, si configurarea', J(SR.s1), J({ n: 4, cfg: 1, pe: { iaam: 2, lab_isolates: 1, ipc_registry: 1 } }));
t('migrateSeedKeys: idempotenta (a doua rulare nu mai schimba nimic, pe niciun store)', J(SR.s2), J({ n: 0, cfg: 0 }));
t('migrateSeedKeys: configurarea — doua intrari = una, cea romaneasca, cu bifa „fixat” a oricareia', J(SR.d.config.risk_factors_config),
  J([{ name: 'Diabet', pinned: false }, { name: RO_RF, pinned: true }]));
t('migrateSeedKeys: fisa IAAM — cheia romaneasca o singura data, pe locul ei; detaliile romanesti castiga, altfel trec pe cheia romaneasca',
  J([SR.d.iaam[0].risk_factors, SR.d.iaam[0].risk_factor_details, SR.d.iaam[1].risk_factors, SR.d.iaam[1].risk_factor_details]),
  J([[RO_RF, 'CVC'], { [RO_RF]: 'ro' }, [RO_RF], { [RO_RF]: 'doar en' }]));
t('migrateSeedKeys: „unknown” (orice majuscule, spatii) -> „necunoscut” la laborator si registru; alte store-uri neatinse',
  [SR.d.lab_isolates[0].sample_type, SR.d.lab_isolates[1].sample_type, SR.d.ipc_registry[0].sample_type, SR.d.autocontrol[0].sample_type].join(' | '),
  'necunoscut | sange | necunoscut | unknown');
t('migrateSeedKeys: marca de timp neschimbata (o migrare nu e o editare)', [SR.d.iaam[0]._modifiedAt, SR.d.iaam[1]._modifiedAt, SR.d.iaam[2]._modifiedAt, SR.d.lab_isolates[0]._modifiedAt,
  SR.d.ipc_registry[0]._modifiedAt].join(' '), '2026-01-01T00:00:00.000Z 2026-01-02T00:00:00.000Z 2026-01-03T00:00:00.000Z m1 m2');
t('migrateSeedKeys: intrare invalida -> nimic', en.$('JSON.stringify([migrateSeedKeys(null),migrateSeedKeys("x")].map(function(s){return [s.n,s.cfg]}))'), '[[0,0],[0,0]]');

sec('cfgMergeStamped / _cfgSyncVal (sync.js, config.js): setarile „cel mai nou castiga” (0.29)');
// m(local, remote) -> [local dupa merge, cheile ramase in remote] pe cheia currency (in CFG_SYNC_KEYS)
const m = (l, r) => J(en.$('(function(l,r){cfgMergeStamped(l,r);return [l,Object.keys(r)]})(' + J(l) + ',' + J(r) + ')'));
const T1 = '2026-05-01T10:00:00.000Z', T2 = '2026-05-02T10:00:00.000Z';
t('marca de la distanta mai noua -> valoarea de la distanta; marcile se imbina (cea mai noua pe cheie); cheia iese din remote',
  m({ currency: 'RON', _cfg_ts: { currency: T1 } }, { currency: 'EUR', _cfg_ts: { currency: T2 } }), J([{ currency: 'EUR', _cfg_ts: { currency: T2 } }, []]));
t('marca egala -> ramane localul', m({ currency: 'RON', _cfg_ts: { currency: T1 } }, { currency: 'EUR', _cfg_ts: { currency: T1 } }), J([{ currency: 'RON', _cfg_ts: { currency: T1 } }, []]));
t('marca locala mai noua -> ramane localul', m({ currency: 'RON', _cfg_ts: { currency: T2 } }, { currency: 'EUR', _cfg_ts: { currency: T1 } }), J([{ currency: 'RON', _cfg_ts: { currency: T2 } }, []]));
t('doar localul are marca -> ramane localul', m({ currency: 'RON', _cfg_ts: { currency: T1 } }, { currency: 'EUR' }), J([{ currency: 'RON', _cfg_ts: { currency: T1 } }, []]));
t('doar la distanta are marca -> valoarea de la distanta', m({ currency: 'RON' }, { currency: 'EUR', _cfg_ts: { currency: T1 } }), J([{ currency: 'EUR', _cfg_ts: { currency: T1 } }, []]));
t('nicio marca -> cheia ramane in remote pentru regula veche (Object.assign din _smartMergeCfg), localul neatins', m({ currency: 'RON' }, { currency: 'EUR' }), J([{ currency: 'RON' }, ['currency']]));
t('golirea se propaga: marca mai noua la distanta fara cheie -> cheia locala se sterge', m({ currency: 'RON', _cfg_ts: { currency: T1 } }, { _cfg_ts: { currency: T2 } }),
  J([{ _cfg_ts: { currency: T2 } }, []]));
t('o cheie din afara CFG_SYNC_KEYS nu e atinsa (ramane pentru celelalte reguli)', m({ hospital_name: 'A' }, { hospital_name: 'B', _cfg_ts: { hospital_name: T2 } }),
  J([{ hospital_name: 'A', _cfg_ts: { hospital_name: T2 } }, ['hospital_name']]));
t('_cfgSyncVal: valoarea goala e una singura (lipsa, null, gol, [], {}); restul e valoarea scrisa', en.$('[_cfgSyncVal(undefined),_cfgSyncVal(null),_cfgSyncVal(""),_cfgSyncVal([]),_cfgSyncVal({}),_cfgSyncVal(0),_cfgSyncVal(false),_cfgSyncVal([1]),_cfgSyncVal("RON")].join(" ")'),
  '∅ ∅ ∅ ∅ ∅ 0 false [1] "RON"');
{
  const st = appCtx({ lang: 'en' });   // context propriu: _cfgSnap si CFG se schimba aici
  const r = st.at('2026-06-01T08:00:00Z', () => st.$('(function(){delete CFG.currency;delete CFG._cfg_ts;_cfgSnap=null;_cfgStampChanged();' +
    'CFG.currency="";_cfgStampChanged();var a=JSON.stringify(CFG._cfg_ts||{});CFG.currency="RON";_cfgStampChanged();var b=CFG._cfg_ts&&CFG._cfg_ts.currency;' +
    'delete CFG.currency;_cfgStampChanged();var c=CFG._cfg_ts&&CFG._cfg_ts.currency;return [a,b,c].join(" | ")})()'));
  t('_cfgStampChanged: lipsa -> gol nu e o editare (fara marca); gol -> „RON” primeste marca; stergerea cheii o pastreaza (golirea se propaga)', r,
    '{} | 2026-06-01T08:00:00.000Z | 2026-06-01T08:00:00.000Z');
}

sec('tombstone (core.js) si emptyDeletedRecords (backup.js): inregistrarea stearsa (0.27)');
t('tombstone: doar id, kind, year si campurile „_”', en.$('Object.keys(tombstone({id:"x",kind:"event",year:2026,patient_initials:"AB",notes:"text",germeni:[1],_deleted:true,_modifiedAt:"t",_import_batch:"b"})).sort().join(",")'),
  '_deleted,_import_batch,_modifiedAt,id,kind,year');
t('tombstone: functie pura (inregistrarea primita nu se schimba); fara kind / year doar id si „_”; intrare invalida -> {}',
  en.$('(function(){var r={id:1,a:2,_m:3},c=JSON.stringify(r),o=tombstone(r);return [JSON.stringify(r)===c,JSON.stringify(o),JSON.stringify(tombstone(null)),JSON.stringify(tombstone("x"))].join(" ")})()'),
  'true {"id":1,"_m":3} {} {}');
const edr = en.$('(function(){var d={config:[{id:1,_deleted:true,hospital_name:"H"}],iaam:[{id:"a",patient_initials:"AB",_deleted:true,_modifiedAt:"t1"},{id:"b",patient_initials:"CD"},{id:"c",_deleted:true,_modifiedAt:"t2"}],' +
  'lab_isolates:[{id:"l",kind:"x",year:2025,germ:"E. coli",_deleted:true,_import_batch:"B"}],pps:"nu e lista",audits:[null,7]};' +
  'var s1=emptyDeletedRecords(d),s2=emptyDeletedRecords(d);return JSON.stringify({s1:{n:s1.n,pe:s1.peStore},s2:s2.n,d:d})})()');
const ED = JSON.parse(edr);
t('emptyDeletedRecords: golite doar cele sterse care mai au continut, pe store', J(ED.s1), J({ n: 2, pe: { iaam: 1, lab_isolates: 1 } }));
t('emptyDeletedRecords: ce ramane din ele = tombstone (marca de timp pastrata)', J([ED.d.iaam[0], ED.d.lab_isolates[0]]),
  J([{ id: 'a', _deleted: true, _modifiedAt: 't1' }, { id: 'l', kind: 'x', year: 2025, _deleted: true, _import_batch: 'B' }]));
t('emptyDeletedRecords: inregistrarile active, cele deja goale, configurarea si ce nu e lista raman neatinse', J([ED.d.iaam[1], ED.d.iaam[2], ED.d.config, ED.d.pps, ED.d.audits]),
  J([{ id: 'b', patient_initials: 'CD' }, { id: 'c', _deleted: true, _modifiedAt: 't2' }, [{ id: 1, _deleted: true, hospital_name: 'H' }], 'nu e lista', [null, 7]]));
t('emptyDeletedRecords: idempotenta (a doua rulare 0); intrare invalida -> 0', ED.s2 + ' ' + en.$('emptyDeletedRecords(null).n+" "+emptyDeletedRecords("x").n'), '0 0 0');

// ═════════════ G0 (13.12.2026): identitatea fisierului de sincronizare (sync.js) ═════════════
sec('G0: syncFileOwner / syncFileStamp / syncFileWriter / syncRefuseText (sync.js)');
{
  const own = v => en.$('syncFileOwner(' + J(v) + ')');
  t('syncFileStamp: id, numele, versiunea aplicatiei si formatul 1', en.$('JSON.stringify(syncFileStamp())'),
    J({ id: 'ipc-manager', name: 'IPC Manager', version: en.$('APP_VERSION'), format: 1 }));
  t('syncFileOwner: campul acestei aplicatii (format 1, fara format) -> self; format mai mare -> newer',
    [own({ app: { id: 'ipc-manager', format: 1 } }), own({ app: { id: 'ipc-manager' }, version: '14.27' }), own({ app: { id: 'ipc-manager', format: 2 } }), own({ app: { id: 'ipc-manager', format: '3' } })].join(' '),
    'self self newer newer');
  t('syncFileOwner: campul altei aplicatii -> other (oricare ar fi versiunea)', [own({ app: { id: 'cpiaam-management' }, version: '1.1' }), own({ app: { id: 'alta', name: 'Alta' } })].join(' '), 'other other');
  t('syncFileOwner: fara camp, dupa versiune: 10.x–14.x = CPIAAM (other), 0.x–9.x = aceasta aplicatie; numarul si „14” fara punct la fel',
    [own({ version: '14.27' }), own({ version: 14.27 }), own({ version: '10.0' }), own({ version: '14' }), own({ version: '13.99' }), own({ version: '9.9' }), own({ version: '1.1' }), own({ version: '0.17', _demo: true })].join(' '),
    'other other other other other self self self');
  t('syncFileOwner: fara camp si fara versiune citibila -> unknown (citit ca pana acum)',
    [own({}), own({ version: '' }), own({ version: 'v1.1' }), own({ version: null }), own(null), own([]), own('x')].join(' '), 'unknown unknown unknown unknown unknown unknown unknown');
  t('syncFileOwner: un camp `app` care nu e obiect sau fara id se ignora (decide versiunea)',
    [own({ app: 'IPC Manager', version: '1.1' }), own({ app: 'IPC Manager', version: '14.1' }), own({ app: { id: '' }, version: '14.2' }), own({ app: [1], version: '1.0' })].join(' '),
    'self other other self');
  t('syncFileWriter: CPIAAM fara camp = numele din MIG_FROM + versiunea; campul spune numele si versiunea lui; necunoscut = gol',
    J([en.$('syncFileWriter({version:"14.27"})'), en.$('syncFileWriter({version:"1.1"})'), en.$('syncFileWriter({app:{id:"alta",name:"Alta",version:"2.0"},version:"2.0"})'),
      en.$('syncFileWriter({app:{id:"ipc-manager",name:"IPC Manager",version:"1.2",format:1},version:"1.2"})'), en.$('syncFileWriter({})')]),
    J(['CPIAAM Management 14.27', 'IPC Manager 1.1', 'Alta 2.0', 'IPC Manager 1.2', '']));
  const rt = (c, d, own, dropped) => c.$('syncRefuseText(' + J(d) + ',"sync.json",' + J(own) + ',CFG.lang==="en",' + dropped + ')');
  t('syncRefuseText (RO): fisierul, cine l-a scris, nimic citit / scris, legatura scoasa, calea prin backup (sectiunea 10)',
    rt(ro, { version: '14.27' }, 'other', true),
    'Fisierul „sync.json” a fost scris de CPIAAM Management 14.27, nu de IPC Manager. Cele doua aplicatii nu folosesc acelasi fisier de sincronizare: nu s-a citit nimic din el si nu s-a scris nimic in el, iar acest calculator nu mai e legat la el. Datele din CPIAAM Management se aduc prin backup (Securitate si date, sectiunea 10).');
  t('syncRefuseText (EN): la alegerea unui fisier (nelegat) fara fraza despre legatura; alta aplicatie decat CPIAAM: fara sectiunea 10',
    J([rt(en, { version: '14.27' }, 'other', false), rt(en, { app: { id: 'alta', name: 'Alta', version: '2.0' } }, 'other', false)]),
    J(['The file „sync.json” was written by CPIAAM Management 14.27, not by IPC Manager. The two applications do not use the same synchronisation file: nothing was read from it and nothing was written to it. Data from CPIAAM Management is brought over with a backup (Security and data, section 10).',
      'The file „sync.json” was written by Alta 2.0, not by IPC Manager. The two applications do not use the same synchronisation file: nothing was read from it and nothing was written to it. Use a synchronisation file of IPC Manager.']));
  t('syncRefuseText: formatul mai nou cere actualizarea; legat = reconectare prin indicator',
    J([/format mai nou/.test(rt(ro, { app: { id: 'ipc-manager', name: 'IPC Manager', version: '2.0', format: 2 } }, 'newer', true)),
      /click pe indicatorul de sincronizare/.test(rt(ro, { app: { id: 'ipc-manager', name: 'IPC Manager', version: '2.0', format: 2 } }, 'newer', true)),
      /Update the application/.test(rt(en, { app: { id: 'ipc-manager', name: 'IPC Manager', version: '2.0', format: 2 } }, 'newer', false))]), J([true, true, true]));
  const SRCG = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
  const SY = SRCG('sync.js'), BK = SRCG('backup.js'), WZ = SRCG('wizard.js');
  t('fiecare fisier scris de aplicatie poarta eticheta: sincronizarea (dupa _writeId), backup-ul manual, backup-ul de la schimbarea fisierului',
    J([/JSON\.stringify\(\{_writeId:id,app:syncFileStamp\(\),/.test(SY), /\{app:syncFileStamp\(\),version:APP_VERSION,exported:/.test(BK), (SY.match(/app:syncFileStamp\(\)/g) || []).length]),
    J([true, true, 2]));
  t('garda unica la inceputul lui _importFromHandle, inainte de orice mapare', (() => {
    const i = SY.indexOf('async function _importFromHandle('), b = SY.slice(i, i + 3000);
    return J([b.indexOf('await _syncRefuseCheck(d,fh)') > 0, b.indexOf('await _syncRefuseCheck(d,fh)') < b.indexOf('migrateAtcCodes(d)')]);
  })(), J([true, true]));
  t('alegerile utilizatorului verifica fisierul inainte de legare (deschidere, reconectare), iar wizard-ul nu leaga fisierul altei aplicatii',
    J([(SY.match(/await _syncPickRefused\(fh\)\)return;/g) || []).length, /if\(!_im\.demo&&!_wForeign\)\{_fileHandle=fh;/.test(WZ)]), J([2, true]));
}

// ═════════════ Q2: raport_micro.js si xdr.js (doar teste; un defect gasit se declara, nu se repara) ═════════════
sec('raport_micro.js: functiile pe o tulpina');
// Fixturile: izolate cu EXACT campurile pe care le scrie importul de laborator (antibiograma.js, obiectul din processLabRegistru:
// year, nr_buletin, patient_initials, patient_dob, patient_sex, date, section, sample_type, organism, organism_code, susceptibility
// [{atb_code, atb_name, result}], source, iaam_case_id, _import_batch); atb_code se calculeaza cu aceeasi expresie ca la import.
const lab = appCtx({ lang: 'ro' });
const atbCode = n => lab.$('(function(n){var cod="";(typeof getAtbList==="function"?getAtbList():ATB_LIST).forEach(function(grp){grp.items.forEach(function(a){' +
  'if(_abgSameName(a.n,n)||a.a===atcCanon(n)||_abgEnSame(a,n))cod=a.a})});if(!cod)cod=_labAtcSyn(n);return cod})(' + J(n) + ')');
let isoN = 0;
const iso = o => ({ id: 'iso_' + (++isoN), year: +o.date.slice(0, 4), nr_buletin: o.nr || ('B' + isoN), patient_initials: o.ini || '', patient_dob: '', patient_sex: '',
  date: o.date, section: o.sec || '', sample_type: o.sample || 'necunoscut', organism: o.org, organism_code: o.code || '',
  susceptibility: (o.sus || []).map(([n, r]) => ({ atb_code: atbCode(n), atb_name: n, result: r })), source: 'lab', iaam_case_id: null, _import_batch: o.batch });
const ee = (fn, r) => lab.$(fn + '(' + J(r) + ')');
t('micEarsSp: specia EARS-Net din nume sau din codul din sase litere', [
  ee('micEarsSp', { organism: 'Staphylococcus aureus' }), ee('micEarsSp', { organism: 'MRSA' }), ee('micEarsSp', { organism: 'x', organism_code: 'STAAUR' }),
  ee('micEarsSp', { organism: 'E. coli' }), ee('micEarsSp', { organism: 'Klebsiella pneumoniae' }), ee('micEarsSp', { organism: 'Klebsiella variicola' }),
  ee('micEarsSp', { organism: 'Pseudomonas aeruginosa' }), ee('micEarsSp', { organism: 'Acinetobacter baumannii' }), ee('micEarsSp', { organism: '', organism_code: 'ACIPIT' }),
  ee('micEarsSp', { organism: 'Enterococcus faecalis' }), ee('micEarsSp', { organism: 'Enterococcus faecium' })].join(' '),
  'SAU SAU SAU ECO KPN KPN PAE ACI ACI EFA EFM');
t('micEarsSp: specii din afara EARS-Net -> null (K. aerogenes, S. epidermidis, Proteus, Candida)',
  ['Klebsiella aerogenes', 'Staphylococcus epidermidis', 'Proteus mirabilis', 'Candida albicans'].map(o => String(ee('micEarsSp', { organism: o }))).join(' '), 'null null null null');
t('micInvaziv: sange si LCR (romaneste si englezeste); restul nu', ['hemocultura', 'Hemocultură', 'sange', 'blood culture', 'LCR', 'CSF', 'lichid cefalorahidian', 'urocultura', 'aspirat bronsic', '', 'necunoscut']
  .map(v => ee('micInvaziv', { sample_type: v })).join(' '), 'true true true true true true true false false false false');
const gg = n => { const g = lab.$('micGrupGermen(' + J(n) + ')'); return g ? g.k : 'null'; };
t('micGrupGermen: eticheta laboratorului cu marcaje lipite se potriveste pe radacina', ['Klebsiella ESBL +', 'Stafilococ auriu (ex.faringian)PED', 'Escherichia coli', 'Staphylococcus epidermidis', 'Enterococcus faecium VRE']
  .map(gg).join(' '), 'klebsiella saureus ecoli scn enterococ');
t('micGrupGermen: gol si necunoscut -> null', [gg(''), gg('Organism necunoscut xyz')].join(' '), 'null null');
t('micGrupGermen: aliasul invatat („Denumiri nerecunoscute”, CFG.germ_aliases) are prioritate', lab.$('(function(){var a=CFG.germ_aliases;CFG.germ_aliases={"tulpina z":"klebsiella"};var r=micGrupGermen("Tulpina Z");CFG.germ_aliases=a;return r&&r.k})()'),
  'klebsiella');
t('micMarkeri: marcajele din eticheta si din observatii (ESBL, MRSA, VRE, CRE / carbapenemaza), pe cuvant intreg', [
  J(ee('micMarkeri', { organism: 'Klebsiella pneumoniae ESBL+' })), J(ee('micMarkeri', { organism: 'S. aureus', notes: 'MRSA' })),
  J(ee('micMarkeri', { organism: 'Enterococcus faecium VRE' })), J(ee('micMarkeri', { organism: 'K. pneumoniae', notes: 'producator de carbapenemaza' })),
  J(ee('micMarkeri', { organism: 'Escherichia coli', notes: 'recoltat in vreme de garda' }))].join(' '),
  ['{"esbl":true,"mrsa":false,"vre":false,"cre":false}', '{"esbl":false,"mrsa":true,"vre":false,"cre":false}', '{"esbl":false,"mrsa":false,"vre":true,"cre":false}',
    '{"esbl":false,"mrsa":false,"vre":false,"cre":true}', '{"esbl":false,"mrsa":false,"vre":false,"cre":false}'].join(' '));
t('micPerioadaAnterioara: anul -> anul trecut; T1 -> T4 din anul trecut; T3 -> T2', J(lab.$('[micPerioadaAnterioara(2026,0),micPerioadaAnterioara(2026,1),micPerioadaAnterioara(2026,3)]')),
  '[{"an":2025,"q":0},{"an":2025,"q":4},{"an":2026,"q":2}]');
const ast = (std, L) => lab.$('(function(){var a=CFG.ast_standard,l=CFG.lang;CFG.ast_standard=' + J(std) + ';CFG.lang=' + J(L) + ';var r=astStandard()+" | "+astNesensibilText();CFG.ast_standard=a;CFG.lang=l;return r})()');
// 1.0 G3-c (D-I5): nota de metoda scrisa din regula; citatele verbatim (4.1.2, definitia lui „I” si clauza PDR; Magiorakos), EUCAST v16.1, M4 (EARS-Net = % R)
{
  const has = (txt, parts) => parts.filter(x => txt.indexOf(x) < 0);
  const eR = ast(undefined, 'ro'), eE = ast('EUCAST', 'en'), cR = ast('CLSI', 'ro'), cE = ast('CLSI', 'en');
  t('astNesensibilText: EUCAST (implicit), romaneste — procentele doar R, MDR/XDR doar R, citatele, M4',
    J(has(eR, ['EUCAST | Procentele de rezistenta: doar R (EUCAST: I = sensibil la expunere crescuta).', 'Clasificarea MDR/XDR: doar R.', 'EUCAST Clinical Breakpoint Tables v16.1 (24.06.2026)',
      '„un microorganism este definit ca fiind „sensibil, expunere crescută” (I) atunci când există o probabilitate mare de succes terapeutic',
      '„un izolat este definit ca fiind RPM posibil în cazul în care este fie „rezistent” (R), fie „sensibil, expunere crescută” (I) la toți agenții antimicrobieni testați în laborator;”',
      '„resistant, intermediate or non-susceptible when using clinical breakpoints”', 'poate marca deci „posibil PDR” un izolat non-MDR',
      'MRSA dedus, markerii C3G-NS, CAR-NS, VAN-NS si DTR socotesc R sau I', 'EARS-Net exprima rezistenta ca procent de izolate R'])), '[]');
  t('astNesensibilText: EUCAST, englezeste — aceleasi parti, citatul EN al regulamentului',
    J(has(eE, ['EUCAST | Resistance percentages: R only (EUCAST: I = susceptible, increased exposure).', 'MDR/XDR classification: R only.',
      '“Clinically Susceptible, increased exposure (I) — a micro-organism is defined as ‘susceptible, increased exposure’ (I), when there is a high likelihood of therapeutic success',
      '“an isolate is defined as possibly PDR, when it is either ‘resistant’ (R) or ‘susceptible, increased exposure’ (I), to all the antimicrobial agents tested in the laboratory”',
      'EARS-Net expresses resistance as the percentage of R isolates'])), '[]');
  t('astNesensibilText: CLSI, ambele limbi — procentele R sau I, MDR/XDR R sau I („I” = intermediar)',
    J([cR.indexOf('Clasificarea MDR/XDR: R sau I (CLSI: „I” = intermediar).') > 0, cE.indexOf('MDR/XDR classification: R or I (CLSI: “I” = intermediate).') > 0, cE.indexOf('CLSI | Resistance percentages: R or I') === 0]), '[true,true,true]');
  t('astNesensibilText: profilul „nonsusceptible” cu EUCAST — procentele doar R, MDR/XDR R sau I (profilul tarii)',
    lab.$('(function(){var l=CFG.lang;CFG.lang="en";CFG.country_profile={"methods.amrClassI":"nonsusceptible"};var r=astNesensibilText();delete CFG.country_profile;CFG.lang=l;return r.indexOf("Resistance percentages: R only")===0&&r.indexOf("MDR/XDR classification: R or I (country profile).")>0})()'), 'true');
}
t('astStandard: orice alta valoare decat „CLSI” = EUCAST; „I” la procente doar cu CLSI (micNesensibil), la clasificare mereu (nesensibilClasif)',
  lab.$('(function(){var a=CFG.ast_standard,r=[];CFG.ast_standard="clsi";r.push(astStandard(),micNesensibil("I"));CFG.ast_standard="CLSI";r.push(micNesensibil("I"),micNesensibil("R"),micNesensibil("S"));CFG.ast_standard=a;r.push(nesensibilClasif("I"),nesensibilClasif("S"));return r.join(" ")})()'),
  'EUCAST false true true false true false');

sec('xdr.js: functiile motorului chemate direct');
t('_xdrPrefixLen: prefixul comun („piperacilintaz” / „piperacilinatazobactam” = 11); gol 0; egal = lungimea; prima litera diferita 0',
  lab.$('[_xdrPrefixLen("piperacilintaz","piperacilinatazobactam"),_xdrPrefixLen("","abc"),_xdrPrefixLen("abc","abc"),_xdrPrefixLen("abc","xbc")].join(" ")'), '11 0 3 0');
t('_xdrAgentNou: cei sapte agenti noi (si codurile scurte), cu orice scriere', ['Ceftazidim-avibactam', 'Meropenem/vaborbactam', 'Imipenem relebactam', 'Ceftolozan tazobactam', 'Cefiderocol',
  'Sulbactam-durlobactam', 'Aztreonam-avibactam', 'CZA', 'fdc', 'CZT'].map(n => lab.$('_xdrAgentNou(' + J(n) + ')')).join(' '), Array(10).fill('true').join(' '));
t('_xdrAgentNou: componentele vechi si golul nu sunt agenti noi', ['Ceftazidima', 'Meropenem', 'Imipenem', 'Piperacilina tazobactam', 'Aztreonam', '', null].map(n => lab.$('_xdrAgentNou(' + J(n) + ')')).join(' '),
  Array(7).fill('false').join(' '));
t('_xdrAgentNou: aliasul „bl_nou” / „cefiderocol” din Denumiri nerecunoscute', lab.$('(function(){var a=CFG.atb_aliases;CFG.atb_aliases={"czav 2,5g":"bl_nou","fdc-x":"cefiderocol","altx":"carbapeneme"};var r=[_xdrAgentNou("CZAV 2,5g"),_xdrAgentNou("FDC-X"),_xdrAgentNou("ALTX")];CFG.atb_aliases=a;return r.join(" ")})()'),
  'true true false');
const xc = (g, rez, org, conf) => lab.$('xdrClassify(' + J(g) + ',' + J(rez) + ',' + (conf === false ? 'false' : 'true') + ',' + J(org) + ')');
const RR = n => ({ antibiotic: n, sir: 'R' }), SS = n => ({ antibiotic: n, sir: 'S' });
t('agentii noi nu intra in categoriile Magiorakos: un S la ceftazidim-avibactam nu face cefalosporinele „sensibile”, iar o antibiograma doar cu agenti noi nu are categorii testate',
  [xc('ENTEROBACTERALES', [RR('Ceftazidima'), SS('Ceftazidim-avibactam')], 'Klebsiella pneumoniae').catNonSensibile, xc('ENTEROBACTERALES', [SS('Ceftazidim-avibactam'), SS('Cefiderocol')], 'Klebsiella pneumoniae').nrTestate].join(' '),
  '1 0');
const intr = (g, o) => { const x = lab.$('_xdrIntrinsic(' + J(g) + ',' + J(o) + ')'); return x ? x.specie + ' :: ' + Object.keys(x.set).sort().join(',') : String(x); };
t('_xdrIntrinsic, Enterobacterales: Klebsiella = ampicilina (toata categoria Peniciline) + ticarcilina (randurile EUCAST 1.7, 1.8, 1.17)', intr('ENTEROBACTERALES', 'Klebsiella pneumoniae'),
  'Klebsiella / Raoultella (1.7, 1.8, 1.17) :: amoxicilina,amoxicillin,amp,ampicilina,ampicillin,amx,pen,tic,ticarcilina,ticarcillin');
t('_xdrIntrinsic, Acinetobacter: A. baumannii = cefotaxima / ceftriaxona, trimetoprim, tetraciclina / doxiciclina (2.1)', intr('ACINETOBACTER', 'Acinetobacter baumannii'),
  'Acinetobacter baumannii / pittii / nosocomialis (2.1) :: cefotaxim,cefotaxima,cefotaxime,ceftriaxona,ceftriaxone,cro,ctx,dox,doxiciclina,doxycycline,tet,tetraciclina,tetracycline,tmp,trimethoprim,trimetoprim');
t('_xdrIntrinsic, Enterococcus: E. gallinarum = vancomicina, streptogramine, macrolide (4.8)', intr('ENTEROCOCCUS', 'Enterococcus gallinarum'),
  'Enterococcus gallinarum / casseliflavus (4.8) :: azitromicina,azm,claritromicina,clr,ent,eritromicina,ery,erythromycin,qda,quinupristinadalfopristina,quinupristindalfopristin,syn,synercid,van,vancomicina,vancomycin');
t('_xdrIntrinsic: fara rand (E. coli, P. aeruginosa), grup necunoscut sau specie goala -> null', [intr('ENTEROBACTERALES', 'Escherichia coli'), intr('PSEUDOMONAS', 'Pseudomonas aeruginosa'),
  intr('NIMIC', 'Klebsiella pneumoniae'), intr('ENTEROBACTERALES', '')].join(' '), 'null null null null');
t('_xdrIntrinsic: primul rand potrivit castiga (K. aerogenes inaintea lui Klebsiella)', intr('ENTEROBACTERALES', 'Klebsiella aerogenes').split(' :: ')[0], 'Klebsiella aerogenes (1.6)');
t('o categorie integral naturala iese din total: Peniciline la Klebsiella (16 -> 15), Streptogramine la E. gallinarum (11 -> 10); agentul natural nu se numara',
  [xc('ENTEROBACTERALES', [RR('Ampicilina'), SS('Ciprofloxacina')], 'Escherichia coli').nrTotal, xc('ENTEROBACTERALES', [RR('Ampicilina'), SS('Ciprofloxacina')], 'Klebsiella pneumoniae').nrTotal,
    J(xc('ENTEROBACTERALES', [RR('Ampicilina'), SS('Ciprofloxacina')], 'Klebsiella pneumoniae').excluseIntrinsec), xc('ENTEROCOCCUS', [RR('Vancomicina'), SS('Ampicilina')], 'Enterococcus faecium').nrTotal,
    xc('ENTEROCOCCUS', [RR('Vancomicina'), SS('Ampicilina')], 'Enterococcus gallinarum').nrTotal, J(xc('ENTEROCOCCUS', [RR('Vancomicina'), SS('Ampicilina')], 'Enterococcus gallinarum').excluseIntrinsec)].join(' '),
  '16 15 ["Ampicilina"] 11 10 ["Vancomicina"]');
const wt = (cod, cl, L) => lab.$('(function(){var l=CFG.lang;CFG.lang=' + J(L) + ';var r=xdrWarnText(' + J(cod) + ',' + J(cl) + ');CFG.lang=l;return r})()');
const clW = { nrTestate: 9, nrTotal: 16, cheieLipsa: ['Carbapeneme', 'Polimixine'], catNonSensibile: 5 };
t('xdrWarnText „confirmat_partial”, ambele limbi', wt('confirmat_partial', clW, 'ro') + ' || ' + wt('confirmat_partial', clW, 'en'),
  'Confirmat XDR pe 9/16 categorii testate (toate categoriile-cheie sunt prezente). Verifica antibiograma completa la laborator. || Confirmed XDR on 9/16 categories tested (all key categories present). Check the full antibiogram with the laboratory.');
t('xdrWarnText „acoperire”: categoriile-cheie lipsa, in engleza traduse', wt('acoperire', clW, 'ro') + ' || ' + wt('acoperire', clW, 'en'),
  'Antibiograma nu permite confirmarea XDR: 9/16 categorii testate, lipsesc categoriile-cheie: Carbapeneme, Polimixine. Solicita antibiograma extinsa la laborator inainte de raportare. || ' +
  'The antibiogram does not allow XDR to be confirmed: 9/16 categories tested, key categories missing: ' + lab.$('XDR_CAT_EN["Carbapeneme"]+", "+XDR_CAT_EN["Polimixine"]') + '. Request an extended antibiogram before reporting.');
t('xdrWarnText „acoperire” fara categorii-cheie lipsa: fara bucata lor', wt('acoperire', Object.assign({}, clW, { cheieLipsa: [] }), 'ro'),
  'Antibiograma nu permite confirmarea XDR: 9/16 categorii testate. Solicita antibiograma extinsa la laborator inainte de raportare.');
t('xdrWarnText „mod_doar_R”, ambele limbi; un cod necunoscut -> gol', [wt('mod_doar_R', clW, 'ro').slice(0, 60), wt('mod_doar_R', clW, 'en').slice(0, 60), J(wt('altceva', clW, 'ro'))].join(' | '),
  'Nesensibil in 5 categorii, dintre care una de ultima linie — | Non-susceptible in 5 categories, including one of last resor | ""');

// ═════════════ E1: valorile ESAC-Net (deciziile D4–D8) ═════════════
sec('E1: bmVal / _esacCountry / _esacEu / bmRefText pe cheile ESAC (benchmarks.js, consum_atb.js)');
const enRO = appCtx({ lang: 'en', profile: 'RO' }), roRO = appCtx({ lang: 'ro', profile: 'RO' });
// 1.0 G4-a: valorile din rapoartele ESAC-Net pentru 2025 (asteptari schimbate, declarat)
t('fara profil: media tarii lipseste (editia o scoate), media UE/SEE e cea din raportul ESAC-Net 2025 (18,8 DDD, Access 62,3 %, anul 2025)',
  J([en.$('_esacCountry()'), en.$('_esacEu()')]), J([null, { ddd: 18.8, dddYear: 2025, access: 62.3, accessYear: 2025 }]));
t('cu profiles/RO.json: tara = DDD total care 24,2 (raportul 2025) si AWaRe pe sectorul spitalicesc 27,5 / 67,9 / 3,8 (exportul preliminar), anul 2025; UE/SEE neschimbata de profil',
  J([enRO.$('_esacCountry()'), enRO.$('_esacEu()')]), J([{ ddd: 24.2, awr: [27.5, 67.9, 3.8], dddYear: 2025, awrYear: 2025 }, { ddd: 18.8, dddYear: 2025, access: 62.3, accessYear: 2025 }]));
t('bmVal: valorile si comparatorul „near” (o medie, nu un prag)', J(['esac_country_ddd1000', 'esac_country_access', 'esac_country_watch', 'esac_country_reserve', 'esac_eu_ddd1000', 'esac_eu_access']
  .map(k => { const b = enRO.$('bmVal("atb",' + J(k) + ')'); return b && [b.value, b.comparator, b.year]; })),
  J([[24.2, 'near', 2025], [27.5, 'near', 2025], [67.9, 'near', 2025], [3.8, 'near', 2025], [18.8, 'near', 2025], [62.3, 'near', 2025]]));
t('bmVal fara profil: cheile tarii scoase (null), cele UE/SEE prezente', ['esac_country_ddd1000', 'esac_country_access', 'esac_eu_ddd1000', 'esac_eu_access'].map(k => en.$('bmVal("atb",' + J(k) + ')') ? 'da' : 'null').join(' '),
  'null null da da');
t('bmRefText: sursa cu anul si fisierul din ref/, in ambele limbi (tara, profilul RO)', enRO.$('bmRefText("atb","esac_country_access",true)') + ' || ' + roRO.$('bmRefText("atb","esac_country_access",false)'),
  // 1.0 (punctul 4 Fable, 02.12.2026): sursa = tabloul AMC nou, valorile neschimbate (asteptare schimbata, declarat)
  'Reference: 27.5% — ECDC AMC dashboard (amc.ecdc.europa.eu), Country report, AWaRe, hospital care, Romania, 2025, relative values (accessed 02.12.2026) || ' +
  'Referinta: 27,5% — ECDC, tabloul AMC (amc.ecdc.europa.eu), Country report, AWaRe, sector spitalicesc, Romania, 2025, valori relative (accesat 02.12.2026)');
t('bmRefText: media UE/SEE, cu unitatea si sursa, in ambele limbi', en.$('bmRefText("atb","esac_eu_ddd1000",true)') + ' || ' + ro.$('bmRefText("atb","esac_eu_ddd1000",false)'),
  'Reference: 18.8 DDD/1000 inhabitants/day — ECDC, ESAC-Net annual epidemiological report 2025 (2025 data), Table 3, total care (community + hospital), J01, EU/EEA || ' +
  'Referinta: 18,8 DDD/1000 loc./zi — ECDC, raportul anual ESAC-Net 2025 (date 2025), tabelul 3, total (comunitar + spital), J01, UE/SEE');
t('BM_EU_ONLY: valorile UE/SEE nu sunt in profil; un profil nu le poate da (validarea le refuza ca indicator)',
  [en.$('BM_EU_ONLY.filter(function(k){return PROFILE_BM_KEYS.indexOf(k)>=0}).length'), en.$('profileValidate({benchmarks:[{indicator:"atb.esac_eu_access",value:70}]},true).ok')].join(' '), '0 false');
t('profilul: anul datelor e optional, intreg intre 1990 si 2100; fara an, valoarea nu primeste anul editiei',
  [en.$('profileValidate({benchmarks:[{indicator:"atb.esac_country_access",value:30,year:2025}]},true).ok'), en.$('profileValidate({benchmarks:[{indicator:"atb.esac_country_access",value:30,year:1980}]},true).ok'),
    en.$('profileValidate({benchmarks:[{indicator:"atb.esac_country_access",value:30,year:2025.5}]},true).ok'),
    (() => { const c = appCtx({ lang: 'en', profile: { 'meta.country': 'XX', benchmarks: [{ indicator: 'atb.esac_country_ddd1000', value: 30 }] } }); return J(c.$('_esacCountry()')); })()].join(' '),
  'true false false {"ddd":30,"awr":null,"dddYear":null,"awrYear":null}');
t('_esacYr: „ (2025)” doar cu an', J([en.$('_esacYr(2025)'), en.$('_esacYr(null)')]), '[" (2025)",""]');
// 1.0 G3-d (b2): tinta OMS 60 % (aware_access) a iesit, fara document; in locul ei tinta globala ONU (access_global, 70 %) — asteptarea schimbata, declarat
t('tinta UE pentru Access e o tinta (65 %, Consiliu, 2030), separata de tinta globala ONU (BENCHMARKS atb.access_global 70); aware_access nu mai exista', [en.$('ESAC_EU_ACCESS_TARGET'), en.$('bmVal("atb","access_global").value'), String(en.$('bmVal("atb","aware_access")'))].join(' '), '65 70 null');

// ═════════════ K1: scara kitului de proteine (D9 a, D10, D10b) ═════════════
sec('K1: atpKitScaleCheck / atpKitScale / atpKitScaleText / atpProtScaleText (helpers.js)');
const kt = appCtx({ lang: 'en' });   // context propriu: CFG.prot_kit_scale si CFG.prot_attention_nc se schimba aici
const KIT = { name: 'Clean kit', steps: [{ label: '✓', state: 'clean' }, { label: '!', state: 'caution' }, { label: 'X', state: 'fail' }, { label: 'XX', state: 'fail' }, { label: 'XXX', state: 'fail' }] };
const chk = (o, L) => kt.$('(function(){var l=CFG.lang;CFG.lang=' + J(L || 'en') + ';var r=atpKitScaleCheck(' + J(o) + ');CFG.lang=l;return String(r)})()');
t('validare: o scara buna -> null', chk(KIT), 'null');
t('validare (engleza): prea putine trepte, eticheta goala, eticheta prea lunga, etichete duplicate (fara majuscule), stare necunoscuta, nume prea lung, nimic', [
  chk({ name: 'k', steps: [{ label: 'A', state: 'clean' }] }), chk({ steps: [{ label: '', state: 'clean' }, { label: 'B', state: 'fail' }] }),
  chk({ steps: [{ label: 'A'.repeat(21), state: 'clean' }, { label: 'B', state: 'fail' }] }), chk({ steps: [{ label: 'x', state: 'clean' }, { label: 'X', state: 'fail' }] }),
  chk({ steps: [{ label: 'A', state: 'clean' }, { label: 'B', state: 'gray' }] }), chk({ name: 'N'.repeat(41), steps: KIT.steps }), chk(null)].join(' | '),
  'The kit scale needs at least 2 steps. | Each step needs a label. | A step label has at most 20 characters. | The step labels must be different. | Choose the state of each step from the list. | The kit name has at most 40 characters. | The kit scale is not filled in.');
t('validare (romana): mesajul romanesc (_M)', [chk({ steps: [{ label: 'A', state: 'clean' }] }, 'ro'), chk({ steps: [{ label: 'x', state: 'clean' }, { label: 'X', state: 'fail' }] }, 'ro')].join(' | '),
  'Scara kitului are nevoie de cel putin 2 trepte. | Etichetele treptelor trebuie sa fie diferite.');
t('validare: limitele exacte trec (nume 40, eticheta 20, doua trepte, aceeasi stare de mai multe ori)', chk({ name: 'N'.repeat(40), steps: [{ label: 'A'.repeat(20), state: 'fail' }, { label: 'B', state: 'fail' }] }), 'null');
const withKit = (o, nc, expr) => kt.$('(function(){var k=CFG.prot_kit_scale,n=CFG.prot_attention_nc,l=CFG.lang;' + (o === undefined ? 'delete CFG.prot_kit_scale;' : 'CFG.prot_kit_scale=' + J(o) + ';') +
  'CFG.prot_attention_nc=' + J(nc) + ';var r=(' + expr + ');CFG.prot_kit_scale=k;CFG.prot_attention_nc=n;CFG.lang=l;return r})()');
t('atpKitScale: scara salvata, curatata (spatii); o scara invalida sau lipsa -> null', [J(withKit({ name: ' K ', steps: [{ label: ' A ', state: 'clean' }, { label: 'B', state: 'fail' }] }, true, 'atpKitScale()')),
  String(withKit({ steps: [{ label: 'A', state: 'clean' }] }, true, 'atpKitScale()')), String(withKit(undefined, true, 'atpKitScale()'))].join(' '),
  '{"name":"K","steps":[{"label":"A","state":"clean"},{"label":"B","state":"fail"}]} null null');
const EN_NC = 'No detectable protein = compliant; trace (borderline) and protein detected = non-compliant (with a trace the surface is re-cleaned and retested).';
const RO_NC = 'Curat = conform; atentie si proteine prezente = neconform (la atentie suprafata se recurata si se retesteaza).';
const RO_C = 'Curat = conform; atentie = conform cu avertisment (apare separat, suprafata se recurata si se retesteaza); proteine prezente = neconform.';
t('fraza cu scara, englezeste, treapta „atentie” neconforma (implicit): starile in ordine, treptele grupate pe stare', withKit(KIT, true, 'atpProtScaleText(true)'),
  EN_NC + ' The hospital’s kit (Clean kit): ✓ = no detectable protein; ! = trace (borderline); X, XX, XXX = protein detected.');
t('fraza cu scara, romaneste (exemplul din decizie), treapta „atentie” conforma cu avertisment', withKit(KIT, false, 'CFG.lang="ro",atpProtScaleText(false)'),
  RO_C + ' Kitul spitalului (Clean kit): ✓ = curat; ! = atentie; X, XX, XXX = proteine prezente.');
t('fraza fara scara (si cu o scara invalida): fraza generala, in ambele limbi', [withKit(undefined, true, 'atpProtScaleText(true)'), withKit({ steps: [] }, true, 'CFG.lang="ro",atpProtScaleText(false)')].join(' || '),
  EN_NC + ' The kit’s own steps (colours or symbols) are read against its instructions for use; the hospital can write its kit scale in Settings → Quality control and laboratory → ATP/UV Surfaces. || ' +
  RO_NC + ' Treptele kitului (culori sau simboluri) se citesc dupa instructiunile lui de utilizare; spitalul isi poate scrie scara kitului in Configurare → Autocontrol si laborator → Suprafete ATP/UV.');
t('fara nume de kit: fara paranteza; o stare fara trepte nu apare', withKit({ name: '', steps: [{ label: 'verde', state: 'clean' }, { label: 'mov', state: 'fail' }] }, true, 'CFG.lang="ro",atpKitScaleText(false)'),
  'Kitul spitalului: verde = curat; mov = proteine prezente.');
t('textul e simplu (fara HTML): locurile HTML il trec prin esc(); un <b> din nume ramane text', withKit({ name: '<b>K</b>', steps: [{ label: 'A', state: 'clean' }, { label: 'B', state: 'fail' }] }, true, 'esc(atpKitScaleText(true))'),
  'The hospital’s kit (&lt;b&gt;K&lt;/b&gt;): A = no detectable protein; B = protein detected.');
t('verdictul ramane al starii (protein_result): scara nu schimba nimic pe test', [withKit(undefined, true, 'atpVerdict({test_type:"protein",protein_result:"caution"})'), withKit(KIT, true, 'atpVerdict({test_type:"protein",protein_result:"caution"})'),
  withKit(KIT, true, 'atpVerdict({test_type:"protein",protein_result:"clean",kit_reading:"XXX"})')].join(' '), 'neconform neconform conform');
t('sincronizarea: prot_kit_scale e in CFG_SYNC_KEYS (valoarea intreaga, cel mai nou castiga), o singura regula', [kt.$('CFG_SYNC_KEYS.indexOf("prot_kit_scale")>=0'),
  kt.$('protectedKeys.indexOf("prot_kit_scale")<0&&CFG_LOCAL_ONLY.indexOf("prot_kit_scale")<0&&arrayKeys.indexOf("prot_kit_scale")<0')].join(' '), 'true true');

// ═════════════ Q2 asincron: micAggregate / xdrRun pe fixturi (ga inlocuit in contextul lab), apoi bilantul ═════════════
(async () => {
  try {
    const B1 = 'lot_complet', B2 = 'lot_doarR', B3 = 'lot_xdr';
    const L = [];
    // T2 2026, lotul complet: 12 E. coli (ciprofloxacina R la 6, ceftriaxona R la 3), 3 S. aureus (1 oxacilina R, 1 eticheta MRSA), 1 S. epidermidis
    // oxacilina R, 1 streptococ; lotul „doar R”: 3 K. pneumoniae (2 cu meropenem + ciprofloxacina R, „unknown” si „necunoscut” la proba; 1 cu gentamicina R)
    for (let i = 0; i < 12; i++) L.push(iso({ date: '2026-05-' + String(10 + i).padStart(2, '0'), sec: i < 7 ? 'ATI' : 'Chirurgie', sample: i < 4 ? 'hemocultura' : 'urocultura',
      org: 'Escherichia coli', code: 'ESCCOL', batch: B1, sus: [['Ciprofloxacina', i < 6 ? 'R' : 'S'], ['Gentamicina', 'S'], ['Meropenem', 'S'], ['Ceftriaxona', i < 3 ? 'R' : 'S']] }));
    L.push(iso({ date: '2026-05-03', sec: 'ATI', sample: 'hemocultura', org: 'Staphylococcus aureus', code: 'STAAUR', batch: B1, sus: [['Oxacilina', 'R']] }));
    L.push(iso({ date: '2026-05-04', sec: 'Chirurgie', sample: 'secretie plaga', org: 'Staphylococcus aureus MRSA', batch: B1, sus: [['Oxacilina', 'S']] }));
    L.push(iso({ date: '2026-05-05', sec: 'Medicala', sample: 'secretie plaga', org: 'Staphylococcus aureus', code: 'STAAUR', batch: B1, sus: [['Oxacilina', 'S']] }));
    L.push(iso({ date: '2026-05-06', sec: 'Chirurgie', sample: 'hemocultura', org: 'Staphylococcus epidermidis', batch: B1, sus: [['Oxacilina', 'R']] }));
    L.push(iso({ date: '2026-05-07', sec: 'Chirurgie', sample: 'exsudat faringian', org: 'Streptococcus pyogenes', batch: B1, sus: [['Penicilina', 'S']] }));
    L.push(iso({ date: '2026-06-01', sec: 'ATI', sample: 'unknown', org: 'Klebsiella pneumoniae', code: 'KLEPNE', batch: B2, sus: [['Meropenem', 'R'], ['Ciprofloxacina', 'R']] }));
    L.push(iso({ date: '2026-06-02', sec: 'ATI', sample: 'necunoscut', org: 'Klebsiella pneumoniae', code: 'KLEPNE', batch: B2, sus: [['Meropenem', 'R'], ['Ciprofloxacina', 'R']] }));
    // a treia, testata doar la gentamicina: in lotul „doar R” intra totusi in numitorul celorlalte categorii (regula G-07, v13.94)
    L.push(iso({ date: '2026-06-03', sec: 'ATI', sample: 'urocultura', org: 'Klebsiella pneumoniae', code: 'KLEPNE', batch: B2, sus: [['Gentamicina', 'R']] }));
    // T1 2026, lotul complet: 10 E. coli (ciprofloxacina R la 2, gentamicina R la 3)
    for (let i = 0; i < 10; i++) L.push(iso({ date: '2026-02-' + String(10 + i).padStart(2, '0'), sec: 'ATI', sample: 'urocultura', org: 'Escherichia coli', code: 'ESCCOL', batch: B1,
      sus: [['Ciprofloxacina', i < 2 ? 'R' : 'S'], ['Gentamicina', i < 3 ? 'R' : 'S'], ['Meropenem', 'S'], ['Ceftriaxona', 'S']] }));
    // T3 2026, pentru motorul XDR: E. coli MDR, K. pneumoniae XDR, E. coli sensibil, P. aeruginosa posibil XDR, streptococ, C. auris
    const xdrK = [['Ceftazidima', 'R'], ['Cefuroxima', 'R'], ['Gentamicina', 'R'], ['Ciprofloxacina', 'R'], ['Biseptol', 'R'], ['Meropenem', 'R'], ['Ertapenem', 'R'], ['Ampicilina', 'R'],
      ['Augmentin', 'R'], ['Piperacilina tazobactam', 'R'], ['Aztreonam', 'R'], ['Cefoxitin', 'R'], ['Cloramfenicol', 'R'], ['Tetraciclina', 'R'], ['Colistin', 'S'], ['Tigeciclina', 'S']];
    L.push(iso({ date: '2026-08-01', sec: 'ATI', sample: 'hemocultura', org: 'Escherichia coli', code: 'ESCCOL', batch: B3,
      sus: [['Ampicilina', 'R'], ['Ciprofloxacina', 'R'], ['Gentamicina', 'R'], ['Meropenem', 'S'], ['Ceftriaxona', 'S'], ['Colistina', 'S']] }));
    L.push(iso({ date: '2026-08-02', sec: 'ATI', sample: 'unknown', org: 'Klebsiella pneumoniae', code: 'KLEPNE', batch: B3, sus: xdrK }));
    L.push(iso({ date: '2026-08-03', sec: 'Chirurgie', sample: 'urocultura', org: 'Escherichia coli', code: 'ESCCOL', batch: B3, sus: [['Ampicilina', 'S'], ['Ciprofloxacina', 'S'], ['Gentamicina', 'S']] }));
    L.push(iso({ date: '2026-08-04', sec: 'ATI', sample: 'necunoscut', org: 'Pseudomonas aeruginosa', code: 'PSEAER', batch: B3,
      sus: [['Meropenem', 'R'], ['Ciprofloxacina', 'R'], ['Ceftazidima', 'R'], ['Amikacina', 'I']] }));
    L.push(iso({ date: '2026-08-05', sec: 'Chirurgie', sample: 'exsudat faringian', org: 'Streptococcus pyogenes', batch: B3, sus: [['Penicilina', 'S']] }));
    L.push(iso({ date: '2026-08-06', sec: 'ATI', sample: 'hemocultura', org: 'Candida auris', batch: B3, sus: [] }));
    lab.__ISO = L;
    lab.$('ga=async function(s){return s==="lab_isolates"?__ISO.slice():[]}');

    sec('micAggregate (raport_micro.js) pe fixturi: micPeSectie, micEvolutie, micSchitaConcluzii');
    const d2 = await lab.$('micAggregate(2026,2)'), d1 = await lab.$('micAggregate(2026,1)');
    const G = (d, k) => d.germeni.find(x => x.cheie === k);
    t('agregarea T2: total, modul pe loturi (unul complet, unul „doar R”) = mixt', [d2.total, d2.mod, d2.nrLoturi, d2.nrLoturiComplete].join(' '), '20 mixt 2 1');
    t('E. coli T2: 12 tulpini; rezistentele raportate pe categorii cu numitorul pe tulpina (ciprofloxacina 6/12, ceftriaxona 3/12); categoriile fara R nu apar',
      J(G(d2, 'ecoli').rezistente.map(r => [r.k, r.nR, r.numitor, r.pct])), '[["fluoroq",6,12,50],["ceph23",3,12,25]]');
    t('E. coli T2: C3G-NS dedus (ceftriaxona R) doar pe lotul complet: 3', G(d2, 'ecoli').c3gns, '3');
    t('S. aureus: MRSA = oxacilina R dedusa (1) + eticheta MRSA (1); S. epidermidis cu oxacilina R e MRCoNS, nu MRSA', [G(d2, 'saureus').n, G(d2, 'saureus').mrsa, G(d2, 'scn').mrcons, G(d2, 'scn').mrsa].join(' '), '3 2 1 0');
    t('K. pneumoniae din lotul „doar R”: numitorul = TOATE tulpinile lotului (3), si cele netestate in categorie (G-07), deci 2/3, nu 2/2; CAR-NS dedus nu se numara (doar pe loturi complete)',
      J([G(d2, 'klebsiella').nDoarR, G(d2, 'klebsiella').rezistente.map(r => [r.k, r.nR, r.nTestat, r.numitor, r.pct]), G(d2, 'klebsiella').carns]),
      '[3,[["carbapeneme",2,2,3,66.67],["fluoroq",2,2,3,66.67],["gentamicina",1,1,3,33.33]],0]');
    t('„unknown” si „necunoscut” la proba = un singur rand (labSampleLabel)', J(G(d2, 'klebsiella').peProdus), '{"necunoscut":{"n":2,"sectii":{"ATI":2}},"urocultura":{"n":1,"sectii":{"ATI":1}}}');
    t('micPeSectie: tulpinile germenului pe sectie; germen absent -> null', J(lab.$('micPeSectie')(d2, 'ecoli')) + ' ' + String(lab.$('micPeSectie')(d2, 'nimic')), '{"ATI":7,"Chirurgie":5} null');
    const evo = lab.$('micEvolutie')(d2, d1);
    t('micEvolutie T2 fata de T1 (E. coli, 12 si 10 tulpini): fluorochinolone +30, gentamicina -30 (scaderea la 0 apare), C3G +25; carbapenemele egale (0 = 0) nu ocupa rand',
      J(Object.keys(evo).sort().map(k => [k, evo[k].inainte, evo[k].acum, evo[k].delta])), J([['ecoli|ceph23', 0, 25, 25], ['ecoli|fluoroq', 20, 50, 30], ['ecoli|gentamicina', 30, 0, -30]]));
    t('micEvolutie: fara perioada anterioara sau cu ea goala -> null (nu zero)', [String(lab.$('micEvolutie')(d2, null)), String(lab.$('micEvolutie')(d2, { total: 0, germeni: [] }))].join(' '), 'null null');
    // perioada anterioara = copia lui T2 cu procentele S. aureus si E. coli schimbate: doar E. coli (12 tulpini) se compara, S. aureus (3) nu
    const d2b = JSON.parse(J(d2)); G(d2b, 'saureus').cat.oxacilina.r = 0; G(d2b, 'ecoli').cat.fluoroq.r = 3;
    t('micEvolutie: un germen sub 10 tulpini intr-o perioada nu se compara (S. aureus are 3; schimbarea lui nu apare, cea a lui E. coli da)',
      J(Object.keys(lab.$('micEvolutie')(d2, d2b)).sort()), '["ecoli|fluoroq"]');
    d2._evo = evo;
    const sc = lab.$('micSchitaConcluzii')(d2);
    const has = [/^Sectiile care au trimis cele mai multe probe pentru analize bacteriologice au fost ATI, Chirurgie, Medicala\./, /Rezistenta Escherichia coli la [^:]+: 50,0 % \(6\/12\)\./,
      /\[Doar 1 din 2 loturi importate contin S\/I\/R complet;/, /a crescut 30,0 puncte procentuale, de la 20,0 % la 50,0 %\..*a scazut 30,0 puncte procentuale, de la 30,0 % la 0,0 %\..*a crescut 25,0 puncte procentuale, de la 0,0 % la 25,0 %\./,   // 1.0 G0-e (A7) / G0-f (F6): o zecimala peste tot
      /\[Recomandarea terapeutica ce decurge din aceste cifre: de completat\.\]$/].map(re => re.test(sc));
    t('micSchitaConcluzii: sectiile cu cele mai multe probe, rezistentele >= 50 % cu cel putin 3 tulpini (K. pneumoniae 2/2 nu), nota lotului mixt, evolutia sortata dupa marime, recomandarea de completat',
      has.join(' '), 'true true true true true');
    t('micSchitaConcluzii: K. pneumoniae 66,67 % pe 2 tulpini rezistente nu intra (pragul de 3)', /Klebsiella/.test(sc), false);
    t('micSchitaConcluzii: fara tulpini -> fraza de perioada goala', lab.$('micSchitaConcluzii({total:0,germeni:[]})'), '[Nicio tulpina inregistrata pe perioada.]');

    sec('xdrRun + xdrMDRSummary (xdr.js) pe fixturi: clasele exclusive, numitorul, „cel putin MDR”');
    const dx = await lab.$('xdrRun(2026,3)');
    t('clasele motorului pe cele sase tulpini (E. coli MDR, K. pneumoniae XDR, E. coli sensibil, P. aeruginosa posibil XDR, streptococ fara tabel, C. auris)',
      dx.rezultate.map(r => String(r.clasa)).join(' '), 'MDR XDR non_MDR posibil_XDR null CAURIS');
    const sm = lab.$('xdrMDRSummary')(dx);
    const bk = b => [b.n, b.clasificate, b.mdrPlus, b.mdr, b.posibil, b.xdr, b.pdr, b.cauris, String(b.pct)].join('/');
    t('total: n 6, clasificabile 4 (streptococul si C. auris n-au tabel Magiorakos), cel putin MDR 3 = MDR + posibil XDR + XDR, clasa MDR 1, pct 3/4 = 75; neclasificate 2',
      bk(sm.total) + ' ' + sm.neclasificate, '6/4/3/1/1/1/0/1/75 2');
    t('„cel putin MDR” si clasele exclusive: clasele se aduna la cele clasificate (mdr + posibil + xdr + pdr + non-MDR)', (sm.total.mdr + sm.total.posibil + sm.total.xdr + sm.total.pdr + 1) + ' = ' + sm.total.clasificate, '4 = 4');
    t('pe germeni (n/clasificate/cel putin MDR/MDR/posibil/XDR/PDR/C. auris/pct), in ordinea „cel putin MDR”, apoi n', J(sm.germeni.map(b => [b.cheie, bk(b)])),
      J([['ecoli', '2/2/1/1/0/0/0/0/50'], ['klebsiella', '1/1/1/0/0/1/0/0/100'], ['pseudomonas', '1/1/1/0/1/0/0/0/100'],
        ['strepto', '1/0/0/0/0/0/0/0/null'], ['candida', '1/0/0/0/0/0/0/1/null']]));
    t('pe germeni: streptococul si C. auris au pct null („—”), nu 0', sm.germeni.filter(b => b.clasificate === 0).map(b => String(b.pct)).join(' '), 'null null');
    t('pe sectii: ATI 4 tulpini, 3 clasificate, toate cel putin MDR; Chirurgie 2, 1 clasificata, 0 % (o masuratoare, cu numitor)', J(sm.sectii.map(b => [b.cheie, bk(b)])),
      J([['ATI', '4/3/3/1/1/1/0/1/100'], ['Chirurgie', '2/1/0/0/0/0/0/0/0']]));
    t('pe produse: „unknown” si „necunoscut” un singur rand', J(sm.produse.map(b => [b.cheie, b.n])), J([['necunoscut', 2], ['hemocultura', 2], ['urocultura', 1], ['exsudat faringian', 1]]));
  } catch (e) { fails.push('Q2 asincron: ' + e.message); lines.push('FAIL  Q2 asincron s-a oprit: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); }

  // ═════════════ 0.43 T0: raportul trimestrial si numerotarea Raportului Anual (T-1–T-8) ═════════════
  // Generatoarele Word ruleaza in context cu ga() pe fixturi; makeDoc / saveDocx prind lista de paragrafe, iar textul se strange din
  // obiectele docx (w:p -> sirurile w:t), un paragraf pe linie (si fiecare celula de tabel e un paragraf). Graficele cad (fara canvas),
  // in try-ul generatorului, ca pe un calculator fara Chart.
  try {
    const wordText = (c) => {
      const doc = c.$('window.__DOC'), out = [], seen = new Set();
      const walk = (o, acc) => {
        if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
        if (o.rootKey === 'w:t') { (o.root || []).forEach(x => { if (typeof x === 'string') acc.push(x); }); return; }
        if (o.rootKey === 'w:p') { const a = []; (o.root || []).forEach(x => walk(x, a)); out.push(a.join('')); return; }
        for (const k of Object.keys(o)) { const v = o[k]; if (Array.isArray(v)) v.forEach(x => walk(x, acc)); else if (v && typeof v === 'object') walk(v, acc); }
      };
      doc.forEach(x => walk(x, [])); return out.filter(Boolean);
    };
    const tqFix = {
      iaam: [{ id: 'q1a', year: 2026, month: 1 }, { id: 'q1b', year: 2026, month: 2 }, { id: 'q1c', year: 2026, month: 3 }, { id: 'q2a', year: 2026, month: 5 }],
      autocontrol: [], atb_consum: [], atp: [], uvcheck: [], trainings: [],
      // un cod cu cantitati (18 01 03*), unul la 0 in trimestru (18 01 04), unul fara nicio inregistrare (20 03 01)
      deseuri: [{ id: 'd4', year: 2026, month: 4, w1: 100, w2: 0 }, { id: 'd5', year: 2026, month: 5, w1: 50.5 }, { id: 'd1', year: 2026, month: 1, w1: 150.5 }],
      // doar o inregistrare de stoc in trimestru: nici intrari, nici iesiri
      biocide: [{ id: 'b4', year: 2026, month: 4, type: 'stoc', value_lei: 10 }],
      // T-6: doua audituri din trimestrul anterior fara an / trimestru salvat, doar data: ISO si Z.L.AAAA (pe care new Date nu o citeste)
      audits: [{ id: 'a1', year: 2026, date: '2026-01-01', audit_type: 'x', compliance_pct: 90 }, { id: 'a2', year: 2026, date: '31.03.2026', audit_type: 'x', compliance_pct: 80 }],
      hospital_activity: [{ id: 'ha_2026', year: 2026, months: Array.from({ length: 12 }, () => ({ omzile: 3000, externati: 500, paturi_medii: 110.5 })) }]
    };
    const tqCtx = (lang) => {
      const c = appCtx({ lang });
      c.$('(function(D){window.__D=D;ga=async function(s){return (D[s]||[]).slice()};checkIncompleteIaam=async function(){return true};showGen=function(){};hideGen=function(){};' +
        'logActivity=function(){};wChartImage=async function(){throw new Error("fara canvas")};makeDoc=function(ch){return ch};saveDocx=async function(ch){window.__DOC=ch};' +
        'console.warn=function(){};CFG.waste_codes=[{id:"w1",code:"18 01 03*"},{id:"w2",code:"18 01 04"},{id:"w3",code:"20 03 01"}];A.year=2026})(' + J(tqFix) + ')');
      return c;
    };
    const after = (L, label, n) => { const i = L.indexOf(label); return i < 0 ? '(lipsa ' + label + ')' : L.slice(i + 1, i + 1 + (n || 1)).join(' | '); };
    sec('0.43 T0: genTrimestrial (T-1–T-7) pe fixturi, in romana si in engleza');
    const qr = tqCtx('ro'); await qr.$('genTrimestrial(2)'); const R = wordText(qr);
    const qe = tqCtx('en'); await qe.$('genTrimestrial(2)'); const E = wordText(qe);
    t('T-1: paturile medii si DMS cu separatorul limbii (ro 110,5 / 6,0; en 110.5 / 6.0)',
      after(R, 'Paturi medii functionale') + ' ' + after(R, 'DMS (zile)') + ' / ' + after(E, 'Average operational beds') + ' ' + after(E, 'ALOS (days)'), '110,5 6,0 / 110.5 6.0');
    // 1.0 G0-c (N9): totalul de deseuri cu o zecimala, ca in Deseuri si in Raportul Anual (pana la 1.0 rotunjit la kg: „151 kg”)
    t('T-1: deseurile pe 1000 de zile-pacient cu doua zecimale fixe, pe lunile cu cantitati, spuse (150,5 kg / 6 000 zile-pacient = 25,08; 1.2, pana acum pe tot trimestrul)', after(R, 'Deseuri totale'), '150,5 kg (25,08/1000 zile-pat, apr–mai)');
    t('T-1b: DDD/100 fara inregistrari de consum = „—” in sumar (ro, en), nu 0,00', after(R, 'DDD/100 zile-pat') + ' ' + after(E, 'DDD/100 patient-days'), '— —');
    const cmpR = R.lastIndexOf('DDD/100 zile-pat');
    t('T-1b: si in comparatia cu trimestrul anterior („—” in ambele coloane)', R.slice(cmpR + 1, cmpR + 3).join(' | '), '— | —');
    t('T-2: tabelul deseurilor are doar codul cu cantitati in trimestru (18 01 04 la 0 si 20 03 01 fara date nu primesc rand), cu o zecimala',
      J([R.includes('18 01 04'), R.includes('20 03 01'), after(R, '18 01 03*', 3)]), J([false, false, '100,0 | 50,5 | 150,5']));
    t('T-3: biocidele fara intrari / fara iesiri in trimestru o spun, nu „0 EUR” (ro, en)',
      after(R, 'Intrari trimestru') + ' / ' + after(R, 'Consum (iesiri) trimestru') + ' / ' + after(E, 'Receipts this quarter') + ' / ' + after(E, 'Consumption (issues) this quarter'),
      'fara intrari in trimestru / fara consum in trimestru / no receipts this quarter / no consumption this quarter');
    const cmpCases = R.indexOf('Cazuri IAAM', R.indexOf('9.1. Trimestrul anterior (TI 2026)')), cmpCasesE = E.indexOf('HAI cases', E.indexOf('9.1. Previous quarter (Q1 2026)'));   // 0.43 T2: comparatia pe doua axe
    t('T-5: tendinta in cuvinte, cu judecata unde scaderea e o imbunatatire (cazuri IAAM 3 -> 1)', R.slice(cmpCases + 1, cmpCases + 5).join(' | ') + ' / ' + E.slice(cmpCasesE + 3, cmpCasesE + 5).join(' | '),
      '3 | 1 | -2 | in scadere — favorabil / -2 | decreasing — favourable');
    const cmpTr = R.indexOf('Sesiuni instruire', cmpCases);
    t('T-7: la valori egale delta e „0” si tendinta „neschimbat”, nu „+0” / „=” (sesiuni de instruire 0 -> 0)', R.slice(cmpTr + 1, cmpTr + 5).join(' | '), '0 | 0 | 0 | neschimbat');
    const cmpAud = R.indexOf('Audituri efectuate', cmpCases);
    // (fusul e fixat pe Europe/Bucharest in acest fisier, deci efectul la vest de Greenwich al lui new Date('AAAA-LL-ZZ') nu se vede aici; se vede
    // diferenta pe o data Z.L.AAAA, pe care new Date o da invalida)
    t('T-6: comparatia filtreaza ca trimestrul curent (parseDate, nu new Date): 2026-01-01 si 31.03.2026 intra amandoua in T1', R.slice(cmpAud + 1, cmpAud + 5).join(' | '), '2 | 0 | -2 | in scadere');
    // 0.43 (T1) - ATP si UV pe parseDate: o data Z.L.AAAA (pe care new Date nu o citeste) intra in trimestrul ei
    const qa = tqCtx('ro'); qa.$('__D.atp=[{id:"p1",year:2026,date:"15.04.2026",rlu:10,threshold:100},{id:"p2",year:2026,date:"2026-07-01",rlu:10,threshold:100}];' +
      '__D.uvcheck=[{id:"u1",year:2026,date:"30.06.2026",result:"pass"},{id:"u2",year:2026,date:"31.03.2026",result:"pass"}]');
    await qa.$('genTrimestrial(2)'); const RA = wordText(qa);
    t('T1 (restul lui T-6): ATP si UV in trimestru dupa parseDate — 15.04.2026 si 30.06.2026 intra, 01.07 si 31.03 nu',
      after(RA, 'ATP (bioluminescenta)') + ' / ' + after(RA, 'UV Check'), '1 / 1');
    // 0.43 T2: ordinea D3 — 10 masurile, 11 concluziile numerotate, 12 graficele (aici nu se deseneaza, fara canvas), apoi semnaturile
    const iM = R.indexOf('10. Masuri si Recomandari'), iC = R.indexOf('11. Concluzii');
    t('T-4 (T2): masurile (10) inaintea concluziilor (11, numerotate); nicio „Concluzii si Recomandari” fara numar; dupa concluzii doar lista lor numerotata',
      J([iM > 0 && iC > iM, R.includes('Concluzii si Recomandari'), R.slice(iC + 1).filter(l => /^\d+\.\d* /.test(l) && !/^\d+\. [A-Z]/.test(l)).length]), J([true, false, 0]));
    // T-1, static: in tot genTrimestrial niciun numar afisat prin toFixed / String(Math.round(...)) (singurul toFixed ramas e rotunjirea din _delta)
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'rapoarte.js'), 'utf8');
    const gt = src.slice(src.indexOf('function _tqTrend('), src.indexOf('// ── PV Sedinta CPIAAM ──'));
    t('T-1 (static, T2): genTrimestrial si ajutoarele lui (_tq*) nu afiseaza zecimale prin toFixed sau String(Math.round(…)), ci prin fnd',
      J([(gt.match(/\.toFixed\(/g) || []).length, /String\(Math\.round\(/.test(gt), /12\. Analize Grafice T'[^]*wSigBlock/.test(gt.slice(gt.indexOf("'11. Concluzii'")))]), J([0, false, true]));

    sec('0.43 T0 (T-8): numerotarea Raportului Anual, subcapitolele conditionate');
    const an = tqCtx('ro');
    an.$('__D.iaam=["s1","s2","s3"].map(function(s,i){return {id:"i"+i,year:2026,month:4+i,section:s,organism:"Escherichia coli",risk_factors:["CVC"]}});' +
      // fara observatii-cheie: pana la 0.42 „Factori de Risc Dominanti” ramanea „N.3”, fara N.2
      'var __aR=analyzeIAAMRich;analyzeIAAMRich=function(){var r=__aR.apply(this,arguments);r.insights=[];return r}');
    await an.$('genRaportAnualWord()'); const AL = wordText(an);
    const subs = AL.filter(l => /^\d+\.\d+\. /.test(l)), byCh = {};
    subs.forEach(l => { const m = l.match(/^(\d+)\.(\d+)\. /); (byCh[m[1]] = byCh[m[1]] || []).push(+m[2]); });
    const gaps = Object.keys(byCh).filter(k => byCh[k].some((n, i) => n !== i + 1)).map(k => k + ':' + byCh[k].join(','));
    t('T-8 (T3): in fiecare capitol subcapitolele se numara 1, 2, 3 … fara goluri (IAAM cu cazuri: 1.1–1.4, focarele 1.5, recomandarile 1.6; graficele IAAM fara observatii si fara referinte: factorii de risc N.1)',
      J([gaps, subs.includes('1.5. Focare') && subs.includes('1.6. Recomandari IAAM'), subs.some(l => /^\d+\.1\. Factori de Risc Dominanti$/.test(l))]), J([[], true, true]));   // 1.0 G0-e (A20): fara profil nu exista valoare de referinta IAAM, deci sectiunea de comparatie lipseste si factorii de risc sunt N.1
    const an2 = tqCtx('ro'); an2.$('__D.iaam=[];var __rA=runAllAnalysis;runAllAnalysis=function(){var r=__rA.apply(this,arguments);if(!r.atb.recommendations.length)r.atb.recommendations.push("x");return r}');   // o recomandare la antibiotice si fara consum, ca sa se vada numarul
    await an2.$('genRaportAnualWord()'); const AL2 = wordText(an2);
    t('T-8 (T3): fara cazuri IAAM focarele sunt 1.1 si recomandarile IAAM 1.2, iar fara consum de antibiotice recomandarile sunt 5.1 (nu 5.2)',
      J(AL2.filter(l => /^1\.\d+\. Focare$|^[15]\.\d+\. Recomandari/.test(l))), J(['1.1. Focare', '1.2. Recomandari IAAM', '5.1. Recomandari Antibiotice']));
  // ═════════════ 0.43 T2: raportul trimestrial pe structura PV-ului (D1–D3), fixturi cu si fara date ═════════════
  try {
    const wt = (c) => { const doc = c.$('window.__DOC'), out = [], seen = new Set();
      const walk = (o, acc) => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
        if (o.rootKey === 'w:t') { (o.root || []).forEach(x => { if (typeof x === 'string') acc.push(x); }); return; }
        if (o.rootKey === 'w:p') { const a = []; (o.root || []).forEach(x => walk(x, a)); out.push(a.join('')); return; }
        for (const k of Object.keys(o)) { const v = o[k]; if (Array.isArray(v)) v.forEach(x => walk(x, acc)); else if (v && typeof v === 'object') walk(v, acc); } };
      doc.forEach(x => walk(x, [])); return out.filter(Boolean); };
    const HA2 = (y, omz, secs) => ({ id: 'ha_' + y, year: y, months: Array.from({ length: 12 }, (_, i) => ({ omzile: omz, externati: 400, paturi_medii: 100,
      sections: (secs || []).map(x => ({ section_id: x.id, omzile: x.omz[i] })) })) });
    const F2 = {
      iaam: [{ id: 'c1', year: 2026, month: 4, section: 'sA', organism: 'Escherichia coli', mdr: true, origin: 'internare_curenta' },
        { id: 'c2', year: 2026, month: 4, section: 'sA', organism: 'Staphylococcus aureus', origin: 'acelasi_spital' },
        { id: 'c3', year: 2026, month: 6, section: 'sB', organism: 'Escherichia coli', origin: 'alt_spital' },
        { id: 'c4', year: 2026, month: 5, section: 'sB', classification: 'infirmat' },
        { id: 'p1', year: 2026, month: 2, section: 'sA' }, { id: 'l1', year: 2025, month: 5, section: 'sA' }, { id: 'l2', year: 2025, month: 6, section: 'sA' }],
      autocontrol: [{ id: 'u1', year: 2026, month: 4, quarter: 2, section: 'sA', probe_type: 'pt1', result: 'neconform' }, { id: 'u2', year: 2026, month: 5, quarter: 2, section: 'sA', probe_type: 'pt1', result: 'conform' },
        { id: 'u3', year: 2026, month: 5, quarter: 2, section: 'sB', probe_type: 'pt2', result: 'conform' }, { id: 'u4', year: 2026, month: 6, quarter: 2, section: 'sB', probe_type: 'pt2', result: 'conform' },
        { id: 'u0', year: 2026, month: 2, quarter: 1, section: 'sA', probe_type: 'pt1', result: 'neconform' }],
      deseuri: [{ id: 'd4', year: 2026, month: 4, w1: 100, w2: 0 }, { id: 'd5', year: 2026, month: 5, w1: 300 }, { id: 'd6', year: 2026, month: 6, w1: 200 }],
      biocide: [{ id: 'b1', year: 2026, month: 1, type: 'stoc_initial', value_lei: 1000 }, { id: 'b2', year: 2026, month: 2, type: 'intrare', value_lei: 500 },
        { id: 'b3', year: 2026, month: 3, type: 'iesire', value_lei: 300 }, { id: 'b4', year: 2026, month: 4, type: 'iesire', value_lei: 200, product_name: 'Gel maini', product_type: 'TP1', quantity: 10, unit: 'flacon' },
        { id: 'b5', year: 2026, month: 5, type: 'intrare', value_lei: 100 }],
      atb_consum: [{ id: 'ab1', year: 2026, month: 4, atc: 'J01CA04', atb_name: 'Amoxicilina', quantity_g: 1000 }],
      audits: [{ id: 'a1', year: 2026, date: '2026-04-10', audit_type: 'x', compliance_pct: 90 }, { id: 'a9', year: 2025, date: '2025-05-01', audit_type: 'x', compliance_pct: 70 }],
      trainings: [{ id: 't1', year: 2026, date: '2026-05-05', topic: 'Igiena mainilor', participant_count: 10 }],
      outbreaks: [{ id: 'o1', year: 2026, name: 'Rotavirus — A', sections: ['sA'], date_start: '2026-05-02', date_stop: '', case_ids: ['c1', 'c2'] }],
      atp: [], uvcheck: [], objectives: [], pps: [],
      hospital_activity: [HA2(2026, 3000, [{ id: 'sA', omz: [null, null, null, 280, 280, null, null, null, null, null, null, null] }, { id: 'sB', omz: Array(12).fill(500) }]), HA2(2025, 2900)]
    };
    const t2Ctx = (lang, fix) => { const c = tqCtx(lang); c.$('(function(D){for(var k in D)__D[k]=D[k];CFG.sections=[{id:"sA",name:"A",beds:10,type:"sectie"},{id:"sB",name:"B",beds:20,type:"sectie"},{id:"sZ",name:"Z",beds:5,type:"spitalizare_zi"}];' +
      'CFG.probe_types=[{id:"pt1",name:"Maini personal"},{id:"pt2",name:"Suprafete"}];CFG.biocide_budget=10000})(' + J(fix || {}) + ')'); return c; };
    const nx = (L, label, n, from) => { const i = L.indexOf(label, from || 0); return i < 0 ? '(lipsa ' + label + ')' : L.slice(i + 1, i + 1 + n).join(' | '); };
    // 23.12.2026 (auditul documentelor): fiecare document Word, pe datele demo complete. In corp stau numai paragrafe si tabele (un rand pus direct in corp
    // nu se vede in Word: asa ieseau obiectivele, goale), randurile stau in tabele, iar fiecare rand are cate celule are tabelul coloane.
    sec('documentele Word pe datele demo: construite corect, cu cifrele reparate la auditul din 23.12.2026');
    {
      const DEMO = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'demo_data.json'), 'utf8'));
      DEMO.__P = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../profiles/RO.json'), 'utf8')).profile;
      const dm = tqCtx('ro');
      dm.$('(function(D){for(var s in D)if(Array.isArray(D[s]))__D[s]=D[s];Object.assign(CFG,D.config);CFG.country_profile=D.__P;delete CFG.waste_codes;ensureConfigIds();_cfgRefresh();CFG.lang="ro";closeM=function(){};saveAs=function(){};alert=function(m){throw new Error(m)};console.error=function(){};' +
        'saveDocx=docx.Packer.toBlob=async function(d){window.__DOC=Array.isArray(d)?d:d.documentWrapper.document.body.root.filter(function(x){return x.rootKey!=="w:sectPr"});return {}}})(' + J(DEMO) + ')');
      if (!(await dm.$('(CFG.waste_codes||[]).length'))) dm.$('(function(){CFG.waste_codes=["01 01","01 02","01 03*","01 04","01 06*","01 07","01 08*","01 09"].map(function(c,i){return {id:"w0"+(i+1),code:"18 "+c}}).concat([{id:"w10",code:"20 01 01"},{id:"w11",code:"20 01 08"},{id:"w12",code:"20 03 01"}])})()');
      const id = (s, q) => J((DEMO[s].filter(r => (r.year === 2026 || String(r.date || '').startsWith('2026')) && (!q || q(r)))[0] || {}).id);
      const DOCS = ['genRaportAnualWord()', 'genTrimestrial(3)', 'genTrimestrial(3,{pv:true})', 'genPVCPIAAM()', 'genPVCPIAAM({full:true})', 'genAnalizaIAAMWord()', 'genAnalizaAutoWord()', 'genAnalizaDesWord()',
        'genConsumATBWord()', 'genRaportMicroWord(3)', 'genObiectiveWord()', 'exportMultiAnWord()', 'exportPPSWord()', 'genAntibiogramaWord()', 'genRiskMapWord()', 'genAESUnitSheetWord()', 'genICDUnitSheetWord()',
        'genICDCaseWord(' + id('icd_cases', r => r.kind !== 'unit') + ')', 'genFisaIAAM(' + id('iaam') + ')', 'genAnchetaWord(' + id('iaam') + ')', 'genFocarWord(' + id('outbreaks') + ')', 'genTrainingWord(' + id('trainings') + ')',
        'genIgmFilteredReport()', 'genAuditBlankForm()', 'genIgmBlankForm()', 'genDotareBlankForm()'].concat([...new Set(DEMO.audits.filter(a => a.year === 2026).map(a => a.audit_type))].map(k => '_genAuditWord(' + id('audits', a => a.audit_type === k) + ')'));
      const shape = d => { const bad = [], T = o => o && o.rootKey, kids = (o, k) => (o.root || []).filter(x => T(x) === k);
        const walk = (o, up) => { if (!o || typeof o !== 'object') return; const k = T(o);
          if (k === 'w:tr' && up !== 'w:tbl') bad.push('rand in ' + up); if (k === 'w:tc' && up !== 'w:tr') bad.push('celula in ' + up); if (k === 'w:tbl' && up !== 'corp' && up !== 'w:tc') bad.push('tabel in ' + up);
          if (k === 'w:tbl') { const g = kids(o, 'w:tblGrid')[0], n = g ? kids(g, 'w:gridCol').length : 0; if (!kids(o, 'w:tr').length) bad.push('tabel fara randuri');
            kids(o, 'w:tr').forEach(r => { const c = kids(r, 'w:tc'), sp = JSON.stringify(c, (key, v) => key === 'fileChild' ? undefined : v).includes('gridSpan'); if (n > 1 && !sp && c.length !== n) bad.push('rand cu ' + c.length + ' celule la ' + n + ' coloane'); }); }
          (Array.isArray(o.root) ? o.root : []).forEach(x => walk(x, k)); };
        d.forEach(x => { if (T(x) === 'w:p' || T(x) === 'w:tbl') walk(x, 'corp'); else bad.push('in corp: ' + (T(x) || typeof x)); }); return [...new Set(bad)]; };
      const bad = {}, W = {};
      for (const g of DOCS) { dm.$('window.__DOC=null'); try { await dm.at('2026-12-23T10:00:00', () => dm.$(g)); const d = dm.$('window.__DOC'); if (!d) bad[g] = 'niciun document'; else { const b = shape(d); if (b.length) bad[g] = b; W[g] = wt(dm); } } catch (e) { bad[g] = String(e && e.message); } }
      t('toate documentele Word (' + DOCS.length + '): in corp doar paragrafe si tabele, randurile in tabele, celulele cate coloanele', J(bad), '{}');
      const G = (g, l, n) => nx(W[g] || [], l, n);
      t('coperta si semnatura: managerul e managerul, nu directorul medical', J([(W['genRaportAnualWord()'] || []).filter(l => /^Manager: /.test(l)), G('genPVCPIAAM()', 'MANAGER SPITAL', 1), G('genPVCPIAAM()', 'DIRECTOR MEDICAL', 1)]), J([['Manager: Ec. Ana Fictiva'], 'Ec. Ana Fictiva', 'Dr. Ion Test']));
      t('obiectivele: randul de sumar si al treilea obiectiv sunt in document', J([G('genObiectiveWord()', 'Grad', 5), G('genObiectiveWord()', 'Rata IAAM', 4)]), J(["Obiective active | 20 | 12 | 7 | 63,2 %","Rata IAAM ‰ | ≤ 5 ‰ | 0,85 ‰ | Conform"]));

      t('% MDR langa referinta: pe definitia referintei (toate cazurile), cu fractia', J(W['genAnalizaIAAMWord()'].filter(l => /MDR din total|Referinta MDR/.test(l))), J(["% MDR din total IAAM (11 din 38)","Referinta MDR e stabilita pe toate cazurile IAAM. Din cazurile cu germeni care pot fi MDR, 11 din 23 sunt MDR (47,8 %), procentul folosit in restul documentului."]));

      t('multi-an: totalul anului, schimbarea pe aceleasi luni, lunile fara date „—”', J([G('exportMultiAnWord()', 'Total cazuri IAAM', 3), G('exportMultiAnWord()', 'Conformitate autocontrol — microbiologic', 3), G('exportMultiAnWord()', 'Total deseuri (kg)', 3), W['exportMultiAnWord()'].slice(-60).join('|').match(/Oct\|[^|]*\|[^|]*/)]), J(["59 | 38 | ↑ 1 (ian–sep: 37 → 38)","91,8% | 92,4% | ↑ 1,6 p.p. (ian–sep: 90,8% → 92,4%)","82.545 | 60.635 | ↓ 2,3% (ian–sep: 62.044 → 60.635)",["Oct|5|—"]]));

      t('ancheta: data finalizarii e a validarii, nu ziua in care s-a tiparit; focarul: numarul de cazuri', J([nx(W[DOCS.find(g => /^genAncheta/.test(g))], 'Data finalizarii', 1), nx(W[DOCS.find(g => /^genFocar/.test(g))], 'Numar cazuri', 1)]), J([DEMO.iaam.find(r => r.year === 2026).validated_date.split('-').reverse().join('.'), String(DEMO.outbreaks.find(o => o.year === 2026).case_ids.length)]));

      t('PPS manual: prevalenta IAAM, pacientii cu antibiotice si indicatia documentata, cu fractia', G('exportPPSWord()', 'Valoare', 6), 'Prevalenta IAAM (IAAM identificate / pacienti evaluati) | 5,3 % (9 din 170) | Pacienti cu antibiotice | 33,5 % (57 din 170) | Prescriptii cu indicatie documentata | 81,8 % (63 din 77)');

      t('AWaRe: TOTAL = substante distincte si DDD-ul pe care se calculeaza procentele', J(W['genRaportAnualWord()'].join('|').match(/\|TOTAL\|[\d.]+\|[\d.,]+\|100%/)), J(["|TOTAL|23|28.169,1|100%"]));

      const PVF = W['genPVCPIAAM({full:true})'];
      t('PV: masurile sunt propuneri, nu hotarari; ocuparea si lunile pana la ultima luna introdusa; deseurile pe coduri in doua tabele de cate sase luni', J([PVF.some(l => /in unanimitate/.test(l)), PVF.some(l => /^Masuri propuse spre dezbatere/.test(l)), PVF.find(l => /^Lunile incheiate/.test(l)), PVF.join('|').match(/Oct\|—\|—\|—\|—/) !== null, PVF.filter(l => l === 'Cod (kg)').length]), J([false,true,"Lunile incheiate cu om-zile introduse pe sectii: ian–sep 2026.",true,2]));
      // cazurile rare gasite la verificarea separata
      const doc2 = async (g, prep, undo) => { dm.$(prep); try { await dm.at('2026-12-23T10:00:00', () => dm.$(g)); return wt(dm); } finally { dm.$(undo); } };
      const L1 = await doc2('genAnalizaIAAMWord()', '(function(){window.__o=__D.iaam;__D.iaam=__o.map(function(r,i){return Object.assign({},r,{organism:["Fara examinare microbiologica","Sterile result","Escherichia coli"][i%3],germeni:i%6===5?[{code:"_NONID",name:"x"}]:[]})})})()', '__D.iaam=__o');
      const rec = DEMO.iaam.map((r, i) => [r, i]).filter(([r, i]) => r.year === 2026 && r.classification !== 'infirmat'), wG = rec.filter(([, i]) => i % 3 === 2 && i % 6 !== 5).length;
      t('„cu germen identificat”: raspunsurile din grupa Special (fara examinare, steril, neidentificat) nu sunt un germen, in ambele limbi', L1.some(l => l.includes('(IAAM), ' + wG + ' cu germen identificat.')), true);
      const L2 = await doc2('exportMultiAnWord()', '(function(){window.__h=__D.hospital_activity;__D.hospital_activity=[]})()', '__D.hospital_activity=__h');
      t('multi-an fara nicio zi-pacient: cazurile se compara tot pe aceleasi luni, scrise', nx(L2, 'Total cazuri IAAM', 3), '59 | 38 | ↑ 1 (ian–sep: 37 → 38)');
      const L2b = await doc2('exportMultiAnWord()', '(function(){window.__h=__D.deseuri;__D.deseuri=__h.filter(function(r){return r.year!==2026})})()', '__D.deseuri=__h');
      t('multi-an: un an in care nu s-au introdus deseuri nu e o scadere cu 100 %', nx(L2b, 'Total deseuri (kg)', 3).split(' | ').slice(1).join(' | '), '0 | —');
      const L3 = await doc2('genPVCPIAAM({full:true})', '(function(){window.__h=__D.hospital_activity;window.__p=CFG.personnel;CFG.personnel=__p.filter(function(x){return x.role!=="manager"});__D.hospital_activity=JSON.parse(JSON.stringify(__h));__D.hospital_activity.forEach(function(h){if(h.year===2026)h.months[2].sections.forEach(function(x){x.omzile=null})})})()', '__D.hospital_activity=__h;CFG.personnel=__p');
      t('PV fara manager in Configurare: linie goala de semnat; ocuparea spune lunile cu om-zile si cand lipseste una din mijloc', J([nx(L3, 'MANAGER SPITAL', 1), L3.find(l => /^Lunile incheiate/.test(l))]), J(['__________________________', 'Lunile incheiate cu om-zile introduse pe sectii: ian–feb, apr–sep 2026.']));
      const L5 = await doc2('genPVCPIAAM({full:true})', '(function(){window.__h=__D.hospital_activity;__D.hospital_activity=JSON.parse(JSON.stringify(__h));__D.hospital_activity.forEach(function(h){if(h.year===2026)h.months[8].omzile=null})})()', '__D.hospital_activity=__h');
      t('ocuparea: totalul pe spital lipsa in ultima luna nu scoate om-zilele sectiilor din luna aceea', L5.find(l => /^Lunile incheiate/.test(l)), 'Lunile incheiate cu om-zile introduse pe sectii: ian–sep 2026.');
      const L4 = await doc2('exportMultiAnWord()', '(function(){window.__m=_maSelectedYears;window.__a=getAvailableYears;getAvailableYears=async function(){return [2024,2025]}})()', '_maSelectedYears=__m;getAvailableYears=__a');
      t('multi-an pe doi ani intregi: nota spune ca se compara anii intregi, fara paranteze', J([L4.some(l => /compara cei doi ani intregi/.test(l)), L4.some(l => /scrise in paranteza/.test(l))]), J([true, false]));

    }
    sec('0.43 T2: raportul trimestrial — sectiunile cu date (fixtura bogata)');
    const r2 = t2Ctx('ro', F2); await r2.$('genTrimestrial(2,{pv:false})'); const Q = wt(r2);
    t('titlurile de capitol numerotate 1–11, in ordine (12, graficele, lipseste: fara canvas)', J(Q.slice(0, Q.indexOf('11. Concluzii') + 1).filter(l => /^\d+\. [A-Z]/.test(l))),
      J(['1. Miscarea Bolnavilor — TII', '2. Infectii Asociate Asistentei Medicale', '3. Autocontrol', '4. Deseuri Medicale', '5. Consumul de Biocide', '6. Consumul de Antibiotice — DDD/AWaRe',
        '7. Audituri IPC', '8. Instruire Personal', '9. Comparatie cu trimestrul anterior si cu acelasi trimestru al anului trecut', '10. Masuri si Recomandari', '11. Concluzii']));
    t('fiecare sectiune cu date are contextul (fraza) si concluzia', J(['1. Miscarea Bolnavilor — TII', '2. Infectii Asociate Asistentei Medicale', '3. Autocontrol', '4. Deseuri Medicale', '5. Consumul de Biocide', '6. Consumul de Antibiotice — DDD/AWaRe', '7. Audituri IPC', '8. Instruire Personal'].map(h => {
      const i = Q.indexOf(h), j = Q.findIndex((l, k) => k > i && /^\d+\. [A-Z]/.test(l)); return Q.slice(i, j).some(l => /^Concluzie: /.test(l)); })), J([true, true, true, true, true, true, true, true]));
    t('1.1 ocuparea pe sectie: zona cu risc peste 85 %, „(2 din 3 luni)” cand lipsesc luni, fara spitalizarea de zi', nx(Q, 'Observatii', 9),
      'A | 10,0 | 560 | 91,8 % (2 din 3 luni) | zona cu risc (peste 85 %) | B | 20,0 | 1.500 | 82,4 %');
    t('2: 3 cazuri (cel infirmat iese si se spune), MDR 1', nx(Q, 'Rata/1000 zile-pac.', 7), '3 | 3 | 1 | 33,3 % | 0,33‰ | % MDR = cazurile MDR din cele cu germeni care pot fi MDR (S. aureus, enterococi, enterobacterale, P. aeruginosa, Acinetobacter). | 1 caz infirmat inregistrat in trimestru nu se numara.');
    t('2.1 pe luni: luna, cazuri, MDR, sectiile, germenii; luna fara cazuri cu „—”', nx(Q, 'Germeni', 15),
      'Apr | 2 | 1 | A (2) | Escherichia coli, Staphylococcus aureus | Mai | 0 | 0 | — | — | Iun | 1 | 0 | B | Escherichia coli');
    t('2.3 spectrul cu MDR', nx(Q, 'din care MDR', 8), 'Escherichia coli | 2 | 66,7 % | 1 | Staphylococcus aureus | 1 | 33,3 % | 0');
    t('2.4 originea: concluzia scrisa din cifre (importul de risc predomina)', Q.find(l => /^Concluzie: Din 3 cazuri/.test(l)),
      'Concluzie: Din 3 cazuri: 1 (33,3 %) dobandite in internarea curenta; 2 (66,7 %) asociate unei internari anterioare sau altei unitati. Predomina importul de risc, nu transmiterea activa in spital.');
    t('2.5 focarele perioadei', nx(Q, 'Cazuri', 5, Q.indexOf('2.5. Focare')), 'Rotavirus — A | A | 02.05.2026 | in desfasurare | 2');
    t('3.1 pe tipuri: marcajul sub prag (> 15 % NC); un tip fara NC are ✓, nu e marcat', nx(Q, 'Stare', 12), 'Maini personal | 2 | 1 | 1 | 50,0 % | sub prag | Suprafete | 2 | 2 | 0 | 100,0 % | ✓');
    t('3.2 pe sectii, sortate dupa neconformitati', nx(Q, 'Conformitate', 8, Q.indexOf('3.2. Microbiologic — pe sectii')), 'A | 2 | 1 | 50,0 % | B | 2 | 0 | 100,0 %');
    t('3.3 NC recurente (aceeasi sectie si tip, si in trimestrul anterior) si 3.4 zonele prioritare, din cifre', J([nx(Q, '3.3. Neconformitati recurente', 1), nx(Q, '3.4. Zone prioritare de interventie', 1)]),
      J(['Neconforme si in TII, si in TI 2026 (aceeasi sectie, acelasi tip de proba): A — Maini personal.', 'Peste 15 % neconformitate sau recurente — tipuri de probe: Maini personal (1/2); sectii: A (1/2); neconformitati recurente: A — Maini personal.']));
    t('4 deseurile: doar codul cu cantitati, cu procentul; 4.1 dinamica cu ocuparea lunii; luna maxima / minima', J([nx(Q, '% din total', 6), nx(Q, 'Grad ocupare', 15, Q.indexOf('4.1. Dinamica lunara')), Q.find(l => /^Luna maxima/.test(l))]),
      J(['18 01 03* | 100,0 | 300,0 | 200,0 | 600,0 | 100,0 %', 'Apr | 100,0 | 3.000 | 0,03 | 100,0 % | Mai | 300,0 | 3.000 | 0,10 | 96,8 % | Iun | 200,0 | 3.000 | 0,07 | 100,0 %',
        'Luna maxima: Mai (300,0 kg, ocupare 96,8 %); luna minima: Apr (100,0 kg, ocupare 100,0 %).']));
    t('5 biocidele: stocul la inceputul trimestrului din inregistrarile anului (1 000 + 500 − 300), fluxurile, stocul final; primele produse cu TP', J([nx(Q, 'Valoare', 8, Q.indexOf('5. Consumul de Biocide')), nx(Q, 'Valoare', 4, Q.indexOf('5.1. Principalele produse consumate'))]),
      J(['Stoc la inceputul trimestrului | 1.200 EUR | Intrari trimestru | 100 EUR | Consum (iesiri) trimestru | 200 EUR | Stoc la sfarsitul trimestrului | 1.100 EUR', 'Gel maini | TP1 | 10 flacon | 200 EUR']));
    t('5: concluzia pe trimestru nu compara cu bugetul anual', Q.filter(l => /bugetul/.test(l)).length, 0);
    t('9.1 / 9.2: comparatia pe doua axe — trimestrul anterior (1 caz) si acelasi trimestru al anului trecut (2 cazuri)', J([nx(Q, 'Cazuri IAAM', 4, Q.indexOf('9.1. Trimestrul anterior (TI 2026)')), nx(Q, 'Cazuri IAAM', 4, Q.indexOf('9.2. Acelasi trimestru al anului trecut (TII 2025)'))]),
      J(['1 | 3 | +2 | in crestere — nefavorabil', '2 | 3 | +1 | in crestere — nefavorabil']));
    const mi = Q.indexOf('Termen', Q.indexOf('10. Masuri si Recomandari')), ms = Q.slice(mi + 1, Q.indexOf('11. Concluzii'));
    t('10 masurile: Nr. / Masura, responsabilul si termenul goale (D2), din recomandarile analizelor, fara dubluri', J([ms[0], ms[2], ms.filter((l, i) => i % 2 === 0 && /^\d+$/.test(l)).length * 2 + 1 === ms.length, new Set(ms.filter((l, i) => i % 2 === 1)).size === (ms.length - 1) / 2]), J(['1', '2', true, true]));
    const cn = Q.slice(Q.indexOf('11. Concluzii') + 1).filter(l => /^\d+\. /.test(l)).map(l => +l.split('.')[0]);
    t('11 concluziile numerotate 1, 2, 3 … (o afirmatie pe sectiune)', J([cn.length >= 7, cn.every((n, i) => n === i + 1)]), J([true, true]));
    sec('0.43 T2: sectiunile fara date (fixtura T0)');
    const r0 = tqCtx('ro'); await r0.$('genTrimestrial(2)'); const Z = wt(r0);
    t('fara probe, fara consum, fara instruiri, fara focare: fraza „fara inregistrari”, fara tabel', J(['Nu au fost efectuate probe microbiologice in trimestrul II.', 'Nu exista date de consum antibiotice pentru trimestrul II.', 'Nu au fost inregistrate sesiuni de instruire in trimestrul II.', 'Nu au fost inregistrate focare in modulul Focare pentru TII 2026.'].map(x => Z.includes(x))), J([true, true, true, true]));
    t('fara sectii cu paturi si om-zile: ocuparea pe sectie o spune', Z.some(l => /^Nicio sectie nu are paturi si om-zile introduse pentru TII 2026/.test(l)), true);
    sec('0.43 T2: varianta proces-verbal de sedinta (D1) pe scheletul PV-ului anual');
    const rp = t2Ctx('ro', F2); await rp.$('genTrimestrial(2,{pv:true})'); const V = wt(rp);
    t('scheletul: antetul, I–VIII in ordine, fara coperta raportului', J([V.includes('PROCES-VERBAL'), V.includes('ANALIZA TRIMESTRIALA — TRIMESTRUL II 2026'), V.includes('Raport Trimestrial de Activitate'),
      ['I. ORDINEA DE ZI', 'II. LISTA PARTICIPANTILOR', 'III. DESFASURAREA SEDINTEI', 'IV. MASURI SI RECOMANDARI PENTRU TRIMESTRUL URMATOR', 'V. DIVERSE', 'VI. CONCLUZII', 'VII. SEMNATURI', 'VIII. LISTA ANEXELOR'].map(h => V.indexOf(h)).every((v, i, a) => v > 0 && (i === 0 || v > a[i - 1]))]),
      J([true, true, false, true]));
    t('de completat de mana, cu linii goale: nr. / data, ora, limita bugetara si necesarul', J([V.some(l => /^Nr\. _+ din _+\._+\.2026$/.test(l)), V.includes('___________'), V.some(l => /^Limita bugetara: _+ EUR +Necesar pentru trimestrul urmator: _+ EUR$/.test(l))]), J([true, true, true]));
    t('acelasi continut in III: sectiunile 1–9 ale raportului, masurile in IV, concluziile numerotate in VI', J([V.indexOf('1. Miscarea Bolnavilor — TII') > V.indexOf('III. DESFASURAREA SEDINTEI'), V.indexOf('9. Comparatie cu trimestrul anterior si cu acelasi trimestru al anului trecut') < V.indexOf('IV. MASURI SI RECOMANDARI PENTRU TRIMESTRUL URMATOR'), V.includes('10. Masuri si Recomandari'), V.indexOf('1. ' + Q[Q.indexOf('11. Concluzii') + 1].slice(3)) > V.indexOf('VI. CONCLUZII')]), J([true, true, false, true]));
    sec('0.43 T2: analizele cu perioada (P) si fara (textul Raportului Anual neschimbat)');
    t('fara P: „In anul 2026, au fost recoltate …” (ca pana acum); cu P: „In trimestrul II 2026 au fost recoltate …”', J([r2.$('analyzeAutocontrol([],[]).narrative[0]').slice(0, 20), r2.$('analyzeAutocontrol([],[],_anPeriod(2026,4,6)).narrative[0]').slice(0, 39)]),
      J(['In anul 2026, au fos', 'In trimestrul II 2026 au fost recoltate']));
    t('_anPeriod: un trimestru se numeste trimestru, alta perioada luna–luna an', J([r2.$('_anPeriod(2026,10,12).ro'), r2.$('_anPeriod(2026,4,5).ro'), r2.$('_anPeriod(2026,1,3).en')]), J(['trimestrul IV 2026', 'apr–mai 2026', 'Q1 2026']));
    t('biocidele: fara P bugetul anual ramane in fraza; cu P nu', J([r2.$('analyzeBiocide([{type:"iesire",value_lei:100}]).narrative.length'), r2.$('analyzeBiocide([{type:"iesire",value_lei:100}],_anPeriod(2026,4,6)).narrative.length')]), J([2, 1]));
    sec('0.43 T3 (0): anul unei instruiri vine din data ei (trainingYear), altfel anul salvat');
    t('trainingYear: data ISO si Z.L.AAAA bat anul salvat; fara data sau cu o data necitita, anul salvat',
      J([r2.$('trainingYear({date:"2025-12-31",year:2026})'), r2.$('trainingYear({date:"31.12.2025",year:2026})'), r2.$('trainingYear({year:2024})'), r2.$('trainingYear({date:"31.02.2025",year:2026})')]), J([2025, 2025, 2024, 2026]));
    const tyc = t2Ctx('ro', F2); tyc.$('__D.trainings=[{id:"tA",year:2026,date:"2025-12-10",topic:"veche",participant_count:5},{id:"tB",year:2026,date:"2026-05-05",topic:"noua",participant_count:5}]');
    const ty26 = await tyc.$('collectAllData(2026)'), ty25 = await tyc.$('collectAllData(2025,{m1:12,m2:12})'), ty26q = await tyc.$('collectAllData(2026,{m1:4,m2:6})');
    t('collectAllData: o instruire salvata cu anul 2026 dar datata 10.12.2025 intra in 2025 (si in decembrie 2025), nu in 2026', J([ty26.trainings.map(r => r.id), ty25.trainings.map(r => r.id), ty26q.trainings.map(r => r.id)]), J([['tB'], ['tA'], ['tB']]));
    sec('0.43 T3 (1): Raportul Anual — sectiunile noi pe aceleasi functii, numerotarea continua');
    const ra = t2Ctx('ro', F2); await ra.$('genRaportAnualWord()'); const RA2 = wt(ra);
    t('sectiunile noi: ocuparea (nenumerotata, in capitolul Miscarea Bolnavilor), IAAM 1.1–1.5, autocontrolul 2.2–2.4, deseurile 3.1, produsele 4.1, planul de masuri',
      J(['Gradul de ocupare pe sectie', '1.1. Distributia pe sectii, cu germenii', '1.2. Spectru etiologic', '1.3. Distributia pe luni', '1.4. Originea infectiei', '1.5. Focare', '1.6. Recomandari IAAM', '2.2. Microbiologic — pe sectii', '2.3. Neconformitati recurente', '2.4. Zone prioritare de interventie',
        '2.5. Autocontrol ATP si teste de proteine', '2.6. Verificare UV (Eficacitate Curatenie)', '3.1. Dinamica lunara', '4.1. Principalele produse consumate'].map(h => RA2.includes(h))), J(Array(14).fill(true)));
    const pl = RA2.find(l => /^\d+\. Plan de masuri pentru 2027$/.test(l)), cf = RA2.find(l => /^\d+\. Concluzii Finale$/.test(l));
    t('planul de masuri e capitolul dinaintea concluziilor finale; concluziile finale numerotate 1, 2, 3 …', J([!!pl && +cf.split('.')[0] === +pl.split('.')[0] + 1,
      (() => { const i = RA2.indexOf(cf); const n = RA2.slice(i + 1).filter(l => /^\d+\. /.test(l) && !/^\d+\. [A-Z][a-z]+ [A-Z]/.test(l)).map(l => +l.split('.')[0]); return n.length >= 5 && n.slice(0, 5).every((x, k) => x === k + 1); })()]), J([true, true]));
    t('NC recurente pe an: in mai mult de un trimestru (sectia A, Maini personal: T1 si T2)', RA2.find(l => /^Neconforme in mai mult de un trimestru/.test(l)), 'Neconforme in mai mult de un trimestru al anului 2026 (aceeasi sectie, acelasi tip de proba): A — Maini personal.');
    sec('0.43 T3b: Raportul Anual — tabelul-sumar IAAM fara infirmate, „Miscarea Bolnavilor” pe patru coloane');
    t('tabelul-sumar IAAM pe iaamRateCases (4 cazuri confirmate in 2026, nu 5), cu linia cazului infirmat sub el', nx(RA2, 'Rata/1000 zile-pac.', 7),
      '4 | 3 | 1 | 33,3 % | 0,11‰ | % MDR = cazurile MDR din cele cu germeni care pot fi MDR (S. aureus, enterococi, enterobacterale, P. aeruginosa, Acinetobacter). 1 caz cu alti germeni sau fara germen identificat nu intra in procent. | 1 caz infirmat inregistrat in an nu se numara.');
    t('„Miscarea Bolnavilor”: patru coloane (fara antetele goale), numerele cu separatoarele limbii', nx(RA2, 'Luna', 8, RA2.indexOf('Miscarea Bolnavilor 2026')),
      'Om-zile | Externati | Paturi medii | Ian | 3.000 | 400 | 100 | Feb');
    sec('0.43 T3 (2): PV-ul anual = _pvSkeleton + acelasi continut (functiile trimestrialului, pe an)');
    const pa = t2Ctx('ro', F2); await pa.$('genPVCPIAAM({full:true})'); const PA = wt(pa);   // 1.2: varianta cu continutul integral (bifa rap-pv-full) = documentul 0.43 T3
    t('ordinea de zi din _rpAgenda (intai aprobarea Raportului Anual), corpul 1–9 in III, comparatia cu anul anterior, masurile in IV, concluziile numerotate in VI', J([
      PA[PA.indexOf('I. ORDINEA DE ZI') + 1].indexOf('1. Prezentarea si aprobarea Raportului Anual de Activitate') === 0, PA.includes('9. Masurile pentru 2027') || PA.includes('7. Masurile pentru 2027'),
      PA.indexOf('1. Miscarea Bolnavilor 2026') > PA.indexOf('III. DESFASURAREA SEDINTEI'), PA.includes('9. Comparatie cu anul anterior'), PA.indexOf('Responsabil') > PA.indexOf('IV. MASURI SI RECOMANDARI PENTRU 2027'),
      PA.indexOf('1. In 2026: ' + PA.find(l => /^Concluzie: In 2026: /.test(l)).slice('Concluzie: In 2026: '.length)) > PA.indexOf('VI. CONCLUZII')]), J([true, true, true, true, true, true]));
    t('pe an: ocuparea pe lunile incheiate, IAAM pe toate lunile pana la luna curenta, biocidele „Stoc la inceputul anului”, limita bugetara si necesarul anului urmator cu linii goale', J([
      PA.some(l => /^Lunile incheiate cu om-zile introduse pe sectii: /.test(l)) || !!PA.find(l => /^\d+\.\d+\. Gradul de ocupare pe sectie$/.test(l)), PA.includes('Stoc la inceputul anului'), PA.some(l => /^Limita bugetara: _+ EUR +Necesar pentru 2027: _+ EUR$/.test(l))]), J([true, true, true]));
    t('_anPeriod pe an: „anul 2026”, fara trimestru (frazele de trimestru nu apar)', J([r2.$('_anPeriod(2026,1,12).ro'), r2.$('analyzeBiocide([{type:"iesire",value_lei:100}],_anPeriod(2026,1,12)).recommendations[0]')]), J(['anul 2026', 'Fundamentarea necesarului pentru anul 2027.']));
    const ps = t2Ctx('ro', F2); await ps.$('genPVCPIAAM()'); const PS = wt(ps);
    t('1.2: PV-ul anual implicit e scurt: in III doar Sumarul executiv si trimiterea la Anexa 2, fara sectiunile 1–9 si fara grafice; masurile si concluziile ca la varianta integrala',
      J([PS.indexOf('Cazuri IAAM') > PS.indexOf('III. DESFASURAREA SEDINTEI'), PS.some(l => /^Analiza pe sectiuni .* este in Raportul Anual, Anexa 2; concluziile de mai jos sunt trase din ea\.$/.test(l)),
        PS.includes('1. Miscarea Bolnavilor 2026'), PS.includes('9. Comparatie cu anul anterior'), PS.slice(PS.indexOf('IV. MASURI')).join('\n') === PA.slice(PA.indexOf('IV. MASURI')).filter(l => !/^GRAFICE SINTEZA|^\(Pentru analiza detaliata/.test(l)).join('\n'), PS.length < PA.length / 2]),
      J([true, true, false, false, true, true]));
    sec('1.3: dashboard › Situatia — tabelul indicatorilor (dashSitRows, _sitRowHTML), fara total intre metodele de autocontrol');
    const kd = t2Ctx('ro', F2); kd.$('__D.atp=[{id:"p1",year:2026,date:"2026-05-01",rlu_value:10},{id:"p2",year:2026,date:"2026-05-02",test_type:"protein",protein_result:"clean"}];__D.uvcheck=[]');
    const kR = JSON.parse(await kd.$('(async function(){var S=await dashSitData(2026);globalThis.__R=await dashSitRows(S,false);return JSON.stringify(__R)})()')), kb = {}; kR.forEach(r => { kb[r.k] = r });
    t('randurile autocontrolului: microbiologic 5 probe, 3 conforme = 60 %, 2 neconforme; ATP 100 %; proteine 100 %; UV fara probe = null (nu 0 %)', J(['micro', 'atp', 'prot', 'uv'].map(k => [kb[k].dw, kb[k].v, kb[k].x])),
      J([['kpi', 60, '5 probe, 2 neconforme'], ['acMethods', 100, '1 test'], ['acMethods', 100, '1 test'], ['acMethods', null, '']]));
    const kh = kd.$('__R.map(function(r){return _sitRowHTML(r,"",false,{acMethods:false})}).join("")');
    t('tabelul: un rand pe indicator cu cheia lui, randurile acMethods ascunse cand cheia e oprita, „—” la UV, clic = _acGoFam, fara TOTAL', J([(kh.match(/<tr /g) || []).length === kR.length, (kh.match(/data-dw="acMethods"[^>]*class="hidden"/g) || []).length,
      /data-k="uv"[\s\S]*?class="nd"/.test(kh), ['micro', 'atp', 'prot', 'uv'].every(k => kh.includes('_acGoFam(&quot;' + k + '&quot;)')), /TOTAL|Total/.test(kh)]), J([true, 3, true, true, false]));
    t('nicio schimbare fara cifra de anul trecut; PPS si instruirea n-au niciodata schimbare (nocmp)', J([kR.filter(r => r.tr && (r.p == null || r.v == null)).length, kb.pps.nocmp, kb.training.nocmp]), J([0, true, true]));
    t('cheile vechi raman in „Personalizeaza” (acMethods, kpi, audKpi, docsKpi, charts, desChart), plus povestea; randurile vin din acFamCount', J([kd.$('dashWidgetGroups("situatia",false).map(function(g){return g.items.map(function(i){return i[0]}).join()}).join()'), /acFamCount\(k,A_\)/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'dash_situatia.js'), 'utf8'))]), J(['sitStory,kpi,acMethods,audKpi,docsKpi,charts,desChart', true]));
    sec('0.43 L: cronologia IAAM pe zile in ambele moduri (_tlPos, _tlRanges, _tlLane, _tlGrid)');
    const tl = appCtx({ lang: 'ro' });
    const P = (d, a, b) => { const v = tl.$('_tlPos(' + J(d) + ',' + J(a) + ',' + J(b) + ')'); return v == null ? null : +v.toFixed(2); };
    t('An 2026: internarea 26.02 incepe la 15,34 % (56 / 365), ziua de 23.03 la 22,19 % (81 / 365), sfarsitul lui 24.03 la 22,74 % (inceputul lui 25.03)',
      J([P('2026-02-26', '2026-01-01', '2026-12-31'), P('2026-03-23', '2026-01-01', '2026-12-31'), P('2026-03-25', '2026-01-01', '2026-12-31')]), J([15.34, 22.19, 22.74]));
    t('capetele anului: 1 ian = 0, 31 dec = 364 / 365, inainte de an = 0, dupa an = 100; data neparsabila sau perioada inversa = null',
      J([P('2026-01-01', '2026-01-01', '2026-12-31'), P('2026-12-31', '2026-01-01', '2026-12-31'), P('2025-12-15', '2026-01-01', '2026-12-31'), P('2027-01-05', '2026-01-01', '2026-12-31'), P('30.02.2026', '2026-01-01', '2026-12-31'), P('2026-05-01', '2026-12-31', '2026-01-01')]),
      J([0, 99.73, 0, 100, null, null]));
    t('an bisect (2024): 1 martie = 60 / 366 = 16,39 %, 31 dec = 365 / 366 = 99,73 %; 29.02 exista (59 / 366)', J([P('2024-03-01', '2024-01-01', '2024-12-31'), P('2024-12-31', '2024-01-01', '2024-12-31'), P('2024-02-29', '2024-01-01', '2024-12-31')]), J([16.39, 99.73, 16.12]));
    t('„Luna”: aprilie (30 de zile) ziua 16 = 50 %, martie (31) ziua 16 = 48,39 %; peste schimbarea orei (29.03.2026) ziua urmatoare e exact la jumatate; data in Z.L.AAAA',
      J([P('2026-04-16', '2026-04-01', '2026-04-30'), P('2026-03-16', '2026-03-01', '2026-03-31'), P('2026-03-30', '2026-03-29', '2026-03-30'), P('16.04.2026', '2026-04-01', '2026-04-30')]), J([50, 48.39, 50, 50]));
    const TR = (r, iso) => tl.$('(function(){var R=_tlRanges(' + J(r) + ',new Date(' + J(iso || '2026-11-04T12:00:00') + '));var f=function(d){return d?dateISO(d):null};return [f(R.hS),f(R.hE),f(R.iS),f(R.iE),f(R.aS),f(R.aE)]})()');
    t('_tlRanges: internarea → externarea; infectia confirmarea → externarea (fara negativare); antibioticele primul start → ultimul stop', J(TR({ year: 2026, date_admission: '2026-02-26', date_discharge: '2026-03-24', date_confirmed: '2026-03-08',
      antibiotics: [{ date_start: '2026-03-07', date_stop: '2026-03-08' }, { date_start: '2026-03-08', date_stop: '2026-03-18' }] })), J(['2026-02-26', '2026-03-24', '2026-03-08', '2026-03-24', '2026-03-07', '2026-03-18']));
    t('_tlRanges fara externare: in anul cazului pana azi; un caz din alt an ramane pe ziua internarii (regula v13.46); negativarea inchide infectia',
      J([TR({ year: 2026, date_admission: '2026-10-20', date_confirmed: '2026-10-25', date_negativare: '2026-10-30' }), TR({ year: 2025, date_admission: '2025-10-20' })]),
      J([['2026-10-20', '2026-11-04', '2026-10-25', '2026-10-30', null, null], ['2025-10-20', '2025-10-20', '2025-10-20', '2025-10-20', null, null]]));
    t('_tlRanges antibiotice fara date: infectia → sfarsitul internarii; doar start: pana la sfarsitul internarii; „fara antibiotic” = nimic', J([
      TR({ year: 2026, date_admission: '2026-05-01', date_discharge: '2026-05-20', date_confirmed: '2026-05-05', antibiotics: [{ atc: 'J01DD04' }] }).slice(4),
      TR({ year: 2026, date_admission: '2026-05-01', date_discharge: '2026-05-20', antibiotics: [{ date_start: '2026-05-10' }] }).slice(4),
      TR({ year: 2026, date_admission: '2026-05-01', date_discharge: '2026-05-20', no_antibiotic: true, antibiotics: [{ date_start: '2026-05-10' }] }).slice(4)]),
      J([['2026-05-05', '2026-05-20'], ['2026-05-10', '2026-05-20'], [null, null]]));
    const lane = tl.$('(function(){var r={id:"cm",year:2026,section:"",date_admission:"2026-02-26",date_discharge:"2026-03-24",date_confirmed:"2026-03-08",date_symptom_onset:"2026-03-07",antibiotics:[{date_start:"2026-03-07",date_stop:"2026-03-18"}]};' +
      'return _tlLane({r:r,R:_tlRanges(r,new Date(2026,10,4))},new Date(2026,0,1),new Date(2026,11,31),{isEN:false,hospBg:"x",hospOp:1,infColor:"y",abxColor:"z",abxOp:1,hatchUrl:"h",grid:"",now:""})})()');
    const bars = [...lane.matchAll(/class="tl-bar ([^"]*)" style="left:([\d.]+)%;width:([\d.]+)%;[^"]*" title="([^"]*)" onclick="editIAAM\(&quot;cm&quot;,(\d)\)"/g)].map(m => [m[1], +(+m[2]).toFixed(2), +(+m[2] + +m[3]).toFixed(2), +m[5]]);
    t('_tlLane: internarea 15,34–22,74 % (pasul 2 = indicele 1); doar antibiotice 07.03 (indicele 5); infectie + antibiotice 08–18.03 (5); doar infectie 19–24.03 (indicele 2)', J(bars),
      J([['tl-bar-h', 15.34, 22.74, 1], ['tl-bar-i', 17.81, 18.08, 5], ['tl-bar-i', 18.08, 21.1, 5], ['tl-bar-i', 21.1, 22.74, 2]]));
    t('title pe fiecare bara: internare → externare, debutul infectiei, antibioticele, sectia', (lane.match(/title="([^"]*)"/) || [])[1],
      'Internare: 26.02.2026 → 24.03.2026 · Debutul infectiei: 07.03.2026 · Antibiotice: 07.03.2026 → 18.03.2026 · Sectia: ' + tl.$('rSec("")'));
    const gy = tl.$('_tlGrid(new Date(2026,0,1),new Date(2026,11,31),true)'), gm = tl.$('_tlGrid(new Date(2026,2,1),new Date(2026,2,31),false)');
    t('_tlGrid: „An” = 11 linii de luna, din care 3 de trimestru (aprilie, iulie, octombrie); „Luna” martie 2026 = 9 zile de weekend (1 duminica)', J([(gy.match(/class="tl-gl/g) || []).length, (gy.match(/tl-gl-q/g) || []).length,
      (gm.match(/class="tl-we"/g) || []).length, /left:0\.000%/.test(gm), (gy.match(/tl-gl tl-gl-q" style="left:([\d.]+)%/) || [])[1]]), J([11, 3, 9, true, (90 / 365 * 100).toFixed(3)]));
    const isrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'iaam.js'), 'utf8'), css = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'styles.css'), 'utf8');
    const tlcss = css.split('\n').filter(l => /^\s*(\.dark )?\.tl-/.test(l));
    t('editIAAM(id, pas) deschide pasul cerut; pista veche (.tl-track / .tl-day, max-width) a iesit; CSS-ul cronologiei fara culori scrise si fara perechi .dark', J([/async function editIAAM\(id,step\)\{/.test(isrc), /renderIaamSection\(_iaamStep\)/.test(isrc),
      /tl-track|tl-day/.test(isrc + tlcss.join('\n')), tlcss.filter(l => /#[0-9A-Fa-f]{3,6}\b/.test(l)).length, tlcss.filter(l => /^\.dark /.test(l)).length]), J([true, true, false, 0, 0]));
    sec('0.43 C: culorile Word pe PAL_DOC (palDoc), colors.js vede si forma fara „#”, WC exceptie declarata (G1 a)');
    t('palDoc: rolul din PAL_DOC fara „#”, majuscule (ok, warn-ink, alarm-bg, info, chart-text); doar documente: rule (chenare) si ink (formularul oficial); un rol rgba ramane cum e',
      J(['ok', 'warn-ink', 'alarm-bg', 'info', 'chart-text', 'rule', 'ink', 'chart-grid'].map(r => tl.$('palDoc(' + J(r) + ')'))),
      J(['1A7F5A', '92600F', 'FDF1EC', '2563B0', '4C5C66', 'CCCCCC', '000000', 'rgba(14,38,54,.08)']));
    t('bm_compare (interpretarea din Word): culoarea pe roluri — in limita = ok, peste = alarm', tl.$('(function(){var k=null,c=null;Object.keys(BENCHMARKS).some(function(cc){return Object.keys(BENCHMARKS[cc]).some(function(kk){var b=BENCHMARKS[cc][kk];if(b&&b.comparator==="max"&&isFinite(b.value)){c=cc;k=kk;return true}})});' +
      'var v=BENCHMARKS[c][k].value;return [bm_compare(c,k,v*0.5).statusColor,bm_compare(c,k,v*2).statusColor].join("/")})()'), '1A7F5A/C2410C');
    {
      const os = require('os'), pth = require('path'), fsx = require('fs'), cp = require('child_process');
      const tmp = fsx.mkdtempSync(pth.join(os.tmpdir(), 'colors043-')); fsx.mkdirSync(pth.join(tmp, 'js'));
      fsx.writeFileSync(pth.join(tmp, 'js', 'x.js'), "wP('a',{color:'1E40AF'});var c=ok?'059669':'CC0000';f(t,'0D9488');var id='202601';\nconst WC={navy:'1B3A6B'};\n");
      fsx.writeFileSync(pth.join(tmp, 'js', 'rapoarte.js'), "const WC={navy:'1B3A6B',teal:'0F7B6C'};\nvar b={color:'CCCCCC'};\n");
      const outc = cp.execFileSync(process.execPath, [pth.join(__dirname, 'eu-tools', 'colors.js'), tmp, '--list']).toString();
      fsx.rmSync(tmp, { recursive: true, force: true });
      // 1.0 G5-e (K12): WC din rapoarte.js nu mai e exceptie (e pe rolurile PAL_DOC), deci o culoare scrisa direct acolo se numara si pe randul WC
      t('colors.js pe un src sintetic: color:\'…\', ternarul si argumentul se numara (4 pe primul rand), un id numeric fara context nu, WC in alt fisier se numara (x.js 5); WC din rapoarte.js se numara si el (2, din 1.0 G5-e), restul de acolo la fel (1), nicio exceptie',
        J([/js\/x\.js\s+5/.test(outc), (outc.match(/^js\/x\.js:1 +\[(\d+)\]/m) || [])[1], (outc.match(/^js\/rapoarte\.js:1 +\[(\d+)\]/m) || [])[1], (outc.match(/^js\/rapoarte\.js:2 +\[(\d+)\]/m) || [])[1], /rapoarte\.js 2/.test(outc)]), J([true, '4', '2', '1', false]));
    }
  } catch (e) { fails.push('0.43 T2 asincron: ' + e.message); lines.push('FAIL  0.43 T2 asincron s-a oprit: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); }

  } catch (e) { fails.push('0.43 T0 asincron: ' + e.message); lines.push('FAIL  0.43 T0 asincron s-a oprit: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); }

  // ═════════════ 0.43 T1: collectAllData(an, {m1, m2}) si secOccupancy (D8, D9) ═════════════
  try {
    const cad = appCtx({ lang: 'ro' });
    const HA = (y, omz, secs) => ({ id: 'ha_' + y, year: y, months: Array.from({ length: 12 }, (_, i) => ({ omzile: omz, externati: 100, paturi_medii: 50,
      sections: (secs || []).map(x => ({ section_id: x.id, omzile: x.omz[i] })) })) });
    const D1 = {
      // de o parte si de alta a limitelor lui T2 (aprilie–iunie) si ale anului
      iaam: [{ id: 'i25_11', year: 2025, month: 11 }, { id: 'i25_12', year: 2025, month: 12 }, { id: 'i25_4', year: 2025, month: 4 }, { id: 'i25_6', year: 2025, month: 6 },
        { id: 'i1', year: 2026, month: 1 }, { id: 'i3', year: 2026, month: 3 }, { id: 'i4', year: 2026, month: 4 }, { id: 'i6', year: 2026, month: 6 }, { id: 'i7', year: 2026, month: 7 }],
      autocontrol: [{ id: 'a3', year: 2026, month: 3, quarter: 1 }, { id: 'a4', year: 2026, month: 4, quarter: 2 }, { id: 'aq2', year: 2026, quarter: 2 }, { id: 'a25_5', year: 2025, month: 5 }],
      deseuri: [{ id: 'd3', year: 2026, month: 3 }, { id: 'd6', year: 2026, month: 6 }, { id: 'd25_4', year: 2025, month: 4 }],
      biocide: [{ id: 'b4', year: 2026, month: 4 }, { id: 'b7', year: 2026, month: 7 }],
      atb_consum: [{ id: 'c5', year: 2026, month: 5 }, { id: 'c25_10', year: 2025, month: 10 }],
      // auditurile: data ISO si Z.L.AAAA la limita, unul agregat doar pe trimestru (fara data)
      audits: [{ id: 'au0331', year: 2026, date: '2026-03-31' }, { id: 'au0401', year: 2026, date: '01.04.2026' }, { id: 'auQ2', year: 2026, quarter: 2 }, { id: 'auQ2d', year: 2026, quarter: 2, date: '2026-07-15' }],
      trainings: [{ id: 't0630', year: 2026, date: '30.06.2026' }, { id: 't0701', year: 2026, date: '2026-07-01' }, { id: 't25_12', year: 2025, date: '2025-12-31' }],
      outbreaks: [{ id: 'o0401', year: 2026, date_start: '2026-04-01' }, { id: 'o0331', year: 2026, date_start: '2026-03-31' }],
      objectives: [], pps: [],
      hospital_activity: [HA(2026, 1000), HA(2025, 900)]
    };
    cad.$('(function(D){window.__D=D;ga=async function(s){return JSON.parse(JSON.stringify(D[s]||[]))}})(' + J(D1) + ')');
    const ids = (L) => (L || []).map(r => r.id).join(',');
    // ceasul fixat pe toata durata apelului asincron (c.at il pune la loc la primul await)
    const run = async (expr, iso) => { cad.$('(function(f){Date=class extends __RealDate{constructor(...a){super(...(a.length?a:[f]))}static now(){return f}}})(' + new Date(iso || '2026-11-04T12:00:00').getTime() + ')');
      try { return await cad.$(expr); } finally { cad.$('Date=__RealDate'); } };
    sec('0.43 T1: collectAllData(an) fara perioada = rezultatul de pana acum (egalitate profunda)');
    // asteptatul scris aici, cu filtrele de pana la 0.42 (r.year), nu cu functiile noi
    const exp = (y, lm) => { const f = (s, yy) => D1[s].filter(r => r.year === yy), inP = r => !(r.month > lm);
      const pIa = f('iaam', y - 1), pAu = f('autocontrol', y - 1), pDe = f('deseuri', y - 1), period = lm < 12 ? cad.$('periodLabel(1,' + Math.max(lm, 1) + ')') : '';
      return { ia: f('iaam', y), au: f('autocontrol', y), de: f('deseuri', y), bi: f('biocide', y), pps: [], audits: f('audits', y), trainings: f('trainings', y), atb: f('atb_consum', y),
        objectives: [], outbreaks: f('outbreaks', y), pIa, pAu, pDe, omZile: 12 * (y === 2026 ? 1000 : 900), lm, period, prevLabel: period ? period + ' ' + (y - 1) : '',
        pIaP: lm < 12 ? pIa.filter(inP) : pIa, pAuP: lm < 12 ? pAu.filter(inP) : pAu, pDeP: lm < 12 ? pDe.filter(inP) : pDe,
        // 1.0 G3 (N2 ii): cheile perioadei ratei IAAM, la sfarsit; fixtura are zile-pacient in toate lunile, deci M = 1..lm si valorile de mai sus raman
        haP: { months: Array.from({ length: lm }, (_, i) => i + 1), missing: [], none: false, label: cad.$('periodLabel(1,' + lm + ')'), end: lm },
        iaR: f('iaam', y), iaPer: lm < 12 ? cad.$('periodLabel(1,' + lm + ')') : '', iaOut: { n: 0, missing: [], y: y } }; };
    const g26 = await run('collectAllData(2026)'), g25 = await run('collectAllData(2025)');
    // 1.2 (verificarea de ansamblu): cheile noi (perioada ratelor si etichetele) se verifica separat; restul ramane cheie cu cheie
    const K12 = ['pAuLabel', 'dddR', 'wasteR'], x26 = K12.map(k => g26[k]), x25 = K12.map(k => g25[k]); K12.forEach(k => { delete g26[k]; delete g25[k]; });
    t('1.2: pAuLabel pana la ultima luna cu probe; dddR pe lunile cu consum si zile-pacient; wasteR fara cantitati = null', J([x26[0], x26[1].months, x26[1].part, x26[2].perDay, x25[0], x25[1].months]), J(['ian–iun 2025', [5], ' (mai)', null, 'ian–mai 2024', [10]]));
    t('collectAllData(2026), anul in curs (noiembrie): aceleasi chei si aceleasi valori, in aceeasi ordine', J(g26), J(exp(2026, 11)));
    t('collectAllData(2025), an incheiat: la fel', J(g25), J(exp(2025, 12)));

    sec('0.43 T1: collectAllData(an, {m1, m2}) — perioada, perioada anterioara, aceeasi perioada din anul trecut');
    const q2 = await run('collectAllData(2026,{m1:4,m2:6})');
    t('T2: IAAM, autocontrol (si cel doar cu trimestrul 2), deseuri, biocide, consum pe luna; aprilie si iunie intra, martie si iulie nu',
      [ids(q2.ia), ids(q2.au), ids(q2.de), ids(q2.bi), ids(q2.atb)].join(' / '), 'i4,i6 / a4,aq2 / d6 / b4 / c5');
    t('T2: auditurile — 01.04.2026 (Z.L.AAAA) da, 31.03 nu; cele agregate pe trimestrul 2 da, si cel cu data din iulie (trimestrul salvat castiga, ca genTrimestrial)',
      ids(q2.audits), 'au0401,auQ2,auQ2d');
    t('T2: instruirile si focarele dupa data (30.06 da, 01.07 nu; focarul din 01.04 da, cel din 31.03 nu)', ids(q2.trainings) + ' / ' + ids(q2.outbreaks), 't0630 / o0401');
    t('T2: om-zilele pe perioada (3 luni x 1 000), m1 / m2 in rezultat', [q2.omZile, q2.m1, q2.m2].join(' '), '3000 4 6');
    t('T2: perioada anterioara de aceeasi lungime = T1 2026 (ianuarie si martie), cu om-zilele ei',
      [J(q2.pPrev.segs), q2.pPrev.label, ids(q2.pPrev.ia), ids(q2.pPrev.audits), ids(q2.pPrev.outbreaks), q2.pPrev.omZile].join(' | '),
      '[{"year":2026,"m1":1,"m2":3}] | ian–mar 2026 | i1,i3 | au0331 | o0331 | 3000');
    t('T2: aceeasi perioada din anul trecut (pIaP / pAuP / pDeP) = aprilie–iunie 2025; pIa ramane anul trecut intreg',
      [ids(q2.pIaP), ids(q2.pAuP), ids(q2.pDeP), q2.period, q2.prevLabel, q2.pIa.length].join(' | '), 'i25_4,i25_6 | a25_5 | d25_4 | apr–iun | apr–iun 2025 | 4');
    const q1 = await run('collectAllData(2026,{m1:1,m2:3})');
    t('T1 2026: perioada anterioara = T4 2025, peste an (IAAM, consum, instruiri; om-zilele din 2025)',
      [J(q1.pPrev.segs), q1.pPrev.label, ids(q1.pPrev.ia), ids(q1.pPrev.atb), ids(q1.pPrev.trainings), q1.pPrev.omZile].join(' | '),
      '[{"year":2025,"m1":10,"m2":12}] | oct–dec 2025 | i25_11,i25_12 | c25_10 | t25_12 | 2700');
    const fm = await run('collectAllData(2026,{m1:2,m2:3})');
    t('februarie–martie 2026: perioada anterioara are doua bucati, decembrie 2025 + ianuarie 2026', [J(fm.pPrev.segs), fm.pPrev.label, ids(fm.pPrev.ia), fm.pPrev.omZile].join(' | '),
      '[{"year":2025,"m1":12,"m2":12},{"year":2026,"m1":1,"m2":1}] | dec 2025 + ian 2026 | i25_12,i1 | 1900');
    const mid = await run('collectAllData(2026,{m1:4,m2:6})', '2026-05-15T12:00:00');
    t('regula 0.7: T2 2026 cerut pe 15 mai — aceeasi perioada din anul trecut se opreste la mai (aprilie 2025 da, iunie 2025 nu)', [ids(mid.pIaP), mid.period, mid.prevLabel].join(' | '), 'i25_4 | apr–mai | apr–mai 2025');
    t('o perioada invalida se refuza (luna 13, m1 > m2), nu se ghiceste',
      J(await Promise.all(['{m1:0,m2:3}', '{m1:5,m2:4}', '{m1:1,m2:13}'].map(o => run('collectAllData(2026,' + o + ')').then(() => 'ok', e => /perioada invalida/.test(e.message))))), '[true,true,true]');

    sec('0.43 T1: secOccupancy (statistici.js) — om-zilele sectiei / zilele-pat ale perioadei, null fara numitor');
    const oc = appCtx({ lang: 'ro' });
    const D2 = { hospital_activity: [HA(2026, 0, [{ id: 'sA', omz: Array(12).fill(450) }, { id: 'sP', omz: [600, 560, 640, null, null, 600, 1240, 1240, 1200, null, null, null] }, { id: 'sZ', omz: Array(12).fill(10) }])] };
    oc.$('(function(D){ga=async function(s){return JSON.parse(JSON.stringify(D[s]||[]))};CFG.sections=[{id:"sA",name:"A",beds:10},' +
      // 20 de paturi in ianuarie–iunie, 40 in iulie–decembrie
      '{id:"sP",name:"P",beds:30,bed_periods:[{start:"01.01",end:"30.06",beds:20},{start:"01.07",end:"31.12",beds:40}]},{id:"sZ",name:"Z",beds:0},{id:"sN",name:"N",beds:15}]})(' + J(D2) + ')');
    const occ2 = async (id) => { const v = await oc.$('secOccupancy(' + J(id) + ',2025,1,12)'); return v === null ? 'null' : (Math.round(v * 10) / 10).toString(); };
    const occ = async (id, a, b) => { const v = await oc.$('secOccupancy(' + J(id) + ',2026,' + a + ',' + b + ')'); return v === null ? 'null' : (Math.round(v * 10) / 10).toString(); };
    t('fara perioade de paturi: 10 paturi, T1 2026 (90 de zile), 3 x 450 om-zile = 1 350 / 900 = 150 %; ianuarie 450 / 310 = 145,2 %',
      [await occ('sA', 1, 3), await occ('sA', 1, 1)].join(' '), '150 145.2');
    t('cu perioade de paturi: T1 pe 20 de paturi (1 800 / 1 800 = 100 %, nu 66,7 % cu media anului de 30), T3 pe 40 (3 680 / 3 680 = 100 %), iunie–iulie peste schimbare',
      [await occ('sP', 1, 3), await occ('sP', 7, 9), await occ('sP', 6, 7)].join(' '), (() => { const v = (600 + 1240) / (20 * 30 + 40 * 31) * 100; return '100 100 ' + (Math.round(v * 10) / 10); })());
    t('null: sectie fara paturi, sectie cu paturi dar fara om-zile, perioada fara om-zile introduse (aprilie–mai), sectie necunoscuta',
      [await occ('sZ', 1, 3), await occ('sN', 1, 3), await occ('sP', 4, 5), await occ('nu_exista', 1, 3)].join(' '), 'null null null null');
    t('secBedDays: o zi in afara oricarei perioade de paturi are 0 paturi (ca getWeightedBeds)',
      oc.$('secBedDays({beds:30,bed_periods:[{start:"01.01",end:"15.01",beds:10}]},2026,1,2)'), 150);
    sec('0.43 Z: ocuparea doar pe lunile cu om-zile introduse (0 scris = masurat), suma sectiilor continue, spitalizarea de zi');
    // sW: 10 paturi; ianuarie 300, februarie gol (null), martie 0 scris; sD: spitalizare de zi
    oc.$('CFG.sections.push({id:"sW",name:"W",beds:10,type:"sectie"},{id:"sD",name:"D",beds:5,type:"spitalizare_zi"});' +
      '(function(ha){ha.months[0].sections.push({section_id:"sW",omzile:300},{section_id:"sD",omzile:40});ha.months[1].sections.push({section_id:"sW",omzile:null},{section_id:"sD",omzile:""});' +
      'ha.months[2].sections.push({section_id:"sW",omzile:0});ga=async function(s){return s==="hospital_activity"?[JSON.parse(JSON.stringify(ha))]:[]}})(' + J(D2.hospital_activity[0]) + ')');
    const od = async (id, a, b) => { const d = await oc.$('secOccupancyDetail(' + J(id) + ',2026,' + a + ',' + b + ')'); return (d.pct === null ? 'null' : (Math.round(d.pct * 10) / 10)) + ' ' + d.n + '/' + d.of; };
    t('toate lunile introduse: ianuarie singur, 300 / (10 x 31) = 96,8 %, 1 din 1', await od('sW', 1, 1), '96.8 1/1');
    t('o luna goala iese (februarie): ianuarie–februarie = 300 / 310 = 96,8 %, 1 din 2 luni (nu 300 / 590)', await od('sW', 1, 2), '96.8 1/2');
    t('0 scris e masurat si intra (martie): ianuarie–martie = 300 / (310 + 310) = 48,4 %, 2 din 3 luni; martie singur = 0 %, nu null',
      (await od('sW', 1, 3)) + ' | ' + (await od('sW', 3, 3)), '48.4 2/3 | 0 1/1');
    t('secOccupancy = pct din secOccupancyDetail', await occ('sW', 1, 3), '48.4');
    const sums = await oc.$('getHospitalActivity(2026).then(function(h){return [0,1,2,3].map(function(i){return _haSecSums(h.months[i])})})');
    t('_haSecSums: suma sectiilor continue (fara spitalizare_zi) si, separat, spitalizarea de zi; doar valorile introduse (ianuarie: 450 + 600 + 10 + 300; martie: 0 scris intra)',
      J(sums.map(x => [x.cont, x.contN, x.day, x.dayN])), J([[1360, 4, 40, 1], [1020, 3, 0, 0], [1100, 4, 0, 0], [460, 2, 0, 0]]));
    // 1.2 (paginile incarcate): suma sectiilor intr-o coloana (_haSumCell) si un singur buton pentru tot anul (_haSumBar); randul de sub fiecare luna a iesit
    const sinf = oc.$('_haSumInfo({months:[{omzile:1360,sections:[{section_id:"sA",omzile:1360},{section_id:"sD",omzile:40}]},{omzile:900,sections:[{section_id:"sA",omzile:950}]},{omzile:null,sections:[]}]})');
    const bar = oc.$('_haSumBar(' + J(sinf) + ',false)'), cell = oc.$('_haSumCell(' + J(sinf.months[0]) + ',false)') + ' || ' + oc.$('_haSumCell(' + J(sinf.months[2]) + ',false)');
    t('suma sectiilor: coloana cu suma (egala = gri, cu titlul), luna fara date pe sectii „—”; bara: cate luni difera, butonul unic (fara salvare), spitalizarea de zi adunata, informativ',
      J([sinf.any, sinf.diff, sinf.day, /title="egala cu totalul scris" class="st-mut">1\.360</.test(cell), / \|\| <td class="st-mut">—<\/td>$/.test(cell),
        /Difera de totalul scris in o luna\./.test(bar), /onclick="_haTakeSumAll\(\)">Preia suma sectiilor</.test(bar), /Spitalizare de zi: 40 om-zile \(informativ, nu intra in total\)/.test(bar),
        oc.$('_haSumBar({any:false,dayN:0},false)')]), J([true, 1, 40, true, true, true, true, true, '']));
    sec('0.43 N: 0 scris se vede in casute, cititorii neschimbati (0 nu e numitor)');
    t('_haVal: 0 -> „0”, 12 -> „12”, 0,5 -> „0.5”; null, nedefinit, gol -> casuta goala', J([0, 12, 0.5, '0', null, undefined, ''].map(v => oc.$('_haVal(' + (v === undefined ? 'undefined' : J(v)) + ')'))),
      J(['0', '12', '0.5', '0', '', '', '']));
    const st = fs => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', fs), 'utf8');
    t('casutele din Statistici trec toate prin _haVal (niciun value="…||\'\'" ramas)', J([(st('statistici.js').match(/value="'\+\([^)]*\|\|''\)/g) || []).length, (st('statistici.js').match(/value="'\+_haVal\(/g) || []).length]), J([0, 9]));
    // cititorii: o luna cu 0 om-zile scrise nu e numitor (rata null), „are activitate” ramane pe > 0
    oc.$('(function(){var h={id:"ha_2025",year:2025,months:Array.from({length:12},function(){return {omzile:0,externati:0,sections:[{section_id:"sA",omzile:0}]}})};ga=async function(s){return s==="hospital_activity"?[h]:[]}})()');
    t('cititorii: 0 om-zile scrise pe tot anul -> getOmZileForPeriod 0, rata la 1000 null („—”), ocuparea 0 % (masurat), nu numitor pentru rate',
      J([await oc.$('getOmZileForPeriod(2025,1,12)'), oc.$('rate1000(3,0)'), await occ2('sA')]), J([0, null, '0']));
    const us = async (f, k) => { const o = await oc.$(f + '(2025)'); return k.map(x => String(o[x])).join('/'); };
    t('„are activitate” ramane pe valori > 0: pe un an cu 0 scris peste tot, fisa ICD da om-zile si externari null („—”), fisa AES om-zile si rata la 1000 null, nu 0',
      (await us('icdUnitSheet', ['omZile', 'externati'])) + ' ' + (await us('aesUnitSheet', ['omZile', 'rataMiiZile'])), 'null/null null/null');
    t('D9: pragul de ocupare ridicata = 85 % in BENCHMARKS (tinta aplicatiei, fara an), schimbabil prin profil (PROFILE_BM_KEYS)',
      oc.$('JSON.stringify([bmVal("activity","occupancy_high").value,bmVal("activity","occupancy_high").source,bmVal("activity","occupancy_high").year===undefined,PROFILE_BM_KEYS.indexOf("activity.occupancy_high")>=0])'),
      '[85,"tinta aplicatiei",true,true]');
  } catch (e) { fails.push('0.43 T1 asincron: ' + e.message); lines.push('FAIL  0.43 T1 asincron s-a oprit: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); }

  // ═════════════ 1.0 G0-b: N5 (numitorul Focare), N6 (codurile PVC), N7 (eticheta FO), luna listei AES ═════════════
  sec('1.0 G0-b: focCaseShare, iaamCodeShow, ICD_SOURCES, aesDefaultMonth');
  {
    const g0 = appCtx({ lang: 'en' }), g0ro = appCtx({ lang: 'en', profile: 'RO' });
    t('focCaseShare: N = cazurile legate de un focar dintre cazurile anului care intra in rata (fara infirmate, fara alt an, fara id-uri lipsa, fara dubluri); M = cazurile anului fara infirmate',
      J(g0.$('focCaseShare([{case_ids:["a","b","x","z"]},{case_ids:["b","c"]}],[{id:"a",year:2026},{id:"b",year:2026},{id:"c",year:2026,classification:"infirmat"},{id:"x",year:2025},{id:"d",year:2026,classification:""}],2026)')),
      J({ n: 2, of: 3 }));
    t('focCaseShare: fara focare si fara cazuri -> 0 din 0', J(g0.$('focCaseShare([],[],2026)')), J({ n: 0, of: 0 }));
    t('iaamCodeShow: fisa ECDC (fara profil) -> CRIn-PVC; celelalte coduri neschimbate; gol ramane gol',
      J(['CRI1-CVP', 'CRI2-CVP', 'CRI3-CVP', 'CRI3-CVC', 'BSI', ''].map(c => g0.$('iaamCodeShow(' + J(c) + ')'))), J(['CRI1-PVC', 'CRI2-PVC', 'CRI3-PVC', 'CRI3-CVC', 'BSI', '']));
    t('iaamCodeShow: profilul RO (fisa fig2) pastreaza CVP', J(['CRI1-CVP', 'CRI3-CVP'].map(c => g0ro.$('iaamCodeShow(' + J(c) + ')'))), J(['CRI1-CVP', 'CRI3-CVP']));
    t('iaamCatLabel / iaamCatOpts: codul afisat e cel ECDC, cheia (value) ramane CVP; codul vechi CRI3-PVC citit prin LEGACY_CODE_MAP',
      J([g0.$('iaamCatLabel("CRI1-CVP")').split(' — ')[0], /value="CRI1-CVP"[^>]*>CRI1-PVC — /.test(g0.$('iaamCatOpts("")')), g0.$('iaamCatLabel("CRI3-PVC")').split(' — ')[0],
        g0ro.$('iaamCatLabel("CRI1-CVP")').split(' — ')[0]]), J(['CRI1-PVC', true, 'CRI3-PVC', 'CRI1-CVP']));
    t('N7: eticheta englezeasca a registrului ICD pentru sectia cu paturi nu mai are „(FO)”; cea romaneasca neschimbata',
      J(g0.$('ICD_SOURCES.find(function(s){return s.v==="sectie"}).reg')), J({ ro: 'Nr. foaie de observatie (FO)', en: 'Medical record no.' }));
    const adm = (by, iso) => J(g0.$('aesDefaultMonth(' + by + ',new Date(' + iso.split('-').map((x, i) => i === 1 ? +x - 1 : +x).join(',') + '))'));
    t('aesDefaultMonth: bara pe anul de azi -> luna anterioara; in ianuarie -> decembrie al anului trecut; bara pe un an trecut -> decembrie al lui; pe un an viitor -> ianuarie',
      [adm(2026, '2026-11-23'), adm(2026, '2026-01-10'), adm(2026, '2026-12-31'), adm(2025, '2026-03-01'), adm(2027, '2026-03-01')].join(' '),
      [J({ y: 2026, m: 10 }), J({ y: 2025, m: 12 }), J({ y: 2026, m: 11 }), J({ y: 2025, m: 12 }), J({ y: 2027, m: 1 })].join(' '));
  }

  // ═════════════ 1.0 G0-c: N8 (glosarul fara abrevieri romanesti), N9 (cifrele), sufixul „legacy” ═════════════
  sec('1.0 G0-c: glosarul, fnr / indFmt / _dddFmt, iaamCatLabel fara „(legacy: …)” redundant');
  {
    const c0 = appCtx({ lang: 'en' }), cR = appCtx({ lang: 'en', profile: 'RO' }), cRr = appCtx({ lang: 'ro', profile: 'RO' }), c0r = appCtx({ lang: 'ro' });
    const RO_ABBR = ['AES', 'IGM', 'FO', 'ITU / UTI', 'PAV / VAP', 'ICD / CDI', 'CVP', 'IOT', 'SNG', 'SUV', 'SHA', 'EPP', 'OD', 'BO', 'ATI', 'UPU / CPU', 'RMFB', 'OG', 'NN', 'ORL', 'FR / SP'];   // FR / SP: 1.0 G0-e (B11)
    const ab = c => c.$('ABBREVIATIONS.map(function(a){return a.abbr})');
    t('N8 / F3: in engleza fara profil, glosarul nu are abrevierile romanesti nefolosite in engleza; are UTI, VAP, CDI, PVC, HR / HW',
      J([RO_ABBR.filter(a => ab(c0).indexOf(a) >= 0), ['UTI', 'VAP', 'CDI', 'PVC', 'HR / HW'].filter(a => ab(c0).indexOf(a) < 0)]), J([[], []]));
    t('N8 / F3: in engleza cu profilul RO revin si cele romanesti (codurile CRIn-CVP ale fisei fig2), cu textele din benchmarks.js; cele englezesti raman (interfata englezeasca le foloseste)',
      J([RO_ABBR.filter(a => ab(cR).indexOf(a) < 0), ['UTI', 'VAP', 'CDI', 'PVC', 'HR / HW'].filter(a => ab(cR).indexOf(a) < 0),
        cRr.$('(function(){var a=ABBREVIATIONS.find(function(x){return x.abbr==="FO"});return [a.full,a.fullEn,a.cat].join(" | ")})()')]),
      J([[], [], 'Foaia de observatie clinica a pacientului | Patient’s clinical record (medical chart) — Romanian abbreviation | IPC']));
    t('N8: profilul RO trece validarea (29 de abrevieri adaugate, 1 scoasa — WHO, acoperita de „WHO / OMS”; G0-f: interfata le foloseste pe celelalte)', J(cR.$('(function(){var v=profileValidate(' + J(require('../profiles/RO.json').profile) + ',true);return [v.ok,v.profile.glossaryAdd.length,v.profile.glossaryRemove.length]})()')), J([true, 29, 1]));
    t('F3: in romana, cu sau fara profil, glosarul are abrevierile textului romanesc si nu le are pe cele doar englezesti',
      J([RO_ABBR.filter(a => ab(c0r).indexOf(a) < 0), ['UTI', 'VAP', 'CDI', 'PVC', 'HR / HW'].filter(a => ab(c0r).indexOf(a) >= 0), RO_ABBR.filter(a => ab(cRr).indexOf(a) < 0), ['UTI', 'VAP', 'CDI', 'PVC', 'HR / HW'].filter(a => ab(cRr).indexOf(a) >= 0)]),
      J([[], [], [], []]));
    t('F3: schimbarea limbii schimba glosarul (toggleLang -> saveCfg -> _cfgRefresh -> _bmApply)',
      J(c0r.$('(function(){var r=[];CFG.lang="en";_profileRefresh();r.push(ABBREVIATIONS.some(function(a){return a.abbr==="AES"}),ABBREVIATIONS.some(function(a){return a.abbr==="UTI"}));CFG.lang="ro";_profileRefresh();r.push(ABBREVIATIONS.some(function(a){return a.abbr==="AES"}),ABBREVIATIONS.some(function(a){return a.abbr==="UTI"}));return r})()')),
      J([false, true, true, false]));
    t('fnr: separatorul de mii al limbii, cel mult N zecimale, fara zerouri la coada; null / NaN -> „—”',
      J([c0.$('fnr(1765,1)'), c0.$('fnr(1394.3,1)'), c0.$('fnr(30331,1)'), c0r.$('fnr(1394.3,1)'), c0.$('fnr(null,1)'), c0.$('fnr(NaN,1)')]),
      J(['1,765', '1,394.3', '30,331', '1.394,3', '—', '—']));
    t('indFmt: separatorul de mii si exact zecimalele valorii (1355.97 -> 1,355.97 / 1.355,97; 0.85 -> 0.85 / 0,85; null -> „—”)',
      J([c0.$('indFmt(1355.97)'), c0r.$('indFmt(1355.97)'), c0.$('indFmt(0.85)'), c0r.$('indFmt(0.85)'), c0.$('indFmt(7297)'), c0.$('indFmt(null)'), c0.$('indFmt(2," %")')]),
      J(['1,355.97', '1.355,97', '0.85', '0,85', '7,297', '—', '2 %']));
    t('_dddFmt: separatoarele limbii, zecimalele cerute; null / NaN -> „—”', J([c0.$('_dddFmt(57.114,2)'), c0r.$('_dddFmt(25536.6,1)'), c0.$('_dddFmt(null,2)')]), J(['57.11', '25.536,6', '—']));
    t('iaamCatLabel: CRI3-PVC salvat (HelicsWin) cu fisa ECDC -> fara „(legacy: …)”; cu profilul RO (CVP afisat) sufixul ramane',
      J([c0.$('iaamCatLabel("CRI3-PVC")').indexOf('legacy'), cR.$('iaamCatLabel("CRI3-PVC")').split(' — ')[0], /\(legacy: CRI3-PVC\)$/.test(cR.$('iaamCatLabel("CRI3-PVC")')), /\(legacy: C-PVC\)$/.test(c0.$('iaamCatLabel("C-PVC")'))]),
      J([-1, 'CRI3-CVP', true, true]));
  }

  // ═════════════ 1.0 G0-d: anul dupa import (N1), marcajul demo si banda (N3, N2 i) ═════════════
  sec('1.0 G0-d: importYearHint, demoMetaOf, importMarks / importYearTake, demoBandText');
  {
    const g = appCtx({ lang: 'en' }), gr = appCtx({ lang: 'ro' });
    const now = 'new Date(2027,1,15)';
    t('importYearHint: cel mai recent an cu date pana la anul de azi; fara termene / documente; inregistrarile sterse nu conteaza; fara ani -> null',
      J([g.$('importYearHint({iaam:[{year:2025},{year:2026}],deseuri:[{year:2024}],deadlines:[{year:2030}],documents:[{year:2029}]},' + now + ')'),
        g.$('importYearHint({iaam:[{year:2026},{year:2028}]},' + now + ')'), g.$('importYearHint({iaam:[{year:2026,_deleted:true},{year:2025}]},' + now + ')'),
        g.$('importYearHint({config:{},deadlines:[{year:2026}]},' + now + ')'), g.$('importYearHint({hospital_activity:[{year:"2026"}]},' + now + ')'), g.$('importYearHint(null)')]),
      J([2026, 2026, 2025, null, 2026, null]));
    t('importYearHint pe demo: 2026 (si pe demo-ul romanesc)', J([g.$('importYearHint(' + J(require('./demo_data_en.json')) + ',' + now + ')'), g.$('importYearHint(' + J(require('./demo_data.json')) + ',' + now + ')')]), J([2026, 2026]));
    t('demoMetaOf: doar `_demo: true`; ziua doar AAAA-LL-ZZ; textul taiat la 300',
      J([g.$('demoMetaOf({_demo:true,_generated:"2026-09-30",_disclaimer:"SYNTHETIC"})'), g.$('demoMetaOf({_demo:"true"})'), g.$('demoMetaOf({_demo:true,_generated:"30.09.2026"}).generated'),
        g.$('demoMetaOf({_demo:true,_disclaimer:"x".repeat(400)}).disclaimer.length'), g.$('demoMetaOf({})')]),
      J([{ generated: '2026-09-30', disclaimer: 'SYNTHETIC' }, null, null, 300, null]));
    t('importMarks: pune anul (sesiune) si marcajul demo; importYearTake il da o singura data; un backup real scoate marcajul',
      J([g.$('(function(){var r=importMarks({_demo:true,_generated:"2026-09-30",iaam:[{year:2026}]});return [r.year,!!demoMeta(),importYearTake(),importYearTake()]})()'),
        g.$('(function(){importMarks({iaam:[{year:2024}]});return [demoMeta(),importYearTake()]})()')]),
      J([[2026, true, 2026, null], [null, 2024]]));
    t('demoBandText: cu spitalul si ziua, in ambele limbi; spune de ce termenele apar depasite; fara marcaj -> gol',
      J([g.$('(function(){CFG.hospital_name="Example Municipal Demo Hospital";return demoBandText({generated:"2026-09-30"},true)})()'),
        gr.$('(function(){CFG.hospital_name="Spital Demo";return demoBandText({generated:"2026-09-30"},false)})()'), g.$('demoBandText({generated:null},true).indexOf("overdue")'), g.$('demoBandText(null,true)')]),
      J(['Synthetic demo data — Example Municipal Demo Hospital, records up to 30.09.2026. Not real patients or staff. Deadlines after 30.09.2026 show as overdue because the demo stops there.',
        'Date demonstrative sintetice — Spital Demo, inregistrari pana la 30.09.2026. Nu sunt pacienti sau angajati reali. Termenele de dupa 30.09.2026 apar depasite pentru ca demo-ul se opreste acolo.', -1, '']));
    const wz = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'wizard.js'), 'utf8');
    t('N4: in wizard, fisierul cu `_demo` nu devine fisier de sincronizare (legarea doar fara marcaj si, de la G0, doar pentru un fisier al acestei aplicatii); ambele cai pun marcajele',
      J([/if\(!_im\.demo&&!_wForeign\)\{_fileHandle=fh;CFG\.sync_file_name=fh\.name;await saveCfg\(\);await saveFileHandle\(fh\)\}/.test(wz), (wz.match(/importMarks\(d\)/g) || []).length]), J([true, 2]));
  }

  // ═════════════ 1.0 G2-a: datele din importurile de laborator (K1, K1b) ═════════════
  sec('1.0 G2-a: parseLabDate / _labDataOk / _labDob, ordinea luna/zi, datele necitite, .xlsx cu numFmt 14 (dateNF)');
  {
    const g = appCtx({ lang: 'en' }), gr = appCtx({ lang: 'ro' });
    const SRCA = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'antibiograma.js'), 'utf8');
    const P = vs => g.$('(' + J(vs) + ').map(function(v){return [parseLabDate(v),_labDataOk(v),_labDob(v)]})');
    // formele din INVESTIGATIE_1.0 §1.3 (K1) si §4.4 (K1b), plus 29.02 in an bisect / nebisect
    t('K1: o data imposibila da gol (ISO cu luna 25, 12/31/2026 citit zi/luna, 2026-02-30, 31.04, 29.02.2026), nu se salveaza',
      J(P(['2026-25-12', '12/31/2026', '2026-02-30', '31.04.2026', '29.02.2026', '2026-02-29', '0.3.2026', '1.13.26'])),
      J([['', '', ''], ['', '', ''], ['', '', ''], ['', '', ''], ['', '', ''], ['', '', ''], ['', '', ''], ['', '', '']]));
    t('K1: datele reale raman: ISO (si cu ora), zz.ll.aaaa, zz/ll/aaaa, zz-ll-aaaa, cu ora, an pe doua cifre, 29.02 in an bisect',
      J(P(['2026-03-08', '2026-03-08T10:15:00', '08.03.2026', '8/3/2026', '08-03-2026', '03.08.2026 10:15', '8.3.26', '29.02.2024', '2024-02-29', '31.12.2026'])),
      J([['2026-03-08', '2026-03-08', '2026-03-08'], ['2026-03-08', '2026-03-08', '2026-03-08'], ['2026-03-08', '2026-03-08', '2026-03-08'], ['2026-03-08', '2026-03-08', '2026-03-08'],
        ['2026-03-08', '2026-03-08', '2026-03-08'], ['2026-08-03', '2026-08-03', '2026-08-03'], ['2026-03-08', '2026-03-08', '2026-03-08'], ['2024-02-29', '2024-02-29', '2024-02-29'],
        ['2024-02-29', '2024-02-29', '2024-02-29'], ['2026-12-31', '2026-12-31', '2026-12-31']]));
    t('K1 (3): serialul Excel ca text („45000”) nu devine o data: parseLabDate il intoarce brut, _labDataOk / _labDob dau gol; la fel textul care nu e data',
      J(P(['45000', '46089', 'abc', ''])), J([['45000', '', ''], ['46089', '', ''], ['abc', '', ''], ['', '', '']]));
    t('K1 (2): labDateMonthFirst gaseste ordinea luna/zi (b > 12, a <= 12), pe orice separator si an; 25/13 e doar imposibila; ISO si zz.ll nu',
      J([g.$('labDateMonthFirst(["12/31/2026","3/8/2026","",null,"31/12/2026"])'), g.$('labDateMonthFirst(["1-25-26","25/13/2026","2026-12-25"])'),
        g.$('labDateMonthFirst(["08.03.2026","31.12.2026","2026-03-08"])'), g.$('labDateMonthFirst(["12/25/2026 10:00"])')]),
      J([{ n: 1, t: 3, ex: '12/31/2026', dm: 1, exd: '31/12/2026' }, { n: 1, t: 3, ex: '1-25-26', dm: 0, exd: '' }, { n: 0, t: 3, ex: '', dm: 1, exd: '31.12.2026' },
        { n: 1, t: 1, ex: '12/25/2026 10:00', dm: 0, exd: '' }]));
    t('K1 (2), Fable: o coloana zi/luna cu o singura valoare luna/zi -> ordini amestecate (dm > 0), oprire cu mesajul care numeste ambele valori; doar luna/zi -> mesajul vechi',
      J([g.$('labDateMonthFirst(["31/12/2026","15/01/2026","05/31/2026","20/02/2026"])'),
        g.$('(function(){var m="";alert=function(x){m=x};var r=_labDateOrderStop(["31/12/2026","15/01/2026","05/31/2026","20/02/2026"]);return [r,m.indexOf("mixed orders: “05/31/2026” can only be month/day (1 of 4 values), while “31/12/2026” can only be day/month (3 of 4 values)")>0,m.indexOf("nothing was written")>0]})()'),
        gr.$('(function(){var m="";alert=function(x){m=x};_labDateOrderStop(["31/12/2026","05/31/2026"]);return m.indexOf("ordinile amestecate: „05/31/2026” poate fi doar luna/zi (1 din 2 valori), iar „31/12/2026” doar zi/luna (1 din 2 valori)")>0})()'),
        g.$('(function(){var m="";alert=function(x){m=x};_labDateOrderStop(["12/31/2026","3/8/2026"]);return m.indexOf("month/day order")>0})()')]),
      J([{ n: 1, t: 4, ex: '05/31/2026', dm: 3, exd: '31/12/2026' }, [true, true, true], true, true]));
    t('Fable (3): an-luna-zi cu „/” sau „.” se citeste (si cu ora); o data imposibila in aceeasi forma -> gol; ordinea luna/zi nu o prinde',
      J([P(['2026/12/25', '2026.3.8', '2026/12/25 10:00', '2026/02/30']), g.$('labDateMonthFirst(["2026/12/25"]).n')]),
      J([[['2026-12-25', '2026-12-25', '2026-12-25'], ['2026-03-08', '2026-03-08', '2026-03-08'], ['2026-12-25', '2026-12-25', '2026-12-25'], ['', '', '']], 0]));
    t('K1 (2), Fable: registrul LIS are oprirea in processLabRegistru, pe datele tuturor cererilor (calea HTML vine direct, fara dispecer); dispecerul nu o mai dubleaza',
      J([/async function processLabRegistru\(\)\{\n[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*if\(_labDateOrderStop\(parsed\.map\(function\(p\)\{return p\.data\|\|''\}\)\)\)return;/.test(SRCA),
        (SRCA.match(/_labDateOrderStop\(/g) || []).length]), J([true, 6]));
    t('K1 (2): _labDateOrderStop opreste importul cu mesajul tradus (exemplul, n din t); fara luna/zi nu opreste si nu intreaba nimic',
      J([g.$('(function(){var m="";alert=function(x){m=x};var r=_labDateOrderStop(["12/31/2026","3/8/2026"]);return [r,m.indexOf("“12/31/2026”: 1 of 2 values")>0,m.indexOf("nothing was written")>0]})()'),
        gr.$('(function(){var m="";alert=function(x){m=x};var r=_labDateOrderStop(["12/31/2026"]);return [r,m.indexOf("„12/31/2026”: 1 din 1 valori")>0]})()'),
        g.$('(function(){var m="";alert=function(x){m=x};return [_labDateOrderStop(["08.03.2026","2026-12-25",""]),m]})()')]),
      J([[true, true, true], [true, true], [false, '']]));
    t('K1 (1): labDateUnread numara datele din fisier necitite (imposibile sau fara forma de data), golurile nu; _labDateUnreadNote doar cu n > 0',
      J([g.$('labDateUnread(["2026-02-30","08.03.2026","","abc","45000"])'), g.$('_labDateUnreadNote({n:0},true)'),
        g.$('_labDateUnreadNote({n:1,ex:"2026-02-30"},true)'), gr.$('_labDateUnreadNote({n:3,ex:"<x>"},false)')]),
      J([{ n: 3, ex: '2026-02-30' }, '',
        '<div class="ib wrn"><span><strong>1</strong> isolate without a readable date (for example “2026-02-30”: an impossible date or not a date): saved without a date.</span></div>',
        '<div class="ib wrn"><span><strong>3</strong> izolate fara data citita (de exemplu „&lt;x&gt;”: data imposibila sau care nu e o data): salvate fara data.</span></div>']));
    // K1b: .xlsx sintetic cu celule de tip data numFmt 14, scris si citit cu SheetJS-ul aplicatiei (src/lib/xlsx-0.20.3.full.min.js, incarcat de app_ctx)
    const mk = 'XLSX.write({SheetNames:["S"],Sheets:{S:{"!ref":"A1:D2",A1:{t:"n",v:46089,z:"m/d/yy"},B1:{t:"n",v:46381,z:"m/d/yy"},C1:{t:"s",v:"08.03.2026"},D1:{t:"n",v:46089,z:"dd/mm/yyyy"},'
      + 'A2:{t:"n",v:46089.4375,z:"m/d/yy h:mm"},B2:{t:"n",v:12500,z:"#,##0.00"},C2:{t:"s",v:"3/8/2026"},D2:{t:"n",v:46082,z:"mmm yyyy"}}}},{type:"array",bookType:"xlsx"})';
    const rd = (ro, so) => g.$('(function(){var u=new Uint8Array(' + mk + ');return XLSX.utils.sheet_to_json(XLSX.read(u,' + ro + ').Sheets.S,' + so + ')})()');
    t('K1b: fara dateNF (citirea de pana la 1.0), numFmt 14 iese „m/d/yy”, iar parseLabDate citeste 3/8/26 ca 3 august (masuratoarea din §4.4)',
      J([rd('{type:"array",cellDates:true}', '{header:1,defval:"",raw:false}')[0][0], g.$('parseLabDate("3/8/26")')]), J(['3/8/26', '2026-08-03']));
    t('K1b: dateNF singur acopera doar numFmt 14; data cu ora (numFmt 22 „m/d/yy h:mm”) ramane „3/8/26 10:30”, citita 3 august (de aceea xlsxIsoDates)',
      J([rd('{type:"array",cellDates:true,dateNF:"yyyy-mm-dd"}', '{header:1,defval:"",raw:false,dateNF:"yyyy-mm-dd"}')[1][0], g.$('parseLabDate("3/8/26 10:30")')]), J(['3/8/26 10:30', '2026-08-03']));
    // citirea aplicatiei (laborator, consum, biocide): cellDates + dateNF, xlsxIsoDates pe foaie, apoi sheet_to_json(raw:false)
    const rdApp = () => g.$('(function(){var u=new Uint8Array(' + mk + ');var ws=XLSX.read(u,{type:"array",cellDates:true,dateNF:"yyyy-mm-dd"}).Sheets.S;var n=xlsxIsoDates(ws);'
      + 'return [n,XLSX.utils.sheet_to_json(ws,{header:1,defval:"",raw:false,blankrows:true,dateNF:"yyyy-mm-dd"})]})()');
    t('K1b: xlsxIsoDates: toate celulele de tip data AAAA-LL-ZZ (cu ora cand o au, si „mmm yyyy” / „dd/mm/yyyy”, din valoare); textul si numerele raman; aceeasi zi in orice fus (Date-ul din cellDates e 00:00 UTC)',
      J(rdApp()), J([5, [['2026-03-08', '2026-12-25', '08.03.2026', '2026-03-08'], ['2026-03-08 10:30', '12,500.00', '3/8/2026', '2026-03-01']]]));
    t('K1b: o celula doar cu ora (ziua 0 a Excel) ramane cum e; xlsxIsoDates fara foaie -> 0',
      J([g.$('(function(){var u=new Uint8Array(XLSX.write({SheetNames:["S"],Sheets:{S:{"!ref":"A1:A1",A1:{t:"n",v:0.4375,z:"h:mm"}}}},{type:"array",bookType:"xlsx"}));var ws=XLSX.read(u,{type:"array",cellDates:true}).Sheets.S;return [xlsxIsoDates(ws),XLSX.utils.sheet_to_json(ws,{header:1,raw:false})[0][0]]})()'), g.$('xlsxIsoDates(null)')]),
      J([[0, '10:30'], 0]));
    const fs2 = require('fs'), SRC = f => fs2.readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
    t('K1b: cele trei citiri .xlsx care citesc date (laborator, consum, biocide) au cellDates + dateNF si xlsxIsoDates inainte de sheet_to_json; PPS (HelicsWin) nu citeste date',
      J([['antibiograma.js', /cellDates:true,dateNF:'yyyy-mm-dd'\}\);[\s\S]{0,1600}?xlsxIsoDates\(best\);[^\n]*\n\s*const mat=XLSX\.utils\.sheet_to_json\(best,/],
        ['consum_atb.js', /cellDates:true,dateNF:'yyyy-mm-dd'\}\);var _ws=[^;]*;xlsxIsoDates\(_ws\);\s*rows=XLSX\.utils\.sheet_to_json\(_ws,/],
        ['biocide.js', /cellDates:true,dateNF:'yyyy-mm-dd'\}\);\s*var ws=[^;]*;xlsxIsoDates\(ws\);\s*var rows=XLSX\.utils\.sheet_to_json\(ws,/]].map(x => x[1].test(SRC(x[0])))), J([true, true, true]));
    t('K1b: _dddParseMonth (consum) citeste luna din AAAA-LL-ZZ si AAAA-LL; o data imposibila -> 0; formele vechi raman',
      J(g.$('["2026-03-01","2026-12","2026-02-30","2026-13-01","3","03","mar","Mar 2026","3/1/26",""].map(_dddParseMonth)')), J([3, 12, 0, 0, 3, 3, 3, 3, 3, 0]));
    t('K1b: _parseBioBalanceXlsx (biocide) citeste perioada si din AAAA-LL-ZZ (celula de data separata), ca din zz.ll.aaaa',
      J([g.$('(function(){var p=_parseBioBalanceXlsx([["Data inceput:","2026-03-01"],["Data sfarsit:","2026-05-31"],["Grup","Initial","","Intrari","","Iesiri",""],["Nume","Cantitate","Valoare","Cantitate","Valoare","Cantitate","Valoare"],["Prod A","1","2","3","4","5","6"]]);return [p.period.monthStart,p.period.monthEnd,p.period.year]})()'),
        g.$('(function(){var p=_parseBioBalanceXlsx([["Data inceput: 01.03.2026"],["Data sfarsit: 31.05.2026"],["Grup","Initial","","Intrari","","Iesiri",""],["Nume","Cantitate","Valoare","Cantitate","Valoare","Cantitate","Valoare"],["Prod A","1","2","3","4","5","6"]]);return [p.period.monthStart,p.period.monthEnd,p.period.year]})()')]),
      J([[3, 5, 2026], [3, 5, 2026]]));
  }

  // ═════════════ 1.0 G2-c: lotul importurilor (T1) — doar teste ═════════════
  sec('1.0 G2-c: _labMatchGerm, parseLabDate pe toate formele, calcDDD + buildConsumMatrix pe un consum sintetic calculat de mana');
  {
    const g = appCtx({ lang: 'en' });
    const M = ns => g.$('(' + J(ns) + ').map(function(n){var m=_labMatchGerm(n);return m?m.c:null})');
    t('_labMatchGerm, cod exact (orice majuscule): KLEPNE, kleaer, STAAUR',
      J(M(['KLEPNE', 'kleaer', 'STAAUR'])), J(['KLEPNE', 'KLEAER', 'STAAUR']));
    t('_labMatchGerm, nume complet normalizat (majuscule, spatii): Escherichia coli, „KLEBSIELLA PNEUMONIAE”, „Pseudomonas  aeruginosa”',
      J(M(['Escherichia coli', 'KLEBSIELLA PNEUMONIAE', 'Pseudomonas  aeruginosa'])), J(['ESCCOL', 'KLEPNE', 'PSEAER']));
    t('_labMatchGerm, gen + specie: Klebsiella pneumoniae ≠ Klebsiella aerogenes (prefixul de 6 litere le-ar confunda); „… ssp. pneumoniae” -> pneumoniae',
      J(M(['Klebsiella pneumoniae', 'Klebsiella aerogenes', 'Klebsiella pneumoniae ssp. pneumoniae', 'Staphylococcus aureus', 'Staphylococcus epidermidis'])),
      J(['KLEPNE', 'KLEAER', 'KLEPNE', 'STAAUR', 'STAEPI']));
    t('_labMatchGerm, fara potrivire -> null (denumirea laboratorului ramane, nu se inventeaza o specie): Candida auris, „Klebsiella” singur, gol, un numar',
      J(M(['Candida auris', 'Klebsiella', '', '123'])), J([null, null, null, null]));
    const PL = vs => g.$('(' + J(vs) + ').map(function(v){return parseLabDate(v)})');
    t('parseLabDate, toate formele citite: ISO, ISO cu ora / T / Z, AAAA/LL/ZZ, AAAA.L.Z, ZZ.LL.AAAA, Z/L/AAAA, ZZ-LL-AAAA, cu ora (spatiu, „T”, virgula), Z.L.AA, spatii in jur',
      J(PL(['2026-03-08', '2026-03-08 10:15', '2026-03-08T10:15:00Z', '2026/03/08', '2026.3.8', '08.03.2026', '8/3/2026', '08-03-2026', '08.03.2026 10:15', '08.03.2026T10:15', '08.03.2026, 10:15', '8.3.26', '  08.03.2026  '])),
      J(Array(13).fill('2026-03-08')));
    t('parseLabDate, gol: data imposibila in orice forma; textul care nu e data ramane brut (il opreste _labDataOk); gol / null -> gol',
      J(PL(['2026-13-01', '2026/02/29', '31.04.2026', '31/04/26', '00.03.2026', 'necunoscut', '46089', '', null])),
      J(['', '', '', '', '', 'necunoscut', '46089', '', '']));
    t('calcDDD: grame / DDD-ul OMS din lista (amoxicilina+clavulanat 3 g, ceftriaxona 2 g); cod necunoscut -> 0; cod vechi J01DD62 cu numele ceftolozanului -> DDD-ul lui J01DI54 (3 g)',
      J(g.$('[calcDDD("J01CR02",45),calcDDD("J01DD04",20),calcDDD("J01ZZ99",10),calcDDD("J01DD62",6,"Ceftolozana+Tazobactam")]')), J([15, 10, 0, 2]));
    // consum sintetic 2026, calculat de mana (DDD OMS din ATB_LIST):
    //   J01DB04 cefazolina (A, 3 g; 1.0 D1: era amox+clav, care are acum DDD pe cale): ian 30 g + feb 15 g = 45 g = 15 DDD;  J01DD04 ceftriaxona (W, 2 g): ian 20 g = 10 DDD;
    //   J01DD52 ceftaz+avibactam (R, 6 g): 3 g = 0,5 DDD;  J01DD62 nemigrat cu numele ceftolozanului -> J01DI54 (R, 3 g): 6 g = 2 DDD;
    //   J02AC01 fluconazol (in afara J01, 0,2 g): 4 g = 20 DDD;  plus un rand din 2025 (nu intra) si unul pe alta sectie.
    //   J01 = 15 + 10 + 0,5 + 2 = 27,5 DDD; total = 47,5 DDD; 1000 zile-pacient -> 4,75 DDD/100; Access 15/27,5 = 54,5455 %, Watch 36,3636 %, Reserve 9,0909 %.
    const C = J([{ year: 2026, month: 1, section: 's1', atc: 'J01DB04', quantity_g: 30 }, { year: 2026, month: 2, section: 's1', atc: 'J01DB04', quantity_g: 15 },
      { year: 2026, month: 1, section: 's1', atc: 'J01DD04', quantity_g: 20 }, { year: 2026, month: 3, section: 's2', atc: 'J01DD52', quantity_g: 3 },
      { year: 2026, month: 3, section: 's1', atc: 'J01DD62', atb_name: 'Ceftolozana+Tazobactam', quantity_g: 6 }, { year: 2026, month: 4, section: 's1', atc: 'J02AC01', quantity_g: 4 },
      { year: 2025, month: 1, section: 's1', atc: 'J01DB04', quantity_g: 300 }]);
    const BM = args => g.$('(function(){var m=buildConsumMatrix(' + C + ',' + args + ');var t=m.totals,f=function(x){return x==null?null:+x.toFixed(4)};'
      + 'return {rows:m.rows.map(function(r){return [r.atc,f(r.totalDDD),r.aw]}),bed:m.bedDays,ddd:f(t.totalDDD),p100:f(t.dddPer100),j01:f(t.j01DDD),a:f(t.pctAccess),w:f(t.pctWatch),r:f(t.pctReserve)}})()');
    t('buildConsumMatrix, anul intreg, 1000 zile-pacient: randurile pe cod (J01DD62 intra la J01DI54), totalul, DDD/100, procentele AWaRe doar pe J01',
      J(BM('2026,null,null,null,1000')),
      J({ rows: [['J02AC01', 20, 'X'], ['J01DB04', 15, 'A'], ['J01DD04', 10, 'W'], ['J01DI54', 2, 'R'], ['J01DD52', 0.5, 'R']], bed: 1000, ddd: 47.5, p100: 4.75, j01: 27.5, a: 54.5455, w: 36.3636, r: 9.0909 }));
    t('buildConsumMatrix: o luna (februarie) -> doar 15 g amox+clav = 5 DDD, 0,5 DDD/100 la 1000; o sectie (s2) -> doar avibactamul, Reserve 100 %',
      J([BM('2026,null,2,null,1000'), BM('2026,"s2",null,null,1000')]),
      J([{ rows: [['J01DB04', 5, 'A']], bed: 1000, ddd: 5, p100: 0.5, j01: 5, a: 100, w: 0, r: 0 }, { rows: [['J01DD52', 0.5, 'R']], bed: 1000, ddd: 0.5, p100: 0.05, j01: 0.5, a: 0, w: 0, r: 100 }]));
    t('buildConsumMatrix: fara zile-pacient (0 sau null) DDD/100 e null („—”), nu 0; totalul DDD ramane',
      J([BM('2026,null,null,null,0'), BM('2026,null,null,null,null')].map(x => [x.bed, x.p100, x.ddd])), J([[0, null, 47.5], [0, null, 47.5]]));
  }

  // ═════════════ 1.0 G3-a: o instanta de termen (dli_) stearsa nu reinvie la regenerare (K5) ═════════════
  sec('1.0 G3-a (K5): _genInstancesForTemplate citeste gaAll; instanta stearsa ramane stearsa, numarata, pe trei cai si prin profil');
  {
    const k = appCtx({ lang: 'en' }), kr = appCtx({ lang: 'ro' });
    // magazinul in memorie, ca in core.js: dl() lasa tombstone-ul (id + campurile „_”, marca noua); pt() fara preserveMeta pune marca si scoate
    // marcajul de stergere; ga() fara cele sterse, gaAll() cu ele
    const STUB = 'var __T=0;var __cp=function(o){return JSON.parse(JSON.stringify(o))};globalThis.__DB={deadlines:{}};'
      + 'ga=async function(st){return Object.keys(__DB[st]||{}).map(function(i){return __DB[st][i]}).filter(function(r){return !r._deleted}).map(__cp)};'
      + 'gaAll=async function(st){return Object.keys(__DB[st]||{}).map(function(i){return __cp(__DB[st][i])})};'
      + 'pt=async function(st,r,pm){if(r.id===undefined)r.id="rnd_"+(++__T);if(!pm){delete r._deleted;r._modifiedAt=String(++__T).padStart(6,"0")}(__DB[st]=__DB[st]||{})[r.id]=__cp(r)};'
      + 'dl=async function(st,id){var r=__DB[st]&&__DB[st][id];if(r){var o=tombstone(r);o._deleted=true;o._modifiedAt=String(++__T).padStart(6,"0");__DB[st][id]=o}};'
      + 'logActivity=function(){};showToast=function(m){globalThis.__toast=m};render=function(){};alert=function(m){globalThis.__alert=m};A.year=2026;';
    k.$(STUB); kr.$(STUB);
    const live = (c, nm) => c.$('Object.keys(__DB.deadlines).map(function(i){return __DB.deadlines[i]}).filter(function(d){return !d._deleted&&d._parentName===' + J(nm) + '}).length');
    const T = { id: 'tW', name: 'Weekly HAI register', frequency: 'saptamanal', day_of_week: 0, recipient: 'R', status: 'neinceput', _isTemplate: true };
    await k.$('pt("deadlines",' + J(T) + ')'); const n0 = await k.$('_genInstancesForTemplate(' + J(T) + ')');
    const DID = 'dli_tW_2026-03-02';   // o luni din 2026
    const before = k.$('JSON.parse(JSON.stringify(__DB))');
    t('1.0 G5-j: instantele generate nu poarta marca de timp (pt(…, true)): o editare de pe alt calculator le bate la imbinare',
      k.$('Object.keys(__DB.deadlines).filter(function(i){return i.indexOf("dli_")===0&&__DB.deadlines[i]._modifiedAt}).length'), 0);
    await k.$('dl("deadlines",' + J(DID) + ')');
    // (1) salvarea sablonului (aceeasi functie pe care o cheama saveDeadline): instanta stearsa ramane stearsa si se numara
    const n1 = await k.$('_genInstancesForTemplate(' + J(T) + ')');
    t('(1) salvarea sablonului: 52 de instante la prima generare; dupa stergerea uneia, regenerarea nu o rescrie (0 noi, 1 pastrata stearsa)',
      J([n0, n1, k.$('_calGenLast'), k.$('__DB.deadlines[' + J(DID) + ']._deleted'), live(k, T.name)]), J([52, 0, { added: 0, keptRemoved: 1 }, true, 51]));
    // (2) alt calculator: copia lui, fara stergere; dupa sincronizare (merge pe id, marca mai noua castiga) are tombstone-ul; „Genereaza”
    k.$('globalThis.__A=JSON.parse(JSON.stringify(__DB))');
    k.$('__DB=' + J(before) + ';__T=1000');
    // 1.0 G5-j: o marca lipsa = '' ca in sync.js (locT = loc._modifiedAt||loc._createdAt||''); instantele generate n-au marca de la G5-j, iar
    // String(undefined) = 'undefined' batea tombstone-ul. Simularea imbinarii schimbata, declarat.
    k.$('Object.keys(__A.deadlines).forEach(function(i){var r=__A.deadlines[i],l=__DB.deadlines[i];if(!l||String(r._modifiedAt||"")>String(l._modifiedAt||""))__DB.deadlines[i]=r})');
    k.$('globalThis.__alert=""');
    await k.$('genRecurringDeadlines()');
    t('(2) alt calculator, dupa sincronizare: „Genereaza” nu reinvie termenul; mesajul spune ca ramane sters',
      J([k.$('__DB.deadlines[' + J(DID) + ']._deleted'), live(k, T.name), k.$('__alert')]),
      J([true, 51, '0 instances generated for 2026.\nOne deadline deleted earlier stays deleted (it is not generated again).']));
    // (3) importul unei copii (restaurarea scrie cu pt(...,true), deci tombstone-ul ramane tombstone), apoi generarea anului
    k.$('globalThis.__F=JSON.parse(JSON.stringify(__DB));__DB={deadlines:{}}');
    await k.$('(async function(){for(var i in __F.deadlines)await pt("deadlines",__F.deadlines[i],true)})()');
    k.$('_calEnsuredYears={}'); await k.$('_calEnsureInstancesForYear()');
    const n3 = await k.$('_genInstancesForTemplate(' + J(T) + ')');
    t('(3) importul copiei: tombstone-ul ramane, generarea (la pornire si la salvare) nu reinvie termenul',
      J([k.$('__DB.deadlines[' + J(DID) + ']._deleted'), n3, k.$('_calGenLast.keptRemoved'), live(k, T.name)]), J([true, 0, 1, 51]));
    // control: o instanta cu id aleator (dinainte de 0.28) stearsa nu se poate recunoaste (comportamentul vechi, declarat in comentariu)
    t('control: fara tombstone dli_ (instanta veche cu id aleator) termenul se genereaza, ca pana acum',
      J(await k.$('(async function(){__DB={deadlines:{}};await pt("deadlines",{id:"rnd_old",name:"x",_parentName:' + J(T.name) + ',due_date:"2026-03-02",frequency:"singulara"});await dl("deadlines","rnd_old");return [await _genInstancesForTemplate(' + J(T) + '),_calGenLast.keptRemoved]})()')),
      J([52, 0]));
    t('mesajele: singular / plural, ambele limbi; 0 -> gol', J([k.$('calKeptRemovedNote(1)'), k.$('calKeptRemovedNote(3)'), kr.$('calKeptRemovedNote(1)'), kr.$('calKeptRemovedNote(3)'), k.$('calKeptRemovedNote(0)')]),
      J(['One deadline deleted earlier stays deleted (it is not generated again).', '3 deadlines deleted earlier stay deleted (they are not generated again).',
        'Un termen sters inainte ramane sters (nu se genereaza din nou).', '3 termene sterse inainte raman sterse (nu se genereaza din nou).', '']));
    // profilul de tara: instanta unui sablon din profil (dlp_) stearsa, apoi profilul schimbat (sablonul actualizat si regenerat)
    // 1.2: ceasul fixat in martie 2026. calSyncProfileTemplates porneste de la ziua salvarii, deci cu ceasul real dupa 20 decembrie nu mai
    // exista nicio instanta in A.year = 2026 si testul (nu aplicatia) se oprea. c.at e sincron, iar aici se asteapta promisiuni.
    k.$('globalThis.__D0=Date;Date=class extends __D0{constructor(...a){super(...(a.length?a:[new __D0("2026-03-05T10:00:00").getTime()]))}static now(){return new __D0("2026-03-05T10:00:00").getTime()}}');
    k.$('__DB={deadlines:{}};CFG.country_profile={"meta.country":"SK",reports:[{name:"Monthly AMR report",frequency:"monthly",day:20}],_modifiedAt:"a"}');
    const o1 = await k.$('calSyncProfileTemplates()');
    const pid = k.$('profileReportId("SK","Monthly AMR report")'), inst = k.$('Object.keys(__DB.deadlines).filter(function(i){return i.indexOf("dli_")===0}).sort()');
    await k.$('dl("deadlines",' + J(inst[0]) + ')');
    k.$('CFG.country_profile.reports[0].notes="changed"');
    const o2 = await k.$('calSyncProfileTemplates()');
    t('profilul: o instanta stearsa a unui sablon din profil ramane stearsa la actualizarea sablonului; nota o numara (cheia apare doar > 0)',
      J([o1.added, 'instKeptRemoved' in o1, o2.updated, o2.instKeptRemoved, k.$('__DB.deadlines[' + J(inst[0]) + ']._deleted'), k.$('calProfileNote(' + J(o2) + ',true)'), kr.$('calProfileNote(' + J(o2) + ',false)')]),
      J([1, false, 1, 1, true, 'Calendar, reports from national regulations: 1 updated, 1 deadlines removed by the hospital (kept removed).',
        'Calendar, raportari din national regulations: 1 actualizate, 1 termene scoase de spital, pastrate sterse.']));
    k.$('Date=__D0;delete CFG.country_profile');
  }

  // ═════════════ 1.0 G3-b: S2 (reperul de deseuri din prompt), S3 („ECDC target” in Word-ul PPS), S4 (sase valori fara cititor) ═════════════
  sec('1.0 G3-b: S2, S3, S4');
  {
    const SRC = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
    const six = ['iaam.focare_per_year', 'pps.documented_indication', 'autocontrol.hand_hygiene_compliance', 'deseuri.dangerous_percent', 'audituri.avg_compliance', 'audituri.igm_compliance'];
    t('S4: cele sase valori fara cititor nu mai sunt in BENCHMARKS (fara profil si cu RO.json), nici in eu.js, nici in src/js; celelalte raman',
      J([en.$('(' + J(six) + ').filter(function(k){var p=k.split(".");return BENCHMARKS[p[0]]&&BENCHMARKS[p[0]][p[1]]})'),
        appCtx({ lang: 'en', profile: 'RO' }).$('(' + J(six) + ').filter(function(k){var p=k.split(".");return BENCHMARKS[p[0]]&&BENCHMARKS[p[0]][p[1]]})'),
        six.map(k => k.split('.')[1]).filter(k => require('fs').readdirSync(require('path').join(__dirname, '..', 'src', 'js')).filter(f => f.endsWith('.js')).concat(['country/eu.js']).some(f => SRC(f).indexOf(k) >= 0 && !(f === 'benchmarks.js' && /G3-b \(S4/.test(SRC(f)) && SRC(f).split(k).length === 2) && !(f === 'country/eu.js' && SRC(f).split(k).length === 2))),
        en.$('[!!bmVal("pps","hai_prevalence"),!!bmVal("audituri","hand_hygiene_target"),!!bmVal("activity","occupancy_high")]')]),
      J([[], [], [], [true, true, true]]));
    t('S2: promptul AI al deseurilor nu mai are reperul „~0,5–1,5 kg/zi-pacient”, in nicio limba; FOCUS ramane',
      J(['en', 'ro'].map(L => { const c = L === 'en' ? en : ro; const pr = c.$('buildAIPrompt("deseuri",{deseuri:[],sections:[]})'); return [/0[.,]5-1[.,]5|BENCHMARKS:|REPERE:/.test(pr), /FOCUS:/.test(pr)]; })),
      J([[false, true], [false, true]]));
    t('S3: Word-ul PPS spune „application target” / „tinta aplicatiei” la indicatia documentata, nu „ECDC target” / „tinta ECDC”',
      J([/'[^'\n]*(ECDC target|[Tt]inta ECDC)[^'\n]*'/.test(SRC('pps.js')), (SRC('pps.js').match(/application target ≥80 %|Application target: ≥80 %|tinta aplicatiei ≥80 %|Tinta aplicatiei: ≥80 %/g) || []).length]), J([false, 4]));
  }

  // ═════════════ 1.0 G3-c: „I” la clasificarea MDR / XDR (M1 / C12, D-I1–D-I5; INVESTIGATIE_1.0.md §5) ═════════════
  sec('1.0 G3-c: „I” la MDR / XDR dupa standardul laboratorului; PDR pe R sau I; markerii si DTR neschimbati; cheia de profil; registrul');
  {
    const x = appCtx({ lang: 'en' });
    const PAE = '[["Piperacilina-tazobactam","I"],["Ceftazidima","I"],["Cefepima","I"],["Aztreonam","I"],["Imipenem","I"],["Ciprofloxacina","I"],["Levofloxacina","I"],["Meropenem","S"],["Amikacina","S"],["Tobramicina","S"],["Colistina","S"]].map(function(x){return {antibiotic:x[0],sir:x[1]}})';
    const cls = (pre, list, org) => x.$('(function(){' + pre + 'var c=xdrClassify(' + J(org[0]) + ',' + list + ',true,' + J(org[1]) + ');CFG.ast_standard=undefined;delete CFG.country_profile;return [c.clasa,c.pdrUE2028]})()');
    const P = ['PSEUDOMONAS', 'Pseudomonas aeruginosa'];
    t('§5.4: P. aeruginosa salbatic raportat EUCAST („I” la 7 agenti, S la meropenem, aminoglicozide, colistina): non_MDR (pana la 1.0 XDR, raportat la un singur caz)', J(cls('', PAE, P)), J(['non_MDR', false]));
    t('§5.4: acelasi izolat cu CLSI („I” = intermediar): XDR, ca pana la 1.0', J(cls('CFG.ast_standard="CLSI";', PAE, P)), J(['XDR', false]));
    t('D-I1: profilul methods.amrClassI=nonsusceptible cu EUCAST: XDR („I” mereu nesensibil); =standard: non_MDR',
      J([cls('CFG.country_profile={"methods.amrClassI":"nonsusceptible"};', PAE, P), cls('CFG.country_profile={"methods.amrClassI":"standard"};', PAE, P)]), J([['XDR', false], ['non_MDR', false]]));
    const NARROW = '[["Piperacilina-tazobactam","I"],["Ceftazidima","I"],["Ciprofloxacina","I"]].map(function(x){return {antibiotic:x[0],sir:x[1]}})';
    t('D-I3: „I” la tot, panel ingust: non_MDR, cu „posibil PDR” (litera regulamentului; nota de metoda spune limita)', J(cls('', NARROW, P)), J(['non_MDR', true]));
    // D-I2: clasa PDR pe R sau I — un izolat R sau I la toate categoriile, cu acoperire: PDR atat cu EUCAST, cat si cu CLSI
    const ALL = 'XDR_CAT.PSEUDOMONAS.map(function(c,i){return {antibiotic:c[1][0],sir:i%2?"I":"R"}})';
    t('D-I2: clasa „suspiciune PDR” ramane pe R sau I: R / I alternativ in toate categoriile -> PDR cu EUCAST si cu CLSI', J([cls('', ALL, P)[0], cls('CFG.ast_standard="CLSI";', ALL, P)[0]]), J(['PDR', 'PDR']));
    t('markerii dedusi si DTR pastreaza R sau I (nesensibilClasif): „I” e nesensibil oricare ar fi standardul', J(x.$('[nesensibilClasif("I"),(function(){CFG.ast_standard="EUCAST";var r=nesensibilClasif("I");delete CFG.ast_standard;return r})()]')), J([true, true]));
    t('regula: amrICounts() — EUCAST false, CLSI true, profil nonsusceptible true; amrNsShort in ambele limbi',
      J(x.$('(function(){var r=[amrICounts()];CFG.ast_standard="CLSI";r.push(amrICounts(),amrNsShort(true),amrNsShort(false));delete CFG.ast_standard;CFG.country_profile={"methods.amrClassI":"nonsusceptible"};r.push(amrICounts());delete CFG.country_profile;r.push(amrNsShort(true));return r})()')),
      J([false, true, 'R or “I”', 'R sau „I”', true, 'R']));
    t('sugestia MDR din fisa IAAM urmeaza clasificarea: E. coli R la C3G si aminoglicozide, „I” la ciprofloxacina — 2 categorii nesensibile cu EUCAST, 3 cu CLSI',
      J(x.$('(function(){var g={code:"ESCCOL",name:"Escherichia coli",susceptibility:[{atb_code:"J01DD04",result:"R"},{atb_code:"J01GB03",result:"R"},{atb_code:"J01MA02",result:"I"}]};var a=mdrSuggest(g);CFG.ast_standard="CLSI";var b=mdrSuggest(g);delete CFG.ast_standard;return [a&&a.categoriiR,b&&b.categoriiR]})()')),
      J([2, 3]));
    t('D-I4: registrul — clasa salvata alta decat cea de acum -> marcajul; aceeasi clasa, fara iso_key sau fara rulare -> nimic',
      J(x.$('(function(){var d={rezultate:[{iso_key:"k1",clasificare:{clasa:"non_MDR"}},{iso_key:"k2",clasificare:{clasa:"XDR"}}]};return [xdrAlertClassNow({iso_key:"k1",clasa:"XDR"},d),xdrAlertClassNow({iso_key:"k2",clasa:"XDR"},d),xdrAlertClassNow({clasa:"XDR"},d),xdrAlertClassNow({iso_key:"k1",clasa:"XDR"},null)]})()')),
      J(['non_MDR', null, null, null]));
    {
      const RM = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'raport_micro.js'), 'utf8');
      t('raportul microbiologic, sectiunea MDR: „cel putin MDR” spune „nesensibil” din regula (amrNsShort), nu „rezistent sau intermediar” (verificarea G3, Fable)',
        J([/resistant or intermediate|rezistent sau intermediar/.test(RM.split('\n').filter(l => /cel putin MDR|at least MDR/.test(l)).join('\n')), (RM.match(/amrNsShort\((true|false)\)/g) || []).length]), J([false, 2]));
    }
    t('D-I1: cheia de profil — eu.js „standard”, RO.json „standard”, schema enum (standard / nonsusceptible), o valoare straina e refuzata',
      J([x.$('COUNTRY.methods.amrClassI'), require('../profiles/RO.json').profile['methods.amrClassI'],
        x.$('profileValidate({"meta.country":"XX","methods.amrClassI":"nonsusceptible"},true).ok'), x.$('profileValidate({"meta.country":"XX","methods.amrClassI":"intermediate"},true).ok')]),
      J(['standard', 'standard', true, false]));
  }

  // ═════════════ 1.0 G3-e: perioada maxima de incubatie pe focar (planul §8, aprobat cu completarile userului) ═════════════
  sec('1.0 G3-e: focIncubationState / focIncubationText (focare.js), campul la salvare');
  {
    const f = appCtx({ lang: 'en' }), fr = appCtx({ lang: 'ro' });
    const CS = J([{ id: 'c1', date_confirmed: '2026-03-20' }, { id: 'c2', date_confirmed: '2026-03-24' }, { id: 'c3', date_confirmed: '2026-03-28', classification: 'infirmat' }, { id: 'c4' }]);
    const st = (foc, azi) => f.$('(function(){var s=focIncubationState(' + J(foc) + ',' + CS + ',' + J(azi) + ');return s&&[s.days,s.last,s.ref,s.closed,s.inc,s.threshold,s.reached]})()');
    const O = (o) => Object.assign({ status: 'confirmat', case_ids: ['c1', 'c2', 'c3', 'c4'] }, o);
    t('ultimul caz = cel mai recent neinfirmat (c3 infirmat ignorat, c4 fara data); la limita: prag - 1 neatins, prag atins (inc 2 -> prag 4)',
      J([st(O({ incubation_max_days: 2 }), '2026-03-27'), st(O({ incubation_max_days: 2 }), '2026-03-28')]),
      J([[3, '2026-03-24', '2026-03-27', false, 2, 4, false], [4, '2026-03-24', '2026-03-28', false, 2, 4, true]]));
    t('peste schimbarea orei (29.03 si 25.10.2026, Europe/Bucharest): zile intregi, nu 23 / 25 h',
      J([st(O({ incubation_max_days: 7 }), '2026-03-31')[0], f.$('focIncubationState({status:"confirmat",case_ids:["x"]},[{id:"x",date_confirmed:"2026-10-20"}],"2026-10-27").days')]), J([7, 7]));
    t('focar inchis cu data de inchidere: referinta = data inchiderii („la inchidere”), nu azi',
      J(st(O({ status: 'inchis', date_stop: '2026-03-29', incubation_max_days: 2 }), '2026-11-30')), J([5, '2026-03-24', '2026-03-29', true, 2, 4, true]));
    t('(a) focar inchis fara data de inchidere: zilele nu se numara, doar ultimul caz',
      J(st(O({ status: 'inchis', date_stop: '', incubation_max_days: 2 }), '2026-11-30')), J([null, '2026-03-24', null, true, 2, 4, null]));
    t('camp gol sau invalid (0, 366, text) -> inc / prag / atins null; fara cazuri datate -> null',
      J([st(O({}), '2026-04-01').slice(4), st(O({ incubation_max_days: 0 }), '2026-04-01')[4], st(O({ incubation_max_days: 366 }), '2026-04-01')[4], st(O({ incubation_max_days: 'x' }), '2026-04-01')[4],
        f.$('focIncubationState({status:"confirmat",case_ids:["c4"]},' + CS + ',"2026-04-01")'), f.$('focIncubationState({status:"confirmat",case_ids:[]},' + CS + ')')]),
      J([[null, null, null], null, null, null, null, null]));
    const tx = (c, foc, azi) => c.$('focIncubationText(focIncubationState(' + J(foc) + ',' + CS + ',' + J(azi) + '),CFG.lang==="en")');
    t('fraza, ambele limbi: cu camp (atins / neatins), fara camp, la inchidere, inchis fara data; „1 zi” la singular',
      J([tx(f, O({ incubation_max_days: 2 }), '2026-03-28'), tx(fr, O({ incubation_max_days: 2 }), '2026-03-25'), tx(f, O({}), '2026-03-25'),
        tx(fr, O({ status: 'inchis', date_stop: '2026-03-29', incubation_max_days: 2 }), '2026-11-30'), tx(f, O({ status: 'inchis', date_stop: '' }), '2026-11-30')]),
      J(['4 days since the last case (24.03.2026); two maximum incubation periods = 4 days — reached.',
        '1 zi de la ultimul caz (24.03.2026); doua perioade maxime de incubatie = 4 zile — neatins.',
        '1 day since the last case (24.03.2026). An outbreak can be closed after two maximum incubation periods of the agent without a new case; the period is not filled in.',
        'La inchidere: 5 zile de la ultimul caz (24.03.2026); doua perioade maxime de incubatie = 4 zile — atins.',
        'Last case: 24.03.2026. The outbreak is closed without a closure date, so the days are not counted.']));
    const SRCF = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'focare.js'), 'utf8');
    const sf = (SRCF.match(/async function saveFocar\(id\)\{[\s\S]*?\n\}/) || [''])[0];
    t('salvarea: campul citit inainte de primul await, intreg 1–365 sau gol (null), altfel mesajul; niciun „14” ramas in focare.js',
      J([sf.indexOf("v('f-foc-inc')") > 0 && sf.indexOf("v('f-foc-inc')") < sf.indexOf('await '), /Number\.isInteger\(_incN\)&&_incN>=1&&_incN<=365/.test(sf), /rec\.incubation_max_days=null/.test(sf),
        /lastCaseDays>=14|14 zile|14 days/.test(SRCF), f.$('_M("Perioada maxima de incubatie se scrie in zile intregi, de la 1 la 365 (rotunjit in sus), sau se lasa goala.")')]),
      J([true, true, true, false, 'The maximum incubation period is written in whole days, from 1 to 365 (rounded up), or left empty.']));
    t('demo-ul englezesc: norovirus 2 zile, Klebsiella OXA-48 si rotavirus gol; demo-ul romanesc fara camp (nu se regenereaza)',
      J([require('./demo_data_en.json').outbreaks.map(o => [o.id, o.incubation_max_days]), require('./demo_data.json').outbreaks.some(o => 'incubation_max_days' in o)]),
      J([[['foc_demo_2025_rota', null], ['foc_demo_2026_noro', 2], ['foc_demo_2026_kpn', null]], false]));
  }

  // ═════════════ 1.0 G3 N2 (ii): rata si comparatia IAAM pe lunile cu zile-pacient (INVESTIGATIE §9, §9.1) ═════════════
  sec('1.0 G3 N2 (ii): haPeriod, haMonthsLabel, haInMonths, haOutsideNote; aceleasi cifre in collectAllData, analiza, Statistici, obiective');
  {
    const n2 = appCtx({ lang: 'en' }), n2r = appCtx({ lang: 'ro' });
    // zile-pacient: 2026 introduse pe lunile date (null = neintrodusa), 2025 pe toate; un 0 scris conteaza ca introdus
    const HA = (y, per) => ({ id: 'ha_' + y, year: y, months: Array.from({ length: 12 }, (_, i) => ({ omzile: per(i + 1) })) });
    const cases = (y, perMonth) => { const a = []; Object.keys(perMonth).forEach(m => { for (let k = 0; k < perMonth[m]; k++)a.push({ id: 'c' + y + '_' + m + '_' + k, year: y, month: +m }) }); return a; };
    const mk = (c, omz26, ia26, ia25) => c.$('(function(D){globalThis.__N2=D;ga=async function(s){return JSON.parse(JSON.stringify(D[s]||[]))}})(' + J({
      iaam: cases(2026, ia26).concat(cases(2025, ia25)).concat([{ id: 'inf', year: 2026, month: 2, classification: 'infirmat' }]),
      hospital_activity: [HA(2026, omz26), HA(2025, () => 5000)], autocontrol: [], deseuri: [], biocide: [], audits: [], trainings: [], atb_consum: [], outbreaks: [], objectives: [], pps: [] }) + ')');
    const at = async (c, expr, iso) => { c.$('(function(f){Date=class extends __RealDate{constructor(...a){super(...(a.length?a:[f]))}static now(){return f}}})(' + new Date(iso || '2026-11-15T12:00:00').getTime() + ')');
      try { return await c.$(expr); } finally { c.$('Date=__RealDate'); } };
    const ia26 = { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 8: 5, 9: 5, 10: 4, 11: 3 }, ia25 = { 1: 4, 2: 4, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4, 9: 5, 10: 7, 11: 7 };
    // ian–sep introduse (exemplul 2 din §9: 38 de cazuri pe ian–sep, 7 in oct–nov; anul trecut 37 pe ian–sep)
    mk(n2, m => m <= 9 ? 5000 : null, ia26, ia25);
    const hp = await at(n2, 'haPeriod(2026,1,12)');
    t('haPeriod: lunile introduse pana la luna de azi (noiembrie), cele lipsa, eticheta, capatul', J([hp.months, hp.missing, hp.none, hp.label, hp.end]), J([[1, 2, 3, 4, 5, 6, 7, 8, 9], [10, 11], false, 'Jan–Sep', 9]));
    const cd = await at(n2, 'collectAllData(2026)');
    t('§9 exemplul 2: totalul anului ramane 45 (fara infirmat); rata pe 38 (ian–sep); comparatia cu 37 (ian–sep 2025); 7 cazuri in afara, spuse',
      J([n2.$('iaamRateCases(' + J(cd.ia) + ').length'), n2.$('iaamRateCases(' + J(cd.iaR) + ').length'), cd.pIaP.length, cd.iaPer, cd.iaOut.n, cd.iaOut.missing]), J([45, 38, 37, 'Jan–Sep', 7, [10, 11]]));
    n2.$('A.year=2026');   // 1.2: anul analizei nu mai vine din ziua rularii (suita pica din ianuarie 2027)
    const an = await at(n2, '(async function(){var d=await collectAllData(2026);return runAllAnalysis(d).iaam.narrative.join(" ")})()');
    // 1.0 G5-f: comparatia spune lunile si motivul (punctul 2 Fable) si singularul („1 case”); asteptare schimbata, declarat
    t('analiza IAAM: totalul 45, rata 0.84 pe Jan–Sep (38 de cazuri), comparatia Jan–Sep 2025 (37), fraza celor 7 cazuri; nu „45 / 45 000”',
      J([/identified and reported/.test(an) && / 45 healthcare-associated/.test(an), an.indexOf('0.84‰ (cases/1000 patient-days) on Jan–Sep (38 cases, the months with patient-days)') > 0,
        an.indexOf('Compared with Jan–Sep 2025 (the months of 2026 with patient-days; 37 cases), there is an increase of 1 case (+3%).') > 0, an.indexOf('7 cases in Oct–Nov 2026 are not in the rate or the comparison: patient-days are not entered for those months yet.') > 0, /1\.00‰/.test(an)]),
      J([true, true, true, true, false]));
    // 1.0 G5-f (corectie): un trimestru cu toate lunile introduse (Jul–Sep) pastreaza „aceeasi perioada a anului anterior”; varianta cu lunile doar
    // cand chiar lipsesc luni fara zile-pacient (haP.missing)
    const anQ = await at(n2, '(async function(){var d=await collectAllData(2026,{m1:7,m2:9});return runAllAnalysis(d).iaam.narrative.join(" ")})()');
    t('analiza IAAM pe T3 (iul–sep, toate lunile cu zile-pacient): „Compared with the same period of the previous year (Jul–Sep 2025: …”, fara „the months of 2026 with patient-days”',
      J([anQ.indexOf('Compared with the same period of the previous year (Jul–Sep 2025') >= 0, anQ.indexOf('with patient-days;') >= 0]), J([true, false]));
    const st = await at(n2, '(async function(){var o=await computeOMSIndicators(2026,await ga("iaam"));return [o.anual.cazuri,o.anual.cazuriRata,+o.anual.rata1000ZilePacient.toFixed(4),o.anual.perRata,o.anual.haNote]})()');
    t('Statistici (computeOMSIndicators): cazuri 45, rata pe 38 / 45 000 zile-pacient = 0,84 (rotunjita de rate1000), eticheta si aceeasi fraza', J(st),
      J([45, 38, 0.84, 'Jan–Sep', '7 cases in Oct–Nov 2026 are not in the rate or the comparison: patient-days are not entered for those months yet.']));
    const ob = await at(n2, '(async function(){var k=CFG.ipc_categories;CFG.ipc_categories=[{id:"kia",source_module:"iaam",name_ro:"IAAM",name_en:"HAI"}];try{return await _calcAutoValue({ipc_category_id:"kia",title_ro:"Rata IAAM la 1000 zile-pacient"},2026)}finally{CFG.ipc_categories=k}})()');
    t('obiectivul pe rata IAAM: aceeasi rata ca Statistici (38 / 45 000 zile-pacient)', J(ob), J(0.84));
    const dk = JSON.parse(await at(n2, '(async function(){CFG.lang="en";var S=await dashSitData(2026),R=await dashSitRows(S,true);return JSON.stringify({r:R[0],n:S.cur.length,m:S.prev.length,ibm:S.ibm,h:dashSitStory(S,R,true)})})()'));
    t('dashboard „Situatia”: rata pe 38 / 45 000 zile-pacient = 0,84, anul trecut 37 / 45 000 = 0,82 pe aceleasi luni; octombrie si noiembrie au cazuri, deci raman pe grafic, decembrie nu',
      J([dk.n, dk.m, +dk.r.v.toFixed(2), +dk.r.p.toFixed(2), dk.r.per, dk.ibm]), J([38, 37, 0.84, 0.82, 'Jan–Sep', [4, 4, 4, 4, 4, 4, 4, 5, 5, 4, 3, null]]));
    t('povestea „Situatiei”: titlul spune perioada, cazurile cu anul trecut, fraza celor 7 cazuri din afara ratei; cel mult cinci propozitii', J([/Jan–Sep 2026: /.test(dk.h), /<b>38 cases<\/b> of HAI recorded \(37 last year\)/.test(dk.h), dk.h.indexOf('7 cases in Oct–Nov 2026 are not in the rate') > 0, (dk.h.match(/<p/g) || []).length <= 5]), J([true, true, true, true]));
    // o luna lipsa la mijloc (martie fara zile-pacient): in afara si spusa, in ambii ani
    mk(n2, m => (m <= 9 && m !== 3) ? 5000 : null, ia26, ia25);
    const cm = await at(n2, 'collectAllData(2026)');
    t('luna lipsa la mijloc (martie): iese din rata si din comparatie, in ambii ani; eticheta „Jan–Feb, Apr–Sep”; martie e printre cele spuse',
      J([n2.$('iaamRateCases(' + J(cm.iaR) + ').length'), cm.pIaP.length, cm.iaPer, cm.iaOut.n, cm.iaOut.missing]), J([34, 33, 'Jan–Feb, Apr–Sep', 11, [3, 10, 11]]));
    // 0 scris = introdus; fara nicio luna introdusa = ca pana la 1.0 (none)
    mk(n2, m => m <= 9 ? (m === 5 ? 0 : 5000) : null, ia26, ia25);
    t('un 0 scris e luna introdusa (mai ramane in M)', J((await at(n2, 'haPeriod(2026,1,12)')).months.length), '9');
    mk(n2, () => null, ia26, ia25);
    const hn = await at(n2, 'haPeriod(2026,1,12)'), cn = await at(n2, 'collectAllData(2026)');
    t('fara nicio luna introdusa: none, lunile 1..luna de azi (ca pana la 1.0), fara fraza; comparatia ian–nov ca inainte',
      J([hn.none, hn.months.length, hn.missing, n2.$('iaamRateCases(' + J(cn.iaR) + ').length'), cn.iaOut.n, cn.pIaP.length]), J([true, 11, [], 45, 0, 51]));
    // an incheiat cu toate lunile: fara eticheta (iaPer ''), ca pana acum; anul de azi in ianuarie
    mk(n2, () => 5000, ia26, ia25);
    t('an incheiat cu toate lunile introduse: iaPer gol (textul de pana acum), iaR = totalul', J(await at(n2, '(async function(){var d=await collectAllData(2025);return [d.iaPer,iaamRateCases(d.iaR).length,d.iaOut.n]})()', '2026-11-15T12:00:00')), J(['', 51, 0]));
    t('anul de azi in ianuarie, ianuarie introdus: M = [1], eticheta „Jan”', J(await at(n2, '(async function(){var h=await haPeriod(2026,1,12);return [h.months,h.label]})()', '2026-01-10T12:00:00')), J([[1], 'Jan']));
    t('haMonthsLabel / haInMonths / haOutsideNote: intervale, cazul fara luna ramane, singular / plural, ambele limbi; 0 -> gol',
      J([n2.$('haMonthsLabel([1,2,4,5,6,9])'), n2.$('haInMonths([{month:3},{month:4},{}],[4]).length'), n2.$('haOutsideNote(1,[10],2026,true)'), n2r.$('haOutsideNote(3,[10,11],2026,false)'), n2.$('haOutsideNote(0,[10],2026,true)')]),
      J(['Jan–Feb, Apr–Jun, Sep', 2, '1 case in Oct 2026 is not in the rate or the comparison: patient-days are not entered for that month yet.',
        '3 cazuri din oct–nov 2026 nu intra in rata si in comparatie: zilele-pacient nu sunt introduse inca pentru acele luni.', '']));
  }

  // ═════════════ 1.0 G3-d: AWaRe 2025 (planul §6.1–6.2, aprobat cu calea necunoscuta in afara procentelor) ═════════════
  sec('1.0 G3-d: clasele din lista OMS 2025, clasa dupa cale (awRoute), calea necunoscuta in afara procentelor, tintele scoase');
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' });
    // ref/ nu e in instantaneul public (0.44, D4): acolo comparatia cu lista OMS e SARITA, tiparita, nenumarata; restul testelor ruleaza
    const _refF = require('path').join(__dirname, 'eu-tools', 'ref', 'aware_2025.json'), _hasRef = require('fs').existsSync(_refF);
    if (!_hasRef) lines.push('SARIT  1.0 G3-d: comparatia cu lista OMS 2025 (dev-tools/eu-tools/ref/ nu e in instantaneul public)');
    const REF = _hasRef ? require(_refF) : { rows: [] }, M = { A: 'Access', W: 'Watch', R: 'Reserve' };
    const who = {}; REF.rows.forEach(r => { (who[r.atc] = who[r.atc] || []).push(r) });
    const app = a.$('ATB_LIST.reduce(function(x,g){return x.concat(g.items.map(function(i){return [i.a,i.aw,i.awRoute||null]}))},[])');
    const bad = [], seen = { same: 0, route: 0, none: 0 };
    app.forEach(([c, aw, ar2]) => { const w = who[c];
      if (!w) { if (aw !== 'X') bad.push(c + ' fara rand OMS, dar ' + aw); else seen.none++; return; }
      const cats = [...new Set(w.map(x => x.category))];
      if (cats.length > 1) { const iv = (w.find(x => /_IV$/.test(x.name)) || {}).category, po = (w.find(x => /_oral$/.test(x.name)) || {}).category;
        if (!ar2 || M[ar2.P] !== iv || M[ar2.O] !== po) bad.push(c + ' dupa cale: ' + J(ar2) + ' fata de IV ' + iv + ' / oral ' + po); else seen.route++; return; }
      if (M[aw] !== cats[0]) bad.push(c + ': aplicatia ' + aw + ', OMS ' + cats[0]); else seen.same++; });
    if (_hasRef) t('(1.0 D6: + P01AB01 metronidazol oral, Access — asteptarea 77 -> 78, declarat) fiecare din cele 100 de coduri din ATB_LIST, fata de lista OMS 2025 (ref/aware_2025.json, 268 de randuri): 77 aceeasi clasa, 2 dupa cale, 20 fara rand OMS = X',
      J([REF.rows.length, bad, seen]), J([268, [], { same: 78, route: 2, none: 20 }]));
    t('atbAWaRe: fosfomicina / minociclina dupa cale (IV / IM / P -> Reserve, PO / O -> Watch, necunoscuta -> U); fara cale data, clasa de afisare; alt cod nu depinde de cale',
      J(a.$('[atbAWaRe("J01XX01",undefined,"IV"),atbAWaRe("J01XX01",undefined,"IM"),atbAWaRe("J01XX01",undefined,"P"),atbAWaRe("J01XX01",undefined,"PO"),atbAWaRe("J01XX01",undefined,"O"),atbAWaRe("J01XX01",undefined,""),atbAWaRe("J01XX01",undefined,"INH"),atbAWaRe("J01AA08",undefined,"PO"),atbAWaRe("J01XX01"),atbAWaRe("J01CR02",undefined,"")]')),
      J(['R', 'R', 'R', 'W', 'W', 'U', 'U', 'W', 'R', 'A']));
    // consum sintetic: cefazolina 45 g (15 DDD, A; 1.0 D1: era amox-clav); fosfomicina IV 16 g (2 DDD, R), orala 24 g, fara cale 8 g
    // 1.0 G3-d (b1): asteptarile schimbate, declarat — orala pe DDD-ul oral (3 g): 24 g = 8 DDD (pana la b1: 3); fara cale: DDD necalculabil (null),
    // gramele (8) in unkDoseG, in afara totalului si a procentelor (pana la b1: 1 DDD in unkRouteDDD)
    const C = J([{ year: 2026, month: 1, atc: 'J01DB04', quantity_g: 45, route: 'PO' }, { year: 2026, month: 1, atc: 'J01XX01', quantity_g: 16, route: 'IV' },
      { year: 2026, month: 2, atc: 'J01XX01', quantity_g: 24, route: 'PO' }, { year: 2026, month: 3, atc: 'J01XX01', quantity_g: 8, route: '' }]);
    const mx = a.$('(function(){var m=buildConsumMatrix(' + C + ',2026,null,null,null,1000);var t=m.totals,f=function(x){return x===null?null:+x.toFixed(4)};return {rows:m.rows.map(function(r){return [r.name,r.aw,f(r.totalDDD)]}),j01:f(t.j01DDD),unk:f(t.unkRouteDDD),g:t.unkDoseG,a:f(t.pctAccess),w:f(t.pctWatch),r:f(t.pctReserve),tot:f(t.totalDDD)}})()');
    t('buildConsumMatrix: fosfomicina pe trei randuri (IV R, oral W, cale necunoscuta U); oral 24 g = 8 DDD (3 g, b1); fara cale DDD null, 8 g numarate; numitorul J01 25; procentele se aduna la 100',
      J(mx), J({ rows: [['Cefazolin', 'A', 15], ['Fosfomycin (oral)', 'W', 8], ['Fosfomycin (IV)', 'R', 2], ['Fosfomycin (route unknown)', 'U', null]], j01: 25, unk: 0, g: 8, a: 60, w: 32, r: 8, tot: 25 }));
    // 1.0 G5 (2b Fable): dupa b1 doar minociclina are DDD fara cale; asteptare schimbata, declarat
    t('randul „fara cale cunoscuta”, ambele limbi; 0 -> gol', J([a.$('awareUnknownNote(1,true)'), ar.$('awareUnknownNote(2.5,false)'), a.$('awareUnknownNote(0,true)')]),
      J(['1.0 DDD of minocycline without a known route of administration are not in the AWaRe percentages: the WHO AWaRe 2025 list classifies it by route (IV Reserve, oral Watch).',
        '2,5 DDD de minociclina fara calea de administrare cunoscuta nu intra in procentele AWaRe: lista OMS AWaRe 2025 o clasifica dupa cale (IV Reserve, oral Watch).', '']));
    t('_awareRec: calea inregistrarii; o inregistrare fara `route` e cale necunoscuta la codurile dupa cale', J(a.$('[_awareRec({atc:"J01XX01",route:"PO"}),_awareRec({atc:"J01XX01"}),_awareRec({atc:"J01DB04"})]')), J(['W', 'U', 'A']));
    const SRC = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
    t('importul de consum: la codurile cu awRoute calea lipsa ramane goala (nu „IV”); tintele Watch / Reserve scoase (BENCHMARKS, PROFILE_BM_KEYS, panourile)',
      J([/route:rawRoute\|\|\(\(\(_atbItem\(matchedAtc\)\|\|\{\}\)\.awRoute\|\|\(_atbItem\(matchedAtc\)\|\|\{\}\)\.dddRoute\)\?'':'IV'\)/.test(SRC('consum_atb.js')), a.$('!!(BENCHMARKS.atb.aware_watch||BENCHMARKS.atb.aware_reserve)'),
        a.$('PROFILE_BM_KEYS.filter(function(k){return /aware_(watch|reserve)/.test(k)}).length'), /aware_watch|aware_reserve/.test(SRC('consum_atb.js') + SRC('rapoarte.js'))]), J([true, false, 0, false]));
  }

  // ═════════════ 1.0 G5-a: autocontrolul in engleza (Ward, Compliance) si importul CSV (luna din data, probele din alti ani) ═════════════
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' });
    const SRC = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
    t('acCsvMonth: coloana „Luna” 1-12 castiga; goala sau in afara 1-12 -> luna din data; fara data -> 0 (proba pe luna 1, ca pana la 1.0)',
      J(a.$('[acCsvMonth("7","2026-03-05"),acCsvMonth("","2026-03-05"),acCsvMonth("13","2026-11-30"),acCsvMonth("0","2026-01-31"),acCsvMonth("",""),acCsvMonth("",null),acCsvMonth("x","05.03.2026")]')),
      J([7, 3, 11, 1, 0, 0, 0]));
    t('impAutoCSV citeste luna prin acCsvMonth, dupa data (parseDateISO), si numara probele pe an (Map)',
      J([/const mo=acCsvMonth\(get\(ci\.mo\),_dIso\)/.test(SRC('autocontrol.js')), /otherYears=new Map\(\)/.test(SRC('autocontrol.js')), /otherYears\.size\?/.test(SRC('autocontrol.js'))]), J([true, true, false]));
    const M = '(function(){var m=new Map();m.set(2025,2);m.set(2024,3);return m})()';
    t('mesajul „alti ani” numara probele (5), nu anii (2); anii sortati; fara alti ani -> gol; ambele limbi, textul romanesc neschimbat',
      J([a.$('acCsvOtherYearsText(' + M + ',true)'), ar.$('acCsvOtherYearsText(' + M + ',false)'), a.$('acCsvOtherYearsText(new Map(),true)')]),
      J(['\n\nNote: 5 samples belong to other years (2024, 2025). Change the year in the top bar to see them.',
        '\n\nAtentie: 5 probe apartin altor ani (2024, 2025). Schimba anul din bara de sus ca sa le vezi.', '']));
    const acorn = require(require.resolve('acorn', { paths: [require('path').join(__dirname, 'eu-tools'), __dirname] }));
    const lit = f => { const out = []; for (const tk of acorn.tokenizer(SRC(f), { ecmaVersion: 'latest' })) { if (tk.type === acorn.tokTypes.string) out.push(tk.value); else if (tk.type === acorn.tokTypes.template) out.push(tk.value); } return out; };
    // textul vizibil (fara etichetele HTML), oricare majuscula; `section` singur e cheia de sortare (cod), nu text
    const en = ['autocontrol.js', 'atp.js', 'uvcheck.js'].map(f => lit(f).filter(x => x !== 'section' && /\bsections?\b/i.test(x.replace(/<[^>]*>/g, ' '))));
    // Probe 2026-12-13 (P3): cardul „Compliance” a iesit (povestea il inlocuieste); in engleza titlul povestii spune „Sample compliance”
    t('autocontrol, ATP / proteine si UV: niciun text englezesc „section(s)” ramas (ward), povestea spune „Sample compliance”, nu „Conformity”',
      J([en, /'Conformity'/.test(SRC('autocontrol.js')), /'Sample compliance'/.test(SRC('autocontrol.js'))]), J([[[], [], []], false, true]));
  }

  // ═════════════ 1.0 G5-b: „Linen and laundry” (samanta, demo) si demo-ul englezesc pe IR 1.3 (T4) ═════════════
  {
    const fs = require('fs'), P = require('path'), SRC = f => fs.readFileSync(P.join(__dirname, '..', 'src', 'js', f), 'utf8');
    const cfg = SRC('config.js'), dem = fs.readFileSync(P.join(__dirname, 'demo', 'objectives.js'), 'utf8');
    t('categoria de audit circuit_lenjerie: in engleza „Linen and laundry” in cele doua seminte (config.js) si in demo; numele romanesc „Circuit lenjerie” neschimbat',
      J([(cfg.match(/Linen and laundry/g) || []).length, /Linen circuit'/.test(cfg + dem), /name_ro:'Circuit lenjerie',name_en:'Linen and laundry'/.test(dem), (cfg.match(/'Circuit lenjerie'/g) || []).length]), J([2, false, true, 2]));
    const D = JSON.parse(fs.readFileSync(P.join(__dirname, 'demo_data_en.json'), 'utf8')), irs = [];
    (D.stores || D).pps && ((D.stores || D).pps).forEach(r => { if (r && r.ir) irs.push(r.ir) });
    const hais = [].concat(...irs.map(ir => ir.hais || []));
    const DEV = /^(PN|BSI|NEO-LCBI|NEO-CNSB|UTI)/;
    t('demo_data_en.json: niciun HAI cu haiId / currentWardCode (deprecated in IR 1.3); relevantDevice Y / N la PN, BSI, UTI, NA in rest; associatedCurrentWard Y; vasopressor prezent',
      J([irs.length > 0, hais.length, hais.filter(h => 'haiId' in h || 'currentWardCode' in h).length,
        hais.filter(h => DEV.test(h.site) ? ['Y', 'N'].indexOf(h.relevantDevice) < 0 : h.relevantDevice !== 'NA').length,
        hais.filter(h => h.associatedCurrentWard !== 'Y' || !('vasopressor' in h)).length]), J([true, 9, 0, 0, 0]));
  }

  // ═════════════ 1.0 G3-d (F1, F2; verificarea Fable, 1.12.2026): pagina pentru site ca pagina Consum; „U” nu ajunge pe ecran / in Word ═════════════
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' });
    const fs = require('fs'), P = require('path'), SRC = f => fs.readFileSync(P.join(__dirname, '..', 'src', 'js', f), 'utf8');
    // cefazolina 45 g (15 DDD, A; 1.0 D1: era amox-clav); fosfomicina orala 24 g (8 DDD, W — 3 g din 1.0 G3-d b1; pana atunci 3), IV 16 g (2 DDD, R), fara cale 8 g (DDD necalculabil,
    // 8 g spuse, in afara); minociclina orala 0,4 g (2 DDD, W). Asteptarile schimbate la b1, declarat.
    const C = J([{ year: 2026, month: 1, atc: 'J01DB04', quantity_g: 45, route: 'PO' }, { year: 2026, month: 1, atc: 'J01XX01', quantity_g: 24, route: 'PO' },
      { year: 2026, month: 2, atc: 'J01XX01', quantity_g: 16, route: 'IV' }, { year: 2026, month: 3, atc: 'J01XX01', quantity_g: 8, route: '' },
      { year: 2026, month: 3, atc: 'J01AA08', quantity_g: 0.4, route: 'PO' }, { year: 2025, month: 3, atc: 'J01XX01', quantity_g: 80, route: 'IV' }]);
    const both = a.$('(function(){var c=' + C + ';var t=buildConsumMatrix(c.filter(function(r){return r.year===2026}),2026,null,null,null,null).totals,f=function(v){return fnd(Math.round(v*10)/10,1)+" %"};' +
      'var s=siteAware(c,2026,true);return {page:[f(t.pctAccess),f(t.pctWatch),f(t.pctReserve),+t.unkRouteDDD.toFixed(4)],site:[s.A,s.W,s.R],note:s.note,total:+s.total.toFixed(4)}})()');
    t('F1: pagina pentru site (siteAware) da aceleasi procente ca pagina Consum (buildConsumMatrix) pe aceeasi fixtura: J01, clasa dupa cale (minociclina orala = Watch), 8 g fara cale (DDD necalculabil) in afara si spuse; anul celalalt nu intra',
      J(both), J({ page: ['55.6 %', '37.0 %', '7.4 %', 0], site: ['55.6 %', '37.0 %', '7.4 %'], note: a.$('awareUnknownNote(0,true,8)'), total: 27 }));
    t('F1: fara consum -> „—” la toate trei, fara nota; in romana separatorul romanesc',
      J([a.$('(function(){var s=siteAware([],2026,true);return [s.A,s.W,s.R,s.note]})()'), ar.$('siteAware(' + C + ',2026,false).A')]), J([['—', '—', '—', ''], '55,6 %']));
    t('F1: exportIndicatoriSite citeste siteAware si nu mai cheama atbAWaRe singura',
      J([/sa=siteAware\(\(await ga\('atb_consum'\)\),year,isEN\)/.test(SRC('statistici.js')), /atbAWaRe\(/.test(SRC('statistici.js'))]), J([true, false]));
    t('F2: awareCell — „—” cu explicatia in title la cale necunoscuta, clasa altfel; awareDocText „—”; nota de sub tabelul Word, ambele limbi',
      J([/>—<\/span>$/.test(a.$('awareCell("U",true)')) && /title="route unknown: not in the AWaRe percentages"/.test(a.$('awareCell("U",true)')),
        a.$('awareCell("R",true)'), ar.$('awareCell("U",false)').indexOf('cale necunoscuta: nu intra in procentele AWaRe') > 0, a.$('[awareDocText("U"),awareDocText("A")]'),
        a.$('awareDocKey(true)'), ar.$('awareDocKey(false)')]),
      J([true, '<span class="ddd-aw-r">R</span>', true, ['—', 'A'], '— in the AWaRe column: route of administration unknown; these DDD are not in the AWaRe percentages.',
        '— in coloana AWaRe: cale de administrare necunoscuta; aceste DDD nu intra in procentele AWaRe.']));
    t('F2: atbConsumRow — fosfomicina pe trei chei dupa clasa caii, cu eticheta; un cod fara cale ramane pe cod; minociclina orala W',
      J(a.$('[{atc:"J01XX01",route:"PO"},{atc:"J01XX01",route:"IV"},{atc:"J01XX01",route:""},{atc:"J01DB04",route:""},{atc:"J01AA08",route:"O"}].map(function(r){var x=atbConsumRow(r);return [x.key,x.aw,x.label]})')),
      J([['J01XX01|W', 'W', 'Fosfomycin (oral)'], ['J01XX01|R', 'R', 'Fosfomycin (IV)'], ['J01XX01|U', 'U', 'Fosfomycin (route unknown)'], ['J01DB04', 'A', 'Cefazolin'], ['J01AA08|W', 'W', 'Minocycline (oral)']]));
    const cs = SRC('consum_atb.js'), rp = SRC('rapoarte.js');
    t('F2: niciun loc nu mai scrie clasa direct: tabelul Consum, previzualizarea, Top 10 din Word si tabelele pe substante din rapoarte trec prin awareCell / awareDocText, cu nota sub tabel',
      J([/>'\+r\.aw\+'<\/span>'|\+aw\+'<\/span> \| '|,r\.atc,r\.aw,/.test(cs), (cs.match(/awareCell\(/g) || []).length, (rp.match(/awareDocText\(s\.aware\)/g) || []).length,
        (rp.match(/awareDocKey\(isEN\)/g) || []).length, /awareDocKey\(E\)/.test(cs), (rp.match(/atbConsumRow\(r\)/g) || []).length]), J([false, 4, 2, 2, true, 2]));
  }

  // ═════════════ 1.0 G5-c: „Combina datele” refuza demo-ul (5), zilele-dispozitiv la imbinare (K7), cheile fara cititor (K8) ═════════════
  // Comportamentul se verifica prin click (demo_click.js pasul 2c) si cu doi calculatori (sync2.js devdays); aici, legaturile din cod.
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' });
    const fs = require('fs'), P = require('path'), sy = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'sync.js'), 'utf8');
    const fm = sy.slice(sy.indexOf('async function _fileActionMerge(){'), sy.indexOf('// ── Option 3'));
    t('(5) _fileActionMerge: verifica demo-ul (demoMetaOf) si iese cu mesajul INAINTE de orice legare (_fileHandle=, saveFileHandle) sau import',
      J([fm.indexOf('demoMetaOf') > 0, fm.indexOf('if(_isDemoM){alert(') > 0, fm.indexOf('if(_isDemoM)') < fm.indexOf('_fileHandle=tempHandle'), fm.indexOf('if(_isDemoM)') < fm.indexOf('_importFromHandle(')]),
      J([true, true, true, true]));
    t('(5) mesajul refuzului, ambele limbi', J([a.$('_M("Fisierul ales e demo-ul (date sintetice). Imbinarea l-ar amesteca cu datele spitalului si l-ar lega ca fisier de sincronizare. Pentru demo foloseste un profil de browser separat.")').slice(0, 50),
      ar.$('_M("Fisierul ales e demo-ul (date sintetice). Imbinarea l-ar amesteca cu datele spitalului si l-ar lega ca fisier de sincronizare. Pentru demo foloseste un profil de browser separat.")').slice(0, 40)]),
      J(['The chosen file is the demo (synthetic data). Merg', 'Fisierul ales e demo-ul (date sintetice)']));
    t('(K7) device_day_types e in remaparea pe nume (_RMK), iar cheile din hospital_activity.months[].device_days se redenumesc (cea locala ramane)',
      J([/var _RMK=\[[^\]]*'device_day_types'\]/.test(sy), /if\(_sk==='hospital_activity'\)\{/.test(sy), /if\(!Object\.prototype\.hasOwnProperty\.call\(dd,nid\)\)dd\[nid\]=dd\[oldId\];delete dd\[oldId\]/.test(sy)]), J([true, true, true]));
    t('(G5, sectii) months[].sections[].section_id se remapeaza la imbinare ca device_days: randul cu id-ul local ramane, cel venit cu id-ul vechi iese',
      J([/if\(Array\.isArray\(mo\.sections\)\)\{var have=\{\}/.test(sy), /if\(have\[nid\]\)return false;sd\.section_id=nid;have\[nid\]=true;return true/.test(sy)]), J([true, true]));
    t('(K8) compartment_name, hospital_code_pps scoase din protectedKeys si din restaurare; changelog scos din configurarea implicita',
      J([a.$('protectedKeys.filter(function(k){return k==="compartment_name"||k==="hospital_code_pps"}).length'),
        /compartment_name/.test(fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'backup.js'), 'utf8')), a.$('"changelog" in CFG')]), J([0, false, false]));
  }

  // ═════════════ 1.0 G5-d: alarmele grupate pe sablon (4) si grupul „ATP / proteine / UV” (K9) ═════════════
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' });
    const fs = require('fs'), P = require('path'), SRC = f => fs.readFileSync(P.join(__dirname, '..', 'src', 'js', f), 'utf8');
    const IT = J([{ text: 'Expired: Doc', link: 'documente' }, { text: 'Overdue: Weekly W3', link: 'termene', _dlId: 'd3', _parent: 'Weekly', _due: '2026-01-19' },
      { text: 'Overdue: Weekly W1', link: 'termene', _dlId: 'd1', _parent: 'Weekly', _due: '2026-01-05' }, { text: 'Overdue: Monthly Jan', link: 'termene', _dlId: 'm1', _parent: 'Monthly', _due: '2026-01-31' },
      { text: 'Overdue: One-off', link: 'termene', _dlId: 'o1', _parent: '', _due: '2026-02-01' }, { text: 'Overdue: Weekly W2', link: 'termene', _dlId: 'd2', _parent: 'Weekly', _due: '2026-01-12' }]);
    t('dashAlarmRows: trei aparitii depasite ale sablonului „Weekly” -> un rand, in locul primei, cu numarul si data celei mai vechi, legat de ea; o singura aparitie, termenul fara sablon si documentul raman',
      J(a.$('dashAlarmRows(' + IT + ',true).map(function(r){return [r.text,r._dlId||null,r._group||null]})')),
      J([['Expired: Doc', null, null], ['Weekly — 3 overdue (oldest: 05.01.2026)', 'd1', 3], ['Overdue: Monthly Jan', 'm1', null], ['Overdue: One-off', 'o1', null]]));
    t('dashAlarmRows: textul romanesc; lista goala / nedata -> []', J([ar.$('dashAlarmRows(' + IT + ',false)[1].text'), a.$('dashAlarmRows([],true).length'), a.$('dashAlarmRows(null,true).length')]),
      J(['Weekly — 3 depasite (cel mai vechi: 05.01.2026)', 0, 0]));
    t('caseta de alarme a dashboard-ului si clopotelul trec prin dashAlarmRows (clopotelul numara randurile); termenele depasite poarta _parent si _due',
      J([/const urgentRows=dashAlarmRows\(urgentItems,isEN\)/.test(SRC('dashboard.js')), /A\.notifications=\(typeof dashAlarmRows==='function'\)\?dashAlarmRows\(n,isEN\):n/.test(SRC('ui.js')),
        /_parent:d\._parentName\|\|'',_due:d\.due_date/.test(SRC('dashboard.js')), /_parent:t\._parentName\|\|'',_due:t\.due_date/.test(SRC('ui.js'))]), J([true, true, true, true]));
    // dashboard 14.12.2026 (PLAN_DASH): cheia atpKpi a iesit (randurile ATP / proteine / UV din panou au plecat; proteinele sunt in „Autocontrol pe metode”)
    t('(K9) „Personalizeaza” nu mai are grupul ATP / proteine / UV; „Autocontrol pe metode” ramane', J([/'atpKpi'/.test(SRC('dashboard.js')), /\['acMethods',/.test(SRC('dashboard.js'))]), J([false, true]));
  }

  // ═════════════ 1.0+ J4f: „Completare medie” cu o zecimala, trunchiata ═════════════
  {
    const a = appCtx({ lang: 'en' });
    const L = arr => J(arr.map(c => ({ completion: c })));
    t('iaamAvgCompletion: 100 doar cand toate cazurile sunt complete (36 x 100 + 3 x 95 -> 99,6, nu 100; 99 x 100 + 1 x 95 -> 99,9, nu 100,0); fara cazuri null',
      J([a.$('iaamAvgCompletion(' + L(Array(36).fill(100).concat([95, 95, 95])) + ')'), a.$('iaamAvgCompletion(' + L(Array(99).fill(100).concat([95])) + ')'),
        a.$('iaamAvgCompletion(' + L([100, 100, 100]) + ')'), a.$('iaamAvgCompletion(' + L([100, 100, 95]) + ')'), a.$('iaamAvgCompletion(' + L([50, 40, 31]) + ')'),
        a.$('iaamAvgCompletion([])'), a.$('iaamAvgCompletion(null)')]),
      J([99.6, 99.9, 100, 98.3, 40.3, null, null]));
    // povestea pe pagini (19.12.2026): cardul a devenit cifra „fise incomplete” din poveste, cu completarea medie dedesubt (asteptare schimbata, declarat)
    t('iaamAvgCompletion: povestea scrie valoarea cu o zecimala (fnd), nu Math.round', J([/completare medie '\)\+fnd\(avg,1\)\+'%'/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'iaam.js'), 'utf8'))]), J([true]));
  }

  // ═════════════ 1.0+ J3 (W3): „Necesita atentie” pe patru grupuri ═════════════
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' });
    const IT = J([{ text: 'Expired: Doc', link: 'documente', kind: 'doc' }, { text: 'Biocide approval expiring: B (01.03.2026)', link: 'biocide', kind: 'bioSoon' },
      { text: 'Overdue: Weekly W3', link: 'termene', _dlId: 'd3', _parent: 'Weekly', _due: '2026-01-19', kind: 'dl' },
      { text: 'Overdue: Weekly W1', link: 'termene', _dlId: 'd1', _parent: 'Weekly', _due: '2026-01-05', kind: 'dl' },
      { text: 'Expired biocide approval: A (01.01.2026)', link: 'biocide', kind: 'bioExp' }, { text: 'Overdue: One-off', link: 'termene', _dlId: 'o1', _parent: '', _due: '2026-02-01', kind: 'dl' }]);
    const G = c => c.$('dashAttentionGroups(dashAlarmRows(' + IT + ',true),true).map(function(g){return [g.k,g.cls,g.n,g.rows.length]})');
    t('dashAttentionGroups: ordinea fixa (termene, documente, avize expirate, avize care expira); al patrulea avertisment; randul de sablon numara aparitiile (2), deci termenele = 3 in 2 randuri',
      J(G(a)), J([['dl', 'al', 3, 2], ['doc', 'al', 1, 1], ['bioExp', 'al', 1, 1], ['bioSoon', 'av', 1, 1]]));
    t('dashAttentionGroups: titlurile grupurilor (EN / RO), cu CAL_EVT_EXP_SOON; un grup gol nu apare; lista goala -> []',
      J([a.$('dashAttentionGroups(dashAlarmRows(' + IT + ',true),true).map(function(g){return g.label})'), ar.$('dashAttentionGroups(dashAlarmRows(' + IT + ',false),false)[3].label'),
        a.$('dashAttentionGroups([{text:"x",kind:"doc"}],true).map(function(g){return g.k})'), a.$('dashAttentionGroups([],true).length')]),
      J([['Overdue deadlines', 'Expired documents', 'Expired biocide approvals', 'Biocide approvals expiring within 30 days'], 'Avize de biocid care expira in 30 de zile', ['doc'], 0]));
    t('dashAttentionGroups: un rand fara kind (cititor vechi) intra la termene cu _dlId, altfel la documente',
      J(a.$('dashAttentionGroups([{text:"a",_dlId:"x"},{text:"b"}],true).map(function(g){return g.k})')), J(['dl', 'doc']));
    t('dashAttentionCount: alarmele si avertismentele separat, zero nu se scrie, pluralul (EN, RO cu „de” de la 20)',
      J([a.$('dashAttentionCount(5,1,true)'), a.$('dashAttentionCount(1,0,true)'), a.$('dashAttentionCount(0,2,true)'), a.$('dashAttentionCount(0,0,true)'),
        ar.$('dashAttentionCount(1,1,false)'), ar.$('dashAttentionCount(20,3,false)')]),
      J([' · 5 alarms · 1 warning', ' · 1 alarm', ' · 2 warnings', '', ' · 1 alarma · 1 avertisment', ' · 20 de alarme · 3 avertismente']));
  }

  // ═════════════ 1.0 G5-e: antibiograma Word (3), WC pe rolurile PAL_DOC (K12), concluzia nu ramane singura pe pagina (K13) ═════════════
  {
    const a = appCtx({ lang: 'en' });
    const fs = require('fs'), P = require('path'), SRC = f => fs.readFileSync(P.join(__dirname, '..', 'src', 'js', f), 'utf8');
    const W1 = a.$('abgDocWidths(["Staphylococcus haemolyticus (STAHAE)","Escherichia coli (ESCCOL)"],12)'), W2 = a.$('abgDocWidths(["E. coli (ESCCOL)"],6)'), W3 = a.$('abgDocWidths(["Pseudomonasaeruginosaverylongname"],3)');
    const sum = w => w.reduce((x, y) => x + y, 0);
    t('(3) abgDocWidths: suma 9 026; germenul dupa cel mai lung cuvant (14 litere -> 1 730), intre 1 400 si 3 000; n = 500; antibioticele egale, ultima cu rotunjirea',
      J([sum(W1), W1[0], W1[1], W1.length, W1[2] === W1[12] - (9026 - sum(W1.slice(0, 12)) - W1[2]) || W1[2], sum(W2), W2[0], W3[0], W2.length]),
      J([9026, 1730, 500, 14, W1[2], 9026, 1400, 3000, 8]));
    t('(3) matricea din Word are columnWidths (fara ele grila iesea cu coloane egale si numele se rupeau in silabe)',
      J([/new Table\(\{width:\{size:9026,type:WidthType\.DXA\},columnWidths:ws,rows\}\)/.test(SRC('antibiograma.js')), /const ws=abgDocWidths\(/.test(SRC('antibiograma.js'))]), J([true, true]));
    const pd = k => a.$('palDoc("' + k + '")');
    t('(K12) WC pe rolurile PAL_DOC, aceleasi chei; nicio culoare scrisa direct; notele gri din raportul PPS pe WC.gray',
      J([a.$('[WC.navy,WC.teal,WC.amber,WC.red,WC.blue,WC.green,WC.gray,WC.dark,WC.white,WC.light,WC.bgBlue,WC.bgAmber,WC.bgGreen].join()'),
        /^const WC=\{navy:'[0-9A-F]{6}'/m.test(SRC('rapoarte.js')), (SRC('pps.js').match(/color:WC\.gray/g) || []).length, /palDoc\('chart-text'\)/.test(SRC('pps.js'))]),
      J([[pd('neutral'), pd('neutral'), pd('warn-ink'), pd('alarm'), pd('info'), pd('ok'), pd('chart-text'), pd('ink'), pd('paper'), pd('nodata-bg'), pd('info-bg'), pd('warn-bg'), pd('ok-bg')].join(), false, 3, false]));
    t('(K13) saltul de pagina e pageBreakBefore (fara pagina goala dupa o pagina plina); cele cinci tabele urmate de concluzie au ultimul rand legat de ea',
      J([/function wPB\(\)\{return new Paragraph\(\{pageBreakBefore:true,children:\[\]\}\)\}/.test(SRC('rapoarte.js')), (SRC('rapoarte.js').match(/\),true\)\);/g) || []).length >= 5,
        a.$('(function(){var r=wTblRow(["a","b"],[100,100],false,false);var t=_rpT([100,100],["h1","h2"],[r],true);return !!r._wArgs})()')]), J([true, true, true]));
  }

  // ═════════════ 1.0 G3-d (b1): DDD-ul fosfomicinei dupa cale (indexul ATC/DDD al OMS, J01XX: 3 g O, 8 g P) ═════════════
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' });
    t('atbDDD dupa cale: fosfomicina PO / O 3, IV / IM / P 8, necunoscuta (gol, INH) null; fara cale data 8 (afisarea); alt cod nu depinde de cale',
      J(a.$('[atbDDD("J01XX01",undefined,"PO"),atbDDD("J01XX01",undefined,"O"),atbDDD("J01XX01",undefined,"IV"),atbDDD("J01XX01",undefined,"IM"),atbDDD("J01XX01",undefined,"P"),atbDDD("J01XX01",undefined,""),atbDDD("J01XX01",undefined,"INH"),atbDDD("J01XX01"),atbDDD("J01DB04",undefined,"")]')),
      J([3, 3, 8, 8, 8, null, null, 8, 3]));
    t('calcDDD: 24 g orala = 8 DDD, 16 g IV = 2, fara cale null (nu 0, nu 3); amox-clav fara cale 45 g = 15',
      J(a.$('[calcDDD("J01XX01",24,undefined,"PO"),calcDDD("J01XX01",16,undefined,"IV"),calcDDD("J01XX01",8,undefined,""),calcDDD("J01DB04",45,undefined,"")]')), J([8, 2, null, 15]));
    t('nota gramelor fara DDD, ambele limbi; impreuna cu DDD-urile fara cale (minociclina); 0 si 0 -> gol',
      J([a.$('dddUnknownNote(8,true)'), ar.$('dddUnknownNote(240,false)'), a.$('awareUnknownNote(2,true,8)').indexOf('8.0 g of fosfomycin') === 0 && a.$('awareUnknownNote(2,true,8)').indexOf('2.0 DDD of minocycline') > 0, a.$('awareUnknownNote(0,true,0)')]),
      J(['8.0 g of fosfomycin without a known route of administration: the DDD cannot be calculated (WHO: 3 g oral, 8 g parenteral); not in the total DDD or the AWaRe percentages.',
        '240,0 g de fosfomicina fara calea de administrare cunoscuta: DDD-ul nu se poate calcula (OMS: 3 g oral, 8 g parenteral); nu intra in DDD total si nici in procentele AWaRe.', true, '']));
    t('_dddRec / _dddUnkG pe inregistrari: orala 3 g, fara cale 0 DDD si gramele la _dddUnkG; un r.ddd salvat (vechi) ramane si nu are grame necalculabile',
      J(a.$('[_dddRec({atc:"J01XX01",quantity_g:6,route:"PO"}),_dddRec({atc:"J01XX01",quantity_g:6}),_dddUnkG({atc:"J01XX01",quantity_g:6}),_dddUnkG({atc:"J01XX01",quantity_g:6,route:"IV"}),_dddRec({atc:"J01XX01",quantity_g:6,ddd:4}),_dddUnkG({atc:"J01XX01",quantity_g:6,ddd:4})]')),
      J([2, 0, 6, 0, 4, 0]));
    const an = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', 'analysis.js'), 'utf8');
    t('analiza consumului: Access, Watch si Reserve pe acelasi numitor (DDD J01 cu clasa cunoscuta), deci se aduna la 100 (pana la b1 Watch / Reserve pe DDD-ul total)',
      J([/pct\(watch,j01DDD\)/.test(an), /pct\(reserve,j01DDD\)/.test(an), /pct\((watch|reserve),totalDDD\)/.test(an)]), J([true, true, false]));
  }

  // ═════════════ 1.0 G3-d (b2): tinta globala de 70 % Access ca linie de referinta; 60 % iese de peste tot (planul §6.3, aprobat) ═════════════
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' });
    const fs = require('fs'), P = require('path'), dir = P.join(__dirname, '..', 'src', 'js');
    t('BENCHMARKS.atb.access_global: 70 %, op ≥, fara comparator, an 2030; aware_access scos; in BM_EU_ONLY, nu in PROFILE_BM_KEYS',
      J(a.$('[BENCHMARKS.atb.access_global.value,BENCHMARKS.atb.access_global.op,BENCHMARKS.atb.access_global.comparator||null,BENCHMARKS.atb.access_global.year,!!BENCHMARKS.atb.aware_access,BM_EU_ONLY.indexOf("atb.access_global")>=0,PROFILE_BM_KEYS.filter(function(k){return /access_global|aware_access/.test(k)}).length]')),
      J([70, '≥', null, 2030, false, true, 0]));
    t('linia de referinta, ambele limbi: „≥ 70%”, tinta globala, sursa ONU 2024 (stirea OMS)',
      J([a.$('bmRefText("atb","access_global",true,accessTargetWhat(true))'), ar.$('bmRefText("atb","access_global",false,accessTargetWhat(false))')]),
      J(['Reference, global target for Access (all human antibiotic use): ≥ 70% — UN political declaration on AMR, 2024 (WHO news, 26 September 2024)',
        'Referinta, tinta globala pentru Access (tot consumul uman de antibiotice): ≥ 70% — declaratia politica ONU privind RAM, 2024 (stirea OMS din 26.09.2024)']));
    // cautarea din plan: nicio „tinta OMS / WHO target” si niciun prag de 60 % legat de Access ramas in cod (comentariile nu se numara)
    const rest = [];
    // manual.js (copia CPIAAM) si manual_eu.js (care contine fraza veche ca text de cautat) se verifica prin suprapunere, mai jos; ajutor.js = istoricul
    fs.readdirSync(dir).filter(f => /\.js$/.test(f) && ['manual.js', 'manual_eu.js', 'ajutor.js'].indexOf(f) < 0).forEach(f => {
      fs.readFileSync(P.join(dir, f), 'utf8').split('\n').forEach((L, i) => { const c = L.replace(/\/\/.*$/, '');
        if (/WHO target|tinta OMS|Access ≥ ?60|>= ?60% ?Access|<60% Access|pctAccess *(>=|<) *60|acc>=60|aware_access/.test(c)) rest.push(f + ':' + (i + 1)); }); });
    t('nicio „WHO target” / „tinta OMS” si niciun prag de 60 % pe Access ramas (pagina, grafic, Word-uri, PPS, dashboard, analiza, AI); manualul suprascris in manual_eu.js',
      J([rest, /cu tinta globala de cel putin 70 % Access din tot consumul uman de antibiotice \(2030\) ca reper, fara prag si fara culoare/.test(fs.readFileSync(P.join(dir, 'manual_eu.js'), 'utf8'))]), J([[], true]));
  }

  // ═════════════ 1.0 G5 (3a): clopotelul scrie textul notificarilor prin esc() (verificarea Fable, 01.12.2026) ═════════════
  {
    const fs = require('fs'), P = require('path'), SRC = f => fs.readFileSync(P.join(__dirname, '..', 'src', 'js', f), 'utf8');
    const ui = SRC('ui.js'), db = SRC('dashboard.js');
    t('(3a) ambele ramuri ale clopotelului scriu esc(ni.text), niciuna ni.text simplu; caseta dashboard-ului nu mai escapeaza numele biocidului de doua ori',
      J([(ui.match(/esc\(ni\.text\)/g) || []).length, /'<\/span> '\+ni\.text\+/.test(ui), /esc\(p\.name\|\|''\)/.test(db), /esc\(u\.text\)/.test(db)]), J([2, false, false, true]));
  }

  // ═════════════ 1.0 G5 (3b): antetele antibioticelor verticale in antibiograma Word (decizia userului, 01.12.2026) ═════════════
  {
    const a = appCtx({ lang: 'en' });
    const fs = require('fs'), P = require('path'), ab = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'antibiograma.js'), 'utf8');
    // 1.0 G5 (punctul 3 Fable): inaltimea dupa cel mai lung RAND (numele de peste 18 litere pe doua randuri); asteptarea 4 590 -> 2 975, declarat
    t('(3b) abgHeadHeight: cel mai lung rand vertical (95 twips / litera + 220), intre 900 si 5 200; „co-trimoxazole” (46 de litere, 2 randuri, cel lung 29) 2 975',
      J(a.$('[abgHeadHeight(["Meropenem","Ertapenem"]),abgHeadHeight(["Sulfamethoxazole/trimethoprim (co-trimoxazole)"]),abgHeadHeight(["x"]),abgHeadHeight([new Array(80).join("a")])]')),
      J([1075, 2975, 900, 5200]));
    t('abgSplitName (punctul 2a Fable): numele romanesti cu „+” se rup dupa el; cu „+” si paranteza, taietura cu randul lung cel mai scurt',
      J(a.$('[abgSplitName("Amoxicilina+Acid clavulanic"),abgSplitName("Piperacilina+Tazobactam"),abgSplitName("Ampicilina+Sulbactam"),abgSplitName("Imipenem+Cilastatina"),abgSplitName("Sulfametoxazol+Trimetoprim (Co-trimoxazol)"),abgSplitName("Colistina (Polimixina E)"),abgSplitName("Ceftazidima+Avibactam")]')),
      J([['Amoxicilina+', 'Acid clavulanic'], ['Piperacilina+', 'Tazobactam'], ['Ampicilina+', 'Sulbactam'], ['Imipenem+', 'Cilastatina'], ['Sulfametoxazol+Trimetoprim', '(Co-trimoxazol)'], ['Colistina', '(Polimixina E)'], ['Ceftazidima+', 'Avibactam']]));
    t('abgSplitName: pana la 18 litere un rand; peste, dupa „/” sau inainte de „ (”, taietura cu cel mai scurt rand lung; fara „/” si fara paranteza ramane un rand',
      J(a.$('[abgSplitName("Meropenem"),abgSplitName("Piperacillin/tazobactam"),abgSplitName("Amoxicillin/clavulanic acid"),abgSplitName("Sulfamethoxazole/trimethoprim (co-trimoxazole)"),abgSplitName("Colistin (polymyxin E) sulfate"),abgSplitName("Quinupristindalfopristinx"),abgSplitName("Ceftazidime avibactam extra"),abgSplitName("Abcdefghij/klmnopqrs")]')),
      J([['Meropenem'], ['Piperacillin/', 'tazobactam'], ['Amoxicillin/', 'clavulanic acid'], ['Sulfamethoxazole/', 'trimethoprim (co-trimoxazole)'], ['Colistin', '(polymyxin E) sulfate'], ['Quinupristindalfopristinx'], ['Ceftazidime avibactam extra'], ['Abcdefghij/', 'klmnopqrs']]));
    t('(3b) antetul matricei: abgHeadRow (germenul si n orizontale, antibioticele btLr, jos), randurile germenilor nu se rup intre pagini (cantSplit)',
      J([/const rows=\[abgHeadRow\(hdrCells,ws\)\]/.test(ab), /textDirection:vert\?'btLr':undefined/.test(ab), /rows\.push\(wTblRow\(cells,ws,ri%2===1,false,false,true\)\)/.test(ab)]), J([true, true, true]));
  }

  // ═════════════ 1.0 D1 (planul §14): DDD pe cale la noua coduri (indexul OMS 2026), randuri pe cale, importul fara cale, nota pe substante ═════════════
  sec('1.0 D1: dddRoute pe noua coduri; atbConsumRow pe cale; importul fara cale; nota gramelor pe substanta; mesajul de actualizare pentru caile IV');
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' }), SRC = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
    const N = { J01CA01: [2, 6], J01CA04: [1.5, 3], J01CR02: [1.5, 3], J01DC02: [0.5, 3], J01FA09: [0.5, 1], J01FA10: [0.3, 0.5], J01FF01: [1.2, 1.8], J01MA02: [1, 0.8], J05AB06: [3, 0.5] };
    t('atbDDD pe cale la cele noua coduri: oral (PO / O), parenteral (IV / IM / P), necunoscuta (gol, INH) null — dupa indexul OMS',
      J(a.$('(function(N){var o={};Object.keys(N).forEach(function(k){o[k]=[atbDDD(k,undefined,"PO"),atbDDD(k,undefined,"IV"),atbDDD(k,undefined,"IM"),atbDDD(k,undefined,""),atbDDD(k,undefined,"INH")]});return o})(' + J(N) + ')')),
      J(Object.fromEntries(Object.entries(N).map(([k, v]) => [k, [v[0], v[1], v[1], null, null]]))));
    const C = J([{ year: 2026, month: 1, atc: 'J01CR02', quantity_g: 30, route: 'PO' }, { year: 2026, month: 2, atc: 'J01CR02', quantity_g: 30, route: 'IV' }, { year: 2026, month: 3, atc: 'J01CR02', quantity_g: 9, route: '' },
      { year: 2026, month: 1, atc: 'J01MA02', quantity_g: 8, route: 'IV' }]);
    t('buildConsumMatrix: amoxicilina + clavulanat pe randuri dupa cale (oral 30 g = 20 DDD, IV 30 g = 10 DDD, fara cale 9 g necalculabil); totalul = suma pe inregistrari; gramele fara cale pe cod',
      J(a.$('(function(){var m=buildConsumMatrix(' + C + ',2026,null,null,null,1000);return {rows:m.rows.map(function(r){return [r.name,r.totalDDD]}),tot:m.totals.totalDDD,unk:m.totals.unkDoseByAtc}})()')),
      J({ rows: [['Amoxicillin/clavulanic acid (oral)', 20], ['Amoxicillin/clavulanic acid (IV)', 10], ['Ciprofloxacin (IV)', 10], ['Amoxicillin/clavulanic acid (route unknown)', null]], tot: 40, unk: { J01CR02: 9 } }));
    t('dddUnknownNote: o substanta = fraza de la b1 (fosfomicina, neschimbata); doua substante = lista cu dozele fiecareia, ambele limbi',
      J([a.$('dddUnknownNote({J01XX01:8},true)'), a.$('dddUnknownNote({J01XX01:8,J01CR02:12},true)'), ar.$('dddUnknownNote({J01XX01:8,J01CR02:12},false)'), a.$('dddUnknownNote(8,true)') === a.$('dddUnknownNote({J01XX01:8},true)')]),
      J(['8.0 g of fosfomycin without a known route of administration: the DDD cannot be calculated (WHO: 3 g oral, 8 g parenteral); not in the total DDD or the AWaRe percentages.',
        '8.0 g of fosfomycin, 12.0 g of amoxicillin/clavulanic acid without a known route of administration: the DDD cannot be calculated (WHO: fosfomycin 3 g oral, 8 g parenteral; amoxicillin/clavulanic acid 1.5 g oral, 3 g parenteral); not in the total DDD or the AWaRe percentages.',
        '8,0 g de fosfomicina, 12,0 g de amoxicilina+acid clavulanic fara calea de administrare cunoscuta: DDD-ul nu se poate calcula (OMS: fosfomicina 3 g oral, 8 g parenteral; amoxicilina+acid clavulanic 1,5 g oral, 3 g parenteral); nu intra in DDD total si nici in procentele AWaRe.', true]));
    t('importul fara coloana de cale: mesajul randurilor fara cale la substantele cu DDD pe cale, ambele limbi, cu singularul (1.0 D4: „DDD-ul lui … randul”, asteptarea schimbata, declarat)',
      J([a.$('dddImportNoRouteNote([{atc:"J01CR02",route:""},{atc:"J01CR02",route:""},{atc:"J01MA02",route:""}],true)'), ar.$('dddImportNoRouteNote([{atc:"J01CA04",route:""}],false)'), a.$('dddImportNoRouteNote([],true)')]),
      J(['3 rows without a route of administration for substances whose DDD depends on the route (amoxicillin/clavulanic acid, ciprofloxacin): their DDD is not calculated until you choose the route column or edit the rows.',
        '1 rand fara cale de administrare la substante cu DDD diferit pe cale (amoxicilina): DDD-ul lui nu se calculeaza pana nu alegi coloana de cale sau editezi randul.', '']));
    const R = J([{ atc: 'J01CA04', route: 'IV' }, { atc: 'J01CA04', route: 'IM' }, { atc: 'J01CA04', route: 'PO' }, { atc: 'J01FA09', route: 'IV' }, { atc: 'J01CR02', route: 'IV' }, { atc: 'J01CA01', route: 'IV', _deleted: true }]);
    t('dddIvCount / dddIvNote (2b Fable): doar J01CA01, J01CA04, J01FA09 cu calea parenterala, fara sterse; fraza doar cu N > 0, ambele limbi',
      J([a.$('dddIvCount(' + R + ')'), a.$('dddIvNote(dddIvCount(' + R + '),true)'), ar.$('dddIvNote(dddIvCount(' + R + '),false)'), a.$('dddIvNote({n:0,perCod:{}},true)')]),
      J([{ n: 3, perCod: { J01CA04: 2, J01FA09: 1 }, amfo: 0 },   // 1.0 D6 (c): + amfo (asteptare schimbata, declarat)
        '3 consumption records with the IV route for amoxicillin: 2 (1.5 → 3 g), clarithromycin: 1 (0.5 → 1 g): from 1.0 their DDD is the WHO parenteral one, so it is lower than before. Please check the route of these records (an IV route set by an import without a route column may be wrong).',
        '3 inregistrari de consum cu calea IV la amoxicilina: 2 (1,5 → 3 g), claritromicina: 1 (0,5 → 1 g): de la 1.0 DDD-ul lor e cel parenteral al OMS, deci mai mic decat inainte. Verificati calea acestor inregistrari (o cale IV pusa de un import fara coloana de cale poate fi gresita).', '']));
    t('init.js: mesajul de actualizare cere dddIvCheck doar la trecerea la 1.0 (din < 1.0), dupa copia automata; showUpgradeNotice primeste rezultatul',
      J([/vCmp\(lastVer,'1\.0'\)<0&&vCmp\(APP_VERSION,'1\.0'\)>=0\)\{try\{_ddd=await dddIvCheck\(\)/.test(SRC('init.js')), /showUpgradeNotice\(lastVer,_atc,_tomb,_seed,_ddd\)/.test(SRC('init.js'))]), J([true, true]));
  }

  // ═════════════ 1.0 D2 (planul §14): remdesivirul pe codul din indexul OMS (J05AB16, 0,12 g P); J05AX09 e maraviroc ═════════════
  sec('1.0 D2: remdesivir J05AX09 -> J05AB16 (ATC_RENAMED cu garda pe nume), migrarea rulata din nou pentru o intrare noua');
  {
    const a = appCtx({ lang: 'en' });
    t('atcCanon: cu numele remdesivir sau cu numele egal cu codul vechi -> J05AB16; fara nume, maraviroc sau alt nume -> J05AX09 ramane',
      J(a.$('[atcCanon("J05AX09","Remdesivir"),atcCanon("J05AX09","J05AX09"),atcCanon("J05AX09",""),atcCanon("J05AX09","Maraviroc"),atcCanon("J05AX09","Celsentri")]')),
      J(['J05AB16', 'J05AB16', 'J05AX09', 'J05AX09', 'J05AX09']));
    t('ATB_LIST: J05AB16 „Remdesivir” 0,12 g; J05AX09 nu mai e in lista; DDD-ul unei inregistrari vechi (J05AX09 + nume) se calculeaza pe codul nou',
      J(a.$('[atbDDD("J05AB16"),!!_atbItem("J05AB16"),!!_atbItem("J05AX09"),calcDDD("J05AX09",1.2,"Remdesivir"),atbLabel("J05AX09","Remdesivir")]')),
      J([0.12, true, false, 10, 'Remdesivir']));
    t('migrateAtcCodes: o inregistrare de consum J05AX09 „Remdesivir” devine J05AB16 (o pereche numarata); una „Maraviroc” ramane',
      J(a.$('(function(){var st=migrateAtcCodes({atb_consum:[{id:"a",atc:"J05AX09",atb_name:"Remdesivir"},{id:"b",atc:"J05AX09",atb_name:"Maraviroc"}]});return [st.n,st.recs.map(function(r){return r[1].atc}).join(),Object.keys(st.perechi).join(),st.pastrate]})()')),
      J([1, 'J05AB16', 'J05AX09>J05AB16', 1]));
    t('starea migrarii: „done” vechi (fara lista) = de rulat din nou; „done|<coduri>” cu lista de azi = gata; cu alta lista = de rulat',
      J(a.$('(function(){var m={},L=localStorage;localStorage={getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)}};var K=LSP+"atc_codes_024",o=[];'
        + 'm[K]="done";o.push(_atcMigState());m[K]="done|J01DD62,J01DI04,J01XX05";o.push(_atcMigState());_atcMigState("done");o.push(m[K],_atcMigState());m[K]="pending";o.push(_atcMigState());localStorage=L;return o})()')),
      J([null, null, 'done|J01DD62,J01DI04,J01XX05,J05AX09', 'done', 'pending']));
  }

  // ═════════════ 1.0 D3 (planul §14): colistina in milioane de unitati (MU), dupa indexul OMS; inregistrarile vechi in grame spuse, fara conversie ═════════════
  sec('1.0 D3: colistina in MU (J01XB01 9 MU P, 3 MU inhalator; A07AA10 9 MU O); quantity_mu; randul „(grame)” al inregistrarilor vechi; importul cu antetul MU');
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' }), SRC = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
    t('atbUnit / atbDDD: colistina in MU, 9 MU parenteral (IV, IM), 3 MU inhalator (INH), oral si fara cale null; colistina orala A07AA10 9 MU; polimixina B ramane in grame',
      J(a.$('[atbUnit("J01XB01"),atbUnit("A07AA10"),atbUnit("J01XB02"),["IV","IM","INH","PO",""].map(function(c){return atbDDD("J01XB01",undefined,c)}),atbDDD("A07AA10",undefined,"PO"),atbDDD("J01XB01")]')),
      J(['MU', 'MU', 'g', [9, 9, 3, null, null], 9, 9]));
    const R = J([{ atc: 'J01XB01', quantity_mu: 18, route: 'IV' }, { atc: 'J01XB01', quantity_mu: 6, route: 'INH' }, { atc: 'J01XB01', quantity_g: 3, route: 'IV' }, { atc: 'J01XB01', quantity_mu: 9, route: '' }, { atc: 'A07AA10', quantity_mu: 9, route: 'PO' }, { atc: 'J01DB04', quantity_g: 6, route: 'IV' }]);
    t('atbQty / atbQtyLegacyMu / recDDD / atbQtyText: MU din quantity_mu; inregistrarea veche in grame = fara cantitate in MU, DDD null, afisata in grame; restul codurilor in grame',
      J(a.$('(' + R + ').map(function(r){return [atbQty(r),atbQtyLegacyMu(r),recDDD(r),atbQtyText(r)]})')),
      J([[18, false, 2, '18.0 MU'], [6, false, 2, '6.0 MU'], [null, true, null, '3.0g'], [9, false, null, '9.0 MU'], [9, false, 1, '9.0 MU'], [6, false, 2, '6.0g']]));
    const C = J([{ year: 2026, month: 1, atc: 'J01XB01', quantity_mu: 18, route: 'IV' }, { year: 2026, month: 1, atc: 'J01XB01', quantity_mu: 6, route: 'INH' }, { year: 2026, month: 2, atc: 'J01XB01', quantity_g: 3, route: 'IV' },
      { year: 2026, month: 2, atc: 'J01XB01', quantity_mu: 9, route: '' }, { year: 2026, month: 1, atc: 'J01DB04', quantity_g: 30, route: 'IV' }]);
    t('buildConsumMatrix: randuri pe cale in MU (IV, inhalator, cale necunoscuta), randul „(grams)” al inregistrarii vechi fara DDD; totalul fara ele; muLegacyN; MU fara cale in unkDoseByAtc',
      J(a.$('(function(){var m=buildConsumMatrix(' + C + ',2026,null,null,null,1000);return {rows:m.rows.map(function(r){return [r.name,r.totalG,r.unit,r.totalDDD]}),t:[m.totals.totalDDD,m.totals.muLegacyN,m.totals.unkDoseByAtc,m.totals.unkDoseG]}})()')),
      J({ rows: [['Cefazolin', 30, 'g', 10], ['Colistin (polymyxin E) (IV)', 18, 'MU', 2], ['Colistin (polymyxin E) (inhaled)', 6, 'MU', 2], ['Colistin (polymyxin E) (route unknown)', 9, 'MU', null], ['Colistin (polymyxin E) (grams)', 3, 'g', null]], t: [14, 1, { J01XB01: 9 }, 9] }));
    t('awareUnknownNote: MU fara cale (cu dozele OMS in MU) + inregistrarile vechi in grame, ambele limbi; „polimixina E” cu litera mare; dddRouteDoses in MU',
      J([a.$('awareUnknownNote(0,true,{J01XB01:9},1)'), ar.$('awareUnknownNote(0,false,{J01XB01:9},2)'), ar.$('dddMuLegacyNote(1,false)'), a.$('dddMuLegacyNote(0,true)'), ar.$('dddRouteDoses("J01XB01",false)')]),
      J(['9.0 MU of colistin (polymyxin E) without a known route of administration: the DDD cannot be calculated (WHO: 9 MU parenteral, 3 MU inhaled); not in the total DDD or the AWaRe percentages. 1 colistin record in grams: the WHO gives the DDD of colistin in million units (MU); re-enter the quantity in MU (until then the DDD is not calculated).',
        '9,0 MU de colistina (polimixina E) fara calea de administrare cunoscuta: DDD-ul nu se poate calcula (OMS: 9 MU parenteral, 3 MU inhalator); nu intra in DDD total si nici in procentele AWaRe. 2 inregistrari de colistina in grame: OMS da DDD-ul colistinei in milioane de unitati (MU); reintroduceti cantitatea in MU (pana atunci DDD-ul nu se calculeaza).',
        '1 inregistrare de colistina in grame: OMS da DDD-ul colistinei in milioane de unitati (MU); reintroduceti cantitatea in MU (pana atunci DDD-ul nu se calculeaza).', '', '9 MU parenteral, 3 MU inhalator']));
    t('importul: dddImportMuNote (randurile de colistina citite in grame), ambele limbi, singularul (1.0 D4: „its”, declarat); 0 = gol',
      J([a.$('dddImportMuNote(1,true)'), ar.$('dddImportMuNote(3,false)'), a.$('dddImportMuNote(0,true)')]),
      J(['1 colistin row with the quantity read in grams (the header of the quantity column does not say MU): the WHO gives the DDD of colistin in million units, so its DDD is not calculated. If the values are in million units, write “MU” in the column header.',
        '3 randuri de colistina cu cantitatea citita in grame (antetul coloanei de cantitate nu spune MU): OMS da DDD-ul colistinei in milioane de unitati, deci DDD-ul lor nu se calculeaza. Daca valorile sunt in milioane de unitati, scrie „MU” in antetul coloanei.', '']));
    t('importul (dddUnitCol / dddRowMu): MU din antetul coloanei de cantitate (MU, MUI, milioane, million) sau dintr-o coloana de unitate cu valoarea MU pe rand; grame, mg, UI nu',
      J(a.$('(function(){var H=["Sectie","ATC","Cantitate","UM"],o=[dddUnitCol(H),dddUnitCol(["ATC","Unit of measure"]),dddUnitCol(["ATC","U.M."]),dddUnitCol(["ATC","Unitati vandute"]),dddUnitCol(["ATC","Cantitate"])];'
        + '["Cantitate (MU)","Cantitate MUI","Cantitate (milioane UI)","Quantity (million units)","Cantitate (g)","Cantitate (mg)","Quantity","UI"].forEach(function(h){o.push(dddRowMu([h],[],0,-1))});'
        + '["MU","MUI","milioane UI","g","mg","UI",""].forEach(function(v){o.push(dddRowMu(H,["ATI","J01XB01","9",v],2,3))});return o})()')),
      J([3, 1, 1, -1, -1, true, true, true, true, false, false, false, false, true, true, true, false, false, false, false]));
    t('nicio citire a gramelor pentru DDD in afara helperilor: calcDDD nu primeste quantity_g in src/js; analysis.js trece prin recDDD; salvarea scrie quantity_mu la codurile in MU',
      J([/calcDDD\([^)]*quantity_g/.test(['consum_atb.js', 'analysis.js', 'rapoarte.js', 'dashboard.js', 'multian.js', 'statistici.js', 'obiective.js'].map(SRC).join('\n')), /recDDD\(r\)/.test(SRC('analysis.js')), /if\(atbUnit\(atc\)==='MU'\)rec\.quantity_mu=qty;else rec\.quantity_g=qty;/.test(SRC('consum_atb.js'))]),
      J([false, true, true]));
  }

  // ═════════════ 1.0 D4 (planul §14, varianta B): amfotericina B, DDD-ul dupa forma (35 mg conventionala, 210 mg formele lipidice) ═════════════
  sec('1.0 D4: J02AA01 dddForm {conv 0,035 g, lipid 0,21 g}; campul formulation; fara forma DDD necalculabil si spus; importul fara forma');
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' }), SRC = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
    t('atbDDD dupa forma: conventionala 0,035 g, lipidica 0,21 g, forma goala sau necunoscuta null; fara argument (afisare) 0,035 g; celelalte antimicotice neatinse',
      J(a.$('[atbDDD("J02AA01",undefined,"IV","conv"),atbDDD("J02AA01",undefined,"IV","lipid"),atbDDD("J02AA01",undefined,"IV",""),atbDDD("J02AA01",undefined,"IV","x"),atbDDD("J02AA01"),atbDDD("J02AC01",undefined,"IV","")]')),
      J([0.035, 0.21, null, null, 0.035, 0.2]));
    const C = J([{ year: 2026, month: 1, atc: 'J02AA01', quantity_g: 0.7, route: 'IV', formulation: 'conv' }, { year: 2026, month: 1, atc: 'J02AA01', quantity_g: 4.2, route: 'IV', formulation: 'lipid' },
      { year: 2026, month: 2, atc: 'J02AA01', quantity_g: 1.5, route: 'IV' }, { year: 2026, month: 2, atc: 'J02AA01', quantity_g: 0.35, route: 'IV', formulation: '' }]);
    t('recDDD si buildConsumMatrix: un rand pe forma (lipidica 20 DDD, conventionala 20 DDD, forma nealeasa fara DDD); inregistrarea veche fara camp = forma nealeasa; gramele fara forma in unkDoseByAtc',
      J(a.$('(function(){var L=' + C + ',m=buildConsumMatrix(L,2026,null,null,null,1000);return {rec:L.map(function(r){var d=recDDD(r);return d===null?null:Math.round(d*100)/100}),rows:m.rows.map(function(r){return [r.name,r.totalG,r.totalDDD===null?null:Math.round(r.totalDDD*100)/100]}),t:[Math.round(m.totals.totalDDD*100)/100,m.totals.unkDoseByAtc]}})()')),
      J({ rec: [20, 20, null, null], rows: [['Amphotericin B (lipid formulation)', 4.2, 20], ['Amphotericin B (conventional)', 0.7, 20], ['Amphotericin B (formulation not chosen)', 1.85, null]], t: [40, { J02AA01: 1.85 }] }));
    t('nota: amfotericina fara forma are fraza ei (forma, nu calea; fara procentele AWaRe), dupa fraza caii; ambele limbi',
      J([a.$('awareUnknownNote(0,true,{J02AA01:1.5,J01XX01:8},0)'), ar.$('awareUnknownNote(0,false,{J02AA01:1.5},0)')]),
      J(['8.0 g of fosfomycin without a known route of administration: the DDD cannot be calculated (WHO: 3 g oral, 8 g parenteral); not in the total DDD or the AWaRe percentages. 1.5 g of amphotericin B without the formulation (conventional or lipid): the DDD cannot be calculated (WHO: 0.035 g conventional, 0.21 g lipid formulations); not in the total DDD.',
        '1,5 g de amfotericina B fara forma (conventionala sau lipidica): DDD-ul nu se poate calcula (OMS: 0,035 g conventionala, 0,21 g formele lipidice); nu intra in DDD total.']));
    t('importul: dddImportNoFormNote, ambele limbi, singular si plural; 0 = gol',
      J([a.$('dddImportNoFormNote(2,true)'), ar.$('dddImportNoFormNote(1,false)'), a.$('dddImportNoFormNote(0,true)')]),
      J(['2 amphotericin B rows without the formulation (the WHO DDD is 35 mg conventional, 210 mg for lipid formulations): their DDD is not calculated until you edit the rows and choose the formulation.',
        '1 rand de amfotericina B fara forma (DDD-ul OMS e 35 mg conventionala, 210 mg formele lipidice): DDD-ul lui nu se calculeaza pana nu editezi randul si alegi forma.', '']));
    t('salvarea scrie formulation doar la codurile cu dddForm; dialogul arata campul doar pentru ele; nicio forma implicita',
      J([/if\(_itS&&_itS\.dddForm\)rec\.formulation=v\('f-form'\)/.test(SRC('consum_atb.js')), /_ffg\.style\.display=\(_itF&&_itF\.dddForm\)\?'':'none'/.test(SRC('consum_atb.js')), /<select id="f-form"[^>]*><option value="">—<\/option>/.test(SRC('consum_atb.js'))]),
      J([true, true, true]));
  }

  // ═════════════ 1.0 D5 (planul §14, completarea 2e Fable): formele inhalatorii — DDD necalculabil pe calea INH, spus cu dozele indexului ═════════════
  sec('1.0 D5: dddInhRef la aztreonam, tobramicina, amikacina, levofloxacina; calea INH = null, rand separat, fraza proprie');
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' });
    t('atbDDD: INH null la cele patru coduri; celelalte cai (IV, PO, fara cale) pe ddd; colistina inhalatorie ramane 3 MU',
      J(a.$('[["J01DF01","J01GB01","J01GB06","J01MA12"].map(function(c){return [atbDDD(c,undefined,"INH"),atbDDD(c,undefined,"IV"),atbDDD(c,undefined,"")]}),atbDDD("J01MA12",undefined,"PO"),atbDDD("J01XB01",undefined,"INH")]')),
      J([[[null, 4, 4], [null, 0.24, 0.24], [null, 1, 1], [null, 0.5, 0.5]], 0.5, 3]));
    const C = J([{ year: 2026, month: 1, atc: 'J01GB01', quantity_g: 2.4, route: 'IV' }, { year: 2026, month: 1, atc: 'J01GB01', quantity_g: 0.6, route: 'INH' }, { year: 2026, month: 1, atc: 'J01GB01', quantity_g: 0.24, route: '' }, { year: 2026, month: 2, atc: 'J01DF01', quantity_g: 0.45, route: 'INH' }]);
    t('buildConsumMatrix: randul „(inhaled)” fara DDD; restul tobramicinei (IV si fara cale) pe un rand, 0,24 g; gramele inhalatorii in unkDoseByAtc',
      J(a.$('(function(){var m=buildConsumMatrix(' + C + ',2026,null,null,null,1000);return {rows:m.rows.map(function(r){return [r.name,Math.round(r.totalG*100)/100,r.totalDDD===null?null:Math.round(r.totalDDD*100)/100]}),t:[Math.round(m.totals.totalDDD*100)/100,m.totals.unkDoseByAtc]}})()')),
      J({ rows: [['Tobramycin', 2.64, 11], ['Tobramycin (inhaled)', 0.6, null], ['Aztreonam (inhaled)', 0.45, null]], t: [11, { J01GB01: 0.6, J01DF01: 0.45 }] }));
    t('nota: fraza formelor inhalatorii (dozele indexului pe forma), separata de fraza caii necunoscute; ambele limbi',
      J([a.$('awareUnknownNote(0,true,{J01GB01:0.6,J01XX01:8},0)'), ar.$('awareUnknownNote(0,false,{J01GB06:1.2,J01MA12:0.5},0)')]),
      J(['8.0 g of fosfomycin without a known route of administration: the DDD cannot be calculated (WHO: 3 g oral, 8 g parenteral); not in the total DDD or the AWaRe percentages. 0.6 g of tobramycin by inhalation: the application does not calculate the DDD of the inhaled forms (WHO: 0.112 g inhalation powder, 0.3 g inhalation solution); not in the total DDD or the AWaRe percentages.',
        '1,2 g de amikacina, 0,5 g de levofloxacina pe cale inhalatorie: aplicatia nu calculeaza DDD-ul formelor inhalatorii (OMS: amikacina 0,59 g solutie de inhalat; levofloxacina 0,24 g solutie de inhalat); nu intra in DDD total si nici in procentele AWaRe.']));
  }

  // ═════════════ 1.0 D6 (constatarile Fable 1–4, deciziile userului din 02.12.2026): metronidazolul oral, numitorul AWaRe ECDC, amfotericina in
  // mesajul de actualizare, co-trimoxazolul verificat, obiectivul si Top 10 cu separatoarele limbii ═════════════
  sec('1.0 D6: P01AB01 si J01XD01 oral; awareInScope (definitia ECDC); dddAmfoNote; _objValueStr; Top 10');
  {
    const a = appCtx({ lang: 'en' }), ar = appCtx({ lang: 'ro' }), SRC = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', f), 'utf8');
    t('(a) metronidazol: J01XD01 oral = doza P01AB01 (2 g) si codul P01AB01; IV / fara cale 1,5 g, codul J01XD01; P01AB01 2 g, Access',
      J(a.$('[atbDDD("J01XD01",undefined,"PO"),atbDDD("J01XD01",undefined,"IV"),atbDDD("J01XD01",undefined,""),atbDDD("J01XD01"),atbDDD("P01AB01"),atcRouteCanon("J01XD01","Metronidazol","PO"),atcRouteCanon("J01XD01","Metronidazol","IV"),atcRouteCanon("J01XD01","Metronidazol",""),atbAWaRe("P01AB01"),atbLabel("P01AB01")]')),
      J([2, 1.5, 1.5, 1.5, 2, 'P01AB01', 'J01XD01', 'J01XD01', 'A', 'Metronidazole (oral)']));
    const M = J([{ year: 2026, month: 1, atc: 'J01XD01', atb_name: 'Metronidazol', quantity_g: 6, route: 'PO' }, { year: 2026, month: 1, atc: 'J01XD01', atb_name: 'Metronidazol', quantity_g: 3, route: 'IV' }, { year: 2026, month: 2, atc: 'P01AB01', quantity_g: 4, route: 'PO' }]);
    t('(a) buildConsumMatrix: J01XD01 oral pe randul „Metronidazole (oral)” (P01AB01) cu P01AB01; J01XD01 IV pe randul lui; recDDD 3 / 2 / 2; datele neschimbate',
      J(a.$('(function(){var L=' + M + ',m=buildConsumMatrix(L,2026,null,null,null,1000);return {rec:L.map(recDDD),rows:m.rows.map(function(r){return [r.atc,r.name,r.totalG,r.totalDDD]}),atc:L.map(function(r){return r.atc}).join()}})()')),
      J({ rec: [3, 2, 2], rows: [['P01AB01', 'Metronidazole (oral)', 10, 5], ['J01XD01', 'Metronidazole', 3, 2]], atc: 'J01XD01,J01XD01,P01AB01' }));
    t('(a) importul: codul P01AB01 si numele „Metronidazol (oral)” -> P01AB01, „Metronidazol” -> J01XD01; antibiograma (_labAtcBest) ramane pe J01XD01 in afara codului P01AB01 scris exact',
      J(a.$('[_dddMatchATC("P01AB01"),_dddMatchATC("Metronidazol (oral)"),_dddMatchATC("Metronidazol"),_labAtcBest("Metronidazol"),_labAtcBest("Metronidazol (oral)"),_labAtcBest("P01AB01")]')),
      J(['P01AB01', 'P01AB01', 'J01XD01', 'J01XD01', 'J01XD01', 'P01AB01']));
    t('(b) awareInScope: J01 si codurile non-J01 din Table 2 ECDC (A07AA01, 04-06, 08-13, J04AB02-04, P01AB01-08); nu A07AA02 / 07, J04AC01, J02, J05, P01AB09',
      J(a.$('["J01CA04","A07AA01","A07AA09","A07AA13","A07AA02","A07AA07","J04AB02","J04AB04","J04AB05","J04AC01","P01AB01","P01AB08","P01AB09","J02AC01","J05AB01"].map(awareInScope)')),
      J([true, true, true, true, false, false, true, true, false, false, true, true, false, false, false]));
    // fixtura: cefazolina 30 g (10 DDD A), vancomicina orala 20 g (10 W), rifampicina 6 g (10 W), metronidazol oral J01XD01 20 g (10 A), fluconazol 2 g (10, X)
    const F = J([{ year: 2026, month: 1, atc: 'J01DB04', quantity_g: 30, route: 'IV' }, { year: 2026, month: 1, atc: 'A07AA09', quantity_g: 20, route: 'PO' }, { year: 2026, month: 1, atc: 'J04AB02', quantity_g: 6, route: 'PO' },
      { year: 2026, month: 1, atc: 'J01XD01', atb_name: 'Metronidazol', quantity_g: 20, route: 'PO' }, { year: 2026, month: 1, atc: 'J02AC01', quantity_g: 2, route: 'PO' }]);
    t('(b) procentele pe numitorul ECDC: Access 50 %, Watch 50 % (pana la 1.0, doar J01: Access 100 %); fluconazolul in afara; pagina (matricea) si analiza dau acelasi procent',
      J(a.$('(function(){var L=' + F + ',t=buildConsumMatrix(L,2026,null,null,null,1000).totals;var R=analyzeATB(L,[],0,null);return [Math.round(t.j01DDD),Math.round(t.pctAccess),Math.round(t.pctWatch),Math.round(t.totalDDD),R.narrative.filter(function(x){return /AWaRe classification/.test(x)})[0]]})()')),
      J([40, 50, 50, 50, 'AWaRe classification (WHO): Access 50.0%, Watch 50.0%, Reserve 0.0%.']));
    t('(b) niciun loc nu mai filtreaza procentele AWaRe pe „J01” scris de mana: matricea, medicii, analiza, Raportul Anual, obiectivul trec prin awareInScope; eticheta dashboard-ului',
      J([/startsWith\('J01'\)/.test(SRC('consum_atb.js')), (SRC('consum_atb.js') + SRC('analysis.js') + SRC('rapoarte.js')).split("indexOf('J01')===0").length - 1, /awareInScope/.test(SRC('obiective.js')), /% Access \(DDD J01\)</.test(SRC('dash_situatia.js')), /din DDD J01 si AWaRe non-J01/.test(SRC('dash_situatia.js'))]),
      J([false, 1, true, false, true]));   // „J01” scris o singura data: in awareInScope
    const AM = J([{ atc: 'J02AA01', quantity_g: 1 }, { atc: 'J02AA01', quantity_g: 1, formulation: '' }, { atc: 'J02AA01', quantity_g: 1, formulation: 'lipid' }, { atc: 'J02AA01', quantity_g: 1, _deleted: true }, { atc: 'J01CA04', route: 'IV' }]);
    t('(c) dddIvCount numara amfotericina B fara forma (fara sterse); dddAmfoNote doar cu N > 0, singular si plural, ambele limbi',
      J([a.$('dddIvCount(' + AM + ')'), a.$('dddAmfoNote(dddIvCount(' + AM + '),true)'), ar.$('dddAmfoNote({amfo:1},false)'), a.$('dddAmfoNote({amfo:0},true)'), /dddAmfoNote\(dddIv,isEN\)/.test(SRC('init.js'))]),
      J([{ n: 1, perCod: { J01CA04: 1 }, amfo: 2 },
        '2 amphotericin B consumption records without the formulation: from 1.0 the DDD of amphotericin B depends on the formulation (WHO: 35 mg conventional, 210 mg lipid formulations), so their DDD is no longer calculated until you edit them and choose the formulation.',
        '1 inregistrare de consum de amfotericina B fara forma: de la 1.0 DDD-ul amfotericinei B depinde de forma (OMS: 35 mg conventionala, 210 mg formele lipidice), deci DDD-ul ei nu se mai calculeaza pana nu o editati si alegeti forma.', '', true]));
    t('(d) co-trimoxazol 1,92 g (lista produselor combinate: 4 comprimate de 0,4 g + 80 mg); oral si parenteral',
      J(a.$('[atbDDD("J01EE01"),atbDDD("J01EE01",undefined,"PO"),atbDDD("J01EE01",undefined,"IV")]')), J([1.92, 1.92, 1.92]));
    t('(e) _objValueStr cu formatul paginii Obiective (fn): 63,04 / 63.04, 71,429 (nu 63 / 63.1)',
      J([ar.$('_objValueStr({_currentValue:63.04})'), a.$('_objValueStr({_currentValue:63.04})'), ar.$('_objValueStr({_currentValue:71.42857})'), ar.$('_objValueStr({_currentValue:5568.7})')]),
      J(['63,04', '63.04', '71,429', '5.568,7']));
    t('(f) Raportul Anual, Top 10: DDD si DDD / 100 zile-pacient cu fnd (separatoarele limbii), ca trimestrialul',
      J([/top10\.map\(function\(s,i\)\{var nd0=s\.g>0&&!s\.ddd;return wTblRow\(\[s\.name,nd0\?'—':fnd\(s\.ddd,1\),!nd0&&totalOmZile>0\?fnd\(s\.ddd\/totalOmZile\*100,2\)/.test(SRC('rapoarte.js'))]), J([true]));
  }

  // ═════════════ 1.0 G5-f: singularul in naratiunea IAAM; fnd in alertele romanesti ═════════════
  {
    const a = appCtx({ lang: 'en' }), fs = require('fs'), P = require('path'), an = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'analysis.js'), 'utf8');
    // 1.0 G5 (2d Fable): „de” la 00 si 20–99; asteptarea „38 cazuri” schimbata, declarat
    t('_cas: 1 case / 1 caz; 0 si 2 la plural; „de” in romana la 20–99 si 00 (nu la 0, 1–19, 101–119)',
      J(a.$('[_cas(1,true),_cas(2,true),_cas(0,true),_cas(38,true),_cas(1,false),_cas(0,false),_cas(11,false),_cas(19,false),_cas(20,false),_cas(38,false),_cas(100,false),_cas(101,false),_cas(119,false),_cas(120,false)]')),
      J(['1 case', '2 cases', '0 cases', '38 cases', '1 caz', '0 cazuri', '11 cazuri', '19 cazuri', '20 de cazuri', '38 de cazuri', '100 de cazuri', '101 cazuri', '119 cazuri', '120 de cazuri']));
    // 1.0 G5 (punctul 3 Fable): „de” la numerale, o singura functie (helpers.js), aplicata in naratiuni si documente
    t('roNum / _roDe: „de” la 20–99 si la 00 (nu la 0, 1–19, 101–119); singularul la 1; un numar cu zecimale fara „de”',
      J(a.$('[1,2,19,20,21,100,101,120].map(function(n){return roNum(n,"cazuri","caz")}).concat([roNum(0,"probe","proba"),roNum(1,"teste"),_roDe(7.5),_roDe("38"),_roDe(-25)])')),
      J(['1 caz', '2 cazuri', '19 cazuri', '20 de cazuri', '21 de cazuri', '100 de cazuri', '101 cazuri', '120 de cazuri', '0 probe', '1 teste', false, true, true]));
    t('naratiunile si documentele trec prin roNum / _roDe (analysis.js: introducerea IAAM, sectia, probele, auditurile, participantii, focarul, MDR; rapoarte.js: teste, „Din … cazuri”, titlul analizei autocontrolului; varsta din fisa IAAM nu: caseta are latime fixa)',
      J([/raportate '\+n\+\(_roDe\(n\)\?' de':''\)\+' cazuri de infectii/.test(an), /roNum\(n,'probe microbiologice'\)/.test(an), /roNum\(_naud,'audituri IPC'\)/.test(an),
         /roNum\(totalParticipanti,'participanti','participant'\)/.test(an), /roNum\(mdr,'cazuri MDR','caz MDR'\)/.test(an), /'\+(hR|topSec\[1\]|d\.n|ia\.length|mdr|audits\.length|totalParticipanti)\+' (cazuri|audituri|participanti|probe)\b/.test(an)]),
      J([true, true, true, true, true, false]));
    // 1.0 G5 (punctul 2a / 2b Fable): fraza de singular in ambele limbi; „de” la sesiuni
    {
      const ar = appCtx({ lang: 'ro' }), N = [0, 1, 2, 24];
      const run = (c, f) => c.$('(function(){A.year=2026;CFG.hospital_name="H";var o=[];' + f + ';return o})()');
      const ia = 'N.forEach(function(n){o.push(analyzeIAAM(Array.apply(null,Array(n)).map(function(){return {}}),null,null,0,[],null,null).narrative[0])})'.replace('N', J(N));
      const au = 'N.forEach(function(n){o.push(analyzeAutocontrol(Array.apply(null,Array(n)).map(function(_,i){return {result:i?"neconform":"conform"}}),null,null).narrative[0])})'.replace('N', J(N));
      const ad = 'N.forEach(function(n){if(n)o.push(analyzeAudituri(Array.apply(null,Array(n)).map(function(){return {compliance_pct:90,audit_type:"x"}}),null).narrative.slice(0,2).join(" | "))})'.replace('N', J(N));
      const tr = 'N.forEach(function(n){if(n)o.push(analyzeInstruiri(Array.apply(null,Array(n)).map(function(){return {participants:[1]}}),null).narrative[0])})'.replace('N', J(N));
      t('analyzeIAAM: 0 / 1 / 2 / 24 cazuri, ambele limbi (singularul cu verb si acord)', J([run(a, ia), run(ar, ia)]),
        J([['In 2026, 0 healthcare-associated infection (HAI) cases were identified and reported at H.',
            'In 2026, 1 healthcare-associated infection (HAI) case was identified and reported at H, with no identified organism.',
            'In 2026, 2 healthcare-associated infection (HAI) cases were identified and reported at H, none with an identified organism.',
            'In 2026, 24 healthcare-associated infection (HAI) cases were identified and reported at H, none with an identified organism.'],
          ['In anul 2026, la nivelul H au fost identificate si raportate 0 cazuri de infectii asociate asistentei medicale (IAAM).',
            'In anul 2026, la nivelul H a fost identificat si raportat 1 caz de infectie asociata asistentei medicale (IAAM), fara germen identificat.',
            'In anul 2026, la nivelul H au fost identificate si raportate 2 cazuri de infectii asociate asistentei medicale (IAAM), niciunul cu germen identificat.',
            'In anul 2026, la nivelul H au fost identificate si raportate 24 de cazuri de infectii asociate asistentei medicale (IAAM), niciunul cu germen identificat.']]));
      t('analyzeAutocontrol: 0 / 1 / 2 / 24 probe si conforme / neconforme la singular, ambele limbi', J([run(a, au).map(x => x.split('. Overall')[0] + ' ' + (x.match(/\(([^)]*)\)\.$/) || [])[1]), run(ar, au).map(x => x.split('. Rata')[0] + ' ' + (x.match(/\(([^)]*)\)\.$/) || [])[1])]),
        J([['In 2026, 0 microbiological samples were collected 0 compliant, 0 non-compliant', 'In 2026, 1 microbiological sample was collected 1 compliant, 0 non-compliant',
            'In 2026, 2 microbiological samples were collected 1 compliant, 1 non-compliant', 'In 2026, 24 microbiological samples were collected 1 compliant, 23 non-compliant'],
          ['In anul 2026, au fost recoltate 0 probe microbiologice 0 conforme, 0 neconforme', 'In anul 2026, a fost recoltata 1 proba microbiologica 1 conforma, 0 neconforme',
            'In anul 2026, au fost recoltate 2 probe microbiologice 1 conforma, 1 neconforma', 'In anul 2026, au fost recoltate 24 de probe microbiologice 1 conforma, 23 neconforme']]));
      // 1.0 G5 (2a, 2b Fable): fara „de” in paranteza (asteptarea „23 de neconforme” schimbata, declarat); fara probe, rata „—” si in ramura anului
      t('analyzeAutocontrol: fara probe, rata globala „—” (nu „0,0 %”), ambele limbi, ambele ramuri', J([run(a, 'o.push(analyzeAutocontrol([],null,null).narrative[0])'), run(ar, 'o.push(analyzeAutocontrol([],null,null).narrative[0])'), run(ar, 'o.push(analyzeAutocontrol([],null,{ro:"T3",en:"Q3"}).narrative[0])')].map(x => /—/.test(x[0]) && !/0[.,]0 ?%/.test(x[0]))), J([true, true, true]));
      t('analyzeAudituri: 1 / 2 / 24 audituri (fraza si randul pe categorie), ambele limbi', J([run(a, ad), run(ar, ad)]),
        J([['In 2026, 1 IPC audit was carried out. Mean compliance: 90.0%. | - x: 1 audit, mean compliance 90%.', 'In 2026, 2 IPC audits were carried out. Mean compliance: 90.0%. | - x: 2 audits, mean compliance 90%.',
            'In 2026, 24 IPC audits were carried out. Mean compliance: 90.0%. | - x: 24 audits, mean compliance 90%.'],
          ['In 2026 a fost realizat 1 audit IPC. Complianta medie: 90,0 %. | - x: 1 audit, complianta medie 90 %.', 'In 2026 au fost realizate 2 audituri IPC. Complianta medie: 90,0 %. | - x: 2 audituri, complianta medie 90 %.',
            'In 2026 au fost realizate 24 de audituri IPC. Complianta medie: 90,0 %. | - x: 24 de audituri, complianta medie 90 %.']]));
      t('analyzeInstruiri: 1 / 2 / 24 sesiuni („de” la 24), participantii la singular, ambele limbi', J([run(a, tr), run(ar, tr)]),
        J([['In 2026, 1 training session was held, with 1 participant.', 'In 2026, 2 training sessions were held, with 2 participants.', 'In 2026, 24 training sessions were held, with 24 participants.'],
          ['In 2026 a fost realizata 1 sesiune de instruire, cu 1 participant.', 'In 2026 au fost realizate 2 sesiuni de instruire, cu 2 participanti.', 'In 2026 au fost realizate 24 de sesiuni de instruire, cu 24 de participanti.']]));
    }
    t('_dddRecOrNull (ce pleaca la AI): fosfomicina fara cale = null, nu 0; cu cale si alte coduri = DDD-ul; _dddRec ramane 0 pentru sume',
      J(a.$('[_dddRecOrNull({atc:"J01XX01",quantity_g:8}),_dddRecOrNull({atc:"J01XX01",quantity_g:24,route:"PO"}),_dddRecOrNull({atc:"J01DB04",quantity_g:45}),_dddRec({atc:"J01XX01",quantity_g:8})]')),
      J([null, 8, 15, 0]));
    t('ai.js: ddd_value din _dddRecOrNull (ce nu se poate calcula lipseste)', /ddd_value:_dddRecOrNull\(r\)/.test(fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'ai.js'), 'utf8')), true);
    t('alertele romanesti cu zecimale prin fnd (conformitatea autocontrolului, conformitatea medie a auditurilor), nu toFixed cu punct',
      J([/'Conformitate '\+fnd\(confRate,1\)/.test(an), /'Complianta medie audituri sub 80%: '\)\+fnd\(avg,1\)/.test(an), /'Conformitate '\+confRate\.toFixed|sub (80|90)%: '\)\+avg\.toFixed/.test(an)]), J([true, true, false]));
    const cs5 = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'consum_atb.js'), 'utf8'), bj = fs.readFileSync(P.join(__dirname, '..', 'build.js'), 'utf8');
    t('pragurile fara sursa au iesit: alerta deseurilor (1,5 kg / zi-pacient), „Reserve > 10 %”, „> 80 DDD/100”; sectiunea „Recomandari” din Word-ul consumului nu mai exista',
      J([/indicator>1\.5/.test(an), /pctReserve>10/.test(cs5), /dddPer100>80/.test(cs5), /'Recomandari'/.test(cs5)]), J([false, false, false, false]));
    t('textul static romanesc din index.html primeste la build varianta englezeasca: pilula de sincronizare, reconectarea (cu numele fisierului din COUNTRY), trei titluri',
      J([/'<span id="sync-text">Not synced<\/span>'/.test(bj), /'id="sync-reconnect-desc">Select ' \+ COUNTRY\.app\.dataFileName \+ ' again<\/span>'/.test(bj), (bj.match(/id="btn-(dark|save|bkp)"'\]/g) || []).length]), J([true, true, 3]));
    t('alerta de crestere IAAM compara aceleasi luni (hR), nu totalul anului (n)', J([/de la '\+prevN\+' la '\+_cas\(hR,false\)/.test(an), /de la '\+prevN\+' la '\+n\+' cazuri/.test(an)]), J([true, false]));
  }

  // ═════════════ 1.0 G5-g: aliasurile de germeni ca regula pe GERMENI_LIST (initiala genului + specia; „Gen spp.” -> nespecificat) ═════════════
  {
    const a = appCtx({ lang: 'en' }), fs = require('fs'), P = require('path');
    const r = a.$('(function(){var it=[].concat.apply([],GERMENI_LIST.map(function(g){return g.items})),bad=[],forms={},n=0,nsp=0,nspBad=[];' +
      'it.forEach(function(x){var b=_germBinom(x.n);if(!b)return;var f=b[0].charAt(0).toUpperCase()+". "+b[1];(forms[f]=forms[f]||[]).push(x.c)});' +
      'Object.keys(forms).forEach(function(f){n++;var m=_labMatchGerm(f);if(forms[f].length!==1||!m||m.c!==forms[f][0])bad.push(f+"="+(m&&m.c))});' +
      'it.forEach(function(x){var g=/^([A-Z][a-z]+) spp\\.? nespecificati?$/.exec(x.n);if(!g)return;nsp++;var m=_labMatchGerm(g[1]+" spp.");if(!m||m.c!==x.c)nspBad.push(g[1])});' +
      'return {forms:n,bad:bad,nsp:nsp,nspBad:nspBad}})()');
    t('(G5-g) pe toata lista: fiecare binom „Gen specie” are forma scurta „G. specie” care il gaseste, fara nicio forma ambigua; fiecare gen cu intrare „nespecificat” o gaseste din „Gen spp.”',
      J(r), J({ forms: 62, bad: [], nsp: 15, nspBad: [] }));
    t('(G5-g) exemple: E. coli / E.coli / E coli -> ESCCOL; K. pneumoniae -> KLEPNE; Klebsiella spp. / sp -> KLENSP; „Es coli”, „X. foo” -> null (numele laboratorului ramane)',
      J(a.$('["E. coli","E.coli","E coli","K. pneumoniae","Klebsiella spp.","Klebsiella sp","Es coli","X. foo"].map(function(q){var m=_labMatchGerm(q);return m?m.c:null})')),
      J(['ESCCOL', 'ESCCOL', 'ESCCOL', 'KLEPNE', 'KLENSP', 'KLENSP', null, null]));
    // demo-urile nu se schimba: niciun nume de germen din ele nu are forma „G. specie” sau „Gen spp.” (deci nu ajunge la regulile noi)
    const names = new Set();['demo_data.json', 'demo_data_en.json'].forEach(f => { const d = JSON.parse(fs.readFileSync(P.join(__dirname, f), 'utf8'));
      (d.lab_isolates || []).forEach(x => names.add(String(x.organism || x.germ || x.germen || ''))); (d.iaam || []).forEach(x => (x.germs || x.germeni || []).forEach(g => names.add(String(g.name || g.n || '')))); });
    t('(G5-g) demo-urile nu ating regulile noi (niciun „G. specie” / „Gen spp.” printre numele lor de germeni)',
      J([names.size > 0, [...names].filter(n => /^[A-Za-z](?:\.\s*|\s+)[A-Za-z]{3,}\b/.test(n) || /^[A-Za-z]+\s+spp?\.?$/i.test(n))]), J([true, []]));
  }

  // ═════════════ 1.0 G5-h (P11): profiles/TEMPLATE.json — profilul gol, generat din PROFILE_SCHEMA ═════════════
  {
    const a = appCtx({ lang: 'en' }), fs = require('fs'), P = require('path'), cp = require('child_process');
    let chk = 0; try { cp.execFileSync(process.execPath, [P.join(__dirname, 'eu-tools', 'profile_template.js'), '--check'], { stdio: 'pipe' }); } catch (e) { chk = e.status || 1; }
    const txt = fs.readFileSync(P.join(__dirname, '..', 'profiles', 'TEMPLATE.json'), 'utf8');
    const r = a.$('(function(t){var o=JSON.parse(t),keys=[].concat.apply([],PROFILE_SCHEMA.map(function(g){return g.fields.map(function(f){return f.key})})),v=profileParseFile(t,true);' +
      'return [Object.keys(o.profile).join()===keys.join(),v.ok,v.errors.length,v.unknown.length]})(' + J(txt) + ')');
    const au = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'audituri.js'), 'utf8'), da = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'data_atb.js'), 'utf8');
    t('(K10) titlurile h3 ale formularelor de audit sunt neutre, cu punctul categoriei inainte (4 locuri); (K11) grupul „Alte antibacteriene (J01X)”',
      J([/<h3 style="margin:0;color:'\+_audCatColor/.test(au), (au.match(/<h3 (?:style="margin:0"|class="aud-m0")>'\+_audCatDot\(/g) || []).length, /'Other antibacterials \(J01X\)':'Alte antibacteriene \(J01X\)'/.test(da)]), J([false, 4, true]));
    // J7b (sistemul J): un tag cu doua atribute class pierde tacut al doilea (browserul il ignora), deci clasa mutata din style= nu se aplica
    const dupCls = fs.readdirSync(P.join(__dirname, '..', 'src', 'js')).filter(f => f.endsWith('.js')).reduce((acc, f) => acc.concat((fs.readFileSync(P.join(__dirname, '..', 'src', 'js', f), 'utf8').match(/<[a-zA-Z0-9]+[^<>]*?\sclass="[^"]*"[^<>]*?\sclass="/g) || []).map(m => f + ': ' + m.slice(0, 60))), []);
    t('(J7b) niciun tag cu doua atribute class in src/js (al doilea e ignorat de browser)', J(dupCls), J([]));
    t('(P11) profiles/TEMPLATE.json la zi cu PROFILE_SCHEMA (profile_template.js --check); toate cheile, in ordinea schemei; importul il accepta, fara erori si fara chei necunoscute',
      J([chk].concat(r)), J([0, true, true, 0, 0]));
  }

  // ═════════════ 1.0+ J2a: expirarea avizului de biocid, o singura regula (bioAvizState / bioAvizLatest) ═════════════
  // test_pure ruleaza pe Europe/Bucharest (randul 15); orele de mai jos sunt LOCALE (fara „Z”). Independenta de fus a fost verificata separat,
  // cu acelasi set rulat sub UTC, America/New_York si Asia/Tokyo (nota commitului J2a).
  sec('1.0+ J2a: bioAvizState (ziua locala, 0..30 de zile = expira curand) pe pagina Biocide, in clopotel si pe dashboard');
  {
    const a = appCtx({ lang: 'en' }), fs = require('fs'), P = require('path');
    const ST = '["2026-03-09","2026-03-10","2026-03-11","2026-04-09","2026-04-10","","nu e data","10.03.2026"].map(function(d){return String(bioAvizState(d))}).join(" ")';
    const want = 'expired soon soon soon valid null null soon';
    t('ziua expirarii = expira curand (nu expirat), ziua de dupa = expirat; ziua a 30-a inclusa, a 31-a valabil; fara data / neparsabila = null; Z.L.AAAA citita — la 00:30',
      a.at('2026-03-10T00:30:00', () => a.$(ST)), want);
    t('aceleasi stari la 23:30 (aceeasi zi locala)', a.at('2026-03-10T23:30:00', () => a.$(ST)), want);
    t('peste schimbarea orei (29.03.2026): azi 20.03, 19.04 = ziua a 30-a (expira curand), 20.04 = valabil',
      a.at('2026-03-20T00:30:00', () => a.$('[bioAvizState("2026-04-19"),bioAvizState("2026-04-20")].join(" ")')), 'soon valid');
    t('bioAvizLatest: avizul cu expirarea cea mai noua; null fara avize',
      a.$('[bioAvizLatest([{nr:"A",date_expiry:"2026-01-01"},{nr:"B",date_expiry:"2027-05-01"},{nr:"C",date_expiry:""}]).nr,String(bioAvizLatest([])),String(bioAvizLatest())].join(" ")'), 'B null null');
    // regula veche a dashboard-ului: parseDate, < azi = expirat, < azi + 31*86400000 ms = expira curand
    const OLD = k0 => '(function(){var t0=todayStart(),bad=[];for(var k=-3;k<=40;k++){var d=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+k),s=dateISO(d),e=parseDate(s),' +
      'old=e<t0?"expired":e<new Date(t0.getTime()+31*86400000)?"soon":"valid";if(old!==bioAvizState(s))bad.push(k+":"+old+"->"+bioAvizState(s))}return bad.join(",")||"aceleasi"})()';
    t('dashboard-ul: fara schimbare de ora in fereastra (10.05), regula lui veche si bioAvizState dau aceeasi stare pe 44 de zile (-3 .. 40)',
      a.at('2026-05-10T12:00:00', () => a.$(OLD())), 'aceleasi');
    // declarat in J2a: regula veche numara in milisecunde (31 * 24 h), deci peste trecerea la ora de vara ziua a 31-a cadea inca sub prag
    // (regula „diferentele de zile pe epoch se rotunjesc”, CLAUDE.md); bioAvizState numara zile intregi
    t('dashboard-ul, peste trecerea la ora de vara (azi 10.03): singura diferenta e ziua a 31-a, „expira curand” -> „valabil” (defectul vechi, declarat)',
      a.at('2026-03-10T12:00:00', () => a.$(OLD())), '31:soon->valid');
    t('clopotelul (getBioExpiredAvize): expirat / expira curand / nimic, dupa aceeasi regula; produsul scos din stoc nu intra',
      a.at('2026-03-10T23:30:00', () => a.$('(function(){var o=CFG.biocide_products;CFG.biocide_products=[{name:"P1",avize:[{nr:"1",date_expiry:"2026-03-09"},{nr:"2",date_expiry:"2026-03-10"},{nr:"3",date_expiry:"2026-04-10"}]},' +
        '{name:"P2",in_stock:false,avize:[{nr:"4",date_expiry:"2026-03-01"}]}];var r=getBioExpiredAvize().map(function(x){return x.aviz+":"+x.status}).join(" ");CFG.biocide_products=o;return r})()')), '1:expired 2:expiring');
    const bio = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'biocide.js'), 'utf8'), dash = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'dashboard.js'), 'utf8');
    t('nicio stare de aviz calculata altfel: biocide.js fara new Date(…date_expiry) si fara „now + 30 de zile”; bioAvizState in 6 locuri (J2b: +1, banda avizelor de pe pagina); dashboard-ul il cheama',
      J([/new Date\([^)]*date_expiry/.test(bio), /Date\.now\(\)\+30\*86400000/.test(bio), (bio.match(/bioAvizState\(/g) || []).length - 1, /bioAvizState\(latest\.date_expiry\)/.test(dash), /_soon/.test(dash)]),
      J([false, false, 6, true, false]));
  }

  // ═════════════ Probe 2026-12-13 (P3): povestea modulelor Autocontrolului (autocontrol.js, _acStoryHTML) ═════════════
  {
    sec('povestea Autocontrolului: lunile, limita insiruirilor, frazele fara continut, zero nu e rosu');
    const st = ro, M = (q, m) => st.$('(function(){var o=_autoQ;_autoQ=' + J(q) + ';var r=_acStoryMonths(' + J(m) + ');_autoQ=o;return r.join("-")})()');
    t('lunile: anul complet taiat la ultima luna cu date (sep); trimestrul 2 intreg; trimestrul 4 fara date ramane oct–dec', [M('all', [1, 5, 9]), M('2', [4, 6]), M('4', [])].join(' '), '1-9 4-6 10-12');
    t('lunile: in T3 o luna cu date in afara trimestrului nu muta capatul', M('3', [7, 11]), '7-7');
    const base = { isEN: false, fam: 'micro', act: '_acCard', per: 'ian–sep 2026', perP: 'ian–sep 2025', rec: 0, cov: { sec: 12, secT: 12, col: 13, colT: 13 } };
    const H = o => st.$('_acStoryHTML(' + J(Object.assign({}, base, o)) + ')');
    const cols = [['A', 5], ['B', 4], ['C', 3], ['D', 1]], secs = [['S1', 2], ['S2', 1]];
    const h1 = H({ cur: { n: 100, conf: 90, nc: 10, pct: 90 }, prev: { n: 100, conf: 80, nc: 20, pct: 80 }, cols, secs, rec: 3 });
    const paras = x => (x.match(/<p>/g) || []).length, names = x => (x.match(/class="ac-st-wn">/g) || []).length;
    t('limita: titlul + cel mult patru fraze; cel mult doua nume pe coloana, restul „si inca 2 tipuri de proba” ca link spre neconforme',
      J([(h1.match(/<h3>/g) || []).length, paras(h1), names(h1), /si <a [^>]*_acCard\('nc'\)[^>]*>inca 2 tipuri de proba<\/a>/.test(h1)]), J([1, 4, 2, true]));
    t('limita: cu doua sectii nu apare „si inca”', /S1<\/span> \(2\) si <span class="ac-st-b">S2<\/span> \(1\)\./.test(h1), true);
    t('comparatia: titlul „in crestere fata de anul trecut”; cifra „▲ 10 puncte procentuale fata de ian–sep 2025”; „tot atatea cate in ian–sep 2025”',
      J([/in crestere fata de anul trecut/.test(h1), /▲ 10 puncte procentuale fata de ian–sep 2025/.test(h1), /tot atatea cate in ian–sep 2025/.test(h1)]), J([true, true, true]));
    const h0 = H({ cur: { n: 50, conf: 50, nc: 0, pct: 100 }, prev: null, cols: [], secs: [], rec: 0 });
    t('fara neconformitati si fara repetari: frazele (2) si (3) nu se scriu; „toate conforme”; nicio comparatie fara anul trecut',
      J([paras(h0), /toate conforme/.test(h0), /anul trecut|2025/.test(h0)]), J([2, true, false]));
    t('un zero nu e rosu: neconforme 0 si „se repeta” 0 fara clasa de alarma; procentul 100 verde', J([/ac-st-f-al/.test(h0), /ac-st-f-ok/.test(h0)]), J([false, true]));
    const hn = H({ cur: { n: 0, conf: 0, nc: 0, pct: 0 }, prev: { n: 30, conf: 30, nc: 0, pct: 100 }, cols: [], secs: [], rec: 0 });
    t('fara nicio proba in perioada: doar titlul „nicio proba inregistrata”, fara acoperire, procentul „—”', J([paras(hn), /nicio proba inregistrata/.test(hn), /class="nd"/.test(hn)]), J([0, true, true]));
    const hc = H({ cur: { n: 10, conf: 10, nc: 0, pct: 100 }, prev: null, cols: [], secs: [], cov: { sec: 9, secT: 12, col: 12, colT: 13 } });
    t('acoperirea: „3 din 12 sectii si 1 din 13 tipuri de proba nu au nicio proba in perioada” + linkul spre panou', J([/3 din 12 sectii<\/span> si <span class="ac-st-wn">1 din 13 tipuri de proba<\/span> nu au nicio proba in perioada/.test(hc), /_acCard\('cov'\)/.test(hc)]), J([true, true]));
    const hr = H({ cur: { n: 10, conf: 9, nc: 1, pct: 90 }, prev: null, cols: [['A', 1]], secs: [['S1', 1]], rec: 1 });
    t('singular: „1 neconforma”, „se repeta in 1 loc”', J([/1 neconforma</.test(hr), /se repeta in 1 loc</.test(hr)]), J([true, true]));
    const he = en.$('_acStoryHTML(' + J(Object.assign({}, base, { isEN: true, fam: 'uv', act: '_uvCard', per: 'Jan–Sep 2026', perP: 'Jan–Sep 2025', cur: { n: 40, conf: 30, nc: 10, pct: 75 }, prev: { n: 43, conf: 29, nc: 14, pct: 67.4 }, cols, secs })) + ')');
    t('engleza (UV): „40 checks were done (43 in Jan–Sep 2025): 30 passed and 10 failed”; „and 2 more surfaces”',
      J([/40 checks<\/b> were done \(43 in Jan–Sep 2025\): <span class="ac-st-ok">30 passed<\/span> and <a[^>]*>10 failed<\/a>/.test(he), /and <a[^>]*>2 more surfaces<\/a>/.test(he)]), J([true, true]));
  }

  // ═════════════ Probe 2026-12-15 (P5): povestea paginii principale a Autocontrolului (autocontrol.js, _acHomeStoryHTML) ═════════════
  {
    sec('povestea paginii principale: toate familiile, limita, frazele fara continut, zero nu e rosu, fara date');
    const HS = (micro, uv, nsec) => ro.$('(function(){var oS=CFG.sections,oY=A.year,oG=_autoChartGrp,oQ=_autoQ;' +
      'CFG.sections=[];for(var i=1;i<=' + nsec + ';i++)CFG.sections.push({id:"s"+i,name:"S"+i});A.year=2026;_autoChartGrp="all";_autoQ="all";' +
      'var mk=function(k,rows,bad){var f={k:k,data:rows,year:rows,n:rows.length,nc:0,conf:0,bySec:{},bad:bad,ok:function(r){return !bad(r)}};' +
      'rows.forEach(function(r){if(bad(r))f.nc++;else f.conf++;var b=f.bySec[r.section]||(f.bySec[r.section]={n:0,last:""});b.n++});f.pct=f.n?Math.round(f.conf/f.n*1000)/10:0;return f};' +
      'var F=[mk("micro",' + J(micro) + ',function(r){return r.result!=="conform"}),mk("atp",[],function(){return false}),mk("prot",[],function(){return false}),' +
      'mk("uv",' + J(uv) + ',function(r){return r.result!=="pass"})];var h=_acHomeStoryHTML(F,CFG.sections,false);' +
      'CFG.sections=oS;A.year=oY;_autoChartGrp=oG;_autoQ=oQ;return h})()');
    const mi = (sec, res, m, pt) => ({ section: sec, result: res, month: m, quarter: Math.ceil(m / 3), probe_type: pt || 'pt1', date: '2026-0' + m + '-10' });
    const micro = [mi('s1', 'neconform', 2), mi('s1', 'neconform', 5), mi('s2', 'neconform', 3, 'pt2'), mi('s3', 'neconform', 4, 'pt3'), mi('s4', 'conform', 4), mi('s4', 'conform', 6)];
    const uv = [{ section: 's2', result: 'fail', date: '2026-03-10', surface: 'x' }, { section: 's1', result: 'pass', date: '2026-07-01', surface: 'x' }];
    const h1 = HS(micro, uv, 6), paras = x => (x.match(/<p>/g) || []).length;
    t('limita: titlul + patru fraze; titlul numeste familia cea mai slaba (probele, 33,3 %), in rosu',
      J([(h1.match(/<h3>/g) || []).length, paras(h1), /<span class="ac-st-al">probele microbiologice au cea mai mica conformitate/.test(h1)]), J([1, 4, true]));
    t('(1) toate familiile: 8 teste in 2 familii, 5 neconforme; ATP si proteinele „niciun test”',
      J([/<b>8 teste<\/b> in 2 familii, dintre care <span class="ac-st-al">5 neconforme<\/span>/.test(h1), /la ATP, proteine <span class="ac-st-wn">niciun test<\/span>\./.test(h1)]), J([true, true]));
    t('(2) sectiile cu cele mai multe NC pe toate familiile: doua nume, restul „inca 1 sectie” spre matrice',
      /<b>S1<\/b> \(2\), <b>S2<\/b> \(2\) si <a [^>]*_acHomeGoMx\(\)[^>]*>inca 1 sectie<\/a>\./.test(h1), true);
    t('(3) repetarea: 1 loc la probe (S1, acelasi tip, T1 si T2), cu legatura spre lista familiei',
      J([/Neconformitatea se repeta in 1 loc/.test(h1), /_acHomeRec\('micro'\)[^>]*>1 la probele microbiologice<\/a>/.test(h1)]), J([true, true]));
    t('(4) sectiile fara niciun test din nicio familie: 2 din 6, cu nume',
      /<span class="ac-st-wn">2 din 6 sectii<\/span> nu au niciun test de autocontrol in perioada: <b>S5<\/b> si <b>S6<\/b>\./.test(h1), true);
    t('cifrele: patru, in ordinea familiilor; o familie fara nimic in an duce la prima inregistrare, cu „—” si fara culoare',
      J((h1.match(/<button[^>]*>/g) || []).map(b => (b.match(/onclick="([^"]+)"/) || [])[1] + (/ac-st-f-(ok|wn|al)/.test(b) ? '+' : ''))),
      J(["_acFamTab('micro')+", "_acHomeFirst('atp')", "_acHomeFirst('prot')", "_acFamTab('uv')+"]));
    const h3 = HS(micro, uv, 9);
    t('limita: 5 sectii netestate = doua nume si „inca 3” spre matrice', /<b>S5<\/b>, <b>S6<\/b> si <a [^>]*_acHomeGoMx\(\)[^>]*>inca 3<\/a>\./.test(h3), true);
    const h0 = HS([mi('s1', 'conform', 2), mi('s2', 'conform', 3)], [{ section: 's1', result: 'pass', date: '2026-02-02', surface: 'x' }], 2);
    t('fara neconformitati: „toate conforme” verde, fraza (2) si (3) nu se scriu, nicio clasa de alarma; toate sectiile testate',
      J([/<span class="ac-st-ok">toate conforme<\/span>/.test(h0), paras(h0), /ac-st-al|ac-st-f-al/.test(h0), /<span class=\"ac-st-ok\">Toate cele 2 sectii<\/span> au cel putin un test in perioada\./.test(h0)]), J([true, 2, false, true]));
    const hn = HS([], [], 3);
    t('fara nicio inregistrare: doar titlul „nicio inregistrare”, nicio fraza, patru cifre spre prima inregistrare',
      J([/nicio inregistrare/.test(hn), paras(hn), (hn.match(/_acHomeFirst\(/g) || []).length]), J([true, 0, 4]));
  }

  // ═════════════ 1.3: dashboard „Astazi” (dash_azi.js): salutul, alertele pliate, fisele ═════════════
  sec('1.3 (2): randul salvat (svRid, _svHas, _svLast) si salvarile care se terminau fara confirmare');
  {
    const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'js', f), 'utf8'), a = appCtx({ lang: 'ro' });
    t('id-ul se cauta intreg: 5 nu se gaseste in 15 sau 51, „x_1” nu se gaseste in „x_12”', J(a.$('[["f(5)",5],["f(5,1)",5],["f(15)",5],["f(51)",5],["f(\\"x_1\\")","x_1"],["f(\\"x_12\\")","x_1"]].map(function(x){return _svHas(x[0],x[1])})')), J([true, true, false, false, true, false]));
    t('data-rid: id-urile despartite prin spatiu, trecute prin esc', a.$('svRid([{id:"a"},{id:7},{id:"<b>"}])'), ' data-rid="a 7 &lt;b&gt;"');
    t('pt() tine minte doar salvarile utilizatorului: nu migrarile, merge-ul si stergerile (preserveMeta), nici configurarea', (R('core.js').match(/if\(!preserveMeta\)\{[\s\S]*?\n  \}\n/) || [''])[0].includes("if(s!=='config')_svLast={") && (R('core.js').match(/_svLast=/g) || []).length, 2);
    t('avizarea de antibiotic: niciun nume ramas din panourile vechi (salvarea se oprea dupa scriere, fereastra ramanea deschisa)', /_dddPanelOpen/.test(R('consum_atb.js')), false);
    t('„Salveaza + Noua” si sablonul repetitiv confirma salvarea', J([(R('atp.js').match(/toastSaved\(true\)/g) || []).length, (R('autocontrol.js').match(/toastSaved\(true\)/g) || []).length, /else toastSaved\(\);/.test(R('calendar.js'))]), J([1, 1, true]));
  }
  sec('1.3: azPart / azHello / azName / azFirst / azState / azNewDone si HTML-ul vederii „Astazi” (dash_azi.js)');
  {
    const fs = require('fs'), path = require('path'), a = appCtx({ lang: 'ro' });
    t('partea zilei pe ore, la margini', J(a.$('[4,5,8,9,16,17,19,20,23,0].map(azPart).join(" ")')), J('night dawn dawn day day dusk dusk night night night'));
    t('salutul, RO si EN; fara nume, fara virgula', J(a.$('[azHello(10,"Ana",false),azHello(11,"",false),azHello(18,"Ana",false),azHello(11,"Ana",true),azHello(12,"",true),azHello(3,"",true)]')),
      J(['Buna dimineata, Ana', 'Buna ziua', 'Buna seara, Ana', 'Good morning, Ana', 'Good afternoon', 'Good evening']));
    t('numele fara titluri; „Necunoscut” nu e un nume; „Drăgan” nu pierde „Dr”', J(a.$('["Dr. Ana Pop","As. Ion","Prof. Dr. Ana","Necunoscut","Unknown","",null,"Drăgan Ana","Asan Ion"].map(azName)')), J(['Ana Pop', 'Ion', 'Ana', '', '', '', '', 'Drăgan Ana', 'Asan Ion']));
    t('ziua in cuvinte, 29 februarie', J(a.$('[azDay(new Date(2028,1,29),false),azDay(new Date(2026,11,23),true)]')), J(['Marti, 29 februarie', 'Wednesday, 23 December']));
    const G = '[{k:"dl",label:"Termene depasite",cls:"al",n:2,rows:[]},{k:"bioSoon",label:"Avize",cls:"av",n:1,rows:[]}]';
    t('primul lucru: masurile de focar depasite, apoi alarma, apoi de lucru, apoi „la zi”; un avertisment singur nu e urgent', J(a.$('[azFirst([{k:"focare",late:1,l:"F"}],' + G + ',false),azFirst([{k:"focare",late:0,l:"F"}],' + G + ',false),azFirst([{k:"xdr",l:"Alerte <x>"}],[],false),azFirst([],' + G + '.slice(1),false),azFirst([{k:"focare",late:2}],[],true)]')),
      J(['Primul lucru azi: focarul deschis, cu <b>1 masura cu termenul depasit</b>.', 'Primul lucru azi: <b>termene depasite (2)</b>.', 'Nimic urgent. Cand ai un minut: <b>Alerte &lt;x&gt;</b>.', '<b>Totul e la zi.</b> Frumos lucrat.', 'First today: the open outbreak, with <b>2 measures past the deadline</b>.']));
    t('deschis = alarmele si randurile; avertismentul nu; terminat = deschis data trecuta si inchis acum, pe acelasi an; alertele inchise nu fac fisa', J(a.$('[azState([{k:"xdr"}],' + G + '),azNewDone({y:2026,open:{xdr:1,atb:1,dl:1}},{atb:1},2026),azNewDone({y:2025,open:{xdr:1}},{},2026),azNewDone(null,{},2026)]')), J([{ xdr: 1, dl: 1 }, ['xdr'], [], []]));
    t('fiecare rand al lui dashTodoFrom are loc in AZ_WATCH si nume de fisa terminata in ambele limbi; iconitele exista', J(a.$('[AZ_WATCH.length,AZ_WATCH.slice(3).every(function(w){return azDoneLabel(w[0],true)&&azDoneLabel(w[0],false)}),AZ_WATCH.every(function(w){return ICO_LIST.indexOf(w[1])>=0}),(dashTodoFrom.toString().match(/k:.(\\w+)./g)||[]).length>0]')), J([11, true, true, true]));
    const h = a.$('(function(){CFG.current_user="<b>Ana</b>";_azPrev=null;var R=[{kind:"dl",text:"<i>T</i>",link:"calendar",_dlId:"d1"},{kind:"bioSoon",text:"B",link:"biocide"}],T=[{k:"xdr",st:"av",n:2,go:"xdr",l:"Alerte XDR"},{k:"auto",st:"",n:1,of:4,go:"autocontrol",l:"Sectii",sub:"T1"}],w=new Date(2026,4,20,10);var A1=azSections(T,R,2026,false,w,{}),A2=azSections(T.slice(1),[],2026,false,w,{todo:false,azHero:false}),A3=azSections(T.slice(1),[],2026,false,w,{}),A4=azSections([],[],2025,true,w,{});return [A1,A2,A3,A4]})()');
    t('textele trec prin esc: numele utilizatorului si al termenului', J([/&lt;b&gt;Ana/.test(h[0].azHero), /<b>Ana/.test(h[0].azHero), /&lt;i&gt;T/.test(h[0].alerts), /<i>T/.test(h[0].alerts)]), J([true, false, true, false]));
    t('8 din 11 la zi (termene, XDR, sectii deschise; avertismentul nu scade); doua grupuri pliate; doua fise cu numarul lor', J([/data-ok="8" data-n="11"/.test(h[0].azHero), (h[0].alerts.match(/<details/g) || []).length, / open[ >]/.test(h[0].alerts), (h[0].todo.match(/<button/g) || []).length, /1<small>\/4<\/small>/.test(h[0].todo)]), J([true, 2, false, 2, true]));
    t('XDR inchis: fisa bifata, animata o singura data (az-new doar la prima redesenare); bara porneste de la 8; „Personalizeaza” ascunde', J([/az-ok az-new" data-todo="xdr"/.test(h[1].todo), h[1].was, h[1].alerts, /az-todo hidden/.test(h[1].todo), /az-day hidden|az-hero az-day hidden/.test(h[1].azHero), /az-ok" data-todo="xdr"/.test(h[2].todo), /az-new/.test(h[2].todo)]), J([true, 8, '', true, true, true, false]));
    t('alt an: nimic bifat; fara nimic deschis, 11 din 11 si o fraza', J([/az-ok/.test(h[3].todo), /11 of 11 things up to date/.test(h[3].azHero), /Nothing open in the data of 2025\./.test(h[3].todo)]), J([false, true, true]));
    const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'styles.css'), 'utf8'), az = css.slice(css.indexOf('dashboard „Astazi” (dash_azi.js): salutul pe cerul'));
    t('nimic in bucla (fara infinite) in vederea „Astazi”; bara respecta „miscare redusa”', J([/infinite/.test(az), /prefers-reduced-motion/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'js', 'dash_azi.js'), 'utf8'))]), J([false, true]));
    // casetele cu poveste (.ac-st) si randurile alertelor deschise (cererea userului, 23.12.2026)
    t('caseta cu poveste intra animata o singura data pe pagina (stIntro), chemata de nav si de schimbarea vederii dashboard-ului', J([a.$('(function(){var n=0,d=document.getElementById,s=setTimeout;document.getElementById=function(){return{classList:{add:function(c){if(c==="st-in")n++},remove:function(){}}}};setTimeout=function(){};try{stIntro("iaam");stIntro("iaam");stIntro("deseuri");stIntro("dashboard:azi");stIntro("dashboard:situatia");stIntro("iaam")}finally{document.getElementById=d;setTimeout=s}return n})()'),
      a.$('/stIntro\\(/.test(String(dashOrder))')]), J([4, true]));
    const st = css.split('\n').filter(l => /ac-st|stglow|\.st-in/.test(l)).join('\n');
    t('intrarea casetei nu e in bucla; tema Contrast ramane cu fondul simplu; cifrele din afara casetei (.ch-figs) isi pastreaza fondul', J([/infinite/.test(st), /html\[data-theme="contrast"\] #app-mn \.ac-st\{background:var\(--card\)\}/.test(st), /#app-mn \.ac-st-f\{display:block;background:color-mix\(in srgb,var\(--bg2\) 50%/.test(st)]), J([false, true, true]));
    t('fiecare rand al unei alerte deschise e separat: linie sus si sageata la capat', J([/<a[^>]*><span>[^<]*<\/span><svg/.test(h[0].alerts), /\.az-gr a\{[^}]*border-top:1px/.test(css)]), J([true, true]));
  }

  // ═════════════ Dashboard 15.12.2026: „De lucru” (dashTodoFrom) si „Pe sectie” (dashSecFrom) ═════════════
  sec('Dashboard 15.12.2026: panoul „De lucru” pe Astazi si vederea „Pe sectie” (functiile pure)');
  {
    const a = appCtx({ lang: 'ro' });
    const D = {
      iaam: [{ id: 'i1', completion: 100, validated_by: 'X' }, { id: 'i2', completion: 95, validated_by: 'X' }, { id: 'i3', completion: 100, validated_by: '' },
        { id: 'i4', completion: 80, validated_by: '', classification: 'infirmat' }],
      outbreaks: [{ status: 'inchis', actions: [{ status: 'neinceput', deadline: '2026-01-01' }] },
        { status: 'confirmat', actions: [{ status: 'finalizat', deadline: '2026-01-01' }, { status: 'in_lucru', deadline: '2026-03-01' }, { status: 'neinceput', deadline: '2026-12-31' }] }],
      alerts: [{ kind: 'amr_alert', status: 'monitorizare' }, { kind: 'amr_alert', status: 'inchis' }, { kind: 'amr_alert', status: 'initial' }, { kind: 'risc', status: '' }],
      ha: { months: [{ omzile: 10 }, { omzile: 0 }, { omzile: 5 }, {}, { omzile: 5 }] },
      atb: [{ month: 1 }, { month: 2 }, { month: 3 }, { month: 4 }, { month: 5 }], deseuri: [{ month: 1 }],
      auto: [{ month: 4, section: 's1' }, { month: 1, section: 's2' }],
      secs: [{ id: 's1', type: 'sectie' }, { id: 's2', type: 'sectie' }, { id: 's3', type: 'cabinet' }]
    };
    const rows = a.at('2026-05-20T10:00:00', () => a.$('dashTodoFrom(' + J(D) + ',2026,4,2,false).map(function(o){return [o.k,o.st,o.n,o.of||0,o.sub,o.go].join(":")})'));
    t('randurile: fise sub 100 % (infirmatul numarat: fisa e tot de completat), nevalidate fara infirmat, masurile focarului deschis (una depasita = alarma), alertele XDR deschise, lunile incheiate lipsa (0 = lipsa), sectiile fara proba in T2 (fara cabinet)',
      J(rows), J(['iaamInc:av:2:0:completate sub 100 %:iaam', 'iaamVal:av:1:0:fara „validat de”:iaam', 'focare:al:2:0:1 cu termenul depasit:focare', 'xdr:av:2:0:initiale sau in monitorizare:xdr',
        'omzile::2:0:feb, apr:statistici', 'deseuri::3:0:feb, mar, apr:deseuri', 'auto::1:2:T2:autocontrol']));
    t('nimic deschis = nicio linie; anul trecut (q = 0) fara randul trimestrului; peste 3 luni lipsa se scrie intervalul', J([
      a.at('2026-05-20T10:00:00', () => a.$('dashTodoFrom({ha:{months:[{omzile:1}]},atb:[{month:1}],deseuri:[{month:1}]},2026,1,0,false).length')),
      a.$('dashTodoFrom({ha:{months:[]}},2025,12,0,true).map(function(o){return o.k+":"+o.sub}).join(" ")')]),
      J([0, 'omzile:ian–dec atb:ian–dec deseuri:ian–dec']));
    const S = {
      iaam: [{ id: 'c1', section: 's1', month: 1, date_confirmed: '2026-01-10' }, { id: 'c2', section: 's1', month: 2, date_confirmed: '2026-02-03' }, { id: 'c3', section: 's1', month: 3, date_confirmed: '2026-03-03', classification: 'infirmat' },
        { id: 'c4', section: 's2', month: 1 }],
      ha: { months: [{ sections: [{ section_id: 's1', omzile: 1000 }] }, { sections: [{ section_id: 's1', omzile: '' }] }, { sections: [{ section_id: 's1', omzile: 1000 }] }] },
      atb: [{ section: 's1', month: 1, ddd: 300 }, { section: 's1', month: 2, ddd: 999 }, { section: 's2', month: 1, ddd: 50 }],
      audits: [{ section: 's1', compliance_pct: 80 }, { section: 's1', compliance_pct: 90 }, { section: 's1', compliance_pct: '' }], trainings: [{ section: 's1' }, { section: 's2' }]
    };
    const R = a.$('dashSecFrom(' + J(S) + ',"s1",2026,3)');
    t('„Pe sectie”: cazurile fara infirmat; rata pe lunile cu zile-pacient ale sectiei (ian, mar: 1 caz / 2000 = 0,5 ‰), cazul din feb numarat „in afara”; DDD pe lunile cu consum in spital si zile-pacient ale sectiei (ian: 300 / 1000 = 30; 1.2, in martie spitalul n-are consum introdus); auditurile, media fara cele goale; ultimele cazuri dupa data', J([
      R.cases, R.out, R.months, R.of, R.pd, R.rate, R.ddd, R.ddd100, R.aud, R.audAvg, R.trainings, R.last.map(r => r.id).join(',')]), J([2, 1, 2, 3, 2000, 0.5, 300, 30, 3, 85, 1, 'c2,c1']));
    t('fara zile-pacient: rata si DDD-ul null („—”), nu 0', J([a.$('dashSecFrom({iaam:[{section:"s1",month:1}],ha:{months:[]}},"s1",2026,3).rate'), a.$('dashSecFrom({atb:[{section:"s1",month:1,ddd:5}],ha:{months:[]}},"s1",2026,3).ddd100')]), J([null, null]));
  }

  // ═════════════ 1.2: originea infectiei si limba semintelor (comparatia cu CPIAAM 14.27, 14.12.2026) ═════════════
  sec('1.2: originLabel / originLabels — eticheta originii dupa limba interfetei, nu dupa limba de la pornire; _seedEn dupa limba aleasa in wizard');
  {
    const a = appCtx({ lang: 'en' });
    t('originLabels: aceleasi sase chei in ambele limbi',
      a.$('[Object.keys(originLabels(true)).join(","),Object.keys(originLabels(false)).join(",")].join(" | ")'),
      a.$('Object.keys(ORIGIN_LABELS.en).join(",")') + ' | ' + a.$('Object.keys(ORIGIN_LABELS.en).join(",")'));
    t('originLabel: cheia salvata da eticheta limbii cerute (EN / RO)',
      a.$('[originLabel("internare_curenta",true),originLabel("internare_curenta",false)].join(" | ")'),
      a.$('[ORIGIN_LABELS.en.internare_curenta,ORIGIN_LABELS.ro.internare_curenta].join(" | ")'));
    t('originLabel: CFG.origins ramas in engleza (samanta de la pornire) nu schimba eticheta romaneasca',
      a.$('(function(){var o=CFG.origins;CFG.origins=Object.assign({},ORIGIN_LABELS.en);var r=originLabel("internare_curenta",false)===ORIGIN_LABELS.ro.internare_curenta;CFG.origins=o;return String(r)})()'), 'true');
    t('originLabel: o cheie adaugata de spital in CFG.origins = textul ei; cheie necunoscuta = cheia; gol = gol',
      a.$('(function(){var o=CFG.origins;CFG.origins={x_loc:"Alt spital din judet"};var r=[originLabel("x_loc",false),originLabel("zzz",true),originLabel("",true)].join(" | ");CFG.origins=o;return r})()'),
      'Alt spital din judet | zzz | ');
    t('_seedEn: dupa CFG.lang cand exista; fara CFG.lang, limba aleasa in wizard (boot_lang), altfel limba implicita a editiei',
      a.$('(function(){var l=CFG.lang,r=[];CFG.lang="ro";r.push(_seedEn());CFG.lang="en";r.push(_seedEn());CFG.lang="";localStorage.setItem(LSP+"boot_lang","ro");r.push(_seedEn(),_bootLang());' +
        'localStorage.setItem(LSP+"boot_lang","xx");r.push(_bootLang()===COUNTRY.app.defaultLang);localStorage.removeItem(LSP+"boot_lang");CFG.lang=l;return r.join(" ")})()'),
      'false true false ro true');
  }

  // ═════════════ 1.2: lista „De facut” a Autocontrolului (acPlanLists), aceeasi pe Planificare si pe pagina principala ═════════════
  sec('1.2: acPlanLists — re-testare, nerecoltat in perioada, nerecoltat de peste 6 luni; panoul „De facut” si Planificarea o cheama pe aceeasi');
  {
    const a = appCtx({ lang: 'ro' }), fs = require('fs'), P = require('path');
    const F = '(function(q){var o=_autoQ;_autoQ=q;var pt=[{id:"p1",name:"Suprafete"},{id:"p2",name:"Aer"}],sc=[{id:"s1",name:"ATI"},{id:"s2",name:"Chirurgie"}],' +
      'all=[{probe_type:"p1",section:"s1",result:"neconform",date:"2026-08-10",month:8,quarter:3},{probe_type:"p1",section:"s2",result:"conform",date:"2026-02-10",month:2,quarter:1},' +
      '{probe_type:"p2",section:"s1",result:"conform",date:"2026-07-01",month:7,quarter:3}],data=filterAutoByPeriod(all),r=acPlanLists(data,all,pt,sc,false);_autoQ=o;' +
      'return [r.B.map(function(x){return x.ptId+x.secId}).join(","),r.A.map(function(x){return x.ptId+x.secId}).join(","),r.C.map(function(x){return x.ptId+x.secId+":"+x.last}).join(",")].join(" | ")})';
    t('anul complet (azi 14.12.2026): re-testare p1·ATI; nerecoltat in an doar p2·Chirurgie; peste 6 luni p1·Chirurgie (februarie), fara dublura din A',
      a.at('2026-12-14T10:00:00', () => a.$(F + '("all")')), 'p1s1 | p2s2 | p1s2:2026-02-10');
    t('T3: re-testare p1·ATI; nerecoltat in T3 p1·Chirurgie si p2·Chirurgie; peste 6 luni nimic in plus (ce e in A nu se repeta)',
      a.at('2026-12-14T10:00:00', () => a.$(F + '("3")')), 'p1s1 | p1s2,p2s2 | ');
    const ac = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'autocontrol.js'), 'utf8');
    t('Planificarea si panoul „De facut” cheama acPlanLists (o singura definitie a celor trei liste)',
      J([(ac.match(/acPlanLists\(/g) || []).length, /function renderAutoTab2[\s\S]{0,200}acPlanLists\(/.test(ac), /async function _acTodoPanel[\s\S]{0,400}acPlanLists\(/.test(ac)]), J([3, true, true]));
  }

  sec('1.2: harta de risc legata de planificare — riskFreqOf / riskZoneState / riskZones / riskReason / riskLevelCount');
  {
    const a = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' }), fs = require('fs'), P = require('path');
    const fq = x => JSON.parse(J(a.$('riskFreqOf')(x)));
    t('frecventa aleasa castiga; un cod necunoscut cade pe text', J([fq({ freq_code: 'anual', frequency: 'lunar' }), fq({ freq_code: 'xyz', frequency: 'trimestrial' })]),
      J([{ v: 'anual', inferred: false }, { v: 'trimestrial', inferred: true }]));
    t('textul vechi: primul cuvant recunoscut (demo RO si EN); „six-monthly” e semestrial, nu lunar; fara cuvant = null',
      J(['lunar; aeromicroflora dupa fiecare interventie la filtre', 'test biologic saptamanal la fiecare autoclav; suprafete si material steril lunar', 'six-monthly',
        'monthly; endoscope every 3 months', 'Quarterly', 'de doua ori pe an', '', 'semestrial'].map(f => { const r = a.$('riskFreqOf')({ frequency: f }); return r ? r.v : null; })),
      J(['lunar', 'lunar', 'semestrial', 'lunar', 'trimestrial', null, null, 'semestrial']));
    const Z = '(function(){var m=[{section:"s1",date:"2026-11-20"},{section:"s1",date:"2026-10-01"},{section:"s2",date:"2026-08-01"},{section:"s1",date:"2026-12-20"}],' +
      'z=[{id:"a",kind:"risc",section:"s2",level:"mediu",freq_code:"trimestrial"},{id:"b",kind:"risc",section:"s1",level:"inalt",frequency:"lunar"},' +
      '{id:"c",kind:"risc",section:"s3",level:"inalt",freq_code:"lunar"},{id:"d",kind:"risc",section:"s1",level:"inalt",freq_code:"eveniment"},' +
      '{id:"e",kind:"risc",section:"s1",level:"inalt",frequency:"de doua ori pe an"},{id:"f",kind:"risc",section:"s2",level:"scazut",freq_code:"anual"},{id:"g",kind:"altceva",section:"s1"}],' +
      'L=riskZones(z,m,null,todayStart());return L.map(function(x){return x.id+":"+x._st.state+":"+(x._st.days===null?"-":x._st.days)}).join(",")+" | "+' +
      'riskZones(z,m,[{id:"s1"}],todayStart()).map(function(x){return x.id}).join(",")+" | "+J(riskLevelCount(L,"inalt"))})()';
    a.$('var J=JSON.stringify');
    t('azi 14.12.2026: proba din viitor nu conteaza; intarziatele primele (risc inalt, apoi cat au depasit; fara proba = cel mai mult); „dupa eveniment” si fara frecventa = none; kind diferit iese; structurile restrang',
      a.at('2026-12-14T10:00:00', () => a.$(Z)),
      'c:late:-,a:late:135,b:ok:24,d:none:-,e:none:-,f:ok:135 | b,d,e | {"n":4,"ok":1,"late":1,"nofreq":1,"event":1}');
    const R = '(function(){var z={_st:riskZoneState({section:"s1",freq_code:"lunar"},[{section:"s1",date:"2026-11-12"}],todayStart())},n={_st:riskZoneState({section:"s9",freq_code:"lunar"},[],todayStart())},' +
      'u={_st:riskZoneState({section:"s1",freq_code:"lunar"},[{section:"s1",date:"2026-12-13"}],todayStart())};return [riskReason(z,CFG.lang==="en"),riskReason(n,CFG.lang==="en"),riskReason(u,CFG.lang==="en"),z._st.state].join(" | ")})()';
    t('motivul in romana: „32 de zile”, „o zi” la singular, fara proba',
      a.at('2026-12-14T10:00:00', () => a.$(R)),
      'Lunar: ultima proba in sectie acum 32 de zile, pe 12.11.2026 (intervalul: 31 de zile) | Lunar: nicio proba microbiologica in sectie | Lunar: ultima proba in sectie acum 1 zi, pe 13.12.2026 (intervalul: 31 de zile) | late');
    t('motivul in engleza',
      e.at('2026-12-14T10:00:00', () => e.$(R)),
      'Monthly: last sample in the ward 32 days ago, on 12.11.2026 (interval: 31 days) | Monthly: no microbiological sample in the ward | Monthly: last sample in the ward 1 day ago, on 13.12.2026 (interval: 31 days) | late');
    t('ziua limita: exact 31 de zile e la zi, 32 intarzie (si peste schimbarea orei, zile intregi)',
      a.at('2026-12-14T10:00:00', () => a.$('[riskZoneState({section:"s",freq_code:"lunar"},[{section:"s",date:"2026-11-13"}],todayStart()).state,riskZoneState({section:"s",freq_code:"lunar"},[{section:"s",date:"2026-11-12"}],todayStart()).state,riskZoneState({section:"s",freq_code:"trimestrial"},[{section:"s",date:"2026-09-13"}],todayStart()).days].join(",")')),
      'ok,late,92');
    t('Word: frecventa aleasa + precizarea; textul vechi neschimbat',
      J([a.$('riskFreqText')({ freq_code: 'lunar', frequency: 'aeromicroflora la filtre' }, false), a.$('riskFreqText')({ frequency: 'lunar; aer' }, false), a.$('riskFreqText')({}, false), e.$('riskFreqText')({ freq_code: 'semestrial' }, true)]),
      J(['Lunar — aeromicroflora la filtre', 'lunar; aer', '—', 'Every 6 months']));
    const ac = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'autocontrol.js'), 'utf8');
    t('Planificarea, panoul „De facut” si tabelul hartii citesc starea prin riskZones (o singura definitie)',
      J([/renderAutoTab2\([^)]*riskZones\(/.test(ac), /async function _acTodoPanel[\s\S]{0,700}riskZones\(/.test(ac), /async function renderAutoTab4[\s\S]{0,500}riskZones\(/.test(ac)]), J([true, true, true]));
  }

  sec('1.2: punctele mici din comparatia cu CPIAAM — IAAM infirmate, Consum, multi-an, Calendar, PV, XDR, Antibiograma, Focare');
  {
    const a = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' }), r = appCtx({ lang: 'ro', profile: 'RO' }), fs = require('fs'), P = require('path');
    const L = '[{id:1,classification:"infirmat"},{id:2},{id:3,classification:"infirmat"}]';
    // povestea pe pagini (19.12.2026): _iaamRuledOutKs a iesit cu cardul „Total cazuri”; cazurile infirmate sunt acum o fraza in povestea paginii
    // IAAM („Cazurile infirmate (N) nu se numara”), cu aceeasi definitie (iaamRateCases). Testele de mai jos sunt ale pieselor comune ale povestii.
    t('povestea: stList — cel mult doua nume, apoi „si inca N” (legatura cand e data), singularul si „de”',
      J([a.$('stList([["A",3],["B",2],["C",1]],"b",false,["sectii","sectie"])'), a.$('stList([["A",3],["B",2],["C",1],["D",1]],"b",false,["sectii","sectie"],"f()")'),
         a.$('stList([["A",""],["B",""]],"wn",false,["sectii","sectie"])'), e.$('stList([["A",3],["B",2],["C",1]],"b",true,["wards","ward"])')]),
      J(['<span class="ac-st-b">A</span> (3), <span class="ac-st-b">B</span> (2) si inca 1 sectie',
         '<span class="ac-st-b">A</span> (3), <span class="ac-st-b">B</span> (2) si <a href="#" class="ac-st-a" onclick="event.preventDefault();f()">inca 2 sectii</a>',
         '<span class="ac-st-wn">A</span> si <span class="ac-st-wn">B</span>', '<span class="ac-st-b">A</span> (3), <span class="ac-st-b">B</span> (2) and 1 more ward']));
    t('povestea: stTrend — culoare doar cand conteaza (rate / cantitati de la 10 %, procente de la 2 puncte), in directia buna verde, in cea rea chihlimbar; aceeasi cifra pe ecran = „la fel”; fara anul trecut null',
      J([a.$('stTrend(0.85,0.83,"rel","down",false,2)'), a.$('stTrend(1.2,1,"rel","down",false,2)'), a.$('stTrend(92.3,88.3,"pp","up",false,1)'), a.$('stTrend(60.3,60.0,"pp","up",false,1)'),
         a.$('stTrend(5,5.001,"rel","down",false,2)'), a.$('stTrend(5,null,"rel","down",false,2)')].map(function(x){return x?x.cls+':'+x.word:null})),
      J(['b:in crestere fata de anul trecut', 'wn:in crestere fata de anul trecut', 'ok:in crestere fata de anul trecut', 'b:in crestere fata de anul trecut', 'b:la fel ca anul trecut', null]));
    t('povestea: stBox — cel mult cinci propozitii, cele goale nu se scriu; cifra cu onclick e buton, fara e div; stPct „—” fara numitor',
      J([(a.$('stBox({title:"T",paras:["1","","2","3","4","5","6"],figs:[]})').match(/<p>/g) || []).length, /<button type="button" class="ac-st-f ac-st-f-al" onclick="g\(\)"><b>3<\/b><span>x<\/span><i>s<\/i><\/button>/.test(a.$('stBox({title:"T",paras:[],figs:[{v:3,l:"x",sub:"s",st:"al",on:"g()"}]})')),
         /<div class="ac-st-f"><b>1<\/b><span>y<\/span><\/div>/.test(a.$('stBox({title:"T",paras:[],figs:[{v:1,l:"y"}]})')), a.$('stPct(1,0)'), a.$('stPct(286,309)'), a.$('stPct(1,4)')]),
      J([5, true, true, '<span class="nd">—</span>', '92,6%', '25%']));
    t('multi-an: cu doi ani ca pana acum (neutru + gri); de la trei ani anii trecuti iau culori diferite din serie, anul recent ramane neutru',
      a.$('(function(){var y3=[2024,2025,2026],c=y3.map(function(y){return _yearColor(y,y3)});return [_yearColor(2026,[2025,2026])===pal("neutral"),/^rgba/.test(_yearColor(2025,[2025,2026])),c[2]===pal("neutral"),c[1]===pal("s1"),c[0]===pal("s2"),new Set(c).size].join("|")})()'),
      'true|true|true|true|true|3');
    t('Consum: randul de sub „% Access” e text scurt cu tinta si anul ei, fraza intreaga in title, fara culoare',
      J([/^<div class="ks" title="[^"]+">tinta globala ≥ 70% pana in 2030<\/div>$/.test(a.$('_accessTargetKs(false)')), /global target ≥ 70% by 2030<\/div>$/.test(e.$('_accessTargetKs(true)'))]), J([true, true]));
    const D = '[{year:2026,month:1,atc:"J01CR02",quantity_g:300,route:"O"},{year:2026,month:2,atc:"J01DD04",quantity_g:200},{year:2025,month:1,atc:"J01CR02",quantity_g:100,route:"O"},{year:2025,month:3,atc:"J01DD04",quantity_g:100},{year:2026,month:11,atc:"J01MA02",quantity_g:50,route:"O"}]';
    const HA1 = 'getHospitalActivity=async function(y){return {year:y,months:Array.from({length:12},function(){return {omzile:1000,sections:[]}})}}';
    a.$(HA1); e.$(HA1);
    // 1.2 (verificarea de ansamblu): consum in ian, feb 2026 si ian, mar 2025; pana acum lunile fara consum intrau in numitor si in comparatie
    t('Consum: concluzia Word doar pe lunile cu consum si zile-pacient; comparatia cu anul trecut doar pe lunile cu date in ambii ani; luna de dupa azi (noiembrie) nu intra',
      J(await a.at('2026-10-15T10:00:00', () => a.$('consumConclusion(' + D + ',2026,false)'))),
      J(['Access a reprezentat 66,7 % din DDD-urile antibioticelor J01 si AWaRe non-J01 in ian–feb 2026. Pe lunile cu date in ambii ani (ian): 100,0 % in 2026, 100,0 % in 2025.', 'Consumul a fost de 15,00 DDD/100 zile-pacient in ian–feb 2026. Pe lunile cu date in ambii ani (ian): 20,00 in 2026, 6,67 in 2025.', 'Cele mai folosite antibiotice Watch in ian–feb 2026: Ceftriaxona (33,3 %) din aceleasi DDD-uri.']));
    t('Consum: concluzia in engleza; fara date = nicio fraza',
      J([(await e.at('2026-10-15T10:00:00', () => e.$('consumConclusion(' + D + ',2026,true)')))[0], await a.at('2026-10-15T10:00:00', () => a.$('consumConclusion([],2026,false)'))]),
      J(['Access was 66.7 % of the DDDs of J01 and non-J01 AWaRe antibiotics in Jan–Feb 2026. Over the months with data in both years (Jan): 100.0 % in 2026, 100.0 % in 2025.', []]));
    t('Calendar: fraza de sub „Termene europene” — fara profil trimite la fila Tara, cu profilul RO numara raportarile lui',
      J([/Raportarile nationale vin din profilul tarii: <a [^>]*_goCfgTara\(\)[^>]*>Configurare, fila Tara<\/a>/.test(a.$('_calNatNote(false)')), r.$('_calNatNote(false)').replace(/<[^>]+>/g, '')]),
      J([true, 'Cele 5 raportari nationale vin din profilul tarii (Romania) si apar singure in lista. Butonul „Termene europene” adauga doar datele europene.']));
    const rp = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'rapoarte.js'), 'utf8'), fo = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'focare.js'), 'utf8'),
      ab = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'antibiograma.js'), 'utf8'), xd = fs.readFileSync(P.join(__dirname, '..', 'src', 'js', 'xdr.js'), 'utf8');
    t('PV anual: scurt implicit (doar Sumarul executiv, fara grafice), bifa „cu continutul integral” citita inainte de primul await; Sumarul are o singura functie',
      J([/async function genPVCPIAAM\(opts\)\{[^]*?getElementById\('rap-pv-full'\)[^]*?showGen\(/.test(rp), /charts=full\?await _rpCharts\(R\):\[\]/.test(rp), /if\(full\)children\.push\(\.\.\.body\);\s*else\{children\.push\(_rpSummaryTable\(R\)\)/.test(rp),
        (rp.match(/_rpSummaryTable\(R\)/g) || []).length, /id="rap-pv-full"/.test(rp)]), J([true, true, true, 3, true]));
    t('XDR: perioada ca pastile (tabBar pill, setXdrQ); Antibiograma: importul e butonul plin, povestea are „Vezi alertele” (23.12.2026; pana atunci cardul MDR); Focare: atins / neatins pe focIncubationState',
      J([/tabBar\(\[\[0,isEN\?'Whole year':'Anul intreg'\][^]*?onclick:'setXdrQ\('\+p\[0\]\+'\)'[^]*?'pill','tb-inline'\)/.test(xd), /<button class="btn bp bsm" onclick="importLabCSV\(\)">/.test(ab), /stA\("nav\('xdr'\)",E\?'See the alerts':'Vezi alertele'\)/.test(ab),
        /const incNote=[^]*?focIncubationState\(f,caseById\)[^]*?'atins':'neatins'/.test(fo)]), J([true, true, true, true]));
  }

  // ═════════════ 1.2 (verificarea de ansamblu, 22.12.2026): ratele si comparatiile doar pe lunile cu ambele cifre; % MDR pe numitorul eligibil ═════════════
  {
    sec('1.2: verificarea de ansamblu — perioada ratelor, comparatia cu anul trecut, % MDR, suma sectiilor');
    const c = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' });
    const HA = '{months:[{omzile:1000,externati:100,sections:[{section_id:"A",omzile:400}]},{omzile:1000,externati:"",sections:[]},{omzile:"",sections:[]},{omzile:500,sections:[]}]}';
    const RC = '[{year:2026,month:1,section:"A",atc:"J01CR02",quantity_g:300,route:"O"},{year:2026,month:2,section:"B",atc:"J01CR02",quantity_g:300,route:"O"},{year:2026,month:3,section:"A",atc:"J01CR02",quantity_g:300,route:"O"},{year:2025,month:1,section:"A",atc:"J01CR02",quantity_g:150,route:"O"}]';
    t('dddPeriodFrom: lunile cu consum SI zile-pacient; martie (consum fara zile-pacient) in out; aprilie (zile-pacient fara consum) nu intra; pe sectie, zilele ei',
      J([c.$('dddPeriodFrom(' + RC + ',' + HA + ',2026)'), c.$('dddPeriodFrom(' + RC + ',' + HA + ',2026,"A")'), c.$('dddPeriodFrom([],' + HA + ',2026)')]),
      J([{ pd: 2000, months: [1, 2], out: [3] }, { pd: 400, months: [1], out: [3] }, { pd: null, months: [], out: [] }]));
    t('dddRateOn: numai inregistrarile lunilor ratei la numarator (300 g / 1,5 = 200 DDD pe luna; 400 / 2000 = 20); fara zile-pacient null',
      J([c.$('dddRateOn(' + RC + '.filter(function(r){return r.year===2026}),{pd:2000,months:[1,2],out:[3]})'), c.$('dddRateOn(' + RC + ',{pd:null,months:[],out:[3]})')]), J([20, null]));
    [c, e].forEach(x => x.$('getHospitalActivity=async function(){return ' + HA + '}'));
    t('dddYoY: comparatia doar pe ianuarie (singura luna cu date in ambii ani): 20 fata de 10, nu 20 fata de jumatate', J(await c.$('(async function(){return dddYoY(' + RC + ',2026,"",await dddPeriod(' + RC + ',2026))})()')), J({ months: [1], same: false, cur: 20, prev: 10 }));
    t('dddOutsideNote / yoyPartNote: frazele (ro, en); fara luni in afara textul e gol',
      J([c.$('dddOutsideNote({months:[1],out:[3]},2026,false)'), e.$('dddOutsideNote({months:[1],out:[2,3]},2026,true)'), c.$('dddOutsideNote({months:[1],out:[]},2026,false)'), c.$('yoyPartNote([1,2],2026,"3","4",false)'), c.$('yoyPartNote([],2026,"3","4",false)')]),
      J(['Consumul din mar 2026 nu intra in rata la 100 de zile-pacient: zilele-pacient nu sunt introduse inca pentru acea luna.', 'The consumption of Feb–Mar 2026 is not in the rate per 100 patient-days: patient-days are not entered for those months yet.', '',
        'Pe lunile cu date in ambii ani (ian–feb): 3 in 2026, 4 in 2025.', '']));
    c.$('CFG.waste_codes=[{id:"w1"},{id:"w2",active:false}]');
    const WR = '[{year:2026,month:1,w1:100,w2:10},{year:2026,month:2,w1:50},{year:2026,month:3,w1:70},{year:2025,month:4,w1:999}]';
    t('wasteRates: kg pe zi-pacient pe lunile cu cantitati si zile-pacient (martie in out); kg pe externat pe luna cu externati; codul inactiv doar in rapoarte',
      J([c.$('wasteRates(' + WR + ',' + HA + ',2026)'), c.$('wasteRates(' + WR + ',' + HA + ',2026,null,true).perExt'), c.$('wasteRates([],' + HA + ',2026).perDay')]),
      J([{ kg: 160, omz: 2000, kgX: 110, ext: 100, months: [1, 2], out: [3], perDay: 0.08, perExt: 1.1 }, 1, null]));
    t('dataLastMonth: ultima luna cu date, cel mult luna de azi; inregistrarea doar cu trimestrul = sfarsitul lui (cel mult azi); 0 fara date',
      J([await c.at('2026-12-22T10:00:00', () => c.$('dataLastMonth([{year:2026,month:9},{year:2025,month:12}],2026)')), await c.at('2026-05-10T10:00:00', () => c.$('dataLastMonth([{year:2026,month:9},{year:2026,quarter:2}],2026)')), c.$('dataLastMonth([],2026)'),
        await c.at('2026-12-22T10:00:00', () => c.$('dataLastMonth([{year:2026,month:9,w1:0},{year:2026,month:7,w1:5}],2026,function(r){return +r.w1>0})'))]), J([9, 5, 0, 7]));
    const IA = '[{mdr:true,organism:"Klebsiella pneumoniae"},{organism:"Escherichia coli"},{organism:"Clostridioides difficile"},{organism:""},{germeni:[{name:"Candida albicans"},{name:"Staphylococcus aureus"}]},{mdr:true,organism:"Candida auris"}]';
    t('iaamMdrStats: numitorul = cazurile cu un germen care poate fi MDR (C. difficile si fara germen ies; un caz marcat MDR intra oricum); fara numitor null',
      J([c.$('iaamMdrStats(' + IA + ')'), c.$('iaamMdrStats([{organism:"Clostridioides difficile"}])')]), J([{ n: 6, mdr: 2, elig: 4, out: 2, pct: 50 }, { n: 1, mdr: 0, elig: 0, out: 1, pct: null }]));
    c.$('CFG.sections=[{id:"A",name:"Alfa",type:"sectie"},{id:"B",name:"Beta",type:"sectie"},{id:"Z",name:"Zi",type:"spitalizare_zi"}]');
    const S = c.$('_haSumInfo({months:[{omzile:90,sections:[{section_id:"A",omzile:50},{section_id:"B",omzile:50}]},{omzile:80,sections:[{section_id:"A",omzile:50},{section_id:"Z",omzile:5}]}]})');
    t('suma sectiilor: februarie fara Beta e partiala, deci nu se scrie in total; ianuarie da', J([S.part, S.take, S.months[1].miss, S.diff, /\*/.test(c.$('_haSumCell({contN:1,cont:50,miss:["B"]},false)')), /Beta/.test(c.$('_haSumCell({contN:1,cont:50,miss:["B"]},false)'))]), J([1, 1, ['B'], 2, true, true]));
    c.$('ga=async function(){return []}');
    const cov = '{target:100,trained:20,pct:20}', TR = '[{date:"2026-02-01",participants:[]},{date:"2026-03-01",section:"A",participants:[]}]';
    c.$('A.year=2026');
    const st = (await c.$('_instrStoryHTML(' + TR + ',' + cov + ',false)')).replace(/<[^>]+>/g, ''), st2 = (await c.$('_instrStoryHTML(' + TR + '.slice(1),' + cov + ',false)')).replace(/<[^>]+>/g, '');
    t('Instruire: o sesiune fara sectie e pentru tot spitalul, deci nicio sectie nu e „fara instruire”; fara ea, lista ca pana acum',
      J([/1 sesiune a fost pentru tot spitalul, fara sectie aleasa; sesiuni proprii au avut 1 din 3 sectii\./.test(st), /nicio instruire/.test(st), /nicio instruire in 2026/.test(st2)]), J([true, false, true]));
    const m = c.$('(function(){var s={auto:[{year:2026,month:8,result:"conform"}],atp:[{year:2026,date:"2026-05-02",test_type:"atp",rlu:1}],uv:[]};return [_maAcLast("micro",s,2026),_maAcLast("atp",s,2026),_maAcLast("uv",s,2026)]})()');
    t('multi-an: ultima luna cu teste a fiecarei metode', J(m), J([8, 5, 0]));
  }

  // ═════════════ 1.3 (3): povestea pe Documente, Biocide, Focare si Registrul ICD ═════════════
  {
    sec('povestea pe Documente, Biocide, Focare si ICD: titlul, cifrele, starea, frazele fara continut');
    const AT = '2026-12-22T10:00:00', tx = h => h.replace(/<\/p>|<\/h3>/g, ' | ').replace(/<[^>]+>/g, ''), nP = h => (h.match(/<p>/g) || []).length;
    const figs = h => [...h.matchAll(/<(?:div|button)[^>]*class="ac-st-f( ac-st-f-\w+)?"[^>]*><b>([\s\S]*?)<\/b>/g)].map(m => m[2].replace(/<[^>]+>/g, '') + (m[1] || '').replace(' ac-st-f-', ':'));
    const c = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' });
    const run = (x, D, q) => c.at(AT, () => x.at(AT, () => x.$('(async function(D){A.year=2026;CFG.sections=[{id:"A",name:"Alfa",type:"sectie"},{id:"B",name:"Beta",type:"sectie"}];' +
      'ga=gaAll=async function(s){return JSON.parse(JSON.stringify(D[s]||[]))};return ' + q + '})(' + J(D) + ')')));
    // — Documente: datele se citesc in zile intregi, azi nu e expirat, o data neparsabila se spune
    const doc = (id, exp) => ({ id, name: 'Doc ' + id, date_expiry: exp, category: 'x' });
    const DQ = E => '(function(){var n={valid:0,soon:0,expired:0};D.d.forEach(function(d){var s=docStatus(d).cls,l=d.date_expiry?_dlDaysLeft(d.date_expiry):null;if(l!==null&&l<0)n.expired++;else if(l!==null&&l<=30)n.soon++;else if(l!==null||!d.date_expiry)n.valid++});return _docStoryHTML(D.d,n,' + E + ')})()';
    const D1 = [doc('a', '2026-12-12'), doc('b', '2026-11-22'), doc('c', '2026-12-22'), doc('d', '2027-02-08'), doc('e', ''), doc('f', 'nu stiu')];
    const d1 = await run(c, { d: D1 }, DQ(false)), d2 = await run(e, { d: [doc('d', '2027-02-08'), doc('e', '')] }, DQ(true));
    t('Documente: 2 expirate (cel mai vechi de 30 de zile), 1 azi, 2 valabile; data necitita spusa; cel mult cinci fraze',
      J([/^<[^]*2 din 6 documente<\/[^>]+> au expirat/.test(d1), figs(d1), /Doc b \(30 de zile\) si Doc a \(10 zile\)/.test(tx(d1)), /Doc c \(azi\)/.test(tx(d1)), /1 are o data de expirare care nu se poate citi/.test(tx(d1)), nP(d1) <= 5]),
      J([true, ['2:al', '1:wn', '2', '0'], true, true, true, true]));
    t('Documente (EN): nimic expirat = verde, cifrele 0 fara culoare, urmatorul cu data si zilele', J([/ac-st-ok[^>]*>No document has expired/.test(d2), figs(d2), /next is Doc d, on 08\.02\.2027/.test(tx(d2))]), J([true, ['0', '0', '2', '48'], true]));
    // — Biocide: anul trecut pe aceleasi luni, produsele fara stoc dupa aceeasi regula ca sumarul
    const mv = (y, type, month, value_lei, product_id, quantity) => ({ year: y, type, month, value_lei, product_id, quantity });
    const BQ = E => '(async function(){CFG.biocide_products=[{id:"p",name:"Prod P"},{id:"q",name:"Prod Q"},{id:"r",name:"Prod R"}];CFG.biocide_budget=D.bud;var L=D.biocide.filter(function(r){return r.year===2026});' +
      'var s=function(t){return L.filter(function(r){return r.type===t}).reduce(function(a,r){return a+r.value_lei},0)};return _bioStoryHTML(L,{si:s("stoc_initial"),intr:s("intrare"),ies:s("iesire")},' + E + ')})()';
    const B1 = { bud: 400, biocide: [mv(2026, 'stoc_initial', 1, 1000, 'p', 10), mv(2026, 'intrare', 2, 300, 'q', 4), mv(2026, 'iesire', 3, 500, 'p', 2), mv(2025, 'iesire', 2, 200, 'p', 2), mv(2025, 'iesire', 9, 900, 'p', 2)] };
    const b1 = await run(c, B1, BQ(false)), b2 = await run(e, Object.assign({}, B1, { bud: 0 }), BQ(true));
    t('Biocide: stocul 800 (cu 200 mai putin), consumul fata de ian–mar 2025 (200, nu 1.100), bugetul depasit in rosu, Prod R fara stoc, Prod Q pe terminate',
      J([/cu 200 mai putin decat la inceputul anului/.test(tx(b1)), figs(b1), /500 [^ ]+ in ian–mar 2026 \(200 [^ ]+ in ian–mar 2025\)/.test(tx(b1)), /ac-st-al[^>]*>125(,0)?%/.test(b1), /Fara stoc: Prod R\./.test(tx(b1)), /sub 5 unitati: Prod Q\./.test(tx(b1))]),
      J([true, ['800', '500', '300', '2:al'], true, true, true, true]));
    t('Biocide (EN): fara buget scris, fraza bugetului lipseste', J([/budget/.test(b2), /200 less than at the start of the year/.test(tx(b2)), nP(b2) <= 5]), J([false, true, true]));
    t('bioStockState: 0 si sub zero epuizat, sub 5 scazut, de la 5 in regula', J([-1, 0, 0.5, 4.9, 5].map(q => c.$('bioStockState(' + q + ')'))), J([0, 0, 1, 1, 2]));
    // — Focare: masurile doar ale focarelor active; fara focar activ, zero fara culoare
    const FQ = (d, E) => '_focStoryHTML(' + J(d) + ',{},' + E + ')';
    const F1 = { id: 'f1', name: 'Klebsiella ATI', status: 'activ', actions: [{ status: 'finalizat' }, { status: 'planificat', deadline: '2026-12-01' }, { status: 'planificat', deadline: '2027-01-10' }] }, F2 = { id: 'f2', name: 'Norovirus', status: 'inchis', actions: [{ status: 'planificat', deadline: '2026-01-01' }] };
    const f1 = await run(c, {}, FQ({ all: [F1, F2], active: [F1], share: { n: 3, of: 12 }, days: 20, inc: 'n', clusters: 0 }, false)), f2 = await run(e, {}, FQ({ all: [F2], active: [], share: { n: 1, of: 4 }, days: null, inc: '', clusters: 1 }, true));
    t('Focare: 1 activ, 2 din 3 masuri nefinalizate (cele ale focarului inchis nu intra), 1 cu termenul depasit, 3 din 12 cazuri',
      J([/1 focar activ: Klebsiella ATI/.test(tx(f1)), figs(f1), /2 din 3 nefinalizate, 1 cu termenul depasit/.test(tx(f1)), /3 din 12 cazuri IAAM din 2026 fac parte dintr-un focar \(25(,0)?%\)/.test(tx(f1)), /Inchis: Norovirus\./.test(tx(f1))]), J([true, ['1:al', '20', '2:al', '3'], true, true, true]));
    t('Focare (EN): fara focar activ, zero fara culoare; titlul nu e verde cat timp exista un posibil focar nedeclarat',
      J([/<h3>[^]*ac-st-ok[^]*<\/h3>/.test(f2), figs(f2), /1 possible undeclared outbreak/.test(tx(f2))]), J([false, ['0', '—', '—', '1'], true]));
    // — ICD: cifrele din Form H, lunile fara zile-pacient in afara comparatiei
    const icd = (y, m, o) => Object.assign({ id: 'i' + y + m + (o && o.k || ''), kind: 'case', year: y, date_onset: y + '-0' + m + '-10', source: 'sectie', section: 'A', onset_place: 'spital', date_admission: y + '-0' + m + '-01' }, o);
    const ha = (y, ms) => ({ id: 'ha_' + y, year: y, months: Array.from({ length: 12 }, (_, i) => ({ omzile: ms.includes(i + 1) ? 1000 : '', sections: [] })) });
    const I1 = { icd_cases: [icd(2026, 1), icd(2026, 2, { section: 'B' }), icd(2026, 2, { k: 2 }), icd(2026, 5, { source: 'upu' }), icd(2025, 1), icd(2025, 6)], hospital_activity: [ha(2026, [1, 2]), ha(2025, [1, 2, 6])] };
    const IQ = E => '(async function(){var f=await icdUnitSheet(2026);return JSON.stringify([f.formH,await _icdStoryHTML(D.icd_cases.filter(function(r){return r.year===2026}),f,' + E + ')])})()';
    const i1 = JSON.parse(await run(c, I1, IQ(false))), i2 = JSON.parse(await run(e, I1, IQ(true)));
    t('ICD: totalul registrului (4), originea si recidivele din Form H, comparatia pe ian–feb (3 fata de 1), probele neintroduse spuse',
      J([figs(i1[1]), i1[0].total, /In ian–feb 2026 s-au inregistrat 3 cazuri, fata de 1 in aceleasi luni din 2025/.test(tx(i1[1])), /Pe sectii: Alfa \(\d\) si Beta \(1\)/.test(tx(i1[1])), /Probele de scaun testate nu sunt introduse/.test(tx(i1[1])), nP(i1[1]) <= 5]),
      J([['4', String(i1[0].ha), String(i1[0].ca), String(i1[0].rec)], 3, true, true, true, true]));
    t('ICD (EN): aceleasi cifre, propozitia cu numaratorul ECDC, nicio culoare de stare', J([figs(i2[1]), /3 patients were hospitalised \(ECDC numerator\)/.test(tx(i2[1])), /ac-st-(ok|wn|al)/.test(i2[1])]), J([figs(i1[1]), true, false]));
  }

  // ═════════════ povestea pe Expuneri, XDR, PPS si Antibiograma locala (23.12.2026) ═════════════
  {
    sec('povestea pe Expuneri, XDR, PPS si Antibiograma: titlul, frazele, limita, frazele fara continut');
    const c = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' }), tx = h => h.replace(/<\/p>|<\/h3>/g, ' | ').replace(/<[^>]+>/g, ''), nP = h => (h.match(/<p>/g) || []).length;
    const setup = 'A.year=2026;CFG.sections=[{id:"A",name:"Alfa",type:"sectie"},{id:"B",name:"Beta",type:"sectie"},{id:"C",name:"Gama",type:"sectie"}];';
    const db = (x, D) => x.$('(function(D){' + setup + 'globalThis.__D4=D;ga=gaAll=async function(s){return JSON.parse(JSON.stringify(__D4[s]||[]))}})(' + J(D) + ')');
    const ha = (y, ms) => ({ id: 'ha_' + y, year: y, months: Array.from({ length: 12 }, (_, i) => ({ omzile: ms.includes(i + 1) ? 1000 : '', sections: [] })) });
    // — Expuneri: rata numai pe lunile cu zile-pacient, pe aceleasi luni din anul trecut
    const ev = (y, m, o) => Object.assign({ id: 'e' + y + m + Math.random(), kind: 'event', year: y, date: y + '-0' + m + '-10', section: 'A', moment: '', validata: true, transmisa: true }, o);
    const AE = { aes_events: [ev(2026, 1), ev(2026, 2, { section: 'B' }), ev(2026, 3, { section: 'B' }), ev(2025, 1), ev(2025, 5)], hospital_activity: [ha(2026, [1, 2]), ha(2025, [1, 2, 3, 4, 5])] };
    db(c, AE); db(e, AE);
    const aes = async (x, E) => c.at('2026-12-22T10:00:00', () => x.at('2026-12-22T10:00:00', () => x.$('(async function(){var f=await aesUnitSheet(2026),a=(await ga("aes_events")).filter(function(r){return r.year===2026});return JSON.stringify([f.total,f.rataMiiZile,f.rata.months,f.rata.missing.slice(0,1),await _aesStoryHTML(f,_aesConstatari(f),a,' + E + ')])})()')));
    const a1 = JSON.parse(await aes(c, false)), a2 = JSON.parse(await aes(e, true));
    t('Expuneri: totalul e al anului (3), rata pe ian–feb (2 din 2 000 = 1), martie in afara ratei', J(a1.slice(0, 4)), J([3, 1, [1, 2], [3]]));
    t('Expuneri: titlul cu rata fata de aceleasi luni (0,5), sectiile, expunerea din martie spusa in ultima fraza; cel mult cinci fraze',
      J([/Rata expunerilor accidentale in ian–feb 2026: 1,00 la 1000 zile-pacient, in crestere fata de anul trecut \(0,50\)/.test(tx(a1[4])), /Pe sectii: Beta \(2\) si Alfa \(1\)/.test(tx(a1[4])), /1 expunere din mar[^|]* nu intra in rata/.test(tx(a1[4])), nP(a1[4]) <= 5]), J([true, true, true, true]));
    t('Expuneri: schimbarea fata de anul trecut fara culoare (poate fi subraportare)', /<h3>[^]*ac-st-(ok|wn|al)[^]*<\/h3>/.test(a1[4]), false);
    t('Expuneri, engleza', J([/Accidental exposure rate in Jan–Feb 2026: 1\.00 per 1000 patient-days, up on last year \(0\.50\)/.test(tx(a2[4])), /By ward: Beta \(2\) and Alfa \(1\)/.test(tx(a2[4]))]), J([true, true]));
    // — PPS
    const pr = (y, s, p, au, h, rx, d) => ({ year: y, section: s, patients: p, patients_au: au, iaam_found: h, prescriptions: rx, documented: d });
    const PP = [pr(2026, 'A', 10, 5, 2, 10, 9), pr(2026, 'B', 30, 5, 0, 10, 6)], PQ = y => [pr(y, 'A', 40, 10, 4, 0, 0)];
    const pps = (x, rows, all, E) => x.$('_ppsStoryHTML(' + J(rows) + ',ppsTotals(' + J(rows) + '),' + J(all) + ',{study_date:"2026-05-13"},null,' + E + ')');
    db(c, {}); db(e, {});
    const p1 = tx(pps(c, PP, PP.concat(PQ(2025)), false)), p2 = tx(pps(c, PP, PP.concat(PQ(2023)), false)), p3 = tx(pps(c, PP.map(r => Object.assign({}, r, { prescriptions: 0, documented: 0 })), PP, false)), p4 = tx(pps(e, PP, PP, true));
    t('PPS: prevalenta fata de anul trecut; IAAM pe sectii; indicatia documentata sub pragul de 80 % cu sectia sub prag',
      J([/Prevalenta IAAM in studiul din 2026: 5,0%, in scadere fata de anul trecut \(10,0%\)/.test(p1), /IAAM pe sectii: Alfa \(2 din 10\)\./.test(p1), /documentata la 75,0% din 20 de prescriptii, sub pragul de 80%; sub 80%: Beta \(60%\)\./.test(p1)]), J([true, true, true]));
    t('PPS: un studiu anterior mai vechi se scrie cu anul lui, fara „fata de anul trecut”', J([/5,0% \(10,0% in 2023\)/.test(p2), /anul trecut/.test(p2)]), J([true, false]));
    t('PPS: fara prescriptii, nicio fraza despre indicatie si cifra „—”', J([/Indicatia este/.test(p3), /—indicatie documentata/.test(p3)]), J([false, true]));
    t('PPS, engleza', /HAI prevalence in the 2026 survey: 5\.0%[^]*40 patients surveyed on 2 wards on 13\.05\.2026; 2 HAI found\./.test(p4), true);
    // — Antibiograma: perechile fara rezistentele naturale si fara cele cu prea putine izolate
    const G = [{ name: 'Klebsiella pneumoniae', atbs: [{ code: 'J01CA01', name: 'Ampicilina', tested: 20, susceptible: 0, pctS: 0 }, { code: 'J01MA02', name: 'Ciprofloxacina', tested: 20, susceptible: 6, pctS: 30 }, { code: 'J01GB06', name: 'Amikacina', tested: 9, susceptible: 1, pctS: 11 }] }];
    t('abgPairs: rezistenta naturala (K. pneumoniae – ampicilina) nu e o constatare; sub 10 izolate testate nu intra', J(c.$('abgPairs(' + J(G) + ',function(v){return v<50},10)').map(x => x.atb + ' ' + x.pct + ' ' + x.rez)), J(['Ciprofloxacina 30 14']));
    const iso = (y, m, o, sus, x) => Object.assign({ id: 'i' + Math.random(), year: y, date: y + '-0' + m + '-05', organism: o, organism_code: '', section: 'A', source: 'lab', susceptibility: sus.map(z => ({ atb_code: z[0], atb_name: z[1], result: z[2] })) }, x);
    const LI = [iso(2026, 1, 'Escherichia coli', [['J01MA02', 'Ciprofloxacina', 'S']]), iso(2026, 2, 'Escherichia coli', [['J01MA02', 'Ciprofloxacina', 'R']], { source: 'iaam' }), iso(2025, 2, 'Escherichia coli', [['J01MA02', 'Ciprofloxacina', 'S']]), iso(2025, 9, 'Escherichia coli', [['J01MA02', 'Ciprofloxacina', 'R']])];
    const y0 = (y, m) => c.$('(function(o){return [o.n,o.iaam,o.mean]})(_abgYear(' + J(LI) + ',[],' + y + ',true,' + m + '))');
    t('_abgYear: izolatele, cele din IAAM si media S; anul trecut doar pana la ultima luna cu izolate (septembrie iese); fara rezultate media e null', J([y0(2026, 12), y0(2025, 2), y0(2024, 12)]), J([[2, 1, 50], [1, 0, 100], [0, 0, null]]));
    // — XDR: C. auris raportabila, neinscrisa / inscrisa in registru; fara nimic de raportat titlul e verde
    const CA = iso(2026, 3, 'Candida auris', [], { id: 'ca', section: 'B' });
    const xdr = async (x, L, reg, E) => { db(x, { lab_isolates: L }); return x.$('(async function(){var d=await xdrRun(2026,0),r={};if(' + reg + ')d.rezultate.forEach(function(z){r[z.iso_key]={}});return _xdrStoryHTML(d,r,' + E + ')})()'); };
    const x1 = await xdr(c, LI.concat([CA]), false, false), x2 = await xdr(c, LI.concat([CA]), true, false), x3 = await xdr(c, LI, false, false), x4 = await xdr(e, LI.concat([CA]), false, true);
    t('XDR: 1 izolat de raportat (C. auris), pe clasa si sectie, neinscris in registru; inscris = fraza verde',
      J([/1 izolat de raportat la autoritatea de sanatate publica in 2026/.test(tx(x1)), /Pe clase: C\. auris \(1\); pe sectii: Beta \(1\)\./.test(tx(x1)), /1 izolat nu este inca in registrul de alerte/.test(tx(x1)), /Toate sunt in registrul de alerte\./.test(tx(x2))]), J([true, true, true, true]));
    t('XDR: fara nimic de raportat titlul e verde si nicio cifra nu e rosie; engleza ia autoritatea in engleza', J([/Niciun izolat de raportat/.test(tx(x3)), /ac-st-al|ac-st-f-al/.test(x3), /1 isolate to report to Public Health in 2026/.test(tx(x4)), nP(x1) <= 5]), J([true, false, true, true]));
    t('Antibiograma: povestea cu izolatele, legatura spre alerte si cel mult cinci fraze', J(await (async () => { db(c, { lab_isolates: LI.concat([CA]) }); const h = await c.$('_abgStoryHTML(' + J(LI.concat([CA])) + ',true,false)'); return [/3 izolate/.test(tx(h)), /1 izolat de raportat la autoritatea de sanatate publica\. Vezi alertele\./.test(tx(h)), nP(h) <= 5]; })()), J([true, true, true]));
  }

  // ═════════════ 1.2: raportul unui an incheiat ═════════════
  {
    sec('1.2: scaderea fata de anul trecut — „anul nu este incheiat” doar in anul in curs');
    const c = appCtx({ lang: 'ro' }), ca = n => J(Array.from({ length: n }, (_, i) => ({ year: 1, month: i + 1, section: 'A' })));
    const tx = async iso => c.at(iso, () => c.$('(function(){A.year=2026;return analyzeIAAM(' + ca(2) + ',' + ca(4) + ',null,{},null,"ian–sep").narrative.join(" ")})()'));
    const f = x => [/se constata o scadere cu 2 cazuri/.test(x), /anul nu este incheiat/.test(x)];
    t('decembrie 2026: scadere, anul neincheiat; ianuarie 2027, raportul lui 2026: aceeasi scadere, fara fraza', J([f(await tx('2026-12-22T10:00:00')), f(await tx('2027-01-11T10:00:00'))]), J([[true, true], [true, false]]));
  }

  // ═════════════ 1.2: un dialog in care s-a scris ceva nu se inchide fara intrebare ═════════════
  {
    sec('1.2: dialogurile cu date nesalvate');
    const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '..', 'src', 'js'), cancel = [];
    fs.readdirSync(DIR).filter(f => /\.js$/.test(f)).forEach(f => fs.readFileSync(path.join(DIR, f), 'utf8').split('\n').forEach(l => {
      (l.match(/onclick="closeM\(\)">('\+)?(\(isEN\?'Cancel'|T\('btn_cancel'\)|Cancel|Anule?a?za|Anulează)/g) || []).forEach(() => cancel.push(f)); }));
    // fara nimic de pierdut: previzualizarea AI, tipul auditului, dialogul raportului IGM, cele doua importuri HelicsWin (alegerea fisierului)
    t('„Anuleaza” inchide direct doar dialogurile fara date scrise; restul trec prin safeCloseM', J([...new Set(cancel)].sort()), J(['ai.js', 'audituri.js', 'pps.js']));
    const c = appCtx({ lang: 'ro' });
    t('safeCloseM / safeCloseAbg: cu modificari intreaba, fara ele inchide', J(c.$('(function(){var log=[],o1=showUnsavedWarning,o2=closeM,o3=closeAbgModal;'
      + 'showUnsavedWarning=function(f){log.push(f?"intreaba+":"intreaba")};closeM=function(){log.push("inchide")};closeAbgModal=function(){log.push("inchideAbg")};'
      + '_formDirty=true;safeCloseM();_formDirty=false;safeCloseM();_abgDirty=true;safeCloseAbg();_abgDirty=false;safeCloseAbg();'
      + 'showUnsavedWarning=o1;closeM=o2;closeAbgModal=o3;return log})()')), J(['intreaba', 'inchide', 'intreaba+', 'inchideAbg']));
  }

  // ═════════════ 1.2+: graficele si tabelele din afara dashboard-ului ═════════════
  {
    sec('1.2+: barele, liniile si schimbarea in cifre (charts.js, multian.js, autocontrol.js)');
    const c = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' }), tx = h => String(h).replace(/<title>[^<]*<\/title>/g, '').replace(/<[^>]*>/g, '');
    // cifra aratata e cea reala: o singura proba neconforma nu mai trage toate probele sectiei la neconforme (defectul din v14.0)
    const TR = (x, cau) => x.$('acTypeRows([{id:"a",name:"Suprafete"},{id:"b",name:"Maini"},{id:"z",name:"Apa"}],[{id:"s1"},{id:"s2"}],{a:{s1:{total:60,nc:8},s2:{total:48,nc:1}},b:{s1:{total:10,nc:9}}},' + (cau || 'null') + ')');
    const R = TR(c);
    t('acTypeRows: neconformele numarate o data (9 din 108, nu toate ale sectiei); la egalitate, tipul cu mai multe probe; coloanele fara teste separat',
      J([R.rows.map(r => [r.n, r.nc, r.t]), R.none]), J([[['Suprafete', 9, 108], ['Maini', 9, 10]], ['Apa']]));
    const ch = (x, r) => x.$('_acTypeChart(' + J(r) + ',{sub:"s",w:["tipurile de proba","sample types"],go:"_acTypeGo"},' + (x === e) + ')'), h1 = ch(c, R);
    t('_acTypeChart: titlul spune constatarea, randul are cifra si procentul, duce la lista tipului; fara teste spus o data',
      J([/<h3>Suprafete: <span[^>]*>9 din 108 \(8,3%\)<\/span> neconforme, cele mai multe dintre tipurile de proba<\/h3>/.test(h1), /9 din 108 \(8,3%\)/.test(tx(h1)), (h1.match(/onclick="_acTypeGo\(/g) || []).length, /Fara teste in perioada: Apa\./.test(h1)]), J([true, true, 2, true]));
    t('_acTypeChart: fara neconforme nimic rosu; fara teste nimic', J([/chb-alarm|ac-st-al/.test(ch(c, { rows: [{ id: 'a', n: 'A', t: 5, nc: 0, ca: 0 }], none: [] })), /No non-compliant result/.test(ch(e, { rows: [{ id: 'a', n: 'A', t: 5, nc: 0, ca: 0 }], none: [] })), ch(c, { rows: [], none: ['x'] })]), J([false, true, '']));
    t('chBar: procentele din atributele SVG; un segment mic se vede (0,8 %), unul 0 nu se deseneaza; textul escapat; referinta ca linie',
      J([(b => [(b.match(/<rect class="chb-/g) || []).length - 1, /width="0\.8%"/.test(b), /<title>&lt;b&gt;<\/title>/.test(b), /class="chb-ref" x1="50%"/.test(b)])(c.$('chBar([{n:1,c:"alarm",l:"<b>"},{n:0,c:"ok"},{n:400,c:"soft"}],1000,{v:500})'))]), J([[2, true, true, true]]));
    t('barList: scara = cel mai lung rand; un rand fara actiune nu e buton', J([/width="100%" height="12" rx="3"><\/rect><\/svg>/.test(c.$('barList([{l:"A",segs:[{n:4,c:"soft"}],v:"4"},{l:"B",segs:[{n:2,c:"soft"}],v:"2"}])')), /<button/.test(c.$('barList([{l:"A",segs:[],v:"0"}])'))]), J([true, false]));
    // tinta de tip „cel mult” depasita: 3,66 fata de 2 -> tinta inaintea capatului barei (pana la 1.2 bara era plina si la 0,97, si la 3,66)
    t('bullet: valoarea si tinta pe aceeasi scara; o depasire se vede; procentele nu trec de 100', J([(b => [+b.match(/class="chb-alarm" x="0%" y="0" width="([\d.]+)%/)[1] > +b.match(/x1="([\d.]+)%/)[1]])(c.$('bullet(3.66,2,"alarm")'))[0], /x1="90%"/.test(c.$('bullet(95,90,"okf",100)'))]), J([true, true]));
    const mc = (x, v, up, f) => tx(x.$('maChange(' + J(v) + ',' + up + ',' + J(f || {}) + ')'));
    t('maChange: sageata in sus / jos si „p.p.” (explicat in capul de tabel) la procente, % la cantitati, numarul la cazuri; „la fel”; „—” fara un an',
      J([mc(c, [42.9, 47.8], false, { pp: 1 }), mc(c, [62044, 60635], null, { rel: 1 }), mc(c, [37, 38], false), mc(c, [32, 32], null), mc(c, [null, 5], true), mc(e, [90.8, 92.4], true, { pp: 1 })]),
      J(['↑ 4,9 p.p.', '↓ 2,3%', '↑ 1', 'la fel', '—', '↑ 1.6 pp']));
    const cls = (v, up, f) => (c.$('maChange(' + J(v) + ',' + up + ',' + J(f || {}) + ')').match(/class="([^"]+)"/) || [])[1];
    t('maChange: culoarea doar la o schimbare care conteaza (37 -> 38 fara culoare) si doar cu un sens bun sau rau', J([cls([37, 38], false) === cls([1, 2], null), cls([10, 20], false) !== cls([10, 20], true), cls([10, 20], null) === cls([20, 10], null)]), J([true, true, true]));
  }
  {
    sec('1.2+: Play pe IAAM, Autocontrol si XDR (play_charts.js)');
    const c = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' }), tx = h => String(h).replace(/<title>[^<]*<\/title>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    [c, e].forEach(x => x.$('CFG.sections=[{id:"a",name:"Alfa",type:"sectie"},{id:"b",name:"Beta",type:"sectie"}];CFG.probe_types=[{id:"m",name:"Maini"}]'));
    t('plDay: zile intregi fata de 1 ianuarie, peste schimbarea orei si in an bisect; data necitibila = null', J(['2026-01-01', '2026-03-30', '2026-10-26', 'x'].map(d => c.$('plDay("' + d + '",2026)')).concat(c.$('plDay("2028-12-31",2028)'))), J([0, 88, 298, null, 365]));
    const k = (s, d) => ({ section: s, date_confirmed: d, year: 2026 });
    const IA = [k('a', '2026-01-05'), k('a', '2026-02-05'), k('b', '2026-02-06'), k('b', '2026-06-10'), k('a', ''), k('a', '2025-12-30')];
    const ia = (x, L, m) => x.$('(function(o){return o&&{t:o.title,n:o.note,a:o.sub(o.to),b:o.sub(35),d0:(o.draw(35).match(/<circle/g)||[]).length,d1:(o.draw(o.to).match(/<circle/g)||[]).length,now:/plc-now/.test(o.draw(35)),end:/plc-now/.test(o.draw(o.to)),l:o.label(o.to)}})(iaamPlay(' + J(L) + ',2026,' + m + ',' + (x === e) + '))');
    const i1 = ia(c, IA, 6), i2 = ia(e, IA, 6);
    t('iaamPlay: cele trei luni cu cele mai multe cazuri in titlu; ultimul desen are toate cazurile, unul din mijloc doar pe cele de pana atunci; cazurile fara data in perioada se spun',
      J([i1.t, i1.d0, i1.d1, i1.now, i1.end, i1.l, /^2 cazuri fara data confirmarii/.test(i1.n)]), J(['3 din cele 4 cazuri IAAM au fost in ian–mar 2026', 2, 4, true, false, '30 iunie', true]));
    t('iaamPlay: fraza zilei (sectia doar cu cel putin doua cazuri in 30 de zile) si a perioadei; engleza', J([tx(i1.b), tx(i1.a), i2.t]), J(['5 februarie · 2 cazuri', 'ian–iun 2026 · 4 cazuri , cele mai multe pe Alfa (2) si Beta (2)', '3 of the 4 HAI cases were in Jan–Mar 2026']));
    t('iaamPlay: sub 4 cazuri nu are ce derula; numele sectiei escapat in titlu', J([ia(c, IA.slice(0, 3), 6), (c.$('CFG.sections[0].name="<b>x"'), /<b>x/.test(ia(c, [1, 4, 7, 10].map(m => k('a', '2026-' + (m < 10 ? '0' : '') + m + '-05')), 12).t))]), J([null, false]));
    c.$('CFG.sections[0].name="Alfa"');
    const p = (s, d, q, r) => ({ section: s, probe_type: 'm', date: d, month: +d.slice(5, 7), quarter: q, year: 2026, result: r || 'neconform' });
    const AC = [p('a', '2026-01-10', 1), p('a', '2026-05-10', 2), p('b', '2026-02-10', 1), p('b', '2026-02-20', 1), p('b', '2026-06-20', 2, 'conform')];
    const ac = (x, L) => x.$('(function(o){return o&&{t:o.title,s:o.sub(o.to),m:o.sub(60),arcs:(o.draw(o.to).match(/plc-arc/g)||[]).length,arcm:(o.draw(60).match(/plc-arc/g)||[]).length,dots:(o.draw(o.to).match(/<circle/g)||[]).length}})(acPlay(' + J(L) + ',2026,' + (x === e) + '))');
    const a1 = ac(c, AC);
    t('acPlay: doar neconformele; un loc revine doar in alt trimestru (Beta de doua ori in T1 nu revine); arcul apare odata cu revenirea',
      J([a1.t, a1.dots, a1.arcs, a1.arcm, tx(a1.m)]), J(['4 probe neconforme, iar in 1 loc neconformitatea revine', 4, 1, 0, '2 martie · 3 probe neconforme , niciuna repetata pana acum']));
    t('acPlay: sub doua neconforme nu are ce derula; engleza', J([ac(c, AC.slice(3)), ac(e, AC).t]), J([null, '4 non-compliant samples, and in 1 place the non-compliance came back']));
    // XDR: spitalizarile care se suprapun; aceeasi zi de externare si internare nu e o suprapunere
    const x = (i, o, a, s, d, cl) => ({ initials: i, organism: o, section: 'a', date_admission: a, date_sample: s, date_valid: '', date_discharge: d, clasa: cl || 'XDR' });
    const XA = [x('P.I.', 'Klebsiella pneumoniae', '2026-08-28', '2026-09-09', '2026-09-26'), x('D.T.', 'klebsiella pneumoniae ', '2026-09-05', '2026-09-16', ''), x('H.U.', 'Acinetobacter baumannii', '2026-09-01', '2026-09-02', '2026-09-03'),
      x('A.A.', 'Acinetobacter baumannii', '2026-09-03', '2026-09-04', '2026-09-10'), x('B.B.', 'Klebsiella pneumoniae', '', '2026-09-10', '')];
    const G = (y, L) => c.at(y, () => c.$('xdrPlayGroups(' + J(L) + ',2026).map(function(g){return [g.org,g.P.map(function(r){return r.i}).join("+"),g.days,g.cls]})'));
    t('xdrPlayGroups: acelasi germen (fara majuscule si spatii), cu cel putin o zi impreuna; fara data internarii nu intra; pacientul inca internat merge pana azi',
      J([G('2026-12-23T10:00:00', XA), G('2026-12-23T10:00:00', XA.slice(2)), G('2026-12-23T10:00:00', [XA[0], Object.assign({}, XA[1], { clasa: 'PDR' })])[0][3]]), J([[['Klebsiella pneumoniae', 'P.I.+D.T.', 21, 'XDR']], [], '']));
    const xp = (y, E) => c.at('2026-12-23T10:00:00', () => (E ? e : c).$('(function(L){var o=xdrPlay(xdrPlayGroups(L,2026)[0],2026,' + E + ');return [o.title,o.sub(o.to),/plc-band/.test(o.draw(plDay("2026-09-04",2026))),/plc-band/.test(o.draw(o.to)),o.to-o.from]})(' + J(XA) + ')'));
    const x1 = xp(0, false);
    t('xdrPlay: titlul, zilele impreuna, banda doar dupa a doua internare; un pacient inca internat nu lungeste desenul pana azi', J([x1[0], tx(x1[1]), x1[2], x1[3], x1[4] < 40]), J(['Klebsiella pneumoniae XDR pe Alfa: 2 pacienti, internati in acelasi timp', '30 septembrie · 2 alerte , 21 de zile internati in acelasi timp', false, true, true]));
    t('plcHTML: fara date nimic; cu date, desenul de la ultimul pas e in pagina (spune totul si fara Play)', J([c.$('plcHTML("t",null)'), (c.$('plcHTML("t",iaamPlay(' + J(IA) + ',2026,6,false))').match(/<circle/g) || []).length]), J(['', 4]));
  }
  // ═════════════ 1.3: focarul derulat zi cu zi (foc_derulat.js) si butonul comun (play.js) ═════════════
  {
    sec('1.3: focReplay (modelul, titlul, textul zilei), playStepMs');
    const r = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' });
    [r, e].forEach(c => c.$('CFG.sections=[{id:"n",name:"Neurologie"},{id:"m",name:"Medicina"},{id:"c",name:"Chirurgie"}],1'));
    const C = (id, sec, on, adm, dis, o) => Object.assign({ id: id, patient: id.toUpperCase(), section: sec, date_symptom_onset: on, date_admission: adm, date_discharge: dis }, o);
    const CS = [C('b', 'm', '2026-03-05', '2026-03-01', '2026-03-08'), C('a', 'n', '2026-03-02', '2026-01-10', '2026-03-20'), C('d', 'n', '2026-03-05', '2026-03-04', ''),
      C('x', 'n', '2026-03-03', '2026-03-01', '', { classification: 'infirmat' }), C('y', 'n', '', '', '')];
    const F = { status: 'confirmat', actions: [{ action: 'Izolare', deadline: '2026-03-03', status: 'finalizat' }, { action: 'Screening', deadline: '2026-03-10', status: 'in_lucru' }, { action: 'Fara termen', deadline: '' }] };
    const FC = Object.assign({}, F, { status: 'inchis', date_stop: '2026-03-09' });
    const M = (c, f, cs, azi, x) => c.at('2026-04-01T10:00:00', () => c.$('(function(){var M=focReplay(' + J(f) + ',' + J(cs) + ',' + J(azi) + ');return ' + x + '})()'));
    t('zilele: de la cel mult 14 zile inainte de primul debut pana la ultimul termen + 7 zile si marginea', J(await M(r, F, CS, '2026-04-01', '[M.n,M.first,M.last,M.stop,M.cases,M.out,M.noDate,M.more]')), J([31, 14, 17, null, 3, 1, 1, true]));
    t('sectiile in ordinea primului debut; internarea dinaintea ferestrei e taiata si spusa; fara externare, pana la capat (focar deschis)', J(await M(r, F, CS, '2026-04-01', 'M.secs.map(function(s){return [s.id,s.rows.map(function(p){return [p.name,p.from,p.on,p.to,p.cut,p.out]})]})')),
      J([['n', [['A', 0, 14, 30, true, 32], ['D', 16, 17, 30, false, null]]], ['m', [['B', 13, 17, 20, false, 20]]]]));
    t('debuturile pe zi: vector plin, suma = cazurile', J(await M(r, F, CS, '2026-04-01', '[M.day.length===M.n,M.day.reduce(function(a,b){return a+b},0),M.day[14],M.day[17]]')), J([true, 3, 1, 2]));
    t('masurile cu termen: finalizata / depasita; cea fara termen nu se deseneaza', J(await M(r, F, CS, '2026-04-01', 'M.acts.map(function(a){return [a.d,a.t,a.done,a.late]})')), J([[15, 'Izolare', true, false], [22, 'Screening', false, true]]));
    t('titlul, ro si en', J([await M(r, F, CS, '2026-04-01', 'focReplayTitle(M,false)'), await M(e, F, CS, '2026-04-01', 'focReplayTitle(M,true)')]), J(['3 cazuri in 4 zile: 2 in Neurologie, 1 in Medicina', '3 cases in 4 days: 2 in Neurologie, 1 in Medicina']));
    t('titlul: un singur caz; trei sectii = primele doua si restul; o singura zi', J([await M(r, F, [CS[1]], '2026-04-01', 'focReplayTitle(M,false)'), await M(r, F, CS.concat([C('e', 'c', '2026-03-05', '2026-03-05', '')]), '2026-04-01', 'focReplayTitle(M,false)'), await M(r, F, [CS[0], CS[2]], '2026-04-01', 'focReplayTitle(M,false)')]),
      J(['1 caz, pe 2 martie, in Neurologie', '4 cazuri in 4 zile: 2 in Neurologie, 1 in Medicina si 1 in alte sectii', '2 cazuri intr-o singura zi: 1 in Medicina, 1 in Neurologie']));
    const tx = async (c, f, i, en) => (await M(c, f, CS, '2026-04-01', 'focReplayText(M,' + i + ',' + en + ')')).replace(/<[^>]+>/g, '');
    t('textul zilei: inainte, la debut, intre debuturi, dupa', J([await tx(r, F, 0, false), await tx(r, F, 14, false), await tx(r, F, 16, false), await tx(r, F, 17, false), await tx(e, F, 18, true)]),
      J(['16 februarie · niciun caz inca', '2 martie · 1 caz, nou: A (Neurologie)', '4 martie · 1 caz, 2 zile fara debut nou', '5 martie · 3 cazuri, nou: D (Neurologie), B (Medicina)', '6 March · 3 cases, 1 day without a new onset']));
    t('focar inchis: din ziua inchiderii o spune, cu zilele de la ultimul debut; o inchidere scrisa inaintea ultimului debut nu se ia in seama', J([await tx(r, FC, 21, false), await tx(r, FC, 20, false), await M(r, Object.assign({}, FC, { date_stop: '2026-03-01' }), CS, '2026-04-01', 'M.stop')]),
      J(['9 martie · focar inchis, la 4 zile de la ultimul debut', '8 martie · 3 cazuri, 3 zile fara debut nou', null]));
    t('fara debut: data cazului; fara nicio data, infirmate sau peste FOC_RP_MAX zile: niciun desen (ramane curba)', J([await M(r, F, [C('z', 'n', '', '2026-03-01', '', { date_confirmed: '2026-03-04' })], '2026-04-01', 'M.start+M.first===_tlDayN("2026-03-04")'),
      await M(r, F, [CS[4]], '2026-04-01', 'M'), await M(r, F, [CS[3]], '2026-04-01', 'M'), await M(r, F, [CS[1], C('q', 'n', '2026-10-02', '', '')], '2026-12-01', 'M')]), J([true, null, null, null]));
    t('numele si masurile trec prin esc() in desen', /<img/.test(await M(r, Object.assign({}, F, { actions: [{ action: '<img src=x>', deadline: '2026-03-03' }] }), [C('k', 'n', '2026-03-02', '', '', { patient: '<img src=y>' })], '2026-04-01', 'focReplayHTML(' + J(Object.assign({}, F, { actions: [{ action: '<img src=x>', deadline: '2026-03-03' }] })) + ',' + J([C('k', 'n', '2026-03-02', '', '', { patient: '<img src=y>' })]) + ')')), false);
    t('playStepMs: 450 ms pe pas, cu toata derularea intre 4 si 14 secunde; valoarea data castiga', J([r.$('playStepMs(20)'), r.$('playStepMs(2)*2'), Math.round(r.$('playStepMs(100)') * 100), r.$('playStepMs(100,300)')]), J([450, 4000, 14000, 300]));
  }

  // ═════════════ 1.3: fisa sectiei (fisa_sectie.js) ═════════════
  {
    sec('1.3: fisaSecFrom (modelul), titlul, propozitiile, cifrele, pagina');
    const r = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' });
    [r, e].forEach(c => c.$('CFG.sections=[{id:"a",name:"ATI <b>"},{id:"n",name:"Neurologie"}],CFG.hospital_name="Spital & Co",1'));
    const ia = (id, y, m, o) => Object.assign({ id: id, year: y, month: m, section: 'a', patient_initials: 'Q.Z.' }, o);
    const H = (oz) => ({ months: Array.from({ length: 12 }, (_, i) => ({ sections: oz[i] ? [{ section_id: 'a', omzile: oz[i] }] : [] })) });
    const au = (y, m, pct, o) => Object.assign({ section: 'a', year: y, date: y + '-0' + m + '-10', compliance_pct: pct, audit_type: 'hand_hygiene' }, o);
    const mi = (y, m, res) => ({ section: 'a', year: y, month: m, result: res });
    const D0 = { iaam: [ia('1', 2026, 1), ia('2', 2026, 3), ia('3', 2026, 3), ia('4', 2026, 3, { classification: 'infirmat' }), ia('5', 2026, 2), ia('9', 2026, 1, { section: 'n' }), ia('p', 2025, 1), ia('q', 2025, 11)],
      audits: [au(2026, 2, 70, { measures: ' Reinstruire ', measure_responsible: 'As. X', measure_deadline: '2026-04-01' }), au(2026, 3, 90), au(2025, 2, 60)],
      outbreaks: [{ id: 'f', status: 'confirmat', case_ids: ['2', '3'], sections: ['a'], actions: [{ action: 'Probe', deadline: '2026-03-20', status: 'in_lucru' }, { action: 'Gata', deadline: '2026-03-01', status: 'finalizat' }, { action: 'Fara termen', status: 'in_lucru' }] },
        { id: 'g', status: 'inchis', case_ids: ['1'], sections: ['a'], actions: [{ action: 'Veche', deadline: '2026-01-01', status: 'in_lucru' }] }],
      micro: [mi(2026, 1, 'conform'), mi(2026, 3, 'neconform'), mi(2025, 2, 'conform')], ha: H([1000, 0, 1000]), haP: H([1000, 0, 1000]), nc: [{ date: '2026-01-05', what: 'veche', res: '' }, { date: '2026-03-05', what: 'noua', res: 'E. coli' }], lastAc: 2 };
    const M = (c, d, x, y, lm) => c.at('2026-06-01T10:00:00', () => c.$('(function(){var D=fisaSecFrom(' + J(d) + ',"a",' + (y || 2026) + ',' + (lm || 6) + ');return ' + x + '})()'));
    t('perioada = ultima luna cu ceva inregistrat; anul trecut pe aceleasi luni; infirmatele si alte sectii nu se numara', J(await M(r, D0, '[D.e,D.cases,D.casesP,D.bm,D.bmP]')), J([3, 4, 1, [1, 1, 2], [1, 0, 0]]));
    t('rata: doar lunile cu zile-pacient ale sectiei, cazul din afara lor spus; anul trecut pe aceleasi luni', J(await M(r, D0, '[D.ms,D.rate,D.rateP,D.out]')), J([[1, 3], 1.5, 0.5, 1]));
    t('anul trecut fara zile-pacient intr-o luna: rata lui nu se compara', await M(r, Object.assign({}, D0, { haP: H([1000]) }), 'D.rateP'), null);
    t('focarul: cel putin doua cazuri, cu luna lor; sub doua, niciun focar', J([await M(r, D0, '[D.foc.n,D.foc.open,D.fm]'), await M(r, Object.assign({}, D0, { outbreaks: [D0.outbreaks[1]] }), 'D.foc')]), J([[2, true, [0, 0, 2]], null]));
    t('masurile: doar cele nefinalizate din focarele deschise, dupa termen, cu depasirea', J(await M(r, D0, 'D.acts.map(function(a){return [a.t,a.late]})')), J([['Probe', true], ['Fara termen', false]]));
    t('auditurile: media, anul trecut, cel mai slab, masurile cerute; neconformele de la cel mai nou', J(await M(r, D0, '[D.aud,D.audP,D.audN,D.low[0].pct,D.auds.map(function(a){return a.t}),D.nc.map(function(n){return n.what})]')), J([80, 60, 2, 70, ['Reinstruire'], ['noua', 'veche']]));
    t('nimic inregistrat in sectie: null, nu o fisa goala', await M(r, { ha: null, haP: null }, 'D'), null);
    const ti = (c, d, en) => M(c, d, 'fisaSecTitle(D,' + en + ').replace(/<[^>]+>/g,"")');
    t('titlul: mai multe cazuri si focarul; ro, en', J([await ti(r, D0, false), await ti(e, D0, true)]), J(['ATI &lt;b&gt;: 4 cazuri IAAM, cu 3 mai multe decat anul trecut; 2 in martie, din acelasi focar', 'ATI &lt;b&gt;: 4 HAI cases, 3 more than last year; 2 in March, from one outbreak']));
    const D1 = { audits: [au(2026, 3, 90)], ha: H([]), haP: null };
    t('titlul: niciun caz si niciun an trecut in baza; anul trecut fara cazuri; toate din focar', J([await ti(r, D1, false), await ti(r, Object.assign({}, D1, { iaam: [ia('z', 2025, 1, { section: 'n' })] }), false),
      await ti(r, { iaam: [D0.iaam[1], D0.iaam[2]], outbreaks: [D0.outbreaks[0]], ha: H([]), haP: null }, false)]), J(['ATI &lt;b&gt;: niciun caz IAAM', 'ATI &lt;b&gt;: niciun caz IAAM, ca anul trecut', 'ATI &lt;b&gt;: 2 cazuri IAAM; toate din acelasi focar']));
    t('fara zile-pacient: numarul de cazuri in locul ratei, si propozitia o spune', J([await M(r, Object.assign({}, D0, { ha: H([]) }), 'fisaSecFigs(D,false)[0].v'), /nu exista rata/.test(await M(r, Object.assign({}, D0, { ha: H([]) }), 'fisaSecParas(D,false).join(" ")'))]), J([4, true]));
    t('culoarea cifrei: de urmarit la rata care creste, bine la auditurile care cresc', J(await M(r, D0, 'fisaSecFigs(D,false).slice(0,2).map(function(f){return f.st})')), J(['wn', 'ok']));
    const many = Object.assign({}, D0, { nc: Array.from({ length: 9 }, (_, i) => ({ date: '2026-03-0' + (i + 1), what: '<img src=x> ' + 'cuvant '.repeat(40), res: '' })) });
    const h = await M(r, many, 'fisaSecHTML(D,false,"01.06.2026")');
    t('pagina: textele prin esc(), nicio initiala, listele plafonate cu restul numarat, textul lung taiat la cuvant', J([/<img/.test(h), /Q\.Z\./.test(h), /si inca 5 rezultate/.test(h), /cuvant…</.test(h), /Spital &amp; Co/.test(h)]), J([false, false, true, true, true]));
    t('pagina in engleza nu are text romanesc', /sectiei|Masuri|termen |cazuri/.test((await M(e, D0, 'fisaSecHTML(D,true,"01.06.2026")')).replace(/Reinstruire/g, '')), false);
  }

  // ═════════════ 1.3: cautarea rapida (cauta.js) ═════════════
  {
    sec('1.3: cautarea rapida — cqScore, cqFind (cifrele = listele), iaamSearchHit');
    const r = appCtx({ lang: 'ro' }), e = appCtx({ lang: 'en' });
    [r, e].forEach(c => c.$('CFG.sections=[{id:"n",name:"Neurologie"},{id:"nc",name:"Neurochirurgie"},{id:"a",name:"ATI"},{id:"p",name:"Pediatrie"}],1'));
    const sc = (q, t_, k) => r.$('cqScore(' + J(q) + ',' + J(t_) + ',' + J(k || '') + ')');
    t('potrivirea: inceputul titlului, inceputuri de cuvinte, in interior de la 4 litere, cuvintele-cheie, nimic', [sc('neuro', 'Neurologie'), sc('chir gen', 'Sectia Chirurgie generala'), sc('logie', 'Neurologie'), sc('ati', 'Autorizatie'), sc('gdpr', 'Securitate', 'gdpr'), sc('xyz', 'Neurologie'), sc('  ', 'Neurologie')], [0, 1, 2, -1, 3, -1, -1]);
    t('fara diacritice si majuscule', [sc('SECȚII', 'Sectii'), sc('sectii', 'Secții')], [0, 0]);
    const ca = (y, s, g, o) => Object.assign({ year: y, section: s, patient_initials: 'Q.Z.', germeni: g.map(n => ({ name: n })) }, o);
    const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    const D = { year: 2026, maxYear: 2027, actions: [], places: [], foc: [], docs: [],
      iaam: many(20, () => ca(2026, 'p', ['Escherichia coli'])).concat([ca(2026, 'n', ['Klebsiella pneumoniae', 'Escherichia coli']), ca(2025, 'n', ['Klebsiella pneumoniae']), ca(2024, 'a', ['Serratia marcescens']), ca(2025, 'a', ['Serratia marcescens']), ca(2025, 'a', ['Serratia marcescens'])]),
      auto: many(100, i => ({ id: 'a' + i, year: 2026, section: 'p', reg_number: String(500 + i) })).concat([{ id: 'x', year: 2026, section: 'n', reg_number: '7', date: '2026-01-02' }, { id: 'y', year: 2025, section: 'n', reg_number: '128/2025', date: '2025-01-02' }, { id: 'z', year: 2026, section: 'n', reg_number: '1128', date: '2026-03-02' }]) };
    const f = (c, q, en, d) => c.$('cqFind(' + J(q) + ',Object.assign(' + J(D) + ',{sections:CFG.sections},' + J(d || {}) + '),' + !!en + ').map(function(g){return [g.g,g.items.map(function(x){return [x.t,x.s]})]})');
    const S = (g, n) => (g.find(x => x[0] === n) || [0, []])[1].map(x => x[1]);
    const c5 = c => c.$('cqFind("pediatrie",Object.assign(' + J(D) + ',{sections:[{id:"p1",name:"Pediatrie I"},{id:"p2",name:"Pediatrie II"},{id:"p",name:"Pediatrie"}]}),false).map(function(g){return [g.g,g.items.map(function(x){return [x.t,x.s]})]})');
    // 21 in loc de 20: _roDe intoarce adevarat / fals, nu text (prins la macheta)
    t('numarul de pe rand la 20 si 100, cu „de”; ro si en', [S(f(r, 'pediatrie'), 'Sectii'), S(f(e, 'pediatrie', true), 'Wards')], [['Pagina sectiei, 2026', '20 de cazuri IAAM, 2026', '100 de probe, 2026'], ['Ward page, 2026', '20 HAI cases, 2026', '100 samples, 2026']]);
    t('singularul; o sectie singura potrivita are si listele ei, mai multe doar fisele', [S(f(r, 'neurologie'), 'Sectii'), f(r, 'e', false)[0][0] === 'Sectii', S(f(r, 'neuro'), 'Sectii').length], [['Pagina sectiei, 2026', '1 caz IAAM, 2026', '2 probe, 2026'], false, 4]);
    t('germenul: cazurile anului ales; fara cazuri in el, ultimul an cu cazuri, scris pe rand', [S(f(r, 'escherichia'), 'Germeni'), S(f(r, 'klebs'), 'Germeni'), S(f(r, 'serratia'), 'Germeni')], [['21 de cazuri IAAM, 2026'], ['1 caz IAAM, 2026'], ['2 cazuri IAAM, 2025']]);
    t('numele exact al unei sectii are listele ei si cand se potrivesc mai multe', S(c5(r), 'Sectii').slice(0, 3), ['Pagina sectiei, 2026', '20 de cazuri IAAM, 2026', '100 de probe, 2026']);
    t('focarul se gaseste si dupa germen', f(r, 'norovirus', false, { foc: [{ id: 'f', year: 2025, name: 'Sectia 3', pathogen: 'Norovirus' }] }).find(g => g[0] === 'Inregistrari'), ['Inregistrari', [['Sectia 3', 'Focar, 2025']]]);
    t('un numar de inregistrare salvat ca numar nu opreste cautarea', r.$('iaamSearchHit({reg_number:35},"35")'), true);
    t('numarul de proba: intai cele care incep cu el; un an scris duce pe anul acela', [f(r, '128')[0][1].map(x => x[0].split(',')[0]), f(r, '2025').find(g => g[0] === 'Actiuni')[1][0][0], f(r, '2026').some(g => g[0] === 'Actiuni')], [['Proba nr. 128/2025', 'Proba nr. 1128'], 'Treci pe anul 2025', false]);
    t('initialele: cautarea paginii IAAM, pe anul ales', S(f(r, 'Q.Z.'), 'Inregistrari'), ['21 de cazuri IAAM, 2026']);
    t('ultimul rand e mereu manualul, si fara nicio potrivire', [f(r, 'zzzz'), f(e, 'zzzz', true)], [[['', [['Cauta in manual „zzzz”', '']]]], [['', [['Search the manual for “zzzz”', '']]]]]);
    const act = (c, q, en) => c.$('cqFind(' + J(q) + ',Object.assign(' + J(D) + ',{sections:[],actions:cqActions(' + !!en + ')}),' + !!en + ').map(function(g){return g.items.map(function(x){return x.t})})[0][0]');
    t('actiunile: „caz”, „case”, „backup”', [act(r, 'caz'), act(e, 'new hai', true), act(r, 'backup')], ['Caz IAAM nou', 'New HAI case', 'Descarca acum un backup']);
    r.$('CFG.dp_use_fo=false,1');
    t('numarul FO nu se gaseste cand spitalul nu il foloseste; cu bifa, da', [r.$('iaamSearchHit({fo_number:"98765"},"98765")'), (r.$('CFG.dp_use_fo=true,1'), r.$('iaamSearchHit({fo_number:"98765"},"98765")'))], [false, true]);
  }

  // ═════════════ 1.3: textul din date se afiseaza ca text ═════════════
  {
    sec('1.3: textul din date in marcaj — fn, listele, argumentele handlerelor');
    const c = appCtx({ lang: 'ro' }), X = '\'"><xq-1>';
    t('fn: numar, numar scris ca text, zero, lipsa; un text care nu e numar da „—”', c.$('[fn(1234),fn("1234"),fn(0),fn(null),fn(' + J(X) + ')]'), ['1.234', '1234', '0', '—', '—']);
    c.$('CFG.sections=[{id:' + J('s' + X) + ',name:' + J('A' + X) + ',type:"sectie",active:true}],1');
    const raw = h => /<xq-/.test(h);
    t('listele de sectii: numele si id-ul sunt scapate, iar rSec ramane text simplu (il folosesc si documentele Word)',
      [raw(c.$('secOpts("")')), raw(c.$('secOptsGrouped("")')), raw(c.$('optsId(CFG.sections,"")')), c.$('rSec(' + J('s' + X) + ')')], [false, false, false, 'A' + X]);
    t('_jsArg intr-un atribut: valoarea se intoarce intreaga', c.$('_jsArg(' + J(X) + ')').indexOf('"'), -1);
  }

  // ═════════════ bilantul ═════════════
  Object.keys(PURE_KNOWN).forEach(n => { if (!usedKnown[n]) { fails.push(n); lines.push('FAIL  PURE_KNOWN fara test: ' + n); } });
  const res = { ok, known: known.length, fail: fails, lines };
  if (JSON_OUT) { process.stdout.write(JSON.stringify(res)); process.exit(0); }
  lines.forEach(l => console.log(l));
  console.log('\ntest_pure: ' + ok + ' OK, ' + known.length + ' cunoscute (PURE_KNOWN), ' + fails.length + ' esuate.');
  process.exit(fails.length ? 1 : 0);
})();
