/* QA-003, QA-007, UX-003, UX-005, UX-009: the surprise and the hero draw from what is on the screen,
 * fit the day, give focus back, and the hero cards open a details sheet. */
"use strict";
const { run } = require("./_harness");
run("surprise_hero", async ({ t, open }) => {
  const { ctx, pg } = await open({ time: "2026-12-12T08:00:00+02:00" });
  /* QA-003: a type chip and a free search */
  await pg.click('#typeChips [data-t="museum"]'); await pg.waitForTimeout(300);
  let none = 0, wrong = 0;
  for (let i = 0; i < 10; i++) { const r = await pg.evaluate(() => { closeSheet("#surpSheet"); document.getElementById("surprise2").click(); const open = !document.getElementById("surpSheet").hidden; const p = decorated().find(x => x.id === surprisePick); return { open, t: p ? ptype(p) : null }; }); if (!r.open) none++; else if (r.t !== "museum") wrong++; }
  t("surprise opens on every tap while the museum chip is selected (10 taps)", none === 0, { none });
  t("surprise draws only museums while the museum chip is selected", wrong === 0, { wrong });
  await pg.keyboard.press("Escape"); await pg.click('#typeChips [data-t="all"]'); await pg.fill("#freeQ", "מוזיאון"); await pg.waitForTimeout(600);
  let out = 0; for (let i = 0; i < 8; i++) { const ok = await pg.evaluate(() => { closeSheet("#surpSheet"); document.getElementById("surprise2").click(); return !document.getElementById("surpSheet").hidden && !!document.querySelector(`#results article[data-pid="${surprisePick}"]`); }); if (!ok) out++; }
  t("surprise during a free search comes from the search results (8 taps)", out === 0, { out });
  await pg.keyboard.press("Escape"); await pg.fill("#freeQ", ""); await pg.waitForTimeout(400);
  /* UX-005: December, no live forecast: no outdoor water; the reveal has its blaze moment */
  let wet = 0; const seen = [];
  for (let i = 0; i < 20; i++) { const r = await pg.evaluate(() => { closeSheet("#surpSheet"); document.getElementById("surprise2").click(); const p = decorated().find(x => x.id === surprisePick); return p ? { n: p.n, wet: p.k === "water" && p.io === "out" } : { n: "?", wet: false }; }); seen.push(r.n); if (r.wet) wet++; }
  t("December: the surprise never suggests outdoor water (20 draws)", wet === 0, { wet, seen: seen.slice(0, 5) });
  t("the surprise reveal paints a trail blaze", await pg.evaluate(() => !!document.querySelector("#surpCard .surp-blaze") && document.getElementById("surpCard").classList.contains("reveal")));
  await pg.keyboard.press("Escape");
  /* QA-007: focus returns to the visible "הפתיעו אותנו" */
  await pg.focus("#surprise2"); await pg.keyboard.press("Enter"); await pg.waitForTimeout(300); await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
  t("closing the surprise returns focus to 'הפתיעו אותנו'", await pg.evaluate(() => document.activeElement && document.activeElement.id === "surprise2"), await pg.evaluate(() => document.activeElement.outerHTML.slice(0, 60)));
  /* UX-005: zero results -> a sheet that offers a surprise without the filters */
  await pg.evaluate(() => { F.cost = "free"; F.io = "in"; F.dur = "3"; F.drive = 5; F.types = ["pick"]; render(); });
  await pg.click("#surprise2"); await pg.waitForTimeout(300);
  const z = await pg.evaluate(() => ({ open: !document.getElementById("surpSheet").hidden, txt: document.getElementById("surpCard").textContent, btn: !!document.getElementById("surpNoFilt") }));
  t("zero results: the surprise opens a sheet instead of a toast", z.open && z.btn && /בלי הסינונים/.test(z.txt), z);
  if (z.btn) { await pg.click("#surpNoFilt"); await pg.waitForTimeout(300); t("'כן, הפתיעו אותנו' shows a place", await pg.evaluate(() => !!document.querySelector("#surpCard .navbtn") && surprisePick != null)); }
  await pg.keyboard.press("Escape"); await pg.evaluate(() => { document.querySelector('#fchips [data-go="reset"]') && document.querySelector('#fchips [data-go="reset"]').click(); });
  await pg.waitForTimeout(300);
  /* UX-003: one ranking; hero = top of the recommended list; one per type; age-limited kinds stay out for a toddler */
  const h = await pg.evaluate(() => { const picks = [...document.querySelectorAll("#picks .pick-card")].map(c => +c.dataset.pid); const list = [...document.querySelectorAll("#results article.place")].map(a => +a.dataset.pid);
    const D = new Map(decorated().map(p => [p.id, p])); const types = picks.map(id => ptype(D.get(id)));
    const vr = list.slice(0, 20).map(id => D.get(id)).filter(p => p && /מציאות מדומה|וירטואל|ויראליטי/.test(p.n)).map(p => p.n);
    const run3 = (() => { let m = 1, c = 1; for (let i = 1; i < Math.min(20, list.length); i++) { if (ptype(D.get(list[i])) === ptype(D.get(list[i - 1]))) { c++; m = Math.max(m, c); } else c = 1; } return m; })();
    return { picks, idx: picks.map(id => list.indexOf(id)), types, vr, run3, wx: !document.getElementById("heroWx").hidden && document.getElementById("heroWx").textContent }; });
  t("hero picks are near the top of the recommended list", h.picks.length === 3 && h.idx.every(i => i >= 0 && i < 12), h);
  t("hero picks are three different place types", new Set(h.types).size === h.types.length, h.types);
  t("no VR arcade in the first 20 results for a family whose youngest is 2", h.vr.length === 0, h.vr);
  t("the list never shows more than two of one type in a row (first 20)", h.run3 <= 2, h.run3);
  t("when the season points indoors, the hero says why and offers 'דווקא בחוץ'", !!h.wx && /דווקא בחוץ/.test(h.wx), h.wx);
  t("…and the hero picks are mostly indoor places, as the note says", await pg.evaluate(() => [...document.querySelectorAll("#picks .pick-card")].filter(c => (decorated().find(p => p.id === +c.dataset.pid) || {}).io === "in").length >= 2));
  /* UX-009: the hero card opens a details sheet; share is one tap */
  const card = pg.locator("#picks .pick-card").first(); await card.locator("h3 button").click(); await pg.waitForTimeout(300);
  const ps = await pg.evaluate(() => ({ open: !document.getElementById("placeSheet").hidden, hr: (document.querySelector("#placeSheet .hrline") || {}).textContent, det: !!document.querySelector("#placeSheet .pdet:not([hidden]) .facts"), focusIn: document.getElementById("placeSheet").contains(document.activeElement), ids: [...document.querySelectorAll("[id]")].map(e => e.id).filter((x, i, a) => a.indexOf(x) !== i) }));
  t("tapping a hero card opens its details sheet (hours, facts)", ps.open && !!ps.hr && ps.det, ps);
  t("focus moves into the details sheet and no id is duplicated", ps.focusIn && ps.ids.length === 0, ps.ids);
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
  t("closing the details sheet returns focus to the hero card", await pg.evaluate(() => !!document.activeElement.closest("#picks")));
  t("each hero card has a 'שליחה בוואטסאפ' button", await pg.evaluate(() => [...document.querySelectorAll("#picks .pick-card")].every(c => c.querySelector('[aria-label^="שליחה בוואטסאפ"]'))));
  await pg.click("#picks .pick-share"); await pg.waitForTimeout(300);
  const sh = await pg.evaluate(() => ({ open: !document.getElementById("shareSheet").hidden, msg: shareMsg }));
  t("share text names the place, the day and the travel time", sh.open && /^מה דעתכם על .+ (היום|מחר|ב\S+)\?/.test(sh.msg) && /דק׳/.test(sh.msg), sh.msg);
  t("no uncaught errors", pg._errs.length === 0, pg._errs);
  await ctx.close();
});
