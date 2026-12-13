# PPS Intermediate Representation (IR) Schema

**Schema ID**: `ECDC-PPS-IR-v1.3` (0.31: `resistance[].pdr`; 0.37: `_source.schemaVersion`, `_source.study`, `_source.archivedFile`; 0.42: `hais[].relevantDevice`, `associatedCurrentWard`, `vasopressor`, the coded fields resolved; see „Version history” at the end)
**Scope**: Canonical JSON representation for a Point Prevalence Survey (PPS) study, independent of source tool.
**Status**: DRAFT — ready for S3 (adapter implementation)

## Purpose

Abstract layer between external PPS tools (HelicsWin.Net, future variants) and CPIAAM internal storage. All adapters parse their source format into this IR. CPIAAM reads only IR for display, analysis, and Word report generation.

```
[Sursă]                    [Adapter]                 [IR canonic]          [CPIAAM consumer]
HelicsWin.Net .mdb    ─►   helicwin_mdb.js    ─┐
ECDC CSV export       ─►   ecdc_csv.js        ─┼──►  PPS-IR-v1.0 JSON  ──►  pps store
Generic mapping       ─►   generic_mapping.js ─┘                           Word report
                                                                           Dashboard/analysis
```

## Design principles

1. **Flat with references** — matches source table structure; each collection is an array; relations by key (not nested). Easier adapter, simpler filtering/aggregation in JS.
2. **Semantic values over raw codes** where meaningful (`hasHai: true` instead of `p_has_hai: 4`). Original numeric codes NOT preserved — the mapping belongs in the adapter, not in IR.
3. **ECDC reference codes preserved** as-is for site types, microorganisms, antibiotic markers (`PN`, `SAU`, `OXA`). These ARE the international standard.
4. **ISO dates** (YYYY-MM-DD strings). No raw Date objects, no locale-specific formats.
5. **GDPR filtering** applied by adapter — IR never contains personal identifiers, data collector names, or free-text user fields that could leak identity.
6. **CPIAAM-opinionated scope** — only fields used by reports/analysis. Structural fields (IPC strategy matrix, COVID metadata, digital surveillance, user custom fields) are excluded. Extend schema when needed.
7. **Schema versioning** via `_schema` field. Breaking changes bump major version.

## Top-level structure

```json
{
  "_schema": "ECDC-PPS-IR-v1.3",
  "_generatedAt": "2026-04-17T10:30:00.000Z",
  "_source": {
    "tool": "HelicsWin.Net",
    "version": null,
    "schemaVersion": "12",
    "adapter": "helicwin_mdb@1.3",
    "sourceFile": "HelicsWinNetPPS_export_20260402_131043.zip",
    "archivedFile": "HelicsWinNetPPS_export_20260402_131043.mdb",
    "study": { "index": 1, "count": 2 },
    "parseTimeMs": 15,
    "warnings": []
  },
  "hospital": { ... },
  "wards": [ ... ],
  "patients": [ ... ],
  "hais": [ ... ],
  "resistance": [ ... ],
  "amu": [ ... ]
}
```

## 1. `hospital` — study metadata

Single object. One IR = one PPS study = one hospital × one period.

| Field | Type | Description | HelicsWin source |
|---|---|---|---|
| `code` | string | Hospital code (national registry) | `tbl_hosp.h_code` |
| `name` | string \| null | Hospital name (often null in HelicsWin export — CPIAAM fills from local config) | `tbl_hosp.h_name` |
| `studyStart` | string (ISO date) | PPS study start date | `tbl_hosp_data.s_dt_st` |
| `studyEnd` | string (ISO date) | PPS study end date | `tbl_hosp_data.s_dt_end` |
| `studyYear` | number | Derived: year of studyStart | — |
| `totalBeds` | number | Total hospital beds | `tbl_hosp_data.h_beds` |
| `ppsBeds` | number | Beds included in PPS | `tbl_hosp_data.h_beds_pps` |
| `ppsPatients` | number | Patients surveyed in PPS | `tbl_hosp_data.h_pats_pps` |
| `icuBeds` | number | ICU beds | `tbl_hosp_data.h_icu_beds` |
| `patientDaysYear` | number | Total patient-days previous year | `tbl_hosp_data.h_pat_days` |
| `dischargesYear` | number | Total discharges previous year | `tbl_hosp_data.h_dis` |
| `alcoholHandRubLitresYear` | number \| null | AHR consumption (L) prev year | `tbl_hosp_data.h_alc` |
| `fteIpcNurse` | number \| null | FTE infection control nurses | `tbl_hosp_data.h_fte_icnu` |
| `fteIpcDoctor` | number \| null | FTE infection control doctors | `tbl_hosp_data.h_fte_icmd` |
| `type` | number \| null | Hospital type code (ECDC) | `tbl_hosp_data.h_type` |

**Excluded**: IPC strategy matrix (h_strateg_*), COVID fields, digital surveillance metadata, validation fields (h_v_*), user custom fields (h_u_*), data collector personal info.

## 2. `wards[]` — section denominators

Array. One entry per ward included in the study.

| Field | Type | Description | HelicsWin source |
|---|---|---|---|
| `code` | string | Ward code (unique per hospital) | `tbl_ward.w_code` |
| `name` | string | Ward display name | `tbl_ward.w_name` |
| `specialty` | string \| null | Ward specialty. ECDC codes: `PED`, `NEO`, `ICU`, `MED`, `SUR`, `GO`, `GER`, `PSY`, `RHB`, `LTC`, `OTH`, `MIX`, `UNK` (protocol v6.1). HelicsWin stores the ID of its list (`tbl_ward_den1_w_spec`: 2 = PED … 14 = LTC); **v1.3 (adapter 1.4)** resolves it to the code (`HWN_W_SPEC`), up to adapter 1.3 the ID was passed as text (`"5"`). An ID not in the list = `HW:SPEC-<id>` with a warning; `aiSectionMap` uses the value only when it is an ECDC code, otherwise the ward name | `tbl_ward_den1.w_spec` |
| `surveyDate` | string (ISO date) | Date of ward survey | `tbl_ward_den1.s_dt` |
| `patientsSurveyed` | number | Count of patients in PPS for this ward | `tbl_ward_den1.w_pats` |
| `beds` | number \| null | Ward bed count | `tbl_ward_den1.w_beds` |
| `patientDaysYear` | number \| null | Ward patient-days prev year | `tbl_ward_den1.w_pat_days` |
| `alcoholHandRubLitresYear` | number \| null | AHR consumption ward (L) | `tbl_ward_den1.w_alc` |
| `bedsAhrDispenser` | number \| null | Beds with AHR dispenser at POC | `tbl_ward_den1.w_beds_ahr` |
| `rooms` | number \| null | Total rooms | `tbl_ward_den1.w_rooms` |
| `singleRooms` | number \| null | Single-bed rooms | `tbl_ward_den1.w_rooms_single` |

**Excluded**: w_hyg/w_alc_y (year aggregates), validation fields (w_v_*), user custom fields (w_u_*), data collector assignments.

## 3. `patients[]` — individual patient records

Array. Age/sex + device/risk-factor flags. No identifiers.

| Field | Type | Description | HelicsWin source |
|---|---|---|---|
| `patientId` | string | Sequential ID within hospital (NOT a personal identifier) | `tbl_pats.p_id` |
| `wardCode` | string | Reference to `wards[].code` | `tbl_pats.w_code` |
| `surveyDate` | string (ISO date) | Date patient surveyed | `tbl_pats.s_dt` |
| `admissionDate` | string (ISO date) | Hospital admission date | `tbl_pats.p_a_dt` |
| `ageYears` | number | Age in years | `tbl_pats.p_age_p1` |
| `ageMonths` | number \| null | Age in months (neonates) | `tbl_pats.p_age_m1` |
| `sex` | `'F'` \| `'M'` \| `'U'` | Sex (2→F, 3→M, 1/9/other→U) | `tbl_pats.p_sex` |
| `consultingSpecialty` | string \| null | Consultant / patient specialty code (protocol v6.1: `SURGEN`, `MEDGEN`, `ICUMED` … `MEDCOV`, `ICUCOV`). **v1.3**: resolved from the ID through `tbl_pats_w_conspec` (61 rows; `tbl_ward_den2_w_conspec` is a different list, 59 rows); up to adapter 1.3 the ID as text. Unknown ID = `HW:CONSPEC-<id>` | `tbl_pats.w_conspec` |
| `hasSurgery` | boolean | Underwent surgery since admission | derived: `tbl_pats.p_surg != 2` |
| `nhsnSurgeryCode` | number \| null | NHSN procedure code if surgery | `tbl_pats.p_surg` (when ≥ 3) |
| `mccabeScore` | number \| null | McCabe severity score (1-3) | `tbl_pats.p_mccabe` |
| `hasCvc` | boolean | Has central vascular catheter | derived: `p_cl != 2` |
| `hasPvc` | boolean | Has peripheral vascular catheter | derived: `p_pl != 2` |
| `hasUrinaryCatheter` | boolean | Has urinary catheter | derived: `p_uc != 2` |
| `hasMechanicalVentilation` | boolean | On mechanical ventilation | derived: `p_mv != 2` |
| `hasHai` | boolean | Has ≥1 active HAI | derived: `p_has_hai == 4` |
| `hasAmu` | boolean | Receiving ≥1 antimicrobial | derived: `p_has_amu == 4` |
| `birthWeightGrams` | number \| null | Neonate birth weight | `tbl_pats.p_neo_birth_weight` |

**GDPR-sensitive — EXCLUDED from IR**:
- `p_int_pat_code` (internal patient code — may contain real identifiers)
- `p_v_intpatcode` (validation of patient code)
- `p_v_comments` (free-text comments)
- All `p_u_*` user-defined fields (unknown content)

**Boolean derivation convention**: the yes / no lists the adapter reads (`tbl_pats_p_cl`, `_pl`, `_uc`, `_mv`, `_has_hai`, `_has_amu`) have `2 = N`, `3 = UNK`, `4 = Y` (ReferencePPS.mdb, schema 12; one map, `HWN_YESNO`). Until 0.42 this document said `9 = unknown`: the file says 3. The boolean fields are true only for Y; N, UNK and an empty value are false. Four yes / no lists of the hospital questionnaire (`tbl_hosp_data_h_v_fte_*`, `tbl_hosp_data_hc_ward_excl`) have another order (2 = Y, 3 = N, 4 = UNK) and no reader.

## 4. `hais[]` — healthcare-associated infections

Array. One entry per active HAI case. A patient can have multiple.

| Field | Type | Description | HelicsWin source |
|---|---|---|---|
| `patientId` | string | Reference to `patients[].patientId` | `tbl_hai.p_id` |
| `haiId` | string \| null | **Deprecated (v1.3).** Same value as `relevantDevice`. Up to adapter 1.3 it was read as „HAI sequence within patient” and passed the raw ID: `tbl_hai.i_id` is the relevant-device field of the protocol | `tbl_hai.i_id` |
| `site` | string | ECDC site code (`PN1` … `PN5`, `UTI-A`, `BSI`, `SSI-D`, `SSI-S`, `SSI-O`, `CDI`, `SYS-CSEP`, ...). The export stores the ID of `tbl_hai_i_site` (72 rows, with `SiteGroupCode`); **v1.3** resolves it (`HWN_HAI_SITE`), unknown ID = `HW:SITE-<id>` | `tbl_hai.i_site` |
| `onsetDate` | string (ISO date) | Date of HAI onset | `tbl_hai.i_ons_dt` |
| `presentOnAdmission` | boolean | True if present on admission | derived: `tbl_hai.i_adm` through `tbl_hai_i_adm` (2 = N, 3 = UNK, 4 = Y) = Y; a stored `'Y'` as well |
| `origin` | `'CURR'` \| `'OHOSP'` \| `'LTCF'` \| `'OTHUNK'` \| `'UNK'` | Origin of infection, protocol v6.1 codes (current hospital, other hospital, LTCF, other / unknown; `UNK` = empty). The export stores the ID of `tbl_hai_i_ori` (2 = CURR, 3 = OHOSP, 4 = LTCF, 5 = OTHUNK). Until 0.42 H3 this row listed `HAI` / `HAI-OTH`, which the protocol does not have; the demo IR wrote `HAI` | `tbl_hai.i_ori` |
| `bsiOrigin` | string \| null | For BSI: source (`C-CVC`, `C-PVC`, `S-PUL`, `S-UTI`, `S-SSI`, `S-OTH`, `UNK`) | `tbl_hai.i_b_ori` |
| `relevantDevice` | `'Y'` \| `'N'` \| `'UNK'` \| `'NA'` \| `'HW:…'` \| null | **v1.3.** Protocol v6.1: „Relevant device in situ: yes/no/unknown. To be specified for PN, BSI, NEO-LCBI, NEO-CNSB and UTI only. Answer ‘Yes’ if a relevant invasive device was in situ (even intermittently) for any amount of time within a 48-hour time period (seven days for UTIs) before onset of the infection …” (the full clause in the adapter). NA = the other sites | `tbl_hai.i_id` (`tbl_hai_i_id`: 2 = N, 3 = UNK, 4 = Y, 5 = NA) |
| `associatedCurrentWard` | `'Y'` \| `'N'` \| `'UNK'` \| `'HW:…'` \| null | **v1.3.** Protocol v6.1: „HAI associated to current ward. An HAI is associated with the current ward if the infection started on day 3 or later after admission to the current ward …” (the full clause in the adapter) | `tbl_hai.i_currentward` (2 = N, 3 = UNK, 4 = Y) |
| `vasopressor` | `'Y'` \| `'N'` \| `'UNK'` \| `'HW:…'` \| null | **v1.3.** Protocol v6.1: „Vasopressor treatment (e.g. norepinephrine, epinephrine, vasopressin, phenylephrine, dopamine) was initiated for the treatment of the consequences of the HAI (marker of septic shock).” | `tbl_hai.i_vasopressor` (2 = N, 3 = UNK, 4 = Y) |
| `currentWardCode` | string \| null | **Deprecated (v1.3).** Same value as `associatedCurrentWard`. Up to adapter 1.3 read as „ward where HAI reported” and passed the raw ID | `tbl_hai.i_currentward` |
| `onVasopressor` | boolean \| null | Derived from `vasopressor`: Y = true, N = false, otherwise null (up to adapter 1.3 always null on a real export: it expected Y / N and found an ID) | derived: `tbl_hai.i_vasopressor` |

**Excluded**: validation fields (`i_u_*`), user custom text (`i_u_usertext*`).

## 5. `resistance[]` — antibiogram records

Array. One entry per (HAI × microorganism). Max 2 antibiotic markers tested per row (HelicsWin schema limitation: UNIQUE on `h_code, p_id, i_site, i_mo`).

| Field | Type | Description | HelicsWin source |
|---|---|---|---|
| `patientId` | string | Reference to `patients[].patientId` | `tbl_hai_res.p_id` |
| `site` | string | HAI site (join key to `hais[]`), resolved through the same list as `hais[].site` | `tbl_hai_res.i_site` |
| `microorganism` | string | Microorganism code, six letters as in the protocol v6.1 („e.g. STAAUR=Staphylococcus aureus”). The 4.8.1 export stores the ID of `tbl_hai_res_i_mo` (153 rows, 152 with a code; Fable, 13.10.2026); **v1.3** resolves it (`HWN_HAI_MO`), unknown ID = `HW:MO-<id>` with a warning. The short codes (`SAU`, `ECO`, `KPN`, `PAE`, `ENF`, `ENM` …) accepted from 0.31 to 0.41 came from the synthetic sample, not from HelicsWin, and are no longer recognised (D13) | `tbl_hai_res.i_mo` |
| `marker1` | object \| null | First antibiotic marker result | `ir_ab1` + `ir_sir1` |
| `marker1.antibiotic` | string | Marker code. Protocol v6.1: `OXA`, `GLY` (S. aureus), `GLY` (Enterococcus spp.), `C3G`, `CAR` (Enterobacterales), `CAR` (P. aeruginosa, Acinetobacter spp.). Other codes (the sample has `COL`, `FLQ`) are kept and not counted | `ir_ab1` |
| `marker1.sir` | `'S'` \| `'I'` \| `'R'` \| `'U'` \| `'IR'` \| `'HW:…'` | Susceptibility of the group (the protocol: „report the least susceptible result for the group”). **v1.3**: resolved from the ID of `tbl_hai_res_ir_sir1` (2 = S, 3 = I, 4 = R, 5 = U „Unknown susceptibility”, 6 = IR „Intermediate or Resistant (non-susceptible, old classification)”). How `ppsMarkerCounts` reads U and IR: see „Resistance interpretation” below | `ir_sir1` |
| `marker2` | object \| null | Second marker (same shape as marker1; `ir_sir2` through `tbl_hai_res_ir_sir2`, the same codes) | `ir_ab2` + `ir_sir2` |
| `pdr` | `'N'` \| `'P'` \| `'C'` \| `'UNK'` \| `'HW:…'` \| null | **v1.1.** PDR as the protocol codes it: N = not PDR, P = possibly PDR (R or I to all agents tested locally), C = confirmed PDR (by a reference laboratory), UNK. **v1.3**: the ID of `tbl_hai_res_ir_pdr` (2 = N, 3 = P, 4 = C, 5 = U → UNK) is resolved first; an unknown ID = `HW:PDR-<id>`, another stored value `HW:<value>`, with a warning | `tbl_hai_res.ir_pdr` |
| `panDrugResistant` | boolean \| null | **Deprecated (v1.0).** `true` only for `pdr`=C, `false` for N, otherwise null. Up to adapter 1.1 it read only Y / N, so P and C were lost | derived from `pdr` |

**Resistance interpretation** (not stored, derived at report time; 0.31): one implementation, `ppsMarkerCounts(ir)` in `pps.js`,
read by Word table II.6, the "ECDC details" panel and the Word conclusion. Groups by `ppsMoGroup(code)`: the `ASTGroupCode` of the code in
`tbl_hai_res_i_mo` (`STAAUR`, `ENC`, `NE` = Enterobacterales, `PSEAER`, `ACI`; 0.42), and for a code outside that list the six-letter prefixes
(the fallback for IRs written with codes: the demo, older imports; on the 152 codes of the list both give the same group). Rows `PPS_MARKERS`:
- MRSA: S. aureus, `OXA` = R · VRSA: S. aureus, `GLY` = R · VRE: Enterococcus spp., `GLY` = R
- 3GC-NS: Enterobacterales (E. coli, Klebsiella, Enterobacter, Proteus, Citrobacter, Serratia, Morganella), `C3G` = R or I
- CAR-NS: Enterobacterales, P. aeruginosa and Acinetobacter spp. (three rows), `CAR` = R or I
- Denominator: isolates of the group with the marker reported (S, I or R); UNK or missing is not counted.
- IR (0.42, H3): the HelicsWin code 6 „Intermediate or Resistant (non-susceptible, old classification)” is not a protocol v6.1 value (the
  protocol has S / I / R / U: „SIR: S=susceptible, standard, I=susceptible, increased exp, R=resistant, U=unk”; „I now stands for
  ‘susceptible, increased exposure’, previously for ‘intermediate susceptibility’”). IR at a -NS marker (3GC-NS, CAR-NS) counts as non-susceptible,
  in the numerator and the denominator. At the R markers (MRSA, VRSA, VRE) IR is ambiguous (it may be I): the isolate is left out of the
  numerator and the denominator, counted as `irOut` on the row, and a warning is written under Word table II.6 and in the „ECDC details”
  panel („N isolates with IR at <marker>”, `ppsMarkerIrNotes`). U (and UNK) stay out everywhere. In the least-susceptible order IR sits
  between I and R (I + IR = IR, IR + R = R).

## 6. `amu[]` — antimicrobial use records

Array. One entry per antibiotic prescription per patient. A patient can have multiple.

| Field | Type | Description | HelicsWin source |
|---|---|---|---|
| `patientId` | string | Reference to `patients[].patientId` | `tbl_amu.p_id` |
| `atc` | string | ATC code (WHO, e.g. `J01CA04` = amoxicillin) | `tbl_amu.amu_atc` |
| `atcName` | string \| null | Antibiotic name from the HelicsWin reference (`HWN_ATC_NAMES`), e.g. `Ceftriaxone` | `helicwin_code_map.js` |
| `indication` | string | Indication (protocol v6.1): `CI` community, `LI` long-term care, `HI` hospital infection, `SP1` / `SP2` / `SP3` surgical prophylaxis (single dose / one day / >1 day), `MP` medical prophylaxis, `O` other, `UI` unknown indication, `UNK` | `tbl_amu.amu_ind` |
| `diagnosis` | string \| null | Diagnosis site code (ECDC list) | `tbl_amu.amu_dia` |
| `route` | `'P'` \| `'O'` \| `'R'` \| `'I'` \| `'UNK'` | Administration route (parenteral/oral/rectal/inhalation/unknown) | `tbl_amu.amu_rou` |
| `reasonInNotes` | boolean | Reason documented in patient notes | derived: `tbl_amu.amu_rea` |
| `brand` | string \| null | Brand name (optional) | `tbl_amu.amu_brand` |
| `startDate` | string (ISO date) \| null | Treatment start | `tbl_amu.amu_startdate` |
| `indicationStartDate` | string (ISO date) \| null | Indication documented start | `tbl_amu.amu_ind_dt_st` |
| `dosage` | number \| null | Dose per administration | `tbl_amu.amu_dosage` |
| `dosageStrength` | number \| null | Strength per unit | `tbl_amu.amu_dosage_strength` |
| `dosageUnit` | string \| null | Unit (mg, g, IU, ...) | `tbl_amu.amu_dosage_strength_unit` |
| `changed` | boolean \| null | Treatment changed: false for N, true for E / D / S / A / OU, null for UNK or missing | derived: `tbl_amu.amu_change` |
| `changeReason` | string \| null | `E` escalation, `D` de-escalation, `S` switch IV to oral, `A` adverse effects, `OU` other/unknown reason; null when not changed | `tbl_amu.amu_change` |

**Derived at report time** (not stored):
- AWaRe category (`Access` / `Watch` / `Reserve` / `NotClassified`) — via ATC→AWaRe mapping table (already in CPIAAM `data_atb.js`)

## Example (full IR from synthetic sample)

Excerpt — based on `helicswin_sample_with_hai_SYNTHETIC.mdb`:

```json
{
  "_schema": "ECDC-PPS-IR-v1.0",
  "_generatedAt": "2026-04-17T10:30:00.000Z",
  "_source": {
    "tool": "HelicsWin.Net",
    "version": "4.7",
    "adapter": "helicwin_mdb@1.0"
  },
  "hospital": {
    "code": "002215",
    "name": null,
    "studyStart": "2025-12-09",
    "studyEnd": "2025-12-12",
    "studyYear": 2025,
    "totalBeds": 191,
    "ppsBeds": 148,
    "ppsPatients": 71,
    "icuBeds": 5,
    "patientDaysYear": 26682,
    "dischargesYear": 4007,
    "alcoholHandRubLitresYear": 202,
    "fteIpcNurse": 4,
    "fteIpcDoctor": 4
  },
  "wards": [
    {
      "code": "SURGEN",
      "name": "Chirurgie Generala",
      "surveyDate": "2025-12-12",
      "patientsSurveyed": 10,
      "beds": 15,
      "patientDaysYear": 3820,
      "alcoholHandRubLitresYear": 8
    }
  ],
  "patients": [
    {
      "patientId": "107",
      "wardCode": "SURGEN",
      "surveyDate": "2025-12-12",
      "admissionDate": "2025-12-04",
      "ageYears": 87,
      "sex": "M",
      "hasSurgery": true,
      "nhsnSurgeryCode": 17,
      "mccabeScore": 2,
      "hasCvc": false,
      "hasPvc": true,
      "hasUrinaryCatheter": false,
      "hasMechanicalVentilation": false,
      "hasHai": true,
      "hasAmu": true
    }
  ],
  "hais": [
    {
      "patientId": "107",
      "haiId": "1",
      "site": "SSI-D",
      "onsetDate": "2025-12-10",
      "presentOnAdmission": false,
      "origin": "HAI",
      "bsiOrigin": null
    }
  ],
  "resistance": [
    {
      "patientId": "107",
      "site": "SSI-D",
      "microorganism": "PAE",
      "marker1": { "antibiotic": "CAR", "sir": "I" },
      "marker2": { "antibiotic": "FLQ", "sir": "R" }
    }
  ],
  "amu": [
    {
      "patientId": "107",
      "atc": "J01DH02",
      "indication": "HI",
      "diagnosis": "SST",
      "route": "P",
      "reasonInNotes": true,
      "startDate": "2025-12-09"
    }
  ]
}
```

## Source-specific code resolution (adapter responsibility)

**Critical finding from S2 validation** — HelicsWin.Net stores many coded fields as **internal integer IDs** rather than ECDC-standard string codes. The adapter MUST resolve these to canonical codes before placing them in IR.

Fields affected in `amu[]`:

| IR field | HelicsWin source | Raw value example | Canonical target |
|---|---|---|---|
| `atc` | `tbl_amu.amu_atc` | `139` (integer ID) | `J01DH02` (WHO ATC) |
| `indication` | `tbl_amu.amu_ind` | `4` | `HI` / `CI` / `SP1` / etc. |
| `diagnosis` | `tbl_amu.amu_dia` | `17` | ECDC diagnosis code (e.g. `SST`) |
| `route` | `tbl_amu.amu_rou` | `4` | `P` / `O` / `R` / `I` |

**Adapter strategy** (for S3):
1. Ship a static lookup table (`helicwin_code_map.js`) with HelicsWin ID → canonical code mappings. Extracted from HelicsWin's reference files or ECDC PPS Protocol v6.0 Annex.
2. If lookup fails, store raw value prefixed as `HW:139` (unresolved) and log warning with count.
3. Consumers (Word report, analysis) check for `HW:` prefix and degrade gracefully (show raw, don't crash).

**Fields NOT affected** — correction at 0.42 (H2): this list was written from the synthetic sample. In the real 4.8.1 export (Fable,
13.10.2026) every coded field holds an ID, including HAI `site`, microorganisms, S/I/R, PDR, the device / ward / vasopressor fields and the ward
and patient specialty; adapter 1.4 resolves them through the code map generated from ReferencePPS.mdb. A value already stored as a code (the
synthetic sample) passes unchanged. Still to confirm on the first export with HAI (C16 point 7): the antibiotic markers `ir_ab1` / `ir_ab2`,
kept as stored (`OXA`, `C3G`, `CAR` … in the sample).

## Mapping cheatsheet — HelicsWin numeric codes

| HelicsWin field | Numeric values | IR translation |
|---|---|---|
| `p_sex` | 2=F, 3=M, 4=O, 5=UNK (`tbl_gender`) | `sex: 'F' \| 'M' \| 'U'` |
| `p_has_hai` | 2=N, 3=UNK, 4=Y (until 0.42 written here as „9=unknown”) | `hasHai: boolean` (Y→true) |
| `p_has_amu` | 2=N, 3=UNK, 4=Y | `hasAmu: boolean` (Y→true) |
| `p_surg` | 2=no, ≥3=NHSN code | `hasSurgery: boolean` + `nhsnSurgeryCode: number \| null` |
| `p_cl/p_pl/p_uc/p_mv` | 2=N, 3=UNK, 4=Y | `hasCvc/Pvc/Uc/Mv: boolean` |
| `p_mccabe` | 2=NONFATAL, 3=ULTFATAL, 4=RAPFATAL, 5=UNK (`tbl_pats_p_mc`) | `mccabeScore: 1\|2\|3\|null` |
| `i_adm` | 2=N, 3=UNK, 4=Y (`tbl_hai_i_adm`; a stored `'Y'` as well) | `presentOnAdmission: boolean` |
| `i_site` | ID of `tbl_hai_i_site` (6=PN1 … 18=BSI …) | `site` (v1.3) |
| `i_id` | 2=N, 3=UNK, 4=Y, 5=NA (`tbl_hai_i_id`) | `relevantDevice` (v1.3) |
| `i_currentward` | 2=N, 3=UNK, 4=Y | `associatedCurrentWard` (v1.3) |
| `i_vasopressor` | 2=N, 3=UNK, 4=Y | `vasopressor`, `onVasopressor` (v1.3) |
| `i_mo` | ID of `tbl_hai_res_i_mo` (116=STAAUR, 79=KLEPNE, 55=ESCCOL …) | `microorganism` (v1.3) |
| `ir_sir1/ir_sir2` | 2=S, 3=I, 4=R, 5=U, 6=IR | `marker1/2.sir` (v1.3) |
| `w_conspec` | ID of `tbl_pats_w_conspec` | `consultingSpecialty` (v1.3) |
| `h_type` | 15=PRIM, 16=SEC, 17=TERT, 18=SPEC, 19=UNK | `hospital.type` (v1.3; up to adapter 1.3 the ID) |
| `i_ori` | 2=CURR, 3=OHOSP, 4=LTCF, 5=OTHUNK (`tbl_hai_i_ori`) | `origin` (a stored code passes as-is) |
| `amu_ind` | 2=CI, 3=LI, 4=HI, 6=SP1, 7=SP2, 8=SP3, 9=MP, 10=UI, 11=UNK, 12=O | `indication` (code map) |
| `amu_rou` | 2=I, 3=O, 4=P, 5=R, 6=UNK | `route` (code map) |
| `amu_rea` | 2=N, 3=UNK, 4=Y | `reasonInNotes: boolean` (Y→true) |
| `amu_change` | 2=N, 3=E, 4=D, 6=S, 7=A, 8=OU, 11=UNK | `changed` + `changeReason` |
| `w_spec` | ID of `tbl_ward_den1_w_spec` (2=PED … 14=LTC) | `specialty` (v1.3; up to adapter 1.3 passed unchanged) |
| `ir_pdr` | 2=N, 3=P, 4=C, 5=U (`tbl_hai_res_ir_pdr`) | `pdr` (v1.1, the ID resolved from v1.3); anything else `HW:…` |

**Observed quirk**: `p_has_amu=4` and `p_has_hai=4` where ECDC standard uses `1`. HelicsWin v4.7 custom encoding. Documented in S1.5 README.

## What is NOT in IR (v1.0)

### Excluded by design — not used by CPIAAM reports
- IPC strategy matrix (`h_strateg_*` 30+ fields)
- COVID metadata (`h_covid*`, `h_vaccoverage_*`)
- Digital/structured surveillance flags (`h_digital_*`, `h_structured_*`)
- Hospital validation comments (`h_v_*`)
- Universal masking, e-surveillance flags (`h_universalmasking`, `h_esurv_*`)
- MMS metadata (`h_mms_*`)

### Excluded for GDPR
- `p_int_pat_code` / `p_v_intpatcode` (patient identifiers)
- Data collectors (names)
- All `*_u_usertext*` fields (unknown content)
- All `*_v_comments` fields (free text)

### Can be added in future minor versions (v1.1+)
- PPS strategy matrix summary (if reports need it)
- Hospital specialty categorization
- Contact isolation tracking

## Adapter contract (for S3 and beyond)

Every adapter MUST:

1. Export a function `parseXxxToIR(input) → Promise<IR>` where `input` is the native format (File for .mdb, string for CSV, etc.)
2. Set `_source.tool`, `_source.version`, `_source.adapter` fields
3. Drop all GDPR-sensitive fields listed above — never pass through
4. Translate numeric codes to semantic values per the cheatsheet
5. Use ISO date strings (adapter responsible for timezone handling)
6. Return `null` (not `undefined`, not `""`) for missing optional fields
7. If a field is REQUIRED and missing, throw with a clear error referencing the source column
8. Preserve ECDC codes (sites, microorganisms, antibiotics, routes) exactly as in source

Every adapter SHOULD:
- Log warnings for unknown/unexpected values in numeric code fields
- Flag schema drift (new columns in source not in IR) in console
- Be idempotent — same input → same IR

## Future adapters (placeholder)

```
src/js/pps_adapters/
  helicwin_mdb.js       ← S3 deliverable (RO, primary)
  ecdc_csv.js           ← potential EU generic
  generic_mapping.js    ← fallback with column-mapping wizard UI
```

Each adapter is self-contained — core CPIAAM code only imports IR consumers, never adapters directly. UI picks adapter by file extension or user choice.

## Schema evolution

Breaking changes (new major version):
- Renaming or removing a top-level collection
- Changing field types (string→number, required→optional)
- Dropping a field that existing consumers depend on

Non-breaking (minor version bump):
- Adding new optional fields
- Adding new top-level collections
- Expanding enum values (new ECDC codes)

Adapters declare the IR version they produce in `_schema`. Consumers should validate and log a warning if they encounter a higher version than expected.

## Version history

- **v1.0** (CPIAAM v12.41): first version, adapter `helicwin_mdb@1.0` / `@1.1`.
- **v1.1** (IPC Manager 0.31, adapter `helicwin_mdb@1.2`): `resistance[].pdr` with the protocol codes N / P / C / UNK (non-breaking: a new
  field); `panDrugResistant` kept, derived from it, deprecated. Documented here for the first time (already produced by the adapter):
  `amu[].atcName`, `amu[].changeReason`, `_source.parseTimeMs`, `_source.warnings`, the indication codes SP1 / SP2 / SP3 / UI. Recorded:
  ward specialty is a HelicsWin internal number; microorganism codes in six-letter form per the protocol, short form accepted.
- **v1.2** (IPC Manager 0.37, adapter `helicwin_mdb@1.3`; non-breaking, new fields): `_source.schemaVersion` = the database schema from
  table `settings` (column `version`; 12 in the HelicsWin.Net 4.8.1 export), null when absent; `_source.version` is null (the export does
  not carry the application version; up to v1.1 the adapter wrote the constant „4.7” whatever the file); `_source.study` = `{index, count}`,
  the row of `tbl_hosp_data` imported and how many studies the file holds (one export can hold several: patients by `tbl_pats.s_dt` within
  `[s_dt_st, s_dt_end]`, ward denominators by `s_dt_st` or `s_dt`, HAI / resistance / AMU by `p_id`; with one study nothing is filtered);
  `_source.archivedFile` = the `.mdb` read from a `.zip` (null otherwise).
- **v1.3** (IPC Manager 0.42, adapter `helicwin_mdb@1.4`; non-breaking: new fields, coded values): the 4.8.1 export stores coded fields
  as IDs of the HelicsWin lists, now resolved through `helicwin_code_map.js` (generated from ReferencePPS.mdb, schema 12):
  `resistance[].microorganism` / `site` / `marker*.sir` / `pdr`, `hais[].site` / `presentOnAdmission`, `wards[].specialty`,
  `patients[].consultingSpecialty`, `hospital.type` (a code instead of the ID). New in `hais[]`: `relevantDevice` (Y / N / UNK / NA),
  `associatedCurrentWard` (Y / N / UNK), `vasopressor` (Y / N / UNK), with the protocol clauses in the adapter. `haiId` and
  `currentWardCode` are kept for older readers with the new coded value (= `relevantDevice`, `associatedCurrentWard`) and are deprecated;
  `onVasopressor` is derived from `vasopressor`. An ID not in a list = `HW:<FIELD>-<id>` with a warning, as for AMU. The microorganism
  short codes accepted since v1.1 are no longer recognised (D13). The boolean convention „9 = unknown” written here up to v1.2 was wrong:
  the file has 3 = UNK. Reading of IR at the markers (0.42 H3, no field change): see „Resistance interpretation”. The demo IR writes
  `hais[].origin` with the protocol code `CURR` (until 0.42 H3 „HAI”, which the Word report labelled the same way).
