/* v1.61.0: בלוח הבקרה — תצוגת הימים לפי תאריכים כוללת גם יום בשבוע, ויש פילוח ממוצע לפי יום בשבוע. */
const { chromium } = require("playwright"); const http = require("http"); const fs = require("fs"); const path = require("path");
const DIR = path.join(__dirname, ".."); const SHOT = process.env.SHOT;
const srv = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname); fs.readFile(path.join(DIR, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : "application/json" }); r.end(d); }); }).listen(0);
let ok = 0, bad = 0; const t = (n, c, x) => { if (c) { ok++; console.log("ok   " + n); } else { bad++; console.log("FAIL " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 300))); } };
(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await b.newContext({ viewport: vp }); const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message)); const W = vp.width;
    await pg.goto(`http://127.0.0.1:${srv.address().port}/admin.html`);
    await pg.click("#demoBtn"); await pg.waitForTimeout(900);
    const r = await pg.evaluate(() => {
      const axis = [...document.querySelectorAll("#dailyWrap svg text.axis")].map(e => e.textContent);
      const we = document.querySelectorAll("#dailyWrap svg path.b.we").length, allb = document.querySelectorAll("#dailyWrap svg path.b").length;
      const wd = [...document.querySelectorAll("#weekdayBars li")];
      const th = [...document.querySelectorAll("#dailyTbl thead th")].map(e => e.textContent);
      const firstRow = [...(document.querySelector("#dailyTbl tbody tr") || { cells: [] }).cells].map(c => c.textContent);
      return { axis, we, allb, wdN: wd.length, wdLabels: wd.map(li => li.querySelector(".lab").textContent.replace(/\s+/g, " ").trim()), peak: (document.querySelector("#weekdayBars li.peak .lab") || {}).textContent, sum: (document.querySelector("#weekdaySum") || {}).textContent, th, firstRow };
    });
    t(`[${W}] axis labels include a weekday letter (e.g. "ש׳ 6.12")`, r.axis.some(s => /[אבגדהוש]׳\s+\d/.test(s)), r.axis.slice(0, 6));
    t(`[${W}] weekend bars are marked distinctly, and not all bars are weekend`, r.we > 0 && r.we < r.allb, { we: r.we, all: r.allb });
    t(`[${W}] weekday breakdown has all 7 days, Sunday→Saturday`, r.wdN === 7 && r.wdLabels[0].startsWith("ראשון") && r.wdLabels[6].startsWith("שבת"), r.wdLabels);
    t(`[${W}] one busiest weekday is highlighted ("השיא")`, !!r.peak && /השיא/.test(r.peak), r.peak);
    t(`[${W}] summary names the busiest day`, /היום העמוס ביותר:/.test(r.sum), r.sum);
    t(`[${W}] the date table has a weekday column`, r.th.includes("יום") && r.firstRow.length === 4, { th: r.th, firstRow: r.firstRow });
    if (SHOT) { const c = pg.locator("#dailyWrap").locator("xpath=ancestor::div[contains(@class,'card')][1]"); await c.screenshot({ path: `${SHOT}/weekday_${W}.png` }); }
    t(`[${W}] no page errors`, !errs.length, errs);
    await ctx.close();
  }
  await b.close(); srv.close(); console.log("\n" + ok + " ok, " + bad + " failed"); process.exit(bad ? 1 : 0);
})();
