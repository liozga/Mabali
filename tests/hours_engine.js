/* UX-001, UX-002, QA-005, QA-006, QA-027 (pure logic): the hours engine reads only the place's own hours text.
 * Runs without a browser: the engine block is cut out of index.html between its markers and evaluated in a sandbox. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
let ok = 0, bad = 0; const t = (n, c, x) => { if (c) { ok++; console.log("ok   " + n); } else { bad++; console.log("FAIL " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
const m = html.match(/\/\* hours-engine:start \*\/([\s\S]*?)\/\* hours-engine:end \*\//);
t("the hours engine block exists in index.html", !!m);
if (m) {
  const ctx = { Intl, Date, Map, Set, console }; vm.createContext(ctx); vm.runInContext(m[1].replace(/^const /gm, "var "), ctx);
  const day = (hr, iso, cl) => ctx.dayInfo({ hr, cl }, iso);
  const fmt = d => d.st === "open" ? `${Math.floor(d.o / 60)}:${String(d.o % 60).padStart(2, "0")}–${Math.floor(d.c / 60) % 24}:${String(d.c % 60).padStart(2, "0")}` : d.st;
  const ARN = "א׳–ה׳ 10:00–16:00, ו׳ 9:30–14:30, שבת 9:30–16:30";
  t("Friday segment is read for a Friday (כפר הארנבונים: 9:30–14:30)", fmt(day(ARN, "2026-12-11")) === "9:30–14:30", fmt(day(ARN, "2026-12-11")));
  t("Saturday segment is read for a Saturday (9:30–16:30)", fmt(day(ARN, "2026-12-12")) === "9:30–16:30");
  t("Sunday–Thursday segment for a Tuesday (10:00–16:00)", fmt(day(ARN, "2026-12-15")) === "10:00–16:00");
  const MAD = "ב׳–ג׳ 10:00–15:00, ה׳ 10:00–17:00, שבת 10:00–17:00; סגור בא׳ ובו׳";
  t("explicit 'סגור בא׳ ובו׳' closes Friday (מדעטק)", day(MAD, "2026-12-11").st === "closed");
  t("a day the text leaves out (Wednesday) is closed when the schedule is complete", day(MAD, "2026-12-16").st === "closed");
  t("hours that name only Sunday–Thursday close Saturday (QA-006)", day("א׳–ה׳ 09:00–18:00", "2026-12-12").st === "closed" && ctx.hrInfo("א׳–ה׳ 09:00–18:00").cl.join() === "5,6", ctx.hrInfo("א׳–ה׳ 09:00–18:00").cl);
  t("wrap-around range 'ב׳–א׳' covers the whole week", ctx.hrInfo("ב׳–א׳ 08:00–16:00").cl.length === 0 && day("ב׳–א׳ 08:00–16:00", "2026-12-12").st === "open");
  t("wrap-around range 'שבת–ה׳' leaves only Friday to its own segment", fmt(day("שבת–ה׳ 10:00–23:00, ו׳ 09:00–17:00", "2026-12-11")) === "9:00–17:00" && fmt(day("שבת–ה׳ 10:00–23:00, ו׳ 09:00–17:00", "2026-12-12")) === "10:00–23:00");
  const INPA = "שעון חורף: א׳–ה׳ ושבת 8:00–16:00, ו׳ וערבי חג 8:00–15:00. שעון קיץ: א׳–ה׳ ושבת 8:00–17:00, ו׳ וערבי חג 8:00–16:00. הכניסה נסגרת שעה לפני";
  const fw = day(INPA, "2026-12-11"), fs_ = day(INPA, "2026-07-10");
  t("winter Friday (Dec) of a Nature and Parks site: 8:00–15:00, last entry 14:00", fmt(fw) === "8:00–15:00" && fw.last === 14 * 60, { r: fmt(fw), last: fw.last });
  t("summer Friday (July) of the same site: 8:00–16:00", fmt(fs_) === "8:00–16:00");
  t("dependent hours ('לפי שעות הקניון') are 'dep', never open", day("לפי שעות הקניון", "2026-12-12").st === "dep");
  t("unknown hours are 'check'", day("לבדוק לפני היציאה", "2026-12-12").st === "check" && day("לא נמצא מידע", "2026-12-12").st === "check");
  t("public open space is always open", day("שטח ציבורי פתוח", "2026-12-12").st === "always" && day("פתוח תמיד (שטח פתוח)", "2026-12-12").st === "always");
  t("curated closed days (cl) still close the day", day("בדרך כלל 8:00–16:00", "2026-12-12", [6]).st === "closed");
  t("an override 'ה׳ עד 19:00' extends Thursday only", fmt(day("א׳–ה׳ 9:00–18:00 (ה׳ עד 19:00), ו׳ 9:00–16:00, שבת 9:00–18:00", "2026-12-17")) === "9:00–19:00");
  t("two ranges for two day groups in one clause are treated as unclear", day("א׳–ה׳ 08:00–16:00 שבת–א׳ 00:00–24:00", "2026-12-15").st === "check");
  t("QA-027: English OSM words are translated or dropped", ctx.hrClean('ב׳–ה׳ 10:00–20:00, ו׳ 10:00–18:00, שבת 10:00–19:30, חג unknown "please') === "ב׳–ה׳ 10:00–20:00, ו׳ 10:00–18:00, שבת 10:00–19:30" && /^קיץ .*חורף/.test(ctx.hrClean("summer א׳–ה׳ 08:00–18:00, winter א׳–ה׳ 08:00–17:00")) && ctx.hrClean('"show hours"') === "", ctx.hrClean('ב׳–ה׳ 10:00–20:00, ו׳ 10:00–18:00, שבת 10:00–19:30, חג unknown "please'));
  t("season-dependent closures are kept only when both seasons agree", ctx.hrInfo("summer א׳–ה׳ 08:00–18:00, winter א׳–ה׳ 08:00–17:00, ו׳ 08:00–13:00").cl.join() === "6", ctx.hrInfo("summer א׳–ה׳ 08:00–18:00, winter א׳–ה׳ 08:00–17:00, ו׳ 08:00–13:00").cl);
}
console.log("\n" + ok + " ok, " + bad + " failed"); process.exit(bad ? 1 : 0);
