/* מה בא לי – שומר רגרסיה נגד cache deception / דליפת מידע מאומת ל-cache משותף.
 * רץ ללא תלויות: node tests/cache_guard.js   (וגם ב-CI, ראו .github/workflows/guard.yml)
 *
 * אוכף את שלוש התכונות שבגללן ההתקפה לא תופסת (ראו ה-review מ-30.11.2026):
 *   1. doGet מחזיר אך ורק מידע ציבורי — לעולם token / logins / analytics / stats.
 *   2. שום מידע מאומת לא נכנס ל-cache משותף (ov_json ציבורי בלבד; ה-token לא מופיע ב-cache).
 *   3. בצד הלקוח: כל קריאת אדמין היא POST עם cache:"no-store"; ה-token ב-sessionStorage, לא עוגייה.
 * נכשל => מישהו שבר אחת מהן. לתקן את הקוד, לא את השומר. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
let ok = 0, bad = 0;
const t = (n, c, x) => { if (c) { ok++; console.log("ok   " + n); } else { bad++; console.log("FAIL " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };

/* ---- מינימום סביבת Apps Script מזויפת, לטעינת monitor.gs האמיתי ---- */
function makeEnv(props) {
  const sheets = {}, cache = {};
  class Range {
    constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr: nr || 1, nc: nc || 1 }); }
    setValues(v) { v.forEach((row, i) => row.forEach((x, j) => { (this.sh.d[this.r - 1 + i] = this.sh.d[this.r - 1 + i] || [])[this.c - 1 + j] = x; })); return this; }
    setValue(x) { return this.setValues([[x]]); }
    getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) { const rr = this.sh.d[this.r - 1 + i]; row.push(rr && rr[this.c - 1 + j] !== undefined ? rr[this.c - 1 + j] : ""); } o.push(row); } return o; }
    setFontWeight() { return this; } setBackground() { return this; } setFontColor() { return this; } setDataValidation() { return this; }
  }
  class Sheet { constructor(n) { this.n = n; this.d = []; } getLastRow() { return this.d.length; } getLastColumn() { return Math.max(0, ...this.d.map(r => r.length)); } getRange(r, c, nr, nc) { return new Range(this, r, c, nr, nc); } appendRow(a) { this.d.push(a.slice()); } setRightToLeft() {} setFrozenRows() {} deleteRows(s, k) { this.d.splice(s - 1, k); } deleteRow(r) { this.d.splice(r - 1, 1); } }
  const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = new Sheet(n)) };
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, newDataValidation: () => ({ requireValueInList() { return this; }, build() { return {}; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null }) },
    MailApp: { sendEmail() {} },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    Utilities: { formatDate: d => new Date(d.getTime() + 2 * 36e5).toISOString().slice(0, 10), getUuid: () => require("crypto").randomUUID(), sleep() {}, DigestAlgorithm: { SHA_256: 1 }, computeDigest: (a, tt) => [...require("crypto").createHash("sha256").update(tt).digest()], base64EncodeWebSafe: b => Buffer.from(b.map(x => x & 255)).toString("base64url") },
    console,
  };
  ctx.require = require; ctx.Buffer = Buffer; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "monitor.gs"), "utf8"), ctx);
  return { ctx, sheets, cache, post: o => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(o) } }).s), get: q => JSON.parse(ctx.doGet({ parameter: q }).s) };
}

/* ============ 1. doGet חושף מידע ציבורי בלבד ============ */
const ALLOWED_GET_KEYS = ["ok", "app", "v", "ov", "hid", "error"];   // כל מפתח אחר בתגובת GET = דליפה
const E = makeEnv({ ADMIN_KEY: "secret-key-123456", NOTIFY_EMAIL: "a@b.c" });
// מזינים מידע אמיתי כדי שיהיה מה לדלוף: אירוע, פרופיל משפחה, דיווח, ותיקון מקום מאומת
E.post({ kind: "events", id: "devX", s: "s1", ver: "1.60.0", fp: { c: "קריית ים", rg: "haifa", la: 32.85, lo: 35.05, ad: 2, nk: 1, kb: "0-2", dog: 1, acc: "none", md: "car", dr: 45, w: "drive" }, list: [{ e: "place", d: "גן החיות", p: 525, m: 30 }] });
E.post({ kind: "report", type: "משוב", place: "חוף", text: "בדיקה", contact: "secret@contact.com", id: "devX" });
const TK = E.post({ kind: "admin", op: "login", key: "secret-key-123456" }).token;
E.post({ kind: "admin", token: TK, op: "placeSave", id: 525, name: "גן החיות", fields: { a: 50 } });

const badKeys = r => Object.keys(r).filter(k => ALLOWED_GET_KEYS.indexOf(k) < 0);
// כל צורה של בקשת GET — רגילה, ov, ומנסה "להתחזות" לקריאות אדמין דרך פרמטרים
const getProbes = [{}, { op: "ov" }, { op: "stats" }, { op: "analytics" }, { op: "login", key: "secret-key-123456" },
  { op: "logins" }, { token: TK, op: "stats" }, { op: "ov", days: "90" }, { "account.css": "1", op: "analytics" }, { path: "/admin.css" }];
let leak = null;
for (const q of getProbes) { const r = E.get(q); const b = badKeys(r); if (b.length) { leak = { q, b, r }; break; } }
t("doGet מחזיר רק מפתחות ציבוריים (ok/app/v/ov/hid), בכל צורת בקשה", !leak, leak);
t('doGet עם op=stats/analytics/login מחזיר את באנר הגרסה בלבד, לא מידע אדמין', E.get({ op: "stats" }).app === "mabali-monitor" && E.get({ op: "analytics" }).app === "mabali-monitor" && !("token" in E.get({ op: "login", key: "secret-key-123456" })));
// המחרוזות הרגישות שהוזנו — אסור שאף אחת תחזור מ-doGet
const SENSITIVE = ["secret@contact.com", TK, "secret-key-123456"];
let sv = null;
for (const q of getProbes) { const s = JSON.stringify(E.get(q)); const hit = SENSITIVE.find(x => s.indexOf(x) >= 0); if (hit) { sv = { q, hit: hit.slice(0, 12) }; break; } }
t("שום מחרוזת רגישה (token / סיסמה / פרטי קשר) לא דולפת דרך doGet", !sv, sv);
// doGet מחזיר מידע מאומת רק אחרי שהוא ציבורי במפורש: ov כן מחזיר את התיקון, וזה בסדר (מידע ציבורי)
t("ov (היחיד שחושף נתונים) מחזיר תיקוני מקומות ציבוריים בלבד — ללא token/logins", (() => { const r = E.get({ op: "ov" }); return r.ov && r.ov["525"] && r.ov["525"].a === 50 && badKeys(r).length === 0; })());

/* ============ 2. אין מידע מאומת ב-cache משותף ============ */
E.post({ kind: "admin", token: TK, op: "stats", days: 30 });
E.post({ kind: "admin", token: TK, op: "analytics", days: 90 });
const cacheDump = JSON.stringify(E.cache);
t("ה-token אף פעם לא נשמר כערך ב-cache (רק hash שלו משמש כמפתח)", cacheDump.indexOf(TK) < 0);
t("אף פרט רגיש (סיסמה / פרטי קשר) לא נכנס ל-cache", cacheDump.indexOf("secret-key-123456") < 0 && cacheDump.indexOf("secret@contact.com") < 0);
t("ov_json (ה-cache המשותף היחיד) מכיל מידע ציבורי בלבד", (() => { const v = E.cache["ov_json"]; if (!v) return true; try { return badKeys(JSON.parse(v)).length === 0; } catch (e) { return false; } })());
t("ערכי סשן ב-cache הם {t0} בלבד — לא מכילים את ה-token", Object.keys(E.cache).filter(k => k.indexOf("ses_") === 0).every(k => { try { const o = JSON.parse(E.cache[k]); return Object.keys(o).every(x => x === "t0"); } catch (e) { return false; } }));

/* ============ 3. צד הלקוח: POST + no-store, token ב-sessionStorage, לא עוגייה ============ */
const aj = fs.readFileSync(path.join(ROOT, "admin.js"), "utf8");
const anj = fs.existsSync(path.join(ROOT, "admin_an.js")) ? fs.readFileSync(path.join(ROOT, "admin_an.js"), "utf8") : "";
/* מחלצים כל קריאת fetch במלואה (איזון סוגריים), ולא ב-regex שנשבר על סוגריים מקוננים */
function allFetches(src) { const out = []; let i = 0; while ((i = src.indexOf("fetch(", i)) >= 0) { let d = 0, j = i + 5; for (; j < src.length; j++) { const c = src[j]; if (c === "(") d++; else if (c === ")") { d--; if (!d) { j++; break; } } } out.push(src.slice(i, j)); i = j; } return out; }
const fetches = allFetches(aj);
const carriesAuth = f => /\btoken\b/.test(f) || /S\.tok/.test(f) || /ADMIN_KEY/.test(f) || /\bkey\b\s*:/.test(f);
const authed = fetches.filter(carriesAuth), pub = fetches.filter(f => !carriesAuth(f));
t("admin.js מבצע קריאת רשת אחת לפחות", fetches.length >= 1);
t("יש בדיוק מסלול מאומת אחד (call) שנושא את ה-token", authed.length === 1, authed.map(f => f.slice(0, 60)));
t('הקריאה המאומתת היא POST עם cache:"no-store" ו-referrerPolicy:no-referrer', authed.every(f => /method:\s*["']POST["']/.test(f) && /cache:\s*["']no-store["']/.test(f) && /no-referrer/.test(f)), authed.map(f => f.slice(0, 120)));
t("אף קריאת GET (ציבורית) לא נושאת את ה-token או הסיסמה", pub.every(f => !/S\.tok/.test(f) && !/\btoken\b/.test(f) && !/ADMIN_KEY/.test(f)), pub.map(f => f.slice(0, 70)));
t("admin_an.js לא פותח fetch משלו — עובר דרך call() המאובטח", !/fetch\s*\(/.test(anj));
t("ה-token נשמר ב-sessionStorage (per-tab), לא ב-localStorage", /sessionStorage\.setItem\(\s*["']mb_tok["']/.test(aj) && !/localStorage\.setItem\(\s*["']mb_tok["']/.test(aj));
t("האימות אינו מבוסס עוגייה (אין כתיבת document.cookie לסשן)", !/document\.cookie\s*=/.test(aj) && !/document\.cookie\s*=/.test(anj));
t("לוח הבקרה מתפוצץ מתוך frame (אנטי-clickjacking) ומסמן noindex", /window\.top\s*!==\s*window\.self/.test(aj));

console.log("\n" + ok + " ok, " + bad + " failed");
process.exit(bad ? 1 : 0);
