/* QA-008, QA-009, QA-013 (IS 5568 / WCAG 2.1.2, 2.4.3): dialogs take the focus, keep it, make the page behind inert, and give it back. */
"use strict";
const { run } = require("./_harness");
run("dialogs_a11y", async ({ t, open }) => {
  const { ctx, pg } = await open({ ctx: { isMobile: false, hasTouch: false } });
  const inside = id => pg.evaluate(id => document.querySelector(id).contains(document.activeElement), id);
  const bg = () => pg.evaluate(() => ["main", "tabs", "foot"].map(i => !!document.getElementById(i).inert));
  /* calendar: the disabled "previous month" must not break the Shift+Tab wrap */
  await pg.focus("#whenCal"); await pg.keyboard.press("Enter"); await pg.waitForTimeout(300);
  let out = 0; for (let i = 0; i < 30; i++) { await pg.keyboard.press("Shift+Tab"); if (!(await inside("#calSheet"))) { out++; break; } }
  t("calendar: Shift+Tab x30 keeps focus inside", out === 0, await pg.evaluate(() => document.activeElement.outerHTML.slice(0, 80)));
  out = 0; for (let i = 0; i < 30; i++) { await pg.keyboard.press("Tab"); if (!(await inside("#calSheet"))) { out++; break; } }
  t("calendar: Tab x30 keeps focus inside", out === 0);
  t("calendar: the page behind is inert while it is open", (await bg()).every(Boolean), await bg());
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
  t("calendar: after closing, the page is no longer inert", (await bg()).every(x => !x), await bg());
  /* "הוספה ליומן" from a card's details */
  await pg.evaluate(() => document.querySelector("#results [data-more]").click());
  await pg.focus("#results [data-ics]"); await pg.keyboard.press("Enter"); await pg.waitForTimeout(300);
  t("calendar file dialog: focus moves into it on open", await inside("#icsSheet"), await pg.evaluate(() => document.activeElement.outerHTML.slice(0, 80)));
  out = 0; for (let i = 0; i < 30; i++) { await pg.keyboard.press("Tab"); if (!(await inside("#icsSheet"))) { out++; break; } }
  t("calendar file dialog: Tab x30 keeps focus inside", out === 0);
  await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
  t("calendar file dialog: focus returns to its button", await pg.evaluate(() => !!document.activeElement.dataset.ics));
  /* a sheet hidden by other code never leaves the page inert */
  await pg.evaluate(() => { openSheet("#helpSheet"); document.querySelectorAll(".sheet").forEach(s => s.hidden = true); }); await pg.waitForTimeout(100);
  t("a sheet hidden directly does not leave the page inert", (await bg()).every(x => !x), await bg());
  t("no uncaught errors", pg._errs.length === 0, pg._errs);
  await ctx.close();
});
