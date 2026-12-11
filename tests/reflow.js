/* QA-014, QA-015, UX-007 (IS 5568 / WCAG 1.4.4, 1.4.10, target size), UX-021, UX-022: the layout holds at 320 px, with large text and zoom,
 * every control is at least 44x44, the admin link is not shown to the public, and desktop gets a top navigation. */
"use strict";
const { run } = require("./_harness");
const A = require("../reviews/qa_probes/a11y_lib.js");
const over = pg => pg.evaluate(() => { const cw = document.documentElement.clientWidth; const inScroller = e => { let x = e.parentElement; while (x && x !== document.body) { const o = getComputedStyle(x).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return true; x = x.parentElement; } return false; };
  const off = [...document.querySelectorAll("#main *")].filter(e => { if (e.closest("[hidden],.sr,.skip") || inScroller(e)) return false; const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > cw + 1 || r.left < -1); }).slice(0, 4).map(e => (e.id ? "#" + e.id : e.tagName + "." + String(e.className).split(" ")[0]) + " " + Math.round(e.getBoundingClientRect().left) + ".." + Math.round(e.getBoundingClientRect().right));
  const cards = [...document.querySelectorAll("#results article.place, #picks .pick-card")].slice(0, 12).flatMap(a => { const r = a.getBoundingClientRect(); return [...a.querySelectorAll("*")].filter(e => { if (e.closest("[hidden],.sr") || inScroller(e)) return false; const q = e.getBoundingClientRect(); return q.width > 0 && (q.left < r.left - 1 || q.right > r.right + 1); }).slice(0, 1).map(e => (a.getAttribute("aria-label") || "").slice(0, 14) + ": " + e.tagName + "." + String(e.className).split(" ")[0]); });
  const b = document.querySelector("header .brand h1").getBoundingClientRect(); const tools = [...document.querySelectorAll("header .hdr-tools button")].filter(x => x.offsetParent).map(x => x.getBoundingClientRect());
  const hit = tools.some(q => Math.min(q.right, b.right) - Math.max(q.left, b.left) > 2 && Math.min(q.bottom, b.bottom) - Math.max(q.top, b.top) > 2);
  return { sw: document.documentElement.scrollWidth, cw, off, cards, brandHidden: hit || b.width < 40 }; });
run("reflow", async ({ t, open }) => {
  { const { ctx, pg } = await open({ ctx: { viewport: { width: 320, height: 640 } } });
    let r = await over(pg); t("320: no horizontal scroll, header name not covered", r.sw <= r.cw + 1 && !r.brandHidden, r);
    await pg.evaluate(() => { document.documentElement.style.fontSize = "200%"; }); await pg.waitForTimeout(300);
    r = await over(pg); t("320 + browser text 200%: no horizontal scroll (QA-015)", r.sw <= r.cw + 1 && r.off.length === 0, r);
    t("320 + browser text 200%: the app name is not covered by the header buttons", !r.brandHidden, r);
    await pg.evaluate(() => { document.documentElement.style.fontSize = ""; const b = document.querySelector('#dispFs [data-v="2"]'); b && b.click(); }); await pg.waitForTimeout(300);
    r = await over(pg); t("320 + 'גדול מאוד': no card content spills out of its card (UX-007)", r.cards.length === 0 && r.sw <= r.cw + 1, r);
    t("320 + 'גדול מאוד': the app name is not covered", !r.brandHidden, r);
    await ctx.close(); }
  { const { ctx, pg } = await open({ ctx: { viewport: { width: 195, height: 422 }, deviceScaleFactor: 4 } });
    const r = await over(pg); t("195 px (a 390 phone at 200% zoom): no horizontal scroll", r.sw <= r.cw + 1, r);
    await ctx.close(); }
  { const { ctx, pg } = await open({ storage: null, ctx: { viewport: { width: 320, height: 640 } } });
    const r = await over(pg); t("first-run consent at 320: the app name is not covered", !r.brandHidden, r);
    await ctx.close(); }
  for (const w of [320, 390]) {
    const { ctx, pg } = await open({ ctx: { viewport: { width: w, height: 800 } } });
    await pg.evaluate(() => { const m = document.querySelector("#results [data-more]"); m && m.click(); document.getElementById("tune").open = true; const mf = document.getElementById("moreFilters"); if (mf) mf.open = true; });
    await pg.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await pg.waitForTimeout(300);
    const tg = await pg.evaluate(`(${A.TARGETS})()`); const small = tg.filter(x => x.w < 44 || x.h < 44);
    t(`targets @${w}: none below 44x44 (QA-014)`, small.length === 0, small.slice(0, 8));
    await ctx.close(); }
  { const { ctx, pg } = await open();
    t("the admin link is hidden from the public (UX-021)", await pg.evaluate(() => { const a = document.querySelector('a[href="admin.html"]'); return !a || !a.offsetParent; }));
    await ctx.close(); }
  { const { ctx, pg } = await open({ storage: Object.assign(require("./_harness").famStorage(), { fo_admin: "1" }) });
    t("the admin link appears on a device marked as the owner's (fo_admin)", await pg.evaluate(() => { const a = document.querySelector('a[href="admin.html"]'); return !!a && !!a.offsetParent; }));
    await ctx.close(); }
  { const { ctx, pg } = await open({ ctx: { viewport: { width: 1440, height: 900 } } });
    const r = await pg.evaluate(() => { const t = document.getElementById("tabs").getBoundingClientRect(), m = document.querySelector("#view-find").getBoundingClientRect(); return { top: Math.round(t.top), w: Math.round(t.width), h: Math.round(t.height), vh: innerHeight }; });
    t("desktop 1440: the tabs sit at the top as a centred bar, not stretched along the bottom (UX-022)", r.top < 140 && r.w <= 1100, r);
    await ctx.close(); }
});
