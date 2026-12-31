# Performance

Cove's performance story is a split code budget, a pre-paint theme, local assets, and caches that make repeat visits cheap. It is not a claim that every device paints in a fixed number of milliseconds.

## The measured number

On the released **Cove 1.0.0 “Horizon” — 2027 Edition** build, `npm run budget` reports:

```text
Initial new-tab path
    122.6 KB  assets/newtab-*.js
     12.0 KB  assets/newtab-*.css
      3.4 KB  assets/boot-theme-*.css
      0.9 KB  assets/triage-core-*.js
      0.5 KB  assets/boot-theme-*.js
    139.4 KB  INITIAL / 140 KB budget

Lazy surfaces (first load only, 45 KB per-surface cap)
     30.0 KB  SettingsStudio
     11.9 KB  MindModal
     10.7 KB  CoveNewsModal
      9.6 KB  DiscoverFeed
      7.9 KB  LibraryModal
      5.5 KB  SmartEngineModal
      4.9 KB  SoundMixerPopover
      4.9 KB  TabSessionsModal
      4.8 KB  FocusReviewModal
      4.5 KB  QuickCaptureModal
      4.3 KB  StudioGallery
      4.1 KB  SidekickPanel
      4.0 KB  OnboardingModal
      3.3 KB  CommandPalette
      2.6 KB  DockToolsPanel (side dock)
      2.6 KB  library (shared)
      2.0 KB  EditModeBar
      1.8 KB  mind (shared)

Everywhere PWA companion
     37.2 KB  assets/index-*.js
      4.4 KB  assets/index-*.css
     41.5 KB  EVERYWHERE ENTRY / 45 KB budget
      0.7 KB  sw.js

Totals
      1.7 KB  background.js / 10 KB budget
    289.2 KB  TOTAL runtime JS + CSS / 320 KB budget
```

These numbers come from `npm run budget` on the tracked `dist/` build. They will drift slightly with code changes and hashed file names; the budgets are the durable claim.

## What the budget measures

`scripts/check-budget.mjs` and `scripts/budget-lib.mjs`:

1. Read the Vite build manifest (`dist/.vite/manifest.json`).
2. Walk the entry closure for `index.html` to measure the **initial new-tab path** (JS + CSS, gzipped).
3. For every dynamic entry (the 16 lazy surfaces, including Focus Review, Library, Cove Mind, Onboarding, Quick Capture, Sidekick, and the side dock's `DockToolsPanel`, plus shared `library` and `mind` chunks), measure its own JS + CSS closure excluding files already counted in the initial path.
4. Sum **every** emitted `.js` and `.css` file under `dist/`, including `background.js` and the triage worker, as total runtime weight.
5. When `dist-everywhere/` exists, read its manifest the same way, measure the Everywhere entry closure against its own 45 KB cap, and add every emitted Everywhere `.js`/`.css` file (including `sw.js`) to the total runtime weight.
6. Gzip each file with Node's `zlib.gzipSync` at the default level.
7. Fail when any limit is exceeded:

| Scope | Limit |
| :--- | ---: |
| Initial new-tab path | 140 KB |
| Each lazy surface | 45 KB |
| Everywhere entry (JS + CSS) | 45 KB |
| Total runtime JS + CSS (extension + Everywhere) | 320 KB |
| Background service worker | 10 KB |

It deliberately excludes:

- wallpapers, fonts, and icons (binary assets, served locally),
- source maps (not shipped),
- HTML,
- the Vite and Everywhere manifests themselves,
- caches created at runtime.

This is a **code weight** budget, not a total download budget. The complete extension archive is larger because it contains eight wallpapers and four font families, and the Everywhere PWA adds its own icons and fonts. Those assets are local and do not require a network request at runtime.

## Why split budgets

The previous single 170 KB cap could be satisfied while one heavy surface bloated first paint. The 1.0 split budgets measure the new-tab shell and every studio, modal, and overlay separately so heavy surfaces stay lazy and load only when opened:

- **Initial budget: 140 KB.** The Bento dashboard, theme boot, and triage core. The 1.0.0 build measures 139.4 KB, so there is little headroom left on the initial path; new UI belongs in a lazy surface.
- **Lazy surface cap: 45 KB each.** Settings Studio is the largest at 30.0 KB, followed by Cove Mind (11.9 KB) and the Cove News reader (10.7 KB); Discover, Library, Smart Engine, Sound, Tab Sessions, Focus Review, Quick Capture, Studio Gallery, Sidekick, Onboarding, Command Palette, Edit Layout, the side dock's Tools panel (`DockToolsPanel`, 2.6 KB), and the shared `library`/`mind` chunks all load on demand.
- **Everywhere entry cap: 45 KB.** The companion's JS + CSS entry closure measures 41.5 KB (37.17 KB JS + 4.38 KB CSS; 37.2 + 4.4 before rounding the sum); its generated `sw.js` adds 0.7 KB and its runtime files count toward the total.
- **Total runtime budget: 320 KB.** The measured build sits at 289.2 KB including Everywhere, leaving limited headroom without letting the whole product creep silently.
- **Background budget: 10 KB.** The service worker stays tiny (1.7 KB).

Raising a limit requires a documented trade-off, not a quiet edit.

## Startup path

1. `index.html` loads `boot-theme.ts` as an external module.
2. `boot-theme.ts` imports the token/theme CSS and applies cached theme attributes from `localStorage`.
3. The Svelte application mounts and hydrates the core dashboard shell.
4. The store hydrates settings and lists from `chrome.storage.local`, the read-later queue from IndexedDB, and the cached Discover feed from IndexedDB.
5. Network refreshes start only after the local shell is available.
6. Heavy surfaces are dynamic imports: Discover, Settings Studio, Command Palette, Smart Engine, Sound Mixer, News Reader, Tab Sessions, Edit Mode Bar, Studio Gallery, Quick Capture, Sidekick, Focus Review, Library, Cove Mind, Onboarding, and the side dock's Tools panel (loaded on first open). Startup does not wait for an optional Cove Mind request (which only runs on an explicit action) or for Everywhere's service-worker install.

The result is a shell that does not wait for the network to choose its theme, and does not download Settings or Discover code to show a clock. The exact time to first paint depends on the device, browser, disk, profile size, and whether the new tab process is warm.

### "0 ms" language

In this repository, "0 ms" is used in two narrow senses:

- **pre-paint theme**: the cached theme is applied synchronously before the app renders;
- **warm cache hit**: an in-memory map returns an article or feed entry without an IndexedDB or network round trip.

It is not a universal latency guarantee. Documentation and README copy should avoid implying that every cold start is instant.

## Caching layers

| Layer | Scope | Eviction |
| :--- | :--- | :--- |
| In-memory maps | Current tab session | Tab close |
| `chrome.storage.local` | Settings, lists, smart memory, RSS cache | Manual reset or quota |
| IndexedDB `cove_news_cache_v1` | Feed snapshot, up to 120 full articles | LRU by cached time |
| HTTP/browser cache | Publisher images and static assets | Browser policy |
| Local assets | Fonts, wallpapers, icons | Shipped with the extension |

Feed freshness is 3 minutes for Discover and 20 minutes for the RSS widget. Weather is 30 minutes. These are freshness targets, not performance guarantees.

## Optimizations in place

- **No runtime framework download.** Svelte compiles components; there is no React/Vue runtime shipped.
- **Lazy heavy surfaces.** Sixteen surfaces — fifteen overlays/studios plus the side dock's Tools panel — and the `library` and `mind` shared chunks are split out of the initial shell and measured separately.
- **Offline companion shell.** Everywhere precaches its small shell with a generated service worker (10 precache entries) so repeat opens and offline reloads avoid network waits entirely.
- **No third-party fonts.** Four `.woff2` families are bundled and subset by usage.
- **No audio files.** Focus Sound and soundscapes are synthesized with Web Audio nodes.
- **Local wallpapers.** Eight scenes ship in the archive; the default does not fetch Unsplash.
- **Dependency-light parsing.** RSS and article extraction use platform APIs (`DOMParser`, `fetch`) rather than large parser libraries.
- **Bounded work.** Feed batches, article limits, LRU eviction, and response-size caps prevent unbounded memory growth.
- **Incremental caching.** Lead story prewarm and hover prefetch make the common path fast without preloading everything.
- **CSS tokens.** Themes change custom properties instead of shipping duplicate component CSS.

## Browser harness

`npm run test:e2e` runs Playwright against the production preview builds (extension on 4173, Everywhere on 4174) with offline fixtures, a fixed clock, reduced motion, and an external-host guard. It also checks the bundle: heavy surfaces must not be requested on first paint. `npm run test:visual` compares six local screenshot baselines (platform-specific fonts mean visual baselines are generated per platform).

## What is not benchmarked

The repository does not ship a reproducible cold-paint or Lighthouse benchmark for the extension origin, because extension pages are not directly comparable to a public URL. Claims about cold paint, memory, or CPU should be treated as design intent until a benchmark harness exists. The Playwright harness measures correctness, accessibility, and lazy-loading behavior, not paint timings.

If you publish a benchmark, include:

- browser and version,
- extension build and commit,
- device and OS,
- profile size and cache state,
- whether the new tab process was warm,
- the exact command or script used,
- raw runs, not only a best-case number.

Do not compare Cove's local extension page to a cloud SPA without stating the difference in network and runtime conditions.

## Regression policy

A pull request that changes runtime code must pass:

```bash
npm run typecheck
npm test
npm run build
npm run test:core
npm run budget
npm run test:site
npm run test:e2e
npm run verify
npm run test:visual   # local UI-change gate
```

The budget job is not advisory. If a feature needs more room, the pull request must explain the trade-off and adjust the documented limit deliberately, not quietly.

## Future work

- A repeatable paint/long-task measurement harness that works for extension pages.
- A published archive-size table alongside the code budget.
- Memory profiling for large read-later queues.
- More lazy-surface coverage in the visual baseline set.

## Related reading

- [Architecture](architecture.md)
- [Testing](testing.md)
- [Releasing](releasing.md)
- [Design system](design-system.md)
