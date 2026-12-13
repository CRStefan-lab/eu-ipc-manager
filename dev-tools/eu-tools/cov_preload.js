// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2025-2026 Dr. Chitu Robert Stefan
// 0.41 (P0) - acoperirea V8 a paginii in orice unealta Playwright, fara sa schimbe unealta (CURATARE_0.41.md §0):
//   COV_OUT=<dir> NODE_OPTIONS="--require <cale>/cov_preload.js" node dev-tools/eu-tools/capture.js ...   (la fel ac_click, atp_click ...)
// Fiecare pagina deschisa porneste page.coverage.startJSCoverage(); la inchiderea paginii, a contextului sau a browserului scrie
// <dir>/cov_<pid>_<n>.json (doar inceputul sursei si lungimea ei, plus intervalele cu numarul de rulari). Sumarul: covsum.js.
// Nu scrie date: sursa paginii nu se pastreaza (300 de caractere de la inceput, ca sa se recunoasca fisierul din src/js).
const Module = require('module'), fs = require('fs'), path = require('path');
const OUT = process.env.COV_OUT; let N = 0;
if (!OUT) throw new Error('cov_preload.js: lipseste COV_OUT');
fs.mkdirSync(OUT, { recursive: true });
async function dump(p) {
  if (p.__covDone) return; p.__covDone = true;
  try {
    const c = await p.coverage.stopJSCoverage();
    const keep = c.filter(e => !/\.js(\?|$)/.test(e.url || '')).map(e => ({ url: e.url, len: (e.source || '').length, head: (e.source || '').slice(0, 300), functions: e.functions }));
    fs.writeFileSync(path.join(OUT, 'cov_' + process.pid + '_' + (N++) + '.json'), JSON.stringify(keep));
  } catch (e) { fs.appendFileSync(path.join(OUT, 'err.log'), String(e) + '\n'); }
}
function wrapPage(p, list) {
  list.push(p); p.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousScripts: true }).catch(() => {});
  const oc = p.close.bind(p); p.close = async function () { await dump(p); return oc.apply(null, arguments); }; return p;
}
function wrapCtx(ctx, list) {
  const np = ctx.newPage.bind(ctx); ctx.newPage = async function () { return wrapPage(await np.apply(null, arguments), list); };
  const oc = ctx.close.bind(ctx); ctx.close = async function () { for (const p of list) await dump(p); return oc.apply(null, arguments); }; return ctx;
}
function wrapBrowser(b) {
  const list = [];
  const nc = b.newContext.bind(b); b.newContext = async function () { return wrapCtx(await nc.apply(null, arguments), list); };
  const np = b.newPage.bind(b); b.newPage = async function () { return wrapPage(await np.apply(null, arguments), list); };
  const oc = b.close.bind(b); b.close = async function () { for (const p of list) await dump(p); return oc.apply(null, arguments); }; return b;
}
const origLoad = Module._load;
Module._load = function (req) {
  const m = origLoad.apply(this, arguments);
  if (/(^|\/)playwright(-core)?$/.test(req) && m && m.chromium && !m.chromium.__cov) {
    const ch = m.chromium, l = ch.launch.bind(ch); ch.launch = async function () { return wrapBrowser(await l.apply(null, arguments)); }; ch.__cov = true;
  }
  return m;
};
