/* UX-004 (part), UX-008, UX-013, UX-014, UX-015 (part), UX-018, UX-019, UX-020, UX-024, UX-026. */
"use strict";
const { run, famStorage } = require("./_harness");
const fs = require("fs"), path = require("path");
run("home_misc", async ({ t, open }) => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  /* UX-020: link preview */
  const og = k => (html.match(new RegExp(`<meta property="og:${k}" content="([^"]*)"`)) || [])[1];
  t("og:description, og:image and og:locale he_IL are set", !!og("description") && /^https:\/\/.+\.png$/.test(og("image") || "") && og("locale") === "he_IL", { d: og("description"), i: og("image"), l: og("locale") });
  const img = og("image") && path.join(__dirname, "..", og("image").replace(/^https:\/\/[^/]+\/[^/]+\//, ""));
  t("the og:image file exists in the repo and is a 1200x630 PNG", !!img && fs.existsSync(img) && (b => b.readUInt32BE(16) === 1200 && b.readUInt32BE(20) === 630)(fs.readFileSync(img)), img);
  { const { ctx, pg } = await open({ wait: 300, storage: famStorage({ fo_usage: JSON.stringify({ first: "2026-12-01", days: ["2026-12-01"] }) }) });
    t("splash shows the full arrow from the start (UX-024)", await pg.evaluate(() => { const h = document.querySelector("#splash .sp-head"); return !h || +getComputedStyle(h).opacity > 0.9; }));
    await ctx.close(); }
  const { ctx, pg } = await open({ time: "2026-12-12T08:00:00+02:00" });
  /* UX-013: details hierarchy */
  const d = await pg.evaluate(() => { const a = document.querySelector("#results article.place"); a.querySelector("[data-more]").click(); const pd = a.querySelector(".pdet");
    const ics = pd.querySelector("[data-ics]"), nav = a.querySelector(".navbtn"); const bg = e => getComputedStyle(e).backgroundColor;
    return { emoji: /📅/.test(pd.textContent), icsLink: !!ics.closest(".pd-links"), icsBg: bg(ics), navBg: bg(nav), foot: !!pd.querySelector(".pd-foot [data-report]") && !!pd.querySelector(".pd-foot [data-hide]"), row1: [...pd.querySelectorAll(".go-acts > button")].map(b => b.dataset.share ? "share" : b.dataset.day ? "day" : b.dataset.visit || b.dataset.unvisit ? "visit" : b.dataset.fav ? "fav" : "?") }; });
  t("details: 'הוספה ליומן' is a quiet link with a line icon, not a filled button", !d.emoji && d.icsLink && d.icsBg !== "rgb(10, 107, 115)", d);
  t("details: report and hide sit in a small footer", d.foot, d);
  t("details: the first row is share, fun day, visited (and want-to-visit)", ["share", "day", "visit"].every(x => d.row1.includes(x)), d.row1);
  t("UX-004: the list opens with at most 12 cards", await pg.evaluate(() => document.querySelectorAll("#results article.place").length <= 12));
  /* UX-008: zero results suggests the most limiting filters */
  await pg.evaluate(() => { F.cost = "free"; F.io = "in"; F.dur = "3"; F.drive = 15; F.types = ["pick"]; render(); });
  const z = await pg.evaluate(() => ({ btns: [...document.querySelectorAll("#results [data-relax]")].map(b => b.textContent), hero: [...document.querySelectorAll("#picks [data-relax]")].length, reset: !!document.querySelector("#results [data-relaxall]") }));
  t("zero results: one-tap suggestions with counts, in the list and the hero", z.btns.length >= 1 && z.btns.length <= 3 && z.btns.every(x => /\(\+[\d,]+\)/.test(x)) && z.hero >= 1 && z.reset, z);
  if (z.btns.length) { await pg.click("#results [data-relax]"); await pg.waitForTimeout(300); t("tapping a suggestion brings results back", await pg.evaluate(() => document.querySelectorAll("#results article.place").length > 0)); }
  await pg.evaluate(() => { document.querySelector('#fchips [data-go="reset"]').click(); });
  /* UX-018: fun day */
  await pg.evaluate(() => { const ids = filtered().filter(p => !p.anon).slice(0, 2).map(p => p.id); ids.forEach(id => dayAdd(id, true)); showTab("day"); });
  await pg.waitForTimeout(300);
  const f = await pg.evaluate(() => { const t = document.getElementById("dayBody").innerText; const m = t.match(/(\d{1,2}):(\d\d)–(\d{1,2}):(\d\d) \(([^)]*)\)/); const ti = document.getElementById("dayTime");
    return { dup: /יום (\S+), יום \1/.test(t), m: m && m.slice(1), dir: ti && getComputedStyle(ti).direction }; });
  t("fun day: the weekday is not repeated", !f.dup, f);
  const span = f.m ? (+f.m[2] * 60 + +f.m[3]) - (+f.m[0] * 60 + +f.m[1]) : -1; const shown = f.m ? f.m[4] : "";
  t("fun day: the total equals the shown start and end", f.m && (shown.includes(`${Math.floor(span / 60)}:${String(span % 60).padStart(2, "0")}`) || (span % 60 === 0 && shown.includes(String(span / 60))) || (span < 60 && shown.includes(String(span)))), { span, shown });
  t("fun day: the time field reads left to right", f.dir === "ltr", f.dir);
  /* UX-019: badges are trail-blaze stamps, each in its own colour, with a next-step line */
  await pg.evaluate(() => showTab("hist")); await pg.waitForTimeout(300);
  const b = await pg.evaluate(() => { const s = [...document.querySelectorAll("#advBadges .badge")]; return { stamps: s.filter(x => x.querySelector(".stamp")).length, n: s.length, cols: new Set(s.map(x => getComputedStyle(x.querySelector(".stamp") || x).getPropertyValue("--kc").trim())).size, lock: s.filter(x => x.querySelector("svg rect")).length, txt: s.map(x => x.innerText.replace(/\s+/g, " ")).slice(0, 2) }; });
  t("badges are blaze stamps (no padlocks) with eight different colours", b.stamps === b.n && b.n === 8 && b.cols === 8 && b.lock === 0, b);
  t("a locked badge says what is still needed", b.txt.some(x => /עוד \d+/.test(x)), b.txt);
  await ctx.close();
  /* UX-014, UX-015, UX-026: family form and questionnaire */
  { const { ctx, pg } = await open({ storage: null });
    await pg.check("#consentTerms"); await pg.click("#consentOk"); await pg.waitForSelector("#famSave", { state: "visible" });
    await pg.click("#famSave"); await pg.waitForTimeout(300);
    const e = await pg.evaluate(() => ({ sum: (document.getElementById("famErrSum") || {}).textContent || "", focusIn: document.activeElement && document.activeElement.closest("#famForm") ? document.activeElement.id || document.activeElement.tagName : null }));
    t("empty form: a summary line above 'שמירה' says what is missing", /חסר/.test(e.sum), e);
    await pg.fill("#famLoc input[type=search], #famLoc input[type=text]", "קרית ים"); await pg.waitForTimeout(400); await pg.locator("#famLoc .lp-res button").first().click();
    await pg.click("#famSave"); await pg.waitForTimeout(300);
    const g = await pg.evaluate(() => ({ inv: document.getElementById("famDog").getAttribute("aria-invalid"), focus: document.activeElement.id, btnInv: [...document.querySelectorAll("#famDog button")].some(b => b.getAttribute("aria-invalid")) }));
    t("dog question error marks and focuses the whole yes/no group, not 'כן'", g.inv === "true" && g.focus === "famDog" && !g.btnInv, g);
    const chosen = await pg.evaluate(() => { const s = document.querySelector("#famLoc .lp-status"); return s && s.classList.contains("chosen") && /✓/.test(s.textContent); });
    t("the chosen home place shows as a filled chip with ✓", chosen);
    await pg.click('#famAgeChips [data-age="2"]'); await pg.click('#famAgeChips [data-age="5"]'); await pg.waitForTimeout(100);
    const k = await pg.evaluate(() => ({ n: document.getElementById("famKidsN").value, ages: [...document.querySelectorAll("#famKidsAges input")].map(i => i.value) }));
    t("age chips add a child with that age", k.n === "2" && k.ages.join() === "2,5", k);
    await pg.click('#famDog button[data-v="0"]'); await pg.click("#famSave"); await pg.waitForTimeout(600);
    t("the family saves with those ages", await pg.evaluate(() => prof() && prof().kids.join() === "2,5"));
    await pg.evaluate(() => openOnb()); await pg.waitForTimeout(300);
    const q = await pg.evaluate(() => ({ dots: document.querySelectorAll('#onbBody [data-ok="kinds"] .tdot').length, n: document.querySelectorAll('#onbBody [data-ok="kinds"] label').length }));
    t("questionnaire type chips carry the type colour dot", q.dots === q.n && q.n > 0, q);
    const km = await pg.evaluate(() => [...document.querySelectorAll("#onbBody .small")].map(x => x.textContent).filter(x => /0 ק״מ/.test(x) && !/\d0 ק״מ/.test(x)).length);
    t("no place is listed as '0 ק״מ' away", km === 0, km);
    await ctx.close(); }
});
