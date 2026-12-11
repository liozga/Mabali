/* Shared helpers for the browser tests in this folder (not a test itself; running it does nothing).
 * Each test starts its own static server on a free port, opens the real index.html in Chromium,
 * blocks every non-local request (forecast, monitor, Google), and can preload a completed family. */
"use strict";
const { chromium } = require("playwright"); const http = require("http"); const fs = require("fs"); const path = require("path");
const DIR = process.env.MABALI_DIR || path.join(__dirname, "..");   /* MABALI_DIR: serve another copy, e.g. the previous version, to show a test fails there */
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml" };
function serve() { return new Promise(res => { const srv = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname); const f = path.join(DIR, p === "/" ? "/index.html" : p); if (!f.startsWith(DIR)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }).listen(0, "127.0.0.1", () => res(srv)); }); }
/* a completed family: 2 adults, kids aged 2 and 5, a dog, home Kiryat Yam (same shape the app writes) */
const FAMILY = { "משפחת בדיקה": { name: "משפחת בדיקה", created: "2026-12-01T10:00:00.000Z", visits: [], favs: [], adults: 2, kids: [2, 5], adultAges: [], dog: true, access: "none", mode: "car", homeLoc: { label: "קריית ים", la: 32.849, lo: 35.068, grp: "חיפה והקריות" }, updated: "2026-12-01T10:00:00.000Z" } };
const CONSENT = { v: 3, terms: true, analytics: false, seg: false, at: "2026-12-01T10:00:00.000Z" };
function famStorage(extra) { return Object.assign({ fo_profiles: JSON.stringify(FAMILY), fo_active: JSON.stringify("משפחת בדיקה"), fo_consent: JSON.stringify(CONSENT), fo_usage: JSON.stringify({ first: "2026-12-01", days: ["2026-12-01", "2026-12-05"] }), fo_tour_done: "1" }, extra || {}); }
let ok = 0, bad = 0;
const t = (n, c, x) => { if (c) { ok++; console.log("ok   " + n); } else { bad++; console.log("FAIL " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 400))); } };
/* open the app. o.storage: object of localStorage values set once before the first load (null = first run);
 * o.time: ISO string to freeze the clock; o.ctx: extra context options; o.wait: settle time in ms */
async function open(b, srv, o = {}) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "he-IL", timezoneId: "Asia/Jerusalem" }, o.ctx || {}));
  const external = []; await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => { external.push(r.request().url()); r.abort(); }); ctx._external = external;
  const pg = await ctx.newPage(); pg._errs = []; pg.on("pageerror", e => pg._errs.push(e.message));
  if (o.time) await pg.clock.setFixedTime(new Date(o.time));
  const st = o.storage === undefined ? famStorage() : o.storage;
  if (st) await pg.addInitScript(s => { if (!sessionStorage.getItem("__t_set")) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem("__t_set", "1"); } }, st);
  await pg.goto(`http://127.0.0.1:${srv.address().port}/index.html${o.hash || ""}`, { waitUntil: "load" });
  await pg.waitForTimeout(o.wait == null ? 1800 : o.wait);
  return { ctx, pg };
}
async function run(name, body) {
  const srv = await serve(); const b = await chromium.launch();
  try { await body({ b, srv, t, open: (o) => open(b, srv, o) }); } catch (e) { bad++; console.log("FAIL " + name + " threw: " + (e && e.stack || e).toString().slice(0, 600)); }
  await b.close(); srv.close(); console.log("\n" + ok + " ok, " + bad + " failed"); process.exit(bad ? 1 : 0);
}
module.exports = { run, famStorage, FAMILY, CONSENT, DIR, t };
