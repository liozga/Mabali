/* UX-001, UX-002, UX-017, UX-023, UX-027, QA-004, QA-005, QA-006, QA-010, QA-011, QA-012, QA-027:
 * "the day comes first" — what the app says about the chosen day and slot must be true. */
"use strict";
const { run } = require("./_harness");
const picks = pg => pg.evaluate(() => [...document.querySelectorAll("#picks .pick-card")].map(c => ({ n: c.getAttribute("aria-label"), id: +(c.dataset.pid || 0), hr: (c.querySelector(".pick-hr") || {}).textContent || "" })));
run("day_truth", async ({ t, open }) => {
  /* QA-004: Thursday 21:30 — every slot of today is over */
  { const { ctx, pg } = await open({ time: "2026-12-10T21:30:00+02:00" });
    const s = await pg.evaluate(() => ({ date: F.date, slot: F.slot, today: todayISO() })); const pk = await picks(pg);
    t("21:30: the default outing is not today's ended afternoon", !(s.date === s.today && s.slot === "afternoon"), s);
    t("21:30: no pick says 'פתוח היום'", !pk.some(p => /^פתוח היום/.test(p.hr)), pk);
    await pg.evaluate(() => setOutingDate(todayISO()));
    const lines = await pg.evaluate(() => filtered().filter(p => p.id === 52 || /^א׳–ה׳ 10/.test(p.hr)).slice(0, 4).map(p => hoursLine(p)));
    t("21:30 with today chosen again: a place that closed at 16:00 says it closed", lines.length > 0 && lines.every(l => !/^פתוח היום/.test(l)), lines);
    await ctx.close(); }
  /* UX-001: Friday 14:30, afternoon slot; and 13:30 noon — שמורת אפק (id 52) closes 15:00, entry until 14:00 */
  for (const [time, slot] of [["2026-12-11T14:30:00+02:00", "afternoon"], ["2026-12-11T13:30:00+02:00", "noon"]]) {
    const { ctx, pg } = await open({ time });
    const r = await pg.evaluate(() => ({ slot: F.slot, line: hoursLine(P.find(p => p.id === 52)), inHero: [...document.querySelectorAll("#picks .pick-card")].some(c => c.getAttribute("aria-label") === P.find(p => p.id === 52).n) }));
    t(`Friday ${time.slice(11, 16)} (${r.slot}): שמורת אפק is not a hero pick`, !r.inHero, r);
    t(`Friday ${time.slice(11, 16)}: its hours line does not claim open with another day's hours`, !/א׳–ה׳/.test(r.line) && !/^פתוח היום ·/.test(r.line), r.line);
    let sur = 0; for (let i = 0; i < 25; i++) { const id = await pg.evaluate(() => { document.getElementById("surprise2").click(); const id = surprisePick; closeSheet("#surpSheet"); return id; }); if (id === 52) sur++; }
    t(`Friday ${time.slice(11, 16)}: the surprise never draws it (25 draws)`, sur === 0, sur);
    await ctx.close(); }
  /* UX-002: Saturday 08:00 — dependent hours are never "פתוח היום" */
  { const { ctx, pg } = await open({ time: "2026-12-12T08:00:00+02:00" });
    const r = await pg.evaluate(() => P.filter(p => /^לפי /.test(p.hr || "")).map(p => hoursLine(p)));
    t("Saturday: 'לפי שעות …' places say 'כדאי לבדוק', not 'פתוח היום'", r.length > 0 && r.every(l => /כדאי לבדוק/.test(l) && !/^פתוח/.test(l)), r);
    t("Saturday: dependent hours mention that weekend hours change", r.every(l => /בשישי ובשבת/.test(l)), r[0]);
    const pk = await picks(pg);
    t("Saturday: hero picks prefer verified hours over 'כדאי לבדוק'", pk.filter(p => /כדאי לבדוק/.test(p.hr)).length <= 1, pk);
    await ctx.close(); }
  /* QA-005 / QA-006: Friday and Shabbat lines come from that day's own segment, closures derived from the text */
  { const { ctx, pg } = await open({ time: "2026-12-10T09:00:00+02:00" });
    const r = await pg.evaluate(() => { F.date = "2026-12-11"; F.slot = "morning"; F.drive = 300; F.closed = "show"; render();
      const arn = P.find(x => x.n === "כפר הארנבונים"), mad = P.find(x => x.n === "מדעטק");
      return { arn: hoursLine(arn), mad: hoursLine(mad), madOffered: filtered().some(p => p.id === mad.id) }; });
    t("Friday: כפר הארנבונים shows Friday's hours 9:30–14:30", /9:30–14:30/.test(r.arn), r.arn);
    t("Friday: מדעטק says usually closed, not 'פתוח'", !/^פתוח/.test(r.mad) && /סגור/.test(r.mad), r.mad);
    const s = await pg.evaluate(() => { F.date = "2026-12-12"; F.closed = "hide"; render(); const ids = [1010163794997, 1002499198182, 1004314855394, 1002851098505, 1003772153645, 9]; const f = new Set(filtered().map(p => p.id));
      return ids.map(id => { const p = P.find(x => x.id === id); return p ? { n: p.n, hr: p.hr, offered: f.has(id), line: hoursLine(p) } : null; }).filter(Boolean); });
    t("Shabbat: places whose own hours leave out Saturday are hidden or marked closed (6 places)", s.length >= 5 && s.every(x => !x.offered || !/^פתוח/.test(x.line)), s.filter(x => x.offered && /^פתוח/.test(x.line)));
    const eng = await pg.evaluate(() => P.filter(p => /\bunknown\b|\bsummer\b|\bwinter\b|"please|show hours/i.test(p.hr || "")).map(p => p.hr));
    t("QA-027: no English placeholder words in any hours text", eng.length === 0, eng);
    t("UX-023: one closed place is described in the singular", await pg.evaluate(() => typeof closedHint === "function" && closedHint(1, "שבת") === "מקום אחד סגור בשבת ומוסתר." && closedHint(3, "שבת") === "3 מקומות סגורים בשבת ומוסתרים."));
    await ctx.close(); }
  /* QA-010: at 16:00, choosing Saturday morning and then the quick "היום" button must not keep the morning */
  { const { ctx, pg } = await open({ time: "2026-12-10T16:00:00+02:00" });
    await pg.evaluate(() => setOutingDate("2026-12-12", "morning")); await pg.click('[data-when="2026-12-10"]'); await pg.waitForTimeout(200);
    const s = await pg.evaluate(() => ({ date: F.date, slot: F.slot }));
    t("16:00: quick 'היום' moves a past morning slot to the next slot", !(s.date === "2026-12-10" && s.slot === "morning"), s);
    await ctx.close(); }
  /* QA-011: the app stays open overnight */
  { const { ctx, pg } = await open({ time: "2026-12-10T18:50:00+02:00" });
    await pg.clock.setFixedTime(new Date("2026-12-11T08:00:00+02:00")); await pg.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await pg.waitForTimeout(300);
    const s = await pg.evaluate(() => ({ date: F.date, today: todayISO(), hero: document.getElementById("heroQ").textContent }));
    t("overnight: the outing date rolls forward to today", s.date >= s.today && s.today === "2026-12-11", s);
    await ctx.close(); }
  /* QA-012: device in New York at 23:00 UTC = Friday 01:00 in Israel */
  { const { ctx, pg } = await open({ time: "2026-12-10T23:00:00Z", ctx: { timezoneId: "America/New_York" } });
    t("non-Israel time zone: 'today' is Israel's date", await pg.evaluate(() => todayISO()) === "2026-12-11");
    await ctx.close(); }
  /* UX-027 weather pill, UX-017 date chips */
  { const { ctx, pg } = await open({ time: "2026-12-11T09:00:00+02:00" });
    const w = await pg.evaluate(() => document.getElementById("wxPill").textContent);
    t("weather pill without a forecast does not read like an error", !/אין תחזית/.test(w) && /בדרך כלל/.test(w), w);
    const q = await pg.evaluate(() => { const b = [...document.querySelectorAll("#when button")]; const tops = new Set(b.map(x => Math.round(x.getBoundingClientRect().top))); return { labels: b.map(x => x.textContent.trim()), rows: tops.size, cal: (document.getElementById("whenCal") || {}).getAttribute && document.getElementById("whenCal").getAttribute("aria-label") }; });
    t("date chips name the weekday of 'היום' and 'מחר'", /היום.*שישי/.test(q.labels[0]) && /מחר.*שבת/.test(q.labels[1]), q.labels);
    t("date chips stay on one row", q.rows === 1, q);
    t("the calendar chip has an accessible name 'תאריך אחר'", /תאריך אחר/.test(q.cal || ""), q.cal);
    await ctx.close(); }
});
