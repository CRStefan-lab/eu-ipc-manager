// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// tz_dates.js (dupa verificarea J2 a lui Fable, 03.12.2026) — functiile de data ale aplicatiei, in browser, pe fusuri orare REALE.
//
// De ce: test_pure.js isi pune singur TZ=Europe/Bucharest (linia 15, din 0.42 Q0; testele lui vechi sunt scrise pe ora Bucurestiului), deci
// o rulare „pe patru fusuri” a lui test_pure ruleaza de fapt de patru ori pe ora Bucurestiului. Unealta asta deschide aplicatia construita
// (dist) intr-un context Chromium cu timezoneId pe fiecare fus, fixeaza ceasul (page.clock.setFixedTime) la ore locale delicate in zile
// delicate (miezul noptii, 00:30 – 03:30, cand UTC e inca in ziua de ieri sau deja in cea de maine; schimbarea orei in Europa, America si
// Noua Zeelanda; sfarsitul de luna si de an; 29 februarie) si compara rezultatul cu ASTEPTARILE CALCULATE DIN CALENDARUL LOCAL, in Node, cu
// Intl.DateTimeFormat pe acelasi fus — nu cu functiile aplicatiei. O ora locala care nu exista (sarita la schimbarea orei) se sare.
//
// Functiile: todayISO, dateISO(new Date()), todayStart, parseDate (AAAA-LL-ZZ, ZZ.LL.AAAA, ZZ/LL/AAAA, ZZ.LL.AA, o data imposibila), _dlDaysLeft
// (−31 … +365 de zile, in doua formate), bioAvizState (expirat / curand pana la CAL_EVT_EXP_SOON / valabil / null), yearLastMonth si
// monthsComplete (anul in curs, cel trecut, cel viitor).
//
// Uz: node dev-tools/eu-tools/tz_dates.js <dist> <port> [fus …]     (implicit 8 fusuri; iese cu 1 daca pica ceva)
'use strict';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
const http = require('http'), fs = require('fs'), path = require('path');
const [dist, port, ...zonesArg] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node tz_dates.js <dist> <port> [fus …]'); process.exit(2); }
// fusurile: Europa (cu schimbarea orei), UTC, America (doua, alte zile de schimbare), Asia fara schimbare, doua decalaje de jumatate de ora,
// emisfera sudica (schimbarea orei invers). Fara fusuri in care ora se schimba la miezul noptii (acolo ziua de 00:00 nu exista).
const ZONES = zonesArg.length ? zonesArg : ['Europe/Bucharest', 'UTC', 'America/New_York', 'America/Los_Angeles', 'Asia/Tokyo', 'Asia/Kolkata', 'Australia/Adelaide', 'Pacific/Auckland'];
const DAYS = ['2026-03-08', '2026-03-29', '2026-04-05', '2026-06-30', '2026-09-27', '2026-10-04', '2026-10-25', '2026-11-01', '2026-12-31', '2027-01-01', '2028-02-28', '2028-02-29'];
const HOURS = ['00:00', '00:30', '01:30', '02:30', '03:30', '12:00', '22:30', '23:30', '23:59'];
const dir = path.resolve(dist);
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(dir, u);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(+port);

// ── calendarul local, in Node, independent de aplicatie ──
const fmtCache = {};
const localParts = (ms, tz) => { const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }));
  const o = {}; f.formatToParts(new Date(ms)).forEach(p => { o[p.type] = p.value }); return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, mi: +o.minute } };
// ora locala „AAAA-LL-ZZ HH:MM” pe fus -> momentul UTC; null daca ora nu exista (sarita la schimbarea orei)
const toUtc = (day, hm, tz) => { const [y, m, d] = day.split('-').map(Number), [h, mi] = hm.split(':').map(Number); const want = Date.UTC(y, m - 1, d, h, mi);
  let t = want; for (let i = 0; i < 3; i++) { const p = localParts(t, tz); t += want - Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) }
  const p = localParts(t, tz); return (p.y === y && p.m === m && p.d === d && p.h === h && p.mi === mi) ? t : null };
const pad = n => String(n).padStart(2, '0');
const iso = (y, m, d) => y + '-' + pad(m) + '-' + pad(d);
const addDays = (y, m, d, k) => { const t = new Date(Date.UTC(y, m - 1, d + k)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()] };
const OFFS = [-31, -1, 0, 1, 29, 30, 31, 365];

let total = 0, fails = [];
const check = (zone, at, name, got, want) => { total++; const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) fails.push(zone + ' ' + at + '  ' + name + '  ->  ' + g + '   (asteptat: ' + w + ')') };

(async () => {
  const b = await chromium.launch();
  for (const zone of ZONES) {
    const ctx = await b.newContext({ timezoneId: zone, locale: 'en-GB' });
    await ctx.clock.install({ time: new Date('2026-06-15T12:00:00Z') });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.goto('http://localhost:' + port + '/'); await p.waitForFunction(() => typeof bioAvizState === 'function' && typeof _dlDaysLeft === 'function', null, { timeout: 30000 });
    const soon = await p.evaluate(() => CAL_EVT_EXP_SOON);
    let nZ = 0, skipped = 0; const n0 = total;
    for (const day of DAYS) for (const hm of HOURS) {
      const t = toUtc(day, hm, zone); if (t === null) { skipped++; continue }
      await p.clock.setFixedTime(new Date(t)); nZ++;
      const L = localParts(t, zone), y = L.y, m = L.m, d = L.d, at = day + ' ' + hm;
      const dueIso = OFFS.map(k => iso(...addDays(y, m, d, k))), dueRo = OFFS.map(k => { const [a, b2, c] = addDays(y, m, d, k); return pad(c) + '.' + pad(b2) + '.' + a });
      const r = await p.evaluate(([dueIso, dueRo, y, m, d]) => {
        const comp = x => x ? [x.getFullYear(), x.getMonth() + 1, x.getDate(), x.getHours(), x.getMinutes(), x.getSeconds(), x.getMilliseconds()] : null;
        const pd = n => String(n).padStart(2, '0');
        return {
          todayISO: todayISO(), dateISO: dateISO(new Date()), todayStart: comp(todayStart()), dateISOstart: dateISO(todayStart()),
          pIso: comp(parseDate(y + '-' + pd(m) + '-' + pd(d))), pRo: comp(parseDate(pd(d) + '.' + pd(m) + '.' + y)), pSl: comp(parseDate(pd(d) + '/' + pd(m) + '/' + y)),
          pYY: comp(parseDate(pd(d) + '.' + pd(m) + '.' + String(y).slice(2))), pBad: [parseDate(y + '-02-30'), parseDate('31.04.' + y), parseDate(y + '-13-01')],
          dlIso: dueIso.map(_dlDaysLeft), dlRo: dueRo.map(_dlDaysLeft), dlNull: [_dlDaysLeft(''), _dlDaysLeft(null), _dlDaysLeft('nu e data')],
          av: dueIso.map(bioAvizState), avNull: [bioAvizState(''), bioAvizState(null)],
          ylm: [yearLastMonth(y), yearLastMonth(y - 1), yearLastMonth(y + 1)], mc: [monthsComplete(y), monthsComplete(y - 1), monthsComplete(y + 1)] };
      }, [dueIso, dueRo, y, m, d]);
      const today = iso(y, m, d), mid = [y, m, d, 0, 0, 0, 0];
      check(zone, at, 'todayISO', r.todayISO, today);
      check(zone, at, 'dateISO(new Date())', r.dateISO, today);
      check(zone, at, 'todayStart (ziua locala, 00:00:00.000)', r.todayStart, mid);
      check(zone, at, 'dateISO(todayStart())', r.dateISOstart, today);
      check(zone, at, 'parseDate AAAA-LL-ZZ', r.pIso, mid);
      check(zone, at, 'parseDate ZZ.LL.AAAA', r.pRo, mid);
      check(zone, at, 'parseDate ZZ/LL/AAAA', r.pSl, mid);
      check(zone, at, 'parseDate ZZ.LL.AA (20AA)', r.pYY, y >= 2000 && y < 2100 ? mid : r.pYY);
      check(zone, at, 'parseDate: date imposibile -> null', r.pBad, [null, null, null]);
      check(zone, at, '_dlDaysLeft AAAA-LL-ZZ ' + OFFS.join(','), r.dlIso, OFFS);
      check(zone, at, '_dlDaysLeft ZZ.LL.AAAA ' + OFFS.join(','), r.dlRo, OFFS);
      check(zone, at, '_dlDaysLeft fara data -> null', r.dlNull, [null, null, null]);
      check(zone, at, 'bioAvizState ' + OFFS.join(','), r.av, OFFS.map(k => k < 0 ? 'expired' : k <= soon ? 'soon' : 'valid'));
      check(zone, at, 'bioAvizState fara data -> null', r.avNull, [null, null]);
      check(zone, at, 'yearLastMonth (anul, trecut, viitor)', r.ylm, [m, 12, 0]);
      check(zone, at, 'monthsComplete (anul, trecut, viitor)', r.mc, [m - 1, 12, 0]);
    }
    check(zone, '-', 'erori de pagina', errs, []);
    console.log(zone.padEnd(22) + ' momente ' + String(nZ).padStart(3) + ' (sarite, ora inexistenta: ' + skipped + ')  verificari ' + (total - n0));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log('total: ' + total + ' verificari pe ' + ZONES.length + ' fusuri, ' + fails.length + ' picate');
  fails.slice(0, 40).forEach(f => console.log('FAIL  ' + f)); if (fails.length > 40) console.log('… inca ' + (fails.length - 40));
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
