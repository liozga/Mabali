# UX report: "מה בא לי?" v1.61.0 (branch impeccable-fixes)

Reviewer role: senior product designer / UX researcher. Read-only review, no app files edited.
Date: 2026-12-10 (sandbox). Server: http://127.0.0.1:8765/index.html. Playwright 1.63 (chromium), locale he-IL, timezone Asia/Jerusalem. Every non-local request was blocked, so the forecast, Google Maps and the monitor were offline. All weather notes below refer to the offline "seasonal average" mode.
Clock was frozen per journey with `page.clock.install`:
- Persona 1: Saturday 12.12.2026 08:00, saved family state (kids aged 2 and 5, dog, Kiryat Yam).
- Persona 2: Friday 11.12.2026 13:30, fresh context (first run).
- Persona 3: Friday 11.12.2026 14:30, saved family switched to public transport.
- Stress journey: Saturday 08:00, with the "גדול מאוד" text size + 200% zoom and 320 px, plus 7 filters stacked to zero results.

Viewports: 390x844 and 320x640 (phone), 195x422 at DPR 4 (a 390 phone at 200% zoom), 768x1024 (tablet), 1440x900 (desktop). Light and dark.
Screenshots: `/home/claude/mabali/reviews/ux_shots/` (86 files). Each path below is relative to that folder.

The owner chose a warm, playful tone and the Israel Trail blaze identity. All recommendations build on both.

---

## 1. Executive top 5

1. **The #1 pick sends a family to a closed gate (Critical, UX-001).** On Friday at 14:30, with the slot set to "אחה״צ (15–19)", the hero's first card is שמורת אפק. It says "פתוח היום" and shows the Sunday–Thursday hours. The data says Friday is 8:00–15:00 and entry closes an hour earlier. This breaks the core promise in PRODUCT.md: "what fits on this day".
2. **"פתוח היום" is shown for places whose hours are unknown (Major, UX-002).** Examples are "לפי שעות הספרייה העירונית" and "לפי שעות הקניון". This happens on Saturday morning and on Friday afternoon. The persona without a car gets a municipal library as its #1 hero pick on Friday 15–19.
3. **The home screen recommends three different things at once (Major, UX-003, UX-004).** The hero shows the nearest outdoor places. The tuning panel says "המלצה: בפנים". The "מומלץ עבורכם" list opens with 20 indoor playgrounds in a row, including two VR arcades, for a family whose youngest is 2. Below that is a catalog of 849 places that starts 2.2 screens down, with 15 controls per card. PRODUCT.md principle 2 says "fewer, better" and "a decision". The screen delivers neither.
4. **The first run is legal-first and nudge-heavy (Major, UX-011).** A parent arriving from WhatsApp gets this sequence: a consent wall, then a form, then a home screen with two stacked prompts ("פעם ראשונה כאן? סיור של דקה" and "שש שאלות קצרות…"). The link has no og:image or og:description, so the WhatsApp preview is bare (UX-020). The first idea only appears after about 8 taps.
5. **Large text breaks the layout, which risks IS 5568 (Major, UX-007).** At 320 px with "גדול מאוד", card content spills past the card edge: the time chip, "ניווט" and "פרטים" are cut off. The app name is hidden behind the header buttons, even at normal size on 320 px. At 200% zoom the page scrolls sideways (scrollWidth 247 in a 195 px viewport).

**Counts: 1 Critical, 11 Major, 9 Minor, 6 Polish (27 findings).**

---

## 2. Scorecard (1–10)

| Area | Score | One-line reason |
|---|---|---|
| First run | 5 | Splash is calm and the consent error is clear. But it is legal-first, a separate form follows, and two nudges stack on arrival. No WhatsApp preview image. |
| Home / picks | 6 | Beautiful hero with a greeting, date chips and generated landscapes. Wrong-day hours on #1. The cards are dead ends: only "ניווט". |
| Results & cards | 4 | 849 items, the same type repeated, VR shown for a 2-year-old, "פתוח היום" when hours are unknown, 15 controls per card. |
| Filters | 6 | The summary chips with "איפוס" are excellent. Zero results is a dead end. Mode (car/transit) is buried. |
| Surprise | 5 | The sheet and copy are nice ("יוצאים לשם!"). It suggests an outdoor pool on a December morning, the reveal has no moment, and with zero results it is only a toast. |
| Map | 5 | Clusters and the legend toggle work. A colour is repeated in the legend. The cluster colour reuses the parks green. Municipal polygons dominate, especially in dark mode. |
| Fun day | 7 | Strong timeline with drive legs, a lunch hint and reorder. Small data glitches (duplicate weekday, duration maths). |
| Groups / family | 5 | Clear privacy statement. A dead "בקרוב" toggle. "Claude" appears in user copy. The badges are 8 identical padlocks. |
| Accessibility | 5 | A rich accessibility menu (size, contrast, theme, links, readable font, spacing, motion, focus, greyscale). Reflow fails at 320/XL and 200%. |
| Visual identity | 8 | The blaze kind icons, per-type colours, sun-and-hills SVGs and teal/sun palette feel warm and coherent in light and dark. |
| Copy | 6 | Consistent gender-neutral plural and a warm greeting. Some walls of text, internal jargon ("Claude", "API"), and a few wrong promises (tour, devices). |

---

## 3. Findings

Severity scale:
- **Critical:** breaks the core promise or misleads into a wasted trip.
- **Major:** a significant barrier or trust loss for a main persona.
- **Minor:** friction.
- **Polish:** craft.

Effort scale: S is under half a day, M is 1–2 days, L is 3 days or more.

---

### UX-001: The hero #1 shows today as open with another day's hours, even after closing (Critical)

- **Journey step:** Persona 3 (and persona 2 at 13:30), Friday. The home screen hero, card 1.
- **Seen:** On Friday 14:30 the slot chip reads "היום · אחה״צ" (15–19). The first hero card is "שמורת אפק · הכי קרוב שעוד לא ביקרתם · פתוח היום · שעון חורף: א׳–ה׳ ושבת 8:00–16:00".
  - The `places.json` record (id 52) actually reads "…ו׳ וערבי חג 8:00–15:00 … הכניסה נסגרת שעה לפני".
  - The card cuts the hours string after its first clause, so a Friday user sees Sunday–Thursday and Saturday hours.
  - The same card is #1 at 13:30 on Friday, when entry closes at 14:00.
- **Why it matters:** This breaks Nielsen #1 (visibility of system status) and the product's first principle ("The day comes first"). A family that drives there finds the gate closed. That is the most expensive error this app can cause, and it lands on the most trusted slot, hero #1.
- **Redesign:**
  1. Parse multi-clause hours and show only the clause for the selected weekday. Example: "שישי 8:00–15:00 · כניסה אחרונה 14:00".
  2. Rank against the selected slot. If the place closes before the slot starts, or less than 90 minutes remain, exclude it from the hero and from Surprise.
  3. In the list, show an amber status instead of "פתוח היום": "נסגר היום ב־15:00 · כבר לא מספיקים" or "נסגר בעוד שעה וחצי".
  4. Unit test: Friday 14:30 / afternoon slot must not return id 52 in the hero.
- **Effort:** M
- **Screenshots:** `p3-01-fri-1430-home.png`, `p3-01b-afek-friday-1430-crop.png`, `p2-08-after-save.png`

### UX-002: "פתוח היום" is asserted when the hours are unknown (Major)

- **Journey step:** Persona 1, Saturday 08:00. List cards 1–3. Persona 3, Friday 15–19. Hero card 1 after switching to transit.
- **Seen:**
  - פעלטון קריון: "פתוח היום · לפי שעות הקניון".
  - ספריה ומשחקיה מוצקין and ספריה ומשחקיה קריית ביאליק: "פתוח היום · לפי שעות הספרייה העירונית". This was on Saturday, and these are the first three "מומלץ עבורכם" results.
  - In transit mode on Friday afternoon, hero #1 is "ספריה קרית ים · פתוח היום · לפי שעות הספרייה העירונית".
  - The data only has `"hr": "לפי שעות …"`, so the app cannot know any of this. Other places in the same list honestly say "שעות היום: כדאי לבדוק לפני היציאה".
- **Why it matters:** This is about trust and match with the real world. A green-light word on an unverified fact teaches users that "פתוח היום" means nothing, which also devalues the correct cases.
- **Redesign:** Use three statuses, with fixed copy:
  - "פתוח היום · 9:00–17:00": verified hours for this weekday.
  - "לפי שעות הקניון · כדאי לבדוק": dependent or unknown hours. Neutral grey, no check mark.
  - "סגור היום": hidden by default, using the existing "הצגה" link.
  - On Friday after 13:00 and on Saturday, add to dependent-hours cards: "בשישי ובשבת השעות משתנות · כדאי לבדוק".
  - In the hero and Surprise, rank verified-open places above "כדאי לבדוק".
- **Effort:** S
- **Screenshots:** `p1-01-sat-0800-home.png`, `p2-08-after-save-full.png`, `p3-05-home-transit.png`

### UX-003: The same screen gives three conflicting recommendations (Major)

- **Journey step:** Persona 1, Saturday 08:00. Hero, then "התאמת החיפוש", then the list.
- **Seen:**
  - The hero shows 3 outdoor places (reserve, park, promenade), all "5 דק׳".
  - The tuning panel says "המלצה: בפנים — בחודש הזה יורד גשם בכ־35% מהימים".
  - The "מומלץ עבורכם" list shows 20 indoor play centres in a row. Places 9 and 11 are "ויראליטי - מציאות מדומה" and "וירטואלנד - מתחם מציאות מדומה", for kids aged 2 and 5. The VR records have no age data.
- **Why it matters:** This breaks consistency (Nielsen #4) and creates decision paralysis. A parent can't tell which voice to trust. The "fit for youngest child" change does not cover records with no age data.
- **Redesign:**
  1. Use one ranking engine. The hero shows the top 3 of the same "מומלץ" list, with a diversity rule (at most 1 per type in the hero, at most 2 in a row in the list).
  2. Give each hero card a one-line reason chip, for example "בפנים · מתאים מגיל 2", "חינם · 5 דק׳ מהבית" or "עוד לא הייתם".
  3. When the weather model recommends indoors, the hero headline says so: "נראה שיהיה גשום. 3 רעיונות בפנים:". Add a text button "דווקא בחוץ".
  4. Records in kinds known to have age limits (VR, escape rooms, trampolines) with no age data: hide them when the youngest child is under 6, or tag them "בדרך כלל מגיל 6".
- **Effort:** M
- **Screenshots:** `p1-01-sat-0800-home.png`, `p2-09-list-monotone-vr.png`, `p3-02-tune-open.png`

### UX-004: The home screen is a catalog, not a decision (Major)

- **Journey step:** Persona 1 and 2, scrolling past the hero.
- **Seen:**
  - "849 מקומות מתאימים". The first list card starts 1,864 px down (2.2 screens on 390x844).
  - Before it come the tour link, the questionnaire banner, the "התאמת החיפוש" card, a filter bar, 11 type chips, a sort select and a search field.
  - Each card has 15 controls (8 behind "פרטים"). The page has 166 visible interactive elements.
  - Every card has a full-width dark "ניווט" button, so 20 primary buttons compete in one scroll.
- **Why it matters:** This contradicts PRODUCT.md principle 2 ("Fewer, better options… the goal is a decision"). Hick's law: the more equal-weight options, the slower the choice.
- **Redesign:**
  1. Below the hero, show "עוד 6 רעיונות להיום" as a 2-column grid of slim tiles: blaze icon, name, "5 דק׳ · חינם", status line. Tapping a tile opens the details sheet (see UX-009).
  2. Under the grid, a secondary button opens the catalog view: "לכל 849 המקומות".
  3. The catalog view keeps the chips, types, sort and search, in that order.
  4. List cards get one outlined "ניווט" button plus an overflow "עוד" button. "+ רוצים לבקר" moves into details.
  5. Move the questionnaire banner below the 6 ideas. It should not sit between the hero and the results.
- **Effort:** L
- **Screenshots:** `p2-08-after-save-full.png`, `p2-09-list-monotone-vr.png`, `p1-10-full.png`

### UX-005: Surprise ignores season and slot, and the reveal has no moment (Major)

- **Journey step:** Persona 1, Saturday 08:00. "הפתיעו אותנו". Desktop repeat.
- **Seen:**
  - The first surprise was "בריכת מצובה · בריכה · 40 דק׳ · שעות היום: כדאי לבדוק". This is an outdoor pool (`io: out`) on a December morning, with a seasonal average of 16°.
  - The 0.4 s and 2.4 s screenshots are identical: the sheet simply appears.
  - With zero results, the button only shows a toast: "אין אפשרויות בסינון הנוכחי".
- **Why it matters:** Surprise is the playful heart of a "warmer and playful" product. A bad first surprise teaches users not to press it again, and an instant reveal wastes the fun.
- **Redesign:**
  1. Surprise pool = the ranked list after the open-now and slot rules, minus outdoor water November–March (unless a live forecast says 24° or more), minus "כדאי לבדוק" when verified options exist.
  2. Add a reveal moment (see Moment A).
  3. With zero results, show a sheet instead of a toast: "אין הפתעה שמתאימה לכל הסינונים. להפתיע אתכם בלי הסינונים?" Buttons: "כן, הפתיעו אותנו" and "חזרה לסינון".
- **Effort:** M
- **Screenshots:** `p1-03-surprise-0.4s.png`, `p1-04-surprise-reveal.png`, `desktop-04-surprise.png`, `s-10-zero-surprise.png`

### UX-006: The map repeats a colour in its legend and reuses a type colour for clusters (Major: owner rule)

- **Journey step:** Persona 1, "מפה" toggle, light and dark.
- **Seen:**
  - The legend dot for "שווקים" is rgb(194,59,37), and the dot for "נקודת היציאה" is the same rgb(194,59,37). In dark mode both are salmon.
  - Cluster bubbles are drawn in brand teal (if any curated place is inside) or in `--k-park` green (OSM-only). That green is identical to the "פארקים וגינות" legend dot, and clusters have no legend entry.
- **Why it matters:** The owner's stated rule is that a colour must never repeat in a chart or legend ("זה נורא מבלבל"). Users read a green bubble as "parks".
- **Redesign:**
  - Origin becomes a house-shaped pin in ink (#1E2B28 light / #F3EFE4 dark) with a white ring. Legend copy: "הבית / נקודת היציאה". No category colour.
  - Clusters become a neutral ink-grey disc with a white number, optionally with a thin ring split by type share. Legend copy: "כמה מקומות קרובים (לחיצה מקרבת)".
  - Add an automated check that all legend swatches are unique.
- **Effort:** S
- **Screenshots:** `p1-08-map.png`, `d-04-dark-map.png`

### UX-007: Reflow fails with large text and zoom; the brand is clipped at 320 px (Major, IS 5568)

- **Journey step:** Stress journey. Accessibility menu → "גדול מאוד", at 320x640 and at 195 px (200% zoom).
- **Seen:**
  - At 320 + XL, list cards overflow their own left edge (measured −11 px). The "5 דק׳" chip, the "ניווט" pill and "פרטים" are cut.
  - The header "נגישות" pill covers the app name ("מה ב…"). The app name is also clipped at 320 px with normal text on the first consent screen.
  - At 195 px the document is 247 px wide, so it scrolls sideways. The "עזרה" button and the hero headline are off-screen.
  - Positive: the accessibility sheet's "סגירה" button stayed reachable, and Escape closes the sheet.
- **Why it matters:** WCAG 1.4.4 and 1.4.10 (IS 5568 basis) and PRODUCT.md principle 4. Large-text users are exactly the ones who cannot recover from clipped controls.
- **Redesign:**
  - Below 360 px, or when the text size is not "רגיל", the header tools become 44x44 icon-only buttons with visible tooltips via `aria-label` ("נגישות", "עזרה"). The app name gets `min-width:0; flex:1` and wraps to 2 lines if needed.
  - Card header: `flex-wrap:wrap`, with the time chip on its own row. All flex children get `min-width:0` and `overflow-wrap:anywhere`. The action row stacks vertically below 360 px.
  - Add a regression screenshot test at 320 + XL and at 195 px.
- **Effort:** M
- **Screenshots:** `s-320-03-home-xl.png`, `s-320-05-card-xl.png`, `s-z200-03-home-xl.png`, `p2-320-01-consent.png`

### UX-008: Zero results is a dead end (Major)

- **Journey step:** Stress journey with 7 filters: 15 min, "כניסה חינם", "בפנים", "הכלב מצטרף", "חצי יום ומעלה", "רק מבנים סגורים", type "קטיף".
- **Seen:**
  - The list says "אין מקומות שמתאימים לכל הסינונים. נסו להאריך את זמן הנסיעה, להגדיל את התקציב או לבחור 'לא משנה'."
  - The hero says "פתחו את 'התאמת החיפוש' והרחיבו…" with no button.
  - The type chips collapse to "הכול 0". The "איפוס" chip exists but is far from the message.
- **Why it matters:** This breaks Nielsen #9 (help users recover). Generic advice makes the user do the search for the blocker themselves.
- **Redesign:** Compute the count with each filter removed and show the top 3 as one-tap buttons, in both the hero and the list:
  - Title: "עוד אין מקום שמתאים לכל הסינונים. מה הכי מגביל:"
  - Buttons: "להאריך ל־30 דק׳ נסיעה (+12)", "גם מקומות בתשלום (+8)", "גם בחוץ (+5)".
  - Link: "איפוס כל הסינונים".
- **Effort:** M
- **Screenshots:** `s-06-many-filters-result.png`, `s-08-zero-results.png`, `s-09-zero-results-hero.png`

### UX-009: Hero cards are dead ends: you can navigate, but not decide or share (Major)

- **Journey step:** Persona 1, tapping the hero card title or body.
- **Seen:** Nothing happens (scroll stays at 0). The only action on a hero card is "ניווט". There is no details view, no share, no "+ רוצים לבקר", and no "why this".
- **Why it matters:** Families decide together. The step between "idea" and "go" is "let me check" or "send it to my partner", and the hero offers neither. That forces the user down into the catalog.
- **Redesign:**
  - The whole card is tappable and opens a bottom sheet with: today's hours line, price for this family, the reason chip, dog/stroller/shelter lines, and actions. Primary: "ניווט". Secondary: "שליחה בוואטסאפ", "+ רוצים לבקר".
  - Add a small icon button next to "ניווט" on the card (`aria-label` "שליחה בוואטסאפ").
  - Share text: "מה דעתכם על {שם} היום? {עיר} · {זמן} מהבית · {מחיר}. {קישור}"
- **Effort:** M
- **Screenshots:** `p1-01-sat-0800-home.png`, `p1-11-hero-title-tap.png`

### UX-010: User-facing copy mentions "Claude" and promises features that don't exist (Major)

- **Journey step:** Persona 2 exploring the "המשפחה", "מידע", "יום כיף" and "קבוצות" tabs.
- **Seen:**
  - "חיבור כמה מכשירים לאותה משפחה עובד כרגע רק בתוך Claude".
  - "גיבוי אונליין אוטומטי פועל כשהאפליקציה נפתחת דרך Claude עם משתמש מחובר", next to an active "גיבוי אונליין עכשיו" button.
  - Fun day: "התוכנית נשמרת למשפחה ומגיעה לכל המכשירים המחוברים".
  - Groups: a "בקרוב" switch and "עוד לא זמין בגרסה הזו".
  - Questionnaire: "ומשמש להתאמה בין משפחות".
  - Delete text: "ומפתחות ה־API".
- **Why it matters:** A WhatsApp-group parent doesn't know what Claude or an API is. Promises the app can't keep erode trust in the parts that do work. This also breaks the match between system and real world.
- **Redesign:**
  - Remove every "Claude" and "API" string from the standalone build.
  - Devices card: "רוצים את המשפחה גם בטלפון השני? שומרים קובץ גיבוי ופותחים אותו שם."
  - Hide "גיבוי אונליין עכשיו" and "נקודות שחזור אונליין" when no backend is available.
  - Fun day intro: "בוחרים כמה מקומות, ואנחנו מסדרים את הסדר הקצר ביותר, לוח זמנים וניווט מתחנה לתחנה."
  - Remove the "מפגשים עם משפחות קרובות" card until it ships.
  - Remove "ומשמש להתאמה בין משפחות".
- **Effort:** S
- **Screenshots:** `p1-07-tab-fam-full.png`, `p1-07-tab-grp.png`, `p1-07-tab-day.png`

### UX-011: First run is legal-first, a separate form follows, then stacked nudges (Major)

- **Journey step:** Persona 2. Splash → consent → family form → home.
- **Seen:**
  - The first real screen is "לפני שמתחילים": 2 checkboxes and 60+ words, with the promise "שלוש שאלות קצרות".
  - The next screen is a form: name, home (2 search modes plus "עוד דרכים"), kids count with one age field per child, dog, an optional details expander, and "שמירה".
  - Home then shows both "פעם ראשונה כאן? סיור של דקה" and "רוצים הצעות מדויקות יותר? שש שאלות קצרות".
  - Minimum to the first idea: about 8 taps plus typing.
- **Why it matters:** Time-to-value. The persona came from a WhatsApp link "to see what this is". Each extra screen before value costs completions. Three onboarding asks (consent, form, questionnaire) plus a tour is prompt fatigue.
- **Redesign:**
  1. Merge consent and family into one screen. Title: "מה בא לכם היום?". Fields:
     - "מאיפה יוצאים?" (search plus "המיקום שלי").
     - "גילאי הילדים": an age-chip picker (0–12) that adds a chip per child, with no separate count field.
     - "יש כלב?"
     - Then the mandatory consent checkbox: "מסכימים למדיניות הפרטיות ולשמירת הפרטים במכשיר".
     - The optional analytics checkbox goes behind "עוד אפשרויות".
     - Single CTA: "מראים לנו רעיונות".
     - The family name moves to the "המשפחה" tab.
  2. Show at most one nudge per visit. The questionnaire appears only after the first "ניווט" or on the second visit. The tour link stays in "עזרה".
  3. Fix the consent claim to match the real form, or remove the count.
- **Effort:** M
- **Screenshots:** `p2-01-splash-0.8s.png`, `p2-02-first-screen.png`, `p2-04-after-consent-full.png`, `p2-08-after-save-full.png`, `p2-320-01-consent.png`

### UX-012: Public-transport journey: wrong nav apps, Friday afternoon unflagged, mode buried (Major)

- **Journey step:** Persona 3, Friday 14:30. "התאמת החיפוש" → "בתחבורה ציבורית" → "הצגת התוצאות" → "ניווט".
- **Seen:**
  - The mode switch lives inside the collapsed "התאמת החיפוש" card, under "היציאה הזו".
  - After switching, the chips correctly read "עד 45 דק׳ בתח״צ", but the summary line still says "עד 45 דקות נסיעה".
  - The nav sheet offers "Google Maps" and "Waze". Waze is driving-only, and there is no Moovit.
  - The Friday caveat sits inside a ~70-word paragraph. The count line says "בשבת יש מעט תחבורה ציבורית" on a Friday. Card times ("~25 דק׳ בתחבורה ציבורית") are not adjusted for Friday afternoon.
  - Positive: the hero changed to walkable places ("~5 דק׳ הליכה"), which is lovely.
- **Why it matters:** Match with the real world. A no-car family on a Friday afternoon is the case where wrong transit assumptions strand people.
- **Redesign:**
  - Add a first chip in the filter bar, "איך מגיעים", with car/bus/walk line icons. Tapping it opens a 3-way segmented control at the top of the sheet.
  - Summary text follows the mode: "מקריית ים, היום, עד 45 דק׳ בתחבורה ציבורית".
  - In transit mode the nav sheet shows "Moovit" and "Google Maps (תחבורה ציבורית)", and hides Waze.
  - On Friday afternoon and on Saturday, show a top banner: "ערב שבת: התחבורה הציבורית מצטמצמת אחר הצהריים. כדאי לבדוק גם את הדרך חזרה." Shorten the explanation paragraph to 2 lines with a "איך מחושב?" disclosure.
- **Effort:** M
- **Screenshots:** `p3-02-tune-open.png`, `p3-03-transit-selected.png`, `p3-05-home-transit.png`, `p3-06-transit-nav-tap.png`

### UX-013: The details panel has 9 equal-weight actions; "הוספה ליומן" looks primary (Minor)

- **Journey step:** Persona 1, list card → "פרטים".
- **Seen:**
  - The panel shows מפה, דירוג בגוגל, שיתוף, הוספה ליומן, + ליום כיף, ביקרנו, להציע לקבוצה, עדכון מידע או דיווח על טעות, and להסתיר מההצעות.
  - "📅 הוספה ליומן" is a filled teal pill, the same weight as "ניווט" just above it.
  - The emoji calendar sits next to line icons.
- **Why it matters:** Visual hierarchy. The second-most-important visual action is a low-frequency one.
- **Redesign:**
  - Row 1, outlined: "שיתוף", "+ ליום כיף", "ביקרנו".
  - Row 2, text links: "מפה · דירוג בגוגל · הוספה ליומן · להציע לקבוצה".
  - Footer, small grey: "דיווח על טעות · להסתיר מההצעות".
  - Replace 📅 with the same 24px line calendar icon used in the date chip.
- **Effort:** S
- **Screenshots:** `p1-05-card-details-open.png`, `d-02-dark-card-details.png`

### UX-014: Family form feedback is weak (Minor)

- **Journey step:** Persona 2, family form.
- **Seen:**
  - "שמירה" on an empty form shows only "בחרו אם יש כלב במשפחה". The red ring sits on the "כן" button only, so it reads as if "כן" was selected.
  - Focus does not move to the error (activeElement was empty).
  - After a place is picked from the list, the input clears, and the only confirmation is small grey text: "נבחר: קריית ים".
- **Why it matters:** Error prevention and visibility of status (Nielsen #1, #5).
- **Redesign:**
  - Put the error ring around the whole "כן / לא" group and move focus to the group.
  - Keep the chosen place in the input as a filled chip: "קריית ים ✓", with a "שינוי" link.
  - Summary error above "שמירה": "חסר עוד פרט אחד: יש כלב במשפחה?"
- **Effort:** S
- **Screenshots:** `p2-05-save-empty.png`, `p2-06-loc-typing.png`, `p2-07-kids-ages.png`

### UX-015: Kids count is a raw number field defaulting to 0 (Polish)

- **Journey step:** Persona 2, family form.
- **Seen:** A full-width `type=number` field showing "0", then N separate age fields labelled "ילד/ה 1", "ילד/ה 2".
- **Why it matters:** This is the most fiddly input for a phone user holding a toddler.
- **Redesign:** One age-chip picker: "גילאי הילדים: לוחצים על הגיל של כל ילד". Chips 0–12+, each tap adds a removable chip ("2 ✕", "5 ✕"). Remove the count field.
- **Effort:** S
- **Screenshots:** `p2-07-kids-ages.png`

### UX-016: The tour promises tabs it never visits and points to a button that doesn't exist (Minor)

- **Journey step:** Persona 2, "פעם ראשונה כאן? סיור של דקה".
- **Seen:**
  - Step 1 says "הסיור יעבור על כל הלשוניות, שלב אחר שלב", but all 5 steps are on the home screen.
  - The end toast says "אפשר להפעיל אותו שוב מהכפתור 'סיור' למעלה". The header only has "נגישות" and "עזרה". The tour lives inside "עזרה".
- **Why it matters:** Small broken promises in onboarding cost trust early.
- **Redesign:**
  - Step 1: "כאן מתחילים. בחמישה צעדים קצרים נראה איך מגיעים מרעיון ליציאה."
  - End toast: "הסיור הסתיים. אפשר לחזור אליו מ'עזרה' למעלה."
- **Effort:** S
- **Screenshots:** `p2-10-tour-strip.png`, `p2-11-prefs-q1.png`

### UX-017: Date chips hide the weekday of "מחר" and wrap to two rows (Minor)

- **Journey step:** Persona 2, Friday. Hero date row.
- **Seen:**
  - "היום · מחר · שישי 18.12 · שבת 19.12 · תאריך אחר" wraps to 2 rows on 390 and 3 rows on 320/XL.
  - On a Friday, "מחר" is Saturday, the day when the most closures change, but it isn't labelled.
- **Why it matters:** The day comes first. Shabbat changes everything in Israel.
- **Redesign:**
  - Labels: "היום (שישי)", "מחר (שבת)", "שבת הבאה 19.12", plus a calendar icon button with `aria-label` "תאריך אחר".
  - Put them on one horizontally scrollable row with a fade edge.
- **Effort:** S
- **Screenshots:** `p2-08-after-save.png`, `s-320-03-home-xl.png`

### UX-018: Fun day data glitches (Minor)

- **Journey step:** Persona 1, "יום כיף", adding 2 suggestions.
- **Seen:**
  - The start row reads "יום שבת, יום שבת, 12.12" (duplicate).
  - The summary reads "09:00–13:50 (4:45 ש׳)", but the span is 4:50.
  - The time field renders "09:00 AM", aligned to the left (LTR), in a Hebrew form. The date field has both a native and a custom calendar icon.
  - The default stay at a beach is 3 hours in December.
- **Why it matters:** Visible arithmetic and text errors make a planner feel unreliable.
- **Redesign:**
  - Fix the label to "שבת, 12.12".
  - Compute the total from the shown times: "09:00–13:50 · 4:50 ש׳".
  - Use a 24-hour time picker with `dir="ltr"` right-aligned inside an RTL row.
  - Keep one calendar affordance.
  - Season-aware default stay: "חוף בחורף: שעה".
- **Effort:** S
- **Screenshots:** `f-01-funday-2-stops.png`, `p1-07-tab-day.png`

### UX-019: Badges are 8 identical grey padlocks (Minor, opportunity)

- **Journey step:** Persona 1, "המשפחה" → "ההרפתקאות שלנו".
- **Seen:** Eight tiles, each with the same lock icon and "0 מתוך N".
- **Why it matters:** A delight surface with no identity. The trail-blaze system is the obvious source.
- **Redesign:** Each badge becomes an empty trail-blaze "stamp" outline in its type colour (for example "חובבי טבע" uses the nature teal stripe), filled as progress grows. Locked copy: "עוד 5 מקומות טבע והחותמת שלכם". See Moment B.
- **Effort:** M
- **Screenshots:** `p1-07-tab-fam-full.png`

### UX-020: The WhatsApp link preview is bare (Minor)

- **Journey step:** Persona 2, before opening: the link in a group.
- **Seen:** `index.html` has `og:title` but no `og:description`, `og:image` or `og:locale`.
- **Why it matters:** The preview is the first impression for the main acquisition path, and it decides whether anyone taps.
- **Redesign:**
  - Add a 1200x630 `og:image`: the teal icon, the blaze stripe and three type landscapes, with "מה בא לי?" and "לאן יוצאים היום עם הילדים".
  - Add `og:description`: "3 רעיונות ליציאה משפחתית שמתאימים להיום: פתוח, קרוב ומתאים לגילאים שלכם. בלי הרשמה."
  - Add `og:locale` "he_IL".
- **Effort:** S
- **Screenshots:** n/a (markup)

### UX-021: The footer shows "לוח בקרה (מנהל)" to every user (Minor)

- **Journey step:** Any persona, bottom of the page.
- **Seen:** The admin link sits beside the privacy and accessibility links.
- **Why it matters:** It adds clutter and looks unfinished to the public.
- **Redesign:** Hide it unless `localStorage.fo_admin` is set, or move it to `admin.html` only.
- **Effort:** S
- **Screenshots:** `p1-07-tab-fam-full.png` (footer)

### UX-022: Desktop uses a stretched mobile bottom tab bar (Minor)

- **Journey step:** Desktop 1440x900.
- **Seen:** The 5 tabs spread across the 1440 px width at the bottom, while content is centred at 1040 px. The header carries only "נגישות" and "עזרה".
- **Why it matters:** Desktop convention, and pointer travel.
- **Redesign:** At 1024 px and wider, move the tabs into the header as a centred segmented nav (same labels and icons). Keep the bottom bar below 1024 px.
- **Effort:** S
- **Screenshots:** `desktop-01-home.png`, `desktop-02-list.png`

### UX-023: Plural grammar in the closed-places line (Polish)

- **Seen:** "1 מקומות סגורים בשבת מוסתרים."
- **Redesign:**
  - One: "מקום אחד סגור בשבת ומוסתר."
  - N: "{N} מקומות סגורים בשבת ומוסתרים."
- **Effort:** S
- **Screenshots:** `p1-06-nav-tap.png`, `d-02-dark-card-details.png`

### UX-024: The splash mark differs from the icon set (Polish)

- **Seen:** In the 0.8 s capture, the splash shows the curve without the arrowhead. The header and `icons/mabali-192.png` show the arrow.
- **Redesign:** If this is a draw-on animation, make sure it ends on the full arrow before fading. Otherwise use the same SVG as the icon.
- **Effort:** S
- **Screenshots:** `polish-splash-vs-header-mark.png`, `p2-01-splash-0.8s.png`

### UX-025: Municipal polygons dominate the map, especially in dark mode (Polish)

- **Seen:** Full-saturation fills for "עירייה / מועצה מקומית / מועצה אזורית" (brown in dark mode). Labels such as "קרית ים" collide with cluster bubbles.
- **Redesign:** Drop the fills to a 6–8% tint with 1 px borders, and mute them further in dark mode. Hide place labels under clusters. Move the area-type legend behind an "שכבות" toggle.
- **Effort:** S
- **Screenshots:** `p1-08-map.png`, `d-04-dark-map.png`, `tablet-03-map.png`

### UX-026: Questionnaire chips lose the type identity (Polish)

- **Seen:** "מה הכי כיף לכם לעשות יחד?" lists types as plain pills with no colour dot or blaze icon. The "איפה כבר הייתם?" rows show "0 ק״מ".
- **Redesign:**
  - Reuse the type chips: colour dot plus blaze icon.
  - Distance: "ממש ליד הבית" under 0.5 km, otherwise "1 ק״מ".
- **Effort:** S
- **Screenshots:** `p2-11-prefs-q1.png`

### UX-027: The weather pill reads like an error (Polish)

- **Seen:** "אין תחזית לתאריך · ממוצע עונתי 16°", including for today.
- **Redesign:** "בדרך כלל 16° בדצמבר · התחזית לא זמינה כרגע". Use the cloud icon in muted ink, not the sun yellow.
- **Effort:** S
- **Screenshots:** `p1-01-sat-0800-home.png`

---

## 4. Unforgettable moments (achievable in a static single-file app)

All five use only inline SVG/CSS/JS and localStorage, and all respect "עצירת אנימציות" and `prefers-reduced-motion`.

**A. "סימון שביל": the Surprise reveal.**
- When "הפתיעו אותנו" is tapped, three stripes (white, then the type colour, then white, in Israel Trail blaze style) sweep across the sheet like paint on a rock in about 600 ms.
- The sheet then "flips" to the place, with its landscape SVG rising behind it. On Android, add `navigator.vibrate(20)`.
- Copy during the sweep: "מסמנים לכם שביל…". After it: "{שם}! יוצאים לשם?"
- Reduced motion: a plain fade.

**B. A trail passport with stamps.**
- "ההרפתקאות שלנו" becomes a passport page. Each "ביקרנו" stamps a round blaze stamp in the place's type colour, with the date.
- New badges animate as a stamp press (scale 1.2 → 1 with a slight rotation).
- "שיתוף הדרכון" renders the page to a canvas PNG for WhatsApp: "הדרכון של משפחת גאון: 5 מקומות, 3 אזורים".

**C. "מה דעתכם?": a one-tap partner poll.**
- From any hero card, "שליחה בוואטסאפ" builds: "מה דעתכם על {שם} היום? {עיר} · {5 דק׳} · {חינם} — ✅ כן / 🔄 משהו אחר", with a deep link `?p={id}&d={date}`.
- The link opens straight on that place's sheet with a banner: "{משפחת גאון} מציעים לכם את המקום הזה להיום".
- No backend needed.

**D. "עוד מספיקים!": time-aware hero copy.**
- The hero headline adapts to the clock and the selected slot:
  - "שישי, 13:30 · 3 מקומות שעוד מספיקים היום"
  - A countdown chip on each card: "נסגר בעוד 1:30".
  - After the last closing time: "להיום מאוחר מדי. הנה 3 רעיונות למחר בבוקר".
- This turns UX-001 from a bug into a signature feature.

**E. "דרך צלחה!": the send-off.**
- After "ניווט" or "יוצאים לשם!", a small bottom toast draws a dotted trail from the house icon to the place's blaze icon (SVG stroke-dashoffset, about 800 ms).
- Copy: "דרך צלחה! כשחוזרים, לחצו 'ביקרנו' וקבלו חותמת."
- This closes the loop into Moment B and feeds history data.

---

## 5. What to keep

- **Visual identity:** the blaze kind icons (white / colour / white), per-type colours, and the generated sun-and-hills SVG landscapes per type. They are warm, ownable, and work in light and dark (`p2-08-after-save.png`, `d-01-dark-home.png`, `tablet-01-home.png`).
- **Greeting and headline:** "בוקר טוב, משפחת גאון / לאן יוצאים היום?", personal and calm.
- **Copy voice:** consistent gender-neutral plural throughout ("נסו", "פתחו", "לחצו").
- **Filter summary chips** with an "איפוס" chip once filters are on (`s-06-many-filters-result.png`). Keep them and add the mode chip.
- **Transit-aware hero:** after switching to public transport it shows walkable places with "~5 דק׳ הליכה" (`p3-05-home-transit.png`).
- **Closed-day hiding** with an explicit "הצגה", and **date-aware type counts** (שווקים 2 on Friday, 1 on Saturday).
- **The fun-day timeline:** drive legs, per-stop duration steppers, a lunch hint ("זמן ארוחת צהריים. מסעדות ליד…"), auto-ordering, and a single "ניווט לכל המסלול" (`f-01-funday-2-stops.png`).
- **Breadth of the accessibility menu:** size, contrast, theme, link highlight, readable font, spacing, stop animations, strong focus, greyscale. Plus the statement and report links. Escape closes the sheet.
- **Consent error copy and placement:** clear, specific and red at the right box (`p2-03-consent-error.png`).
- **Honest "שעות היום: כדאי לבדוק לפני היציאה"** where hours are unknown. Extend it to the dependent-hours cases (UX-002).
- **The privacy statement in groups:** a plain list of what members see.
- **A fast, calm splash** (the hero rendered about 0.6 s after navigation for a returning family).
