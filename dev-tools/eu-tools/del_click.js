// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 1.3 (4) - stergerea cu „Anuleaza”, prin click: pe fiecare pagina cu lista sterge prima inregistrare cu butonul ei, cere ca in baza sa ramana doar
// marcajul (fara continut), apoi apasa „Anuleaza” si cere ca inregistrarea sa fie la loc, camp cu camp, cu randul ei luminat. Apoi situatiile: doua
// stergeri la rand, mesajul care expira, mouse-ul pe mesaj, un lot de laborator, un sablon de termene, formular deschis, „miscare redusa”, engleza.
//   node dev-tools/eu-tools/del_click.js <dist> <port> [1|2|3]    (1, 2 = cate o jumatate din pagini, 3 = situatiile; fara = toate). Pe demo-ul romanesc.
const path = require('path');
const boot = require('./sync2/boot.js');
const DIST = process.argv[2], PORT = +process.argv[3] || 3595;
const PART = process.argv[4] || '', DEMO = path.join(__dirname, '..', 'demo_data.json');
let fail = 0;
const ok = (name, got, want = true) => { const g = JSON.stringify(got), w = JSON.stringify(want), p = g === w; if (!p) fail++; console.log((p ? '  OK  ' : 'FAIL  ') + name + (p ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')) };
const clear = p => p.evaluate(() => document.querySelectorAll('.hlp-toast').forEach(t => t.remove()));
// [pagina, pregatirea (in pagina), store-ul, butonul de stergere]
const PAGES = [
  ['IAAM', "nav('iaam');setTimeout(()=>document.querySelector('#app-mn tr .mdd').open=true,1200)", 'iaam', "delRec('iaam'"],
  ['Autocontrol, Probe', "_acGoFam('micro');_acViewTab('lst')", 'autocontrol', "delRec('autocontrol'"],
  ['ATP', "_acGoFam('atp');_acViewTab('lst')", 'atp', "delRec('atp'"],
  ['UV', "_acGoFam('uv');_acViewTab('lst')", 'uvcheck', "delRec('uvcheck'"],
  ['Focare', "nav('focare')", 'outbreaks', 'delFocar('],
  ['ICD', "nav('icd')", 'icd_cases', "delRec('icd_cases'"],
  ['Expuneri', "nav('aes')", 'aes_events', 'delAES('],
  ['Instruire', "nav('instruire')", 'trainings', "delRec('trainings'"],
  ['Documente', "nav('documente')", 'documents', "delRec('documents'"],
  ['PPS', "nav('pps')", 'pps', "delRec('pps'"],
  ['Consum, inregistrari', "nav('consum_atb');setDddTab('inreg')", 'atb_consum', "delRec('atb_consum'"],
  ['Consum, avizari', "nav('consum_atb');setDddTab('avz')", 'atb_approvals', 'delAtbApproval('],
  ['Biocide', "nav('biocide');setTimeout(()=>document.querySelector('.bio-card:not(.open) .bio-ph').click(),900);setTimeout(()=>document.querySelector('.bio-card.open .bio-mov').parentElement.open=true,1600)", 'biocide', "delRec('biocide'"],
  ['Alerte XDR', "nav('xdr');setXdrTab('registru')", 'ipc_registry', "delRec('ipc_registry'"],
  ['Harta de risc', "nav('autocontrol');setTimeout(()=>setAutoTab('risc'),900)", 'ipc_registry', 'delRiskPoint('],
  ['Audituri', "nav('audituri')", 'audits', "delRec('audits'"],
  // doar un obiectiv adaugat de spital se poate sterge: o copie a primului, cu alt id
  ['Obiective', "(async()=>{const o=(await ga('objectives')).find(x=>x.year===2026);await pt('objectives',Object.assign({},o,{id:'obj_test_del',code:'T1',standard:false}));_svLast=null;nav('obiective')})();setTimeout(()=>{const t=document.querySelector('#app-mn [onclick*=\"config\"]');if(t)t.click()},1200)", 'objectives', '_deleteObj('],
  ['Termene, un sablon', "nav('calendar',{calTab:'termene'})", 'deadlines', '_termDeleteTemplate('],
];
const snap = (p, s) => p.evaluate(async s => { const o = {}; (await gaAll(s)).forEach(r => o[r.id] = r); return o }, s);
const open = async (p, prep, b) => { await clear(p); await p.evaluate(prep); const sel = '#app-mn [onclick*="' + b + '"]'; await p.waitForSelector(sel, { state: 'visible', timeout: 6000 }); await p.waitForTimeout(300); return sel };
const undoSel = '.hlp-toast.dl .dl-undo';
// ce s-a sters: id-urile marcate acum si nemarcate inainte; content = campuri de continut ramase in marcaj
const gone = (a, b) => Object.keys(b).filter(k => b[k]._deleted && !(a[k] && a[k]._deleted));
const content = r => Object.keys(r).filter(k => k[0] !== '_' && !['id', 'kind', 'year'].includes(k));
const META = ['_modifiedAt', '_modifiedBy', '_appVersion', '_createdAt', '_createdBy'];
const same = (a, b) => { const f = r => JSON.stringify(Object.keys(r).filter(k => !META.includes(k)).sort().map(k => [k, r[k]])); return f(a) === f(b) };
async function pages(p, list) {
  for (const [name, prep, store, btn] of list) {
    try {
      const sel = await open(p, prep, btn), a = await snap(p, store);
      await p.$eval(sel, e => { e.scrollIntoView({ block: 'center' }); e.click() });
      await p.waitForSelector(undoSel, { timeout: 5000 });
      const b = await snap(p, store), g = gone(a, b);
      const left = g.reduce((n, k) => n + content(b[k]).length, 0), fold = await p.evaluate(() => document.querySelectorAll('.dl-out,.dl-up').length);
      await p.click(undoSel); await p.waitForSelector('.hlp-toast.sv', { timeout: 5000 }); await p.waitForTimeout(500);
      const c = await snap(p, store), lit = await p.evaluate(() => document.querySelectorAll('.sv-row').length);
      ok(name + ': sters (doar marcajul in baza), apoi pus la loc intreg, cu randul luminat', [g.length > 0, left, fold, g.every(k => !c[k]._deleted && same(a[k], c[k]) && c[k]._modifiedAt > b[k]._modifiedAt), lit > 0, Object.keys(a).every(k => g.includes(k) || JSON.stringify(a[k]) === JSON.stringify(c[k]))], [true, 0, 0, true, true, true]);
    } catch (e) { ok(name, e.message.split('\n')[0]) }
  }
}
async function cases(p) {
  let sel = await open(p, "nav('icd')", "delRec('icd_cases'");
  const n0 = await p.$$eval(sel, l => l.length), del = async () => { const k = await p.$$eval(undoSel, l => l.length); await p.$eval(sel, e => e.click()); await p.waitForFunction(k => document.querySelectorAll('.hlp-toast.dl').length > k, k) };
  await del(); await del(); await p.waitForTimeout(400);
  const box = await p.$$eval('.hlp-toast.dl', l => l.map(e => e.getBoundingClientRect()).map(r => [r.top, r.bottom]));
  ok('doua stergeri la rand: doua mesaje, unul deasupra celuilalt', [box.length, box[1][1] <= box[0][0]], [2, true]);
  await p.click(undoSel + ' >> nth=0'); await p.waitForTimeout(700);
  ok('„Anuleaza” de pe primul mesaj readuce doar prima inregistrare', await p.$$eval(sel, l => l.length), n0 - 1);
  await p.mouse.move(5, 5); await p.click(undoSel); await p.waitForTimeout(700); ok('apoi si pe a doua', await p.$$eval(sel, l => l.length), n0);
  // mouse-ul pe mesaj opreste numaratoarea; fara mouse, mesajul pleaca si stergerea ramane
  await clear(p); await p.evaluate(() => { DEL_MS = 1200 }); await del(); await p.hover('.hlp-toast.dl'); await p.waitForTimeout(1700);
  ok('mouse-ul pe mesaj: ramane', await p.$$eval('.hlp-toast.dl', l => l.length), 1);
  await p.mouse.move(5, 5); await p.waitForTimeout(1600); ok('dupa ce mouse-ul pleaca, mesajul dispare; stergerea ramane', [await p.$$eval('.hlp-toast.dl', l => l.length), await p.$$eval(sel, l => l.length)], [0, n0 - 1]);
  await p.evaluate(() => { DEL_MS = 8000 });
  // intre timp inregistrarea a fost readusa de altcineva: nu se scrie peste ea
  ok('inregistrarea readusa intre timp nu e suprascrisa', await p.evaluate(async () => { const r = (await ga('icd_cases')).find(x => x.kind === 'case'), u = []; await dl('icd_cases', r.id, u); await pt('icd_cases', Object.assign({}, r, { observations: 'ALTCINEVA' }));
    await _delUndo(u); const t = [...document.querySelectorAll('.hlp-toast')].pop().textContent; return [(await ga('icd_cases')).find(x => x.id === r.id).observations, /nu s-a anulat nimic/.test(t)] }), ['ALTCINEVA', true]);
  // un formular deschis in pagina nu se redeseneaza la anulare
  ok('anularea cu un audit deschis in pagina nu sterge ce s-a scris', await p.evaluate(async () => { nav('audituri'); await render(); const u = [], r = (await ga('audits'))[0]; await dl('audits', r.id, u); document.querySelectorAll('.hlp-toast').forEach(t => t.remove()); _delToast(u);
    const b = document.querySelector('#app-mn [onclick^="_editExistingAudit("]'); b.click(); await new Promise(x => setTimeout(x, 900)); const e = [...document.querySelectorAll('#app-mn textarea,#app-mn input[type=text],#app-mn input:not([type])')].pop(); e.value = 'SCRIS ACUM'; document.querySelector('.dl-undo').click(); await new Promise(x => setTimeout(x, 700));
    const z = [document.contains(e) && e.value, !(await gaAll('audits')).find(x => x.id === r.id)._deleted]; _auditView = 'list'; await render(); return z }), ['SCRIS ACUM', true]);
  // tot importul de laborator
  sel = await open(p, "nav('antibiograma');document.querySelectorAll('#app-mn details').forEach(d=>d.open=true)", 'labDeleteBatch(').catch(() => '');
  const lab = await p.evaluate(async () => { const l = await ga('lab_isolates'), b = l[0]._import_batch || '—', n = l.filter(r => (r._import_batch || '—') === b).length; document.querySelectorAll('.hlp-toast').forEach(t => t.remove()); await labDeleteBatch(b); const m = (await ga('lab_isolates')).length, tx = document.querySelector('.hlp-toast.dl').textContent;
    document.querySelector('.dl-undo').click(); for (let i = 0; i < 60 && !document.querySelector('.hlp-toast.sv'); i++) await new Promise(x => setTimeout(x, 200)); return [l.length - m === n, tx.includes(String(n)), JSON.stringify((await ga('lab_isolates')).map(r => [r.id, r.antibiogram]).sort()) === JSON.stringify(l.map(r => [r.id, r.antibiogram]).sort())] });
  ok('tot importul de laborator, sters si pus la loc', lab, [true, true, true]);
  // „miscare redusa”: fara plierea randului, mesajul si butonul merg
  await p.emulateMedia({ reducedMotion: 'reduce' }); sel = await open(p, "nav('documente')", "delRec('documents'"); const d0 = await p.$$eval(sel, l => l.length); await p.$eval(sel, e => e.click()); await p.waitForSelector(undoSel);
  await p.waitForTimeout(900); await p.click(undoSel); await p.waitForTimeout(500); ok('miscare redusa: mesajul sta cele 8 secunde, anularea merge', await p.$$eval(sel, l => l.length), d0); await p.emulateMedia({ reducedMotion: null });
  await p.evaluate(async () => { await toggleLang(); A.year = 2026; await render() }); await p.waitForTimeout(500);
  sel = await open(p, "nav('documente')", "delRec('documents'"); await p.$eval(sel, e => e.click()); await p.waitForSelector(undoSel); const t1 = await p.$eval('.hlp-toast.dl', e => e.textContent); await p.focus(undoSel); await p.keyboard.press('Enter'); await p.waitForSelector('.hlp-toast.sv');
  ok('in engleza, cu tastatura', [t1, await p.$eval('.hlp-toast.sv', e => e.textContent)], ['DeletedUndo', 'Restored']);
}
(async () => {
  const A = await boot(DIST, PORT, DEMO); const p = A.p;
  await p.evaluate(async () => { if (CFG.lang !== 'ro') await toggleLang(); A.year = 2026; await render() });
  await p.waitForTimeout(1200); // toggleLang redeseneaza pagina mai tarziu
  if (PART !== '2' && PART !== '3') await pages(p, PAGES.slice(0, 9));
  if (PART !== '1' && PART !== '3') await pages(p, PAGES.slice(9));
  if (PART !== '1' && PART !== '2') await cases(p);
  ok('erori de pagina', A.errors, []); console.log('dialoguri distincte:', [...new Set(A.dialogs)]);
  await A.close(); process.exit(fail ? 1 : 0);
})();
