// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// profile_template.js (1.0 G5-h, punctul 10 / P11) — scrie profiles/TEMPLATE.json: profilul de tara gol, cu toate cheile din PROFILE_SCHEMA
// (profile.js), in ordinea schemei, cu valorile goale: "" la text si data, null la numere, enumerari si bife, [] la liste. Un profil gol trece
// validarea (profileValidate) si nu schimba nimic: o cheie goala = valoarea europeana implicita (country/eu.js). Fisierul e punctul de plecare
// pentru o tara noua (Configurare -> Tara -> Importa), nu se editeaza de mana: se regenereaza cand se schimba schema.
// Uz: node dev-tools/eu-tools/profile_template.js            scrie fisierul
//     node dev-tools/eu-tools/profile_template.js --check    iese cu 1 daca fisierul nu e la zi (suita)
'use strict';
const fs = require('fs'), path = require('path');
const { appCtx } = require('./app_ctx.js');
const OUT = path.join(__dirname, '..', '..', 'profiles', 'TEMPLATE.json');
function build() {
  const a = appCtx({ lang: 'en' });
  const S = a.$('PROFILE_SCHEMA'), p = {};
  S.forEach(g => g.fields.forEach(f => { p[f.key] = /^(list|strlist)$/.test(f.type) ? [] : /^(str|text|date)$/.test(f.type) ? '' : null; }));
  const v = a.$('profileValidate(' + JSON.stringify(p) + ',true)');
  if (!v.ok) { console.error('profile_template.js: profilul gol nu trece validarea: ' + JSON.stringify(v.errors)); process.exit(2); }
  return JSON.stringify({ format: a.$('PROFILE_FORMAT'), schema: a.$('PROFILE_SCHEMA_VERSION'), profile: p }, null, 2) + '\n';
}
const txt = build();
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== txt) { console.error('profiles/TEMPLATE.json nu e la zi cu PROFILE_SCHEMA: node dev-tools/eu-tools/profile_template.js'); process.exit(1); }
  console.log('profiles/TEMPLATE.json la zi (' + Object.keys(JSON.parse(txt).profile).length + ' de chei)');
} else { fs.writeFileSync(OUT, txt); console.log('scris ' + path.relative(process.cwd(), OUT) + ' (' + Object.keys(JSON.parse(txt).profile).length + ' de chei)'); }
