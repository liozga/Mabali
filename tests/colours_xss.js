/* QA-021, UX-006, UX-025 (owner rule: no colour repeats in a legend or chart; one colour per place type everywhere)
 * and QA-018 (place fields and the override feed are escaped / checked). */
"use strict";
const { run } = require("./_harness");
const PAY = `<i data-qa-inj="1">X</i>"'><img src=x>`;
run("colours_xss", async ({ t, open }) => {
  for (const scheme of ["light", "dark"]) {
    const { ctx, pg } = await open({ ctx: { colorScheme: scheme } });
    await pg.evaluate(() => document.querySelector('#resView [data-v="map"]').click()); await pg.waitForTimeout(700);
    const r = await pg.evaluate(() => { const cols = [...document.querySelectorAll("#rmLeg i, #resMap .mp-leg i")].map(i => [i.parentElement.textContent.trim().slice(0, 18), getComputedStyle(i).backgroundColor]);
      const m = {}; cols.forEach(([l, v]) => (m[v] = m[v] || []).push(l)); const dup = Object.values(m).filter(x => x.length > 1);
      const hasCluster = cols.some(([l]) => /כמה מקומות/.test(l)), hasHome = cols.some(([l]) => /הבית/.test(l));
      const layers = !!document.querySelector("#resMap details.mp-layers summary");
      return { dup, hasCluster, hasHome, layers, n: cols.length }; });
    t(`${scheme}: every map legend colour is unique`, r.dup.length === 0, r.dup);
    t(`${scheme}: the legend explains clusters and the home marker`, r.hasCluster && r.hasHome, r);
    t(`${scheme}: the area-type legend sits behind a 'שכבות' toggle`, r.layers);
    await pg.evaluate(() => document.querySelector('#resView [data-v="list"]').click()); await pg.waitForTimeout(300);
    const c = await pg.evaluate(() => { const out = []; const res = (v, el) => { const i = document.createElement("i"); i.style.background = v; (el || document.body).appendChild(i); const c = getComputedStyle(i).backgroundColor; i.remove(); return c; };
      for (const [ty] of PTYPES) { const p = decorated().find(x => ptype(x) === ty); if (!p) continue; const box = document.createElement("div"); box.innerHTML = card(p, false); document.getElementById("results").appendChild(box);
        const a = box.querySelector("article"); const col = res(getComputedStyle(a).getPropertyValue("--kc").trim(), a), chip = res(`var(--t-${ty})`); box.remove(); if (col !== chip) out.push(`${ty}: card ${col} vs chip/map ${chip}`); } return out; });
    t(`${scheme}: each card uses its type's chip colour`, c.length === 0, c.slice(0, 4));
    await ctx.close();
  }
  const { ctx, pg } = await open();
  for (const f of ["dogN", "k", "src", "cd", "osrc"]) {
    const n = await pg.evaluate(([f, PAY]) => { const tgt = P.find(p => p.id === filtered()[0].id), old = tgt[f]; tgt[f] = PAY; if (f === "cd" || f === "osrc") { tgt.op = tgt.op || "בדיקה"; tgt.cd = tgt.cd || "1.1.2026"; } DEC = null; render();
      const m = document.querySelector(`#results [data-more="${tgt.id}"]`); if (m) m.click(); const n = document.querySelectorAll("[data-qa-inj]").length; tgt[f] = old; DEC = null; render(); return n; }, [f, PAY]);
    t(`place field '${f}' is never written as HTML`, n === 0, n);
  }
  const ov = await pg.evaluate(PAY => { const id = filtered()[0].id; ovApply({ ov: { [id]: { dogN: PAY, k: 'x);--a:"' + PAY, web: "javascript:alert(1)", a: "abc" } } }); const p = P.find(x => x.id === id); const r = { k: p.k, dogN: p.dogN, web: p.web, a: p.a }; ovApply(null); return r; }, PAY);
  t("override feed values are cleaned like the server does (kind enum, no <>, https only, numbers)", ov.k !== 'x);--a:"' + PAY && !/[<>]/.test(ov.dogN) && ov.web !== "javascript:alert(1)" && ov.a !== "abc", ov);
  t("no uncaught errors", pg._errs.length === 0, pg._errs);
  await ctx.close();
});
