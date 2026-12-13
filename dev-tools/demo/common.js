// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// ═════════════════════════════════════════════════════════════════════════
// Demo data — shared constants and helpers (used by every module in dev-tools/demo/)
//
// Every module exports build(ctx) and returns { stores: { <store>: [records] }, config: { <key>: value } }.
// The orchestrator (dev-tools/generate_demo_data.js) runs the modules in dependency order and passes
// the stores built so far in ctx.stores, so a module can link to records of an earlier one
// (e.g. lab isolates to HAI cases).
//
// Rules for every module (they come from defects found in this demo):
// - Field names and values exactly as the app's SAVE function writes them. Never guess: read the
//   code that calls pt('<store>', obj).
// - No record dated after DEMO_TODAY. The demo covers 2025 in full and 2026 up to DEMO_TODAY.
// - Each module has its own seeded generator (mkRng with its own seed): changing one module never
//   shifts the values of another. Ids are built from content (no random ids), so they are stable.
// - No patient identifiers: initials, date of birth and sex only. Staff appear by name only where
//   the app itself collects names (trainings, personnel); exposures use internal codes.
// - Dates are built from components (iso(y,m,d), addDays), never with toISOString on local times.
// ═════════════════════════════════════════════════════════════════════════

const DEMO_TODAY = '2026-09-30';
const YEARS = [2025, 2026];
const LAST_MONTH = { 2025: 12, 2026: 9 };

// ipc_responsible*: the person designated in each ward for IPC (config_page.js "Responsabili IPC";
// documente.js warns about every section without one). Free text; fictional names.
const SECTIONS = [
  { id: 'sec_medgen', name: 'Medicina Interna',         type: 'sectie',        beds: 40, ipc_responsible: 'As. Carmen Model',   ipc_responsible_role: 'asistent sef',        ipc_responsible_decision: '41/2025' },
  { id: 'sec_chirg',  name: 'Chirurgie Generala',       type: 'sectie',        beds: 30, ipc_responsible: 'As. Mihaela Demo',   ipc_responsible_role: 'asistent sef',        ipc_responsible_decision: '41/2025' },
  { id: 'sec_atigen', name: 'ATI',                      type: 'sectie',        beds: 10, ipc_responsible: 'As. Irina Demo',     ipc_responsible_role: 'asistent sef',        ipc_responsible_decision: '41/2025' },
  { id: 'sec_neuro',  name: 'Neurologie',               type: 'sectie',        beds: 25, ipc_responsible: 'As. Daniela Proba',  ipc_responsible_role: 'asistent sef',        ipc_responsible_decision: '41/2025' },
  { id: 'sec_pediat', name: 'Pediatrie',                type: 'sectie',        beds: 20, ipc_responsible: 'As. Gabriela Test',  ipc_responsible_role: 'asistent sef',        ipc_responsible_decision: '41/2025' },
  { id: 'sec_obgyn',  name: 'Obstetrica-Ginecologie',   type: 'sectie',        beds: 25, ipc_responsible: 'As. Loredana Sablon', ipc_responsible_role: 'moasa coordonatoare', ipc_responsible_decision: '41/2025' },
  { id: 'sec_urolog', name: 'Urologie',                 type: 'compartiment',  beds: 15, ipc_responsible: 'As. Cristina Model', ipc_responsible_role: 'asistent coordonator', ipc_responsible_decision: '41/2025' },
  { id: 'sec_ortop',  name: 'Ortopedie',                type: 'compartiment',  beds: 18, ipc_responsible: 'As. Roxana Exemplu', ipc_responsible_role: 'asistent coordonator', ipc_responsible_decision: '41/2025' },
  { id: 'sec_upu',    name: 'CPU-UPU',                  type: 'cpu_upu',       beds: 0,  ipc_responsible: 'As. Viorel Proba',   ipc_responsible_role: 'asistent sef',        ipc_responsible_decision: '41/2025' },
  { id: 'sec_bo',     name: 'Bloc Operator',            type: 'bloc_operator', beds: 0,  ipc_responsible: 'As. Elena Sablon',   ipc_responsible_role: 'asistent sef',        ipc_responsible_decision: '41/2025' },
  { id: 'sec_lab',    name: 'Laborator Analize',        type: 'laborator',     beds: 0,  ipc_responsible: 'Biol. Andreea Test', ipc_responsible_role: 'biolog',              ipc_responsible_decision: '41/2025' },
  { id: 'sec_cabint', name: 'Cabinet Medicina Interna', type: 'cabinet',       beds: 0,  ipc_responsible: 'As. Ana Model',      ipc_responsible_role: 'asistent medical',    ipc_responsible_decision: '41/2025' }
];
const BEDDED = SECTIONS.filter(s => s.beds > 0);

function mkRng(seed) {
  let s = seed;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  return {
    r: r,
    int: (min, max) => Math.floor(r() * (max - min + 1)) + min,
    pick: arr => arr[Math.floor(r() * arr.length)],
    bool: p => r() < p,
    // weighted pick: [[value, weight], ...]
    wpick: pairs => { const t = pairs.reduce((a, p) => a + p[1], 0); let x = r() * t; for (const p of pairs) { if ((x -= p[1]) < 0) return p[0]; } return pairs[pairs.length - 1][0]; }
  };
}

const pad = n => String(n).padStart(2, '0');
function iso(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function parts(s) { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; }
function addDays(s, n) { const p = parts(s); const t = new Date(Date.UTC(p.y, p.m - 1, p.d + n)); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
function diffDays(a, b) { const pa = parts(a), pb = parts(b); return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 864e5); }
function months(year) { const out = []; for (let m = 1; m <= LAST_MONTH[year]; m++) out.push(m); return out; }
function quarterOf(m) { return Math.ceil(m / 3); }
function notAfterToday(s) { return s <= DEMO_TODAY ? s : DEMO_TODAY; }
// random day in a month, never after DEMO_TODAY
function dayIn(rng, y, m) { const last = (y === 2026 && m === LAST_MONTH[2026]) ? parts(DEMO_TODAY).d : daysInMonth(y, m); return iso(y, m, rng.int(1, last)); }
const LETTERS = 'ABCDEFGHIJLMNOPRSTUVZ';
function initials(rng) { return rng.pick(LETTERS.split('')) + '.' + rng.pick(LETTERS.split('')) + '.'; }
// date of birth for an age reached on refDate
function dobForAge(rng, age, refDate) { const p = parts(refDate); return iso(p.y - age - (rng.bool(0.5) ? 1 : 0), rng.int(1, 12), rng.int(1, 28)); }
function ageOn(dob, refDate) { const a = parts(dob), b = parts(refDate); let age = b.y - a.y; if (b.m < a.m || (b.m === a.m && b.d < a.d)) age--; return age; }
// timestamp for internal _createdAt/_modifiedAt fields (UTC is what the app writes there)
function stamp(dateIso, hh) { return dateIso + 'T' + pad(hh == null ? 9 : hh) + ':00:00.000Z'; }

module.exports = { DEMO_TODAY, YEARS, LAST_MONTH, SECTIONS, BEDDED, mkRng, pad, iso, daysInMonth, parts, addDays, diffDays, months, quarterOf, notAfterToday, dayIn, initials, dobForAge, ageOn, stamp };
