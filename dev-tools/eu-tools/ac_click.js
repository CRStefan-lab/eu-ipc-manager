// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.38 (P0) - Autocontrolul prin click, in ambele limbi (DESIGN_0.38.md). Totul prin butoanele paginii; datele noi se pun prin
// dialogurile aplicatiei, iar ce se verifica e ce arata pagina.
//   node dev-tools/eu-tools/ac_click.js <dist> <port> [demo.json]
// Trei feluri de rezultat:
//   OK / FAIL  - comportamentul de azi, care trebuie sa ramana (FAIL = cod de iesire 1);
//   PEND (Pn)  - o constatare din DESIGN_0.38.md (A4, A7, A11, A13 ...) inca nereparata; se tipareste cu valoarea masurata si NU
//                pica testul. Punctul care o repara o muta in OK / FAIL, in acelasi commit (asa se vede in diff ca s-a reparat).
// La P2-P7 se adauga verificarile scheletului (cardurile-buton, filtrele, matricea, paginarea) pe fiecare familie.
// P2 (editia EU): probele microbiologice pe schelet — tabelul e in fila „Probe” = setAutoTab('prezentare'); cardurile, etichetele filtrelor,
// click pe celula = filtrul tabelului derulat in vedere (D8), „NC recurente” mereu (A10). In editia RO raman fila Probe si fereastra celulei.
// P5 (editia EU): UV pe schelet, cifrele 0.37, paginarea sus si jos (A3); in ambele editii numele suprafetei dupa regula 14.21 (_cfgItemName).
// P6 (editia EU): pagina principala (nav duce aici; filele au _acFamTab, Planificarea si Harta de risc sunt unelte ale ei), cardurile = modulele,
// celula -> modul filtrat pe sectie, perioada si structurile pastrate (D3), anul fara date.
// Probe 2026-12-13 (P2-P3b): fiecare modul are doua vederi, Situatia si Lista (pastilele _acViewTab); cardurile modulelor au iesit, in locul lor
// povestea cu patru cifre (.ac-st-big .ac-st-f: 0 procentul, 1 cate, 2 neconforme, 3 se repeta; ultimele trei deschid Lista filtrata, fara
// comutare). Tabelul si filtrele lui sunt doar in Lista; matricea, graficul si acoperirea doar in Situatia; celula deschide Lista.
const path = require('path');
const boot = require('./sync2/boot.js');
const DE = require('./deltae.js');
const DIST = process.argv[2], PORT = +process.argv[3] || 3580;
const DEMO = process.argv[4] || path.join(__dirname, '..', 'demo_data_en.json');
let fail = 0, pend = 0;
const ok = (name, got, want) => { const g = typeof got === 'string' ? got : JSON.stringify(got), w = typeof want === 'string' ? want : JSON.stringify(want);
  const pass = g === w; if (!pass) fail++; console.log((pass ? '  OK  ' : 'FAIL  ') + name + (pass ? '' : '  ->  ' + g + '   (asteptat: ' + w + ')')); };
const pending = (pt, name, cond, measured) => { if (cond) { console.log('  OK  ' + name + '  [rezolvat; de mutat din PEND in OK la ' + pt + ']'); return; }
  pend++; console.log('PEND  (' + pt + ') ' + name + '  ->  ' + measured); };
const main = p => p.evaluate(() => document.getElementById('app-mn').innerText);
async function goAuto(p, type, tab) {
  await p.evaluate(() => { try { _autoType = 'micro'; _autoTab = 'prezentare'; _autoQ = 'all'; _autoPage = 0; } catch (e) {} nav('autocontrol'); });
  await p.waitForTimeout(600);
  // 0.38 P6 (editia EU): nav duce la pagina principala; fila unei familii are handlerul _acFamTab; Planificarea si Harta de risc sunt
  // unelte ale paginii principale (setAutoTab de acolo), iar modulul probelor are o singura vedere (fara pastile)
  // 0.41 (P1): fara comutator (pagina 14.24 a iesit)
  // 1.2 (comparatia cu CPIAAM 14.27): Planificarea si Harta de risc sunt file (in bara principala), cu handlerul de pana acum
  if (tab === 'planificare' || tab === 'risc') { await p.click(`#app-mn .tb-main [onclick="setAutoTab('${tab}')"]`); await p.waitForTimeout(600); return; }
  if (type) { await p.click(`#app-mn [onclick="setAutoType('${type}')"], #app-mn [onclick="_acFamTab('${type}')"]`); await p.waitForTimeout(600); }
  if (tab && tab !== 'prezentare') { await p.click(`#app-mn [onclick="setAutoTab('${tab}')"]`); await p.waitForTimeout(600); }
}
// randul din tabelul paginii care contine un text (nr. de inregistrare); textul randului sau ''
// vederea modulului: 'sit' (Situatia) sau 'lst' (Lista), prin pastila ei
const view = async (p, v) => { if (await p.evaluate(v => _acView !== v, v)) { await p.click(`#app-mn [onclick="_acViewTab('${v}')"]`); await p.waitForTimeout(600); } };
// cifrele povestii: buton sau nu, cifra mare, eticheta, clasele
const figs = p => p.evaluate(() => [...document.querySelectorAll('#app-mn .ac-st-big .ac-st-f')].map(c => ({ btn: c.tagName === 'BUTTON', b: c.querySelector('b').innerText.trim(), s: c.querySelector('span').innerText.trim(), cls: c.className })));
// 1.4 (cifra.js): cifra isi deschide lista sub card; legatura de sub ea duce in Lista filtrata, ce facea cifra pana la 1.3
const figClick = async (p, n) => { await view(p, 'sit'); if (!await p.locator('.cf-w.on').count() || !await p.evaluate(n => document.querySelectorAll('#app-mn .ac-st-big .ac-st-f')[n].classList.contains('cf-on'), n)) await p.click(`#app-mn .ac-st-big .ac-st-f >> nth=${n}`); await p.click('.cf-f a'); await p.waitForTimeout(600); };
const story = p => p.evaluate(() => { const t = document.querySelector('#app-mn .ac-st-txt'); return t ? t.innerText.replace(/\s+/g, ' ') : ''; });
const num = s => s === '—' ? null : parseFloat(String(s).replace(',', '.'));
// acoperirea din poveste: cu sectii / coloane netestate, linkul deschide panoul si al doilea click il inchide; fara ele, fraza „toate ... testate”, fara link
const covCheck = async (p, name) => { await view(p, 'sit');
  const has = await p.evaluate(() => !!document.querySelector(`#app-mn .ac-st a[onclick*="('cov')"]`));
  if (!has) { ok(name + ': totul testat, fraza o spune (fara link)', /(Toate cele|All \d+ wards|all \d+)/.test(await story(p)), true); return; }
  await p.click(`#app-mn .ac-st a[onclick*="('cov')"]`); await p.waitForTimeout(600);
  const open = await p.evaluate(() => [!!document.querySelector('#app-mn .ac-cov'), _acView]);
  await p.click(`#app-mn .ac-st a[onclick*="('cov')"]`); await p.waitForTimeout(600);
  ok(name + ': linkul „ce lipseste” deschide panoul (in Situatia), al doilea click il inchide', [open, await p.evaluate(() => !!document.querySelector('#app-mn .ac-cov'))], [[true, 'sit'], false]); };
const rowText = (p, needle) => p.evaluate(n => { const tr = [...document.querySelectorAll('#app-mn table tbody tr')].find(r => r.innerText.includes(n)); return tr ? tr.innerText : ''; }, needle);

(async () => {
  const A = await boot(DIST, PORT, DEMO); const p = A.p;
  await p.setViewportSize({ width: 1366, height: 900 });
  await p.evaluate(() => { try { Chart.defaults.animation = false; } catch (e) {} });
  const ed = await p.evaluate(() => COUNTRY.app.defaultLang);
  console.log('Editia: ' + ed + ' — ' + DIST);
  const SAMPLES = 'prezentare';   // P2: tabelul de probe e in modulul probelor (0.41 P1: o singura editie, fara comutator)
  for (const lang of ['en', 'ro']) {
    const E = lang === 'en';
    await p.evaluate(async l => { if (CFG.lang !== l) await toggleLang(); A.year = 2026; }, lang); await p.waitForTimeout(1000);
    console.log('\n── ' + lang.toUpperCase() + ' ──');

    // ── navigarea: cele trei familii de azi si cele patru vederi ale probelor microbiologice ──
    await goAuto(p, 'micro', 'prezentare');
    ok('Probe microbiologice — Prezentare: matricea sectie × tip e pe pagina', await p.evaluate(() => !!document.querySelector('#app-mn .ac-matrix')), true);
    // 0.38 P5: punctul „Netestat” din legenda se vede — 14 × 14 px si contur (fundalul lui e al paginii; pana la P5 iesea si de 0 px inaltime)
    ok('P5 legenda: punctul „' + (E ? 'Not sampled' : 'Netestat') + '” are 14 × 14 px si contur', await p.evaluate(() => { const d = [...document.querySelectorAll('#app-mn .ac-legend .ac-legend-dot')].find(x => /Netestat|Not sampled/.test(x.parentNode.innerText));
      if (!d) return null; const r = d.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(d).boxShadow !== 'none']; }), [14, 14, true]);
    await goAuto(p, 'micro', 'planificare');
    ok('Planificare: butonul „Salveaza planificarea in Calendar” e pe pagina', await p.evaluate(() => !!document.querySelector('#app-mn [onclick="saveAutoPlanning()"]')), true);
    await goAuto(p, 'micro', 'risc');
    ok('Harta de risc: butonul de adaugare e pe pagina', await p.evaluate(() => !!document.querySelector('#app-mn [onclick="editRiskPoint()"]')), true);
    // 1.2: fila subliniata e vederea deschisa (pana la 1.2 ramanea „Prezentare” pe Planificare si pe Harta de risc)
    ok('1.2 Harta de risc: fila activa e „' + (E ? 'Risk map' : 'Harta de risc') + '”', await p.evaluate(() => (document.querySelector('#app-mn .tb-main .tab.act') || {}).innerText), E ? 'Risk map' : 'Harta de risc');
    await goAuto(p, 'micro', 'planificare');
    ok('1.2 Planificare: fila activa e „' + (E ? 'Planning' : 'Planificare') + '”, listele inchise la intrarea prin fila', await p.evaluate(() => [(document.querySelector('#app-mn .tb-main .tab.act') || {}).innerText, document.querySelectorAll('#app-mn details.ac-plan-section[open]').length]), [E ? 'Planning' : 'Planificare', 0]);
    // 1.2: panoul „De facut” de pe pagina principala: trei randuri, aceleasi numere ca antetele Planificarii; click pe rand = Planificarea cu lista lui deschisa
    const planCnt = await p.evaluate(() => [...document.querySelectorAll('#app-mn details.ac-plan-section .acs-pcnt')].map(x => +x.innerText));
    await goAuto(p);
    const todo = await p.evaluate(() => [...document.querySelectorAll('#app-mn .ac-todo .acm-row .dp-v')].map(x => +x.innerText));
    // 1.2 (grupul 3): primul rand = zonele de risc intarziate (lista noua din Planificare, prima), apoi cele trei; apoi ATP si UV (demo-ul le are pe amandoua)
    ok('1.2 „De facut”: patru randuri cu numerele Planificarii (zone de risc intarziate, re-testare, nerecoltat in perioada, peste 6 luni), plus ATP si UV', [todo.length, todo.slice(0, 4).join(','), planCnt.length], [6, planCnt.join(','), 4]);
    await p.click('#app-mn .ac-todo .acm-row'); await p.waitForTimeout(700);
    ok('1.2 „De facut” -> zone de risc intarziate: Planificarea, prima lista deschisa', await p.evaluate(() => [(document.querySelector('#app-mn .tb-main .tab.act') || {}).innerText, [...document.querySelectorAll('#app-mn details.ac-plan-section')].map(d => d.open ? 1 : 0).join('')]), [E ? 'Planning' : 'Planificare', '1000']);
    // 1.2 (grupul 3): zonele intarziate din Planificare = cele numarate independent (ultima proba microbiologica din sectie fata de intervalul frecventei), fiecare cu motivul
    const riskChk = await p.evaluate(async () => {
      const D = { lunar: 31, trimestrial: 92, semestrial: 183, anual: 366 }, t0 = todayStart(), micro = await ga('autocontrol');
      const zones = (await ga('ipc_registry')).filter(r => r.kind === 'risc');
      let late = 0;
      zones.forEach(z => { const f = riskFreqOf(z), d = f && D[f.v]; if (!d) return; let last = null;
        micro.forEach(m => { if (m.section !== z.section) return; const x = parseDate(m.date); if (x && x <= t0 && (!last || x > last)) last = x; });
        if (!last || Math.round((t0 - last) / 864e5) > d) late++; });
      const items = [...document.querySelectorAll('#app-mn details.ac-plan-section')][0].querySelectorAll('.ac-risk-item');
      return [items.length, late, [...items].every(i => /\d/.test((i.querySelector('.ac-plan-sub') || {}).innerText || ''))];
    });
    ok('1.2 Planificare: zonele de risc intarziate = numaratoarea independenta, fiecare cu motivul (zile, data, interval)', [riskChk[0], riskChk[2]], [riskChk[1], true]);
    // 1.2: perioada ca pastile pe pagina principala; T3 schimba numarul „nerecoltat in perioada” la fel ca Planificarea pe T3
    await goAuto(p);
    await p.click(`#app-mn .ac-home-row [onclick="setAutoQ('3')"]`); await p.waitForTimeout(700);
    const t3 = await p.evaluate(() => [(document.querySelector('#app-mn .ac-home-row .tab.act') || {}).innerText, [...document.querySelectorAll('#app-mn .ac-todo .acm-row .dp-v')].slice(0, 4).map(x => +x.innerText).join(',')]);
    // 1.2 (grupul 3): randul ATP pe T3 = sectiile (toate structurile) cu ATP anul acesta sau anul trecut si fara niciun test ATP in T3, numarate independent
    const atpT3 = await p.evaluate(async () => { const rows = [...document.querySelectorAll('#app-mn .ac-todo .acm-row')], r = rows.find(x => /^ATP/.test(x.querySelector('.dp-l').innerText));
      const at = (await ga('atp')).filter(x => atpTestType(x) === 'atp'), ids = new Set((CFG.sections || []).map(s => s.id)), use = new Set(), done = new Set();
      at.forEach(x => { if (!ids.has(x.section)) return; if (x.year === A.year || x.year === A.year - 1) use.add(x.section); if (x.year === A.year && _atpQ(x) === 3) done.add(x.section); });
      return [r ? +r.querySelector('.dp-v').innerText : null, [...use].filter(s => !done.has(s)).length]; });
    ok('1.2 „De facut” pe T3: randul ATP = sectiile cu ATP in uz si netestate in T3', atpT3[0], atpT3[1]);
    await p.click(`#app-mn .tb-main [onclick="setAutoTab('planificare')"]`); await p.waitForTimeout(700);
    const t3p = await p.evaluate(() => [...document.querySelectorAll('#app-mn details.ac-plan-section .acs-pcnt')].map(x => +x.innerText).join(','));
    ok('1.2 pastila T3: activa pe pagina principala, iar „De facut” are aceleasi numere ca Planificarea pe T3', t3, [E ? 'Q3' : 'T3', t3p]);
    await p.evaluate(() => { _autoQ = 'all'; });
    // 1.2 (grupul 3): Harta de risc — frecventa citita din textul vechi, aleasa in dialog; dupa Salveaza, „(citit din text)” dispare si starea ramane
    // a doua trecere (cealalta limba) ruleaza pe aceeasi baza: frecventa salvata de prima trecere se scoate intai (scriere fara marca, ca o migrare)
    await p.evaluate(async () => { for (const z of (await ga('ipc_registry')).filter(r => r.kind === 'risc' && r.freq_code)) { z.frequency = z.frequency || z.freq_code; delete z.freq_code; await pt('ipc_registry', z, true); } });
    await goAuto(p, 'micro', 'risc');
    const rk0 = await p.evaluate(() => { const c = [...document.querySelectorAll('#app-mn .dt tbody tr')].map(tr => tr.cells[3].innerText);
      return [c.length, c.filter(t => /citit din text|read from the text/.test(t)).length, c.filter(t => /Intarziat|Overdue|La zi|Up to date/.test(t)).length]; });
    ok('1.2 Harta de risc: fiecare rand are frecventa citita din text si starea de azi (demo-ul are doar text vechi)', [rk0[1], rk0[2]], [rk0[0], rk0[0]]);
    const fqExp = await p.evaluate(() => { const b = document.querySelector('#app-mn .dt tbody tr').cells[3].querySelector('b'); const f = b && RISK_FREQ.find(x => x.ro === b.innerText || x.en === b.innerText); return f ? f.v : null; });
    await p.click('#app-mn .dt tbody tr .act button'); await p.waitForTimeout(500);
    const fq0 = await p.evaluate(() => (document.querySelector('#f-rk-fq') || {}).value);
    ok('1.2 Harta de risc, dialogul: lista de frecvente vine aleasa cu ce s-a citit din text', [fq0, !!fqExp], [fqExp, true]);
    await p.selectOption('#f-rk-fq', 'semestrial'); await p.click('#mov [onclick^="saveRiskPoint"]'); await p.waitForTimeout(700);
    const rk1 = await p.evaluate(async () => { const z = (await ga('ipc_registry')).filter(r => r.kind === 'risc' && r.freq_code);
      const c = [...document.querySelectorAll('#app-mn .dt tbody tr')].map(tr => tr.cells[3].innerText);
      return [z.length, z[0] && z[0].freq_code, !!(z[0] && z[0].frequency), c.filter(t => /citit din text|read from the text/.test(t)).length, c.length]; });
    ok('1.2 Harta de risc, salvarea: freq_code scris, precizarea goala (textul vechi era doar „lunar”, acum in lista), un rand mai putin „citit din text”', rk1.slice(0, 4), [1, 'semestrial', false, rk1[4] - 1]);
    await goAuto(p, 'atp');
    ok('ATP / proteine: butonul de adaugare e pe pagina', await p.evaluate(() => !!document.querySelector('#app-mn .btn.bp[onclick="editAtp()"]')), true);
    await goAuto(p, 'uv');
    ok('UV: butonul de adaugare e pe pagina', await p.evaluate(() => !!document.querySelector('#app-mn .btn.bp[onclick="editUv()"]')), true);

    // ── paginarea probelor, sus si jos (0.37 A) ──
    await goAuto(p, 'micro', SAMPLES); await view(p, 'lst');
    let pag = await p.$$eval('#app-mn .ac-pag', b => b.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
    ok('Probe: doua blocuri de paginare, acelasi text', [pag.length, pag[0] === pag[1]], [2, true]);
    await p.click('#app-mn .ac-pag >> nth=0 >> button >> nth=2'); await p.waitForTimeout(600);
    pag = await p.$$eval('#app-mn .ac-pag', b => b.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
    const first = await p.evaluate(() => { const r = document.querySelector('#app-mn table.dt tbody tr'); return r ? r.cells[0].innerText.trim() : ''; });
    ok('Probe: „›” de sus duce la pagina 2 (primul rand 51), jos arata acelasi text', [/ 2\//.test(pag[0]), pag[0] === pag[1], first], [true, true, '51']);

    // ── matricea: un click pe celula — editia RO: fereastra cu probele celulei; editia EU (D8, P2): filtrul tabelului, derulat in vedere ──
    await goAuto(p, 'micro', 'prezentare');
    await p.evaluate(() => { const c = document.querySelector('#app-mn .ac-matrix td.ac-cell-c'); if (c) c.scrollIntoView({ block: 'center' }); });
    {   // 0.41 (P1): fereastra celulei (pagina 14.24) a iesit; click pe celula filtreaza tabelul (D8)
      const want = await p.evaluate(() => { const c = document.querySelector('#app-mn .ac-matrix td.ac-cell-c'); const m = c.getAttribute('onclick').match(/_acCellFilter\("([^"]*)","([^"]*)"\)/) || c.getAttribute('onclick').match(/_acCellFilter\(&quot;([^&]*)&quot;,&quot;([^&]*)&quot;\)/);
        return { pt: rProbe(m[1]), sec: rSec(m[2]), n: +c.innerText.replace(/\D/g, '') }; });
      await p.click('#app-mn .ac-matrix td.ac-cell-c >> nth=0'); await p.waitForTimeout(700);
      const got = await p.evaluate(() => { const rows = [...document.querySelectorAll('#ac-tbl table.dt tbody tr')]; const t = document.getElementById('ac-tbl').getBoundingClientRect();
        return { popup: !!document.getElementById('ac-popup-el'), chips: document.querySelectorAll('#app-mn .ac-chip').length, rows: rows.length,
          same: rows.map(r => r.cells[3].innerText.trim() + '|' + r.cells[4].innerText.trim()), top: Math.round(t.top), sel: document.querySelectorAll('#app-mn td.ac-cell-sel').length }; });
      ok('D8 celula: fara fereastra; doua etichete (sectie, tip); deschide Lista (Probe P2)', [got.popup, got.chips, await p.evaluate(() => _acView)], [false, 2, 'lst']);
      ok('D8 celula: tabelul are exact probele celulei (cate scrie in celula), toate pe sectia si tipul ei', [got.rows, got.same.every(x => x === want.pt + '|' + want.sec)], [want.n, true]);
      ok('D8 celula: tabelul e adus in vedere (marginea de sus in fereastra)', got.top >= 0 && got.top < 900, true);
      await p.click('#app-mn .ac-chip >> nth=0 >> button'); await p.waitForTimeout(500);
      ok('Eticheta: × scoate filtrul (ramane una)', await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), 1);
      await p.click('#app-mn .ac-chips button[onclick="_acClr(\'all\')"]'); await p.waitForTimeout(500);
      ok('„Sterge filtrele” scoate tot', await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), 0);
      // povestea si cele patru cifre (Probe P3, in locul cardurilor)
      const pg = () => p.evaluate(() => { const m = (document.querySelector('#app-mn .ac-pag span') || {}).innerText || ''; const x = m.match(/\((\d+)/); return x ? +x[1] : document.querySelectorAll('#ac-tbl table.dt tbody tr').length; });
      await view(p, 'sit');
      const f0 = await figs(p);
      ok('Povestea: patru cifre, toate isi deschid lista (1.4)', f0.map(x => x.btn), [true, true, true, true]);
      ok('Povestea: in Situatia nu e niciun tabel de probe si niciun filtru de camp (doar perioada)', await p.evaluate(() => [!!document.getElementById('ac-tbl'), document.querySelectorAll('#app-mn .ac-filters input').length]), [false, 0]);
      // 1.0 G5-a: in engleza pe fila nu ramane niciun „section” sau „Conformity” vizibil; procentul se numeste „compliance”
      if (E) ok('G5-a (EN): eticheta procentului e „compliance”; niciun „section(s)” / „Conformity” in textul filei',
        [f0[0].s, await p.evaluate(() => /\bsections?\b|Conformity/i.test(document.getElementById('app-mn').innerText))], ['compliance', false]);
      await figClick(p, 1);
      ok('Cifra „cate”: deschide Lista fara filtre; lista = cifra', [await p.evaluate(() => _acView), await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), await pg()], ['lst', 0, +f0[1].b]);
      await figClick(p, 2);
      const ncRows = await p.evaluate(() => [...document.querySelectorAll('#ac-tbl table.dt tbody tr')].every(r => /Non-compliant|Neconform/.test(r.innerText)));
      ok('Cifra „neconforme”: Lista filtrata pe neconforme (o eticheta, toate randurile NC, cate scrie pe cifra)', [await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), ncRows, await pg()], [1, true, +f0[2].b]);
      await figClick(p, 2);
      ok('P3b: din nou „neconforme” din Situatia: filtrul ramane (nu comuta)', [await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), await pg()], [1, +f0[2].b]);
      await p.evaluate(() => { _autoProbeFilters.sec = CFG.sections[0].id; }); await figClick(p, 2);
      ok('P3b: „neconforme” scoate intai celelalte filtre (lista = cifra, pe toata perioada)', [await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), await pg()], [1, +f0[2].b]);
      await covCheck(p, 'Acoperirea (probe)');
      await figClick(p, 3);
      const rec = await p.evaluate(async () => { const all = (await ga('autocontrol')).filter(r => r.year === A.year); const keys = _acRecurringKeys(all);
        const want = all.filter(r => r.result === 'neconform' && keys.has(r.probe_type + '|||' + r.section)).length; return want; });
      ok('Cifra „se repeta”: Lista filtrata pe neconformele combinatiilor recurente (eticheta, cate probe)', [await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), await pg()], [1, rec]);
      await figClick(p, 1);
      ok('Cifra „cate”: scoate toate filtrele', await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), 0);
      await view(p, 'sit');
      // A5: matricea incape in caseta ei
      ok('A5 matricea nu e mai lata decat caseta ei (1366 px)', await p.evaluate(() => { const m = document.querySelector('#app-mn .ac-matrix'); return m.scrollWidth <= m.clientWidth + 2; }), true);
      // A10: „NC recurente” si intr-un an fara probe (0, neutru)
      await p.evaluate(async () => { A.year = 2024; nav('autocontrol'); }); await p.waitForTimeout(700);
      await p.click(`#app-mn [onclick="_acFamTab('micro')"]`); await p.waitForTimeout(700);   // 0.38 P6: nav duce la pagina principala
      const z = await figs(p);
      ok('A10 cifra „se repeta” apare si la 0, neutra (anul fara probe)', z.length === 4 ? [z[3].b, /ac-st-f-al/.test(z[3].cls)] : z.length, ['0', false]);
      await p.evaluate(() => { A.year = 2026; }); await goAuto(p, 'micro', 'prezentare');
    }

    // ── A4 / 1.2+ (graficele): barele pe tip de proba — neconformele si totalul de pe rand sunt cele din registru; click pe rand = Lista filtrata ──
    const bars = await p.evaluate(async () => { const by = {}; (await ga('autocontrol')).filter(r => r.year === 2026).forEach(r => { const q = by[rProbe(r.probe_type)] = by[rProbe(r.probe_type)] || [0, 0]; q[1]++; if (r.result !== 'conform') q[0]++; });
      const rows = [...document.querySelectorAll('#app-mn .ch-card:not(.plc) button.chl-r')].map(b => { const m = b.querySelector('.chl-v').innerText.match(/(\d+)\s*(?:of|din)\s*(\d+)/); return [b.querySelector('.chl-l').innerText.trim(), +m[1], +m[2]]; });
      return { n: rows.length, bad: rows.filter(r => { const q = by[r[0]]; return !q || q[0] !== r[1] || q[1] !== r[2]; }).map(r => r.join(' ')).join('; ') }; });
    ok('A4 barele pe tip de proba: neconforme si total ca in registru, pe fiecare rand (' + bars.n + ')', [bars.n > 5, bars.bad], [true, '']);
    // Play: porneste oprit pe ultima zi; Deruleaza misca bara de timp si desenul; Pauza le opreste
    const play = await p.evaluate(async () => { const q = s => document.querySelector('#ac-play ' + s), dots = () => document.querySelectorAll('#ac-play-g circle').length, w = ms => new Promise(r => setTimeout(r, ms));
      if (!q('.ply-b')) return null; const all = dots(), end = q('.ply-r').value === q('.ply-r').max; q('.ply-b').click(); await w(700); const v1 = +q('.ply-r').value, d1 = dots(); q('.ply-b').click(); await w(150); const v2 = +q('.ply-r').value; await w(300);
      const same = +q('.ply-r').value === v2; q('.ply-r').value = q('.ply-r').max; q('.ply-r').dispatchEvent(new Event('input')); return [end, v1 > 0 && v1 < +q('.ply-r').max, d1 < all, same, dots() === all]; });
    ok('Play pe Autocontrol: oprit pe ultima zi, porneste, Pauza opreste, bara de timp duce la capat', play, [true, true, true, true, true]);
    await p.click('#app-mn .ch-card:not(.plc) button.chl-r'); await p.waitForTimeout(600);
    ok('1.2+: click pe un rand al graficului deschide Lista cu tipul ales', await p.evaluate(() => [_acView, !!_autoProbeFilters.type]), ['lst', true]);
    await p.evaluate(() => _acFiltClear()); await goAuto(p, 'micro', 'prezentare'); await p.waitForTimeout(400);

    // ── P1b: celulele de stare se deosebesc intre ele (ΔE CIE76 >= 15 intre oricare doua: ok, warn, alarm, gol), in ambele teme ──
    for (const th of ['light', 'dark']) {
      if ((th === 'dark') !== await p.evaluate(() => !!A.darkMode)) { await p.evaluate(() => toggleDark()); await p.waitForTimeout(300); }
      const r = DE.cellReport(await p.evaluate(DE.PROBE));
      ok('P1b celulele matricei, tema ' + th + ': ΔE minim >= ' + DE.MIN + ' (' + r.minPair + ' = ' + r.min + ')', r.min >= DE.MIN, true);
    }
    if (await p.evaluate(() => !!A.darkMode)) { await p.evaluate(() => toggleDark()); await p.waitForTimeout(300); }

    // ── A7: un card fara actiune nu are cursorul de mana ──
    const cur = await p.evaluate(() => [...document.querySelectorAll('#app-mn .kc')].filter(c => c.offsetParent && !(c.onclick || c.getAttribute('onclick') || c.tagName === 'BUTTON' || c.closest('[onclick]')) && getComputedStyle(c).cursor === 'pointer').length);
    ok('A7 cardurile fara actiune nu au cursorul de mana (Prezentare, 0.38 P1)', cur, 0);

    // ── P3 (editia EU): modulul ATP pe schelet ──
    {
      await goAuto(p, 'atp');
      const st = await p.evaluate(async () => { const l = (await ga('atp')).filter(r => r.year === 2026); const s = atpStats(l, 'atp'); return { n: s.n, pct: s.pct, conf: s.conf, nc: s.nc, rec: _atpRecKeys(l.filter(r => atpTestType(r) === 'atp')).size }; });
      const fa = await figs(p), sa = await story(p);
      ok('P3 ATP: patru cifre, cu lista cele care nu sunt 0 (1.4)', fa.map(c => c.btn), fa.map(c => c.b !== '0'));
      ok('P3 ATP: cifrele povestii = atpStats pe anul intreg (perioada „tot anul”): teste, %, NC, NC recurente; conformele in fraza', [+fa[1].b, num(fa[0].b), +fa[2].b, +fa[3].b, sa.includes(st.conf + (E ? ' compliant' : ' conforme'))],
        [st.n, st.pct, st.nc, st.rec, true]);
      const rows = () => p.evaluate(() => [...document.querySelectorAll('#ac-tbl table.dt tbody tr')].map(r => r.innerText));
      await figClick(p, 2);
      const ncRows = await rows();
      ok('P3 ATP: cifra „neconforme” deschide Lista pe neconforme (eticheta, toate NC, cate sunt)', [await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), ncRows.every(t => /\bNC\b/.test(t)), ncRows.length], [1, true, st.nc]);
      await figClick(p, 1);
      await covCheck(p, 'P3 ATP acoperirea');
      ok('P3 ATP (A5): matricea sectie × suprafata incape in caseta ei', await p.evaluate(() => { const m = document.querySelector('#app-mn .ac-matrix'); return !!m && m.scrollWidth <= m.clientWidth + 2; }), true);
      await p.evaluate(() => { const c = document.querySelector('#app-mn .ac-matrix td.ac-cell-c'); if (c) c.scrollIntoView({ block: 'center' }); });
      const want = await p.evaluate(() => { const c = document.querySelector('#app-mn .ac-matrix td.ac-cell-c'); const m = c.getAttribute('onclick').match(/_atpCellFilter\("([^"]*)","([^"]*)"\)/); return { surf: getAtpSurfaceName(m[1]), sec: rSec(m[2]), n: +c.innerText.replace(/\D/g, '') }; });
      await p.click('#app-mn .ac-matrix td.ac-cell-c >> nth=0'); await p.waitForTimeout(700);
      const got = await p.evaluate(() => { const rs = [...document.querySelectorAll('#ac-tbl table.dt tbody tr')]; const t = document.getElementById('ac-tbl').getBoundingClientRect();
        return { chips: document.querySelectorAll('#app-mn .ac-chip').length, n: rs.length, same: rs.map(r => r.cells[3].innerText.trim() + '|' + r.cells[4].innerText.replace(/\s*\(≤\d+\)\s*$/, '').trim()), top: Math.round(t.top) }; });
      ok('P3 ATP (D8): click pe celula — doua etichete, exact testele celulei, pe sectia si suprafata ei, tabelul in vedere',
        [got.chips, got.n, got.same.every(x => x === want.sec + '|' + want.surf), got.top >= 0 && got.top < 900], [2, want.n, true, true]);
      await p.evaluate(() => _atpClr('all')); await p.waitForTimeout(400);
      ok('P3 ATP: celula a deschis Lista; filtrele de camp sunt acolo', await p.evaluate(() => [_acView, document.querySelectorAll('#app-mn .ac-filters input').length > 0]), ['lst', true]);
      ok('P3 ATP: coloana „Details” are latimea minima (>= 180 px)', await p.evaluate(() => { const th = document.querySelector('#ac-tbl th.ac-det'); return !!th && th.getBoundingClientRect().width >= 179; }), true);
      // paginarea sus = jos: demo-ul are sub 50 de teste ATP pe an, deci pagina se micsoreaza la 10 doar pentru test
      await p.evaluate(() => { AC_PAGE_SIZE = 10; _autoPage = 0; render(); }); await p.waitForTimeout(600);
      let pg = await p.$$eval('#app-mn .ac-pag', b => b.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
      ok('P3 ATP: doua blocuri de paginare, acelasi text („tests” / „teste”)', [pg.length, pg[0] === pg[1], /(tests|teste)\)/.test(pg[0] || '')], [2, true, true]);
      await p.click('#app-mn .ac-pag >> nth=0 >> button >> nth=2'); await p.waitForTimeout(500);
      pg = await p.$$eval('#app-mn .ac-pag', b => b.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
      ok('P3 ATP: „›” de sus duce la pagina 2 (primul rand 11), jos la fel', [/ 2\//.test(pg[0]), pg[0] === pg[1], await p.evaluate(() => document.querySelector('#ac-tbl table.dt tbody tr').cells[0].innerText.trim())], [true, true, '11']);
      await p.evaluate(() => { AC_PAGE_SIZE = 50; _autoPage = 0; render(); }); await p.waitForTimeout(400);
      // ── P5 (editia EU): modulul UV pe schelet; cifrele = 0.37 pe anul intreg (total, % trecere, Pass / Fail) ──
      await goAuto(p, 'uv');
      const su = await p.evaluate(async () => { const l = (await ga('uvcheck')).filter(r => r.year === 2026); const pass = l.filter(r => r.result === 'pass').length;
        return { n: l.length, pct: l.length ? Math.round(pass / l.length * 1000) / 10 : null, pass, fail: l.length - pass, rec: _uvRecKeys(l).size }; });
      const uc = await figs(p);
      ok('P5 UV: patru cifre, cu lista cele care nu sunt 0 (1.4)', uc.map(c => c.btn), uc.map(c => c.b !== '0'));
      ok('P5 UV: cifrele povestii = 0.37 pe anul intreg: verificari, %, Fail, NC recurente; trecutele in fraza', [+uc[1].b, num(uc[0].b), +uc[2].b, +uc[3].b, (await story(p)).includes(su.pass + (E ? ' passed' : ' trecute'))],
        [su.n, su.pct, su.fail, su.rec, true]);
      const urows = () => p.evaluate(() => [...document.querySelectorAll('#ac-tbl table.dt tbody tr')].map(r => r.innerText));
      await figClick(p, 2);
      const fr = await urows();
      ok('P5 UV: cifra „esuate” deschide Lista pe Fail (eticheta, toate Fail, cate sunt)', [await p.evaluate(() => document.querySelectorAll('#app-mn .ac-chip').length), fr.every(t => /\bFail\b/.test(t)), fr.length], [1, true, su.fail]);
      await figClick(p, 1);
      await covCheck(p, 'P5 UV acoperirea');
      ok('P5 UV: graficul pe suprafete si matricea sectie × suprafata sunt pe pagina; matricea incape (A5)', await p.evaluate(() => { const m = document.querySelector('#app-mn .ac-matrix');
        return [!!document.querySelector('#app-mn .ch-card:not(.plc) .chl-r'), !!m && m.scrollWidth <= m.clientWidth + 2]; }), [true, true]);
      await p.evaluate(() => { const c = document.querySelector('#app-mn .ac-matrix td.ac-cell-c'); if (c) c.scrollIntoView({ block: 'center' }); });
      const uw = await p.evaluate(() => { const c = document.querySelector('#app-mn .ac-matrix td.ac-cell-c'); const m = c.getAttribute('onclick').match(/_uvCellFilter\("([^"]*)","([^"]*)"\)/);
        return { surf: _cfgItemName(CFG.uv_surface_types, m[1]), sec: rSec(m[2]), n: +c.innerText.replace(/\D/g, '') }; });
      await p.click('#app-mn .ac-matrix td.ac-cell-c >> nth=0'); await p.waitForTimeout(700);
      const ug = await p.evaluate(() => { const rs = [...document.querySelectorAll('#ac-tbl table.dt tbody tr')]; const t = document.getElementById('ac-tbl').getBoundingClientRect();
        return { chips: document.querySelectorAll('#app-mn .ac-chip').length, n: rs.length, same: rs.map(r => r.cells[2].innerText.trim() + '|' + r.cells[3].innerText.trim()), top: Math.round(t.top) }; });
      ok('P5 UV (D8): click pe celula — doua etichete, exact verificarile celulei, pe sectia si suprafata ei, tabelul in vedere',
        [ug.chips, ug.n, ug.same.every(x => x === uw.sec + '|' + uw.surf), ug.top >= 0 && ug.top < 900], [2, uw.n, true, true]);
      await p.evaluate(() => _uvClr('all')); await p.waitForTimeout(400);
      await p.evaluate(() => { AC_PAGE_SIZE = 10; _autoPage = 0; render(); }); await p.waitForTimeout(600);
      let upg = await p.$$eval('#app-mn .ac-pag', b => b.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
      ok('P5 UV (A3): doua blocuri de paginare, acelasi text („checks” / „verificari”)', [upg.length, upg[0] === upg[1], /(checks|verificari)\)/.test(upg[0] || '')], [2, true, true]);
      await p.click('#app-mn .ac-pag >> nth=0 >> button >> nth=2'); await p.waitForTimeout(500);
      upg = await p.$$eval('#app-mn .ac-pag', b => b.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
      ok('P5 UV (A3): „›” de sus duce la pagina 2 (primul rand 11), jos la fel', [/ 2\//.test(upg[0]), upg[0] === upg[1], await p.evaluate(() => document.querySelector('#ac-tbl table.dt tbody tr').cells[0].innerText.trim())], [true, true, '11']);
      await p.evaluate(() => { AC_PAGE_SIZE = 50; _autoPage = 0; render(); }); await p.waitForTimeout(400);
      // nota P3: „All” la Public health (eticheta campului spune deja ce e), in fila probelor microbiologice
      await goAuto(p, 'micro', 'prezentare'); await view(p, 'lst');
      ok('P3: filtrul Public health are optiunea „' + (E ? 'All' : 'Toate') + '”, fara paranteza', await p.evaluate(() => { const s = [...document.querySelectorAll('#app-mn .ac-filters select')].find(x => [...x.options].some(o => o.value === 'yes')); return s ? s.options[0].text : null; }), E ? 'All' : 'Toate');
    }

    // ── P4 (editia EU): testele de proteine pe schelet; setarea „atentie” cu ambele valori (doar in trecerea EN) ──
    {
      const protSnap = async () => {
        await goAuto(p, 'prot');
        const st = await p.evaluate(async () => { const l = (await ga('atp')).filter(r => r.year === 2026); const s = atpStats(l, 'protein'); return { n: s.n, pct: s.pct, conf: s.conf, nc: s.nc, caution: s.caution, rec: _atpRecKeys(l.filter(r => atpTestType(r) === 'protein')).size }; });
        const cards = await figs(p), txt = await story(p);
        const mxNc = await p.evaluate(() => [...document.querySelectorAll('#app-mn .ac-matrix td.ac-cell-yl, #app-mn .ac-matrix td.ac-cell-rd')].length);
        await view(p, 'lst');
        const caut = await p.evaluate(() => [...document.querySelectorAll('#ac-tbl table.dt tbody tr')].filter(t => /Trace \(borderline\)|atentie/.test(t.cells[7].innerText)).map(t => t.cells[8].innerText.trim()));
        await view(p, 'sit');
        return { st, cards, txt, mxNc, caut };
      };
      const s1 = await protSnap();
      ok('P4 proteine: patru cifre, cu lista cele care nu sunt 0 (1.4)', s1.cards.map(c => c.btn), s1.cards.map(c => c.b !== '0'));
      ok('P4 proteine: cifrele povestii = atpStats pe anul intreg: teste, %, NC, „din care N cu atentie” in fraza, NC recurente',
        [+s1.cards[1].b, num(s1.cards[0].b), +s1.cards[2].b, (s1.txt.match(/(?:of which|din care) (\d+)/) || [])[1], +s1.cards[3].b],
        [s1.st.n, s1.st.pct, s1.st.nc, s1.st.caution ? String(s1.st.caution) : undefined, s1.st.rec]);
      await figClick(p, 2);
      const ncR = await p.evaluate(() => [...document.querySelectorAll('#ac-tbl table.dt tbody tr')].map(r => r.cells[8].innerText.trim()));
      ok('P4 proteine: cifra „neconforme” deschide Lista pe neconforme (cate sunt, toate cu insigna NC)', [ncR.length, ncR.every(x => /^NC/.test(x))], [s1.st.nc, true]);
      await figClick(p, 1);
      const tblFits = await p.evaluate(() => { const b = document.querySelector('#ac-tbl > div[style*=overflow], #ac-tbl > div.acs-scroll'); return !!b && b.scrollWidth <= b.clientWidth + 2; });
      await view(p, 'sit');
      ok('P4 proteine (A5): matricea sectie × tip de proba incape; tabelul incape la 1366 px', [await p.evaluate(() => { const m = document.querySelector('#app-mn .ac-matrix'); return !!m && m.scrollWidth <= m.clientWidth + 2; }), tblFits], [true, true]);
      await p.evaluate(() => { const c = document.querySelector('#app-mn .ac-matrix td.ac-cell-c'); if (c) c.scrollIntoView({ block: 'center' }); });
      const want = await p.evaluate(() => { const c = document.querySelector('#app-mn .ac-matrix td.ac-cell-c'); const m = c.getAttribute('onclick').match(/_atpCellFilter\("([^"]*)","([^"]*)"\)/); return { pt: rProbe(m[1]), sec: rSec(m[2]), n: +c.innerText.replace(/\D/g, '') }; });
      await p.click('#app-mn .ac-matrix td.ac-cell-c >> nth=0'); await p.waitForTimeout(700);
      const got = await p.evaluate(() => { const rs = [...document.querySelectorAll('#ac-tbl table.dt tbody tr')]; return { chips: document.querySelectorAll('#app-mn .ac-chip').length, n: rs.length, same: rs.map(r => r.cells[4].innerText.trim() + '|' + r.cells[5].innerText.trim()) }; });
      ok('P4 proteine (D8): click pe celula — doua etichete, exact testele celulei, pe sectia si tipul ei', [got.chips, got.n, got.same.every(x => x === want.sec + '|' + want.pt)], [2, want.n, true]);
      await p.evaluate(() => _atpClr('all')); await p.waitForTimeout(400);
      ok('P4 proteine: coloanele „Kit” (lotul, citirea kitului) si „Details” (>= 180 px)', await p.evaluate(() => { const th = [...document.querySelectorAll('#ac-tbl th')]; const d = document.querySelector('#ac-tbl th.ac-det'); return [th[3].innerText.trim(), !!d && d.getBoundingClientRect().width >= 179]; }), ['KIT', true]);
      await p.evaluate(() => { AC_PAGE_SIZE = 3; _autoPage = 0; render(); }); await p.waitForTimeout(600);
      let pg = await p.$$eval('#app-mn .ac-pag', b => b.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
      await p.click('#app-mn .ac-pag >> nth=0 >> button >> nth=2'); await p.waitForTimeout(500);
      const pg2 = await p.$$eval('#app-mn .ac-pag', b => b.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
      ok('P4 proteine: paginarea sus = jos; „›” de sus duce la pagina 2 (primul rand 4)', [pg.length, pg[0] === pg[1], / 2\//.test(pg2[0]), pg2[0] === pg2[1], await p.evaluate(() => document.querySelector('#ac-tbl table.dt tbody tr').cells[0].innerText.trim())], [2, true, true, true, '4']);
      await p.evaluate(() => { AC_PAGE_SIZE = 50; _autoPage = 0; render(); }); await p.waitForTimeout(400);
      if (E) {
        // setarea „atentie” (Configurare → Suprafete ATP/UV, bifa #cfg-prot-nc): implicit neconform; debifata = conform cu avertisment
        const setNc = async () => { await p.evaluate(async () => { _cfgTab = 'dateintro'; nav('config') }); await p.waitForTimeout(900); await p.evaluate(() => document.getElementById('cfg-prot-nc').click()); await p.waitForTimeout(700); };
        ok('P4 setarea „atentie” implicita: neconform; randurile cu atentie au insigna „NC !”', [await p.evaluate(() => atpCautionNc()), s1.caut.length > 0 && s1.caut.every(x => x === 'NC !')], [true, true]);
        await setNc();
        const s2 = await protSnap();
        ok('P4 setarea debifata: CFG.prot_attention_nc = false; atentie = „C !”; conformitatea si NC dupa atpStats (+' + s1.st.caution + ' conforme)',
          [await p.evaluate(() => CFG.prot_attention_nc), s2.caut.every(x => x === 'C !'), s2.st.conf, s2.st.nc, num(s2.cards[0].b)],
          [false, true, s1.st.conf + s1.st.caution, s1.st.nc - s1.st.caution, s2.st.pct]);
        // demo-ul EN are un singur test cu atentie, singur in celula lui: cu setarea debifata celula trece de la NC la conforma
        ok('P4 setarea debifata: matricea numara atentia la conforme (o celula NC mai putin), legenda o spune', [s1.mxNc - s2.mxNc, await p.evaluate(() => /compliant with a warning/.test(document.querySelector('#app-mn').innerText))], [1, true]);
        await figClick(p, 2);
        ok('P4 setarea debifata: cifra „neconforme” deschide ' + (s1.st.nc - s1.st.caution) + ' neconforme', await p.evaluate(() => document.querySelectorAll('#ac-tbl table.dt tbody tr').length), s1.st.nc - s1.st.caution);
        await setNc();
        ok('P4 setarea bifata la loc: CFG.prot_attention_nc = true', await p.evaluate(() => CFG.prot_attention_nc), true);
        await goAuto(p, 'micro', 'prezentare');
      }
    }

    // ── A13: locatia si observatiile unui test ATP / de proteine apar in tabel ──
    for (const [kind, sel] of [['atp', '#f-atp-surf'], ['protein', '#f-atp-ptype']]) {
      const REG = 'AC-' + kind + '-' + lang, LOC = 'LOC ' + kind + ' ' + lang, NOTE = 'NOTE ' + kind + ' ' + lang;
      await goAuto(p, kind === 'protein' ? 'prot' : 'atp');   // P3: in editia EU proteinele au fila lor
      await p.click('#app-mn .btn.bp[onclick^="editAtp("]'); await p.waitForSelector('#f-atp-type', { timeout: 5000 }); await p.waitForTimeout(200);
      await p.selectOption('#f-atp-type', kind); await p.waitForTimeout(200);
      await p.selectOption('#f-atp-sec', { index: 1 }); await p.selectOption(sel, { index: 1 }); await p.fill('#f-atp-reg', REG);
      if (kind === 'atp') await p.fill('#f-atp-rlu', '40'); else await p.selectOption('#f-atp-pres', 'clean');
      await p.fill('#f-atp-loc', LOC); await p.fill('#f-atp-notes', NOTE);
      await p.click('#mov .btn.bp[onclick^="saveAtp("]'); await p.waitForTimeout(800);
      const saved = await p.evaluate(g => ga('atp').then(l => { const r = l.find(x => x.reg_number === g); return r ? [r.location, r.notes] : null; }), REG);
      ok('A13 ' + kind + ': dialogul salveaza locatia si observatiile', saved, [LOC, NOTE]);
      await view(p, 'lst');
      const t = await rowText(p, REG);
      ok('A13 ' + kind + ': randul din tabel arata locatia si observatiile (0.38 P1)', [t.includes(LOC), t.includes(NOTE)], [true, true]);
    }
    // microbiologic: proba cu germen si detalii primeste observatiile pe un rand in plus (0.38 P1, A13 in toate familiile)
    {
      const REG = 'AC-micro-' + lang, DET = 'DET micro ' + lang, NOTE = 'NOTE micro ' + lang;
      await goAuto(p, 'micro', SAMPLES);
      await p.click('#app-mn .btn.bp[onclick="editAuto()"]'); await p.waitForSelector('#f-auto-tp', { timeout: 5000 }); await p.waitForTimeout(200);
      await p.fill('#f-auto-dt', '2026-10-01'); await p.dispatchEvent('#f-auto-dt', 'blur');
      await p.selectOption('#f-auto-tp', { index: 1 }); await p.selectOption('#f-auto-sec', { index: 1 }); await p.fill('#f-auto-reg', REG);
      await p.fill('#f-auto-det', DET); await p.fill('#f-auto-n', NOTE);
      await p.click('#mov .btn.bp[onclick^="saveAuto("]'); await p.waitForTimeout(900);
      const saved = await p.evaluate(g => ga('autocontrol').then(l => { const r = l.find(x => x.reg_number === g); return r ? [r.details, r.notes] : null; }), REG);
      ok('A13 micro: dialogul salveaza detaliile si observatiile', saved, [DET, NOTE]);
      await view(p, 'lst');
      ok('A13 micro: randul din tabel arata detaliile si observatiile (0.38 P1)', await rowText(p, REG).then(t => [t.includes(DET), t.includes(NOTE)]), [true, true]);
    }
    // UV: dialogul are doar observatii (fara locatie); coloana „Obs.” exista de azi
    {
      const NOTE = 'NOTE uv ' + lang;
      await goAuto(p, 'uv');
      await p.click('#app-mn .btn.bp[onclick="editUv()"]'); await p.waitForSelector('#f-uv-sec', { timeout: 5000 }); await p.waitForTimeout(200);
      await p.fill('#f-uv-date', '2026-10-01'); await p.selectOption('#f-uv-sec', { index: 1 }); await p.selectOption('#f-uv-surf', { index: 1 }); await p.fill('#f-uv-notes', NOTE);
      await p.click('#mov .btn.bp[onclick^="saveUv("]'); await p.waitForTimeout(800);
      await view(p, 'lst');
      ok('UV: observatiile unei verificari noi apar in tabel', (await rowText(p, NOTE)).includes(NOTE), true);
    }

    // ── P6 (editia EU): pagina principala — titlul, cardurile familiilor (= cardurile modulelor), click pe card / celula, perioada si
    //    structurile pastrate in module (D3), uneltele (Planificare, Harta de risc, Word), o familie fara date ──
    {
      const FAMS = ['micro', 'atp', 'prot', 'uv'];
      await p.evaluate(() => { A.year = 2026; _autoQ = 'all'; _autoChartGrp = 'all'; nav('autocontrol'); }); await p.waitForTimeout(800);
      ok('P6 titlul paginii „' + (E ? 'Quality Control' : 'Autocontrol') + '”; Probe P5: fara subtitlu pe Prezentare, povestea in locul cardurilor', await p.evaluate(() => [document.getElementById('pt').innerText.trim(), !!document.querySelector('#app-mn .ac-sub'), !!document.querySelector('#app-mn .ac-st .ac-st-txt h3'), document.querySelectorAll('#app-mn .kg > button.kc').length]), [E ? 'Quality Control' : 'Autocontrol', false, true, 0]);
      ok('P6 intrarea din meniu = pagina principala: patru cifre de familie in poveste, matricea cu o coloana pe familie', await p.evaluate(() => [_autoType, document.querySelectorAll('#app-mn .ac-st-big > button.ac-st-f').length, document.querySelectorAll('#app-mn .ac-home-mx thead th').length]), ['home', 4, 5]);
      const hub = await p.evaluate(() => [...document.querySelectorAll('#app-mn .ac-st-big > button.ac-st-f')].map(c => ({ on: c.getAttribute('onclick'), kv: c.querySelector('b').innerText.trim(), n: c.querySelector('i').innerText.trim().split(' ')[0] })));
      ok('P6 cifrele povestii, in ordinea familiilor, isi deschid lista (1.4), cu legatura spre fila lor', hub.map(h => h.on), FAMS.map(() => 'cfOpen(this)'));
      const mod = [];
      for (const k of FAMS) {
        await p.click(`#app-mn .ac-st-big > button.ac-st-f >> nth=${FAMS.indexOf(k)}`); await p.click('.cf-f a'); await p.waitForTimeout(800);
        const fg = await figs(p);   // Probe P3: povestea in locul cardurilor (0 procentul, 1 cate); procentul comparat ca numar (povestea scrie 80%, cardul 80.0%)
        mod.push(await p.evaluate(() => _autoType) + ' ' + num(fg[0].b.replace('%', '')) + ' ' + fg[1].b);
        await p.click(`#app-mn [onclick="_acFamTab('home')"]`); await p.waitForTimeout(700);
      }
      ok('P6 click pe cifra -> fila familiei; conformitatea si numarul de teste = cifrele povestii din modul', mod, hub.map((h, i) => FAMS[i] + ' ' + num(h.kv.replace('%', '')) + ' ' + (h.kv === '—' ? '0' : h.n)));
      // perioada (D3)
      // 1.2: perioada de pe pagina principala e un rand de pastile (in modul ramane lista)
      await p.click(`#app-mn .ac-home-row [onclick="setAutoQ('2')"]`); await p.waitForTimeout(700);
      await p.click(`#app-mn [onclick="_acFamTab('atp')"]`); await p.waitForTimeout(700);
      const per1 = await p.evaluate(() => document.querySelector('#app-mn .ac-f-row select').value);
      await p.click(`#app-mn [onclick="_acFamTab('home')"]`); await p.waitForTimeout(700);
      ok('P6 perioada aleasa pe pagina principala ramane in modul si la intoarcere (D3)', [per1, await p.evaluate(() => ((document.querySelector('#app-mn .ac-home-row .tab.act') || { getAttribute: () => '' }).getAttribute('onclick').match(/'(\w+)'/) || [])[1])], ['2', '2']);
      // structurile (D3)
      await p.selectOption('#app-mn .ac-home-row #ac-grp', 'ambul'); await p.waitForTimeout(700);
      const hubG = await p.evaluate(() => document.querySelectorAll('#app-mn .ac-home-mx tr.ac-mx-grp').length);
      await p.click(`#app-mn [onclick="_acFamTab('micro')"]`); await p.waitForTimeout(800);
      const st = await p.evaluate(() => [document.querySelectorAll('#app-mn .ac-f-row select')[1].value, document.querySelectorAll('#app-mn .ac-matrix tr.ac-mx-grp').length,
        String(CFG.sections.filter(s => secGroupOf(s) === 'ambul').length), String([...document.querySelectorAll('#app-mn .ac-matrix tbody tr')].filter(r => !r.classList.contains('ac-mx-grp')).length)]);
      ok('P6 structurile alese raman in modul: aceeasi lista, matricea doar cu grupa aleasa si cu sectiile ei (D3; Probe P3: acoperirea e in poveste)', [hubG, st[0], st[1], st[3]], [1, 'ambul', 1, st[2]]);
      await p.evaluate(() => { _autoQ = 'all'; _autoChartGrp = 'all'; nav('autocontrol'); }); await p.waitForTimeout(800);
      // celula -> modul filtrat pe sectie
      const cl = await p.evaluate(() => { const td = [...document.querySelectorAll('#app-mn .ac-home-mx td[onclick]')].find(t => /"atp"/.test(t.getAttribute('onclick')) && !t.classList.contains('ac-cell-gr'));
        return td ? { oc: td.getAttribute('onclick'), sec: td.parentNode.cells[0].innerText.trim() } : null; });
      if (cl) {
        await p.evaluate(oc => [...document.querySelectorAll('#app-mn td[onclick]')].find(t => t.getAttribute('onclick') === oc).click(), cl.oc); await p.waitForTimeout(900);
        const cr = await p.evaluate(() => ({ t: _autoType, chips: [...document.querySelectorAll('#app-mn .ac-chip')].map(c => c.innerText.trim()),
          rows: [...document.querySelectorAll('#ac-tbl table.dt tbody tr')].map(r => r.cells[3] ? r.cells[3].innerText.trim() : ''), top: Math.round(document.getElementById('ac-tbl').getBoundingClientRect().top) }));
        ok('P6 click pe o celula -> fila familiei filtrata pe sectie (o eticheta, toate randurile din sectie), tabelul in vedere',
          [cr.t, cr.chips.length, (cr.chips[0] || '').includes(cl.sec), cr.rows.length > 0 && cr.rows.every(r => r === cl.sec), cr.top >= -5 && cr.top < 900], ['atp', 1, true, true, true]);
      } else ok('P6 matricea pe familii are o celula ATP testata', false, true);
      // uneltele
      await p.evaluate(() => nav('autocontrol')); await p.waitForTimeout(700);
      const word = await p.evaluate(() => !!document.querySelector('#app-mn .ac-home-row .btn.bw[onclick^="genWord(genAnalizaAutoWord,"]'));
      // 1.2: Planificarea si Harta de risc sunt file (in bara principala), nu butoane in randul paginii principale
      await p.click(`#app-mn .tb-main [onclick="setAutoTab('planificare')"]`); await p.waitForTimeout(800);
      const pl = await p.evaluate(() => [_autoType + '/' + _autoTab, !!document.querySelector('#app-mn [onclick="saveAutoPlanning()"]'), document.querySelectorAll('#app-mn .ac-home-row select').length + document.querySelectorAll('#app-mn .ac-home-row .tb-pill').length]);
      await p.click(`#app-mn [onclick="_acFamTab('home')"]`); await p.waitForTimeout(700);
      await p.click(`#app-mn .tb-main [onclick="setAutoTab('risc')"]`); await p.waitForTimeout(800);
      const rk = await p.evaluate(() => [_autoType + '/' + _autoTab, !!document.querySelector('#app-mn [onclick="editRiskPoint()"]')]);
      ok('P6 uneltele: Word (Analiza Autocontrol) pe pagina principala; Planificarea (cu perioada si structurile) si Harta de risc ca file (1.2)', [word, pl, rk], [true, ['home/planificare', true, 2], ['home/risc', true]]);
      // un an fara date: cardurile „—”, neutre, duc la prima inregistrare
      await p.evaluate(() => { A.year = 2024; nav('autocontrol'); }); await p.waitForTimeout(800);
      const em = await p.evaluate(() => [...document.querySelectorAll('#app-mn .ac-st-big > button.ac-st-f')].map(c => c.getAttribute('onclick') + '|' + c.querySelector('b').innerText.trim() + '|' + /ac-st-f-(ok|wn|al)/.test(c.className)));
      ok('P6 an fara date: patru cifre „—”, neutre, cu actiunea primei inregistrari (regula 0.34)', em, FAMS.map(k => `_acHomeFirst('${k}')|—|false`));
      await p.click(`#app-mn button.ac-st-f[onclick="_acHomeFirst('micro')"]`); await p.waitForSelector('#f-auto-sec', { timeout: 5000 }); await p.waitForTimeout(200);
      ok('P6 cifra goala -> fila familiei si dialogul primei inregistrari', await p.evaluate(() => [_autoType, document.getElementById('mov').classList.contains('sh')]), ['micro', true]);
      await p.evaluate(() => { closeM(); A.year = 2026; }); await p.waitForTimeout(300);
      // P8: randurile ATP / proteine / UV de pe dashboard deschid fila familiei (dashboard 14.12.2026: randurile din „Perioada aceasta” au iesit;
      // 1.3: numele din tabelul „Situatiei”)
      const go = [];
      for (const k of ['atp', 'prot', 'uv']) {
        await p.evaluate(() => { CFG.dash_view = 'situatia'; nav('dashboard') }); await p.waitForTimeout(1200);
        const ok1 = await p.evaluate(k => { const a = document.querySelector('#app-mn .sit-tb tr[data-k="' + k + '"] a'); if (!a) return false; a.click(); return true; }, k);
        await p.waitForTimeout(1000);
        go.push(ok1 ? await p.evaluate(() => A.page + '/' + _autoType + '/' + !!document.querySelector('#app-mn .ac-st')) : 'lipsa');
      }
      ok('P8 dashboard („Situatia”): numele ATP / proteine / UV din tabel -> fila familiei (nu pagina principala)', go, ['autocontrol/atp/true', 'autocontrol/prot/true', 'autocontrol/uv/true']);
    }

    // ── A11: o suprafata UV stearsa din configurare, in modul englez; la P5 regula CPIAAM 14.21 (_cfgItemName): un id disparut (forma
    //    prefix_cod, ca id-urile reale) = eticheta orfana; o inregistrare veche cu NUMELE unei suprafete configurate = numele din configurare;
    //    un nume vechi necunoscut ramane cum e scris. (Pana la P5 id-ul de test era „uvs_gone_p0”, care nu are forma unui id.) ──
    if (E) {
      await p.evaluate(async () => { const s0 = CFG.sections[0].id, nm = (CFG.uv_surface_types[0] || {}).name || '';
        await pt('uvcheck', { year: 2026, date: '2026-10-02', section: s0, surface: 'uvs_0123456789abcdef', result: 'pass', notes: 'A11 probe' });
        await pt('uvcheck', { year: 2026, date: '2026-10-02', section: s0, surface: nm.toUpperCase(), result: 'pass', notes: 'A11 oldname' });
        await pt('uvcheck', { year: 2026, date: '2026-10-02', section: s0, surface: 'Masa veche 2024', result: 'pass', notes: 'A11 unknown' }); });
      await goAuto(p, 'uv'); await view(p, 'lst');
      const t = await rowText(p, 'A11 probe');
      ok('A11 suprafata UV stearsa: eticheta orfana, fara id-ul brut si fara „(dezactivat)” (0.38 P1, P5)', [/uvs_0123456789abcdef/.test(t), /dezactivat/.test(t), t.includes(await p.evaluate(() => _orphanLabel()))], [false, false, true]);
      const nm0 = await p.evaluate(() => (CFG.uv_surface_types[0] || {}).name || '');
      ok('P5 (regula 14.21): o inregistrare veche cu numele unei suprafete (alte majuscule) arata numele din configurare; un nume vechi necunoscut ramane',
        [(await rowText(p, 'A11 oldname')).includes(nm0), (await rowText(p, 'A11 unknown')).includes('Masa veche 2024')], [true, true]);
    }
  }
  console.log('\n' + (fail ? 'FAIL: ' + fail : 'OK') + ' · PEND: ' + pend + ' · erori de pagina: ' + A.errors.length + (A.errors.length ? ' — ' + A.errors.slice(0, 3).join(' | ') : ''));
  await A.close();
  process.exit(fail || A.errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
