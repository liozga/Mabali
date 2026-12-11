/* QA-001, QA-002, QA-017, QA-016 (name cap), QA-022: corrupted or hostile saved data never locks or blanks the app.
 * Each case preloads one bad localStorage value and checks: no uncaught error, and the app is usable
 * (results on the home screen, or the first-run consent / family form). */
"use strict";
const { run, famStorage, FAMILY } = require("./_harness");
const fam = mut => { const c = JSON.parse(JSON.stringify(FAMILY)); mut(c["משפחת בדיקה"]); return JSON.stringify(c); };
const state = pg => pg.evaluate(() => ({ tabs: !document.getElementById("tabs").hidden, form: !document.getElementById("famForm").hidden, consent: !document.getElementById("consent").hidden, res: document.querySelectorAll("#results article").length, splash: !!document.getElementById("splash") && !document.getElementById("splash").classList.contains("out"), date: (() => { try { return F.date; } catch (e) { return null; } })(), chip: (document.querySelector("#fchips [data-go=date]") || {}).textContent || "" }));
run("storage_guard", async ({ t, open }) => {
  const CASES = [
    ...["null", "123", "\"str\"", "[]", "{}", "true"].map(v => ["fo_usage", v]),
    ["fo_profiles", "null"], ["fo_profiles", "[]"], ["fo_profiles", "\"x\""],
    ["fo_profiles", fam(p => p.visits = null), "visits=null"], ["fo_profiles", fam(p => p.kids = "5"), "kids=\"5\""],
    ["fo_profiles", fam(p => p.favs = "x"), "favs=\"x\""], ["fo_profiles", fam(p => p.op = 5), "op=5"],
    ["fo_profiles", fam(p => p.homeLoc = { la: "a", lo: null }), "homeLoc={la:\"a\"}"], ["fo_profiles", fam(p => p.kids = [2.5, 5]), "kids=[2.5,5]"],
    ["fo_filters", '{"types":"abc"}'], ["fo_filters", '{"drive":"abc","budget":null}'], ["fo_filters", '{"sort":"__proto__"}'],
    ["fo_filters", '{"date":"zzz"}'], ["fo_filters", '{"slot":"midnight"}'], ["fo_filters", '{"io":"x","cost":7,"dur":[],"origin":{"la":"x"}}'],
    ["fo_a11y", '{"fs":"9","theme":5}'], ["fo_consent", '{"terms":"yes"}'],
  ];
  for (const [k, v, d] of CASES) {
    const { ctx, pg } = await open({ storage: famStorage({ [k]: v }), wait: 2600 });
    const s = await state(pg); const lbl = `${k}${d ? " (" + d + ")" : "=" + v.slice(0, 40)}`;
    t(`${lbl}: no uncaught error`, pg._errs.length === 0, pg._errs.slice(0, 2));
    t(`${lbl}: app usable (results, or the first-run screens)`, (s.tabs && s.res > 0) || s.form || s.consent, s);
    if (k === "fo_filters") t(`${lbl}: outing date is a valid date and the date chip has no NaN/undefined`, /^\d{4}-\d\d-\d\d$/.test(s.date) && !/NaN|undefined/.test(s.chip), s);
    if (d === "kids=[2.5,5]") t(`${lbl}: stored kid ages are whole years`, await pg.evaluate(() => prof().kids.every(Number.isInteger)), await pg.evaluate(() => prof().kids));
    await ctx.close();
  }
  /* an error nobody anticipated during boot: the splash must offer a way out instead of staying forever */
  {
    const { ctx, pg } = await open({ storage: famStorage({ fo_usage: '{"first":"2026-01-01","days":{"includes":1}}' }), wait: 300 });
    await pg.evaluate(() => { window.dispatchEvent(new ErrorEvent("error", { message: "simulated boot failure" })); });
    await pg.waitForTimeout(200);
    const rec = await pg.evaluate(() => ({ btn: !!document.getElementById("bootReset"), booted: (() => { try { return BOOT.ok; } catch (e) { return false; } })() }));
    t("a late error after boot does not show the recovery screen", !rec.btn && rec.booted, rec);
    await ctx.close();
  }
  {
    const { ctx, pg } = await open({ storage: null, wait: 200 });
    const has = await pg.evaluate(() => { try { return typeof bootFail === "function"; } catch (e) { return false; } });
    t("a boot-failure handler exists", has);
    if (has) {
      await pg.evaluate(() => { BOOT.ok = false; bootFail("test"); });
      const r = await pg.evaluate(() => ({ btn: !!document.getElementById("bootReset"), txt: (document.getElementById("splash") || {}).textContent || "" }));
      t("boot failure shows a reset button with Hebrew copy", r.btn && /איפוס/.test(r.txt), r);
      await pg.evaluate(() => localStorage.setItem("fo_x_test", "1"));
      await Promise.all([pg.waitForNavigation({ timeout: 5000 }).catch(() => null), pg.click("#bootReset")]);
      await pg.waitForTimeout(800);
      t("reset removes the saved fo_* keys", await pg.evaluate(() => !Object.keys(localStorage).some(k => k.startsWith("fo_x"))));
    }
    await ctx.close();
  }
  /* QA-017: a family named "__proto__" is kept after reload; QA-016: the name is capped */
  for (const name of ["__proto__", "משפחת" + "א".repeat(300)]) {
    const { ctx, pg } = await open({ storage: null, wait: 2200 });
    await pg.waitForSelector("#consentOk", { state: "visible" }); await pg.check("#consentTerms"); await pg.click("#consentOk");
    await pg.waitForSelector("#famName", { state: "visible" }); await pg.fill("#famName", name);
    const inp = pg.locator("#famLoc input[type=text], #famLoc input[type=search]").first(); await inp.fill("קרית ים"); await pg.waitForTimeout(500);
    await pg.locator("#famLoc .lp-res button").first().click(); await pg.click('#famDog button[data-v="0"]'); await pg.click("#famSave"); await pg.waitForTimeout(900);
    await pg.reload(); await pg.waitForTimeout(2200);
    const s = await pg.evaluate(() => ({ tabs: !document.getElementById("tabs").hidden, form: !document.getElementById("famForm").hidden, name: prof() && prof().name }));
    t(`family named "${name.slice(0, 12)}…" survives a reload`, s.tabs && !s.form, s);
    if (name.length > 60) t("family name is capped at 40 characters", s.name && s.name.length <= 40, s.name && s.name.length);
    await ctx.close();
  }
});
