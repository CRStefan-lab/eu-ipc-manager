// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// mig_guide_click.js (1.3, cererea userului din 23.12.2026) — drumul de la CPIAAM Management, prin click real:
//   1. importul unui backup CPIAAM din wizard: la prima pornire apar pasii, cu „Creeaza fisierul” drept buton plin; numele fisierului CPIAAM din
//      configurarea backup-ului nu ramane legat (indicatorul cerea reconectarea la el);
//   2. „Creeaza fisierul”: un fisier nou, scris de aceasta aplicatie, cu datele din backup; pasii il arata ca facut;
//   3. un fisier CPIAAM ales la reconectare: mesajul e in fereastra aplicatiei; legatura duce la sectiunea 10, butonul la pasi, Escape il inchide;
//      fisierul nu se scrie; peste o fisa cu date nesalvate, drumul intreaba intai;
//   4. „Incarca un backup” din pasi (impAll) pe un calculator deja folosit, legat la un fisier propriu: mesajul spune ce se inlocuieste; datele si numele spitalului vin din
//      backup, fisierul propriu se deconecteaza cu tot ce avea in el (si ultima editare), iar pasii cer un fisier nou;
//   5. legaturile din pasii sectiunii 10 duc la cardurile din Configurare;
//   6. gasite la verificarea separata: un fisier propriu care asteapta permisiunea nu se uita la refuzul altuia si primeste „Reconecteaza”, nu un al
//      doilea fisier; pe un calculator cu date „Incarca un backup” e o alegere, nu pasul urmator; Anuleaza la „Suprascrii?” nu lasa fisierul ales tinut minte; o antibiograma
//      nesalvata sau o fisa deschisa in timpul importului nu se pierd;
//   7. un fisier nou ales dupa altul in aceeasi sesiune se scrie (nu ramane gol); peste wizard, butonul refuzului incarca backup-ul; wizard-ul rulat din
//      nou pe un calculator legat (un fisier real, OPFS) urmeaza drumul de la 4.
// Backup-ul e demo-ul sintetic, cu versiunea 14.27. Iese cu 1 daca pica ceva.
// Uz: node dev-tools/eu-tools/mig_guide_click.js <dist> <port> [ro|en] [dir-imagini]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const boot = require(path.join(__dirname, 'sync2', 'boot.js'));
const [dist, port, lang, shots] = process.argv.slice(2);
if (!dist || !port) { console.error('Uz: node mig_guide_click.js <dist> <port> [ro|en] [dir-imagini]'); process.exit(2); }
const EN = lang === 'en', OLD = 'CPIAAM_Spital.json', NEW = 'IPCM_Spital.json';
let fail = 0, pass = 0;
const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  OK  ' + name); } else { fail++; console.log('FAIL  ' + name + '  ->  ' + g + '   (asteptat: ' + w + ')'); } };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mig-')), BK = path.join(tmp, 'backup.json');
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', EN ? 'demo_data_en.json' : 'demo_data.json'), 'utf8'));
  delete d._demo; delete d.app; d.version = '14.27';
  const c = Array.isArray(d.config) ? d.config[0] : d.config; c.sync_file_name = OLD; c.lang = EN ? 'en' : 'ro'; delete c.country_profile;
  fs.writeFileSync(BK, JSON.stringify(d));
  const A = await boot(dist, +port, BK, { deviceScaleFactor: shots ? 2 : 1 }), p = A.p;
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const shot = async (sel, nm) => { if (!shots) return; await p.waitForTimeout(400); if (sel) await (await p.$(sel)).screenshot({ path: path.join(shots, nm) }); else await p.screenshot({ path: path.join(shots, nm) }); };
  const guide = () => p.evaluate(() => { const m = document.getElementById('mov'); if (!m.classList.contains('sh') || !m.querySelector('.mgd-list')) return null;
    return { done: [...m.querySelectorAll('.mgd-row')].map(r => +r.classList.contains('mgd-done')).join(''), main: [...m.querySelectorAll('.mgd-row .btn.bp')].map(b => (b.getAttribute('onclick').match(/;(\w+)\(\)/) || [])[1]).join() } });
  const inView = id => p.evaluate(id => { const e = document.getElementById(id); if (!e) return 'lipsa'; const t = e.getBoundingClientRect().top; return t >= -5 && t < innerHeight * 0.6 }, id);
  try {
    // 1 (pasii apar dupa pornire, deci se asteapta)
    await p.waitForFunction(() => document.querySelector('#mov.sh .mgd-list'), null, { timeout: 30000 }).catch(() => 0);
    ok('1. dupa importul din wizard: pasii deschisi, 1 si 2 facuti, butonul plin „Creeaza fisierul”', await guide(), { done: '1100', main: 'syncPickFile' });
    ok('… numele fisierului CPIAAM nu ramane in configurare', await p.evaluate(() => [CFG.sync_file_name || '', !!_fileHandle]), ['', false]);
    await shot(null, '3_pasii_dupa_backup.png');
    // fisierele false: alegerea unui fisier nou / existent
    await p.evaluate(([OLD, NEW]) => {
      const mk = (name, text) => { const h = { name, kind: 'file', _t: text, writes: 0, lm: Date.now(), getFile: async () => new File([h._t], name, { lastModified: h.lm }), isSameEntry: async o => o === h, queryPermission: async () => 'granted', requestPermission: async () => 'granted',
        createWritable: async () => { let b = ''; return { write: async t => { b += t }, close: async () => { h._t = b; h.writes++; h.lm = Date.now() } } } }; return h };
      window.__new = mk(NEW, ''); window.__old = mk(OLD, JSON.stringify({ version: '14.27', iaam: [{ id: 'x' }], config: {} }));
      window.__mk = mk; window.__st = null; window.saveFileHandle = saveFileHandle = async h => { window.__st = h }; window.loadFileHandle = loadFileHandle = async () => window.__st; window.forgetFileHandle = forgetFileHandle = async () => { window.__st = null };
      window.showSaveFilePicker = async () => window.__new; window.showOpenFilePicker = async () => [window.__old];
    }, [OLD, NEW]);
    // 2
    await p.click('#mov .mgd-row .btn.bp'); await p.waitForFunction(() => window.__new.writes > 0, null, { timeout: 20000 }); await p.waitForTimeout(1200);
    ok('2. fisierul nou: scris de aceasta aplicatie, cu datele din backup, legat', await p.evaluate(async () => { const j = JSON.parse(window.__new._t); return [j.app.id, j.iaam.length === (await gaAll('iaam')).length && j.iaam.length > 0, CFG.sync_file_name] }), ['ipc-manager', true, NEW]);
    await p.evaluate(async () => { closeM(); await showMigGuide() });
    ok('… pasii: facuti 1–3, ramane profilul tarii', await guide(), { done: '1110', main: '_goCfgTara' });
    await p.evaluate(() => closeM());
    // 3
    const refuse = async () => { await p.evaluate(() => { syncReadFile() }); await p.waitForSelector('#go-notice', { timeout: 10000 }) };
    const alerts0 = A.dialogs.filter(x => /^alert/.test(x)).length;
    await refuse();
    ok('3. refuzul: fereastra aplicatiei, nu alert(); numeste fisierul; o legatura si un buton plin cu focus', await p.evaluate(() => { const n = document.getElementById('go-notice'); return [n.innerText.includes('CPIAAM_Spital.json'), n.querySelectorAll('a').length, document.activeElement === n.querySelector('.btn.bp')] }).then(r => r.concat(A.dialogs.filter(x => /^alert/.test(x)).length - alerts0)), [true, 1, true, 0]);
    await shot(null, '2_refuzul_dupa.png');
    await p.click('#go-notice .gon-link'); await p.waitForTimeout(900);
    ok('… legatura duce la Securitate si date, sectiunea 10', await p.evaluate(() => [A.page, !!document.getElementById('go-notice')]).then(async r => r.concat(await inView('sec-10'))), ['securitate', false, true]);
    await shot(null, '4_sectiunea_10.png');
    await refuse(); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok('… Escape il inchide', await p.evaluate(() => !!document.getElementById('go-notice')), false);
    await refuse(); await p.click('#go-notice .btn.bp'); await p.waitForTimeout(400);
    ok('… butonul deschide pasii', !!(await guide()), true);
    await p.evaluate(() => { closeM(); nav('iaam') }); await p.waitForTimeout(700);
    await p.evaluate(() => editIAAM(null, 0)); await p.waitForTimeout(500); await p.fill('#f-pinit', 'AB');
    await refuse(); await p.click('#go-notice .gon-link'); await p.waitForTimeout(500);
    ok('… peste o fisa cu date nesalvate: intreaba intai, fisa si pagina raman', await p.evaluate(() => [!!document.getElementById('unsaved-warning'), A.page, document.getElementById('f-pinit').value]), [true, 'iaam', 'AB']);
    await p.click('#unsaved-warning .btn.bo'); await p.waitForTimeout(900);
    ok('… „Inchide fara salvare” continua drumul', await p.evaluate(() => [A.page, document.getElementById('mov').classList.contains('sh')]).then(async r => r.concat(await inView('sec-10'))), ['securitate', false, true]);
    ok('… fisierul CPIAAM nu s-a scris, fisierul propriu ramane legat', await p.evaluate(() => [window.__old.writes, CFG.sync_file_name, !!_fileHandle]), [0, NEW, true]);
    // numele CPIAAM ramas dintr-o versiune veche (backup incarcat inainte de 1.3): dupa refuz se uita
    await p.evaluate(async n => { stopSyncPoll(); _fileHandle = null; window.__st = null; CFG.sync_file_name = n; await saveCfg(true); updateSyncIndicator() }, OLD);
    await p.evaluate(() => { syncReconnect() }); await p.waitForSelector('#go-notice'); await p.waitForTimeout(400); await p.evaluate(() => closeGoNotice());
    ok('… un nume CPIAAM ramas din versiuni vechi se uita dupa refuz', await p.evaluate(() => [CFG.sync_file_name || '', document.getElementById('sync-indicator').className]), ['', 'sync-pill sync-red']);
    // 4 (baza golita, ca pe un calculator nou, dar cu un nume propriu in configurare)
    await p.evaluate(async () => { for (const st of ST) if (st !== 'config') await cl(st); CFG.sync_file_name = ''; await saveCfg(true); localStorage.removeItem(LSP + 'mig_loaded'); await showMigGuide() });
    ok('4. fara date si fara backup incarcat: butonul plin e „Incarca un backup”', await guide(), { done: '0000', main: 'impAll' });
    await p.evaluate(async () => { closeM(); const h = window.__mk('IPCM_proba.json', ''); window.__trial = h; window.showSaveFilePicker = async () => h; await pt('iaam', { id: 'proba1', year: 2026, patient_initials: 'TT' }); await syncPickFile(); await new Promise(r => setTimeout(r, 500)); closeM();
      CFG.hospital_name = 'Spital de proba'; await saveCfg(); await pt('iaam', { id: 'proba2', year: 2026, patient_initials: 'UU' }); await showMigGuide() });
    ok('… pe un calculator folosit, cu fisier propriu: „Incarca un backup” e o alegere (conturat), nu pasul urmator', [await guide(), await p.evaluate(() => /IPCM_proba\.json/.test(document.getElementById('mov').innerText) && !!document.querySelector('#mov .btn.bo[onclick*="impAll"]'))], [{ done: '0010', main: '_goCfgTara' }, true]);
    await shot('#mov .md', '5_pasii_calculator_folosit.png');
    const nd = A.dialogs.length, fc = p.waitForEvent('filechooser'); await p.click('#mov .mgd-row .btn[onclick*="impAll"]'); await (await fc).setFiles(BK);
    await p.waitForFunction(() => document.getElementById('mov').classList.contains('sh') && document.querySelector('#mov .mgd-list'), null, { timeout: 40000 });
    const cf = A.dialogs.slice(nd).filter(x => /^confirm/.test(x))[1] || '';
    ok('… mesajul spune cate inregistrari se inlocuiesc si ca fisierul se deconecteaza', EN ? [/The 2 records already here are replaced/.test(cf), /“IPCM_proba\.json” is disconnected/.test(cf)] : [/Cele 2 inregistrari care sunt deja aici se inlocuiesc/.test(cf), /„IPCM_proba\.json” se deconecteaza/.test(cf)], [true, true]);
    await p.waitForTimeout(2600);
    ok('… datele, sectiile si numele spitalului sunt cele din backup; pasii cer un fisier nou', [await guide(), await p.evaluate(async h => [(await gaAll('iaam')).some(r => /^proba/.test(r.id)), CFG.hospital_name === h, CFG.sync_file_name || '', !!_fileHandle, window.__st], c.hospital_name)], [{ done: '1100', main: 'syncPickFile' }, [false, true, '', false, null]]);
    ok('… fisierul de dinainte are datele lui, cu ultima editare, si nimic din backup', await p.evaluate(() => JSON.parse(window.__trial._t).iaam.map(r => r.id).sort()), ['proba1', 'proba2']);
    // 5
    await p.evaluate(() => { closeM(); _goSecuritate(10) }); await p.waitForTimeout(900);
    await p.click('#sec-10 a[onclick^="_goCfgBackup"]'); await p.waitForTimeout(900);
    ok('5. sectiunea 10: legatura spre cardul de backup', [await p.evaluate(() => [A.page, _cfgTab]), await inView('cfg-bkp')], [['config', 'date'], true]);
    await p.evaluate(() => _goSecuritate(10)); await p.waitForTimeout(900);
    await p.click('#sec-10 a[onclick^="_goCfgTara"]'); await p.waitForTimeout(900);
    ok('… si spre profilul tarii', await p.evaluate(() => [A.page, !!document.getElementById('cfg-tara')]), ['config', true]);
    // 6
    const st = () => p.evaluate(() => [CFG.sync_file_name || '', window.__st && window.__st.name, !!_fileHandle]);
    await p.evaluate(async ([OLD]) => { window.__own = window.__mk('Al_meu.json', window.__new._t); window.__own.requestPermission = async () => 'denied'; window.__st = window.__own; _fileHandle = null; CFG.sync_file_name = OLD; await saveCfg(true); updateSyncIndicator(); nav('dashboard') }, [OLD]);
    await p.waitForTimeout(500);
    await p.evaluate(() => { syncReconnect() }); await p.waitForSelector('#go-notice'); await p.waitForTimeout(400);
    ok('6. refuzul unui fisier CPIAAM nu uita fisierul propriu care asteapta permisiunea; indicatorul il numeste pe el', await st(), ['Al_meu.json', 'Al_meu.json', false]);
    await p.evaluate(async () => { closeGoNotice(); localStorage.removeItem(LSP + 'mig_loaded'); await showMigGuide() });
    ok('… pasii pe un calculator cu date, fara marcaj: „Reconecteaza” e pasul urmator, „Incarca un backup” ramane o alegere', [await guide(), await p.evaluate(() => !!document.querySelector('#mov .btn.bo[onclick*="impAll"]'))], [{ done: '0000', main: 'syncReconnect' }, true]);
    await p.evaluate(async () => { closeM(); window.__st = null; CFG.sync_file_name = ''; await saveCfg(true); window.confirm = () => false; window.__x = window.__mk('Existent.json', window.__new._t); window.showSaveFilePicker = async () => window.__x; await syncPickFile() });
    ok('… Anuleaza la „Suprascrii?” pe un calculator nelegat: nimic tinut minte, nimic scris', (await st()).concat(await p.evaluate(() => window.__x.writes)), ['', null, false, 0]);
    await p.evaluate(async () => { window.__st = window.__own; CFG.sync_file_name = 'Al_meu.json'; await syncPickFile() });
    ok('… iar cu un fisier propriu in asteptare, ramane el', await st(), ['Al_meu.json', 'Al_meu.json', false]);
    await p.evaluate(() => { nav('iaam') }); await p.waitForTimeout(700); await p.evaluate(() => editIAAM(null, 0)); await p.waitForTimeout(500);
    await p.evaluate(() => { _formDirty = false; const o = document.createElement('div'); o.id = 'abg-ov'; document.body.appendChild(o); _abgDirty = true; syncRefuseShow(syncRefuseText({ version: '14.27' }, 'x.json', 'other', CFG.lang === 'en', false), CFG.lang === 'en') });
    await p.click('#go-notice .btn.bp'); await p.waitForTimeout(300);
    ok('… peste o antibiograma nesalvata: intreaba intai', await p.evaluate(() => [!!document.getElementById('unsaved-warning'), !!document.getElementById('abg-ov'), !!document.getElementById('f-pinit')]), [true, true, true]);
    await p.evaluate(() => { dismissWarning(); closeAbgModal(); _abgDirty = false; migGuideAfterImport() }); await p.waitForTimeout(500);
    ok('… o fisa deschisa in timpul importului ramane; pasii vin dupa ce se inchide', await p.evaluate(() => !!document.getElementById('f-pinit')), true);
    await p.evaluate(() => closeM()); await p.waitForTimeout(2200);
    ok('… (apar)', !!(await guide()), true);
    // 7
    ok('7. al doilea fisier nou din aceeasi sesiune se scrie, cu toate datele', await p.evaluate(async () => { closeM(); window.__own.requestPermission = async () => 'granted'; await syncReconnect(); const n = window.__mk('Al_doilea.json', ''); window.showSaveFilePicker = async () => n; await syncPickFile(); let j = {}; try { j = JSON.parse(n._t) } catch (e) {} return [_fileHandle === n, n.writes > 0, (j.iaam || []).length === (await gaAll('iaam')).length] }), [true, true, true]);
    ok('… fisierul legat, redeschis sau dupa imbinarea altuia, golit o clipa de cloud: nu se scrie peste el', await p.evaluate(async () => { const fh = _fileHandle, r = []; const same = { ...fh, getFile: fh.getFile, isSameEntry: async o => o === fh || o === same }, alt = window.__mk('Alt.json', fh._t); fh.isSameEntry = async o => o === fh || o === same;
      for (const x of [same, alt]) { closeM(); clearTimeout(_syncTimer); await _importFromHandle(x, true, undefined, true); const t = fh._t, w = fh.writes; fh._t = ''; await syncWrite(); r.push(fh.writes - w); fh._t = t; await syncWrite(); r.push(fh.writes - w) } return r }), [0, 1, 0, 1]);
    await p.waitForTimeout(600);
    ok('… peste wizard: refuzul fara legatura, butonul incarca backup-ul', await p.evaluate(async () => { closeM(); showWizard(); let k = 0; const w = window.wizSkipImport; window.wizSkipImport = wizSkipImport = () => { k++ }; syncRefuseShow(syncRefuseText({ version: '14.27' }, 'x.json', 'other', CFG.lang === 'en', false), CFG.lang === 'en'); const l = document.querySelectorAll('#go-notice .gon-link').length; document.querySelector('#go-notice .btn.bp').click(); window.wizSkipImport = wizSkipImport = w; return [l, k] }), [0, 1]);
    await p.evaluate(async ([txt, OLD]) => { stopSyncPoll(); const dir = await navigator.storage.getDirectory(), h = await dir.getFileHandle('Real.json', { create: true }); _fileHandle = h; CFG.sync_file_name = 'Real.json'; await saveCfg(true); await syncWrite();
      const db = await _fhDB(); await new Promise(r => { const t = db.transaction('handles', 'readwrite'); t.objectStore('handles').put(h, 'syncFile'); t.oncomplete = r }); db.close(); window.__st = h; window.alert = () => {}; window.confirm = () => true;
      window.showOpenFilePicker = async () => [window.__mk(OLD, txt)]; closeM(); showWizard(); wizSkipImport() }, [fs.readFileSync(BK, 'utf8'), OLD]);
    await p.waitForFunction(() => document.querySelector('#mov.sh .mgd-list'), null, { timeout: 40000 });
    ok('… wizard-ul rulat din nou pe un calculator legat: acelasi drum (wizard-ul inchis, fisierul deconectat, pasii cer unul nou)', [await p.evaluate(() => [CFG.sync_file_name || '', !!_fileHandle, document.getElementById('wiz-ov').style.display]), await guide()], [['', false, 'none'], { done: '1100', main: 'syncPickFile' }]);
    ok('fara erori de pagina', A.errors, []);
  } finally { await A.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(pass + ' OK, ' + fail + ' esuate.'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
