// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// „De cand ai lipsit” (dash_absent.js), prin click, pe demo-ul romanesc, cu ceasul mutat: prima folosire fara card; dupa o absenta, ce au adaugat colegii
// apare cand userul revine in fereastra lasata deschisa; un clic pe rand deschide pagina, cu randurile luminate; cardul ramane dupa reincarcare si iese la
// „Am vazut”; sub o ora nimic; alt utilizator are absenta lui; „Personalizeaza”; ora ultimei folosiri nu ajunge in fisierul de sincronizare.
//   node dev-tools/eu-tools/absent_click.js <dist> <port>
const path = require('path');
const boot = require('./sync2/boot.js');
const DIST = process.argv[2], PORT = +process.argv[3] || 3597;
let fail = 0;
const ok = (name, got, want = true) => { const g = JSON.stringify(got), w = JSON.stringify(want), p = g === w; if (!p) fail++; console.log((p ? '  OK  ' : 'FAIL  ') + name + (p ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')) };
(async () => {
  const A = await boot(DIST, PORT, path.join(__dirname, '..', 'demo_data.json')), p = A.p;
  const card = () => p.evaluate(() => { const c = document.querySelector('#app-mn .az-ab'); return c ? { since: c.querySelector('.az-ab-h span').textContent, rows: [...c.querySelectorAll('.az-ab-r')].map(r => r.querySelector('.az-ab-t').textContent + ' | ' + ((r.querySelector('small') || {}).textContent || '')) } : null });
  // ce a scris colega: inregistrari cu marcile ei, acum h ore (ca dupa sincronizare)
  const by = (who, h, store, recs) => p.evaluate(async ([who, h, store, recs]) => { const at = new Date(Date.now() - h * 36e5).toISOString(); for (const r of recs) await pt(store, Object.assign({ _createdBy: who, _createdAt: at, _modifiedBy: who, _modifiedAt: at }, r), true) }, [who, h, store, recs]);
  // ultima folosire, mutata cu h ore in urma
  const left = (h, who) => p.evaluate(([h, who]) => { const o = JSON.parse(localStorage.getItem(LSP + 'absent') || '{}'), k = who || abMe(); o[k] = Object.assign(o[k] || {}, { last: Date.now() - h * 36e5 }); localStorage.setItem(LSP + 'absent', JSON.stringify(o)); _abT = 0 }, [h, who]);
  const dash = async () => { await p.evaluate(async () => { CFG.dash_view = 'azi'; A.page = 'dashboard'; await render() }); await p.waitForTimeout(500) };
  const move = async () => { await p.mouse.move(700 + Math.random() * 50, 60); await p.waitForTimeout(900) };
  await p.evaluate(async () => { if (CFG.lang !== 'ro') await toggleLang(); CFG.current_user = CFG.personnel[0].name; await saveCfg() });
  await dash(); await move();
  ok('prima folosire: niciun card; ora se tine pe calculator, pe nume', [await card(), await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem(LSP + 'absent'))).length)], [null, 1]);
  const S = await p.evaluate(() => CFG.sections.slice(0, 2).map(s => s.id)), N = await p.evaluate(s => rSec(s), S[0]), Y = await p.evaluate(() => A.year);
  const iaam = await p.evaluate(async () => { const r = (await ga('iaam')).find(x => x.year === A.year); return Object.fromEntries(Object.entries(r).filter(e => e[0] !== 'id' && e[0][0] !== '_')) });
  await by('Maria Exemplu', 20, 'iaam', [1, 2].map(i => Object.assign({}, iaam, { id: 'iaam_ab' + i, section: S[0], section_attribution: S[0] })));
  await dash(); ok('fara absenta, ce adauga colega nu porneste cardul', await card(), null);
  await left(26); await move();
  const c1 = await card();
  ok('revenirea in fereastra lasata deschisa aduce cardul, fara alt clic', c1 && [/^de .+, ora \d\d:\d\d$/.test(c1.since), c1.rows[0].replace(/ \| .*/, ''), /^Maria Exemplu, (azi la|ieri)/.test(c1.rows[0].split(' | ')[1])], [true, '2 cazuri IAAM noi la ' + N, true]);
  await by('Ion Exemplu', 2, 'autocontrol', [1, 2, 3].map(i => ({ id: 'ac_ab' + i, year: Y, quarter: 4, month: 12, date: Y + '-12-22', section: S[1], probe_type: 'probe_lenjerie', result: i === 1 ? 'neconform' : 'conform' })));
  await dash(); const c2 = await card();
  ok('ce mai vine prin sincronizare intra in card, cu neconformele spuse', c2.rows.some(r => /^3 probe de autocontrol noi .*, 1 neconforma \| Ion Exemplu/.test(r)));
  ok('un rand intra animat o singura data', await p.evaluate(async () => { await render(); return document.querySelectorAll('#app-mn .az-ab-new').length }), 0);
  await p.click('#app-mn .az-ab-r[data-ab="iaam"]'); await p.waitForTimeout(900);
  ok('clic pe rand: pagina IAAM, cu cele doua cazuri luminate si fara niciun mesaj', await p.evaluate(() => [A.page, document.querySelectorAll('#app-mn .sv-row').length, document.querySelectorAll('.hlp-toast').length]), ['iaam', 2, 0]);
  await dash(); await p.click('#app-mn .az-ab-r[data-ab="micro"]'); await p.waitForTimeout(900);
  ok('clic pe probe: direct lista, cu cele trei probe luminate', await p.evaluate(() => [A.page, _autoType, _acView, document.querySelectorAll('#app-mn .sv-row').length]), ['autocontrol', 'micro', 'lst', 3]);
  await by('Maria Exemplu', 1, 'ipc_registry', [{ id: 'plan_' + (Y + 1), kind: 'plan_ipc', year: Y + 1, base: Y, status: 'draft', ov: {}, add: {}, opts: { full: true, off: {} } }]);
  await dash(); ok('planul anual al colegei e pe card, cu anul lui', (await card()).rows.some(r => r.startsWith('Un plan anual nou: ' + (Y + 1))));
  await p.click('#app-mn .az-ab-r[data-ab="plan"]'); await p.waitForTimeout(900);
  ok('clic pe plan: fila lui, pe anul lui; anul din bara nu se schimba', await p.evaluate(() => [A.page, _objMode, _planY - A.year]), ['obiective', 'plan', 1]);
  await p.evaluate(() => nav('autocontrol')); await p.waitForTimeout(600); ok('intrarea din meniu ramane pe Prezentare', await p.evaluate(() => [_autoType, _acView]), ['home', 'sit']);
  await p.evaluate(() => _abT = 0); await p.reload(); await p.waitForTimeout(4500); await dash();
  ok('neconfirmat, cardul ramane dupa reincarcare', (await card() || { rows: [] }).rows.length >= 2);
  ok('ora ultimei folosiri nu e in configurare si nici in ce pleaca in fisier', await p.evaluate(() => /"absent":\{"[^"]+":\{"last"/.test(JSON.stringify(cfgForExport()))), false);
  await p.evaluate(() => toggleWidget('absent')); const hid = await p.evaluate(() => getComputedStyle(document.querySelector('#app-mn .az-ab')).display); await p.evaluate(() => toggleWidget('absent')); await p.waitForTimeout(300);
  ok('„Personalizeaza” il ascunde si il arata', [hid === 'none' || await p.evaluate(() => CFG.dash_widgets.absent), await p.evaluate(() => document.querySelector('#app-mn .az-ab').offsetHeight > 50)], [true, true]);
  // alt utilizator, pe acelasi calculator: absenta lui, nu a celui dinainte
  const other = await p.evaluate(() => CFG.personnel[1].name); await p.evaluate(n => setCurrentUser(n), other); await p.waitForTimeout(700);
  ok('alt utilizator, prima data pe calculator: fara card; salutul e al lui', [await card(), await p.evaluate(() => document.querySelector('.az-hero h2').textContent.includes(azName(CFG.current_user)))], [null, true]);
  await p.evaluate(() => setCurrentUser(CFG.personnel[0].name)); await p.waitForTimeout(700); ok('inapoi la primul: cardul lui', !!(await card()));
  await p.click('#app-mn .az-ab .btn'); await p.waitForTimeout(700); ok('„Am vazut” il inchide', await card(), null);
  await dash(); await p.reload(); await p.waitForTimeout(4500); await dash(); ok('si ramane inchis dupa reincarcare', await card(), null);
  await by('Maria Exemplu', 0.2, 'iaam', [Object.assign({}, iaam, { id: 'iaam_ab9', section: S[0] })]); await left(0.5); await move(); await dash();
  ok('sub o ora nu e absenta', await card(), null);
  await left(3); await p.evaluate(async () => { nav('iaam') }); await p.waitForTimeout(900); await move(); await p.evaluate(() => { A.page = 'dashboard' }); await dash();
  ok('intors pe alta pagina: cardul asteapta pe „Astazi”', (await card() || { rows: [''] }).rows[0].startsWith('Un caz IAAM nou'));
  await p.evaluate(async () => { await toggleLang() }); await p.waitForTimeout(900); await dash();
  ok('engleza', (await card() || { rows: [''], since: '' }).rows[0].startsWith('A new HAI case'));
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.click('#app-mn .az-ab .btn'); await p.waitForTimeout(60); ok('„miscare redusa”: iese pe loc', await card(), null);
  ok('fara erori de pagina', A.errors, []);
  await A.close(); console.log(fail ? fail + ' FAIL' : 'Toate trec'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
