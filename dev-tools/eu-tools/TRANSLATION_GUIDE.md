# Translation guide — IPC Manager (EU edition of CPIAAM Management)

Repository root: the folder with `build.js`. Source: `src/js/*.js` (plain browser JS, concatenated by `build.js`).
The app is bilingual RO/EN; the language switch is `CFG.lang` (`'ro'` or `'en'`). The EU edition starts in
English, so every Romanian text a user can see must get an English version. Read `CLAUDE.md`
only if you need background; this guide has the rules you need.

## The one rule that matters most: the Romanian text must stay byte-for-byte identical

The Romanian edition is verified automatically against the published app. You ADD English next to the
Romanian; you never edit, reword, re-split, re-quote or reformat a Romanian string literal. Not even to fix a typo
or a missing diacritic. A checker compares every Romanian literal with a baseline snapshot and fails if one
disappeared or changed.

## How to add English

Use the patterns the code already uses:

```js
// a single literal
'<h3>Raport lunar</h3>'                  ->  '<h3>'+(isEN?'Monthly report':'Raport lunar')+'</h3>'
// or wrap the whole literal (the Romanian literal stays intact inside):
'<h3>Raport lunar</h3>'                  ->  (isEN?'<h3>Monthly report</h3>':'<h3>Raport lunar</h3>')
// concatenations: wrap the whole expression, Romanian pieces untouched
'Total '+n+' cazuri'                     ->  (isEN?'Total '+n+' cases':'Total '+n+' cazuri')
// alerts/confirms/toasts that already go through _M('...') or _Mf('...',{...}): do NOT change the call.
//   Put the missing English in your batch JSON file instead (see "Message dictionary" below).
// alert('text romanesc') / confirm('text romanesc') without _M: wrap it:  alert(_M('text romanesc'))
//   and add the pair to your batch JSON file. (Only when the literal is a fixed string.)
```

- `isEN` is a LOCAL variable. If the function you edit does not already declare it (or `const isEN=...` in an
  enclosing function), add `var isEN=CFG.lang==='en';` as the first statement of that function, or use
  `(CFG.lang==='en'?'EN':'RO')` inline. Some functions use another local name for the same thing (`E`, `_aiEN`,
  `isEn`): reuse it if it is declared in scope. Never assume a global `isEN` — the checker fails on that.
- Keep the English the same shape as the Romanian: same HTML tags, same placeholders, same `{x}` tokens, same
  line breaks (`\n`) in Word/alert text. English is usually shorter; do not add content.
- Arrays/objects of display texts: either `isEN?[...EN...]:[...RO...]` around the whole array, or add a sibling
  English field if the code already reads one (e.g. objects with `text_ro`/`text_en`, `label`/`labelEn`). Do not
  invent a new field that nothing reads.
- Word documents (docx library: `wP`, `wTR`, `wH`, `TableCell`, `wCover` ...): same pattern around the text
  arguments. English file names too: `(isEN?'Annual_Report_':'Raport_Anual_CPIAAM_')+y+'.docx'` (drop "CPIAAM"
  from English file names; if you need a product token use `COUNTRY.app.filePrefix`).
- Default values that get SAVED into the configuration when the app starts for the first time (lists of document
  categories, waste codes, sample types ...): the seed language is the edition's default language, not the current
  UI language. Use `COUNTRY.app.defaultLang==='en'?'English':'Romanian'` at the definition site. Never change
  values that are already stored or that the code compares against.

## What NOT to translate / touch

- Internal values and keys: record field names, type codes (`'sectie'`, `'compartiment'`, `'conform'` ...), ids,
  values compared with `===`, `switch` cases, object keys, localStorage keys, CSS, class names, HTML attribute
  names, regex patterns, `onclick` handler code, strings used to parse imported files (column-header matchers,
  laboratory keywords — they must keep matching Romanian files).
- `console.log` / `console.warn` text, comments.
- Proper names (organisms, antibiotics, product names), units, codes (ATC, EWC `18 01 03*`, ICD-10).
- Layout: no new elements, no style changes, no reordering. Behaviour: no logic changes, no refactors.
- Files outside your batch. NEVER edit `src/js/data_lang.js`, `src/js/country/*`, `build.js`, `index.html`.
- No git commands that change state (no commit, checkout, stash, reset, add). Do not run `build.js`.

## Romanian institutions and laws inside the ENGLISH text

The EN branch must not hard-code Romanian institutions — the EU edition fills them from its edition file.
In the English string use:

| Romanian text says | English branch uses |
|---|---|
| DSP (Directia de Sanatate Publica) | `'+COUNTRY.authorities.publicHealthDir+'` |
| INSP | `COUNTRY.authorities.publicHealth` |
| ANMCS | `COUNTRY.authorities.accreditation` |
| APM | `COUNTRY.authorities.environment` |
| MS / Ministerul Sanatatii | `COUNTRY.authorities.ministryName` |
| Ord./OMS 1101/2016 | `COUNTRY.regulations.mainOrder` |
| Ord./OMS 1226/2012 (waste) | `COUNTRY.regulations.wasteOrder` |
| metodologia INSP (PPS) | `COUNTRY.regulations.ppsMethodology` |
| Ord. 1761/2021 (disinfection) | `COUNTRY.termsEn.disinfectionOrder` |
| „noul ordin", „noul OMS" | `COUNTRY.termsEn.currentOrder` |
| CNP | `COUNTRY.termsEn.nationalId` |
| judet / judetean | `COUNTRY.termsEn.regional` pana la 0.39; scos la T8 (D5-a): singurul cititor era ramura RO a Expunerilor, care scrie acum „county” direct |
| lei | `CUR` (already done in most places) |
| „CPIAAM" meaning the team/department | `IPC team` (plain text) |
| „CPIAAM Manager" meaning the app | `COUNTRY.app.name` |

Example: `'La DSP, imediat.'` → `(isEN?'To '+COUNTRY.authorities.publicHealthDir+', immediately.':'La DSP, imediat.')`.
Other Romanian laws/annexes (Legea 95/2006, „Anexa 3", „Figura 2") may stay as references in English
(e.g. "Annex 3", "Figure 2"); do not invent EU equivalents.

## Glossary (use these, consistently; British spelling)

| Romanian | English |
|---|---|
| IAAM (infectie asociata asistentei medicale) | HAI (healthcare-associated infection) |
| caz IAAM / cazuri IAAM | HAI case(s) |
| CPIAAM (compartimentul) | IPC team |
| sectie / sectia | ward |
| compartiment (tip de structura) | unit |
| structura / structuri | unit(s) / department(s) |
| spitalizare de zi | day hospital |
| UPU / CPU | emergency department (ED) |
| ATI | ICU |
| bloc operator | operating theatre |
| om-zile / zile de spitalizare | patient-days |
| externati / internati | discharges / admissions |
| paturi | beds |
| autocontrol (microbiologic) | (microbiological) quality control (QC) |
| proba / probe | sample(s) |
| conform / neconform | compliant / non-compliant |
| neconformitate | non-compliance |
| focar | outbreak |
| ancheta epidemiologica | epidemiological investigation |
| fisa de caz / fisa IAAM | case form / HAI case form |
| germen | organism |
| izolat / tulpina | isolate / strain |
| antibiograma | antibiogram (AST) |
| antibiograma locala | local antibiogram |
| consum de antibiotice | antibiotic consumption |
| zile-pacient | patient-days |
| biocid / produs biocid | biocide / biocidal product |
| aviz (biocid) | authorisation |
| fisa tehnica / FDS | technical data sheet / SDS |
| deseuri medicale | medical waste |
| recipient | container |
| instruire | training |
| proces-verbal (PV) | minutes (meeting) / record (training) |
| audit / grila de audit | audit / audit checklist |
| igiena mainilor | hand hygiene |
| 5 momente OMS | WHO 5 Moments |
| EPP (echipament de protectie) | PPE |
| precautiuni | precautions |
| obiective SMART | SMART objectives |
| expuneri accidentale (AES) | occupational exposures to blood and body fluids |
| ICD (infectie cu C. difficile) | CDI |
| medic epidemiolog | epidemiologist |
| medicina muncii | occupational health |
| Comitetul Director | hospital management board |
| manager | hospital manager |
| director medical | medical director |
| sef sectie / asistent sef | head of ward / head nurse |
| raport anual / trimestrial / lunar | annual / quarterly / monthly report |
| raportare / termen | reporting / deadline |
| Configurare | Settings |
| Salveaza / Anuleaza / Sterge / Adauga | Save / Cancel / Delete / Add |
| Inchide / Inapoi / Continua | Close / Back / Continue |
| Genereaza | Generate |
| Nespecificat | Unspecified |
| Total | Total |
| luna / trimestrul / anul | month / quarter / year |

Month names: the app already has `MO` (localised by `updateMO()`); use it rather than hard-coding months.

## Message dictionary (`_M` / `_Mf`)

`_M('text romanesc')` looks the Romanian text up in `MSG_EN` (in `data_lang.js`, which you must not edit).
For every `_M`/`_Mf` key in your files that has no English yet, and for every `alert/confirm` you wrapped in `_M`,
add the pair to your batch file:
`<scratch dir>/msg_en/<BATCH>.json` (merged afterwards with `node dev-tools/eu-tools/merge_msg.js <scratch dir>/msg_en --write`)
as a JSON object `{ "exact Romanian key": "English" }`. Keys must be the exact Romanian string (same
characters and quotes); `_Mf` templates keep their `{x}` placeholders.

## Tools (run them; do not hand in a batch that fails)

```bash
T=dev-tools/eu-tools   # from the repo root
node $T/check_translation.js <file.js> [...]     # parse OK | RO text preserved | isEN OK   (exit 1 on failure)
node $T/untranslated.js src/js /tmp/u.txt >/dev/null; grep '^<file.js>:' /tmp/u.txt
```
`untranslated.js` lists Romanian literals that still have no English version (file:line + text). It has false
positives (internal values, matcher strings, proper names); leave those and mention them in your report.

## Editing mechanics

- Several files use CRLF line endings. Use the Edit tool (it preserves them). If you script edits in Python,
  open files with `newline=''` for both reading and writing; in Node, read and write the whole string unchanged.
- Parse check after each file: `node $T/check_translation.js <file>`.
- Work file by file; re-run the checker at the end for all your files.

## Report back (short)

- Per file: untranslated count before → after.
- Strings deliberately left in Romanian and why (grouped, not a full list).
- Path of your msg_en JSON file and number of entries.
- Anything that is Romanian *content* rather than language (a national rule, a Romanian form layout) — note it,
  translate it faithfully anyway, do not change the rule.
