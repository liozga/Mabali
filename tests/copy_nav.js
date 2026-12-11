/* UX-010, UX-011 (copy and nudges), UX-012, UX-016, QA-026: honest copy, one nudge at a time, the transit journey and the navigation-app choice. */
"use strict";
const { run, famStorage } = require("./_harness");
run("copy_nav", async ({ t, open }) => {
  { const { ctx, pg } = await open();
    const txt = []; for (const tab of ["find", "day", "groups", "hist", "about"]) { await pg.click("#tab-" + tab); await pg.waitForTimeout(250); txt.push(await pg.evaluate(() => document.body.innerText)); }
    const all = txt.join("\n"); const bad = (all.match(/[^\n]*(Claude|API|בקרוב|ומשמש להתאמה בין משפחות|מגיעה לכל המכשירים)[^\n]*/g) || []).filter(l => !/גרסאות|Impeccable|v1\./.test(l) && !/^\s*\{v:/.test(l));
    t("standalone: no 'Claude', 'API', 'בקרוב' or promises of features that do not exist in visible copy", bad.length === 0, bad.slice(0, 5));
    t("standalone: the online-backup button is hidden when there is no backend", await pg.evaluate(() => { const b = document.getElementById("backupNow"); return !b || !b.offsetParent; }));
    await pg.click("#tab-find"); await pg.waitForTimeout(200);
    const nudges = await pg.evaluate(() => [document.getElementById("onbHint"), document.getElementById("tourOffer")].filter(x => x && !x.hidden && x.offsetParent).length);
    t("home shows at most one onboarding nudge", nudges <= 1, nudges);
    await ctx.close(); }
  { const { ctx, pg } = await open({ storage: null });
    const c = await pg.evaluate(() => document.getElementById("consent").innerText);
    t("consent does not promise 'שלוש שאלות קצרות'", !/שלוש שאלות/.test(c), c.slice(0, 80));
    await ctx.close(); }
  { const { ctx, pg } = await open({ storage: famStorage({ fo_tour_done: "0" }) });
    const r = await pg.evaluate(() => ({ s1: TOUR_APP[0].b, end: (String(tourEnd).match(/toast\("([^"]+)/) || [])[1] }));
    t("tour step 1 does not promise to visit every tab", !/כל הלשוניות/.test(r.s1), r.s1);
    t("tour end points to 'עזרה', where the tour lives", /עזרה/.test(r.end || ""), r.end);
    await ctx.close(); }
  { const { ctx, pg } = await open({ time: "2026-12-11T14:30:00+02:00" });
    await pg.evaluate(() => { F.mode = "transit"; render(); });
    const r = await pg.evaluate(() => ({ sum: document.getElementById("tuneSum").textContent, chips: [...document.querySelectorAll("#fchips button")].map(b => b.textContent), banner: (document.getElementById("modeBanner") || {}).textContent || "" }));
    t("transit: the summary line says public transport, not 'נסיעה'", /תחבורה ציבורית/.test(r.sum) && !/נסיעה/.test(r.sum), r.sum);
    t("transit: the first filter chip says how you get there", /תחבורה ציבורית|תח״צ/.test(r.chips[1] || ""), r.chips);
    t("Friday afternoon by transit: a banner warns that service shrinks before Shabbat", /ערב שבת/.test(r.banner), r.banner);
    const apps = await pg.evaluate(() => { const a = document.querySelector("#picks .navbtn") || document.querySelector("#results .navbtn"); navOpen(a.dataset); return [...document.querySelectorAll("#navApps a")].map(x => x.dataset.navapp); });
    t("transit: the navigation sheet offers Moovit and not Waze", apps.includes("moovit") && !apps.includes("waze"), apps);
    await ctx.close(); }
  { const { ctx, pg } = await open();
    await pg.click("#results .navbtn"); await pg.waitForTimeout(200);
    const popup = ctx.waitForEvent("page", { timeout: 3000 }).catch(() => null); await pg.click('#navApps [data-navapp="waze"]'); await popup; await pg.waitForTimeout(500);
    const ctl = await pg.evaluate(() => [...document.querySelectorAll("button,a")].filter(e => e.offsetParent && /אפליקציית ניווט|החלפת אפליקציה|ניווט עם/.test(e.textContent)).map(e => e.textContent.trim()));
    t("after choosing an app, a visible control lets you change it (not only a long-press)", ctl.length > 0, ctl);
    if (ctl.length) { await pg.click("#navPref"); await pg.waitForTimeout(300); t("that control opens the app chooser", await pg.evaluate(() => !document.getElementById("navSheet").hidden || !document.getElementById("dispSheet").hidden)); }
    await pg.keyboard.press("Escape");
    await pg.click("#dispOpen"); await pg.waitForTimeout(200);
    t("the display settings have a navigation-app setting", await pg.evaluate(() => !!document.querySelector("#dispNav button")));
    await pg.click('#dispNav [data-v="google"]'); await pg.waitForTimeout(150);
    t("choosing an app there saves it and updates the hero line", await pg.evaluate(() => LS.get("fo_navapp", "") === "google" && /Google Maps/.test(document.getElementById("navPref").textContent)) && pg._errs.length === 0, pg._errs);
    await ctx.close(); }
});
