# Contributing to IPC Manager

## Licence of contributions

Contributions are accepted under the licences of the project, the same ones under which it is distributed ("inbound = outbound"):

- code: **EUPL-1.2**;
- documentation (`docs/`, `README.md`), country profiles (`profiles/`) and demo data: **CC BY-SA 4.0**.

By submitting a contribution you confirm that you wrote it, or have the right to submit it, and that it may be distributed under these licences.

## Sign-off (DCO)

Each commit carries a `Signed-off-by:` line with your name, added with `git commit -s`. It certifies the Developer Certificate of Origin 1.1 (https://developercertificate.org/): that you have the right to submit the contribution under the licence of the project.

There is no contributor licence agreement: the author receives no rights beyond those of the licences. **Consequence:** once the first external contribution is accepted, the project can no longer be relicensed without the consent of every contributor whose work it contains.

## No patient or hospital data

Issues, pull requests, test data and examples must never contain patient identifiers (names, national identification numbers, file numbers, dates of birth together with other details), staff data, or files exported from a real hospital system (laboratory registers, HelicsWin.Net exports). Describe the shape of a file (its columns, its header), not its content; the tools `dev-tools/eu-tools/lis_shape.js` and `dev-tools/eu-tools/mdb_shape.js` print the shape of a file without the data.

## Before a pull request

- `node build.js`, then, once, `(cd dev-tools/eu-tools && npm ci --ignore-scripts)` for the test packages, then `node dev-tools/test_xdr_engine.js` and `node dev-tools/test_pure.js`;
- one change per pull request, with the reason in the description;
- Romanian interface texts are not changed together with a translation.

## Contact

The *Write to the author* button in the app (*Help*), or cpiaam.app@gmail.com.
