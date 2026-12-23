/* מה בא לי – שומר נגד חסימת הקוד הראשי על ידי מדיניות האבטחה (CSP).
 * רץ ללא תלויות: node tests/csp_guard.js   (וגם ב-CI, ראו .github/workflows/csp.yml)
 * ב-index.html יש <meta http-equiv="Content-Security-Policy"> שמתיר רק סקריפטים פנימיים
 * שה-sha256 שלהם רשום בו. כל שינוי בסקריפט הפנימי בלי לעדכן את ה-hash גורם לדפדפן לחסום אותו,
 * והאפליקציה נתקעת על מסך הפתיחה (כך קרה ב-22.12.2026 וב-23.12.2026).
 * נכשל => מעדכנים את ה-hash ב-CSP לערך שהבדיקה מדפיסה. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
let bad = 0;
for (const f of ["index.html", "survey.html", "admin.html"]) {
  const file = path.join(ROOT, f);
  if (!fs.existsSync(file)) continue;
  const s = fs.readFileSync(file, "utf8");
  const meta = s.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/i);
  if (!meta) { console.log(`ok   ${f}: אין CSP בדף`); continue; }
  const scriptSrc = (meta[1].split(";").map(x => x.trim()).find(x => x.startsWith("script-src")) || "");
  if (/'unsafe-inline'/.test(scriptSrc) && !/'sha256-/.test(scriptSrc)) { console.log(`ok   ${f}: CSP מתיר סקריפטים פנימיים`); continue; }
  const allowed = new Set([...scriptSrc.matchAll(/'sha256-([^']+)'/g)].map(m => m[1]));
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi; let m, n = 0;
  while ((m = re.exec(s))) {
    const attrs = m[1] || "";
    if (/\bsrc\s*=/.test(attrs)) continue;                         // external file: covered by 'self'
    if (/type\s*=\s*"application\/(ld\+)?json"/i.test(attrs)) continue;  // data, not executed
    n++;
    const h = crypto.createHash("sha256").update(m[2], "utf8").digest("base64");
    if (allowed.has(h)) console.log(`ok   ${f}: סקריפט פנימי ${n} מותר ב-CSP`);
    else { bad++; console.log(`FAIL ${f}: סקריפט פנימי ${n} חסום ב-CSP. להחליף ב-CSP את ה-hash ל-'sha256-${h}'`); }
  }
}
console.log(bad ? `\n${bad} נכשלו` : "\nהכול תקין");
process.exit(bad ? 1 : 0);
