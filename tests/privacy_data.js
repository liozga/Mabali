/* QA-019 (nothing leaves the device and nothing is stored before consent), QA-020 (a visit is never dated in the future),
 * QA-023 (display names never shorten to a fragment or merge two places), QA-016 (long text wraps). */
"use strict";
const { run } = require("./_harness");
run("privacy_data", async ({ t, open }) => {
  { const { ctx, pg } = await open({ storage: null, wait: 4000 });
    t("first run: no external request before consent", ctx._external.length === 0, ctx._external.map(u => u.slice(0, 80)));
    const ls = await pg.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("fo_")));
    t("first run: nothing is written to storage before consent", ls.length === 0, ls);
    await pg.check("#consentTerms"); await pg.click("#consentOk"); await pg.waitForTimeout(300);
    const after = await pg.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("fo_")));
    t("after consent the app may store its settings", after.includes("fo_consent"), after);
    await ctx.close(); }
  { const { ctx, pg } = await open({ time: "2026-12-10T10:00:00+02:00" });
    const r = await pg.evaluate(() => { setOutingDate("2026-12-12", "morning"); const a = document.querySelector("#results article.place"); a.querySelector("[data-more]").click(); const id = +a.dataset.pid;
      document.querySelector(`#results [data-visit="${id}"]`).click(); const v = prof().visits.find(x => x.id === id); const again = document.querySelector(`#results [data-visit="${id}"]`); if (again) again.click();
      return { visit: v && v.date, n: prof().visits.filter(x => x.id === id).length, today: todayISO() }; });
    t("'ביקרנו' with a future outing date records today, not the future date", r.visit === r.today, r);
    t("a second tap does not add a second visit", r.n === 1, r);
    const dn = await pg.evaluate(() => { const l = decorated(); const m = {}; l.forEach(p => { if (p.dup) return; const k = dn(p) + "|" + (p.c || ""); (m[k] = m[k] || new Set()).add(p.n); });
      return { merged: Object.entries(m).filter(([k, v]) => v.size > 1).map(([k, v]) => k + " <= " + [...v].join(" / ")).slice(0, 4), short: l.filter(p => !p.dup && dn(p).length <= 3 && p.n.length > dn(p).length).map(p => p.n + " -> " + dn(p)).slice(0, 4), omer: dn(P.find(p => p.n === "גני-עומר") || { n: "x" }) }; });
    t("dn(): two different places in one city never get the same display name", dn.merged.length === 0, dn.merged);
    t("dn(): no name is shortened to 3 characters or fewer ('גני-עומר' stays whole)", dn.short.length === 0 && dn.omer === "גני-עומר", dn);
    await ctx.close(); }
  { const { ctx, pg } = await open({ ctx: { viewport: { width: 320, height: 700 } } });
    await pg.fill("#freeQ", "https://www.google.com/maps/place/Some+Long+Place+Name/@32.8,35.0,17z/data=abc"); await pg.waitForTimeout(500);
    const o = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    t("320 px: a pasted Maps link in the search does not widen the page", o.sw <= o.cw + 1, o);
    await ctx.close(); }
});
