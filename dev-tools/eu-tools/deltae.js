// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.38 (P1b) - diferenta de culoare intre celulele de stare (ΔE CIE76, in CIELAB, D65), pentru ac_shots.js si ac_click.js.
// Regula: o culoare de celula se deosebeste de vecinele ei cu ΔE >= 15 in ambele teme; nuantele -bg nu se folosesc pe celule.
// Testul de contrast (contrast.js) masoara cifra fata de fundalul ei, nu celulele intre ele, deci nu prinde doua celule prea apropiate.
const MIN = 15;
function rgb(s) {   // 'rgb(1, 2, 3)' / 'rgba(...)' / 'color(srgb r g b)' / '#rrggbb' -> [0..1]
  let m = String(s).match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/); if (m) return [+m[1] / 255, +m[2] / 255, +m[3] / 255];
  m = String(s).match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/); if (m) return [+m[1], +m[2], +m[3]];
  m = String(s).match(/^#([0-9a-f]{6})$/i); if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255);
  return null;
}
function lab(c) {
  const [r, g, b] = c.map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
function dE(a, b) { const A = lab(rgb(a)), B = lab(rgb(b)); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); }
// cells = {gn, yl, rd, gr: culoarea calculata} -> {pairs: {'gn-yl': 28.7, ...}, min, minPair}
function cellReport(cells) {
  const k = Object.keys(cells).filter(x => rgb(cells[x])), pairs = {}; let min = Infinity, minPair = '';
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) {
    const d = Math.round(dE(cells[k[i]], cells[k[j]]) * 10) / 10; pairs[k[i] + '-' + k[j]] = d; if (d < min) { min = d; minPair = k[i] + '-' + k[j]; }
  }
  return { pairs, min: min === Infinity ? null : min, minPair };
}
// in pagina: fundalurile calculate ale celor patru clase de celula, intr-un tabel temporar pus in .ac-matrix (acelasi context CSS ca celulele reale)
const PROBE = () => {
  const host = document.querySelector('#app-mn .ac-matrix') || document.getElementById('app-mn'); if (!host) return null;
  const t = document.createElement('table'); t.style.cssText = 'position:absolute;left:-9999px';
  // prima celula a randului e coloana fixa a sectiei (.ac-matrix td:first-child are fundalul ei), deci celulele de stare vin dupa ea
  t.innerHTML = '<tbody><tr><td>x</td><td class="ac-cell-gn">1</td><td class="ac-cell-yl">1</td><td class="ac-cell-rd">1</td><td class="ac-cell-gr">—</td></tr></tbody>';
  host.appendChild(t); const td = t.querySelectorAll('td'), o = {};
  ['gn', 'yl', 'rd', 'gr'].forEach((c, i) => { o[c] = getComputedStyle(td[i + 1]).backgroundColor; });
  t.remove(); return o;
};
// 0.38 (cererea CPIAAM din 21.10.2026) - aceleasi perechi pe simularea de daltonism: Viénot, Brettel & Mollon 1999 („Digital video
// colourmaps for checking the legibility of displays by dichromats”, Color Res. Appl. 24:243-252), proiectia in RGB liniar (sRGB, D65),
// matricele de forma folosita de DaltonLens. Fara prag: in matricea autocontrolului starea o poarta si simbolul ✓ / ! / !! (0.32, punctul 38),
// deci simularea se RAPORTEAZA (ac_shots.json, DESIGN), nu opreste nimic. Verificat pe valorile CPIAAM 14.22 (#D5F6DC / #FEE1B8 / #F9D4D0,
// mod luminos): deuteranopie conform–NC>25 4,7 (RO a masurat 4,6), protanopie 11,4 (11,3).
const CVD = {
  deutan: [[0.29275, 0.70725, 0], [0.29275, 0.70725, 0], [-0.02234, 0.02234, 1]],
  protan: [[0.11238, 0.88762, 0], [0.11238, 0.88762, 0], [0.00401, -0.00401, 1]]
};
function simulate(s, type) {   // culoare (orice forma acceptata de rgb) -> 'color(srgb r g b)' asa cum o vede un dicromat
  const c = rgb(s); if (!c) return null;
  const lin = x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4, gam = x => { x = Math.min(1, Math.max(0, x)); return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055; };
  const l = c.map(lin), o = CVD[type].map(r => gam(r[0] * l[0] + r[1] * l[1] + r[2] * l[2]));
  return 'color(srgb ' + o.join(' ') + ')';
}
// cells -> {deutan: cellReport, protan: cellReport}
function cellReportCvd(cells) {
  const o = {}; Object.keys(CVD).forEach(t => { const s = {}; Object.keys(cells).forEach(k => { const v = simulate(cells[k], t); if (v) s[k] = v; }); o[t] = cellReport(s); }); return o;
}
module.exports = { MIN, rgb, lab, dE, cellReport, PROBE, CVD, simulate, cellReportCvd };
