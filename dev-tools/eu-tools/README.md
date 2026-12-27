# Unelte pentru IPC Manager

Nu intra in aplicatie. Servesc la verificarea ca o schimbare nu strica aplicatia si la masurarea a ce mai e de adaptat.
**De la 0.40 M7 exista o singura editie**: editia RO (`country/ro.js`, `dist-ro/`, `node build.js ro`) a iesit; Romania e o tara ca oricare alta,
prin profilul de tara `profiles/RO.json`.

```bash
cd dev-tools/eu-tools && npm install      # o singura data (Playwright: global in cloud, sau `npm i playwright`)
cd ../.. && node build.js
```

## Regresie: captura pe demo, inainte si dupa (0.40 M7)

Etalonul de regresie e captura aplicatiei, pe doua seturi, fata de aceeasi captura pe commitul anterior (un `git worktree` al lui, construit):

```bash
# 1. demo-ul englezesc, fara profil (editia cum o vede un spital european)
node dev-tools/eu-tools/capture.js dist /tmp/en.raw 3471 dev-tools/demo_data_en.json
# 2. demo-ul romanesc, cu profilul Romaniei salvat ca in card (Configurare → Tara → Importa fisier → Salveaza)
node dev-tools/eu-tools/capture.js dist /tmp/ro.raw 3473 dev-tools/demo_data.json --profile profiles/RO.json
python3 dev-tools/eu-tools/normcap.py /tmp/en.raw /tmp/en.json          # la fel pentru /tmp/ro.raw
node dev-tools/eu-tools/difftext.js /tmp/en_inainte.json /tmp/en.json   # orice diferenta trebuie declarata de commit
node dev-tools/eu-tools/difftext.js /tmp/en_inainte.json /tmp/en.json --case   # refacerea vizuala (1.0+ J1c), vezi mai jos
```

**Majusculele din CSS (1.0+ J1c).** `capture.js` citeste `innerText`, care aplica `text-transform`: cand o eticheta trece din majuscule (puse din
CSS) in litere mici, sau invers, randul difera doar prin majuscule, desi sirul din cod e acelasi. Cu `--case`, perechile de randuri egale fara
majuscule se tiparesc toate intr-o sectiune proprie („randuri care difera doar prin majuscule”) si se numara separat (`case-only`); nu se socotesc
egale, deci verificatorul le citeste. Restul diferentelor se tiparesc ca pana acum. Fara `--case` iesirea e cea de dinainte.

`capture.js` incarca demo-ul (date sintetice, „Spital Demo Municipal Exemplu"), trece prin toate paginile si taburile, in RO si EN, si
genereaza 20 de documente Word, pastrand textul lor (document + antet + subsol). Dureaza cateva minute. Doua rulari pe acelasi build ies
identice, deci orice diferenta vine din cod. `normcap.py` scoate emoji-urile din ambele capturi; iconita de rand „✎” (pe care CPIAAM o
scria ca text) se scoate cand se compara cu CPIAAM.

**Pana la 0.39 / 0.40 M7a** etalonul era editia RO a sursei (`dist-ro`), identica in modul RO cu CPIAAM publicat (14.0, apoi 14.12, 14.13, 14.19,
14.22, 14.24, 14.27 — istoricul e in CLAUDE.md si in git, pana la `54cd667`). Ultima captura a editiei RO, comparata cu editia EU + RO.json, si
restanta fata de CPIAAM 14.27 sunt in `METODE_0.40.md` §8 si `RESTANTA_0.40.md`. Testele CPIAAM copiate VERBATIM raman in `dev-tools/ro_suite/`
si ruleaza pe sursa acestui repo (`node dev-tools/ro_suite/run.js`, chemat si de `test_xdr_engine.js`), cu adaptoarele si diferentele declarate
(`RO_DIFF`) din `run.js`.

Bibliotecile de pe CDN sunt blocate in containerul cloud, asa ca scriptul le serveste din
`node_modules` (aceleasi versiuni; xlsx e 0.18.5 in loc de 0.20.3) si scoate atributele
`integrity` doar in serverul de test.

## CPIAAM Management si IPC Manager pe acelasi site

```bash
node dev-tools/eu-tools/coexist.js /tmp/shots <checkout crstefan-lab/cpiaam-management>
```

Pune aplicatia CPIAAM publicata si `dist` pe aceeasi origine (ca pe `crstefan-lab.github.io`), incarca date in CPIAAM si verifica ca
IPC Manager porneste gol, in engleza, cu baza lui de date, iar datele CPIAAM raman intacte. Salveaza capturi de ecran din wizard.
Pana la 0.40 M7 locul lui CPIAAM il tinea `dist-ro`.

## Inventar: ce mai e romanesc

```bash
node dev-tools/eu-tools/ro_refs.js src/js /tmp/ro_refs.txt   # DSP, INSP, Ord. 1101 ... in textele afisate
node dev-tools/eu-tools/ro_in_en.js /tmp/ro.json             # randuri inca in romana cand interfata e in engleza
```

Termenii nationali dintr-o captura (0.39 T0): DSP, CPIAAM, APCI, ordinele (Ord. / OMS 1101 / 1226 / „the order”), ANMCS, INSP, Figura 1-3,
numarati pe limba, pe termen si pe pagina (randurile repetate pe taburi de fiecare data, plus sirurile distincte; fara pagina Versiuni):

```bash
node dev-tools/eu-tools/natterms.js <captura.json> [--list] [--json out.json] [--diff inainte.json]
```

Numarul e ce mai e de facut (0.39: 0 / 0); cu profilul RO.json salvat, termenii romanesti revin, deci captura cu profil e controlul. Un punct din etapa 0.39 declara cu cat scade numarul
editiei EU (`--diff` fata de captura dinainte). Un rand corect si in editia EU se trece in `EXCEPT`, cu motivul.

## Pagina Settings, cu toate cardurile deschise (v0.18)

```bash
node dev-tools/eu-tools/cfg_scan.js dist 3487 dev-tools/demo_data_en.json en
```

Captura de regresie vede din tabul „Introducere date” doar antetele grupurilor (cardurile sunt pliate). Scriptul deschide
fiecare card din cele cinci taburi (de la J8a2 si fila „Tara”) si listeaza, pe card, randurile care par romanesti, inclusiv valorile campurilor, placeholder-ele,
optiunile listelor si antetele tabelelor. Euristica prinde si cuvinte englezesti (audit, clinic, sterile, probe): se citeste
lista, nu se numara.

## Traducere

```bash
node dev-tools/eu-tools/check_translation.js ajutor.js rapoarte.js   # parse | RO text preserved | isEN OK
node dev-tools/eu-tools/untranslated.js src/js /tmp/u.txt            # ce a mai ramas fara engleza, pe fisier
node dev-tools/eu-tools/merge_msg.js /tmp/msg_en --write             # perechi RO->EN pentru _M/_Mf
```
Regulile si glosarul: `TRANSLATION_GUIDE.md`.

Limitare cunoscuta (gasita la verificarea 0.36, 16.10.2026; unealta nu se schimba acum): un sir fara diacritice si fara cuvinte din
`RO_WORDS` (de exemplu „Stergi acest aviz?”) nu e vazut ca romanesc, deci o schimbare in el trece neobservata, si fara `--ignore-attrs`.

## PPS din HelicsWin (0.31)

```bash
node dev-tools/eu-tools/pps_click.js dist 3496                 # demo-ul englezesc: banner, Detalii ECDC, Word II.6, previzualizarea AI
node dev-tools/eu-tools/mdb_shape.js <export_HelicsWin.mdb|.zip>  # forma: studiile, id-urile campurilor codificate, coduri, markeri, PDR
```

Demo-ul englezesc are studiul PPS 2026 ca import HelicsWin sintetic (`dev-tools/demo/pps_ir.js`), cu aceleasi cifre pe sectie ca
randurile manuale din demo-ul romanesc. Diferenta asteptata la `samenumbers.js`: doar pagina PPS (bannerul importului). Raportul PPS
Word nu e in captura: il verifica `pps_click.js`. `mdb_shape.js` nu afiseaza nume sau coduri de spital / sectie si nici date de
pacient, deci rezultatul se poate trimite: el spune ce forma de cod scrie HelicsWin in `tbl_hai_res.i_mo` (sase litere sau scurta).
De la 0.37 (C16) spune si cate studii are exportul (`tbl_hosp_data`), cu numaratorile fiecaruia exact cum le-ar importa aplicatia la
alegerea studiului, distributia id-urilor pe campurile codificate (`i_mo`, `i_site`, `w_spec`, `w_conspec`, `h_type`, `p_sex`, `amu_*` ...)
si versiunea schemei; tabelul `settings` apare doar ca existenta. Plasa: un nume sau cod de spital / sectie, o valoare din `settings`
sau un cod intern de pacient ajuns in iesire opreste unealta (cod 3), fara sa scrie nimic. Testul pe un export real cu doua studii il
ruleaza userul pe PC; suita il are pe tabele sintetice (sectiunea 0.37 (6)).

De la 0.42 (H3) `mdb_shape.js` scrie langa fiecare id codul rezolvat prin harta (`79=KLEPNE`, `5=MED`; un id care nu e in lista: `99=?`;
`ir_ab1` / `ir_ab2` fara harta, forma lor se confirma la primul export cu HAI), iar pe fiecare studiu si `ppsMarkerCounts` cu avertismentele
IR. Plasa ramane: un cod de specialitate egal cu codul unei sectii a spitalului (`ICU`) opreste unealta, spre partea sigura.
`pps_click.js` importa, pe langa demo, un export sintetic cu doua studii in care TOATE campurile codificate sunt id-uri numerice, ca
exportul real (tabelele pe care le-ar intoarce `readHelicWinTables`; mdb-reader nu scrie fisiere .mdb): IR-ul salvat are codurile
rezolvate, „Detalii ECDC” arata siturile ca coduri, markerii si avertismentul IR, iar tabelul II.6 din Word e numarat (MRSA 1/1 cu un
IR lasat in afara, VRSA 0/1, VRE 1/1, 3GC-NS 1/2, CAR-NS Enterobacterales 1/2 cu un IR numarat, CAR-NS P. aeruginosa 1/1, CAR-NS
Acinetobacter 0/0 cu un U in afara).

### Harta de coduri din ReferencePPS.mdb (0.42, H1)

```bash
node dev-tools/eu-tools/helicwin_code_map_gen.js                      # scrie src/js/pps_adapters/helicwin_code_map.js din ref/ReferencePPS.mdb
node dev-tools/eu-tools/helicwin_code_map_gen.js --check              # iesire 1 daca fisierul din repo nu e exact ce ar scrie (si in suita)
node dev-tools/eu-tools/helicwin_code_map_gen.js --etalon /tmp/helicwin_reference_v12.json   # toate tabelele in afara de tbl_amu_brand si settings
node dev-tools/eu-tools/helicwin_code_map_gen.js <alt ReferencePPS.mdb>   # o versiune noua HelicsWin: fisierul nou in ref/, md5-ul in ref/README.md
```

`helicwin_code_map.js` nu se editeaza de mana (ca `licenses.js`). Generatorul citeste fisierul cu bundle-ul aplicatiei (`src/lib/mdb-reader.bundle.js`,
acelasi incarcator ca `mdb_shape.js`) si scrie determinist: constantele `HWN_*` in ordinea de pana la 0.41, cheile sortate numeric (`HWN_ATC_NAMES` dupa
cod), fara randul cu codul gol (ID 1), id-urile din fisier (nu din pozitie), antetul cu schema (`settings.version`) si md5-ul sursei. `HWN_YESNO` e o
singura harta pentru cele sase liste da / nu ale adaptorului (`tbl_pats_p_cl`, `_pl`, `_uc`, `_mv`, `_has_hai`, `_has_amu`); generatorul se opreste daca
nu au aceleasi id-uri. Patru liste da / nu ale chestionarului de spital (`tbl_hosp_data_h_v_fte_*`, `tbl_hosp_data_hc_ward_excl`) au alta ordine (2 = Y,
3 = N, 4 = UNK) si nu au cititor. Generatorul refuza un export cu date (tabelele de baza ale unui studiu cu randuri): `ReferencePPS.mdb` are doar liste
de coduri. Etalonul (132 de tabele, 1 529 de randuri la schema 12) nu se comite: se scrie la cerere, din fisierul din `ref/`.

H2 (0.42) adauga, dupa constantele de pana la 0.41, listele campurilor pe care exportul real le tine ca id-uri: `HWN_HAI_MO` (id -> codul din sase
litere, `tbl_hai_res_i_mo`), `HWN_HAI_MO_AST` / `HWN_HAI_MO_MIN` (cod -> `ASTGroupCode` / `MinGroupCode`, pentru toate cele 152 de coduri, null unde
coloana e goala: o cheie prezenta = cod al listei), `HWN_HAI_SITE` + `HWN_HAI_SITE_GROUP` (`tbl_hai_i_site`, cu `SiteGroupCode`), `HWN_W_SPEC`
(`tbl_ward_den1_w_spec`), `HWN_W_CONSPEC` (`tbl_pats_w_conspec`, 61 de randuri; nu `tbl_ward_den2_w_conspec`), `HWN_H_TYPE` (id-urile 15–19),
`HWN_HAI_I_ID` (N / UNK / Y / NA), `HWN_HAI_CURWARD`, `HWN_HAI_VASO`, `HWN_IR_SIR2`, cu rezolvitorii lor (id necunoscut = `HW:<CAMP>-<id>`) si
`moAstGroup` / `siteGroup`. Adaptorul `helicwin_mdb@1.4` le foloseste; `ppsMoGroup` (pps.js) ia grupa de markeri din `ASTGroupCode`.

## Forma unui export de laborator (0.37, C15)

```bash
node dev-tools/eu-tools/lis_shape.js <export.xlsx|.xls|.ods|.csv|.txt|.html|.docx> [--ro] [--json]   # --ro = cu profiles/RO.json (0.40 M7)
```

Ruleaza pe calculatorul spitalului, cand un import de laborator nu merge: spune ce ar intelege importul aplicatiei (aceleasi functii:
`labAutoDetect`, `labIsESpital`, `_labGuessRegistru`, `labProfileColumns`, `_labMatchGerm`, `_labAtcBest`, `micSIR`) — forma detectata,
rolul si proportiile fiecarei coloane, valorile distincte doar pentru germen / antibiotic / rezultat / sectie / tip de proba, cu ce se
recunoaste si ce nu. **Nu afiseaza niciodata nume, CNP, FO, data nasterii, sexul sau medicul**: coloanele lor (dupa antet) sunt marcate
„personal” fara valori, un antet se arata doar daca e un cuvant de antet cunoscut, iar plasa de la sfarsit opreste unealta (cod 3, nimic
scris) daca o valoare dintr-o coloana personala sau un sir de 13 cifre ar ajunge in iesire. Testul din suita (0.37 (7)) o ruleaza pe un
fisier sintetic cu toate aceste coloane, in CSV, JSON, `--ro` si HTML. Fisierul real nu se copiaza in repo, in Drive sau in sesiuni: se
trimite doar iesirea.

## Tastarea unei date, cifra cu cifra (0.36)

```bash
node dev-tools/eu-tools/date_typing.js dist 3490                                  # editia EU, demo RO
node dev-tools/eu-tools/date_typing.js dist 3491 dev-tools/demo_data_en.json      # editia EU, demo EN
```

Tasteaza o data in cele 11 campuri reparate la 0.36 (Autocontrol: data recoltarii; Instruire: De la / Pana la; Biocide: data
emiterii si a expirarii avizului, in panoul din pagina, in dialogul produsului, in dialogul miscarii si in dialogul `editBioAvize` —
ultimele doua de la 0.36 (1b), unde campul doar salveaza, fara redesenare), cu anul intreg si cu anul scurt + Tab. Cat timp
anul nu e intreg nu are voie sa vina `render()`, `saveCfg()`, `_autoFixYear`, `_bioKeepAndRerender` sau o scriere in `value`, iar
campul nu pierde focusul; la final data e 2026-07-13 in camp si in ce retine aplicatia (la Autocontrol si luna 7, trimestrul 3).
Ordinea segmentelor o afla din browser (Chromium headless: luna / zi / an). Selectorii prind si handlerele din 0.35, deci acelasi
script e controlul pe un build nereparat (pe 0.35 pica toate 22; pe `72a03f6`, inainte de 1b, cele 8 ale dialogurilor noi). Iesire 1 daca pica ceva. Plasa statica e testul „0.36” din suita.

## Registrul ICD prin click (0.36, C14)

```bash
node dev-tools/eu-tools/icd_click.js dist 3561 dev-tools/demo_data_en.json     # editia EU, demo EN
node dev-tools/eu-tools/icd_click.js dist 3565                                  # editia EU, demo RO
```

Prin butoanele paginii, in ambele limbi: cardurile, un caz nou (debut la domiciliu, fara externare), campul „Internare cu innoptare in
cele 12 saptamani dinaintea debutului” in toate valorile (—, Nu, Da, Necunoscut) cu previzualizarea, contradictia data / raspuns,
salvarea si redeschiderea de pe rand (valoarea ramane), recidiva (doar debutul anterior, avertismentul sub 14 zile, campul ascuns
pastrat la salvare), sinteza dupa Form H (randurile paginii si ale documentului Word = `icdFormH` pe cazurile din baza, cardurile,
totalul de control, cazurile din afara numaratorului), ecranul gol (fraza A2), fisa de caz Word si cele doua intrebari ICD din FAQ.
(Pana la 0.40 M7 rula si pe editia RO, ca control.)
Iesire 1 daca pica ceva.

## Autocontrolul: capturi si click (0.38, „Design EU”)

```bash
node dev-tools/eu-tools/ac_shots.js dist /tmp/acs_eu 3584                                  # editia EU, demo EN, en+ro, light+dark
node dev-tools/eu-tools/ac_click.js dist 3581                                              # editia EU, demo EN
```

`ac_shots.js` trece prin fiecare vedere a Autocontrolului (lista `VIEWS`, prin clicurile paginii) si scrie `<limba>/<tema>/<vedere>.png`
plus `ac_shots.json`: etichetele graficelor (cate se vad din cate categorii), casetele mai late decat locul lor, tabelele (randuri, antete),
blocurile de paginare, cardurile (cu actiune sau nu, cursorul). Cand un punct din 0.38 schimba vederile, `VIEWS` se schimba in acelasi commit.
`ac_click.js` verifica prin butoanele paginii, in ambele limbi, ce trebuie sa ramana (navigarea, paginarea sus si jos, fereastra celulei din
matrice, salvarea locatiei si a observatiilor) si tipareste ca **PEND** constatarile din `DESIGN_0.38.md` inca nereparate (A4, A7, A11, A13), cu
valoarea masurata; un PEND nu pica testul. Punctul care repara o constatare o muta in OK / FAIL in acelasi commit. Masurat la P0, pe 0.37:
ambele editii 0 FAIL, 9 PEND (graficul 7 etichete din 14, 5 carduri fara actiune cu cursor de mana, locatia si observatiile ATP / proteine lipsa
din tabel, „(dezactivat)” in engleza), 0 erori de pagina. Iesire 1 la un FAIL sau la o eroare de pagina.
La P1 cele patru PEND-uri sunt verificari OK / FAIL, plus proba microbiologica cu germen, detalii si observatii (dialogul si randul din
tabel): ambele editii 35 OK, 0 PEND, 0 erori de pagina. Unealta ruleaza si pe `index.html`-ul publicat al CPIAAM (verificarea patch-ului din
nota RO); acolo pica doar cele doua verificari ale paginarii sus si jos, pana preia proiectul RO nota din 19.10.2026.
La P2 (editia EU) tabelul de probe e in prima fila (`setAutoTab('prezentare')`), deci `ac_click` alege fila dupa editie, iar in editia EU
verifica in plus: click pe celula = filtrul tabelului (etichetele, celula conturata, exact probele celulei, tabelul adus in vedere), × pe
eticheta si „Sterge filtrele”, fiecare card-buton (Total, Conformitate pe neconforme, panoul sectiilor netestate, NC recurente), matricea
care incape (A5) si cardul NC recurente la 0 intr-un an fara probe (A10). Masurat: EU 63 OK, RO 35 OK, 0 PEND, 0 erori. `ac_shots`: vederea
`micro_samples` exista doar in editia RO (al treilea camp din `VIEWS`).
La P1b ambele unelte masoara si **celulele de stare** (`deltae.js`: ΔE CIE76 intre fundalurile calculate ale claselor `.ac-cell-gn / yl / rd / gr`,
citite dintr-un tabel-sonda pus in `.ac-matrix`): `ac_shots.json` are `cells` si `cellDeltaE` pe fiecare vedere si `cellDeltaEMin` pe tema,
`ac_click` pica sub ΔE 15 in oricare tema. Testul de contrast nu prinde asta: masoara cifra fata de fundalul ei, nu celulele intre ele.
De la 0.38 R2 (21.10.2026, cererea CPIAAM) `deltae.js` are si **simularea de daltonism** (Viénot, Brettel & Mollon 1999, RGB liniar:
`simulate(culoare, 'deutan' | 'protan')`, `cellReportCvd(cells)`); `ac_shots.json` scrie `cellDeltaECvd` pe vedere si `cellDeltaECvdMin` pe tema,
**fara prag** (starea o poarta si simbolul ✓ / ! / !!, 0.32 punctul 38). Cand se schimba o paleta de stare, se citesc si aceste valori.
La P3 (editia EU) `ac_click` verifica si modulul ATP pe schelet: cardurile-buton, cifrele de pe carduri fata de `atpStats` pe anul intreg (ca la
0.37), filtrul cardului de conformitate, panoul sectiilor netestate, matricea care incape (A5), click pe celula (doua etichete, exact testele
celulei, tabelul in vedere), latimea minima a coloanei „Details” si paginarea sus = jos (demo-ul are sub 50 de teste ATP pe an, deci testul
micsoreaza pagina la 10 doar pe durata verificarii); plus optiunea „All” / „Toate” la Public health. Testele de proteine (A13) se fac din fila
lor (`setAutoType('prot')`). Masurat: EU 87 OK, RO 39 OK. `atp_click.js` stie de cele doua file ale editiei EU (eticheta filelor, cardurile pe
fila, testul de proteine din fila lui, fara filtrul pe tip; click pe celula = filtru, D8): EU 73 OK, RO 65 OK. `ac_shots`: vederea `prot` doar
in editia EU.

La P4 (editia EU) `ac_click` verifica si fila proteinelor pe schelet: cardurile si cifrele lor fata de `atpStats` (cu „din care atentie”),
filtrul cardului de conformitate, matricea si tabelul care incap la 1366 px, click pe celula, coloanele „Kit” si „Details”, paginarea sus = jos (pagina
micsorata la 3 pe durata verificarii) si, in trecerea EN, **ambele valori ale setarii „atentie”** prin bifa din Configurare (implicit „NC !”; debifata:
„C !”, conformitatea si neconformele dupa `atpStats`, o celula NC mai putin in matrice, legenda), apoi bifa pusa la loc. Masurat: EU 106 OK, RO 39 OK.
`atp_click.js`: randul unui test de proteine in coloana „Kit”, tabelul fara RLU: EU 73 OK, RO 65 OK.

La P5 `ac_click` verifica, in editia EU, fila UV pe schelet: cardurile si cifrele lor fata de 0.37 pe anul intreg (verificari, % trecere, Pass / Fail,
NC recurente), filtrul cardului de trecere (doar Fail), panoul sectiilor netestate, graficul si matricea care incape, click pe celula (doua etichete,
exact verificarile celulei, tabelul in vedere), paginarea sus = jos (A3; pagina micsorata la 10 pe durata verificarii); in ambele editii numele
suprafetei dupa regula CPIAAM 14.21 (`_cfgItemName`: id disparut = eticheta orfana — id-ul de test are acum forma unui id real, `uvs_0123456789abcdef`;
nume vechi al unei suprafete configurate = numele din configurare; nume vechi necunoscut = ramane) si punctul „Netestat” / „Not sampled” al legendei
(14 × 14 px, contur). Masurat: EU 125 OK, RO 42 OK.

La P6 (editia EU) `nav('autocontrol')` duce la pagina principala, filele au handlerul `_acFamTab(...)` (editia RO: `setAutoType`, neschimbat),
iar Planificarea si Harta de risc sunt unelte ale paginii principale (`setAutoTab` de acolo). `ac_click.goAuto`, `atp_click.goAtp` si `ac_shots`
(`VIEWS`, vederea noua `home`; `micro_planning` / `micro_riskmap` din pagina principala) aleg clicurile dupa editie. `ac_click` verifica pagina
principala: titlul si subtitlul, cele patru carduri (cifra si numarul de teste = cardurile fiecarei file), click pe card / pe celula (fila filtrata pe
sectie, tabelul in vedere), perioada si structurile pastrate in module si la intoarcere (D3), uneltele, un an fara date. Masurat: EU 145 OK, RO 42 OK.
`atp_click`: in editia EU lista Structuri e in randul perioadei (`#ac-grp`), nu deasupra graficului (`#ac-chart-grp`, ramas in editia RO).
`atp_click` se ruleaza pe demo-ul romanesc implicit (83 OK la 0.43): pasul K1 (0.42) presupune „nicio scara salvata”, iar demo-ul englezesc are
`prot_kit_scale` prin constructie (`dev-tools/demo/atp_prot_en.js`, D10b), deci cu `demo_data_en.json` pica la 72 (trei FAIL la K1 si un timeout pe `fill`).
La P8 `ac_click` verifica si „vezi” pe randurile ATP / proteine / UV din „Perioada aceasta” (dashboard): fila familiei, nu pagina principala.

## Demo-ul in engleza (v0.16)

```bash
node dev-tools/generate_demo_data.js --en          # dev-tools/demo_data_en.json
node dev-tools/eu-tools/capture.js dist /tmp/eu_rodemo.json 3472
node dev-tools/eu-tools/capture.js dist /tmp/eu_endemo.json 3473 dev-tools/demo_data_en.json
node dev-tools/eu-tools/samenumbers.js /tmp/eu_rodemo.json /tmp/eu_endemo.json en
```

Aceleasi inregistrari, aceleasi cifre: `samenumbers.js` compara, pe fiecare pagina, tab si document Word, numerele
din text. O cifra diferita inseamna o valoare pe care aplicatia o calculeaza dintr-un text (numele dispozitivului,
tipul probei, categoria) si pe care nu o mai recunoaste in engleza. Diferente asteptate: numerele scrise in textele
libere (38,5 in romana, 38.5 in engleza).

Traducerea e in `dev-tools/demo/en.js` si in dictionarele din `dev-tools/demo/en/` (un fisier pe grup de store-uri).
Fiecare camp text al demo-ului e declarat: `fields` (se traduce) sau `keep` (valoare pe care aplicatia o salveaza la
fel in orice limba). Un camp nou intr-un modul demo, nedeclarat, opreste generatorul. Inventarul campurilor:
`node dev-tools/demo/en_inventory.js <store> [--all]`.

## Manualul (R5, 0.23)

`src/js/manual.js` e copia exacta din CPIAAM; diferentele editiei stau in `src/js/manual_eu.js` (capitole inlocuite, fraze,
adaugiri si corecturi in ambele editii). Dupa o copie noua a lui `manual.js`, sau dupa ce se schimba o eticheta pe ecran:

```bash
node dev-tools/test_xdr_engine.js   # manOverlayCheck, termenii interzisi in EU, paginile
node dev-tools/eu-tools/capture.js dist /tmp/eu.json 3472 dev-tools/demo_data_en.json
node dev-tools/eu-tools/man_labels.js ro /tmp/ro.json      # fiecare eticheta citata de manual exista pe ecran, in RO si EN
node dev-tools/eu-tools/man_labels.js eu /tmp/eu.json
node dev-tools/eu-tools/man_labels.js eu /tmp/ro_profil.json --profile profiles/RO.json   # captura facuta cu --profile: manualul cu acelasi profil (1.0 G5)
```

`man_labels.js` construieste manualul ca aplicatia (cu profilul editiei, pe fiecare limba) si cauta fiecare eticheta `_mUi`
intai in captura aceleiasi editii si limbi, apoi in sursa fara manual (dialoguri, formulare). Iese cu 1 daca lipseste vreuna;
o eticheta cu valoare calculata (anul) se trece, cu locul ei in cod, in lista `VERIFICAT` din unealta. O eticheta citata altfel
decat pe ecran se corecteaza in `manual_eu.js` cu `_manLbl`, nu in `manual.js`.

## Doi calculatori pe acelasi fisier de sincronizare (0.29)
`sync2/` porneste doua pagini ale aplicatiei (A si B, Chromium headless, datele demo) pe un fisier de sincronizare comun simulat in Node
(`sync2/fakefile.js`: `getFile` / `createWritable` / `close`, cu jurnalul scrierilor, o fereastra de scriere reglabila, scrierea unui „alt
calculator” si o scriere straina injectata intre `close` si `getFile`). Fiecare scenariu are un criteriu PASS/FAIL; se ruleaza la fiecare
etapa care atinge sincronizarea, pe build-ul nereparat (controlul: scenariul etapei pica) si pe cel reparat (trece).
```bash
node build.js                                                     # dist/ = editia EU (formularele Spital si cardul FO sunt ale ei)
node dev-tools/eu-tools/sync2/sync2.js dist                       # toate scenariile (~12 min)
node dev-tools/eu-tools/sync2/sync2.js dist s1 s2 m7              # doar unele
node dev-tools/eu-tools/sync2/sync2.js dist mixed --old <dist-vechi>   # acelasi merge pe un set mixt, versiunea veche vs cea curenta
```
Optiuni: `--poll 3` (sondajul, secunde), `--port 4800` (doua porturi pe scenariu, consecutive). Iesire: codul 1 daca pica ceva.

| Scenariu | Ce verifica | Pe 0.28 |
|---|---|---|
| `s1` | golirea pragului de focar (Configurare → Spital, butonul apasat) se propaga si ramane golita | pica: 5 revine pe A |
| `s2` | o schimbare pe A (moneda, bifa FO) facuta dupa ce B a scris si inainte ca A sa-l fi citit ramane pe A, in fisier si ajunge la B | pica |
| `s3` | un calculator pe o versiune veche scrie fisierul (fara `_cfg_ts`, apoi cu marcajul copiat si valoarea lui): valoarea marcata ramane | pica |
| `s3legacy` | control: fara marcaje pe nicio parte, regula veche (fisierul castiga) | trece (asa trebuie) |
| `m7` | o salvare pe o inregistrare existenta, facuta cat merge-ul rescrie store-ul ei, ramane | pica |
| `mergetime` | 7 merge-uri fara schimbari la rand: ultimul cel mult 1,5 × primul + 300 ms | pica: 2,9 → 17,3 s |
| `mixed` | acelasi set mixt (fisier/local mai nou, sterse, doar intr-o parte, aceeasi marca) da store-uri identice cu merge-ul vechi; marcile de azi si `_appVersion` (puse la incarcarea demo-ului) se normalizeaza | — (cere `--old`) |
| `inject` | o scriere straina intre `close` si `getFile`, cu sondajul oprit: A o vede si o imbina | pica |
| `pollstart` | fisierul schimbat cat sondajul era oprit se imbina la pornirea lui | pica |
| `pingpong` | o editare pe A = o singura scriere, iar B o primeste | pica: A, A, B ... |
| `idle` | nicio editare = nicio scriere | trece (asa trebuie) |
| `m2` | A si B scriu in acelasi timp (fereastra 1,5 s): editarea pierduta ajunge in fisier dupa cel mult un sondaj al celui care a pierdut + debounce 2 s + jitter 3 s + doua scrieri + merge; limita, cu marja, `POLL*2 + 10` s (16 s la `--poll 3`); scrie si cine a facut scrierea de recuperare | pica: 23 s |
| `odb` | 5 loturi de 1 000 de scrieri prin `pt()`: ultimul cel mult 1,3 × primul | pica: 764 → 1 290 ms |
| `nobase` | merge-ul de la pornire esueaza (JSON taiat, ca un fisier adus pe jumatate de OneDrive / Drive), apoi o editare locala: nicio scriere cat fisierul e ilizibil; cand devine lizibil, A il imbina, apoi scrie, iar inregistrarea lui B ramane (verificarea 0.29, corectia 2) | pica si pe 0.29 de dinainte de corectie: A scrie peste fisierul ilizibil |
| `devdays` | (1.0 G5-c, K7) A si B creeaza fiecare tipul de zile-dispozitiv „Cateter X” (id-uri diferite); A introduce 100 de zile in ianuarie, B, dupa ce a primit inregistrarea, 50 in februarie: pe fiecare calculator tipul lui local are 150 de zile si un singur „Cateter X” | pe 0.28 si pana la c5c5a55: pica (cheile din `device_days` nu se remapau) |
| `secdays` | (1.0 G5) ca `devdays`, pentru sectii: A si B creeaza fiecare „Sectie X” (id-uri diferite); A introduce 300 de zile-pacient pe sectie in ianuarie, B, dupa ce a primit inregistrarea, 200 in februarie: pe fiecare calculator sectia lui locala are 500 de zile in doua randuri si o singura „Sectie X” | pana la cf8d276: pica (`section_id` din `months[].sections` nu se remapa) |
| `undo` | (1.3) A sterge un caz IAAM, stergerea ajunge pe B (doar marcajul), A apasa „Anuleaza”: cazul revine intreg pe amandoua |
| `late` | (dupa 1.3) B salveaza un caz nou si schimba altul inainte ca A sa plece, dar ajung la A abia dupa: apar in „De cand ai lipsit”, cu „ajuns intre timp”, iar dupa „Am vazut” nu mai revin |
| `foreign` | (G0) A legat la un fisier scris de cealalta aplicatie (CPIAAM Management: `version` 14.27 fara camp, sau campul `app` al ei) si la doua fisiere ale acestei aplicatii (cu camp; fara camp, `version` 1.1). PASS: cele CPIAAM refuzate (0 inregistrari intrate, 0 scrieri, legatura scoasa), cele IPC Manager imbinate | pe 1.1: pica, 3 269 de inregistrari intrate si fisierul CPIAAM rescris cu datele lui A (`PLAN_G0_2026-12-13.md` §1). Plus: formatul mai nou (refuzat, numele fisierului pastrat) si fisierul legat rescris de CPIAAM in timpul lucrului (sondajul refuza, legatura scoasa, 0 scrieri, un mesaj) |
| `follow` | (1.4) aceeasi categorie de audit creata pe ambele calculatoare, cu id-uri diferite: instruirea urmarita prin ea (`follow` = `aud:` + id) are aceeasi poveste pe amandoua |

Imaginile G0 pentru user, inainte / dupa (pagina Securitate §5, capitolul de sincronizare din manual, previzualizarea fisierului, refuzul):
`node dev-tools/eu-tools/g0_shots.js <dist> <dir> <port> [ro|en]`, cate o data pe build-ul vechi si pe cel nou.

Inainte de fiecare scenariu cu doi calculatori, `pair()` asteapta ca fisierul sa nu mai fie scris 5 s si abia apoi porneste sondajul:
pe 0.28 importul lui B scrie fisierul inapoi, iar un scenariu pornit in mijlocul acelui du-te-vino da rezultate intamplatoare (asa a trecut
`inject` la prima scriere a lui). Limite: duratele de scriere sunt ale fisierului simulat (transfer prin `exposeFunction`), nu ale unui disc;
clientii OneDrive / Google Drive nu sunt simulati — „alt calculator” scrie direct in fisierul comun.

**Cu sondajul implicit (30 s), recuperarea unei scrieri pierdute in cursa (`m2`) dureaza pana la ~40 s**: un sondaj de 30 s al celui
care a pierdut, apoi debounce-ul de 2 s, jitter-ul de pana la 3 s, merge-ul si scrierea. Harnasamentul ruleaza cu `--poll 3`, ca sa
nu astepte atat; limita lui creste cu sondajul (`POLL*2 + 10` s).

## Bibliotecile din fisier (0.30)

```bash
node dev-tools/eu-tools/libs_check.js          # sumele SHA-256 din src/lib fata de src/lib/LIBRARIES.md (ruleaza si in suita)
node dev-tools/eu-tools/libs_check.js --npm    # in plus: descarca pachetele din registry.npmjs.org si compara fisier cu fisier
```

`capture.js` si `sync2/boot.js` servesc in continuare adresele CDN din `node_modules` local: de la 0.30 build-ul nu le mai cere, dar
uneltele raman folosibile pe un build vechi (0.29 sau CPIAAM 14.13), de exemplu pentru comparatiile de regresie.

## Culori si capturi de ecran (0.32, auditul vizual 2)

```bash
node dev-tools/eu-tools/colors.js [src] [--list] [--check]   # culorile scrise direct in src/js, hex-urile din styles.css, folosirile aliasurilor
node dev-tools/eu-tools/shots.js dist /tmp/shots 3611        # toate paginile din meniu, tema deschisa si intunecata, demo-ul englezesc
node dev-tools/eu-tools/shots.js dist /tmp/shots_e 3612 --empty   # aceeasi trecere cu store-urile de date golite (spital nou)
node dev-tools/eu-tools/imgdiff.js /tmp/shots_inainte /tmp/shots_dupa /tmp/shots_dif   # pixelii diferiti, pe pagina si tema
```

Captura de text (`capture.js`) nu vede CSS-ul. O etapa care schimba culori, grafice sau iconite se verifica si pe imagini:
`shots.js` inainte si dupa (**in aceeasi zi calendaristica**: paginile au data de azi si luna in curs; peste miezul noptii se refac
amandoua), apoi `imgdiff.js`. Comparatia spune doar CE s-a schimbat (procentul de pixeli si o imagine cu diferentele in magenta);
daca schimbarea e cea buna se judeca pe imagini. `shots.json` tine, pe fiecare pagina si tema, cardurile KPI cu cifra si culoarea
calculata. `colors.js` are lista exceptiilor aprobate (decizia D2 din 0.32: culorile care sunt date, documentele tiparibile,
`manual.js`), fiecare cu motivul ei.

De la K0 (culorile vechi, 06.12.2026, `CULORI_VECHI_2026-12-06.md`) `colors.js` citeste si `styles.css` pe declaratii (nu pe linii), in afara
blocului PALETA, si le imparte in exceptii pe selector exact (E1 jetoanele din `:root` / `.dark`, E2 `--mg` din `.man-g-*`, E3 `@media print`, E4
`.ghid-*`, E5 `mask-image`, E6 `box-shadow` cu negru transparent) si grupe de trecut pe roluri (G1 bara laterala, G2 umbre colorate si
suprapuneri, G3 turcoazul vechi, G4 suprafete / chenare / text, G5 stari scrise direct, G6 categorii). Fiecare grup are pragul lui in
`css_colors_limits.json`; `--check` pica daca un grup nu e egal cu pragul (o culoare noua il ridica, o culoare trecuta pe rol il coboara si
pragul se coboara in acelasi commit). Pragurile doar scad; tinta G1–G6 = 0. `--list` arata si declaratiile G1–G6 cu linia lor. De la K7 o culoare
scrisa direct inseamna orice forma: hex, rgb / rgba, nume CSS (fara transparent / currentColor / inherit / initial / unset), hsl / hsla, hwb, lab,
lch, oklab, oklch, color(); color-mix() din jetoane nu se numara (test in suita, pe o foaie de stil temporara, o forma pe regula). La sfarsitul
grupului (K7, 06.12.2026): G1–G6 = 0, raman doar exceptiile E1–E6.

### Niciun zero rosu (cardurile KPI, 0.32 punctul 36)

```bash
node dev-tools/eu-tools/redzero.js dist             # capturi pe baza goala si pe demo, ambele teme, in .shots/, apoi verificarea
node dev-tools/eu-tools/redzero.js --check a.json   # doar verificarea, pe un shots.json existent
```

Un card KPI cu cifra 0 (0, 0 %, 0,0, 0 kg, 0/12) nu are voie sa fie alarma sau avertisment: nici clasa (`k-al`, `k-av`), nici
culoarea calculata a cifrei sau a bordurii (valorile de alarma si avertisment din blocul PALETA). Iese cu 1 si listeaza cardurile.
Capturile stau in `dev-tools/eu-tools/.shots/` (neversionat); suita (`test_xdr_engine.js`) le verifica singura cand sunt mai noi
decat sursa, altfel scrie ca a sarit testul. Culoarea fiecarui card vine din `kcState` (helpers.js), dupa regulile si tabelul din
`KPI_CARDS_0.32.md` — un card nou se trece intai acolo. Capturile vad doar paginile din meniu (nu taburile Termene, ATP, UV si nici
panoul „Detalii ECDC”); acolo raspund regula din cod si testul static.

### Contrastul textului, pe surse (0.32, pentru 0.33)

```bash
node dev-tools/eu-tools/contrast.js dist /tmp/contrast.json 3497   # paginile din meniu si filele lor secundare (1.0+ J4-0), ambele teme, demo-ul englezesc
```
De la 1.0+ J4-0 (cererea lui Fable la J3) unealta deschide si filele secundare ale fiecarei pagini, cu acelasi filtru ca `capture.js` (onclick-urile
cu tab / view, fara stergere, export, import, salvare, reset): cheia rezultatului e `tema/pagina [onclick]`. Pe demo: 101 vederi, dintre care 51 de
file, ~2 minute. Proba: pe 42879ca gaseste cele 5 texte „N remaining” de pe fila „Raportari / Termene” (3,64:1 pe .pn), pe care rularea fara file nu
le vedea; pe J4-0, 0.

Numara textul sub pragul aplicatiei (deschis 4,5:1, intunecat 6,35:1) si il grupeaza dupa regula din `styles.css` care ii da
culoarea (cu linia) si dupa regula fundalului; culorile inline se grupeaza dupa valoare. Compune fundalurile semitransparente,
sare peste gradiente si peste textul format doar din emoji. Cascada e aproximata (ultima regula potrivita, `!important` inainte),
destul ca sa arate ce merita reparat. Masuratoarea de la sfarsitul lui 0.32: `CONTRAST_0.32.md`.

## Regulile de metoda din profil, prin click (0.40, M2)

```bash
node dev-tools/eu-tools/methods_click.js dist 3571                               # editia EU, demo EN: fara profil, apoi cu profiles/RO.json
```

Editia EU: intai fara profil (regulile europene), apoi Configurare → Tara → `Importa fisier` (`profiles/RO.json`) → `Salveaza`, prin
butoanele cardului; aceleasi pagini trebuie sa arate regulile romanesti, in ambele limbi. Pe fiecare regula din sectiunea `methods`: fisa
de caz din IAAM (documentul Word: Figura 2 sau campurile ECDC), cardul „nedeterminate” / „asociere necunoscuta” din Registrul ICD,
Directiva 2010/32/UE pe pagina Expuneri, butonul ghidului de biocide (Biocide, Rapoarte), nota „Instructiunea 6.226/2024” de la Deseuri,
data nasterii si sexul din CNP la importul de laborator (un CNP sintetic, construit in script) si nota de protectia datelor. Plus randurile
noi din card (implicitul editiei, valorile listei inchise) si valorile citite din fisier. Editia RO: o singura trecere, regulile romanesti.
Iesire 1 daca pica ceva.

## Trecerea de la CPIAAM Management, prin click (0.40, M5)

```bash
node dev-tools/eu-tools/migrate_click.js <checkout cpiaam-management> dist 3590 <backup_out.json>
node dev-tools/eu-tools/capture.js dist <out.json> 3591 <backup_out.json> --profile profiles/RO.json
```

`migrate_click.js`: CPIAAM publicat (ex. `29f5050`, 14.27) cu demo-ul romanesc, backup-ul lui (`expAll`, scris in `<backup_out.json>`), importul in
editia EU din wizard (aceleasi inregistrari pe store), restaurarea din Configurare (mesajul „… din CPIAAM Management”), profilul RO prin cardul Tara,
sectiunea 10 a paginii Securitate in ambele limbi. `capture.js … --profile <fisier>`: dupa import salveaza profilul ca butonul „Salveaza” din card
(profilul, configurarea, raportarile in Calendar), apoi capteaza. Comparatia cu captura lui 14.27 si clasificarea: `MIGRARE_0.40.md`.

## Comutatoarele de structura si codul mort (0.41)

Dupa 0.40 M7 `profileOn()`, `acSkel()`, `atpEuEd()`, `migOn()`, `_xdrPfOn()`, `MAN_IF.euDates` / `currency` si copiile lor locale (`_euEd`, `_skel`,
`_pf`, `prof`) sunt constante; 0.41 scoate ramurile de sub ele (`CURATARE_0.41.md`). Doua masuratori, care trebuie sa se confirme una pe alta:

```bash
# 1. static: aparitiile comutatoarelor (C), ramurile moarte (R), definitiile moarte (D); garzile D1 listate separat
node dev-tools/eu-tools/dead_switch.js --list                 # --check C,R,D = criteriul 9 al fiecarui punct (0.40: 145,39,15; dupa P8: 0,0,0)
node dev-tools/eu-tools/dead_switch.js --json /tmp/ds.json
# 2. la rulare: acoperirea V8 a paginii in uneltele existente, fara sa le schimbe
export COV_OUT=/tmp/cov NODE_OPTIONS="--require $PWD/dev-tools/eu-tools/cov_preload.js"
node dev-tools/eu-tools/capture.js dist /tmp/en.raw 3711 dev-tools/demo_data_en.json      # si celelalte: ac_click, atp_click, methods_click ...
unset NODE_OPTIONS
node dev-tools/eu-tools/covsum.js /tmp/cov /tmp/ds.json [src/js/autocontrol.js]           # iesire 1 daca ceva din R / D a rulat
```

`dead_switch.js` parseaza `src/js` (acorn), considera comutatoarele constante si gaseste ramurile pe care nu se mai intra (if / ?: / && / ||, „acelasi
test dupa un if care a iesit cu return”, plus starea declarata a paginii Autocontrol: `else if(_autoTab==='probe')` din `rAuto`), apoi, prin punct
fix, functiile si variabilele la care toate referintele sunt in cod mort (numele din `onclick`-urile scrise ca text conteaza; CHANGELOG nu). Garzile
D1 (`typeof _seedEn==='function'?…:COUNTRY.app.defaultLang==='en'` si `_seedEn()` insusi) raman: protejeaza contextele care incarca un fisier fara
config.js (lis_shape, `ro_suite`, generatoarele demo). `covsum.js` potriveste scripturile paginii cu fisierele din `src/js` dupa lungime si inceput,
deci un alt build sau CPIAAM (in `migrate_click`) nu se amesteca. La 0.40 (`7c369ba`): 145 / 39 / 15, si nimic din R / D n-a rulat in cele doua
capturi si in `ac_click`, `atp_click`, `methods_click`, `migrate_click`, `date_typing`.

## Logica pura, fara browser (0.42)

`app_ctx.js` incarca toata aplicatia intr-un context `vm`: fisierele din `src/index.html` in ordinea lor, fara `init.js` (singurul care porneste
ceva la incarcare), cu stub-urile masurate la investigatie (`INVESTIGATIE_0.42.md` §1.1). ~0,3 s pe context; un context pe varianta, refolosit.

```bash
node dev-tools/test_pure.js           # singur (isi pune TZ=Europe/Bucharest); suita il cheama ca proces copil si ii aduna numarul
```

```js
const { appCtx } = require('./dev-tools/eu-tools/app_ctx.js');
const en = appCtx({ lang: 'en' }), ro = appCtx({ lang: 'ro', profile: 'RO' });   // profile: 'RO' = profiles/RO.json salvat ca in card
en.$('parseDate("15.03.2026")');                                                 // o expresie in context (const / let sunt vizibile)
en.at('2026-03-28T22:30:00Z', () => en.$('todayISO()'));                         // ceasul fixat (ca withDate din suita)
```

Testele noi pe functii pure se scriu in `test_pure.js`, pe contextul complet, nu pe felii taiate din sursa (D1b: feliile vechi din `test_xdr_engine.js`
raman). Un defect gasit de un test se declara in `PURE_KNOWN` (valoarea de azi, motivul, data, cine a decis; D2): testul scrie valoarea corecta, iese
„cunoscut” doar cu exact valoarea declarata si pica la orice alta, inclusiv la reparare, pana se scoate intrarea.

## Documentele Word ale rapoartelor, inainte si dupa (0.43, T0)

Captura de regresie nu vede documentele Word. `trim_probe.js` genereaza pe demo Raportul trimestrial (trimestrele cerute; de la 0.43 T2 si varianta „ca proces-verbal
de sedinta”, `T<q>_PV.docx`), Raportul Anual si PV-ul anual (`PV_Anual.docx`, pe scheletul comun `_pvSkeleton`), prin
pagina, si scrie pentru fiecare documentul, textul (un paragraf sau un rand de tabel pe linie, celulele cu „ | ”), imaginile (latime x inaltime,
marimea) si titlurile (H1 / H2 dupa forma lui `wH1` / `wH2`, care nu au stil Heading). Comparatia e pe multimea liniilor, nominal.

```bash
node dev-tools/eu-tools/trim_probe.js dist 3791 dev-tools/demo_data.json <out_inainte> 2026 2,3              # romana
node dev-tools/eu-tools/trim_probe.js dist 3792 dev-tools/demo_data_en.json <out_en> 2026 2,3 --lang en     # engleza
node dev-tools/eu-tools/trim_probe.js --diff <out_inainte> <out_dupa>                                        # liniile scoase / adaugate, imaginile, titlurile
```

Ruleaza pe build-ul commitului anterior (un `git worktree` construit) si pe cel nou, cu aceleasi date. Datele sunt sintetice (demo); in `<out>` nu
iese nimic altceva. Testele pe text ale generatorului (fara browser) stau in `test_pure.js` („0.43 T0”), pe fixturi.

## Cronologia IAAM prin click (0.43, L)

`tl_click.js` (din sondajul investigatiei 0.43, §6) deschide cronologia de pe pagina IAAM in modurile „Luna” (luna in curs, de la ziua 3, ca in sondaj) si
„An”, la 1 400 si 390 px, si masoara: latimea si capetele antetului fata de pista (`.tl-lane`; pe un build de dinainte de L, `.tl-track`, ca etalon),
coloana Status sub antetul ei, derularea laterala a paginii (regula 0.11) si, la 390 px, derularea din interiorul componentei cu bifa si pacientul fixe la
stanga. Pe cazul demo C.M. (`iaam_demo_2026_009`, 26.02–24.03.2026): inceputul si sfarsitul barei de internare in procente din an (56 / 365 si 83 / 365),
`title` pe fiecare bara, click pe bara de internare / infectie / antibiotice -> pasul 2 / 3 / 6 (`_iaamStep` 1 / 2 / 5), click pe nume -> pasul 1, liniile
anului (11, din care 3 de trimestru). Iese cu 1 la o verificare picata (doar pe un build cu `.tl-lane`); `--shots <dir>` scrie componenta in ambele teme.

```bash
node dev-tools/eu-tools/tl_click.js dist 3611 dev-tools/demo_data_en.json [--json out.json] [--shots <dir>]
```

Geometria pe zile (`_tlPos`, `_tlRanges`, `_tlLane`, `_tlGrid`) are testele ei in `test_pure.js` („0.43 L”).

## Randul salvat, prin click (1.3)

`save_click.js` deschide, pe 17 liste (IAAM, Probe, ATP, UV, Focare, ICD, Expuneri, Instruire, Documente, PPS, Consum, Avizari, Biocide, Alerte XDR, Harta
de risc, Audituri, Termene), prima inregistrare cu butonul ei, o salveaza si cere: un singur rand luminat (`sv-row`), pe ecran, mesajul cu bifa si fara
explicatie. Apoi situatiile: proba noua, „Salveaza + Noua” de doua ori, alt an, filtru, grupa pliata, pagina fara lista, setari, „miscare redusa”, engleza.

```bash
node dev-tools/eu-tools/save_click.js dist 3601 1    # si 2, 3, in paralel; fara ultimul parametru, toate
```

## Stergerea si „Anuleaza”, prin click (1.3)

`del_click.js` sterge, pe 18 liste, prima inregistrare cu butonul ei si cere: in baza a ramas doar marcajul, mesajul are „Anuleaza”; dupa „Anuleaza”
inregistrarea e identica cu cea dinainte (in afara de marca de timp), iar randul ei e luminat. Apoi situatiile: mesajul expirat, mouse-ul pe mesaj, un
formular deschis, inregistrarea schimbata intre timp, lotul de laborator, „miscare redusa”, engleza. Cu doua calculatoare: scenariul `undo` din `sync2`.

```bash
node dev-tools/eu-tools/del_click.js dist 3602 1    # si 2, 3, in paralel; fara ultimul parametru, toate
```

### Lista care se deschide din cifra (`cifra_click.js`)

Pe demo, pe fiecare pagina cu poveste: apasa fiecare cifra si cere ca lista de sub card sa fie una singura, barele si randurile sa se adune la cifra, calculul
unui procent sau al unei rate sa dea cifra, randul sa deschida inregistrarea, legatura de jos sa duca in tabelul paginii, iar Escape, X si a doua apasare sa
inchida lista si sa lase focusul pe cifra. O cifra noua din `stBox` cu `open` intra singura; paginile sunt in `PAGES`.

```bash
node dev-tools/eu-tools/cifra_click.js dist 3603 ro              # toate paginile; en = engleza
node dev-tools/eu-tools/cifra_click.js dist 3604 ro iaam,xdr     # doar cele atinse
```

### Anul pe scurt (`anscurt_click.js`)

Pe demo, prin butonul din vederea „Situatia”: cele 23 de ecrane pe capitolele lor, tastele (sagetile, spatiu, Home / End, Escape), focusul prins in fereastra si intors pe
buton, barele de jos, „Deruleaza singur” si oprirea lui, printarea (cate o pagina pe ecran, in culorile modului deschis si din modul intunecat), un an fara
date, ferestrele de 1366, 1920 si 1024 px, telefonul si nicio scriere in baza. Cifrele ecranelor se verifica in `test_pure.js`, numarate separat din fisierul demo.

```bash
node dev-tools/eu-tools/anscurt_click.js dist 3603 ro     # si en
```

### Alarmele de la clopotel (`alarms_click.js`)

Pe demo, cu ceasul la 05.10.2026, 08:40 (si o alerta XDR sintetica fara data raportarii): treptele, ordinea, numarul de pe clopotel; „Finalizeaza” si
„Anuleaza” pe un termen si pe o masura de focar, cu statusul citit din baza; „Amana” (configurarea si inregistrarea neschimbate, nota de pe „Astazi”,
„Adu inapoi”, revenirea a doua zi); „Deschide” pe fiecare fel; „nou”; Escape si click in afara; telefonul (butoane de 44 px). ~45 s.

```bash
node dev-tools/eu-tools/alarms_click.js dist 3604 ro    # apoi en; ALM_DEBUG=1 scrie randurile
```

### De cand ai lipsit (`absent_click.js`)

Pe demo-ul romanesc, cu ceasul mutat: prima folosire fara card; dupa o absenta, cardul de pe „Astazi” cu ce au adaugat colegii (cine si cand), completat de
sincronizare; clicul pe rand deschide lista cu randurile luminate; „Am vazut”, reincarcarea, alt utilizator pe acelasi calculator, absenta sub o ora, engleza,
„miscare redusa”. Verifica si ca ora ultimei folosiri nu ajunge in configurarea care pleaca in fisier.

```bash
node dev-tools/eu-tools/absent_click.js dist 3603
```

## Cifrele care se leaga intre pagini si documente (1.0, G0-a)

`crossnum.js` citeste o captura a demo-ului englezesc (`capture.js` + `normcap.py`) si fisierul demo, si verifica pe 20 de indicatori (cazurile IAAM si
rata lor, pe an si pe trimestru, zilele-pacient, externarile, probele de autocontrol si conformitatea, deseurile, DDD / 100 zile-pacient, % Access,
auditurile, instruirile, focarele, MDR) ca fiecare pagina, tab si document Word care arata indicatorul da aceeasi cifra ca numaratoarea „bruta” din
fisier (fara functiile aplicatiei; pentru DDD si AWaRe, pe care le calculeaza doar aplicatia, unitatile se compara intre ele). Fiecare extractor e o
eticheta din text: unul care nu gaseste nimic („NEGASIT”) inseamna ca s-a schimbat eticheta si trebuie actualizata unealta, nu aplicatia.

```bash
node dev-tools/eu-tools/crossnum.js /tmp/en.json dev-tools/demo_data_en.json [2026] [3] > crossnum.json   # cod 1 daca un indicator nu se leaga
```

Pe JSON: `mismatch` (valorile diferite de numaratoarea bruta) si `formats` (aceeasi valoare scrisa diferit, de exemplu „44717” si „44,717”).
Captura proaspata ruleaza pe ceasul real: dupa 30.09.2026 anul demo-ului e „in curs”, deci comparatiile cu anul anterior merg pana la luna de azi.

`capture.js` (de la 1.0 G0-a) raspunde la promptul listei lunare a expunerilor cu ultima luna din 2026 care are expuneri: luna propusa de aplicatie e
luna trecuta a ceasului real, iar din octombrie lista iesea goala si documentul disparea din captura.

## Drumul unui cititor nou (1.0, G0-a)

`ecdc_path.js` face ce face cineva care primeste linkul si fisierul demo: browser curat (en-GB, 1366×800), primul ecran, „Skip setup — Load saved data”,
fisierul, apoi scrie ce vede (anul din bara, pagina, bannerele, pastila de sincronizare, clopotelul) in `log.txt`, cu dialogurile, erorile de pagina si
orice cerere spre alta gazda, plus trei capturi de ecran.

```bash
node dev-tools/eu-tools/ecdc_path.js dist dev-tools/demo_data_en.json <out_dir> 3631 [2027-02-15T10:00:00|-] [nofsa|fsamock]
```

Ceasul fixat arata aplicatia la o data dupa demo. Chromium headless nu deschide selectorul File System Access, deci drumul pe care il vede un utilizator
de Chrome (fisierul legat ca fisier de sincronizare) se citeste din cod; `nofsa` scoate `showOpenFilePicker` si urmeaza calea cu `<input type=file>`
(Firefox, Safari), pe care o vede si unealta.
`fsamock` (1.0 G0-d) pune in locul selectorului unul care intoarce fisierul demo ca handle, deci si calea Chrome / Edge se vede prin click: dupa import
`log.txt` spune anul din bara, banda demo, fisierul de sincronizare din configurare (`sync_file`) si daca s-a salvat un handle (pana la G0-d fisierul demo
devenea fisier de sincronizare).

## Marcajul demo pe toate caile de import (1.0, G0-f)

`demo_click.js` trece prin butoane: wizard-ul cu fisierul demo; Configurare → Date → „Reconnect to an existing file” cu un fisier real, cu date
locale, si „schimba fisierul” (copia de siguranta prin selectorul simulat); acelasi drum inapoi spre demo; apoi baza golita si „Reconnect” cu
demo-ul fara date locale. Pe fiecare pas verifica banda, marcajul, fisierul legat (in memorie, in configurare si salvat) si anul din bara, si
dupa o reincarcare. Selectorii de fisier sunt simulati (Chromium headless nu ii deschide); un handle simulat nu se poate salva in IndexedDB,
deci „salvat” e verificat doar acolo unde trebuie sa lipseasca. Pasul 2c (1.0 G5-c): cu datele spitalului si fisierul real legat, „Merge data”
cu demo-ul se refuza — mesajul, nicio inregistrare din demo in baza (demo-ul pasului are una in plus, `demo_only_g5c`), legatura si numele fisierului raman cele de dinainte.

```bash
node dev-tools/eu-tools/demo_click.js dist dev-tools/demo_data_en.json 3652      # iese cu 1 daca pica ceva
```

`notif_click.js` (1.0 G5, 3a): un termen depasit, un document expirat si un produs biocid cu aviz expirat, cu nume care contin etichete HTML; click
pe clopotel: niciun element injectat in pagina, numele ca text; caseta de alarme a dashboard-ului le scrie o singura data escapate. Pe 673c489 pica
(cele trei elemente injectate exista). Punctul 2a (G5): titlurile butoanelor zi/noapte, salvare, back-up din bara de sus, in romana si in engleza,
dupa o repornire (pe fde7b90 pica in romana).

```bash
node dev-tools/eu-tools/notif_click.js dist 3861      # iese cu 1 daca pica ceva
```

`calgen_click.js` (1.0 G5-j): ceasul la 15.02.2027, demo-ul englezesc importat prin wizard; bara ramane pe anul fisierului (2026, N1), dar instantele
termenelor din 2027 exista fara reincarcare, fara marca de timp; reincarcarea nu adauga nimic (acelasi numar de termene si de termene depasite in
clopotel); o instanta stearsa nu revine la o noua generare. Pe ac4af8b pica (instantele din 2027 apar abia la reincarcare: 137 -> 201 de termene).

```bash
node dev-tools/eu-tools/calgen_click.js dist 3871      # iese cu 1 daca pica ceva
```

`bio_click.js` (refacerea vizuala, J2b; W1): pagina Biocide pe demo-ul englezesc, cu ceasul la 20.02.2027 (doua avize expirate, unul care expira
in 18 zile). Numarul de pe fiecare pastila de tip = produsele afisate dupa click; un rand de grup pe tip, cu numarul de produse de sub el;
„+ Movement” deschide dialogul de inregistrare noua cu produsul ales si producatorul din catalog, fara sa deschida cardul; banda avizelor
(alarma, ambele numere), „Show only these” / „Show all” / Reset; fara aviz expirat sau care expira banda lipseste; etichetele tipului pline,
>= 4,5:1 in ambele teme.

```bash
node dev-tools/eu-tools/bio_click.js dist 3881      # iese cu 1 daca pica ceva
```

`dash_click.js` (refacerea vizuala, J3): dashboard-ul pe demo-ul englezesc, cu ceasul la 20.02.2027. W3: „Necesita atentie” are grupurile in
ordinea fixa (termene depasite, documente expirate, avize de biocid expirate, avize care expira), al patrulea pe avertisment; numarul fiecarui
grup = elementele lui (un rand de sablon numara aparitiile); grupurile pliate la deschidere (1.3, dash_azi.js), un clic pe un nume duce unde ducea;
cu doar avertismente, un singur grup. 1.3: ce s-a terminat apare bifat la intoarcere si pleaca la vizita urmatoare; „Personalizeaza” ascunde salutul. „Ward sheet” pe „By ward” deschide fisa sectiei in fereastra
ei, pe o singura pagina A4 (PDF), fara nicio initiala de pacient.

```bash
node dev-tools/eu-tools/dash_click.js dist 3901      # iese cu 1 daca pica ceva
```

`esc_probe.js` si `esc_static.js` (1.3): textul din date se afiseaza ca text, niciodata ca marcaj HTML:
fiecare text salvat trece prin `esc()` acolo unde intra intr-un sir HTML, iar argumentele
handlerelor prin `_jsArg()`. Functiile care intorc un nume (`rSec`, `rProbe`, `atbLabel`, `fmtDate`, `cpv`, `phDir`, `_team` ...) raman text simplu,
pentru ca le folosesc si documentele Word: scaparea se face la locul de afisare.
- `esc_static.js` (in suita, sub o secunda) citeste codul: orice functie de nume, `CFG.<cheie>` sau camp de text al inregistrarilor (dupa demo) pus
  intr-un sir HTML fara `esc()`, si cand trece intai printr-o variabila locala. Semnaleaza si `esc()` pus unde nu e marcaj: in codul unui handler
  (acolo `_jsArg`) sau intr-un mesaj (`confirm`, `showToast`, `logActivity`), unde s-ar vedea `&amp;`. Un loc fara text din date se trece in `OK`, cu motivul; o intrare ramasa fara loc in cod e si ea semnalata.
- `esc_probe.js` (in afara suitei) e dovada in pagina: fiecare camp al fiecarui store si al configurarii poarta pe rand un semn inofensiv, apoi se
  deschid paginile, filele, dialogurile, starile din `dlg_registry.js`, previzualizarile de import, paginile tiparibile,
  cautarea, notificarile, jurnalul de activitate si mesajul „IAAM anterioara” din fisa.
  Semnaleaza semnul ajuns element sau atribut, un handler inline care nu mai e JavaScript valid si `esc()` pus de doua ori.
```bash
node dev-tools/eu-tools/esc_static.js
for i in 0 1; do node dev-tools/eu-tools/esc_probe.js dist 403$i --batch $i/2 --only pagini & done; wait     # la fel --only dialoguri
node dev-tools/eu-tools/esc_probe.js dist 4032 --batch 0/1000 --only registru --demo demo_data_en.json --lang en
node dev-tools/eu-tools/esc_probe.js dist 4032 --batch 0/1000 --only alte          # importuri, tiparibile, cautare, notificari
node dev-tools/eu-tools/esc_probe.js dist 4032 --batch 0/1000 --profil --only pagini   # si textele profilului de tara
```

`cauta_click.js` (1.3): cautarea rapida din bara de sus (`cauta.js`), din tastatura si prin click, pe demo-ul englezesc. Numarul de pe fiecare rand
(sectii, germeni, probe) = randurile listei deschise; formularele noi, setarile, sectiunile paginii Securitate; cardul nesalvat din Configurare se
intreaba o data; baza neschimbata; bara nu capata un rand in plus intre 1920 si 390 px. Logica (`cqFind`, pura) e in `test_pure.js`.

```bash
node dev-tools/eu-tools/cauta_click.js dist 3991      # iese cu 1 daca pica ceva
```

`iaam_click.js` (refacerea vizuala, J4a; W2): lista cazurilor IAAM pe demo-ul englezesc. Doua grupuri de pastile, Completare si MDR, cu toate valorile de
azi; numarul de pe fiecare pastila = randurile listei dupa click, si in combinatie (cu celalalt grup si cu o sectie aleasa); Reset le scoate; luna
scrisa o data pe serie; „Edit” cu text deschide fisa; un singur card plin (Total cases), fara stare.

```bash
node dev-tools/eu-tools/iaam_click.js dist 3911      # iese cu 1 daca pica ceva
```

`iaam_form_click.js` (1.4): formularul de caz IAAM prin click, pe demo-ul romanesc cu profilul Romaniei. Un caz nou nu are niciun raspuns pus dinainte;
intrebarile legate apar si dispar fara sa stearga ce s-a scris; datele imposibile opresc salvarea la pasul lor; dupla inregistrare e recunoscuta; cele 99
de cazuri din demo, redeschise si salvate, raman la fel in afara campurilor declarate in unealta. Fisele Word pe un caz fara raspunsuri: `test_pure.js`.

```bash
node dev-tools/eu-tools/iaam_form_click.js dist 3921      # iese cu 1 daca pica ceva
```

`tabele_click.js` (1.4): tabelele mari prin click, in romana si in engleza. Antibiograma pe Gram (numarul de pe pastila = randurile, fiecare antibiotic
exact deasupra coloanei lui, cifrele matricei, marcarea sub mouse), lista IAAM (coloanele alese, tinute minte pe calculator), consumul („Schimbare” =
diferenta celor doua coloane, pastilele) si antetul lipit la jumatatea tabelelor lungi.

```bash
node dev-tools/eu-tools/tabele_click.js dist 4931      # iese cu 1 daca pica ceva; ~1 minut
```

`foc_click.js` (J4g): pagina Focare prin tastare reala in campul de cautare — focusul si cursorul raman in camp dupa fiecare litera, lista se filtreaza.
Pe 1ab638f pica (campul pierde focusul dupa prima litera).
De la 1.3 si focarul derulat zi cu zi (`foc_derulat.js`, `play.js`): oprit pe ultima zi, Play de la inceput cu masurile ascunse, Pauza, bara de timp din tastatura,
textul unei zile, oprirea la schimbarea paginii.

```bash
node dev-tools/eu-tools/foc_click.js dist 3931      # iese cu 1 daca pica ceva
```

`masuri_click.js` (23.12.2026): povestea unei masuri (`masuri.js`), pe demo-ul englezesc — lista de pe Obiective si filtrele ei, povestea cu derularea lunilor,
iconita de pe randul instruirii, alegerea a ce se urmareste dupa instruire (salvata), intrarea din meniu, telefonul. Regulile comparatiei se verifica in
`test_pure.js`, sectiunea „povestea unei masuri”.

```bash
node dev-tools/eu-tools/masuri_click.js dist 3541      # iese cu 1 daca pica ceva
```

`tz_dates.js` (dupa verificarea J2, 03.12.2026): **functiile de data pe fusuri reale**. `test_pure.js` isi pune singur `TZ=Europe/Bucharest`, deci nu
poate verifica alte fusuri. Unealta deschide `dist` in Chromium cu `timezoneId` pe 8 fusuri (Europe/Bucharest, UTC, America/New_York, America/Los_Angeles,
Asia/Tokyo, Asia/Kolkata, Australia/Adelaide, Pacific/Auckland), fixeaza ceasul la 9 ore locale (00:00 … 03:30, 12:00, 22:30 … 23:59) in 12 zile (schimbarea
orei in Europa, America si Noua Zeelanda, sfarsit de luna si de an, 29 februarie) si compara `todayISO`, `dateISO`, `todayStart`, `parseDate`, `_dlDaysLeft`,
`bioAvizState`, `yearLastMonth`, `monthsComplete` cu asteptarile calculate in Node din calendarul local (`Intl.DateTimeFormat` pe acelasi fus). La 03.12.2026:
13 752 de verificari, 0 picate, ~6 s. Proba ca prinde defectele: cu `todayISO` pe `toISOString()` si `_dlDaysLeft` fara miezul noptii local pica 569.
Un fus anume se da ca argument; la o functie de data noua, se adauga in unealta.

```bash
node dev-tools/eu-tools/tz_dates.js dist 3891                       # 8 fusuri; iese cu 1 daca pica ceva
node dev-tools/eu-tools/tz_dates.js dist 3891 Pacific/Chatham UTC   # alte fusuri
```

`page_geo.js` (J5, 03.12.2026): **asezarea unei pagini, element cu element, in doua build-uri.** Pentru fiecare element vizibil din `#app-mn`:
cutia (x, y, latime, inaltime), fontul, greutatea, culoarea si fundalul, pe demo-ul englezesc, tema luminoasa, la 1280 si 390 px. Captura de text nu
vede CSS-ul, iar `contrast.js` vede doar textul sub prag; cand stilurile de pe element trec pe clase, o clasa poate pierde in fata unei reguli comune
care vine mai tarziu in `styles.css` (`.ib`, `.pn`, `.fg textarea`, `.dt td`) si elementul se muta sau isi schimba fontul fara nicio diferenta de text.
La J5 a gasit trei astfel de abateri si fonturile ridicate nedeclarate. Spune cate elemente difera (pe feluri) si cate cutii s-au mutat; o pagina
neschimbata da `cutii mutate: 0`. Un card plin nou = diferente doar de culoare pe elementele lui. Iese cu 1 cand numarul de elemente difera.

```bash
node dev-tools/eu-tools/page_geo.js <distA> <distB> xdr --tab "_xdrTab='mdr'" --list 5
node dev-tools/eu-tools/page_geo.js <distA> <distB> consum_atb --open-panels --w 1280
node dev-tools/eu-tools/page_geo.js <distA> <distB> autocontrol --tab "_autoType='home';_autoTab='planificare'" \
  --after "document.querySelectorAll('#app-mn details').forEach(d=>d.open=true)" --full
```

`--after "<js>"` ruleaza dupa randare (deschide continutul pliat, ca sa fie masurat si el); `--full` compara si restul proprietatilor pe care le
poate purta un stil mutat pe clasa (padding, margin, chenare, colturi, opacitate, cursor, overflow, display, aliniere, flex, gap, white-space,
line-height, list-style, user-select, transition, visibility, position, text-transform, letter-spacing). Amandoua de la J6.

De la J8, pentru vederile care nu sunt in `capture.js`, `contrast.js` sau `shots.js` (wizard-ul, pagina Securitate, dialogurile): `--root <selector>`
masoara sub alt element decat `#app-mn` (`#mov`, `#wiz-ov`, `#postwiz-ov`), iar pagina `-` nu navigheaza (vederea se deschide din `--after`);
`--text <dir>` scrie textul vazut al radacinii pentru fiecare build (`A_` / `B_<latime>_<tema>_<limba>.txt`) si spune daca e identic; `--dark` si
`--lang ro|en` aleg tema si limba.

```bash
node dev-tools/eu-tools/page_geo.js <distA> <distB> - --root "#wiz-ov" --after "showWizard();renderWizStep(3)" --text /tmp/wiz --dark --lang ro
node dev-tools/eu-tools/page_geo.js <distA> <distB> - --root "#mov" --after "showFileLocationModal()" --text /tmp/dlg --full
```

`cfg_dirty_click.js` (J8a, 05.12.2026): **marcajul „nesalvat” din Configurare, prin tastare reala.** Pe fiecare fila si pe fiecare card cu buton de
salvare si cu un camp urmarit de `_cfgDirtyInit`, scrie in camp (un caracter / alta optiune / o data) si verifica: cardul primeste `.cfg-dirty` si
eticheta „unsaved” / „nesalvat”, `_cfgHasDirty()` e adevarat, navigarea intreaba (refuzul lasa Configurarea si cardul nesalvat; la ultimul card de pe
fila, acceptul pleaca). Nu salveaza nimic. Pe o copie cu `_cfgHasDirty` mereu fals pica 16 din 17. De la J8a2 deschide grupele pliate din
„Introducere date” inainte de proba (40 de verificari pe demo-ul englezesc).

```bash
node dev-tools/eu-tools/cfg_dirty_click.js dist 3701      # iese cu 1 daca pica ceva
```

`cfg_toggle_click.js` (J8a2, 05.12.2026): **comutarile din Configurare facute din cod prin `.style.*`, prin click real**, dupa mutarea stilurilor pe
clase (elementele comutate isi pastreaza proprietatea pe element, corectura 3 a lui Fable): grupele de aplicabilitate a probelor (click ascunde
randurile si pune ►, al doilea click le arata si pune ▼), formularul categoriei IPC („+” il arata, Anuleaza il ascunde), resetul complet (Ctrl + click
pe titlul cardului de stergere il arata), antetele de grupa si sagetile din „Introducere date” (un card pliat se deschide si se inchide din titlu),
formularul AI (un furnizor scrie campurile, golul le sterge). Un click imposibil e o verificare picata. Pe o copie cu `display:none` pe clasa a
formularului IPC pica 2.

```bash
node dev-tools/eu-tools/cfg_toggle_click.js dist 3703 dev-tools/demo_data_en.json en   # si „ro”; iese cu 1 daca pica ceva
```

`wiz_click.js` (J8b, 05.12.2026): **wizard-ul si fereastra de dupa el, prin click real.** Pasii 1–4 (Continua; „+” adauga un rand de sectie /
persoana, cosul il scoate; alegerea din lista scrie numele), pasul 5 (click pe fiecare optiune o alege si ii da chenarul calculat, eticheta flex cu
cursor pointer), „Sari peste” spre pasul 7, apoi Termenii (butonul Continua dezactivat si estompat, bifa il activeaza, Continua deschide sfaturile).
Nu apasa butonul final (ar rescrie configurarea demo-ului). Pe o copie cu eticheta optiunii fara `display:flex` si cu opacitatea butonului
nescrisa din cod pica 4. Vederile wizard-ului nu sunt in `capture.js` / `contrast.js`: asezarea se masoara cu `page_geo.js - --root "#wiz-ov"
--after "rerunWizard();renderWizStep(N)"` (si `--root "#postwiz-ov" --after "showPostWizard()"`), in ambele limbi si teme.

```bash
node dev-tools/eu-tools/wiz_click.js dist 3704 dev-tools/demo_data_en.json en   # si „ro”; iese cu 1 daca pica ceva
```

`help_click.js` (J8c, 05.12.2026): **Ajutor, Versiuni, Despre si Termeni prin click si tastare reala.** Cautarea in intrebari si in glosar (un
cuvant inexistent ascunde tot si arata mesajul „nicio ...”, golirea readuce lista, un cuvant existent lasa cateva), „Ruleaza diagnostic” (caseta
apare cu continut), butoanele „Detalii tehnice” din Versiuni (daca exista; in dist notele sunt scoase), legatura din Despre spre Securitate,
textul termenilor (`termsText()`) pe pagina Termeni; de la J8d si pagina Securitate (cele 11 sectiuni, bifa „Verifica automat versiunea”
in ambele sensuri, legatura spre cardul „Protectia datelor”). Pe o copie cu `display:none` mutat pe clasa la cele doua mesaje „nicio ...” pica 2.

```bash
node dev-tools/eu-tools/help_click.js dist 3705 dev-tools/demo_data_en.json en   # si „ro”; iese cu 1 daca pica ceva
```

`sync_dlg_click.js` (J8e, 05.12.2026): **dialogurile de sincronizare, meniul utilizatorului si bannerul atasamentelor, prin click real.** Fiecare
dialog (locatia fisierului, „Deschide fisier”, previzualizarea fisierului, detaliile unei sincronizari, istoricul gol si plin, o intrare din istoric)
se deschide si se inchide pe X, pe Escape si pe click in afara; in „Deschide fisier” mouse-ul peste o optiune ii coloreaza chenarul (info / ok / warn)
si iesirea il pune inapoi pe `--brd`; meniul utilizatorului se deschide din pastila si se inchide la click in alta parte; bannerul apare cu butonul
de reconectare si X il scoate. Raportul de sincronizare e sintetic. Pe o copie fara `onmouseout` pe optiuni pica 1.

```bash
node dev-tools/eu-tools/sync_dlg_click.js dist 3706 dev-tools/demo_data_en.json en   # si „ro”; iese cu 1 daca pica ceva
```

`mig_used_click.js` (1.3): **backup CPIAAM pe un calculator unde aplicatia a fost deja folosita**, cu un fisier real (OPFS) legat: a doua fereastra
deschisa (importul cere inchiderea ei) sau deschisa in timpul importului, o reconectare lenta terminata dupa import, un fisier care nu se poate scrie, un backup fara o categorie. Cinci browsere in paralel, ~30 s:
`node dev-tools/eu-tools/mig_used_click.js dist <port> [windows|slow|locked|parts|own]`. Se ruleaza la orice schimbare in `impAll` / `syncUnlink`.

`mig_guide_click.js` (1.3, 23.12.2026): **trecerea de la CPIAAM Management, prin click real.** Un backup CPIAAM incarcat din wizard si din Configurare
deschide pasii (`showMigGuide`); „Creeaza fisierul” scrie un fisier nou, al aplicatiei, cu toate datele; un fisier de sincronizare CPIAAM ales din
greseala e refuzat in fereastra aplicatiei (`showGoNotice`, nu `alert`), cu legatura spre Securitate si date, sectiunea 10, si nu e scris niciodata;
numele fisierului CPIAAM venit din backup nu mai e retinut ca fisier de reconectat. In `sync2/boot.js` ferestrele astea apar in lista de dialoguri ca
`notice: …`.

```bash
node dev-tools/eu-tools/mig_guide_click.js dist 3711 ro [dir-imagini]   # si „en”; iese cu 1 daca pica ceva
```

`dlg_static.js`, `dlg_registry.js`, `dlg_geo.js`, `dlg_style_limits.json` (trecerea prin dialoguri, D0, 07.12.2026; conditiile 1–10 ale lui Fable, nota
`f77fdfa`): **fiecare dialog al aplicatiei, in fiecare stare, masurat element cu element si cu textul lui, in ambele limbi, ambele teme si ambele
latimi.** Etalonul trecerii D1–D5 (stilurile de pe element mutate pe clase): 0 diferente la toleranta 0 fata de commitul anterior; o schimbare de
aspect se declara si sta in commit separat.
- `dlg_static.js` (in suita): **lista dialogurilor vine din cod** — orice functie de nivel 0 care cheama `openM(`, pune un `<div>` creat de ea in
  `document.body` sau in `#app-mn`, face vizibil cu `.sh` alt element decat `#mov`, arata cu `style.display` un element din `src/index.html` sau
  insereaza un element cu id (meniul utilizatorului). La 8a1e7ac: 68 de functii (50 cu `openM`, 18 suprafete, bannere si meniuri). `--styles`:
  `style=` si `.style.cssText` pe fisier, egale cu pragul din `dlg_style_limits.json` (pragurile doar scad; `group` = grupul D1–D5 sau exceptia,
  `keep` = ce ramane pe element si de ce). `--classes`: clasele generate (definite sub o radacina din `ROOTS`: `#mov`, `#app-mn`, wizard-ul,
  bannerul atasamentelor; o radacina noua se adauga acolo) au loc in cod, iar orice clasa scrisa in cod intr-un `class=` / `className` / `classList`,
  din familia unei clase generate, are regula in `styles.css`; marcajele fara stil (cautate cu `querySelector`) si prefixele dinamice stau in `MARKER`,
  cu motivul.
- `dlg_registry.js` (in suita): pentru fiecare functie gasita, starile in care se deschide (nou, editare pe demo-ul englezesc, cei 10 pasi ai fisei
  IAAM in ambele, fiecare previzualizare de import pe un fisier SINTETIC scris in registru, filele, alegerea studiului PPS, pasii wizard-ului) sau,
  in `DECLARED`, motivul pentru care nu se deschide (la D0: niciuna). O functie noua care deschide un dialog si lipseste din registru pica suita,
  la fel o intrare care nu mai e in cod. La 8a1e7ac: 68 de dialoguri, 137 de stari (D0b: 146, cu cele noua stari ale fisei IAAM cerute de acoperire).
- `dlg_geo.js <dist> <iesire.json>`: o pagina pe limba si latime (en / ro x 1280 / 390, in paralel), fiecare stare masurata in tema luminoasa si in
  cea intunecata (verificat pe `body.dark`), tranzitiile si animatiile oprite. Pe element: cutia si proprietatile din `FULL` (padding, margin, cele
  patru chenare, colturi, contur, opacitate, cursor, overflow, display, alinieri, flex, gap, white-space, line-height, pozitie, z-index, umbra,
  transformare, fundal-imagine, font, decoratie …); pe stare: `innerText`. Fisierul tine **data si ora rularii** (ora Bucurestiului), data din pagina
  si md5-ul build-ului. `--only fn1,fn2`, `--group D1`, `--lang`, `--w`. `--moved <regex>`: **raportul de coliziuni** (conditia 6) — pentru clasele
  mutate de grup, fiecare proprietate pe care o declara si o regula de stare (`:hover`, `:focus`, `:active`, `:checked`, `:disabled`, `.on`, `.active`,
  `.sel`) care s-ar aplica elementului in acea stare, sau o regula fara stare cu specificitate egala sau mai mare, plus handlerele `onmouseover` /
  `onfocus` care scriu stiluri; acestea se verifica apoi cu mouse-ul real (lectia K6b).
- `dlg_geo.js --diff A.json B.json [--list N] [--classes]`: pe fiecare stare textul, numarul elementelor si fiecare element pe toate proprietatile,
  toleranta 0. **Avertizeaza cand rularile sunt din zile diferite** (dialogurile cu termene si calendarul depind de data) — iesire 3; o diferenta, o
  stare lipsa sau nedeschisa — iesire 1. Doua rulari pe acelasi build dau 0 diferente.
- **D0b (07.12.2026, cererile lui Fable din nota `8a8bc83`):** identitatea unui element e eticheta + id; **clasele se raporteaza separat** („clase
  schimbate: N elemente”, cu clasele adaugate / scoase; `--classes` le listeaza) **si nu sunt diferenta** — la D1–D5 fiecare element mutat primeste
  o clasa; proprietatile decid iesirea, iar langa fiecare diferenta stau valorile. **Elementele ascunse** (fara cutie) se masoara si ele, cu stilul
  calculat (`<option>` doar cu `style` / `class`). Se citesc in plus `accent-color`, `resize`, `border-collapse`, `pointer-events`, limitele
  (`min-` / `max-width`, `min-` / `max-height`), latimea, inaltimea si pozitia ca valoare, grila, `box-sizing`, si tranzitiile / animatiile (citite cu
  foaia de oprire scoasa pe moment); testul din suita cere ca fiecare proprietate scrisa inline in `src/js` (66 la D0b) sa fie citita. Stilurile
  calculate identice se scriu o singura data (`exTable`); fisierele din D0 se citesc in continuare. `--class-cov <rulare.json> <regex>`: fiecare clasa
  din `styles.css` care se potriveste e vazuta pe un element vizibil intr-o stare (dupa mutare: clasele noi ale grupului).
- `dlg_cov.js <iesire.json> [--group D1] [--files …] [--pages]` (D0b): **acoperirea stilurilor inline de catre stari.** O copie a lui `src` in care
  fiecare `style=` dintr-un sir si fiecare `.style.cssText` primeste `data-sc="<fisier>:<rand>:<coloana>"` (aceleasi ghilimele, JS valid; comentariile
  nu), construita cu `build.js` intr-un director temporar; se deschid toate starile registrului (en si ro, 1280 px) si, cu `--pages`, fiecare pagina
  din meniu cu filele ei si `<details>` deschise. Fiecare aparitie iese: vazuta vizibil intr-un dialog / doar pe pagini (le masoara `page_geo.js`,
  grupul le numeste) / doar ascunsa / nevazuta / nemarcabila (`style=` fara ghilimele, `cssText` scris intr-un sir). O aparitie a grupului care nu e
  vazuta vizibil intr-un dialog primeste **o stare noua in registru sau un motiv** in `COVERAGE_REASONS` (`dlg_registry.js`, cheia fisier|functie|
  primele 40 de caractere ale stilului, tiparita gata scrisa); iese cu 1 cat ramane una. Build-ul marcat serveste doar acoperirii: comparatiile se
  fac pe build-ul neschimbat.

```bash
node dev-tools/eu-tools/dlg_static.js                                   # lista, style= pe fisier, clasele; iese cu 1 daca ceva nu se potriveste
node dev-tools/eu-tools/dlg_registry.js                                 # registrul fata de cod
node dev-tools/eu-tools/dlg_geo.js <dist-anterior> A.json && node dev-tools/eu-tools/dlg_geo.js dist B.json   # in aceeasi zi
node dev-tools/eu-tools/dlg_geo.js --diff A.json B.json --list 40
node dev-tools/eu-tools/dlg_geo.js dist B.json --group D1 --moved '^iaamd-'   # coliziunile claselor mutate de grup
node dev-tools/eu-tools/dlg_cov.js cov.json --group D1 --pages                # acoperirea style= a grupului, inainte de mutare
node dev-tools/eu-tools/dlg_geo.js --class-cov B.json '^iaamd-'               # dupa mutare: fiecare clasa noua vazuta vizibil
node dev-tools/eu-tools/dlg_mouse.js <dist-anterior> dist col.json            # coliziunile din --moved, cu mouse-ul si focusul reale
node dev-tools/eu-tools/dlg_close.js <dist-anterior> dist --group D1           # caile de inchidere, comparate intre build-uri
```

**Starile care scriu (D4-0, 08.12.2026; nota `f5860f4`).** O stare care scrie in baza (`pt`), in `CFG` sau in `A.year` pune totul la loc prin
`close`-ul intrarii, ca o rulare in alta ordine (a doua limba, alt grup inainte) sa gaseasca aceleasi date. Ajutoarele din pagina: `__rm(store, id)`
sterge pe loc o inregistrare sintetica (fara marcaj de stergere); `__keep('cheie', …)` noteaza valoarea de la inceput a cheilor CFG atinse (si a
celor create lenes de aplicatie la deschidere), iar `__restore()`, chemat de toate uneltele dupa fiecare `close`, o pune la loc sau sterge cheia;
`__withRO()` / `__noRO()` pun profilul Romaniei (`profiles/RO.json`) doar in memorie si il scot. `dlg_geo.js` compara la sfarsitul fiecarei pagini
amprenta de la inceput (id-urile fiecarui store, inclusiv cele sterse; fiecare cheie CFG; anul; notificarile) si tipareste „baza, CFG si anul dupa
toate starile: neschimbate” sau ce a ramas schimbat.

**D5-0 (08.12.2026).** `dlg_cov.js` marcheaza si `src/index.html` (`instrumentIndex`), iar trecerea prin pagini se uita la tot `body` (bara de
sus, bara laterala), nu doar la `#app-mn`; tipareste si **motivele de prisos** (un motiv ale carui aparitii sunt toate vazute) si iese cu 1 cat
exista unul. Amprenta lui `dlg_geo.js` cuprinde acum si continutul fiecarei inregistrari (o suma pe store) si `localStorage`. `dlg_close.js`: o
intrare cu `overlay` (fundalul propriu, ex. `#cal-pop-ov`) primeste click-ul „afara” intr-un punct in care elementul de deasupra e chiar fundalul.
De la J10 (10.12.2026) un motiv e de prisos doar cand toate aparitiile lui sunt vazute intr-o **stare de dialog** din registru: o aparitie vazuta doar la
trecerea prin pagini depinde de demo si de data rularii (lista „Upcoming” din dashboard are randuri doar cand sunt termene in fereastra), deci motivul ei
ramane, altfel acelasi registru ar trece sau ar pica dupa zi.

`dlg_mouse.js` (D1, 07.12.2026; conditia 6, lectia K6b): **coliziunile din raportul `dlg_geo.js --moved` verificate cu mouse-ul si focusul reale.**
Pentru fiecare element din raport (o regula de stare peste clasa mutata sau un handler `onmouseenter` / `onmouseover` / `onfocus` din cod; fiecare
pereche distincta element + regula de cel mult `--per` ori, implicit 2) aceeasi stare se deschide in ambele build-uri, in ambele teme; elementul
primeste trecerea mouse-ului, apoi click-ul (focus, active), apoi mouse-ul pleaca, iar stilul calculat (toate proprietatile din `dlg_geo.js`) se compara
intre build-uri dupa fiecare gest. Elementul se gaseste dupa pozitia lui in lista masurata (indicele `i` din raport). Iese cu 1 la o diferenta.

`dlg_close.js` (D1, 07.12.2026): **caile de inchidere ale dialogurilor unui grup, in doua build-uri.** Fiecare stare din registru (`--group` /
`--only`) se deschide si se inchide pe rand: butonul X (in `#mov`, `.mh .cx`; in afara lui, butonul cu aria-label Close / Inchide sau „×”), Escape,
click pe fundal, iar dupa o litera scrisa in primul camp de text, X (apare avertismentul „date nesalvate”?). Rezultatele se compara intre build-uri:
trecerea D1–D5 nu schimba comportamentul, deci o diferenta e o regresie. Cu un singur build, doar le tipareste.

`sources_check.js`, `sources_due.js`, `atc_ddd_check.js` (1.0 G5-i1, planul `INVESTIGATIE_1.0.md` §12): **registrul surselor** e `src/js/sources.js`
(`SOURCES`, o intrare pe sursa externa: nume, editor, editie, data, adresa de verificat, cadenta, `lastChecked`, fisierele din Resurse cu md5, copia
din `ref/`, locurile din cod, cheile de citare). `sources_check.js` il verifica in ambele directii (in suita): versiunea (`mark`) apare la cel mult 60
de randuri de constanta numita (`at`), md5-ul copiilor din `ref/`, si invers — orice citare din `src/js` (act UE dupa numar, protocol cu versiune,
raport anual EARS-Net / ESAC-Net, Magiorakos / Kadri) are o intrare sau sta in `IGNORE` cu motivul. **O sursa noua in cod = intrare noua in registru
in acelasi commit; o editie noua = `edition` / `date` / `mark` / md5 schimbate impreuna.** `lastChecked` se muta doar cand verificarea la editor chiar
s-a facut (la 01.12.2026 toate sunt `null`: gazdele editorilor nu sunt in reteaua sesiunii cloud). `sources_due.js [data] [--json] [--all]` listeaza ce e
scadent (pentru verificarea programata de dupa 1.0; citeste, nu scrie). `atc_ddd_check.js [ref.json] [--list]` compara coloana DDD din `ATB_LIST` cu
`ref/atc_ddd_<an>.json` (azi doar J01XX01, singurul verificat pe index); paginile celorlalte grupe le aduce userul in Resurse.

```bash
node dev-tools/eu-tools/sources_check.js          # iese cu 1 daca registrul nu e la zi cu codul
node dev-tools/eu-tools/sources_due.js 2027-01-05  # ce e de verificat la acea data
node dev-tools/eu-tools/atc_ddd_check.js --list    # DDD-urile fata de index; iese cu 1 la o diferenta
```

`profile_template.js` (1.0 G5-h, P11): scrie `profiles/TEMPLATE.json`, profilul de tara gol (toate cheile din `PROFILE_SCHEMA`, in ordinea schemei;
"" la text si data, null la numere / enumerari / bife, [] la liste), punctul de plecare pentru o tara noua. Nu se editeaza de mana; `--check` e
in test_pure (iese cu 1 cand schema s-a schimbat si fisierul nu).

```bash
node dev-tools/eu-tools/profile_template.js           # regenereaza profiles/TEMPLATE.json
node dev-tools/eu-tools/profile_template.js --check   # la zi?
```

## Glosarul fiecarei limbi acopera abrevierile ei (1.0, G0-f)

`glossary_use.js` cauta, pe o captura, fiecare abreviere posibila (glosarul editiei si toate listele de adaugat / scos: editia, lista englezeasca
`GLOSSARY_EN`, profilul) in textul unei limbi (paginile si taburile, fara manual si fara randurile glosarului; documentele Word, fara capitolul
glosarului) si cere ca fiecare abreviere folosita sa fie acoperita de glosarul acelei limbi construit de aplicatie (o intrare „A / B” acopera A
si B). Fiecare limba se verifica pe demo-ul ei: datele salvate apar si ele in text.

```bash
node dev-tools/eu-tools/glossary_use.js /tmp/en.json --lang en                                   # demo-ul englezesc
node dev-tools/eu-tools/glossary_use.js /tmp/ro_fara_profil.json --lang ro --ignore CPIAAM,DSP,ANMCS   # demo-ul romanesc fara profil
node dev-tools/eu-tools/glossary_use.js /tmp/ro.json --profile RO                                 # demo-ul romanesc cu profilul RO
```

`--ignore` e pentru nume care vin din date, nu din interfata (demo-ul romanesc are documente si termene salvate cu CPIAAM, DSP, ANMCS).

## Datele din importurile de fisiere (1.0, G2-a)

`lab_dates_click.js` trece prin dialogurile de import cu fisiere sintetice scrise de unealta (nimic dintr-un export real): Antibiograma → Import cu un
CSV in ordinea luna/zi (importul se opreste, nimic scris), cu un CSV cu o data imposibila (izolatul intra fara data, mesajul il numara) si cu un .xlsx
cu celule de tip data Excel (numFmt 14 si 22: datele salvate sunt cele reale), cu registrul LIS (forma „registru”) cu o data luna/zi (oprire) si cu
o coloana zi/luna cu o singura valoare luna/zi (oprire, mesajul „ordini amestecate”); Autocontrol → Import CSV cu o data imposibila (proba intra
fara data, mesajul o numara; G2-b, K3); apoi Consum antibiotice → Import cu coloana Luna ca data Excel
(lunile corecte, fara avertisment). Pe build-ul de dinainte de G2-a pica pasii 1, 2, 3, 5, 6 si 7 (2026-31-12, 2026-08-03, 2026-02-30, 2026-25-12),
pasul de consum trece.

```bash
node dev-tools/eu-tools/lab_dates_click.js dist 3474             # interfata engleza; --lang ro pentru cea romaneasca; iese cu 1 daca pica ceva
```

Regulile sunt in `test_pure.js` („1.0 G2-a”): `parseLabDate` / `_labDataOk` / `_labDob`, ordinea luna/zi (`labDateMonthFirst`), datele necitite
(`labDateUnread`), `xlsxIsoDates` (helpers.js) pe un .xlsx sintetic citit cu SheetJS-ul aplicatiei, `_dddParseMonth` si perioada balantei de biocide.
`xlsxIsoDates` se verifica pe mai multe fusuri: `TZ=America/New_York node dev-tools/test_pure.js` (Date-ul facut de `cellDates` e 00:00 UTC).

## Iconitele aplicatiei (refacerea vizuala, J9b)

`src/icon.svg` e singura sursa: `app_icon.js` scrie din ea `src/icon-192.png`, `src/icon-512.png` si `src/favicon.ico` (16, 32 si 48 px, PNG
in containerul ICO), desenate de Chromium. Dupa o schimbare a lui `icon.svg` se ruleaza unealta si se comit fisierele scrise (PNG-urile nu sunt
identice byte cu byte intre versiuni de browser, deci suita nu le regenereaza). Tot ea verifica, pe imaginea de 512 px, ca iconita poate fi
„maskable”: patratul plin (niciun pixel transparent) si desenul in zona sigura (cercul de raza 0,4 x latura). Suita verifica egalitatile:
patratul iconitei = `background_color` din manifest; `theme-color` din `index.html` = `theme_color` din manifest = `--sb` din modul deschis.

```bash
node dev-tools/eu-tools/app_icon.js            # scrie PNG-urile si favicon.ico din src/icon.svg; iese cu 1 daca zona sigura nu se tine
node dev-tools/eu-tools/app_icon.js --check    # doar verificarile, fara sa scrie nimic
node dev-tools/eu-tools/app_icon.js --selftest # probele negative ale lui --check (nuanta, pata, marime, intrare lipsa)
```

De la J10, `--check` compara si fisierele comise (`icon-192.png`, `icon-512.png`, cele trei intrari din `favicon.ico`) cu desenul proaspat al lui
`icon.svg`, pe doua cai, si pica la oricare:
- **pixel cu pixel**: un pixel e diferit cand un canal difera cu mai mult de 16 din 255, iar o imagine trece cu cel mult 1 % pixeli diferiti (alt
  Chromium poate netezi altfel marginile). Prinde un desen schimbat, o pata (un patrat de 60 x 60 px pe 512; 2 x 2 pixeli pe ICO 16), o imagine de alta
  marime, o intrare lipsa din ICO. Singura, nu prinde o nuanta uniforma de cel mult 16 pe canal (verificarea lui Fable la J10);
- **culorile pline**: cele doua culori opace cele mai dese ale fiecarei imagini comise trebuie sa fie exact cele ale desenului proaspat (fundalul si
  scutul; suprafetele pline ies la fel in orice Chromium). Prinde o nuanta schimbata in `icon.svg` fara rularea uneltei (scutul +10 pe canal) si un PNG
  deschis sau inchis cu oricat.

Ce nu prinde: o schimbare doar pe margini sau pe mai putin de 1 % din pixeli, care lasa neatinse cele doua culori pline (o pata de 40 x 40 px pe 512).
`node dev-tools/eu-tools/app_icon.js --selftest` ruleaza probele negative si pe cea pozitiva si iese cu 1 daca vreuna nu da rezultatul asteptat.

## Lectii din verificarile refacerii (J1–J10, D0–D5)

Din probele lui Fable si ale mele, fiecare cu un caz in care s-a gresit:
- **Capturile (`capture.js`) si `dlg_geo.js` se compara doar intre rulari din aceeasi zi.** Dialogurile cu termene, calendarul si clopotelul depind de
  data; o baza de ieri da diferente care nu sunt ale schimbarii. `dlg_geo.js --diff` avertizeaza la zile diferite; baza se reface in ziua verificarii.
- **La compararea tuturor proprietatilor calculate, proprietatile se sorteaza.** Chromium enumera proprietatile personalizate (`--tbh` …) in alta
  ordine intre build-uri, cu aceleasi valori; o comparatie pe sirul nesortat raporteaza fals toate elementele ca diferite.
- **Imaginile dintr-un .docx au numele date de continut**: se imperecheaza intre doua documente dupa ordinea din `document.xml` si
  `word/_rels/document.xml.rels`, nu dupa nume; au transparenta (se compara pe un fundal fix).
- **Cel mult 2–3 joburi de browser deodata.** Mai multe in paralel dau timeout la pornire (`boot.js`) sau porturi luate (uneltele care aleg portul la
  intamplare, ca `page_geo.js`), adica erori care nu tin de build.
- **Un test care citeste implementarea (`el.style.cssText`) pica la o mutare corecta pe clase**: testul se scrie pe stilul calculat (`getComputedStyle`),
  ca `cfg_toggle_click.js` de la D5b.
- **O masuratoare de grafic pe canvas poate iesi gresita o data** (canvas nedesenat inca la 390 px): se reia, si o data cu build-urile in ordine inversa,
  inainte de a o declara diferenta.

## Macheta temelor de culori (13.12.2026, PLAN_TEME)

```bash
node dev-tools/eu-tools/teme_macheta.js dist <out> [port] [demo.json] [--pages dashboard,autocontrol]
```
Aplica cele 9 teme din `ref/teme/culori-teme.json` peste jetoanele aplicatiei DOAR in captura (o foaie de stil injectata pe `html[data-tm]`;
`src/` nu se atinge), pe demo-ul romanesc implicit, si face o captura pe tema, in ambele moduri (`<pagina>_<mod>_<nn>-<tema>.png`, `00-actual` =
aplicatia de azi), pe fiecare fel de meniu (`-meniu-alb|nuantat|colorat` in Deschis, `-meniu-inchis|colorat` in Inchis; plan §4b). Scrie `contrast.json`: perechile de
baza (text, text secundar, buton plin, accent ca text, bordura campului, culorile de stare; meniul pe fiecare fel: text, grupuri, elementul ales) pe fiecare tema, cu pragurile aplicatiei, si
tipareste ce e sub prag. Nu inlocuieste `contrast.js` (toate paginile, elementele reale): e masurarea jetoanelor, pentru plan.

## Temele de culori in aplicatie (15.12.2026, PLAN_TEME)

```bash
node dev-tools/eu-tools/teme_css.js            # scrie blocul TEME din src/styles.css si din src/js/palette.js
node dev-tools/eu-tools/teme_css.js --check    # 0 = la zi si nicio pereche sub prag (in suita)
node dev-tools/eu-tools/contrast.js dist <out.json> [port] [demo.json] --theme=<id> --menu=<alb|nuantat|colorat>
```
Maparea si ajustarile de contrast stau intr-un singur loc, `teme_map.js` (o folosesc generatorul si suita). Blocurile generate nu se editeaza de
mana; o schimbare de culoare intr-o tema se face in `ref/teme/culori-teme.json` (copia sursei din Resurse) sau in `teme_map.js`, apoi generatorul.
`colors.js` nu numara blocul TEME (e paleta, ca PALETA). `contrast.js` cu `--theme` / `--menu` alege tema ca din cardul „Aspect”; verificarea
completa a unei schimbari de tema e `contrast.js` pe fiecare tema x meniu (27 de rulari; Inchis e masurat in fiecare), 0 sub prag.

## Instantaneul public si poarta (0.44, P4)

`node dev-tools/eu-tools/public_export.js <out-dir> [--json raport.json]` — sursa pentru repo-ul public `crstefan-lab/eu-ipc-manager`
(D1 = V3), fara istoric (D2). Ia doar fisierele urmarite de git aflate pe lista permisa (`PUBLIC_ALLOW`, pe nume de fisiere: sursa,
licentele, README, CITATION, CONTRIBUTING, profilurile, `docs/`, testele, uneltele `eu-tools`, demo-ul sintetic, workflow-ul Actions).
Raman afara: CLAUDE.md, notele (INVESTIGATIE / VERIFICARE / PORTARE / AUDIT / DEFECTE / DESIGN …), `portare_ro_*`, `ref/` (D4) si
`dev-tools/ro_suite/` (copiile RO verbatim au cai din Drive-ul autorului; suita sare corpul RO cand lipseste, tiparit „SARIT”).

Poarta opreste exportul (cod 1) la: un CNP cu cifra de control valida care nu e unul din CNP-urile sintetice declarate pe fisier
(`PUBLIC_CNP_DECLARED`: sumele SHA-256 ale valorilor, nu numarul), adresa personala a userului (luata la rulare din istoricul git; adresa de contact a aplicatiei e publica), caile din Drive si
numele vechi ale folderelor RO, numele spitalului (cautat dupa suma SHA-256 pe fiecare fereastra de 5 litere din fiecare cuvant, deci si
lipit de o terminatie; nescris nici in unealta), chei (Google AI, OpenAI,
Anthropic, GitHub, Slack, chei private), un `.js` fara antet SPDX, un fisier in afara listei. Aceeasi poarta trece peste
`dist/index.html` si `dist/sw.js` construite dintr-o copie a instantaneului; md5-ul lor intra in nota de release (P5 il compara cu
build-ul Actions). Detaliile nu repeta valorile gasite. Testul pe fixturi e in suita (0.44 P4).
**Termenii privati ai portii** (caile din Drive, numele vechi ale folderelor, suma numelui spitalului) stau in
`dev-tools/eu-tools/public_gate.private.json`, urmarit de git doar aici si absent de pe lista permisa (P4 c): o suma SHA-256 fara sare a
unui cuvant de 5 litere se poate inversa, deci nu intra in unealta publica. Fara fisier exportul se opreste (cod 2). Directorul de iesire nu poate fi in repo
si trebuie sa fie gol; unealta nu impinge nimic.

In instantaneu suita are mai putine teste decat in repo-ul privat (corpul RO si cele doua verificari pe `ReferencePPS.mdb` sunt SARITE);
uneltele cu `acorn` / `jszip` cer `npm ci` in `dev-tools/eu-tools` (asa face si workflow-ul).

## Ordinea unui release public (0.44, P6)

Termenii de utilizare, pagina Despre si antetul `dist/index.html` spun ca sursa e la `COUNTRY.app.sourceUrl`
(github.com/crstefan-lab/eu-ipc-manager). Deci **aplicatia unei versiuni nu se publica inainte ca sursa ei sa fie in repo-ul public**:
1. Versiunea e fuzionata in `main` (repo-ul privat) si verificata.
2. `node dev-tools/eu-tools/public_export.js <dir-gol>` pe `main`: poarta trebuie sa dea 0 constatari; se pastreaza cele doua linii din
   „Nota de release” (`dist/index.html md5: …`, `dist/sw.js md5: …`). **Pre-zborul se face pe instantaneu si fara Playwright** (cum e
   runner-ul GitHub): `npm ci --ignore-scripts` in `dev-tools/eu-tools`, `node build.js`, suita si `test_pure`, cu `NODE_PATH` gol si
   `npm root -g` intors spre un director fara Playwright (G4-b (3): primul pre-zbor, cu Playwright instalat in container, n-a vazut ca suita
   il cerea la incarcare; testul „fara Playwright” din suita il prinde acum si in repo-ul privat).
3. **Push-ul il face sesiunea Claude, din sesiune.**
   **O singura sesiune scrie in repo-ul de proba si in cel public**; sesiunea care verifica citeste prin API, fara push. Pasii:
   - repo-ul se ataseaza sesiunii cu drept de scriere;
   - prima data: `git init -b main` in directorul instantaneului, un singur commit, fara istoric; la un release ulterior: in clona repo-ului
     public tot continutul se inlocuieste cu instantaneul (fara `.git`) si intra ca un commit obisnuit peste `main`, **fara push fortat**;
   - autor SI committer: numele autorului si adresa lui noreply GitHub (data de user; nu se scrie in niciun fisier din repo), commit
     nesemnat (`-c commit.gpgsign=false`), fara hook-uri;
   - mesajul exact „IPC Manager X.Y”: fara Co-Authored-By, fara legatura catre sesiune, fara alta linie (decizia userului pentru commit-ul
     public; regula de atribuire a sesiunilor nu se aplica aici);
   - **inainte de push**, userul vede iesirea lui `git log --format='%an <%ae> | %cn <%ce> | %B'` (doar numele, adresa noreply de doua ori si
     mesajul) si spune da;
   - dupa push, sesiunea urmareste jobul `test` prin API (`actions/runs`, `actions/jobs/<id>/logs`): trebuie sa fie verde.
   Release-urile, Pages si stergerea unui repo le face userul in browser, pas cu pas, cu textul exact al descrierii dat de sesiune.
4. Release `vX.Y` in repo-ul public, cu cele doua linii din pasul 2 in descriere. Workflow-ul construieste din nou, compara md5-ul cu
   nota si, doar la egalitate, publica situl pe GitHub Pages (`dist/` + `version.json`). Abia acum aplicatia noua e la `homeUrl`.
5. (D9) Zenodo arhiveaza release-ul si da DOI-ul; `doi` intra in `CITATION.cff` la versiunea urmatoare.

Prima data: **repo-ul public `crstefan-lab/eu-ipc-manager` se creeaza NOU**, gol. Daca exista deja un repo cu acest nume (de exemplu cu
aplicatia compilata), se sterge si se recreeaza, nu se suprascrie: un `index.html` de dinainte de 0.44 P0 are in comentarii un rand real de
pacient, iar istoricul repo-ului l-ar pastra. (La 12.11.2026 `eu-ipc-manager` nu apare in lista repo-urilor contului.) Apoi, in setarile
repo-ului, Pages → Source = „GitHub Actions”. Nu se mai incarca `dist/` de mana.
