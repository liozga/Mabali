# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Parents of young kids in Israel, on a phone, choosing a family outing for a chosen day.

## Product Purpose

Mabali ("מה בא לי?") helps a family decide where to go out on a given day. Success means an undecided family gets to one outing that is right for that day, quickly.

## Positioning

- **Date-aware picks:** answers "what fits on this day" (opening days, weekday, season) rather than presenting a catalog.
- **Fast decision:** built to get an undecided family to a single choice, not to browse endlessly.

## Operating Context

- Opened from a shared link on a mobile phone; no sign-up.
- Hebrew, right-to-left interface (`lang="he"`, `dir="rtl"`).
- Feedback and usage are collected through a Google Form / WhatsApp fallback and a monitoring endpoint (see `SETUP.md`, `admin.html`, `survey.html`, `monitor.gs`).

## Capabilities and Constraints

- Static site published on GitHub Pages: https://liozga.github.io/Mabali/ (current version in `version.json`).
- Place data lives in `places.json` and is embedded in `index.html`; fonts are self-hosted in `fonts/`; app icons and web manifest in `icons/` and `manifest.webmanifest`.
- Undecided: whether walking / public-transport access and group meet-ups are core use cases (raised earlier by the owner, not confirmed in this init).

## Brand Commitments

- Official name: "מה בא לי" (Mabali). The former name "זזנו" is retired and must not be used.
- Copyright holder shown in the app: ליעוז גאון.
- Existing icon set in `icons/` (mabali-*.png).

## Evidence on Hand

- Real place data: `places.json`.
- No testimonials, user counts, ratings or press exist; future work must not invent them.

## Product Principles

1. The day comes first: every screen should help answer "what works on this day".
2. Fewer, better options beat a long list; the goal is a decision.
3. Phone-first, one-handed, Hebrew RTL is the default reading of every layout.
4. Accessible to everyone by law and by intent.

## Accessibility & Inclusion

Must meet the Israeli web accessibility standard IS 5568 (WCAG 2.0 AA basis). The app has an accessibility-coordinator contact: liozga+mabali@gmail.com.
