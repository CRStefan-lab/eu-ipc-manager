// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// tl_click.js <dist> <port> <demo.json> [--json out.json] [--shots <dir>] — cronologia IAAM prin click (0.43 L; din sondajul investigatiei 0.43, §6).
// Masoara, in modurile „Luna” si „An”, la 1 400 si 390 px: latimea si capetele antetului fata de pista (.tl-lane; pana la 0.42 .tl-track),
// coloana Status sub antetul ei, derularea laterala a paginii (regula 0.11) si cea din interiorul componentei. Pe cazul demo C.M.
// (iaam_demo_2026_009, internare 26.02–24.03.2026): inceputul si sfarsitul barei de internare in procente din an; apoi click pe bara de
// internare / infectie / antibiotice -> pasul 2 / 3 / 6 (indicii 1 / 2 / 5), click pe nume -> pasul 1. Pe un build de dinainte de 0.43 L
// (fara .tl-lane) partea de bare si click e sarita, masuratorile de geometrie raman (etalonul).
// Iese cu 1 daca, pe un build cu .tl-lane, o verificare pica.
const boot = require('./sync2/boot.js');
const fs = require('fs');
(async () => {
  const args = process.argv.slice(2);
  const [dist, port, demo] = args; const jo = args.indexOf('--json'); const jsonOut = jo >= 0 ? args[jo + 1] : null;
  const A = await boot(dist, +port, demo); const p = A.p; const out = { geometry: {} }; const fails = []; let ok = 0;
  const check = (c, m) => { if (c) ok++; else fails.push(m) };
  const show = async (mode) => {
    await p.evaluate(async (m) => { A.year = 2026; nav('iaam'); await new Promise(r => setTimeout(r, 500)); _tlOpen = true; _tlMode = m;
      if (m === 'month') { _tlViewStart = 3 } await render(); }, mode);   // „Luna” ca in sondajul investigatiei (§6): luna in curs, de la ziua 3
    await p.waitForTimeout(700);
  };
  for (const vw of [1400, 390]) {
    await p.setViewportSize({ width: vw, height: 900 });
    for (const mode of ['month', 'year']) {
      await show(mode);
      const g = await p.evaluate(() => {
        const hd = document.querySelector('.tl-hdr-days'), tr = document.querySelector('.tl-row .tl-lane, .tl-row .tl-track');
        const R = e => e ? e.getBoundingClientRect() : null, hdC = hd ? [...hd.children] : [];
        const lane = !!document.querySelector('.tl-row .tl-lane');
        const trEnd = tr ? (lane ? R(tr).right : (tr.children.length ? R(tr.children[tr.children.length - 1]).right : R(tr).right)) : null;
        const st = document.querySelector('.tl-hdr-status'), rs = document.querySelector('.tl-row-st'), sc = document.querySelector('.tl-scroll');
        const o = { lane, hdrDays: hd ? Math.round(R(hd).width) : null, track: tr ? Math.round(R(tr).width) : null,
          hdrLeft: hd ? Math.round(R(hd).left) : null, trackLeft: tr ? Math.round(R(tr).left) : null,
          hdrRight: hdC.length ? Math.round(R(hdC[hdC.length - 1]).right) : null, trackRight: trEnd != null ? Math.round(trEnd) : null,
          statusHdrCenter: st ? Math.round(R(st).left + R(st).width / 2) : null, statusRowCenter: rs ? Math.round(R(rs).left + R(rs).width / 2) : null,
          rows: document.querySelectorAll('.tl-row').length, pageScrollX: document.documentElement.scrollWidth > window.innerWidth,
          innerScroll: sc ? sc.scrollWidth > sc.clientWidth : null };
        o.offsetRight = o.hdrRight != null && o.trackRight != null ? o.hdrRight - o.trackRight : null;
        return o;
      });
      // pe telefon: pacientul ramane la stanga cand pista se deruleaza
      if (g.lane && vw === 390) {
        g.stickyAfterScroll = await p.evaluate(() => { const sc = document.querySelector('.tl-scroll'), inf = document.querySelector('.tl-row-info'), cb = document.querySelector('.tl-row-cb');
          const before = inf.getBoundingClientRect().left; sc.scrollLeft = 300; const by = sc.scrollLeft, after = inf.getBoundingClientRect().left;
          const o = { scrolledBy: by, scLeft: Math.round(sc.getBoundingClientRect().left), before: Math.round(before), after: Math.round(after), cbAfter: Math.round(cb.getBoundingClientRect().left) };
          sc.scrollLeft = 0; o.fixed = by > 0 && o.cbAfter === o.scLeft && o.after === o.scLeft + 26; return o });
      }
      out.geometry[vw + '_' + mode] = g;
      if (g.lane) {
        check(Math.abs(g.hdrDays - g.track) <= 1, vw + ' ' + mode + ': antet ' + g.hdrDays + ' / pista ' + g.track);
        check(Math.abs(g.hdrLeft - g.trackLeft) <= 1 && Math.abs(g.offsetRight) <= 1, vw + ' ' + mode + ': capete ' + g.hdrLeft + '-' + g.hdrRight + ' / ' + g.trackLeft + '-' + g.trackRight);
        check(Math.abs(g.statusHdrCenter - g.statusRowCenter) <= 1, vw + ' ' + mode + ': Status ' + g.statusHdrCenter + ' / ' + g.statusRowCenter);
        check(!g.pageScrollX, vw + ' ' + mode + ': pagina se deruleaza lateral');
        if (vw === 390) check(g.innerScroll && g.stickyAfterScroll && g.stickyAfterScroll.fixed, '390 ' + mode + ': derularea interioara / pacientul fix');
      }
    }
  }
  // cazul C.M. in „An”, la 1 400 px: pozitia barei si click-urile
  await p.setViewportSize({ width: 1400, height: 900 }); await show('year');
  const ID = 'iaam_demo_2026_009';
  const bars = await p.evaluate((id) => {
    const rows = [...document.querySelectorAll('.tl-row')].filter(r => (r.querySelector('.tl-lane .tl-bar') || {}).outerHTML && r.querySelector('.tl-lane .tl-bar').getAttribute('onclick').indexOf(id) >= 0);
    if (!rows.length) return null; const row = rows[0];
    return [...row.querySelectorAll('.tl-bar')].map(b => ({ cls: b.className, left: parseFloat(b.style.left), width: parseFloat(b.style.width), onclick: b.getAttribute('onclick'), title: b.getAttribute('title') }));
  }, ID);
  out.case = { id: ID, bars };
  if (out.geometry['1400_year'].lane) {
    check(bars && bars.length, 'bara cazului ' + ID + ' lipseste');
    if (bars && bars.length) {
      const h = bars.find(b => b.cls.indexOf('tl-bar-h') >= 0);
      out.case.hospStartPct = h ? +h.left.toFixed(2) : null; out.case.hospEndPct = h ? +(h.left + h.width).toFixed(2) : null;
      check(h && Math.abs(h.left - 56 / 365 * 100) < 0.01, 'inceputul internarii: ' + (h && h.left));
      check(h && Math.abs(h.left + h.width - 83 / 365 * 100) < 0.01, 'sfarsitul internarii (24.03 inclusiv): ' + (h && h.left + h.width));
      check(bars.every(b => b.title && b.title.length > 10), 'title lipsa pe o bara');
      out.case.title = h && h.title;
      // click pe bare: fiecare fel de bara, apoi pasul deschis
      const clicks = {};
      for (const [k, sel, want] of [['hospital', '.tl-bar-h', 1], ['infection', '.tl-bar-i[onclick$=",2)"]', 2], ['antibiotics', '.tl-bar-i[onclick$=",5)"]', 5]]) {
        const loc = p.locator('.tl-row .tl-lane .tl-bar' + sel.replace(/^\.tl-bar/, '') + '[onclick*="' + ID + '"]').first();
        if (!(await loc.count())) { clicks[k] = null; check(false, 'click ' + k + ': bara lipseste'); continue }
        await loc.scrollIntoViewIfNeeded(); const bb = await loc.boundingBox(); await p.mouse.click(bb.x + 1, bb.y + bb.height / 2); await p.waitForTimeout(600);
        const st = await p.evaluate(() => ({ step: _iaamStep, open: document.getElementById('mov').classList.contains('sh'), active: (document.querySelector('.iw-nav .active, .iw-nav .iw-active, .iw-nav [class*=act]') || {}).textContent || '' }));
        clicks[k] = st; check(st.open && st.step === want, 'click ' + k + ': pasul ' + st.step + ' (asteptat ' + want + ')');
        await p.evaluate(() => closeM()); await p.waitForTimeout(200);
      }
      const nm = await p.evaluate(async (id) => { const e = [...document.querySelectorAll('.tl-row-info[onclick]')].find(x => x.getAttribute('onclick').indexOf(id) >= 0); if (!e) return null; e.click(); await new Promise(r => setTimeout(r, 600)); const s = _iaamStep; closeM(); return s }, ID);
      clicks.name = nm; check(nm === 0, 'click pe nume: pasul ' + nm);
      out.case.clicks = clicks;
      // „azi”, liniile de luna si de trimestru
      out.year = await p.evaluate(() => ({ now: document.querySelectorAll('.tl-hdr ~ * .tl-now, .tl-body .tl-row:first-of-type .tl-now').length > 0 || !!document.querySelector('.tl-now'),
        monthLines: (document.querySelector('.tl-lane') || document).querySelectorAll('.tl-gl').length, quarterLines: (document.querySelector('.tl-lane') || document).querySelectorAll('.tl-gl-q').length }));
      check(out.year.monthLines === 11 && out.year.quarterLines === 3, 'liniile anului: ' + JSON.stringify(out.year));
    }
  }
  // --shots <dir>: componenta cronologiei in ambele moduri si teme, la 1 400 si 390 px (<dir>/<tema>_<latime>_<mod>.png)
  const so = args.indexOf('--shots');
  if (so >= 0) {
    const dir = args[so + 1]; fs.mkdirSync(dir, { recursive: true });
    for (const theme of ['light', 'dark']) {
      if ((theme === 'dark') !== await p.evaluate(() => !!A.darkMode)) await p.evaluate(() => toggleDark());
      for (const vw of [1400, 390]) { await p.setViewportSize({ width: vw, height: 900 });
        for (const mode of ['month', 'year']) { await show(mode); const el = p.locator('.tl-card').first();
          if (await el.count()) await el.screenshot({ path: dir + '/' + theme + '_' + vw + '_' + mode + '.png' }); } }
    }
    if (await p.evaluate(() => !!A.darkMode)) await p.evaluate(() => toggleDark());
  }
  out.errors = A.errors; check(!A.errors.length || !out.geometry['1400_year'].lane, 'erori de pagina: ' + A.errors.join(' | '));
  out.ok = ok; out.fails = fails;
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  console.log(fails.length ? 'PICA ' + fails.length + ': ' + fails.join(' ; ') : 'OK ' + ok);
  await A.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1) });
