// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// esc_probe.js (1.3) — textul din date se afiseaza ca text, pe toate paginile: niciun camp salvat nu ajunge in pagina ca marcaj HTML.
// Cum: pentru fiecare camp al fiecarui store (si al configurarii) se face o copie a unei inregistrari demo in care doar acel camp poarta un semn de
// control (un element inofensiv, numit dupa numarul campului). Apoi se deschid paginile, filele lor si dialogurile de editare ale copiilor; daca
// semnul apare in DOM ca element sau ca atribut, ori un handler inline nu mai e JavaScript valid, campul nu a trecut prin esc() / _jsArg().
// Copiile sunt impartite in loturi (o lista lunga e paginata); --batch i/n ruleaza doar loturile lui i (rulare in paralel).
// Uz: node dev-tools/eu-tools/esc_probe.js <dist> <port> [--batch 0/3] [--lang ro] [--json out] [--only pagini|dialoguri|registru|alte] [--profil] [--demo demo_data_en.json]
// --profil: cu profilul Romaniei ales, in care fiecare text al profilului poarta semnul (un profil e tot un fisier primit)   (iesire 1 daca gaseste ceva)
'use strict';
const fs = require('fs'), path = require('path'), boot = require('./sync2/boot.js');
const { REG } = require('./dlg_registry.js'), { HELPERS } = require('./dlg_geo.js');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [dist, port] = args;
if (!dist || !port) { console.error('Uz: node esc_probe.js <dist> <port> [--batch i/n] [--lang ro|en] [--json out] [--only pagini|dialoguri|registru|alte]'); process.exit(2); }
const [BI, BN] = opt('--batch', '0/1').split('/').map(Number), LANG = opt('--lang', 'ro'), ONLY = opt('--only', ''), PER = 24, PROF = args.includes('--profil');
// campurile care nu se modifica: fara ele inregistrarea nu mai apare nicaieri (nu poarta text in pagina)
const SKIP = /(^|\.)(year|month|quarter|kind|_deleted)$/;
const CFG_SKIP = /^(id|lang|theme|theme_menu|dark_mode|dash_\w+|setup_complete|_\w+|country_profile)(\.|$)/;
// functia de editare a fiecarui store; iaam: toti pasii
const EDIT = { iaam: 'for(var s=0;s<10;s++){await editIAAM(ID,s);if(!s)iaamNavTo(0);await W();scan("editIAAM "+s)}', autocontrol: 'await editAuto(ID)', biocide: 'await editBio(ID)', documents: 'await editDoc(ID)',
  deadlines: 'await editDeadline(ID)', events: 'await editCalEvent(ID)', trainings: 'await editTraining(ID)', atp: 'await editAtp(ID)', uvcheck: 'await editUv(ID)', atb_consum: 'await editConsumATB(ID)', pps: 'await editPPS(ID)',
  outbreaks: 'await editFocar(ID)', atb_approvals: 'await editAtbApproval(ID)', icd_cases: 'await editICD(ID)', aes_events: 'await editAES(ID)', audits: 'nav("audituri");await _editExistingAudit(ID);await W(150);scan("audit");_backToList()',
  ipc_registry: 'var r=(await ga("ipc_registry")).find(function(x){return x.id===ID});if(r&&r.kind==="report")await editIpcReport(ID);else if(r&&r.kind==="sanct")await editSanct(ID);else if(r)await editRiskPoint(ID)' };
// ce nu are demo-ul: setari si campuri optionale, ca sa fie si ele probate
const SEED_CFG = { iaam_custom_cats: [{ id: 'cc1', name: 'Categorie' }], custom_antibiotics: [{ n: 'Substanta', a: 'J01ZZ01', g: 'Grup', aw: 'X', ddd: 2 }], audit_prof_categories: ['Medic', 'Asistent'],
  waste_recipients: [{ id: 'wr1', name: 'Recipient', category: 'periculos', container_type: 'sac', color: 'galben', waste_codes: ['18 01 03*'], capacity_kg: 5, capacity_L: 60, cost_lei: 3 }],
  lab_profiles: [{ id: 'lp1', nume: 'Profil', format: 'csv', col: { germen: 1, atb: 2 } }], lab_sample_types: [{ id: 'ls1', name: 'Proba' }, 'Proba text'], prot_kit_scale: { name: 'Kit', steps: [{ label: 'a', state: 'curat' }, { label: 'b', state: 'prezent' }] },
  sync_log: [{ time: '2026-12-01T10:00:00.000Z', report: { added: 1, updated: 2, deleted: 3, kept: 4, byUser: { 'Un nume': { added: 1, updated: 2, deleted: 1 } } } }], atb_aliases: { 'Alt nume': 'J01CR02' }, germ_aliases: { 'Alt germen': 'ESCCOL' },
  ai_model: 'model', ai_endpoint: 'https://exemplu.invalid/', att_dir_name: 'Dosar', file_location: 'Loc', sync_file_name: 'fisier.json', currency: 'EUR', dateFormat: 'dd.mm.yyyy', foc_min_cazuri: 3, backup_interval_days: 7, last_backup: '2026-12-01T10:00:00.000Z',
  biocide_guide_po: 'PO 1', biocide_guide_notes: 'Nota', cpiaam_coordinator: 'Un nume', om_zile_lunare: { 1: 100 }, stats_lunare: { 1: 100 }, atp_surfaces: ['Masa'], infection_types: ['Tip'], origins: { spital: 'Spital' } };
const FILE = { name: 'act.pdf', filename: 'act.pdf', size: 10, on_disk: true, data: 'data:application/pdf;base64,AA==' };
const SEED_REC = { lab_isolates: { patient_dob: '1960-01-02', patient_sex: 'F' }, ipc_registry: { freq_code: 'zilnic', pdr_confirmat: true }, biocide: { attachments: { aviz: [FILE], sds: [FILE] } }, documents: { file_name: 'act.pdf', file_type: 'application/pdf', file_meta: FILE },
  atb_consum: { formulation: 'lipozomala' }, atp: { kit_reading: '++' }, audits: { matrix: { a: { b: 90 } }, overrides: { a: 80 }, feedback: [{ section: 's', issue: 'i', action: 'a', deadline: '2026-12-01', responsible: 'r' }] }, iaam: { _modifiedBy: 'Un nume' } };
const inPage = `
window.XQ=window.XQ||{paths:[],hits:{},errs:{}};
window.W=function(ms){return new Promise(function(r){setTimeout(r,ms||60)})};
window.xqMark=function(v,path){var i=XQ.paths.indexOf(path);if(i<0)i=XQ.paths.push(path)-1;return String(v==null?'':v)+"'\\"></textarea></option></select><xq-"+i+">"};
window.xqLeaves=function(o,p,out){if(Array.isArray(o)){o.forEach(function(x,i){xqLeaves(x,p.concat(i),out)})}else if(o&&typeof o==='object'){for(var k in o)xqLeaves(o[k],p.concat(k),out)}else if(o!==null&&o!==undefined&&typeof o!=='boolean')out.push(p);return out};
window.xqName=function(p){return p.map(function(k){return typeof k==='number'?'[]':String(k).replace(/\\d+/g,'#')}).join('.').replace(/\\.\\[\\]/g,'[]')};
window.xqGet=function(o,p){return p.reduce(function(a,k){return a[k]},o)};
window.xqSet=function(o,p,v){var a=xqGet(o,p.slice(0,-1));a[p[p.length-1]]=v};
window.scan=function(where){
  var hit=function(i,how,e){var par=e.parentElement,d=[];for(var q=e.tagName.indexOf('XQ-')===0?par:e;q&&d.length<3;q=q.parentElement)d.push(q.tagName.toLowerCase()+(q.id?'#'+q.id:'')+(typeof q.className==='string'&&q.className?'.'+q.className.trim().split(/\\s+/)[0]:''));
    var k=(XQ.paths[i]||'?')+' | '+d.join(' ').replace(/#[^ ]*/g,'');(XQ.hits[k]=XQ.hits[k]||{how:how,at:d.slice().reverse().join(' '),where:where,html:(par||e).outerHTML.slice(0,200)})};
  // esc() pus de doua ori: textul ar arata „&lt;” in loc de „<”
  if(/&lt;xq-\\d|&amp;lt;|&quot;&gt;/.test(document.body.textContent)){var w=document.createTreeWalker(document.body,4),t;while(t=w.nextNode()){var m2=/&lt;xq-(\\d+)/.exec(t.data);if(m2&&t.parentElement.tagName!=='SCRIPT')hit(+m2[1],'esc() de doua ori',t.parentElement)}}
  document.querySelectorAll('body *').forEach(function(e){
    var m=/^XQ-(\\d+)/.exec(e.tagName);if(m)hit(+m[1],'element',e);
    for(var j=0;j<e.attributes.length;j++){var a=e.attributes[j];if((m=/xq-(\\d+)/.exec(a.name)))hit(+m[1],'atribut',e);
      if(/^on/.test(a.name)&&(m=/xq-(\\d+)/.exec(a.value))){try{new Function(a.value)}catch(x){hit(+m[1],'handler '+a.name,e)}}}});
};
window.xqErr=function(w,e){var k=String(e&&e.message||e).slice(0,140);(XQ.errs[k]=XQ.errs[k]||[]).push(w)};
`;
(async () => {
  const A = await boot(path.resolve(dist), port, path.join(__dirname, '..', opt('--demo', 'demo_data.json'))), p = A.p;
  const setup = async b => p.evaluate(async ([b, per, skip, cskip, full, SR]) => {
    const SK = new RegExp(skip), CS = new RegExp(cskip), d = await odb();
    if (!window.__xq0) { window.__xq0 = {}; for (const s of ST) if (s !== 'config') window.__xq0[s] = await ga(s); window.__xqC = JSON.stringify(CFG); }
    const n = {}; let more = false; XQ.recs = {};
    for (const s of Object.keys(window.__xq0)) {
      const all = window.__xq0[s].slice().sort((a, b) => (b.year === 2026) - (a.year === 2026)), seen = new Map();
      if (SR[s] && all[0]) all[0] = Object.assign({}, SR[s], all[0]);
      for (const r of all) for (const q of xqLeaves(r, [], [])) { const nm = xqName(q); if (!SK.test(nm) && !seen.has(r.kind ? r.kind + ':' + nm : nm)) seen.set(r.kind ? r.kind + ':' + nm : nm, [r, q]); }
      const L = [...seen].slice(b * per, (b + 1) * per); if (seen.size > (b + 1) * per) more = true;
      const put = full ? all.slice() : all.slice(0, s === 'hospital_activity' ? 2 : 3); XQ.recs[s] = [];
      L.forEach(([nm, [r, q]], i) => { const c = JSON.parse(JSON.stringify(r)); if (s !== 'hospital_activity') c.id = 'xq_' + b + '_' + i; xqSet(c, q, xqMark(xqGet(c, q), s + ':' + nm)); XQ.recs[s].push(c.id); if (s === 'hospital_activity') put.splice(0, 0, c); else put.push(c); });
      await new Promise(ok => { const t = d.transaction(s, 'readwrite'), o = t.objectStore(s); o.clear(); put.forEach(x => { try { o.put(x) } catch (e) { xqErr('put ' + s, e) } }); t.oncomplete = ok; t.onerror = ok; });
      n[s] = L.length;
    }
    d.close();
    // configurarea: textele libere pe loc (numele apar prin rSec, rProbe ...), id-urile si cheile pe copii ale primului element
    const c = JSON.parse(window.__xqC);
    for (const k of Object.keys(c)) { if (CS.test(k)) continue;
      const add = [];
      for (const q of xqLeaves(c[k], [k], [])) { const nm = xqName(q), v = xqGet(c, q), last = String(q[q.length - 1]);
        if (/(^|_)(id|type|role|kind|color|level|unit|atc|audit_type|source_module|key)$/.test(last) || typeof v === 'number' || (typeof q[q.length - 1] === 'number' && /applicable_probes/.test(nm))) { if (Array.isArray(c[k]) && !add.some(a => a[0] === nm)) add.push([nm, q]); else if (!Array.isArray(c[k])) xqSet(c, q, xqMark(v, 'config:' + nm)); }
        else xqSet(c, q, xqMark(v, 'config:' + nm)); }
      const src = JSON.parse(window.__xqC); add.forEach(([nm, q]) => { const e = JSON.parse(JSON.stringify(src[k][q[1]])); const w = { x: e }, r = ['x'].concat(q.slice(2)); if (e && typeof e === 'object') { if (e.id && q[2] !== 'id') e.id = 'xqc_' + add.length + '_' + c[k].length; xqSet(w, r, xqMark(xqGet(w, r), 'config:' + nm)); c[k].push(w.x); } });
    }
    for (const k of Object.keys(CFG)) delete CFG[k]; Object.assign(CFG, c);
    return [more, n];
  }, [b, PER, SKIP.source, CFG_SKIP.source, ONLY === 'registru', SEED_REC]);
  await p.evaluate(inPage); await p.evaluate(HELPERS); await p.evaluate(s => { for (const k in s) if (CFG[k] == null || (Array.isArray(CFG[k]) && !CFG[k].length)) CFG[k] = s[k]; }, SEED_CFG); await p.evaluate(l => { CFG.lang = l; A.year = 2026; updateMO(); _cfgRefresh(); updateLangUI(); window._syncDebounce = function () {}; }, LANG);
  const pages = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-p]')].map(e => e.dataset.p))].concat(['securitate']));
  p.setDefaultTimeout(20000);
  const E = async (w, f, a) => { try { return await Promise.race([p.evaluate(f, a), new Promise((_, no) => setTimeout(() => no(new Error('timp')), 15000))]); } catch (e) { await p.evaluate(([w, m]) => xqErr(w, m), [w, e.message.replace(/^page.evaluate: /, '').split('\n')[0]]).catch(() => {}); } };
  for (let b = 0, more = true; more; b++) {
    const r = await setup(b); more = r[0]; if (b % BN !== BI) continue;
    if (PROF) { more = false; await E('profil', async RO => { const Q = JSON.parse(JSON.stringify(RO)), txt = /^(str|text|strlist)$/;
      for (const g of PROFILE_SCHEMA) for (const f of g.fields) { const v = Q[f.key]; if (txt.test(f.type)) Q[f.key] = f.type === 'strlist' ? (v || ['x']).map(x => xqMark(x, 'profil:' + f.key)) : xqMark(v || 'x', 'profil:' + f.key);
        else if (f.type === 'list') Q[f.key] = (v || []).map(o => { const n = Object.assign({}, o); f.item.forEach(i => { if (txt.test(i.type)) n[i.key] = xqMark(o[i.key] || 'x', 'profil:' + f.key + '[].' + i.key); }); return n; }); }
      window.__withRO = window.__noRO = function () {}; CFG.country_profile = Q; _cfgRefresh(); }, JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'profiles', 'RO.json'), 'utf8')).profile); }
    if (!ONLY || ONLY === 'pagini') for (const pg of pages) {
      await E(pg, async pg => { nav(pg); await render(); await W(250); document.querySelectorAll('#pc details').forEach(d => d.open = true); scan(pg) }, pg);
      const tabs = await p.evaluate(() => [...new Set([...document.querySelectorAll('#pc [onclick]')].map(e => e.getAttribute('onclick')).filter(o => /tab|Tab|View|view|dashOrder|Expand|toggle|setAutoPage|Page\(|Pag\(/.test(o) && !/del|Del|sterg|gen[A-Z]|export|Export|import|Import|save|Save|reset|Reset|wipe|Wipe|print|toggleWidget/.test(o)))].slice(0, 30)).catch(() => []);
      for (const oc of tabs) await E(pg + ' > ' + oc.slice(0, 50), async ([pg, oc]) => { nav(pg); await render(); await W(60); const el = [...document.querySelectorAll('#pc [onclick]')].find(e => e.getAttribute('onclick') === oc); if (!el) return; el.click(); await W(160); scan(pg + ' > ' + oc.slice(0, 50));
        const v = document.querySelector('#pc [onclick="_acViewTab(\'lst\')"]'); if (v) { v.click(); await W(160); scan(pg + ' > ' + oc.slice(0, 40) + ' > lista'); _acViewTab('sit') } closeM(); }, [pg, oc]);
    }
    if (!ONLY || ONLY === 'dialoguri') for (const s of Object.keys(EDIT)) for (const id of await p.evaluate(s => XQ.recs[s] || [], s))
      await E('dialog ' + s, async ([s, id, js]) => { await (0, eval)('(async function(ID){' + js + ';await W();scan("dialog ' + s + '")})')(id); closeM(); }, [s, id, EDIT[s]]);
    if (b === BI && (!ONLY || ONLY === 'registru')) for (const e of REG) for (const [sn, js] of e.states) {
      if (e.page) await E(e.page, async pg => { nav(pg); await W(500); }, e.page);
      await E('registru ' + e.fn, async ([js, w]) => { await (0, eval)('(async()=>{' + js + '})()'); await W(200); scan(w); }, [js, 'registru ' + e.fn + ' > ' + sn]);
      await E('inchidere ' + e.fn, async c => { await (0, eval)('(async()=>{' + c + '})()').catch(() => {}); try { __restore() } catch (x) {} try { hideGen() } catch (x) {} closeM(); }, e.close || 'closeM()');
    }
    if (b === BI && (!ONLY || ONLY === 'alte')) {
      // fisierele importate: pe rand, fiecare coloana (-1 = antetul) a fisierelor sintetice din dlg_registry.js poarta semnul
      await p.evaluate(() => { const F0 = window.File; XQ.seen = {}; window.File = function (parts, name, o) { let x = parts[0]; if (typeof x === 'string' && /\.(csv|html?)$/i.test(name)) { xqMark('', 'import:' + name + ' coloana ' + XQ.col); const m = '<xq-' + XQ.paths.indexOf('import:' + name + ' coloana ' + XQ.col) + '>';
        x = /<td/i.test(x) ? x.replace(/<\/td>/gi, m.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</td>') : x.split('\n').map((l, i) => l && (XQ.col < 0) === (i === 0) ? l.split(';').map((c, j) => XQ.col < 0 || j === XQ.col ? c + m : c).join(';') : l).join('\n'); } return new F0([x], name, o); }; });
      for (const e of REG) for (const [sn, js] of e.states) if (/CSV|__file\(/.test(js + sn) && /import|Import|csv/i.test(js)) for (let c = -1; c < 8; c++) {
        await p.evaluate(c => { XQ.col = c; }, c); if (e.page) await E(e.page, async pg => { nav(pg); await W(300); }, e.page);
        await E('import ' + e.fn, async ([js, w]) => { await (0, eval)('(async()=>{' + js + '})()'); await W(200); scan(w); XQ.seen[w] = (document.getElementById('mdc').textContent.match(/<xq-/g) || []).length; }, [js, 'import ' + e.fn + ' > ' + sn + ' > coloana ' + c]);
        await E('inchidere ' + e.fn, async c => { await (0, eval)('(async()=>{' + c + '})()').catch(() => {}); try { __restore() } catch (x) {} closeM(); }, e.close || 'closeM()');
      }
      // paginile tiparibile (fereastra noua) se citesc fara sa se deschida; notificarile, istoricul si cautarea
      await E('tiparibile', async () => { const box = document.createElement('div'); box.id = 'xq-print'; document.body.appendChild(box); const w0 = window.open;
        window.open = () => ({ document: { write(h) { box.innerHTML = h; }, close() {}, querySelector: () => null, querySelectorAll: () => [] }, focus() {}, print() {}, addEventListener() {} });
        const go = async (w, f) => { try { await f(); await W(300); } catch (e) { xqErr(w, e); } scan(w); box.innerHTML = ''; closeM(); };
        for (const s of CFG.sections) await go('fisa sectiei', async () => { const D = await fisaSecData(s.id || s, A.year); if (D) box.innerHTML = fisaSecHTML(D, CFG.lang === 'en', '1.1.2026'); });
        await go('indicatori pentru site', () => exportIndicatoriSite()); await go('ghidul de biocide', () => { box.innerHTML = genGhidBiocideHTML({ selected: Object.fromEntries(Object.keys(BIO_USAGE_TEMPLATES).map(k => [k, true])), incRisk: true, incLegend: true, incPrecautii: true, incRef: true, hospital: CFG.hospital_name, head: CFG.author_name, notes: CFG.biocide_guide_notes, po: CFG.biocide_guide_po }); });
        window.open = w0; box.remove(); });
      await E('notificari', async () => { A.notifications = [{ icon: '', text: xqMark('a', 'notif:text'), link: xqMark('iaam', 'notif:link') }, { icon: '', text: xqMark('a', 'notif:text2'), link: 'sync_details', _time: '2026-12-01', _report: CFG.sync_log[0].report }]; toggleNotif(); scan('notificari'); toggleNotif(); A.notifications = []; });
      // jurnalul de activitate (localStorage) pe dashboard; mesajul „pacient cu IAAM anterioara” din fisa
      await E('jurnal', async () => { logActivity(xqMark('a', 'jurnal:text')); for (const v of ['azi', 'situatia', 'sectii']) { nav('dashboard'); dashOrder(v); await W(400); document.querySelectorAll('#pc details').forEach(d => d.open = true); scan('jurnal ' + v); } });
      await E('IAAM anterioara', async () => { const r = JSON.parse(JSON.stringify((await ga('iaam')).find(x => x.germeni && x.germeni.length))); r.id = 'xq_prev'; r.patient_initials = 'Q.Q'; r.date_of_birth = '1950-01-02'; r.sex = 'F';
        r.germeni[0].name = xqMark('g', 'iaam anterioara:germen'); r.germeni[0].mdr = xqMark('m', 'iaam anterioara:mdr'); r.fo_number = xqMark('1', 'iaam anterioara:fo'); await pt('iaam', r); await editIAAM(null);
        document.getElementById('f-pinit').value = 'Q.Q'; document.getElementById('f-dob').value = '1950-01-02'; document.querySelector('#f-sex input[value=F]').checked = true; await _doIaamMatch(null); await W(); if (!/Q|HAI|IAAM/.test(document.getElementById('f-iaam-match-banner').textContent)) xqErr('IAAM anterioara', 'mesajul lipseste'); scan('IAAM anterioara'); closeM(); });
      await E('istoric', async () => { showSyncLogDetail(0); await W(); scan('istoric sincronizare'); closeM(); showToast(xqMark('x', 'toast')); await W(); scan('toast'); });
      await E('cautare', async () => { for (const q of ['a', 's_', 'e', 'xq', 'ste', 'urin', '1']) { const i = document.getElementById('cq-in'); await cqOpen(); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); await W(300); scan('cautare'); } cqClose(); });
    }
    await E('bara', async () => { for (const f of ['toggleUserMenu', 'toggleNotifDD', 'toggleNotifications', 'toggleSyncMenu', 'showSyncLog']) { try { if (typeof window[f] === 'function') { await window[f](); await W(150); scan('bara: ' + f) } } catch (e) { xqErr(f, e) } } closeM(); });
  }
  const R = await p.evaluate(() => XQ); if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({ hits: R.hits, errs: R.errs, seen: R.seen, page: A.errors }));
  const K = Object.keys(R.hits).sort(); K.forEach(k => console.log(k.split(' | ')[0] + '  [' + R.hits[k].how + ']  ' + R.hits[k].at + '  <- ' + R.hits[k].where)); Object.keys(R.errs).forEach(k => console.log('EROARE ' + k + '  <- ' + [...new Set(R.errs[k])].slice(0, 5).join(', ') + ' (' + R.errs[k].length + ')'));
  console.log(K.length + ' locuri fara esc() (' + R.paths.length + ' campuri probate), ' + new Set(A.errors).size + ' erori de pagina'); [...new Set(A.errors)].slice(0, 8).forEach(e => console.log('  ' + e));
  await A.close(); process.exit(K.length ? 1 : 0);
})();
