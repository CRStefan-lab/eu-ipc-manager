# Bibliotecile incluse in fisier (0.30)

Din 0.30 aplicatia nu mai incarca nimic din retea la pornire: cele cinci biblioteci care veneau de pe CDN (cdnjs, unpkg,
cdn.sheetjs.com) stau aici si `build.js` le pune in `dist/index.html`, ca pe restul scripturilor. **Niciun fisier de aici nu
se editeaza**: fiecare e copia exacta a fisierului din pachetul npm de mai jos, iar `dev-tools/eu-tools/libs_check.js`
verifica sumele SHA-256 la fiecare rulare a suitei (`node dev-tools/eu-tools/libs_check.js`; cu `--npm` descarca si pachetele
din registry si compara inca o data, fisier cu fisier). O biblioteca noua sau o versiune noua = fisier nou aici + rand nou in
tabel + `SEC_BUNDLED_LIBS` (ajutor.js) + licenta in `licenses/`, apoi `node dev-tools/eu-tools/licenses_js.js` (scrie `src/js/licenses.js`
din acest tabel; suita verifica sa fie la zi), in acelasi commit. O reconstruire a lui `mdb-reader.bundle.js` cere si
`mdb_bundle_inventory.js --write`.

Singura transformare la build: `</script` devine `<\/script` si `<!--` devine `<\!--` (in siruri si comentarii inseamna
acelasi lucru; altfel parserul HTML ar putea inchide scriptul inline mai devreme). `build.js` verifica dupa aceea ca textul pus
in pagina nu mai contine niciuna din secvente si ca fiecare bloc de script se parseaza.

## Iconitele (0.33)

`lucide-1.48.0-icons.js` e singurul fisier de aici care nu e o copie a unui fisier din pachet: e **subsetul** de iconite pe care il
foloseste aplicatia (decizia D1 a userului, 11.10.2026), scris de `dev-tools/eu-tools/icons_js.js` din `icons/<nume>.svg` ale
pachetului lucide-static@1.48.0 (24.09.2026), pentru numele din `ICO_LIST` (`src/js/icons.js`): din fiecare desen se pastreaza
continutul elementului `<svg>`, fara spatiile dintre etichete. Nici el nu se editeaza de mana: o iconita noua = nume nou in `ICO_LIST`,
apoi `node dev-tools/eu-tools/icons_js.js` (descarca pachetul, verifica integritatea, scrie fisierul) si suma noua in tabel;
`icons_js.js --check` si `libs_check.js --npm` il refac din pachet si il compara. Licenta: ISC, iar iconitele derivate din Feather
(lista lor e in fisierul de licenta) MIT; textul intreg in `licenses/lucide-static-1.48.0-LICENSE`.

## Fisierele

| Fisier | Pachet npm | Cale in pachet | SHA-256 | Licenta |
|---|---|---|---|---|
| `chart-4.4.1.umd.js` | chart.js@4.4.1 | `dist/chart.umd.js` | `74401d738dd3e03ee5dfb3b6841210fe2c4ead8a960c4011ca4ba0b78a9fd8f3` | MIT |
| `chartjs-plugin-annotation-3.0.1.min.js` | chartjs-plugin-annotation@3.0.1 | `dist/chartjs-plugin-annotation.min.js` | `f010c3c42842c98381f34ffa5613a99abeea2391080f20cfcf1b1678f3c555fa` | MIT |
| `FileSaver-2.0.5.min.js` | file-saver@2.0.5 | `dist/FileSaver.min.js` | `c68874cbaa2fd1650b7d770b328680ea765fb3376023cc3608427fde4f0d0481` | MIT |
| `docx-8.5.0.umd.js` | docx@8.5.0 | `build/index.umd.js` | `02d568d203c0180af37609bcf5ff6c0919d220f933a88ca896eba0556a08faad` | MIT |
| `xlsx-0.20.3.full.min.js` | @e965/xlsx@0.20.3 | `dist/xlsx.full.min.js` | `cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41` | Apache-2.0 |
| lucide-static@1.48.0 | `sha512-ZUGgZ4rzlLfVbhN2Zi37TMrTaSpXAbWx6Y/xZxKSDLPiqxtTK7Mw2M+oBJa0gjV8p3+CWBHh48u+IC9+jKlUjA==` |
| `mdb-reader.bundle.js` | mdb-reader@3.2.0 (bundle esbuild, v12.41) | — | `cb2da5db16b84cb0dc7ed8701ebb83e2ac134243af4c30c2e36d938335828607` | MIT |
| `lucide-1.48.0-icons.js` | lucide-static@1.48.0 | `icons/*.svg (subset: icons_js.js)` | `19108dd31e54f325bed0fcc2b564c649b68ddc33b5de45209419682a3c871308` | ISC |
| `licenses/chart.js-4.4.1-LICENSE.md` | chart.js@4.4.1 | `LICENSE.md` | `5a0877ad6d818529be4f33009d0942cdf7e2ed7656156f4aba7308459a546030` | MIT |
| `licenses/chartjs-plugin-annotation-3.0.1-LICENSE.md` | chartjs-plugin-annotation@3.0.1 | `LICENSE.md` | `868e144ac8fc605036f5a4403fd1007dcb70d69150619b95bc87c200bcbdb8c5` | MIT |
| `licenses/file-saver-2.0.5-LICENSE.md` | file-saver@2.0.5 | `LICENSE.md` | `2d1d7a93b46e4274355ac2904428707c4ee47ee8c6029fa394ebf405648d3f63` | MIT |
| `licenses/docx-8.5.0-LICENSE` | docx@8.5.0 | `LICENSE` | `b5b2364c0c95a26b2a2399d7e706a61acac680be1d5b180b00592ee85830bffb` | MIT |
| `licenses/xlsx-0.20.3-LICENSE` | @e965/xlsx@0.20.3 | `LICENSE` | `4d2a38ac35cda06a555c84074a819d413339cd3691b822cae50f8f322fe01f64` | Apache-2.0 |
| `licenses/lucide-static-1.48.0-LICENSE` | lucide-static@1.48.0 | `LICENSE` | `b495047bd93a9b06913511076f504daba17d5bbeb3e0650f3bb53a4220329c57` | ISC |

## Pachetele (integritatea din registry.npmjs.org, verificata la descarcare)

| Pachet | `dist.integrity` |
|---|---|
| chart.js@4.4.1 | `sha512-C74QN1bxwV1v2PEujhmKjOZ7iUM4w6BWs23Md/6aOZZSlwMzeCIDGuZay++rBgChYru7/+QFeoQW0fQoP534Dg==` |
| chartjs-plugin-annotation@3.0.1 | `sha512-hlIrXXKqSDgb+ZjVYHefmlZUXK8KbkCPiynSVrTb/HjTMkT62cOInaT1NTQCKtxKKOm9oHp958DY3RTAFKtkHg==` |
| file-saver@2.0.5 | `sha512-P9bmyZ3h/PRG+Nzga+rbdI4OEpNDzAVyy74uVO9ATgzLK6VtAsYybF/+TOCvrc0MO793d6+42lLyZTw7/ArVzA==` |
| docx@8.5.0 | `sha512-4SbcbedPXTciySXiSnNNLuJXpvxFe5nqivbiEHXyL8P/w0wx2uW7YXNjnYgjW0e2e6vy+L/tMISU/oAiXCl57Q==` |
| @e965/xlsx@0.20.3 | `sha512-703RN/3OdsRD5mtse2HBX7Um7xwaP9tlswEG6svOtjqokXoX7rJdQj7DyabD2I+xk22RgaIIU+R6BHgkpZGB/w==` |

## Continutul lui mdb-reader.bundle.js (0.30, punctul 5)

`mdb-reader.bundle.js` (CPIAAM v12.41) e un pachet construit cu esbuild din mdb-reader 3.2.0 si dependentele lui, plus
polyfill-urile buffer / stream / process: **55 de pachete npm (58 cu versiunile duble)**,
nu doar cele patru cu comentariu de licenta in fisier. Lista si versiunile sunt reconstituite de
`dev-tools/eu-tools/mdb_bundle_inventory.js` (aceeasi intrare, dependentele rezolvate la 2026-04-16, pachetele care ajung in
iesire) si verificate in bundle-ul vechi, pachet cu pachet, dupa numele si sirurile care supravietuiesc minificarii (82-100 %).
**Versiunile sunt cele folosite la v12.41, stabilite din bundle**: fast-xml-parser 5.6.0 e singura versiune cu `entityReplacer` si
fara `entityDecoder` (aparuta la 15.04.2026, urmatoarea la 17.04.2026), pako 2.1.0 e in antetul fisierului, iar in fereastra
15-17.04.2026 niciun alt pachet din lista nu a avut o versiune noua compatibila (@nodable/entities 2.x e exclus de ^1.1.0, hasown 2.0.3
a aparut dupa fast-xml-parser 5.7.0). Licentele: MIT (51 de pachete, 54 cu versiunile duble), ISC (inherits), BSD-3-Clause (ieee754), MIT AND BSD-3-Clause (sha.js),
MIT AND Zlib (pako: LICENSE + nota zlib din antetul surselor portate din zlib). Doua pachete nu au fisier de licenta in tarball
(`@nodable/entities@1.1.0`, `isarray@1.0.0`): fisierul de aici e sectiunea „License” din README-ul lor, verbatim (la
@nodable/entities, doar „MIT”, fara text de copyright). Fisierele sunt copiile exacte din pachete (cu `--npm`, libs_check.js le
compara cu tarball-urile; un extras din README sau din sursa trebuie sa fie continut in fisierul din pachet).

| Fisier | Pachet npm | Cale in pachet | SHA-256 | Licenta |
|---|---|---|---|---|
| `licenses/mdb-reader-bundle/@nodable+entities@1.1.0-README-License.txt` | @nodable/entities@1.1.0 | `README.md` (sectiunea License) | `daf005969aac8cb4283b3777361f0244f4cce898b9a983a60b7f0d9e96f559bf` | MIT |
| `licenses/mdb-reader-bundle/available-typed-arrays@1.0.7-LICENSE.txt` | available-typed-arrays@1.0.7 | `LICENSE` | `6d0917530cf3b3dca12c1ab7798e4d38ad0a6798ecc1bd27849a3048ba91d265` | MIT |
| `licenses/mdb-reader-bundle/base64-js@1.5.1-LICENSE.txt` | base64-js@1.5.1 | `LICENSE` | `5b37224c080cdcc97c871ada971c224e9926370fe74f11b539aa1cf9f3b1aca1` | MIT |
| `licenses/mdb-reader-bundle/browserify-aes@1.2.0-LICENSE.txt` | browserify-aes@1.2.0 | `LICENSE` | `82ba430b068b75a41438568e1e4ed1f96e02699c9b51735154af03e9b59d6b0d` | MIT |
| `licenses/mdb-reader-bundle/buffer-xor@1.0.3-LICENSE.txt` | buffer-xor@1.0.3 | `LICENSE` | `51ad9defd71911dbe413daf277bcb2e1077743f5ee5ae48d0a3b90a5b7486f55` | MIT |
| `licenses/mdb-reader-bundle/buffer@6.0.3-LICENSE.txt` | buffer@6.0.3 | `LICENSE` | `06bafa45fdad2579ba0e43b0c9b2c6290287c99c4203c300254a462b38a307f6` | MIT |
| `licenses/mdb-reader-bundle/call-bind-apply-helpers@1.0.2-LICENSE.txt` | call-bind-apply-helpers@1.0.2 | `LICENSE` | `5e325595b4ea8cfec3802f545b1def5d7b73e4a5b8e9ba63e32a320f67732292` | MIT |
| `licenses/mdb-reader-bundle/call-bind@1.0.9-LICENSE.txt` | call-bind@1.0.9 | `LICENSE` | `39c5ec504cf6bd5cd782a7c695828e09189df79f5d94840e4f08feb97b9fd416` | MIT |
| `licenses/mdb-reader-bundle/call-bound@1.0.4-LICENSE.txt` | call-bound@1.0.4 | `LICENSE` | `5e325595b4ea8cfec3802f545b1def5d7b73e4a5b8e9ba63e32a320f67732292` | MIT |
| `licenses/mdb-reader-bundle/cipher-base@1.0.7-LICENSE.txt` | cipher-base@1.0.7 | `LICENSE` | `cf93ad78cfd5f3523248675aeb2a46e003367596883d4fa26a0c38d553ab0f61` | MIT |
| `licenses/mdb-reader-bundle/core-util-is@1.0.3-LICENSE.txt` | core-util-is@1.0.3 | `LICENSE` | `33b734d60042d0fe0c92dd1fc1e874193a1c899ec3e276a2eb935d2d0bf5b710` | MIT |
| `licenses/mdb-reader-bundle/create-hash@1.2.0-LICENSE.txt` | create-hash@1.2.0 | `LICENSE` | `cf93ad78cfd5f3523248675aeb2a46e003367596883d4fa26a0c38d553ab0f61` | MIT |
| `licenses/mdb-reader-bundle/define-data-property@1.1.4-LICENSE.txt` | define-data-property@1.1.4 | `LICENSE` | `b41d08bc3624d8c436fc80237d73ebb361985a67f4504bbcd703e5ca2b27254c` | MIT |
| `licenses/mdb-reader-bundle/dunder-proto@1.0.1-LICENSE.txt` | dunder-proto@1.0.1 | `LICENSE` | `2b770a704c15de238c3f622b01b0044ddd60b49ee30608ea6991ebf19db7a7a1` | MIT |
| `licenses/mdb-reader-bundle/es-define-property@1.0.1-LICENSE.txt` | es-define-property@1.0.1 | `LICENSE` | `5e325595b4ea8cfec3802f545b1def5d7b73e4a5b8e9ba63e32a320f67732292` | MIT |
| `licenses/mdb-reader-bundle/es-errors@1.3.0-LICENSE.txt` | es-errors@1.3.0 | `LICENSE` | `5e325595b4ea8cfec3802f545b1def5d7b73e4a5b8e9ba63e32a320f67732292` | MIT |
| `licenses/mdb-reader-bundle/es-object-atoms@1.1.1-LICENSE.txt` | es-object-atoms@1.1.1 | `LICENSE` | `5e325595b4ea8cfec3802f545b1def5d7b73e4a5b8e9ba63e32a320f67732292` | MIT |
| `licenses/mdb-reader-bundle/events@3.3.0-LICENSE.txt` | events@3.3.0 | `LICENSE` | `631987b7616a325a5b97566c232418481ddf7dbb5ecadefb991e791876cc2599` | MIT |
| `licenses/mdb-reader-bundle/evp_bytestokey@1.0.3-LICENSE.txt` | evp_bytestokey@1.0.3 | `LICENSE` | `cf93ad78cfd5f3523248675aeb2a46e003367596883d4fa26a0c38d553ab0f61` | MIT |
| `licenses/mdb-reader-bundle/fast-xml-parser@5.6.0-LICENSE.txt` | fast-xml-parser@5.6.0 | `LICENSE` | `7883225d5e84a6bbb9b170c3d891b4bf6d6259cee869c86bd86381a927071745` | MIT |
| `licenses/mdb-reader-bundle/for-each@0.3.5-LICENSE.txt` | for-each@0.3.5 | `LICENSE` | `d07913d776eef217a95d7ee3ee83577fc3c365b9c870f5a3411f785b81090614` | MIT |
| `licenses/mdb-reader-bundle/function-bind@1.1.2-LICENSE.txt` | function-bind@1.1.2 | `LICENSE` | `773e131a7684726005a7e4688a80b4620033bc08499bc1404dd1a1eb3bca725e` | MIT |
| `licenses/mdb-reader-bundle/get-intrinsic@1.3.0-LICENSE.txt` | get-intrinsic@1.3.0 | `LICENSE` | `39c5ec504cf6bd5cd782a7c695828e09189df79f5d94840e4f08feb97b9fd416` | MIT |
| `licenses/mdb-reader-bundle/get-proto@1.0.1-LICENSE.txt` | get-proto@1.0.1 | `LICENSE` | `be46ce1e3b0479af9ce82d22b465a6d7d2ff084fca0aaf3d54172da2b5eb5781` | MIT |
| `licenses/mdb-reader-bundle/gopd@1.2.0-LICENSE.txt` | gopd@1.2.0 | `LICENSE` | `d90bf0a089da4cf43d644ed240a0b3825dcdb705e64e38371d56995a4cc9e4c5` | MIT |
| `licenses/mdb-reader-bundle/has-property-descriptors@1.0.2-LICENSE.txt` | has-property-descriptors@1.0.2 | `LICENSE` | `0f0ca96f50793990031ebc488a38f7292ff70bce8ab6a8e5eeda674abc32ccdf` | MIT |
| `licenses/mdb-reader-bundle/has-symbols@1.1.0-LICENSE.txt` | has-symbols@1.1.0 | `LICENSE` | `206c1adcf206dc0031b11232f5b054ec5f1662407ab1ca415247921cab2068ab` | MIT |
| `licenses/mdb-reader-bundle/has-tostringtag@1.0.2-LICENSE.txt` | has-tostringtag@1.0.2 | `LICENSE` | `e2560e002e13281578c75c850061d9255c33d16d732939e8c2db64c2506642fa` | MIT |
| `licenses/mdb-reader-bundle/hash-base@3.1.2-LICENSE.txt` | hash-base@3.1.2 | `LICENSE` | `898f204abbbbde58c6230a31842c59aeb8040fbcffa924db28e6d0b1d7631a3a` | MIT |
| `licenses/mdb-reader-bundle/hasown@2.0.2-LICENSE.txt` | hasown@2.0.2 | `LICENSE` | `bf9b0d665be2a689851eea667ca9f42066ea1d903b38349c51e6a44b2577680a` | MIT |
| `licenses/mdb-reader-bundle/ieee754@1.2.1-LICENSE.txt` | ieee754@1.2.1 | `LICENSE` | `18d45466ba3253deae04667e267a91ea8de8548f18c1125264d1c9db28194cc1` | BSD-3-Clause |
| `licenses/mdb-reader-bundle/inherits@2.0.4-LICENSE.txt` | inherits@2.0.4 | `LICENSE` | `5ffe28e7ade7d8f10d85d5337a73fd793dac5c462fb9a28fbf8c5046c7fbca3b` | ISC |
| `licenses/mdb-reader-bundle/is-callable@1.2.7-LICENSE.txt` | is-callable@1.2.7 | `LICENSE` | `c61652db3d2808f667b48af0a358f0d85fd07ad4a0d0b1a50882dec3b764c522` | MIT |
| `licenses/mdb-reader-bundle/is-typed-array@1.1.15-LICENSE.txt` | is-typed-array@1.1.15 | `LICENSE` | `c61652db3d2808f667b48af0a358f0d85fd07ad4a0d0b1a50882dec3b764c522` | MIT |
| `licenses/mdb-reader-bundle/isarray@1.0.0-README-License.txt` | isarray@1.0.0 | `README.md` (sectiunea License) | `66aa9feab8bb39aceebd69f2a357015d57ceab486d3c7a19ff8d3d4110a6d101` | MIT |
| `licenses/mdb-reader-bundle/isarray@2.0.5-LICENSE.txt` | isarray@2.0.5 | `LICENSE` | `68f12f6e2c33688699249c01d8f9623c534da20aa71989c57b061b7bc1676d14` | MIT |
| `licenses/mdb-reader-bundle/math-intrinsics@1.1.0-LICENSE.txt` | math-intrinsics@1.1.0 | `LICENSE` | `2b770a704c15de238c3f622b01b0044ddd60b49ee30608ea6991ebf19db7a7a1` | MIT |
| `licenses/mdb-reader-bundle/md5.js@1.3.5-LICENSE.txt` | md5.js@1.3.5 | `LICENSE` | `898f204abbbbde58c6230a31842c59aeb8040fbcffa924db28e6d0b1d7631a3a` | MIT |
| `licenses/mdb-reader-bundle/mdb-reader@3.2.0-LICENSE.txt` | mdb-reader@3.2.0 | `LICENSE` | `11e21621804d6e6dfc5255071ffe422110e7fc2bfe80ec774060ac2463cf1bd2` | MIT |
| `licenses/mdb-reader-bundle/pako@2.1.0-LICENSE.txt` | pako@2.1.0 | `LICENSE` | `a04665b3b2de56c66730c1f720f528175739e4104f79073614aa611da1e85539` | (MIT AND Zlib) |
| `licenses/mdb-reader-bundle/pako@2.1.0-NOTICE-zlib.txt` | pako@2.1.0 | `lib/zlib/deflate.js` (antetul zlib, liniile 3-21) | `bacde3235362088d7c7b928059dd24b362e9fc242603961512ba1dee47261e31` | (MIT AND Zlib) |
| `licenses/mdb-reader-bundle/path-expression-matcher@1.5.0-LICENSE.txt` | path-expression-matcher@1.5.0 | `LICENSE` | `75486ea0af9309140ca6e2c401d7e67bea8f4892344e5707f6394dc5e83dfc44` | MIT |
| `licenses/mdb-reader-bundle/possible-typed-array-names@1.1.0-LICENSE.txt` | possible-typed-array-names@1.1.0 | `LICENSE` | `5e325595b4ea8cfec3802f545b1def5d7b73e4a5b8e9ba63e32a320f67732292` | MIT |
| `licenses/mdb-reader-bundle/process-nextick-args@2.0.1-LICENSE.txt` | process-nextick-args@2.0.1 | `license.md` | `ecdccbcf39024f624ded480c01c0b25458e1eca8f26ecf040933865ce56d9a4f` | MIT |
| `licenses/mdb-reader-bundle/process@0.11.10-LICENSE.txt` | process@0.11.10 | `LICENSE` | `59a400d04c5078579acc27ddd6452c1bdf763f9506e01364700935fbb1a7c91b` | MIT |
| `licenses/mdb-reader-bundle/readable-stream@2.3.8-LICENSE.txt` | readable-stream@2.3.8 | `LICENSE` | `ec62dc96da0099b87f4511736c87309335527fb7031639493e06c95728dc8c54` | MIT |
| `licenses/mdb-reader-bundle/readable-stream@3.6.2-LICENSE.txt` | readable-stream@3.6.2 | `LICENSE` | `ec62dc96da0099b87f4511736c87309335527fb7031639493e06c95728dc8c54` | MIT |
| `licenses/mdb-reader-bundle/ripemd160@2.0.3-LICENSE.txt` | ripemd160@2.0.3 | `LICENSE` | `4847d2fd9ed54cc006dd79f5a14fa5dd35eb8274dca511418166e195e277c05b` | MIT |
| `licenses/mdb-reader-bundle/safe-buffer@5.1.2-LICENSE.txt` | safe-buffer@5.1.2 | `LICENSE` | `c7cc929b57080f4b9d0c6cf57669f0463fc5b39906344dfc8d3bc43426b30eac` | MIT |
| `licenses/mdb-reader-bundle/safe-buffer@5.2.1-LICENSE.txt` | safe-buffer@5.2.1 | `LICENSE` | `c7cc929b57080f4b9d0c6cf57669f0463fc5b39906344dfc8d3bc43426b30eac` | MIT |
| `licenses/mdb-reader-bundle/set-function-length@1.2.2-LICENSE.txt` | set-function-length@1.2.2 | `LICENSE` | `bf9b0d665be2a689851eea667ca9f42066ea1d903b38349c51e6a44b2577680a` | MIT |
| `licenses/mdb-reader-bundle/sha.js@2.4.12-LICENSE.txt` | sha.js@2.4.12 | `LICENSE` | `58dcf38be1438f739412b87eb70d64bf00e9976d529bb119f700d8b3167924f0` | (MIT AND BSD-3-Clause) |
| `licenses/mdb-reader-bundle/stream-browserify@3.0.0-LICENSE.txt` | stream-browserify@3.0.0 | `LICENSE` | `96e5193183476a03da6667d217ce14110191d26ee105338086e94339edf40d5a` | MIT |
| `licenses/mdb-reader-bundle/string_decoder@1.1.1-LICENSE.txt` | string_decoder@1.1.1 | `LICENSE` | `11f2aafb37d06b3ee5bdaf06e9811141d0da05263c316f3d627f45c20d43261b` | MIT |
| `licenses/mdb-reader-bundle/strnum@2.2.3-LICENSE.txt` | strnum@2.2.3 | `LICENSE` | `2aa16be0f4fad003a352a955a43314e9d1d8deef7034060a82ac9c49f32b81e2` | MIT |
| `licenses/mdb-reader-bundle/to-buffer@1.2.2-LICENSE.txt` | to-buffer@1.2.2 | `LICENSE` | `6a134e51aa31496c15a741592fc5d782b2dbf8d8b6b8524e15c8520ae0cd6374` | MIT |
| `licenses/mdb-reader-bundle/typed-array-buffer@1.0.3-LICENSE.txt` | typed-array-buffer@1.0.3 | `LICENSE` | `b41d08bc3624d8c436fc80237d73ebb361985a67f4504bbcd703e5ca2b27254c` | MIT |
| `licenses/mdb-reader-bundle/util-deprecate@1.0.2-LICENSE.txt` | util-deprecate@1.0.2 | `LICENSE` | `0154425673db15cdfa80ecba2c9b1f1a867f7197a006764712849bfc3a93cbb7` | MIT |
| `licenses/mdb-reader-bundle/which-typed-array@1.1.20-LICENSE.txt` | which-typed-array@1.1.20 | `LICENSE` | `c61652db3d2808f667b48af0a358f0d85fd07ad4a0d0b1a50882dec3b764c522` | MIT |

### Integritatea pachetelor din mdb-reader.bundle.js (registry.npmjs.org)

| Pachet | `dist.integrity` |
|---|---|
| @nodable/entities@1.1.0 | `sha512-bidpxmTBP0pOsxULw6XlxzQpTgrAGLDHGBK/JuWhPDL6ZV0GZ/PmN9CA9do6e+A9lYI6qx6ikJUtJYRxup141g==` |
| available-typed-arrays@1.0.7 | `sha512-wvUjBtSGN7+7SjNpq/9M2Tg350UZD3q62IFZLbRAR1bSMlCo1ZaeW+BJ+D090e4hIIZLBcTDWe4Mh4jvUDajzQ==` |
| base64-js@1.5.1 | `sha512-AKpaYlHn8t4SVbOHCy+b5+KKgvR4vrsD8vbvrbiQJps7fKDTkjkDry6ji0rUJjC0kzbNePLwzxq8iypo41qeWA==` |
| browserify-aes@1.2.0 | `sha512-+7CHXqGuspUn/Sl5aO7Ea0xWGAtETPXNSAjHo48JfLdPWcMng33Xe4znFvQweqc/uzk5zSOI3H52CYnjCfb5hA==` |
| buffer-xor@1.0.3 | `sha512-571s0T7nZWK6vB67HI5dyUF7wXiNcfaPPPTl6zYCNApANjIvYJTg7hlud/+cJpdAhS7dVzqMLmfhfHR3rAcOjQ==` |
| buffer@6.0.3 | `sha512-FTiCpNxtwiZZHEZbcbTIcZjERVICn9yq/pDFkTl95/AxzD1naBctN7YO68riM/gLSDY7sdrMby8hofADYuuqOA==` |
| call-bind-apply-helpers@1.0.2 | `sha512-Sp1ablJ0ivDkSzjcaJdxEunN5/XvksFJ2sMBFfq6x0ryhQV/2b/KwFe21cMpmHtPOSij8K99/wSfoEuTObmuMQ==` |
| call-bind@1.0.9 | `sha512-a/hy+pNsFUTR+Iz8TCJvXudKVLAnz/DyeSUo10I5yvFDQJBFU2s9uqQpoSrJlroHUKoKqzg+epxyP9lqFdzfBQ==` |
| call-bound@1.0.4 | `sha512-+ys997U96po4Kx/ABpBCqhA9EuxJaQWDQg7295H4hBphv3IZg0boBKuwYpt4YXp6MZ5AmZQnU/tyMTlRpaSejg==` |
| cipher-base@1.0.7 | `sha512-Mz9QMT5fJe7bKI7MH31UilT5cEK5EHHRCccw/YRFsRY47AuNgaV6HY3rscp0/I4Q+tTW/5zoqpSeRRI54TkDWA==` |
| core-util-is@1.0.3 | `sha512-ZQBvi1DcpJ4GDqanjucZ2Hj3wEO5pZDS89BWbkcrvdxksJorwUDDZamX9ldFkp9aw2lmBDLgkObEA4DWNJ9FYQ==` |
| create-hash@1.2.0 | `sha512-z00bCGNHDG8mHAkP7CtT1qVu+bFQUPjYq/4Iv3C3kWjTFV10zIjfSoeqXo9Asws8gwSHDGj/hl2u4OGIjapeCg==` |
| define-data-property@1.1.4 | `sha512-rBMvIzlpA8v6E+SJZoo++HAYqsLrkg7MSfIinMPFhmkorw7X+dOXVJQs+QT69zGkzMyfDnIMN2Wid1+NbL3T+A==` |
| dunder-proto@1.0.1 | `sha512-KIN/nDJBQRcXw0MLVhZE9iQHmG68qAVIBg9CqmUYjmQIhgij9U5MFvrqkUL5FbtyyzZuOeOt0zdeRe4UY7ct+A==` |
| es-define-property@1.0.1 | `sha512-e3nRfgfUZ4rNGL232gUgX06QNyyez04KdjFrF+LTRoOXmrOgFKDg4BCdsjW8EnT69eqdYGmRpJwiPVYNrCaW3g==` |
| es-errors@1.3.0 | `sha512-Zf5H2Kxt2xjTvbJvP2ZWLEICxA6j+hAmMzIlypy4xcBg1vKVnx89Wy0GbS+kf5cwCVFFzdCFh2XSCFNULS6csw==` |
| es-object-atoms@1.1.1 | `sha512-FGgH2h8zKNim9ljj7dankFPcICIK9Cp5bm+c2gQSYePhpaG5+esrLODihIorn+Pe6FGJzWhXQotPv73jTaldXA==` |
| events@3.3.0 | `sha512-mQw+2fkQbALzQ7V0MY0IqdnXNOeTtP4r0lN9z7AAawCXgqea7bDii20AYrIBrFd/Hx0M2Ocz6S111CaFkUcb0Q==` |
| evp_bytestokey@1.0.3 | `sha512-/f2Go4TognH/KvCISP7OUsHn85hT9nUkxxA9BEWxFn+Oj9o8ZNLm/40hdlgSLyuOimsrTKLUMEorQexp/aPQeA==` |
| fast-xml-parser@5.6.0 | `sha512-5G+uaEBbOm9M4dgMOV3K/rBzfUNGqGqoUTaYJM3hBwM8t71w07gxLQZoTsjkY8FtfjabqgQHEkeIySBDYeBmJw==` |
| for-each@0.3.5 | `sha512-dKx12eRCVIzqCxFGplyFKJMPvLEWgmNtUrpTiJIR5u97zEhRG8ySrtboPHZXx7daLxQVrl643cTzbab2tkQjxg==` |
| function-bind@1.1.2 | `sha512-7XHNxH7qX9xG5mIwxkhumTox/MIRNcOgDrxWsMt2pAr23WHp6MrRlN7FBSFpCpr+oVO0F744iUgR82nJMfG2SA==` |
| get-intrinsic@1.3.0 | `sha512-9fSjSaos/fRIVIp+xSJlE6lfwhES7LNtKaCBIamHsjr2na1BiABJPo0mOjjz8GJDURarmCPGqaiVg5mfjb98CQ==` |
| get-proto@1.0.1 | `sha512-sTSfBjoXBp89JvIKIefqw7U2CCebsc74kiY6awiGogKtoSGbgjYE/G/+l9sF3MWFPNc9IcoOC4ODfKHfxFmp0g==` |
| gopd@1.2.0 | `sha512-ZUKRh6/kUFoAiTAtTYPZJ3hw9wNxx+BIBOijnlG9PnrJsCcSjs1wyyD6vJpaYtgnzDrKYRSqf3OO6Rfa93xsRg==` |
| has-property-descriptors@1.0.2 | `sha512-55JNKuIW+vq4Ke1BjOTjM2YctQIvCT7GFzHwmfZPGo5wnrgkid0YQtnAleFSqumZm4az3n2BS+erby5ipJdgrg==` |
| has-symbols@1.1.0 | `sha512-1cDNdwJ2Jaohmb3sg4OmKaMBwuC48sYni5HUw2DvsC8LjGTLK9h+eb1X6RyuOHe4hT0ULCW68iomhjUoKUqlPQ==` |
| has-tostringtag@1.0.2 | `sha512-NqADB8VjPFLM2V0VvHUewwwsw0ZWBaIdgo+ieHtK3hasLz4qeCRjYcqfB6AQrBggRKppKF8L52/VqdVsO47Dlw==` |
| hash-base@3.1.2 | `sha512-Bb33KbowVTIj5s7Ked1OsqHUeCpz//tPwR+E2zJgJKo9Z5XolZ9b6bdUgjmYlwnWhoOQKoTd1TYToZGn5mAYOg==` |
| hasown@2.0.2 | `sha512-0hJU9SCPvmMzIBdZFqNPXWa6dqh7WdH0cII9y+CyS8rG3nL48Bclra9HmKhVVUHyPWNH5Y7xDwAB7bfgSjkUMQ==` |
| ieee754@1.2.1 | `sha512-dcyqhDvX1C46lXZcVqCpK+FtMRQVdIMN6/Df5js2zouUsqG7I6sFxitIC+7KYK29KdXOLHdu9zL4sFnoVQnqaA==` |
| inherits@2.0.4 | `sha512-k/vGaX4/Yla3WzyMCvTQOXYeIHvqOKtnqBduzTHpzpQZzAskKMhZ2K+EnBiSM9zGSoIFeMpXKxa4dYeZIQqewQ==` |
| is-callable@1.2.7 | `sha512-1BC0BVFhS/p0qtw6enp8e+8OD0UrK0oFLztSjNzhcKA3WDuJxxAPXzPuPtKkjEY9UUoEWlX/8fgKeu2S8i9JTA==` |
| is-typed-array@1.1.15 | `sha512-p3EcsicXjit7SaskXHs1hA91QxgTw46Fv6EFKKGS5DRFLD8yKnohjF3hxoju94b/OcMZoQukzpPpBE9uLVKzgQ==` |
| isarray@1.0.0 | `sha512-VLghIWNM6ELQzo7zwmcg0NmTVyWKYjvIeM83yjp0wRDTmUnrM678fQbcKBo6n2CJEF0szoG//ytg+TKla89ALQ==` |
| isarray@2.0.5 | `sha512-xHjhDr3cNBK0BzdUJSPXZntQUx/mwMS5Rw4A7lPJ90XGAO6ISP/ePDNuo0vhqOZU+UD5JoodwCAAoZQd3FeAKw==` |
| math-intrinsics@1.1.0 | `sha512-/IXtbwEk5HTPyEwyKX6hGkYXxM9nbj64B+ilVJnC/R6B0pH5G4V3b0pVbL7DBj4tkhBAppbQUlf6F6Xl9LHu1g==` |
| md5.js@1.3.5 | `sha512-xitP+WxNPcTTOgnTJcrhM0xvdPepipPSf3I8EIpGKeFLjt3PlJLIDG3u8EX53ZIubkb+5U2+3rELYpEhHhzdkg==` |
| mdb-reader@3.2.0 | `sha512-ShIlblasXhXGHmbHNztKdEGftALGo9NNrOviHCoSHqhYnAnMjbJSlsfHluCV5BrXpoeYNnaefviRTdik42qOAg==` |
| pako@2.1.0 | `sha512-w+eufiZ1WuJYgPXbV/PO3NCMEc3xqylkKHzp8bxp1uW4qaSNQUkwmLLEc3kKsfz8lpV1F8Ht3U1Cm+9Srog2ug==` |
| path-expression-matcher@1.5.0 | `sha512-cbrerZV+6rvdQrrD+iGMcZFEiiSrbv9Tfdkvnusy6y0x0GKBXREFg/Y65GhIfm0tnLntThhzCnfKwp1WRjeCyQ==` |
| possible-typed-array-names@1.1.0 | `sha512-/+5VFTchJDoVj3bhoqi6UeymcD00DAwb1nJwamzPvHEszJ4FpF6SNNbUbOS8yI56qHzdV8eK0qEfOSiodkTdxg==` |
| process-nextick-args@2.0.1 | `sha512-3ouUOpQhtgrbOa17J7+uxOTpITYWaGP7/AhoR3+A+/1e9skrzelGi/dXzEYyvbxubEF6Wn2ypscTKiKJFFn1ag==` |
| process@0.11.10 | `sha512-cdGef/drWFoydD1JsMzuFf8100nZl+GT+yacc2bEced5f9Rjk4z+WtFUTBu9PhOi9j/jfmBPu0mMEY4wIdAF8A==` |
| readable-stream@2.3.8 | `sha512-8p0AUk4XODgIewSi0l8Epjs+EVnWiK7NoDIEGU0HhE7+ZyY8D1IMY7odu5lRrFXGg71L15KG8QrPmum45RTtdA==` |
| readable-stream@3.6.2 | `sha512-9u/sniCrY3D5WdsERHzHE4G2YCXqoG5FTHUiCC4SIbr6XcLZBY05ya9EKjYek9O5xOAwjGq+1JdGBAS7Q9ScoA==` |
| ripemd160@2.0.3 | `sha512-5Di9UC0+8h1L6ZD2d7awM7E/T4uA1fJRlx6zk/NvdCCVEoAnFqvHmCuNeIKoCeIixBX/q8uM+6ycDvF8woqosA==` |
| safe-buffer@5.1.2 | `sha512-Gd2UZBJDkXlY7GbJxfsE8/nvKkUEU1G38c1siN6QP6a9PT9MmHB8GnpscSmMJSoF8LOIrt8ud/wPtojys4G6+g==` |
| safe-buffer@5.2.1 | `sha512-rp3So07KcdmmKbGvgaNxQSJr7bGVSVk5S9Eq1F+ppbRo70+YeaDxkw5Dd8NPN+GD6bjnYm2VuPuCXmpuYvmCXQ==` |
| set-function-length@1.2.2 | `sha512-pgRc4hJ4/sNjWCSS9AmnS40x3bNMDTknHgL5UaMBTMyJnU90EgWh1Rz+MC9eFu4BuN/UwZjKQuY/1v3rM7HMfg==` |
| sha.js@2.4.12 | `sha512-8LzC5+bvI45BjpfXU8V5fdU2mfeKiQe1D1gIMn7XUlF3OTUrpdJpPPH4EMAnF0DsHHdSZqCdSss5qCmJKuiO3w==` |
| stream-browserify@3.0.0 | `sha512-H73RAHsVBapbim0tU2JwwOiXUj+fikfiaoYAKHF3VJfA0pe2BCzkhAHBlLG6REzE+2WNZcxOXjK7lkso+9euLA==` |
| string_decoder@1.1.1 | `sha512-n/ShnvDi6FHbbVfviro+WojiFzv+s8MPMHBczVePfUpDJLwoLT0ht1l4YwBCbi8pJAveEEdnkHyPyTP/mzRfwg==` |
| strnum@2.2.3 | `sha512-oKx6RUCuHfT3oyVjtnrmn19H1SiCqgJSg+54XqURKp5aCMbrXrhLjRN9TjuwMjiYstZ0MzDrHqkGZ5dFTKd+zg==` |
| to-buffer@1.2.2 | `sha512-db0E3UJjcFhpDhAF4tLo03oli3pwl3dbnzXOUIlRKrp+ldk/VUxzpWYZENsw2SZiuBjHAk7DfB0VU7NKdpb6sw==` |
| typed-array-buffer@1.0.3 | `sha512-nAYYwfY3qnzX30IkA6AQZjVbtK6duGontcQm1WSG1MD94YLqK0515GNApXkoxKOWMusVssAHWLh9SeaoefYFGw==` |
| util-deprecate@1.0.2 | `sha512-EPD5q1uXyFxJpCrLnCc1nHnq3gOa6DZBocAIiI2TaSCA7VCJ1UJDMagCzIkXNsUYfD1daK//LTEQ8xiIbrHtcw==` |
| which-typed-array@1.1.20 | `sha512-LYfpUkmqwl0h9A2HL09Mms427Q1RZWuOHsukfVcKRq9q95iQxdw0ix1JQrqbcDR9PH1QDwf5Qo8OZb5lksZ8Xg==` |

## De unde vine fiecare (deciziile userului, 10.10.2026)

- **Chart.js (D1): pachetul npm oficial `chart.js@4.4.1`.** Fisierul nu e identic cu cel de pe cdnjs pe care il incarca
  versiunile pana la 0.29 (`chart.umd.min.js`, SRI `sha384-bs/nf9Fb…`): cdnjs il re-minifica. npm: `sha384-dug+JxfB…`.
  Aceeasi versiune, aceeasi sursa; testele aplicatiei au rulat de la inceput pe fisierul npm.
- **chartjs-plugin-annotation, FileSaver.js, docx**: pachetele npm; SHA-384 al fiecarui fisier e exact suma SRI din
  `index.html` pana la 0.29 (deci acelasi fisier byte cu byte cu cel de pe CDN).
- **SheetJS (D2): oglinda npm `@e965/xlsx@0.20.3`.** SheetJS nu mai publica pe npm dupa 0.18.5 (distributia oficiala e
  cdn.sheetjs.com); `@e965/xlsx` e oglinda pachetului oficial, iar `dist/xlsx.full.min.js` are exact suma SRI din
  `index.html` pana la 0.29 (`sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT`), deci e fisierul
  oficial. Apache-2.0: pachetul nu are fisier NOTICE; nota de atribuire e antetul fisierului („xlsx.js (C) 2013-present
  SheetJS”) si randul de copyright din LICENSE („Copyright (C) 2012-present SheetJS LLC”), ambele reproduse in panoul Licente.
- **mdb-reader**: inclus din v12.41, construit cu esbuild (mdb-reader 3.2.0 + polyfill-urile buffer si stream); nu e un fisier
  din pachet, deci suma de aici doar opreste o modificare accidentala. Ce contine si licentele: sectiunea de mai sus.
