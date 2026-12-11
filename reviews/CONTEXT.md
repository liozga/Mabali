# Review context: Mabali ("מה בא לי?") v1.61.0, branch impeccable-fixes

- What: a Hebrew, RTL, mobile-first static web app that helps parents of young kids in Israel choose a family outing for a chosen day. Live (main branch) at https://liozga.github.io/Mabali/ — this branch is NOT published.
- Product truth: PRODUCT.md (users, principles, IS 5568 / WCAG AA accessibility requirement).
- Files: index.html (~2.4 MB: markup, 4 stylesheets, embedded place data in <script type="application/json"> blocks, one inline app <script>), places.json, fonts/, icons/, manifest.webmanifest, admin.html, survey.html, monitor.gs (Google Apps Script backend, not reachable from this sandbox).
- Platform constraints: GitHub Pages static hosting; a strict CSP in index.html allows only the inline app script by its sha256 hash. ANY edit to the inline <script> requires running `python3 /home/claude/patches/csp.py` afterwards, otherwise the browser blocks the app. Data is stored in localStorage (keys prefixed fo_). External calls (open-meteo forecast, script.google.com monitor, Google Maps, Cloudflare beacon) are blocked in this sandbox — treat them as offline.
- Serve: `python3 -m http.server 8765 --bind 127.0.0.1` from the repo root (already running). URL http://127.0.0.1:8765/index.html
- Test state: Playwright storageState for a completed family (kids aged 2 and 5, has a dog, home Kiryat Yam) at /tmp/critA/pw/state2.json (origin 127.0.0.1:8765). Fresh context = first-run flow (splash → consent → family form).
- Playwright: require("/opt/npm-tools/node_modules/playwright") (chromium). Block non-local requests with ctx.route.
- Existing tests: `node tests/cache_guard.js`, `node tests/weekday.js` (both pass on this branch).
- Recent changes (v1.61, from an Impeccable design critique): closed-day filtering, fit for youngest child, weather no longer hard-filters without a live forecast, dog chip, next-slot default, hours line, slim cards with secondary links inside "פרטים", banner gate, tour as link (5 steps), surprise reveal sheet (#surpSheet), direct navigation to last-used app (long-press for chooser), reset chip, per-type colours (--t-*), trail-blaze kind icons, calm splash, clean display names dn(p).
- User preferences relevant to review: charts/legends must never repeat a colour; reports should be visual (screenshots).
