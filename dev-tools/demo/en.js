// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════════════════
// English demo (v0.16) — `node dev-tools/generate_demo_data.js --en` → dev-tools/demo_data_en.json
//
// Same records, same numbers, same ids as the Romanian demo: the modules run unchanged (the Romanian demo
// stays the regression baseline), then this pass translates the TEXT of the result. Nothing here calls the
// random generators, so no value can shift.
//
// What is translated is decided per FIELD, in the files of dev-tools/demo/en/ (one per group of stores):
//   fields: { "<store>": ["path", ...] }   free text a user types in English in an English install → translated
//   keep:   { "<store>": ["path", ...] }   values the app itself saves whatever the language (keys such as
//                                           'conform', 'iesire', 'da'; Latin organism names; codes) → unchanged
//   dict:   { "<Romanian text>": "<English text>" }   exact strings, used only for that file's fields
//   rules:  [ { "re": "<regex>", "en": "<replacement>" } ]   templated families (numbers, dates inside)
//   keys:   { "<store>": ["path", ...] }   objects whose KEYS are names to translate (iaam.risk_factor_details is keyed
//                                           by the risk factor name: the keys must follow the translated list)
// Paths: "field", "list[].field", "obj.*.field" (* = any single key, for maps keyed by ids).
// Store "config" is the configuration record.
//
// The common dictionary (below) comes from the app itself: every list in config.js written as
// `_seedEn()?[English]:[Romanian]` gives RO→EN pairs, so the demo uses exactly the names
// a fresh English install has (risk factors, devices, probe types, surfaces, waste codes ...).
//
// Checks (the generator stops on any of them): a value in a `fields` path with no translation; a text field
// that is in neither `fields` nor `keep`; the same path declared by two files. After the pass, `kept` lists the
// Romanian-looking values left in `keep` fields, for review (they must be app keys, not prose).
// ═════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = path.join(__dirname, '..', '..', 'src', 'js');
const DIR = path.join(__dirname, 'en');

// ── RO→EN pairs from the app's own bilingual default lists ─────────────
function appPairs() {
  const pairs = {};
  const add = (ro, en, where) => {
    if (typeof ro !== 'string' || typeof en !== 'string' || ro === en) return;
    if (pairs[ro] && pairs[ro] !== en) return;   // first wins (e.g. Obezitate in two lists, same English)
    pairs[ro] = en;
  };
  const src = fs.readFileSync(path.join(SRC, 'config.js'), 'utf8');
  // 0.40 M4: the seeds of config.js are written `_seedEn()?[English]:[Romanian]` (the language at creation); same shape
  const MARK = "_seedEn()?";
  const ctx = { RF_PREV_ADMISSION: 'Internare anterioara (ultimele 6 luni)', COUNTRY: { authorities: { publicHealthDir: 'DSP' } } };
  vm.createContext(ctx);
  let i = 0;
  while ((i = src.indexOf(MARK, i)) >= 0) {
    i += MARK.length;
    const open = src[i];
    if (open !== '[' && open !== '{') continue;
    // balanced slice of the English branch, then of the Romanian one after ':'
    const take = from => {
      const o = src[from], c = o === '[' ? ']' : '}';
      let d = 0, q = null;
      for (let k = from; k < src.length; k++) {
        const ch = src[k];
        if (q) { if (ch === '\\') { k++; continue; } if (ch === q) q = null; continue; }
        if (ch === "'" || ch === '"' || ch === '`') { q = ch; continue; }
        if (ch === o) d++; else if (ch === c && --d === 0) return src.slice(from, k + 1);
      }
      return null;
    };
    const enTxt = take(i);
    if (!enTxt) continue;
    const j = i + enTxt.length;
    if (src[j] !== ':' || (src[j + 1] !== '[' && src[j + 1] !== '{')) continue;
    const roTxt = take(j + 1);
    let en, ro;
    try { en = vm.runInContext('(' + enTxt + ')', ctx); ro = vm.runInContext('(' + roTxt + ')', ctx); } catch (e) { continue; }
    if (Array.isArray(en) && Array.isArray(ro) && en.length === ro.length) {
      ro.forEach((r, k) => {
        if (typeof r === 'string') add(r, en[k]);
        else if (r && typeof r === 'object') ['name', 'short', 'n'].forEach(f => add(r[f], en[k] && en[k][f]));
      });
    } else if (en && ro && typeof en === 'object' && !Array.isArray(en)) {
      Object.keys(ro).forEach(k => add(ro[k], en[k]));
    }
  }
  // 0.40 M4 (D6b): the prior-admission risk factor is a KEY, saved in Romanian in every edition and language and shown in English
  // through rfLabel (config.js), so the English demo keeps it as the app saves it (rule 0.16: keys are mapped, never saved translated).
  pairs['Internare anterioara (ultimele 6 luni)'] = 'Internare anterioara (ultimele 6 luni)';
  return pairs;
}

// ── names: the demo's fictional people and hospital ────────────────────
// Person names are written as in the Romanian demo inside every translation; this pass, run last on every
// string, turns the Romanian title abbreviations and the made-up surnames (Romanian words) into English ones.
const NAME_RULES = [
  [/\bAs\. (?=[A-Z])/g, 'Nurse '],
  [/\bEc\. (?=[A-Z])/g, 'Ms '],
  [/\bIng\. (?=[A-Z])/g, 'Eng. '],
  [/\bExemplu\b/g, 'Example'], [/\bProba\b/g, 'Sample'], [/\bSablon\b/g, 'Template'], [/\bTipar\b/g, 'Pattern'],
  [/\bExercitiu\b/g, 'Exercise'], [/\bFictiva\b/g, 'Fictive'], [/\bFictiv\b/g, 'Fictive']
];
const nameFix = s => NAME_RULES.reduce((t, r) => t.replace(r[0], r[1]), s);

// Romanian-looking text: frequent function words and IPC vocabulary (no diacritics in the demo)
const RO_RE = /\b(si|sau|cu|din|pentru|la|pe|este|sunt|fara|dupa|catre|care|ale|unei|unui|sectie|sectia|sectiei|pacient|pacienti|pacientului|cazuri|izolare|masuri|raport|raportare|lunar|lunara|anual|anuala|trimestrial|instruire|igiena|mainilor|curatenie|dezinfectie|deseuri|probe|proba|recoltare|personal|asistent|medic|sala|salon|zile|luni|saptamani|efectuat|efectuata|realizat|neconformitati|conformitate)\b/i;

function pathRe(p) {
  return new RegExp('^' + p.split('.').map(seg => seg === '*' ? '[^.]+' : seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\.') + '$');
}

function loadGroups() {
  const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort() : [];
  return files.map(f => {
    const g = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    g.file = f;
    g.fields = g.fields || {}; g.keep = g.keep || {}; g.keys = g.keys || {}; g.dict = g.dict || {}; g.rules = (g.rules || []).map(r => ({ re: new RegExp(r.re), en: r.en }));
    return g;
  });
}

// translate({config, stores}, {partial}) → {config, stores, report}; throws on any problem, unless `partial`
// (used while writing the dictionaries: the problems go to report.problems and the output is written anyway)
function translate(data, opts) {
  opts = opts || {};
  const common = appPairs();
  const groups = loadGroups();
  const problems = [];
  // path → {group, mode}
  const decl = [];
  const seen = {};
  groups.forEach(g => {
    ['fields', 'keep', 'keys'].forEach(mode => Object.keys(g[mode]).forEach(store => g[mode][store].forEach(p => {
      const key = (mode === 'keys' ? 'keys:' : '') + store + '.' + p;
      if (seen[key]) problems.push('path ' + key + ' declared twice (' + seen[key] + ', ' + g.file + ')');
      seen[key] = g.file;
      decl.push({ store, re: pathRe(p), mode, g, p });
    })));
  });
  const missing = {}, undeclared = {}, kept = {}, used = new Set();
  const tr = (s, g, where) => {
    if (s === '' || !/[A-Za-z]/.test(s)) return s;
    let out = null;
    if (Object.prototype.hasOwnProperty.call(g.dict, s)) out = g.dict[s];
    else if (Object.prototype.hasOwnProperty.call(common, s)) out = common[s];
    else {
      for (const r of g.rules) if (r.re.test(s)) { out = s.replace(r.re, r.en); break; }
    }
    if (out === null) { (missing[g.file + ' ' + where] = missing[g.file + ' ' + where] || new Set()).add(s); return s; }
    used.add(g.file + '\u0000' + s);
    return out;
  };
  const walk = (store, v, p) => {
    if (typeof v === 'string') {
      const d = decl.find(x => x.store === store && x.re.test(p));
      if (d && d.mode === 'fields') return tr(v, d.g, store + '.' + p);
      if (d && RO_RE.test(nameFix(v))) (kept[store + '.' + p] = kept[store + '.' + p] || new Set()).add(v);
      // every text field must be declared (translated or kept): a field added later to a module stops the generator
      if (!d && /[A-Za-z]/.test(v)) (undeclared[store + '.' + p] = undeclared[store + '.' + p] || new Set()).add(v);
      return v;
    }
    if (Array.isArray(v)) return v.map(x => walk(store, x, p + '[]'));
    if (v && typeof v === 'object') {
      const o = {};
      const kd = decl.find(x => x.store === store && x.mode === 'keys' && x.re.test(p));
      Object.keys(v).forEach(k => {
        const nk = kd ? tr(k, kd.g, store + '.' + p + ' (key)') : k;
        if (kd && nk !== k && Object.prototype.hasOwnProperty.call(v, nk)) problems.push('key ' + store + '.' + p + ': ' + JSON.stringify(nk) + ' twice after translation');
        o[nk] = walk(store, v[k], p ? p + '.' + k : k);
      });
      return o;
    }
    return v;
  };
  const config = walk('config', data.config, '');
  const stores = {};
  Object.keys(data.stores).forEach(s => { stores[s] = data.stores[s].map(r => walk(s, r, '')); });
  Object.keys(missing).sort().forEach(w => problems.push('no translation in ' + w + ': ' + [...missing[w]].slice(0, 5).map(x => JSON.stringify(x.slice(0, 90))).join(' | ') + (missing[w].size > 5 ? ' (+' + (missing[w].size - 5) + ')' : '')));
  Object.keys(undeclared).sort().forEach(w => problems.push('undeclared text field ' + w + ': ' + [...undeclared[w]].slice(0, 3).map(x => JSON.stringify(x.slice(0, 90))).join(' | ')));
  if (problems.length && !opts.partial) { const e = new Error('English demo NOT written:\n  ' + problems.join('\n  ')); e.problems = problems; throw e; }
  // names last, on every string (config included), so a name reads the same in every module
  const fixAll = v => typeof v === 'string' ? nameFix(v) : Array.isArray(v) ? v.map(fixAll) : (v && typeof v === 'object') ? Object.keys(v).reduce((o, k) => { o[k] = fixAll(v[k]); return o; }, {}) : v;
  const unused = [];
  groups.forEach(g => Object.keys(g.dict).forEach(k => { if (!used.has(g.file + '\u0000' + k)) unused.push(g.file + ': ' + JSON.stringify(k.slice(0, 80))); }));
  return { config: fixAll(config), stores: Object.keys(stores).reduce((o, s) => { o[s] = fixAll(stores[s]); return o; }, {}), report: { groups: groups.map(g => g.file), commonPairs: Object.keys(common).length, unused, problems,
    kept: Object.keys(kept).sort().map(k => k + ': ' + [...kept[k]].slice(0, 3).map(x => JSON.stringify(x.slice(0, 60))).join(' | ')) } };
}

module.exports = { translate, appPairs, RO_RE, nameFix };
