// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// help_click.js (refacerea vizuala, J8c) — Ajutor, Versiuni, Despre si Termeni prin click / tastare reala, dupa mutarea stilurilor pe clase
// (elementele comutate din cod isi pastreaza display:none pe element):
//   1. cautarea in intrebari (#faq-q): un cuvant care nu exista ascunde toate intrebarile si arata „nicio intrebare” (#faq-none); golirea le
//      arata la loc si ascunde mesajul; un cuvant care exista lasa intrebari vizibile, deschise;
//   2. cautarea in glosar (#gl-q): la fel, cu #gl-none;
//   3. „Ruleaza diagnostic”: #diag-result ascuns la deschidere, apare cu continut dupa click;
//   4. Versiuni: lista de versiuni; un buton „Detalii tehnice”, daca exista, deschide si inchide nota (in dist notele sunt scoase);
//      „Cauta o versiune noua” (1.3, mutat din Despre): versiunea instalata langa buton; click = cererea la version.json, mesaj, butonul revine;
//   5. Despre: fara butonul de verificare; legatura spre pagina Securitate o deschide;
//   6. Termeni: pagina contine textul termenilor (termsText()) neschimbat.
//   7. Securitate (J8d): cele 11 sectiuni; bifa „Verifica automat versiunea” scrie CFG.update_check_auto in ambele sensuri; legatura spre
//      cardul „Protectia datelor” deschide Configurarea pe cardul cfg-dp.
// Iese cu 1 daca pica ceva. Uz: node dev-tools/eu-tools/help_click.js <dist> <port> [demo.json] [ro|en]
'use strict';
const path = require('path');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const [dist, port, demo, lang] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node help_click.js <dist> <port> [demo.json] [ro|en]'); process.exit(2); }
let fail = 0, pass = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  OK  ' + name); } else { fail++; console.log('FAIL  ' + name + '  ->  ' + g + '   (asteptat: ' + w + ')'); } };
(async () => {
  const A = await boot(dist, +port, demo || path.join(__dirname, '..', 'demo_data_en.json')); const p = A.p;
  try {
    if (lang) await p.evaluate(l => { if (CFG.lang !== l) { CFG.lang = l; updateMO(); updateLangUI(); } }, lang);
    const go = async pg => { await p.evaluate(async pg => { nav(pg); await render(); }, pg); await p.waitForTimeout(600); };
    const vis = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && !!e.getClientRects().length && getComputedStyle(e).display !== 'none'; }, sel);
    const type = async (sel, t) => { await p.fill(sel, ''); await p.type(sel, t); await p.waitForTimeout(200); };
    // 1. intrebarile
    await go('ajutor');
    const faq = () => p.evaluate(() => { const b = document.getElementById('faq-q'); return [...b.parentElement.querySelectorAll('details')].filter(d => getComputedStyle(d).display !== 'none').length; });
    const n0 = await faq(), z0 = await vis('#faq-none');
    await type('#faq-q', 'zzqqxx'); const n1 = await faq(), z1 = await vis('#faq-none');
    await type('#faq-q', ''); await p.dispatchEvent('#faq-q', 'input'); const n2 = await faq(), z2 = await vis('#faq-none');
    await type('#faq-q', 'JSON'); const n3 = await faq(), z3 = await vis('#faq-none');
    ok('1. intrebarile: ' + n0 + ' vizibile -> cuvant inexistent: 0 si „nicio intrebare” -> gol: toate -> „JSON”: cateva, mesaj ascuns',
      [n0 > 0, z0, n1, z1, n2 === n0, z2, n3 > 0 && n3 < n0, z3], [true, false, 0, true, true, false, true, false]);
    // 2. glosarul (deschis, daca sta intr-un <details>)
    await p.evaluate(() => { const g = document.getElementById('gl-box'); let e = g; while (e) { if (e.tagName === 'DETAILS') e.open = true; e = e.parentElement; } });
    const gl = () => p.$$eval('#gl-box .gl-row', r => r.filter(x => x.offsetParent).length);
    const g0 = await gl(), y0 = await vis('#gl-none');
    await type('#gl-q', 'zzqqxx'); const g1 = await gl(), y1 = await vis('#gl-none');
    await type('#gl-q', ''); await p.dispatchEvent('#gl-q', 'input'); const g2 = await gl(), y2 = await vis('#gl-none');
    await type('#gl-q', 'MRSA'); const g3 = await gl();
    ok('2. glosarul: ' + g0 + ' randuri -> cuvant inexistent: 0 si „nicio abreviere” -> gol: toate -> „MRSA”: cel putin unul',
      [g0 > 0, y0, g1, y1, g2 === g0, y2, g3 > 0 && g3 < g0], [true, false, 0, true, true, false, true]);
    // 3. diagnosticul
    const d0 = await vis('#diag-result');
    await p.click('#app-mn button[onclick="runDiagnostic()"]'); await p.waitForTimeout(1500);
    const d1 = await vis('#diag-result'), dl = await p.$eval('#diag-content', e => e.textContent.length);
    ok('3. diagnosticul: ascuns -> click il arata, cu continut', [d0, d1, dl > 50], [false, true, true]);
    // 4. versiunile
    await go('changelog');
    const ch = await p.evaluate(() => ({ n: document.querySelectorAll('#app-mn [id^="ch-techbtn-"]').length, txt: document.getElementById('app-mn').innerText.indexOf(APP_VERSION) >= 0 }));
    let t4 = [true, true];
    if (ch.n) { const id = await p.$eval('#app-mn [id^="ch-techbtn-"]', b => b.id.replace('ch-techbtn-', '')); const s = '#ch-tech-' + id;
      const a = await vis(s); await p.click('#ch-techbtn-' + id); const b = await vis(s); await p.click('#ch-techbtn-' + id); const c = await vis(s); t4 = [!a && b, !c]; }
    ok('4. Versiuni: versiunea curenta in lista; butoanele „Detalii tehnice” (' + ch.n + ') deschid si inchid nota', [ch.txt, t4], [true, [true, true]]);
    // 4b. verificarea actualizarilor, cu trei raspunsuri: la zi, versiune noua, retea cazuta
    const cur = await p.evaluate(() => APP_VERSION), B = '#app-mn button[onclick="checkForUpdateManual(event)"]'; let ans = null, asked = 0;
    await p.route(u => /version\.json/.test(u.href), r => { asked++; return ans === null ? r.abort() : r.fulfill({ contentType: 'application/json', body: JSON.stringify(ans) }); });
    const upd = async a => { ans = a; asked = 0; await p.evaluate(() => { const b = document.getElementById('update-banner'); if (b) b.remove(); document.querySelectorAll('.toast').forEach(x => x.remove()); });
      const h = await p.$eval(B, b => b.innerHTML); await p.click(B); await p.waitForTimeout(500);
      return [asked, await p.evaluate(() => !!document.getElementById('update-banner')), await p.$eval(B, b => !b.disabled && b.innerHTML) === h]; };
    ok('4b. Versiuni: versiunea instalata (' + cur + ') langa buton', await p.$eval('.ch-upd strong', e => e.textContent), cur);
    ok('4b. „Cauta o versiune noua”: la zi = fara banner; versiune noua = banner; fara retea = fara banner; butonul revine',
      [await upd({ version: cur, changelog: '' }), await upd({ version: '99.0', changelog: 'x', url: 'https://example.org/' }), await upd(null)], [[1, false, true], [1, true, true], [1, false, true]]);
    await p.evaluate(() => { const b = document.getElementById('update-banner'); if (b) b.remove(); });
    // 5. Despre -> Securitate
    await go('about');
    ok('5. Despre: fara butonul de verificare', await p.$$eval(B, e => e.length), 0);
    await p.click('#app-mn a[onclick^="_goSecuritate"]'); await p.waitForTimeout(800);
    ok('5. Despre: legatura spre Securitate o deschide', await p.evaluate(() => A.page), 'securitate');
    // 6. Termenii
    await go('terms');
    const te = await p.evaluate(() => { const n = s => s.replace(/\s+/g, ' ').trim(); return n(document.getElementById('app-mn').innerText).indexOf(n(termsText()).slice(0, 400)) >= 0; });
    ok('6. Termeni: pagina contine textul termsText()', te, true);
    // 7. Securitate
    await go('securitate');
    const ns = await p.$$eval('#app-mn .pn[id^="sec-"]', e => e.length);
    const u0 = await p.evaluate(() => updateCheckAuto());
    await p.click('#sec-upd-auto'); await p.waitForTimeout(300); const u1 = await p.evaluate(() => [updateCheckAuto(), document.getElementById('sec-upd-auto').checked]);
    await p.click('#sec-upd-auto'); await p.waitForTimeout(300); const u2 = await p.evaluate(() => [updateCheckAuto(), document.getElementById('sec-upd-auto').checked]);
    ok('7. Securitate: 11 sectiuni; bifa versiunii scrie setarea in ambele sensuri', [ns, u1, u2], [11, [!u0, !u0], [u0, u0]]);
    await p.click('#app-mn a[onclick^="_goCfgDP"]'); await p.waitForTimeout(1000);
    ok('7. Securitate: legatura spre „Protectia datelor” deschide Configurarea, cu cardul cfg-dp', await p.evaluate(() => [A.page, !!document.getElementById('cfg-dp')]), ['config', true]);
    ok('erori de pagina', A.errors, []);
  } finally { await A.close(); }
  console.log(pass + ' OK, ' + fail + ' esuate.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
