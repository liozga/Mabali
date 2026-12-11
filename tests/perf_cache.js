/* QA-024 (part): one render filters the places once per set of inputs, and the cache never serves stale results. */
"use strict";
const { run } = require("./_harness");
run("perf_cache", async ({ t, open }) => {
  const { ctx, pg } = await open();
  const r = await pg.evaluate(() => { if (typeof filtered0 !== "function") return { missing: true }; let n = 0; const orig = filtered0; window.filtered0 = function () { n++; return orig(); };
    renderResults(); const first = n; n = 0; renderResults(); const second = n;
    const before = filtered().length; const p = filtered()[0]; prof().visits.push({ id: p.id, date: todayISO() }); const after = filtered().some(x => x.id === p.id); prof().visits.pop();
    F.cost = "free"; const free = filtered().every(isFree); F.cost = "any";
    const t0 = performance.now(); for (let i = 0; i < 5; i++) renderResults(); const ms = (performance.now() - t0) / 5;
    window.filtered0 = orig; return { first, second, staleVisit: after, free, before, ms: Math.round(ms) }; });
  t("filtering is cached between identical renders", !r.missing && r.second === 0, r);
  t("a new visit is reflected at once (no stale cache)", !r.missing && !r.staleVisit, r);
  t("a filter change is reflected at once", !r.missing && r.free, r);
  t("a repeated render stays under 150 ms on this machine", !r.missing && r.ms < 150, r);
  await ctx.close();
});
