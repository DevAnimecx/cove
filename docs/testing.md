# Testing

Cove uses a small, fast test pyramid: pure unit tests for logic, three integration audits for the packaged extension and Everywhere companion, and a browser harness (Playwright + axe) for the built app. CI runs the same gates on every pull request and push to `main`.

## Current numbers

| Suite | Command | Count | Runtime |
| :--- | :--- | :--- | :--- |
| Unit | `npm test` | 149 tests across 21 files | under a few seconds on a laptop |
| Core integration | `npm run test:core` | 3 tests (packaging + budgets, product integrity, Everywhere separation) | a few seconds after a build |
| Budget | `npm run budget` | 5 split-budget gates (initial path, each lazy surface, Everywhere entry, background, total) | under a second |
| Browser E2E + a11y | `npm run test:e2e` | 41 tests: 6 smoke + 5 M1 + 4 M2 + 4 M3 + 3 M4 + 2 M5 + 5 M6 + 5 Everywhere + 7 axe (Chromium) | ~1-2 minutes local, depending on load |
| Visual baselines | `npm run test:visual` | 6 snapshots (platform-specific) | ~8 seconds local |
| TypeScript | `npm run typecheck` | project + node config | depends on machine |
| Site tests | `npm run test:site` | 17 tests (pages, metadata, local-only assets, JSON-LD/FAQ parity, SEO sync, downloads) | under a second |
| Release verification | `npm run verify` | 94 artifact checks | under a second |

`npx playwright test` lists **47 tests** including the 6 `@visual` snapshots. Counts are from the released v1.0.0 build (Cove 1.0.0 “Horizon” — 2027 Edition). Update this table when the suites change.

## Unit tests

Node's built-in test runner executes TypeScript source directly with `--experimental-strip-types`. There is no Jest, Vitest, or browser required.

| File | Covers |
| :--- | :--- |
| `tests/fuzzy.test.mjs` | scoring, word boundaries, consecutive runs, sorting, highlighting |
| `tests/instant-answer.test.mjs` | arithmetic, percentages, unit conversion, dates, base conversion, timestamps, colours, focus range, world clocks, malformed input |
| `tests/markdown.test.mjs` | escaping, headings, emphasis, links, lists, code blocks, dangerous schemes |
| `tests/moon.test.mjs` | lunar phase anchoring, illumination bounds, normalization |
| `tests/i18n.test.mjs` | locale coverage, real translations, fallback, no placeholders |
| `tests/triage-core.test.mjs` | domain normalization, unread parsing, RAM heuristic, duplicates, stale tabs, internal tabs |
| `tests/defaults.test.mjs` | eight wallpapers, default settings contract, starter Rooms and five starter Worlds, six-texture sound mix, reader/mind/onboarding defaults, unique groups, HTTPS feed catalogue |
| `tests/rss-parser.test.mjs` | WMO weather labels, relative time buckets, future timestamps, fallback dates |
| `tests/validation.test.mjs` | URL schemes, image data URLs, numeric bounds, hostile imports, no mutation, non-object input, World sanitization, session sanitization (`updatedAt`, pin preservation, group-name whitespace collapse), Read Later tag and Cove Mind setting sanitization, round-trip defaults |
| `tests/story-id.test.mjs` | deterministic hashes, collision resistance, legacy cache repair, healthy-feed no-op |
| `tests/search.test.mjs` | bang aliases, prefix/suffix detection, URL-template validation, provider presets, Wikipedia URL |
| `tests/budget.test.mjs` | split budget analyzer: initial path, lazy surfaces, shared chunks, Everywhere entry and total, background, totals, rejection cases |
| `tests/migrations.test.mjs` | schema-version migration for settings (including v9 → v10 Worlds and v10 → v11 reader/mind/sound/onboarding), backup schema v8, smart memory, idempotence, malformed input |
| `tests/worlds.test.mjs` | World live-look matching, scene labels and swatches, name normalization and conflicts, custom World counts |
| `tests/workspace.test.mjs` | session URL parsing and schemas, tab snapshots by scope, restore plans, group counts, per-window domain grouping, workspace summaries, rename/recapture/delete list operations |
| `tests/capture.test.mjs` | prefix/kind parsing, bare-host normalization, labelled/wrapped links, unsafe scheme refusal, truncation bounds, checklist/note conversion helpers |
| `tests/sidekick.test.mjs` | Sidekick local briefing: Room/stage labels, focus summary, open-capture and reading counts, workspace counts, empty states, deterministic handoffs |
| `tests/focus-review.test.mjs` | rolling seven-day window, completed-session totals, active days and average, missing-intention label, top intentions, explainable sound suggestions and dismissal keys |
| `tests/library.test.mjs` | Library merge of Read Later and cached articles, full-text search and snippets, tag normalization/filtering, unread filter, standalone export HTML, offline-copy detection |
| `tests/mind.test.mjs` | endpoint validation (HTTPS or loopback HTTP, no credentials), request building, 12,000-character source cap and untrusted-data wrapping, task prompts, checklist extraction, confirmed-write notes |
| `tests/everywhere.test.mjs` | Everywhere export/import through shared `CoveFullExport` validators and migrations, bounds, legacy backups, tab data shapes, no-network helpers |

The tests deliberately cover the parts where a quiet bug would be expensive: import validation, URL handling, Markdown sanitization, parsing, persistence migrations, and bundle splitting.

## Core integration tests

`tests/core.test.mjs` inspects the built extension, the Everywhere output, and the source tree.

### Test 1: packaging contract

- `package.json`, `manifest.json`, and `dist/manifest.json` share a semver version (`1.0.0`).
- Manifest V3 is declared.
- `chrome_url_overrides.newtab` is `index.html`.
- The background service worker is `background.js`.
- CSP is exactly `script-src 'self'; object-src 'self'`.
- Permissions match the audited least-privilege list (`alarms`, `contextMenus`, `declarativeNetRequest`, `declarativeNetRequestWithHostAccess`, `storage`, `tabGroups`, `tabs`); Chrome and Firefox manifests agree on permissions and host permissions.
- `index.html` and `blocked.html` contain no inline script.
- Icons exist at 16, 32, 48, and 128 pixels.
- All eight wallpapers exist in `dist/` and `unpacked-chrome-mv3/`.
- Split budgets pass: initial new-tab path, each lazy surface, background worker, and total runtime.
- The expected lazy surfaces and shared chunks are present in the Vite build manifest: `CommandPalette`, `CoveNewsModal`, `DiscoverFeed`, `DockToolsPanel`, `EditModeBar`, `FocusReviewModal`, `LibraryModal`, `MindModal`, `OnboardingModal`, `QuickCaptureModal`, `SettingsStudio`, `SidekickPanel`, `SmartEngineModal`, `SoundMixerPopover`, `StudioGallery`, `TabSessionsModal`, plus `library` and `mind`.
- Chrome and Firefox archives exist.

### Test 2: product integrity

- The removed mock browser drawer stays removed.
- The full-viewport Settings Studio exists.
- Settings uses accessible `role="switch"` controls, not raw checkboxes.
- All twelve settings sections are present (`general`, `typography`, `appearance`, `layout`, `rooms`, `smart`, `sound`, `search`, `focus`, `mind`, `privacy`, `data`).
- Four font pairs and the UI scale tokens exist.
- Smart Engine v4, Whisper Mode, Focus Sound modes, the Discover workspace, and the IndexedDB news cache are present.
- Source scan rejects placeholder or simulated data patterns.

### Test 3: Everywhere separation

- `dist-everywhere/` contains `index.html`, `everywhere.webmanifest`, `sw.js`, and the 192/512 icons.
- The extension `dist/` contains none of those PWA files.
- The web manifest is `standalone` at `/` with 192 and 512 icons; its HTML references no remote URLs and has no inline script.
- `sw.js` declares a content-hashed `cove-everywhere-<hash>` cache, calls `skipWaiting()`/`clients.claim()`, ignores cross-origin requests, implements the navigation fallback and same-origin cache-first lookup, and every precached root-relative URL exists.
- `src/lib/everywhere.ts` reuses the shared validators, migrations, and `CoveFullExport`; the Everywhere store reuses the storage and IndexedDB helpers; the Everywhere reader renders through `SafeHtml`.
- `analyzeBundle(dist, dist-everywhere)` passes, with the Everywhere entry at or under 45 KB and its runtime counted in the total.

## Browser harness (Playwright)

`playwright.config.ts` starts two `webServer` entries: the extension preview (`npm run preview -- --strictPort`) on `127.0.0.1:4173` against the built `dist/`, and the Everywhere preview (`npm run preview:everywhere -- --strictPort`) on `127.0.0.1:4174` against `dist-everywhere/`. Extension tests run with reduced motion, UTC, `en-US`, and a 1440x900 viewport. The harness lives in `e2e/`.

`e2e/support.ts` provides:

- **Offline fixtures.** Weather, Discover stories, the article reader response, RSS feeds, favicons, and the GitHub release check are fulfilled at the network boundary. Tests never depend on the internet.
- **Origin-scoped routing and external-host guard.** Requests to the app origin (`127.0.0.1:4173`) are auto-fixtured; unknown hosts are answered with a 404 and recorded in `unexpectedHosts` so any unexpected host fails the test. The Cove Mind spec adds a test-level `page.route('**/api/mind/**', ...)` against the loopback endpoint `http://127.0.0.1:4173/api/mind/chat`.
- **Onboarding control.** `openCove(page, { keepOnboarding: true })` leaves the first-run welcome modal open for onboarding tests; default presets set `localStorage['cove:onboardingDismissed'] = 'true'` so other specs start on the dashboard. Tests that assert an empty Library seed settings with `discoverOptIn: false` and/or clear the IndexedDB `article_cache`, because the background Discover prefetch caches the lead story on init.
- **Error capture.** Uncaught page errors and console errors fail the test.
- **Fixed clock.** `page.clock.setFixedTime` pins the page to `2026-03-20T09:41:00Z` so the clock, greeting, and relative timestamps are deterministic.

### Smoke + behavior (`e2e/smoke.spec.ts`)

- Offline boot, theme attributes, fixed-clock greeting, stubbed weather/discover/RSS rendering, and host allowlist.
- Heavy surfaces are not requested on first paint; `HEAVY_SURFACES` in `e2e/smoke.spec.ts` lists every lazy surface (including `DockToolsPanel`, `FocusReviewModal`, `LibraryModal`, `MindModal`, `OnboardingModal`, `QuickCaptureModal`, `SidekickPanel`, `StudioGallery`, `DiscoverFeed`, `SettingsStudio`, and `SoundMixerPopover`), and the smoke test confirms they load on demand with their triggers.
- The side dock stays a compact single-column rail (under 64px wide and 340px tall) with five stage buttons plus Tools and Settings; the Tools panel and Quick Capture button are absent on first paint. The Tools disclosure opens with `Enter` and focuses the first tool, moves with `ArrowDown`/`End`/`Home`, closes with `Escape` returning focus to Tools, and dismisses on an outside click or stage switch. The panel chunk (`DockToolsPanel`) is requested only when Tools is opened.
- Stage shortcuts `1`-`5` switch the main landmark, including Stillwater (`5`).
- Light/dark choice persists in `localStorage` at schema version 11.
- Settings Studio search, section navigation, and saving without errors; default settings include five starter Worlds.
- A legacy settings object (schema v9) migrates at boot to schema v11 with starter Rooms and Worlds, default Bento density, reader/mind defaults, six-texture sound mixes, and the documented field resets (migration preservation is unit-tested in `tests/migrations.test.mjs`).

### Horizon M1 behavior (`e2e/m1.spec.ts`)

- Stillwater trims surrounding chrome, renders the Room label/greeting/clock/search and Room rail, survives reload, accepts `/` search with an instant answer, and opens Settings → Rooms from the "Rooms…" action.
- Cycling Rooms (`R` and the Stillwater rail) restores visible Bento cards, Quick Access groups, atmosphere scene/thickness settings, sound mix/mode, and the TopBar Room chip.
- Settings → Rooms creates, renames, tunes, and removes Rooms; deleting the active Room falls back to the first remaining; the last Room cannot be removed.
- Layout 2.0 persists global density and per-card column/row spans across reload, and the edit dock exposes keyboard-operable toggle, column, density, and span controls.
- JSON backup export/import round-trips custom Rooms, a renamed Room, `gridCols`, and Layout 2.0 settings across reload.

### Horizon M2 behavior (`e2e/m2.spec.ts`)

- Starter Worlds apply bundled scenes and optics (Still Horizon, Aurora Fjord) and capture into the active Room; custom Worlds save from the live look, reject duplicate and reserved names case-insensitively, rename, recapture, confirm-remove (with a Keep cancel), and survive reload.
- Local uploads are refused for World capture and recapture; the 12-custom cap disables saving in Settings and Studio Gallery and frees a slot after removal.
- Studio Gallery is not requested before open; on demand it lists 8 bundled scenes and Worlds chips, applies Worlds and scenes, edits optics sliders and toggles, switches theme, routes Full Studio to Settings → Atelier & Worlds, closes with Escape while restoring focus, and persists across reload. Palette entries apply Worlds and open the Gallery.
- JSON backup export/import round-trips custom Worlds; unknown upload/remote fields on import are dropped and Worlds are rebuilt from explicit fields.

### Horizon M3 behavior (`e2e/m3.spec.ts`)

- Tab Sessions is not requested on first paint; it opens lazily, focuses the dialog, reports current-window vs all-windows counts, saves scoped snapshots (name trimmed, pins/groups preserved, other windows excluded), shows `1 tab` / `2 tabs` and group counts, persists across reload, restores a session into the local workspace stream, and returns focus to the dock's Tools button.
- Manual pasted URLs reject hostile/non-HTTP(S) links and credentials with a toast, normalize bare hosts, collapse duplicates, and create a 2-tab session; inline rename rejects blank names, trims whitespace, and Escape cancels only the rename; recapture replaces tabs with the current window and stamps `updatedAt` (`updated` meta); two-step delete supports Cancel, Escape, and confirm; Tab/Shift+Tab focus wraps inside the dialog.
- Tab triage shows the workspace summary (`2 windows · 1 group`) and group chip for a seeded browser group, an Updates filter with unread badges and `Open first (2)`, an audio-group color check, per-window `Group 1 domain` grouping that writes `news` group titles/colors without touching existing groups or single-domain tabs, and an empty Stale filter message.
- Command palette exposes `Save all windows as session` with a `3 tabs across 2 windows` subtitle (only with multiple windows), `Recapture "<latest>" from this window`, `Browse & restore saved tab sessions`, and `Group open tabs by domain (per window)`.

### Horizon M4 behavior (`e2e/m4.spec.ts`)

- Quick Capture lazy-loads from the `C` shortcut and the side dock's Tools panel, focuses the composer, traps Tab focus, closes with Escape, and restores focus to the Tools button; task/note/link parsing, conversion to Notes/Read Later, and reload persistence work.
- Inbox lifecycle: completing a task moves it to Done, **Clear done** removes only finished items, delete works, the Tools panel's Quick Capture chip counts open items only, the Tools button shows an attention dot while items are open, and the inbox survives reload.
- Command-palette inline `todo:`/`link:` capture adds items without opening the sheet.

### Horizon M5 behavior (`e2e/m5.spec.ts`)

- Sidekick is absent before open, lazy-loads from the side dock's Tools panel and the `S` shortcut, traps focus, closes with Escape, and restores focus to the Tools button; the palette entry opens it too.
- The briefing summarizes local state (active Room, stage, focus state, open captures, reading/notes, workspace, sessions) and its handoffs open Quick Capture, Focus, Tab Sessions, and the command palette.

### Horizon M6 behavior (`e2e/m6.spec.ts`)

- **Focus Review:** summarizes seeded completed sessions in a rolling seven-day window (session count, focused minutes, active days, average session, per-day bars, top intentions), saves reflection notes, repeats a sprint, edits/deletes completed sessions, and persists across reload.
- **Library:** merges Read Later with a cached Discover article, searches full text with snippets, adds/filters tags, filters unread, exports standalone HTML, triggers print, saves cached articles, and removes entries locally.
- **Cove Mind:** stays off until configured, wraps source text as untrusted data, requires **Confirm write** before adding a checklist to Notes, and keeps the API key out of settings and backups.
- **Onboarding:** first-run modal opens with the five network switches, dismissal and `Escape` close it, and **Replay welcome tour & network defaults** reopens it from several entry points (Settings General and the palette among them).
- **Focus Sound:** Deep Brown Noise appears as a sixth texture in the Sound Sanctuary and its mix level persists across reload. The explainable, dismissible suggestion logic is unit-tested in `tests/focus-review.test.mjs`.

### Everywhere (`e2e/everywhere.spec.ts`)

Uses the base `@playwright/test` package directly against `http://127.0.0.1:4174` (not the extension harness in `e2e/support.ts`).

- The shell loads offline from the service worker; `sw.js` registers and precaches the emitted shell under a content-hashed cache name, and an offline reload is served from the precache while local work persists.
- **Read Later**, **Notes**, **Quick Capture**, and **Continuity** tabs work with zero external requests, including Reader tools and local erase.
- Continuity exports a `CoveFullExport` JSON file and re-imports it with sanitization; the empty, populated, and light-mode Everywhere surfaces pass axe.

### Accessibility (`e2e/a11y.spec.ts`)

Runs `@axe-core/playwright` with WCAG 2.0/2.1 A, AA, and best-practice tags. Zero violations are required on:

- the dashboard and its workspace summary bar (with group chips and Updates filter),
- the open side dock Tools panel (including Escape/focus-return behavior),
- Command Palette, Smart Engine Inspector, Sound Sanctuary, Tab Sessions (empty and populated, including expanded rows, inline rename, and delete confirmation), Wallpaper Gallery, Studio Gallery,
- all twelve Settings Studio sections,
- the Edit Layout toolbar,
- the Cove News reader,
- Discover, Focus Sanctuary, Ambient Home, Stillwater, and Stillness,
- the populated Sidekick and Quick Capture surfaces, the Welcome tour, and empty/populated Focus Review, Library, and Cove Mind surfaces (both empty state and a configured, populated modal).

These are automated checks, not a formal WCAG audit or certification. The test count is **7** (one test file covers several surfaces each).

### Visual baselines (`e2e/visual.spec.ts`)

Tagged `@visual` so they stay out of the default `test:e2e` gate. There are six baselines: home dashboard dark, Discover edition, Focus Sanctuary, Settings Studio, Stillwater home, and Rooms settings. Baselines live in `e2e/__screenshots__/` and are named per platform by Playwright. The committed baselines were generated on Windows (`chromium-win32`); CI runs `test:e2e` only. Regenerate locally with:

```bash
npm run test:visual -- --update-snapshots=all
```

## Release gates

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run test:core
npm run budget
npm run test:e2e
npm run verify
npm run test:visual   # run and compare locally on UI changes
```

`npm run release:check` chains typecheck, test, build, core, budget, E2E, and verify (visual baselines stay platform-specific and run locally). The CI workflow installs Playwright Chromium and runs the same gates, then uploads the archives only when they pass.

## CI

`.github/workflows/ci-release.yml` runs on pull requests, pushes to `main`, and version tags.

- Node 22 with npm cache.
- `npm ci` for a locked install.
- Typecheck, unit tests, build (extension + Everywhere), core tests, split budgets, offline browser E2E/axe, verification.
- Artifact upload for the Chrome and Firefox archives, checksums, and manifest.
- On a `v*.*.*` tag, a release job publishes the verified artifacts to GitHub Releases.

Other workflows add CodeQL, dependency review, OpenSSF Scorecard, stale triage, labeler, and documentation link checking.

## Manual QA

Before a release, verify in a clean browser profile:

- [ ] Load `unpacked-chrome-mv3/` as an unpacked extension.
- [ ] Open a new tab; confirm the theme matches the saved setting with no white flash and, in a fresh profile, the Welcome to Cove tour appears with the five network switches.
- [ ] Turn one switch off in onboarding, dismiss it, reload, and confirm the modal stays dismissed and the setting stuck; replay it from Settings → General and from the palette.
- [ ] Switch all five stages with `1`-`5`; confirm Stillwater trims chrome and `/` focuses its search.
- [ ] Cycle Rooms with `R`; confirm cards, Quick Access groups, atmosphere, and sound restore. Create, rename, tune, and delete a Room in Settings; confirm the last Room stays.
- [ ] Change Layout 2.0 density and a card's column/row spans; confirm persistence after reload.
- [ ] In Settings → Atelier & Worlds, apply a starter World and confirm the live pill, backdrop, and optics update; save a custom World from the current look, rename it, recapture it from another live look, and remove it with confirmation.
- [ ] Open Studio Gallery from the bottom micro-bar, side dock, and command palette; confirm it lazy-loads, applies a scene and World, edits brightness/dim/blur and the toggles, closes with `Esc` and restores focus.
- [ ] Switch the live backdrop to a local upload and confirm saving/recapturing a World is refused; at 12 custom Worlds confirm both save buttons disable until one is removed.
- [ ] Open Discover with `D`; confirm the feed renders and the lead story opens.
- [ ] Read one article offline after it has been cached; try the reader's serif/sans, size, and paper-tone controls, then Print and Export HTML.
- [ ] Save a page to Read Later from the context menu and from `Cmd/Ctrl+Shift+L`; add tags in Library, filter by tag and unread, search cached articles, export/print an entry, and remove one locally.
- [ ] Press `C` (or use the context menu **Capture to Cove**), add a task, note, and link, mark a task done, clear done, and convert a task/note/link locally.
- [ ] Press `S`; confirm Sidekick summarizes Room, focus, inbox, reading, notes, workspace, and sessions, and that its handoffs open the right surfaces.
- [ ] Save a session, paste URLs into another, rename, recapture, cancel and confirm delete, and restore a saved session into a new focused window (pins and groups best-effort).
- [ ] In the Bento tab widget, confirm the workspace bar lists windows/groups, the Updates filter opens the first unread-badged tab, and `Group N domain(s)` creates colored per-window groups without touching pinned or existing groups.
- [ ] Open Settings with `,`; search for a section; change theme, font pair, and scale; confirm all 12 sections including Cove Mind open and save.
- [ ] Start a focus session; verify the blocker redirect and the five-minute pause; complete or seed sessions, open Focus Review, edit a note, delete one with confirmation, and repeat a sprint.
- [ ] Start each Focus Sound mode; verify audio begins only after interaction and stops cleanly; blend Deep Brown Noise with the five existing textures; dismiss a suggested mode and confirm it stays dismissed after reload.
- [ ] Leave Cove Mind disabled and confirm no request is made; then configure a loopback test endpoint, run a task with a pasted source, confirm the request carries no key when blank, confirm a checklist writes to Notes only after **Confirm write**, and confirm the key is absent from exported backups after reload.
- [ ] Export a backup, reset, and import it; confirm Rooms, Layout 2.0, Worlds, Read Later tags, Focus notes, reader preferences, and onboarding state survive; import an older backup and confirm it migrates.
- [ ] Disable Discover, RSS, weather, suggestions, and favicons; confirm the page still renders.
- [ ] Serve `dist-everywhere/` (for example `npm run preview:everywhere`), install it as a PWA, go offline, reload, and exercise Read Later, Notes, Quick Capture, and Continuity export/import.
- [ ] Repeat the core pass in Firefox 140+ with the Firefox manifest.

## Known gaps

- Visual baselines are platform-specific and run locally, not in CI.
- No coverage threshold; unit tests focus on pure logic rather than line coverage.
- No performance harness for paint timing. The split budget and lazy-load assertions are the enforced performance gates.
- Extension install/load flows are manual. The browser harness tests the built app in a regular Chromium page with stubbed extension-absent behavior.
- Browser checks run in Chromium only; Firefox behavior and Firefox-specific service-worker behavior are verified manually.
- The axe scans are automated accessibility checks, not a formal WCAG audit or certification.
- Cove Mind is tested against a mocked loopback endpoint; real provider compatibility and response quality are not guaranteed by tests.

These gaps are documented rather than papered over. Contributions that close them are welcome.

## Writing a test

1. Prefer a pure function with explicit inputs.
2. Test the failure mode, not only the happy path.
3. Use real fixtures from the repository when possible.
4. Do not assert on implementation details that will change with a refactor.
5. Add unit files to the `test` script in `package.json`.
6. Browser tests must use the offline fixtures in `e2e/support.ts`; never contact a live host.
7. Keep the suite fast enough to run on every save.

## Related reading

- [Performance](performance.md)
- [Security](security.md)
- [Contributing](contributing.md)
- [Releasing](releasing.md)
