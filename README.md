# IPC Manager

A free tool for the infection prevention and control (IPC) team of a hospital, public or private. It runs in the browser, works offline and keeps all data on the user's computer.

**What it covers:** surveillance of healthcare-associated infections (ECDC case definitions), outbreaks, *C. difficile* register, sharps injuries, microbiological self-control, antimicrobial resistance alerts (MDR / XDR / PDR), antibiotic consumption (DDD, AWaRe), point prevalence survey (HelicsWin.Net import, ECDC tables), IPC audits, staff training, biocides, medical waste, SMART objectives, and the Word / Excel reports that go with them.

## Use it

Open **https://crstefan-lab.github.io/eu-ipc-manager/** in Google Chrome or Microsoft Edge, on Windows, macOS or Linux. Nothing has to be installed beforehand and there is no account to create. At the first opening a short setup asks for the hospital, its wards and where to keep the data.

- **Installed from the browser (recommended):** press *Install* in the top bar (shown when the browser allows installation). The app gets its own icon and window, works without internet after the first opening and updates itself.
- **As a downloaded file:** *Help → Download application to computer* saves a single HTML file that opens from disk. It does not update itself.
- **The data stays on your computer**, in the browser, tied to the address the app is opened from: the online app and a downloaded file are two separate databases. To keep the data safe and to work from several computers, link it to a synchronisation file (ideally in OneDrive or Google Drive); file synchronisation works only in Chrome and Edge.
- **First steps:** the *Manual* in the side bar of the app (chapters *First setup* and *Installation and updates*); *Help → Security and data* says what the app stores, sends and deletes.

**Status:** version 1.1. Changes are listed in the app (*Versions*, in the side bar).

## Scope and limits

IPC Manager is an assistant for the IPC team, not the hospital information system. It covers the work the IPC team does itself: surveillance and analysis, case investigation, outbreak management, indicators and rates, reports, audits, training, self-control. It does not keep the ward registers, the occupational health records, the sterilisation records or the clinical decisions of the attending physician; where it needs figures from those services (patient-days, admissions, device-days), it takes the totals.

IPC Manager is a working tool for the infection prevention and control team. It is not a medical device and makes no clinical decisions. The figures and documents it produces are checked by the user before use; responsibility for official reports stays with the healthcare facility.

*In romana:* IPC Manager este un instrument de lucru pentru echipa de prevenire a infectiilor. Nu este dispozitiv medical si nu ia decizii clinice. Cifrele si documentele pe care le produce se verifica de utilizator inainte de a fi folosite; raspunderea pentru raportarile oficiale ramane a unitatii sanitare.

The software is provided "as is", without warranty (EUPL-1.2, Articles 7 and 8).

## Data

Everything stays in the browser (IndexedDB) and, if the team chooses, in a synchronisation file on its own disk. No data is sent to any server of the author. At start-up the app only reads a small version file from its own address to check for updates; this can be turned off (Security and data). No patient identifiers are stored (initials, date of birth and sex only). The AI analysis is optional. It sends de-identified records, one row per case, sample or entry (month, ward as a code, infection type, organism, age, sex …) and never names, initials, dates of birth or the hospital name; the full request is shown before it is sent. The page *Help → Security and data* in the app describes what is stored, sent and deleted; it is written from the code, not by hand.

## Countries

The defaults are European (ECDC protocols and reference values). A country profile, a data file the hospital can load and complete in *Settings → Country*, sets the national values, reporting deadlines and method rules; `profiles/RO.json` is the profile of Romania.

## For developers: build and tests

You do not need any of this to use the app.

Requires Node.js. The app and the build have no dependencies; the tests use a few development packages (`dev-tools/eu-tools/package.json`), installed once:

- `node build.js` builds `dist/index.html` (a single file that also works when opened from disk);
- `node serve.js` serves it on http://localhost:3456;
- `(cd dev-tools/eu-tools && npm ci --ignore-scripts)` installs the test packages, as the GitHub workflow does;
- after the build, `node dev-tools/test_xdr_engine.js` runs the test suite and `node dev-tools/test_pure.js` the tests of the pure logic.

## Licence

- Code: **EUPL-1.2** (`LICENSE`, English and Romanian, both official).
- Documentation (`docs/`, this README), country profiles (`profiles/`) and synthetic demo data (`dev-tools/demo_data*.json`): **CC BY-SA 4.0** (`LICENSES/CC-BY-SA-4.0.txt`).
- Bundled third-party libraries (`src/lib`): their own licences (`src/lib/LIBRARIES.md`, `src/lib/licenses/`; also in the app, *Security and data → Licences*).

Copyright © 2025–2026 Dr. Chitu Robert Stefan. Contributions: see `CONTRIBUTING.md`. To cite IPC Manager: see `CITATION.cff`.
