# Fix log: Mabali ("מה בא לי?") 1.61.0 → 1.61.1, branch `impeccable-fixes`

- Fixer: autonomous fixer working from `reviews/QA_REPORT.md` (QA-001 to QA-027) and `reviews/UX_REPORT.md` (UX-001 to UX-027).
- Date: 2026-12-11. Nothing was pushed and `main` was not touched.
- Each fix has an automated test in `tests/`. Each test was run against the 1.61.0 code (`MABALI_DIR=/tmp/before`, a copy of the previous commit) and failed there, then passed after the fix.
- After every edit to the inline script, `python3 /home/claude/patches/csp.py` refreshed the CSP hash and `node --check` passed.
- Screenshots after the fixes are in `reviews/after_shots/`: 390x844 light and dark, and 320 px. Each set has home, full home, place sheet, surprise, card details, map, zero results and badges.

## Totals

| Status | QA | UX | All |
|---|---|---|---|
| Fixed | 25 | 23 | **48** |
| Partly | 1 (QA-024) | 4 (UX-004, UX-011, UX-012, UX-015) | **5** |
| Escalated | 1 (QA-025) | 0 (parts of UX-004 and UX-011 are escalated; see below) | **1** |
| Not fixed | 0 | 0 | **0** |

## Escalated to the owner

- **QA-025 (offline start / service worker).** Adding a service worker changes how the app updates itself. It also changes what "the latest version" means on every phone that has it installed. The brief names this as the owner's decision. If the owner approves, the suggested shape is a cache-first worker for `index.html`, fonts and icons, keyed by `version.json`.
- **UX-004, the restructuring part.** This means a 2-column "עוד 6 רעיונות להיום" grid, with the full list moved to a separate catalog view behind "לכל N המקומות". That changes what the home screen is, so it is the owner's call. The smaller parts were done (see the table).
- **UX-011, the merge part.** This means one first-run screen that combines the consent and the family form, with the family name moved to "המשפחה". The legal consent flow and the onboarding structure belong to the owner. The copy fix and the one-nudge rule were done.
- **Not taken up (offered as "moments", not findings):**
  - Moment B: a stamp passport with a shareable PNG. It is named in the brief as an owner decision.
  - Moment C: a partner poll with a `?p=` deep link. This is a new feature.
  - Badges did become blaze stamps (UX-019).
  - Moments A, D and E are covered in part by UX-005 (blaze reveal) and UX-001 (time-aware hours lines).

## Data question for the owner (not changed)

- "לייזר סיטי - LaserCity" (id 708) and "לייזר סיטי - ראשון לציון" (id 869) are about 350 m apart. They look like one place listed twice.
- "לייזר סטריט - Laser Street" (712) and "לייזר סטריט - רעננה" (862) are about 1.3 km apart.
- Merging places would mean inventing a data fact, so neither pair was merged. Instead, display names never collapse two places into one name (QA-023). If the owner confirms they are duplicates, add them to `DUP_OF`.

## Probe changes (both documented in the probe files with a `[fixer v1.61.1]` comment)

- `probe_integrity.js`: the "one colour per type" check used to compare the `--k-<kind>` token with the `--t-<type>` token. Two types share one kind, so it could never pass without repeating a colour. It now measures the colour that a rendered card actually uses (`--kc`) against the chip and map colour, which is what the finding describes.
- `probe_xss.js`: the "payload persisted as text" check expected the full 75-character payload to be stored as the family name. That conflicts with QA-016 (cap the name) and with the same probe's own "≤ 60 characters" check. It now expects the first 40 characters.

## Findings

Tests: `tests/<file>.js`. `_harness.js` is a shared helper and not a test.

### QA report

| ID | Sev | Status | Test | What was done / reason |
|---|---|---|---|---|
| QA-001 | Critical | fixed | storage_guard.js | Saved values are checked for shape on read (`isObj`, typed `fo_usage`, `fo_profiles`, `fo_consent`). A boot guard is registered first. It catches any start-up error, or a timeout, and replaces the splash with "לנסות שוב" / "איפוס נתוני המכשיר". `BOOT.ok` is set at the end of the script. |
| QA-002 | Major | fixed | storage_guard.js | `sanitizeStored()` runs `cleanProfile` rules on the stored family at boot. `cleanFilters()` whitelists every filter (enums, `drive`/`budget` clamps, ISO date, `types` array). Sort uses `Object.hasOwn`. |
| QA-003 | Major | fixed | surprise_hero.js | `currentList()` builds the on-screen list: search results or filters, then the type chips. The surprise draws from it. |
| QA-004 | Major | fixed | day_truth.js | After 19:00 every slot of today is past and the default moves to tomorrow morning, with a toast. Today's closed calendar date is disabled. For today, the hours line compares the time with the closing and last-entry time, e.g. "נסגר היום ב־16:00 · כבר לא מספיקים". |
| QA-005 | Major | fixed | hours_engine.js, day_truth.js | New hours engine (`hrParse`/`dayInfo`): it reads the chosen weekday's own segment, handles seasons, last entry, "X עד HH:MM" overrides and wrap-around ranges. Closed days say "בדרך כלל סגור ב…". |
| QA-006 | Major | fixed | hours_engine.js, day_truth.js | Closed days are derived from each place's own hours text when the schedule is complete, and merged into `cl` at load and after overrides (`deriveAllCl`). This happens at runtime rather than in a build step, because the importer is not part of this repository. `hours_engine.js` is the CI check. |
| QA-007 | Major | fixed | surprise_hero.js | "הפתיעו אותנו" calls `doSurprise()` directly. `opener()` ignores hidden elements, so focus returns to the visible button. |
| QA-008 | Major | fixed | dialogs_a11y.js | The Tab loop counts only focusable, enabled, visible controls without `tabindex=-1`, and recovers when focus is outside the loop. |
| QA-009 | Major | fixed | dialogs_a11y.js | `openIcs` focuses its title. As a safety net, `openSheet` moves focus to the dialog's h2 when its own code did not. |
| QA-010 | Minor | fixed | day_truth.js | `setOutingDate` drops a past slot. |
| QA-011 | Minor | fixed | day_truth.js | On `visibilitychange` and `focus`, a past date rolls to today with a toast. |
| QA-012 | Minor | fixed | day_truth.js | `todayISO`, the hour, `nextSlot` and the greeting use `Asia/Jerusalem` through `Intl`. |
| QA-013 | Minor | fixed | dialogs_a11y.js | `#main`, `#tabs` and `#foot` are `inert` while any sheet is open. A MutationObserver keeps this right whichever code hides a sheet. |
| QA-014 | Minor | fixed | reflow.js | Sliders, summaries, footer links, the forecast link, the beta close button and the hero title buttons are at least 44 px. |
| QA-015 | Minor | fixed | reflow.js | The header wraps. Below 420 px, or with larger text, the header tools are 44 px icons that keep their names. Grid tracks use `minmax(0,1fr)`, and labels and chips wrap. |
| QA-016 | Minor | fixed | storage_guard.js, privacy_data.js | `maxlength="40"` and a 40-character cut on save. `overflow-wrap:anywhere` on text that echoes input. |
| QA-017 | Minor | fixed | storage_guard.js | New families are keyed by `slug(name)`. Stored keys `__proto__`, `constructor` and `prototype` are renamed. |
| QA-018 | Minor | fixed | colours_xss.js | `dogN`, `cd`, `src` and `osrc` are escaped or `safeUrl`-checked. `ptype` and the kind icon accept known kinds only. `ovApply` cleans overrides with the same rules as `ovClean_` in monitor.gs. |
| QA-019 | Minor | fixed | privacy_data.js | `LS.set` keeps values in memory until consent and then writes them. `ovFetch` waits for consent. |
| QA-020 | Minor | fixed | privacy_data.js | `visitDay()`: a future outing date records today. |
| QA-021 | Minor | fixed | colours_xss.js | Cards use `--t-<type>`. The home marker (`--origin`) and clusters (`--cluster`) have their own colours and legend entries. Every legend colour is unique in light and dark. |
| QA-022 | Minor | fixed | storage_guard.js | Ages are saved as whole years (`step=1`, `Math.floor`). `kidBands` floors before banding. |
| QA-023 | Minor | fixed | privacy_data.js | Separators count only with spaces around them, so "גני-עומר" stays whole. Nothing is cut to 3 characters or fewer. When two places in one city would share a short name, both keep their full names. The duplicate merge is left to the owner (above). |
| QA-024 | Minor | partly | perf_cache.js | `filtered()` is cached per input set, day fit is memoised and hours lookups are cached. A repeated render takes about half the time. **Not fully fixed:** <ul><li>The first boot still has one long task of about 0.4–0.5 s unthrottled: parsing the embedded 10,000-place data and building the first render.</li><li>The probe's 4x-CPU / Fast 3G "first results < 5 s" still fails, because the local server sends 2.5 MB uncompressed. GitHub Pages gzip sends about 0.7 MB.</li><li>Lazy-loading the embedded OSM block would restructure data loading and was not attempted.</li></ul> |
| QA-025 | Minor | escalated | — | Service worker: owner decision (see above). |
| QA-026 | Minor | fixed | copy_nav.js | Once an app is saved, a visible "ניווט עם … · החלפת אפליקציה" link appears under the ideas. There is also an "אפליקציית ניווט" setting in "נגישות ותצוגה", and the toast points to the link. |
| QA-027 | Trivial | fixed | hours_engine.js, day_truth.js | `hrClean()` translates summer, winter and PH, and drops `unknown "please…"`, `"show hours"` and `"by appointment"` fragments. It runs at load, because the importer is not in this repository. |

### UX report

| ID | Sev | Status | Test | What was done / reason |
|---|---|---|---|---|
| UX-001 | Critical | fixed | day_truth.js, hours_engine.js | Hours come from the chosen day's segment, with the last entry. `dayFit()` keeps places that close before the slot, or with less than 90 minutes left, out of the hero and the surprise, and shows them in amber. On Friday at 14:30 and 13:30, שמורת אפק is no longer offered. |
| UX-002 | Major | fixed | day_truth.js | Three statuses: verified ("פתוח … · ו׳ 8:00–15:00"), dependent or unknown ("לפי שעות הקניון · כדאי לבדוק", neutral), and closed. On Saturday, and on Friday from midday, the line adds "בשישי ובשבת השעות משתנות". Verified places rank first in the hero, the surprise and the list. |
| UX-003 | Major | fixed | surprise_hero.js | One `bestSort` order for the list and the hero, with the weather advice weighed in. The hero shows one place per type. The list never has three of one type in a row. A hero note gives the weather reason, with "דווקא בחוץ". VR, escape rooms, laser tag, paintball and karting rank as unsuitable for a youngest child under 6, with "כדאי לבדוק מאיזה גיל מותר להיכנס". |
| UX-004 | Major | partly | home_misc.js | The list opens with 12 cards. The card's "ניווט" is outlined. "+ רוצים לבקר" moved into the details. The questionnaire banner moved below the results. **Escalated part:** the 6-idea grid and the separate catalog view (above). |
| UX-005 | Major | fixed | surprise_hero.js | The pool fits the day and slot, puts verified hours first, and skips outdoor water from November to March unless the live forecast is 24° or more. A trail-blaze reveal paints three stripes ("מסמנים לכם שביל…"), with a plain view for reduced motion or "עצירת אנימציות". With zero results, a sheet offers "כן, הפתיעו אותנו" (no filters) or "חזרה לסינון". |
| UX-006 | Major | fixed | colours_xss.js | House marker in ink with a ring. Clusters are a neutral warm grey with a legend entry. A unique-colour check runs in the test (light and dark). |
| UX-007 | Major | fixed | reflow.js | Same fixes as QA-015, plus card rows that wrap. At 320 px with "גדול מאוד", at 320 px with 200% text, and at 195 px: no sideways scroll, and the name is never covered. |
| UX-008 | Major | fixed | home_misc.js | `relaxOptions()` counts the results with each filter removed and offers the top 3, e.g. "גם מקומות בתשלום (+8)", in the list and the hero. If no single filter is enough, it offers one combined widening. Plus "איפוס כל הסינונים". |
| UX-009 | Major | fixed | surprise_hero.js | The whole hero card opens a details sheet (`#placeSheet`) with the hours for the day, the family price, facts and all actions. A "שליחה בוואטסאפ" button builds "מה דעתכם על {שם} {יום}? {עיר} · {זמן} … · {מחיר}". |
| UX-010 | Major | fixed | copy_nav.js | No "Claude", "API" or "בקרוב" in the standalone copy. The online-backup button, snapshots and the family-matching card are hidden without a backend. The devices card suggests a backup file. The fun-day and questionnaire promises were removed. |
| UX-011 | Major | partly | copy_nav.js | The consent copy no longer promises three questions. At most one nudge per visit: the questionnaire appears only on a second visit or after a navigation app has been used, and never next to the tour offer. **Escalated part:** merging consent and family into one screen (above). |
| UX-012 | Major | partly | copy_nav.js | <ul><li>The summary follows the mode, and a mode chip leads the filter bar.</li><li>A Friday-afternoon or Shabbat banner appears for transit.</li><li>The nav sheet shows Moovit and "Google Maps (תחבורה ציבורית)" and hides Waze.</li></ul> **Not done:** shortening the transit explanation paragraph behind "איך מחושב?", and a 3-way segmented control at the top of a sheet. The chip opens the existing mode control instead. |
| UX-013 | Minor | fixed | home_misc.js | Row 1, outlined buttons: שיתוף, + ליום כיף, ביקרנו, רוצים לבקר. Row 2, quiet links: מפה, דירוג, אתר, הוספה ליומן (line calendar icon), להציע לקבוצה. A small footer holds דיווח על טעות and להסתיר. |
| UX-014 | Minor | fixed | home_misc.js | A summary error sits above "שמירה". The dog error marks and focuses the whole yes/no group. The chosen home shows as a filled "נבחר: … ✓" chip. |
| UX-015 | Minor | partly | home_misc.js | Age chips (מתחת לשנה, 1 to 11, 12+) add a child with one tap. **Not done:** removing the count field. It stays as "או מספר ילדים" for keyboard users and existing flows. |
| UX-016 | Minor | fixed | copy_nav.js | Step 1 now reads "בכמה צעדים קצרים נראה איך מגיעים מרעיון ליציאה." The end toast points to "עזרה". |
| UX-017 | Minor | fixed | day_truth.js | "היום (שישי)" and "מחר (שבת)" sit on one scrollable row with a fade edge. The calendar chip is icon-only, named "תאריך אחר". |
| UX-018 | Minor | fixed | home_misc.js | No repeated weekday. The total equals the times shown. The time field is LTR. An outdoor water stop in winter defaults to 1 hour. The browser decides whether a native time input is 24-hour. |
| UX-019 | Minor | fixed | home_misc.js | The eight badges are trail-blaze stamps, each in a different type colour, filling with progress. The copy reads "עוד N … והחותמת שלכם". The passport (Moment B) is escalated. |
| UX-020 | Minor | fixed | home_misc.js | Adds `og:description`, `og:locale he_IL`, `og:type`, `og:url`, a 1200x630 `og:image` (`icons/og-1200x630.png`) with alt text, and `twitter:card`. |
| UX-021 | Minor | fixed | reflow.js | The admin link shows only when `fo_admin` is set. `admin.js` sets it on a successful login. |
| UX-022 | Minor | fixed | reflow.js | At 1024 px and wider, the tab bar moves into the header as a pill bar. |
| UX-023 | Polish | fixed | day_truth.js | `closedHint()` and `wxHint()` give "מקום אחד סגור בשבת ומוסתר." and the plural form. |
| UX-024 | Polish | fixed | home_misc.js | The splash arrowhead is visible from the start, and the road draws in 0.45 s. |
| UX-025 | Polish | fixed | colours_xss.js | Area fills are a light tint over neutral land, muted further in dark mode. Labels avoid clusters. The area legend sits behind "שכבות במפה". |
| UX-026 | Polish | fixed | home_misc.js | Questionnaire type chips show the type colour dot. Distances under 0.5 km read "ממש ליד הבית". |
| UX-027 | Polish | fixed | day_truth.js | The pill reads "בדרך כלל 16° בדצמבר · התחזית לא זמינה כרגע", with a muted cloud icon. |

## Final results (2026-12-11, version 1.61.1, commit after 4f9f1fa)

**Tests: `node tests/<file>.js` for every file. 13 files, 236 checks, 0 failed.**

| Test file | Result |
|---|---|
| cache_guard.js | 16 ok |
| colours_xss.js | 15 ok |
| copy_nav.js | 14 ok |
| day_truth.js | 24 ok |
| dialogs_a11y.js | 9 ok |
| home_misc.js | 21 ok |
| hours_engine.js | 19 ok |
| perf_cache.js | 4 ok |
| privacy_data.js | 8 ok |
| reflow.js | 12 ok |
| storage_guard.js | 60 ok |
| surprise_hero.js | 20 ok |
| weekday.js | 14 ok |

**Probes: `bash reviews/qa_probes/run_all.sh`, full mode with all 238 primitive storage cases. 9 of 10 probes pass. Only `probe_perf_offline` fails.**

| Probe | Before (QA report) | After |
|---|---|---|
| probe_storage | 14 + 10 FAIL | ALL PASS |
| probe_dates | FAIL (cases 1, 2, 4, 5, 6, 7, 8) | ALL PASS |
| probe_integrity | 5 FAIL | ALL PASS |
| probe_xss | 6 FAIL | ALL PASS |
| probe_privacy | 2 FAIL | ALL PASS |
| probe_a11y | 14 FAIL | ALL PASS |
| probe_responsive | ALL PASS | ALL PASS |
| probe_flows | 3 FAIL | ALL PASS |
| probe_navapp | 1 FAIL | ALL PASS |
| probe_perf_offline | 5 FAIL | 5 FAIL (see below) |

The five `probe_perf_offline` failures, after the fixes:

- **Unthrottled:** results appear in 1.06 s. The longest task is 598 ms; the target is under 500.
- **4x CPU + Fast 3G (local server, 2.5 MB uncompressed):**
  - First results take 15.9 s.
  - The longest task is 2.2 s.
  - Interactions take 178–359 ms.
- **Offline reload:** fails, because there is no service worker.

These are the QA-024 "partly" and QA-025 "escalated" items above. The 3G time is dominated by transfer. GitHub Pages would send about 0.7 MB gzipped, which was estimated and not measured here.
