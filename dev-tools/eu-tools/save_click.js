// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 1.3 (2) - randul salvat, prin click: pe fiecare pagina cu lista deschide prima inregistrare cu butonul ei, salveaza cu butonul dialogului si cere ca
// randul ei sa fie luminat (clasa sv-row) si vizibil, iar mesajul „Salvat” sa aiba bifa si nicio explicatie. Apoi: o proba noua, „Salveaza si adauga alta” de
// doua ori (randurile se arata la inchiderea dialogului), alt an, filtru activ, „miscare redusa”, engleza. Iesire 1 daca pica ceva.
//   node dev-tools/eu-tools/save_click.js <dist> <port> [1|2|3]    (1, 2 = cate o jumatate din pagini, 3 = situatiile; fara = toate). Pe demo-ul romanesc.
const path = require('path');
const boot = require('./sync2/boot.js');
const DIST = process.argv[2], PORT = +process.argv[3] || 3590;
const PART = process.argv[4] || '', DEMO = path.join(__dirname, '..', 'demo_data.json');
let fail = 0;
const ok = (name, got, want = true) => { const g = JSON.stringify(got), w = JSON.stringify(want), p = g === w; if (!p) fail++; console.log((p ? '  OK  ' : 'FAIL  ') + name + (p ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')) };
// starea dupa salvare: cate randuri luminate, daca primul e pe ecran, textul mesajului, bifa
const state = p => p.evaluate(() => { const r = [...document.querySelectorAll('#app-mn .sv-row')], t = [...document.querySelectorAll('.hlp-toast')].pop();
  const b = r[0] && r[0].getBoundingClientRect();
  return { top: b && Math.round(b.top), rows: r.length, seen: !!b && b.bottom > 60 && b.top < innerHeight, txt: r.map(e => e.innerText).join(' | '), note: t && t.querySelector('small') ? t.querySelector('small').textContent : '', check: !!(t && t.querySelector('.ico')), toast: t ? t.textContent : '' } });
const clear = p => p.evaluate(() => { document.querySelectorAll('.hlp-toast').forEach(t => t.remove()); document.querySelectorAll('.sv-row').forEach(r => r.classList.remove('sv-row')) });
const save = async (p, sel) => { await p.click(sel || '#mov.sh .mf .btn.bp', { timeout: 4000 }); await p.waitForSelector('.hlp-toast.sv', { state: 'attached', timeout: 4000 }); await p.waitForTimeout(700) };
// [pagina, pregatirea (in pagina), butonul de editare al randului, butonul de salvare]
const PAGES = [
  ['IAAM', "nav('iaam')", '[onclick^="editIAAM("].iaam-edit', '#mov.sh [onclick="saveIAAM()"]'],
  ['Autocontrol, Probe', "_acGoFam('micro');_acViewTab('lst')", 'tr [onclick^="editAuto("]'],
  ['ATP', "_acGoFam('atp');_acViewTab('lst')", 'tr [onclick^="editAtp("]'],
  ['UV', "_acGoFam('uv');_acViewTab('lst')", 'tr [onclick^="editUv("]'],
  ['Focare', "nav('focare')", '.foc-h [onclick^="editFocar("]'],
  ['ICD', "nav('icd')", 'tr [onclick^="editICD("]'],
  ['Expuneri', "nav('aes')", 'tr [onclick^="editAES("]'],
  ['Instruire', "nav('instruire')", 'tr [onclick^="editTraining("]'],
  ['Documente', "nav('documente')", 'tr [onclick^="editDoc("]'],
  ['PPS', "nav('pps')", 'tr [onclick^="editPPS("]'],
  ['Consum, inregistrari', "nav('consum_atb');setDddTab('inreg')", 'tr [onclick^="editConsumATB("]'],
  ['Consum, avizari', "nav('consum_atb');setDddTab('avz')", 'tr [onclick^="editAtbApproval("]'],
  ['Biocide', "nav('biocide');setTimeout(()=>document.querySelector('.bio-card:not(.open) .bio-ph').click(),900);setTimeout(()=>document.querySelector('.bio-card.open .bio-mov').parentElement.open=true,1600)", 'tr [onclick^="editBio("]'],
  ['Alerte XDR', "nav('xdr');setXdrTab('registru')", 'tr [onclick^="xdrEditAlert("]'],
  ['Harta de risc', "nav('autocontrol');setTimeout(()=>setAutoTab('risc'),900)", 'tr [onclick^="editRiskPoint("]'],
  ['Audituri', "nav('audituri')", 'tr [onclick^="_editExistingAudit("]', '#app-mn .btn.bp[onclick^="_save"]'],
  ['Termene, sablonul', "nav('calendar',{calTab:'termene'})", '.term-h [onclick^="editDeadline("]'],
];
const open = async (p, prep, sel) => { await p.evaluate(prep); await p.waitForSelector('#app-mn ' + sel, { state: 'visible', timeout: 6000 }); await p.waitForTimeout(250); await clear(p) };
const setF = (p, o) => p.evaluate(o => { for (const k in o) { const e = document.querySelector('#mdc #' + k); if (!e) throw new Error('camp lipsa ' + k); e.value = o[k]; e.dispatchEvent(new Event('change', { bubbles: true })) } }, o);
async function pages(p, list) {
  for (const [name, prep, edit, sv] of list) {
    try {
      await open(p, prep, edit);
      await p.$eval('#app-mn ' + edit, e => { e.scrollIntoView({ block: 'center' }); e.click() });
      await p.waitForSelector(sv && sv[1] === 'a' ? sv : '#mov.sh', { timeout: 4000 }); await p.waitForTimeout(200);
      await save(p, sv);
      const s = await state(p);
      ok(name + ': un rand luminat, pe ecran, cu bifa, fara explicatie', [s.rows, s.seen, s.check, s.note], [1, true, true, '']); if (!s.seen) console.log('        randul la', s.top, 'px');
    } catch (e) { ok(name, e.message.split('\n')[0]); await p.evaluate(() => closeM()) }
  }
}
async function cases(p) {
  const L = "_acGoFam('micro');_acViewTab('lst')", B = 'tr [onclick^="editAuto("]', NEW = '#app-mn [onclick^="editAuto(null"], #app-mn [onclick="editAuto()"]';
  const fill = async (o) => { await p.waitForSelector('#mdc #f-auto-tp', { timeout: 4000 }); await p.waitForTimeout(250);
    await p.evaluate(o => { const m = document.getElementById('mdc'), pick = i => { const s = m.querySelector(i); if (!s.value) s.value = [...s.options].map(x => x.value).find(Boolean) }; pick('#f-auto-tp'); pick('#f-auto-sec');
      m.querySelector('#f-auto-dt').value = o.d; m.querySelector('#f-auto-reg').value = o.reg }, o) };
  await open(p, L, B); await p.click(NEW); await fill({ d: '2026-09-29', reg: 'SV-1' }); await save(p);
  let s = await state(p); ok('proba noua: randul ei e luminat', [s.rows, s.seen, /SV-1/.test(s.txt), s.note], [1, true, true, '']);
  await p.waitForTimeout(3000); ok('dupa cateva secunde lumina dispare', (await state(p)).rows, 0);
  await clear(p); await p.click(NEW); await fill({ d: '2026-09-29', reg: 'SV-2' }); await save(p, '#mov.sh [onclick="saveAutoAndNew()"]');
  await p.waitForSelector('#mov.sh', { timeout: 4000 }); await fill({ d: '2026-09-29', reg: 'SV-3' }); await save(p, '#mov.sh [onclick="saveAutoAndNew()"]');
  await p.waitForSelector('#mov.sh', { timeout: 4000 }); await p.waitForTimeout(400); s = await state(p); ok('Salveaza si adauga alta: cat e dialogul deschis nu se lumineaza nimic', s.rows, 0);
  await p.click('#mov.sh .mf .btn.bo'); await p.waitForTimeout(300);
  if (await p.$('#unsaved-warning')) await p.click('#unsaved-warning .btn.bo'); await p.waitForTimeout(400);
  s = await state(p); ok('la inchidere se lumineaza amandoua', [s.rows, /SV-2/.test(s.txt), /SV-3/.test(s.txt)], [2, true, true]);
  await clear(p); await p.click(NEW); await fill({ d: '2025-05-12', reg: 'SV-4' }); await save(p);
  s = await state(p); ok('alt an: mesajul o spune', [s.rows, s.note], [0, 'E in anul 2025; bara de sus arata 2026.']);
  ok('un filtru ascunde randul: mesajul o spune', await p.evaluate(async () => { const l = (await ga('iaam')).filter(r => r.year === 2026), a = l[0]; const b = l.find(r => r.section !== a.section);
    nav('iaam'); _iaamFilters.sec = a.section; await render(); await pt('iaam', Object.assign({}, b)); toastSaved(); await render(); await new Promise(r => setTimeout(r, 300));
    const t = [...document.querySelectorAll('.hlp-toast')].pop().querySelector('small'); _iaamFilters.sec = ''; return t ? t.textContent : '' }), 'Nu se vede in lista de acum: o ascunde un filtru, alta pagina a listei sau o grupa pliata.');
  ok('pagina fara lista registrului: doar „Salvat”', await p.evaluate(async () => { nav('dashboard'); dashOrder('situatia'); await render(); const r = (await ga('deseuri'))[0]; r.year = 2026; document.querySelectorAll('.hlp-toast').forEach(t => t.remove());
    await pt('deseuri', r); toastSaved(); await render(); await new Promise(x => setTimeout(x, 300)); return [...document.querySelectorAll('.hlp-toast')].map(t => t.textContent) }), ['Salvat']);
  ok('setarile: „Salvat”, nicio lista', await p.evaluate(async () => { document.querySelectorAll('.hlp-toast').forEach(t => t.remove()); await saveCfg(); toastSaved(); await render(); await new Promise(x => setTimeout(x, 300)); return [_svQ.length, document.querySelectorAll('.sv-row').length, [...document.querySelectorAll('.hlp-toast')].map(t => t.textContent)] }), [0, 0, ['Salvat']]);
  ok('biocide, grupa pliata: se lumineaza capul produsului', await p.evaluate(async () => { nav('biocide'); await render(); const r = (await ga('biocide')).filter(x => x.year === 2026).pop(); document.querySelectorAll('.hlp-toast').forEach(t => t.remove());
    await pt('biocide', r); toastSaved(); await render(); await new Promise(x => setTimeout(x, 300)); const s = [...document.querySelectorAll('.sv-row')]; return [s.length, s.every(e => e.classList.contains('bio-ph') && e.innerText.includes(r.product_name)), !!document.querySelector('.hlp-toast small')] }), [1, true, false]);
  // „miscare redusa”: nuanta sta pe loc, fara derulare lina
  await p.emulateMedia({ reducedMotion: 'reduce' }); await open(p, "nav('icd')", 'tr [onclick^="editICD("]');
  await p.click('#app-mn tr [onclick^="editICD("]'); await p.waitForSelector('#mov.sh'); await p.waitForTimeout(200); await save(p);
  ok('miscare redusa: randul are nuanta', await p.evaluate(() => { const r = document.querySelector('.sv-row>td'); return !!r && getComputedStyle(r).boxShadow !== 'none' && !/rgba\(0, 0, 0, 0\) 0px 0px 0px 200px/.test(getComputedStyle(r).boxShadow) }));
  await p.emulateMedia({ reducedMotion: null });
  await p.evaluate(async () => { await toggleLang(); A.year = 2026; await render() });
  await open(p, L, B); await p.click(NEW); await fill({ d: '2025-05-13', reg: 'SV-5' }); await save(p);
  s = await state(p); ok('in engleza', [s.toast], ['SavedIt is in 2025; the top bar shows 2026.']);
}
(async () => {
  const A = await boot(DIST, PORT, DEMO); const p = A.p;
  await p.evaluate(async () => { if (CFG.lang !== 'ro') await toggleLang(); A.year = 2026; await render() });
  if (PART !== '2' && PART !== '3') await pages(p, PAGES.slice(0, 8));
  if (PART !== '1' && PART !== '3') await pages(p, PAGES.slice(8));
  if (PART !== '1' && PART !== '2') await cases(p);
  ok('erori de pagina', A.errors, []); console.log('dialoguri:', A.dialogs);
  await A.close(); process.exit(fail ? 1 : 0);
})();
