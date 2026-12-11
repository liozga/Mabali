# QA report: Mabali ("מה בא לי?") v1.61.0, branch `impeccable-fixes`

- Reviewer: independent software QA (did not build the app). No app file was edited.
- Test dates: 2026-12-10/11. Build: `index.html` md5 `fb0bb9bacc26fe32329f5e5ba50b152b`, `version.json` 1.61.0.
- Target: http://127.0.0.1:8765/index.html, Playwright 1.63 (Chromium), every non-local request blocked (forecast, monitor, Google, Cloudflare count as offline).
- Default device: 390x844, DPR 2, touch, `he-IL`, `Asia/Jerusalem`. Family fixture (`qa_probes/state_family.json`): 2 adults, kids aged 2 and 5, a dog, home Kiryat Yam.
- Evidence: screenshots in `reviews/qa_shots/`. Re-runnable probes in `reviews/qa_probes/`: each prints PASS/FAIL lines and exits non-zero on failure. `run_all.sh` runs all of them.
- Line numbers refer to `index.html` (the inline app script starts at line 1274).

## 1. Severity summary

| Severity | Count | Findings |
|---|---|---|
| Blocker | 0 | – |
| Critical | 1 | QA-001 |
| Major | 8 | QA-002 … QA-009 |
| Minor | 17 | QA-010 … QA-026 |
| Trivial | 1 | QA-027 |
| **Total** | **27** | |

### Verdict

**Not ready to publish to `main` as it is. It is conditionally shippable once QA-001 to QA-009 are fixed.**

What works well:
- Rendering is escaped wherever user input appears (family name, search, group, nickname, suggestion and feedback forms, invite hashes).
- The CSP stopped script execution in every injection test.
- Counts agree with each other: the count line, the "הכול" chip, the type-chip totals, the rendered list, the picks and the map legend.
- Hiding places closed on the chosen day works when the data has `cl`.
- Picks respect the youngest child.
- Text contrast passes AA in light and dark mode.
- There is no horizontal overflow at 320–1440 px in either theme.
- Reload keeps filters, view, theme and text size.
- Telemetry follows the published policy.
- Erasing removes all storage.

What blocks shipping:
- One corrupted `localStorage` value locks the app on its splash screen for good.
- The product promise "the day comes first" breaks in ordinary use:
  - In the evening the app proposes a slot that has already ended.
  - The hours line shows the wrong day's hours, or says "פתוח" on a day the place is closed.
  - Places closed on Shabbat are offered as open.
- "הפתיעו אותנו" silently does nothing whenever a type chip or a search is active.
- Three focus-management defects in dialogs fall short of IS 5568 / WCAG 2.4.3 / 2.1.2.

## 2. Findings

### QA-001 · Critical · A corrupted `fo_usage` or `fo_profiles` value locks the app on the splash screen, including after reload
- **Steps:**
  1. Set `localStorage.fo_usage` to `null` (or `123`, `"str"`, `[]`, `{}`, `true`), or set `fo_profiles` to `null`.
  2. Open the app and wait 10 s.
  3. Reload.
- **Expected:** The bad value is ignored or reset. The app opens (first-run flow or home screen).
- **Actual:**
  - Uncaught `TypeError` (`Cannot read properties of null (reading 'first')` / `Cannot read properties of undefined (reading 'includes')` / `Cannot convert undefined or null to object`).
  - The splash never goes away, and it is still there after reload.
  - The only way out is clearing site data, which most users cannot do. The app has no recovery path.
  - Reproduced for 7 values of `fo_usage` and for `fo_profiles=null`.
  - The other 15 `fo_*` keys tolerate all 7 primitive values.
- **Evidence:**
  - `qa_shots/storage-fo_usage-null-stuck-splash.png`
  - `qa_probes/probe_storage.js` (14 FAIL lines for these keys)
- **Suspected cause:**
  - `LS.get` (l.2579) returns any parsed JSON without a type check.
  - l.2616–2617: `const usage=LS.get("fo_usage",…)`, then `usage.first` and `usage.days.includes` run at top level.
  - l.2646: `Object.values(profiles)` with `profiles===null`.
  - The script stops before `setTimeout(splashDone,4500)` at l.2690 is registered, so the splash fallback never fires.
- **Fix:**
  - Validate shape on read:
    - `const u=LS.get("fo_usage");const usage=u&&typeof u==="object"&&Array.isArray(u.days)?u:{first:null,days:[]}`
    - `profiles=isPlainObject(p)?p:{}`
  - Register the splash fallback as the first statement of the script.
  - Wrap boot in `try/catch`. On failure, show a "נתקלנו בבעיה – איפוס נתוני המכשיר" button that removes the `fo_*` keys and reloads.

### QA-002 · Major · A malformed family record or filter value gives an empty, broken home screen
- **Steps:** Load with the family fixture but with one inner field corrupted:
  - `visits:null`
  - `kids:"5"`
  - `homeLoc:{la:"a",lo:null}`
  - `fo_filters.sort:"__proto__"`
  - `fo_filters.types:"abc"`
  - `fo_filters.drive:"abc"`
  - `fo_filters.date:"zzz"`
- **Expected:** Invalid fields fall back to defaults, and results render.
- **Actual:**
  - First four cases: uncaught errors (`Cannot read properties of null (reading 'map')`, `(f.kids || []).join is not a function`, `o.la.toFixed is not a function`, `cmp is not a function`). The tab bar shows but there are 0 results.
  - `types:"abc"` and `drive:"abc"`: 0 results and no message.
  - `date:"zzz"`: the date chip reads `undefined NaN.NaN · בוקר`, the hero reads `לאן יוצאים בInvalid Date?` and picks read `פתוח בundefined`.
- **Evidence:**
  - `qa_probes/probe_storage.js` (10 FAIL lines in the "family with …" / `fo_filters` cases)
  - `qa_shots/date-corrupt.png`
  - `probe_dates.js` case 8
- **Suspected cause:**
  - `cleanProfile()` (l.3654) is applied only to backups and imports, never to `fo_profiles` on load.
  - `F=Object.assign({…},LS.get("fo_filters"))` (l.2627) copies values without checks. `F.date<todayISO()` (l.2628) is `false` for `"zzz"`.
  - `{near:…}[so]` (l.3311) resolves inherited keys.
- **Fix:**
  - Run `cleanProfile` on every stored profile at boot.
  - Add a `cleanFilters(F)` whitelist (enum checks, `isFinite` clamps, `/^\d{4}-\d\d-\d\d$/` for the date, `Array.isArray(types)`).
  - Use `Object.hasOwn(cmpMap,so)`.

### QA-003 · Major · "הפתיעו אותנו" does nothing while a type chip is selected or a free search is active
- **Steps:**
  1. Select the "מוזיאונים" chip (53 results), or type "מוזיאון" in free search.
  2. Tap "הפתיעו אותנו" 12 times.
- **Expected:** Each tap opens the surprise sheet with a place from the visible list.
- **Actual:**
  - Chip selected: the sheet opened 0 times out of 12.
  - Free search active: 0 out of 8.
  - There is no toast and no feedback.
  - It works only if the random pick happens to belong to the chip or search set (53 of 850 places in the default state).
- **Evidence:**
  - `qa_probes/probe_integrity.js` (`surprise opens on every tap while a type chip is selected` → `noSheet:12`; `surprise during a free search…` → `outside:8`)
  - `qa_shots/integrity-surprise-with-museum-chip.png` (no sheet)
- **Suspected cause:**
  - The handler at l.3571 picks from `filtered()`, which ignores `F.types` and `freeQ`.
  - `renderResults()` then clears `surprisePick` because the place is not in `list` (l.3307).
  - `surpShow(all.find(p=>p.id===null))` then returns early (l.3573).
- **Fix:**
  - Extract the list that `renderResults` builds (search results or filtered, then type chips) into `currentList()`.
  - Make the surprise draw from it. Show the "אין אפשרויות" toast when it is empty.

### QA-004 · Major · In the evening, "today" still offers an afternoon slot that has ended, and claims places are open
- **Steps:**
  1. Set the clock to Thursday 2026-12-10 21:30 (Israel).
  2. Open the app.
- **Expected:** After the last slot (afternoon, 15:00–19:00) ends, the default moves to tomorrow morning, or "today" is clearly marked as over.
- **Actual:**
  - The date chip shows "היום · אחה״צ" and the hero asks "לאן יוצאים היום?".
  - Pick 1 is "שמורת אפק – פתוח היום · שעון חורף: א׳–ה׳ ושבת 8:00–16:00", five and a half hours after it closed.
  - Picks 2–3 say "פתוח היום כל היום".
- **Evidence:**
  - `qa_shots/date-2130-today.png`
  - `probe_dates.js` case 1
- **Suspected cause:**
  - `nextSlot()` (l.2624) returns `"afternoon"` for every hour ≥ 14, and `slotPast` never treats the last slot as past.
  - `hoursLine()` (l.3410) never compares the current time with closing time.
- **Fix:**
  - Treat afternoon as past after 19:00. When all of today's slots are past, default `F.date` to tomorrow morning and say so in a toast.
  - For today, compare the current time with the parsed closing time and show "נסגר היום ב־16:00".

### QA-005 · Major · The hours line shows the first segment of the hours text, not the chosen day's hours, and says "פתוח" on days the place is closed
- **Steps:**
  1. Choose Friday 2026-12-11. Set drive to 300.
  2. Show closed places ("הצגה" in the hint). Look at מדעטק.
  3. Look at כפר הארנבונים.
- **Expected:**
  - מדעטק: "בדרך כלל סגור בשישי".
  - כפר הארנבונים: Friday's hours, "ו׳ 9:30–14:30".
- **Actual:**
  - מדעטק: the hours line says "פתוח מחר · ב׳–ג׳ 10:00–15:00" while the warning on the same card says "⚠ בדרך כלל סגור ביום שישי".
  - כפר הארנבונים: "פתוח מחר · א׳–ה׳ 10:00–16:00". Its data is `"א׳–ה׳ 10:00–16:00, ו׳ 9:30–14:30, שבת 9:30–16:30"`.
  - The same pattern affects every place with day-specific hours, on every day other than the first segment's days.
- **Evidence:** `probe_dates.js` case 5 (`hours line does not say 'open' while warning says usually closed`, `hours line shows Friday's hours`).
- **Suspected cause:** `hoursLine()` (l.3410–3412) does `h.split(/[.;,]/)[0]` and adds the "פתוח <day> ·" prefix unless that first segment contains "סגור". It never reads `p.cl` or the weekday.
- **Fix:**
  - If `p.cl` includes the weekday, return "בדרך כלל סגור ב<day>".
  - Otherwise parse the segments (`א׳–ה׳ …, ו׳ …, שבת …`) and show the segment that covers the weekday.
  - If none matches, show "שעות <day>: כדאי לבדוק" instead of a guessed "פתוח".

### QA-006 · Major · Places whose own hours text leaves out Shabbat (or other days) are offered as open on that day
- **Steps:**
  1. Choose Saturday 2026-12-12 with drive set to 300.
  2. Search "מערת צדקיהו".
- **Expected:** Hidden as closed (default), or marked closed.
- **Actual:** "פתוח בשבת · א׳–ה׳ 09:00–18:00". The same happens for these places, all of which have empty `cl`:
  - בית ראשונים ("א׳–ה׳ 08:00–13:00")
  - הגן התנכי
  - מוזיאון גוש קטיף
  - מוזיאון מראה במדבר
  - ראש הנקרה
- **Data scan:** Comparing `hr` with `cl` over the data found about 15 more real cases, mostly Saturday. Examples:
  - מרינה הרצליה
  - בית הבאר
  - גלריה כפיים
  - מוזיאון העיר נתניה
  - מוזיאון גיאולוגי
  - בית אליהו גולומב
  - מערת אליהו
  - מוזיאון המושבה
  - גלריית תער (open Thu–Sat only)
- **Evidence:**
  - `qa_shots/date-shabbat-open-claim.png`
  - `probe_dates.js` case 4 (6 FAIL lines)
- **Suspected cause:** `cl` is curated by hand in the data (l.128 onward and `d-osm`). Nothing derives it from `hr`. `filtered()` (l.3150) trusts `cl` only.
- **Fix:**
  - At data build time, derive `cl` from day ranges in `hr`. Handle wrap-around ranges such as "ב׳–א׳" and "שבת–ה׳".
  - Add a CI check that fails when `hr` names days but leaves out a weekday that `cl` does not list.

### QA-007 · Major (a11y, WCAG 2.4.3) · Closing the surprise sheet drops keyboard and screen-reader focus to `<body>`
- **Steps:**
  1. Tab to "הפתיעו אותנו" (hero) and press Enter.
  2. Press Escape, or activate "סגירה".
- **Expected:** Focus returns to "הפתיעו אותנו".
- **Actual:** `document.activeElement` is `<body>`. The user's position is lost at the top of the page.
- **Evidence:** `probe_a11y.js` → `#surpSheet Escape closes and returns focus to the opener :: {"closed":true,"back":false,"on":"<body>…"}`
- **Suspected cause:**
  - `#surprise2` forwards with `$("#surprise").click()` (l.3444).
  - The capture-phase listener (l.3735) records the hidden `#surprise` as `lastTrigger`.
  - `closeSheet` (l.3737) focuses that hidden button, which fails.
- **Fix:** In `opener()`, ignore elements without `offsetParent`, or set `sheetReturn` explicitly to the visible trigger before forwarding the click.

### QA-008 · Major (a11y, WCAG 2.1.2/2.4.3) · Shift+Tab escapes the calendar dialog into the page behind it
- **Steps:**
  1. Open "תאריך אחר" with the keyboard (current month, so "החודש הקודם" is disabled).
  2. Press Shift+Tab repeatedly.
- **Expected:** Focus cycles inside `#calSheet`.
- **Actual:** Focus lands on "לוח בקרה (מנהל)" in the footer behind the modal.
- **Evidence:** `probe_a11y.js` → `#calSheet Shift+Tab x40 keeps focus inside :: <a href="admin.html">…`
- **Suspected cause:**
  - The trap at l.3763 builds its list with `button,a[href],…` filtered only by `[hidden]`.
  - `first` is the disabled `#calPrev`, which can never be `document.activeElement`, so the wrap never triggers.
- **Fix:** Filter with `:not(:disabled)`, `offsetParent!==null` and `tabindex!="-1"` (the calendar's roving-tabindex days), then compare against the first and last focusable elements.

### QA-009 · Major (a11y, WCAG 2.4.3) · "📅 הוספה ליומן" opens its dialog without moving focus into it
- **Steps:**
  1. Open "פרטים" on a card.
  2. Focus "📅 הוספה ליומן" and press Enter.
  3. Press Tab.
- **Expected:** Focus moves into `#icsSheet` (title or time field) and Tab stays in the dialog.
- **Actual:** Focus stays on the card button. Tab continues to "+ ליום כיף" and the other card buttons behind the modal. Screen-reader users are not told that a dialog opened.
- **Evidence:** `probe_a11y.js` → `#icsSheet moves focus into the sheet on open :: <button … data-ics="58">`, `Tab x40 keeps focus inside :: <button … data-day="58">`
- **Suspected cause:** `openIcs()` (l.4393) calls `openSheet("#icsSheet")` with no focus call. All other sheets focus their title or first control.
- **Fix:** After `icsBuild()`, add `$("#icsTitle").focus()`. Better, have `openSheet()` focus `[tabindex="-1"]`/h2 by default.

### QA-010 · Minor · The quick "היום" button keeps a slot that has already passed
- **Steps:**
  1. At 16:00, open the calendar, choose Saturday · בוקר, and confirm.
  2. Tap "היום".
- **Expected:** Today · אחה״צ. The calendar itself disables בוקר and צהריים at 16:00.
- **Actual:** The chip shows "היום · בוקר". Weather and ordering use the morning slot.
- **Evidence:**
  - `qa_shots/date-1600-today-morning.png`
  - `probe_dates.js` case 2
- **Suspected cause:** l.4530 `setOutingDate(w.dataset.when)` passes no slot. `setOutingDate` (l.4523) never calls `slotPast`.
- **Fix:** In `setOutingDate`, add `if(slotPast(F.date,F.slot))F.slot=nextSlot()`.

### QA-011 · Minor · If the app stays open past midnight, it keeps yesterday as the outing date
- **Steps:**
  1. Open at Thursday 23:50.
  2. Move the clock to Friday 08:00 and fire `visibilitychange`.
- **Expected:** The date rolls to today.
- **Actual:** The chip shows "חמישי 10.12" and the hero asks "לאן יוצאים ביום חמישי, 10.12?". Picks say "פתוח בחמישי", and the calendar will not let the user re-select that past date.
- **Evidence:**
  - `qa_shots/date-overnight.png`
  - `probe_dates.js` case 7
- **Suspected cause:** The past-date reset runs only at boot (l.2628).
- **Fix:** On `visibilitychange`→visible and on `focus`, if `F.date<todayISO()`, reset the date and slot and call `render()`.

### QA-012 · Minor · "Today" follows the device time zone, not Israel's
- **Steps:**
  1. Set the device zone to America/New_York.
  2. Use 2026-12-10 23:00 UTC (Friday 01:00 in Israel).
- **Expected:** The app's "today" is 2026-12-11 (Friday), the day it advertises outings for.
- **Actual:** `todayISO()` returns 2026-12-10. The closed-day filter, quick days, greeting and forecast date use Thursday.
- **Evidence:** `probe_dates.js` case 6
- **Suspected cause:** `todayISO()` (l.2611), `nextSlot()` and `greetWord()` use local `Date`.
- **Fix:** Compute the date and hour with `Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jerusalem",…})`.

### QA-013 · Minor (a11y) · The page behind open dialogs is not inert
- **Steps:** Open any sheet (surprise, calendar, display, help, navigation, calendar file) and inspect `#main`.
- **Expected:** Background content is `inert` (or `aria-hidden`), so screen-reader virtual cursors and pointer clicks cannot reach it.
- **Actual:** No `inert` or `aria-hidden` on `#main`, `#tabs` or `#foot`. Only `aria-modal="true"` is set, and support for it varies (older VoiceOver/TalkBack).
- **Evidence:** `probe_a11y.js` → 6× `background is inert / aria-hidden while open` FAIL.
- **Suspected cause:** `openSheet` / `closeSheet` (l.3736–3737).
- **Fix:** Toggle `inert` on `#main`, `#tabs` and `#foot` in `openSheet` and `closeSheet`. This also makes the manual Tab trap a backup only.

### QA-014 · Minor (a11y) · 10 controls are smaller than the 44x44 px project target
Measured at 320 and 390 px. All of them pass WCAG 2.2 AA 2.5.8 (24 px).
- **Steps:** Open the home screen and measure the controls.
- **Expected:** At least 44x44 CSS px (phone-first, one-handed principle).
- **Actual:**
  - Drive and budget range sliders: 32 px tall.
  - "עוד סינונים" summary: 40 px.
  - "לתחזית העדכנית" link: 24 px.
  - Five footer links: 24 px.
  - "יצירת קשר ותמיכה" link: 24 px.
- **Evidence:** `probe_a11y.js` → `targets @320/@390: none below 44x44`
- **Suspected cause:** CSS for `input[type=range]`, `#foot a` and `details summary`.
- **Fix:** `min-height:44px` (padding) on those controls. Give the range track a 44 px hit area with `height:44px` and a thin visible track.

### QA-015 · Minor (a11y, WCAG 1.4.4) · Browser text zoom at 200% on a 320 px screen overflows the search card and overlaps the header
- **Steps:**
  1. Use a 320 px viewport.
  2. Set root `font-size:200%` (browser text zoom).
- **Expected:** Content reflows with no loss.
- **Actual:**
  - Document width is 350 px. "מקריית ים / זמן נסיעה" (`#whereRow`, `#driveRow`) spans −65 to 278 px.
  - The "נגישות" and "עזרה" pills cover the brand name.
  - The app's own "גדול מאוד" text setting passes.
- **Evidence:** `qa_shots/a11y-320-text200.png`
- **Suspected cause:** A fixed min-width, or flex children without `min-width:0`, in the tune card. The header does not wrap.
- **Fix:** Add `min-width:0` and `flex-wrap:wrap` on the `.field` rows and the header. Let the header pills collapse to icons below about 360 px of available width.

### QA-016 · Minor · Long unbroken strings widen the whole page, and the family name has no length limit
- **Steps:**
  1. At 320 px, paste a full Google Maps URL (70 chars) into free search. (The FAQ tells users they can paste Maps links.)
  2. Separately, save a family name containing a 40-char URL.
  3. Separately, save a 5,000-char name.
- **Expected:** The text wraps, and the name is capped.
- **Actual:**
  - Search: page width 511 px. The count line `… תוצאות לחיפוש "https://…"` does not wrap.
  - 40-char name: 390 px.
  - 5,000-char name: accepted, page width 48,961 px, and the tab bar cannot be clicked.
- **Evidence:**
  - `qa_shots/flows-search-url-320.png`
  - `qa_shots/xss-long-name.png`
  - `qa_shots/flows-search-5000.png`
  - `probe_xss.js` / `probe_flows.js`
- **Suspected cause:**
  - `#famName` (l.828) has no `maxlength`. Other inputs have one.
  - There is no `overflow-wrap` on `#count`, `#greet`, `#who` or the card `h3`.
- **Fix:**
  - Add `maxlength="40"` on `#famName` and cut to 40 in the save handler.
  - Add `overflow-wrap:anywhere` on text containers that echo user input.

### QA-017 · Minor · A family named `__proto__` is silently lost on reload
- **Steps:**
  1. Run the first-run flow with the name `__proto__`.
  2. Save, then reload.
- **Expected:** The family is kept.
- **Actual:** `fo_profiles` is stored as `"{}"`. After reload the user is back at the family form.
- **Evidence:**
  - `qa_shots/xss-proto-name-after-reload.png`
  - `probe_xss.js` case 2
- **Suspected cause:** l.3537–3538 uses `key=name.toLowerCase()` and then `profiles[key]=base`. For `__proto__` this sets the prototype instead of an own property.
- **Fix:** Use a generated key (`"f_"+slug(name)` or `rid()`), or `profiles=Object.create(null)` plus an `Object.hasOwn` check.

### QA-018 · Minor (security, defence in depth) · Three place fields are written into HTML without escaping
- **Steps:**
  1. Set a place's `dogN`, `k` or `src` to `<i data-qa-inj>…"'><img src=x onerror=…>` (in memory, as a hostile data row would).
  2. Alternatively, apply the same through `ovApply()` / `fo_ov`.
  3. Render the card and open "פרטים".
- **Expected:** Text is escaped, as it is for the other 11 fields tested (`n` via `dn()`, `c`, `sub`, `hr`, `note`, `fd`, `accN`, `inpaX`, `op`, `io`, `web`).
- **Actual:**
  - Injected elements appear in `#pd-…` (`dogN`, `src`) and in `#results` (`k`, which breaks out of `style="--kc:var(--k-…)"`).
  - The CSP blocked script execution (`exec:false`).
  - The live override feed is currently protected server-side: `ovClean_` in `monitor.gs` strips `<>` and restricts `k` to an enum.
  - `fo_ov` from `localStorage` is applied unchecked at boot (l.2316).
- **Evidence:** `probe_xss.js` → `place field 'dogN'/'k'/'src' payload not injected` and `remote override (fo_ov) … :: 4` FAIL lines.
- **Suspected cause:**
  - l.3260 `dogTxt=… ${p.dogN}`
  - l.3262 `style="--kc:var(--k-${p.k})"`
  - l.3261 `href="${p.src}"`, `${p.cd}`, `${p.osrc}`
  - `ovApply` (l.2310) does not type-check.
- **Fix:**
  - `esc(p.dogN)`.
  - Allow only `p.k` values that exist in `KIND`.
  - `esc(safeUrl(p.src))` for `src` and `osrc`.
  - Run the same `ovClean` rules client-side in `ovApply`.

### QA-019 · Minor (privacy) · The app contacts the monitoring endpoint and writes to storage before the user consents
- **Steps:**
  1. Use a fresh profile.
  2. Open the app and do not touch anything for 7 s.
- **Expected:** No request leaves the device until "מאשרים וממשיכים". The policy says data is sent only with consent.
- **Actual:**
  - A GET to `script.google.com/macros/s/…/exec?op=ov&t=…` is made at about 1.5 s on the consent screen. It exposes IP, user agent and the time of the visit to the owner's Apps Script.
  - After "מחיקת כל המידע שלי" and the automatic reload, 7 keys are written again before any consent: `fo_usage`, `fo_dev`, `fo_resume`, `fo_a11y`, `fo_near_cats`, `fo_near_v2`, `fo_near_v3`.
  - No telemetry POST is sent without analytics consent.
  - With consent, payloads carry no name, no exact ages and only 0.05° location (matches the policy).
- **Evidence:**
  - `probe_privacy.js` → `first run: no external request before consent`
  - `after erase + reload, nothing is written before consent`
  - `qa_shots/privacy-after-erase.png`
- **Suspected cause:** `ovFetch` checks `monOn()` (endpoint configured), not consent (l.4021–4024). The storage writes happen at boot (l.2616–2617, l.2796, resume, a11y).
- **Fix:**
  - Gate `ovFetch` on `consent&&consent.terms`, or ship corrections inside `version.json` on the same origin.
  - Defer non-essential writes until consent, or mention device-local storage before consent in the policy.

### QA-020 · Minor (data) · "ביקרנו" records the visit on the planned outing date, which can be in the future
- **Steps:**
  1. Choose "שבת 12.12" on 2026-12-10.
  2. Open "פרטים" and tap "ביקרנו".
- **Expected:** The visit is dated today, or the user is asked.
- **Actual:** The visit is stored as `2026-12-12`. History, badges and "ביקרתם כאן 12.12" show a date that has not happened yet.
- **Evidence:** `probe_flows.js` → `{"chosen":"2026-12-12","today":"2026-12-10","visitDate":"2026-12-12"}`
- **Suspected cause:** l.3596 uses `date:F.date`.
- **Fix:** Use `date: F.date<=todayISO()?F.date:todayISO()`. The same applies to the duplicate check at l.3595.

### QA-021 · Minor · Colour coding repeats or disagrees: "שווקים" and "נקודת היציאה" share a colour in the map legend, and cards use a different colour than chips and map for four types
- **Steps:** Open map view (list → "מפה") in light and dark mode.
- **Expected:** Every legend colour is unique (owner rule). A place type has one colour everywhere.
- **Actual:**
  - Light: "שווקים" and "נקודת היציאה" are both `#c23b25`. Dark: both `#ff8f75` (`--t-market` == `--rust`).
  - Card icon colour vs chip/map colour:
    - Museum: card `--k-culture #8a2a6a`, chip/map `--t-museum #7a5a3a`
    - Playground: card `#4b8a22`, chip/map `#9a7a00`
    - Pick (קטיף): card `#127a6a`, chip/map `#d2457f`
    - Dog park: card `#4b8a22`, chip/map `#5f6b73`
- **Evidence:**
  - `qa_shots/integrity-map-legend-light.png`
  - `probe_integrity.js` (3 FAIL lines)
- **Suspected cause:**
  - Token values at l.246/698 (`--rust`, `--t-market`).
  - Legend at l.2544.
  - `card()` uses `--k-${p.k}` while chips and map use `--t-${ptype(p)}`.
- **Fix:**
  - Give the origin marker its own token, for example the brand teal with a white ring.
  - Use `--t-${ptype(p)}` for the card icon as well, or align the `--k`/`--t` values.

### QA-022 · Minor · Fractional child ages are accepted, and a 2.5-year-old is counted as "14+" in analytics
- **Steps:**
  1. In the family form, enter ages `2.5` and `1e1`.
  2. Save.
- **Expected:** Whole years only (the label says "בשנים"), or the value is rounded down.
- **Actual:**
  - `kids:[2.5,10]` is stored.
  - `kidBands([2.5])` returns `"14+"`, because 2.5 falls between the bands 0–2 and 3–5. With segment consent, this wrong band would be sent.
- **Evidence:**
  - `probe_flows.js` (`fractional / exponent kid ages…`)
  - `qa_shots/flows-kid-ages.png`
- **Suspected cause:**
  - Validation at l.3526 checks only the range.
  - `kidBands` (l.4148) uses inclusive integer bands.
- **Fix:**
  - Add `step="1"` and save `Math.floor(+v)`.
  - Define the bands as `a<3`, `a<6` and so on.

### QA-023 · Minor (data) · `dn()` shortens or merges names wrongly
- **Steps:** Compute `dn(p)` for all places in the default list (`probe_integrity.js` §7).
- **Expected:** Different places keep different display names, and no name is cut to a fragment.
- **Actual:**
  - "גני-עומר" is shown as "גני" (the city suffix "עומר" is stripped from inside a compound name).
  - "לייזר סיטי - LaserCity" and "לייזר סיטי - ראשון לציון" both appear as "לייזר סיטי" in ראשון לציון.
  - The same happens with "לייזר סטריט" in רעננה. These look like duplicate records shown twice.
- **Evidence:** `probe_integrity.js` → `dn(): … collapse` / `over-shortened`.
- **Suspected cause:** l.3234–3235: the city regex `\s*[-–,]\s*City$` also matches a hyphen with no spaces.
- **Fix:**
  - Require whitespace around the separator (`\s+[-–]\s+|,\s*`). Never strip when the result has 3 characters or fewer.
  - Merge the two laser-tag duplicates through `DUP_OF`.

### QA-024 · Minor (performance) · On a mid-range phone profile, first results take seconds, and one long task blocks the main thread for about 1 s
- **Steps:** Load with CDP CPU throttling ×4 and the "Fast 3G" profile (1.6 Mbps, 150 ms RTT).
- **Expected:**
  - First useful content in under 5 s.
  - No long task over 500 ms.
  - Interactions under 200 ms.
- **Actual:**
  - First contentful paint: 612 ms.
  - First results: 14.2 s. This was measured against the local server, which sends 2.46 MB uncompressed. GitHub Pages gzip would send about 0.70 MB (`gzip -c index.html | wc -c` = 697,086). That is about 3.5 s on this profile, an estimate that was not measured.
  - Long tasks: 4. The longest is 1,041 ms and total blocking time is 1,274 ms.
  - Interactions: chip 185 ms, date 230 ms, search 181 ms.
  - Unthrottled: results at 538 ms, longest task 279 ms, interactions 43–52 ms. DOM has 5,893 nodes and the heap is about 48 MB.
- **Evidence:** `probe_perf_offline.js` INFO lines.
- **Suspected cause:**
  - 10,378 places are parsed and decorated synchronously in the inline script and in `d-osm`, `d-stops`, `d-park` and `d-polys`.
  - `filtered()` runs several times per render (count hints at l.3301–3303 call it again with flags flipped).
- **Fix:**
  - Lazy-parse the OSM, stops, park and polygon blocks after first paint (`requestIdleCallback`).
  - Cache `filtered()` per render key.
  - Compute the "hidden by weather" and "hidden closed" counts in the same pass.

### QA-025 · Minor · No offline start even though installing to the home screen is promoted
- **Steps:**
  1. Load the app.
  2. Go offline and reload, or open the installed app without signal.
- **Expected:** The cached app opens. Place data is embedded, so most features could work.
- **Actual:**
  - Reload fails with `net::ERR_INTERNET_DISCONNECTED`. There is no service worker.
  - While still loaded, filters and the surprise keep working offline with no errors.
  - Missing fonts, icons, manifest, `version.json` or `places.json` (404) are all tolerated.
- **Evidence:**
  - `qa_shots/offline-reload.png`
  - `probe_perf_offline.js`
- **Suspected cause:** No `navigator.serviceWorker.register` anywhere.
- **Fix:** Add a small same-origin service worker (cache-first for `index.html`, fonts and icons, with a version key from `version.json`). The CSP already allows `'self'`.

### QA-026 · Minor (UX, a11y) · Once a navigation app is chosen, the only way to change it is a long-press
- **Steps:**
  1. Tap "ניווט" and choose Waze.
  2. Tap "ניווט" again.
- **Expected:** A visible way to switch apps (WCAG 2.5.1 spirit, and discoverability).
- **Actual:**
  - Waze opens directly. Switching apps requires a long-press (`contextmenu`); the only hint is a 2.6 s toast.
  - No setting or visible control exists to switch apps, other than erasing all data.
  - Not verified here: whether iOS Safari fires `contextmenu` on a long-press of a link (it shows its own link preview).
- **Evidence:** `probe_navapp.js` → `a visible control exists to change the navigation app … :: {"controls":0}`
- **Suspected cause:** l.3184–3197 (`navLinks`, the click handler that reuses `fo_navapp`, and the contextmenu handler).
- **Fix:** Add a "החלפת אפליקציה" link in the toast and a "אפליקציית ניווט" setting in the "נגישות ותצוגה" or "המשפחה" tab.

### QA-027 · Trivial (data) · English placeholder text shown inside hours
- **Steps:** Open "פרטים" for "בריכה: מרכז קנדה" or "מערת אליהו".
- **Expected:** Hebrew hours text.
- **Actual:** `…שבת 10:00–19:30, חג unknown "please` and `summer א׳–ה׳ 08:00–18:00, winter …`.
- **Evidence:** Data scan in `probe_dates.js` (`P.find(x=>x.n==="בריכה: מרכז קנדה").hr`).
- **Suspected cause:** OSM `opening_hours` conversion in the import tool.
- **Fix:** Map `summer`/`winter`/`PH` to "קיץ"/"חורף"/"חג". Drop `unknown` fragments in the importer.

## 3. Coverage

| Area | What was exercised | Result |
|---|---|---|
| First-run flow | Splash, consent without the box (error and focus), consent, empty form, kid count 9999/−3, fractional ages, location picker, save | QA-022. Otherwise PASS |
| Dates and time | 09:00 / 16:00 / 21:30 / 23:50→08:00, past stored date, quick days, calendar past-slot disabling, Friday, Shabbat, New York time zone, corrupt date | QA-004, 005, 006, 010, 011, 012, 002 |
| Corrupted storage | 17 `fo_*` keys × 7 primitive values (238 checks) plus 13 malformed inner structures | QA-001, QA-002. The other 15 keys are robust |
| Hostile inputs | Family name, free search (whitespace, 5k chars, regex metachars, emoji, SQL-like), group name, nickname, suggestion form, feedback, `#g=` / `#fam=` hashes, 14 place fields, `fo_ov` | QA-016, 017, 018. No script execution anywhere |
| Rapid clicks | 30× surprise, 5× favourite, 60× tab switch, 20× date, double "ביקרנו" | PASS |
| Reload persistence | Type chip, date, drive, cost, list/map view, theme, text size | PASS |
| Data integrity | Count line vs "הכול" chip vs type sums vs rendered + "remaining"; picks ⊂ list; age fit for the youngest (picks and top 10); type chip vs picks; surprise vs chip/search; Friday hiding in list, picks and surprise; map legend total vs list; dn() names | QA-003, 021, 023. Counts all agree (850/850/850) |
| Security and privacy | Requests before and after consent, telemetry payload contents, erase (localStorage, sessionStorage, cookies, IndexedDB, Cache Storage), secrets scan (no API keys; the only e-mail is the declared accessibility contact) | QA-018, 019 |
| Accessibility | Text contrast in light and dark (home, details, tune, all tabs, surprise and calendar sheets); target size at 320/390; accessible names, duplicate ids, img alt, lang/dir, tab/tabpanel roles, label-in-name; focus in, Tab/Shift+Tab trap, Escape and focus return for 6 sheets incl. `#surpSheet`; RTL arrow keys in the tab bar; 200% text at 320 | QA-007, 008, 009, 013, 014, 015. Contrast, names, ids, roles and RTL arrows PASS |
| Responsiveness | 320 / 390 / 768 / 1024 / 1440 in light and dark: overflow (excluding intentional horizontal scrollers), header overlap, footer vs fixed tab bar, surprise sheet fits, map view | All 50 checks PASS (`resp-*.png`) |
| Performance | Unthrottled and 4× CPU + Fast 3G: load, first results, long tasks, total blocking time, 4 interactions | QA-024 |
| Console | Errors and warnings during load and interactions (blocked-network errors excluded) | None |
| Offline and missing files | Offline after load, offline reload, 404 for fonts, icons, manifest, `version.json`, `places.json` | QA-025. Missing files tolerated |

**Not covered:**
- Real iOS/Android devices and real screen readers (NVDA, VoiceOver, TalkBack). The checks were DOM-level only.
- Live forecast, Google ratings, monitoring backend, family sync and matching, and Claude-hosted storage. These were unreachable from the sandbox.
- `admin.html` and `survey.html`.
- Group and poll flows beyond creating a group.
- Print styles.
- Firefox and WebKit engines.

**How to re-run:** `bash reviews/qa_probes/run_all.sh` (`QUICK=1` skips the 238 primitive storage cases). Each probe can also be run alone with `node reviews/qa_probes/<probe>.js`.
