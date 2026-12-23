// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// mig_used_click.js (1.3) — incarcarea unui backup CPIAAM pe un calculator unde aplicatia a fost deja folosita si legata la un fisier propriu
// (fisier real, OPFS): nimic din ce era aici nu revine, iar fisierul vechi ramane cu datele lui. Scenarii, fiecare in browserul lui, in paralel:
//   windows  a doua fereastra a aplicatiei, legata la acelasi fisier (gasit la verificarea separata: readucea datele si configurarea de proba si
//            scria datele spitalului in fisierul deconectat): importul cere inchiderea ei; una deschisa in timpul lui asteapta;
//   slow     o reconectare pornita inainte, cu fisierul adus incet din cloud, terminata dupa import;
//   locked   fisierul nu se poate scrie: intreaba; Anuleaza lasa totul neatins si legat, OK continua;
//   parts    un backup fara o categorie (mesajul spune ce ramane) si numele scurt al spitalului (din acelasi loc cu cel intreg);
//   own      un backup al acestei aplicatii: legatura si numele de aici raman, ca pana acum.
// Uz: node dev-tools/eu-tools/mig_used_click.js <dist> <port> [scenarii…]; iese cu 1 daca pica ceva.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const [dist, port, ...only] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node mig_used_click.js <dist> <port> [scenarii]'); process.exit(2); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'migu-')), out = [];
const ok = (n, g, w) => { const a = JSON.stringify(g), b = JSON.stringify(w); out.push([a === b, (a === b ? '  OK  ' : 'FAIL  ') + n + (a === b ? '' : '  ->  ' + a + '   (asteptat: ' + b + ')')]); };
const mk = (nm, mod) => { const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'demo_data.json'), 'utf8')), c = Array.isArray(d.config) ? d.config[0] : d.config, f = path.join(tmp, nm + '.json');
  delete d._demo; delete d.app; d.version = '14.27'; c.sync_file_name = 'CPIAAM_Spital.json'; c.lang = 'ro'; c.hospital_name = 'Spital din backup'; c.hospital_short = 'SB'; delete c.country_profile; if (mod) mod(d, c); fs.writeFileSync(f, JSON.stringify(d)); return f; };
// aplicatia folosita: doua inregistrari de proba, o sectie de proba, legata la un fisier real
// (pasii de dupa importul din wizard apar dupa pornire: se asteapta, altfel ar trece drept cei de dupa importul masurat)
const used = p => done(p).then(() => p.evaluate(async () => { closeM(); for (const s of ST) if (s !== 'config') await cl(s); localStorage.removeItem(LSP + 'mig_loaded');
  Object.assign(CFG, { hospital_name: 'Spital de proba', hospital_short: 'SP', sections: [{ id: 's_proba', name: 'Sectie de proba', type: 'sectie', beds: 3 }], sync_poll_interval: 3 });
  stopSyncPoll(); _fileHandle = null; const dir = await navigator.storage.getDirectory(); await dir.removeEntry('Al_meu.json').catch(() => {}); const h = await dir.getFileHandle('Al_meu.json', { create: true }); _fileHandle = h; CFG.sync_file_name = h.name; await saveCfg(); await saveFileHandle(h);
  await pt('iaam', { id: 'proba1', year: 2026, patient_initials: 'TT', section: 's_proba' }); await syncWrite(); startSyncPoll(); await pt('iaam', { id: 'proba2', year: 2026, patient_initials: 'UU' }) }));
const state = p => p.evaluate(async () => { const c = await _cfgLoadMain(), i = await gaAll('iaam'), j = JSON.parse(await (await (await (await navigator.storage.getDirectory()).getFileHandle('Al_meu.json')).getFile()).text());
  return { proba: i.filter(r => /^proba/.test(r.id)).length, reale: i.length > 50, sectii: c.sections.length > 5, sectieProba: c.sections.some(s => s.id === 's_proba'), nume: c.hospital_name, sync: c.sync_file_name || '', legat: !!_fileHandle, fisier: j.iaam.map(r => r.id).sort().join() } });
const imp = async (p, f) => { const fc = p.waitForEvent('filechooser'); p.evaluate(() => { impAll() }); await (await fc).setFiles(f); };
const done = p => p.waitForFunction(() => document.querySelector('#mov.sh .mgd-list'), null, { timeout: 60000 });
const GOOD = { proba: 0, reale: true, sectii: true, sectieProba: false, nume: 'Spital din backup', sync: '', legat: false, fisier: 'proba1,proba2' };
const S = {
  async windows(pt0) { const f = mk('w'), A = await boot(dist, pt0, f), p = A.p, open = async () => { const q = await A.ctx.newPage(); q.on('dialog', d => d.accept()); await q.goto('http://localhost:' + pt0 + '/'); return q; }; try { await used(p); const q = await open(); await q.waitForFunction(() => typeof _fileHandle !== 'undefined' && !!_fileHandle, null, { timeout: 30000 });
      const n = A.dialogs.length; await imp(p, f); await p.waitForSelector('#go-notice', { timeout: 20000 });
      ok('windows: cu o a doua fereastra deschisa importul se opreste, cu mesaj, si nu schimba nimic', [/Inchide celelalte ferestre/.test(A.dialogs.slice(n).join()), await state(p).then(s => [s.proba, s.nume, s.legat])], [true, [2, 'Spital de proba', true]]);
      await q.close(); await p.evaluate(() => { closeGoNotice(); const h = _fileHandle, w = h.createWritable.bind(h); let k = 0; h.createWritable = async () => { if (!k++) { window.__intra = 1; await new Promise(r => setTimeout(r, 4000)) } return w() } });
      await imp(p, f); await p.waitForFunction(() => window.__intra, null, { timeout: 20000 }); const r = await open();   // deschisa in timpul importului
      await r.waitForTimeout(1500); const early = await r.evaluate(() => getComputedStyle(document.getElementById('app-mn')).display === 'none' || !document.querySelector('#pc *'));
      await done(p); await p.waitForTimeout(6000);
      ok('windows: singura: datele si sectiile din backup, fisierul vechi cu ale lui', await state(p), GOOD);
      ok('windows: una deschisa in timpul importului asteapta sfarsitul lui, apoi porneste pe datele noi, nelegata', [early, await state(r)], [true, GOOD]);
      ok('windows: fara erori', A.errors, []); } finally { await A.close() } },
  async slow(pt0) { const f = mk('s'), A = await boot(dist, pt0, f), p = A.p; try { await used(p);
      await p.evaluate(async () => { await syncWrite(); clearTimeout(_syncTimer); _syncTimer = null; stopSyncPoll(); const real = _fileHandle; _fileHandle = null; let n = 0; const slow = { name: real.name, kind: 'file', isSameEntry: async o => o === slow, requestPermission: async () => 'granted', queryPermission: async () => 'granted', createWritable: () => real.createWritable(), getFile: async () => { if (!n++) await new Promise(r => setTimeout(r, 5000)); return real.getFile() } };
        window.saveFileHandle = saveFileHandle = async () => {}; const l = loadFileHandle; window.loadFileHandle = loadFileHandle = async () => slow; syncReconnect(); await new Promise(r => setTimeout(r, 300)); window.loadFileHandle = loadFileHandle = l });
      await imp(p, f); await done(p); await p.waitForTimeout(8000);
      ok('slow: reconectarea incheiata dupa import nu aduce nimic inapoi', await state(p), GOOD); } finally { await A.close() } },
  async locked(pt0) { const f = mk('l'), A = await boot(dist, pt0, f), p = A.p; try { await used(p);
      await p.evaluate(() => { const h = _fileHandle; h.createWritable = async () => { throw new Error('blocat') }; window.__c = []; window.confirm = m => { window.__c.push(m); return !/nu s-au putut salva/.test(m) || window.__go } });
      await imp(p, f); await p.waitForFunction(() => window.__c.some(m => /nu s-au putut salva/.test(m)), null, { timeout: 40000 }); await p.waitForTimeout(1500);
      ok('locked: Anuleaza: datele si legatura raman', await state(p).then(s => [s.proba, s.reale, s.nume, s.sync, s.legat]), [2, false, 'Spital de proba', 'Al_meu.json', true]);
      await p.evaluate(() => { window.__go = true }); await imp(p, f); await done(p);
      ok('locked: OK: importul continua', await state(p).then(s => [s.proba, s.reale, s.nume, s.sync, s.legat]), [0, true, 'Spital din backup', '', false]); } finally { await A.close() } },
  async own(pt0) { const f = mk('o'), g = mk('own', (d, c) => { d.version = '1.2'; c.hospital_name = 'Alt nume'; c.hospital_short = 'AN' }), A = await boot(dist, pt0, f), p = A.p; try { await used(p);
      await p.evaluate(async () => { CFG.hospital_short = ''; await saveCfg() }); await imp(p, g); await p.waitForFunction(async () => (await ga('iaam')).length > 50, null, { timeout: 40000 }); await p.waitForTimeout(2500);
      ok('own: un backup IPC Manager: legatura ramane, numele de aici ramane, cel scurt nu vine din alta parte', await p.evaluate(() => [CFG.hospital_name, CFG.hospital_short, !!_fileHandle]), ['Spital de proba', '', true]); } finally { await A.close() } },
  async parts(pt0) { const f = mk('p', (d, c) => { delete d.outbreaks; delete c.hospital_short }), A = await boot(dist, pt0, f), p = A.p; try { await used(p);
      await p.evaluate(async () => { await pt('outbreaks', { id: 'foc_proba', year: 2026 }) }); const n = A.dialogs.length; await imp(p, f); await done(p);
      const m = A.dialogs.slice(n).join('\n');
      ok('parts: mesajul spune ce se inlocuieste si ce ramane', [/Cele 2 inregistrari care sunt deja aici se inlocuiesc/.test(m), /O inregistrare din categorii pe care backup-ul nu le are ramane aici/.test(m), /Inchide intai orice alta fereastra/.test(m), await p.evaluate(async () => (await ga('outbreaks')).length)], [true, true, true, 1]);
      ok('parts: numele intreg si cel scurt din backup', await p.evaluate(() => [CFG.hospital_name, CFG.hospital_short]), ['Spital din backup', '']); } finally { await A.close() } }
};
(async () => {
  const names = only.length ? only : Object.keys(S);
  await Promise.all(names.map((n, i) => S[n](+port + i).catch(e => ok(n + ': rulat pana la capat', String(e && e.message || e).slice(0, 300), ''))));
  fs.rmSync(tmp, { recursive: true, force: true }); out.forEach(o => console.log(o[1]));
  const bad = out.filter(o => !o[0]).length; console.log((out.length - bad) + ' OK, ' + bad + ' esuate.'); process.exit(bad ? 1 : 0);
})();
