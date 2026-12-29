# Architecture

Cove is a single-page Manifest V3 extension with a service worker and no backend. The new tab is a Svelte 5 application; the worker handles browser-level jobs that cannot run reliably in a tab; storage is split between `chrome.storage.local` and IndexedDB. An optional second Vite build produces **Cove Everywhere**, a standalone offline PWA companion for reading, capture, notes, and JSON continuity that uses no extension APIs and makes no network calls.

## System at a glance

```mermaid
flowchart LR
    A[index.html] --> B[boot-theme.ts]
    B --> C[Pre-paint tokens]
    A --> D[main.ts]
    D --> E[Svelte 5 new tab]
    E --> F[Reactive store]
    F --> G[chrome.storage.local]
    F --> H[IndexedDB]
    E --> I[Web Audio graph]
    E --> J[Discover aggregator]
    J --> K[RSS and public APIs]
    J --> L[Article extractor]
    L --> H
    M[background service worker] --> G
    M --> N[Tabs, sessions, blocker]
    E <--> M
```

## Runtime layers

### 1. Pre-paint boot

`src/boot-theme.ts` is loaded as an external module in `index.html`. It imports the token and theme CSS, reads the `cove_fast_boot` cache from `localStorage`, and applies theme, preset, font pair, UI scale, corner style, and language to `<html>` before the Svelte app mounts.

This is the mechanism behind the "no white flash" claim. It is not a guarantee that the first frame is interactive in zero milliseconds; it means the shell does not wait for a network request or a settings read before choosing the dark appearance.

### 2. Svelte 5 application

`src/newtab/App.svelte` owns the stage router and global key handling. Feature surfaces live in `src/newtab/components/`:

- spatial stages: `HeroStage`, `FocusStage`, `WidgetGrid`, `SideDock`, plus the Stillwater stage and Room rail in `App.svelte`
- workspace: `QuickLinks`, `Notes`, `ReadLater`, `TabTriage`, `TabSessionsModal`, `EditModeBar`, `QuickCaptureModal`, `SidekickPanel`, `FocusReviewModal`, plus pure helpers in `src/lib/workspace.ts`, `src/lib/capture.ts`, `src/lib/sidekick.ts`, and `src/lib/focus-review.ts`
- reading: `DiscoverFeed`, `CoveNewsModal` (reader), `LibraryModal`, plus pure helpers in `src/lib/library.ts`
- optional AI: `MindModal` and `src/lib/mind.ts`
- atmosphere: `WallpaperDock`, `StudioGallery`, `Weather`, `Clock`, `SoundMixerPopover`, plus World presets in `src/lib/worlds.ts`
- control: `SearchBar`, `CommandPalette`, `SettingsStudio`, `SmartEngineModal`, `OnboardingModal`, and the lazy `DockToolsPanel`

Every non-initial UI surface is a lazy dynamic import: `App.svelte` loads `DiscoverFeed`, `EditModeBar`, `StudioGallery`, `CommandPalette`, `QuickCaptureModal`, `SidekickPanel`, `FocusReviewModal`, `LibraryModal`, `MindModal`, `OnboardingModal`, `SmartEngineModal`, `SoundMixerPopover`, `CoveNewsModal`, `SettingsStudio`, and `TabSessionsModal`; the always-mounted `SideDock` loads `DockToolsPanel` on the first open of the Tools disclosure; and the shared `library` and `mind` helper chunks are split out as well. `tests/core.test.mjs` asserts that exact lazy-surface set from the Vite manifest, and `HEAVY_SURFACES` in `e2e/smoke.spec.ts` lists every lazy surface that must stay out of the first paint.

The store in `src/lib/state.svelte.ts` is the single mutation point for persistent state, including Room capture/restore (`rooms`, `activeRoomId`), Layout 2.0 span/density setters, Worlds (`worlds`, apply/save/rename/recapture/delete + live-look matching), workspace sessions (`saveCurrentSession`, `createSessionFromUrls`, `renameSession`, `recaptureSession`, `deleteSession`, `restoreSession`), Quick Capture inbox items and conversions, Read Later tags, Focus session edits/notes, summaries, and optional Cove Mind requests, plus the derived `workspaceSummary`, `recommendedNeural`, and `networkLedger`. It subscribes to tab-group updates so the Bento workspace bar and triage counts stay live. Components read reactive values and call store methods; they do not write storage directly. This keeps sanitization, cache invalidation, and first-run defaults in one place. Studio Gallery, Tab Sessions, Quick Capture, Sidekick, Focus Review, Library, Cove Mind, Onboarding, and the other heavy surfaces are lazy-loaded sheets backed by the same store, so no feature state is persisted outside `CoveSettings` and the documented storage lists. Browser tab grouping and restore calls live in `src/lib/browser.ts` and are feature-detected: the extension uses `chrome.tabs`, `chrome.tabGroups`, and `chrome.windows`; the plain web preview uses an 80-item local workspace stream (`cove_real_workspace_tabs`) plus BroadcastChannel peers.

### 2a. Local reading, capture, and optional AI layers

- **Library** (`LibraryModal.svelte`, helpers in `library.ts`): merges Read Later items with cached Discover articles read from IndexedDB (`listCachedArticles()` reads `cove_news_cache_v1` / `article_cache`), searches stored text, filters by tag or unread state, exports standalone sanitized HTML, prints via a local document, and removes local entries. It never fetches.
- **Reader** (`CoveNewsModal.svelte`): applies `settings.reader` typography (`fontMode`, `fontScale`, `paperTone`) and can print or export a standalone HTML copy built by `buildArticleExportHtml()`.
- **Focus Review** (`FocusReviewModal.svelte`, helpers in `focus-review.ts`): summarizes a rolling seven-day window from `settings.focus.history`, edits/deletes completed sessions, stores reflection notes on session records, and starts repeat sprints through the existing focus actions. Sound suggestions (`suggestNeuralSound`, `recommendedNeural`) are explainable and dismissible through `dismissedSoundKey`.
- **Sidekick** (`SidekickPanel.svelte`, helpers in `sidekick.ts`): derives a read-only briefing from local state (Room, stage, focus, captures, reading, notes, workspace, sessions) and offers handoffs. It makes no network calls and invents no progress or recommendations.
- **Cove Mind** (`MindModal.svelte`, helpers in `mind.ts`): optional, off by default. Requests go only to the user-configured OpenAI-compatible chat-completions endpoint (HTTPS or loopback HTTP, no credentials in the URL) and only after an explicit user action. Source text is capped and wrapped in untrusted-data markers; writes to Notes happen only after explicit confirmation. The API key stays in memory/`sessionStorage`, never in settings or backups.
- **Onboarding** (`OnboardingModal.svelte`): first-run tour of network defaults with per-feature switches, dismissed via `onboardingDismissed` in settings plus `cove:onboardingDismissed` in `localStorage`, and replayable from Settings → General or the palette.

### 3. Background service worker

`src/background/index.ts` registers:

- context menus: **Save to Cove Read Later** and **Capture to Cove** (queued into `pending_captures` for the new-tab store to drain)
- commands: **save session** (`Ctrl/Cmd+Shift+S`) and **read later** (`Ctrl/Cmd+Shift+L`)
- tab activity tracking for stale-tab hygiene
- a 15-minute auto-snapshot alarm, when enabled
- `declarativeNetRequest` redirect rules for the focus blocker
- message handlers for blocker sync and a five-minute pause

The worker uses `chrome.storage.local` only. It does not fetch news, run the smart engine, or synthesize audio.

### 4. Discover pipeline

The aggregation code lives in `src/lib/discover.ts` and deliberately has two transports:

| Context | Feed transport | Article transport |
| :--- | :--- | :--- |
| Installed extension | Direct `fetch` from the extension page using host permissions | Direct fetch of the source page, parsed locally |
| Local Vite dev/preview | `/api/discover`, a same-origin middleware in `vite.config.ts` | `/api/article?url=...` |
| Web preview fallback | Cached feed or custom-feed fetch | Local DOM extraction where CORS allows |

There is no Cove production API. The `/api/*` routes exist only inside the Vite dev server to make local preview reliable and are not shipped in the extension bundle.

The pipeline:

1. Fetch 11 curated RSS/Atom sources in small batches.
2. Fetch three keyless public APIs: Spaceflight News, DEV.to, and Hacker News Algolia.
3. Merge custom feeds without blocking the verified feed.
4. Deduplicate by normalized URL and title.
5. Enrich missing banners and descriptions from Open Graph metadata when possible.
6. Score and rank with recency, topic affinity, source affinity, and diversity.
7. Persist up to 90 feed stories and up to 120 full articles in IndexedDB.

See [Discover](discover.md) for the source list and ranking rules.

### 5. Article extraction

`src/lib/reader.ts` contains a dependency-free `DOMParser` extractor for read-later items. `src/lib/discover.ts` contains the richer newsroom extractor used by Cove News: it removes scripts, navigation, forms, iframes, and other chrome, keeps headings and prose, sanitizes text by escaping, and caches the cleaned article.

The extractor is intentionally conservative. It does not execute publisher scripts, does not embed remote frames, and does not attempt to bypass paywalls. If an article cannot be extracted, Cove shows the feed summary and a link to the original.

### 6. Focus Sound

`src/lib/audio.ts` builds the entire soundscape with the Web Audio API. There are no audio files to download. Oscillators, filters, noise buffers, gains, and an analyser are created on demand and torn down when the mode changes.

The graph has three layers:

- a polyphonic harmonic pad,
- phase-locking modulation applied to amplitude and filter cutoff,
- procedural nature/room textures plus a gentle speech-band shaping filter.

The analyser feeds the live visualizer. Audio starts only after a user gesture, as required by browser autoplay policy. See [Focus Sound](neural-audio.md).

### 7. Smart engine

`src/lib/smart-engine.ts` is a pure decision layer. It records typed signals, updates a circadian model, maintains first- and second-order Markov transitions, applies a 14-day half-life decay, and produces ranked suggestions. `state.svelte.ts` decides whether to apply a suggestion based on the autonomy mode.

No signal content or derived profile leaves the device. The memory object is included in the JSON backup so a user can inspect or migrate it.

### 8. Everywhere PWA companion

`vite.everywhere.config.ts` builds `everywhere/index.html` and `src/everywhere/` into a separate `dist-everywhere/` directory. The output is a static offline app: `everywhere.webmanifest`, 192/512 icons, self-hosted fonts, a hashed JS/CSS bundle, and a generated `sw.js`.

The `closeBundle` plugin in the Vite config hash-names the cache (`cove-everywhere-<hash>`), precaches `/index.html` plus every emitted same-origin file except `.vite/` and `sw.js` (10 precache entries on the current build), activates immediately (`skipWaiting` + `clients.claim`), deletes old Cove caches, falls back to `/index.html` for navigations, serves same-origin GET requests cache-first, and leaves cross-origin requests untouched. The app registers the worker with `new URL('sw.js', document.baseURI)`, which keeps it working when the companion is served from a subpath.

`src/everywhere/App.svelte` has four tabs — **Read Later**, **Notes**, **Quick Capture**, and **Continuity** — backed by `src/everywhere/store.svelte.ts`. The store reads and writes the same `cove:` localStorage keys and `cove_local_db`/`read_later` IndexedDB store as the extension's plain-web preview, and imports/exports the shared `CoveFullExport` JSON (backup schema v8, fixed by the shared validators and migrations in `src/lib/everywhere.ts`). It has no network calls, no account, no sync, and no extension API usage. The companion is a continuity companion for reading and capture; it is not a mobile new-tab override and not a hosted service.

## Data flow

```mermaid
sequenceDiagram
    participant U as User
    participant UI as Svelte UI
    participant S as Store
    participant L as chrome.storage.local
    participant I as IndexedDB
    U->>UI: change a setting
    UI->>S: store method
    S->>S: validate and update
    S->>L: persist settings
    S-->>UI: reactive update
    U->>UI: open Discover
    UI->>S: load feed
    S->>I: read cached feed
    alt fresh cache
        I-->>S: stories
    else stale or empty
        S->>S: fetch and rank
        S->>I: write feed and articles
    end
    S-->>UI: render
```

## Storage boundaries

| Store | Used for | Why |
| :--- | :--- | :--- |
| `localStorage` | `cove_fast_boot` and the onboarding dismissal flag `cove:onboardingDismissed` | Synchronous read before first paint / first-run gating |
| `sessionStorage` | optional Cove Mind API key `cove:mind-key` | Session-only secret, never persisted in settings or backups |
| `chrome.storage.local` | settings, lists, smart memory, caches, blocker state | Extension-safe persistence with async access |
| IndexedDB `cove_local_db` | read-later queue, local wallpaper blob | Larger structured data and binary images |
| IndexedDB `cove_news_cache_v1` | feed cache, full-article LRU | Quota-friendly article HTML |

When the extension runs as a plain web page, `src/lib/storage.ts` falls back to `localStorage` under the `cove:` prefix. This fallback exists for development, preview, and **Cove Everywhere**, not for a hosted Cove account. Everywhere reads and writes those same `cove:` keys plus `cove_local_db`/`read_later`, and exchanges data with the extension only through explicit `CoveFullExport` JSON files.

## Trust boundaries

1. **Extension page to web content.** Feed and article HTML is untrusted. It is parsed with `DOMParser`, stripped of active elements, and re-emitted as escaped text.
2. **Extension page to browser APIs.** `chrome.tabs`, `chrome.tabGroups`, `chrome.windows`, and `declarativeNetRequest` are privileged. They are used only for explicit workspace features and the configured blocker. Sessions and bookmark imports are stored locally in Cove and imported from files the user chooses. Session restore only opens credential-free HTTP(S) URLs through `chrome.windows.create`; tab grouping and pinning are best-effort and never close existing tabs.
3. **Extension page to network.** Any request can reveal the user's IP and request timing to the destination. Cove minimizes requests, discloses every destination, and lets each network feature be disabled.
4. **Backup import.** Imported JSON is hostile until validated. `src/lib/validation.ts` bounds array sizes, checks URL schemes, clamps numbers, and rebuilds settings over safe defaults. Everywhere's continuity import runs the same validators and migrations.
5. **Cove Mind to a user-chosen provider.** No provider, model, or API key ships with Cove. Requests are built locally, sent only after an explicit action to the HTTPS or loopback-HTTP endpoint the user configured, and carry `Authorization: Bearer <key>` only when the user entered a key for that session. Source text is truncated and wrapped in untrusted-data markers; the response is untrusted output displayed as text and written to Notes only after explicit confirmation. The key is never stored in `CoveSettings` or backups.
6. **Everywhere to browser storage.** Everywhere runs without extension APIs, makes no network requests, and can only read or write its own origin's `cove:` localStorage and `cove_local_db` IndexedDB (or a JSON file the user explicitly imports/exports).

See [Security](security.md) for the full threat model.

## Failure modes

| Failure | Behaviour |
| :--- | :--- |
| Offline | Cached feed and saved articles remain readable; weather shows its last cache or hides; fonts, wallpapers, and audio still work |
| Feed CORS failure | The source is skipped; other sources still render |
| IndexedDB unavailable | The app falls back to in-memory data for the session and reports reduced caching |
| Storage quota exceeded | Cache writes are ignored, never fatal; settings writes surface an error |
| Malformed RSS | The parser skips invalid entries; it does not inject markup |
| Missing favicon | A generated brand mark or monogram is used |
| Blocked page | `blocked.html` explains the block and offers a five-minute pause |
| Tab group creation refused | That domain is skipped (or recorded in the local workspace stream outside an extension); tabs stay open |
| Session restore partial failure | Tabs open in a new window; pinning/grouping is best-effort and failures are ignored |
| Firefox API gap | Unsupported calls are feature-detected; the core new tab still works |

## Build and packaging

`vite.config.ts` produces the extension entries: `newtab`, `blocked`, and `background`. `scripts/package-extensions.mjs` copies the Chrome and Firefox manifests, creates deterministic archives, writes `SHA256SUMS.txt` and `release-manifest.json`, and keeps `unpacked-chrome-mv3/` in sync for manual loading. `scripts/check-budget.mjs` (with `scripts/budget-lib.mjs`) enforces the split code budget, including the optional Everywhere entry and its runtime files. `scripts/verify-release.mjs` checks the packaged output.

`vite.everywhere.config.ts` is a second, independent build that emits the Everywhere companion to `dist-everywhere/`. It never writes into the extension `dist/`, `unpacked-chrome-mv3/`, or the release archives; `tests/core.test.mjs` and `verify-release.mjs` guard that separation. Everywhere's icons are generated by `scripts/generate-icons.py`. The Playwright config starts two preview servers — the extension preview on `127.0.0.1:4173` and `npm run preview:everywhere -- --strictPort` on `127.0.0.1:4174` — and `e2e/everywhere.spec.ts` targets the second with the base `@playwright/test` package rather than the extension harness in `e2e/support.ts`.

## Design constraints

- No runtime dependency on a Cove server.
- No remote code, inline script, or `eval`.
- No content script that reads arbitrary pages in the background.
- No analytics SDK, A/B testing service, or crash reporter.
- The extension must remain useful with the network disconnected.

## Related reading

- [Data model](data-model.md)
- [Discover](discover.md)
- [Performance](performance.md)
- [Privacy](privacy.md)
- [Security](security.md)
- [Testing](testing.md)
