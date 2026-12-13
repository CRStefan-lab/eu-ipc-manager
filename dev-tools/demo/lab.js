// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// Demo: laboratory isolates (Antibiograma Locala, Clasificare MDR/XDR, Raport microbiologic) and the
// XDR / PDR alert register. Stores: lab_isolates, ipc_registry (kind 'amr_alert' only).
// Also completes the HAI cases of ctx.stores.iaam IN PLACE: bulletins / bulletin_nr and the
// antibiogram (germeni[].susceptibility) of the organism the isolate was grown from.
//
// ── Record shape (exactly what the laboratory import writes) ─────────────────────────────────────
// processLabAuto / processLabESpital (antibiograma.js:1012-1031, 1116-1137):
//   year (Number, from the isolate's own date), nr_buletin (String), patient_initials ('A.B.'),
//   date ('YYYY-MM-DD'), section (config section id), sample_type (lower case), organism +
//   organism_code (name and code from data_germeni.js, as _labMatchGerm stores them),
//   susceptibility [{atb_code, atb_name, result:'S'|'I'|'R'}], source 'lab' | 'iaam',
//   iaam_case_id (null | HAI case id), _import_batch.
// No MIC is stored. "Istoric Importuri Laborator" is computed from _import_batch + _createdAt
// (antibiograma.js:190-208), and a backup restore adds no metadata (backup.js:126-128), so
// _createdAt is written here; the other pt() metadata is omitted (BUILD_SPEC).
// A batch is "complete" (XDR can be confirmed) when it holds any S or I (xdr.js:477-484): all are.
//
// ── Antibiotic names ─────────────────────────────────────────────────────────────────────────────
// ATB_LIST names verbatim (data_atb.js), so atb_code matches on every import path, every name has
// a category in the Magiorakos tables (xdr.js:68-149) and in the report (raport_micro.js:31-54).
// Left out on purpose: Cefepima, Aztreonam, Daptomicina, Benzilpenicilina and antifungals — the
// report has no category for them, so they would appear under "Denumiri nerecunoscute" and as an
// amber note in the Word report, and mapping them there breaks the XDR engine (app defect: the
// alias value is a report key, which xdrFindCat, xdr.js:306-307, then matches as a drug name).
// Candida isolates carry no antibiogram.
//
// ── Panel rules (each checked against xdrClassify and, for HAI-linked isolates, mdrSuggest) ──────
// - Wild-type P. aeruginosa is reported S, not the EUCAST "I": the engine counts I as
//   non-susceptible (xdr.js:64), so a wild-type strain reported with "I" would come out XDR.
// - AmpC producers (Enterobacter, Citrobacter, Serratia, K. aerogenes): their expected-resistant
//   agents (Ampicilina, Amoxicilina+Acid clavulanic, Cefuroxima) are not reported; the engine has
//   no intrinsic-resistance table and would call a wild-type E. cloacae MDR.
// - ESBL panels keep >= 3 fully susceptible categories (carbapenems, aminoglycosides, pip-tazo):
//   with gentamicin R and no colistin, an ESBL K. pneumoniae comes out "posibil XDR".
// - Acinetobacter panels include a tetracycline (key category, xdr.js:203).
// - Carbapenem-resistant K. pneumoniae / A. baumannii with colistin (and tigecycline) S are XDR.
// - HAI-linked panels give, in the wizard's own suggestion (mdrSuggest, iaam.js:55-116), the label
//   the case already has, so the germ card shows no "Antibiograma indica ..." warning. Exception
//   the data cannot avoid: for carbapenem-resistant Enterobacterales mdrSuggest always proposes
//   'CRE', so a case labelled CPE / KPC / XDR shows that prompt.
//
// ── Alert register (ipc_registry, kind 'amr_alert'; shape of xdrSaveAlert, xdr.js:1173-1214) ────
// Every isolate the engine classifies XDR or suspected PDR gets an entry, except the most recent
// one of 2026, left "neinscris" so the "+" button has something to show. iso_key =
// year|nr_buletin|organism (xdr.js:497). Status from the time since sampling: > 60 days 'inchis',
// otherwise 'monitorizare' ('initial' in the first 5 days).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const C = require('./common');

const SRC = path.join(__dirname, '..', '..', 'src', 'js');
const HOSPITAL = 'Spital Demo Municipal Exemplu';
const VALIDATOR = 'Dr. Elena Demo';

// ── reference data and the app's own classifier, loaded from src/ ────────────────────────────────
// xdr.js reads COUNTRY at load (xdr.js:1238, export header); only that field is needed here
const APP = { CFG: { lang: 'ro' }, COUNTRY: { authorities: { publicHealthDir: 'DSP' } } };
vm.createContext(APP);
['data_germeni.js', 'raport_micro.js', 'xdr.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), APP, { filename: f }));
const GERMENI = vm.runInContext('GERMENI_LIST', APP);
const GERM_BY_CODE = {};
GERMENI.forEach(g => g.items.forEach(it => { GERM_BY_CODE[it.c] = it.n; }));
const ATB_CODE = {};
fs.readFileSync(path.join(SRC, 'data_atb.js'), 'utf8').replace(/\{a:'([A-Z0-9]+)',n:'([^']+)',ddd:/g, (m, a, n) => { ATB_CODE[n] = a; });

// Organism of a germeni entry -> {code, name} as the import would store it (_labMatchGerm order:
// exact code, full normalised name, genus + species). Unknown code: resolved from the name.
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\b(spp|sp|species)\b\.?/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
function resolveGerm(code, name) {
  if (code && GERM_BY_CODE[code]) return { code: code, name: GERM_BY_CODE[code] };
  const n = norm(name), t = n.split(' ');
  let hit = Object.keys(GERM_BY_CODE).find(c => norm(GERM_BY_CODE[c]) === n);
  if (!hit && t.length >= 2) hit = Object.keys(GERM_BY_CODE).find(c => { const y = norm(GERM_BY_CODE[c]).split(' '); return y.length >= 2 && y[0] === t[0] && y[1] === t[1]; });
  return hit ? { code: hit, name: GERM_BY_CODE[hit] } : null;
}
// Panel family of an organism code; null = no isolate (C. difficile, viruses, moulds, rare bacteria).
function family(code) {
  if (/^(ESCCOL|SAL|SHI|YER|ETB)/.test(code)) return 'ECO';
  if (code === 'KLEAER') return 'AMPC';
  if (/^KLE/.test(code)) return 'KLE';
  if (/^(ENB|CIT|SER|MOGSPP|PRVSPP|HAFSPP)/.test(code)) return 'AMPC';
  if (/^PRT/.test(code)) return 'PRT';
  if (code === 'STAAUR') return 'SAU';
  if (/^STA/.test(code)) return 'CNS';
  if (code === 'ENCFAI') return 'EFM';
  if (/^ENC/.test(code)) return 'EFA';
  if (code === 'PSEAER') return 'PSA';
  if (/^ACI/.test(code)) return 'ACI';
  if (/^STR/.test(code)) return 'STR';
  if (/^CAN/.test(code)) return 'CAN';
  return null;
}
// germeni[].mdr label (MDR_BY_CODE values, iaam.js:265-309) -> phenotype
function phenOf(label) {
  const l = String(label || '').toUpperCase();
  if (!l || l === 'NU') return 'wt';
  if (l === 'ESBL' || l === 'AMPC') return 'esbl';
  if (l === 'CRE' || l === 'CPE' || l === 'KPC' || l === 'CAR-R') return 'cr';
  if (l === 'MRSA' || l === 'MRS') return 'mr';
  if (l === 'VRE' || l === 'VRSA') return 'vr';
  if (l === 'XDR') return 'xdr';
  if (l === 'PDR') return 'pdr';
  return 'mdr';
}

// ── antibiogram panels ───────────────────────────────────────────────────────────────────────────
const AMC = 'Amoxicilina+Acid clavulanic', PTZ = 'Piperacilina+Tazobactam', SAM = 'Ampicilina+Sulbactam',
  IMI = 'Imipenem+Cilastatina', SXT = 'Sulfametoxazol+Trimetoprim (Co-trimoxazol)', COL = 'Colistina (Polimixina E)';
function sus(pairs) {
  return pairs.filter(p => p[1]).map(([n, r]) => {
    if (!ATB_CODE[n]) throw new Error('lab.js: ' + n + ' is not in data_atb.js');
    return { atb_code: ATB_CODE[n], atb_name: n, result: r };
  });
}
// o = {rng, f (resistance factor of the year), linked (HAI isolate: no random extra resistance), urine, code}
const RS = (o, p) => (!o.linked && o.rng.bool(Math.min(0.95, p * o.f))) ? 'R' : 'S';
const PANELS = {
  eco_wt: o => [['Ampicilina', o.rng.bool(0.5) ? 'R' : 'S'], [AMC, 'S'], [PTZ, 'S'], ['Cefuroxima', 'S'], ['Cefotaxima', 'S'], ['Ceftazidima', 'S'],
    ['Ertapenem', 'S'], ['Meropenem', 'S'], ['Gentamicina', 'S'], ['Amikacina', 'S'], ['Ciprofloxacina', RS(o, 0.18)], [SXT, o.linked ? (o.rng.bool(0.3) ? 'R' : 'S') : RS(o, 0.28)],
    o.urine ? ['Nitrofurantoina', 'S'] : [], o.urine ? ['Fosfomicina', 'S'] : []],
  eco_esbl: o => [['Ampicilina', 'R'], [AMC, o.rng.bool(0.5) ? 'R' : 'I'], [PTZ, 'S'], ['Cefuroxima', 'R'], ['Cefotaxima', 'R'], ['Ceftazidima', 'R'],
    ['Ertapenem', 'S'], ['Meropenem', 'S'], ['Gentamicina', o.rng.bool(0.4) ? 'R' : 'S'], ['Amikacina', 'S'], ['Ciprofloxacina', 'R'], [SXT, 'R'],
    o.urine ? ['Nitrofurantoina', 'S'] : [], ['Fosfomicina', 'S']],
  kpn_wt: o => [['Ampicilina', 'R'], [AMC, 'S'], [PTZ, 'S'], ['Cefuroxima', 'S'], ['Cefotaxima', 'S'], ['Ceftazidima', 'S'], ['Ertapenem', 'S'], ['Meropenem', 'S'],
    ['Gentamicina', 'S'], ['Amikacina', 'S'], ['Ciprofloxacina', RS(o, 0.15)], [SXT, RS(o, 0.2)]],
  kpn_esbl: o => [['Ampicilina', 'R'], [AMC, 'R'], [PTZ, 'S'], ['Cefuroxima', 'R'], ['Cefotaxima', 'R'], ['Ceftazidima', 'R'], ['Ertapenem', 'S'], ['Meropenem', 'S'],
    ['Gentamicina', 'S'], ['Amikacina', 'S'], ['Ciprofloxacina', 'R'], [SXT, 'R'], o.urine ? ['Fosfomicina', 'S'] : []],
  // carbapenemase producer: the same antibiotype for every isolate (a clone looks like a clone)
  ent_cr: () => [['Ampicilina', 'R'], [AMC, 'R'], [PTZ, 'R'], ['Cefuroxima', 'R'], ['Cefotaxima', 'R'], ['Ceftazidima', 'R'], ['Ertapenem', 'R'], ['Meropenem', 'R'], [IMI, 'R'],
    ['Gentamicina', 'R'], ['Amikacina', 'R'], ['Ciprofloxacina', 'R'], [SXT, 'R'], ['Fosfomicina', 'R'], ['Tigeciclina', 'S'], [COL, 'S']],
  // colistin not tested: the engine asks the laboratory for it ("posibil XDR")
  kpn_posxdr: () => [['Ampicilina', 'R'], [AMC, 'R'], [PTZ, 'R'], ['Cefuroxima', 'R'], ['Cefotaxima', 'R'], ['Ceftazidima', 'R'], ['Ertapenem', 'R'], ['Meropenem', 'R'],
    ['Gentamicina', 'R'], ['Amikacina', 'S'], ['Ciprofloxacina', 'R'], [SXT, 'R'], ['Tigeciclina', 'S']],
  // suspected PDR needs >= 90% of the 16 categories tested (xdr.js:397): tetracycline and chloramphenicol too
  ent_pdr: () => [['Ampicilina', 'R'], [AMC, 'R'], [PTZ, 'R'], ['Cefuroxima', 'R'], ['Cefotaxima', 'R'], ['Ceftazidima', 'R'], ['Ertapenem', 'R'], ['Meropenem', 'R'], [IMI, 'R'],
    ['Gentamicina', 'R'], ['Amikacina', 'R'], ['Ciprofloxacina', 'R'], [SXT, 'R'], ['Fosfomicina', 'R'], ['Tigeciclina', 'R'], [COL, 'R'], ['Tetraciclina', 'R'], ['Cloramfenicol', 'R']],
  ampc_wt: o => [['Cefotaxima', 'S'], ['Ceftazidima', 'S'], [PTZ, 'S'], ['Ertapenem', 'S'], ['Meropenem', 'S'], ['Gentamicina', 'S'], ['Amikacina', 'S'],
    ['Ciprofloxacina', RS(o, 0.1)], [SXT, RS(o, 0.15)]],
  ampc_esbl: () => [['Cefotaxima', 'R'], ['Ceftazidima', 'R'], [PTZ, 'R'], ['Ertapenem', 'S'], ['Meropenem', 'S'], ['Gentamicina', 'S'], ['Amikacina', 'S'], ['Ciprofloxacina', 'R'], [SXT, 'S']],
  // Serratia / Morganella / Providencia are colistin-resistant by nature: colistin is not reported
  ampc_cr: o => PANELS.ent_cr(o).filter(p => !(p[0] === COL && /^(SER|MOG|PRV)/.test(o.code)) && !(p[0] === 'Tigeciclina' && /^(MOG|PRV)/.test(o.code))),
  pmi_wt: o => [['Ampicilina', RS(o, 0.4)], [AMC, 'S'], [PTZ, 'S'], ['Cefuroxima', 'S'], ['Cefotaxima', 'S'], ['Ceftazidima', 'S'], ['Ertapenem', 'S'], ['Meropenem', 'S'],
    ['Gentamicina', RS(o, 0.2)], ['Amikacina', 'S'], ['Ciprofloxacina', RS(o, 0.2)], [SXT, RS(o, 0.3)], o.urine ? ['Nitrofurantoina', 'R'] : []],
  pmi_esbl: o => [['Ampicilina', 'R'], [AMC, 'S'], [PTZ, 'S'], ['Cefuroxima', 'R'], ['Cefotaxima', 'R'], ['Ceftazidima', 'R'], ['Ertapenem', 'S'], ['Meropenem', 'S'],
    ['Gentamicina', 'R'], ['Amikacina', 'S'], ['Ciprofloxacina', 'R'], [SXT, 'R'], o.urine ? ['Nitrofurantoina', 'R'] : []],
  // Proteus: colistin and tigecycline are intrinsic, not reported -> "posibil XDR"
  prt_cr: () => [['Ampicilina', 'R'], [AMC, 'R'], [PTZ, 'R'], ['Cefuroxima', 'R'], ['Cefotaxima', 'R'], ['Ceftazidima', 'R'], ['Ertapenem', 'R'], ['Meropenem', 'R'],
    ['Gentamicina', 'R'], ['Amikacina', 'S'], ['Ciprofloxacina', 'R'], [SXT, 'R']],
  mssa: o => [['Oxacilina', 'S'], ['Eritromicina', o.linked ? (o.rng.bool(0.25) ? 'R' : 'S') : RS(o, 0.25)], ['Clindamicina', RS(o, 0.15)], ['Gentamicina', 'S'],
    ['Ciprofloxacina', RS(o, 0.1)], [SXT, 'S'], ['Rifampicina', 'S'], ['Doxiciclina', 'S'], ['Vancomicina', 'S'], ['Teicoplanina', 'S'], ['Linezolid', 'S']],
  mrsa: o => [['Oxacilina', 'R'], ['Eritromicina', 'R'], ['Clindamicina', o.rng.bool(0.7) ? 'R' : 'S'], ['Gentamicina', o.rng.bool(0.2) ? 'R' : 'S'], ['Ciprofloxacina', 'R'],
    [SXT, 'S'], ['Rifampicina', 'S'], ['Doxiciclina', 'S'], ['Vancomicina', 'S'], ['Teicoplanina', 'S'], ['Linezolid', 'S'], ['Tigeciclina', 'S']],
  vrsa: o => PANELS.mrsa(o).map(p => (p[0] === 'Vancomicina' || p[0] === 'Teicoplanina') ? [p[0], 'R'] : p),
  cons: o => [['Oxacilina', o.rng.bool(0.7) ? 'R' : 'S'], ['Eritromicina', RS(o, 0.6)], ['Clindamicina', RS(o, 0.4)], ['Gentamicina', RS(o, 0.4)], ['Ciprofloxacina', RS(o, 0.5)],
    [SXT, RS(o, 0.3)], ['Rifampicina', 'S'], ['Vancomicina', 'S'], ['Teicoplanina', 'S'], ['Linezolid', 'S']],
  cons_ms: o => [['Oxacilina', 'S'], ['Eritromicina', o.rng.bool(0.5) ? 'R' : 'S'], ['Clindamicina', 'S'], ['Gentamicina', 'S'], ['Ciprofloxacina', 'S'],
    [SXT, 'S'], ['Rifampicina', 'S'], ['Vancomicina', 'S'], ['Teicoplanina', 'S'], ['Linezolid', 'S']],
  cons_mr: o => [['Oxacilina', 'R'], ['Eritromicina', 'R'], ['Clindamicina', o.rng.bool(0.4) ? 'R' : 'S'], ['Gentamicina', o.rng.bool(0.4) ? 'R' : 'S'], ['Ciprofloxacina', 'R'],
    [SXT, o.rng.bool(0.3) ? 'R' : 'S'], ['Rifampicina', 'S'], ['Vancomicina', 'S'], ['Teicoplanina', 'S'], ['Linezolid', 'S']],
  efa_wt: o => [['Ampicilina', 'S'], ['Gentamicina', o.linked ? (o.rng.bool(0.3) ? 'R' : 'S') : RS(o, 0.3)], ['Vancomicina', 'S'], ['Teicoplanina', 'S'], ['Linezolid', 'S'],
    ['Tigeciclina', 'S'], ['Levofloxacina', RS(o, 0.3)], [IMI, 'S'], o.urine ? ['Nitrofurantoina', 'S'] : []],
  efa_vre: o => [['Ampicilina', 'S'], ['Gentamicina', 'R'], ['Vancomicina', 'R'], ['Teicoplanina', 'R'], ['Linezolid', 'S'], ['Tigeciclina', 'S'], ['Levofloxacina', 'R'], [IMI, 'S'],
    o.urine ? ['Nitrofurantoina', 'S'] : []],
  efm_wt: () => [['Ampicilina', 'R'], ['Gentamicina', 'S'], ['Levofloxacina', 'R'], ['Vancomicina', 'S'], ['Teicoplanina', 'S'], ['Linezolid', 'S'], ['Tigeciclina', 'S'], ['Doxiciclina', 'S']],
  efm_mdr: () => [['Ampicilina', 'R'], ['Gentamicina', 'R'], ['Levofloxacina', 'R'], [IMI, 'R'], ['Vancomicina', 'S'], ['Teicoplanina', 'S'], ['Linezolid', 'S'], ['Tigeciclina', 'S'], ['Doxiciclina', 'S']],
  // doxycycline S keeps a VRE at MDR; without a third susceptible category it would be "posibil XDR"
  efm_vre: () => [['Ampicilina', 'R'], ['Gentamicina', 'R'], ['Levofloxacina', 'R'], [IMI, 'R'], ['Vancomicina', 'R'], ['Teicoplanina', 'R'], ['Linezolid', 'S'], ['Tigeciclina', 'S'], ['Doxiciclina', 'S']],
  psa_wt: o => { const fq = RS(o, 0.2); return [[PTZ, 'S'], ['Ceftazidima', 'S'], [IMI, 'S'], ['Meropenem', 'S'], ['Amikacina', 'S'], ['Tobramicina', 'S'], ['Ciprofloxacina', fq], ['Levofloxacina', fq]]; },
  psa_mdr: () => [[PTZ, 'R'], ['Ceftazidima', 'R'], [IMI, 'R'], ['Meropenem', 'R'], ['Amikacina', 'S'], ['Tobramicina', 'S'], ['Ciprofloxacina', 'S'], ['Levofloxacina', 'S'], [COL, 'S']],
  psa_xdr: () => [[PTZ, 'R'], ['Ceftazidima', 'R'], [IMI, 'R'], ['Meropenem', 'R'], ['Amikacina', 'R'], ['Tobramicina', 'R'], ['Ciprofloxacina', 'R'], ['Levofloxacina', 'R'], [COL, 'S']],
  psa_pdr: () => [[PTZ, 'R'], ['Ceftazidima', 'R'], [IMI, 'R'], ['Meropenem', 'R'], ['Amikacina', 'R'], ['Tobramicina', 'R'], ['Ciprofloxacina', 'R'], ['Levofloxacina', 'R'], [COL, 'R']],
  aba_wt: () => [['Gentamicina', 'S'], ['Amikacina', 'S'], ['Tobramicina', 'S'], [IMI, 'S'], ['Meropenem', 'S'], ['Ciprofloxacina', 'S'], ['Levofloxacina', 'S'], [PTZ, 'S'],
    ['Ceftazidima', 'S'], [SXT, 'S'], [SAM, 'S'], [COL, 'S'], ['Minociclina', 'S']],
  aba_mdr: () => [['Gentamicina', 'R'], ['Amikacina', 'S'], ['Tobramicina', 'S'], [IMI, 'S'], ['Meropenem', 'S'], ['Ciprofloxacina', 'R'], ['Levofloxacina', 'R'], [PTZ, 'R'],
    ['Ceftazidima', 'R'], [SXT, 'R'], [SAM, 'S'], [COL, 'S'], ['Minociclina', 'S']],
  aba_xdr: () => [['Gentamicina', 'R'], ['Amikacina', 'R'], ['Tobramicina', 'R'], [IMI, 'R'], ['Meropenem', 'R'], ['Ciprofloxacina', 'R'], ['Levofloxacina', 'R'], [PTZ, 'R'],
    ['Ceftazidima', 'R'], [SXT, 'R'], [SAM, 'R'], [COL, 'S'], ['Minociclina', 'S']],
  aba_pdr: () => PANELS.aba_xdr().map(p => [p[0], 'R']),
  str_wt: o => [['Ampicilina', 'S'], ['Ceftriaxona', 'S'], ['Eritromicina', o.rng.bool(0.3) ? 'R' : 'S'], ['Clindamicina', o.linked ? 'S' : RS(o, 0.25)], ['Levofloxacina', 'S'], ['Vancomicina', 'S']],
  str_mdr: () => [['Ampicilina', 'S'], ['Ceftriaxona', 'S'], ['Eritromicina', 'R'], ['Clindamicina', 'R'], ['Levofloxacina', 'R'], ['Vancomicina', 'S']],
  none: () => []
};
const PANEL_OF = {
  ECO: { wt: 'eco_wt', esbl: 'eco_esbl', mdr: 'eco_esbl', cr: 'ent_cr', xdr: 'ent_cr', pdr: 'ent_pdr' },
  KLE: { wt: 'kpn_wt', esbl: 'kpn_esbl', mdr: 'kpn_esbl', cr: 'ent_cr', xdr: 'ent_cr', pdr: 'ent_pdr' },
  AMPC: { wt: 'ampc_wt', esbl: 'ampc_esbl', mdr: 'ampc_esbl', cr: 'ampc_cr', xdr: 'ampc_cr', pdr: 'ent_pdr' },
  PRT: { wt: 'pmi_wt', esbl: 'pmi_esbl', mdr: 'pmi_esbl', cr: 'prt_cr', xdr: 'prt_cr', pdr: 'ent_pdr' },
  SAU: { wt: 'mssa', mr: 'mrsa', mdr: 'mrsa', vr: 'vrsa', xdr: 'mrsa', pdr: 'mrsa' },
  CNS: { wt: 'cons_ms', mr: 'cons_mr', mdr: 'cons_mr', xdr: 'cons_mr', pdr: 'cons_mr' },
  EFA: { wt: 'efa_wt', vr: 'efa_vre', mdr: 'efa_vre', xdr: 'efa_vre', pdr: 'efa_vre' },
  EFM: { wt: 'efm_wt', vr: 'efm_vre', mdr: 'efm_mdr', xdr: 'efm_mdr', pdr: 'efm_mdr' },
  PSA: { wt: 'psa_wt', mdr: 'psa_mdr', cr: 'psa_mdr', esbl: 'psa_mdr', xdr: 'psa_xdr', pdr: 'psa_pdr' },
  ACI: { wt: 'aba_wt', mdr: 'aba_mdr', esbl: 'aba_mdr', cr: 'aba_xdr', xdr: 'aba_xdr', pdr: 'aba_pdr' },
  STR: { wt: 'str_wt', mdr: 'str_mdr', xdr: 'str_mdr', pdr: 'str_mdr' },
  CAN: {}
};
function panelKey(fam, phen) { if (fam === 'CAN') return 'none'; const t = PANEL_OF[fam]; return t[phen] || t.mdr || t.wt; }

// ── background mix (per full year; 2026 covers January-September, x 9/12) ────────────────────────
// [code, isolates per year, sample types, wards, resistant phenotypes {key: [share 2025, share 2026]}]
const MIX = [
  ['ESCCOL', 56, [['urocultura', .7], ['secretie plaga', .15], ['hemocultura', .1], ['aspirat traheal', .05]],
    [['sec_medgen', .3], ['sec_urolog', .2], ['sec_upu', .15], ['sec_chirg', .12], ['sec_obgyn', .08], ['sec_neuro', .08], ['sec_pediat', .07]], { eco_esbl: [.21, .18] }],
  ['KLEPNE', 26, [['urocultura', .5], ['aspirat traheal', .2], ['hemocultura', .15], ['secretie plaga', .15]],
    [['sec_medgen', .35], ['sec_atigen', .25], ['sec_urolog', .15], ['sec_chirg', .15], ['sec_neuro', .1]], { kpn_esbl: [.45, .38] }],
  ['PRTMIR', 10, [['urocultura', .7], ['secretie plaga', .3]], [['sec_medgen', .4], ['sec_urolog', .3], ['sec_chirg', .15], ['sec_neuro', .15]], {}],
  ['ENBCLO', 6, [['secretie plaga', .4], ['aspirat traheal', .3], ['urocultura', .3]], [['sec_chirg', .4], ['sec_atigen', .4], ['sec_medgen', .2]], { ampc_esbl: [.17, .17] }],
  ['STAAUR', 28, [['secretie plaga', .55], ['hemocultura', .15], ['aspirat traheal', .15], ['exudat faringian', .15]],
    [['sec_chirg', .3], ['sec_ortop', .2], ['sec_atigen', .15], ['sec_medgen', .15], ['sec_pediat', .1], ['sec_upu', .1]], { mrsa: [.32, .28] }],
  ['STAEPI', 8, [['hemocultura', .8], ['secretie plaga', .2]], [['sec_atigen', .4], ['sec_medgen', .3], ['sec_chirg', .3]], {}],
  ['STAHAE', 4, [['hemocultura', 1]], [['sec_atigen', .5], ['sec_medgen', .5]], {}],
  ['ENCFAE', 14, [['urocultura', .7], ['secretie plaga', .2], ['hemocultura', .1]], [['sec_urolog', .3], ['sec_medgen', .3], ['sec_chirg', .2], ['sec_obgyn', .1], ['sec_neuro', .1]], {}],
  ['ENCFAI', 5, [['urocultura', .6], ['hemocultura', .2], ['secretie plaga', .2]], [['sec_atigen', .6], ['sec_medgen', .4]], { efm_mdr: [.8, .75] }],
  ['PSEAER', 16, [['aspirat traheal', .35], ['secretie plaga', .35], ['urocultura', .3]], [['sec_atigen', .35], ['sec_chirg', .25], ['sec_medgen', .2], ['sec_urolog', .1], ['sec_neuro', .1]], { psa_mdr: [.25, .19] }],
  ['ACIBAU', 6, [['aspirat traheal', .6], ['secretie plaga', .2], ['hemocultura', .2]], [['sec_atigen', .8], ['sec_chirg', .2]], { aba_mdr: [.8, .8] }],
  ['STRAGA', 4, [['urocultura', 1]], [['sec_obgyn', 1]], {}],
  ['CANALB', 10, [['urocultura', .6], ['aspirat traheal', .4]], [['sec_atigen', .6], ['sec_medgen', .4]], {}],
  ['CITFRE', 3, [['urocultura', 1]], [['sec_medgen', .5], ['sec_urolog', .5]], {}],
  ['SERMAR', 2, [['aspirat traheal', 1]], [['sec_atigen', 1]], {}]
];
const WT_KEY = { ESCCOL: 'eco_wt', KLEPNE: 'kpn_wt', PRTMIR: 'pmi_wt', ENBCLO: 'ampc_wt', STAAUR: 'mssa', STAEPI: 'cons', STAHAE: 'cons', ENCFAE: 'efa_wt',
  ENCFAI: 'efm_wt', PSEAER: 'psa_wt', ACIBAU: 'aba_wt', STRAGA: 'str_wt', CANALB: 'none', CITFRE: 'ampc_wt', SERMAR: 'ampc_wt' };
// Named cases: one per year of each alert type, plus one "posibil XDR" per year (colistin not tested).
// A named XDR / PDR is dropped when an HAI-linked isolate of the same year already gives one.
const NAMED = {
  2025: [['ACIBAU', 'aba_xdr', 2, 'aspirat traheal', 'sec_atigen'], ['ACIBAU', 'aba_pdr', 10, 'aspirat traheal', 'sec_atigen'],
    ['KLEPNE', 'kpn_posxdr', 5, 'urocultura', 'sec_medgen']],
  2026: [['ACIBAU', 'aba_xdr', 3, 'aspirat traheal', 'sec_atigen'], ['KLEPNE', 'kpn_posxdr', 6, 'urocultura', 'sec_medgen']]
};
// Batches: one import per quarter, a few days after it ends; the last one on DEMO_TODAY.
const BATCH_DAY = { 2025: ['2025-04-03', '2025-07-03', '2025-10-02', '2026-01-07'], 2026: ['2026-04-02', '2026-07-02', C.DEMO_TODAY] };
const RES_FACTOR = { 2025: 1.15, 2026: 1 };

// HAI category -> specimen the organism was grown from
function sampleFor(cat, section) {
  const c = String(cat || '');
  if (/^(BSI|S-|CRI|NEO-LCBI|NEO-CSEP|SYS-CSEP|CVS)/.test(c)) return 'hemocultura';
  if (/^(PN|IAP|LRI|NEO-PNEU)/.test(c)) return section === 'sec_atigen' ? 'aspirat traheal' : 'sputa';
  if (/^UTI/.test(c)) return 'urocultura';
  if (/^(SSI|SST|BJ|REPR|GI-IAB)/.test(c)) return 'secretie plaga';
  if (/^GI/.test(c)) return 'coprocultura';
  if (/^(CNS|NEO-CNSB)/.test(c)) return 'lcr';
  if (/^EENT/.test(c)) return 'exudat faringian';
  return 'secretie plaga';
}
const ALERT_CLASSES = { XDR: 1, PDR: 1 };   // + C. auris, of which the demo has none

module.exports = function build(ctx) {
  const iaam = (ctx && ctx.stores && Array.isArray(ctx.stores.iaam)) ? ctx.stores.iaam : [];
  const rngL = C.mkRng(4403);
  const byYear = { 2025: [], 2026: [] };

  // ── 1. isolates grown from the HAI cases ───────────────────────────────────────────────────────
  iaam.slice().sort((a, b) => String(a.id).localeCompare(String(b.id))).forEach(cs => {
    const ref = cs.date_confirmed || cs.date_symptom_onset || cs.date_admission;
    if (!ref || ref > C.DEMO_TODAY) return;
    const g = (cs.germeni || []).map(x => ({ x: x, r: resolveGerm(x.code, x.name) })).find(o => o.r && family(o.r.code));
    if (!g) return;   // C. difficile, viruses, moulds, rare bacteria: no isolate
    const fam = family(g.r.code);
    let date = rngL.bool(0.6) ? C.addDays(ref, -1) : ref;
    if (C.parts(date).y !== C.parts(ref).y) date = ref;
    const year = C.parts(date).y;
    if (!byYear[year]) return;
    const sample = sampleFor(cs.iaam_category || cs.infection_type, cs.section);
    const key = panelKey(fam, phenOf(g.x.mdr));
    const o = { rng: rngL, f: RES_FACTOR[year], linked: true, urine: sample === 'urocultura', code: g.r.code };
    byYear[year].push({ date: date, code: g.r.code, organism: g.r.name, section: cs.section || '', sample_type: sample, key: key,
      susceptibility: sus(PANELS[key](o)), initials: cs.patient_initials || '', caseRef: cs, germRef: g.x });
  });

  // ── 2. background isolates, filling each species up to the year's mix ─────────────────────────
  C.YEARS.forEach(year => {
    const rng = C.mkRng(year === 2025 ? 4401 : 4402);
    const scale = C.LAST_MONTH[year] / 12, f = RES_FACTOR[year];
    const lastDay = year === 2026 ? '2026-09-27' : '2025-12-31';   // results of the last days are not in the batch yet
    const all = byYear[year];          // HAI-linked isolates so far; background ones are added to it
    const randDate = (m) => { let d = C.dayIn(rng, year, m); return d > lastDay ? lastDay : d; };
    const named = NAMED[year].filter(([code, key]) => !(/_(xdr|pdr)$/.test(key) && all.some(l => l.code === code && l.key === key)));
    MIX.forEach(([code, perYear, samples, wards, res]) => {
      const total = Math.round(perYear * scale);
      const mine = all.filter(l => l.code === code && l.caseRef);
      const nm = named.filter(n => n[0] === code);
      let free = Math.max(0, total - mine.length - nm.length);
      const keys = [];
      Object.keys(res).forEach(k => {
        const want = Math.round(total * res[k][year === 2025 ? 0 : 1]) - mine.filter(l => l.key === k).length;
        for (let i = 0; i < want && free > 0; i++, free--) keys.push(k);
      });
      while (free-- > 0) keys.push(WT_KEY[code]);
      keys.forEach(k => {
        const sample = rng.wpick(samples);
        const o = { rng: rng, f: f, linked: false, urine: sample === 'urocultura', code: code };
        all.push({ date: randDate(rng.int(1, C.LAST_MONTH[year])), code: code, organism: GERM_BY_CODE[code], section: rng.wpick(wards),
          sample_type: sample, key: k, susceptibility: sus(PANELS[k](o)), initials: C.initials(rng) });
      });
      nm.forEach(([c, k, month, sample, ward]) => {
        const o = { rng: rng, f: f, linked: false, urine: sample === 'urocultura', code: c };
        all.push({ date: randDate(month), code: c, organism: GERM_BY_CODE[c], section: ward, sample_type: sample, key: k,
          susceptibility: sus(PANELS[k](o)), initials: C.initials(rng), named: true });
      });
    });
  });

  // ── 3. bulletin numbers, batches, records; HAI cases completed in place ────────────────────────
  const lab_isolates = [];
  const alerts = [];
  C.YEARS.forEach(year => {
    const rng = C.mkRng(year === 2025 ? 4405 : 4406);
    const list = byYear[year].sort((a, b) => a.date.localeCompare(b.date) || a.code.localeCompare(b.code));
    const used = new Set();
    list.forEach((x, i) => {
      // the laboratory numbers every request of the year (about 25 a day, most of them negative)
      let nr = C.diffDays(C.iso(year, 1, 1), x.date) * 25 + 40 + rng.int(0, 24);
      while (used.has(nr)) nr++;
      used.add(nr);
      const q = C.quarterOf(C.parts(x.date).m);
      const rec = {
        id: 'lab_demo_' + year + '_' + String(i + 1).padStart(4, '0'),
        year: year, nr_buletin: String(nr), patient_initials: x.initials, date: x.date, section: x.section,
        sample_type: x.sample_type, organism: x.organism, organism_code: x.code, susceptibility: x.susceptibility,
        source: x.caseRef ? 'iaam' : 'lab', iaam_case_id: x.caseRef ? x.caseRef.id : null,
        _import_batch: 'T' + q + '-' + year, _createdAt: C.stamp(BATCH_DAY[year][q - 1], 10 + (q % 3))
      };
      lab_isolates.push(rec);
      if (x.caseRef) {
        const bdate = x.caseRef.date_confirmed && x.caseRef.date_confirmed >= x.date ? x.caseRef.date_confirmed : x.date;
        x.caseRef.bulletins = [{ nr: rec.nr_buletin, date: bdate }];
        x.caseRef.bulletin_nr = rec.nr_buletin;
        x.germRef.susceptibility = x.susceptibility.map(s => ({ atb_code: s.atb_code, atb_name: s.atb_name, result: s.result }));
      }
      // the app's own classifier decides which isolates reach the register
      const grp = APP.xdrGroup(rec.organism);
      const cl = (grp && grp !== 'CAURIS') ? APP.xdrClassify(grp, rec.susceptibility.map(s => ({ antibiotic: s.atb_name, sir: s.result })), true) : null;
      if (cl && ALERT_CLASSES[cl.clasa]) alerts.push({ rec: rec, x: x, cl: cl });
    });
  });

  // ── 4. alert register ───────────────────────────────────────────────────────────────────────────
  const rngA = C.mkRng(4404);
  const last2026 = alerts.filter(a => a.rec.year === 2026).sort((a, b) => a.rec.date.localeCompare(b.rec.date)).pop();
  const ipc_registry = [];
  const n = { 2025: 0, 2026: 0 };
  alerts.forEach(a => {
    if (a === last2026) return;
    const r = a.rec, cs = a.x.caseRef, y = r.year;
    const valid = C.notAfterToday(C.addDays(r.date, 2));
    const age = C.diffDays(r.date, C.DEMO_TODAY);
    const status = age > 60 ? 'inchis' : (age <= 5 ? 'initial' : 'monitorizare');
    const close = status === 'inchis' ? C.notAfterToday(C.addDays(r.date, rngA.int(35, 55))) : '';
    const dob = cs && cs.date_of_birth;
    const colon = cs ? cs.active_type === 'colonizare' : true;
    const disch = cs ? (cs.date_discharge || '') : (status === 'inchis' ? C.notAfterToday(C.addDays(r.date, rngA.int(8, 20))) : '');
    const secName = (C.SECTIONS.find(s => s.id === r.section) || {}).name || '';
    n[y]++;
    ipc_registry.push({
      id: 'lab_demo_amr_' + y + '_' + String(n[y]).padStart(2, '0'),
      kind: 'amr_alert',
      year: y,
      iso_key: y + '|' + r.nr_buletin + '|' + r.organism,
      iaam_case_id: cs ? cs.id : null,
      cat_sensibile: a.cl.catSensibile,
      cat_testate: a.cl.nrTestate,
      clasa: a.cl.clasa,
      organism: r.organism,
      nr_buletin: r.nr_buletin,
      initials: r.patient_initials,
      age: cs ? (cs.age != null ? cs.age : (dob ? C.ageOn(dob, r.date) : null)) : rngA.int(58, 84),
      sex: cs ? (cs.sex || '') : (rngA.bool(0.55) ? 'M' : 'F'),
      section: r.section,
      section_adm: cs ? (cs.section_attribution || cs.section || '') : (rngA.bool(0.6) ? 'sec_medgen' : 'sec_chirg'),
      sample_type: r.sample_type,
      date_sample: r.date,
      date_valid: valid,
      date_admission: cs ? (cs.date_admission || '') : C.addDays(r.date, -rngA.int(6, 14)),
      date_onset: cs ? (cs.date_symptom_onset || '') : '',
      date_discharge: disch,
      iaam: cs ? (colon ? 'colonizare' : 'IAAM') : 'colonizare',
      forma_clinica: (colon ? 'colonizare' : 'infectie') + ' - ' + r.sample_type,
      izolat: 'da',
      cod_iaam: cs ? (cs.iaam_category || cs.infection_type || '') : '',
      origine: cs ? (cs.origin || '') : '',
      sursa: 'necunoscuta',
      cale: 'contact (maini personal, suprafete)',
      nr_contacti: rngA.int(2, 7),
      populatie_risc: r.section === 'sec_atigen' ? 'pacienti ATI ventilati mecanic' : 'pacienti ' + secName,
      stare: cs ? String(cs.status_externare || '').toLowerCase() : (status === 'inchis' ? 'ameliorat' : ''),
      localitate: '',
      status: status,
      date_dsp: valid,
      date_close: close,
      date_update: status === 'inchis' ? close : (status === 'initial' ? valid : C.notAfterToday(C.addDays(valid, 7 * Math.max(1, Math.floor((age - 2) / 7))))),
      validat_de: VALIDATOR,
      unitate: HOSPITAL,
      observatii: (cs && cs.outbreak === 'da') ? 'Caz in cadrul focarului din ' + secName + '; screening contacti si cohortare.' : ''
    });
  });

  return { stores: { lab_isolates: lab_isolates, ipc_registry: ipc_registry }, config: {} };
};
